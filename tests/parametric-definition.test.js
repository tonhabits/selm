import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createDesign } from "../src/core/design-graph.js";
import {
  PARAMETRIC_DEFAULTS,
  PARAMETRIC_HONESTY_NOTES,
  PARAMETRIC_NODE_TYPES,
  treePathKey,
  isDataTree,
  treeFromBranches,
  itemTree,
  listTree,
  normalizeDataTree,
  flattenTree,
  graftTree,
  simplifyTree,
  treeStats,
  validateDefinition,
  definitionHash,
  createSolverCache,
  solveDefinition,
  bakeDefinition,
  exampleDefinition,
} from "../src/core/parametric-definition.js";

function customDefinition() {
  return {
    version: "1.0",
    nodes: [
      { id: "a", type: "number", params: { value: 10 } },
      { id: "b", type: "number", params: { value: 4 } },
      { id: "m", type: "math", params: { op: "add" } },
      { id: "s", type: "surface", params: { points: [[0, 0, 0], [1000, 0, 0], [0, 1000, 0], [1000, 1000, 0]], rows: 2, cols: 2, name: "Quad", layer: "A-FLOOR", material: "concrete" } },
      { id: "c", type: "curve", params: { points: [[0, 0], [1000, 0], [1000, 1000]], closed: true, name: "Closed" } },
      { id: "l", type: "loose", params: { vertices: [[0, 0, 0], [100, 0, 0], [100, 100, 0], [0, 100, 0]], faces: [[0, 1, 2, 3]], name: "LooseQuad", layer: "0", material: "concrete" } },
      { id: "o", type: "output" },
    ],
    edges: [
      { from: "a.out", to: "m.a" },
      { from: "b.out", to: "m.b" },
      { from: "s.out", to: "o.elements" },
      { from: "c.out", to: "o.elements" },
      { from: "l.out", to: "o.elements" },
    ],
  };
}

test("parametric-definition: frozen defaults, 13 node types, honesty notes and validation errors", () => {
  assert.ok(Object.isFrozen(PARAMETRIC_DEFAULTS));
  assert.equal(PARAMETRIC_DEFAULTS.version, "1.0");
  assert.equal(PARAMETRIC_DEFAULTS.hashLen, 12);
  assert.equal(PARAMETRIC_DEFAULTS.maxNodes, 128);
  assert.equal(PARAMETRIC_DEFAULTS.maxEdges, 256);
  assert.equal(PARAMETRIC_DEFAULTS.maxDepth, 16);
  assert.equal(PARAMETRIC_DEFAULTS.maxItems, 10000);
  assert.equal(PARAMETRIC_DEFAULTS.stamp, "1970-01-01T00:00:00");
  assert.ok(Object.isFrozen(PARAMETRIC_NODE_TYPES));
  assert.equal(Object.keys(PARAMETRIC_NODE_TYPES).length, 13);
  assert.deepEqual(Object.keys(PARAMETRIC_NODE_TYPES).sort(), ["curve", "flatten", "graft", "grid", "loose", "math", "merge", "number", "output", "simplify", "slider", "surface", "vector"]);
  assert.ok(Object.isFrozen(PARAMETRIC_HONESTY_NOTES));
  assert.equal(PARAMETRIC_HONESTY_NOTES.length, 3);

  assert.deepEqual(validateDefinition(exampleDefinition()), { ok: true, errors: [], nodes: 6, edges: 6 });
  assert.equal(validateDefinition({ nodes: [{ id: "a", type: "nope" }], edges: [] }).error, "Unknown node type: nope (node a)");
  assert.equal(validateDefinition({ nodes: [{ id: "a", type: "flatten" }], edges: [] }).error, "Node a (flatten) missing required input: in");
  assert.equal(validateDefinition({ nodes: [{ id: "a", type: "number", params: { value: 1 } }, { id: "a", type: "number", params: { value: 2 } }], edges: [] }).error, "Duplicate node id: a");
  assert.equal(validateDefinition({ nodes: [{ id: "a", type: "number", params: { value: 1 } }], edges: [{ from: "a.out", to: "ghost.x" }] }).error, "Edge a -> ghost references unknown target node");
  assert.equal(validateDefinition({ nodes: [{ id: "a", type: "number", params: { value: 1 } }, { id: "b", type: "number", params: { value: 2 } }, { id: "f", type: "flatten" }], edges: [{ from: "a.out", to: "f.in" }, { from: "b.out", to: "f.in" }] }).error, "Node f input in accepts one edge (got 2)");
  assert.equal(validateDefinition({ nodes: [{ id: "f1", type: "flatten" }, { id: "f2", type: "flatten" }], edges: [{ from: "f1.out", to: "f2.in" }, { from: "f2.out", to: "f1.in" }] }).error, "Definition contains a cycle");
  const many = { nodes: Array.from({ length: 129 }, (_, i) => ({ id: `n${i}`, type: "number", params: { value: i } })), edges: [] };
  assert.ok(/Too many nodes/.test(validateDefinition(many).error));
  assert.equal(definitionHash(exampleDefinition()), definitionHash(exampleDefinition()));
  assert.match(definitionHash(exampleDefinition()), /^[0-9a-f]{12}$/);
});

