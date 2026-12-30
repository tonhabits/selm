import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  PDF_DEFAULTS, PAGE_KEYS, PDF_HONESTY_NOTES,
  pdfPagesFor, designToPDF, pdfSummary, validatePdf,
} from "../src/core/pdf-js.js";
import { MODEL_FORMATS, MODEL_CONTENT_TYPES, MODEL_HONESTY_NOTES } from "../src/core/model-export.js";

async function houseRuntime(name = "PDF JS Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-pdf-js-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("designToPDF exports demo house drawing index + floor plan on A3 with title block tokens", async () => {
  assert.deepEqual(PDF_DEFAULTS, {
    VERSION: "%PDF-1.4",
    MIME: "application/pdf",
    FILENAME: "selm-design.pdf",
    SHEET: "A3",
    PAGES: ["index", "plan"],
  });
  assert.deepEqual(PAGE_KEYS, ["index", "plan", "elev-front", "elev-right", "elev-back", "elev-left", "section-a", "section-b"]);
  assert.ok(PDF_HONESTY_NOTES.length >= 3);
  assert.ok(PDF_HONESTY_NOTES.some((n) => n.toLowerCase().includes("skematik") && n.includes("pdf.rs")));
  assert.ok(PDF_HONESTY_NOTES.some((n) => n.includes("bbox mesh")));
  const rt = await houseRuntime();
  try {
    const pages = pdfPagesFor(rt.project.design);
    assert.equal(pages.ok, true);
    assert.equal(pages.sheet, "A3");
    assert.deepEqual(pages.pages.map((p) => `${p.code}:${p.key}`), ["A-001:index", "A-101:plan"]);

    const pdf = designToPDF(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    assert.equal(pdf.ok, true);
    const text = pdf.bytes.toString("latin1");
    assert.ok(text.startsWith("%PDF-1.4"));
    assert.ok(text.trimEnd().endsWith("%%EOF"));
    assert.equal(pdf.pages, 2);
    assert.match(text, /\/Count 2\b/);
    assert.match(text, /\/MediaBox \[0 0 1190\.55 841\.89\]/);
    assert.match(text, /\/Producer \(SELM JS PDF\)/);
    assert.ok(!text.includes("CreationDate"));
    assert.ok(!text.includes("ModDate"));
    for (const token of [
      "DRAWING INDEX", "LEGEND", "A-WALL 17", "A-FLOOR 5", "A-ANNO 5",
      "SHEET: DRAWING INDEX", "SHEET: FLOOR PLAN", "rev v1", "page 1/2", "page 2/2",
      "units mm", "north up", "elems 27 / layers 3 / solids 42 / area 80.0 m2",
      "FLOOR PLAN", "A-101",
    ]) {
      assert.ok(text.includes(token), `PDF missing token: ${token}`);
    }
    assert.match(text, /hash [0-9a-f]{12}/);
    assert.match(pdf.hash, /^[0-9a-f]{12}$/);
    assert.equal(pdf.bytesLength, pdf.bytes.length);
    assert.equal(pdf.sheet, "A3");
    assert.deepEqual(pdf.pageKeys, ["index", "plan"]);

    const sum = pdfSummary(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    assert.equal(sum.ok, true);
    assert.equal(sum.pages, 2);
    assert.equal(sum.bytesLength, pdf.bytesLength);
    assert.equal(sum.hash, pdf.hash);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("PDF pages option, sheet sizes A4/A2 and validation errors", async () => {
  const rt = await houseRuntime("PDF JS Options");
  try {
    const one = designToPDF(rt.project.design, { pages: ["plan"] });
    assert.equal(one.ok, true);
    assert.equal(one.pages, 1);
    assert.equal((one.bytes.toString("latin1").match(/\/Type \/Page\b/g) || []).length, 1);

    const elevSec = designToPDF(rt.project.design, { pages: ["elev-front", "section-a"] });
    assert.equal(elevSec.ok, true);
    assert.equal(elevSec.pages, 2);
    assert.deepEqual(elevSec.pageKeys, ["elev-front", "section-a"]);
    const esText = elevSec.bytes.toString("latin1");
    assert.ok(esText.includes("A-201 ELEVATION FRONT"));
    assert.ok(esText.includes("A-301 SECTION A-A"));
    assert.ok(esText.includes("SHEET: ELEVATION FRONT"));
    assert.ok(esText.includes("SHEET: SECTION A-A"));

    const a4 = designToPDF(rt.project.design, { sheet: "A4" });
    assert.equal(a4.ok, true);
    assert.match(a4.bytes.toString("latin1"), /\/MediaBox \[0 0 841\.89 595\.28\]/);
    const a2 = designToPDF(rt.project.design, { sheet: "A2" });
    assert.equal(a2.ok, true);
    assert.match(a2.bytes.toString("latin1"), /\/MediaBox \[0 0 1683\.78 1190\.55\]/);

    assert.deepEqual(designToPDF({ elements: [] }), { ok: false, error: "No elements in design" });
    assert.deepEqual(designToPDF(null), { ok: false, error: "No elements in design" });
    assert.deepEqual(designToPDF(rt.project.design, { pages: [] }), { ok: false, error: "Unknown page key: " });
    assert.deepEqual(designToPDF(rt.project.design, { pages: ["nope"] }), { ok: false, error: "Unknown page key: nope" });
    assert.deepEqual(designToPDF(rt.project.design, { sheet: "A1" }), { ok: false, error: "Unknown sheet: A1" });
    assert.deepEqual(pdfPagesFor({ elements: [] }), { ok: false, error: "No elements in design" });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("PDF bytes/hash are deterministic across calls and fresh processes (no timestamp or runtime name)", async () => {
  const rt = await houseRuntime("PDF JS Determinism");
  try {
    const p1 = designToPDF(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    const p2 = designToPDF(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    assert.equal(p1.hash, p2.hash);
    assert.equal(p1.bytesLength, p2.bytesLength);
    assert.deepEqual(Buffer.from(p1.bytes), Buffer.from(p2.bytes));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
  const script = `
    import { mkdtemp, rm } from "node:fs/promises";
    import { tmpdir } from "node:os";
    import { join } from "node:path";
    import { SelmRuntime } from "./src/agent/runtime.js";
    import { designToPDF } from "./src/core/pdf-js.js";
    const name = process.argv[1];
    const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-pdf-proc-")), sketchupUrl: "http://127.0.0.1:1" });
    await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
    const pdf = designToPDF(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    console.log(JSON.stringify({ hash: pdf.hash, bytesLength: pdf.bytesLength, b64: Buffer.from(pdf.bytes).toString("base64") }));
    await rm(rt.dataDir, { recursive: true, force: true });
  `;
  const run = (name) => {
    const res = spawnSync(process.execPath, ["--input-type=module", "-e", script, name], { cwd: process.cwd(), encoding: "utf8" });
    assert.equal(res.status, 0, res.stderr);
    return JSON.parse(res.stdout.trim());
  };
  const alpha = run("Alpha runtime");
  const beta = run("Beta runtime");
  assert.equal(alpha.hash, beta.hash);
  assert.equal(alpha.bytesLength, beta.bytesLength);
  assert.equal(alpha.b64, beta.b64);
});

test("validatePdf reports structure, pages and determinism checks", async () => {
  const rt = await houseRuntime("PDF JS Validate");
  try {
    const v = validatePdf(rt.project.design, { sheet: "A3", pages: ["index", "plan"] });
    assert.equal(v.ok, true);
    assert.deepEqual(v.checks.map((c) => c.name), ["structure", "pages", "determinism"]);
    assert.ok(v.checks.every((c) => c.ok));
    assert.equal(v.checks[0].detail.includes("/Size 10 = 9 obj + 1"), true);
    assert.equal(v.checks[1].detail.includes("2/2 /Type /Page"), true);
    assert.deepEqual(validatePdf({ elements: [] }), {
      ok: false,
      error: "No elements in design",
      checks: [{ name: "export", ok: false, detail: "No elements in design" }],
    });
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("PDF API routes, tools, model formats and UI markup: export 200 attachment, summary ok, empty 400", async () => {
  assert.ok(MODEL_FORMATS.includes("pdf"));
  assert.equal(MODEL_CONTENT_TYPES.pdf, "application/pdf");
  assert.ok(MODEL_HONESTY_NOTES.some((n) => n.includes("PDF JS") && n.includes("skematik")));
  assert.ok(!MODEL_HONESTY_NOTES.some((n) => n.includes("PDF tetap di engine Rust")));

  const rt = await houseRuntime("PDF JS Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const pdfRes = await fetch(`${base}/api/export/pdf`);
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get("content-type"), "application/pdf");
    assert.match(pdfRes.headers.get("content-disposition") || "", /attachment; filename="selm-design\.pdf"/);
    const arr = new Uint8Array(await pdfRes.arrayBuffer());
    const text = Buffer.from(arr).toString("latin1");
    assert.ok(text.startsWith("%PDF-1.4"));
    assert.ok(text.includes("DRAWING INDEX") && text.includes("FLOOR PLAN"));
    assert.equal((text.match(/\/Type \/Page\b/g) || []).length, 2);

    const a4Res = await fetch(`${base}/api/export/pdf?sheet=A4&pages=index,plan`);
    assert.equal(a4Res.status, 200);
    assert.match(Buffer.from(await a4Res.arrayBuffer()).toString("latin1"), /\/MediaBox \[0 0 841\.89 595\.28\]/);

    const sumRes = await fetch(`${base}/api/pdf-js/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.ok, true);
    assert.equal(sum.pages, 2);
    assert.match(sum.hash, /^[0-9a-f]{12}$/);
    assert.equal(sum.bytesLength, arr.length);

    const modelPdf = await fetch(`${base}/api/export/model?format=pdf`);
    assert.equal(modelPdf.status, 200);
    assert.equal(modelPdf.headers.get("content-type"), "application/pdf");
    assert.ok(Buffer.from(await modelPdf.arrayBuffer()).toString("latin1").startsWith("%PDF-1.4"));

    const tool = await rt.runTool("selm.pdf.export", { format: "pdf" });
    assert.equal(tool.ok, true);
    assert.equal(tool.pages, 2);
    assert.equal(Buffer.from(tool.bytes, "base64").subarray(0, 8).toString("latin1"), "%PDF-1.4");
    const toolSum = await rt.runTool("selm.pdf.export", { format: "summary" });
    assert.equal(toolSum.ok, true);
    assert.equal(toolSum.pages, 2);
    const modelTool = await rt.runTool("selm.export.model", { format: "pdf", sheet: "A4" });
    assert.equal(modelTool.ok, true);
    assert.equal(modelTool.sheet, "A4");
    assert.equal(Buffer.from(modelTool.bytes, "base64").subarray(0, 8).toString("latin1"), "%PDF-1.4");

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of ["m5-pdfjs", "pdf-summary", "pdf-meta", "link-pdf-export", "btn-pdf-build", "/api/export/pdf"]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadPdfJsCard"));

    const empty = new SelmRuntime({ name: "Empty PDF JS", dataDir: await mkdtemp(join(tmpdir(), "selm-pdf-js-")), sketchupUrl: "http://127.0.0.1:1" });
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      for (const path of ["/api/export/pdf", "/api/pdf-js/summary"]) {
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
