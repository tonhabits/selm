import { sha256Hex, stableStringify } from "./ids-lite.js";

export const KERNEL_DEFAULTS = Object.freeze({
  hashLen: 12,
  toleranceMm: 1e-6,
  weldToleranceMm: 1,
  minFaceAreaMm2: 1e-6,
  maxVertices: 200000,
  maxFaces: 200000,
  stamp: "1970-01-01T00:00:00",
});

export const KERNEL_HONESTY_NOTES = Object.freeze([
  "Kernel loose geometry deterministik pure JS — validasi/repair mesh longgar (edge/face/shell tak terikat), bukan kernel B-rep/NURBS penuh dan bukan pengganti Rhino/Grasshopper.",
  "Repair hanya melakukan operasi aman yang tidak mengarang geometri: buang face invalid/degenerate/duplikat, weld vertex dalam toleransi, buang stray vertex; open shell/non-manifold dilaporkan jujur dan tidak ditutup paksa.",
  "Tanpa clock/random/cloud; hasil hanya bergantung pada input + opsi; boolean/offset tahan gagal belum ada di modul kernel ini (tersedia terpisah di geometry-boolean.js lite: hanya kotak sejajar sumbu/poligon cembung, belum terintegrasi ke solver).",
]);

const round6 = (v) => Math.round(v * 1e6) / 1e6;
const round9 = (v) => Math.round(v * 1e9) / 1e9;

function normalizeOptions(opts) {
  const o = { ...KERNEL_DEFAULTS, ...(opts && typeof opts === "object" && !Array.isArray(opts) ? opts : {}) };
  const num = (v, d, min) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min ? n : d;
  };
  o.hashLen = Math.max(1, Math.min(64, Math.trunc(num(o.hashLen, KERNEL_DEFAULTS.hashLen, 1))));
  o.toleranceMm = num(o.toleranceMm, KERNEL_DEFAULTS.toleranceMm, 0);
  o.weldToleranceMm = num(o.weldToleranceMm, KERNEL_DEFAULTS.weldToleranceMm, 0);
  o.minFaceAreaMm2 = num(o.minFaceAreaMm2, KERNEL_DEFAULTS.minFaceAreaMm2, 0);
  o.maxVertices = Math.max(1, Math.trunc(num(o.maxVertices, KERNEL_DEFAULTS.maxVertices, 1)));
  o.maxFaces = Math.max(1, Math.trunc(num(o.maxFaces, KERNEL_DEFAULTS.maxFaces, 1)));
  return o;
}

function isFinitePoint(p) {
  return Array.isArray(p) && p.length >= 3 && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Number.isFinite(p[2]);
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function dist3(a, b) {
  const dx = a[0] - b[0], dy = a[1] - b[1], dz = a[2] - b[2];
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

function polygonArea3(points) {
  if (points.length < 3) return 0;
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return Math.sqrt(nx * nx + ny * ny + nz * nz) / 2;
}

function faceKey(face) {
  return [...new Set(face)].sort((a, b) => a - b).join(",");
}

function edgeKey(a, b) {
  return a < b ? `${a},${b}` : `${b},${a}`;
}

function emptySummary(o) {
  return {
    vertices: 0,
    faces: 0,
    triangles: 0,
    edges: 0,
    boundaryEdges: 0,
    nonManifoldEdges: 0,
    shells: 0,
    closedShells: 0,
    openShells: 0,
    closed: false,
    manifold: false,
    duplicateVertices: 0,
    strayVertices: 0,
    duplicateFaces: 0,
    degenerateFaces: 0,
    invalidFaces: 0,
    bounds: { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 },
    volumeMm3: 0,
    volumeM3: 0,
    hash: "0".repeat(o.hashLen),
  };
}

function findRoot(parent, x) {
  let r = x;
  while (parent[r] !== r) r = parent[r];
  while (parent[x] !== r) {
    const next = parent[x];
    parent[x] = r;
    x = next;
  }
  return r;
}

function unionRoot(parent, a, b) {
  const ra = findRoot(parent, a), rb = findRoot(parent, b);
  if (ra === rb) return false;
  if (ra < rb) parent[rb] = ra;
  else parent[ra] = rb;
  return true;
}

function duplicateVertexClusters(points, tolerance) {
  const n = points.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  if (n === 0) return { parent, duplicateVertices: 0 };
  if (tolerance <= 0) {
    const first = new Map();
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const key = `${p[0]},${p[1]},${p[2]}`;
      if (first.has(key)) unionRoot(parent, first.get(key), i);
      else first.set(key, i);
    }
  } else {
    const cell = tolerance;
    const grid = new Map();
    const keyOf = (x, y, z) => `${x},${y},${z}`;
    for (let i = 0; i < n; i++) {
      const p = points[i];
      const cx = Math.floor(p[0] / cell), cy = Math.floor(p[1] / cell), cz = Math.floor(p[2] / cell);
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dz = -1; dz <= 1; dz++) {
            const bucket = grid.get(keyOf(cx + dx, cy + dy, cz + dz));
            if (!bucket) continue;
            for (const j of bucket) {
              if (dist3(points[j], p) <= tolerance + 1e-12) unionRoot(parent, j, i);
            }
          }
        }
      }
      const k = keyOf(cx, cy, cz);
      if (!grid.has(k)) grid.set(k, []);
      grid.get(k).push(i);
    }
  }
  let clusters = 0;
  for (let i = 0; i < n; i++) if (findRoot(parent, i) === i) clusters++;
  return { parent, duplicateVertices: n - clusters };
}

