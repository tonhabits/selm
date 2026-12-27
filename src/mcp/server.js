import readline from "node:readline";
import http from "node:http";
import { designSummary } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";

export const PROTOCOL_VERSION = "2024-11-05";

export function createMcpHandler(runtime) {
  return async function handle(msg) {
    const { id, method, params } = msg || {};
    const ok = (result) => ({ jsonrpc: "2.0", id, result });
    const err = (code, message) => ({ jsonrpc: "2.0", id, error: { code, message } });
    if (method === "initialize") {
      return ok({
        protocolVersion: params?.protocolVersion || PROTOCOL_VERSION,
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
          prompts: { listChanged: false },
        },
        serverInfo: { name: "selm", version: "0.1.0" },
        instructions: "SELM — deterministic SketchUp/AutoCAD companion. Use selm.agent.run for natural-language orchestration, or call individual tools.",
      });
    }
    if (method === "notifications/initialized" || method === "notifications/cancelled") return null;
    if (method === "ping") return ok({});
    if (method === "tools/list") {
      return ok({ tools: runtime.listTools().map((t) => ({ name: t.name, description: t.description, inputSchema: t.inputSchema })) });
    }
    if (method === "tools/call") {
      const name = params?.name;
      const args = params?.arguments || {};
      try {
        const result = await runtime.runTool(name, args);
        return ok({ content: [{ type: "text", text: JSON.stringify(result, null, 2) }], isError: false });
      } catch (e) {
        return ok({ content: [{ type: "text", text: JSON.stringify({ ok: false, error: String(e.message || e) }) }], isError: true });
      }
    }
    if (method === "resources/list") {
      return ok({
        resources: [
          { uri: "selm://project/current", name: "Current project design graph", mimeType: "application/json" },
          { uri: "selm://project/summary", name: "Current design summary + verification", mimeType: "application/json" },
          { uri: "selm://nano/info", name: "SELM-Nano model info", mimeType: "application/json" },
        ],
      });
    }
    if (method === "resources/read") {
      const uri = params?.uri;
      if (uri === "selm://project/current") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(runtime.project.design) }] });
      if (uri === "selm://project/summary") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify({ summary: designSummary(runtime.project.design), report: verifyDesign(runtime.project.design) }) }] });
      if (uri === "selm://nano/info") {
        const nano = await runtime.getNano();
        return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(nano ? nano.info : { trained: false }) }] });
      }
      return err(-32602, `Unknown resource: ${uri}`);
    }
    if (method === "prompts/list") return ok({ prompts: [] });
    return err(-32601, `Method not found: ${method}`);
  };
}

export function startMcpStdio(runtime) {
  const handle = createMcpHandler(runtime);
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const text = line.trim();
    if (!text) return;
    let msg;
    try {
      msg = JSON.parse(text);
    } catch {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }) + "\n");
      return;
    }
    try {
      const res = await handle(msg);
      if (res) process.stdout.write(JSON.stringify(res) + "\n");
    } catch (e) {
      process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id: msg.id ?? null, error: { code: -32603, message: String(e.message || e) } }) + "\n");
    }
  });
  process.stderr.write("SELM MCP server (stdio) ready\n");
}

export function startMcpHttp(runtime, { port = 4570, host = "127.0.0.1" } = {}) {
  const handle = createMcpHandler(runtime);
  const server = http.createServer(async (req, res) => {
    if (req.method === "GET" && req.url === "/health") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ ok: true, service: "selm-mcp", version: "0.1.0" }));
      return;
    }
    if (req.method === "POST" && (req.url === "/mcp" || req.url === "/")) {
      let body = "";
      for await (const chunk of req) body += chunk;
      let msg;
      try { msg = JSON.parse(body); } catch { res.writeHead(400); res.end("bad json"); return; }
      const out = await handle(msg);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify(out || { ok: true }));
      return;
    }
    res.writeHead(404);
    res.end("not found");
  });
  return new Promise((resolve) => server.listen(port, host, () => resolve({ server, port: server.address().port, host })));
}
