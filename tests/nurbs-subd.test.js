import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  NURBS_DEFAULTS,
  NURBS_HONESTY_NOTES,
  validateNurbsModel,
  evalCurve,
  sampleCurve,
  evalSurface,
  sampleSurface,
  subdivideQuadMesh,
  evaluateNurbs,
  nurbsSummary,
  nurbsToCSV,
  validateNurbsArtifact,
} from "../src/core/nurbs-lite.js";

const curveRef = {
  kind: "curve",
  name: "curve_ref",
  degree: 2,
  controlPoints: [[0, 0, 0], [5000, 0, 0], [5000, 5000, 0]],
  weights: [1, 1, 1],
  knots: [0, 0, 0, 1, 1, 1],
};

const arcRef = {
  kind: "curve",
  name: "arc_ref",
  degree: 2,
  controlPoints: [[1000, 0, 0], [1000, 1000, 0], [0, 1000, 0]],
  weights: [1, Math.SQRT1_2, 1],
  knots: [0, 0, 0, 1, 1, 1],
};

const surfaceRef = {
  kind: "surface",
  name: "surf_ref",
  degreeU: 2,
  degreeV: 2,
  controlPoints: [
    [[0, 0, 0], [0, 5000, 0], [0, 10000, 0]],
    [[5000, 0, 0], [5000, 5000, 0], [5000, 10000, 0]],
    [[10000, 0, 0], [10000, 5000, 0], [10000, 10000, 0]],
  ],
  weights: [[1, 1, 1], [1, 1, 1], [1, 1, 1]],
  knotsU: [0, 0, 0, 1, 1, 1],
  knotsV: [0, 0, 0, 1, 1, 1],
};

const cube = {
  kind: "subd",
  name: "cube",
  vertices: [
    [0, 0, 0], [1000, 0, 0], [1000, 1000, 0], [0, 1000, 0],
    [0, 0, 1000], [1000, 0, 1000], [1000, 1000, 1000], [0, 1000, 1000],
  ],
  faces: [
    [0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4],
    [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
  ],
};

const patch = {
  kind: "subd",
  name: "patch",
  vertices: [
    [0, 0, 0], [1000, 0, 0], [2000, 0, 0],
    [0, 1000, 0], [1000, 1000, 0], [2000, 1000, 0],
  ],
  faces: [[0, 1, 4, 3], [1, 2, 5, 4]],
};

function entryFrom(id, model, opts = {}) {
  const r = evaluateNurbs(model, opts);
  assert.equal(r.ok, true, r.issues.join("; "));
  return { id, kind: r.kind, name: r.name, summary: r.summary, points: r.points, ...(r.mesh ? { mesh: r.mesh } : {}) };
}

function freshSummary(model, opts = {}) {
  const out = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      'import { pathToFileURL } from "node:url"; const { evaluateNurbs } = await import(pathToFileURL(process.cwd() + "/src/core/nurbs-lite.js").href); let s = ""; for await (const chunk of process.stdin) s += chunk; const { model, opts } = JSON.parse(s); const r = evaluateNurbs(model, opts); console.log(JSON.stringify({ summary: r.summary, points: r.points }));',
    ],
    { input: JSON.stringify({ model, opts }), encoding: "utf8", cwd: process.cwd() }
  );
  assert.equal(out.status, 0, out.stderr);
  return JSON.parse(out.stdout.trim());
}

