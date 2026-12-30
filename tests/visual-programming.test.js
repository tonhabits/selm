import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  NODEGRAPH_DEFAULTS, NODEGRAPH_TYPES, NODEGRAPH_HONESTY_NOTES,
  validateNodeGraph, evalNodeGraph, exampleNodeGraph,
} from "../src/core/nodegraph.js";

function node(id, type, params, inputs) {
  return inputs ? { id, type, params, inputs } : { id, type, params };
}

function wallGraph({ thicknessNode, heightNode } = {}) {
  const nodes = [
    node("v0", "vector", { x: 0, y: 0, z: 0 }),
    node("v1", "vector", { x: 1000, y: 0, z: 0 }),
    node("t", "number", { value: 150 }),
    node("h", "number", { value: 2800 }),
    node("wall", "wall"),
    node("out", "output"),
  ];
  const edges = [
    { from: "v0.out", to: "wall.start" },
    { from: "v1.out", to: "wall.end" },
    { from: (thicknessNode || "t") + ".out", to: "wall.thickness" },
    { from: (heightNode || "h") + ".out", to: "wall.height" },
    { from: "wall.out", to: "out.elements" },
  ];
  return { version: NODEGRAPH_DEFAULTS.VERSION, nodes, edges };
}

test("NODEGRAPH_DEFAULTS, 10 node types and validateNodeGraph reject invalid graphs", () => {
  assert.deepEqual(NODEGRAPH_DEFAULTS, { VERSION: "1.0", MAX_NODES: 64, MAX_EDGES: 128, MAX_DEPTH: 16 });
  assert.equal(Object.keys(NODEGRAPH_TYPES).length, 10);
  assert.deepEqual(Object.keys(NODEGRAPH_TYPES).sort(), ["floor", "grid", "material", "math", "merge", "number", "output", "slider", "vector", "wall"]);
  assert.ok(NODEGRAPH_HONESTY_NOTES.length >= 3);
  const valid = validateNodeGraph(exampleNodeGraph());
  assert.equal(valid.ok, true);
  assert.deepEqual(valid.errors, []);

  const unknown = validateNodeGraph({ nodes: [node("a", "bogus", {})], edges: [] });
  assert.equal(unknown.ok, false);
  assert.ok(/Unknown node type/.test(unknown.error));

  const dangling = validateNodeGraph({ nodes: [node("a", "number", { value: 1 })], edges: [{ from: "a.out", to: "ghost.x" }] });
  assert.equal(dangling.ok, false);
  assert.ok(/unknown target node/.test(dangling.error));

  const dup = validateNodeGraph({ nodes: [node("a", "number", { value: 1 }), node("a", "number", { value: 2 })], edges: [] });
  assert.equal(dup.ok, false);
  assert.ok(/Duplicate node id/.test(dup.error));

  const cycle = validateNodeGraph({
    nodes: [node("a", "vector", { x: 0, y: 0, z: 0 }), node("b", "vector", { x: 0, y: 0, z: 0 })],
    edges: [{ from: "a.out", to: "b.x" }, { from: "b.out", to: "a.x" }],
  });
  assert.equal(cycle.ok, false);
  assert.ok(/cycle/i.test(cycle.error));

  const missing = validateNodeGraph({ nodes: [node("wall", "wall")], edges: [] });
  assert.equal(missing.ok, false);
  assert.ok(/missing required input/.test(missing.error));

  const many = { nodes: Array.from({ length: 65 }, (_, i) => node(`n${i}`, "number", { value: i })), edges: [] };
  const tooMany = validateNodeGraph(many);
  assert.equal(tooMany.ok, false);
  assert.ok(/Too many nodes/.test(tooMany.error));
});

