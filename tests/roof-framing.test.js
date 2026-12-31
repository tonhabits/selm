import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildTakeoff, buildBOM } from "../src/core/takeoff.js";
import { phaseForElement } from "../src/core/schedule.js";
import { packageIdForElement } from "../src/core/nrm1.js";
import { buildParametricDesign } from "../src/core/parametric.js";
import {
  TRUSS_DEFAULTS, TRUSS_HONESTY_NOTES, roofSpecOf, trussPositions, trussMembers,
  roofFraming, roofFramingSummary, roofFramingToCSV, validateRoofFraming, makeRoofFraming,
} from "../src/core/roof-framing.js";

function demoDesign(w = 11000) {
  return buildParametricDesign({ w }).design;
}

test("TRUSS_DEFAULTS frozen, honesty notes, roofSpecOf defaults and 20 truss positions", () => {
  assert.deepEqual({ ...TRUSS_DEFAULTS }, {
    spacingMm: 600,
    memberW: 90,
    memberH: 200,
    timberDensityKgM3: 500,
    maxTrusses: 200,
    minSpanMm: 600,
    layer: "S-TRUSS",
    hashLen: 12,
  });
  assert.equal(Object.isFrozen(TRUSS_DEFAULTS), true);
  assert.ok(TRUSS_HONESTY_NOTES.length >= 3);
  assert.ok(TRUSS_HONESTY_NOTES.some((n) => n.includes("bukan desain struktur")));
  assert.ok(TRUSS_HONESTY_NOTES.some((n) => n.includes("Tanpa sambungan/baut")));
  assert.ok(TRUSS_HONESTY_NOTES.some((n) => n.includes("gable")));
  const src = readFileSync(new URL("../src/core/roof-framing.js", import.meta.url), "utf8");
  assert.equal(src.includes("node:crypto"), false);

  assert.equal(roofSpecOf({ type: "wall", params: {} }), null);
  assert.deepEqual(roofSpecOf({ type: "roof", params: {} }), {
    x: 0, y: 0, w: 0, d: 0, pitch: 30, overhang: 300, baseZ: 2500,
  });

  const design = demoDesign();
  const roof = design.elements.find((e) => e.type === "roof");
  assert.equal(roof.id, "roof_0001");
  const spec = roofSpecOf(roof);
  assert.deepEqual(spec, { x: 0, y: 0, w: 11000, d: 8000, pitch: 30, overhang: 300, baseZ: 2800 });
  const positions = trussPositions(spec);
  assert.equal(positions.length, 20);
  assert.equal(positions[0], -300);
  assert.equal(positions[19], 11100);
  assert.equal(positions[1] - positions[0], 600);
  assert.deepEqual(trussPositions(spec, { spacingMm: 1200 }).length, 10);
});

test("trussMembers returns 4 ordered members and validateRoofFraming passes demo", () => {
  const design = demoDesign();
  const roof = design.elements.find((e) => e.type === "roof");
  const spec = roofSpecOf(roof);
  const info = trussMembers(spec, -300);
  assert.equal(info.half, 4300);
  assert.equal(info.ridgeY, 4000);
  assert.equal(info.eaveZ, 2800);
  assert.ok(Math.abs(info.apexZ - 5282.6061575) < 1e-6);
  assert.deepEqual(info.members.map((m) => m.kind), ["tie", "rafter", "rafter", "kingpost"]);
  assert.ok(info.members.every((m) => m.lengthMm > 0));
  assert.equal(info.members[0].lengthMm, 8600);
  const rows = roofFraming(design);
  assert.equal(rows.length, 80);
  const validation = validateRoofFraming(design);
  assert.equal(validation.ok, true);
  assert.deepEqual(validation.issues, []);
  assert.equal(validation.trusses, 20);
  assert.equal(validation.members, 80);
});

test("demo reference numbers and roofFramingSummary hash", () => {
  const design = demoDesign();
  const summary = roofFramingSummary(design);
  assert.deepEqual(summary, {
    trusses: 20,
    members: 80,
    totalLengthMm: 420260.616,
    volumeM3: 7.5647,
    massKg: 3782.35,
    hash: "d6be3d562241",
  });
  const wide = roofFramingSummary(design, { spacingMm: 1200 });
  assert.equal(wide.trusses, 10);
  assert.equal(wide.members, 40);
  assert.equal(wide.totalLengthMm, 210130.308);
  assert.equal(wide.volumeM3, 3.7823);
  assert.equal(wide.massKg, 1891.17);
  const members = trussMembers(roofSpecOf(design.elements.find((e) => e.type === "roof")), -300).members;
  assert.equal(members[0].lengthMm, 8600);
  assert.ok(Math.abs(members[1].lengthMm - 4965.212315) < 1e-5);
  assert.ok(Math.abs(members[3].lengthMm - 2482.606158) < 1e-5);
});

test("roofFramingToCSV header, row count, bytes and sha256", () => {
  const design = demoDesign();
  const csv = roofFramingToCSV(design);
  const lines = csv.split("\n");
  assert.equal(lines[0], "truss,member,kind,x_mm,length_mm,volume_m3,mass_kg");
  assert.equal(lines.length, 82);
  assert.equal(lines[81], "");
  assert.equal(lines[1], "truss_0001,0,tie,-300,8600,0.1548,77.40");
  assert.equal(Buffer.byteLength(csv), 3711);
  assert.equal(createHash("sha256").update(csv).digest("hex"), "baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0");
  assert.equal(roofFramingToCSV({ elements: [] }), "truss,member,kind,x_mm,length_mm,volume_m3,mass_kg\n");
});

