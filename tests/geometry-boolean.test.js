import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { box, prism } from "../src/core/solids.js";
import { validateLooseMesh, repairLooseMesh } from "../src/core/geometry-kernel.js";
import { createDesign, addElement, designSummary } from "../src/core/design-graph.js";
import { verifyDesign } from "../src/core/verify.js";
import {
  GEOMETRY_BOOLEAN_DEFAULTS,
  GEOMETRY_BOOLEAN_HONESTY_NOTES,
  BOOLEAN_OPERATIONS,
  meshBoolean,
  offsetPolygon,
  offsetMesh,
} from "../src/core/geometry-boolean.js";

const A = () => box({ x: 0, y: 0, z: 0, w: 1000, d: 1000, h: 1000 });
const B = () => box({ x: 500, y: 0, z: 0, w: 1000, d: 1000, h: 1000 });
const B2 = () => box({ x: 2000, y: 0, z: 0, w: 1000, d: 1000, h: 1000 });
const C = () => box({ x: 400, y: 400, z: 400, w: 200, d: 200, h: 200 });
const SQUARE = () => [[0, 0], [1000, 0], [1000, 1000], [0, 1000]];

test("geometry-boolean: frozen defaults, honesty notes, operations and structured errors", () => {
  assert.ok(Object.isFrozen(GEOMETRY_BOOLEAN_DEFAULTS));
  assert.equal(GEOMETRY_BOOLEAN_DEFAULTS.hashLen, 12);
  assert.equal(GEOMETRY_BOOLEAN_DEFAULTS.toleranceMm, 1e-6);
  assert.equal(GEOMETRY_BOOLEAN_DEFAULTS.minAreaMm2, 1e-6);
  assert.equal(GEOMETRY_BOOLEAN_DEFAULTS.maxCells, 100000);
  assert.equal(GEOMETRY_BOOLEAN_DEFAULTS.stamp, "1970-01-01T00:00:00");
  assert.ok(Object.isFrozen(GEOMETRY_BOOLEAN_HONESTY_NOTES));
  assert.equal(GEOMETRY_BOOLEAN_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(BOOLEAN_OPERATIONS));
  assert.deepEqual([...BOOLEAN_OPERATIONS], ["union", "difference", "intersection"]);

  const a = A();
  const badOp = meshBoolean(a, B(), "xor");
  assert.equal(badOp.ok, false);
  assert.equal(badOp.code, "invalid-operation");
  assert.match(badOp.error, /Unknown boolean operation: xor/);
  const nullA = meshBoolean(null, B(), "union");
  assert.equal(nullA.ok, false);
  assert.equal(nullA.code, "invalid-input");
  assert.deepEqual(nullA.issues, ["invalid-mesh"]);
  assert.equal(nullA.input, "a");
  const open = meshBoolean({ vertices: a.vertices, faces: a.faces.slice(1) }, B(), "union");
  assert.equal(open.ok, false);
  assert.equal(open.code, "not-closed");
  assert.deepEqual(open.issues, ["open-shell"]);
  const nonManifold = meshBoolean({
    vertices: [[0, 0, 0], [1000, 0, 0], [0, 1000, 0], [0, 0, 1000], [0, -1000, 0]],
    faces: [[0, 1, 2], [0, 1, 3], [0, 1, 4]],
  }, B(), "union");
  assert.equal(nonManifold.ok, false);
  assert.equal(nonManifold.code, "not-closed");
  assert.ok(nonManifold.issues.includes("non-manifold-edge"));
  const tri = prism([[0, 0], [1000, 0], [0, 1000]], 0, 1000);
  const unsupported = meshBoolean(tri, B(), "union");
  assert.equal(unsupported.ok, false);
  assert.equal(unsupported.code, "unsupported-shape");
  assert.equal(unsupported.input, "a");
  const unsupportedB = meshBoolean(a, tri, "union");
  assert.equal(unsupportedB.ok, false);
  assert.equal(unsupportedB.code, "unsupported-shape");
  assert.equal(unsupportedB.input, "b");
  assert.equal(meshBoolean(a, B(), "union", { maxCells: 1 }).code, "too-many-cells");

  assert.equal(offsetPolygon(SQUARE(), NaN).code, "invalid-delta");
  assert.equal(offsetPolygon([[0, 0], [1, 0]], 10).code, "invalid-polygon");
  assert.equal(offsetPolygon([[0, 0], [1000, 0], [1000, 1000], [500, 500], [0, 1000]], 10).code, "unsupported-polygon");
  assert.equal(offsetPolygon(SQUARE(), -500).code, "offset-collapsed");
  assert.equal(offsetMesh(a, NaN).code, "invalid-delta");
  assert.equal(offsetMesh({ vertices: a.vertices, faces: a.faces.slice(1) }, 10).code, "not-closed");
  assert.equal(offsetMesh(tri, 10).code, "unsupported-shape");
  assert.equal(offsetMesh(a, -500).code, "offset-collapsed");
});

