import { PACKAGES, packageIdForElement, buildNRM1CostPlan } from "/core/nrm1.js";
import { buildEarnedValue, plannedFraction } from "/core/earned-value.js";
import { baselineCashFlow, baselineDiff } from "/core/baseline.js";
import { elementRefs } from "/core/element-refs.js";
import { normalizeReview, reviewSummary } from "/core/sheet-review.js";
import { flattenFeatureTree, searchFeatureTree } from "/core/feature-tree.js";
import {
  ONBOARDING_DEFAULTS,
  ONBOARDING_STEPS,
  ONBOARDING_HONESTY_NOTES,
  normalizeOnboardingState,
  onboardingShouldShow,
  onboardingStart,
  onboardingNext,
  onboardingPrev,
  onboardingDismiss,
  onboardingComplete,
  onboardingReset,
  onboardingCurrentStep,
} from "/core/onboarding.js";

const $ = (id) => document.getElementById(id);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const state = {
  data: null,
  design: null,
  schedule: null,
  params: {},
  rates: {},
  defaultParams: null,
  defaultRates: null,
  day: 0,
  dayAtEnd: true,
  playing: false,
  playSpeed: 1,
  loop: false,
  playLast: 0,
  lastPlanPaint: 0,
  ghostFuture: true,
  phaseColor: false,
  explode: 0,
  selectedId: null,
  isolatedId: null,
  measureMode: null,
  measurePoints: [],
  viewpointsData: null,
  measuresData: null,
  stressResults: {},
  layersVisible: {},
  view: "plan",
  activeTab: "canvas",
  nanoDsl: "",
  timeline: { tasks: new Map(), order: [] },
  palette: { open: false, index: 0, items: [] },
  paramAuto: true,
  paramDirty: false,
  paramTimer: null,
  rateTimer: null,
  refreshSeq: 0,
  takeoff: null,
  bom: null,
  cashflow: null,
  gantt: null,
  hour: 12,
  undoStack: [],
  lastAppliedRates: null,
  lastAppliedParams: null,
  onCosts: { prelims: 10, overheads: 5, risk: 4 },
  baseline: null,
  packagesVisible: {},
  packageSolo: null,
  showServices: false,
  xrayServices: false,
  highlightLive: false,
  context: false,
  levelFilter: "all",
  m5Tab: "model",
  costPlanMode: "package",
  baselineMode: "current",
  sheetId: "A-101",
  sheetLoaded: null,
  sheetReview: null,
  featureTreeData: null,
  steelConnData: null,
  resetArmed: false,
  resetTimer: null,
  lastM5Paint: 0,
  packageCache: new Map(),
  deckAutoCollapsed: false,
  sidebarAutoHidden: false,
  showBaseline: true,
  onboardingData: null,
  onboardingState: null,
  onboardingMemory: null,
  onboardingOpen: false,
};

async function api(path, opts = {}) {
  const res = await fetch(path, { headers: { "content-type": "application/json" }, ...opts });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { throw new Error(text.slice(0, 200) || `HTTP ${res.status}`); }
  if (!res.ok) throw new Error(json.error || `HTTP ${res.status}`);
  return json;
}

let toastTimer = null;
function toast(msg, kind = "") {
  const el = $("toast");
  el.textContent = msg;
  el.className = `toast show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.className = "toast"; }, 3200);
}
function setStatus(msg) { $("status-msg").textContent = msg; }

function fmtIDR(n) {
  const v = Number(n) || 0;
  if (Math.abs(v) >= 1e9) return `Rp ${(v / 1e9).toFixed(2)} M`;
  if (Math.abs(v) >= 1e6) return `Rp ${(v / 1e6).toFixed(1)} jt`;
  if (Math.abs(v) >= 1e3) return `Rp ${(v / 1e3).toFixed(0)} rb`;
  return `Rp ${Math.round(v)}`;
}
function addDays(dateStr, days) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + Math.round(days));
  return d.toISOString().slice(0, 10);
}
function scheduleMap() {
  return new Map((state.schedule?.elements || []).map((e) => [e.id, e]));
}
function scheduleStateAt(day) {
  const s = state.schedule;
  if (!s) return null;
  const d = Math.max(0, Math.min(s.durationDays, Number(day) || 0));
  const built = s.elements.filter((e) => e.endDay <= d);
  const inProgress = s.elements.filter((e) => e.startDay <= d && e.endDay > d);
  const future = s.elements.filter((e) => e.startDay > d);
  const costToDate = built.reduce((a, e) => a + e.cost, 0);
  const activePhase = [...s.phases].reverse().find((p) => d >= p.start * s.durationDays) || s.phases[0];
  return {
    day: d,
    date: addDays(s.startDate, d),
    progress: s.elements.length ? built.length / s.elements.length : 0,
    counts: { built: built.length, inProgress: inProgress.length, future: future.length, total: s.elements.length },
    costToDate,
    costTotal: s.totalCost,
    activePhase,
  };
}

function isPackageVisible(id) {
  if (state.packageSolo) return id === state.packageSolo;
  return state.packagesVisible[id] !== false;
}

function visibleScheduleElements() {
  return (state.schedule?.elements || []).filter((e) => isPackageVisible(packageIdForElement(e)));
}

function elementSpentToDate(e, day) {
  const d = Number(day) || 0;
  if (d >= e.endDay) return e.cost;
  if (d <= e.startDay) return 0;
  const span = Math.max(1, e.endDay - e.startDay);
  return e.cost * Math.max(0, Math.min(1, (d - e.startDay) / span));
}

function visibleScopeAt(day) {
  const els = visibleScheduleElements();
  const total = els.reduce((a, e) => a + e.cost, 0);
  const toDate = els.reduce((a, e) => a + elementSpentToDate(e, day), 0);
  return { elements: els, total, toDate, pct: total ? toDate / total : 0, left: total - toDate };
}

function earnedValueAt(day) {
  const s = state.schedule;
  if (!s) return null;
  const visibleIds = new Set(visibleScheduleElements().map((e) => e.id));
  const progressById = {};
  const actualById = {};
  for (const e of s.elements) {
    if (e.progress !== undefined) progressById[e.id] = e.progress;
    if (e.actualCost !== undefined) actualById[e.id] = e.actualCost;
  }
  return buildEarnedValue(s, { day, baseline: state.baseline, visibleIds, progressById, actualById });
}

function monthlyBuckets(cf) {
  if (!cf) return [];
  const start = new Date(`${cf.startDate}T00:00:00Z`);
  const end = new Date(`${addDays(cf.startDate, cf.durationDays)}T00:00:00Z`);
  const months = [];
  let cur = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (cur <= end) {
    const key = `${cur.getUTCFullYear()}-${String(cur.getUTCMonth() + 1).padStart(2, "0")}`;
    months.push({ key, label: cur.toLocaleString("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" }), spend: 0, cumulative: 0 });
    cur = new Date(Date.UTC(cur.getUTCFullYear(), cur.getUTCMonth() + 1, 1));
  }
  for (let d = 0; d <= cf.durationDays; d++) {
    const date = new Date(`${addDays(cf.startDate, d)}T00:00:00Z`);
    const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
    const m = months.find((x) => x.key === key);
    if (m) m.spend += cf.daily[d] || 0;
  }
  let acc = 0;
  for (const m of months) { acc += m.spend; m.cumulative = acc; }
  return months;
}

function packageTotals() {
  const totals = Object.fromEntries(PACKAGES.map((p) => [p.id, { cost: 0, count: 0 }]));
  for (const e of state.schedule?.elements || []) {
    const id = packageIdForElement(e);
    if (!totals[id]) totals[id] = { cost: 0, count: 0 };
    totals[id].cost += e.cost;
    totals[id].count++;
  }
  return totals;
}

function onCostTotal(base) {
  const oc = state.onCosts || { prelims: 10, overheads: 5, risk: 4 };
  const pct = (Number(oc.prelims) || 0) + (Number(oc.overheads) || 0) + (Number(oc.risk) || 0);
  return { pct, amount: base * pct / 100 };
}

const AI_MODULES = [
  { id: "AIR", name: "AIR", desc: "AI Render", tab: "canvas", run: () => runTool("selm.render.svg", { view: "plan" }) },
  { id: "AIC", name: "AIC", desc: "Concept", tab: "canvas", run: () => runTool("selm.concept.generate", { count: 3 }) },
  { id: "AIA", name: "AIA", desc: "Animation", tab: "canvas", run: () => runTool("selm.animate.generate", { duration: 8, fps: 24 }) },
  { id: "AIM", name: "AIM", desc: "3D Assets", tab: "view3d", run: () => runTool("selm.asset.add", { type: "table", x: 3000, y: 2000 }) },
  { id: "AIT", name: "AIT", desc: "Assistant", tab: "agent", run: () => switchTab("agent") },
  { id: "AIF", name: "AIF", desc: "Canvas", tab: "canvas", run: () => switchTab("canvas") },
];
const ELF_TOOLS = [
  { id: "Road", name: "Road", desc: "Parametric road", run: () => runTool("selm.road.add", { width: 6000 }) },
  { id: "Sunlight", name: "Sunlight", desc: "Solar analysis", run: () => runTool("selm.sunlight.analyze", {}) },
  { id: "Material", name: "Material", desc: "Material manager", run: () => runTool("selm.material.list", {}) },
  { id: "CleanUp", name: "CleanUp", desc: "Model cleanup", run: () => runTool("selm.cleanup.run", {}) },
  { id: "MakeFace", name: "MakeFace", desc: "Faces from edges", run: () => runTool("selm.makefaces.run", {}) },
  { id: "Selection", name: "Selection", desc: "Smart select", run: () => runTool("selm.select.query", { type: "wall" }) },
  { id: "AIFlow", name: "AIFlow", desc: "Nano DSL", run: () => { switchTab("nano"); runNano(); } },
  { id: "HouseLayout", name: "HouseLayout", desc: "House layout", run: () => runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 }) },
];

function renderModules() {
  $("modules-ai").innerHTML = AI_MODULES.map((m) => `<button class="module ai" data-id="${m.id}"><div class="m-name">${m.name}</div><div class="m-desc">${m.desc}</div></button>`).join("");
  $("modules-elf").innerHTML = ELF_TOOLS.map((m) => `<button class="module elf" data-id="${m.id}"><div class="m-name">${m.name}</div><div class="m-desc">${m.desc}</div></button>`).join("");
  $("modules-ai").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const m = AI_MODULES.find((x) => x.id === b.dataset.id);
    if (m.tab) switchTab(m.tab);
    m.run();
  }));
  $("modules-elf").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    const m = ELF_TOOLS.find((x) => x.id === b.dataset.id);
    m.run();
  }));
}

function switchTab(name) {
  state.activeTab = name;
  document.querySelectorAll("#tabs button").forEach((b) => b.classList.toggle("active", b.dataset.tab === name));
  document.querySelectorAll(".tab-panel").forEach((p) => p.classList.toggle("active", p.id === `tab-${name}`));
  const deck = $("deck");
  const layout = $("layout");
  if (name === "model5d") {
    if (deck && !deck.classList.contains("collapsed")) {
      state.deckAutoCollapsed = true;
      deck.classList.add("collapsed");
      $("btn-deck")?.classList.remove("active");
    }
    if (layout && !layout.classList.contains("side-hidden")) {
      state.sidebarAutoHidden = true;
      layout.classList.add("side-hidden");
    }
  } else {
    if (state.deckAutoCollapsed) {
      state.deckAutoCollapsed = false;
      deck?.classList.remove("collapsed");
      $("btn-deck")?.classList.add("active");
    }
    if (state.sidebarAutoHidden) {
      state.sidebarAutoHidden = false;
      layout?.classList.remove("side-hidden");
    }
  }
  if (name === "view3d") requestAnimationFrame(() => draw3D());
  if (name === "schedule") loadScheduleData();
  if (name === "model5d") requestAnimationFrame(() => { draw3D(); renderModel5D(); });
}

function updatePills(data) {
  const su = data.bridges?.sketchup;
  const suEl = $("pill-su");
  suEl.className = `pill ${su?.online ? "on" : "off"}`;
  suEl.querySelector("b").textContent = su?.online ? `online :${su.port || 4571}` : "offline";
  const ac = data.bridges?.autocad;
  const acEl = $("pill-acad");
  acEl.className = `pill ${ac?.installed ? (ac.running ? "on" : "warn") : "off"}`;
  acEl.querySelector("b").textContent = ac?.installed ? (ac.running ? "running (COM)" : ac.mode || "installed") : "not found";
  const nano = data.nano;
  const nEl = $("pill-nano");
  nEl.className = `pill ${nano?.trained ? "on" : "warn"}`;
  nEl.querySelector("b").textContent = nano?.trained ? `${Math.round(nano.params / 1000)}K params` : "not trained";
}

function updateStats(data) {
  const s = data.summary;
  $("stat-elements").textContent = s.elements;
  $("stat-area").textContent = `${s.floorAreaM2} m²`;
  $("stat-walls").textContent = `${s.wallLengthM} m`;
  $("stat-bounds").textContent = `${(s.bounds.w / 1000).toFixed(1)}×${(s.bounds.d / 1000).toFixed(1)}×${(s.bounds.h / 1000).toFixed(1)} m`;
  const v = $("stat-verify");
  v.textContent = data.report.ok ? `OK · ${data.report.warnings.length} warn` : `${data.report.errors.length} errors`;
  v.className = data.report.ok ? "ok" : "bad";
  $("status-project").textContent = data.project;
}

function updateNanoInfo(data) {
  const n = data.nano;
  const el = $("nano-info");
  if (!n?.trained) {
    el.innerHTML = '<div class="kv"><span>Status</span><b>belum dilatih</b></div><div class="kv"><span>Hint</span><b>npm run nano:train</b></div>';
    return;
  }
  el.innerHTML = `
    <div class="kv"><span>Params</span><b>${n.params.toLocaleString()}</b></div>
    <div class="kv"><span>Vocab</span><b>${n.vocab}</b></div>
    <div class="kv"><span>Context</span><b>${n.context} chars</b></div>
    <div class="kv"><span>Hidden</span><b>${n.embDim}→${n.hiddenDim}</b></div>
    <div class="kv"><span>Size</span><b>${(n.bytes / 1024).toFixed(0)} KB</b></div>
    <div class="kv"><span>Format</span><b>${n.format}</b></div>`;
}

function renderConcepts(variants) {
  const el = $("concept-view");
  if (!variants?.length) { el.classList.add("hidden"); el.innerHTML = ""; return; }
  el.classList.remove("hidden");
  el.innerHTML = variants.map((v) => `
    <div class="concept-card">
      <img src="/api/export/concept-${encodeURIComponent(v.id)}.svg?t=${Date.now()}" alt="${esc(v.name)}">
      <div class="cc-body">
        <div class="cc-name">${esc(v.name)}</div>
        <div class="swatches">${Object.values(v.palette || {}).slice(0, 8).map((c) => `<i style="background:${esc(c)}"></i>`).join("")}</div>
      </div>
    </div>`).join("");
}

function renderFiles(data) {
  const cards = [];
  const add = (name, meta, href, action) => cards.push(`<div class="file-card"><div class="fc-name">${esc(name)}</div><div class="fc-meta">${esc(meta)}</div><a href="${href}" target="_blank" rel="noopener">${action || "Open ↗"}</a></div>`);
  add("Plan SVG", "deterministic plan render (AIR) · interaktif 4D", "/api/export/plan.svg", "Open ↗");
  add("Axon SVG", "deterministic axonometric render", "/api/export/axon.svg", "Open ↗");
  add("DXF", "AutoCAD-compatible · 2D + 3D faces", "/api/export/design.dxf", "Download ↓");
  add("Design JSON", "design graph · mm", "/api/export/design.json", "Download ↓");
  add("Schedule 4D/5D JSON", "phases · start/end day · cost", "/api/export/schedule.json", "Download ↓");
  add("Schedule CSV", "4D/5D task table", "/api/export/schedule.csv", "Download ↓");
  add("Takeoff JSON", "quantity takeoff + BOM + flags", "/api/export/takeoff.json", "Download ↓");
  add("Takeoff CSV", "quantity takeoff table", "/api/export/takeoff.csv", "Download ↓");
  add("BOM CSV", "cut list / kit of parts", "/api/export/bom.csv", "Download ↓");
  add("Cash flow CSV", "5D S-curve data", "/api/export/cashflow.csv", "Download ↓");
  add("NRM1 CSV", "NRM1 elemental cost plan", "/api/export/nrm1.csv", "Download ↓");
  add("Earned value CSV", "EVM daily PV/EV/AC/SPI/CPI", "/api/export/earned-value.csv", "Download ↓");
  add("Sheets review CSV", "Agree/Clear status per sheet", "/api/export/sheets-review.csv", "Download ↓");
  add("Temp works CSV", "Temporary works volume & cost", "/api/export/temp-works.csv", "Download ↓");
  add("Construction Sheets", "6-sheet SVG/HTML pack (print → PDF)", "/api/export/sheets.html", "Open ↗");
  if (data.artifacts?.animation) add("Animation HTML", `AIA · ${data.artifacts.animation.bytes} bytes`, "/api/export/animation.html", "Open ↗");
  if (data.artifacts?.concepts?.variants) {
    for (const v of data.artifacts.concepts.variants) add(`Concept · ${v.name}`, "AIC variant", `/api/export/concept-${encodeURIComponent(v.id)}.svg`, "Open ↗");
  }
  if (data.artifacts?.dxf) add("DXF artifact", data.artifacts.dxf.path, "/api/export/design.dxf", "Download ↓");
  $("files-list").innerHTML = cards.join("");
}

/* ---------- 4D / 5D / Parametric state ---------- */
function setRangeFill(input) {
  if (!input) return;
  const min = Number(input.min || 0), max = Number(input.max || 100), val = Number(input.value || 0);
  const p = max > min ? ((val - min) / (max - min)) * 100 : 0;
  input.style.setProperty("--p", `${Math.max(0, Math.min(100, p))}%`);
}

function renderRibbons() {
  const s = state.schedule;
  if (!s) return;
  const html = s.phases.map((ph) => `<button class="ribbon-seg" data-phase-jump="${ph.id}" style="flex:${(ph.end - ph.start) * 100} 1 0;background:${ph.color}" title="${esc(ph.name)} · klik untuk lompat">${esc(ph.name)}</button>`).join("");
  for (const r of $$("[data-ribbon]")) r.innerHTML = html;
}

function renderLegend() {
  const s = state.schedule;
  const el = $("view3d-legend");
  if (!el || !s) return;
  el.innerHTML = s.phases.map((ph) => `<span class="lg"><i style="background:${ph.color}"></i>${esc(ph.name)}</span>`).join("");
}

function applyPlanProgress() {
  const host = $("plan-view");
  if (!host) return;
  host.classList.toggle("phase-color", state.phaseColor);
  const d = state.day;
  for (const node of host.querySelectorAll("[data-id]")) {
    const layer = node.dataset.layer;
    if (state.isolatedId && node.dataset.id !== state.isolatedId) { node.style.display = "none"; continue; }
    if (state.layersVisible[layer] === false) { node.style.display = "none"; continue; }
    node.style.display = "";
    const start = node.dataset.start !== undefined ? Number(node.dataset.start) : null;
    const end = node.dataset.end !== undefined ? Number(node.dataset.end) : null;
    let op = 1;
    if (start !== null && end !== null) {
      if (d >= end) op = 1;
      else if (d >= start) op = 0.62;
      else op = state.ghostFuture ? 0.12 : 0;
    }
    node.style.opacity = String(op);
    node.classList.toggle("selected", node.dataset.id === state.selectedId);
  }
}

function updateTimeUI(opts = {}) {
  const s = state.schedule;
  if (!s) return;
  const dur = s.durationDays;
  const st = scheduleStateAt(state.day);
  const d = Math.round(state.day);
  for (const inp of $$("[data-day-slider]")) {
    inp.max = String(dur);
    inp.value = String(state.day);
    setRangeFill(inp);
  }
  for (const el of $$("[data-day-label]")) el.textContent = `Hari ${d} / ${dur}`;
  for (const el of $$("[data-day-date]")) el.textContent = st.date;
  for (const el of $$("[data-day-progress]")) el.textContent = `${Math.round(st.progress * 100)}%`;
  for (const el of $$("[data-day-cost]")) el.textContent = fmtIDR(st.costToDate);
  const ph = st.activePhase;
  for (const el of $$("[data-phase-chip]")) {
    el.textContent = ph ? ph.name : "—";
    if (ph) { el.style.color = ph.color; el.style.borderColor = `${ph.color}66`; el.style.background = `${ph.color}1f`; }
  }
  for (const b of $$("[data-play]")) { b.textContent = state.playing ? "⏸" : "▶"; b.classList.toggle("playing", state.playing); }
  for (const seg of $$(".ribbon-seg")) seg.classList.toggle("active", seg.dataset.phaseJump === ph?.id);
  $("time-big").textContent = `Hari ${d}`;
  $("time-sub").textContent = `${st.date} · ${ph?.name || ""}`;
  $("time-date").textContent = st.date;
  $("time-phase").textContent = ph?.name || "—";
  $("time-built").textContent = `${st.counts.built}/${st.counts.total}${st.counts.inProgress ? ` +${st.counts.inProgress}` : ""}`;
  $("time-cost").textContent = `${fmtIDR(st.costToDate)} / ${fmtIDR(st.costTotal)}`;
  $("progress-fill").style.width = `${Math.round(st.progress * 100)}%`;
  $("sec-sum-time").textContent = `${d}/${dur} · ${Math.round(st.progress * 100)}%`;
  $("pill-4d").querySelector("b").textContent = `Hari ${d} · ${Math.round(st.progress * 100)}%`;
  if (opts.plan !== false) {
    applyPlanProgress();
    updateScheduleDayUI();
  }
  if (state.activeTab === "model5d") {
    const now = performance.now();
    if (now - state.lastM5Paint > 80) {
      state.lastM5Paint = now;
      updateModel5DDayUI();
    }
  }
}

function updateCostUI() {
  const s = state.schedule;
  if (!s) return;
  const area = state.data?.summary?.floorAreaM2 || 0;
  $("cost-total").textContent = fmtIDR(s.totalCost);
  $("cost-m2").textContent = `${fmtIDR(s.totalCost / Math.max(1, area))} / m² · ${s.elements.length} elemen · ${s.durationDays} hari`;
  $("sec-sum-cost").textContent = fmtIDR(s.totalCost);
  $("pill-5d").querySelector("b").textContent = fmtIDR(s.totalCost);
  const maxPhase = Math.max(1, ...Object.values(s.costByPhase || {}));
  const phaseRows = (s.phases || []).map((ph) => {
    const cost = s.costByPhase?.[ph.id] || 0;
    return `<div class="bar-row"><span>${esc(ph.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${(cost / maxPhase) * 100}%;background:${ph.color}"></div></div><span class="bar-val">${fmtIDR(cost)}</span></div>`;
  }).join("");
  const mats = Object.entries(s.costByMaterial || {}).filter(([m]) => m !== "none").sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxMat = Math.max(1, ...mats.map(([, c]) => c));
  const matRows = mats.map(([m, cost]) => {
    const color = state.design?.materials?.[m]?.color || "#8b9bb0";
    return `<div class="bar-row"><span>${esc(m)}</span><div class="bar-track"><div class="bar-fill" style="width:${(cost / maxMat) * 100}%;background:${color}"></div></div><span class="bar-val">${fmtIDR(cost)}</span></div>`;
  }).join("");
  $("cost-phases").innerHTML = phaseRows + (matRows ? `<div class="sub-title" style="margin-top:4px">Top material <span>5D</span></div>${matRows}` : "");
  syncRateSliders();
}

function applyDay(day, { user = true } = {}) {
  const dur = state.schedule?.durationDays || 0;
  const d = Math.max(0, Math.min(dur, Number(day) || 0));
  state.day = d;
  if (user) state.dayAtEnd = d >= dur;
  updateTimeUI();
  draw3D();
}

function togglePlay() {
  if (!state.schedule) return;
  if (state.playing) { state.playing = false; updateTimeUI(); return; }
  if (state.day >= state.schedule.durationDays) state.day = 0;
  state.dayAtEnd = false;
  state.playing = true;
  state.playLast = 0;
  updateTimeUI();
  requestAnimationFrame(tickPlay);
}
function tickPlay(now) {
  if (!state.playing) return;
  if (!state.playLast) state.playLast = now;
  const dt = Math.min(0.1, (now - state.playLast) / 1000);
  state.playLast = now;
  const dur = state.schedule?.durationDays || 0;
  let next = state.day + dt * 24 * state.playSpeed;
  if (next >= dur) {
    if (state.loop) next = 0;
    else { next = dur; state.playing = false; state.dayAtEnd = true; }
  }
  state.day = next;
  updateTimeUI({ plan: false });
  if (now - state.lastPlanPaint > 90) {
    state.lastPlanPaint = now;
    applyPlanProgress();
    if (state.activeTab === "schedule") updateScheduleDayUI();
  }
  if (state.playing) requestAnimationFrame(tickPlay);
  else { state.playLast = 0; updateTimeUI(); }
}

/* ---------- Parametric controls ---------- */
const PARAM_DEFS = [
  { key: "w", label: "Lebar", min: 3000, max: 40000, step: 500, fmt: (v) => `${(v / 1000).toFixed(1)} m` },
  { key: "d", label: "Kedalaman", min: 3000, max: 40000, step: 500, fmt: (v) => `${(v / 1000).toFixed(1)} m` },
  { key: "bedrooms", label: "Kamar tidur", min: 1, max: 8, step: 1, fmt: (v) => `${v}` },
  { key: "bathrooms", label: "Kamar mandi", min: 0, max: 4, step: 1, fmt: (v) => `${v}` },
  { key: "wallHeight", label: "Tinggi dinding", min: 2200, max: 5000, step: 100, fmt: (v) => `${(v / 1000).toFixed(1)} m` },
  { key: "wallThickness", label: "Tebal dinding", min: 80, max: 400, step: 10, fmt: (v) => `${v} mm` },
  { key: "roofPitch", label: "Kemiringan atap", min: 0, max: 60, step: 1, fmt: (v) => `${v}°` },
  { key: "roofOverhang", label: "Overhang atap", min: 0, max: 1500, step: 50, fmt: (v) => `${v} mm` },
  { key: "roadWidth", label: "Lebar jalan", min: 2000, max: 20000, step: 500, fmt: (v) => `${(v / 1000).toFixed(1)} m` },
  { key: "stairSteps", label: "Anak tangga", min: 3, max: 40, step: 1, fmt: (v) => `${v}` },
  { key: "columnSize", label: "Ukuran kolom", min: 150, max: 800, step: 25, fmt: (v) => `${v} mm` },
];
const RATE_DEFS = [
  { key: "brick", label: "Bata", max: 3000000 },
  { key: "concrete", label: "Beton", max: 3000000 },
  { key: "wood", label: "Kayu", max: 12000000 },
  { key: "glass", label: "Kaca", max: 8000000 },
  { key: "steel", label: "Baja", max: 60000000 },
  { key: "tile", label: "Genteng", max: 6000000 },
  { key: "asphalt", label: "Aspal", max: 4000000 },
];

function buildParamControls() {
  const host = $("param-controls");
  if (!host || host.dataset.built) return;
  host.dataset.built = "1";
  host.innerHTML = PARAM_DEFS.map((d) => `<div class="slider-row"><label>${esc(d.label)}</label><input type="range" data-param="${d.key}" min="${d.min}" max="${d.max}" step="${d.step}"><span class="val" data-param-val="${d.key}">—</span></div>`).join("");
  host.querySelectorAll("input[type=range]").forEach(setRangeFill);
}
function syncParamControls() {
  const p = state.params || {};
  for (const d of PARAM_DEFS) {
    const inp = document.querySelector(`[data-param="${d.key}"]`);
    if (!inp) continue;
    const v = p[d.key] ?? d.min;
    inp.value = v;
    setRangeFill(inp);
    const val = document.querySelector(`[data-param-val="${d.key}"]`);
    if (val) val.textContent = d.fmt(Number(v));
  }
  const roof = p.roofType || "gable";
  $$("#param-roof-type button").forEach((b) => b.classList.toggle("active", b.dataset.roof === roof));
  $$("#param-toggles input[data-param-toggle]").forEach((cb) => { cb.checked = Boolean(p[cb.dataset.paramToggle]); });
  updateParamSummary();
}
function updateParamSummary() {
  const p = state.params || {};
  const sum = $("sec-sum-param");
  if (sum) sum.textContent = `${((p.w || 0) / 1000).toFixed(1)}×${((p.d || 0) / 1000).toFixed(1)} m · ${p.bedrooms}BR`;
}
function scheduleParamApply() {
  state.paramDirty = true;
  if (!state.paramAuto) { $("btn-param-apply").classList.add("active"); return; }
  clearTimeout(state.paramTimer);
  state.paramTimer = setTimeout(() => applyParams(), 320);
}
async function applyParams({ manual = false, skipUndo = false } = {}) {
  clearTimeout(state.paramTimer);
  state.paramDirty = false;
  $("btn-param-apply").classList.remove("active");
  setStatus("Parametric rebuild…");
  try {
    if (!skipUndo && state.lastAppliedParams && JSON.stringify(state.lastAppliedParams) !== JSON.stringify(state.params)) {
      pushUndo({ kind: "params", params: { ...state.lastAppliedParams } });
    }
    const res = await api("/api/parametric", { method: "POST", body: JSON.stringify(state.params) });
    if (!res.ok) throw new Error(res.error || "Parametric failed");
    state.params = { ...res.result.params };
    state.lastAppliedParams = { ...res.result.params };
    state.schedule = res.schedule;
    if (state.dayAtEnd) state.day = res.schedule.durationDays;
    else state.day = Math.min(state.day, res.schedule.durationDays);
    syncParamControls();
    await refreshState();
    setStatus(`Parametric: ${res.result.summary.elements} elemen · ${res.result.summary.solids} solids · ${res.result.report.ok ? "OK" : "cek"}`);
    if (manual) toast("Parametric design rebuilt ✓", "ok");
  } catch (e) { toast(e.message, "err"); setStatus("Parametric failed"); }
}
function applyPreset(patch) {
  state.params = { ...state.params, ...patch };
  syncParamControls();
  applyParams({ manual: true });
}

/* ---------- 5D rates ---------- */
function buildRateSliders() {
  const host = $("rate-sliders");
  if (!host || host.dataset.built) return;
  host.dataset.built = "1";
  host.innerHTML = RATE_DEFS.map((d) => `<div class="slider-row"><label>${esc(d.label)}</label><input type="range" data-rate="${d.key}" min="100000" max="${d.max}" step="50000"><span class="val" data-rate-val="${d.key}">—</span></div>`).join("");
  host.querySelectorAll("input[type=range]").forEach(setRangeFill);
}
function syncRateSliders() {
  for (const d of RATE_DEFS) {
    const inp = document.querySelector(`[data-rate="${d.key}"]`);
    if (!inp) continue;
    const v = state.rates?.[d.key] ?? 0;
    inp.value = v;
    setRangeFill(inp);
    const val = document.querySelector(`[data-rate-val="${d.key}"]`);
    if (val) val.textContent = `${(Number(v) / 1e6).toFixed(1)} jt`;
  }
}
async function applyRates({ skipUndo = false } = {}) {
  clearTimeout(state.rateTimer);
  try {
    if (!skipUndo && state.lastAppliedRates && JSON.stringify(state.lastAppliedRates) !== JSON.stringify(state.rates)) {
      pushUndo({ kind: "rates", rates: { ...state.lastAppliedRates } });
    }
    const res = await api("/api/rates", { method: "POST", body: JSON.stringify({ rates: state.rates }) });
    if (!res.ok) throw new Error(res.error || "Rates failed");
    state.rates = { ...res.result.rates };
    state.lastAppliedRates = { ...res.result.rates };
    state.schedule = res.schedule;
    updateCostUI();
    updateTimeUI();
    loadScheduleData();
    if (state.activeTab === "model5d") renderModel5D();
    setStatus(`5D cost: ${fmtIDR(res.result.totalCost)}`);
  } catch (e) { toast(e.message, "err"); }
}
function resetRates() {
  if (!state.defaultRates) return;
  pushUndo({ kind: "rates", rates: { ...state.rates } });
  state.rates = { ...state.defaultRates };
  syncRateSliders();
  applyRates({ skipUndo: true });
}