test("determinism across calls and reversed elements, empty design, and makeRoofFraming elements", async () => {
  const design = demoDesign();
  const a = roofFramingSummary(design);
  const b = roofFramingSummary(design);
  const reversed = { ...design, elements: [...design.elements].reverse() };
  const c = roofFramingSummary(reversed);
  assert.deepEqual(a, b);
  assert.deepEqual(a, c);
  assert.equal(roofFramingToCSV(design), roofFramingToCSV(reversed));

  const empty = { elements: [] };
  assert.deepEqual(roofFramingSummary(empty), {
    trusses: 0, members: 0, totalLengthMm: 0, volumeM3: 0, massKg: 0, hash: "e3b0c44298fc",
  });
  assert.equal(validateRoofFraming(empty).ok, true);
  assert.deepEqual(makeRoofFraming(empty), []);

  const elements = makeRoofFraming(design);
  assert.equal(elements.length, 20);
  assert.equal(elements[0].type, "truss");
  assert.equal(elements[0].layer, "S-TRUSS");
  assert.deepEqual(elements[0].params, { trussId: "truss_0001", roofId: "roof_0001", spanMm: 8600, spacingMm: 600, members: 4 });
  assert.equal(elements[0].solids.length, 4);
  assert.ok(elements[0].solids.every((s) => s.vertices.length === 8));
  assert.ok(elements.every((e) => e.solids.length === 4));

  const rt = new SelmRuntime({ name: "Roof Framing Web", dataDir: await mkdtemp(join(tmpdir(), "selm-roof-framing-")), sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  try {
    await rt.runTool("selm.parametric.update", { w: 11000 });
    const tool = await rt.runTool("selm.roof.framing");
    assert.equal(tool.ok, true);
    assert.equal(tool.trusses, 20);
    assert.equal(tool.members, 80);
    assert.equal(tool.hash, "d6be3d562241");
    assert.equal(tool.summary.hash, "d6be3d562241");
    assert.equal(tool.validation.ok, true);
    const csvTool = await rt.runTool("selm.roof.framing", { csv: true });
    assert.equal(csvTool.ok, true);
    assert.equal(csvTool.format, "csv");
    assert.equal(csvTool.csv, roofFramingToCSV(design));
    const preview = await rt.runTool("selm.roof.framing.add", { addToDesign: false });
    assert.equal(preview.ok, true);
    assert.equal(preview.added, 0);
    assert.equal(preview.preview.length, 20);
    const added = await rt.runTool("selm.roof.framing.add");
    assert.equal(added.ok, true);
    assert.equal(added.added, 20);
    assert.equal(added.summary.trusses, 20);
    assert.equal(added.report.ok, true);
    assert.ok(!added.report.warnings.includes("Roof framing outside roof bounds"));
    const truss = rt.project.design.elements.find((e) => e.type === "truss");
    assert.equal(truss.layer, "S-TRUSS");
    assert.equal(truss.solids.length, 4);
    assert.equal(phaseForElement(truss), "structure");
    assert.equal(packageIdForElement(truss), "roofing");
    const takeoff = buildTakeoff(rt.project.design, rt.project.schedule);
    assert.equal(takeoff.trussCount, 20);
    assert.equal(takeoff.trussMemberCount, 80);
    assert.ok(Math.abs(takeoff.trussLengthM - 420.261) < 0.002);
    assert.ok(Math.abs(takeoff.trussVolumeM3 - 7.5647) < 0.002);
    assert.ok(takeoff.trussMassKg > 3782 && takeoff.trussMassKg < 3783);
    assert.equal(takeoff.quantities.trussCount, 20);
    const bom = buildBOM(rt.project.design, rt.project.schedule).find((r) => r.part === "Rangka atap kayu");
    assert.ok(bom);
    assert.equal(bom.qty, 20);
    assert.equal(bom.type, "truss");

    const base = `http://127.0.0.1:${port}`;
    const api = await (await fetch(`${base}/api/roof-framing`)).json();
    assert.equal(api.ok, true);
    assert.equal(api.summary.trusses, 20);
    assert.equal(api.trusses.length, 20);
    assert.deepEqual(api.trusses[0], { trussId: "truss_0001", x: -300, members: 4 });
    const csvRes = await fetch(`${base}/api/export/roof-framing.csv`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type") || "", /text\/csv/);
    assert.equal(csvRes.headers.get("content-disposition"), 'attachment; filename="selm-roof-framing.csv"');
    assert.equal(Buffer.byteLength(await csvRes.text()), 3711);
    const post = await (await fetch(`${base}/api/roof-framing/add`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ spacingMm: 1200 }) })).json();
    assert.equal(post.ok, true);
    assert.equal(post.added, 10);
    assert.equal(post.summary.trusses, 10);
    const ui = await (await fetch(`${base}/`)).text();
    for (const marker of ["m5-roofframe", "roofframe-summary", "roofframe-table", "btn-roofframe-run", "btn-roofframe-add", "link-roofframe-csv"]) {
      assert.ok(ui.includes(marker), `UI missing ${marker}`);
    }
    const appjs = await (await fetch(`${base}/app.js`)).text();
    assert.ok(appjs.includes("loadRoofFrameCard"));

    const emptyRt = new SelmRuntime({ name: "Roof Empty", dataDir: await mkdtemp(join(tmpdir(), "selm-roof-empty-")), sketchupUrl: "http://127.0.0.1:1" });
    try {
      const emptyTool = await emptyRt.runTool("selm.roof.framing");
      assert.equal(emptyTool.ok, true);
      assert.equal(emptyTool.trusses, 0);
      const emptyAdd = await emptyRt.runTool("selm.roof.framing.add");
      assert.equal(emptyAdd.ok, true);
      assert.equal(emptyAdd.added, 0);
    } finally {
      await rm(emptyRt.dataDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