test("geometry-boolean: overlapping boxes union/difference/intersection locked volumes, topology and hashes", () => {
  const u = meshBoolean(A(), B(), "union");
  assert.equal(u.ok, true);
  assert.equal(u.op, "union");
  assert.equal(u.empty, false);
  assert.equal(u.cells, 3);
  assert.equal(u.healed, false);
  assert.equal(u.hash, "ab867c257595");
  assert.equal(u.summary.vertices, 16);
  assert.equal(u.summary.faces, 14);
  assert.equal(u.summary.shells, 1);
  assert.equal(u.summary.closed, true);
  assert.equal(u.summary.manifold, true);
  assert.equal(u.summary.volumeMm3, 1500000000);
  assert.equal(u.summary.volumeM3, 1.5);
  assert.deepEqual(u.summary.bounds, { min: [0, 0, 0], max: [1500, 1000, 1000], w: 1500, d: 1000, h: 1000 });
  assert.equal(u.summary.hash, "0a61f0f17e47");
  assert.deepEqual(u.inputs.a, { hash: "10de0109c859", volumeMm3: 1000000000, bounds: { min: [0, 0, 0], max: [1000, 1000, 1000] } });
  assert.deepEqual(u.inputs.b, { hash: "f588b06dea63", volumeMm3: 1000000000, bounds: { min: [500, 0, 0], max: [1500, 1000, 1000] } });

  const d = meshBoolean(A(), B(), "difference");
  assert.equal(d.ok, true);
  assert.equal(d.cells, 1);
  assert.equal(d.hash, "cac67c225504");
  assert.equal(d.summary.vertices, 8);
  assert.equal(d.summary.faces, 6);
  assert.equal(d.summary.shells, 1);
  assert.equal(d.summary.closed, true);
  assert.equal(d.summary.volumeMm3, 500000000);
  assert.equal(d.summary.volumeM3, 0.5);
  assert.deepEqual(d.summary.bounds, { min: [0, 0, 0], max: [500, 1000, 1000], w: 500, d: 1000, h: 1000 });
  assert.equal(d.summary.hash, "e1fa2e294a34");

  const i = meshBoolean(A(), B(), "intersection");
  assert.equal(i.ok, true);
  assert.equal(i.cells, 1);
  assert.equal(i.hash, "20ce23b81454");
  assert.equal(i.summary.vertices, 8);
  assert.equal(i.summary.faces, 6);
  assert.equal(i.summary.shells, 1);
  assert.equal(i.summary.closed, true);
  assert.equal(i.summary.volumeMm3, 500000000);
  assert.deepEqual(i.summary.bounds, { min: [500, 0, 0], max: [1000, 1000, 1000], w: 500, d: 1000, h: 1000 });
  assert.equal(i.summary.hash, "80eda6756fa2");

  assert.equal(meshBoolean(B(), A(), "union").hash, u.hash);
  assert.equal(meshBoolean(B(), A(), "intersection").hash, i.hash);
  const reverseDiff = meshBoolean(B(), A(), "difference");
  assert.equal(reverseDiff.ok, true);
  assert.equal(reverseDiff.summary.volumeMm3, 500000000);
  assert.deepEqual(reverseDiff.summary.bounds, { min: [1000, 0, 0], max: [1500, 1000, 1000], w: 500, d: 1000, h: 1000 });
  assert.equal(u.summary.volumeMm3 + i.summary.volumeMm3, 2000000000);
});