test("nurbs-lite: defaults, honesty notes, validasi model", () => {
  assert.equal(NURBS_DEFAULTS.hashLen, 12);
  assert.equal(NURBS_DEFAULTS.maxDegree, 5);
  assert.equal(NURBS_DEFAULTS.maxControlPoints, 256);
  assert.equal(NURBS_DEFAULTS.maxKnots, 1_024);
  assert.equal(NURBS_DEFAULTS.maxSamples, 64);
  assert.equal(NURBS_DEFAULTS.samples, 16);
  assert.equal(NURBS_DEFAULTS.surfaceSamples, 8);
  assert.equal(NURBS_DEFAULTS.maxFaces, 5_000);
  assert.equal(NURBS_DEFAULTS.maxModels, 100);
  assert.equal(NURBS_DEFAULTS.maxLevels, 1);
  assert.equal(NURBS_DEFAULTS.tolerance, 1e-6);
  assert.equal(NURBS_DEFAULTS.stamp, "1970-01-01T00:00:00");
  assert.ok(Object.isFrozen(NURBS_DEFAULTS));
  assert.equal(NURBS_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(NURBS_HONESTY_NOTES));
  assert.ok(NURBS_HONESTY_NOTES[0].includes("Catmull-Clark 1 level"));
  assert.ok(NURBS_HONESTY_NOTES[1].includes("tanpa viewer 3D/GPU"));
  assert.ok(NURBS_HONESTY_NOTES[2].includes("artifact lokal"));

  assert.deepEqual(validateNurbsModel(curveRef), { ok: true, issues: [] });
  assert.deepEqual(validateNurbsModel(surfaceRef), { ok: true, issues: [] });
  assert.deepEqual(validateNurbsModel(cube), { ok: true, issues: [] });

  assert.equal(validateNurbsModel(null).ok, false);
  assert.equal(validateNurbsModel([]).ok, false);
  assert.equal(validateNurbsModel({ kind: "mesh" }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, degree: 0 }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, degree: 6 }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, degree: 3 }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, knots: [0, 0, 0, 1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, knots: [0, 0, 1, 0, 1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, weights: [1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, weights: [1, 0, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, weights: [1, -1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, controlPoints: [[0, 0, 0], [NaN, 0, 0], [1, 1, 0]] }).ok, false);
  assert.equal(validateNurbsModel({ ...curveRef, name: 42 }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, controlPoints: [[[0, 0, 0]]] }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, controlPoints: [[[0, 0, 0], [0, 1, 0]], [[1, 0, 0]]] }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, weights: [[1, 1, 1], [1, 1, 1]] }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, knotsU: [0, 0, 0, 1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, knotsV: [0, 0, 1, 0, 1, 1] }).ok, false);
  assert.equal(validateNurbsModel({ ...surfaceRef, degreeU: 6 }).ok, false);
  assert.equal(validateNurbsModel({ ...cube, faces: [[0, 1, 2, 3, 4]] }).ok, false);
  assert.equal(validateNurbsModel({ ...cube, faces: [[0, 1, 2, 8]] }).ok, false);
  assert.equal(validateNurbsModel({ ...cube, faces: [[0, 1, 1, 2]] }).ok, false);
  assert.equal(validateNurbsModel({ ...cube, faces: [] }).ok, false);
  assert.equal(validateNurbsModel({ ...cube, levels: 2 }).ok, false);
  assert.equal(validateNurbsModel(cube, { maxFaces: 2 }).ok, false);
  assert.equal(validateNurbsModel(curveRef, { maxDegree: 1 }).ok, false);
  assert.equal(validateNurbsModel(curveRef, { maxControlPoints: 2 }).ok, false);
  assert.equal(validateNurbsModel(curveRef, { maxKnots: 4 }).ok, false);

  const bad = evaluateNurbs({ kind: "curve", degree: 9 });
  assert.equal(bad.ok, false);
  assert.equal(bad.summary.hash, "0".repeat(12));
  assert.ok(bad.issues.length > 0);
});

