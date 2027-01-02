// Community feedback inbox — anyone can file a report from the app, CLI or issue tracker;
// entries land in one JSON inbox the owner can read, filter and export as Markdown.
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { DESIGN_STAMP } from "./design-graph.js";

export const FEEDBACK_VERSION = 1;
export const FEEDBACK_KINDS = ["bug", "idea", "question", "praise"];
export const FEEDBACK_STATUSES = ["new", "triaged", "resolved", "closed"];
export const FEEDBACK_SEVERITIES = ["low", "medium", "high"];
export const FEEDBACK_LIMITS = {
  messageMin: 3,
  messageMax: 4000,
  contactMax: 200,
  routeMax: 300,
  noteMax: 1000,
  contextMax: 600,
};

let queue = Promise.resolve();

function clean(value, max) {
  if (value === undefined || value === null) return "";
  return String(value)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function oneOf(value, allowed, fallback) {
  const v = String(value || "").trim().toLowerCase();
  return allowed.includes(v) ? v : fallback;
}

function nextId(now, parts) {
  const digest = createHash("sha256").update(JSON.stringify(parts)).digest("hex").slice(0, 8);
  return `fb_${now.toString(36)}_${digest}`;
}

export function feedbackFile(dataDir) {
  return join(dataDir, "feedback", "inbox.json");
}

/** Validate and normalise one raw feedback submission. */
export function createFeedbackEntry(input = {}, meta = {}) {
  const errors = [];
  const kind = oneOf(input.kind, FEEDBACK_KINDS, "idea");
  const severity = oneOf(input.severity, FEEDBACK_SEVERITIES, "medium");
  const message = clean(input.message ?? input.text, FEEDBACK_LIMITS.messageMax);
  if (message.length < FEEDBACK_LIMITS.messageMin) {
    errors.push(`message must be at least ${FEEDBACK_LIMITS.messageMin} characters`);
  }
  const context = {};
  if (input.context && typeof input.context === "object") {
    for (const [k, v] of Object.entries(input.context).slice(0, 12)) {
      const key = clean(k, 40);
      if (!key) continue;
      context[key] = typeof v === "number" || typeof v === "boolean" ? v : clean(v, FEEDBACK_LIMITS.contextMax);
    }
  }
  if (errors.length) return { ok: false, errors };
  const now = meta.now !== undefined && Number.isFinite(Number(meta.now)) ? Number(meta.now) : Date.parse(DESIGN_STAMP);
  const entry = {
    id: nextId(now, [kind, severity, message, input.contact || "", input.route || "", meta.project || input.project || ""]),
    createdAt: new Date(now).toISOString(),
    status: "new",
    kind,
    severity,
    message,
    contact: clean(input.contact, FEEDBACK_LIMITS.contactMax),
    route: clean(input.route, FEEDBACK_LIMITS.routeMax),
    source: oneOf(input.source, ["app", "cli", "api", "issue"], "api"),
    edition: clean(meta.edition || input.edition, 80),
    project: clean(meta.project || input.project, 120),
    userAgent: clean(meta.userAgent || input.userAgent, 300),
    context: Object.keys(context).length ? context : undefined,
    notes: [],
  };
  return { ok: true, entry };
}

async function readInbox(dataDir) {
  try {
    const raw = await readFile(feedbackFile(dataDir), "utf8");
    const doc = JSON.parse(raw);
    if (!doc || !Array.isArray(doc.items)) return { version: FEEDBACK_VERSION, items: [] };
    return { version: doc.version || FEEDBACK_VERSION, items: doc.items };
  } catch (e) {
    if (e && e.code === "ENOENT") return { version: FEEDBACK_VERSION, items: [] };
    throw e;
  }
}

async function writeInbox(dataDir, doc, stamp = DESIGN_STAMP) {
  const file = feedbackFile(dataDir);
  await mkdir(join(dataDir, "feedback"), { recursive: true });
  const tmp = `${file}.${process.pid}.tmp`;
  await writeFile(tmp, JSON.stringify({ version: FEEDBACK_VERSION, updatedAt: stamp, items: doc.items }, null, 2));
  await rename(tmp, file);
}

function serialised(fn) {
  const run = queue.then(fn, fn);
  queue = run.catch(() => {});
  return run;
}

export async function addFeedback(dataDir, input, meta = {}) {
  const made = createFeedbackEntry(input, meta);
  if (!made.ok) return made;
  return serialised(async () => {
    const doc = await readInbox(dataDir);
    doc.items.unshift(made.entry);
    await writeInbox(dataDir, doc, made.entry.createdAt);
    return { ok: true, entry: made.entry };
  });
}

export async function listFeedback(dataDir, { status = "", kind = "", limit = 0 } = {}) {
  const doc = await readInbox(dataDir);
  let items = doc.items;
  if (status) items = items.filter((it) => it.status === status);
  if (kind) items = items.filter((it) => it.kind === kind);
  if (limit > 0) items = items.slice(0, limit);
  return items;
}

export async function updateFeedbackStatus(dataDir, id, status, note = "") {
  const next = oneOf(status, FEEDBACK_STATUSES, "");
  if (!next) return { ok: false, error: `status must be one of ${FEEDBACK_STATUSES.join(", ")}` };
  return serialised(async () => {
    const doc = await readInbox(dataDir);
    const item = doc.items.find((it) => it.id === id);
    if (!item) return { ok: false, error: `feedback ${id} not found` };
    item.status = next;
    item.updatedAt = DESIGN_STAMP;
    const text = clean(note, FEEDBACK_LIMITS.noteMax);
    if (text) (item.notes ||= []).push({ at: item.updatedAt, text });
    await writeInbox(dataDir, doc);
    return { ok: true, item };
  });
}

export function feedbackStats(items = []) {
  const byStatus = Object.fromEntries(FEEDBACK_STATUSES.map((s) => [s, 0]));
  const byKind = Object.fromEntries(FEEDBACK_KINDS.map((k) => [k, 0]));
  for (const it of items) {
    if (it.status in byStatus) byStatus[it.status] += 1;
    if (it.kind in byKind) byKind[it.kind] += 1;
  }
  return { total: items.length, byStatus, byKind, latest: items[0]?.createdAt || null };
}

export function feedbackToMarkdown(items = [], title = "SELM community feedback inbox") {
  const stats = feedbackStats(items);
  const lines = [
    `# ${title}`,
    "",
    `Total: **${stats.total}** · new ${stats.byStatus.new} · triaged ${stats.byStatus.triaged} · resolved ${stats.byStatus.resolved} · closed ${stats.byStatus.closed}`,
    "",
  ];
  if (!items.length) lines.push("_No feedback yet._", "");
  for (const it of items) {
    lines.push(`## ${it.id} — ${it.kind}/${it.severity} · ${it.status}`);
    lines.push(`- **When:** ${it.createdAt}`);
    if (it.project) lines.push(`- **Project:** ${it.project}`);
    if (it.route) lines.push(`- **Route:** \`${it.route}\``);
    if (it.contact) lines.push(`- **Contact:** ${it.contact}`);
    lines.push("", it.message, "");
    if (it.notes?.length) {
      for (const n of it.notes) lines.push(`- note (${n.at}): ${n.text}`);
      lines.push("");
    }
  }
  return lines.join("\n");
}

export function feedbackToCSV(items = []) {
  const cell = (v) => {
    const t = String(v ?? "");
    return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  };
  const head = ["id", "createdAt", "status", "kind", "severity", "contact", "route", "project", "edition", "message"];
  const rows = items.map((it) => [it.id, it.createdAt, it.status, it.kind, it.severity, it.contact || "", it.route || "", it.project || "", it.edition || "", it.message].map(cell).join(","));
  return [head.join(","), ...rows].join("\n") + "\n";
}
