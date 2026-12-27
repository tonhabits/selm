import * as acad from "@node-projects/acad-ts";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import {
  newCadDocument, ensureLayer, hexToColor, colorToHex, writeCadFile, writeDwg, writeDxf,
  readCadFile, docInfo, resolveVersion,
} from "./dwg.js";
import { createLispEnv, evalLisp } from "./lisp.js";

const {
  Line, LwPolyline, LwPolylineVertex, Circle, Arc, TextEntity, MText, Face3D,
  Insert, BlockRecord, Hatch, HatchBoundaryPath, HatchBoundaryPathPolyline, HatchPattern,
  DimensionLinear, XYZ, XY, Color, UnitsType,
} = acad;

const deg2rad = (d) => (Number(d) * Math.PI) / 180;
const rad2deg = (r) => (Number(r) * 180) / Math.PI;
const round = (v, p = 4) => Number(Number(v).toFixed(p));

export function tokenizeArgs(str) {
  const out = [];
  const re = /"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|(\S+)/g;
  let m;
  while ((m = re.exec(String(str || "")))) {
    out.push(m[1] !== undefined ? m[1].replace(/\\"/g, '"') : m[2] !== undefined ? m[2] : m[3]);
  }
  return out;
}

export function parsePoint(token, base = [0, 0, 0]) {
  if (Array.isArray(token)) return [Number(token[0]), Number(token[1]), Number(token[2] ?? 0)];
  const s = String(token ?? "").trim();
  const rel = s.startsWith("@");
  const body = rel ? s.slice(1) : s;
  const parts = body.split(",").map((v) => Number(v.trim()));
  if (parts.length < 2 || parts.some((v) => !Number.isFinite(v))) throw new Error(`Invalid point: ${token}`);
  const p = [parts[0], parts[1], parts[2] ?? 0];
  return rel ? [base[0] + p[0], base[1] + p[1], base[2] + p[2]] : p;
}

function isPointToken(tok) {
  try { parsePoint(tok); return true; } catch { return false; }
}

export class AcadSession {
  constructor({ doc, path = null, version = "AC1032" } = {}) {
    this.doc = doc || newCadDocument({ version });
    this.path = path;
    this.currentLayer = "0";
    this.vars = { CLAYER: "0", CMDECHO: 1, OSNAP: 0, ORTHO: 0, GRID: 0, INSUNITS: 4, LTSCALE: 1, DIMSCALE: 1 };
    this.lastEntity = null;
    this.lastPoint = [0, 0, 0];
    this.selection = [];
    this.output = [];
    this.history = [];
    this.errors = [];
    this.blockCapture = null;
    this.lisp = createLispEnv(this);
    this.view = { center: [0, 0], height: 10000 };
  }

  log(msg) {
    const s = String(msg);
    this.output.push(s);
    this.history.push(s);
    return s;
  }

  ensureLayer(name, color = "#cccccc") {
    return ensureLayer(this.doc, name, color);
  }

  layer(name) {
    const key = String(name || this.currentLayer || "0");
    if (!this.doc.layers.contains(key)) return this.ensureLayer(key);
    return this.doc.layers.get(key);
  }

  addEntity(entity, layerName = null) {
    const lname = layerName || this.currentLayer || "0";
    entity.layer = this.layer(lname);
    if (this.blockCapture) {
      this.blockCapture.record.entities.add(entity);
    } else {
      this.doc.modelSpace.entities.add(entity);
    }
    this.lastEntity = entity;
    return entity;
  }

  removeEntity(entity) {
    if (this.blockCapture) {
      this.blockCapture.record.entities.remove(entity);
    } else {
      this.doc.modelSpace.entities.remove(entity);
    }
    if (this.lastEntity === entity) this.lastEntity = null;
  }

  addLine(a, b, layerName = null) {
    return this.addEntity(new Line(new XYZ(a[0], a[1], a[2] ?? 0), new XYZ(b[0], b[1], b[2] ?? 0)), layerName);
  }

  addPolyline(points, closed = false, layerName = null) {
    if (!points || points.length < 2) throw new Error("Polyline needs at least 2 points");
    const pl = new LwPolyline(points.map((p) => new LwPolylineVertex(new XY(p[0], p[1]))));
    pl.isClosed = Boolean(closed);
    return this.addEntity(pl, layerName);
  }

  addCircle(center, radius, layerName = null) {
    return this.addEntity(new Circle(new XYZ(center[0], center[1], center[2] ?? 0), Number(radius)), layerName);
  }

  addArc(center, radius, startDeg, endDeg, layerName = null) {
    return this.addEntity(new Arc(new XYZ(center[0], center[1], center[2] ?? 0), Number(radius), deg2rad(startDeg), deg2rad(endDeg)), layerName);
  }

  addText(point, height, rotationDeg, value, layerName = null) {
    const t = new TextEntity(String(value ?? ""));
    t.insertPoint = new XYZ(point[0], point[1], point[2] ?? 0);
    t.height = Number(height) || 200;
    t.rotation = deg2rad(rotationDeg || 0);
    return this.addEntity(t, layerName);
  }

  addMText(point, height, width, value, layerName = null) {
    const t = new MText(String(value ?? ""));
    t.insertPoint = new XYZ(point[0], point[1], point[2] ?? 0);
    t.height = Number(height) || 200;
    t.horizontalWidth = Number(width) || 0;
    return this.addEntity(t, layerName);
  }

  addHatch(patternName, points, layerName = null) {
    if (!points || points.length < 3) throw new Error("Hatch needs at least 3 boundary points");
    const h = new Hatch();
    h.isSolid = String(patternName || "SOLID").toUpperCase() === "SOLID";
    h.pattern = h.isSolid ? HatchPattern.solid : new HatchPattern(String(patternName || "ANSI31").toUpperCase());
    const bp = new HatchBoundaryPathPolyline();
    bp.vertices = points.map((p) => new XYZ(p[0], p[1], p[2] ?? 0));
    bp.isClosed = true;
    h.paths = [new HatchBoundaryPath([bp])];
    return this.addEntity(h, layerName);
  }

  addDimension(p1, p2, textPoint, layerName = null) {
    const d = new DimensionLinear();
    d.firstPoint = new XYZ(p1[0], p1[1], 0);
    d.secondPoint = new XYZ(p2[0], p2[1], 0);
    d.textMiddlePoint = new XYZ(textPoint[0], textPoint[1], 0);
    this.addEntity(d, layerName || "A-ANNO");
    try { d.updateBlock?.(); } catch { /* optional */ }
    return d;
  }

  addBlock(name, basePoint = [0, 0, 0]) {
    const key = String(name).toUpperCase();
    if (this.doc.blockRecords.contains(key)) return this.doc.blockRecords.get(key);
    const rec = new BlockRecord(key);
    rec.blockEntity.basePoint = new XYZ(basePoint[0], basePoint[1], basePoint[2] ?? 0);
    this.doc.blockRecords.add(rec);
    return rec;
  }

  addInsert(blockName, point, scale = 1, rotationDeg = 0, layerName = null) {
    const key = String(blockName).toUpperCase();
    if (!this.doc.blockRecords.contains(key)) throw new Error(`Block not found: ${blockName}`);
    const rec = this.doc.blockRecords.get(key);
    const ins = new Insert(rec);
    ins.insertPoint = new XYZ(point[0], point[1], point[2] ?? 0);
    ins.xScale = Number(scale) || 1;
    ins.yScale = Number(scale) || 1;
    ins.zScale = Number(scale) || 1;
    ins.rotation = deg2rad(rotationDeg || 0);
    return this.addEntity(ins, layerName);
  }

  allEntities() {
    return [...this.doc.modelSpace.entities];
  }

  resolveSelection(spec, extra = []) {
    const s = String(spec || "ALL").toUpperCase();
    const ents = this.allEntities();
    if (s === "ALL") return { entities: ents, rest: extra };
    if (s === "LAST" || s === "L") return { entities: this.lastEntity ? [this.lastEntity] : [], rest: extra };
    if (s === "P" || s === "PREVIOUS") return { entities: [...this.selection], rest: extra };
    if (s === "LAYER") {
      const layerName = extra[0];
      return { entities: ents.filter((e) => (e.layer?.name || "0") === layerName), rest: extra.slice(1) };
    }
    if (s === "HANDLE" || s === "H") {
      const h = Number(extra[0]);
      return { entities: ents.filter((e) => e.handle === h), rest: extra.slice(1) };
    }
    if (/^\d+$/.test(s)) {
      const h = Number(s);
      return { entities: ents.filter((e) => e.handle === h), rest: extra };
    }
    throw new Error(`Unknown selection: ${spec}`);
  }

  translate(e, dx, dy, dz = 0) {
    e.applyTranslation(new XYZ(dx, dy, dz));
  }

  rotate(e, base, angleDeg) {
    e.applyTranslation(new XYZ(-base[0], -base[1], 0));
    e.applyRotation(new XYZ(0, 0, 1), deg2rad(angleDeg));
    e.applyTranslation(new XYZ(base[0], base[1], 0));
  }

  scale(e, base, factor) {
    e.applyScaling(new XYZ(factor, factor, factor), new XYZ(base[0], base[1], 0));
  }

  entitySummary(e) {
    const n = e.constructor.name;
    const layer = e.layer?.name || "0";
    const base = { type: n, layer, handle: e.handle };
    if (n === "Line") return { ...base, start: [round(e.startPoint.x), round(e.startPoint.y)], end: [round(e.endPoint.x), round(e.endPoint.y)], length: round(Math.hypot(e.endPoint.x - e.startPoint.x, e.endPoint.y - e.startPoint.y)) };
    if (n === "LwPolyline") return { ...base, points: e.getPoints().map((p) => [round(p.x), round(p.y)]), closed: e.isClosed };
    if (n === "Circle") return { ...base, center: [round(e.center.x), round(e.center.y)], radius: round(e.radius) };
    if (n === "Arc") return { ...base, center: [round(e.center.x), round(e.center.y)], radius: round(e.radius), startAngle: round(rad2deg(e.startAngle)), endAngle: round(rad2deg(e.endAngle)) };
    if (n === "TextEntity" || n === "MText") return { ...base, text: e.value, insert: [round(e.insertPoint.x), round(e.insertPoint.y)], height: e.height };
    if (n === "Insert") return { ...base, block: e.block?.name, insert: [round(e.insertPoint.x), round(e.insertPoint.y)], rotation: round(rad2deg(e.rotation)), scale: e.xScale };
    if (n === "Hatch") return { ...base, pattern: e.pattern?.name, solid: e.isSolid, paths: e.paths?.length || 0 };
    if (n === "DimensionLinear" || n === "DimensionAligned") return { ...base, measurement: round(e.measurement), text: e.text || "" };
    if (n === "Face3D") return { ...base, corners: [e.firstCorner, e.secondCorner, e.thirdCorner, e.fourthCorner].map((p) => [round(p.x), round(p.y), round(p.z)]) };
    return base;
  }

  areaOf(e) {
    const n = e.constructor.name;
    if (n === "Circle") return Math.PI * e.radius * e.radius;
    if (n === "LwPolyline") {
      const pts = e.getPoints();
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p.x * q.y - q.x * p.y;
      }
      return Math.abs(a) / 2;
    }
    if (n === "Hatch") {
      const pts = e.paths?.[0]?.getPoints?.() || [];
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p.x * q.y - q.x * p.y;
      }
      return Math.abs(a) / 2;
    }
    return 0;
  }

  purge() {
    const usedLayers = new Set(["0", this.currentLayer]);
    for (const e of this.allEntities()) usedLayers.add(e.layer?.name || "0");
    let layersRemoved = 0;
    for (const l of [...this.doc.layers]) {
      if (!usedLayers.has(l.name)) {
        try { this.doc.layers.remove(l.name); layersRemoved++; } catch { /* ignore */ }
      }
    }
    const usedBlocks = new Set();
    for (const e of this.allEntities()) if (e.constructor.name === "Insert" && e.block) usedBlocks.add(e.block.name);
    let blocksRemoved = 0;
    for (const b of [...this.doc.blockRecords]) {
      if (!b.name.startsWith("*") && !usedBlocks.has(b.name)) {
        try { this.doc.blockRecords.remove(b.name); blocksRemoved++; } catch { /* ignore */ }
      }
    }
    return { layersRemoved, blocksRemoved };
  }

  audit() {
    const issues = [];
    for (const e of this.allEntities()) {
      const n = e.constructor.name;
      if (n === "Line") {
        const d = Math.hypot(e.endPoint.x - e.startPoint.x, e.endPoint.y - e.startPoint.y);
        if (!Number.isFinite(d)) issues.push(`Line ${e.handle}: non-finite coordinates`);
        else if (d < 1e-9) issues.push(`Line ${e.handle}: zero length`);
      } else if (n === "Circle" && !(e.radius > 0)) issues.push(`Circle ${e.handle}: invalid radius`);
      else if (n === "LwPolyline" && e.getPoints().length < 2) issues.push(`LwPolyline ${e.handle}: fewer than 2 vertices`);
    }
    return { ok: issues.length === 0, issues, entities: this.doc.modelSpace.entities.count, layers: this.doc.layers.count };
  }

  async save(path = this.path, opts = {}) {
    const out = path || this.path;
    if (!out) throw new Error("No file path; use SAVEAS <path>");
    const res = await writeCadFile(this.doc, out, opts);
    this.path = out;
    return res;
  }

  async load(path) {
    const { doc, format, warnings } = await readCadFile(path);
    this.doc = doc;
    this.path = path;
    this.lastEntity = null;
    this.selection = [];
    return { ok: true, path, format, warnings: warnings || [], info: docInfo(doc) };
  }

  async runScript(text, { echo = true } = {}) {
    const lines = String(text ?? "").replace(/\r/g, "").split("\n");
    let pending = null;
    let executed = 0;
    for (let idx = 0; idx < lines.length; idx++) {
      const raw = lines[idx];
      const line = raw.trim();
      try {
        if (pending) {
          const done = pending.feed(line);
          if (done || pending.done) { pending = null; executed++; }
          continue;
        }
        if (!line || line.startsWith(";") || line.startsWith("#")) continue;
        if (line.startsWith("(")) {
          let lispText = line;
          while (!isBalancedLisp(lispText) && idx + 1 < lines.length) { idx++; lispText += "\n" + lines[idx]; }
          const res = evalLisp(this.lisp, lispText);
          if (res !== undefined && res !== null) this.log(String(res));
          executed++;
          continue;
        }
        const m = line.match(/^([^\s]+)\s*(.*)$/);
        const name = m[1].toUpperCase().replace(/^[_.-]+/, "");
        const rest = m[2] || "";
        const lispCmd = this.lisp.functions.get(`C:${name}`);
        if (lispCmd) {
          evalLisp(this.lisp, `(c:${name})`);
          executed++;
          continue;
        }
        const p = await this.startCommand(name, rest, line);
        if (p) pending = p; else executed++;
      } catch (e) {
        const msg = `Error: ${e.message || e}`;
        this.errors.push({ line: idx + 1, command: line, error: String(e.message || e) });
        this.log(msg);
        pending = null;
      }
    }
    return { ok: this.errors.length === 0, executed, output: this.output, errors: this.errors, info: docInfo(this.doc) };
  }

  async startCommand(name, rest, rawLine) {
    const sync = this.dispatchSync(name, rest, rawLine);
    if (!sync || !sync.__async) return sync;
    const args = sync.args;
    switch (name) {
      case "SAVEAS":
      case "QSAVE": {
        const path = args[0] || this.path;
        if (!path) throw new Error("Usage: SAVEAS <path>");
        const res = await this.save(path);
        this.log(`Saved ${res.format.toUpperCase()} ${res.path} (${res.bytes} bytes, ${res.entities} entities)`);
        return null;
      }
      case "DXFOUT": {
        const path = args[0] || (this.path ? this.path.replace(/\.[^.]+$/, ".dxf") : null);
        if (!path) throw new Error("Usage: DXFOUT <path>");
        const res = await writeDxf(this.doc, path);
        this.log(`DXF written ${res.path} (${res.bytes} bytes)`);
        return null;
      }
      case "DWGOUT": {
        const path = args[0] || (this.path ? this.path.replace(/\.[^.]+$/, ".dwg") : null);
        if (!path) throw new Error("Usage: DWGOUT <path>");
        const res = await writeDwg(this.doc, path);
        this.log(`DWG written ${res.path} (${res.bytes} bytes)`);
        return null;
      }
      case "DXFIN":
      case "DWGIN": {
        if (!args[0]) throw new Error(`Usage: ${name} <path>`);
        const res = await this.load(args[0]);
        this.log(`Loaded ${res.format.toUpperCase()} ${res.path} (${res.info.entities} entities)`);
        return null;
      }
      case "SCRIPT": {
        if (!args[0]) throw new Error("Usage: SCRIPT <path>");
        const text = await readFile(args[0], "utf8");
        const res = await this.runScript(text);
        this.log(`Script ${args[0]}: ${res.executed} commands, ${res.errors.length} errors`);
        return null;
      }
      case "LOAD":
      case "LISPFILE": {
        if (!args[0]) throw new Error("Usage: LOAD <file.lsp>");
        const text = await readFile(args[0], "utf8");
        const res = evalLisp(this.lisp, `(progn ${text})`);
        this.log(`LISP loaded ${args[0]}${res !== undefined ? " → " + res : ""}`);
        return null;
      }
      default:
        return null;
    }
  }

  dispatchSync(name, rest, rawLine) {
    const args = tokenizeArgs(rest);
    switch (name) {
      case "LINE": return cmdLine(this, args);
      case "PLINE":
      case "POLYLINE": return cmdPline(this, args);
      case "RECTANG":
      case "RECTANGLE": return cmdRectang(this, args);
      case "CIRCLE": return cmdCircle(this, args);
      case "ARC": return cmdArc(this, args);
      case "ELLIPSE": return cmdEllipse(this, args);
      case "TEXT":
      case "DTEXT": return cmdText(this, args);
      case "MTEXT": return cmdMText(this, args);
      case "LAYER":
      case "LAYERSTATE": return cmdLayer(this, args);
      case "BLOCK": return cmdBlock(this, args);
      case "ENDBLK": return cmdEndblk(this, args);
      case "INSERT": return cmdInsert(this, args);
      case "HATCH":
      case "BHATCH": return cmdHatch(this, args);
      case "DIMLINEAR":
      case "DIM": return cmdDimLinear(this, args);
      case "MOVE": return cmdMove(this, args);
      case "COPY": return cmdCopy(this, args);
      case "ROTATE": return cmdRotate(this, args);
      case "SCALE": return cmdScale(this, args);
      case "ERASE":
      case "DELETE": return cmdErase(this, args);
      case "EXPLODE": return cmdExplode(this, args);
      case "LIST": return cmdList(this, args);
      case "AREA": return cmdArea(this, args);
      case "DIST": return cmdDist(this, args);
      case "ID": return cmdId(this, args);
      case "PURGE": {
        const r = this.purge();
        this.log(`Purged ${r.layersRemoved} layers, ${r.blocksRemoved} blocks`);
        return null;
      }
      case "AUDIT": {
        const r = this.audit();
        this.log(r.ok ? `Audit OK: ${r.entities} entities, ${r.layers} layers` : `Audit found ${r.issues.length} issue(s): ${r.issues.join("; ")}`);
        return null;
      }
      case "ZOOM": {
        const info = docInfo(this.doc);
        if (info.bounds) this.view = { center: [(info.bounds.min[0] + info.bounds.max[0]) / 2, (info.bounds.min[1] + info.bounds.max[1]) / 2], height: Math.max(info.bounds.w, info.bounds.h) * 1.1 };
        this.log(`Zoom extents: ${info.bounds ? `${round(info.bounds.w)} x ${round(info.bounds.h)}` : "empty"}`);
        return null;
      }
      case "REGEN":
      case "REDRAW":
      case "PAN":
      case "CLOSE":
      case "QUIT":
      case "OSNAP":
      case "ORTHO":
      case "GRID":
      case "SNAP":
        this.log(`${name} OK`);
        return null;
      case "UNITS": {
        const u = String(args[0] || "MM").toUpperCase();
        this.doc.header.insUnits = u === "M" ? UnitsType.Meters : u === "CM" ? UnitsType.Centimeters : UnitsType.Millimeters;
        this.vars.INSUNITS = this.doc.header.insUnits;
        this.log(`Units set to ${u}`);
        return null;
      }
      case "SETVAR": {
        if (args.length < 2) throw new Error("Usage: SETVAR name value");
        this.vars[args[0].toUpperCase()] = args[1];
        if (args[0].toUpperCase() === "CLAYER") this.currentLayer = args[1];
        this.log(`${args[0]} = ${args[1]}`);
        return null;
      }
      case "GETVAR": {
        const v = this.vars[String(args[0] || "").toUpperCase()];
        this.log(String(v ?? ""));
        return null;
      }
      case "SAVEAS":
      case "QSAVE":
      case "DXFOUT":
      case "DWGOUT":
      case "DXFIN":
      case "DWGIN":
      case "SCRIPT":
      case "LOAD":
      case "LISPFILE":
        return { __async: true, args };
      case "HELP":
      case "?": {
        this.log("Commands: LINE PLINE RECTANG CIRCLE ARC ELLIPSE TEXT MTEXT LAYER BLOCK ENDBLK INSERT HATCH DIMLINEAR MOVE COPY ROTATE SCALE ERASE EXPLODE LIST AREA DIST ID PURGE AUDIT ZOOM SAVEAS QSAVE DXFOUT DWGOUT DXFIN DWGIN SCRIPT LOAD SETVAR GETVAR UNITS HELP");
        return null;
      }
      default:
        throw new Error(`Unknown command: ${name}`);
    }
  }
}

