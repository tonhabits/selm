#!/usr/bin/env node
import { cp, mkdir, access } from "node:fs/promises";
import { constants } from "node:fs";
import { join } from "node:path";
import os from "node:os";
import { SelmRuntime } from "./agent/runtime.js";
import { startWebServer } from "./web/server.js";
import { startMcpStdio, startMcpHttp } from "./mcp/server.js";
import { ensureNanoModel, loadNanoModel } from "./nano/store.js";
import { generateDSL } from "./nano/generate.js";
import { compileDSL } from "./core/dsl.js";
import { autocadStatus } from "./bridges/autocad.js";
import { sketchupStatus } from "./bridges/sketchup-client.js";

const argv = process.argv.slice(2);
const cmd = argv[0] || "help";
const flags = {};
const positional = [];
for (let i = 1; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("--")) {
    const key = a.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) { flags[key] = next; i++; } else flags[key] = true;
  } else positional.push(a);
}

function printHelp() {
  console.log(`SELM — Spatial Engineering & Layout Machine

Usage:
  node src/cli.js demo                       Full deterministic demo (house, roof, road, sunlight, render, DXF)
  node src/cli.js agent "perintah"           Run the parallel agent on a natural-language request
  node src/cli.js web [--port 4580] [--host 127.0.0.1]  Start local web UI (AIF canvas); --host 0.0.0.0 for LAN share links
  node src/cli.js mcp [--http]               Start MCP server (stdio default, HTTP on 4570)
  node src/cli.js nano train [--steps 400]   Train SELM-Nano from scratch on CPU
  node src/cli.js nano generate [--command ROOM] [--lines 8]
  node src/cli.js install-sketchup           Install Ruby extension into SketchUp 2026 Plugins
  node src/cli.js autocad check              Check AutoCAD / accoreconsole / COM availability
  node src/cli.js bridges                    Check SketchUp + AutoCAD bridge status
`);
}

async function cmdDemo() {
  const rt = new SelmRuntime({ name: "Demo Rumah 2BR" });
  const text = "Buat rumah 2 kamar 10x8 meter dengan atap gable, jalan 6m, tangga, kolom, furnitur, analisis cahaya matahari, render, konsep, animasi, export dxf";
  const res = await rt.runTool("selm.agent.run", { text });
  console.log("SELM demo");
  console.log("==========");
  console.log("tasks:", res.tasks.length, "| ok:", res.ok);
  for (const t of res.tasks) {
    console.log(`  ${t.status === "done" ? "✓" : t.status === "error" ? "✗" : "·"} ${t.id} ${t.tool} (${t.ms ?? "-"} ms)${t.error ? " — " + t.error : ""}`);
  }
  console.log("\nsummary:", JSON.stringify(res.summary, null, 2));
  console.log("\nverification:", res.report.ok ? "OK" : "FAILED", "| errors:", res.report.errors.length, "| warnings:", res.report.warnings.length);
  if (res.report.warnings.length) console.log("warnings:", res.report.warnings.slice(0, 5));
  console.log("artifacts:", res.artifacts.join(", "));
  const dxf = rt.project.artifacts.dxf;
  if (dxf) console.log("dxf:", dxf.path, `(${dxf.bytes} bytes)`);
  const plan = rt.project.artifacts.plan;
  if (plan) console.log("plan svg:", plan.path);
}

async function cmdAgent() {
  const text = positional.join(" ") || flags.text || "";
  if (!text) { console.error("Provide a request, e.g. node src/cli.js agent \"Buat rumah 2 kamar 10x8m\""); process.exit(1); }
  const rt = new SelmRuntime({ name: flags.name || "SELM CLI" });
  rt.on((ev) => {
    if (ev.type === "task:start") console.error(`  ▶ ${ev.task.id} ${ev.task.tool}`);
    if (ev.type === "task:done") console.error(`  ✓ ${ev.task.id} ${ev.task.tool} (${ev.task.ms}ms)`);
    if (ev.type === "task:error") console.error(`  ✗ ${ev.task.id} ${ev.task.tool}: ${ev.task.error}`);
  });
  const res = await rt.runTool("selm.agent.run", { text });
  console.log(JSON.stringify({
    ok: res.ok,
    tasks: res.tasks.map((t) => ({ id: t.id, tool: t.tool, status: t.status, ms: t.ms, error: t.error })),
    summary: res.summary,
    report: { ok: res.report.ok, errors: res.report.errors, warnings: res.report.warnings },
    artifacts: res.artifacts,
  }, null, 2));
}

