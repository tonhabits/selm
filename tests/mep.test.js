import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { mepLayers, ductRun, pipeRun, conduitRun, autoMepLayout } from "../src/core/mep.js";
import { elementVolumeM3, buildSchedule } from "../src/core/schedule.js";
import { buildTakeoff } from "../src/core/takeoff.js";
import { verifyDesign } from "../src/core/verify.js";
import { packageIdForElement, buildNRM1CostPlan } from "../src/core/nrm1.js";

test("ductRun, pipeRun and conduitRun build prismatic solids with expected volumes", () => {
  const duct = ductRun({ path: [[0, 0, 1000], [4000, 0, 1000]], width: 400, height: 300 });
  assert.equal(duct.type, "mep");
  assert.equal(duct.layer, "M-HVAC");
  assert.equal(duct.params.kind, "duct");
  assert.equal(duct.solids.length, 1);
  const ductVol = elementVolumeM3(duct);
  assert.ok(Math.abs(ductVol - 4000 * 400 * 300 / 1e9) < 1e-6, `duct volume ${ductVol}`);
  const duct2 = ductRun({ path: [[0, 0, 0], [3000, 0, 0], [3000, 2000, 0]] });
  assert.equal(duct2.solids.length, 2);
  assert.ok(Math.abs(elementVolumeM3(duct2) - (3000 + 2000) * 400 * 300 / 1e9) < 1e-6);
  const pipe = pipeRun({ path: [[0, 0, 0], [0, 4000, 0]], diameter: 100 });
  assert.equal(pipe.type, "mep");
  assert.equal(pipe.layer, "M-PLUMB");
  assert.equal(pipe.params.kind, "pipe");
  assert.equal(pipe.solids.length, 1);
  const pipeVol = elementVolumeM3(pipe);
  const pipeIdeal = Math.PI * 50 ** 2 * 4000 / 1e9;
  assert.ok(Math.abs(pipeVol - pipeIdeal) / pipeIdeal < 0.05, `pipe volume ${pipeVol} vs ${pipeIdeal}`);
  const conduit = conduitRun({ path: [[0, 0, 0], [0, 4000, 0]], diameter: 25 });
  assert.equal(conduit.layer, "M-ELEC");
  assert.equal(conduit.params.kind, "conduit");
  const conduitVol = elementVolumeM3(conduit);
  assert.ok(conduitVol > 0 && conduitVol < pipeVol);
  assert.throws(() => ductRun({ path: [[0, 0, 0]] }), /at least 2 points/);
  assert.throws(() => pipeRun({ path: [[0, 0, 0], [NaN, 0, 0]] }), /finite/);
});

