import test from "node:test";
import assert from "node:assert/strict";
import { polygonArea, triangulate, pointInPolygon, pointOnSegment, deg2rad } from "../src/core/math.js";
import { box, prism, orientedBox, solidVolume, solidsBounds } from "../src/core/solids.js";
import {
  makeWall, makeHouseLayout, defaultHouseRooms, makeRoof, makeRoad, makeStair, makeAsset, makeColumn, makeBeam,
} from "../src/core/geometry.js";
import { createDesign, addElement, addElements, designSummary, designToSolids } from "../src/core/design-graph.js";
import { verifyDesign, repairDesign } from "../src/core/verify.js";
import { cleanupDesign, selectElements } from "../src/core/cleanup.js";

test("math: polygon area, triangulation, point-in-polygon", () => {
  const rect = [[0, 0], [4000, 0], [4000, 3000], [0, 3000]];
  assert.equal(polygonArea(rect), 12_000_000);
  const tris = triangulate(rect);
  assert.equal(tris.length, 2);
  assert.equal(pointInPolygon([2000, 1500], rect), true);
  assert.equal(pointInPolygon([5000, 1500], rect), false);
  const hit = pointOnSegment([2000, 0], [0, 0], [4000, 0], 1);
  assert.equal(hit.on, true);
  assert.ok(Math.abs(hit.t - 0.5) < 1e-9);
});

test("solids: box and prism volumes", () => {
  const b = box({ x: 0, y: 0, z: 0, w: 1000, d: 2000, h: 3000 });
  assert.equal(solidVolume(b), 6_000_000_000);
  const p = prism([[0, 0], [1000, 0], [1000, 1000], [0, 1000]], 0, 500);
  assert.ok(Math.abs(solidVolume(p) - 500_000_000) < 1e-3);
  const ob = orientedBox({ x1: 0, y1: 0, x2: 1000, y2: 0, z: 0, thickness: 200, height: 2800 });
  const bounds = solidsBounds([ob]);
  assert.equal(bounds.w, 1000);
  assert.equal(bounds.d, 200);
  assert.equal(bounds.h, 2800);
});

test("wall with openings splits into deterministic solids", () => {
  const wall = makeWall({
    start: [0, 0], end: [10000, 0], thickness: 150, height: 2800,
    openings: [{ offset: 2000, width: 900, sill: 0, height: 2100 }, { offset: 5000, width: 1200, sill: 900, height: 1500 }],
  });
  assert.equal(wall.params.length, 10000);
  assert.equal(wall.params.openings.length, 2);
  assert.ok(wall.solids.length >= 5);
  const bounds = solidsBounds(wall.solids);
  assert.equal(Math.round(bounds.w), 10000);
  assert.equal(Math.round(bounds.h), 2800);
});

test("house layout: rooms, walls, openings, floors, labels", () => {
  const layout = defaultHouseRooms({ w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  assert.equal(layout.rooms.length, 5);
  const totalArea = layout.rooms.reduce((s, r) => s + r.w * r.h, 0);
  assert.equal(totalArea, 10000 * 8000);
  const res = makeHouseLayout({ rooms: layout.rooms, doors: layout.doors, windows: layout.windows });
  const walls = res.elements.filter((e) => e.type === "wall");
  const floors = res.elements.filter((e) => e.type === "floor");
  const labels = res.elements.filter((e) => e.type === "label");
  assert.ok(walls.length >= 6);
  assert.equal(floors.length, 5);
  assert.equal(labels.length, 5);
  assert.equal(res.unmatched.doors.length, 0);
  assert.equal(res.unmatched.windows.length, 0);
  const openings = walls.flatMap((w) => w.params.openings);
  assert.ok(openings.some((o) => o.kind === "door"));
  assert.ok(openings.some((o) => o.kind === "window"));
});

test("roof, road, stair, column, beam, asset generators", () => {
  for (const type of ["gable", "hip", "flat"]) {
    const roof = makeRoof({ type, x: 0, y: 0, w: 10000, d: 8000, pitch: 30, overhang: 300 });
    assert.ok(roof.solids.length >= 1);
    assert.ok(roof.solids[0].vertices.length >= 4);
  }
  const road = makeRoad({ centerline: [{ x: 0, y: 0, z: 0 }, { x: 10000, y: 0, z: 0 }], width: 6000, thickness: 150 });
  assert.ok(road.solids.length >= 5);
  const stair = makeStair({ x: 0, y: 0, width: 1000, run: 3000, rise: 2800, steps: 15 });
  assert.equal(stair.solids.length, 15);
  const col = makeColumn({ x: 0, y: 0 });
  assert.equal(col.solids.length, 1);
  const beam = makeBeam({ start: [0, 0], end: [6000, 0] });
  assert.equal(beam.solids.length, 1);
  for (const type of ["table", "chair", "sofa", "bed", "cabinet", "tree", "lamp", "car"]) {
    const asset = makeAsset({ type, x: 1000, y: 1000 });
    assert.ok(asset.solids.length >= 1, `asset ${type}`);
  }
});

test("verify, repair, cleanup, selection", () => {
  const design = createDesign({ name: "Test" });
  const layout = defaultHouseRooms({ w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  const res = makeHouseLayout({ rooms: layout.rooms, doors: layout.doors, windows: layout.windows });
  addElements(design, res.elements);
  addElement(design, makeRoof({ type: "gable", x: 0, y: 0, w: 10000, d: 8000 }));
  const report = verifyDesign(design);
  assert.equal(report.ok, true);
  assert.equal(report.metrics.floorAreaM2, 80);
  assert.ok(report.metrics.wallLengthM > 0);
  const summary = designSummary(design);
  assert.equal(summary.counts.wall, res.walls.length);
  assert.ok(designToSolids(design).length > 0);

  const bad = createDesign({ name: "Bad" });
  addElement(bad, makeWall({ start: [0, 0], end: [0, 0] }));
  const badReport = verifyDesign(bad);
  assert.equal(badReport.ok, false);
  assert.ok(badReport.errors.some((e) => /zero length/.test(e)));
  const repaired = repairDesign(bad);
  assert.ok(repaired.fixes.length >= 1);

  const dup = createDesign({ name: "Dup" });
  const wall = makeWall({ start: [0, 0], end: [5000, 0] });
  addElement(dup, wall);
  addElement(dup, makeWall({ start: [0, 0], end: [5000, 0] }));
  const cleaned = cleanupDesign(dup);
  assert.equal(cleaned.report.removedDuplicates, 1);
  assert.equal(dup.elements.length, 1);
  const selected = selectElements(dup, { type: "wall" });
  assert.equal(selected.length, 1);
});
