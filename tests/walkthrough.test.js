import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  WALK_DEFAULTS, walkSegments, walkRooms, buildWalkthrough, castRay, castRays, roomAt, walkthroughToHTML,
} from "../src/core/walkthrough.js";

async function houseRuntime(name = "Walk Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-walk-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("walkSegments gives 66 segments = 50 wall + 8 door + 8 window with openings on both sides", async () => {
  const rt = await houseRuntime();
  const segs = walkSegments(rt.project.design);
  assert.equal(segs.length, 66);
  const counts = segs.reduce((acc, s) => { acc[s.kind] = (acc[s.kind] || 0) + 1; return acc; }, {});
  assert.deepEqual(counts, { wall: 50, door: 8, window: 8 });
  const doors = segs.filter((s) => s.kind === "door");
  const windows = segs.filter((s) => s.kind === "window");
  assert.equal(doors.length, 8);
  assert.equal(windows.length, 8);
  for (const group of [doors, windows]) {
    const perWall = {};
    for (const s of group) perWall[s.wallId] = (perWall[s.wallId] || 0) + 1;
    assert.ok(Object.values(perWall).every((n) => n === 2), "each opening appears on both wall sides");
  }
  const doorWalls = new Set(doors.map((d) => d.wall));
  assert.deepEqual([...doorWalls].sort(), ["Wall 1", "Wall 2", "Wall 3", "Wall 5"]);
  assert.ok(segs.every((s) => s.height === 2800));
  assert.ok(doors.every((s) => s.solid === false));
  assert.ok(windows.every((s) => s.solid === true));
  assert.ok(segs.filter((s) => s.kind === "wall").every((s) => s.solid === true));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("walkRooms gives 5 named rooms with reviewer areas and centroids", async () => {
  const rt = await houseRuntime();
  const rooms = walkRooms(rt.project.design);
  assert.equal(rooms.length, 5);
  assert.deepEqual(rooms.map((r) => r.name), ["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1"]);
  const expected = [26.91, 19.49, 13.78, 13.78, 6.05];
  rooms.forEach((r, i) => assert.ok(Math.abs(r.areaM2 - expected[i]) <= 0.01, `${r.name} ${r.areaM2}`));
  assert.deepEqual(rooms.map((r) => r.centroid), [
    { x: 2900, y: 2320 }, { x: 2900, y: 6320 }, { x: 7900, y: 1640 }, { x: 7900, y: 4920 }, { x: 7900, y: 7280 },
  ]);
  assert.equal(roomAt({ rooms }, 2900, 2320), "living");
  assert.equal(roomAt({ rooms }, 7900, 7280), "bathroom_1");
  assert.equal(roomAt({ rooms }, -999, -999), null);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildWalkthrough spawns in the largest room with deterministic 12-hex hash", async () => {
  const rt = await houseRuntime();
  const w = buildWalkthrough(rt.project.design);
  assert.equal(w.ok, true);
  assert.deepEqual(w.spawn, { x: 2900, y: 2320, z: 0, yawDeg: 0 });
  assert.equal(w.doors, 4);
  assert.equal(w.rooms.length, 5);
  assert.deepEqual(w.segmentCounts, { wall: 50, door: 8, window: 8 });
  assert.match(w.hash, /^[0-9a-f]{12}$/);
  const w2 = buildWalkthrough(rt.project.design);
  assert.equal(w.hash, w2.hash);
  assert.deepEqual(w.bounds, { min: [-75, -75, 0], max: [10075, 8075, 2800] });
  assert.ok(Array.isArray(w.autoTour));
  assert.ok(w.autoTour.length >= 2 && w.autoTour.length <= 8);
  assert.deepEqual(w.autoTour[0], { x: 2900, y: 2320 });
  assert.equal(WALK_DEFAULTS.EYE_HEIGHT_MM, 1650);
  assert.equal(WALK_DEFAULTS.RADIUS_MM, 220);
  assert.equal(WALK_DEFAULTS.MOVE_SPEED_MM_PER_SEC, 1400);
  assert.equal(WALK_DEFAULTS.TURN_DEG_PER_SEC, 90);
  assert.equal(WALK_DEFAULTS.FOV_DEG, 66);
  assert.equal(WALK_DEFAULTS.RAY_COUNT, 120);
  assert.equal(WALK_DEFAULTS.MAX_DIST_MM, 12000);
  assert.deepEqual(buildWalkthrough({ elements: [] }), { ok: false, error: "No walls in design" });
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("castRay and castRays match reviewer reference and HTML is standalone", async () => {
  const rt = await houseRuntime();
  const w = buildWalkthrough(rt.project.design);
  const pose = { x: w.spawn.x, y: w.spawn.y, yawDeg: 0 };
  assert.deepEqual(castRay(w, { ...pose, yawDeg: 0 }), { dist: 2825, kind: "wall" });
  assert.deepEqual(castRay(w, { ...pose, yawDeg: 90 }), { dist: 2245, kind: "door" });
  assert.deepEqual(castRay(w, { ...pose, yawDeg: 180 }), { dist: 2825, kind: "window" });
  assert.deepEqual(castRay(w, { ...pose, yawDeg: 270 }), { dist: 2245, kind: "wall" });
  const sweep = [];
  for (let a = 0; a < 360; a += 30) sweep.push(castRay(w, { ...pose, yawDeg: a }).dist);
  assert.deepEqual(sweep, [2825, 3262, 2592, 2245, 2592, 3262, 2825, 3262, 2592, 2245, 2592, 3262]);
  const rays = castRays(w, pose, { rayCount: 12 });
  assert.equal(rays.length, 12);
  assert.ok(rays.every((r) => Number.isFinite(r.dist) && r.kind && Number.isFinite(r.angleDeg)));
  const many = castRays(w, pose);
  assert.equal(many.length, WALK_DEFAULTS.RAY_COUNT);
  const html = walkthroughToHTML(w);
  assert.ok(html.includes("<canvas"));
  assert.ok(html.includes("WASD"));
  assert.ok(html.includes("Auto tour"));
  assert.ok(html.includes("minimap"));
  assert.ok(html.includes("hud"));
  assert.ok(html.includes(w.hash));
  assert.ok(html.includes("requestAnimationFrame"));
  assert.ok(html.includes("1650"));
  assert.ok(!html.includes("http://") && !html.includes("https://"));
  assert.ok(!html.includes("<script src"));
  assert.equal(walkthroughToHTML({ ok: false }), "");
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("walkthrough API: /api/walkthrough, /api/walkthrough/cast, export, tools, UI markup and empty 400", async () => {
  const rt = await houseRuntime("Walk Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/walkthrough`);
    assert.equal(res.status, 200);
    const w = await res.json();
    assert.equal(w.ok, true);
    assert.deepEqual(w.spawn, { x: 2900, y: 2320, z: 0, yawDeg: 0 });
    assert.deepEqual(w.segmentCounts, { wall: 50, door: 8, window: 8 });
    assert.equal(w.rooms.length, 5);
    assert.equal(w.doors, 4);
    assert.match(w.hash, /^[0-9a-f]{12}$/);
    assert.deepEqual(w.rooms.map((r) => r.name), ["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1"]);
    const castRes = await fetch(`${base}/api/walkthrough/cast?x=2900&y=2320&yaw=90&rays=12`);
    assert.equal(castRes.status, 200);
    const cast = await castRes.json();
    assert.equal(cast.ok, true);
    assert.deepEqual(cast.hit, { dist: 2245, kind: "door" });
    assert.equal(cast.rays.length, 12);
    assert.deepEqual(cast.rays.map((r) => r.kind).filter((k) => k === "door").length > 0, true);
    const bad = await fetch(`${base}/api/walkthrough/cast?x=abc`);
    assert.equal(bad.status, 400);
    const badJson = await bad.json();
    assert.equal(badJson.ok, false);
    const badYaw = await fetch(`${base}/api/walkthrough/cast?yaw=nope`);
    assert.equal(badYaw.status, 400);
    const htmlRes = await fetch(`${base}/api/export/walkthrough.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-walkthrough.html"));
    const html = await htmlRes.text();
    assert.ok(html.includes("<canvas"));
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    assert.ok(!html.includes("<script src"));
    const tool = await rt.runTool("selm.walkthrough.build", {});
    assert.equal(tool.ok, true);
    assert.deepEqual(tool.segmentCounts, { wall: 50, door: 8, window: 8 });
    assert.equal(tool.hash, w.hash);
    assert.ok(tool.htmlLength > 5000);
    await access(tool.path);
    const toolCast = await rt.runTool("selm.walkthrough.cast", { x: 2900, y: 2320, yawDeg: 180, rayCount: 12 });
    assert.equal(toolCast.ok, true);
    assert.deepEqual(toolCast.hit, { dist: 2825, kind: "window" });
    assert.equal(toolCast.rays.length, 12);
    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-walk"));
    assert.ok(pageHtml.includes("btn-walk-build"));
    assert.ok(pageHtml.includes("link-walk-html"));
    assert.ok(pageHtml.includes("/api/export/walkthrough.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadWalkCard"));
    const empty = new SelmRuntime({ name: "Empty Web", dataDir: await mkdtemp(join(tmpdir(), "selm-walk-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/walkthrough`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No walls in design");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