test("autoMepLayout routes 4 deterministic services inside the design bounds", async () => {
  const rt = new SelmRuntime({ name: "MEP Layout" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const design = rt.project.design;
  const empty = autoMepLayout({ elements: [] });
  assert.deepEqual(empty, []);
  const a = autoMepLayout(design);
  const b = autoMepLayout(design);
  assert.equal(a.length, 4);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.deepEqual(a.map((e) => e.layer), ["M-HVAC", "M-PLUMB", "M-ELEC", "M-FIRE"]);
  assert.deepEqual(a.map((e) => e.params.kind), ["duct", "pipe", "conduit", "pipe"]);
  const solids = design.elements.flatMap((e) => e.solids || []);
  const xs = solids.flatMap((s) => s.vertices.map((v) => v[0]));
  const ys = solids.flatMap((s) => s.vertices.map((v) => v[1]));
  const zs = solids.flatMap((s) => s.vertices.map((v) => v[2]));
  const min = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
  const max = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
  for (const el of a) {
    for (const p of el.params.path) {
      for (let i = 0; i < 3; i++) {
        assert.ok(p[i] >= min[i] - 1000 && p[i] <= max[i] + 1000, `point ${p} outside bounds on axis ${i}`);
      }
    }
    assert.ok(el.solids.length >= 1);
  }
  assert.equal(mepLayers["M-HVAC"], "#66bb6a");
});

test("selm.mep.auto updates takeoff, schedule and verification", async () => {
  const rt = new SelmRuntime({ name: "MEP Tool" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const before = rt.ensureSchedule();
  const beforeTakeoff = buildTakeoff(rt.project.design, before);
  assert.equal(beforeTakeoff.mepCount, 0);
  const res = await rt.runTool("selm.mep.auto", {});
  assert.equal(res.ok, true);
  assert.equal(res.count, 4);
  assert.equal(res.elements.length, 4);
  assert.ok(res.cost > 0);
  const design = rt.project.design;
  const mepEls = design.elements.filter((e) => e.type === "mep");
  assert.equal(mepEls.length, 4);
  const report = verifyDesign(design);
  assert.equal(report.ok, true);
  assert.ok(!report.warnings.some((w) => /MEP outside building bounds/.test(w)));
  const schedule = rt.ensureSchedule();
  assert.ok(schedule.totalCost > before.totalCost);
  const mepSched = schedule.elements.filter((e) => e.type === "mep");
  assert.equal(mepSched.length, 4);
  assert.ok(mepSched.every((e) => e.phase === "fitout" && e.cost > 0));
  const takeoff = buildTakeoff(design, schedule);
  assert.equal(takeoff.mepCount, 4);
  assert.equal(takeoff.quantities.mepCount, 4);
  assert.equal(takeoff.mepByKind.duct.count, 1);
  assert.equal(takeoff.mepByKind.pipe.count, 2);
  assert.equal(takeoff.mepByKind.conduit.count, 1);
  assert.ok(takeoff.mepM3 > 0);
  assert.ok(takeoff.quantities.mepByKind.duct.volumeM3 > 0);
  assert.ok(takeoff.quantities.mepByKind.pipe.volumeM3 > 0);
  assert.ok(takeoff.quantities.mepByKind.conduit.volumeM3 > 0);
  assert.ok(takeoff.byType.mep.count === 4 && takeoff.byType.mep.cost > 0);
  const add = await rt.runTool("selm.mep.add", { kind: "pipe", path: [[0, 0, 1000], [2000, 0, 1000]], diameter: 50, layer: "M-PLUMB" });
  assert.equal(add.ok, true);
  assert.equal(add.element.solids, 1);
  assert.ok(add.cost > 0);
  const bad = await rt.runTool("selm.mep.add", { kind: "cable", path: [[0, 0, 0], [1, 0, 0]] }).catch((e) => e);
  assert.ok(bad instanceof Error);
});

test("MEP layers map to NRM1 services packages and group 5 cost", async () => {
  const cases = [
    [{ type: "mep", layer: "M-HVAC" }, "hvac"],
    [{ type: "mep", layer: "M-PLUMB" }, "publichealth"],
    [{ type: "mep", layer: "M-ELEC" }, "electrical"],
    [{ type: "mep", layer: "M-FIRE" }, "fire"],
    [{ type: "mep", layer: "M-LIFT" }, "lift"],
    [{ type: "mep", layer: "M-OTHER" }, "electrical"],
  ];
  for (const [el, pkg] of cases) assert.equal(packageIdForElement(el), pkg, el.layer);
  const rt = new SelmRuntime({ name: "MEP NRM1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  await rt.runTool("selm.mep.auto", {});
  const schedule = rt.ensureSchedule();
  const plan = buildNRM1CostPlan(schedule, { areaM2: 80 });
  const services = plan.rows.find((r) => r.code === "5");
  assert.ok(services.cost > 0, "services cost should be > 0");
  const baseSum = plan.rows.slice(0, 9).reduce((s, r) => s + r.cost, 0);
  assert.equal(baseSum, plan.baseCost);
  assert.equal(plan.baseCost, schedule.totalCost);
  for (const id of ["hvac", "publichealth", "electrical", "fire"]) {
    const pkg = plan.rows.flatMap((r) => r.packages).find((p) => p.id === id);
    assert.ok(pkg && pkg.cost > 0, `package ${id} should have cost`);
  }
});

test("web API exposes MEP tools, layers, state and NRM1 services", async () => {
  const rt = new SelmRuntime({ name: "MEP Web", sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const before = await fetch(`${base}/api/state`).then((r) => r.json());
    const res = await fetch(`${base}/api/tool`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "selm.mep.auto", args: {} }) }).then((r) => r.json());
    assert.equal(res.ok, true);
    assert.equal(res.result.count, 4);
    const after = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.ok(after.summary.solids > before.summary.solids);
    assert.equal(after.summary.counts.mep, 4);
    assert.equal(after.report.ok, true);
    const design = await fetch(`${base}/api/design`).then((r) => r.json());
    for (const layer of ["M-HVAC", "M-PLUMB", "M-ELEC", "M-FIRE", "M-LIFT"]) {
      assert.ok(design.layers[layer], `missing layer ${layer}`);
    }
    assert.equal(design.elements.filter((e) => e.type === "mep").length, 4);
    const nrm1 = await fetch(`${base}/api/nrm1`).then((r) => r.json());
    const services = nrm1.rows.find((r) => r.code === "5");
    assert.ok(services.cost > 0);
    const sched = await fetch(`${base}/api/schedule`).then((r) => r.json());
    assert.equal(sched.schedule.elements.filter((e) => e.type === "mep").length, 4);
  } finally {
    server.close();
  }
});
