import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { bcfFromDesign } from "../src/core/bcf.js";
import { zipStore } from "../src/core/step-3mf.js";
import { sha256Hex, stableStringify } from "../src/core/ids-lite.js";
import {
  REVIEW_AUDIT_DEFAULTS, REVIEW_AUDIT_KINDS, REVIEW_AUDIT_HONESTY_NOTES,
  normalizeAuditEvents, appendAuditEvent, auditSummary, auditToCSV, validateReviewAudit,
} from "../src/core/review-audit.js";

const hash12 = /^[0-9a-f]{12}$/;

test("review-audit: defaults beku, honesty 3 poin, normalizeAuditEvents urut/default/lempar invalid, appendAuditEvent tanpa mutasi", () => {
  assert.deepEqual(REVIEW_AUDIT_DEFAULTS, {
    hashLen: 12, maxEvents: 1000, stamp: "1970-01-01T00:00:00", author: "selm@local", genesis: "000000000000",
  });
  assert.ok(Object.isFrozen(REVIEW_AUDIT_DEFAULTS));
  assert.equal(REVIEW_AUDIT_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(REVIEW_AUDIT_HONESTY_NOTES));
  assert.ok(REVIEW_AUDIT_HONESTY_NOTES.every((n) => typeof n === "string" && n.length > 20));
  assert.deepEqual([...REVIEW_AUDIT_KINDS], ["sheet-status", "sheet-note", "bcf-import", "comment", "resolve"]);

  assert.deepEqual(normalizeAuditEvents([]), []);
  const normalized = normalizeAuditEvents([
    { seq: 2, kind: "bcf-import", target: "guid-2", note: "impor" },
    { seq: 1, kind: "sheet-status", target: "A-101", note: "agreed" },
  ]);
  assert.deepEqual(normalized.map((e) => e.seq), [1, 2]);
  assert.deepEqual(normalized.map((e) => e.id), ["aud_0001", "aud_0002"]);
  assert.equal(normalized[0].author, "selm@local");
  assert.equal(normalized[0].stamp, "1970-01-01T00:00:00");
  assert.equal(normalized[0].target, "A-101");
  assert.equal(normalized[0].hashPrev, "000000000000");
  assert.match(normalized[0].hash, hash12);
  assert.equal(normalized[1].hashPrev, normalized[0].hash);
  assert.match(normalized[1].hash, hash12);
  assert.deepEqual(Object.keys(normalized[0]), ["seq", "id", "kind", "target", "author", "note", "stamp", "hashPrev", "hash"]);

  const custom = normalizeAuditEvents(
    [{ seq: 1, kind: "resolve", target: "A-102" }],
    { author: "reviewer@local", stamp: "2027-01-01T00:00:00" }
  );
  assert.equal(custom[0].author, "reviewer@local");
  assert.equal(custom[0].stamp, "2027-01-01T00:00:00");
  assert.equal(custom[0].note, "");
  assert.notEqual(custom[0].hash, normalized[0].hash);

  assert.throws(() => normalizeAuditEvents(null), /events harus array/);
  assert.throws(() => normalizeAuditEvents([{ kind: "resolve", target: "A-101" }]), /tanpa seq/);
  assert.throws(() => normalizeAuditEvents([{ seq: 0, kind: "resolve", target: "A-101" }]), /seq audit invalid/);
  assert.throws(() => normalizeAuditEvents([{ seq: 1, kind: "bogus", target: "A-101" }]), /kind audit invalid/);
  assert.throws(() => normalizeAuditEvents([{ seq: 1, kind: "resolve", target: "  " }]), /target audit kosong/);
  assert.throws(() => normalizeAuditEvents([
    { seq: 1, kind: "resolve", target: "A-101" },
    { seq: 1, kind: "comment", target: "A-102" },
  ]), /duplikat/);

  const input = [];
  const first = appendAuditEvent(input, { kind: "sheet-status", target: " A-101 ", note: "agreed" });
  assert.deepEqual(input, []);
  assert.equal(first.length, 1);
  assert.deepEqual(
    { seq: first[0].seq, id: first[0].id, kind: first[0].kind, target: first[0].target, author: first[0].author, note: first[0].note, stamp: first[0].stamp, hashPrev: first[0].hashPrev },
    { seq: 1, id: "aud_0001", kind: "sheet-status", target: "A-101", author: "selm@local", note: "agreed", stamp: "1970-01-01T00:00:00", hashPrev: "000000000000" }
  );
  assert.match(first[0].hash, hash12);
  const second = appendAuditEvent(first, { kind: "sheet-note", target: "A-101", note: "cek ulang" });
  assert.equal(first.length, 1);
  assert.equal(second.length, 2);
  assert.equal(second[1].seq, 2);
  assert.equal(second[1].id, "aud_0002");
  assert.equal(second[1].hashPrev, first[0].hash);
  assert.match(second[1].hash, hash12);
  assert.notEqual(second[1].hash, first[0].hash);

  const withOpts = appendAuditEvent([], { kind: "comment", target: "guid-1" }, { author: "b@local", stamp: "2027-01-01T00:00:00" });
  assert.equal(withOpts[0].author, "b@local");
  assert.equal(withOpts[0].stamp, "2027-01-01T00:00:00");
  assert.equal(withOpts[0].note, "");

  assert.throws(() => appendAuditEvent(null, { kind: "resolve", target: "A-101" }), /events harus array/);
  assert.throws(() => appendAuditEvent([], { kind: "bogus", target: "A-101" }), /kind audit invalid/);
  assert.throws(() => appendAuditEvent([], { kind: "resolve", target: "" }), /target audit kosong/);
  assert.throws(() => appendAuditEvent([], null), /kind audit invalid/);
});

