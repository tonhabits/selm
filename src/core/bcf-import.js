import { sha256Hex, stableStringify } from "./ids-lite.js";

export const BCF_IMPORT_DEFAULTS = Object.freeze({
  hashLen: 12,
  maxTopics: 200,
  maxComments: 500,
  maxBytes: 5_000_000,
  maxEntries: 1000,
  stamp: "1970-01-01T00:00:00",
});

export const BCF_IMPORT_HONESTY_NOTES = Object.freeze([
  "Hanya zip store-only: bcf.version, markup.bcf dan viewpoint.bcfv teks; tanpa snapshot PNG/bitmap, DocumentReference, atau federasi IFC",
  "Komentar dibaca datar tanpa threading dan tanpa status workflow BCF penuh",
  "Bukan BCF API server/cloud sync dan tidak menulis balik berkas .bcf",
]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function numOr(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export const BCF_VERSION_MAX_LEN = 32;

export function normalizeBcfVersion(raw) {
  const text = String(raw ?? "").trim();
  if (!text) return "";
  const attr = /<Version\b[^>]*\bVersionId\s*=\s*["']([^"']+)["']/i.exec(text);
  if (attr && attr[1].trim()) return attr[1].trim().slice(0, BCF_VERSION_MAX_LEN);
  const detail = /<DetailedVersion\b[^>]*>([\s\S]*?)<\/DetailedVersion>/i.exec(text);
  if (detail) {
    const value = decodeXmlEntities(detail[1]).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    if (value) return value.slice(0, BCF_VERSION_MAX_LEN);
  }
  if (text.includes("<")) {
    const stripped = decodeXmlEntities(text).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
    return stripped.slice(0, BCF_VERSION_MAX_LEN);
  }
  return text.split(/\s+/)[0].slice(0, BCF_VERSION_MAX_LEN);
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const hashLen = numOr(o.hashLen ?? BCF_IMPORT_DEFAULTS.hashLen, BCF_IMPORT_DEFAULTS.hashLen);
  return {
    hashLen: Math.max(1, hashLen),
    maxTopics: numOr(o.maxTopics ?? BCF_IMPORT_DEFAULTS.maxTopics, BCF_IMPORT_DEFAULTS.maxTopics),
    maxComments: numOr(o.maxComments ?? BCF_IMPORT_DEFAULTS.maxComments, BCF_IMPORT_DEFAULTS.maxComments),
    maxBytes: numOr(o.maxBytes ?? BCF_IMPORT_DEFAULTS.maxBytes, BCF_IMPORT_DEFAULTS.maxBytes),
    maxEntries: numOr(o.maxEntries ?? BCF_IMPORT_DEFAULTS.maxEntries, BCF_IMPORT_DEFAULTS.maxEntries),
    stamp: o.stamp !== undefined ? String(o.stamp) : BCF_IMPORT_DEFAULTS.stamp,
  };
}

function asBuffer(bytes) {
  if (bytes instanceof Uint8Array) return Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes instanceof ArrayBuffer) return Buffer.from(bytes);
  return null;
}

export function readZipStore(bytes, opts = {}) {
  const o = resolveOpts(opts);
  const buf = asBuffer(bytes);
  if (!buf) throw new Error("not a zip: bytes must be Uint8Array");
  if (buf.length > o.maxBytes) throw new Error(`zip exceeds maxBytes (${buf.length} > ${o.maxBytes})`);
  if (buf.length < 22) throw new Error("not a zip: archive too short");
  const eocd = buf.length - 22;
  if (buf.readUInt32LE(eocd) !== 0x06054b50) throw new Error("not a zip: EOCD missing");
  const total = buf.readUInt16LE(eocd + 10);
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (total > o.maxEntries) throw new Error(`zip exceeds maxEntries (${total} > ${o.maxEntries})`);
  if (cdOffset > eocd || cdOffset + cdSize > eocd) throw new Error("invalid zip: central directory out of range");
  if (cdOffset + cdSize !== eocd) throw new Error("invalid zip: central directory size mismatch");
  if (total > 0 && buf.readUInt32LE(cdOffset) !== 0x02014b50) throw new Error("invalid zip: central directory header missing");
  const entries = [];
  let offset = 0;
  while (offset < cdOffset) {
    if (entries.length >= o.maxEntries) throw new Error(`zip exceeds maxEntries (${o.maxEntries})`);
    if (offset + 30 > cdOffset) throw new Error("truncated zip local header");
    if (buf.readUInt32LE(offset) !== 0x04034b50) throw new Error("invalid zip: missing local file header");
    const method = buf.readUInt16LE(offset + 8);
    const crc = buf.readUInt32LE(offset + 14);
    const compSize = buf.readUInt32LE(offset + 18);
    const size = buf.readUInt32LE(offset + 22);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const nameEnd = offset + 30 + nameLen;
    const dataStart = nameEnd + extraLen;
    const dataEnd = dataStart + size;
    if (nameEnd > cdOffset || dataEnd > cdOffset) throw new Error("truncated zip entry");
    const name = buf.subarray(offset + 30, nameEnd).toString("utf8");
    if (method !== 0) throw new Error(`zip entry ${name} is compressed (method ${method}); only store method 0 is supported`);
    if (compSize !== size) throw new Error(`zip entry ${name} size mismatch (${compSize} != ${size})`);
    const data = new Uint8Array(buf.subarray(dataStart, dataEnd));
    if (crc32(data) !== crc) throw new Error(`CRC32 mismatch for zip entry ${name}`);
    entries.push({ name, data });
    offset = dataEnd;
  }
  if (offset !== cdOffset) throw new Error("invalid zip: central directory offset mismatch");
  if (total !== entries.length) throw new Error(`EOCD entry count mismatch (${total} != ${entries.length})`);
  return entries;
}

export function decodeXmlEntities(text) {
  return String(text ?? "").replace(/&(?:#x([0-9a-fA-F]+)|#(\d+)|(amp|lt|gt|quot|apos));/g, (m, hex, dec, named) => {
    if (named) return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[named];
    const code = hex ? parseInt(hex, 16) : parseInt(dec, 10);
    if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return m;
    try {
      return String.fromCodePoint(code);
    } catch {
      return m;
    }
  });
}

function parseAttrs(text) {
  const attrs = {};
  const re = /([A-Za-z_][\w:.-]*)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(text))) attrs[m[1]] = decodeXmlEntities(m[2]);
  return attrs;
}

