import { createHash } from "node:crypto";
import { buildNRM1CostPlan, DEFAULT_ON_COSTS } from "./nrm1.js";
import { buildTakeoff } from "./takeoff.js";
import { buildCashFlow } from "./cashflow.js";
import { buildEarnedValue } from "./earned-value.js";
import { verifyDesign } from "./verify.js";
import { designSummary } from "./design-graph.js";

export const DECK_SLIDES = ["cover", "scope", "takeoff", "costplan", "programme", "cashflow", "evm", "risks", "terms", "options"];

function round0(v) {
  return Math.round(Number(v) || 0);
}

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function idr(v) {
  const n = Math.round(Number(v) || 0);
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${digits}`;
}

function topEntries(obj, limit = 6) {
  return Object.entries(obj || {})
    .map(([key, row]) => ({ key, count: Number(row?.count) || 0, cost: round0(row?.cost) }))
    .sort((a, b) => b.cost - a.cost || a.key.localeCompare(b.key))
    .slice(0, limit);
}

function normalizeOptions(options) {
  return (Array.isArray(options) ? options : []).map((o, i) => ({
    id: String(o?.id ?? `opt_${i + 1}`),
    name: String(o?.name ?? "").trim() || `Option ${i + 1}`,
    costIdr: Math.max(0, round0(o?.costIdr)),
    included: o?.included === true,
  }));
}

function phaseSummary(schedule) {
  const elements = schedule?.elements || [];
  const phases = (schedule?.phases || []).map((ph) => {
    const list = elements.filter((e) => e.phase === ph.id);
    const start = list.length ? Math.min(...list.map((e) => e.startDay)) : 0;
    const end = list.length ? Math.max(...list.map((e) => e.endDay)) : 0;
    return { id: ph.id, name: ph.name, start, end };
  });
  let criticalCount = 0;
  for (const ph of phases) {
    const list = elements.filter((e) => e.phase === ph.id);
    for (const e of list) if (e.endDay >= ph.end) criticalCount++;
  }
  return { phases, criticalCount };
}

export function buildBidProposal(schedule, {
  nrm1, takeoff, cashflow, earnedValue, areaM2 = 0, marginPct = 12, options = [], projectName = "",
  design, summary, risks, warnings, evmDay,
} = {}) {
  const sched = schedule || { elements: [], phases: [], totalCost: 0, durationDays: 0 };
  const elements = sched.elements || [];
  const designSummaryData = summary || (design ? designSummary(design) : null);
  const area = Number(areaM2) > 0 ? Number(areaM2) : (Number(designSummaryData?.floorAreaM2) || 0);
  const nrm = nrm1 || buildNRM1CostPlan(sched, { onCosts: DEFAULT_ON_COSTS, areaM2: area });
  const tk = takeoff || (design ? buildTakeoff(design, sched) : null);
  const cf = cashflow || buildCashFlow(sched);
  const day = evmDay === undefined || evmDay === null ? Math.round((sched.durationDays || 0) / 2) : Number(evmDay) || 0;
  const ev = earnedValue || buildEarnedValue(sched, { day });
  const baseCost = round0(sched.totalCost ?? nrm.baseCost);
  const projectCost = round0(nrm.projectCost);
  const pct = Number(marginPct);
  const margin = round0(projectCost * (Number.isFinite(pct) ? pct : 0) / 100);
  const bidPrice = projectCost + margin;
  const perM2 = area > 0 ? Math.round(bidPrice / area) : 0;
  const opts = normalizeOptions(options);
  const optionsTotal = opts.filter((o) => o.included).reduce((s, o) => s + o.costIdr, 0);
  const headline = {
    projectName: String(projectName || sched.name || "SELM Project"),
    areaM2: area,
    bidPrice,
    perM2,
    durationDays: sched.durationDays || 0,
    startDate: sched.startDate || "",
    endDate: sched.endDate || "",
    activities: elements.length,
  };
  const hash = createHash("sha256").update(JSON.stringify(headline)).digest("hex").slice(0, 12);
  const amounts = nrm.onCosts?.amounts || {
    prelims: baseCost * (Number(nrm.onCosts?.prelims) || 0) / 100,
    overheads: baseCost * (Number(nrm.onCosts?.overheads) || 0) / 100,
    risk: baseCost * (Number(nrm.onCosts?.risk) || 0) / 100,
  };
  const prog = phaseSummary(sched);
  const verifyWarnings = Array.isArray(warnings)
    ? warnings
    : Array.isArray(risks)
      ? []
      : design
        ? verifyDesign(design).warnings
        : [];
  const riskList = [
    ...verifyWarnings.map((w) => ({ name: "Verification warning", severity: "warn", note: String(w) })),
    ...(Array.isArray(risks) ? risks.map((r) => (typeof r === "string"
      ? { name: "Risk", severity: "warn", note: r }
      : { name: String(r?.name || "Risk"), severity: String(r?.severity || "warn"), note: String(r?.note || r?.mitigation || "") })) : []),
  ];
  const takeoffSummary = {
    totalCost: round0(tk?.totalCost ?? baseCost),
    byType: topEntries(tk?.byType),
    byMaterial: topEntries(tk?.byMaterial),
  };
  const scope = {
    elements: designSummaryData?.elements ?? elements.length,
    solids: designSummaryData?.solids ?? 0,
    layers: designSummaryData?.layers ?? (design?.layers ? Object.keys(design.layers).length : 0),
    floorAreaM2: Number(tk?.quantities?.floorAreaM2 ?? area) || 0,
    roofAreaM2: Number(tk?.quantities?.roofAreaM2) || 0,
    wallAreaGrossM2: Number(tk?.quantities?.wallAreaGrossM2) || 0,
    wallAreaNetM2: Number(tk?.quantities?.wallAreaNetM2) || 0,
  };
  const cumulative = cf.cumulative || [];
  const peak = cumulative.length ? Math.max(...cumulative) : 0;
  const proposal = {
    slideIds: [...DECK_SLIDES],
    headline,
    totals: {
      baseCost,
      prelims: round0(amounts.prelims),
      overheads: round0(amounts.overheads),
      risk: round0(amounts.risk),
      projectCost,
      marginPct: Number.isFinite(pct) ? pct : 0,
      margin,
      bidPrice,
      optionsTotal,
      bidPriceWithOptions: bidPrice + optionsTotal,
    },
    costplan: {
      rows: (nrm.rows || []).map((r) => ({ nrm1_code: String(r.code), nrm1_name: String(r.name), cost_idr: round0(r.cost) })),
      count: (nrm.rows || []).length,
    },
    programme: {
      activities: elements.length,
      phases: prog.phases,
      criticalCount: prog.criticalCount,
    },
    cashflow: {
      buckets: cf.buckets ?? 12,
      points: (cf.points || []).map((p) => ({ day: p.day, date: p.date, cost: round0(p.cost), pct: p.pct })),
      peak: round0(peak),
    },
    evm: {
      day: ev.day ?? day,
      bac: round0(ev.bac),
      pv: round0(ev.pv),
      ev: round0(ev.ev),
      ac: round0(ev.ac),
      spi: ev.spi ?? 0,
      cpi: ev.cpi ?? 0,
      baselineAvailable: ev.baselineAvailable === true,
      etc: round0(ev.etc),
    },
    risks: riskList,
    options: opts,
    hash,
    scope,
    takeoff: takeoffSummary,
    projectName: headline.projectName,
  };
  return proposal;
}

export function bidToJSON(proposal) {
  return JSON.parse(JSON.stringify(proposal));
}

export function bidToHTML(proposal, { title } = {}) {
  const p = proposal || {};
  const h = p.headline || {};
  const t = p.totals || {};
  const pageTitle = title || `${h.projectName || "SELM"} — Bid Proposal`;
  const slide = (id, label, body) => `<section class="slide" data-slide="${id}">
      <div class="slide-kicker">${esc(label)}</div>
      ${body}
    </section>`;

  const cover = slide("cover", "Cover", `
    <h1>${esc(h.projectName || "SELM Project")}</h1>
    <p class="lead">Interactive bid proposal &amp; pitch deck — deterministik dari design graph SELM.</p>
    <div class="metrics">
      <div class="metric"><span>Luas</span><b>${esc(h.areaM2)} m²</b></div>
      <div class="metric"><span>Bid price</span><b>${esc(idr(h.bidPrice))}</b></div>
      <div class="metric"><span>Per m²</span><b>${esc(idr(h.perM2))}</b></div>
      <div class="metric"><span>Durasi</span><b>${esc(h.durationDays)} hari</b></div>
    </div>
    <p class="note">${esc(h.startDate)} → ${esc(h.endDate)} · ${esc(h.activities)} aktivitas · hash <code>${esc(p.hash)}</code></p>
    <p class="note">Generator statis deterministik — tanpa LLM, tanpa gambar AI, tanpa rendering 3D di dalam deck.</p>`);

  const sc = p.scope || {};
  const scope = slide("scope", "Scope", `
    <h2>Lingkup model</h2>
    <div class="metrics">
      <div class="metric"><span>Elemen</span><b>${esc(sc.elements)}</b></div>
      <div class="metric"><span>Solid</span><b>${esc(sc.solids)}</b></div>
      <div class="metric"><span>Layer</span><b>${esc(sc.layers)}</b></div>
      <div class="metric"><span>Aktivitas</span><b>${esc(p.programme?.activities)}</b></div>
    </div>
    <table><thead><tr><th>Area</th><th>Nilai</th></tr></thead><tbody>
      <tr><td>Luas lantai</td><td>${esc(sc.floorAreaM2)} m²</td></tr>
      <tr><td>Luas atap</td><td>${esc(sc.roofAreaM2)} m²</td></tr>
      <tr><td>Dinding gross</td><td>${esc(sc.wallAreaGrossM2)} m²</td></tr>
      <tr><td>Dinding netto</td><td>${esc(sc.wallAreaNetM2)} m²</td></tr>
    </tbody></table>`);

  const tk = p.takeoff || { totalCost: 0, byType: [], byMaterial: [] };
  const typeRows = (tk.byType || []).map((r) => `<tr><td>${esc(r.key)}</td><td>${esc(r.count)}</td><td>${esc(idr(r.cost))}</td></tr>`).join("") || "<tr><td colspan=\"3\">—</td></tr>";
  const matRows = (tk.byMaterial || []).map((r) => `<tr><td>${esc(r.key)}</td><td>${esc(r.count)}</td><td>${esc(idr(r.cost))}</td></tr>`).join("") || "<tr><td colspan=\"3\">—</td></tr>";
  const takeoffSlide = slide("takeoff", "Takeoff", `
    <h2>Quantity takeoff</h2>
    <p class="note">Total takeoff: <b>${esc(idr(tk.totalCost))}</b> (dari rate 5D aktif; volume dari geometri eksak).</p>
    <table><thead><tr><th>Tipe</th><th>Jumlah</th><th>Biaya</th></tr></thead><tbody>${typeRows}</tbody></table>
    <table><thead><tr><th>Material</th><th>Jumlah</th><th>Biaya</th></tr></thead><tbody>${matRows}</tbody></table>`);

  const cpRows = (p.costplan?.rows || []).map((r) => `<tr><td>${esc(r.nrm1_code)}</td><td>${esc(r.nrm1_name)}</td><td>${esc(idr(r.cost_idr))}</td></tr>`).join("");
  const costplanSlide = slide("costplan", "Cost plan", `
    <h2>NRM1 elemental cost plan</h2>
    <table><thead><tr><th>Kode</th><th>Elemen</th><th>Biaya</th></tr></thead><tbody>${cpRows}</tbody></table>
    <p class="note">Subtotal base <b>${esc(idr(t.baseCost))}</b> · prelims ${esc(idr(t.prelims))} · overheads ${esc(idr(t.overheads))} · risk ${esc(idr(t.risk))} · project cost <b>${esc(idr(t.projectCost))}</b></p>`);

  const phases = (p.programme?.phases || []).map((ph) => `<tr><td>${esc(ph.name)}</td><td>${esc(ph.start)}</td><td>${esc(ph.end)}</td></tr>`).join("");
  const programmeSlide = slide("programme", "Programme", `
    <h2>Programme 4D</h2>
    <p class="note">${esc(p.programme?.activities)} aktivitas · ${esc(h.startDate)} → ${esc(h.endDate)} · ${esc(h.durationDays)} hari · ${esc(p.programme?.criticalCount)} aktivitas critical (float 0).</p>
    <table><thead><tr><th>Fase</th><th>Mulai (hari)</th><th>Selesai (hari)</th></tr></thead><tbody>${phases}</tbody></table>`);

  const cfRows = (p.cashflow?.points || []).map((pt) => `<tr><td>${esc(pt.day)}</td><td>${esc(pt.date)}</td><td>${esc(idr(pt.cost))}</td></tr>`).join("");
  const cashflowSlide = slide("cashflow", "Cash flow", `
    <h2>Cash flow S-curve</h2>
    <p class="note">${esc(p.cashflow?.buckets)} bucket · ${esc((p.cashflow?.points || []).length)} titik · peak cumulative <b>${esc(idr(p.cashflow?.peak))}</b>.</p>
    <table><thead><tr><th>Hari</th><th>Tanggal</th><th>Cumulative</th></tr></thead><tbody>${cfRows}</tbody></table>`);

  const ev = p.evm || {};
  const evmSlide = slide("evm", "Earned value", `
    <h2>Earned value (hari ${esc(ev.day)})</h2>
    <table><thead><tr><th>Metrik</th><th>Nilai</th></tr></thead><tbody>
      <tr><td>BAC</td><td>${esc(idr(ev.bac))}</td></tr>
      <tr><td>PV</td><td>${esc(idr(ev.pv))}</td></tr>
      <tr><td>EV</td><td>${esc(idr(ev.ev))}</td></tr>
      <tr><td>AC</td><td>${esc(idr(ev.ac))}</td></tr>
      <tr><td>SPI</td><td>${esc(ev.spi)}</td></tr>
      <tr><td>CPI</td><td>${esc(ev.cpi)}</td></tr>
    </tbody></table>
    ${ev.baselineAvailable ? "" : "<p class=\"note\">Belum ada baseline: SPI/CPI = 1 by construction (progres = rencana).</p>"}`);

  const riskItems = (p.risks || []).map((r) => `<li><b>${esc(r.severity)}</b> — ${esc(r.name)}: ${esc(r.note)}</li>`).join("");
  const risksSlide = slide("risks", "Risks", `
    <h2>Risks &amp; verification</h2>
    ${riskItems ? `<ul>${riskItems}</ul>` : "<p class=\"note\">No warnings from verifyDesign — model bersih.</p>"}`);

  const termsSlide = slide("terms", "Terms", `
    <h2>Asumsi &amp; pengecualian</h2>
    <ul>
      <li>Biaya adalah <b>estimasi</b> dari rate editor 5D saat ini — bukan harga tetap.</li>
      <li>Tidak termasuk VAT/pajak dan tidak ada eskalasi harga.</li>
      <li>Generator statis deterministik — tanpa LLM dan tanpa gambar/artwork AI.</li>
      <li>Tidak ada rendering 3D di dalam deck; angka berasal dari design graph, schedule, takeoff, NRM1, cash flow, dan EVM SELM.</li>
      <li>Margin ${esc(t.marginPct)}% · project cost ${esc(idr(t.projectCost))} · margin ${esc(idr(t.margin))}.</li>
    </ul>`);

  const optRows = (p.options || []).map((o) => `<tr><td><input type="checkbox" class="opt-toggle" data-opt-id="${esc(o.id)}" data-cost="${esc(o.costIdr)}" ${o.included ? "checked" : ""}></td><td>${esc(o.name)}</td><td>${esc(idr(o.costIdr))}</td></tr>`).join("")
    || "<tr><td colspan=\"3\">Belum ada opsi/allowance.</td></tr>";
  const optionsSlide = slide("options", "Options", `
    <h2>Allowance / options</h2>
    <table><thead><tr><th>Pilih</th><th>Opsi</th><th>Biaya</th></tr></thead><tbody>${optRows}</tbody></table>
    <div class="metrics">
      <div class="metric"><span>Bid price</span><b id="bid-base-price">${esc(idr(t.bidPrice))}</b></div>
      <div class="metric"><span>Options total</span><b id="options-total">${esc(idr(t.optionsTotal || 0))}</b></div>
      <div class="metric"><span>Bid price + opsi</span><b id="bid-total-with-options">${esc(idr(t.bidPriceWithOptions ?? t.bidPrice))}</b></div>
    </div>
    <p class="note">Toggle opsi menghitung ulang total di browser (JS inline, tanpa jaringan).</p>`);

  const slides = [cover, scope, takeoffSlide, costplanSlide, programmeSlide, cashflowSlide, evmSlide, risksSlide, termsSlide, optionsSlide].join("\n");
  const basePrice = Number(t.bidPrice) || 0;
  return `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<style>
  :root { color-scheme: dark; --bg:#0b0f14; --panel:#121923; --line:#243040; --text:#e6edf3; --muted:#8b9bb0; --accent:#4cc2ff; }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--text); font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  .topbar { position:sticky; top:0; z-index:5; display:flex; gap:12px; align-items:center; padding:10px 18px; background:#0b0f14ee; border-bottom:1px solid var(--line); }
  .topbar b { font-size:13px; } .topbar .spacer { flex:1; }
  button { background:var(--panel); color:var(--text); border:1px solid var(--line); border-radius:6px; padding:6px 12px; cursor:pointer; font-size:13px; }
  button:hover { border-color:var(--accent); }
  main { max-width:980px; margin:0 auto; padding:22px 18px 60px; }
  .slide { display:none; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:26px 28px; min-height:520px; }
  .slide.active { display:block; }
  .slide-kicker { font-size:11px; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin-bottom:8px; }
  h1 { font-size:34px; margin:6px 0 10px; } h2 { font-size:22px; margin:0 0 14px; }
  .lead { color:var(--muted); max-width:720px; }
  .metrics { display:grid; grid-template-columns:repeat(auto-fit, minmax(170px, 1fr)); gap:12px; margin:16px 0; }
  .metric { background:#0e141d; border:1px solid var(--line); border-radius:8px; padding:12px 14px; }
  .metric span { display:block; font-size:11px; color:var(--muted); text-transform:uppercase; letter-spacing:.06em; }
  .metric b { font-size:19px; }
  table { width:100%; border-collapse:collapse; margin:10px 0 16px; font-size:13px; }
  th, td { text-align:left; padding:7px 9px; border-bottom:1px solid var(--line); }
  th { color:var(--muted); font-weight:600; font-size:11px; text-transform:uppercase; letter-spacing:.05em; }
  .note { color:var(--muted); font-size:12px; line-height:1.55; }
  code { background:#0e141d; padding:1px 5px; border-radius:4px; }
  @media print {
    body { background:#fff; color:#111; }
    .topbar { display:none; }
    .slide { display:block !important; page-break-after: always; break-after: page; border:1px solid #bbb; background:#fff; color:#111; min-height:auto; margin:0 0 12px; }
    .metric, table th, table td { border-color:#bbb; }
    .metric { background:#f5f5f5; } .note, .slide-kicker { color:#555; }
  }
</style>
</head>
<body>
<div class="topbar">
  <b>${esc(h.projectName || "SELM")} — Bid Proposal</b>
  <span class="spacer"></span>
  <button id="deck-prev" type="button">Prev</button>
  <span id="deck-counter">1/10</span>
  <button id="deck-next" type="button">Next</button>
</div>
<main id="deck">
${slides}
</main>
<script>
(function () {
  var slides = Array.prototype.slice.call(document.querySelectorAll('.slide'));
  var idx = 0;
  var counter = document.getElementById('deck-counter');
  function show(i) {
    idx = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach(function (s, k) { s.classList.toggle('active', k === idx); });
    if (counter) counter.textContent = (idx + 1) + '/' + slides.length;
  }
  document.getElementById('deck-prev').addEventListener('click', function () { show(idx - 1); });
  document.getElementById('deck-next').addEventListener('click', function () { show(idx + 1); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
  });
  var base = ${JSON.stringify(basePrice)};
  function fmt(n) {
    var s = String(Math.round(n));
    return 'Rp ' + s.replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  }
  function recalc() {
    var total = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.opt-toggle'), function (cb) {
      if (cb.checked) total += Number(cb.getAttribute('data-cost')) || 0;
    });
    var ot = document.getElementById('options-total');
    var bt = document.getElementById('bid-total-with-options');
    if (ot) ot.textContent = fmt(total);
    if (bt) bt.textContent = fmt(base + total);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.opt-toggle'), function (cb) {
    cb.addEventListener('change', recalc);
  });
  show(0);
  recalc();
})();
</script>
</body>
</html>
`;
}

export function bidForRuntime(runtime, opts = {}) {
  const schedule = runtime.ensureSchedule();
  const design = runtime.project.design;
  const summary = designSummary(design);
  const nrm1 = buildNRM1CostPlan(schedule, { onCosts: runtime.project.onCosts || DEFAULT_ON_COSTS, areaM2: summary.floorAreaM2 });
  const takeoff = buildTakeoff(design, schedule);
  const cashflow = buildCashFlow(schedule);
  const evmDay = opts.evmDay === undefined || opts.evmDay === null ? Math.round((schedule.durationDays || 0) / 2) : Number(opts.evmDay);
  const earnedValue = buildEarnedValue(schedule, { day: evmDay, baseline: runtime.project.baseline || null });
  const options = Array.isArray(opts.options) ? opts.options : (runtime.project.bidOptions || []);
  const marginPct = opts.marginPct === undefined || opts.marginPct === null || opts.marginPct === "" ? 12 : Number(opts.marginPct);
  return buildBidProposal(schedule, {
    nrm1, takeoff, cashflow, earnedValue,
    areaM2: summary.floorAreaM2,
    marginPct,
    options,
    projectName: opts.projectName || runtime.project.name,
    design, summary,
  });
}