/* ---------- Layers ---------- */
function renderLayerList() {
  const host = $("layer-list");
  if (!host || !state.design) return;
  const layers = state.design.layers || {};
  const counts = {};
  for (const el of state.design.elements || []) counts[el.layer || "0"] = (counts[el.layer || "0"] || 0) + 1;
  host.innerHTML = Object.entries(layers).map(([name, l]) => {
    const checked = state.layersVisible[name] !== false;
    return `<label class="layer-item" title="${esc(name)}"><input type="checkbox" data-layer-toggle="${esc(name)}" ${checked ? "checked" : ""}><i class="layer-swatch" style="background:${esc(l.color || "#888")}"></i><span class="layer-name">${esc(name)}</span><span class="layer-count">${counts[name] || 0}</span></label>`;
  }).join("");
  const cut = $("cut-roof");
  if (cut) cut.checked = state.layersVisible["A-ROOF"] === false;
  updateLayerSummary();
}
function updateLayerSummary() {
  const layers = Object.keys(state.design?.layers || {});
  const visible = layers.filter((l) => state.layersVisible[l] !== false).length;
  const sum = $("sec-sum-layers");
  if (sum) sum.textContent = `${visible}/${layers.length} layers`;
}
function applyLayerVisibility() {
  applyPlanProgress();
  draw3D();
}
function setAllLayers(visible) {
  for (const layer of Object.keys(state.design?.layers || {})) state.layersVisible[layer] = visible;
  renderLayerList();
  applyLayerVisibility();
}
function toggleLayer(name) {
  state.layersVisible[name] = state.layersVisible[name] === false;
  renderLayerList();
  applyLayerVisibility();
}

/* ---------- Stress test ---------- */
function stressResultFor(id) {
  const r = state.stressResults?.[id];
  if (!r) return "";
  if (!r.ok) return `<div class="hint stress-fail">Stress test error: ${esc((r.errors || []).join("; "))}</div>`;
  const metrics = r.kind === "beam"
    ? `σ ${r.stressMPa} MPa · SF ${r.safetyFactor} · δ ${r.deflectionMm} mm (limit ${r.deflectionLimitMm} mm)`
    : `σ ${r.axialStressMPa} MPa · SF ${r.safetyFactor} · buckling ${r.bucklingFactor} (Pcr ${r.eulerLoadN} N)`;
  return `<div class="stress-result ${r.pass ? "pass" : "fail"}">${esc(metrics)} · ${r.pass ? "PASS" : "FAIL"}</div>`;
}
function stressPanelHTML(el, prefix) {
  if (!el || (el.type !== "beam" && el.type !== "column")) return "";
  const inputId = prefix === "insp" ? "stress-load" : "m5-stress-load";
  const btnId = prefix === "insp" ? "btn-stress-test" : "m5-btn-stress-test";
  const hostId = prefix === "insp" ? "insp-stress-result" : "m5-stress-result";
  return `<div class="insp-stress">
        <div class="field"><label>Beban stress test (N)</label><input id="${inputId}" type="number" value="10000" step="500" min="1"></div>
        <div class="insp-actions"><button class="btn ghost small btn-stress-test" id="${btnId}" data-stress-id="${esc(el.id)}">Stress test</button></div>
        <div id="${hostId}">${stressResultFor(el.id)}</div>
      </div>`;
}
async function runStressTest(id, loadInput, hostId) {
  if (!id) return;
  const loadN = Number(loadInput?.value) || 10000;
  const host = $(hostId);
  if (host) host.innerHTML = '<div class="hint">Menghitung stress test…</div>';
  try {
    const res = await api("/api/stress", { method: "POST", body: JSON.stringify({ id, loadN }) });
    state.stressResults = state.stressResults || {};
    state.stressResults[id] = res;
    if (host) host.innerHTML = stressResultFor(id);
    setStatus(res.ok ? `Stress test ${res.pass ? "PASS" : "FAIL"}: ${id}` : `Stress test error: ${id}`);
  } catch (e) {
    if (host) host.innerHTML = `<div class="hint stress-fail">${esc(e.message)}</div>`;
    toast(e.message, "err");
  }
}

/* ---------- Inspector ---------- */
function renderInspector() {
  const host = $("inspector-body");
  if (!host) return;
  const el = state.selectedId ? state.design?.elements.find((e) => e.id === state.selectedId) : null;
  const sum = $("sec-sum-inspect");
  if (!el) {
    host.innerHTML = '<div class="hint">Klik elemen di 3D atau plan untuk inspect &amp; edit material, fase, dan parameter.</div>';
    if (sum) sum.textContent = "—";
    return;
  }
  const sched = scheduleMap().get(el.id);
  const phaseName = sched ? (state.schedule?.phases?.find((p) => p.id === sched.phase)?.name || sched.phase) : "—";
  if (sum) sum.textContent = `${el.type} · ${el.name}`.slice(0, 30);
  const mats = Object.keys(state.design.materials || {});
  const phases = state.schedule?.phases || [];
  const p = el.params || {};
  const pkg = PACKAGES.find((x) => x.id === packageIdForElement(el)) || PACKAGES[0];
  const pkgTotals = packageTotals()[pkg.id] || { cost: 0, count: 0 };
  const spent = sched ? elementSpentToDate(sched, state.day) : 0;
  const remaining = sched ? Math.max(0, sched.cost - spent) : 0;
  const progress = sched ? Math.max(0, Math.min(1, (state.day - sched.startDay) / Math.max(1, sched.endDay - sched.startDay))) : 0;
  const phaseEnd = sched ? Math.max(...(state.schedule?.elements || []).filter((x) => x.phase === sched.phase).map((x) => x.endDay), sched.endDay) : 0;
  const floatDays = sched ? Math.max(0, phaseEnd - sched.endDay) : 0;
  const jointCount = (el.type === "beam" || el.type === "column")
    ? (state.steelConnData?.joints || []).filter((j) => j.beamId === el.id || j.columnId === el.id).length
    : null;
  const fields = [];
  const numField = (key, label, val, step = 10) => fields.push(`<div class="field"><label>${esc(label)}</label><input type="number" data-insp-param="${key}" value="${Number(val) || 0}" step="${step}"></div>`);
  const selField = (key, label, val, options) => fields.push(`<div class="field"><label>${esc(label)}</label><select data-insp-param="${key}">${options.map((o) => `<option value="${esc(o)}" ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`);
  switch (el.type) {
    case "wall": numField("height", "Tinggi (mm)", p.height, 50); numField("thickness", "Tebal (mm)", p.thickness, 10); break;
    case "roof": selField("type", "Tipe", p.type, ["gable", "hip", "flat"]); numField("pitch", "Pitch (°)", p.pitch, 1); numField("overhang", "Overhang (mm)", p.overhang, 50); break;
    case "column": numField("height", "Tinggi (mm)", p.height, 50); numField("w", "Lebar (mm)", p.w, 25); numField("d", "Dalam (mm)", p.d, 25); break;
    case "beam": numField("width", "Lebar (mm)", p.width, 10); numField("depth", "Tinggi (mm)", p.depth, 10); break;
    case "stair": numField("steps", "Anak tangga", p.steps, 1); numField("rise", "Rise (mm)", p.rise, 50); numField("run", "Run (mm)", p.run, 50); numField("width", "Lebar (mm)", p.width, 50); break;
    case "road": numField("width", "Lebar (mm)", p.width, 100); numField("thickness", "Tebal (mm)", p.thickness, 10); break;
    case "floor": numField("thickness", "Tebal (mm)", p.thickness, 10); break;
    case "asset": numField("scale", "Scale", p.scale ?? 1, 0.05); numField("rot", "Rotasi (°)", p.rot ?? 0, 5); break;
    case "door": case "window": numField("width", "Lebar (mm)", p.width, 50); numField("height", "Tinggi (mm)", p.height, 50); break;
  }
  host.innerHTML = `
    <div class="insp-card">
      <div class="insp-head"><span class="badge">${esc(el.type)}</span><span class="insp-name">${esc(el.name)}</span></div>
      <div class="insp-id">${esc(el.id)} · layer ${esc(el.layer || "0")}</div>
      <div class="insp-meta">
        <span class="meta-chip">${esc(phaseName)}</span>
        ${sched ? `<span class="meta-chip">Hari ${sched.startDay}–${sched.endDay}</span><span class="meta-chip">${fmtIDR(sched.cost)}</span>` : ""}
        <span class="meta-chip">${esc(pkg.name)}</span>
        <span class="meta-chip">${(el.solids || []).length} solids</span>
        ${jointCount !== null && state.steelConnData ? `<span class="meta-chip">Joints: ${jointCount}</span>` : ""}
      </div>
      ${sched ? `<div class="insp-5d">
        <div class="kv"><span>Package</span><b>${esc(pkg.name)}</b></div>
        <div class="kv"><span>Schedule item</span><b>Hari ${sched.startDay}–${sched.endDay} · ${sched.endDay - sched.startDay} hari</b></div>
        <div class="kv"><span>Float / critical</span><b>${floatDays} hari · ${floatDays === 0 ? "critical" : "float"}</b></div>
        <div class="kv"><span>Cost</span><b>${fmtIDR(sched.cost)}</b></div>
        <div class="kv"><span>Budget (package)</span><b>${fmtIDR(pkgTotals.cost)}</b></div>
        <div class="kv"><span>Spent to date</span><b>${fmtIDR(spent)} · ${Math.round(progress * 100)}%</b></div>
        ${elementEvmRow(sched)}
        ${elementRefsRows(el)}
        <div class="kv"><span>Remaining</span><b>${fmtIDR(remaining)}</b></div>
      </div>` : ""}
      <div class="insp-grid">
        <div class="field"><label>Material</label><select id="insp-material">${mats.map((m) => `<option value="${esc(m)}" ${m === el.material ? "selected" : ""}>${esc(m)}</option>`).join("")}</select></div>
        <div class="field"><label>Fase</label><select id="insp-phase">${phases.map((ph) => `<option value="${esc(ph.id)}" ${ph.id === (sched?.phase || el.phase) ? "selected" : ""}>${esc(ph.name)}</option>`).join("")}</select></div>
        ${fields.join("")}
      </div>
      <div class="insp-actions">
        <button class="btn primary small" id="btn-insp-apply">Apply</button>
        <button class="btn ghost small" id="btn-insp-isolate">${state.isolatedId === el.id ? "Show all" : "Isolate"}</button>
        <button class="btn ghost small" id="btn-insp-focus">Lihat 3D</button>
        <button class="btn ghost small" id="btn-insp-clear">Deselect</button>
      </div>
      ${stressPanelHTML(el, "insp")}
    </div>`;
}
async function applyInspector() {
  const el = state.selectedId ? state.design?.elements.find((e) => e.id === state.selectedId) : null;
  if (!el) return;
  const material = $("insp-material")?.value;
  const phase = $("insp-phase")?.value;
  const params = {};
  $$("#inspector-body [data-insp-param]").forEach((inp) => {
    const key = inp.dataset.inspParam;
    params[key] = inp.tagName === "SELECT" ? inp.value : Number(inp.value);
  });
  setStatus("Updating element…");
  try {
    pushUndo({ kind: "element", id: el.id, material: el.material, phase: el.phase || null, params: { ...el.params } });
    const res = await api("/api/element/update", { method: "POST", body: JSON.stringify({ id: el.id, material, phase, params }) });
    if (!res.ok) throw new Error(res.error || "Update failed");
    toast(`Element updated: ${el.name}`, "ok");
    await refreshState();
    setStatus(`Updated ${el.name}`);
  } catch (e) { toast(e.message, "err"); setStatus("Element update failed"); }
}
function selectElement(id) {
  state.selectedId = id || null;
  if (!id) state.isolatedId = null;
  renderInspector();
  applyPlanProgress();
  draw3D();
  if (state.activeTab === "model5d") renderRightPanel();
  else if (id) openDeckSection("inspect");
}
function openDeckSection(name) {
  const deck = $("deck");
  if (deck?.classList.contains("collapsed")) { deck.classList.remove("collapsed"); $("btn-deck").classList.add("active"); }
  const sec = document.querySelector(`.deck-sec[data-sec="${name}"]`);
  if (sec) {
    sec.classList.add("open");
    setTimeout(() => sec.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  }
}

/* ---------- 3D viewport ---------- */
const view3d = { canvas: null, ctx: null, solids: [], az: 0.8, el: 0.55, zoom: 1, auto: true, drag: null, paused: false, pickFaces: [] };

function setDesign3D(design, schedule) {
  const sched = new Map((schedule?.elements || []).map((e) => [e.id, e]));
  const phaseIndex = new Map((schedule?.phases || []).map((p, i) => [p.id, i]));
  const solids = [];
  for (const el of design.elements || []) {
    const mat = design.materials?.[el.material] || {};
    const s = sched.get(el.id);
    const phase = s?.phase || el.phase || "fitout";
    for (const solid of el.solids || []) {
      solids.push({
        vertices: solid.vertices,
        faces: solid.faces,
        color: mat.color || "#cccccc",
        opacity: mat.opacity ?? 1,
        id: el.id,
        type: el.type,
        name: el.name,
        material: el.material || "",
        layer: el.layer || "0",
        level: el.params?.level ?? 1,
        packageId: packageIdForElement(el),
        isService: el.type === "mep" || String(el.layer || "").startsWith("M-"),
        phase,
        phaseIndex: phaseIndex.get(phase) ?? 0,
        startDay: s?.startDay ?? 0,
        endDay: s?.endDay ?? 0,
        hasSchedule: Boolean(s),
      });
    }
  }
  view3d.solids = solids;
}

function shade(hex, f) {
  const h = String(hex || "#cccccc").replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${q(r)},${q(g)},${q(b)})`;
}

function lerp(a, b, t) { return a + (b - a) * t; }
function lerpRgb(a, b, t) { return [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))]; }
const SKY_KEYS = [
  { h: 0, top: [10, 16, 32], bot: [6, 9, 14], tint: [0.62, 0.72, 0.95] },
  { h: 5, top: [10, 16, 32], bot: [6, 9, 14], tint: [0.62, 0.72, 0.95] },
  { h: 7, top: [26, 48, 70], bot: [11, 15, 20], tint: [1, 1, 1] },
  { h: 12, top: [26, 48, 70], bot: [11, 15, 20], tint: [1, 1, 1] },
  { h: 16.5, top: [26, 48, 70], bot: [11, 15, 20], tint: [1, 1, 1] },
  { h: 18.5, top: [84, 46, 50], bot: [22, 13, 16], tint: [1.12, 0.9, 0.78] },
  { h: 20, top: [10, 16, 32], bot: [6, 9, 14], tint: [0.62, 0.72, 0.95] },
  { h: 24, top: [10, 16, 32], bot: [6, 9, 14], tint: [0.62, 0.72, 0.95] },
];
function skyAt(hour) {
  const h = ((Number(hour) % 24) + 24) % 24;
  let a = SKY_KEYS[0], b = SKY_KEYS[SKY_KEYS.length - 1];
  for (let i = 0; i < SKY_KEYS.length - 1; i++) {
    if (h >= SKY_KEYS[i].h && h <= SKY_KEYS[i + 1].h) { a = SKY_KEYS[i]; b = SKY_KEYS[i + 1]; break; }
  }
  const t = b.h === a.h ? 0 : (h - a.h) / (b.h - a.h);
  return { top: lerpRgb(a.top, b.top, t), bot: lerpRgb(a.bot, b.bot, t), tint: [lerp(a.tint[0], b.tint[0], t), lerp(a.tint[1], b.tint[1], t), lerp(a.tint[2], b.tint[2], t)] };
}
function shadeTint(hex, f, tint) {
  const h = String(hex || "#cccccc").replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  const q = (v, t) => Math.max(0, Math.min(255, Math.round(v * f * t)));
  return `rgb(${q(r, tint[0])},${q(g, tint[1])},${q(b, tint[2])})`;
}

function draw3D() {
  if (view3d.canvas && view3d.ctx) draw3DCanvas(view3d.canvas, view3d.ctx, "main");
  if (view3d.canvas5d && view3d.ctx5d) draw3DCanvas(view3d.canvas5d, view3d.ctx5d, "5d");
  syncCameraUI();
}

