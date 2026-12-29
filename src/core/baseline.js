import { addDays } from "./schedule.js";

const round2 = (v) => Math.round(v * 100) / 100;

export function baselineCashFlow(schedule, baseline, { buckets = 12 } = {}) {
  const dur = Math.max(0, Number(baseline?.durationDays ?? schedule?.durationDays) || 0);
  const startDate = baseline?.startDate || schedule?.startDate || "2026-01-05";
  const daily = new Array(dur + 1).fill(0);
  let totalCost = 0;
  for (const e of schedule?.elements || []) {
    const act = baseline?.activities?.[e.id];
    const startDay = Number(act?.startDay ?? e.startDay) || 0;
    const endDay = Number(act?.endDay ?? e.endDay) || 0;
    const cost = Number(act?.cost ?? e.cost) || 0;
    totalCost += cost;
    const start = Math.max(0, Math.floor(startDay));
    const end = Math.max(start + 1, Math.ceil(endDay));
    const span = end - start;
    const perDay = cost / span;
    for (let d = start + 1; d <= end; d++) {
      if (d >= 0 && d <= dur) daily[d] += perDay;
    }
  }
  const declaredTotal = Number(baseline?.totalCost);
  const outTotal = Number.isFinite(declaredTotal) && baseline?.totalCost !== undefined ? declaredTotal : totalCost;
  const cumulative = [];
  let acc = 0;
  for (let d = 0; d <= dur; d++) {
    acc += daily[d];
    cumulative.push(Math.round(acc));
  }
  const points = [];
  for (let i = 0; i <= buckets; i++) {
    const day = Math.round((i / buckets) * dur);
    const cost = cumulative[day] || 0;
    points.push({ day, date: addDays(startDate, day), cost, pct: outTotal ? Number((cost / outTotal).toFixed(4)) : 0 });
  }
  return {
    startDate,
    durationDays: dur,
    totalCost: outTotal,
    daily: daily.map((v) => Math.round(v)),
    cumulative,
    points,
    buckets,
  };
}

export function baselineDiff(schedule, baseline) {
  const available = Boolean(baseline?.activities);
  const currentDurationDays = Number(schedule?.durationDays) || 0;
  const baselineDurationDays = Number(baseline?.durationDays ?? currentDurationDays) || 0;
  const currentCost = Number(schedule?.totalCost) || 0;
  const baselineCost = baseline?.totalCost !== undefined ? Number(baseline.totalCost) || 0 : currentCost;
  const deltaDays = currentDurationDays - baselineDurationDays;
  const deltaCost = currentCost - baselineCost;
  const startDate = schedule?.startDate || baseline?.startDate || "2026-01-05";
  const baselineEndDate = addDays(baseline?.startDate || startDate, baselineDurationDays);
  const currentEndDate = schedule?.endDate || addDays(startDate, currentDurationDays);
  const shiftedActivities = [];
  if (available) {
    for (const e of schedule?.elements || []) {
      const b = baseline.activities[e.id];
      if (!b) continue;
      if (b.startDay !== e.startDay || b.endDay !== e.endDay) shiftedActivities.push(e.id);
    }
  }
  return {
    available,
    baselineDurationDays,
    currentDurationDays,
    deltaDays,
    deltaWeeks: round2(deltaDays / 7),
    baselineCost,
    currentCost,
    deltaCost,
    pctCost: baselineCost ? round2((deltaCost / baselineCost) * 100) : 0,
    baselineEndDate,
    currentEndDate,
    shiftedActivities,
  };
}
