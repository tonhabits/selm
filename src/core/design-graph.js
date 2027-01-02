import { designBounds, designLooseGeometry } from "./loose-geometry.js";
import { DEFAULT_MATERIALS } from "./materials.js";

// Deterministic element ids: no clock, no randomness. Ids depend only on the
// prefix and what the design already holds, so two fresh processes building the
// same design produce identical ids (and therefore identical export bytes).
// SPEC: docs/element-id-deterministic.md
export const DESIGN_STAMP = "1970-01-01T00:00:00.000Z";

const pad4 = (n) => String(n).padStart(4, "0");

function nextId(design, prefix = "el") {
  const used = new Set((design?.elements || []).map((e) => e.id));
  let n = 1;
  while (used.has(`${prefix}_${pad4(n)}`)) n++;
  return `${prefix}_${pad4(n)}`;
}

export function createDesign({ name = "Untitled", units = "mm" } = {}) {
  const now = DESIGN_STAMP;
  return {
    id: "dsg_0001",
    name,
    units,
    version: 1,
    layers: {
      "A-WALL": { color: "#d9d2c5", visible: true },
      "A-FLOOR": { color: "#9a9a9a", visible: true },
      "A-COLS": { color: "#6c7a89", visible: true },
      "A-BEAM": { color: "#6c7a89", visible: true },
      "A-STAIR": { color: "#b0a89a", visible: true },
      "A-ROOF": { color: "#c96f4a", visible: true },
      "A-DOOR": { color: "#8b5a2b", visible: true },
      "A-WINDOW": { color: "#7fb3d5", visible: true },
      "A-FURN": { color: "#5b6c8f", visible: true },
      "A-ANNO": { color: "#ffffff", visible: true },
      "C-ROAD": { color: "#3a3a3a", visible: true },
      "0": { color: "#cccccc", visible: true },
    },
    materials: { ...DEFAULT_MATERIALS },
    elements: [],
    meta: { createdAt: now, updatedAt: now, generator: "selm", checks: null },
  };
}

export function addElement(design, element) {
  const el = { id: element.id || nextId(design, element.type || "el"), ...element };
  if (!el.solids) el.solids = [];
  design.elements.push(el);
  design.version++;
  design.meta.updatedAt = DESIGN_STAMP;
  return el;
}

export function addElements(design, elements) {
  return elements.map((e) => addElement(design, e));
}

export function removeElement(design, id) {
  const before = design.elements.length;
  design.elements = design.elements.filter((e) => e.id !== id);
  design.version++;
  return before - design.elements.length;
}

export function clearDesign(design) {
  design.elements = [];
  design.version++;
  design.meta.updatedAt = DESIGN_STAMP;
  return design;
}

export function designSummary(design) {
  const counts = {};
  for (const el of design.elements) counts[el.type] = (counts[el.type] || 0) + 1;
  const solids = design.elements.flatMap((e) => e.solids || []);
  const bounds = designBounds(design);
  const loose = designLooseGeometry(design).summary;
  const floors = design.elements.filter((e) => e.type === "floor");
  let floorArea = 0;
  for (const f of floors) {
    if (f.params?.room) floorArea += f.params.room.w * f.params.room.h;
    else if (f.params?.polygon) {
      const p = f.params.polygon;
      let s = 0;
      for (let i = 0; i < p.length; i++) {
        const a = p[i], b = p[(i + 1) % p.length];
        s += a[0] * b[1] - b[0] * a[1];
      }
      floorArea += Math.abs(s) / 2;
    }
  }
  const wallLength = design.elements.filter((e) => e.type === "wall").reduce((s, w) => s + (w.params?.length || 0), 0);
  return {
    id: design.id,
    name: design.name,
    version: design.version,
    units: design.units,
    counts,
    elements: design.elements.length,
    solids: solids.length,
    triangles: solids.reduce((s, so) => s + so.faces.reduce((t, f) => t + Math.max(0, f.length - 2), 0), 0),
    floorAreaMm2: floorArea,
    floorAreaM2: Math.round((floorArea / 1e6) * 100) / 100,
    wallLengthM: Math.round((wallLength / 1000) * 100) / 100,
    bounds: {
      min: bounds.min.map((v) => Math.round(v)),
      max: bounds.max.map((v) => Math.round(v)),
      w: Math.round(bounds.w),
      d: Math.round(bounds.d),
      h: Math.round(bounds.h),
    },
    loose: {
      elements: loose.elements,
      points: loose.points,
      polylines: loose.polylines,
      openPolylines: loose.openPolylines,
      closedPolylines: loose.closedPolylines,
      meshes: loose.meshes,
      closedMeshes: loose.closedMeshes,
      openShells: loose.openShells,
      nonManifoldEdges: loose.nonManifoldEdges,
      invalid: loose.invalid,
      hash: loose.hash,
    },
    layers: Object.keys(design.layers || {}),
    materials: Object.keys(design.materials || {}),
  };
}

export function designToSolids(design) {
  const out = [];
  for (const el of design.elements) {
    for (const s of el.solids || []) {
      out.push({
        id: el.id,
        type: el.type,
        name: el.name,
        layer: el.layer,
        material: el.material,
        color: design.materials?.[el.material]?.color || null,
        vertices: s.vertices,
        faces: s.faces,
      });
    }
  }
  return out;
}

export function serializeDesign(design) {
  return JSON.stringify(design, null, 2);
}

export function deserializeDesign(json) {
  const d = typeof json === "string" ? JSON.parse(json) : json;
  if (!d || !Array.isArray(d.elements)) throw new Error("Invalid design graph");
  return d;
}