export function canonicalMesh(mesh, opts = {}) {
  const o = normalizeOptions(opts);
  if (!mesh || typeof mesh !== "object" || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.faces)) return null;
  const vertices = [];
  for (const p of mesh.vertices) {
    if (!isFinitePoint(p)) return null;
    vertices.push([round6(p[0]), round6(p[1]), round6(p[2])]);
  }
  const faces = [];
  for (const f of mesh.faces) {
    if (!Array.isArray(f) || f.length < 3) return null;
    const face = [];
    for (const idx of f) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= vertices.length) return null;
      face.push(idx);
    }
    faces.push(face);
  }
  return { vertices, faces, hashLen: o.hashLen };
}

export function meshHash(mesh, opts = {}) {
  const o = normalizeOptions(opts);
  const canonical = canonicalMesh(mesh, o);
  if (!canonical) return "0".repeat(o.hashLen);
  return sha256Hex(stableStringify({ vertices: canonical.vertices, faces: canonical.faces })).slice(0, o.hashLen);
}

function analyzeMesh(mesh, opts) {
  const o = normalizeOptions(opts);
  const issues = [];
  const add = (code) => { if (!issues.includes(code)) issues.push(code); };
  if (!mesh || typeof mesh !== "object" || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.faces)) {
    add("invalid-mesh");
    return { ok: false, issues, summary: emptySummary(o) };
  }
  const verts = mesh.vertices;
  const faces = mesh.faces;
  if (verts.length > o.maxVertices) add("too-many-vertices");
  if (faces.length > o.maxFaces) add("too-many-faces");
  const vertexValid = verts.map((p) => isFinitePoint(p));
  if (vertexValid.some((v) => !v)) add("invalid-vertex");

  const validFaces = [];
  const faceKeys = new Set();
  let invalidFaces = 0, degenerateFaces = 0, duplicateFaces = 0;
  for (const f of faces) {
    if (!Array.isArray(f) || f.length < 3) { invalidFaces++; add("invalid-face"); continue; }
    let bad = false;
    for (const idx of f) {
      if (!Number.isInteger(idx) || idx < 0 || idx >= verts.length || !vertexValid[idx]) { bad = true; break; }
    }
    if (bad) { invalidFaces++; add("face-index-out-of-range"); continue; }
    const uniq = [...new Set(f)];
    if (uniq.length < 3 || uniq.length !== f.length) { degenerateFaces++; add("degenerate-face"); continue; }
    const pts = f.map((idx) => verts[idx]);
    if (!(polygonArea3(pts) > o.minFaceAreaMm2)) { degenerateFaces++; add("degenerate-face"); continue; }
    const key = faceKey(f);
    if (faceKeys.has(key)) { duplicateFaces++; add("duplicate-face"); continue; }
    faceKeys.add(key);
    validFaces.push(f);
  }
  if (invalidFaces > 0 && !issues.includes("invalid-face") && !issues.includes("face-index-out-of-range")) add("invalid-face");

  const finiteIndices = [];
  const finitePoints = [];
  for (let i = 0; i < verts.length; i++) {
    if (vertexValid[i]) { finiteIndices.push(i); finitePoints.push(verts[i]); }
  }
  const { duplicateVertices } = duplicateVertexClusters(finitePoints, o.weldToleranceMm);
  if (duplicateVertices > 0) add("duplicate-vertex");

  const referenced = new Set();
  for (const f of validFaces) for (const idx of f) referenced.add(idx);
  const strayVertices = finiteIndices.filter((idx) => !referenced.has(idx)).length;
  if (strayVertices > 0) add("stray-vertex");

  const edgeCounts = new Map();
  for (const f of validFaces) {
    for (let i = 0; i < f.length; i++) {
      const k = edgeKey(f[i], f[(i + 1) % f.length]);
      edgeCounts.set(k, (edgeCounts.get(k) || 0) + 1);
    }
  }
  let boundaryEdges = 0, nonManifoldEdges = 0;
  for (const count of edgeCounts.values()) {
    if (count === 1) boundaryEdges++;
    else if (count > 2) nonManifoldEdges++;
  }
  if (boundaryEdges > 0) add("open-shell");
  if (nonManifoldEdges > 0) add("non-manifold-edge");

  const parent = validFaces.map((_, i) => i);
  const vertexOwner = new Map();
  for (let fi = 0; fi < validFaces.length; fi++) {
    for (const idx of validFaces[fi]) {
      if (vertexOwner.has(idx)) unionRoot(parent, vertexOwner.get(idx), fi);
      else vertexOwner.set(idx, fi);
    }
  }
  const shellsMap = new Map();
  for (let fi = 0; fi < validFaces.length; fi++) {
    const r = findRoot(parent, fi);
    if (!shellsMap.has(r)) shellsMap.set(r, []);
    shellsMap.get(r).push(fi);
  }
  let closedShells = 0;
  for (const faceIdxs of shellsMap.values()) {
    const counts = new Map();
    for (const fi of faceIdxs) {
      const f = validFaces[fi];
      for (let i = 0; i < f.length; i++) {
        const k = edgeKey(f[i], f[(i + 1) % f.length]);
        counts.set(k, (counts.get(k) || 0) + 1);
      }
    }
    let closed = true;
    for (const c of counts.values()) if (c !== 2) { closed = false; break; }
    if (closed) closedShells++;
  }
  const shells = shellsMap.size;
  const openShells = shells - closedShells;
  const closed = boundaryEdges === 0 && nonManifoldEdges === 0 && shells > 0 && closedShells === shells;
  const manifold = nonManifoldEdges === 0;

  let signedVolume = 0;
  for (const f of validFaces) {
    const a = verts[f[0]];
    for (let i = 1; i < f.length - 1; i++) {
      const b = verts[f[i]], c = verts[f[i + 1]];
      signedVolume += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
  }
  const volumeMm3 = closed ? round6(Math.abs(signedVolume)) : 0;
  const volumeM3 = closed ? round9(volumeMm3 / 1e9) : 0;

  let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const idx of referenced) {
    const p = verts[idx];
    if (p[0] < minX) minX = p[0];
    if (p[1] < minY) minY = p[1];
    if (p[2] < minZ) minZ = p[2];
    if (p[0] > maxX) maxX = p[0];
    if (p[1] > maxY) maxY = p[1];
    if (p[2] > maxZ) maxZ = p[2];
  }
  const hasBounds = referenced.size > 0;
  const bounds = hasBounds
    ? { min: [round6(minX), round6(minY), round6(minZ)], max: [round6(maxX), round6(maxY), round6(maxZ)], w: round6(maxX - minX), d: round6(maxY - minY), h: round6(maxZ - minZ) }
    : { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 };

  const structurallyInvalid = issues.includes("invalid-mesh") || issues.includes("invalid-vertex") || issues.includes("invalid-face") || issues.includes("face-index-out-of-range");
  const hash = structurallyInvalid ? "0".repeat(o.hashLen) : meshHash({ vertices: verts, faces }, o);
  const triangles = validFaces.reduce((sum, f) => sum + (f.length - 2), 0);
  const summary = {
    vertices: verts.length,
    faces: validFaces.length,
    triangles,
    edges: edgeCounts.size,
    boundaryEdges,
    nonManifoldEdges,
    shells,
    closedShells,
    openShells,
    closed,
    manifold,
    duplicateVertices,
    strayVertices,
    duplicateFaces,
    degenerateFaces,
    invalidFaces,
    bounds,
    volumeMm3,
    volumeM3,
    hash,
  };
  return { ok: issues.length === 0, issues, summary };
}

