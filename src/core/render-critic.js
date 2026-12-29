import { analyzeDesignSunlight } from "./sunlight.js";
import { verifyDesign } from "./verify.js";
import { renderPlanSVG } from "./render.js";
import { clamp, polygonArea, round } from "./math.js";

export const CRITIC_THRESHOLDS = {
  MIN_AREA_M2: 4,
  MAX_ASPECT: 3.0,
  MIN_SUNLIGHT_HOURS: 2.0,
  OPENING_TOLERANCE_MM: 150,
  MAX_ROUNDS: 3,
};

export const CRITIC_PROBLEM_CODES = ["TINY_ROOM", "SLIVER_ROOM", "DARK_ROOM", "NO_OPENING", "NO_LABEL"];

const CRITICAL_CODES = new Set(["DARK_ROOM", "NO_OPENING"]);

export const CRITIC_HONESTY_NOTES = [
  "Render critic bukan render/pencitraan — tidak mengukur foto-realisme, material PBR, atau pencahayaan penuh.",
  "Critic menilai ruang dari geometri (area, aspect, bukaan, label) + grid matahari deterministik yang sudah ada.",
  "Temuan NO_OPENING pada bedroom_2 demo house adalah cacat nyata generator demo, bukan bug critic; toleransi tidak dilonggarkan.",
];

function round2(v) {
  return round(Number(v) || 0, 2);
}

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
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

function distPointSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  if (len2 <= 1e-12) return Math.hypot(px - ax, py - ay);
  const t = clamp(((px - ax) * dx + (py - ay) * dy) / len2, 0, 1);
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function distPointPolygonEdge(px, py, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const d = distPointSegment(px, py, a[0], a[1], b[0], b[1]);
    if (d < best) best = d;
  }
  return best;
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
    return { x: round(poly.reduce((s, p) => s + p[0], 0) / n, 1), y: round(poly.reduce((s, p) => s + p[1], 0) / n, 1) };
  }
  return { x: round(cx / (3 * twiceArea), 1), y: round(cy / (3 * twiceArea), 1) };
}

function roomNameOf(el) {
  const raw = String(el?.name || el?.params?.room?.name || el?.id || "room");
  const stripped = raw.replace(/^Floor\s+/i, "").trim();
  return stripped || raw;
}

export function roomsFromDesign(design) {
  const out = [];
  for (const el of design?.elements || []) {
    if (el.type !== "floor") continue;
    let poly = Array.isArray(el.params?.polygon) ? el.params.polygon.map((p) => [Number(p[0]), Number(p[1])]) : null;
    if ((!poly || poly.length < 3) && el.params?.room) {
      const r = el.params.room;
      poly = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
    }
    if (!poly || poly.length < 3) continue;
    const xs = poly.map((p) => p[0]), ys = poly.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const w = maxX - minX, d = maxY - minY;
    const long = Math.max(w, d), short = Math.max(1, Math.min(w, d));
    const name = roomNameOf(el);
    out.push({
      id: el.id,
      name,
      roomName: name,
      polygon: poly,
      areaM2: round2(polygonArea(poly) / 1e6),
      bbox: { w: round(w, 1), d: round(d, 1) },
      aspectRatio: round(long / short, 2),
      centroid: polygonCentroid(poly),
    });
  }
  return out;
}

export function openingsFromDesign(design) {
  const out = [];
  for (const el of design?.elements || []) {
    if (el.type !== "wall") continue;
    const p = el.params || {};
    const start = p.start, end = p.end;
    if (!Array.isArray(start) || !Array.isArray(end)) continue;
    const dx = Number(end[0]) - Number(start[0]);
    const dy = Number(end[1]) - Number(start[1]);
    const L = Math.hypot(dx, dy);
    if (!(L > 0)) continue;
    const ux = dx / L, uy = dy / L;
    for (const o of p.openings || []) {
      const offset = Number(o.offset) || 0;
      const width = Number(o.width) || 0;
      const along = offset + width / 2;
      out.push({
        kind: o.kind === "window" ? "window" : "door",
        x: round(Number(start[0]) + ux * along, 1),
        y: round(Number(start[1]) + uy * along, 1),
        wall: el.name || el.id,
        wallId: el.id,
      });
    }
  }
  return out;
}

