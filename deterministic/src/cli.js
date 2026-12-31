#!/usr/bin/env node
import { cp, mkdir, access, writeFile, readFile } from "node:fs/promises";
import { constants } from "node:fs";
import { join, dirname } from "node:path";
import os from "node:os";
import { SelmRuntime } from "./agent/runtime.js";
import { startWebServer } from "./web/server.js";
import {
  launcherState, loadManifest, installVersion, reinstallVersion, switchVersion, uninstallVersion,
  dataStatus, backupData, logout, deleteAccount, checkServer, listDocs, readDoc, listPreviews, readPreview,
} from "./core/launcher.js";
import { startMcpStdio, startMcpHttp } from "./mcp/server.js";
import { ensureNanoModel, loadNanoModel } from "./nano/store.js";
import { generateDSL } from "./nano/generate.js";
import { compileDSL } from "./core/dsl.js";
import { autocadStatus, autocadCom, autocadExportDWG, autocadExportDXF, ensureAutocadBridge } from "./bridges/autocad.js";
import { sketchupStatus, sketchupExec, ensureSketchupBridge } from "./bridges/sketchup-client.js";
import { recoveryStatus, startRecoveryBridges, stopRecoveryBridges, verifyRecovery } from "./recovery/index.js";
import { exportDesign, importDesign, EXPORT_FORMATS } from "./core/formats.js";
import { computeTakeoff, takeoffCSV } from "./core/takeoff.js";
import { buildGantt, renderGanttSVG, cashflow, renderCashflowSVG } from "./core/gantt.js";
import { designSummary } from "./core/design-graph.js";
import { verifyDesign } from "./core/verify.js";
import { addFeedback, listFeedback, updateFeedbackStatus, feedbackStats, feedbackToMarkdown, feedbackToCSV } from "./core/feedback.js";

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
  node src/cli.js web [--port 4580]          Start local web UI (AIF canvas)
  node src/cli.js feedback add "pesan" [--kind bug|idea|question|praise] [--contact x]
  node src/cli.js feedback list [--status new] [--json]
  node src/cli.js feedback inbox [--out inbox.md]
  node src/cli.js feedback status <id> <new|triaged|resolved|closed> [--note "x"]
  node src/cli.js mcp [--http]               Start MCP server (stdio default, HTTP on 4570)
  node src/cli.js nano train [--steps 400]   Train SELM-Nano from scratch on CPU
  node src/cli.js nano generate [--command ROOM] [--lines 8]
  node src/cli.js install-sketchup           Install Ruby extension into SketchUp 2026 Plugins
  node src/cli.js autocad check              Check AutoCAD / accoreconsole / COM availability
  node src/cli.js autocad dwg [--out f.dwg]  Export DWG via headless AutoCAD recovery
  node src/cli.js autocad dxf [--out f.dxf]  Export DXF via headless AutoCAD recovery
  node src/cli.js autocad script --file s.scr Run an AutoCAD script
  node src/cli.js autocad lisp --file a.lsp   Run AutoLISP code
  node src/cli.js autocad render [--out f.png] Render drawing to PNG
  node src/cli.js autocad bridge             Start headless AutoCAD bridge (:4572)
  node src/cli.js sketchup status            Check SketchUp recovery bridge
  node src/cli.js sketchup bridge [--runtime node|ruby] [--port 4571]
  node src/cli.js sketchup save --out f.skp  Save SketchUp recovery model
  node src/cli.js sketchup screenshot --out f.png
  node src/cli.js sketchup export glb --out f.glb
  node src/cli.js sketchup import --file f.dxf
  node src/cli.js sketchup reverse           Read SketchUp model back into design
  node src/cli.js recovery status|start|stop|verify
  node src/cli.js walkthrough [--out f.html] [--demo]  Generate first-person WebGL walkthrough (WASD, doors, minimap, auto-tour)
  node src/cli.js export <format> [--out f] [--demo]   Export design (dxf, dwg, skp, glb, obj, stl, ifc, dae, json, dsl, svg, png, csv, html, walkthrough.html, gantt.svg, cashflow.svg, schedule.json, schedule.csv, takeoff.csv)
  node src/cli.js import <file> [--out f.json]         Import dxf/dwg/skp/json/dsl
  node src/cli.js takeoff [--demo] [--csv]             Quantity takeoff
  node src/cli.js gantt [--demo] [--out f.svg]         4D Gantt + critical path
  node src/cli.js cashflow [--demo] [--out f.svg]      5D cashflow S-curve
  node src/cli.js verify [--demo]                      Verify design + recovery engines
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
  const rt = new SelmRuntime({ name: flags.name || "SELM Project", demo: !flags.empty });
  const { port: p } = await startWebServer(rt, { port });
  console.log(`SELM web UI: http://127.0.0.1:${p}`);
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

