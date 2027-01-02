import { polygonArea, polygonCentroid, round, fmtNum, deg2rad } from "./math.js";
import { solidsBounds, solidToTriangles, solidBounds } from "./solids.js";
import { resolveMaterial } from "./materials.js";
import { DESIGN_STAMP } from "./design-graph.js";

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function planBounds(design) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const add = (x, y) => {
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (x < minX) minX = x; if (y < minY) minY = y;
    if (x > maxX) maxX = x; if (y > maxY) maxY = y;
  };
  for (const el of design.elements) {
    if (el.type === "label") { add(el.params.x, el.params.y); continue; }
    if (el.type === "polyline") { for (const p of el.params?.points || []) add(p[0], p[1]); continue; }
    if (el.type === "mesh") {
      const mesh = el.params?.mesh ?? el.params;
      for (const p of mesh?.vertices || []) add(p[0], p[1]);
      continue;
    }
    if (el.type === "road") { for (const p of el.params.centerline) { add(p.x - el.params.width / 2, p.y - el.params.width / 2); add(p.x + el.params.width / 2, p.y + el.params.width / 2); } }
    if (el.type === "roof") { const p = el.params; add(p.x - p.overhang, p.y - p.overhang); add(p.x + p.w + p.overhang, p.y + p.d + p.overhang); }
    for (const s of el.solids || []) {
      for (const v of s.vertices) add(v[0], v[1]);
    }
  }
  if (!Number.isFinite(minX)) return { minX: 0, minY: 0, maxX: 10000, maxY: 8000, w: 10000, d: 8000 };
  return { minX, minY, maxX, maxY, w: maxX - minX, d: maxY - minY };
}

