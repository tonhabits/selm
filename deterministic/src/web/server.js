import http from "node:http";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { designSummary } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { renderPlanSVG, renderAxonSVG } from "../core/render.js";
import { designToDXF } from "../core/dxf.js";
import { sketchupStatus, sketchupExec, ensureSketchupBridge } from "../bridges/sketchup-client.js";
import { autocadStatus, autocadCom, autocadExportDXF, autocadExportDWG, ensureAutocadBridge } from "../bridges/autocad.js";
import { runAgent } from "../agent/orchestrator.js";
import { ensureNanoModel } from "../nano/store.js";
import { generateDSL } from "../nano/generate.js";
import { compileDSL } from "../core/dsl.js";
import { scheduleAt } from "../core/schedule.js";
import { exportDesign, importDesign, skpModelToDesign } from "../core/formats.js";
import { computeTakeoff, takeoffCSV } from "../core/takeoff.js";
import { buildGantt, renderGanttSVG, cashflow, renderCashflowSVG } from "../core/gantt.js";
import { diffDesigns, designHash } from "../core/diff.js";
import { recoveryStatus, startRecoveryBridges, stopRecoveryBridges, verifyRecovery, rubyAvailable } from "../recovery/index.js";
import { autocadRecoveryInfo } from "../recovery/autocad/index.js";
import { sketchupRecoveryInfo } from "../recovery/sketchup/index.js";
import { Model } from "../recovery/sketchup/model.js";
import { PARAM_PRESETS, DEFAULT_PARAMS, buildParametricDesign } from "../core/parametric.js";
import { addFeedback, listFeedback, updateFeedbackStatus, feedbackStats, feedbackToMarkdown, feedbackToCSV } from "../core/feedback.js";
import { healthPayload } from "../core/launcher.js";

const EDITION = "SELM Deterministic 1.28.0";
const __dirname = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = join(__dirname, "public");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".dxf": "application/dxf; charset=utf-8",
  ".png": "image/png",
};

async function readBody(req) {
  let body = "";
  for await (const chunk of req) body += chunk;
  return body;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
  res.end(body);
}