test("review-audit: hash chain 12 hex, genesis, auditSummary kinds/chainOk, determinisme lintas proses", () => {
  const inputs = [
    { kind: "sheet-status", target: "A-101", note: "agreed" },
    { kind: "sheet-note", target: "A-101", note: "cek ulang" },
    { kind: "bcf-import", target: "11111111-2222-4333-8444-555555555555", note: "impor 1 topik" },
    { kind: "comment", target: "11111111-2222-4333-8444-555555555555", note: "balas" },
    { kind: "resolve", target: "A-102", note: "cleared" },
  ];
  let events = [];
  for (const ev of inputs) events = appendAuditEvent(events, ev);
  assert.equal(events.length, 5);
  assert.deepEqual(events.map((e) => e.seq), [1, 2, 3, 4, 5]);
  assert.deepEqual(events.map((e) => e.id), ["aud_0001", "aud_0002", "aud_0003", "aud_0004", "aud_0005"]);
  assert.equal(events[0].hashPrev, "000000000000");
  for (let i = 1; i < events.length; i++) assert.equal(events[i].hashPrev, events[i - 1].hash);
  for (const e of events) assert.match(e.hash, hash12);
  assert.equal(
    events[0].hash,
    sha256Hex(stableStringify({
      seq: 1, id: "aud_0001", kind: "sheet-status", target: "A-101", author: "selm@local", note: "agreed",
      stamp: "1970-01-01T00:00:00", hashPrev: "000000000000",
    })).slice(0, 12)
  );
  assert.equal(validateReviewAudit(events).ok, true);
  assert.deepEqual(validateReviewAudit(events).issues, []);

  const summary = auditSummary(events);
  assert.equal(summary.ok, true);
  assert.equal(summary.events, 5);
  assert.deepEqual(summary.kinds, { "sheet-status": 1, "sheet-note": 1, "bcf-import": 1, "comment": 1, "resolve": 1 });
  assert.equal(summary.firstSeq, 1);
  assert.equal(summary.lastSeq, 5);
  assert.equal(summary.hash, events[4].hash);
  assert.equal(summary.chainOk, true);

  const empty = auditSummary([]);
  assert.equal(empty.ok, true);
  assert.equal(empty.events, 0);
  assert.deepEqual(empty.kinds, { "sheet-status": 0, "sheet-note": 0, "bcf-import": 0, "comment": 0, "resolve": 0 });
  assert.equal(empty.firstSeq, 0);
  assert.equal(empty.lastSeq, 0);
  assert.equal(empty.hash, "000000000000");
  assert.equal(empty.chainOk, true);

  let again = [];
  for (const ev of inputs) again = appendAuditEvent(again, ev);
  assert.deepEqual(again, events);

  const code = `
    import { appendAuditEvent, auditSummary } from ${JSON.stringify(new URL("../src/core/review-audit.js", import.meta.url).href)};
    const inputs = ${JSON.stringify(inputs)};
    let events = [];
    for (const ev of inputs) events = appendAuditEvent(events, ev);
    console.log(JSON.stringify({ events, summary: auditSummary(events) }));
  `;
  const run = () => spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
  const a = run();
  const b = run();
  assert.equal(a.status, 0, a.stderr);
  assert.equal(b.status, 0, b.stderr);
  assert.equal(a.stdout, b.stdout);
  const parsed = JSON.parse(a.stdout);
  assert.deepEqual(parsed.events, events);
  assert.deepEqual(parsed.summary, summary);
});

