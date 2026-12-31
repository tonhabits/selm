import { box } from "./solids.js";

export const STEEL_CONN_DEFAULTS = {
  plateW: 200, plateH: 200, plateT: 10,
  boltD: 16, boltLen: 40,
  boltRows: 2, boltCols: 2,
  jointTolMm: 300,
  steelDensityKgM3: 7850,
  layer: "S-CONN",
};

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

function mergeOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  return {
    plateW: numberOr(o.plateW, STEEL_CONN_DEFAULTS.plateW),
    plateH: numberOr(o.plateH, STEEL_CONN_DEFAULTS.plateH),
    plateT: numberOr(o.plateT, STEEL_CONN_DEFAULTS.plateT),
    boltD: numberOr(o.boltD, STEEL_CONN_DEFAULTS.boltD),
    boltLen: numberOr(o.boltLen, STEEL_CONN_DEFAULTS.boltLen),
    boltRows: numberOr(o.boltRows, STEEL_CONN_DEFAULTS.boltRows),
    boltCols: numberOr(o.boltCols, STEEL_CONN_DEFAULTS.boltCols),
    jointTolMm: numberOr(o.jointTolMm, STEEL_CONN_DEFAULTS.jointTolMm),
    steelDensityKgM3: numberOr(o.steelDensityKgM3, STEEL_CONN_DEFAULTS.steelDensityKgM3),
    layer: o.layer ? String(o.layer) : STEEL_CONN_DEFAULTS.layer,
  };
}

function beamEnds(beam) {
  const p = beam?.params || {};
  const start = Array.isArray(p.start) ? p.start : null;
  const end = Array.isArray(p.end) ? p.end : null;
  return { start, end, z: numberOr(p.z, 0) };
}

function columnCenter(col) {
  const p = col?.params || {};
  const x = Number(p.x);
  const y = Number(p.y);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [x, y];
}

export function findJoints(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const elements = design?.elements || [];
  const beams = elements.filter((el) => el.type === "beam");
  const columns = elements.filter((el) => el.type === "column").map((col) => ({
    id: String(col.id ?? ""),
    center: columnCenter(col),
  })).filter((c) => c.center);

  const candidates = [];
  for (const beam of beams) {
    if (!beam?.id) continue;
    const beamId = String(beam.id);
    const { start, end, z } = beamEnds(beam);
    for (const [at, pt] of [["start", start], ["end", end]]) {
      if (!Array.isArray(pt) || pt.length < 2) continue;
      const x = Number(pt[0]);
      const y = Number(pt[1]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      let best = null;
      for (const col of columns) {
        const dist = Math.hypot(x - col.center[0], y - col.center[1]);
        if (dist > cfg.jointTolMm) continue;
        if (!best || dist < best.dist - 1e-9 || (Math.abs(dist - best.dist) <= 1e-9 && col.id < best.columnId)) {
          best = { dist, columnId: col.id };
        }
      }
      if (!best) continue;
      candidates.push({
        beamId,
        columnId: best.columnId,
        at,
        x,
        y,
        z,
      });
    }
  }

  candidates.sort((a, b) => {
    if (a.beamId !== b.beamId) return a.beamId < b.beamId ? -1 : 1;
    if (a.at !== b.at) return a.at === "start" ? -1 : 1;
    return a.columnId < b.columnId ? -1 : (a.columnId > b.columnId ? 1 : 0);
  });

  return candidates.map((j, i) => ({
    id: `conn_${String(i + 1).padStart(4, "0")}`,
    beamId: j.beamId,
    columnId: j.columnId,
    at: j.at,
    x: j.x,
    y: j.y,
    z: j.z,
  }));
}

export function plateMassKg({
  w = STEEL_CONN_DEFAULTS.plateW,
  h = STEEL_CONN_DEFAULTS.plateH,
  t = STEEL_CONN_DEFAULTS.plateT,
  steelDensityKgM3 = STEEL_CONN_DEFAULTS.steelDensityKgM3,
} = {}) {
  const mass = (numberOr(w, STEEL_CONN_DEFAULTS.plateW) * numberOr(h, STEEL_CONN_DEFAULTS.plateH) * numberOr(t, STEEL_CONN_DEFAULTS.plateT) * numberOr(steelDensityKgM3, STEEL_CONN_DEFAULTS.steelDensityKgM3)) / 1e9;
  return round4(mass);
}

export function boltMassKg({
  d = STEEL_CONN_DEFAULTS.boltD,
  len = STEEL_CONN_DEFAULTS.boltLen,
  length,
  steelDensityKgM3 = STEEL_CONN_DEFAULTS.steelDensityKgM3,
} = {}) {
  const diameter = numberOr(d, STEEL_CONN_DEFAULTS.boltD);
  const L = numberOr(length ?? len, STEEL_CONN_DEFAULTS.boltLen);
  const density = numberOr(steelDensityKgM3, STEEL_CONN_DEFAULTS.steelDensityKgM3);
  const mass = Math.PI * (diameter / 2) ** 2 * L * density / 1e9;
  return round4(mass);
}

function rawMasses(cfg, boltCount) {
  const plate = (cfg.plateW * cfg.plateH * cfg.plateT * cfg.steelDensityKgM3) / 1e9;
  const bolt = (Math.PI * (cfg.boltD / 2) ** 2 * cfg.boltLen * cfg.steelDensityKgM3) / 1e9;
  return { plate, bolt, boltsTotal: bolt * boltCount };
}

export function steelConnections(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const joints = findJoints(design, cfg);
  const boltCount = cfg.boltRows * cfg.boltCols;
  const raw = rawMasses(cfg, boltCount);
  const pieces = [];
  for (const joint of joints) {
    pieces.push({
      piece: `${joint.id}:plate`,
      kind: "plate",
      profile: `PL ${cfg.plateW}x${cfg.plateH}x${cfg.plateT}`,
      lengthMm: 0,
      qty: 1,
      massKg: round4(raw.plate),
    });
    pieces.push({
      piece: `${joint.id}:bolt`,
      kind: "bolt",
      profile: `M${cfg.boltD}x${cfg.boltLen}`,
      lengthMm: cfg.boltLen,
      qty: boltCount,
      massKg: round4(raw.boltsTotal),
    });
  }
  const summary = {
    joints: joints.length,
    plates: joints.length,
    bolts: joints.length * boltCount,
    plateMassKg: round4(raw.plate * joints.length),
    boltMassKg: round4(raw.boltsTotal * joints.length),
    totalMassKg: round4((raw.plate + raw.boltsTotal) * joints.length),
  };
  return { joints, pieces, summary };
}

export function steelConnSummary(design, opts = {}) {
  return steelConnections(design, opts).summary;
}

export function steelConnToCSV(result) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = ["piece,kind,profile,length_mm,qty,mass_kg"];
  const pieces = Array.isArray(result?.pieces) ? result.pieces : [];
  for (const p of pieces) {
    lines.push([
      p.piece ?? "",
      p.kind ?? "",
      p.profile ?? "",
      p.lengthMm ?? 0,
      p.qty ?? 0,
      p.massKg ?? 0,
    ].map(q).join(","));
  }
  return lines.join("\n");
}