test("parametric-definition: data tree item/list/tree, flatten/graft/simplify, locked stats hashes", () => {
  assert.equal(treePathKey([0, 2, 1]), "{0;2;1}");
  const it = itemTree(42);
  const lt = listTree([1, 2, 3]);
  const tr = treeFromBranches([{ path: [1], items: ["b", "c"] }, { path: [0, 1], items: ["a"] }, { path: [0, 0], items: ["z"] }]);
  assert.equal(isDataTree(it), true);
  assert.equal(isDataTree({ branches: [] }), false);
  assert.deepEqual(treeStats(it), { kind: "item", branches: 1, items: 1, maxDepth: 1, paths: ["{0}"], hash: "6038464d95cf" });
  assert.deepEqual(treeStats(lt), { kind: "list", branches: 1, items: 3, maxDepth: 1, paths: ["{0}"], hash: "f9381c305024" });
  assert.deepEqual(treeStats(tr), { kind: "tree", branches: 3, items: 4, maxDepth: 2, paths: ["{0;0}", "{0;1}", "{1}"], hash: "9cd482e1027c" });
  assert.deepEqual(normalizeDataTree([5, 6]).branches, [{ path: [0], items: [5, 6] }]);
  assert.deepEqual(normalizeDataTree(7).branches, [{ path: [0], items: [7] }]);
  assert.equal(normalizeDataTree([5, 6]).kind, "list");
  assert.equal(normalizeDataTree(7).kind, "item");
  assert.equal(normalizeDataTree(tr).kind, "tree");
  assert.deepEqual(flattenTree(tr), ["z", "a", "b", "c"]);
  const grafted = graftTree(lt);
  assert.deepEqual(grafted.branches, [{ path: [0, 0], items: [1] }, { path: [0, 1], items: [2] }, { path: [0, 2], items: [3] }]);
  assert.deepEqual(treeStats(grafted), { kind: "tree", branches: 3, items: 3, maxDepth: 2, paths: ["{0;0}", "{0;1}", "{0;2}"], hash: "23e5b9f148af" });
  const simplified = simplifyTree(treeFromBranches([{ path: [0], items: [] }, { path: [1], items: ["x"] }]));
  assert.deepEqual(simplified.branches, [{ path: [1], items: ["x"] }]);
  assert.deepEqual(treeStats(simplified), { kind: "item", branches: 1, items: 1, maxDepth: 1, paths: ["{1}"], hash: "0960288e7596" });
  assert.deepEqual(treeFromBranches([{ path: [0], items: [1] }, { path: [0], items: [2] }]).branches, [{ path: [0], items: [1, 2] }]);
});

