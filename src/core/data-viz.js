import { createHash } from "node:crypto";
import { addDays } from "./schedule.js";
import { buildCashFlow } from "./cashflow.js";
import { buildEarnedValue } from "./earned-value.js";

export const VIZ_DEFAULTS = {
  FPS: 30,
  SCENE_SECONDS: 4,
  WIDTH: 1280,
  HEIGHT: 720,
  MARGIN: 64,
  SAMPLE_DAYS: 10,
  EVM_DAYS: [0, 30, 60, 90, 120],
};

export const VIZ_SCENES = [
  { id: "phases", title: "Cost by phase" },
  { id: "spend", title: "Cumulative spend" },
  { id: "evm", title: "PV / EV / AC" },
];

export const VIZ_HONESTY_NOTES = [
  "Tidak ada file MP4/WebM: tidak ada encoder video; 'video' = SVG mandiri per frame + pemutar JS di browser.",
  "Tanpa TTS/narasi, tanpa WebGL/GPU, tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM) — semua angka dari schedule SELM sendiri.",
  "Setiap frame deterministik dari schedule + buildCashFlow + buildEarnedValue; tidak ada Date.now()/Math.random().",
];

const W = VIZ_DEFAULTS.WIDTH;
const H = VIZ_DEFAULTS.HEIGHT;
const M = VIZ_DEFAULTS.MARGIN;
const SCENE_FRAMES = VIZ_DEFAULTS.FPS * VIZ_DEFAULTS.SCENE_SECONDS;
const TOTAL_FRAMES = SCENE_FRAMES * VIZ_SCENES.length;

const EVM_COLORS = { pv: "#4cc2ff", ev: "#3fb950", ac: "#d29922" };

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

function round1(v) {
  return Math.round((Number(v) || 0) * 10) / 10;
}

function round4(v) {
  return Math.round((Number(v) || 0) * 10000) / 10000;
}

function sha12(obj) {
  return createHash("sha256").update(JSON.stringify(obj)).digest("hex").slice(0, 12);
}

function stableSeries(series) {
  return {
    durationDays: series.durationDays,
    startDate: series.startDate,
    endDate: series.endDate,
    totalCost: series.totalCost,
    days: series.days,
    daily: series.daily,
    cumulative: series.cumulative,
    spend: series.spend,
    phases: series.phases,
    evm: series.evm,
    peak: series.peak,
  };
}

export function vizSeries(schedule, { cashflow = buildCashFlow(schedule), earnedValue } = {}) {
  const durationDays = Number(schedule?.durationDays) || 0;
  const startDate = schedule?.startDate || "";
  const endDate = schedule?.endDate || "";
  const totalCost = Number(schedule?.totalCost) || 0;
  const days = Array.from({ length: durationDays + 1 }, (_, d) => d);
  const daily = cashflow.daily.slice();
  const cumulative = cashflow.cumulative.slice();
  const spend = [];
  for (let d = 0; d <= durationDays; d += VIZ_DEFAULTS.SAMPLE_DAYS) {
    const cost = cumulative[d] ?? 0;
    spend.push({
      day: d,
      date: addDays(startDate, d),
      cost,
      pct: totalCost ? round4(cost / totalCost) : 0,
    });
  }
  const elements = schedule?.elements || [];
  const phases = (schedule?.phases || []).map((p) => {
    const rows = elements.filter((e) => e.phase === p.id);
    const cost = rows.reduce((s, e) => s + (Number(e.cost) || 0), 0);
    return {
      id: p.id,
      name: p.name || p.id,
      color: p.color || "#8b9bb0",
      count: rows.length,
      cost: Math.round(cost),
      startDay: Math.round((Number(p.start) || 0) * durationDays),
      endDay: Math.round((Number(p.end) || 0) * durationDays),
    };
  });
  const evm = VIZ_DEFAULTS.EVM_DAYS.map((day) => {
    const d = Math.min(durationDays, Math.max(0, day));
    const row = typeof earnedValue === "function"
      ? earnedValue(d)
      : buildEarnedValue(schedule, { day: d });
    return { day, pv: row.pv, ev: row.ev, ac: row.ac, spi: row.spi, cpi: row.cpi };
  });
  let peak = { day: 0, cost: 0 };
  for (let d = 0; d <= durationDays; d++) {
    if ((daily[d] || 0) > peak.cost) peak = { day: d, cost: daily[d] };
  }
  return { durationDays, startDate, endDate, totalCost, days, daily, cumulative, spend, phases, evm, peak };
}