export function renderPlanSVG(design, opts = {}) {
  const W = opts.width || 1400;
  const H = opts.height || 900;
  const pad = opts.padding ?? 70;
  const dark = opts.theme !== "light";
  const bg = dark ? "#0d1117" : "#f7f5f0";
  const ink = dark ? "#e6edf3" : "#1f2328";
  const muted = dark ? "#8b949e" : "#6b7280";
  const gridCol = dark ? "#1c2430" : "#e5e0d5";
  const b = planBounds(design);
  const scale = Math.min((W - pad * 2) / Math.max(b.w, 1), (H - pad * 2) / Math.max(b.d, 1));
  const ox = pad + (W - pad * 2 - b.w * scale) / 2;
  const oy = pad + (H - pad * 2 - b.d * scale) / 2;
  const X = (x) => round(ox + (x - b.minX) * scale, 2);
  const Y = (y) => round(H - oy - (y - b.minY) * scale, 2);
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, SFMono-Regular, Menlo, Consolas, monospace">`);
  parts.push(`<rect width="${W}" height="${H}" fill="${bg}"/>`);
  if (opts.showGrid !== false) {
    const step = opts.gridStep || 1000;
    parts.push(`<g stroke="${gridCol}" stroke-width="1">`);
    for (let x = Math.floor(b.minX / step) * step; x <= b.maxX + step; x += step) {
      parts.push(`<line x1="${X(x)}" y1="${Y(b.minY)}" x2="${X(x)}" y2="${Y(b.maxY)}"/>`);
    }
    for (let y = Math.floor(b.minY / step) * step; y <= b.maxY + step; y += step) {
      parts.push(`<line x1="${X(b.minX)}" y1="${Y(y)}" x2="${X(b.maxX)}" y2="${Y(y)}"/>`);
    }
    parts.push("</g>");
  }
  const order = ["floor", "road", "roof", "wall", "column", "beam", "stair", "asset", "door", "window", "polyline", "label"];
  const sorted = design.elements.slice().sort((a, c) => order.indexOf(a.type) - order.indexOf(c.type));
  const schedMap = new Map((opts.schedule?.elements || []).map((e) => [e.id, e]));
  const attr = (el) => {
    const s = schedMap.get(el.id);
    const phase = s?.phase || el.phase || "";
    return ` class="el" data-id="${esc(el.id)}" data-type="${esc(el.type)}" data-layer="${esc(el.layer || "0")}" data-phase="${esc(phase)}"${s ? ` data-start="${s.startDay}" data-end="${s.endDay}"` : ""}`;
  };
  for (const el of sorted) {
    const mat = resolveMaterial(design, el.material);
    if (el.type === "floor" && el.params?.polygon) {
      const pts = el.params.polygon.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
      parts.push(`<polygon${attr(el)} points="${pts}" fill="${mat.color}" fill-opacity="0.22" stroke="${mat.color}" stroke-opacity="0.55" stroke-width="1.5"/>`);
    } else if (el.type === "road") {
      const p = el.params;
      const pts = p.centerline;
      const left = [], right = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b.x - a.x, dy = b.y - a.y;
        const L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L;
        left.push([pts[i].x + nx * p.width / 2, pts[i].y + ny * p.width / 2]);
        right.push([pts[i].x - nx * p.width / 2, pts[i].y - ny * p.width / 2]);
      }
      const poly = [...left, ...right.slice().reverse()];
      const polyStr = poly.map((q) => `${X(q[0])},${Y(q[1])}`).join(" ");
      parts.push(`<polygon${attr(el)} points="${polyStr}" fill="${mat.color}" fill-opacity="0.88" stroke="${mat.color}" stroke-width="1.5"/>`);
      const leftStr = left.map((q) => `${X(q[0])},${Y(q[1])}`).join(" ");
      const rightStr = right.map((q) => `${X(q[0])},${Y(q[1])}`).join(" ");
      parts.push(`<polyline${attr(el)} points="${leftStr}" fill="none" stroke="#8b9bb0" stroke-width="2" opacity="0.8"/>`);
      parts.push(`<polyline${attr(el)} points="${rightStr}" fill="none" stroke="#8b9bb0" stroke-width="2" opacity="0.8"/>`);
      const centerStr = pts.map((q) => `${X(q.x)},${Y(q.y)}`).join(" ");
      parts.push(`<polyline${attr(el)} points="${centerStr}" fill="none" stroke="#f0c040" stroke-width="${Math.max(1.5, 100 * scale)}" stroke-dasharray="${Math.max(6, 2000 * scale)} ${Math.max(6, 2000 * scale)}" opacity="0.95"/>`);
    } else if (el.type === "roof") {
      const p = el.params;
      const x0 = p.x - p.overhang, y0 = p.y - p.overhang, x1 = p.x + p.w + p.overhang, y1 = p.y + p.d + p.overhang;
      parts.push(`<polygon${attr(el)} points="${X(x0)},${Y(y0)} ${X(x1)},${Y(y0)} ${X(x1)},${Y(y1)} ${X(x0)},${Y(y1)}" fill="none" stroke="${mat.color}" stroke-width="2" stroke-dasharray="8 5" opacity="0.85"/>`);
    } else if (el.type === "wall") {
      for (const s of el.solids || []) {
        const pts = s.vertices.slice(0, 4).map((v) => `${X(v[0])},${Y(v[1])}`).join(" ");
        parts.push(`<polygon${attr(el)} points="${pts}" fill="${mat.color}" stroke="${dark ? "#0d1117" : "#ffffff"}" stroke-width="0.8"/>`);
      }
      const p = el.params;
      for (const o of p.openings || []) {
        const [x1, y1] = p.start, [x2, y2] = p.end;
        const L = p.length || Math.hypot(x2 - x1, y2 - y1);
        const dx = (x2 - x1) / L, dy = (y2 - y1) / L;
        const px = -dy * p.thickness / 2, py = dx * p.thickness / 2;
        const a = [x1 + dx * o.offset, y1 + dy * o.offset];
        const c = [x1 + dx * (o.offset + o.width), y1 + dy * (o.offset + o.width)];
        const col = o.kind === "window" ? "#7fb3d5" : "#f0c040";
        parts.push(`<line${attr(el)} x1="${X(a[0] - px)}" y1="${Y(a[1] - py)}" x2="${X(a[0] + px)}" y2="${Y(a[1] + py)}" stroke="${col}" stroke-width="3"/>`);
        parts.push(`<line${attr(el)} x1="${X(c[0] - px)}" y1="${Y(c[1] - py)}" x2="${X(c[0] + px)}" y2="${Y(c[1] + py)}" stroke="${col}" stroke-width="3"/>`);
        parts.push(`<line${attr(el)} x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(c[0])}" y2="${Y(c[1])}" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 3"/>`);
      }
    } else if (el.type === "column" || el.type === "beam" || el.type === "stair" || el.type === "asset" || el.type === "door" || el.type === "window") {
      for (const s of el.solids || []) {
        const pts = s.vertices.slice(0, 4).map((v) => `${X(v[0])},${Y(v[1])}`).join(" ");
        parts.push(`<polygon${attr(el)} points="${pts}" fill="${mat.color}" fill-opacity="0.75" stroke="${ink}" stroke-opacity="0.35" stroke-width="0.8"/>`);
      }
    } else if (el.type === "polyline") {
      const pts = el.params.points.map((p) => `${X(p[0])},${Y(p[1])}`).join(" ");
      parts.push(`<polyline${attr(el)} points="${pts}" fill="none" stroke="${mat.color}" stroke-width="2"/>`);
    } else if (el.type === "label") {
      const p = el.params;
      const fs = Math.max(10, Math.min(18, 220 * scale));
      parts.push(`<text${attr(el)} x="${X(p.x)}" y="${Y(p.y)}" fill="${ink}" font-size="${fs}" text-anchor="middle" font-weight="600" opacity="0.9">${esc(p.text)}</text>`);
    }
  }
  if (opts.showDimensions !== false) {
    const yDim = Y(b.minY) + 26;
    const xDim = X(b.minX) - 26;
    parts.push(`<g stroke="${muted}" stroke-width="1" fill="${muted}" font-size="11">`);
    parts.push(`<line x1="${X(b.minX)}" y1="${yDim}" x2="${X(b.maxX)}" y2="${yDim}"/>`);
    parts.push(`<line x1="${X(b.minX)}" y1="${yDim - 5}" x2="${X(b.minX)}" y2="${yDim + 5}"/>`);
    parts.push(`<line x1="${X(b.maxX)}" y1="${yDim - 5}" x2="${X(b.maxX)}" y2="${yDim + 5}"/>`);
    parts.push(`<text x="${(X(b.minX) + X(b.maxX)) / 2}" y="${yDim - 6}" text-anchor="middle" stroke="none">${fmtNum(b.w / 1000, 2)} m</text>`);
    parts.push(`<line x1="${xDim}" y1="${Y(b.minY)}" x2="${xDim}" y2="${Y(b.maxY)}"/>`);
    parts.push(`<line x1="${xDim - 5}" y1="${Y(b.minY)}" x2="${xDim + 5}" y2="${Y(b.minY)}"/>`);
    parts.push(`<line x1="${xDim - 5}" y1="${Y(b.maxY)}" x2="${xDim + 5}" y2="${Y(b.maxY)}"/>`);
    parts.push(`<text x="${xDim - 8}" y="${(Y(b.minY) + Y(b.maxY)) / 2}" text-anchor="middle" stroke="none" transform="rotate(-90 ${xDim - 8} ${(Y(b.minY) + Y(b.maxY)) / 2})">${fmtNum(b.d / 1000, 2)} m</text>`);
    parts.push("</g>");
  }
  const title = opts.title || design.name || "SELM";
  if (opts.showTitle !== false) {
    parts.push(`<g font-size="12" fill="${muted}">`);
    parts.push(`<text x="${pad}" y="28" fill="${ink}" font-size="16" font-weight="700">${esc(title)}</text>`);
    parts.push(`<text x="${pad}" y="46">SELM deterministic plan render · ${design.elements.length} elements · ${fmtNum(b.w / 1000, 2)} × ${fmtNum(b.d / 1000, 2)} m</text>`);
    parts.push(`<text x="${W - pad}" y="28" text-anchor="end">${DESIGN_STAMP.slice(0, 10)}</text>`);
    parts.push("</g>");
  }
  parts.push("</svg>");
  return parts.join("\n");
}