function makeRuntime({ demo = false } = {}) {
  return new SelmRuntime({ name: flags.name || "SELM CLI", demo: Boolean(demo), dataDir: flags.data || undefined });
}

async function cmdWalkthrough() {
  const rt = new SelmRuntime({ name: flags.name || "SELM Walkthrough", demo: !flags.empty });
  const res = await rt.runTool("selm.walkthrough", { path: flags.out || undefined, title: flags.title || undefined });
  console.log(JSON.stringify(res, null, 2));
}

async function cmdExport() {
  const format = positional[0];
  if (!format) { console.error("Usage: node src/cli.js export <format> [--out file] [--demo]"); process.exit(1); }
  const rt = makeRuntime({ demo: flags.demo });
  const out = await exportDesign(rt.project.design, format, {
    schedule: rt.ensureSchedule(),
    view: flags.view,
    width: flags.width ? Number(flags.width) : undefined,
    height: flags.height ? Number(flags.height) : undefined,
  });
  const path = flags.out || join(rt.dataDir, "exports", out.filename);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, out.data);
  console.log(JSON.stringify({ ok: true, format: out.format, path, bytes: out.bytes, filename: out.filename }));
}

async function cmdImport() {
  const file = positional[0] || flags.file;
  if (!file) { console.error("Usage: node src/cli.js import <file> [--out design.json]"); process.exit(1); }
  const ext = file.split(".").pop().toLowerCase();
  const data = await readFile(file);
  const design = importDesign(data, flags.format || ext, { name: flags.name || "Imported Design" });
  const out = flags.out || join(process.cwd(), "data", `imported-${Date.now()}.json`);
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(design, null, 2));
  console.log(JSON.stringify({ ok: true, format: flags.format || ext, out, summary: designSummary(design), report: verifyDesign(design) }, null, 2));
}

async function cmdTakeoff() {
  const rt = makeRuntime({ demo: flags.demo });
  const takeoff = computeTakeoff(rt.project.design, { rates: rt.project.rates });
  if (flags.csv) {
    const csv = takeoffCSV(rt.project.design, { rates: rt.project.rates });
    if (flags.out) { await mkdir(dirname(flags.out), { recursive: true }); await writeFile(flags.out, csv); console.log(JSON.stringify({ ok: true, out: flags.out, bytes: Buffer.byteLength(csv) })); }
    else console.log(csv);
  } else {
    console.log(JSON.stringify(takeoff, null, 2));
  }
}

async function cmdGantt() {
  const rt = makeRuntime({ demo: flags.demo });
  const schedule = rt.ensureSchedule();
  const gantt = buildGantt(schedule);
  const svg = renderGanttSVG(schedule, { day: flags.day ? Number(flags.day) : null, gantt });
  if (flags.out) { await mkdir(dirname(flags.out), { recursive: true }); await writeFile(flags.out, svg); }
  console.log(JSON.stringify({ ok: true, rows: gantt.rows.length, critical: gantt.criticalIds.length, durationDays: gantt.durationDays, totalCost: gantt.totalCost, out: flags.out || null, svgBytes: Buffer.byteLength(svg) }, null, 2));
}

async function cmdCashflow() {
  const rt = makeRuntime({ demo: flags.demo });
  const schedule = rt.ensureSchedule();
  const cf = cashflow(schedule);
  const svg = renderCashflowSVG(schedule);
  if (flags.out) { await mkdir(dirname(flags.out), { recursive: true }); await writeFile(flags.out, svg); }
  console.log(JSON.stringify({ ok: true, total: cf.total, peakDay: cf.peakDay, peakCost: cf.peakCost, durationDays: cf.durationDays, out: flags.out || null, svgBytes: Buffer.byteLength(svg) }, null, 2));
}

