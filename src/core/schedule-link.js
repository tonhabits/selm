import { sha256Hex, stableStringify } from "./ids-lite.js";

export const SCHEDULE_LINK_DEFAULTS = Object.freeze({ hashLen: 12, maxLinks: 500, defaultLagDays: 0 });

export const SCHEDULE_LINK_HONESTY_NOTES = Object.freeze([
  "link manual/tabel deterministik, bukan CPM/resource leveling",
  "hanya menerapkan start/end day ke aktivitas elemen (tidak mengubah biaya/volume)",
  "bukan animasi/simulasi 4D hosted",
]);

function roundInt(value, fallback) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

function normalizeLink(raw, opts = {}) {
  if (!raw || typeof raw !== "object") throw new Error("link harus objek");
  const id = String(raw.id ?? "").trim();
  if (!id) throw new Error("link id kosong");
  const activityId = String(raw.activityId ?? "").trim();
  if (!activityId) throw new Error("activityId kosong untuk link " + id);
  if (!Array.isArray(raw.elementIds)) throw new Error("elementIds harus array untuk link " + id);
  const elementIds = [...new Set(raw.elementIds.map((e) => String(e ?? "").trim()).filter(Boolean))].sort();
  if (elementIds.length === 0) throw new Error("elementIds kosong untuk link " + id);
  const startDay = roundInt(raw.startDay, NaN);
  const endDay = roundInt(raw.endDay, NaN);
  if (!Number.isFinite(startDay) || startDay < 0) throw new Error("startDay < 0 untuk link " + id);
  if (!Number.isFinite(endDay) || endDay <= startDay) throw new Error("endDay <= startDay untuk link " + id);
  const lagDays = raw.lagDays === undefined ? roundInt(opts.defaultLagDays, SCHEDULE_LINK_DEFAULTS.defaultLagDays) : roundInt(raw.lagDays, 0);
  const source = raw.source === "import" ? "import" : "manual";
  return { id, activityId, elementIds, startDay, endDay, lagDays, source };
}

