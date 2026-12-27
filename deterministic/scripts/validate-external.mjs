#!/usr/bin/env node
// External validation of SELM exports with real third-party tools:
//   - ezdxf (Python)          DXF audit + entity/layer/block counts
//   - IfcOpenShell (Python)   IFC4 schema + validation + spatial structure
//   - trimesh (Python)        GLB/OBJ/STL geometry load, bounds, volume, watertight
//   - Pillow (Python)         PNG render dimensions + non-blank check
//   - Khronos glTF-Validator  GLB validation (errors/warnings/infos)
//   - GNU LibreDWG CLI        DWG -> DXF conversion + real-world DWG import samples
//
// Usage:
//   node scripts/validate-external.mjs --libredwg /tmp/libredwg/programs \
//     --gltf-validator /tmp/gltfval/node_modules/gltf-validator/index.js \
//     --samples /tmp/libredwg/test/test-data
import { mkdir, writeFile, readFile, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { buildParametricDesign } from "../src/core/parametric.js";
import { exportDesign, importDesign } from "../src/core/formats.js";
import { designSummary } from "../src/core/design-graph.js";
import { runBenchmark } from "./bench-752.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("--")) {
    const k = a.slice(2);
    const n = argv[i + 1];
    if (n && !n.startsWith("--")) { flags[k] = n; i++; } else flags[k] = true;
  }
}
const OUT_JSON = resolve(flags.out || join(__dirname, "..", "benchmarks", "external-validation.json"));
const OUT_MD = resolve(flags.md || join(__dirname, "..", "benchmarks", "external-validation.md"));
const WORK = resolve(flags.tmp || join(tmpdir(), `selm-ext-${process.pid}`));
const LIBREDWG_DIR = flags.libredwg ? resolve(flags.libredwg) : null;
const GLTF_VALIDATOR = flags["gltf-validator"] || process.env.GLTF_VALIDATOR || "gltf-validator";
const SAMPLES_DIR = flags.samples ? resolve(flags.samples) : null;

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: "utf8", timeout: opts.timeout || 120000, ...opts });
  return { status: r.status, stdout: r.stdout || "", stderr: r.stderr || "", error: r.error ? String(r.error.message || r.error) : null };
}

