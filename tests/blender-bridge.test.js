import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  BLENDER_DEFAULTS, BLENDER_HONESTY_NOTES, blenderStatus, blenderPayload, blenderScript, blenderRun, validateBlenderBridge,
} from "../src/bridges/blender.js";

async function houseRuntime(name = "Blender Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-blender-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("blenderStatus returns the status shape and script-only mode when Blender is absent", async () => {
  assert.equal(BLENDER_DEFAULTS.TIMEOUT_MS, 30000);
  assert.equal(BLENDER_DEFAULTS.UNIT_SCALE, 0.001);
  assert.equal(BLENDER_DEFAULTS.SCRIPT_VERSION, "1.0");
  assert.ok(BLENDER_HONESTY_NOTES.length >= 3);
  const st = await blenderStatus({ force: true });
  assert.equal(typeof st.ok, "boolean");
  assert.equal(typeof st.installed, "boolean");
  assert.equal(typeof st.bin, "string");
  assert.ok("version" in st);
  assert.ok(st.mode === "headless" || st.mode === "script-only");
  assert.equal(st.mode, st.installed ? "headless" : "script-only");
  if (!st.installed) {
    assert.equal(st.ok, false);
    assert.equal(st.mode, "script-only");
  }
});

test("blenderPayload maps the demo house to 22 solid objects, 5 skipped labels and 2 materials", async () => {
  const rt = await houseRuntime("Blender Payload");
  try {
    const p = blenderPayload(rt.project.design);
    assert.equal(p.ok, true);
    assert.equal(p.objects.length, 22);
    assert.equal(p.skippedLabels, 5);
    assert.equal(p.vertices, 336);
    assert.equal(p.faces, 262);
    assert.equal(p.triangles, 504);
    assert.equal(p.materials.length, 2);
    const brick = p.materials.find((m) => m.name === "brick");
    const concrete = p.materials.find((m) => m.name === "concrete");
    assert.deepEqual(brick.baseColorLinear, [0.4621, 0.1301, 0.0123, 1]);
    assert.equal(brick.roughness, 0.9);
    assert.equal(brick.metallic, 0);
    assert.equal(brick.transmission, 0);
    assert.equal(brick.ior, 1.5);
    assert.deepEqual(concrete.baseColorLinear, [0.3231, 0.3231, 0.3231, 1]);
    assert.equal(concrete.roughness, 0.85);
    assert.deepEqual(p.bounds.min, [-75, -75, -150]);
    assert.deepEqual(p.bounds.max, [10075, 8075, 2800]);
    assert.deepEqual(p.bounds.size, [10150, 8150, 2950]);
    assert.equal(p.objects.filter((o) => o.type === "wall").length, 17);
    assert.equal(p.objects.filter((o) => o.type === "floor").length, 5);
    const empty = blenderPayload({ elements: [] });
    assert.equal(empty.ok, false);
    assert.equal(empty.error, "No mesh objects in design");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("blenderScript is deterministic bpy text with conditional GLB/save and locked counts", async () => {
  const rt = await houseRuntime("Blender Script");
  try {
    const s = blenderScript(rt.project.design);
    assert.equal(s.ok, true);
    assert.equal(s.objects, 22);
    assert.equal(s.vertices, 336);
    assert.equal(s.faces, 262);
    assert.equal(s.triangles, 504);
    assert.equal(s.materials, 2);
    assert.equal(s.skippedLabels, 5);
    assert.match(s.hash, /^[0-9a-f]{12}$/);
    assert.equal(s.bytes, Buffer.byteLength(s.text, "utf8"));
    assert.ok(s.lines > 20);
    for (const marker of ["import bpy", "read_factory_settings", "from_pydata", "Principled BSDF", "SELM_BLENDER_OK", "collection = bpy.data.collections.new('SELM')"]) {
      assert.ok(s.text.includes(marker), marker);
    }
    assert.ok(!s.text.includes("export_scene.gltf"));
    assert.ok(!s.text.includes("save_as_mainfile"));
    assert.ok(!/https?:\/\//.test(s.text));
    const again = blenderScript(rt.project.design);
    assert.equal(again.text, s.text);
    assert.equal(again.hash, s.hash);
    const glb = blenderScript(rt.project.design, { exportGlb: true });
    assert.ok(glb.text.includes("export_scene.gltf"));
    assert.ok(glb.text.includes("export_format='GLB'"));
    assert.ok(!glb.text.includes("save_as_mainfile"));
    const blend = blenderScript(rt.project.design, { saveBlend: true });
    assert.ok(blend.text.includes("save_as_mainfile"));
    assert.ok(!blend.text.includes("export_scene.gltf"));
    const both = blenderScript(rt.project.design, { exportGlb: true, saveBlend: true });
    assert.ok(both.text.includes("export_scene.gltf") && both.text.includes("save_as_mainfile"));
    assert.notEqual(both.hash, s.hash);
    const empty = blenderScript({ elements: [] });
    assert.equal(empty.ok, false);
    assert.equal(empty.error, "No mesh objects in design");
    const val = validateBlenderBridge(rt.project.design);
    assert.equal(val.ok, true);
    assert.ok(val.checks.every((c) => c.ok));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("blenderRun without Blender returns script-only error and does not throw", async () => {
  const rt = await houseRuntime("Blender Run");
  try {
    const res = await blenderRun(rt.project.design);
    assert.equal(res.ok, false);
    assert.equal(res.error, "Blender not found (script-only mode)");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("Blender bridge API, tools, artifact, 400 errors and UI markup", async () => {
  const rt = await houseRuntime("Blender Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const stRes = await fetch(`${base}/api/blender/status`);
    assert.equal(stRes.status, 200);
    const st = await stRes.json();
    assert.equal(typeof st.installed, "boolean");
    assert.ok(st.mode === "headless" || st.mode === "script-only");

    const pyRes = await fetch(`${base}/api/export/blender.py`);
    assert.equal(pyRes.status, 200);
    assert.ok((pyRes.headers.get("content-type") || "").includes("text/x-python"));
    assert.ok((pyRes.headers.get("content-disposition") || "").includes('filename="selm-blender.py"'));
    const pyText = await pyRes.text();
    assert.ok(pyText.includes("import bpy") && pyText.includes("from_pydata") && pyText.includes("SELM_BLENDER_OK"));
    const pyGlb = await fetch(`${base}/api/export/blender.py?exportGlb=1`).then((r) => r.text());
    assert.ok(pyGlb.includes("export_scene.gltf"));
    assert.ok(!pyGlb.includes("save_as_mainfile"));

    const postScript = await fetch(`${base}/api/bridge/blender`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "script" }) });
    assert.equal(postScript.status, 200);
    const ps = await postScript.json();
    assert.equal(ps.ok, true);
    assert.equal(ps.objects, 22);
    assert.equal(ps.triangles, 504);
    assert.match(ps.hash, /^[0-9a-f]{12}$/);
    const postBad = await fetch(`${base}/api/bridge/blender`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "nope" }) });
    assert.equal(postBad.status, 400);
    const bad = await postBad.json();
    assert.equal(bad.ok, false);
    assert.ok(/Unknown action/.test(bad.error));

    const tStatus = await rt.runTool("selm.blender.status", {});
    assert.equal(typeof tStatus.installed, "boolean");
    const tScript = await rt.runTool("selm.blender.script", {});
    assert.equal(tScript.ok, true);
    assert.equal(tScript.objects, 22);
    assert.equal(tScript.artifact, "selm-blender.py");
    assert.ok(tScript.path.endsWith("selm-blender.py"));
    assert.ok(tScript.text.includes("SELM_BLENDER_OK"));
    const tRun = await rt.runTool("selm.blender.run", {});
    assert.equal(tRun.ok, false);
    assert.equal(tRun.error, "Blender not found (script-only mode)");

    const savedDesign = rt.project.design;
    rt.project.design = { elements: [], materials: {} };
    const emptyRes = await fetch(`${base}/api/export/blender.py`);
    assert.equal(emptyRes.status, 400);
    const emptyJson = await emptyRes.json();
    assert.equal(emptyJson.ok, false);
    assert.equal(emptyJson.error, "No mesh objects in design");
    rt.project.design = savedDesign;

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-blender"));
    assert.ok(pageHtml.includes("btn-blender-script"));
    assert.ok(pageHtml.includes("link-blender-py"));
    assert.ok(pageHtml.includes("blender-status"));
    assert.ok(pageHtml.includes("/api/export/blender.py"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadBlenderCard"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
