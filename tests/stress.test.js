import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  MATERIAL_PROPERTIES, sectionProps, analyzeBeam, analyzeColumn, analyzeElement, stressReport, stressToCSV,
} from "../src/core/stress.js";

function close(actual, expected, tol = 1e-3, label = "") {
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ${expected} got ${actual}`);
}

test("steel beam example: sigma 22.5 MPa, SF 12.222, deflection 3.375 mm", () => {
  const res = analyzeBeam({ span: 6000, width: 100, depth: 200, material: "steel", loadN: 10000, loadType: "point" });
  assert.equal(res.ok, true);
  assert.equal(res.kind, "beam");
  assert.equal(res.pass, true);
  close(res.section.I, 66666666.667, 1e-3, "I");
  close(res.section.S, 666666.667, 1e-3, "S");
  assert.equal(res.momentNmm, 15000000);
  assert.equal(res.stressMPa, 22.5);
  assert.equal(res.safetyFactor, 12.222);
  assert.equal(res.deflectionMm, 3.375);
  assert.equal(res.deflectionLimitMm, 16.667);
  close(res.deflectionRatio, 0.2025, 1e-3, "deflectionRatio");
  assert.equal(res.E, 200000);
  assert.equal(res.fy, 275);
  assert.deepEqual(res.errors, []);
  assert.deepEqual(res.warnings, []);
  const udl = analyzeBeam({ span: 6000, width: 100, depth: 200, material: "steel", loadN: 10000, loadType: "udl" });
  assert.equal(udl.ok, true);
  assert.equal(udl.momentNmm, 7500000);
  assert.equal(udl.stressMPa, 11.25);
  assert.equal(udl.safetyFactor, 24.444);
  assert.equal(udl.deflectionMm, 2.109);
  assert.equal(udl.pass, true);
});

test("steel column example: Euler Pcr 1827704.5 N, buckling 182.77, SF 275", () => {
  const res = analyzeColumn({ height: 3000, width: 100, depth: 100, material: "steel", loadN: 10000, kFactor: 1 });
  assert.equal(res.ok, true);
  assert.equal(res.kind, "column");
  assert.equal(res.pass, true);
  close(res.section.I, 8333333.333, 1e-3, "I");
  assert.equal(res.section.A, 10000);
  assert.equal(res.eulerLoadN, 1827704.5);
  assert.equal(res.bucklingFactor, 182.77);
  assert.equal(res.axialStressMPa, 1);
  assert.equal(res.safetyFactor, 275);
  assert.equal(MATERIAL_PROPERTIES.steel.E, 200000);
  assert.equal(MATERIAL_PROPERTIES.steel.fy, 275);
  assert.equal(MATERIAL_PROPERTIES.wood.E, 11000);
  assert.equal(MATERIAL_PROPERTIES.concrete.fy, 25);
});

test("failing beam, slender column and invalid inputs report errors clearly", () => {
  const beam = analyzeBeam({ span: 6000, width: 50, depth: 100, material: "steel", loadN: 50000, loadType: "point" });
  assert.equal(beam.ok, true);
  assert.ok(beam.safetyFactor < 1.5, `beam SF ${beam.safetyFactor}`);
  assert.equal(beam.pass, false);
  const col = analyzeColumn({ height: 12000, width: 50, depth: 50, material: "steel", loadN: 50000 });
  assert.equal(col.ok, true);
  assert.ok(col.bucklingFactor < 2, `column buckling ${col.bucklingFactor}`);
  assert.equal(col.pass, false);
  const neg = analyzeBeam({ span: -6000, width: 100, depth: 200, material: "steel", loadN: 10000 });
  assert.equal(neg.ok, false);
  assert.ok(neg.errors.length > 0);
  assert.ok(neg.errors.some((e) => /span/.test(e)));
  const zero = analyzeColumn({ height: 3000, width: 0, depth: 100, material: "steel", loadN: 10000 });
  assert.equal(zero.ok, false);
  assert.ok(zero.errors.some((e) => /width/.test(e)));
  const badType = analyzeBeam({ span: 6000, width: 100, depth: 200, material: "steel", loadN: 10000, loadType: "triangular" });
  assert.equal(badType.ok, false);
  const unknown = analyzeBeam({ span: 6000, width: 100, depth: 200, material: "unobtainium", loadN: 10000 });
  assert.equal(unknown.ok, true);
  assert.equal(unknown.material, "default");
  assert.equal(unknown.E, 11000);
  assert.equal(unknown.fy, 30);
  assert.ok(unknown.warnings.length > 0);
  assert.throws(() => sectionProps({ width: 0, depth: 100 }), /> 0/);
  const unsupported = analyzeElement({ type: "wall", params: {} });
  assert.equal(unsupported.ok, false);
  assert.ok(unsupported.errors[0].includes("Unsupported element type"));
});

test("selm.stress.analyze and selm.stress.report work on beam and column elements", async () => {
  const rt = new SelmRuntime({ name: "Stress Tools" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const column = rt.project.design.elements.find((e) => e.type === "column");
  assert.ok(column, "parametric design has a column");
  const colRes = await rt.runTool("selm.stress.analyze", { id: column.id, loadN: 10000 });
  assert.equal(colRes.ok, true);
  assert.equal(colRes.element.id, column.id);
  assert.equal(colRes.element.type, "column");
  assert.equal(colRes.kind, "column");
  assert.equal(typeof colRes.safetyFactor, "number");
  assert.equal(typeof colRes.bucklingFactor, "number");
  await rt.runTool("selm.house.layout", {
    beams: [{ start: [0, 0], end: [6000, 0], width: 100, depth: 200, z: 2500, material: "steel", name: "Stress Beam" }],
  });
  const beam = rt.project.design.elements.find((e) => e.type === "beam");
  assert.ok(beam, "layout adds beam");
  const beamRes = await rt.runTool("selm.stress.analyze", { id: beam.id, loadN: 10000, loadType: "point" });
  assert.equal(beamRes.ok, true);
  assert.equal(beamRes.element.type, "beam");
  assert.equal(beamRes.stressMPa, 22.5);
  assert.equal(beamRes.safetyFactor, 12.222);
  assert.equal(beamRes.deflectionMm, 3.375);
  assert.equal(beamRes.pass, true);
  const missing = await rt.runTool("selm.stress.analyze", { id: "nope" });
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.length > 0);
  const report = await rt.runTool("selm.stress.report", { loadN: 10000 });
  assert.equal(report.ok, true);
  assert.ok(Array.isArray(report.results));
  assert.ok(Array.isArray(report.failing));
  assert.equal(report.count, report.results.length);
  assert.ok(report.count >= 5, `results ${report.count}`);
  assert.ok(report.results.some((r) => r.element.id === beam.id));
  assert.ok(report.results.some((r) => r.element.id === column.id));
  const csv = stressToCSV(report.results);
  assert.ok(csv.startsWith("element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass"));
  assert.ok(csv.includes(beam.id));
});

test("web API /api/stress, /api/export/stress.csv and UI markup", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-stress-"));
  const rt = new SelmRuntime({ name: "Stress Web", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  await rt.runTool("selm.house.layout", {
    beams: [{ start: [0, 0], end: [6000, 0], width: 100, depth: 200, z: 2500, material: "steel", name: "API Beam" }],
  });
  const beam = rt.project.design.elements.find((e) => e.type === "beam");
  const column = rt.project.design.elements.find((e) => e.type === "column");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const get = await fetch(`${base}/api/stress?id=${encodeURIComponent(beam.id)}&loadN=10000`);
    assert.equal(get.status, 200);
    const getJson = await get.json();
    assert.equal(getJson.ok, true);
    assert.equal(getJson.stressMPa, 22.5);
    assert.equal(getJson.safetyFactor, 12.222);
    assert.equal(getJson.deflectionMm, 3.375);
    assert.equal(getJson.pass, true);
    assert.equal(getJson.element.id, beam.id);
    const getCol = await fetch(`${base}/api/stress?id=${encodeURIComponent(column.id)}&loadN=10000&kFactor=1`);
    assert.equal(getCol.status, 200);
    const colJson = await getCol.json();
    assert.equal(colJson.kind, "column");
    assert.equal(typeof colJson.bucklingFactor, "number");
    const missing = await fetch(`${base}/api/stress?id=does-not-exist&loadN=10000`);
    assert.equal(missing.status, 404);
    const post = await fetch(`${base}/api/stress`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: beam.id, loadN: 10000 }),
    });
    assert.equal(post.status, 200);
    const postJson = await post.json();
    assert.equal(postJson.ok, true);
    assert.equal(postJson.pass, true);
    const postMissing = await fetch(`${base}/api/stress`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "nope", loadN: 10000 }),
    });
    assert.equal(postMissing.status, 404);
    const csvRes = await fetch(`${base}/api/export/stress.csv`);
    assert.equal(csvRes.status, 200);
    const csv = await csvRes.text();
    assert.ok(csv.startsWith("element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass"));
    assert.ok(csv.includes(beam.id));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("btn-stress-test"));
    assert.ok(appJs.includes("Stress test"));
    assert.ok(appJs.includes("stress-result"));
    const core = await fetch(`${base}/core/stress.js`);
    assert.equal(core.status, 200);
    const coreText = await core.text();
    assert.ok(coreText.includes("analyzeBeam"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