function draw3DCanvas(c, ctx, key) {
  if (!c || !ctx) return;
  const dpr = window.devicePixelRatio || 1;
  const W = c.clientWidth, H = c.clientHeight;
  if (!W || !H) return;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const sky = skyAt(state.hour);
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, `rgb(${sky.top.join(",")})`);
  grad.addColorStop(1, `rgb(${sky.bot.join(",")})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  const solids = view3d.solids;
  if (!solids.length) {
    ctx.fillStyle = "#5f7186";
    ctx.font = "13px ui-monospace, monospace";
    ctx.fillText("Belum ada geometri. Jalankan perintah di tab Agent atau klik HouseLayout.", 20, 34);
    return;
  }
  const az = view3d.az, el = view3d.el;
  const cosA = Math.cos(az), sinA = Math.sin(az), cosE = Math.cos(el), sinE = Math.sin(el);
  const proj = (p) => {
    const rx = p[0] * cosA - p[1] * sinA;
    const ry = p[0] * sinA + p[1] * cosA;
    return [rx, -(p[2] * cosE - ry * sinE)];
  };
  const d = state.day;
  const dur = state.schedule?.durationDays || 0;
  const phases = state.schedule?.phases || [];
  const phaseColors = Object.fromEntries(phases.map((p) => [p.id, p.color]));
  const hour = state.hour;
  const dayFactor = Math.max(0, Math.min(1, Math.sin(Math.max(0, Math.min(1, (hour - 6) / 12)) * Math.PI)));
  const sunAz = ((hour - 12) / 12) * Math.PI * 0.8;
  const sunDir = [Math.sin(sunAz) * 0.7, -0.45, Math.max(0.2, dayFactor)];
  const sunLen = Math.hypot(...sunDir) || 1;
  const ambient = 0.36 + 0.12 * dayFactor;
  const diffuse = 0.24 + 0.46 * dayFactor;
  const faces = [];
  const pickFaces = [];
  const ghostPick = [];
  let visibleSolids = 0;
  let builtSolids = 0;
  for (const s of solids) {
    if (state.isolatedId && s.id !== state.isolatedId) continue;
    if (state.layersVisible[s.layer] === false) continue;
    if (!isPackageVisible(s.packageId)) continue;
    if (state.levelFilter !== "all" && String(s.level) !== String(state.levelFilter)) continue;
    if (!state.showServices && s.isService) continue;
    let alpha = 1;
    let ghost = false;
    let live = false;
    if (s.hasSchedule) {
      if (d < s.startDay) {
        if (!state.ghostFuture) continue;
        alpha = 0.09;
        ghost = true;
      } else if (d < s.endDay) {
        alpha = 0.82;
        live = true;
      }
    }
    if (s.isService && state.xrayServices) alpha *= 0.35;
    visibleSolids++;
    if (!ghost) builtSolids++;
    const zOff = state.explode * s.phaseIndex * 1400;
    const baseColor = state.phaseColor ? (phaseColors[s.phase] || s.color) : s.color;
    const selected = s.id === state.selectedId;
    for (const f of s.faces) {
      if (f.length < 3) continue;
      const pts3 = f.map((i) => {
        const v = s.vertices[i];
        return [v[0], v[1], v[2] + zOff];
      });
      const projPts = pts3.map(proj);
      const depth = pts3.reduce((a, p) => a + p[0] * sinA + p[1] * cosA + p[2] * 0.5, 0) / pts3.length;
      const a = pts3[0], b = pts3[1], cc = pts3[2];
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      const v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const nl = Math.hypot(...n) || 1;
      const dot = (n[0] * sunDir[0] + n[1] * sunDir[1] + n[2] * sunDir[2]) / (nl * sunLen);
      const light = Math.max(0.3, Math.min(1.25, ambient + diffuse * Math.max(0, dot) + 0.12 * Math.abs(dot)));
      faces.push({ projPts, depth, color: shadeTint(baseColor, light, sky.tint), opacity: (s.opacity ?? 1) * alpha, ghost, selected, live, id: s.id });
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of faces) for (const p of f.projPts) {
    if (p[0] < minX) minX = p[0]; if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0]; if (p[1] > maxY) maxY = p[1];
  }
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 1; maxY = 1; }
  const sc = Math.min((W - 100) / Math.max(maxX - minX, 1), (H - 150) / Math.max(maxY - minY, 1)) * view3d.zoom;
  const ox = 50 + (W - 100 - (maxX - minX) * sc) / 2;
  const oy = 50 + (H - 150 - (maxY - minY) * sc) / 2;
  if (state.context) {
    const Wm = maxX - minX, Dm = maxY - minY;
    const boxes = [
      { x: minX - Wm * 0.45 - 4000, y: minY + Dm * 0.05, w: Wm * 0.35, d: Dm * 0.9, h: 8500 },
      { x: maxX + Wm * 0.1 + 4000, y: minY + Dm * 0.1, w: Wm * 0.4, d: Dm * 0.8, h: 11000 },
      { x: minX + Wm * 0.1, y: minY - Dm * 0.45 - 4000, w: Wm * 0.8, d: Dm * 0.35, h: 7000 },
      { x: minX + Wm * 0.05, y: maxY + Dm * 0.1 + 4000, w: Wm * 0.9, d: Dm * 0.4, h: 9500 },
    ];
    const boxFaces = [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];
    for (const b of boxes) {
      const v = [
        [b.x, b.y, 0], [b.x + b.w, b.y, 0], [b.x + b.w, b.y + b.d, 0], [b.x, b.y + b.d, 0],
        [b.x, b.y, b.h], [b.x + b.w, b.y, b.h], [b.x + b.w, b.y + b.d, b.h], [b.x, b.y + b.d, b.h],
      ];
      const pv = v.map(proj);
      const bf = boxFaces.map((f) => {
        const pts = f.map((i) => pv[i]);
        const depth = f.reduce((a, i) => a + v[i][0] * sinA + v[i][1] * cosA + v[i][2] * 0.5, 0) / 4;
        return { pts, depth };
      }).sort((a, c2) => a.depth - c2.depth);
      for (const f of bf) {
        ctx.beginPath();
        f.pts.forEach((p, i) => {
          const x = ox + (p[0] - minX) * sc;
          const y = oy + (p[1] - minY) * sc;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(120,135,150,0.16)";
        ctx.fill();
        ctx.strokeStyle = "rgba(139,155,176,0.32)";
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
    }
  }
  for (const f of faces) {
    ctx.beginPath();
    const screenPts = [];
    f.projPts.forEach((p, i) => {
      const x = ox + (p[0] - minX) * sc;
      const y = oy + (p[1] - minY) * sc;
      screenPts.push([x, y]);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = f.color;
    ctx.globalAlpha = f.opacity;
    ctx.fill();
    ctx.globalAlpha = 1;
    const liveStroke = state.highlightLive && f.live;
    ctx.strokeStyle = f.selected ? "rgba(76,194,255,.95)" : (liveStroke ? "rgba(240,192,64,.95)" : (f.ghost ? "rgba(76,194,255,.12)" : "rgba(11,15,20,.55)"));
    ctx.lineWidth = f.selected ? 1.6 : (liveStroke ? 1.2 : 0.6);
    ctx.stroke();
    if (f.ghost) ghostPick.push({ id: f.id, pts: screenPts, depth: f.depth });
    else pickFaces.push({ id: f.id, pts: screenPts, depth: f.depth });
  }
  const selectedFaces = [];
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i];
    if (!f.selected) continue;
    const cx = f.projPts.reduce((a, p) => a + p[0], 0) / f.projPts.length;
    const cy = f.projPts.reduce((a, p) => a + p[1], 0) / f.projPts.length;
    let occluded = false;
    for (let j = i + 1; j < faces.length; j++) {
      const g = faces[j];
      if (g.id === f.id || g.ghost || g.opacity < 0.5) continue;
      if (pointInPolygon(cx, cy, g.projPts)) { occluded = true; break; }
    }
    if (!occluded) selectedFaces.push(f);
  }
  for (const f of selectedFaces) {
    ctx.beginPath();
    f.projPts.forEach((p, i) => {
      const x = ox + (p[0] - minX) * sc;
      const y = oy + (p[1] - minY) * sc;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = "rgba(76,194,255,.16)";
    ctx.fill();
    ctx.strokeStyle = "rgba(76,194,255,.95)";
    ctx.lineWidth = 1.8;
    ctx.shadowColor = "rgba(76,194,255,.8)";
    ctx.shadowBlur = 8;
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  const allSelected = faces.filter((f) => f.selected);
  if (allSelected.length) {
    let sx = 0, sy = 0, n = 0;
    for (const f of allSelected) for (const p of f.projPts) { sx += p[0]; sy += p[1]; n++; }
    const mx = ox + (sx / n - minX) * sc;
    const my = oy + (sy / n - minY) * sc;
    ctx.beginPath();
    ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(76,194,255,.95)";
    ctx.shadowColor = "rgba(76,194,255,.9)";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#e6edf3";
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  const pick = [...ghostPick, ...pickFaces];
  if (key === "5d") view3d.pickFaces5d = pick; else view3d.pickFaces = pick;
  const activePhase = [...phases].reverse().find((p) => d >= p.start * dur) || phases[0];
  const sel = state.selectedId ? state.design?.elements.find((e) => e.id === state.selectedId) : null;
  const azDeg = Math.round(((az * 180 / Math.PI) % 360 + 360) % 360);
  const hud = key === "5d" ? $("view5d-hud") : $("view3d-hud");
  if (hud) hud.innerHTML = `${builtSolids}/${solids.length} solids built · ${faces.length} faces · az ${azDeg}° · el ${(el * 180 / Math.PI).toFixed(0)}° · zoom ${view3d.zoom.toFixed(2)}×`
    + (state.schedule ? `<br>Hari ${Math.round(d)}/${dur} · ${activePhase?.name || ""}` : "")
    + (sel ? `<br><span style="color:#4cc2ff">▸ ${esc(sel.name)}</span>` : "");
}

function pointInPolygon(x, y, pts) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
function pickElementAt(e, key = "main") {
  const c = key === "5d" ? view3d.canvas5d : view3d.canvas;
  if (!c) return;
  const rect = c.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  const faces = (key === "5d" ? view3d.pickFaces5d : view3d.pickFaces) || [];
  for (let i = faces.length - 1; i >= 0; i--) {
    if (pointInPolygon(x, y, faces[i].pts)) { selectElement(faces[i].id); return; }
  }
  selectElement(null);
}

const CAM_PRESETS = {
  iso: { az: 46, el: 32, zoom: 1 },
  top: { az: 0, el: 84, zoom: 1 },
  front: { az: 0, el: 8, zoom: 1 },
  eye: { az: 35, el: 12, zoom: 1.15 },
  street: { az: 20, el: 6, zoom: 1.1 },
  home: { az: 46, el: 32, zoom: 1 },
  dusk: { az: 35, el: 14, zoom: 1.05, hour: 18.2 },
  night: { az: 35, el: 14, zoom: 1.05, hour: 20.5 },
  reset: { az: 46, el: 32, zoom: 1, hour: 12 },
};
function setCamera(name) {
  const p = CAM_PRESETS[name] || CAM_PRESETS.reset;
  view3d.az = p.az * Math.PI / 180;
  view3d.el = p.el * Math.PI / 180;
  view3d.zoom = p.zoom;
  if (p.hour !== undefined) state.hour = p.hour;
  syncCameraUI();
  draw3D();
}
function syncCameraUI() {
  const azDeg = Math.round(((view3d.az * 180 / Math.PI) % 360 + 360) % 360);
  const elDeg = Math.round(view3d.el * 180 / Math.PI);
  const az = $("cam-az"), el = $("cam-el"), zm = $("cam-zoom");
  if (az) { az.value = azDeg; setRangeFill(az); $("cam-az-val").textContent = `${azDeg}°`; }
  if (el) { el.value = elDeg; setRangeFill(el); $("cam-el-val").textContent = `${elDeg}°`; }
  if (zm) { zm.value = view3d.zoom; setRangeFill(zm); $("cam-zoom-val").textContent = `${view3d.zoom.toFixed(2)}×`; }
  const hr = $("cam-hour");
  if (hr) {
    hr.value = state.hour;
    setRangeFill(hr);
    const hh = Math.floor(state.hour) % 24;
    const mm = Math.round((state.hour - Math.floor(state.hour)) * 60);
    $("cam-hour-val").textContent = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
  }
  const sum = $("sec-sum-camera");
  if (sum) sum.textContent = `az ${azDeg}° · el ${elDeg}°`;
}
function syncAutoRotate() {
  $("auto-rotate").checked = view3d.auto;
  $("auto-rotate-deck").checked = view3d.auto;
}

function init3D() {
  view3d.canvas = $("view3d");
  view3d.ctx = view3d.canvas?.getContext("2d") || null;
  view3d.canvas5d = $("view5d");
  view3d.ctx5d = view3d.canvas5d?.getContext("2d") || null;
  const attach = (canvas, key) => {
    if (!canvas) return;
    canvas.addEventListener("mousedown", (e) => {
      view3d.drag = { x: e.clientX, y: e.clientY, az: view3d.az, el: view3d.el, moved: false, key };
      view3d.paused = true;
    });
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      view3d.zoom = Math.max(0.4, Math.min(3, view3d.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
    }, { passive: false });
  };
  attach(view3d.canvas, "main");
  attach(view3d.canvas5d, "5d");
  window.addEventListener("mousemove", (e) => {
    if (!view3d.drag) return;
    const dx = e.clientX - view3d.drag.x, dy = e.clientY - view3d.drag.y;
    if (Math.hypot(dx, dy) > 3) view3d.drag.moved = true;
    if (view3d.drag.moved) {
      view3d.az = view3d.drag.az + dx * 0.01;
      view3d.el = Math.max(0.09, Math.min(1.48, view3d.drag.el + dy * 0.006));
    }
  });
  window.addEventListener("mouseup", (e) => {
    if (!view3d.drag) return;
    const d = view3d.drag;
    view3d.drag = null;
    if (!d.moved) { if (state.measureMode) handleMeasureClick(e, d.key); else pickElementAt(e, d.key); }
    setTimeout(() => { view3d.paused = false; }, 900);
  });
  $("auto-rotate").addEventListener("change", (e) => { view3d.auto = e.target.checked; $("auto-rotate-deck").checked = e.target.checked; });
  $("auto-rotate-deck").addEventListener("change", (e) => { view3d.auto = e.target.checked; $("auto-rotate").checked = e.target.checked; });
  $("btn-reset-view").addEventListener("click", () => setCamera("reset"));
  const loop = () => {
    if (view3d.auto && !view3d.drag && !view3d.paused) view3d.az += 0.0035;
    draw3D();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

/* ---------- Command palette ---------- */
function getCommands() {
  const cmds = [
    { group: "Navigasi", title: "Canvas — Plan / Axon", hint: "1", run: () => switchTab("canvas") },
    { group: "Navigasi", title: "3D Viewport", hint: "2", run: () => switchTab("view3d") },
    { group: "Navigasi", title: "4D/5D — Gantt, Cash flow, Takeoff, BOM", hint: "3", run: () => switchTab("schedule") },
    { group: "Navigasi", title: "5D Model — packages, drawings, programme, cash flow, cost plan, basis", hint: "4", run: () => switchTab("model5d") },
    { group: "Navigasi", title: "Agent", hint: "5", run: () => switchTab("agent") },
    { group: "Navigasi", title: "SELM-Nano", hint: "6", run: () => switchTab("nano") },
    { group: "Navigasi", title: "Files & Exports", hint: "7", run: () => switchTab("files") },
    { group: "5D Model", title: "Undo last edit", hint: "Ctrl+Z", run: undoLast },
    { group: "5D Model", title: "Save project copy (JSON)", run: saveCopy },
    { group: "5D Model", title: "Reset project to default", run: resetAll },
    { group: "5D Model", title: "Toggle context buildings", run: () => { state.context = !state.context; $("m5-context")?.classList.toggle("active", state.context); draw3D(); } },
    { group: "5D Model", title: "Toggle live work highlight", run: () => { state.highlightLive = !state.highlightLive; $("m5-live")?.classList.toggle("active", state.highlightLive); draw3D(); } },
    { group: "4D · Time", title: "Play / Pause build", hint: "Space", run: togglePlay },
    { group: "4D · Time", title: "Jump ke hari 0", run: () => applyDay(0) },
    { group: "4D · Time", title: "Jump ke handover (selesai)", run: () => applyDay(state.schedule?.durationDays || 0) },
    { group: "4D · Time", title: "Toggle ghost future", run: () => { state.ghostFuture = !state.ghostFuture; $("ghost-future").checked = state.ghostFuture; updateTimeUI(); draw3D(); } },
    { group: "4D · Time", title: "Toggle phase color", run: () => { state.phaseColor = !state.phaseColor; $("phase-color").checked = state.phaseColor; updateTimeUI(); draw3D(); } },
    { group: "4D · Time", title: "Toggle cut roof", run: () => { state.layersVisible["A-ROOF"] = state.layersVisible["A-ROOF"] === false; renderLayerList(); applyLayerVisibility(); } },
    { group: "5D · Cost", title: "Rebuild schedule 4D/5D", run: () => runTool("selm.schedule.build", {}) },
    { group: "5D · Cost", title: "Reset material rates", run: resetRates },
    { group: "Parametric", title: "Preset: Compact 2BR 8×6", run: () => applyPreset({ w: 8000, d: 6000, bedrooms: 2, bathrooms: 1, roofType: "gable", roofPitch: 28, roadWidth: 5000, stairSteps: 12 }) },
    { group: "Parametric", title: "Preset: Family 3BR 12×9", run: () => applyPreset({ w: 12000, d: 9000, bedrooms: 3, bathrooms: 2, roofType: "hip", roofPitch: 35, roadWidth: 7000, stairSteps: 16 }) },
    { group: "Parametric", title: "Preset: Large 4BR 16×12", run: () => applyPreset({ w: 16000, d: 12000, bedrooms: 4, bathrooms: 3, roofType: "hip", roofPitch: 32, roadWidth: 8000, stairSteps: 18, columnSize: 400 }) },
    { group: "Parametric", title: "Preset: Modern flat 14×10", run: () => applyPreset({ w: 14000, d: 10000, bedrooms: 3, bathrooms: 2, roofType: "flat", roofPitch: 0, roofOverhang: 500, roadWidth: 7000 }) },
    { group: "Tools", title: "Verify design", run: () => runTool("selm.design.verify", {}) },
    { group: "Tools", title: "Run critic loop (verify → repair → verify)", run: () => runTool("selm.design.critic", {}) },
    { group: "Tools", title: "Render plan (AIR)", run: () => runTool("selm.render.svg", { view: "plan" }) },
    { group: "Tools", title: "Render axon", run: () => runTool("selm.render.svg", { view: "axon" }) },
    { group: "Tools", title: "Generate concepts (AIC)", run: () => runTool("selm.concept.generate", { count: 3 }) },
    { group: "Tools", title: "Generate animation (AIA)", run: () => runTool("selm.animate.generate", { duration: 8, fps: 24 }) },
    { group: "Tools", title: "Export DXF", run: () => runTool("selm.export.dxf", {}) },
    { group: "Tools", title: "Sync SketchUp", run: () => runTool("selm.sketchup.sync", { clear: true }) },
    { group: "Tools", title: "CleanUp model", run: () => runTool("selm.cleanup.run", {}) },
    { group: "Tools", title: "Sunlight analysis", run: () => runTool("selm.sunlight.analyze", {}) },
    { group: "Tools", title: "Generate construction sheets (6 SVG/HTML)", run: () => { runTool("selm.sheets.generate", {}); window.open("/api/export/sheets.html", "_blank"); } },
    { group: "Tools", title: "Open takeoff JSON", run: () => window.open("/api/export/takeoff.json", "_blank") },
    { group: "Tools", title: "Download BOM CSV", run: () => window.open("/api/export/bom.csv", "_blank") },
    { group: "Camera", title: "View: Iso", run: () => setCamera("iso") },
    { group: "Camera", title: "View: Top", run: () => setCamera("top") },
    { group: "Camera", title: "View: Front", run: () => setCamera("front") },
    { group: "Camera", title: "View: Eye-level", run: () => setCamera("eye") },
    { group: "Camera", title: "View: Dusk (18:12)", run: () => setCamera("dusk") },
    { group: "Camera", title: "Toggle auto-rotate", run: () => { view3d.auto = !view3d.auto; syncAutoRotate(); } },
    { group: "Layers", title: "Show all layers", run: () => setAllLayers(true) },
    { group: "Layers", title: "Hide all layers", run: () => setAllLayers(false) },
    { group: "Layers", title: "Preset: Structure", run: () => applyLayerPreset("structure") },
    { group: "Layers", title: "Preset: Envelope", run: () => applyLayerPreset("envelope") },
    { group: "Layers", title: "Preset: Fit-out", run: () => applyLayerPreset("fitout") },
    { group: "Layers", title: "Deselect element", run: () => selectElement(null) },
    { group: "Layers", title: "Isolate selected element", run: () => { if (state.selectedId) { state.isolatedId = state.selectedId; renderInspector(); applyPlanProgress(); draw3D(); } } },
    { group: "Layers", title: "Clear isolation", run: () => { state.isolatedId = null; renderInspector(); applyPlanProgress(); draw3D(); } },
  ];
  for (const layer of Object.keys(state.design?.layers || {})) {
    cmds.push({ group: "Layers", title: `Toggle layer ${layer}`, run: () => toggleLayer(layer) });
  }
  return cmds;
}
function openPalette() {
  state.palette.open = true;
  $("palette").classList.remove("hidden");
  const input = $("palette-input");
  input.value = "";
  renderPalette("");
  setTimeout(() => input.focus(), 0);
}
function closePalette() {
  state.palette.open = false;
  $("palette").classList.add("hidden");
}
function renderPalette(query) {
  const q = String(query || "").trim().toLowerCase();
  const items = getCommands().filter((c) => !q || `${c.group} ${c.title}`.toLowerCase().includes(q));
  state.palette.items = items;
  state.palette.index = 0;
  const list = $("palette-list");
  if (!items.length) { list.innerHTML = '<div class="palette-empty">Tidak ada perintah yang cocok.</div>'; return; }
  let html = "";
  let lastGroup = "";
  items.forEach((c, i) => {
    if (c.group !== lastGroup) { html += `<div class="palette-group">${esc(c.group)}</div>`; lastGroup = c.group; }
    html += `<div class="palette-item ${i === 0 ? "active" : ""}" data-palette-index="${i}"><span>${esc(c.title)}</span>${c.hint ? `<span class="pi-hint">${esc(c.hint)}</span>` : ""}</div>`;
  });
  list.innerHTML = html;
  list.querySelectorAll(".palette-item").forEach((el) => el.addEventListener("click", () => {
    state.palette.index = Number(el.dataset.paletteIndex);
    runPaletteActive();
  }));
}
function movePalette(delta) {
  const items = state.palette.items;
  if (!items.length) return;
  state.palette.index = (state.palette.index + delta + items.length) % items.length;
  $$("#palette-list .palette-item").forEach((el, i) => el.classList.toggle("active", i === state.palette.index));
  document.querySelector("#palette-list .palette-item.active")?.scrollIntoView({ block: "nearest" });
}
function runPaletteActive() {
  const c = state.palette.items[state.palette.index];
  if (!c) return;
  closePalette();
  try { c.run(); } catch (e) { toast(String(e.message || e), "err"); }
}
/* ---------- Onboarding / first-run (QUALITY #10) ---------- */
function prefersReducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}
function onboardingDefaults() {
  return state.onboardingData?.defaults || ONBOARDING_DEFAULTS;
}
function onboardingSteps() {
  const steps = state.onboardingData?.steps;
  return Array.isArray(steps) && steps.length ? steps : ONBOARDING_STEPS;
}
function onboardingHonestyNotes() {
  const notes = state.onboardingData?.honestyNotes;
  return Array.isArray(notes) && notes.length ? notes : ONBOARDING_HONESTY_NOTES;
}
function onboardingReadState() {
  const key = onboardingDefaults().storageKey || "selm.onboarding.v1";
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) return normalizeOnboardingState(JSON.parse(raw));
  } catch { /* localStorage diblokir — pakai fallback memori */ }
  return normalizeOnboardingState(state.onboardingMemory);
}
function onboardingWriteState(next) {
  const s = normalizeOnboardingState(next);
  state.onboardingMemory = s;
  const key = onboardingDefaults().storageKey || "selm.onboarding.v1";
  try { window.localStorage.setItem(key, JSON.stringify(s)); } catch { /* fallback memori */ }
  return s;
}
async function loadOnboardingData() {
  try {
    const data = await api("/api/onboarding");
    if (data?.ok && Array.isArray(data.steps) && data.steps.length && Array.isArray(data.honestyNotes)) {
      state.onboardingData = {
        defaults: data.defaults || ONBOARDING_DEFAULTS,
        steps: data.steps,
        honestyNotes: data.honestyNotes,
      };
      return state.onboardingData;
    }
  } catch { /* endpoint gagal — pakai data core */ }
  state.onboardingData = {
    defaults: ONBOARDING_DEFAULTS,
    steps: ONBOARDING_STEPS,
    honestyNotes: ONBOARDING_HONESTY_NOTES,
  };
  return state.onboardingData;
}
function onboardingCurrent() {
  const raw = state.onboardingState || onboardingReadState();
  const cur = onboardingCurrentStep(raw);
  const steps = onboardingSteps();
  const step = steps[cur.index] || ONBOARDING_STEPS[cur.index] || cur.step;
  return { ...cur, step, steps };
}
function renderOnboardingEmpty() {
  const host = $("plan-view");
  const empty = $("onboarding-empty");
  if (!host || !empty) return;
  const show = !state.design || (state.design.elements?.length || 0) === 0;
  empty.classList.toggle("hidden", !show);
  host.classList.toggle("has-empty-state", show);
  if (!host.contains(empty)) host.appendChild(empty);
}
function renderOnboarding() {
  const root = $("onboarding");
  if (!root) return;
  state.onboardingState = normalizeOnboardingState(state.onboardingState || onboardingReadState());
  if (!state.onboardingOpen) {
    root.classList.add("hidden");
    $("btn-onboarding")?.classList.remove("active");
    $("btn-onboarding")?.setAttribute("aria-expanded", "false");
    renderOnboardingEmpty();
    return;
  }
  const cur = onboardingCurrent();
  const step = cur.step;
  root.classList.remove("hidden");
  $("btn-onboarding")?.classList.add("active");
  $("btn-onboarding")?.setAttribute("aria-expanded", "true");
  $("onboarding-progress").textContent = `Langkah ${cur.index + 1}/${cur.total}`;
  $("onboarding-title").textContent = step.title;
  $("onboarding-body").textContent = step.body;
  $("onboarding-hint").textContent = step.hint;
  const hasDesign = (state.design?.elements?.length || 0) > 0;
  const actionBtn = $("btn-onboarding-action");
  actionBtn.textContent = step.id === "demo-house" && hasDesign ? "Lanjut — desain sudah ada" : step.actionLabel;
  actionBtn.dataset.action = step.action;
  $("btn-onboarding-prev").disabled = !cur.canPrev;
  $("btn-onboarding-next").classList.toggle("hidden", cur.isLast);
  $("btn-onboarding-done").classList.toggle("hidden", !cur.isLast);
  const list = $("onboarding-honesty");
  list.innerHTML = onboardingHonestyNotes().map((n) => `<li>${esc(n)}</li>`).join("");
  renderOnboardingEmpty();
}
async function startOnboarding() {
  if (!state.onboardingData) await loadOnboardingData();
  const saved = state.onboardingState || onboardingReadState();
  state.onboardingState = onboardingWriteState(onboardingStart(saved));
  state.onboardingOpen = true;
  renderOnboarding();
  $("btn-onboarding-action")?.focus({ preventScroll: true });
}
function nextOnboarding() {
  const cur = state.onboardingState || onboardingReadState();
  const next = onboardingNext(cur);
  state.onboardingState = onboardingWriteState(next);
  if (next.status === "done") {
    state.onboardingOpen = false;
    renderOnboarding();
    toast("Tur selesai ✓", "ok");
    return;
  }
  renderOnboarding();
}
function prevOnboarding() {
  const cur = state.onboardingState || onboardingReadState();
  state.onboardingState = onboardingWriteState(onboardingPrev(cur));
  renderOnboarding();
}
function dismissOnboarding() {
  const cur = state.onboardingState || onboardingReadState();
  state.onboardingState = onboardingWriteState(onboardingDismiss(cur));
  state.onboardingOpen = false;
  renderOnboarding();
  toast("Tur dilewati — buka lagi lewat tombol Mulai", "");
}
function completeOnboarding() {
  const cur = state.onboardingState || onboardingReadState();
  state.onboardingState = onboardingWriteState(onboardingComplete(cur));
  state.onboardingOpen = false;
  renderOnboarding();
  toast("Tur selesai ✓", "ok");
}
async function resetOnboarding() {
  if (!state.onboardingData) await loadOnboardingData();
  state.onboardingState = onboardingWriteState(onboardingReset());
  state.onboardingOpen = true;
  renderOnboarding();
  $("btn-onboarding-action")?.focus({ preventScroll: true });
}
function openOnboardingSheets() {
  const steps = onboardingSteps();
  const sheetStep = steps.find((s) => s.action === "open-sheets") || ONBOARDING_STEPS[2];
  const url = sheetStep?.target || "/api/export/sheets.html";
  window.open(url, "_blank", "noopener");
  return url;
}
function scrollOnboardingTarget(target) {
  const el = target === "schedule" ? ($("sched-cards") || $("tab-schedule")) : (target === "canvas" ? ($("plan-view") || $("tab-canvas")) : $(target));
  if (!el) return;
  const behavior = prefersReducedMotion() ? "auto" : "smooth";
  try { el.scrollIntoView({ behavior, block: "nearest" }); } catch { el.scrollIntoView(); }
}
async function runOnboardingAction() {
  if (!state.onboardingData) await loadOnboardingData();
  const step = onboardingCurrent().step;
  const demo = onboardingDefaults().demo || ONBOARDING_DEFAULTS.demo;
  if (step.action === "run-tool") {
    if ((state.design?.elements?.length || 0) === 0) {
      const res = await runTool(step.target || demo.tool, step.id === "demo-house" ? (demo.args || {}) : {});
      if (res == null || res?.ok === false) return;
    } else {
      toast("Desain sudah ada — lanjut ke langkah berikutnya", "");
    }
    nextOnboarding();
    return;
  }
  if (step.action === "tab") {
    if (step.target && $(`tab-${step.target}`)) switchTab(step.target);
    scrollOnboardingTarget(step.target);
    nextOnboarding();
    return;
  }
  if (step.action === "open-sheets") {
    openOnboardingSheets();
    nextOnboarding();
    return;
  }
  nextOnboarding();
}
async function runEmptyOnboardingDemo() {
  if (!state.onboardingData) await loadOnboardingData();
  const demo = onboardingDefaults().demo || ONBOARDING_DEFAULTS.demo;
  const res = await runTool(demo.tool, demo.args);
  if (res == null || res?.ok === false) return;
  if (state.onboardingOpen && onboardingCurrent().step.id === "demo-house") nextOnboarding();
  else renderOnboarding();
  toast("Demo house dimuat — 27 elemen siap", "ok");
}
function initOnboarding() {
  $("btn-onboarding")?.addEventListener("click", startOnboarding);
  $("onboarding-close")?.addEventListener("click", dismissOnboarding);
  $("btn-onboarding-dismiss")?.addEventListener("click", dismissOnboarding);
  $("btn-onboarding-prev")?.addEventListener("click", prevOnboarding);
  $("btn-onboarding-next")?.addEventListener("click", nextOnboarding);
  $("btn-onboarding-done")?.addEventListener("click", completeOnboarding);
  $("btn-onboarding-restart")?.addEventListener("click", resetOnboarding);
  $("btn-onboarding-action")?.addEventListener("click", runOnboardingAction);
  $("btn-onboarding-empty-start")?.addEventListener("click", startOnboarding);
  $("btn-onboarding-empty-demo")?.addEventListener("click", runEmptyOnboardingDemo);
  renderOnboarding();
}

function initPalette() {
  const input = $("palette-input");
  input.addEventListener("input", () => renderPalette(input.value));
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); movePalette(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); movePalette(-1); }
    else if (e.key === "Enter") { e.preventDefault(); runPaletteActive(); }
    else if (e.key === "Escape") { e.preventDefault(); closePalette(); }
  });
  $("palette").addEventListener("mousedown", (e) => { if (e.target === $("palette")) closePalette(); });
  $("btn-palette").addEventListener("click", openPalette);
}
function initKeyboard() {
  window.addEventListener("keydown", (e) => {
    const tag = (e.target?.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || tag === "select" || e.target?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (state.palette.open) closePalette(); else openPalette();
      return;
    }
    if (e.key === "Escape") {
      if (state.palette.open) closePalette();
      else if (state.onboardingOpen) dismissOnboarding();
      else if (state.selectedId) selectElement(null);
      return;
    }
    if (typing) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undoLast(); return; }
    if (e.code === "Space" && tag !== "button") { e.preventDefault(); togglePlay(); return; }
    if (["1", "2", "3", "4", "5", "6", "7"].includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      switchTab(["canvas", "view3d", "schedule", "model5d", "agent", "nano", "files"][Number(e.key) - 1]);
    }
  });
}

/* ---------- Init controls ---------- */
function initDeck() {
  $$(".sec-head").forEach((btn) => btn.addEventListener("click", () => btn.parentElement.classList.toggle("open")));
  $("btn-deck").classList.add("active");
  $("btn-deck").addEventListener("click", () => {
    const deck = $("deck");
    deck.classList.toggle("collapsed");
    $("btn-deck").classList.toggle("active", !deck.classList.contains("collapsed"));
  });
  $("btn-deck-close").addEventListener("click", () => {
    $("deck").classList.add("collapsed");
    $("btn-deck").classList.remove("active");
  });
  $("btn-sidebar").addEventListener("click", () => $("layout").classList.toggle("side-hidden"));
  const resizer = $("deck-resizer");
  let resizing = false;
  resizer.addEventListener("pointerdown", (e) => { resizing = true; resizer.setPointerCapture?.(e.pointerId); e.preventDefault(); });
  window.addEventListener("pointermove", (e) => {
    if (!resizing) return;
    const w = Math.max(280, Math.min(560, window.innerWidth - e.clientX));
    document.documentElement.style.setProperty("--deck-w", `${w}px`);
  });
  window.addEventListener("pointerup", () => { resizing = false; });
}

function initScrubbers() {
  $$("[data-day-slider]").forEach((inp) => {
    inp.addEventListener("input", (e) => { state.playing = false; applyDay(Number(e.target.value)); });
  });
  $$("[data-play]").forEach((b) => b.addEventListener("click", togglePlay));
  document.addEventListener("click", (e) => {
    const seg = e.target.closest?.("[data-phase-jump]");
    if (!seg) return;
    const ph = (state.schedule?.phases || []).find((p) => p.id === seg.dataset.phaseJump);
    if (!ph) return;
    state.playing = false;
    applyDay(Math.round(ph.end * (state.schedule?.durationDays || 0)));
  });
  $("play-speed").addEventListener("change", (e) => { state.playSpeed = Number(e.target.value) || 1; });
  $("ghost-future").addEventListener("change", (e) => { state.ghostFuture = e.target.checked; updateTimeUI(); draw3D(); });
  $("phase-color").addEventListener("change", (e) => { state.phaseColor = e.target.checked; updateTimeUI(); draw3D(); });
  $("cut-roof").addEventListener("change", (e) => {
    state.layersVisible["A-ROOF"] = !e.target.checked;
    renderLayerList();
    applyLayerVisibility();
  });
  $("loop-play").addEventListener("change", (e) => { state.loop = e.target.checked; });
  $("explode").addEventListener("input", (e) => {
    state.explode = Number(e.target.value);
    $("explode-val").textContent = `${Math.round(state.explode * 100)}%`;
    setRangeFill(e.target);
    draw3D();
  });
}

function initCamera() {
  $("cam-az").addEventListener("input", (e) => {
    view3d.az = Number(e.target.value) * Math.PI / 180;
    view3d.auto = false;
    syncAutoRotate();
    syncCameraUI();
  });
  $("cam-el").addEventListener("input", (e) => {
    view3d.el = Number(e.target.value) * Math.PI / 180;
    syncCameraUI();
  });
  $("cam-zoom").addEventListener("input", (e) => {
    view3d.zoom = Number(e.target.value);
    syncCameraUI();
  });
  $("cam-hour").addEventListener("input", (e) => {
    state.hour = Number(e.target.value);
    syncCameraUI();
    draw3D();
  });
  $$("[data-cam]").forEach((b) => b.addEventListener("click", () => setCamera(b.dataset.cam)));
}

function initParamControls() {
  buildParamControls();
  $("param-controls").addEventListener("input", (e) => {
    const inp = e.target.closest?.("[data-param]");
    if (!inp) return;
    const key = inp.dataset.param;
    const def = PARAM_DEFS.find((d) => d.key === key);
    const v = Number(inp.value);
    state.params[key] = v;
    setRangeFill(inp);
    const val = document.querySelector(`[data-param-val="${key}"]`);
    if (val && def) val.textContent = def.fmt(v);
    updateParamSummary();
    scheduleParamApply();
  });
  $("param-roof-type").addEventListener("click", (e) => {
    const b = e.target.closest?.("button[data-roof]");
    if (!b) return;
    state.params.roofType = b.dataset.roof;
    $$("#param-roof-type button").forEach((x) => x.classList.toggle("active", x === b));
    updateParamSummary();
    scheduleParamApply();
  });
  $("param-toggles").addEventListener("change", (e) => {
    const cb = e.target.closest?.("input[data-param-toggle]");
    if (!cb) return;
    state.params[cb.dataset.paramToggle] = cb.checked;
    scheduleParamApply();
  });
  $("param-auto").addEventListener("change", (e) => {
    state.paramAuto = e.target.checked;
    if (state.paramAuto && state.paramDirty) scheduleParamApply();
  });
  $("btn-param-apply").addEventListener("click", () => applyParams({ manual: true }));
  $("btn-param-reset").addEventListener("click", () => {
    if (!state.defaultParams) return;
    state.params = { ...state.defaultParams };
    syncParamControls();
    applyParams({ manual: true });
  });
}

function initRateControls() {
  buildRateSliders();
  $("rate-sliders").addEventListener("input", (e) => {
    const inp = e.target.closest?.("[data-rate]");
    if (!inp) return;
    const key = inp.dataset.rate;
    const v = Number(inp.value);
    state.rates[key] = v;
    setRangeFill(inp);
    const val = document.querySelector(`[data-rate-val="${key}"]`);
    if (val) val.textContent = `${(v / 1e6).toFixed(1)} jt`;
    clearTimeout(state.rateTimer);
    state.rateTimer = setTimeout(applyRates, 260);
  });
  $("btn-rates-reset").addEventListener("click", resetRates);
}

function initInspector() {
  $("inspector-body").addEventListener("click", (e) => {
    if (e.target.closest?.("#btn-insp-apply")) applyInspector();
    else if (e.target.closest?.("#btn-insp-isolate")) {
      state.isolatedId = state.isolatedId === state.selectedId ? null : state.selectedId;
      renderInspector();
      applyPlanProgress();
      draw3D();
      setStatus(state.isolatedId ? "Element isolated" : "Isolation cleared");
    }
    else if (e.target.closest?.("#btn-insp-focus")) { switchTab("view3d"); setCamera("iso"); }
    else if (e.target.closest?.("#btn-insp-clear")) selectElement(null);
  });
  document.addEventListener("change", (e) => {
    const cb = e.target.closest?.(".bid-opt-toggle");
    if (cb) toggleBidOption(cb);
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest?.("#btn-flood-analyze")) { runFloodAnalysis(); return; }
    if (e.target.closest?.("#btn-import-schedule")) { runScheduleImport(); return; }
    if (e.target.closest?.("#btn-bid-build")) { buildBidDeck(); return; }
    if (e.target.closest?.("#btn-briefing-build")) { buildBriefing(); return; }
    if (e.target.closest?.("#btn-landing-build")) { buildLandingPage(); return; }
    if (e.target.closest?.("#btn-critic-run")) { runCriticReport(); return; }
    if (e.target.closest?.("#btn-walk-build")) { loadWalkCard(true); return; }
    if (e.target.closest?.("#btn-viz-build")) { loadVizCard(true); return; }
    if (e.target.closest?.("#btn-bricks-build")) { loadBricksCard(true); return; }
    if (e.target.closest?.("#btn-textures-build")) { loadTexturesCard(true); return; }
    if (e.target.closest?.("#btn-blender-script")) { loadBlenderCard(true); return; }
    if (e.target.closest?.("#btn-nodegraph-eval")) { loadNodegraphCard(true); return; }
    if (e.target.closest?.("#btn-bim-build")) { loadBimCard(true); return; }
    if (e.target.closest?.("#btn-dwg-build")) { loadDwgCard(true); return; }
    if (e.target.closest?.("#btn-skp-build")) { loadSkpCard(true); return; }
    if (e.target.closest?.("#btn-step-build")) { loadStep3mfCard(true); return; }
    if (e.target.closest?.("#btn-tf3-build")) { loadStep3mfCard(true); return; }
    if (e.target.closest?.("#btn-step-import")) { importStepFile(); return; }
    if (e.target.closest?.("#btn-step-import-clear")) { clearStepImports(); return; }
    if (e.target.closest?.("#btn-nurbs-eval")) { evalNurbsModel(); return; }
    if (e.target.closest?.("#btn-nurbs-clear")) { clearNurbs(); return; }
    if (e.target.closest?.("#btn-planrec-run")) { runPlanRecognition(); return; }
    if (e.target.closest?.("#btn-planrec-clear")) { clearPlanRecognition(); return; }
    if (e.target.closest?.("#btn-kernel-validate")) { kernelValidate(); return; }
    if (e.target.closest?.("#btn-kernel-repair")) { kernelRepair(); return; }
    if (e.target.closest?.("#btn-kernel-boolean")) { kernelBoolean(); return; }
    if (e.target.closest?.("#btn-kernel-offset")) { kernelOffset(); return; }
    if (e.target.closest?.("#btn-kernel-param-example")) { kernelParamExample(); return; }
    if (e.target.closest?.("#btn-kernel-param-solve")) { kernelParamSolve(); return; }
    if (e.target.closest?.("#btn-kernel-param-bake")) { kernelParamBake(); return; }
    if (e.target.closest?.("#btn-kernel-clear")) { kernelClear(); return; }
    if (e.target.closest?.("#btn-pdf-build")) { loadPdfJsCard(true); return; }
    if (e.target.closest?.("[data-steelconn-add]")) { addSteelConnections(); return; }
    if (e.target.closest?.("#btn-clash-run")) { loadClashCard(true); return; }
    if (e.target.closest?.("#btn-bcf-build")) { loadBcfCard(true); return; }
    if (e.target.closest?.("#btn-bcf-import")) { importBcfFile(); return; }
    if (e.target.closest?.("#btn-bcf-import-clear")) { clearBcfImports(); return; }
    if (e.target.closest?.("#btn-reviewaudit-refresh")) { loadReviewAuditCard(true); return; }
    if (e.target.closest?.("#btn-vp-save")) { saveViewpoint(); return; }
    if (e.target.closest?.("#btn-measure-distance")) { setMeasureMode("distance"); return; }
    if (e.target.closest?.("#btn-measure-angle")) { setMeasureMode("angle"); return; }
    if (e.target.closest?.("#btn-measure-clear")) { clearMeasures(); return; }
    if (e.target.closest?.("[data-vp-apply]")) { applyViewpoint(e.target.closest("[data-vp-apply]").dataset.vpApply); return; }
    if (e.target.closest?.("[data-vp-delete]")) { deleteViewpoint(e.target.closest("[data-vp-delete]").dataset.vpDelete); return; }
    if (e.target.closest?.("#btn-schedulelink-add")) { addScheduleLink(); return; }
    if (e.target.closest?.("#btn-schedulelink-clear")) { clearScheduleLinks(); return; }
    if (e.target.closest?.("[data-schedulelink-delete]")) { deleteScheduleLink(e.target.closest("[data-schedulelink-delete]").dataset.schedulelinkDelete); return; }
    if (e.target.closest?.("#btn-ids-check")) { loadIdsCard(true); return; }
    if (e.target.closest?.("#btn-rule-check")) { loadRuleCheckCard(true); return; }
    if (e.target.closest?.("#btn-diff-baseline")) { setDiffBaseline(); return; }
    if (e.target.closest?.("#btn-diff-run")) { loadDiffCard(true); return; }
    if (e.target.closest?.("#btn-climate-run")) { loadClimateCard(true); return; }
    if (e.target.closest?.("#btn-roofframe-run")) { loadRoofFrameCard(true); return; }
    if (e.target.closest?.("#btn-roofframe-add")) { addRoofFraming(); return; }
    const btn = e.target.closest?.(".btn-stress-test");
    if (!btn) return;
    const inM5 = Boolean(btn.closest("#m5-selected"));
    const id = btn.dataset.stressId || state.selectedId;
    runStressTest(id, $(inM5 ? "m5-stress-load" : "stress-load"), inM5 ? "m5-stress-result" : "insp-stress-result");
  });
}

function initLayers() {
  $("layer-list").addEventListener("change", (e) => {
    const cb = e.target.closest?.("[data-layer-toggle]");
    if (!cb) return;
    state.layersVisible[cb.dataset.layerToggle] = cb.checked;
    updateLayerSummary();
    applyLayerVisibility();
  });
  $("btn-layers-all").addEventListener("click", () => setAllLayers(true));
  $("btn-layers-none").addEventListener("click", () => setAllLayers(false));
  $("layer-presets").addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-layer-preset]");
    if (b) applyLayerPreset(b.dataset.layerPreset);
  });
}
const LAYER_PRESETS = {
  all: null,
  structure: ["A-FLOOR", "A-WALL", "A-COLS", "A-BEAM", "A-STAIR", "C-ROAD"],
  envelope: ["A-FLOOR", "A-WALL", "A-COLS", "A-BEAM", "A-STAIR", "A-ROOF", "A-DOOR", "A-WINDOW"],
  fitout: ["A-FLOOR", "A-WALL", "A-DOOR", "A-WINDOW", "A-FURN", "A-ANNO"],
};
function applyLayerPreset(name) {
  const layers = Object.keys(state.design?.layers || {});
  const keep = LAYER_PRESETS[name];
  state.isolatedId = null;
  for (const l of layers) state.layersVisible[l] = keep ? keep.includes(l) : true;
  renderLayerList();
  applyLayerVisibility();
  setStatus(`Layer preset: ${name}`);
}

function initPlanInteraction() {
  $("plan-view").addEventListener("click", (e) => {
    const t = e.target.closest?.("[data-id]");
    if (t) selectElement(t.dataset.id);
  });
}

function initRangeFills() {
  document.addEventListener("input", (e) => {
    if (e.target?.matches?.("input[type=range]")) setRangeFill(e.target);
  });
  $$("input[type=range]").forEach(setRangeFill);
}

/* ---------- 4D/5D schedule tab ---------- */
async function loadScheduleData() {
  try {
    const [tk, cf] = await Promise.all([api("/api/takeoff"), api("/api/cashflow")]);
    state.takeoff = tk.takeoff;
    state.bom = tk.bom;
    state.cashflow = cf.cashflow;
    state.gantt = cf.gantt;
    renderScheduleTab();
    loadScheduleLinkCard(false);
  } catch (e) {
    if (state.activeTab === "schedule") $("sched-cards").innerHTML = `<div class="hint">Gagal memuat 4D/5D: ${esc(e.message)}</div>`;
  }
}
async function loadScheduleLinkCard(report) {
  const host = $("schedulelink-list");
  if (!host) return;
  try {
    const data = await api("/api/schedule/links");
    if (!data || !data.ok) throw new Error((data && data.error) || "Schedule links gagal");
    const s = data.summary || {};
    const links = Array.isArray(data.links) ? data.links : [];
    const rows = links.map((l) => `<div class="b-item"><b>${esc(l.id)}</b> ${esc(l.activityId)} → ${esc((l.elementIds || []).join(", "))} · hari ${esc(l.startDay)}–${esc(l.endDay)} · lag ${esc(l.lagDays ?? 0)} <button class="btn ghost small" data-schedulelink-delete="${esc(l.id)}">Hapus</button></div>`).join("");
    const sum = $("schedulelink-summary");
    if (sum) sum.innerHTML = `<div class="b-item"><b>${esc(s.links ?? 0)}</b> link · <b>${esc(s.linkedElements ?? 0)}</b> elemen tertaut · ${esc(s.unlinkedElements ?? 0)} belum · ${esc(s.externalLinked ?? 0)} eksternal · hash ${esc(s.hash || "—")}</div>`;
    host.innerHTML = rows || `<div class="b-item">Belum ada link 4D.</div>`;
    const meta = $("schedulelink-meta");
    if (meta) meta.textContent = `${s.links ?? 0} link · ${s.linkedElements ?? 0} elemen · hash ${s.hash || "—"}`;
    if (report) toast(`Schedule links: ${s.links ?? 0} link · ${s.linkedElements ?? 0} elemen · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Schedule links: ${esc(err.message)}</div>`;
  }
}
async function addScheduleLink() {
  const activityId = ($("schedulelink-activity")?.value || "").trim();
  const elementIds = ($("schedulelink-elements")?.value || "").split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
  const startDay = Number($("schedulelink-start")?.value ?? 0);
  const endDay = Number($("schedulelink-end")?.value ?? 1);
  const lagDays = Number($("schedulelink-lag")?.value ?? 0);
  if (!activityId || elementIds.length === 0) { toast("Aktivitas dan elemen wajib diisi", "warn"); return; }
  try {
    const data = await api("/api/schedule/links", { method: "POST", body: JSON.stringify({ activityId, elementIds, startDay, endDay, lagDays }) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Gagal menambah link");
    toast(`Link ${data.link?.id || ""} ditambahkan · hash ${data.summary?.hash || "—"}`, "ok");
    await loadScheduleData();
  } catch (err) {
    toast(`Schedule link: ${err.message}`, "warn");
  }
}
async function deleteScheduleLink(id) {
  try {
    const data = await api(`/api/schedule/links?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    toast(`Link ${data.deleted || id} dihapus`, "ok");
    await loadScheduleData();
  } catch (err) {
    toast(`Schedule link: ${err.message}`, "warn");
  }
}
async function clearScheduleLinks() {
  try {
    const data = await api("/api/schedule/links", { method: "DELETE" });
    toast(`Schedule links dibersihkan (${data.cleared ?? 0})`, "ok");
    await loadScheduleData();
  } catch (err) {
    toast(`Schedule link: ${err.message}`, "warn");
  }
}
function renderScheduleTab() {
  if (!state.takeoff || !state.cashflow || !state.gantt) return;
  const tk = state.takeoff;
  const cf = state.cashflow;
  const g = state.gantt;
  const area = state.data?.summary?.floorAreaM2 || tk.quantities.floorAreaM2 || 0;
  const cards = [
    { label: "Total cost 5D", value: fmtIDR(cf.totalCost), sub: `${fmtIDR(cf.totalCost / Math.max(1, area))} / m²`, cls: "good" },
    { label: "Durasi 4D", value: `${cf.durationDays} hari`, sub: `${cf.startDate} → ${state.schedule?.endDate || ""}`, cls: "accent" },
    { label: "Aktivitas", value: String(g.activities.length), sub: `${g.groups.length} fase`, cls: "" },
    { label: "Confidence", value: `${Math.round(tk.confidence * 100)}%`, sub: `${tk.flags.length} flag review`, cls: tk.confidence >= 0.95 ? "good" : "warn" },
    { label: "Luas lantai", value: `${tk.quantities.floorAreaM2.toFixed(1)} m²`, sub: `${tk.quantities.wallLengthM.toFixed(1)} m dinding`, cls: "" },
    { label: "Bata", value: tk.quantities.brickPieces.toLocaleString("id-ID"), sub: "pcs · 60/m² netto", cls: "" },
    { label: "Beton", value: `${tk.quantities.concreteM3.toFixed(2)} m³`, sub: `${tk.quantities.columns} kolom · ${tk.quantities.beams} balok`, cls: "" },
    { label: "Atap / Jalan", value: `${tk.quantities.roofAreaM2.toFixed(1)} / ${tk.quantities.roadAreaM2.toFixed(1)} m²`, sub: `${tk.quantities.stairSteps} anak tangga`, cls: "" },
  ];
  $("sched-cards").innerHTML = cards.map((c) => `<div class="stat-card ${c.cls}"><div class="sc-label">${esc(c.label)}</div><div class="sc-value">${esc(c.value)}</div><div class="sc-sub">${esc(c.sub)}</div></div>`).join("");
  renderGantt();
  renderTakeoff();
  renderBOM();
  updateScheduleDayUI();
}
function renderGantt() {
  const g = state.gantt;
  const dur = g.durationDays || 1;
  const dayPct = Math.max(0, Math.min(100, (state.day / dur) * 100));
  const parts = [];
  for (const grp of g.groups) {
    parts.push(`<div class="gantt-group"><i style="background:${grp.color}"></i>${esc(grp.name)}<span>${grp.activities.length} aktivitas</span></div>`);
    for (const a of grp.activities) {
      const left = (a.startDay / dur) * 100;
      const width = Math.max(0.8, ((a.endDay - a.startDay) / dur) * 100);
      parts.push(`<div class="gantt-row" data-el-id="${esc(a.id)}" data-start="${a.startDay}" data-end="${a.endDay}" title="${esc(a.name)} · Hari ${a.startDay}–${a.endDay} · ${fmtIDR(a.cost)}">
        <div class="gantt-label">${esc(a.name)}</div>
        <div class="gantt-track"><div class="gantt-bar" style="left:${left}%;width:${width}%;background:${grp.color}"></div><div class="gantt-cursor" style="left:${dayPct}%"></div></div>
        <div class="gantt-cost">${fmtIDR(a.cost)}</div>
      </div>`);
    }
  }
  $("gantt").innerHTML = parts.join("");
  $("gantt-meta").textContent = `${g.activities.length} aktivitas · ${g.startDate} → ${g.endDate}`;
}
function renderCashflowSVG(cf, day) {
  const W = 520, H = 190, l = 46, r = 12, t = 14, b = 26;
  const pw = W - l - r, ph = H - t - b;
  const dur = cf.durationDays || 1;
  const maxCost = Math.max(1, cf.totalCost);
  const X = (d) => l + (d / dur) * pw;
  const Y = (c) => t + ph - (c / maxCost) * ph;
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, Menlo, Consolas, monospace">`);
  for (const ph2 of state.schedule?.phases || []) {
    const x0 = X(ph2.start * dur), x1 = X(ph2.end * dur);
    parts.push(`<rect x="${x0}" y="${t}" width="${Math.max(0, x1 - x0)}" height="${ph}" fill="${ph2.color}" opacity="0.08"/>`);
  }
  for (let i = 0; i <= 4; i++) {
    const y = t + (ph * i) / 4;
    const val = maxCost * (1 - i / 4);
    parts.push(`<line x1="${l}" y1="${y}" x2="${W - r}" y2="${y}" stroke="#22303d" stroke-width="1"/>`);
    parts.push(`<text x="${l - 5}" y="${y + 3}" text-anchor="end" font-size="8" fill="#5f7186">${fmtIDR(val)}</text>`);
  }
  const pts = cf.points.map((p) => [X(p.day), Y(p.cost)]);
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const areaPath = `${line} L${X(dur).toFixed(1)},${Y(0).toFixed(1)} L${X(0).toFixed(1)},${Y(0).toFixed(1)} Z`;
  parts.push(`<path d="${areaPath}" fill="rgba(63,185,80,.12)"/>`);
  parts.push(`<path d="${line}" fill="none" stroke="#3fb950" stroke-width="2"/>`);
  const d = Math.max(0, Math.min(dur, day));
  const cum = cf.cumulative[Math.round(d)] ?? 0;
  const mx = X(d), my = Y(cum);
  parts.push(`<line x1="${mx}" y1="${t}" x2="${mx}" y2="${t + ph}" stroke="#4cc2ff" stroke-width="1.2" stroke-dasharray="4 3"/>`);
  parts.push(`<circle cx="${mx}" cy="${my}" r="4" fill="#4cc2ff" stroke="#0b0f14" stroke-width="1.5"/>`);
  parts.push(`<text x="${Math.min(W - r - 4, mx + 6)}" y="${Math.max(t + 10, my - 6)}" font-size="9" fill="#4cc2ff" text-anchor="${mx > W - 100 ? "end" : "start"}">${fmtIDR(cum)}</text>`);
  parts.push(`<text x="${l}" y="${H - 8}" font-size="8" fill="#5f7186">${esc(cf.startDate)}</text>`);
  parts.push(`<text x="${W - r}" y="${H - 8}" font-size="8" fill="#5f7186" text-anchor="end">Hari ${dur}</text>`);
  parts.push(`<text x="${(l + W - r) / 2}" y="${H - 8}" font-size="8" fill="#5f7186" text-anchor="middle">Hari ${Math.round(d)} · ${Math.round((cum / maxCost) * 100)}%</text>`);
  parts.push("</svg>");
  return parts.join("");
}
function renderTakeoff() {
  const tk = state.takeoff;
  const q = tk.quantities;
  const rows = [
    ["Luas lantai", q.floorAreaM2.toFixed(2), "m²"],
    ["Panjang dinding", q.wallLengthM.toFixed(2), "m"],
    ["Dinding bruto / netto", `${q.wallAreaGrossM2.toFixed(1)} / ${q.wallAreaNetM2.toFixed(1)}`, "m²"],
    ["Bukaan (pintu / jendela)", `${q.doors} / ${q.windows}`, "pcs"],
    ["Luas bukaan", q.openingsAreaM2.toFixed(2), "m²"],
    ["Bata", q.brickPieces.toLocaleString("id-ID"), "pcs"],
    ["Beton", q.concreteM3.toFixed(2), "m³"],
    ["Baja / Kayu", `${q.steelM3.toFixed(2)} / ${q.woodM3.toFixed(2)}`, "m³"],
    ["Kaca (bukaan)", q.glassAreaM2.toFixed(2), "m²"],
    ["Genteng (lapisan 50mm)", q.tileM3.toFixed(2), "m³"],
    ["Aspal", q.asphaltM3.toFixed(2), "m³"],
    ["Luas atap", q.roofAreaM2.toFixed(2), "m²"],
    ["Luas jalan", q.roadAreaM2.toFixed(2), "m²"],
    ["Kolom / Balok", `${q.columns} / ${q.beams}`, "pcs"],
    ["Anak tangga", String(q.stairSteps), "pcs"],
    ["Furnitur", String(q.assets), "pcs"],
  ];
  $("takeoff-table").innerHTML = rows.map(([k, v, u]) => `<div class="tk-row"><span>${esc(k)}</span><span class="tk-val">${esc(v)}</span><span class="tk-unit">${esc(u)}</span></div>`).join("");
  $("takeoff-meta").textContent = `confidence ${Math.round(tk.confidence * 100)}% · ${tk.flags.length} flag`;
  const flags = tk.flags.length
    ? tk.flags.slice(0, 12).map((f) => `<div class="flag ${f.severity === "error" ? "error" : "warn"}">[${esc(f.severity.toUpperCase())}] ${esc(f.message)}</div>`).join("")
    : '<div class="flag ok">Tidak ada flag — semua angka punya sumber geometri &amp; rate.</div>';
  $("takeoff-flags").innerHTML = flags;
}
function renderBOM() {
  const bom = state.bom || [];
  const total = bom.reduce((a, r) => a + r.cost, 0);
  const head = '<div class="bom-row head"><span>Part</span><span>Spec</span><span class="b-num">Qty</span><span>Unit</span><span>Material</span><span class="b-num">Cost</span></div>';
  const rows = bom.map((r) => `<div class="bom-row"><span class="b-part">${esc(r.part)}</span><span class="b-spec" title="${esc(r.spec)}">${esc(r.spec)}</span><span class="b-num">${r.qty}</span><span>${esc(r.unit)}</span><span>${esc(r.material || "-")}</span><span class="b-num">${fmtIDR(r.cost)}</span></div>`).join("");
  $("bom-table").innerHTML = head + rows + `<div class="bom-row"><span class="b-part">TOTAL</span><span></span><span></span><span></span><span></span><span class="b-num">${fmtIDR(total)}</span></div>`;
  $("bom-meta").textContent = `${bom.length} part · ${fmtIDR(total)}`;
}
function updateScheduleDayUI() {
  if (!state.gantt || !state.cashflow) return;
  const dur = state.gantt.durationDays || 1;
  const day = state.day;
  const pct = Math.max(0, Math.min(100, (day / dur) * 100));
  for (const row of $$("#gantt .gantt-row")) {
    const s = Number(row.dataset.start), e = Number(row.dataset.end);
    const bar = row.querySelector(".gantt-bar");
    const cur = row.querySelector(".gantt-cursor");
    if (bar) {
      bar.classList.toggle("done", day >= e);
      bar.classList.toggle("active", day >= s && day < e);
      bar.classList.toggle("future", day < s);
    }
    if (cur) cur.style.left = `${pct}%`;
  }
  $("gantt-meta").textContent = `Hari ${Math.round(day)}/${dur} · ${state.gantt.activities.length} aktivitas · ${state.gantt.startDate} → ${state.gantt.endDate}`;
  $("cashflow-chart").innerHTML = renderCashflowSVG(state.cashflow, day);
  const cum = state.cashflow.cumulative[Math.round(Math.max(0, Math.min(dur, day)))] ?? 0;
  $("cashflow-meta").textContent = `${fmtIDR(cum)} / ${fmtIDR(state.cashflow.totalCost)} · ${Math.round((cum / Math.max(1, state.cashflow.totalCost)) * 100)}%`;
}
function initScheduleTab() {
  $("gantt").addEventListener("click", (e) => {
    const row = e.target.closest?.(".gantt-row");
    if (!row) return;
    const id = row.dataset.elId;
    const start = Number(row.dataset.start);
    if (Number.isFinite(start)) applyDay(start);
    if (id) selectElement(id);
  });
  $("btn-sheets").addEventListener("click", () => window.open("/api/export/sheets.html", "_blank"));
  $("btn-takeoff-refresh").addEventListener("click", () => { loadScheduleData(); toast("4D/5D data refreshed", "ok"); });
}

