import { sha256Hex, stableStringify } from "./ids-lite.js";

export const NURBS_DEFAULTS = Object.freeze({
  hashLen: 12,
  maxDegree: 5,
  maxControlPoints: 256,
  maxKnots: 1_024,
  maxSamples: 64,
  samples: 16,
  surfaceSamples: 8,
  maxFaces: 5_000,
  maxModels: 100,
  maxLevels: 1,
  tolerance: 1e-6,
  stamp: "1970-01-01T00:00:00",
});

export const NURBS_HONESTY_NOTES = Object.freeze([
  "Hanya evaluasi NURBS kurva/surface dasar (B-spline rasional, knot clamped) dan Catmull-Clark 1 level untuk quad mesh — tanpa trimming, boolean, fillet, atau SubD lanjutan",
  "Tanpa impor/ekspor .3dm, IGES, atau NURBS STEP; tanpa viewer 3D/GPU — hasil berupa angka ringkasan + CSV",
  "Hasil disimpan sebagai artifact lokal (nurbs-lite); tidak mengubah design graph/takeoff/render dan tidak menulis file model",
]);

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  return { ...NURBS_DEFAULTS, ...o };
}

function round6(value) {
  const n = Number(Number(value).toFixed(6));
  return Object.is(n, -0) ? 0 : n;
}

function roundPoint(p) {
  return [round6(p[0]), round6(p[1]), round6(p[2])];
}

function isFiniteNumber(v) {
  return typeof v === "number" && Number.isFinite(v);
}

function isPoint(p) {
  return Array.isArray(p) && p.length === 3 && p.every(isFiniteNumber);
}

function isInt(v) {
  return typeof v === "number" && Number.isInteger(v);
}

function boundsOf(points) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of points) {
    for (let k = 0; k < 3; k++) {
      if (p[k] < min[k]) min[k] = p[k];
      if (p[k] > max[k]) max[k] = p[k];
    }
  }
  if (!Number.isFinite(min[0])) return [[0, 0, 0], [0, 0, 0]];
  return [min.map(round6), max.map(round6)];
}

function validateKnots(knots, n, degree, opts, label, issues) {
  const o = resolveOpts(opts);
  if (!Array.isArray(knots)) {
    issues.push(`${label} must be an array`);
    return;
  }
  const expected = n + degree + 1;
  if (knots.length !== expected) issues.push(`${label} length must be ${expected}`);
  if (knots.length > o.maxKnots) issues.push(`${label} exceeds maxKnots ${o.maxKnots}`);
  if (!knots.every(isFiniteNumber)) issues.push(`${label} must contain finite numbers`);
  for (let i = 1; i < knots.length; i++) {
    if (knots[i] < knots[i - 1]) {
      issues.push(`${label} must be non-decreasing`);
      break;
    }
  }
  if (knots.length === expected && knots[degree] >= knots[n]) issues.push(`${label} domain is empty`);
}

function validateWeights(weights, shape, issues) {
  if (weights === undefined) return;
  const check = (arr) => {
    if (!Array.isArray(arr) || arr.length === 0) return false;
    return arr.every((w) => isFiniteNumber(w) && w > 0);
  };
  if (shape === "curve") {
    if (!Array.isArray(weights) || !check(weights)) issues.push("weights must be positive finite numbers");
    return;
  }
  if (!Array.isArray(weights) || weights.length === 0 || !weights.every(check)) issues.push("weights must be a positive finite matrix");
}

