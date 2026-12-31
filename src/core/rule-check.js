import { DEFAULT_MATERIALS } from "./materials.js";

export const RULE_DEFAULTS = {
  minWallHeightMm: 2400,
  minDoorWidthMm: 800,
  minWindowWidthMm: 600,
  minRoomAreaM2: 3.0,
  minBedroomAreaM2: 6.0,
};

export const RULE_HONESTY_NOTES = [
  "IDS subset: peta aturan tetap berbasis properti elemen, tanpa parser XML IDS",
  "bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA)",
  "luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum",
];

export const RULE_SET = [
  { id: "R01", title: "Tinggi dinding minimum", severity: "error" },
  { id: "R02", title: "Lebar pintu minimum", severity: "error" },
  { id: "R03", title: "Lebar jendela minimum", severity: "warning" },
  { id: "R04", title: "Luas ruang minimum", severity: "warning" },
  { id: "R05", title: "Awalan layer sesuai tipe", severity: "warning" },
  { id: "R06", title: "Material dikenal", severity: "warning" },
];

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

function numberOr(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  return {
    minWallHeightMm: numberOr(o.minWallHeightMm, RULE_DEFAULTS.minWallHeightMm),
    minDoorWidthMm: numberOr(o.minDoorWidthMm, RULE_DEFAULTS.minDoorWidthMm),
    minWindowWidthMm: numberOr(o.minWindowWidthMm, RULE_DEFAULTS.minWindowWidthMm),
    minRoomAreaM2: numberOr(o.minRoomAreaM2, RULE_DEFAULTS.minRoomAreaM2),
    minBedroomAreaM2: numberOr(o.minBedroomAreaM2, RULE_DEFAULTS.minBedroomAreaM2),
  };
}

