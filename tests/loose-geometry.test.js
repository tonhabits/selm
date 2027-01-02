import test from "node:test";
import assert from "node:assert/strict";
import { box } from "../src/core/solids.js";
import { makeWall, makePolyline, makeLabel } from "../src/core/geometry.js";
import { createDesign, addElement, designSummary } from "../src/core/design-graph.js";
import { verifyDesign } from "../src/core/verify.js";
import { cleanupDesign, makeFacesFromDesign } from "../src/core/cleanup.js";
import {
  LOOSE_ELEMENT_TYPES,
  LOOSE_GEOMETRY_DEFAULTS,
  LOOSE_GEOMETRY_HONESTY_NOTES,
  looseMeshOf,
  polylineIsClosed,
  looseElementInfo,
  designLooseGeometry,
  designBounds,
  repairLooseElement,
} from "../src/core/loose-geometry.js";
import { exportSummary, modelMeshes, meshToGLB, meshToOBJ, meshToSTL, meshToIFC, validateModelExport } from "../src/core/model-export.js";

function dirtyBox() {
  const b = box({ w: 1000, d: 1000, h: 1000 });
  return {
    vertices: [...b.vertices, [0, 0, 0], [5000, 5000, 5000]],
    faces: [[8, 3, 2, 1], ...b.faces.slice(1), [0, 1, 0], b.faces[1].slice()],
  };
}

test("loose-geometry: defaults, honesty notes, element kinds and kernel validation", () => {
  assert.ok(Object.isFrozen(LOOSE_ELEMENT_TYPES));
  assert.deepEqual([...LOOSE_ELEMENT_TYPES], ["label", "polyline", "mesh"]);
  assert.ok(Object.isFrozen(LOOSE_GEOMETRY_DEFAULTS));
  assert.equal(LOOSE_GEOMETRY_DEFAULTS.hashLen, 12);
  assert.equal(LOOSE_GEOMETRY_DEFAULTS.toleranceMm, 1);
  assert.ok(Object.isFrozen(LOOSE_GEOMETRY_HONESTY_NOTES));
  assert.equal(LOOSE_GEOMETRY_HONESTY_NOTES.length, 3);

  const label = looseElementInfo({ id: "lbl", type: "label", name: "L", params: { text: "A", x: 100, y: 200, z: 30 } });
  assert.equal(label.kind, "point");
  assert.equal(label.valid, true);
  assert.deepEqual(label.points, [[100, 200, 30]]);
  assert.deepEqual(label.bounds, { min: [100, 200, 30], max: [100, 200, 30], w: 0, d: 0, h: 0 });

  const open = looseElementInfo({ id: "pl", type: "polyline", params: { points: [[0, 0], [2000, 0], [2000, 1000]], closed: false } });
  assert.equal(open.kind, "polyline");
  assert.equal(open.closed, false);
  assert.equal(open.valid, true);
  assert.equal(open.validation, null);
  assert.deepEqual(open.bounds, { min: [0, 0, 0], max: [2000, 1000, 0], w: 2000, d: 1000, h: 0 });

  const closed = looseElementInfo({ id: "pc", type: "polyline", params: { points: [[0, 0], [2000, 0], [2000, 1000], [0, 1000]], closed: true } });
  assert.equal(closed.closed, true);
  assert.equal(closed.validation.summary.faces, 1);
  assert.equal(closed.validation.summary.openShells, 1);
  assert.equal(closed.validation.summary.hash, "f5c7c99ea5a6");
  assert.equal(closed.hash, "debc6ae75bf9");

  const mesh = looseElementInfo({ id: "mb", type: "mesh", params: { vertices: box({ w: 1000, d: 1000, h: 1000 }).vertices, faces: box({ w: 1000, d: 1000, h: 1000 }).faces } });
  assert.equal(mesh.kind, "mesh");
  assert.equal(mesh.valid, true);
  assert.equal(mesh.closed, true);
  assert.equal(mesh.validation.summary.closed, true);
  assert.equal(mesh.hash, "10de0109c859");

  const dirty = looseElementInfo({ id: "md", type: "mesh", params: { vertices: dirtyBox().vertices, faces: dirtyBox().faces } });
  assert.equal(dirty.valid, false);
  assert.deepEqual(dirty.issues, ["degenerate-face", "duplicate-face", "duplicate-vertex", "stray-vertex", "open-shell"]);
  assert.deepEqual(dirty.bounds, { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 });
  assert.equal(dirty.hash, "98a6dd511e0c");

  assert.deepEqual(looseElementInfo({ id: "lb", type: "label", params: { x: NaN, y: 0 } }).issues, ["invalid-label"]);
  assert.deepEqual(looseElementInfo({ id: "pp", type: "polyline", params: { points: [[0, 0]] } }).issues, ["invalid-polyline"]);
  assert.deepEqual(looseElementInfo({ id: "mm", type: "mesh", params: {} }).issues, ["invalid-mesh"]);
  assert.equal(polylineIsClosed({ type: "polyline", params: { points: [[0, 0], [1000, 0], [1000, 1000], [0, 0]], closed: false } }), true);
  assert.equal(looseMeshOf({ type: "mesh", params: { vertices: [], faces: [] } }).faces.length, 0);
  assert.equal(looseMeshOf({ type: "wall" }), null);
});