export function buildDataViz(schedule, opts = {}) {
  if (!schedule || !Array.isArray(schedule.elements) || schedule.elements.length === 0) {
    return { ok: false, error: "No schedule elements" };
  }
  const series = vizSeries(schedule, opts);
  const hash = sha12({ series: stableSeries(series) });
  const meta = {
    startDate: series.startDate,
    endDate: series.endDate,
    durationDays: series.durationDays,
    totalCost: series.totalCost,
    hash,
  };
  const scenes = VIZ_SCENES.map((s, i) => ({
    id: s.id,
    title: s.title,
    startFrame: i * SCENE_FRAMES,
    endFrame: (i + 1) * SCENE_FRAMES - 1,
  }));
  const timeline = {
    fps: VIZ_DEFAULTS.FPS,
    sceneSeconds: VIZ_DEFAULTS.SCENE_SECONDS,
    totalSeconds: VIZ_DEFAULTS.SCENE_SECONDS * VIZ_SCENES.length,
    frames: TOTAL_FRAMES,
    sceneFrames: SCENE_FRAMES,
    scenes,
  };
  return { ok: true, meta, timeline, series };
}

export function vizFrame(viz, frame) {
  const total = viz?.timeline?.frames ?? TOTAL_FRAMES;
  const f = Math.max(0, Math.min(total - 1, Math.floor(Number(frame) || 0)));
  const sceneFrames = viz?.timeline?.sceneFrames ?? SCENE_FRAMES;
  const scenes = viz?.timeline?.scenes ?? VIZ_SCENES;
  const idx = Math.min(scenes.length - 1, Math.floor(f / sceneFrames));
  const localFrame = f % sceneFrames;
  const t = round4(localFrame / Math.max(1, sceneFrames - 1));
  return { scene: scenes[idx].id, localFrame, t };
}

function frameDay(series, t) {
  return Math.max(0, Math.min(series.durationDays, Math.round(t * series.durationDays)));
}

function phasesSVG(viz, frame, f) {
  const s = viz.series;
  const p = f.t;
  const top = 160;
  const labelW = 250;
  const barX = M + labelW;
  const maxW = W - M - barX;
  const maxCost = Math.max(1, ...s.phases.map((ph) => ph.cost));
  const rowH = 104;
  const parts = [];
  parts.push(`<text x="${M}" y="112" fill="#8b9bb0" font-size="18">${esc(viz.timeline.scenes[0].title)} · total ${esc(idr(s.totalCost))} · ${esc(s.durationDays)} hari</text>`);
  s.phases.forEach((ph, i) => {
    const y = top + i * rowH;
    const fullW = Math.round((maxW * ph.cost) / maxCost);
    const w = Math.round(fullW * p);
    parts.push(`<text x="${M}" y="${y + 26}" fill="#e6edf3" font-size="18" font-weight="700">${esc(ph.name)}</text>`);
    parts.push(`<text x="${M}" y="${y + 50}" fill="#8b9bb0" font-size="13">${esc(ph.count)} elemen · hari ${esc(ph.startDay)}–${esc(ph.endDay)}</text>`);
    parts.push(`<rect x="${barX}" y="${y + 8}" width="${maxW}" height="44" rx="6" fill="#141c27" stroke="#223041"/>`);
    parts.push(`<rect data-bar="${esc(ph.id)}" x="${barX}" y="${y + 8}" width="${Math.max(0, w)}" height="44" rx="6" fill="${esc(ph.color)}"/>`);
    parts.push(`<text data-cost="${esc(ph.id)}" x="${barX + 10}" y="${y + 36}" fill="#0b1017" font-size="16" font-weight="700">${esc(idr(ph.cost))}</text>`);
    parts.push(`<text x="${W - M}" y="${y + 36}" text-anchor="end" fill="#8b9bb0" font-size="13">${esc(ph.count)} elemen</text>`);
  });
  parts.push(`<text x="${M}" y="${H - 28}" fill="#8b9bb0" font-size="12">Bar tumbuh mengikuti progres scene (frame ${esc(frame)} / ${SCENE_FRAMES - 1}). Warna dari schedule.phases[].color.</text>`);
  return parts.join("\n");
}

