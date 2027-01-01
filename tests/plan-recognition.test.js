import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  PLAN_RECOGNITION_DEFAULTS,
  PLAN_RECOGNITION_HONESTY_NOTES,
  recognizePlan,
  recognitionSummary,
  recognitionToCSV,
  validateRecognitionArtifact,
} from "../src/core/plan-recognition.js";

function dxf(entities) {
  const L = ["0", "SECTION", "2", "ENTITIES"];
  for (const e of entities) {
    L.push("0", e.type, "8", e.layer);
    if (e.type === "LINE") {
      L.push("10", String(e.a[0]), "20", String(e.a[1]), "11", String(e.b[0]), "21", String(e.b[1]));
    } else if (e.type === "LWPOLYLINE") {
      L.push("70", e.closed ? "1" : "0");
      for (const p of e.pts) L.push("10", String(p[0]), "20", String(p[1]));
    }
  }
  L.push("0", "ENDSEC", "0", "EOF");
  return L.join("\n");
}

const RECT_WALLS = [
  { type: "LINE", layer: "A-WALL", a: [0, 0], b: [10000, 0] },
  { type: "LINE", layer: "A-WALL", a: [150, 150], b: [9850, 150] },
  { type: "LINE", layer: "A-WALL", a: [0, 8000], b: [10000, 8000] },
  { type: "LINE", layer: "A-WALL", a: [150, 7850], b: [9850, 7850] },
  { type: "LINE", layer: "A-WALL", a: [0, 0], b: [0, 8000] },
  { type: "LINE", layer: "A-WALL", a: [150, 150], b: [150, 7850] },
  { type: "LINE", layer: "A-WALL", a: [10000, 0], b: [10000, 8000] },
  { type: "LINE", layer: "A-WALL", a: [9850, 150], b: [9850, 7850] },
];
const PARTITION = { type: "LINE", layer: "A-WALL", a: [5000, 75], b: [5000, 7925] };
const RECT_DXF = dxf(RECT_WALLS);
const PART_DXF = dxf([...RECT_WALLS, PARTITION]);

function fresh(input) {
  const r = spawnSync(process.execPath, ["--input-type=module", "-e",
    'import { recognizePlan } from "./src/core/plan-recognition.js"; const r = recognizePlan(process.env.SELM_DXF); console.log(JSON.stringify(r));'],
  { cwd: process.cwd(), encoding: "utf8", env: { ...process.env, SELM_DXF: input }, timeout: 20000 });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout.trim());
}

