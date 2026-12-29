import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildEarnedValue, plannedFraction, earnedValueToCSV } from "../src/core/earned-value.js";

async function demoRuntime(name = "EVM Test") {
  const rt = new SelmRuntime({ name });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("EVM at completion equals BAC with unit ratios", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const ev = buildEarnedValue(s, { day: s.durationDays });
  assert.equal(ev.day, s.durationDays);
  assert.equal(ev.bac, s.totalCost);
  assert.equal(ev.pv, ev.bac);
  assert.equal(ev.ev, ev.bac);
  assert.equal(ev.ac, ev.bac);
  assert.equal(ev.spi, 1);
  assert.equal(ev.cpi, 1);
  assert.equal(ev.sv, 0);
  assert.equal(ev.cv, 0);
  assert.equal(ev.eac, ev.bac);
  assert.equal(ev.etc, 0);
  assert.equal(ev.vac, 0);
  assert.equal(ev.baselineAvailable, false);
  const pkgBac = Object.values(ev.byPackage).reduce((a, p) => a + p.bac, 0);
  assert.equal(pkgBac, ev.bac);
  assert.equal(ev.sv, ev.ev - ev.pv);
  assert.equal(ev.cv, ev.ev - ev.ac);
});

test("EVM at day 0 is all zeros and never NaN/Infinity", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const ev = buildEarnedValue(s, { day: 0 });
  assert.equal(ev.pv, 0);
  assert.equal(ev.ev, 0);
  assert.equal(ev.ac, 0);
  assert.equal(ev.spi, 0);
  assert.equal(ev.cpi, 0);
  assert.equal(ev.eac, ev.bac);
  assert.equal(ev.tcpi, 1);
  for (const v of Object.values(ev)) {
    if (typeof v === "number") assert.ok(Number.isFinite(v), `non-finite value ${v}`);
  }
  const empty = buildEarnedValue({ startDate: "2026-01-05", durationDays: 10, elements: [] }, { day: 0 });
  assert.equal(empty.bac, 0);
  assert.equal(empty.spi, 0);
  assert.equal(empty.cpi, 0);
  assert.equal(empty.eac, 0);
  for (const v of Object.values(empty)) {
    if (typeof v === "number") assert.ok(Number.isFinite(v), `non-finite empty value ${v}`);
  }
});

test("baseline shifted earlier makes PV exceed EV and SPI below 1", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const baseline = {
    durationDays: s.durationDays,
    totalCost: s.totalCost,
    activities: Object.fromEntries(s.elements.map((e) => [e.id, { startDay: e.startDay, endDay: Math.max(e.startDay + 1, e.endDay - 20) }])),
  };
  const day = Math.round(s.durationDays * 0.5);
  const ev = buildEarnedValue(s, { day, baseline });
  assert.equal(ev.baselineAvailable, true);
  assert.ok(ev.pv > ev.ev, `expected pv ${ev.pv} > ev ${ev.ev}`);
  assert.ok(ev.spi < 1, `expected spi ${ev.spi} < 1`);
  assert.equal(ev.sv, ev.ev - ev.pv);
  assert.ok(ev.sv < 0);
  const noBase = buildEarnedValue(s, { day });
  assert.equal(noBase.baselineAvailable, false);
  assert.equal(noBase.spi, 1);
});

