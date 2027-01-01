import { deg2rad, rad2deg, clamp, round } from "./math.js";

export const CLIMATE_DEFAULTS = Object.freeze({
  sample: "jakarta",
  albedo: 0.2,
  comfortMin: 20,
  comfortMax: 26,
  rhMin: 30,
  rhMax: 70,
  hashLen: 12,
});

export const CLIMATE_HONESTY_NOTES = Object.freeze([
  "Bukan file EPW — hanya 3 set normal bulanan bawaan; tidak ada impor EPW/AMY/METP.",
  "Bukan simulasi termal/daylight — tidak ada EnergyPlus/Radiance/CFD, tanpa massa termal, tanpa peredupan/ATR.",
  "Radiasi per orientasi adalah indeks relatif, comfort memakai pita suhu tetap 20–26 °C / RH 30–70 %, bukan standar kenyamanan (ASHRAE 55 / SNI) yang bisa dipertanggungjawabkan.",
]);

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

function deepFreeze(obj) {
  for (const v of Object.values(obj)) {
    if (v && typeof v === "object") deepFreeze(v);
  }
  return Object.freeze(obj);
}

function makeSample(key, name, lat, lon, tz, tDry, rh, ghi) {
  const months = tDry.map((t, i) => ({
    month: i + 1,
    tDryBulb: t,
    rh: rh[i],
    ghi: ghi[i],
  }));
  return deepFreeze({ key, name, lat, lon, tz, months });
}

export const CLIMATE_SAMPLES = deepFreeze({
  jakarta: makeSample(
    "jakarta", "Jakarta", -6.2, 106.8, 7,
    [26.8, 27.0, 27.4, 27.8, 28.0, 27.9, 27.7, 27.8, 28.0, 28.4, 28.1, 27.4],
    [81, 80, 79, 77, 76, 75, 74, 73, 74, 76, 78, 80],
    [4.2, 4.4, 4.8, 5.0, 5.1, 5.2, 5.3, 5.5, 5.7, 5.9, 5.4, 4.6],
  ),
  singapore: makeSample(
    "singapore", "Singapore", 1.35, 103.82, 8,
    [26.8, 27.1, 27.5, 27.8, 28.0, 28.1, 28.3, 28.2, 28.0, 27.9, 27.6, 27.2],
    [84, 83, 82, 81, 79, 77, 76, 76, 77, 79, 81, 83],
    [4.1, 4.5, 4.8, 5.0, 5.1, 5.2, 5.3, 5.4, 5.5, 5.9, 5.1, 4.4],
  ),
  london: makeSample(
    "london", "London", 51.51, -0.13, 0,
    [4.6, 4.8, 6.8, 9.2, 12.6, 15.4, 17.7, 17.3, 14.8, 11.2, 7.4, 4.9],
    [87, 84, 80, 76, 73, 72, 71, 73, 76, 80, 83, 86],
    [0.5, 1.0, 1.9, 3.0, 4.2, 5.0, 5.4, 4.8, 3.4, 2.0, 0.9, 0.5],
  ),
});

export function climateSampleOf(key) {
  if (typeof key !== "string") return null;
  return CLIMATE_SAMPLES[key] || null;
}

function resolveSample(sample) {
  if (typeof sample === "string") return climateSampleOf(sample);
  if (sample && typeof sample === "object" && Array.isArray(sample.months)) return sample;
  if (sample === undefined || sample === null) return climateSampleOf(CLIMATE_DEFAULTS.sample);
  return null;
}

function declinationDeg(day) {
  return 23.44 * Math.sin(deg2rad((360 / 365) * (284 + day)));
}

