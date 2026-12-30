import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  VIZ_DEFAULTS, VIZ_SCENES, vizSeries, buildDataViz, vizFrame, vizToSVG, vizToHTML, vizToJSON,
} from "../src/core/data-viz.js";

async function houseRuntime(name = "Viz Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-viz-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("vizSeries locks reviewer figures: phases, spend 13 points, EVM 5 points and peak day 11", async () => {
  const rt = await houseRuntime();
  const s = vizSeries(rt.ensureSchedule());
  assert.equal(s.durationDays, 120);
  assert.equal(s.startDate, "2026-01-05");
  assert.equal(s.endDate, "2026-05-05");
  assert.equal(s.totalCost, 48913200);
  assert.equal(s.days.length, 121);
  assert.equal(s.daily.length, 121);
  assert.equal(s.cumulative.length, 121);
  assert.equal(s.phases.length, 4);
  assert.deepEqual(s.phases.map((p) => p.id), ["sitework", "structure", "envelope", "fitout"]);
  assert.deepEqual(s.phases.map((p) => p.count), [5, 17, 0, 5]);
  assert.deepEqual(s.phases.map((p) => p.cost), [18000000, 30913200, 0, 0]);
  assert.deepEqual(s.phases.map((p) => [p.startDay, p.endDay]), [[0, 24], [18, 66], [60, 96], [90, 120]]);
  assert.deepEqual(s.phases.map((p) => p.color), ["#8b9bb0", "#d29922", "#4cc2ff", "#3fb950"]);
  assert.equal(s.spend.length, 13);
  assert.equal(s.spend[6].day, 60);
  assert.equal(s.spend[6].cost, 48403440);
  assert.equal(s.spend[7].day, 70);
  assert.equal(s.spend[7].cost, 48913200);
  assert.equal(s.evm.length, 5);
  assert.deepEqual(s.evm.map((r) => r.day), [0, 30, 60, 90, 120]);
  assert.equal(s.evm[1].pv, 24531223);
  assert.equal(s.evm[2].pv, 48403440);
  assert.equal(s.evm[3].pv, 48913200);
  assert.ok(s.evm.slice(1).every((r) => r.spi === 1 && r.cpi === 1 && r.ev === r.pv && r.ac === r.pv));
  assert.deepEqual(s.peak, { day: 11, cost: 1433700 });
  assert.equal(VIZ_DEFAULTS.FPS, 30);
  assert.equal(VIZ_DEFAULTS.SCENE_SECONDS, 4);
  assert.equal(VIZ_DEFAULTS.WIDTH, 1280);
  assert.equal(VIZ_DEFAULTS.HEIGHT, 720);
  assert.equal(VIZ_DEFAULTS.MARGIN, 64);
  assert.equal(VIZ_DEFAULTS.SAMPLE_DAYS, 10);
  assert.deepEqual(VIZ_DEFAULTS.EVM_DAYS, [0, 30, 60, 90, 120]);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildDataViz gives 360 frames, 12 seconds, 3 scenes and a deterministic 12-hex hash", async () => {
  const rt = await houseRuntime();
  const viz = buildDataViz(rt.ensureSchedule());
  assert.equal(viz.ok, true);
  assert.equal(viz.timeline.fps, 30);
  assert.equal(viz.timeline.sceneSeconds, 4);
  assert.equal(viz.timeline.totalSeconds, 12);
  assert.equal(viz.timeline.frames, 360);
  assert.equal(viz.timeline.sceneFrames, 120);
  assert.deepEqual(viz.timeline.scenes, [
    { id: "phases", title: "Cost by phase", startFrame: 0, endFrame: 119 },
    { id: "spend", title: "Cumulative spend", startFrame: 120, endFrame: 239 },
    { id: "evm", title: "PV / EV / AC", startFrame: 240, endFrame: 359 },
  ]);
  assert.equal(VIZ_SCENES.length, 3);
  assert.match(viz.meta.hash, /^[0-9a-f]{12}$/);
  assert.equal(viz.meta.totalCost, 48913200);
  const viz2 = buildDataViz(rt.ensureSchedule());
  assert.equal(viz.meta.hash, viz2.meta.hash);
  const json = vizToJSON(viz);
  assert.equal(json.meta.hash, viz.meta.hash);
  assert.equal(json.series.phases.length, 4);
  assert.deepEqual(buildDataViz({ elements: [] }), { ok: false, error: "No schedule elements" });
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("vizFrame maps 0..359 across the three scenes with deterministic local progress", async () => {
  const rt = await houseRuntime();
  const viz = buildDataViz(rt.ensureSchedule());
  assert.deepEqual(vizFrame(viz, 0), { scene: "phases", localFrame: 0, t: 0 });
  assert.equal(vizFrame(viz, 119).scene, "phases");
  assert.equal(vizFrame(viz, 119).t, 1);
  assert.equal(vizFrame(viz, 120).scene, "spend");
  assert.equal(vizFrame(viz, 120).localFrame, 0);
  assert.equal(vizFrame(viz, 239).scene, "spend");
  assert.equal(vizFrame(viz, 240).scene, "evm");
  assert.equal(vizFrame(viz, 359).scene, "evm");
  assert.equal(vizFrame(viz, 359).localFrame, 119);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("vizToSVG renders standalone 1280x720 frames: 4 phase bars with Rp labels and 13 spend curve points", async () => {
  const rt = await houseRuntime();
  const viz = buildDataViz(rt.ensureSchedule());
  const svg0 = vizToSVG(viz, { frame: 0 });
  assert.ok(svg0.includes('viewBox="0 0 1280 720"'));
  assert.ok(svg0.includes('data-scene="phases"'));
  assert.ok(svg0.includes('data-frame="0"'));
  assert.equal((svg0.match(/data-bar="/g) || []).length, 4);
  assert.ok(svg0.includes("Rp 18.000.000"));
  assert.ok(svg0.includes("Rp 30.913.200"));
  assert.ok(svg0.includes("Rp 0"));
  assert.ok(svg0.includes("5 elemen"));
  assert.ok(svg0.includes("17 elemen"));
  assert.ok(!svg0.includes("http://") && !svg0.includes("https://"));
  const svg180 = vizToSVG(viz, { frame: 180 });
  assert.ok(svg180.includes('data-scene="spend"'));
  assert.equal((svg180.match(/data-point="/g) || []).length, 13);
  assert.ok(svg180.includes('data-curve="cumulative"'));
  assert.ok(svg180.includes('data-daily="11"'));
  assert.ok(svg180.includes("Rp 48.913.200"));
  assert.ok(!svg180.includes("http://") && !svg180.includes("https://"));
  const svg300 = vizToSVG(viz, { frame: 300 });
  assert.ok(svg300.includes('data-scene="evm"'));
  assert.equal((svg300.match(/data-series="pv"/g) || []).length, 6);
  assert.equal((svg300.match(/data-series="ev"/g) || []).length, 6);
  assert.equal((svg300.match(/data-series="ac"/g) || []).length, 6);
  assert.ok(svg300.includes("SPI 1") && svg300.includes("CPI 1"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("vizToHTML is a standalone player with svg host, play/pause, slider, print keyframes and no external URL", async () => {
  const rt = await houseRuntime();
  const viz = buildDataViz(rt.ensureSchedule());
  const html = vizToHTML(viz);
  assert.ok(html.includes("<!DOCTYPE html>"));
  assert.ok(html.includes("<svg"));
  assert.ok(html.includes("Play") && html.includes("Pause"));
  assert.ok(html.includes('id="viz-slider"'));
  assert.ok(html.includes("@media print"));
  assert.ok(html.includes(viz.meta.hash));
  assert.ok(html.includes("360"));
  assert.ok(html.includes("setInterval"));
  assert.ok(!html.includes("http://") && !html.includes("https://"));
  assert.ok(!html.includes("<script src"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("data viz API, tools, UI markup and empty schedule 400", async () => {
  const rt = await houseRuntime("Viz Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/viz`);
    assert.equal(res.status, 200);
    const viz = await res.json();
    assert.equal(viz.ok, true);
    assert.equal(viz.timeline.frames, 360);
    assert.match(viz.meta.hash, /^[0-9a-f]{12}$/);
    const bad = await fetch(`${base}/api/viz/frame?frame=abc`);
    assert.equal(bad.status, 400);
    const bad2 = await fetch(`${base}/api/viz/frame?frame=999`);
    assert.equal(bad2.status, 400);
    const f0 = await fetch(`${base}/api/viz/frame?frame=0`);
    assert.equal(f0.status, 200);
    assert.ok((f0.headers.get("content-type") || "").includes("image/svg+xml"));
    const svg0 = await f0.text();
    assert.ok(svg0.includes('data-scene="phases"'));
    assert.ok(svg0.includes("Rp 18.000.000"));
    const f180 = await fetch(`${base}/api/viz/frame?frame=180`).then((r) => r.text());
    assert.ok(f180.includes('data-scene="spend"'));
    assert.equal((f180.match(/data-point="/g) || []).length, 13);
    const htmlRes = await fetch(`${base}/api/export/viz.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-data-viz.html"));
    const html = await htmlRes.text();
    assert.ok(html.includes("Play") && html.includes("@media print"));
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    const svgRes = await fetch(`${base}/api/export/viz.svg`);
    assert.equal(svgRes.status, 200);
    assert.ok((svgRes.headers.get("content-type") || "").includes("image/svg+xml"));
    assert.ok((svgRes.headers.get("content-disposition") || "").includes("selm-data-viz-frame-0.svg"));
    const svgExp = await svgRes.text();
    assert.ok(svgExp.includes('data-scene="phases"'));

    const tool = await rt.runTool("selm.viz.build", {});
    assert.equal(tool.ok, true);
    assert.equal(tool.frames, 360);
    assert.deepEqual(tool.scenes, ["phases", "spend", "evm"]);
    assert.match(tool.hash, /^[0-9a-f]{12}$/);
    await access(tool.path);
    const frameTool = await rt.runTool("selm.viz.frame", { frame: 240 });
    assert.equal(frameTool.ok, true);
    assert.equal(frameTool.scene, "evm");
    assert.ok(frameTool.svg.includes('data-scene="evm"'));
    assert.equal(frameTool.bytes, frameTool.svg.length);
    const badTool = await rt.runTool("selm.viz.frame", { frame: 999 });
    assert.equal(badTool.ok, false);
    const buildFrame = await rt.runTool("selm.viz.build", { frame: 180 });
    assert.equal(buildFrame.ok, true);
    assert.equal(buildFrame.scene, "spend");
    assert.equal((buildFrame.svg.match(/data-point="/g) || []).length, 13);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-viz"));
    assert.ok(pageHtml.includes("btn-viz-build"));
    assert.ok(pageHtml.includes("link-viz-html"));
    assert.ok(pageHtml.includes("viz-frame"));
    assert.ok(pageHtml.includes("viz-frame-slider"));
    assert.ok(pageHtml.includes("viz-summary"));
    assert.ok(pageHtml.includes("/api/export/viz.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadVizCard"));
    assert.ok(appJs.includes("drawVizFrame"));

    const empty = new SelmRuntime({ name: "Empty Viz Web", dataDir: await mkdtemp(join(tmpdir(), "selm-viz-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/viz`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No schedule elements");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