function validateCurve(model, opts, issues) {
  const o = resolveOpts(opts);
  if (!isInt(model.degree) || model.degree < 1 || model.degree > o.maxDegree) issues.push(`degree must be integer 1..${o.maxDegree}`);
  if (!Array.isArray(model.controlPoints) || model.controlPoints.length < 2) {
    issues.push("controlPoints must have at least 2 points");
    return;
  }
  if (model.controlPoints.length > o.maxControlPoints) issues.push(`controlPoints exceeds maxControlPoints ${o.maxControlPoints}`);
  if (isInt(model.degree) && model.controlPoints.length < model.degree + 1) issues.push("controlPoints must be at least degree + 1");
  if (!model.controlPoints.every(isPoint)) issues.push("controlPoints must be [x,y,z] finite numbers");
  if (model.weights !== undefined) {
    validateWeights(model.weights, "curve", issues);
    if (Array.isArray(model.weights) && model.weights.length !== model.controlPoints.length) issues.push("weights length must equal controlPoints length");
  }
  if (isInt(model.degree)) validateKnots(model.knots, model.controlPoints.length, model.degree, opts, "knots", issues);
}

function validateSurface(model, opts, issues) {
  const o = resolveOpts(opts);
  if (!isInt(model.degreeU) || model.degreeU < 1 || model.degreeU > o.maxDegree) issues.push(`degreeU must be integer 1..${o.maxDegree}`);
  if (!isInt(model.degreeV) || model.degreeV < 1 || model.degreeV > o.maxDegree) issues.push(`degreeV must be integer 1..${o.maxDegree}`);
  if (!Array.isArray(model.controlPoints) || model.controlPoints.length < 2) {
    issues.push("controlPoints must be a rows x cols matrix with rows >= 2");
    return;
  }
  const rows = model.controlPoints.length;
  const cols = Array.isArray(model.controlPoints[0]) ? model.controlPoints[0].length : 0;
  if (cols < 2) issues.push("controlPoints must be a rows x cols matrix with cols >= 2");
  if (!model.controlPoints.every((row) => Array.isArray(row) && row.length === cols)) issues.push("controlPoints rows must have equal cols");
  if (rows * cols > o.maxControlPoints) issues.push(`controlPoints exceeds maxControlPoints ${o.maxControlPoints}`);
  if (isInt(model.degreeU) && rows < model.degreeU + 1) issues.push("controlPoints rows must be at least degreeU + 1");
  if (isInt(model.degreeV) && cols < model.degreeV + 1) issues.push("controlPoints cols must be at least degreeV + 1");
  if (!model.controlPoints.every((row) => Array.isArray(row) && row.every(isPoint))) issues.push("controlPoints must contain [x,y,z] finite numbers");
  if (model.weights !== undefined) {
    validateWeights(model.weights, "surface", issues);
    const okShape = Array.isArray(model.weights) && model.weights.length === rows && model.weights.every((row) => Array.isArray(row) && row.length === cols);
    if (!okShape) issues.push("weights must be a rows x cols positive finite matrix");
  }
  if (isInt(model.degreeU)) validateKnots(model.knotsU, rows, model.degreeU, opts, "knotsU", issues);
  if (isInt(model.degreeV)) validateKnots(model.knotsV, cols, model.degreeV, opts, "knotsV", issues);
}

function validateSubd(model, opts, issues) {
  const o = resolveOpts(opts);
  if (!Array.isArray(model.vertices) || model.vertices.length < 4) {
    issues.push("vertices must have at least 4 points");
    return;
  }
  if (!model.vertices.every(isPoint)) issues.push("vertices must be [x,y,z] finite numbers");
  if (model.levels !== undefined && model.levels !== 1) issues.push(`levels must be 1 (maxLevels ${o.maxLevels})`);
  if (!Array.isArray(model.faces) || model.faces.length === 0) {
    issues.push("faces must be a non-empty array");
    return;
  }
  if (model.faces.length > o.maxFaces) issues.push(`faces exceeds maxFaces ${o.maxFaces}`);
  for (const f of model.faces) {
    if (!Array.isArray(f) || f.length !== 4 || !f.every(isInt)) {
      issues.push("faces must be quads [a,b,c,d]");
      continue;
    }
    if (f.some((i) => i < 0 || i >= model.vertices.length)) issues.push("face index out of range");
    if (new Set(f).size !== 4) issues.push("face indices must be unique");
  }
}

