import http from "node:http";
import { createModel } from "./model.js";
import { dispatch } from "./ops.js";

export const DEFAULT_SKETCHUP_BRIDGE_PORT = Number(process.env.SELM_SKETCHUP_PORT || 4571);

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

export function createSketchupBridge({ port = DEFAULT_SKETCHUP_BRIDGE_PORT, host = "127.0.0.1", model } = {}) {
  const m = model || createModel({ name: "SELM SketchUp Recovery" });
  const server = http.createServer(async (req, res) => {
    const send = (status, obj) => {
      const body = JSON.stringify(obj);
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      res.end(body);
    };
    try {
      const url = new URL(req.url, `http://${host}:${port}`);
      if (req.method === "GET" && (url.pathname === "/status" || url.pathname === "/")) {
        return send(200, await dispatch(m, "status", {}, { port }));
      }
      if (req.method === "POST" && url.pathname === "/exec") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = await dispatch(m, body.action, body.params || {}, { port });
        return send(200, result);
      }
      if (req.method === "POST" && url.pathname === "/shutdown") {
        send(200, { ok: true });
        setTimeout(() => server.close(), 20);
        return;
      }
      return send(404, { ok: false, error: "Not found" });
    } catch (e) {
      return send(200, { ok: false, error: String(e.message || e) });
    }
  });
  return { server, model: m, port, host };
}

export function startSketchupBridge(opts = {}) {
  const { server, model, port, host } = createSketchupBridge(opts);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const actual = server.address().port;
      resolve({ server, model, port: actual, host, url: `http://${host}:${actual}`, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}

export async function sketchupBridgeStatus(url = `http://127.0.0.1:${DEFAULT_SKETCHUP_BRIDGE_PORT}`, timeout = 1500) {
  try {
    const res = await fetch(url + "/status", { signal: AbortSignal.timeout(timeout) });
    const json = await res.json();
    return { ok: true, online: true, url, ...json };
  } catch (e) {
    return { ok: false, online: false, url, error: String(e.message || e) };
  }
}

export async function sketchupBridgeExec(action, params = {}, url = `http://127.0.0.1:${DEFAULT_SKETCHUP_BRIDGE_PORT}`, timeout = 30000) {
  const res = await fetch(url + "/exec", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, params }),
    signal: AbortSignal.timeout(timeout),
  });
  const json = await res.json();
  if (json && json.ok === false && json.error) throw new Error(json.error);
  return json;
}