function isBalancedLisp(text) {
  let depth = 0, inStr = false, esc = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; continue; }
    if (c === ";") { while (i < text.length && text[i] !== "\n") i++; continue; }
    if (c === "(") depth++;
    else if (c === ")") depth--;
  }
  return depth <= 0 && !inStr;
}

function pendingCollector(session, name, initial, onComplete, { stopOnBlank = true } = {}) {
  const items = [...initial];
  const p = {
    name,
    done: false,
    feed(line) {
      if (stopOnBlank && line === "") {
        p.done = true;
        onComplete(items);
        return true;
      }
      if (line !== "") items.push(line);
      return false;
    },
  };
  return p;
}

function finishLine(session, items) {
  let closed = false;
  const pts = [];
  for (const it of items) {
    if (/^(C|CLOSE)$/i.test(it)) { closed = true; continue; }
    pts.push(parsePoint(it, session.lastPoint));
  }
  for (let i = 0; i < pts.length - 1; i++) session.addLine(pts[i], pts[i + 1]);
  if (closed && pts.length >= 3) session.addLine(pts[pts.length - 1], pts[0]);
  if (pts.length) session.lastPoint = pts[pts.length - 1];
  session.log(`LINE: ${Math.max(0, pts.length - 1) + (closed && pts.length >= 3 ? 1 : 0)} segment(s)`);
}

