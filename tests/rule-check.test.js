import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  RULE_DEFAULTS, RULE_HONESTY_NOTES, RULE_SET, roomBoxes,
  ruleChecks, rulesSummary, ruleCheckToCSV, validateRuleCheck,
} from "../src/core/rule-check.js";

async function houseRuntime(name = "Rule Check Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-rule-check-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  return rt;
}

test("RULE_DEFAULTS, RULE_SET order R01..R06 and honesty notes match the spec", () => {
  assert.deepEqual(RULE_DEFAULTS, {
    minWallHeightMm: 2400,
    minDoorWidthMm: 800,
    minWindowWidthMm: 600,
    minRoomAreaM2: 3.0,
    minBedroomAreaM2: 6.0,
  });
  assert.deepEqual(RULE_SET.map((r) => r.id), ["R01", "R02", "R03", "R04", "R05", "R06"]);
  assert.deepEqual(RULE_SET.map((r) => r.severity), ["error", "error", "warning", "warning", "warning", "warning"]);
  assert.equal(RULE_SET.length, 6);
  assert.ok(RULE_HONESTY_NOTES.length >= 3);
  assert.ok(RULE_HONESTY_NOTES.some((n) => n.includes("IDS subset")));
  assert.ok(RULE_HONESTY_NOTES.some((n) => n.includes("bukan validator kode bangunan resmi")));
  assert.ok(RULE_HONESTY_NOTES.some((n) => n.includes("bbox polygon lantai 4 titik")));
});