function shade(hex, factor) {
  const h = String(hex || "#cccccc").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16), g = parseInt(full.slice(2, 4), 16), b = parseInt(full.slice(4, 6), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * factor)));
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}

export function renderAxonSVG(design, opts = {}) {
  const W = opts.width || 900;
  const H = opts.height || 640;
  const pad = opts.padding ?? 40;
  const dark = opts.theme !== "light";
  const bg = dark ? "#0d1117" : "#f7f5f0";
  const ink = dark ? "#e6edf3" : "#1f2328";
  const az = deg2rad(opts.azimuth ?? 45);
  const el = deg2rad(opts.elevation ?? 35);
  const cosA = Math.cos(az), sinA = Math.sin(az);
  const cosE = Math.cos(el), sinE = Math.sin(el);
  const project = ([x, y, z]) => {
    const rx = x * cosA - y * sinA;
    const ry = x * sinA + y * cosA;
    return [rx, -(z * cosE - ry * sinE)];
  };
  const faces = [];
  for (const e of design.elements) {
    const mat = resolveMaterial(design, e.material);
    for (const s of e.solids || []) {
      for (const f of s.faces) {
        if (f.length < 3) continue;
        const pts3 = f.map((i) => s.vertices[i]);
        const proj = pts3.map(project);
        const depth = pts3.reduce((sum, p) => sum + p[0] * sinA + p[1] * cosA + p[2] * 0.5, 0) / pts3.length;
        const a = pts3[0], b = pts3[1], c = pts3[2];
        const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
        const nl = Math.hypot(...n) || 1;
        const light = Math.max(0.35, Math.min(1.25, 0.55 + 0.55 * Math.abs((n[0] * 0.4 + n[1] * 0.5 + n[2] * 0.8) / nl)));
        faces.push({ proj, depth, color: shade(mat.color, light), opacity: mat.opacity ?? 1, type: e.type });
      }
    }
  }
  faces.sort((a, b) => a.depth - b.depth);
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const f of faces) for (const p of f.proj) {
    if (p[0] < minX) minX = p[0]; if (p[1] < minY) minY = p[1];
    if (p[0] > maxX) maxX = p[0]; if (p[1] > maxY) maxY = p[1];
  }
  if (!Number.isFinite(minX)) { minX = 0; minY = 0; maxX = 1; maxY = 1; }
  const scale = Math.min((W - pad * 2) / Math.max(maxX - minX, 1), (H - pad * 2) / Math.max(maxY - minY, 1));
  const ox = pad + (W - pad * 2 - (maxX - minX) * scale) / 2;
  const oy = pad + (H - pad * 2 - (maxY - minY) * scale) / 2;
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" font-family="ui-monospace, Menlo, Consolas, monospace">`);
  parts.push(`<rect width="${W}" height="${H}" fill="${bg}"/>`);
  for (const f of faces) {
    const pts = f.proj.map((p) => `${round(ox + (p[0] - minX) * scale, 2)},${round(oy + (p[1] - minY) * scale, 2)}`).join(" ");
    parts.push(`<polygon points="${pts}" fill="${f.color}" fill-opacity="${f.opacity}" stroke="${dark ? "#0d1117" : "#ffffff"}" stroke-width="0.5" stroke-opacity="0.55"/>`);
  }
  parts.push(`<text x="${pad}" y="24" fill="${ink}" font-size="13" font-weight="700">${esc(opts.title || design.name || "SELM")} · axon</text>`);
  parts.push("</svg>");
  return parts.join("\n");
}

