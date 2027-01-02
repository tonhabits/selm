import { solidVolume, solidToTriangles } from "./solids.js";
import { polygonArea } from "./math.js";
import { elementCost, phaseForElement, DEFAULT_RATES } from "./schedule.js";
import { DESIGN_STAMP } from "./design-graph.js";

function triArea(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  return Math.hypot(cx, cy, cz) / 2;
}

export function elementTakeoff(el) {
  const p = el.params || {};
  const solids = el.solids || [];
  let volumeMm3 = 0, surfaceMm2 = 0;
  for (const s of solids) {
    volumeMm3 += solidVolume(s);
    for (const t of solidToTriangles(s)) surfaceMm2 += triArea(t[0], t[1], t[2]);
  }
  const volumeM3 = volumeMm3 / 1e9;
  const surfaceM2 = surfaceMm2 / 1e6;
  let floorAreaM2 = 0, wallAreaM2 = 0, roofAreaM2 = 0, roadAreaM2 = 0, openings = 0, openingAreaM2 = 0;
  if (el.type === "floor" && p.polygon) floorAreaM2 = polygonArea(p.polygon) / 1e6;
  if (el.type === "wall") {
    const L = p.length || 0, H = p.height || 0;
    let oa = 0;
    for (const o of p.openings || []) { oa += (o.width || 0) * (o.height || 0); openings++; }
    openingAreaM2 = oa / 1e6;
    wallAreaM2 = Math.max(0, (2 * L * H - 2 * oa) / 1e6);
  }
  if (el.type === "roof") {
    const plan = ((p.w || 0) + 2 * (p.overhang || 0)) * ((p.d || 0) + 2 * (p.overhang || 0));
    const slope = p.type === "flat" ? 1 : 1 / Math.max(0.2, Math.cos((p.pitch || 0) * Math.PI / 180));
    roofAreaM2 = (plan * slope) / 1e6;
  }
  if (el.type === "road") {
    const cl = p.centerline || [];
    let len = 0;
    for (let i = 0; i < cl.length - 1; i++) len += Math.hypot(cl[i + 1].x - cl[i].x, cl[i + 1].y - cl[i].y);
    roadAreaM2 = (len * (p.width || 0)) / 1e6;
  }
  const isConcrete = el.material === "concrete" || ["column", "beam", "stair"].includes(el.type);
  const concreteM3 = isConcrete ? volumeM3 : 0;
  const bricks = el.type === "wall" && el.material === "brick" ? Math.ceil(wallAreaM2 / 0.0231) : 0;
  const formworkM2 = concreteM3 > 0 ? surfaceM2 * 0.82 : 0;
  const rebarKg = concreteM3 * 100;
  const paintM2 = wallAreaM2 + floorAreaM2;
  return {
    id: el.id, type: el.type, name: el.name, layer: el.layer, material: el.material || null,
    phase: phaseForElement(el), count: 1,
    volumeM3: Number(volumeM3.toFixed(4)), surfaceM2: Number(surfaceM2.toFixed(3)),
    floorAreaM2: Number(floorAreaM2.toFixed(3)), wallAreaM2: Number(wallAreaM2.toFixed(3)),
    roofAreaM2: Number(roofAreaM2.toFixed(3)), roadAreaM2: Number(roadAreaM2.toFixed(3)),
    openings, openingAreaM2: Number(openingAreaM2.toFixed(3)),
    concreteM3: Number(concreteM3.toFixed(4)), bricks,
    formworkM2: Number(formworkM2.toFixed(3)), rebarKg: Number(rebarKg.toFixed(2)),
    paintM2: Number(paintM2.toFixed(3)),
  };
}

export function computeTakeoff(design, { rates = DEFAULT_RATES } = {}) {
  const rows = [];
  for (const el of design.elements || []) {
    if (el.type === "sunlight") continue;
    const row = elementTakeoff(el);
    row.costIDR = elementCost(el, { ...DEFAULT_RATES, ...rates });
    rows.push(row);
  }
  const totals = {
    elements: rows.length,
    volumeM3: 0, surfaceM2: 0, floorAreaM2: 0, wallAreaM2: 0, roofAreaM2: 0, roadAreaM2: 0,
    openings: 0, openingAreaM2: 0, concreteM3: 0, bricks: 0, formworkM2: 0, rebarKg: 0, paintM2: 0, costIDR: 0,
  };
  const byType = {}, byMaterial = {}, byPhase = {};
  for (const r of rows) {
    for (const k of ["volumeM3", "surfaceM2", "floorAreaM2", "wallAreaM2", "roofAreaM2", "roadAreaM2", "openings", "openingAreaM2", "concreteM3", "bricks", "formworkM2", "rebarKg", "paintM2", "costIDR"]) totals[k] += r[k] || 0;
    const add = (bucket, key) => {
      if (!bucket[key]) bucket[key] = { count: 0, volumeM3: 0, areaM2: 0, costIDR: 0 };
      bucket[key].count++;
      bucket[key].volumeM3 += r.volumeM3;
      bucket[key].areaM2 += r.floorAreaM2 + r.wallAreaM2 + r.roofAreaM2 + r.roadAreaM2;
      bucket[key].costIDR += r.costIDR;
    };
    add(byType, r.type);
    add(byMaterial, r.material || "none");
    add(byPhase, r.phase);
  }
  for (const k of Object.keys(totals)) if (typeof totals[k] === "number" && !Number.isInteger(totals[k])) totals[k] = Number(totals[k].toFixed(3));
  for (const bucket of [byType, byMaterial, byPhase]) {
    for (const v of Object.values(bucket)) {
      v.volumeM3 = Number(v.volumeM3.toFixed(3));
      v.areaM2 = Number(v.areaM2.toFixed(3));
    }
  }
  return { rows, totals, byType, byMaterial, byPhase, generatedAt: DESIGN_STAMP };
}

export function takeoffCSV(design, opts = {}) {
  const t = computeTakeoff(design, opts);
  const cols = ["id", "type", "name", "layer", "material", "phase", "count", "volumeM3", "surfaceM2", "floorAreaM2", "wallAreaM2", "roofAreaM2", "roadAreaM2", "openings", "concreteM3", "bricks", "formworkM2", "rebarKg", "paintM2", "costIDR"];
  const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [cols.join(",")];
  for (const r of t.rows) lines.push(cols.map((c) => esc(r[c])).join(","));
  lines.push(cols.map((c) => esc(c === "id" ? "TOTAL" : c === "type" ? "" : c === "name" ? "" : c === "layer" ? "" : c === "material" ? "" : c === "phase" ? "" : c === "count" ? t.totals.elements : t.totals[c])).join(","));
  return lines.join("\n");
}
