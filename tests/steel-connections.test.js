import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  STEEL_CONN_DEFAULTS, findJoints, plateMassKg, boltMassKg, steelConnections,
  steelConnSummary, steelConnToCSV, makeSteelConnections, validateSteelConnections,
} from "../src/core/steel-connections.js";
import { addElements } from "../src/core/design-graph.js";
import { buildTakeoff, buildBOM } from "../src/core/takeoff.js";
import { verifyDesign } from "../src/core/verify.js";
import { packageIdForElement } from "../src/core/nrm1.js";
import { box } from "../src/core/solids.js";

const REFERENCE_COLUMNS = [
  { x: 0, y: 0, w: 300, d: 300, height: 2800, material: "steel" },
  { x: 5800, y: 0, w: 300, d: 300, height: 2800, material: "steel" },
];
const REFERENCE_BEAMS = [
  { start: [0, 0], end: [5800, 0], width: 200, depth: 300, z: 2500, material: "steel" },
];

async function steelRuntime(name = "Steel Connections Demo") {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-steel-conn-"));
  const rt = new SelmRuntime({ name, dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", {
    w: 10000, d: 8000, bedrooms: 2,
    columns: REFERENCE_COLUMNS,
    beams: REFERENCE_BEAMS,
  });
  return rt;
}

function close(actual, expected, tol = 0.001, label = "") {
  assert.ok(Math.abs(actual - expected) <= tol, `${label} expected ${expected} got ${actual}`);
}

