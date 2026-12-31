import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  VIEWPOINT_DEFAULTS, VIEWPOINT_HONESTY_NOTES, boundsCenter, orbitCamera, cameraToOrbit,
  viewpointFromDesign, viewpointsSummary, validateViewpoints, bcfViewpointWithCamera,
  parseBcfViewpoint, facePoint, measureDistance, measureAngle, measuresSummary,
  measuresToCSV, validateMeasures,
} from "../src/core/viewpoint-measure.js";
import { bcfFromDesign, bcfSummary, validateBcf } from "../src/core/bcf.js";

const cube = {
  vertices: [[0,0,0],[1000,0,0],[1000,1000,0],[0,1000,0],[0,0,1000],[1000,0,1000],[1000,1000,1000],[0,1000,1000]],
  faces: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]],
};
const design = { elements: [{ id: "wall_0001", type: "wall", solids: [cube] }] };

function close(a, b, tol = 1e-4) {
  assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (tol ${tol})`);
}

test("viewpoint-measure: orbitCamera round-trip dan determinisme", () => {
  assert.equal(VIEWPOINT_HONESTY_NOTES.length, 4);
  assert.equal(VIEWPOINT_DEFAULTS.az, 0.8);
  for (const [az, el] of [[0.8, 0.55], [1.57, 0.2], [-0.4, 1.2]]) {
    const cam = orbitCamera({ az, el, zoom: 1.5, target: [100, 200, 300], radius: 5000 });
    assert.equal(cam.position.length, 3);
    assert.equal(cam.direction.length, 3);
    assert.equal(cam.up[2], 1);
    close(cam.scale, 2 * 5000 / 1.5);
    const back = cameraToOrbit(cam);
    close(back.az, az); close(back.el, el); close(back.zoom, 1.5);
    close(back.target[0], 100); close(back.target[1], 200); close(back.target[2], 300);
  }
  const v1 = viewpointFromDesign(design, { key: "vp_a", az: 1.1, el: 0.4, zoom: 2 });
  const v2 = viewpointFromDesign(design, { key: "vp_a", az: 1.1, el: 0.4, zoom: 2 });
  assert.deepEqual(v1, v2);
  assert.match(v1.hash, /^[0-9a-f]{12}$/);
  assert.equal(v1.guid.length, 36);
  const xml = bcfViewpointWithCamera({ key: "vp_a", elements: ["wall_0001"] }, v1.camera);
  assert.ok(xml.includes(`<X>${v1.camera.position[0]}</X>`));
  assert.ok(xml.includes(`<ViewToWorldScale>${v1.camera.scale}</ViewToWorldScale>`));
  assert.ok(xml.includes('<Component IfcGuid="wall_0001" />'));
});

test("viewpoint-measure: parse BCF dan bcfFromDesign dengan kamera tersimpan", () => {
  const vp = viewpointFromDesign(design, { key: "vp_b", az: 0.9, el: 0.5, zoom: 1.25 });
  const xml = bcfViewpointWithCamera({ key: "vp_b", elements: ["wall_0001"] }, vp.camera);
  const parsed = parseBcfViewpoint(xml);
  assert.deepEqual(parsed.camera.position, vp.camera.position);
  assert.deepEqual(parsed.camera.direction, vp.camera.direction);
  assert.deepEqual(parsed.camera.up, vp.camera.up);
  close(parsed.camera.scale, vp.camera.scale, 1e-6);
  assert.deepEqual(parsed.elements, ["wall_0001"]);
  const designClash = { elements: [{ id: "wall_0001", type: "wall", solids: [cube] }, { id: "wall_0002", type: "wall", solids: [{ vertices: cube.vertices.map(([x, y, z]) => [x + 500, y + 500, z]), faces: cube.faces }] }] };
  const baseBytes = bcfFromDesign(designClash);
  const baseSummary = bcfSummary(designClash);
  const withVpBytes = bcfFromDesign(designClash, { viewpoints: { clash_0001: vp.camera } });
  const withVpSummary = bcfSummary(designClash, { viewpoints: { clash_0001: vp.camera } });
  assert.equal(baseSummary.topics, 1);
  assert.notEqual(baseSummary.hash, withVpSummary.hash);
  assert.notDeepEqual(baseBytes, withVpBytes);
  assert.equal(validateBcf(designClash).ok, true);
  assert.equal(validateBcf(designClash, { viewpoints: { clash_0001: vp.camera } }).ok, true);
  assert.ok(Buffer.from(withVpBytes).toString("utf8").includes(`<X>${vp.camera.position[0]}</X>`));
});

test("viewpoint-measure: facePoint dan measureDistance deterministik", () => {
  assert.deepEqual(facePoint(cube, 0), [500, 500, 0]);
  assert.deepEqual(facePoint(cube, 5), [0, 500, 500]);
  assert.throws(() => facePoint(cube, 99), /face tidak valid/);
  const d = measureDistance([0, 0, 0], [3000, 4000, 0]);
  assert.equal(d.kind, "distance");
  assert.equal(d.mm, 5000);
  assert.equal(d.m, 5);
  assert.equal(d.formatted, "5000.0 mm (5.000 m)");
  assert.match(d.hash, /^[0-9a-f]{12}$/);
  const rev = measureDistance([3000, 4000, 0], [0, 0, 0]);
  assert.equal(rev.mm, d.mm);
  assert.equal(rev.formatted, d.formatted);
  assert.equal(rev.hash, d.hash);
  assert.equal(measureDistance([0, 0, 0], [1234.56, 0, 0]).formatted, "1234.6 mm (1.235 m)");
});

test("viewpoint-measure: measureAngle + validasi + CSV", () => {
  const a = measureAngle([0, 0, 0], [1000, 0, 0], [1000, 1000, 0]);
  assert.equal(a.kind, "angle");
  assert.equal(a.deg, 90);
  assert.equal(a.formatted, "90.0°");
  assert.equal(measureAngle([0, 0, 0], [1000, 0, 0], [2000, 0, 0]).deg, 180);
  assert.equal(measureAngle([0, 0, 0], [0, 0, 0], [1000, 0, 0]).deg, 0);
  assert.equal(validateMeasures([a]).ok, true);
  assert.equal(validateMeasures([{ kind: "distance", mm: NaN, hash: "abc" }]).ok, false);
  assert.equal(validateMeasures([{ kind: "bogus", mm: 1, hash: "0123456789ab" }]).ok, false);
  assert.equal(validateMeasures(Array.from({ length: 201 }, () => a)).ok, false);
  const csv = measuresToCSV([measureDistance([0, 0, 0], [1000, 0, 0]), a]);
  assert.ok(csv.startsWith("kind,label,value,unit,formatted,hash\n"));
  assert.ok(csv.includes("distance,,1000,mm,1000.0 mm (1.000 m),"));
  assert.ok(csv.includes("angle,,90,deg,90.0°,"));
  assert.equal(csv.split("\n").filter(Boolean).length, 3);
  assert.equal(measuresSummary([a]).count, 1);
  assert.equal(measuresSummary([a]).hash, measuresSummary([a]).hash);
});

test("viewpoint-measure: validasi viewpoint, summary, desain kosong", async () => {
  const vp = viewpointFromDesign(design, { key: "vp_c", elements: ["wall_0001"] });
  const vpBad = viewpointFromDesign(design, { key: "vp_d", elements: ["wall_missing"] });
  assert.equal(validateViewpoints([vp], design).ok, true);
  const bad = validateViewpoints([vp, vpBad], design);
  assert.equal(bad.ok, false);
  assert.ok(bad.issues.some((s) => s.includes("wall_missing")));
  assert.equal(validateViewpoints([vp, vp], design).ok, false);
  assert.equal(validateViewpoints([{ ...vp, zoom: 0 }], design).ok, false);
  const s1 = viewpointsSummary([vp]);
  assert.equal(s1.count, 1);
  assert.match(s1.hash, /^[0-9a-f]{12}$/);
  assert.equal(viewpointsSummary([vp]).hash, s1.hash);
  assert.equal(viewpointsSummary([vp, vpBad]).count, 2);
  const empty = boundsCenter({ elements: [] });
  assert.equal(empty.empty, true);
  assert.deepEqual(empty.center, [0, 0, 0]);
  assert.ok(empty.radius >= 1);
  const vpEmpty = viewpointFromDesign({ elements: [] });
  assert.equal(vpEmpty.key, "vp_0001");
  assert.ok(Number.isFinite(vpEmpty.camera.scale));

  const idx = readFileSync(new URL("../src/web/public/index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/web/public/app.js", import.meta.url), "utf8");
  const server = readFileSync(new URL("../src/web/server.js", import.meta.url), "utf8");
  const tools = readFileSync(new URL("../src/agent/tools.js", import.meta.url), "utf8");
  for (const needle of ['id="m5-viewer"', 'id="btn-vp-save"', 'id="btn-measure-distance"', 'id="btn-measure-angle"', 'id="link-measures-csv"']) {
    assert.ok(idx.includes(needle), `index.html missing ${needle}`);
  }
  for (const needle of ["loadViewerCard", "/api/viewpoints", "/api/measures", "applyViewpoint", "handleMeasureClick"]) {
    assert.ok(app.includes(needle), `app.js missing ${needle}`);
  }
  for (const needle of ["/api/viewpoints", "/api/measures", "/api/export/measures.csv", "savedViewpointMap"]) {
    assert.ok(server.includes(needle), `server.js missing ${needle}`);
  }
  for (const needle of ["selm.viewpoint.save", "selm.viewpoint.list", "selm.viewpoint.apply", "selm.measure.distance", "selm.measure.angle"]) {
    assert.ok(tools.includes(needle), `tools.js missing ${needle}`);
  }
  const dataDir = await mkdtemp(join(tmpdir(), "selm-vp-"));
  try {
    const rt = new SelmRuntime({ name: "VP Wiring", dataDir, sketchupUrl: "http://127.0.0.1:1" });
    await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
    const firstId = rt.project.design.elements[0].id;
    const saved = await rt.runTool("selm.viewpoint.save", { az: 0.9, el: 0.5, zoom: 1.2, elements: [firstId] });
    assert.equal(saved.ok, true);
    assert.equal(saved.viewpoint.key, "vp_0001");
    assert.equal(saved.summary.count, 1);
    const listed = await rt.runTool("selm.viewpoint.list", {});
    assert.equal(listed.viewpoints.length, 1);
    assert.equal(listed.summary.hash, saved.summary.hash);
    const applied = await rt.runTool("selm.viewpoint.apply", { key: "vp_0001" });
    assert.equal(applied.ok, true);
    assert.deepEqual(applied.camera.position, saved.viewpoint.camera.position);
    assert.equal((await rt.runTool("selm.viewpoint.apply", { key: "missing" })).ok, false);
    const dist = await rt.runTool("selm.measure.distance", { a: [0, 0, 0], b: [3000, 4000, 0] });
    assert.equal(dist.ok, true);
    assert.equal(dist.measure.formatted, "5000.0 mm (5.000 m)");
    const ang = await rt.runTool("selm.measure.angle", { a: [0, 0, 0], b: [1000, 0, 0], c: [1000, 1000, 0] });
    assert.equal(ang.ok, true);
    assert.equal(ang.summary.count, 2);
    assert.equal(Array.isArray(rt.project.artifacts.viewpoints), true);
    assert.equal(rt.project.artifacts.measures.length, 2);
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    try {
      const base = `http://127.0.0.1:${port}`;
      const bad = await fetch(`${base}/api/viewpoints`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ az: 1, el: 0.5, zoom: 0 }) });
      assert.equal(bad.status, 400);
      const postVp = await fetch(`${base}/api/viewpoints`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key: "vp_http", az: 1.1, el: 0.4, zoom: 1.5, elements: [firstId] }) });
      assert.equal(postVp.status, 200);
      const vpJson = await postVp.json();
      assert.equal(vpJson.ok, true);
      assert.equal(vpJson.viewpoint.key, "vp_http");
      const getVp = await (await fetch(`${base}/api/viewpoints`)).json();
      assert.equal(getVp.viewpoints.some((v) => v.key === "vp_http"), true);
      const postM = await fetch(`${base}/api/measures`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "distance", points: [[0, 0, 0], [1000, 0, 0]] }) });
      assert.equal(postM.status, 200);
      assert.equal((await postM.json()).measure.formatted, "1000.0 mm (1.000 m)");
      const csvRes = await fetch(`${base}/api/export/measures.csv`);
      assert.equal(csvRes.status, 200);
      assert.ok(csvRes.headers.get("content-type").includes("text/csv"));
      assert.ok((await csvRes.text()).includes("1000.0 mm (1.000 m)"));
      const delVp = await (await fetch(`${base}/api/viewpoints/vp_http`, { method: "DELETE" })).json();
      assert.equal(delVp.removed, true);
      const delM = await (await fetch(`${base}/api/measures`, { method: "DELETE" })).json();
      assert.equal(delM.cleared, true);
      const bcfRes = await fetch(`${base}/api/export/bcf`);
      assert.equal(bcfRes.status, 200);
      assert.equal(bcfRes.headers.get("content-disposition").includes("selm-issues.bcf"), true);
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
