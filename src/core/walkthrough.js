import { createHash } from "node:crypto";
import { polygonArea } from "./math.js";

export const WALK_DEFAULTS = {
  EYE_HEIGHT_MM: 1650,
  RADIUS_MM: 220,
  MOVE_SPEED_MM_PER_SEC: 1400,
  TURN_DEG_PER_SEC: 90,
  FOV_DEG: 66,
  RAY_COUNT: 120,
  MAX_DIST_MM: 12000,
};

export const WALK_HONESTY_NOTES = [
  "Raycaster 2D kamera orang pertama di browser (tanpa WebGL), bukan path tracer PBR — itu jalur Rust.",
  "Tanpa tekstur PBR, tanpa collision 3D (tangga/lantai atas), tanpa bayangan; hanya tinggi mata dan tinggi dinding.",
  "Kontrol: WASD/panah untuk gerak, mouse-drag untuk yaw, E untuk pintu; semua deterministik tanpa dependency.",
];

function round1(v) {
  return Math.round((Number(v) || 0) * 10) / 10;
}

function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function pointInPolygon(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function polygonCentroid(poly) {
  let twiceArea = 0, cx = 0, cy = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const f = a[0] * b[1] - b[0] * a[1];
    twiceArea += f;
    cx += (a[0] + b[0]) * f;
    cy += (a[1] + b[1]) * f;
  }
  if (Math.abs(twiceArea) < 1e-9) {
    const n = Math.max(1, poly.length);
    return { x: Math.round(poly.reduce((s, p) => s + p[0], 0) / n), y: Math.round(poly.reduce((s, p) => s + p[1], 0) / n) };
  }
  return { x: Math.round(cx / (3 * twiceArea)), y: Math.round(cy / (3 * twiceArea)) };
}

function labelPoints(design) {
  return (design?.elements || [])
    .filter((el) => el.type === "label")
    .map((el) => ({ x: Number(el.params?.x) || 0, y: Number(el.params?.y) || 0, text: String(el.params?.text || el.params?.room || "") }));
}

export function walkRooms(design) {
  const labels = labelPoints(design);
  const out = [];
  for (const el of design?.elements || []) {
    if (el.type !== "floor") continue;
    let poly = Array.isArray(el.params?.polygon) ? el.params.polygon.map((p) => [Number(p[0]), Number(p[1])]) : null;
    if ((!poly || poly.length < 3) && el.params?.room) {
      const r = el.params.room;
      poly = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
    }
    if (!poly || poly.length < 3) continue;
    const centroid = polygonCentroid(poly);
    const label = labels.find((l) => pointInPolygon(l.x, l.y, poly));
    const rawName = label?.text || String(el.name || "").replace(/^Floor\s+/i, "") || el.id || "room";
    out.push({
      id: el.id,
      name: rawName,
      polygon: poly,
      areaM2: round2(polygonArea(poly) / 1e6),
      centroid,
    });
  }
  return out;
}

export function walkSegments(design) {
  const out = [];
  for (const el of design?.elements || []) {
    if (el.type !== "wall") continue;
    const p = el.params || {};
    const start = p.start, end = p.end;
    if (!Array.isArray(start) || !Array.isArray(end)) continue;
    const sx = Number(start[0]) || 0, sy = Number(start[1]) || 0;
    const ex = Number(end[0]) || 0, ey = Number(end[1]) || 0;
    const dx = ex - sx, dy = ey - sy;
    const L = Math.hypot(dx, dy);
    if (!(L > 0)) continue;
    const ux = dx / L, uy = dy / L;
    const px = -uy, py = ux;
    const half = (Number(p.thickness) || 150) / 2;
    const height = Number(p.height) || 2800;
    const openings = (p.openings || [])
      .map((o) => ({ kind: o.kind === "window" ? "window" : "door", start: Number(o.offset) || 0, end: (Number(o.offset) || 0) + (Number(o.width) || 0) }))
      .sort((a, b) => a.start - b.start);
    for (const side of [-1, 1]) {
      const ox = sx + px * half * side, oy = sy + py * half * side;
      const spans = [];
      let cursor = 0;
      for (const o of openings) {
        const s = Math.max(0, o.start), e = Math.min(L, o.end);
        if (s > cursor) spans.push({ start: cursor, end: s, kind: "wall", solid: true });
        if (e > s) spans.push({ start: s, end: e, kind: o.kind, solid: o.kind !== "door" });
        cursor = Math.max(cursor, e);
      }
      if (cursor < L) spans.push({ start: cursor, end: L, kind: "wall", solid: true });
      for (const span of spans) {
        if (span.end - span.start < 1) continue;
        out.push({
          x1: round1(ox + ux * span.start),
          y1: round1(oy + uy * span.start),
          x2: round1(ox + ux * span.end),
          y2: round1(oy + uy * span.end),
          kind: span.kind,
          height,
          wallId: el.id,
          wall: el.name || el.id,
          solid: span.solid,
        });
      }
    }
  }
  return out;
}

