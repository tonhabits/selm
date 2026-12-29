import test from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { parseImport, applyImport, scheduleTemplateCSV } from "../src/core/schedule-import.js";

const MSPDI = `<?xml version="1.0" encoding="UTF-8"?>
<Project xmlns="http://schemas.microsoft.com/project">
  <Nodes><Task><UID>1</UID><Name>Site clearance</Name><Start>2026-01-05T08:00:00</Start><Finish>2026-01-09T17:00:00</Finish><Cost>5000000</Cost><PercentComplete>100</PercentComplete><Summary>0</Summary></Task></Nodes>
  <Nodes><Task><UID>2</UID><Name>Foundations</Name><Start>2026-01-10T08:00:00</Start><Finish>2026-01-24T17:00:00</Finish><Cost>25000000</Cost><PercentComplete>40</PercentComplete><Summary>0</Summary></Task></Nodes>
  <Nodes><Task><UID>3</UID><Name>Steel frame</Name><Start>2026-01-25T08:00:00</Start><Finish>2026-02-13T17:00:00</Finish><Cost>60000000</Cost><PercentComplete>0</PercentComplete><Summary>0</Summary></Task></Nodes>
</Project>`;

const CSV = `id,name,start,finish,cost,percentcomplete
1,Site clearance,2026-01-05,2026-01-09,5000000,100
2,Foundations,2026-01-10,2026-01-24,25000000,40
3,Steel frame,2026-01-25,2026-02-13,60000000,0`;

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let k = 0; k < 8; k++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function buildZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const { name, content, deflate = false } of files) {
    const nameBuf = Buffer.from(name, "utf8");
    const raw = Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8");
    const data = deflate ? deflateRawSync(raw) : raw;
    const method = deflate ? 8 : 0;
    const crc = crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    locals.push(local, nameBuf, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0, 8);
    central.writeUInt16LE(method, 10);
    central.writeUInt16LE(0, 12);
    central.writeUInt16LE(0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);
    offset += local.length + nameBuf.length + data.length;
  }
  const cdBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...locals, cdBuf, eocd]);
}

function buildXlsx() {
  const sharedStrings = `<?xml version="1.0" encoding="UTF-8"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><si><t>name</t></si><si><t>start</t></si><si><t>finish</t></si><si><t>cost</t></si><si><t>Site clearance</t></si><si><t>2026-01-05</t></si><si><t>2026-01-09</t></si></sst>`;
  const sheet1 = `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>
    <row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c><c r="C1" t="s"><v>2</v></c><c r="D1" t="s"><v>3</v></c></row>
    <row r="2"><c r="A2" t="s"><v>4</v></c><c r="B2" t="s"><v>5</v></c><c r="C2" t="s"><v>6</v></c><c r="D2"><v>5000000</v></c></row>
  </sheetData></worksheet>`;
  return buildZip([
    { name: "xl/sharedStrings.xml", content: sharedStrings, deflate: false },
    { name: "xl/worksheets/sheet1.xml", content: sheet1, deflate: true },
  ]);
}

test("parseImport mspdi-xml matches reviewer example dates, duration, progress and cost", () => {
  const rows = parseImport("mspdi-xml", MSPDI);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map((r) => r.name), ["Site clearance", "Foundations", "Steel frame"]);
  assert.deepEqual(rows.map((r) => r.key), ["1", "2", "3"]);
  assert.deepEqual(rows.map((r) => r.startDay), [0, 5, 20]);
  assert.deepEqual(rows.map((r) => r.endDay), [5, 20, 40]);
  assert.deepEqual(rows.map((r) => r.durationDays), [5, 15, 20]);
  assert.deepEqual(rows.map((r) => r.progress), [1, 0.4, 0]);
  assert.deepEqual(rows.map((r) => r.cost), [5000000, 25000000, 60000000]);
  assert.equal(rows.reduce((s, r) => s + r.cost, 0), 90000000);
  const withSummary = MSPDI.replace("</Nodes>\n</Project>", `<Nodes><Task><UID>9</UID><Name>Summary</Name><Start>2026-01-05</Start><Finish>2026-02-13</Finish><Summary>1</Summary></Task></Nodes></Nodes>\n</Project>`);
  assert.equal(parseImport("mspdi-xml", withSummary).length, 3);
  assert.throws(() => parseImport("xml-msoffice", MSPDI), /Unknown import kind/);
  assert.throws(() => parseImport("mspdi-xml", "<Project></Project>"), /No valid tasks/);
});

