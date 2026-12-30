import * as acad from "@node-projects/acad-ts";
import { createDesign, addElement } from "../../core/design-graph.js";
import { solidsBounds } from "../../core/solids.js";
import { newCadDocument, ensureLayer, hexToColor, colorToHex, resolveVersion } from "./dwg.js";

const {
  Line, LwPolyline, LwPolylineVertex, Circle, Arc, TextEntity, MText, Face3D,
  Insert, Hatch, HatchBoundaryPath, HatchBoundaryPathPolyline, HatchPattern, DimensionLinear,
  XYZ, XY, Color,
} = acad;

function layerOf(doc, name, colorHex) {
  return ensureLayer(doc, name || "0", colorHex || "#cccccc");
}

function addLine(doc, layer, a, b) {
  const line = new Line(new XYZ(a[0], a[1], a[2] ?? 0), new XYZ(b[0], b[1], b[2] ?? 0));
  line.layer = layer;
  doc.modelSpace.entities.add(line);
  return line;
}

function addPolyline(doc, layer, points, closed = true) {
  if (!points || points.length < 2) return null;
  const pl = new LwPolyline(points.map((p) => new LwPolylineVertex(new XY(p[0], p[1]))));
  pl.isClosed = Boolean(closed);
  pl.layer = layer;
  doc.modelSpace.entities.add(pl);
  return pl;
}

function addText(doc, layer, str, x, y, height = 200, z = 0) {
  const t = new TextEntity(String(str ?? "").replace(/[\r\n]+/g, " "));
  t.insertPoint = new XYZ(x, y, z);
  t.height = height;
  t.layer = layer;
  doc.modelSpace.entities.add(t);
  return t;
}

function addFace3D(doc, layer, pts) {
  const p = pts.length === 3 ? [...pts, pts[2]] : pts.slice(0, 4);
  const f = new Face3D();
  f.firstCorner = new XYZ(p[0][0], p[0][1], p[0][2] ?? 0);
  f.secondCorner = new XYZ(p[1][0], p[1][1], p[1][2] ?? 0);
  f.thirdCorner = new XYZ(p[2][0], p[2][1], p[2][2] ?? 0);
  f.fourthCorner = new XYZ(p[3][0], p[3][1], p[3][2] ?? 0);
  f.layer = layer;
  doc.modelSpace.entities.add(f);
  return f;
}

function footprintOfSolid(solid) {
  const b = solidsBounds([solid]);
  return [[b.min[0], b.min[1]], [b.max[0], b.min[1]], [b.max[0], b.max[1]], [b.min[0], b.max[1]]];
}

function addSolid3D(doc, layer3d, solid) {
  for (const face of solid.faces || []) {
    if (face.length < 3) continue;
    const pts = face.map((i) => solid.vertices[i]);
    if (pts.length <= 4) {
      addFace3D(doc, layer3d, pts);
    } else {
      for (let i = 1; i < pts.length - 1; i++) addFace3D(doc, layer3d, [pts[0], pts[i], pts[i + 1]]);
    }
  }
}

function addDimension(doc, layer, p1, p2, textPoint) {
  try {
    const d = new DimensionLinear();
    d.firstPoint = new XYZ(p1[0], p1[1], 0);
    d.secondPoint = new XYZ(p2[0], p2[1], 0);
    d.textMiddlePoint = new XYZ(textPoint[0], textPoint[1], 0);
    d.layer = layer;
    doc.modelSpace.entities.add(d);
    try { d.updateBlock?.(); } catch { /* optional */ }
    return d;
  } catch {
    return null;
  }
}