function spendSVG(viz, frame, f) {
  const s = viz.series;
  const day = frameDay(s, f.t);
  const x0 = M + 24;
  const x1 = W - M;
  const y0 = 152;
  const y1 = H - 84;
  const plotW = x1 - x0;
  const plotH = y1 - y0;
  const maxDaily = Math.max(1, ...s.daily);
  const maxCum = Math.max(1, s.totalCost || Math.max(...s.cumulative));
  const parts = [];
  parts.push(`<text x="${M}" y="112" fill="#8b9bb0" font-size="18">${esc(viz.timeline.scenes[1].title)} · hari ${esc(day)} · ${esc(addDays(s.startDate, day))} · kumulatif ${esc(idr(s.cumulative[day] || 0))}</text>`);
  parts.push(`<rect x="${x0}" y="${y0}" width="${plotW}" height="${plotH}" fill="#0e141d" stroke="#223041"/>`);
  const barW = plotW / Math.max(1, s.durationDays + 1);
  s.daily.forEach((v, d) => {
    if (!(v > 0)) return;
    const h = Math.max(1, Math.round((v / maxDaily) * plotH * 0.55));
    const x = round1(x0 + (d / Math.max(1, s.durationDays)) * plotW);
    parts.push(`<rect data-daily="${d}" x="${x}" y="${round1(y1 - h)}" width="${round1(Math.max(1, barW - 0.5))}" height="${h}" fill="#2d3a4d"/>`);
  });
  const px = (d) => round1(x0 + (d / Math.max(1, s.durationDays)) * plotW);
  const py = (v) => round1(y1 - (v / maxCum) * plotH);
  const pts = s.spend.map((pt) => `${px(pt.day)},${py(pt.cost)}`).join(" ");
  parts.push(`<polyline data-curve="cumulative" fill="none" stroke="#4cc2ff" stroke-width="3" points="${pts}"/>`);
  s.spend.forEach((pt) => {
    parts.push(`<circle data-point="${pt.day}" cx="${px(pt.day)}" cy="${py(pt.cost)}" r="4" fill="#4cc2ff"/>`);
  });
  const cx = px(day);
  const cy = py(s.cumulative[day] || 0);
  parts.push(`<line data-day-line="${day}" x1="${cx}" y1="${y0}" x2="${cx}" y2="${y1}" stroke="#3fb950" stroke-width="2" stroke-dasharray="5 4"/>`);
  parts.push(`<circle data-day-dot="${day}" cx="${cx}" cy="${cy}" r="6" fill="#3fb950"/>`);
  parts.push(`<text x="${M}" y="${H - 40}" fill="#8b9bb0" font-size="12">13 titik kurva (langkah ${VIZ_DEFAULTS.SAMPLE_DAYS} hari) + ${esc(s.daily.length)} bar harian · puncak ${esc(idr(s.peak.cost))} hari ${esc(s.peak.day)}</text>`);
  parts.push(`<text x="${W - M}" y="${H - 40}" text-anchor="end" fill="#8b9bb0" font-size="12">${esc(idr(s.totalCost))} · ${esc(s.durationDays)} hari</text>`);
  return parts.join("\n");
}

