import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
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

test("review-audit: edge/validasi — opts hashLen/genesis/author/stamp, maxEvents boundary, summary chain rusak, normalize kanonik", () => {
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
});