/* ---------- 5D Model workspace ---------- */
const SHEETS = [
  { id: "A-101", label: "Ground floor" },
  { id: "A-102", label: "Roof plan" },
  { id: "A-103", label: "Sections" },
  { id: "A-201", label: "Elevations" },
  { id: "A-202", label: "Site plan" },
  { id: "A-301", label: "Takeoff & cost" },
  { id: "A-302", label: "BOM / cut list" },
  { id: "A-401", label: "Schedules" },
  { id: "A-402", label: "Details" },
  { id: "A-001", label: "Cover" },
];
const RISKS = [
  { id: "R1", name: "Rate escalation", prob: 0.3, impact: 0.05, mitigation: "Lock supplier rates; monthly re-rate against active schedule." },
  { id: "R2", name: "Design change", prob: 0.25, impact: 0.03, mitigation: "Change control; baseline tracking; undo stack." },
  { id: "R3", name: "Weather delay", prob: 0.2, impact: 0.02, mitigation: "Float in programme; weather days; critical path review." },
  { id: "R4", name: "MEP scope gap", prob: 0.5, impact: 0.08, mitigation: "Model MEP packages (public health, HVAC, electrical, fire, lift, car stacker) before tender." },
];

function renderModel5D() {
  if (!state.schedule || !state.design) return;
  $("m5-project").textContent = state.data?.project || "SELM Project";
  $("m5-subtitle").textContent = `${state.schedule.startDate} → ${state.schedule.endDate} · ${state.schedule.durationDays} hari`;
  renderKpis();
  renderPackages();
  renderRightPanel();
  renderModel5DView();
  updateUndoUI();
}

function renderKpis() {
  const s = state.schedule;
  if (!s) return;
  const base = s.totalCost;
  const oc = onCostTotal(base);
  const projectCost = base + oc.amount;
  const area = state.data?.summary?.floorAreaM2 || 0;
  const costM2 = projectCost / Math.max(1, area);
  const scope = visibleScopeAt(state.day);
  const baselineDays = state.baseline?.durationDays ?? s.durationDays;
  const timeImpact = (s.durationDays - baselineDays) / 7;
  const evm = earnedValueAt(state.day);
  const cards = [
    { label: "Project cost", value: fmtIDR(projectCost), sub: `base ${fmtIDR(base)} + on-costs ${oc.pct}%`, cls: "good" },
    { label: "Cost / m²", value: fmtIDR(costM2), sub: `${area.toFixed(1)} m² GIFA`, cls: "accent" },
    { label: "Completion", value: s.endDate, sub: `${s.durationDays} hari · ${(s.durationDays / 7).toFixed(1)} minggu`, cls: "" },
    { label: "Time impact", value: `${timeImpact.toFixed(1)} wks`, sub: `baseline ${baselineDays} hari`, cls: timeImpact > 0 ? "warn" : "good" },
    { label: "Planned to date", value: fmtIDR(scope.toDate), sub: `${Math.round(scope.pct * 100)}% visible scope · ${fmtIDR(scope.left)} left`, cls: "good" },
    ...(evm ? [
      { label: "EV", value: fmtIDR(evm.ev), sub: `PV ${fmtIDR(evm.pv)} · AC ${fmtIDR(evm.ac)}`, cls: "accent" },
      { label: "SPI / CPI", value: `${evm.spi.toFixed(2)} / ${evm.cpi.toFixed(2)}`, sub: `SV ${fmtIDR(evm.sv)} · CV ${fmtIDR(evm.cv)}`, cls: evm.spi < 1 || evm.cpi < 1 ? "warn" : "good" },
    ] : []),
  ];
  $("m5-kpis").innerHTML = cards.map((c) => `<div class="m5-kpi ${c.cls}"><div class="k-label">${esc(c.label)}</div><div class="k-value">${esc(c.value)}</div><div class="k-sub">${esc(c.sub)}</div></div>`).join("");
  const oc2 = state.onCosts || {};
  $("m5-prelims").textContent = `${oc2.prelims ?? 0}% · ${fmtIDR(base * (Number(oc2.prelims) || 0) / 100)}`;
  $("m5-overheads").textContent = `${oc2.overheads ?? 0}% · ${fmtIDR(base * (Number(oc2.overheads) || 0) / 100)}`;
  $("m5-risk").textContent = `${oc2.risk ?? 0}% · ${fmtIDR(base * (Number(oc2.risk) || 0) / 100)}`;
}

function renderPackages() {
  const totals = packageTotals();
  const visibleCount = PACKAGES.filter((p) => isPackageVisible(p.id)).length;
  $("m5-pkg-meta").textContent = `${visibleCount}/${PACKAGES.length}`;
  $("m5-package-list").innerHTML = PACKAGES.map((p) => {
    const t = totals[p.id] || { cost: 0, count: 0 };
    const on = isPackageVisible(p.id);
    const solo = state.packageSolo === p.id;
    const notModelled = t.count === 0;
    return `<div class="m5-pkg-row ${on ? "" : "off"} ${p.mep ? "mep" : ""} ${solo ? "solo" : ""} ${notModelled ? "not-modelled" : ""}" data-pkg-row="${p.id}" title="${esc(p.name)} · ${t.count} elemen · ${fmtIDR(t.cost)}">
      <input type="checkbox" data-pkg-toggle="${p.id}" ${on ? "checked" : ""}>
      <i class="pkg-dot" style="background:${p.color}"></i>
      <span class="pkg-main"><span class="pkg-name">${esc(p.name)}</span><span class="pkg-count">${t.count}</span></span>
      <span class="pkg-cost">${notModelled ? "not modelled" : fmtIDR(t.cost)}</span>
      <button class="pkg-solo" data-pkg-solo="${p.id}" title="Solo package">Solo</button>
    </div>`;
  }).join("");
}

function renderRightPanel() {
  const s = state.schedule;
  if (!s) return;
  const st = scheduleStateAt(state.day);
  const scope = visibleScopeAt(state.day);
  $("m5-progress-date").textContent = st.date;
  $("m5-progress-pct").textContent = `${Math.round(scope.pct * 100)}%`;
  $("m5-progress-sub").textContent = `${fmtIDR(scope.toDate)} of ${fmtIDR(scope.total)} · ${fmtIDR(scope.left)} left`;
  const months = monthlyBuckets(state.cashflow);
  $("m5-spend").innerHTML = `<div class="spend-title">Monthly spend &amp; cumulative</div>${renderMonthlySpendSVG(months, state.day)}`;
  const active = visibleScheduleElements().filter((e) => e.startDay <= state.day && e.endDay > state.day).sort((a, b) => b.cost - a.cost).slice(0, 5);
  $("m5-inprogress-meta").textContent = active.length ? `${active.length} active` : "—";
  $("m5-inprogress-list").innerHTML = active.length ? active.map((e) => {
    const p = Math.max(0, Math.min(1, (state.day - e.startDay) / Math.max(1, e.endDay - e.startDay)));
    const pkg = PACKAGES.find((x) => x.id === packageIdForElement(e));
    return `<div class="m5-ip-row"><div class="ip-name">${esc(e.name)}</div><div class="ip-meta"><span>${esc(pkg?.name || e.phase)}</span><span>${Math.round(p * 100)}% · ${fmtIDR(e.cost)}</span></div><div class="m5-ip-bar"><div class="m5-ip-fill" style="width:${Math.round(p * 100)}%"></div></div></div>`;
  }).join("") : `<div class="m5-empty">${state.day >= s.durationDays ? "Handover — no activity in progress." : "No activity in progress at this date."}</div>`;
  renderEvmPanel();
  renderSelected5D();
}

function renderEvmPanel() {
  const host = $("m5-evm");
  if (!host) return;
  const ev = earnedValueAt(state.day);
  if (!ev) { host.innerHTML = ""; return; }
  const rows = [
    ["BAC", fmtIDR(ev.bac)], ["PV", fmtIDR(ev.pv)], ["EV", fmtIDR(ev.ev)], ["AC", fmtIDR(ev.ac)],
    ["SV", fmtIDR(ev.sv)], ["CV", fmtIDR(ev.cv)], ["SPI", ev.spi.toFixed(2)], ["CPI", ev.cpi.toFixed(2)],
    ["EAC", fmtIDR(ev.eac)], ["ETC", fmtIDR(ev.etc)], ["VAC", fmtIDR(ev.vac)], ["TCPI", ev.tcpi.toFixed(2)],
  ];
  host.innerHTML = `<div class="panel-title">Earned value <span>${ev.baselineAvailable ? "baseline" : "no baseline"}</span></div>
    <div class="m5-evm-grid">${rows.map(([k, v]) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`).join("")}</div>
    <div class="m5-evm-note">Tanpa input progres aktual terpisah, CPI = 1,0 dan CV = 0 by construction; SPI ≠ 1 hanya bila jadwal aktif bergeser dari baseline.</div>`;
}

function elementEvmRow(sched) {
  const baseAct = state.baseline?.activities?.[sched.id];
  const pvFrac = plannedFraction(baseAct || sched, state.day);
  const evFrac = sched.progress !== undefined ? sched.progress : plannedFraction(sched, state.day);
  const acFrac = sched.actualCost !== undefined ? sched.actualCost : evFrac;
  return `<div class="kv"><span>PV / EV / AC</span><b>${fmtIDR(sched.cost * pvFrac)} / ${fmtIDR(sched.cost * evFrac)} / ${fmtIDR(sched.cost * acFrac)}</b></div>`;
}

function elementRefsRows(el) {
  const refs = elementRefs(el);
  const chips = refs.drawings.map((d) => `<button class="btn ghost small ref-chip" data-open-sheet="${esc(d.id)}" title="${esc(d.label)}">${esc(d.id)}</button>`).join("");
  const cp = refs.costPlan;
  return `<div class="kv"><span>Drawing ref</span><b class="ref-chips">${chips}</b></div>
    <div class="kv"><span>Cost plan ref</span><b><button class="btn ghost small ref-chip" data-open-costplan="${esc(cp.nrm1Code)}" title="${esc(cp.rowKey)} / ${esc(cp.nrm1RowKey)}">${esc(cp.packageName)} · NRM1 ${esc(cp.nrm1Code)} ${esc(cp.nrm1Name)}</button></b></div>`;
}

function openSheetRef(id) {
  state.sheetId = id;
  state.sheetLoaded = null;
  state.m5Tab = "drawings";
  if (state.activeTab !== "model5d") switchTab("model5d");
  renderModel5D();
  renderDrawings();
}

function openCostPlanRef() {
  state.m5Tab = "costplan";
  state.costPlanMode = "nrm1";
  if (state.activeTab !== "model5d") switchTab("model5d");
  renderModel5D();
}

function renderSelected5D() {
  const host = $("m5-selected");
  if (!host) return;
  const sel = state.selectedId ? state.design?.elements.find((e) => e.id === state.selectedId) : null;
  const sched = sel ? state.schedule?.elements.find((e) => e.id === sel.id) : null;
  if (!sel || !sched) {
    host.innerHTML = `<div class="panel-title">Selected element <span>—</span></div><div class="m5-empty">Click an element in 3D or Programme to see schedule item, cost, budget, and spent to date.</div>`;
    return;
  }
  const pkg = PACKAGES.find((x) => x.id === packageIdForElement(sel));
  const spent = elementSpentToDate(sched, state.day);
  const progress = Math.max(0, Math.min(1, (state.day - sched.startDay) / Math.max(1, sched.endDay - sched.startDay)));
  host.innerHTML = `<div class="panel-title">Selected element <span>${esc(sel.type)}</span></div>
    <div class="m5-sel-name">${esc(sel.name)}</div>
    <div class="m5-sel-meta">${esc(pkg?.name || "")} · ${esc(sel.material || "")}</div>
    <div class="kv"><span>Schedule</span><b>Hari ${sched.startDay}–${sched.endDay}</b></div>
    <div class="kv"><span>Cost</span><b>${fmtIDR(sched.cost)}</b></div>
    <div class="kv"><span>Spent to date</span><b>${fmtIDR(spent)} · ${Math.round(progress * 100)}%</b></div>
    ${elementEvmRow(sched)}
    ${elementRefsRows(sel)}
    <div class="kv"><span>Remaining</span><b>${fmtIDR(Math.max(0, sched.cost - spent))}</b></div>
    ${stressPanelHTML(sel, "m5")}
    <div class="insp-actions"><button class="btn ghost small" id="m5-sel-clear">Deselect</button></div>`;
}

function renderMonthlySpendSVG(months, day) {
  if (!months?.length) return "";
  const W = 300, H = 130, l = 6, r = 6, t = 8, b = 22;
  const pw = W - l - r, ph = H - t - b;
  const maxSpend = Math.max(1, ...months.map((m) => m.spend));
  const maxCum = Math.max(1, ...months.map((m) => m.cumulative));
  const bw = pw / months.length;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, Menlo, Consolas, monospace">`];
  months.forEach((m, i) => {
    const h = (m.spend / maxSpend) * ph;
    const x = l + i * bw + bw * 0.18;
    const y = t + ph - h;
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.64).toFixed(1)}" height="${h.toFixed(1)}" fill="#3fb950" opacity="0.55" rx="1"/>`);
    if (i % 2 === 0) parts.push(`<text x="${(l + i * bw + bw / 2).toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="7" fill="#5f7186">${esc(m.label.split(" ")[0])}</text>`);
  });
  const pts = months.map((m, i) => [l + i * bw + bw / 2, t + ph - (m.cumulative / maxCum) * ph]);
  parts.push(`<path d="${pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")}" fill="none" stroke="#4cc2ff" stroke-width="1.6"/>`);
  const curMonth = new Date(`${addDays(state.schedule.startDate, day)}T00:00:00Z`);
  const curKey = `${curMonth.getUTCFullYear()}-${String(curMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const ci = months.findIndex((m) => m.key === curKey);
  if (ci >= 0) parts.push(`<line x1="${(l + ci * bw + bw / 2).toFixed(1)}" y1="${t}" x2="${(l + ci * bw + bw / 2).toFixed(1)}" y2="${t + ph}" stroke="#4cc2ff" stroke-width="1" stroke-dasharray="3 2"/>`);
  parts.push("</svg>");
  return parts.join("");
}

const treeCollapsed = new Set();

function drawFeatureTree(data) {
  const host = $("m5-tree");
  if (!host) return;
  const tree = data?.tree;
  if (!tree) {
    host.innerHTML = `<li class="m5-tree-empty">Feature tree belum tersedia.</li>`;
    return;
  }
  const summary = data.summary || {};
  const q = $("m5-tree-search")?.value || "";
  const searching = Boolean(String(q).trim());
  const filtered = searchFeatureTree(tree, q);
  const rows = flattenFeatureTree(filtered);
  const groups = new Map((tree.children || []).map((g) => [g.layer, g]));
  const tabBtn = document.querySelector('#m5-tabs button[data-m5="tree"]');
  if (tabBtn) tabBtn.textContent = `Tree ${summary.groups ?? (tree.children || []).length}`;
  const meta = $("m5-tree-meta");
  if (meta) meta.textContent = `${summary.groups ?? 0} grup · ${summary.elements ?? 0} elemen · hash ${summary.hash || "—"}`;
  const lines = [];
  let collapsedLayer = null;
  for (const row of rows) {
    if (row.depth === 0) continue;
    if (row.kind === "group") {
      const group = groups.get(row.layer);
      const visible = !(state.layersVisible[row.layer] === false || state.design?.layers?.[row.layer]?.visible === false || group?.visible === false);
      const collapsed = !searching && treeCollapsed.has(row.layer);
      collapsedLayer = collapsed ? row.layer : null;
      lines.push(`<li class="m5-tree-row group" data-tree-group="${esc(row.layer)}" style="padding-left:${row.depth * 14}px">
        <span class="m5-tree-caret">${collapsed ? "▸" : "▾"}</span>
        <span class="m5-tree-label">${esc(row.label)}</span>
        <span class="m5-tree-count">${esc(row.count)}</span>
        <button class="btn ghost small" data-tree-toggle="${esc(row.layer)}" title="${visible ? "Hide layer" : "Show layer"}">${visible ? "Hide" : "Show"}</button>
      </li>`);
      continue;
    }
    if (collapsedLayer) continue;
    const el = (state.design?.elements || []).find((e) => e.id === row.id);
    const refs = el ? elementRefs(el) : null;
    const chips = refs ? `<span class="m5-tree-refs">${refs.drawings.map((d) => `<button class="btn ghost small ref-chip" data-open-sheet="${esc(d.id)}" title="${esc(d.label)}">${esc(d.id)}</button>`).join("")}<button class="btn ghost small ref-chip" data-open-costplan="${esc(refs.costPlan.nrm1Code)}" title="${esc(refs.costPlan.rowKey)} / ${esc(refs.costPlan.nrm1RowKey)}">${esc(refs.costPlan.nrm1Code)}</button></span>` : "";
    lines.push(`<li class="m5-tree-row element ${state.selectedId === row.id ? "selected" : ""}" data-tree-element="${esc(row.id)}" style="padding-left:${row.depth * 14}px">
      <span class="m5-tree-id">${esc(row.id)}</span>
      <span class="m5-tree-label">${esc(row.label)}</span>
      <span class="m5-tree-count">${esc(row.type || "")}</span>
      ${chips}
    </li>`);
  }
  host.innerHTML = lines.length ? lines.join("") : `<li class="m5-tree-empty">Tidak ada fitur cocok dengan pencarian.</li>`;
}

async function renderFeatureTree() {
  const host = $("m5-tree");
  if (!host) return;
  try {
    const data = await api("/api/feature-tree");
    if (!data?.ok) throw new Error(data?.error || "Feature tree gagal");
    state.featureTreeData = data;
    drawFeatureTree(data);
  } catch (e) {
    host.innerHTML = `<li class="m5-tree-empty">Feature tree: ${esc(e.message)}</li>`;
  }
}

async function toggleTreeLayer(layer) {
  const visibleNow = !(state.layersVisible[layer] === false || state.design?.layers?.[layer]?.visible === false);
  const visible = !visibleNow;
  try {
    const res = await api("/api/feature-tree/toggle", { method: "POST", body: JSON.stringify({ layer, visible }) });
    if (!res.ok) throw new Error(res.error || "Toggle layer gagal");
    if (state.design) state.design.layers = res.layers || state.design.layers;
    state.layersVisible[layer] = visible;
    renderLayerList();
    applyLayerVisibility();
    await renderFeatureTree();
    toast(`Layer ${layer}: ${visible ? "tampil" : "disembunyikan"}`, "ok");
  } catch (e) {
    toast(`Layer ${layer}: ${e.message}`, "err");
  }
}

function renderModel5DView() {
  const tab = state.m5Tab || "model";
  $$("#m5-tabs button").forEach((b) => b.classList.toggle("active", b.dataset.m5 === tab));
  for (const id of ["model", "drawings", "programme", "cashflow", "costplan", "tree", "basis"]) {
    const el = $(`m5-view-${id}`);
    if (el) el.classList.toggle("hidden", id !== tab);
  }
  if (tab === "model") { populateLevelSelect(); requestAnimationFrame(() => draw3D()); }
  if (tab === "drawings") renderDrawings();
  if (tab === "programme") renderProgramme();
  if (tab === "cashflow") renderCashflowView();
  if (tab === "costplan") renderCostPlan();
  if (tab === "tree") renderFeatureTree();
  if (tab === "basis") renderBasis();
}

function populateLevelSelect() {
  const sel = $("m5-level");
  if (!sel) return;
  const levels = new Set();
  for (const el of state.design?.elements || []) {
    const lv = el.params?.level;
    if (lv !== undefined && lv !== null) levels.add(String(lv));
  }
  if (!levels.size) levels.add("1");
  const current = state.levelFilter || "all";
  sel.innerHTML = `<option value="all">All levels</option>` + [...levels].sort((a, b) => Number(a) - Number(b)).map((lv) => `<option value="${esc(lv)}">Level ${esc(lv)}</option>`).join("");
  sel.value = current === "all" || [...levels].includes(current) ? current : "all";
  state.levelFilter = sel.value;
}

function renderSheetReviewUI() {
  const review = normalizeReview(state.sheetReview);
  const sum = reviewSummary(review);
  const active = review[state.sheetId]?.status || "pending";
  for (const b of $$("[data-sheet-review]")) b.classList.toggle("active", b.dataset.sheetReview === active);
  const el = $("m5-review-summary");
  if (el) el.textContent = `${sum.agreed}/${sum.total} agreed · ${sum.cleared} cleared · ${sum.pending} pending`;
}

function renderDrawings() {
  const tabs = $("m5-sheet-tabs");
  const review = normalizeReview(state.sheetReview);
  if (tabs) tabs.innerHTML = SHEETS.map((s) => {
    const st = review[s.id]?.status || "pending";
    const badge = st === "agreed" ? `<span class="sheet-badge agreed" data-sheet-badge="${s.id}">✓</span>` : st === "cleared" ? `<span class="sheet-badge cleared" data-sheet-badge="${s.id}">C</span>` : `<span class="sheet-badge" data-sheet-badge="${s.id}"></span>`;
    return `<button class="btn ghost small ${s.id === state.sheetId ? "active" : ""}" data-sheet="${s.id}">${esc(s.label)} ${badge}</button>`;
  }).join("");
  if (state.sheetLoaded !== state.sheetId) loadSheet(state.sheetId);
  renderDrawingsProgress();
}

async function loadSheet(id) {
  const host = $("m5-sheet-host");
  if (!host) return;
  state.sheetId = id;
  state.sheetLoaded = id;
  host.innerHTML = '<div class="hint">Loading sheet…</div>';
  try {
    const res = await fetch(`/api/export/sheet-${encodeURIComponent(id)}.svg?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    host.innerHTML = await res.text();
    renderDrawingsProgress();
  } catch (e) {
    host.innerHTML = `<div class="hint">Gagal memuat sheet ${esc(id)}: ${esc(e.message)}</div>`;
  }
}

