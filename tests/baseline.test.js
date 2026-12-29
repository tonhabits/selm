import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { baselineDiff, baselineCashFlow } from "../src/core/baseline.js";
import { buildCashFlow } from "../src/core/cashflow.js";

async function demoRuntime(name = "Baseline Test") {
  const rt = new SelmRuntime({ name, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("baselineDiff reports zero delta for identical schedule and tracks shifts", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const baseline = rt.captureBaseline();
  const same = baselineDiff(s, baseline);
  assert.equal(same.available, true);
  assert.equal(same.deltaDays, 0);
  assert.equal(same.deltaWeeks, 0);
  assert.equal(same.deltaCost, 0);
  assert.equal(same.pctCost, 0);
  assert.equal(same.baselineEndDate, same.currentEndDate);
  assert.deepEqual(same.shiftedActivities, []);
  const target = s.elements.find((e) => e.type === "wall");
  const newStart = Math.min(s.durationDays - 2, target.startDay + 10);
  const newEnd = Math.min(s.durationDays, newStart + Math.max(1, target.endDay - target.startDay));
  const updated = rt.updateScheduleActivity(target.id, newStart, newEnd);
  const diff = baselineDiff(updated, baseline);
  assert.ok(diff.shiftedActivities.includes(target.id));
  assert.equal(diff.shiftedActivities.length, 1);
  assert.equal(diff.deltaDays, 0);
  const shorter = { ...baseline, durationDays: 100 };
  const durDiff = baselineDiff(updated, shorter);
  assert.equal(durDiff.deltaDays, updated.durationDays - 100);
  assert.ok(durDiff.deltaWeeks > 0);
  assert.notEqual(durDiff.baselineEndDate, durDiff.currentEndDate);
  const noBase = baselineDiff(s, null);
  assert.equal(noBase.available, false);
  assert.deepEqual(noBase.shiftedActivities, []);
});

test("baselineCashFlow matches buildCashFlow shape and uses baseline activities", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const baseline = rt.captureBaseline();
  const cf = baselineCashFlow(s, baseline, { buckets: 12 });
  const baseShape = buildCashFlow(s, { buckets: 12 });
  assert.deepEqual(Object.keys(cf).sort(), Object.keys(baseShape).sort());
  assert.equal(cf.durationDays, baseline.durationDays);
  assert.equal(cf.totalCost, baseline.totalCost);
  assert.equal(cf.cumulative.length, cf.durationDays + 1);
  assert.equal(cf.cumulative[cf.cumulative.length - 1], baseline.totalCost);
  assert.ok(cf.daily.every((v) => v >= 0));
  assert.equal(cf.points.length, 13);
  const target = s.elements.find((e) => e.type === "wall");
  const newStart = Math.min(s.durationDays - 2, target.startDay + 20);
  const newEnd = Math.min(s.durationDays, newStart + Math.max(1, target.endDay - target.startDay));
  rt.updateScheduleActivity(target.id, newStart, newEnd);
  const cf2 = baselineCashFlow(rt.ensureSchedule(), baseline, { buckets: 12 });
  assert.deepEqual(cf2.daily, cf.daily, "baseline cash flow must ignore active schedule edits");
});

test("web API captures, exposes, resets and recaptures baseline", async () => {
  const rt = await demoRuntime("Baseline Web");
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const state0 = await fetch(base + "/api/state").then((r) => r.json());
    assert.equal(state0.baseline, null);
    const cap = await fetch(base + "/api/baseline", { method: "POST" }).then((r) => r.json());
    assert.equal(cap.ok, true);
    assert.ok(cap.baseline.activities);
    assert.ok(cap.baseline.capturedAt);
    assert.equal(cap.baseline.startDate, state0.schedule.startDate);
    const firstId = Object.keys(cap.baseline.activities)[0];
    assert.equal(typeof cap.baseline.activities[firstId].cost, "number");
    const state1 = await fetch(base + "/api/state").then((r) => r.json());
    assert.ok(state1.baseline?.activities);
    assert.equal(state1.baseline.totalCost, state1.schedule.totalCost);
    const target = state1.schedule.elements.find((e) => e.type === "wall");
    const newStart = Math.min(state1.schedule.durationDays - 2, target.startDay + 10);
    const newEnd = Math.min(state1.schedule.durationDays, newStart + Math.max(1, target.endDay - target.startDay));
    const upd = await fetch(base + "/api/schedule/update", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: target.id, startDay: newStart, endDay: newEnd }),
    }).then((r) => r.json());
    assert.equal(upd.ok, true);
    const state2 = await fetch(base + "/api/state").then((r) => r.json());
    const diff = baselineDiff(state2.schedule, state2.baseline);
    assert.ok(diff.shiftedActivities.includes(target.id));
    const reset = await fetch(base + "/api/baseline/reset", { method: "POST" }).then((r) => r.json());
    assert.equal(reset.ok, true);
    assert.equal(reset.baseline, null);
    const state3 = await fetch(base + "/api/state").then((r) => r.json());
    assert.equal(state3.baseline, null);
    const cap2 = await fetch(base + "/api/baseline", { method: "POST" }).then((r) => r.json());
    assert.equal(cap2.ok, true);
    const moved = cap2.baseline.activities[target.id];
    assert.equal(moved.startDay, newStart);
  } finally {
    server.close();
  }
});

test("programme UI exposes Baseline/Current toggle, capture/reset and baseline module", async () => {
  const rt = await demoRuntime("Baseline UI");
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await fetch(base + "/").then((r) => r.text());
    assert.ok(html.includes('data-m5-bmode="current"'));
    assert.ok(html.includes('data-m5-bmode="baseline"'));
    assert.ok(html.includes('id="m5-baseline-capture"'));
    assert.ok(html.includes('id="m5-baseline-reset"'));
    assert.ok(html.includes('id="m5-programme-summary"'));
    const app = await fetch(base + "/app.js").then((r) => r.text());
    assert.ok(app.includes('from "/core/baseline.js"'));
    assert.ok(app.includes("baselineDiff"));
    assert.ok(app.includes("baselineCashFlow"));
    assert.ok(app.includes("state.baselineMode"));
    assert.ok(app.includes("m5-gantt-cur-ghost"));
    assert.ok(app.includes("/api/baseline/reset"));
    const css = await fetch(base + "/styles.css").then((r) => r.text());
    assert.ok(css.includes(".m5-gantt-cur-ghost"));
    assert.ok(css.includes(".m5-programme-summary.warn"));
    const mod = await fetch(base + "/core/baseline.js");
    assert.equal(mod.status, 200);
    assert.match(mod.headers.get("content-type"), /javascript/);
    const modText = await mod.text();
    assert.ok(modText.includes("export function baselineDiff"));
    assert.ok(modText.includes("export function baselineCashFlow"));
  } finally {
    server.close();
  }
});
