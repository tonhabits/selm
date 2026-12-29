import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { designSummary } from "../src/core/design-graph.js";
import { verifyDesign } from "../src/core/verify.js";
import { buildTakeoff } from "../src/core/takeoff.js";
import { buildEarnedValue } from "../src/core/earned-value.js";
import {
  SCENE_SECONDS, BRIEFING_SCENES, gatePass, buildBriefing, briefingForRuntime, gatePassForRuntime,
  briefingToSRT, briefingToHTML,
} from "../src/core/driver-briefing.js";

async function houseRuntime(name = "Briefing Demo", withTemp = true) {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-brief-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  if (withTemp) await rt.runTool("selm.temp.auto", {});
  return rt;
}

function tempFromRuntime(rt) {
  const schedule = rt.ensureSchedule();
  return rt.project.design.elements
    .filter((e) => e.type === "temp")
    .map((el) => {
      const se = schedule.elements.find((s) => s.id === el.id) || {};
      return { ...el, startDay: se.startDay, endDay: se.endDay, cost: se.cost, phase: se.phase };
    });
}

test("buildBriefing returns ok:false with error on empty design", async () => {
  const rt = new SelmRuntime({ name: "Empty", dataDir: await mkdtemp(join(tmpdir(), "selm-brief-")), sketchupUrl: "http://127.0.0.1:1" });
  const b = buildBriefing(rt.ensureSchedule(), {});
  assert.equal(b.ok, false);
  assert.ok(b.errors.includes("No elements in design"));
  assert.equal(b.scenes.length, 0);
  assert.equal(b.gatePass, null);
  const direct = buildBriefing({ elements: [], phases: [], totalCost: 0, durationDays: 0 });
  assert.equal(direct.ok, false);
  assert.ok(direct.errors.includes("No elements in design"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildBriefing has 8 scenes x 5s with contiguous timing and reviewer reference numbers", async () => {
  const rt = await houseRuntime();
  const b = briefingForRuntime(rt, {});
  assert.equal(SCENE_SECONDS, 5);
  assert.equal(BRIEFING_SCENES.length, 8);
  assert.equal(b.ok, true);
  assert.equal(b.durationSec, 40);
  assert.equal(b.sceneSeconds, 5);
  assert.equal(b.scenes.length, 8);
  assert.deepEqual(b.scenes.map((s) => s.id), BRIEFING_SCENES);
  b.scenes.forEach((s, i) => {
    assert.equal(s.index, i);
    assert.equal(s.startSec, i * 5);
    assert.equal(s.endSec, (i + 1) * 5);
    assert.ok(s.narration.length > 0);
  });
  assert.match(b.hash, /^[0-9a-f]{12}$/);
  const again = briefingForRuntime(rt, {});
  assert.equal(again.hash, b.hash);
  const byId = Object.fromEntries(b.scenes.map((s) => [s.id, s]));
  assert.equal(byId.site.facts.elements, 33);
  assert.equal(byId.site.facts.solids, 84);
  assert.equal(byId.site.facts.triangles, 1008);
  assert.equal(byId.site.facts.floorAreaM2, 80);
  assert.equal(byId.site.facts.wallLengthM, 66.2);
  assert.deepEqual(byId.site.facts.bounds, { wMm: 10150, dMm: 22150, hMm: 6950, min: [-75, -12075, -150], max: [10075, 10075, 6800] });
  assert.equal(byId.programme.facts.startDate, "2026-01-05");
  assert.equal(byId.programme.facts.durationDays, 120);
  assert.equal(byId.programme.facts.endDate, "2026-05-05");
  const ph = Object.fromEntries(byId.programme.facts.phases.map((p) => [p.id, p]));
  assert.deepEqual([ph.sitework.count, ph.sitework.startDay, ph.sitework.endDay, ph.sitework.cost], [11, 0, 22, 2131777500]);
  assert.deepEqual([ph.structure.count, ph.structure.startDay, ph.structure.endDay, ph.structure.cost], [17, 18, 64, 30913200]);
  assert.deepEqual([ph.envelope.count, ph.envelope.startDay, ph.envelope.endDay], [0, null, null]);
  assert.deepEqual([ph.fitout.count, ph.fitout.startDay, ph.fitout.endDay, ph.fitout.cost], [5, 90, 116, 0]);
  assert.ok(byId.programme.narration.includes("Envelope —"));
  assert.equal(byId.setup.facts.count, 6);
  const temps = byId.setup.facts.temp;
  assert.deepEqual(temps.map((t) => [t.name, t.kind, t.startDay, t.endDay, t.cost]), [
    ["Site hoarding", "hoarding", 8, 15, 6090000],
    ["Site tower crane", "crane", 9, 16, 27165000],
    ["Site store", "store", 11, 18, 1036800000],
    ["Site toilet", "toilet", 12, 19, 1036800000],
    ["Scaffold front", "scaffold", 14, 21, 3461250],
    ["Scaffold rear", "scaffold", 15, 22, 3461250],
  ]);
  assert.equal(byId.structure.facts.rows, 17);
  assert.equal(byId.structure.facts.startDay, 18);
  assert.equal(byId.structure.facts.endDay, 64);
  assert.deepEqual(byId.structure.facts.quantities, {
    concreteM3: 12, brickPieces: 10306, wallAreaGrossM2: 185.36, wallAreaNetM2: 171.74,
    woodM3: 1.015, steelM3: 70.256, tempCount: 6,
  });
  assert.equal(byId.cost.facts.totalCost, 2162690700);
  assert.deepEqual(byId.cost.facts.packages.map((p) => [p.id, p.bac, p.pct]), [
    ["site", 2113777500, 97.74], ["facade", 30913200, 1.43], ["groundworks", 18000000, 0.83],
  ]);
  assert.equal(byId.evm.facts.day, 60);
  assert.equal(byId.evm.facts.date, "2026-03-06");
  assert.equal(byId.evm.facts.bac, 2162690700);
  assert.equal(byId.evm.facts.pv, 2162180940);
  assert.equal(byId.evm.facts.ev, 2162180940);
  assert.equal(byId.evm.facts.ac, 2162180940);
  assert.equal(byId.evm.facts.spi, 1);
  assert.equal(byId.evm.facts.cpi, 1);
  assert.equal(byId.evm.facts.etc, 509760);
  assert.equal(byId.evm.facts.tcpi, 1);
  assert.deepEqual(byId.close.facts.warnings, [
    "Temporary works outside site bounds: Site tower crane",
    "Temporary works outside site bounds: Site store",
    "Temporary works outside site bounds: Site toilet",
  ]);
  assert.equal(byId.close.facts.hash, b.hash);
  assert.ok(byId.close.narration.includes(b.hash));
  assert.ok(b.warnings.length >= 3);
  assert.ok(b.honestyNotes.some((n) => /MP4/.test(n)));
  assert.ok(b.honestyNotes.some((n) => /TTS/.test(n)));
  assert.ok(b.honestyNotes.some((n) => /read-only/.test(n)));
  const lastDay = briefingForRuntime(rt, { day: null });
  assert.equal(lastDay.scenes.find((s) => s.id === "evm").facts.day, 120);
  assert.equal(lastDay.scenes.find((s) => s.id === "evm").facts.etc, 0);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("gatePass derives access, lift, facilities, PPE and deterministic ref", async () => {
  const rt = await houseRuntime("752 Demo");
  const schedule = rt.ensureSchedule();
  const temp = tempFromRuntime(rt);
  const bounds = designSummary(rt.project.design).bounds;
  const gp = gatePass({ projectName: "752 Demo", schedule, temp, bounds });
  assert.equal(gp.title, "Site gate pass");
  assert.equal(gp.projectName, "752 Demo");
  assert.deepEqual(gp.extents, { wMm: 10150, dMm: 22150, hMm: 6950 });
  assert.deepEqual(gp.access, { startDay: 8, endDay: 15, startDate: "2026-01-13", endDate: "2026-01-20" });
  assert.deepEqual(gp.lift, { startDay: 9, endDay: 16, craneHeightMm: 6950, craneCost: 27165000 });
  assert.deepEqual(gp.facilities, [
    { name: "Site store", startDay: 11, endDay: 18 },
    { name: "Site toilet", startDay: 12, endDay: 19 },
    { name: "Scaffold front", startDay: 14, endDay: 21 },
    { name: "Scaffold rear", startDay: 15, endDay: 22 },
  ]);
  assert.deepEqual(gp.ppe, ["helmet", "vest", "boots", "glasses", "gloves"]);
  assert.match(gp.ref, /^[0-9a-f]{12}$/);
  const gp2 = gatePass({ projectName: "752 Demo", schedule, temp, bounds });
  assert.equal(gp2.ref, gp.ref);
  const rtPass = gatePassForRuntime(rt, {});
  assert.equal(rtPass.ref, gp.ref);
  const b = buildBriefing(schedule, {
    takeoff: buildTakeoff(rt.project.design, schedule),
    temp,
    bounds,
    design: rt.project.design,
    earnedValue: buildEarnedValue(schedule, { day: 60 }),
    projectName: "752 Demo",
  });
  assert.equal(b.gatePass.ref, gp.ref);
  assert.equal(b.gatePass.extents.wMm, 10150);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("briefingToSRT has 8 cues and briefingToHTML is standalone with print CSS", async () => {
  const rt = await houseRuntime();
  const b = briefingForRuntime(rt, {});
  const srt = briefingToSRT(b);
  assert.equal((srt.match(/-->/g) || []).length, 8);
  assert.ok(srt.includes("00:00:00,000 --> 00:00:05,000"));
  assert.ok(srt.includes("00:00:35,000 --> 00:00:40,000"));
  assert.ok(srt.startsWith("1\n00:00:00,000 --> 00:00:05,000\n"));
  const html = briefingToHTML(b);
  assert.ok(html.includes("<style>"));
  assert.ok(html.includes("@media print"));
  assert.ok(html.includes("page-break-after"));
  assert.ok(!html.includes("http://") && !html.includes("https://"), "briefing HTML must not reference external URLs");
  assert.ok(!html.includes("<script src"));
  assert.equal((html.match(/data-scene="/g) || []).length, 8);
  for (const id of BRIEFING_SCENES) assert.ok(html.includes(`data-scene="${id}"`), `missing scene ${id}`);
  assert.ok(html.includes("Prev") && html.includes("Next"));
  assert.ok(html.includes("ArrowLeft") && html.includes("ArrowRight"));
  assert.ok(html.includes("speechSynthesis"));
  assert.ok(html.includes("btn-print"));
  assert.ok(html.includes(b.hash));
  assert.ok(html.includes(b.gatePass.ref));
  assert.ok(html.includes("2.162.690.700"));
  assert.ok(html.includes("bukan dokumen legal"));
  assert.ok(html.includes("<svg"));
  assert.ok(html.includes("@keyframes"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("briefing API: /api/briefing, exports, gatepass, empty 400, tools and UI markup", async () => {
  const rt = await houseRuntime("Briefing Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const bRes = await fetch(`${base}/api/briefing`);
    assert.equal(bRes.status, 200);
    const b = await bRes.json();
    assert.equal(b.ok, true);
    assert.equal(b.durationSec, 40);
    assert.equal(b.scenes.length, 8);
    assert.match(b.hash, /^[0-9a-f]{12}$/);
    assert.equal(b.gatePass.ref, gatePassForRuntime(rt, {}).ref);
    const gpRes = await fetch(`${base}/api/briefing/gatepass`);
    assert.equal(gpRes.status, 200);
    const gp = await gpRes.json();
    assert.equal(gp.access.startDay, 8);
    assert.equal(gp.lift.startDay, 9);
    assert.equal(gp.facilities.length, 4);
    const htmlRes = await fetch(`${base}/api/export/briefing.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-briefing.html"));
    const html = await htmlRes.text();
    assert.ok(html.includes("@media print"));
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    const srtRes = await fetch(`${base}/api/export/briefing.srt`);
    assert.equal(srtRes.status, 200);
    assert.ok((srtRes.headers.get("content-type") || "").includes("text/plain"));
    assert.ok((srtRes.headers.get("content-disposition") || "").includes("selm-briefing.srt"));
    const srt = await srtRes.text();
    assert.equal((srt.match(/-->/g) || []).length, 8);
    assert.ok(srt.includes("00:00:35,000 --> 00:00:40,000"));
    const tool = await rt.runTool("selm.briefing.build", { day: 60 });
    assert.equal(tool.ok, true);
    assert.equal(tool.scenes.length, 8);
    const gpTool = await rt.runTool("selm.briefing.gatepass", {});
    assert.equal(gpTool.ref, gp.ref);
    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-briefing"));
    assert.ok(pageHtml.includes("btn-briefing-build"));
    assert.ok(pageHtml.includes("link-briefing-html"));
    assert.ok(pageHtml.includes("link-briefing-srt"));
    assert.ok(pageHtml.includes("/api/export/briefing.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadBriefingCard"));
    assert.ok(appJs.includes("buildBriefing"));
    const empty = new SelmRuntime({ name: "Empty Web", dataDir: await mkdtemp(join(tmpdir(), "selm-brief-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const res = await fetch(`http://127.0.0.1:${s2.port}/api/briefing`);
      assert.equal(res.status, 400);
      const json = await res.json();
      assert.equal(json.ok, false);
      assert.ok(json.errors.includes("No elements in design"));
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
    assert.equal(verifyDesign(rt.project.design).warnings.length, 3);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