test("findJoints finds deterministic start/end joints and none without columns", async () => {
  const rt = await steelRuntime();
  try {
    const design = rt.project.design;
    const columns = design.elements.filter((e) => e.type === "column");
    const beam = design.elements.find((e) => e.type === "beam");
    assert.equal(columns.length, 2);
    assert.ok(beam);
    const joints = findJoints(design);
    assert.equal(joints.length, 2);
    assert.deepEqual(joints.map((j) => j.id), ["conn_0001", "conn_0002"]);
    assert.deepEqual(joints.map((j) => j.at), ["start", "end"]);
    assert.deepEqual(joints.map((j) => j.beamId), [beam.id, beam.id]);
    assert.deepEqual(joints.map((j) => j.columnId), [columns[0].id, columns[1].id]);
    assert.deepEqual([joints[0].x, joints[0].y, joints[0].z], [0, 0, 2500]);
    assert.deepEqual([joints[1].x, joints[1].y, joints[1].z], [5800, 0, 2500]);

    const reversed = { ...design, elements: [...design.elements].reverse() };
    assert.deepEqual(findJoints(reversed), joints);

    const noColumns = { ...design, elements: design.elements.filter((e) => e.type !== "column") };
    assert.deepEqual(findJoints(noColumns), []);
    assert.deepEqual(findJoints({ elements: [] }), []);
    assert.equal(STEEL_CONN_DEFAULTS.jointTolMm, 300);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("steelConnections summary matches reference masses and is deterministic", async () => {
  const rt = await steelRuntime();
  try {
    const design = rt.project.design;
    assert.equal(plateMassKg(), 3.14);
    close(boltMassKg(), 0.0631, 0.0001, "single bolt");
    const a = steelConnections(design);
    const b = steelConnections(design);
    assert.equal(JSON.stringify(a), JSON.stringify(b));
    assert.equal(a.joints.length, 2);
    assert.equal(a.pieces.length, 4);
    assert.equal(a.summary.joints, 2);
    assert.equal(a.summary.plates, 2);
    assert.equal(a.summary.bolts, 8);
    close(a.summary.plateMassKg, 6.28, 0.001, "plateMassKg");
    close(a.summary.boltMassKg, 0.5051, 0.001, "boltMassKg");
    close(a.summary.totalMassKg, 6.7851, 0.001, "totalMassKg");
    assert.deepEqual(steelConnSummary(design), a.summary);

    assert.equal(a.pieces[0].piece, "conn_0001:plate");
    assert.equal(a.pieces[0].kind, "plate");
    assert.equal(a.pieces[0].profile, "PL 200x200x10");
    assert.equal(a.pieces[0].lengthMm, 0);
    assert.equal(a.pieces[0].qty, 1);
    close(a.pieces[0].massKg, 3.14, 0.001, "plate piece");
    assert.equal(a.pieces[1].piece, "conn_0001:bolt");
    assert.equal(a.pieces[1].kind, "bolt");
    assert.equal(a.pieces[1].profile, "M16x40");
    assert.equal(a.pieces[1].lengthMm, 40);
    assert.equal(a.pieces[1].qty, 4);
    close(a.pieces[1].massKg, 0.2525, 0.001, "bolt piece");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("steelConnToCSV emits header plus 4 rows and validateSteelConnections checks structure", async () => {
  const rt = await steelRuntime();
  try {
    const result = steelConnections(rt.project.design);
    const csv = steelConnToCSV(result);
    const lines = csv.split("\n");
    assert.equal(lines[0], "piece,kind,profile,length_mm,qty,mass_kg");
    assert.equal(lines.length, 5);
    assert.equal(lines.length - 1, 4);
    assert.ok(!csv.includes("\r"));
    assert.ok(lines[1].includes("conn_0001:plate") && lines[1].includes("PL 200x200x10") && lines[1].includes("3.14"));
    assert.ok(lines[2].includes("conn_0001:bolt") && lines[2].includes("M16x40") && lines[2].includes("0.2525"));

    const valid = validateSteelConnections(result);
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.issues, []);
    assert.equal(valid.joints, 2);
    assert.equal(valid.bolts, 8);
    close(valid.totalMassKg, 6.7851, 0.001, "validated mass");

    const missingRefs = validateSteelConnections({
      summary: { joints: 1, plates: 1, bolts: 4, plateMassKg: 3.14, boltMassKg: 0.2525, totalMassKg: 3.3925 },
      joints: [{ id: "conn_0001", beamId: "beam_0001" }],
      pieces: [],
    });
    assert.equal(missingRefs.ok, false);
    assert.ok(missingRefs.issues.some((s) => /beamId|columnId/.test(s)));
    const negative = validateSteelConnections({
      summary: { joints: -1, plates: 0, bolts: 0, plateMassKg: -1, boltMassKg: 0, totalMassKg: -1 },
      joints: [],
      pieces: [],
    });
    assert.equal(negative.ok, false);
    assert.ok(negative.issues.length >= 1);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("makeSteelConnections adds conn elements; takeoff, NRM1 package, BOM, schedule and warning integrate", async () => {
  const rt = await steelRuntime("Steel Connections Unit");
  try {
    const design = rt.project.design;
    const before = buildTakeoff(design, rt.ensureSchedule());
    assert.equal(before.steelConnCount, 0);
    assert.equal(before.steelConnBoltCount, 0);
    assert.equal(before.steelConnMassKg, 0);

    const elements = makeSteelConnections(design);
    assert.equal(elements.length, 2);
    for (const el of elements) {
      assert.equal(el.type, "conn");
      assert.equal(el.layer, "S-CONN");
      assert.equal(el.material, "steel");
      assert.match(el.name, /^End plate conn_000[12]$/);
      assert.equal(el.params.bolts, 4);
      assert.equal(el.solids.length, 1);
    }
    const added = addElements(design, elements);
    const schedule = rt.rebuildSchedule();
    for (const el of added) {
      assert.equal(packageIdForElement(el), "frame");
      const schedEl = schedule.elements.find((e) => e.id === el.id);
      assert.equal(schedEl.phase, "structure");
      assert.ok(schedEl.cost > 0);
    }
    const after = buildTakeoff(design, schedule);
    assert.equal(after.steelConnCount, 2);
    assert.equal(after.steelConnBoltCount, 8);
    close(after.steelConnMassKg, 6.7851, 0.001, "takeoff mass");
    assert.equal(after.quantities.steelConnCount, 2);
    assert.equal(after.quantities.steelConnBoltCount, 8);
    close(after.quantities.steelConnMassKg, 6.7851, 0.001, "takeoff quantity mass");

    const bom = buildBOM(design, schedule);
    const connRow = bom.find((row) => row.type === "conn");
    assert.ok(connRow);
    assert.equal(connRow.part, "Sambungan baja");
    assert.equal(connRow.qty, 2);

    const report = verifyDesign(design);
    assert.equal(report.ok, true);
    assert.ok(!report.warnings.some((w) => w.includes("Steel connection outside beam/column bounds")));

    const beam = design.elements.find((e) => e.type === "beam");
    const column = design.elements.find((e) => e.type === "column");
    const badConn = {
      id: "conn_9999", type: "conn", layer: "S-CONN", material: "steel", name: "Bad conn",
      params: { jointId: "conn_9999", beamId: beam.id, columnId: column.id, plateW: 200, plateH: 200, plateT: 10, boltD: 16, boltLen: 40, bolts: 4 },
      solids: [box({ x: 99999, y: 99999, z: 99999, w: 200, d: 200, h: 10 })],
    };
    const badReport = verifyDesign({ ...design, elements: [...design.elements, badConn] });
    assert.equal(badReport.ok, true);
    assert.ok(badReport.warnings.includes("Steel connection outside beam/column bounds"));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("web API, tools and UI expose steel connections, CSV, add and empty-design 200", async () => {
  const rt = await steelRuntime("Steel Connections Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const res = await fetch(`${base}/api/steel-connections`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.summary.joints, 2);
    assert.equal(data.summary.plates, 2);
    assert.equal(data.summary.bolts, 8);
    close(data.summary.totalMassKg, 6.7851, 0.001, "API mass");
    assert.equal(data.joints.length, 2);
    assert.equal(data.pieces.length, 4);
    assert.deepEqual(data.joints.map((j) => j.id), ["conn_0001", "conn_0002"]);

    const csvRes = await fetch(`${base}/api/export/steel-connections.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").startsWith("text/csv"));
    assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-steel-connections\.csv"/);
    const csvText = await csvRes.text();
    assert.equal(csvText.split("\n")[0], "piece,kind,profile,length_mm,qty,mass_kg");
    assert.equal(csvText.split("\n").length, 5);

    const sumTool = await rt.runTool("selm.steel.connections");
    assert.equal(sumTool.ok, true);
    assert.equal(sumTool.joints, 2);
    assert.equal(sumTool.summary.joints, 2);
    assert.equal(sumTool.summary.bolts, 8);
    close(sumTool.totalMassKg, 6.7851, 0.001, "tool mass");
    const csvTool = await rt.runTool("selm.steel.connections", { csv: true });
    assert.equal(csvTool.ok, true);
    assert.equal(csvTool.format, "csv");
    assert.ok(csvTool.csv.startsWith("piece,kind,profile,length_mm,qty,mass_kg\n"));

    const stateBefore = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.equal(stateBefore.steelConnections, undefined);
    assert.equal(stateBefore.steelConnSummary, undefined);

    const addRes = await fetch(`${base}/api/steel-connections/add`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}),
    });
    assert.equal(addRes.status, 200);
    const added = await addRes.json();
    assert.equal(added.ok, true);
    assert.equal(added.added, 2);
    assert.equal(added.summary.joints, 2);
    assert.equal(added.summary.bolts, 8);
    assert.equal(rt.project.design.elements.filter((e) => e.type === "conn").length, 2);
    assert.ok(rt.project.design.layers["S-CONN"]);

    const addTool = await rt.runTool("selm.steel.add", {});
    assert.equal(addTool.ok, true);
    assert.equal(addTool.added, 2);
    assert.equal(addTool.count, 2);
    assert.equal(addTool.elements.length, 2);
    assert.equal(addTool.elements[0].type, "conn");
    assert.equal(addTool.summary.totalMassKg, 6.7851);
    assert.equal(addTool.report.ok, true);
    assert.equal(rt.project.design.elements.filter((e) => e.type === "conn").length, 4);
    const preview = await rt.runTool("selm.steel.add", { addToDesign: false });
    assert.equal(preview.ok, true);
    assert.equal(preview.added, 0);
    assert.equal(preview.preview.length, 2);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of [
      'id="m5-steelconn"', "data-steelconn-add", "/api/export/steel-connections.csv",
      "Takeoff geometrik — bukan cek kekuatan sambungan", "DSTV .nc1",
    ]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["loadSteelConnCard", "/api/steel-connections", "/api/steel-connections/add", "Joints:"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/steel-connections.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function steelConnections"));

    const emptyDir = await mkdtemp(join(tmpdir(), "selm-steel-conn-empty-"));
    const empty = new SelmRuntime({ name: "Steel Connections Empty", dataDir: emptyDir, sketchupUrl: "http://127.0.0.1:1" });
    await empty.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const emptyRes = await fetch(`http://127.0.0.1:${s2.port}/api/steel-connections/add`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}),
      });
      assert.equal(emptyRes.status, 200);
      const emptyData = await emptyRes.json();
      assert.equal(emptyData.ok, true);
      assert.equal(emptyData.added, 0);
      assert.equal(emptyData.summary.joints, 0);
      assert.equal(emptyData.summary.totalMassKg, 0);
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(emptyDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
