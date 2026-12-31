import { findClashes } from "./clash.js";
import { SHEET_IDS, normalizeReview } from "./sheet-review.js";
import { zipStore } from "./step-3mf.js";
import { bcfViewpointWithCamera } from "./viewpoint-measure.js";

export const BCF_DEFAULTS = {
  version: "2.1",
  author: "selm@local",
  topicType: "Clash",
  topicStatus: "Open",
  priority: "Normal",
  stamp: "1970-01-01T00:00:00",
  maxTopics: 200,
  scale: 1.0,
  aspect: 1.7777778,
};

export const BCF_HONESTY_NOTES = [
  "GUID topik turunan sha256 dari kunci topik, bukan GUID IFC",
  "id elemen SELM ditulis di atribut IfcGuid (pemetaan lite, bukan IFC GlobalId)",
  "tanpa snapshot PNG, tanpa komentar bertingkat, tanpa import BCF",
];

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;

export function sha256Hex(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : input instanceof Uint8Array ? input : new Uint8Array(input);
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const data = new Uint8Array(paddedLen);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(paddedLen - 4, bitLen >>> 0);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, "0")).join("");
}

function round4(v) {
  const n = Number(v) || 0;
  const r = Math.round((n + Number.EPSILON) * 10000) / 10000;
  return Object.is(r, -0) ? 0 : r;
}

function fmtNum(v) {
  const n = Number(v);
  const r = Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 1e9) / 1e9 : 0;
  return String(Object.is(r, -0) ? 0 : r);
}

function numberOr(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const max = o.maxTopics !== undefined ? Number(o.maxTopics) : BCF_DEFAULTS.maxTopics;
  return {
    version: o.version !== undefined ? String(o.version) : BCF_DEFAULTS.version,
    author: o.author !== undefined ? String(o.author) : BCF_DEFAULTS.author,
    topicType: o.topicType !== undefined ? String(o.topicType) : BCF_DEFAULTS.topicType,
    topicStatus: o.topicStatus !== undefined ? String(o.topicStatus) : BCF_DEFAULTS.topicStatus,
    priority: o.priority !== undefined ? String(o.priority) : BCF_DEFAULTS.priority,
    stamp: o.stamp !== undefined ? String(o.stamp) : BCF_DEFAULTS.stamp,
    maxTopics: Number.isFinite(max) ? Math.max(0, Math.floor(max)) : BCF_DEFAULTS.maxTopics,
    scale: numberOr(o.scale, BCF_DEFAULTS.scale),
    aspect: numberOr(o.aspect, BCF_DEFAULTS.aspect),
  };
}

