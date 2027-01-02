import { sha256Hex, stableStringify } from "./ids-lite.js";
import { validateLooseMesh, repairLooseMesh } from "./geometry-kernel.js";
import { box } from "./solids.js";

export const GEOMETRY_BOOLEAN_DEFAULTS = Object.freeze({
  hashLen: 12,
  toleranceMm: 1e-6,
  minAreaMm2: 1e-6,
  maxCells: 100000,
  stamp: "1970-01-01T00:00:00",
});

export const GEOMETRY_BOOLEAN_HONESTY_NOTES = Object.freeze([
  "Boolean lite deterministik hanya untuk solid kotak sejajar sumbu (axis-aligned box) via dekomposisi sel; bukan B-rep/NURBS boolean umum dan bukan pengganti Rhino/Grasshopper.",
  "Offset/inset 2D hanya poligon cembung (miter), 3D hanya kotak sejajar sumbu; input open shell/non-manifold/shape lain ditolak dengan error terstruktur (tidak crash dan tidak mengarang hasil).",
  "Tanpa clock/random/cloud; hasil hanya bergantung input + opsi; healing pasca-operasi memakai validateLooseMesh/repairLooseMesh.",
]);

export const BOOLEAN_OPERATIONS = Object.freeze(["union", "difference", "intersection"]);

const STRUCTURAL = new Set(["invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range", "too-many-vertices", "too-many-faces"]);

function normalizeOptions(opts) {
  const o = { ...GEOMETRY_BOOLEAN_DEFAULTS, ...(opts && typeof opts === "object" && !Array.isArray(opts) ? opts : {}) };
  const num = (v, d, min) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min ? n : d;
  };
  o.hashLen = Math.max(1, Math.min(64, Math.trunc(num(o.hashLen, GEOMETRY_BOOLEAN_DEFAULTS.hashLen, 1))));
  o.toleranceMm = num(o.toleranceMm, GEOMETRY_BOOLEAN_DEFAULTS.toleranceMm, 0);
  o.minAreaMm2 = num(o.minAreaMm2, GEOMETRY_BOOLEAN_DEFAULTS.minAreaMm2, 0);
  o.maxCells = Math.max(1, Math.trunc(num(o.maxCells, GEOMETRY_BOOLEAN_DEFAULTS.maxCells, 1)));
  return o;
}

const round6 = (v) => Math.round(v * 1e6) / 1e6;

function fail(code, error, extra = {}) {
  return { ok: false, code, error, errors: [error], ...extra };
}

function checkSolidInput(mesh, opts) {
  const v = validateLooseMesh(mesh, opts);
  if (v.issues.some((i) => STRUCTURAL.has(i))) {
    return { ok: false, response: fail("invalid-input", `Invalid input mesh: ${v.issues.join(", ")}`, { issues: v.issues, summary: v.summary }) };
  }
  if (!v.ok || v.issues.includes("open-shell") || v.issues.includes("non-manifold-edge") || !v.summary.closed || !v.summary.manifold) {
    return { ok: false, response: fail("not-closed", `Input mesh must be a closed manifold solid: ${v.issues.join(", ") || "not closed"}`, { issues: v.issues, summary: v.summary }) };
  }
  return { ok: true, summary: v.summary };
}

function boxBounds(mesh) {
  const pts = mesh.vertices.map((p) => [round6(p[0]), round6(p[1]), round6(p[2])]);
  const xs = [...new Set(pts.map((p) => p[0]))].sort((a, b) => a - b);
  const ys = [...new Set(pts.map((p) => p[1]))].sort((a, b) => a - b);
  const zs = [...new Set(pts.map((p) => p[2]))].sort((a, b) => a - b);
  if (xs.length !== 2 || ys.length !== 2 || zs.length !== 2) return null;
  const keys = new Set(pts.map((p) => p.join(",")));
  for (const x of xs) for (const y of ys) for (const z of zs) if (!keys.has([x, y, z].join(","))) return null;
  return { min: [xs[0], ys[0], zs[0]], max: [xs[1], ys[1], zs[1]] };
}