test("exampleNodeGraph is deterministic: 14 nodes, 29 edges, 5 elements and locked bounds", () => {
  const g1 = exampleNodeGraph();
  const g2 = exampleNodeGraph();
  assert.equal(JSON.stringify(g1), JSON.stringify(g2));
  assert.equal(g1.nodes.length, 14);
  assert.equal(g1.edges.length, 29);
  const res = evalNodeGraph(g1);
  assert.equal(res.ok, true);
  assert.equal(res.version, "1.0");
  assert.equal(res.nodes, 14);
  assert.equal(res.edges, 29);
  assert.deepEqual(res.order, ["w", "d", "h", "t", "o", "vw", "vd", "vd2", "wall1", "wall2", "wall3", "wall4", "floor", "out"]);
  assert.equal(res.elements.length, 5);
  assert.deepEqual(res.counts, { nodes: 14, edges: 29, walls: 4, floors: 1, elements: 5 });
  assert.deepEqual(res.elements.map((e) => e.type), ["wall", "wall", "wall", "wall", "floor"]);
  assert.deepEqual(res.elements.map((e) => e.name), ["Node Wall 1", "Node Wall 2", "Node Wall 3", "Node Wall 4", "Node Floor"]);
  assert.deepEqual(res.elements.map((e) => e.material), ["brick", "brick", "brick", "brick", "concrete"]);
  assert.deepEqual(res.bounds.min, [-75, -75, -150]);
  assert.deepEqual(res.bounds.max, [10075, 8075, 2800]);
  assert.deepEqual(res.bounds.size, [10150, 8150, 2950]);
  assert.match(res.hash, /^[0-9a-f]{12}$/);
  assert.equal(res.hash, "a0e05b5fa702");
  assert.equal(evalNodeGraph(g1).hash, res.hash);
});

test("math, slider clamp/step, grid, material, merge and empty output behave deterministically", () => {
  const ops = [
    ["add", 100, 50, 150],
    ["sub", 200, 50, 150],
    ["mul", 30, 5, 150],
    ["div", 450, 3, 150],
  ];
  for (const [op, a, b, expected] of ops) {
    const g = wallGraph({ thicknessNode: "m" });
    g.nodes.push(node("a", "number", { value: a }), node("b", "number", { value: b }), node("m", "math", { op }));
    g.edges.push({ from: "a.out", to: "m.a" }, { from: "b.out", to: "m.b" });
    const res = evalNodeGraph(g);
    assert.equal(res.ok, true, op);
    assert.equal(res.elements[0].params.thickness, expected, op);
  }
  const divZero = wallGraph({ thicknessNode: "m" });
  divZero.nodes.push(node("a", "number", { value: 10 }), node("b", "number", { value: 0 }), node("m", "math", { op: "div" }));
  divZero.edges.push({ from: "a.out", to: "m.a" }, { from: "b.out", to: "m.b" });
  const dz = evalNodeGraph(divZero);
  assert.equal(dz.ok, false);
  assert.ok(/Division by zero/.test(dz.error));

  const sliderGraph = wallGraph({ thicknessNode: "s" });
  sliderGraph.nodes.push(node("s", "slider", { min: 100, max: 500, step: 50, value: 999 }));
  const sg = evalNodeGraph(sliderGraph);
  assert.equal(sg.ok, true);
  assert.equal(sg.elements[0].params.thickness, 500);
  const snapped = wallGraph({ thicknessNode: "s" });
  snapped.nodes.push(node("s", "slider", { min: 100, max: 500, step: 50, value: 234 }));
  assert.equal(evalNodeGraph(snapped).elements[0].params.thickness, 250);

  const gridGraph = {
    nodes: [
      node("o", "vector", { x: 0, y: 0, z: 0 }),
      node("g", "grid", { rows: 2, cols: 3, spacingX: 100, spacingY: 200 }),
      node("out", "output"),
    ],
    edges: [{ from: "o.out", to: "g.origin" }, { from: "g.out", to: "out.elements" }],
  };
  const gr = evalNodeGraph(gridGraph);
  assert.equal(gr.ok, true);
  assert.equal(gr.elements.length, 6);
  assert.deepEqual(gr.elements.map((p) => [p.x, p.y, p.z]), [[0, 0, 0], [100, 0, 0], [200, 0, 0], [0, 200, 0], [100, 200, 0], [200, 200, 0]]);

  const matGraph = wallGraph();
  matGraph.nodes.push(node("mat", "material", { name: "wood" }), node("out2", "output"));
  matGraph.edges = matGraph.edges.filter((e) => !(e.to === "out.elements"));
  matGraph.edges.push(
    { from: "wall.out", to: "out.elements" },
    { from: "wall.out", to: "mat.element" },
    { from: "mat.out", to: "out2.elements" },
  );
  const mr = evalNodeGraph(matGraph);
  assert.equal(mr.ok, true);
  assert.equal(mr.elements.length, 2);
  assert.equal(mr.elements[0].material, "brick");
  assert.equal(mr.elements[1].material, "wood");

  const mergeGraph = wallGraph();
  mergeGraph.nodes.push(node("wall2", "wall"), node("mrg", "merge"), node("out2", "output"));
  mergeGraph.edges = mergeGraph.edges.filter((e) => e.to !== "out.elements");
  mergeGraph.edges.push(
    { from: "v0.out", to: "wall2.start" },
    { from: "v1.out", to: "wall2.end" },
    { from: "t.out", to: "wall2.thickness" },
    { from: "h.out", to: "wall2.height" },
    { from: "wall.out", to: "mrg.a" },
    { from: "wall2.out", to: "mrg.b" },
    { from: "mrg.out", to: "out2.elements" },
  );
  const mg = evalNodeGraph(mergeGraph);
  assert.equal(mg.ok, true);
  assert.equal(mg.elements.length, 2);
  assert.deepEqual(mg.elements.map((e) => e.name), ["Node Wall 1", "Node Wall 2"]);

  const empty = evalNodeGraph({ nodes: [node("out", "output")], edges: [] });
  assert.deepEqual(empty, { ok: false, error: "No elements in graph output" });
});

