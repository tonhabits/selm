import {
  add2, sub2, scale2, perp2, norm2, len2, dist2, pointOnSegment, clamp, round, deg2rad,
} from "./math.js";
import { box, orientedBox, prism, cylinder, cone, transformSolid, solidsBounds } from "./solids.js";

export function makeWall({
  start, end, thickness = 150, height = 2800, base = 0, openings = [],
  material = "brick", layer = "A-WALL", name,
}) {
  const [x1, y1] = start;
  const [x2, y2] = end;
  const L = dist2(start, end);
  const dir = norm2(sub2(end, start));
  const at = (t) => [x1 + dir[0] * t, y1 + dir[1] * t];
  const ops = openings
    .map((o) => ({
      ...o,
      width: Math.min(o.width, L),
      offset: clamp(o.offset, 0, Math.max(0, L - Math.min(o.width, L))),
    }))
    .sort((a, b) => a.offset - b.offset);
  const solids = [];
  let cursor = 0;
  for (const o of ops) {
    const oStart = o.offset;
    const oEnd = o.offset + o.width;
    if (oStart > cursor + 1e-6) {
      const a = at(cursor);
      const b = at(oStart);
      solids.push(orientedBox({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], z: base, thickness, height }));
    }
    const sill = Math.max(0, o.sill ?? 0);
    const oh = Math.min(o.height ?? 2100, Math.max(0, height - sill));
    if (sill > 0) {
      const a = at(oStart);
      const b = at(oEnd);
      solids.push(orientedBox({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], z: base, thickness, height: sill }));
    }
    if (sill + oh < height) {
      const a = at(oStart);
      const b = at(oEnd);
      solids.push(orientedBox({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], z: base + sill + oh, thickness, height: height - sill - oh }));
    }
    cursor = Math.max(cursor, oEnd);
  }
  if (cursor < L - 1e-6) {
    const a = at(cursor);
    const b = at(L);
    solids.push(orientedBox({ x1: a[0], y1: a[1], x2: b[0], y2: b[1], z: base, thickness, height }));
  }
  return {
    type: "wall",
    name: name || `Wall ${Math.round(x1)},${Math.round(y1)} → ${Math.round(x2)},${Math.round(y2)}`,
    layer,
    material,
    params: { start: [x1, y1], end: [x2, y2], thickness, height, base, openings: ops, length: L },
    solids,
  };
}

export function makeFloor({ polygon, thickness = 150, z = 0, material = "concrete", layer = "A-FLOOR", name = "Floor" }) {
  const solid = prism(polygon, z - thickness, z);
  return {
    type: "floor",
    name,
    layer,
    material,
    params: { polygon, thickness, z },
    solids: solid ? [solid] : [],
  };
}

export function makeRoom({ name, x, y, w, h, floorThickness = 150, material = "concrete", layer = "A-FLOOR" }) {
  const polygon = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const floor = makeFloor({ polygon, thickness: floorThickness, z: 0, material, layer, name: `Floor ${name}` });
  const label = {
    type: "label",
    name: `Label ${name}`,
    layer: "A-ANNO",
    material: null,
    params: { text: name, x: x + w / 2, y: y + h / 2, z: 20, room: name },
    solids: [],
  };
  return { floor, label, room: { name, x, y, w, h, area: w * h } };
}

export function makeColumn({ x, y, w = 300, d = 300, height = 2800, z = 0, material = "concrete", layer = "A-COLS", name }) {
  return {
    type: "column",
    name: name || `Column ${Math.round(x)},${Math.round(y)}`,
    layer,
    material,
    params: { x, y, w, d, height, z },
    solids: [box({ x: x - w / 2, y: y - d / 2, z, w, d, h: height })],
  };
}

export function makeBeam({ start, end, width = 200, depth = 300, z = 2500, material = "concrete", layer = "A-BEAM", name }) {
  const [x1, y1] = start;
  const [x2, y2] = end;
  return {
    type: "beam",
    name: name || `Beam ${Math.round(x1)},${Math.round(y1)} → ${Math.round(x2)},${Math.round(y2)}`,
    layer,
    material,
    params: { start: [x1, y1], end: [x2, y2], width, depth, z },
    solids: [orientedBox({ x1, y1, x2, y2, z, thickness: width, height: depth })],
  };
}