export function validateNurbsModel(model, opts = {}) {
  const issues = [];
  if (!model || typeof model !== "object" || Array.isArray(model)) return { ok: false, issues: ["model must be an object"] };
  if (!["curve", "surface", "subd"].includes(model.kind)) issues.push("kind must be curve, surface, or subd");
  if (model.name !== undefined && typeof model.name !== "string") issues.push("name must be a string");
  if (model.kind === "curve") validateCurve(model, opts, issues);
  else if (model.kind === "surface") validateSurface(model, opts, issues);
  else if (model.kind === "subd") validateSubd(model, opts, issues);
  return { ok: issues.length === 0, issues };
}

function findSpan(n, degree, t, knots) {
  if (t >= knots[n]) return n - 1;
  let low = degree;
  let high = n;
  let mid = Math.floor((low + high) / 2);
  while (t < knots[mid] || t >= knots[mid + 1]) {
    if (t < knots[mid]) high = mid;
    else low = mid;
    mid = Math.floor((low + high) / 2);
  }
  return mid;
}

function basisFunctions(span, degree, t, knots) {
  const N = new Array(degree + 1).fill(0);
  const left = new Array(degree + 1).fill(0);
  const right = new Array(degree + 1).fill(0);
  N[0] = 1;
  for (let j = 1; j <= degree; j++) {
    left[j] = t - knots[span + 1 - j];
    right[j] = knots[span + j] - t;
    let saved = 0;
    for (let r = 0; r < j; r++) {
      const denom = right[r + 1] + left[j - r];
      const temp = denom === 0 ? 0 : N[r] / denom;
      N[r] = saved + right[r + 1] * temp;
      saved = left[j - r] * temp;
    }
    N[j] = saved;
  }
  return N;
}

function weightsOfCurve(curve) {
  return Array.isArray(curve.weights) ? curve.weights : new Array(curve.controlPoints.length).fill(1);
}

function weightsOfSurface(surface) {
  if (Array.isArray(surface.weights)) return surface.weights;
  return surface.controlPoints.map((row) => new Array(row.length).fill(1));
}

function evalCurveRaw(curve, t) {
  const n = curve.controlPoints.length;
  const degree = curve.degree;
  const span = findSpan(n, degree, t, curve.knots);
  const N = basisFunctions(span, degree, t, curve.knots);
  const weights = weightsOfCurve(curve);
  let num0 = 0;
  let num1 = 0;
  let num2 = 0;
  let den = 0;
  for (let i = 0; i <= degree; i++) {
    const idx = span - degree + i;
    const b = N[i] * weights[idx];
    const p = curve.controlPoints[idx];
    den += b;
    num0 += b * p[0];
    num1 += b * p[1];
    num2 += b * p[2];
  }
  return [num0 / den, num1 / den, num2 / den];
}

export function evalCurve(curve, t, opts = {}) {
  const v = validateNurbsModel(curve, opts);
  if (!v.ok || curve.kind !== "curve") throw new Error(`invalid curve: ${v.issues.join("; ") || "kind must be curve"}`);
  if (!isFiniteNumber(t)) throw new Error("t must be a finite number");
  const u0 = curve.knots[curve.degree];
  const u1 = curve.knots[curve.controlPoints.length];
  if (t < u0 || t > u1) throw new Error(`t out of range [${u0}, ${u1}]`);
  return roundPoint(evalCurveRaw(curve, t));
}

export function sampleCurve(curve, count = NURBS_DEFAULTS.samples, opts = {}) {
  const o = resolveOpts(opts);
  const v = validateNurbsModel(curve, o);
  if (!v.ok || curve.kind !== "curve") throw new Error(`invalid curve: ${v.issues.join("; ") || "kind must be curve"}`);
  if (!isInt(count) || count < 2 || count > o.maxSamples) throw new Error(`count must be integer 2..${o.maxSamples}`);
  const u0 = curve.knots[curve.degree];
  const u1 = curve.knots[curve.controlPoints.length];
  const points = [];
  for (let i = 0; i < count; i++) {
    const t = i === count - 1 ? u1 : u0 + ((u1 - u0) * i) / (count - 1);
    points.push(roundPoint(evalCurveRaw(curve, t)));
  }
  return points;
}

