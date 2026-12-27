#!/usr/bin/env node
// Bridge between the Rust SELM engine (selm-rs) and the JS DWG/SKP recovery engines.
// Usage:
//   node scripts/rs-bridge.mjs import <file.dwg|file.skp> [--out design.json]
//   node scripts/rs-bridge.mjs export <design.json> --format dwg|skp [--out file]
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { exportDesign, importDesign } from "../src/core/formats.js";

const [cmd, ...rest] = process.argv.slice(2);
const flags = {};
const pos = [];
for (let i = 0; i < rest.length; i++) {
  const a = rest[i];
  if (a.startsWith("--")) { flags[a.slice(2)] = rest[i + 1]; i++; } else pos.push(a);
}

if (cmd === "import") {
  const file = pos[0];
  if (!file) { console.error("Usage: rs-bridge.mjs import <file.dwg|skp> [--out design.json]"); process.exit(1); }
  const ext = (flags.format || file.split(".").pop()).toLowerCase();
  const data = await readFile(file);
  const design = importDesign(data, ext, { name: flags.name || "Imported Design" });
  const out = flags.out || file.replace(/\.[^.]+$/, "") + ".json";
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, JSON.stringify(design, null, 2));
  console.log(JSON.stringify({ ok: true, out, format: ext, elements: design.elements.length }));
} else if (cmd === "export") {
  const file = pos[0];
  if (!file) { console.error("Usage: rs-bridge.mjs export <design.json> --format dwg|skp [--out file]"); process.exit(1); }
  const design = JSON.parse(await readFile(file, "utf8"));
  const format = (flags.format || "dwg").toLowerCase();
  const res = await exportDesign(design, format, { filename: flags.name });
  const out = flags.out || res.filename;
  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, res.data);
  console.log(JSON.stringify({ ok: true, out, format: res.format, bytes: res.bytes }));
} else {
  console.error("Usage: rs-bridge.mjs import <file.dwg|skp> [--out design.json] | export <design.json> --format dwg|skp [--out file]");
  process.exit(1);
}
