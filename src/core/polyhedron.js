import { round } from "./math.js";
import { solidVolume } from "./solids.js";

const PHI = (1 + Math.sqrt(5)) / 2;
const EVEN_PERMS = [[0, 1, 2], [1, 2, 0], [2, 0, 1]];
const SIGNS = [
  [1, 1, 1], [1, 1, -1], [1, -1, 1], [1, -1, -1],
  [-1, 1, 1], [-1, 1, -1], [-1, -1, 1], [-1, -1, -1],
];
const FAMILIES = [
  [1 / PHI, 1 / PHI, 3 + PHI],
  [2 / PHI, PHI, 1 + 2 * PHI],
  [1 / PHI, PHI * PHI, -1 + 3 * PHI],
  [2 * PHI - 1, 2, 2 + PHI],
  [PHI, 3, 2 * PHI],
];

function rawVertices() {
  const seen = new Map();
  for (const fam of FAMILIES) {
    for (const perm of EVEN_PERMS) {
      for (const sign of SIGNS) {
        const p = perm.map((idx, k) => fam[idx] * sign[k]);
        const key = p.map((v) => v.toFixed(9)).join(",");
        if (!seen.has(key)) seen.set(key, p);
      }
    }
  }
  return [...seen.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
}

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a) => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

function polygonNormal(vertices, face) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < face.length; i++) {
    const a = vertices[face[i]];
    const b = vertices[face[(i + 1) % face.length]];
    nx += (a[1] - b[1]) * (a[2] + b[2]);
    ny += (a[2] - b[2]) * (a[0] + b[0]);
    nz += (a[0] - b[0]) * (a[1] + b[1]);
  }
  return [nx, ny, nz];
}

let rawHullCache = null;

function rawHull() {
  if (rawHullCache) return rawHullCache;
  const vertices = rawVertices();
  const eps = 1e-9;
  const tol = 1e-7;
  const planes = new Map();
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      for (let k = j + 1; k < vertices.length; k++) {
        const a = vertices[i], b = vertices[j], c = vertices[k];
        let n = cross3(sub3(b, a), sub3(c, a));
        const len = Math.hypot(n[0], n[1], n[2]);
        if (len < eps) continue;
        n = [n[0] / len, n[1] / len, n[2] / len];
        let d = dot3(n, a);
        if (d < 0) { n = [-n[0], -n[1], -n[2]]; d = -d; }
        if (d < eps) continue;
        let outside = false;
        for (let t = 0; t < vertices.length; t++) {
          if (dot3(n, vertices[t]) - d > tol) { outside = true; break; }
        }
        if (outside) continue;
        const ids = [];
        for (let t = 0; t < vertices.length; t++) {
          if (Math.abs(dot3(n, vertices[t]) - d) <= tol) ids.push(t);
        }
        if (ids.length < 3) continue;
        const key = ids.join(",");
        if (planes.has(key)) continue;
        planes.set(key, { n, ids });
      }
    }
  }
  const faces = [];
  for (const pl of planes.values()) {
    const ids = pl.ids;
    const cen = [0, 0, 0];
    for (const t of ids) {
      cen[0] += vertices[t][0];
      cen[1] += vertices[t][1];
      cen[2] += vertices[t][2];
    }
    cen[0] /= ids.length; cen[1] /= ids.length; cen[2] /= ids.length;
    const u = norm3(sub3(vertices[ids[0]], cen));
    const w = cross3(pl.n, u);
    const angle = (t) => {
      const rel = sub3(vertices[t], cen);
      return Math.atan2(dot3(rel, w), dot3(rel, u));
    };
    let ordered = ids.slice().sort((p, q) => angle(p) - angle(q) || p - q);
    const nrm = polygonNormal(vertices, ordered);
    if (dot3(nrm, pl.n) < 0) ordered = ordered.reverse();
    faces.push(ordered);
  }
  faces.sort((a, b) => {
    const sa = a.slice().sort((x, y) => x - y).join(",");
    const sb = b.slice().sort((x, y) => x - y).join(",");
    return a.length - b.length || (sa < sb ? -1 : sa > sb ? 1 : 0);
  });
  rawHullCache = { vertices, faces };
  return rawHullCache;
}