export function designToCadDocument(design, {
  version = "AC1032", include3D = true, dimensions = true, title = true, metadata = true,
} = {}) {
  const doc = newCadDocument({ version, units: design.units || "mm" });
  const layers = {};
  for (const [name, def] of Object.entries(design.layers || {})) {
    layers[name] = layerOf(doc, name, def.color);
  }
  const getLayer = (name, color = "#cccccc") => {
    if (!layers[name]) layers[name] = layerOf(doc, name, color);
    return layers[name];
  };
  const layer3d = include3D ? getLayer("SELM-3D", "#7fb3d5") : null;

  for (const el of design.elements || []) {
    const layer = getLayer(el.layer || "0", design.layers?.[el.layer]?.color);
    const p = el.params || {};
    if (el.type === "wall") {
      for (const s of el.solids || []) addPolyline(doc, layer, footprintOfSolid(s), true);
      const [x1, y1] = p.start || [0, 0];
      const [x2, y2] = p.end || [0, 0];
      const L = p.length || Math.hypot(x2 - x1, y2 - y1) || 1;
      const dx = (x2 - x1) / L, dy = (y2 - y1) / L;
      const px = -dy * (p.thickness || 150) / 2, py = dx * (p.thickness || 150) / 2;
      for (const o of p.openings || []) {
        const a = [x1 + dx * o.offset, y1 + dy * o.offset];
        const b = [x1 + dx * (o.offset + o.width), y1 + dy * (o.offset + o.width)];
        const opLayer = getLayer(o.kind === "window" ? "A-WINDOW" : "A-DOOR", o.kind === "window" ? "#7fb3d5" : "#8b5a2b");
        addLine(doc, opLayer, [a[0] - px, a[1] - py], [a[0] + px, a[1] + py]);
        addLine(doc, opLayer, [b[0] - px, b[1] - py], [b[0] + px, b[1] + py]);
      }
    } else if (el.type === "floor") {
      if (p.polygon) addPolyline(doc, layer, p.polygon, true);
    } else if (el.type === "column") {
      addPolyline(doc, layer, [[p.x - p.w / 2, p.y - p.d / 2], [p.x + p.w / 2, p.y - p.d / 2], [p.x + p.w / 2, p.y + p.d / 2], [p.x - p.w / 2, p.y + p.d / 2]], true);
    } else if (["beam", "stair", "asset", "door", "window"].includes(el.type)) {
      for (const s of el.solids || []) addPolyline(doc, layer, footprintOfSolid(s), true);
    } else if (el.type === "roof") {
      const x0 = p.x - p.overhang, y0 = p.y - p.overhang, x1 = p.x + p.w + p.overhang, y1 = p.y + p.d + p.overhang;
      addPolyline(doc, layer, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], true);
    } else if (el.type === "road") {
      const cl = p.centerline || [];
      addPolyline(doc, layer, cl.map((q) => [q.x, q.y]), false);
      for (const sign of [1, -1]) {
        const edge = [];
        for (let i = 0; i < cl.length; i++) {
          const a = cl[Math.max(0, i - 1)], b = cl[Math.min(cl.length - 1, i + 1)];
          const dx = b.x - a.x, dy = b.y - a.y;
          const L = Math.hypot(dx, dy) || 1;
          edge.push([cl[i].x - (dy / L) * sign * (p.width || 6000) / 2, cl[i].y + (dx / L) * sign * (p.width || 6000) / 2]);
        }
        addPolyline(doc, layer, edge, false);
      }
    } else if (el.type === "polyline") {
      addPolyline(doc, layer, p.points || [], Boolean(p.closed));
    } else if (el.type === "circle") {
      const c = new Circle(new XYZ(p.x, p.y, p.z ?? 0), p.r);
      c.layer = layer;
      doc.modelSpace.entities.add(c);
    } else if (el.type === "arc") {
      const a = new Arc(new XYZ(p.x, p.y, p.z ?? 0), p.r, p.startAngle ?? 0, p.endAngle ?? Math.PI / 2);
      a.layer = layer;
      doc.modelSpace.entities.add(a);
    } else if (el.type === "label") {
      addText(doc, layer, p.text || "", p.x || 0, p.y || 0, p.height || 200, p.z ?? 0);
    }
    if (include3D) {
      for (const s of el.solids || []) addSolid3D(doc, layer3d, s);
    }
  }

  if (metadata !== false) {
    const metaLayer = getLayer("SELM-META", "#444444");
    const meta = design.meta ? { ...design.meta } : undefined;
    if (meta) {
      delete meta.createdAt;
      delete meta.updatedAt;
    }
    const { name: _designName, ...designForMeta } = design;
    const json = JSON.stringify({ ...designForMeta, ...(meta ? { meta } : {}) });
    const chunks = [];
    for (let i = 0; i < json.length; i += 200) chunks.push(json.slice(i, i + 200));
    chunks.forEach((chunk, i) => addText(doc, metaLayer, `SELM-META|${i}|${chunks.length}|${chunk}`, 0, 0, 100));
  }

  const allSolids = (design.elements || []).flatMap((e) => e.solids || []);
  const b = solidsBounds(allSolids);
  if (dimensions && Number.isFinite(b.min[0]) && Number.isFinite(b.max[0])) {
    const anno = getLayer("A-ANNO", "#ffffff");
    addDimension(doc, anno, [b.min[0], b.min[1]], [b.max[0], b.min[1]], [(b.min[0] + b.max[0]) / 2, b.min[1] - 700]);
    addDimension(doc, anno, [b.min[0], b.min[1]], [b.min[0], b.max[1]], [b.min[0] - 700, (b.min[1] + b.max[1]) / 2]);
    if (title) addText(doc, anno, "SELM", b.min[0], b.max[1] + 900, 320);
  }
  return doc;
}

