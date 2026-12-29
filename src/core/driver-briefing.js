import { createHash } from "node:crypto";
import { addDays } from "./schedule.js";
import { buildEarnedValue } from "./earned-value.js";
import { buildTakeoff } from "./takeoff.js";
import { verifyDesign } from "./verify.js";
import { designSummary } from "./design-graph.js";
import { solidsBounds } from "./solids.js";

export const SCENE_SECONDS = 5;
export const BRIEFING_SCENES = ["site", "programme", "setup", "gate", "structure", "cost", "evm", "close"];

export const HONESTY_NOTES = [
  "Generator deterministik & statis: tanpa model video generatif, tanpa gambar AI.",
  "Tidak ada MP4 — keluaran HTML beranimasi + SRT; MP4 langkah manual di luar tool (mis. ffmpeg).",
  "Tidak ada TTS bawaan — narasi teks + SRT; tombol speechSynthesis opsional dan mati secara default.",
  "Peta = denah 2D SVG (bounds + temp works + fase), bukan render 3D/path tracer.",
  "Gate pass = kartu cetak informatif, bukan dokumen legal/izin kerja resmi.",
  "Briefing read-only: tidak mengubah design/schedule.",
];

const PPE = ["helmet", "vest", "boots", "glasses", "gloves"];

const PHASE_COLORS = {
  sitework: "#8b9bb0",
  structure: "#d29922",
  envelope: "#4cc2ff",
  fitout: "#3fb950",
};

function round0(v) {
  return Math.round(Number(v) || 0);
}

function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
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

function sha12(value) {
  return createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(value)).digest("hex").slice(0, 12);
}

function tempKindOf(item) {
  const kind = String(item?.kind || item?.params?.kind || "").toLowerCase();
  const layer = String(item?.layer || "").toUpperCase();
  const name = String(item?.name || "").toLowerCase();
  if (kind === "hoarding" || layer === "T-HOARD" || /hoard/.test(name)) return "hoarding";
  if (kind === "crane" || layer === "T-CRANE" || /crane/.test(name)) return "crane";
  if (kind === "scaffold" || layer === "T-SCAF" || /scaffold/.test(name)) return "scaffold";
  if (kind === "cabin" || layer === "T-CABIN" || /store|toilet|office|cabin/.test(name)) {
    const cabinKind = String(item?.params?.cabinKind || "").toLowerCase();
    if (cabinKind) return cabinKind;
    if (/toilet/.test(name)) return "toilet";
    if (/store/.test(name)) return "store";
    if (/office/.test(name)) return "office";
    return "cabin";
  }
  return kind || "temp";
}

function normalizeTemp(temp, schedule) {
  const schedEls = schedule?.elements || [];
  const list = Array.isArray(temp) && temp.length
    ? temp
    : schedEls.filter((e) => e.type === "temp");
  return list.map((item, i) => {
    const byId = schedEls.find((e) => e.id && item?.id && e.id === item.id);
    const byName = !byId ? schedEls.find((e) => e.type === "temp" && item?.name && e.name === item.name) : null;
    const se = byId || byName || {};
    const startDay = Number.isFinite(Number(item?.startDay)) ? Number(item.startDay) : (Number.isFinite(Number(se.startDay)) ? Number(se.startDay) : null);
    const endDay = Number.isFinite(Number(item?.endDay)) ? Number(item.endDay) : (Number.isFinite(Number(se.endDay)) ? Number(se.endDay) : null);
    const cost = round0(Number.isFinite(Number(item?.cost)) ? Number(item.cost) : se.cost);
    return {
      id: String(item?.id || se.id || `temp_${i + 1}`),
      name: String(item?.name || se.name || `Temp ${i + 1}`),
      kind: tempKindOf(item),
      phase: String(item?.phase || se.phase || "sitework"),
      startDay,
      endDay,
      cost,
      params: item?.params || null,
      solids: item?.solids || null,
    };
  });
}

function boundsOf(bounds, temp, design) {
  let b = bounds;
  if (!b && design?.elements?.length) b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  if (!b) {
    const solids = (temp || []).flatMap((t) => t.solids || []);
    if (solids.length) b = solidsBounds(solids);
  }
  if (b && Number.isFinite(Number(b.wMm))) {
    return {
      wMm: round0(b.wMm),
      dMm: round0(b.dMm),
      hMm: round0(b.hMm),
      min: Array.isArray(b.min) ? b.min.map((v) => round0(v)) : null,
      max: Array.isArray(b.max) ? b.max.map((v) => round0(v)) : null,
    };
  }
  if (!b || !Number.isFinite(Number(b.w))) {
    return { wMm: 0, dMm: 0, hMm: 0, min: null, max: null };
  }
  return {
    wMm: round0(b.w),
    dMm: round0(b.d),
    hMm: round0(b.h),
    min: Array.isArray(b.min) ? b.min.map((v) => round0(v)) : null,
    max: Array.isArray(b.max) ? b.max.map((v) => round0(v)) : null,
  };
}