function renderDrawingsProgress() {
  const overlay = $("m5-sheet-overlay");
  if (!overlay) return;
  const scope = visibleScopeAt(state.day);
  const active = visibleScheduleElements().filter((e) => e.startDay <= state.day && e.endDay > state.day);
  const activeCost = active.reduce((a, e) => a + e.cost, 0);
  const livePct = scope.total ? Math.min(12, (activeCost / scope.total) * 100) : 0;
  overlay.style.setProperty("--p", `${Math.round(scope.pct * 100)}%`);
  overlay.style.setProperty("--live", `${livePct.toFixed(1)}%`);
  const sheet = SHEETS.find((s) => s.id === state.sheetId) || SHEETS[0];
  $("m5-sheet-title").textContent = `${sheet.label} (${sheet.id}), progress at ${scheduleStateAt(state.day).date}`;
  renderSheetReviewUI();
}

function activityFloat(a) {
  const phaseEnd = Math.max(...(state.schedule?.elements || []).filter((x) => x.phase === a.phase).map((x) => x.endDay), a.endDay);
  return Math.max(0, phaseEnd - a.endDay);
}

function programmeSummary() {
  const s = state.schedule;
  const diff = baselineDiff(s, state.baseline);
  if (!diff.available) return "no baseline captured yet";
  const sign = (v) => `${v > 0 ? "+" : ""}${v}`;
  return `Completion: baseline ${diff.baselineEndDate} → current ${diff.currentEndDate} (${sign(diff.deltaDays)} hari / ${sign(diff.deltaWeeks)} wks) · Total cost: baseline ${fmtIDR(diff.baselineCost)} → current ${fmtIDR(diff.currentCost)} (Δ ${fmtIDR(diff.deltaCost)}, ${sign(diff.pctCost)}%) · ${diff.shiftedActivities.length} aktivitas bergeser`;
}

function renderProgramme() {
  const s = state.schedule;
  if (!s) return;
  const dur = s.durationDays || 1;
  const dayPct = Math.max(0, Math.min(100, (state.day / dur) * 100));
  const mode = state.baselineMode === "baseline" ? "baseline" : "current";
  for (const b of $$("[data-m5-bmode]")) b.classList.toggle("active", b.dataset.m5Bmode === mode);
  const viewOf = (a) => {
    const base = state.baseline?.activities?.[a.id];
    if (mode === "baseline" && base) return { startDay: base.startDay, endDay: base.endDay, base, cost: base.cost ?? a.cost };
    return { startDay: a.startDay, endDay: a.endDay, base, cost: a.cost };
  };
  const views = new Map(s.elements.map((a) => [a.id, viewOf(a)]));
  const phaseEnd = (phaseId) => Math.max(...s.elements.filter((x) => x.phase === phaseId).map((x) => views.get(x.id).endDay), 1);
  const parts = [`<div class="m5-gantt-head"><span>ID</span><span>Activity</span><span>Days</span><span>Start</span><span>Finish</span><span>Float</span><span>Timeline</span></div>`];
  let idx = 0;
  for (const ph of s.phases) {
    const list = s.elements.filter((e) => e.phase === ph.id);
    const pEnd = phaseEnd(ph.id);
    for (const a of list) {
      idx++;
      const v = views.get(a.id);
      const days = Math.max(1, v.endDay - v.startDay);
      const fl = Math.max(0, pEnd - v.endDay);
      const critical = fl === 0;
      const left = (v.startDay / dur) * 100;
      const width = Math.max(0.8, (days / dur) * 100);
      const base = v.base;
      const baseLeft = base ? (base.startDay / dur) * 100 : null;
      const baseWidth = base ? Math.max(0.8, ((base.endDay - base.startDay) / dur) * 100) : null;
      const curLeft = (a.startDay / dur) * 100;
      const curWidth = Math.max(0.8, ((a.endDay - a.startDay) / dur) * 100);
      const moved = base && (base.startDay !== a.startDay || base.endDay !== a.endDay);
      const ghost = mode === "baseline"
        ? `<div class="m5-gantt-cur-ghost" style="left:${curLeft}%;width:${curWidth}%"></div>`
        : (base ? `<div class="m5-gantt-base" style="left:${baseLeft}%;width:${baseWidth}%"></div>` : "");
      parts.push(`<div class="m5-gantt-row" data-m5-gantt="${esc(a.id)}" data-start="${v.startDay}" data-end="${v.endDay}" title="${esc(a.name)} · ${fmtIDR(v.cost)}">
        <span class="g-id">A-${String(idx).padStart(3, "0")}</span>
        <span class="g-name">${esc(a.name)}</span>
        <span class="g-num">${days}</span>
        <span class="g-num">${addDays(s.startDate, v.startDay).slice(5)}</span>
        <span class="g-num">${addDays(s.startDate, v.endDay).slice(5)}</span>
        <span class="g-num g-float ${critical ? "zero" : ""}">${fl}</span>
        <div class="m5-gantt-track">
          ${ghost}
          <div class="m5-gantt-bar ${critical ? "critical" : ""} ${mode === "baseline" ? "baseline-view" : ""}" data-gantt-bar="${esc(a.id)}" style="left:${left}%;width:${width}%;background:${ph.color}"></div>
          <div class="m5-gantt-cursor" style="left:${dayPct}%"></div>
        </div>
      </div>`);
    }
  }
  const externals = state.externalActivities || [];
  for (const a of externals) {
    idx++;
    const days = Math.max(1, a.endDay - a.startDay);
    const left = (a.startDay / dur) * 100;
    const width = Math.max(0.8, (days / dur) * 100);
    parts.push(`<div class="m5-gantt-row ext-row" data-m5-ext="${esc(a.id)}" title="${esc(a.name)} · external · ${fmtIDR(a.cost)}">
      <span class="g-id">E-${String(idx).padStart(3, "0")}</span>
      <span class="g-name">${esc(a.name)} <em>(external)</em></span>
      <span class="g-num">${days}</span>
      <span class="g-num">${addDays(s.startDate, a.startDay).slice(5)}</span>
      <span class="g-num">${addDays(s.startDate, a.endDay).slice(5)}</span>
      <span class="g-num g-float">—</span>
      <div class="m5-gantt-track">
        <div class="m5-gantt-bar ext" style="left:${left}%;width:${width}%;background:#8b949e"></div>
        <div class="m5-gantt-cursor" style="left:${dayPct}%"></div>
      </div>
    </div>`);
  }
  $("m5-gantt").innerHTML = parts.join("");
  $("m5-programme-meta").textContent = `${s.elements.length} aktivitas · ${s.startDate} → ${s.endDate} · critical = float 0${mode === "baseline" ? " · BASELINE" : ""}`;
  const sum = $("m5-programme-summary");
  if (sum) {
    sum.textContent = programmeSummary();
    sum.classList.toggle("warn", (baselineDiff(s, state.baseline).deltaDays > 0 || baselineDiff(s, state.baseline).deltaCost > 0));
  }
  updateModel5DProgrammeDay();
}

function updateModel5DProgrammeDay() {
  const s = state.schedule;
  if (!s) return;
  const dur = s.durationDays || 1;
  const pct = Math.max(0, Math.min(100, (state.day / dur) * 100));
  for (const row of $$("#m5-gantt .m5-gantt-row")) {
    const st = Number(row.dataset.start), en = Number(row.dataset.end);
    const bar = row.querySelector(".m5-gantt-bar");
    if (bar) {
      bar.classList.toggle("done", state.day >= en);
      bar.classList.toggle("active", state.day >= st && state.day < en);
      bar.classList.toggle("future", state.day < st);
    }
    const cur = row.querySelector(".m5-gantt-cursor");
    if (cur) cur.style.left = `${pct}%`;
  }
}

async function updateScheduleActivity(id, startDay, endDay) {
  const el = state.schedule?.elements.find((e) => e.id === id);
  if (!el) return;
  pushUndo({ kind: "schedule", id, startDay: el.startDay, endDay: el.endDay });
  try {
    const res = await api("/api/schedule/update", { method: "POST", body: JSON.stringify({ id, startDay, endDay }) });
    if (!res.ok) throw new Error(res.error || "Schedule update failed");
    state.schedule = res.schedule;
    await refreshState();
    toast(`Activity moved: ${el.name}`, "ok");
  } catch (e) { toast(e.message, "err"); }
}

function renderCashflowView() {
  const isBase = state.baselineMode === "baseline" && state.baseline?.activities;
  const cf = isBase ? baselineCashFlow(state.schedule, state.baseline) : state.cashflow;
  if (!cf) return;
  const months = monthlyBuckets(cf);
  const cum = cf.cumulative[Math.round(Math.max(0, Math.min(cf.durationDays, state.day)))] ?? 0;
  $("m5-cashflow-meta").textContent = `${isBase ? "Baseline · " : ""}${fmtIDR(cum)} / ${fmtIDR(cf.totalCost)} · ${Math.round((cum / Math.max(1, cf.totalCost)) * 100)}%`;
  $("m5-cashflow-chart").innerHTML = renderMonthlyCashflowSVG(months, state.day);
  const total = cf.totalCost || 1;
  const rows = months.map((m) => `<div class="m5-cf-row"><span>${esc(m.label)}</span><span class="num">${fmtIDR(m.spend)}</span><span class="num">${fmtIDR(m.cumulative)}</span><span class="num">${Math.round((m.cumulative / total) * 100)}%</span></div>`).join("");
  $("m5-cashflow-table").innerHTML = `<div class="m5-cf-row head"><span>Month</span><span class="num">Spend</span><span class="num">Cumulative</span><span class="num">%</span></div>${rows}<div class="m5-cf-row"><b>Total</b><span class="num">${fmtIDR(cf.totalCost)}</span><span class="num">${fmtIDR(cf.totalCost)}</span><span class="num">100%</span></div>`;
}

function renderMonthlyCashflowSVG(months, day) {
  if (!months?.length) return "";
  const W = 760, H = 260, l = 54, r = 16, t = 16, b = 34;
  const pw = W - l - r, ph = H - t - b;
  const maxSpend = Math.max(1, ...months.map((m) => m.spend));
  const maxCum = Math.max(1, ...months.map((m) => m.cumulative));
  const bw = pw / months.length;
  const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, Menlo, Consolas, monospace">`];
  for (let i = 0; i <= 4; i++) {
    const y = t + (ph * i) / 4;
    parts.push(`<line x1="${l}" y1="${y}" x2="${W - r}" y2="${y}" stroke="#22303d" stroke-width="1"/>`);
    parts.push(`<text x="${l - 6}" y="${y + 3}" text-anchor="end" font-size="8" fill="#5f7186">${fmtIDR(maxCum * (1 - i / 4))}</text>`);
  }
  months.forEach((m, i) => {
    const h = (m.spend / maxSpend) * ph;
    const x = l + i * bw + bw * 0.2;
    const y = t + ph - h;
    parts.push(`<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw * 0.6).toFixed(1)}" height="${h.toFixed(1)}" fill="#3fb950" opacity="0.5" rx="1"/>`);
    parts.push(`<text x="${(l + i * bw + bw / 2).toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="8" fill="#5f7186">${esc(m.label)}</text>`);
  });
  const pts = months.map((m, i) => [l + i * bw + bw / 2, t + ph - (m.cumulative / maxCum) * ph]);
  parts.push(`<path d="${pts.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")}" fill="none" stroke="#4cc2ff" stroke-width="2"/>`);
  const curMonth = new Date(`${addDays(state.schedule.startDate, day)}T00:00:00Z`);
  const curKey = `${curMonth.getUTCFullYear()}-${String(curMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  const ci = months.findIndex((m) => m.key === curKey);
  if (ci >= 0) {
    const x = l + ci * bw + bw / 2;
    parts.push(`<line x1="${x.toFixed(1)}" y1="${t}" x2="${x.toFixed(1)}" y2="${t + ph}" stroke="#4cc2ff" stroke-width="1.2" stroke-dasharray="4 3"/>`);
  }
  parts.push(`<text x="${l}" y="${H - 2}" font-size="8" fill="#5f7186">Bars = monthly spend · line = cumulative</text>`);
  parts.push("</svg>");
  return parts.join("");
}

function renderCostPlan() {
  const s = state.schedule;
  if (!s) return;
  const base = s.totalCost;
  const area = state.data?.summary?.floorAreaM2 || 0;
  const oc = state.onCosts || { prelims: 10, overheads: 5, risk: 4 };
  const mode = state.costPlanMode === "nrm1" ? "nrm1" : "package";
  for (const b of $$("[data-m5-cpmode]")) b.classList.toggle("active", b.dataset.m5Cpmode === mode);
  if (mode === "nrm1") {
    const plan = buildNRM1CostPlan(s, { onCosts: oc, areaM2: area });
    const rows = plan.rows.map((r) => {
      const has = r.cost > 0;
      const label = r.onCost ? `${r.name} · on-cost` : r.name;
      return `<div class="m5-cp-row" data-nrm1-code="${esc(r.code)}"><span class="cp-name">${esc(r.code)} · ${esc(label)}</span><span class="num">${r.count || "—"}</span><span class="num">${has ? fmtIDR(r.cost) : "—"}</span><span class="num">${has ? r.pctOfBase.toFixed(1) + "%" : "—"}</span></div>`;
    }).join("");
    $("m5-costplan-packages").innerHTML = `<div class="m5-cp-row head"><span>NRM1 group element</span><span class="num">Elemen</span><span class="num">Cost</span><span class="num">%</span></div>${rows}`;
  } else {
    const totals = packageTotals();
    const rows = PACKAGES.map((p) => {
      const t = totals[p.id] || { cost: 0, count: 0 };
      return `<div class="m5-cp-row"><span class="cp-name">${esc(p.name)}${p.mep ? " · MEP" : ""}</span><span class="num">${t.count}</span><span class="num">${t.count ? fmtIDR(t.cost) : "—"}</span><span class="num">${base ? ((t.cost / base) * 100).toFixed(1) + "%" : "—"}</span></div>`;
    }).join("");
    $("m5-costplan-packages").innerHTML = `<div class="m5-cp-row head"><span>Package</span><span class="num">Elemen</span><span class="num">Cost</span><span class="num">%</span></div>${rows}`;
  }
  const rateKeys = Object.keys(state.rates || {}).filter((k) => k !== "default");
  $("m5-costplan-rates").innerHTML = rateKeys.map((k) => `<label class="m5-rate-row">${esc(k)}<input type="number" data-m5-rate="${esc(k)}" value="${Number(state.rates[k]) || 0}" step="50000" min="0"></label>`).join("");
  $("m5-oncosts").innerHTML = ["prelims", "overheads", "risk"].map((k) => `<label class="m5-oncost-row">${k}<input type="number" data-m5-oncost="${k}" value="${Number(oc[k]) || 0}" step="0.5" min="0" max="100"></label>`).join("");
  const ocTotal = onCostTotal(base);
  const project = base + ocTotal.amount;
  $("m5-costplan-total").innerHTML = `
    <div class="tot-row"><span>Base cost plan</span><b>${fmtIDR(base)}</b></div>
    <div class="tot-row"><span>On-costs (${ocTotal.pct}%)</span><b>${fmtIDR(ocTotal.amount)}</b></div>
    <div class="tot-row big"><span>Project cost</span><b>${fmtIDR(project)}</b></div>
    <div class="tot-row"><span>Cost / m²</span><b>${fmtIDR(project / Math.max(1, area))}</b></div>`;
  $("m5-costplan-meta").textContent = mode === "nrm1"
    ? `NRM1 0–13 · ${rateKeys.length} rates · ${fmtIDR(project)}`
    : `${rateKeys.length} rates · ${PACKAGES.length} packages · ${fmtIDR(project)}`;
}

function renderBasis() {
  const s = state.schedule;
  if (!s) return;
  const tk = state.takeoff;
  const base = s.totalCost;
  const area = state.data?.summary?.floorAreaM2 || 0;
  const assumptions = [
    `GIFA ${area.toFixed(2)} m² · ${state.data?.summary?.elements || 0} elemen · ${state.data?.summary?.solids || 0} solids.`,
    `Cost plan base ${fmtIDR(base)} · ${fmtIDR(base / Math.max(1, area))} / m² · ${s.durationDays} hari (${(s.durationDays / 7).toFixed(1)} minggu).`,
    `Schedule ${s.startDate} → ${s.endDate} · ${s.elements.length} aktivitas · 4 fase (sitework, structure, envelope, fitout).`,
    ...(tk?.assumptions || []),
    "Preliminaries, overheads, dan risk adalah on-cost scenario di UI; tidak mengubah base schedule sampai disepakati.",
    "Earned value: tanpa input progres aktual terpisah, CPI = 1,0 dan CV = 0 by construction; SPI ≠ 1 hanya bila jadwal aktif bergeser dari baseline.",
    "Critical path dihitung dari zero float dalam fase (belum ada dependency graph antar aktivitas).",
    "MEP/services dan temporary works (scaffold, crane, cabin, hoarding) adalah blockout volumetrik untuk biaya/site logistics — bukan analisis struktur atau clash detection.",
  ];
  $("m5-basis-assumptions").innerHTML = `<div class="m5-basis-list">${assumptions.map((a) => `<div class="b-item">${esc(a)}</div>`).join("")}</div>`;
  const flags = tk?.flags || [];
  const riskRows = RISKS.map((r) => {
    const ev = r.prob * r.impact * base;
    return `<div class="m5-risk-row"><span>${esc(r.name)}</span><span class="num">${Math.round(r.prob * 100)}%</span><span class="num">${Math.round(r.impact * 100)}%</span><span class="num">${fmtIDR(ev)}</span><div class="m5-risk-mit">${esc(r.mitigation)}</div></div>`;
  }).join("");
  const flagHtml = flags.length ? flags.slice(0, 8).map((f) => `<div class="m5-flag ${f.severity === "error" ? "error" : "warn"}">[${esc(String(f.severity).toUpperCase())}] ${esc(f.message)}</div>`).join("") : `<div class="m5-flag ok">Tidak ada flag takeoff — semua angka punya sumber geometri &amp; rate.</div>`;
  $("m5-basis-risks").innerHTML = `<div class="m5-risk-row head"><span>Risk</span><span class="num">Prob</span><span class="num">Impact</span><span class="num">Expected</span></div>${riskRows}<div class="panel-title" style="margin-top:12px">Takeoff flags <span>${flags.length}</span></div>${flagHtml}`;
  $("m5-basis-flags-meta").textContent = `${flags.length} flags · ${RISKS.length} risks`;
  renderFloodCard();
  loadBidCard();
  loadBriefingCard();
  loadLandingCard();
  loadCriticCard();
  loadWalkCard(false);
  loadModelExportCard();
  loadVizCard(false);
  loadBricksCard(false);
  loadTexturesCard(false);
  loadBlenderCard(false);
  loadNodegraphCard(false);
  loadBimCard(false);
  loadDwgCard(false);
  loadSkpCard(false);
  loadStep3mfCard(false);
  loadStepImportCard(false);
  loadNurbsCard(false);
  loadPlanRecognitionCard(false);
  loadKernelCard(false);
  loadPdfJsCard(false);
  loadSteelConnCard(false);
  loadClashCard(false);
  loadBcfCard(false);
  loadBcfImportCard(false);
  loadReviewAuditCard(false);
  loadViewerCard(false);
  loadRuleCheckCard(false);
  loadIdsCard(false);
  loadDiffCard(false);
  loadRoofFrameCard(false);
  loadClimateCard(false);
  $("climate-sample")?.addEventListener("change", () => loadClimateCard(false));
  const tempHost = $("m5-basis-temp");
  if (tempHost) {
    api("/api/temp-works").then((tw) => {
      const h = $("m5-basis-temp");
      if (!h) return;
      const meta = $("m5-basis-temp-meta");
      if (!tw || !tw.count) {
        h.innerHTML = `<div class="m5-basis-list"><div class="b-item">No temporary works</div></div>`;
        if (meta) meta.textContent = "0 elemen";
        return;
      }
      const kinds = ["scaffold", "crane", "cabin", "hoarding"].filter((k) => tw.byKind?.[k]?.count);
      const rows = kinds.map((k) => `<div class="b-item">${esc(k)}: ${tw.byKind[k].count} elemen · ${Number(tw.byKind[k].volumeM3).toFixed(2)} m³</div>`).join("");
      h.innerHTML = `<div class="m5-basis-list">${rows}<div class="b-item">Total ${tw.count} elemen · ${Number(tw.volumeM3).toFixed(2)} m³ · ${fmtIDR(tw.cost)}</div></div>`;
      if (meta) meta.textContent = `${tw.count} elemen · ${Number(tw.volumeM3).toFixed(2)} m³`;
    }).catch(() => {});
  }
}

async function runFloodAnalysis() {
  const host = $("m5-flood-result");
  const badge = $("flood-status-badge");
  const rainfall = $("flood-rainfall")?.value ?? 100;
  const drain = $("flood-drain")?.value ?? 10;
  if (host) host.innerHTML = '<div class="hint">Menghitung flood / drainage…</div>';
  try {
    const url = `/api/flood?rainfallMmPerHour=${encodeURIComponent(rainfall)}&drainCapacityLps=${encodeURIComponent(drain)}`;
    const r = await fetch(url);
    const j = await r.json();
    if (!r.ok || !j.ok) throw new Error((j.errors || []).join("; ") || j.error || `HTTP ${r.status}`);
    if (!host) return;
    const badgeHtml = j.pass ? '<span class="badge ok">PASS</span>' : '<span class="badge err">UNDER-CAPACITY</span>';
    if (badge) badge.innerHTML = j.pass ? "PASS" : "UNDER-CAPACITY";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Peak flow ${j.peakFlowLps} L/s · kapasitas ${j.drainCapacityLps} L/s ${badgeHtml}</div>
      <div class="b-item">Runoff ${j.runoffM3} m³ · hujan ${j.rainfallM3} m³ · area ${j.catchments.totalAreaM2} m² · C ${j.weightedC}</div>
      <div class="b-item">Storage ${j.storageM3} m³ · ponding ${j.pondingDepthMm} mm · drain required ${j.drainRequiredLps} L/s</div>
    </div>`;
  } catch (e) {
    if (badge) badge.textContent = "ERROR";
    if (host) host.innerHTML = `<div class="hint stress-fail">Flood: ${esc(e.message)}</div>`;
  }
}
function renderFloodCard() {
  if ($("m5-flood")) runFloodAnalysis();
}

function renderImportReport(report) {
  const host = $("import-report");
  if (!host) return;
  if (!report) { host.textContent = "—"; return; }
  const rows = (report.activities || []).map((a) => `<tr>
    <td>${esc(a.name || "")}</td>
    <td>${esc(a.status)}</td>
    <td>${a.startDay !== undefined ? `${a.startDay}–${a.endDay}` : "—"}</td>
    <td>${a.progress !== undefined ? Math.round(a.progress * 100) + "%" : "—"}</td>
    <td>${esc(a.reason || a.id || "")}</td>
  </tr>`).join("");
  host.innerHTML = `<div class="hint">rows ${report.rows} · matched ${report.matched} · added ${report.added} · skipped ${report.skipped} · costDelta ${fmtIDR(report.costDelta || 0)}${report.extendedDuration ? ` · durasi ${report.extendedDuration.from} → ${report.extendedDuration.to} hari` : ""}</div>
    <table class="import-table"><thead><tr><th>Nama</th><th>Status</th><th>Start–End</th><th>Progres</th><th>ID / alasan</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="hint">Batasan: XLSX hanya sheet pertama + nilai cache; MSPDI hanya Task; impor tidak mengubah geometri/material/volume.</div>`;
}
function readImportFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file"));
    reader.onload = () => {
      const text = String(reader.result || "");
      resolve(text);
    };
    if (file.name.toLowerCase().endsWith(".xlsx")) reader.readAsDataURL(file);
    else reader.readAsText(file);
  });
}
async function runScheduleImport() {
  const host = $("import-report");
  const fileInput = $("import-file");
  const file = fileInput?.files?.[0];
  if (!file) { toast("Pilih file terlebih dahulu", "err"); return; }
  const kind = $("import-kind")?.value || "csv";
  const dryRun = Boolean($("import-dry-run")?.checked);
  if (host) host.innerHTML = '<div class="hint">Mengimpor jadwal…</div>';
  try {
    let content = await readImportFile(file);
    if (kind === "xlsx") content = content.includes(",") ? content.split(",").slice(1).join(",") : content;
    const res = await api("/api/schedule/import", { method: "POST", body: JSON.stringify({ kind, content, dryRun }) });
    if (!res.ok) throw new Error(res.error || "Import gagal");
    renderImportReport(res.report);
    toast(dryRun ? "Dry run selesai" : `Import selesai: ${res.report.matched} matched`, "ok");
    if (!dryRun) await refreshState();
  } catch (e) {
    if (host) host.innerHTML = `<div class="hint stress-fail">Import: ${esc(e.message)}</div>`;
    toast(`Import: ${e.message}`, "err");
  }
}

async function loadWalkCard(report) {
  const host = $("walk-summary");
  if (!host) return;
  try {
    const w = await api("/api/walkthrough");
    if (!w.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(w.error || "Walkthrough gagal")}</div>`;
      return;
    }
    const sc = w.segmentCounts || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Spawn <b>${esc(w.spawn?.x)}, ${esc(w.spawn?.y)}</b> (yaw ${esc(w.spawn?.yawDeg)}°) · ${esc((w.rooms || []).length)} ruang · ${esc(w.doors)} pintu · hash ${esc(w.hash)}</div>
      <div class="b-item">Segmen: ${esc(sc.wall)} wall · ${esc(sc.door)} door · ${esc(sc.window)} window · bounds ${esc((w.bounds?.min || []).join(", "))} → ${esc((w.bounds?.max || []).join(", "))}</div>
    </div>`;
    const meta = $("walk-meta");
    if (meta) meta.textContent = `${esc(sc.wall)}/${esc(sc.door)}/${esc(sc.window)} · ${esc(w.hash)}`;
    if (report) toast(`Walkthrough: ${sc.wall} wall · ${sc.door} door · ${sc.window} window · hash ${w.hash}`, "ok");
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Walkthrough: ${esc(e.message)}</div>`;
  }
}

async function loadTexturesCard(report) {
  const host = $("textures-summary");
  if (!host) return;
  try {
    const p = await api("/api/texture-pbr/summary");
    if (!p.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(p.error || "Textures gagal")}</div>`;
      return;
    }
    const used = (p.used || []).map((u) => `${esc(u.name)} ${esc(u.usage)}`).join(" · ");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(p.materials)}</b> material PBR · ${esc(p.env)} env preset · terpakai: ${used || "—"}</div>
      <div class="b-item">Swatch 64×64 PNG prosedural + env equirect 64×32 (day/dusk/night) · hash ${esc(p.hash)}</div>
    </div>`;
    const meta = $("textures-meta");
    if (meta) meta.textContent = `${esc(p.materials)} material · ${esc(p.env)} env · ${esc(p.hash)}`;
    if (report) toast(`Textures: ${p.materials} material · ${p.env} env · hash ${p.hash}`, "ok");
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Textures: ${esc(e.message)}</div>`;
  }
}

