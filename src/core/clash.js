import { solidsBounds } from "./solids.js";

export const CLASH_DEFAULTS = {
  tolMm: 1,
  minOverlapMm3: 1000,
  ignoreTypes: ["label"],
  ignoreLayers: ["A-ANNO"],
  maxPairs: 20000,
  layer: "C-CLASH",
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

function round4(v) {
  const n = Number(v) || 0;
  const r = Math.round((n + Number.EPSILON) * 10000) / 10000;
  return Object.is(r, -0) ? 0 : r;
}

function numberOr(v, fallback) {
  if (v === undefined || v === null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  return {
    tolMm: numberOr(o.tolMm, CLASH_DEFAULTS.tolMm),
    minOverlapMm3: numberOr(o.minOverlapMm3, CLASH_DEFAULTS.minOverlapMm3),
    ignoreTypes: Array.isArray(o.ignoreTypes) ? o.ignoreTypes.map(String) : CLASH_DEFAULTS.ignoreTypes.slice(),
    ignoreLayers: Array.isArray(o.ignoreLayers) ? o.ignoreLayers.map(String) : CLASH_DEFAULTS.ignoreLayers.slice(),
    maxPairs: Math.max(0, Math.floor(numberOr(o.maxPairs, CLASH_DEFAULTS.maxPairs))),
    layer: o.layer ? String(o.layer) : CLASH_DEFAULTS.layer,
  };
}

export function elementBox(el) {
  if (!el || typeof el !== "object") return null;
  if (!Array.isArray(el.solids) || el.solids.length === 0) return null;
  const b = solidsBounds(el.solids);
  if (!b || !Array.isArray(b.min) || !Array.isArray(b.max)) return null;
  if (![...b.min, ...b.max].every((v) => Number.isFinite(v))) return null;
  return {
    id: String(el.id ?? ""),
    type: String(el.type ?? ""),
    layer: String(el.layer ?? ""),
    min: b.min.slice(),
    max: b.max.slice(),
  };
}

function boxesFor(design, opts) {
  const cfg = resolveOpts(opts);
  const ignoreTypes = new Set(cfg.ignoreTypes);
  const ignoreLayers = new Set(cfg.ignoreLayers);
  const elements = Array.isArray(design?.elements) ? design.elements : [];
  const boxes = [];
  for (const el of elements) {
    if (!el || typeof el !== "object") continue;
    if (ignoreTypes.has(String(el.type ?? ""))) continue;
    if (ignoreLayers.has(String(el.layer ?? ""))) continue;
    const box = elementBox(el);
    if (box) boxes.push(box);
  }
  boxes.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return { boxes, cfg };
}

function computeClashes(design, opts = {}) {
  const { boxes, cfg } = boxesFor(design, opts);
  const totalPairs = boxes.length * (boxes.length - 1) / 2;
  const truncated = totalPairs > cfg.maxPairs;
  const limit = truncated ? cfg.maxPairs : totalPairs;
  const clashes = [];
  let pairsChecked = 0;
  outer:
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      if (pairsChecked >= limit) break outer;
      pairsChecked++;
      const A = boxes[i];
      const B = boxes[j];
      const overlap = [];
      for (let k = 0; k < 3; k++) {
        const lo = Math.max(A.min[k], B.min[k]);
        const hi = Math.min(A.max[k], B.max[k]);
        overlap.push(hi - lo);
      }
      if (overlap.some((v) => v <= cfg.tolMm)) continue;
      const volumeMm3 = overlap[0] * overlap[1] * overlap[2];
      if (!(volumeMm3 > cfg.minOverlapMm3)) continue;
      const center = [0, 1, 2].map((k) => (Math.max(A.min[k], B.min[k]) + Math.min(A.max[k], B.max[k])) / 2);
      const [a, b] = A.id <= B.id ? [A, B] : [B, A];
      clashes.push({
        pairKey: `${a.id}|${b.id}`,
        a: a.id,
        b: b.id,
        kind: `${a.type}/${b.type}`,
        overlap,
        volumeMm3,
        center,
      });
    }
  }
  clashes.sort((x, y) => (x.pairKey < y.pairKey ? -1 : x.pairKey > y.pairKey ? 1 : 0));
  const result = clashes.map((c, i) => ({
    id: `clash_${String(i + 1).padStart(4, "0")}`,
    a: c.a,
    b: c.b,
    kind: c.kind,
    overlap: c.overlap,
    volumeMm3: c.volumeMm3,
    center: c.center,
  }));
  return { boxes, clashes: result, pairsChecked, truncated };
}

