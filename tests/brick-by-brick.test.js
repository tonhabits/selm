import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  BRICK_SPEC, BRICK_EXPORT_LIMIT, wallCourses, brickLayout, buildBricks, bricksForRuntime, bricksSummary, bricksToCSV, bricksToOBJ, validateBricks,
} from "../src/core/bricks.js";

async function houseRuntime(name = "Brick Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-bricks-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

function wall4(design) {
  return design.elements.find((e) => e.type === "wall" && e.params.length === 5800 && e.params.openings.length === 1 && e.params.openings[0].kind === "door");
}

test("BRICK_SPEC and wallCourses lock 240x60/10 pitch 250x70 running bond and 40 courses", async () => {
  const rt = await houseRuntime();
  assert.equal(BRICK_SPEC.lengthMm, 240);
  assert.equal(BRICK_SPEC.heightMm, 60);
  assert.equal(BRICK_SPEC.jointMm, 10);
  assert.equal(BRICK_SPEC.pitchXMm, 250);
  assert.equal(BRICK_SPEC.pitchZMm, 70);
  assert.equal(BRICK_SPEC.bond, "running");
  assert.equal(BRICK_SPEC.densityKgM3, 1800);
  assert.equal(BRICK_EXPORT_LIMIT, 2000);
  const walls = rt.project.design.elements.filter((e) => e.type === "wall");
  assert.equal(walls.length, 17);
  const w5800 = wall4(rt.project.design);
  assert.ok(w5800);
  const c5800 = wallCourses(w5800);
  assert.equal(c5800.courses, 40);
  assert.equal(c5800.lengthMm, 5800);
  assert.equal(c5800.heightMm, 2800);
  assert.equal(c5800.thicknessMm, 150);
  const w1440 = walls.find((w) => w.params.length === 1440);
  assert.equal(wallCourses(w1440).courses, 40);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("brickLayout matches reviewer counts: wall _4 810/90, 1440 200, 5800 plain 900 (23/22 per course)", async () => {
  const rt = await houseRuntime();
  const w4 = wall4(rt.project.design);
  const l4 = brickLayout(w4);
  assert.equal(l4.courses, 40);
  assert.equal(l4.bricks, 810);
  assert.equal(l4.skipped, 90);
  assert.equal(l4.pieces.length, 810);
  assert.equal(l4.pieces[0].w, 240);
  assert.equal(l4.pieces[0].h, 60);
  assert.equal(l4.pieces[0].z, 0);
  assert.equal(l4.pieces[1].x, 250);
  const l4b = brickLayout(w4);
  assert.equal(l4.hash, l4b.hash);
  const walls = rt.project.design.elements.filter((e) => e.type === "wall");
  const w1440 = walls.find((w) => w.params.length === 1440);
  const l1440 = brickLayout(w1440);
  assert.equal(l1440.bricks, 200);
  assert.equal(l1440.skipped, 0);
  const plain5800 = { id: "plain5800", params: { length: 5800, height: 2800, thickness: 150, openings: [] } };
  const lPlain = brickLayout(plain5800);
  assert.equal(lPlain.bricks, 900);
  assert.equal(lPlain.skipped, 0);
  const perCourse = {};
  for (const p of lPlain.pieces) perCourse[p.course] = (perCourse[p.course] || 0) + 1;
  assert.equal(perCourse[0], 23);
  assert.equal(perCourse[1], 22);
  const plain4200 = { id: "plain4200", params: { length: 4200, height: 2800, thickness: 150, openings: [] } };
  assert.equal(brickLayout(plain4200).bricks, 640);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildBricks(demo) locks 17 walls, 680 courses, 9326 bricks, 774 skipped, 20.144 m3, 36259 kg, 111912 triangles", async () => {
  const rt = await houseRuntime();
  const b = buildBricks(rt.project.design);
  assert.equal(b.ok, true);
  assert.equal(b.elements, 27);
  assert.equal(b.walls, 17);
  assert.equal(b.courses, 680);
  assert.equal(b.bricks, 9326);
  assert.equal(b.skipped, 774);
  assert.equal(b.volumeM3, 20.144);
  assert.equal(b.massKg, 36259);
  assert.equal(b.triangles, 111912);
  assert.equal(b.byWall.length, 17);
  const expectedOrder = [
    [5800, 690, 210], [4640, 615, 105], [5800, 810, 90], [4640, 615, 105],
    [3360, 425, 75], [5800, 795, 105], [3360, 500, 0], [4200, 640, 0],
    [3280, 416, 84], [4200, 640, 0], [3280, 500, 0], [3280, 500, 0],
    [4200, 640, 0], [3280, 500, 0], [1440, 200, 0], [4200, 640, 0], [1440, 200, 0],
  ];
  b.byWall.forEach((w, i) => {
    const [len, bricks, skipped] = expectedOrder[i];
    assert.equal(w.lengthMm, len, `wall ${i + 1} length`);
    assert.equal(w.courses, 40, `wall ${i + 1} courses`);
    assert.equal(w.bricks, bricks, `wall ${i + 1} bricks`);
    assert.equal(w.skipped, skipped, `wall ${i + 1} skipped`);
  });
  const w4El = wall4(rt.project.design);
  const w4Row = b.byWall.find((w) => w.wallId === w4El.id);
  assert.equal(w4Row.bricks, 810);
  const w1440Row = b.byWall.find((w) => w.lengthMm === 1440);
  assert.equal(w1440Row.bricks, 200);
  const s = bricksSummary(rt.project.design);
  assert.equal(s.bricks, 9326);
  assert.match(s.hash, /^[0-9a-f]{12}$/);
  assert.equal(s.hash, b.hash);
  assert.equal(bricksSummary(rt.project.design).hash, s.hash);
  assert.equal(bricksForRuntime(rt).bricks, 9326);
  const v = validateBricks(rt.project.design);
  assert.equal(v.ok, true);
  assert.ok(v.checks.every((c) => c.ok));
  assert.match(v.hash, /^[0-9a-f]{12}$/);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("bricksToCSV and bricksToOBJ: 18 CSV lines, 100-brick cap, default 2000 cap and empty design error", async () => {
  const rt = await houseRuntime();
  const csv = bricksToCSV(rt.project.design);
  const lines = csv.trim().split("\n");
  assert.equal(lines.length, 18);
  assert.equal(lines[0], "wallId,lengthMm,courses,bricks,skipped");
  const w4 = wall4(rt.project.design);
  assert.ok(lines.includes(`${w4.id},5800,40,810,90`));
  const obj100 = bricksToOBJ(rt.project.design, { limit: 100 });
  assert.equal(obj100.bricks, 100);
  assert.equal(obj100.vertices, 800);
  assert.equal(obj100.faces, 600);
  assert.equal(obj100.triangles, 1200);
  assert.equal(obj100.capped, true);
  assert.equal((obj100.text.match(/^o /gm) || []).length, 100);
  assert.equal((obj100.text.match(/^v /gm) || []).length, 800);
  assert.equal((obj100.text.match(/^f /gm) || []).length, 600);
  assert.ok(obj100.text.includes("# bricks 100"));
  assert.ok(obj100.text.includes("# capped true"));
  assert.match(obj100.hash, /^[0-9a-f]{12}$/);
  const objFull = bricksToOBJ(rt.project.design);
  assert.equal(objFull.bricks, 2000);
  assert.equal(objFull.capped, true);
  assert.equal(objFull.vertices, 16000);
  assert.equal(objFull.faces, 12000);
  assert.equal((objFull.text.match(/^o /gm) || []).length, 2000);
  const empty = { elements: [] };
  const v = validateBricks(empty);
  assert.equal(v.ok, false);
  assert.deepEqual(v.errors, ["No walls in design"]);
  const eo = bricksToOBJ(empty);
  assert.equal(eo.ok, false);
  assert.equal(eo.error, "No walls in design");
  assert.equal(buildBricks(empty).walls, 0);
  assert.equal(buildBricks(empty).bricks, 0);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("bricks API, tools, UI markup and empty design 400", async () => {
  const rt = await houseRuntime("Bricks Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/bricks`);
    assert.equal(res.status, 200);
    const b = await res.json();
    assert.equal(b.ok, true);
    assert.equal(b.walls, 17);
    assert.equal(b.courses, 680);
    assert.equal(b.bricks, 9326);
    assert.equal(b.skipped, 774);
    assert.equal(b.volumeM3, 20.144);
    assert.equal(b.massKg, 36259);
    assert.equal(b.triangles, 111912);
    assert.match(b.hash, /^[0-9a-f]{12}$/);
    assert.equal(b.preview.length, 20);
    assert.ok(b.preview[0].wallId && Number.isFinite(b.preview[0].x));
    const limited = await fetch(`${base}/api/bricks?limit=5`).then((r) => r.json());
    assert.equal(limited.preview.length, 5);

    const sumRes = await fetch(`${base}/api/bricks/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.bricks, 9326);
    assert.equal(sum.hash, b.hash);

    const csvRes = await fetch(`${base}/api/bricks/csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").includes("text/csv"));
    assert.ok((csvRes.headers.get("content-disposition") || "").includes("selm-bricks.csv"));
    const csv = await csvRes.text();
    assert.equal(csv.trim().split("\n").length, 18);

    const objRes = await fetch(`${base}/api/export/bricks.obj`);
    assert.equal(objRes.status, 200);
    assert.ok((objRes.headers.get("content-type") || "").includes("text/plain"));
    assert.ok((objRes.headers.get("content-disposition") || "").includes("selm-bricks.obj"));
    const obj = await objRes.text();
    assert.equal((obj.match(/^o /gm) || []).length, 2000);
    assert.ok(obj.includes("# capped true"));
    const obj5k = await fetch(`${base}/api/export/bricks.obj?limit=5000`).then((r) => r.text());
    assert.equal((obj5k.match(/^o /gm) || []).length, 2000);
    assert.ok(obj5k.includes("# capped true"));
    const obj100 = await fetch(`${base}/api/export/bricks.obj?limit=100`).then((r) => r.text());
    assert.equal((obj100.match(/^o /gm) || []).length, 100);

    const tSummary = await rt.runTool("selm.bricks.build", {});
    assert.equal(tSummary.ok, true);
    assert.equal(tSummary.format, "summary");
    assert.equal(tSummary.bricks, 9326);
    assert.equal(tSummary.hash, b.hash);
    const tCsv = await rt.runTool("selm.bricks.build", { format: "csv" });
    assert.equal(tCsv.ok, true);
    assert.equal(tCsv.text.trim().split("\n").length, 18);
    const tObj = await rt.runTool("selm.bricks.build", { format: "obj", limit: 100 });
    assert.equal(tObj.ok, true);
    assert.equal(tObj.bricks, 100);
    assert.equal(tObj.capped, true);
    assert.equal((tObj.text.match(/^o /gm) || []).length, 100);
    const tBad = await rt.runTool("selm.bricks.build", { format: "glb" });
    assert.equal(tBad.ok, false);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-bricks"));
    assert.ok(pageHtml.includes("btn-bricks-build"));
    assert.ok(pageHtml.includes("link-bricks-csv"));
    assert.ok(pageHtml.includes("link-bricks-obj"));
    assert.ok(pageHtml.includes("bricks-summary"));
    assert.ok(pageHtml.includes("/api/export/bricks.obj"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadBricksCard"));

    const empty = new SelmRuntime({ name: "Empty Bricks Web", dataDir: await mkdtemp(join(tmpdir(), "selm-bricks-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/bricks`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No walls in design");
      const eo = await fetch(`http://127.0.0.1:${s2.port}/api/export/bricks.obj`);
      assert.equal(eo.status, 400);
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
