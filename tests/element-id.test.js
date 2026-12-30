import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { createDesign, addElement } from "../src/core/design-graph.js";
import { bimToIFC } from "../src/core/bim-native.js";
import { dwgFromDesign } from "../src/core/dwg-native.js";
import { skpFromDesign } from "../src/core/skp-import.js";

async function houseRuntime(name = "Element ID Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-elid-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("createDesign id is dsg_0001; addElement generates wall_0001, wall_0002 sequentially", () => {
  const design = createDesign({ name: "ID Test" });
  assert.equal(design.id, "dsg_0001");
  assert.deepEqual(design.elements, []);
  const a = addElement(design, { type: "wall", name: "Wall A" });
  const b = addElement(design, { type: "wall", name: "Wall B" });
  assert.equal(a.id, "wall_0001");
  assert.equal(b.id, "wall_0002");
  const f = addElement(design, { type: "floor", name: "Floor" });
  assert.equal(f.id, "floor_0003");
  assert.deepEqual(design.elements.map((e) => e.id), ["wall_0001", "wall_0002", "floor_0003"]);
});

test("explicit ids are respected and new sequential ids skip existing numbers (anti-collision)", () => {
  const design = createDesign({ name: "Loaded Design" });
  const explicit = addElement(design, { id: "wall_0001", type: "wall", name: "Loaded wall" });
  assert.equal(explicit.id, "wall_0001");
  const next = addElement(design, { type: "wall", name: "New wall" });
  assert.equal(next.id, "wall_0002");
  const explicit2 = addElement(design, { id: "custom-abc", type: "wall", name: "Custom" });
  assert.equal(explicit2.id, "custom-abc");
  const next2 = addElement(design, { type: "wall", name: "Next wall" });
  assert.equal(next2.id, "wall_0003");
  assert.equal(new Set(design.elements.map((e) => e.id)).size, design.elements.length);
});

test("two fresh runtimes with the same house layout produce identical deterministic element ids (27 elements)", async () => {
  const rt1 = await houseRuntime("Element ID A");
  const rt2 = await houseRuntime("Element ID B");
  try {
    const ids1 = rt1.project.design.elements.map((e) => e.id);
    const ids2 = rt2.project.design.elements.map((e) => e.id);
    assert.equal(ids1.length, 27);
    assert.deepEqual(ids1, ids2);
    assert.equal(ids1[0], "wall_0001");
    assert.equal(ids1[16], "wall_0017");
    assert.equal(ids1[17], "floor_0018");
    assert.equal(rt1.project.design.id, "dsg_0001");
    assert.equal(rt2.project.design.id, "dsg_0001");
    const again = await rt1.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
    assert.equal(again.ok, true);
    const after = rt1.project.design.elements.map((e) => e.id);
    assert.equal(after.length, 54);
    assert.equal(new Set(after).size, 54);
    assert.equal(after[27], "wall_0028");
  } finally {
    await rm(rt1.dataDir, { recursive: true, force: true });
    await rm(rt2.dataDir, { recursive: true, force: true });
  }
});

test("exports on two fresh runtimes give identical IFC/DWG/SKP hash and bytesLength (portable across processes)", async () => {
  const rt1 = await houseRuntime("Element ID Export");
  const rt2 = await houseRuntime("Element ID Export");
  try {
    const d1 = rt1.project.design;
    const d2 = rt2.project.design;
    const ifc1 = bimToIFC(d1, { psets: true });
    const ifc2 = bimToIFC(d2, { psets: true });
    assert.equal(ifc1.ok, true);
    assert.equal(ifc2.ok, true);
    assert.equal(ifc1.hash, ifc2.hash);
    assert.equal(ifc1.text, ifc2.text);
    assert.match(ifc1.hash, /^[0-9a-f]{12}$/);

    const dwg1 = dwgFromDesign(d1);
    const dwg2 = dwgFromDesign(d2);
    assert.equal(dwg1.ok, true);
    assert.equal(dwg2.ok, true);
    assert.equal(dwg1.hash, dwg2.hash);
    assert.equal(dwg1.bytesLength, dwg2.bytesLength);
    assert.equal(dwg1.bytesLength, 23545);

    const skp1 = skpFromDesign(d1);
    const skp2 = skpFromDesign(d2);
    assert.equal(skp1.ok, true);
    assert.equal(skp2.ok, true);
    assert.equal(skp1.hash, skp2.hash);
    assert.equal(skp1.bytesLength, skp2.bytesLength);
    assert.equal(skp1.headerHex, "fffeff0e53006b00");
  } finally {
    await rm(rt1.dataDir, { recursive: true, force: true });
    await rm(rt2.dataDir, { recursive: true, force: true });
  }
});
