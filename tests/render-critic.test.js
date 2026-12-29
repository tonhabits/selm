import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  CRITIC_THRESHOLDS, roomsFromDesign, openingsFromDesign, critiqueRoom, critiqueDesign,
  criticRounds, criticToCSV, criticToHTML,
} from "../src/core/render-critic.js";

async function houseRuntime(name = "Critic Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-critic-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("roomsFromDesign gives 5 demo rooms with reviewer areas; design without floor has no rooms", async () => {
  const rt = await houseRuntime();
  const rooms = roomsFromDesign(rt.project.design);
  assert.equal(rooms.length, 5);
  assert.deepEqual(rooms.map((r) => r.name), ["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1"]);
  assert.deepEqual(rooms.map((r) => r.roomName), ["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1"]);
  const expected = [26.91, 19.49, 13.78, 13.78, 6.05];
  rooms.forEach((r, i) => {
    assert.ok(Math.abs(r.areaM2 - expected[i]) <= 0.01, `${r.name} area ${r.areaM2}`);
    assert.ok(r.polygon.length >= 4);
    assert.ok(r.id);
    assert.ok(r.centroid && Number.isFinite(r.centroid.x));
  });
  assert.deepEqual(rooms.map((r) => [r.bbox.w, r.bbox.d, r.aspectRatio]), [
    [5800, 4640, 1.25],
    [5800, 3360, 1.73],
    [4200, 3280, 1.28],
    [4200, 3280, 1.28],
    [4200, 1440, 2.92],
  ]);
  assert.equal(CRITIC_THRESHOLDS.MIN_AREA_M2, 4);
  assert.equal(CRITIC_THRESHOLDS.MAX_ASPECT, 3.0);
  assert.equal(CRITIC_THRESHOLDS.MIN_SUNLIGHT_HOURS, 2.0);
  assert.equal(CRITIC_THRESHOLDS.OPENING_TOLERANCE_MM, 150);
  assert.equal(CRITIC_THRESHOLDS.MAX_ROUNDS, 3);
  const noFloor = critiqueDesign({ elements: [{ type: "wall", name: "W", params: { start: [0, 0], end: [1000, 0], openings: [] } }] });
  assert.deepEqual(noFloor, { ok: false, error: "No rooms in design" });
  const empty = critiqueDesign({ elements: [] });
  assert.deepEqual(empty, { ok: false, error: "No rooms in design" });
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("critiqueDesign scores, verdicts, problems and summary match reviewer reference", async () => {
  const rt = await houseRuntime();
  const res = critiqueDesign(rt.project.design, {});
  assert.equal(res.ok, true);
  assert.equal(res.verdict, "NO");
  assert.equal(res.score, 76);
  assert.equal(res.summary.rooms, 5);
  assert.equal(res.summary.noRooms, 3);
  assert.equal(res.summary.avgScore, 76);
  assert.equal(res.summary.critical, 3);
  const byName = Object.fromEntries(res.rooms.map((r) => [r.name, r]));
  assert.equal(byName.living.areaM2, 26.91);
  assert.equal(byName.living.aspectRatio, 1.25);
  assert.equal(byName.living.sunAvgHours, 3.38);
  assert.equal(byName.living.sunlightSamples, 30);
  assert.deepEqual(byName.living.openings, { door: 3, window: 2, total: 5 });
  assert.equal(byName.living.score, 95);
  assert.equal(byName.living.verdict, "YES");
  assert.deepEqual(byName.living.problems, []);
  assert.equal(byName.kitchen.areaM2, 19.49);
  assert.equal(byName.kitchen.aspectRatio, 1.73);
  assert.equal(byName.kitchen.sunAvgHours, 1.83);
  assert.equal(byName.kitchen.sunlightSamples, 18);
  assert.deepEqual(byName.kitchen.openings, { door: 2, window: 1, total: 3 });
  assert.equal(byName.kitchen.score, 81);
  assert.equal(byName.kitchen.verdict, "NO");
  assert.deepEqual(byName.kitchen.problems.map((p) => p.code), ["DARK_ROOM"]);
  assert.equal(byName.bedroom_1.areaM2, 13.78);
  assert.equal(byName.bedroom_1.aspectRatio, 1.28);
  assert.equal(byName.bedroom_1.sunAvgHours, 2.79);
  assert.equal(byName.bedroom_1.sunlightSamples, 12);
  assert.deepEqual(byName.bedroom_1.openings, { door: 1, window: 1, total: 2 });
  assert.equal(byName.bedroom_1.score, 89);
  assert.equal(byName.bedroom_1.verdict, "YES");
  assert.deepEqual(byName.bedroom_1.problems, []);
  assert.equal(byName.bedroom_2.areaM2, 13.78);
  assert.equal(byName.bedroom_2.aspectRatio, 1.28);
  assert.equal(byName.bedroom_2.sunAvgHours, 2.06);
  assert.equal(byName.bedroom_2.sunlightSamples, 16);
  assert.deepEqual(byName.bedroom_2.openings, { door: 0, window: 0, total: 0 });
  assert.equal(byName.bedroom_2.score, 63);
  assert.equal(byName.bedroom_2.verdict, "NO");
  assert.deepEqual(byName.bedroom_2.problems.map((p) => p.code), ["NO_OPENING"]);
  assert.equal(byName.bathroom_1.areaM2, 6.05);
  assert.equal(byName.bathroom_1.aspectRatio, 2.92);
  assert.equal(byName.bathroom_1.sunAvgHours, 0);
  assert.equal(byName.bathroom_1.sunlightSamples, 4);
  assert.deepEqual(byName.bathroom_1.openings, { door: 1, window: 0, total: 1 });
  assert.equal(byName.bathroom_1.score, 50);
  assert.equal(byName.bathroom_1.verdict, "NO");
  assert.deepEqual(byName.bathroom_1.problems.map((p) => p.code), ["DARK_ROOM"]);
  assert.deepEqual(res.problems.map((p) => [p.room, p.code, p.severity]), [
    ["kitchen", "DARK_ROOM", "critical"],
    ["bedroom_2", "NO_OPENING", "critical"],
    ["bathroom_1", "DARK_ROOM", "critical"],
  ]);
  assert.equal(res.totals.areaM2, 80);
  assert.equal(res.totals.openings, 8);
  const single = critiqueRoom(roomsFromDesign(rt.project.design)[0], {
    sunlight: res.rooms[0].sunlightSamples ? { points: [] } : { points: [] },
    openings: [],
    labels: [],
  });
  assert.equal(single.verdict, "NO");
  assert.ok(single.problems.some((p) => p.code === "NO_OPENING"));
  assert.ok(single.problems.some((p) => p.code === "NO_LABEL"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("openingsFromDesign gives 8 openings with reviewer positions", async () => {
  const rt = await houseRuntime();
  const ops = openingsFromDesign(rt.project.design);
  assert.equal(ops.length, 8);
  assert.equal(ops.filter((o) => o.kind === "door").length, 4);
  assert.equal(ops.filter((o) => o.kind === "window").length, 4);
  assert.deepEqual(ops.map((o) => [o.kind, o.x, o.y, o.wall]), [
    ["door", 1450, 0, "Wall 1"],
    ["window", 4060, 0, "Wall 1"],
    ["door", 5800, 1640, "Wall 2"],
    ["door", 2900, 4640, "Wall 3"],
    ["window", 0, 2320, "Wall 4"],
    ["door", 5800, 7280, "Wall 5"],
    ["window", 2900, 8000, "Wall 6"],
    ["window", 10000, 1640, "Wall 9"],
  ]);
  assert.ok(ops.every((o) => o.wallId));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("criticRounds is deterministic 0..3 and CSV/HTML report are standalone", async () => {
  const rt = await houseRuntime();
  const a = criticRounds(rt.project.design, { rounds: 3 });
  const b = criticRounds(rt.project.design, { rounds: 3 });
  assert.equal(a.ok, true);
  assert.equal(a.rounds.length, 4);
  assert.deepEqual(a.rounds.map((r) => r.round), [0, 1, 2, 3]);
  assert.deepEqual(a.rounds.map((r) => r.score), [76, 76, 76, 76]);
  assert.deepEqual(a.rounds.map((r) => r.verdict), ["NO", "NO", "NO", "NO"]);
  assert.deepEqual(a.rounds, b.rounds);
  assert.equal(a.final.round, 3);
  assert.equal(a.final.score, 76);
  const csv = criticToCSV(a.final);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 7);
  assert.equal(lines[0], "room,area_m2,aspect_ratio,sun_avg_hours,openings,score,verdict,problems");
  assert.equal(lines[0].split(",").length, 8);
  assert.ok(lines[1].startsWith("living,26.91,1.25,3.38,5,95,YES,"));
  assert.ok(lines[2].includes("DARK_ROOM"));
  assert.ok(lines[4].includes("NO_OPENING"));
  assert.ok(lines[6].startsWith("TOTAL,80,"));
  assert.ok(lines[6].includes(",76,NO,"));
  const html = criticToHTML(a.final);
  assert.ok(html.includes("<style>"));
  assert.ok(html.includes("@media print"));
  assert.ok(!html.includes("http://") && !html.includes("https://"));
  assert.ok(!html.includes("<script src"));
  assert.ok(html.includes("<svg"));
  assert.ok(html.includes("DARK_ROOM"));
  assert.ok(html.includes("NO_OPENING"));
  assert.ok(html.includes("bukan"));
  assert.ok(html.includes("foto-realisme"));
  assert.ok(html.includes("76"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("critic API: /api/critic, 404 unknown room, 400 invalid rounds, exports, tools and UI markup", async () => {
  const rt = await houseRuntime("Critic Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/critic`);
    assert.equal(res.status, 200);
    const c = await res.json();
    assert.equal(c.ok, true);
    assert.equal(c.verdict, "NO");
    assert.equal(c.score, 76);
    assert.equal(c.rooms.length, 5);
    const livingId = c.rooms.find((r) => r.name === "living").id;
    const one = await fetch(`${base}/api/critic?room=living`);
    assert.equal(one.status, 200);
    const oneJson = await one.json();
    assert.equal(oneJson.rooms.length, 1);
    assert.equal(oneJson.rooms[0].name, "living");
    assert.equal(oneJson.rooms[0].score, 95);
    assert.equal(oneJson.room.name, "living");
    const byId = await fetch(`${base}/api/critic?room=${encodeURIComponent(livingId)}`);
    assert.equal(byId.status, 200);
    const missing = await fetch(`${base}/api/critic?room=nope`);
    assert.equal(missing.status, 404);
    const missingJson = await missing.json();
    assert.equal(missingJson.ok, false);
    assert.ok(missingJson.errors.length > 0);
    const badRounds = await fetch(`${base}/api/critic?rounds=abc`);
    assert.equal(badRounds.status, 400);
    const badRoundsJson = await badRounds.json();
    assert.equal(badRoundsJson.ok, false);
    assert.ok(badRoundsJson.errors.length > 0);
    const tooMany = await fetch(`${base}/api/critic?rounds=9`);
    assert.equal(tooMany.status, 400);
    const rounds = await fetch(`${base}/api/critic?rounds=3`).then((r) => r.json());
    assert.equal(rounds.rounds.length, 4);
    assert.equal(rounds.score, 76);
    const csvRes = await fetch(`${base}/api/export/critic.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").includes("text/csv"));
    assert.ok((csvRes.headers.get("content-disposition") || "").includes("selm-critic.csv"));
    const csv = await csvRes.text();
    assert.equal(csv.trim().split("\n").length, 7);
    assert.ok(csv.includes("DARK_ROOM"));
    const htmlRes = await fetch(`${base}/api/export/critic.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-critic.html"));
    const html = await htmlRes.text();
    assert.ok(html.includes("@media print"));
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    assert.ok(!html.includes("<script src"));
    const tool = await rt.runTool("selm.critic.report", {});
    assert.equal(tool.ok, true);
    assert.equal(tool.score, 76);
    const toolOne = await rt.runTool("selm.critic.run", { id: "kitchen" });
    assert.equal(toolOne.ok, true);
    assert.equal(toolOne.rooms.length, 1);
    assert.equal(toolOne.rooms[0].name, "kitchen");
    assert.deepEqual(toolOne.problems.map((p) => p.code), ["DARK_ROOM"]);
    const toolRounds = await rt.runTool("selm.critic.run", { rounds: 2 });
    assert.equal(toolRounds.ok, true);
    assert.equal(toolRounds.rounds.length, 3);
    const toolUnknown = await rt.runTool("selm.critic.run", { id: "nope" });
    assert.equal(toolUnknown.ok, false);
    const toolBadRounds = await rt.runTool("selm.critic.run", { rounds: 9 });
    assert.equal(toolBadRounds.ok, false);
    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-critic"));
    assert.ok(pageHtml.includes("btn-critic-run"));
    assert.ok(pageHtml.includes("link-critic-csv"));
    assert.ok(pageHtml.includes("link-critic-html"));
    assert.ok(pageHtml.includes("/api/export/critic.csv"));
    assert.ok(pageHtml.includes("/api/export/critic.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadCriticCard"));
    assert.ok(appJs.includes("runCriticReport"));
    const empty = new SelmRuntime({ name: "Empty Web", dataDir: await mkdtemp(join(tmpdir(), "selm-critic-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/critic`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No rooms in design");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