async function loadNodegraphCard(report) {
  const host = $("nodegraph-summary");
  if (!host) return;
  try {
    const r = report
      ? await api("/api/nodegraph/eval", { method: "POST", body: JSON.stringify({}) })
      : await api("/api/nodegraph/example");
    const e = report ? r : r.evaluation;
    if (!e || !e.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc((e && e.error) || r.error || "Node graph gagal")}</div>`;
      return;
    }
    const c = e.counts || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(c.nodes)}</b> node · <b>${esc(c.edges)}</b> edge · ${esc(c.elements)} elemen (${esc(c.walls)} wall + ${esc(c.floors)} floor)</div>
      <div class="b-item">Bounds ${esc((e.bounds.min || []).join(", "))} → ${esc((e.bounds.max || []).join(", "))} · hash ${esc(e.hash)}</div>
    </div>`;
    const meta = $("nodegraph-meta");
    if (meta) meta.textContent = `${c.nodes} node · ${c.edges} edge · ${e.hash}`;
    if (report) toast(`Node graph: ${c.nodes} node · ${c.elements} elemen · hash ${e.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Node graph: ${esc(err.message)}</div>`;
  }
}

async function loadBimCard(report) {
  const host = $("bim-summary");
  if (!host) return;
  try {
    const r = await api("/api/bim/summary");
    if (!r || !r.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc((r && r.error) || "BIM summary gagal")}</div>`;
      return;
    }
    const classes = Object.entries(r.classes || {}).map(([k, v]) => `${esc(k)} ${esc(v)}`).join(" · ");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(r.products)}</b> produk IFC · ${esc(r.total)} elemen · ${esc(r.skippedLabels)} label dilewati</div>
      <div class="b-item">${classes || "—"}</div>
      <div class="b-item">${esc(r.psets)} PSet · ${esc(r.props)} properti · hash ${esc(r.hash)}</div>
    </div>`;
    const meta = $("bim-meta");
    if (meta) meta.textContent = `${r.products} produk · ${r.psets} PSet · ${r.hash}`;
    if (report) toast(`BIM native: ${r.products} produk · ${r.psets} PSet · hash ${r.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">BIM native: ${esc(err.message)}</div>`;
  }
}

function bytesToBase64(arr) {
  let bin = "";
  for (let i = 0; i < arr.length; i += 0x8000) bin += String.fromCharCode(...arr.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function loadDwgCard(report) {
  const host = $("dwg-summary");
  if (!host) return;
  try {
    const res = await fetch("/api/export/dwg");
    if (!res.ok) throw new Error(`DWG export ${res.status}`);
    const arr = new Uint8Array(await res.arrayBuffer());
    const header = String.fromCharCode(...arr.subarray(0, 6));
    const imp = await fetch("/api/dwg/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bytesBase64: bytesToBase64(arr) }) }).then((r) => r.json());
    if (!imp || !imp.ok) throw new Error((imp && imp.error) || "DWG import gagal");
    const s = imp.summary || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Header <b>${esc(header)}</b> · ${esc(arr.length)} B</div>
      <div class="b-item">Round-trip <b>${esc(s.elements)}</b> elemen (${esc(s.walls)} wall + ${esc(s.floors)} floor + ${esc(s.labels)} label) · ${esc(s.solids)} solid · ${esc(s.vertices)} vertex · ${esc(s.faces)} face</div>
      <div class="b-item">Bounds ${esc((s.bounds?.min || []).join(", "))} → ${esc((s.bounds?.max || []).join(", "))}</div>
    </div>`;
    const meta = $("dwg-meta");
    if (meta) meta.textContent = `${header} · ${s.elements} elemen · ${arr.length} B`;
    if (report) toast(`DWG native: ${header} · ${s.elements} elemen / ${s.solids} solid · ${arr.length} B`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">DWG native: ${esc(err.message)}</div>`;
  }
}

async function loadSkpCard(report) {
  const host = $("skp-summary");
  if (!host) return;
  try {
    const res = await fetch("/api/export/skp");
    if (!res.ok) throw new Error(`SKP export ${res.status}`);
    const arr = new Uint8Array(await res.arrayBuffer());
    const headerHex = [...arr.subarray(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const imp = await fetch("/api/skp/import", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ bytesBase64: bytesToBase64(arr) }) }).then((r) => r.json());
    if (!imp || !imp.ok) throw new Error((imp && imp.error) || "SKP import gagal");
    const s = imp.summary || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Format VFF · header ${esc(headerHex)} · ${esc(arr.length)} B</div>
      <div class="b-item">Round-trip <b>${esc(s.elements)}</b> elemen (${esc(s.walls)} wall + ${esc(s.floors)} floor + ${esc(s.labels)} label) · ${esc(s.solids)} solid · ${esc(s.vertices)} vertex · ${esc(s.faces)} face</div>
      <div class="b-item">Bounds ${esc((s.bounds?.min || []).join(", "))} → ${esc((s.bounds?.max || []).join(", "))}</div>
    </div>`;
    const meta = $("skp-meta");
    if (meta) meta.textContent = `VFF · ${s.elements} elemen · ${arr.length} B`;
    if (report) toast(`SKP importer: VFF · ${s.elements} elemen / ${s.solids} solid · ${arr.length} B`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">SKP importer: ${esc(err.message)}</div>`;
  }
}

async function loadStep3mfCard(report) {
  const hostStep = $("step-summary");
  const hostTf3 = $("tf3-summary");
  if (!hostStep || !hostTf3) return;
  try {
    const sum = await api("/api/step-3mf/summary");
    if (!sum || !sum.ok) throw new Error((sum && sum.error) || "STEP/3MF summary gagal");
    const s = sum.step || {};
    const t = sum.tf3 || {};
    hostStep.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">STEP AP214 · tersimpan ${esc(s.products)} produk faceted B-rep</div>
      <div class="b-item"><b>${esc(s.solids)}</b> solid · ${esc(s.faces)} face · ${esc(s.vertices)} vertex · ${esc(s.entities)} entitas · ${esc(s.bytesLength)} B · hash ${esc(s.hash)}</div>
    </div>`;
    hostTf3.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">3MF core spec (zip store) · <b>${esc(t.objects)}</b> object · ${esc(t.vertices)} vertex · ${esc(t.triangles)} triangle · ${esc(t.bytesLength)} B · hash ${esc(t.hash)}</div>
    </div>`;
    const meta = $("step3mf-meta");
    if (meta) meta.textContent = `STEP ${s.solids} solid / 3MF ${t.objects} object`;
    if (report) toast(`STEP: ${s.solids} solid / ${s.faces} face · 3MF: ${t.objects} object / ${t.triangles} triangle`, "ok");
  } catch (err) {
    hostStep.innerHTML = `<div class="hint stress-fail">STEP/3MF: ${esc(err.message)}</div>`;
  }
}

async function loadStepImportCard(report) {
  const host = $("stepimport-summary");
  if (!host) return;
  try {
    const data = await api("/api/step/imports");
    if (!data || !data.ok) throw new Error((data && data.error) || "Impor STEP gagal");
    state.stepImportData = data;
    const s = data.summary || {};
    const products = Array.isArray(data.products) ? data.products : [];
    const valid = data.validation?.ok ? "OK" : "GAGAL";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.products ?? 0)}</b> produk · ${esc(s.solids ?? 0)} solid · ${esc(s.faces ?? 0)} face · ${esc(s.vertices ?? 0)} vertex · hash ${esc(s.hash || "—")} · validasi ${valid}</div>
      <div class="b-item">Impor STEP AP214 lite: subset faceted B-rep (FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE/POLY_LOOP/CARTESIAN_POINT), unit mm wajib; tanpa NURBS/B-rep analitik, IGES, assembly transform, warna/layer AP214, atau material/PSet; artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP.</div>
    </div>`;
    const list = $("stepimport-list");
    if (list) {
      list.innerHTML = products.length
        ? products.map((p) => `<div class="b-item"><b>${esc(p.id)}</b> ${esc(p.name || "")} · ${esc((p.solids || []).length)} solid</div>`).join("")
        : '<div class="hint">Belum ada produk STEP diimpor.</div>';
    }
    const meta = $("stepimport-meta");
    if (meta) meta.textContent = `${s.products ?? 0} produk · ${s.solids ?? 0} solid`;
    if (report) toast(`Impor STEP: ${s.products ?? 0} produk · ${s.solids ?? 0} solid · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Impor STEP: ${esc(err.message)}</div>`;
  }
}

async function importStepFile() {
  const input = $("stepimport-file");
  const file = input?.files?.[0];
  if (!file) { toast("Pilih berkas .step/.stp dulu", "err"); return; }
  try {
    const text = await file.text();
    const data = await api("/api/step/import", { method: "POST", body: JSON.stringify({ text }) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Impor STEP gagal");
    await loadStepImportCard(false);
    toast(`Impor STEP: ${data.summary?.products ?? 0} produk · ${data.summary?.solids ?? 0} solid`, "ok");
  } catch (err) {
    toast(`Impor STEP: ${err.message}`, "err");
  }
}

async function clearStepImports() {
  try {
    const data = await api("/api/step/imports", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear impor STEP gagal");
    await loadStepImportCard(false);
    toast(`Impor STEP dibersihkan (${data.cleared ?? 0} produk)`, "ok");
  } catch (err) {
    toast(`Impor STEP: ${err.message}`, "err");
  }
}

async function loadNurbsCard(report) {
  const host = $("nurbs-summary");
  if (!host) return;
  try {
    const data = await api("/api/nurbs");
    if (!data || !data.ok) throw new Error((data && data.error) || "NURBS gagal");
    state.nurbsData = data;
    const s = data.summary || {};
    const entries = Array.isArray(data.entries) ? data.entries : [];
    const valid = data.validation?.ok ? "OK" : "GAGAL";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.models ?? 0)}</b> model · ${esc(s.curves ?? 0)} kurva · ${esc(s.surfaces ?? 0)} surface · ${esc(s.subd ?? 0)} subd · hash ${esc(s.hash || "—")} · validasi ${valid}</div>
      <div class="b-item">NURBS/SubD lite: kurva/surface NURBS dasar (de Boor homogen, knot clamped) + Catmull-Clark 1 level quad mesh; artifact lokal tidak mengubah design graph/takeoff, tanpa trimming/boolean/fillet/.3dm/IGES/viewer 3D.</div>
    </div>`;
    const list = $("nurbs-list");
    if (list) {
      list.innerHTML = entries.length
        ? entries.map((en) => `<div class="b-item"><b>${esc(en.id)}</b> ${esc(en.kind)} ${esc(en.name || "")} · ${esc(en.summary?.points ?? 0)} titik · hash ${esc(en.summary?.hash || "")}</div>`).join("")
        : '<div class="hint">Belum ada model NURBS/SubD dievaluasi.</div>';
    }
    const meta = $("nurbs-meta");
    if (meta) meta.textContent = `${s.models ?? 0} model · ${s.hash || "—"}`;
    if (report) toast(`NURBS/SubD: ${s.models ?? 0} model · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">NURBS/SubD: ${esc(err.message)}</div>`;
  }
}

async function evalNurbsModel() {
  const input = $("nurbs-model");
  const raw = (input?.value || "").trim();
  if (!raw) { toast("Isi JSON model NURBS/SubD dulu", "err"); return; }
  let model;
  try { model = JSON.parse(raw); } catch (err) { toast(`JSON model tidak valid: ${err.message}`, "err"); return; }
  try {
    const data = await api("/api/nurbs/eval", { method: "POST", body: JSON.stringify({ model }) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Evaluasi NURBS gagal");
    await loadNurbsCard(false);
    toast(`NURBS/SubD: ${data.summary?.models ?? 0} model · hash ${data.summary?.hash}`, "ok");
  } catch (err) {
    toast(`NURBS/SubD: ${err.message}`, "err");
  }
}

async function clearNurbs() {
  try {
    const data = await api("/api/nurbs", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear NURBS gagal");
    await loadNurbsCard(false);
    toast(`NURBS/SubD dibersihkan (${data.cleared ?? 0} model)`, "ok");
  } catch (err) {
    toast(`NURBS/SubD: ${err.message}`, "err");
  }
}

async function loadPlanRecognitionCard(report) {
  const host = $("planrec-summary");
  if (!host) return;
  try {
    const data = await api("/api/plan/recognition");
    if (!data || !data.ok) throw new Error((data && data.error) || "Plan recognition gagal");
    state.planRecognitionData = data;
    const s = data.summary || {};
    const art = data.artifact || {};
    const walls = Array.isArray(art.walls) ? art.walls : [];
    const rooms = Array.isArray(art.rooms) ? art.rooms : [];
    const valid = data.validation?.ok ? "OK" : "GAGAL";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.walls ?? 0)}</b> wall · <b>${esc(s.rooms ?? 0)}</b> room · ${esc(s.areaM2 ?? 0)} m² · ${esc(s.entities ?? 0)} entitas · hash ${esc(s.hash || "—")} · validasi ${valid}${s.truncated ? " · terpotong" : ""}</div>
      <div class="b-item">Wall/room recognition lite: DXF ASCII LINE/LWPOLYLINE/POLYLINE layer dinding/ruang → centerline dinding (pair/single) + loop ruang; artifact lokal tidak mengubah design graph/takeoff, tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung.</div>
    </div>`;
    const list = $("planrec-list");
    if (list) {
      const rows = [
        ...walls.map((w) => `<div class="b-item"><b>${esc(w.id)}</b> wall ${esc(w.layer || "")} · ${esc(w.source || "")} · ${esc(w.length ?? 0)} mm × ${esc(w.thickness ?? 0)} mm</div>`),
        ...rooms.map((r) => `<div class="b-item"><b>${esc(r.id)}</b> room ${esc(r.layer || "")} · ${esc(r.source || "")} · ${esc(r.areaM2 ?? 0)} m² · perimeter ${esc(r.perimeter ?? 0)} mm</div>`),
      ];
      list.innerHTML = rows.length ? rows.join("") : '<div class="hint">Belum ada denah dikenali.</div>';
    }
    const meta = $("planrec-meta");
    if (meta) meta.textContent = `${s.walls ?? 0} wall · ${s.rooms ?? 0} room · ${s.areaM2 ?? 0} m²`;
    if (report) toast(`Plan recognition: ${s.walls ?? 0} wall · ${s.rooms ?? 0} room · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Plan recognition: ${esc(err.message)}</div>`;
  }
}

async function runPlanRecognition() {
  try {
    const input = $("planrec-file");
    const file = input?.files?.[0];
    let text = "";
    if (file) text = await file.text();
    else text = ($("planrec-text")?.value || "");
    if (!text.trim()) { toast("Pilih berkas .dxf atau tempel teks DXF dulu", "err"); return; }
    const data = await api("/api/plan/recognize", { method: "POST", body: JSON.stringify({ text }) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Plan recognition gagal");
    await loadPlanRecognitionCard(false);
    toast(`Plan recognition: ${data.summary?.walls ?? 0} wall · ${data.summary?.rooms ?? 0} room · hash ${data.summary?.hash}`, "ok");
  } catch (err) {
    toast(`Plan recognition: ${err.message}`, "err");
  }
}

async function clearPlanRecognition() {
  try {
    const data = await api("/api/plan/recognition", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear plan recognition gagal");
    await loadPlanRecognitionCard(false);
    toast(`Plan recognition dibersihkan (${data.cleared ?? 0} artifact)`, "ok");
  } catch (err) {
    toast(`Plan recognition: ${err.message}`, "err");
  }
}

function kernelParseJson(id, label) {
  const raw = ($(id)?.value || "").trim();
  if (!raw) throw new Error(`${label} kosong`);
  try { return JSON.parse(raw); } catch (err) { throw new Error(`JSON ${label} tidak valid: ${err.message}`); }
}

function kernelBoundsText(b) {
  if (!b || !Array.isArray(b.min) || !Array.isArray(b.max)) return "—";
  return `[${b.min.join(",")}]–[${b.max.join(",")}] · ${b.w ?? b.size?.[0] ?? 0}×${b.d ?? b.size?.[1] ?? 0}×${b.h ?? b.size?.[2] ?? 0}`;
}

async function loadKernelCard(report) {
  const host = $("kernel-summary");
  if (!host) return;
  try {
    const data = await api("/api/kernel/status");
    if (!data || !data.ok) throw new Error((data && data.error) || "Kernel status gagal");
    state.kernelData = data;
    const s = data.loose || {};
    const art = data.artifact || null;
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.elements ?? 0)}</b> loose · ${esc(s.polylines ?? 0)} polyline (${esc(s.closedPolylines ?? 0)} tertutup) · ${esc(s.meshes ?? 0)} mesh (${esc(s.closedMeshes ?? 0)} closed) · ${esc(s.invalid ?? 0)} invalid · hash ${esc(s.hash || "—")}</div>
      <div class="b-item">Bounds ${esc(kernelBoundsText(s.bounds))}</div>
      <div class="b-item">Artifact terakhir: ${art ? `${esc(art.last)} · ${art.ok ? "OK" : "GAGAL"} · hash ${esc(art.hash || "—")}` : "belum ada"}</div>
    </div>`;
    const list = $("kernel-list");
    if (list) {
      const rows = [];
      if (art?.summary) {
        const text = JSON.stringify(art.summary);
        rows.push(`<div class="b-item"><b>${esc(art.last)}</b> ${esc(text.length > 320 ? text.slice(0, 317) + "..." : text)}</div>`);
      }
      if (Array.isArray(art?.issues) && art.issues.length) rows.push(`<div class="b-item">Issues: ${esc(art.issues.join("; "))}</div>`);
      if (art?.error) rows.push(`<div class="b-item">Error: ${esc(art.error)}</div>`);
      list.innerHTML = rows.length ? rows.join("") : '<div class="hint">Belum ada operasi kernel/parametrik/boolean.</div>';
    }
    const meta = $("kernel-meta");
    if (meta) meta.textContent = `${s.elements ?? 0} loose · ${art ? art.last : "idle"}`;
    if (report) toast(`Kernel: ${s.elements ?? 0} loose · ${art ? art.last : "idle"}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Kernel: ${esc(err.message)}</div>`;
  }
}

async function kernelValidate() {
  try {
    const mesh = kernelParseJson("kernel-mesh", "mesh");
    const data = await api("/api/kernel/validate", { method: "POST", body: JSON.stringify({ mesh }) });
    await loadKernelCard(false);
    toast(`Kernel validate: ${data.ok ? "OK" : "GAGAL"} · hash ${data.summary?.hash || "—"}`, data.ok ? "ok" : "err");
  } catch (err) {
    toast(`Kernel validate: ${err.message}`, "err");
  }
}

async function kernelRepair() {
  try {
    const mesh = kernelParseJson("kernel-mesh", "mesh");
    const data = await api("/api/kernel/repair", { method: "POST", body: JSON.stringify({ mesh }) });
    await loadKernelCard(false);
    toast(`Kernel repair: hash ${data.summary?.hash || "—"} · sisa ${(data.issues || []).length} issue`, "ok");
  } catch (err) {
    toast(`Kernel repair: ${err.message}`, "err");
  }
}

async function kernelBoolean() {
  try {
    const a = kernelParseJson("kernel-mesh", "mesh A");
    const b = kernelParseJson("kernel-mesh-b", "mesh B");
    const op = $("kernel-bool-op")?.value || "union";
    const data = await api("/api/geometry/boolean", { method: "POST", body: JSON.stringify({ a, b, op }) });
    await loadKernelCard(false);
    toast(`Boolean ${op}: hash ${data.hash || "—"} · volume ${data.summary?.volumeMm3 ?? 0} mm³`, "ok");
  } catch (err) {
    toast(`Boolean: ${err.message}`, "err");
  }
}

async function kernelOffset() {
  try {
    const input = kernelParseJson("kernel-mesh", "mesh/polygon");
    const delta = Number($("kernel-offset-delta")?.value);
    if (!Number.isFinite(delta)) throw new Error("delta tidak valid");
    const payload = Array.isArray(input) ? { points: input, delta } : { mesh: input, delta };
    const data = await api("/api/geometry/offset", { method: "POST", body: JSON.stringify(payload) });
    await loadKernelCard(false);
    toast(`Offset ${data.op || ""}: hash ${data.hash || "—"} · delta ${data.delta ?? delta}`, "ok");
  } catch (err) {
    toast(`Offset: ${err.message}`, "err");
  }
}

async function kernelParamExample() {
  try {
    const data = await api("/api/parametric-definition/example");
    if (!data || !data.ok) throw new Error((data && data.error) || "Contoh definisi gagal");
    const ta = $("kernel-param-def");
    if (ta) ta.value = JSON.stringify(data.definition, null, 2);
    toast("Contoh definisi parametrik dimuat", "ok");
  } catch (err) {
    toast(`Definisi parametrik: ${err.message}`, "err");
  }
}

function kernelParamPayload() {
  const raw = ($("kernel-param-def")?.value || "").trim();
  if (!raw) return {};
  try { return { definition: JSON.parse(raw) }; } catch (err) { throw new Error(`JSON definisi tidak valid: ${err.message}`); }
}

async function kernelParamSolve() {
  try {
    const data = await api("/api/parametric-definition/solve", { method: "POST", body: JSON.stringify(kernelParamPayload()) });
    const res = $("kernel-param-result");
    if (res) res.innerHTML = `<div class="b-item"><b>Solve</b> hash ${esc(data.hash || "—")} · ${esc(data.counts?.elements ?? 0)} elemen · ${esc(data.counts?.nodes ?? 0)} node · bounds ${esc(kernelBoundsText(data.bounds))}</div>`;
    await loadKernelCard(false);
    toast(`Parametrik solve: hash ${data.hash || "—"} · ${data.counts?.elements ?? 0} elemen`, "ok");
  } catch (err) {
    toast(`Parametrik solve: ${err.message}`, "err");
  }
}

async function kernelParamBake() {
  try {
    const data = await api("/api/parametric-definition/bake", { method: "POST", body: JSON.stringify(kernelParamPayload()) });
    const res = $("kernel-param-result");
    if (res) res.innerHTML = `<div class="b-item"><b>Bake</b> ${esc(data.baked ?? 0)} baru · ${esc(data.skipped ?? 0)} skip · ids ${esc((data.ids || []).join(", ") || "—")} · hash ${esc(data.hash || "—")}</div>`;
    await refreshState();
    await loadKernelCard(false);
    toast(`Parametrik bake: ${data.baked ?? 0} baru · ${data.skipped ?? 0} skip · hash ${data.hash || "—"}`, "ok");
  } catch (err) {
    toast(`Parametrik bake: ${err.message}`, "err");
  }
}

async function kernelClear() {
  try {
    const data = await api("/api/kernel", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear kernel gagal");
    await loadKernelCard(false);
    toast(`Artifact kernel dibersihkan (${data.cleared ?? 0})`, "ok");
  } catch (err) {
    toast(`Kernel: ${err.message}`, "err");
  }
}

async function loadPdfJsCard(report) {
  const host = $("pdf-summary");
  if (!host) return;
  try {
    const s = await api("/api/pdf-js/summary");
    if (!s || !s.ok) throw new Error((s && s.error) || "PDF summary gagal");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">PDF 1.4 · <b>${esc(s.pages)}</b> halaman · sheet ${esc(s.sheet)} · ${esc(s.bytesLength)} B · hash ${esc(s.hash)}</div>
      <div class="b-item">Halaman: ${(s.pageKeys || []).map((k) => esc(k)).join(", ")}</div>
    </div>`;
    const meta = $("pdf-meta");
    if (meta) meta.textContent = `${s.pages} hal · ${s.hash}`;
    if (report) toast(`PDF JS: ${s.pages} halaman · ${s.bytesLength} B · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">PDF JS: ${esc(err.message)}</div>`;
  }
}

async function loadSteelConnCard(report) {
  const host = $("steelconn-summary");
  if (!host) return;
  try {
    const data = await api("/api/steel-connections");
    if (!data || !data.ok) throw new Error((data && data.error) || "Steel connections gagal");
    state.steelConnData = data;
    const s = data.summary || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.joints ?? 0)}</b> joints · ${esc(s.plates ?? 0)} plates · ${esc(s.bolts ?? 0)} bolts · <b>${Number(s.totalMassKg ?? 0).toFixed(4)}</b> kg</div>
      <div class="b-item">Plate ${Number(s.plateMassKg ?? 0).toFixed(4)} kg · bolts ${Number(s.boltMassKg ?? 0).toFixed(4)} kg · ${esc((data.joints || []).length)} joint rows</div>
      <div class="b-item">Takeoff geometrik — bukan cek kekuatan sambungan. CSV potongan, bukan DSTV .nc1 biner.</div>
    </div>`;
    const meta = $("steelconn-meta");
    if (meta) meta.textContent = `${s.joints ?? 0} joints · ${Number(s.totalMassKg ?? 0).toFixed(4)} kg`;
    if (report) toast(`Steel connections: ${s.joints ?? 0} joint · ${s.bolts ?? 0} baut · ${Number(s.totalMassKg ?? 0).toFixed(4)} kg`, "ok");
    renderInspector();
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Steel connections: ${esc(err.message)}</div>`;
  }
}

async function addSteelConnections() {
  const btn = document.querySelector("[data-steelconn-add]");
  if (btn) btn.disabled = true;
  try {
    const res = await api("/api/steel-connections/add", { method: "POST", body: JSON.stringify({}) });
    if (!res || !res.ok) throw new Error((res && (res.error || (res.errors || []).join("; "))) || "Add connections gagal");
    await refreshState();
    await loadSteelConnCard(true);
    toast(`Steel connections: ${res.added} elemen ditambahkan`, "ok");
  } catch (e) {
    toast(`Steel connections: ${e.message}`, "err");
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function loadClashCard(report) {
  const host = $("clash-summary");
  if (!host) return;
  try {
    const data = await api("/api/clash-check");
    if (!data || !data.ok) throw new Error((data && data.error) || "Clash check gagal");
    state.clashData = data;
    const s = data.summary || {};
    const kinds = Object.entries(s.byKind || {}).map(([k, n]) => `${esc(k)} ${esc(n)}`).join(" · ") || "—";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.clashes ?? 0)}</b> clash · ${esc(s.elements ?? 0)} elemen · ${esc(s.pairsChecked ?? 0)} pasangan · <b>${Number(s.totalVolumeM3 ?? 0).toFixed(4)}</b> m³</div>
      <div class="b-item">byKind: ${kinds} · hash ${esc(s.hash || "—")}${s.truncated ? " · TRUNCATED (maxPairs)" : ""}</div>
      <div class="b-item">AABB, sudut dinding termasuk — 5 clash teratas ditampilkan; CSV lengkap tersedia.</div>
    </div>`;
    const table = $("clash-table");
    if (table) {
      const rows = (data.clashes || []).slice(0, 5).map((c) => {
        const ov = Array.isArray(c.overlap) ? c.overlap : [0, 0, 0];
        return `<tr><td>${esc(c.id)}</td><td>${esc(c.a)} | ${esc(c.b)}</td><td>${esc(c.kind)}</td><td class="num">${ov.map((v) => Math.round(Number(v) || 0)).join("×")}</td><td class="num">${(Number(c.volumeMm3 || 0) / 1e9).toFixed(4)}</td></tr>`;
      }).join("");
      table.innerHTML = rows
        ? `<table style="width:100%;font-size:11px"><thead><tr><th>ID</th><th>Pasangan</th><th>Jenis</th><th>Overlap mm</th><th>m³</th></tr></thead><tbody>${rows}</tbody></table>`
        : `<div class="hint">Tidak ada clash pada desain ini.</div>`;
    }
    const meta = $("clash-meta");
    if (meta) meta.textContent = `${s.clashes ?? 0} clash · ${Number(s.totalVolumeM3 ?? 0).toFixed(4)} m³`;
    if (report) toast(`Clash: ${s.clashes ?? 0} clash · ${Number(s.totalVolumeM3 ?? 0).toFixed(4)} m³`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Clash check: ${esc(err.message)}</div>`;
  }
}

async function loadBcfCard(report) {
  const host = $("bcf-summary");
  if (!host) return;
  try {
    const data = await api("/api/bcf/summary");
    if (!data || !data.ok) throw new Error((data && data.error) || "BCF summary gagal");
    state.bcfData = data;
    const s = data.summary || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.topics ?? 0)}</b> topik · ${esc(s.viewpoints ?? 0)} viewpoint · ${esc(s.entries ?? 0)} entri zip · ${esc(s.bytesLength ?? 0)} B · hash ${esc(s.hash || "—")}${s.truncated ? " · TRUNCATED (maxTopics)" : ""}</div>
      <div class="b-item">GUID topik turunan sha256 dari kunci topik, bukan GUID IFC · id elemen SELM ditulis di atribut IfcGuid (pemetaan lite, bukan IFC GlobalId) · tanpa snapshot PNG, tanpa komentar bertingkat; impor BCF lite ada di kartu Impor BCF.</div>
    </div>`;
    const meta = $("bcf-meta");
    if (meta) meta.textContent = `${s.topics ?? 0} topik · ${s.hash || "—"}`;
    if (report) toast(`BCF: ${s.topics ?? 0} topik · ${s.bytesLength ?? 0} B · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">BCF: ${esc(err.message)}</div>`;
  }
}

async function loadBcfImportCard(report) {
  const host = $("bcfimport-summary");
  if (!host) return;
  try {
    const data = await api("/api/bcf/imports");
    if (!data || !data.ok) throw new Error((data && data.error) || "Impor BCF gagal");
    state.bcfImportData = data;
    const s = data.summary || {};
    const topics = Array.isArray(data.topics) ? data.topics : [];
    const valid = data.validation?.ok ? "OK" : "GAGAL";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.topics ?? 0)}</b> topik · ${esc(s.comments ?? 0)} komentar · ${esc(s.viewpoints ?? 0)} viewpoint · hash ${esc(s.hash || "—")}${s.truncated ? " · TRUNCATED" : ""} · validasi ${valid}</div>
      <div class="b-item">Impor BCF lite: hanya zip store-only markup.bcf/viewpoint.bcfv teks tanpa snapshot PNG/bitmap, DocumentReference, atau federasi IFC; komentar datar tanpa threading dan tanpa status workflow BCF penuh; bukan BCF API server/cloud sync dan tidak menulis balik .bcf.</div>
    </div>`;
    const list = $("bcfimport-list");
    if (list) {
      list.innerHTML = topics.length
        ? topics.map((t) => `<div class="b-item"><b>${esc(t.guid)}</b> ${esc(t.title || "")} · ${esc(t.topicStatus || "")}/${esc(t.topicType || "")} · ${esc((t.comments || []).length)} komentar${t.viewpoint && t.viewpoint.present ? " · viewpoint" : ""}</div>`).join("")
        : '<div class="hint">Belum ada topik BCF diimpor.</div>';
    }
    const meta = $("bcfimport-meta");
    if (meta) meta.textContent = `${s.topics ?? 0} topik · ${s.comments ?? 0} komentar`;
    if (report) toast(`Impor BCF: ${s.topics ?? 0} topik · ${s.comments ?? 0} komentar · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Impor BCF: ${esc(err.message)}</div>`;
  }
}

async function importBcfFile() {
  const input = $("bcfimport-file");
  const file = input?.files?.[0];
  if (!file) { toast("Pilih berkas .bcf dulu", "err"); return; }
  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    const bytesBase64 = btoa(binary);
    const data = await api("/api/bcf/import", { method: "POST", body: JSON.stringify({ bytesBase64 }) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Impor BCF gagal");
    await loadBcfImportCard(false);
    toast(`Impor BCF: ${data.summary?.topics ?? 0} topik · ${data.summary?.comments ?? 0} komentar`, "ok");
  } catch (err) {
    toast(`Impor BCF: ${err.message}`, "err");
  }
}

async function clearBcfImports() {
  try {
    const data = await api("/api/bcf/imports", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear impor BCF gagal");
    await loadBcfImportCard(false);
    toast(`Impor BCF dibersihkan (${data.cleared ?? 0} topik)`, "ok");
  } catch (err) {
    toast(`Impor BCF: ${err.message}`, "err");
  }
}

async function loadReviewAuditCard(report) {
  const host = $("reviewaudit-summary");
  if (!host) return;
  try {
    const data = await api("/api/review/audit");
    if (!data || !data.ok) throw new Error((data && data.error) || "Audit trail gagal");
    state.reviewAuditData = data;
    const s = data.summary || {};
    const events = Array.isArray(data.events) ? data.events : [];
    const valid = data.validation?.ok ? "OK" : "GAGAL";
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.events ?? 0)}</b> event · rantai ${valid} · hash ${esc(s.hash || "—")} · seq ${esc(s.firstSeq ?? 0)}–${esc(s.lastSeq ?? 0)}</div>
      <div class="b-item">Audit trail lokal deterministik: bukan CDE/cloud dan bukan audit trail hukum, tanpa timestamp jam dinding atau tanda tangan digital (stempel konstan + urutan seq, author string), tanpa identitas pengguna nyata.</div>
    </div>`;
    const list = $("reviewaudit-list");
    if (list) {
      list.innerHTML = events.length
        ? events.map((e) => `<div class="b-item"><b>${esc(e.seq)}</b> ${esc(e.id)} · ${esc(e.kind)} · ${esc(e.target)} · ${esc(e.note || "")} · <code>${esc(String(e.hash || "").slice(0, 8))}</code></div>`).join("")
        : '<div class="hint">Belum ada event audit review.</div>';
    }
    const meta = $("reviewaudit-meta");
    if (meta) meta.textContent = `${s.events ?? 0} event · ${s.chainOk ? "chain OK" : "chain rusak"}`;
    if (report) toast(`Audit trail: ${s.events ?? 0} event · hash ${s.hash}`, data.validation?.ok ? "ok" : "warn");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Audit trail: ${esc(err.message)}</div>`;
  }
}

async function loadViewerCard(report) {
  const host = $("viewer-summary");
  if (!host) return;
  try {
    const [vdata, mdata] = await Promise.all([api("/api/viewpoints"), api("/api/measures")]);
    if (!vdata || !vdata.ok) throw new Error((vdata && vdata.error) || "Viewpoints gagal");
    if (!mdata || !mdata.ok) throw new Error((mdata && mdata.error) || "Measures gagal");
    state.viewpointsData = vdata;
    state.measuresData = mdata;
    const vps = Array.isArray(vdata.viewpoints) ? vdata.viewpoints : [];
    const ms = Array.isArray(mdata.measures) ? mdata.measures : [];
    const vs = vdata.summary || {}, msSum = mdata.summary || {};
    host.innerHTML = `<div class="b-item"><b>${esc(vps.length)}</b> viewpoint · hash ${esc(vs.hash || "—")} · <b>${esc(ms.length)}</b> ukur · hash ${esc(msSum.hash || "—")}${state.measureMode ? ` · mode ukur: ${esc(state.measureMode)} (${state.measurePoints.length} titik)` : ""}</div>`;
    const vpList = $("vp-list");
    if (vpList) {
      vpList.innerHTML = vps.length
        ? vps.map((v) => `<div class="b-item"><b>${esc(v.key)}</b> az ${esc((Number(v.az) * 180 / Math.PI).toFixed(0))}° · el ${esc((Number(v.el) * 180 / Math.PI).toFixed(0))}° · zoom ${esc(Number(v.zoom).toFixed(2))}× · ${esc(v.title || "")} <button class="btn ghost small" data-vp-apply="${esc(v.key)}">Terapkan</button> <button class="btn ghost small" data-vp-delete="${esc(v.key)}">Hapus</button></div>`).join("")
        : '<div class="hint">Belum ada viewpoint tersimpan.</div>';
    }
    const mList = $("measure-list");
    if (mList) {
      mList.innerHTML = ms.length
        ? ms.map((m) => `<div class="b-item"><b>${esc(m.kind)}</b> ${esc(m.formatted || "")} · hash ${esc(m.hash || "—")}</div>`).join("")
        : '<div class="hint">Belum ada pengukuran 3D.</div>';
    }
    const meta = $("viewer-meta");
    if (meta) meta.textContent = `${vps.length} viewpoint · ${ms.length} ukur`;
    if (report) toast(`Viewer: ${vps.length} viewpoint · ${ms.length} ukur`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Viewer: ${esc(err.message)}</div>`;
  }
}