function cmdLine(session, args) {
  if (args.length >= 2) { finishLine(session, args); return null; }
  const initial = args.length === 1 ? [args[0]] : [];
  return pendingCollector(session, "LINE", initial, (items) => finishLine(session, items));
}

function cmdPline(session, args) {
  const finish = (items) => {
    let closed = false;
    const pts = [];
    for (const it of items) {
      if (/^(C|CLOSE)$/i.test(it)) { closed = true; continue; }
      pts.push(parsePoint(it, session.lastPoint));
    }
    if (pts.length >= 2) {
      session.addPolyline(pts, closed);
      session.lastPoint = pts[pts.length - 1];
      session.log(`PLINE: ${pts.length} vertices${closed ? " (closed)" : ""}`);
    }
  };
  if (args.length >= 2) { finish(args); return null; }
  return pendingCollector(session, "PLINE", args, finish);
}

function cmdRectang(session, args) {
  const finish = (items) => {
    if (items.length < 2) throw new Error("RECTANG needs 2 corners");
    const a = parsePoint(items[0], session.lastPoint), b = parsePoint(items[1], session.lastPoint);
    session.addPolyline([[a[0], a[1]], [b[0], a[1]], [b[0], b[1]], [a[0], b[1]]], true);
    session.lastPoint = b;
    session.log(`RECTANG: ${round(Math.abs(b[0] - a[0]))} x ${round(Math.abs(b[1] - a[1]))}`);
  };
  if (args.length >= 2) { finish(args); return null; }
  return pendingCollector(session, "RECTANG", args, finish);
}