export function makeStair({
  x, y, width = 1000, run = 3000, rise = 2800, steps = 15, direction = "y",
  material = "concrete", layer = "A-STAIR", name = "Stair",
}) {
  const n = Math.max(1, Math.round(steps));
  const stepDepth = run / n;
  const stepHeight = rise / n;
  const solids = [];
  for (let i = 0; i < n; i++) {
    if (direction === "x") {
      solids.push(box({ x: x + i * stepDepth, y, z: 0, w: stepDepth, d: width, h: (i + 1) * stepHeight }));
    } else {
      solids.push(box({ x, y: y + i * stepDepth, z: 0, w: width, d: stepDepth, h: (i + 1) * stepHeight }));
    }
  }
  return {
    type: "stair",
    name,
    layer,
    material,
    params: { x, y, width, run, rise, steps: n, direction },
    solids,
  };
}

export function makeRoof({
  type = "gable", x = 0, y = 0, w = 1000, d = 1000, pitch = 30, overhang = 300,
  baseZ = 2800, material = "tile", layer = "A-ROOF", name,
}) {
  const x0 = x - overhang, y0 = y - overhang, x1 = x + w + overhang, y1 = y + d + overhang;
  const W = x1 - x0, D = y1 - y0;
  const tan = Math.tan(deg2rad(clamp(pitch, 0, 75)));
  let solids = [];
  if (type === "flat") {
    solids = [prism([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], baseZ, baseZ + 200)];
  } else if (type === "hip") {
    const H = (Math.min(W, D) / 2) * tan;
    if (W >= D) {
      const yc = (y0 + y1) / 2;
      const r1 = [x0 + D / 2, yc, baseZ + H];
      const r2 = [x1 - D / 2, yc, baseZ + H];
      const A = [x0, y0, baseZ], B = [x1, y0, baseZ], C = [x1, y1, baseZ], Dp = [x0, y1, baseZ];
      solids = [{
        vertices: [A, B, C, Dp, r1, r2],
        faces: [[0, 1, 5, 4], [2, 3, 4, 5], [3, 0, 4], [1, 2, 5]],
      }];
    } else {
      const xc = (x0 + x1) / 2;
      const r1 = [xc, y0 + W / 2, baseZ + H];
      const r2 = [xc, y1 - W / 2, baseZ + H];
      const A = [x0, y0, baseZ], B = [x1, y0, baseZ], C = [x1, y1, baseZ], Dp = [x0, y1, baseZ];
      solids = [{
        vertices: [A, B, C, Dp, r1, r2],
        faces: [[3, 0, 4, 5], [1, 2, 5, 4], [0, 1, 4], [2, 3, 5]],
      }];
    }
  } else {
    const H = (Math.min(W, D) / 2) * tan;
    if (W >= D) {
      const yc = (y0 + y1) / 2;
      const A = [x0, y0, baseZ], B = [x1, y0, baseZ], C = [x1, y1, baseZ], Dp = [x0, y1, baseZ];
      const R1 = [x0, yc, baseZ + H], R2 = [x1, yc, baseZ + H];
      solids = [{
        vertices: [A, B, C, Dp, R1, R2],
        faces: [[0, 1, 5, 4], [2, 3, 4, 5], [3, 0, 4], [1, 2, 5]],
      }];
    } else {
      const xc = (x0 + x1) / 2;
      const A = [x0, y0, baseZ], B = [x1, y0, baseZ], C = [x1, y1, baseZ], Dp = [x0, y1, baseZ];
      const R1 = [xc, y0, baseZ + H], R2 = [xc, y1, baseZ + H];
      solids = [{
        vertices: [A, B, C, Dp, R1, R2],
        faces: [[3, 0, 4, 5], [1, 2, 5, 4], [0, 1, 4], [2, 3, 5]],
      }];
    }
  }
  return {
    type: "roof",
    name: name || `${type} roof`,
    layer,
    material,
    params: { type, x, y, w, d, pitch, overhang, baseZ },
    solids,
  };
}

