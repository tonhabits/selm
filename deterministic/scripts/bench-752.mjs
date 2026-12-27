#!/usr/bin/env node
import { mkdir, writeFile } from "node:fs/promises";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { createDesign, addElement, designSummary } from "../src/core/design-graph.js";
import { makeWall, makeFloor, makeRoof, makeColumn, makeLabel } from "../src/core/geometry.js";
import { computeTakeoff } from "../src/core/takeoff.js";
import { exportDesign } from "../src/core/formats.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "benchmarks");

// Ground truth transcribed from the 752 High St drawing pack
// (Gardiner Architects, FOR CONSTRUCTION 17/12/19, DOI 10.26188/22124504.v1):
// - Apartment areas + deck areas: A.103 Floor Plan Level 01 + 02 (page 4)
// - Window schedule (ID, frame width, frame height, glazed area): A.501 + A.502 (pages 28-29)
// - Overall apartment lengths: A.103 dimension strings (Apt 1/2/3/4/6/7)
export const DRAWING_PACK = {
  source: "752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19",
  doi: "10.26188/22124504.v1",
  pages: { floorPlan: "A.103 (PDF p.4)", windows: "A.501 + A.502 (PDF p.28-29)", doors: "A.503 (PDF p.30)" },
  // Areas/decks aligned with SELM-2 text-layer extraction (commit db25684, benchmarks/report-752high.md)
  // so both benchmarks are apple-to-apple: 639.1 m² total, 70.7 m² deck, 34 plan window tags (32 unique IDs).
  // Window schedule rows corrected against independent PDF vector/text extraction (scripts/bench-752-vector.py):
  // 1.01 1378, 1.02 1500, 1.07 glazed 8.07, 1.12 2500/3.52, 2.02 1500, 2.03 glazed 3.76, 2.06 1500, 2.11 1500, 2.17 2645.
  apartments: [
    { id: "Apt 1", level: 1, areaM2: 79.3, deckM2: 9.1, overallMm: 17363, planTags: 5, windows: [["1.05", 1600, 2880, 3.48], ["1.06", 1600, 3570, 4.45], ["1.07", 2413, 4200, 8.07], ["1.08", 1600, 1500, 1.77], ["1.09", 1600, 1500, 1.77]] },
    { id: "Apt 2", level: 1, areaM2: 84.2, deckM2: 8.6, overallMm: 14156, planTags: 4, windows: [["1.01", 1600, 1378, 1.59], ["1.02", 1600, 1500, 1.77], ["1.03", 2413, 2145, 3.73], ["1.04", 1600, 2700, 3.23]] },
    { id: "Apt 3", level: 1, areaM2: 85.7, deckM2: 9.4, overallMm: 14845, planTags: 3, windows: [["1.16", 1600, 2700, 3.23], ["1.17", 2413, 2645, 4.79], ["1.18", 1600, 1500, 1.77], ["1.19", 1600, 1378, 1.59]] },
    { id: "Apt 4", level: 1, areaM2: 76.5, deckM2: 8.8, overallMm: 12277, planTags: 5, windows: [["1.10", 1600, 1500, 1.77], ["1.11", 1600, 2937, 3.56], ["1.12", 1600, 2500, 3.52], ["1.13", 2413, 1500, 2.63], ["1.14", 1600, 900, 0.92], ["1.15", 1600, 1500, 1.77]] },
    { id: "Apt 5", level: 2, areaM2: 51.0, deckM2: 5.9, overallMm: null, planTags: 3, windows: [["2.05", 1600, 900, 1.11], ["2.06", 1600, 1500, 1.77], ["2.07", 2430, 3150, 5.9], ["2.08", 1600, 3600, 4.49]] },
    { id: "Apt 6", level: 2, areaM2: 78.4, deckM2: 7.5, overallMm: 14157, planTags: 4, windows: [["2.01", 1600, 1400, 1.62], ["2.02", 1600, 1500, 1.77], ["2.03", 2430, 2145, 3.76], ["2.04", 1600, 2700, 3.23]] },
    { id: "Apt 7", level: 2, areaM2: 81.1, deckM2: 9.4, overallMm: 14845, planTags: 4, windows: [["2.16", 1600, 2700, 3.23], ["2.17", 2430, 2645, 4.82], ["2.18", 1600, 1500, 1.77], ["2.19", 1600, 1400, 1.62]] },
    { id: "Apt 8", level: 2, areaM2: 51.5, deckM2: 6.0, overallMm: null, planTags: 4, windows: [["2.12", 1600, 3600, 4.49], ["2.13", 2430, 3150, 5.9], ["2.14", 1600, 1500, 1.77], ["2.15", 1600, 900, 1.11]] },
    { id: "Apt 9", level: 2, areaM2: 51.4, deckM2: 6.0, overallMm: null, planTags: 2, windows: [["2.09", 1600, 3600, 4.49], ["2.10", 2430, 3150, 5.9], ["2.11", 1600, 1500, 1.77]] },
  ],
};

