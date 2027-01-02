import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { box } from "../src/core/solids.js";
import {
  KERNEL_DEFAULTS,
  KERNEL_HONESTY_NOTES,
  validateLooseMesh,
  repairLooseMesh,
  canonicalMesh,
  meshHash,
} from "../src/core/geometry-kernel.js";

const cleanBox = () => box({ w: 1000, d: 1000, h: 1000 });

function dirtyBox() {
  const b = cleanBox();
  return {
    vertices: [...b.vertices, [0, 0, 0], [5000, 5000, 5000]],
    faces: [[8, 3, 2, 1], ...b.faces.slice(1), [0, 1, 0], b.faces[1].slice()],
  };
}

test("geometry-kernel: frozen defaults, honesty notes, invalid and empty meshes", () => {
  assert.ok(Object.isFrozen(KERNEL_DEFAULTS));
  assert.equal(KERNEL_DEFAULTS.hashLen, 12);
  assert.equal(KERNEL_DEFAULTS.toleranceMm, 1e-6);
  assert.equal(KERNEL_DEFAULTS.weldToleranceMm, 1);
  assert.equal(KERNEL_DEFAULTS.minFaceAreaMm2, 1e-6);
  assert.equal(KERNEL_DEFAULTS.maxVertices, 200000);
  assert.equal(KERNEL_DEFAULTS.maxFaces, 200000);
  assert.equal(KERNEL_DEFAULTS.stamp, "1970-01-01T00:00:00");
  assert.ok(Object.isFrozen(KERNEL_HONESTY_NOTES));
  assert.equal(KERNEL_HONESTY_NOTES.length, 3);
  assert.ok(KERNEL_HONESTY_NOTES[0].includes("bukan kernel B-rep/NURBS penuh"));
  assert.ok(KERNEL_HONESTY_NOTES[1].includes("open shell/non-manifold dilaporkan jujur"));
  assert.ok(KERNEL_HONESTY_NOTES[2].includes("boolean/offset tahan gagal belum ada"));

  for (const bad of [null, undefined, {}, { vertices: [] }, { faces: [] }, [], "mesh"]) {
    const res = validateLooseMesh(bad);
    assert.equal(res.ok, false, JSON.stringify(bad));
    assert.deepEqual(res.issues, ["invalid-mesh"]);
    assert.equal(res.summary.hash, "000000000000");
    assert.equal(res.summary.vertices, 0);
    const rep = repairLooseMesh(bad);
    assert.equal(rep.ok, false);
    assert.deepEqual(rep.issues, ["invalid-mesh"]);
    assert.deepEqual(rep.report.remainingIssues, ["invalid-mesh"]);
    assert.deepEqual(rep.mesh, { vertices: [], faces: [] });
  }

  const empty = validateLooseMesh({ vertices: [], faces: [] });
  assert.equal(empty.ok, true);
  assert.deepEqual(empty.issues, []);
  assert.equal(empty.summary.vertices, 0);
  assert.equal(empty.summary.faces, 0);
  assert.equal(empty.summary.closed, false);
  assert.equal(empty.summary.hash, "d485a11fd819");

  const badVert = validateLooseMesh({ vertices: [[0, 0, 0], [1, "x", 0], [2, 0, 0]], faces: [[0, 1, 99], [0, 1]] });
  assert.equal(badVert.ok, false);
  assert.deepEqual(badVert.issues, ["invalid-vertex", "face-index-out-of-range", "invalid-face", "stray-vertex"]);
  assert.equal(badVert.summary.invalidFaces, 2);
  assert.equal(badVert.summary.hash, "000000000000");
  assert.equal(meshHash(badVert), "000000000000");

  const limit = validateLooseMesh(cleanBox(), { maxVertices: 4, maxFaces: 2 });
  assert.equal(limit.ok, false);
  assert.deepEqual(limit.issues, ["too-many-vertices", "too-many-faces"]);
  assert.equal(repairLooseMesh(cleanBox(), { maxVertices: 4 }).ok, false);
  assert.deepEqual(repairLooseMesh(cleanBox(), { maxVertices: 4 }).issues, ["too-many-vertices"]);
  assert.deepEqual(repairLooseMesh(cleanBox(), { maxVertices: 4, maxFaces: 2 }).issues, ["too-many-vertices", "too-many-faces"]);
});

