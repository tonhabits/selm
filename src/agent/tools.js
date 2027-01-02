import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  compileDSL, designToDSL,
} from "../core/dsl.js";
import {
  createDesign, addElement, addElements, designSummary, designToSolids, clearDesign, serializeDesign,
} from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { cleanupDesign, makeFacesFromDesign, selectElements } from "../core/cleanup.js";
import { applyMaterial, listMaterials } from "../core/materials.js";
import {
  defaultHouseRooms, makeHouseLayout, makeRoof, makeRoad, makeAsset, makeColumn, makeBeam, makeStair, makeFloor, makeLabel, makeWall,
} from "../core/geometry.js";
import { buildSchedule, scheduleAt, updateRates, formatIDR } from "../core/schedule.js";
import { SCHEDULE_LINK_DEFAULTS, SCHEDULE_LINK_HONESTY_NOTES, scheduleLinkSummary, scheduleLinkToCSV, validateScheduleLinks } from "../core/schedule-link.js";
import { buildParametricDesign } from "../core/parametric.js";
import { buildTakeoff, buildBOM, takeoffToCSV, bomToCSV } from "../core/takeoff.js";
import { buildCashFlow, buildGantt, cashflowToCSV } from "../core/cashflow.js";
import { generateSheets } from "../core/sheets.js";
import { analyzeDesignSunlight } from "../core/sunlight.js";
import { CLIMATE_DEFAULTS, CLIMATE_HONESTY_NOTES, climateSampleOf, climateSummary, sunPosition } from "../core/climate.js";
import { renderPlanSVG, renderAxonSVG, renderConcept, animationHTML } from "../core/render.js";
import { designToDXF, parseDXF, designFromDXF } from "../core/dxf.js";
import { solidsBounds } from "../core/solids.js";
import { greatRhombicosidodecahedron, verifyArchimedeanSolid } from "../core/polyhedron.js";
import { ductRun, pipeRun, conduitRun, autoMepLayout, ensureMepLayers } from "../core/mep.js";
import { scaffoldRun, crane, siteCabin, hoardingRun, autoTempLayout, ensureTempLayers } from "../core/temporary-works.js";
import { analyzeElement, stressReport } from "../core/stress.js";
import { floodAnalysis, RAINFALL_EVENTS } from "../core/flood.js";
import { parseImport, applyImport, scheduleTemplateCSV } from "../core/schedule-import.js";
import { bidForRuntime, bidToHTML, bidToJSON } from "../core/bid.js";
import { briefingForRuntime, gatePassForRuntime } from "../core/driver-briefing.js";
import { landingForRuntime, applyUpgradeForRuntime } from "../core/landing.js";
import { critiqueDesign, criticRounds, CRITIC_THRESHOLDS } from "../core/render-critic.js";
import { buildWalkthrough, castRay, castRays, walkthroughToHTML, WALK_DEFAULTS } from "../core/walkthrough.js";
import { modelMeshes, meshToGLB, meshToOBJ, meshToSTL, meshToIFC, exportSummary, MODEL_FORMATS } from "../core/model-export.js";
import { buildDataViz, vizFrame, vizToSVG, vizToHTML, VIZ_DEFAULTS } from "../core/data-viz.js";
import { buildBricks, bricksSummary, bricksToCSV, bricksToOBJ, BRICK_EXPORT_LIMIT, BRICK_SPEC } from "../core/bricks.js";
import { PBR_MATERIALS, TEXTURE_PATTERNS, ENV_PRESETS, textureTile, envMap, pbrSummary, materialsMTL } from "../core/texture-pbr.js";
import { sketchupStatus, sketchupExec } from "../bridges/sketchup-client.js";
import { autocadStatus, autocadCom, autocadExportDXF, accoreConsoleRun } from "../bridges/autocad.js";
import { blenderStatus, blenderScript, blenderRun } from "../bridges/blender.js";
import { exampleNodeGraph, evalNodeGraph } from "../core/nodegraph.js";
import { bimSummary, bimToIFC, ifcToDesign } from "../core/bim-native.js";
import { dwgFromDesign, designFromDwg, DWG_DEFAULTS } from "../core/dwg-native.js";
import { skpFromDesign, designFromSkp, SKP_DEFAULTS } from "../core/skp-import.js";
import { stepFromDesign, tf3FromDesign, meshToSTEP, meshTo3MF, STEP_DEFAULTS, TF3_DEFAULTS } from "../core/step-3mf.js";
import { STEP_IMPORT_DEFAULTS, STEP_IMPORT_HONESTY_NOTES, importStep, stepImportSummary, stepImportToCSV, validateStepImport } from "../core/step-import.js";
import { NURBS_DEFAULTS, NURBS_HONESTY_NOTES, evaluateNurbs, nurbsToCSV, validateNurbsArtifact, nurbsArtifactSummary } from "../core/nurbs-lite.js";
import { PLAN_RECOGNITION_DEFAULTS, PLAN_RECOGNITION_HONESTY_NOTES, recognizePlan, recognitionSummary, recognitionToCSV, validateRecognitionArtifact } from "../core/plan-recognition.js";
import { KERNEL_DEFAULTS, KERNEL_HONESTY_NOTES, validateLooseMesh, repairLooseMesh } from "../core/geometry-kernel.js";
import { LOOSE_GEOMETRY_DEFAULTS, LOOSE_GEOMETRY_HONESTY_NOTES, designLooseGeometry, designBounds as looseDesignBounds, looseGeometryToCSV } from "../core/loose-geometry.js";
import { PARAMETRIC_DEFAULTS, PARAMETRIC_HONESTY_NOTES, exampleDefinition, solveDefinition, bakeDefinition } from "../core/parametric-definition.js";
import { GEOMETRY_BOOLEAN_DEFAULTS, GEOMETRY_BOOLEAN_HONESTY_NOTES, meshBoolean, offsetPolygon, offsetMesh } from "../core/geometry-boolean.js";
import { designToPDF, PDF_DEFAULTS } from "../core/pdf-js.js";
import { buildFeatureTree, featureTreeSummary, featureTreeToCSV, toggleFeatureGroup } from "../core/feature-tree.js";
import { STEEL_CONN_DEFAULTS, steelConnections, steelConnSummary, steelConnToCSV, makeSteelConnections, validateSteelConnections } from "../core/steel-connections.js";
import { CLASH_DEFAULTS, findClashes, clashSummary, clashToCSV, validateClash } from "../core/clash.js";
import { BCF_DEFAULTS, BCF_HONESTY_NOTES, bcfFromDesign, bcfSummary, validateBcf } from "../core/bcf.js";
import { BCF_IMPORT_DEFAULTS, BCF_IMPORT_HONESTY_NOTES, importBcf, bcfImportSummary, bcfImportToCSV, validateBcfImport } from "../core/bcf-import.js";
import { REVIEW_AUDIT_DEFAULTS, REVIEW_AUDIT_HONESTY_NOTES, auditSummary, auditToCSV, validateReviewAudit } from "../core/review-audit.js";
import { VIEWPOINT_DEFAULTS, VIEWPOINT_HONESTY_NOTES, viewpointFromDesign, viewpointsSummary, validateViewpoints, measureDistance, measureAngle, measuresSummary, validateMeasures } from "../core/viewpoint-measure.js";
import { RULE_DEFAULTS, RULE_HONESTY_NOTES, ruleChecks, rulesSummary, ruleCheckToCSV, validateRuleCheck } from "../core/rule-check.js";
import { IDS_DEFAULTS, IDS_HONESTY_NOTES, IDS_RULES, idsCheck, idsSummary, idsToCSV, validateIds } from "../core/ids-lite.js";
import { DIFF_DEFAULTS, diffDesigns, designDiffSummary, diffDesignsCSV, validateDesignDiff } from "../core/diff-designs.js";
import { TRUSS_DEFAULTS, TRUSS_HONESTY_NOTES, roofFramingSummary, roofFramingToCSV, validateRoofFraming, makeRoofFraming } from "../core/roof-framing.js";
import { ensureNanoModel } from "../nano/store.js";
import { generateDSL } from "../nano/generate.js";
import { runAgent } from "./orchestrator.js";

const num = (v, d) => (v === undefined || v === null || v === "" ? d : Number(v));

function compactKernelArtifact(last, res, extra = {}) {
  const out = { last, ok: Boolean(res.ok) };
  const hash = res.hash || res.summary?.hash;
  if (hash) out.hash = hash;
  if (res.code) out.code = res.code;
  if (res.error) out.error = String(res.error);
  if (Array.isArray(res.issues) && res.issues.length) out.issues = res.issues.slice();
  if (res.op) out.op = res.op;
  if (res.delta !== undefined) out.delta = res.delta;
  if (res.cells !== undefined) out.cells = res.cells;
  if (res.empty !== undefined) out.empty = res.empty;
  if (res.healed !== undefined) out.healed = res.healed;
  if (res.report) out.report = res.report;
  if (res.summary) out.summary = res.summary;
  return { ...out, ...extra };
}


function steelOpts(args = {}) {
  const opts = {};
  for (const key of ["plateW", "plateH", "plateT", "boltD", "boltLen", "boltRows", "boltCols", "jointTolMm", "steelDensityKgM3"]) {
    if (args[key] !== undefined && args[key] !== null && args[key] !== "") opts[key] = num(args[key], STEEL_CONN_DEFAULTS[key]);
  }
  if (args.layer) opts.layer = String(args.layer);
  return opts;
}

function clashOpts(args = {}) {
  const opts = {};
  for (const key of ["tolMm", "minOverlapMm3", "maxPairs"]) {
    if (args[key] !== undefined && args[key] !== null && args[key] !== "") opts[key] = num(args[key], CLASH_DEFAULTS[key]);
  }
  if (Array.isArray(args.ignoreTypes)) opts.ignoreTypes = args.ignoreTypes;
  if (Array.isArray(args.ignoreLayers)) opts.ignoreLayers = args.ignoreLayers;
  if (args.layer) opts.layer = String(args.layer);
  return opts;
}

