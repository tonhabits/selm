import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  IDS_DEFAULTS, IDS_HONESTY_NOTES, IDS_RULES, idsSpecs, idsApplicable,
  idsCheck, idsSummary, idsToCSV, validateIds,
} from "../src/core/ids-lite.js";

async function house() {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-ids-"));
  const rt = new SelmRuntime({ name: "IDS Test", dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  return { rt, dataDir };
}

test("ids-lite: defaults, honesty notes, 10 aturan I01–I10 beku", () => {
  assert.equal(IDS_DEFAULTS.hashLen, 12);
  assert.equal(IDS_DEFAULTS.maxRules, 64);
  assert.ok(Object.isFrozen(IDS_DEFAULTS));
  assert.equal(IDS_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(IDS_HONESTY_NOTES));
  assert.equal(IDS_RULES.length, 10);
  assert.deepEqual(IDS_RULES.map((r) => r.id), ["I01", "I02", "I03", "I04", "I05", "I06", "I07", "I08", "I09", "I10"]);
  assert.ok(Object.isFrozen(IDS_RULES) && Object.isFrozen(IDS_RULES[0]));
  assert.equal(idsSpecs(), IDS_RULES);
  for (const r of IDS_RULES) {
    assert.ok(["error", "warning"].includes(r.severity), r.id);
    assert.ok(Array.isArray(r.entity) && r.entity.length > 0, r.id);
    assert.ok(["range", "presence", "property", "enum", "layer"].includes(r.facet), r.id);
  }
  assert.equal(idsApplicable({ type: "wall" }, IDS_RULES[0]), true);
  assert.equal(idsApplicable({ type: "floor" }, IDS_RULES[0]), false);
  assert.equal(idsApplicable({ type: "label" }, IDS_RULES[7]), true);
});

test("ids-lite: demo house 27 elemen → 120 cek lolos, hash 12 hex stabil", async () => {
  const { rt, dataDir } = await house();
  try {
    const design = rt.project.design;
    assert.equal(design.elements.length, 27);
    const checks = idsCheck(design);
    assert.equal(checks.ok, true);
    assert.equal(checks.rules, 10);
    assert.equal(checks.total, 120);
    assert.equal(checks.passed, 120);
    assert.equal(checks.failed, 0);
    assert.equal(checks.skipped, 0);
    assert.deepEqual(checks.results.map((r) => r.checked), [17, 17, 5, 5, 0, 17, 5, 27, 27, 0]);
    for (const r of checks.results) assert.equal(r.failures.length, 0, r.id);
    const sum = idsSummary(design);
    assert.equal(sum.ok, true);
    assert.equal(sum.total, 120);
    assert.equal(sum.hash, "d5b882025b57");
    assert.match(sum.hash, /^[0-9a-f]{12}$/);
    assert.deepEqual(sum.failures, []);
    assert.deepEqual(idsSummary(design), sum);
    assert.deepEqual(idsCheck(design), checks);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("ids-lite: mendeteksi pelanggaran I01/I02/I04/I07/I08/I09 dengan detail", async () => {
  const { rt, dataDir } = await house();
  try {
    const d = structuredClone(rt.project.design);
    const byId = (id) => d.elements.find((e) => e.id === id);
    byId("wall_0001").params.thickness = 80;
    byId("wall_0002").params.length = 500;
    byId("floor_0001").params.polygon = [[0, 0], [100, 0], [100, 100]];
    byId("floor_0002").material = "steel";
    byId("wall_0003").layer = "X-WALL";
    delete byId("wall_0004").params;
    const checks = idsCheck(d);
    assert.equal(checks.ok, false);
    const get = (id) => checks.results.find((r) => r.id === id);
    assert.equal(get("I01").failed, 1);
    assert.equal(get("I01").failures[0].element, "wall_0001");
    assert.ok(get("I01").failures[0].detail.includes("params.thickness=80 < 100"));
    assert.equal(get("I02").failed, 1);
    assert.equal(get("I02").failures[0].element, "wall_0002");
    assert.equal(get("I04").failed, 1);
    assert.ok(get("I04").failures[0].detail.includes("length=3 != 4"));
    assert.equal(get("I07").failed, 1);
    assert.ok(get("I07").failures[0].detail.includes("material=steel"));
    assert.equal(get("I08").failed, 1);
    assert.equal(get("I08").failures[0].element, "wall_0003");
    assert.equal(get("I09").failed, 1);
    assert.equal(get("I09").failures[0].element, "wall_0004");
    const sum = idsSummary(d);
    assert.equal(sum.ok, false);
    assert.ok(sum.failed >= 6);
    assert.ok(sum.failures.some((f) => f.rule === "I09" && f.element === "wall_0004"));
    assert.notEqual(sum.hash, "d5b882025b57");
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("ids-lite: aturan kustom (I05 stair, I10 asset), skip field hilang, enum/range", () => {
  const design = {
    elements: [
      { id: "stair_0001", type: "stair", layer: "A-STAIR", params: { risers: 1, width: 700 } },
      { id: "asset_0001", type: "asset", layer: "A-FURN", params: { w: -1, d: 100 } },
      { id: "wall_0001", type: "wall", layer: "A-WALL", params: {} },
    ],
  };
  const checks = idsCheck(design);
  const get = (id) => checks.results.find((r) => r.id === id);
  assert.equal(get("I05").checked, 1);
  assert.equal(get("I05").failed, 1);
  assert.ok(get("I05").failures[0].detail.includes("params.risers=1 < 2"));
  assert.equal(get("I10").checked, 1);
  assert.equal(get("I10").failed, 1);
  assert.ok(get("I10").failures[0].detail.includes("params.w=-1 < 0"));
  assert.equal(get("I01").skipped, 1);
  assert.equal(get("I02").skipped, 1);
  assert.equal(get("I04").checked, 0);
  const custom = [{ id: "C01", title: "Material enum", severity: "warning", entity: ["wall"], facet: "enum", property: "material", value: ["brick", "concrete"] }];
  assert.equal(idsCheck(design, { rules: custom }).results[0].skipped, 1);
  const withMat = { elements: [{ id: "wall_0001", type: "wall", layer: "A-WALL", material: "wood", params: {} }] };
  const r = idsCheck(withMat, { rules: custom }).results[0];
  assert.equal(r.failed, 1);
  assert.ok(r.failures[0].detail.includes("material=wood not in [brick|concrete]"));
  const ok = idsCheck(withMat, { rules: [{ ...custom[0], value: ["wood"] }] });
  assert.equal(ok.ok, true);
});

test("ids-lite: CSV 11 baris, quoting aman, validateIds, desain kosong, wiring tool/API/UI", async () => {
  const { rt, dataDir } = await house();
  try {
    const design = rt.project.design;
    const csv = idsToCSV(design);
    const lines = csv.split("\n");
    assert.equal(lines.length, 11);
    assert.equal(lines[0], "rule,title,severity,entity,element,detail,ok");
    assert.ok(lines[1].startsWith("I01,Ketebalan dinding minimum,error,wall,,passed 17/17 skipped 0,true"));
    const bad = structuredClone(design);
    bad.elements.find((e) => e.id === "wall_0001").params.thickness = 80;
    const badCsv = idsToCSV(bad);
    assert.ok(badCsv.includes('I01,Ketebalan dinding minimum,error,wall,wall_0001,params.thickness=80 < 100,false'));
    const quoted = idsCheck(design, { rules: [{ id: "Q01", title: 'Judul, "kutip"', severity: "warning", entity: ["wall"], facet: "presence", property: "params.missing" }] });
    assert.equal(quoted.failed, 17);
    const qcsv = idsToCSV(design, { rules: [{ id: "Q01", title: 'Judul, "kutip"', severity: "warning", entity: ["wall"], facet: "presence", property: "params.missing" }] });
    assert.ok(qcsv.split("\n")[1].startsWith('Q01,"Judul, ""kutip""",warning,wall,wall_0001,'));
    assert.equal(validateIds(design).ok, true);
    assert.equal(validateIds(design, { rules: Array.from({ length: 65 }, (_, i) => ({ ...IDS_RULES[0], id: "X" + i })) }).ok, false);
    const empty = idsSummary({ elements: [] });
    assert.equal(empty.ok, true);
    assert.equal(empty.rules, 10);
    assert.equal(empty.total, 0);
    assert.equal(empty.hash, "c1a97a0b11ab");
    assert.equal(idsToCSV({ elements: [] }).split("\n").length, 11);
    assert.equal(validateIds({ elements: [] }).ok, true);
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const res = await fetch(`${base}/api/ids-check`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.equal(data.summary.rules, 10);
      assert.equal(data.summary.total, 120);
      assert.equal(data.summary.passed, 120);
      assert.equal(data.summary.failed, 0);
      assert.equal(data.summary.skipped, 0);
      assert.equal(data.summary.hash, "d5b882025b57");
      assert.equal(data.summary.results.length, 10);
      assert.equal(data.rules.length, 10);
      assert.equal(data.rules[0].id, "I01");

      const csvRes = await fetch(`${base}/api/ids-check.csv`);
      assert.equal(csvRes.status, 200);
      assert.ok((csvRes.headers.get("content-type") || "").startsWith("text/csv"));
      assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-ids-check\.csv"/);
      const csvText = await csvRes.text();
      assert.equal(csvText.split("\n").length, 11);
      assert.equal(csvText.split("\n")[0], "rule,title,severity,entity,element,detail,ok");

      const rulesRes = await fetch(`${base}/api/ids-rules`);
      assert.equal(rulesRes.status, 200);
      const rulesData = await rulesRes.json();
      assert.equal(rulesData.ok, true);
      assert.equal(rulesData.rules.length, 10);
      assert.deepEqual(rulesData.rules.map((r) => r.id), ["I01", "I02", "I03", "I04", "I05", "I06", "I07", "I08", "I09", "I10"]);

      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.idsCheck, undefined);
      assert.equal(state.idsSummary, undefined);

      const tool = await rt.runTool("selm.ids.check");
      assert.equal(tool.ok, true);
      assert.equal(tool.format, "summary");
      assert.equal(tool.rules, 10);
      assert.equal(tool.total, 120);
      assert.equal(tool.hash, "d5b882025b57");
      assert.equal(tool.summary.total, 120);
      assert.equal(tool.results.length, 10);
      assert.equal(tool.validation.ok, true);
      assert.deepEqual(tool.defaults, IDS_DEFAULTS);
      assert.equal(tool.honestyNotes.length, 3);
      const csvTool = await rt.runTool("selm.ids.check", { format: "csv" });
      assert.equal(csvTool.ok, true);
      assert.equal(csvTool.format, "csv");
      assert.ok(csvTool.csv.startsWith("rule,title,severity,entity,element,detail,ok\n"));
      const badTool = await rt.runTool("selm.ids.check", { format: "xml" });
      assert.equal(badTool.ok, false);
      const rulesTool = await rt.runTool("selm.ids.rules");
      assert.equal(rulesTool.ok, true);
      assert.equal(rulesTool.rules.length, 10);
      assert.deepEqual(rulesTool.defaults, IDS_DEFAULTS);
      assert.equal(rulesTool.honestyNotes.length, 3);

      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-ids"', 'id="ids-summary"', 'id="ids-list"', 'id="btn-ids-check"', 'id="link-ids-csv"', 'id="ids-honesty"',
        "/api/ids-check.csv", "IDS lite v2", "tanpa parser XML IDS", "bukan validator kode bangunan resmi", "tanpa IfcPropertySet",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of ["loadIdsCard", "/api/ids-check", "IDS subset v2", "bukan validator kode bangunan resmi", "btn-ids-check"]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      const coreRes = await fetch(`${base}/core/ids-lite.js`);
      assert.equal(coreRes.status, 200);
      assert.ok((await coreRes.text()).includes("export function idsCheck"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
