import { polygonArea } from "./math.js";
import { solidsBounds } from "./solids.js";

export const SURFACE_RUNOFF = {
  roof: 0.9,
  road: 0.85,
  paving: 0.85,
  water: 1.0,
  grass: 0.15,
  other: 0.5,
};

export const RAINFALL_EVENTS = {
  "2yr": { mmPerHour: 60, durationMin: 60 },
  "5yr": { mmPerHour: 90, durationMin: 60 },
  "10yr": { mmPerHour: 120, durationMin: 60 },
  "100yr": { mmPerHour: 200, durationMin: 60 },
};

export const DEFAULT_FLOOD_INPUTS = {
  rainfallMmPerHour: 100,
  durationMin: 60,
  infiltrationMmPerHour: 12,
  drainCapacityLps: 10,
};

function round3(v) {
  return Math.round((Number(v) || 0) * 1000) / 1000;
}

export function surfaceClass(el) {
  if (!el) return "other";
  const type = el.type;
  const material = String(el.material ?? "").toLowerCase();
  if (type === "roof" || material === "tile") return "roof";
  if (material === "asphalt" || type === "road") return "road";
  if (type === "floor") return "paving";
  if (material === "water") return "water";
  if (material === "grass") return "grass";
  return "other";
}

function elementAreaM2(el) {
  const params = el.params || {};
  if (el.type === "floor" || el.type === "roof") {
    const poly = Array.isArray(params.polygon) ? params.polygon : [];
    if (poly.length >= 3) {
      const a = polygonArea(poly) / 1e6;
      if (Number.isFinite(a) && a > 0) return a;
    }
    const fallback = Number(params.areaM2);
    if (Number.isFinite(fallback) && fallback > 0) return fallback;
    return 0;
  }
  if (!Array.isArray(el.solids) || !el.solids.length) return 0;
  const b = solidsBounds(el.solids);
  const w = b.max[0] - b.min[0];
  const d = b.max[1] - b.min[1];
  if (!Number.isFinite(w) || !Number.isFinite(d) || w <= 0 || d <= 0) return 0;
  return (w * d) / 1e6;
}

function rawCatchments(design) {
  const byKey = {};
  for (const el of design?.elements || []) {
    if (!el || el.type === "sunlight" || el.type === "label") continue;
    const area = elementAreaM2(el);
    if (!(area > 0)) continue;
    const key = surfaceClass(el);
    if (!byKey[key]) byKey[key] = 0;
    byKey[key] += area;
  }
  const surfaces = [];
  let totalAreaM2 = 0;
  let weightedSum = 0;
  for (const key of Object.keys(SURFACE_RUNOFF)) {
    const areaM2 = byKey[key] || 0;
    if (!(areaM2 > 0)) continue;
    const c = SURFACE_RUNOFF[key];
    surfaces.push({ key, areaM2, c });
    totalAreaM2 += areaM2;
    weightedSum += c * areaM2;
  }
  const perviousAreaM2 = byKey.grass || 0;
  const weightedC = totalAreaM2 > 0 ? weightedSum / totalAreaM2 : 0;
  return { surfaces, totalAreaM2, perviousAreaM2, weightedC };
}

function roundCatchments(c) {
  return {
    surfaces: c.surfaces.map((s) => ({ key: s.key, areaM2: round3(s.areaM2), c: s.c })),
    totalAreaM2: round3(c.totalAreaM2),
    perviousAreaM2: round3(c.perviousAreaM2),
    weightedC: round3(c.weightedC),
  };
}

export function catchments(design) {
  return roundCatchments(rawCatchments(design));
}

function resolveInputs(inputs = {}) {
  const errors = [];
  const merged = { ...DEFAULT_FLOOD_INPUTS, ...inputs };
  if (inputs.event !== undefined && inputs.event !== null && inputs.event !== "") {
    const ev = RAINFALL_EVENTS[String(inputs.event)];
    if (!ev) {
      errors.push(`Unknown rainfall event: ${inputs.event}`);
    } else {
      merged.rainfallMmPerHour = inputs.rainfallMmPerHour !== undefined ? inputs.rainfallMmPerHour : ev.mmPerHour;
      merged.durationMin = inputs.durationMin !== undefined ? inputs.durationMin : ev.durationMin;
    }
  }
  const rain = Number(merged.rainfallMmPerHour);
  const dur = Number(merged.durationMin);
  const inf = Number(merged.infiltrationMmPerHour);
  const drain = Number(merged.drainCapacityLps);
  if (!Number.isFinite(rain) || rain <= 0) errors.push("rainfallMmPerHour must be a finite number > 0");
  if (!Number.isFinite(dur) || dur <= 0) errors.push("durationMin must be a finite number > 0");
  if (!Number.isFinite(inf) || inf < 0) errors.push("infiltrationMmPerHour must be a finite number >= 0");
  if (!Number.isFinite(drain) || drain <= 0) errors.push("drainCapacityLps must be a finite number > 0");
  const resolved = {
    rainfallMmPerHour: rain,
    durationMin: dur,
    infiltrationMmPerHour: inf,
    drainCapacityLps: drain,
  };
  if (inputs.event !== undefined && inputs.event !== null && inputs.event !== "") resolved.event = String(inputs.event);
  return { inputs: resolved, errors };
}

