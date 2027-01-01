import { parseDXF } from "./dxf.js";
import { sha256Hex, stableStringify } from "./ids-lite.js";

export const PLAN_RECOGNITION_DEFAULTS = Object.freeze({
  hashLen: 12,
  maxEntities: 5_000,
  maxWalls: 500,
  maxRooms: 200,
  maxPoints: 20_000,
  snapTolerance: 1,
  minWallLength: 100,
  defaultThickness: 150,
  maxThickness: 600,
  minRoomAreaM2: 1,
  parallelAngleDeg: 2,
  minOverlapRatio: 0.5,
  wallLayerPrefixes: Object.freeze(["A-WALL", "WALL", "W-", "S-WALL", "ARCH-WALL"]),
  roomLayerPrefixes: Object.freeze(["A-ROOM", "ROOM", "SPACE", "A-SPACE"]),
  stamp: "1970-01-01T00:00:00",
});

export const PLAN_RECOGNITION_HONESTY_NOTES = Object.freeze([
  "Hanya membaca DXF ASCII (LINE/LWPOLYLINE/POLYLINE) pada layer dinding/ruang — tanpa ARC/CIRCLE/BLOCK/INSERT, tanpa DWG biner langsung, tanpa OCR teks",
  "Ruang hanya dari loop tertutup centerline dinding (tanpa lubang/ruang bersarang, tanpa dinding lengkung) atau polyline ruang tertutup; denah terbuka = 0 ruang",
  "Hasil disimpan sebagai artifact lokal (plan-recognition); tidak mengubah design graph/takeoff/render dan tidak menulis balik DXF/DWG",
]);

function round6(v) {
  const r = Math.round(v * 1e6) / 1e6;
  return Object.is(r, -0) ? 0 : r;
}

function snapPoint(p, tol) {
  const t = tol > 0 ? tol : 1;
  return [round6(Math.round(p[0] / t) * t), round6(Math.round(p[1] / t) * t)];
}

function pointKey(p) {
  return `${round6(p[0])},${round6(p[1])}`;
}

function isLayerMatch(layer, prefixes) {
  const up = String(layer || "").toUpperCase();
  return prefixes.some((pre) => up === pre || up.startsWith(pre));
}

function isWallLayer(layer, opts) {
  return isLayerMatch(layer, opts.wallLayerPrefixes);
}

function isRoomLayer(layer, opts) {
  return isLayerMatch(layer, opts.roomLayerPrefixes);
}

function dist(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function cross(ax, ay, bx, by) {
  return ax * by - ay * bx;
}

function polygonArea(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[(i + 1) % points.length];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

function polygonPerimeter(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i++) sum += dist(points[i], points[(i + 1) % points.length]);
  return sum;
}

function polygonBounds(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of points) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return [round6(minX), round6(minY), round6(maxX), round6(maxY)];
}

function pointOnSegment(p, a, b) {
  const len = dist(a, b);
  const crossVal = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  if (crossVal > 1e-6 * Math.max(1, len)) return false;
  const dot = (p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1]);
  if (dot < -1e-6) return false;
  return dot <= len * len + 1e-6;
}

function pointInPolygon(p, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[j], b = poly[i];
    if (pointOnSegment(p, a, b)) return true;
    const crosses = ((b[1] > p[1]) !== (a[1] > p[1]))
      && (p[0] < ((a[0] - b[0]) * (p[1] - b[1])) / (a[1] - b[1]) + b[0]);
    if (crosses) inside = !inside;
  }
  return inside;
}

function polygonContains(outer, inner) {
  if (inner.length < 3) return false;
  for (const p of inner) if (!pointInPolygon(p, outer)) return false;
  return true;
}

function normalizePolygon(points) {
  const pts = points.map((p) => [round6(p[0]), round6(p[1])]);
  const area = polygonArea(pts);
  if (area < 0) pts.reverse();
  let start = 0;
  for (let i = 1; i < pts.length; i++) {
    if (pts[i][0] < pts[start][0] || (pts[i][0] === pts[start][0] && pts[i][1] < pts[start][1])) start = i;
  }
  const rotated = pts.slice(start).concat(pts.slice(0, start));
  return { points: rotated, key: rotated.map(pointKey).join(";") };
}