test("geometry-kernel: closed box, open shell, non-manifold edge, and disjoint shells", () => {
  const closed = validateLooseMesh(cleanBox());
  assert.equal(closed.ok, true);
  assert.deepEqual(closed.issues, []);
  assert.deepEqual({ ...closed.summary, bounds: { ...closed.summary.bounds } }, {
    vertices: 8,
    faces: 6,
    triangles: 12,
    edges: 12,
    boundaryEdges: 0,
    nonManifoldEdges: 0,
    shells: 1,
    closedShells: 1,
    openShells: 0,
    closed: true,
    manifold: true,
    duplicateVertices: 0,
    strayVertices: 0,
    duplicateFaces: 0,
    degenerateFaces: 0,
    invalidFaces: 0,
    bounds: { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 },
    volumeMm3: 1000000000,
    volumeM3: 1,
    hash: "10de0109c859",
  });

  const b = cleanBox();
  const open = validateLooseMesh({ vertices: b.vertices, faces: b.faces.slice(1) });
  assert.equal(open.ok, false);
  assert.deepEqual(open.issues, ["open-shell"]);
  assert.equal(open.summary.faces, 5);
  assert.equal(open.summary.edges, 12);
  assert.equal(open.summary.boundaryEdges, 4);
  assert.equal(open.summary.closed, false);
  assert.equal(open.summary.openShells, 1);
  assert.equal(open.summary.volumeMm3, 0);
  assert.equal(open.summary.volumeM3, 0);
  assert.equal(open.summary.hash, "23b0e85a9640");

  const nonManifold = validateLooseMesh({
    vertices: [[0, 0, 0], [1000, 0, 0], [0, 1000, 0], [0, 0, 1000], [0, -1000, 0]],
    faces: [[0, 1, 2], [0, 1, 3], [0, 1, 4]],
  });
  assert.equal(nonManifold.ok, false);
  assert.deepEqual(nonManifold.issues, ["open-shell", "non-manifold-edge"]);
  assert.equal(nonManifold.summary.edges, 7);
  assert.equal(nonManifold.summary.boundaryEdges, 6);
  assert.equal(nonManifold.summary.nonManifoldEdges, 1);
  assert.equal(nonManifold.summary.manifold, false);
  assert.equal(nonManifold.summary.closed, false);
  assert.equal(nonManifold.summary.hash, "8dd348c8a9b5");

  const twoShells = validateLooseMesh({
    vertices: [[0, 0, 0], [1000, 0, 0], [0, 1000, 0], [2000, 0, 0], [3000, 0, 0], [2000, 1000, 0]],
    faces: [[0, 1, 2], [3, 4, 5]],
  });
  assert.equal(twoShells.summary.shells, 2);
  assert.equal(twoShells.summary.closedShells, 0);
  assert.equal(twoShells.summary.openShells, 2);
  assert.ok(twoShells.issues.includes("open-shell"));
});

test("geometry-kernel: dirty mesh flags duplicate/degenerate/stray/unwelded issues without expanding bounds", () => {
  const dirty = dirtyBox();
  const res = validateLooseMesh(dirty);
  assert.equal(res.ok, false);
  assert.deepEqual(res.issues, ["degenerate-face", "duplicate-face", "duplicate-vertex", "stray-vertex", "open-shell"]);
  assert.equal(res.summary.vertices, 10);
  assert.equal(res.summary.faces, 6);
  assert.equal(res.summary.duplicateVertices, 1);
  assert.equal(res.summary.strayVertices, 1);
  assert.equal(res.summary.duplicateFaces, 1);
  assert.equal(res.summary.degenerateFaces, 1);
  assert.equal(res.summary.invalidFaces, 0);
  assert.equal(res.summary.boundaryEdges, 4);
  assert.equal(res.summary.openShells, 1);
  assert.equal(res.summary.closed, false);
  assert.equal(res.summary.volumeMm3, 0);
  assert.deepEqual(res.summary.bounds, { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 });
  assert.equal(res.summary.hash, "98a6dd511e0c");
});

