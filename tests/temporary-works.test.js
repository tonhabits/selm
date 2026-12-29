import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  tempLayers, scaffoldRun, crane, siteCabin, hoardingRun, autoTempLayout,
} from "../src/core/temporary-works.js";
import { elementVolumeM3 } from "../src/core/schedule.js";
import { buildTakeoff } from "../src/core/takeoff.js";
import { verifyDesign } from "../src/core/verify.js";
import { packageIdForElement, buildNRM1CostPlan } from "../src/core/nrm1.js";

test("temporary works generators produce expected solids and volumes", () => {
  assert.deepEqual(Object.keys(tempLayers), ["T-SCAF", "T-CRANE", "T-CABIN", "T-HOARD"]);
  const scaf = scaffoldRun({ at: [0, 0, 0], length: 6000, bay: 2000, height: 2000 });
  assert.equal(scaf.type, "temp");
  assert.equal(scaf.layer, "T-SCAF");
  assert.equal(scaf.params.kind, "scaffold");
  assert.equal(scaf.solids.length, 9);
  assert.ok(elementVolumeM3(scaf) > 0);
  const hoard = hoardingRun({ at: [0, 0, 0], length: 10000, height: 2000, thickness: 50 });
  assert.equal(hoard.solids.length, 1);
  assert.ok(Math.abs(elementVolumeM3(hoard) - 1.0) < 1e-6, `hoarding ${elementVolumeM3(hoard)}`);
  const cabin = siteCabin({ at: [0, 0, 0], w: 2400, d: 6000, h: 2400, kind: "store" });
  assert.equal(cabin.solids.length, 1);
  assert.equal(cabin.params.cabinKind, "store");
  assert.ok(Math.abs(elementVolumeM3(cabin) - 34.56) < 1e-6, `cabin ${elementVolumeM3(cabin)}`);
  const cr = crane({ at: [0, 0, 0], height: 8000, jib: 6000, mast: 300 });
  assert.ok(cr.solids.length >= 2);
  assert.ok(elementVolumeM3(cr) > 0);
  assert.throws(() => scaffoldRun({ length: 100 }), />= 500/);
  assert.throws(() => siteCabin({ kind: "bogus" }), /Unknown cabin kind/);
  assert.throws(() => hoardingRun({ thickness: -5 }), /thickness/);
});