export function buildWalkthrough(design, opts = {}) {
  const segments = walkSegments(design);
  if (!segments.length) return { ok: false, error: "No walls in design" };
  const rooms = walkRooms(design);
  const largest = rooms.slice().sort((a, b) => b.areaM2 - a.areaM2 || a.name.localeCompare(b.name))[0];
  const spawn = largest
    ? { x: largest.centroid.x, y: largest.centroid.y, z: 0, yawDeg: 0 }
    : { x: 0, y: 0, z: 0, yawDeg: 0 };
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity, maxH = 0;
  for (const s of segments) {
    minX = Math.min(minX, s.x1, s.x2); maxX = Math.max(maxX, s.x1, s.x2);
    minY = Math.min(minY, s.y1, s.y2); maxY = Math.max(maxY, s.y1, s.y2);
    maxH = Math.max(maxH, s.height || 0);
  }
  const bounds = {
    min: [Math.round(minX), Math.round(minY), 0],
    max: [Math.round(maxX), Math.round(maxY), Math.round(maxH)],
  };
  const wallSegs = segments.filter((s) => s.kind === "wall");
  const doorSegs = segments.filter((s) => s.kind === "door");
  const windowSegs = segments.filter((s) => s.kind === "window");
  const doors = (design?.elements || [])
    .filter((el) => el.type === "wall")
    .reduce((n, el) => n + (el.params?.openings || []).filter((o) => o.kind !== "window").length, 0);
  const walk = {
    ok: true,
    spawn,
    bounds,
    segments,
    segmentCounts: { wall: wallSegs.length, door: doorSegs.length, window: windowSegs.length },
    rooms,
    doors,
    autoTour: [],
    defaults: { ...WALK_DEFAULTS },
    honesty: [...WALK_HONESTY_NOTES],
    hash: "",
  };
  const ordered = rooms.slice().sort((a, b) => b.areaM2 - a.areaM2 || a.name.localeCompare(b.name));
  const tour = [{ x: spawn.x, y: spawn.y }];
  for (const r of ordered) {
    if (tour.length >= 6) break;
    if (Math.abs(r.centroid.x - spawn.x) < 1 && Math.abs(r.centroid.y - spawn.y) < 1) continue;
    tour.push({ x: r.centroid.x, y: r.centroid.y });
  }
  for (const d of doorSegs) {
    if (tour.length >= 8) break;
    tour.push({ x: Math.round((d.x1 + d.x2) / 2), y: Math.round((d.y1 + d.y2) / 2) });
  }
  walk.autoTour = tour;
  walk.hash = createHash("sha256")
    .update(JSON.stringify({ segments, spawn }))
    .digest("hex")
    .slice(0, 12);
  return walk;
}

export function castRay(walk, pose, maxDistMm = WALK_DEFAULTS.MAX_DIST_MM) {
  const segs = walk?.segments || [];
  const x = Number(pose?.x) || 0, y = Number(pose?.y) || 0;
  const yawRad = ((Number(pose?.yawDeg) || 0) * Math.PI) / 180;
  const dx = Math.cos(yawRad), dy = Math.sin(yawRad);
  const maxD = Number(maxDistMm) || WALK_DEFAULTS.MAX_DIST_MM;
  let best = null;
  for (const s of segs) {
    const sx = s.x2 - s.x1, sy = s.y2 - s.y1;
    const denom = dx * sy - dy * sx;
    if (Math.abs(denom) < 1e-12) continue;
    const t = ((s.x1 - x) * sy - (s.y1 - y) * sx) / denom;
    const u = ((s.x1 - x) * dy - (s.y1 - y) * dx) / denom;
    if (t <= 0.5 || u < 0 || u > 1) continue;
    if (t > maxD) continue;
    if (!best || t < best.dist) best = { dist: Math.round(t), kind: s.kind };
  }
  return best || { dist: null, kind: null };
}

