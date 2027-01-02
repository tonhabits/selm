import http from "node:http";
import { readFile, writeFile, readdir, mkdir, unlink } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, extname, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { designSummary, addElements } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { renderPlanSVG, renderAxonSVG } from "../core/render.js";
import { designToDXF } from "../core/dxf.js";
import { sketchupStatus, sketchupExec } from "../bridges/sketchup-client.js";
import { autocadStatus, autocadCom } from "../bridges/autocad.js";
import { blenderStatus, blenderScript, blenderRun } from "../bridges/blender.js";
import { exampleNodeGraph, evalNodeGraph } from "../core/nodegraph.js";
import { bimSummary, bimToIFC, ifcToDesign } from "../core/bim-native.js";
import { dwgFromDesign, designFromDwg, DWG_DEFAULTS } from "../core/dwg-native.js";
import { skpFromDesign, designFromSkp, SKP_DEFAULTS } from "../core/skp-import.js";
import { stepFromDesign, tf3FromDesign, stepSummary, tf3Summary, meshToSTEP, meshTo3MF, STEP_DEFAULTS, TF3_DEFAULTS } from "../core/step-3mf.js";
import { stepImportSummary, stepImportToCSV, validateStepImport } from "../core/step-import.js";
import { nurbsArtifactSummary, nurbsToCSV, validateNurbsArtifact } from "../core/nurbs-lite.js";
import { recognitionSummary, recognitionToCSV, validateRecognitionArtifact } from "../core/plan-recognition.js";
import { looseGeometryToCSV } from "../core/loose-geometry.js";
import { PARAMETRIC_DEFAULTS, PARAMETRIC_HONESTY_NOTES, exampleDefinition } from "../core/parametric-definition.js";
import { designToPDF, pdfSummary, PDF_DEFAULTS } from "../core/pdf-js.js";
import { buildFeatureTree, flattenFeatureTree, featureTreeSummary, featureTreeToCSV, toggleFeatureGroup } from "../core/feature-tree.js";
import { STEEL_CONN_DEFAULTS, steelConnections, steelConnSummary, steelConnToCSV, makeSteelConnections } from "../core/steel-connections.js";
import { findClashes, clashSummary, clashToCSV, clashBoxes } from "../core/clash.js";
import { bcfFromDesign, bcfSummary } from "../core/bcf.js";
import { bcfImportSummary, bcfImportToCSV, validateBcfImport } from "../core/bcf-import.js";
import { auditSummary, auditToCSV, validateReviewAudit } from "../core/review-audit.js";
import { VIEWPOINT_DEFAULTS, viewpointFromDesign, viewpointsSummary, validateViewpoints, measureDistance, measureAngle, measuresSummary, measuresToCSV, validateMeasures } from "../core/viewpoint-measure.js";
import { ruleChecks, rulesSummary, ruleCheckToCSV } from "../core/rule-check.js";
import { DIFF_DEFAULTS, diffDesigns, designDiffSummary, diffDesignsCSV } from "../core/diff-designs.js";
import { TRUSS_DEFAULTS, roofFramingSummary, roofFramingToCSV, makeRoofFraming, roofSpecOf, trussPositions } from "../core/roof-framing.js";
import { CLIMATE_DEFAULTS, climateSampleOf, climateSummary, sunPath, climateToCSV } from "../core/climate.js";
import { IDS_RULES, idsCheck, idsSummary, idsToCSV } from "../core/ids-lite.js";
import { SCHEDULE_LINK_DEFAULTS, SCHEDULE_LINK_HONESTY_NOTES, scheduleLinkSummary, scheduleLinkToCSV, validateScheduleLinks } from "../core/schedule-link.js";
import { ONBOARDING_DEFAULTS, ONBOARDING_STEPS, ONBOARDING_HONESTY_NOTES } from "../core/onboarding.js";
import { runAgent } from "../agent/orchestrator.js";
import { ensureNanoModel } from "../nano/store.js";
import { generateDSL } from "../nano/generate.js";
import { compileDSL } from "../core/dsl.js";
import { scheduleAt, DEFAULT_RATES, elementVolumeM3, elementCost } from "../core/schedule.js";
import { DEFAULT_PARAMS } from "../core/parametric.js";
import { buildTakeoff, buildBOM, takeoffToCSV, bomToCSV } from "../core/takeoff.js";
import { buildCashFlow, buildGantt, cashflowToCSV } from "../core/cashflow.js";
import { generateSheets } from "../core/sheets.js";
import { buildNRM1CostPlan, nrm1ToCSV, DEFAULT_ON_COSTS } from "../core/nrm1.js";
import { buildEarnedValue, earnedValueToCSV } from "../core/earned-value.js";
import { elementRefs } from "../core/element-refs.js";
import { normalizeReview, setSheetReview, reviewSummary, sheetReviewToCSV } from "../core/sheet-review.js";
import { SHARE_ID_RE, buildShareSnapshot, shareIdFor, shareSummary, renderShareHTML } from "../core/share.js";
import { analyzeElement, stressReport, stressToCSV } from "../core/stress.js";
import { floodAnalysis, floodSummary, floodToCSV } from "../core/flood.js";
import { parseImport, applyImport, scheduleTemplateCSV } from "../core/schedule-import.js";
import { bidForRuntime, bidToHTML, bidToJSON } from "../core/bid.js";
import { briefingForRuntime, gatePassForRuntime, briefingToHTML, briefingToSRT } from "../core/driver-briefing.js";
import { landingForRuntime, applyUpgradeForRuntime, landingToHTML } from "../core/landing.js";
import { critiqueDesign, criticRounds, criticToCSV, criticToHTML, CRITIC_THRESHOLDS } from "../core/render-critic.js";
import { buildWalkthrough, castRay, castRays, walkthroughToHTML } from "../core/walkthrough.js";
import { modelMeshes, meshToGLB, meshToOBJ, meshToSTL, meshToIFC, exportSummary, validateModelExport, MODEL_FORMATS, MODEL_CONTENT_TYPES } from "../core/model-export.js";
import { buildDataViz, vizFrame, vizToSVG, vizToHTML, vizToJSON } from "../core/data-viz.js";
import { buildBricks, brickLayout, bricksSummary, bricksToCSV, bricksToOBJ, BRICK_EXPORT_LIMIT } from "../core/bricks.js";
import { PBR_MATERIALS, ENV_PRESETS, TEXTURE_PATTERNS, textureTile, envMap, pbrSummary, materialsMTL } from "../core/texture-pbr.js";
import { launcherState, switchVersion, installVersion, reinstallVersion, uninstallVersion, backupData, dataStatus, logout, deleteAccount, readDoc, listDocs, readPreview, healthPayload, DETERMINISTIC_DIR } from "../../deterministic/src/core/launcher.js";
import { renderLauncherHTML } from "../../deterministic/src/core/launcher-ui.js";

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

