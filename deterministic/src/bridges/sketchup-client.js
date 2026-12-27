import { spawn } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startSketchupBridge, sketchupBridgeStatus, sketchupBridgeExec, DEFAULT_SKETCHUP_BRIDGE_PORT } from "../recovery/sketchup/bridge.js";
import { rubyAvailable } from "../recovery/index.js";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
export const DEFAULT_SKETCHUP_URL = process.env.SELM_SKETCHUP_URL || `http://127.0.0.1:${DEFAULT_SKETCHUP_BRIDGE_PORT}`;
let bridgeHandle = null;
let rubyChild = null;

export async function sketchupRequest(path, { method = "GET", body, timeout = 4000, url = DEFAULT_SKETCHUP_URL } = {}) {
  const res = await fetch(url + path, {
    method,
    headers: body ? { "content-type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(timeout),
  });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  if (!res.ok) throw new Error(`SketchUp bridge HTTP ${res.status}: ${text.slice(0, 200)}`);
  return json;
}

export async function sketchupStatus(url = DEFAULT_SKETCHUP_URL) {
  try {
    const r = await sketchupRequest("/status", { url, timeout: 1500 });
    return { ok: true, online: true, url, ...r };
  } catch (e) {
    return { ok: false, online: false, url, error: String(e.message || e) };
  }
}

export async function ensureSketchupBridge({ port = DEFAULT_SKETCHUP_BRIDGE_PORT, runtime = process.env.SELM_SKETCHUP_RUNTIME || "node" } = {}) {
  const url = `http://127.0.0.1:${port}`;
  const st = await sketchupStatus(url);
  if (st.online) return { ok: true, already: true, url, ...st };
  if (runtime === "ruby" && rubyAvailable().available) {
    const script = join(__dirname, "..", "recovery", "sketchup", "ruby-runtime", "run.rb");
    rubyChild = spawn(process.platform === "win32" ? "ruby.exe" : "ruby", [script, "--port", String(port)], { stdio: "ignore", env: { ...process.env, SELM_SKETCHUP_PORT: String(port) } });
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 250));
      const s = await sketchupStatus(url);
      if (s.online) return { ok: true, url, runtime: "ruby", ...s };
    }
    return { ok: false, url, runtime: "ruby", error: "Ruby SketchUp runtime did not start" };
  }
  if (!bridgeHandle) {
    try {
      bridgeHandle = await startSketchupBridge({ port });
    } catch (e) {
      return { ok: false, url, error: String(e.message || e) };
    }
  }
  return { ok: true, url: bridgeHandle.url, port: bridgeHandle.port, runtime: "node-headless-recovery" };
}

export async function stopSketchupBridge() {
  let stopped = false;
  if (bridgeHandle) { try { await bridgeHandle.close(); stopped = true; } catch { /* ignore */ } bridgeHandle = null; }
  if (rubyChild) { try { rubyChild.kill(); stopped = true; } catch { /* ignore */ } rubyChild = null; }
  return stopped;
}

export async function sketchupExec(action, params = {}, url = DEFAULT_SKETCHUP_URL, { autoStart = true } = {}) {
  try {
    return await sketchupBridgeExec(action, params, url, 30000);
  } catch (e) {
    if (!autoStart) throw e;
    const bridge = await ensureSketchupBridge({ port: Number(new URL(url).port || DEFAULT_SKETCHUP_BRIDGE_PORT) });
    if (!bridge.ok) throw new Error(`SketchUp bridge offline and headless recovery failed: ${bridge.error || e.message}`);
    return sketchupBridgeExec(action, params, bridge.url, 30000);
  }
}