test("geometry-boolean: disjoint and nested boxes (shells, empty intersection, nested difference)", () => {
  const ud = meshBoolean(A(), B2(), "union");
  assert.equal(ud.ok, true);
  assert.equal(ud.cells, 2);
  assert.equal(ud.hash, "7c45a2cb8f73");
  assert.equal(ud.summary.shells, 2);
  assert.equal(ud.summary.closed, true);
  assert.equal(ud.summary.manifold, true);
  assert.equal(ud.summary.volumeMm3, 2000000000);
  assert.equal(ud.summary.volumeM3, 2);
  assert.deepEqual(ud.summary.bounds, { min: [0, 0, 0], max: [3000, 1000, 1000], w: 3000, d: 1000, h: 1000 });
  assert.equal(ud.summary.hash, "898f2ed3da68");

  const id = meshBoolean(A(), B2(), "intersection");
  assert.equal(id.ok, true);
  assert.equal(id.empty, true);
  assert.equal(id.cells, 0);
  assert.equal(id.hash, "394f606abe98");
  assert.deepEqual(id.mesh, { vertices: [], faces: [] });
  assert.equal(id.summary.vertices, 0);
  assert.equal(id.summary.faces, 0);
  assert.equal(id.summary.volumeMm3, 0);
  assert.equal(id.summary.hash, "d485a11fd819");

  const dd = meshBoolean(A(), B2(), "difference");
  assert.equal(dd.ok, true);
  assert.equal(dd.cells, 1);
  assert.equal(dd.hash, "6aad77557c90");
  assert.equal(dd.summary.closed, true);
  assert.equal(dd.summary.volumeMm3, 1000000000);
  assert.deepEqual(dd.summary.bounds, { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 });
  assert.equal(dd.summary.hash, "1817118193ba");

  const nd = meshBoolean(A(), C(), "difference");
  assert.equal(nd.ok, true);
  assert.equal(nd.cells, 26);
  assert.equal(nd.hash, "9d3328459d28");
  assert.equal(nd.summary.shells, 2);
  assert.equal(nd.summary.closed, true);
  assert.equal(nd.summary.manifold, true);
  assert.equal(nd.summary.volumeMm3, 992000000);
  assert.equal(nd.summary.volumeM3, 0.992);
  assert.equal(nd.summary.hash, "565c232540a4");

  const ni = meshBoolean(A(), C(), "intersection");
  assert.equal(ni.ok, true);
  assert.equal(ni.hash, "3aedd8d5daeb");
  assert.equal(ni.summary.volumeMm3, 8000000);
  assert.equal(ni.summary.volumeM3, 0.008);
  assert.deepEqual(ni.summary.bounds, { min: [400, 400, 400], max: [600, 600, 600], w: 200, d: 200, h: 200 });
  assert.equal(ni.summary.hash, "f6897dcba300");

  const nu = meshBoolean(A(), C(), "union");
  assert.equal(nu.ok, true);
  assert.equal(nu.hash, "83198a4e4226");
  assert.equal(nu.summary.shells, 1);
  assert.equal(nu.summary.volumeMm3, 1000000000);
  assert.equal(nu.summary.hash, "a4539a581ca5");
});

test("geometry-boolean: offset/inset polygon convex and axis-aligned box with collapsed rejection", () => {
  const sq = offsetPolygon(SQUARE(), 100);
  assert.equal(sq.ok, true);
  assert.equal(sq.op, "offset");
  assert.equal(sq.delta, 100);
  assert.deepEqual(sq.points, [[-100, -100], [1100, -100], [1100, 1100], [-100, 1100]]);
  assert.equal(sq.summary.vertices, 4);
  assert.equal(sq.summary.areaMm2, 1440000);
  assert.equal(sq.summary.perimeterMm, 4800);
  assert.deepEqual(sq.summary.bounds, { min: [-100, -100], max: [1100, 1100] });
  assert.equal(sq.hash, "5799a42121ab");
  const reversed = offsetPolygon(SQUARE().slice().reverse(), 100);
  assert.equal(reversed.ok, true);
  assert.equal(reversed.hash, sq.hash);

  const inset = offsetPolygon(SQUARE(), -100);
  assert.equal(inset.ok, true);
  assert.equal(inset.op, "inset");
  assert.deepEqual(inset.points, [[100, 100], [900, 100], [900, 900], [100, 900]]);
  assert.equal(inset.summary.areaMm2, 640000);
  assert.equal(inset.summary.perimeterMm, 3200);
  assert.equal(inset.hash, "e036b98716bf");
  const collapsed = offsetPolygon(SQUARE(), -500);
  assert.equal(collapsed.ok, false);
  assert.equal(collapsed.code, "offset-collapsed");
  assert.match(collapsed.error, /collapses polygon/);

  const rect = offsetPolygon([[0, 0], [2000, 0], [2000, 1000], [0, 1000]], -100);
  assert.equal(rect.ok, true);
  assert.deepEqual(rect.points, [[100, 100], [1900, 100], [1900, 900], [100, 900]]);
  assert.equal(rect.summary.areaMm2, 1440000);
  assert.equal(rect.summary.perimeterMm, 5200);
  assert.equal(rect.hash, "f28597c49338");

  const tri = offsetPolygon([[0, 0], [1000, 0], [0, 1000]], 100);
  assert.equal(tri.ok, true);
  assert.equal(tri.summary.areaMm2, 899705.627166);
  assert.equal(tri.summary.perimeterMm, 4579.898987);
  assert.equal(tri.hash, "f9cec4f5358e");

  const a = A();
  const out = offsetMesh(a, 100);
  assert.equal(out.ok, true);
  assert.equal(out.op, "offset");
  assert.equal(out.hash, "c2788398aba7");
  assert.equal(out.summary.vertices, 8);
  assert.equal(out.summary.faces, 6);
  assert.equal(out.summary.closed, true);
  assert.equal(out.summary.volumeMm3, 1728000000);
  assert.equal(out.summary.volumeM3, 1.728);
  assert.deepEqual(out.summary.bounds, { min: [-100, -100, -100], max: [1100, 1100, 1100], w: 1200, d: 1200, h: 1200 });
  assert.equal(out.summary.hash, "0641b0570c89");

  const inb = offsetMesh(a, -100);
  assert.equal(inb.ok, true);
  assert.equal(inb.op, "inset");
  assert.equal(inb.hash, "beb5f4ff3d8d");
  assert.equal(inb.summary.volumeMm3, 512000000);
  assert.equal(inb.summary.volumeM3, 0.512);
  assert.deepEqual(inb.summary.bounds, { min: [100, 100, 100], max: [900, 900, 900], w: 800, d: 800, h: 800 });
  assert.equal(inb.summary.hash, "d2f7e03bda4f");
  assert.equal(offsetMesh(a, -500).code, "offset-collapsed");
});