async function cmdWeb() {
  const port = Number(flags.port || process.env.SELM_PORT || 4580);
  const rt = new SelmRuntime({ name: flags.name || "SELM Project" });
  if (!flags.empty) await rt.runTool("selm.parametric.update", {});
  const host = flags.host || process.env.SELM_HOST || "127.0.0.1";
  const { port: p } = await startWebServer(rt, { port, host });
  console.log(`SELM web UI: http://${host === "0.0.0.0" ? "127.0.0.1" : host}:${p}${host === "0.0.0.0" ? " (LAN: bind 0.0.0.0)" : ""}`);
  console.log("Press Ctrl+C to stop.");
}

async function cmdMcp() {
  const rt = new SelmRuntime({ name: "SELM MCP" });
  if (flags.http) {
    const port = Number(flags.port || process.env.SELM_MCP_PORT || 4570);
    const { port: p } = await startMcpHttp(rt, { port });
    console.error(`SELM MCP HTTP: http://127.0.0.1:${p}/mcp`);
  } else {
    startMcpStdio(rt);
  }
}

async function cmdNano() {
  const sub = positional[0] || "generate";
  if (sub === "train") {
    const steps = Number(flags.steps || 400);
    console.log(`Training SELM-Nano (${steps} steps, CPU)...`);
    const res = await ensureNanoModel({ steps, force: true, onLog: (l) => console.log(`  step ${l.step}: loss ${l.loss} (${l.ms} ms)`) });
    console.log("saved:", JSON.stringify(res.info, null, 2));
  } else if (sub === "generate") {
    const nano = await ensureNanoModel({ steps: 320 });
    const gen = generateDSL({
      model: nano.model, tokenizer: nano.tokenizer,
      command: flags.command || null,
      lines: Number(flags.lines || 8),
      seed: Number(flags.seed || 7),
      temperature: Number(flags.temperature || 0.8),
    });
    console.log(gen.text);
    console.log(`validRate=${gen.validRate} nanoRate=${gen.nanoRate}`);
    const comp = compileDSL(gen.text, { name: "SELM-Nano Output" });
    console.log("compile errors:", comp.errors.length ? comp.errors : "none");
    console.log("summary:", JSON.stringify(comp.summary));
  } else if (sub === "info") {
    const nano = await loadNanoModel();
    console.log(nano ? JSON.stringify(nano.info, null, 2) : "No model trained yet. Run: npm run nano:train");
  } else {
    console.error("Unknown nano subcommand. Use: train | generate | info");
    process.exit(1);
  }
}

async function cmdInstallSketchup() {
  const appData = process.env.APPDATA || join(os.homedir(), "AppData", "Roaming");
  const dest = join(appData, "SketchUp", "SketchUp 2026", "SketchUp", "Plugins");
  const src = join(process.cwd(), "src", "bridges", "sketchup");
  await mkdir(dest, { recursive: true });
  await cp(join(src, "selm.rb"), join(dest, "selm.rb"));
  await cp(join(src, "selm"), join(dest, "selm"), { recursive: true });
  console.log("Installed SELM SketchUp extension to:", dest);
  console.log("Files: selm.rb, selm/ops.rb, selm/bridge.rb");
  console.log("Open SketchUp 2026 → Plugins → SELM (bridge auto-starts on 127.0.0.1:4571).");
}

async function cmdBridges() {
  const [su, acad] = await Promise.all([sketchupStatus(), autocadStatus()]);
  console.log("SketchUp:", JSON.stringify(su, null, 2));
  console.log("AutoCAD:", JSON.stringify(acad, null, 2));
}

try {
  if (cmd === "demo") await cmdDemo();
  else if (cmd === "agent") await cmdAgent();
  else if (cmd === "web") await cmdWeb();
  else if (cmd === "mcp") await cmdMcp();
  else if (cmd === "nano") await cmdNano();
  else if (cmd === "install-sketchup") await cmdInstallSketchup();
  else if (cmd === "autocad") {
    if (positional[0] === "check" || !positional[0]) console.log(JSON.stringify(await autocadStatus(), null, 2));
    else { console.error("Usage: node src/cli.js autocad check"); process.exit(1); }
  } else if (cmd === "bridges") await cmdBridges();
  else if (cmd === "help" || cmd === "--help" || cmd === "-h") printHelp();
  else { console.error(`Unknown command: ${cmd}`); printHelp(); process.exit(1); }
} catch (e) {
  console.error("Error:", e.stack || e.message || e);
  process.exit(1);
}