async function saveViewpoint() {
  try {
    const body = { az: view3d.az, el: view3d.el, zoom: view3d.zoom, elements: state.selectedId ? [state.selectedId] : [] };
    const data = await api("/api/viewpoints", { method: "POST", body: JSON.stringify(body) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Simpan viewpoint gagal");
    await loadViewerCard(false);
    toast(`Viewpoint ${data.viewpoint.key} tersimpan`, "ok");
  } catch (err) { toast(`Viewpoint: ${err.message}`, "err"); }
}

async function applyViewpoint(key) {
  const vps = state.viewpointsData?.viewpoints || [];
  const vp = vps.find((v) => v.key === key);
  if (!vp) { toast("Viewpoint tidak ditemukan", "err"); return; }
  view3d.az = Number(vp.az); view3d.el = Number(vp.el); view3d.zoom = Number(vp.zoom);
  view3d.auto = false; syncAutoRotate(); syncCameraUI(); draw3D();
  toast(`Viewpoint ${key} diterapkan`, "ok");
}

async function deleteViewpoint(key) {
  try {
    const data = await api(`/api/viewpoints/${encodeURIComponent(key)}`, { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Hapus viewpoint gagal");
    await loadViewerCard(false);
    toast(`Viewpoint ${key} dihapus`, "ok");
  } catch (err) { toast(`Viewpoint: ${err.message}`, "err"); }
}

function setMeasureMode(kind) {
  state.measureMode = state.measureMode === kind ? null : kind;
  state.measurePoints = [];
  $("btn-measure-distance")?.classList.toggle("active", state.measureMode === "distance");
  $("btn-measure-angle")?.classList.toggle("active", state.measureMode === "angle");
  loadViewerCard(false);
  toast(state.measureMode ? `Mode ukur ${kind}: klik ${kind === "distance" ? 2 : 3} elemen di viewport 3D` : "Mode ukur dibatalkan", "ok");
}

async function clearMeasures() {
  try {
    const data = await api("/api/measures", { method: "DELETE" });
    if (!data || !data.ok) throw new Error((data && data.error) || "Clear ukur gagal");
    await loadViewerCard(false);
    toast("Pengukuran dibersihkan", "ok");
  } catch (err) { toast(`Ukur: ${err.message}`, "err"); }
}

function elementCenterById(id) {
  const el = state.design?.elements?.find((e) => e.id === id);
  if (!el) return null;
  let min = null, max = null;
  for (const solid of el.solids || []) {
    for (const v of solid.vertices || []) {
      const p = Array.isArray(v) ? v.slice(0, 3).map(Number) : [Number(v?.x), Number(v?.y), Number(v?.z)];
      if (p.some((n) => !Number.isFinite(n))) continue;
      if (!min) { min = p.slice(); max = p.slice(); }
      else for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; }
    }
  }
  if (!min) return null;
  return [0, 1, 2].map((i) => Math.round((min[i] + max[i]) / 2 * 1e6) / 1e6);
}

async function handleMeasureClick(e, key = "main") {
  const c = key === "5d" ? view3d.canvas5d : view3d.canvas;
  if (!c) return;
  const rect = c.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  const faces = (key === "5d" ? view3d.pickFaces5d : view3d.pickFaces) || [];
  let hit = null;
  for (let i = faces.length - 1; i >= 0; i--) if (pointInPolygon(x, y, faces[i].pts)) { hit = faces[i]; break; }
  if (!hit) { toast("Klik face elemen di viewport 3D", "err"); return; }
  const pt = elementCenterById(hit.id);
  if (!pt) { toast("Elemen tidak punya geometri", "err"); return; }
  state.measurePoints = [...state.measurePoints, pt];
  const need = state.measureMode === "angle" ? 3 : 2;
  if (state.measurePoints.length < need) { loadViewerCard(false); return; }
  try {
    const body = { kind: state.measureMode, points: state.measurePoints };
    const data = await api("/api/measures", { method: "POST", body: JSON.stringify(body) });
    if (!data || !data.ok) throw new Error((data && data.error) || "Ukur gagal");
    state.measureMode = null; state.measurePoints = [];
    $("btn-measure-distance")?.classList.remove("active");
    $("btn-measure-angle")?.classList.remove("active");
    await loadViewerCard(false);
    toast(`Ukur ${data.measure.kind}: ${data.measure.formatted}`, "ok");
  } catch (err) { state.measurePoints = []; toast(`Ukur: ${err.message}`, "err"); }
}

async function loadIdsCard(report) {
  const host = $("ids-summary");
  if (!host) return;
  try {
    const data = await api("/api/ids-check");
    if (!data || !data.ok) throw new Error((data && data.error) || "IDS check gagal");
    const s = data.summary || {};
    const results = Array.isArray(s.results) ? s.results : [];
    const rows = results.map((r) => {
      const ok = (r.failures || []).length === 0;
      const fail = (r.failures || []).slice(0, 2).map((f) => `${esc(f.element)}: ${esc(f.detail)}`).join(" · ");
      return `<div class="b-item"><b>${ok ? "✔" : "✘"} ${esc(r.id)}</b> ${esc(r.title)} · ${esc(r.checked ?? 0)} checked · ${esc(r.skipped ?? 0)} skipped${ok ? "" : ` · ${esc(fail || "gagal")}`}</div>`;
    }).join("");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.rules ?? 0)}</b> aturan · <b>${esc(s.total ?? 0)}</b> cek · ${esc(s.passed ?? 0)} lolos · <b>${esc(s.failed ?? 0)}</b> gagal · ${esc(s.skipped ?? 0)} skipped · hash ${esc(s.hash || "—")}</div>
      <div class="b-item"><b>IDS subset v2</b> — aturan berbasis facets sederhana (entity/properti), tanpa parser XML IDS atau specification/facets resmi · bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA) · hanya membaca data desain, tanpa IfcPropertySet IFC eksternal.</div>
      ${rows}
    </div>`;
    const meta = $("ids-meta");
    if (meta) meta.textContent = `${s.passed ?? 0}/${s.total ?? 0} lolos · ${s.failed ?? 0} gagal`;
    if (report) toast(`IDS check: ${s.passed ?? 0}/${s.total ?? 0} lolos · ${s.failed ?? 0} gagal · hash ${s.hash}`, s.failed ? "warn" : "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">IDS check: ${esc(err.message)}</div>`;
  }
}

async function loadRuleCheckCard(report) {
  const host = $("rulecheck-summary");
  if (!host) return;
  try {
    const data = await api("/api/rule-check");
    if (!data || !data.ok) throw new Error((data && data.error) || "Rule check gagal");
    state.ruleCheckData = data;
    const s = data.summary || {};
    const results = Array.isArray(s.results) ? s.results : [];
    const rows = results.map((r) => {
      const ok = (r.failures || []).length === 0;
      const fail = (r.failures || []).slice(0, 2).map((f) => `${esc(f.element)}: ${esc(f.detail)}`).join(" · ");
      return `<div class="b-item"><b>${ok ? "✔" : "✘"} ${esc(r.id)}</b> ${esc(r.title)} · ${esc(r.checked ?? 0)} checked${ok ? "" : ` · ${esc(fail || "gagal")}`}</div>`;
    }).join("");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.rules ?? 0)}</b> aturan · <b>${esc(s.total ?? 0)}</b> cek · ${esc(s.passed ?? 0)} lolos · <b>${esc(s.failed ?? 0)}</b> gagal · hash ${esc(s.hash || "—")}</div>
      <div class="b-item"><b>IDS subset</b> — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS · bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA) · luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum.</div>
      ${rows}
    </div>`;
    const meta = $("rulecheck-meta");
    if (meta) meta.textContent = `${s.passed ?? 0}/${s.total ?? 0} lolos · ${s.failed ?? 0} gagal`;
    if (report) toast(`Rule check: ${s.passed ?? 0}/${s.total ?? 0} lolos · ${s.failed ?? 0} gagal · hash ${s.hash}`, s.failed ? "warn" : "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Rule check: ${esc(err.message)}</div>`;
  }
}

async function setDiffBaseline() {
  try {
    const res = await api("/api/diff-baseline", { method: "POST", body: "{}" });
    if (!res?.ok) throw new Error(res?.error || "Baseline gagal");
    toast(`Baseline disimpan: ${res.elements ?? 0} elemen`, "ok");
    await loadDiffCard(true);
  } catch (err) {
    toast(`Diff baseline: ${err.message}`, "warn");
  }
}

async function loadDiffCard(report) {
  const host = $("diff-summary");
  if (!host) return;
  try {
    const data = await api("/api/diff-designs");
    state.diffData = data;
    const meta = $("diff-meta");
    if (!data || !data.hasBaseline) {
      host.innerHTML = `<div class="m5-basis-list"><div class="b-item">Belum ada baseline — klik <b>Set baseline</b> untuk menyimpan salinan desain saat ini.</div><div class="b-item"><b>Diff data elemen per id — bukan riwayat versi/merge.</b></div></div>`;
      const table = $("diff-table");
      if (table) table.innerHTML = "";
      if (meta) meta.textContent = "tanpa baseline";
      if (report) toast("Diff designs: belum ada baseline", "warn");
      return;
    }
    const s = data.summary || {};
    const diff = data.diff || {};
    const rows = [];
    for (const id of (diff.added || []).slice(0, 5)) rows.push(`<div class="b-item">+ ${esc(id)} <span class="hint">added</span></div>`);
    for (const id of (diff.removed || []).slice(0, 5)) rows.push(`<div class="b-item">− ${esc(id)} <span class="hint">removed</span></div>`);
    for (const c of (diff.changed || []).slice(0, 5)) rows.push(`<div class="b-item">~ ${esc(c.id)} <span class="hint">${esc((c.fields || []).join(", "))}</span></div>`);
    const table = $("diff-table");
    if (table) table.innerHTML = rows.length ? rows.slice(0, 5).join("") : `<div class="b-item">Tidak ada perubahan elemen.</div>`;
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>+${esc(s.added ?? 0)}</b> ditambah · <b>−${esc(s.removed ?? 0)}</b> dihapus · <b>~${esc(s.changed ?? 0)}</b> diubah · ${esc(s.unchanged ?? 0)} tetap · ${esc(s.totalA ?? 0)} → ${esc(s.totalB ?? 0)} elemen · hash ${esc(s.hash || "—")}</div>
      <div class="b-item"><b>Diff data elemen per id — bukan riwayat versi/merge.</b> Fields: type/name/layer/material/phase/params/solids; bukan diff geometris per-vertex, bukan sinkronisasi cloud, bukan auto-merge.</div>
    </div>`;
    if (meta) meta.textContent = `+${s.added ?? 0} / −${s.removed ?? 0} / ~${s.changed ?? 0}`;
    if (report) toast(`Diff: +${s.added ?? 0} / −${s.removed ?? 0} / ~${s.changed ?? 0} · hash ${s.hash}`, (s.added || s.removed || s.changed) ? "warn" : "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Diff: ${esc(err.message)}</div>`;
  }
}

async function addRoofFraming() {
  try {
    const res = await api("/api/roof-framing/add", { method: "POST", body: "{}" });
    if (!res?.ok) throw new Error(res?.error || "Add trusses gagal");
    toast(`Roof framing: ${res.added ?? 0} truss ditambahkan`, "ok");
    await loadRoofFrameCard(true);
  } catch (err) {
    toast(`Roof framing add: ${err.message}`, "warn");
  }
}

async function loadRoofFrameCard(report) {
  const host = $("roofframe-summary");
  if (!host) return;
  try {
    const data = await api("/api/roof-framing");
    const s = data.summary || {};
    const trusses = Array.isArray(data.trusses) ? data.trusses : [];
    const rows = trusses.slice(0, 5).map((tr) => `<div class="b-item">${esc(tr.trussId)} · x ${esc(tr.x)} mm · ${esc(tr.members)} anggota</div>`).join("");
    const table = $("roofframe-table");
    if (table) table.innerHTML = rows || `<div class="b-item">Belum ada atap — tambahkan elemen roof untuk rangka.</div>`;
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.trusses ?? 0)}</b> truss · ${esc(s.members ?? 0)} anggota · ${esc(s.totalLengthMm ?? 0)} mm · ${esc(s.volumeM3 ?? 0)} m³ · ${esc(s.massKg ?? 0)} kg · hash ${esc(s.hash || "—")}</div>
      <div class="b-item"><b>Generator geometri + takeoff kasar</b> — bukan desain struktur (tanpa cek lendutan/momen/kapasitas).</div>
      <div class="b-item">Tanpa sambungan/baut, bracing/ikatan angin, gording/purlin, lisplang, atau penutup atap.</div>
      <div class="b-item">Hanya kuda-kuda gable 2D dari params atap yang ada; bukan kuda-kuda hip/mansard/flat atau optimasi material.</div>
    </div>`;
    const meta = $("roofframe-meta");
    if (meta) meta.textContent = `${s.trusses ?? 0} truss · ${s.massKg ?? 0} kg`;
    if (report) toast(`Roof framing: ${s.trusses ?? 0} truss · ${s.members ?? 0} anggota · hash ${s.hash}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Roof framing: ${esc(err.message)}</div>`;
  }
}

async function loadClimateCard(report) {
  const host = $("climate-summary");
  if (!host) return;
  const sel = $("climate-sample");
  const sample = sel?.value || "jakarta";
  try {
    const [data, csvRes] = await Promise.all([
      api(`/api/climate?sample=${encodeURIComponent(sample)}`),
      fetch(`/api/export/climate.csv?sample=${encodeURIComponent(sample)}`),
    ]);
    const s = data.summary || {};
    const sol = s.solar || {};
    const csv = csvRes.ok ? await csvRes.text() : "";
    const rows = csv.split("\n").slice(1).filter(Boolean).map((line) => {
      const c = line.split(",");
      return `<div class="b-item">${esc(c[0])} · ${esc(c[1])} °C · RH ${esc(c[2])} % · GHI ${esc(c[3])} · comfort ${esc(c[4])} %</div>`;
    }).join("");
    const table = $("climate-table");
    if (table) table.innerHTML = rows || `<div class="b-item">Data bulanan tidak tersedia.</div>`;
    const link = $("link-climate-csv");
    if (link) link.href = `/api/export/climate.csv?sample=${encodeURIComponent(sample)}`;
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.sample || sample)}</b> · mean ${esc(s.annualMeanTempC ?? "—")} °C · RH ${esc(s.annualMeanRh ?? "—")} % · GHI ${esc(s.annualGhiM2 ?? "—")} kWh/m²·thn · comfort ${esc(s.comfortPct ?? "—")} %</div>
      <div class="b-item">Solar relatif N ${esc(sol.N ?? "—")} · E ${esc(sol.E ?? "—")} · S ${esc(sol.S ?? "—")} · W ${esc(sol.W ?? "—")} · roof ${esc(sol.roof ?? "—")} · hash ${esc(s.hash || "—")}</div>
    </div>`;
    const meta = $("climate-meta");
    if (meta) meta.textContent = `${s.sample || sample} · comfort ${s.comfortPct ?? 0}%`;
    if (report) toast(`Climate ${s.sample || sample}: comfort ${s.comfortPct ?? 0}% · hash ${s.hash || "—"}`, "ok");
  } catch (err) {
    host.innerHTML = `<div class="hint stress-fail">Climate: ${esc(err.message)}</div>`;
  }
}

async function loadBlenderCard(report) {
  const host = $("blender-status");
  if (!host) return;
  try {
    const st = await api("/api/blender/status");
    const meta = $("blender-meta");
    if (!report) {
      host.innerHTML = `<div class="m5-basis-list">
        <div class="b-item">Blender: <b>${st.installed ? "terpasang " + esc(st.version || "") : "tidak terpasang"}</b> · mode ${esc(st.mode)}</div>
        <div class="b-item">Script bpy siap dijalankan manual lewat selm-blender.py (Blender tidak dibundel).</div>
      </div>`;
      if (meta) meta.textContent = st.mode;
      return;
    }
    const r = await api("/api/bridge/blender", { method: "POST", body: JSON.stringify({ action: "script" }) });
    if (!r.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(r.error || "Blender gagal")}</div>`;
      return;
    }
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(r.objects)}</b> objek · ${esc(r.vertices)} vertex · ${esc(r.faces)} face · ${esc(r.triangles)} triangle · ${esc(r.materials)} material · ${esc(r.skippedLabels)} label dilewati</div>
      <div class="b-item">Script ${esc(r.bytes)} B · ${esc(r.lines)} baris · hash ${esc(r.hash)} · ${st.installed ? "Blender " + esc(st.version || "") : "script-only"}</div>
    </div>`;
    if (meta) meta.textContent = `${esc(r.objects)} objek · ${esc(r.hash)}`;
    toast(`Blender: ${r.objects} objek · ${r.triangles} triangle · hash ${r.hash}`, "ok");
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Blender: ${esc(e.message)}</div>`;
  }
}

async function loadBricksCard(report) {
  const host = $("bricks-summary");
  if (!host) return;
  try {
    const b = await api("/api/bricks");
    if (!b.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(b.error || (b.errors || ["Bricks gagal"]).join("; "))}</div>`;
      return;
    }
    const fmtNum = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(b.walls)}</b> wall · ${esc(b.courses)} kursi · <b>${fmtNum(b.bricks)}</b> bata · ${fmtNum(b.skipped)} terbuang · ${esc(String(b.volumeM3).replace(".", ","))} m³</div>
      <div class="b-item">${fmtNum(b.massKg)} kg · ${fmtNum(b.triangles)} triangle · hash ${esc(b.hash)}</div>
    </div>`;
    const meta = $("bricks-meta");
    if (meta) meta.textContent = `${fmtNum(b.bricks)} bata · ${esc(b.hash)}`;
    if (report) toast(`Bricks: ${fmtNum(b.bricks)} bata · ${fmtNum(b.skipped)} terbuang · ${b.volumeM3} m³`, "ok");
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Bricks: ${esc(e.message)}</div>`;
  }
}

async function drawVizFrame(frame) {
  const host = $("viz-frame");
  if (!host) return;
  try {
    const res = await fetch(`/api/viz/frame?frame=${encodeURIComponent(frame)}`);
    if (!res.ok) {
      host.innerHTML = `<div class="hint stress-fail">Frame ${esc(frame)}: ${esc(res.status)}</div>`;
      return;
    }
    host.innerHTML = await res.text();
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Data viz: ${esc(e.message)}</div>`;
  }
}

async function loadVizCard(report) {
  const host = $("viz-summary");
  if (!host) return;
  try {
    const v = await api("/api/viz");
    if (!v.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(v.error || (v.errors || ["Data viz gagal"]).join("; "))}</div>`;
      return;
    }
    const t = v.timeline || {};
    const m = v.meta || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">${esc((t.scenes || []).length)} scene · ${esc(t.frames)} frame · ${esc(t.fps)} fps · ${esc(t.totalSeconds)} dtk · hash ${esc(m.hash)}</div>
      <div class="b-item">Total biaya ${esc(m.totalCost)} · ${esc(m.startDate)} → ${esc(m.endDate)} · ${esc(m.durationDays)} hari · puncak harian ${esc(v.series?.peak?.cost)} (hari ${esc(v.series?.peak?.day)})</div>
    </div>`;
    const meta = $("viz-meta");
    if (meta) meta.textContent = `${esc(t.frames)} frame · ${esc(m.hash)}`;
    const slider = $("viz-frame-slider");
    if (slider) {
      slider.max = String(Math.max(0, (t.frames || 360) - 1));
      if (!slider.dataset.vizBound) {
        slider.dataset.vizBound = "1";
        slider.addEventListener("input", () => { drawVizFrame(slider.value); });
      }
      await drawVizFrame(slider.value || 0);
    }
    if (report) toast(`Data viz: ${t.frames} frame · ${t.scenes.length} scene · hash ${m.hash}`, "ok");
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Data viz: ${esc(e.message)}</div>`;
  }
}

async function loadModelExportCard() {
  const host = $("model-export-summary");
  if (!host) return;
  try {
    const s = await api("/api/export/model/summary");
    if (!s.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(s.error || "Model export gagal")}</div>`;
      return;
    }
    const glbBytes = (Number(s.vertices) || 0) * 12 + (Number(s.triangles) || 0) * 12;
    const fmtBytes = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item"><b>${esc(s.elements)}</b> elemen · ${esc(s.meshes)} mesh · ${esc(s.triangles)} triangle · ${fmtBytes(glbBytes)} B GLB</div>
      <div class="b-item">${esc(s.vertices)} vertex · ${esc(s.faces)} face · bounds ${esc(s.bounds?.w)}×${esc(s.bounds?.d)}×${esc(s.bounds?.h)} mm · hash ${esc(s.hash)}</div>
      <div class="b-item">Material: ${Object.entries(s.trisByMaterial || {}).map(([k, v]) => `${esc(k)} ${esc(v)} tri`).join(" · ")} · layer: ${Object.entries(s.trisByLayer || {}).map(([k, v]) => `${esc(k)} ${esc(v)} tri`).join(" · ")}</div>
    </div>`;
    const meta = $("model-export-meta");
    if (meta) meta.textContent = `${esc(s.elements)}/${esc(s.meshes)} · ${esc(s.hash)}`;
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Model export: ${esc(e.message)}</div>`;
  }
}

async function loadCriticCard() {
  const host = $("critic-summary");
  if (!host) return;
  try {
    const c = await api("/api/critic");
    if (!c.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc(c.error || (c.errors || ["Critic gagal"]).join("; "))}</div>`;
      const tbl = $("critic-table");
      if (tbl) tbl.innerHTML = "";
      return;
    }
    const s = c.summary || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Verdict desain <b>${esc(c.verdict)}</b> · rata-rata ${esc(c.score)} · ${esc(s.rooms ?? (c.rooms || []).length)} ruang (${esc(s.noRooms ?? 0)} NO) · ${esc(s.critical ?? 0)} problem critical</div>
    </div>`;
    const meta = $("critic-meta");
    if (meta) meta.textContent = `${c.verdict} · ${c.score}`;
    const tbl = $("critic-table");
    if (tbl) {
      const rows = (c.rooms || []).map((r) => `<tr>
        <td>${esc(r.name)}</td>
        <td class="num">${esc(r.areaM2)}</td>
        <td class="num">${esc(r.aspectRatio)}</td>
        <td class="num">${esc(r.sunAvgHours)}</td>
        <td class="num">${esc(r.openings?.total ?? 0)}</td>
        <td class="num">${esc(r.score)}</td>
        <td class="${r.verdict === "YES" ? "ok" : "err"}">${esc(r.verdict)}</td>
        <td>${(r.problems || []).map((p) => `<span class="badge">${esc(p.code)}</span>`).join(" ") || "—"}</td>
      </tr>`).join("");
      tbl.innerHTML = `<table class="m5-table"><thead><tr><th>Ruang</th><th>Area</th><th>Aspect</th><th>Sun</th><th>Bukaan</th><th>Skor</th><th>Verdict</th><th>Problems</th></tr></thead><tbody>${rows}</tbody></table>`;
    }
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Critic: ${esc(e.message)}</div>`;
  }
}
async function runCriticReport() {
  setStatus("Running render critic…");
  try {
    const res = await api("/api/tool", { method: "POST", body: JSON.stringify({ name: "selm.critic.report", args: {} }) });
    if (!res.ok) throw new Error(res.error || "Critic gagal");
    const c = res.result || {};
    toast(`Critic: ${c.verdict} · skor ${c.score} · ${(c.summary?.noRooms ?? 0)} ruang NO`, "ok");
    setStatus(`Critic: ${c.verdict} ${c.score}`);
    await loadCriticCard();
  } catch (e) {
    toast(`Critic: ${e.message}`, "err");
    setStatus("Critic gagal");
  }
}