export function xmlEscape(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function bcfGuid(key) {
  const hex = sha256Hex(`selm-bcf:${String(key ?? "")}`).toUpperCase();
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
}

function normalizeTopic(topic, index) {
  const src = topic && typeof topic === "object" ? topic : {};
  const key = String(src.key ?? src.guid ?? `topic_${String(index + 1).padStart(4, "0")}`);
  return {
    ...src,
    guid: src.guid ? String(src.guid) : bcfGuid(key),
    key,
    title: String(src.title ?? ""),
    description: String(src.description ?? ""),
    elements: Array.isArray(src.elements) ? src.elements.map(String) : [],
    center: Array.isArray(src.center) ? src.center.slice(0, 3).map((v) => Number(v) || 0) : [0, 0, 0],
  };
}

function clashTopicsRaw(clashes, opts = {}) {
  const list = Array.isArray(clashes) ? clashes : (Array.isArray(clashes?.clashes) ? clashes.clashes : []);
  const sorted = [...list].sort((x, y) => {
    const a = String(x?.id ?? "");
    const b = String(y?.id ?? "");
    return a < b ? -1 : a > b ? 1 : 0;
  });
  return sorted.map((c, i) => {
    const id = String(c?.id ?? `clash_${String(i + 1).padStart(4, "0")}`);
    const a = String(c?.a ?? "");
    const b = String(c?.b ?? "");
    const kind = String(c?.kind ?? "");
    const ov = Array.isArray(c?.overlap) ? c.overlap : [0, 0, 0];
    const vol = Number(c?.volumeMm3) || 0;
    return {
      guid: bcfGuid(id),
      key: id,
      title: `Clash ${a} vs ${b}`,
      description: `kind=${kind} overlap=[${fmtNum(ov[0])},${fmtNum(ov[1])},${fmtNum(ov[2])}] mm volume=${round4(vol / 1e9).toFixed(4)} m3`,
      elements: [a, b].filter(Boolean),
      center: Array.isArray(c?.center) ? c.center.slice(0, 3).map((v) => Number(v) || 0) : [0, 0, 0],
    };
  });
}

function pickReview(design, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  for (const candidate of [o.review, o.sheetReview, design?.sheetReview, design?.review, design?.project?.sheetReview]) {
    if (candidate && typeof candidate === "object") return candidate;
  }
  if (design && typeof design === "object" && !Array.isArray(design) && SHEET_IDS.some((id) => Object.prototype.hasOwnProperty.call(design, id))) return design;
  return {};
}

function reviewTopicsRaw(design, opts = {}) {
  const review = normalizeReview(pickReview(design, opts));
  const topics = [];
  for (const id of SHEET_IDS) {
    if (review[id].status !== "cleared") continue;
    const key = `review:${id}`;
    topics.push({
      guid: bcfGuid(key),
      key,
      title: `Sheet ${id} cleared`,
      description: review[id].note || "-",
      elements: [],
      center: [0, 0, 0],
    });
  }
  return topics;
}

export function bcfTopicsFromClashes(clashes, opts = {}) {
  const o = resolveOpts(opts);
  return clashTopicsRaw(clashes, opts).slice(0, o.maxTopics);
}

export function bcfTopicsFromReview(design, opts = {}) {
  const o = resolveOpts(opts);
  return reviewTopicsRaw(design, opts).slice(0, o.maxTopics);
}

function buildAllTopics(design, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  if (Array.isArray(o.topics)) return o.topics.map(normalizeTopic);
  if (Array.isArray(design)) return design.map(normalizeTopic);
  const sourceRaw = o.source !== undefined ? String(o.source).toLowerCase() : "both";
  const source = ["clashes", "review", "both"].includes(sourceRaw) ? sourceRaw : "both";
  const topics = [];
  if (source === "clashes" || source === "both") {
    const clashes = Array.isArray(o.clashes) ? o.clashes : findClashes(design, o);
    topics.push(...clashTopicsRaw(clashes, o));
  }
  if (source === "review" || source === "both") {
    topics.push(...reviewTopicsRaw(design, o));
  }
  return topics;
}

function limitedTopics(design, opts = {}) {
  const o = resolveOpts(opts);
  const all = buildAllTopics(design, opts);
  return { topics: all.slice(0, o.maxTopics), truncated: all.length > o.maxTopics, total: all.length };
}

export function bcfViewpoint(topic, opts = {}) {
  const o = resolveOpts(opts);
  const t = normalizeTopic(topic, 0);
  const center = Array.isArray(t.center) ? t.center : [0, 0, 0];
  const pos = [0, 1, 2].map((i) => fmtNum((Number(center[i]) || 0) + 15000));
  const components = t.elements.length
    ? `  <Components>\n    <Selection>\n${t.elements.map((id) => `      <Component IfcGuid="${xmlEscape(id)}" />`).join("\n")}\n    </Selection>\n  </Components>\n`
    : "  <Components>\n    <Selection />\n  </Components>\n";
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<VisualizationInfo Guid="${xmlEscape(t.guid)}">`,
    components.trimEnd(),
    "  <OrthogonalCamera>",
    "    <CameraViewPoint>",
    `      <X>${pos[0]}</X>`,
    `      <Y>${pos[1]}</Y>`,
    `      <Z>${pos[2]}</Z>`,
    "    </CameraViewPoint>",
    "    <CameraDirection>",
    "      <X>-1</X>",
    "      <Y>-1</Y>",
    "      <Z>-1</Z>",
    "    </CameraDirection>",
    "    <CameraUpVector>",
    "      <X>0</X>",
    "      <Y>0</Y>",
    "      <Z>1</Z>",
    "    </CameraUpVector>",
    `    <ViewToWorldScale>${fmtNum(o.scale)}</ViewToWorldScale>`,
    `    <AspectRatio>${fmtNum(o.aspect)}</AspectRatio>`,
    "  </OrthogonalCamera>",
    "</VisualizationInfo>",
    "",
  ].join("\n");
}

export function bcfMarkupXML(topics, opts = {}) {
  const o = resolveOpts(opts);
  const list = Array.isArray(topics) ? topics : topics ? [topics] : [];
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    "<Markup>",
    "  <Header>",
    '    <File IfcProject="selm">',
    "      <Filename>selm-issues.bcf</Filename>",
    `      <Date>${xmlEscape(o.stamp)}</Date>`,
    "    </File>",
    "  </Header>",
  ];
  for (let i = 0; i < list.length; i++) {
    const t = normalizeTopic(list[i], i);
    const topicType = xmlEscape(t.topicType ?? o.topicType);
    const topicStatus = xmlEscape(t.topicStatus ?? o.topicStatus);
    const priority = xmlEscape(t.priority ?? o.priority);
    const vpGuid = t.viewpointGuid ? String(t.viewpointGuid) : bcfGuid(`${t.key}:viewpoint`);
    lines.push(
      `  <Topic Guid="${xmlEscape(t.guid)}" TopicType="${topicType}" TopicStatus="${topicStatus}">`,
      `    <Title>${xmlEscape(t.title)}</Title>`,
      `    <Priority>${priority}</Priority>`,
      `    <CreationDate>${xmlEscape(o.stamp)}</CreationDate>`,
      `    <CreationAuthor>${xmlEscape(o.author)}</CreationAuthor>`,
      `    <Description>${xmlEscape(t.description)}</Description>`,
      `    <Viewpoints Guid="${xmlEscape(vpGuid)}">`,
      "      <Viewpoint>viewpoint.bcfv</Viewpoint>",
      "    </Viewpoints>",
      "  </Topic>"
    );
  }
  lines.push("</Markup>", "");
  return lines.join("\n");
}

function buildZip(design, opts = {}) {
  const o = resolveOpts(opts);
  const { topics } = limitedTopics(design, opts);
  const entries = [{ name: "bcf.version", data: `${o.version}\n` }];
  for (const topic of topics) {
    entries.push({ name: `${topic.guid}/markup.bcf`, data: bcfMarkupXML([topic], opts) });
    const savedCamera = opts && opts.viewpoints && typeof opts.viewpoints === "object" ? opts.viewpoints[topic.key] : null;
    const vpData = savedCamera ? bcfViewpointWithCamera(topic, savedCamera, opts) : bcfViewpoint(topic, opts);
    entries.push({ name: `${topic.guid}/viewpoint.bcfv`, data: vpData });
  }
  return zipStore(entries);
}

export function bcfFromDesign(design, opts = {}) {
  return buildZip(design, opts);
}

export function bcfSummary(design, opts = {}) {
  const { topics, truncated } = limitedTopics(design, opts);
  const bytes = buildZip(design, opts);
  const summary = {
    ok: true,
    topics: topics.length,
    viewpoints: topics.length,
    entries: 1 + topics.length * 2,
    bytesLength: bytes.length,
    hash: sha256Hex(bytes).slice(0, 12),
  };
  if (truncated) summary.truncated = true;
  return summary;
}

function parseZipEntries(buf) {
  if (!buf || buf.length < 22) throw new Error("zip too short");
  const entries = [];
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8);
    const crc = buf.readUInt32LE(offset + 14);
    const size = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    if (offset + 30 + nameLen + extraLen + size > buf.length) throw new Error("truncated zip entry");
    const name = buf.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const data = buf.subarray(offset + 30 + nameLen + extraLen, offset + 30 + nameLen + extraLen + size);
    entries.push({ name, method, crc, data });
    offset += 30 + nameLen + extraLen + size;
  }
  if (offset + 4 > buf.length || buf.readUInt32LE(offset) !== 0x02014b50) throw new Error("central directory missing");
  const eocd = buf.length - 22;
  if (eocd < 0 || buf.readUInt32LE(eocd) !== 0x06054b50) throw new Error("EOCD missing");
  return entries;
}

function rawXmlIssue(text) {
  if (/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(text)) return "raw &";
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== "<") continue;
    const end = text.indexOf(">", i + 1);
    if (end < 0) return "unterminated <";
    const tag = text.slice(i + 1, end);
    if (!/^[/?!A-Za-z]/.test(tag)) return "raw <";
    for (const m of tag.matchAll(/"([^"]*)"/g)) if (m[1].includes("<")) return "raw < in attribute";
    i = end;
  }
  return null;
}

export function validateBcf(design, opts = {}) {
  const issues = [];
  const { topics } = limitedTopics(design, opts);
  const bytes = buildZip(design, opts);
  const magic = bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
  if (!magic) issues.push("zip does not start with PK\\x03\\x04");
  let entries = [];
  try {
    entries = parseZipEntries(bytes);
  } catch (err) {
    issues.push(`zip parse failed: ${err.message}`);
  }
  if (entries.length) {
    const byName = new Map(entries.map((e) => [e.name, e]));
    const version = byName.get("bcf.version");
    if (!version) issues.push("bcf.version missing");
    else if (version.data.toString("utf8").trim() !== "2.1") issues.push("bcf.version must be 2.1");
    const guids = new Set();
    for (const topic of topics) {
      const markupName = `${topic.guid}/markup.bcf`;
      const viewpointName = `${topic.guid}/viewpoint.bcfv`;
      const markup = byName.get(markupName);
      const viewpoint = byName.get(viewpointName);
      if (!markup) issues.push(`missing ${markupName}`);
      if (!viewpoint) issues.push(`missing ${viewpointName}`);
      if (markup) {
        const text = markup.data.toString("utf8");
        if (!text.trimStart().startsWith("<?xml") || !text.includes("<Markup")) issues.push(`invalid markup XML in ${markupName}`);
        const leak = rawXmlIssue(text);
        if (leak) issues.push(`${leak} in ${markupName}`);
        const m = text.match(/<Topic\b[^>]*\bGuid="([^"]+)"/);
        if (!m) issues.push(`missing Topic Guid in ${markupName}`);
        else if (guids.has(m[1])) issues.push(`duplicate Guid ${m[1]}`);
        else guids.add(m[1]);
      }
      if (viewpoint) {
        const text = viewpoint.data.toString("utf8");
        if (!text.trimStart().startsWith("<?xml") || !text.includes("<VisualizationInfo")) issues.push(`invalid viewpoint XML in ${viewpointName}`);
        const leak = rawXmlIssue(text);
        if (leak) issues.push(`${leak} in ${viewpointName}`);
      }
    }
  }
  return { ok: issues.length === 0, issues };
}
