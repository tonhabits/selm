import { addDays, formatIDR, PHASES } from "./schedule.js";

export function buildGantt(schedule) {
  if (!schedule) return null;
  const elements = schedule.elements || [];
  const rows = elements.slice().sort((a, b) => a.startDay - b.startDay || a.endDay - b.endDay).map((e) => ({
    id: e.id, name: e.name, type: e.type, phase: e.phase, material: e.material,
    startDay: e.startDay, endDay: e.endDay, duration: Math.max(1, e.endDay - e.startDay),
    cost: e.cost, volumeM3: e.volumeM3,
  }));
  const dependencies = [];
  const byPhase = new Map();
  for (const r of rows) {
    if (!byPhase.has(r.phase)) byPhase.set(r.phase, []);
    byPhase.get(r.phase).push(r);
  }
  for (const list of byPhase.values()) {
    for (let i = 1; i < list.length; i++) dependencies.push({ from: list[i - 1].id, to: list[i].id, type: "FS", lag: 0 });
  }
  const phaseOrder = PHASES.map((p) => p.id);
  for (let i = 1; i < phaseOrder.length; i++) {
    const prev = byPhase.get(phaseOrder[i - 1]) || [];
    const cur = byPhase.get(phaseOrder[i]) || [];
    if (prev.length && cur.length) dependencies.push({ from: prev[prev.length - 1].id, to: cur[0].id, type: "FS", lag: 0 });
  }
  const cp = criticalPath(schedule, dependencies);
  return {
    startDate: schedule.startDate, endDate: schedule.endDate, durationDays: schedule.durationDays,
    phases: schedule.phases, rows, dependencies, criticalIds: cp.criticalIds, activities: cp.activities,
    totalCost: schedule.totalCost,
  };
}

export function criticalPath(schedule, dependencies = null) {
  const rows = (schedule.elements || []).map((e) => ({ id: e.id, start: e.startDay, end: e.endDay, duration: Math.max(1, e.endDay - e.startDay) }));
  const deps = dependencies || [];
  const byId = new Map(rows.map((r) => [r.id, r]));
  const preds = new Map(rows.map((r) => [r.id, []]));
  const succs = new Map(rows.map((r) => [r.id, []]));
  for (const d of deps) {
    if (!byId.has(d.from) || !byId.has(d.to)) continue;
    preds.get(d.to).push(d.from);
    succs.get(d.from).push(d.to);
  }
  const es = new Map(), ef = new Map();
  const order = rows.slice().sort((a, b) => a.start - b.start);
  for (const r of order) {
    let e = 0;
    for (const p of preds.get(r.id)) e = Math.max(e, ef.get(p) ?? 0);
    es.set(r.id, e); ef.set(r.id, e + r.duration);
  }
  const projectEnd = Math.max(0, ...rows.map((r) => ef.get(r.id) ?? 0));
  const ls = new Map(), lf = new Map();
  for (const r of order.slice().reverse()) {
    let l = projectEnd;
    for (const s of succs.get(r.id)) l = Math.min(l, ls.get(s) ?? projectEnd);
    lf.set(r.id, l); ls.set(r.id, l - r.duration);
  }
  const activities = rows.map((r) => {
    const slack = Math.max(0, (ls.get(r.id) ?? 0) - (es.get(r.id) ?? 0));
    return { id: r.id, duration: r.duration, earlyStart: es.get(r.id), earlyFinish: ef.get(r.id), lateStart: ls.get(r.id), lateFinish: lf.get(r.id), slack, critical: slack <= 0 };
  });
  return { criticalIds: activities.filter((a) => a.critical).map((a) => a.id), activities, projectDuration: projectEnd };
}

export function cashflow(schedule) {
  if (!schedule) return null;
  const days = Math.max(1, schedule.durationDays || 1);
  const daily = Array.from({ length: days + 1 }, (_, d) => ({ day: d, date: addDays(schedule.startDate, d), planned: 0, cumulative: 0 }));
  for (const e of schedule.elements || []) {
    const s = Math.max(0, Math.min(days, e.startDay));
    const f = Math.max(s + 1, Math.min(days, e.endDay));
    const per = e.cost / (f - s);
    for (let d = s; d < f; d++) daily[d].planned += per;
  }
  let cum = 0;
  for (const row of daily) { cum += row.planned; row.cumulative = cum; row.planned = Math.round(row.planned); row.cumulative = Math.round(row.cumulative); }
  const weekly = [];
  for (let w = 0; w * 7 < days; w++) {
    const slice = daily.slice(w * 7, Math.min(days + 1, w * 7 + 7));
    const planned = slice.reduce((s, r) => s + r.planned, 0);
    weekly.push({ week: w + 1, startDay: w * 7, endDay: Math.min(days, w * 7 + 7), planned, cumulative: slice.length ? slice[slice.length - 1].cumulative : 0 });
  }
  const peak = daily.reduce((m, r) => (r.planned > m.planned ? r : m), daily[0]);
  return { daily, weekly, total: Math.round(cum), peakDay: peak.day, peakCost: peak.planned, durationDays: days };
}

