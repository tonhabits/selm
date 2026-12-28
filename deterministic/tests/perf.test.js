import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";

test("perf: derived cache reuses results and invalidates on change", () => {
  const rt = new SelmRuntime({ name: "Perf", demo: true });
  const a = rt.derived();
  const b = rt.derived();
  assert.equal(a, b, "unchanged design should hit the cache");
  assert.ok(a.summary && a.takeoff && a.gantt && a.cashflow);

  rt.project.rates.brick = (rt.project.rates.brick || 0) + 1;
  const c = rt.derived();
  assert.notEqual(a, c, "rate change must invalidate the cache");

  const first = rt.project.design.elements[0];
  first.params = { ...(first.params || {}), cacheProbe: 1 };
  const d = rt.derived();
  assert.notEqual(c, d, "design change must invalidate the cache");
});