export function validateLooseMesh(mesh, opts = {}) {
  const o = normalizeOptions(opts);
  return analyzeMesh(mesh, o);
}

export function repairLooseMesh(mesh, opts = {}) {
  const o = normalizeOptions(opts);
  const report = {
    inputVertices: 0,
    inputFaces: 0,
    removedInvalidVertices: 0,
    removedInvalidFaces: 0,
    removedDegenerateFaces: 0,
    removedDuplicateFaces: 0,
    removedStrayVertices: 0,
    weldedVertices: 0,
    outputVertices: 0,
    outputFaces: 0,
    remainingIssues: [],
  };
  if (!mesh || typeof mesh !== "object" || !Array.isArray(mesh.vertices) || !Array.isArray(mesh.faces)) {
    const issues = ["invalid-mesh"];
    report.remainingIssues = issues;
    return { ok: false, mesh: { vertices: [], faces: [] }, report, issues, summary: emptySummary(o) };
  }
  report.inputVertices = mesh.vertices.length;
  report.inputFaces = mesh.faces.length;
  if (mesh.vertices.length > o.maxVertices || mesh.faces.length > o.maxFaces) {
    const v = analyzeMesh(mesh, o);
    report.remainingIssues = v.issues;
    return { ok: false, mesh: { vertices: [], faces: [] }, report, issues: v.issues, summary: v.summary };
  }

  let vertices = [];
  const origToNew = new Map();
  for (let i = 0; i < mesh.vertices.length; i++) {
    const p = mesh.vertices[i];
    if (isFinitePoint(p)) {
      origToNew.set(i, vertices.length);
      vertices.push([p[0], p[1], p[2]]);
    } else {
      report.removedInvalidVertices++;
    }
  }

  let faces = [];
  for (const f of mesh.faces) {
    if (!Array.isArray(f) || f.length < 3) { report.removedInvalidFaces++; continue; }
    const mapped = [];
    let bad = false;
    for (const idx of f) {
      if (!Number.isInteger(idx) || !origToNew.has(idx)) { bad = true; break; }
      mapped.push(origToNew.get(idx));
    }
    if (bad) { report.removedInvalidFaces++; continue; }
    faces.push(mapped);
  }

  if (vertices.length > 1) {
    const { parent } = duplicateVertexClusters(vertices, o.weldToleranceMm);
    const roots = new Map();
    const remap = new Array(vertices.length);
    const welded = [];
    for (let i = 0; i < vertices.length; i++) {
      const r = findRoot(parent, i);
      if (!roots.has(r)) { roots.set(r, welded.length); welded.push(vertices[r]); }
      remap[i] = roots.get(r);
    }
    if (welded.length < vertices.length) {
      report.weldedVertices = vertices.length - welded.length;
      vertices = welded;
      faces = faces.map((f) => f.map((idx) => remap[idx]));
    }
  }

  const kept = [];
  const seen = new Set();
  for (const f of faces) {
    const uniq = [...new Set(f)];
    if (uniq.length < 3 || uniq.length !== f.length) { report.removedDegenerateFaces++; continue; }
    if (!(polygonArea3(f.map((idx) => vertices[idx])) > o.minFaceAreaMm2)) { report.removedDegenerateFaces++; continue; }
    const key = faceKey(f);
    if (seen.has(key)) { report.removedDuplicateFaces++; continue; }
    seen.add(key);
    kept.push(f);
  }
  faces = kept;

  const referenced = new Set();
  for (const f of faces) for (const idx of f) referenced.add(idx);
  if (referenced.size !== vertices.length) {
    const remap = new Map();
    const compact = [];
    for (let i = 0; i < vertices.length; i++) {
      if (referenced.has(i)) { remap.set(i, compact.length); compact.push(vertices[i]); }
    }
    report.removedStrayVertices = vertices.length - compact.length;
    vertices = compact;
    faces = faces.map((f) => f.map((idx) => remap.get(idx)));
  }

  report.outputVertices = vertices.length;
  report.outputFaces = faces.length;
  const repaired = { vertices, faces };
  const validation = analyzeMesh(repaired, o);
  report.remainingIssues = validation.issues;
  return { ok: validation.ok, mesh: repaired, report, issues: validation.issues, summary: validation.summary };
}
