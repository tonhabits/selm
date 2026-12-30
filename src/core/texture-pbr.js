import { createHash } from "node:crypto";
import { deflateSync } from "node:zlib";

export const TEXTURE_DEFAULTS = {
  SIZE: 64,
  TILE_MM: 2000,
  ENV_WIDTH: 64,
  ENV_HEIGHT: 32,
};

export const TEXTURE_PATTERNS = { 0: "flat", 1: "brick", 2: "tile", 3: "grass", 4: "noise", 5: "wood" };

export const PBR_HONESTY_NOTES = [
  "Tekstur dan env map prosedural (rumus deterministik), bukan foto atau HDRI Poly Haven; tanpa fetch jaringan.",
  "Tidak ada normal/roughness map per kanal, tidak ada UV per-solid; tekstur adalah swatch tileable per material.",
  "Ray tracer PBR penuh tetap di Rust (selm-render); JS hanya tabel PBR, swatch PNG, env map PNG, dan MTL.",
  "Hash yang dikunci adalah hash raw RGBA, bukan byte PNG, supaya tidak rapuh terhadap versi zlib.",
];

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, Number(v) || 0));
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c) {
  const v = clamp01(c);
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function hexToRgb(hex) {
  const h = String(hex || "#cccccc").replace(/^#/, "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
}

function linearAlbedo(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => srgbToLinear(v / 255));
  return [round4(r), round4(g), round4(b), 1];
}

function srgbColor(hex) {
  return hexToRgb(hex).map((v) => round4(v / 255));
}

function materialDef(name, color, roughness, opacity, category, pattern, extra = {}) {
  return {
    name,
    color,
    albedoLinear: linearAlbedo(color),
    roughness,
    metallic: extra.metallic ?? 0,
    transmission: extra.transmission ?? 0,
    ior: extra.ior ?? 1.5,
    emission: extra.emission ?? [0, 0, 0],
    opacity,
    category,
    pattern,
  };
}

export const PBR_MATERIALS = {
  brick: materialDef("brick", "#b5651d", 0.9, 1, "masonry", 1),
  concrete: materialDef("concrete", "#9a9a9a", 0.85, 1, "structure", 4),
  wood: materialDef("wood", "#8b5a2b", 0.7, 1, "finish", 5),
  glass: materialDef("glass", "#7fb3d5", 0.1, 0.45, "glazing", 0, { transmission: 0.92 }),
  steel: materialDef("steel", "#6c7a89", 0.4, 1, "metal", 0, { metallic: 0.9 }),
  asphalt: materialDef("asphalt", "#3a3a3a", 0.95, 1, "road", 4),
  grass: materialDef("grass", "#4f8a4f", 0.95, 1, "landscape", 3),
  plaster: materialDef("plaster", "#e8e0d0", 0.8, 1, "finish", 4),
  tile: materialDef("tile", "#c96f4a", 0.6, 1, "roof", 2),
  water: materialDef("water", "#3f8fc4", 0.15, 0.7, "landscape", 0, { transmission: 0.85, ior: 1.33 }),
  fabric: materialDef("fabric", "#5b6c8f", 0.95, 1, "furniture", 0),
};

export const ENV_PRESETS = {
  day: { zenith: [0.18, 0.42, 0.85], horizon: [0.72, 0.84, 0.96], ground: [0.32, 0.30, 0.26] },
  dusk: { zenith: [0.16, 0.20, 0.42], horizon: [0.95, 0.52, 0.28], ground: [0.22, 0.18, 0.16] },
  night: { zenith: [0.02, 0.03, 0.08], horizon: [0.10, 0.12, 0.22], ground: [0.04, 0.04, 0.05] },
};

function sha12(data) {
  return createHash("sha256").update(data).digest("hex").slice(0, 12);
}

function hashI(x, y, z) {
  let h = (Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(z | 0, 2147483647)) >>> 0;
  h = Math.imul((h ^ (h >>> 13)) >>> 0, 1274126177) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return (h & 0xffffff) / 16777216;
}

export function patternFactor(pattern, point) {
  const p = point || [0, 0, 0];
  const px = Number(p[0]) || 0, py = Number(p[1]) || 0, pz = Number(p[2]) || 0;
  const pat = Number(pattern) || 0;
  if (pat === 1) {
    const u = (px + py) * 0.7071;
    const row = Math.floor(pz / 75);
    const uo = u + (row % 2 === 0 ? 0 : 112.5);
    const col = Math.floor(uo / 225);
    const fz = pz - row * 75;
    const fu = uo - col * 225;
    const v = 0.88 + 0.24 * hashI(col, row, 1);
    return fz < 8 || fu < 8 ? 0.72 * v : v;
  }
  if (pat === 2) {
    const u = (px + py) * 0.7071;
    const row = Math.floor(pz / 280);
    const col = Math.floor(u / 240);
    const fz = pz - row * 280;
    const fu = u - col * 240;
    const v = 0.9 + 0.2 * hashI(col, row, 2);
    return fz < 18 || fu < 12 ? 0.78 * v : v;
  }
  if (pat === 3) {
    const a = hashI(Math.floor(px / 180), Math.floor(py / 180), 3);
    const b = hashI(Math.floor(px / 1400), Math.floor(py / 1400), 4);
    return 0.82 + 0.22 * a + 0.18 * b;
  }
  if (pat === 4) {
    const a = hashI(Math.floor(px / 350), Math.floor(py / 350), 5);
    return 0.94 + 0.12 * a;
  }
  if (pat === 5) {
    const u = (px + py) * 0.7071;
    const col = Math.floor(u / 130);
    const v = 0.88 + 0.24 * hashI(col, Math.floor(pz / 600), 6);
    return u - col * 130 < 6 ? 0.8 * v : v;
  }
  return 1;
}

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

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

export function textureToPNG(width, height, raw) {
  const w = Math.max(1, Math.floor(Number(width) || 1));
  const h = Math.max(1, Math.floor(Number(height) || 1));
  const src = Buffer.isBuffer(raw) ? raw : Buffer.from(raw);
  const stride = w * 4;
  const scan = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    scan[y * (stride + 1)] = 0;
    src.copy(scan, y * (stride + 1) + 1, y * stride, Math.min(src.length, (y + 1) * stride));
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const idat = deflateSync(scan, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

export function textureTile(name, { size = TEXTURE_DEFAULTS.SIZE } = {}) {
  const mat = PBR_MATERIALS[name];
  if (!mat) return { ok: false, error: `Unknown material: ${name}` };
  const n = Math.max(1, Math.floor(Number(size) || TEXTURE_DEFAULTS.SIZE));
  const raw = new Uint8Array(n * n * 4);
  const vertical = mat.pattern === 1 || mat.pattern === 2 || mat.pattern === 5;
  const alpha = Math.round(clamp01(mat.opacity) * 255);
  const exactAlbedo = hexToRgb(mat.color).map((v) => srgbToLinear(v / 255));
  for (let j = 0; j < n; j++) {
    const v = ((j + 0.5) / n) * TEXTURE_DEFAULTS.TILE_MM;
    for (let i = 0; i < n; i++) {
      const u = ((i + 0.5) / n) * TEXTURE_DEFAULTS.TILE_MM;
      const point = vertical ? [u, 0, TEXTURE_DEFAULTS.TILE_MM - v] : [u, v, 0];
      const f = patternFactor(mat.pattern, point);
      const off = (j * n + i) * 4;
      for (let c = 0; c < 3; c++) {
        raw[off + c] = Math.round(linearToSrgb(clamp01(exactAlbedo[c] * f)) * 255);
      }
      raw[off + 3] = alpha;
    }
  }
  const png = textureToPNG(n, n, raw);
  return {
    name,
    size: n,
    width: n,
    height: n,
    raw,
    hash: sha12(raw),
    png,
    bytes: png.length,
  };
}

export function envMap(preset) {
  const def = ENV_PRESETS[preset];
  if (!def) return { ok: false, error: `Unknown env preset: ${preset}` };
  const w = TEXTURE_DEFAULTS.ENV_WIDTH;
  const h = TEXTURE_DEFAULTS.ENV_HEIGHT;
  const raw = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const t = (y + 0.5) / h;
    let col;
    if (t < 0.5) {
      const f = t / 0.5;
      col = def.zenith.map((z, c) => z + (def.horizon[c] - z) * f);
    } else {
      const f = (t - 0.5) / 0.5;
      col = def.horizon.map((hv, c) => hv + (def.ground[c] - hv) * f);
    }
    const px = [Math.round(linearToSrgb(col[0]) * 255), Math.round(linearToSrgb(col[1]) * 255), Math.round(linearToSrgb(col[2]) * 255), 255];
    for (let x = 0; x < w; x++) {
      const off = (y * w + x) * 4;
      raw[off] = px[0];
      raw[off + 1] = px[1];
      raw[off + 2] = px[2];
      raw[off + 3] = px[3];
    }
  }
  const png = textureToPNG(w, h, raw);
  return { preset, width: w, height: h, raw, hash: sha12(raw), png, bytes: png.length };
}

function usageByMaterial(design) {
  const usage = {};
  for (const el of design?.elements || []) {
    if (!el.material) continue;
    usage[el.material] = (usage[el.material] || 0) + 1;
  }
  return usage;
}

export function pbrSummary(design) {
  const usage = usageByMaterial(design);
  const used = [];
  for (const name of Object.keys(PBR_MATERIALS)) {
    const count = usage[name] || 0;
    if (!count) continue;
    const tile = textureTile(name);
    used.push({ name, usage: count, pattern: PBR_MATERIALS[name].pattern, hash: tile.hash });
  }
  const envNames = Object.keys(ENV_PRESETS);
  const hash = sha12(JSON.stringify({
    materials: Object.keys(PBR_MATERIALS).length,
    used: used.map((u) => ({ name: u.name, usage: u.usage, pattern: u.pattern, hash: u.hash })),
    env: envNames,
  }));
  return { materials: Object.keys(PBR_MATERIALS).length, used, env: envNames.length, hash };
}

export function materialsMTL() {
  const lines = ["# SELM PBR materials (procedural, not Poly Haven photos)"];
  for (const m of Object.values(PBR_MATERIALS)) {
    const [r, g, b] = srgbColor(m.color);
    lines.push(`newmtl ${m.name}`);
    lines.push(`Kd ${r} ${g} ${b}`);
    lines.push(`Ns ${Math.round((1 - m.roughness) * 1000)}`);
    lines.push(`Pr ${round4(m.roughness)}`);
    lines.push(`Pm ${round4(m.metallic)}`);
    lines.push(`Ni ${round4(m.ior)}`);
    lines.push(`d ${round4(m.opacity)}`);
  }
  const text = lines.join("\n") + "\n";
  return { text, materials: Object.keys(PBR_MATERIALS).length, hash: sha12(text) };
}

export function validatePBR(design) {
  const summary = pbrSummary(design);
  const tiles = Object.keys(PBR_MATERIALS).map((name) => ({ name, tile: textureTile(name) }));
  const envs = Object.keys(ENV_PRESETS).map((p) => ({ preset: p, env: envMap(p) }));
  const mtl = materialsMTL();
  const checks = [
    { name: "materials", ok: summary.materials === 11, detail: `${summary.materials} materials` },
    { name: "tiles", ok: tiles.every((t) => t.tile.raw.length === 64 * 64 * 4 && t.tile.hash.length === 12), detail: `${tiles.length} tiles 64x64 RGBA` },
    { name: "png", ok: tiles.every((t) => t.tile.png[0] === 0x89 && t.tile.png[1] === 0x50 && t.tile.png[2] === 0x4e && t.tile.png[3] === 0x47), detail: "PNG magic OK" },
    { name: "env", ok: envs.every((e) => e.env.raw.length === 64 * 32 * 4), detail: `${envs.length} env presets 64x32` },
    { name: "pattern", ok: patternFactor(0, [0, 0, 0]) === 1, detail: "pattern 0 flat = 1" },
    { name: "mtl", ok: mtl.materials === 11 && (mtl.text.match(/^newmtl /gm) || []).length === 11, detail: `${mtl.materials} newmtl` },
  ];
  const hash = sha12(`${summary.hash}:${mtl.hash}:${checks.map((c) => `${c.name}:${c.ok}`).join(",")}`);
  return { ok: checks.every((c) => c.ok), checks, summary, hash };
}
