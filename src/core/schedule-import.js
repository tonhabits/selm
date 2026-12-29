import { inflateRawSync } from "node:zlib";

export const IMPORT_KINDS = ["mspdi-xml", "csv", "xlsx"];

const HEADER_ALIASES = {
  key: ["id", "uid", "key"],
  name: ["name", "task name", "task", "nama", "task_name"],
  start: ["start", "mulai", "start date", "start_date"],
  finish: ["finish", "end", "selesai", "finish date", "end date", "finish_date", "end_date"],
  cost: ["cost", "harga", "biaya"],
  percentComplete: ["percentcomplete", "percent complete", "percent_complete", "progress", "progres", "% complete", "%complete"],
};

function round3(v) {
  return Math.round((Number(v) || 0) * 1000) / 1000;
}

function decodeXml(s) {
  return String(s ?? "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function normHeader(h) {
  return String(h ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

function mapHeaders(cells) {
  const map = {};
  cells.forEach((raw, i) => {
    const h = normHeader(raw);
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (map[field] === undefined && aliases.includes(h)) map[field] = i;
    }
  });
  return map;
}

function parseDateUTC(dateStr) {
  const m = String(dateStr ?? "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  const ms = Date.UTC(y, mo - 1, d);
  if (!Number.isFinite(ms)) return null;
  const dt = new Date(ms);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return ms;
}

function addDays(dateStr, days) {
  const base = parseDateUTC(dateStr);
  if (base === null) return dateStr;
  const dt = new Date(base + Math.round(Number(days) || 0) * 86400000);
  return dt.toISOString().slice(0, 10);
}

function dayOf(dateStr, startDate) {
  const d = parseDateUTC(dateStr);
  const s = parseDateUTC(startDate);
  if (d === null || s === null) return null;
  return Math.floor((d - s) / 86400000);
}

function makeRow({ key, name, start, finish, cost, percentComplete, startDate }) {
  const cleanName = decodeXml(String(name ?? "").trim());
  if (!cleanName) return null;
  const sd = dayOf(start, startDate);
  const fd = dayOf(finish, startDate);
  const pctRaw = percentComplete === undefined || percentComplete === null || percentComplete === "" ? undefined : Number(percentComplete);
  const pct = Number.isFinite(pctRaw) ? Math.max(0, Math.min(100, pctRaw)) : undefined;
  const costNum = Number(cost);
  const row = {
    key: key === undefined || key === null || String(key).trim() === "" ? null : String(key).trim(),
    name: cleanName,
    start: start === undefined || start === null ? null : String(start).trim(),
    finish: finish === undefined || finish === null ? null : String(finish).trim(),
    cost: Number.isFinite(costNum) ? costNum : 0,
    percentComplete: pct,
    progress: pct === undefined ? undefined : round3(pct / 100),
  };
  if (sd === null || fd === null) {
    row.startDay = null;
    row.endDay = null;
    row.durationDays = 0;
    row.skipped = true;
    row.reason = "Invalid or missing start/finish date";
    return row;
  }
  const startDay = Math.max(0, sd);
  const endDay = Math.max(startDay + 1, fd + 1);
  row.startDay = startDay;
  row.endDay = endDay;
  row.durationDays = endDay - startDay;
  return row;
}

function tagValue(block, tag) {
  const m = block.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "i"));
  return m ? decodeXml(m[1].trim()) : undefined;
}

function parseMspdi(content, { startDate }) {
  const xml = String(content ?? "");
  const blocks = [...xml.matchAll(/<Task(?:\s[^>]*)?>([\s\S]*?)<\/Task>/gi)].map((m) => m[1]);
  const rows = [];
  for (const block of blocks) {
    const summary = tagValue(block, "Summary");
    if (summary === "1" || String(summary).toLowerCase() === "true") continue;
    const name = tagValue(block, "Name");
    if (!name) continue;
    const row = makeRow({
      key: tagValue(block, "UID"),
      name,
      start: tagValue(block, "Start"),
      finish: tagValue(block, "Finish"),
      cost: tagValue(block, "Cost"),
      percentComplete: tagValue(block, "PercentComplete"),
      startDate,
    });
    if (row) rows.push(row);
  }
  return rows;
}

function detectDelimiter(text) {
  const firstLine = String(text).split(/\r?\n/).find((l) => l.trim() !== "") || "";
  if (firstLine.includes("\t")) return "\t";
  if (firstLine.includes(";")) return ";";
  return ",";
}

function parseDelimited(text, delimiter) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  const s = String(text ?? "");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else { inQuotes = false; }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field); field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      row.push(field); field = "";
      rows.push(row); row = [];
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  return rows;
}

