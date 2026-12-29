import { round } from "./math.js";
import { box, orientedBox, solidsBounds } from "./solids.js";

export const mepLayers = {
  "M-HVAC": "#66bb6a",
  "M-PLUMB": "#26c6da",
  "M-ELEC": "#ffca28",
  "M-FIRE": "#ef5350",
  "M-LIFT": "#ab47bc",
};

export function ensureMepLayers(design) {
  if (!design.layers) design.layers = {};
  for (const [name, color] of Object.entries(mepLayers)) {
    if (!design.layers[name]) design.layers[name] = { color, visible: true };
  }
  return design.layers;
}

function cleanPath(path) {
  if (!Array.isArray(path) || path.length < 2) throw new Error("path must contain at least 2 points");
  return path.map((p, i) => {
    if (!Array.isArray(p) || p.length < 3 || p.slice(0, 3).some((v) => !Number.isFinite(Number(v)))) {
      throw new Error(`path[${i}] must be a finite [x, y, z] point`);
    }
    return [Number(p[0]), Number(p[1]), Number(p[2])];
  });
}

function segmentBox(a, b, width, height) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const planar = Math.hypot(dx, dy);
  if (planar < 1e-6) {
    if (Math.abs(dz) < 1e-6) return null;
    return box({ x: a[0] - width / 2, y: a[1] - width / 2, z: Math.min(a[2], b[2]), w: width, d: width, h: Math.abs(dz) });
  }
  return orientedBox({
    x1: a[0], y1: a[1], x2: b[0], y2: b[1],
    z: Math.min(a[2], b[2]) - height / 2,
    thickness: width,
    height: height + Math.abs(dz),
  });
}

function segmentCylinder(a, b, radius, segments = 12) {
  const ax = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(ax[0], ax[1], ax[2]);
  if (len < 1e-6) return null;
  const w = [ax[0] / len, ax[1] / len, ax[2] / len];
  const helper = Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  const u0 = [w[1] * helper[2] - w[2] * helper[1], w[2] * helper[0] - w[0] * helper[2], w[0] * helper[1] - w[1] * helper[0]];
  const ul = Math.hypot(u0[0], u0[1], u0[2]) || 1;
  const u = [u0[0] / ul, u0[1] / ul, u0[2] / ul];
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const vertices = [];
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t) * radius, s = Math.sin(t) * radius;
    const off = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
    vertices.push([round(a[0] + off[0], 4), round(a[1] + off[1], 4), round(a[2] + off[2], 4)]);
  }
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    const c = Math.cos(t) * radius, s = Math.sin(t) * radius;
    const off = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
    vertices.push([round(b[0] + off[0], 4), round(b[1] + off[1], 4), round(b[2] + off[2], 4)]);
  }
  const faces = [];
  const capA = Array.from({ length: segments }, (_, i) => segments - 1 - i);
  const capB = Array.from({ length: segments }, (_, i) => segments + i);
  faces.push(capA, capB);
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    faces.push([i, j, j + segments, i + segments]);
  }
  return { vertices, faces };
}

function runSegments(path, build) {
  const pts = cleanPath(path);
  const solids = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const s = build(pts[i], pts[i + 1]);
    if (s) solids.push(s);
  }
  return solids;
}

export function ductRun({ path, width = 400, height = 300, layer = "M-HVAC", material = "steel", name } = {}) {
  const pts = cleanPath(path);
  if (!(width > 0) || !(height > 0)) throw new Error("duct width/height must be > 0");
  return {
    type: "mep", name: name || "HVAC duct", layer, material,
    params: { kind: "duct", path: pts, width, height },
    solids: runSegments(pts, (a, b) => segmentBox(a, b, width, height)),
  };
}

export function pipeRun({ path, diameter = 100, layer = "M-PLUMB", material = "steel", name } = {}) {
  const pts = cleanPath(path);
  if (!(diameter > 0)) throw new Error("pipe diameter must be > 0");
  return {
    type: "mep", name: name || "Plumbing pipe", layer, material,
    params: { kind: "pipe", path: pts, diameter },
    solids: runSegments(pts, (a, b) => segmentCylinder(a, b, diameter / 2, 12)),
  };
}

export function conduitRun({ path, diameter = 25, layer = "M-ELEC", material = "steel", name } = {}) {
  const pts = cleanPath(path);
  if (!(diameter > 0)) throw new Error("conduit diameter must be > 0");
  return {
    type: "mep", name: name || "Electrical conduit", layer, material,
    params: { kind: "conduit", path: pts, diameter },
    solids: runSegments(pts, (a, b) => segmentCylinder(a, b, diameter / 2, 12)),
  };
}

export function autoMepLayout(design, { spacing = 600 } = {}) {
  const solids = (design?.elements || []).flatMap((e) => e.solids || []);
  if (!solids.length) return [];
  const b = solidsBounds(solids);
  if (!Number.isFinite(b.min[0]) || !Number.isFinite(b.max[0])) return [];
  const minX = Math.round(b.min[0]), maxX = Math.round(b.max[0]);
  const minY = Math.round(b.min[1]), maxY = Math.round(b.max[1]);
  const minZ = Math.round(b.min[2]), maxZ = Math.round(b.max[2]);
  const cx = Math.round((minX + maxX) / 2);
  const cy = Math.round((minY + maxY) / 2);
  const gap = Math.round(Number(spacing) || 600);
  return [
    ductRun({
      path: [[minX, cy, maxZ - 350], [maxX, cy, maxZ - 350]],
      width: 400, height: 300, layer: "M-HVAC", name: "HVAC main duct",
    }),
    pipeRun({
      path: [[cx, minY, maxZ - 500], [cx, maxY, maxZ - 500]],
      diameter: 100, layer: "M-PLUMB", name: "Plumbing main",
    }),
    conduitRun({
      path: [[minX, minY + gap, minZ + 2400], [maxX, minY + gap, minZ + 2400]],
      diameter: 25, layer: "M-ELEC", name: "Electrical conduit",
    }),
    pipeRun({
      path: [[minX, cy + gap, maxZ - 300], [maxX, cy + gap, maxZ - 300]],
      diameter: 80, layer: "M-FIRE", name: "Fire main",
    }),
  ];
}