export function gatePass({ projectName = "", schedule = null, temp = null, bounds = null, siteAddress = "" } = {}) {
  const list = normalizeTemp(temp, schedule);
  const ext = boundsOf(bounds, list, null);
  const startDate = schedule?.startDate || "";
  const hoard = list.find((t) => t.kind === "hoarding") || null;
  const craneItem = list.find((t) => t.kind === "crane") || null;
  const facilities = list
    .filter((t) => ["store", "toilet", "office", "cabin", "scaffold"].includes(t.kind))
    .map((t) => ({ name: t.name, startDay: t.startDay, endDay: t.endDay }));
  const access = hoard
    ? {
        startDay: hoard.startDay,
        endDay: hoard.endDay,
        startDate: startDate && hoard.startDay !== null ? addDays(startDate, hoard.startDay) : "",
        endDate: startDate && hoard.endDay !== null ? addDays(startDate, hoard.endDay) : "",
      }
    : { startDay: null, endDay: null, startDate: "", endDate: "" };
  const craneHeightMm = craneItem
    ? round0(craneItem.params?.height ?? craneItem.craneHeightMm ?? 0)
    : 0;
  const lift = craneItem
    ? { startDay: craneItem.startDay, endDay: craneItem.endDay, craneHeightMm, craneCost: craneItem.cost }
    : { startDay: null, endDay: null, craneHeightMm: 0, craneCost: 0 };
  const payload = {
    title: "Site gate pass",
    projectName: String(projectName || schedule?.name || "SELM Project"),
    siteAddress: String(siteAddress || ""),
    extents: { wMm: ext.wMm, dMm: ext.dMm, hMm: ext.hMm },
    access,
    lift,
    facilities,
    ppe: [...PPE],
  };
  return { ...payload, ref: sha12(payload) };
}

function phaseRanges(schedule) {
  const elements = schedule?.elements || [];
  return (schedule?.phases || []).map((ph) => {
    const rows = elements.filter((e) => e.phase === ph.id);
    if (!rows.length) {
      return { id: ph.id, name: ph.name, count: 0, startDay: null, endDay: null, cost: 0 };
    }
    return {
      id: ph.id,
      name: ph.name,
      count: rows.length,
      startDay: Math.min(...rows.map((e) => e.startDay)),
      endDay: Math.max(...rows.map((e) => e.endDay)),
      cost: round0(rows.reduce((s, e) => s + (Number(e.cost) || 0), 0)),
    };
  });
}

function mapSVG({ bounds, design, schedule, temp, highlight = [] }) {
  const ext = boundsOf(bounds, temp, design);
  const min = ext.min || [0, 0, 0];
  const max = ext.max || [Math.max(1, ext.wMm), Math.max(1, ext.dMm), 0];
  const W = 640, H = 360, pad = 34;
  const spanX = Math.max(1, max[0] - min[0]);
  const spanY = Math.max(1, max[1] - min[1]);
  const scale = Math.min((W - pad * 2) / spanX, (H - pad * 2) / spanY);
  const ox = pad + (W - pad * 2 - spanX * scale) / 2;
  const oy = pad + (H - pad * 2 - spanY * scale) / 2;
  const X = (x) => round2(ox + (x - min[0]) * scale);
  const Y = (y) => round2(H - oy - (y - min[1]) * scale);
  const parts = [];
  parts.push(`<svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Site map 2D" font-family="ui-monospace, Menlo, Consolas, monospace">`);
  parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#0d1117"/>`);
  parts.push(`<rect x="${X(min[0])}" y="${Y(max[1])}" width="${round2(spanX * scale)}" height="${round2(spanY * scale)}" fill="none" stroke="#30363d" stroke-dasharray="6 4"/>`);
  const phaseById = {};
  for (const e of schedule?.elements || []) phaseById[e.id] = e.phase;
  const drawElement = (el, isTemp) => {
    const b = solidsBounds(el.solids || []);
    if (!Number.isFinite(b.min[0])) return;
    const phase = isTemp ? "temp" : (phaseById[el.id] || "fitout");
    const color = isTemp ? "#f0883e" : (PHASE_COLORS[phase] || "#8b949e");
    const x = X(b.min[0]), y = Y(b.max[1]);
    const w = Math.max(1, round2(b.w * scale)), h = Math.max(1, round2(b.d * scale));
    const cls = highlight.includes(el.id) ? ' class="hl"' : "";
    parts.push(`<rect${cls} x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}" fill-opacity="${isTemp ? 0.55 : 0.4}" stroke="${color}" stroke-width="1"><title>${esc(el.name || el.id)} (${esc(isTemp ? "temp" : phase)})</title></rect>`);
  };
  const tempIds = new Set((temp || []).map((t) => t.id));
  if (design?.elements?.length) {
    for (const el of design.elements) {
      if (el.type === "temp" && tempIds.size && !tempIds.has(el.id)) continue;
      if (el.type === "temp") continue;
      drawElement(el, false);
    }
    for (const el of design.elements) if (el.type === "temp") drawElement(el, true);
  } else {
    for (const t of temp || []) if (t.solids?.length) drawElement({ id: t.id, name: t.name, solids: t.solids }, true);
  }
  parts.push(`<text x="12" y="20" fill="#8b949e" font-size="11">2D site map · ${esc(ext.wMm)} × ${esc(ext.dMm)} mm · temp = oranye</text>`);
  parts.push(`</svg>`);
  return parts.join("");
}

