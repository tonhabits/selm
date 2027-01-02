import { DESIGN_STAMP } from "./design-graph.js";

export const SHEET_IDS = ["A-001", "A-101", "A-102", "A-103", "A-201", "A-202", "A-301", "A-302", "A-401", "A-402"];

export const REVIEW_STATUSES = ["pending", "agreed", "cleared"];

const entry = (id, raw) => {
  const src = raw && typeof raw === "object" ? raw : {};
  const status = REVIEW_STATUSES.includes(src.status) ? src.status : "pending";
  return {
    id,
    status,
    note: typeof src.note === "string" ? src.note : "",
    updatedAt: typeof src.updatedAt === "string" ? src.updatedAt : null,
  };
};

export function normalizeReview(map) {
  const src = map && typeof map === "object" ? map : {};
  const out = {};
  for (const id of SHEET_IDS) out[id] = entry(id, src[id]);
  return out;
}

export function setSheetReview(review, id, { status, note } = {}) {
  if (!SHEET_IDS.includes(id)) throw new Error(`Unknown sheet id: ${id}`);
  if (!REVIEW_STATUSES.includes(status)) throw new Error(`Invalid review status: ${status}`);
  const next = normalizeReview(review);
  const prev = next[id];
  next[id] = {
    id,
    status,
    note: note !== undefined ? String(note) : prev.note,
    updatedAt: DESIGN_STAMP,
  };
  return next;
}

export function reviewSummary(review) {
  const r = normalizeReview(review);
  let pending = 0, agreed = 0, cleared = 0;
  for (const id of SHEET_IDS) {
    const s = r[id].status;
    if (s === "agreed") agreed++;
    else if (s === "cleared") cleared++;
    else pending++;
  }
  return { total: SHEET_IDS.length, pending, agreed, cleared, complete: pending === 0 };
}

export function sheetReviewToCSV(review) {
  const r = normalizeReview(review);
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = ["sheet_id,status,note,updated_at"];
  for (const id of SHEET_IDS) {
    const row = r[id];
    lines.push([id, row.status, row.note, row.updatedAt || ""].map(q).join(","));
  }
  return lines.join("\n");
}
