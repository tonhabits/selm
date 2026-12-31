import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  DIFF_DEFAULTS, diffFields, elementDigest, diffDesigns, designDiffSummary,
  diffDesignsCSV, validateDesignDiff, hasDesignDiff,
} from "../src/core/diff-designs.js";

async function houseRuntime(name = "Diff Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-diff-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  return rt;
}

test("DIFF_DEFAULTS, diffFields frozen, elementDigest and self-diff demo house", async () => {
  assert.deepEqual({ ...DIFF_DEFAULTS, fields: [...DIFF_DEFAULTS.fields] }, {
    fields: ["type", "name", "layer", "material", "phase", "params", "solids"],
    hashLen: 12,
    baselineKey: "design-baseline",
  });
  assert.equal(Object.isFrozen(diffFields()), true);
  assert.deepEqual([...diffFields()], DIFF_DEFAULTS.fields);

  const rt = await houseRuntime();
  try {
    const a = rt.project.design;
    assert.equal(a.elements.length, 27);
    assert.equal(elementDigest(a.elements.find((e) => e.id === "wall_0001")), "d34c1d64e4c0");

    const diff = diffDesigns(a, a);
    assert.deepEqual(diff, {
      ok: true, added: [], removed: [], changed: [], unchanged: 27, totalA: 27, totalB: 27,
    });
    const summary = designDiffSummary(a, a);
    assert.deepEqual(summary, {
      ok: true, added: 0, removed: 0, changed: 0, unchanged: 27, totalA: 27, totalB: 27,
      hash: "e3b0c44298fc",
    });
    assert.equal(hasDesignDiff(summary), false);
    const valid = validateDesignDiff(diff);
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.issues, []);
    assert.equal(valid.added, 0);
    assert.equal(valid.removed, 0);
    assert.equal(valid.changed, 0);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("mutation 1 change + 1 remove + 1 add yields 1/1/1, unchanged 25 and hash 760f4dc7849d", async () => {
  const rt = await houseRuntime("Diff Mutation");
  try {
    const a = rt.project.design;
    const b = JSON.parse(JSON.stringify(a));
    b.elements = b.elements.filter((e) => e.id !== "wall_0017");
    const wall = b.elements.find((e) => e.id === "wall_0001");
    wall.params.height = 3000;
    const addedWall = JSON.parse(JSON.stringify(wall));
    addedWall.id = "wall_0099";
    b.elements.push(addedWall);

    const diff = diffDesigns(a, b);
    assert.deepEqual(diff.added, ["wall_0099"]);
    assert.deepEqual(diff.removed, ["wall_0017"]);
    assert.equal(diff.changed.length, 1);
    assert.equal(diff.changed[0].id, "wall_0001");
    assert.deepEqual(diff.changed[0].fields, ["params"]);
    assert.equal(diff.changed[0].before, "d34c1d64e4c0");
    assert.notEqual(diff.changed[0].after, diff.changed[0].before);
    assert.match(diff.changed[0].after, /^[0-9a-f]{12}$/);
    assert.equal(elementDigest(wall), diff.changed[0].after);
    assert.equal(diff.unchanged, 25);
    assert.equal(diff.totalA, 27);
    assert.equal(diff.totalB, 27);

    const summary = designDiffSummary(a, b);
    assert.deepEqual(summary, {
      ok: true, added: 1, removed: 1, changed: 1, unchanged: 25, totalA: 27, totalB: 27,
      hash: "760f4dc7849d",
    });
    assert.equal(hasDesignDiff(summary), true);
    assert.equal(validateDesignDiff(diff).ok, true);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("determinism: reversed elements identical and parametric.update w=11000 gives 11/0/25/2 hash eed7905572e6", async () => {
  const rt = await houseRuntime("Diff Determinism");
  try {
    const a = rt.project.design;
    const reversed = { ...a, elements: [...a.elements].reverse() };
    const b = JSON.parse(JSON.stringify(a));
    b.elements = b.elements.filter((e) => e.id !== "wall_0017");
    b.elements.find((e) => e.id === "wall_0001").params.height = 3000;
    const copy = JSON.parse(JSON.stringify(b.elements.find((e) => e.id === "wall_0001")));
    copy.id = "wall_0099";
    b.elements.push(copy);
    const d1 = diffDesigns(a, b);
    const d2 = diffDesigns(reversed, b);
    assert.deepEqual(d2, d1);
    assert.deepEqual(designDiffSummary(reversed, b), designDiffSummary(a, b));
    assert.equal(diffDesignsCSV(d2), diffDesignsCSV(d1));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }

  const rt2 = await houseRuntime("Diff Parametric");
  try {
    const before = JSON.parse(JSON.stringify(rt2.project.design));
    await rt2.runTool("selm.parametric.update", { w: 11000 });
    const after = rt2.project.design;
    assert.equal(after.elements.length, 38);
    const summary = designDiffSummary(before, after);
    assert.deepEqual(summary, {
      ok: true, added: 11, removed: 0, changed: 25, unchanged: 2, totalA: 27, totalB: 38,
      hash: "eed7905572e6",
    });
  } finally {
    await rm(rt2.dataDir, { recursive: true, force: true });
  }
});

test("diffDesignsCSV emits exact 4-line 75 B mutation CSV with quoted fields", async () => {
  const rt = await houseRuntime("Diff CSV");
  try {
    const a = rt.project.design;
    const b = JSON.parse(JSON.stringify(a));
    b.elements = b.elements.filter((e) => e.id !== "wall_0017");
    const wall = b.elements.find((e) => e.id === "wall_0001");
    wall.params.height = 3000;
    const addedWall = JSON.parse(JSON.stringify(wall));
    addedWall.id = "wall_0099";
    b.elements.push(addedWall);
    const csv = diffDesignsCSV(diffDesigns(a, b));
    const lines = csv.split("\n");
    assert.equal(lines.length, 4);
    assert.equal(csv.length, 75);
    assert.equal(lines[0], "change,id,fields");
    assert.equal(lines[1], "add,wall_0099,");
    assert.equal(lines[2], "remove,wall_0017,");
    assert.equal(lines[3], 'change,wall_0001,"params"');
    assert.ok(!csv.includes("\r"));
    assert.equal(diffDesignsCSV(diffDesigns(a, a)), "change,id,fields");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("validateDesignDiff, tools, API without/with baseline, UI markers and empty design", async () => {
  const rt = await houseRuntime("Diff Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const a = rt.project.design;
    const diff = diffDesigns(a, a);
    assert.equal(validateDesignDiff(diff).ok, true);
    assert.equal(validateDesignDiff({ ...diff, added: ["wall_0001"], removed: ["wall_0001"] }).ok, false);
    assert.equal(validateDesignDiff({ ...diff, changed: [{ id: "wall_0001", fields: [] }] }).ok, false);
    assert.equal(validateDesignDiff({ ...diff, totalA: 99 }).ok, false);

    const noBaseline = await rt.runTool("selm.diff.designs");
    assert.deepEqual(noBaseline, { ok: false, error: "no baseline" });

    const setBase = await rt.runTool("selm.diff.baseline");
    assert.equal(setBase.ok, true);
    assert.equal(setBase.elements, 27);
    assert.equal(setBase.cleared, false);
    const tool = await rt.runTool("selm.diff.designs");
    assert.equal(tool.ok, true);
    assert.equal(tool.added, 0);
    assert.equal(tool.unchanged, 27);
    assert.equal(tool.hash, "e3b0c44298fc");
    assert.equal(tool.summary.hash, "e3b0c44298fc");
    assert.equal(tool.diff.unchanged, 27);
    const csvTool = await rt.runTool("selm.diff.designs", { csv: true });
    assert.equal(csvTool.ok, true);
    assert.equal(csvTool.format, "csv");
    assert.equal(csvTool.csv, "change,id,fields");
    const cleared = await rt.runTool("selm.diff.baseline", { clear: true });
    assert.equal(cleared.ok, true);
    assert.equal(cleared.cleared, true);
    assert.equal(cleared.elements, 0);
    assert.deepEqual(await rt.runTool("selm.diff.designs"), { ok: false, error: "no baseline" });

    const res = await fetch(`${base}/api/diff-designs`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, hasBaseline: false });
    const noBaseCsv = await fetch(`${base}/api/export/design-diff.csv`);
    assert.equal(noBaseCsv.status, 200);
    assert.equal(noBaseCsv.headers.get("content-type")?.startsWith("text/csv"), true);
    assert.match(noBaseCsv.headers.get("content-disposition") || "", /attachment; filename="selm-design-diff\.csv"/);
    assert.equal(await noBaseCsv.text(), "change,id,fields");

    const post = await fetch(`${base}/api/diff-baseline`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    assert.equal(post.status, 200);
    assert.deepEqual(await post.json(), { ok: true, elements: 27 });
    const selfRes = await fetch(`${base}/api/diff-designs`).then((r) => r.json());
    assert.equal(selfRes.ok, true);
    assert.equal(selfRes.hasBaseline, true);
    assert.equal(selfRes.summary.hash, "e3b0c44298fc");
    assert.equal(selfRes.diff.unchanged, 27);

    rt.project.design.elements.find((e) => e.id === "wall_0001").params.height = 3000;
    const changedRes = await fetch(`${base}/api/diff-designs`).then((r) => r.json());
    assert.equal(changedRes.ok, true);
    assert.equal(changedRes.hasBaseline, true);
    assert.equal(changedRes.summary.changed, 1);
    assert.equal(changedRes.summary.added, 0);
    assert.equal(changedRes.summary.removed, 0);
    assert.equal(changedRes.diff.changed[0].id, "wall_0001");
    const csvRes = await fetch(`${base}/api/export/design-diff.csv`);
    assert.equal(csvRes.status, 200);
    assert.equal(csvRes.headers.get("content-type")?.startsWith("text/csv"), true);
    assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-design-diff\.csv"/);
    assert.ok((await csvRes.text()).includes('change,wall_0001,"params"'));

    const state = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.equal(state.diff, undefined);
    assert.equal(state.designDiff, undefined);
    assert.equal(state.diffSummary, undefined);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of [
      'id="m5-diff"', 'id="diff-summary"', 'id="diff-table"', 'id="btn-diff-baseline"',
      'id="btn-diff-run"', "/api/export/design-diff.csv", "selm-design-diff.csv",
      "Diff data elemen per id — bukan riwayat versi/merge.",
    ]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["loadDiffCard", "/api/diff-designs", "/api/diff-baseline", "bukan riwayat versi/merge"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/diff-designs.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function diffDesigns"));

    assert.equal(designDiffSummary({ elements: [] }, a).added, 27);
    assert.equal(designDiffSummary({ elements: [] }, a).hash, "87b24fc93ff2");

    const emptyDir = await mkdtemp(join(tmpdir(), "selm-diff-empty-"));
    const empty = new SelmRuntime({ name: "Diff Empty", dataDir: emptyDir, sketchupUrl: "http://127.0.0.1:1" });
    empty.reset("Diff Empty");
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const emptyBase = `http://127.0.0.1:${s2.port}`;
      const before = await fetch(`${emptyBase}/api/diff-designs`).then((r) => r.json());
      assert.deepEqual(before, { ok: true, hasBaseline: false });
      const p = await fetch(`${emptyBase}/api/diff-baseline`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.deepEqual(await p.json(), { ok: true, elements: 0 });
      const after = await fetch(`${emptyBase}/api/diff-designs`).then((r) => r.json());
      assert.equal(after.hasBaseline, true);
      assert.equal(after.summary.hash, "e3b0c44298fc");
      assert.equal(after.summary.totalA, 0);
      assert.equal(after.summary.totalB, 0);
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(emptyDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