async function readBodyLimited(req, limit = 2 * 1024 * 1024) {
  let size = 0;
  const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) {
      const err = new Error("Body too large");
      err.code = "TOO_LARGE";
      throw err;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function readJsonLimited(req, limit = 2 * 1024 * 1024) {
  let raw;
  try {
    raw = await readBodyLimited(req, limit);
  } catch (e) {
    if (e.code === "TOO_LARGE") return { error: { status: 413, body: { ok: false, error: `Body too large (max ${Math.round(limit / (1024 * 1024))} MB)` } } };
    throw e;
  }
  try {
    return { body: JSON.parse(raw || "{}") };
  } catch {
    return { error: { status: 400, body: { ok: false, error: "Invalid JSON body" } } };
  }
}

function scheduleToCSV(s) {
  const rows = [["id", "type", "name", "material", "phase", "startDay", "endDay", "volumeM3", "costIDR"]];
  for (const e of s.elements) rows.push([e.id, e.type, e.name, e.material || "", e.phase, e.startDay, e.endDay, e.volumeM3, e.cost]);
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}

function steelOptsFromBody(body = {}) {
  const opts = {};
  for (const key of ["plateW", "plateH", "plateT", "boltD", "boltLen", "boltRows", "boltCols", "jointTolMm", "steelDensityKgM3"]) {
    if (body[key] !== undefined && body[key] !== null && body[key] !== "") {
      const n = Number(body[key]);
      if (Number.isFinite(n)) opts[key] = n;
    }
  }
  if (body.layer) opts.layer = String(body.layer);
  return opts;
}

function ensureTrussLayer(design, layer = TRUSS_DEFAULTS.layer) {
  if (!design.layers) design.layers = {};
  if (!design.layers[layer]) design.layers[layer] = { color: "#8b5a2b", visible: true };
  if (!design.materials) design.materials = {};
  if (!design.materials.timber) design.materials.timber = { color: "#8b5a2b", roughness: 0.7, category: "timber" };
  return design.layers;
}

function ensureSteelLayer(design, layer = STEEL_CONN_DEFAULTS.layer) {
  if (!design.layers) design.layers = {};
  if (!design.layers[layer]) design.layers[layer] = { color: "#6c7a89", visible: true };
  return design.layers;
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
  let bridgeCache = { ts: 0, value: null, refreshing: false };
  const refreshBridges = async () => {
    if (bridgeCache.refreshing) return;
    bridgeCache.refreshing = true;
    try {
      const [su, acad] = await Promise.all([
        sketchupStatus(runtime.sketchupUrl),
        autocadStatus().catch((e) => ({ ok: false, error: String(e.message || e) })),
      ]);
      bridgeCache = { ts: Date.now(), value: { sketchup: su, autocad: acad }, refreshing: false };
    } catch {
      bridgeCache.refreshing = false;
    }
  };

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url, `http://${host}:${port}`);
      const path = url.pathname;

      if (req.method === "GET" && path === "/api/health") {
        return sendJson(res, 200, healthPayload({ dataSchema: 1 }));
      }

      if (req.method === "GET" && path === "/launcher") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(renderLauncherHTML());
      }

      if (req.method === "GET" && path === "/api/launcher/state") {
        const hostHdr = req.headers.host || `127.0.0.1:${port}`;
        return sendJson(res, 200, await launcherState({ baseUrl: `http://${hostHdr}` }));
      }

      if (req.method === "GET" && path === "/api/launcher/docs") {
        const rel = url.searchParams.get("path");
        if (rel) return sendJson(res, 200, readDoc(rel));
        return sendJson(res, 200, { ok: true, docs: listDocs() });
      }

      if (req.method === "GET" && path.startsWith("/api/launcher/preview/")) {
        const name = decodeURIComponent(path.slice("/api/launcher/preview/".length));
        const pv = readPreview(name);
        if (!pv) return sendJson(res, 404, { ok: false, error: "Preview not found" });
        res.writeHead(200, { "content-type": "image/png", "cache-control": "no-store" });
        return res.end(pv.buffer);
      }

      if (req.method === "GET" && path === "/api/launcher/data") {
        return sendJson(res, 200, { ok: true, ...dataStatus() });
      }

      if (req.method === "GET" && path === "/api/onboarding") {
        return sendJson(res, 200, {
          ok: true,
          defaults: ONBOARDING_DEFAULTS,
          steps: ONBOARDING_STEPS,
          honestyNotes: ONBOARDING_HONESTY_NOTES,
        });
      }

      if (req.method === "POST" && path.startsWith("/api/launcher/")) {
        const body = JSON.parse((await readBody(req)) || "{}");
        let result;
        if (path === "/api/launcher/install") result = installVersion(undefined, body.version, { force: body.force === true, sourceDir: DETERMINISTIC_DIR });
        else if (path === "/api/launcher/reinstall") result = reinstallVersion(undefined, body.version);
        else if (path === "/api/launcher/switch") result = switchVersion(undefined, body.version, { force: body.force === true });
        else if (path === "/api/launcher/uninstall") result = uninstallVersion(undefined, body.version, { confirm: body.confirm === true });
        else if (path === "/api/launcher/data/backup") result = backupData();
        else if (path === "/api/launcher/account/logout") result = logout();
        else if (path === "/api/launcher/account/delete") result = deleteAccount(undefined, { confirm: body.confirm === true });
        else return sendJson(res, 404, { ok: false, error: "Unknown launcher action" });
        return sendJson(res, result.ok === false ? 400 : 200, result);
      }

      if (req.method === "GET" && path === "/api/state") {
        const now = Date.now();
        if (!bridgeCache.value) {
          await refreshBridges();
        } else if (now - bridgeCache.ts > 15000) {
          refreshBridges();
        }
        const nano = await runtime.getNano();
        const schedule = runtime.ensureSchedule();
        const stateArtifacts = { ...runtime.project.artifacts };
        delete stateArtifacts["schedule-links"];
        delete stateArtifacts["bcf-import"];
        delete stateArtifacts["review-audit"];
        delete stateArtifacts["step-import"];
        delete stateArtifacts["nurbs-lite"];
        delete stateArtifacts["plan-recognition"];
        delete stateArtifacts["geometry-kernel"];
        const planRecSummary = recognitionSummary(runtime.planRecognition());
        return sendJson(res, 200, {
          project: runtime.project.name,
          summary: designSummary(runtime.project.design),
          report: verifyDesign(runtime.project.design),
          artifacts: stateArtifacts,
          schedule,
          scheduleLinks: scheduleLinkSummary(schedule, runtime.scheduleLinks()),
          bcfImports: bcfImportSummary(runtime.bcfImports()),
          reviewAudit: auditSummary(runtime.reviewAuditEvents()),
          stepImports: stepImportSummary(runtime.stepImports()),
          nurbsLite: nurbsArtifactSummary(runtime.nurbsLite()),
          planRecognition: { walls: planRecSummary.walls, rooms: planRecSummary.rooms, areaM2: planRecSummary.areaM2, hash: planRecSummary.hash },
          geometryKernel: runtime.geometryKernel(),
          baseline: runtime.project.baseline || null,
          sheetReview: normalizeReview(runtime.project.sheetReview),
          sheetReviewSummary: reviewSummary(runtime.project.sheetReview),
          externalActivities: runtime.project.externalActivities || [],
          params: runtime.project.params,
          rates: runtime.project.rates,
          defaults: { params: DEFAULT_PARAMS, rates: DEFAULT_RATES },
          bridges: bridgeCache.value,
          nano: nano ? { trained: true, ...nano.info } : { trained: false },
          tools: runtime.listTools().map((t) => t.name),
        });
      }

      if (req.method === "GET" && path === "/api/design") {
        return sendJson(res, 200, runtime.project.design);
      }

      if (req.method === "GET" && path === "/api/bid") {
        const opts = {};
        if (url.searchParams.has("marginPct")) opts.marginPct = Number(url.searchParams.get("marginPct"));
        if (url.searchParams.has("evmDay")) opts.evmDay = Number(url.searchParams.get("evmDay"));
        const proposal = bidForRuntime(runtime, opts);
        return sendJson(res, 200, bidToJSON(proposal));
      }

      if (req.method === "GET" && path === "/api/briefing") {
        const opts = {};
        if (url.searchParams.has("day")) opts.day = url.searchParams.get("day") === "last" ? null : Number(url.searchParams.get("day"));
        const briefing = briefingForRuntime(runtime, opts);
        return sendJson(res, briefing.ok ? 200 : 400, briefing);
      }

      if (req.method === "GET" && path === "/api/briefing/gatepass") {
        return sendJson(res, 200, gatePassForRuntime(runtime));
      }

      if (req.method === "GET" && path === "/api/step-3mf/summary") {
        const design = runtime.project.design;
        if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
        const step = stepSummary(design);
        if (!step.ok) return sendJson(res, 400, { ok: false, error: step.error, errors: [step.error] });
        const tf3 = tf3Summary(design);
        if (!tf3.ok) return sendJson(res, 400, { ok: false, error: tf3.error, errors: [tf3.error] });
        return sendJson(res, 200, { ok: true, step, tf3 });
      }

      if (req.method === "GET" && path === "/api/step/imports") {
        const products = runtime.stepImports();
        const summary = stepImportSummary(products);
        const validation = validateStepImport({ ok: true, products, summary: { ...summary, truncated: false }, issues: [] });
        return sendJson(res, 200, { ok: summary.ok && validation.ok, summary, products, validation });
      }

      if (req.method === "POST" && path === "/api/step/import") {
        let raw;
        try {
          raw = await readBodyLimited(req, 8 * 1024 * 1024);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 8 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        let result;
        try {
          result = await runtime.runTool("selm.step.import", body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, error: result.error || "STEP import failed", issues: result.issues || [], summary: result.summary });
        }
        return sendJson(res, 200, { ok: true, summary: result.summary, products: result.products, validation: result.validation });
      }

      if (req.method === "DELETE" && path === "/api/step/imports") {
        const clearedRes = runtime.clearStepImports();
        return sendJson(res, 200, { ok: true, cleared: clearedRes.cleared, summary: stepImportSummary(clearedRes.products) });
      }

      if (req.method === "GET" && path === "/api/export/step-import.csv") {
        const csv = stepImportToCSV(runtime.stepImports());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-step-import.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/nurbs") {
        const entries = runtime.nurbsLite();
        const summary = nurbsArtifactSummary(entries);
        const validation = validateNurbsArtifact(entries);
        return sendJson(res, 200, { ok: validation.ok, entries, summary, validation });
      }

      if (req.method === "POST" && path === "/api/nurbs/eval") {
        let raw;
        try {
          raw = await readBodyLimited(req, 2 * 1024 * 1024);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 2 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        let result;
        try {
          result = await runtime.runTool("selm.nurbs.eval", body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, error: result.error || "NURBS eval failed", issues: result.issues || [], summary: result.summary });
        }
        return sendJson(res, 200, { ok: true, entries: result.entries, summary: result.summary, validation: result.validation });
      }

      if (req.method === "DELETE" && path === "/api/nurbs") {
        const clearedRes = runtime.clearNurbsLite();
        return sendJson(res, 200, { ok: true, cleared: clearedRes.cleared, summary: nurbsArtifactSummary(clearedRes.entries) });
      }

      if (req.method === "GET" && path === "/api/export/nurbs.csv") {
        const csv = nurbsToCSV(runtime.nurbsLite());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-nurbs.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/plan/recognition") {
        const artifact = runtime.planRecognition();
        const summary = recognitionSummary(artifact);
        const validation = artifact ? validateRecognitionArtifact(artifact) : { ok: true, issues: [] };
        return sendJson(res, 200, { ok: validation.ok, artifact, summary, validation });
      }

      if (req.method === "POST" && path === "/api/plan/recognize") {
        let raw;
        try {
          raw = await readBodyLimited(req, 8 * 1024 * 1024);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 8 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        let result;
        try {
          result = await runtime.runTool("selm.plan.recognize", body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, error: result.error || "Plan recognition failed", issues: result.issues || [], summary: result.summary });
        }
        return sendJson(res, 200, { ok: true, summary: result.summary, walls: result.walls, rooms: result.rooms, validation: result.validation });
      }

      if (req.method === "DELETE" && path === "/api/plan/recognition") {
        const clearedRes = runtime.clearPlanRecognition();
        return sendJson(res, 200, { ok: true, cleared: clearedRes.cleared, summary: recognitionSummary(null) });
      }

      if (req.method === "GET" && path === "/api/export/plan-recognition.csv") {
        const csv = recognitionToCSV(runtime.planRecognition());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-plan-recognition.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/kernel/status") {
        const result = await runtime.runTool("selm.kernel.status");
        return sendJson(res, 200, result);
      }

      if (req.method === "POST" && (path === "/api/kernel/validate" || path === "/api/kernel/repair")) {
        const parsed = await readJsonLimited(req, 4 * 1024 * 1024);
        if (parsed.error) return sendJson(res, parsed.error.status, parsed.error.body);
        const tool = path === "/api/kernel/validate" ? "selm.kernel.validate" : "selm.kernel.repair";
        let result;
        try {
          result = await runtime.runTool(tool, parsed.body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "DELETE" && path === "/api/kernel") {
        const result = await runtime.runTool("selm.kernel.clear");
        return sendJson(res, 200, result);
      }

      if (req.method === "GET" && path === "/api/export/loose.csv") {
        const csv = looseGeometryToCSV(runtime.project.design);
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-loose.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/parametric-definition/example") {
        return sendJson(res, 200, { ok: true, definition: exampleDefinition(), defaults: { ...PARAMETRIC_DEFAULTS }, honestyNotes: PARAMETRIC_HONESTY_NOTES.slice() });
      }

      if (req.method === "POST" && (path === "/api/parametric-definition/solve" || path === "/api/parametric-definition/bake")) {
        const parsed = await readJsonLimited(req, 2 * 1024 * 1024);
        if (parsed.error) return sendJson(res, parsed.error.status, parsed.error.body);
        const tool = path.endsWith("/bake") ? "selm.parametric.bake" : "selm.parametric.solve";
        let result;
        try {
          result = await runtime.runTool(tool, parsed.body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "POST" && path === "/api/geometry/boolean") {
        const parsed = await readJsonLimited(req, 4 * 1024 * 1024);
        if (parsed.error) return sendJson(res, parsed.error.status, parsed.error.body);
        let result;
        try {
          result = await runtime.runTool("selm.boolean.mesh", parsed.body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "POST" && path === "/api/geometry/offset") {
        const parsed = await readJsonLimited(req, 4 * 1024 * 1024);
        if (parsed.error) return sendJson(res, parsed.error.status, parsed.error.body);
        let result;
        try {
          result = await runtime.runTool("selm.boolean.offset", parsed.body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "GET" && path === "/api/pdf-js/summary") {
        const design = runtime.project.design;
        if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
        const opts = {};
        if (url.searchParams.has("sheet")) opts.sheet = url.searchParams.get("sheet");
        if (url.searchParams.has("pages")) opts.pages = url.searchParams.get("pages");
        const summary = pdfSummary(design, opts);
        if (!summary.ok) return sendJson(res, 400, { ok: false, error: summary.error, errors: [summary.error] });
        return sendJson(res, 200, { ok: true, ...summary });
      }

      if (req.method === "GET" && path === "/api/bim/summary") {
        const design = runtime.project.design;
        if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
        return sendJson(res, 200, bimSummary(design));
      }

      if (req.method === "GET" && path === "/api/nodegraph/example") {
        const graph = exampleNodeGraph();
        const evaluation = evalNodeGraph(graph);
        return sendJson(res, 200, { ok: true, graph, evaluation });
      }

      if (req.method === "POST" && path === "/api/nodegraph/eval") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const graph = body.graph && typeof body.graph === "object" ? body.graph : exampleNodeGraph();
        const result = evalNodeGraph(graph);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "GET" && path === "/api/texture-pbr/summary") {
        return sendJson(res, 200, { ok: true, ...pbrSummary(runtime.project.design), envPresets: Object.keys(ENV_PRESETS).length });
      }

      if (req.method === "GET" && path === "/api/textures") {
        const materials = Object.keys(PBR_MATERIALS).map((name) => {
          const m = PBR_MATERIALS[name];
          const tile = textureTile(name);
          return {
            name,
            color: m.color,
            albedoLinear: m.albedoLinear,
            roughness: m.roughness,
            metallic: m.metallic,
            transmission: m.transmission,
            ior: m.ior,
            opacity: m.opacity,
            category: m.category,
            pattern: m.pattern,
            patternName: TEXTURE_PATTERNS[m.pattern],
            hash: tile.hash,
            bytes: tile.bytes,
          };
        });
        return sendJson(res, 200, { ok: true, count: materials.length, materials });
      }

      const textureMatch = path.match(/^\/api\/textures\/([A-Za-z0-9_-]+)\.png$/);
      if (req.method === "GET" && textureMatch) {
        const name = textureMatch[1];
        const tile = textureTile(name);
        if (tile.ok === false) return sendJson(res, 404, { ok: false, error: tile.error, errors: [tile.error] });
        res.writeHead(200, { "content-type": "image/png", "content-disposition": `attachment; filename="selm-texture-${name}.png"` });
        return res.end(tile.png);
      }

      const envMatch = path.match(/^\/api\/env\/([A-Za-z0-9_-]+)\.png$/);
      if (req.method === "GET" && envMatch) {
        const preset = envMatch[1];
        const env = envMap(preset);
        if (env.ok === false) return sendJson(res, 404, { ok: false, error: env.error, errors: [env.error] });
        res.writeHead(200, { "content-type": "image/png", "content-disposition": `attachment; filename="selm-env-${preset}.png"` });
        return res.end(env.png);
      }

      if (req.method === "GET" && path === "/api/bricks") {
        const design = runtime.project.design;
        if (!design.elements.some((e) => e.type === "wall")) {
          return sendJson(res, 400, { ok: false, error: "No walls in design", errors: ["No walls in design"] });
        }
        const b = buildBricks(design);
        const limitRaw = url.searchParams.get("limit");
        let limit = 20;
        if (limitRaw !== null) {
          const n = Number(limitRaw);
          if (Number.isFinite(n) && n >= 0) limit = Math.floor(n);
        }
        const preview = [];
        for (const el of design.elements) {
          if (el.type !== "wall") continue;
          const layout = brickLayout(el);
          for (const piece of layout.pieces) {
            if (preview.length >= limit) break;
            preview.push({ wallId: layout.wallId, ...piece });
          }
          if (preview.length >= limit) break;
        }
        return sendJson(res, 200, { ok: true, ...b, preview });
      }

      if (req.method === "GET" && path === "/api/bricks/summary") {
        const design = runtime.project.design;
        if (!design.elements.some((e) => e.type === "wall")) {
          return sendJson(res, 400, { ok: false, error: "No walls in design", errors: ["No walls in design"] });
        }
        return sendJson(res, 200, { ok: true, ...bricksSummary(design) });
      }

      if (req.method === "GET" && path === "/api/bricks/csv") {
        const design = runtime.project.design;
        if (!design.elements.some((e) => e.type === "wall")) {
          return sendJson(res, 400, { ok: false, error: "No walls in design", errors: ["No walls in design"] });
        }
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-bricks.csv"' });
        return res.end(bricksToCSV(design));
      }

      if (req.method === "GET" && path === "/api/viz") {
        const viz = buildDataViz(runtime.ensureSchedule());
        if (!viz.ok) return sendJson(res, 400, { ok: false, error: viz.error, errors: [viz.error] });
        return sendJson(res, 200, { ok: true, ...vizToJSON(viz) });
      }

      if (req.method === "GET" && path === "/api/viz/frame") {
        const viz = buildDataViz(runtime.ensureSchedule());
        if (!viz.ok) return sendJson(res, 400, { ok: false, error: viz.error, errors: [viz.error] });
        const raw = url.searchParams.get("frame");
        if (raw === null || !/^\d+$/.test(String(raw).trim())) {
          return sendJson(res, 400, { ok: false, error: "frame must be an integer 0..359", errors: ["frame must be an integer 0..359"] });
        }
        const frame = Number(raw);
        if (frame < 0 || frame >= viz.timeline.frames) {
          return sendJson(res, 400, { ok: false, error: "frame must be an integer 0..359", errors: ["frame must be an integer 0..359"] });
        }
        const svg = vizToSVG(viz, { frame });
        res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" });
        return res.end(svg);
      }

      if (req.method === "GET" && path === "/api/walkthrough") {
        const walk = buildWalkthrough(runtime.project.design);
        if (!walk.ok) return sendJson(res, 400, { ok: false, error: walk.error, errors: [walk.error] });
        return sendJson(res, 200, {
          ok: true,
          spawn: walk.spawn,
          segmentCounts: walk.segmentCounts,
          rooms: walk.rooms,
          doors: walk.doors,
          hash: walk.hash,
          bounds: walk.bounds,
          autoTour: walk.autoTour,
        });
      }

      if (req.method === "GET" && path === "/api/walkthrough/cast") {
        const walk = buildWalkthrough(runtime.project.design);
        if (!walk.ok) return sendJson(res, 400, { ok: false, error: walk.error, errors: [walk.error] });
        const numParam = (name) => {
          if (!url.searchParams.has(name)) return null;
          const raw = String(url.searchParams.get(name)).trim();
          const n = Number(raw);
          return raw !== "" && Number.isFinite(n) ? n : NaN;
        };
        const x = numParam("x");
        const y = numParam("y");
        const yaw = numParam("yaw");
        const rays = numParam("rays");
        if ([x, y, yaw, rays].some((v) => Number.isNaN(v))) {
          return sendJson(res, 400, { ok: false, error: "x, y, yaw and rays must be numeric", errors: ["x, y, yaw and rays must be numeric"] });
        }
        const pose = { x: x === null ? walk.spawn.x : x, y: y === null ? walk.spawn.y : y, yawDeg: yaw === null ? 0 : yaw };
        const hit = castRay(walk, pose);
        const rayList = rays !== null ? castRays(walk, pose, { rayCount: rays }) : [];
        return sendJson(res, 200, { ok: true, pose, hit, rays: rayList, rayCount: rayList.length, hash: walk.hash });
      }

      if (req.method === "GET" && path === "/api/critic") {
        const design = runtime.project.design;
        const roundsParam = url.searchParams.get("rounds");
        let rounds = null;
        if (roundsParam !== null) {
          if (!/^\d+$/.test(roundsParam) || Number(roundsParam) > CRITIC_THRESHOLDS.MAX_ROUNDS) {
            return sendJson(res, 400, { ok: false, errors: [`rounds must be an integer 0..${CRITIC_THRESHOLDS.MAX_ROUNDS}`] });
          }
          rounds = Number(roundsParam);
        }
        let result;
        if (rounds !== null) {
          const series = criticRounds(design, { rounds });
          if (!series.ok) return sendJson(res, 400, { ok: false, error: series.error, errors: [series.error] });
          result = { ...series.final, rounds: series.rounds };
        } else {
          result = critiqueDesign(design);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
        }
        const roomId = url.searchParams.get("room");
        if (roomId !== null && roomId !== "") {
          const found = result.rooms.find((r) => r.id === roomId || r.name === roomId);
          if (!found) return sendJson(res, 404, { ok: false, errors: [`Unknown room: ${roomId}`] });
          result = {
            ...result,
            room: found,
            rooms: [found],
            problems: found.problems,
            score: found.score,
            verdict: found.verdict,
            summary: {
              rooms: 1,
              noRooms: found.verdict === "NO" ? 1 : 0,
              avgScore: found.score,
              critical: found.problems.filter((p) => p.severity === "critical").length,
              previousScore: null,
              delta: 0,
            },
          };
        }
        return sendJson(res, 200, result);
      }

      if (req.method === "GET" && path === "/api/landing") {
        const selected = url.searchParams.has("selected") ? url.searchParams.get("selected") : undefined;
        const landing = landingForRuntime(runtime, selected !== undefined ? { selected } : {});
        return sendJson(res, landing.ok ? 200 : 400, landing);
      }

      if (req.method === "POST" && path === "/api/landing/upgrade") {
        let body;
        try {
          body = JSON.parse((await readBody(req)) || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        const id = String(body?.id ?? "").trim();
        if (!id) return sendJson(res, 400, { ok: false, error: "Upgrade id is required" });
        const applied = applyUpgradeForRuntime(runtime, id);
        if (!applied.ok) return sendJson(res, 400, { ok: false, error: applied.errors[0] || "Unknown upgrade" });
        const landing = landingForRuntime(runtime, body.selected ? { selected: body.selected } : {});
        return sendJson(res, 200, { ...landing, applied: { id: applied.id, material: applied.material, elements: applied.elements } });
      }

      if (req.method === "POST" && path === "/api/bid/option") {
        let body;
        try {
          body = JSON.parse((await readBody(req)) || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        const name = String(body?.name ?? "").trim();
        const costIdr = Number(body?.costIdr);
        if (!name) return sendJson(res, 400, { ok: false, error: "Option name is required" });
        if (!Number.isFinite(costIdr) || costIdr < 0) return sendJson(res, 400, { ok: false, error: "costIdr must be a finite number >= 0" });
        const list = runtime.project.bidOptions || (runtime.project.bidOptions = []);
        const id = body.id !== undefined && body.id !== null && String(body.id).trim() !== "" ? String(body.id).trim() : null;
        let option = id ? list.find((o) => o.id === id) : null;
        if (!option) option = list.find((o) => String(o.name).trim().toLowerCase() === name.toLowerCase()) || null;
        if (option) {
          option.name = name;
          option.costIdr = Math.round(costIdr);
          option.included = body.included === true;
        } else {
          option = {
            id: id || `opt_${list.length + 1}`,
            name,
            costIdr: Math.round(costIdr),
            included: body.included === true,
          };
          list.push(option);
        }
        return sendJson(res, 200, { ok: true, option, options: list });
      }

      if (req.method === "POST" && path === "/api/schedule/import") {
        let raw;
        try {
          raw = await readBodyLimited(req);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 2 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        if (!body || !body.kind || body.content === undefined || body.content === null || body.content === "") {
          return sendJson(res, 400, { ok: false, error: "kind and content are required" });
        }
        try {
          const schedule = runtime.ensureSchedule();
          const rows = parseImport(body.kind, body.content, { startDate: schedule.startDate });
          const { report } = applyImport(runtime, rows, {
            kind: String(body.kind).trim().toLowerCase(),
            dryRun: body.dryRun === true,
            extendDuration: body.extendDuration !== false,
            defaultPhase: body.defaultPhase || "fitout",
          });
          return sendJson(res, 200, { ok: true, report });
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/schedule/import/template") {
        const csv = scheduleTemplateCSV(runtime.ensureSchedule());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-schedule-template.csv"' });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/schedule") {
        const schedule = runtime.ensureSchedule();
        const day = url.searchParams.has("day") ? Number(url.searchParams.get("day")) : schedule.durationDays;
        return sendJson(res, 200, { ok: true, schedule, state: scheduleAt(schedule, day) });
      }

      if (req.method === "POST" && path === "/api/schedule/update") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const result = await runtime.runTool("selm.schedule.update", body);
          return sendJson(res, 200, { ok: true, result, schedule: runtime.ensureSchedule() });
        } catch (e) {
          return sendJson(res, 200, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/schedule/links") {
        const schedule = runtime.ensureSchedule();
        const links = runtime.scheduleLinks();
        const summary = scheduleLinkSummary(schedule, links);
        const validation = validateScheduleLinks(schedule, links);
        return sendJson(res, 200, {
          ok: summary.ok && validation.ok, summary, links, validation,
          defaults: { ...SCHEDULE_LINK_DEFAULTS }, honestyNotes: SCHEDULE_LINK_HONESTY_NOTES.slice(),
        });
      }

      if (req.method === "POST" && path === "/api/schedule/links") {
        let raw;
        try {
          raw = await readBodyLimited(req);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 2 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        try {
          const result = await runtime.runTool("selm.schedule.link", body);
          return sendJson(res, 200, { ok: true, ...result });
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "DELETE" && path === "/api/schedule/links") {
        let id = url.searchParams.get("id") || "";
        if (!id) {
          try {
            const raw = await readBodyLimited(req);
            if (raw && raw.trim()) {
              const body = JSON.parse(raw);
              if (body && body.id) id = String(body.id);
            }
          } catch (e) {
            if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 2 MB)" });
            return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
          }
        }
        if (id) {
          const links = runtime.scheduleLinks();
          if (!links.some((l) => l.id === id)) return sendJson(res, 400, { ok: false, error: "Unknown link: " + id });
          try {
            const res2 = runtime.applyScheduleLinksState(links.filter((l) => l.id !== id));
            return sendJson(res, 200, { ok: true, deleted: id, links: res2.links, summary: res2.summary, validation: res2.validation });
          } catch (e) {
            return sendJson(res, 400, { ok: false, error: String(e.message || e) });
          }
        }
        const cleared = runtime.clearScheduleLinks();
        return sendJson(res, 200, { ok: true, cleared: cleared.cleared, links: cleared.links, summary: cleared.summary });
      }

      if (req.method === "GET" && path === "/api/export/schedule-links.csv") {
        const csv = scheduleLinkToCSV(runtime.ensureSchedule(), runtime.scheduleLinks());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-schedule-links.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/takeoff") {
        const schedule = runtime.ensureSchedule();
        const takeoff = buildTakeoff(runtime.project.design, schedule);
        const bom = buildBOM(runtime.project.design, schedule);
        return sendJson(res, 200, { ok: true, takeoff, bom });
      }

      if (req.method === "GET" && path === "/api/cashflow") {
        const schedule = runtime.ensureSchedule();
        const buckets = Number(url.searchParams.get("buckets") || 12);
        const cashflow = buildCashFlow(schedule, { buckets });
        const gantt = buildGantt(schedule);
        return sendJson(res, 200, { ok: true, cashflow, gantt });
      }

      if (req.method === "GET" && path === "/api/temp-works") {
        const schedule = runtime.ensureSchedule();
        const costById = new Map(schedule.elements.map((e) => [e.id, e.cost]));
        const byKind = {
          scaffold: { count: 0, volumeM3: 0 },
          crane: { count: 0, volumeM3: 0 },
          cabin: { count: 0, volumeM3: 0 },
          hoarding: { count: 0, volumeM3: 0 },
        };
        let count = 0, volumeM3 = 0, cost = 0;
        for (const el of runtime.project.design.elements) {
          if (el.type !== "temp") continue;
          const vol = elementVolumeM3(el);
          const c = costById.get(el.id) ?? elementCost(el, runtime.project.rates);
          count++;
          volumeM3 += vol;
          cost += c;
          const kind = el.params?.kind;
          if (kind && byKind[kind]) {
            byKind[kind].count++;
            byKind[kind].volumeM3 += vol;
          }
        }
        for (const k of Object.keys(byKind)) byKind[k].volumeM3 = Math.round(byKind[k].volumeM3 * 1000) / 1000;
        return sendJson(res, 200, { ok: true, count, volumeM3: Math.round(volumeM3 * 1000) / 1000, byKind, cost });
      }

      if (req.method === "GET" && path === "/api/nrm1") {
        const schedule = runtime.ensureSchedule();
        const plan = buildNRM1CostPlan(schedule, {
          onCosts: runtime.project.onCosts || DEFAULT_ON_COSTS,
          areaM2: designSummary(runtime.project.design).floorAreaM2,
        });
        return sendJson(res, 200, { ok: true, ...plan });
      }

      if (req.method === "GET" && path === "/api/feature-tree") {
        const design = runtime.project.design;
        const tree = buildFeatureTree(design);
        return sendJson(res, 200, { ok: true, tree, rows: flattenFeatureTree(tree), summary: featureTreeSummary(design) });
      }

      if (req.method === "GET" && path === "/api/feature-tree.csv") {
        const csv = featureTreeToCSV(buildFeatureTree(runtime.project.design));
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-feature-tree.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/clash-check") {
        const design = runtime.project.design;
        return sendJson(res, 200, { ok: true, summary: clashSummary(design), clashes: findClashes(design), boxes: clashBoxes(design) });
      }

      if (req.method === "GET" && path === "/api/export/clashes.csv") {
        const csv = clashToCSV(findClashes(runtime.project.design));
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-clashes.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      const savedViewpointMap = () => {
        const list = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
        const map = {};
        for (const vp of list) if (vp && vp.key && vp.camera) map[String(vp.key)] = vp.camera;
        return map;
      };

      if (req.method === "GET" && path === "/api/bcf/summary") {
        const source = url.searchParams.get("source") || "both";
        const opts = { source, review: runtime.project.sheetReview || {}, viewpoints: savedViewpointMap() };
        return sendJson(res, 200, { ok: true, summary: bcfSummary(runtime.project.design, opts) });
      }

      if (req.method === "GET" && path === "/api/export/bcf") {
        const source = url.searchParams.get("source") || "both";
        const opts = { source, review: runtime.project.sheetReview || {}, viewpoints: savedViewpointMap() };
        const bytes = bcfFromDesign(runtime.project.design, opts);
        res.writeHead(200, {
          "content-type": "application/octet-stream",
          "content-disposition": 'attachment; filename="selm-issues.bcf"',
          "cache-control": "no-store",
          "content-length": bytes.length,
        });
        return res.end(bytes);
      }

      if (req.method === "GET" && path === "/api/bcf/imports") {
        const topics = runtime.bcfImports();
        const summary = bcfImportSummary(topics);
        const validation = validateBcfImport({ ok: true, topics, summary, issues: [] });
        return sendJson(res, 200, { ok: summary.ok && validation.ok, summary, topics, validation });
      }

      if (req.method === "POST" && path === "/api/bcf/import") {
        let raw;
        try {
          raw = await readBodyLimited(req, 8 * 1024 * 1024);
        } catch (e) {
          if (e.code === "TOO_LARGE") return sendJson(res, 413, { ok: false, error: "Body too large (max 8 MB)" });
          throw e;
        }
        let body;
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        let result;
        try {
          result = await runtime.runTool("selm.bcf.import", body || {});
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
        if (!result.ok) {
          return sendJson(res, 400, { ok: false, error: result.error || "BCF import failed", issues: result.issues || [], summary: result.summary });
        }
        return sendJson(res, 200, {
          ok: true, summary: result.summary, topics: result.topics, validation: result.validation,
          audit: result.audit, auditAppended: result.auditAppended, auditSkipped: result.auditSkipped,
        });
      }

      if (req.method === "DELETE" && path === "/api/bcf/imports") {
        const clearedRes = runtime.clearBcfImports();
        return sendJson(res, 200, { ok: true, cleared: clearedRes.cleared, summary: bcfImportSummary(clearedRes.topics) });
      }

      if (req.method === "GET" && path === "/api/export/bcf-import.csv") {
        const csv = bcfImportToCSV(runtime.bcfImports());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-bcf-import.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/viewpoints") {
        const viewpoints = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
        return sendJson(res, 200, { ok: true, viewpoints, summary: viewpointsSummary(viewpoints) });
      }

      if (req.method === "POST" && path === "/api/viewpoints") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { body = {}; }
        const az = Number(body.az), el = Number(body.el), zoom = Number(body.zoom);
        if (![az, el, zoom].every(Number.isFinite) || zoom <= 0) {
          return sendJson(res, 400, { ok: false, error: "az, el, zoom harus angka finite dan zoom > 0" });
        }
        const list = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints.slice() : [];
        let key = body.key ? String(body.key) : "";
        if (!key) {
          let n = 1;
          while (list.some((v) => v.key === `vp_${String(n).padStart(4, "0")}`)) n++;
          key = `vp_${String(n).padStart(4, "0")}`;
        }
        const vp = viewpointFromDesign(runtime.project.design, {
          key, az, el, zoom,
          target: Array.isArray(body.target) ? body.target : undefined,
          elements: Array.isArray(body.elements) ? body.elements : [],
          title: body.title,
        });
        const check = validateViewpoints([vp], runtime.project.design);
        if (!check.ok) return sendJson(res, 400, { ok: false, error: check.issues.join("; "), issues: check.issues });
        const next = list.filter((v) => v.key !== key);
        next.push(vp);
        next.sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
        runtime.setArtifact("viewpoints", next);
        return sendJson(res, 200, { ok: true, viewpoint: vp, viewpoints: next, summary: viewpointsSummary(next) });
      }

      if (req.method === "DELETE" && path.startsWith("/api/viewpoints/")) {
        const key = decodeURIComponent(path.slice("/api/viewpoints/".length));
        const list = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
        const next = list.filter((v) => v.key !== key);
        const removed = next.length !== list.length;
        if (removed) runtime.setArtifact("viewpoints", next);
        return sendJson(res, 200, { ok: true, removed, key, viewpoints: next, summary: viewpointsSummary(next) });
      }

      if (req.method === "GET" && path === "/api/measures") {
        const measures = Array.isArray(runtime.project.artifacts?.measures) ? runtime.project.artifacts.measures : [];
        return sendJson(res, 200, { ok: true, measures, summary: measuresSummary(measures) });
      }

      if (req.method === "POST" && path === "/api/measures") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { body = {}; }
        const kind = String(body.kind || "");
        const points = Array.isArray(body.points) ? body.points : [];
        const measures = Array.isArray(runtime.project.artifacts?.measures) ? runtime.project.artifacts.measures.slice() : [];
        if (measures.length >= VIEWPOINT_DEFAULTS.maxMeasures) {
          return sendJson(res, 400, { ok: false, error: `melebihi maxMeasures ${VIEWPOINT_DEFAULTS.maxMeasures}` });
        }
        let measure;
        if (kind === "distance" && points.length === 2) measure = measureDistance(points[0], points[1], { label: body.label });
        else if (kind === "angle" && points.length === 3) measure = measureAngle(points[0], points[1], points[2], { label: body.label });
        else return sendJson(res, 400, { ok: false, error: "kind distance butuh 2 titik, angle butuh 3 titik" });
        const next = [...measures, measure];
        const check = validateMeasures(next);
        if (!check.ok) return sendJson(res, 400, { ok: false, error: check.issues.join("; "), issues: check.issues });
        runtime.setArtifact("measures", next);
        return sendJson(res, 200, { ok: true, measure, measures: next, summary: measuresSummary(next) });
      }

      if (req.method === "DELETE" && path === "/api/measures") {
        runtime.setArtifact("measures", []);
        return sendJson(res, 200, { ok: true, cleared: true, measures: [], summary: measuresSummary([]) });
      }

      if (req.method === "GET" && path === "/api/export/measures.csv") {
        const measures = Array.isArray(runtime.project.artifacts?.measures) ? runtime.project.artifacts.measures : [];
        const csv = measuresToCSV(measures);
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-measures.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/ids-check") {
        const summary = idsSummary(runtime.project.design);
        return sendJson(res, 200, { ok: true, summary: { ...summary, results: idsCheck(runtime.project.design).results }, rules: IDS_RULES });
      }

      if (req.method === "GET" && path === "/api/ids-check.csv") {
        const csv = idsToCSV(runtime.project.design);
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-ids-check.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/ids-rules") {
        return sendJson(res, 200, { ok: true, rules: IDS_RULES });
      }

      if (req.method === "GET" && path === "/api/climate") {
        const key = url.searchParams.get("sample") || CLIMATE_DEFAULTS.sample;
        const sample = climateSampleOf(key);
        if (!sample) return sendJson(res, 400, { ok: false, error: "unknown sample" });
        return sendJson(res, 200, { ok: true, summary: climateSummary({ sample }) });
      }

      if (req.method === "GET" && path === "/api/climate/sunpath") {
        const key = url.searchParams.get("sample") || CLIMATE_DEFAULTS.sample;
        const sample = climateSampleOf(key);
        if (!sample) return sendJson(res, 400, { ok: false, error: "unknown sample" });
        const points = sunPath({ sample }).points;
        return sendJson(res, 200, { ok: true, points, count: points.length });
      }

      if (req.method === "GET" && path === "/api/export/climate.csv") {
        const key = url.searchParams.get("sample") || CLIMATE_DEFAULTS.sample;
        const sample = climateSampleOf(key);
        if (!sample) return sendJson(res, 400, { ok: false, error: "unknown sample" });
        const csv = climateToCSV({ sample });
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-climate.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/rule-check") {
        const summary = rulesSummary(runtime.project.design);
        return sendJson(res, 200, { ok: true, summary: { ...summary, results: ruleChecks(runtime.project.design).results } });
      }

      if (req.method === "GET" && path === "/api/rule-check.csv") {
        const csv = ruleCheckToCSV(runtime.project.design);
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-rule-check.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "POST" && path === "/api/diff-baseline") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { body = {}; }
        if (body.clear === true) {
          delete runtime.project.artifacts[DIFF_DEFAULTS.baselineKey];
          return sendJson(res, 200, { ok: true, elements: 0, cleared: true });
        }
        const snapshot = JSON.parse(JSON.stringify(runtime.project.design));
        runtime.setArtifact(DIFF_DEFAULTS.baselineKey, snapshot);
        return sendJson(res, 200, { ok: true, elements: snapshot.elements.length });
      }

      if (req.method === "GET" && path === "/api/diff-designs") {
        const baseline = runtime.project.artifacts[DIFF_DEFAULTS.baselineKey];
        if (!baseline) return sendJson(res, 200, { ok: true, hasBaseline: false });
        const diff = diffDesigns(baseline, runtime.project.design);
        const summary = designDiffSummary(baseline, runtime.project.design);
        return sendJson(res, 200, { ok: true, hasBaseline: true, summary, diff });
      }

      if (req.method === "GET" && path === "/api/export/design-diff.csv") {
        const baseline = runtime.project.artifacts[DIFF_DEFAULTS.baselineKey];
        const csv = baseline ? diffDesignsCSV(diffDesigns(baseline, runtime.project.design)) : "change,id,fields";
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-design-diff.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "GET" && path === "/api/roof-framing") {
        const summary = roofFramingSummary(runtime.project.design);
        const trusses = [];
        for (const el of runtime.project.design.elements || []) {
          const spec = roofSpecOf(el);
          if (!spec) continue;
          trussPositions(spec).forEach((px, i) => {
            trusses.push({ trussId: `truss_${String(i + 1).padStart(4, "0")}`, x: px, members: 4 });
          });
        }
        return sendJson(res, 200, { ok: true, summary, trusses });
      }

      if (req.method === "GET" && path === "/api/export/roof-framing.csv") {
        const csv = roofFramingToCSV(runtime.project.design);
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-roof-framing.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "POST" && path === "/api/roof-framing/add") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { body = {}; }
        const opts = {};
        if (body.spacingMm !== undefined && body.spacingMm !== null && body.spacingMm !== "") opts.spacingMm = Number(body.spacingMm);
        if (body.layer) opts.layer = String(body.layer);
        const elements = makeRoofFraming(runtime.project.design, opts);
        if (!elements.length) {
          return sendJson(res, 200, { ok: true, added: 0, summary: roofFramingSummary(runtime.project.design, opts), report: verifyDesign(runtime.project.design) });
        }
        ensureTrussLayer(runtime.project.design, opts.layer || TRUSS_DEFAULTS.layer);
        const added = addElements(runtime.project.design, elements);
        runtime.rebuildSchedule();
        const report = verifyDesign(runtime.project.design);
        const summary = roofFramingSummary(runtime.project.design, opts);
        return sendJson(res, 200, { ok: report.ok, added: added.length, summary, report });
      }

      if (req.method === "GET" && path === "/api/steel-connections") {
        const result = steelConnections(runtime.project.design);
        return sendJson(res, 200, { ok: true, summary: result.summary, joints: result.joints, pieces: result.pieces });
      }

      if (req.method === "GET" && path === "/api/export/steel-connections.csv") {
        const csv = steelConnToCSV(steelConnections(runtime.project.design));
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-steel-connections.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "POST" && path === "/api/steel-connections/add") {
        let body = {};
        try { body = JSON.parse((await readBody(req)) || "{}"); } catch { body = {}; }
        const opts = steelOptsFromBody(body);
        const elements = makeSteelConnections(runtime.project.design, opts);
        if (elements.length) ensureSteelLayer(runtime.project.design, opts.layer || STEEL_CONN_DEFAULTS.layer);
        const added = addElements(runtime.project.design, elements);
        runtime.rebuildSchedule();
        const report = verifyDesign(runtime.project.design);
        const summary = steelConnSummary(runtime.project.design, opts);
        return sendJson(res, 200, { ok: report.ok, added: added.length, summary, report });
      }

      if (req.method === "POST" && path === "/api/feature-tree/toggle") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const updated = toggleFeatureGroup(runtime.project.design, body.layer, body.visible);
        if (!updated) return sendJson(res, 400, { ok: false, error: `Unknown layer: ${body.layer}`, errors: [`Unknown layer: ${body.layer}`] });
        const report = verifyDesign(runtime.project.design);
        if (!report.ok) return sendJson(res, 400, { ok: false, error: "verifyDesign failed after layer toggle", errors: report.errors || [], report });
        return sendJson(res, 200, { ok: true, layers: runtime.project.design.layers });
      }

      if (req.method === "GET" && path === "/api/earned-value") {
        const schedule = runtime.ensureSchedule();
        const dayParam = url.searchParams.get("day");
        const day = dayParam !== null && dayParam !== "" ? Number(dayParam) : (runtime.project.day ?? schedule.durationDays);
        const ev = buildEarnedValue(schedule, { day, baseline: runtime.project.baseline || null });
        return sendJson(res, 200, { ok: true, ...ev });
      }

      if (req.method === "POST" && path === "/api/baseline") {
        const baseline = runtime.captureBaseline();
        return sendJson(res, 200, { ok: true, baseline });
      }

      if (req.method === "POST" && path === "/api/baseline/reset") {
        runtime.project.baseline = null;
        runtime.emit({ type: "baseline:reset" });
        return sendJson(res, 200, { ok: true, baseline: null });
      }

      if (req.method === "GET" && path === "/api/sheets/review") {
        const review = normalizeReview(runtime.project.sheetReview);
        return sendJson(res, 200, { ok: true, review, summary: reviewSummary(review) });
      }

      if (req.method === "POST" && path === "/api/sheets/review") {
        const body = JSON.parse((await readBody(req)) || "{}");
        try {
          const prev = normalizeReview(runtime.project.sheetReview)[body.id];
          const review = setSheetReview(runtime.project.sheetReview, body.id, { status: body.status, note: body.note });
          runtime.project.sheetReview = review;
          const next = review[body.id];
          if (next && (!prev || next.status !== prev.status)) {
            runtime.appendReviewAudit({ kind: "sheet-status", target: body.id, note: next.status });
          }
          if (next && (!prev || next.note !== prev.note)) {
            runtime.appendReviewAudit({ kind: "sheet-note", target: body.id, note: next.note });
          }
          runtime.emit({ type: "sheet:review", id: body.id, status: body.status });
          return sendJson(res, 200, { ok: true, review, summary: reviewSummary(review), audit: auditSummary(runtime.reviewAuditEvents()) });
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: String(e.message || e) });
        }
      }

      if (req.method === "GET" && path === "/api/review/audit") {
        const events = runtime.reviewAuditEvents();
        const summary = auditSummary(events);
        const validation = validateReviewAudit(events);
        return sendJson(res, 200, { ok: summary.ok && validation.ok, summary, events, validation });
      }

      if (req.method === "DELETE" && path === "/api/review/audit") {
        const clearedRes = runtime.clearReviewAudit();
        return sendJson(res, 200, { ok: true, cleared: clearedRes.cleared, summary: auditSummary(clearedRes.events) });
      }

      if (req.method === "GET" && path === "/api/export/review-audit.csv") {
        const csv = auditToCSV(runtime.reviewAuditEvents());
        res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-review-audit.csv"', "cache-control": "no-store" });
        return res.end(csv);
      }

      if (req.method === "POST" && path === "/api/sheets/review/reset") {
        runtime.project.sheetReview = {};
        runtime.emit({ type: "sheet:review:reset" });
        const review = normalizeReview(runtime.project.sheetReview);
        return sendJson(res, 200, { ok: true, review, summary: reviewSummary(review) });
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

      if (req.method === "GET" && path === "/api/element/refs") {
        const id = url.searchParams.get("id") || "";
        const el = runtime.project.design.elements.find((e) => e.id === id);
        if (!el) return sendJson(res, 404, { ok: false, error: `Element not found: ${id}` });
        const refs = elementRefs(el);
        return sendJson(res, 200, { ok: true, elementId: el.id, drawings: refs.drawings, costPlan: refs.costPlan });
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

      if (req.method === "GET" && path.startsWith("/api/export/")) {
        const kind = path.slice("/api/export/".length);
        if (kind === "materials.mtl") {
          const mtl = materialsMTL();
          res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "content-disposition": 'attachment; filename="selm-materials.mtl"' });
          return res.end(mtl.text);
        }
        if (kind === "blender.py") {
          const flag = (name) => ["1", "true"].includes(String(url.searchParams.get(name) || "").toLowerCase());
          const script = blenderScript(runtime.project.design, { exportGlb: flag("exportGlb"), saveBlend: flag("saveBlend") });
          if (!script.ok) return sendJson(res, 400, { ok: false, error: script.error, errors: [script.error] });
          res.writeHead(200, { "content-type": "text/x-python", "content-disposition": 'attachment; filename="selm-blender.py"' });
          return res.end(script.text);
        }
        if (kind === "bricks.obj") {
          const design = runtime.project.design;
          if (!design.elements.some((e) => e.type === "wall")) {
            return sendJson(res, 400, { ok: false, error: "No walls in design", errors: ["No walls in design"] });
          }
          const raw = url.searchParams.get("limit");
          let limit = BRICK_EXPORT_LIMIT;
          if (raw !== null) {
            const n = Number(raw);
            if (Number.isFinite(n) && n > 0) limit = Math.min(BRICK_EXPORT_LIMIT, Math.floor(n));
          }
          const obj = bricksToOBJ(design, { limit });
          res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "content-disposition": 'attachment; filename="selm-bricks.obj"' });
          return res.end(obj.text);
        }
        if (kind === "viz.html") {
          const viz = buildDataViz(runtime.ensureSchedule());
          if (!viz.ok) return sendJson(res, 400, { ok: false, error: viz.error, errors: [viz.error] });
          const html = vizToHTML(viz);
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-data-viz.html"' });
          return res.end(html);
        }
        if (kind === "viz.svg") {
          const viz = buildDataViz(runtime.ensureSchedule());
          if (!viz.ok) return sendJson(res, 400, { ok: false, error: viz.error, errors: [viz.error] });
          const raw = url.searchParams.get("frame");
          let frame = 0;
          if (raw !== null) {
            if (!/^\d+$/.test(String(raw).trim()) || Number(raw) >= viz.timeline.frames) {
              return sendJson(res, 400, { ok: false, error: "frame must be an integer 0..359", errors: ["frame must be an integer 0..359"] });
            }
            frame = Number(raw);
          }
          const svg = vizToSVG(viz, { frame });
          res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "content-disposition": `attachment; filename="selm-data-viz-frame-${frame}.svg"` });
          return res.end(svg);
        }
        if (kind === "dwg") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const dwg = dwgFromDesign(design);
          if (!dwg.ok) return sendJson(res, 400, { ok: false, error: dwg.error, errors: [dwg.error] });
          res.writeHead(200, { "content-type": DWG_DEFAULTS.MIME, "content-disposition": `attachment; filename="${DWG_DEFAULTS.FILENAME}"` });
          return res.end(Buffer.from(dwg.bytes));
        }
        if (kind === "skp") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const skp = skpFromDesign(design);
          if (!skp.ok) return sendJson(res, 400, { ok: false, error: skp.error, errors: [skp.error] });
          res.writeHead(200, { "content-type": SKP_DEFAULTS.MIME, "content-disposition": `attachment; filename="${SKP_DEFAULTS.FILENAME}"` });
          return res.end(Buffer.from(skp.bytes));
        }
        if (kind === "step") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const step = stepFromDesign(design);
          if (!step.ok) return sendJson(res, 400, { ok: false, error: step.error, errors: [step.error] });
          res.writeHead(200, { "content-type": STEP_DEFAULTS.MIME, "content-disposition": `attachment; filename="${STEP_DEFAULTS.FILENAME}"` });
          return res.end(step.text);
        }
        if (kind === "3mf") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const tf3 = tf3FromDesign(design);
          if (!tf3.ok) return sendJson(res, 400, { ok: false, error: tf3.error, errors: [tf3.error] });
          res.writeHead(200, { "content-type": TF3_DEFAULTS.MIME, "content-disposition": `attachment; filename="${TF3_DEFAULTS.FILENAME}"` });
          return res.end(Buffer.from(tf3.bytes));
        }
        if (kind === "pdf") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const opts = {};
          if (url.searchParams.has("sheet")) opts.sheet = url.searchParams.get("sheet");
          if (url.searchParams.has("pages")) opts.pages = url.searchParams.get("pages");
          const pdf = designToPDF(design, opts);
          if (!pdf.ok) return sendJson(res, 400, { ok: false, error: pdf.error, errors: [pdf.error] });
          res.writeHead(200, { "content-type": PDF_DEFAULTS.MIME, "content-disposition": `attachment; filename="${PDF_DEFAULTS.FILENAME}"` });
          return res.end(Buffer.from(pdf.bytes));
        }
        if (kind === "bim.ifc") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const psets = !["0", "false"].includes(String(url.searchParams.get("psets") || "").toLowerCase());
          const ifc = bimToIFC(design, { psets });
          if (!ifc.ok) return sendJson(res, 400, { ok: false, error: ifc.error, errors: [ifc.error] });
          res.writeHead(200, { "content-type": "application/x-step", "content-disposition": 'attachment; filename="selm-bim.ifc"' });
          return res.end(ifc.text);
        }
        if (kind === "model/summary") {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          return sendJson(res, 200, { ok: true, ...exportSummary(design) });
        }
        if (kind === "model" || kind.startsWith("model.")) {
          const design = runtime.project.design;
          if (!design.elements.length) return sendJson(res, 400, { ok: false, error: "No elements in design", errors: ["No elements in design"] });
          const format = kind === "model" ? String(url.searchParams.get("format") || "").toLowerCase() : kind.slice("model.".length);
          if (!MODEL_FORMATS.includes(format) && format !== "mtl") {
            const err = `Unknown format: ${format || "(none)"}`;
            return sendJson(res, 400, { ok: false, error: err, errors: [err], formats: MODEL_FORMATS });
          }
          const meshes = modelMeshes(design);
          const attachment = (res2, body, ext, type, filename = `selm-model.${ext}`) => {
            res2.writeHead(200, { "content-type": type, "content-disposition": `attachment; filename="${filename}"` });
            return res2.end(body);
          };
          if (format === "glb") {
            const scaleRaw = url.searchParams.get("scale");
            const scale = scaleRaw !== null && Number.isFinite(Number(scaleRaw)) && Number(scaleRaw) > 0 ? Number(scaleRaw) : 0.001;
            const glb = meshToGLB(meshes, { scale });
            return attachment(res, Buffer.from(glb.bytes), "glb", MODEL_CONTENT_TYPES.glb);
          }
          if (format === "obj") {
            const obj = meshToOBJ(meshes);
            return attachment(res, obj.obj, "obj", MODEL_CONTENT_TYPES.obj);
          }
          if (format === "mtl") {
            const obj = meshToOBJ(meshes);
            return attachment(res, obj.mtl, "mtl", MODEL_CONTENT_TYPES.mtl);
          }
          if (format === "stl") {
            const binary = url.searchParams.get("binary") === "1" || url.searchParams.get("binary") === "true";
            const stl = meshToSTL(meshes, { binary });
            return attachment(res, binary ? Buffer.from(stl.bytes) : stl.text, "stl", MODEL_CONTENT_TYPES.stl);
          }
          if (format === "ifc") {
            const psets = ["1", "true"].includes(String(url.searchParams.get("psets") || "").toLowerCase());
            const ifc = meshToIFC(meshes, { psets });
            return attachment(res, ifc.text, "ifc", MODEL_CONTENT_TYPES.ifc, psets ? "selm-model-pset.ifc" : "selm-model.ifc");
          }
          if (format === "step") {
            const step = meshToSTEP(meshes);
            return attachment(res, step.text, "step", MODEL_CONTENT_TYPES.step);
          }
          if (format === "3mf") {
            const tf3 = meshTo3MF(meshes);
            return attachment(res, Buffer.from(tf3.bytes), "3mf", MODEL_CONTENT_TYPES["3mf"]);
          }
          if (format === "pdf") {
            const opts = {};
            if (url.searchParams.has("sheet")) opts.sheet = url.searchParams.get("sheet");
            if (url.searchParams.has("pages")) opts.pages = url.searchParams.get("pages");
            const pdf = designToPDF(design, opts);
            if (!pdf.ok) return sendJson(res, 400, { ok: false, error: pdf.error, errors: [pdf.error] });
            return attachment(res, Buffer.from(pdf.bytes), "pdf", MODEL_CONTENT_TYPES.pdf);
          }
        }
        if (kind === "walkthrough.html") {
          const walk = buildWalkthrough(runtime.project.design);
          if (!walk.ok) return sendJson(res, 400, { ok: false, error: walk.error, errors: [walk.error] });
          const html = walkthroughToHTML(walk);
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-walkthrough.html"' });
          return res.end(html);
        }
        if (kind === "critic.csv") {
          const result = critiqueDesign(runtime.project.design);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-critic.csv"' });
          return res.end(criticToCSV(result));
        }
        if (kind === "critic.html") {
          const result = critiqueDesign(runtime.project.design);
          if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
          const html = criticToHTML(result, { design: runtime.project.design });
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-critic.html"' });
          return res.end(html);
        }
        if (kind === "landing.html") {
          const landing = landingForRuntime(runtime, {});
          if (!landing.ok) return sendJson(res, 400, { ok: false, errors: landing.errors });
          const html = landingToHTML(landing);
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-landing.html"' });
          return res.end(html);
        }
        if (kind === "briefing.html") {
          const briefing = briefingForRuntime(runtime, {});
          if (!briefing.ok) return sendJson(res, 400, { ok: false, errors: briefing.errors });
          const html = briefingToHTML(briefing);
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-briefing.html"' });
          return res.end(html);
        }
        if (kind === "briefing.srt") {
          const briefing = briefingForRuntime(runtime, {});
          if (!briefing.ok) return sendJson(res, 400, { ok: false, errors: briefing.errors });
          const srt = briefingToSRT(briefing);
          res.writeHead(200, { "content-type": "text/plain; charset=utf-8", "content-disposition": 'attachment; filename="selm-briefing.srt"' });
          return res.end(srt);
        }
        if (kind === "bid.html") {
          const proposal = bidForRuntime(runtime, {});
          const html = bidToHTML(proposal, { title: `${proposal.headline.projectName} — Bid Proposal` });
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-disposition": 'attachment; filename="selm-bid-proposal.html"' });
          return res.end(html);
        }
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
          const dxf = designToDXF(runtime.project.design);
          res.writeHead(200, { "content-type": "application/dxf; charset=utf-8", "content-disposition": 'attachment; filename="selm-design.dxf"' });
          return res.end(dxf);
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
          const csv = scheduleToCSV(runtime.ensureSchedule());
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-schedule.csv"' });
          return res.end(csv);
        }
        if (kind === "takeoff.json") {
          const schedule = runtime.ensureSchedule();
          const payload = { takeoff: buildTakeoff(runtime.project.design, schedule), bom: buildBOM(runtime.project.design, schedule) };
          res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="selm-takeoff.json"' });
          return res.end(JSON.stringify(payload, null, 2));
        }
        if (kind === "takeoff.csv") {
          const schedule = runtime.ensureSchedule();
          const csv = takeoffToCSV(buildTakeoff(runtime.project.design, schedule));
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-takeoff.csv"' });
          return res.end(csv);
        }
        if (kind === "bom.csv") {
          const schedule = runtime.ensureSchedule();
          const csv = bomToCSV(buildBOM(runtime.project.design, schedule));
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-bom.csv"' });
          return res.end(csv);
        }
        if (kind === "cashflow.csv") {
          const csv = cashflowToCSV(buildCashFlow(runtime.ensureSchedule()));
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-cashflow.csv"' });
          return res.end(csv);
        }
        if (kind === "nrm1.csv") {
          const plan = buildNRM1CostPlan(runtime.ensureSchedule(), {
            onCosts: runtime.project.onCosts || DEFAULT_ON_COSTS,
            areaM2: designSummary(runtime.project.design).floorAreaM2,
          });
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-nrm1.csv"' });
          return res.end(nrm1ToCSV(plan));
        }
        if (kind === "earned-value.csv") {
          const csv = earnedValueToCSV(runtime.ensureSchedule(), { baseline: runtime.project.baseline || null });
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-earned-value.csv"' });
          return res.end(csv);
        }
        if (kind === "temp-works.csv") {
          const schedule = runtime.ensureSchedule();
          const costById = new Map(schedule.elements.map((e) => [e.id, e.cost]));
          const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
          const rows = [];
          for (const el of runtime.project.design.elements) {
            if (el.type !== "temp") continue;
            const vol = Math.round(elementVolumeM3(el) * 10000) / 10000;
            const cost = costById.get(el.id) ?? elementCost(el, runtime.project.rates);
            rows.push([el.params?.kind || "temp", el.name || "", el.layer || "", vol, cost]);
          }
          const csv = ["kind,name,layer,volume_m3,cost_idr", ...rows.map((r) => r.map(q).join(","))].join("\n");
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-temp-works.csv"' });
          return res.end(csv);
        }
        if (kind === "flood.csv") {
          const result = floodAnalysis(runtime.project.design, {});
          if (!result.ok) return sendJson(res, 400, { ok: false, errors: result.errors });
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-flood.csv"' });
          return res.end(floodToCSV(result));
        }
        if (kind === "stress.csv") {
          const report = stressReport(runtime.project.design, { loadN: 5000 });
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-stress.csv"' });
          return res.end(stressToCSV(report.results));
        }
        if (kind === "sheets-review.csv") {
          const csv = sheetReviewToCSV(runtime.project.sheetReview);
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="selm-sheets-review.csv"' });
          return res.end(csv);
        }
        if (kind === "sheets.html") {
          const res2 = generateSheets(runtime.project.design, runtime.ensureSchedule());
          res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
          return res.end(res2.html);
        }
        if (kind.startsWith("sheet-") && kind.endsWith(".svg")) {
          const id = kind.slice("sheet-".length, -".svg".length);
          const res2 = generateSheets(runtime.project.design, runtime.ensureSchedule());
          const sheet = res2.sheets.find((s) => s.id.toLowerCase() === id.toLowerCase());
          if (!sheet) return sendJson(res, 404, { ok: false, error: "Unknown sheet" });
          res.writeHead(200, { "content-type": "image/svg+xml; charset=utf-8", "cache-control": "no-store" });
          return res.end(sheet.svg);
        }
        if (kind === "animation.html") {
          const art = runtime.project.artifacts.animation;
          if (!art?.path || !existsSync(art.path)) return sendJson(res, 404, { ok: false, error: "Generate animation first" });
          const html = await readFile(art.path, "utf8");
          res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
          return res.end(html);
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

      if (req.method === "GET" && path === "/api/flood/summary") {
        const parseNum = (key) => {
          if (!url.searchParams.has(key)) return undefined;
          const raw = url.searchParams.get(key);
          return raw === "" || raw === null ? undefined : Number(raw);
        };
        const opts = {};
        for (const key of ["rainfallMmPerHour", "durationMin", "infiltrationMmPerHour", "drainCapacityLps"]) {
          const v = parseNum(key);
          if (v !== undefined) opts[key] = v;
        }
        const ev = url.searchParams.get("event");
        if (ev) opts.event = ev;
        return sendJson(res, 200, floodSummary(runtime.project.design, opts));
      }

      if (req.method === "GET" && path === "/api/flood") {
        const parseNum = (key) => {
          if (!url.searchParams.has(key)) return undefined;
          const raw = url.searchParams.get(key);
          return raw === "" || raw === null ? undefined : Number(raw);
        };
        const opts = {};
        for (const key of ["rainfallMmPerHour", "durationMin", "infiltrationMmPerHour", "drainCapacityLps"]) {
          const v = parseNum(key);
          if (v !== undefined) opts[key] = v;
        }
        const ev = url.searchParams.get("event");
        if (ev) opts.event = ev;
        const result = floodAnalysis(runtime.project.design, opts);
        return sendJson(res, result.ok ? 200 : 400, result);
      }

      if (req.method === "GET" && path === "/api/stress") {
        const id = url.searchParams.get("id") || "";
        const el = runtime.project.design.elements.find((e) => e.id === id);
        if (!el) return sendJson(res, 404, { ok: false, error: `Element not found: ${id}` });
        const parseOpt = (key, fallback) => {
          if (!url.searchParams.has(key)) return fallback;
          const raw = url.searchParams.get(key);
          return raw === "" || raw === null ? fallback : Number(raw);
        };
        const result = analyzeElement(el, {
          loadN: parseOpt("loadN", 5000),
          loadType: url.searchParams.get("loadType") || "point",
          kFactor: parseOpt("kFactor", 1),
          sfMin: parseOpt("sfMin", 1.5),
          bfMin: parseOpt("bfMin", 2),
        });
        return sendJson(res, 200, { ...result, element: { id: el.id, name: el.name, type: el.type } });
      }

      if (req.method === "POST" && path === "/api/stress") {
        let body;
        try {
          body = JSON.parse((await readBody(req)) || "{}");
        } catch {
          return sendJson(res, 400, { ok: false, error: "Invalid JSON body" });
        }
        const el = runtime.project.design.elements.find((e) => e.id === body.id);
        if (!el) return sendJson(res, 404, { ok: false, error: `Element not found: ${body.id ?? ""}` });
        const parseOpt = (key, fallback) => (body[key] === undefined || body[key] === null || body[key] === "" ? fallback : Number(body[key]));
        const result = analyzeElement(el, {
          loadN: parseOpt("loadN", 5000),
          loadType: body.loadType || "point",
          kFactor: parseOpt("kFactor", 1),
          sfMin: parseOpt("sfMin", 1.5),
          bfMin: parseOpt("bfMin", 2),
        });
        return sendJson(res, 200, { ...result, element: { id: el.id, name: el.name, type: el.type } });
      }

      if (req.method === "POST" && path === "/api/share") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const snapshot = buildShareSnapshot(runtime, { title: body.title || "" });
        const id = shareIdFor(snapshot);
        const dir = join(runtime.dataDir || "data", "shares");
        await mkdir(dir, { recursive: true });
        await writeFile(join(dir, `${id}.json`), JSON.stringify(snapshot, null, 2), "utf8");
        const reqHost = req.headers.host || `${host}:${port}`;
        return sendJson(res, 200, {
          ok: true, id, url: `/s/${id}`, absoluteUrl: `http://${reqHost}/s/${id}`,
          summary: { ...shareSummary(snapshot), id },
        });
      }

      if (req.method === "GET" && path === "/api/shares") {
        const dir = join(runtime.dataDir || "data", "shares");
        const shares = [];
        if (existsSync(dir)) {
          let files = [];
          try { files = await readdir(dir); } catch { files = []; }
          for (const f of files) {
            if (!f.endsWith(".json")) continue;
            const fid = f.slice(0, -".json".length);
            if (!SHARE_ID_RE.test(fid)) continue;
            try {
              const snap = JSON.parse(await readFile(join(dir, f), "utf8"));
              shares.push({ ...shareSummary(snap), id: fid });
            } catch { /* ignore invalid share files */ }
          }
        }
        shares.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
        return sendJson(res, 200, { ok: true, shares });
      }

      const shareMatch = path.match(/^\/api\/share\/([^/]+)(?:\/(design\.json|schedule\.csv))?$/);
      if (shareMatch) {
        const id = shareMatch[1];
        const sub = shareMatch[2] || "";
        if (!SHARE_ID_RE.test(id)) return sendJson(res, 404, { ok: false, error: "Share not found" });
        const file = join(runtime.dataDir || "data", "shares", `${id}.json`);
        if (!existsSync(file)) return sendJson(res, 404, { ok: false, error: "Share not found" });
        let snapshot = null;
        try { snapshot = JSON.parse(await readFile(file, "utf8")); } catch { snapshot = null; }
        if (!snapshot) return sendJson(res, 404, { ok: false, error: "Share not found" });
        if (req.method === "DELETE" && !sub) {
          await unlink(file);
          return sendJson(res, 200, { ok: true });
        }
        if (req.method === "GET" && !sub) return sendJson(res, 200, { ...snapshot, id });
        if (req.method === "GET" && sub === "design.json") {
          res.writeHead(200, { "content-type": "application/json; charset=utf-8", "content-disposition": `attachment; filename="selm-share-${id}-design.json"` });
          return res.end(JSON.stringify(snapshot.design, null, 2));
        }
        if (req.method === "GET" && sub === "schedule.csv") {
          res.writeHead(200, { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="selm-share-${id}-schedule.csv"` });
          return res.end(scheduleToCSV(snapshot.schedule));
        }
        return sendJson(res, 404, { ok: false, error: "Share not found" });
      }

      if (req.method === "GET" && path.startsWith("/s/")) {
        const id = path.slice("/s/".length);
        if (!SHARE_ID_RE.test(id)) return sendJson(res, 404, { ok: false, error: "Share not found" });
        const file = join(runtime.dataDir || "data", "shares", `${id}.json`);
        if (!existsSync(file)) return sendJson(res, 404, { ok: false, error: "Share not found" });
        let snapshot = null;
        try { snapshot = JSON.parse(await readFile(file, "utf8")); } catch { snapshot = null; }
        if (!snapshot) return sendJson(res, 404, { ok: false, error: "Share not found" });
        const html = renderShareHTML(snapshot);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(html);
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

      if (req.method === "POST" && path === "/api/dwg/import") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = designFromDwg(Buffer.from(String(body.bytesBase64 || ""), "base64"));
        if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
        return sendJson(res, 200, { ok: true, summary: result.summary });
      }

      if (req.method === "POST" && path === "/api/skp/import") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = designFromSkp(Buffer.from(String(body.bytesBase64 || ""), "base64"));
        if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
        return sendJson(res, 200, { ok: true, summary: result.summary });
      }

      if (req.method === "POST" && path === "/api/bim/import") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const result = ifcToDesign(body.text);
        if (!result.ok) return sendJson(res, 400, { ok: false, error: result.error, errors: [result.error] });
        return sendJson(res, 200, { ok: true, summary: result.summary, hash: result.hash });
      }

      if (req.method === "GET" && path === "/api/blender/status") {
        return sendJson(res, 200, await blenderStatus());
      }

      if (req.method === "POST" && path === "/api/bridge/blender") {
        const body = JSON.parse((await readBody(req)) || "{}");
        const action = body.action || "script";
        if (action === "script") {
          const script = blenderScript(runtime.project.design, { exportGlb: body.exportGlb === true, saveBlend: body.saveBlend === true });
          return sendJson(res, script.ok ? 200 : 400, script);
        }
        if (action === "run") {
          const result = await blenderRun(runtime.project.design, { exportGlb: body.exportGlb === true, saveBlend: body.saveBlend === true, timeoutMs: body.timeoutMs });
          return sendJson(res, 200, result);
        }
        return sendJson(res, 400, { ok: false, error: `Unknown action: ${action}`, errors: [`Unknown action: ${action}`] });
      }

      if (req.method === "GET" && (path === "/" || path === "/index.html")) {
        const html = await readFile(join(PUBLIC_DIR, "index.html"), "utf8");
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(html);
      }

      if (req.method === "GET" && path.startsWith("/core/") && path.endsWith(".js")) {
        const name = path.slice("/core/".length);
        if (/^[a-z0-9-]+\.js$/.test(name)) {
          const file = join(__dirname, "..", "core", name);
          if (existsSync(file)) {
            const data = await readFile(file);
            res.writeHead(200, { "content-type": "text/javascript; charset=utf-8", "cache-control": "no-store" });
            return res.end(data);
          }
        }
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