function sceneTitle(id) {
  return {
    site: "Site & extents",
    programme: "Programme",
    setup: "Site setup",
    gate: "Gate pass & access",
    structure: "Structure",
    cost: "Cost plan",
    evm: "Earned value",
    close: "Close & honesty",
  }[id] || id;
}

function buildScene(id, ctx) {
  const { schedule, takeoff, temp, bounds, projectName, ev, warnings, verifyWarnings, hash, gate, design } = ctx;
  const elements = schedule?.elements || [];
  if (id === "site") {
    const summary = design?.elements?.length ? designSummary(design) : null;
    const counts = {};
    for (const e of elements) counts[e.type] = (counts[e.type] || 0) + 1;
    const solids = summary?.solids ?? 0;
    const triangles = summary?.triangles ?? 0;
    const facts = {
      projectName,
      elements: elements.length,
      counts,
      solids,
      triangles,
      floorAreaM2: summary?.floorAreaM2 ?? round2(takeoff?.quantities?.floorAreaM2),
      wallLengthM: summary?.wallLengthM ?? round2(takeoff?.quantities?.wallLengthM),
      bounds: { wMm: bounds.wMm, dMm: bounds.dMm, hMm: bounds.hMm, min: bounds.min, max: bounds.max },
    };
    const narration = `Selamat datang di ${projectName}. Site ${bounds.wMm} × ${bounds.dMm} mm, tinggi ${bounds.hMm} mm; ${elements.length} elemen, ${solids} solids, ${triangles} triangle.`;
    return {
      title: sceneTitle(id),
      narration,
      facts,
      svg: mapSVG({ bounds, design, schedule, temp }),
    };
  }
  if (id === "programme") {
    const phases = phaseRanges(schedule);
    const facts = {
      startDate: schedule?.startDate || "",
      durationDays: schedule?.durationDays || 0,
      endDate: schedule?.endDate || "",
      phases,
    };
    const parts = phases.map((p) => (p.count ? `${p.name} hari ${p.startDay}–${p.endDay} (${p.count} aktivitas, ${idr(p.cost)})` : `${p.name} —`));
    const narration = `Programme ${schedule?.startDate || "—"} sampai ${schedule?.endDate || "—"} (${schedule?.durationDays || 0} hari). ${parts.join("; ")}.`;
    return { title: sceneTitle(id), narration, facts };
  }
  if (id === "setup") {
    const list = temp.map((t) => ({ id: t.id, name: t.name, kind: t.kind, phase: t.phase, startDay: t.startDay, endDay: t.endDay, cost: t.cost }));
    const total = round0(list.reduce((s, t) => s + t.cost, 0));
    const facts = { count: list.length, totalCost: total, temp: list };
    const narration = `Site setup: ${list.length} pekerjaan sementara — ${list.map((t) => `${t.name} hari ${t.startDay ?? "—"}–${t.endDay ?? "—"} (${idr(t.cost)})`).join(", ")}.`;
    return { title: sceneTitle(id), narration, facts };
  }
  if (id === "gate") {
    const facts = { gatePass: gate };
    const fac = gate.facilities.map((f) => `${f.name} hari ${f.startDay ?? "—"}–${f.endDay ?? "—"}`).join(", ");
    const narration = `Gate pass ${gate.ref}: akses hoarding hari ${gate.access.startDay ?? "—"}–${gate.access.endDay ?? "—"} (${gate.access.startDate || "—"} s/d ${gate.access.endDate || "—"}); lift crane hari ${gate.lift.startDay ?? "—"}–${gate.lift.endDay ?? "—"}, tinggi ${gate.lift.craneHeightMm} mm, biaya ${idr(gate.lift.craneCost)}; fasilitas: ${fac || "—"}; PPE wajib: ${gate.ppe.join(", ")}.`;
    return {
      title: sceneTitle(id),
      narration,
      facts,
      svg: mapSVG({ bounds, design, schedule, temp, highlight: temp.filter((t) => ["hoarding", "crane"].includes(t.kind)).map((t) => t.id) }),
    };
  }
  if (id === "structure") {
    const rows = elements.filter((e) => e.phase === "structure");
    const startDay = rows.length ? Math.min(...rows.map((e) => e.startDay)) : null;
    const endDay = rows.length ? Math.max(...rows.map((e) => e.endDay)) : null;
    const q = takeoff?.quantities || {};
    const facts = {
      rows: rows.length,
      startDay,
      endDay,
      quantities: {
        concreteM3: q.concreteM3 ?? 0,
        brickPieces: q.brickPieces ?? 0,
        wallAreaGrossM2: q.wallAreaGrossM2 ?? 0,
        wallAreaNetM2: q.wallAreaNetM2 ?? 0,
        woodM3: q.woodM3 ?? 0,
        steelM3: q.steelM3 ?? 0,
        tempCount: q.tempCount ?? 0,
      },
    };
    const narration = `Struktur: ${rows.length} aktivitas hari ${startDay ?? "—"}–${endDay ?? "—"}; takeoff beton ${facts.quantities.concreteM3} m³, bata ${facts.quantities.brickPieces} pcs, dinding bruto ${facts.quantities.wallAreaGrossM2} m², netto ${facts.quantities.wallAreaNetM2} m².`;
    return { title: sceneTitle(id), narration, facts };
  }
  if (id === "cost") {
    const totalCost = round0(schedule?.totalCost);
    const costByPhase = {};
    for (const [k, v] of Object.entries(schedule?.costByPhase || {})) costByPhase[k] = round0(v);
    const packages = Object.entries(ev?.byPackage || {})
      .map(([pkg, row]) => ({ id: pkg, bac: round0(row.bac), pct: totalCost ? round2((round0(row.bac) / totalCost) * 100) : 0 }))
      .sort((a, b) => b.bac - a.bac || a.id.localeCompare(b.id));
    const facts = { totalCost, costByPhase, packages };
    const top = packages.slice(0, 4).map((p) => `${p.id} ${idr(p.bac)} (${p.pct}%)`).join(", ");
    const narration = `Biaya total ${idr(totalCost)}. Paket terbesar: ${top || "—"}.`;
    return { title: sceneTitle(id), narration, facts };
  }
  if (id === "evm") {
    const facts = {
      day: ev.day,
      date: ev.date,
      bac: ev.bac,
      pv: ev.pv,
      ev: ev.ev,
      ac: ev.ac,
      sv: ev.sv,
      cv: ev.cv,
      spi: ev.spi,
      cpi: ev.cpi,
      eac: ev.eac,
      etc: ev.etc,
      vac: ev.vac,
      tcpi: ev.tcpi,
    };
    const narration = `Earned value hari ${ev.day} (${ev.date}): BAC ${idr(ev.bac)}, PV ${idr(ev.pv)}, EV ${idr(ev.ev)}, AC ${idr(ev.ac)}; SPI ${ev.spi}, CPI ${ev.cpi}, ETC ${idr(ev.etc)}.`;
    return { title: sceneTitle(id), narration, facts };
  }
  const facts = {
    warnings: verifyWarnings,
    honestyNotes: HONESTY_NOTES,
    hash,
  };
  const warnText = verifyWarnings.length ? `Peringatan verifikasi: ${verifyWarnings.join("; ")}.` : "Tidak ada peringatan verifikasi.";
  const narration = `Penutup. ${warnText} Catatan jujur: ${HONESTY_NOTES.join(" ")} Hash briefing ${hash}.`;
  return { title: sceneTitle(id), narration, facts };
}

