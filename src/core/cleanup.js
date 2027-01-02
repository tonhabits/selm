import { polygonArea } from "./math.js";
import { addElement } from "./design-graph.js";
import { makeFloor } from "./geometry.js";
import { LOOSE_ELEMENT_TYPES, polylineIsClosed, repairLooseElement } from "./loose-geometry.js";

export function cleanupDesign(design) {
  const report = { removedDuplicates: 0, removedInvalid: 0, removedOpenings: 0, purgedLayers: 0, purgedMaterials: 0, looseRepaired: 0, looseHealed: 0, looseIssues: [] };
  const seen = new Set();
  const kept = [];
  for (const el of design.elements) {
    if (el.type === "wall") {
      const p = el.params;
      if (!(p.length > 0) || !(p.thickness > 0) || !(p.height > 0)) { report.removedInvalid++; continue; }
      const before = (p.openings || []).length;
      p.openings = (p.openings || []).filter((o) => o.width > 0 && o.offset >= -0.01 && o.offset + o.width <= p.length + 0.01);
      report.removedOpenings += before - p.openings.length;
    }
    if (el.type === "floor" && el.params?.polygon && polygonArea(el.params.polygon) <= 0) {
      report.removedInvalid++;
      continue;
    }
    if (LOOSE_ELEMENT_TYPES.includes(el.type)) {
      const res = repairLooseElement(el);
      if (res.removed) { report.removedInvalid++; continue; }
      if (res.repaired) report.looseRepaired++;
      if (res.healed) report.looseHealed += res.healed;
      if (res.issues?.length) report.looseIssues.push({ id: el.id, issues: res.issues });
    }
    const sig = `${el.type}|${JSON.stringify(el.params)}|${el.layer}|${el.material}`;
    if (seen.has(sig) && !["label", "sunlight"].includes(el.type)) { report.removedDuplicates++; continue; }
    seen.add(sig);
    kept.push(el);
  }
  design.elements = kept;
  const usedLayers = new Set(design.elements.map((e) => e.layer));
  for (const layer of Object.keys(design.layers || {})) {
    if (!usedLayers.has(layer) && layer !== "0") { delete design.layers[layer]; report.purgedLayers++; }
  }
  const usedMats = new Set(design.elements.map((e) => e.material).filter(Boolean));
  for (const m of Object.keys(design.materials || {})) {
    if (!usedMats.has(m)) { delete design.materials[m]; report.purgedMaterials++; }
  }
  design.version++;
  return { design, report };
}

export function makeFacesFromDesign(design) {
  const createdIds = [];
  const issues = [];
  let open = 0, closed = 0, skippedOpen = 0, skippedInvalid = 0;
  const polylines = design.elements.filter((e) => e.type === "polyline");
  for (const pl of polylines) {
    const raw = pl.params?.points;
    if (!Array.isArray(raw) || raw.length < 2) { skippedInvalid++; issues.push(`${pl.id}: invalid-polyline`); continue; }
    const pts = raw.map((p) => (Array.isArray(p) && p.length >= 2 && Number.isFinite(Number(p[0])) && Number.isFinite(Number(p[1])) ? [Number(p[0]), Number(p[1])] : null));
    if (pts.some((p) => !p)) { skippedInvalid++; issues.push(`${pl.id}: invalid-polyline`); continue; }
    if (!polylineIsClosed(pl)) { open++; skippedOpen++; continue; }
    closed++;
    let poly = pts;
    const first = poly[0], last = poly[poly.length - 1];
    if (Math.hypot(first[0] - last[0], first[1] - last[1]) <= 1) poly = poly.slice(0, -1);
    const uniq = [];
    for (const p of poly) {
      if (!uniq.length || Math.hypot(p[0] - uniq[uniq.length - 1][0], p[1] - uniq[uniq.length - 1][1]) > 1e-9) uniq.push(p);
    }
    const area = polygonArea(uniq);
    if (uniq.length < 3 || !(area > 0)) { skippedInvalid++; issues.push(`${pl.id}: degenerate-polyline`); continue; }
    const floor = makeFloor({ polygon: uniq, thickness: 100, z: 0, material: pl.material || "concrete", layer: pl.layer || "A-FLOOR", name: `Face ${pl.name}` });
    const el = addElement(design, floor);
    createdIds.push(el.id);
  }
  const created = createdIds.length;
  return { design, created, createdIds, open, closed, skippedOpen, skippedInvalid, issues, report: { created, open, closed, skippedOpen, skippedInvalid, issues } };
}

export function selectElements(design, query = {}) {
  const { type, layer, material, nameIncludes, minArea, maxArea, id, limit = 500 } = query;
  const out = [];
  for (const el of design.elements) {
    if (type && el.type !== type) continue;
    if (layer && el.layer !== layer) continue;
    if (material && el.material !== material) continue;
    if (nameIncludes && !(el.name || "").toLowerCase().includes(String(nameIncludes).toLowerCase())) continue;
    if (id && el.id !== id) continue;
    if (minArea !== undefined || maxArea !== undefined) {
      const area = el.params?.polygon ? polygonArea(el.params.polygon) : (el.params?.room ? el.params.room.w * el.params.room.h : 0);
      if (minArea !== undefined && area < minArea) continue;
      if (maxArea !== undefined && area > maxArea) continue;
    }
    out.push(el);
    if (out.length >= limit) break;
  }
  return out;
}