test("loose-geometry: design bounds and summary include labels, polylines and loose meshes", () => {
  const d = createDesign({ name: "Loose" });
  addElement(d, { ...makeWall({ start: [0, 0], end: [1000, 0], thickness: 150, height: 2800 }), id: "wall_1" });
  addElement(d, { ...makeLabel({ text: "X", x: 50000, y: 50000, z: 0 }), id: "label_1" });
  addElement(d, { ...makePolyline({ points: [[0, 0], [2000, 0]], closed: false, name: "Open" }), id: "poly_1" });
  const summary = designSummary(d);
  assert.equal(summary.elements, 3);
  assert.equal(summary.solids, 1);
  assert.equal(summary.triangles, 12);
  assert.deepEqual(summary.bounds, { min: [0, -75, 0], max: [50000, 50000, 2800], w: 50000, d: 50075, h: 2800 });
  assert.deepEqual(summary.loose, {
    elements: 2,
    points: 1,
    polylines: 1,
    openPolylines: 1,
    closedPolylines: 0,
    meshes: 0,
    closedMeshes: 0,
    openShells: 0,
    nonManifoldEdges: 0,
    invalid: 0,
    hash: "27b0ad89ee25",
  });
  const report = verifyDesign(d);
  assert.equal(report.ok, true);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
  assert.deepEqual(report.metrics.bounds, summary.bounds);
  assert.deepEqual(report.metrics.loose, summary.loose);
  const loose = designLooseGeometry(d);
  assert.equal(loose.summary.elements, 2);
  assert.deepEqual(loose.summary.bounds, { min: [0, 0, 0], max: [50000, 50000, 0], w: 50000, d: 50000, h: 0 });
  assert.deepEqual(designBounds(d), { min: [0, -75, 0], max: [50000, 50000, 2800], w: 50000, d: 50075, h: 2800 });
});

test("loose-geometry: verify reports open mesh as warning, structural mesh as error, invalid label/polyline as error", () => {
  const b = box({ w: 1000, d: 1000, h: 1000 });
  const openDesign = createDesign({ name: "OpenMesh" });
  addElement(openDesign, { id: "mesh_open", type: "mesh", name: "OpenBox", layer: "0", material: "concrete", params: { vertices: b.vertices, faces: b.faces.slice(1) }, solids: [] });
  const openReport = verifyDesign(openDesign);
  assert.equal(openReport.ok, true);
  assert.deepEqual(openReport.errors, []);
  assert.deepEqual(openReport.warnings, ['Loose mesh "OpenBox" has issues: open-shell']);
  assert.equal(openReport.metrics.loose.meshes, 1);
  assert.equal(openReport.metrics.loose.closedMeshes, 0);
  assert.equal(openReport.metrics.loose.openShells, 1);
  assert.equal(openReport.metrics.loose.invalid, 1);
  assert.equal(openReport.metrics.loose.hash, "daf9affcf2c5");

  const badDesign = createDesign({ name: "BadLoose" });
  addElement(badDesign, { id: "mesh_bad", type: "mesh", name: "Bad", layer: "0", material: "concrete", params: { vertices: [[0, 0, 0], [1, "x", 0], [2, 0, 0]], faces: [[0, 1, 99], [0, 1]] }, solids: [] });
  addElement(badDesign, { id: "label_bad", type: "label", name: "BadLabel", layer: "A-ANNO", material: null, params: { text: "B", x: NaN, y: 0 }, solids: [] });
  addElement(badDesign, { id: "poly_bad", type: "polyline", name: "BadPoly", layer: "0", material: null, params: { points: [[0, 0]], closed: false }, solids: [] });
  const badReport = verifyDesign(badDesign);
  assert.equal(badReport.ok, false);
  assert.ok(badReport.errors.some((e) => e.includes('Loose mesh "Bad" has structural issues')));
  assert.ok(badReport.errors.some((e) => e === 'Label "BadLabel" has invalid geometry'));
  assert.ok(badReport.errors.some((e) => e === 'Polyline "BadPoly" has invalid geometry'));
  assert.equal(badReport.metrics.loose.invalid, 3);
});

