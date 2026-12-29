import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { box } from "../src/core/solids.js";
import {
  SURFACE_RUNOFF, RAINFALL_EVENTS, DEFAULT_FLOOD_INPUTS,
  surfaceClass, catchments, floodAnalysis, floodSummary, floodToCSV,
} from "../src/core/flood.js";

function syntheticCatchment() {
  return {
    elements: [
      { type: "roof", material: "tile", params: { polygon: [[0, 0], [10000, 0], [10000, 6000], [0, 6000]] } },
      { type: "road", material: "asphalt", params: {}, solids: [box({ x: 0, y: 0, z: 0, w: 5000, d: 4000, h: 100 })] },
      { type: "asset", material: "grass", params: {}, solids: [box({ x: 0, y: 0, z: 0, w: 10000, d: 10000, h: 100 })] },
    ],
  };
}

test("reviewer catchment example: weightedC 0.478, rainfall 18 m3, runoff 8.6 m3, peak 2.389 L/s", () => {
  const design = syntheticCatchment();
  const c = catchments(design);
  assert.equal(c.totalAreaM2, 180);
  assert.equal(c.weightedC, 0.478);
  assert.deepEqual(c.surfaces.map((s) => s.key), ["roof", "road", "grass"]);
  assert.deepEqual(c.surfaces.map((s) => s.areaM2), [60, 20, 100]);
  assert.equal(c.perviousAreaM2, 100);
  assert.equal(DEFAULT_FLOOD_INPUTS.rainfallMmPerHour, 100);
  assert.equal(SURFACE_RUNOFF.roof, 0.9);
  assert.equal(SURFACE_RUNOFF.road, 0.85);
  assert.equal(SURFACE_RUNOFF.paving, 0.85);
  assert.equal(SURFACE_RUNOFF.water, 1);
  assert.equal(SURFACE_RUNOFF.grass, 0.15);
  assert.equal(RAINFALL_EVENTS["100yr"].mmPerHour, 200);
  const res = floodAnalysis(design);
  assert.equal(res.ok, true);
  assert.equal(res.catchments.totalAreaM2, 180);
  assert.equal(res.areaHa, 0.018);
  assert.equal(res.weightedC, 0.478);
  assert.equal(res.rainfallM3, 18);
  assert.equal(res.runoffM3, 8.6);
  assert.equal(res.peakFlowLps, 2.389);
  assert.equal(res.infiltrationLps, 0.333);
  assert.equal(res.drainRequiredLps, 2.056);
  assert.equal(res.drainCapacityLps, 10);
  assert.equal(res.pass, true);
  assert.equal(res.status, "ok");
  assert.deepEqual(res.errors, []);
});

test("drain capacity 15 passes with zero storage; capacity 2 is under-capacity with storage 1.4 and ponding 7.778 mm", () => {
  const design = syntheticCatchment();
  const a = floodAnalysis(design, { drainCapacityLps: 15 });
  assert.equal(a.ok, true);
  assert.equal(a.pass, true);
  assert.equal(a.storageM3, 0);
  assert.equal(a.pondingDepthMm, 0);
  assert.equal(a.status, "ok");
  const b = floodAnalysis(design, { drainCapacityLps: 2 });
  assert.equal(b.ok, true);
  assert.equal(b.pass, false);
  assert.equal(b.storageM3, 1.4);
  assert.equal(b.pondingDepthMm, 7.778);
  assert.equal(b.status, "under-capacity");
  assert.ok(b.warnings.length > 0);
  const s = floodSummary(design, { drainCapacityLps: 2 });
  assert.equal(s.ok, true);
  assert.equal(s.pass, false);
  assert.equal(s.peakFlowLps, 2.389);
  assert.equal(s.storageM3, 1.4);
  assert.equal(s.pondingDepthMm, 7.778);
  assert.equal(s.status, "under-capacity");
});