export function floodAnalysis(design, inputs = {}) {
  const { inputs: resolved, errors } = resolveInputs(inputs);
  const raw = rawCatchments(design);
  if (errors.length) {
    return { ok: false, inputs: resolved, catchments: roundCatchments(raw), errors, warnings: [] };
  }
  if (!(raw.totalAreaM2 > 0)) {
    return { ok: false, inputs: resolved, catchments: roundCatchments(raw), errors: ["No catchment area in design"], warnings: [] };
  }
  const warnings = [];
  const { rainfallMmPerHour: rain, durationMin: dur, infiltrationMmPerHour: inf, drainCapacityLps: drainCap } = resolved;
  const areaHa = raw.totalAreaM2 / 10000;
  const durationFactor = dur / 60;
  const rainfallM3 = (rain / 1000) * durationFactor * raw.totalAreaM2;
  const runoffM3 = raw.surfaces.reduce((sum, s) => sum + s.c * s.areaM2 * (rain / 1000) * durationFactor, 0);
  const peakFlowLps = (raw.weightedC * rain * areaHa) / 0.36;
  const infiltrationLps = (raw.perviousAreaM2 * (inf / 1000) * 1000) / (dur * 60);
  const drainRequiredLps = Math.max(0, peakFlowLps - infiltrationLps);
  const storageM3 = Math.max(0, runoffM3 - (drainCap * dur * 60) / 1000);
  const pondingDepthMm = raw.totalAreaM2 > 0 ? (storageM3 / raw.totalAreaM2) * 1000 : 0;
  const pass = peakFlowLps <= drainCap;
  const status = pass ? "ok" : "under-capacity";
  if (!pass) {
    warnings.push(`Drainage under-capacity: peak flow ${round3(peakFlowLps)} L/s exceeds capacity ${round3(drainCap)} L/s`);
  }
  return {
    ok: true,
    inputs: resolved,
    catchments: roundCatchments(raw),
    areaHa: round3(areaHa),
    rainfallM3: round3(rainfallM3),
    runoffM3: round3(runoffM3),
    weightedC: round3(raw.weightedC),
    peakFlowLps: round3(peakFlowLps),
    infiltrationLps: round3(infiltrationLps),
    drainRequiredLps: round3(drainRequiredLps),
    drainCapacityLps: round3(drainCap),
    storageM3: round3(storageM3),
    pondingDepthMm: round3(pondingDepthMm),
    status,
    pass,
    warnings,
    errors: [],
  };
}

export function floodSummary(design, inputs = {}) {
  const res = floodAnalysis(design, inputs);
  if (!res.ok) {
    return {
      ok: false,
      peakFlowLps: 0,
      drainCapacityLps: round3(Number(res.inputs?.drainCapacityLps) || 0),
      storageM3: 0,
      pondingDepthMm: 0,
      pass: false,
      status: "error",
      errors: res.errors,
    };
  }
  return {
    ok: true,
    peakFlowLps: res.peakFlowLps,
    drainCapacityLps: res.drainCapacityLps,
    storageM3: res.storageM3,
    pondingDepthMm: res.pondingDepthMm,
    pass: res.pass,
    status: res.status,
  };
}

export function floodToCSV(result) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = "surface,area_m2,runoff_coefficient,runoff_m3";
  const rows = [];
  const res = result || {};
  const rain = Number(res.inputs?.rainfallMmPerHour) || 0;
  const dur = Number(res.inputs?.durationMin) || 0;
  const factor = (rain / 1000) * (dur / 60);
  const surfaces = res.catchments?.surfaces || [];
  const order = Object.keys(SURFACE_RUNOFF);
  for (const key of order) {
    const s = surfaces.find((x) => x.key === key);
    if (!s) continue;
    rows.push([key, round3(s.areaM2), s.c, round3(s.c * s.areaM2 * factor)].map(q).join(","));
  }
  if (res.ok) {
    rows.push(["TOTAL", res.catchments.totalAreaM2, res.weightedC, res.runoffM3].map(q).join(","));
    rows.push(["SUMMARY", "peakFlowLps", res.peakFlowLps, ""].map(q).join(","));
    rows.push(["SUMMARY", "drainCapacityLps", res.drainCapacityLps, ""].map(q).join(","));
    rows.push(["SUMMARY", "storageM3", res.storageM3, ""].map(q).join(","));
    rows.push(["SUMMARY", "pondingDepthMm", res.pondingDepthMm, ""].map(q).join(","));
    rows.push(["SUMMARY", "status", res.status, ""].map(q).join(","));
  }
  return [header, ...rows].join("\n");
}