export function buildBriefing(schedule, {
  takeoff, temp, bounds, earnedValue, projectName = "", day = 60, scenes = BRIEFING_SCENES,
  design = null, warnings = null,
} = {}) {
  const sched = schedule || { elements: [], phases: [], totalCost: 0, durationDays: 0 };
  const elements = sched.elements || [];
  if (!elements.length) {
    return {
      ok: false,
      errors: ["No elements in design"],
      durationSec: 0,
      sceneSeconds: SCENE_SECONDS,
      scenes: [],
      narration: "",
      gatePass: null,
      warnings: [],
      hash: "",
    };
  }
  const list = Array.isArray(scenes) && scenes.length ? scenes.filter((s) => BRIEFING_SCENES.includes(s)) : [...BRIEFING_SCENES];
  const sceneIds = list.length ? list : [...BRIEFING_SCENES];
  const durationSec = sceneIds.length * SCENE_SECONDS;
  const tk = takeoff || (design?.elements?.length ? buildTakeoff(design, sched) : null);
  const tempList = normalizeTemp(temp, sched);
  const b = boundsOf(bounds, tempList, design);
  const evmDay = day === null ? (sched.durationDays || 0) : Number(day);
  const ev = earnedValue || buildEarnedValue(sched, { day: evmDay });
  const verifyWarnings = Array.isArray(warnings)
    ? warnings.map(String)
    : design?.elements?.length
      ? verifyDesign(design).warnings
      : [];
  const name = String(projectName || sched.name || "SELM Project");
  const gate = gatePass({ projectName: name, schedule: sched, temp: tempList, bounds: b });
  const ctx = {
    schedule: sched, takeoff: tk, temp: tempList, bounds: b, projectName: name, ev,
    warnings: verifyWarnings, verifyWarnings, hash: "", gate, design,
  };
  const built = sceneIds.map((id, index) => {
    const scene = buildScene(id, ctx);
    return {
      id,
      index,
      startSec: index * SCENE_SECONDS,
      endSec: (index + 1) * SCENE_SECONDS,
      title: scene.title,
      narration: scene.narration,
      facts: scene.facts,
      ...(scene.svg ? { svg: scene.svg } : {}),
    };
  });
  const hashPayload = {
    scenes: built.map((s) => ({ id: s.id, startSec: s.startSec, endSec: s.endSec, title: s.title, narration: s.narration, facts: s.facts })),
    gatePassRef: gate.ref,
  };
  const hash = sha12(hashPayload);
  for (const s of built) {
    if (s.id === "close") {
      s.facts.hash = hash;
      s.narration = s.narration.replace(/Hash briefing[^.]*\.$/, `Hash briefing ${hash}.`);
    }
  }
  const narration = built.map((s) => s.narration).join("\n");
  const allWarnings = [...verifyWarnings, ...HONESTY_NOTES];
  return {
    ok: true,
    errors: [],
    durationSec,
    sceneSeconds: SCENE_SECONDS,
    scenes: built,
    narration,
    gatePass: gate,
    warnings: allWarnings,
    verifyWarnings,
    honestyNotes: [...HONESTY_NOTES],
    hash,
  };
}