export function sunPosition({ day = 80, hour = 12, lat = -6.2, lon = 106.8, tz = 7 } = {}) {
  const dec = declinationDeg(day);
  const solarHour = hour - tz + lon / 15;
  const ha = deg2rad((solarHour - 12) * 15);
  const latR = deg2rad(lat);
  const decR = deg2rad(dec);
  const sinAlt = clamp(Math.sin(latR) * Math.sin(decR) + Math.cos(latR) * Math.cos(decR) * Math.cos(ha), -1, 1);
  const altitude = rad2deg(Math.asin(sinAlt));
  const cosAlt = Math.cos(deg2rad(altitude));
  const cosAz = clamp((Math.sin(decR) - Math.sin(latR) * sinAlt) / (Math.cos(latR) * cosAlt || 1e-9), -1, 1);
  let azimuth = rad2deg(Math.acos(cosAz));
  if (ha > 0) azimuth = 360 - azimuth;
  azimuth = ((azimuth % 360) + 360) % 360;
  return { altitude: round(altitude, 2), azimuth: round(azimuth, 2) };
}

export function dayLengthHours({ day = 80, lat = -6.2 } = {}) {
  const dec = declinationDeg(day);
  const x = -Math.tan(deg2rad(lat)) * Math.tan(deg2rad(dec));
  if (x <= -1) return 24;
  if (x >= 1) return 0;
  return round((2 * rad2deg(Math.acos(x))) / 15, 2);
}

export function sunPath({ sample = CLIMATE_DEFAULTS.sample, dayStep = 30, hourStep = 4 } = {}) {
  const s = resolveSample(sample);
  if (!s) return { points: [] };
  const dStep = Number.isFinite(Number(dayStep)) && Number(dayStep) > 0 ? Math.round(Number(dayStep)) : 30;
  const hStep = Number.isFinite(Number(hourStep)) && Number(hourStep) > 0 ? Number(hourStep) : 4;
  const points = [];
  for (let m = 1; m <= 12; m++) {
    const day = 1 + ((m - 1) * dStep) % 365;
    for (let h = 0; h < 24; h += hStep) {
      const p = sunPosition({ day, hour: h, lat: s.lat, lon: s.lon, tz: s.tz });
      points.push({
        month: m,
        day,
        hour: round(h, 2),
        azimuth: p.azimuth,
        altitude: p.altitude,
        below: p.altitude < 0,
      });
    }
  }
  return { points };
}

export function solarByOrientation({ sample = CLIMATE_DEFAULTS.sample, albedo = CLIMATE_DEFAULTS.albedo } = {}) {
  const s = resolveSample(sample);
  if (!s) return { N: 0, E: 0, S: 0, W: 0, roof: 0 };
  const a = Number.isFinite(Number(albedo)) ? Number(albedo) : CLIMATE_DEFAULTS.albedo;
  const acc = { N: 0, E: 0, S: 0, W: 0, roof: 0 };
  const az = { N: 0, E: 90, S: 180, W: 270 };
  for (let m = 1; m <= 12; m++) {
    const month = s.months[m - 1];
    const day = Math.min(365, 15 + (m - 1) * 30);
    const hour = 12 + s.tz - s.lon / 15;
    const sun = sunPosition({ day, hour, lat: s.lat, lon: s.lon, tz: s.tz });
    acc.roof += month.ghi * 30;
    for (const [dir, azDeg] of Object.entries(az)) {
      const factor = 0.25 + 0.25 * Math.cos(deg2rad(azDeg - sun.azimuth));
      acc[dir] += month.ghi * 30 * (0.15 + factor + a * 0.15);
    }
  }
  return {
    N: round(acc.N, 1),
    E: round(acc.E, 1),
    S: round(acc.S, 1),
    W: round(acc.W, 1),
    roof: round(acc.roof, 1),
  };
}

function triCdf(x, a, c, b) {
  if (x <= a) return 0;
  if (x >= b) return 1;
  if (x <= c) return ((x - a) ** 2) / ((b - a) * (c - a));
  return 1 - ((b - x) ** 2) / ((b - a) * (b - c));
}