test("geometry-kernel: repair welds, drops junk, is idempotent, and respects weld tolerance", () => {
  const dirty = dirtyBox();
  const snapshot = JSON.stringify(dirty);
  const rep = repairLooseMesh(dirty);
  assert.equal(rep.ok, true);
  assert.deepEqual(rep.issues, []);
  assert.deepEqual(rep.report, {
    inputVertices: 10,
    inputFaces: 8,
    removedInvalidVertices: 0,
    removedInvalidFaces: 0,
    removedDegenerateFaces: 1,
    removedDuplicateFaces: 1,
    removedStrayVertices: 1,
    weldedVertices: 1,
    outputVertices: 8,
    outputFaces: 6,
    remainingIssues: [],
  });
  assert.equal(rep.mesh.vertices.length, 8);
  assert.equal(rep.mesh.faces.length, 6);
  assert.equal(rep.summary.hash, "10de0109c859");
  assert.equal(rep.summary.volumeMm3, 1000000000);
  assert.equal(rep.summary.volumeM3, 1);
  assert.equal(rep.summary.closed, true);
  assert.deepEqual(rep.summary.bounds, { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 });
  assert.equal(JSON.stringify(dirty), snapshot);

  const again = repairLooseMesh(rep.mesh);
  assert.equal(again.ok, true);
  assert.equal(again.summary.hash, rep.summary.hash);
  assert.equal(again.report.weldedVertices, 0);
  assert.equal(again.report.removedDegenerateFaces, 0);
  assert.equal(again.report.removedDuplicateFaces, 0);
  assert.equal(again.report.removedStrayVertices, 0);
  assert.deepEqual(again.mesh, rep.mesh);

  const loose = dirtyBox();
  loose.vertices[8] = [0.5, 0, 0];
  const tight = repairLooseMesh(loose, { weldToleranceMm: 0.1 });
  assert.equal(tight.ok, false);
  assert.deepEqual(tight.issues, ["open-shell"]);
  assert.equal(tight.report.weldedVertices, 0);
  assert.equal(tight.report.outputVertices, 9);
  assert.equal(tight.report.outputFaces, 6);
  assert.equal(tight.summary.hash, "1dbac99a6882");
  const looseDefault = repairLooseMesh(loose);
  assert.equal(looseDefault.ok, true);
  assert.equal(looseDefault.report.weldedVertices, 1);
  assert.equal(looseDefault.summary.hash, "10de0109c859");

  const open = cleanBox();
  const openRep = repairLooseMesh({ vertices: open.vertices, faces: open.faces.slice(1) });
  assert.equal(openRep.ok, false);
  assert.deepEqual(openRep.issues, ["open-shell"]);
  assert.equal(openRep.report.removedDegenerateFaces, 0);
  assert.equal(openRep.summary.hash, "23b0e85a9640");
});

test("geometry-kernel: cross-process determinism, canonical hash, and option normalization", () => {
  const script = `import { box } from "./src/core/solids.js"; import { validateLooseMesh, repairLooseMesh, meshHash, canonicalMesh } from "./src/core/geometry-kernel.js"; const b = box({ w: 1000, d: 1000, h: 1000 }); const dirty = { vertices: [...b.vertices, [0, 0, 0], [5000, 5000, 5000]], faces: [[8, 3, 2, 1], ...b.faces.slice(1), [0, 1, 0], b.faces[1].slice()] }; const out = { clean: validateLooseMesh(b), open: validateLooseMesh({ vertices: b.vertices, faces: b.faces.slice(1) }), dirty: validateLooseMesh(dirty), repaired: repairLooseMesh(dirty), hash: meshHash(b), canonical: canonicalMesh(b) }; console.log(JSON.stringify(out));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8", timeout: 20000 });
  assert.equal(r.status, 0, r.stderr);
  const fresh = JSON.parse(r.stdout.trim());
  const b = cleanBox();
  const dirty = dirtyBox();
  assert.deepEqual(fresh.clean, validateLooseMesh(b));
  assert.deepEqual(fresh.open, validateLooseMesh({ vertices: b.vertices, faces: b.faces.slice(1) }));
  assert.deepEqual(fresh.dirty, validateLooseMesh(dirty));
  assert.deepEqual(fresh.repaired, repairLooseMesh(dirty));
  assert.equal(fresh.hash, "10de0109c859");
  assert.equal(fresh.canonical.hashLen, 12);

  assert.equal(meshHash(null), "000000000000");
  assert.equal(meshHash(b, { hashLen: 8 }), "10de0109");
  assert.equal(validateLooseMesh(b, { hashLen: 8 }).summary.hash, "10de0109");
  assert.equal(validateLooseMesh(b, { hashLen: "x", weldToleranceMm: -5 }).summary.hash, "10de0109c859");
  assert.equal(canonicalMesh({ vertices: [[0.1234567, 0, 0]], faces: [] }).vertices[0][0], 0.123457);

  const before = JSON.stringify(b);
  validateLooseMesh(b);
  repairLooseMesh(dirty);
  assert.equal(JSON.stringify(b), before);
  const summary = validateLooseMesh(b).summary;
  summary.vertices = 999;
  assert.equal(validateLooseMesh(b).summary.vertices, 8);
});