test("parametric-definition: exampleDefinition solves data tree grid -> 2 curves + surface -> loose, locked numbers", () => {
  const def = exampleDefinition();
  assert.equal(JSON.stringify(def), JSON.stringify(exampleDefinition()));
  const res = solveDefinition(def);
  assert.equal(res.ok, true);
  assert.equal(res.version, "1.0");
  assert.equal(res.nodes, 6);
  assert.equal(res.edges, 6);
  assert.deepEqual(res.order, ["origin", "grid", "curves", "surface", "loose", "out"]);
  assert.deepEqual(res.counts, { nodes: 6, edges: 6, elements: 3, byType: { polyline: 2, mesh: 1 } });
  assert.deepEqual(res.elements.map((e) => [e.id, e.type, e.name]), [
    ["pd-curves-1", "polyline", "Grid Curve 1"],
    ["pd-curves-2", "polyline", "Grid Curve 2"],
    ["pd-loose-1", "mesh", "Loose Surface"],
  ]);
  assert.deepEqual(res.elements[0].params.points, [[0, 0], [2000, 0], [4000, 0]]);
  assert.deepEqual(res.elements[1].params.points, [[0, 1500], [2000, 1500], [4000, 1500]]);
  assert.deepEqual(res.elements[2].params.mesh, {
    vertices: [[0, 0, 0], [2000, 0, 0], [4000, 0, 0], [0, 1500, 0], [2000, 1500, 0], [4000, 1500, 0]],
    faces: [[0, 1, 4, 3], [1, 2, 5, 4]],
  });
  assert.deepEqual(res.bounds, { min: [0, 0, 0], max: [4000, 1500, 0], size: [4000, 1500, 0] });
  assert.deepEqual(res.loose, {
    elements: 3,
    points: 0,
    polylines: 2,
    openPolylines: 2,
    closedPolylines: 0,
    meshes: 1,
    openShells: 1,
    nonManifoldEdges: 0,
    invalid: 1,
    hash: "6a0ddcd00fdc",
  });
  assert.equal(res.hash, "4e705220418f");
  assert.equal(res.cached, false);
  assert.equal(res.nodeSummaries.grid.kind, "tree");
  assert.equal(res.nodeSummaries.grid.branches, 2);
  assert.equal(res.nodeSummaries.grid.items, 6);
  assert.deepEqual(res.nodeSummaries.grid.paths, ["{0}", "{1}"]);
  assert.equal(res.nodeSummaries.grid.hash, "ef8e1c1eddca");
  assert.equal(res.nodeSummaries.curves.kind, "tree");
  assert.equal(res.nodeSummaries.curves.branches, 2);
  assert.equal(res.nodeSummaries.curves.hash, "2108f8680759");
  assert.equal(res.nodeSummaries.surface.kind, "item");
  assert.equal(res.nodeSummaries.surface.hash, "198c302c9ace");
  assert.equal(res.nodeSummaries.loose.kind, "item");
  assert.equal(res.nodeSummaries.loose.hash, "15b6285db18e");
  assert.equal(res.nodeSummaries.out.kind, "list");
  assert.equal(res.nodeSummaries.out.items, 3);
  assert.equal(res.nodeSummaries.out.hash, "b158572db0a1");
  assert.equal(solveDefinition(exampleDefinition()).hash, res.hash);
});

test("parametric-definition: math/surface/curve/loose node behavior, tree errors and locked custom hash", () => {
  const res = solveDefinition(customDefinition());
  assert.equal(res.ok, true);
  assert.deepEqual(res.order, ["a", "b", "m", "s", "c", "l", "o"]);
  assert.deepEqual(res.counts, { nodes: 7, edges: 5, elements: 3, byType: { mesh: 2, polyline: 1 } });
  assert.deepEqual(res.bounds, { min: [0, 0, 0], max: [1000, 1000, 0], size: [1000, 1000, 0] });
  assert.deepEqual(res.loose, {
    elements: 3,
    points: 0,
    polylines: 1,
    openPolylines: 0,
    closedPolylines: 1,
    meshes: 2,
    openShells: 2,
    nonManifoldEdges: 0,
    invalid: 2,
    hash: "f7f8d7911c0f",
  });
  assert.equal(res.hash, "c2aad5db43f5");
  assert.equal(res.nodeSummaries.m.hash, "256b81205865");
  assert.equal(res.nodeSummaries.s.hash, "b5e0f3499d4a");
  assert.equal(res.nodeSummaries.c.hash, "ce07715ea9a9");
  assert.equal(res.nodeSummaries.l.hash, "745eca8af3cc");
  assert.equal(res.nodeSummaries.o.hash, "c82071201b23");
  assert.deepEqual(res.elements[0].params.mesh.faces, [[0, 1, 3, 2]]);
  assert.equal(res.elements[1].params.closed, true);
  assert.equal(res.elements[2].params.mesh.faces.length, 1);

  const dz = {
    nodes: [
      { id: "a", type: "number", params: { value: 10 } },
      { id: "b", type: "number", params: { value: 0 } },
      { id: "m", type: "math", params: { op: "div" } },
      { id: "o", type: "output" },
    ],
    edges: [{ from: "a.out", to: "m.a" }, { from: "b.out", to: "m.b" }, { from: "m.out", to: "o.elements" }],
  };
  const dzr = solveDefinition(dz);
  assert.equal(dzr.ok, false);
  assert.equal(dzr.error, "Division by zero in node m (branch {0} item 0)");
  assert.deepEqual(dzr.errors, ["Division by zero in node m (branch {0} item 0)"]);
  assert.deepEqual(solveDefinition({ nodes: [{ id: "o", type: "output" }], edges: [] }), { ok: false, error: "No elements in definition output" });
  assert.equal(solveDefinition({ nodes: [{ id: "x", type: "nope" }], edges: [] }).ok, false);
});