async function cmdVerify() {
  const rt = makeRuntime({ demo: flags.demo !== false });
  const report = verifyDesign(rt.project.design);
  const recovery = await recoveryStatus();
  console.log(JSON.stringify({ ok: report.ok, report, summary: designSummary(rt.project.design), recovery }, null, 2));
  if (!report.ok) process.exitCode = 1;
}

async function cmdRecovery() {
  const sub = positional[0] || "status";
  if (sub === "status") {
    console.log(JSON.stringify(await recoveryStatus(), null, 2));
  } else if (sub === "start") {
    const res = await startRecoveryBridges({ sketchupPort: Number(flags.sketchupPort || 4571), autocadPort: Number(flags.autocadPort || 4572), runtime: flags.runtime || "node" });
    console.log(JSON.stringify(res, null, 2));
    console.log("Recovery bridges running. Press Ctrl+C to stop.");
    const stop = async () => { await stopRecoveryBridges(); process.exit(0); };
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    await new Promise(() => {});
  } else if (sub === "stop") {
    console.log(JSON.stringify(await stopRecoveryBridges(), null, 2));
  } else if (sub === "verify") {
    const rt = makeRuntime({ demo: flags.demo !== false });
    const res = await verifyRecovery(rt.project.design);
    console.log(JSON.stringify(res, null, 2));
    if (!res.ok) process.exitCode = 1;
  } else {
    console.error("Usage: node src/cli.js recovery status|start|stop|verify");
    process.exit(1);
  }
}

async function cmdAutocad() {
  const sub = positional[0] || "check";
  if (sub === "check") { console.log(JSON.stringify(await autocadStatus(), null, 2)); return; }
  if (sub === "bridge") {
    const b = await ensureAutocadBridge({ port: Number(flags.port || 4572) });
    console.log(JSON.stringify({ ok: true, url: b.url, port: b.port }));
    await new Promise(() => {});
    return;
  }
  const rt = makeRuntime({ demo: flags.demo !== false });
  if (sub === "dwg") {
    const out = await autocadExportDWG(rt.project.design, { path: flags.out });
    console.log(JSON.stringify({ ok: true, path: out.path, bytes: out.bytes }));
  } else if (sub === "dxf") {
    const out = await autocadExportDXF(rt.project.design, { path: flags.out });
    console.log(JSON.stringify({ ok: true, path: out.path, bytes: out.bytes }));
  } else if (sub === "script") {
    const text = flags.file ? await readFile(flags.file, "utf8") : (flags.text || positional.slice(1).join(" "));
    console.log(JSON.stringify(await autocadCom("script", { text }), null, 2));
  } else if (sub === "lisp") {
    const code = flags.file ? await readFile(flags.file, "utf8") : (flags.code || positional.slice(1).join(" "));
    console.log(JSON.stringify(await autocadCom("lisp", { code }), null, 2));
  } else if (sub === "render") {
    console.log(JSON.stringify(await autocadCom("export_png", { path: flags.out, width: Number(flags.width || 1600), height: Number(flags.height || 900) }), null, 2));
  } else {
    console.error("Usage: node src/cli.js autocad check|dwg|dxf|script|lisp|render|bridge");
    process.exit(1);
  }
}

