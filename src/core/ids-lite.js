import { DEFAULT_MATERIALS } from "./materials.js";

export const IDS_DEFAULTS = Object.freeze({ hashLen: 12, maxRules: 64 });

export const IDS_HONESTY_NOTES = Object.freeze([
  "IDS subset v2: aturan berbasis facets sederhana (entity/properti), tanpa parser XML IDS atau specification/facets resmi",
  "bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA) dan bukan sertifikasi kepatuhan",
  "hanya membaca data yang ada di desain (params/layer/material/type), tanpa IfcPropertySet dari IFC eksternal",
]);

const LAYER_PREFIX = {
  wall: "A-WALL",
  floor: "A-FLOOR",
  label: "A-ANNO",
  column: "A-COLS",
  roof: "A-ROOF",
  stair: "A-STAIR",
  road: "C-ROAD",
  asset: "A-FURN",
  mep: "M-",
  conn: "S-CONN",
  temp: "T-",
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

export function sha256Hex(text) {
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

export function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return "[" + value.map((v) => stableStringify(v)).join(",") + "]";
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return "{" + keys.map((k) => JSON.stringify(k) + ":" + stableStringify(value[k])).join(",") + "}";
}

function deepFreeze(obj) {
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") deepFreeze(v);
  }
  return Object.freeze(obj);
}

export const IDS_RULES = deepFreeze([
  { id: "I01", title: "Ketebalan dinding minimum", severity: "error", entity: ["wall"], facet: "range", property: "params.thickness", min: 100 },
  { id: "I02", title: "Panjang dinding minimum", severity: "error", entity: ["wall"], facet: "range", property: "params.length", min: 1000 },
  { id: "I03", title: "Ketebalan lantai minimum", severity: "warning", entity: ["floor"], facet: "range", property: "params.thickness", min: 100 },
  { id: "I04", title: "Polygon lantai 4 titik", severity: "error", entity: ["floor"], facet: "presence", property: "params.polygon", count: 4 },
  { id: "I05", title: "Tangga minimum (riser & lebar)", severity: "warning", entity: ["stair"], facet: "range", checks: [{ property: "params.risers", min: 2 }, { property: "params.width", min: 800 }] },
  { id: "I06", title: "Daftar bukaan dinding", severity: "warning", entity: ["wall"], facet: "property", property: "params.openings", type: "array" },
  { id: "I07", title: "Material lantai dikenal", severity: "warning", entity: ["floor"], facet: "enum", property: "material", value: ["concrete", "tile", "wood"] },
  { id: "I08", title: "Awalan layer sesuai tipe", severity: "warning", entity: ["*"], facet: "layer" },
  { id: "I09", title: "Params objek ada", severity: "error", entity: ["*"], facet: "presence", property: "params" },
  { id: "I10", title: "Dimensi aset non-negatif", severity: "warning", entity: ["asset"], facet: "range", checks: [{ property: "params.w", min: 0 }, { property: "params.d", min: 0 }] },
]);

export function idsSpecs() {
  return IDS_RULES;
}

function getPath(obj, path) {
  if (!path) return undefined;
  const parts = String(path).split(".");
  let cur = obj;
  for (const part of parts) {
    if (cur === null || cur === undefined || typeof cur !== "object") return undefined;
    cur = cur[part];
  }
  return cur;
}

export function idsApplicable(el, rule) {
  const entity = Array.isArray(rule?.entity) ? rule.entity : [];
  if (entity.includes("*")) return true;
  return entity.includes(el?.type);
}

function cmpId(a, b) {
  const x = String(a?.id ?? "");
  const y = String(b?.id ?? "");
  return x < y ? -1 : x > y ? 1 : 0;
}

function sortedElements(design) {
  const elements = Array.isArray(design?.elements) ? design.elements : [];
  return elements.filter((el) => el && typeof el === "object").slice().sort(cmpId);
}

function rulesOf(opts = {}) {
  const r = Array.isArray(opts?.rules) ? opts.rules : IDS_RULES;
  return r.filter((x) => x && typeof x === "object" && x.id);
}

function checkRangeCheck(el, chk) {
  const raw = getPath(el, chk.property);
  if (raw === undefined || raw === null || raw === "") return { status: "skipped" };
  const val = Number(raw);
  if (!Number.isFinite(val)) return { status: "skipped" };
  const prop = String(chk.property || "");
  if (chk.min !== undefined && !(val >= chk.min)) return { status: "fail", detail: prop + "=" + val + " < " + chk.min };
  if (chk.max !== undefined && !(val <= chk.max)) return { status: "fail", detail: prop + "=" + val + " > " + chk.max };
  if (chk.op === ">=" && !(val >= chk.value)) return { status: "fail", detail: prop + "=" + val + " < " + chk.value };
  if (chk.op === "<=" && !(val <= chk.value)) return { status: "fail", detail: prop + "=" + val + " > " + chk.value };
  if (chk.op === "==" && !(val === chk.value)) return { status: "fail", detail: prop + "=" + val + " != " + chk.value };
  if (chk.op === "!=" && !(val !== chk.value)) return { status: "fail", detail: prop + "=" + val + " == " + chk.value };
  return { status: "pass" };
}

