export const DEFAULT_SKETCHUP_URL = process.env.SELM_SKETCHUP_URL || "http://127.0.0.1:4571";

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

export async function sketchupExec(action, params = {}, url = DEFAULT_SKETCHUP_URL) {
  return sketchupRequest("/exec", { method: "POST", body: { action, params }, url, timeout: 30000 });
}