function axisAlignedBox(mesh, opts) {
  const check = checkSolidInput(mesh, opts);
  if (!check.ok) return check;
  if (check.summary.vertices !== 8) return { ok: false, response: fail("unsupported-shape", "Boolean lite hanya mendukung solid kotak sejajar sumbu (axis-aligned box)", { summary: check.summary }) };
  const b = boxBounds(mesh);
  if (!b) return { ok: false, response: fail("unsupported-shape", "Boolean lite hanya mendukung solid kotak sejajar sumbu (axis-aligned box)", { summary: check.summary }) };
  return { ok: true, bounds: b, summary: check.summary };
}

function uniqueSorted(values) {
  return [...new Set(values.map(round6))].sort((a, b) => a - b);
}

const CELL_FACES = [
  { dir: [-1, 0, 0], local: [3, 0, 4, 7] },
  { dir: [1, 0, 0], local: [1, 2, 6, 5] },
  { dir: [0, -1, 0], local: [0, 1, 5, 4] },
  { dir: [0, 1, 0], local: [2, 3, 7, 6] },
  { dir: [0, 0, -1], local: [0, 3, 2, 1] },
  { dir: [0, 0, 1], local: [4, 5, 6, 7] },
];

function cellCorners(x0, x1, y0, y1, z0, z1) {
  return [
    [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0],
    [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
  ];
}

function cellsToMesh(xs, ys, zs, occupied) {
  const vertexMap = new Map();
  const vertices = [];
  const faces = [];
  const vertexIndex = (p) => {
    const q = [round6(p[0]), round6(p[1]), round6(p[2])];
    const key = q.join(",");
    if (!vertexMap.has(key)) {
      vertexMap.set(key, vertices.length);
      vertices.push(q);
    }
    return vertexMap.get(key);
  };
  for (const key of [...occupied].sort()) {
    const [i, j, k] = key.split(",").map(Number);
    const x0 = xs[i], x1 = xs[i + 1], y0 = ys[j], y1 = ys[j + 1], z0 = zs[k], z1 = zs[k + 1];
    const corners = cellCorners(x0, x1, y0, y1, z0, z1);
    for (const face of CELL_FACES) {
      const ni = i + face.dir[0], nj = j + face.dir[1], nk = k + face.dir[2];
      if (occupied.has(`${ni},${nj},${nk}`)) continue;
      faces.push(face.local.map((li) => vertexIndex(corners[li])));
    }
  }
  return { vertices, faces };
}

export function meshBoolean(meshA, meshB, op, opts = {}) {
  const o = normalizeOptions(opts);
  const kernelOpts = { ...o, weldToleranceMm: o.toleranceMm };
  if (!BOOLEAN_OPERATIONS.includes(op)) {
    return fail("invalid-operation", `Unknown boolean operation: ${String(op)} (expected union, difference, intersection)`);
  }
  const a = axisAlignedBox(meshA, kernelOpts);
  if (!a.ok) return { ...a.response, input: "a" };
  const b = axisAlignedBox(meshB, kernelOpts);
  if (!b.ok) return { ...b.response, input: "b" };
  const xCoords = uniqueSorted([a.bounds.min[0], a.bounds.max[0], b.bounds.min[0], b.bounds.max[0]]);
  const yCoords = uniqueSorted([a.bounds.min[1], a.bounds.max[1], b.bounds.min[1], b.bounds.max[1]]);
  const zCoords = uniqueSorted([a.bounds.min[2], a.bounds.max[2], b.bounds.min[2], b.bounds.max[2]]);
  const nx = xCoords.length - 1, ny = yCoords.length - 1, nz = zCoords.length - 1;
  if (nx * ny * nz > o.maxCells) return fail("too-many-cells", `Boolean cell count ${nx * ny * nz} exceeds maxCells ${o.maxCells}`);
  const occupied = new Set();
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      for (let k = 0; k < nz; k++) {
        const cx = (xCoords[i] + xCoords[i + 1]) / 2;
        const cy = (yCoords[j] + yCoords[j + 1]) / 2;
        const cz = (zCoords[k] + zCoords[k + 1]) / 2;
        const inA = cx >= a.bounds.min[0] && cx <= a.bounds.max[0] && cy >= a.bounds.min[1] && cy <= a.bounds.max[1] && cz >= a.bounds.min[2] && cz <= a.bounds.max[2];
        const inB = cx >= b.bounds.min[0] && cx <= b.bounds.max[0] && cy >= b.bounds.min[1] && cy <= b.bounds.max[1] && cz >= b.bounds.min[2] && cz <= b.bounds.max[2];
        const keep = op === "union" ? (inA || inB) : op === "intersection" ? (inA && inB) : (inA && !inB);
        if (keep) occupied.add(`${i},${j},${k}`);
      }
    }
  }
  const mesh = cellsToMesh(xCoords, yCoords, zCoords, occupied);
  const validation = validateLooseMesh(mesh, kernelOpts);
  if (occupied.size === 0) {
    const emptyHash = sha256Hex(stableStringify({ op, mesh })).slice(0, o.hashLen);
    return {
      ok: true,
      op,
      mesh,
      empty: true,
      cells: 0,
      healed: false,
      summary: validation.summary,
      hash: emptyHash,
      inputs: {
        a: { hash: a.summary.hash, volumeMm3: a.summary.volumeMm3, bounds: a.bounds },
        b: { hash: b.summary.hash, volumeMm3: b.summary.volumeMm3, bounds: b.bounds },
      },
    };
  }
  const repaired = repairLooseMesh(mesh, kernelOpts);
  const finalMesh = repaired.ok ? repaired.mesh : mesh;
  const finalValidation = repaired.ok ? repaired.summary : validation.summary;
  const finalIssues = repaired.ok ? repaired.issues : validation.issues;
  if (!repaired.ok || !finalValidation.closed || !finalValidation.manifold) {
    return fail("healing-failed", `Boolean result failed topology validation: ${finalIssues.join(", ") || "not closed"}`, { issues: finalIssues, summary: finalValidation });
  }
  const healed = repaired.report.weldedVertices > 0 || repaired.report.removedInvalidVertices > 0 || repaired.report.removedInvalidFaces > 0
    || repaired.report.removedDegenerateFaces > 0 || repaired.report.removedDuplicateFaces > 0 || repaired.report.removedStrayVertices > 0;
  const hash = sha256Hex(stableStringify({ op, mesh: finalMesh })).slice(0, o.hashLen);
  return {
    ok: true,
    op,
    mesh: finalMesh,
    empty: occupied.size === 0,
    cells: occupied.size,
    healed,
    summary: finalValidation,
    hash,
    inputs: {
      a: { hash: a.summary.hash, volumeMm3: a.summary.volumeMm3, bounds: a.bounds },
      b: { hash: b.summary.hash, volumeMm3: b.summary.volumeMm3, bounds: b.bounds },
    },
  };
}