function evmSVG(viz, frame, f) {
  const s = viz.series;
  const x0 = M + 24;
  const x1 = W - M;
  const y0 = 152;
  const y1 = H - 96;
  const plotW = x1 - x0;
  const plotH = y1 - y0;
  const maxDur = Math.max(1, ...s.evm.map((r) => r.day));
  const maxVal = Math.max(1, ...s.evm.flatMap((r) => [r.pv, r.ev, r.ac]));
  const px = (d) => round1(x0 + (d / maxDur) * plotW);
  const py = (v) => round1(y1 - (v / maxVal) * plotH);
  const parts = [];
  const last = s.evm[s.evm.length - 1] || { spi: 0, cpi: 0 };
  parts.push(`<text x="${M}" y="112" fill="#8b9bb0" font-size="18">${esc(viz.timeline.scenes[2].title)} · 5 titik EVM · SPI ${esc(last.spi)} · CPI ${esc(last.cpi)}</text>`);
  parts.push(`<rect x="${x0}" y="${y0}" width="${plotW}" height="${plotH}" fill="#0e141d" stroke="#223041"/>`);
  for (const key of ["pv", "ev", "ac"]) {
    const pts = s.evm.map((r) => `${px(r.day)},${py(r[key])}`).join(" ");
    parts.push(`<polyline data-series="${key}" fill="none" stroke="${EVM_COLORS[key]}" stroke-width="3" points="${pts}"/>`);
    s.evm.forEach((r) => {
      parts.push(`<circle data-series="${key}" data-day="${r.day}" cx="${px(r.day)}" cy="${py(r[key])}" r="4" fill="${EVM_COLORS[key]}"/>`);
    });
  }
  parts.push(`<text x="${M}" y="${H - 46}" fill="#4cc2ff" font-size="13">PV</text>`);
  parts.push(`<text x="${M + 46}" y="${H - 46}" fill="#3fb950" font-size="13">EV</text>`);
  parts.push(`<text x="${M + 92}" y="${H - 46}" fill="#d29922" font-size="13">AC</text>`);
  parts.push(`<text x="${M + 150}" y="${H - 46}" fill="#8b9bb0" font-size="12">hari ${s.evm.map((r) => r.day).join(" / ")} · ${esc(idr(s.totalCost))}</text>`);
  parts.push(`<text x="${W - M}" y="${H - 46}" text-anchor="end" fill="#8b9bb0" font-size="12">SPI ${esc(last.spi)} · CPI ${esc(last.cpi)}</text>`);
  return parts.join("\n");
}

export function vizToSVG(viz, { frame = 0 } = {}) {
  const total = viz?.timeline?.frames ?? TOTAL_FRAMES;
  const f = Math.max(0, Math.min(total - 1, Math.floor(Number(frame) || 0)));
  const map = vizFrame(viz, f);
  const sceneTitle = (viz.timeline.scenes.find((s) => s.id === map.scene) || {}).title || map.scene;
  const body = map.scene === "phases"
    ? phasesSVG(viz, f, map)
    : map.scene === "spend"
      ? spendSVG(viz, f, map)
      : evmSVG(viz, f, map);
  const parts = [];
  parts.push(`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace" data-scene="${esc(map.scene)}" data-frame="${esc(f)}" role="img">`);
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#0b1017"/>`);
  parts.push(`<text x="${M}" y="54" fill="#e6edf3" font-size="26" font-weight="700">${esc(sceneTitle)}</text>`);
  parts.push(`<text x="${W - M}" y="54" text-anchor="end" fill="#8b9bb0" font-size="14">SELM Data Viz · scene ${esc(map.scene)} · frame ${esc(f)} / ${esc(total - 1)} · hash ${esc(viz.meta?.hash || "")}</text>`);
  parts.push(`<line x1="${M}" y1="76" x2="${W - M}" y2="76" stroke="#223041" stroke-width="1"/>`);
  parts.push(body);
  parts.push(`<text x="${W - M}" y="${H - 16}" text-anchor="end" fill="#8b9bb0" font-size="11">SVG deterministik per frame · tanpa MP4/encoder · data dari schedule SELM</text>`);
  parts.push(`</svg>`);
  return parts.join("\n");
}

export function vizToJSON(viz) {
  return { meta: viz.meta, timeline: viz.timeline, series: viz.series };
}