test("plan-recognition: defaults, honesty notes, input validation, layer filter, bytesBase64", () => {
  assert.ok(Object.isFrozen(PLAN_RECOGNITION_DEFAULTS));
  assert.equal(PLAN_RECOGNITION_DEFAULTS.hashLen, 12);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.maxEntities, 5000);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.snapTolerance, 1);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.minWallLength, 100);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.defaultThickness, 150);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.maxThickness, 600);
  assert.equal(PLAN_RECOGNITION_DEFAULTS.minRoomAreaM2, 1);
  assert.ok(Object.isFrozen(PLAN_RECOGNITION_HONESTY_NOTES));
  assert.equal(PLAN_RECOGNITION_HONESTY_NOTES.length, 3);
  assert.ok(PLAN_RECOGNITION_HONESTY_NOTES[0].includes("DXF ASCII"));
  assert.ok(PLAN_RECOGNITION_HONESTY_NOTES[1].includes("loop tertutup"));
  assert.ok(PLAN_RECOGNITION_HONESTY_NOTES[2].includes("artifact lokal"));
  const bad = recognizePlan("hello world");
  assert.equal(bad.ok, false);
  assert.equal(bad.walls.length, 0);
  assert.equal(bad.rooms.length, 0);
  assert.equal(bad.summary.hash, "000000000000");
  assert.ok(bad.issues.includes("not a DXF"));
  const empty = recognizePlan(dxf([]));
  assert.equal(empty.ok, true);
  assert.equal(empty.summary.walls, 0);
  assert.equal(empty.summary.rooms, 0);
  assert.deepEqual(empty.summary.bounds, [0, 0, 0, 0]);
  assert.equal(empty.summary.areaM2, 0);
  const mixed = dxf([
    { type: "LINE", layer: "A-ANNO", a: [0, 0], b: [5000, 0] },
    { type: "LINE", layer: "W-1", a: [0, 100], b: [3000, 100] },
    { type: "LINE", layer: "a-wall", a: [0, 300], b: [3000, 300] },
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: true, pts: [[0, 0], [2000, 0], [2000, 1000], [0, 1000]] },
  ]);
  const r = recognizePlan(mixed);
  assert.equal(r.ok, true);
  assert.equal(r.walls.length, 1);
  assert.equal(r.summary.wallEntities, 2);
  assert.equal(r.walls[0].source, "pair");
  assert.equal(r.walls[0].thickness, 200);
  assert.equal(r.rooms.length, 1);
  assert.equal(r.summary.roomEntities, 1);
  assert.equal(r.summary.entities, 4);
  assert.equal(r.rooms[0].layer, "A-ROOM");
  const b64 = recognizePlan({ bytesBase64: Buffer.from(RECT_DXF, "utf8").toString("base64") });
  assert.equal(b64.ok, true);
  assert.equal(b64.summary.hash, recognizePlan(RECT_DXF).summary.hash);
  const over = recognizePlan(RECT_DXF, { maxEntities: 3 });
  assert.equal(over.ok, false);
  assert.equal(over.summary.hash, "000000000000");
  assert.ok(over.issues[0].includes("too many entities"));
  assert.equal(recognizePlan({ bytesBase64: "%%%" }).ok, false);
  assert.equal(recognizePlan(42).ok, false);
});

