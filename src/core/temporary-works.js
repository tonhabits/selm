import { box, solidsBounds } from "./solids.js";

export const tempLayers = {
  "T-SCAF": "#f4a259",
  "T-CRANE": "#e0c068",
  "T-CABIN": "#8ab6d6",
  "T-HOARD": "#a5a5a5",
};

export function ensureTempLayers(design) {
  if (!design.layers) design.layers = {};
  for (const [name, color] of Object.entries(tempLayers)) {
    if (!design.layers[name]) design.layers[name] = { color, visible: true };
  }
  return design.layers;
}

function pos(v, label) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) throw new Error(`${label} must be a finite number > 0`);
  return n;
}

function point3(at) {
  if (!Array.isArray(at) || at.length < 3 || at.slice(0, 3).some((v) => !Number.isFinite(Number(v)))) {
    throw new Error("at must be a finite [x, y, z] point");
  }
  return [Math.round(Number(at[0])), Math.round(Number(at[1])), Math.round(Number(at[2]))];
}

export function scaffoldRun({ at = [0, 0, 0], length = 6000, height = 2000, bay = 2000, depth = 1000, material = "steel", layer = "T-SCAF", name } = {}) {
  const p = point3(at);
  const L = pos(length, "length");
  const H = pos(height, "height");
  const B = pos(bay, "bay");
  const D = pos(depth, "depth");
  if (L < 500) throw new Error("scaffold length must be >= 500");
  if (B < 500) throw new Error("scaffold bay must be >= 500");
  const bays = Math.ceil(L / B);
  const solids = [];
  for (let i = 0; i < bays; i++) {
    const x0 = p[0] + i * B;
    const bayLen = Math.min(B, L - i * B);
    solids.push(box({ x: x0, y: p[1], z: p[2], w: 50, d: 50, h: H }));
    solids.push(box({ x: x0, y: p[1] + D - 50, z: p[2], w: 50, d: 50, h: H }));
    solids.push(box({ x: x0, y: p[1], z: p[2] + H - 50, w: bayLen, d: 50, h: 50 }));
  }
  return {
    type: "temp", name: name || "Scaffold run", layer, material,
    params: { kind: "scaffold", at: p, length: L, height: H, bay: B, depth: D },
    solids,
  };
}

export function crane({ at = [0, 0, 0], height = 8000, jib = 6000, mast = 300, material = "steel", layer = "T-CRANE", name } = {}) {
  const p = point3(at);
  const H = pos(height, "height");
  const J = pos(jib, "jib");
  const M = pos(mast, "mast");
  const solids = [
    box({ x: p[0] - M / 2, y: p[1] - M / 2, z: p[2], w: M, d: M, h: H }),
    box({ x: p[0], y: p[1] - 100, z: p[2] + H - 200, w: J, d: 200, h: 200 }),
    box({ x: p[0] - 1000, y: p[1] - 100, z: p[2] + H - 200, w: 1000, d: 200, h: 200 }),
  ];
  return {
    type: "temp", name: name || "Tower crane", layer, material,
    params: { kind: "crane", at: p, height: H, jib: J, mast: M },
    solids,
  };
}

export function siteCabin({ at = [0, 0, 0], w = 2400, d = 6000, h = 2400, kind = "cabin", material = "steel", layer = "T-CABIN", name } = {}) {
  const p = point3(at);
  if (!["cabin", "toilet", "store", "office"].includes(kind)) throw new Error(`Unknown cabin kind: ${kind}`);
  const W = pos(w, "w");
  const D = pos(d, "d");
  const H = pos(h, "h");
  return {
    type: "temp", name: name || `Site ${kind}`, layer, material,
    params: { kind: "cabin", cabinKind: kind, at: p, w: W, d: D, h: H },
    solids: [box({ x: p[0], y: p[1], z: p[2], w: W, d: D, h: H })],
  };
}

export function hoardingRun({ at = [0, 0, 0], length = 10000, height = 2000, thickness = 50, material = "wood", layer = "T-HOARD", name } = {}) {
  const p = point3(at);
  const L = pos(length, "length");
  const H = pos(height, "height");
  const T = pos(thickness, "thickness");
  return {
    type: "temp", name: name || "Hoarding", layer, material,
    params: { kind: "hoarding", at: p, length: L, height: H, thickness: T },
    solids: [box({ x: p[0], y: p[1], z: p[2], w: L, d: T, h: H })],
  };
}

export function autoTempLayout(design, { bay = 2000 } = {}) {
  const solids = (design?.elements || []).flatMap((e) => e.solids || []);
  if (!solids.length) return [];
  const b = solidsBounds(solids);
  if (!Number.isFinite(b.min[0]) || !Number.isFinite(b.max[0])) return [];
  const minX = Math.round(b.min[0]), maxX = Math.round(b.max[0]);
  const minY = Math.round(b.min[1]), maxY = Math.round(b.max[1]);
  const minZ = Math.round(b.min[2]), maxZ = Math.round(b.max[2]);
  const widthX = Math.max(1, maxX - minX);
  const buildingH = Math.max(1, maxZ - minZ);
  const scaffoldH = Math.max(1000, Math.round(buildingH / 1000) * 1000);
  const baySize = Math.round(Number(bay) || 2000);
  const craneX = minX + 3000;
  const craneY = minY - 4000;
  const storeY = craneY;
  const toiletY = storeY - 6000 - 2000;
  return [
    hoardingRun({ at: [minX, minY - 2000, minZ], length: widthX, height: 2000, thickness: 50, name: "Site hoarding" }),
    crane({ at: [craneX, craneY, minZ], height: buildingH + 4000, jib: 6000, mast: 300, name: "Site tower crane" }),
    siteCabin({ at: [minX + 6000, storeY, minZ], w: 2400, d: 6000, h: 2400, kind: "store", name: "Site store" }),
    siteCabin({ at: [minX + 6000, toiletY, minZ], w: 2400, d: 6000, h: 2400, kind: "toilet", name: "Site toilet" }),
    scaffoldRun({ at: [minX, minY - 1000, minZ], length: widthX, height: scaffoldH, bay: baySize, depth: 1000, name: "Scaffold front" }),
    scaffoldRun({ at: [minX, maxY + 1000, minZ], length: widthX, height: scaffoldH, bay: baySize, depth: 1000, name: "Scaffold rear" }),
  ];
}
