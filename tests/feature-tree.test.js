import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  FEATURE_TREE_KINDS, buildFeatureTree, flattenFeatureTree, searchFeatureTree,
  featureTreeSummary, featureTreeToCSV, toggleFeatureGroup,
} from "../src/core/feature-tree.js";

async function houseRuntime(name = "Feature Tree Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-feature-tree-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("buildFeatureTree demo house groups layers and flattenFeatureTree emits root + groups + 27 leaves", async () => {
  const rt = await houseRuntime();
  try {
    assert.deepEqual(FEATURE_TREE_KINDS, ["group", "element"]);
    const tree = buildFeatureTree(rt.project.design);
    assert.equal(tree.kind, "group");
    assert.equal(tree.id, "tree:root");
    assert.equal(tree.label, rt.project.name);
    assert.equal(tree.count, 27);
    const byLayer = Object.fromEntries(tree.children.map((g) => [g.label, g.count]));
    assert.deepEqual(byLayer, { "A-WALL": 17, "A-FLOOR": 5, "A-ANNO": 5 });
    for (const group of tree.children) {
      assert.equal(group.kind, "group");
      assert.equal(group.id, `tree:layer:${group.layer}`);
      assert.equal(group.visible, true);
      assert.equal(group.children.length, group.count);
      assert.equal(group.count, group.children.reduce((sum, el) => sum + el.count, 0));
    }
    const rows = flattenFeatureTree(tree);
    assert.equal(rows.length, tree.children.length + 27 + 1);
    assert.deepEqual(rows[0], { depth: 0, id: "tree:root", kind: "group", label: rt.project.name, type: null, layer: null, count: 27 });
    assert.equal(rows.filter((r) => r.kind === "element").length, 27);
    assert.ok(rows.some((r) => r.depth === 2 && r.kind === "element" && r.id === "wall_0001" && r.layer === "A-WALL" && r.count === 1));

    const extra = { ...rt.project.design, elements: [...rt.project.design.elements, { id: "note_0001", type: "note", name: "No layer" }] };
    const extraTree = buildFeatureTree(extra);
    const noLayer = extraTree.children.find((g) => g.label === "(no layer)");
    assert.ok(noLayer);
    assert.equal(noLayer.count, 1);
    assert.equal(extraTree.count, 28);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("featureTreeSummary is deterministic with stable hash and leaves sorted by id after reversed insertion", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    const a = featureTreeSummary(design);
    const b = featureTreeSummary(design);
    assert.equal(a.hash, b.hash);
    assert.match(a.hash, /^[0-9a-f]{12}$/);
    assert.equal(a.groups, 3);
    assert.equal(a.elements, 27);
    assert.equal(a.maxDepth, 2);
    assert.equal(a.byLayer["A-WALL"], 17);
    assert.equal(a.byLayer["A-FLOOR"], 5);
    assert.equal(a.byLayer["A-ANNO"], 5);
    assert.equal(a.emptyGroups, 9);

    const reversed = { ...design, elements: [...design.elements].reverse() };
    const tree = buildFeatureTree(reversed);
    assert.equal(featureTreeSummary(reversed).hash, a.hash);
    for (const group of tree.children) {
      const ids = group.children.map((el) => el.id);
      assert.deepEqual(ids, [...ids].sort());
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("searchFeatureTree filters by layer and featureTreeToCSV emits header plus one row per node", async () => {
  const rt = await houseRuntime();
  try {
    const tree = buildFeatureTree(rt.project.design);
    const found = searchFeatureTree(tree, "wall");
    assert.equal(found.count, 17);
    assert.equal(found.children.length, 1);
    assert.equal(found.children[0].label, "A-WALL");
    assert.equal(found.children[0].count, 17);
    assert.equal(found.children[0].children.length, 17);
    assert.ok(found.children[0].children.every((el) => el.kind === "element" && el.layer === "A-WALL"));
    assert.equal(searchFeatureTree(tree, "WALL").children[0].label, "A-WALL");
    assert.equal(searchFeatureTree(tree, "no-such-feature").children.length, 0);

    const csv = featureTreeToCSV(tree);
    const lines = csv.split("\n");
    assert.equal(lines[0], "path,kind,id,type,count");
    assert.equal(lines.length - 1, tree.children.length + 27 + 1);
    assert.equal(lines.length, tree.children.length + 27 + 2);
    assert.ok(!csv.includes("\r"));
    assert.ok(lines.some((line) => line.includes("A-WALL") && line.includes("tree:layer:A-WALL")));
    assert.ok(lines.some((line) => line.includes("wall_0001") && line.includes("Wall 1")));

    const quoted = buildFeatureTree({ name: 'Rumah "A", Blok B', layers: { "A-WALL": { visible: true } }, elements: [{ id: "w1", type: "wall", name: "Dinding, utama", layer: "A-WALL" }] });
    const qcsv = featureTreeToCSV(quoted);
    assert.ok(qcsv.includes('"Rumah ""A"", Blok B / A-WALL"'));
    assert.ok(qcsv.includes('Rumah ""A"", Blok B / A-WALL / Dinding, utama'));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("toggleFeatureGroup updates existing layer visibility and returns null for unknown layers", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    const updated = toggleFeatureGroup(design, "A-WALL", false);
    assert.ok(updated);
    assert.equal(updated.visible, false);
    assert.equal(design.layers["A-WALL"].visible, false);
    assert.equal(toggleFeatureGroup(design, "A-WALL", true).visible, true);
    assert.equal(design.layers["A-WALL"].visible, true);
    assert.equal(toggleFeatureGroup(design, "A-NOPE", true), null);
    assert.equal("A-NOPE" in design.layers, false);
    assert.equal(Object.keys(design.layers).length, 12);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("feature tree API, tools and UI: GET tree/csv, toggle validation, index.html and app.js markers", async () => {
  const rt = await houseRuntime("Feature Tree Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res1 = await fetch(`${base}/api/feature-tree`);
    assert.equal(res1.status, 200);
    const data1 = await res1.json();
    assert.equal(data1.ok, true);
    assert.equal(data1.tree.kind, "group");
    assert.equal(data1.tree.children.length, 3);
    assert.equal(data1.rows.length, 31);
    assert.equal(data1.summary.elements, 27);
    assert.equal(data1.summary.groups, 3);
    assert.equal(data1.summary.maxDepth, 2);
    assert.equal(data1.summary.byLayer["A-WALL"], 17);
    assert.match(data1.summary.hash, /^[0-9a-f]{12}$/);
    const res2 = await fetch(`${base}/api/feature-tree`);
    const data2 = await res2.json();
    assert.equal(data2.summary.hash, data1.summary.hash);

    const csvRes = await fetch(`${base}/api/feature-tree.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").startsWith("text/csv"));
    assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-feature-tree\.csv"/);
    const csvText = await csvRes.text();
    assert.equal(csvText.split("\n")[0], "path,kind,id,type,count");
    assert.equal(csvText.split("\n").length, 32);

    const badRes = await fetch(`${base}/api/feature-tree/toggle`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ layer: "A-NOPE", visible: false }) });
    assert.equal(badRes.status, 400);
    const bad = await badRes.json();
    assert.equal(bad.ok, false);

    const okRes = await fetch(`${base}/api/feature-tree/toggle`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ layer: "A-WALL", visible: false }) });
    assert.equal(okRes.status, 200);
    const ok = await okRes.json();
    assert.equal(ok.ok, true);
    assert.equal(ok.layers["A-WALL"].visible, false);
    assert.equal(rt.project.design.layers["A-WALL"].visible, false);
    const verify = await rt.runTool("selm.design.verify");
    assert.equal(verify.ok, true);

    const sumTool = await rt.runTool("selm.tree.summary");
    assert.equal(sumTool.ok, true);
    assert.equal(sumTool.groups, 3);
    assert.equal(sumTool.elements, 27);
    assert.match(sumTool.hash, /^[0-9a-f]{12}$/);
    const csvTool = await rt.runTool("selm.tree.summary", { csv: true });
    assert.equal(csvTool.ok, true);
    assert.ok(csvTool.csv.startsWith("path,kind,id,type,count\n"));
    const toggleTool = await rt.runTool("selm.tree.toggle", { layer: "A-FLOOR", visible: false });
    assert.equal(toggleTool.ok, true);
    assert.equal(toggleTool.report.ok, true);
    assert.equal(toggleTool.layers["A-FLOOR"].visible, false);
    const restoreTool = await rt.runTool("selm.tree.toggle", { layer: "A-WALL", visible: true });
    assert.equal(restoreTool.ok, true);
    assert.equal(restoreTool.layers["A-WALL"].visible, true);
    const badTool = await rt.runTool("selm.tree.toggle", { layer: "A-NOPE", visible: true });
    assert.equal(badTool.ok, false);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of ['data-m5="tree"', 'id="m5-view-tree"', 'id="m5-tree-search"', 'id="m5-tree"', "FEATURE TREE", "Bukan", "riwayat parametrik", "sketch"]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["renderFeatureTree", "flattenFeatureTree", "searchFeatureTree", "/api/feature-tree/toggle", "/core/feature-tree.js"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/feature-tree.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function buildFeatureTree"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
