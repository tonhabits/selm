import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildCashFlow } from "../src/core/cashflow.js";

test("schedule activity override persists across rebuilds and changes cash flow", async () => {
  const rt = new SelmRuntime({ name: "Model 5D Test" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const before = rt.ensureSchedule();
  const activity = before.elements.find((e) => e.type === "wall");
  assert.ok(activity);
  const oldStart = activity.startDay;
  const oldEnd = activity.endDay;
  const newStart = Math.min(before.durationDays - 2, oldStart + 10);
  const newEnd = Math.min(before.durationDays, newStart + Math.max(1, oldEnd - oldStart));
  const updated = rt.updateScheduleActivity(activity.id, newStart, newEnd);
  const moved = updated.elements.find((e) => e.id === activity.id);
  assert.equal(moved.startDay, newStart);
  assert.equal(moved.endDay, newEnd);
  const rebuilt = rt.rebuildSchedule();
  const afterRebuild = rebuilt.elements.find((e) => e.id === activity.id);
  assert.equal(afterRebuild.startDay, newStart);
  assert.equal(afterRebuild.endDay, newEnd);
  const cfBefore = buildCashFlow(before);
  const cfAfter = buildCashFlow(rebuilt);
  assert.notDeepEqual(cfBefore.daily, cfAfter.daily);
  rt.reset();
  assert.deepEqual(rt.project.scheduleOverrides, {});
});

test("web API exposes 5D Model tab, schedule update endpoint, and model markup", async () => {
  const rt = new SelmRuntime({ name: "Model 5D Web", sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  const post = (path, body) => fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());
  try {
    const param = await post("/api/parametric", { w: 10000, d: 8000, bedrooms: 2 });
    assert.equal(param.ok, true);
    const activity = param.schedule.elements.find((e) => e.type === "wall");
    const newStart = Math.min(param.schedule.durationDays - 2, activity.startDay + 5);
    const newEnd = Math.min(param.schedule.durationDays, newStart + Math.max(1, activity.endDay - activity.startDay));
    const upd = await post("/api/schedule/update", { id: activity.id, startDay: newStart, endDay: newEnd });
    assert.equal(upd.ok, true);
    assert.equal(upd.result.activity.startDay, newStart);
    assert.equal(upd.result.activity.endDay, newEnd);
    const state = await fetch(base + "/api/state").then((r) => r.json());
    const moved = state.schedule.elements.find((e) => e.id === activity.id);
    assert.equal(moved.startDay, newStart);
    const html = await fetch(base + "/").then((r) => r.text());
    for (const id of ["tab-model5d", "m5-kpis", "m5-package-list", "view5d", "m5-view-drawings", "m5-view-programme", "m5-view-cashflow", "m5-view-costplan", "m5-view-basis", "m5-timeline"]) {
      assert.ok(html.includes(id), `missing ${id}`);
    }
  } finally {
    server.close();
  }
});
