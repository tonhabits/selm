#!/usr/bin/env node
// SELM local autopilot — a self-managed daemon that runs directly on instabox (no Capy automation).
// It keeps the local web server alive, runs the JS test suite, executes queued render/build/test jobs,
// records status, and commits/pushes evidence produced by queued jobs.
//
// Usage:
//   node scripts/selm-autopilot.mjs                 # daemon loop (default interval 1200 s)
//   node scripts/selm-autopilot.mjs --once          # run one cycle and exit
//   node scripts/selm-autopilot.mjs --status        # print last status
//   node scripts/selm-autopilot.mjs --enqueue '<json job>'
//   SELM_AUTOPILOT_INTERVAL=600 node scripts/selm-autopilot.mjs
import { spawn, spawnSync } from "node:child_process";
import { readFile, writeFile, mkdir, appendFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DET = resolve(__dirname, "..");
const REPO = resolve(DET, "..");
const WORK = process.env.SELM_AUTOPILOT_DIR || join(process.env.HOME || "/tmp", ".capy/work/selm-autopilot");
const INTERVAL = Number(process.env.SELM_AUTOPILOT_INTERVAL || 1200);
const STATE = join(WORK, "status.json");
const LOG = join(WORK, "autopilot.log");
const QUEUE = join(WORK, "queue.json");
const RESULTS = join(WORK, "results.json");
const PORT = Number(process.env.SELM_WEB_PORT || 4581);
const args = process.argv.slice(2);

async function log(msg) {
  const line = `[${new Date().toISOString()}] ${msg}`;
  console.log(line);
  try { await appendFile(LOG, line + "\n"); } catch { /* ignore */ }
}

function sh(cmd, argv, { cwd = DET, timeout = 300000, env = process.env } = {}) {
  const t0 = Date.now();
  const r = spawnSync(cmd, argv, { cwd, timeout, encoding: "utf8", env, maxBuffer: 32 * 1024 * 1024 });
  return { ok: r.status === 0, code: r.status, out: r.stdout || "", err: r.stderr || "", ms: Date.now() - t0 };
}

async function webState() {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`http://127.0.0.1:${PORT}/api/state`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const j = await res.json();
    return { edition: j.edition || null, elements: j.summary?.elements ?? null };
  } catch { return null; }
}

async function ensureWeb() {
  let st = await webState();
  if (st) return { restarted: false, ...st };
  const child = spawn("node", ["src/cli.js", "web", "--port", String(PORT)], { cwd: DET, detached: true, stdio: "ignore" });
  child.unref();
  await new Promise((r) => setTimeout(r, 2500));
  st = await webState();
  return { restarted: true, ...(st || { edition: null, elements: null }) };
}

function git(argv) { return sh("git", argv, { cwd: REPO, timeout: 120000 }); }

async function readJson(path, fallback) {
  try { return JSON.parse(await readFile(path, "utf8")); } catch { return fallback; }
}

async function diskFreeGb() {
  const r = sh("df", ["-k", "/data"], { cwd: "/", timeout: 10000 });
  const line = r.out.trim().split("\n").pop() || "";
  const parts = line.split(/\s+/);
  const availKb = Number(parts[3] || 0);
  return Number((availKb / 1024 / 1024).toFixed(2));
}

async function runJob(job) {
  const t0 = Date.now();
  const type = job.type;
  if (type === "render") {
    const bin = join(DET, "rust/target/release/selm-rs");
    if (!existsSync(bin)) return { type, ok: false, error: "selm-rs release binary missing (run cargo build --release)", ms: 0 };
    const r = sh(bin, ["render", ...(job.args || [])], { cwd: DET, timeout: job.timeout || 900000 });
    return { type, ok: r.ok, ms: Date.now() - t0, out: r.out.trim().split("\n").slice(-3).join("\n"), err: r.ok ? "" : r.err.trim().slice(-400) };
  }
  if (type === "cargo-test") {
    if (!existsSync(join(DET, "rust/target"))) return { type, ok: false, error: "rust/target missing (cargo clean); run cargo-build first", ms: 0 };
    const r = sh("cargo", ["test", "--workspace"], { cwd: join(DET, "rust"), timeout: job.timeout || 900000 });
    const results = r.out.split("\n").filter((l) => l.startsWith("test result:"));
    return { type, ok: r.ok, ms: Date.now() - t0, results, err: r.ok ? "" : r.err.trim().slice(-400) };
  }
  if (type === "cargo-build") {
    const r = sh("cargo", ["build", "--release", "-p", "selm-cli", "-p", "selm-gui"], { cwd: join(DET, "rust"), timeout: job.timeout || 1800000 });
    return { type, ok: r.ok, ms: Date.now() - t0, out: r.out.trim().split("\n").slice(-2).join("\n"), err: r.ok ? "" : r.err.trim().slice(-400) };
  }
  if (type === "script") {
    const name = String(job.name || "");
    if (!/^[a-zA-Z0-9._-]+$/.test(name) || name.includes("..")) return { type, ok: false, error: "invalid script name", ms: 0 };
    const runner = name.endsWith(".py") ? "python3" : "node";
    const r = sh(runner, [join("scripts", name), ...(job.args || [])], { cwd: DET, timeout: job.timeout || 600000 });
    return { type, ok: r.ok, ms: Date.now() - t0, out: r.out.trim().split("\n").slice(-3).join("\n"), err: r.ok ? "" : r.err.trim().slice(-400) };
  }
  return { type, ok: false, error: `unknown job type ${type}`, ms: 0 };
}

