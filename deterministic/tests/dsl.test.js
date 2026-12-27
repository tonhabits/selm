import test from "node:test";
import assert from "node:assert/strict";
import { compileDSL, designToDSL, parseDSL, parseNumber } from "../src/core/dsl.js";
import { designSummary } from "../src/core/design-graph.js";

const SAMPLE = `
PROJECT name="Rumah 2BR"
UNITS mm
ROOM name=living x=0 y=0 w=6000 h=4000
ROOM name=bedroom x=6000 y=0 w=4000 h=4000
DOOR x=2000 y=0 width=900 height=2100
WINDOW x=8000 y=0 width=1200 height=1500 sill=900
AUTOWALL thickness=150 height=2800
ROOF type=gable x=0 y=0 w=10000 d=4000 pitch=30 overhang=300
ROAD x1=0 y1=-3000 z1=0 x2=10000 y2=-3000 z2=0 width=6000 thickness=150
COLUMN x=0 y=0 w=300 d=300 height=2800
STAIR x=500 y=500 width=1000 run=3000 rise=2800 steps=15
ASSET type=table x=3000 y=2000
SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8 step=2000
`;

test("parseNumber handles units", () => {
  assert.equal(parseNumber("10m"), 10000);
  assert.equal(parseNumber("150cm"), 1500);
  assert.equal(parseNumber("2800"), 2800);
  assert.equal(parseNumber("2.5m"), 2500);
});

test("compileDSL builds a valid deterministic design", () => {
  const res = compileDSL(SAMPLE);
  assert.deepEqual(res.errors, []);
  assert.equal(res.design.name, "Rumah 2BR");
  const s = designSummary(res.design);
  assert.equal(s.floorAreaM2, 40);
  assert.equal(s.counts.roof, 1);
  assert.equal(s.counts.road, 1);
  assert.equal(s.counts.column, 1);
  assert.equal(s.counts.stair, 1);
  assert.equal(s.counts.asset, 1);
  assert.equal(s.counts.sunlight, 1);
  const walls = res.design.elements.filter((e) => e.type === "wall");
  const openings = walls.flatMap((w) => w.params.openings);
  assert.equal(openings.length, 2);
  assert.ok(openings.some((o) => o.kind === "door"));
  assert.ok(openings.some((o) => o.kind === "window"));
});

test("designToDSL round-trips through compileDSL", () => {
  const first = compileDSL(SAMPLE);
  const dsl = designToDSL(first.design);
  const second = compileDSL(dsl);
  assert.deepEqual(second.errors, []);
  const a = designSummary(first.design);
  const b = designSummary(second.design);
  assert.equal(a.floorAreaM2, b.floorAreaM2);
  assert.equal(a.counts.wall, b.counts.wall);
  assert.equal(a.counts.roof, b.counts.roof);
  assert.equal(a.counts.road, b.counts.road);
});

test("invalid DSL reports errors", () => {
  const res = compileDSL("BOGUS x=1\nROOM name=a x=0 y=0 w=0 h=1000\nWALL x1=0 y1=0");
  assert.ok(res.errors.length >= 3);
  const parsed = parseDSL("WALL x1=0 y1=0 x2=1000 y2=0 thickness=150");
  assert.equal(parsed.statements[0].cmd, "WALL");
  assert.equal(parsed.statements[0].args.thickness, "150");
});

test("explicit WALL + DOOR attaches opening", () => {
  const res = compileDSL("WALL x1=0 y1=0 x2=6000 y2=0 thickness=150 height=2800\nDOOR x=3000 y=0 width=900 height=2100");
  assert.deepEqual(res.errors, []);
  const wall = res.design.elements.find((e) => e.type === "wall");
  assert.equal(wall.params.openings.length, 1);
  assert.equal(wall.params.openings[0].kind, "door");
  assert.ok(wall.params.openings[0].offset > 0);
});
