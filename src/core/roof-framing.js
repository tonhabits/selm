export const TRUSS_DEFAULTS = Object.freeze({
  spacingMm: 600,
  memberW: 90,
  memberH: 200,
  timberDensityKgM3: 500,
  maxTrusses: 200,
  minSpanMm: 600,
  layer: "S-TRUSS",
  hashLen: 12,
});

export const TRUSS_HONESTY_NOTES = [
  "Generator geometri + takeoff kasar rangka atap gable — bukan desain struktur (tanpa cek lendutan/momen/kapasitas).",
  "Tanpa sambungan/baut, bracing/ikatan angin, gording/purlin, lisplang, atau penutup atap.",
  "Hanya kuda-kuda gable 2D dari params atap yang ada; bukan kuda-kuda hip/mansard/flat atau optimasi material.",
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

const DEG = Math.PI / 180;

function round(v, digits = 3) {
  const f = 10 ** digits;
  const r = Math.round(v * f) / f;
  return Object.is(r, -0) ? 0 : r;
}

function mergeOpts(opts = {}) {
  return { ...TRUSS_DEFAULTS, ...(opts && typeof opts === "object" ? opts : {}) };
}

function num(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function roofSpecOf(element) {
  if (!element || element.type !== "roof") return null;
  const p = element.params || {};
  return {
    x: num(p.x, 0),
    y: num(p.y, 0),
    w: num(p.w, 0),
    d: num(p.d, 0),
    pitch: num(p.pitch, 30),
    overhang: num(p.overhang, 300),
    baseZ: num(p.baseZ, 2500),
  };
}

export function trussPositions(spec, opts = {}) {
  const cfg = mergeOpts(opts);
  if (!spec || spec.d < cfg.minSpanMm) return [];
  const spacing = cfg.spacingMm > 0 ? cfg.spacingMm : TRUSS_DEFAULTS.spacingMm;
  const start = spec.x - spec.overhang;
  const end = spec.x + spec.w + spec.overhang;
  const positions = [];
  for (let i = 0; i < cfg.maxTrusses; i++) {
    const x = start + i * spacing;
    if (x > end + 1e-9) break;
    positions.push(round(x, 6));
  }
  return positions;
}

export function trussMembers(spec, px, opts = {}) {
  const cfg = mergeOpts(opts);
  const half = spec.d / 2 + spec.overhang;
  const ridgeY = spec.y + spec.d / 2;
  const eaveZ = spec.baseZ;
  const apexZ = eaveZ + Math.tan(spec.pitch * DEG) * half;
  const leftEaveY = spec.y - spec.overhang;
  const rightEaveY = spec.y + spec.d + spec.overhang;
  const rafterLen = Math.hypot(half, apexZ - eaveZ);
  const tieLen = spec.d + 2 * spec.overhang;
  const kingLen = apexZ - eaveZ;
  const members = [
    { kind: "tie", x1: px, y1: leftEaveY, z1: eaveZ, x2: px, y2: rightEaveY, z2: eaveZ, lengthMm: tieLen },
    { kind: "rafter", x1: px, y1: leftEaveY, z1: eaveZ, x2: px, y2: ridgeY, z2: apexZ, lengthMm: rafterLen },
    { kind: "rafter", x1: px, y1: rightEaveY, z1: eaveZ, x2: px, y2: ridgeY, z2: apexZ, lengthMm: rafterLen },
    { kind: "kingpost", x1: px, y1: ridgeY, z1: eaveZ, x2: px, y2: ridgeY, z2: apexZ, lengthMm: kingLen },
  ];
  return { apexZ, half, ridgeY, eaveZ, members };
}

export function roofFraming(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const rows = [];
  for (const element of design?.elements || []) {
    const spec = roofSpecOf(element);
    if (!spec) continue;
    const positions = trussPositions(spec, cfg);
    const roofId = element.id || "roof";
    positions.forEach((px, trussIndex) => {
      const trussId = `truss_${String(trussIndex + 1).padStart(4, "0")}`;
      const { members } = trussMembers(spec, px, cfg);
      members.forEach((m, memberIndex) => {
        rows.push({
          roof: roofId,
          truss: trussId,
          index: trussIndex,
          member: memberIndex,
          kind: m.kind,
          x1: round(m.x1, 6),
          y1: round(m.y1, 6),
          z1: round(m.z1, 6),
          x2: round(m.x2, 6),
          y2: round(m.y2, 6),
          z2: round(m.z2, 6),
          lengthMm: m.lengthMm,
          x: px,
        });
      });
    });
  }
  return rows;
}

export function roofFramingSummary(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const rows = roofFraming(design, cfg);
  const trussKeys = new Set(rows.map((r) => `${r.roof}:${r.truss}`));
  const totalLengthMm = rows.reduce((sum, r) => sum + r.lengthMm, 0);
  const volumeM3 = totalLengthMm * cfg.memberW * cfg.memberH / 1e9;
  const massKg = volumeM3 * cfg.timberDensityKgM3;
  const canonical = rows.map((r) => `${r.roof}:${r.truss}:${r.kind}:${round(r.lengthMm, 3)}`).join("\n");
  const hash = sha256Hex(canonical).slice(0, cfg.hashLen);
  return {
    trusses: trussKeys.size,
    members: rows.length,
    totalLengthMm: round(totalLengthMm, 3),
    volumeM3: round(volumeM3, 4),
    massKg: round(massKg, 2),
    hash,
  };
}

function fmtTrim(value, digits) {
  const s = value.toFixed(digits).replace(/0+$/, "").replace(/\.$/, "");
  return s === "-0" || s === "" ? "0" : s;
}

export function roofFramingToCSV(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const rows = roofFraming(design, cfg);
  const lines = ["truss,member,kind,x_mm,length_mm,volume_m3,mass_kg"];
  for (const r of rows) {
    const volume = r.lengthMm * cfg.memberW * cfg.memberH / 1e9;
    const mass = volume * cfg.timberDensityKgM3;
    lines.push([
      r.truss,
      r.member,
      r.kind,
      fmtTrim(r.x, 3),
      fmtTrim(round(r.lengthMm, 3), 3),
      volume.toFixed(4),
      mass.toFixed(2),
    ].join(","));
  }
  return lines.join("\n") + "\n";
}

export function validateRoofFraming(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const rows = roofFraming(design, cfg);
  const issues = [];
  const trusses = new Set(rows.map((r) => `${r.roof}:${r.truss}`)).size;
  const members = rows.length;
  if (members !== trusses * 4) issues.push(`members ${members} != 4 x trusses ${trusses}`);
  const groups = new Map();
  for (const r of rows) {
    const key = `${r.roof}:${r.truss}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  for (const [key, list] of groups) {
    if (list.length !== 4) issues.push(`${key}: expected 4 members, got ${list.length}`);
    const kinds = list.map((r) => r.kind);
    if (kinds.join(",") !== "tie,rafter,rafter,kingpost") issues.push(`${key}: member order ${kinds.join(",")}`);
    for (const r of list) {
      if (!(r.lengthMm > 0)) issues.push(`${key}: non-positive length`);
    }
  }
  for (const element of design?.elements || []) {
    const spec = roofSpecOf(element);
    if (!spec) continue;
    const half = spec.d / 2 + spec.overhang;
    const apexZ = spec.baseZ + Math.tan(spec.pitch * DEG) * half;
    if (!(apexZ > spec.baseZ)) issues.push(`${element.id || "roof"}: apexZ <= eaveZ`);
  }
  return { ok: issues.length === 0, issues, trusses, members };
}

function memberSolid(member, px, cfg) {
  const halfW = cfg.memberW / 2;
  const halfH = cfg.memberH / 2;
  const dy = member.y2 - member.y1;
  const dz = member.z2 - member.z1;
  const len = Math.hypot(dy, dz) || 1;
  const ny = -dz / len;
  const nz = dy / len;
  const quad = [
    [member.y1 - ny * halfH, member.z1 - nz * halfH],
    [member.y2 - ny * halfH, member.z2 - nz * halfH],
    [member.y2 + ny * halfH, member.z2 + nz * halfH],
    [member.y1 + ny * halfH, member.z1 + nz * halfH],
  ].map(([y, z]) => [round(y, 4), round(z, 4)]);
  const x0 = round(px - halfW, 4);
  const x1 = round(px + halfW, 4);
  const vertices = [
    ...quad.map(([y, z]) => [x0, y, z]),
    ...quad.map(([y, z]) => [x1, y, z]),
  ];
  const faces = [
    [0, 3, 2, 1],
    [4, 5, 6, 7],
    [0, 1, 5, 4],
    [1, 2, 6, 5],
    [2, 3, 7, 6],
    [3, 0, 4, 7],
  ];
  return { vertices, faces };
}

export function makeRoofFraming(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const elements = [];
  for (const element of design?.elements || []) {
    const spec = roofSpecOf(element);
    if (!spec) continue;
    const roofId = element.id || "roof";
    const positions = trussPositions(spec, cfg);
    positions.forEach((px, trussIndex) => {
      const trussId = `truss_${String(trussIndex + 1).padStart(4, "0")}`;
      const { members } = trussMembers(spec, px, cfg);
      elements.push({
        type: "truss",
        layer: cfg.layer,
        material: "timber",
        name: `Roof truss ${trussId}`,
        params: {
          trussId,
          roofId,
          spanMm: round(spec.d + 2 * spec.overhang, 3),
          spacingMm: cfg.spacingMm,
          members: members.length,
        },
        solids: members.map((m) => memberSolid(m, px, cfg)),
      });
    });
  }
  return elements;
}
