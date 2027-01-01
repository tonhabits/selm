import { renderPlanSVG } from "./render.js";
import { resolveMaterial } from "./materials.js";
import { solidsBounds } from "./solids.js";
import { polygonArea, round } from "./math.js";
import { formatIDR } from "./schedule.js";
import { buildTakeoff, buildBOM } from "./takeoff.js";

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function shade(hex, f) {
  const h = String(hex || "#cccccc").replace("#", "");
  const n = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
  const q = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${q(r)},${q(g)},${q(b)})`;
}

function table(parts, x, y, w, cols, rows, opts = {}) {
  const rowH = opts.rowH || 22, headerH = opts.headerH || 24, fs = opts.fontSize || 10;
  const totalW = cols.reduce((a, c) => a + c.width, 0);
  const sx = w / totalW;
  let cy = y;
  parts.push(`<rect x="${x}" y="${cy}" width="${w}" height="${headerH}" fill="#e8e2d6" stroke="#1f2328" stroke-width="1"/>`);
  let cx = x;
  for (const c of cols) {
    const cw = c.width * sx;
    parts.push(`<text x="${cx + (c.align === "right" ? cw - 6 : 6)}" y="${cy + headerH - 8}" font-size="${fs}" font-weight="700" fill="#1f2328" text-anchor="${c.align === "right" ? "end" : "start"}">${esc(c.label)}</text>`);
    cx += cw;
  }
  cy += headerH;
  rows.forEach((row, i) => {
    if (opts.zebra !== false && i % 2 === 1) parts.push(`<rect x="${x}" y="${cy}" width="${w}" height="${rowH}" fill="#efeae0"/>`);
    parts.push(`<line x1="${x}" y1="${cy + rowH}" x2="${x + w}" y2="${cy + rowH}" stroke="#d6d0c4" stroke-width="0.8"/>`);
    let cx2 = x;
    cols.forEach((c, ci) => {
      const cw = c.width * sx;
      const val = row[ci] ?? "";
      parts.push(`<text x="${cx2 + (c.align === "right" ? cw - 6 : 6)}" y="${cy + rowH - 7}" font-size="${fs}" fill="#1f2328" text-anchor="${c.align === "right" ? "end" : "start"}">${esc(val)}</text>`);
      cx2 += cw;
    });
    cy += rowH;
  });
  parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${cy - y}" fill="none" stroke="#1f2328" stroke-width="1"/>`);
  let vx = x;
  for (let i = 0; i < cols.length - 1; i++) {
    vx += cols[i].width * sx;
    parts.push(`<line x1="${vx}" y1="${y}" x2="${vx}" y2="${cy}" stroke="#1f2328" stroke-width="0.8"/>`);
  }
  return cy;
}