test("review-audit: validateReviewAudit tangkap seq/id/kind/target/hashPrev/hash rusak, stamp tidak konsisten, maxEvents", () => {
  let events = [];
  for (const ev of [
    { kind: "sheet-status", target: "A-101", note: "agreed" },
    { kind: "sheet-note", target: "A-101", note: "cek" },
    { kind: "resolve", target: "A-102", note: "cleared" },
  ]) events = appendAuditEvent(events, ev);
  assert.equal(validateReviewAudit(events).ok, true);

  const badSeq = events.map((e, i) => (i === 1 ? { ...e, seq: 5 } : e));
  const vSeq = validateReviewAudit(badSeq);
  assert.equal(vSeq.ok, false);
  assert.ok(vSeq.issues.some((x) => /seq .* tidak berurutan/.test(x)));

  const badId = [{ ...events[0], id: "aud_0009" }, events[1], events[2]];
  const vId = validateReviewAudit(badId);
  assert.equal(vId.ok, false);
  assert.ok(vId.issues.some((x) => /^id .* tidak cocok/.test(x)));
  assert.ok(vId.issues.some((x) => /hash tidak cocok/.test(x)));

  const badKind = [{ ...events[0], kind: "bogus" }, events[1], events[2]];
  const vKind = validateReviewAudit(badKind);
  assert.equal(vKind.ok, false);
  assert.ok(vKind.issues.some((x) => /kind invalid/.test(x)));

  const badTarget = [{ ...events[0], target: "   " }, events[1], events[2]];
  const vTarget = validateReviewAudit(badTarget);
  assert.equal(vTarget.ok, false);
  assert.ok(vTarget.issues.some((x) => /target kosong/.test(x)));

  const badPrev = [events[0], { ...events[1], hashPrev: "000000000000" }, events[2]];
  const vPrev = validateReviewAudit(badPrev);
  assert.equal(vPrev.ok, false);
  assert.ok(vPrev.issues.some((x) => /hashPrev tidak cocok/.test(x)));

  const badHash = [events[0], events[1], { ...events[2], hash: "000000000000" }];
  const vHash = validateReviewAudit(badHash);
  assert.equal(vHash.ok, false);
  assert.ok(vHash.issues.some((x) => /hash tidak cocok/.test(x)));

  const badFormat = [{ ...events[0], hash: "XYZ" }, events[1], events[2]];
  const vFormat = validateReviewAudit(badFormat);
  assert.equal(vFormat.ok, false);
  assert.ok(vFormat.issues.some((x) => /hash tidak cocok/.test(x)));

  const gap = [events[0], events[2]];
  const vGap = validateReviewAudit(gap);
  assert.equal(vGap.ok, false);
  assert.ok(vGap.issues.some((x) => /tidak berurutan/.test(x)));
  assert.ok(vGap.issues.some((x) => /hashPrev tidak cocok/.test(x)));

  const badStamp = [events[0], { ...events[1], stamp: "2027-01-01T00:00:00" }, events[2]];
  const vStamp = validateReviewAudit(badStamp);
  assert.equal(vStamp.ok, false);
  assert.ok(vStamp.issues.some((x) => /stamp tidak konsisten/.test(x)));

  const vMax = validateReviewAudit(events, { maxEvents: 2 });
  assert.equal(vMax.ok, false);
  assert.ok(vMax.issues.some((x) => /melebihi maxEvents 2/.test(x)));

  const short = appendAuditEvent([], { kind: "resolve", target: "A-101" }, { hashLen: 8 });
  assert.match(short[0].hash, /^[0-9a-f]{8}$/);
  assert.equal(short[0].hashPrev, "00000000");
  assert.equal(validateReviewAudit(short, { hashLen: 8 }).ok, true);
  assert.equal(validateReviewAudit(short).ok, false);

  const customStamp = appendAuditEvent([], { kind: "resolve", target: "A-101" }, { stamp: "2027-01-01T00:00:00", author: "b@local" });
  assert.equal(validateReviewAudit(customStamp).ok, true);
  assert.equal(validateReviewAudit(customStamp).issues.length, 0);
});