test("autoTempLayout is deterministic and places hoarding, crane, cabins and scaffolds around the bounds", async () => {
  assert.deepEqual(autoTempLayout({ elements: [] }), []);
  const rt = new SelmRuntime({ name: "Temp Layout" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const design = rt.project.design;
  const a = autoTempLayout(design);
  const b = autoTempLayout(design);
  assert.equal(JSON.stringify(a), JSON.stringify(b));
  assert.deepEqual(a.map((e) => e.params.kind), ["hoarding", "crane", "cabin", "cabin", "scaffold", "scaffold"]);
  const cabins = a.filter((e) => e.params.kind === "cabin");
  assert.deepEqual(cabins.map((e) => e.params.cabinKind), ["store", "toilet"]);
  assert.ok(Math.abs(cabins[0].params.at[1] - cabins[1].params.at[1]) >= 2000);
  const solids = design.elements.flatMap((e) => e.solids || []);
  const xs = solids.flatMap((s) => s.vertices.map((v) => v[0]));
  const ys = solids.flatMap((s) => s.vertices.map((v) => v[1]));
  const zs = solids.flatMap((s) => s.vertices.map((v) => v[2]));
  const min = [Math.min(...xs), Math.min(...ys), Math.min(...zs)];
  const max = [Math.max(...xs), Math.max(...ys), Math.max(...zs)];
  for (const el of a) {
    assert.ok(el.solids.length >= 1);
    for (const p of [el.params.at]) {
      for (let i = 0; i < 3; i++) {
        assert.ok(p[i] >= min[i] - 15000 && p[i] <= max[i] + 15000, `at ${p} outside margin on axis ${i}`);
      }
    }
  }
  const hoard = a[0];
  assert.equal(hoard.params.at[1], Math.round(min[1]) - 2000);
  const cr = a[1];
  assert.equal(cr.params.height, Math.round(max[2] - min[2]) + 4000);
});

test("selm.temp.auto updates takeoff, schedule, NRM1 and keeps verify clean", async () => {
  const rt = new SelmRuntime({ name: "Temp Tool" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const beforeSchedule = rt.ensureSchedule();
  assert.equal(beforeSchedule.elements.length, 38);
  assert.equal(beforeSchedule.totalCost, 86957986);
  const beforePlan = buildNRM1CostPlan(beforeSchedule, { areaM2: 80 });
  assert.equal(beforePlan.rows.length, 14);
  assert.equal(beforePlan.rows.find((r) => r.code === "0").cost, 0);
  const beforeTakeoff = buildTakeoff(rt.project.design, beforeSchedule);
  assert.equal(beforeTakeoff.tempCount, 0);
  const res = await rt.runTool("selm.temp.auto", {});
  assert.equal(res.ok, true);
  assert.equal(res.count, 6);
  assert.ok(res.cost > 0);
  const design = rt.project.design;
  const tempEls = design.elements.filter((e) => e.type === "temp");
  assert.equal(tempEls.length, 6);
  const layers = new Set(tempEls.map((e) => e.layer));
  assert.deepEqual([...layers].sort(), ["T-CABIN", "T-CRANE", "T-HOARD", "T-SCAF"]);
  const report = verifyDesign(design);
  assert.equal(report.ok, true);
  assert.ok(!report.errors.some((e) => /temp/i.test(String(e))));
  const schedule = rt.ensureSchedule();
  assert.ok(schedule.totalCost > beforeSchedule.totalCost);
  const tempSched = schedule.elements.filter((e) => e.type === "temp");
  assert.equal(tempSched.length, 6);
  assert.ok(tempSched.every((e) => e.phase === "sitework" && e.cost > 0));
  const takeoff = buildTakeoff(design, schedule);
  assert.equal(takeoff.tempCount, 6);
  assert.equal(takeoff.quantities.tempCount, 6);
  assert.equal(takeoff.tempByKind.hoarding.count, 1);
  assert.equal(takeoff.tempByKind.crane.count, 1);
  assert.equal(takeoff.tempByKind.cabin.count, 2);
  assert.equal(takeoff.tempByKind.scaffold.count, 2);
  assert.ok(takeoff.tempM3 > 0);
  assert.ok(takeoff.tempByKind.cabin.volumeM3 > 60);
  assert.equal(packageIdForElement({ type: "temp" }), "site");
  const afterPlan = buildNRM1CostPlan(schedule, { areaM2: 80 });
  assert.ok(afterPlan.rows.find((r) => r.code === "0").cost > 0);
  assert.ok(afterPlan.rows.find((r) => r.code === "0").cost >= res.cost);
  const baseSum = afterPlan.rows.slice(0, 9).reduce((s, r) => s + r.cost, 0);
  assert.equal(baseSum, afterPlan.baseCost);
  assert.equal(afterPlan.baseCost, schedule.totalCost);
  const add = await rt.runTool("selm.temp.add", { kind: "hoarding", at: [0, 0, 0], length: 5000, height: 2000, thickness: 50 });
  assert.equal(add.ok, true);
  assert.equal(add.element.solids, 1);
  assert.equal(add.element.layer, "T-HOARD");
  assert.ok(add.cost > 0);
  await assert.rejects(() => rt.runTool("selm.temp.add", { kind: "tower" }), /Unknown temporary works kind/);
  await assert.rejects(() => rt.runTool("selm.temp.add", { kind: "hoarding", length: -10 }), /length/);
});

test("web API exposes temp-works summary, CSV, layers and design elements", async () => {
  const rt = new SelmRuntime({ name: "Temp Web", sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const zero = await fetch(`${base}/api/temp-works`).then((r) => r.json());
    assert.equal(zero.ok, true);
    assert.equal(zero.count, 0);
    const res = await fetch(`${base}/api/tool`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: "selm.temp.auto", args: {} }) }).then((r) => r.json());
    assert.equal(res.ok, true);
    assert.equal(res.result.count, 6);
    const tw = await fetch(`${base}/api/temp-works`).then((r) => r.json());
    assert.equal(tw.ok, true);
    assert.equal(tw.count, 6);
    assert.ok(tw.volumeM3 > 0);
    assert.ok(tw.cost > 0);
    assert.equal(tw.byKind.hoarding.count, 1);
    assert.equal(tw.byKind.crane.count, 1);
    assert.equal(tw.byKind.cabin.count, 2);
    assert.equal(tw.byKind.scaffold.count, 2);
    const tk = buildTakeoff(rt.project.design, rt.ensureSchedule());
    assert.equal(tk.tempCount, tw.count);
    assert.equal(tk.tempM3, tw.volumeM3);
    for (const k of ["scaffold", "crane", "cabin", "hoarding"]) {
      assert.equal(tk.tempByKind[k].count, tw.byKind[k].count);
      assert.equal(tk.tempByKind[k].volumeM3, tw.byKind[k].volumeM3);
    }
    const csvRes = await fetch(`${base}/api/export/temp-works.csv`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type"), /text\/csv/);
    assert.match(csvRes.headers.get("content-disposition"), /selm-temp-works\.csv/);
    const lines = (await csvRes.text()).trim().split("\n");
    assert.equal(lines[0], "kind,name,layer,volume_m3,cost_idr");
    assert.equal(lines.length, 7);
    assert.ok(lines.some((l) => l.startsWith('"hoarding"')));
    const design = await fetch(`${base}/api/design`).then((r) => r.json());
    for (const layer of ["T-SCAF", "T-CRANE", "T-CABIN", "T-HOARD"]) assert.ok(design.layers[layer], `missing layer ${layer}`);
    assert.equal(design.elements.filter((e) => e.type === "temp").length, 6);
    const nrm1 = await fetch(`${base}/api/nrm1`).then((r) => r.json());
    assert.ok(nrm1.rows.find((r) => r.code === "0").cost > 0);
    const html = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(html.includes('id="m5-basis-temp"'));
    assert.ok(html.includes("Site logistics"));
    const app = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(app.includes("/api/temp-works"));
    assert.ok(app.includes("No temporary works"));
  } finally {
    server.close();
  }
});

test("default behavior unchanged without temp tools and verify never errors on temp", async () => {
  const rt = new SelmRuntime({ name: "Temp Default" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const s = rt.ensureSchedule();
  assert.equal(s.elements.length, 38);
  assert.equal(s.totalCost, 86957986);
  const plan = buildNRM1CostPlan(s, { areaM2: 80 });
  assert.equal(plan.rows.length, 14);
  assert.equal(plan.projectCost, 103480003.34);
  assert.equal(verifyDesign(rt.project.design).ok, true);
  const add = await rt.runTool("selm.temp.add", { kind: "crane", at: [5000, 4000, 0] });
  assert.equal(add.ok, true);
  assert.equal(verifyDesign(rt.project.design).ok, true);
  const far = await rt.runTool("selm.temp.add", { kind: "cabin", cabinKind: "office", at: [60000, 60000, 0] });
  assert.equal(far.ok, true);
  const rep = verifyDesign(rt.project.design);
  assert.equal(rep.ok, true);
  assert.ok(rep.warnings.some((w) => /Temporary works outside site bounds/.test(w)));
});
