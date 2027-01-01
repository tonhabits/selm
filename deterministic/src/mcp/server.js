import readline from "node:readline";
import http from "node:http";
import { designSummary } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { computeTakeoff } from "../core/takeoff.js";
import { buildGantt, cashflow } from "../core/gantt.js";
import { recoveryStatus } from "../recovery/index.js";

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
        serverInfo: { name: "selm", version: "1.44.0" },
        instructions: "SELM Deterministic 1.44.0 — deterministic BIM/CAD engine with headless AutoCAD + SketchUp recovery, DWG/DXF/SKP/GLB/OBJ/STL/IFC/DAE export, 4D Gantt, 5D cashflow, takeoff, versioning and diff. Use selm.agent.run for natural-language orchestration, or call individual tools.",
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
          { uri: "selm://project/takeoff", name: "Quantity takeoff (concrete, bricks, formwork, rebar, paint, cost)", mimeType: "application/json" },
          { uri: "selm://project/gantt", name: "4D Gantt schedule with critical path", mimeType: "application/json" },
          { uri: "selm://project/cashflow", name: "5D cashflow S-curve", mimeType: "application/json" },
          { uri: "selm://project/versions", name: "Design version snapshots", mimeType: "application/json" },
          { uri: "selm://recovery/status", name: "AutoCAD + SketchUp recovery engine status", mimeType: "application/json" },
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
      if (uri === "selm://project/takeoff") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(computeTakeoff(runtime.project.design, { rates: runtime.project.rates })) }] });
      if (uri === "selm://project/gantt") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(buildGantt(runtime.ensureSchedule())) }] });
      if (uri === "selm://project/cashflow") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(cashflow(runtime.ensureSchedule())) }] });
      if (uri === "selm://project/versions") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(runtime.listVersions()) }] });
      if (uri === "selm://recovery/status") return ok({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(await recoveryStatus({ sketchupUrl: runtime.sketchupUrl })) }] });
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
      res.end(JSON.stringify({ ok: true, service: "selm-mcp", version: "1.44.0" }));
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
