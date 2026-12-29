import { addDays } from "./schedule.js";
import { packageIdForElement } from "./nrm1.js";

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
const round3 = (v) => Math.round(v * 1000) / 1000;

export function plannedFraction(activity, day) {
  if (!activity) return 0;
  const start = Number(activity.startDay) || 0;
  const end = Number(activity.endDay) || 0;
  const d = Number(day) || 0;
  return clamp01((d - start) / Math.max(1, end - start));
}

export function buildEarnedValue(schedule, { day, baseline = null, visibleIds = null, progressById = {}, actualById = {} } = {}) {
  const dur = schedule?.durationDays || 0;
  const d = Math.max(0, Math.min(dur, day === undefined || day === null ? dur : Number(day) || 0));
  const baselineAvailable = Boolean(baseline?.activities);
  let bac = 0, pv = 0, ev = 0, ac = 0;
  const byPackage = {};
  for (const e of schedule?.elements || []) {
    if (visibleIds && !visibleIds.has(e.id)) continue;
    const cost = Number(e.cost) || 0;
    const baseAct = baselineAvailable ? baseline.activities[e.id] : null;
    const pvFrac = plannedFraction(baseAct || e, d);
    const evFrac = clamp01(progressById[e.id] ?? e.progress ?? plannedFraction(e, d));
    const acFrac = clamp01(actualById[e.id] ?? e.actualCost ?? evFrac);
    bac += cost;
    pv += cost * pvFrac;
    ev += cost * evFrac;
    ac += cost * acFrac;
    const pkg = packageIdForElement(e);
    if (!byPackage[pkg]) byPackage[pkg] = { bac: 0, pv: 0, ev: 0, ac: 0 };
    byPackage[pkg].bac += cost;
    byPackage[pkg].pv += cost * pvFrac;
    byPackage[pkg].ev += cost * evFrac;
    byPackage[pkg].ac += cost * acFrac;
  }
  const bacR = Math.round(bac);
  const pvR = Math.round(pv);
  const evR = Math.round(ev);
  const acR = Math.round(ac);
  const sv = evR - pvR;
  const cv = evR - acR;
  const spiRaw = pv > 0 ? ev / pv : 0;
  const cpiRaw = ac > 0 ? ev / ac : 0;
  const eac = cpiRaw > 0 ? Math.round(bac / cpiRaw) : bacR;
  const etc = Math.max(0, eac - acR);
  const vac = bacR - eac;
  const tcpi = bacR - acR > 0 ? round3((bacR - evR) / (bacR - acR)) : 0;
  const byPkgOut = {};
  for (const [id, v] of Object.entries(byPackage)) {
    byPkgOut[id] = { bac: Math.round(v.bac), pv: Math.round(v.pv), ev: Math.round(v.ev), ac: Math.round(v.ac) };
  }
  return {
    day: d,
    date: addDays(schedule?.startDate || "2026-01-05", d),
    bac: bacR,
    pv: pvR,
    ev: evR,
    ac: acR,
    sv,
    cv,
    spi: round3(spiRaw),
    cpi: round3(cpiRaw),
    eac,
    etc,
    vac,
    tcpi,
    baselineAvailable,
    byPackage: byPkgOut,
  };
}

export function earnedValueSeries(schedule, opts = {}) {
  const dur = schedule?.durationDays || 0;
  const rows = [];
  for (let d = 0; d <= dur; d++) rows.push(buildEarnedValue(schedule, { ...opts, day: d }));
  return rows;
}

export function earnedValueToCSV(schedule, opts = {}) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = ["day,date,pv,ev,ac,spi,cpi"];
  for (const r of earnedValueSeries(schedule, opts)) {
    lines.push([r.day, r.date, r.pv, r.ev, r.ac, r.spi, r.cpi].map(q).join(","));
  }
  return lines.join("\n");
}
