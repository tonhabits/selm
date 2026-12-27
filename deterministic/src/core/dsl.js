import {
  createDesign, addElement, addElements, designSummary,
} from "./design-graph.js";
import {
  makeWall, makeFloor, makeColumn, makeBeam, makeStair, makeRoof, makeRoad,
  makeAsset, makeDoorFrame, makeWindowFrame, makeHouseLayout, makePolyline, makeLabel,
} from "./geometry.js";
import { registerMaterial, DEFAULT_MATERIALS } from "./materials.js";
import { analyzeDesignSunlight } from "./sunlight.js";
import { verifyDesign } from "./verify.js";
import { cleanupDesign } from "./cleanup.js";
import { pointOnSegment, dist2, clamp, round } from "./math.js";

export function parseNumber(raw, fallback = undefined) {
  if (raw === undefined || raw === null || raw === "") return fallback;
  if (typeof raw === "number") return raw;
  const s = String(raw).trim();
  const m = s.match(/^(-?\d+(?:\.\d+)?)\s*(mm|cm|m)?$/i);
  if (!m) return fallback;
  const v = parseFloat(m[1]);
  const unit = (m[2] || "").toLowerCase();
  if (unit === "m") return v * 1000;
  if (unit === "cm") return v * 10;
  return v;
}

export function tokenizeLine(line) {
  const tokens = [];
  let i = 0;
  while (i < line.length) {
    while (i < line.length && /\s/.test(line[i])) i++;
    if (i >= line.length) break;
    let start = i;
    while (i < line.length && !/\s/.test(line[i])) {
      if (line[i] === '"') {
        i++;
        while (i < line.length && line[i] !== '"') {
          if (line[i] === "\\") i++;
          i++;
        }
        i++;
      } else i++;
    }
    tokens.push(line.slice(start, i));
  }
  return tokens;
}

export function parseDSL(text) {
  const statements = [];
  const errors = [];
  const lines = String(text ?? "").replace(/\r/g, "").split("\n");
  lines.forEach((rawLine, idx) => {
    let line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith("//")) return;
    const tokens = tokenizeLine(line);
    if (!tokens.length) return;
    const cmd = tokens[0].toUpperCase();
    const args = {};
    for (let i = 1; i < tokens.length; i++) {
      const t = tokens[i];
      const eq = t.indexOf("=");
      if (eq < 0) {
        if (!args._positional) args._positional = [];
        args._positional.push(t.replace(/^"|"$/g, ""));
        continue;
      }
      const key = t.slice(0, eq).toLowerCase();
      let val = t.slice(eq + 1);
      if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1).replace(/\\"/g, '"');
      args[key] = val;
    }
    statements.push({ cmd, args, line: idx + 1, raw: line });
  });
  return { statements, errors };
}

function parsePoints(str) {
  if (!str) return [];
  return String(str).split(";").map((p) => p.split(",").map((v) => parseNumber(v.trim(), 0))).filter((p) => p.length >= 2);
}

function parseOpenings(str) {
  if (!str) return [];
  return String(str).split(";").filter(Boolean).map((part) => {
    const [offset, width, sill, height] = part.split(":").map((v) => parseNumber(v.trim(), 0));
    return { offset: offset || 0, width: width || 900, sill: sill || 0, height: height || 2100 };
  });
}

function rebuildWall(wall) {
  const p = wall.params;
  const fresh = makeWall({
    start: p.start, end: p.end, thickness: p.thickness, height: p.height, base: p.base,
    openings: p.openings, material: wall.material, layer: wall.layer, name: wall.name,
  });
  wall.solids = fresh.solids;
}