test("review-audit: auditToCSV header persis, satu baris per event, quoting aman, urut seq; auditSummary kinds", () => {
  let events = [];
  for (const ev of [
    { kind: "sheet-status", target: "A-101", note: "Catatan, \"kutip\"" },
    { kind: "sheet-status", target: "A-102", note: "" },
    { kind: "bcf-import", target: "11111111-2222-4333-8444-555555555555", note: "impor, \"topik\"" },
    { kind: "comment", target: "11111111-2222-4333-8444-555555555555", note: "komentar biasa" },
  ]) events = appendAuditEvent(events, ev);
  const csv = auditToCSV(events);
  const lines = csv.split("\n");
  assert.equal(lines[0], "seq,id,kind,target,author,note,hash_prev,hash");
  assert.equal(lines.length, 5);
  assert.ok(lines[1].startsWith('1,aud_0001,sheet-status,A-101,selm@local,"Catatan, ""kutip""",000000000000,'));
  assert.ok(lines[1].endsWith(events[0].hash));
  assert.equal(lines[2], `2,aud_0002,sheet-status,A-102,selm@local,,${events[0].hash},${events[1].hash}`);
  assert.ok(lines[3].includes('"impor, ""topik"""'));
  assert.equal(lines[4], `4,aud_0004,comment,11111111-2222-4333-8444-555555555555,selm@local,komentar biasa,${events[2].hash},${events[3].hash}`);
  assert.equal(auditToCSV(events.slice().reverse()), csv);
  assert.equal(auditToCSV(events), csv);
  assert.equal(auditToCSV([]), "seq,id,kind,target,author,note,hash_prev,hash");
  assert.throws(() => auditToCSV(null), /events harus array/);

  const summary = auditSummary(events);
  assert.equal(summary.ok, true);
  assert.equal(summary.events, 4);
  assert.deepEqual(summary.kinds, { "sheet-status": 2, "sheet-note": 0, "bcf-import": 1, "comment": 1, "resolve": 0 });
  assert.equal(summary.firstSeq, 1);
  assert.equal(summary.lastSeq, 4);
  assert.equal(summary.hash, events[3].hash);
  assert.equal(summary.chainOk, true);
});