test("parseImport csv is equivalent to mspdi-xml and applyImport reports are identical", () => {
  const xmlRows = parseImport("mspdi-xml", MSPDI);
  const csvRows = parseImport("csv", CSV);
  const pick = (r) => ({ key: r.key, name: r.name, startDay: r.startDay, endDay: r.endDay, durationDays: r.durationDays, progress: r.progress, cost: r.cost });
  assert.deepEqual(csvRows.map(pick), xmlRows.map(pick));
  const semicolon = CSV.replace(/,/g, ";");
  assert.deepEqual(parseImport("csv", semicolon).map(pick), xmlRows.map(pick));
  const rtA = new SelmRuntime({ name: "Import A" });
  const rtB = new SelmRuntime({ name: "Import B" });
  const a = applyImport(rtA, xmlRows, { kind: "mspdi-xml" });
  const b = applyImport(rtB, csvRows, { kind: "csv" });
  assert.deepEqual({ ...b.report, kind: "mspdi-xml" }, a.report);
  assert.equal(a.report.rows, 3);
  assert.equal(a.report.added, 3);
  assert.equal(a.report.matched, 0);
  assert.equal(a.report.skipped, 0);
  assert.equal(a.report.costDelta, 90000000);
  assert.equal(rtA.project.externalActivities.length, 3);
  assert.equal(rtA.project.externalActivities[0].id, "ext_1");
  assert.equal(rtA.project.externalActivities[0].startDay, 0);
  assert.equal(rtA.project.externalActivities[0].endDay, 5);
});

test("parseImport xlsx reads first sheet cached values and inline strings", () => {
  const zip = buildXlsx();
  const rows = parseImport("xlsx", zip);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, "Site clearance");
  assert.equal(rows[0].startDay, 0);
  assert.equal(rows[0].endDay, 5);
  assert.equal(rows[0].durationDays, 5);
  assert.equal(rows[0].cost, 5000000);
  const base64 = zip.toString("base64");
  const fromB64 = parseImport("xlsx", base64);
  assert.equal(fromB64[0].name, "Site clearance");
  const inlineZip = buildZip([{
    name: "xl/worksheets/sheet1.xml",
    deflate: false,
    content: `<worksheet><sheetData><row r="1"><c r="A1" t="inlineStr"><is><t>name</t></is></c><c r="B1" t="inlineStr"><is><t>start</t></is></c><c r="C1" t="inlineStr"><is><t>finish</t></is></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>Inline task</t></is></c><c r="B2" t="inlineStr"><is><t>2026-01-05</t></is></c><c r="C2" t="inlineStr"><is><t>2026-01-09</t></is></c></row></sheetData></worksheet>`,
  }]);
  const inline = parseImport("xlsx", inlineZip);
  assert.equal(inline.length, 1);
  assert.equal(inline[0].name, "Inline task");
  assert.equal(inline[0].endDay, 5);
  assert.throws(() => parseImport("xlsx", Buffer.from("not a zip")), /not a ZIP/);
});