export function briefingForRuntime(runtime, opts = {}) {
  const schedule = runtime.ensureSchedule();
  const design = runtime.project.design;
  const name = opts.projectName || runtime.project.name || "SELM Project";
  if (!design?.elements?.length) {
    return buildBriefing(schedule, { projectName: name, day: opts.day, scenes: opts.scenes, design });
  }
  const takeoff = buildTakeoff(design, schedule);
  const temp = design.elements
    .filter((e) => e.type === "temp")
    .map((el) => {
      const se = (schedule.elements || []).find((s) => s.id === el.id) || {};
      return {
        id: el.id,
        name: el.name,
        layer: el.layer,
        params: el.params || null,
        solids: el.solids || [],
        kind: el.params?.kind,
        phase: se.phase || "sitework",
        startDay: se.startDay,
        endDay: se.endDay,
        cost: se.cost,
      };
    });
  const summary = designSummary(design);
  const warnings = verifyDesign(design).warnings;
  const day = opts.day === undefined ? 60 : opts.day;
  return buildBriefing(schedule, {
    takeoff,
    temp,
    bounds: summary.bounds,
    warnings,
    design,
    projectName: name,
    day,
    scenes: opts.scenes,
  });
}

export function gatePassForRuntime(runtime, opts = {}) {
  const briefing = briefingForRuntime(runtime, opts);
  if (briefing.gatePass) return briefing.gatePass;
  const name = opts.projectName || runtime.project.name || "SELM Project";
  return gatePass({ projectName: name, schedule: runtime.ensureSchedule(), temp: [], bounds: null });
}

