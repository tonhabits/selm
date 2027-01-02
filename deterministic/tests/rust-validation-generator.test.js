import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, copyFile, readFile, writeFile, rm, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const DET = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = join(DET, "scripts", "gen-rust-validation.py");
const SRC_JSON = join(DET, "benchmarks", "rust", "rust-validation.json");
const SRC_MD = join(DET, "benchmarks", "rust", "rust-validation.md");
const run = (args) => spawnSync("python3", [SCRIPT, ...args], { cwd: DET, encoding: "utf8" });
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

async function makeEvidence(dir, { builtAt = new Date().toISOString(), mutate } = {}) {
  const binDir = join(dir, "bin");
  await mkdir(binDir, { recursive: true });
  const rs = Buffer.from("fake selm-rs binary");
  const gui = Buffer.from("fake selm-gui binary");
  await writeFile(join(binDir, "selm-rs"), rs);
  await writeFile(join(binDir, "selm-gui"), gui);
  const evidence = {
    builtAt,
    selmRsSha256: sha256(rs),
    selmGuiSha256: sha256(gui),
    cargoTest: { ok: true, passed: 17, failed: 0, suites: ["native test run"] },
  };
  if (mutate) mutate(evidence);
  const evPath = join(dir, "native-evidence.json");
  await writeFile(evPath, JSON.stringify(evidence));
  return { binDir, evPath, evidence };
}

test("rust-validation generator: historical mode preserves version/generatedAt/title/autopilot and never reads local files", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-rustgen-"));
  try {
    const before = JSON.parse(await readFile(SRC_JSON, "utf8"));
    const hJson = join(dir, "h.json");
    const hMd = join(dir, "h.md");
    await copyFile(SRC_JSON, hJson);
    await copyFile(SRC_MD, hMd);
    const res = run(["--json-path", hJson, "--md-path", hMd]);
    assert.equal(res.status, 0, res.stderr);
    const after = JSON.parse(await readFile(hJson, "utf8"));
    assert.equal(after.version, before.version);
    assert.equal(after.generatedAt, before.generatedAt);
    assert.equal(after.historical, true);
    assert.deepEqual(after.autopilot, before.autopilot);
    assert.deepEqual(after, before);
    const md = await readFile(hMd, "utf8");
    assert.ok(md.startsWith(`# SELM Deterministic — Rust Engine Validation (v${before.version}, historical run 2026-12-29)`));
    assert.ok(md.includes("All numbers below are from the 2026-12-29 validation run"));
    assert.ok(res.stdout.includes("mode=historical"));
    const script = await readFile(SCRIPT, "utf8");
    assert.ok(!script.includes("autoloop/selm/status.json"));
    assert.ok(!script.includes(".capy/work/selm-autopilot"));
    assert.ok(!script.includes("AUTOPILOT_STATUS"));
    assert.ok(!script.includes("AUTOPILOT_FALLBACK"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rust-validation generator: --native refuses without native evidence and leaves files untouched", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-rustgen-neg-"));
  try {
    const nJson = join(dir, "n.json");
    const nMd = join(dir, "n.md");
    await copyFile(SRC_JSON, nJson);
    await copyFile(SRC_MD, nMd);
    const beforeJson = await readFile(nJson, "utf8");
    const beforeMd = await readFile(nMd, "utf8");
    const res = run(["--native", "--json-path", nJson, "--md-path", nMd]);
    assert.notEqual(res.status, 0);
    assert.ok(res.stderr.includes("--native-evidence"));
    assert.equal(await readFile(nJson, "utf8"), beforeJson);
    assert.equal(await readFile(nMd, "utf8"), beforeMd);

    const { binDir, evPath } = await makeEvidence(dir, { mutate: (e) => { e.selmRsSha256 = "0".repeat(64); } });
    const res2 = run(["--native", "--native-evidence", evPath, "--binary-dir", binDir, "--json-path", nJson, "--md-path", nMd]);
    assert.notEqual(res2.status, 0);
    assert.ok(res2.stderr.includes("sha256"));
    assert.equal(await readFile(nJson, "utf8"), beforeJson);
    assert.equal(await readFile(nMd, "utf8"), beforeMd);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("rust-validation generator: native mode refreshes metadata with native evidence and explicit autopilot only", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-rustgen-native-"));
  try {
    const pkg = JSON.parse(await readFile(join(DET, "package.json"), "utf8"));
    const before = JSON.parse(await readFile(SRC_JSON, "utf8"));
    const { binDir, evPath, evidence } = await makeEvidence(dir);
    const nJson = join(dir, "n.json");
    const nMd = join(dir, "n.md");
    await copyFile(SRC_JSON, nJson);
    await copyFile(SRC_MD, nMd);
    const res = run(["--native", "--native-evidence", evPath, "--binary-dir", binDir, "--json-path", nJson, "--md-path", nMd]);
    assert.equal(res.status, 0, res.stderr);
    const after = JSON.parse(await readFile(nJson, "utf8"));
    assert.equal(after.version, pkg.version);
    assert.notEqual(after.generatedAt, before.generatedAt);
    assert.equal(after.historical, undefined);
    assert.equal(after.autopilot, undefined);
    assert.equal(after.nativeEvidence.selmRsSha256, evidence.selmRsSha256);
    assert.equal(after.nativeEvidence.selmGuiSha256, evidence.selmGuiSha256);
    assert.equal(after.nativeEvidence.builtAt, evidence.builtAt);
    assert.equal(after.nativeEvidence.cargoTest.passed, 17);
    assert.equal(after.cargoTest.passed, 17);
    assert.match(after.nativeEvidence.evidenceSha256, /^[0-9a-f]{64}$/);
    const md = await readFile(nMd, "utf8");
    assert.ok(md.startsWith(`# SELM Deterministic — Rust Engine Validation (v${pkg.version})`));
    assert.ok(md.includes("All numbers below are from the release binaries in this run."));
    assert.ok(!md.includes("Local auto"));

    const apPath = join(dir, "ap.json");
    await writeFile(apPath, JSON.stringify({
      updated_at: "2027-01-02T15:00:00Z", commit: "abc1234", verify_rc: 0, benchmark_rc: 0,
      web_edition: `SELM Deterministic ${pkg.version}`, npm_pass: 304, npm_fail: 0, disk_free_gb: 7.1,
    }));
    const n2Json = join(dir, "n2.json");
    const n2Md = join(dir, "n2.md");
    await copyFile(SRC_JSON, n2Json);
    await copyFile(SRC_MD, n2Md);
    const res2 = run(["--native", "--native-evidence", evPath, "--binary-dir", binDir, "--autopilot-json", apPath, "--json-path", n2Json, "--md-path", n2Md]);
    assert.equal(res2.status, 0, res2.stderr);
    const after2 = JSON.parse(await readFile(n2Json, "utf8"));
    assert.equal(after2.autopilot.web.edition, `SELM Deterministic ${pkg.version}`);
    assert.equal(after2.autopilot.verifyRc, 0);
    const md2 = await readFile(n2Md, "utf8");
    assert.ok(md2.includes("Local autoloop"));
    assert.ok(md2.includes("verify_rc 0"));
    assert.ok(!md2.includes("SELM Deterministic 1.10.0"));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
