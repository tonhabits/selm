import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { greatRhombicosidodecahedron, verifyArchimedeanSolid } from "../src/core/polyhedron.js";
import { verifyDesign } from "../src/core/verify.js";
import { designToDXF } from "../src/core/dxf.js";

test("greatRhombicosidodecahedron has 120 vertices, 180 edges, 62 faces and exact metrics", () => {
  const solid = greatRhombicosidodecahedron({ edge: 1000 });
  assert.equal(solid.vertices.length, 120);
  assert.equal(solid.faces.length, 62);
  const s = solid.stats;
  assert.equal(s.vertices, 120);
  assert.equal(s.edges, 180);
  assert.equal(s.faces, 62);
  assert.deepEqual(s.faceSizes, { 4: 30, 6: 20, 10: 12 });
  assert.equal(s.euler, 2);
  assert.ok(Math.abs(s.edgeLength - 1000) < 1e-3, `edgeLength ${s.edgeLength}`);
  const exactR = (1000 * Math.sqrt(31 + 12 * Math.sqrt(5))) / 2;
  assert.ok(Math.abs(s.circumradius - exactR) < 0.01, `circumradius ${s.circumradius} vs ${exactR}`);
  assert.ok(Math.abs(s.circumradius - 3802.3945) < 0.01);
  const exactV = (95 + 50 * Math.sqrt(5)) * 1000 ** 3;
  assert.ok(Math.abs(s.volume - exactV) / exactV < 1e-6, `volume ${s.volume} vs ${exactV}`);
  assert.equal(verifyArchimedeanSolid(solid, { edge: 1000 }).ok, true);
  const scaled = greatRhombicosidodecahedron({ edge: 500, center: [100, 200, 300], rotateZ: 30 });
  assert.ok(Math.abs(scaled.stats.edgeLength - 500) < 1e-3);
  assert.ok(Math.abs(scaled.stats.circumradius - exactR / 2) < 0.01);
  assert.equal(verifyArchimedeanSolid(scaled, { edge: 500 }).ok, true);
});

test("greatRhombicosidodecahedron is deterministic for identical arguments", () => {
  const a = JSON.stringify(greatRhombicosidodecahedron({ edge: 750, center: [10, 20, 30], rotateZ: 15 }));
  const b = JSON.stringify(greatRhombicosidodecahedron({ edge: 750, center: [10, 20, 30], rotateZ: 15 }));
  assert.equal(a, b);
  const ha = createHash("sha256").update(a).digest("hex");
  const hb = createHash("sha256").update(b).digest("hex");
  assert.equal(ha, hb);
});

test("verifyArchimedeanSolid rejects broken solids", () => {
  const solid = greatRhombicosidodecahedron({ edge: 1000 });
  assert.equal(verifyArchimedeanSolid(solid, { edge: 1000 }).ok, true);
  const noFace = { vertices: solid.vertices, faces: solid.faces.slice(0, -1) };
  const r1 = verifyArchimedeanSolid(noFace, { edge: 1000 });
  assert.equal(r1.ok, false);
  assert.ok(r1.errors.length > 0);
  const noVertex = { vertices: solid.vertices.slice(0, -1), faces: solid.faces };
  const r2 = verifyArchimedeanSolid(noVertex, { edge: 1000 });
  assert.equal(r2.ok, false);
  assert.ok(r2.errors.some((e) => /invalid vertex index|Expected 120 vertices/.test(e)));
  const wrongEdge = verifyArchimedeanSolid(solid, { edge: 500 });
  assert.equal(wrongEdge.ok, false);
  assert.ok(wrongEdge.errors.some((e) => /edges outside/.test(e)));
  const shifted = { vertices: solid.vertices.map(([x, y, z]) => [x, y, z + 100]), faces: solid.faces };
  assert.equal(verifyArchimedeanSolid(shifted, { edge: 1000 }).ok, true);
  const flipped = { vertices: solid.vertices, faces: solid.faces.map((f) => f.slice().reverse()) };
  assert.equal(verifyArchimedeanSolid(flipped, { edge: 1000 }).ok, true);
});

test("selm.polyhedron.generate works standalone and addToDesign integrates with design, schedule and DXF", async () => {
  const rt = new SelmRuntime({ name: "Polyhedron Tool", sketchupUrl: "http://127.0.0.1:1" });
  const gen = await rt.runTool("selm.polyhedron.generate", { edge: 500 });
  assert.equal(gen.ok, true);
  assert.equal(gen.stats.vertices, 120);
  assert.equal(gen.stats.edges, 180);
  assert.equal(gen.stats.faces, 62);
  assert.ok(Math.abs(gen.stats.edgeLength - 500) < 1e-3);
  assert.equal(gen.solid.vertices.length, 120);
  const added = await rt.runTool("selm.polyhedron.generate", { edge: 1000, center: [0, 0, 0], addToDesign: true });
  assert.equal(added.ok, true);
  assert.ok(added.element?.id);
  const el = rt.project.design.elements.find((e) => e.id === added.element.id);
  assert.equal(el.layer, "A-POLYHEDRON");
  assert.equal(el.type, "asset");
  assert.equal(el.name, "Great rhombicosidodecahedron");
  assert.equal(el.solids.length, 1);
  assert.equal(el.solids[0].vertices.length, 120);
  const report = verifyDesign(rt.project.design);
  assert.equal(report.ok, true);
  const schedule = rt.ensureSchedule();
  assert.ok(schedule.elements.some((e) => e.id === el.id));
  const dxf = designToDXF(rt.project.design);
  const faceCount = (dxf.match(/^3DFACE$/gm) || []).length;
  assert.equal(faceCount, 62);
  const { server, port } = await startWebServer(rt, { port: 0 });
  try {
    const state = await fetch(`http://127.0.0.1:${port}/api/state`).then((r) => r.json());
    assert.equal(state.report.ok, true);
    assert.equal(state.summary.counts.asset, 1);
    assert.equal(state.summary.solids, 1);
    const design = await fetch(`http://127.0.0.1:${port}/api/design`).then((r) => r.json());
    const designEl = design.elements.find((e) => e.id === el.id);
    assert.equal(designEl.layer, "A-POLYHEDRON");
    assert.equal(designEl.solids.length, 1);
    const dxfRes = await fetch(`http://127.0.0.1:${port}/api/export/dxf`);
    assert.equal(dxfRes.status, 200);
    const body = await dxfRes.text();
    assert.ok(body.includes("3DFACE"));
  } finally {
    server.close();
  }
});
