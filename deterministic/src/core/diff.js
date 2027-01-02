import { createHash } from "node:crypto";
import { designSummary, DESIGN_STAMP } from "./design-graph.js";

function stable(v) {
  if (Array.isArray(v)) return v.map(stable);
  if (v && typeof v === "object") {
    const out = {};
    for (const k of Object.keys(v).sort()) out[k] = stable(v[k]);
    return out;
  }
  return v;
}

export function designHash(design) {
  const payload = JSON.stringify(stable({
    elements: (design.elements || []).map((e) => ({ id: e.id, type: e.type, name: e.name, layer: e.layer, material: e.material, phase: e.phase || null, params: e.params, solids: e.solids })),
    layers: design.layers, materials: design.materials,
  }));
  return createHash("sha256").update(payload).digest("hex");
}

export function snapshotDesign(design, label = "", { seq = 0 } = {}) {
  const hash = designHash(design);
  const suffix = seq ? `_${seq}` : "";
  return {
    id: `snap_${hash.slice(0, 12)}${suffix}`,
    label: label || `Snapshot ${DESIGN_STAMP.slice(0, 19).replace("T", " ")}`,
    at: DESIGN_STAMP,
    hash,
    summary: designSummary(design),
    design: JSON.parse(JSON.stringify(design)),
  };
}

export function diffDesigns(a, b) {
  const mapA = new Map((a.elements || []).map((e) => [e.id, e]));
  const mapB = new Map((b.elements || []).map((e) => [e.id, e]));
  const added = [], removed = [], changed = [];
  for (const [id, eb] of mapB) {
    if (!mapA.has(id)) { added.push({ id, type: eb.type, name: eb.name, layer: eb.layer, material: eb.material }); continue; }
    const ea = mapA.get(id);
    const fields = [];
    for (const f of ["type", "name", "layer", "material", "phase"]) {
      if ((ea[f] ?? null) !== (eb[f] ?? null)) fields.push({ field: f, from: ea[f] ?? null, to: eb[f] ?? null });
    }
    if (JSON.stringify(stable(ea.params || {})) !== JSON.stringify(stable(eb.params || {}))) fields.push({ field: "params", from: ea.params, to: eb.params });
    if (JSON.stringify(ea.solids || []) !== JSON.stringify(eb.solids || [])) fields.push({ field: "solids", from: (ea.solids || []).length, to: (eb.solids || []).length });
    if (fields.length) changed.push({ id, type: eb.type, name: eb.name, fields });
  }
  for (const [id, ea] of mapA) if (!mapB.has(id)) removed.push({ id, type: ea.type, name: ea.name, layer: ea.layer, material: ea.material });
  const sa = designSummary(a), sb = designSummary(b);
  return {
    ok: true,
    identical: added.length === 0 && removed.length === 0 && changed.length === 0,
    hashA: designHash(a), hashB: designHash(b),
    added, removed, changed,
    counts: { added: added.length, removed: removed.length, changed: changed.length },
    summary: {
      elements: { from: sa.elements, to: sb.elements, delta: sb.elements - sa.elements },
      solids: { from: sa.solids, to: sb.solids, delta: sb.solids - sa.solids },
      floorAreaM2: { from: sa.floorAreaM2, to: sb.floorAreaM2, delta: Number((sb.floorAreaM2 - sa.floorAreaM2).toFixed(2)) },
      wallLengthM: { from: sa.wallLengthM, to: sb.wallLengthM, delta: Number((sb.wallLengthM - sa.wallLengthM).toFixed(2)) },
    },
  };
}