test("review-audit: edge/validasi — opts hashLen/genesis/author/stamp, maxEvents boundary, summary chain rusak, normalize kanonik, wiring tool/API/UI + hook review/BCF", async () => {
  const opts8 = { hashLen: 8, genesis: "abcdef01" };
  let short = [];
  short = appendAuditEvent(short, { kind: "sheet-status", target: "A-101" }, opts8);
  short = appendAuditEvent(short, { kind: "resolve", target: "A-101", note: "ok" }, opts8);
  assert.equal(short[0].hashPrev, "abcdef01");
  assert.equal(short[1].hashPrev, short[0].hash);
  assert.match(short[0].hash, /^[0-9a-f]{8}$/);
  assert.equal(validateReviewAudit(short, opts8).ok, true);
  const vWrongGenesis = validateReviewAudit(short, { hashLen: 8, genesis: "00000000" });
  assert.equal(vWrongGenesis.ok, false);
  assert.ok(vWrongGenesis.issues.some((x) => /hashPrev tidak cocok/.test(x)));

  const norm = normalizeAuditEvents([{ seq: 1, id: "salah", kind: "resolve", target: " A-101 ", note: null }], opts8);
  assert.equal(norm[0].id, "aud_0001");
  assert.equal(norm[0].target, "A-101");
  assert.equal(norm[0].note, "");
  assert.equal(norm[0].hashPrev, "abcdef01");
  assert.match(norm[0].hash, /^[0-9a-f]{8}$/);
  assert.equal(validateReviewAudit(norm, opts8).ok, true);

  let limited = [];
  for (let i = 1; i <= 3; i++) limited = appendAuditEvent(limited, { kind: "comment", target: `T-${i}` }, { maxEvents: 3 });
  assert.equal(limited.length, 3);
  assert.throws(() => appendAuditEvent(limited, { kind: "comment", target: "T-4" }, { maxEvents: 3 }), /melebihi maxEvents 3/);
  assert.throws(() => appendAuditEvent([], { kind: "comment", target: "T-1" }, { maxEvents: 0 }), /melebihi maxEvents 0/);
  assert.equal(validateReviewAudit(limited, { maxEvents: 3 }).ok, true);
  assert.equal(validateReviewAudit(limited, { maxEvents: 2 }).ok, false);

  const tampered = limited.map((e, i) => (i === 1 ? { ...e, hash: "000000000000" } : e));
  const badSummary = auditSummary(tampered);
  assert.equal(badSummary.ok, false);
  assert.equal(badSummary.chainOk, false);
  assert.equal(badSummary.events, 3);
  assert.equal(badSummary.hash, tampered[2].hash);
  const nullSummary = auditSummary(null);
  assert.equal(nullSummary.ok, false);
  assert.equal(nullSummary.events, 0);
  assert.equal(nullSummary.chainOk, false);
  assert.equal(nullSummary.hash, "000000000000");
  assert.deepEqual(nullSummary.kinds, { "sheet-status": 0, "sheet-note": 0, "bcf-import": 0, "comment": 0, "resolve": 0 });

  assert.equal(validateReviewAudit(null).ok, false);
  assert.equal(validateReviewAudit([null]).ok, false);
  assert.equal(validateReviewAudit([{ ...limited[0], author: "  " }]).ok, false);
  assert.equal(validateReviewAudit([{ ...limited[0], stamp: "" }]).ok, false);
  assert.equal(validateReviewAudit([]).ok, true);
  assert.equal(auditSummary([]).ok, true);

  const dataDir = await mkdtemp(join(tmpdir(), "selm-revaudit-"));
  const rt = new SelmRuntime({ name: "Review Audit Wiring", dataDir, sketchupUrl: "http://127.0.0.1:1" });
  try {
    await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
    await rt.runTool("selm.clash.check");
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    const postJson = (p, body) => fetch(`${base}${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    try {
      const initial = await fetch(`${base}/api/review/audit`).then((r) => r.json());
      assert.equal(initial.ok, true);
      assert.equal(initial.summary.events, 0);
      assert.equal(initial.summary.hash, "000000000000");
      assert.equal(initial.summary.chainOk, true);
      assert.deepEqual(initial.events, []);
      assert.equal(initial.validation.ok, true);
      const emptyCsv = await fetch(`${base}/api/export/review-audit.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.ok((emptyCsv.headers.get("content-type") || "").startsWith("text/csv"));
      assert.match(emptyCsv.headers.get("content-disposition") || "", /attachment; filename="selm-review-audit\.csv"/);
      assert.equal(await emptyCsv.text(), "seq,id,kind,target,author,note,hash_prev,hash");
      const initState = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(initState.artifacts["review-audit"], undefined);
      assert.equal(initState.reviewAudit.events, 0);
      assert.equal(initState.reviewAudit.hash, "000000000000");

      const p1 = await postJson("/api/sheets/review", { id: "A-101", status: "agreed", note: "checked" });
      assert.equal(p1.status, 200);
      const j1 = await p1.json();
      assert.equal(j1.ok, true);
      assert.equal(j1.review["A-101"].status, "agreed");
      assert.equal(j1.review["A-101"].note, "checked");
      assert.equal(j1.audit.events, 2);
      let auditEvents = rt.project.artifacts["review-audit"];
      assert.equal(auditEvents.length, 2);
      assert.equal(auditEvents[0].kind, "sheet-status");
      assert.equal(auditEvents[0].target, "A-101");
      assert.equal(auditEvents[0].note, "agreed");
      assert.equal(auditEvents[0].id, "aud_0001");
      assert.equal(auditEvents[1].kind, "sheet-note");
      assert.equal(auditEvents[1].target, "A-101");
      assert.equal(auditEvents[1].note, "checked");
      assert.equal(auditEvents[1].id, "aud_0002");
      assert.equal(auditEvents[1].hashPrev, auditEvents[0].hash);
      assert.equal(validateReviewAudit(auditEvents).ok, true);

      const pSame = await postJson("/api/sheets/review", { id: "A-101", status: "agreed", note: "checked" });
      assert.equal(pSame.status, 200);
      assert.equal(rt.project.artifacts["review-audit"].length, 2);
      const pNote = await postJson("/api/sheets/review", { id: "A-101", status: "agreed", note: "cek ulang" });
      assert.equal(pNote.status, 200);
      auditEvents = rt.project.artifacts["review-audit"];
      assert.equal(auditEvents.length, 3);
      assert.equal(auditEvents[2].kind, "sheet-note");
      assert.equal(auditEvents[2].note, "cek ulang");
      const pStatus = await postJson("/api/sheets/review", { id: "A-101", status: "cleared" });
      assert.equal(pStatus.status, 200);
      auditEvents = rt.project.artifacts["review-audit"];
      assert.equal(auditEvents.length, 4);
      assert.equal(auditEvents[3].kind, "sheet-status");
      assert.equal(auditEvents[3].note, "cleared");
      assert.equal(rt.project.sheetReview["A-101"].status, "cleared");
      assert.equal(rt.project.sheetReview["A-101"].note, "cek ulang");
      const badId = await postJson("/api/sheets/review", { id: "Z-999", status: "agreed" });
      assert.equal(badId.status, 400);
      const badStatus = await postJson("/api/sheets/review", { id: "A-101", status: "nope" });
      assert.equal(badStatus.status, 400);
      assert.equal(rt.project.artifacts["review-audit"].length, 4);
      const resetRes = await postJson("/api/sheets/review/reset", {});
      assert.equal(resetRes.status, 200);
      assert.equal(rt.project.artifacts["review-audit"].length, 4);

      const listed = await fetch(`${base}/api/review/audit`).then((r) => r.json());
      assert.equal(listed.ok, true);
      assert.equal(listed.summary.events, 4);
      assert.equal(listed.summary.chainOk, true);
      assert.equal(listed.summary.hash, auditEvents[3].hash);
      assert.deepEqual(listed.events, auditEvents);
      assert.equal(listed.validation.ok, true);
      const csvRes = await fetch(`${base}/api/export/review-audit.csv`);
      const csvText = await csvRes.text();
      assert.equal(csvText, auditToCSV(auditEvents));
      assert.equal(csvText.split("\n").length, 5);
      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.artifacts["review-audit"], undefined);
      assert.equal(state.reviewAudit.events, 4);
      assert.equal(state.reviewAudit.hash, auditEvents[3].hash);
      assert.equal(state.reviewAudit.kinds["sheet-status"], 2);
      assert.equal(state.reviewAudit.kinds["sheet-note"], 2);
      assert.ok(!JSON.stringify(state).includes("hashPrev"));

      const toolSum = await rt.runTool("selm.review.audit");
      assert.equal(toolSum.ok, true);
      assert.equal(toolSum.format, "summary");
      assert.equal(toolSum.summary.events, 4);
      assert.equal(toolSum.events.length, 4);
      assert.equal(toolSum.hash, auditEvents[3].hash);
      assert.equal(toolSum.validation.ok, true);
      assert.deepEqual(toolSum.defaults, REVIEW_AUDIT_DEFAULTS);
      assert.equal(toolSum.honestyNotes.length, 3);
      const toolCsv = await rt.runTool("selm.review.audit", { format: "csv" });
      assert.equal(toolCsv.ok, true);
      assert.equal(toolCsv.format, "csv");
      assert.equal(toolCsv.csv, auditToCSV(auditEvents));
      const toolBad = await rt.runTool("selm.review.audit", { format: "xml" });
      assert.equal(toolBad.ok, false);
      const clearTool = await rt.runTool("selm.review.audit.clear");
      assert.equal(clearTool.ok, true);
      assert.equal(clearTool.cleared, 4);
      assert.deepEqual(clearTool.events, []);
      assert.equal(clearTool.summary.events, 0);
      assert.equal(clearTool.summary.hash, "000000000000");
      assert.deepEqual(rt.project.artifacts["review-audit"], []);

      const p2 = await postJson("/api/sheets/review", { id: "A-102", status: "cleared" });
      assert.equal(p2.status, 200);
      assert.equal(rt.project.artifacts["review-audit"].length, 1);
      assert.equal(rt.project.artifacts["review-audit"][0].kind, "sheet-status");
      assert.equal(rt.project.artifacts["review-audit"][0].target, "A-102");
      assert.equal(rt.project.artifacts["review-audit"][0].note, "cleared");

      const bcfBytes = bcfFromDesign(rt.project.design, { source: "clashes" });
      const bcfImport = await postJson("/api/bcf/import", { bytesBase64: Buffer.from(bcfBytes).toString("base64") });
      assert.equal(bcfImport.status, 200);
      const bcfData = await bcfImport.json();
      assert.equal(bcfData.ok, true);
      assert.equal(bcfData.summary.topics, 31);
      assert.equal(bcfData.auditAppended, 31);
      assert.equal(bcfData.auditSkipped, 0);
      assert.equal(bcfData.audit.events, 32);
      auditEvents = rt.project.artifacts["review-audit"];
      assert.equal(auditEvents.length, 32);
      const topicEvents = auditEvents.slice(1);
      assert.ok(topicEvents.every((e) => e.kind === "bcf-import"));
      assert.deepEqual(topicEvents.map((e) => e.target), bcfData.topics.map((t) => t.guid));
      assert.ok(topicEvents.every((e, i) => e.note === bcfData.topics[i].title));
      assert.equal(validateReviewAudit(auditEvents).ok, true);

      const cguid = "11111111-2222-4333-8444-555555555555";
      const markup = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        "<Markup>",
        `  <Topic Guid="${cguid}" TopicType="Issue" TopicStatus="Open">`,
        "    <Title>Topik audit</Title>",
        "    <Priority>High</Priority>",
        "    <CreationDate>1970-01-01T00:00:00</CreationDate>",
        "    <CreationAuthor>selm@local</CreationAuthor>",
        "    <Description>uji audit</Description>",
        "    <Comments>",
        '      <Comment Guid="c-0001"><Date>1970-01-01T00:00:01</Date><Author>a@local</Author><Comment>satu</Comment></Comment>',
        '      <Comment Guid="c-0002"><Date>1970-01-01T00:00:02</Date><Author>b@local</Author><Comment>dua</Comment></Comment>',
        "    </Comments>",
        "  </Topic>",
        "</Markup>",
        "",
      ].join("\n");
      const smallZip = zipStore([
        { name: "bcf.version", data: "2.1\n" },
        { name: `${cguid}/markup.bcf`, data: markup },
      ]);
      const smallB64 = Buffer.from(smallZip).toString("base64");
      const smallImport = await postJson("/api/bcf/import", { bytesBase64: smallB64 });
      assert.equal(smallImport.status, 200);
      const smallData = await smallImport.json();
      assert.equal(smallData.summary.topics, 1);
      assert.equal(smallData.summary.comments, 2);
      assert.equal(smallData.auditAppended, 3);
      assert.equal(smallData.auditSkipped, 0);
      assert.equal(smallData.audit.events, 35);
      auditEvents = rt.project.artifacts["review-audit"];
      assert.equal(auditEvents.length, 35);
      const bcfEvents = auditEvents.slice(32);
      assert.deepEqual(bcfEvents.map((e) => e.kind), ["bcf-import", "bcf-import", "bcf-import"]);
      assert.deepEqual(bcfEvents.map((e) => e.target), [cguid, cguid, cguid]);
      assert.equal(bcfEvents[0].note, "Topik audit");
      assert.equal(bcfEvents[1].note, "c-0001: satu");
      assert.equal(bcfEvents[2].note, "c-0002: dua");
      assert.equal(validateReviewAudit(auditEvents).ok, true);

      const toolImport = await rt.runTool("selm.bcf.import", { bytesBase64: smallB64, format: "csv" });
      assert.equal(toolImport.ok, true);
      assert.equal(toolImport.auditAppended, 3);
      assert.equal(toolImport.auditSkipped, 0);
      assert.equal(toolImport.audit.events, 38);
      assert.equal(rt.project.artifacts["review-audit"].length, 38);
      const badImport = await rt.runTool("selm.bcf.import", { bytesBase64: Buffer.from("not a zip").toString("base64") });
      assert.equal(badImport.ok, false);
      assert.equal(rt.project.artifacts["review-audit"].length, 38);
      const clearImports = await rt.runTool("selm.bcf.imports.clear");
      assert.equal(clearImports.ok, true);
      assert.equal(rt.project.artifacts["review-audit"].length, 38);

      let near = [];
      for (let i = 1; i <= 998; i++) near = appendAuditEvent(near, { kind: "resolve", target: `T-${i}` });
      rt.setReviewAuditEvents(near);
      const capped = await postJson("/api/bcf/import", { bytesBase64: smallB64 });
      assert.equal(capped.status, 200);
      const cappedData = await capped.json();
      assert.equal(cappedData.ok, true);
      assert.equal(cappedData.auditAppended, 2);
      assert.equal(cappedData.auditSkipped, 1);
      assert.equal(cappedData.audit.events, 1000);
      const afterCap = rt.project.artifacts["review-audit"];
      assert.equal(afterCap.length, 1000);
      assert.equal(validateReviewAudit(afterCap).ok, true);
      const cappedTool = await rt.runTool("selm.bcf.import", { bytesBase64: smallB64 });
      assert.equal(cappedTool.ok, true);
      assert.equal(cappedTool.auditAppended, 0);
      assert.equal(cappedTool.auditSkipped, 3);
      assert.equal(rt.project.artifacts["review-audit"].length, 1000);

      const del = await fetch(`${base}/api/review/audit`, { method: "DELETE" });
      assert.equal(del.status, 200);
      const delData = await del.json();
      assert.equal(delData.ok, true);
      assert.equal(delData.cleared, 1000);
      assert.equal(delData.summary.events, 0);
      assert.equal(delData.summary.hash, "000000000000");
      assert.equal(rt.reviewAuditEvents().length, 0);
      const delEmpty = await fetch(`${base}/api/review/audit`, { method: "DELETE" }).then((r) => r.json());
      assert.equal(delEmpty.cleared, 0);

      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-reviewaudit"', 'id="reviewaudit-summary"', 'id="reviewaudit-list"', 'id="btn-reviewaudit-refresh"',
        'id="link-reviewaudit-csv"', 'id="reviewaudit-honesty"', 'id="reviewaudit-meta"', "/api/export/review-audit.csv",
        "bukan CDE/cloud", "bukan audit trail hukum", "tanpa identitas pengguna nyata",
        "Tanpa timestamp jam dinding", "tanda tangan digital", "stempel konstan + urutan seq",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of ["loadReviewAuditCard", "/api/review/audit", "btn-reviewaudit-refresh", "reviewaudit-list"]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      const coreRes = await fetch(`${base}/core/review-audit.js`);
      assert.equal(coreRes.status, 200);
      assert.ok((await coreRes.text()).includes("export function validateReviewAudit"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