export function makeRoad({
  centerline, width = 6000, thickness = 150, curb = 150, curbHeight = 150,
  markings = true, material = "asphalt", layer = "C-ROAD", name = "Road",
}) {
  const pts = centerline.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0 }));
  const solids = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const zTop = (a.z + b.z) / 2;
    solids.push(orientedBox({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, z: zTop - thickness, thickness: width, height: thickness }));
    if (curb > 0) {
      const dir = norm2([b.x - a.x, b.y - a.y]);
      const perp = perp2(dir);
      for (const sign of [1, -1]) {
        const off = sign * (width / 2 + curb / 2);
        solids.push(orientedBox({
          x1: a.x + perp[0] * off, y1: a.y + perp[1] * off,
          x2: b.x + perp[0] * off, y2: b.y + perp[1] * off,
          z: zTop, thickness: curb, height: curbHeight,
        }));
      }
    }
    if (markings) {
      const L = dist2([a.x, a.y], [b.x, b.y]);
      const dir = norm2([b.x - a.x, b.y - a.y]);
      const perp = perp2(dir);
      const dash = 2000, gap = 2000;
      for (let s = 0; s + dash <= L; s += dash + gap) {
        const p1 = [a.x + dir[0] * s, a.y + dir[1] * s];
        const p2 = [a.x + dir[0] * (s + dash), a.y + dir[1] * (s + dash)];
        solids.push(orientedBox({ x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], z: zTop + 1, thickness: 100, height: 2 }));
      }
      for (const sign of [1, -1]) {
        const off = sign * (width / 2 - 250);
        solids.push(orientedBox({
          x1: a.x + perp[0] * off, y1: a.y + perp[1] * off,
          x2: b.x + perp[0] * off, y2: b.y + perp[1] * off,
          z: zTop + 1, thickness: 100, height: 2,
        }));
      }
    }
  }
  return {
    type: "road",
    name,
    layer,
    material,
    params: { centerline: pts, width, thickness, curb, curbHeight, markings },
    solids,
  };
}

export function makeDoorFrame({ x, y, width = 900, height = 2100, angle = 0, material = "wood", layer = "A-DOOR", name = "Door" }) {
  const t = 60;
  const solids = [
    box({ x: -width / 2, y: -t / 2, z: 0, w: t, d: t, h: height }),
    box({ x: width / 2 - t, y: -t / 2, z: 0, w: t, d: t, h: height }),
    box({ x: -width / 2, y: -t / 2, z: height - t, w: width, d: t, h: t }),
    box({ x: -width / 2 + t, y: -t / 2, z: 0, w: width - 2 * t, d: 40, h: height - t }),
  ].map((s) => transformSolid(s, { dx: x, dy: y, rotZ: deg2rad(angle) }));
  return { type: "door", name, layer, material, params: { x, y, width, height, angle }, solids };
}

export function makeWindowFrame({ x, y, width = 1200, height = 1500, sill = 900, angle = 0, material = "glass", layer = "A-WINDOW", name = "Window" }) {
  const t = 60;
  const solids = [
    box({ x: -width / 2, y: -t / 2, z: sill, w: t, d: t, h: height }),
    box({ x: width / 2 - t, y: -t / 2, z: sill, w: t, d: t, h: height }),
    box({ x: -width / 2, y: -t / 2, z: sill, w: width, d: t, h: t }),
    box({ x: -width / 2, y: -t / 2, z: sill + height - t, w: width, d: t, h: t }),
    box({ x: -width / 2 + t, y: -10, z: sill + t, w: width - 2 * t, d: 20, h: height - 2 * t }),
  ].map((s) => transformSolid(s, { dx: x, dy: y, rotZ: deg2rad(angle) }));
  return { type: "window", name, layer, material, params: { x, y, width, height, sill, angle }, solids };
}

export function defaultHouseRooms({ w = 10000, d = 8000, bedrooms = 2, bathrooms = 1 } = {}) {
  const rightW = Math.round(w * 0.42);
  const leftW = w - rightW;
  const bathH = bathrooms > 0 ? Math.round(d * 0.18) : 0;
  const bedArea = d - bathH;
  const rooms = [];
  const livingH = Math.round(d * 0.58);
  rooms.push({ name: "living", x: 0, y: 0, w: leftW, h: livingH });
  rooms.push({ name: "kitchen", x: 0, y: livingH, w: leftW, h: d - livingH });
  const n = Math.max(1, Math.round(bedrooms));
  const bedH = Math.floor(bedArea / n);
  for (let i = 0; i < n; i++) {
    const y = i * bedH;
    const h = i === n - 1 ? bedArea - y : bedH;
    rooms.push({ name: `bedroom_${i + 1}`, x: leftW, y, w: rightW, h });
  }
  for (let i = 0; i < bathrooms; i++) {
    const bh = Math.floor(bathH / bathrooms);
    const y = bedArea + i * bh;
    const h = i === bathrooms - 1 ? bathH - i * bh : bh;
    rooms.push({ name: `bathroom_${i + 1}`, x: leftW, y, w: rightW, h });
  }
  const bedH0 = bedH;
  const doors = [
    { x: Math.round(leftW * 0.25), y: 0, width: 900, height: 2100 },
    { x: Math.round(leftW * 0.5), y: livingH, width: 800, height: 2100 },
    { x: leftW, y: Math.round(bedH0 * 0.5), width: 800, height: 2100 },
  ];
  if (bathrooms > 0) doors.push({ x: leftW, y: Math.round(bedArea + bathH / 2), width: 700, height: 2100 });
  const windows = [
    { x: Math.round(leftW * 0.7), y: 0, width: 1200, height: 1500, sill: 900 },
    { x: 0, y: Math.round(livingH * 0.5), width: 1200, height: 1500, sill: 900 },
    { x: leftW + rightW, y: Math.round(bedH0 * 0.5), width: 1000, height: 1500, sill: 900 },
    { x: Math.round(leftW * 0.5), y: d, width: 1200, height: 1500, sill: 900 },
  ];
  return { rooms, doors, windows };
}