export function castRays(walk, pose, { rayCount = WALK_DEFAULTS.RAY_COUNT, maxDistMm = WALK_DEFAULTS.MAX_DIST_MM } = {}) {
  const n = Math.max(1, Math.round(Number(rayCount) || WALK_DEFAULTS.RAY_COUNT));
  const fov = WALK_DEFAULTS.FOV_DEG;
  const baseYaw = Number(pose?.yawDeg) || 0;
  const out = [];
  for (let i = 0; i < n; i++) {
    const angleDeg = baseYaw - fov / 2 + (fov * (i + 0.5)) / n;
    const hit = castRay(walk, { x: pose?.x, y: pose?.y, yawDeg: angleDeg }, maxDistMm);
    out.push({ angleDeg: round2(angleDeg), dist: hit.dist, kind: hit.kind });
  }
  return out;
}

export function roomAt(walk, x, y) {
  for (const r of walk?.rooms || []) {
    if (pointInPolygon(Number(x), Number(y), r.polygon)) return r.name;
  }
  return null;
}

export function walkthroughForRuntime(runtime) {
  return buildWalkthrough(runtime.project.design, {});
}

export function walkthroughToHTML(walk, { title = "" } = {}) {
  const w = walk || {};
  if (w.ok === false) return "";
  const data = JSON.stringify({
    spawn: w.spawn || { x: 0, y: 0, z: 0, yawDeg: 0 },
    bounds: w.bounds || { min: [0, 0, 0], max: [0, 0, 0] },
    segments: w.segments || [],
    rooms: w.rooms || [],
    autoTour: w.autoTour || [],
    defaults: w.defaults || WALK_DEFAULTS,
    hash: w.hash || "",
  }).replace(/</g, "\\u003c");
  const pageTitle = title || "SELM Walkthrough";
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(pageTitle)}</title>
<style>
* { box-sizing: border-box; }
html, body { margin: 0; height: 100%; overflow: hidden; background: #0b0f14; color: #e6edf3; font-family: ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
canvas#view { display: block; width: 100vw; height: 100vh; }
.hudcard { position: fixed; left: 14px; top: 14px; background: rgba(13,17,23,.78); border: 1px solid #30363d; border-radius: 8px; padding: 8px 12px; font-size: 12px; font-family: ui-monospace, Menlo, Consolas, monospace; line-height: 1.5; pointer-events: none; }
.hudcard b { color: #d29922; }
.minimap { position: fixed; right: 14px; top: 14px; width: 190px; height: 140px; background: rgba(13,17,23,.85); border: 1px solid #30363d; border-radius: 8px; }
.crosshair { position: fixed; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; pointer-events: none; }
.crosshair::before, .crosshair::after { content: ""; position: absolute; background: #d29922; opacity: .85; }
.crosshair::before { left: 6px; top: 0; width: 2px; height: 14px; }
.crosshair::after { top: 6px; left: 0; height: 2px; width: 14px; }
.controls { position: fixed; left: 14px; bottom: 14px; display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.controls button { background: #21262d; color: #e6edf3; border: 1px solid #30363d; border-radius: 6px; padding: 8px 12px; font-size: 12px; cursor: pointer; }
.controls button:hover { border-color: #d29922; }
.controls button.active { background: #d29922; color: #0d1117; border-color: #d29922; font-weight: 700; }
.help { font-size: 11px; color: #8b949e; max-width: 520px; line-height: 1.45; }
.honest { position: fixed; right: 14px; bottom: 14px; max-width: 300px; font-size: 10px; color: #8b949e; line-height: 1.4; }
@media print { .controls, .hudcard, .minimap, .honest, .crosshair { display: none !important; } body { background: #fff; } }
</style>
</head>
<body>
<canvas id="view"></canvas>
<div class="hudcard" id="hud">
  <div>pos <b id="hud-pos">0, 0</b> · yaw <b id="hud-yaw">0°</b></div>
  <div>ruang <b id="hud-room">—</b> · terdekat <b id="hud-dist">—</b></div>
  <div>fps <b id="hud-fps">0</b> · hash <b>${esc(w.hash || "")}</b></div>
</div>
<canvas class="minimap" id="minimap" width="190" height="140"></canvas>
<div class="crosshair"></div>
<div class="controls">
  <button id="btn-reset" type="button">Reset</button>
  <button id="btn-tour" type="button">Auto tour</button>
  <button id="btn-door" type="button">Pintu (E)</button>
  <span class="help">WASD / panah: gerak · drag mouse: lihat · E: buka/tutup pintu terdekat</span>
</div>
<div class="honest">Raycaster 2D kamera orang pertama (tanpa WebGL); bukan path tracer PBR, tanpa tekstur/bayangan/collision 3D. Ketinggian mata 1650 mm.</div>
<script>
(function () {
  var DATA = ${data};
  var W = DATA.defaults;
  var segs = DATA.segments;
  var view = document.getElementById('view'), ctx = view.getContext('2d');
  var mini = document.getElementById('minimap'), mctx = mini.getContext('2d');
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var state = { x: DATA.spawn.x, y: DATA.spawn.y, yaw: DATA.spawn.yawDeg, trail: [], tour: false, tourIdx: 0, tourT: 0, dragging: false, lastX: 0 };
  var keys = {};
  var openDoors = {};
  var last = performance.now();
  var fpsAvg = 60;
  var distCache = [];

  function resize() {
    view.width = Math.floor(window.innerWidth * dpr);
    view.height = Math.floor(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function cast(x, y, angDeg) {
    var rad = (angDeg * Math.PI) / 180;
    var dx = Math.cos(rad), dy = Math.sin(rad);
    var best = null;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      var sx = s.x2 - s.x1, sy = s.y2 - s.y1;
      var den = dx * sy - dy * sx;
      if (Math.abs(den) < 1e-12) continue;
      var t = ((s.x1 - x) * sy - (s.y1 - y) * sx) / den;
      var u = ((s.x1 - x) * dy - (s.y1 - y) * dx) / den;
      if (t <= 0.5 || u < 0 || u > 1 || t > W.MAX_DIST_MM) continue;
      if (!best || t < best.dist) best = { dist: t, kind: s.kind, seg: s };
    }
    return best;
  }
  function roomAt(x, y) {
    for (var i = 0; i < DATA.rooms.length; i++) {
      var r = DATA.rooms[i], poly = r.polygon, inside = false;
      for (var a = 0, b = poly.length - 1; a < poly.length; b = a++) {
        var xi = poly[a][0], yi = poly[a][1], xj = poly[b][0], yj = poly[b][1];
        if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) inside = !inside;
      }
      if (inside) return r.name;
    }
    return null;
  }
  function collides(x, y) {
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s.kind === 'door' && s.solid === false) continue;
      var dx = s.x2 - s.x1, dy = s.y2 - s.y1;
      var len2 = dx * dx + dy * dy;
      if (len2 <= 1e-9) continue;
      var t = Math.max(0, Math.min(1, ((x - s.x1) * dx + (y - s.y1) * dy) / len2));
      var px = s.x1 + t * dx, py = s.y1 + t * dy;
      if (Math.hypot(x - px, y - py) < W.RADIUS_MM) return true;
    }
    return false;
  }
  function moveBy(dx, dy) {
    var nx = state.x + dx;
    if (!collides(nx, state.y)) state.x = nx;
    var ny = state.y + dy;
    if (!collides(state.x, ny)) state.y = ny;
  }
  function toggleDoor() {
    var best = null;
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s.kind !== 'door') continue;
      var dx = s.x2 - s.x1, dy = s.y2 - s.y1;
      var len2 = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((state.x - s.x1) * dx + (state.y - s.y1) * dy) / len2));
      var d = Math.hypot(state.x - (s.x1 + t * dx), state.y - (s.y1 + t * dy));
      if (d <= 900 && (!best || d < best.d)) best = { d: d, seg: s };
    }
    if (!best) return;
    var key = best.seg.wallId + '|' + best.seg.x1 + '|' + best.seg.y1 + '|' + best.seg.x2 + '|' + best.seg.y2;
    var next = best.seg.solid === false;
    for (var j = 0; j < segs.length; j++) {
      var s2 = segs[j];
      if (s2.kind === 'door' && s2.wallId === best.seg.wallId) {
        if (Math.abs(Math.round((s2.x1 + s2.x2) / 2) - Math.round((best.seg.x1 + best.seg.x2) / 2)) <= 1 && Math.abs(Math.round((s2.y1 + s2.y2) / 2) - Math.round((best.seg.y1 + best.seg.y2) / 2)) <= 1) s2.solid = next;
      }
    }
    openDoors[key] = next;
  }

  function draw() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var horizon = vh * 0.5;
    var sky = ctx.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#1b2735'); sky.addColorStop(1, '#7c93ab');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, vw, horizon);
    var floorGrad = ctx.createLinearGradient(0, horizon, 0, vh);
    floorGrad.addColorStop(0, '#2b2620'); floorGrad.addColorStop(1, '#7a6a55');
    ctx.fillStyle = floorGrad; ctx.fillRect(0, horizon, vw, vh - horizon);
    var cols = Math.min(320, Math.max(80, Math.floor(vw / 4)));
    var fov = W.FOV_DEG * Math.PI / 180;
    var colW = vw / cols;
    distCache = [];
    for (var c = 0; c < cols; c++) {
      var ang = state.yaw - W.FOV_DEG / 2 + (W.FOV_DEG * (c + 0.5)) / cols;
      var hit = cast(state.x, state.y, ang);
      if (!hit) continue;
      var dist = Math.max(60, hit.dist);
      var corrected = dist * Math.cos(((ang - state.yaw) * Math.PI) / 180);
      distCache.push(hit.dist);
      var h = Math.min(vh * 1.6, (W.EYE_HEIGHT_MM + 900) * 320 / corrected);
      var top = horizon - h * 0.72;
      var shade = Math.max(0.35, 1 - corrected / W.MAX_DIST_MM);
      var base = hit.kind === 'door' ? [181, 101, 29] : (hit.kind === 'window' ? [127, 179, 213] : [154, 154, 154]);
      var col = 'rgb(' + base.map(function (v) { return Math.round(v * shade); }).join(',') + ')';
      ctx.fillStyle = col;
      ctx.fillRect(c * colW - 0.5, top, colW + 1, h);
      if (hit.kind === 'window') {
        ctx.fillStyle = 'rgba(25,45,65,' + (0.35 * shade).toFixed(2) + ')';
        ctx.fillRect(c * colW - 0.5, top + h * 0.18, colW + 1, h * 0.45);
      }
      if (hit.kind === 'door') {
        ctx.fillStyle = 'rgba(40,24,10,' + (0.25 * shade).toFixed(2) + ')';
        ctx.fillRect(c * colW - 0.5, top + h * 0.2, colW + 1, h * 0.6);
      }
    }
    // minimap
    mctx.clearRect(0, 0, mini.width, mini.height);
    mctx.fillStyle = 'rgba(13,17,23,0.85)';
    mctx.fillRect(0, 0, mini.width, mini.height);
    var bmin = DATA.bounds.min, bmax = DATA.bounds.max;
    var spanX = Math.max(1, bmax[0] - bmin[0]), spanY = Math.max(1, bmax[1] - bmin[1]);
    var pad = 12;
    var sc = Math.min((mini.width - pad * 2) / spanX, (mini.height - pad * 2) / spanY);
    function mx(x) { return pad + (x - bmin[0]) * sc; }
    function my(y) { return mini.height - pad - (y - bmin[1]) * sc; }
    for (var i = 0; i < segs.length; i++) {
      var sg = segs[i];
      mctx.strokeStyle = sg.kind === 'door' ? '#b5651d' : (sg.kind === 'window' ? '#7fb3d5' : '#8b949e');
      mctx.lineWidth = sg.kind === 'wall' ? 1.4 : 1.8;
      mctx.beginPath(); mctx.moveTo(mx(sg.x1), my(sg.y1)); mctx.lineTo(mx(sg.x2), my(sg.y2)); mctx.stroke();
    }
    for (var t = 1; t < state.trail.length; t++) {
      mctx.strokeStyle = 'rgba(210,153,34,0.5)';
      mctx.beginPath(); mctx.moveTo(mx(state.trail[t - 1][0]), my(state.trail[t - 1][1])); mctx.lineTo(mx(state.trail[t][0]), my(state.trail[t][1])); mctx.stroke();
    }
    var px = mx(state.x), py = my(state.y);
    mctx.fillStyle = '#d29922';
    mctx.beginPath(); mctx.arc(px, py, 3.5, 0, Math.PI * 2); mctx.fill();
    mctx.strokeStyle = '#d29922';
    mctx.beginPath(); mctx.moveTo(px, py);
    mctx.lineTo(px + Math.cos(state.yaw * Math.PI / 180) * 14, py + Math.sin(state.yaw * Math.PI / 180) * 14); mctx.stroke();
  }

  function update(dt) {
    var speed = W.MOVE_SPEED_MM_PER_SEC * dt;
    if (state.tour) {
      var wp = DATA.autoTour[state.tourIdx] || DATA.autoTour[0];
      if (wp) {
        var dx = wp.x - state.x, dy = wp.y - state.y;
        var d = Math.hypot(dx, dy);
        if (d < 160) { state.tourIdx = (state.tourIdx + 1) % Math.max(1, DATA.autoTour.length); }
        else {
          state.yaw = Math.atan2(dy, dx) * 180 / Math.PI;
          var step = Math.min(d, speed * 0.8);
          moveBy((dx / d) * step, (dy / d) * step);
        }
      }
    } else {
      var turn = W.TURN_DEG_PER_SEC * dt;
      if (keys.ArrowLeft || keys.q) state.yaw -= turn;
      if (keys.ArrowRight || keys.e) state.yaw += turn;
      state.yaw = ((state.yaw % 360) + 360) % 360;
      var fwd = (keys.w || keys.ArrowUp ? 1 : 0) - (keys.s || keys.ArrowDown ? 1 : 0);
      var strafe = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
      if (fwd || strafe) {
        var rad = state.yaw * Math.PI / 180;
        var fx = Math.cos(rad), fy = Math.sin(rad);
        var rx = -Math.sin(rad), ry = Math.cos(rad);
        var mxv = (fx * fwd + rx * strafe * 0.8) * speed;
        var myv = (fy * fwd + ry * strafe * 0.8) * speed;
        moveBy(mxv, myv);
      }
    }
    if (!state.trail.length || Math.hypot(state.x - state.trail[state.trail.length - 1][0], state.y - state.trail[state.trail.length - 1][1]) > 120) {
      state.trail.push([Math.round(state.x), Math.round(state.y)]);
      if (state.trail.length > 200) state.trail.shift();
    }
  }

  function hud() {
    var el = document.getElementById('hud-pos'); if (el) el.textContent = Math.round(state.x) + ', ' + Math.round(state.y);
    var ey = document.getElementById('hud-yaw'); if (ey) ey.textContent = Math.round(state.yaw) + '°';
    var er = document.getElementById('hud-room'); if (er) er.textContent = roomAt(state.x, state.y) || '—';
    var hit = cast(state.x, state.y, state.yaw);
    var ed = document.getElementById('hud-dist'); if (ed) ed.textContent = hit ? Math.round(hit.dist) + ' mm (' + hit.kind + ')' : '—';
    var ef = document.getElementById('hud-fps'); if (ef) ef.textContent = Math.round(fpsAvg);
  }

  function frame(now) {
    var dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    fpsAvg = fpsAvg * 0.9 + (1 / dt) * 0.1;
    update(dt);
    draw();
    hud();
    window.requestAnimationFrame(frame);
  }

  window.addEventListener('keydown', function (ev) {
    var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    keys[k] = true;
    if (k === 'e') { toggleDoor(); }
    if (k === ' ') { ev.preventDefault(); document.getElementById('btn-tour').click(); }
    if (k === 'r') reset();
  });
  window.addEventListener('keyup', function (ev) {
    var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
    keys[k] = false;
  });
  view.addEventListener('mousedown', function (ev) { state.dragging = true; state.lastX = ev.clientX; });
  window.addEventListener('mouseup', function () { state.dragging = false; });
  window.addEventListener('mousemove', function (ev) {
    if (!state.dragging) return;
    var dx = ev.clientX - state.lastX;
    state.lastX = ev.clientX;
    state.yaw = ((state.yaw + dx * 0.4) % 360 + 360) % 360;
  });
  view.addEventListener('touchstart', function (ev) { if (ev.touches.length) { state.dragging = true; state.lastX = ev.touches[0].clientX; } }, { passive: true });
  view.addEventListener('touchmove', function (ev) {
    if (!state.dragging || !ev.touches.length) return;
    var dx = ev.touches[0].clientX - state.lastX;
    state.lastX = ev.touches[0].clientX;
    state.yaw = ((state.yaw + dx * 0.5) % 360 + 360) % 360;
  }, { passive: true });
  view.addEventListener('touchend', function () { state.dragging = false; });

  function reset() {
    state.x = DATA.spawn.x; state.y = DATA.spawn.y; state.yaw = DATA.spawn.yawDeg;
    state.trail = []; state.tour = false; state.tourIdx = 0;
    var btn = document.getElementById('btn-tour'); if (btn) btn.classList.remove('active');
  }
  document.getElementById('btn-reset').addEventListener('click', reset);
  document.getElementById('btn-door').addEventListener('click', toggleDoor);
  document.getElementById('btn-tour').addEventListener('click', function () {
    state.tour = !state.tour;
    state.tourIdx = 0;
    this.classList.toggle('active', state.tour);
  });
  window.requestAnimationFrame(frame);
})();
</script>
</body>
</html>
`;
}