function tagText(xml, name) {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`));
  return m ? decodeXmlEntities(m[1].trim()) : "";
}

function parseComments(block) {
  const comments = [];
  const openRe = /<Comment\b([^>]*)>/g;
  let m;
  while ((m = openRe.exec(block))) {
    const attrs = parseAttrs(m[1]);
    const guid = attrs.Guid;
    if (!guid) continue;
    const start = openRe.lastIndex;
    let depth = 1;
    let endStart = -1;
    let endAfter = -1;
    const tagRe = /<Comment\b[^>]*>|<\/Comment>/g;
    tagRe.lastIndex = start;
    let t;
    while ((t = tagRe.exec(block))) {
      if (t[0].startsWith("</")) {
        depth--;
        if (depth === 0) {
          endStart = t.index;
          endAfter = tagRe.lastIndex;
          break;
        }
      } else if (!t[0].endsWith("/>")) {
        depth++;
      }
    }
    if (endStart < 0) throw new Error(`invalid markup: unterminated Comment ${guid}`);
    const body = block.slice(start, endStart);
    const inner = body.match(/<Comment\b[^>]*>([\s\S]*?)<\/Comment>/);
    comments.push({
      guid,
      author: tagText(body, "Author"),
      date: tagText(body, "Date"),
      text: inner ? decodeXmlEntities(inner[1].trim()) : "",
    });
    openRe.lastIndex = endAfter;
  }
  return comments;
}

export function parseBcfMarkup(xml, opts = {}) {
  const text = typeof xml === "string" ? xml : asBuffer(xml) ? asBuffer(xml).toString("utf8") : "";
  const open = text.match(/<Topic\b([^>]*)>/);
  if (!open) throw new Error("invalid markup: missing <Topic>");
  const attrs = parseAttrs(open[1]);
  const guid = attrs.Guid || "";
  if (!guid) throw new Error("invalid markup: <Topic> missing Guid");
  const start = open.index + open[0].length;
  const closeIdx = text.indexOf("</Topic>", start);
  const body = closeIdx >= 0 ? text.slice(start, closeIdx) : text.slice(start);
  const commentsBlock = body.match(/<Comments\b[^>]*>([\s\S]*?)<\/Comments>/);
  const topic = {
    guid,
    title: tagText(body, "Title"),
    description: tagText(body, "Description"),
    topicType: attrs.TopicType || "",
    topicStatus: attrs.TopicStatus || "",
    priority: attrs.Priority || tagText(body, "Priority"),
    author: tagText(body, "CreationAuthor"),
    date: tagText(body, "CreationDate"),
    comments: parseComments(commentsBlock ? commentsBlock[1] : body),
  };
  const viewpoints = [];
  const vpRe = /<Viewpoints\b([^>]*)>([\s\S]*?)<\/Viewpoints>/g;
  let vm;
  while ((vm = vpRe.exec(body))) {
    const va = parseAttrs(vm[1]);
    const fileName = tagText(vm[2], "Viewpoint");
    viewpoints.push({ guid: va.Guid || "", fileName, present: Boolean(fileName) });
  }
  return { topic, viewpoints };
}

function byGuid(a, b) {
  return a.guid < b.guid ? -1 : a.guid > b.guid ? 1 : 0;
}

export function importBcf(bytes, opts = {}) {
  const o = resolveOpts(opts);
  const buf = asBuffer(bytes);
  const len = buf ? buf.length : 0;
  const fail = (issues) => ({
    ok: false,
    topics: [],
    summary: { ok: false, topics: 0, comments: 0, viewpoints: 0, entries: 0, bytesLength: len, hash: "0".repeat(o.hashLen) },
    issues: issues.map(String),
  });
  let entries;
  try {
    entries = readZipStore(bytes, { maxBytes: o.maxBytes, maxEntries: o.maxEntries });
  } catch (err) {
    return fail([err.message]);
  }
  const byName = new Map(entries.map((e) => [e.name, e]));
  const issues = [];
  const versionEntry = byName.get("bcf.version");
  if (!versionEntry) issues.push("bcf.version missing");
  const version = versionEntry ? normalizeBcfVersion(Buffer.from(versionEntry.data).toString("utf8")) : "";
  if (versionEntry && !version) issues.push("bcf.version empty");
  const markups = entries
    .filter((e) => /^[^/]+\/markup\.bcf$/.test(e.name))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  const parsed = [];
  for (const entry of markups) {
    const folder = entry.name.slice(0, entry.name.indexOf("/"));
    let res;
    try {
      res = parseBcfMarkup(Buffer.from(entry.data).toString("utf8"), opts);
    } catch (err) {
      issues.push(`${entry.name}: ${err.message}`);
      continue;
    }
    if (res.topic.guid !== folder) {
      issues.push(`${entry.name}: Topic Guid ${res.topic.guid} does not match folder ${folder}`);
      continue;
    }
    const vp = res.viewpoints[0] || null;
    let viewpoint = null;
    if (vp) {
      const fileName = vp.fileName || "viewpoint.bcfv";
      viewpoint = { guid: vp.guid, fileName, present: byName.has(`${folder}/${fileName}`) };
    }
    parsed.push({ ...res.topic, viewpoint, sourceFile: entry.name });
  }
  if (issues.length) return fail(issues);
  parsed.sort(byGuid);
  let truncated = false;
  let topics = parsed;
  if (topics.length > o.maxTopics) {
    topics = topics.slice(0, o.maxTopics);
    truncated = true;
  }
  let totalComments = 0;
  topics = topics.map((t) => {
    const comments = [];
    for (const c of t.comments) {
      if (totalComments >= o.maxComments) {
        truncated = true;
        continue;
      }
      comments.push(c);
      totalComments++;
    }
    return { ...t, comments };
  });
  const summary = {
    ok: true,
    topics: topics.length,
    comments: totalComments,
    viewpoints: topics.filter((t) => t.viewpoint && t.viewpoint.present).length,
    entries: entries.length,
    bytesLength: len,
    version,
    truncated,
    hash: bcfImportSummary(topics, o).hash,
  };
  return { ok: true, topics, summary, issues: [] };
}

export function bcfImportSummary(topics, opts = {}) {
  const o = resolveOpts(opts);
  if (!Array.isArray(topics)) return { ok: false, topics: 0, comments: 0, viewpoints: 0, hash: "0".repeat(o.hashLen) };
  let comments = 0;
  let viewpoints = 0;
  for (const t of topics) {
    if (Array.isArray(t?.comments)) comments += t.comments.length;
    if (t?.viewpoint && t.viewpoint.present) viewpoints++;
  }
  return {
    ok: true,
    topics: topics.length,
    comments,
    viewpoints,
    hash: sha256Hex(stableStringify(topics)).slice(0, o.hashLen),
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function bcfImportToCSV(topics, opts = {}) {
  const list = Array.isArray(topics) ? topics.slice().sort(byGuid) : [];
  const lines = ["topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint"];
  for (const t of list) {
    const vp = t.viewpoint && t.viewpoint.present ? t.viewpoint.fileName || "" : "";
    const comments = Array.isArray(t.comments) && t.comments.length ? t.comments : [null];
    for (const c of comments) {
      lines.push(
        [
          t.guid ?? "",
          t.title ?? "",
          t.topicStatus ?? "",
          t.topicType ?? "",
          c ? c.guid ?? "" : "",
          c ? c.author ?? "" : "",
          c ? c.date ?? "" : "",
          c ? c.text ?? "" : "",
          vp,
        ]
          .map(csvCell)
          .join(",")
      );
    }
  }
  return lines.join("\n");
}

function rawTextIssue(text) {
  const s = String(text ?? "");
  if (s.includes("&amp;")) return "raw &amp;";
  if (/<\/?(?:Markup|Topic|Title|Description|CreationAuthor|CreationDate|Priority|Comments|Comment|Viewpoints|Viewpoint|Header|File)\b/.test(s) || s.includes("</")) return "raw <";
  return null;
}

export function validateBcfImport(result, opts = {}) {
  const o = resolveOpts(opts);
  const issues = [];
  if (result && typeof result === "object" && !Array.isArray(result) && result.ok === false) {
    const errs = Array.isArray(result.issues) ? result.issues : [];
    return { ok: false, issues: errs.length ? errs.map(String) : ["bcf import not ok"] };
  }
  const bare = Array.isArray(result);
  const topics = bare ? result : result && Array.isArray(result.topics) ? result.topics : null;
  if (!topics) return { ok: false, issues: ["topics must be an array"] };
  const summary = !bare && result && result.summary && typeof result.summary === "object" ? result.summary : null;
  const guids = new Set();
  let commentCount = 0;
  for (const t of topics) {
    const guid = typeof t?.guid === "string" ? t.guid : "";
    if (!guid) issues.push("topic guid missing");
    else if (guids.has(guid)) issues.push(`duplicate topic guid ${guid}`);
    else guids.add(guid);
    const fields = [
      ["title", t?.title],
      ["description", t?.description],
      ["author", t?.author],
      ["date", t?.date],
    ];
    if (t?.viewpoint) fields.push(["viewpoint.fileName", t.viewpoint.fileName]);
    for (const [name, val] of fields) {
      const leak = rawTextIssue(val);
      if (leak) issues.push(`${leak} in topic ${guid || "?"} ${name}`);
    }
    const seen = new Set();
    const comments = Array.isArray(t?.comments) ? t.comments : [];
    for (const c of comments) {
      commentCount++;
      const cg = typeof c?.guid === "string" ? c.guid : "";
      if (!cg) issues.push(`comment guid missing in topic ${guid || "?"}`);
      else if (seen.has(cg)) issues.push(`duplicate comment guid ${cg} in topic ${guid || "?"}`);
      else seen.add(cg);
      for (const [name, val] of [
        ["text", c?.text],
        ["author", c?.author],
        ["date", c?.date],
      ]) {
        const leak = rawTextIssue(val);
        if (leak) issues.push(`${leak} in comment ${cg || "?"} ${name}`);
      }
    }
  }
  if (topics.length > o.maxTopics) issues.push(`topics ${topics.length} exceed maxTopics ${o.maxTopics}`);
  if (commentCount > o.maxComments) issues.push(`comments ${commentCount} exceed maxComments ${o.maxComments}`);
  if (!bare) {
    if (!summary) issues.push("summary missing");
    else {
      const hash = typeof summary.hash === "string" ? summary.hash : "";
      if (!new RegExp(`^[0-9a-f]{${o.hashLen}}$`).test(hash)) issues.push(`summary hash must be ${o.hashLen} hex`);
      else if (hash !== bcfImportSummary(topics, o).hash) issues.push("summary hash does not match topics");
      if (summary.version !== undefined && (typeof summary.version !== "string" || !summary.version || summary.version.length > BCF_VERSION_MAX_LEN || /[<>\r\n]/.test(summary.version))) {
        issues.push("summary version invalid");
      }
    }
  }
  return { ok: issues.length === 0, issues };
}