function round4(v) {
  const n = Number(v) || 0;
  const r = Math.round((n + Number.EPSILON) * 10000) / 10000;
  return Object.is(r, -0) ? 0 : r;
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

export function roomBoxes(design) {
  const rooms = [];
  for (const el of sortedElements(design)) {
    if (el.type !== "floor") continue;
    const p = el.params?.polygon;
    if (!Array.isArray(p) || p.length !== 4) continue;
    const xs = p.map((q) => Number(q?.[0]));
    const ys = p.map((q) => Number(q?.[1]));
    if (![...xs, ...ys].every((v) => Number.isFinite(v))) continue;
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const w = maxX - minX;
    const h = maxY - minY;
    const name = el.params?.room?.name ?? el.name ?? el.id ?? "";
    rooms.push({
      id: String(el.id ?? ""),
      name: String(name),
      w,
      h,
      areaMm2: w * h,
    });
  }
  rooms.sort(cmpId);
  return rooms;
}

export function ruleChecks(design, opts = {}) {
  const cfg = resolveOpts(opts);
  const elements = sortedElements(design);
  const knownMaterials = new Set([
    ...Object.keys(DEFAULT_MATERIALS),
    ...Object.keys(design?.materials && typeof design.materials === "object" ? design.materials : {}),
  ]);

  const ruleById = new Map(RULE_SET.map((r) => [r.id, { ...r, checked: 0, failures: [] }]));
  const bump = (id, element, detail) => {
    const rule = ruleById.get(id);
    rule.failures.push({ element: String(element ?? ""), detail });
  };

  for (const el of elements) {
    const id = String(el.id ?? "");

    if (el.type === "wall") {
      const r = ruleById.get("R01");
      r.checked++;
      const raw = Number(el.params?.height);
      if (!Number.isFinite(raw) || raw < cfg.minWallHeightMm) {
        bump("R01", id, `height=${Number.isFinite(raw) ? raw : 0} < ${cfg.minWallHeightMm}`);
      }
    }

    const openings = Array.isArray(el.params?.openings) ? el.params.openings : [];
    for (const o of openings) {
      if (!o || typeof o !== "object") continue;
      if (o.kind === "door") {
        const r = ruleById.get("R02");
        r.checked++;
        const raw = Number(o.width);
        if (!Number.isFinite(raw) || raw < cfg.minDoorWidthMm) {
          bump("R02", id, `width=${Number.isFinite(raw) ? raw : 0} < ${cfg.minDoorWidthMm}`);
        }
      } else if (o.kind === "window") {
        const r = ruleById.get("R03");
        r.checked++;
        const raw = Number(o.width);
        if (!Number.isFinite(raw) || raw < cfg.minWindowWidthMm) {
          bump("R03", id, `width=${Number.isFinite(raw) ? raw : 0} < ${cfg.minWindowWidthMm}`);
        }
      }
    }

    const prefix = LAYER_PREFIX[el.type];
    if (prefix) {
      const r = ruleById.get("R05");
      r.checked++;
      const layer = String(el.layer ?? "");
      if (!layer.startsWith(prefix)) bump("R05", id, `layer=${layer || "(none)"} != ${prefix}`);
    }

    if (el.material !== null && el.material !== undefined) {
      const r = ruleById.get("R06");
      r.checked++;
      const mat = String(el.material);
      if (!knownMaterials.has(mat)) bump("R06", id, `material=${mat} unknown`);
    }
  }

  for (const room of roomBoxes(design)) {
    const r = ruleById.get("R04");
    r.checked++;
    const min = room.name.startsWith("bedroom") ? cfg.minBedroomAreaM2 : cfg.minRoomAreaM2;
    const areaM2 = room.areaMm2 / 1e6;
    if (!(areaM2 >= min)) bump("R04", room.id, `${round4(areaM2)} m2 < ${min}`);
  }

  const results = RULE_SET.map((meta) => {
    const rule = ruleById.get(meta.id);
    return {
      id: rule.id,
      title: rule.title,
      severity: rule.severity,
      checked: rule.checked,
      failures: rule.failures,
    };
  });
  const total = results.reduce((sum, r) => sum + r.checked, 0);
  const failed = results.reduce((sum, r) => sum + r.failures.length, 0);
  const passed = total - failed;
  return { ok: failed === 0, total, passed, failed, results };
}

export function rulesSummary(design, opts = {}) {
  const checks = ruleChecks(design, opts);
  const failures = [];
  for (const r of checks.results) {
    for (const f of r.failures) {
      failures.push({ rule: r.id, element: f.element, detail: f.detail });
    }
  }
  const hash = sha256Hex(JSON.stringify(checks.results)).slice(0, 12);
  return {
    ok: checks.ok,
    rules: RULE_SET.length,
    total: checks.total,
    passed: checks.passed,
    failed: checks.failed,
    failures,
    hash,
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function ruleCheckToCSV(design, opts = {}) {
  const checks = ruleChecks(design, opts);
  const lines = ["rule,title,severity,element,detail,ok"];
  for (const r of checks.results) {
    if (r.failures.length === 0) {
      lines.push([
        csvCell(r.id),
        csvCell(r.title),
        csvCell(r.severity),
        "",
        csvCell(`passed ${r.checked}/${r.checked}`),
        "true",
      ].join(","));
    } else {
      for (const f of r.failures) {
        lines.push([
          csvCell(r.id),
          csvCell(r.title),
          csvCell(r.severity),
          csvCell(f.element),
          csvCell(f.detail),
          "false",
        ].join(","));
      }
    }
  }
  return lines.join("\n");
}

export function validateRuleCheck(design, opts = {}) {
  const checks = ruleChecks(design, opts);
  const summary = rulesSummary(design, opts);
  const ids = checks.results.map((r) => r.id);
  const expectedIds = RULE_SET.map((r) => r.id);
  const rulesOk = checks.results.length === RULE_SET.length && ids.every((id, i) => id === expectedIds[i]);
  const hashOk = /^[0-9a-f]{12}$/.test(summary.hash) && summary.hash === sha256Hex(JSON.stringify(checks.results)).slice(0, 12);
  const detailsOk = checks.results.every((r) => r.failures.every((f) => typeof f.detail === "string" && f.detail.trim().length > 0));
  const items = [
    { name: "rules", ok: rulesOk, detail: `${checks.results.length}/${RULE_SET.length} rules (${ids.join(",")})` },
    { name: "hash", ok: hashOk, detail: `hash ${summary.hash}` },
    { name: "details", ok: detailsOk, detail: detailsOk ? "all failure details non-empty" : "empty failure detail" },
  ];
  return { ok: items.every((c) => c.ok), checks: items, hash: summary.hash };
}
