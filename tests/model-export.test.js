import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  MODEL_FORMATS, modelMeshes, meshTriangles, exportSummary, meshToGLB, meshToOBJ, meshToSTL, meshToIFC, validateModelExport,
} from "../src/core/model-export.js";

async function houseRuntime(name = "Model Export Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-model-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("exportSummary locks reviewer figures: 27 elements, 42 solids, 336 vertices, 262 faces, 504 triangles", async () => {
  const rt = await houseRuntime();
  const design = rt.project.design;
  const s = exportSummary(design);
  assert.equal(s.elements, 27);
  assert.equal(s.meshes, 42);
  assert.equal(s.vertices, 336);
  assert.equal(s.faces, 262);
  assert.equal(s.triangles, 504);
  assert.deepEqual(s.bounds, { min: [-75, -75, -150], max: [10075, 8075, 2800], w: 10150, d: 8150, h: 2950 });
  assert.deepEqual(s.trisByMaterial, { brick: 444, concrete: 60 });
  assert.deepEqual(s.trisByLayer, { "A-WALL": 444, "A-FLOOR": 60 });
  assert.deepEqual(s.layers, ["A-WALL", "A-FLOOR"]);
  assert.deepEqual(s.materials, ["brick", "concrete"]);
  assert.deepEqual(s.formats, MODEL_FORMATS);
  assert.match(s.hash, /^[0-9a-f]{12}$/);
  const meshes = modelMeshes(design);
  assert.equal(meshes.length, 27);
  assert.equal(meshes.reduce((n, m) => n + m.solids.length, 0), 42);
  assert.equal(meshes.reduce((n, m) => n + meshTriangles(m), 0), 504);
  const v = validateModelExport(design);
  assert.equal(v.ok, true);
  assert.equal(v.checks.length, 5);
  assert.ok(v.checks.every((c) => c.ok));
  assert.match(v.hash, /^[0-9a-f]{12}$/);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("meshToGLB emits valid glTF 2.0 binary with 10080 B buffer, meters and linear material colors", async () => {
  const rt = await houseRuntime();
  const meshes = modelMeshes(rt.project.design);
  const glb = meshToGLB(meshes);
  const buf = Buffer.from(glb.bytes);
  assert.equal(buf.slice(0, 4).toString("utf8"), "glTF");
  assert.equal(buf.readUInt32LE(4), 2);
  assert.equal(buf.readUInt32LE(8), buf.length);
  assert.equal(glb.bufferBytes, 10080);
  assert.equal(glb.nodes, 27);
  assert.equal(glb.meshes, 27);
  assert.equal(glb.primitives, 42);
  assert.equal(glb.accessors, 84);
  assert.equal(glb.bufferViews, 84);
  assert.equal(glb.triangles, 504);
  const jsonLen = buf.readUInt32LE(12);
  assert.equal(buf.readUInt32LE(16), 0x4e4f534a);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString("utf8"));
  assert.equal(json.asset.version, "2.0");
  assert.equal(json.nodes.length, 27);
  assert.equal(json.meshes.length, 27);
  assert.equal(json.materials.length, 2);
  assert.equal(json.buffers[0].byteLength, 10080);
  const brick = json.materials.find((m) => m.name === "brick");
  assert.deepEqual(brick.pbrMetallicRoughness.baseColorFactor, [0.4621, 0.1301, 0.0123, 1]);
  const concrete = json.materials.find((m) => m.name === "concrete");
  assert.deepEqual(concrete.pbrMetallicRoughness.baseColorFactor, [0.3231, 0.3231, 0.3231, 1]);
  const first = json.accessors[0];
  assert.ok(first.max[0] <= 10.075 && first.max[2] <= 2.8, "positions converted mm to meters");
  const binLen = buf.readUInt32LE(20 + jsonLen);
  assert.equal(binLen, 10080);
  assert.equal(buf.readUInt32LE(24 + jsonLen), 0x004e4942);
  const glb2 = meshToGLB(meshes);
  assert.equal(glb.hash, glb2.hash);
  assert.deepEqual(Buffer.from(glb.bytes), Buffer.from(glb2.bytes));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("meshToOBJ and meshToSTL give 336 v / 262 f / 27 o, MTL colors, 504 facets and 25284 B binary", async () => {
  const rt = await houseRuntime();
  const meshes = modelMeshes(rt.project.design);
  const obj = meshToOBJ(meshes);
  assert.equal(obj.vertices, 336);
  assert.equal(obj.faces, 262);
  assert.equal(obj.triangles, 504);
  assert.equal(obj.objects, 27);
  assert.ok(obj.obj.includes("mtllib selm-model.mtl"));
  assert.ok(obj.obj.includes("usemtl brick") && obj.obj.includes("usemtl concrete"));
  assert.equal((obj.obj.match(/^v /gm) || []).length, 336);
  assert.equal((obj.obj.match(/^f /gm) || []).length, 262);
  assert.equal((obj.obj.match(/^o /gm) || []).length, 27);
  assert.ok(obj.mtl.includes("newmtl brick") && obj.mtl.includes("Kd 0.7098 0.3961 0.1137"));
  assert.ok(obj.mtl.includes("newmtl concrete") && obj.mtl.includes("Kd 0.6039 0.6039 0.6039"));
  const ascii = meshToSTL(meshes);
  assert.equal(ascii.triangles, 504);
  assert.equal((ascii.text.match(/facet normal/g) || []).length, 504);
  assert.ok(ascii.text.startsWith("solid selm-model") && ascii.text.trim().endsWith("endsolid selm-model"));
  const binary = meshToSTL(meshes, { binary: true });
  assert.equal(binary.bytes.length, 25284);
  assert.equal(Buffer.from(binary.bytes).readUInt32LE(80), 504);
  assert.equal(meshToOBJ(meshes).hash, obj.hash);
  assert.equal(meshToSTL(meshes, { binary: true }).hash, binary.hash);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("meshToIFC emits IFC4 SPF lite with 27 proxies, 42 breps, 262 faces, loops and mm units", async () => {
  const rt = await houseRuntime();
  const meshes = modelMeshes(rt.project.design);
  const ifc = meshToIFC(meshes);
  assert.ok(ifc.text.startsWith("ISO-10303-21;"));
  assert.ok(ifc.text.includes("FILE_SCHEMA(('IFC4'))"));
  assert.ok(ifc.text.includes("IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)"));
  assert.ok(ifc.text.includes("ENDSEC;"));
  assert.ok(ifc.text.trimEnd().endsWith("END-ISO-10303-21;"));
  assert.equal(ifc.counts.proxies, 27);
  assert.equal(ifc.counts.breps, 42);
  assert.equal(ifc.counts.faces, 262);
  assert.equal(ifc.counts.loops, 262);
  assert.ok(ifc.counts.points >= 336);
  assert.equal((ifc.text.match(/IFCBUILDINGELEMENTPROXY/g) || []).length, 27);
  assert.equal((ifc.text.match(/IFCFACETEDBREP/g) || []).length, 42);
  assert.equal((ifc.text.match(/IFCFACE\(/g) || []).length, 262);
  assert.equal((ifc.text.match(/IFCCARTESIANPOINT/g) || []).length, ifc.counts.points);
  assert.ok((ifc.text.match(/IFCRELAGGREGATES/g) || []).length >= 1);
  assert.ok((ifc.text.match(/IFCRELCONTAINEDINSPATIALSTRUCTURE/g) || []).length >= 1);
  assert.ok(!ifc.text.includes("##"));
  assert.equal(meshToIFC(meshes).hash, ifc.hash);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("meshToIFC psets option adds Pset_SELMCommon + IfcRelDefinesByProperties without changing geometry counts", async () => {
  const rt = await houseRuntime();
  const meshes = modelMeshes(rt.project.design);
  const base = meshToIFC(meshes);
  const ps = meshToIFC(meshes, { psets: true });
  assert.equal(base.counts.psets, 0);
  assert.ok(!base.text.includes("IFCPROPERTYSET"));
  assert.equal(ps.counts.proxies, 27);
  assert.equal(ps.counts.breps, 42);
  assert.equal(ps.counts.faces, 262);
  assert.equal(ps.counts.loops, 262);
  assert.equal(ps.counts.points, 368);
  assert.equal(ps.counts.psets, 27);
  assert.equal((ps.text.match(/IFCPROPERTYSET\(/g) || []).length, 27);
  assert.equal((ps.text.match(/IFCRELDEFINESBYPROPERTIES\(/g) || []).length, 27);
  assert.equal((ps.text.match(/'Pset_SELMCommon'/g) || []).length, 27);
  assert.ok(ps.text.includes("IFCPROPERTYSINGLEVALUE('ElementId',$,"));
  assert.ok(ps.text.includes("IFCPROPERTYSINGLEVALUE('Roughness',$,"));
  assert.ok(ps.text.includes("IFCPROPERTYSINGLEVALUE('Opacity',$,"));
  assert.ok(!ps.text.includes("##"));
  assert.equal(meshToIFC(meshes, { psets: true }).hash, ps.hash);
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${baseUrl}/api/export/model.ifc?psets=1`);
    assert.equal(res.status, 200);
    assert.ok((res.headers.get("content-disposition") || "").includes("selm-model-pset.ifc"));
    const text = await res.text();
    assert.ok(text.includes("IFCPROPERTYSET"));
    assert.ok(!text.includes("##"));
    const page = await fetch(`${baseUrl}/`).then((r) => r.text());
    assert.ok(page.includes("link-model-ifc-pset"));
    assert.ok(page.includes("/api/export/model.ifc?psets=1"));
    const tool = await rt.runTool("selm.export.model", { format: "ifc", psets: true });
    assert.equal(tool.counts.psets, 27);
    assert.ok(tool.text.includes("IFCPROPERTYSET"));
    const toolBase = await rt.runTool("selm.export.model", { format: "ifc" });
    assert.equal(toolBase.counts.psets, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("model export API, tools, UI markup and empty design 400", async () => {
  const rt = await houseRuntime("Model Export Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const glbRes = await fetch(`${base}/api/export/model.glb`);
    assert.equal(glbRes.status, 200);
    assert.ok((glbRes.headers.get("content-type") || "").includes("model/gltf-binary"));
    assert.ok((glbRes.headers.get("content-disposition") || "").includes("selm-model.glb"));
    const glbBuf = Buffer.from(await glbRes.arrayBuffer());
    assert.equal(glbBuf.slice(0, 4).toString("utf8"), "glTF");
    assert.ok(glbBuf.length > 10000);
    assert.equal(glbBuf.readUInt32LE(8), glbBuf.length);

    const stlRes = await fetch(`${base}/api/export/model.stl?binary=1`);
    assert.equal(stlRes.status, 200);
    assert.ok((stlRes.headers.get("content-type") || "").includes("model/stl"));
    assert.ok((stlRes.headers.get("content-disposition") || "").includes("selm-model.stl"));
    const stlBuf = Buffer.from(await stlRes.arrayBuffer());
    assert.equal(stlBuf.length, 25284);
    assert.equal(stlBuf.readUInt32LE(80), 504);

    const objRes = await fetch(`${base}/api/export/model?format=obj`);
    assert.equal(objRes.status, 200);
    assert.ok((objRes.headers.get("content-disposition") || "").includes("selm-model.obj"));
    const objText = await objRes.text();
    assert.equal((objText.match(/^v /gm) || []).length, 336);

    const mtlRes = await fetch(`${base}/api/export/model.mtl`);
    assert.equal(mtlRes.status, 200);
    assert.ok((await mtlRes.text()).includes("newmtl brick"));

    const ifcRes = await fetch(`${base}/api/export/model.ifc`);
    assert.equal(ifcRes.status, 200);
    assert.ok((ifcRes.headers.get("content-type") || "").includes("application/x-step"));
    assert.ok((ifcRes.headers.get("content-disposition") || "").includes("selm-model.ifc"));
    assert.ok((await ifcRes.text()).includes("FILE_SCHEMA(('IFC4'))"));

    const sumRes = await fetch(`${base}/api/export/model/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.elements, 27);
    assert.equal(sum.meshes, 42);
    assert.equal(sum.triangles, 504);
    assert.match(sum.hash, /^[0-9a-f]{12}$/);

    const bad = await fetch(`${base}/api/export/model?format=xyz`);
    assert.equal(bad.status, 400);
    const badJson = await bad.json();
    assert.equal(badJson.ok, false);

    const summaryTool = await rt.runTool("selm.export.model", {});
    assert.equal(summaryTool.ok, true);
    assert.equal(summaryTool.summary.triangles, 504);
    const glbTool = await rt.runTool("selm.export.model", { format: "glb" });
    assert.equal(glbTool.ok, true);
    assert.equal(glbTool.bytesLength, glbBuf.length);
    assert.equal(Buffer.from(glbTool.bytes, "base64").slice(0, 4).toString("utf8"), "glTF");
    const stlTool = await rt.runTool("selm.export.model", { format: "stl", binary: true });
    assert.equal(stlTool.bytesLength, 25284);
    const ifcTool = await rt.runTool("selm.export.model", { format: "ifc" });
    assert.equal(ifcTool.counts.proxies, 27);
    const unknownTool = await rt.runTool("selm.export.model", { format: "xyz" });
    assert.equal(unknownTool.ok, false);
    const stepTool = await rt.runTool("selm.export.model", { format: "step" });
    assert.equal(stepTool.ok, true);
    const tf3Tool = await rt.runTool("selm.export.model", { format: "3mf" });
    assert.equal(tf3Tool.ok, true);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-modelexport"));
    assert.ok(pageHtml.includes("link-model-glb") && pageHtml.includes("link-model-obj") && pageHtml.includes("link-model-stl") && pageHtml.includes("link-model-ifc"));
    assert.ok(pageHtml.includes("/api/export/model.glb"));
    assert.ok(pageHtml.includes("model-export-summary"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadModelExportCard"));

    const empty = new SelmRuntime({ name: "Empty Model Web", dataDir: await mkdtemp(join(tmpdir(), "selm-model-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/export/model.glb`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No elements in design");
      const es = await fetch(`http://127.0.0.1:${s2.port}/api/export/model/summary`);
      assert.equal(es.status, 400);
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