function sheetFrame({ id, title, subtitle, body, projectName, date, scale = "NTS", width = 1400, height = 900 }) {
  const ink = "#1f2328", muted = "#6b7280", line = "#c9c2b6", paper = "#f7f5f0";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" font-family="ui-monospace, Menlo, Consolas, monospace">
  <rect width="${width}" height="${height}" fill="${paper}"/>
  <rect x="24" y="24" width="${width - 48}" height="${height - 48}" fill="none" stroke="${ink}" stroke-width="2"/>
  <rect x="30" y="30" width="${width - 60}" height="${height - 60}" fill="none" stroke="${line}" stroke-width="1"/>
  <text x="48" y="62" font-size="18" font-weight="700" fill="${ink}">SELM · ${esc(title)}</text>
  <text x="48" y="82" font-size="11" fill="${muted}">${esc(subtitle || "")}</text>
  ${body}
  <g>
    <rect x="${width - 430}" y="${height - 110}" width="382" height="62" fill="${paper}" stroke="${ink}" stroke-width="1.2"/>
    <line x1="${width - 430}" y1="${height - 86}" x2="${width - 48}" y2="${height - 86}" stroke="${ink}" stroke-width="1"/>
    <line x1="${width - 250}" y1="${height - 110}" x2="${width - 250}" y2="${height - 48}" stroke="${ink}" stroke-width="1"/>
    <text x="${width - 422}" y="${height - 94}" font-size="9" fill="${muted}">PROJECT</text>
    <text x="${width - 422}" y="${height - 72}" font-size="12" font-weight="700" fill="${ink}">${esc(projectName)}</text>
    <text x="${width - 242}" y="${height - 94}" font-size="9" fill="${muted}">SHEET</text>
    <text x="${width - 242}" y="${height - 72}" font-size="12" font-weight="700" fill="${ink}">${esc(id)} · ${esc(title)}</text>
    <text x="${width - 422}" y="${height - 56}" font-size="9" fill="${muted}">SELM deterministic · no-slop · ${esc(date)}</text>
    <text x="${width - 242}" y="${height - 56}" font-size="9" fill="${muted}">SCALE ${esc(scale)} · mm</text>
  </g>
</svg>`;
}

function coverSheet(design, schedule, takeoff, meta) {
  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  const parts = [];
  parts.push(`<text x="60" y="170" font-size="42" font-weight="800" fill="#1f2328">SELM</text>`);
  parts.push(`<text x="60" y="204" font-size="15" fill="#6b7280">Spatial Engineering &amp; Layout Machine — deterministic construction pack</text>`);
  const cards = [
    ["PROJECT", design.name || "SELM Project"],
    ["ELEMENTS", String(design.elements.length)],
    ["FLOOR AREA", `${takeoff.quantities.floorAreaM2.toFixed(1)} m²`],
    ["WALL LENGTH", `${takeoff.quantities.wallLengthM.toFixed(1)} m`],
    ["BOUNDS", `${((b.max[0] - b.min[0]) / 1000).toFixed(1)} × ${((b.max[1] - b.min[1]) / 1000).toFixed(1)} × ${((b.max[2] - b.min[2]) / 1000).toFixed(1)} m`],
    ["TOTAL COST", formatIDR(schedule.totalCost)],
    ["DURATION", `${schedule.durationDays} hari`],
    ["CONFIDENCE", `${Math.round(takeoff.confidence * 100)}%`],
  ];
  cards.forEach(([k, v], i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 60 + col * 320, y = 250 + row * 96;
    parts.push(`<rect x="${x}" y="${y}" width="300" height="80" fill="#efeae0" stroke="#c9c2b6"/>`);
    parts.push(`<text x="${x + 14}" y="${y + 24}" font-size="9" fill="#6b7280">${k}</text>`);
    parts.push(`<text x="${x + 14}" y="${y + 54}" font-size="18" font-weight="700" fill="#1f2328">${esc(v)}</text>`);
  });
  parts.push(`<text x="60" y="480" font-size="12" font-weight="700" fill="#1f2328">SHEET INDEX</text>`);
  meta.sheets.forEach((s, i) => {
    parts.push(`<text x="60" y="${504 + i * 22}" font-size="11" fill="#1f2328">${esc(s.id)}</text>`);
    parts.push(`<text x="130" y="${504 + i * 22}" font-size="11" fill="#1f2328">${esc(s.title)}</text>`);
  });
  parts.push(`<text x="720" y="480" font-size="12" font-weight="700" fill="#1f2328">MATERIAL PALETTE</text>`);
  Object.entries(design.materials || {}).slice(0, 11).forEach(([name, m], i) => {
    const x = 720 + (i % 4) * 150, y = 500 + Math.floor(i / 4) * 42;
    parts.push(`<rect x="${x}" y="${y}" width="24" height="24" fill="${m.color || "#ccc"}" stroke="#1f2328" stroke-width="0.8"/>`);
    parts.push(`<text x="${x + 32}" y="${y + 16}" font-size="10" fill="#1f2328">${esc(name)}</text>`);
  });
  parts.push(`<text x="60" y="680" font-size="12" font-weight="700" fill="#1f2328">VERIFICATION</text>`);
  parts.push(`<text x="60" y="704" font-size="11" fill="${meta.report.ok ? "#1a7f37" : "#b42318"}">${meta.report.ok ? "OK — 0 errors" : `${meta.report.errors.length} errors`} · ${meta.report.warnings.length} warnings · ${takeoff.flags.length} takeoff flags</text>`);
  parts.push(`<text x="60" y="726" font-size="10" fill="#6b7280">${esc(takeoff.assumptions[0])}</text>`);
  return parts.join("\n");
}