test("plan-recognition: wall centerline pairing, single default thickness, limits, determinism", () => {
  const r = recognizePlan(RECT_DXF);
  assert.equal(r.ok, true);
  assert.equal(r.walls.length, 4);
  assert.ok(r.walls.every((w) => w.source === "pair" && w.thickness === 150 && w.layer === "A-WALL"));
  assert.deepEqual(r.walls.map((w) => w.length).sort((a, b) => a - b), [7850, 7850, 9850, 9850]);
  assert.deepEqual(r.summary.bounds, [75, 75, 9925, 7925]);
  assert.equal(r.summary.hash, "a46a5d653a3e");
  assert.equal(r.walls[0].id, "wall_0001");
  assert.ok(r.walls.every((w, i) => w.id === `wall_${String(i + 1).padStart(4, "0")}`));
  const single = recognizePlan(dxf([{ type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 0] }]));
  assert.equal(single.walls.length, 1);
  assert.equal(single.walls[0].source, "single");
  assert.equal(single.walls[0].thickness, 150);
  assert.equal(single.walls[0].length, 3000);
  const shortSeg = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [50, 0] },
    { type: "LINE", layer: "A-WALL", a: [0, 500], b: [3000, 500] },
  ]));
  assert.equal(shortSeg.walls.length, 1);
  assert.equal(shortSeg.walls[0].length, 3000);
  const farPair = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 0] },
    { type: "LINE", layer: "A-WALL", a: [0, 700], b: [3000, 700] },
  ]));
  assert.equal(farPair.walls.length, 2);
  assert.ok(farPair.walls.every((w) => w.source === "single" && w.thickness === 150));
  const angled = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 4000] },
    { type: "LINE", layer: "A-WALL", a: [-120, 90], b: [2880, 4090] },
  ]));
  assert.equal(angled.walls.length, 1);
  assert.equal(angled.walls[0].source, "pair");
  assert.equal(angled.walls[0].thickness, 150);
  assert.equal(angled.walls[0].length, 5000);
  assert.deepEqual(angled.walls[0].start, [-60, 45]);
  assert.deepEqual(angled.walls[0].end, [2940, 4045]);
  assert.deepEqual(angled.walls[0].bounds, [-60, 45, 2940, 4045]);
  assert.equal(angled.summary.hash, "2079dca8725e");
  const nonParallel = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 0] },
    { type: "LINE", layer: "A-WALL", a: [0, 150], b: [3000, 450] },
  ]));
  assert.equal(nonParallel.walls.length, 2);
  assert.deepEqual(nonParallel.walls.map((w) => w.source), ["single", "single"]);
  assert.deepEqual(nonParallel.walls.map((w) => w.length), [3000, 3014.962686]);
  const lowOverlap = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 0] },
    { type: "LINE", layer: "A-WALL", a: [2700, 150], b: [3700, 150] },
  ]));
  assert.equal(lowOverlap.walls.length, 2);
  assert.ok(lowOverlap.walls.every((w) => w.source === "single"));
  const fullOverlap = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [3000, 0] },
    { type: "LINE", layer: "A-WALL", a: [2000, 150], b: [3000, 150] },
  ]));
  assert.equal(fullOverlap.walls.length, 1);
  assert.equal(fullOverlap.walls[0].source, "pair");
  assert.equal(fullOverlap.walls[0].thickness, 150);
  const snapped = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0.6, 0.4], b: [999.6, 0.4] },
    { type: "LINE", layer: "A-WALL", a: [0.4, 150.4], b: [1000.4, 150.4] },
  ]));
  assert.equal(snapped.walls.length, 1);
  assert.deepEqual(snapped.walls[0].start, [0.5, 75]);
  assert.deepEqual(snapped.walls[0].end, [1000, 75]);
  assert.equal(snapped.walls[0].length, 999.5);
  assert.equal(snapped.walls[0].thickness, 150);
  assert.equal(snapped.summary.hash, "4d829b564e71");
  const freshRun = fresh(RECT_DXF);
  assert.deepEqual(freshRun.summary, r.summary);
  assert.deepEqual(freshRun.walls, r.walls);
  assert.deepEqual(freshRun.rooms, r.rooms);
});