function cmdCircle(session, args) {
  const finish = (items) => {
    const c = parsePoint(items[0], session.lastPoint);
    let r;
    if (items[1] && /^D$/i.test(items[1])) r = Number(items[2]) / 2;
    else r = Number(items[1]);
    if (!(r > 0)) throw new Error("CIRCLE needs positive radius");
    session.addCircle(c, r);
    session.lastPoint = c;
    session.log(`CIRCLE: center ${round(c[0])},${round(c[1])} r=${round(r)}`);
  };
  if (args.length >= 2) { finish(args); return null; }
  return pendingCollector(session, "CIRCLE", args, finish);
}

function cmdArc(session, args) {
  const finish = (items) => {
    let i = 0;
    if (/^C$/i.test(items[0])) i = 1;
    const c = parsePoint(items[i], session.lastPoint);
    const r = Number(items[i + 1]);
    const a0 = Number(items[i + 2]), a1 = Number(items[i + 3]);
    if (!(r > 0) || !Number.isFinite(a0) || !Number.isFinite(a1)) throw new Error("ARC needs center, radius, startAngle, endAngle");
    session.addArc(c, r, a0, a1);
    session.lastPoint = c;
    session.log(`ARC: center ${round(c[0])},${round(c[1])} r=${round(r)} ${a0}°→${a1}°`);
  };
  if (args.length >= 4) { finish(args); return null; }
  return pendingCollector(session, "ARC", args, finish);
}

