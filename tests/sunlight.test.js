import test from "node:test";
import assert from "node:assert/strict";
import { solarPosition, sunVector, rayAABB, sunlightAnalysis, analyzeDesignSunlight } from "../src/core/sunlight.js";
import { compileDSL } from "../src/core/dsl.js";

test("solar position: equator equinox noon is near zenith", () => {
  const p = solarPosition({ date: "2026-03-21", lat: 0, lon: 0, hour: 12, tz: 0 });
  assert.ok(p.altitude > 85, `altitude ${p.altitude}`);
});

test("solar position: Jakarta June noon altitude ~60 deg", () => {
  const p = solarPosition({ date: "2026-06-21", lat: -6.2, lon: 106.8, hour: 12, tz: 7 });
  assert.ok(p.altitude > 55 && p.altitude < 65, `altitude ${p.altitude}`);
  assert.ok(p.azimuth >= 0 && p.azimuth <= 360);
});

test("rayAABB detects blocking", () => {
  const origin = [0, 0, 10];
  const dir = sunVector(45, 90);
  const hit = rayAABB(origin, dir, [100, -100, 0], [200, 100, 1000]);
  assert.notEqual(hit, null);
  const miss = rayAABB(origin, sunVector(45, 270), [100, -100, 0], [200, 100, 1000]);
  assert.equal(miss, null);
});

test("sunlight analysis returns grid and stats", () => {
  const res = sunlightAnalysis({
    obstacles: [{ min: [4000, 3000, 0], max: [6000, 5000, 6000] }],
    grid: { x: 0, y: 0, w: 10000, d: 8000, step: 2000 },
    date: "2026-06-21", lat: -6.2, lon: 106.8, tz: 7,
  });
  assert.equal(res.points.length, 20);
  assert.ok(res.stats.avg > 0);
  assert.ok(res.stats.max >= res.stats.min);
  assert.ok(res.noon.altitude > 0);
});

test("analyzeDesignSunlight works on compiled design", () => {
  const { design } = compileDSL("ROOM name=a x=0 y=0 w=6000 h=4000\nAUTOWALL\nROOF type=gable x=0 y=0 w=6000 d=4000");
  const res = analyzeDesignSunlight(design, { step: 2000 });
  assert.ok(res.points.length > 0);
  assert.ok(res.stats.samples > 0);
});