test("plan-recognition: rooms from closed centerline loops, partition split, explicit room polyline, open plan", () => {
  const rect = recognizePlan(RECT_DXF);
  assert.equal(rect.rooms.length, 1);
  assert.equal(rect.rooms[0].id, "room_0001");
  assert.equal(rect.rooms[0].source, "loop");
  assert.equal(rect.rooms[0].areaM2, 77.3225);
  assert.equal(rect.rooms[0].perimeter, 35400);
  assert.deepEqual(rect.rooms[0].bounds, [75, 75, 9925, 7925]);
  assert.deepEqual(rect.rooms[0].points, [[75, 75], [9925, 75], [9925, 7925], [75, 7925]]);
  const part = recognizePlan(PART_DXF);
  assert.equal(part.walls.length, 5);
  assert.equal(part.rooms.length, 2);
  assert.deepEqual(part.rooms.map((x) => x.areaM2), [38.66125, 38.66125]);
  assert.deepEqual(part.rooms.map((x) => x.perimeter), [25550, 25550]);
  assert.equal(part.summary.areaM2, 77.3225);
  assert.equal(part.summary.hash, "4cda388caf33");
  const freshPart = fresh(PART_DXF);
  assert.deepEqual(freshPart.rooms, part.rooms);
  assert.deepEqual(freshPart.summary, part.summary);
  const explicit = recognizePlan(dxf([
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: true, pts: [[0, 0], [2000, 0], [2000, 1000], [0, 1000]] },
  ]));
  assert.equal(explicit.walls.length, 0);
  assert.equal(explicit.rooms.length, 1);
  assert.equal(explicit.rooms[0].source, "polyline");
  assert.equal(explicit.rooms[0].areaM2, 2);
  assert.equal(explicit.rooms[0].perimeter, 6000);
  assert.equal(explicit.summary.areaM2, 2);
  const combined = recognizePlan(dxf([
    ...RECT_WALLS,
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: true, pts: [[0, 0], [2000, 0], [2000, 1000], [0, 1000]] },
  ]));
  assert.equal(combined.rooms.length, 2);
  assert.deepEqual(combined.rooms.map((x) => x.areaM2), [77.3225, 2]);
  assert.equal(combined.rooms[1].source, "polyline");
  const openPoly = recognizePlan(dxf([
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: false, pts: [[0, 0], [2000, 0], [2000, 1000]] },
  ]));
  assert.equal(openPoly.rooms.length, 0);
  const openL = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [5000, 0] },
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [0, 5000] },
  ]));
  assert.equal(openL.walls.length, 2);
  assert.equal(openL.rooms.length, 0);
  assert.equal(openL.summary.areaM2, 0);
  const nestedExplicit = recognizePlan(dxf([
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: true, pts: [[0, 0], [4000, 0], [4000, 4000], [0, 4000]] },
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: true, pts: [[1500, 1500], [2500, 1500], [2500, 2500], [1500, 2500]] },
  ]));
  assert.equal(nestedExplicit.rooms.length, 1);
  assert.equal(nestedExplicit.summary.rooms, 1);
  assert.equal(nestedExplicit.summary.roomEntities, 2);
  assert.equal(nestedExplicit.rooms[0].areaM2, 16);
  assert.deepEqual(nestedExplicit.rooms[0].bounds, [0, 0, 4000, 4000]);
  assert.equal(nestedExplicit.summary.areaM2, 16);
  assert.equal(nestedExplicit.summary.hash, "2eb873789e8e");
  const nestedLoop = recognizePlan(dxf([
    { type: "LINE", layer: "A-WALL", a: [0, 0], b: [4000, 0] },
    { type: "LINE", layer: "A-WALL", a: [4000, 0], b: [4000, 4000] },
    { type: "LINE", layer: "A-WALL", a: [4000, 4000], b: [0, 4000] },
    { type: "LINE", layer: "A-WALL", a: [0, 4000], b: [0, 0] },
    { type: "LINE", layer: "A-WALL", a: [1500, 1500], b: [2500, 1500] },
    { type: "LINE", layer: "A-WALL", a: [2500, 1500], b: [2500, 2500] },
    { type: "LINE", layer: "A-WALL", a: [2500, 2500], b: [1500, 2500] },
    { type: "LINE", layer: "A-WALL", a: [1500, 2500], b: [1500, 1500] },
  ]));
  assert.equal(nestedLoop.walls.length, 8);
  assert.equal(nestedLoop.rooms.length, 1);
  assert.equal(nestedLoop.rooms[0].source, "loop");
  assert.equal(nestedLoop.rooms[0].areaM2, 16);
  assert.equal(nestedLoop.summary.hash, "5bdb545e6f12");
  const repeatedClosed = recognizePlan(dxf([
    { type: "LWPOLYLINE", layer: "A-ROOM", closed: false, pts: [[0, 0], [2000, 0], [2000, 1000], [0, 1000], [0, 0]] },
  ]));
  assert.equal(repeatedClosed.rooms.length, 1);
  assert.equal(repeatedClosed.rooms[0].areaM2, 2);
  assert.equal(repeatedClosed.rooms[0].perimeter, 6000);
  assert.equal(repeatedClosed.summary.hash, "6f5fae04b5c7");
});