async function cmdSketchup() {
  const sub = positional[0] || "status";
  if (sub === "status") { console.log(JSON.stringify(await sketchupStatus(), null, 2)); return; }
  if (sub === "bridge") {
    const b = await ensureSketchupBridge({ port: Number(flags.port || 4571), runtime: flags.runtime || "node" });
    console.log(JSON.stringify({ ok: true, url: b.url, port: b.port, runtime: flags.runtime || "node" }));
    await new Promise(() => {});
    return;
  }
  const rt = makeRuntime({ demo: flags.demo !== false });
  if (sub === "save") {
    const out = flags.out || join(rt.dataDir, "exports", "model.skp");
    const res = await rt.runTool("selm.sketchup.save", { path: out });
    console.log(JSON.stringify(res, null, 2));
  } else if (sub === "screenshot") {
    const out = flags.out || join(rt.dataDir, "exports", "sketchup.png");
    const res = await rt.runTool("selm.sketchup.screenshot", { path: out, width: Number(flags.width || 1600), height: Number(flags.height || 900) });
    console.log(JSON.stringify(res, null, 2));
  } else if (sub === "export") {
    const fmt = positional[1] || flags.format || "glb";
    const out = flags.out || join(rt.dataDir, "exports", `sketchup.${fmt}`);
    const res = await rt.runTool("selm.sketchup.export", { format: fmt, path: out });
    console.log(JSON.stringify(res, null, 2));
  } else if (sub === "import") {
    const file = flags.file || positional[1];
    if (!file) { console.error("Usage: node src/cli.js sketchup import --file model.dxf"); process.exit(1); }
    const fmt = file.split(".").pop().toLowerCase();
    const res = await rt.runTool("selm.sketchup.import", { format: fmt, path: file });
    console.log(JSON.stringify(res, null, 2));
  } else if (sub === "reverse") {
    const res = await rt.runTool("selm.sketchup.reverse_sync", {});
    console.log(JSON.stringify(res, null, 2));
  } else {
    console.error("Usage: node src/cli.js sketchup status|bridge|save|screenshot|export|import|reverse");
    process.exit(1);
  }
}

async function cmdFeedback() {
  const { join } = await import("node:path");
  const dataDir = flags.data || join(process.cwd(), "data");
  const sub = positional[0] || "list";
  if (sub === "add") {
    const message = positional.slice(1).join(" ") || flags.message || "";
    const made = await addFeedback(dataDir, {
      message,
      kind: flags.kind || "idea",
      severity: flags.severity || "medium",
      contact: flags.contact || "",
      route: flags.route || "",
      source: "cli",
    }, { edition: "SELM Deterministic 1.33.0", project: flags.project || "SELM CLI" });
    if (!made.ok) { console.error("feedback rejected: " + made.errors.join("; ")); process.exit(1); }
    console.log(JSON.stringify(made.entry, null, 2));
    return;
  }
  if (sub === "list") {
    const items = await listFeedback(dataDir, { status: flags.status || "", kind: flags.kind || "" });
    if (flags.json) return console.log(JSON.stringify({ items, stats: feedbackStats(items) }, null, 2));
    if (!items.length) return console.log("inbox is empty");
    for (const it of items) {
      console.log(`${it.id}  ${it.createdAt}  ${it.kind}/${it.severity}  [${it.status}]  ${it.message.slice(0, 90)}`);
    }
    const st = feedbackStats(items);
    console.log(`— ${st.total} item(s): new ${st.byStatus.new}, triaged ${st.byStatus.triaged}, resolved ${st.byStatus.resolved}, closed ${st.byStatus.closed}`);
    return;
  }
  if (sub === "inbox" || sub === "export") {
    const items = await listFeedback(dataDir, { status: flags.status || "" });
    const md = flags.csv ? feedbackToCSV(items) : feedbackToMarkdown(items);
    if (flags.out) { await writeFile(flags.out, md); console.log("wrote " + flags.out); } else console.log(md);
    return;
  }
  if (sub === "status") {
    const id = positional[1], status = positional[2];
    if (!id || !status) { console.error("usage: feedback status <id> <new|triaged|resolved|closed> [--note x]"); process.exit(1); }
    const upd = await updateFeedbackStatus(dataDir, id, status, flags.note || "");
    if (!upd.ok) { console.error(upd.error); process.exit(1); }
    console.log(JSON.stringify(upd.item, null, 2));
    return;
  }
  console.error("Usage: feedback add|list|inbox|status");
  process.exit(1);
}