export function makeHouseLayout({
  rooms, doors = [], windows = [], wallThickness = 150, wallHeight = 2800,
  floorThickness = 150, includeFloors = true, includeLabels = true,
  columns = [], beams = [],
}) {
  const elements = [];
  const segMap = new Map();
  const addSeg = (a, b) => {
    const ka = `${round(a[0], 1)},${round(a[1], 1)}`;
    const kb = `${round(b[0], 1)},${round(b[1], 1)}`;
    const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
    if (!segMap.has(key)) segMap.set(key, { start: a, end: b });
  };
  for (const r of rooms) {
    addSeg([r.x, r.y], [r.x + r.w, r.y]);
    addSeg([r.x + r.w, r.y], [r.x + r.w, r.y + r.h]);
    addSeg([r.x + r.w, r.y + r.h], [r.x, r.y + r.h]);
    addSeg([r.x, r.y + r.h], [r.x, r.y]);
  }
  const walls = [];
  const unmatchedDoors = [];
  const unmatchedWindows = [];
  const openingsBySeg = new Map();
  const matchOpening = (o, kind) => {
    let best = null;
    for (const [key, seg] of segMap) {
      const hit = pointOnSegment([o.x, o.y], seg.start, seg.end, 1.5);
      if (hit.on) {
        if (!best || hit.dist < best.hit.dist) best = { key, seg, hit };
      }
    }
    if (!best) return false;
    const L = dist2(best.seg.start, best.seg.end);
    const width = o.width ?? (kind === "door" ? 900 : 1200);
    const offset = clamp(best.hit.t * L - width / 2, 0, Math.max(0, L - width));
    const opening = {
      kind,
      offset,
      width,
      height: o.height ?? (kind === "door" ? 2100 : 1500),
      sill: kind === "door" ? 0 : (o.sill ?? 900),
      label: o.label || kind,
    };
    if (!openingsBySeg.has(best.key)) openingsBySeg.set(best.key, []);
    openingsBySeg.get(best.key).push(opening);
    return true;
  };
  for (const d of doors) if (!matchOpening(d, "door")) unmatchedDoors.push(d);
  for (const w of windows) if (!matchOpening(w, "window")) unmatchedWindows.push(w);
  let wi = 0;
  for (const [key, seg] of segMap) {
    wi++;
    const ops = openingsBySeg.get(key) || [];
    walls.push(makeWall({
      start: seg.start, end: seg.end, thickness: wallThickness, height: wallHeight,
      openings: ops, name: `Wall ${wi}`,
    }));
  }
  elements.push(...walls);
  for (const d of unmatchedDoors) elements.push(makeDoorFrame(d));
  for (const w of unmatchedWindows) elements.push(makeWindowFrame(w));
  if (includeFloors) {
    for (const r of rooms) {
      elements.push(makeFloor({
        polygon: [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]],
        thickness: floorThickness, z: 0, name: `Floor ${r.name}`,
      }));
    }
  }
  if (includeLabels) {
    for (const r of rooms) {
      elements.push({
        type: "label", name: `Label ${r.name}`, layer: "A-ANNO", material: null,
        params: { text: r.name, x: r.x + r.w / 2, y: r.y + r.h / 2, z: 20, room: r.name },
        solids: [],
      });
    }
  }
  for (const c of columns) elements.push(makeColumn(c));
  for (const b of beams) elements.push(makeBeam(b));
  const bounds = solidsBounds(elements.flatMap((e) => e.solids));
  return {
    elements,
    walls,
    rooms: rooms.map((r) => ({ ...r, area: r.w * r.h })),
    openings: { doors: doors.length - unmatchedDoors.length, windows: windows.length - unmatchedWindows.length },
    unmatched: { doors: unmatchedDoors, windows: unmatchedWindows },
    bounds,
  };
}

