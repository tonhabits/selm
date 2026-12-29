import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  PACKAGES,
  NRM1_GROUPS,
  NRM1_BY_PACKAGE,
  packageIdForElement,
  buildNRM1CostPlan,
  nrm1ToCSV,
} from "../src/core/nrm1.js";

test("NRM1 cost plan aggregates 14 group elements with exact invariants", async () => {
  const rt = new SelmRuntime({ name: "NRM1 Unit" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const schedule = rt.ensureSchedule();
  const plan = buildNRM1CostPlan(schedule, { areaM2: 80 });
  assert.equal(plan.rows.length, 14);
  assert.deepEqual(plan.rows.map((r) => r.code), NRM1_GROUPS.map((g) => g.code));
  const base = plan.rows.slice(0, 9).reduce((s, r) => s + r.cost, 0);
  assert.equal(base, plan.baseCost);
  assert.equal(plan.baseCost, schedule.totalCost);
  const onCostRows = plan.rows.filter((r) => ["9", "10", "13"].includes(r.code));
  assert.equal(onCostRows.length, 3);
  const onCostSum = onCostRows.reduce((s, r) => s + r.cost, 0);
  assert.equal(onCostSum, plan.onCosts.amount);
  assert.ok(Math.abs(plan.onCosts.amount - plan.baseCost * 0.19) < 1e-6);
  assert.equal(plan.projectCost, plan.baseCost + plan.onCosts.amount);
  assert.equal(plan.areaM2, 80);
  assert.ok(Math.abs(plan.costPerM2 - plan.projectCost / 80) < 1e-9);
  for (const r of plan.rows) {
    if (r.onCost) assert.equal(r.packages.length, 0);
    else assert.equal(r.cost, r.packages.reduce((s, p) => s + p.cost, 0));
  }
  const zeroGroups = plan.rows.filter((r) => ["6", "7", "11", "12"].includes(r.code));
  assert.ok(zeroGroups.every((r) => r.cost === 0 && r.count === 0));
  const custom = buildNRM1CostPlan(schedule, { onCosts: { prelims: 20, overheads: 0, risk: 0 } });
  assert.ok(Math.abs(custom.onCosts.amount - custom.baseCost * 0.2) < 1e-6);
  assert.equal(custom.rows.find((r) => r.code === "9").cost, custom.onCosts.amount);
  assert.equal(custom.rows.find((r) => r.code === "10").cost, 0);
});

test("packageIdForElement and NRM1 mapping cover all 18 packages exactly once", () => {
  assert.equal(PACKAGES.length, 18);
  assert.equal(Object.keys(NRM1_BY_PACKAGE).length, 18);
  for (const p of PACKAGES) {
    assert.ok(NRM1_BY_PACKAGE[p.id], `package ${p.id} missing from NRM1 mapping`);
  }
  const grouped = NRM1_GROUPS.filter((g) => !g.onCost).flatMap((g) => g.packages);
  assert.equal(grouped.length, 18);
  assert.equal(new Set(grouped).size, 18);
  const cases = [
    [{ type: "floor", material: "concrete" }, "groundworks", "1"],
    [{ type: "floor", material: "tile" }, "finishes", "3"],
    [{ type: "column", material: "wood" }, "frame", "2"],
    [{ type: "column", material: "steel" }, "frame", "2"],
    [{ type: "column", material: "concrete" }, "concrete", "1"],
    [{ type: "beam", material: "steel" }, "frame", "2"],
    [{ type: "wall", material: "brick" }, "facade", "2"],
    [{ type: "wall", material: "glass" }, "facade", "2"],
    [{ type: "wall", material: "plaster" }, "partitions", "2"],
    [{ type: "mep", layer: "M-ELEC" }, "electrical", "5"],
    [{ type: "mep", layer: "M-PLUMB" }, "publichealth", "5"],
    [{ type: "mep", layer: "M-HVAC" }, "hvac", "5"],
    [{ type: "mep", layer: "M-FIRE" }, "fire", "5"],
    [{ type: "mep", layer: "M-OTHER" }, "electrical", "5"],
    [{ type: "asset", name: "car stacker" }, "carstacker", "5"],
    [{ type: "asset", name: "tree" }, "external", "8"],
    [{ type: "asset", name: "sofa" }, "joinery", "4"],
    [{ type: "road" }, "external", "8"],
    [{ type: "label" }, "site", "0"],
    [{ type: "polyline" }, "site", "0"],
    [{ type: "window" }, "windows", "2"],
    [{ type: "door" }, "windows", "2"],
    [{ type: "roof" }, "roofing", "2"],
    [{ type: "stair" }, "stairs", "2"],
  ];
  for (const [el, pkg, code] of cases) {
    const id = packageIdForElement(el);
    assert.equal(id, pkg, `${JSON.stringify(el)} -> ${id}`);
    assert.equal(NRM1_BY_PACKAGE[id], code, `${pkg} -> ${NRM1_BY_PACKAGE[id]}`);
  }
});

test("NRM1 plan follows rate edits and restores on undo-equivalent rate reset", async () => {
  const rt = new SelmRuntime({ name: "NRM1 Rates" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const before = buildNRM1CostPlan(rt.ensureSchedule());
  const g2Before = before.rows.find((r) => r.code === "2").cost;
  await rt.runTool("selm.cost.rates", { rates: { brick: 2_400_000 } });
  const after = buildNRM1CostPlan(rt.ensureSchedule());
  const g2After = after.rows.find((r) => r.code === "2").cost;
  assert.ok(g2After > g2Before, "brick rate x2 must raise NRM1 group 2 (Superstructure)");
  assert.ok(after.projectCost > before.projectCost);
  assert.equal(after.rows.slice(0, 9).reduce((s, r) => s + r.cost, 0), after.baseCost);
  await rt.runTool("selm.cost.rates", { rates: { brick: 1_200_000 } });
  const restored = buildNRM1CostPlan(rt.ensureSchedule());
  assert.ok(Math.abs(restored.rows.find((r) => r.code === "2").cost - g2Before) <= g2Before * 0.001);
  assert.ok(Math.abs(restored.projectCost - before.projectCost) <= before.projectCost * 0.001);
});

test("web API exposes /api/nrm1, /api/export/nrm1.csv and the browser module", async () => {
  const rt = new SelmRuntime({ name: "NRM1 Web", sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    await fetch(base + "/api/parametric", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ w: 10000, d: 8000, bedrooms: 2 }),
    }).then((r) => r.json());
    const state = await fetch(base + "/api/state").then((r) => r.json());
    const res = await fetch(base + "/api/nrm1");
    assert.equal(res.status, 200);
    const plan = await res.json();
    assert.equal(plan.ok, true);
    assert.equal(plan.rows.length, 14);
    assert.equal(plan.baseCost, state.schedule.totalCost);
    assert.ok(Math.abs(plan.projectCost - state.schedule.totalCost * 1.19) < 1e-6);
    assert.equal(plan.rows.slice(0, 9).reduce((s, r) => s + r.cost, 0), plan.baseCost);
    assert.equal(plan.rows.filter((r) => ["9", "10", "13"].includes(r.code)).reduce((s, r) => s + r.cost, 0), plan.onCosts.amount);
    assert.ok(plan.areaM2 > 0);
    assert.ok(plan.costPerM2 > 0);

    const csvRes = await fetch(base + "/api/export/nrm1.csv");
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type"), /text\/csv/);
    assert.match(csvRes.headers.get("content-disposition"), /selm-nrm1\.csv/);
    const csv = await csvRes.text();
    const lines = csv.trim().split("\n");
    assert.equal(lines[0], "nrm1_code,nrm1_name,package,cost_idr,count,pct_of_base");
    assert.equal(lines.length, 1 + 18 + 14 + 3);
    assert.ok(lines.some((l) => l.includes('"SUBTOTAL"')));
    assert.equal(nrm1ToCSV(plan), csv);

    const mod = await fetch(base + "/core/nrm1.js");
    assert.equal(mod.status, 200);
    assert.match(mod.headers.get("content-type"), /javascript/);
    const modText = await mod.text();
    assert.ok(modText.includes("export function buildNRM1CostPlan"));

    const html = await fetch(base + "/").then((r) => r.text());
    assert.ok(html.includes('data-m5-cpmode="nrm1"'));
    assert.ok(html.includes('data-m5-cpmode="package"'));
    assert.ok(html.includes("/api/export/nrm1.csv"));
    const app = await fetch(base + "/app.js").then((r) => r.text());
    assert.ok(app.includes('from "/core/nrm1.js"'));
    assert.ok(app.includes("buildNRM1CostPlan"));
  } finally {
    server.close();
  }
});