test("surfaceClass rules and catchments on demo design", async () => {
  assert.equal(surfaceClass({ type: "roof" }), "roof");
  assert.equal(surfaceClass({ type: "wall", material: "tile" }), "roof");
  assert.equal(surfaceClass({ material: "asphalt" }), "road");
  assert.equal(surfaceClass({ type: "road" }), "road");
  assert.equal(surfaceClass({ type: "floor" }), "paving");
  assert.equal(surfaceClass({ type: "asset", material: "water" }), "water");
  assert.equal(surfaceClass({ type: "asset", material: "grass" }), "grass");
  assert.equal(surfaceClass({ type: "wall", material: "brick" }), "other");
  assert.equal(surfaceClass({ type: "mep", material: "steel" }), "other");
  assert.equal(surfaceClass({ type: "temp", material: "wood" }), "other");
  assert.equal(surfaceClass(null), "other");
  const ignored = catchments({ elements: [
    { type: "sunlight", params: {}, solids: [box({ x: 0, y: 0, z: 0, w: 10000, d: 10000, h: 100 })] },
    { type: "label", params: { text: "A" }, solids: [box({ x: 0, y: 0, z: 0, w: 10000, d: 10000, h: 100 })] },
  ] });
  assert.equal(ignored.totalAreaM2, 0);
  const rt = new SelmRuntime({ name: "Flood Demo" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const c = catchments(rt.project.design);
  assert.ok(c.totalAreaM2 > 0, `totalAreaM2 ${c.totalAreaM2}`);
  assert.ok(c.weightedC > 0 && c.weightedC < 1, `weightedC ${c.weightedC}`);
  const res = floodAnalysis(rt.project.design);
  assert.equal(res.ok, true);
  assert.ok(res.runoffM3 > 0);
  assert.ok(res.peakFlowLps > 0);
  const grass = catchments({ elements: [{ type: "asset", material: "grass", solids: [box({ x: 0, y: 0, z: 0, w: 10000, d: 10000, h: 100 })] }] });
  assert.equal(grass.weightedC, 0.15);
  const asphalt = catchments({ elements: [{ type: "asset", material: "asphalt", solids: [box({ x: 0, y: 0, z: 0, w: 10000, d: 10000, h: 100 })] }] });
  assert.equal(asphalt.weightedC, 0.85);
  const paving = catchments({ elements: [{ type: "floor", material: "concrete", params: { polygon: [[0, 0], [10000, 0], [10000, 10000], [0, 10000]] } }] });
  assert.equal(paving.weightedC, 0.85);
});

test("validation: invalid rainfall/duration/capacity, unknown event and empty design return ok false with errors", () => {
  const design = syntheticCatchment();
  for (const bad of [0, -5, NaN]) {
    const r = floodAnalysis(design, { rainfallMmPerHour: bad });
    assert.equal(r.ok, false, `rainfall ${bad}`);
    assert.ok(r.errors.some((e) => /rainfallMmPerHour/.test(e)));
  }
  const badDur = floodAnalysis(design, { durationMin: 0 });
  assert.equal(badDur.ok, false);
  assert.ok(badDur.errors.some((e) => /durationMin/.test(e)));
  const badCap = floodAnalysis(design, { drainCapacityLps: -1 });
  assert.equal(badCap.ok, false);
  assert.ok(badCap.errors.some((e) => /drainCapacityLps/.test(e)));
  const badInf = floodAnalysis(design, { infiltrationMmPerHour: -1 });
  assert.equal(badInf.ok, false);
  assert.ok(badInf.errors.some((e) => /infiltrationMmPerHour/.test(e)));
  const badEvent = floodAnalysis(design, { event: "500yr" });
  assert.equal(badEvent.ok, false);
  assert.ok(badEvent.errors.some((e) => /Unknown rainfall event/.test(e)));
  const empty = floodAnalysis({ elements: [] });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.includes("No catchment area in design"));
  const event = floodAnalysis(design, { event: "100yr" });
  assert.equal(event.ok, true);
  assert.equal(event.inputs.rainfallMmPerHour, 200);
  assert.equal(event.inputs.durationMin, 60);
  assert.equal(event.rainfallM3, 36);
  assert.ok(event.peakFlowLps > floodAnalysis(design).peakFlowLps);
  const csv = floodToCSV(floodAnalysis(design, { drainCapacityLps: 2 }));
  assert.ok(csv.startsWith("surface,area_m2,runoff_coefficient,runoff_m3"));
  assert.ok(csv.includes('"TOTAL","180","0.478","8.6"'));
  assert.ok(csv.indexOf("roof") < csv.indexOf("road") && csv.indexOf("road") < csv.indexOf("grass"));
  assert.equal(csv, floodToCSV(floodAnalysis(design, { drainCapacityLps: 2 })));
});

test("tools selm.flood.analyze/report, web API, CSV and Basis markup", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-flood-"));
  const rt = new SelmRuntime({ name: "Flood Web", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const tool = await rt.runTool("selm.flood.analyze", { rainfallMmPerHour: 100, drainCapacityLps: 2 });
  assert.equal(tool.ok, true);
  for (const key of ["rainfallM3", "runoffM3", "weightedC", "peakFlowLps", "infiltrationLps", "drainRequiredLps", "storageM3", "pondingDepthMm", "status", "pass", "catchments", "inputs", "warnings", "errors"]) {
    assert.ok(key in tool, `missing field ${key}`);
  }
  const report = await rt.runTool("selm.flood.report", {});
  assert.equal(report.ok, true);
  assert.equal(report.results.length, 4);
  assert.deepEqual(report.results.map((r) => r.event), ["2yr", "5yr", "10yr", "100yr"]);
  assert.ok(report.worst);
  assert.ok(Array.isArray(report.failing));
  assert.ok(report.worst.peakFlowLps >= report.results[0].peakFlowLps);
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/flood?rainfallMmPerHour=100&drainCapacityLps=2`);
    assert.equal(res.status, 200);
    const json = await res.json();
    assert.equal(json.ok, true);
    assert.equal(typeof json.peakFlowLps, "number");
    assert.equal(json.pass, false);
    const invalid = await fetch(`${base}/api/flood?rainfallMmPerHour=0`);
    assert.equal(invalid.status, 400);
    const invalidJson = await invalid.json();
    assert.equal(invalidJson.ok, false);
    assert.ok(invalidJson.errors.length > 0);
    const summary = await fetch(`${base}/api/flood/summary`);
    assert.equal(summary.status, 200);
    const sum = await summary.json();
    assert.equal(sum.ok, true);
    assert.equal(typeof sum.peakFlowLps, "number");
    assert.ok("status" in sum);
    const csvRes = await fetch(`${base}/api/export/flood.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-disposition") || "").includes("selm-flood.csv"));
    const csv = await csvRes.text();
    assert.ok(csv.startsWith("surface,area_m2,runoff_coefficient,runoff_m3"));
    assert.ok(csv.includes("TOTAL"));
    const html = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(html.includes("m5-flood"));
    assert.ok(html.includes("btn-flood-analyze"));
    assert.ok(html.includes("Metode rasional statis"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("runFloodAnalysis"));
    assert.ok(appJs.includes("flood-rainfall"));
    const core = await fetch(`${base}/core/flood.js`);
    assert.equal(core.status, 200);
    const coreText = await core.text();
    assert.ok(coreText.includes("floodAnalysis"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
