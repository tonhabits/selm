import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { SelmRuntime } from "../src/agent/runtime.js";
import { createDesign, addElement, designToSolids, designSummary, DESIGN_STAMP } from "../src/core/design-graph.js";
import { bimToIFC } from "../src/core/bim-native.js";
import { dwgFromDesign, designFromDwg } from "../src/core/dwg-native.js";
import { skpFromDesign, designFromSkp } from "../src/core/skp-import.js";

// SPEC: docs/element-id-deterministic.md — element ids come from a counter over
// the design, never from a clock or a random source, so two fresh processes
// building the same design produce the same ids and the same IFC text/hash.

const EXPECTED_IDS = [
  ...Array.from({ length: 17 }, (_, i) => `wall_${String(i + 1).padStart(4, "0")}`),
  ...Array.from({ length: 5 }, (_, i) => `floor_${String(i + 1).padStart(4, "0")}`),
  ...Array.from({ length: 5 }, (_, i) => `label_${String(i + 1).padStart(4, "0")}`),
];

async function houseRuntime(name = "Element Id Determinism") {
  const rt = new SelmRuntime({
    name,
    dataDir: await mkdtemp(join(tmpdir(), "selm-id-")),
    sketchupUrl: "http://127.0.0.1:1",
  });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

const sha12 = (value) => createHash("sha256").update(value).digest("hex").slice(0, 12);

test("createDesign gives a deterministic design id and sequential element ids", () => {
  const a = createDesign({ name: "A" });
  const b = createDesign({ name: "B" });
  assert.equal(a.id, "dsg_0001");
  assert.equal(b.id, "dsg_0001");
  assert.ok(!/\d{6,}/.test(a.id), "design id must not carry a timestamp");
  assert.equal(DESIGN_STAMP, "1970-01-01T00:00:00.000Z");
  assert.equal(a.meta.createdAt, DESIGN_STAMP);
  assert.equal(a.meta.updatedAt, DESIGN_STAMP);

  const first = addElement(a, { type: "wall", name: "W1" });
  const second = addElement(a, { type: "wall", name: "W2" });
  const third = addElement(a, { type: "column", name: "C1" });
  assert.equal(first.id, "wall_0001");
  assert.equal(second.id, "wall_0002");
  assert.equal(third.id, "column_0001");
  assert.deepEqual(
    a.elements.map((e) => e.id),
    ["wall_0001", "wall_0002", "column_0001"],
  );
});

test("explicit ids are respected and new ids skip numbers already taken", () => {
  const design = createDesign({ name: "Reloaded" });
  addElement(design, { id: "wall_0001", type: "wall", name: "Existing" });
  const next = addElement(design, { type: "wall", name: "New" });
  assert.equal(next.id, "wall_0002");

  const fromCaller = addElement(design, { id: "custom_abc", type: "wall", name: "Named" });
  assert.equal(fromCaller.id, "custom_abc");
  const after = addElement(design, { type: "floor", name: "F1" });
  assert.equal(after.id, "floor_0001");

  const ids = design.elements.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, "ids stay unique inside one design");
});

test("two fresh runtimes lay out the same house with identical element ids", async () => {
  const a = await houseRuntime("Ids A");
  const b = await houseRuntime("Ids B");
  const idsA = a.project.design.elements.map((e) => e.id);
  const idsB = b.project.design.elements.map((e) => e.id);
  assert.equal(idsA.length, 27);
  assert.deepEqual(idsA, idsB);
  assert.deepEqual(idsA, EXPECTED_IDS);
  assert.equal(a.project.design.id, "dsg_0001");
  assert.equal(b.project.design.id, "dsg_0001");
});

test("IFC/DWG/SKP export hash and bytesLength are identical across two fresh runtimes; round-trip stays identical", async () => {
  const a = await houseRuntime("Export A");
  const b = await houseRuntime("Export B");

  const ifcA = bimToIFC(a.project.design, { psets: true });
  const ifcB = bimToIFC(b.project.design, { psets: true });
  const textA = typeof ifcA === "string" ? ifcA : ifcA.text;
  const textB = typeof ifcB === "string" ? ifcB : ifcB.text;
  assert.equal(textA.length, textB.length);
  assert.equal(sha12(textA), sha12(textB), "IFC hash must be portable across processes");
  assert.ok(textA.includes("dsg_0001") || textA.includes("wall_0001"), "ids are embedded in the IFC text");

  for (const [name, exportFn, importFn] of [
    ["DWG", dwgFromDesign, designFromDwg],
    ["SKP", skpFromDesign, designFromSkp],
  ]) {
    const expA = exportFn(a.project.design);
    const expB = exportFn(b.project.design);
    assert.equal(expA.ok, true, `${name} export ok`);
    assert.equal(expB.ok, true, `${name} export ok`);
    assert.equal(expA.hash, expB.hash, `${name} hash must be portable across processes`);
    assert.equal(expA.bytesLength, expB.bytesLength, `${name} bytesLength must be portable across processes`);
    const backA = importFn(expA.bytes);
    const backB = importFn(expB.bytes);
    assert.equal(backA.ok, true, `${name} import ok`);
    assert.equal(backB.ok, true, `${name} import ok`);
    assert.equal(backA.design.elements.length, 27, `${name} round-trip keeps 27 elements`);
    assert.equal(backB.design.elements.length, 27, `${name} round-trip keeps 27 elements`);
    assert.deepEqual(backA.solids ?? backA.stats?.solids, backB.solids ?? backB.stats?.solids);
  }
});
test("two fresh runtimes export identical selm.export.json bytes and stable meta stamp", async () => {
  const a = await houseRuntime("Export JSON");
  const b = await houseRuntime("Export JSON");
  const dirA = await mkdtemp(join(tmpdir(), "selm-json-a-"));
  const dirB = await mkdtemp(join(tmpdir(), "selm-json-b-"));
  const pathA = join(dirA, "design.json");
  const pathB = join(dirB, "design.json");
  const rA = await a.runTool("selm.export.json", { path: pathA });
  const rB = await b.runTool("selm.export.json", { path: pathB });
  assert.equal(rA.ok, true);
  assert.equal(rB.ok, true);
  assert.equal(rA.bytes, rB.bytes);
  const bufA = await readFile(pathA);
  const bufB = await readFile(pathB);
  assert.equal(bufA.length, bufB.length);
  assert.equal(sha12(bufA), sha12(bufB), "export JSON hash must be portable across fresh runtimes");
  const textA = bufA.toString("utf8");
  assert.equal(textA, bufB.toString("utf8"));
  assert.ok(!/20\d\d-\d\d-\d\dT\d\d:/.test(textA), "export must not embed wall-clock timestamps");
  const parsed = JSON.parse(textA);
  assert.equal(parsed.meta.createdAt, DESIGN_STAMP);
  assert.equal(parsed.meta.updatedAt, DESIGN_STAMP);
  assert.deepEqual(designToSolids(a.project.design), designToSolids(b.project.design));
  assert.deepEqual(designSummary(a.project.design), designSummary(b.project.design));
});