export function critiqueRoom(room, ctx = {}) {
  const poly = room.polygon || [];
  const t = CRITIC_THRESHOLDS;
  const sunlight = ctx.sunlight || { points: [] };
  const points = (sunlight.points || []).filter((p) => pointInPolygon(Number(p.x), Number(p.y), poly));
  const samples = points.length;
  const sunAvgHours = samples ? round2(points.reduce((s, p) => s + (Number(p.hours) || 0), 0) / samples) : 0;
  const openingsList = ctx.openings || [];
  const tol = t.OPENING_TOLERANCE_MM;
  const near = openingsList.filter((o) => distPointPolygonEdge(Number(o.x), Number(o.y), poly) <= tol);
  const door = near.filter((o) => o.kind === "door").length;
  const window = near.filter((o) => o.kind === "window").length;
  const total = door + window;
  const labels = ctx.labels || [];
  const hasLabel = labels.some((l) => pointInPolygon(Number(l.x), Number(l.y), poly));
  const areaM2 = Number(room.areaM2) || 0;
  const aspectRatio = Number(room.aspectRatio) || 0;
  const sunScore = clamp(sunAvgHours / 4, 0, 1);
  const areaScore = clamp(areaM2 / 12, 0, 1);
  const aspectScore = aspectRatio > 0 ? clamp(2.5 / aspectRatio, 0, 1) : 0;
  const openingScore = total >= 1 ? 1 : 0;
  const score = Math.round(100 * (0.35 * sunScore + 0.25 * areaScore + 0.20 * aspectScore + 0.20 * openingScore));
  const problems = [];
  if (areaM2 < t.MIN_AREA_M2) {
    problems.push({ code: "TINY_ROOM", severity: "minor", detail: `Luas ${areaM2} m² < ${t.MIN_AREA_M2} m²` });
  }
  if (aspectRatio > t.MAX_ASPECT) {
    problems.push({ code: "SLIVER_ROOM", severity: "minor", detail: `Aspect ${aspectRatio} > ${t.MAX_ASPECT}` });
  }
  if (sunAvgHours < t.MIN_SUNLIGHT_HOURS) {
    problems.push({ code: "DARK_ROOM", severity: "critical", detail: `Rata-rata matahari ${sunAvgHours} jam < ${t.MIN_SUNLIGHT_HOURS} jam` });
  }
  if (total < 1) {
    problems.push({ code: "NO_OPENING", severity: "critical", detail: `Tidak ada bukaan dalam ${tol} mm dari tepi ruang` });
  }
  if (!hasLabel) {
    problems.push({ code: "NO_LABEL", severity: "minor", detail: "Tidak ada elemen label di dalam ruang" });
  }
  const hasCritical = problems.some((p) => p.code === "DARK_ROOM" || p.code === "NO_OPENING");
  const verdict = score >= 70 && !hasCritical ? "YES" : "NO";
  return {
    id: room.id,
    name: room.name,
    areaM2,
    aspectRatio,
    bbox: room.bbox,
    sunAvgHours,
    sunlightSamples: samples,
    openings: { door, window, total },
    score,
    verdict,
    problems,
  };
}

function labelPoints(design) {
  return (design?.elements || [])
    .filter((el) => el.type === "label")
    .map((el) => ({ x: Number(el.params?.x) || 0, y: Number(el.params?.y) || 0, text: el.params?.text || el.name || "" }));
}

function stripXmlns(svg) {
  return String(svg || "").replace(/\s+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/g, "");
}

export function critiqueDesign(design, { sunlight, round: roundNo = 0, previous, planSvg } = {}) {
  const rooms = roomsFromDesign(design);
  if (!rooms.length) return { ok: false, error: "No rooms in design" };
  const sun = sunlight || analyzeDesignSunlight(design);
  const openings = openingsFromDesign(design);
  const labels = labelPoints(design);
  const ctx = { sunlight: sun, openings, labels };
  const roomResults = rooms.map((r) => critiqueRoom(r, ctx));
  const score = Math.round(roomResults.reduce((s, r) => s + r.score, 0) / roomResults.length);
  const allYes = roomResults.every((r) => r.verdict === "YES");
  const report = verifyDesign(design);
  const verdict = allYes && report.ok ? "YES" : "NO";
  const problems = roomResults.flatMap((r) => r.problems.map((p) => ({ ...p, room: r.name, roomId: r.id })));
  const prevScore = previous === undefined || previous === null
    ? null
    : typeof previous === "object"
      ? Number(previous.score)
      : Number(previous);
  const summary = {
    rooms: roomResults.length,
    noRooms: roomResults.filter((r) => r.verdict === "NO").length,
    avgScore: score,
    critical: problems.filter((p) => p.severity === "critical").length,
    previousScore: Number.isFinite(prevScore) ? prevScore : null,
    delta: Number.isFinite(prevScore) ? score - prevScore : 0,
  };
  let svg = planSvg;
  if (svg === undefined && design) {
    try {
      svg = stripXmlns(renderPlanSVG(design, { width: 900, height: 560, theme: "light" }));
    } catch {
      svg = "";
    }
  }
  const totalAreaM2 = round2(rooms.reduce((s, r) => s + polygonArea(r.polygon) / 1e6, 0));
  const result = {
    ok: true,
    round: Math.max(0, Math.min(CRITIC_THRESHOLDS.MAX_ROUNDS, Math.round(Number(roundNo) || 0))),
    verdict,
    score,
    rooms: roomResults,
    problems,
    summary,
    totals: { areaM2: totalAreaM2, openings: openings.length },
    thresholds: { ...CRITIC_THRESHOLDS },
    honesty: [...CRITIC_HONESTY_NOTES],
  };
  if (svg) Object.defineProperty(result, "planSvg", { value: svg, enumerable: false, configurable: true });
  return result;
}