test("loose-geometry: cleanup repairs dirty mesh via kernel, heals polyline, drops invalid loose elements, idempotent", () => {
  const d = createDesign({ name: "Dirty" });
  addElement(d, { id: "mesh_dirty", type: "mesh", name: "Dirty", layer: "0", material: "concrete", params: { mesh: dirtyBox() }, solids: [] });
  addElement(d, { id: "poly_heal", type: "polyline", name: "Heal", layer: "0", material: null, params: { points: [[0, 0], [0, 0], [1000, 0], [1000, 1000], [0, 0]], closed: false }, solids: [] });
  addElement(d, { id: "label_bad", type: "label", name: "Bad", layer: "A-ANNO", material: null, params: { text: "B", x: NaN, y: 0 }, solids: [] });
  addElement(d, { id: "poly_bad", type: "polyline", name: "Bad", layer: "0", material: null, params: { points: [[0, 0]], closed: false }, solids: [] });
  const res = cleanupDesign(d);
  assert.equal(res.report.removedInvalid, 2);
  assert.equal(res.report.looseRepaired, 1);
  assert.equal(res.report.looseHealed, 2);
  assert.deepEqual(res.report.looseIssues, []);
  assert.deepEqual(d.elements.map((e) => e.id), ["mesh_dirty", "poly_heal"]);
  const meshEl = d.elements.find((e) => e.id === "mesh_dirty");
  assert.equal(meshEl.params.mesh.vertices.length, 8);
  assert.equal(meshEl.params.mesh.faces.length, 6);
  assert.equal(looseElementInfo(meshEl).hash, "10de0109c859");
  const polyEl = d.elements.find((e) => e.id === "poly_heal");
  assert.equal(polyEl.params.closed, true);
  assert.deepEqual(polyEl.params.points, [[0, 0, 0], [1000, 0, 0], [1000, 1000, 0]]);

  const again = cleanupDesign(d);
  assert.equal(again.report.removedInvalid, 0);
  assert.equal(again.report.looseRepaired, 0);
  assert.equal(again.report.looseHealed, 0);
  assert.deepEqual(again.report.looseIssues, []);

  const open = createDesign({ name: "OpenKeep" });
  const b = box({ w: 1000, d: 1000, h: 1000 });
  addElement(open, { id: "mesh_open", type: "mesh", name: "OpenBox", layer: "0", material: "concrete", params: { vertices: b.vertices, faces: b.faces.slice(1) }, solids: [] });
  const openRes = cleanupDesign(open);
  assert.equal(openRes.report.removedInvalid, 0);
  assert.equal(openRes.report.looseRepaired, 0);
  assert.deepEqual(openRes.report.looseIssues, [{ id: "mesh_open", issues: ["open-shell"] }]);
  assert.equal(open.elements.length, 1);
  assert.equal(open.elements[0].params.faces.length, 5);

  const missing = createDesign({ name: "Missing" });
  addElement(missing, { id: "mesh_none", type: "mesh", name: "None", layer: "0", material: "concrete", params: {}, solids: [] });
  const missRes = cleanupDesign(missing);
  assert.equal(missRes.report.removedInvalid, 1);
  assert.equal(missing.elements.length, 0);
  assert.equal(repairLooseElement({ type: "polyline", params: { points: [[0, 0], [1000, 0]] } }).removed, false);
});