function evalSurfaceRaw(surface, u, v) {
  const rows = surface.controlPoints.length;
  const cols = surface.controlPoints[0].length;
  const spanU = findSpan(rows, surface.degreeU, u, surface.knotsU);
  const spanV = findSpan(cols, surface.degreeV, v, surface.knotsV);
  const Nu = basisFunctions(spanU, surface.degreeU, u, surface.knotsU);
  const Nv = basisFunctions(spanV, surface.degreeV, v, surface.knotsV);
  const weights = weightsOfSurface(surface);
  let num0 = 0;
  let num1 = 0;
  let num2 = 0;
  let den = 0;
  for (let i = 0; i <= surface.degreeU; i++) {
    const iu = spanU - surface.degreeU + i;
    for (let j = 0; j <= surface.degreeV; j++) {
      const iv = spanV - surface.degreeV + j;
      const b = Nu[i] * Nv[j] * weights[iu][iv];
      const p = surface.controlPoints[iu][iv];
      den += b;
      num0 += b * p[0];
      num1 += b * p[1];
      num2 += b * p[2];
    }
  }
  return [num0 / den, num1 / den, num2 / den];
}

export function evalSurface(surface, u, v, opts = {}) {
  const val = validateNurbsModel(surface, opts);
  if (!val.ok || surface.kind !== "surface") throw new Error(`invalid surface: ${val.issues.join("; ") || "kind must be surface"}`);
  if (!isFiniteNumber(u) || !isFiniteNumber(v)) throw new Error("u and v must be finite numbers");
  const u0 = surface.knotsU[surface.degreeU];
  const u1 = surface.knotsU[surface.controlPoints.length];
  const v0 = surface.knotsV[surface.degreeV];
  const v1 = surface.knotsV[surface.controlPoints[0].length];
  if (u < u0 || u > u1) throw new Error(`u out of range [${u0}, ${u1}]`);
  if (v < v0 || v > v1) throw new Error(`v out of range [${v0}, ${v1}]`);
  return roundPoint(evalSurfaceRaw(surface, u, v));
}

export function sampleSurface(surface, nu = NURBS_DEFAULTS.surfaceSamples, nv = NURBS_DEFAULTS.surfaceSamples, opts = {}) {
  const o = resolveOpts(opts);
  const val = validateNurbsModel(surface, o);
  if (!val.ok || surface.kind !== "surface") throw new Error(`invalid surface: ${val.issues.join("; ") || "kind must be surface"}`);
  if (!isInt(nu) || nu < 2 || nu > o.maxSamples) throw new Error(`nu must be integer 2..${o.maxSamples}`);
  if (!isInt(nv) || nv < 2 || nv > o.maxSamples) throw new Error(`nv must be integer 2..${o.maxSamples}`);
  const u0 = surface.knotsU[surface.degreeU];
  const u1 = surface.knotsU[surface.controlPoints.length];
  const v0 = surface.knotsV[surface.degreeV];
  const v1 = surface.knotsV[surface.controlPoints[0].length];
  const grid = [];
  for (let i = 0; i < nu; i++) {
    const u = i === nu - 1 ? u1 : u0 + ((u1 - u0) * i) / (nu - 1);
    const row = [];
    for (let j = 0; j < nv; j++) {
      const v = j === nv - 1 ? v1 : v0 + ((v1 - v0) * j) / (nv - 1);
      row.push(roundPoint(evalSurfaceRaw(surface, u, v)));
    }
    grid.push(row);
  }
  return grid;
}

