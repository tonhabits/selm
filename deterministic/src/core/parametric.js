import { createDesign, addElement, addElements } from "./design-graph.js";
import {
  defaultHouseRooms, makeHouseLayout, makeRoof, makeRoad, makeStair, makeColumn, makeAsset,
} from "./geometry.js";
import { analyzeDesignSunlight } from "./sunlight.js";

export const PARAM_PRESETS = {
  compact: { label: "Compact 6×6 · 1BR", w: 6000, d: 6000, bedrooms: 1, bathrooms: 1, wallThickness: 150, wallHeight: 2700, roofType: "gable", roofPitch: 28, roofOverhang: 250, road: true, roadWidth: 5000, stair: false, columns: true, columnSize: 250, furniture: true, sunlight: false },
  standard: { label: "Standard 10×8 · 2BR", w: 10000, d: 8000, bedrooms: 2, bathrooms: 1, wallThickness: 150, wallHeight: 2800, roofType: "gable", roofPitch: 30, roofOverhang: 300, road: true, roadWidth: 6000, stair: true, stairSteps: 15, columns: true, columnSize: 300, furniture: true, sunlight: false },
  family: { label: "Family 14×10 · 3BR", w: 14000, d: 10000, bedrooms: 3, bathrooms: 2, wallThickness: 175, wallHeight: 3000, roofType: "hip", roofPitch: 32, roofOverhang: 400, road: true, roadWidth: 7000, stair: true, stairSteps: 17, columns: true, columnSize: 350, furniture: true, sunlight: true },
  villa: { label: "Villa 16×12 · 4BR", w: 16000, d: 12000, bedrooms: 4, bathrooms: 3, wallThickness: 200, wallHeight: 3200, roofType: "hip", roofPitch: 34, roofOverhang: 500, road: true, roadWidth: 8000, stair: true, stairSteps: 18, columns: true, columnSize: 400, furniture: true, sunlight: true },
  cafe: { label: "Cafe 12×8 · open plan", w: 12000, d: 8000, bedrooms: 1, bathrooms: 1, wallThickness: 150, wallHeight: 3400, roofType: "flat", roofPitch: 0, roofOverhang: 300, road: true, roadWidth: 6000, stair: false, columns: true, columnSize: 300, furniture: true, sunlight: true },
  ruko: { label: "Ruko 5×12 · 2 floors", w: 5000, d: 12000, bedrooms: 2, bathrooms: 2, wallThickness: 150, wallHeight: 3200, roofType: "flat", roofPitch: 0, roofOverhang: 200, road: true, roadWidth: 6000, stair: true, stairSteps: 18, columns: true, columnSize: 300, furniture: true, sunlight: false },
};

export const DEFAULT_PARAMS = {
  w: 10000,
  d: 8000,
  bedrooms: 2,
  bathrooms: 1,
  wallThickness: 150,
  wallHeight: 2800,
  roofType: "gable",
  roofPitch: 30,
  roofOverhang: 300,
  road: true,
  roadWidth: 6000,
  stair: true,
  stairSteps: 15,
  columns: true,
  columnSize: 300,
  furniture: true,
  sunlight: false,
};

export function normalizeParams(input = {}) {
  const p = { ...DEFAULT_PARAMS, ...input };
  const num = (v, d, min, max) => {
    const n = Number(v);
    if (!Number.isFinite(n)) return d;
    return Math.max(min, Math.min(max, n));
  };
  return {
    w: Math.round(num(p.w, 10000, 3000, 40000)),
    d: Math.round(num(p.d, 8000, 3000, 40000)),
    bedrooms: Math.round(num(p.bedrooms, 2, 1, 8)),
    bathrooms: Math.round(num(p.bathrooms, 1, 0, 4)),
    wallThickness: Math.round(num(p.wallThickness, 150, 80, 400)),
    wallHeight: Math.round(num(p.wallHeight, 2800, 2200, 5000)),
    roofType: ["gable", "hip", "flat"].includes(p.roofType) ? p.roofType : "gable",
    roofPitch: num(p.roofPitch, 30, 0, 60),
    roofOverhang: Math.round(num(p.roofOverhang, 300, 0, 1500)),
    road: Boolean(p.road),
    roadWidth: Math.round(num(p.roadWidth, 6000, 2000, 20000)),
    stair: Boolean(p.stair),
    stairSteps: Math.round(num(p.stairSteps, 15, 3, 40)),
    columns: Boolean(p.columns),
    columnSize: Math.round(num(p.columnSize, 300, 150, 800)),
    furniture: Boolean(p.furniture),
    sunlight: Boolean(p.sunlight),
  };
}

export function buildParametricDesign(input = {}, { name = "SELM Parametric" } = {}) {
  const p = normalizeParams(input);
  const design = createDesign({ name });
  const layout = defaultHouseRooms({ w: p.w, d: p.d, bedrooms: p.bedrooms, bathrooms: p.bathrooms });
  const cols = p.columns ? [
    { x: 0, y: 0, w: p.columnSize, d: p.columnSize, height: p.wallHeight },
    { x: p.w, y: 0, w: p.columnSize, d: p.columnSize, height: p.wallHeight },
    { x: 0, y: p.d, w: p.columnSize, d: p.columnSize, height: p.wallHeight },
    { x: p.w, y: p.d, w: p.columnSize, d: p.columnSize, height: p.wallHeight },
  ] : [];
  const res = makeHouseLayout({
    rooms: layout.rooms, doors: layout.doors, windows: layout.windows,
    wallThickness: p.wallThickness, wallHeight: p.wallHeight, columns: cols,
  });
  addElements(design, res.elements);
  addElement(design, makeRoof({
    type: p.roofType, x: 0, y: 0, w: p.w, d: p.d, pitch: p.roofPitch,
    overhang: p.roofOverhang, baseZ: p.wallHeight,
  }));
  if (p.road) {
    addElement(design, makeRoad({
      centerline: [{ x: 0, y: -3000, z: 0 }, { x: p.w, y: -3000, z: 0 }],
      width: p.roadWidth, thickness: 150,
    }));
  }
  if (p.stair) {
    addElement(design, makeStair({
      x: 500, y: 500, width: 1000, run: 3000, rise: p.wallHeight,
      steps: p.stairSteps, direction: "y",
    }));
  }
  if (p.furniture) {
    const living = layout.rooms.find((r) => r.name === "living") || layout.rooms[0];
    const kitchen = layout.rooms.find((r) => r.name === "kitchen") || layout.rooms[0];
    const bed = layout.rooms.find((r) => r.name.startsWith("bedroom")) || layout.rooms[0];
    addElement(design, makeAsset({ type: "sofa", x: Math.round(living.x + living.w / 2), y: Math.round(living.y + living.h / 2) }));
    addElement(design, makeAsset({ type: "table", x: Math.round(kitchen.x + kitchen.w / 2), y: Math.round(kitchen.y + kitchen.h / 2) }));
    addElement(design, makeAsset({ type: "bed", x: Math.round(bed.x + bed.w / 2), y: Math.round(bed.y + bed.h / 2) }));
    addElement(design, makeAsset({ type: "tree", x: Math.round(p.w + 1500), y: Math.round(p.d / 2) }));
  }
  if (p.sunlight) {
    const result = analyzeDesignSunlight(design, { date: "2026-06-21", lat: -6.2, lon: 106.8, tz: 7, step: 1000 });
    addElement(design, {
      type: "sunlight", name: `Sunlight ${result.date}`, layer: "A-ANALYSIS", material: null,
      params: result, solids: [],
    });
  }
  return { design, params: p, layout };
}
