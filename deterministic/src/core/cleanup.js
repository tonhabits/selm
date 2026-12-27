import { polygonArea } from "./math.js";
import { addElement } from "./design-graph.js";
import { makeFloor } from "./geometry.js";

export function cleanupDesign(design) {
  const report = { removedDuplicates: 0, removedInvalid: 0, removedOpenings: 0, purgedLayers: 0, purgedMaterials: 0 };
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
  const created = [];
  const polylines = design.elements.filter((e) => e.type === "polyline" && e.params?.points?.length >= 3);
  for (const pl of polylines) {
    const pts = pl.params.points;
    const closed = pl.params.closed || (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < 1);
    if (!closed) continue;
    const area = polygonArea(pts);
    if (!(area > 0)) continue;
    const floor = makeFloor({ polygon: pts, thickness: 100, z: 0, material: pl.material || "concrete", layer: pl.layer || "A-FLOOR", name: `Face ${pl.name}` });
    created.push(addElement(design, floor));
  }
  return { design, created: created.length };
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