export function findClashes(design, opts = {}) {
  return computeClashes(design, opts).clashes;
}

export function clashBoxes(design, opts = {}) {
  return boxesFor(design, opts).boxes;
}

export function clashSummary(design, opts = {}) {
  const r = computeClashes(design, opts);
  let totalVolumeMm3 = 0;
  const byKind = {};
  for (const c of r.clashes) {
    totalVolumeMm3 += c.volumeMm3;
    byKind[c.kind] = (byKind[c.kind] || 0) + 1;
  }
  const canonical = r.clashes
    .map((c) => `${c.id}|${c.a}|${c.b}|${c.overlap[0]}|${c.overlap[1]}|${c.overlap[2]}|${c.volumeMm3}`)
    .join("\n");
  return {
    ok: true,
    elements: r.boxes.length,
    pairsChecked: r.pairsChecked,
    clashes: r.clashes.length,
    totalVolumeMm3,
    totalVolumeM3: round4(totalVolumeMm3 / 1e9),
    byKind,
    truncated: r.truncated,
    hash: sha256Hex(canonical).slice(0, 12),
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function clashToCSV(result) {
  const list = Array.isArray(result) ? result : (Array.isArray(result?.clashes) ? result.clashes : []);
  const lines = ["clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3"];
  for (const c of list) {
    const ov = Array.isArray(c?.overlap) ? c.overlap : [0, 0, 0];
    const dx = Math.round(Number(ov[0]) || 0);
    const dy = Math.round(Number(ov[1]) || 0);
    const dz = Math.round(Number(ov[2]) || 0);
    const vol = Number(c?.volumeMm3) || 0;
    lines.push([
      csvCell(c?.id ?? ""),
      csvCell(c?.a ?? ""),
      csvCell(c?.b ?? ""),
      csvCell(c?.kind ?? ""),
      dx,
      dy,
      dz,
      Math.round(vol),
      round4(vol / 1e9).toFixed(4),
    ].join(","));
  }
  return lines.join("\n");
}

export function validateClash(result) {
  const list = Array.isArray(result) ? result : (Array.isArray(result?.clashes) ? result.clashes : []);
  const issues = [];
  let totalMm3 = 0;
  for (const c of list) {
    const id = c?.id ?? "?";
    if (!c || typeof c !== "object" || !c.a || !c.b) issues.push(`clash ${id} missing a or b`);
    const ov = Array.isArray(c?.overlap) ? c.overlap : [];
    const dx = Number(ov[0]);
    const dy = Number(ov[1]);
    const dz = Number(ov[2]);
    const vol = Number(c?.volumeMm3);
    if (!Number.isFinite(vol) || vol <= 0) {
      issues.push(`clash ${id} volumeMm3 must be > 0`);
    } else {
      totalMm3 += vol;
      const expected = dx * dy * dz;
      if (!Number.isFinite(expected) || Math.abs(vol - expected) > 1e-6) {
        issues.push(`clash ${id} volumeMm3 does not equal dx*dy*dz`);
      }
    }
  }
  return {
    ok: issues.length === 0,
    issues,
    clashes: list.length,
    totalVolumeM3: round4(totalMm3 / 1e9),
  };
}