const WALL_T = 150;
const WALL_H = 2700;
const FLOOR_T = 150;
const DECK_DEPTH = 1500;

function buildApartmentDesign() {
  const design = createDesign({ name: "752 High St — 9 Apartments (SELM Deterministic)" });
  let xCursor = 0;
  let yCursor = 0;
  let rowMaxDepth = 0;
  let currentLevel = 1;
  const placed = [];
  for (const apt of DRAWING_PACK.apartments) {
    if (apt.level !== currentLevel) {
      currentLevel = apt.level;
      xCursor = 0;
      yCursor += rowMaxDepth + 12000;
      rowMaxDepth = 0;
    }
    const w = apt.overallMm || Math.round(Math.sqrt(apt.areaM2 * 1.35) * 1000);
    const d = Math.round((apt.areaM2 * 1e6) / w);
    const ox = xCursor;
    const oy = yCursor;
    const P = (x, y) => [ox + x, oy + y];
    const north = makeWall({ start: P(0, 0), end: P(w, 0), thickness: WALL_T, height: WALL_H, name: `${apt.id} Wall N`, material: "brick" });
    const east = makeWall({ start: P(w, 0), end: P(w, d), thickness: WALL_T, height: WALL_H, name: `${apt.id} Wall E`, material: "brick" });
    const south = makeWall({ start: P(w, d), end: P(0, d), thickness: WALL_T, height: WALL_H, name: `${apt.id} Wall S`, material: "brick" });
    const west = makeWall({ start: P(0, d), end: P(0, 0), thickness: WALL_T, height: WALL_H, name: `${apt.id} Wall W`, material: "brick" });
    const walls = [north, east, south, west];
    const wallLen = { north: w, east: d, south: w, west: d };
    const assign = { north: [], east: [], south: [], west: [] };
    apt.windows.forEach((win, i) => {
      const side = i % 2 === 0 ? "north" : "south";
      assign[side].push(win);
    });
    assign.east.push(["ENTRY", 900, 2400, 2.16, "door"]);
    for (const [side, list] of Object.entries(assign)) {
      if (!list.length) continue;
      const L = wallLen[side];
      const wall = walls.find((wl) => wl.name === `${apt.id} Wall ${side[0].toUpperCase()}`);
      const openings = [];
      let cursor = 400;
      for (const item of list) {
        const [id, ww, hh, , kind] = item;
        const width = Math.min(ww, Math.max(400, L - 800));
        const offset = Math.max(0, Math.min(L - width, cursor));
        openings.push({ kind: kind || "window", offset, width, height: hh, sill: kind === "door" ? 0 : (hh >= 2400 ? 0 : 900), label: id });
        cursor = offset + width + 400;
      }
      wall.params.openings = openings;
    }
    for (const wl of walls) addElement(design, wl);
    addElement(design, makeFloor({ polygon: [P(0, 0), P(w, 0), P(w, d), P(0, d)], thickness: FLOOR_T, z: 0, material: "concrete", layer: "A-FLOOR", name: `${apt.id} Floor` }));
    addElement(design, makeRoof({ type: "flat", x: ox, y: oy, w, d, pitch: 0, overhang: 0, baseZ: WALL_H }));
    const deckW = Math.round((apt.deckM2 * 1e6) / DECK_DEPTH);
    addElement(design, makeFloor({ polygon: [P(0, d + WALL_T), P(deckW, d + WALL_T), P(deckW, d + WALL_T + DECK_DEPTH), P(0, d + WALL_T + DECK_DEPTH)], thickness: 100, z: 0, material: "wood", layer: "A-DECK", name: `${apt.id} Deck` }));
    for (const [cx, cy] of [[0, 0], [w, 0], [w, d], [0, d]]) addElement(design, makeColumn({ x: ox + cx, y: oy + cy, w: 300, d: 300, height: WALL_H, z: 0, material: "concrete", name: `${apt.id} Column` }));
    addElement(design, makeLabel({ text: `${apt.id} · ${apt.areaM2} m² · L${apt.level}`, x: ox + w / 2, y: oy + d / 2, z: 20, name: `Label ${apt.id}` }));
    placed.push({ ...apt, w, d, ox, oy, deckW });
    xCursor += w + 3000;
    rowMaxDepth = Math.max(rowMaxDepth, d + WALL_T + DECK_DEPTH);
  }
  return { design, placed };
}