function roofPlanSheet(design) {
  const roof = design.elements.find((e) => e.type === "roof");
  const parts = [];
  if (!roof) {
    parts.push(`<text x="60" y="200" font-size="14" fill="#6b7280">Tidak ada atap pada desain ini.</text>`);
    return parts.join("\n");
  }
  const p = roof.params;
  const x0 = p.x - p.overhang, y0 = p.y - p.overhang, x1 = p.x + p.w + p.overhang, y1 = p.y + p.d + p.overhang;
  const W = x1 - x0, D = y1 - y0;
  const availW = 1320, top = 130, availH = 600;
  const sc = Math.min(availW / W, availH / D);
  const ox = 60 + (availW - W * sc) / 2, oy = top + (availH - D * sc) / 2;
  const X = (x) => round(ox + (x - x0) * sc, 2);
  const Y = (y) => round(oy + (y1 - y) * sc, 2);
  parts.push(`<defs><marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#6b7280"/></marker></defs>`);
  parts.push(`<rect x="${X(x0)}" y="${Y(y1)}" width="${W * sc}" height="${D * sc}" fill="#f3ede2" stroke="#1f2328" stroke-width="2"/>`);
  if (p.type !== "flat") {
    if (W >= D) {
      const yc = (y0 + y1) / 2;
      parts.push(`<line x1="${X(x0)}" y1="${Y(yc)}" x2="${X(x1)}" y2="${Y(yc)}" stroke="#1f2328" stroke-width="1.5" stroke-dasharray="8 5"/>`);
      for (const x of [x0 + W * 0.25, x0 + W * 0.75]) {
        parts.push(`<line x1="${X(x)}" y1="${Y(yc)}" x2="${X(x)}" y2="${Y(y0 + D * 0.12)}" stroke="#6b7280" stroke-width="1" marker-end="url(#arrow)"/>`);
        parts.push(`<line x1="${X(x)}" y1="${Y(yc)}" x2="${X(x)}" y2="${Y(y1 - D * 0.12)}" stroke="#6b7280" stroke-width="1" marker-end="url(#arrow)"/>`);
      }
    } else {
      const xc = (x0 + x1) / 2;
      parts.push(`<line x1="${X(xc)}" y1="${Y(y0)}" x2="${X(xc)}" y2="${Y(y1)}" stroke="#1f2328" stroke-width="1.5" stroke-dasharray="8 5"/>`);
      for (const y of [y0 + D * 0.25, y0 + D * 0.75]) {
        parts.push(`<line x1="${X(xc)}" y1="${Y(y)}" x2="${X(x0 + W * 0.12)}" y2="${Y(y)}" stroke="#6b7280" stroke-width="1" marker-end="url(#arrow)"/>`);
        parts.push(`<line x1="${X(xc)}" y1="${Y(y)}" x2="${X(x1 - W * 0.12)}" y2="${Y(y)}" stroke="#6b7280" stroke-width="1" marker-end="url(#arrow)"/>`);
      }
    }
  }
  const pitch = Math.max(0, Math.min(60, p.pitch || 0));
  const slope = p.type === "flat" ? 1 : 1 / Math.cos((pitch * Math.PI) / 180);
  const area = ((W / 1000) * (D / 1000) * slope).toFixed(1);
  parts.push(`<text x="${X((x0 + x1) / 2)}" y="${Y(y1) - 16}" text-anchor="middle" font-size="11" fill="#1f2328">${esc(String(p.type || "gable").toUpperCase())} ROOF · ${pitch}° · ${area} m²</text>`);
  parts.push(`<line x1="${X(x0)}" y1="${Y(y0) + 30}" x2="${X(x1)}" y2="${Y(y0) + 30}" stroke="#6b7280" stroke-width="1"/>`);
  parts.push(`<text x="${X((x0 + x1) / 2)}" y="${Y(y0) + 46}" text-anchor="middle" font-size="10" fill="#6b7280">${(W / 1000).toFixed(2)} m</text>`);
  parts.push(`<line x1="${X(x0) - 30}" y1="${Y(y0)}" x2="${X(x0) - 30}" y2="${Y(y1)}" stroke="#6b7280" stroke-width="1"/>`);
  parts.push(`<text x="${X(x0) - 40}" y="${Y((y0 + y1) / 2)}" text-anchor="middle" font-size="10" fill="#6b7280" transform="rotate(-90 ${X(x0) - 40} ${Y((y0 + y1) / 2)})">${(D / 1000).toFixed(2)} m</text>`);
  parts.push(`<g transform="translate(1280,150)"><circle r="18" fill="none" stroke="#1f2328" stroke-width="1"/><path d="M0,-14 L5,4 L0,0 L-5,4 Z" fill="#1f2328"/><text x="0" y="-22" text-anchor="middle" font-size="9" fill="#1f2328">N</text></g>`);
  return parts.join("\n");
}

function elevationsSheet(design) {
  const views = [
    { id: "front", label: "TAMPAK DEPAN", h: (p) => p[0], v: (p) => p[2], d: (p) => p[1], viewDir: [0, 1, 0] },
    { id: "right", label: "TAMPAK KANAN", h: (p) => p[1], v: (p) => p[2], d: (p) => -p[0], viewDir: [-1, 0, 0] },
    { id: "back", label: "TAMPAK BELAKANG", h: (p) => -p[0], v: (p) => p[2], d: (p) => -p[1], viewDir: [0, -1, 0] },
    { id: "left", label: "TAMPAK KIRI", h: (p) => -p[1], v: (p) => p[2], d: (p) => p[0], viewDir: [1, 0, 0] },
  ];
  const panels = [];
  const panelW = 620, panelH = 300;
  views.forEach((view, vi) => {
    const px = 60 + (vi % 2) * 660, py = 120 + Math.floor(vi / 2) * 330;
    const faces = [];
    for (const el of design.elements) {
      const mat = resolveMaterial(design, el.material);
      for (const s of el.solids || []) {
        for (const f of s.faces) {
          if (f.length < 3) continue;
          const pts3 = f.map((i) => s.vertices[i]);
          const a = pts3[0], b = pts3[1], c = pts3[2];
          const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
          const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
          const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
          const nl = Math.hypot(...n) || 1;
          const nd = (n[0] * view.viewDir[0] + n[1] * view.viewDir[1] + n[2] * view.viewDir[2]) / nl;
          if (nd >= -0.02) continue;
          const proj = pts3.map((p) => [view.h(p), view.v(p)]);
          const depth = pts3.reduce((sum, p) => sum + view.d(p), 0) / pts3.length;
          const light = Math.max(0.45, Math.min(1.15, 0.65 + 0.45 * Math.abs(nd)));
          faces.push({ proj, depth, color: shade(mat.color, light), opacity: mat.opacity ?? 1 });
        }
      }
    }
    faces.sort((a, b) => b.depth - a.depth);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const f of faces) for (const p of f.proj) {
      if (p[0] < minX) minX = p[0]; if (p[1] < minY) minY = p[1];
      if (p[0] > maxX) maxX = p[0]; if (p[1] > maxY) maxY = p[1];
    }
    if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 1; maxY = 1; }
    const sc = Math.min((panelW - 40) / Math.max(maxX - minX, 1), (panelH - 50) / Math.max(maxY - minY, 1));
    const ox = px + 20 + (panelW - 40 - (maxX - minX) * sc) / 2;
    const oy = py + 30 + (panelH - 50 - (maxY - minY) * sc) / 2;
    const X = (x) => round(ox + (x - minX) * sc, 2);
    const Y = (y) => round(oy + (maxY - y) * sc, 2);
    panels.push(`<rect x="${px}" y="${py}" width="${panelW}" height="${panelH}" fill="#fbf8f2" stroke="#c9c2b6"/>`);
    panels.push(`<text x="${px + 12}" y="${py + 20}" font-size="11" font-weight="700" fill="#1f2328">${view.label}</text>`);
    panels.push(`<line x1="${px + 10}" y1="${Y(0)}" x2="${px + panelW - 10}" y2="${Y(0)}" stroke="#1f2328" stroke-width="1.2"/>`);
    for (const f of faces) {
      const pts = f.proj.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
      panels.push(`<polygon points="${pts}" fill="${f.color}" fill-opacity="${f.opacity}" stroke="#1f2328" stroke-width="0.35" stroke-opacity="0.45"/>`);
    }
    panels.push(`<text x="${px + panelW / 2}" y="${py + panelH - 8}" text-anchor="middle" font-size="9" fill="#6b7280">${((maxX - minX) / 1000).toFixed(2)} m · ${((maxY - minY) / 1000).toFixed(2)} m</text>`);
  });
  return panels.join("\n");
}

