import { validateLooseMesh, repairLooseMesh } from "./geometry-kernel.js";
import { sha256Hex, stableStringify } from "./ids-lite.js";
import { solidsBounds } from "./solids.js";

export const LOOSE_ELEMENT_TYPES = Object.freeze(["label", "polyline", "mesh"]);
export const LOOSE_GEOMETRY_DEFAULTS = Object.freeze({ hashLen: 12, toleranceMm: 1 });
export const LOOSE_GEOMETRY_HONESTY_NOTES = Object.freeze([
  "Loose geometry design graph = label (point), polyline (edge chain), mesh (face/shell lepas); bukan solid B-rep.",
  "Polyline terbuka tidak pernah diisi paksa menjadi face; makeFacesFromDesign hanya membuat floor dari polyline tertutup dan melaporkan yang dilewati.",
  "Bounds loose mesh memakai vertex yang dirujuk face valid (stray vertex tidak memperluas bounds); validasi/repair memakai geometry-kernel deterministik.",
]);

const STRUCTURAL_ISSUES = new Set([
  "invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range",
  "too-many-vertices", "too-many-faces",
]);

function normalizeOptions(opts) {
  const o = { ...LOOSE_GEOMETRY_DEFAULTS, ...(opts && typeof opts === "object" && !Array.isArray(opts) ? opts : {}) };
  const num = (v, d, min) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min ? n : d;
  };
  o.hashLen = Math.max(1, Math.min(64, Math.trunc(num(o.hashLen, LOOSE_GEOMETRY_DEFAULTS.hashLen, 1))));
  o.toleranceMm = num(o.toleranceMm, LOOSE_GEOMETRY_DEFAULTS.toleranceMm, 0);
  return o;
}

function normalizePoint(p, defaultZ = 0) {
  if (!Array.isArray(p) || p.length < 2) return null;
  const x = Number(p[0]), y = Number(p[1]);
  const z = p.length >= 3 ? Number(p[2]) : defaultZ;
  if (![x, y, z].every(Number.isFinite)) return null;
  return [x, y, z];
}

function boundsFromPoints(points) {
  if (!points.length) return null;
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const p of points) {
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[2] < minZ) minZ = p[2];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
    if (p[2] > maxZ) maxZ = p[2];
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ], w: maxX - minX, d: maxY - minY, h: maxZ - minZ };
}

export function mergeBounds(a, b) {
  if (!a) return b;
  if (!b) return a;
  const min = [Math.min(a.min[0], b.min[0]), Math.min(a.min[1], b.min[1]), Math.min(a.min[2], b.min[2])];
  const max = [Math.max(a.max[0], b.max[0]), Math.max(a.max[1], b.max[1]), Math.max(a.max[2], b.max[2])];
  return { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] };
}

export function looseMeshOf(el) {
  if (!el || el.type !== "mesh") return null;
  const p = el.params || {};
  if (p.mesh && typeof p.mesh === "object" && Array.isArray(p.mesh.vertices) && Array.isArray(p.mesh.faces)) {
    return p.mesh;
  }
  if (Array.isArray(p.vertices) && Array.isArray(p.faces)) {
    return { vertices: p.vertices, faces: p.faces };
  }
  return null;
}

export function polylineIsClosed(el, toleranceMm = LOOSE_GEOMETRY_DEFAULTS.toleranceMm) {
  if (!el || el.type !== "polyline") return false;
  const p = el.params || {};
  if (p.closed === true) return true;
  const pts = Array.isArray(p.points) ? p.points : [];
  if (pts.length < 3) return false;
  const a = normalizePoint(pts[0], 0), b = normalizePoint(pts[pts.length - 1], 0);
  if (!a || !b) return false;
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= toleranceMm;
}

function polylinePointsForFace(el, toleranceMm) {
  const pts = (el.params?.points || []).map((p) => normalizePoint(p, 0)).filter(Boolean);
  if (pts.length < 3) return pts;
  const first = pts[0], last = pts[pts.length - 1];
  if (Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]) <= toleranceMm) {
    return pts.slice(0, -1);
  }
  return pts;
}