export function makeSteelConnections(design, opts = {}) {
  const cfg = mergeOpts(opts);
  const result = steelConnections(design, cfg);
  const boltCount = cfg.boltRows * cfg.boltCols;
  return result.joints.map((joint) => ({
    type: "conn",
    layer: cfg.layer,
    material: "steel",
    name: `End plate ${joint.id}`,
    params: {
      jointId: joint.id,
      beamId: joint.beamId,
      columnId: joint.columnId,
      plateW: cfg.plateW,
      plateH: cfg.plateH,
      plateT: cfg.plateT,
      boltD: cfg.boltD,
      boltLen: cfg.boltLen,
      bolts: boltCount,
    },
    solids: [box({
      x: joint.x - cfg.plateW / 2,
      y: joint.y - cfg.plateH / 2,
      z: joint.z - cfg.plateT / 2,
      w: cfg.plateW,
      d: cfg.plateH,
      h: cfg.plateT,
    })],
  }));
}

export function validateSteelConnections(result) {
  const issues = [];
  const r = result && typeof result === "object" ? result : {};
  const summary = r.summary && typeof r.summary === "object" ? r.summary : {};
  const jointRows = Array.isArray(r.joints) ? r.joints : [];
  const topJoints = typeof r.joints === "number" && Number.isFinite(r.joints) ? r.joints : null;
  const topBolts = typeof r.bolts === "number" && Number.isFinite(r.bolts) ? r.bolts : null;
  const topMass = typeof r.totalMassKg === "number" && Number.isFinite(r.totalMassKg) ? r.totalMassKg : null;
  const joints = Number.isFinite(Number(summary.joints)) ? Number(summary.joints) : (topJoints ?? jointRows.length);
  const bolts = Number.isFinite(Number(summary.bolts)) ? Number(summary.bolts) : (topBolts ?? 0);
  let totalMassKg = Number.isFinite(Number(summary.totalMassKg)) ? Number(summary.totalMassKg) : (topMass ?? 0);
  if (!Number.isFinite(totalMassKg)) totalMassKg = 0;

  if (joints < 0) issues.push("joints count must be >= 0");
  for (const key of ["plateMassKg", "boltMassKg", "totalMassKg"]) {
    const v = Number(summary[key] ?? r[key]);
    if (Number.isFinite(v) && v < 0) issues.push(`${key} must be >= 0`);
  }
  const pieces = Array.isArray(r.pieces) ? r.pieces : [];
  for (const p of pieces) {
    const v = Number(p?.massKg);
    if (Number.isFinite(v) && v < 0) issues.push(`piece ${p?.piece ?? "?"} has negative mass`);
  }
  for (const j of jointRows) {
    if (!j || typeof j !== "object" || !j.beamId || !j.columnId) {
      issues.push(`joint ${j?.id ?? "?"} missing beamId or columnId`);
    }
  }
  return {
    ok: issues.length === 0,
    issues,
    joints,
    bolts,
    totalMassKg,
  };
}
