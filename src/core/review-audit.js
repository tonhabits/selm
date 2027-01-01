import { sha256Hex, stableStringify } from "./ids-lite.js";

export const REVIEW_AUDIT_DEFAULTS = Object.freeze({
  hashLen: 12,
  maxEvents: 1000,
  stamp: "1970-01-01T00:00:00",
  author: "selm@local",
  genesis: "000000000000",
});

export const REVIEW_AUDIT_KINDS = Object.freeze(["sheet-status", "sheet-note", "bcf-import", "comment", "resolve"]);

export const REVIEW_AUDIT_HONESTY_NOTES = Object.freeze([
  "Audit trail lokal deterministik, bukan CDE/cloud dan bukan audit trail hukum",
  "Hanya mencatat aksi review SELM (status/note sheet, impor BCF, komentar, resolve) tanpa identitas pengguna nyata",
  "Tanpa timestamp jam dinding dan tanpa tanda tangan digital: stempel konstan + urutan seq, author string",
]);

function numOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const hashLen = Math.max(1, numOr(o.hashLen ?? REVIEW_AUDIT_DEFAULTS.hashLen, REVIEW_AUDIT_DEFAULTS.hashLen));
  return {
    hashLen,
    maxEvents: numOr(o.maxEvents ?? REVIEW_AUDIT_DEFAULTS.maxEvents, REVIEW_AUDIT_DEFAULTS.maxEvents),
    stamp: o.stamp !== undefined ? String(o.stamp) : REVIEW_AUDIT_DEFAULTS.stamp,
    author: o.author !== undefined ? String(o.author) : REVIEW_AUDIT_DEFAULTS.author,
    genesis: o.genesis !== undefined ? String(o.genesis) : "0".repeat(hashLen),
  };
}

function pad4(n) {
  return String(n).padStart(4, "0");
}

function auditId(seq) {
  return `aud_${pad4(seq)}`;
}

function auditHash(event, o) {
  return sha256Hex(
    stableStringify({
      seq: event.seq,
      id: event.id,
      kind: event.kind,
      target: event.target,
      author: event.author,
      note: event.note,
      stamp: event.stamp,
      hashPrev: event.hashPrev,
    })
  ).slice(0, o.hashLen);
}

function isKnownKind(kind) {
  return REVIEW_AUDIT_KINDS.includes(kind);
}

export function normalizeAuditEvents(events, opts = {}) {
  const o = resolveOpts(opts);
  if (!Array.isArray(events)) throw new Error("events harus array");
  const seen = new Set();
  const list = events.map((ev) => {
    if (!ev || typeof ev !== "object" || Array.isArray(ev)) throw new Error("event audit invalid");
    if (ev.seq === undefined || ev.seq === null || ev.seq === "") throw new Error("event audit tanpa seq");
    const seq = Number(ev.seq);
    if (!Number.isInteger(seq) || seq < 1) throw new Error(`seq audit invalid: ${ev.seq}`);
    if (!isKnownKind(ev.kind)) throw new Error(`kind audit invalid: ${ev.kind}`);
    const target = typeof ev.target === "string" ? ev.target.trim() : String(ev.target ?? "").trim();
    if (!target) throw new Error("target audit kosong");
    if (seen.has(seq)) throw new Error(`seq audit duplikat: ${seq}`);
    seen.add(seq);
    const author = ev.author !== undefined && ev.author !== null && String(ev.author).trim() !== "" ? String(ev.author) : o.author;
    const note = ev.note === undefined || ev.note === null ? "" : String(ev.note);
    const stamp = ev.stamp !== undefined && ev.stamp !== null && String(ev.stamp) !== "" ? String(ev.stamp) : o.stamp;
    return { seq, id: auditId(seq), kind: ev.kind, target, author, note, stamp };
  });
  list.sort((a, b) => a.seq - b.seq);
  let prev = o.genesis;
  return list.map((ev) => {
    const hashPrev = prev;
    const hash = auditHash({ ...ev, hashPrev }, o);
    prev = hash;
    return { ...ev, hashPrev, hash };
  });
}

export function appendAuditEvent(events, event, opts = {}) {
  const o = resolveOpts(opts);
  if (!Array.isArray(events)) throw new Error("events harus array");
  const ev = event && typeof event === "object" && !Array.isArray(event) ? event : {};
  if (!isKnownKind(ev.kind)) throw new Error(`kind audit invalid: ${ev.kind}`);
  const target = typeof ev.target === "string" ? ev.target.trim() : String(ev.target ?? "").trim();
  if (!target) throw new Error("target audit kosong");
  const seq = events.length + 1;
  if (seq > o.maxEvents) throw new Error(`audit events melebihi maxEvents ${o.maxEvents}`);
  const last = events.length ? events[events.length - 1] : null;
  const hashPrev = last && typeof last.hash === "string" && last.hash ? last.hash : o.genesis;
  const author = ev.author !== undefined && ev.author !== null && String(ev.author).trim() !== "" ? String(ev.author) : o.author;
  const note = ev.note === undefined || ev.note === null ? "" : String(ev.note);
  const stamp = ev.stamp !== undefined && ev.stamp !== null && String(ev.stamp) !== "" ? String(ev.stamp) : o.stamp;
  const base = { seq, id: auditId(seq), kind: ev.kind, target, author, note, stamp, hashPrev };
  const next = { ...base, hash: auditHash(base, o) };
  return [...events.map((e) => (e && typeof e === "object" ? { ...e } : e)), next];
}