async function loadLandingCard() {
  const host = $("m5-landing-summary");
  if (!host) return;
  try {
    const l = await api("/api/landing");
    if (!l.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc((l.errors || ["Landing gagal"]).join("; "))}</div>`;
      return;
    }
    const u = l.upgrades || {};
    const packs = u.packs || [];
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Total indikatif <b>${fmtIDR(u.quotedTotalIdr)}</b> · base ${fmtIDR(u.baseTotalIdr)} + upgrade ${fmtIDR(u.upgradesTotalIdr)} · hash ${esc(l.hash)}</div>
      <div class="b-item">${esc((l.materials || []).length)} material terpakai · ${esc(packs.length)} paket upgrade (${esc(packs.map((p) => p.name).join(", "))})</div>
    </div>`;
    const meta = $("landing-meta");
    if (meta) meta.textContent = `${fmtIDR(u.quotedTotalIdr)} · ${l.hash}`;
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Landing: ${esc(e.message)}</div>`;
  }
}
async function buildLandingPage() {
  setStatus("Building landing page…");
  try {
    const res = await api("/api/tool", { method: "POST", body: JSON.stringify({ name: "selm.landing.build", args: {} }) });
    if (!res.ok) throw new Error(res.error || "Gagal build landing");
    const l = res.result || {};
    toast(`Landing siap: ${fmtIDR(l.upgrades?.quotedTotalIdr)} · hash ${l.hash}`, "ok");
    setStatus(`Landing: ${l.hash}`);
    await loadLandingCard();
  } catch (e) {
    toast(`Landing: ${e.message}`, "err");
    setStatus("Landing gagal");
  }
}

async function loadBriefingCard() {
  const host = $("m5-briefing-summary");
  if (!host) return;
  try {
    const b = await api("/api/briefing");
    if (!b.ok) {
      host.innerHTML = `<div class="hint stress-fail">${esc((b.errors || ["Briefing gagal"]).join("; "))}</div>`;
      return;
    }
    const gp = b.gatePass || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Durasi <b>${esc(b.durationSec)} dtk</b> · ${esc((b.scenes || []).length)} scene × ${esc(b.sceneSeconds)} dtk · hash ${esc(b.hash)}</div>
      <div class="b-item">Gate pass ${esc(gp.ref || "—")} · akses hari ${esc(gp.access?.startDay ?? "—")}–${esc(gp.access?.endDay ?? "—")} · lift hari ${esc(gp.lift?.startDay ?? "—")}–${esc(gp.lift?.endDay ?? "—")}</div>
      <div class="b-item">${esc((b.warnings || []).length)} catatan (${esc((b.verifyWarnings || []).length)} warning verify + catatan jujur)</div>
    </div>`;
    const meta = $("briefing-meta");
    if (meta) meta.textContent = `${b.durationSec} dtk · ${b.hash}`;
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Briefing: ${esc(e.message)}</div>`;
  }
}
async function buildBriefing() {
  setStatus("Building driver briefing…");
  try {
    const res = await api("/api/tool", { method: "POST", body: JSON.stringify({ name: "selm.briefing.build", args: {} }) });
    if (!res.ok) throw new Error(res.error || "Gagal build briefing");
    const b = res.result || {};
    toast(`Driver briefing siap: ${b.durationSec} dtk · ${(b.scenes || []).length} scene · hash ${b.hash}`, "ok");
    setStatus(`Briefing: ${b.hash}`);
    await loadBriefingCard();
  } catch (e) {
    toast(`Briefing: ${e.message}`, "err");
    setStatus("Briefing gagal");
  }
}

async function loadBidCard() {
  const host = $("m5-bid-summary");
  if (!host) return;
  try {
    const b = await api("/api/bid");
    const h = b.headline || {};
    const t = b.totals || {};
    host.innerHTML = `<div class="m5-basis-list">
      <div class="b-item">Bid price <b>${fmtIDR(h.bidPrice)}</b> · ${fmtIDR(h.perM2)} / m² · project cost ${fmtIDR(t.projectCost)} (margin ${t.marginPct}% = ${fmtIDR(t.margin)})</div>
      <div class="b-item">Dengan opsi: ${fmtIDR(t.bidPriceWithOptions)} · ${b.programme?.activities ?? 0} aktivitas · hash ${esc(b.hash)}</div>
    </div>`;
    const meta = $("bid-meta");
    if (meta) meta.textContent = `${fmtIDR(h.bidPrice)} · ${fmtIDR(h.perM2)}/m²`;
    const optHost = $("m5-bid-options");
    if (optHost) {
      const opts = b.options || [];
      optHost.innerHTML = opts.length ? `<div class="panel-title" style="margin-top:10px">Options / allowance <span>${opts.length}</span></div>` + opts.map((o) => `<label class="b-item"><input type="checkbox" class="bid-opt-toggle" data-bid-id="${esc(o.id)}" data-bid-name="${esc(o.name)}" data-bid-cost="${Number(o.costIdr) || 0}" ${o.included ? "checked" : ""}> ${esc(o.name)} — ${fmtIDR(o.costIdr)}</label>`).join("") : `<div class="hint">Belum ada opsi — tambah via POST /api/bid/option atau tool selm.bid.build.</div>`;
    }
  } catch (e) {
    host.innerHTML = `<div class="hint stress-fail">Bid: ${esc(e.message)}</div>`;
  }
}
async function toggleBidOption(input) {
  try {
    const res = await api("/api/bid/option", {
      method: "POST",
      body: JSON.stringify({
        id: input.dataset.bidId,
        name: input.dataset.bidName,
        costIdr: Number(input.dataset.bidCost) || 0,
        included: Boolean(input.checked),
      }),
    });
    if (!res.ok) throw new Error(res.error || "Gagal update opsi");
    await loadBidCard();
  } catch (e) {
    toast(`Bid option: ${e.message}`, "err");
  }
}
async function buildBidDeck() {
  setStatus("Building bid deck…");
  try {
    const res = await api("/api/tool", { method: "POST", body: JSON.stringify({ name: "selm.bid.deck", args: {} }) });
    if (!res.ok) throw new Error(res.error || "Gagal build deck");
    toast(`Bid deck siap: ${res.result.htmlLength} byte · hash ${res.result.hash}`, "ok");
    setStatus(`Bid deck: ${res.result.hash}`);
    await loadBidCard();
  } catch (e) {
    toast(`Bid deck: ${e.message}`, "err");
    setStatus("Bid deck gagal");
  }
}

function updateModel5DDayUI() {
  if (!state.schedule) return;
  renderKpis();
  renderRightPanel();
  if (state.m5Tab === "drawings") renderDrawingsProgress();
  if (state.m5Tab === "programme") updateModel5DProgrammeDay();
  if (state.m5Tab === "cashflow") renderCashflowView();
  if (state.m5Tab === "model") draw3D();
}

function pushUndo(entry) {
  state.undoStack.push(entry);
  if (state.undoStack.length > 50) state.undoStack.shift();
  updateUndoUI();
}

function updateUndoUI() {
  const btn = $("m5-undo");
  if (!btn) return;
  const n = state.undoStack.length;
  btn.disabled = n === 0;
  const count = $("m5-undo-count");
  if (count) count.textContent = n ? `(${n})` : "";
}

async function undoLast() {
  const entry = state.undoStack.pop();
  if (!entry) return;
  updateUndoUI();
  try {
    if (entry.kind === "rates") {
      state.rates = { ...entry.rates };
      syncRateSliders();
      await applyRates({ skipUndo: true });
    } else if (entry.kind === "params") {
      state.params = { ...entry.params };
      syncParamControls();
      await applyParams({ manual: false, skipUndo: true });
    } else if (entry.kind === "element") {
      const res = await api("/api/element/update", { method: "POST", body: JSON.stringify({ id: entry.id, material: entry.material, phase: entry.phase, params: entry.params }) });
      if (!res.ok) throw new Error(res.error || "Undo failed");
      await refreshState();
    } else if (entry.kind === "schedule") {
      const res = await api("/api/schedule/update", { method: "POST", body: JSON.stringify({ id: entry.id, startDay: entry.startDay, endDay: entry.endDay }) });
      if (!res.ok) throw new Error(res.error || "Undo failed");
      await refreshState();
    } else if (entry.kind === "onCosts") {
      state.onCosts = { ...entry.onCosts };
      renderModel5D();
    }
    toast("Undo ✓", "ok");
  } catch (e) { toast(`Undo: ${e.message}`, "err"); }
}

async function loadShares() {
  const host = $("share-list");
  if (!host) return;
  try {
    const res = await api("/api/shares");
    const shares = res.shares || [];
    host.innerHTML = shares.length
      ? shares.map((s) => `<div class="share-row" data-share-row="${esc(s.id)}"><span>${esc(s.title || s.projectName)}</span><span class="muted">${esc(s.id)}</span><span class="spacer"></span><a href="/s/${esc(s.id)}" target="_blank" rel="noopener">Open ↗</a><button class="btn ghost small" data-share-delete="${esc(s.id)}">Delete</button></div>`).join("")
      : `<div class="muted">Belum ada share.</div>`;
  } catch (e) {
    host.innerHTML = `<div class="muted">Share list: ${esc(e.message)}</div>`;
  }
}

async function createShare() {
  const out = $("share-result");
  try {
    const res = await api("/api/share", { method: "POST", body: JSON.stringify({ title: state.data?.project || "" }) });
    if (!res.ok) throw new Error(res.error || "Share failed");
    const abs = res.absoluteUrl || `${location.origin}${res.url}`;
    if (out) out.innerHTML = `<code data-share-url="${esc(res.url)}">${esc(abs)}</code><button class="btn ghost small" data-share-copy="${esc(abs)}">Copy</button><a href="${esc(res.url)}" target="_blank" rel="noopener">Open ↗</a>`;
    toast(`Share ready: ${res.url}`, "ok");
    loadShares();
  } catch (e) { toast(`Share: ${e.message}`, "err"); }
}

async function deleteShare(id) {
  try {
    const res = await api(`/api/share/${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) throw new Error(res.error || "Delete failed");
    toast(`Share ${id} dihapus`, "ok");
    loadShares();
  } catch (e) { toast(`Share: ${e.message}`, "err"); }
}

function saveCopy() {
  const payload = {
    project: state.data?.project || "SELM Project",
    savedAt: new Date().toISOString(),
    params: state.params,
    rates: state.rates,
    onCosts: state.onCosts,
    design: state.design,
    schedule: state.schedule,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `selm-5d-copy-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast("Project copy downloaded ✓", "ok");
}

async function resetAll() {
  const btn = $("m5-reset-all");
  if (!state.resetArmed) {
    state.resetArmed = true;
    if (btn) btn.textContent = "Confirm reset?";
    clearTimeout(state.resetTimer);
    state.resetTimer = setTimeout(() => { state.resetArmed = false; if (btn) btn.textContent = "Reset all"; }, 3000);
    return;
  }
  state.resetArmed = false;
  clearTimeout(state.resetTimer);
  if (btn) btn.textContent = "Reset all";
  try {
    await api("/api/reset", { method: "POST" });
    const defaults = state.defaultParams || state.data?.defaults?.params;
    if (defaults) await api("/api/parametric", { method: "POST", body: JSON.stringify(defaults) });
    state.undoStack = [];
    state.baseline = null;
    state.packagesVisible = {};
    state.packageSolo = null;
    state.onCosts = { prelims: 10, overheads: 5, risk: 4 };
    state.dayAtEnd = true;
    await refreshState();
    toast("Project reset to default parametric design", "ok");
  } catch (e) { toast(`Reset: ${e.message}`, "err"); }
}

function initModel5D() {
  $("m5-tabs").addEventListener("click", (e) => {
    const b = e.target.closest?.("button[data-m5]");
    if (!b) return;
    state.m5Tab = b.dataset.m5;
    renderModel5DView();
  });
  const treeHost = $("m5-tree");
  if (treeHost) treeHost.addEventListener("click", (e) => {
    const toggle = e.target.closest?.("[data-tree-toggle]");
    if (toggle) { e.stopPropagation(); toggleTreeLayer(toggle.dataset.treeToggle); return; }
    if (e.target.closest?.("[data-open-sheet],[data-open-costplan]")) return;
    const group = e.target.closest?.("[data-tree-group]");
    if (group) {
      const layer = group.dataset.treeGroup;
      if (treeCollapsed.has(layer)) treeCollapsed.delete(layer); else treeCollapsed.add(layer);
      if (state.featureTreeData) drawFeatureTree(state.featureTreeData);
      return;
    }
    const row = e.target.closest?.("[data-tree-element]");
    if (row) {
      selectElement(row.dataset.treeElement);
      if (state.featureTreeData) drawFeatureTree(state.featureTreeData);
    }
  });
  const treeSearch = $("m5-tree-search");
  if (treeSearch) treeSearch.addEventListener("input", () => {
    if (state.featureTreeData) drawFeatureTree(state.featureTreeData);
    else renderFeatureTree();
  });
  $("m5-package-list").addEventListener("change", (e) => {
    const cb = e.target.closest?.("[data-pkg-toggle]");
    if (!cb) return;
    state.packagesVisible[cb.dataset.pkgToggle] = cb.checked;
    if (state.packageSolo === cb.dataset.pkgToggle && !cb.checked) state.packageSolo = null;
    renderModel5D();
    applyPlanProgress();
    draw3D();
  });
  $("m5-package-list").addEventListener("click", (e) => {
    const solo = e.target.closest?.("[data-pkg-solo]");
    if (!solo) return;
    e.stopPropagation();
    const id = solo.dataset.pkgSolo;
    state.packageSolo = state.packageSolo === id ? null : id;
    renderModel5D();
    applyPlanProgress();
    draw3D();
  });
  $("m5-pkg-all").addEventListener("click", () => {
    state.packageSolo = null;
    for (const p of PACKAGES) state.packagesVisible[p.id] = true;
    renderModel5D(); applyPlanProgress(); draw3D();
  });
  $("m5-pkg-none").addEventListener("click", () => {
    state.packageSolo = null;
    for (const p of PACKAGES) state.packagesVisible[p.id] = false;
    renderModel5D(); applyPlanProgress(); draw3D();
  });
  $("m5-pkg-mep").addEventListener("click", () => {
    state.packageSolo = null;
    for (const p of PACKAGES) state.packagesVisible[p.id] = p.mep;
    renderModel5D(); applyPlanProgress(); draw3D();
  });
  $("m5-level").addEventListener("change", (e) => { state.levelFilter = e.target.value; draw3D(); });
  $("m5-services").addEventListener("click", (e) => {
    state.showServices = !state.showServices;
    e.currentTarget.classList.toggle("active", state.showServices);
    const hasServices = (state.design?.elements || []).some((el) => el.type === "mep" || String(el.layer || "").startsWith("M-"));
    if (state.showServices && !hasServices) toast("No MEP/services elements in this model (gap)", "err");
    draw3D();
  });
  $("m5-xray").addEventListener("click", (e) => {
    state.xrayServices = !state.xrayServices;
    e.currentTarget.classList.toggle("active", state.xrayServices);
    draw3D();
  });
  const setExplode = (v) => {
    state.explode = v;
    const slider = $("explode");
    if (slider) { slider.value = v; setRangeFill(slider); }
    const val = $("explode-val");
    if (val) val.textContent = `${Math.round(v * 100)}%`;
    draw3D();
  };
  $("m5-explode").addEventListener("click", () => setExplode(state.explode > 0.1 ? 0 : 0.45));
  $("m5-expand").addEventListener("click", () => setExplode(state.explode > 0.9 ? 0 : 1));
  $("m5-top").addEventListener("click", () => setCamera("top"));
  $("m5-street").addEventListener("click", () => setCamera("street"));
  $("m5-home").addEventListener("click", () => setCamera("home"));
  $("m5-context").addEventListener("click", (e) => {
    state.context = !state.context;
    e.currentTarget.classList.toggle("active", state.context);
    draw3D();
  });
  $("m5-live").addEventListener("click", (e) => {
    state.highlightLive = !state.highlightLive;
    e.currentTarget.classList.toggle("active", state.highlightLive);
    draw3D();
  });
  $("m5-daynight").addEventListener("click", (e) => {
    const night = state.hour < 18;
    state.hour = night ? 20.5 : 12;
    e.currentTarget.textContent = night ? "Night" : "Day";
    e.currentTarget.classList.toggle("active", night);
    syncCameraUI();
    draw3D();
  });
  $("m5-sheet-tabs").addEventListener("click", (e) => {
    const b = e.target.closest?.("[data-sheet]");
    if (!b) return;
    state.sheetId = b.dataset.sheet;
    state.sheetLoaded = null;
    renderDrawings();
  });
  $("m5-sheet-full").addEventListener("click", () => window.open(`/api/export/sheet-${encodeURIComponent(state.sheetId)}.svg`, "_blank"));
  for (const b of $$("[data-sheet-review]")) {
    b.addEventListener("click", async () => {
      const status = b.dataset.sheetReview;
      try {
        const res = await api("/api/sheets/review", { method: "POST", body: JSON.stringify({ id: state.sheetId, status }) });
        if (!res.ok) throw new Error(res.error || "Review failed");
        state.sheetReview = normalizeReview(res.review);
        renderDrawings();
        toast(`Sheet ${state.sheetId}: ${status}`, "ok");
      } catch (e) { toast(`Review: ${e.message}`, "err"); }
    });
  }
  $("m5-gantt").addEventListener("pointerdown", (e) => {
    const bar = e.target.closest?.("[data-gantt-bar]");
    if (!bar || state.baselineMode === "baseline") return;
    e.preventDefault();
    const id = bar.dataset.ganttBar;
    const row = bar.closest(".m5-gantt-row");
    const track = bar.closest(".m5-gantt-track");
    const startDay = Number(row.dataset.start), endDay = Number(row.dataset.end);
    const dur = state.schedule.durationDays;
    const rect = track.getBoundingClientRect();
    const startX = e.clientX;
    const span = Math.max(1, endDay - startDay);
    let newStart = startDay;
    const move = (ev) => {
      const delta = Math.round(((ev.clientX - startX) / Math.max(1, rect.width)) * dur);
      newStart = Math.max(0, Math.min(dur - span, startDay + delta));
      bar.style.left = `${(newStart / dur) * 100}%`;
    };
    const up = async () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      if (newStart === startDay) return;
      await updateScheduleActivity(id, newStart, newStart + span);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
  $("m5-gantt").addEventListener("click", (e) => {
    const row = e.target.closest?.(".m5-gantt-row");
    if (!row) return;
    const id = row.dataset.m5Gantt;
    if (id) selectElement(id);
  });
  $("m5-costplan-rates").addEventListener("change", (e) => {
    const inp = e.target.closest?.("[data-m5-rate]");
    if (!inp) return;
    state.rates[inp.dataset.m5Rate] = Number(inp.value) || 0;
    applyRates();
  });
  $("m5-oncosts").addEventListener("change", (e) => {
    const inp = e.target.closest?.("[data-m5-oncost]");
    if (!inp) return;
    pushUndo({ kind: "onCosts", onCosts: { ...state.onCosts } });
    state.onCosts[inp.dataset.m5Oncost] = Number(inp.value) || 0;
    renderModel5D();
  });
  $("m5-costplan-reset").addEventListener("click", resetRates);
  for (const b of $$("[data-m5-bmode]")) {
    b.addEventListener("click", () => {
      state.baselineMode = b.dataset.m5Bmode === "baseline" ? "baseline" : "current";
      renderProgramme();
      renderCashflowView();
      renderKpis();
      renderRightPanel();
      if (state.m5Tab === "model") draw3D();
    });
  }
  $("m5-baseline-capture")?.addEventListener("click", async () => {
    try {
      const res = await api("/api/baseline", { method: "POST" });
      if (!res.ok) throw new Error(res.error || "Capture failed");
      state.baseline = res.baseline;
      await refreshState();
      renderModel5D();
      toast("Baseline captured", "ok");
    } catch (e) { toast(`Baseline: ${e.message}`, "err"); }
  });
  $("m5-baseline-reset")?.addEventListener("click", async () => {
    try {
      const res = await api("/api/baseline/reset", { method: "POST" });
      if (!res.ok) throw new Error(res.error || "Reset failed");
      state.baseline = null;
      await refreshState();
      renderModel5D();
      toast("Baseline reset to current schedule", "ok");
    } catch (e) { toast(`Baseline: ${e.message}`, "err"); }
  });
  for (const b of $$("[data-m5-cpmode]")) {
    b.addEventListener("click", () => {
      state.costPlanMode = b.dataset.m5Cpmode === "nrm1" ? "nrm1" : "package";
      renderCostPlan();
    });
  }
  $("m5-share")?.addEventListener("click", createShare);
  $("btn-share-create")?.addEventListener("click", createShare);
  $("share-list")?.addEventListener("click", (e) => {
    const del = e.target.closest?.("[data-share-delete]");
    if (del) deleteShare(del.dataset.shareDelete);
  });
  $("share-result")?.addEventListener("click", async (e) => {
    const cp = e.target.closest?.("[data-share-copy]");
    if (!cp) return;
    const text = cp.dataset.shareCopy;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else window.prompt("Copy share URL", text);
      toast("Share URL disalin ✓", "ok");
    } catch { window.prompt("Copy share URL", text); }
  });
  $("m5-save-copy").addEventListener("click", saveCopy);
  $("m5-undo").addEventListener("click", undoLast);
  $("m5-reset-all").addEventListener("click", resetAll);
  $("m5-selected").addEventListener("click", (e) => { if (e.target.closest?.("#m5-sel-clear")) selectElement(null); });
  $("m5-minus7").addEventListener("click", () => applyDay(state.day - 7));
  $("m5-plus7").addEventListener("click", () => applyDay(state.day + 7));
  $("m5-full").addEventListener("click", () => applyDay(state.schedule?.durationDays || 0));
  $("m5-speed").addEventListener("change", (e) => { state.playSpeed = Number(e.target.value) || 1; });
  document.addEventListener("click", (e) => {
    const sh = e.target.closest?.("[data-open-sheet]");
    if (sh) { openSheetRef(sh.dataset.openSheet); return; }
    const cp = e.target.closest?.("[data-open-costplan]");
    if (cp) openCostPlanRef();
  });
}

/* ---------- Data loading ---------- */
async function loadSvg(view) {
  const host = $("plan-view");
  const empty = $("onboarding-empty");
  try {
    const res = await fetch(`/api/export/${view}.svg?t=${Date.now()}`);
    const svg = await res.text();
    host.innerHTML = svg;
    if (empty) host.appendChild(empty);
    applyPlanProgress();
    renderOnboardingEmpty();
  } catch (e) {
    host.innerHTML = `<div class="hint">Gagal memuat render: ${esc(e.message)}</div>`;
    if (empty) host.appendChild(empty);
    renderOnboardingEmpty();
  }
}

async function refreshState() {
  const seq = ++state.refreshSeq;
  const data = await api("/api/state");
  if (seq !== state.refreshSeq) return;
  state.data = data;
  state.schedule = data.schedule;
  state.params = { ...data.params };
  state.rates = { ...data.rates };
  state.lastAppliedRates = { ...data.rates };
  state.lastAppliedParams = { ...data.params };
  state.sheetReview = normalizeReview(data.sheetReview);
  state.externalActivities = data.externalActivities || [];
  if (data.baseline?.activities) {
    state.baseline = data.baseline;
  } else if (!state.baseline && data.schedule?.elements?.length) {
    state.baseline = {
      capturedAt: new Date().toISOString(),
      startDate: data.schedule.startDate,
      durationDays: data.schedule.durationDays,
      totalCost: data.schedule.totalCost,
      rates: { ...data.rates },
      activities: Object.fromEntries(data.schedule.elements.map((e) => [e.id, { startDay: e.startDay, endDay: e.endDay, cost: e.cost }])),
    };
  }
  if (!state.defaultParams) state.defaultParams = { ...(data.defaults?.params || data.params) };
  if (!state.defaultRates) state.defaultRates = { ...(data.defaults?.rates || data.rates) };
  const dur = data.schedule?.durationDays || 0;
  if (state.day === undefined || state.dayAtEnd) state.day = dur;
  else state.day = Math.min(state.day, dur);
  state.dayAtEnd = state.day >= dur;
  updatePills(data);
  updateStats(data);
  updateNanoInfo(data);
  renderFiles(data);
  loadShares();
  renderConcepts(data.artifacts?.concepts?.variants || []);
  const design = await api("/api/design");
  if (seq !== state.refreshSeq) return;
  state.design = design;
  for (const layer of Object.keys(design.layers || {})) if (!(layer in state.layersVisible)) state.layersVisible[layer] = true;
  if (state.selectedId && !design.elements.some((e) => e.id === state.selectedId)) state.selectedId = null;
  if (state.isolatedId && !design.elements.some((e) => e.id === state.isolatedId)) state.isolatedId = null;
  setDesign3D(design, state.schedule);
  buildParamControls();
  buildRateSliders();
  renderRibbons();
  syncParamControls();
  syncRateSliders();
  renderLayerList();
  renderInspector();
  renderLegend();
  updateTimeUI();
  updateCostUI();
  await loadSvg(state.view);
  if (seq !== state.refreshSeq) return;
  applyPlanProgress();
  if (state.onboardingOpen) renderOnboarding();
  await loadScheduleData();
  if (state.activeTab === "model5d") renderModel5D();
}

async function runTool(name, args = {}) {
  setStatus(`Running ${name}…`);
  try {
    const res = await api("/api/tool", { method: "POST", body: JSON.stringify({ name, args }) });
    if (!res.ok) throw new Error(res.error || "Tool failed");
    toast(`${name} ✓`, "ok");
    setStatus(`${name} done`);
    await refreshState();
    return res.result;
  } catch (e) {
    toast(`${name}: ${e.message}`, "err");
    setStatus(`${name} failed`);
    return null;
  }
}

/* ---------- Agent timeline / chat / nano (existing) ---------- */
function resetTimeline() {
  state.timeline = { tasks: new Map(), order: [] };
  renderTimeline();
}
function upsertTask(t) {
  if (!state.timeline.tasks.has(t.id)) state.timeline.order.push(t.id);
  state.timeline.tasks.set(t.id, { ...(state.timeline.tasks.get(t.id) || {}), ...t });
  renderTimeline();
}
function renderTimeline() {
  const el = $("timeline");
  const tasks = state.timeline.order.map((id) => state.timeline.tasks.get(id));
  if (!tasks.length) {
    el.innerHTML = '<div class="hint">Belum ada task. Jalankan perintah di chat.</div>';
    $("timeline-meta").textContent = "";
    return;
  }
  const starts = tasks.map((t) => t.startedAt).filter((v) => Number.isFinite(v));
  const ends = tasks.map((t) => t.endedAt || (t.status === "running" ? Date.now() : t.startedAt)).filter((v) => Number.isFinite(v));
  const min = starts.length ? Math.min(...starts) : Date.now();
  const max = Math.max(...(ends.length ? ends : [min + 1]), min + 1);
  const total = Math.max(1, max - min);
  el.innerHTML = tasks.map((t) => {
    const s = t.startedAt || min;
    const e = t.endedAt || (t.status === "running" ? Date.now() : s);
    const left = Math.max(0, ((s - min) / total) * 100).toFixed(1);
    const width = Math.max(1.5, ((e - s) / total) * 100).toFixed(1);
    const ms = t.ms ?? (t.endedAt && t.startedAt ? t.endedAt - t.startedAt : null);
    return `<div class="tl-row"><div class="tl-label">${esc(t.label || t.tool)}<small>${esc(t.tool)}</small></div><div class="tl-track"><div class="tl-bar ${t.status || ""}" style="left:${left}%;width:${width}%"></div></div><div class="tl-ms">${ms != null ? ms + "ms" : ""}</div></div>`;
  }).join("");
  $("timeline-meta").textContent = `${tasks.length} tasks · ${(total / 1000).toFixed(2)}s span`;
}
function addMsg(role, html) {
  const log = $("chat-log");
  const div = document.createElement("div");
  div.className = `msg ${role}`;
  div.innerHTML = html;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
async function runAgent(text) {
  if (!text.trim()) return;
  addMsg("user", esc(text));
  resetTimeline();
  setStatus("Agent running…");
  try {
    const res = await api("/api/agent/run", { method: "POST", body: JSON.stringify({ text }) });
    const done = res.tasks.filter((t) => t.status === "done").length;
    const errs = res.tasks.filter((t) => t.status === "error");
    const lines = [
      `<div class="m-title">${res.ok ? "✓ Selesai" : "⚠ Selesai dengan catatan"}</div>`,
      `${done}/${res.tasks.length} task selesai · ${res.summary.elements} elemen · ${res.summary.floorAreaM2} m² · ${res.summary.solids} solids`,
      `Verifikasi: ${res.report.ok ? "OK" : res.report.errors.length + " error"} · ${res.report.warnings.length} warning`,
      res.artifacts.length ? `Artifacts: ${res.artifacts.join(", ")}` : "",
      errs.length ? `<div class="m-meta">Error: ${errs.map((e) => esc(e.tool + " → " + e.error)).join("; ")}</div>` : "",
    ].filter(Boolean);
    addMsg("bot", lines.join("<br>"));
    for (const t of res.tasks) {
      upsertTask({ id: t.id, tool: t.tool, label: t.label, status: t.status, startedAt: t.startedAt, endedAt: t.endedAt, ms: t.ms });
    }
    await refreshState();
    setStatus(res.ok ? "Agent done" : "Agent done with notes");
  } catch (e) {
    addMsg("bot", `<div class="m-title">Error</div>${esc(e.message)}`);
    toast(e.message, "err");
    setStatus("Agent failed");
  }
}
const QUICK_PROMPTS = [
  "Buat rumah 2 kamar 10x8 meter dengan atap gable, jalan 6m, tangga, kolom, furnitur, analisis cahaya matahari, render, konsep, animasi, export dxf",
  "Buat rumah 3 kamar 12x9 meter dengan atap hip dan analisis cahaya",
  "Render plan dan export dxf",
  "Generate desain dengan SELM-Nano lalu verifikasi",
  "Kirim ke SketchUp",
  "CleanUp dan verifikasi",
];
function initChat() {
  $("quick-prompts").innerHTML = QUICK_PROMPTS.map((p) => `<button class="chip" type="button">${esc(p)}</button>`).join("");
  $("quick-prompts").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
    $("chat-input").value = b.textContent;
    $("chat-form").requestSubmit();
  }));
  $("chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const text = $("chat-input").value;
    $("chat-input").value = "";
    runAgent(text);
  });
}
const NANO_COMMANDS = ["PROJECT", "UNITS", "MATERIAL", "ROOM", "WALL", "DOOR", "WINDOW", "AUTOWALL", "COLUMN", "BEAM", "STAIR", "ROOF", "ROAD", "ASSET", "LABEL", "POLYLINE", "SUNLIGHT", "CLEANUP"];
async function runNano() {
  const command = $("nano-command").value;
  const lines = $("nano-lines").value || 8;
  const seed = $("nano-seed").value || 7;
  setStatus("SELM-Nano generating…");
  $("nano-output").textContent = "…";
  try {
    const res = await api(`/api/nano/generate?command=${encodeURIComponent(command)}&lines=${lines}&seed=${seed}`);
    state.nanoDsl = res.text;
    $("nano-output").textContent = res.text;
    $("nano-meta").textContent = `valid ${(res.validRate * 100).toFixed(0)}% · nano ${(res.nanoRate * 100).toFixed(0)}% · ${res.compile.errors.length} compile errors`;
    $("btn-nano-apply").disabled = !res.ok;
    $("btn-nano-copy").disabled = false;
    toast(res.ok ? "SELM-Nano generated valid DSL ✓" : "Generated DSL has compile errors", res.ok ? "ok" : "err");
    setStatus("SELM-Nano done");
  } catch (e) {
    $("nano-output").textContent = `Error: ${e.message}`;
    toast(e.message, "err");
    setStatus("SELM-Nano failed");
  }
}
function initNano() {
  const sel = $("nano-command");
  for (const c of NANO_COMMANDS) {
    const o = document.createElement("option");
    o.value = c; o.textContent = c;
    sel.appendChild(o);
  }
  $("btn-nano-gen").addEventListener("click", runNano);
  $("btn-nano-copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(state.nanoDsl); toast("DSL copied", "ok"); } catch { toast("Clipboard unavailable", "err"); }
  });
  $("btn-nano-apply").addEventListener("click", async () => {
    try {
      const res = await api("/api/nano/apply", { method: "POST", body: JSON.stringify({ dsl: state.nanoDsl }) });
      if (!res.ok) throw new Error((res.errors || []).join("; ") || "Compile failed");
      toast("Applied to design ✓", "ok");
      await refreshState();
    } catch (e) { toast(e.message, "err"); }
  });
}
function initEvents() {
  try {
    const es = new EventSource("/api/events");
    es.onmessage = (ev) => {
      let msg;
      try { msg = JSON.parse(ev.data); } catch { return; }
      if (msg.type === "agent:plan") {
        resetTimeline();
        for (const t of msg.plan.tasks) upsertTask({ id: t.id, tool: t.tool, label: t.label, status: "pending" });
      } else if (msg.type === "task:start") {
        upsertTask({ ...msg.task, status: "running", startedAt: msg.task.startedAt || Date.now() });
      } else if (msg.type === "task:done") {
        upsertTask({ ...msg.task, status: "done", endedAt: Date.now() });
      } else if (msg.type === "task:error") {
        upsertTask({ ...msg.task, status: "error", endedAt: Date.now() });
      } else if (msg.type === "task:skip") {
        upsertTask({ ...msg.task, status: "skipped" });
      }
    };
    es.onerror = () => { /* browser auto-reconnects */ };
  } catch { /* SSE unsupported */ }
}
function initButtons() {
  $("btn-verify").addEventListener("click", () => runTool("selm.design.verify", {}));
  $("btn-dxf").addEventListener("click", () => runTool("selm.export.dxf", {}));
  $("btn-sync").addEventListener("click", async () => {
    const res = await runTool("selm.sketchup.sync", { clear: true });
    if (!res) toast("SketchUp offline — buka SketchUp 2026 dan pastikan ekstensi SELM aktif", "err");
  });
  $("btn-render").addEventListener("click", () => runTool("selm.render.svg", { view: "plan" }));
  $("btn-concept").addEventListener("click", () => runTool("selm.concept.generate", { count: 3 }));
  $("btn-animate").addEventListener("click", async () => {
    const res = await runTool("selm.animate.generate", { duration: 8, fps: 24 });
    if (res?.ok) window.open("/api/export/animation.html", "_blank");
  });
  $("btn-refresh-files").addEventListener("click", refreshState);
  $("canvas-view").querySelectorAll("button").forEach((b) => b.addEventListener("click", async () => {
    state.view = b.dataset.view;
    $("canvas-view").querySelectorAll("button").forEach((x) => x.classList.toggle("active", x === b));
    await loadSvg(state.view);
  }));
  document.querySelectorAll("#tabs button").forEach((b) => b.addEventListener("click", () => switchTab(b.dataset.tab)));
}

async function boot() {
  renderModules();
  initChat();
  initNano();
  init3D();
  initEvents();
  initButtons();
  initDeck();
  initScrubbers();
  initCamera();
  initPalette();
  initOnboarding();
  initKeyboard();
  initParamControls();
  initRateControls();
  initInspector();
  initLayers();
  initPlanInteraction();
  initScheduleTab();
  initModel5D();
  initRangeFills();
  try {
    await refreshState();
    await loadOnboardingData();
    const saved = onboardingReadState();
    const show = onboardingShouldShow(saved);
    state.onboardingState = show ? onboardingWriteState(onboardingStart(saved)) : saved;
    state.onboardingOpen = show;
    renderOnboarding();
    setStatus("Ready");
  } catch (e) {
    toast(`Gagal memuat state: ${e.message}`, "err");
  }
}

boot();