async function main() {
  await mkdir(WORK, { recursive: true });
  const demo = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2, bathrooms: 1, roofType: "gable", road: true, stair: true, columns: true, furniture: true, sunlight: false }).design;
  const { design: bench } = await runBenchmark();
  const files = {};
  for (const [label, design, base] of [["demo", demo, "selm-demo"], ["752", bench, "752-high-st-9-apartments"]]) {
    files[label] = {};
    for (const fmt of ["dxf", "dwg", "skp", "glb", "obj", "stl", "ifc", "dae", "png", "walkthrough.html"]) {
      const out = await exportDesign(design, fmt, { filename: base });
      const ext = out.filename.split(".").pop();
      const path = join(WORK, `${label}.${ext}`);
      await writeFile(path, out.data);
      files[label][fmt] = { path, bytes: out.bytes, filename: out.filename };
    }
  }
  const manifest = {
    dxf: [
      { label: "demo DXF", path: files.demo.dxf.path },
      { label: "752 benchmark DXF", path: files["752"].dxf.path },
    ],
    ifc: [
      { label: "demo IFC", path: files.demo.ifc.path },
      { label: "752 benchmark IFC", path: files["752"].ifc.path },
    ],
    mesh: [
      { label: "demo GLB", path: files.demo.glb.path },
      { label: "demo OBJ", path: files.demo.obj.path },
      { label: "demo STL", path: files.demo.stl.path },
      { label: "752 benchmark GLB", path: files["752"].glb.path },
    ],
    png: [{ label: "demo PNG render", path: files.demo.png.path }],
  };
  const py = run("python3", [join(__dirname, "validate_external.py")], { input: JSON.stringify(manifest), timeout: 180000 });
  if (py.status !== 0) throw new Error(`validate_external.py failed: ${py.stderr || py.error}`);
  const pythonResults = JSON.parse(py.stdout);

  // Khronos glTF-Validator
  let gltfResults = { version: null, results: [] };
  try {
    const spec = GLTF_VALIDATOR.startsWith("/") || GLTF_VALIDATOR.startsWith(".") ? pathToFileURL(resolve(GLTF_VALIDATOR)).href : GLTF_VALIDATOR;
    const mod = await import(spec);
    const validateBytes = mod.validateBytes || mod.default?.validateBytes;
    gltfResults.version = typeof mod.version === "function" ? mod.version() : mod.version || null;
    for (const [label, path] of [["demo GLB", files.demo.glb.path], ["752 benchmark GLB", files["752"].glb.path]]) {
      const buf = await readFile(path);
      const report = await validateBytes(new Uint8Array(buf), { uri: path.split("/").pop(), maxIssues: 200 });
      if (!gltfResults.version && report.validatorVersion) gltfResults.version = report.validatorVersion;
      const codes = {};
      for (const m of report.issues.messages) codes[m.code] = (codes[m.code] || 0) + 1;
      gltfResults.results.push({
        label, ok: report.issues.numErrors === 0,
        validatorVersion: report.validatorVersion,
        errors: report.issues.numErrors, warnings: report.issues.numWarnings,
        infos: report.issues.numInfos, hints: report.issues.numHints,
        issueCodes: codes,
        info: report.info,
      });
    }
  } catch (e) {
    gltfResults.error = String(e.message || e);
  }

  // GNU LibreDWG CLI
  const libredwg = { available: false, version: null, results: [] };
  if (LIBREDWG_DIR && existsSync(join(LIBREDWG_DIR, "dwgread"))) {
    libredwg.available = true;
    const ver = run(join(LIBREDWG_DIR, "dwgread"), ["--version"]);
    libredwg.version = (ver.stdout || ver.stderr || "").split("\n")[0].trim();
    for (const [label, path] of [["demo DWG", files.demo.dwg.path], ["752 benchmark DWG", files["752"].dwg.path]]) {
      const outDxf = path.replace(/\.dwg$/, "-libredwg.dxf");
      const r = run(join(LIBREDWG_DIR, "dwgread"), ["-O", "DXF", "-o", outDxf, path], { timeout: 120000 });
      const entry = { label, exitCode: r.status, stderr: (r.stderr || "").trim().slice(0, 300), output: outDxf, outputBytes: existsSync(outDxf) ? (await readFile(outDxf)).length : 0 };
      if (existsSync(outDxf)) {
        const py2 = run("python3", [join(__dirname, "validate_external.py")], { input: JSON.stringify({ dxf: [{ label: `${label} → LibreDWG DXF`, path: outDxf }] }), timeout: 120000 });
        if (py2.status === 0) entry.ezdxf = JSON.parse(py2.stdout).ezdxf.results[0];
      }
      libredwg.results.push(entry);
    }
  }

  // Real-world DWG import samples (LibreDWG test-data)
  const samples = { available: false, dir: SAMPLES_DIR, root: [], versions: [] };
  if (SAMPLES_DIR && existsSync(SAMPLES_DIR)) {
    samples.available = true;
    const rootFiles = (await readdir(SAMPLES_DIR)).filter((f) => f.endsWith(".dwg")).sort();
    for (const f of rootFiles) {
      const entry = { file: f, ok: false };
      try {
        const d = importDesign(await readFile(join(SAMPLES_DIR, f)), "dwg");
        entry.ok = true;
        entry.elements = d.elements.length;
        entry.types = [...new Set(d.elements.map((e) => e.type))];
        if (f === "example_2000.dwg") {
          const dxf = await exportDesign(d, "dxf", { filename: "example-2000-imported" });
          const p = join(WORK, "example-2000-imported.dxf");
          await writeFile(p, dxf.data);
          const py3 = run("python3", [join(__dirname, "validate_external.py")], { input: JSON.stringify({ dxf: [{ label: "example_2000.dwg → SELM import → DXF", path: p }] }), timeout: 120000 });
          if (py3.status === 0) entry.roundTripEzdxf = JSON.parse(py3.stdout).ezdxf.results[0];
        }
      } catch (e) {
        entry.error = String(e.message || e).slice(0, 200);
      }
      samples.root.push(entry);
    }
    for (const ver of ["2000", "2004", "2007", "2010", "2013", "2018"]) {
      const dir = join(SAMPLES_DIR, ver);
      if (!existsSync(dir)) continue;
      const list = (await readdir(dir)).filter((f) => f.endsWith(".dwg")).sort();
      let ok = 0, fail = 0, elems = 0;
      const failures = [];
      for (const f of list) {
        try {
          const d = importDesign(await readFile(join(dir, f)), "dwg");
          ok++;
          elems += d.elements.length;
        } catch (e) {
          fail++;
          if (failures.length < 5) failures.push({ file: f, error: String(e.message || e).slice(0, 160) });
        }
      }
      samples.versions.push({ version: ver, files: list.length, ok, fail, avgElements: ok ? Math.round(elems / ok) : 0, failures });
    }
  }

  const summary = {
    ezdxf: pythonResults.ezdxf?.results.every((r) => r.ok && r.auditErrors === 0),
    ifcopenshell: pythonResults.ifcopenshell?.results.every((r) => r.ok && r.validationIssues === 0),
    trimesh: pythonResults.trimesh?.results.every((r) => r.ok),
    pillow: pythonResults.pillow?.results.every((r) => r.ok && r.nonBlank),
    gltfValidator: gltfResults.results.length ? gltfResults.results.every((r) => r.ok) : null,
    libredwgCli: libredwg.available ? libredwg.results.every((r) => r.exitCode === 0 && r.outputBytes > 0) : null,
    dwgImportSamples: samples.available ? samples.root.every((r) => r.ok) && samples.versions.every((v) => v.fail === 0) : null,
  };
  const result = {
    benchmark: "SELM Deterministic — external tool validation",
    generatedAt: new Date().toISOString(),
    tools: {
      ezdxf: pythonResults.ezdxf?.version,
      ifcopenshell: pythonResults.ifcopenshell?.version,
      trimesh: pythonResults.trimesh?.version,
      pillow: pythonResults.pillow?.version,
      gltfValidator: gltfResults.version,
      libredwg: libredwg.version,
    },
    files: Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Object.fromEntries(Object.entries(v).map(([f, x]) => [f, { bytes: x.bytes, filename: x.filename }]))])),
    ezdxf: pythonResults.ezdxf,
    ifcopenshell: pythonResults.ifcopenshell,
    trimesh: pythonResults.trimesh,
    pillow: pythonResults.pillow,
    gltfValidator: gltfResults,
    libredwgCli: libredwg,
    dwgImportSamples: samples,
    summary,
  };
  await mkdir(dirname(OUT_JSON), { recursive: true });
  await writeFile(OUT_JSON, JSON.stringify(result, null, 2));

  const md = [];
  md.push("# SELM Deterministic — External Tool Validation");
  md.push("");
  md.push(`Generated: ${result.generatedAt}`);
  md.push("");
  md.push("| Tool | Version | Result |");
  md.push("|---|---|---|");
  md.push(`| ezdxf (DXF audit) | ${result.tools.ezdxf} | ${summary.ezdxf ? "PASS" : "FAIL"} |`);
  md.push(`| IfcOpenShell (IFC4 validation) | ${result.tools.ifcopenshell} | ${summary.ifcopenshell ? "PASS" : "FAIL"} |`);
  md.push(`| trimesh (GLB/OBJ/STL) | ${result.tools.trimesh} | ${summary.trimesh ? "PASS" : "FAIL"} |`);
  md.push(`| Pillow (PNG render) | ${result.tools.pillow} | ${summary.pillow ? "PASS" : "FAIL"} |`);
  md.push(`| Khronos glTF-Validator | ${result.tools.gltfValidator || "—"} | ${summary.gltfValidator === null ? "not run" : summary.gltfValidator ? "PASS" : "FAIL"} |`);
  md.push(`| GNU LibreDWG CLI | ${result.tools.libredwg || "—"} | ${summary.libredwgCli === null ? "not run" : summary.libredwgCli ? "PASS" : "FAIL"} |`);
  md.push(`| Real-world DWG import (LibreDWG test-data) | — | ${summary.dwgImportSamples === null ? "not run" : summary.dwgImportSamples ? "PASS" : "FAIL"} |`);
  md.push("");
  md.push("## ezdxf — DXF audit");
  md.push("");
  md.push("| File | DXF version | Entities | Layers | Blocks | Audit errors | Audit fixes | Types |");
  md.push("|---|---|---:|---:|---:|---:|---:|---|");
  for (const r of result.ezdxf?.results || []) md.push(`| ${r.label} | ${r.dxfversion || "—"} | ${r.entities ?? "—"} | ${r.layers ?? "—"} | ${r.blocks ?? "—"} | ${r.auditErrors ?? "—"} | ${r.auditFixes ?? "—"} | ${r.types ? Object.entries(r.types).map(([k, v]) => `${k}:${v}`).join(", ") : r.error || ""} |`);
  md.push("");
  md.push("## IfcOpenShell — IFC4 validation");
  md.push("");
  md.push("| File | Schema | Entities | Validation issues | Products / with geometry | Spatial (Project/Site/Building/Storey) |");
  md.push("|---|---|---:|---:|---|---|");
  for (const r of result.ifcopenshell?.results || []) md.push(`| ${r.label} | ${r.schema || "—"} | ${r.entities ?? "—"} | ${r.validationIssues ?? "—"} | ${r.products ?? "—"} / ${r.productsWithGeometry ?? "—"} | ${r.spatial ? Object.values(r.spatial).join("/") : r.error || ""} |`);
  md.push("");
  md.push("## trimesh — mesh load");
  md.push("");
  md.push("| File | Vertices | Faces | Extents (m) | Volume (m³) | Area (m²) | Watertight |");
  md.push("|---|---:|---:|---|---:|---:|---|");
  for (const r of result.trimesh?.results || []) md.push(`| ${r.label} | ${r.vertices ?? "—"} | ${r.faces ?? "—"} | ${r.extents ? r.extents.join(" × ") : r.error || ""} | ${r.volume ?? "—"} | ${r.area ?? "—"} | ${r.watertight ?? "—"} |`);
  md.push("");
  md.push("## Pillow — PNG render");
  md.push("");
  md.push("| File | Size | Mode | Unique colors | Stddev RGB | Non-blank |");
  md.push("|---|---|---|---:|---|---|");
  for (const r of result.pillow?.results || []) md.push(`| ${r.label} | ${r.width}×${r.height} | ${r.mode} | ${r.uniqueColors} | ${r.stddev?.join(", ")} | ${r.nonBlank} |`);
  md.push("");
  md.push("## Khronos glTF-Validator — GLB");
  md.push("");
  md.push("| File | Errors | Warnings | Infos | Hints | Generator | Draw calls | Vertices | Triangles | Materials |");
  md.push("|---|---:|---:|---:|---:|---|---:|---:|---:|---:|");
  for (const r of result.gltfValidator?.results || []) md.push(`| ${r.label} | ${r.errors} | ${r.warnings} | ${r.infos} | ${r.hints} | ${r.info?.generator || "—"} | ${r.info?.drawCallCount ?? "—"} | ${r.info?.totalVertexCount ?? "—"} | ${r.info?.totalTriangleCount ?? "—"} | ${r.info?.materialCount ?? "—"} |`);
  md.push("");
  md.push("## GNU LibreDWG CLI — DWG → DXF");
  md.push("");
  if (result.libredwgCli.available) {
    md.push("| File | Exit code | Output bytes | ezdxf audit errors | ezdxf entities |");
    md.push("|---|---:|---:|---:|---:|");
    for (const r of result.libredwgCli.results) md.push(`| ${r.label} | ${r.exitCode} | ${r.outputBytes} | ${r.ezdxf?.auditErrors ?? "—"} | ${r.ezdxf?.entities ?? "—"} |`);
  } else {
    md.push("LibreDWG CLI not available in this run (pass --libredwg /path/to/libredwg/programs).");
  }
  md.push("");
  md.push("## Real-world DWG import (LibreDWG test-data)");
  md.push("");
  if (result.dwgImportSamples.available) {
    md.push("| File | Import | Elements | Types |");
    md.push("|---|---|---:|---|");
    for (const r of result.dwgImportSamples.root) md.push(`| ${r.file} | ${r.ok ? "OK" : "FAIL"} | ${r.elements ?? "—"} | ${r.types ? r.types.join(", ") : r.error || ""} |`);
    md.push("");
    md.push("| Version dir | Files | OK | Fail | Avg elements |");
    md.push("|---|---:|---:|---:|---:|");
    for (const v of result.dwgImportSamples.versions) md.push(`| ${v.version} | ${v.files} | ${v.ok} | ${v.fail} | ${v.avgElements} |`);
    const rt = result.dwgImportSamples.root.find((r) => r.roundTripEzdxf);
    if (rt) md.push("", `Round-trip: \`${rt.file}\` → SELM import (${rt.elements} elements) → DXF → ezdxf audit: ${rt.roundTripEzdxf.auditErrors} errors, ${rt.roundTripEzdxf.entities} entities.`);
  } else {
    md.push("Real-world DWG samples not available in this run (pass --samples /path/to/libredwg/test/test-data).");
  }
  md.push("");
  await writeFile(OUT_MD, md.join("\n"));
  console.log(md.join("\n"));
}

main().catch((e) => { console.error(e.stack || e.message || e); process.exit(1); });