function lwPolylinePoints(e) {
  const verts = Array.from(e.vertices || []);
  if (!verts.length) return [];
  if (!verts.some((v) => Math.abs(v.bulge || 0) > 1e-12)) return verts.map((v) => [v.location.x, v.location.y]);
  const points = [];
  const n = verts.length;
  const segCount = e.isClosed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const cur = verts[i], nxt = verts[(i + 1) % n];
    const ax = cur.location.x, ay = cur.location.y, bx = nxt.location.x, by = nxt.location.y;
    const bulge = cur.bulge || 0;
    if (Math.abs(bulge) < 1e-12 || (ax === bx && ay === by)) {
      if (!points.length) points.push([ax, ay]);
      points.push([bx, by]);
      continue;
    }
    const chord = Math.hypot(bx - ax, by - ay);
    const theta = 4 * Math.atan(Math.abs(bulge));
    const radius = chord / (2 * Math.sin(theta / 2)) || 0;
    const sagitta = radius * (1 - Math.cos(theta / 2));
    const steps = sagitta < 0.25 ? 2 : Math.max(2, Math.min(32, Math.ceil(theta / (Math.PI / 18)) + 1));
    const { center } = Arc.getCenter(new XY(ax, ay), new XY(bx, by), bulge);
    const startAngle = Math.atan2(ay - center.y, ax - center.x);
    let endAngle = Math.atan2(by - center.y, bx - center.x);
    if (bulge > 0 && endAngle < startAngle) endAngle += Math.PI * 2;
    else if (bulge < 0 && endAngle > startAngle) endAngle -= Math.PI * 2;
    const increment = (endAngle - startAngle) / (steps - 1);
    for (let k = points.length ? 1 : 0; k < steps; k++) {
      const a = startAngle + increment * k;
      points.push([center.x + radius * Math.cos(a), center.y + radius * Math.sin(a)]);
    }
    points[points.length - 1] = [bx, by];
  }
  if (e.isClosed && points.length > 1) {
    const [fx, fy] = points[0], [lx, ly] = points[points.length - 1];
    if (Math.hypot(fx - lx, fy - ly) < 1e-9) points.pop();
  }
  return points;
}

