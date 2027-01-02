import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { box } from "../src/core/solids.js";
import { makePolyline, makeLabel } from "../src/core/geometry.js";
import { createDesign, addElement, designSummary } from "../src/core/design-graph.js";
import { cleanupDesign } from "../src/core/cleanup.js";
import { repairLooseElement, designLooseGeometry, looseGeometryToCSV } from "../src/core/loose-geometry.js";
import { meshBoolean } from "../src/core/geometry-boolean.js";
import { exampleDefinition } from "../src/core/parametric-definition.js";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";

const A = () => box({ x: 0, y: 0, z: 0, w: 1000, d: 1000, h: 1000 });
const B = () => box({ x: 500, y: 0, z: 0, w: 1000, d: 1000, h: 1000 });
const SQUARE = () => [[0, 0], [1000, 0], [1000, 1000], [0, 1000]];
const DIRTY = () => {
  const a = A();
  return { vertices: [...a.vertices, [0, 0, 0], [5000, 5000, 5000]], faces: [[8, 3, 2, 1], ...a.faces.slice(1), [0, 1, 0], a.faces[1].slice()] };
};
const CSV_HEADER = "id,type,kind,valid,issues,closed,points,vertices,faces,hash,min_x,min_y,min_z,max_x,max_y,max_z";

function looseDesign() {
  const d = createDesign({ name: "Loose CSV" });
  addElement(d, { ...makeLabel({ text: "A", x: 50000, y: 50000, z: 0 }), id: "label_1" });
  addElement(d, { ...makePolyline({ points: [[0, 0], [1000, 0], [1000, 1000], [0, 1000]], closed: true, name: "Closed" }), id: "poly_1" });
  addElement(d, { id: "mesh_1", type: "mesh", name: "Box", layer: "0", material: null, params: { mesh: A() }, solids: [] });
  return d;
}

test("geometry-plumbing: loose CSV, cleanup empty mesh fix, and boolean weld tolerance (#159)", () => {
  const d = looseDesign();
  const geo = designLooseGeometry(d);
  assert.equal(geo.summary.elements, 3);
  const csv = looseGeometryToCSV(d);
  const lines = csv.split("\n");
  assert.equal(lines[0], CSV_HEADER);
  assert.equal(lines.length, 4);
  assert.ok(lines[1].startsWith("label_1,label,point,true,,false,1,0,0,"));
  assert.ok(lines[2].startsWith("poly_1,polyline,polyline,true,,true,4,4,1,"));
  assert.ok(lines[3].startsWith("mesh_1,mesh,mesh,true,,true,0,8,6,10de0109c859,0,0,0,1000,1000,1000"));
  assert.equal(looseGeometryToCSV(createDesign({ name: "Empty" })), CSV_HEADER);
  assert.equal(looseGeometryToCSV(d), csv);

  const removed = repairLooseElement({ id: "m_bad", type: "mesh", name: "Bad", params: { vertices: [[0, 0, 0]], faces: [[0, 0, 0]] } });
  assert.equal(removed.removed, true);
  const keptEmpty = repairLooseElement({ id: "m_empty", type: "mesh", name: "Empty", params: { vertices: [], faces: [] } });
  assert.equal(keptEmpty.removed, false);
  const dirty = createDesign({ name: "Cleanup Empty" });
  addElement(dirty, { id: "m_bad", type: "mesh", name: "Bad", layer: "0", material: null, params: { vertices: [[0, 0, 0]], faces: [[0, 0, 0]] }, solids: [] });
  const cleaned = cleanupDesign(dirty);
  assert.equal(cleaned.report.removedInvalid, 1);
  assert.equal(cleaned.design.elements.length, 0);
  assert.equal(designLooseGeometry(cleaned.design).summary.meshes, 0);

  const gapUnion = meshBoolean(A(), box({ x: 1000.5, y: 0, z: 0, w: 1000, d: 1000, h: 1000 }), "union");
  assert.equal(gapUnion.ok, true);
  assert.equal(gapUnion.hash, "eda84cc6f332");
  assert.equal(gapUnion.summary.shells, 2);
  assert.equal(gapUnion.summary.volumeMm3, 2000000000);
  const gapDiff = meshBoolean(A(), box({ x: 0, y: 0, z: 0, w: 999.5, d: 1000, h: 1000 }), "difference");
  assert.equal(gapDiff.ok, true);
  assert.equal(gapDiff.summary.closed, true);
  assert.equal(gapDiff.summary.volumeMm3, 500000);
  assert.equal(meshBoolean(A(), B(), "union").hash, "ab867c257595");
});