export function looseElementInfo(el, opts = {}) {
  const o = normalizeOptions(opts);
  const base = { id: el?.id || null, type: el?.type || null, name: el?.name || null };
  if (!el || !LOOSE_ELEMENT_TYPES.includes(el.type)) {
    return { ...base, kind: "none", valid: true, issues: [], points: [], closed: false, mesh: null, bounds: null, validation: null, hash: sha256Hex(stableStringify({ type: null })).slice(0, o.hashLen) };
  }
  if (el.type === "label") {
    const p = el.params || {};
    const pt = normalizePoint([p.x, p.y, p.z === undefined ? 0 : p.z], 0);
    const issues = pt ? [] : ["invalid-label"];
    const points = pt ? [pt] : [];
    const hash = sha256Hex(stableStringify({ kind: "point", points, text: String(p.text ?? "") })).slice(0, o.hashLen);
    return { ...base, kind: "point", valid: issues.length === 0, issues, points, closed: false, mesh: null, bounds: pt ? boundsFromPoints(points) : null, validation: null, hash };
  }
  if (el.type === "polyline") {
    const raw = el.params?.points;
    const issues = [];
    let points = [];
    if (!Array.isArray(raw) || raw.length < 2) {
      issues.push("invalid-polyline");
    } else {
      const mapped = raw.map((p) => normalizePoint(p, 0));
      if (mapped.some((p) => !p)) issues.push("invalid-polyline");
      else points = mapped;
    }
    const closed = issues.length === 0 ? polylineIsClosed(el, o.toleranceMm) : false;
    let mesh = null;
    let validation = null;
    if (closed && points.length >= 3) {
      const facePts = polylinePointsForFace(el, o.toleranceMm);
      mesh = { vertices: facePts, faces: [facePts.map((_, i) => i)] };
      validation = validateLooseMesh(mesh, opts);
    }
    const hash = sha256Hex(stableStringify({ kind: "polyline", points, closed })).slice(0, o.hashLen);
    return { ...base, kind: "polyline", valid: issues.length === 0, issues, points, closed, mesh, bounds: issues.length === 0 ? boundsFromPoints(points) : null, validation, hash };
  }
  const mesh = looseMeshOf(el);
  const validation = validateLooseMesh(mesh, opts);
  const issues = validation.issues.slice();
  const structural = issues.some((i) => STRUCTURAL_ISSUES.has(i));
  const bounds = validation.summary.vertices > 0 && !structural ? validation.summary.bounds : null;
  const hash = validation.summary.hash;
  return { ...base, kind: "mesh", valid: issues.length === 0, issues, points: [], closed: validation.summary.closed, mesh, bounds, validation, hash };
}

export function designLooseGeometry(design, opts = {}) {
  const o = normalizeOptions(opts);
  const elements = [];
  for (const el of design?.elements || []) {
    if (LOOSE_ELEMENT_TYPES.includes(el.type)) elements.push(looseElementInfo(el, opts));
  }
  let bounds = null;
  for (const info of elements) if (info.bounds) bounds = mergeBounds(bounds, info.bounds);
  const points = elements.filter((e) => e.type === "label").length;
  const polylines = elements.filter((e) => e.type === "polyline");
  const meshes = elements.filter((e) => e.type === "mesh");
  const summary = {
    elements: elements.length,
    points,
    polylines: polylines.length,
    openPolylines: polylines.filter((e) => !e.closed).length,
    closedPolylines: polylines.filter((e) => e.closed).length,
    meshes: meshes.length,
    closedMeshes: meshes.filter((e) => e.validation?.summary?.closed).length,
    openShells: meshes.reduce((s, e) => s + (e.validation?.summary?.openShells || 0), 0),
    nonManifoldEdges: meshes.reduce((s, e) => s + (e.validation?.summary?.nonManifoldEdges || 0), 0),
    invalid: elements.filter((e) => !e.valid).length,
    hasBounds: Boolean(bounds),
    bounds: bounds || { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 },
    hash: sha256Hex(stableStringify(elements.map((e) => ({ id: e.id, type: e.type, kind: e.kind, closed: e.closed, issues: e.issues, hash: e.hash })))).slice(0, o.hashLen),
  };
  return { elements, summary };
}

export function designBounds(design, opts = {}) {
  const solids = (design?.elements || []).flatMap((e) => e.solids || []);
  let bounds = solids.length ? solidsBounds(solids) : null;
  if (bounds && !Number.isFinite(bounds.min[0])) bounds = null;
  const loose = designLooseGeometry(design, opts).summary;
  if (loose.hasBounds) bounds = mergeBounds(bounds, loose.bounds);
  return bounds || { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 };
}