export function normalizeLinks(links, opts = {}) {
  if (!Array.isArray(links)) throw new Error("links harus array");
  return links.map((l) => normalizeLink(l, opts)).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

function scheduleElements(schedule) {
  return Array.isArray(schedule?.elements) ? schedule.elements : [];
}

function canonicalHash(schedule, norm, opts = {}) {
  const byId = new Map(scheduleElements(schedule).map((e) => [e.id, e]));
  const linked = [];
  for (const l of norm) {
    for (const elementId of l.elementIds) {
      const el = byId.get(elementId);
      linked.push({
        linkId: l.id,
        activityId: l.activityId,
        elementId,
        present: Boolean(el),
        startDay: el ? el.startDay : null,
        endDay: el ? el.endDay : null,
      });
    }
  }
  const payload = {
    startDate: schedule?.startDate ?? null,
    durationDays: schedule?.durationDays ?? null,
    links: norm,
    linked,
  };
  const hashLen = roundInt(opts.hashLen, SCHEDULE_LINK_DEFAULTS.hashLen);
  return sha256Hex(stableStringify(payload)).slice(0, hashLen);
}

export function scheduleLinkSummary(schedule, links, opts = {}) {
  const norm = normalizeLinks(links, opts);
  const elements = scheduleElements(schedule);
  const elementIds = new Set(elements.map((e) => e.id));
  const activityIds = new Set(norm.map((l) => l.activityId));
  const linkedElementSet = new Set();
  for (const l of norm) {
    for (const eid of l.elementIds) {
      if (elementIds.has(eid)) linkedElementSet.add(eid);
    }
  }
  const externalLinked = [...activityIds].filter((id) => !elementIds.has(id)).length;
  const startDay = norm.length ? Math.min(...norm.map((l) => l.startDay)) : 0;
  const endDay = norm.length ? Math.max(...norm.map((l) => l.endDay)) : 0;
  const hash = canonicalHash(schedule, norm, opts);
  const issues = validateNormalized(schedule, norm, opts);
  return {
    ok: issues.length === 0,
    links: norm.length,
    linkedActivities: activityIds.size,
    linkedElements: linkedElementSet.size,
    unlinkedElements: elements.length - linkedElementSet.size,
    externalLinked,
    startDay,
    endDay,
    hash,
  };
}

export function applyScheduleLinks(schedule, links, opts = {}) {
  const norm = normalizeLinks(links, opts);
  const durationDays = roundInt(schedule?.durationDays, 120);
  const out = {
    ...schedule,
    elements: scheduleElements(schedule).map((e) => ({ ...e })),
  };
  const byId = new Map(out.elements.map((e) => [e.id, e]));
  const applied = [];
  const skipped = [];
  for (const l of norm) {
    const lag = l.lagDays || 0;
    for (const elementId of l.elementIds) {
      const el = byId.get(elementId);
      if (!el) {
        skipped.push({ linkId: l.id, activityId: l.activityId, elementId });
        continue;
      }
      const start = Math.max(0, Math.min(Math.max(0, durationDays - 1), Math.round(l.startDay + lag)));
      const end = Math.max(start + 1, Math.min(durationDays, Math.round(l.endDay + lag)));
      el.startDay = start;
      el.endDay = end;
      applied.push({ activityId: l.activityId, elementId, startDay: start, endDay: end });
    }
  }
  return { schedule: out, applied, skipped };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function scheduleLinkToCSV(schedule, links, opts = {}) {
  const norm = normalizeLinks(links, opts);
  const ids = new Set(scheduleElements(schedule).map((e) => e.id));
  const lines = ["link,activity,element,start_day,end_day,lag_days,status"];
  for (const l of norm) {
    for (const elementId of l.elementIds) {
      const status = ids.has(elementId) ? "linked" : "unlinked";
      lines.push([
        csvCell(l.id), csvCell(l.activityId), csvCell(elementId),
        l.startDay, l.endDay, l.lagDays, status,
      ].join(","));
    }
  }
  return lines.join("\n");
}

function validateNormalized(schedule, norm, opts = {}) {
  const issues = [];
  const maxLinks = roundInt(opts.maxLinks, SCHEDULE_LINK_DEFAULTS.maxLinks);
  if (norm.length > maxLinks) issues.push("links " + norm.length + " > maxLinks " + maxLinks);
  const seen = new Set();
  for (const l of norm) {
    if (!l.id) issues.push("id link kosong");
    else if (seen.has(l.id)) issues.push("id link duplikat: " + l.id);
    else seen.add(l.id);
    if (!l.activityId) issues.push("activityId kosong untuk link " + l.id);
    if (!Array.isArray(l.elementIds) || l.elementIds.length === 0) issues.push("elementIds kosong untuk link " + l.id);
    if (!(l.endDay > l.startDay)) issues.push("endDay <= startDay untuk link " + l.id);
    if (!(l.startDay >= 0)) issues.push("startDay < 0 untuk link " + l.id);
  }
  const hashLen = roundInt(opts.hashLen, SCHEDULE_LINK_DEFAULTS.hashLen);
  const hash = canonicalHash(schedule, norm, opts);
  if (!new RegExp("^[0-9a-f]{" + hashLen + "}$").test(hash)) issues.push("hash " + hashLen + " hex tidak valid");
  return issues;
}

export function validateScheduleLinks(schedule, links, opts = {}) {
  if (!Array.isArray(links)) return { ok: false, issues: ["links harus array"] };
  const issues = [];
  const seen = new Set();
  const maxLinks = roundInt(opts.maxLinks, SCHEDULE_LINK_DEFAULTS.maxLinks);
  if (links.length > maxLinks) issues.push("links " + links.length + " > maxLinks " + maxLinks);
  const clean = [];
  for (let i = 0; i < links.length; i++) {
    const raw = links[i];
    if (!raw || typeof raw !== "object") {
      issues.push("link[" + i + "] harus objek");
      continue;
    }
    const id = String(raw.id ?? "").trim();
    const activityId = String(raw.activityId ?? "").trim();
    const ids = Array.isArray(raw.elementIds) ? raw.elementIds.map((e) => String(e ?? "").trim()).filter(Boolean) : [];
    const startDay = roundInt(raw.startDay, NaN);
    const endDay = roundInt(raw.endDay, NaN);
    if (!id) issues.push("link[" + i + "]: id kosong");
    else if (seen.has(id)) issues.push("id link duplikat: " + id);
    else seen.add(id);
    if (!activityId) issues.push("link " + (id || i) + ": activityId kosong");
    if (ids.length === 0) issues.push("link " + (id || i) + ": elementIds kosong");
    if (!Number.isFinite(startDay) || startDay < 0) issues.push("link " + (id || i) + ": startDay < 0");
    if (!Number.isFinite(endDay) || !(endDay > startDay)) issues.push("link " + (id || i) + ": endDay <= startDay");
    if (id && activityId && ids.length > 0 && Number.isFinite(startDay) && startDay >= 0 && Number.isFinite(endDay) && endDay > startDay) {
      clean.push(raw);
    }
  }
  if (clean.length === links.length) {
    try {
      const norm = normalizeLinks(links, opts);
      const hashLen = roundInt(opts.hashLen, SCHEDULE_LINK_DEFAULTS.hashLen);
      const hash = canonicalHash(schedule, norm, opts);
      if (!new RegExp("^[0-9a-f]{" + hashLen + "}$").test(hash)) issues.push("hash " + hashLen + " hex tidak valid");
    } catch (err) {
      issues.push(err.message);
    }
  }
  return { ok: issues.length === 0, issues };
}