function cmdEllipse(session, args) {
  const finish = (items) => {
    const c = parsePoint(items[0], session.lastPoint);
    let rx, ry;
    if (String(items[1] ?? "").includes(",")) {
      const axis = parsePoint(items[1], c);
      rx = Math.hypot(axis[0] - c[0], axis[1] - c[1]);
      ry = Number(items[2] ?? rx);
    } else {
      rx = Number(items[1]);
      ry = Number(items[2] ?? items[1]);
    }
    if (!(rx > 0) || !(ry > 0)) throw new Error("ELLIPSE needs radii");
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const t = (i / 64) * Math.PI * 2;
      pts.push([c[0] + Math.cos(t) * rx, c[1] + Math.sin(t) * ry]);
    }
    session.addPolyline(pts, true);
    session.log(`ELLIPSE: center ${round(c[0])},${round(c[1])} rx=${round(rx)} ry=${round(ry)}`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "ELLIPSE", args, finish);
}

function cmdText(session, args) {
  const finish = (items) => {
    const p = parsePoint(items[0], session.lastPoint);
    const h = Number(items[1]) || 200;
    const rot = Number(items[2]) || 0;
    const text = items.slice(3).join(" ");
    session.addText(p, h, rot, text);
    session.lastPoint = p;
    session.log(`TEXT: "${text}" at ${round(p[0])},${round(p[1])}`);
  };
  if (args.length >= 4) { finish(args); return null; }
  return pendingCollector(session, "TEXT", args, finish);
}

