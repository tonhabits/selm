import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { SHEET_LABELS, drawingRefsForElement, costPlanRefForElement, elementRefs } from "../src/core/element-refs.js";
import { PACKAGES, NRM1_BY_PACKAGE, NRM1_GROUPS } from "../src/core/nrm1.js";

const SHEET_IDS = Object.keys(SHEET_LABELS);

test("drawingRefsForElement returns valid sheets for every element type", () => {
  assert.equal(SHEET_IDS.length, 10);
  const cases = [
    [{ type: "wall" }, ["A-101", "A-402"]],
    [{ type: "floor" }, ["A-101", "A-402"]],
    [{ type: "column" }, ["A-101", "A-402"]],
    [{ type: "beam" }, ["A-101", "A-402"]],
    [{ type: "stair" }, ["A-101", "A-103", "A-402"]],
    [{ type: "roof" }, ["A-102", "A-402"]],
    [{ type: "window" }, ["A-101", "A-401"]],
    [{ type: "door" }, ["A-101", "A-401"]],
    [{ type: "asset", name: "sofa" }, ["A-101", "A-402"]],
    [{ type: "asset", name: "tree" }, ["A-101", "A-202"]],
    [{ type: "road" }, ["A-202"]],
    [{ type: "polyline" }, ["A-202"]],
    [{ type: "sunlight" }, ["A-202"]],
    [{ type: "label" }, ["A-001", "A-202"]],
    [{ type: "unknown" }, ["A-101"]],
  ];
  for (const [el, expected] of cases) {
    const refs = drawingRefsForElement(el);
    assert.deepEqual(refs.map((r) => r.id), expected, JSON.stringify(el));
    for (const r of refs) {
      assert.ok(SHEET_IDS.includes(r.id), `unknown sheet ${r.id}`);
      assert.equal(r.label, SHEET_LABELS[r.id]);
    }
  }
  const lvl = drawingRefsForElement({ type: "wall", params: { level: 2 } });
  assert.deepEqual(lvl.map((r) => r.id), ["A-101", "A-402"]);
});

test("costPlanRefForElement maps every package to its NRM1 group", () => {
  const samples = [
    { type: "floor", material: "concrete" },
    { type: "floor", material: "tile" },
    { type: "column", material: "wood" },
    { type: "wall", material: "brick" },
    { type: "wall", material: "plaster" },
    { type: "window" },
    { type: "roof" },
    { type: "stair" },
    { type: "asset", name: "sofa" },
    { type: "asset", name: "car stacker" },
    { type: "asset", name: "tree" },
    { type: "road" },
    { type: "label" },
    { type: "mep", layer: "M-ELEC" },
    { type: "mep", layer: "M-PLUMB" },
    { type: "mep", layer: "M-HVAC" },
    { type: "mep", layer: "M-FIRE" },
  ];
  for (const el of samples) {
    const cp = costPlanRefForElement(el);
    assert.ok(PACKAGES.some((p) => p.id === cp.packageId), `unknown package ${cp.packageId}`);
    assert.equal(cp.nrm1Code, NRM1_BY_PACKAGE[cp.packageId]);
    const group = NRM1_GROUPS.find((g) => g.code === cp.nrm1Code);
    assert.ok(group, `unknown NRM1 code ${cp.nrm1Code}`);
    assert.equal(cp.nrm1Name, group.name);
    assert.equal(cp.rowKey, `package:${cp.packageId}`);
    assert.equal(cp.nrm1RowKey, `nrm1:${cp.nrm1Code}`);
    assert.deepEqual(cp.rowKeys, [`package:${cp.packageId}`, `nrm1:${cp.nrm1Code}`]);
  }
  const refs = elementRefs({ type: "roof" });
  assert.ok(Array.isArray(refs.drawings));
  assert.equal(refs.costPlan.packageId, "roofing");
});

test("web API exposes /api/element/refs and browser module", async () => {
  const rt = new SelmRuntime({ name: "Refs Web", sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const state = await fetch(base + "/api/state").then((r) => r.json());
    const wall = state.schedule.elements.find((e) => e.type === "wall");
    const res = await fetch(`${base}/api/element/refs?id=${encodeURIComponent(wall.id)}`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.elementId, wall.id);
    assert.ok(Array.isArray(body.drawings) && body.drawings.length > 0);
    assert.ok(body.drawings.every((d) => SHEET_IDS.includes(d.id) && d.label));
    assert.equal(body.costPlan.packageId, "facade");
    assert.equal(body.costPlan.nrm1Code, "2");
    assert.equal(body.costPlan.nrm1Name, "Superstructure");
    const missing = await fetch(base + "/api/element/refs?id=does-not-exist");
    assert.equal(missing.status, 404);
    const mod = await fetch(base + "/core/element-refs.js");
    assert.equal(mod.status, 200);
    assert.match(mod.headers.get("content-type"), /javascript/);
    const modText = await mod.text();
    assert.ok(modText.includes("export function drawingRefsForElement"));
    assert.ok(modText.includes("export function costPlanRefForElement"));
    const app = await fetch(base + "/app.js").then((r) => r.text());
    assert.ok(app.includes('from "/core/element-refs.js"'));
    assert.ok(app.includes("data-open-sheet"));
    assert.ok(app.includes("Cost plan ref"));
    assert.ok(app.includes("data-open-costplan"));
  } finally {
    server.close();
  }
});