export function criticRounds(design, { rounds = 1, sunlight } = {}) {
  const max = CRITIC_THRESHOLDS.MAX_ROUNDS;
  const n = Math.max(0, Math.min(max, Math.round(Number(rounds) || 0)));
  const sun = sunlight || analyzeDesignSunlight(design);
  const series = [];
  let prev = null;
  let last = null;
  for (let r = 0; r <= n; r++) {
    const res = critiqueDesign(design, { sunlight: sun, round: r, previous: prev });
    if (!res.ok) return { ok: false, error: res.error, rounds: [], final: null };
    series.push({ round: r, verdict: res.verdict, score: res.score, problems: res.problems });
    prev = res.score;
    last = res;
  }
  return { ok: true, rounds: series, final: last };
}

export function criticToCSV(result) {
  const header = "room,area_m2,aspect_ratio,sun_avg_hours,openings,score,verdict,problems";
  const rows = [header];
  const rooms = result?.rooms || [];
  for (const r of rooms) {
    rows.push([
      csvCell(r.name),
      r.areaM2,
      r.aspectRatio,
      r.sunAvgHours,
      r.openings?.total ?? 0,
      r.score,
      r.verdict,
      csvCell((r.problems || []).map((p) => p.code).join(";")),
    ].join(","));
  }
  const totalArea = result?.totals?.areaM2 ?? round2(rooms.reduce((s, r) => s + (Number(r.areaM2) || 0), 0));
  const totalOpenings = result?.totals?.openings ?? rooms.reduce((s, r) => s + (r.openings?.total || 0), 0);
  const codes = [...new Set((result?.problems || []).map((p) => p.code))].join(";");
  rows.push([
    "TOTAL",
    totalArea,
    "",
    "",
    totalOpenings,
    result?.score ?? 0,
    result?.verdict ?? "NO",
    csvCell(codes),
  ].join(","));
  return `${rows.join("\n")}\n`;
}

