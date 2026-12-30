import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { autocadRecoveryInfo, startAutocadBridge, autocadBridgeStatus, autocadBridgeExec } from "./autocad/index.js";
import { sketchupRecoveryInfo, startSketchupBridge, sketchupBridgeStatus, sketchupBridgeExec } from "./sketchup/index.js";
import { buildParametricDesign } from "../core/parametric.js";
import { designSummary } from "../core/design-graph.js";
import { exportDesign, importDesign } from "../core/formats.js";
import { validateDwgWithLibreDwg } from "./autocad/dwg.js";
import { stopSketchupBridge } from "../bridges/sketchup-client.js";
import { stopAutocadBridge } from "../bridges/autocad.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const state = { sketchup: null, autocad: null, ruby: null };

export function rubyAvailable() {
  try {
    const out = execFileSync(process.platform === "win32" ? "ruby.exe" : "ruby", ["--version"], { timeout: 4000, encoding: "utf8" });
    return { available: true, version: out.trim() };
  } catch {
    return { available: false, version: null };
  }
}

export async function recoveryStatus({ sketchupUrl = "http://127.0.0.1:4571", autocadUrl = "http://127.0.0.1:4572" } = {}) {
  const [su, ac] = await Promise.all([
    sketchupBridgeStatus(sketchupUrl, 1200),
    autocadBridgeStatus(autocadUrl, 1200),
  ]);
  return {
    ok: true,
    edition: "SELM Deterministic 1.26.0",
    platform: process.platform,
    node: process.version,
    ruby: rubyAvailable(),
    engines: { autocad: autocadRecoveryInfo(), sketchup: sketchupRecoveryInfo() },
    bridges: { sketchup: su, autocad: ac },
  };
}

export async function startRecoveryBridges({ sketchupPort = 4571, autocadPort = 4572, runtime = "node" } = {}) {
  const out = { sketchup: null, autocad: null };
  const suUrl = `http://127.0.0.1:${sketchupPort}`;
  const acUrl = `http://127.0.0.1:${autocadPort}`;
  const suStatus = await sketchupBridgeStatus(suUrl, 800);
  if (suStatus.online) {
    out.sketchup = { ok: true, already: true, url: suUrl, ...suStatus };
  } else if (runtime === "ruby" && rubyAvailable().available) {
    const script = join(__dirname, "sketchup", "ruby-runtime", "run.rb");
    const child = spawn(process.platform === "win32" ? "ruby.exe" : "ruby", [script, "--port", String(sketchupPort)], { stdio: "ignore", env: { ...process.env, SELM_SKETCHUP_PORT: String(sketchupPort) } });
    state.ruby = child;
    let st = null;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 250));
      st = await sketchupBridgeStatus(suUrl, 500);
      if (st.online) break;
    }
    out.sketchup = st?.online ? { ok: true, runtime: "ruby", url: suUrl, ...st } : { ok: false, runtime: "ruby", url: suUrl, error: "Ruby bridge did not start" };
  } else {
    try {
      const b = await startSketchupBridge({ port: sketchupPort });
      state.sketchup = b;
      out.sketchup = { ok: true, runtime: "node", url: b.url, port: b.port };
    } catch (e) {
      out.sketchup = { ok: false, url: suUrl, error: String(e.message || e) };
    }
  }
  const acStatus = await autocadBridgeStatus(acUrl, 800);
  if (acStatus.online) {
    out.autocad = { ok: true, already: true, url: acUrl, ...acStatus };
  } else {
    try {
      const b = await startAutocadBridge({ port: autocadPort });
      state.autocad = b;
      out.autocad = { ok: true, runtime: "node", url: b.url, port: b.port };
    } catch (e) {
      out.autocad = { ok: false, url: acUrl, error: String(e.message || e) };
    }
  }
  return out;
}

export async function stopRecoveryBridges() {
  const out = { sketchup: false, autocad: false, ruby: false };
  if (state.sketchup) { try { await state.sketchup.close(); out.sketchup = true; } catch { /* ignore */ } state.sketchup = null; }
  if (state.autocad) { try { await state.autocad.close(); out.autocad = true; } catch { /* ignore */ } state.autocad = null; }
  if (state.ruby) { try { state.ruby.kill(); out.ruby = true; } catch { /* ignore */ } state.ruby = null; }
  try { if (await stopSketchupBridge()) out.sketchup = true; } catch { /* ignore */ }
  try { if (await stopAutocadBridge()) out.autocad = true; } catch { /* ignore */ }
  return out;
}