test("applyImport writes overrides, preserves element cost and computes costDelta", async () => {
  const rt = new SelmRuntime({ name: "Import Apply" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const design = rt.project.design;
  const targets = design.elements.filter((e) => e.type !== "label").slice(0, 3);
  targets[0].name = "Site clearance";
  targets[1].name = "Foundations";
  targets[2].name = "Steel frame";
  rt.project.schedule = null;
  rt.rebuildSchedule();
  const before = rt.ensureSchedule();
  const matchedBefore = targets.map((d) => before.elements.find((e) => e.id === d.id));
  const costsBefore = matchedBefore.map((e) => e.cost);
  const rows = parseImport("mspdi-xml", MSPDI, { startDate: before.startDate });
  const { report, schedule } = applyImport(rt, rows, { kind: "mspdi-xml" });
  assert.equal(report.rows, 3);
  assert.equal(report.matched, 3);
  assert.equal(report.added, 0);
  assert.equal(report.skipped, 0);
  assert.equal(report.costDelta, Math.round((90000000 - costsBefore.reduce((s, c) => s + c, 0)) * 1000) / 1000);
  assert.deepEqual(rt.project.scheduleOverrides[targets[0].id], { startDay: 0, endDay: 5 });
  assert.deepEqual(rt.project.scheduleOverrides[targets[1].id], { startDay: 5, endDay: 20 });
  assert.deepEqual(rt.project.scheduleOverrides[targets[2].id], { startDay: 20, endDay: 40 });
  assert.equal(rt.project.evmOverrides[targets[0].id].progress, 1);
  assert.equal(rt.project.evmOverrides[targets[1].id].progress, 0.4);
  assert.equal(rt.project.evmOverrides[targets[2].id].progress, 0);
  const after = rt.ensureSchedule();
  for (const d of targets) {
    const el = after.elements.find((e) => e.id === d.id);
    assert.equal(el.cost, costsBefore[targets.indexOf(d)], "cost unchanged");
  }
  assert.equal(schedule.elements.find((e) => e.id === targets[0].id).startDay, 0);
  assert.equal(schedule.elements.find((e) => e.id === targets[0].id).endDay, 5);
  assert.equal(rt.project.externalActivities.length, 0);
});

test("web API import: bad kind 400, dry run leaves state unchanged, template CSV header", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-import-"));
  const rt = new SelmRuntime({ name: "Import Web", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const bad = await fetch(`${base}/api/schedule/import`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "xml-msoffice", content: MSPDI }),
    });
    assert.equal(bad.status, 400);
    const badJson = await bad.json();
    assert.equal(badJson.ok, false);
    const noTasks = await fetch(`${base}/api/schedule/import`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "mspdi-xml", content: "<Project></Project>" }),
    });
    assert.equal(noTasks.status, 400);
    const before = await fetch(`${base}/api/schedule`).then((r) => r.json());
    const dry = await fetch(`${base}/api/schedule/import`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "mspdi-xml", content: MSPDI, dryRun: true }),
    });
    assert.equal(dry.status, 200);
    const dryJson = await dry.json();
    assert.equal(dryJson.ok, true);
    assert.equal(dryJson.report.rows, 3);
    assert.equal(dryJson.report.added, 3);
    const after = await fetch(`${base}/api/schedule`).then((r) => r.json());
    assert.deepEqual(after.schedule.elements, before.schedule.elements);
    assert.equal(after.schedule.durationDays, before.schedule.durationDays);
    const real = await fetch(`${base}/api/schedule/import`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind: "mspdi-xml", content: MSPDI }),
    });
    assert.equal(real.status, 200);
    const realJson = await real.json();
    assert.equal(realJson.ok, true);
    assert.equal(realJson.report.added, 3);
    const state = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.equal(state.externalActivities.length, 3);
    const tmpl = await fetch(`${base}/api/schedule/import/template`);
    assert.equal(tmpl.status, 200);
    assert.ok((tmpl.headers.get("content-disposition") || "").includes("selm-schedule-template.csv"));
    const csv = await tmpl.text();
    assert.ok(csv.startsWith("id,name,start,finish,cost,percentcomplete"));
    const lines = csv.trim().split("\n");
    assert.equal(lines.length, 6);
    assert.ok(scheduleTemplateCSV(rt.ensureSchedule()).startsWith("id,name,start,finish,cost,percentcomplete"));
    const html = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(html.includes("import-kind"));
    assert.ok(html.includes("import-file"));
    assert.ok(html.includes("btn-import-schedule"));
    assert.ok(html.includes("import-report"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("runScheduleImport"));
    assert.ok(appJs.includes("renderImportReport"));
    const tool = await rt.runTool("selm.schedule.import", { kind: "csv", content: CSV, dryRun: true });
    assert.equal(tool.ok, true);
    assert.equal(tool.report.rows, 3);
    const template = await rt.runTool("selm.schedule.export-template", {});
    assert.equal(template.ok, true);
    assert.ok(template.csv.startsWith("id,name,start,finish,cost,percentcomplete"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(dir, { recursive: true, force: true });
  }
});