function takeoffSheet(design, schedule, takeoff) {
  const parts = [];
  const q = takeoff.quantities;
  const qRows = [
    ["Luas lantai", q.floorAreaM2.toFixed(2), "m²"],
    ["Panjang dinding", q.wallLengthM.toFixed(2), "m"],
    ["Luas dinding bruto", q.wallAreaGrossM2.toFixed(2), "m²"],
    ["Luas dinding netto", q.wallAreaNetM2.toFixed(2), "m²"],
    ["Luas bukaan", q.openingsAreaM2.toFixed(2), "m²"],
    ["Bata", String(q.brickPieces), "pcs"],
    ["Beton", q.concreteM3.toFixed(2), "m³"],
    ["Baja", q.steelM3.toFixed(2), "m³"],
    ["Kayu", q.woodM3.toFixed(2), "m³"],
    ["Kaca (bukaan)", q.glassAreaM2.toFixed(2), "m²"],
    ["Pintu (bukaan)", q.doorAreaM2.toFixed(2), "m²"],
    ["Genteng", q.tileM3.toFixed(2), "m³"],
    ["Aspal", q.asphaltM3.toFixed(2), "m³"],
    ["Luas atap", q.roofAreaM2.toFixed(2), "m²"],
    ["Luas jalan", q.roadAreaM2.toFixed(2), "m²"],
    ["Pintu / Jendela", `${q.doors} / ${q.windows}`, "pcs"],
    ["Kolom / Balok", `${q.columns} / ${q.beams}`, "pcs"],
    ["Anak tangga", String(q.stairSteps), "pcs"],
    ["Furnitur", String(q.assets), "pcs"],
  ];
  let y = table(parts, 60, 120, 600, [{ label: "QUANTITY", width: 300 }, { label: "VALUE", width: 170, align: "right" }, { label: "UNIT", width: 100 }], qRows, { rowH: 21, fontSize: 10 });
  y += 26;
  parts.push(`<text x="60" y="${y}" font-size="12" font-weight="700" fill="#1f2328">COST SUMMARY (5D)</text>`);
  y += 10;
  const phaseRows = schedule.phases.map((ph) => [ph.name, formatIDR(schedule.costByPhase[ph.id] || 0), `${(((schedule.costByPhase[ph.id] || 0) / Math.max(1, schedule.totalCost)) * 100).toFixed(1)}%`]);
  phaseRows.push(["TOTAL", formatIDR(schedule.totalCost), "100%"]);
  table(parts, 60, y, 600, [{ label: "PHASE", width: 260 }, { label: "COST", width: 200, align: "right" }, { label: "SHARE", width: 140, align: "right" }], phaseRows, { rowH: 22, fontSize: 10 });
  const rx = 720;
  parts.push(`<text x="${rx}" y="132" font-size="12" font-weight="700" fill="#1f2328">REVIEW FLAGS · confidence ${Math.round(takeoff.confidence * 100)}%</text>`);
  let fy = 152;
  if (!takeoff.flags.length) {
    parts.push(`<text x="${rx}" y="${fy}" font-size="11" fill="#1a7f37">Tidak ada flag — siap untuk review manusia.</text>`);
  } else {
    for (const f of takeoff.flags.slice(0, 14)) {
      parts.push(`<text x="${rx}" y="${fy}" font-size="10" fill="${f.severity === "error" ? "#b42318" : "#8a5a00"}">• [${f.severity.toUpperCase()}] ${esc(f.message).slice(0, 80)}</text>`);
      fy += 18;
    }
  }
  fy += 22;
  parts.push(`<text x="${rx}" y="${fy}" font-size="12" font-weight="700" fill="#1f2328">ASUMSI TAKEOFF</text>`);
  fy += 20;
  for (const a of takeoff.assumptions) {
    parts.push(`<text x="${rx}" y="${fy}" font-size="10" fill="#6b7280">• ${esc(a).slice(0, 90)}</text>`);
    fy += 18;
  }
  return parts.join("\n");
}