function decodeInput(input) {
  if (typeof input === "string") return { text: input, issues: [] };
  if (input && typeof input === "object") {
    if (typeof input.text === "string") return { text: input.text, issues: [] };
    if (typeof input.bytesBase64 === "string") {
      try {
        const b64 = input.bytesBase64.replace(/\s+/g, "");
        const text = typeof Buffer !== "undefined"
          ? Buffer.from(b64, "base64").toString("utf8")
          : new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
        return { text, issues: [] };
      } catch {
        return { text: "", issues: ["invalid base64"] };
      }
    }
  }
  return { text: "", issues: ["invalid input"] };
}

function emptySummary(hashLen) {
  return { ok: false, walls: 0, rooms: 0, entities: 0, wallEntities: 0, roomEntities: 0, bounds: [0, 0, 0, 0], areaM2: 0, truncated: false, hash: "0".repeat(hashLen) };
}

function segmentPairs(s1, s2, opts) {
  const [ax, ay] = s1.a, [bx, by] = s1.b, [cx, cy] = s2.a, [dx, dy] = s2.b;
  const r1x = bx - ax, r1y = by - ay, r2x = dx - cx, r2y = dy - cy;
  const l1 = Math.hypot(r1x, r1y), l2 = Math.hypot(r2x, r2y);
  if (l1 < 1e-9 || l2 < 1e-9) return null;
  const dot = (r1x * r2x + r1y * r2y) / (l1 * l2);
  const sinAngle = Math.abs(cross(r1x, r1y, r2x, r2y)) / (l1 * l2);
  const maxSin = Math.sin((opts.parallelAngleDeg * Math.PI) / 180);
  if (sinAngle > maxSin || dot <= 0) return null;
  const ux = r1x / l1, uy = r1y / l1;
  const distPerp = Math.abs(cross(ux, uy, cx - ax, cy - ay));
  if (distPerp < 50 - 1e-9 || distPerp > opts.maxThickness + 1e-9) return null;
  const t2 = (cx - ax) * ux + (cy - ay) * uy;
  const t3 = (dx - ax) * ux + (dy - ay) * uy;
  const lo = Math.min(0, l1), hi = Math.max(0, l1);
  const oLo = Math.min(t2, t3), oHi = Math.max(t2, t3);
  const overlap = Math.min(hi, oHi) - Math.max(lo, oLo);
  if (overlap < opts.minOverlapRatio * Math.min(l1, l2) - 1e-9) return null;
  let q1 = [cx, cy], q2 = [dx, dy];
  if (dot < 0) { q1 = [dx, dy]; q2 = [cx, cy]; }
  return {
    start: [round6((ax + q1[0]) / 2), round6((ay + q1[1]) / 2)],
    end: [round6((bx + q2[0]) / 2), round6((by + q2[1]) / 2)],
    thickness: round6(distPerp),
  };
}

function intersectSegments(p, p2, q, q2) {
  const rx = p2[0] - p[0], ry = p2[1] - p[1];
  const sx = q2[0] - q[0], sy = q2[1] - q[1];
  const denom = cross(rx, ry, sx, sy);
  if (Math.abs(denom) < 1e-12) return [];
  const qpx = q[0] - p[0], qpy = q[1] - p[1];
  const t = cross(qpx, qpy, sx, sy) / denom;
  const u = cross(qpx, qpy, rx, ry) / denom;
  const eps = 1e-9;
  if (t < -eps || t > 1 + eps || u < -eps || u > 1 + eps) return [];
  return [[round6(p[0] + t * rx), round6(p[1] + t * ry)]];
}

