import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  DWG_DEFAULTS, DWG_HONESTY_NOTES, dwgFromDesign, designFromDwg, dwgSummary, validateDwg,
} from "../src/core/dwg-native.js";

async function houseRuntime(name = "DWG Native Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-dwg-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("dwgFromDesign exports AC1032 DWG with 27 elements / 42 solids; empty design returns error", async () => {
  assert.deepEqual(DWG_DEFAULTS, { VERSION: "AC1032", MIME: "image/vnd.dwg", FILENAME: "selm-design.dwg" });
  assert.ok(DWG_HONESTY_NOTES.length >= 3);
  const rt = await houseRuntime();
  try {
    const exp = dwgFromDesign(rt.project.design);
    assert.equal(exp.ok, true);
    assert.ok(exp.bytes instanceof Uint8Array);
    assert.equal(exp.header, "AC1032");
    assert.equal(exp.version, "AC1032");
    assert.ok(exp.bytesLength >= 20000 && exp.bytesLength <= 40000, `bytesLength ${exp.bytesLength}`);
    assert.equal(Buffer.from(exp.bytes).subarray(0, 6).toString("latin1"), "AC1032");
    assert.equal(exp.elements, 27);
    assert.equal(exp.solids, 42);
    assert.match(exp.hash, /^[0-9a-f]{12}$/);
    assert.deepEqual(dwgFromDesign({ elements: [] }), { ok: false, error: "No elements in design" });
    assert.deepEqual(dwgFromDesign(null), { ok: false, error: "No elements in design" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("designFromDwg round-trips demo: 27 elements (17 wall + 5 floor + 5 label), 42 solids, 336 v / 262 f / 504 tris, same bounds", async () => {
  const rt = await houseRuntime();
  try {
    const exp = dwgFromDesign(rt.project.design);
    const back = designFromDwg(exp.bytes);
    assert.equal(back.ok, true);
    assert.deepEqual(back.summary, {
      elements: 27, walls: 17, floors: 5, labels: 5, solids: 42, vertices: 336, faces: 262, triangles: 504,
      bounds: { min: [-75, -75, -150], max: [10075, 8075, 2800], w: 10150, d: 8150, h: 2950 },
    });
    const wall = back.design.elements.find((e) => e.type === "wall");
    assert.equal(wall.name, "Wall 1");
    assert.equal(wall.layer, "A-WALL");
    assert.equal(wall.material, "brick");
    assert.ok(wall.solids.length >= 1);
    const floor = back.design.elements.find((e) => e.type === "floor");
    assert.equal(floor.layer, "A-FLOOR");
    assert.equal(floor.material, "concrete");
    assert.equal(back.design.elements.filter((e) => e.type === "label").length, 5);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("DWG round-trip is stable across calls, validateDwg ok, dwgSummary consistent, random bytes rejected", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    const exp = dwgFromDesign(design);
    const r1 = designFromDwg(exp.bytes);
    const r2 = designFromDwg(exp.bytes);
    assert.deepEqual(r1.summary, r2.summary);
    const valid = validateDwg(design);
    assert.equal(valid.ok, true);
    assert.equal(valid.checks.length, 3);
    assert.deepEqual(valid.checks.map((c) => c.name), ["export", "roundtrip", "bounds"]);
    assert.ok(valid.checks.every((c) => c.ok));
    const sum = dwgSummary(exp.bytes);
    assert.equal(sum.ok, true);
    assert.equal(sum.header, "AC1032");
    assert.equal(sum.bytesLength, exp.bytesLength);
    assert.equal(sum.elements, 27);
    assert.equal(sum.solids, 42);
    assert.deepEqual(sum.bounds, r1.summary.bounds);
    assert.deepEqual(designFromDwg(Buffer.from("random bytes not dwg")), { ok: false, error: "Unsupported DWG file" });
    assert.deepEqual(designFromDwg(new Uint8Array([0, 1, 2, 3])), { ok: false, error: "Unsupported DWG file" });
    assert.deepEqual(dwgSummary(Buffer.from("nope")), { ok: false, error: "Unsupported DWG file" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("DWG API: export AC1032 attachment, import round-trip, random 400, empty design 400", async () => {
  const rt = await houseRuntime("DWG Native Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/export/dwg`);
    assert.equal(res.status, 200);
    assert.ok((res.headers.get("content-type") || "").includes("image/vnd.dwg"));
    assert.ok((res.headers.get("content-disposition") || "").includes("selm-design.dwg"));
    const buf = Buffer.from(await res.arrayBuffer());
    assert.equal(buf.subarray(0, 6).toString("latin1"), "AC1032");
    assert.ok(buf.length >= 20000 && buf.length <= 40000);
    const impRes = await fetch(`${base}/api/dwg/import`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bytesBase64: buf.toString("base64") }),
    });
    assert.equal(impRes.status, 200);
    const imp = await impRes.json();
    assert.equal(imp.ok, true);
    assert.equal(imp.summary.elements, 27);
    assert.equal(imp.summary.walls, 17);
    assert.equal(imp.summary.floors, 5);
    assert.equal(imp.summary.solids, 42);
    assert.equal(imp.summary.vertices, 336);
    assert.equal(imp.summary.faces, 262);
    assert.equal(imp.summary.triangles, 504);
    assert.deepEqual(imp.summary.bounds, { min: [-75, -75, -150], max: [10075, 8075, 2800], w: 10150, d: 8150, h: 2950 });
    const badRes = await fetch(`${base}/api/dwg/import`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bytesBase64: Buffer.from("random text").toString("base64") }),
    });
    assert.equal(badRes.status, 400);
    const bad = await badRes.json();
    assert.equal(bad.ok, false);
    assert.equal(bad.error, "Unsupported DWG file");

    const empty = new SelmRuntime({ name: "Empty DWG Web", dataDir: await mkdtemp(join(tmpdir(), "selm-dwg-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const er = await fetch(`http://127.0.0.1:${s2.port}/api/export/dwg`);
      assert.equal(er.status, 400);
      const ej = await er.json();
      assert.equal(ej.ok, false);
      assert.equal(ej.error, "No elements in design");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(empty.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("DWG tools and UI markup: export/import ok, summary ok, UI markers and loadDwgCard", async () => {
  const rt = await houseRuntime("DWG Native Tools");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const expTool = await rt.runTool("selm.dwg.export", { format: "dwg" });
    assert.equal(expTool.ok, true);
    assert.equal(expTool.format, "dwg");
    assert.equal(expTool.header, "AC1032");
    assert.equal(expTool.elements, 27);
    assert.equal(expTool.solids, 42);
    const bytes = Buffer.from(expTool.bytes, "base64");
    assert.equal(bytes.subarray(0, 6).toString("latin1"), "AC1032");
    assert.equal(bytes.length, expTool.bytesLength);
    const sumTool = await rt.runTool("selm.dwg.export", { format: "summary" });
    assert.equal(sumTool.ok, true);
    assert.equal(sumTool.format, "summary");
    assert.equal(sumTool.header, "AC1032");
    assert.equal(sumTool.elements, 27);
    const impTool = await rt.runTool("selm.dwg.import", { bytesBase64: expTool.bytes });
    assert.equal(impTool.ok, true);
    assert.equal(impTool.summary.elements, 27);
    assert.equal(impTool.summary.solids, 42);
    assert.equal(impTool.design.elements.length, 27);
    const badTool = await rt.runTool("selm.dwg.import", { bytesBase64: Buffer.from("random text").toString("base64") });
    assert.equal(badTool.ok, false);
    assert.equal(badTool.error, "Unsupported DWG file");

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-dwg"));
    assert.ok(pageHtml.includes("btn-dwg-build"));
    assert.ok(pageHtml.includes("link-dwg-export"));
    assert.ok(pageHtml.includes("dwg-summary"));
    assert.ok(pageHtml.includes("/api/export/dwg"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadDwgCard"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