function bomSheet(design, schedule, bom) {
  const parts = [];
  const rows = bom.map((r) => [r.part, r.spec, String(r.qty), r.unit, r.material || "-", formatIDR(r.cost)]);
  const total = bom.reduce((a, r) => a + r.cost, 0);
  rows.push(["TOTAL", "", "", "", "", formatIDR(total)]);
  table(parts, 60, 120, 1280, [
    { label: "PART", width: 150 }, { label: "SPEC", width: 420 }, { label: "QTY", width: 80, align: "right" },
    { label: "UNIT", width: 80 }, { label: "MATERIAL", width: 150 }, { label: "COST", width: 180, align: "right" },
  ], rows, { rowH: 20, fontSize: 9.5 });
  return parts.join("\n");
}

function sectionsSheet(design) {
  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  if (!Number.isFinite(b.min[0])) return `<text x="60" y="200" font-size="14" fill="#6b7280">Tidak ada geometri.</text>`;
  const W = Math.max(1000, b.max[0] - b.min[0]);
  const H = Math.max(1000, b.max[2] - b.min[2]);
  const wall = design.elements.find((e) => e.type === "wall");
  const roof = design.elements.find((e) => e.type === "roof");
  const floor = design.elements.find((e) => e.type === "floor");
  const wallH = wall?.params?.height || H;
  const wallT = wall?.params?.thickness || 150;
  const floorT = floor?.params?.thickness || 150;
  const pitch = roof?.params?.pitch || 0;
  const roofType = roof?.params?.type || "flat";
  const overhang = roof?.params?.overhang || 0;
  const parts = [];
  const panelX = 60, panelY = 120, panelW = 1280, panelH = 600;
  parts.push(`<rect x="${panelX}" y="${panelY}" width="${panelW}" height="${panelH}" fill="#fbf8f2" stroke="#c9c2b6"/>`);
  parts.push(`<text x="${panelX + 12}" y="${panelY + 20}" font-size="11" font-weight="700" fill="#1f2328">SECTION A-A · through building</text>`);
  const sc = Math.min((panelW - 160) / W, (panelH - 160) / Math.max(H, wallH + 1000));
  const ox = panelX + 80 + (panelW - 160 - W * sc) / 2;
  const baseY = panelY + panelH - 80;
  const X = (x) => round(ox + (x - b.min[0]) * sc, 2);
  const Y = (z) => round(baseY - z * sc, 2);
  parts.push(`<line x1="${panelX + 30}" y1="${Y(0)}" x2="${panelX + panelW - 30}" y2="${Y(0)}" stroke="#1f2328" stroke-width="1.5"/>`);
  parts.push(`<rect x="${X(b.min[0])}" y="${Y(0)}" width="${W * sc}" height="${Math.max(4, floorT * sc)}" fill="#d9d2c5" stroke="#1f2328" stroke-width="1"/>`);
  const wallTop = Y(wallH);
  parts.push(`<rect x="${X(b.min[0])}" y="${wallTop}" width="${Math.max(4, wallT * sc)}" height="${Y(0) - wallTop}" fill="#c97b63" stroke="#1f2328" stroke-width="1"/>`);
  parts.push(`<rect x="${X(b.max[0]) - Math.max(4, wallT * sc)}" y="${wallTop}" width="${Math.max(4, wallT * sc)}" height="${Y(0) - wallTop}" fill="#c97b63" stroke="#1f2328" stroke-width="1"/>`);
  if (roofType === "flat") {
    parts.push(`<line x1="${X(b.min[0] - overhang)}" y1="${Y(wallH)}" x2="${X(b.max[0] + overhang)}" y2="${Y(wallH)}" stroke="#1f2328" stroke-width="3"/>`);
  } else {
    const ridgeH = wallH + (W / 2) * Math.tan((pitch * Math.PI) / 180);
    parts.push(`<polyline points="${X(b.min[0] - overhang)},${Y(wallH)} ${X((b.min[0] + b.max[0]) / 2)},${Y(ridgeH)} ${X(b.max[0] + overhang)},${Y(wallH)}" fill="none" stroke="#1f2328" stroke-width="3"/>`);
    parts.push(`<line x1="${X((b.min[0] + b.max[0]) / 2)}" y1="${Y(ridgeH)}" x2="${X((b.min[0] + b.max[0]) / 2)}" y2="${Y(wallH)}" stroke="#6b7280" stroke-width="1" stroke-dasharray="5 4"/>`);
  }
  parts.push(`<line x1="${X(b.min[0]) - 24}" y1="${Y(0)}" x2="${X(b.min[0]) - 24}" y2="${Y(wallH)}" stroke="#6b7280" stroke-width="1"/>`);
  parts.push(`<text x="${X(b.min[0]) - 30}" y="${Y(wallH / 2)}" text-anchor="middle" font-size="10" fill="#6b7280" transform="rotate(-90 ${X(b.min[0]) - 30} ${Y(wallH / 2)})">${(wallH / 1000).toFixed(2)} m</text>`);
  parts.push(`<line x1="${X(b.min[0])}" y1="${Y(0) + 26}" x2="${X(b.max[0])}" y2="${Y(0) + 26}" stroke="#6b7280" stroke-width="1"/>`);
  parts.push(`<text x="${X((b.min[0] + b.max[0]) / 2)}" y="${Y(0) + 40}" text-anchor="middle" font-size="10" fill="#6b7280">${(W / 1000).toFixed(2)} m</text>`);
  parts.push(`<text x="${panelX + 20}" y="${panelY + panelH - 20}" font-size="10" fill="#6b7280">Wall ${wallT} mm · floor ${floorT} mm · roof ${roofType} ${pitch}° · overhang ${overhang} mm</text>`);
  return parts.join("\n");
}

