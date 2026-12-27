import { existsSync } from "node:fs";
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { designToCadDocument } from "../recovery/autocad/document.js";
import { writeDwg, writeDxf } from "../recovery/autocad/dwg.js";
import { runAccoreConsole } from "../recovery/autocad/accoreconsole.js";
import { startAutocadBridge, autocadBridgeStatus, autocadBridgeExec, DEFAULT_AUTOCAD_BRIDGE_PORT } from "../recovery/autocad/bridge.js";

const execFileAsync = promisify(execFile);
const isWindows = process.platform === "win32";
const ACAD_DIR = process.env.SELM_ACAD_DIR || "C:\\Program Files\\Autodesk\\AutoCAD 2021";
const ACCORE = join(ACAD_DIR, "accoreconsole.exe");
const ACAD = join(ACAD_DIR, "acad.exe");
let bridgeHandle = null;

export async function realAutocadStatus() {
  if (!isWindows) return { installed: false, accoreconsole: null, acad: null, comRegistered: false, running: false, platform: process.platform };
  const installed = existsSync(ACAD);
  const accore = existsSync(ACCORE);
  let comRegistered = false;
  let running = false;
  try {
    const { stdout } = await execFileAsync("reg", ["query", "HKCR\\AutoCAD.Application"], { timeout: 3000 });
    comRegistered = /AutoCAD\.Application/.test(stdout);
  } catch { comRegistered = false; }
  try {
    const { stdout } = await execFileAsync("tasklist", [], { timeout: 3000 });
    running = /acad\.exe/i.test(stdout);
  } catch { running = false; }
  return { installed, accoreconsole: accore, acad: ACAD, comRegistered, running, platform: process.platform };
}

export async function ensureAutocadBridge({ port = DEFAULT_AUTOCAD_BRIDGE_PORT } = {}) {
  const url = `http://127.0.0.1:${port}`;
  const st = await autocadBridgeStatus(url, 800);
  if (st.online) return { ok: true, already: true, url, ...st };
  if (!bridgeHandle) {
    try {
      bridgeHandle = await startAutocadBridge({ port });
    } catch (e) {
      return { ok: false, url, error: String(e.message || e) };
    }
  }
  return { ok: true, url: bridgeHandle.url, port: bridgeHandle.port, runtime: "node-headless-recovery" };
}

export async function stopAutocadBridge() {
  if (bridgeHandle) { try { await bridgeHandle.close(); } catch { /* ignore */ } bridgeHandle = null; return true; }
  return false;
}

export async function autocadStatus() {
  const [real, headless] = await Promise.all([
    realAutocadStatus().catch(() => ({ installed: false, running: false, comRegistered: false })),
    autocadBridgeStatus(`http://127.0.0.1:${DEFAULT_AUTOCAD_BRIDGE_PORT}`, 1000),
  ]);
  const mode = real.running && real.comRegistered ? "com" : (real.accoreconsole ? "accoreconsole" : "headless-recovery");
  return {
    ok: true,
    available: true,
    installed: real.installed,
    mode,
    platform: process.platform,
    engine: "SELM AutoCAD Recovery 1.1.0",
    real,
    headless: { online: headless.online, url: headless.url, service: headless.service || null, entities: headless.entities ?? null, layers: headless.layers ?? null },
    accoreconsole: real.accoreconsole || "selm-acad (headless shim)",
    acad: real.acad || "SELM headless recovery",
    comRegistered: real.comRegistered,
    running: real.running,
  };
}

export async function autocadCom(action, params = {}, { timeout = 30000 } = {}) {
  const real = await realAutocadStatus().catch(() => ({ running: false, comRegistered: false }));
  if (isWindows && real.running && real.comRegistered) {
    const script = join(process.cwd(), "scripts", "autocad-com.ps1");
    const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, "-Action", action, "-ParamsJson", JSON.stringify(params)];
    const { stdout, stderr } = await execFileAsync("powershell", args, { timeout, maxBuffer: 8 * 1024 * 1024 });
    const text = String(stdout || "").trim();
    const start = text.indexOf("{");
    if (start < 0) throw new Error(`AutoCAD COM returned no JSON: ${text.slice(0, 200)} ${stderr || ""}`);
    return JSON.parse(text.slice(start));
  }
  const bridge = await ensureAutocadBridge();
  if (!bridge.ok) throw new Error(bridge.error || "AutoCAD headless bridge unavailable");
  return autocadBridgeExec(action, params, bridge.url, timeout);
}

export const autocadExec = autocadCom;

export async function autocadExportDXF(design, { path, include3D = true, metadata = true } = {}) {
  const out = path || join(process.cwd(), "exports", `${(design.name || "selm").replace(/[^a-z0-9_-]+/gi, "_")}.dxf`);
  const doc = designToCadDocument(design, { include3D, metadata });
  return writeDxf(doc, out);
}

export async function autocadExportDWG(design, { path, include3D = true, metadata = true, version = "AC1032" } = {}) {
  const out = path || join(process.cwd(), "exports", `${(design.name || "selm").replace(/[^a-z0-9_-]+/gi, "_")}.dwg`);
  const doc = designToCadDocument(design, { include3D, metadata, version });
  return writeDwg(doc, out, { version });
}

export async function accoreConsoleRun({ dwg, script, scriptText, out, lisp, timeout = 60000 } = {}) {
  if (isWindows && existsSync(ACCORE)) {
    const args = [];
    if (dwg) args.push("/i", dwg);
    if (script) args.push("/s", script);
    args.push("/l", "en-US");
    const { stdout, stderr } = await execFileAsync(ACCORE, args, { timeout, maxBuffer: 8 * 1024 * 1024 });
    return { ok: true, mode: "accoreconsole", stdout: String(stdout).slice(-4000), stderr: String(stderr).slice(-2000) };
  }
  const res = await runAccoreConsole({ dwg, script, scriptText, out, lisp });
  return { ...res, mode: "headless-shim" };
}