function cmdMText(session, args) {
  const finish = (items) => {
    const p = parsePoint(items[0], session.lastPoint);
    const h = Number(items[1]) || 200;
    const w = Number(items[2]) || 0;
    const text = items.slice(3).join(" ");
    session.addMText(p, h, w, text);
    session.log(`MTEXT: "${text}"`);
  };
  if (args.length >= 4) { finish(args); return null; }
  return pendingCollector(session, "MTEXT", args, finish);
}

function cmdLayer(session, args) {
  const KEYWORDS = new Set(["N", "NEW", "S", "SET", "C", "COLOR", "ON", "OFF", "M", "RENAME", "D", "DELETE", "?", "LIST"]);
  const isKeyword = (t) => KEYWORDS.has(String(t).toUpperCase());
  const apply = (items) => {
    if (!items.length) return;
    let i = 0;
    while (i < items.length) {
      const sub = String(items[i++]).toUpperCase();
      if (sub === "N" || sub === "NEW") {
        while (i < items.length && !isKeyword(items[i])) {
          const n = items[i++];
          session.ensureLayer(n);
          session.log(`Layer created: ${n}`);
        }
      } else if (sub === "S" || sub === "SET") {
        const n = items[i++];
        if (!n) throw new Error("LAYER S needs a name");
        session.ensureLayer(n);
        session.currentLayer = n;
        session.vars.CLAYER = n;
        session.log(`Current layer: ${n}`);
      } else if (sub === "C" || sub === "COLOR") {
        const col = items[i++];
        while (i < items.length && !isKeyword(items[i])) {
          const n = items[i++];
          const l = session.ensureLayer(n);
          l.color = /^#?[0-9a-f]{6}$/i.test(col) ? hexToColor(col.startsWith("#") ? col : "#" + col) : new Color(Number(col) || 7);
          session.log(`Layer ${n} color = ${col}`);
        }
      } else if (sub === "ON" || sub === "OFF") {
        while (i < items.length && !isKeyword(items[i])) {
          const n = items[i++];
          const l = session.ensureLayer(n);
          l.isOn = sub === "ON";
          session.log(`Layer ${n} ${sub}`);
        }
      } else if (sub === "M" || sub === "RENAME") {
        const oldName = items[i++], newName = items[i++];
        if (!session.doc.layers.contains(oldName)) throw new Error(`Layer not found: ${oldName}`);
        const l = session.doc.layers.get(oldName);
        l.name = newName;
        session.log(`Layer renamed: ${oldName} → ${newName}`);
      } else if (sub === "D" || sub === "DELETE") {
        while (i < items.length && !isKeyword(items[i])) {
          const n = items[i++];
          if (n === "0") continue;
          try { session.doc.layers.remove(n); session.log(`Layer deleted: ${n}`); } catch { /* ignore */ }
        }
      } else if (sub === "?" || sub === "LIST") {
        session.log([...session.doc.layers].map((l) => `${l.name} ${colorToHex(l.color)} ${l.isOn ? "ON" : "OFF"}`).join(" | "));
      } else {
        throw new Error(`Unknown LAYER subcommand: ${sub}`);
      }
    }
  };
  if (args.length) { apply(args); return null; }
  return pendingCollector(session, "LAYER", [], apply);
}

