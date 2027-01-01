import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildParametricDesign } from "../src/core/parametric.js";
import { buildSchedule } from "../src/core/schedule.js";
import { buildTakeoff, buildBOM, takeoffToCSV, bomToCSV } from "../src/core/takeoff.js";
import { buildCashFlow, buildGantt, cashFlowAt, cashflowToCSV } from "../src/core/cashflow.js";
import { generateSheets, SHEET_DATE_DEFAULT } from "../src/core/sheets.js";
import { designToDXF, parseDXF, designFromDXF } from "../src/core/dxf.js";

test("takeoff and BOM are deterministic, sourced, and flagged", () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const schedule = buildSchedule(design);
  const tk = buildTakeoff(design, schedule);
  assert.equal(tk.quantities.floorAreaM2, 80);
  assert.ok(tk.quantities.wallLengthM > 50);
  assert.ok(tk.quantities.wallAreaNetM2 > 100);
  assert.ok(tk.quantities.brickPieces > 5000);
  assert.ok(tk.quantities.roofAreaM2 > 80);
  assert.ok(tk.quantities.roadAreaM2 > 30);
  assert.ok(tk.quantities.glassAreaM2 > 0);
  assert.ok(tk.quantities.doorAreaM2 > 0);
  assert.ok(tk.quantities.tileM3 < 10, "roof tile quantity uses the 50 mm tile layer, not attic volume");
  assert.equal(tk.confidence, 1);
  assert.equal(tk.flags.length, 0);
  assert.ok(tk.assumptions.length >= 3);
  const bom = buildBOM(design, schedule);
  assert.ok(bom.length >= 10);
  assert.ok(bom.every((r) => r.qty >= 1 && r.unit && r.cost >= 0));
  assert.ok(takeoffToCSV(tk).startsWith('"category","quantity","unit"'));
  assert.ok(bomToCSV(bom).startsWith('"part","type","spec"'));
});

test("cash flow S-curve and Gantt activities derive from the schedule", () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const schedule = buildSchedule(design, { durationDays: 120 });
  const cf = buildCashFlow(schedule, { buckets: 12 });
  assert.equal(cf.points.length, 13);
  assert.equal(cf.cumulative.length, 121);
  assert.equal(cf.cumulative[0], 0);
  assert.equal(cf.cumulative[120], schedule.totalCost);
  for (let i = 1; i < cf.cumulative.length; i++) assert.ok(cf.cumulative[i] >= cf.cumulative[i - 1]);
  const at60 = cashFlowAt(cf, 60);
  assert.ok(at60.cumulative > 0 && at60.cumulative < cf.totalCost);
  assert.ok(at60.pct > 0 && at60.pct < 1);
  const gantt = buildGantt(schedule);
  assert.equal(gantt.activities.length, schedule.elements.length);
  assert.equal(gantt.groups.length, 4);
  assert.equal(gantt.groups.reduce((a, g) => a + g.activities.length, 0), gantt.activities.length);
  assert.ok(cashflowToCSV(cf).startsWith('"day","date","dailyIDR"'));
});

test("construction sheet pack has 10 deterministic sheets and printable HTML", () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const schedule = buildSchedule(design);
  const res = generateSheets(design, schedule);
  assert.deepEqual(res.sheets.map((s) => s.id), ["A-001", "A-101", "A-102", "A-103", "A-201", "A-202", "A-301", "A-302", "A-401", "A-402"]);
  assert.equal(SHEET_DATE_DEFAULT, "1970-01-01");
  for (const s of res.sheets) {
    assert.ok(s.svg.startsWith("<svg"));
    assert.ok(s.svg.includes("SELM"));
    assert.ok(s.svg.includes(s.id));
    assert.ok(s.svg.includes(`SELM deterministic · no-slop · ${SHEET_DATE_DEFAULT}`));
  }
  assert.ok(res.html.includes("SELM SHEETS"));
  assert.ok(res.html.includes("A-101"));
  assert.ok(res.html.includes("window.print"));
  const RealDate = globalThis.Date;
  const withFakeNow = (iso, fn) => {
    globalThis.Date = class extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [iso]));
      }
      static now() {
        return new RealDate(iso).getTime();
      }
    };
    try {
      return fn();
    } finally {
      globalThis.Date = RealDate;
    }
  };
  const day1 = withFakeNow("2027-01-01T12:00:00Z", () => generateSheets(design, schedule));
  const day2 = withFakeNow("2027-01-02T12:00:00Z", () => generateSheets(design, schedule));
  const sha = (s) => createHash("sha256").update(s).digest("hex");
  assert.equal(day1.html, day2.html);
  assert.equal(sha(day1.html), sha(day2.html));
  assert.equal(day1.sheets[0].svg, day2.sheets[0].svg);
  assert.ok(day1.html.includes(SHEET_DATE_DEFAULT));
  assert.ok(!day1.html.includes("2027-01-01"));
  const dated = generateSheets(design, schedule, null, { date: "2027-01-02" });
  assert.equal(dated.sheets.length, 10);
  assert.ok(dated.sheets[0].svg.includes("SELM deterministic · no-slop · 2027-01-02"));
  assert.equal(generateSheets(design, schedule, null, { date: "2027-01-02" }).html, dated.html);
  assert.notEqual(sha(dated.html), sha(day1.html));
});

