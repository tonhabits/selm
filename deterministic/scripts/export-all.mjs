#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SelmRuntime } from "../src/agent/runtime.js";
import { exportDesign } from "../src/core/formats.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let outDir = join(__dirname, "..", "dist");
let preset = "standard";
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") outDir = resolve(args[++i]);
  else if (args[i] === "--preset") preset = args[++i];
}
await mkdir(outDir, { recursive: true });
const rt = new SelmRuntime({ name: "SELM Deterministic Demo", dataDir: join(outDir, ".data"), demo: true });
if (preset !== "standard") await rt.runTool("selm.parametric.preset", { name: preset });
const schedule = rt.ensureSchedule();
const formats = ["dwg", "dxf", "skp", "glb", "obj", "stl", "ifc", "dae", "png", "json", "dsl", "html", "walkthrough.html", "gantt.svg", "cashflow.svg", "takeoff.csv", "schedule.csv", "schedule.json"];
const manifest = { edition: "SELM Deterministic 1.19.0", preset, project: rt.project.name, generatedAt: new Date().toISOString(), files: [] };
for (const fmt of formats) {
  const out = await exportDesign(rt.project.design, fmt, { schedule, width: 1600, height: 900, filename: "selm-demo" });
  const path = join(outDir, out.filename);
  await writeFile(path, out.data);
  manifest.files.push({ format: fmt, filename: out.filename, bytes: out.bytes, mime: out.mime });
}
for (const view of ["plan", "axon"]) {
  const out = await exportDesign(rt.project.design, "svg", { schedule, view, filename: "selm-demo" });
  const path = join(outDir, out.filename);
  await writeFile(path, out.data);
  manifest.files.push({ format: "svg", view, filename: out.filename, bytes: out.bytes, mime: out.mime });
}
manifest.summary = rt.summary().design;
manifest.takeoff = rt.takeoff().totals;
await writeFile(join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify({ ok: true, outDir, files: manifest.files.length, takeoff: manifest.takeoff }, null, 2));