export function subdivideQuadMesh(mesh, opts = {}) {
  const o = resolveOpts(opts);
  const v = validateNurbsModel({ ...mesh, kind: "subd", levels: opts.levels ?? mesh?.levels ?? 1 }, o);
  if (!v.ok) throw new Error(`invalid subd mesh: ${v.issues.join("; ")}`);
  const levels = opts.levels ?? 1;
  if (levels !== 1) throw new Error(`levels must be 1 (maxLevels ${o.maxLevels})`);
  const V = mesh.vertices;
  const faces = mesh.faces;
  const facePoints = faces.map((f) => {
    const sum = [0, 0, 0];
    for (const idx of f) {
      for (let k = 0; k < 3; k++) sum[k] += V[idx][k];
    }
    return [sum[0] / 4, sum[1] / 4, sum[2] / 4];
  });
  const edgeMap = new Map();
  const edges = [];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    for (let i = 0; i < 4; i++) {
      const a = f[i];
      const b = f[(i + 1) % 4];
      const key = a < b ? `${a}:${b}` : `${b}:${a}`;
      let e = edgeMap.get(key);
      if (!e) {
        e = { a: Math.min(a, b), b: Math.max(a, b), faces: [] };
        edgeMap.set(key, e);
        edges.push(e);
      }
      e.faces.push(fi);
    }
  }
  const edgePoints = edges.map((e) => {
    const pa = V[e.a];
    const pb = V[e.b];
    if (e.faces.length === 1) return [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2, (pa[2] + pb[2]) / 2];
    const sum = [pa[0] + pb[0], pa[1] + pb[1], pa[2] + pb[2]];
    for (const fi of e.faces) {
      const fp = facePoints[fi];
      for (let k = 0; k < 3; k++) sum[k] += fp[k];
    }
    const denom = 2 + e.faces.length;
    return [sum[0] / denom, sum[1] / denom, sum[2] / denom];
  });
  const vertexFaces = V.map(() => []);
  const vertexEdges = V.map(() => []);
  const boundaryNeighbors = V.map(() => []);
  for (let fi = 0; fi < faces.length; fi++) {
    for (const idx of faces[fi]) if (!vertexFaces[idx].includes(fi)) vertexFaces[idx].push(fi);
  }
  for (let ei = 0; ei < edges.length; ei++) {
    const e = edges[ei];
    vertexEdges[e.a].push(ei);
    vertexEdges[e.b].push(ei);
    if (e.faces.length === 1) {
      boundaryNeighbors[e.a].push(e.b);
      boundaryNeighbors[e.b].push(e.a);
    }
  }
  const vertexPoints = V.map((p, vi) => {
    const bn = boundaryNeighbors[vi];
    if (bn.length > 0) {
      if (bn.length === 2) {
        const a = V[bn[0]];
        const b = V[bn[1]];
        return [(a[0] + 6 * p[0] + b[0]) / 8, (a[1] + 6 * p[1] + b[1]) / 8, (a[2] + 6 * p[2] + b[2]) / 8];
      }
      if (bn.length === 1) {
        const a = V[bn[0]];
        return [(a[0] + p[0]) / 2, (a[1] + p[1]) / 2, (a[2] + p[2]) / 2];
      }
      return p.slice();
    }
    const incFaces = vertexFaces[vi];
    const incEdges = vertexEdges[vi];
    if (incFaces.length === 0 || incEdges.length === 0) return p.slice();
    const F = [0, 0, 0];
    for (const fi of incFaces) {
      for (let k = 0; k < 3; k++) F[k] += facePoints[fi][k];
    }
    F[0] /= incFaces.length;
    F[1] /= incFaces.length;
    F[2] /= incFaces.length;
    const R = [0, 0, 0];
    for (const ei of incEdges) {
      const e = edges[ei];
      const pa = V[e.a];
      const pb = V[e.b];
      R[0] += (pa[0] + pb[0]) / 2;
      R[1] += (pa[1] + pb[1]) / 2;
      R[2] += (pa[2] + pb[2]) / 2;
    }
    R[0] /= incEdges.length;
    R[1] /= incEdges.length;
    R[2] /= incEdges.length;
    const n = incEdges.length;
    return [(F[0] + 2 * R[0] + (n - 3) * p[0]) / n, (F[1] + 2 * R[1] + (n - 3) * p[1]) / n, (F[2] + 2 * R[2] + (n - 3) * p[2]) / n];
  });
  const outVertices = [...vertexPoints, ...edgePoints, ...facePoints].map(roundPoint);
  const edgeIndex = (a, b) => {
    const key = a < b ? `${a}:${b}` : `${b}:${a}`;
    return edgeMap.get(key);
  };
  const edgeOffset = V.length;
  const faceOffset = V.length + edges.length;
  const outFaces = [];
  for (let fi = 0; fi < faces.length; fi++) {
    const f = faces[fi];
    for (let i = 0; i < 4; i++) {
      const prev = f[(i + 3) % 4];
      const cur = f[i];
      const next = f[(i + 1) % 4];
      const eNext = edges.indexOf(edgeIndex(cur, next));
      const ePrev = edges.indexOf(edgeIndex(prev, cur));
      outFaces.push([cur, edgeOffset + eNext, faceOffset + fi, edgeOffset + ePrev]);
    }
  }
  return { vertices: outVertices, faces: outFaces };
}

