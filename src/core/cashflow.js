import { addDays } from "./schedule.js";

export function buildCashFlow(schedule, { buckets = 12 } = {}) {
  const dur = schedule.durationDays;
  const daily = new Array(dur + 1).fill(0);
  for (const e of schedule.elements) {
    const start = Math.max(0, Math.floor(e.startDay));
    const end = Math.max(start + 1, Math.ceil(e.endDay));
    const span = end - start;
    const perDay = e.cost / span;
    for (let d = start + 1; d <= end; d++) {
      if (d >= 0 && d <= dur) daily[d] += perDay;
    }
  }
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
    points.push({ day, date: addDays(schedule.startDate, day), cost, pct: schedule.totalCost ? Number((cost / schedule.totalCost).toFixed(4)) : 0 });
  }
  return {
    startDate: schedule.startDate,
    durationDays: dur,
    totalCost: schedule.totalCost,
    daily: daily.map((v) => Math.round(v)),
    cumulative,
    points,
    buckets,
  };
}

export function cashFlowAt(cashflow, day) {
  const d = Math.max(0, Math.min(cashflow.durationDays, Number(day) || 0));
  const cumulative = cashflow.cumulative[Math.round(d)] ?? 0;
  return {
    day: d,
    date: addDays(cashflow.startDate, d),
    cumulative,
    pct: cashflow.totalCost ? Number((cumulative / cashflow.totalCost).toFixed(4)) : 0,
    daily: cashflow.daily[Math.round(d)] ?? 0,
  };
}

export function buildGantt(schedule) {
  const activities = schedule.elements.map((e) => ({
    id: e.id, name: e.name, type: e.type, phase: e.phase, material: e.material,
    startDay: e.startDay, endDay: e.endDay, cost: e.cost,
  }));
  const groups = schedule.phases.map((p) => ({
    id: p.id, name: p.name, color: p.color,
    activities: activities.filter((a) => a.phase === p.id),
  }));
  return {
    startDate: schedule.startDate,
    endDate: schedule.endDate,
    durationDays: schedule.durationDays,
    groups,
    activities,
  };
}

export function cashflowToCSV(cashflow) {
  const rows = [["day", "date", "dailyIDR", "cumulativeIDR"]];
  for (let d = 0; d <= cashflow.durationDays; d++) {
    rows.push([d, addDays(cashflow.startDate, d), cashflow.daily[d] || 0, cashflow.cumulative[d] || 0]);
  }
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}
