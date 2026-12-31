export const DIFF_DEFAULTS = {
  fields: Object.freeze(["type", "name", "layer", "material", "phase", "params", "solids"]),
  hashLen: 12,
  baselineKey: "design-baseline",
};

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

function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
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

function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
}

function normField(value) {
  return value === undefined || value === null ? null : value;
}

function hashLenOf(opts) {
  const n = Number(opts?.hashLen);
  return Number.isInteger(n) && n > 0 ? n : DIFF_DEFAULTS.hashLen;
}

function fieldsOf(opts) {
  const f = Array.isArray(opts?.fields) ? opts.fields : DIFF_DEFAULTS.fields;
  return f.map((x) => String(x));
}

export function diffFields() {
  return DIFF_DEFAULTS.fields;
}

export function elementDigest(el, opts = {}) {
  const fields = fieldsOf(opts);
  const pairs = fields.map((field) => [field, normField(el?.[field])]);
  return sha256Hex(stableStringify(pairs)).slice(0, hashLenOf(opts));
}

function elementsById(design) {
  const map = new Map();
  const list = Array.isArray(design?.elements) ? design.elements : [];
  for (const el of list) {
    if (!el || typeof el !== "object") continue;
    map.set(String(el.id ?? ""), el);
  }
  return map;
}

export function diffDesigns(a, b, opts = {}) {
  const fields = fieldsOf(opts);
  const mapA = elementsById(a);
  const mapB = elementsById(b);
  const idsA = [...mapA.keys()].sort();
  const idsB = [...mapB.keys()].sort();
  const setA = new Set(idsA);
  const setB = new Set(idsB);
  const added = idsB.filter((id) => !setA.has(id));
  const removed = idsA.filter((id) => !setB.has(id));
  const common = idsA.filter((id) => setB.has(id));
  const changed = [];
  let unchanged = 0;
  for (const id of common) {
    const elA = mapA.get(id);
    const elB = mapB.get(id);
    const fieldsDiff = fields.filter((f) => stableStringify(normField(elA?.[f])) !== stableStringify(normField(elB?.[f])));
    if (fieldsDiff.length === 0) {
      unchanged++;
      continue;
    }
    changed.push({
      id,
      fields: fieldsDiff,
      before: elementDigest(elA, { fields, hashLen: hashLenOf(opts) }),
      after: elementDigest(elB, { fields, hashLen: hashLenOf(opts) }),
    });
  }
  return { ok: true, added, removed, changed, unchanged, totalA: mapA.size, totalB: mapB.size };
}

export function designDiffSummary(a, b, opts = {}) {
  const diff = diffDesigns(a, b, opts);
  const lines = [
    ...diff.added.map((id) => `+${id}`),
    ...diff.removed.map((id) => `-${id}`),
    ...diff.changed.map((c) => `~${c.id}:${c.fields.join(",")}`),
  ];
  const hash = sha256Hex(lines.join("\n")).slice(0, hashLenOf(opts));
  return {
    ok: diff.ok,
    added: diff.added.length,
    removed: diff.removed.length,
    changed: diff.changed.length,
    unchanged: diff.unchanged,
    totalA: diff.totalA,
    totalB: diff.totalB,
    hash,
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function quotedFields(fields) {
  const text = Array.isArray(fields) ? fields.map((f) => String(f)).join(",") : String(fields ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

export function diffDesignsCSV(diff) {
  const d = diff && typeof diff === "object" ? diff : {};
  const added = Array.isArray(d.added) ? d.added.slice().sort() : [];
  const removed = Array.isArray(d.removed) ? d.removed.slice().sort() : [];
  const changed = Array.isArray(d.changed) ? d.changed.slice().sort((x, y) => String(x?.id ?? "").localeCompare(String(y?.id ?? ""))) : [];
  const lines = ["change,id,fields"];
  for (const id of added) lines.push(`add,${csvCell(id)},`);
  for (const id of removed) lines.push(`remove,${csvCell(id)},`);
  for (const c of changed) lines.push(`change,${csvCell(c?.id ?? "")},${quotedFields(c?.fields)}`);
  return lines.join("\n");
}

export function validateDesignDiff(diff) {
  const issues = [];
  const d = diff && typeof diff === "object" ? diff : {};
  const added = Array.isArray(d.added) ? d.added : [];
  const removed = Array.isArray(d.removed) ? d.removed : [];
  const changed = Array.isArray(d.changed) ? d.changed : [];
  const unchanged = Number.isFinite(Number(d.unchanged)) ? Number(d.unchanged) : 0;
  const addedSet = new Set(added.map((x) => String(x)));
  const removedSet = new Set(removed.map((x) => String(x)));
  const both = [...addedSet].filter((id) => removedSet.has(id)).sort();
  for (const id of both) issues.push(`id in both added and removed: ${id}`);
  for (const c of changed) {
    if (!c || typeof c !== "object") {
      issues.push("changed entry must be an object");
      continue;
    }
    if (!Array.isArray(c.fields) || c.fields.length === 0) issues.push(`changed ${c.id ?? "?"} has empty fields`);
  }
  const expectedA = removed.length + changed.length + unchanged;
  const expectedB = added.length + changed.length + unchanged;
  if (!Number.isFinite(Number(d.totalA)) || Number(d.totalA) !== expectedA) issues.push(`totalA ${d.totalA} != ${expectedA}`);
  if (!Number.isFinite(Number(d.totalB)) || Number(d.totalB) !== expectedB) issues.push(`totalB ${d.totalB} != ${expectedB}`);
  return { ok: issues.length === 0, issues, added: added.length, removed: removed.length, changed: changed.length };
}

export function hasDesignDiff(summary) {
  if (!summary || typeof summary !== "object") return false;
  return Number(summary.added || 0) + Number(summary.removed || 0) + Number(summary.changed || 0) > 0;
}