function failureSummary(kind, name, opts, issues) {
  const o = resolveOpts(opts);
  return {
    ok: false,
    kind: typeof kind === "string" ? kind : "",
    name: typeof name === "string" ? name : "",
    summary: { ok: false, kind: typeof kind === "string" ? kind : "", name: typeof name === "string" ? name : "", hash: "0".repeat(o.hashLen) },
    points: [],
    issues,
  };
}

export function evaluateNurbs(model, opts = {}) {
  const o = resolveOpts(opts);
  const v = validateNurbsModel(model, o);
  if (!v.ok) return failureSummary(model?.kind, model?.name, o, v.issues);
  const kind = model.kind;
  const name = typeof model.name === "string" ? model.name : "";
  if (kind === "curve") {
    const count = opts.count ?? opts.samples ?? o.samples;
    if (!isInt(count) || count < 2 || count > o.maxSamples) return failureSummary(kind, name, o, [`count must be integer 2..${o.maxSamples}`]);
    const points = sampleCurve(model, count, o);
    const bounds = boundsOf(points);
    const base = { kind, name, degree: model.degree, controlPoints: model.controlPoints.length, samples: count, bounds, points };
    const hash = sha256Hex(stableStringify(base)).slice(0, o.hashLen);
    const summary = { ok: true, kind, name, degree: model.degree, controlPoints: model.controlPoints.length, samples: count, points: points.length, bounds, hash };
    return { ok: true, kind, name, summary, points, issues: [] };
  }
  if (kind === "surface") {
    const nu = opts.samplesU ?? opts.nu ?? o.surfaceSamples;
    const nv = opts.samplesV ?? opts.nv ?? o.surfaceSamples;
    if (!isInt(nu) || nu < 2 || nu > o.maxSamples) return failureSummary(kind, name, o, [`samplesU must be integer 2..${o.maxSamples}`]);
    if (!isInt(nv) || nv < 2 || nv > o.maxSamples) return failureSummary(kind, name, o, [`samplesV must be integer 2..${o.maxSamples}`]);
    const grid = sampleSurface(model, nu, nv, o);
    const points = grid.flat();
    const bounds = boundsOf(points);
    const rows = model.controlPoints.length;
    const cols = model.controlPoints[0].length;
    const base = { kind, name, degreeU: model.degreeU, degreeV: model.degreeV, rows, cols, samplesU: nu, samplesV: nv, bounds, points };
    const hash = sha256Hex(stableStringify(base)).slice(0, o.hashLen);
    const summary = { ok: true, kind, name, degreeU: model.degreeU, degreeV: model.degreeV, rows, cols, samplesU: nu, samplesV: nv, points: points.length, bounds, hash };
    return { ok: true, kind, name, summary, points, grid, issues: [] };
  }
  const levels = opts.levels ?? model.levels ?? 1;
  if (levels !== 1) return failureSummary(kind, name, o, [`levels must be 1 (maxLevels ${o.maxLevels})`]);
  let mesh;
  try {
    mesh = subdivideQuadMesh(model, { ...o, levels });
  } catch (err) {
    return failureSummary(kind, name, o, [String(err.message || err)]);
  }
  const points = mesh.vertices;
  const bounds = boundsOf(points);
  const base = { kind, name, levels, vertices: mesh.vertices.length, faces: mesh.faces.length, bounds, points, mesh };
  const hash = sha256Hex(stableStringify(base)).slice(0, o.hashLen);
  const summary = { ok: true, kind, name, levels, vertices: mesh.vertices.length, faces: mesh.faces.length, points: points.length, bounds, hash };
  return { ok: true, kind, name, summary, points, mesh, issues: [] };
}