export function repairLooseElement(el, opts = {}) {
  const o = normalizeOptions(opts);
  if (el.type === "label") {
    const p = el.params || {};
    if (!normalizePoint([p.x, p.y, p.z === undefined ? 0 : p.z], 0)) {
      return { removed: true, repaired: false, healed: 0, issues: ["invalid-label"], el };
    }
    return { removed: false, repaired: false, healed: 0, issues: [], el };
  }
  if (el.type === "polyline") {
    const raw = el.params?.points;
    if (!Array.isArray(raw) || raw.length < 2) {
      return { removed: true, repaired: false, healed: 0, issues: ["invalid-polyline"], el };
    }
    const mapped = raw.map((p) => normalizePoint(p, 0));
    if (mapped.some((p) => !p)) {
      return { removed: true, repaired: false, healed: 0, issues: ["invalid-polyline"], el };
    }
    let healed = 0;
    const cleaned = [];
    for (let i = 0; i < mapped.length; i++) {
      const p = mapped[i];
      if (cleaned.length) {
        const prev = cleaned[cleaned.length - 1];
        if (Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]) <= o.toleranceMm) {
          healed++;
          continue;
        }
      }
      cleaned.push(p);
    }
    let closed = polylineIsClosed(el, o.toleranceMm);
    if (closed && cleaned.length >= 2) {
      const first = cleaned[0], last = cleaned[cleaned.length - 1];
      if (Math.hypot(first[0] - last[0], first[1] - last[1], first[2] - last[2]) <= o.toleranceMm) {
        cleaned.pop();
        healed++;
      }
    }
    if (cleaned.length < 2) {
      return { removed: true, repaired: false, healed, issues: ["invalid-polyline"], el };
    }
    const changed = healed > 0 || closed !== (el.params?.closed === true);
    if (changed) {
      el.params = { ...(el.params || {}), points: cleaned, closed };
    }
    return { removed: false, repaired: false, healed, issues: [], el };
  }
  if (el.type === "mesh") {
    const mesh = looseMeshOf(el);
    if (!mesh) return { removed: true, repaired: false, healed: 0, issues: ["invalid-mesh"], el };
    const rep = repairLooseMesh(mesh, opts);
    if (!rep.ok && rep.issues.includes("invalid-mesh")) {
      return { removed: true, repaired: false, healed: 0, issues: rep.issues, el };
    }
    const changed = rep.report.weldedVertices > 0 || rep.report.removedInvalidVertices > 0 || rep.report.removedInvalidFaces > 0
      || rep.report.removedDegenerateFaces > 0 || rep.report.removedDuplicateFaces > 0 || rep.report.removedStrayVertices > 0;
    if (changed && rep.mesh.vertices.length === 0 && rep.mesh.faces.length === 0) {
      return { removed: true, repaired: false, healed: 0, issues: rep.issues.length ? rep.issues : ["empty-mesh-after-repair"], el, report: rep.report };
    }
    if (changed) {
      const p = el.params || {};
      if (p.mesh && typeof p.mesh === "object") el.params = { ...p, mesh: rep.mesh };
      else el.params = { ...p, vertices: rep.mesh.vertices, faces: rep.mesh.faces };
    }
    return { removed: false, repaired: changed, healed: 0, issues: rep.issues, el, report: rep.report };
  }
  return { removed: false, repaired: false, healed: 0, issues: [], el };
}

function csvCell(value) {
  const text = value === undefined || value === null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function looseGeometryToCSV(design, opts = {}) {
  const header = ["id", "type", "kind", "valid", "issues", "closed", "points", "vertices", "faces", "hash", "min_x", "min_y", "min_z", "max_x", "max_y", "max_z"];
  const rows = [header.join(",")];
  const geo = designLooseGeometry(design, opts);
  for (const info of geo.elements) {
    const mesh = info.mesh || null;
    const bounds = info.bounds;
    const cols = [
      info.id,
      info.type,
      info.kind,
      info.valid ? "true" : "false",
      (info.issues || []).join(";"),
      info.closed ? "true" : "false",
      Array.isArray(info.points) ? info.points.length : 0,
      mesh && Array.isArray(mesh.vertices) ? mesh.vertices.length : 0,
      mesh && Array.isArray(mesh.faces) ? mesh.faces.length : 0,
      info.hash,
      ...(bounds ? [...bounds.min, ...bounds.max] : ["", "", "", "", "", ""]),
    ];
    rows.push(cols.map(csvCell).join(","));
  }
  return rows.join("\n");
}