test("parametric-definition: bake idempotent, solver cache, and cross-process determinism", () => {
  const res = solveDefinition(exampleDefinition());
  const design = createDesign({ name: "Baked" });
  const beforeUpdatedAt = design.meta.updatedAt;
  const b1 = bakeDefinition(res, design);
  assert.equal(b1.ok, true);
  assert.equal(b1.baked, 3);
  assert.equal(b1.skipped, 0);
  assert.deepEqual(b1.ids, ["bake_0001", "bake_0002", "bake_0003"]);
  assert.equal(b1.hash, "75b17b011f79");
  assert.equal(b1.designHash, "6568779fa701");
  assert.equal(b1.loose.hash, "7235ab98cc9f");
  assert.equal(design.meta.updatedAt, beforeUpdatedAt);
  assert.equal(design.version, 2);
  assert.equal(design.elements.length, 3);
  assert.equal(design.elements[0].params.bakeKey, `${res.hash}:0`);
  assert.equal(design.elements[2].params.bakeKey, `${res.hash}:2`);

  const b2 = bakeDefinition(res, design);
  assert.equal(b2.ok, true);
  assert.equal(b2.baked, 0);
  assert.equal(b2.skipped, 3);
  assert.deepEqual(b2.ids, []);
  assert.equal(b2.hash, "e70707d14de6");
  assert.equal(b2.designHash, "6568779fa701");
  assert.equal(design.elements.length, 3);
  assert.equal(design.version, 2);
  assert.equal(bakeDefinition({ ok: false }, design).ok, false);
  assert.equal(bakeDefinition(res, null).ok, false);

  const cache = createSolverCache();
  const c1 = solveDefinition(exampleDefinition(), { cache });
  const c2 = solveDefinition(exampleDefinition(), { cache });
  assert.equal(c1.cached, false);
  assert.equal(c2.cached, true);
  assert.equal(c1.hash, c2.hash);
  assert.equal(c2.hash, res.hash);

  const script = `import { exampleDefinition, solveDefinition, bakeDefinition } from "./src/core/parametric-definition.js"; import { createDesign } from "./src/core/design-graph.js"; const r = solveDefinition(exampleDefinition()); const d = createDesign({ name: "Baked" }); const b = bakeDefinition(r, d); console.log(JSON.stringify({ hash: r.hash, counts: r.counts, bounds: r.bounds, loose: r.loose.hash, bake: b.hash, ids: b.ids, designHash: b.designHash }));`;
  const fresh = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8", timeout: 20000 });
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.deepEqual(JSON.parse(fresh.stdout.trim()), {
    hash: "4e705220418f",
    counts: { nodes: 6, edges: 6, elements: 3, byType: { polyline: 2, mesh: 1 } },
    bounds: { min: [0, 0, 0], max: [4000, 1500, 0], size: [4000, 1500, 0] },
    loose: "6a0ddcd00fdc",
    bake: "75b17b011f79",
    ids: ["bake_0001", "bake_0002", "bake_0003"],
    designHash: "6568779fa701",
  });
});
