import { solidVolume } from "./solids.js";
import { DESIGN_STAMP } from "./design-graph.js";

export const PHASES = [
  { id: "sitework", name: "Sitework", color: "#8b9bb0", start: 0.0, end: 0.2 },
  { id: "structure", name: "Structure", color: "#d29922", start: 0.15, end: 0.55 },
  { id: "envelope", name: "Envelope", color: "#4cc2ff", start: 0.5, end: 0.8 },
  { id: "fitout", name: "Fit-out", color: "#3fb950", start: 0.75, end: 1.0 },
];

export const DEFAULT_RATES = {
  brick: 1_200_000,
  concrete: 1_500_000,
  wood: 6_000_000,
  timber: 6_000_000,
  glass: 3_000_000,
  steel: 30_000_000,
  tile: 2_500_000,
  asphalt: 1_200_000,
  plaster: 800_000,
  fabric: 2_000_000,
  grass: 150_000,
  water: 100_000,
  default: 1_000_000,
};

export function phaseForElement(el) {
  if (el.phase && PHASES.some((p) => p.id === el.phase)) return el.phase;
  switch (el.type) {
    case "floor":
    case "road":
      return "sitework";
    case "column":
    case "beam":
    case "conn":
    case "truss":
    case "wall":
    case "stair":
      return "structure";
    case "roof":
    case "door":
    case "window":
      return "envelope";
    case "mep":
      return el.phase && PHASES.some((p) => p.id === el.phase) ? el.phase : "fitout";
    case "temp":
      return el.phase && PHASES.some((p) => p.id === el.phase) ? el.phase : "sitework";
    case "asset":
    case "label":
    case "polyline":
      return "fitout";
    default:
      return "fitout";
  }
}

export function elementVolumeM3(el) {
  if (!el.solids?.length) return 0;
  let v = 0;
  for (const s of el.solids) v += solidVolume(s);
  return v / 1e9;
}

export function elementCostBasisM3(el) {
  if (el.type === "roof") {
    const p = el.params || {};
    const w = (Number(p.w) || 0) + 2 * (Number(p.overhang) || 0);
    const d = (Number(p.d) || 0) + 2 * (Number(p.overhang) || 0);
    const pitch = Math.max(0, Math.min(60, Number(p.pitch) || 0));
    const slope = p.type === "flat" ? 1 : 1 / Math.cos((pitch * Math.PI) / 180);
    const areaM2 = (w * d * slope) / 1e6;
    return areaM2 * 0.05;
  }
  return elementVolumeM3(el);
}

export function elementCost(el, rates = DEFAULT_RATES) {
  if (["label", "sunlight", "polyline"].includes(el.type)) return 0;
  const basis = elementCostBasisM3(el);
  const rate = rates[el.material] ?? rates.default ?? 1_000_000;
  return Math.round(basis * rate);
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}

export function buildSchedule(design, { startDate = "2026-01-05", durationDays = 120, rates = DEFAULT_RATES } = {}) {
  const mergedRates = { ...DEFAULT_RATES, ...rates };
  const byPhase = new Map(PHASES.map((p) => [p.id, []]));
  for (const el of design.elements) {
    if (el.type === "sunlight") continue;
    const phase = phaseForElement(el);
    if (!byPhase.has(phase)) byPhase.set(phase, []);
    byPhase.get(phase).push(el);
  }
  const elements = [];
  for (const phase of PHASES) {
    const list = byPhase.get(phase.id) || [];
    const span = phase.end - phase.start;
    list.forEach((el, i) => {
      const n = Math.max(1, list.length);
      const startFrac = phase.start + (i / n) * span * 0.7;
      const endFrac = Math.min(phase.end, startFrac + Math.max(0.04, span * 0.3));
      const startDay = Math.round(startFrac * durationDays);
      const endDay = Math.max(startDay + 1, Math.round(endFrac * durationDays));
      const vol = elementVolumeM3(el);
      const basis = elementCostBasisM3(el);
      const cost = elementCost(el, mergedRates);
      elements.push({
        id: el.id, type: el.type, name: el.name, material: el.material, layer: el.layer || null,
        phase: phase.id, startDay, endDay, volumeM3: Number(vol.toFixed(4)),
        costBasisM3: Number(basis.toFixed(4)), cost,
      });
    });
  }
  const totalCost = elements.reduce((s, e) => s + e.cost, 0);
  const costByPhase = {};
  const costByMaterial = {};
  const costByType = {};
  for (const e of elements) {
    costByPhase[e.phase] = (costByPhase[e.phase] || 0) + e.cost;
    const m = e.material || "none";
    costByMaterial[m] = (costByMaterial[m] || 0) + e.cost;
    costByType[e.type] = (costByType[e.type] || 0) + e.cost;
  }
  return {
    startDate,
    durationDays,
    endDate: addDays(startDate, durationDays),
    phases: PHASES,
    elements,
    totalCost,
    costByPhase,
    costByMaterial,
    costByType,
    rates: mergedRates,
    generatedAt: DESIGN_STAMP,
  };
}

export function scheduleAt(schedule, day) {
  if (!schedule) return null;
  const d = Math.max(0, Math.min(schedule.durationDays, Number(day) || 0));
  const built = schedule.elements.filter((e) => e.endDay <= d);
  const inProgress = schedule.elements.filter((e) => e.startDay <= d && e.endDay > d);
  const future = schedule.elements.filter((e) => e.startDay > d);
  const costToDate = built.reduce((s, e) => s + e.cost, 0);
  const activePhase = [...schedule.phases].reverse().find((p) => d >= p.start * schedule.durationDays) || schedule.phases[0];
  return {
    day: d,
    date: addDays(schedule.startDate, d),
    progress: schedule.elements.length ? Number((built.length / schedule.elements.length).toFixed(3)) : 0,
    builtIds: built.map((e) => e.id),
    inProgressIds: inProgress.map((e) => e.id),
    futureIds: future.map((e) => e.id),
    counts: { built: built.length, inProgress: inProgress.length, future: future.length, total: schedule.elements.length },
    costToDate,
    costTotal: schedule.totalCost,
    activePhase: activePhase ? { id: activePhase.id, name: activePhase.name, color: activePhase.color } : null,
  };
}

export function updateRates(schedule, rates) {
  if (!schedule) return null;
  const merged = { ...schedule.rates, ...rates };
  const elements = schedule.elements.map((e) => ({
    ...e,
    cost: ["label", "sunlight", "polyline"].includes(e.type) ? 0 : Math.round((e.costBasisM3 ?? e.volumeM3) * (merged[e.material] ?? merged.default ?? 1_000_000)),
  }));
  const totalCost = elements.reduce((s, e) => s + e.cost, 0);
  const costByPhase = {};
  const costByMaterial = {};
  const costByType = {};
  for (const e of elements) {
    costByPhase[e.phase] = (costByPhase[e.phase] || 0) + e.cost;
    const m = e.material || "none";
    costByMaterial[m] = (costByMaterial[m] || 0) + e.cost;
    costByType[e.type] = (costByType[e.type] || 0) + e.cost;
  }
  return { ...schedule, elements, totalCost, costByPhase, costByMaterial, costByType, rates: merged };
}

export function formatIDR(n) {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1e9) return `Rp ${(v / 1e9).toFixed(2)} M`;
  if (Math.abs(v) >= 1e6) return `Rp ${(v / 1e6).toFixed(1)} jt`;
  if (Math.abs(v) >= 1e3) return `Rp ${(v / 1e3).toFixed(0)} rb`;
  return `Rp ${Math.round(v)}`;
}
