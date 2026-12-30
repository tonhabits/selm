import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  STEP_DEFAULTS, TF3_DEFAULTS, STEP_HONESTY_NOTES, TF3_HONESTY_NOTES,
  meshToSTEP, meshTo3MF, stepFromDesign, tf3FromDesign, stepSummary, tf3Summary, validateStep, validate3mf,
} from "../src/core/step-3mf.js";
import { MODEL_FORMATS, MODEL_CONTENT_TYPES } from "../src/core/model-export.js";

async function houseRuntime(name = "STEP 3MF Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-step3mf-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

const count = (text, token) => text.split(`= ${token}`).length - 1;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function parseZipStore(buf) {
  const entries = [];
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8);
    const crc = buf.readUInt32LE(offset + 14);
    const size = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const data = buf.subarray(offset + 30 + nameLen + extraLen, offset + 30 + nameLen + extraLen + size);
    entries.push({ name, method, crc, data });
    offset += 30 + nameLen + extraLen + size;
  }
  assert.equal(buf.readUInt32LE(offset), 0x02014b50, "central directory follows local entries");
  const eocd = buf.length - 22;
  assert.equal(buf.readUInt32LE(eocd), 0x06054b50, "EOCD present");
  assert.equal(buf.readUInt16LE(eocd + 10), entries.length, "EOCD entry count");
  assert.equal(buf.readUInt32LE(eocd + 16), offset, "EOCD central directory offset");
  return entries;
}