function entityToElement(e, design, prefix = "") {
  const layer = e.layer?.name || "0";
  const n = e.constructor.name;
  const base = { layer, material: null, solids: [] };
  if (n === "Line") {
    return { ...base, type: "polyline", name: `${prefix}DXF Line`, params: { points: [[e.startPoint.x, e.startPoint.y], [e.endPoint.x, e.endPoint.y]], closed: false } };
  }
  if (n === "LwPolyline") {
    const pts = lwPolylinePoints(e);
    return { ...base, type: "polyline", name: `${prefix}DXF Polyline`, params: { points: pts, closed: Boolean(e.isClosed) } };
  }
  if (n === "Polyline2D" || n === "Polyline") {
    const pts = (e.vertices || []).map((v) => [v.location.x, v.location.y]);
    return { ...base, type: "polyline", name: `${prefix}DXF Polyline`, params: { points: pts, closed: Boolean(e.isClosed) } };
  }
  if (n === "XLine" || n === "Ray") {
    const p = e.firstPoint || { x: 0, y: 0 };
    const d = e.direction || { x: 1, y: 0 };
    const len = 50000;
    const a = n === "Ray" ? [p.x, p.y] : [p.x - d.x * len, p.y - d.y * len];
    const b = [p.x + d.x * len, p.y + d.y * len];
    return { ...base, type: "polyline", name: `${prefix}DXF ${n}`, params: { points: [a, b], closed: false } };
  }
  if (n === "Circle") {
    return { ...base, type: "circle", name: `${prefix}DXF Circle`, params: { x: e.center.x, y: e.center.y, z: e.center.z || 0, r: e.radius } };
  }
  if (n === "Arc") {
    return { ...base, type: "arc", name: `${prefix}DXF Arc`, params: { x: e.center.x, y: e.center.y, z: e.center.z || 0, r: e.radius, startAngle: e.startAngle, endAngle: e.endAngle } };
  }
  if (n === "TextEntity" || n === "MText") {
    return { ...base, type: "label", name: `${prefix}DXF Text`, params: { text: e.value || "", x: e.insertPoint?.x ?? 0, y: e.insertPoint?.y ?? 0, z: e.insertPoint?.z ?? 0, height: e.height || 200 } };
  }
  if (n === "Hatch") {
    const pts = [];
    for (const path of e.paths || []) {
      try { for (const q of path.getPoints ? path.getPoints() : []) pts.push([q.x, q.y]); } catch { /* ignore */ }
    }
    return { ...base, type: "hatch", name: `${prefix}Hatch`, params: { pattern: e.pattern?.name || "SOLID", points: pts } };
  }
  if (n === "DimensionLinear" || n === "DimensionAligned" || n === "Dimension") {
    return {
      ...base, type: "dimension", name: `${prefix}Dimension`,
      params: {
        measurement: e.measurement ?? null,
        text: e.text || "",
        firstPoint: e.firstPoint ? [e.firstPoint.x, e.firstPoint.y] : null,
        secondPoint: e.secondPoint ? [e.secondPoint.x, e.secondPoint.y] : null,
        textMiddlePoint: e.textMiddlePoint ? [e.textMiddlePoint.x, e.textMiddlePoint.y] : null,
      },
    };
  }
  if (n === "Face3D") {
    return {
      ...base, type: "mesh", name: `${prefix}3DFace`,
      params: { corners: [e.firstCorner, e.secondCorner, e.thirdCorner, e.fourthCorner].map((q) => [q.x, q.y, q.z]) },
    };
  }
  return null;
}

export function cadDocumentToDesign(doc, { name = "Imported CAD", include3D = false, useMetadata = true } = {}) {
  if (useMetadata) {
    const chunks = [];
    for (const e of doc.modelSpace.entities) {
      if ((e.layer?.name || "") !== "SELM-META") continue;
      const n = e.constructor.name;
      if (n !== "TextEntity" && n !== "MText") continue;
      const val = String(e.value || "");
      if (!val.startsWith("SELM-META|")) continue;
      const parts = val.split("|");
      const idx = Number(parts[1]), total = Number(parts[2]);
      const chunk = parts.slice(3).join("|");
      if (Number.isFinite(idx) && Number.isFinite(total)) chunks.push({ idx, total, chunk });
    }
    if (chunks.length) {
      chunks.sort((a, b) => a.idx - b.idx);
      const total = chunks[0].total;
      if (chunks.length === total && chunks.every((c, i) => c.idx === i)) {
        try {
          const parsed = JSON.parse(chunks.map((c) => c.chunk).join(""));
          if (parsed && Array.isArray(parsed.elements)) {
            if (name && name !== "Imported CAD") parsed.name = name;
            return parsed;
          }
        } catch { /* fall back to entity conversion */ }
      }
    }
  }
  const design = createDesign({ name });
  design.layers = {};
  for (const l of doc.layers) {
    if (l.name === "SELM-META") continue;
    design.layers[l.name] = { color: colorToHex(l.color), visible: l.isOn !== false };
  }
  if (!design.layers["0"]) design.layers["0"] = { color: "#cccccc", visible: true };
  let count = 0;
  const convert = (entity, prefix = "") => {
    const layerName = entity.layer?.name || "0";
    if (layerName === "SELM-META") return;
    if (!include3D && layerName === "SELM-3D") return;
    if (entity.constructor.name === "Insert") {
      try {
        for (const child of entity.explode()) convert(child, `${prefix}${entity.block?.name || "BLOCK"}/`);
      } catch { /* ignore broken block refs */ }
      return;
    }
    const el = entityToElement(entity, design, prefix);
    if (!el) return;
    if (el.type === "mesh" && !include3D) return;
    el.name = `${el.name} ${++count}`;
    addElement(design, el);
  };
  for (const entity of doc.modelSpace.entities) convert(entity);
  return design;
}

export function designToDwgDoc(design, opts = {}) {
  return designToCadDocument(design, opts);
}