test("geometry-plumbing: runtime artifact + kernel/loose tools validate/repair/status/clear", async () => {
  const rt = new SelmRuntime({ name: "Baked", dataDir: await mkdtemp(join(tmpdir(), "selm-kernel-tools-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const names = rt.listTools().map((t) => t.name);
    for (const n of ["selm.kernel.validate", "selm.kernel.repair", "selm.kernel.status", "selm.kernel.clear", "selm.loose.summary", "selm.parametric.solve", "selm.parametric.bake", "selm.boolean.mesh", "selm.boolean.offset"]) {
      assert.ok(names.includes(n), `missing tool ${n}`);
    }
    let r = await rt.runTool("selm.kernel.validate", { mesh: A() });
    assert.equal(r.ok, true);
    assert.equal(r.summary.hash, "10de0109c859");
    assert.equal(rt.geometryKernel().last, "validate");
    assert.equal(rt.geometryKernel().hash, "10de0109c859");
    assert.equal(rt.geometryKernel().mesh, undefined);
    assert.ok(!JSON.stringify(rt.geometryKernel()).includes('"vertices":['));
    assert.equal(r.honestyNotes.length, 3);

    r = await rt.runTool("selm.kernel.validate", { mesh: DIRTY() });
    assert.equal(r.ok, false);
    assert.equal(r.summary.hash, "98a6dd511e0c");
    assert.ok(r.issues.includes("duplicate-vertex"));
    assert.equal(rt.geometryKernel().ok, false);
    assert.deepEqual(rt.geometryKernel().issues, r.issues);

    r = await rt.runTool("selm.kernel.repair", { mesh: DIRTY() });
    assert.equal(r.ok, true);
    assert.equal(r.summary.hash, "10de0109c859");
    assert.equal(r.mesh.vertices.length, 8);
    assert.equal(r.mesh.faces.length, 6);
    assert.equal(rt.geometryKernel().last, "repair");
    assert.equal(rt.geometryKernel().hash, "10de0109c859");
    assert.equal(rt.geometryKernel().mesh, undefined);

    r = await rt.runTool("selm.kernel.status");
    assert.equal(r.ok, true);
    assert.equal(r.loose.elements, 0);
    assert.equal(r.bounds.w, 0);
    assert.equal(r.artifact.last, "repair");
    assert.ok(r.honestyNotes.length >= 6);

    r = await rt.runTool("selm.loose.summary", { format: "csv" });
    assert.equal(r.ok, true);
    assert.equal(r.csv, CSV_HEADER);
    r = await rt.runTool("selm.loose.summary", { format: "xml" });
    assert.equal(r.ok, false);
    r = await rt.runTool("selm.kernel.validate", {});
    assert.equal(r.ok, false);
    r = await rt.runTool("selm.kernel.clear");
    assert.equal(r.ok, true);
    assert.equal(r.cleared, 1);
    assert.equal(rt.geometryKernel(), null);
    r = await rt.runTool("selm.kernel.clear");
    assert.equal(r.cleared, 0);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("geometry-plumbing: parametric solve/bake and boolean/offset tools with compact artifact", async () => {
  const rt = new SelmRuntime({ name: "Baked", dataDir: await mkdtemp(join(tmpdir(), "selm-kernel-core-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    let r = await rt.runTool("selm.parametric.solve", {});
    assert.equal(r.ok, true);
    assert.equal(r.hash, "4e705220418f");
    assert.deepEqual(r.counts, { nodes: 6, edges: 6, elements: 3, byType: { polyline: 2, mesh: 1 } });
    assert.deepEqual(r.bounds, { min: [0, 0, 0], max: [4000, 1500, 0], size: [4000, 1500, 0] });
    assert.equal(r.loose.hash, "6a0ddcd00fdc");
    assert.deepEqual(r.order, ["origin", "grid", "curves", "surface", "loose", "out"]);
    assert.equal(rt.geometryKernel().last, "parametric-solve");
    assert.equal(rt.geometryKernel().hash, "4e705220418f");
    assert.ok(!JSON.stringify(rt.geometryKernel()).includes('"vertices":['));

    r = await rt.runTool("selm.parametric.bake", {});
    assert.equal(r.ok, true);
    assert.equal(r.baked, 3);
    assert.equal(r.skipped, 0);
    assert.deepEqual(r.ids, ["bake_0001", "bake_0002", "bake_0003"]);
    assert.equal(r.hash, "75b17b011f79");
    assert.equal(r.designHash, "6568779fa701");
    assert.equal(r.solveHash, "4e705220418f");
    assert.equal(r.summary.elements, 3);
    assert.equal(rt.geometryKernel().last, "parametric-bake");
    assert.equal(rt.geometryKernel().summary.baked, 3);
    assert.equal(rt.geometryKernel().mesh, undefined);
    r = await rt.runTool("selm.parametric.bake", {});
    assert.equal(r.ok, true);
    assert.equal(r.baked, 0);
    assert.equal(r.skipped, 3);
    assert.deepEqual(r.ids, []);
    assert.equal(r.hash, "e70707d14de6");
    assert.equal(r.designHash, "6568779fa701");

    r = await rt.runTool("selm.loose.summary", {});
    assert.equal(r.ok, true);
    assert.equal(r.summary.elements, 3);
    assert.equal(r.summary.polylines, 2);
    assert.equal(r.summary.meshes, 1);
    assert.equal(r.summary.hash, "7235ab98cc9f");
    assert.equal(r.elements.length, 3);
    assert.equal(r.elements[0].id, "bake_0001");
    r = await rt.runTool("selm.loose.summary", { format: "csv" });
    assert.equal(r.csv.split("\n").length, 4);
    assert.ok(r.csv.includes("bake_0001,polyline,polyline,true,,false,3,0,0,"));

    r = await rt.runTool("selm.boolean.mesh", { a: A(), b: B(), op: "union" });
    assert.equal(r.ok, true);
    assert.equal(r.hash, "ab867c257595");
    assert.equal(r.cells, 3);
    assert.equal(r.summary.volumeMm3, 1500000000);
    assert.equal(rt.geometryKernel().last, "boolean");
    assert.equal(rt.geometryKernel().hash, "ab867c257595");
    assert.equal(rt.geometryKernel().mesh, undefined);
    r = await rt.runTool("selm.boolean.mesh", { a: A(), b: B(), op: "xor" });
    assert.equal(r.ok, false);
    assert.equal(r.code, "invalid-operation");
    assert.equal(rt.geometryKernel().ok, false);
    r = await rt.runTool("selm.boolean.mesh", {});
    assert.equal(r.ok, false);
    assert.equal(r.code, "invalid-input");

    r = await rt.runTool("selm.boolean.offset", { points: SQUARE(), delta: 100 });
    assert.equal(r.ok, true);
    assert.equal(r.hash, "5799a42121ab");
    assert.equal(r.summary.areaMm2, 1440000);
    assert.equal(r.summary.perimeterMm, 4800);
    assert.equal(rt.geometryKernel().last, "offset");
    assert.equal(rt.geometryKernel().hash, "5799a42121ab");
    r = await rt.runTool("selm.boolean.offset", { points: SQUARE(), delta: null });
    assert.equal(r.ok, false);
    assert.equal(r.code, "invalid-delta");
    r = await rt.runTool("selm.boolean.offset", { mesh: A(), delta: 100 });
    assert.equal(r.ok, true);
    assert.equal(r.hash, "c2788398aba7");
    assert.equal(r.summary.volumeMm3, 1728000000);
    r = await rt.runTool("selm.boolean.offset", {});
    assert.equal(r.ok, false);
    assert.equal(r.code, "invalid-input");

    r = await rt.runTool("selm.parametric.solve", { definition: {} });
    assert.equal(r.ok, false);
    assert.equal(rt.geometryKernel().last, "parametric-solve");
    assert.equal(rt.geometryKernel().ok, false);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("geometry-plumbing: HTTP endpoints, /api/state compaction, loose CSV, and error handling", async () => {
  const rt = new SelmRuntime({ name: "API Kernel", dataDir: await mkdtemp(join(tmpdir(), "selm-kernel-http-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      let res = await fetch(`${base}/api/kernel/status`);
      assert.equal(res.status, 200);
      let data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.artifact, null);
      assert.equal(data.loose.elements, 0);
      assert.equal(data.bounds.w, 0);

      res = await fetch(`${base}/api/export/loose.csv`);
      assert.equal(res.status, 200);
      assert.match(res.headers.get("content-disposition") || "", /attachment; filename="selm-loose\.csv"/);
      assert.equal(await res.text(), CSV_HEADER);

      res = await fetch(`${base}/api/parametric-definition/example`);
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.deepEqual(data.definition, exampleDefinition());
      assert.equal(data.defaults.version, "1.0");
      assert.equal(data.honestyNotes.length, 3);

      res = await fetch(`${base}/api/kernel/validate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mesh: A() }) });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.summary.hash, "10de0109c859");
      assert.equal(rt.geometryKernel().last, "validate");

      res = await fetch(`${base}/api/kernel/validate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mesh: DIRTY() }) });
      assert.equal(res.status, 400);
      data = await res.json();
      assert.equal(data.ok, false);
      assert.ok(data.issues.includes("duplicate-vertex"));
      assert.equal(rt.geometryKernel().ok, false);

      res = await fetch(`${base}/api/kernel/repair`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mesh: DIRTY() }) });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.summary.hash, "10de0109c859");
      assert.equal(rt.geometryKernel().last, "repair");

      res = await fetch(`${base}/api/kernel/validate`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
      assert.equal(res.status, 400);
      res = await fetch(`${base}/api/kernel/validate`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(res.status, 400);

      res = await fetch(`${base}/api/parametric-definition/solve`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.hash, "4e705220418f");
      assert.equal(data.counts.elements, 3);

      res = await fetch(`${base}/api/parametric-definition/bake`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.baked, 3);
      assert.deepEqual(data.ids, ["bake_0001", "bake_0002", "bake_0003"]);
      assert.equal(data.summary.elements, 3);
      assert.equal(rt.project.design.elements.length, 3);

      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.artifacts["geometry-kernel"], undefined);
      assert.equal(state.geometryKernel.last, "parametric-bake");
      assert.equal(state.geometryKernel.ok, true);
      assert.equal(state.geometryKernel.summary.baked, 3);
      assert.equal(state.summary.loose.elements, 3);
      assert.ok(!JSON.stringify(state.geometryKernel).includes('"mesh":{'));
      assert.ok(!JSON.stringify(state.artifacts).includes("geometry-kernel"));

      res = await fetch(`${base}/api/export/loose.csv`);
      assert.equal(res.status, 200);
      const csvText = await res.text();
      assert.equal(csvText.split("\n").length, 4);
      assert.ok(csvText.includes("bake_0001,polyline,polyline,true,,false,3,0,0,"));
      assert.ok(csvText.includes("bake_0003,mesh,mesh,"));
      assert.equal(csvText, looseGeometryToCSV(rt.project.design));

      res = await fetch(`${base}/api/parametric-definition/bake`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.baked, 0);
      assert.equal(data.skipped, 3);

      res = await fetch(`${base}/api/geometry/boolean`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: A(), b: B(), op: "union" }) });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.hash, "ab867c257595");
      assert.equal(data.summary.volumeMm3, 1500000000);
      res = await fetch(`${base}/api/geometry/boolean`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ a: A(), b: B(), op: "xor" }) });
      assert.equal(res.status, 400);
      data = await res.json();
      assert.equal(data.code, "invalid-operation");

      res = await fetch(`${base}/api/geometry/offset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ points: SQUARE(), delta: 100 }) });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.hash, "5799a42121ab");
      assert.equal(data.summary.areaMm2, 1440000);
      res = await fetch(`${base}/api/geometry/offset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ mesh: A(), delta: 100 }) });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.hash, "c2788398aba7");
      assert.equal(data.summary.volumeMm3, 1728000000);
      res = await fetch(`${base}/api/geometry/offset`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ points: SQUARE(), delta: null }) });
      assert.equal(res.status, 400);
      data = await res.json();
      assert.equal(data.code, "invalid-delta");

      res = await fetch(`${base}/api/kernel`, { method: "DELETE" });
      assert.equal(res.status, 200);
      data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.cleared, 1);
      assert.equal(rt.geometryKernel(), null);
      res = await fetch(`${base}/api/kernel`, { method: "DELETE" });
      data = await res.json();
      assert.equal(data.cleared, 0);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("geometry-plumbing: UI card markers/order, app.js hooks, served core modules, and cross-process CSV determinism", async () => {
  const rt = new SelmRuntime({ name: "UI Kernel", dataDir: await mkdtemp(join(tmpdir(), "selm-kernel-ui-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-kernel"', 'id="kernel-summary"', 'id="kernel-list"', 'id="kernel-meta"',
        'id="kernel-mesh"', 'id="kernel-mesh-b"', 'id="kernel-bool-op"', 'id="kernel-offset-delta"',
        'id="btn-kernel-validate"', 'id="btn-kernel-repair"', 'id="btn-kernel-boolean"', 'id="btn-kernel-offset"',
        'id="kernel-param-def"', 'id="btn-kernel-param-example"', 'id="btn-kernel-param-solve"', 'id="btn-kernel-param-bake"',
        'id="kernel-param-result"', 'id="btn-kernel-clear"', 'id="link-loose-csv"', 'href="/api/export/loose.csv"',
        "selm-loose.csv", 'id="kernel-honesty"',
        "Kernel hanya validasi/repair mesh loose", "Definisi parametrik lite", "bukan runtime Grasshopper/GH2",
        "Boolean hanya kotak sejajar sumbu", "Artifact lokal (geometry-kernel)",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const planPos = pageHtml.indexOf('id="m5-planrecognize"');
      const kernelPos = pageHtml.indexOf('id="m5-kernel"');
      const pdfPos = pageHtml.indexOf('id="m5-pdfjs"');
      assert.ok(planPos >= 0 && kernelPos > planPos && pdfPos > kernelPos, "kartu kernel setelah plan-recognition sebelum PDF JS");

      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of [
        "loadKernelCard", "kernelValidate", "kernelRepair", "kernelBoolean", "kernelOffset",
        "kernelParamExample", "kernelParamSolve", "kernelParamBake", "kernelClear",
        "/api/kernel/status", "/api/kernel/validate", "/api/kernel/repair", "/api/kernel",
        "/api/geometry/boolean", "/api/geometry/offset", "/api/parametric-definition/example",
        "/api/parametric-definition/solve", "/api/parametric-definition/bake",
        "btn-kernel-validate", "btn-kernel-param-bake",
      ]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      for (const [path, needle] of [
        ["/core/geometry-kernel.js", "export function validateLooseMesh"],
        ["/core/loose-geometry.js", "export function looseGeometryToCSV"],
        ["/core/parametric-definition.js", "export function solveDefinition"],
        ["/core/geometry-boolean.js", "export function meshBoolean"],
      ]) {
        const r = await fetch(`${base}${path}`);
        assert.equal(r.status, 200);
        assert.ok((await r.text()).includes(needle), `${path} missing ${needle}`);
      }
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }

  const localCsv = looseGeometryToCSV(looseDesign());
  const script = 'import { box } from "./src/core/solids.js"; import { makePolyline, makeLabel } from "./src/core/geometry.js"; import { createDesign, addElement } from "./src/core/design-graph.js"; import { looseGeometryToCSV } from "./src/core/loose-geometry.js"; const d = createDesign({ name: "Loose CSV" }); addElement(d, { ...makeLabel({ text: "A", x: 50000, y: 50000, z: 0 }), id: "label_1" }); addElement(d, { ...makePolyline({ points: [[0, 0], [1000, 0], [1000, 1000], [0, 1000]], closed: true, name: "Closed" }), id: "poly_1" }); addElement(d, { id: "mesh_1", type: "mesh", name: "Box", layer: "0", material: null, params: { mesh: box({ x: 0, y: 0, z: 0, w: 1000, d: 1000, h: 1000 }) }, solids: [] }); process.stdout.write(looseGeometryToCSV(d));';
  const fresh = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8" });
  assert.equal(fresh.status, 0, fresh.stderr);
  assert.equal(fresh.stdout, localCsv);
});