export const PALETTES = {
  modern: { name: "Modern Concrete", colors: { brick: "#c9c2b6", concrete: "#a8a8a8", wood: "#a9744f", glass: "#7fb3d5", steel: "#5c6b7a", tile: "#b5563a", plaster: "#ece7dd", asphalt: "#3b3f45", grass: "#5a8f5a", fabric: "#5b6c8f" } },
  tropical: { name: "Tropical Warm", colors: { brick: "#c97b4a", concrete: "#b8b0a0", wood: "#8b5a2b", glass: "#6fc3c9", steel: "#4d5d53", tile: "#d2693c", plaster: "#f3ead8", asphalt: "#4a4a42", grass: "#4f8a4f", fabric: "#2f7f7a" } },
  industrial: { name: "Industrial Loft", colors: { brick: "#8f4a32", concrete: "#8d8d8d", wood: "#6f4e37", glass: "#8aa7b8", steel: "#4b5563", tile: "#7a4a3a", plaster: "#d6d1c7", asphalt: "#2f3237", grass: "#5b7a5b", fabric: "#4b5563" } },
  minimal: { name: "Minimal White", colors: { brick: "#e8e4dc", concrete: "#d0cdc6", wood: "#c9a77c", glass: "#a9cfe0", steel: "#9aa3ad", tile: "#d9d2c5", plaster: "#faf8f4", asphalt: "#6b6f75", grass: "#8fbf8f", fabric: "#b8c0cc" } },
  dusk: { name: "Dusk Terracotta", colors: { brick: "#b5651d", concrete: "#8f8a82", wood: "#7a4b2a", glass: "#5f8fb0", steel: "#4a5568", tile: "#c96f4a", plaster: "#e8dcc8", asphalt: "#33363b", grass: "#4a7a4a", fabric: "#7a5c8f" } },
};