export function validateReviewAudit(events, opts = {}) {
  const o = resolveOpts(opts);
  const issues = [];
  if (!Array.isArray(events)) return { ok: false, issues: ["events harus array"] };
  if (events.length > o.maxEvents) issues.push(`events ${events.length} melebihi maxEvents ${o.maxEvents}`);
  let prevHash = o.genesis;
  let firstStamp = null;
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    const expectedSeq = i + 1;
    if (!e || typeof e !== "object" || Array.isArray(e)) {
      issues.push(`event #${expectedSeq} invalid`);
      prevHash = "";
      continue;
    }
    const seq = Number(e.seq);
    if (!Number.isInteger(seq) || seq !== expectedSeq) issues.push(`seq ${e.seq} tidak berurutan (harus ${expectedSeq})`);
    const expectedId = auditId(expectedSeq);
    if (e.id !== expectedId) issues.push(`id ${e.id} tidak cocok (harus ${expectedId})`);
    if (!isKnownKind(e.kind)) issues.push(`kind invalid: ${e.kind}`);
    if (typeof e.target !== "string" || !e.target.trim()) issues.push(`target kosong di seq ${expectedSeq}`);
    if (typeof e.author !== "string" || !e.author.trim()) issues.push(`author kosong di seq ${expectedSeq}`);
    if (typeof e.stamp !== "string" || !e.stamp) issues.push(`stamp kosong di seq ${expectedSeq}`);
    else if (firstStamp === null) firstStamp = e.stamp;
    else if (e.stamp !== firstStamp) issues.push(`stamp tidak konsisten di seq ${expectedSeq}`);
    if (e.hashPrev !== prevHash) issues.push(`hashPrev tidak cocok di seq ${expectedSeq} (harus ${prevHash})`);
    const expectedHash = auditHash(
      {
        seq: e.seq,
        id: e.id,
        kind: e.kind,
        target: e.target,
        author: e.author,
        note: e.note,
        stamp: e.stamp,
        hashPrev: e.hashPrev,
      },
      o
    );
    const hashOk = typeof e.hash === "string" && new RegExp(`^[0-9a-f]{${o.hashLen}}$`).test(e.hash);
    if (!hashOk || e.hash !== expectedHash) issues.push(`hash tidak cocok di seq ${expectedSeq}`);
    prevHash = typeof e.hash === "string" ? e.hash : "";
  }
  return { ok: issues.length === 0, issues };
}

export function auditSummary(events, opts = {}) {
  const o = resolveOpts(opts);
  const kinds = {};
  for (const k of REVIEW_AUDIT_KINDS) kinds[k] = 0;
  if (!Array.isArray(events)) {
    return { ok: false, events: 0, kinds, firstSeq: 0, lastSeq: 0, hash: o.genesis, chainOk: false };
  }
  for (const e of events) {
    if (e && typeof e === "object" && isKnownKind(e.kind)) kinds[e.kind] += 1;
  }
  const validation = validateReviewAudit(events, opts);
  const chainOk = validation.ok;
  if (!events.length) {
    return { ok: chainOk, events: 0, kinds, firstSeq: 0, lastSeq: 0, hash: o.genesis, chainOk };
  }
  const firstSeq = Number.isInteger(Number(events[0]?.seq)) ? Number(events[0].seq) : 0;
  const lastSeq = Number.isInteger(Number(events[events.length - 1]?.seq)) ? Number(events[events.length - 1].seq) : 0;
  const lastHash = typeof events[events.length - 1]?.hash === "string" && events[events.length - 1].hash ? events[events.length - 1].hash : o.genesis;
  return { ok: chainOk, events: events.length, kinds, firstSeq, lastSeq, hash: lastHash, chainOk };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function auditToCSV(events, opts = {}) {
  if (!Array.isArray(events)) throw new Error("events harus array");
  const sorted = events.slice().sort((a, b) => {
    const sa = Number(a?.seq) || 0;
    const sb = Number(b?.seq) || 0;
    return sa - sb;
  });
  const lines = ["seq,id,kind,target,author,note,hash_prev,hash"];
  for (const e of sorted) {
    lines.push(
      [e?.seq ?? "", e?.id ?? "", e?.kind ?? "", e?.target ?? "", e?.author ?? "", e?.note ?? "", e?.hashPrev ?? "", e?.hash ?? ""]
        .map(csvCell)
        .join(",")
    );
  }
  return lines.join("\n");
}