test("loose-geometry: makeFacesFromDesign honest open/closed and model export includes loose mesh + bounds deterministically", () => {
  const faces = createDesign({ name: "Faces" });
  addElement(faces, { ...makePolyline({ points: [[0, 0], [2000, 0], [2000, 1000], [0, 1000]], closed: true, name: "Closed" }), id: "poly_closed", layer: "A-FLOOR" });
  addElement(faces, { ...makePolyline({ points: [[0, 0], [2000, 0]], closed: false, name: "Open" }), id: "poly_open2" });
  const fr = makeFacesFromDesign(faces);
  assert.equal(fr.created, 1);
  assert.equal(fr.open, 1);
  assert.equal(fr.closed, 1);
  assert.equal(fr.skippedOpen, 1);
  assert.equal(fr.skippedInvalid, 0);
  assert.deepEqual(fr.issues, []);
  assert.deepEqual(fr.createdIds, ["floor_0001"]);
  assert.deepEqual(fr.report, { created: 1, open: 1, closed: 1, skippedOpen: 1, skippedInvalid: 0, issues: [] });
  assert.deepEqual(designSummary(faces).bounds, { min: [0, 0, -100], max: [2000, 1000, 0], w: 2000, d: 1000, h: 100 });

  const build = () => {
    const m = createDesign({ name: "MeshExport" });
    const b = box({ w: 1000, d: 1000, h: 1000 });
    addElement(m, { id: "mesh_box", type: "mesh", name: "LooseBox", layer: "0", material: "concrete", params: { vertices: b.vertices, faces: b.faces }, solids: [] });
    addElement(m, { ...makeLabel({ text: "T", x: 5000, y: 5000, z: 0 }), id: "label_t" });
    addElement(m, { ...makePolyline({ points: [[0, 0], [3000, 0]], closed: false, name: "Open" }), id: "poly_open" });
    return m;
  };
  const m = build();
  const es = exportSummary(m);
  assert.deepEqual(es, {
    elements: 3,
    meshes: 1,
    vertices: 8,
    faces: 6,
    triangles: 12,
    bounds: { min: [0, 0, 0], max: [5000, 5000, 1000], w: 5000, d: 5000, h: 1000 },
    loose: {
      elements: 3,
      points: 1,
      polylines: 1,
      openPolylines: 1,
      closedPolylines: 0,
      meshes: 1,
      closedMeshes: 1,
      openShells: 0,
      nonManifoldEdges: 0,
      invalid: 0,
      hash: "c8e6b6110174",
    },
    layers: ["0"],
    materials: ["concrete"],
    trisByMaterial: { concrete: 12 },
    trisByLayer: { "0": 12 },
    formats: ["glb", "obj", "stl", "ifc", "step", "3mf", "pdf"],
    hash: "0ac8bf44f91e",
  });
  const meshes = modelMeshes(m);
  const glb = meshToGLB(meshes);
  const obj = meshToOBJ(meshes);
  const stl = meshToSTL(meshes);
  const ifc = meshToIFC(meshes);
  assert.equal(glb.bytes.length, 1140);
  assert.equal(glb.bufferBytes, 240);
  assert.equal(glb.primitives, 1);
  assert.equal(glb.hash, "5d61db383005");
  assert.equal(obj.vertices, 8);
  assert.equal(obj.faces, 6);
  assert.equal(obj.hash, "95cd7ede5fdf");
  assert.equal(stl.triangles, 12);
  assert.equal(stl.hash, "c931d542815a");
  assert.deepEqual(ifc.counts, { proxies: 3, breps: 1, faces: 6, points: 16, loops: 6, psets: 0 });
  assert.equal(ifc.hash, "6d2c5af09554");
  const val = validateModelExport(m);
  assert.equal(val.ok, true);
  assert.equal(val.checks.length, 5);
  assert.equal(val.hash, "6a35207846bf");
  const again = build();
  assert.deepEqual(exportSummary(again), es);
  assert.equal(meshToGLB(modelMeshes(again)).hash, glb.hash);
  assert.equal(meshToOBJ(modelMeshes(again)).hash, obj.hash);
  assert.equal(meshToSTL(modelMeshes(again)).hash, stl.hash);
  assert.equal(meshToIFC(modelMeshes(again)).hash, ifc.hash);
});