export async function verifyRecovery(design = null) {
  const d = design || buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 }, { name: "Recovery Verify" }).design;
  const base = designSummary(d);
  const checks = [];
  const add = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });
  for (const fmt of ["dxf", "dwg", "skp"]) {
    try {
      const res = await exportDesign(d, fmt);
      const imp = importDesign(res.data, fmt, { name: d.name });
      const s = designSummary(imp);
      add(`roundtrip-${fmt}`, s.elements === base.elements && s.solids === base.solids, { bytes: res.bytes, elements: s.elements, solids: s.solids, expectedElements: base.elements, expectedSolids: base.solids });
      if (fmt === "dwg") {
        const v = await validateDwgWithLibreDwg(res.data);
        add("libredwg-validate-dwg", v.ok, v);
      }
    } catch (e) {
      add(`roundtrip-${fmt}`, false, { error: String(e.message || e) });
    }
  }
  for (const fmt of ["glb", "obj", "stl", "ifc", "dae", "png", "svg", "gantt.svg", "cashflow.svg", "takeoff.csv"]) {
    try {
      const res = await exportDesign(d, fmt, { width: 1200, height: 800 });
      add(`export-${fmt}`, res.bytes > 100, { bytes: res.bytes, filename: res.filename });
    } catch (e) {
      add(`export-${fmt}`, false, { error: String(e.message || e) });
    }
  }
  const tmp = tmpdir();
  try {
    const su = await startSketchupBridge({ port: 0 });
    const solids = d.elements.flatMap((el) => (el.solids || []).map((s) => ({ id: el.id, type: el.type, name: el.name, layer: el.layer, material: el.material, color: d.materials?.[el.material]?.color || null, vertices: s.vertices, faces: s.faces })));
    const r1 = await sketchupBridgeExec("create_solids", { solids, clear: true }, su.url);
    const r2 = await sketchupBridgeExec("inspect", {}, su.url);
    const r3 = await sketchupBridgeExec("save", { path: join(tmp, "selm-verify.skp") }, su.url);
    const r4 = await sketchupBridgeExec("screenshot", { path: join(tmp, "selm-verify.png"), width: 1200, height: 800 }, su.url);
    add("sketchup-bridge", r1.ok && r2.entities === solids.length && r3.ok && r4.ok, { created: r1.created, entities: r2.entities, skpBytes: r3.bytes, pngBytes: r4.bytes });
    await su.close();
  } catch (e) {
    add("sketchup-bridge", false, { error: String(e.message || e) });
  }
  try {
    const ac = await startAutocadBridge({ port: 0 });
    const r1 = await autocadBridgeExec("create_polyline", { points: [[0, 0], [10000, 0], [10000, 8000], [0, 8000]], closed: true, layer: "A-WALL" }, ac.url);
    const r2 = await autocadBridgeExec("create_circle", { center: [5000, 4000], radius: 1000 }, ac.url);
    const r3 = await autocadBridgeExec("export_dwg", { path: join(tmp, "selm-verify.dwg") }, ac.url);
    const r4 = await autocadBridgeExec("export_png", { path: join(tmp, "selm-verify-acad.png"), width: 1200, height: 800 }, ac.url);
    add("autocad-bridge", r1.ok && r2.ok && r3.ok && r4.ok, { dwgBytes: r3.bytes, pngBytes: r4.bytes });
    await ac.close();
  } catch (e) {
    add("autocad-bridge", false, { error: String(e.message || e) });
  }
  const ruby = rubyAvailable();
  add("ruby-runtime", ruby.available, { ...ruby, optional: true });
  checks[checks.length - 1].optional = true;
  const required = checks.filter((c) => !c.optional);
  return { ok: required.every((c) => c.ok), checks, passed: checks.filter((c) => c.ok).length, total: checks.length, requiredPassed: required.filter((c) => c.ok).length, requiredTotal: required.length };
}