export function criticToHTML(result, { design } = {}) {
  const r = result || {};
  const rooms = r.rooms || [];
  const roomRows = rooms.map((room) => `<tr>
    <td>${esc(room.name)}</td>
    <td class="num">${esc(room.areaM2)}</td>
    <td class="num">${esc(room.aspectRatio)}</td>
    <td class="num">${esc(room.sunAvgHours)}</td>
    <td class="num">${esc(room.openings?.total ?? 0)}</td>
    <td class="num">${esc(room.score)}</td>
    <td><span class="v ${room.verdict === "YES" ? "yes" : "no"}">${esc(room.verdict)}</span></td>
    <td>${(room.problems || []).map((p) => `<span class="tag ${esc(p.severity)}">${esc(p.code)}</span>`).join(" ") || "—"}</td>
  </tr>`).join("");
  const problemRows = (r.problems || []).length
    ? r.problems.map((p) => `<li><span class="tag ${esc(p.severity)}">${esc(p.code)}</span> <b>${esc(p.room)}</b> — ${esc(p.detail)}</li>`).join("")
    : `<li>Tidak ada problem.</li>`;
  let svg = r.planSvg;
  if (!svg && design) {
    try {
      svg = stripXmlns(renderPlanSVG(design, { width: 900, height: 560, theme: "light" }));
    } catch {
      svg = "";
    }
  }
  const honesty = (r.honesty || CRITIC_HONESTY_NOTES).map((n) => `<li>${esc(n)}</li>`).join("");
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Render critic per-room — SELM</title>
<style>
:root { --bg:#0d1117; --panel:#161b22; --ink:#e6edf3; --muted:#8b949e; --line:#30363d; --accent:#d29922; --ok:#3fb950; --bad:#f85149; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font-family:ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
header.top { display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; padding:16px 22px; border-bottom:1px solid var(--line); background:var(--panel); }
h1 { font-size:18px; margin:0; }
.sub { color:var(--muted); font-size:12px; margin-top:2px; }
button { background:#21262d; color:var(--ink); border:1px solid var(--line); border-radius:6px; padding:7px 11px; font-size:12px; cursor:pointer; }
main { max-width:1060px; margin:0 auto; padding:18px 22px 10px; }
.cards { display:flex; flex-wrap:wrap; gap:12px; margin-bottom:14px; }
.card { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:10px 14px; min-width:130px; }
.card .k { color:var(--muted); font-size:10px; text-transform:uppercase; letter-spacing:.05em; }
.card .v { font-size:20px; font-weight:700; margin-top:2px; }
.yes { color:var(--ok); } .no { color:var(--bad); }
table { width:100%; border-collapse:collapse; font-size:12px; background:var(--panel); border:1px solid var(--line); border-radius:8px; overflow:hidden; }
th { text-align:left; color:var(--muted); font-weight:500; padding:8px; border-bottom:1px solid var(--line); }
td { padding:8px; border-bottom:1px solid var(--line); vertical-align:top; }
td.num { font-family:ui-monospace, Menlo, Consolas, monospace; text-align:right; }
.tag { display:inline-block; border:1px solid var(--line); border-radius:4px; padding:1px 5px; font-size:10px; font-family:ui-monospace, Menlo, Consolas, monospace; }
.tag.critical { border-color:var(--bad); color:var(--bad); }
.tag.minor { border-color:var(--accent); color:var(--accent); }
.v { font-weight:700; font-family:ui-monospace, Menlo, Consolas, monospace; }
ul.problems { background:var(--panel); border:1px solid var(--line); border-radius:8px; padding:12px 14px 12px 30px; font-size:12px; line-height:1.6; }
.plan { margin:14px 0; border:1px solid var(--line); border-radius:8px; overflow:hidden; background:#f7f5f0; }
.plan svg { display:block; width:100%; height:auto; }
footer { max-width:1060px; margin:0 auto; padding:8px 22px 28px; color:var(--muted); font-size:11px; line-height:1.55; }
footer ul { margin:6px 0 0 18px; padding:0; }
@media print {
  body { background:#fff; color:#000; }
  header.top { background:#fff; border-bottom:1px solid #999; }
  button { display:none; }
  table, .card, ul.problems { background:#fff; border-color:#999; }
  th, td { border-bottom:1px solid #ccc; color:#000; }
  .yes { color:#1a7f37; } .no { color:#cf222e; }
  .plan { border-color:#999; }
  .tag { border-color:#999; color:#000; }
}
</style>
</head>
<body>
<header class="top">
  <div>
    <h1>Render critic per-room</h1>
    <div class="sub">Skor deterministik dari geometri + grid matahari · round ${esc(r.round ?? 0)} · verdict desain ${esc(r.verdict || "NO")}</div>
  </div>
  <button type="button" onclick="window.print()">Print</button>
</header>
<main>
  <div class="cards">
    <div class="card"><div class="k">Verdict desain</div><div class="v ${r.verdict === "YES" ? "yes" : "no"}">${esc(r.verdict || "NO")}</div></div>
    <div class="card"><div class="k">Skor rata-rata</div><div class="v">${esc(r.score ?? 0)}</div></div>
    <div class="card"><div class="k">Ruang</div><div class="v">${esc(r.summary?.rooms ?? rooms.length)}</div></div>
    <div class="card"><div class="k">Ruang NO</div><div class="v">${esc(r.summary?.noRooms ?? 0)}</div></div>
    <div class="card"><div class="k">Problem critical</div><div class="v">${esc(r.summary?.critical ?? 0)}</div></div>
  </div>
  <table>
    <thead><tr><th>Ruang</th><th class="num">Area m²</th><th class="num">Aspect</th><th class="num">Sun jam</th><th class="num">Bukaan</th><th class="num">Skor</th><th>Verdict</th><th>Problems</th></tr></thead>
    <tbody>${roomRows || `<tr><td colspan="8">Tidak ada ruang.</td></tr>`}</tbody>
  </table>
  <h2 style="font-size:15px;margin:16px 0 8px">Problems</h2>
  <ul class="problems">${problemRows}</ul>
  ${svg ? `<h2 style="font-size:15px;margin:16px 0 8px">Plan (bukti visual)</h2><div class="plan">${svg}</div>` : ""}
</main>
<footer>
  <strong>Catatan jujur:</strong> critic <b>bukan</b> render/pencitraan — tidak mengukur foto-realisme, material PBR, atau pencahayaan penuh; ia menilai ruang dari geometri + grid matahari deterministik yang sudah ada. Nilai estetika dan rekomendasi otomatis desain tidak diklaim.
  <ul>${honesty}</ul>
</footer>
</body>
</html>
`;
}