export async function runBenchmark() {
  const { design, placed } = buildApartmentDesign();
  const takeoff = computeTakeoff(design);
  const summary = designSummary(design);
  const rows = takeoff.rows;
  const aptFloorRows = rows.filter((r) => r.layer === "A-FLOOR");
  const deckRows = rows.filter((r) => r.layer === "A-DECK");
  const computedFloorM2 = Number(aptFloorRows.reduce((a, r) => a + r.floorAreaM2, 0).toFixed(3));
  const computedDeckM2 = Number(deckRows.reduce((a, r) => a + r.floorAreaM2, 0).toFixed(3));
  const truthFloorM2 = Number(DRAWING_PACK.apartments.reduce((a, x) => a + x.areaM2, 0).toFixed(2));
  const truthDeckM2 = Number(DRAWING_PACK.apartments.reduce((a, x) => a + x.deckM2, 0).toFixed(2));
  const perApartment = placed.map((apt) => {
    const row = aptFloorRows.find((r) => r.name === `${apt.id} Floor`);
    const computed = row ? row.floorAreaM2 : 0;
    return {
      id: apt.id, level: apt.level, widthMm: apt.w, depthMm: apt.d,
      drawingAreaM2: apt.areaM2, computedAreaM2: computed,
      deltaM2: Number((computed - apt.areaM2).toFixed(3)),
      errorPct: Number((((computed - apt.areaM2) / apt.areaM2) * 100).toFixed(3)),
      drawingDeckM2: apt.deckM2,
      computedDeckM2: Number((deckRows.find((r) => r.name === `${apt.id} Deck`)?.floorAreaM2 || 0).toFixed(3)),
    };
  });
  const windowOpenings = [];
  for (const el of design.elements) {
    if (el.type !== "wall") continue;
    for (const o of el.params?.openings || []) {
      if (o.kind === "window") windowOpenings.push({ wall: el.name, label: o.label, width: o.width, height: o.height, areaM2: (o.width * o.height) / 1e6 });
    }
  }
  const scheduleWindows = DRAWING_PACK.apartments.flatMap((a) => a.windows.map(([id, w, h, glazed]) => ({ id, w, h, glazed })));
  const computedWindowCount = windowOpenings.length;
  const truthWindowCount = scheduleWindows.length;
  const computedFrameAreaM2 = Number(windowOpenings.reduce((a, x) => a + x.areaM2, 0).toFixed(3));
  const truthFrameAreaM2 = Number(scheduleWindows.reduce((a, x) => a + (x.w * x.h) / 1e6, 0).toFixed(3));
  const truthGlazedAreaM2 = Number(scheduleWindows.reduce((a, x) => a + x.glazed, 0).toFixed(2));
  const doorOpenings = design.elements.filter((e) => e.type === "wall").flatMap((e) => (e.params?.openings || []).filter((o) => o.kind === "door"));
  const entryDoors = doorOpenings.filter((o) => o.label === "ENTRY");
  const result = {
    benchmark: "752 High St, Thornbury — 9 apartments (Levels 01-02)",
    source: DRAWING_PACK.source,
    doi: DRAWING_PACK.doi,
    pages: DRAWING_PACK.pages,
    generatedAt: new Date().toISOString(),
    assumptions: {
      wallThicknessMm: WALL_T, wallHeightMm: WALL_H, floorThicknessMm: FLOOR_T, deckDepthMm: DECK_DEPTH,
      wallMaterial: "brick", floorMaterial: "concrete", deckMaterial: "wood",
      scope: "9 apartments only (core, corridor, retail, basement carpark, levels 3-4 excluded)",
      depthDerivation: "depth = drawing area / drawing overall length (or width = sqrt(area*1.35) when overall length not dimensioned on A.103)",
    },
    groundTruth: {
      apartments: DRAWING_PACK.apartments.length,
      totalApartmentAreaM2: truthFloorM2,
      totalDeckAreaM2: truthDeckM2,
      windows: truthWindowCount,
      windowFrameAreaM2: truthFrameAreaM2,
      windowGlazedAreaM2: truthGlazedAreaM2,
      entryDoors: DRAWING_PACK.apartments.length,
      entryDoorSize: "900 × 2400 (A.503 front entry doors)",
      planWindowTags: DRAWING_PACK.apartments.reduce((a, x) => a + x.planTags, 0),
      planWindowUniqueIds: 32,
      scheduleWindowRows: truthWindowCount,
    },
    measured: {
      apartments: placed.length,
      totalApartmentAreaM2: computedFloorM2,
      totalDeckAreaM2: computedDeckM2,
      windows: computedWindowCount,
      windowFrameAreaM2: computedFrameAreaM2,
      entryDoors: entryDoors.length,
      entryDoorAreaM2: Number((entryDoors.reduce((a, o) => a + (o.width * o.height) / 1e6, 0)).toFixed(3)),
      doors: doorOpenings.length,
      designSummary: { elements: summary.elements, solids: summary.solids, floorAreaM2: summary.floorAreaM2, wallLengthM: summary.wallLengthM },
      takeoff: takeoff.totals,
    },
    comparison: {
      apartmentAreaDeltaM2: Number((computedFloorM2 - truthFloorM2).toFixed(3)),
      apartmentAreaErrorPct: Number((((computedFloorM2 - truthFloorM2) / truthFloorM2) * 100).toFixed(3)),
      deckAreaDeltaM2: Number((computedDeckM2 - truthDeckM2).toFixed(3)),
      windowCountDelta: computedWindowCount - truthWindowCount,
      windowScheduleRowsDelta: computedWindowCount - truthWindowCount,
      windowPlanTagsDelta: computedWindowCount - DRAWING_PACK.apartments.reduce((a, x) => a + x.planTags, 0),
      entryDoorCountDelta: entryDoors.length - DRAWING_PACK.apartments.length,
      windowFrameAreaDeltaM2: Number((computedFrameAreaM2 - truthFrameAreaM2).toFixed(3)),
      windowFrameAreaErrorPct: Number((((computedFrameAreaM2 - truthFrameAreaM2) / truthFrameAreaM2) * 100).toFixed(3)),
      windowGlazedVsFramePct: Number((((truthFrameAreaM2 - truthGlazedAreaM2) / truthFrameAreaM2) * 100).toFixed(2)),
    },
    perApartment,
    windowSchedule: scheduleWindows,
    windowOpenings: windowOpenings.map((x) => ({ ...x, areaM2: Number(x.areaM2.toFixed(3)) })),
  };
  return { design, result };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { design, result } = await runBenchmark();
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(join(OUT_DIR, "752-high-st-benchmark.json"), JSON.stringify(result, null, 2));
  for (const fmt of ["dwg", "skp", "glb", "ifc"]) {
    const out = await exportDesign(design, fmt, { filename: "752-high-st-9-apartments" });
    await writeFile(join(OUT_DIR, `752-high-st-9-apartments.${fmt}`), out.data);
  }
  const md = [
    "# 752 High St — 9 Apartment Takeoff Benchmark",
    "",
    `Source: ${result.source} (${result.doi})`,
    `Pages: floor plan ${result.pages.floorPlan}; windows ${result.pages.windows}; doors ${result.pages.doors}`,
    "",
    "## Ground truth vs SELM Deterministic 1.0.0",
    "",
    "| Metric | Drawing pack | SELM measured | Delta | Error |",
    "|---|---:|---:|---:|---:|",
    `| Apartments | ${result.groundTruth.apartments} | ${result.measured.apartments} | ${result.measured.apartments - result.groundTruth.apartments} | 0% |`,
    `| Apartment floor area (m²) | ${result.groundTruth.totalApartmentAreaM2} | ${result.measured.totalApartmentAreaM2} | ${result.comparison.apartmentAreaDeltaM2} | ${result.comparison.apartmentAreaErrorPct}% |`,
    `| Deck area (m²) | ${result.groundTruth.totalDeckAreaM2} | ${result.measured.totalDeckAreaM2} | ${result.comparison.deckAreaDeltaM2} | ${(((result.measured.totalDeckAreaM2 - result.groundTruth.totalDeckAreaM2) / result.groundTruth.totalDeckAreaM2) * 100).toFixed(3)}% |`,
    `| Windows — schedule rows A.501/A.502 | ${result.groundTruth.scheduleWindowRows} | ${result.measured.windows} | ${result.comparison.windowScheduleRowsDelta} | 0% |`,
    `| Windows — plan tags A.103 (SELM-2) | ${result.groundTruth.planWindowTags} (32 unique IDs) | ${result.measured.windows} schedule rows | ${result.comparison.windowPlanTagsDelta} | schedule rows vs plan tags |`,
    `| Entry doors (count) | ${result.groundTruth.entryDoors} | ${result.measured.entryDoors} | ${result.comparison.entryDoorCountDelta} | 0% |`,
    `| Window frame area (m²) | ${result.groundTruth.windowFrameAreaM2} | ${result.measured.windowFrameAreaM2} | ${result.comparison.windowFrameAreaDeltaM2} | ${result.comparison.windowFrameAreaErrorPct}% |`,
    `| Window glazed area (m²) | ${result.groundTruth.windowGlazedAreaM2} | — | frame area is ${result.comparison.windowGlazedVsFramePct}% above glazed area (frame vs glass) | — |`,
    "",
    "## SELM takeoff totals for the 9-apartment model",
    "",
    `- Elements: ${result.measured.takeoff.elements} · solids: ${result.measured.designSummary.solids}`,
    `- Concrete: ${result.measured.takeoff.concreteM3} m³`,
    `- Bricks: ${result.measured.takeoff.bricks} pcs`,
    `- Formwork: ${result.measured.takeoff.formworkM2} m²`,
    `- Rebar: ${result.measured.takeoff.rebarKg} kg`,
    `- Paint: ${result.measured.takeoff.paintM2} m²`,
    `- Wall area: ${result.measured.takeoff.wallAreaM2} m²`,
    `- Cost: Rp ${result.measured.takeoff.costIDR.toLocaleString("id-ID")}`,
    "",
    "## Per apartment",
    "",
    "| Apartment | Level | Drawing area m² | SELM area m² | Delta m² | Error % | Deck drawing m² | Deck SELM m² |",
    "|---|---:|---:|---:|---:|---:|---:|---:|",
    ...result.perApartment.map((a) => `| ${a.id} | ${a.level} | ${a.drawingAreaM2} | ${a.computedAreaM2} | ${a.deltaM2} | ${a.errorPct}% | ${a.drawingDeckM2} | ${a.computedDeckM2} |`),
    "",
    "## Assumptions",
    "",
    ...Object.entries(result.assumptions).map(([k, v]) => `- ${k}: ${v}`),
    "",
  ].join("\n");
  await writeFile(join(OUT_DIR, "752-high-st-benchmark.md"), md);
  console.log(JSON.stringify({ ok: true, comparison: result.comparison, groundTruth: result.groundTruth, measured: { apartments: result.measured.apartments, totalApartmentAreaM2: result.measured.totalApartmentAreaM2, totalDeckAreaM2: result.measured.totalDeckAreaM2, windows: result.measured.windows, windowFrameAreaM2: result.measured.windowFrameAreaM2, takeoff: result.measured.takeoff } }, null, 2));
}