export function nurbsSummary(model, opts = {}) {
  return evaluateNurbs(model, opts).summary;
}

function csvCell(value) {
  const s = String(value ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function nurbsToCSV(entries, opts = {}) {
  const list = Array.isArray(entries) ? entries : [];
  const lines = ["id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max"];
  for (const entry of list) {
    const s = entry.summary || {};
    let degree = "-";
    let controlPoints = "-";
    if (entry.kind === "curve") {
      degree = s.degree;
      controlPoints = s.controlPoints;
    } else if (entry.kind === "surface") {
      degree = `${s.degreeU}x${s.degreeV}`;
      controlPoints = (s.rows ?? 0) * (s.cols ?? 0);
    }
    const bounds = s.bounds || [[0, 0, 0], [0, 0, 0]];
    const faces = entry.kind === "subd" ? s.faces : "";
    lines.push([
      csvCell(entry.id),
      csvCell(entry.kind),
      csvCell(entry.name),
      csvCell(degree),
      csvCell(controlPoints),
      csvCell(entry.points ? entry.points.length : 0),
      csvCell(faces),
      csvCell(bounds[0].join("|")),
      csvCell(bounds[1].join("|")),
    ].join(","));
  }
  return lines.join("\n") + "\n";
}

export function nurbsArtifactSummary(entries, opts = {}) {
  const list = Array.isArray(entries) ? entries : [];
  const o = resolveOpts(opts);
  const counts = {
    models: list.length,
    curves: list.filter((e) => e?.kind === "curve").length,
    surfaces: list.filter((e) => e?.kind === "surface").length,
    subd: list.filter((e) => e?.kind === "subd").length,
  };
  const payload = {
    ...counts,
    entries: list.map((e) => ({ id: e?.id ?? "", kind: e?.kind ?? "", name: e?.name ?? "", hash: e?.summary?.hash ?? "" })),
  };
  return { ...counts, hash: sha256Hex(stableStringify(payload)).slice(0, o.hashLen) };
}

function hashPayloadForEntry(entry) {
  const s = entry.summary || {};
  if (entry.kind === "curve") {
    return { kind: "curve", name: s.name, degree: s.degree, controlPoints: s.controlPoints, samples: s.samples, bounds: s.bounds, points: entry.points };
  }
  if (entry.kind === "surface") {
    return { kind: "surface", name: s.name, degreeU: s.degreeU, degreeV: s.degreeV, rows: s.rows, cols: s.cols, samplesU: s.samplesU, samplesV: s.samplesV, bounds: s.bounds, points: entry.points };
  }
  return { kind: "subd", name: s.name, levels: s.levels, vertices: s.vertices, faces: s.faces, bounds: s.bounds, points: entry.points, mesh: entry.mesh };
}

export function validateNurbsArtifact(entries, opts = {}) {
  const o = resolveOpts(opts);
  const issues = [];
  if (!Array.isArray(entries)) return { ok: false, issues: ["entries must be an array"] };
  if (entries.length > o.maxModels) issues.push(`entries exceeds maxModels ${o.maxModels}`);
  const seen = new Set();
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const prefix = `entry ${i}`;
    const before = issues.length;
    if (!entry || typeof entry !== "object") {
      issues.push(`${prefix} must be an object`);
      continue;
    }
    if (typeof entry.id !== "string" || !entry.id) issues.push(`${prefix} id must be a non-empty string`);
    else if (seen.has(entry.id)) issues.push(`${prefix} duplicate id ${entry.id}`);
    else seen.add(entry.id);
    if (!["curve", "surface", "subd"].includes(entry.kind)) {
      issues.push(`${prefix} invalid kind`);
      continue;
    }
    const s = entry.summary;
    if (!s || typeof s !== "object" || s.ok !== true) {
      issues.push(`${prefix} summary missing or not ok`);
      continue;
    }
    if (typeof s.name !== "string") issues.push(`${prefix} summary name must be a string`);
    if (!/^[0-9a-f]{12}$/.test(String(s.hash || ""))) issues.push(`${prefix} summary hash invalid`);
    if (!Array.isArray(entry.points) || entry.points.length === 0 || !entry.points.every(isPoint)) {
      issues.push(`${prefix} points must be finite [x,y,z]`);
      continue;
    }
    if (!Array.isArray(s.bounds) || s.bounds.length !== 2 || !isPoint(s.bounds[0]) || !isPoint(s.bounds[1])) issues.push(`${prefix} bounds invalid`);
    else {
      const b = boundsOf(entry.points);
      if (stableStringify(b) !== stableStringify(s.bounds)) issues.push(`${prefix} bounds mismatch`);
    }
    if (entry.kind === "curve") {
      if (!isInt(s.degree) || s.degree < 1) issues.push(`${prefix} degree invalid`);
      if (!isInt(s.controlPoints) || s.controlPoints < 2) issues.push(`${prefix} controlPoints invalid`);
      if (!isInt(s.samples) || s.samples !== entry.points.length) issues.push(`${prefix} samples mismatch`);
    } else if (entry.kind === "surface") {
      if (!isInt(s.degreeU) || !isInt(s.degreeV) || s.degreeU < 1 || s.degreeV < 1) issues.push(`${prefix} degree invalid`);
      if (!isInt(s.rows) || !isInt(s.cols) || s.rows < 2 || s.cols < 2) issues.push(`${prefix} rows/cols invalid`);
      if (!isInt(s.samplesU) || !isInt(s.samplesV) || s.samplesU * s.samplesV !== entry.points.length) issues.push(`${prefix} samples mismatch`);
    } else {
      if (s.levels !== 1) issues.push(`${prefix} levels invalid`);
      if (!isInt(s.vertices) || s.vertices !== entry.points.length) issues.push(`${prefix} vertices mismatch`);
      if (!entry.mesh || !Array.isArray(entry.mesh.faces) || !Array.isArray(entry.mesh.vertices)) issues.push(`${prefix} mesh invalid`);
      else {
        if (entry.mesh.vertices.length !== entry.points.length) issues.push(`${prefix} mesh vertices mismatch`);
        if (!isInt(s.faces) || s.faces !== entry.mesh.faces.length) issues.push(`${prefix} faces mismatch`);
        for (const f of entry.mesh.faces) {
          if (!Array.isArray(f) || f.length !== 4 || !f.every(isInt)) issues.push(`${prefix} mesh face must be a quad`);
          else if (f.some((idx) => idx < 0 || idx >= entry.points.length)) issues.push(`${prefix} mesh face index out of range`);
        }
      }
    }
    if (issues.length === before) {
      const expected = sha256Hex(stableStringify(hashPayloadForEntry(entry))).slice(0, o.hashLen);
      if (expected !== s.hash) issues.push(`${prefix} hash mismatch`);
    }
  }
  return { ok: issues.length === 0, issues };
}