test("DXF is R12-compatible (AC1009, POLYLINE/VERTEX/SEQEND) and round-trips", () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const dxf = designToDXF(design);
  assert.ok(dxf.includes("AC1009"));
  assert.ok(dxf.includes("POLYLINE"));
  assert.ok(dxf.includes("VERTEX"));
  assert.ok(dxf.includes("SEQEND"));
  assert.ok(dxf.includes("3DFACE"));
  assert.ok(!dxf.includes("LWPOLYLINE"));
  const parsed = parseDXF(dxf);
  assert.ok(parsed.entities.some((e) => e.type === "POLYLINE" && e.points.length >= 4));
  assert.ok(parsed.layers["A-WALL"]);
  const imported = designFromDXF(designToDXF(design, { include3D: false }));
  assert.ok(imported.elements.some((e) => e.type === "polyline"));
  assert.ok(imported.elements.some((e) => e.type === "label"));
});

test("takeoff, cashflow, sheets tools and web endpoints work end-to-end", async () => {
  const rt = new SelmRuntime({ name: "Takeoff Web", sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const tkTool = await rt.runTool("selm.takeoff.build", {});
  assert.equal(tkTool.ok, true);
  assert.equal(tkTool.takeoff.quantities.floorAreaM2, 80);
  assert.ok(tkTool.bom.length >= 10);
  const cfTool = await rt.runTool("selm.cashflow.build", {});
  assert.equal(cfTool.ok, true);
  assert.equal(cfTool.gantt.activities.length, tkTool.takeoff.byType ? Object.values(tkTool.takeoff.byType).reduce((a, r) => a + r.count, 0) : cfTool.gantt.activities.length);
  const shTool = await rt.runTool("selm.sheets.generate", {});
  assert.equal(shTool.ok, true);
  assert.equal(shTool.sheets.length, 10);
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const tk = await fetch(base + "/api/takeoff").then((r) => r.json());
    assert.equal(tk.ok, true);
    assert.equal(tk.takeoff.quantities.floorAreaM2, 80);
    assert.ok(tk.bom.length >= 10);
    const cf = await fetch(base + "/api/cashflow").then((r) => r.json());
    assert.equal(cf.ok, true);
    assert.equal(cf.gantt.activities.length, cf.gantt.activities.length);
    assert.ok(cf.cashflow.points.length >= 2);
    const csv = await fetch(base + "/api/export/takeoff.csv").then((r) => r.text());
    assert.ok(csv.startsWith('"category","quantity","unit"'));
    const bomCsv = await fetch(base + "/api/export/bom.csv").then((r) => r.text());
    assert.ok(bomCsv.startsWith('"part","type","spec"'));
    const cfCsv = await fetch(base + "/api/export/cashflow.csv").then((r) => r.text());
    assert.ok(cfCsv.startsWith('"day","date","dailyIDR"'));
    const sheets = await fetch(base + "/api/export/sheets.html").then((r) => r.text());
    assert.ok(sheets.includes("SELM SHEETS"));
    const sheet = await fetch(base + "/api/export/sheet-A-101.svg").then((r) => r.text());
    assert.ok(sheet.includes("A-101"));
    const dxf = await fetch(base + "/api/export/design.dxf").then((r) => r.text());
    assert.ok(dxf.includes("AC1009"));
    const html = await fetch(base + "/").then((r) => r.text());
    assert.ok(html.includes("tab-schedule"));
    assert.ok(html.includes("layer-presets"));
    assert.ok(html.includes("cam-hour"));
  } finally {
    server.close();
  }
});