export function greatRhombicosidodecahedron({ edge = 1000, center = [0, 0, 0], rotateZ = 0 } = {}) {
  if (!(edge > 0)) throw new Error("edge must be > 0");
  const { vertices: raw, faces } = rawHull();
  const s = (edge * PHI) / 2;
  const rad = (rotateZ * Math.PI) / 180;
  const cos = Math.cos(rad), sin = Math.sin(rad);
  const vertices = raw.map(([x, y, z]) => {
    const px = x * s, py = y * s, pz = z * s;
    return [
      round(center[0] + px * cos - py * sin, 6),
      round(center[1] + px * sin + py * cos, 6),
      round(center[2] + pz, 6),
    ];
  });
  const faceList = faces.map((f) => f.slice());
  let edgeLength = Infinity;
  for (let i = 0; i < vertices.length; i++) {
    for (let j = i + 1; j < vertices.length; j++) {
      const d = Math.hypot(
        vertices[i][0] - vertices[j][0],
        vertices[i][1] - vertices[j][1],
        vertices[i][2] - vertices[j][2],
      );
      if (d < edgeLength) edgeLength = d;
    }
  }
  let circumradius = 0;
  for (const v of vertices) {
    const d = Math.hypot(v[0] - center[0], v[1] - center[1], v[2] - center[2]);
    if (d > circumradius) circumradius = d;
  }
  const edgeSet = new Set();
  for (const f of faceList) {
    for (let i = 0; i < f.length; i++) {
      const a = f[i], b = f[(i + 1) % f.length];
      edgeSet.add(a < b ? `${a}-${b}` : `${b}-${a}`);
    }
  }
  const faceSizes = {};
  for (const f of faceList) faceSizes[String(f.length)] = (faceSizes[String(f.length)] || 0) + 1;
  const stats = {
    vertices: vertices.length,
    edges: edgeSet.size,
    faces: faceList.length,
    faceSizes,
    edgeLength: round(edgeLength, 6),
    circumradius: round(circumradius, 4),
    volume: round(solidVolume({ vertices, faces: faceList }), 4),
    euler: vertices.length - edgeSet.size + faceList.length,
  };
  return { vertices, faces: faceList, stats };
}

export function verifyArchimedeanSolid(solid, { edge = 1000 } = {}) {
  const errors = [];
  if (!solid || !Array.isArray(solid.vertices) || !Array.isArray(solid.faces)) {
    return { ok: false, errors: ["Solid missing vertices/faces"] };
  }
  const { vertices, faces } = solid;
  if (vertices.length !== 120) errors.push(`Expected 120 vertices, got ${vertices.length}`);
  if (faces.length !== 62) errors.push(`Expected 62 faces, got ${faces.length}`);
  for (const [i, v] of vertices.entries()) {
    if (!Array.isArray(v) || v.length !== 3 || v.some((x) => !Number.isFinite(x))) {
      errors.push(`Vertex ${i} is not a finite 3D point`);
    }
  }
  const faceSizes = {};
  const edgeSet = new Map();
  const vertexFaces = new Array(vertices.length).fill(0);
  const seenFaces = new Set();
  for (const [fi, face] of faces.entries()) {
    if (!Array.isArray(face) || face.length < 3) {
      errors.push(`Face ${fi} has fewer than 3 vertices`);
      continue;
    }
    faceSizes[String(face.length)] = (faceSizes[String(face.length)] || 0) + 1;
    const key = face.slice().sort((a, b) => a - b).join(",");
    if (seenFaces.has(key)) errors.push(`Face ${fi} is duplicated`);
    seenFaces.add(key);
    for (let i = 0; i < face.length; i++) {
      const a = face[i], b = face[(i + 1) % face.length];
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || a >= vertices.length || b >= vertices.length) {
        errors.push(`Face ${fi} references invalid vertex index`);
        continue;
      }
      vertexFaces[a]++;
      const ek = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (!edgeSet.has(ek)) {
        const d = Math.hypot(vertices[a][0] - vertices[b][0], vertices[a][1] - vertices[b][1], vertices[a][2] - vertices[b][2]);
        edgeSet.set(ek, d);
      }
    }
  }
  const expectedSizes = { 4: 30, 6: 20, 10: 12 };
  for (const [size, count] of Object.entries(expectedSizes)) {
    if ((faceSizes[size] || 0) !== count) errors.push(`Expected ${count} faces of size ${size}, got ${faceSizes[size] || 0}`);
  }
  for (const [size, count] of Object.entries(faceSizes)) {
    if (!(size in expectedSizes)) errors.push(`Unexpected face size ${size} (${count} faces)`);
  }
  if (edgeSet.size !== 180) errors.push(`Expected 180 edges, got ${edgeSet.size}`);
  const tol = Math.max(1e-9, Math.abs(edge) * 1e-6);
  let badEdges = 0;
  let minEdge = Infinity, maxEdge = 0;
  for (const d of edgeSet.values()) {
    if (d < minEdge) minEdge = d;
    if (d > maxEdge) maxEdge = d;
    if (Math.abs(d - edge) > tol) badEdges++;
  }
  if (badEdges > 0) errors.push(`${badEdges} edges outside ${edge} ± ${tol} (min ${minEdge}, max ${maxEdge})`);
  for (let i = 0; i < vertices.length; i++) {
    if (vertexFaces[i] !== 3) errors.push(`Vertex ${i} belongs to ${vertexFaces[i]} faces (expected 3)`);
  }
  const euler = vertices.length - edgeSet.size + faces.length;
  if (euler !== 2) errors.push(`Euler characteristic ${euler} != 2`);
  let volume = 0;
  try {
    volume = solidVolume(solid);
  } catch {
    errors.push("Volume could not be computed (invalid vertex reference)");
  }
  if (!(volume > 0)) errors.push("Volume must be > 0");
  return { ok: errors.length === 0, errors };
}