function srtTime(sec) {
  const total = Math.max(0, Math.round(Number(sec) || 0));
  const hh = String(Math.floor(total / 3600)).padStart(2, "0");
  const mm = String(Math.floor((total % 3600) / 60)).padStart(2, "0");
  const ss = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}:${ss},000`;
}

export function briefingToSRT(briefing) {
  const scenes = briefing?.scenes || [];
  return scenes.map((s, i) => `${i + 1}\n${srtTime(s.startSec)} --> ${srtTime(s.endSec)}\n${s.title}\n${s.narration}\n`).join("\n");
}

function factRows(facts) {
  if (!facts || typeof facts !== "object") return "";
  const rows = [];
  for (const [k, v] of Object.entries(facts)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "object") continue;
    rows.push(`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`);
  }
  return rows.length ? `<table class="facts">${rows.join("")}</table>` : "";
}

function renderGatePass(gate, { id = true } = {}) {
  if (!gate) return "";
  const fac = gate.facilities.length
    ? `<ul>${gate.facilities.map((f) => `<li>${esc(f.name)} — hari ${esc(f.startDay ?? "—")}–${esc(f.endDay ?? "—")}</li>`).join("")}</ul>`
    : `<p class="muted">—</p>`;
  return `<section class="gatepass"${id ? ' id="gatepass"' : ""} data-ref="${esc(gate.ref)}">
  <div class="gp-head"><h2>${esc(gate.title)}</h2><span class="gp-ref">REF ${esc(gate.ref)}</span></div>
  <div class="gp-grid">
    <div><div class="gp-label">Project</div><div>${esc(gate.projectName)}</div></div>
    <div><div class="gp-label">Site address</div><div>${esc(gate.siteAddress || "—")}</div></div>
    <div><div class="gp-label">Extents (W × D × H mm)</div><div>${esc(gate.extents.wMm)} × ${esc(gate.extents.dMm)} × ${esc(gate.extents.hMm)}</div></div>
    <div><div class="gp-label">Access (hoarding)</div><div>Hari ${esc(gate.access.startDay ?? "—")}–${esc(gate.access.endDay ?? "—")} · ${esc(gate.access.startDate || "—")} s/d ${esc(gate.access.endDate || "—")}</div></div>
    <div><div class="gp-label">Lift (crane)</div><div>Hari ${esc(gate.lift.startDay ?? "—")}–${esc(gate.lift.endDay ?? "—")} · tinggi ${esc(gate.lift.craneHeightMm)} mm · ${esc(idr(gate.lift.craneCost))}</div></div>
    <div><div class="gp-label">PPE wajib</div><div>${gate.ppe.map((p) => `<span class="ppe">${esc(p)}</span>`).join(" ")}</div></div>
  </div>
  <div class="gp-label">Fasilitas site</div>
  ${fac}
  <p class="disclaimer">Kartu cetak informatif — bukan dokumen legal/izin kerja resmi. Tanpa tanda tangan dan tanpa nomor izin.</p>
</section>`;
}

export function briefingToHTML(briefing, { title = "" } = {}) {
  const b = briefing || {};
  const scenes = b.scenes || [];
  const name = b.gatePass?.projectName || "SELM Project";
  const pageTitle = title || `${name} — Driver Briefing`;
  const timeline = scenes.map((s, i) => `<button class="tl-seg" data-goto="${i}" title="${esc(s.title)}"><span>${i + 1}. ${esc(s.title)}</span><i>${esc(s.startSec)}–${esc(s.endSec)} dtk</i></button>`).join("");
  const slides = scenes.map((s, i) => {
    const isGate = s.id === "gate";
    const factsHtml = isGate
      ? renderGatePass(s.facts?.gatePass, { id: false })
      : s.id === "close"
        ? `${factRows(s.facts?.verifyWarnings?.length ? { warnings: s.facts.verifyWarnings.join("; ") } : {})}<ul class="honesty">${(s.facts?.honestyNotes || []).map((n) => `<li>${esc(n)}</li>`).join("")}</ul>${factRows({ hash: s.facts?.hash })}`
        : factRows(s.facts);
    return `<section class="scene${i === 0 ? " active" : ""}" data-scene="${esc(s.id)}" data-index="${i}" data-start="${esc(s.startSec)}" data-end="${esc(s.endSec)}">
  <div class="scene-head"><span class="scene-badge">${i + 1}/${scenes.length} · ${esc(s.id)}</span><span class="scene-time">${esc(s.startSec)}–${esc(s.endSec)} dtk</span></div>
  <h2>${esc(s.title)}</h2>
  <p class="narration">${esc(s.narration)}</p>
  ${s.svg ? `<div class="map">${s.svg}</div>` : ""}
  ${factsHtml}
  <div class="scene-bar"><span class="scene-progress"></span></div>