function normalizePolygon(points) {
  if (!Array.isArray(points)) return { ok: false, error: "Polygon points must be an array" };
  const pts = [];
  for (const p of points) {
    if (!Array.isArray(p) || p.length < 2) return { ok: false, error: "Polygon point must be [x, y]" };
    const x = Number(p[0]), y = Number(p[1]);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, error: "Polygon point must be finite" };
    pts.push([round6(x), round6(y)]);
  }
  if (pts.length >= 2) {
    const a = pts[0], b = pts[pts.length - 1];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= 1e-9) pts.pop();
  }
  if (pts.length < 3) return { ok: false, error: "Polygon needs >= 3 unique points" };
  return { ok: true, points: pts };
}

function signedArea(points) {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    s += a[0] * b[1] - b[0] * a[1];
  }
  return s / 2;
}

function polygonPerimeter(points) {
  let s = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}

function isConvexCCW(points, tolerance = 1e-6) {
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], c = points[(i + 2) % points.length];
    const cross = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (cross < -tolerance) return false;
  }
  return true;
}

function lineIntersection(p, d, q, e) {
  const det = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(det) <= 1e-12) return null;
  const t = ((q[0] - p[0]) * e[1] - (q[1] - p[1]) * e[0]) / det;
  return [p[0] + d[0] * t, p[1] + d[1] * t];
}