function rowsFromGrid(grid, { startDate }) {
  const nonEmpty = grid.filter((r) => r.some((c) => String(c ?? "").trim() !== ""));
  if (!nonEmpty.length) return [];
  const header = nonEmpty[0];
  const map = mapHeaders(header);
  if (map.name === undefined || map.start === undefined || map.finish === undefined) {
    throw new Error("Import header must include name, start, and finish columns");
  }
  const out = [];
  for (const r of nonEmpty.slice(1)) {
    const pick = (field) => (map[field] === undefined ? undefined : r[map[field]]);
    const row = makeRow({
      key: pick("key"),
      name: pick("name"),
      start: pick("start"),
      finish: pick("finish"),
      cost: pick("cost"),
      percentComplete: pick("percentComplete"),
      startDate,
    });
    if (row) out.push(row);
  }
  return out;
}

function parseCsv(content, { startDate }) {
  const delimiter = detectDelimiter(content);
  return rowsFromGrid(parseDelimited(content, delimiter), { startDate });
}

function findEocd(buf) {
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) return i;
  }
  return -1;
}

function unzipEntries(buf) {
  const eocd = findEocd(buf);
  if (eocd < 0) throw new Error("Invalid XLSX file: missing ZIP end of central directory");
  const count = buf.readUInt16LE(eocd + 10);
  let offset = buf.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (offset + 46 > buf.length || buf.readUInt32LE(offset) !== 0x02014b50) throw new Error("Invalid XLSX ZIP central directory");
    const method = buf.readUInt16LE(offset + 10);
    const compSize = buf.readUInt32LE(offset + 20);
    const nameLen = buf.readUInt16LE(offset + 28);
    const extraLen = buf.readUInt16LE(offset + 30);
    const commentLen = buf.readUInt16LE(offset + 32);
    const localOffset = buf.readUInt32LE(offset + 42);
    const name = buf.slice(offset + 46, offset + 46 + nameLen).toString("utf8");
    offset += 46 + nameLen + extraLen + commentLen;
    if (!name.endsWith(".xml") && !name.endsWith(".rels")) continue;
    if (localOffset + 30 > buf.length || buf.readUInt32LE(localOffset) !== 0x04034b50) continue;
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lNameLen + lExtraLen;
    const compressed = buf.slice(dataStart, dataStart + compSize);
    let data;
    if (method === 0) data = compressed;
    else if (method === 8) data = inflateRawSync(compressed);
    else continue;
    entries.set(name, data.toString("utf8"));
  }
  return entries;
}

function colIndexFromRef(ref) {
  const letters = String(ref || "").match(/^[A-Z]+/i);
  if (!letters) return null;
  let n = 0;
  for (const ch of letters[0].toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function xmlUnescapeText(s) {
  return decodeXml(String(s ?? "").replace(/<[^>]+>/g, ""));
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const items = [];
  for (const m of xml.matchAll(/<si(?:\s[^>]*)?>([\s\S]*?)<\/si>/gi)) {
    const texts = [...m[1].matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi)].map((t) => decodeXml(t[1]));
    items.push(texts.join(""));
  }
  return items;
}

function parseSheetRows(xml, sharedStrings) {
  const grid = [];
  for (const rowMatch of xml.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/gi)) {
    const rowXml = rowMatch[1];
    const cells = [];
    let autoIndex = 0;
    for (const cMatch of rowXml.matchAll(/<c([^>]*)>([\s\S]*?)<\/c>/gi)) {
      const attrs = cMatch[1];
      const inner = cMatch[2];
      const refMatch = attrs.match(/\br="([A-Z]+\d+)"/i);
      const idx = refMatch ? colIndexFromRef(refMatch[1]) : autoIndex;
      const typeMatch = attrs.match(/\bt="([^"]+)"/i);
      const type = typeMatch ? typeMatch[1] : "";
      let value = "";
      if (type === "inlineStr") {
        const texts = [...inner.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/gi)].map((t) => decodeXml(t[1]));
        value = texts.join("");
      } else {
        const vMatch = inner.match(/<v(?:\s[^>]*)?>([\s\S]*?)<\/v>/i);
        const raw = vMatch ? decodeXml(vMatch[1]) : "";
        if (type === "s") {
          const si = Number(raw);
          value = Number.isInteger(si) && sharedStrings[si] !== undefined ? sharedStrings[si] : "";
        } else {
          value = raw;
        }
      }
      if (idx !== null) cells[idx] = value;
      autoIndex = (idx !== null ? idx : autoIndex) + 1;
    }
    grid.push(Array.from(cells, (v) => (v === undefined ? "" : v)));
  }
  return grid;
}