export function comfortMonths({
  sample = CLIMATE_DEFAULTS.sample,
  comfortMin = CLIMATE_DEFAULTS.comfortMin,
  comfortMax = CLIMATE_DEFAULTS.comfortMax,
  rhMin = CLIMATE_DEFAULTS.rhMin,
  rhMax = CLIMATE_DEFAULTS.rhMax,
} = {}) {
  const s = resolveSample(sample);
  if (!s) return [];
  const lo = Math.min(Number(comfortMin), Number(comfortMax));
  const hi = Math.max(Number(comfortMin), Number(comfortMax));
  return s.months.map((m) => {
    const a = m.tDryBulb - 6;
    const b = m.tDryBulb + 6;
    const c = m.tDryBulb;
    const pTemp = clamp(triCdf(hi, a, c, b) - triCdf(lo, a, c, b), 0, 1);
    const rhOk = m.rh >= Number(rhMin) && m.rh <= Number(rhMax);
    return { month: m.month, comfortPct: round(100 * pTemp * (rhOk ? 1 : 0), 1) };
  });
}

export function climateSummary({ sample = CLIMATE_DEFAULTS.sample } = {}) {
  const s = resolveSample(sample);
  if (!s) return null;
  const months = s.months;
  const mean = (fn) => months.reduce((acc, m) => acc + fn(m), 0) / months.length;
  const comfort = comfortMonths({ sample: s });
  const payload = {
    sample: s.key,
    lat: s.lat,
    lon: s.lon,
    tz: s.tz,
    annualMeanTempC: round(mean((m) => m.tDryBulb), 1),
    annualMeanRh: round(mean((m) => m.rh), 1),
    annualGhiM2: round(months.reduce((acc, m) => acc + m.ghi * 30, 0), 1),
    comfortPct: round(comfort.reduce((acc, c) => acc + c.comfortPct, 0) / comfort.length, 1),
    solar: solarByOrientation({ sample: s }),
    months: months.length,
  };
  const hash = sha256Hex(stableStringify(payload)).slice(0, CLIMATE_DEFAULTS.hashLen);
  return { ...payload, hash };
}

export function climateToCSV({ sample = CLIMATE_DEFAULTS.sample } = {}) {
  const s = resolveSample(sample);
  const lines = ["month,t_dry_bulb,rh,ghi_kwh_m2_day,comfort_pct"];
  if (!s) return lines[0];
  const comfort = comfortMonths({ sample: s });
  for (let i = 0; i < s.months.length; i++) {
    const m = s.months[i];
    lines.push(`${m.month},${m.tDryBulb.toFixed(1)},${Math.round(m.rh)},${m.ghi.toFixed(1)},${comfort[i].comfortPct.toFixed(1)}`);
  }
  return lines.join("\n");
}

export function validateClimate({ sample = CLIMATE_DEFAULTS.sample } = {}) {
  const issues = [];
  const s = resolveSample(sample);
  if (!s) return { ok: false, issues: ["unknown sample"], months: 0 };
  const list = Array.isArray(s.months) ? s.months : [];
  if (list.length !== 12) issues.push(`months ${list.length} != 12`);
  if (CLIMATE_DEFAULTS.hashLen !== 12) issues.push(`hashLen ${CLIMATE_DEFAULTS.hashLen} != 12`);
  const comfort = comfortMonths({ sample: s });
  for (let i = 0; i < list.length; i++) {
    const m = list[i];
    if (m.month !== i + 1) issues.push(`month order ${m.month} at ${i + 1}`);
    if (!(m.tDryBulb >= 0 && m.tDryBulb <= 45)) issues.push(`month ${m.month}: tDryBulb ${m.tDryBulb} out of 0..45`);
    if (!(m.rh >= 0 && m.rh <= 100)) issues.push(`month ${m.month}: rh ${m.rh} out of 0..100`);
    if (!(m.ghi >= 0)) issues.push(`month ${m.month}: ghi ${m.ghi} < 0`);
    const cp = comfort[i]?.comfortPct;
    if (!(cp >= 0 && cp <= 100)) issues.push(`month ${m.month}: comfortPct ${cp} out of 0..100`);
  }
  return { ok: issues.length === 0, issues, months: list.length };
}
