import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { summarize, selmTakeoffCheck, renderReport } from "../benchmarks/takeoff-752high.mjs";

const data = JSON.parse(readFileSync(new URL("../benchmarks/data/752high.json", import.meta.url), "utf8"));

test("752 High St benchmark data: 9 apartments, 639.1 m², 34 plan tags + 38 schedule rows", () => {
  const s = summarize(data);
  assert.equal(s.apartments, 9);
  assert.equal(s.totalAreaM2, 639.1);
  assert.equal(s.totalDeckM2, 70.7);
  assert.equal(s.totalWindows, 34);
  assert.equal(s.uniqueWindowIds, 32);
  assert.equal(s.windowScheduleRows, 38);
  assert.equal(s.windowFrameAreaM2, 153.104);
  assert.equal(s.windowGlazedAreaM2, 115.93);
  assert.equal(s.planTagsVsSchedule, 4);
  assert.equal(s.entryDoors, 9);
  assert.equal(s.entryDoorAreaM2, 19.44);
  assert.equal(s.vectorAreaTotalM2, 637.54);
  assert.equal(s.vectorAreaErrorPct, -0.243);
  assert.equal(s.vectorDeckTotalM2, 70.8);
  assert.equal(s.perApartment.find((a) => a.name === "APARTMENT 5").areaM2, 51);
});

test("SELM takeoff engine reproduces the architect's printed areas", () => {
  const check = selmTakeoffCheck(data);
  assert.equal(check.computedAreaM2, 639.1);
  assert.equal(check.expectedAreaM2, 639.1);
  assert.equal(check.errorPct, 0);
});

test("benchmark report renders measured figures and honest caveat", () => {
  const report = renderReport(data, summarize(data), selmTakeoffCheck(data));
  assert.match(report, /639\.1 m²/);
  assert.match(report, /34/);
  assert.match(report, /38/);
  assert.match(report, /637\.54/);
  assert.match(report, /-0\.243%/);
  assert.match(report, /9/);
  assert.match(report, /deterministic\//);
  assert.match(report, /Catatan jujur/);
});
