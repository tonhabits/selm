import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildTakeoff } from "../src/core/takeoff.js";
import { buildSchedule } from "../src/core/schedule.js";
import {
  UPGRADE_PACKS, upgradeArea, upgradeCatalog, applyUpgrade, buildLanding, landingForRuntime,
  applyUpgradeForRuntime, landingToHTML,
} from "../src/core/landing.js";

async function houseRuntime(name = "Landing Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-landing-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("buildLanding returns ok:false with error on empty design", async () => {
  const empty = buildLanding({ elements: [] });
  assert.equal(empty.ok, false);
  assert.ok(empty.errors.includes("No elements in design"));
  assert.deepEqual(empty.sections, []);
  assert.deepEqual(empty.materials, []);
  const rt = new SelmRuntime({ name: "Empty", dataDir: await mkdtemp(join(tmpdir(), "selm-landing-")), sketchupUrl: "http://127.0.0.1:1" });
  const l = landingForRuntime(rt, {});
  assert.equal(l.ok, false);
  assert.ok(l.errors.includes("No elements in design"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("upgradeCatalog gives 4 packs with reviewer areas and prices", async () => {
  const rt = await houseRuntime();
  const takeoff = buildTakeoff(rt.project.design, rt.ensureSchedule());
  assert.equal(UPGRADE_PACKS.length, 4);
  const packs = upgradeCatalog(takeoff.quantities);
  assert.equal(packs.length, 4);
  assert.deepEqual(packs.map((p) => [p.id, p.areaM2, p.ratePerM2, p.priceIdr]), [
    ["floor-tile", 80, 180000, 14400000],
    ["floor-wood", 80, 320000, 25600000],
    ["wall-plaster", 171.74, 95000, 16315300],
    ["wall-wood", 171.74, 210000, 36065400],
  ]);
  assert.equal(upgradeArea(UPGRADE_PACKS[0], takeoff.quantities), 80);
  assert.equal(upgradeArea(UPGRADE_PACKS[2], takeoff.quantities), 171.74);
  assert.equal(upgradeArea({ type: "roof" }, takeoff.quantities), 0);
  assert.equal(takeoff.quantities.floorAreaM2, 80);
  assert.equal(takeoff.quantities.wallAreaNetM2, 171.74);
  assert.equal(takeoff.quantities.wallAreaGrossM2, 185.36);
  assert.equal(takeoff.quantities.roofAreaM2, 0);
  assert.equal(takeoff.totalCost, 48913200);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildLanding with all 4 packs selected matches totals and deterministic hash", async () => {
  const rt = await houseRuntime();
  const selected = ["floor-tile", "floor-wood", "wall-plaster", "wall-wood"];
  const a = landingForRuntime(rt, { selected });
  assert.equal(a.ok, true);
  assert.equal(a.sections.length, 5);
  assert.deepEqual(a.sections.map((s) => s.id), ["building", "unit", "materials", "upgrades", "step-inside"]);
  assert.equal(a.upgrades.packs.length, 4);
  assert.equal(a.upgrades.upgradesTotalIdr, 92380700);
  assert.equal(a.upgrades.baseTotalIdr, 48913200);
  assert.equal(a.upgrades.quotedTotalIdr, 141293900);
  assert.match(a.hash, /^[0-9a-f]{12}$/);
  const b = landingForRuntime(rt, { selected });
  assert.equal(a.hash, b.hash);
  assert.deepEqual(a.materials, [
    { name: "brick", usage: 17, color: "#b5651d" },
    { name: "concrete", usage: 5, color: "#9a9a9a" },
  ]);
  const building = a.sections.find((s) => s.id === "building").facts;
  assert.equal(building.elements, 27);
  assert.equal(building.materialsUsed, 2);
  const unit = a.sections.find((s) => s.id === "unit").facts;
  assert.deepEqual(unit, { floorAreaM2: 80, wallAreaNetM2: 171.74, wallAreaGrossM2: 185.36, roofAreaM2: 0 });
  const step = a.sections.find((s) => s.id === "step-inside").facts;
  assert.equal(step.anchor, "#viewer");
  assert.ok(/first-person/.test(step.note));
  const unknown = landingForRuntime(rt, { selected: ["nope", "floor-tile", "floor-tile"] });
  assert.deepEqual(unknown.upgrades.selected, ["floor-tile"]);
  assert.equal(unknown.upgrades.quotedTotalIdr, 48913200 + 14400000);
  assert.ok(a.warnings.some((w) => /PPN/.test(w)));
  const html = landingToHTML(a);
  assert.ok(html.includes("@media print"));
  assert.ok(!html.includes("http://") && !html.includes("https://"));
  assert.ok(!html.includes("<script src"));
  assert.equal((html.match(/class="upgrade-check"/g) || []).length, 4);
  assert.ok(html.includes("141.293.900"));
  assert.ok(html.includes("#viewer"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("applyUpgrade floor-tile changes floor material to tile and total 48.913.200 -> 60.913.200", async () => {
  const rt = await houseRuntime();
  const res = applyUpgrade(rt.project.design, "floor-tile");
  assert.equal(res.ok, true);
  assert.equal(res.elements, 5);
  assert.equal(res.material, "tile");
  assert.equal(res.id, "floor-tile");
  const schedule = buildSchedule(rt.project.design, { startDate: rt.ensureSchedule().startDate, durationDays: rt.ensureSchedule().durationDays, rates: rt.ensureSchedule().rates });
  const takeoff = buildTakeoff(rt.project.design, schedule);
  assert.equal(takeoff.totalCost, 60913200);
  assert.equal(takeoff.byMaterial.brick.count, 17);
  assert.equal(takeoff.byMaterial.brick.cost, 30913200);
  assert.equal(takeoff.byMaterial.brick.volumeM3, 25.761);
  assert.equal(takeoff.byMaterial.tile.count, 5);
  assert.equal(takeoff.byMaterial.tile.cost, 30000000);
  assert.equal(takeoff.byMaterial.tile.volumeM3, 12);
  assert.equal(takeoff.byMaterial.concrete, undefined);
  const landing = landingForRuntime(rt, {});
  assert.equal(landing.upgrades.baseTotalIdr, 60913200);
  assert.deepEqual(landing.materials, [
    { name: "brick", usage: 17, color: "#b5651d" },
    { name: "tile", usage: 5, color: "#c96f4a" },
  ]);
  const bad = applyUpgrade(rt.project.design, "nope");
  assert.equal(bad.ok, false);
  assert.equal(bad.elements, 0);
  const rt2 = await houseRuntime();
  const viaRuntime = applyUpgradeForRuntime(rt2, "floor-tile");
  assert.equal(viaRuntime.ok, true);
  assert.equal(rt2.ensureSchedule().totalCost, 60913200);
  await rm(rt.dataDir, { recursive: true, force: true });
  await rm(rt2.dataDir, { recursive: true, force: true });
});

test("landing API: /api/landing, export HTML, POST upgrade validation, empty 400, tools and UI markup", async () => {
  const rt = await houseRuntime("Landing Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/landing`);
    assert.equal(res.status, 200);
    const l = await res.json();
    assert.equal(l.ok, true);
    assert.equal(l.sections.length, 5);
    assert.equal(l.upgrades.packs.length, 4);
    assert.match(l.hash, /^[0-9a-f]{12}$/);
    const withSel = await fetch(`${base}/api/landing?selected=floor-tile,floor-wood,wall-plaster,wall-wood`).then((r) => r.json());
    assert.equal(withSel.upgrades.quotedTotalIdr, 141293900);
    const htmlRes = await fetch(`${base}/api/export/landing.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-landing.html"));
    const html = await htmlRes.text();
    assert.ok(html.includes("@media print"));
    assert.ok(html.includes("upgrade-check"));
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    assert.ok(!html.includes("<script src"));
    const bad = await fetch(`${base}/api/landing/upgrade`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "nope" }),
    });
    assert.equal(bad.status, 400);
    const badJson = await bad.json();
    assert.equal(badJson.ok, false);
    assert.ok(badJson.error);
    const good = await fetch(`${base}/api/landing/upgrade`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "floor-tile" }),
    });
    assert.equal(good.status, 200);
    const goodJson = await good.json();
    assert.equal(goodJson.ok, true);
    assert.equal(goodJson.applied.elements, 5);
    assert.equal(goodJson.upgrades.baseTotalIdr, 60913200);
    assert.deepEqual(goodJson.materials.map((m) => [m.name, m.usage]), [["brick", 17], ["tile", 5]]);
    const after = await fetch(`${base}/api/landing`).then((r) => r.json());
    assert.equal(after.upgrades.baseTotalIdr, 60913200);
    const tool = await rt.runTool("selm.landing.build", { selected: ["floor-wood"] });
    assert.equal(tool.ok, true);
    assert.equal(tool.upgrades.quotedTotalIdr, 60913200 + 25600000);
    const toolApply = await rt.runTool("selm.landing.apply", { id: "wall-wood" });
    assert.equal(toolApply.ok, true);
    assert.equal(toolApply.elements, 17);
    assert.equal(toolApply.landing.upgrades.baseTotalIdr > 60913200, true);
    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-landing"));
    assert.ok(pageHtml.includes("btn-landing-build"));
    assert.ok(pageHtml.includes("link-landing-html"));
    assert.ok(pageHtml.includes("/api/export/landing.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadLandingCard"));
    assert.ok(appJs.includes("buildLandingPage"));
    const empty = new SelmRuntime({ name: "Empty Web", dataDir: await mkdtemp(join(tmpdir(), "selm-landing-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/landing`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.ok(ej.errors.includes("No elements in design"));
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
