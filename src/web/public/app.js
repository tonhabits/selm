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
  if (name === "view3d") requestAnimationFrame(() => draw3D());
  if (name === "schedule") loadScheduleData();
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
async function applyParams({ manual = false } = {}) {
  clearTimeout(state.paramTimer);
  state.paramDirty = false;
  $("btn-param-apply").classList.remove("active");
  setStatus("Parametric rebuild…");
  try {
    const res = await api("/api/parametric", { method: "POST", body: JSON.stringify(state.params) });
    if (!res.ok) throw new Error(res.error || "Parametric failed");
    state.params = { ...res.result.params };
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
async function applyRates() {
  clearTimeout(state.rateTimer);
  try {
    const res = await api("/api/rates", { method: "POST", body: JSON.stringify({ rates: state.rates }) });
    if (!res.ok) throw new Error(res.error || "Rates failed");
    state.rates = { ...res.result.rates };
    state.schedule = res.schedule;
    updateCostUI();
    updateTimeUI();
    loadScheduleData();
    setStatus(`5D cost: ${fmtIDR(res.result.totalCost)}`);
  } catch (e) { toast(e.message, "err"); }
}
function resetRates() {
  if (!state.defaultRates) return;
  state.rates = { ...state.defaultRates };
  syncRateSliders();
  applyRates();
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
        <span class="meta-chip">${(el.solids || []).length} solids</span>
      </div>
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
  if (id) openDeckSection("inspect");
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
        layer: el.layer || "0",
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
  const c = view3d.canvas;
  if (!c) return;
  const dpr = window.devicePixelRatio || 1;
  const W = c.clientWidth, H = c.clientHeight;
  if (!W || !H) return;
  if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
  }
  const ctx = view3d.ctx;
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
    let alpha = 1;
    let ghost = false;
    if (s.hasSchedule) {
      if (d < s.startDay) {
        if (!state.ghostFuture) continue;
        alpha = 0.09;
        ghost = true;
      } else if (d < s.endDay) {
        alpha = 0.82;
      }
    }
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
      faces.push({ projPts, depth, color: shadeTint(baseColor, light, sky.tint), opacity: (s.opacity ?? 1) * alpha, ghost, selected, id: s.id });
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
    ctx.strokeStyle = f.selected ? "rgba(76,194,255,.95)" : (f.ghost ? "rgba(76,194,255,.12)" : "rgba(11,15,20,.55)");
    ctx.lineWidth = f.selected ? 1.6 : 0.6;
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
  view3d.pickFaces = [...ghostPick, ...pickFaces];
  const activePhase = [...phases].reverse().find((p) => d >= p.start * dur) || phases[0];
  const sel = state.selectedId ? state.design?.elements.find((e) => e.id === state.selectedId) : null;
  const azDeg = Math.round(((az * 180 / Math.PI) % 360 + 360) % 360);
  $("view3d-hud").innerHTML = `${builtSolids}/${solids.length} solids built · ${faces.length} faces · az ${azDeg}° · el ${(el * 180 / Math.PI).toFixed(0)}° · zoom ${view3d.zoom.toFixed(2)}×`
    + (state.schedule ? `<br>Hari ${Math.round(d)}/${dur} · ${activePhase?.name || ""}` : "")
    + (sel ? `<br><span style="color:#4cc2ff">▸ ${esc(sel.name)}</span>` : "");
  syncCameraUI();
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
function pickElementAt(e) {
  const c = view3d.canvas;
  const rect = c.getBoundingClientRect();
  const x = e.clientX - rect.left, y = e.clientY - rect.top;
  const faces = view3d.pickFaces || [];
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
  dusk: { az: 35, el: 14, zoom: 1.05, hour: 18.2 },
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
  view3d.ctx = view3d.canvas.getContext("2d");
  const c = view3d.canvas;
  c.addEventListener("mousedown", (e) => {
    view3d.drag = { x: e.clientX, y: e.clientY, az: view3d.az, el: view3d.el, moved: false };
    view3d.paused = true;
  });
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
    if (!d.moved) pickElementAt(e);
    setTimeout(() => { view3d.paused = false; }, 900);
  });
  c.addEventListener("wheel", (e) => {
    e.preventDefault();
    view3d.zoom = Math.max(0.4, Math.min(3, view3d.zoom * (e.deltaY > 0 ? 0.92 : 1.08)));
  }, { passive: false });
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
    { group: "Navigasi", title: "Agent", hint: "4", run: () => switchTab("agent") },
    { group: "Navigasi", title: "SELM-Nano", hint: "5", run: () => switchTab("nano") },
    { group: "Navigasi", title: "Files & Exports", hint: "6", run: () => switchTab("files") },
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
      else if (state.selectedId) selectElement(null);
      return;
    }
    if (typing) return;
    if (e.code === "Space" && tag !== "button") { e.preventDefault(); togglePlay(); return; }
    if (["1", "2", "3", "4", "5", "6"].includes(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
      switchTab(["canvas", "view3d", "schedule", "agent", "nano", "files"][Number(e.key) - 1]);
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
  } catch (e) {
    if (state.activeTab === "schedule") $("sched-cards").innerHTML = `<div class="hint">Gagal memuat 4D/5D: ${esc(e.message)}</div>`;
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

/* ---------- Data loading ---------- */
async function loadSvg(view) {
  try {
    const res = await fetch(`/api/export/${view}.svg?t=${Date.now()}`);
    const svg = await res.text();
    $("plan-view").innerHTML = svg;
    applyPlanProgress();
  } catch (e) {
    $("plan-view").innerHTML = `<div class="hint">Gagal memuat render: ${esc(e.message)}</div>`;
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
  await loadScheduleData();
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
  initKeyboard();
  initParamControls();
  initRateControls();
  initInspector();
  initLayers();
  initPlanInteraction();
  initScheduleTab();
  initRangeFills();
  try {
    await refreshState();
    setStatus("Ready");
  } catch (e) {
    toast(`Gagal memuat state: ${e.message}`, "err");
  }
}

boot();