function trussOpts(args = {}) {
  const opts = {};
  if (args.spacingMm !== undefined && args.spacingMm !== null && args.spacingMm !== "") opts.spacingMm = num(args.spacingMm, TRUSS_DEFAULTS.spacingMm);
  if (args.layer) opts.layer = String(args.layer);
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

async function writeArtifact(runtime, key, content, ext) {
  const slug = (runtime.project.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
  const dir = join(runtime.dataDir, "artifacts", slug);
  await mkdir(dir, { recursive: true });
  const path = join(dir, `${key}.${ext}`);
  await writeFile(path, content, "utf8");
  runtime.setArtifact(key, { path, bytes: Buffer.byteLength(content), ext });
  return path;
}

function designBounds(design) {
  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  if (!Number.isFinite(b.min[0])) return { min: [0, 0, 0], max: [10000, 8000, 2800], w: 10000, d: 8000, h: 2800 };
  return b;
}


function rebuildElementGeometry(design, el) {
  const p = el.params || {};
  let fresh = null;
  switch (el.type) {
    case "wall":
      fresh = makeWall({ start: p.start, end: p.end, thickness: p.thickness, height: p.height, base: p.base ?? 0, openings: p.openings || [], material: el.material, layer: el.layer, name: el.name });
      break;
    case "roof":
      fresh = makeRoof({ type: p.type, x: p.x, y: p.y, w: p.w, d: p.d, pitch: p.pitch, overhang: p.overhang, baseZ: p.baseZ, material: el.material, layer: el.layer, name: el.name });
      break;
    case "column":
      fresh = makeColumn({ x: p.x, y: p.y, w: p.w, d: p.d, height: p.height, z: p.z ?? 0, material: el.material, layer: el.layer, name: el.name });
      break;
    case "beam":
      fresh = makeBeam({ start: p.start, end: p.end, width: p.width, depth: p.depth, z: p.z, material: el.material, layer: el.layer, name: el.name });
      break;
    case "stair":
      fresh = makeStair({ x: p.x, y: p.y, width: p.width, run: p.run, rise: p.rise, steps: p.steps, direction: p.direction, material: el.material, layer: el.layer, name: el.name });
      break;
    case "road":
      fresh = makeRoad({ centerline: p.centerline, width: p.width, thickness: p.thickness, curb: p.curb, curbHeight: p.curbHeight, markings: p.markings, material: el.material, layer: el.layer, name: el.name });
      break;
    case "floor":
      fresh = makeFloor({ polygon: p.polygon, thickness: p.thickness, z: p.z ?? 0, material: el.material, layer: el.layer, name: el.name });
      break;
    case "asset":
      if (p.kind === "polyhedron") {
        const solid = greatRhombicosidodecahedron({ edge: p.edge ?? 1000, center: p.center || [0, 0, 0], rotateZ: p.rotateZ ?? 0 });
        el.solids = [solid];
        el.params = { ...p, kind: "polyhedron", edge: p.edge ?? 1000, rotateZ: p.rotateZ ?? 0, stats: solid.stats };
        return;
      }
      fresh = makeAsset({ type: p.assetType || p.type, x: p.x, y: p.y, z: p.z ?? 0, rot: p.rot ?? 0, scale: p.scale ?? 1, material: el.material, layer: el.layer, name: el.name });
      break;
  }
  if (fresh) {
    el.solids = fresh.solids;
    el.params = fresh.params;
  }
}

export function buildTools(runtime) {
  const tools = [];
  const add = (name, description, inputSchema, handler) => tools.push({ name, description, inputSchema, handler });

  add("selm.design.create", "Compile SELM DSL into deterministic geometry and replace/merge the current design.", {
    type: "object",
    properties: { dsl: { type: "string" }, name: { type: "string" }, mode: { type: "string", enum: ["replace", "merge"] } },
    required: ["dsl"],
  }, async ({ dsl, name, mode = "replace" }) => {
    const res = compileDSL(dsl, { name: name || runtime.project.name });
    if (mode === "merge") addElements(runtime.project.design, res.design.elements);
    else runtime.project.design = res.design;
    const report = verifyDesign(runtime.project.design);
    return { ok: res.errors.length === 0, errors: res.errors, warnings: report.warnings, summary: designSummary(runtime.project.design), report };
  });

  add("selm.design.verify", "Run deterministic verification on the current design (dimensions, openings, overlaps, metrics).", { type: "object", properties: {} }, async () => verifyDesign(runtime.project.design));

  add("selm.design.critic", "Run the critic loop: verify → cleanup/repair → verify again + takeoff flags + confidence.", { type: "object", properties: {} }, async () => {
    const before = verifyDesign(runtime.project.design);
    const cleanup = cleanupDesign(runtime.project.design);
    const after = verifyDesign(runtime.project.design);
    const schedule = runtime.rebuildSchedule();
    const takeoff = buildTakeoff(runtime.project.design, schedule);
    return {
      ok: after.ok,
      before: { ok: before.ok, errors: before.errors.length, warnings: before.warnings.length },
      cleanup: cleanup.report,
      after: { ok: after.ok, errors: after.errors, warnings: after.warnings },
      takeoff: { confidence: takeoff.confidence, flags: takeoff.flags },
      summary: designSummary(runtime.project.design),
    };
  });

  add("selm.design.summary", "Return design summary metrics.", { type: "object", properties: {} }, async () => designSummary(runtime.project.design));

  add("selm.design.reset", "Reset the current project design.", { type: "object", properties: { name: { type: "string" } } }, async ({ name } = {}) => {
    runtime.reset(name || runtime.project.name);
    return { ok: true, summary: designSummary(runtime.project.design) };
  });

  add("selm.house.layout", "Generate a deterministic house layout: rooms, walls with door/window openings, floors, labels, optional columns/beams.", {
    type: "object",
    properties: {
      name: { type: "string" }, w: { type: "number" }, d: { type: "number" },
      bedrooms: { type: "number" }, bathrooms: { type: "number" },
      wallThickness: { type: "number" }, wallHeight: { type: "number" },
      columns: { type: "array" }, beams: { type: "array" },
    },
  }, async (args = {}) => {
    const w = num(args.w, 10000), d = num(args.d, 8000);
    const bedrooms = num(args.bedrooms, 2), bathrooms = num(args.bathrooms, 1);
    const layout = defaultHouseRooms({ w, d, bedrooms, bathrooms });
    const res = makeHouseLayout({
      rooms: layout.rooms, doors: layout.doors, windows: layout.windows,
      wallThickness: num(args.wallThickness, 150), wallHeight: num(args.wallHeight, 2800),
      columns: args.columns || [], beams: args.beams || [],
    });
    addElements(runtime.project.design, res.elements);
    return {
      ok: true, rooms: res.rooms, openings: res.openings, unmatched: res.unmatched,
      bounds: res.bounds, summary: designSummary(runtime.project.design),
    };
  });

  add("selm.roof.add", "Add a parametric roof (gable/hip/flat) to the design.", {
    type: "object",
    properties: { type: { type: "string", enum: ["gable", "hip", "flat"] }, x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, d: { type: "number" }, pitch: { type: "number" }, overhang: { type: "number" }, baseZ: { type: "number" } },
  }, async (args = {}) => {
    const b = designBounds(runtime.project.design);
    const x = num(args.x, b.min[0]), y = num(args.y, b.min[1]);
    const w = num(args.w, b.w || 10000), d = num(args.d, b.d || 8000);
    const el = makeRoof({ type: args.type || "gable", x, y, w, d, pitch: num(args.pitch, 30), overhang: num(args.overhang, 300), baseZ: num(args.baseZ, 2800) });
    addElement(runtime.project.design, el);
    return { ok: true, element: { id: el.id, type: el.type, params: el.params }, summary: designSummary(runtime.project.design) };
  });

  add("selm.road.add", "Add a parametric road with curbs and lane markings (Road Elf).", {
    type: "object",
    properties: { x1: { type: "number" }, y1: { type: "number" }, z1: { type: "number" }, x2: { type: "number" }, y2: { type: "number" }, z2: { type: "number" }, width: { type: "number" }, thickness: { type: "number" }, curb: { type: "number" }, curbHeight: { type: "number" }, markings: { type: "boolean" } },
  }, async (args = {}) => {
    const b = designBounds(runtime.project.design);
    const x1 = num(args.x1, b.min[0]), x2 = num(args.x2, b.max[0] || 10000);
    const y1 = num(args.y1, b.min[1] - 3000), y2 = num(args.y2, b.min[1] - 3000);
    const el = makeRoad({
      centerline: [{ x: x1, y: y1, z: num(args.z1, 0) }, { x: x2, y: y2, z: num(args.z2, 0) }],
      width: num(args.width, 6000), thickness: num(args.thickness, 150),
      curb: num(args.curb, 150), curbHeight: num(args.curbHeight, 150),
      markings: args.markings !== false,
    });
    addElement(runtime.project.design, el);
    return { ok: true, element: { id: el.id, type: el.type, params: el.params }, summary: designSummary(runtime.project.design) };
  });

  add("selm.stair.add", "Add a parametric stair to the design.", {
    type: "object",
    properties: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, run: { type: "number" }, rise: { type: "number" }, steps: { type: "number" }, direction: { type: "string", enum: ["x", "y"] } },
  }, async (args = {}) => {
    const el = makeStair({
      x: num(args.x, 500), y: num(args.y, 500), width: num(args.width, 1000), run: num(args.run, 3000),
      rise: num(args.rise, 2800), steps: num(args.steps, 15), direction: args.direction || "y",
    });
    addElement(runtime.project.design, el);
    return { ok: true, element: { id: el.id, type: el.type, params: el.params }, summary: designSummary(runtime.project.design) };
  });

  add("selm.sunlight.analyze", "Run deterministic solar position + ray-cast sunlight-hours analysis (Sunlight Elf).", {
    type: "object",
    properties: { date: { type: "string" }, lat: { type: "number" }, lon: { type: "number" }, tz: { type: "number" }, step: { type: "number" }, start: { type: "number" }, end: { type: "number" }, interval: { type: "number" } },
  }, async (args = {}) => {
    const result = analyzeDesignSunlight(runtime.project.design, {
      date: args.date || "2026-06-21", lat: num(args.lat, -6.2), lon: num(args.lon, 106.8), tz: num(args.tz, 7),
      step: num(args.step, 1000), startHour: num(args.start, 6), endHour: num(args.end, 18), stepMinutes: num(args.interval, 30),
    });
    const el = addElement(runtime.project.design, {
      type: "sunlight", name: `Sunlight ${result.date}`, layer: "A-ANALYSIS", material: null,
      params: result, solids: [],
    });
    return { ok: true, elementId: el.id, stats: result.stats, noon: result.noon, grid: result.grid, points: result.points };
  });

  add("selm.material.apply", "Apply or register a material (Material Elf).", {
    type: "object",
    properties: { name: { type: "string" }, color: { type: "string" }, target: { type: "string", enum: ["all", "type", "layer", "id"] }, type: { type: "string" }, layer: { type: "string" }, id: { type: "string" } },
    required: ["name"],
  }, async (args = {}) => applyMaterial(runtime.project.design, args));

  add("selm.material.list", "List materials and usage counts.", { type: "object", properties: {} }, async () => ({ materials: listMaterials(runtime.project.design) }));

  add("selm.cleanup.run", "Clean up the design: dedupe, remove invalid elements/openings, purge unused layers/materials (CleanUp Elf).", { type: "object", properties: {} }, async () => {
    const res = cleanupDesign(runtime.project.design);
    return { ok: true, report: res.report, summary: designSummary(runtime.project.design) };
  });

  add("selm.makefaces.run", "Create faces/slabs from closed polylines (MakeFace Elf).", { type: "object", properties: {} }, async () => {
    const res = makeFacesFromDesign(runtime.project.design);
    return { ok: true, created: res.created, summary: designSummary(runtime.project.design) };
  });

  add("selm.select.query", "Query elements by type/layer/material/name/area (Selection Elf).", {
    type: "object",
    properties: { type: { type: "string" }, layer: { type: "string" }, material: { type: "string" }, nameIncludes: { type: "string" }, minArea: { type: "number" }, maxArea: { type: "number" } },
  }, async (args = {}) => {
    const matches = selectElements(runtime.project.design, args);
    return { ok: true, count: matches.length, elements: matches.map((e) => ({ id: e.id, type: e.type, name: e.name, layer: e.layer, material: e.material, params: e.params })) };
  });

  add("selm.asset.add", "Add a parametric 3D asset (table, chair, sofa, bed, cabinet, tree, lamp, car) (AIM).", {
    type: "object",
    properties: { type: { type: "string" }, x: { type: "number" }, y: { type: "number" }, z: { type: "number" }, rot: { type: "number" }, scale: { type: "number" } },
    required: ["type", "x", "y"],
  }, async (args = {}) => {
    const el = makeAsset({ type: args.type || "table", x: num(args.x, 0), y: num(args.y, 0), z: num(args.z, 0), rot: num(args.rot, 0), scale: num(args.scale, 1) });
    addElement(runtime.project.design, el);
    return { ok: true, element: { id: el.id, type: el.type, name: el.name, params: el.params }, summary: designSummary(runtime.project.design) };
  });

  add("selm.render.svg", "Deterministic plan or axonometric SVG render (AIR).", {
    type: "object",
    properties: { view: { type: "string", enum: ["plan", "axon"] }, theme: { type: "string", enum: ["dark", "light"] }, width: { type: "number" }, height: { type: "number" }, azimuth: { type: "number" }, elevation: { type: "number" } },
  }, async (args = {}) => {
    const view = args.view || "plan";
    const svg = view === "axon"
      ? renderAxonSVG(runtime.project.design, { width: num(args.width, 1200), height: num(args.height, 800), theme: args.theme, azimuth: num(args.azimuth, 45), elevation: num(args.elevation, 35) })
      : renderPlanSVG(runtime.project.design, { width: num(args.width, 1400), height: num(args.height, 900), theme: args.theme, schedule: runtime.ensureSchedule() });
    const key = view === "axon" ? "axon" : "plan";
    const path = await writeArtifact(runtime, key, svg, "svg");
    return { ok: true, artifact: key, path, bytes: Buffer.byteLength(svg), svg };
  });

  add("selm.concept.generate", "Generate deterministic concept variants (palettes + axon renders) (AIC).", {
    type: "object",
    properties: { count: { type: "number" }, style: { type: "string" } },
  }, async (args = {}) => {
    const res = renderConcept(runtime.project.design, { count: num(args.count, 3), style: args.style || "all" });
    for (const v of res.variants) await writeArtifact(runtime, `concept-${v.id}`, v.svg, "svg");
    runtime.setArtifact("concepts", { variants: res.variants.map((v) => ({ id: v.id, name: v.name, palette: v.palette })) });
    return { ok: true, variants: res.variants };
  });

  add("selm.animate.generate", "Generate a deterministic camera-orbit animation viewer (AIA).", {
    type: "object",
    properties: { duration: { type: "number" }, fps: { type: "number" } },
  }, async (args = {}) => {
    const html = animationHTML(runtime.project.design, { duration: num(args.duration, 8), fps: num(args.fps, 24) });
    const path = await writeArtifact(runtime, "animation", html, "html");
    return { ok: true, artifact: "animation", path, bytes: Buffer.byteLength(html), duration: num(args.duration, 8), fps: num(args.fps, 24) };
  });

  add("selm.export.dxf", "Export the design as DXF (AutoCAD-compatible, 2D plan + 3D faces).", {
    type: "object",
    properties: { path: { type: "string" }, include3D: { type: "boolean" } },
  }, async (args = {}) => {
    const dxf = designToDXF(runtime.project.design, { include3D: args.include3D !== false });
    const slug = (runtime.project.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
    const path = args.path || join(runtime.dataDir, "exports", `${slug}.dxf`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, dxf, "utf8");
    runtime.setArtifact("dxf", { path, bytes: Buffer.byteLength(dxf) });
    const parsed = parseDXF(dxf);
    return { ok: true, path, bytes: Buffer.byteLength(dxf), entities: parsed.entities.length, layers: Object.keys(parsed.layers).length };
  });

  add("selm.export.svg", "Export the plan SVG to a file.", { type: "object", properties: { path: { type: "string" }, view: { type: "string" } } }, async (args = {}) => {
    const view = args.view || "plan";
    const svg = view === "axon" ? renderAxonSVG(runtime.project.design) : renderPlanSVG(runtime.project.design, { schedule: runtime.ensureSchedule() });
    const slug = (runtime.project.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
    const path = args.path || join(runtime.dataDir, "exports", `${slug}-${view}.svg`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, svg, "utf8");
    return { ok: true, path, bytes: Buffer.byteLength(svg) };
  });

  add("selm.export.json", "Export the design graph JSON.", { type: "object", properties: { path: { type: "string" } } }, async (args = {}) => {
    const json = serializeDesign(runtime.project.design);
    const slug = (runtime.project.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
    const path = args.path || join(runtime.dataDir, "exports", `${slug}.json`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, json, "utf8");
    return { ok: true, path, bytes: Buffer.byteLength(json) };
  });

  add("selm.import.dxf", "Parse a DXF string into polylines/labels and merge into the design.", { type: "object", properties: { dxf: { type: "string" } }, required: ["dxf"] }, async ({ dxf }) => {
    const parsed = designFromDXF(dxf);
    addElements(runtime.project.design, parsed.elements);
    return { ok: true, imported: parsed.elements.length, layers: Object.keys(parsed.layers).length, summary: designSummary(runtime.project.design) };
  });

  add("selm.nano.info", "Info about the local SELM-Nano neural DSL generator.", { type: "object", properties: {} }, async () => {
    const nano = await runtime.getNano();
    if (!nano) return { ok: true, trained: false, hint: "Run: npm run nano:train" };
    return { ok: true, trained: true, ...nano.info };
  });

  add("selm.nano.generate", "Generate grammar-constrained DSL with SELM-Nano and compile/verify it (AIFlow Elf).", {
    type: "object",
    properties: { prompt: { type: "string" }, command: { type: "string" }, lines: { type: "number" }, temperature: { type: "number" }, seed: { type: "number" } },
  }, async (args = {}) => {
    const nano = await ensureNanoModel({ steps: 320 });
    runtime.nano = nano;
    const gen = generateDSL({
      model: nano.model, tokenizer: nano.tokenizer,
      prompt: args.prompt || "", command: args.command || null,
      lines: num(args.lines, 6), temperature: num(args.temperature, 0.8), seed: num(args.seed, 1),
    });
    const compiled = compileDSL(gen.text, { name: "SELM-Nano Output" });
    return {
      ok: compiled.errors.length === 0, text: gen.text, lines: gen.lines,
      validRate: gen.validRate, nanoRate: gen.nanoRate,
      compile: { errors: compiled.errors, warnings: compiled.warnings, summary: compiled.summary },
      model: nano.info,
    };
  });

  add("selm.aiflow.generate", "Generate DSL with SELM-Nano, compile it, and replace the current design.", {
    type: "object",
    properties: { command: { type: "string" }, lines: { type: "number" }, seed: { type: "number" } },
  }, async (args = {}) => {
    const nano = await ensureNanoModel({ steps: 320 });
    runtime.nano = nano;
    const gen = generateDSL({ model: nano.model, tokenizer: nano.tokenizer, command: args.command || null, lines: num(args.lines, 8), seed: num(args.seed, 1) });
    const compiled = compileDSL(gen.text, { name: "SELM-Nano Design" });
    if (compiled.errors.length === 0) runtime.project.design = compiled.design;
    return { ok: compiled.errors.length === 0, text: gen.text, validRate: gen.validRate, nanoRate: gen.nanoRate, errors: compiled.errors, summary: designSummary(runtime.project.design) };
  });

  add("selm.sketchup.status", "Check whether the SketchUp bridge is online.", { type: "object", properties: {} }, async () => sketchupStatus(runtime.sketchupUrl));

  add("selm.sketchup.sync", "Send the current design solids to SketchUp (creates groups/faces/materials).", {
    type: "object",
    properties: { clear: { type: "boolean" } },
  }, async (args = {}) => {
    const solids = designToSolids(runtime.project.design);
    const res = await sketchupExec("create_solids", { solids, clear: args.clear !== false }, runtime.sketchupUrl);
    return { ok: true, sent: solids.length, bridge: res };
  });

  add("selm.sketchup.exec", "Execute a raw action in SketchUp via the bridge.", {
    type: "object",
    properties: { action: { type: "string" }, params: { type: "object" } },
    required: ["action"],
  }, async ({ action, params = {} }) => sketchupExec(action, params, runtime.sketchupUrl));

  add("selm.autocad.status", "Check AutoCAD installation / COM / accoreconsole availability.", { type: "object", properties: {} }, async () => autocadStatus());

  add("selm.autocad.export_dxf", "Export DXF for AutoCAD (writes file, ready to open/import).", { type: "object", properties: { path: { type: "string" } } }, async (args = {}) => autocadExportDXF(runtime.project.design, args));

  add("selm.autocad.exec", "Execute a COM action in a running AutoCAD instance.", {
    type: "object",
    properties: { action: { type: "string" }, params: { type: "object" } },
    required: ["action"],
  }, async ({ action, params = {} }) => autocadCom(action, params));

  add("selm.nodegraph.example", "Return the deterministic demo-room node graph (14 nodes, 29 edges, 4 walls + 1 floor) and its evaluation.", { type: "object", properties: {} }, async () => {
    const graph = exampleNodeGraph();
    const evaluation = evalNodeGraph(graph);
    return { ok: true, graph, evaluation };
  });

  add("selm.nodegraph.eval", "Evaluate a deterministic node-graph (10 node types: number, slider, vector, math, wall, floor, grid, material, merge, output); without graph uses the demo-room example.", {
    type: "object",
    properties: { graph: { type: "object" } },
  }, async (args = {}) => {
    const graph = args.graph && typeof args.graph === "object" ? args.graph : exampleNodeGraph();
    return evalNodeGraph(graph);
  });

  add("selm.bim.summary", "Summarize native BIM classification (IfcWall/IfcSlab/...) + PSet counts + deterministic IFC4 hash.", { type: "object", properties: {} }, async () => {
    const res = bimSummary(runtime.project.design);
    return res.ok ? res : { ok: false, error: res.error, errors: [res.error] };
  });

  add("selm.bim.ifc", "Write typed IFC4 SPF (IfcWall/IfcSlab/... + IfcFacetedBrep + PSet + relations) or summary; format=ifc saves selm-bim.ifc artifact.", {
    type: "object",
    properties: { format: { type: "string", enum: ["ifc", "summary"] }, psets: { type: "boolean" } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format === "summary") {
      const res = bimSummary(runtime.project.design);
      return res.ok ? { ...res, format: "summary" } : { ok: false, error: res.error, errors: [res.error] };
    }
    if (format !== "ifc") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["ifc", "summary"] };
    const ifc = bimToIFC(runtime.project.design, { psets: args.psets !== false });
    if (!ifc.ok) return { ok: false, error: ifc.error, errors: [ifc.error] };
    const path = await writeArtifact(runtime, "selm-bim", ifc.text, "ifc");
    runtime.setArtifact("selm-bim.ifc", { path, bytes: Buffer.byteLength(ifc.text), ext: "ifc", hash: ifc.hash });
    return { ...ifc, format: "ifc", artifact: "selm-bim.ifc", path };
  });

  add("selm.bim.import", "Import an IFC4 subset generated by SELM back into a design graph (round-trip).", {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
  }, async (args = {}) => {
    const res = ifcToDesign(args.text);
    return res.ok ? res : { ok: false, error: res.error, errors: [res.error] };
  });

  add("selm.dwg.export", "Export the design as native DWG (AC1032) via the deterministic DWG engine, or return a summary; format=dwg returns base64 bytes.", {
    type: "object",
    properties: { format: { type: "string", enum: ["dwg", "summary"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format !== "dwg" && format !== "summary") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["dwg", "summary"] };
    const res = dwgFromDesign(runtime.project.design);
    if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    if (format === "summary") {
      return { ok: true, format: "summary", version: res.version, header: res.header, elements: res.elements, solids: res.solids, bytesLength: res.bytesLength, hash: res.hash };
    }
    return { ok: true, format: "dwg", bytes: Buffer.from(res.bytes).toString("base64"), bytesLength: res.bytesLength, version: res.version, header: res.header, elements: res.elements, solids: res.solids, hash: res.hash, defaults: { ...DWG_DEFAULTS } };
  });

  add("selm.dwg.import", "Import DWG bytes (base64) back into a design graph + summary via the deterministic DWG engine.", {
    type: "object",
    properties: { bytesBase64: { type: "string" } },
    required: ["bytesBase64"],
  }, async (args = {}) => {
    const bytes = Buffer.from(String(args.bytesBase64 || ""), "base64");
    const res = designFromDwg(bytes);
    return res.ok ? res : { ok: false, error: res.error, errors: [res.error] };
  });

  add("selm.skp.export", "Export the design as SKP (VFF) via the deterministic openskp engine, or return a summary; format=skp returns base64 bytes.", {
    type: "object",
    properties: { format: { type: "string", enum: ["skp", "summary"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format !== "skp" && format !== "summary") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["skp", "summary"] };
    const res = skpFromDesign(runtime.project.design);
    if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    if (format === "summary") {
      return { ok: true, format: "summary", formatName: "vff", headerHex: res.headerHex, elements: res.elements, solids: res.solids, bytesLength: res.bytesLength, hash: res.hash };
    }
    return { ok: true, format: "skp", bytes: Buffer.from(res.bytes).toString("base64"), bytesLength: res.bytesLength, headerHex: res.headerHex, elements: res.elements, solids: res.solids, hash: res.hash, defaults: { ...SKP_DEFAULTS } };
  });

  add("selm.skp.import", "Import SKP bytes (base64) back into a design graph + summary via the deterministic openskp engine.", {
    type: "object",
    properties: { bytesBase64: { type: "string" } },
    required: ["bytesBase64"],
  }, async (args = {}) => {
    const bytes = Buffer.from(String(args.bytesBase64 || ""), "base64");
    const res = designFromSkp(bytes);
    return res.ok ? res : { ok: false, error: res.error, errors: [res.error] };
  });

  add("selm.step.export", "Export the design as STEP AP214 (faceted B-rep) in root JS, or return a summary; format=step returns the STEP text.", {
    type: "object",
    properties: { format: { type: "string", enum: ["step", "summary"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format !== "step" && format !== "summary") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["step", "summary"] };
    const res = stepFromDesign(runtime.project.design);
    if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    if (format === "summary") {
      return { ok: true, format: "summary", solids: res.solids, faces: res.faces, vertices: res.vertices, entities: res.entities, bytesLength: res.bytesLength, hash: res.hash };
    }
    return { ok: true, format: "step", text: res.text, solids: res.solids, faces: res.faces, vertices: res.vertices, entities: res.entities, bytesLength: res.bytesLength, hash: res.hash, filename: STEP_DEFAULTS.FILENAME, defaults: { ...STEP_DEFAULTS } };
  });

  add("selm.3mf.export", "Export the design as 3MF (OPC zip, mesh core spec) in root JS, or return a summary; format=3mf returns base64 bytes.", {
    type: "object",
    properties: { format: { type: "string", enum: ["3mf", "summary"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format !== "3mf" && format !== "summary") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["3mf", "summary"] };
    const res = tf3FromDesign(runtime.project.design);
    if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    if (format === "summary") {
      return { ok: true, format: "summary", objects: res.objects, vertices: res.vertices, triangles: res.triangles, bytesLength: res.bytesLength, hash: res.hash };
    }
    return { ok: true, format: "3mf", bytes: Buffer.from(res.bytes).toString("base64"), objects: res.objects, vertices: res.vertices, triangles: res.triangles, bytesLength: res.bytesLength, hash: res.hash, filename: TF3_DEFAULTS.FILENAME, defaults: { ...TF3_DEFAULTS } };
  });

  add("selm.step.import", "Import STEP AP214 lite faceted B-rep text (or base64 UTF-8 bytes) into project.artifacts[\"step-import\"]; subset FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE/POLY_LOOP/CARTESIAN_POINT, unit mm wajib, tanpa NURBS/IGES/assembly/warna/material. format=summary|csv.", {
    type: "object",
    properties: {
      text: { type: "string" },
      bytesBase64: { type: "string" },
      format: { type: "string", enum: ["summary", "csv"] },
      maxBytes: { type: "number" },
      maxEntities: { type: "number" },
      maxProducts: { type: "number" },
      maxSolids: { type: "number" },
      maxFaces: { type: "number" },
    },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    let text = null;
    if (typeof args.text === "string" && args.text.trim()) {
      text = args.text;
    } else if (typeof args.bytesBase64 === "string" && args.bytesBase64.trim()) {
      const bytes = Buffer.from(args.bytesBase64.trim(), "base64");
      if (!bytes.length) return { ok: false, error: "bytesBase64 is empty", issues: ["bytesBase64 is empty"] };
      text = bytes.toString("utf8");
    } else {
      return { ok: false, error: "text or bytesBase64 is required", issues: ["text or bytesBase64 is required"] };
    }
    const opts = {};
    for (const key of ["maxBytes", "maxEntities", "maxProducts", "maxSolids", "maxFaces"]) {
      if (args[key] !== undefined && args[key] !== null && args[key] !== "") opts[key] = num(args[key], STEP_IMPORT_DEFAULTS[key]);
    }
    const result = importStep(text, opts);
    if (!result.ok) {
      const issues = result.issues.length ? result.issues : ["STEP import failed"];
      return { ok: false, error: issues.join("; "), issues, summary: result.summary };
    }
    const validation = validateStepImport(result, opts);
    if (!validation.ok) {
      return { ok: false, error: validation.issues.join("; "), issues: validation.issues, summary: result.summary, validation };
    }
    runtime.setStepImports(result.products);
    const base = {
      ok: true, format, summary: result.summary, products: result.products, validation,
      defaults: { ...STEP_IMPORT_DEFAULTS }, honestyNotes: STEP_IMPORT_HONESTY_NOTES.slice(),
    };
    if (format === "csv") return { ...base, csv: stepImportToCSV(result.products) };
    return base;
  });

  add("selm.step.imports", "List imported STEP faceted B-rep products stored in project.artifacts[\"step-import\"] as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const products = runtime.stepImports();
    const summary = stepImportSummary(products);
    const validation = validateStepImport({ ok: true, products, summary: { ...summary, truncated: false }, issues: [] });
    const ok = summary.ok && validation.ok;
    if (format === "csv") {
      return { ok, format: "csv", csv: stepImportToCSV(products), summary, validation, defaults: { ...STEP_IMPORT_DEFAULTS }, honestyNotes: STEP_IMPORT_HONESTY_NOTES.slice() };
    }
    return { ...summary, ok, format: "summary", summary, products, validation, defaults: { ...STEP_IMPORT_DEFAULTS }, honestyNotes: STEP_IMPORT_HONESTY_NOTES.slice() };
  });

  add("selm.step.imports.clear", "Clear imported STEP faceted B-rep products from project.artifacts[\"step-import\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearStepImports();
    const summary = stepImportSummary(res.products);
    return { ok: true, cleared: res.cleared, products: res.products, summary, defaults: { ...STEP_IMPORT_DEFAULTS }, honestyNotes: STEP_IMPORT_HONESTY_NOTES.slice() };
  });

  add("selm.nurbs.eval", "Evaluate NURBS curve/surface or Catmull-Clark 1-level quad SubD model(s) into project.artifacts[\"nurbs-lite\"]; lite deterministic evaluator, tanpa trimming/boolean/fillet/.3dm/IGES/viewer 3D.", {
    type: "object",
    properties: {
      model: { type: "object" },
      models: { type: "array", items: { type: "object" } },
      count: { type: "number" },
      samplesU: { type: "number" },
      samplesV: { type: "number" },
      levels: { type: "number" },
      maxDegree: { type: "number" },
      maxControlPoints: { type: "number" },
      maxKnots: { type: "number" },
      maxSamples: { type: "number" },
      maxFaces: { type: "number" },
      maxModels: { type: "number" },
      maxLevels: { type: "number" },
    },
  }, async (args = {}) => {
    const models = Array.isArray(args.models) ? args.models : (args.model !== undefined ? [args.model] : []);
    if (!models.length) {
      const issues = ["model or models is required"];
      return { ok: false, error: issues.join("; "), issues, summary: { ok: false, models: 0, hash: "0".repeat(NURBS_DEFAULTS.hashLen) } };
    }
    const opts = {};
    for (const key of ["count", "samplesU", "samplesV", "levels", "maxDegree", "maxControlPoints", "maxKnots", "maxSamples", "maxFaces", "maxModels", "maxLevels"]) {
      if (args[key] !== undefined && args[key] !== null && args[key] !== "") opts[key] = num(args[key], NURBS_DEFAULTS[key]);
    }
    const evaluated = models.map((model, index) => ({ ...evaluateNurbs(model, opts), index }));
    const failed = evaluated.filter((r) => !r.ok);
    if (failed.length) {
      const issues = failed.flatMap((r) => r.issues.map((msg) => (models.length > 1 ? `model ${r.index}: ${msg}` : msg)));
      return { ok: false, error: issues.join("; "), issues, summary: { ok: false, models: models.length, evaluated: 0, hash: "0".repeat(NURBS_DEFAULTS.hashLen) } };
    }
    const existing = runtime.nurbsLite();
    let nextNum = existing.reduce((max, e) => {
      const m = /^nurbs_(\d+)$/.exec(String(e?.id || ""));
      return m ? Math.max(max, Number(m[1])) : max;
    }, 0) + 1;
    const added = evaluated.map((r, i) => ({
      id: `nurbs_${String(nextNum + i).padStart(4, "0")}`,
      kind: r.kind,
      name: r.name,
      summary: r.summary,
      points: r.points,
      ...(r.mesh ? { mesh: r.mesh } : {}),
    }));
    const all = [...existing, ...added];
    const validation = validateNurbsArtifact(all, opts);
    if (!validation.ok) {
      const issues = validation.issues;
      return { ok: false, error: issues.join("; "), issues, summary: nurbsArtifactSummary(existing, opts), validation };
    }
    runtime.setNurbsLite(all);
    const summary = nurbsArtifactSummary(all, opts);
    return {
      ok: true, added: added.length, entries: all, summary, validation,
      defaults: { ...NURBS_DEFAULTS }, honestyNotes: NURBS_HONESTY_NOTES.slice(),
    };
  });

  add("selm.nurbs.list", "List evaluated NURBS/SubD entries stored in project.artifacts[\"nurbs-lite\"] as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const entries = runtime.nurbsLite();
    const summary = nurbsArtifactSummary(entries);
    const validation = validateNurbsArtifact(entries);
    const ok = validation.ok;
    if (format === "csv") {
      return { ok, format: "csv", csv: nurbsToCSV(entries), summary, validation, defaults: { ...NURBS_DEFAULTS }, honestyNotes: NURBS_HONESTY_NOTES.slice() };
    }
    return { ok, format: "summary", entries, summary, validation, defaults: { ...NURBS_DEFAULTS }, honestyNotes: NURBS_HONESTY_NOTES.slice() };
  });

  add("selm.nurbs.clear", "Clear evaluated NURBS/SubD entries from project.artifacts[\"nurbs-lite\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearNurbsLite();
    const summary = nurbsArtifactSummary(res.entries);
    const validation = validateNurbsArtifact(res.entries);
    return {
      ok: true, cleared: res.cleared, entries: res.entries, summary, validation,
      defaults: { ...NURBS_DEFAULTS }, honestyNotes: NURBS_HONESTY_NOTES.slice(),
    };
  });

  add("selm.plan.recognize", "Recognize walls/rooms from DXF ASCII plan (LINE/LWPOLYLINE/POLYLINE layer dinding/ruang) into project.artifacts[\"plan-recognition\"]; lite deterministic, tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung.", {
    type: "object",
    properties: {
      text: { type: "string" },
      bytesBase64: { type: "string" },
      format: { type: "string", enum: ["summary", "csv"] },
      maxEntities: { type: "number" },
      maxWalls: { type: "number" },
      maxRooms: { type: "number" },
      snapTolerance: { type: "number" },
      minWallLength: { type: "number" },
      defaultThickness: { type: "number" },
      maxThickness: { type: "number" },
      minRoomAreaM2: { type: "number" },
    },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const opts = {};
    for (const key of ["maxEntities", "maxWalls", "maxRooms", "snapTolerance", "minWallLength", "defaultThickness", "maxThickness", "minRoomAreaM2"]) {
      if (args[key] !== undefined && args[key] !== null && args[key] !== "") opts[key] = num(args[key], PLAN_RECOGNITION_DEFAULTS[key]);
    }
    const input = typeof args.text === "string" ? { text: args.text } : (typeof args.bytesBase64 === "string" ? { bytesBase64: args.bytesBase64 } : {});
    const result = recognizePlan(input, opts);
    if (!result.ok) {
      return { ok: false, error: result.issues.join("; "), issues: result.issues, summary: result.summary, defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice() };
    }
    const artifact = { ok: true, walls: result.walls, rooms: result.rooms, summary: result.summary, issues: [] };
    const validation = validateRecognitionArtifact(artifact, opts);
    if (!validation.ok) {
      return { ok: false, error: validation.issues.join("; "), issues: validation.issues, summary: result.summary, validation, defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice() };
    }
    runtime.setPlanRecognition(artifact);
    const summary = recognitionSummary(artifact, opts);
    const base = { ok: true, artifact, summary, validation, walls: artifact.walls, rooms: artifact.rooms, defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice() };
    if (format === "csv") return { ...base, format: "csv", csv: recognitionToCSV(artifact) };
    return { ...base, format: "summary" };
  });

  add("selm.plan.recognition", "Read the stored plan-recognition artifact in project.artifacts[\"plan-recognition\"] as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const artifact = runtime.planRecognition();
    const summary = recognitionSummary(artifact);
    const validation = artifact ? validateRecognitionArtifact(artifact) : { ok: true, issues: [] };
    const ok = validation.ok;
    if (format === "csv") {
      return { ok, format: "csv", csv: recognitionToCSV(artifact), artifact, summary, validation, defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice() };
    }
    return { ok, format: "summary", artifact, summary, validation, defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice() };
  });

  add("selm.plan.recognition.clear", "Clear the stored plan-recognition artifact from project.artifacts[\"plan-recognition\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearPlanRecognition();
    const summary = recognitionSummary(null);
    return {
      ok: true, cleared: res.cleared, artifact: null, summary, validation: { ok: true, issues: [] },
      defaults: { ...PLAN_RECOGNITION_DEFAULTS }, honestyNotes: PLAN_RECOGNITION_HONESTY_NOTES.slice(),
    };
  });

  add("selm.kernel.validate", "Validate a loose mesh with the deterministic geometry kernel (vertices/faces/topology/tolerance); stores compact result in project.artifacts[\"geometry-kernel\"].", {
    type: "object",
    properties: { mesh: { type: "object" }, opts: { type: "object" } },
  }, async (args = {}) => {
    if (!args.mesh || typeof args.mesh !== "object") {
      return { ok: false, error: "mesh is required", issues: ["mesh is required"], defaults: { ...KERNEL_DEFAULTS }, honestyNotes: KERNEL_HONESTY_NOTES.slice() };
    }
    const res = validateLooseMesh(args.mesh, args.opts && typeof args.opts === "object" ? args.opts : {});
    const artifact = compactKernelArtifact("validate", res);
    runtime.setGeometryKernel(artifact);
    return { ...res, artifact, defaults: { ...KERNEL_DEFAULTS }, honestyNotes: KERNEL_HONESTY_NOTES.slice() };
  });

  add("selm.kernel.repair", "Repair a loose mesh with the deterministic geometry kernel (drop invalid/degenerate/duplicate, weld tolerance, compact strays); stores compact result in project.artifacts[\"geometry-kernel\"].", {
    type: "object",
    properties: { mesh: { type: "object" }, opts: { type: "object" } },
  }, async (args = {}) => {
    if (!args.mesh || typeof args.mesh !== "object") {
      return { ok: false, error: "mesh is required", issues: ["mesh is required"], defaults: { ...KERNEL_DEFAULTS }, honestyNotes: KERNEL_HONESTY_NOTES.slice() };
    }
    const res = repairLooseMesh(args.mesh, args.opts && typeof args.opts === "object" ? args.opts : {});
    const artifact = compactKernelArtifact("repair", res);
    runtime.setGeometryKernel(artifact);
    return { ...res, artifact, defaults: { ...KERNEL_DEFAULTS }, honestyNotes: KERNEL_HONESTY_NOTES.slice() };
  });

  add("selm.kernel.status", "Read the geometry-kernel artifact summary plus live loose-geometry summary and bounds from the design graph.", {
    type: "object", properties: {},
  }, async () => {
    const geo = designLooseGeometry(runtime.project.design);
    return {
      ok: true,
      artifact: runtime.geometryKernel(),
      loose: geo.summary,
      bounds: looseDesignBounds(runtime.project.design),
      defaults: { ...KERNEL_DEFAULTS, ...LOOSE_GEOMETRY_DEFAULTS },
      honestyNotes: [...KERNEL_HONESTY_NOTES, ...LOOSE_GEOMETRY_HONESTY_NOTES],
    };
  });

  add("selm.kernel.clear", "Clear the stored geometry-kernel artifact from project.artifacts[\"geometry-kernel\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearGeometryKernel();
    return { ok: true, cleared: res.cleared, artifact: null, defaults: { ...KERNEL_DEFAULTS }, honestyNotes: KERNEL_HONESTY_NOTES.slice() };
  });

  add("selm.loose.summary", "Read live loose geometry (label/polyline/mesh) summary/elements/bounds from the design graph as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const geo = designLooseGeometry(runtime.project.design);
    const base = {
      ok: true, format, summary: geo.summary, bounds: looseDesignBounds(runtime.project.design),
      defaults: { ...LOOSE_GEOMETRY_DEFAULTS }, honestyNotes: LOOSE_GEOMETRY_HONESTY_NOTES.slice(),
    };
    if (format === "csv") return { ...base, csv: looseGeometryToCSV(runtime.project.design) };
    return {
      ...base,
      elements: geo.elements.map((e) => ({
        id: e.id, type: e.type, kind: e.kind, valid: e.valid, issues: e.issues, closed: e.closed,
        points: Array.isArray(e.points) ? e.points.length : 0,
        vertices: e.mesh && Array.isArray(e.mesh.vertices) ? e.mesh.vertices.length : 0,
        faces: e.mesh && Array.isArray(e.mesh.faces) ? e.mesh.faces.length : 0,
        hash: e.hash, bounds: e.bounds,
      })),
    };
  });

  add("selm.parametric.solve", "Solve a deterministic parametric definition (data tree item/list/tree, nodes, topological solver) — default example if definition omitted; stores compact result in geometry-kernel artifact.", {
    type: "object",
    properties: { definition: { type: "object" } },
  }, async (args = {}) => {
    const definition = args.definition && typeof args.definition === "object" ? args.definition : exampleDefinition();
    const res = solveDefinition(definition);
    const artifact = compactKernelArtifact("parametric-solve", {
      ...res,
      summary: res.ok ? { hash: res.hash, counts: res.counts, bounds: res.bounds, loose: res.loose, nodes: res.nodes, edges: res.edges, order: res.order } : undefined,
    });
    runtime.setGeometryKernel(artifact);
    return { ...res, artifact, defaults: { ...PARAMETRIC_DEFAULTS }, honestyNotes: PARAMETRIC_HONESTY_NOTES.slice() };
  });

  add("selm.parametric.bake", "Solve and bake a parametric definition into the design graph (idempotent bakeKey; default example if omitted); stores compact result in geometry-kernel artifact.", {
    type: "object",
    properties: { definition: { type: "object" }, prefix: { type: "string" }, layer: { type: "string" }, material: { type: "string" } },
  }, async (args = {}) => {
    const definition = args.definition && typeof args.definition === "object" ? args.definition : exampleDefinition();
    const res = solveDefinition(definition);
    if (!res.ok) {
      const artifact = compactKernelArtifact("parametric-bake", res);
      runtime.setGeometryKernel(artifact);
      return { ok: false, error: res.error, errors: res.errors || [res.error], artifact, defaults: { ...PARAMETRIC_DEFAULTS }, honestyNotes: PARAMETRIC_HONESTY_NOTES.slice() };
    }
    const bakeOpts = {};
    if (args.prefix !== undefined && args.prefix !== null && args.prefix !== "") bakeOpts.prefix = String(args.prefix);
    if (args.layer !== undefined && args.layer !== null && args.layer !== "") bakeOpts.layer = String(args.layer);
    if (args.material !== undefined && args.material !== null) bakeOpts.material = String(args.material);
    const bake = bakeDefinition(res, runtime.project.design, bakeOpts);
    if (!bake.ok) {
      const artifact = compactKernelArtifact("parametric-bake", bake);
      runtime.setGeometryKernel(artifact);
      return { ok: false, error: bake.error, errors: [bake.error], artifact, defaults: { ...PARAMETRIC_DEFAULTS }, honestyNotes: PARAMETRIC_HONESTY_NOTES.slice() };
    }
    const artifact = compactKernelArtifact("parametric-bake", {
      ok: true,
      hash: bake.hash,
      summary: { baked: bake.baked, skipped: bake.skipped, ids: bake.ids, designHash: bake.designHash, solveHash: res.hash, loose: bake.loose },
    });
    runtime.setGeometryKernel(artifact);
    return {
      ok: true, baked: bake.baked, skipped: bake.skipped, ids: bake.ids, hash: bake.hash,
      designHash: bake.designHash, loose: bake.loose, solveHash: res.hash,
      summary: designSummary(runtime.project.design), artifact,
      defaults: { ...PARAMETRIC_DEFAULTS }, honestyNotes: PARAMETRIC_HONESTY_NOTES.slice(),
    };
  });

  add("selm.boolean.mesh", "Boolean union/difference/intersection for axis-aligned closed box meshes via cell decomposition + deterministic healing; structured fail-safe errors.", {
    type: "object",
    properties: { a: { type: "object" }, b: { type: "object" }, op: { type: "string", enum: ["union", "difference", "intersection"] }, opts: { type: "object" } },
  }, async (args = {}) => {
    if (!args.a || typeof args.a !== "object" || !args.b || typeof args.b !== "object") {
      const res = { ok: false, code: "invalid-input", error: "mesh a and b are required", errors: ["mesh a and b are required"] };
      const artifact = compactKernelArtifact("boolean", res, { op: args.op || null });
      runtime.setGeometryKernel(artifact);
      return { ...res, artifact, defaults: { ...GEOMETRY_BOOLEAN_DEFAULTS }, honestyNotes: GEOMETRY_BOOLEAN_HONESTY_NOTES.slice() };
    }
    const res = meshBoolean(args.a, args.b, args.op, args.opts && typeof args.opts === "object" ? args.opts : {});
    const artifact = compactKernelArtifact("boolean", res);
    runtime.setGeometryKernel(artifact);
    return { ...res, artifact, defaults: { ...GEOMETRY_BOOLEAN_DEFAULTS }, honestyNotes: GEOMETRY_BOOLEAN_HONESTY_NOTES.slice() };
  });

  add("selm.boolean.offset", "Offset/inset a convex 2D polygon (points) or axis-aligned closed box mesh (mesh); structured fail-safe errors.", {
    type: "object",
    properties: { points: { type: "array" }, mesh: { type: "object" }, delta: { type: "number" }, opts: { type: "object" } },
  }, async (args = {}) => {
    const opts = args.opts && typeof args.opts === "object" ? args.opts : {};
    let res;
    if (Array.isArray(args.points)) res = offsetPolygon(args.points, args.delta, opts);
    else if (args.mesh && typeof args.mesh === "object") res = offsetMesh(args.mesh, args.delta, opts);
    else res = { ok: false, code: "invalid-input", error: "points or mesh is required", errors: ["points or mesh is required"] };
    const artifact = compactKernelArtifact("offset", res);
    runtime.setGeometryKernel(artifact);
    return { ...res, artifact, defaults: { ...GEOMETRY_BOOLEAN_DEFAULTS }, honestyNotes: GEOMETRY_BOOLEAN_HONESTY_NOTES.slice() };
  });

  add("selm.pdf.export", "Export the design as a deterministic PDF 1.4 drawing set (wireframe schematic) in root JS, or return a summary; format=pdf returns base64 bytes.", {
    type: "object",
    properties: { format: { type: "string", enum: ["pdf", "summary"] }, sheet: { type: "string" }, pages: { type: "array", items: { type: "string" } } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (format !== "pdf" && format !== "summary") return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["pdf", "summary"] };
    const opts = {};
    if (args.sheet !== undefined) opts.sheet = args.sheet;
    if (args.pages !== undefined) opts.pages = args.pages;
    const res = designToPDF(runtime.project.design, opts);
    if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    if (format === "summary") {
      return { ok: true, format: "summary", pages: res.pages, pageKeys: res.pageKeys, sheet: res.sheet, bytesLength: res.bytesLength, hash: res.hash };
    }
    return { ok: true, format: "pdf", bytes: Buffer.from(res.bytes).toString("base64"), bytesLength: res.bytesLength, pages: res.pages, pageKeys: res.pageKeys, sheet: res.sheet, hash: res.hash, filename: PDF_DEFAULTS.FILENAME, defaults: { ...PDF_DEFAULTS } };
  });

  add("selm.tree.summary", "Return the deterministic read-only feature tree summary (layer groups → elements, sorted by id) for the current design; { csv: true } returns CSV.", {
    type: "object",
    properties: { csv: { type: "boolean" } },
  }, async (args = {}) => {
    if (args.csv === true) {
      return { ok: true, format: "csv", csv: featureTreeToCSV(buildFeatureTree(runtime.project.design)) };
    }
    return { ok: true, ...featureTreeSummary(runtime.project.design) };
  });

  add("selm.tree.toggle", "Show or hide an existing layer group in the deterministic feature tree via design.layers[*].visible; verifyDesign must stay ok.", {
    type: "object",
    properties: { layer: { type: "string" }, visible: { type: "boolean" } },
    required: ["layer"],
  }, async (args = {}) => {
    const layer = args.layer;
    const updated = toggleFeatureGroup(runtime.project.design, layer, args.visible);
    if (!updated) return { ok: false, error: `Unknown layer: ${layer}`, errors: [`Unknown layer: ${layer}`] };
    const report = verifyDesign(runtime.project.design);
    if (!report.ok) return { ok: false, error: "verifyDesign failed after layer toggle", errors: report.errors || [], report };
    return { ok: true, layer, visible: updated.visible, layers: runtime.project.design.layers, report };
  });

  add("selm.steel.connections", "Summarize deterministic steel end-plate connections (joints, plates, bolts, mass) for the current design; { csv: true } returns a piece CSV.", {
    type: "object",
    properties: {
      csv: { type: "boolean" },
      plateW: { type: "number" }, plateH: { type: "number" }, plateT: { type: "number" },
      boltD: { type: "number" }, boltLen: { type: "number" },
      boltRows: { type: "number" }, boltCols: { type: "number" },
      jointTolMm: { type: "number" }, steelDensityKgM3: { type: "number" },
      layer: { type: "string" },
    },
  }, async (args = {}) => {
    const opts = steelOpts(args);
    if (args.csv === true) {
      const result = steelConnections(runtime.project.design, opts);
      return { ok: true, format: "csv", csv: steelConnToCSV(result) };
    }
    const result = steelConnections(runtime.project.design, opts);
    const validation = validateSteelConnections(result);
    return { ok: validation.ok, ...result.summary, summary: result.summary, pieces: result.pieces, validation };
  });

  add("selm.steel.add", "Add deterministic end-plate + bolt connection elements (type conn, layer S-CONN) at beam/column joints via addElements, then rebuild schedule and verify.", {
    type: "object",
    properties: {
      addToDesign: { type: "boolean" },
      plateW: { type: "number" }, plateH: { type: "number" }, plateT: { type: "number" },
      boltD: { type: "number" }, boltLen: { type: "number" },
      boltRows: { type: "number" }, boltCols: { type: "number" },
      jointTolMm: { type: "number" }, steelDensityKgM3: { type: "number" },
      layer: { type: "string" },
    },
  }, async (args = {}) => {
    const opts = steelOpts(args);
    const elements = makeSteelConnections(runtime.project.design, opts);
    const summary = steelConnSummary(runtime.project.design, opts);
    if (args.addToDesign === false) {
      return { ok: true, added: 0, count: 0, elements: [], preview: elements, summary, report: verifyDesign(runtime.project.design) };
    }
    if (elements.length) ensureSteelLayer(runtime.project.design, opts.layer);
    const added = addElements(runtime.project.design, elements);
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    const ids = added.map((e) => e.id);
    return {
      ok: report.ok,
      added: added.length,
      count: added.length,
      elements: added,
      elementIds: ids,
      cost: schedule.elements.filter((e) => ids.includes(e.id)).reduce((s, e) => s + e.cost, 0),
      summary,
      report,
    };
  });

  add("selm.clash.check", "Check deterministic AABB clashes between design elements; returns summary, or { csv: true } returns a clash CSV.", {
    type: "object",
    properties: {
      csv: { type: "boolean" },
      tolMm: { type: "number" }, minOverlapMm3: { type: "number" },
      ignoreTypes: { type: "array", items: { type: "string" } },
      ignoreLayers: { type: "array", items: { type: "string" } },
      maxPairs: { type: "number" }, layer: { type: "string" },
    },
  }, async (args = {}) => {
    const opts = clashOpts(args);
    const clashes = findClashes(runtime.project.design, opts);
    if (args.csv === true) {
      return { ok: true, format: "csv", csv: clashToCSV(clashes) };
    }
    const summary = clashSummary(runtime.project.design, opts);
    const validation = validateClash(clashes);
    return { ok: validation.ok, ...summary, summary, validation };
  });

  add("selm.bcf.export", "Export deterministic BCF 2.1 lite topics from clashes/review as a store-only zip, or return a summary; format=bcf returns base64 bytes.", {
    type: "object",
    properties: {
      source: { type: "string", enum: ["clashes", "review", "both"] },
      format: { type: "string", enum: ["bcf", "summary"] },
      maxTopics: { type: "number" },
    },
  }, async (args = {}) => {
    const source = args.source ? String(args.source).toLowerCase() : "both";
    if (!["clashes", "review", "both"].includes(source)) {
      return { ok: false, error: `Unknown source: ${source}`, errors: [`Unknown source: ${source}`], sources: ["clashes", "review", "both"] };
    }
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["bcf", "summary"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["bcf", "summary"] };
    }
    const savedVp = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
    const vpMap = {};
    for (const vp of savedVp) if (vp && vp.key && vp.camera) vpMap[String(vp.key)] = vp.camera;
    const opts = { source, review: runtime.project.sheetReview || {}, viewpoints: vpMap };
    if (args.maxTopics !== undefined && args.maxTopics !== null && args.maxTopics !== "") opts.maxTopics = num(args.maxTopics, BCF_DEFAULTS.maxTopics);
    const summary = bcfSummary(runtime.project.design, opts);
    const validation = validateBcf(runtime.project.design, opts);
    if (format === "summary") {
      return { ok: validation.ok, format: "summary", ...summary, summary, validation, defaults: { ...BCF_DEFAULTS }, honestyNotes: BCF_HONESTY_NOTES.slice() };
    }
    const bytes = bcfFromDesign(runtime.project.design, opts);
    return {
      ok: validation.ok,
      format: "bcf",
      bytes: Buffer.from(bytes).toString("base64"),
      topics: summary.topics,
      viewpoints: summary.viewpoints,
      entries: summary.entries,
      bytesLength: bytes.length,
      hash: summary.hash,
      filename: "selm-issues.bcf",
      defaults: { ...BCF_DEFAULTS },
      honestyNotes: BCF_HONESTY_NOTES.slice(),
      validation,
    };
  });

  add("selm.bcf.import", "Import a store-only BCF 2.1 lite zip (bcf.version + <guid>/markup.bcf + viewpoint.bcfv text) into project.artifacts[\"bcf-import\"]; flat comments only, no PNG snapshots/DocumentReference/IFC federation. format=summary|csv.", {
    type: "object",
    properties: {
      bytesBase64: { type: "string" },
      format: { type: "string", enum: ["summary", "csv"] },
      maxTopics: { type: "number" },
      maxComments: { type: "number" },
    },
    required: ["bytesBase64"],
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const raw = typeof args.bytesBase64 === "string" ? args.bytesBase64.trim() : "";
    if (!raw) return { ok: false, error: "bytesBase64 is required", issues: ["bytesBase64 is required"] };
    const opts = {};
    if (args.maxTopics !== undefined && args.maxTopics !== null && args.maxTopics !== "") opts.maxTopics = num(args.maxTopics, BCF_IMPORT_DEFAULTS.maxTopics);
    if (args.maxComments !== undefined && args.maxComments !== null && args.maxComments !== "") opts.maxComments = num(args.maxComments, BCF_IMPORT_DEFAULTS.maxComments);
    const bytes = Buffer.from(raw, "base64");
    if (!bytes.length) return { ok: false, error: "bytesBase64 is empty", issues: ["bytesBase64 is empty"] };
    const result = importBcf(bytes, opts);
    if (!result.ok) {
      const issues = result.issues.length ? result.issues : ["BCF import failed"];
      return { ok: false, error: issues.join("; "), issues, summary: result.summary };
    }
    const validation = validateBcfImport(result, opts);
    if (!validation.ok) {
      return { ok: false, error: validation.issues.join("; "), issues: validation.issues, summary: result.summary, validation };
    }
    runtime.setBcfImports(result.topics);
    const auditEvents = [];
    for (const t of result.topics) {
      auditEvents.push({ kind: "bcf-import", target: t.guid, note: t.title || "" });
      for (const c of Array.isArray(t.comments) ? t.comments : []) {
        auditEvents.push({ kind: "bcf-import", target: t.guid, note: `${c.guid}: ${c.text}` });
      }
    }
    const auditRes = runtime.appendReviewAuditMany(auditEvents);
    const base = {
      ok: true, format, summary: result.summary, topics: result.topics, validation,
      audit: auditRes.summary, auditAppended: auditRes.appended, auditSkipped: auditRes.skipped,
      defaults: { ...BCF_IMPORT_DEFAULTS }, honestyNotes: BCF_IMPORT_HONESTY_NOTES.slice(),
    };
    if (format === "csv") return { ...base, csv: bcfImportToCSV(result.topics) };
    return base;
  });

  add("selm.bcf.imports", "List imported BCF topics/comments stored in project.artifacts[\"bcf-import\"] as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const topics = runtime.bcfImports();
    const summary = bcfImportSummary(topics);
    const validation = validateBcfImport({ ok: true, topics, summary, issues: [] });
    const ok = summary.ok && validation.ok;
    if (format === "csv") {
      return { ok, format: "csv", csv: bcfImportToCSV(topics), summary, validation, defaults: { ...BCF_IMPORT_DEFAULTS }, honestyNotes: BCF_IMPORT_HONESTY_NOTES.slice() };
    }
    return { ...summary, ok, format: "summary", summary, topics, validation, defaults: { ...BCF_IMPORT_DEFAULTS }, honestyNotes: BCF_IMPORT_HONESTY_NOTES.slice() };
  });

  add("selm.bcf.imports.clear", "Clear imported BCF topics/comments from project.artifacts[\"bcf-import\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearBcfImports();
    const summary = bcfImportSummary(res.topics);
    return { ok: true, cleared: res.cleared, topics: res.topics, summary, defaults: { ...BCF_IMPORT_DEFAULTS }, honestyNotes: BCF_IMPORT_HONESTY_NOTES.slice() };
  });

  add("selm.review.audit", "List the local deterministic review audit trail from project.artifacts[\"review-audit\"] as summary JSON or CSV (format=summary|csv); hash chain 12 hex, constant stamp + seq, no wall clock.", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const events = runtime.reviewAuditEvents();
    const summary = auditSummary(events);
    const validation = validateReviewAudit(events);
    const ok = summary.ok && validation.ok;
    if (format === "csv") {
      return { ok, format: "csv", csv: auditToCSV(events), summary, validation, defaults: { ...REVIEW_AUDIT_DEFAULTS }, honestyNotes: REVIEW_AUDIT_HONESTY_NOTES.slice() };
    }
    return { ...summary, ok, format: "summary", summary, events, validation, defaults: { ...REVIEW_AUDIT_DEFAULTS }, honestyNotes: REVIEW_AUDIT_HONESTY_NOTES.slice() };
  });

  add("selm.review.audit.clear", "Clear the local deterministic review audit trail from project.artifacts[\"review-audit\"].", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearReviewAudit();
    return { ok: true, cleared: res.cleared, events: res.events, summary: auditSummary(res.events), defaults: { ...REVIEW_AUDIT_DEFAULTS }, honestyNotes: REVIEW_AUDIT_HONESTY_NOTES.slice() };
  });

  add("selm.viewpoint.save", "Save a deterministic orthogonal viewpoint (az/el/zoom) for the current design into project artifacts; optional elements/title/key.", {
    type: "object",
    properties: {
      key: { type: "string" },
      az: { type: "number" }, el: { type: "number" }, zoom: { type: "number" },
      target: { type: "array", items: { type: "number" } },
      elements: { type: "array", items: { type: "string" } },
      title: { type: "string" },
    },
  }, async (args = {}) => {
    const az = Number(args.az ?? VIEWPOINT_DEFAULTS.az), el = Number(args.el ?? VIEWPOINT_DEFAULTS.el), zoom = Number(args.zoom ?? VIEWPOINT_DEFAULTS.zoom);
    if (![az, el, zoom].every(Number.isFinite) || zoom <= 0) return { ok: false, error: "az, el, zoom harus angka finite dan zoom > 0", errors: ["invalid camera"] };
    const list = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints.slice() : [];
    let key = args.key ? String(args.key) : "";
    if (!key) { let n = 1; while (list.some((v) => v.key === `vp_${String(n).padStart(4, "0")}`)) n++; key = `vp_${String(n).padStart(4, "0")}`; }
    const vp = viewpointFromDesign(runtime.project.design, { key, az, el, zoom, target: Array.isArray(args.target) ? args.target : undefined, elements: Array.isArray(args.elements) ? args.elements : [], title: args.title });
    const check = validateViewpoints([vp], runtime.project.design);
    if (!check.ok) return { ok: false, error: check.issues.join("; "), errors: check.issues };
    const next = list.filter((v) => v.key !== key).concat([vp]).sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
    runtime.setArtifact("viewpoints", next);
    return { ok: true, viewpoint: vp, viewpoints: next, summary: viewpointsSummary(next), honestyNotes: VIEWPOINT_HONESTY_NOTES.slice() };
  });

  add("selm.viewpoint.list", "List saved deterministic viewpoints and their summary hash.", { type: "object", properties: {} }, async () => {
    const viewpoints = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
    return { ok: true, viewpoints, summary: viewpointsSummary(viewpoints), honestyNotes: VIEWPOINT_HONESTY_NOTES.slice() };
  });

  add("selm.viewpoint.apply", "Return a saved viewpoint by key so a viewer can apply its az/el/zoom camera.", {
    type: "object", properties: { key: { type: "string" } }, required: ["key"],
  }, async (args = {}) => {
    const key = String(args.key ?? "");
    const viewpoints = Array.isArray(runtime.project.artifacts?.viewpoints) ? runtime.project.artifacts.viewpoints : [];
    const viewpoint = viewpoints.find((v) => v.key === key);
    if (!viewpoint) return { ok: false, error: `Viewpoint tidak ditemukan: ${key}`, errors: [`unknown viewpoint ${key}`] };
    return { ok: true, viewpoint, camera: viewpoint.camera };
  });

  add("selm.measure.distance", "Add a deterministic 3D point-to-point distance measurement (mm) to project artifacts.", {
    type: "object", properties: { a: { type: "array", items: { type: "number" } }, b: { type: "array", items: { type: "number" } }, label: { type: "string" } }, required: ["a", "b"],
  }, async (args = {}) => {
    const measures = Array.isArray(runtime.project.artifacts?.measures) ? runtime.project.artifacts.measures.slice() : [];
    if (measures.length >= VIEWPOINT_DEFAULTS.maxMeasures) return { ok: false, error: `melebihi maxMeasures ${VIEWPOINT_DEFAULTS.maxMeasures}`, errors: ["maxMeasures"] };
    if (!Array.isArray(args.a) || !Array.isArray(args.b) || args.a.length < 3 || args.b.length < 3) return { ok: false, error: "a dan b butuh 3 koordinat", errors: ["invalid points"] };
    const measure = measureDistance(args.a, args.b, { label: args.label });
    const next = [...measures, measure];
    const check = validateMeasures(next);
    if (!check.ok) return { ok: false, error: check.issues.join("; "), errors: check.issues };
    runtime.setArtifact("measures", next);
    return { ok: true, measure, measures: next, summary: measuresSummary(next) };
  });

  add("selm.measure.angle", "Add a deterministic 3D angle measurement (degrees at b) to project artifacts.", {
    type: "object", properties: { a: { type: "array", items: { type: "number" } }, b: { type: "array", items: { type: "number" } }, c: { type: "array", items: { type: "number" } }, label: { type: "string" } }, required: ["a", "b", "c"],
  }, async (args = {}) => {
    const measures = Array.isArray(runtime.project.artifacts?.measures) ? runtime.project.artifacts.measures.slice() : [];
    if (measures.length >= VIEWPOINT_DEFAULTS.maxMeasures) return { ok: false, error: `melebihi maxMeasures ${VIEWPOINT_DEFAULTS.maxMeasures}`, errors: ["maxMeasures"] };
    if (!Array.isArray(args.a) || !Array.isArray(args.b) || !Array.isArray(args.c) || args.a.length < 3 || args.b.length < 3 || args.c.length < 3) return { ok: false, error: "a, b, c butuh 3 koordinat", errors: ["invalid points"] };
    const measure = measureAngle(args.a, args.b, args.c, { label: args.label });
    const next = [...measures, measure];
    const check = validateMeasures(next);
    if (!check.ok) return { ok: false, error: check.issues.join("; "), errors: check.issues };
    runtime.setArtifact("measures", next);
    return { ok: true, measure, measures: next, summary: measuresSummary(next) };
  });

  add("selm.rules.check", "Run deterministic rule check lite (6 fixed rules R01-R06 over element properties); returns summary JSON, or format=csv returns CSV.", {
    type: "object",
    properties: {
      format: { type: "string", enum: ["summary", "csv"] },
    },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: ["summary", "csv"] };
    }
    const summary = rulesSummary(runtime.project.design);
    const validation = validateRuleCheck(runtime.project.design);
    if (format === "csv") {
      return { ok: validation.ok, format: "csv", csv: ruleCheckToCSV(runtime.project.design), validation };
    }
    const results = ruleChecks(runtime.project.design).results;
    return {
      ...summary,
      ok: validation.ok,
      format: "summary",
      summary: { ...summary, results },
      results,
      validation,
      defaults: { ...RULE_DEFAULTS },
      honestyNotes: RULE_HONESTY_NOTES.slice(),
    };
  });

  add("selm.ids.check", "Run deterministic IDS lite v2 subset (10 data-driven rules I01-I10 with simple entity/property facets; no XML IDS parser); returns summary JSON, or format=csv returns CSV.", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: "Unknown format: " + format, errors: ["Unknown format: " + format], formats: ["summary", "csv"] };
    }
    const summary = idsSummary(runtime.project.design);
    const validation = validateIds(runtime.project.design);
    if (format === "csv") {
      return { ok: validation.ok, format: "csv", csv: idsToCSV(runtime.project.design), validation };
    }
    const results = idsCheck(runtime.project.design).results;
    return {
      ...summary,
      ok: validation.ok,
      format: "summary",
      summary: { ...summary, results },
      results,
      validation,
      defaults: { ...IDS_DEFAULTS },
      honestyNotes: IDS_HONESTY_NOTES.slice(),
    };
  });

  add("selm.ids.rules", "List the 10 frozen IDS lite v2 rules (I01-I10) with defaults and honesty notes.", { type: "object", properties: {} }, async () => {
    return { ok: true, rules: IDS_RULES, defaults: { ...IDS_DEFAULTS }, honestyNotes: IDS_HONESTY_NOTES.slice() };
  });

  add("selm.climate.summary", "Summarize deterministic monthly climate normals lite (3 built-in samples: jakarta/singapore/london) — mean temp/RH/GHI, comfort %, relative solar orientation index, hash.", {
    type: "object",
    properties: { sample: { type: "string" } },
  }, async (args = {}) => {
    const key = args.sample === undefined || args.sample === null ? CLIMATE_DEFAULTS.sample : String(args.sample);
    const s = climateSampleOf(key);
    if (!s) return { ok: false, error: "unknown sample" };
    const summary = climateSummary({ sample: s });
    return { ok: true, summary, defaults: { ...CLIMATE_DEFAULTS }, honestyNotes: CLIMATE_HONESTY_NOTES.slice() };
  });

  add("selm.climate.sun", "Return deterministic NOAA-style sun position (altitude/azimuth degrees) for a built-in climate sample at day/hour.", {
    type: "object",
    properties: { sample: { type: "string" }, day: { type: "number" }, hour: { type: "number" } },
  }, async (args = {}) => {
    const key = args.sample === undefined || args.sample === null ? CLIMATE_DEFAULTS.sample : String(args.sample);
    const s = climateSampleOf(key);
    if (!s) return { ok: false, error: "unknown sample" };
    const day = Number.isFinite(Number(args.day)) ? Number(args.day) : 80;
    const hour = Number.isFinite(Number(args.hour)) ? Number(args.hour) : 12;
    return { ok: true, sample: s.key, day, hour, position: sunPosition({ day, hour, lat: s.lat, lon: s.lon, tz: s.tz }) };
  });

  add("selm.roof.framing", "Summarize deterministic roof framing lite (gable trusses: positions, 4 timber members each, length/volume/mass, hash) for the current design; { csv: true } returns a member CSV.", {
    type: "object",
    properties: { spacingMm: { type: "number" }, csv: { type: "boolean" } },
  }, async (args = {}) => {
    const opts = trussOpts(args);
    if (args.csv === true) {
      return { ok: true, format: "csv", csv: roofFramingToCSV(runtime.project.design, opts), validation: validateRoofFraming(runtime.project.design, opts) };
    }
    const summary = roofFramingSummary(runtime.project.design, opts);
    const validation = validateRoofFraming(runtime.project.design, opts);
    return { ...summary, ok: validation.ok, format: "summary", summary, validation, defaults: { ...TRUSS_DEFAULTS }, honestyNotes: TRUSS_HONESTY_NOTES.slice() };
  });

  add("selm.roof.framing.add", "Add deterministic gable roof truss elements (type truss, layer S-TRUSS, 4 timber solids per truss) via addElements, then rebuild schedule and verify.", {
    type: "object",
    properties: { spacingMm: { type: "number" }, addToDesign: { type: "boolean" }, layer: { type: "string" } },
  }, async (args = {}) => {
    const opts = trussOpts(args);
    const elements = makeRoofFraming(runtime.project.design, opts);
    const summary = roofFramingSummary(runtime.project.design, opts);
    if (args.addToDesign === false) {
      return { ok: true, added: 0, elements: [], preview: elements, summary, report: verifyDesign(runtime.project.design) };
    }
    if (!elements.length) {
      return { ok: true, added: 0, elements: [], summary, report: verifyDesign(runtime.project.design) };
    }
    ensureTrussLayer(runtime.project.design, opts.layer || TRUSS_DEFAULTS.layer);
    const added = addElements(runtime.project.design, elements);
    runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    return { ok: report.ok, added: added.length, summary, elements: added, report };
  });

  add("selm.diff.baseline", "Capture or clear the design baseline snapshot (project.artifacts[design-baseline]) for local elementId diff.", {
    type: "object",
    properties: { clear: { type: "boolean" } },
  }, async (args = {}) => {
    if (args.clear === true) {
      delete runtime.project.artifacts[DIFF_DEFAULTS.baselineKey];
      return { ok: true, elements: 0, cleared: true };
    }
    const snapshot = JSON.parse(JSON.stringify(runtime.project.design));
    runtime.setArtifact(DIFF_DEFAULTS.baselineKey, snapshot);
    return { ok: true, elements: snapshot.elements.length, cleared: false };
  });

  add("selm.diff.designs", "Diff current design against stored baseline per elementId (added/removed/changed fields); returns summary JSON + diff, or { csv: true } returns CSV.", {
    type: "object",
    properties: { csv: { type: "boolean" } },
  }, async (args = {}) => {
    const baseline = runtime.project.artifacts[DIFF_DEFAULTS.baselineKey];
    if (!baseline) return { ok: false, error: "no baseline" };
    const diff = diffDesigns(baseline, runtime.project.design);
    if (args.csv === true) {
      return { ok: true, format: "csv", csv: diffDesignsCSV(diff) };
    }
    const summary = designDiffSummary(baseline, runtime.project.design);
    return {
      ...summary,
      ok: true,
      format: "summary",
      summary,
      diff,
      validation: validateDesignDiff(diff),
      defaults: { ...DIFF_DEFAULTS, fields: [...DIFF_DEFAULTS.fields] },
    };
  });

  add("selm.blender.status", "Check whether Blender is installed for the headless bridge (script-only when absent).", { type: "object", properties: {} }, async () => blenderStatus());

  add("selm.blender.script", "Build the deterministic Blender bpy script (from_pydata + Principled BSDF, 22 solid objects) and save selm-blender.py artifact.", {
    type: "object",
    properties: { exportGlb: { type: "boolean" }, saveBlend: { type: "boolean" } },
  }, async (args = {}) => {
    const script = blenderScript(runtime.project.design, { exportGlb: args.exportGlb === true, saveBlend: args.saveBlend === true });
    if (!script.ok) return { ok: false, error: script.error, errors: [script.error] };
    const path = await writeArtifact(runtime, "selm-blender", script.text, "py");
    runtime.setArtifact("selm-blender.py", { path, bytes: script.bytes, ext: "py", hash: script.hash });
    return { ...script, artifact: "selm-blender.py", path };
  });

  add("selm.blender.run", "Run Blender headless (--background --python selm-blender.py) when Blender is installed; script-only error otherwise.", {
    type: "object",
    properties: { exportGlb: { type: "boolean" }, saveBlend: { type: "boolean" }, timeoutMs: { type: "number" } },
  }, async (args = {}) => blenderRun(runtime.project.design, {
    exportGlb: args.exportGlb === true,
    saveBlend: args.saveBlend === true,
    timeoutMs: num(args.timeoutMs, null),
  }));

  add("selm.agent.run", "Run the parallel agentic orchestrator on a natural-language request.", {
    type: "object",
    properties: { text: { type: "string" } },
    required: ["text"],
  }, async ({ text }) => runAgent(runtime, text));

  add("selm.project.save", "Save the project design graph to data/projects.", { type: "object", properties: {} }, async () => runtime.save());

  add("selm.project.load", "Load a saved project by name or path.", { type: "object", properties: { name: { type: "string" } }, required: ["name"] }, async ({ name }) => runtime.load(name));


  add("selm.parametric.update", "Rebuild the design from parametric controls (dimensions, rooms, wall, roof, road, stair, columns, furniture) and recompute the 4D/5D schedule.", {
    type: "object",
    properties: {
      w: { type: "number" }, d: { type: "number" }, bedrooms: { type: "number" }, bathrooms: { type: "number" },
      wallThickness: { type: "number" }, wallHeight: { type: "number" },
      roofType: { type: "string", enum: ["gable", "hip", "flat"] }, roofPitch: { type: "number" }, roofOverhang: { type: "number" },
      road: { type: "boolean" }, roadWidth: { type: "number" },
      stair: { type: "boolean" }, stairSteps: { type: "number" },
      columns: { type: "boolean" }, columnSize: { type: "number" },
      furniture: { type: "boolean" }, sunlight: { type: "boolean" },
    },
  }, async (args = {}) => {
    const { design, params } = buildParametricDesign({ ...runtime.project.params, ...args }, { name: runtime.project.name });
    runtime.project.design = design;
    runtime.project.params = params;
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(design);
    return { ok: report.ok, params, summary: designSummary(design), report, schedule };
  });

  add("selm.schedule.build", "Build or rebuild the 4D construction schedule and 5D cost model for the current design.", {
    type: "object",
    properties: { startDate: { type: "string" }, durationDays: { type: "number" }, rates: { type: "object" } },
  }, async (args = {}) => {
    const schedule = runtime.rebuildSchedule({
      startDate: args.startDate,
      durationDays: args.durationDays === undefined ? undefined : num(args.durationDays, 120),
      rates: args.rates,
    });
    return { ok: true, schedule };
  });

  add("selm.schedule.state", "Return 4D build state (built, in-progress, future elements and cost to date) at a given day.", {
    type: "object",
    properties: { day: { type: "number" } },
  }, async (args = {}) => {
    const schedule = runtime.ensureSchedule();
    return { ok: true, ...scheduleAt(schedule, num(args.day, schedule.durationDays)) };
  });

  add("selm.schedule.update", "Move one 4D activity (start/end day) and persist the override across schedule rebuilds.", {
    type: "object",
    properties: { id: { type: "string" }, startDay: { type: "number" }, endDay: { type: "number" } },
    required: ["id", "startDay", "endDay"],
  }, async (args = {}) => {
    const schedule = runtime.updateScheduleActivity(args.id, args.startDay, args.endDay);
    const el = schedule.elements.find((e) => e.id === args.id);
    return { ok: true, activity: el, schedule };
  });

  add("selm.schedule.link", "Create a deterministic 4D schedule link (external or element activity to one or more element ids); persists to project.artifacts[\"schedule-links\"] and applies scheduleOverrides for linked elements.", {
    type: "object",
    properties: {
      id: { type: "string" }, activityId: { type: "string" },
      elementIds: { type: "array", items: { type: "string" } },
      startDay: { type: "number" }, endDay: { type: "number" }, lagDays: { type: "number" },
      source: { type: "string", enum: ["manual", "import"] },
    },
    required: ["activityId", "elementIds", "startDay", "endDay"],
  }, async (args = {}) => {
    const existing = runtime.scheduleLinks();
    let id = args.id ? String(args.id).trim() : "";
    if (!id) {
      let max = 0;
      for (const l of existing) {
        const m = /^lk_(\d+)$/.exec(String(l.id || ""));
        if (m) max = Math.max(max, Number(m[1]));
      }
      id = "lk_" + String(max + 1).padStart(4, "0");
      while (existing.some((l) => l.id === id)) {
        max += 1;
        id = "lk_" + String(max + 1).padStart(4, "0");
      }
    }
    if (existing.some((l) => l.id === id)) throw new Error("Duplicate link id: " + id);
    const elementIds = Array.isArray(args.elementIds) ? args.elementIds : (args.elementIds === undefined || args.elementIds === null || args.elementIds === "" ? [] : [args.elementIds]);
    const candidate = {
      id,
      activityId: args.activityId,
      elementIds,
      startDay: args.startDay,
      endDay: args.endDay,
      lagDays: args.lagDays,
      source: args.source === "import" ? "import" : "manual",
    };
    const rawNext = [...existing, candidate];
    const schedule = runtime.ensureSchedule();
    const validation = validateScheduleLinks(schedule, rawNext);
    if (!validation.ok) throw new Error(validation.issues.join("; "));
    const res = runtime.applyScheduleLinksState(rawNext);
    const link = res.links.find((l) => l.id === id);
    return {
      ok: true, link, links: res.links, summary: res.summary, applied: res.applied, skipped: res.skipped,
      validation: res.validation, defaults: { ...SCHEDULE_LINK_DEFAULTS }, honestyNotes: SCHEDULE_LINK_HONESTY_NOTES.slice(),
    };
  });

  add("selm.schedule.links", "List deterministic 4D schedule links as summary JSON or CSV (format=summary|csv).", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv"].includes(format)) {
      return { ok: false, error: "Unknown format: " + format, errors: ["Unknown format: " + format], formats: ["summary", "csv"] };
    }
    const schedule = runtime.ensureSchedule();
    const links = runtime.scheduleLinks();
    const summary = scheduleLinkSummary(schedule, links);
    const validation = validateScheduleLinks(schedule, links);
    if (format === "csv") {
      return { ok: validation.ok, format: "csv", csv: scheduleLinkToCSV(schedule, links), validation };
    }
    return {
      ...summary, ok: summary.ok && validation.ok, format: "summary", summary, links, validation,
      defaults: { ...SCHEDULE_LINK_DEFAULTS }, honestyNotes: SCHEDULE_LINK_HONESTY_NOTES.slice(),
    };
  });

  add("selm.schedule.links.clear", "Clear all deterministic 4D schedule links and restore linked element schedule overrides.", {
    type: "object", properties: {},
  }, async () => {
    const res = runtime.clearScheduleLinks();
    return {
      ok: true, cleared: res.cleared, links: res.links, summary: res.summary,
      defaults: { ...SCHEDULE_LINK_DEFAULTS }, honestyNotes: SCHEDULE_LINK_HONESTY_NOTES.slice(),
    };
  });

  add("selm.cost.rates", "Update 5D material rates (IDR per m³) and recompute the cost model.", {
    type: "object",
    properties: { rates: { type: "object" } },
  }, async (args = {}) => {
    const schedule = runtime.ensureSchedule();
    const updated = updateRates(schedule, args.rates || {});
    runtime.project.rates = updated.rates;
    runtime.project.schedule = updated;
    runtime.project.scheduleFingerprint = runtime.designFingerprint();
    return {
      ok: true, rates: updated.rates, totalCost: updated.totalCost, totalCostFormatted: formatIDR(updated.totalCost),
      costByPhase: updated.costByPhase, costByMaterial: updated.costByMaterial, costByType: updated.costByType,
    };
  });

  add("selm.element.update", "Update one element (material, phase, parametric fields, or EVM progress/actualCost 0..1), rebuild its geometry, and recompute the schedule.", {
    type: "object",
    properties: {
      id: { type: "string" }, material: { type: "string" },
      phase: { type: "string", enum: ["sitework", "structure", "envelope", "fitout"] },
      params: { type: "object" },
      progress: { type: "number" },
      actualCost: { type: "number" },
    },
    required: ["id"],
  }, async (args = {}) => {
    const design = runtime.project.design;
    const el = design.elements.find((e) => e.id === args.id);
    if (!el) throw new Error(`Element not found: ${args.id}`);
    let evmChanged = false;
    const evm = runtime.project.evmOverrides || (runtime.project.evmOverrides = {});
    const setEvm = (key, raw) => {
      const v = Number(raw);
      if (!Number.isFinite(v)) throw new Error(`Invalid ${key}: ${raw}`);
      evm[el.id] = { ...(evm[el.id] || {}), [key]: Math.max(0, Math.min(1, v)) };
      evmChanged = true;
    };
    if (args.progress !== undefined) setEvm("progress", args.progress);
    if (args.actualCost !== undefined) setEvm("actualCost", args.actualCost);
    let designChanged = false;
    if (args.material !== undefined) {
      if (!design.materials[args.material]) throw new Error(`Unknown material: ${args.material}`);
      el.material = args.material;
      designChanged = true;
    }
    if (args.phase !== undefined) { el.phase = args.phase; designChanged = true; }
    if (args.params && typeof args.params === "object") {
      el.params = { ...el.params, ...args.params };
      rebuildElementGeometry(design, el);
      designChanged = true;
    }
    if (designChanged) design.version = (design.version || 0) + 1;
    const schedule = designChanged || evmChanged ? runtime.rebuildSchedule() : runtime.ensureSchedule();
    const report = verifyDesign(design);
    const schedEl = schedule.elements.find((e) => e.id === el.id);
    return {
      ok: report.ok,
      element: {
        id: el.id, type: el.type, name: el.name, layer: el.layer, material: el.material, phase: el.phase || null, params: el.params,
        ...(schedEl?.progress !== undefined ? { progress: schedEl.progress } : {}),
        ...(schedEl?.actualCost !== undefined ? { actualCost: schedEl.actualCost } : {}),
      },
      report,
      schedule,
    };
  });


  add("selm.polyhedron.generate", "Generate a verified Archimedean solid — great rhombicosidodecahedron (truncated icosidodecahedron: 120 vertices, 180 edges, 62 faces: 12 decagons + 20 hexagons + 30 squares).", {
    type: "object",
    properties: {
      edge: { type: "number" }, center: { type: "array", items: { type: "number" } }, rotateZ: { type: "number" },
      addToDesign: { type: "boolean" }, material: { type: "string" },
    },
  }, async (args = {}) => {
    const edge = num(args.edge, 1000);
    const center = Array.isArray(args.center) && args.center.length === 3 ? args.center.map((v) => num(v, 0)) : [0, 0, 0];
    const rotateZ = num(args.rotateZ, 0);
    const solid = greatRhombicosidodecahedron({ edge, center, rotateZ });
    const check = verifyArchimedeanSolid(solid, { edge });
    if (!check.ok) return { ok: false, errors: check.errors, stats: solid.stats };
    const result = { ok: true, solid, stats: solid.stats, verified: check };
    if (args.addToDesign) {
      const material = args.material || "glass";
      const el = addElement(runtime.project.design, {
        type: "asset", name: "Great rhombicosidodecahedron", layer: "A-POLYHEDRON", material,
        params: { kind: "polyhedron", edge, center, rotateZ, stats: solid.stats },
        solids: [solid],
      });
      const schedule = runtime.rebuildSchedule();
      const report = verifyDesign(runtime.project.design);
      result.element = { id: el.id, type: el.type, name: el.name, layer: el.layer, material: el.material, params: el.params };
      result.report = report;
      result.schedule = { totalCost: schedule.totalCost, elements: schedule.elements.length };
    }
    return result;
  });

  add("selm.mep.add", "Add an MEP service run (duct, pipe, or conduit) along a 3D path of [x, y, z] points (mm).", {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["duct", "pipe", "conduit"] },
      path: { type: "array", items: { type: "array", items: { type: "number" } } },
      width: { type: "number" }, height: { type: "number" }, diameter: { type: "number" },
      layer: { type: "string" }, material: { type: "string" }, name: { type: "string" },
    },
    required: ["kind", "path"],
  }, async (args = {}) => {
    const kind = args.kind;
    if (!["duct", "pipe", "conduit"].includes(kind)) throw new Error(`Unknown MEP kind: ${kind}`);
    let el;
    if (kind === "duct") {
      el = ductRun({ path: args.path, width: num(args.width, 400), height: num(args.height, 300), layer: args.layer || "M-HVAC", material: args.material || "steel", name: args.name });
    } else if (kind === "pipe") {
      el = pipeRun({ path: args.path, diameter: num(args.diameter, 100), layer: args.layer || "M-PLUMB", material: args.material || "steel", name: args.name });
    } else {
      el = conduitRun({ path: args.path, diameter: num(args.diameter, 25), layer: args.layer || "M-ELEC", material: args.material || "steel", name: args.name });
    }
    ensureMepLayers(runtime.project.design);
    const added = addElement(runtime.project.design, el);
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    const schedEl = schedule.elements.find((e) => e.id === added.id);
    return {
      ok: report.ok,
      element: { id: added.id, type: added.type, name: added.name, layer: added.layer, material: added.material, params: added.params, solids: added.solids.length },
      cost: schedEl?.cost ?? 0,
      report,
    };
  });

  add("selm.mep.auto", "Auto-route MEP services (HVAC duct, plumbing pipe, electrical conduit, fire main) through the current design bounding box.", {
    type: "object",
    properties: { spacing: { type: "number" } },
  }, async (args = {}) => {
    const layout = autoMepLayout(runtime.project.design, { spacing: num(args.spacing, 600) });
    ensureMepLayers(runtime.project.design);
    const added = layout.map((el) => addElement(runtime.project.design, el));
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    const ids = added.map((e) => e.id);
    return {
      ok: report.ok,
      count: added.length,
      elements: ids,
      cost: schedule.elements.filter((e) => ids.includes(e.id)).reduce((s, e) => s + e.cost, 0),
      report,
    };
  });

  add("selm.temp.add", "Add temporary works (scaffold run, tower crane blockout, site cabin, or hoarding) to the design.", {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["scaffold", "crane", "cabin", "hoarding"] },
      at: { type: "array", items: { type: "number" } },
      length: { type: "number" }, height: { type: "number" }, bay: { type: "number" }, depth: { type: "number" },
      jib: { type: "number" }, mast: { type: "number" }, w: { type: "number" }, d: { type: "number" }, h: { type: "number" },
      thickness: { type: "number" }, cabinKind: { type: "string", enum: ["cabin", "toilet", "store", "office"] },
      layer: { type: "string" }, material: { type: "string" }, name: { type: "string" },
    },
    required: ["kind"],
  }, async (args = {}) => {
    const kind = args.kind;
    if (!["scaffold", "crane", "cabin", "hoarding"].includes(kind)) throw new Error(`Unknown temporary works kind: ${kind}`);
    const at = Array.isArray(args.at) ? args.at : [0, 0, 0];
    const material = args.material || (kind === "hoarding" ? "wood" : "steel");
    let el;
    if (kind === "scaffold") {
      el = scaffoldRun({ at, length: num(args.length, 6000), height: num(args.height, 2000), bay: num(args.bay, 2000), depth: num(args.depth, 1000), material, layer: args.layer || "T-SCAF", name: args.name });
    } else if (kind === "crane") {
      el = crane({ at, height: num(args.height, 8000), jib: num(args.jib, 6000), mast: num(args.mast, 300), material, layer: args.layer || "T-CRANE", name: args.name });
    } else if (kind === "cabin") {
      el = siteCabin({ at, w: num(args.w, 2400), d: num(args.d, 6000), h: num(args.h, 2400), kind: args.cabinKind || "cabin", material, layer: args.layer || "T-CABIN", name: args.name });
    } else {
      el = hoardingRun({ at, length: num(args.length, 10000), height: num(args.height, 2000), thickness: num(args.thickness, 50), material, layer: args.layer || "T-HOARD", name: args.name });
    }
    ensureTempLayers(runtime.project.design);
    const added = addElement(runtime.project.design, el);
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    const schedEl = schedule.elements.find((e) => e.id === added.id);
    return {
      ok: report.ok,
      element: { id: added.id, type: added.type, name: added.name, layer: added.layer, material: added.material, params: added.params, solids: added.solids.length },
      cost: schedEl?.cost ?? 0,
      report,
    };
  });

  add("selm.temp.auto", "Auto-layout temporary works around the design bounding box (hoarding, crane, store + toilet cabins, 2 scaffold runs).", {
    type: "object",
    properties: { bay: { type: "number" } },
  }, async (args = {}) => {
    const layout = autoTempLayout(runtime.project.design, { bay: num(args.bay, 2000) });
    ensureTempLayers(runtime.project.design);
    const added = layout.map((el) => addElement(runtime.project.design, el));
    const schedule = runtime.rebuildSchedule();
    const report = verifyDesign(runtime.project.design);
    const ids = added.map((e) => e.id);
    return {
      ok: report.ok,
      count: added.length,
      elements: ids,
      cost: schedule.elements.filter((e) => ids.includes(e.id)).reduce((s, e) => s + e.cost, 0),
      report,
    };
  });

  add("selm.stress.analyze", "Analyze a beam (bending stress, safety factor, deflection) or column (axial stress, Euler buckling, safety factor) element with deterministic 1D formulas.", {
    type: "object",
    properties: {
      id: { type: "string" }, loadN: { type: "number" }, loadType: { type: "string", enum: ["point", "udl"] },
      kFactor: { type: "number" }, sfMin: { type: "number" }, bfMin: { type: "number" },
    },
    required: ["id"],
  }, async (args = {}) => {
    const el = runtime.project.design.elements.find((e) => e.id === args.id);
    if (!el) return { ok: false, errors: [`Element not found: ${args.id}`] };
    const result = analyzeElement(el, {
      loadN: num(args.loadN, 5000),
      loadType: args.loadType || "point",
      kFactor: num(args.kFactor, 1),
      sfMin: num(args.sfMin, 1.5),
      bfMin: num(args.bfMin, 2),
    });
    return { ...result, element: { id: el.id, name: el.name, type: el.type } };
  });

  add("selm.stress.report", "Analyze all beam and column elements in the design with a deterministic default load (5000 N unless loadN given).", {
    type: "object",
    properties: {
      loadN: { type: "number" }, loadType: { type: "string", enum: ["point", "udl"] },
      kFactor: { type: "number" }, sfMin: { type: "number" }, bfMin: { type: "number" },
    },
  }, async (args = {}) => stressReport(runtime.project.design, {
    loadN: num(args.loadN, 5000),
    loadType: args.loadType || "point",
    kFactor: num(args.kFactor, 1),
    sfMin: num(args.sfMin, 1.5),
    bfMin: num(args.bfMin, 2),
  }));

  add("selm.flood.analyze", "Static rational-method flood/drainage analysis: surface runoff coefficients, rainfall volume, runoff, peak flow (L/s), infiltration, required drain capacity, storage and ponding depth.", {
    type: "object",
    properties: {
      rainfallMmPerHour: { type: "number" }, durationMin: { type: "number" },
      infiltrationMmPerHour: { type: "number" }, drainCapacityLps: { type: "number" },
      event: { type: "string", enum: Object.keys(RAINFALL_EVENTS) },
    },
  }, async (args = {}) => floodAnalysis(runtime.project.design, args));

  add("selm.flood.report", "Flood/drainage report across all deterministic rainfall events (2yr, 5yr, 10yr, 100yr) with worst case and failing events.", {
    type: "object",
    properties: {
      infiltrationMmPerHour: { type: "number" }, drainCapacityLps: { type: "number" },
    },
  }, async (args = {}) => {
    const results = Object.keys(RAINFALL_EVENTS).map((name) => ({
      event: name,
      ...floodAnalysis(runtime.project.design, { ...args, event: name }),
    }));
    const failing = results.filter((r) => !r.ok || r.pass === false);
    const worst = results.reduce((best, r) => ((r.peakFlowLps ?? -1) > (best.peakFlowLps ?? -1) ? r : best), results[0]);
    return { ok: results.every((r) => r.ok), results, worst, failing };
  });

  add("selm.schedule.import", "Import a schedule from MS Project/ProjectLibre MSPDI XML, CSV/TSV, or XLSX (first sheet, cached values) into scheduleOverrides + evmOverrides; unmatched rows become external activities.", {
    type: "object",
    properties: {
      kind: { type: "string", enum: ["mspdi-xml", "csv", "xlsx"] },
      content: { type: "string" },
      dryRun: { type: "boolean" },
      extendDuration: { type: "boolean" },
      defaultPhase: { type: "string" },
    },
    required: ["kind", "content"],
  }, async (args = {}) => {
    const schedule = runtime.ensureSchedule();
    const rows = parseImport(args.kind, args.content, { startDate: schedule.startDate });
    const { report, schedule: next } = applyImport(runtime, rows, {
      kind: String(args.kind || "").trim().toLowerCase(),
      dryRun: args.dryRun === true,
      extendDuration: args.extendDuration !== false,
      defaultPhase: args.defaultPhase || "fitout",
    });
    return { ok: true, report, schedule: next || runtime.ensureSchedule() };
  });

  add("selm.schedule.export-template", "Export a CSV template (id,name,start,finish,cost,percentcomplete) from the first schedule activities for import.", {
    type: "object",
    properties: { limit: { type: "number" } },
  }, async (args = {}) => {
    const schedule = runtime.ensureSchedule();
    return { ok: true, filename: "selm-schedule-template.csv", csv: scheduleTemplateCSV(schedule, num(args.limit, 5)) };
  });

  add("selm.bid.build", "Build a deterministic bid proposal / pitch deck data from the current schedule, takeoff, NRM1, cash flow and EVM.", {
    type: "object",
    properties: { marginPct: { type: "number" }, options: { type: "array" }, projectName: { type: "string" }, evmDay: { type: "number" } },
  }, async (args = {}) => bidToJSON(bidForRuntime(runtime, args)));

  add("selm.bid.deck", "Generate the standalone interactive HTML bid proposal / pitch deck (10 slides) and save it as an artifact.", {
    type: "object",
    properties: { marginPct: { type: "number" }, options: { type: "array" }, projectName: { type: "string" }, evmDay: { type: "number" } },
  }, async (args = {}) => {
    const proposal = bidForRuntime(runtime, args);
    const html = bidToHTML(proposal, { title: `${proposal.headline.projectName} — Bid Proposal` });
    const path = await writeArtifact(runtime, "bid", html, "html");
    runtime.setArtifact("bid.html", { path, bytes: Buffer.byteLength(html), ext: "html", hash: proposal.hash });
    return { ok: true, htmlLength: html.length, hash: proposal.hash, path };
  });

  add("selm.briefing.build", "Build a deterministic 40-second driver briefing (8 scenes x 5s, 2D SVG map, narration, printable gate pass) from the current design, schedule, takeoff, temporary works and EVM.", {
    type: "object",
    properties: { day: { type: "number" }, scenes: { type: "array" } },
  }, async (args = {}) => briefingForRuntime(runtime, args));

  add("selm.briefing.gatepass", "Build the printable site gate pass (access from hoarding, lift from crane, facilities, PPE, deterministic ref) from the current design and schedule.", {
    type: "object",
    properties: {},
  }, async () => gatePassForRuntime(runtime));

  add("selm.landing.build", "Build a deterministic property landing page (building, unit, used materials, upgrade packs with indicative pricing, step-inside anchor) from the current design, takeoff and schedule.", {
    type: "object",
    properties: { selected: { type: "array" } },
  }, async (args = {}) => landingForRuntime(runtime, args));

  add("selm.landing.apply", "Apply an upgrade pack by id (writes material via applyMaterial, rebuilds schedule, returns landing data).", {
    type: "object",
    properties: { id: { type: "string" } },
    required: ["id"],
  }, async (args = {}) => {
    const result = applyUpgradeForRuntime(runtime, args.id);
    if (!result.ok) return result;
    return { ...result, landing: landingForRuntime(runtime, { selected: args.selected }) };
  });

  add("selm.critic.run", "Run the deterministic per-room render critic (area, aspect, sunlight grid, openings, label; score/verdict/problems). Optional id for one room and rounds 1..3.", {
    type: "object",
    properties: { id: { type: "string" }, rounds: { type: "number" } },
  }, async (args = {}) => {
    const design = runtime.project.design;
    const hasRounds = args.rounds !== undefined && args.rounds !== null && args.rounds !== "";
    let res;
    if (hasRounds) {
      const n = Number(args.rounds);
      if (!Number.isInteger(n) || n < 1 || n > CRITIC_THRESHOLDS.MAX_ROUNDS) {
        return { ok: false, errors: [`rounds must be an integer 1..${CRITIC_THRESHOLDS.MAX_ROUNDS}`] };
      }
      const series = criticRounds(design, { rounds: n });
      if (!series.ok) return { ok: false, error: series.error, errors: [series.error] };
      res = { ...series.final, rounds: series.rounds };
    } else {
      res = critiqueDesign(design);
      if (!res.ok) return { ok: false, error: res.error, errors: [res.error] };
    }
    const id = args.id !== undefined && args.id !== null ? String(args.id).trim() : "";
    if (!id) return res;
    const found = res.rooms.find((r) => r.id === id || r.name === id);
    if (!found) return { ok: false, errors: [`Unknown room: ${id}`] };
    return {
      ...res,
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
  });

  add("selm.critic.report", "Run the deterministic per-room render critic across all rooms and return the full report (scores, verdicts, problems, totals).", {
    type: "object",
    properties: {},
  }, async () => {
    const res = critiqueDesign(runtime.project.design);
    return res.ok ? res : { ok: false, error: res.error, errors: [res.error] };
  });

  add("selm.walkthrough.build", "Build the deterministic JS first-person walkthrough (2D raycaster segments, rooms, spawn, auto tour) and save the standalone HTML artifact.", {
    type: "object",
    properties: {},
  }, async () => {
    const walk = buildWalkthrough(runtime.project.design);
    if (!walk.ok) return { ok: false, error: walk.error, errors: [walk.error] };
    const html = walkthroughToHTML(walk);
    const path = await writeArtifact(runtime, "walkthrough", html, "html");
    runtime.setArtifact("walkthrough.html", { path, bytes: Buffer.byteLength(html), ext: "html", hash: walk.hash });
    return {
      ok: true,
      segmentCounts: walk.segmentCounts,
      spawn: walk.spawn,
      doors: walk.doors,
      rooms: walk.rooms.length,
      hash: walk.hash,
      htmlLength: html.length,
      path,
    };
  });

  add("selm.walkthrough.cast", "Cast a single ray or a fan of rays from a pose in the JS walkthrough (2D collider segments incl. doors).", {
    type: "object",
    properties: { x: { type: "number" }, y: { type: "number" }, yawDeg: { type: "number" }, rayCount: { type: "number" } },
  }, async (args = {}) => {
    const walk = buildWalkthrough(runtime.project.design);
    if (!walk.ok) return { ok: false, error: walk.error, errors: [walk.error] };
    const pose = { x: Number(args.x ?? walk.spawn.x), y: Number(args.y ?? walk.spawn.y), yawDeg: Number(args.yawDeg ?? 0) };
    const hit = castRay(walk, pose);
    const hasRays = args.rayCount !== undefined && args.rayCount !== null && args.rayCount !== "";
    const rays = hasRays ? castRays(walk, pose, { rayCount: Number(args.rayCount) }) : [];
    return { ok: true, pose, hit, rays, rayCount: rays.length, defaults: { ...WALK_DEFAULTS } };
  });

  add("selm.texture.pbr", "Build procedural PBR material swatches (64x64 PNG), env maps (64x32 PNG) and MTL for the 11 SELM materials.", {
    type: "object",
    properties: { name: { type: "string" }, preset: { type: "string" }, format: { type: "string", enum: ["summary", "png", "mtl"] } },
  }, async (args = {}) => {
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "png", "mtl"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`] };
    }
    if (format === "summary") {
      const summary = pbrSummary(runtime.project.design);
      return { ok: true, format, ...summary, envPresets: Object.keys(ENV_PRESETS).length, patterns: { ...TEXTURE_PATTERNS } };
    }
    if (format === "mtl") {
      const mtl = materialsMTL();
      return { ok: true, format, text: mtl.text, materials: mtl.materials, hash: mtl.hash };
    }
    if (args.preset) {
      const env = envMap(String(args.preset));
      if (env.ok === false) return { ok: false, error: env.error, errors: [env.error] };
      return { ok: true, format, preset: env.preset, width: env.width, height: env.height, bytes: env.bytes, hash: env.hash, pngBase64: env.png.toString("base64") };
    }
    const name = args.name ? String(args.name) : "brick";
    const tile = textureTile(name);
    if (tile.ok === false) return { ok: false, error: tile.error, errors: [tile.error] };
    return { ok: true, format, name: tile.name, width: tile.width, height: tile.height, bytes: tile.bytes, hash: tile.hash, pngBase64: tile.png.toString("base64") };
  });

  add("selm.bricks.build", "Build the deterministic brick-by-brick model (running bond grid, 240x60 mm bricks with 10 mm joints) as summary, CSV or capped OBJ.", {
    type: "object",
    properties: { format: { type: "string", enum: ["summary", "csv", "obj"] }, limit: { type: "number" } },
  }, async (args = {}) => {
    const design = runtime.project.design;
    if (!design.elements.some((e) => e.type === "wall")) {
      return { ok: false, error: "No walls in design", errors: ["No walls in design"] };
    }
    const format = args.format ? String(args.format).toLowerCase() : "summary";
    if (!["summary", "csv", "obj"].includes(format)) {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`] };
    }
    const summary = bricksSummary(design);
    if (format === "summary") return { ok: true, format, ...summary, spec: { ...BRICK_SPEC } };
    if (format === "csv") return { ok: true, format, ...summary, text: bricksToCSV(design) };
    const limitRaw = args.limit === undefined || args.limit === null || args.limit === "" ? BRICK_EXPORT_LIMIT : Number(args.limit);
    const obj = bricksToOBJ(design, { limit: Number.isFinite(limitRaw) && limitRaw > 0 ? limitRaw : BRICK_EXPORT_LIMIT });
    return {
      ok: true,
      format,
      ...summary,
      bricks: obj.bricks,
      vertices: obj.vertices,
      faces: obj.faces,
      triangles: obj.triangles,
      capped: obj.capped,
      hash: obj.hash,
      text: obj.text,
    };
  });

  add("selm.viz.build", "Build the deterministic Remotion-style data viz (3 scenes, 360 SVG frames) and save the standalone HTML player artifact.", {
    type: "object",
    properties: { frame: { type: "number" } },
  }, async (args = {}) => {
    const viz = buildDataViz(runtime.ensureSchedule());
    if (!viz.ok) return { ok: false, error: viz.error, errors: [viz.error] };
    const html = vizToHTML(viz);
    const path = await writeArtifact(runtime, "data-viz", html, "html");
    runtime.setArtifact("data-viz.html", { path, bytes: Buffer.byteLength(html), ext: "html", hash: viz.meta.hash });
    const out = {
      ok: true,
      hash: viz.meta.hash,
      frames: viz.timeline.frames,
      scenes: viz.timeline.scenes.map((s) => s.id),
      path,
      artifact: "data-viz.html",
      htmlLength: html.length,
      meta: viz.meta,
      timeline: viz.timeline,
    };
    if (args.frame !== undefined && args.frame !== null && args.frame !== "") {
      const frame = Number(args.frame);
      if (!Number.isInteger(frame) || frame < 0 || frame >= viz.timeline.frames) {
        return { ok: false, error: "frame must be an integer 0..359", errors: ["frame must be an integer 0..359"] };
      }
      out.frame = frame;
      out.scene = vizFrame(viz, frame).scene;
      out.svg = vizToSVG(viz, { frame });
    }
    return out;
  });

  add("selm.viz.frame", "Render one deterministic data viz frame (0..359) as a standalone SVG string.", {
    type: "object",
    properties: { frame: { type: "number" } },
    required: ["frame"],
  }, async (args = {}) => {
    const viz = buildDataViz(runtime.ensureSchedule());
    if (!viz.ok) return { ok: false, error: viz.error, errors: [viz.error] };
    const frame = Number(args.frame);
    if (!Number.isInteger(frame) || frame < 0 || frame >= viz.timeline.frames) {
      return { ok: false, error: "frame must be an integer 0..359", errors: ["frame must be an integer 0..359"] };
    }
    const map = vizFrame(viz, frame);
    const svg = vizToSVG(viz, { frame });
    return { ok: true, frame, scene: map.scene, localFrame: map.localFrame, t: map.t, svg, bytes: svg.length, hash: viz.meta.hash, defaults: { ...VIZ_DEFAULTS } };
  });

  add("selm.export.model", "Export the design as a 3D model in JS: glb, obj (+mtl), stl (ascii or binary), ifc4, step (AP214 faceted) or 3mf; without format returns the export summary only.", {
    type: "object",
    properties: { format: { type: "string", enum: [...MODEL_FORMATS, "mtl"] }, scale: { type: "number" }, binary: { type: "boolean" }, psets: { type: "boolean" }, summary: { type: "boolean" }, sheet: { type: "string" }, pages: { type: "array", items: { type: "string" } } },
  }, async (args = {}) => {
    const design = runtime.project.design;
    if (!design.elements.length) return { ok: false, error: "No elements in design", errors: ["No elements in design"] };
    const summary = exportSummary(design);
    const format = args.format ? String(args.format).toLowerCase() : "";
    if (!format) return { ok: true, format: null, summary, hash: summary.hash };
    if (!MODEL_FORMATS.includes(format) && format !== "mtl") {
      return { ok: false, error: `Unknown format: ${format}`, errors: [`Unknown format: ${format}`], formats: MODEL_FORMATS };
    }
    const meshes = modelMeshes(design);
    if (format === "glb") {
      const scale = num(args.scale, 0.001);
      const glb = meshToGLB(meshes, { scale: Number.isFinite(scale) && scale > 0 ? scale : 0.001 });
      return { ok: true, format, bytes: Buffer.from(glb.bytes).toString("base64"), bytesLength: glb.bytes.length, bufferBytes: glb.bufferBytes, nodes: glb.nodes, primitives: glb.primitives, summary, hash: glb.hash };
    }
    if (format === "obj" || format === "mtl") {
      const obj = meshToOBJ(meshes);
      if (format === "mtl") return { ok: true, format, text: obj.mtl, summary, hash: obj.hash };
      return { ok: true, format, text: obj.obj, mtl: obj.mtl, vertices: obj.vertices, faces: obj.faces, triangles: obj.triangles, objects: obj.objects, summary, hash: obj.hash };
    }
    if (format === "stl") {
      const binary = Boolean(args.binary);
      const stl = meshToSTL(meshes, { binary });
      if (binary) return { ok: true, format, binary: true, bytes: Buffer.from(stl.bytes).toString("base64"), bytesLength: stl.bytes.length, triangles: stl.triangles, summary, hash: stl.hash };
      return { ok: true, format, binary: false, text: stl.text, triangles: stl.triangles, summary, hash: stl.hash };
    }
    if (format === "step") {
      const step = meshToSTEP(meshes);
      return { ok: true, format, text: step.text, solids: step.solids, faces: step.faces, vertices: step.vertices, entities: step.entities, bytesLength: Buffer.byteLength(step.text, "utf8"), summary, hash: step.hash };
    }
    if (format === "3mf") {
      const tf3 = meshTo3MF(meshes);
      return { ok: true, format, bytes: Buffer.from(tf3.bytes).toString("base64"), bytesLength: tf3.bytes.length, objects: tf3.objects, vertices: tf3.vertices, triangles: tf3.triangles, summary, hash: tf3.hash };
    }
    if (format === "pdf") {
      const opts = {};
      if (args.sheet !== undefined) opts.sheet = args.sheet;
      if (args.pages !== undefined) opts.pages = args.pages;
      const pdf = designToPDF(design, opts);
      if (!pdf.ok) return { ok: false, error: pdf.error, errors: [pdf.error] };
      return { ok: true, format, bytes: Buffer.from(pdf.bytes).toString("base64"), bytesLength: pdf.bytesLength, pages: pdf.pages, pageKeys: pdf.pageKeys, sheet: pdf.sheet, filename: pdf.filename, summary, hash: pdf.hash };
    }
    const ifc = meshToIFC(meshes, { psets: args.psets === true });
    return { ok: true, format, text: ifc.text, counts: ifc.counts, summary, hash: ifc.hash };
  });

  add("selm.takeoff.build", "Build deterministic quantity takeoff + BOM/cut list with review flags and confidence.", { type: "object", properties: {} }, async () => {
    const schedule = runtime.ensureSchedule();
    const takeoff = buildTakeoff(runtime.project.design, schedule);
    const bom = buildBOM(runtime.project.design, schedule);
    return { ok: true, takeoff, bom };
  });

  add("selm.cashflow.build", "Build 4D Gantt activities and 5D cash-flow S-curve from the schedule.", { type: "object", properties: { buckets: { type: "number" } } }, async (args = {}) => {
    const schedule = runtime.ensureSchedule();
    const cashflow = buildCashFlow(schedule, { buckets: num(args.buckets, 12) });
    const gantt = buildGantt(schedule);
    return { ok: true, cashflow, gantt };
  });

  add("selm.sheets.generate", "Generate the deterministic construction sheet pack (cover, floor plan, roof plan, elevations, takeoff, BOM) as SVG + HTML.", { type: "object", properties: {} }, async () => {
    const schedule = runtime.ensureSchedule();
    const res = generateSheets(runtime.project.design, schedule);
    for (const s of res.sheets) await writeArtifact(runtime, `sheet-${s.id}`, s.svg, "svg");
    const htmlPath = await writeArtifact(runtime, "sheets", res.html, "html");
    runtime.setArtifact("sheets", { path: htmlPath, sheets: res.sheets.map((s) => ({ id: s.id, title: s.title })), bytes: Buffer.byteLength(res.html) });
    return { ok: true, sheets: res.sheets.map((s) => ({ id: s.id, title: s.title, bytes: Buffer.byteLength(s.svg) })), html: htmlPath, bytes: Buffer.byteLength(res.html) };
  });

  add("selm.autocad.accoreconsole", "Run AutoCAD accoreconsole headless with a drawing and script (batch DWG/DXF processing).", {
    type: "object",
    properties: { dwg: { type: "string" }, script: { type: "string" }, timeout: { type: "number" } },
  }, async (args = {}) => accoreConsoleRun({ dwg: args.dwg, script: args.script, timeout: num(args.timeout, 60000) }));

  return tools;
}