function planarEdges(walls) {
  const edges = new Map();
  for (let i = 0; i < walls.length; i++) {
    const w = walls[i];
    const cuts = [w.start, w.end];
    for (let j = 0; j < walls.length; j++) {
      if (i === j) continue;
      const other = walls[j];
      const pts = intersectSegments(w.start, w.end, other.start, other.end);
      for (const pt of pts) cuts.push(pt);
    }
    const dx = w.end[0] - w.start[0], dy = w.end[1] - w.start[1];
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-12) continue;
    const sorted = cuts
      .map((pt) => ({ pt, t: ((pt[0] - w.start[0]) * dx + (pt[1] - w.start[1]) * dy) / len2 }))
      .sort((a, b) => a.t - b.t || a.pt[0] - b.pt[0] || a.pt[1] - b.pt[1]);
    const uniq = [];
    for (const c of sorted) {
      if (!uniq.length || pointKey(uniq[uniq.length - 1].pt) !== pointKey(c.pt)) uniq.push(c);
    }
    for (let k = 0; k + 1 < uniq.length; k++) {
      const a = uniq[k].pt, b = uniq[k + 1].pt;
      if (dist(a, b) < 1e-6) continue;
      const ka = pointKey(a), kb = pointKey(b);
      const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (!edges.has(key)) edges.set(key, { a: ka < kb ? a : b, b: ka < kb ? b : a, layer: w.layer });
    }
  }
  return [...edges.values()];
}

function traceFaces(edges) {
  const nodes = new Map();
  const adj = new Map();
  const addNeighbor = (from, to) => {
    if (!adj.has(from)) adj.set(from, new Set());
    adj.get(from).add(to);
  };
  for (const e of edges) {
    const ka = pointKey(e.a), kb = pointKey(e.b);
    if (!nodes.has(ka)) nodes.set(ka, e.a);
    if (!nodes.has(kb)) nodes.set(kb, e.b);
    addNeighbor(ka, kb);
    addNeighbor(kb, ka);
  }
  const sortedAdj = new Map();
  for (const [k, set] of adj.entries()) {
    const p = nodes.get(k);
    const list = [...set].map((nk) => {
      const q = nodes.get(nk);
      return { key: nk, angle: Math.atan2(q[1] - p[1], q[0] - p[0]) };
    }).sort((a, b) => a.angle - b.angle || a.key.localeCompare(b.key));
    sortedAdj.set(k, list.map((x) => x.key));
  }
  const visited = new Set();
  const faces = [];
  const keys = [...nodes.keys()].sort();
  for (const ka of keys) {
    for (const kb of sortedAdj.get(ka) || []) {
      const start = `${ka}>${kb}`;
      if (visited.has(start)) continue;
      const cycle = [];
      let cur = ka, nxt = kb;
      let guard = 0;
      while (guard++ < 10000) {
        const edgeKey = `${cur}>${nxt}`;
        if (visited.has(edgeKey)) break;
        visited.add(edgeKey);
        cycle.push(nodes.get(cur));
        const neighbors = sortedAdj.get(nxt) || [];
        const idx = neighbors.indexOf(cur);
        if (idx < 0 || !neighbors.length) break;
        const nextKey = neighbors[(idx - 1 + neighbors.length) % neighbors.length];
        cur = nxt;
        nxt = nextKey;
        if (cur === ka && nxt === kb) break;
      }
      if (cycle.length >= 3) faces.push(cycle);
    }
  }
  return faces;
}