export function vizToHTML(viz) {
  const total = viz?.timeline?.frames ?? TOTAL_FRAMES;
  const frames = [];
  for (let i = 0; i < total; i++) frames.push(vizToSVG(viz, { frame: i }));
  const keyFrames = [0, Math.floor(total / 3), Math.floor((total * 2) / 3)];
  const printFrames = keyFrames.map((k) => `<div class="print-frame">${vizToSVG(viz, { frame: k })}</div>`).join("\n");
  const scenes = viz.timeline.scenes.map((s, i) => `<button type="button" class="viz-tab" data-scene="${esc(s.id)}" data-start="${s.startFrame}">${esc(s.title)}</button>`).join("");
  const hash = viz.meta?.hash || "";
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>SELM Data Viz — ${esc(hash)}</title>
<style>
  :root { color-scheme: dark; }
  body { margin:0; background:#0b1017; color:#e6edf3; font-family:ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  header { max-width:1280px; margin:0 auto; padding:18px 16px 6px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  header h1 { font-size:18px; margin:0; flex:1 1 240px; }
  button { background:#141c27; color:#e6edf3; border:1px solid #223041; border-radius:6px; padding:7px 12px; cursor:pointer; font:inherit; }
  button:hover { border-color:#4cc2ff; }
  button.active { border-color:#4cc2ff; color:#4cc2ff; }
  #viz-stage { max-width:1280px; margin:0 auto; padding:0 16px; }
  #viz-stage svg { width:100%; height:auto; display:block; border:1px solid #223041; border-radius:8px; background:#0b1017; }
  .controls { max-width:1280px; margin:10px auto 0; padding:0 16px; display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
  #viz-slider { flex:1 1 320px; }
  .meta { max-width:1280px; margin:8px auto 24px; padding:0 16px; color:#8b9bb0; font-size:12px; line-height:1.6; }
  .print-frame { display:none; }
  @media print {
    body { background:#fff; color:#111; }
    header, .controls, .meta { display:none; }
    #viz-stage { max-width:none; padding:0; }
    #viz-stage svg { display:none; }
    .print-frame { display:block; page-break-after: always; break-after: page; }
    .print-frame svg { width:100%; height:auto; display:block; }
  }
</style>
</head>
<body>
<header>
  <h1>SELM Data Viz · ${esc(viz.meta?.startDate)} → ${esc(viz.meta?.endDate)} · ${esc(idr(viz.meta?.totalCost))}</h1>
  <button type="button" id="viz-play">Play</button>
  <button type="button" id="viz-pause">Pause</button>
  ${scenes}
</header>
<div class="controls">
  <input type="range" id="viz-slider" min="0" max="${total - 1}" value="0" step="1">
  <span id="viz-label">frame 0 / ${total - 1}</span>
</div>
<div id="viz-stage"></div>
<div class="meta">
  ${esc(viz.timeline.scenes.length)} scene × ${esc(viz.timeline.sceneSeconds)} dtk × ${esc(viz.timeline.fps)} fps = ${esc(total)} frame SVG deterministik · hash ${esc(hash)} · ${esc(VIZ_HONESTY_NOTES[0])}
</div>
<div class="print-frames">${printFrames}</div>
<script>
(function () {
  var FRAMES = ${JSON.stringify(frames)};
  var TOTAL = FRAMES.length;
  var stage = document.getElementById('viz-stage');
  var slider = document.getElementById('viz-slider');
  var label = document.getElementById('viz-label');
  var playBtn = document.getElementById('viz-play');
  var pauseBtn = document.getElementById('viz-pause');
  var timer = null;
  var frame = 0;
  function render(i) {
    frame = Math.max(0, Math.min(TOTAL - 1, i));
    stage.innerHTML = FRAMES[frame];
    if (slider) slider.value = String(frame);
    if (label) label.textContent = 'frame ' + frame + ' / ' + (TOTAL - 1);
    Array.prototype.forEach.call(document.querySelectorAll('.viz-tab'), function (b) {
      var start = Number(b.getAttribute('data-start')) || 0;
      b.classList.toggle('active', frame >= start && frame < start + 120);
    });
  }
  function play() {
    if (timer) return;
    timer = setInterval(function () { render((frame + 1) % TOTAL); }, 1000 / 30);
  }
  function pause() {
    if (timer) { clearInterval(timer); timer = null; }
  }
  if (slider) slider.addEventListener('input', function () { pause(); render(Number(slider.value) || 0); });
  if (playBtn) playBtn.addEventListener('click', play);
  if (pauseBtn) pauseBtn.addEventListener('click', pause);
  Array.prototype.forEach.call(document.querySelectorAll('.viz-tab'), function (b) {
    b.addEventListener('click', function () { pause(); render(Number(b.getAttribute('data-start')) || 0); });
  });
  render(0);
})();
</script>
</body>
</html>
`;
}