function cmdBlock(session, args) {
  if (args.length < 2) throw new Error("Usage: BLOCK <name> <basepoint>");
  const name = args[0];
  const base = parsePoint(args[1], session.lastPoint);
  const rec = session.addBlock(name, base);
  session.blockCapture = { name, record: rec, basePoint: base };
  session.log(`BLOCK ${name} started (base ${round(base[0])},${round(base[1])}); add entities then ENDBLK`);
  return null;
}

function cmdEndblk(session) {
  if (!session.blockCapture) throw new Error("No active BLOCK");
  const name = session.blockCapture.name;
  session.blockCapture = null;
  session.log(`ENDBLK ${name}`);
  return null;
}

function cmdInsert(session, args) {
  const finish = (items) => {
    if (items.length < 2) throw new Error("Usage: INSERT <block> <point> [scale] [rotation]");
    const name = items[0];
    const p = parsePoint(items[1], session.lastPoint);
    const scale = Number(items[2] ?? 1) || 1;
    const rot = Number(items[3] ?? 0) || 0;
    session.addInsert(name, p, scale, rot);
    session.lastPoint = p;
    session.log(`INSERT ${name} at ${round(p[0])},${round(p[1])} scale=${scale} rot=${rot}°`);
  };
  if (args.length >= 2) { finish(args); return null; }
  return pendingCollector(session, "INSERT", args, finish);
}

function cmdHatch(session, args) {
  const finish = (items) => {
    if (items.length < 4) throw new Error("Usage: HATCH <pattern> <p1> <p2> <p3> [...]");
    const pattern = items[0];
    const pts = items.slice(1).map((a) => parsePoint(a, session.lastPoint));
    session.addHatch(pattern, pts);
    session.log(`HATCH ${pattern}: ${pts.length} boundary points`);
  };
  if (args.length >= 4) { finish(args); return null; }
  return pendingCollector(session, "HATCH", args, finish);
}