function sitePlanSheet(design) {
  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  if (!Number.isFinite(b.min[0])) return `<text x="60" y="200" font-size="14" fill="#6b7280">Tidak ada geometri.</text>`;
  const pad = 4000;
  const x0 = b.min[0] - pad, y0 = b.min[1] - pad, x1 = b.max[0] + pad, y1 = b.max[1] + pad;
  const W = x1 - x0, D = y1 - y0;
  const panelX = 60, panelY = 120, panelW = 1280, panelH = 600;
  const sc = Math.min((panelW - 120) / W, (panelH - 120) / D);
  const ox = panelX + 60 + (panelW - 120 - W * sc) / 2;
  const oy = panelY + 60 + (panelH - 120 - D * sc) / 2;
  const X = (x) => round(ox + (x - x0) * sc, 2);
  const Y = (y) => round(oy + (y1 - y) * sc, 2);
  const parts = [];
  parts.push(`<rect x="${panelX}" y="${panelY}" width="${panelW}" height="${panelH}" fill="#fbf8f2" stroke="#c9c2b6"/>`);
  parts.push(`<text x="${panelX + 12}" y="${panelY + 20}" font-size="11" font-weight="700" fill="#1f2328">SITE PLAN · context &amp; access</text>`);
  parts.push(`<rect x="${X(x0)}" y="${Y(y1)}" width="${W * sc}" height="${D * sc}" fill="#f3ede2" stroke="#c9c2b6" stroke-dasharray="6 4"/>`);
  for (const el of design.elements) {
    if (el.type === "floor" && el.params?.polygon) {
      const pts = el.params.polygon.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
      parts.push(`<polygon points="${pts}" fill="#c97b63" fill-opacity="0.35" stroke="#1f2328" stroke-width="1"/>`);
    }
    if (el.type === "road") {
      const pts = el.params.centerline || [];
      const line = pts.map((p) => `${X(p.x)},${Y(p.y)}`).join(" ");
      parts.push(`<polyline points="${line}" fill="none" stroke="#6b7280" stroke-width="${Math.max(4, (el.params.width || 6000) * sc)}" stroke-opacity="0.35"/>`);
      parts.push(`<polyline points="${line}" fill="none" stroke="#1f2328" stroke-width="1" stroke-dasharray="8 5"/>`);
    }
  }
  parts.push(`<g transform="translate(${panelX + panelW - 60},${panelY + 60})"><circle r="18" fill="none" stroke="#1f2328" stroke-width="1"/><path d="M0,-14 L5,4 L0,0 L-5,4 Z" fill="#1f2328"/><text x="0" y="-22" text-anchor="middle" font-size="9" fill="#1f2328">N</text></g>`);
  parts.push(`<text x="${panelX + 20}" y="${panelY + panelH - 20}" font-size="10" fill="#6b7280">Site ${(W / 1000).toFixed(1)} × ${(D / 1000).toFixed(1)} m · building footprint ${((b.max[0] - b.min[0]) / 1000).toFixed(1)} × ${((b.max[1] - b.min[1]) / 1000).toFixed(1)} m</text>`);
  return parts.join("\n");
}