export function compileDSL(text, { name = "SELM Project" } = {}) {
  const parsed = parseDSL(text);
  const errors = [...parsed.errors];
  const design = createDesign({ name });
  const rooms = [];
  const pendingOpenings = [];
  const sunlightStatements = [];
  let doCleanup = false;
  let autoWallDone = false;

  const req = (st, keys) => {
    const missing = keys.filter((k) => st.args[k] === undefined || st.args[k] === "");
    if (missing.length) {
      errors.push(`Line ${st.line}: ${st.cmd} missing ${missing.join(", ")}`);
      return false;
    }
    return true;
  };

  for (const st of parsed.statements) {
    const a = st.args;
    try {
      switch (st.cmd) {
        case "PROJECT":
          if (a.name) design.name = a.name;
          break;
        case "UNITS":
          design.units = a.units || a._positional?.[0] || "mm";
          break;
        case "MATERIAL": {
          if (!req(st, ["name"])) break;
          registerMaterial(design, { name: a.name, color: a.color, roughness: parseNumber(a.roughness), opacity: parseNumber(a.opacity) });
          break;
        }
        case "ROOM": {
          if (!req(st, ["name", "x", "y", "w", "h"])) break;
          const r = { name: a.name, x: parseNumber(a.x, 0), y: parseNumber(a.y, 0), w: parseNumber(a.w, 0), h: parseNumber(a.h, 0) };
          if (!(r.w > 0 && r.h > 0)) { errors.push(`Line ${st.line}: ROOM "${r.name}" needs w,h > 0`); break; }
          rooms.push(r);
          const poly = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
          const floor = makeFloor({ polygon: poly, thickness: parseNumber(a.floorThickness, 150), z: 0, material: a.material || "concrete", name: `Floor ${r.name}` });
          floor.params.room = { name: r.name, x: r.x, y: r.y, w: r.w, h: r.h };
          addElement(design, floor);
          addElement(design, makeLabel({ text: r.name, x: r.x + r.w / 2, y: r.y + r.h / 2, z: 20, name: `Label ${r.name}` }));
          break;
        }
        case "WALL": {
          if (!req(st, ["x1", "y1", "x2", "y2"])) break;
          const wall = makeWall({
            start: [parseNumber(a.x1, 0), parseNumber(a.y1, 0)],
            end: [parseNumber(a.x2, 0), parseNumber(a.y2, 0)],
            thickness: parseNumber(a.thickness, 150),
            height: parseNumber(a.height, 2800),
            base: parseNumber(a.base, 0),
            openings: parseOpenings(a.openings),
            material: a.material || "brick",
            layer: a.layer || "A-WALL",
            name: a.name,
          });
          addElement(design, wall);
          break;
        }
        case "DOOR":
          if (!req(st, ["x", "y"])) break;
          pendingOpenings.push({ kind: "door", x: parseNumber(a.x, 0), y: parseNumber(a.y, 0), width: parseNumber(a.width, 900), height: parseNumber(a.height, 2100), angle: parseNumber(a.angle, 0), label: a.label });
          break;
        case "WINDOW":
          if (!req(st, ["x", "y"])) break;
          pendingOpenings.push({ kind: "window", x: parseNumber(a.x, 0), y: parseNumber(a.y, 0), width: parseNumber(a.width, 1200), height: parseNumber(a.height, 1500), sill: parseNumber(a.sill, 900), angle: parseNumber(a.angle, 0), label: a.label });
          break;
        case "AUTOWALL": {
          if (!rooms.length) { errors.push(`Line ${st.line}: AUTOWALL needs ROOM statements first`); break; }
          const layout = makeHouseLayout({
            rooms,
            doors: pendingOpenings.filter((o) => o.kind === "door"),
            windows: pendingOpenings.filter((o) => o.kind === "window"),
            wallThickness: parseNumber(a.thickness, 150),
            wallHeight: parseNumber(a.height, 2800),
            includeFloors: false,
            includeLabels: false,
          });
          addElements(design, layout.elements);
          pendingOpenings.length = 0;
          autoWallDone = true;
          break;
        }
        case "COLUMN":
          if (!req(st, ["x", "y"])) break;
          addElement(design, makeColumn({
            x: parseNumber(a.x, 0), y: parseNumber(a.y, 0),
            w: parseNumber(a.w, 300), d: parseNumber(a.d, 300),
            height: parseNumber(a.height, 2800), z: parseNumber(a.z, 0),
            material: a.material || "concrete", layer: a.layer || "A-COLS", name: a.name,
          }));
          break;
        case "BEAM":
          if (!req(st, ["x1", "y1", "x2", "y2"])) break;
          addElement(design, makeBeam({
            start: [parseNumber(a.x1, 0), parseNumber(a.y1, 0)],
            end: [parseNumber(a.x2, 0), parseNumber(a.y2, 0)],
            width: parseNumber(a.width, 200), depth: parseNumber(a.depth, 300),
            z: parseNumber(a.z, 2500), material: a.material || "concrete", layer: a.layer || "A-BEAM", name: a.name,
          }));
          break;
        case "STAIR":
          if (!req(st, ["x", "y"])) break;
          addElement(design, makeStair({
            x: parseNumber(a.x, 0), y: parseNumber(a.y, 0),
            width: parseNumber(a.width, 1000), run: parseNumber(a.run, 3000),
            rise: parseNumber(a.rise, 2800), steps: parseNumber(a.steps, 15),
            direction: a.direction || "y", material: a.material || "concrete", layer: a.layer || "A-STAIR", name: a.name,
          }));
          break;
        case "ROOF":
          if (!req(st, ["x", "y", "w", "d"])) break;
          addElement(design, makeRoof({
            type: a.type || "gable", x: parseNumber(a.x, 0), y: parseNumber(a.y, 0),
            w: parseNumber(a.w, 0), d: parseNumber(a.d, 0),
            pitch: parseNumber(a.pitch, 30), overhang: parseNumber(a.overhang, 300),
            baseZ: parseNumber(a.basez, 2800), material: a.material || "tile", layer: a.layer || "A-ROOF", name: a.name,
          }));
          break;
        case "ROAD": {
          let centerline;
          if (a.points) centerline = parsePoints(a.points).map((p) => ({ x: p[0], y: p[1], z: p[2] ?? 0 }));
          else if (req(st, ["x1", "y1", "x2", "y2"])) {
            centerline = [
              { x: parseNumber(a.x1, 0), y: parseNumber(a.y1, 0), z: parseNumber(a.z1, 0) },
              { x: parseNumber(a.x2, 0), y: parseNumber(a.y2, 0), z: parseNumber(a.z2, 0) },
            ];
          }
          if (!centerline || centerline.length < 2) { errors.push(`Line ${st.line}: ROAD needs x1,y1,x2,y2 or points`); break; }
          addElement(design, makeRoad({
            centerline, width: parseNumber(a.width, 6000), thickness: parseNumber(a.thickness, 150),
            curb: parseNumber(a.curb, 150), curbHeight: parseNumber(a.curbheight, 150),
            markings: a.markings !== "false", material: a.material || "asphalt", layer: a.layer || "C-ROAD", name: a.name,
          }));
          break;
        }
        case "ASSET":
          if (!req(st, ["type", "x", "y"])) break;
          addElement(design, makeAsset({
            type: a.type, x: parseNumber(a.x, 0), y: parseNumber(a.y, 0), z: parseNumber(a.z, 0),
            rot: parseNumber(a.rot, 0), scale: parseNumber(a.scale, 1), material: a.material, layer: a.layer || "A-FURN", name: a.name,
          }));
          break;
        case "LABEL":
          if (!req(st, ["text", "x", "y"])) break;
          addElement(design, makeLabel({ text: a.text, x: parseNumber(a.x, 0), y: parseNumber(a.y, 0), z: parseNumber(a.z, 0), layer: a.layer || "A-ANNO", name: a.name }));
          break;
        case "POLYLINE":
          if (!req(st, ["points"])) break;
          addElement(design, makePolyline({ points: parsePoints(a.points), closed: a.closed === "true", layer: a.layer || "0", material: a.material, name: a.name }));
          break;
        case "SUNLIGHT":
          sunlightStatements.push(st);
          break;
        case "CLEANUP":
          doCleanup = true;
          break;
        default:
          errors.push(`Line ${st.line}: unknown command "${st.cmd}"`);
      }
    } catch (e) {
      errors.push(`Line ${st.line}: ${e.message}`);
    }
  }

  if (pendingOpenings.length && rooms.length && !autoWallDone && !design.elements.some((e) => e.type === "wall")) {
    const layout = makeHouseLayout({
      rooms,
      doors: pendingOpenings.filter((o) => o.kind === "door"),
      windows: pendingOpenings.filter((o) => o.kind === "window"),
      includeFloors: false,
      includeLabels: false,
    });
    addElements(design, layout.elements);
    pendingOpenings.length = 0;
  }

  for (const o of pendingOpenings) {
    let best = null;
    for (const wall of design.elements.filter((e) => e.type === "wall")) {
      const p = wall.params;
      const hit = pointOnSegment([o.x, o.y], p.start, p.end, 1.5);
      if (hit.on && (!best || hit.dist < best.hit.dist)) best = { wall, hit };
    }
    if (best) {
      const p = best.wall.params;
      const L = p.length || dist2(p.start, p.end);
      const width = Math.min(o.width, L);
      const offset = clamp(best.hit.t * L - width / 2, 0, Math.max(0, L - width));
      p.openings = p.openings || [];
      p.openings.push({
        kind: o.kind, offset, width,
        height: o.height, sill: o.kind === "door" ? 0 : (o.sill ?? 900), label: o.label || o.kind,
      });
      rebuildWall(best.wall);
    } else if (o.kind === "door") {
      addElement(design, makeDoorFrame(o));
    } else {
      addElement(design, makeWindowFrame(o));
    }
  }

  for (const st of sunlightStatements) {
    const a = st.args;
    const result = analyzeDesignSunlight(design, {
      date: a.date || "2026-06-21",
      lat: parseNumber(a.lat, -6.2),
      lon: parseNumber(a.lon, 106.8),
      tz: parseNumber(a.tz, 7),
      step: parseNumber(a.step, 1000),
      startHour: parseNumber(a.start, 6),
      endHour: parseNumber(a.end, 18),
      stepMinutes: parseNumber(a.interval, 30),
    });
    addElement(design, {
      type: "sunlight", name: `Sunlight ${result.date}`, layer: "A-ANALYSIS", material: null,
      params: result, solids: [],
    });
  }

  if (doCleanup) cleanupDesign(design);
  const report = verifyDesign(design);
  if (!report.ok) errors.push(...report.errors);
  return { design, errors, warnings: report.warnings, report, summary: designSummary(design) };
}