</section>`;
  }).join("\n");
  const honesty = (b.honestyNotes || HONESTY_NOTES).map((n) => `<li>${esc(n)}</li>`).join("");
  const gp = b.gatePass || null;
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<style>
:root { --bg:#0d1117; --panel:#161b22; --ink:#e6edf3; --muted:#8b949e; --line:#30363d; --accent:#d29922; --ok:#3fb950; }
* { box-sizing: border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
header.top { display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; padding:16px 22px; border-bottom:1px solid var(--line); background:var(--panel); position:sticky; top:0; z-index:5; }
h1 { font-size:18px; margin:0; }
.sub { color:var(--muted); font-size:12px; margin-top:2px; }
.controls { display:flex; flex-wrap:wrap; gap:8px; }
button { background:#21262d; color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:7px 11px; font-size:12px; cursor:pointer; }
button:hover { border-color:var(--accent); }
button.primary { background:var(--accent); color:#0d1117; border-color:var(--accent); font-weight:600; }
.timeline { display:flex; gap:4px; padding:10px 22px; border-bottom:1px solid var(--line); overflow-x:auto; }
.tl-seg { flex:1 1 110px; min-width:96px; text-align:left; display:flex; flex-direction:column; gap:2px; padding:7px 8px; }
.tl-seg span { font-size:11px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.tl-seg i { font-style:normal; font-size:10px; color:var(--muted); }
.tl-seg.active { border-color:var(--accent); background:#2a2112; }
main { max-width:1060px; margin:0 auto; padding:18px 22px 6px; }
.scene { display:none; background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:18px 20px 14px; margin-bottom:16px; position:relative; overflow:hidden; }
.scene.active { display:block; animation: sceneIn .35s ease-out; }
@keyframes sceneIn { from { opacity:0; transform:translateY(8px); } to { opacity:1; transform:none; } }
.scene-head { display:flex; justify-content:space-between; gap:10px; font-size:11px; color:var(--muted); font-family:ui-monospace, Menlo, Consolas, monospace; }
.scene-badge { color:var(--accent); }
.scene h2 { margin:8px 0 6px; font-size:20px; }
.narration { font-size:14px; line-height:1.55; margin:0 0 12px; }
.facts { width:100%; border-collapse:collapse; font-size:12px; margin:8px 0 10px; }
.facts th { text-align:left; color:var(--muted); font-weight:500; padding:4px 8px 4px 0; vertical-align:top; width:34%; border-bottom:1px solid var(--line); }
.facts td { padding:4px 0; border-bottom:1px solid var(--line); font-family:ui-monospace, Menlo, Consolas, monospace; }
.map { margin:8px 0 12px; border:1px solid var(--line); border-radius:8px; overflow:hidden; background:#0d1117; }
.map svg { display:block; }
.map rect.hl { fill-opacity:.85; stroke:#fff; stroke-width:2; }
.scene-bar { height:4px; background:#21262d; border-radius:2px; overflow:hidden; margin-top:10px; }
.scene-progress { display:block; height:100%; width:0; background:var(--accent); }
.scene.active .scene-progress { animation: sceneProgress 5s linear forwards; }
@keyframes sceneProgress { from { width:0; } to { width:100%; } }
.gatepass { background:#f7f5f0; color:#1f2328; border-radius:10px; padding:18px 20px; margin:8px 0 14px; border:2px solid #1f2328; }
.gatepass .gp-head { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #1f2328; padding-bottom:8px; margin-bottom:10px; }
.gatepass h2 { margin:0; font-size:18px; }
.gp-ref { font-family:ui-monospace, Menlo, Consolas, monospace; font-size:13px; font-weight:700; }
.gp-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:10px 18px; font-size:13px; }
.gp-label { font-size:10px; text-transform:uppercase; letter-spacing:.06em; color:#57606a; margin-top:8px; }
.gatepass ul { margin:4px 0 0 18px; padding:0; font-size:13px; }
.ppe { display:inline-block; border:1px solid #1f2328; border-radius:4px; padding:2px 6px; margin:2px 4px 2px 0; font-size:11px; }
.disclaimer { font-size:11px; color:#57606a; margin:12px 0 0; border-top:1px dashed #8c959f; padding-top:8px; }
.honesty { font-size:12px; line-height:1.5; color:var(--ink); margin:6px 0 10px 18px; padding:0; }
footer { max-width:1060px; margin:0 auto; padding:6px 22px 28px; color:var(--muted); font-size:11px; line-height:1.5; }
.muted { color:var(--muted); }
@media print {
  body { background:#fff; color:#000; }
  header.top, .timeline, .controls, footer { display:none !important; }
  main { max-width:none; padding:0; }
  .scene { display:block !important; background:#fff; color:#000; border:1px solid #999; page-break-after:always; break-after:page; animation:none; }
  .scene h2 { color:#000; }
  .scene-progress { display:none; }
  .facts th, .facts td { border-bottom:1px solid #ccc; color:#000; }
  .map { border-color:#999; }
  .gatepass { page-break-after:always; break-after:page; }
}
</style>
</head>
<body>
<header class="top">
  <div>
    <h1>${esc(name)} — Driver briefing</h1>
    <div class="sub">${esc(b.durationSec ?? 40)} detik · ${scenes.length} scene × ${esc(b.sceneSeconds ?? 5)} detik · ref ${esc(b.hash || "")}${gp ? ` · gate pass ${esc(gp.ref)}` : ""}</div>
  </div>
  <div class="controls">
    <button id="btn-prev">Prev</button>
    <button id="btn-play" class="primary">Pause</button>
    <button id="btn-next">Next</button>
    <button id="btn-speech" aria-pressed="false">Bacakan (opsional)</button>
    <button id="btn-print">Print</button>
  </div>
</header>
<div class="timeline" id="timeline">${timeline}</div>
<main id="scenes">
${slides}
</main>
${gp ? renderGatePass(gp) : ""}
<footer>
  <strong>Catatan jujur:</strong> generator statis deterministik, tanpa video generatif/gambar AI; tanpa MP4; tanpa TTS bawaan; peta 2D SVG; gate pass bukan dokumen legal; read-only.
  <ul class="honesty">${honesty}</ul>
</footer>
<script>
(function () {
  var scenes = Array.prototype.slice.call(document.querySelectorAll('.scene'));
  var segs = Array.prototype.slice.call(document.querySelectorAll('.tl-seg'));
  var idx = 0;
  var playing = true;
  var timer = null;
  var speechOn = false;
  var btnPlay = document.getElementById('btn-play');
  var btnSpeech = document.getElementById('btn-speech');
  function stopSpeech() {
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) {}
  }
  function speak(scene) {
    if (!speechOn || !scene || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(scene.getAttribute('data-narration') || '');
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }
  function schedule() {
    clearTimeout(timer);
    if (!playing) return;
    timer = setTimeout(function () { show(idx + 1, true); }, 5000);
  }
  function show(i, fromPlay) {
    if (!scenes.length) return;
    if (i >= scenes.length) i = 0;
    if (i < 0) i = scenes.length - 1;
    idx = i;
    scenes.forEach(function (s, k) { s.classList.toggle('active', k === idx); });
    segs.forEach(function (s, k) { s.classList.toggle('active', k === idx); });
    stopSpeech();
    speak(scenes[idx]);
    schedule();
  }
  if (btnPlay) btnPlay.addEventListener('click', function () {
    playing = !playing;
    btnPlay.textContent = playing ? 'Pause' : 'Play';
    if (playing) schedule(); else { clearTimeout(timer); stopSpeech(); }
  });
  document.getElementById('btn-prev').addEventListener('click', function () { show(idx - 1); });
  document.getElementById('btn-next').addEventListener('click', function () { show(idx + 1); });
  if (btnSpeech) btnSpeech.addEventListener('click', function () {
    speechOn = !speechOn;
    btnSpeech.setAttribute('aria-pressed', String(speechOn));
    btnSpeech.textContent = speechOn ? 'Hentikan suara' : 'Bacakan (opsional)';
    if (speechOn) speak(scenes[idx]); else stopSpeech();
  });
  document.getElementById('btn-print').addEventListener('click', function () { window.print(); });
  segs.forEach(function (s, k) { s.addEventListener('click', function () { show(k); }); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(idx - 1);
    else if (e.key === 'ArrowRight') show(idx + 1);
    else if (e.key === ' ') { e.preventDefault(); if (btnPlay) btnPlay.click(); }
  });
  scenes.forEach(function (s) { s.setAttribute('data-narration', (s.querySelector('.narration') || {}).textContent || ''); });
  show(0);
})();
</script>
</body>
</html>
`;
}