test("geometry-boolean: healing/immutability, design graph integration, and cross-process determinism", () => {
  const a = A(), b = B();
  const snapshotA = JSON.stringify(a), snapshotB = JSON.stringify(b);
  const u1 = meshBoolean(a, b, "union");
  const u2 = meshBoolean(A(), B(), "union");
  assert.equal(u1.hash, u2.hash);
  assert.equal(JSON.stringify(a), snapshotA);
  assert.equal(JSON.stringify(b), snapshotB);
  const val = validateLooseMesh(u1.mesh);
  assert.equal(val.ok, true);
  assert.equal(val.summary.closed, true);
  assert.equal(val.summary.volumeMm3, 1500000000);
  assert.equal(val.summary.hash, "0a61f0f17e47");
  const rep = repairLooseMesh(u1.mesh);
  assert.equal(rep.ok, true);
  assert.equal(rep.summary.hash, val.summary.hash);
  assert.equal(meshBoolean(A(), B(), "union", { hashLen: 8 }).hash, "ab867c25");
  assert.equal(meshBoolean(A(), B(), "union", { hashLen: "x" }).hash, "ab867c257595");

  const design = createDesign({ name: "Boolean Demo" });
  addElement(design, { id: "mesh_union", type: "mesh", name: "Union", layer: "0", material: "concrete", params: { mesh: u1.mesh }, solids: [] });
  const summary = designSummary(design);
  assert.deepEqual(summary.bounds, { min: [0, 0, 0], max: [1500, 1000, 1000], w: 1500, d: 1000, h: 1000 });
  assert.equal(summary.loose.meshes, 1);
  assert.equal(summary.loose.closedMeshes, 1);
  assert.equal(summary.loose.invalid, 0);
  const report = verifyDesign(design);
  assert.equal(report.ok, true);
  assert.deepEqual(report.warnings, []);

  const script = `import { box } from "./src/core/solids.js"; import { meshBoolean, offsetPolygon, offsetMesh } from "./src/core/geometry-boolean.js"; const A = box({ x:0,y:0,z:0,w:1000,d:1000,h:1000 }); const B = box({ x:500,y:0,z:0,w:1000,d:1000,h:1000 }); const C = box({ x:400,y:400,z:400,w:200,d:200,h:200 }); const out = { union: meshBoolean(A,B,"union").hash, intersection: meshBoolean(A,B,"intersection").hash, nested: meshBoolean(A,C,"difference").hash, poly: offsetPolygon([[0,0],[1000,0],[1000,1000],[0,1000]],100).hash, mesh: offsetMesh(A,100).hash }; console.log(JSON.stringify(out));`;
  const fresh = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8", timeout: 20000 });
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.deepEqual(JSON.parse(fresh.stdout.trim()), {
    union: "ab867c257595",
    intersection: "20ce23b81454",
    nested: "9d3328459d28",
    poly: "5799a42121ab",
    mesh: "c2788398aba7",
  });
});