export function recognizePlan(input, opts = {}) {
  const o = { ...PLAN_RECOGNITION_DEFAULTS, ...opts };
  const hashLen = o.hashLen;
  const decoded = decodeInput(input);
  if (decoded.issues.length) {
    return { ok: false, walls: [], rooms: [], summary: emptySummary(hashLen), issues: decoded.issues };
  }
  const text = decoded.text;
  if (!/\bSECTION\b/.test(text) || !/\bEOF\b/.test(text)) {
    return { ok: false, walls: [], rooms: [], summary: emptySummary(hashLen), issues: ["not a DXF"] };
  }
  let parsed;
  try {
    parsed = parseDXF(text);
  } catch (e) {
    return { ok: false, walls: [], rooms: [], summary: emptySummary(hashLen), issues: [`parse failed: ${e.message}`] };
  }
  const entities = parsed.entities || [];
  if (entities.length > o.maxEntities) {
    return { ok: false, walls: [], rooms: [], summary: emptySummary(hashLen), issues: [`too many entities (${entities.length} > ${o.maxEntities})`] };
  }
  const segments = [];
  const explicitRooms = [];
  let wallEntities = 0, roomEntities = 0, pointCount = 0;
  const addPolylineSegments = (pts, layer) => {
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = snapPoint(pts[i], o.snapTolerance), b = snapPoint(pts[i + 1], o.snapTolerance);
      if (dist(a, b) >= o.minWallLength) segments.push({ a, b, layer, order: segments.length });
    }
  };
  for (const e of entities) {
    const layer = e.data?.[8] || "0";
    const closed = (parseInt(e.data?.[70] || "0", 10) & 1) === 1;
    if (isWallLayer(layer, o)) {
      if (e.type === "LINE") {
        wallEntities++;
        const a = snapPoint([parseFloat(e.data[10]), parseFloat(e.data[20])], o.snapTolerance);
        const b = snapPoint([parseFloat(e.data[11]), parseFloat(e.data[21])], o.snapTolerance);
        if (Number.isFinite(a[0]) && Number.isFinite(a[1]) && Number.isFinite(b[0]) && Number.isFinite(b[1]) && dist(a, b) >= o.minWallLength) segments.push({ a, b, layer, order: segments.length });
        pointCount += 2;
      } else if ((e.type === "LWPOLYLINE" || e.type === "POLYLINE") && e.points?.length >= 2) {
        wallEntities++;
        const pts = e.points.map((p) => snapPoint(p, o.snapTolerance));
        pointCount += pts.length;
        addPolylineSegments(pts, layer);
        if (closed && pts.length > 2) {
          const a = pts[pts.length - 1], b = pts[0];
          if (dist(a, b) >= o.minWallLength) segments.push({ a, b, layer, order: segments.length });
        }
      }
    } else if (isRoomLayer(layer, o)) {
      if ((e.type === "LWPOLYLINE" || e.type === "POLYLINE") && e.points?.length >= 3) {
        roomEntities++;
        let pts = e.points.map((p) => snapPoint(p, o.snapTolerance));
        pointCount += pts.length;
        const repeated = pointKey(pts[0]) === pointKey(pts[pts.length - 1]);
        if (repeated) pts = pts.slice(0, -1);
        if ((closed || repeated) && pts.length >= 3) explicitRooms.push({ layer, points: pts });
      }
    }
  }
  if (pointCount > o.maxPoints) {
    return { ok: false, walls: [], rooms: [], summary: emptySummary(hashLen), issues: [`too many points (${pointCount} > ${o.maxPoints})`] };
  }
  const paired = new Array(segments.length).fill(false);
  const rawWalls = [];
  for (let i = 0; i < segments.length; i++) {
    if (paired[i]) continue;
    let partner = -1, pair = null;
    for (let j = i + 1; j < segments.length; j++) {
      if (paired[j]) continue;
      const res = segmentPairs(segments[i], segments[j], o);
      if (res) { partner = j; pair = res; break; }
    }
    if (partner >= 0) {
      paired[i] = true; paired[partner] = true;
      rawWalls.push({ layer: segments[i].layer, start: pair.start, end: pair.end, thickness: pair.thickness, source: "pair" });
    } else {
      paired[i] = true;
      rawWalls.push({ layer: segments[i].layer, start: segments[i].a, end: segments[i].b, thickness: o.defaultThickness, source: "single" });
    }
  }
  rawWalls.sort((a, b) => {
    const ba = [Math.min(a.start[0], a.end[0]), Math.min(a.start[1], a.end[1]), Math.max(a.start[0], a.end[0]), Math.max(a.start[1], a.end[1])];
    const bb = [Math.min(b.start[0], b.end[0]), Math.min(b.start[1], b.end[1]), Math.max(b.start[0], b.end[0]), Math.max(b.start[1], b.end[1])];
    for (let k = 0; k < 4; k++) if (ba[k] !== bb[k]) return ba[k] - bb[k];
    if (a.thickness !== b.thickness) return a.thickness - b.thickness;
    return String(a.layer).localeCompare(String(b.layer));
  });
  let truncated = false;
  let wallList = rawWalls;
  if (wallList.length > o.maxWalls) { wallList = wallList.slice(0, o.maxWalls); truncated = true; }
  const walls = wallList.map((w, idx) => {
    const bounds = [Math.min(w.start[0], w.end[0]), Math.min(w.start[1], w.end[1]), Math.max(w.start[0], w.end[0]), Math.max(w.start[1], w.end[1])].map(round6);
    return { id: `wall_${String(idx + 1).padStart(4, "0")}`, layer: w.layer, start: w.start, end: w.end, length: round6(dist(w.start, w.end)), thickness: w.thickness, source: w.source, bounds };
  });
  const roomCandidates = [];
  const minAreaMm2 = o.minRoomAreaM2 * 1e6;
  for (const r of explicitRooms) {
    const norm = normalizePolygon(r.points);
    const areaMm2 = Math.abs(polygonArea(norm.points));
    if (areaMm2 >= minAreaMm2 - 1e-6) roomCandidates.push({ layer: r.layer, points: norm.points, key: norm.key, areaM2: round6(areaMm2 / 1e6), perimeter: round6(polygonPerimeter(norm.points)), source: "polyline" });
  }
  const edges = planarEdges(walls.map((w) => ({ start: w.start, end: w.end, layer: w.layer })));
  const faces = traceFaces(edges);
  for (const face of faces) {
    const areaSigned = polygonArea(face);
    if (areaSigned <= 0) continue;
    const norm = normalizePolygon(face);
    if (Math.abs(polygonArea(norm.points)) < minAreaMm2 - 1e-6) continue;
    const areaM2 = round6(Math.abs(polygonArea(norm.points)) / 1e6);
    const layer = walls.find((w) => pointKey(w.start) === pointKey(face[0]) && pointKey(w.end) === pointKey(face[1]))?.layer
      || walls.find((w) => (pointKey(w.start) === pointKey(face[0]) && pointKey(w.end) === pointKey(face[1])) || (pointKey(w.start) === pointKey(face[1]) && pointKey(w.end) === pointKey(face[0])))?.layer
      || "A-WALL";
    roomCandidates.push({ layer, points: norm.points, key: norm.key, areaM2, perimeter: round6(polygonPerimeter(norm.points)), source: "loop" });
  }
  const seen = new Set();
  const uniqueRooms = [];
  for (const r of roomCandidates) {
    if (seen.has(r.key)) continue;
    seen.add(r.key);
    uniqueRooms.push(r);
  }
  uniqueRooms.sort((a, b) => {
    if (b.areaM2 !== a.areaM2) return b.areaM2 - a.areaM2;
    const ba = polygonBounds(a.points), bb = polygonBounds(b.points);
    for (let k = 0; k < 2; k++) if (ba[k] !== bb[k]) return ba[k] - bb[k];
    return a.key.localeCompare(b.key);
  });
  const nonNestedRooms = uniqueRooms.filter((r, i) => !uniqueRooms.some((other, j) => {
    if (i === j) return false;
    const areaR = Math.abs(polygonArea(r.points));
    const areaOther = Math.abs(polygonArea(other.points));
    return areaOther > areaR && polygonContains(other.points, r.points);
  }));
  if (nonNestedRooms.length > o.maxRooms) { nonNestedRooms.length = o.maxRooms; truncated = true; }
  const rooms = nonNestedRooms.map((r, idx) => ({
    id: `room_${String(idx + 1).padStart(4, "0")}`,
    layer: r.layer,
    points: r.points,
    areaM2: r.areaM2,
    perimeter: r.perimeter,
    bounds: polygonBounds(r.points),
    source: r.source,
  }));
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of walls) { minX = Math.min(minX, w.bounds[0]); minY = Math.min(minY, w.bounds[1]); maxX = Math.max(maxX, w.bounds[2]); maxY = Math.max(maxY, w.bounds[3]); }
  for (const r of rooms) { minX = Math.min(minX, r.bounds[0]); minY = Math.min(minY, r.bounds[1]); maxX = Math.max(maxX, r.bounds[2]); maxY = Math.max(maxY, r.bounds[3]); }
  const bounds = Number.isFinite(minX) ? [round6(minX), round6(minY), round6(maxX), round6(maxY)] : [0, 0, 0, 0];
  const areaM2 = round6(rooms.reduce((s, r) => s + r.areaM2, 0));
  const hash = sha256Hex(stableStringify({ walls, rooms })).slice(0, hashLen);
  const summary = { ok: true, walls: walls.length, rooms: rooms.length, entities: entities.length, wallEntities, roomEntities, bounds, areaM2, truncated, hash };
  return { ok: true, walls, rooms, summary, issues: [] };
}