export function offsetPolygon(points, delta, opts = {}) {
  const o = normalizeOptions(opts);
  if (delta === null || delta === undefined || delta === "") return fail("invalid-delta", "Offset delta must be finite");
  const d = Number(delta);
  if (!Number.isFinite(d)) return fail("invalid-delta", "Offset delta must be finite");
  const norm = normalizePolygon(points);
  if (!norm.ok) return fail("invalid-polygon", norm.error);
  let poly = norm.points;
  let areaSigned = signedArea(poly);
  if (Math.abs(areaSigned) <= 1e-9) return fail("invalid-polygon", "Polygon has zero area");
  if (areaSigned < 0) {
    poly = poly.slice().reverse();
    areaSigned = -areaSigned;
  }
  if (!isConvexCCW(poly)) return fail("unsupported-polygon", "Offset/inset 2D lite hanya mendukung poligon cembung");
  const n = poly.length;
  const dirs = [];
  const lines = [];
  for (let i = 0; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (!(len > 1e-9)) return fail("invalid-polygon", "Polygon has zero-length edge");
    const dir = [dx / len, dy / len];
    const outward = [dir[1], -dir[0]];
    dirs.push(dir);
    lines.push({ point: [a[0] + outward[0] * d, a[1] + outward[1] * d], dir });
  }
  const result = [];
  for (let i = 0; i < n; i++) {
    const prev = (i - 1 + n) % n;
    const pt = lineIntersection(lines[prev].point, lines[prev].dir, lines[i].point, lines[i].dir);
    if (!pt) return fail("offset-degenerate", `Offset lines are parallel at vertex ${i}`);
    result.push([round6(pt[0]), round6(pt[1])]);
  }
  const area = signedArea(result);
  const perim = polygonPerimeter(result);
  const edgesOk = result.every((p, i) => {
    const q = result[(i + 1) % n];
    return Math.hypot(q[0] - p[0], q[1] - p[1]) > o.toleranceMm;
  });
  if (!(area > o.minAreaMm2) || !edgesOk || !isConvexCCW(result)) {
    return fail("offset-collapsed", `Offset delta ${d} collapses polygon (area ${round6(area)} mm²)`);
  }
  const op = d >= 0 ? "offset" : "inset";
  const hash = sha256Hex(stableStringify({ op, delta: round6(d), points: result })).slice(0, o.hashLen);
  return {
    ok: true,
    op,
    delta: round6(d),
    points: result,
    summary: {
      vertices: result.length,
      areaMm2: round6(area),
      perimeterMm: round6(perim),
      bounds: {
        min: [Math.min(...result.map((p) => p[0])), Math.min(...result.map((p) => p[1]))],
        max: [Math.max(...result.map((p) => p[0])), Math.max(...result.map((p) => p[1]))],
      },
      hash,
    },
    hash,
  };
}

export function offsetMesh(mesh, delta, opts = {}) {
  const o = normalizeOptions(opts);
  const kernelOpts = { ...o, weldToleranceMm: o.toleranceMm };
  if (delta === null || delta === undefined || delta === "") return fail("invalid-delta", "Offset delta must be finite");
  const d = Number(delta);
  if (!Number.isFinite(d)) return fail("invalid-delta", "Offset delta must be finite");
  const a = axisAlignedBox(mesh, kernelOpts);
  if (!a.ok) return a.response;
  const min = [a.bounds.min[0] - d, a.bounds.min[1] - d, a.bounds.min[2] - d];
  const max = [a.bounds.max[0] + d, a.bounds.max[1] + d, a.bounds.max[2] + d];
  const size = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
  if (size.some((s) => !(s > o.toleranceMm))) return fail("offset-collapsed", `Offset delta ${d} collapses box (size ${size.map(round6).join("x")})`);
  const raw = box({ x: min[0], y: min[1], z: min[2], w: size[0], d: size[1], h: size[2] });
  const meshOut = { vertices: raw.vertices.map((p) => p.map(round6)), faces: raw.faces.map((f) => f.slice()) };
  const validation = validateLooseMesh(meshOut, kernelOpts);
  if (!validation.ok) return fail("healing-failed", `Offset box failed validation: ${validation.issues.join(", ")}`, { issues: validation.issues });
  const op = d >= 0 ? "offset" : "inset";
  const hash = sha256Hex(stableStringify({ op, delta: round6(d), mesh: meshOut })).slice(0, o.hashLen);
  return { ok: true, op, delta: round6(d), mesh: meshOut, summary: validation.summary, hash };
}