function evalRule(el, rule, knownMaterials) {
  const facet = rule.facet;
  if (facet === "range") {
    const checks = Array.isArray(rule.checks) ? rule.checks : [{ property: rule.property, min: rule.min, max: rule.max, op: rule.op, value: rule.value }];
    let skipped = 0;
    for (const chk of checks) {
      const r = checkRangeCheck(el, chk);
      if (r.status === "skipped") { skipped++; continue; }
      if (r.status === "fail") return { status: "fail", detail: r.detail };
    }
    return skipped > 0 ? { status: "skipped" } : { status: "pass" };
  }
  if (facet === "presence") {
    const val = getPath(el, rule.property);
    if (val === undefined || val === null) return { status: "fail", detail: String(rule.property || "value") + " missing" };
    if (rule.count !== undefined) {
      if (!Array.isArray(val) || val.length !== rule.count) {
        return { status: "fail", detail: String(rule.property) + " length=" + (Array.isArray(val) ? val.length : "n/a") + " != " + rule.count };
      }
    }
    return { status: "pass" };
  }
  if (facet === "property") {
    const val = getPath(el, rule.property);
    if (rule.type === "array") {
      if (!Array.isArray(val)) return { status: "fail", detail: String(rule.property) + " bukan array" };
      return { status: "pass" };
    }
    if (val === undefined || val === null) return { status: "fail", detail: String(rule.property) + " missing" };
    return { status: "pass" };
  }
  if (facet === "enum") {
    const val = getPath(el, rule.property);
    if (val === undefined || val === null || val === "") return { status: "skipped" };
    const allowed = Array.isArray(rule.value) ? rule.value.map(String) : [String(rule.value)];
    if (rule.property === "material" && allowed.length === 0) return { status: "skipped" };
    if (rule.property === "material" && !knownMaterials) return { status: "skipped" };
    if (!allowed.includes(String(val))) return { status: "fail", detail: String(rule.property) + "=" + String(val) + " not in [" + allowed.join("|") + "]" };
    return { status: "pass" };
  }
  if (facet === "layer") {
    const prefix = LAYER_PREFIX[el.type];
    if (!prefix) return { status: "skipped" };
    const layer = String(el.layer ?? "");
    if (!layer || !layer.startsWith(prefix)) return { status: "fail", detail: "layer=" + (layer || "(none)") + " != " + prefix };
    return { status: "pass" };
  }
  return { status: "skipped" };
}

export function idsCheck(design, opts = {}) {
  const rules = rulesOf(opts);
  const elements = sortedElements(design);
  const knownMaterials = new Set([
    ...Object.keys(DEFAULT_MATERIALS),
    ...Object.keys(design?.materials && typeof design.materials === "object" ? design.materials : {}),
  ]);
  const results = [];
  for (const rule of rules) {
    const checked = { id: rule.id, title: rule.title, severity: rule.severity, entity: Array.isArray(rule.entity) ? rule.entity.slice() : [], checked: 0, passed: 0, failed: 0, skipped: 0, failures: [] };
    for (const el of elements) {
      if (!idsApplicable(el, rule)) continue;
      const outcome = evalRule(el, rule, knownMaterials);
      if (outcome.status === "skipped") {
        checked.skipped++;
        continue;
      }
      checked.checked++;
      if (outcome.status === "fail") {
        checked.failed++;
        checked.failures.push({ element: String(el.id ?? ""), detail: outcome.detail });
      } else {
        checked.passed++;
      }
    }
    results.push(checked);
  }
  const total = results.reduce((s, r) => s + r.checked, 0);
  const passed = results.reduce((s, r) => s + r.passed, 0);
  const failed = results.reduce((s, r) => s + r.failed, 0);
  const skipped = results.reduce((s, r) => s + r.skipped, 0);
  return { ok: failed === 0, rules: results.length, total, passed, failed, skipped, results };
}

export function idsSummary(design, opts = {}) {
  const checks = idsCheck(design, opts);
  const failures = [];
  for (const r of checks.results) {
    for (const f of r.failures) failures.push({ rule: r.id, element: f.element, detail: f.detail });
  }
  const hash = sha256Hex(stableStringify(checks.results)).slice(0, IDS_DEFAULTS.hashLen);
  return { ok: checks.ok, rules: checks.rules, total: checks.total, passed: checks.passed, failed: checks.failed, skipped: checks.skipped, failures, hash };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function idsToCSV(design, opts = {}) {
  const checks = idsCheck(design, opts);
  const lines = ["rule,title,severity,entity,element,detail,ok"];
  for (const r of checks.results) {
    const entity = r.entity.join("|");
    if (r.failures.length === 0) {
      lines.push([csvCell(r.id), csvCell(r.title), csvCell(r.severity), csvCell(entity), "", csvCell("passed " + r.passed + "/" + r.checked + " skipped " + r.skipped), "true"].join(","));
    } else {
      for (const f of r.failures) {
        lines.push([csvCell(r.id), csvCell(r.title), csvCell(r.severity), csvCell(entity), csvCell(f.element), csvCell(f.detail), "false"].join(","));
      }
    }
  }
  return lines.join("\n");
}

export function validateIds(design, opts = {}) {
  const rules = rulesOf(opts);
  const checks = idsCheck(design, opts);
  const summary = idsSummary(design, opts);
  const issues = [];
  if (rules.length > IDS_DEFAULTS.maxRules) issues.push("rules " + rules.length + " > maxRules " + IDS_DEFAULTS.maxRules);
  const ids = checks.results.map((r) => r.id);
  const expected = rules.map((r) => String(r.id));
  if (checks.results.length !== rules.length || !ids.every((id, i) => id === expected[i])) issues.push("rule results tidak urut/lenkap sesuai IDS_RULES");
  const hashOk = /^[0-9a-f]{12}$/.test(summary.hash) && summary.hash === sha256Hex(stableStringify(checks.results)).slice(0, IDS_DEFAULTS.hashLen);
  if (!hashOk) issues.push("hash 12 hex tidak cocok");
  const detailsOk = checks.results.every((r) => r.failures.every((f) => typeof f.detail === "string" && f.detail.trim().length > 0));
  if (!detailsOk) issues.push("ada failure dengan detail kosong");
  return { ok: issues.length === 0, issues };
}