export function renderGanttSVG(schedule, { width = 1400, height = 760, day = null, gantt = null } = {}) {
  const g = gantt || buildGantt(schedule);
  if (!g) return "";
  const left = 260, right = 30, top = 64, bottom = 36;
  const plotW = width - left - right;
  const rowH = Math.max(14, Math.min(24, (height - top - bottom) / Math.max(1, g.rows.length)));
  const plotH = rowH * g.rows.length;
  const H = Math.max(height, top + plotH + bottom);
  const x = (d) => left + (d / Math.max(1, g.durationDays)) * plotW;
  const phaseColor = Object.fromEntries(g.phases.map((p) => [p.id, p.color]));
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${H}" viewBox="0 0 ${width} ${H}" font-family="Inter, Segoe UI, sans-serif">`);
  parts.push(`<rect width="${width}" height="${H}" fill="#0d1117"/>`);
  parts.push(`<text x="20" y="30" fill="#e6edf3" font-size="17" font-weight="700">4D Gantt · ${g.rows.length} activities · ${g.durationDays} hari</text>`);
  parts.push(`<text x="20" y="48" fill="#8b9bb0" font-size="11">${g.startDate} → ${g.endDate} · critical path ${g.criticalIds.length} aktivitas · total ${formatIDR(g.totalCost)}</text>`);
  for (let d = 0; d <= g.durationDays; d += Math.max(1, Math.round(g.durationDays / 12))) {
    parts.push(`<line x1="${x(d)}" y1="${top - 6}" x2="${x(d)}" y2="${top + plotH}" stroke="#1f2a37" stroke-width="1"/>`);
    parts.push(`<text x="${x(d)}" y="${top - 12}" fill="#64748b" font-size="10" text-anchor="middle">D${d}</text>`);
  }
  g.phases.forEach((p) => {
    const x0 = x(p.start * g.durationDays), x1 = x(p.end * g.durationDays);
    parts.push(`<rect x="${x0}" y="${top - 4}" width="${Math.max(1, x1 - x0)}" height="4" rx="2" fill="${p.color}" opacity="0.85"/>`);
  });
  const critical = new Set(g.criticalIds);
  g.rows.forEach((r, i) => {
    const y = top + i * rowH;
    if (i % 2 === 0) parts.push(`<rect x="0" y="${y}" width="${width}" height="${rowH}" fill="#111827" opacity="0.5"/>`);
    parts.push(`<text x="12" y="${y + rowH * 0.7}" fill="#cbd5e1" font-size="${Math.min(11, rowH * 0.62)}">${String(r.name || r.id).slice(0, 34)}</text>`);
    const bx = x(r.startDay), bw = Math.max(2, x(r.endDay) - bx);
    const col = phaseColor[r.phase] || "#4cc2ff";
    parts.push(`<rect x="${bx.toFixed(1)}" y="${(y + 2).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(4, rowH - 4).toFixed(1)}" rx="3" fill="${col}" opacity="${critical.has(r.id) ? "0.95" : "0.62"}" stroke="${critical.has(r.id) ? "#ffd166" : "none"}" stroke-width="${critical.has(r.id) ? "1.2" : "0"}"/>`);
  });
  if (day !== null && day !== undefined) {
    const dx = x(Math.max(0, Math.min(g.durationDays, day)));
    parts.push(`<line x1="${dx}" y1="${top - 6}" x2="${dx}" y2="${top + plotH}" stroke="#ffd166" stroke-width="2"/>`);
    parts.push(`<circle cx="${dx}" cy="${top - 6}" r="4" fill="#ffd166"/>`);
  }
  parts.push("</svg>");
  return parts.join("\n");
}

export function renderCashflowSVG(schedule, { width = 900, height = 260 } = {}) {
  const cf = cashflow(schedule);
  if (!cf) return "";
  const padL = 64, padR = 20, padT = 34, padB = 30;
  const W = width - padL - padR, H = height - padT - padB;
  const maxCum = Math.max(1, cf.total);
  const maxWeek = Math.max(1, ...cf.weekly.map((w) => w.planned));
  const n = cf.weekly.length || 1;
  const bw = W / n;
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="Inter, Segoe UI, sans-serif">`);
  parts.push(`<rect width="${width}" height="${height}" fill="#0d1117"/>`);
  parts.push(`<text x="16" y="22" fill="#e6edf3" font-size="13" font-weight="700">5D Cashflow · S-curve</text>`);
  for (let i = 0; i <= 4; i++) {
    const y = padT + H - (i / 4) * H;
    parts.push(`<line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="#1f2a37"/>`);
    parts.push(`<text x="${padL - 8}" y="${y + 4}" fill="#64748b" font-size="10" text-anchor="end">${formatIDR((maxCum * i) / 4)}</text>`);
  }
  cf.weekly.forEach((w, i) => {
    const h = (w.planned / maxWeek) * H * 0.55;
    const x = padL + i * bw + bw * 0.18;
    parts.push(`<rect x="${x.toFixed(1)}" y="${(padT + H - h).toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" rx="2" fill="#3fb950" opacity="0.55"/>`);
  });
  const pts = cf.weekly.map((w, i) => `${(padL + i * bw + bw / 2).toFixed(1)},${(padT + H - (w.cumulative / maxCum) * H).toFixed(1)}`).join(" ");
  parts.push(`<polyline points="${pts}" fill="none" stroke="#4cc2ff" stroke-width="2.5"/>`);
  cf.weekly.forEach((w, i) => {
    const cx = padL + i * bw + bw / 2, cy = padT + H - (w.cumulative / maxCum) * H;
    parts.push(`<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3" fill="#4cc2ff"/>`);
    parts.push(`<text x="${cx.toFixed(1)}" y="${height - 10}" fill="#64748b" font-size="9" text-anchor="middle">W${w.week}</text>`);
  });
  parts.push("</svg>");
  return parts.join("\n");
}