export function recognitionSummary(artifact, opts = {}) {
  const hashLen = opts.hashLen ?? PLAN_RECOGNITION_DEFAULTS.hashLen;
  const walls = Array.isArray(artifact?.walls) ? artifact.walls : [];
  const rooms = Array.isArray(artifact?.rooms) ? artifact.rooms : [];
  const prev = artifact?.summary || {};
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const w of walls) {
    const b = w.bounds || [Math.min(w.start[0], w.end[0]), Math.min(w.start[1], w.end[1]), Math.max(w.start[0], w.end[0]), Math.max(w.start[1], w.end[1])];
    minX = Math.min(minX, b[0]); minY = Math.min(minY, b[1]); maxX = Math.max(maxX, b[2]); maxY = Math.max(maxY, b[3]);
  }
  for (const r of rooms) {
    const b = r.bounds || polygonBounds(r.points || []);
    minX = Math.min(minX, b[0]); minY = Math.min(minY, b[1]); maxX = Math.max(maxX, b[2]); maxY = Math.max(maxY, b[3]);
  }
  const bounds = Number.isFinite(minX) ? [round6(minX), round6(minY), round6(maxX), round6(maxY)] : [0, 0, 0, 0];
  const areaM2 = round6(rooms.reduce((s, r) => s + (Number.isFinite(r.areaM2) ? r.areaM2 : 0), 0));
  const hash = sha256Hex(stableStringify({ walls, rooms })).slice(0, hashLen);
  return {
    ok: prev.ok !== false,
    walls: walls.length,
    rooms: rooms.length,
    entities: prev.entities ?? 0,
    wallEntities: prev.wallEntities ?? 0,
    roomEntities: prev.roomEntities ?? 0,
    bounds,
    areaM2,
    truncated: Boolean(prev.truncated),
    hash,
  };
}