export function makeAsset({ type = "table", x = 0, y = 0, z = 0, rot = 0, scale = 1, material, layer = "A-FURN", name }) {
  let solids = [];
  let mat = material;
  switch (type) {
    case "table":
      mat ||= "wood";
      solids = [
        box({ x: -600, y: -350, z: 720, w: 1200, d: 700, h: 40 }),
        ...[[-560, -310], [560 - 60, -310], [-560, 310 - 60], [560 - 60, 310 - 60]].map(([lx, ly]) => box({ x: lx, y: ly, z: 0, w: 60, d: 60, h: 720 })),
      ];
      break;
    case "chair":
      mat ||= "wood";
      solids = [
        box({ x: -225, y: -225, z: 420, w: 450, d: 450, h: 40 }),
        box({ x: -225, y: 185, z: 460, w: 450, d: 40, h: 450 }),
        ...[[-210, -210], [170, -210], [-210, 170], [170, 170]].map(([lx, ly]) => box({ x: lx, y: ly, z: 0, w: 40, d: 40, h: 420 })),
      ];
      break;
    case "sofa":
      mat ||= "fabric";
      solids = [
        box({ x: -900, y: -400, z: 0, w: 1800, d: 800, h: 350 }),
        box({ x: -900, y: 200, z: 350, w: 1800, d: 200, h: 450 }),
        box({ x: -900, y: -400, z: 350, w: 200, d: 800, h: 250 }),
        box({ x: 700, y: -400, z: 350, w: 200, d: 800, h: 250 }),
      ];
      break;
    case "bed":
      mat ||= "fabric";
      solids = [
        box({ x: -800, y: -1000, z: 0, w: 1600, d: 2000, h: 300 }),
        box({ x: -750, y: -950, z: 300, w: 1500, d: 1900, h: 200 }),
        box({ x: -800, y: 900, z: 0, w: 1600, d: 100, h: 800 }),
      ];
      break;
    case "cabinet":
      mat ||= "wood";
      solids = [box({ x: -500, y: -225, z: 0, w: 1000, d: 450, h: 1800 })];
      break;
    case "tree":
      mat ||= "grass";
      solids = [
        cylinder({ x: 0, y: 0, z: 0, r: 150, h: 1800, segments: 12 }),
        cone({ x: 0, y: 0, z: 1800, r: 900, h: 1800, segments: 12 }),
      ];
      break;
    case "lamp":
      mat ||= "steel";
      solids = [
        cylinder({ x: 0, y: 0, z: 0, r: 40, h: 1500, segments: 10 }),
        cone({ x: 0, y: 0, z: 1500, r: 250, h: 300, segments: 12 }),
      ];
      break;
    case "car":
      mat ||= "steel";
      solids = [
        box({ x: -2100, y: -900, z: 300, w: 4200, d: 1800, h: 700 }),
        box({ x: -1100, y: -800, z: 1000, w: 2200, d: 1600, h: 600 }),
        ...[[-1500, -950], [900, -950], [-1500, 750], [900, 750]].map(([lx, ly]) => box({ x: lx, y: ly, z: 0, w: 600, d: 200, h: 600 })),
      ];
      break;
    default:
      mat ||= "wood";
      solids = [box({ x: -300, y: -300, z: 0, w: 600, d: 600, h: 600 })];
  }
  const rotZ = deg2rad(rot);
  const transformed = solids.map((s) => transformSolid(s, { dx: x, dy: y, dz: z, rotZ, scale }));
  return {
    type: "asset",
    name: name || `${type} @ ${Math.round(x)},${Math.round(y)}`,
    layer,
    material: mat,
    params: { assetType: type, x, y, z, rot, scale },
    solids: transformed,
  };
}

export function makePolyline({ points, closed = false, layer = "0", material = null, name = "Polyline" }) {
  return {
    type: "polyline",
    name,
    layer,
    material,
    params: { points, closed },
    solids: [],
  };
}

export function makeLabel({ text, x, y, z = 0, layer = "A-ANNO", name }) {
  return {
    type: "label",
    name: name || `Label ${text}`,
    layer,
    material: null,
    params: { text, x, y, z },
    solids: [],
  };
}
