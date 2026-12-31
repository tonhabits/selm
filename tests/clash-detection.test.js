import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  CLASH_DEFAULTS, elementBox, findClashes, clashSummary, clashToCSV,
  validateClash, clashBoxes,
} from "../src/core/clash.js";
import { box } from "../src/core/solids.js";

async function clashRuntime(name = "Clash Detection Demo") {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-clash-"));
  const rt = new SelmRuntime({ name, dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  return rt;
}

test("demo house produces 31 deterministic wall/wall AABB clashes with reference totals", async () => {
  const rt = await clashRuntime();
  try {
    const design = rt.project.design;
    const clashes = findClashes(design);
    const summary = clashSummary(design);
    assert.equal(design.elements.length, 27);
    assert.equal(clashBoxes(design).length, 22);
    assert.equal(clashes.length, 31);
    assert.ok(clashes.every((c) => c.kind === "wall/wall"));
    assert.equal(summary.ok, true);
    assert.equal(summary.elements, 22);
    assert.equal(summary.pairsChecked, 231);
    assert.equal(summary.clashes, 31);
    assert.equal(summary.totalVolumeMm3, 3832500000);
    assert.equal(summary.totalVolumeM3, 3.8325);
    assert.deepEqual(summary.byKind, { "wall/wall": 31 });
    assert.equal(summary.truncated, false);
    assert.match(summary.hash, /^[0-9a-f]{12}$/);

    const largest = [...clashes].sort((a, b) => b.volumeMm3 - a.volumeMm3)[0];
    assert.equal(largest.a, "wall_0002");
    assert.equal(largest.b, "wall_0011");
    assert.deepEqual(largest.overlap, [150, 3280, 2800]);
    assert.equal(largest.volumeMm3, 1377600000);
    assert.deepEqual(clashes.slice(0, 5).map((c) => `${c.a}|${c.b}`), [
      "wall_0001|wall_0002",
      "wall_0001|wall_0004",
      "wall_0001|wall_0011",
      "wall_0002|wall_0003",
      "wall_0002|wall_0008",
    ]);
    assert.equal(clashes[0].id, "clash_0001");
    assert.deepEqual(clashes[0].overlap, [75, 75, 2800]);
    assert.equal(clashes[0].volumeMm3, 15750000);
    assert.equal(clashes.filter((c) => c.volumeMm3 === 15750000).length, 24);
    assert.equal(clashes.filter((c) => c.volumeMm3 === 31500000).length, 3);
    assert.equal(clashes.filter((c) => c.volumeMm3 > 100000000).length, 4);
    assert.equal(CLASH_DEFAULTS.tolMm, 1);
    assert.equal(CLASH_DEFAULTS.minOverlapMm3, 1000);
    assert.equal(CLASH_DEFAULTS.layer, "C-CLASH");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("labels are skipped, empty designs are safe, and maxPairs truncates without error", async () => {
  const rt = await clashRuntime();
  try {
    const design = rt.project.design;
    const label = design.elements.find((e) => e.type === "label");
    assert.ok(label);
    assert.equal(elementBox(label), null);
    const clashes = findClashes(design);
    assert.ok(clashes.every((c) => !String(c.a).startsWith("label_") && !String(c.b).startsWith("label_")));
    assert.deepEqual(findClashes({ elements: [] }), []);
    assert.deepEqual(clashSummary({ elements: [] }), {
      ok: true, elements: 0, pairsChecked: 0, clashes: 0,
      totalVolumeMm3: 0, totalVolumeM3: 0, byKind: {}, truncated: false,
      hash: "e3b0c44298fc",
    });
    const synthetic = {
      elements: ["c_0001", "c_0002", "c_0003"].map((id) => ({
        id, type: "wall", layer: "A-WALL",
        solids: [box({ x: 0, y: 0, z: 0, w: 2000, d: 2000, h: 2000 })],
      })),
    };
    const truncated = clashSummary(synthetic, { maxPairs: 1 });
    assert.equal(truncated.truncated, true);
    assert.equal(truncated.pairsChecked, 1);
    assert.equal(truncated.clashes, 1);
    assert.equal(truncated.elements, 3);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("clash order, summary hash and CSV are identical across calls and reversed elements", async () => {
  const rt = await clashRuntime();
  try {
    const design = rt.project.design;
    const first = findClashes(design);
    const second = findClashes(design);
    assert.equal(JSON.stringify(first), JSON.stringify(second));
    const reversed = { ...design, elements: [...design.elements].reverse() };
    const reversedClashes = findClashes(reversed);
    assert.equal(JSON.stringify(reversedClashes), JSON.stringify(first));
    const s1 = clashSummary(design);
    const s2 = clashSummary(design);
    const s3 = clashSummary(reversed);
    assert.deepEqual(s1, s2);
    assert.deepEqual(s1, s3);
    assert.equal(clashToCSV(first), clashToCSV(reversedClashes));
    assert.equal(clashToCSV(first), clashToCSV(second));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("clashToCSV emits header plus 31 rows with rounded mm and 4-decimal m3", async () => {
  const rt = await clashRuntime();
  try {
    const clashes = findClashes(rt.project.design);
    const csv = clashToCSV(clashes);
    const lines = csv.split("\n");
    assert.equal(lines[0], "clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3");
    assert.equal(lines.length, 32);
    assert.equal(lines[1], "clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158");
    assert.ok(!csv.includes("\r"));
    for (const line of lines.slice(1)) {
      assert.match(line, /^clash_\d{4},[^,]+,[^,]+,wall\/wall,\d+,\d+,\d+,\d+,\d+\.\d{4}$/);
    }
    assert.equal(clashToCSV({ clashes }), csv);
    assert.equal(clashToCSV([]), "clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3");
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("validateClash, tools, web API, UI markup and empty design work", async () => {
  const rt = await clashRuntime("Clash Detection Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const clashes = findClashes(rt.project.design);
    const valid = validateClash(clashes);
    assert.equal(valid.ok, true);
    assert.deepEqual(valid.issues, []);
    assert.equal(valid.clashes, 31);
    assert.equal(valid.totalVolumeM3, 3.8325);

    const noB = validateClash([{ ...clashes[0], b: "" }]);
    assert.equal(noB.ok, false);
    assert.ok(noB.issues.some((s) => /missing a or b/.test(s)));
    const fakeVolume = validateClash([{ ...clashes[0], volumeMm3: clashes[0].volumeMm3 + 1 }]);
    assert.equal(fakeVolume.ok, false);
    assert.ok(fakeVolume.issues.some((s) => /does not equal/.test(s)));
    const zeroVolume = validateClash([{ ...clashes[0], volumeMm3: 0 }]);
    assert.equal(zeroVolume.ok, false);

    const res = await fetch(`${base}/api/clash-check`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.ok, true);
    assert.equal(data.summary.clashes, 31);
    assert.equal(data.summary.totalVolumeM3, 3.8325);
    assert.equal(data.clashes.length, 31);
    assert.equal(data.boxes.length, 22);
    assert.equal(data.clashes[0].a, "wall_0001");

    const csvRes = await fetch(`${base}/api/export/clashes.csv`);
    assert.equal(csvRes.status, 200);
    assert.ok((csvRes.headers.get("content-type") || "").startsWith("text/csv"));
    assert.match(csvRes.headers.get("content-disposition") || "", /attachment; filename="selm-clashes\.csv"/);
    const csvText = await csvRes.text();
    assert.equal(csvText.split("\n")[0], "clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3");
    assert.equal(csvText.split("\n").length, 32);

    const stateBefore = await fetch(`${base}/api/state`).then((r) => r.json());
    assert.equal(stateBefore.clashCheck, undefined);
    assert.equal(stateBefore.clashSummary, undefined);

    const tool = await rt.runTool("selm.clash.check");
    assert.equal(tool.ok, true);
    assert.equal(tool.clashes, 31);
    assert.equal(tool.summary.clashes, 31);
    assert.equal(tool.totalVolumeM3, 3.8325);
    assert.equal(tool.summary.pairsChecked, 231);
    assert.equal(tool.validation.ok, true);
    const csvTool = await rt.runTool("selm.clash.check", { csv: true });
    assert.equal(csvTool.ok, true);
    assert.equal(csvTool.format, "csv");
    assert.ok(csvTool.csv.startsWith("clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3\n"));

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of [
      'id="m5-clash"', 'id="btn-clash-run"', "/api/export/clashes.csv",
      "AABB, sudut dinding termasuk",
    ]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["loadClashCard", "/api/clash-check", "AABB, sudut dinding termasuk"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/clash.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function findClashes"));

    const emptyDir = await mkdtemp(join(tmpdir(), "selm-clash-empty-"));
    const empty = new SelmRuntime({ name: "Clash Detection Empty", dataDir: emptyDir, sketchupUrl: "http://127.0.0.1:1" });
    empty.reset("Clash Detection Empty");
    const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
    try {
      const emptyBase = `http://127.0.0.1:${s2.port}`;
      const emptyRes = await fetch(`${emptyBase}/api/clash-check`);
      assert.equal(emptyRes.status, 200);
      const emptyData = await emptyRes.json();
      assert.equal(emptyData.ok, true);
      assert.deepEqual(emptyData.clashes, []);
      assert.equal(emptyData.summary.clashes, 0);
      assert.equal(emptyData.summary.elements, 0);
      const emptyCsv = await fetch(`${emptyBase}/api/export/clashes.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.equal(await emptyCsv.text(), "clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3");
    } finally {
      await new Promise((resolve) => s2.server.close(resolve));
      await rm(emptyDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
