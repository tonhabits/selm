import test from "node:test";
import assert from "node:assert/strict";
import { compileDSL } from "../src/core/dsl.js";
import { designToDXF, parseDXF, designFromDXF } from "../src/core/dxf.js";

const DSL = `
PROJECT name="DXF Test"
ROOM name=living x=0 y=0 w=6000 h=4000
ROOM name=bedroom x=6000 y=0 w=4000 h=4000
DOOR x=2000 y=0 width=900
WINDOW x=8000 y=0 width=1200 height=1500 sill=900
AUTOWALL thickness=150 height=2800
ROOF type=gable x=0 y=0 w=10000 d=4000 pitch=30
ROAD x1=0 y1=-3000 x2=10000 y2=-3000 width=6000
`;

test("designToDXF produces parseable DXF with layers and entities", () => {
  const { design } = compileDSL(DSL);
  const dxf = designToDXF(design);
  assert.ok(dxf.startsWith("0\nSECTION"));
  assert.ok(dxf.includes("ENTITIES"));
  assert.ok(dxf.includes("POLYLINE"));
  assert.ok(dxf.includes("VERTEX"));
  assert.ok(dxf.includes("AC1009"));
  assert.ok(dxf.includes("3DFACE"));
  const parsed = parseDXF(dxf);
  assert.ok(parsed.entities.length > 20);
  assert.ok(parsed.layers["A-WALL"]);
  assert.ok(parsed.layers["A-FLOOR"]);
  assert.ok(parsed.entities.some((e) => e.type === "POLYLINE" && e.points.length >= 2));
  assert.ok(parsed.entities.some((e) => e.type === "3DFACE"));
});

test("designFromDXF imports polylines and labels", () => {
  const { design } = compileDSL(DSL);
  const dxf = designToDXF(design, { include3D: false });
  const imported = designFromDXF(dxf);
  assert.ok(imported.elements.length > 0);
  assert.ok(imported.elements.some((e) => e.type === "polyline"));
  assert.ok(imported.elements.some((e) => e.type === "label"));
});
