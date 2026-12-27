import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { summarize, selmTakeoffCheck, renderReport } from "../benchmarks/takeoff-752high.mjs";

const data = JSON.parse(readFileSync(new URL("../benchmarks/data/752high.json", import.meta.url), "utf8"));

test("752 High St benchmark data: 9 apartments, 639.1 m², 34 window tags", () => {
  const s = summarize(data);
  assert.equal(s.apartments, 9);
  assert.equal(s.totalAreaM2, 639.1);
  assert.equal(s.totalDeckM2, 70.7);
  assert.equal(s.totalWindows, 34);
  assert.equal(s.uniqueWindowIds, 32);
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
  assert.match(report, /masih dalam pengerjaan/);
});
