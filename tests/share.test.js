import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { SHARE_ID_RE, buildShareSnapshot, shareIdFor, shareSummary, renderShareHTML, shareToCSV } from "../src/core/share.js";

test("shareIdFor is idempotent and changes when rates change", async () => {
  const rt = new SelmRuntime({ name: "Share Unit" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  const snap = buildShareSnapshot(rt, { title: "Unit share" });
  const id1 = shareIdFor(snap);
  const id2 = shareIdFor(snap);
  assert.equal(id1, id2);
  assert.equal(id1.length, 10);
  assert.match(id1, SHARE_ID_RE);
  const snap2 = buildShareSnapshot(rt);
  assert.equal(shareIdFor(snap2), id1);
  assert.equal(SHARE_ID_RE.test("../x"), false);
  assert.equal(SHARE_ID_RE.test("ABCDEFGHIJ"), false);
  const changedRates = { ...snap, rates: { ...snap.rates, steel: (snap.rates.steel || 0) + 1 } };
  assert.notEqual(shareIdFor(changedRates), id1);
  const changedReview = { ...snap, sheetReview: { ...snap.sheetReview, "A-101": { id: "A-101", status: "agreed", note: "", updatedAt: "2026-01-01T00:00:00.000Z" } } };
  assert.notEqual(shareIdFor(changedReview), id1);
  const sum = shareSummary(snap);
  assert.equal(sum.id, id1);
  assert.equal(sum.activities, snap.schedule.elements.length);
  assert.equal(sum.sheets, 10);
  assert.ok(sum.bytes > 0);
  assert.ok(sum.projectCost > sum.totalCost);
  assert.equal(sum.agreed, 0);
  assert.equal(sum.cleared, 0);
});

test("renderShareHTML is read-only, complete and escapes user text", async () => {
  const rt = new SelmRuntime({ name: "<script>alert(1)</script>" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  await rt.runTool("selm.sheets.review", { id: "A-101", status: "agreed", note: "<b>ok</b>" }).catch(() => {});
  rt.project.sheetReview = { "A-101": { status: "agreed", note: "<b>ok</b>" } };
  const snap = buildShareSnapshot(rt, { title: "<script>t</script>" });
  const html = renderShareHTML(snap);
  assert.ok(html.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(html.includes("&lt;script&gt;t&lt;/script&gt;"));
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("Read-only"));
  assert.ok(html.includes("SHARED SNAPSHOT"));
  assert.ok(html.includes("Snapshot lokal SELM — tidak ada data yang dikirim ke internet."));
  const pc = Math.round(snap.nrm1.projectCost);
  assert.ok(html.includes(`data-raw="${pc}"`), "project cost raw number present");
  assert.ok(html.includes("<td>13</td>"));
  assert.ok(html.includes("NRM1 elemental cost plan"));
  for (const sid of Object.keys(snap.sheetReview)) {
    assert.ok(html.includes(`<td>${sid}</td>`), `sheet ${sid} present`);
  }
  assert.equal((html.match(/<td>A-\d{3}<\/td>/g) || []).length, 10);
  assert.ok(html.includes(`/api/share/${shareIdFor(snap)}/design.json`));
  assert.ok(html.includes(`/api/share/${shareIdFor(snap)}/schedule.csv`));
  assert.ok(html.includes("BAC") && html.includes("SPI") && html.includes("CPI"));
  const csv = shareToCSV(snap);
  assert.ok(csv.includes("nrm1_code,nrm1_name,cost_idr,pct_of_base"));
  assert.ok(csv.includes("sheet_id,status,note"));
  const broken = { ...snap, design: null };
  const fallbackHtml = renderShareHTML(broken);
  assert.ok(fallbackHtml.includes("Read-only"));
});

test("web API creates, lists, serves and deletes read-only share snapshots", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-share-"));
  const rt = new SelmRuntime({ name: "Share Web", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.parametric.update", { w: 10000, d: 8000, bedrooms: 2 });
  rt.project.sheetReview = { "A-102": { status: "cleared", note: "ok" } };
  const { server, port, host } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    assert.equal(host, "127.0.0.1");
    const post = await fetch(`${base}/api/share`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title: "Web share" }) }).then((r) => r.json());
    assert.equal(post.ok, true);
    assert.match(post.id, SHARE_ID_RE);
    assert.equal(post.url, `/s/${post.id}`);
    assert.ok(post.absoluteUrl.includes(`/s/${post.id}`));
    assert.equal(post.summary.id, post.id);
    assert.ok(existsSync(join(dir, "shares", `${post.id}.json`)));
    const htmlRes = await fetch(`${base}/s/${post.id}`);
    assert.equal(htmlRes.status, 200);
    assert.match(htmlRes.headers.get("content-type"), /text\/html/);
    const html = await htmlRes.text();
    assert.ok(html.includes("Share Web"));
    assert.ok(html.includes("Read-only"));
    assert.ok(html.includes("<td>13</td>"));
    assert.ok(html.includes("<td>A-102</td>"));
    const snapRes = await fetch(`${base}/api/share/${post.id}`);
    assert.equal(snapRes.status, 200);
    const snap = await snapRes.json();
    assert.equal(snap.id, post.id);
    assert.equal(snap.schedule.totalCost, rt.ensureSchedule().totalCost);
    assert.equal(snap.nrm1.rows.length, 14);
    assert.equal(snap.sheetReview["A-102"].status, "cleared");
    const designRes = await fetch(`${base}/api/share/${post.id}/design.json`);
    assert.equal(designRes.status, 200);
    assert.match(designRes.headers.get("content-disposition"), new RegExp(`attachment; filename="selm-share-${post.id}-design\\.json"`));
    const design = await designRes.json();
    assert.ok(Array.isArray(design.elements) && design.elements.length > 0);
    const csvRes = await fetch(`${base}/api/share/${post.id}/schedule.csv`);
    assert.equal(csvRes.status, 200);
    assert.match(csvRes.headers.get("content-type"), /text\/csv/);
    assert.match(csvRes.headers.get("content-disposition"), new RegExp(`selm-share-${post.id}-schedule\\.csv`));
    const csv = await csvRes.text();
    const lines = csv.trim().split("\n");
    assert.equal(lines[0], '"id","type","name","material","phase","startDay","endDay","volumeM3","costIDR"');
    assert.equal(lines.length, rt.ensureSchedule().elements.length + 1);
    const list = await fetch(`${base}/api/shares`).then((r) => r.json());
    assert.equal(list.ok, true);
    assert.ok(list.shares.some((s) => s.id === post.id && s.title === "Web share"));
    const del = await fetch(`${base}/api/share/${post.id}`, { method: "DELETE" }).then((r) => r.json());
    assert.equal(del.ok, true);
    assert.equal(existsSync(join(dir, "shares", `${post.id}.json`)), false);
    assert.equal((await fetch(`${base}/api/share/${post.id}`)).status, 404);
    assert.equal((await fetch(`${base}/s/${post.id}`)).status, 404);
    assert.equal((await fetch(`${base}/api/share/${post.id}`, { method: "DELETE" })).status, 404);
    for (const bad of ["ABCDEFGHIJ", "short", "..%2Fx", "a".repeat(11), "abc-def-gh"]) {
      assert.equal((await fetch(`${base}/api/share/${bad}`)).status, 404, `share ${bad}`);
      assert.equal((await fetch(`${base}/s/${bad}`)).status, 404, `s ${bad}`);
      assert.equal((await fetch(`${base}/api/share/${bad}/design.json`)).status, 404, `design ${bad}`);
    }
    const entries = await readdir(dir);
    assert.deepEqual(entries, ["shares"]);
  } finally {
    server.close();
    await rm(dir, { recursive: true, force: true });
  }
});