async function cycle() {
  await mkdir(WORK, { recursive: true });
  const prev = await readJson(STATE, { cycle: 0 });
  const cycleNo = (prev.cycle || 0) + 1;
  const status = { updatedAt: new Date().toISOString(), cycle: cycleNo, pid: process.pid, intervalSec: INTERVAL };
  status.web = await ensureWeb();
  const fetch = git(["fetch", "origin", "main", "--quiet"]);
  const head = git(["rev-parse", "--short", "HEAD"]).out.trim();
  const dirty = git(["status", "--porcelain"]).out.trim().length > 0;
  const behind = Number(git(["rev-list", "--count", "HEAD..origin/main"]).out.trim() || 0);
  status.git = { head, dirty, behind, fetched: fetch.ok };
  if (fetch.ok && behind > 0 && !dirty) {
    const m = git(["merge", "--ff-only", "origin/main"]);
    status.git.merged = m.ok;
    status.git.head = git(["rev-parse", "--short", "HEAD"]).out.trim();
  }
  const npm = sh("npm", ["test"], { cwd: DET, timeout: 300000 });
  const pass = Number((npm.out.match(/^# pass (\d+)/m) || [])[1] || 0);
  const fail = Number((npm.out.match(/^# fail (\d+)/m) || [])[1] || 0);
  status.npmTest = { ok: npm.ok, pass, fail, ms: npm.ms };
  const scripts = ["rs-bridge.mjs", "dwg-version-coverage.mjs", "selm-autopilot.mjs"];
  status.scriptSyntax = scripts.map((s) => ({ script: s, ok: sh("node", ["--check", join("scripts", s)], { cwd: DET, timeout: 20000 }).ok }));
  const queue = await readJson(QUEUE, []);
  const results = await readJson(RESULTS, []);
  if (Array.isArray(queue) && queue.length) {
    await log(`processing ${queue.length} queued job(s)`);
    for (const job of queue) {
      const res = await runJob(job);
      results.push({ at: new Date().toISOString(), job, ...res });
      await log(`job ${job.type} ${res.ok ? "OK" : "FAIL"} (${res.ms} ms)${res.error ? " · " + res.error : ""}`);
    }
    await writeFile(QUEUE, "[]\n");
    await writeFile(RESULTS, JSON.stringify(results.slice(-200), null, 2));
    const changed = git(["status", "--porcelain", "--", "deterministic/benchmarks/rust/renders", "deterministic/docs", "deterministic/benchmarks/rust"]).out.trim();
    if (changed) {
      git(["add", "-A", "deterministic/benchmarks/rust", "deterministic/docs"]);
      const c = git(["commit", "-q", "-m", `chore(autopilot): evidence from queued jobs (cycle ${cycleNo})`]);
      const p = c.ok ? git(["push", "origin", "main"]) : { ok: false };
      status.autopilotCommit = { committed: c.ok, pushed: p.ok };
      await log(`autopilot commit ${c.ok ? "OK" : "FAIL"} push ${p.ok ? "OK" : "FAIL"}`);
    }
  }
  status.jobsRun = Array.isArray(queue) ? queue.length : 0;
  status.diskFreeGb = await diskFreeGb();
  status.renders = existsSync(join(DET, "benchmarks/rust/renders")) ? (await import("node:fs/promises")).readdir(join(DET, "benchmarks/rust/renders")).then((f) => f.length) : 0;
  status.renders = await status.renders;
  await writeFile(STATE, JSON.stringify(status, null, 2));
  await log(`cycle ${cycleNo}: web=${status.web.edition || "down"} npm=${pass}/${pass + fail} dirty=${dirty} behind=${behind} disk=${status.diskFreeGb}G jobs=${status.jobsRun}`);
  return status;
}

if (args.includes("--status")) {
  console.log(await readFile(STATE, "utf8").catch(() => "{}"));
} else if (args.includes("--enqueue")) {
  const i = args.indexOf("--enqueue");
  const job = JSON.parse(args[i + 1] || "{}");
  await mkdir(WORK, { recursive: true });
  const q = await readJson(QUEUE, []);
  q.push(job);
  await writeFile(QUEUE, JSON.stringify(q, null, 2));
  console.log(`queued ${job.type}; queue length ${q.length}`);
} else if (args.includes("--once")) {
  await cycle();
} else {
  await mkdir(WORK, { recursive: true });
  await log(`autopilot daemon starting (interval ${INTERVAL}s, work ${WORK})`);
  for (;;) {
    try { await cycle(); } catch (e) { await log(`cycle error: ${e?.stack || e}`); }
    await new Promise((r) => setTimeout(r, INTERVAL * 1000));
  }
}