function schedulesSheet(design) {
  const parts = [];
  const rows = [];
  for (const el of design.elements) {
    if (el.type === "door" || el.type === "window") {
      rows.push([el.type.toUpperCase(), el.name, String(Math.round(el.params?.width || 0)), String(Math.round(el.params?.height || 0)), el.material || "-", "1"]);
    }
    if (el.type === "wall") {
      for (const o of el.params?.openings || []) {
        rows.push([String(o.kind || "opening").toUpperCase(), el.name, String(Math.round(o.width || 0)), String(Math.round(o.height || 0)), el.material || "-", "1"]);
      }
    }
  }
  const summary = rows.length ? rows : [["—", "Tidak ada pintu/jendela sebagai elemen terpisah", "", "", "", ""]];
  table(parts, 60, 120, 1280, [
    { label: "TYPE", width: 120 }, { label: "NAME", width: 360 }, { label: "WIDTH (mm)", width: 140, align: "right" },
    { label: "HEIGHT (mm)", width: 140, align: "right" }, { label: "MATERIAL", width: 160 }, { label: "QTY", width: 80, align: "right" },
  ], summary, { rowH: 22, fontSize: 10 });
  const wallRows = design.elements.filter((e) => e.type === "wall").slice(0, 12).map((e) => [e.name, `${Math.round(e.params?.length || 0)}`, `${Math.round(e.params?.height || 0)}`, `${Math.round(e.params?.thickness || 0)}`, e.material || "-"]);
  if (wallRows.length) {
    parts.push(`<text x="60" y="420" font-size="12" font-weight="700" fill="#1f2328">WALL SCHEDULE</text>`);
    table(parts, 60, 436, 1280, [
      { label: "WALL", width: 420 }, { label: "LENGTH (mm)", width: 180, align: "right" }, { label: "HEIGHT (mm)", width: 180, align: "right" },
      { label: "THICKNESS (mm)", width: 180, align: "right" }, { label: "MATERIAL", width: 180 },
    ], wallRows, { rowH: 20, fontSize: 9.5 });
  }
  return parts.join("\n");
}

function detailsSheet(design) {
  const parts = [];
  const wall = design.elements.find((e) => e.type === "wall");
  const floor = design.elements.find((e) => e.type === "floor");
  const roof = design.elements.find((e) => e.type === "roof");
  const col = design.elements.find((e) => e.type === "column");
  const beam = design.elements.find((e) => e.type === "beam");
  const stair = design.elements.find((e) => e.type === "stair");
  const cards = [
    { title: "WALL", lines: wall ? [`${Math.round(wall.params?.thickness || 0)} mm thick`, `${Math.round(wall.params?.height || 0)} mm high`, `material: ${wall.material || "-"}`, `openings: ${(wall.params?.openings || []).length}`] : ["not modelled"] },
    { title: "FLOOR", lines: floor ? [`${Math.round(floor.params?.thickness || 0)} mm slab`, `material: ${floor.material || "-"}`, `area: ${(polygonArea(floor.params?.polygon || []) / 1e6).toFixed(1)} m²`] : ["not modelled"] },
    { title: "ROOF", lines: roof ? [`${roof.params?.type || "gable"} ${roof.params?.pitch || 0}°`, `overhang ${Math.round(roof.params?.overhang || 0)} mm`, `material: ${roof.material || "-"}`] : ["not modelled"] },
    { title: "COLUMN", lines: col ? [`${Math.round(col.params?.w || 0)}×${Math.round(col.params?.d || 0)} mm`, `height ${Math.round(col.params?.height || 0)} mm`, `material: ${col.material || "-"}`] : ["not modelled"] },
    { title: "BEAM", lines: beam ? [`${Math.round(beam.params?.width || 0)}×${Math.round(beam.params?.depth || 0)} mm`, `material: ${beam.material || "-"}`] : ["not modelled"] },
    { title: "STAIR", lines: stair ? [`${stair.params?.steps || 0} steps`, `rise ${Math.round(stair.params?.rise || 0)} mm · run ${Math.round(stair.params?.run || 0)} mm`, `material: ${stair.material || "-"}`] : ["not modelled"] },
  ];
  cards.forEach((c, i) => {
    const x = 60 + (i % 3) * 430, y = 120 + Math.floor(i / 3) * 260;
    parts.push(`<rect x="${x}" y="${y}" width="400" height="230" fill="#fbf8f2" stroke="#c9c2b6"/>`);
    parts.push(`<text x="${x + 14}" y="${y + 24}" font-size="12" font-weight="700" fill="#1f2328">${c.title}</text>`);
    c.lines.forEach((line, j) => parts.push(`<text x="${x + 14}" y="${y + 54 + j * 22}" font-size="11" fill="#1f2328">${esc(line)}</text>`));
    parts.push(`<rect x="${x + 260}" y="${y + 50}" width="110" height="110" fill="none" stroke="#1f2328" stroke-width="1.5"/>`);
    parts.push(`<line x1="${x + 260}" y1="${y + 105}" x2="${x + 370}" y2="${y + 105}" stroke="#6b7280" stroke-width="1" stroke-dasharray="4 3"/>`);
  });
  return parts.join("\n");
}

