import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  BIM_IFC_VERSION, BIM_CLASS_MAP, BIM_PSET_NAMES, BIM_HONESTY_NOTES,
  bimClassify, bimPSets, bimToIFC, ifcToDesign, bimSummary, validateBIM,
} from "../src/core/bim-native.js";

async function houseRuntime(name = "BIM Native Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-bim-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("bimClassify maps types and locks 27 elements -> 22 products (17 IfcWall + 5 IfcSlab), 5 labels skipped", async () => {
  assert.equal(BIM_IFC_VERSION, "IFC4");
  assert.deepEqual(BIM_CLASS_MAP, {
    wall: "IfcWall", floor: "IfcSlab", door: "IfcDoor", window: "IfcWindow",
    column: "IfcColumn", beam: "IfcBeam", roof: "IfcRoof", stair: "IfcStair",
    railing: "IfcRailing", label: null,
  });
  assert.deepEqual(BIM_PSET_NAMES, ["Pset_WallCommon", "Pset_SlabCommon", "Pset_DoorCommon", "Pset_WindowCommon", "Pset_SELMCommon"]);
  assert.ok(BIM_HONESTY_NOTES.length >= 3);
  assert.equal(BIM_CLASS_MAP.door, "IfcDoor");
  assert.equal(BIM_CLASS_MAP.window, "IfcWindow");
  assert.equal(BIM_CLASS_MAP.column, "IfcColumn");
  assert.equal(BIM_CLASS_MAP.beam, "IfcBeam");
  assert.equal(BIM_CLASS_MAP.roof, "IfcRoof");
  assert.equal(BIM_CLASS_MAP.stair, "IfcStair");
  assert.equal(BIM_CLASS_MAP.railing, "IfcRailing");

  const rt = await houseRuntime();
  try {
    const c = bimClassify(rt.project.design);
    assert.equal(c.ok, true);
    assert.equal(c.total, 27);
    assert.equal(c.products, 22);
    assert.equal(c.skippedLabels, 5);
    assert.deepEqual(c.classes, { IfcWall: 17, IfcSlab: 5 });
    assert.deepEqual(c.byType, { wall: 17, floor: 5, label: 5 });
    assert.deepEqual(bimClassify({ elements: [] }), { ok: false, error: "No elements in design" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("bimPSets: 22 elements, 44 PSet (17 WallCommon + 5 SlabCommon + 22 SELMCommon), 220 properties, material values", async () => {
  const rt = await houseRuntime();
  try {
    const list = bimPSets(rt.project.design);
    assert.equal(list.length, 22);
    const counts = {};
    let props = 0;
    for (const entry of list) {
      for (const pset of entry.psets) {
        counts[pset.name] = (counts[pset.name] || 0) + 1;
        props += pset.props.length;
      }
    }
    assert.deepEqual(counts, { Pset_WallCommon: 17, Pset_SlabCommon: 5, Pset_SELMCommon: 22 });
    assert.equal(props, 220);
    assert.equal(list.reduce((s, e) => s + e.psets.length, 0), 44);

    const wall = list.find((e) => e.ifcClass === "IfcWall");
    assert.equal(wall.psets[0].name, "Pset_WallCommon");
    assert.equal(wall.psets[0].props.length, 3);
    assert.deepEqual(wall.psets[0].props.map((p) => [p.name, p.type, p.value]), [
      ["Reference", "IfcLabel", wall.elementId],
      ["IsExternal", "IfcBoolean", false],
      ["LoadBearing", "IfcBoolean", true],
    ]);
    const selm = wall.psets.find((p) => p.name === "Pset_SELMCommon");
    assert.equal(selm.props.length, 7);
    assert.deepEqual(selm.props.map((p) => p.name), ["ElementId", "Type", "Layer", "Material", "Color", "Roughness", "Opacity"]);
    assert.equal(selm.props.find((p) => p.name === "Roughness").value, 0.9);
    assert.equal(selm.props.find((p) => p.name === "Opacity").value, 1);
    assert.equal(selm.props.find((p) => p.name === "Material").value, "brick");

    const slab = list.find((e) => e.ifcClass === "IfcSlab");
    assert.equal(slab.psets[0].name, "Pset_SlabCommon");
    assert.equal(slab.psets[0].props.length, 3);
    const slabSelm = slab.psets.find((p) => p.name === "Pset_SELMCommon");
    assert.equal(slabSelm.props.find((p) => p.name === "Roughness").value, 0.85);
    assert.equal(slabSelm.props.find((p) => p.name === "Material").value, "concrete");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("bimToIFC emits typed IFC4 with 42 breps, 44 psets, 22 rels, 220 props; psets:false disables PSet; deterministic", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    const ifc = bimToIFC(design);
    assert.equal(ifc.ok, true);
    assert.ok(ifc.text.startsWith("ISO-10303-21;"));
    assert.ok(ifc.text.includes("FILE_SCHEMA(('IFC4'))"));
    assert.ok(ifc.text.includes("IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)"));
    assert.ok(ifc.text.trimEnd().endsWith("END-ISO-10303-21;"));
    assert.deepEqual(ifc.counts, {
      products: 22, walls: 17, slabs: 5, breps: 42, faces: 262, loops: 262,
      points: 368, psets: 44, rels: 22, props: 220, skippedLabels: 5,
    });
    assert.equal((ifc.text.match(/IFCWALL\(/g) || []).length, 17);
    assert.equal((ifc.text.match(/IFCSLAB\(/g) || []).length, 5);
    assert.equal((ifc.text.match(/IFCFACETEDBREP/g) || []).length, 42);
    assert.equal((ifc.text.match(/IFCFACE\(/g) || []).length, 262);
    assert.equal((ifc.text.match(/IFCPROPERTYSET\(/g) || []).length, 44);
    assert.equal((ifc.text.match(/IFCRELDEFINESBYPROPERTIES\(/g) || []).length, 22);
    assert.equal((ifc.text.match(/IFCPROPERTYSINGLEVALUE\(/g) || []).length, 220);
    assert.equal((ifc.text.match(/IFCCARTESIANPOINT/g) || []).length, 368);
    assert.ok(ifc.text.includes("IFCWALL(") && ifc.text.includes(".STANDARD.)"));
    assert.ok(ifc.text.includes("IFCSLAB(") && ifc.text.includes(".FLOOR.)"));
    assert.ok(ifc.text.includes("'Pset_WallCommon'"));
    assert.ok(ifc.text.includes("'Pset_SlabCommon'"));
    assert.ok(ifc.text.includes("'Pset_SELMCommon'"));
    assert.ok(ifc.text.includes("IFCBOOLEAN(.F.)"));
    assert.ok(ifc.text.includes("IFCBOOLEAN(.T.)"));
    assert.ok(!ifc.text.includes("##"));
    assert.match(ifc.hash, /^[0-9a-f]{12}$/);

    const again = bimToIFC(design);
    assert.equal(again.hash, ifc.hash);
    assert.equal(again.text, ifc.text);

    const noPsets = bimToIFC(design, { psets: false });
    assert.equal(noPsets.counts.products, 22);
    assert.equal(noPsets.counts.psets, 0);
    assert.equal(noPsets.counts.rels, 0);
    assert.equal(noPsets.counts.props, 0);
    assert.ok(!noPsets.text.includes("IFCPROPERTYSET"));

    const valid = validateBIM(design);
    assert.equal(valid.ok, true);
    assert.equal(valid.checks.length, 4);
    assert.ok(valid.checks.every((c) => c.ok));
    assert.deepEqual(valid.checks.map((c) => c.name), ["classification", "psets", "determinism", "roundtrip"]);

    const summary = bimSummary(design);
    assert.equal(summary.ok, true);
    assert.equal(summary.version, "IFC4");
    assert.equal(summary.products, 22);
    assert.equal(summary.psets, 44);
    assert.equal(summary.props, 220);
    assert.equal(summary.hash, ifc.hash);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("ifcToDesign round-trips demo: 22 elements (17 wall + 5 floor), 42 solids, 336 v / 262 f / 504 tris, same bounds", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    const ifc = bimToIFC(design);
    const rt1 = ifcToDesign(ifc.text);
    assert.equal(rt1.ok, true);
    assert.equal(rt1.design.name, "IFC Import");
    assert.equal(rt1.design.elements.length, 22);
    assert.equal(rt1.design.elements.filter((e) => e.type === "wall").length, 17);
    assert.equal(rt1.design.elements.filter((e) => e.type === "floor").length, 5);
    assert.equal(rt1.design.elements.some((e) => e.type === "label"), false);
    assert.deepEqual(rt1.summary, {
      elements: 22, walls: 17, floors: 5, solids: 42, vertices: 336, faces: 262, triangles: 504,
      bounds: { min: [-75, -75, -150], max: [10075, 8075, 2800], w: 10150, d: 8150, h: 2950 },
    });
    assert.match(rt1.hash, /^[0-9a-f]{12}$/);
    const wall = rt1.design.elements.find((e) => e.type === "wall");
    assert.equal(wall.layer, "A-WALL");
    assert.equal(wall.material, "brick");
    assert.ok(wall.id.startsWith("wall_"));
    assert.ok(wall.solids.length >= 1 && wall.solids[0].vertices.length > 0 && wall.solids[0].faces.length > 0);
    const floor = rt1.design.elements.find((e) => e.type === "floor");
    assert.equal(floor.material, "concrete");
    assert.equal(floor.layer, "A-FLOOR");

    const rt2 = ifcToDesign(ifc.text);
    assert.equal(rt2.hash, rt1.hash);
    assert.deepEqual(rt2.summary, rt1.summary);
    assert.deepEqual(rt2.design, rt1.design);

    assert.deepEqual(ifcToDesign("random text, not IFC"), { ok: false, error: "Unsupported IFC subset" });
    assert.deepEqual(ifcToDesign("ISO-10303-21;\nDATA;\n#1=IFCPROJECT('x');\nENDSEC;"), { ok: false, error: "Unsupported IFC subset" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("BIM API, tools and UI markup: summary, export ifc, psets=0, import round-trip, empty 400", async () => {
  const rt = await houseRuntime("BIM Native Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const sumRes = await fetch(`${base}/api/bim/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.ok, true);
    assert.equal(sum.version, "IFC4");
    assert.equal(sum.products, 22);
    assert.equal(sum.classes.IfcWall, 17);
    assert.equal(sum.classes.IfcSlab, 5);
    assert.equal(sum.psets, 44);
    assert.equal(sum.props, 220);
    assert.match(sum.hash, /^[0-9a-f]{12}$/);

    const ifcRes = await fetch(`${base}/api/export/bim.ifc`);
    assert.equal(ifcRes.status, 200);
    assert.ok((ifcRes.headers.get("content-type") || "").includes("application/x-step"));
    assert.ok((ifcRes.headers.get("content-disposition") || "").includes("selm-bim.ifc"));
    const ifcText = await ifcRes.text();
    assert.equal((ifcText.match(/IFCWALL\(/g) || []).length, 17);
    assert.equal((ifcText.match(/IFCSLAB\(/g) || []).length, 5);
    assert.equal((ifcText.match(/IFCPROPERTYSET\(/g) || []).length, 44);
    assert.ok(ifcText.includes("'Pset_WallCommon'") && ifcText.includes("'Pset_SELMCommon'"));

    const noPsetRes = await fetch(`${base}/api/export/bim.ifc?psets=0`);
    assert.equal(noPsetRes.status, 200);
    const noPsetText = await noPsetRes.text();
    assert.ok(!noPsetText.includes("IFCPROPERTYSET"));
    assert.equal((noPsetText.match(/IFCWALL\(/g) || []).length, 17);

    const impRes = await fetch(`${base}/api/bim/import`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: ifcText }),
    });
    assert.equal(impRes.status, 200);
    const imp = await impRes.json();
    assert.equal(imp.ok, true);
    assert.equal(imp.summary.elements, 22);
    assert.equal(imp.summary.walls, 17);
    assert.equal(imp.summary.floors, 5);
    assert.equal(imp.summary.solids, 42);
    assert.equal(imp.summary.vertices, 336);
    assert.equal(imp.summary.faces, 262);
    assert.equal(imp.summary.triangles, 504);
    assert.deepEqual(imp.summary.bounds, { min: [-75, -75, -150], max: [10075, 8075, 2800], w: 10150, d: 8150, h: 2950 });

    const badImp = await fetch(`${base}/api/bim/import`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: "random text" }),
    });
    assert.equal(badImp.status, 400);
    const badJson = await badImp.json();
    assert.equal(badJson.ok, false);
    assert.equal(badJson.error, "Unsupported IFC subset");

    const sumTool = await rt.runTool("selm.bim.summary", {});
    assert.equal(sumTool.ok, true);
    assert.equal(sumTool.products, 22);
    assert.equal(sumTool.psets, 44);
    assert.equal(sumTool.hash, sum.hash);
    const ifcTool = await rt.runTool("selm.bim.ifc", { format: "ifc" });
    assert.equal(ifcTool.ok, true);
    assert.equal(ifcTool.counts.products, 22);
    assert.equal(ifcTool.artifact, "selm-bim.ifc");
    assert.ok(ifcTool.text.includes("IFCWALL("));
    const ifcToolNoPsets = await rt.runTool("selm.bim.ifc", { format: "ifc", psets: false });
    assert.equal(ifcToolNoPsets.counts.psets, 0);
    assert.ok(!ifcToolNoPsets.text.includes("IFCPROPERTYSET"));
    const summaryTool = await rt.runTool("selm.bim.ifc", { format: "summary" });
    assert.equal(summaryTool.ok, true);
    assert.equal(summaryTool.psets, 44);
    const importTool = await rt.runTool("selm.bim.import", { text: ifcText });
    assert.equal(importTool.ok, true);
    assert.equal(importTool.summary.elements, 22);
    const badTool = await rt.runTool("selm.bim.import", { text: "random text" });
    assert.equal(badTool.ok, false);
    assert.equal(badTool.error, "Unsupported IFC subset");

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-bim"));
    assert.ok(pageHtml.includes("btn-bim-build"));
    assert.ok(pageHtml.includes("link-bim-ifc"));
    assert.ok(pageHtml.includes("bim-summary"));
    assert.ok(pageHtml.includes("/api/export/bim.ifc"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadBimCard"));

    const empty = new SelmRuntime({ name: "Empty BIM Web", dataDir: await mkdtemp(join(tmpdir(), "selm-bim-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/bim/summary`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No elements in design");
      const ex = await fetch(`http://127.0.0.1:${s2.port}/api/export/bim.ifc`);
      assert.equal(ex.status, 400);
      assert.equal((await ex.json()).error, "No elements in design");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