export function startWebServer(runtime, { port = 4580, host = "127.0.0.1" } = {}) {
  const sseClients = new Set();
  runtime.on((ev) => {
    const line = `data: ${JSON.stringify(ev)}\n\n`;
    for (const res of sseClients) {
      try { res.write(line); } catch { sseClients.delete(res); }
    }
  });
  let bridgeCache = { ts: 0, value: null };
  let recoveryCache = { ts: 0, value: null };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${host}:${port}`);
      const path = url.pathname;

      if (req.method === "GET" && path === "/api/health") {
        return sendJson(res, 200, healthPayload({ version: EDITION.replace("SELM Deterministic ", ""), dataSchema: 1 }));
      }

      if (req.method === "GET" && path === "/api/state") {
        const now = Date.now();
        if (!bridgeCache.value || now - bridgeCache.ts > 4000) {
          const [su, acad] = await Promise.all([
            sketchupStatus(runtime.sketchupUrl),
            autocadStatus().catch((e) => ({ ok: false, error: String(e.message || e) })),
          ]);
          bridgeCache = { ts: now, value: { sketchup: su, autocad: acad } };
        }
        const nano = await runtime.getNano();
        if (!recoveryCache.value || now - recoveryCache.ts > 30000) {
          recoveryCache = { ts: now, value: { edition: EDITION, autocad: autocadRecoveryInfo(), sketchup: sketchupRecoveryInfo(), ruby: rubyAvailable() } };
        }
        const derived = runtime.derived();
        const schedule = derived.schedule;
        const takeoff = derived.takeoff;
        const gantt = derived.gantt;
        const cf = derived.cashflow;
        return sendJson(res, 200, {
          project: runtime.project.name,
          edition: EDITION,
          summary: derived.summary,
          report: derived.report,
          artifacts: runtime.project.artifacts,
          schedule,
          takeoff,
          gantt,
          cashflow: cf,
          versions: runtime.listVersions(),
          designHash: designHash(runtime.project.design),
          params: runtime.project.params,
          rates: runtime.project.rates,
          presets: Object.keys(PARAM_PRESETS),
          bridges: bridgeCache.value,
          recovery: recoveryCache.value,
          nano: nano ? { trained: true, ...nano.info } : { trained: false },
          tools: runtime.listTools().map((t) => t.name),
        });
      }

      if (req.method === "POST" && path === "/api/feedback") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { return sendJson(res, 400, { ok: false, errors: ["invalid JSON body"] }); }
        const made = await addFeedback(runtime.dataDir, body, {
          edition: EDITION,
          project: runtime.project.name,
          userAgent: req.headers["user-agent"] || "",
        });
        if (!made.ok) return sendJson(res, 400, { ok: false, errors: made.errors });
        runtime.emit({ type: "feedback:new", id: made.entry.id, kind: made.entry.kind });
        return sendJson(res, 200, { ok: true, entry: made.entry });
      }

      if (req.method === "GET" && path === "/api/feedback") {
        const status = url.searchParams.get("status") || "";
        const kind = url.searchParams.get("kind") || "";
        const limit = Number(url.searchParams.get("limit") || 0) || 0;
        const items = await listFeedback(runtime.dataDir, { status, kind, limit });
        const stats = feedbackStats(await listFeedback(runtime.dataDir));
        const fmt = url.searchParams.get("format") || "";
        if (fmt === "md") {
          res.writeHead(200, { "content-type": "text/markdown; charset=utf-8", "cache-control": "no-store" });
          return res.end(feedbackToMarkdown(items));
        }
        if (fmt === "csv") {
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "cache-control": "no-store" });
          return res.end(feedbackToCSV(items));
        }
        return sendJson(res, 200, { ok: true, items, stats });
      }

      if (req.method === "POST" && path === "/api/feedback/status") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const upd = await updateFeedbackStatus(runtime.dataDir, body.id, body.status, body.note || "");
        if (!upd.ok) return sendJson(res, upd.error.includes("not found") ? 404 : 400, upd);
        runtime.emit({ type: "feedback:status", id: upd.item.id, status: upd.item.status });
        return sendJson(res, 200, upd);
      }

      if (req.method === "GET" && path === "/api/design") {
        return sendJson(res, 200, runtime.project.design);
      }

      if (req.method === "GET" && path === "/api/schedule") {
        const schedule = runtime.ensureSchedule();
        const day = url.searchParams.has("day") ? Number(url.searchParams.get("day")) : schedule.durationDays;
        return sendJson(res, 200, { ok: true, schedule, state: scheduleAt(schedule, day) });
      }

      if (req.method === "POST" && path === "/api/parametric") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool("selm.parametric.update", body);
          return sendJson(res, 200, { ok: true, result, schedule: runtime.ensureSchedule() });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/rates") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool("selm.cost.rates", { rates: body.rates || body });
          return sendJson(res, 200, { ok: true, result, schedule: runtime.ensureSchedule() });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/element/update") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool("selm.element.update", body);
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/events") {
        res.writeHead(200, {
          "content-type": "text/event-stream",
          "cache-control": "no-cache",
          connection: "keep-alive",
        });
        res.write(`data: ${JSON.stringify({ type: "hello", ts: Date.now() })}\n\n`);
        sseClients.add(res);
        req.on("close", () => sseClients.delete(res));
        return;
      }

      if (req.method === "POST" && path === "/api/agent/run") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = await runAgent(runtime, body.text || "");
        return sendJson(res, 200, result);
      }

      if (req.method === "POST" && path === "/api/tool") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool(body.name, body.args || {});
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/reset") {
        runtime.reset();
        return sendJson(res, 200, { ok: true, summary: designSummary(runtime.project.design) });
      }

      if (req.method === "GET" && path === "/api/nano/generate") {
        const command = url.searchParams.get("command") || null;
        const lines = Number(url.searchParams.get("lines") || 8);
        const seed = Number(url.searchParams.get("seed") || 1);
        const nano = await ensureNanoModel({ steps: 320 });
        runtime.nano = nano;
        const gen = generateDSL({ model: nano.model, tokenizer: nano.tokenizer, command, lines, seed });
        const compiled = compileDSL(gen.text, { name: "SELM-Nano Output" });
        return sendJson(res, 200, { ok: compiled.errors.length === 0, ...gen, compile: { errors: compiled.errors, warnings: compiled.warnings, summary: compiled.summary }, model: nano.info });
      }

      if (req.method === "POST" && path === "/api/nano/apply") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const compiled = compileDSL(body.dsl || "", { name: "SELM-Nano Design" });
        if (compiled.errors.length === 0) runtime.project.design = compiled.design;
        return sendJson(res, 200, { ok: compiled.errors.length === 0, errors: compiled.errors, summary: designSummary(runtime.project.design) });
      }

      if (req.method === "GET" && path === "/api/recovery/status") {
        return sendJson(res, 200, await recoveryStatus({ sketchupUrl: runtime.sketchupUrl }));
      }

      if (req.method === "POST" && path === "/api/recovery/start") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await startRecoveryBridges({ sketchupPort: body.sketchupPort || 4571, autocadPort: body.autocadPort || 4572, runtime: body.runtime || "node" });
          bridgeCache = { ts: 0, value: null };
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/recovery/stop") {
        const result = await stopRecoveryBridges();
        bridgeCache = { ts: 0, value: null };
        return sendJson(res, 200, { ok: true, result });
      }

      if (req.method === "POST" && path === "/api/recovery/verify") {
        try {
          return sendJson(res, 200, { ok: true, result: await verifyRecovery(runtime.project.design) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/takeoff") {
        return sendJson(res, 200, { ok: true, takeoff: runtime.derived().takeoff });
      }

      if (req.method === "GET" && path === "/api/takeoff.csv") {
        const csv = takeoffCSV(runtime.project.design, { rates: runtime.project.rates });
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-takeoff.csv"' });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/gantt") {
        const schedule = runtime.derived().schedule;
        const gantt = runtime.derived().gantt;
        const svg = url.searchParams.has("svg") ? renderGanttSVG(schedule, { day: url.searchParams.has("day") ? Number(url.searchParams.get("day")) : null, gantt }) : undefined;
        return sendJson(res, 200, { ok: true, gantt, svg });
      }

      if (req.method === "GET" && path === "/api/cashflow") {
        const schedule = runtime.ensureSchedule();
        const cf = cashflow(schedule);
        const svg = url.searchParams.has("svg") ? renderCashflowSVG(schedule) : undefined;
        return sendJson(res, 200, { ok: true, cashflow: cf, svg });
      }

      if (req.method === "GET" && path === "/api/versions") {
        return sendJson(res, 200, { ok: true, versions: runtime.listVersions(), hash: designHash(runtime.project.design) });
      }

      if (req.method === "POST" && path === "/api/version/snapshot") {
        const body = JSON.parse((await readBody(req)) || "{}");
        return sendJson(res, 200, { ok: true, version: runtime.snapshot(body.label || "") });
      }

      if (req.method === "POST" && path === "/api/version/diff") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          return sendJson(res, 200, { ok: true, ...runtime.diffWithVersion(body.id) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/version/restore") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          return sendJson(res, 200, { ok: true, ...runtime.restoreVersion(body.id) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/diff") {
        const body = JSON.parse((await readBody(req)) || "{}");
        if (body.versionId) return sendJson(res, 200, { ok: true, ...runtime.diffWithVersion(body.versionId) });
        if (body.design) return sendJson(res, 200, { ok: true, ...diffDesigns(runtime.project.design, body.design) });
        return sendJson(res, 200, { ok: true, hash: designHash(runtime.project.design), summary: designSummary(runtime.project.design) });
      }

      if (req.method === "POST" && path === "/api/import") {
        const raw = await readBody(req);
        const format = (url.searchParams.get("format") || "").toLowerCase();
        try {
          let data;
          let fmt = format;
          if (format) {
            data = raw;
          } else {
            const body = JSON.parse(raw || "{}");
            fmt = String(body.format || "").toLowerCase();
            data = body.base64 ? Buffer.from(body.base64, "base64") : body.data;
          }
          if (!fmt) throw new Error("format required");
          const design = importDesign(data, fmt, { name: runtime.project.name });
          runtime.project.design = design;
          runtime.project.schedule = null;
          runtime.project.scheduleFingerprint = null;
          runtime.emit({ type: "project:import", format: fmt });
          return sendJson(res, 200, { ok: true, format: fmt, summary: designSummary(design), report: verifyDesign(design) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/preset") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.parametric.preset", { name: body.name }) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/presets") {
        return sendJson(res, 200, { ok: true, presets: PARAM_PRESETS, defaults: DEFAULT_PARAMS });
      }

      if (req.method === "POST" && path === "/api/sync/sketchup") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool("selm.sketchup.sync", { clear: body.clear !== false });
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/sync/sketchup/reverse") {
        try {
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.sketchup.reverse_sync", {}) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/sync/autocad") {
        try {
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.autocad.export_dwg", {}) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/sync/all") {
        try {
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.sync.all", {}) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/sketchup/save") {
        try {
          const out = join(runtime.dataDir, "exports", "model.skp");
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.sketchup.save", { path: out }) });
        } catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/sketchup/screenshot") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const out = join(runtime.dataDir, "exports", "sketchup.png");
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.sketchup.screenshot", { path: out, width: body.width || 1600, height: body.height || 900 }) });
        } catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/sketchup/export") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const fmt = String(body.format || "glb").toLowerCase();
          const out = join(runtime.dataDir, "exports", `sketchup.${fmt}`);
          return sendJson(res, 200, { ok: true, result: await runtime.runTool("selm.sketchup.export", { format: fmt, path: out }) });
        } catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/autocad/render") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const out = join(runtime.dataDir, "exports", "autocad.png");
          return sendJson(res, 200, { ok: true, result: await autocadCom("export_png", { path: out, width: body.width || 1600, height: body.height || 900 }) });
        } catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/autocad/audit") {
        try { return sendJson(res, 200, { ok: true, result: await autocadCom("audit") }); }
        catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/autocad/lisp") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try { return sendJson(res, 200, { ok: true, result: await autocadCom("lisp", { code: body.code || "" }) }); }
        catch (e) { return sendJson(res, 200, { ok: false, error: String(e.message || e) }); }
      }

      if (req.method === "POST" && path === "/api/sketchup/exec") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          return sendJson(res, 200, { ok: true, result: await sketchupExec(body.action, body.params || {}, runtime.sketchupUrl) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/autocad/exec") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          return sendJson(res, 200, { ok: true, result: await autocadCom(body.action, body.params || {}) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/favicon.ico") {
        res.writeHead(204);
        return res.end();
      }

      if (req.method === "GET" && path.startsWith("/api/export/")) {
        const kind = path.slice("/api/export/".length);
        if (kind === "plan.svg" || kind === "plan") {
          const svg = renderPlanSVG(runtime.project.design, { schedule: runtime.ensureSchedule() });
          res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" });
          return res.end(svg);
        }
        if (kind === "axon.svg" || kind === "axon") {
          const svg = renderAxonSVG(runtime.project.design);
          res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" });
          return res.end(svg);
        }
        if (kind === "design.dxf" || kind === "dxf") {
          const out = await exportDesign(runtime.project.design, "dxf", { schedule: runtime.ensureSchedule() });
          res.writeHead(200, { "content-type": "application/dxf; charset=utf-8", "content-disposition": 'attachment; filename="selm-design.dxf"', "cache-control": "no-store" });
          return res.end(out.data);
        }
        if (kind === "design.json") {
          res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="selm-design.json"' });
          return res.end(JSON.stringify(runtime.project.design, null, 2));
        }
        if (kind === "schedule.json") {
          res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="selm-schedule.json"' });
          return res.end(JSON.stringify(runtime.ensureSchedule(), null, 2));
        }
        if (kind === "schedule.csv") {
          const s = runtime.ensureSchedule();
          const rows = [["id", "type", "name", "material", "phase", "startDay", "endDay", "volumeM3", "costIDR"]];
          for (const e of s.elements) rows.push([e.id, e.type, e.name, e.material || "", e.phase, e.startDay, e.endDay, e.volumeM3, e.cost]);
          const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-schedule.csv"' });
          return res.end(csv);
        }
        if (kind === "walkthrough.html" || kind === "walkthrough") {
          const out = await exportDesign(runtime.project.design, "walkthrough.html", { title: runtime.project.name });
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
          return res.end(out.data);
        }
        if (kind === "animation.html") {
          const art = runtime.project.artifacts.animation;
          if (art?.path && existsSync(art.path)) {
            const html = await readFile(art.path, "utf8");
            res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
            return res.end(html);
          }
          const out = await exportDesign(runtime.project.design, "html", { schedule: runtime.ensureSchedule() });
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
          return res.end(out.data);
        }
        const fmtMap = {
          "dwg": "dwg", "design.dwg": "dwg", "skp": "skp", "design.skp": "skp", "glb": "glb", "design.glb": "glb",
          "obj": "obj", "design.obj": "obj", "stl": "stl", "design.stl": "stl", "ifc": "ifc", "design.ifc": "ifc",
          "dae": "dae", "design.dae": "dae", "png": "png", "design.png": "png", "dsl": "dsl", "design.selm": "dsl",
          "gantt.svg": "gantt.svg", "cashflow.svg": "cashflow.svg", "takeoff.csv": "takeoff.csv",
        };
        if (fmtMap[kind]) {
          const opts = {
            schedule: runtime.ensureSchedule(),
            view: url.searchParams.get("view") || undefined,
            width: url.searchParams.has("width") ? Number(url.searchParams.get("width")) : undefined,
            height: url.searchParams.has("height") ? Number(url.searchParams.get("height")) : undefined,
          };
          const out = await exportDesign(runtime.project.design, fmtMap[kind], opts);
          res.writeHead(200, { "content-type": out.mime || "application/octet-stream", "content-disposition": `attachment; filename="${out.filename}"`, "cache-control": "no-store" });
          return res.end(out.data);
        }
        if (kind.startsWith("concept-")) {
          const id = kind.replace(/^concept-/, "").replace(/\.svg$/, "");
          const art = runtime.project.artifacts[`concept-${id}`];
          if (!art?.path || !existsSync(art.path)) return sendJson(res, 404, { ok: false, error: "Generate concepts first" });
          const svg = await readFile(art.path, "utf8");
          res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8" });
          return res.end(svg);
        }
        return sendJson(res, 404, { ok: false, error: "Unknown export" });
      }

      if (req.method === "POST" && path === "/api/bridge/sketchup") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await sketchupExec(body.action, body.params || {}, runtime.sketchupUrl);
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "POST" && path === "/api/bridge/autocad") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await autocadCom(body.action, body.params || {});
          return sendJson(res, 200, { ok: true, result });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/sketchup/status") {
        return sendJson(res, 200, await sketchupStatus(runtime.sketchupUrl));
      }

      if (req.method === "GET" && path === "/api/autocad/status") {
        return sendJson(res, 200, await autocadStatus());
      }

      if (req.method === "GET" && (path === "/" || path === "/index.html")) {
        const html = await readFile(join(PUBLIC_DIR, "index.html"), "utf8");
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(html);
      }

      if (req.method === "GET") {
        const safe = normalize(path).replace(/^([/\\])+/, "");
        const file = join(PUBLIC_DIR, safe);
        if (file.startsWith(PUBLIC_DIR) && existsSync(file)) {
          const data = await readFile(file);
          res.writeHead(200, { "content-type": MIME[extname(file)] || "application/octet-stream", "cache-control": "no-store" });
          return res.end(data);
        }
      }

      res.writeHead(404, { "content-type": "text/plain" });
      res.end("not found");
    } catch (e) {
      sendJson(res, 500, { ok: false, error: String(e.stack || e) });
    }
  });

  return new Promise((resolve) => server.listen(port, host, () => resolve({ server, port: server.address().port, host })));
}
