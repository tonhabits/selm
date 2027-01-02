import { createHash } from "node:crypto";
import { designSummary, DESIGN_STAMP } from "./design-graph.js";
import { verifyDesign } from "./verify.js";
import { buildTakeoff } from "./takeoff.js";
import { buildCashFlow } from "./cashflow.js";
import { buildNRM1CostPlan, DEFAULT_ON_COSTS } from "./nrm1.js";
import { buildEarnedValue } from "./earned-value.js";
import { scheduleAt, formatIDR } from "./schedule.js";
import { normalizeReview, reviewSummary, SHEET_IDS } from "./sheet-review.js";
import { renderPlanSVG } from "./render.js";

export const SHARE_ID_RE = /^[a-z0-9]{10}$/;

function stableStringify(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => stableStringify(v)).join(",")}]`;
  const keys = Object.keys(value).filter((k) => value[k] !== undefined).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(value[k])}`).join(",")}}`;
}

function sha256(text) {
  return createHash("sha256").update(text).digest("hex");
}

function designHashOf(design) {
  return sha256(stableStringify({
    elements: design?.elements || [],
    layers: design?.layers || {},
    materials: design?.materials || {},
    version: design?.version ?? 0,
  }));
}

export function buildShareSnapshot(runtime, { title = "" } = {}) {
  const project = runtime.project;
  const design = project.design;
  const schedule = runtime.ensureSchedule();
  const summary = designSummary(design);
  const onCosts = { ...(project.onCosts || DEFAULT_ON_COSTS) };
  const nrm1 = buildNRM1CostPlan(schedule, { onCosts, areaM2: summary.floorAreaM2 });
  const day = project.day ?? schedule.durationDays;
  const baseline = project.baseline || null;
  const earnedValue = buildEarnedValue(schedule, { day, baseline });
  const sheetReview = normalizeReview(project.sheetReview);
  const sheetReviewSummary = reviewSummary(sheetReview);
  return {
    title: String(title || project.name || "SELM Project"),
    projectName: project.name || "SELM Project",
    createdAt: DESIGN_STAMP,
    designHash: designHashOf(design),
    design,
    schedule,
    takeoff: buildTakeoff(design, schedule),
    cashflow: buildCashFlow(schedule),
    nrm1,
    earnedValue,
    baseline,
    sheetReview,
    sheetReviewSummary,
    params: { ...(project.params || {}) },
    rates: { ...(project.rates || {}) },
    onCosts,
    summary,
    verify: verifyDesign(design),
  };
}

export function shareIdFor(snapshot) {
  const payload = {
    designHash: snapshot?.designHash || designHashOf(snapshot?.design),
    totalCost: snapshot?.schedule?.totalCost ?? 0,
    rates: snapshot?.rates || {},
    baseline: snapshot?.baseline || null,
    sheetReview: snapshot?.sheetReview || {},
    params: snapshot?.params || {},
    onCosts: snapshot?.onCosts || {},
  };
  return sha256(stableStringify(payload)).slice(0, 10);
}

export function shareSummary(snapshot) {
  const id = shareIdFor(snapshot);
  const sr = snapshot.sheetReviewSummary || reviewSummary(normalizeReview(snapshot.sheetReview));
  return {
    id,
    title: snapshot.title || snapshot.projectName || "SELM Project",
    createdAt: snapshot.createdAt || null,
    projectName: snapshot.projectName || "SELM Project",
    totalCost: snapshot.schedule?.totalCost ?? 0,
    projectCost: snapshot.nrm1?.projectCost ?? 0,
    floorAreaM2: snapshot.summary?.floorAreaM2 ?? snapshot.nrm1?.areaM2 ?? 0,
    activities: snapshot.schedule?.elements?.length ?? 0,
    sheets: sr.total,
    agreed: sr.agreed,
    cleared: sr.cleared,
    bytes: Buffer.byteLength(JSON.stringify(snapshot)),
  };
}

const escHTML = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const idr = (n) => `Rp ${Math.round(Number(n) || 0).toLocaleString("id-ID")}`;

export function renderShareHTML(snapshot) {
  const id = shareIdFor(snapshot);
  const projectName = escHTML(snapshot.projectName || snapshot.title || "SELM Project");
  const title = escHTML(snapshot.title || snapshot.projectName || "SELM Project");
  const createdAt = escHTML(snapshot.createdAt || "");
  const nrm1 = snapshot.nrm1 || { rows: [], projectCost: 0, baseCost: 0, costPerM2: 0, areaM2: 0 };
  const ev = snapshot.earnedValue || { bac: 0, pv: 0, ev: 0, ac: 0, spi: 0, cpi: 0, day: 0 };
  const schedule = snapshot.schedule || { durationDays: 0, elements: [], totalCost: 0, startDate: "" };
  const day = Number.isFinite(Number(ev.day)) ? Number(ev.day) : schedule.durationDays;
  const at = scheduleAt(schedule, day) || { progress: 0 };
  const completion = Math.round((Number(at.progress) || 0) * 1000) / 10;
  const review = normalizeReview(snapshot.sheetReview);
  const reviewSummaryObj = reviewSummary(review);
  const gifa = snapshot.summary?.floorAreaM2 ?? nrm1.areaM2 ?? 0;
  let planSvg = "";
  try {
    planSvg = renderPlanSVG(snapshot.design, { schedule });
  } catch {
    planSvg = "";
  }
  const nrmRows = (nrm1.rows || []).map((r) => `<tr><td>${escHTML(r.code)}</td><td>${escHTML(r.name)}</td><td class="num">${escHTML(idr(r.cost))}</td><td class="num">${Number(r.pctOfBase || 0).toFixed(1)}%</td></tr>`).join("");
  const reviewRows = SHEET_IDS.map((sid) => {
    const st = review[sid]?.status || "pending";
    return `<tr><td>${escHTML(sid)}</td><td><span class="st ${escHTML(st)}">${escHTML(st)}</span></td><td>${escHTML(review[sid]?.note || "")}</td></tr>`;
  }).join("");
  const pc = Math.round(Number(nrm1.projectCost) || 0);
  const baseCost = Math.round(Number(nrm1.baseCost) || 0);
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · SELM shared snapshot ${escHTML(id)}</title>
<style>
*{box-sizing:border-box}body{margin:0;font:14px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0d1117;color:#e6edf3}
header{padding:20px 24px;border-bottom:1px solid #30363d;display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between}
h1{margin:0;font-size:20px}.meta{color:#8b949e;font-size:12px;font-family:ui-monospace,Menlo,Consolas,monospace}
.badge{display:inline-block;padding:2px 8px;border-radius:999px;background:#1f6feb33;color:#58a6ff;border:1px solid #1f6feb66;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.04em}
main{padding:20px 24px;max-width:1180px;margin:0 auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px;margin-bottom:20px}
.kpi{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:12px}
.kpi .k{color:#8b949e;font-size:11px;text-transform:uppercase;letter-spacing:.04em}.kpi .v{font-size:18px;font-weight:700;margin-top:4px}
section{background:#161b22;border:1px solid #30363d;border-radius:10px;padding:14px 16px;margin-bottom:16px}
h2{margin:0 0 10px;font-size:14px;color:#c9d1d9}
table{width:100%;border-collapse:collapse;font-size:13px}th,td{padding:5px 8px;border-bottom:1px solid #21262d;text-align:left}
th{color:#8b949e;font-weight:600;font-size:11px;text-transform:uppercase;letter-spacing:.04em}.num{text-align:right;font-variant-numeric:tabular-nums}
.st.pending{color:#8b949e}.st.agreed{color:#3fb950}.st.cleared{color:#d29922}
.plan{background:#0d1117;border:1px solid #30363d;border-radius:8px;overflow:hidden}.plan svg{display:block;width:100%;height:auto}
.links a{color:#58a6ff;margin-right:14px;font-size:13px}
footer{padding:14px 24px;color:#8b949e;font-size:12px;border-top:1px solid #30363d}
.note{color:#d29922;font-size:12px;margin-top:8px}
</style>
</head>
<body>
<header>
  <div>
    <h1>${projectName}</h1>
    <div class="meta">SHARED SNAPSHOT · ${createdAt} · id ${escHTML(id)}</div>
  </div>
  <span class="badge">Read-only</span>
</header>
<main>
  <div class="kpis">
    <div class="kpi"><div class="k">Project cost</div><div class="v" data-raw="${pc}">${escHTML(idr(pc))}</div></div>
    <div class="kpi"><div class="k">Cost / m²</div><div class="v">${escHTML(idr(nrm1.costPerM2 || 0))}</div></div>
    <div class="kpi"><div class="k">Duration</div><div class="v">${escHTML(String(schedule.durationDays || 0))} hari</div></div>
    <div class="kpi"><div class="k">GIFA</div><div class="v">${Number(gifa || 0).toFixed(1)} m²</div></div>
    <div class="kpi"><div class="k">Completion</div><div class="v">${completion.toFixed(1)}%</div></div>
  </div>
  <section>
    <h2>NRM1 elemental cost plan</h2>
    <table><thead><tr><th>Code</th><th>Element</th><th class="num">Cost</th><th class="num">% base</th></tr></thead><tbody>${nrmRows}</tbody></table>
    <div class="note">Base cost ${escHTML(idr(baseCost))} · on-costs ${escHTML(idr(nrm1.onCosts?.amount || 0))} · project cost ${escHTML(idr(pc))}</div>
  </section>
  <section>
    <h2>Earned value</h2>
    <table><thead><tr><th>BAC</th><th>PV</th><th>EV</th><th>AC</th><th>SPI</th><th>CPI</th></tr></thead>
    <tbody><tr><td>${escHTML(idr(ev.bac))}</td><td>${escHTML(idr(ev.pv))}</td><td>${escHTML(idr(ev.ev))}</td><td>${escHTML(idr(ev.ac))}</td><td>${Number(ev.spi || 0).toFixed(3)}</td><td>${Number(ev.cpi || 0).toFixed(3)}</td></tr></tbody></table>
  </section>
  <section>
    <h2>Sheet review (${reviewSummaryObj.agreed} agreed · ${reviewSummaryObj.cleared} cleared · ${reviewSummaryObj.pending} pending)</h2>
    <table><thead><tr><th>Sheet</th><th>Status</th><th>Note</th></tr></thead><tbody>${reviewRows}</tbody></table>
  </section>
  <section>
    <h2>Plan</h2>
    <div class="plan">${planSvg || "<div class=\"note\">Plan render tidak tersedia untuk snapshot ini.</div>"}</div>
  </section>
  <section class="links">
    <h2>Downloads</h2>
    <a href="/api/share/${escHTML(id)}/design.json">design.json</a>
    <a href="/api/share/${escHTML(id)}/schedule.csv">schedule.csv</a>
  </section>
  <p class="note">Snapshot lokal, read-only, tanpa auth — jangan expose ke internet; akses LAN butuh <code>selm web --host 0.0.0.0</code>.</p>
</main>
<footer>Snapshot lokal SELM — tidak ada data yang dikirim ke internet.</footer>
</body>
</html>`;
}

export function shareToCSV(snapshot) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = ["nrm1_code,nrm1_name,cost_idr,pct_of_base"];
  for (const r of snapshot.nrm1?.rows || []) lines.push([r.code, r.name, r.cost, r.pctOfBase].map(q).join(","));
  lines.push("");
  lines.push("sheet_id,status,note");
  const review = normalizeReview(snapshot.sheetReview);
  for (const sid of SHEET_IDS) lines.push([sid, review[sid].status, review[sid].note].map(q).join(","));
  return lines.join("\n");
}

export { formatIDR };