function fmt(v) {
  return Number.isFinite(v) ? String(round(v, 2)) : "0";
}

export function designToDSL(design) {
  const lines = [];
  lines.push(`PROJECT name="${(design.name || "SELM").replace(/"/g, "'")}"`);
  lines.push("UNITS mm");
  for (const [name, m] of Object.entries(design.materials || {})) {
    if (!DEFAULT_MATERIALS[name] || DEFAULT_MATERIALS[name].color !== m.color) {
      lines.push(`MATERIAL name=${name} color=${m.color || "#cccccc"}`);
    }
  }
  const roomFloors = new Set();
  for (const el of design.elements) {
    const p = el.params || {};
    if (el.type === "floor" && p.room) {
      roomFloors.add(p.room.name);
      lines.push(`ROOM name=${p.room.name} x=${fmt(p.room.x)} y=${fmt(p.room.y)} w=${fmt(p.room.w)} h=${fmt(p.room.h)}`);
    }
  }
  for (const el of design.elements) {
    const p = el.params || {};
    if (el.type === "wall") {
      lines.push(`WALL x1=${fmt(p.start[0])} y1=${fmt(p.start[1])} x2=${fmt(p.end[0])} y2=${fmt(p.end[1])} thickness=${fmt(p.thickness)} height=${fmt(p.height)} material=${el.material || "brick"}`);
      const [x1, y1] = p.start, [x2, y2] = p.end;
      const L = p.length || dist2(p.start, p.end) || 1;
      const dx = (x2 - x1) / L, dy = (y2 - y1) / L;
      for (const o of p.openings || []) {
        const cx = x1 + dx * (o.offset + o.width / 2);
        const cy = y1 + dy * (o.offset + o.width / 2);
        if (o.kind === "window") lines.push(`WINDOW x=${fmt(cx)} y=${fmt(cy)} width=${fmt(o.width)} height=${fmt(o.height)} sill=${fmt(o.sill ?? 900)}`);
        else lines.push(`DOOR x=${fmt(cx)} y=${fmt(cy)} width=${fmt(o.width)} height=${fmt(o.height)}`);
      }
    } else if (el.type === "column") {
      lines.push(`COLUMN x=${fmt(p.x)} y=${fmt(p.y)} w=${fmt(p.w)} d=${fmt(p.d)} height=${fmt(p.height)}`);
    } else if (el.type === "beam") {
      lines.push(`BEAM x1=${fmt(p.start[0])} y1=${fmt(p.start[1])} x2=${fmt(p.end[0])} y2=${fmt(p.end[1])} width=${fmt(p.width)} depth=${fmt(p.depth)} z=${fmt(p.z)}`);
    } else if (el.type === "stair") {
      lines.push(`STAIR x=${fmt(p.x)} y=${fmt(p.y)} width=${fmt(p.width)} run=${fmt(p.run)} rise=${fmt(p.rise)} steps=${fmt(p.steps)} direction=${p.direction || "y"}`);
    } else if (el.type === "roof") {
      lines.push(`ROOF type=${p.type} x=${fmt(p.x)} y=${fmt(p.y)} w=${fmt(p.w)} d=${fmt(p.d)} pitch=${fmt(p.pitch)} overhang=${fmt(p.overhang)}`);
    } else if (el.type === "road") {
      const pts = p.centerline.map((q) => `${fmt(q.x)},${fmt(q.y)},${fmt(q.z ?? 0)}`).join(";");
      lines.push(`ROAD points="${pts}" width=${fmt(p.width)} thickness=${fmt(p.thickness)} curb=${fmt(p.curb)}`);
    } else if (el.type === "asset") {
      lines.push(`ASSET type=${p.assetType} x=${fmt(p.x)} y=${fmt(p.y)} z=${fmt(p.z)} rot=${fmt(p.rot)} scale=${fmt(p.scale)}`);
    } else if (el.type === "label" && !roomFloors.has(p.room)) {
      lines.push(`LABEL text="${String(p.text).replace(/"/g, "'")}" x=${fmt(p.x)} y=${fmt(p.y)}`);
    } else if (el.type === "polyline") {
      const pts = p.points.map((q) => `${fmt(q[0])},${fmt(q[1])}`).join(";");
      lines.push(`POLYLINE points="${pts}" closed=${p.closed ? "true" : "false"}`);
    } else if (el.type === "sunlight") {
      lines.push(`SUNLIGHT date=${p.date} lat=${fmt(p.lat)} lon=${fmt(p.lon)} tz=${fmt(p.tz)}`);
    }
  }
  return lines.join("\n") + "\n";
}