function csvCell(v) {
  const s = v === null || v === undefined ? "" : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function recognitionToCSV(artifact, opts = {}) {
  const header = "kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max";
  const walls = [...(artifact?.walls || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const rooms = [...(artifact?.rooms || [])].sort((a, b) => String(a.id).localeCompare(String(b.id)));
  const rows = [];
  for (const w of walls) {
    const b = w.bounds || [Math.min(w.start[0], w.end[0]), Math.min(w.start[1], w.end[1]), Math.max(w.start[0], w.end[0]), Math.max(w.start[1], w.end[1])];
    rows.push(["wall", w.id, w.layer, 2, round6(w.length), round6(w.thickness), "", "", `${round6(b[0])}|${round6(b[1])}`, `${round6(b[2])}|${round6(b[3])}`].map(csvCell).join(","));
  }
  for (const r of rooms) {
    const b = r.bounds || polygonBounds(r.points || []);
    rows.push(["room", r.id, r.layer, (r.points || []).length, "", "", round6(r.areaM2), round6(r.perimeter), `${round6(b[0])}|${round6(b[1])}`, `${round6(b[2])}|${round6(b[3])}`].map(csvCell).join(","));
  }
  return [header, ...rows].join("\n");
}

export function validateRecognitionArtifact(artifact, opts = {}) {
  const o = { ...PLAN_RECOGNITION_DEFAULTS, ...opts };
  const issues = [];
  if (!artifact || typeof artifact !== "object") return { ok: false, issues: ["artifact must be an object"] };
  const walls = artifact.walls, rooms = artifact.rooms;
  if (!Array.isArray(walls)) issues.push("walls must be an array");
  if (!Array.isArray(rooms)) issues.push("rooms must be an array");
  if (issues.length) return { ok: false, issues };
  if (walls.length > o.maxWalls) issues.push(`too many walls (${walls.length} > ${o.maxWalls})`);
  if (rooms.length > o.maxRooms) issues.push(`too many rooms (${rooms.length} > ${o.maxRooms})`);
  const wallIds = new Set();
  walls.forEach((w, i) => {
    const expected = `wall_${String(i + 1).padStart(4, "0")}`;
    if (w.id !== expected) issues.push(`wall id mismatch at ${i}: ${w.id} != ${expected}`);
    if (wallIds.has(w.id)) issues.push(`duplicate wall id: ${w.id}`);
    wallIds.add(w.id);
    if (!Array.isArray(w.start) || !Array.isArray(w.end) || w.start.length < 2 || w.end.length < 2) { issues.push(`${w.id}: start/end must be [x,y]`); return; }
    if (![...w.start, ...w.end].every((n) => Number.isFinite(n))) issues.push(`${w.id}: non-finite coordinate`);
    if (!(Number.isFinite(w.length) && w.length > 0)) issues.push(`${w.id}: invalid length`);
    if (!(Number.isFinite(w.thickness) && w.thickness > 0)) issues.push(`${w.id}: invalid thickness`);
    if (w.source === "single" && Math.abs(w.thickness - o.defaultThickness) > 1e-6) issues.push(`${w.id}: single thickness must equal defaultThickness`);
    if (w.source === "pair" && w.thickness > o.maxThickness + 1e-6) issues.push(`${w.id}: pair thickness exceeds maxThickness`);
    if (w.source !== "pair" && w.source !== "single") issues.push(`${w.id}: invalid source`);
  });
  const roomIds = new Set();
  rooms.forEach((r, i) => {
    const expected = `room_${String(i + 1).padStart(4, "0")}`;
    if (r.id !== expected) issues.push(`room id mismatch at ${i}: ${r.id} != ${expected}`);
    if (roomIds.has(r.id)) issues.push(`duplicate room id: ${r.id}`);
    roomIds.add(r.id);
    if (!Array.isArray(r.points) || r.points.length < 3) { issues.push(`${r.id}: room needs at least 3 points`); return; }
    if (!r.points.every((p) => Array.isArray(p) && p.length >= 2 && Number.isFinite(p[0]) && Number.isFinite(p[1]))) issues.push(`${r.id}: non-finite point`);
    if (!(Number.isFinite(r.areaM2) && r.areaM2 > 0)) issues.push(`${r.id}: invalid areaM2`);
    if (!(Number.isFinite(r.perimeter) && r.perimeter > 0)) issues.push(`${r.id}: invalid perimeter`);
    if (r.source !== "loop" && r.source !== "polyline") issues.push(`${r.id}: invalid source`);
  });
  if (artifact.summary && typeof artifact.summary === "object") {
    const recomputed = recognitionSummary(artifact, o);
    if (artifact.summary.hash !== recomputed.hash) issues.push("summary hash mismatch");
    if (artifact.summary.walls !== recomputed.walls) issues.push("summary walls mismatch");
    if (artifact.summary.rooms !== recomputed.rooms) issues.push("summary rooms mismatch");
    if (Math.abs((artifact.summary.areaM2 ?? 0) - recomputed.areaM2) > 1e-6) issues.push("summary areaM2 mismatch");
    if (JSON.stringify(artifact.summary.bounds) !== JSON.stringify(recomputed.bounds)) issues.push("summary bounds mismatch");
    if (!/^[0-9a-f]{12}$/.test(String(artifact.summary.hash || ""))) issues.push("summary hash must be 12 hex");
  } else {
    issues.push("summary missing");
  }
  return { ok: issues.length === 0, issues };
}
