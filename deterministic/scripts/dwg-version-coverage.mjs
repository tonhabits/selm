#!/usr/bin/env node
// DWG/SKP version coverage: imports real LibreDWG test-data samples across every DWG version
// and verifies SELM's own DWG/SKP export -> import round-trip.
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, basename } from "node:path";
import { importDesign, exportDesign } from "../src/core/formats.js";
import { buildParametricDesign } from "../src/core/parametric.js";

// Fixtures are NOT bundled (LibreDWG test-data is GPL-3.0 and large). Point LIBREDWG_TEST_DATA at a
// checkout of https://github.com/LibreDWG/libredwg `test/test-data` (or a read-only mount) before running.
const testData = process.env.LIBREDWG_TEST_DATA || "/data/tmp/libredwg/test/test-data";
const outDir = process.argv[2] || "benchmarks/rust";
if (!existsSync(testData)) {
  console.error(`LibreDWG test-data not found at ${testData}. Set LIBREDWG_TEST_DATA to a checkout/mount of libredwg/test/test-data.`);
  process.exit(2);
}
const versions = ["r2.6", "r2.10", "r9", "r10", "r11", "r12", "r13", "r14", "2000", "2004", "2007", "2010", "2013", "2018"];
const perVersion = Number(process.env.PER_VERSION || 4);
const rows = [];
for (const ver of versions) {
  const dir = join(testData, ver);
  if (!existsSync(dir)) continue;
  const files = (await readdir(dir)).filter((f) => f.toLowerCase().endsWith(".dwg")).sort().slice(0, perVersion);
  for (const f of files) {
    const path = join(dir, f);
    const bytes = await readFile(path);
    const header = bytes.subarray(0, 6).toString("latin1");
    let ok = false, elements = 0, error = null, solids = 0;
    try {
      const design = importDesign(new Uint8Array(bytes), "dwg", { name: basename(f) });
      elements = design.elements.length;
      solids = design.elements.reduce((n, e) => n + (e.solids?.length || 0), 0);
      ok = elements > 0;
      if (!ok) error = "no elements recovered";
    } catch (e) {
      error = String(e.message || e).slice(0, 160);
    }
    rows.push({ version: ver, file: f, header, bytes: bytes.length, ok, elements, solids, error });
  }
}
const byVersion = {};
for (const r of rows) {
  const b = byVersion[r.version] || (byVersion[r.version] = { files: 0, ok: 0, elements: 0, solids: 0 });
  b.files++; if (r.ok) { b.ok++; b.elements += r.elements; b.solids += r.solids; }
}
// round-trip: SELM export -> import for demo + 752
const rt = [];
const designs = [["demo-rumah-2br", buildParametricDesign({ preset: "standard" }, { name: "Demo House" }).design]];
const benchPath = process.env.BENCH752_JSON || "/data/tmp/rs-rel-bench/752-high-st.json";
if (existsSync(benchPath)) designs.push(["752-high-st", JSON.parse(await readFile(benchPath, "utf8"))]);
for (const [name, design] of designs) {
  for (const fmt of ["dwg", "skp"]) {
    const res = await exportDesign(design, fmt, { filename: name });
    const bytes = new Uint8Array(res.data);
    let ok = false, elements = 0, error = null;
    try {
      const back = importDesign(bytes, fmt, { name });
      elements = back.elements.length;
      ok = elements === design.elements.length;
      if (!ok) error = `element count ${elements} != ${design.elements.length}`;
    } catch (e) { error = String(e.message || e).slice(0, 160); }
    rt.push({ design: name, format: fmt, bytes: bytes.length, header: Buffer.from(bytes.subarray(0, 8)).toString("latin1"), elements, expected: design.elements.length, ok, error });
  }
}
const summary = {
  generatedAt: new Date().toISOString(),
  source: "LibreDWG test-data (GPL-3.0 test samples, used only as import fixtures)",
  versions: versions.filter((v) => byVersion[v]),
  total: rows.length,
  passed: rows.filter((r) => r.ok).length,
  byVersion,
  rows,
  roundTrip: rt,
};
await mkdir(outDir, { recursive: true });
await writeFile(join(outDir, "dwg-version-coverage.json"), JSON.stringify(summary, null, 2));
const md = [];
md.push("# DWG / SKP version coverage", "");
md.push(`Generated: ${summary.generatedAt}`, "");
md.push(`Fixtures: ${summary.total} real DWG files from LibreDWG test-data across ${summary.versions.length} versions (r2.6 → 2018).`, "");
md.push("| Version | Files | Imported | Elements | Solids |", "|---|---|---|---|---|");
for (const v of summary.versions) {
  const b = byVersion[v];
  md.push(`| ${v} | ${b.files} | ${b.ok}/${b.files} | ${b.elements} | ${b.solids} |`);
}
md.push("", `Total: ${summary.passed}/${summary.total} fixtures imported with recovered elements.`, "");
md.push("## SELM export → import round-trip", "", "| Design | Format | Bytes | Header | Elements | Expected | OK |", "|---|---|---|---|---|---|---|");
for (const r of rt) md.push(`| ${r.design} | ${r.format} | ${r.bytes} | ${JSON.stringify(r.header)} | ${r.elements} | ${r.expected} | ${r.ok ? "yes" : "no: " + r.error} |`);
md.push("", "## Per-file results", "", "| Version | File | Header | Bytes | OK | Elements | Solids | Error |", "|---|---|---|---|---|---|---|---|");
for (const r of rows) md.push(`| ${r.version} | ${r.file} | ${r.header} | ${r.bytes} | ${r.ok ? "yes" : "no"} | ${r.elements} | ${r.solids} | ${r.error || ""} |`);
await writeFile(join(outDir, "dwg-version-coverage.md"), md.join("\n") + "\n");
console.log(`coverage: ${summary.passed}/${summary.total} imported across ${summary.versions.length} versions`);
for (const v of summary.versions) { const b = byVersion[v]; console.log(`  ${v}: ${b.ok}/${b.files} files, ${b.elements} elements, ${b.solids} solids`); }
for (const r of rt) console.log(`  roundtrip ${r.design} ${r.format}: ${r.ok ? "OK" : "FAIL " + r.error} (${r.elements}/${r.expected}, ${r.bytes} bytes)`);