test("progress/actualCost overrides drive EV, AC and CPI", async () => {
  const rt = await demoRuntime();
  const s = rt.ensureSchedule();
  const target = s.elements.find((e) => e.cost > 0);
  const ev = buildEarnedValue(s, {
    day: 60,
    visibleIds: new Set([target.id]),
    progressById: { [target.id]: 0.5 },
    actualById: { [target.id]: 0.8 },
  });
  assert.equal(ev.bac, target.cost);
  assert.equal(ev.ev, Math.round(target.cost * 0.5));
  assert.equal(ev.ac, Math.round(target.cost * 0.8));
  assert.ok(ev.cpi < 1, `expected cpi ${ev.cpi} < 1`);
  assert.ok(ev.cv < 0);
  assert.equal(ev.sv, ev.ev - ev.pv);
  assert.equal(ev.cv, ev.ev - ev.ac);
  const sumPkg = Object.values(ev.byPackage).reduce((a, p) => a + p.bac, 0);
  assert.equal(sumPkg, ev.bac);

  await rt.runTool("selm.element.update", { id: target.id, progress: 0.5, actualCost: 0.8 });
  const updated = rt.ensureSchedule().elements.find((e) => e.id === target.id);
  assert.equal(updated.progress, 0.5);
  assert.equal(updated.actualCost, 0.8);
  const fromSchedule = buildEarnedValue(rt.ensureSchedule(), { day: 60, visibleIds: new Set([target.id]) });
  assert.equal(fromSchedule.ev, Math.round(target.cost * 0.5));
  assert.equal(fromSchedule.ac, Math.round(target.cost * 0.8));
  assert.ok(fromSchedule.cpi < 1);
  assert.equal(plannedFraction({ startDay: 0, endDay: 10 }, 5), 0.5);
  assert.equal(plannedFraction({ startDay: 0, endDay: 10 }, 20), 1);
  assert.equal(plannedFraction({ startDay: 0, endDay: 10 }, -5), 0);
});

test("web API exposes /api/earned-value, CSV export and element EVM overrides", async () => {
  const rt = await demoRuntime("EVM Web");
  rt.sketchupUrl = "http://127.0.0.1:1";
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const state = await fetch(base + "/api/state").then((r) => r.json());
    const res = await fetch(base + "/api/earned-value?day=60");
    assert.equal(res.status, 200);
    const ev = await res.json();
    assert.equal(ev.ok, true);
    for (const k of ["bac", "pv", "ev", "ac", "sv", "cv", "spi", "cpi", "eac", "etc", "vac", "tcpi", "baselineAvailable", "byPackage"]) {
      assert.ok(k in ev, `missing ${k}`);
    }
    assert.equal(ev.bac, state.schedule.totalCost);
    assert.equal(ev.day, 60);
    assert.equal(ev.sv, ev.ev - ev.pv);
    assert.equal(ev.cv, ev.ev - ev.ac);
    assert.equal(Object.values(ev.byPackage).reduce((a, p) => a + p.bac, 0), ev.bac);

    const csvRes = await fetch(base + "/api/export/earned-value.csv");
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type"), /text\/csv/);
    assert.match(csvRes.headers.get("content-disposition"), /selm-earned-value\.csv/);
    const csv = await csvRes.text();
    const lines = csv.trim().split("\n");
    assert.equal(lines[0], "day,date,pv,ev,ac,spi,cpi");
    assert.equal(lines.length, state.schedule.durationDays + 2);
    assert.equal(earnedValueToCSV(state.schedule), csv);

    const target = state.schedule.elements.find((e) => e.cost > 0);
    const upd = await fetch(base + "/api/element/update", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: target.id, progress: 0.5, actualCost: 0.8 }),
    }).then((r) => r.json());
    assert.equal(upd.ok, true);
    assert.equal(upd.result.element.progress, 0.5);
    assert.equal(upd.result.element.actualCost, 0.8);
    const state2 = await fetch(base + "/api/state").then((r) => r.json());
    const moved = state2.schedule.elements.find((e) => e.id === target.id);
    assert.equal(moved.progress, 0.5);
    assert.equal(moved.actualCost, 0.8);
    const ev2 = await fetch(base + "/api/earned-value?day=60").then((r) => r.json());
    assert.ok(ev2.cpi < 1, `expected cpi ${ev2.cpi} < 1 after override`);

    const mod = await fetch(base + "/core/earned-value.js");
    assert.equal(mod.status, 200);
    assert.match(mod.headers.get("content-type"), /javascript/);
    const modText = await mod.text();
    assert.ok(modText.includes("export function buildEarnedValue"));
    const html = await fetch(base + "/").then((r) => r.text());
    assert.ok(html.includes('id="m5-evm"'));
    const app = await fetch(base + "/app.js").then((r) => r.text());
    assert.ok(app.includes('from "/core/earned-value.js"'));
    assert.ok(app.includes("SPI / CPI"));
    assert.ok(app.includes("CPI = 1,0 dan CV = 0 by construction"));
  } finally {
    server.close();
  }
});