export function sheetsHTML(sheets, design) {
  const nav = sheets.map((s, i) => `<button data-sheet="${i}" class="${i === 0 ? "active" : ""}">${esc(s.id)} · ${esc(s.title)}</button>`).join("");
  const pages = sheets.map((s, i) => `<section class="sheet ${i === 0 ? "active" : ""}" data-sheet="${i}">${s.svg}</section>`).join("\n");
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>${esc(design.name || "SELM")} — Construction Sheets</title>
<style>
html,body{margin:0;background:#22262b;color:#e6edf3;font-family:ui-monospace,Menlo,Consolas,monospace}
.bar{position:sticky;top:0;z-index:5;display:flex;gap:6px;align-items:center;padding:8px 12px;background:#101821;border-bottom:1px solid #2d3f50;flex-wrap:wrap}
.bar button{background:#16212c;border:1px solid #2d3f50;color:#e6edf3;padding:6px 10px;border-radius:7px;cursor:pointer;font-size:11px}
.bar button.active{border-color:#4cc2ff;color:#4cc2ff}
.bar .spacer{flex:1}
.bar .print{background:linear-gradient(135deg,#1d8fd1,#5b4bd6);border:none;color:#fff;font-weight:700}
.sheet{display:none;padding:16px;max-width:1400px;margin:0 auto}
.sheet.active{display:block}
.sheet svg{width:100%;height:auto;display:block;background:#f7f5f0;border-radius:4px;box-shadow:0 10px 40px rgba(0,0,0,.4)}
@media print{body{background:#fff}.bar{display:none}.sheet{display:block!important;padding:0;max-width:none;page-break-after:always}.sheet svg{box-shadow:none;border-radius:0}}
</style></head><body>
<div class="bar"><span style="font-weight:800;letter-spacing:.08em;margin-right:6px">SELM SHEETS</span>${nav}<span class="spacer"></span><button class="print" onclick="window.print()">Print / Save PDF</button></div>
${pages}
<script>
const btns=[...document.querySelectorAll(".bar button[data-sheet]")],sheets=[...document.querySelectorAll(".sheet")];
btns.forEach(b=>b.addEventListener("click",()=>{const i=b.dataset.sheet;btns.forEach(x=>x.classList.toggle("active",x===b));sheets.forEach(s=>s.classList.toggle("active",s.dataset.sheet===i));}));
</script></body></html>`;
}

export const SHEET_DATE_DEFAULT = "1970-01-01";

export function generateSheets(design, schedule, takeoff = null, opts = {}) {
  const tk = takeoff || buildTakeoff(design, schedule);
  const bom = buildBOM(design, schedule);
  const errors = tk.flags.filter((f) => f.severity === "error");
  const warnings = tk.flags.filter((f) => f.severity === "warn");
  const report = { ok: errors.length === 0, errors: errors.map((f) => f.message), warnings: warnings.map((f) => f.message) };
  const meta = {
    sheets: [
      { id: "A-001", title: "Cover & General Notes" },
      { id: "A-101", title: "Floor Plan" },
      { id: "A-102", title: "Roof Plan" },
      { id: "A-103", title: "Sections" },
      { id: "A-201", title: "Elevations" },
      { id: "A-202", title: "Site Plan" },
      { id: "A-301", title: "Takeoff & Cost Summary" },
      { id: "A-302", title: "BOM / Cut List" },
      { id: "A-401", title: "Schedules" },
      { id: "A-402", title: "Details" },
    ],
  };
  const date = typeof opts.date === "string" && opts.date.trim() ? opts.date.trim() : SHEET_DATE_DEFAULT;
  const projectName = design.name || "SELM Project";
  const frame = (id, title, subtitle, body, scale) => sheetFrame({ id, title, subtitle, body, projectName, date, scale });
  const sheets = [];
  sheets.push({ id: "A-001", title: "Cover & General Notes", svg: frame("A-001", "Cover & General Notes", "Deterministic construction pack", coverSheet(design, schedule, tk, { ...meta, report }), "NTS") });
  const planInner = renderPlanSVG(design, { width: 1320, height: 640, theme: "light", schedule, showTitle: false, title: "Floor Plan" });
  const planBody = planInner.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  sheets.push({ id: "A-101", title: "Floor Plan", svg: frame("A-101", "Floor Plan", "Denah lantai · dimensi mm", `<g transform="translate(40,96)">${planBody}</g>`, "1:100") });
  sheets.push({ id: "A-102", title: "Roof Plan", svg: frame("A-102", "Roof Plan", "Rencana atap & kemiringan", roofPlanSheet(design), "1:100") });
  sheets.push({ id: "A-103", title: "Sections", svg: frame("A-103", "Sections", "Potongan bangunan · dimensi utama", sectionsSheet(design), "1:100") });
  sheets.push({ id: "A-201", title: "Elevations", svg: frame("A-201", "Elevations", "Tampak depan / kanan / belakang / kiri", elevationsSheet(design), "1:100") });
  sheets.push({ id: "A-202", title: "Site Plan", svg: frame("A-202", "Site Plan", "Site, footprint, akses & orientasi", sitePlanSheet(design), "1:200") });
  sheets.push({ id: "A-301", title: "Takeoff & Cost Summary", svg: frame("A-301", "Takeoff & Cost Summary", "Quantity takeoff deterministik + 5D cost", takeoffSheet(design, schedule, tk), "NTS") });
  sheets.push({ id: "A-302", title: "BOM / Cut List", svg: frame("A-302", "BOM / Cut List", "Kit of parts · cut list", bomSheet(design, schedule, bom), "NTS") });
  sheets.push({ id: "A-401", title: "Schedules", svg: frame("A-401", "Schedules", "Door / window / wall schedule", schedulesSheet(design), "NTS") });
  sheets.push({ id: "A-402", title: "Details", svg: frame("A-402", "Details", "Wall / floor / roof / column / beam / stair", detailsSheet(design), "NTS") });
  return { sheets, takeoff: tk, bom, html: sheetsHTML(sheets, design) };
}