function parseXlsx(content, { startDate }) {
  let buf;
  if (Buffer.isBuffer(content)) buf = content;
  else if (content instanceof Uint8Array) buf = Buffer.from(content);
  else {
    const clean = String(content ?? "").replace(/^data:[^,]*,/, "").replace(/\s+/g, "");
    if (!clean) throw new Error("Empty XLSX content");
    buf = Buffer.from(clean, "base64");
  }
  if (buf.length < 4 || buf.readUInt32LE(0) !== 0x04034b50) throw new Error("Invalid XLSX file: not a ZIP archive");
  const entries = unzipEntries(buf);
  const sheetXml = entries.get("xl/worksheets/sheet1.xml");
  if (!sheetXml) throw new Error("Invalid XLSX file: xl/worksheets/sheet1.xml not found");
  const shared = parseSharedStrings(entries.get("xl/sharedStrings.xml") || "");
  const grid = parseSheetRows(sheetXml, shared);
  return rowsFromGrid(grid, { startDate });
}

export function parseImport(kind, content, { startDate = "2026-01-05" } = {}) {
  const k = String(kind ?? "").trim().toLowerCase();
  if (!IMPORT_KINDS.includes(k)) throw new Error(`Unknown import kind: ${kind}`);
  if (content === undefined || content === null || (typeof content === "string" && content.trim() === "")) {
    throw new Error("Empty import content");
  }
  let rows;
  if (k === "mspdi-xml") rows = parseMspdi(content, { startDate });
  else if (k === "csv") rows = parseCsv(content, { startDate });
  else rows = parseXlsx(content, { startDate });
  if (!rows.length) throw new Error("No valid tasks found in import");
  return rows;
}