async function cmdLauncher() {
  const sub = positional[0] || "list";
  const home = flags.home || undefined;
  const baseUrl = flags.server || process.env.SELM_SERVER_URL || "http://127.0.0.1:4580";
  const print = (obj) => console.log(JSON.stringify(obj, null, 2));
  if (sub === "list") {
    const st = await launcherState({ home, baseUrl });
    if (flags.json) return print(st);
    console.log(`active: ${st.active || "(none)"} | latest: ${st.manifest?.latest || "?"} | server: ${st.server.status}`);
    for (const v of st.versions) console.log(`${v.active ? "*" : " "} ${v.version}  ${v.installed ? "installed" : "available"}  ${v.tag || ""}`);
    return;
  }
  if (sub === "install" || sub === "reinstall") {
    const version = positional[1];
    if (!version) { console.error("usage: launcher " + sub + " <version>"); process.exit(1); }
    const res = sub === "install" ? installVersion(home, version, { force: flags.force === true }) : reinstallVersion(home, version);
    print(res);
    if (!res.ok) process.exit(1);
    return;
  }
  if (sub === "switch") {
    const version = positional[1];
    if (!version) { console.error("usage: launcher switch <version> [--force]"); process.exit(1); }
    const res = switchVersion(home, version, { force: flags.force === true });
    print(res);
    if (!res.ok) process.exit(1);
    return;
  }
  if (sub === "uninstall") {
    const version = positional[1];
    if (!version) { console.error("usage: launcher uninstall <version> [--confirm]"); process.exit(1); }
    const res = uninstallVersion(home, version, { confirm: flags.confirm === true });
    print(res);
    if (!res.ok) process.exit(1);
    return;
  }
  if (sub === "data") {
    const action = positional[1] || "status";
    if (action === "backup") return print(backupData(home));
    return print(dataStatus(home));
  }
  if (sub === "account") {
    const action = positional[1];
    if (action === "logout") return print(logout(home));
    if (action === "delete") {
      const res = deleteAccount(home, { confirm: flags.confirm === true });
      print(res);
      if (!res.ok) process.exit(1);
      return;
    }
    console.error("usage: launcher account logout|delete --confirm");
    process.exit(1);
  }
  if (sub === "server") {
    const st = await launcherState({ home, baseUrl });
    return print({ baseUrl, ...st.server });
  }
  if (sub === "docs") {
    const p = positional[1];
    if (!p) {
      const docs = listDocs();
      if (flags.json) return print(docs);
      for (const d of docs) console.log(`${d.path}  (${d.bytes} B)  ${d.title}`);
      return;
    }
    const res = readDoc(p);
    if (!res.ok) { console.error(res.error); process.exit(1); }
    console.log(res.content);
    return;
  }
  if (sub === "preview") {
    const name = positional[1];
    if (!name) {
      const list = listPreviews();
      if (flags.json) return print(list);
      for (const p of list) console.log(`${p.name}  (${p.bytes} B)  ${p.title}`);
      return;
    }
    const pv = readPreview(name);
    if (!pv) { console.error("Unknown preview: " + name); process.exit(1); }
    return print({ name: pv.name, path: pv.path, bytes: pv.buffer.length });
  }
  if (sub === "manifest") {
    return print(loadManifest({ home }));
  }
  console.error("usage: launcher <list|install|reinstall|switch|uninstall|data|account|server|docs|preview>");
  process.exit(1);
}

try {
  if (cmd === "demo") await cmdDemo();
  else if (cmd === "agent") await cmdAgent();
  else if (cmd === "web") await cmdWeb();
  else if (cmd === "feedback") await cmdFeedback();
  else if (cmd === "launcher") await cmdLauncher();
  else if (cmd === "mcp") await cmdMcp();
  else if (cmd === "nano") await cmdNano();
  else if (cmd === "install-sketchup") await cmdInstallSketchup();
  else if (cmd === "autocad") await cmdAutocad();
  else if (cmd === "sketchup") await cmdSketchup();
  else if (cmd === "recovery") await cmdRecovery();
  else if (cmd === "walkthrough") await cmdWalkthrough();
  else if (cmd === "export") await cmdExport();
  else if (cmd === "import") await cmdImport();
  else if (cmd === "takeoff") await cmdTakeoff();
  else if (cmd === "gantt") await cmdGantt();
  else if (cmd === "cashflow") await cmdCashflow();
  else if (cmd === "verify") await cmdVerify();
  else if (cmd === "bridges") await cmdBridges();
  else if (cmd === "--version" || cmd === "-v" || cmd === "version") console.log("SELM Deterministic 1.33.0");
  else if (cmd === "help" || cmd === "--help" || cmd === "-h") printHelp();
  else { console.error(`Unknown command: ${cmd}`); printHelp(); process.exit(1); }
} catch (e) {
  console.error("Error:", e.stack || e.message || e);
  process.exit(1);
}
