import http from "node:http";
import { AcadSession } from "./commands.js";
import { execCom } from "./com.js";
import { docInfo } from "./dwg.js";

export const DEFAULT_AUTOCAD_BRIDGE_PORT = Number(process.env.SELM_AUTOCAD_PORT || 4572);

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

export function createAutocadBridge({ port = DEFAULT_AUTOCAD_BRIDGE_PORT, host = "127.0.0.1", session } = {}) {
  const sess = session || new AcadSession();
  const server = http.createServer(async (req, res) => {
    const send = (status, obj) => {
      const body = JSON.stringify(obj);
      res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
      res.end(body);
    };
    try {
      const url = new URL(req.url, `http://${host}:${port}`);
      if (req.method === "GET" && (url.pathname === "/status" || url.pathname === "/")) {
        return send(200, { ok: true, service: "selm-autocad-recovery", mode: "headless-recovery", version: "1.1.0", port, path: sess.path, entities: sess.doc.modelSpace.entities.count, layers: sess.doc.layers.count });
      }
      if (req.method === "GET" && url.pathname === "/info") {
        return send(200, { ok: true, ...docInfo(sess.doc), path: sess.path });
      }
      if (req.method === "POST" && url.pathname === "/exec") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = await execCom(sess, body.action, body.params || {});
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
  return { server, session: sess, port, host };
}

export function startAutocadBridge(opts = {}) {
  const { server, session, port, host } = createAutocadBridge(opts);
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, host, () => {
      const actual = server.address().port;
      resolve({ server, session, port: actual, host, url: `http://${host}:${actual}`, close: () => new Promise((r) => server.close(() => r())) });
    });
  });
}

export async function autocadBridgeStatus(url = `http://127.0.0.1:${DEFAULT_AUTOCAD_BRIDGE_PORT}`, timeout = 1500) {
  try {
    const res = await fetch(url + "/status", { signal: AbortSignal.timeout(timeout) });
    const json = await res.json();
    return { ok: true, online: true, url, ...json };
  } catch (e) {
    return { ok: false, online: false, url, error: String(e.message || e) };
  }
}

export async function autocadBridgeExec(action, params = {}, url = `http://127.0.0.1:${DEFAULT_AUTOCAD_BRIDGE_PORT}`, timeout = 30000) {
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