export function applyImport(target, rows, opts = {}) {
  const dryRun = opts.dryRun === true;
  const extendDuration = opts.extendDuration !== false;
  const rt = target && target.project && typeof target.ensureSchedule === "function" ? target : null;
  let schedule = rt ? rt.ensureSchedule() : target;
  const project = rt ? rt.project : null;
  const elements = [...(schedule?.elements || [])];
  const list = Array.isArray(rows) ? rows : [];
  const validRows = list.filter((r) => !r.skipped && Number.isFinite(r.startDay) && Number.isFinite(r.endDay));
  const maxEnd = validRows.reduce((m, r) => Math.max(m, r.endDay), 0);
  const fromDuration = schedule?.durationDays ?? 0;
  const willExtend = extendDuration && maxEnd > fromDuration;
  const targetDuration = willExtend ? maxEnd : fromDuration;
  const scheduleOverrides = rt ? (project.scheduleOverrides || (project.scheduleOverrides = {})) : (target.scheduleOverrides || (target.scheduleOverrides = {}));
  const evmOverrides = rt ? (project.evmOverrides || (project.evmOverrides = {})) : (target.evmOverrides || (target.evmOverrides = {}));
  const external = rt ? (project.externalActivities || (project.externalActivities = [])) : (target.externalActivities || (target.externalActivities = []));
  const usedIds = new Set();
  const activities = [];
  let matched = 0;
  let added = 0;
  let skipped = 0;
  let sumFileCost = 0;
  let sumMatchedCost = 0;
  let extSeq = external.length;
  const writes = [];

  for (const row of list) {
    if (row.skipped || !Number.isFinite(row.startDay) || !Number.isFinite(row.endDay)) {
      skipped++;
      activities.push({ key: row.key ?? null, name: row.name || "", status: "skipped", reason: row.reason || "Invalid start/finish date" });
      continue;
    }
    sumFileCost += Number.isFinite(row.cost) ? row.cost : 0;
    let el = null;
    if (row.key !== null && row.key !== undefined) {
      el = elements.find((e) => e.id === row.key && !usedIds.has(e.id)) || null;
    }
    if (!el && row.name) {
      const norm = String(row.name).trim().toLowerCase();
      el = elements.find((e) => !usedIds.has(e.id) && String(e.name ?? "").trim().toLowerCase() === norm) || null;
    }
    if (el) {
      usedIds.add(el.id);
      matched++;
      const start = Math.max(0, Math.min(targetDuration - 1, Math.round(row.startDay)));
      const end = Math.max(start + 1, Math.min(targetDuration, Math.round(row.endDay)));
      const progress = row.progress !== undefined ? Math.max(0, Math.min(1, Number(row.progress))) : undefined;
      const schedEl = schedule?.elements?.find((e) => e.id === el.id);
      sumMatchedCost += Number(schedEl?.cost ?? el.cost ?? 0);
      writes.push({ id: el.id, start, end, progress });
      activities.push({
        key: row.key ?? null,
        name: row.name,
        status: "matched",
        id: el.id,
        startDay: start,
        endDay: end,
        progress: progress !== undefined ? round3(progress) : undefined,
      });
    } else {
      extSeq++;
      added++;
      const start = Math.max(0, Math.round(row.startDay));
      const end = Math.max(start + 1, Math.round(row.endDay));
      const ext = {
        id: `ext_${extSeq}`,
        type: "external",
        name: row.name,
        phase: opts.defaultPhase || "fitout",
        startDay: start,
        endDay: end,
        cost: Number.isFinite(row.cost) ? row.cost : 0,
        progress: row.progress !== undefined ? Math.max(0, Math.min(1, Number(row.progress))) : 0,
      };
      if (!dryRun) external.push(ext);
      activities.push({
        key: row.key ?? null,
        name: row.name,
        status: "added",
        id: ext.id,
        startDay: start,
        endDay: end,
        progress: ext.progress,
      });
    }
  }

  if (!dryRun) {
    for (const w of writes) {
      scheduleOverrides[w.id] = { startDay: w.start, endDay: w.end };
      if (w.progress !== undefined) {
        evmOverrides[w.id] = { ...(evmOverrides[w.id] || {}), progress: round3(w.progress) };
      }
    }
    if (willExtend) {
      if (rt) {
        rt.rebuildSchedule({ durationDays: targetDuration });
        schedule = rt.ensureSchedule();
      } else if (schedule) {
        schedule.durationDays = targetDuration;
        schedule.endDate = addDays(schedule.startDate || "2026-01-05", targetDuration);
      }
    } else if (rt) {
      rt.rebuildSchedule({ durationDays: targetDuration });
      schedule = rt.ensureSchedule();
    }
  }

  const report = {
    kind: opts.kind || null,
    rows: list.length,
    matched,
    added,
    skipped,
    extendedDuration: willExtend ? { from: fromDuration, to: targetDuration } : null,
    costDelta: round3(sumFileCost - sumMatchedCost),
    activities,
  };
  return { report, schedule };
}

export function scheduleTemplateCSV(schedule, limit = 5) {
  const s = schedule || {};
  const startDate = s.startDate || "2026-01-05";
  const rows = ["id,name,start,finish,cost,percentcomplete"];
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  for (const el of (s.elements || []).slice(0, limit)) {
    const start = addDays(startDate, el.startDay || 0);
    const finish = addDays(startDate, Math.max(0, (el.endDay || 1) - 1));
    rows.push([el.id, el.name, start, finish, Math.round(Number(el.cost) || 0), Math.round((Number(el.progress) || 0) * 100)].map(q).join(","));
  }
  return rows.join("\n");
}
