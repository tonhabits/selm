import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { stepFromDesign } from "../src/core/step-3mf.js";
import {
  STEP_IMPORT_DEFAULTS,
  STEP_IMPORT_HONESTY_NOTES,
  parseStepEntities,
  importStep,
  stepImportSummary,
  stepImportToCSV,
  validateStepImport,
} from "../src/core/step-import.js";

async function houseRuntime(name = "STEP Import Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-step-import-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

const esc = (v) => String(v ?? "").replace(/'/g, "''");

function minimalStep({ solids = 1, facesPerSolid = 1, withSdr = true, unit = ".MILLI.", productId = "p1", productName = "Triangle", extraEntities = [] } = {}) {
  const ents = [];
  let n = 0;
  const add = (body) => {
    const id = ++n;
    ents.push(`#${id} = ${body};`);
    return id;
  };
  const prod = add(`PRODUCT('${esc(productId)}','${esc(productName)}','',(#900))`);
  const pdf = add(`PRODUCT_DEFINITION_FORMATION('','',#${prod})`);
  const pd = add(`PRODUCT_DEFINITION('design','',#${pdf},#901)`);
  const pds = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
  const brepIds = [];
  for (let s = 0; s < solids; s++) {
    const faceIds = [];
    for (let f = 0; f < facesPerSolid; f++) {
      const base = s * 100 + f * 10;
      const p1 = add(`CARTESIAN_POINT('',(${base}.0,0.,0.))`);
      const p2 = add(`CARTESIAN_POINT('',(${base + 10}.0,0.,0.))`);
      const p3 = add(`CARTESIAN_POINT('',(${base}.0,10.,0.))`);
      const loop = add(`POLY_LOOP('',(#${p1},#${p2},#${p3},#${p1}))`);
      const bound = add(`FACE_OUTER_BOUND('',#${loop},.T.)`);
      const dir = add(`DIRECTION('',(0.,0.,1.))`);
      const ref = add(`DIRECTION('',(1.,0.,0.))`);
      const axis = add(`AXIS2_PLACEMENT_3D('',#${p1},#${dir},#${ref})`);
      const plane = add(`PLANE('',#${axis})`);
      faceIds.push(add(`ADVANCED_FACE('',(#${bound}),#${plane},.T.)`));
    }
    const shell = add(`CLOSED_SHELL('',(${faceIds.map((id) => `#${id}`).join(",")}))`);
    brepIds.push(add(`FACETED_BREP('',#${shell})`));
  }
  const dir = add(`DIRECTION('',(0.,1.,0.))`);
  const ref = add(`DIRECTION('',(1.,0.,0.))`);
  const axis = add(`AXIS2_PLACEMENT_3D('',#1,#${dir},#${ref})`);
  const rep = add(
    `ADVANCED_BREP_SHAPE_REPRESENTATION('${esc(productName)}',(${[...brepIds.map((id) => `#${id}`), `#${axis}`].join(",")}),#902)`
  );
  if (withSdr) add(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);
  for (const extra of extraEntities) add(extra);
  if (unit !== null) add(`( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(${unit},.METRE.) )`);
  return [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('SELM test'),'2;1');",
    "FILE_NAME('test.step','1970-01-01T00:00:00',('SELM'),('SELM'),'SELM','SELM','');",
    "FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));",
    "ENDSEC;",
    "DATA;",
    ...ents,
    "ENDSEC;",
    "END-ISO-10303-21;",
  ].join("\n") + "\n";
}

test("defaults/honesty + parseStepEntities: comments, multi-line, string escape, nested args/ref, schema/unit, errors", () => {
  assert.equal(Object.isFrozen(STEP_IMPORT_DEFAULTS), true);
  assert.deepEqual(STEP_IMPORT_DEFAULTS, {
    hashLen: 12,
    maxBytes: 2_000_000,
    maxEntities: 20_000,
    maxProducts: 500,
    maxSolids: 500,
    maxFaces: 5_000,
    stamp: "1970-01-01T00:00:00",
  });
  assert.equal(STEP_IMPORT_HONESTY_NOTES.length, 3);
  for (const note of STEP_IMPORT_HONESTY_NOTES) assert.equal(typeof note, "string");
  assert.ok(STEP_IMPORT_HONESTY_NOTES.some((n) => n.includes("FACETED_BREP")));
  assert.ok(STEP_IMPORT_HONESTY_NOTES.some((n) => n.includes(".MILLI.")));
  assert.ok(STEP_IMPORT_HONESTY_NOTES.some((n) => n.includes("step-import")));

  const text = `ISO-10303-21;
HEADER;
FILE_DESCRIPTION(('SELM test'),'2;1');
FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'));
ENDSEC;
DATA;
/* komentar block */
#1 = PRODUCT('p''1','Name ''A''','',(#9));
#2 = PRODUCT_DEFINITION_FORMATION('','',#1);
#3 = PRODUCT_DEFINITION(
  'design','',#2,#10);
#4 = CARTESIAN_POINT('',(0.,0.,0.));
#5 = UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-07),#11,'a','b');
#11 = ( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) );
ENDSEC;
END-ISO-10303-21;
`;
  const parsed = parseStepEntities(text);
  assert.equal(parsed.entityCount, 6);
  assert.equal(parsed.entities instanceof Map, true);
  assert.equal(parsed.schema, "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }");
  assert.equal(parsed.unit, "MILLI");
  assert.equal(parsed.header.length, 2);
  const prod = parsed.entities.get(1);
  assert.equal(prod.type, "PRODUCT");
  assert.equal(prod.args[0], "p'1");
  assert.equal(prod.args[1], "Name 'A'");
  assert.deepEqual(prod.args[3], [{ ref: 9 }]);
  assert.ok(prod.raw.includes("PRODUCT"));
  const pd = parsed.entities.get(3);
  assert.equal(pd.type, "PRODUCT_DEFINITION");
  assert.equal(pd.args.length, 4);
  const unc = parsed.entities.get(5);
  assert.equal(unc.args[0].type, "LENGTH_MEASURE");
  assert.equal(unc.args[0].args[0], 1e-7);

  assert.throws(() => parseStepEntities("not step"), /ISO-10303-21/);
  assert.throws(() => parseStepEntities(minimalStep({ unit: ".INCH." })), /unsupported length unit/);
  assert.throws(() => parseStepEntities(minimalStep({ unit: null })), /length unit missing/);
  assert.throws(() => parseStepEntities(minimalStep().replace("#1 = PRODUCT('p1','Triangle','',(#900));", "#1 = PRODUCT('p1','Triangle','',(#900)")), /invalid entity/);
  assert.throws(() => parseStepEntities(minimalStep().replace("ENDSEC;\nEND-ISO-10303-21;", "#1 = DIRECTION('',(0.,0.,1.));\nENDSEC;\nEND-ISO-10303-21;")), /duplicate entity id #1/);
  assert.throws(() => parseStepEntities(minimalStep(), { maxEntities: 2 }), /too many entities/);
});

test("round-trip demo house: 22 products / 42 solids / 262 faces / 336 vertices / 2461 entities / 102243 B, deterministic hash, bounds", async () => {
  const rt = await houseRuntime();
  try {
    const exp = stepFromDesign(rt.project.design);
    assert.equal(exp.ok, true);
    assert.equal(exp.bytesLength, 102243);
    assert.equal(exp.entities, 2461);
    assert.equal(exp.hash, "0116aa28b03d");
    const imp1 = importStep(exp.text);
    const imp2 = importStep(exp.text);
    assert.equal(imp1.ok, true);
    assert.deepEqual(imp1.issues, []);
    assert.deepEqual(imp1.summary, {
      ok: true,
      products: 22,
      solids: 42,
      faces: 262,
      vertices: 336,
      entities: 2461,
      bytesLength: 102243,
      schema: "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }",
      unit: "MILLI",
      truncated: false,
      hash: "b5757e5ff265",
    });
    assert.match(imp1.summary.hash, /^[0-9a-f]{12}$/);
    assert.equal(imp1.summary.hash, imp2.summary.hash);
    assert.deepEqual(imp1.products, imp2.products);
    const fresh = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import { pathToFileURL } from "node:url"; const { importStep } = await import(pathToFileURL(process.cwd() + "/src/core/step-import.js").href); let text = ""; for await (const chunk of process.stdin) text += chunk; const r = importStep(text); console.log(JSON.stringify(r.summary));',
      ],
      { input: exp.text, encoding: "utf8", cwd: process.cwd() }
    );
    assert.equal(fresh.status, 0, fresh.stderr);
    const freshSummary = JSON.parse(fresh.stdout.trim());
    assert.deepEqual(freshSummary, imp1.summary);
    assert.equal(freshSummary.hash, imp1.summary.hash);
    assert.equal(validateStepImport(imp1).ok, true);
    assert.deepEqual(validateStepImport(imp1).issues, []);
    const sum = stepImportSummary(imp1.products);
    assert.equal(sum.products, 22);
    assert.equal(sum.solids, 42);
    assert.equal(sum.faces, 262);
    assert.equal(sum.vertices, 336);
    assert.equal(sum.hash, imp1.summary.hash);

    const parsed = parseStepEntities(exp.text);
    const productEntities = [...parsed.entities.values()].filter((e) => e.type === "PRODUCT").sort((a, b) => a.id - b.id);
    assert.equal(productEntities.length, 22);
    assert.deepEqual(
      imp1.products.map((p) => [p.id, p.name]),
      productEntities.map((e) => [e.args[0], e.args[1]])
    );
    assert.equal(new Set(imp1.products.map((p) => p.id)).size, 22);
    assert.equal(imp1.products.reduce((n, p) => n + p.solids.length, 0), 42);

    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const p of imp1.products) {
      for (const s of p.solids) {
        assert.ok(s.faces.length > 0);
        for (const f of s.faces) {
          assert.ok(f.length >= 3);
          for (const idx of f) assert.ok(Number.isInteger(idx) && idx >= 0 && idx < s.vertices.length);
        }
        for (const v of s.vertices) {
          for (let i = 0; i < 3; i++) {
            min[i] = Math.min(min[i], v[i]);
            max[i] = Math.max(max[i], v[i]);
          }
        }
      }
    }
    assert.deepEqual(min, [-75, -75, -150]);
    assert.deepEqual(max, [10075, 8075, 2800]);

    const truncProducts = importStep(exp.text, { maxProducts: 5 });
    assert.equal(truncProducts.ok, true);
    assert.equal(truncProducts.summary.products, 5);
    assert.equal(truncProducts.summary.truncated, true);
    assert.ok(truncProducts.summary.solids < 42);
    assert.equal(validateStepImport(truncProducts).ok, true);
    const truncSolids = importStep(exp.text, { maxSolids: 10 });
    assert.equal(truncSolids.ok, true);
    assert.equal(truncSolids.summary.solids, 10);
    assert.equal(truncSolids.summary.truncated, true);
    assert.ok(truncSolids.summary.faces < 262);
    const truncFaces = importStep(exp.text, { maxFaces: 100 });
    assert.equal(truncFaces.ok, true);
    assert.equal(truncFaces.summary.faces, 100);
    assert.equal(truncFaces.summary.truncated, true);
    assert.ok(truncFaces.summary.vertices <= 336);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("special cases: triangle closed loop dedupes vertex, fallback product_<n>, non-geometry ignored, truncated limits, no FACETED_BREP", () => {
  const tri = importStep(minimalStep());
  assert.equal(tri.ok, true);
  assert.deepEqual(tri.issues, []);
  assert.equal(tri.summary.products, 1);
  assert.equal(tri.summary.solids, 1);
  assert.equal(tri.summary.faces, 1);
  assert.equal(tri.summary.vertices, 3);
  assert.equal(tri.summary.truncated, false);
  assert.equal(tri.products[0].id, "p1");
  assert.equal(tri.products[0].name, "Triangle");
  assert.deepEqual(tri.products[0].solids[0].faces, [[0, 1, 2]]);
  assert.deepEqual(tri.products[0].solids[0].vertices, [[0, 0, 0], [10, 0, 0], [0, 10, 0]]);

  const fb = importStep(minimalStep({ withSdr: false }));
  assert.equal(fb.ok, true);
  assert.equal(fb.summary.products, 1);
  assert.equal(fb.summary.solids, 1);
  assert.equal(fb.products[0].id, "product_1");
  assert.equal(fb.products[0].name, "product_1");

  const fbMulti = importStep(minimalStep({ solids: 2, withSdr: false }));
  assert.equal(fbMulti.ok, true);
  assert.equal(fbMulti.summary.products, 2);
  assert.equal(fbMulti.summary.solids, 2);
  assert.equal(fbMulti.summary.faces, 2);
  assert.deepEqual(fbMulti.products.map((p) => p.id), ["product_1", "product_2"]);
  assert.deepEqual(fbMulti.products.map((p) => p.name), ["product_1", "product_2"]);

  const nonGeo = importStep(minimalStep({ extraEntities: ["PLANE('',#901)", "DIRECTION('',(1.,1.,1.))"] }));
  assert.equal(nonGeo.ok, true);
  assert.equal(nonGeo.summary.products, 1);
  assert.equal(nonGeo.summary.faces, 1);
  assert.deepEqual(nonGeo.issues, []);

  const truncFaces = importStep(minimalStep({ facesPerSolid: 2 }), { maxFaces: 1 });
  assert.equal(truncFaces.ok, true);
  assert.equal(truncFaces.summary.faces, 1);
  assert.equal(truncFaces.summary.truncated, true);

  const truncSolids = importStep(minimalStep({ solids: 2 }), { maxSolids: 1 });
  assert.equal(truncSolids.ok, true);
  assert.equal(truncSolids.summary.solids, 1);
  assert.equal(truncSolids.summary.truncated, true);

  const none = importStep(minimalStep({ solids: 0 }));
  assert.equal(none.ok, false);
  assert.deepEqual(none.products, []);
  assert.ok(none.issues.includes("no FACETED_BREP"));
  assert.equal(none.summary.hash, "0".repeat(12));
});

test("CSV + validate: exact header, quoting, row per solid, invalid shape/vertex/face/hash/limits", () => {
  const imp = importStep(minimalStep({ solids: 2, productId: "p,1", productName: 'Name "A", B' }));
  assert.equal(imp.ok, true);
  const csv = stepImportToCSV(imp.products);
  const lines = csv.split("\n");
  assert.equal(lines[0], "product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max");
  assert.equal(lines.length, 3);
  assert.ok(lines[1].startsWith('"p,1","Name ""A"", B",0,3,1,'));
  assert.ok(lines[2].startsWith('"p,1","Name ""A"", B",1,3,1,'));
  assert.ok(lines[1].endsWith("0|0|0,10|10|0"));
  assert.ok(lines[2].endsWith("100|0|0,110|10|0"));
  assert.equal(
    stepImportToCSV([{ id: "empty", name: "Empty", solids: [] }]),
    "product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max\nempty,Empty,,0,0,,"
  );

  const good = validateStepImport(imp);
  assert.deepEqual(good, { ok: true, issues: [] });
  assert.equal(validateStepImport({ products: imp.products, summary: imp.summary }).ok, true);

  const badProducts = validateStepImport({ products: "nope" });
  assert.equal(badProducts.ok, false);
  assert.ok(badProducts.issues.includes("products must be an array"));

  const badVertex = structuredClone(imp);
  badVertex.products[0].solids[0].vertices[0] = [0, Number.NaN, 0];
  assert.ok(validateStepImport(badVertex).issues.some((i) => i.includes("vertex 0 invalid")));

  const badFace = structuredClone(imp);
  badFace.products[0].solids[0].faces[0][0] = 99;
  assert.ok(validateStepImport(badFace).issues.some((i) => i.includes("index out of range")));

  const badHash = { products: imp.products, summary: { ...imp.summary, hash: "0".repeat(12) } };
  assert.ok(validateStepImport(badHash).issues.includes("hash mismatch"));

  const badHashFormat = { products: imp.products, summary: { ...imp.summary, hash: "zzz" } };
  assert.ok(validateStepImport(badHashFormat).issues.some((i) => i.includes("hash must be 12 hex")));

  const overLimit = validateStepImport(imp, { maxSolids: 1 });
  assert.equal(overLimit.ok, false);
  assert.ok(overLimit.issues.some((i) => i.includes("maxSolids")));

  const badTrunc = { products: imp.products, summary: { ...imp.summary, truncated: "no" } };
  assert.ok(validateStepImport(badTrunc).issues.includes("truncated must be a boolean"));
});

test("edge/validation + wiring: non-STEP/BCF/unit/entity errors, tool/API/CSV/runtime, HTTP 200/400, state summary", async () => {
  const notStep = importStep("not step");
  assert.equal(notStep.ok, false);
  assert.deepEqual(notStep.products, []);
  assert.equal(notStep.summary.ok, false);
  assert.equal(notStep.summary.hash, "0".repeat(12));
  assert.equal(notStep.summary.bytesLength, 8);
  assert.ok(notStep.issues.some((i) => i.includes("ISO-10303-21")));

  const bcf = importStep('<?xml version="1.0"?><Version VersionId="2.1"><DetailedVersion>2.1</DetailedVersion></Version>');
  assert.equal(bcf.ok, false);
  assert.ok(bcf.issues.length > 0);

  const inch = importStep(minimalStep({ unit: ".INCH." }));
  assert.equal(inch.ok, false);
  assert.ok(inch.issues.includes("unsupported length unit"));

  const missingUnit = importStep(minimalStep({ unit: null }));
  assert.equal(missingUnit.ok, false);
  assert.ok(missingUnit.issues.includes("length unit missing"));

  const big = importStep(minimalStep(), { maxBytes: 10 });
  assert.equal(big.ok, false);
  assert.ok(big.issues.some((i) => i.includes("too large")));

  const broken = importStep(minimalStep().replace("#1 = PRODUCT('p1','Triangle','',(#900));", "#1 = PRODUCT('p1','Triangle','',(#900)"));
  assert.equal(broken.ok, false);
  assert.ok(broken.issues.some((i) => i.includes("invalid entity")));

  const dup = importStep(minimalStep().replace("ENDSEC;\nEND-ISO-10303-21;", "#1 = DIRECTION('',(0.,0.,1.));\nENDSEC;\nEND-ISO-10303-21;"));
  assert.equal(dup.ok, false);
  assert.ok(dup.issues.some((i) => i.includes("duplicate entity id #1")));

  const tooMany = importStep(minimalStep(), { maxEntities: 2 });
  assert.equal(tooMany.ok, false);
  assert.ok(tooMany.issues.some((i) => i.includes("too many entities")));

  const nonString = importStep(Buffer.from(minimalStep()));
  assert.equal(nonString.ok, false);
  assert.ok(nonString.issues.some((i) => i.includes("must be a string")));

  const twoFaces = minimalStep({ facesPerSolid: 2 });
  const missingPoint = twoFaces
    .split("\n")
    .filter((line) => !line.includes("CARTESIAN_POINT('',(20.0,0.,0.))"))
    .join("\n");
  const partial = importStep(missingPoint);
  assert.equal(partial.ok, true);
  assert.equal(partial.summary.faces, 1);
  assert.ok(partial.issues.some((i) => i.includes("CARTESIAN_POINT") && i.includes("not found")));

  const invalidValidation = validateStepImport(notStep);
  assert.equal(invalidValidation.ok, false);
  assert.ok(invalidValidation.issues.some((i) => i.includes("ISO-10303-21")));

  const rt = new SelmRuntime({ name: "STEP Import Wiring", dataDir: await mkdtemp(join(tmpdir(), "selm-step-import-wiring-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const text = minimalStep();
    const base64 = Buffer.from(text, "utf8").toString("base64");
    const emptySummary = stepImportSummary([]);
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const initial = await fetch(`${base}/api/step/imports`).then((r) => r.json());
      assert.equal(initial.ok, true);
      assert.equal(initial.summary.ok, true);
      assert.equal(initial.summary.products, 0);
      assert.equal(initial.summary.hash, emptySummary.hash);
      assert.deepEqual(initial.products, []);
      assert.equal(initial.validation.ok, true);
      const emptyCsv = await fetch(`${base}/api/export/step-import.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.ok((emptyCsv.headers.get("content-type") || "").startsWith("text/csv"));
      assert.match(emptyCsv.headers.get("content-disposition") || "", /attachment; filename="selm-step-import\.csv"/);
      assert.equal(await emptyCsv.text(), "product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max");

      const badPost = await fetch(`${base}/api/step/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: "not step" }),
      });
      assert.equal(badPost.status, 400);
      const badData = await badPost.json();
      assert.equal(badData.ok, false);
      assert.ok(Array.isArray(badData.issues) && badData.issues.length >= 1);
      assert.equal(badData.summary.ok, false);
      assert.equal(rt.project.artifacts["step-import"], undefined);
      const badJson = await fetch(`${base}/api/step/import`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
      assert.equal(badJson.status, 400);
      const missing = await fetch(`${base}/api/step/import`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
      assert.equal(missing.status, 400);

      const post = await fetch(`${base}/api/step/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      assert.equal(post.status, 200);
      const posted = await post.json();
      assert.equal(posted.ok, true);
      assert.equal(posted.summary.products, 1);
      assert.equal(posted.summary.solids, 1);
      assert.equal(posted.summary.faces, 1);
      assert.equal(posted.summary.vertices, 3);
      assert.equal(posted.summary.hash, importStep(text).summary.hash);
      assert.equal(posted.products.length, 1);
      assert.equal(posted.validation.ok, true);
      assert.equal(rt.project.artifacts["step-import"].length, 1);
      assert.equal(rt.stepImports().length, 1);
      assert.equal(rt.reviewAuditEvents().length, 0);
      assert.equal(rt.project.artifacts["review-audit"], undefined);

      const listed = await fetch(`${base}/api/step/imports`).then((r) => r.json());
      assert.equal(listed.ok, true);
      assert.equal(listed.summary.products, 1);
      assert.equal(listed.products.length, 1);
      assert.equal(listed.validation.ok, true);
      const csvRes = await fetch(`${base}/api/export/step-import.csv`);
      const csvText = await csvRes.text();
      assert.equal(csvText, stepImportToCSV(listed.products));
      assert.equal(csvText.split("\n").length, 2);
      assert.equal(csvText.split("\n")[0], "product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max");

      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.artifacts["step-import"], undefined);
      assert.equal(state.stepImports.ok, true);
      assert.equal(state.stepImports.products, 1);
      assert.equal(state.stepImports.solids, 1);
      assert.equal(state.stepImports.faces, 1);
      assert.equal(state.stepImports.vertices, 3);
      assert.equal(state.stepImports.hash, posted.summary.hash);
      assert.equal(Array.isArray(state.stepImports.products), false);
      assert.ok(!JSON.stringify(state.stepImports).includes("[["));
      assert.ok(!JSON.stringify(state.artifacts).includes("step-import"));

      const toolSummary = await rt.runTool("selm.step.import", { text });
      assert.equal(toolSummary.ok, true);
      assert.equal(toolSummary.format, "summary");
      assert.equal(toolSummary.products.length, 1);
      assert.equal(toolSummary.summary.products, 1);
      assert.equal(toolSummary.validation.ok, true);
      assert.deepEqual(toolSummary.defaults, STEP_IMPORT_DEFAULTS);
      assert.equal(toolSummary.honestyNotes.length, 3);
      const toolCsv = await rt.runTool("selm.step.import", { bytesBase64: base64, format: "csv" });
      assert.equal(toolCsv.ok, true);
      assert.equal(toolCsv.format, "csv");
      assert.equal(toolCsv.csv.split("\n").length, 2);
      assert.equal(toolCsv.summary.products, 1);
      const badTool = await rt.runTool("selm.step.import", { text, format: "xml" });
      assert.equal(badTool.ok, false);
      const badBytesTool = await rt.runTool("selm.step.import", { bytesBase64: Buffer.from("not step").toString("base64") });
      assert.equal(badBytesTool.ok, false);
      assert.ok(badBytesTool.issues.length >= 1);
      assert.equal(rt.stepImports().length, 1);
      const noInputTool = await rt.runTool("selm.step.import", {});
      assert.equal(noInputTool.ok, false);
      const limitedTool = await rt.runTool("selm.step.import", { text: minimalStep({ facesPerSolid: 2 }), maxFaces: 1 });
      assert.equal(limitedTool.ok, true);
      assert.equal(limitedTool.summary.faces, 1);
      assert.equal(limitedTool.summary.truncated, true);
      assert.equal(limitedTool.validation.ok, true);
      const entityLimitTool = await rt.runTool("selm.step.import", { text, maxEntities: 2 });
      assert.equal(entityLimitTool.ok, false);
      assert.ok(entityLimitTool.issues.some((i) => i.includes("too many entities")));
      const unitBadPost = await fetch(`${base}/api/step/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: minimalStep({ unit: ".INCH." }) }),
      });
      assert.equal(unitBadPost.status, 400);
      const unitBadData = await unitBadPost.json();
      assert.equal(unitBadData.ok, false);
      assert.ok(unitBadData.issues.includes("unsupported length unit"));
      const listTool = await rt.runTool("selm.step.imports");
      assert.equal(listTool.ok, true);
      assert.equal(listTool.format, "summary");
      assert.equal(listTool.summary.products, 1);
      assert.equal(listTool.products.length, 1);
      assert.equal(listTool.validation.ok, true);
      assert.deepEqual(listTool.defaults, STEP_IMPORT_DEFAULTS);
      assert.equal(listTool.honestyNotes.length, 3);
      const listCsvTool = await rt.runTool("selm.step.imports", { format: "csv" });
      assert.equal(listCsvTool.ok, true);
      assert.equal(listCsvTool.format, "csv");
      assert.equal(listCsvTool.csv.split("\n").length, 2);
      const listBadTool = await rt.runTool("selm.step.imports", { format: "xml" });
      assert.equal(listBadTool.ok, false);
      const clearTool = await rt.runTool("selm.step.imports.clear");
      assert.equal(clearTool.ok, true);
      assert.equal(clearTool.cleared, 1);
      assert.deepEqual(clearTool.products, []);
      assert.equal(clearTool.summary.products, 0);
      assert.deepEqual(rt.project.artifacts["step-import"], []);

      const postAgain = await fetch(`${base}/api/step/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ bytesBase64: base64 }),
      }).then((r) => r.json());
      assert.equal(postAgain.ok, true);
      const del = await fetch(`${base}/api/step/imports`, { method: "DELETE" });
      assert.equal(del.status, 200);
      const delData = await del.json();
      assert.equal(delData.ok, true);
      assert.equal(delData.cleared, 1);
      assert.equal(delData.summary.products, 0);
      assert.equal(delData.summary.hash, emptySummary.hash);
      assert.equal(rt.stepImports().length, 0);
      const delEmpty = await fetch(`${base}/api/step/imports`, { method: "DELETE" }).then((r) => r.json());
      assert.equal(delEmpty.cleared, 0);

      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-stepimport"', 'id="stepimport-file"', 'id="btn-step-import"', 'id="btn-step-import-clear"',
        'id="stepimport-summary"', 'id="stepimport-list"', 'id="link-stepimport-csv"', 'id="stepimport-honesty"', 'id="stepimport-meta"',
        'accept=".step,.stp,text/plain"', "/api/export/step-import.csv", "selm-step-import.csv",
        "Hanya subset STEP faceted B-rep", "FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE/POLY_LOOP/CARTESIAN_POINT",
        "tanpa NURBS/B-rep analitik, IGES, atau assembly transform", "Unit panjang wajib milimeter (.MILLI.)",
        "artifact lokal (step-import)", "tidak menulis balik STEP",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const step3mfPos = pageHtml.indexOf('id="m5-step3mf"');
      const stepImportPos = pageHtml.indexOf('id="m5-stepimport"');
      const pdfPos = pageHtml.indexOf('id="m5-pdfjs"');
      assert.ok(step3mfPos >= 0 && stepImportPos > step3mfPos && pdfPos > stepImportPos, "kartu Impor STEP setelah STEP + 3MF sebelum PDF JS");
      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of ["loadStepImportCard", "importStepFile", "clearStepImports", "/api/step/import", "/api/step/imports", "btn-step-import", "stepimport-file"]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      const coreRes = await fetch(`${base}/core/step-import.js`);
      assert.equal(coreRes.status, 200);
      assert.ok((await coreRes.text()).includes("export function importStep"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
