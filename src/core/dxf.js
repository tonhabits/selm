import { polygonSignedArea, round } from "./math.js";
import { solidsBounds } from "./solids.js";

function pair(code, value) {
  return `${code}\n${value}\n`;
}

function layerTable(layers) {
  let s = pair(0, "TABLE") + pair(2, "LAYER") + pair(70, Object.keys(layers).length);
  for (const [name, def] of Object.entries(layers)) {
    s += pair(0, "LAYER") + pair(2, name) + pair(70, 0) + pair(62, 7) + pair(6, "CONTINUOUS");
  }
  s += pair(0, "ENDTAB");
  return s;
}

function line(layer, a, b) {
  return pair(0, "LINE") + pair(8, layer)
    + pair(10, round(a[0], 3)) + pair(20, round(a[1], 3)) + pair(30, round(a[2] ?? 0, 3))
    + pair(11, round(b[0], 3)) + pair(21, round(b[1], 3)) + pair(31, round(b[2] ?? 0, 3));
}

function polyline(layer, points, closed = true, elevation = 0) {
  let s = pair(0, "POLYLINE") + pair(8, layer) + pair(66, 1) + pair(70, closed ? 1 : 0)
    + pair(10, 0) + pair(20, 0) + pair(30, round(elevation, 3));
  for (const p of points) {
    s += pair(0, "VERTEX") + pair(8, layer) + pair(10, round(p[0], 3)) + pair(20, round(p[1], 3)) + pair(30, round(elevation, 3));
  }
  s += pair(0, "SEQEND") + pair(8, layer);
  return s;
}

function text(layer, str, x, y, height = 200, z = 0) {
  return pair(0, "TEXT") + pair(8, layer) + pair(10, round(x, 3)) + pair(20, round(y, 3)) + pair(30, round(z, 3))
    + pair(40, height) + pair(1, String(str).replace(/[\r\n]/g, " "));
}

function face3d(layer, pts) {
  const p = pts.length === 3 ? [...pts, pts[2]] : pts;
  let s = pair(0, "3DFACE") + pair(8, layer);
  const codes = [[10, 20, 30], [11, 21, 31], [12, 22, 32], [13, 23, 33]];
  for (let i = 0; i < 4; i++) {
    s += pair(codes[i][0], round(p[i][0], 3)) + pair(codes[i][1], round(p[i][1], 3)) + pair(codes[i][2], round(p[i][2], 3));
  }
  return s;
}

function footprintOfSolid(solid) {
  const b = solidsBounds([solid]);
  return [[b.min[0], b.min[1]], [b.max[0], b.min[1]], [b.max[0], b.max[1]], [b.min[0], b.max[1]]];
}

export function designToDXF(design, { include3D = true } = {}) {
  const layers = { ...(design.layers || {}) };
  const ensureLayer = (name) => { if (!layers[name]) layers[name] = { color: "#cccccc" }; };
  let ents = "";
  for (const el of design.elements) {
    const layer = el.layer || "0";
    ensureLayer(layer);
    if (el.type === "wall") {
      for (const s of el.solids || []) {
        const pts = s.vertices.slice(0, 4).map((v) => [v[0], v[1]]);
        ents += polyline(layer, pts, true);
      }
      const p = el.params;
      for (const o of p.openings || []) {
        const [x1, y1] = p.start, [x2, y2] = p.end;
        const L = p.length || Math.hypot(x2 - x1, y2 - y1);
        const dx = (x2 - x1) / L, dy = (y2 - y1) / L;
        const px = -dy * p.thickness / 2, py = dx * p.thickness / 2;
        const a = [x1 + dx * o.offset, y1 + dy * o.offset];
        const b = [x1 + dx * (o.offset + o.width), y1 + dy * (o.offset + o.width)];
        const opLayer = o.kind === "window" ? "A-WINDOW" : "A-DOOR";
        ensureLayer(opLayer);
        ents += line(opLayer, [a[0] - px, a[1] - py], [a[0] + px, a[1] + py]);
        ents += line(opLayer, [b[0] - px, b[1] - py], [b[0] + px, b[1] + py]);
      }
    } else if (el.type === "floor") {
      if (el.params?.polygon) ents += polyline(layer, el.params.polygon, true);
    } else if (el.type === "column") {
      const p = el.params;
      ents += polyline(layer, [[p.x - p.w / 2, p.y - p.d / 2], [p.x + p.w / 2, p.y - p.d / 2], [p.x + p.w / 2, p.y + p.d / 2], [p.x - p.w / 2, p.y + p.d / 2]], true);
    } else if (el.type === "beam" || el.type === "stair" || el.type === "asset" || el.type === "door" || el.type === "window") {
      for (const s of el.solids || []) ents += polyline(layer, footprintOfSolid(s), true);
    } else if (el.type === "roof") {
      const p = el.params;
      const x0 = p.x - p.overhang, y0 = p.y - p.overhang, x1 = p.x + p.w + p.overhang, y1 = p.y + p.d + p.overhang;
      ents += polyline(layer, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);
    } else if (el.type === "road") {
      const p = el.params;
      const pts = p.centerline.map((q) => [q.x, q.y]);
      ents += polyline(layer, pts, false);
      for (const sign of [1, -1]) {
        const edge = [];
        for (let i = 0; i < p.centerline.length; i++) {
          const a = p.centerline[Math.max(0, i - 1)], b = p.centerline[Math.min(p.centerline.length - 1, i + 1)];
          const dx = b.x - a.x, dy = b.y - a.y;
          const L = Math.hypot(dx, dy) || 1;
          edge.push([p.centerline[i].x - (dy / L) * sign * p.width / 2, p.centerline[i].y + (dx / L) * sign * p.width / 2]);
        }
        ents += polyline(layer, edge, false);
      }
    } else if (el.type === "polyline") {
      ents += polyline(layer, el.params.points, Boolean(el.params.closed));
    } else if (el.type === "label") {
      const p = el.params;
      ents += text(layer, p.text, p.x, p.y, 200, p.z ?? 0);
    }
    if (include3D) {
      for (const s of el.solids || []) {
        for (const f of s.faces) {
          if (f.length < 3) continue;
          ents += face3d("SELM-3D", f.map((i) => s.vertices[i]));
        }
      }
    }
  }
  if (include3D) ensureLayer("SELM-3D");
  const allSolids = design.elements.flatMap((e) => e.solids || []);
  const b = solidsBounds(allSolids);
  const header = pair(0, "SECTION") + pair(2, "HEADER")
    + pair(9, "$ACADVER") + pair(1, "AC1009")
    + pair(9, "$EXTMIN") + pair(10, round(Number.isFinite(b.min[0]) ? b.min[0] : 0, 2)) + pair(20, round(Number.isFinite(b.min[1]) ? b.min[1] : 0, 2)) + pair(30, 0)
    + pair(9, "$EXTMAX") + pair(10, round(Number.isFinite(b.max[0]) ? b.max[0] : 10000, 2)) + pair(20, round(Number.isFinite(b.max[1]) ? b.max[1] : 10000, 2)) + pair(30, 0)
    + pair(0, "ENDSEC");
  const tables = pair(0, "SECTION") + pair(2, "TABLES") + layerTable(layers) + pair(0, "ENDSEC");
  const entities = pair(0, "SECTION") + pair(2, "ENTITIES") + ents + pair(0, "ENDSEC");
  return header + tables + entities + pair(0, "EOF");
}