test("nurbs-lite: kurva Bezier + rational arc, sampling, determinisme lintas proses", () => {
  assert.deepEqual(evalCurve(curveRef, 0), [0, 0, 0]);
  assert.deepEqual(evalCurve(curveRef, 0.25), [2187.5, 312.5, 0]);
  assert.deepEqual(evalCurve(curveRef, 0.5), [3750, 1250, 0]);
  assert.deepEqual(evalCurve(curveRef, 0.75), [4687.5, 2812.5, 0]);
  assert.deepEqual(evalCurve(curveRef, 1), [5000, 5000, 0]);
  assert.deepEqual(sampleCurve(curveRef, 5), [
    [0, 0, 0], [2187.5, 312.5, 0], [3750, 1250, 0], [4687.5, 2812.5, 0], [5000, 5000, 0],
  ]);
  assert.deepEqual(evalCurve(arcRef, 0.5), [707.106781, 707.106781, 0]);

  const r1 = evaluateNurbs(curveRef, { count: 5 });
  const r2 = evaluateNurbs(curveRef, { count: 5 });
  assert.equal(r1.ok, true);
  assert.equal(r1.summary.hash, "cd9333d934d5");
  assert.match(r1.summary.hash, /^[0-9a-f]{12}$/);
  assert.deepEqual(r1.summary.bounds, [[0, 0, 0], [5000, 5000, 0]]);
  assert.equal(r1.summary.degree, 2);
  assert.equal(r1.summary.controlPoints, 3);
  assert.equal(r1.summary.samples, 5);
  assert.equal(r1.summary.points, 5);
  assert.deepEqual(r1.summary, r2.summary);
  assert.deepEqual(r1.points, r2.points);
  const fresh = freshSummary(curveRef, { count: 5 });
  assert.deepEqual(fresh.summary, r1.summary);
  assert.deepEqual(fresh.points, r1.points);
  assert.deepEqual(nurbsSummary(curveRef, { count: 5 }), r1.summary);

  const arc = evaluateNurbs(arcRef);
  assert.equal(arc.ok, true);
  assert.equal(arc.summary.samples, 16);
  assert.equal(arc.summary.hash, "441f68242a9f");
  assert.deepEqual(arc.summary.bounds, [[0, 0, 0], [1000, 1000, 0]]);

  assert.throws(() => evalCurve(curveRef, -0.1), /t out of range/);
  assert.throws(() => evalCurve(curveRef, 1.1), /t out of range/);
  assert.throws(() => evalCurve(curveRef, NaN), /finite number/);
  assert.throws(() => evalCurve({ ...curveRef, degree: 9 }, 0.5), /invalid curve/);
  assert.equal(evaluateNurbs(curveRef, { count: 1 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { count: 65 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { count: 2 }).ok, true);
  assert.equal(sampleCurve(curveRef, 2).length, 2);
});

test("nurbs-lite: surface tensor-product 3x3, sampling grid, bobot rasional, determinisme", () => {
  assert.deepEqual(evalSurface(surfaceRef, 0.25, 0.75), [2500, 7500, 0]);
  assert.deepEqual(evalSurface(surfaceRef, 0.5, 0.5), [5000, 5000, 0]);
  const grid = sampleSurface(surfaceRef, 3, 3);
  assert.equal(grid.length, 3);
  assert.ok(grid.every((row) => row.length === 3));
  assert.deepEqual(grid[0][0], [0, 0, 0]);
  assert.deepEqual(grid[1][1], [5000, 5000, 0]);
  assert.deepEqual(grid[2][2], [10000, 10000, 0]);

  const r1 = evaluateNurbs(surfaceRef, { samplesU: 3, samplesV: 3 });
  const r2 = evaluateNurbs(surfaceRef, { samplesU: 3, samplesV: 3 });
  assert.equal(r1.ok, true);
  assert.equal(r1.summary.hash, "cdf6e4492198");
  assert.match(r1.summary.hash, /^[0-9a-f]{12}$/);
  assert.equal(r1.summary.degreeU, 2);
  assert.equal(r1.summary.degreeV, 2);
  assert.equal(r1.summary.rows, 3);
  assert.equal(r1.summary.cols, 3);
  assert.equal(r1.summary.samplesU, 3);
  assert.equal(r1.summary.samplesV, 3);
  assert.equal(r1.summary.points, 9);
  assert.deepEqual(r1.summary.bounds, [[0, 0, 0], [10000, 10000, 0]]);
  assert.equal(r1.grid.length, 3);
  assert.deepEqual(r1.summary, r2.summary);
  assert.deepEqual(r1.points, r2.points);
  const fresh = freshSummary(surfaceRef, { samplesU: 3, samplesV: 3 });
  assert.deepEqual(fresh.summary, r1.summary);
  assert.deepEqual(fresh.points, r1.points);

  const weighted = { ...surfaceRef, name: "surf_weighted", weights: [[1, 1, 1], [1, 2, 1], [1, 1, 1]] };
  const rw = evaluateNurbs(weighted, { samplesU: 3, samplesV: 3 });
  assert.equal(rw.ok, true);
  assert.notDeepEqual(evalSurface(weighted, 0.25, 0.25), [2500, 2500, 0]);
  assert.notEqual(rw.summary.hash, r1.summary.hash);

  assert.throws(() => evalSurface(surfaceRef, -0.01, 0.5), /u out of range/);
  assert.throws(() => evalSurface(surfaceRef, 0.5, 1.01), /v out of range/);
  assert.throws(() => evalSurface(surfaceRef, NaN, 0.5), /finite numbers/);
  assert.equal(evaluateNurbs(surfaceRef, { samplesU: 1 }).ok, false);
  assert.equal(evaluateNurbs(surfaceRef, { samplesV: 65 }).ok, false);
});

test("nurbs-lite: SubD Catmull-Clark cube 26/24 + patch terbuka 15/8, determinisme, limit", () => {
  const r1 = evaluateNurbs(cube);
  const r2 = evaluateNurbs(cube);
  assert.equal(r1.ok, true);
  assert.equal(r1.summary.kind, "subd");
  assert.equal(r1.summary.levels, 1);
  assert.equal(r1.summary.vertices, 26);
  assert.equal(r1.summary.faces, 24);
  assert.equal(r1.summary.points, 26);
  assert.equal(r1.summary.hash, "2d2409f0e6f6");
  assert.deepEqual(r1.summary.bounds, [[0, 0, 0], [1000, 1000, 1000]]);
  assert.deepEqual(r1.points[0], [222.222222, 222.222222, 222.222222]);
  assert.deepEqual(r1.points[6], [777.777778, 777.777778, 777.777778]);
  assert.equal(r1.mesh.vertices.length, 26);
  assert.equal(r1.mesh.faces.length, 24);
  for (const f of r1.mesh.faces) {
    assert.equal(f.length, 4);
    assert.equal(new Set(f).size, 4);
    assert.ok(f.every((idx) => idx >= 0 && idx < 26));
  }
  assert.equal(new Set(r1.points.map((p) => p.join(","))).size, 26);
  assert.deepEqual(r1.summary, r2.summary);
  assert.deepEqual(r1.mesh, r2.mesh);
  const fresh = freshSummary(cube, {});
  assert.deepEqual(fresh.summary, r1.summary);
  assert.deepEqual(fresh.points, r1.points);

  const rp = evaluateNurbs(patch);
  assert.equal(rp.ok, true);
  assert.equal(rp.summary.vertices, 15);
  assert.equal(rp.summary.faces, 8);
  assert.equal(rp.summary.hash, "e73adc712b40");
  assert.deepEqual(rp.summary.bounds, [[0, 0, 0], [2000, 1000, 0]]);
  assert.ok(rp.points.some((p) => p[0] === 500 && p[1] === 0 && p[2] === 0));
  assert.ok(rp.points.some((p) => p[0] === 125 && p[1] === 125 && p[2] === 0));
  const mesh = subdivideQuadMesh(patch);
  assert.equal(mesh.vertices.length, 15);
  assert.equal(mesh.faces.length, 8);

  assert.throws(() => subdivideQuadMesh(cube, { levels: 2 }), /levels must be 1/);
  assert.throws(() => subdivideQuadMesh({ ...cube, faces: [[0, 1, 2]] }), /invalid subd mesh/);
  assert.equal(evaluateNurbs({ ...cube, levels: 2 }).ok, false);
  assert.equal(evaluateNurbs({ ...cube, faces: [[0, 1, 2, 3, 4]] }).ok, false);
  assert.equal(evaluateNurbs(cube, { maxFaces: 2 }).ok, false);
  assert.equal(evaluateNurbs(cube, { maxLevels: 1, levels: 2 }).ok, false);
});

test("nurbs-lite: CSV + validate artifact + edge/limit", () => {
  const entries = [
    entryFrom("nurbs_0001", curveRef, { count: 5 }),
    entryFrom("nurbs_0002", surfaceRef, { samplesU: 3, samplesV: 3 }),
    entryFrom("nurbs_0003", cube, {}),
  ];
  assert.deepEqual(validateNurbsArtifact(entries), { ok: true, issues: [] });
  assert.deepEqual(validateNurbsArtifact([]), { ok: true, issues: [] });
  const csv = nurbsToCSV(entries);
  const lines = csv.trimEnd().split("\n");
  assert.equal(lines[0], "id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max");
  assert.equal(lines.length, 4);
  assert.equal(lines[1], "nurbs_0001,curve,curve_ref,2,3,5,,0|0|0,5000|5000|0");
  assert.equal(lines[2], "nurbs_0002,surface,surf_ref,2x2,9,9,,0|0|0,10000|10000|0");
  assert.equal(lines[3], "nurbs_0003,subd,cube,-,-,26,24,0|0|0,1000|1000|1000");
  const quoted = nurbsToCSV([{ ...entries[0], name: 'a,"b"' }]);
  assert.ok(quoted.includes('nurbs_0001,curve,"a,""b""",2,3,5,,0|0|0,5000|5000|0'));
  assert.equal(nurbsToCSV([]), "id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max\n");
  assert.equal(nurbsToCSV(null), "id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max\n");

  assert.equal(validateNurbsArtifact(null).ok, false);
  assert.ok(validateNurbsArtifact([entries[0], entries[0]]).issues.some((i) => i.includes("duplicate id")));
  assert.ok(validateNurbsArtifact([{ ...entries[0], kind: "mesh" }]).issues.some((i) => i.includes("invalid kind")));
  assert.ok(validateNurbsArtifact([{ ...entries[0], summary: { ...entries[0].summary, hash: "000000000000" } }]).issues.some((i) => i.includes("hash mismatch")));
  assert.ok(validateNurbsArtifact([{ ...entries[0], summary: { ...entries[0].summary, hash: "xyz" } }]).issues.some((i) => i.includes("hash invalid")));
  assert.ok(validateNurbsArtifact([{ ...entries[0], points: [] }]).issues.some((i) => i.includes("points")));
  assert.ok(validateNurbsArtifact([{ ...entries[0], summary: { ...entries[0].summary, bounds: [[1, 1, 1], [2, 2, 2]] } }]).issues.some((i) => i.includes("bounds mismatch")));
  assert.ok(validateNurbsArtifact([{ ...entries[2], mesh: { ...entries[2].mesh, faces: [[0, 1, 2]] } }]).issues.some((i) => i.includes("faces mismatch") || i.includes("quad")));
  assert.ok(validateNurbsArtifact([{ ...entries[2], mesh: { ...entries[2].mesh, faces: entries[2].mesh.faces.map((f, i) => (i === 0 ? [0, 1, 2] : f)) } }]).issues.some((i) => i.includes("quad")));
  const tooMany = Array.from({ length: 101 }, (_, i) => ({ ...entries[0], id: `nurbs_${String(i + 1).padStart(4, "0")}` }));
  assert.ok(validateNurbsArtifact(tooMany).issues.some((i) => i.includes("maxModels")));
  assert.equal(validateNurbsArtifact(entries, { maxModels: 2 }).ok, false);

  assert.equal(evaluateNurbs({ ...curveRef, degree: 2 }, { maxDegree: 1 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { maxControlPoints: 2 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { maxKnots: 4 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { count: 5, maxSamples: 4 }).ok, false);
  assert.equal(evaluateNurbs(curveRef, { maxSamples: 4, count: 4 }).ok, true);
  assert.equal(evaluateNurbs(surfaceRef, { samplesU: 3, samplesV: 3, maxSamples: 2 }).ok, false);
  assert.equal(evaluateNurbs(cube, { maxFaces: 2 }).ok, false);
  assert.equal(evaluateNurbs(null).ok, false);
  assert.equal(evaluateNurbs([]).ok, false);
});