function cmdDimLinear(session, args) {
  const finish = (items) => {
    if (items.length < 3) throw new Error("Usage: DIMLINEAR <p1> <p2> <textPoint>");
    const p1 = parsePoint(items[0], session.lastPoint), p2 = parsePoint(items[1], session.lastPoint), tp = parsePoint(items[2], session.lastPoint);
    const d = session.addDimension(p1, p2, tp);
    session.log(`DIMLINEAR: ${round(d.measurement)}`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "DIMLINEAR", args, finish);
}

function parseSelectionAndRest(session, args) {
  const spec = args[0];
  const extra = args.slice(1);
  return session.resolveSelection(spec, extra);
}

function cmdMove(session, args) {
  const finish = (items) => {
    const { entities, rest } = parseSelectionAndRest(session, items);
    if (rest.length < 2) throw new Error("Usage: MOVE <selection> <base> <dest>");
    const a = parsePoint(rest[0], session.lastPoint), b = parsePoint(rest[1], session.lastPoint);
    for (const e of entities) session.translate(e, b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
    session.selection = entities;
    session.lastPoint = b;
    session.log(`MOVE: ${entities.length} entity(ies) by ${round(b[0] - a[0])},${round(b[1] - a[1])}`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "MOVE", args, finish);
}

function cmdCopy(session, args) {
  const finish = (items) => {
    const { entities, rest } = parseSelectionAndRest(session, items);
    if (rest.length < 2) throw new Error("Usage: COPY <selection> <base> <dest>");
    const a = parsePoint(rest[0], session.lastPoint), b = parsePoint(rest[1], session.lastPoint);
    const created = [];
    for (const e of entities) {
      const c = e.clone();
      c.applyTranslation(new XYZ(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)));
      session.addEntity(c, c.layer?.name || session.currentLayer);
      created.push(c);
    }
    session.selection = created;
    session.lastPoint = b;
    session.log(`COPY: ${created.length} entity(ies) created`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "COPY", args, finish);
}

function cmdRotate(session, args) {
  const finish = (items) => {
    const { entities, rest } = parseSelectionAndRest(session, items);
    if (rest.length < 2) throw new Error("Usage: ROTATE <selection> <base> <angle>");
    const base = parsePoint(rest[0], session.lastPoint);
    const angle = Number(rest[1]);
    for (const e of entities) session.rotate(e, base, angle);
    session.selection = entities;
    session.log(`ROTATE: ${entities.length} entity(ies) by ${angle}°`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "ROTATE", args, finish);
}

function cmdScale(session, args) {
  const finish = (items) => {
    const { entities, rest } = parseSelectionAndRest(session, items);
    if (rest.length < 2) throw new Error("Usage: SCALE <selection> <base> <factor>");
    const base = parsePoint(rest[0], session.lastPoint);
    const factor = Number(rest[1]);
    if (!(factor > 0)) throw new Error("SCALE factor must be > 0");
    for (const e of entities) session.scale(e, base, factor);
    session.selection = entities;
    session.log(`SCALE: ${entities.length} entity(ies) by ${factor}`);
  };
  if (args.length >= 3) { finish(args); return null; }
  return pendingCollector(session, "SCALE", args, finish);
}

function cmdErase(session, args) {
  const finish = (items) => {
    const { entities } = parseSelectionAndRest(session, items);
    for (const e of entities) session.removeEntity(e);
    session.selection = [];
    session.log(`ERASE: ${entities.length} entity(ies) removed`);
  };
  if (args.length >= 1) { finish(args); return null; }
  return pendingCollector(session, "ERASE", [], finish);
}

function cmdExplode(session, args) {
  const finish = (items) => {
    const { entities } = parseSelectionAndRest(session, items);
    let created = 0;
    for (const e of entities) {
      const n = e.constructor.name;
      if (n === "Insert") {
        const exploded = [...e.explode()];
        const layerName = e.layer?.name || session.currentLayer;
        session.removeEntity(e);
        for (const child of exploded) { session.addEntity(child, layerName); created++; }
      } else if (n === "LwPolyline") {
        const pts = e.getPoints();
        const closed = e.isClosed;
        const layerName = e.layer?.name || session.currentLayer;
        session.removeEntity(e);
        for (let i = 0; i < pts.length - 1 + (closed ? 1 : 0); i++) {
          const a = pts[i], b = pts[(i + 1) % pts.length];
          session.addLine([a.x, a.y, a.z || 0], [b.x, b.y, b.z || 0], layerName);
          created++;
        }
      }
    }
    session.log(`EXPLODE: ${created} entity(ies) created`);
  };
  if (args.length >= 1) { finish(args); return null; }
  return pendingCollector(session, "EXPLODE", [], finish);
}

function cmdList(session, args) {
  const finish = (items) => {
    const { entities } = parseSelectionAndRest(session, items.length ? items : ["ALL"]);
    for (const e of entities) session.log(JSON.stringify(session.entitySummary(e)));
    session.log(`LIST: ${entities.length} entity(ies)`);
  };
  if (args.length >= 1) { finish(args); return null; }
  return pendingCollector(session, "LIST", [], finish);
}

function cmdArea(session, args) {
  const finish = (items) => {
    if (items.length >= 3 && items.every(isPointToken)) {
      const pts = items.map((a) => parsePoint(a, session.lastPoint));
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i], q = pts[(i + 1) % pts.length];
        a += p[0] * q[1] - q[0] * p[1];
      }
      session.log(`AREA: ${round(Math.abs(a) / 2)} mm²`);
      return;
    }
    const { entities } = parseSelectionAndRest(session, items.length ? items : ["ALL"]);
    let total = 0;
    for (const e of entities) total += session.areaOf(e);
    session.log(`AREA: ${round(total)} mm² (${round(total / 1e6, 3)} m²)`);
  };
  if (args.length >= 1) { finish(args); return null; }
  return pendingCollector(session, "AREA", [], finish);
}

function cmdDist(session, args) {
  const finish = (items) => {
    if (items.length < 2) throw new Error("Usage: DIST <p1> <p2>");
    const a = parsePoint(items[0], session.lastPoint), b = parsePoint(items[1], session.lastPoint);
    const d = Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0));
    session.log(`DIST: ${round(d)} mm (dx=${round(b[0] - a[0])}, dy=${round(b[1] - a[1])})`);
  };
  if (args.length >= 2) { finish(args); return null; }
  return pendingCollector(session, "DIST", args, finish);
}

function cmdId(session, args) {
  const finish = (items) => {
    const p = parsePoint(items[0], session.lastPoint);
    session.lastPoint = p;
    session.log(`ID: ${round(p[0])}, ${round(p[1])}, ${round(p[2] || 0)}`);
  };
  if (args.length >= 1) { finish(args); return null; }
  return pendingCollector(session, "ID", [], finish);
}

export function createSession(opts = {}) {
  return new AcadSession(opts);
}

export async function runScriptText(session, text, opts = {}) {
  return session.runScript(text, opts);
}