test("plan-recognition: CSV export, artifact validation, truncation limits", () => {
  const part = recognizePlan(PART_DXF);
  assert.equal(validateRecognitionArtifact(part).ok, true);
  const csv = recognitionToCSV(part);
  const lines = csv.split("\n");
  assert.equal(lines[0], "kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max");
  assert.equal(lines.length, 8);
  assert.ok(lines[1].startsWith("wall,wall_0001,A-WALL,2,"));
  assert.ok(lines[6].startsWith("room,room_0001,A-WALL,4,,,38.66125,25550,"));
  assert.ok(lines[7].startsWith("room,room_0002,A-WALL,4,,,38.66125,25550,"));
  assert.equal(recognitionToCSV({ walls: [], rooms: [] }), "kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max");
  const quoted = recognitionToCSV({ walls: [{ ...part.walls[0], layer: "A-WALL,EXT" }], rooms: [] });
  assert.ok(quoted.includes('"A-WALL,EXT"'));
  const badHash = structuredClone(part);
  badHash.summary.hash = "000000000000";
  const vh = validateRecognitionArtifact(badHash);
  assert.equal(vh.ok, false);
  assert.ok(vh.issues.includes("summary hash mismatch"));
  const badId = structuredClone(part);
  badId.walls[1].id = badId.walls[0].id;
  assert.equal(validateRecognitionArtifact(badId).ok, false);
  const badThick = structuredClone(part);
  badThick.walls[0].thickness = 700;
  const vt = validateRecognitionArtifact(badThick);
  assert.equal(vt.ok, false);
  assert.ok(vt.issues.some((x) => x.includes("exceeds maxThickness")));
  const badRoom = structuredClone(part);
  badRoom.rooms[0].points = badRoom.rooms[0].points.slice(0, 2);
  assert.equal(validateRecognitionArtifact(badRoom).ok, false);
  const badFinite = structuredClone(part);
  badFinite.walls[0].start = [NaN, 0];
  assert.equal(validateRecognitionArtifact(badFinite).ok, false);
  const truncW = recognizePlan(PART_DXF, { maxWalls: 2 });
  assert.equal(truncW.ok, true);
  assert.equal(truncW.walls.length, 2);
  assert.equal(truncW.summary.truncated, true);
  assert.equal(validateRecognitionArtifact(truncW).ok, true);
  const truncR = recognizePlan(PART_DXF, { maxRooms: 1 });
  assert.equal(truncR.rooms.length, 1);
  assert.equal(truncR.summary.truncated, true);
  assert.match(truncR.summary.hash, /^[0-9a-f]{12}$/);
  assert.equal(validateRecognitionArtifact(part, { maxWalls: 2 }).ok, false);
  assert.equal(validateRecognitionArtifact(part, { maxRooms: 1 }).ok, false);
  assert.equal(validateRecognitionArtifact(part, { maxThickness: 100 }).ok, false);
  assert.equal(validateRecognitionArtifact(part, { defaultThickness: 200 }).ok, false);
  assert.equal(validateRecognitionArtifact({ ...part, walls: [...part.walls].reverse() }).ok, false);
  const reversedCsv = recognitionToCSV({ walls: [...part.walls].reverse(), rooms: [...part.rooms].reverse() });
  assert.equal(reversedCsv, csv);
  const maxEntities = recognizePlan(PART_DXF, { maxEntities: 2 });
  assert.equal(maxEntities.ok, false);
  assert.ok(maxEntities.issues[0].includes("too many entities"));
});