export function parseDXF(text) {
  const lines = String(text).replace(/\r/g, "").split("\n");
  const pairs = [];
  for (let i = 0; i + 1 < lines.length; i += 2) {
    const code = parseInt(lines[i].trim(), 10);
    if (Number.isNaN(code)) continue;
    pairs.push([code, lines[i + 1].trim()]);
  }
  const layers = {};
  const entities = [];
  let section = null;
  let current = null;
  let activePolyline = null;
  const pushCurrent = () => {
    if (!current) return;
    if (current.type === "LAYER") {
      layers[current.data[2] || "0"] = { color: current.data[62] || "7" };
    } else if (current.type && current.type !== "VERTEX") {
      entities.push(current);
    }
    current = null;
  };
  for (let i = 0; i < pairs.length; i++) {
    const [code, value] = pairs[i];
    if (code === 0 && value === "SECTION") {
      const next = pairs[i + 1];
      section = next && next[0] === 2 ? next[1] : null;
      continue;
    }
    if (code === 0 && value === "ENDSEC") {
      if (activePolyline) { entities.push(activePolyline); activePolyline = null; }
      pushCurrent();
      section = null;
      continue;
    }
    if (code === 0 && value === "EOF") {
      if (activePolyline) { entities.push(activePolyline); activePolyline = null; }
      pushCurrent();
      break;
    }
    if (code === 0) {
      if (value === "VERTEX" && activePolyline) {
        current = { type: "VERTEX", data: {} };
        continue;
      }
      if (value === "SEQEND" && activePolyline) {
        entities.push(activePolyline);
        activePolyline = null;
        current = null;
        continue;
      }
      if (activePolyline) { entities.push(activePolyline); activePolyline = null; current = null; }
      pushCurrent();
      if (value === "POLYLINE") {
        current = { type: "POLYLINE", data: {}, points: [] };
        activePolyline = current;
      } else {
        current = { type: value, data: {} };
      }
      continue;
    }
    if (!current) continue;
    if (current.type === "VERTEX") {
      if (code === 10 && activePolyline) activePolyline.points.push([parseFloat(value), 0]);
      else if (code === 20 && activePolyline && activePolyline.points.length) activePolyline.points[activePolyline.points.length - 1][1] = parseFloat(value);
      continue;
    }
    if (current.type === "LWPOLYLINE" && code === 10) {
      if (!current.points) current.points = [];
      current.points.push([parseFloat(value), 0]);
      continue;
    }
    if (current.type === "LWPOLYLINE" && code === 20) {
      if (current.points?.length) current.points[current.points.length - 1][1] = parseFloat(value);
      continue;
    }
    current.data[code] = value;
  }
  return { layers, entities };
}

export function designFromDXF(text) {
  const parsed = parseDXF(text);
  const elements = [];
  let n = 0;
  for (const e of parsed.entities) {
    const layer = e.data[8] || "0";
    if (e.type === "LINE") {
      elements.push({
        type: "polyline", name: `DXF Line ${++n}`, layer, material: null,
        params: { points: [[parseFloat(e.data[10]), parseFloat(e.data[20])], [parseFloat(e.data[11]), parseFloat(e.data[21])]], closed: false },
        solids: [],
      });
    } else if ((e.type === "LWPOLYLINE" || e.type === "POLYLINE") && e.points?.length >= 2) {
      elements.push({
        type: "polyline", name: `DXF Polyline ${++n}`, layer, material: null,
        params: { points: e.points, closed: String(e.data[70] || "0") === "1" },
        solids: [],
      });
    } else if (e.type === "TEXT") {
      elements.push({
        type: "label", name: `DXF Text ${++n}`, layer, material: null,
        params: { text: e.data[1] || "", x: parseFloat(e.data[10] || "0"), y: parseFloat(e.data[20] || "0"), z: parseFloat(e.data[30] || "0") },
        solids: [],
      });
    }
  }
  return { layers: parsed.layers, elements, entityCount: parsed.entities.length };
}