export function renderConcept(design, { count = 3, style = "all" } = {}) {
  const keys = style && style !== "all" && PALETTES[style] ? [style] : Object.keys(PALETTES).slice(0, count);
  const variants = keys.map((key, i) => {
    const pal = PALETTES[key];
    const clone = JSON.parse(JSON.stringify(design));
    for (const [mat, color] of Object.entries(pal.colors)) {
      clone.materials[mat] = { ...(clone.materials[mat] || {}), color };
    }
    const svg = renderAxonSVG(clone, { width: 520, height: 360, azimuth: 35 + i * 18, elevation: 32, title: pal.name });
    return { id: key, name: pal.name, palette: pal.colors, svg };
  });
  return { variants };
}

export function animationHTML(design, { duration = 8, fps = 24, title } = {}) {
  const solids = design.elements.flatMap((e) => (e.solids || []).map((s) => ({
    vertices: s.vertices,
    faces: s.faces,
    color: resolveMaterial(design, e.material).color,
    opacity: resolveMaterial(design, e.material).opacity ?? 1,
  })));
  const data = JSON.stringify({ solids, duration, fps }).replace(/</g, "\\u003c");
  return `<!doctype html>
<html lang="id"><head><meta charset="utf-8"><title>${esc(title || design.name || "SELM")} — AIA animation</title>
<style>html,body{margin:0;height:100%;background:#0d1117;color:#e6edf3;font-family:ui-monospace,Menlo,Consolas,monospace;overflow:hidden}canvas{display:block;width:100vw;height:100vh}.hud{position:fixed;left:16px;top:14px;font-size:12px;opacity:.8}.bar{position:fixed;left:16px;right:16px;bottom:14px;display:flex;gap:10px;align-items:center}input[type=range]{flex:1}</style></head>
<body><canvas id="c"></canvas><div class="hud">SELM AIA · deterministic camera orbit · <span id="t">0.0</span>s</div>
<div class="bar"><button id="play">Play / Pause</button><input id="s" type="range" min="0" max="${duration}" step="0.01" value="0"><span id="fps">${fps} fps</span></div>
<script>
const DATA = ${data};
const cv = document.getElementById("c"), ctx = cv.getContext("2d");
let t = 0, playing = true, last = performance.now();
function resize(){ cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; ctx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0); }
addEventListener("resize", resize); resize();
function shade(hex, f){ const h=hex.replace("#",""); const n=h.length===3?h.split("").map(c=>c+c).join(""):h.padEnd(6,"c").slice(0,6); const r=parseInt(n.slice(0,2),16),g=parseInt(n.slice(2,4),16),b=parseInt(n.slice(4,6),16); return "rgb("+[r,g,b].map(v=>Math.max(0,Math.min(255,Math.round(v*f)))).join(",")+")"; }
function draw(time){
  const W = innerWidth, H = innerHeight;
  ctx.fillStyle = "#0d1117"; ctx.fillRect(0,0,W,H);
  const az = (time / DATA.duration) * Math.PI * 2 + 0.6;
  const el = 0.55 + Math.sin(time * 0.7) * 0.12;
  const cosA=Math.cos(az), sinA=Math.sin(az), cosE=Math.cos(el), sinE=Math.sin(el);
  const proj = (p) => { const rx = p[0]*cosA - p[1]*sinA; const ry = p[0]*sinA + p[1]*cosA; return [rx, -(p[2]*cosE - ry*sinE)]; };
  const faces = [];
  for (const s of DATA.solids) for (const f of s.faces) {
    if (f.length < 3) continue;
    const pts3 = f.map(i => s.vertices[i]);
    const projPts = pts3.map(proj);
    const depth = pts3.reduce((a,p)=>a+p[0]*sinA+p[1]*cosA+p[2]*0.5,0)/pts3.length;
    const a=pts3[0],b=pts3[1],c=pts3[2];
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
    const nl=Math.hypot(...n)||1;
    const light=Math.max(0.35,Math.min(1.25,0.55+0.55*Math.abs((n[0]*0.4+n[1]*0.5+n[2]*0.8)/nl)));
    faces.push({projPts, depth, color: shade(s.color, light), opacity: s.opacity});
  }
  faces.sort((a,b)=>a.depth-b.depth);
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for (const f of faces) for (const p of f.projPts){ if(p[0]<minX)minX=p[0]; if(p[1]<minY)minY=p[1]; if(p[0]>maxX)maxX=p[0]; if(p[1]>maxY)maxY=p[1]; }
  if(!isFinite(minX)){minX=0;minY=0;maxX=1;maxY=1;}
  const sc = Math.min((W-120)/Math.max(maxX-minX,1),(H-140)/Math.max(maxY-minY,1));
  const ox = 60+(W-120-(maxX-minX)*sc)/2, oy = 70+(H-140-(maxY-minY)*sc)/2;
  for (const f of faces) {
    ctx.beginPath();
    f.projPts.forEach((p,i)=>{ const x=ox+(p[0]-minX)*sc, y=oy+(p[1]-minY)*sc; if(i===0)ctx.moveTo(x,y); else ctx.lineTo(x,y); });
    ctx.closePath(); ctx.fillStyle=f.color; ctx.globalAlpha=f.opacity; ctx.fill(); ctx.globalAlpha=1; ctx.strokeStyle="rgba(13,17,23,.55)"; ctx.lineWidth=0.6; ctx.stroke();
  }
}
function loop(now){ const dt=(now-last)/1000; last=now; if(playing){ t=(t+dt)%DATA.duration; document.getElementById("s").value=t; } document.getElementById("t").textContent=t.toFixed(1); draw(t); requestAnimationFrame(loop); }
document.getElementById("s").addEventListener("input",e=>{ t=parseFloat(e.target.value); playing=false; });
document.getElementById("play").addEventListener("click",()=>{ playing=!playing; });
requestAnimationFrame(loop);
</script></body></html>`;
}