test("evalNodeGraph uses makeWall/makeFloor elements with solids and is time-independent", () => {
  const res = evalNodeGraph(exampleNodeGraph());
  for (const el of res.elements) {
    assert.ok(el.id.startsWith("ng-"));
    assert.ok(["wall", "floor"].includes(el.type));
    assert.equal(typeof el.name, "string");
    assert.equal(typeof el.material, "string");
    assert.ok(Array.isArray(el.solids) && el.solids.length > 0);
    assert.ok(el.solids[0].vertices.length >= 8);
  }
  const walls = res.elements.filter((e) => e.type === "wall");
  assert.equal(walls[0].params.thickness, 150);
  assert.equal(walls[0].params.height, 2800);
  assert.equal(walls[0].params.length, 10000);
  const floor = res.elements.find((e) => e.type === "floor");
  assert.equal(floor.params.thickness, 150);
  const again = evalNodeGraph(exampleNodeGraph());
  assert.equal(again.hash, res.hash);
  assert.equal(JSON.stringify(again.bounds), JSON.stringify(res.bounds));
});

test("node-graph API, tools, 400 errors and UI markup", async () => {
  const rt = new SelmRuntime({ name: "Node Graph Web", dataDir: await mkdtemp(join(tmpdir(), "selm-ng-")), sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const exRes = await fetch(`${base}/api/nodegraph/example`);
    assert.equal(exRes.status, 200);
    const ex = await exRes.json();
    assert.equal(ex.ok, true);
    assert.equal(ex.graph.nodes.length, 14);
    assert.equal(ex.graph.edges.length, 29);
    assert.equal(ex.evaluation.counts.walls, 4);
    assert.equal(ex.evaluation.counts.floors, 1);
    assert.equal(ex.evaluation.counts.elements, 5);
    assert.equal(ex.evaluation.hash, "a0e05b5fa702");

    const postRes = await fetch(`${base}/api/nodegraph/eval`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
    assert.equal(postRes.status, 200);
    const post = await postRes.json();
    assert.equal(post.ok, true);
    assert.equal(post.hash, ex.evaluation.hash);
    assert.equal(post.elements.length, 5);

    const badRes = await fetch(`${base}/api/nodegraph/eval`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ graph: { nodes: [{ id: "x", type: "nope" }], edges: [] } }) });
    assert.equal(badRes.status, 400);
    const bad = await badRes.json();
    assert.equal(bad.ok, false);
    assert.ok(/Unknown node type/.test(bad.error));

    const tExample = await rt.runTool("selm.nodegraph.example", {});
    assert.equal(tExample.ok, true);
    assert.equal(tExample.graph.nodes.length, 14);
    assert.equal(tExample.evaluation.counts.elements, 5);
    const tEval = await rt.runTool("selm.nodegraph.eval", {});
    assert.equal(tEval.ok, true);
    assert.equal(tEval.hash, "a0e05b5fa702");
    const tBad = await rt.runTool("selm.nodegraph.eval", { graph: { nodes: [{ id: "x", type: "nope" }], edges: [] } });
    assert.equal(tBad.ok, false);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-nodegraph"));
    assert.ok(pageHtml.includes("btn-nodegraph-eval"));
    assert.ok(pageHtml.includes("link-nodegraph-example"));
    assert.ok(pageHtml.includes("nodegraph-summary"));
    assert.ok(pageHtml.includes("/api/nodegraph/example"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadNodegraphCard"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