test("demo house yields 79 checks, 78 passed, 1 failed R02 wall_0005 and 6 rule results", async () => {
  const rt = await houseRuntime();
  try {
    const design = rt.project.design;
    assert.equal(design.elements.length, 27);
    const rooms = roomBoxes(design);
    assert.deepEqual(rooms.map((r) => r.id), ["floor_0001", "floor_0002", "floor_0003", "floor_0004", "floor_0005"]);
    assert.deepEqual(rooms.map((r) => r.areaMm2), [26912000, 19488000, 13776000, 13776000, 6048000]);
    assert.equal(rooms[0].name, "Floor living");
    assert.equal(rooms[0].w, 5800);
    assert.equal(rooms[0].h, 4640);

    const checks = ruleChecks(design);
    assert.equal(checks.ok, false);
    assert.equal(checks.total, 79);
    assert.equal(checks.passed, 78);
    assert.equal(checks.failed, 1);
    assert.equal(checks.results.length, 6);
    assert.deepEqual(checks.results.map((r) => r.id), ["R01", "R02", "R03", "R04", "R05", "R06"]);
    assert.deepEqual(checks.results.map((r) => r.checked), [17, 4, 4, 5, 27, 22]);
    assert.equal(checks.results[0].failures.length, 0);
    assert.deepEqual(checks.results[1].failures, [{ element: "wall_0005", detail: "width=700 < 800" }]);
    assert.equal(checks.results[2].failures.length, 0);
    assert.equal(checks.results[3].failures.length, 0);
    assert.equal(checks.results[4].failures.length, 0);
    assert.equal(checks.results[5].failures.length, 0);

    const summary = rulesSummary(design);
    assert.equal(summary.ok, false);
    assert.equal(summary.rules, 6);
    assert.equal(summary.total, 79);
    assert.equal(summary.passed, 78);
    assert.equal(summary.failed, 1);
    assert.deepEqual(summary.failures, [{ rule: "R02", element: "wall_0005", detail: "width=700 < 800" }]);
    assert.match(summary.hash, /^[0-9a-f]{12}$/);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("rule check hash and CSV are deterministic across calls, element order and fresh processes", async () => {
  const rt = await houseRuntime("Rule Check Determinism");
  try {
    const design = rt.project.design;
    const first = rulesSummary(design);
    const second = rulesSummary(design);
    assert.deepEqual(first, second);
    assert.equal(ruleCheckToCSV(design), ruleCheckToCSV(design));
    const reversed = { ...design, elements: [...design.elements].reverse() };
    assert.deepEqual(rulesSummary(reversed), first);
    assert.equal(ruleCheckToCSV(reversed), ruleCheckToCSV(design));
    const shuffled = { ...design, elements: [design.elements[10], design.elements[0], ...design.elements.slice(1, 10), ...design.elements.slice(11)] };
    assert.deepEqual(rulesSummary(shuffled), first);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }

  const script = `
    import { mkdtemp, rm } from "node:fs/promises";
    import { tmpdir } from "node:os";
    import { join } from "node:path";
    import { SelmRuntime } from "./src/agent/runtime.js";
    import { rulesSummary, ruleCheckToCSV } from "./src/core/rule-check.js";
    const name = process.argv[1];
    const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-rule-proc-")), sketchupUrl: "http://127.0.0.1:1" });
    await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
    console.log(JSON.stringify({ summary: rulesSummary(rt.project.design), csv: ruleCheckToCSV(rt.project.design) }));
    await rm(rt.dataDir, { recursive: true, force: true });
  `;
  const run = (name) => {
    const res = spawnSync(process.execPath, ["--input-type=module", "-e", script, name], { cwd: process.cwd(), encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout.trim());
  };
  const alpha = run("Alpha runtime");
  const beta = run("Beta runtime");
  assert.deepEqual(alpha.summary, beta.summary);
  assert.equal(alpha.csv, beta.csv);
});

test("ruleCheckToCSV emits exact header, R02 failure row, pass summaries and safe quoting", async () => {
  const rt = await houseRuntime("Rule Check CSV");
  try {
    const csv = ruleCheckToCSV(rt.project.design);
    const lines = csv.split("\n");
    assert.equal(lines[0], "rule,title,severity,element,detail,ok");
    assert.equal(lines.length, 7);
    assert.ok(lines.includes("R02,Lebar pintu minimum,error,wall_0005,width=700 < 800,false"));
    assert.ok(lines.includes("R01,Tinggi dinding minimum,error,,passed 17/17,true"));
    assert.ok(lines.includes("R03,Lebar jendela minimum,warning,,passed 4/4,true"));
    assert.ok(lines.includes("R04,Luas ruang minimum,warning,,passed 5/5,true"));
    assert.ok(lines.includes("R05,Awalan layer sesuai tipe,warning,,passed 27/27,true"));
    assert.ok(lines.includes("R06,Material dikenal,warning,,passed 22/22,true"));
    assert.ok(!csv.includes("\r"));
    assert.equal(ruleCheckToCSV({ elements: [] }).split("\n").length, 7);
    assert.equal(ruleCheckToCSV({ elements: [] }).split("\n")[1], "R01,Tinggi dinding minimum,error,,passed 0/0,true");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }

  const tricky = {
    elements: [
      { id: 'wall,"q"', type: "wall", layer: "BAD", material: "brick", params: { height: 2800, openings: [] } },
    ],
  };
  const csv = ruleCheckToCSV(tricky);
  assert.ok(csv.includes('"wall,""q"""'));
  assert.ok(csv.includes("layer=BAD != A-WALL"));
  assert.ok(!csv.includes("\r"));
});

test("validateRuleCheck, tool, API, UI markers and empty design work", async () => {
  const rt = await houseRuntime("Rule Check Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const valid = validateRuleCheck(rt.project.design);
    assert.equal(valid.ok, true);
    assert.equal(valid.checks.length, 3);
    assert.deepEqual(valid.checks.map((c) => c.name), ["rules", "hash", "details"]);
    assert.ok(valid.checks.every((c) => c.ok));
    assert.match(valid.hash, /^[0-9a-f]{12}$/);
    assert.equal(validateRuleCheck({ elements: [] }).ok, true);

    const res = await fetch(`${base}/api/rule-check`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.summary.rules, 6);
    assert.equal(data.summary.total, 79);
    assert.equal(data.summary.passed, 78);
    assert.equal(data.summary.failed, 1);
    assert.equal(data.summary.results.length, 6);
    assert.equal(data.summary.failures[0].element, "wall_0005");

    const csvRes = await fetch(`${base}/api/rule-check.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").startsWith("text/csv"));
    assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-rule-check\.csv"/);
    const csvText = await csvRes.text();
    assert.equal(csvText.split("\n")[0], "rule,title,severity,element,detail,ok");
    assert.ok(csvText.includes("R02,Lebar pintu minimum,error,wall_0005,width=700 < 800,false"));

    const state = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.equal(state.ruleCheck, undefined);
    assert.equal(state.rulesSummary, undefined);

    const tool = await rt.runTool("selm.rules.check");
    assert.equal(tool.ok, true);
    assert.equal(tool.format, "summary");
    assert.equal(tool.rules, 6);
    assert.equal(tool.total, 79);
    assert.equal(tool.failed, 1);
    assert.equal(tool.summary.failed, 1);
    assert.equal(tool.validation.ok, true);
    assert.deepEqual(tool.defaults, RULE_DEFAULTS);
    assert.ok(tool.honestyNotes.length >= 3);
    const csvTool = await rt.runTool("selm.rules.check", { format: "csv" });
    assert.equal(csvTool.ok, true);
    assert.equal(csvTool.format, "csv");
    assert.ok(csvTool.csv.startsWith("rule,title,severity,element,detail,ok\n"));
    const badTool = await rt.runTool("selm.rules.check", { format: "xml" });
    assert.equal(badTool.ok, false);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of [
      'id="m5-rulecheck"', 'id="rulecheck-summary"', 'id="rulecheck-list"', 'id="btn-rule-check"',
      "/api/rule-check.csv", "Rule check (lite)", "IDS subset",
      "bukan validator kode bangunan resmi", "bbox polygon lantai 4 titik",
    ]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["loadRuleCheckCard", "/api/rule-check", "IDS subset", "bukan validator kode bangunan resmi"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/rule-check.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function ruleChecks"));

    const emptyDir = await mkdtemp(join(tmpdir(), "selm-rule-empty-"));
    const empty = new SelmRuntime({ name: "Rule Check Empty", dataDir: emptyDir, sketchupUrl: "http://127.0.0.1:1" });
    empty.reset("Rule Check Empty");
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const emptyBase = `http://127.0.0.1:${s2.port}`;
      const emptyRes = await fetch(`${emptyBase}/api/rule-check`);
      assert.equal(emptyRes.status, 200);
      const emptyData = await emptyRes.json();
      assert.equal(emptyData.ok, true);
      assert.equal(emptyData.summary.rules, 6);
      assert.equal(emptyData.summary.total, 0);
      assert.equal(emptyData.summary.passed, 0);
      assert.equal(emptyData.summary.failed, 0);
      assert.equal(emptyData.summary.ok, true);
      const emptyCsv = await fetch(`${emptyBase}/api/rule-check.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.equal(emptyCsv.headers.get("content-type")?.startsWith("text/csv"), true);
      const text = await emptyCsv.text();
      assert.equal(text.split("\n")[0], "rule,title,severity,element,detail,ok");
      assert.equal(text.split("\n").length, 7);
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(emptyDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