function assertDirectionsNonParallel(text) {
  const dirs = new Map();
  for (const m of text.matchAll(/^#(\d+) = DIRECTION\('',\(([^)]+)\)\);/gm)) {
    dirs.set(m[1], m[2].split(",").map(Number));
  }
  let placements = 0;
  for (const m of text.matchAll(/AXIS2_PLACEMENT_3D\('',#\d+,#(\d+),#(\d+)\)/g)) {
    const a = dirs.get(m[1]);
    const b = dirs.get(m[2]);
    assert.ok(a && b, "axis/ref directions resolve");
    const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    assert.ok(Math.hypot(...cross) > 1e-9, `AXIS2_PLACEMENT_3D ${m[1]}/${m[2]} directions must not be parallel`);
    placements++;
  }
  assert.ok(placements > 0);
}

test("stepFromDesign exports STEP AP214 demo house: 42 FACETED_BREP / 262 ADVANCED_FACE / 336 CARTESIAN_POINT", async () => {
  assert.deepEqual(STEP_DEFAULTS, { SCHEMA: "AUTOMOTIVE_DESIGN", MIME: "model/step", FILENAME: "selm-design.step", UNIT: "MILLI" });
  assert.ok(STEP_HONESTY_NOTES.length >= 2);
  const rt = await houseRuntime();
  try {
    const step = stepFromDesign(rt.project.design);
    assert.equal(step.ok, true);
    const text = step.text;
    assert.ok(text.startsWith("ISO-10303-21;"));
    assert.ok(text.trimEnd().endsWith("END-ISO-10303-21;"));
    assert.ok(text.includes("AUTOMOTIVE_DESIGN"));
    assert.ok(text.includes(".MILLI."));
    assert.ok(text.includes("FILE_SCHEMA"));
    assert.equal(count(text, "FACETED_BREP"), 42);
    assert.equal(count(text, "CLOSED_SHELL"), 42);
    assert.equal(count(text, "ADVANCED_FACE"), 262);
    assert.equal(count(text, "FACE_OUTER_BOUND"), 262);
    assert.equal(count(text, "POLY_LOOP"), 262);
    assert.equal(count(text, "CARTESIAN_POINT("), 336);
    assert.equal(count(text, "PRODUCT("), 22);
    assert.equal(step.solids, 42);
    assert.equal(step.faces, 262);
    assert.equal(step.vertices, 336);
    assert.equal(step.entities, 2461);
    assert.match(text, /CARTESIAN_POINT\('',\([^)]*\./);
    assertDirectionsNonParallel(text);
    assert.match(step.hash, /^[0-9a-f]{12}$/);
    assert.deepEqual(stepFromDesign({ elements: [] }), { ok: false, error: "No elements in design" });
    assert.deepEqual(stepFromDesign(null), { ok: false, error: "No elements in design" });
    const sum = stepSummary(rt.project.design);
    assert.equal(sum.ok, true);
    assert.equal(sum.solids, 42);
    assert.equal(sum.faces, 262);
    assert.equal(sum.vertices, 336);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("STEP and 3MF exports are byte/hash deterministic across repeated calls (constant timestamp, store-only zip)", async () => {
  const rt = await houseRuntime("STEP 3MF Determinism");
  try {
    const s1 = stepFromDesign(rt.project.design);
    const s2 = stepFromDesign(rt.project.design);
    assert.equal(s1.hash, s2.hash);
    assert.equal(s1.bytesLength, s2.bytesLength);
    assert.equal(s1.text, s2.text);
    assert.ok(s1.text.includes("'1970-01-01T00:00:00'"));

    const t1 = tf3FromDesign(rt.project.design);
    const t2 = tf3FromDesign(rt.project.design);
    assert.equal(t1.hash, t2.hash);
    assert.equal(t1.bytesLength, t2.bytesLength);
    assert.deepEqual(Buffer.from(t1.bytes), Buffer.from(t2.bytes));

    const meshes = [{ elementId: "x", name: "X", solids: [{ vertices: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], faces: [[0, 1, 2, 3]] }] }];
    assert.equal(meshToSTEP(meshes).solids, 1);
    assert.equal(meshTo3MF(meshes).objects, 1);
    assert.equal(meshToSTEP([]).solids, 0);
    assert.equal(meshTo3MF([]).objects, 0);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("tf3FromDesign builds a store-only OPC zip: 22 objects, 336 vertices, 504 triangles, unit millimeter", async () => {
  assert.deepEqual(TF3_DEFAULTS, {
    MIME: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
    FILENAME: "selm-design.3mf",
  });
  assert.ok(TF3_HONESTY_NOTES.length >= 2);
  const rt = await houseRuntime("STEP 3MF Zip");
  try {
    const tf3 = tf3FromDesign(rt.project.design);
    assert.equal(tf3.ok, true);
    const buf = Buffer.from(tf3.bytes);
    assert.equal(buf.subarray(0, 4).toString("latin1"), "PK\u0003\u0004");
    const entries = parseZipStore(buf);
    assert.deepEqual(entries.map((e) => e.name), ["[Content_Types].xml", "_rels/.rels", "3D/3dmodel.model", "metadata.json"]);
    for (const entry of entries) {
      assert.equal(entry.method, 0, `${entry.name} store-only`);
      assert.equal(entry.crc, crc32(entry.data), `${entry.name} CRC32`);
    }
    const xml = entries.find((e) => e.name === "3D/3dmodel.model").data.toString("utf8");
    assert.ok(xml.includes('unit="millimeter"'));
    assert.ok(xml.includes('xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02"'));
    assert.equal((xml.match(/<object /g) || []).length, 22);
    assert.equal((xml.match(/<vertex /g) || []).length, 336);
    assert.equal((xml.match(/<triangle /g) || []).length, 504);
    assert.equal((xml.match(/<item objectid=/g) || []).length, 22);
    const contentTypes = entries.find((e) => e.name === "[Content_Types].xml").data.toString("utf8");
    assert.ok(contentTypes.includes('Extension="json"'));
    assert.ok(contentTypes.includes(TF3_DEFAULTS.MIME));
    assert.equal(tf3.objects, 22);
    assert.equal(tf3.vertices, 336);
    assert.equal(tf3.triangles, 504);
    assert.equal(tf3.bytesLength, buf.length);
    assert.match(tf3.hash, /^[0-9a-f]{12}$/);
    const sum = tf3Summary(rt.project.design);
    assert.equal(sum.objects, 22);
    assert.equal(sum.triangles, 504);
    assert.deepEqual(tf3FromDesign({ elements: [] }), { ok: false, error: "No elements in design" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("validateStep and validate3mf report 3 ok checks each; empty design returns error", async () => {
  const rt = await houseRuntime("STEP 3MF Validate");
  try {
    const vs = validateStep(rt.project.design);
    assert.equal(vs.ok, true);
    assert.deepEqual(vs.checks.map((c) => c.name), ["structure", "counts", "determinism"]);
    assert.ok(vs.checks.every((c) => c.ok));
    const v3 = validate3mf(rt.project.design);
    assert.equal(v3.ok, true);
    assert.deepEqual(v3.checks.map((c) => c.name), ["structure", "counts", "determinism"]);
    assert.ok(v3.checks.every((c) => c.ok));
    // bounds sanity: labels carry no geometry, so 22 of 27 elements become objects
    assert.equal(v3.checks[1].detail.includes("22 objects"), true);
    assert.deepEqual(validateStep({ elements: [] }), {
      ok: false, error: "No elements in design", checks: [{ name: "export", ok: false, detail: "No elements in design" }],
    });
    assert.deepEqual(validate3mf({ elements: [] }), {
      ok: false, error: "No elements in design", checks: [{ name: "export", ok: false, detail: "No elements in design" }],
    });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("STEP/3MF API routes, tools and UI markup: export 200 + attachments, summary ok, empty 400", async () => {
  assert.ok(MODEL_FORMATS.includes("step") && MODEL_FORMATS.includes("3mf"));
  assert.equal(MODEL_CONTENT_TYPES.step, "model/step");
  assert.equal(MODEL_CONTENT_TYPES["3mf"], "application/vnd.ms-package.3dmanufacturing-3dmodel+xml");

  const rt = await houseRuntime("STEP 3MF Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const stepRes = await fetch(`${base}/api/export/step`);
    assert.equal(stepRes.status, 200);
    assert.equal(stepRes.headers.get("content-type"), "model/step");
    assert.match(stepRes.headers.get("content-disposition") || "", /attachment; filename="selm-design\.step"/);
    const stepText = await stepRes.text();
    assert.ok(stepText.startsWith("ISO-10303-21;"));
    assert.ok(stepText.includes("ADVANCED_FACE"));
    assert.equal(count(stepText, "CARTESIAN_POINT("), 336);

    const tf3Res = await fetch(`${base}/api/export/3mf`);
    assert.equal(tf3Res.status, 200);
    assert.equal(tf3Res.headers.get("content-type"), "application/vnd.ms-package.3dmanufacturing-3dmodel+xml");
    assert.match(tf3Res.headers.get("content-disposition") || "", /attachment; filename="selm-design\.3mf"/);
    const zipArr = new Uint8Array(await tf3Res.arrayBuffer());
    assert.equal(Buffer.from(zipArr).subarray(0, 4).toString("latin1"), "PK\u0003\u0004");
    assert.ok(Buffer.from(zipArr).toString("utf8").includes("<triangle "));

    const sumRes = await fetch(`${base}/api/step-3mf/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.ok, true);
    assert.equal(sum.step.solids, 42);
    assert.equal(sum.tf3.objects, 22);
    assert.equal(sum.tf3.triangles, 504);

    const stepTool = await rt.runTool("selm.step.export", { format: "step" });
    assert.equal(stepTool.ok, true);
    assert.equal(stepTool.solids, 42);
    assert.ok(stepTool.text.startsWith("ISO-10303-21;"));
    const stepSumTool = await rt.runTool("selm.step.export", { format: "summary" });
    assert.equal(stepSumTool.ok, true);
    assert.equal(stepSumTool.faces, 262);
    const tf3Tool = await rt.runTool("selm.3mf.export", { format: "3mf" });
    assert.equal(tf3Tool.ok, true);
    assert.equal(tf3Tool.objects, 22);
    assert.equal(Buffer.from(tf3Tool.bytes, "base64").subarray(0, 2).toString("latin1"), "PK");
    const tf3SumTool = await rt.runTool("selm.3mf.export", { format: "summary" });
    assert.equal(tf3SumTool.ok, true);
    assert.equal(tf3SumTool.triangles, 504);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of ["m5-step3mf", "btn-step-build", "btn-tf3-build", "link-step-export", "link-tf3-export", "step-summary", "tf3-summary", "/api/export/step", "/api/export/3mf"]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadStep3mfCard"));

    const empty = new SelmRuntime({ name: "Empty STEP 3MF", dataDir: await mkdtemp(join(tmpdir(), "selm-step3mf-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      for (const path of ["/api/export/step", "/api/export/3mf", "/api/step-3mf/summary"]) {
        const r = await fetch(`http://127.0.0.1:${s2.port}${path}`);
        assert.equal(r.status, 400, `${path} status`);
        const j = await r.json();
        assert.equal(j.ok, false);
        assert.equal(j.error, "No elements in design");
      }
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