test("plan-recognition: artifact summary, CSV determinism across processes, validation edge cases, tool/API/runtime wiring", async () => {
  const part = recognizePlan(PART_DXF);
  const sum = recognitionSummary(part);
  assert.deepEqual(sum, part.summary);
  assert.match(sum.hash, /^[0-9a-f]{12}$/);
  const freshRun = fresh(PART_DXF);
  assert.equal(recognitionToCSV(freshRun), recognitionToCSV(part));
  assert.deepEqual(freshRun, part);
  const freshRect = fresh(RECT_DXF);
  assert.deepEqual(freshRect, recognizePlan(RECT_DXF));
  assert.equal(recognitionToCSV(freshRect), recognitionToCSV(recognizePlan(RECT_DXF)));
  const empty = recognizePlan(dxf([]));
  assert.equal(validateRecognitionArtifact(empty).ok, true);
  assert.equal(recognitionSummary(empty).hash, empty.summary.hash);
  assert.equal(validateRecognitionArtifact({ walls: [], rooms: [] }).ok, false);
  assert.equal(validateRecognitionArtifact(null).ok, false);
  assert.equal(validateRecognitionArtifact({ walls: "x", rooms: [] }).ok, false);
  const noSummary = structuredClone(part);
  delete noSummary.summary;
  assert.ok(validateRecognitionArtifact(noSummary).issues.includes("summary missing"));
  const badBounds = structuredClone(part);
  badBounds.summary.bounds = [0, 0, 1, 1];
  assert.ok(validateRecognitionArtifact(badBounds).issues.includes("summary bounds mismatch"));
  const badArea = structuredClone(part);
  badArea.summary.areaM2 = 1;
  assert.ok(validateRecognitionArtifact(badArea).issues.includes("summary areaM2 mismatch"));
  const maxPts = recognizePlan(PART_DXF, { maxPoints: 4 });
  assert.equal(maxPts.ok, false);
  assert.ok(maxPts.issues[0].includes("too many points"));

  const rt = new SelmRuntime({ name: "Plan Recognition Wiring", dataDir: await mkdtemp(join(tmpdir(), "selm-plan-rec-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const initial = await fetch(`${base}/api/plan/recognition`).then((r) => r.json());
      assert.equal(initial.ok, true);
      assert.equal(initial.artifact, null);
      assert.equal(initial.summary.walls, 0);
      assert.equal(initial.summary.rooms, 0);
      assert.equal(initial.validation.ok, true);
      const emptyCsv = await fetch(`${base}/api/export/plan-recognition.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.ok((emptyCsv.headers.get("content-type") || "").startsWith("text/csv"));
      assert.match(emptyCsv.headers.get("content-disposition") || "", /attachment; filename="selm-plan-recognition\.csv"/);
      assert.equal(await emptyCsv.text(), "kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max");

      const badPost = await fetch(`${base}/api/plan/recognize`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "hello" }),
      });
      assert.equal(badPost.status, 400);
      const badData = await badPost.json();
      assert.equal(badData.ok, false);
      assert.ok(Array.isArray(badData.issues) && badData.issues.includes("not a DXF"));
      assert.equal(badData.summary.ok, false);
      assert.equal(rt.project.artifacts["plan-recognition"], undefined);
      const badJson = await fetch(`${base}/api/plan/recognize`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
      assert.equal(badJson.status, 400);
      const missing = await fetch(`${base}/api/plan/recognize`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
      assert.equal(missing.status, 400);

      const post = await fetch(`${base}/api/plan/recognize`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: PART_DXF }),
      });
      assert.equal(post.status, 200);
      const posted = await post.json();
      assert.equal(posted.ok, true);
      assert.equal(posted.summary.hash, "4cda388caf33");
      assert.equal(posted.walls.length, 5);
      assert.equal(posted.rooms.length, 2);
      assert.equal(posted.validation.ok, true);
      assert.equal(rt.project.artifacts["plan-recognition"].summary.hash, "4cda388caf33");
      assert.equal(rt.planRecognition().walls.length, 5);

      const listed = await fetch(`${base}/api/plan/recognition`).then((r) => r.json());
      assert.equal(listed.ok, true);
      assert.equal(listed.artifact.walls.length, 5);
      assert.equal(listed.artifact.rooms.length, 2);
      assert.equal(listed.summary.hash, "4cda388caf33");
      assert.equal(listed.validation.ok, true);

      const csvRes = await fetch(`${base}/api/export/plan-recognition.csv`);
      assert.equal(csvRes.status, 200);
      assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-plan-recognition\.csv"/);
      const csvText = await csvRes.text();
      assert.equal(csvText.split("\n").length, 8);
      assert.ok(csvText.includes("room,room_0001,A-WALL,4,,,38.66125,25550,"));
      assert.equal(csvText, recognitionToCSV(rt.planRecognition()));

      const postB64 = await fetch(`${base}/api/plan/recognize`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ bytesBase64: Buffer.from(PART_DXF, "utf8").toString("base64") }),
      });
      assert.equal(postB64.status, 200);
      const postedB64 = await postB64.json();
      assert.equal(postedB64.ok, true);
      assert.equal(postedB64.summary.hash, "4cda388caf33");
      const postLimit = await fetch(`${base}/api/plan/recognize`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: PART_DXF, maxWalls: 2 }),
      });
      assert.equal(postLimit.status, 200);
      const postedLimit = await postLimit.json();
      assert.equal(postedLimit.ok, true);
      assert.equal(postedLimit.summary.truncated, true);
      assert.equal(postedLimit.walls.length, 2);
      const postRestore = await fetch(`${base}/api/plan/recognize`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: PART_DXF }),
      });
      assert.equal(postRestore.status, 200);

      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.artifacts["plan-recognition"], undefined);
      assert.deepEqual(state.planRecognition, { walls: 5, rooms: 2, areaM2: 77.3225, hash: "4cda388caf33" });
      assert.ok(!JSON.stringify(state.planRecognition).includes("wall_0001"));
      assert.ok(!JSON.stringify(state.artifacts).includes("plan-recognition"));

      const toolRec = await rt.runTool("selm.plan.recognition");
      assert.equal(toolRec.ok, true);
      assert.equal(toolRec.artifact.walls.length, 5);
      assert.equal(toolRec.summary.hash, "4cda388caf33");
      const toolCsv = await rt.runTool("selm.plan.recognition", { format: "csv" });
      assert.equal(toolCsv.ok, true);
      assert.equal(toolCsv.format, "csv");
      assert.ok(toolCsv.csv.includes("wall,wall_0001,A-WALL,2,"));
      const toolBadFmt = await rt.runTool("selm.plan.recognition", { format: "xml" });
      assert.equal(toolBadFmt.ok, false);

      const toolRect = await rt.runTool("selm.plan.recognize", { text: RECT_DXF });
      assert.equal(toolRect.ok, true);
      assert.equal(toolRect.summary.hash, "a46a5d653a3e");
      assert.equal(toolRect.walls.length, 4);
      assert.equal(toolRect.rooms.length, 1);
      assert.equal(rt.planRecognition().summary.hash, "a46a5d653a3e");
      const toolRectCsv = await rt.runTool("selm.plan.recognize", { text: RECT_DXF, format: "csv" });
      assert.equal(toolRectCsv.ok, true);
      assert.equal(toolRectCsv.format, "csv");
      assert.ok(toolRectCsv.csv.includes("room,room_0001,A-WALL,4,,,77.3225,35400,"));
      const toolTrunc = await rt.runTool("selm.plan.recognize", { text: PART_DXF, maxWalls: 2 });
      assert.equal(toolTrunc.ok, true);
      assert.equal(toolTrunc.summary.truncated, true);
      assert.equal(rt.planRecognition().walls.length, 2);
      const toolFail = await rt.runTool("selm.plan.recognize", { text: "hello" });
      assert.equal(toolFail.ok, false);
      assert.ok(toolFail.issues.includes("not a DXF"));
      const toolBadFmtRec = await rt.runTool("selm.plan.recognize", { text: RECT_DXF, format: "xml" });
      assert.equal(toolBadFmtRec.ok, false);
      const toolMissing = await rt.runTool("selm.plan.recognize", {});
      assert.equal(toolMissing.ok, false);
      const toolB64 = await rt.runTool("selm.plan.recognize", { bytesBase64: Buffer.from(RECT_DXF, "utf8").toString("base64") });
      assert.equal(toolB64.ok, true);
      assert.equal(toolB64.summary.hash, "a46a5d653a3e");
      const toolMaxEnt = await rt.runTool("selm.plan.recognize", { text: PART_DXF, maxEntities: 2 });
      assert.equal(toolMaxEnt.ok, false);
      assert.ok(toolMaxEnt.issues[0].includes("too many entities"));
      const toolRestore = await rt.runTool("selm.plan.recognize", { text: PART_DXF });
      assert.equal(toolRestore.ok, true);

      const del = await fetch(`${base}/api/plan/recognition`, { method: "DELETE" });
      assert.equal(del.status, 200);
      const delData = await del.json();
      assert.equal(delData.ok, true);
      assert.equal(delData.cleared, 1);
      assert.equal(delData.summary.walls, 0);
      assert.equal(rt.planRecognition(), null);
      const delEmpty = await fetch(`${base}/api/plan/recognition`, { method: "DELETE" }).then((r) => r.json());
      assert.equal(delEmpty.cleared, 0);

      await rt.runTool("selm.plan.recognize", { text: RECT_DXF });
      const toolClear = await rt.runTool("selm.plan.recognition.clear");
      assert.equal(toolClear.ok, true);
      assert.equal(toolClear.cleared, 1);
      assert.equal(toolClear.summary.walls, 0);
      assert.equal(rt.planRecognition(), null);
      const toolAfterClear = await rt.runTool("selm.plan.recognition");
      assert.equal(toolAfterClear.ok, true);
      assert.equal(toolAfterClear.artifact, null);
      const toolCsvEmpty = await rt.runTool("selm.plan.recognition", { format: "csv" });
      assert.equal(toolCsvEmpty.ok, true);
      assert.equal(toolCsvEmpty.csv, "kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max");

      await rt.runTool("selm.plan.recognize", { text: PART_DXF });
      rt.project.artifacts["plan-recognition"].summary.hash = "000000000000";
      const tampered = await fetch(`${base}/api/plan/recognition`).then((r) => r.json());
      assert.equal(tampered.ok, false);
      assert.ok(tampered.validation.issues.includes("summary hash mismatch"));
      const toolTampered = await rt.runTool("selm.plan.recognition");
      assert.equal(toolTampered.ok, false);
      assert.ok(toolTampered.validation.issues.includes("summary hash mismatch"));
      const delTampered = await fetch(`${base}/api/plan/recognition`, { method: "DELETE" }).then((r) => r.json());
      assert.equal(delTampered.cleared, 1);

      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-planrecognize"', 'id="planrec-file"', 'accept=".dxf,text/plain"', 'id="planrec-text"',
        'id="btn-planrec-run"', 'id="btn-planrec-clear"', 'id="planrec-summary"', 'id="planrec-list"',
        'id="link-planrec-csv"', 'href="/api/export/plan-recognition.csv"', "selm-plan-recognition.csv",
        'id="planrec-honesty"', 'id="planrec-meta"',
        "Hanya membaca DXF ASCII (LINE/LWPOLYLINE/POLYLINE)", "Ruang hanya dari loop tertutup centerline dinding",
        "Hasil disimpan sebagai artifact lokal (plan-recognition)", "tidak menulis balik DXF/DWG",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const nurbsPos = pageHtml.indexOf('id="m5-nurbs"');
      const planPos = pageHtml.indexOf('id="m5-planrecognize"');
      const pdfPos = pageHtml.indexOf('id="m5-pdfjs"');
      assert.ok(nurbsPos >= 0 && planPos > nurbsPos && pdfPos > planPos, "kartu plan-recognition setelah NURBS sebelum PDF JS");
      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of ["loadPlanRecognitionCard", "runPlanRecognition", "clearPlanRecognition", "/api/plan/recognition", "/api/plan/recognize", "btn-planrec-run", "btn-planrec-clear", "planrec-file", "planrec-text"]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      const coreRes = await fetch(`${base}/core/plan-recognition.js`);
      assert.equal(coreRes.status, 200);
      assert.ok((await coreRes.text()).includes("export function recognizePlan"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
