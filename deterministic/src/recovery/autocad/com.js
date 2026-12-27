import { AcadSession, parsePoint, tokenizeArgs } from "./commands.js";
import { docInfo, writeDwg, writeDxf, readCadFile, docToSvg, ensureLayer, hexToColor, colorToHex } from "./dwg.js";
import { renderDocToPng, renderDocToSvgFile } from "./render.js";
import { evalLisp } from "./lisp.js";
import { readFile } from "node:fs/promises";

export class AcadApplication {
  constructor({ session } = {}) {
    this.Name = "SELM Headless AutoCAD Recovery";
    this.Version = "1.0.0";
    this.Visible = false;
    this.session = session || new AcadSession();
    this.Documents = new AcadDocuments(this);
  }
  get ActiveDocument() { return new AcadDocument(this.session); }
}

export class AcadDocuments {
  constructor(app) { this.app = app; }
  get Count() { return 1; }
  Add() { this.app.session = new AcadSession(); return new AcadDocument(this.app.session); }
  Open(path) { return this.app.session.load(path).then(() => new AcadDocument(this.app.session)); }
  Item() { return new AcadDocument(this.app.session); }
}

export class AcadDocument {
  constructor(session) {
    this.session = session;
    this.ModelSpace = new AcadModelSpace(session);
    this.PaperSpace = this.ModelSpace;
    this.Layers = new AcadLayers(session);
    this.Blocks = new AcadBlocks(session);
    this.Utility = new AcadUtility(session);
  }
  get Name() { return this.session.path ? this.session.path.split(/[\\/]/).pop() : "Drawing1.dwg"; }
  get FullName() { return this.session.path || ""; }
  get Path() { return this.session.path || ""; }
  get Entities() { return this.session.doc.modelSpace.entities.count; }
  Save() { return this.session.save(); }
  SaveAs(path) { return this.session.save(path); }
  Export(path, format) { return exportByFormat(this.session, path, format); }
  Import(path) { return this.session.load(path); }
  ZoomExtents() { return this.session.startCommand("ZOOM", "E", "ZOOM E"); }
  GetVariable(name) { return this.session.vars[String(name).toUpperCase()] ?? null; }
  SetVariable(name, value) { this.session.vars[String(name).toUpperCase()] = value; if (String(name).toUpperCase() === "CLAYER") this.session.currentLayer = String(value); return value; }
  HandleToObject(handle) { return this.session.allEntities().find((e) => e.handle === Number(handle)) || null; }
  Regen() { return null; }
}

export class AcadModelSpace {
  constructor(session) { this.session = session; }
  get Count() { return this.session.doc.modelSpace.entities.count; }
  Item(i) { return this.session.allEntities()[i] || null; }
  AddLine(p1, p2) { return this.session.addLine(pointOf(p1), pointOf(p2)); }
  AddLightWeightPolyline(points, closed = false) { return this.session.addPolyline(points.map(pointOf), closed); }
  AddPolyline(points, closed = false) { return this.session.addPolyline(points.map(pointOf), closed); }
  AddCircle(center, radius) { return this.session.addCircle(pointOf(center), Number(radius)); }
  AddArc(center, radius, startAngle, endAngle) { return this.session.addArc(pointOf(center), Number(radius), Number(startAngle), Number(endAngle)); }
  AddText(text, point, height = 200, rotation = 0) { return this.session.addText(pointOf(point), height, rotation, text); }
  AddMText(point, height, width, text) { return this.session.addMText(pointOf(point), height, width, text); }
  AddInsert(blockName, point, scale = 1, rotation = 0) { return this.session.addInsert(blockName, pointOf(point), scale, rotation); }
  AddHatch(pattern, points) { return this.session.addHatch(pattern, points.map(pointOf)); }
  AddDimension(p1, p2, textPoint) { return this.session.addDimension(pointOf(p1), pointOf(p2), pointOf(textPoint)); }
}

export class AcadLayers {
  constructor(session) { this.session = session; }
  get Count() { return this.session.doc.layers.count; }
  Add(name, color = "#cccccc") { return ensureLayer(this.session.doc, name, color); }
  Item(name) { return this.session.doc.layers.contains(name) ? this.session.doc.layers.get(name) : null; }
  ForEach(fn) { for (const l of this.session.doc.layers) fn(l); }
}

export class AcadBlocks {
  constructor(session) { this.session = session; }
  get Count() { return [...this.session.doc.blockRecords].filter((b) => !b.name.startsWith("*")).length; }
  Add(name, basePoint = [0, 0, 0]) { return this.session.addBlock(name, basePoint); }
  Item(name) { return this.session.doc.blockRecords.contains(String(name).toUpperCase()) ? this.session.doc.blockRecords.get(String(name).toUpperCase()) : null; }
}

export class AcadUtility {
  constructor(session) { this.session = session; }
  GetEntity(handle) { return this.session.allEntities().find((e) => e.handle === Number(handle)) || null; }
  AngleToReal() { return 0; }
  Distance(p1, p2) { const a = pointOf(p1), b = pointOf(p2); return Math.hypot(b[0] - a[0], b[1] - a[1], (b[2] || 0) - (a[2] || 0)); }
}

function pointOf(v) {
  if (Array.isArray(v)) return [Number(v[0]), Number(v[1]), Number(v[2] ?? 0)];
  if (v && typeof v === "object" && "x" in v) return [Number(v.x), Number(v.y), Number(v.z ?? 0)];
  if (typeof v === "string") return parsePoint(v);
  throw new Error("Invalid point: " + JSON.stringify(v));
}

async function exportByFormat(session, path, format) {
  const f = String(format || path.split(".").pop() || "dwg").toLowerCase();
  if (f === "dwg") return writeDwg(session.doc, path);
  if (f === "dxf") return writeDxf(session.doc, path);
  if (f === "svg") return renderDocToSvgFile(session.doc, path);
  if (f === "png") return renderDocToPng(session.doc, path);
  throw new Error("Unsupported export format: " + f);
}

export async function execCom(session, action, params = {}) {
  const p = params || {};
  const act = String(action || "").toLowerCase();
  const doc = new AcadDocument(session);
  switch (act) {
    case "status":
      return {
        ok: true, name: "SELM Headless AutoCAD Recovery", version: "1.0.0",
        document: doc.Name, path: doc.FullName, entities: doc.Entities, layers: doc.Layers.Count,
        mode: "headless-recovery", engine: "acad-ts + libredwg-wasm",
      };
    case "inspect": {
      const info = docInfo(session.doc);
      return { ok: true, document: doc.Name, path: doc.FullName, ...info };
    }
    case "new": {
      session.doc = new AcadSession().doc;
      session.path = null;
      session.lastEntity = null;
      session.selection = [];
      return { ok: true, entities: 0 };
    }
    case "create_layer": {
      const l = ensureLayer(session.doc, p.name || "SELM", p.color || "#cccccc");
      if (p.on === false) l.isOn = false;
      return { ok: true, layer: { name: l.name, color: colorToHex(l.color) } };
    }
    case "create_line": {
      const a = pointOf(p.start || p.p1 || p.from || [0, 0, 0]);
      const b = pointOf(p.end || p.p2 || p.to || [1000, 0, 0]);
      const e = session.addLine(a, b, p.layer || null);
      return { ok: true, handle: e.handle, type: "LINE" };
    }
    case "create_polyline": {
      const pts = (p.points || []).map(pointOf);
      const e = session.addPolyline(pts, p.closed !== false, p.layer || null);
      return { ok: true, handle: e.handle, type: "LWPOLYLINE", vertices: pts.length };
    }
    case "create_circle": {
      const e = session.addCircle(pointOf(p.center || [0, 0, 0]), Number(p.radius || 1000), p.layer || null);
      return { ok: true, handle: e.handle, type: "CIRCLE" };
    }
    case "create_arc": {
      const e = session.addArc(pointOf(p.center || [0, 0, 0]), Number(p.radius || 1000), Number(p.startAngle || 0), Number(p.endAngle || 90), p.layer || null);
      return { ok: true, handle: e.handle, type: "ARC" };
    }
    case "create_text": {
      const e = session.addText(pointOf(p.point || p.insert || [0, 0, 0]), Number(p.height || 200), Number(p.rotation || 0), p.text || p.value || "", p.layer || null);
      return { ok: true, handle: e.handle, type: "TEXT" };
    }
    case "create_mtext": {
      const e = session.addMText(pointOf(p.point || [0, 0, 0]), Number(p.height || 200), Number(p.width || 0), p.text || p.value || "", p.layer || null);
      return { ok: true, handle: e.handle, type: "MTEXT" };
    }
    case "create_block": {
      const rec = session.addBlock(p.name || "BLOCK", pointOf(p.basePoint || [0, 0, 0]));
      for (const ent of p.entities || []) {
        if (ent.type === "line") { const e = new (await import("@node-projects/acad-ts")).Line(new (await import("@node-projects/acad-ts")).XYZ(...pointOf(ent.start)), new (await import("@node-projects/acad-ts")).XYZ(...pointOf(ent.end))); e.layer = session.layer(p.layer || "0"); rec.entities.add(e); }
      }
      return { ok: true, block: rec.name, entities: rec.entities.count };
    }
    case "insert_block": {
      const e = session.addInsert(p.name || p.block, pointOf(p.point || [0, 0, 0]), Number(p.scale || 1), Number(p.rotation || 0), p.layer || null);
      return { ok: true, handle: e.handle, type: "INSERT" };
    }
    case "create_hatch": {
      const e = session.addHatch(p.pattern || "SOLID", (p.points || []).map(pointOf), p.layer || null);
      return { ok: true, handle: e.handle, type: "HATCH" };
    }
    case "create_dimension": {
      const e = session.addDimension(pointOf(p.p1 || p.first || [0, 0, 0]), pointOf(p.p2 || p.second || [1000, 0, 0]), pointOf(p.textPoint || p.text || [500, -200, 0]), p.layer || null);
      return { ok: true, handle: e.handle, type: "DIMENSION", measurement: e.measurement };
    }
    case "export_dxf": {
      const path = p.path || (session.path ? session.path.replace(/\.[^.]+$/, ".dxf") : "selm-export.dxf");
      const res = await writeDxf(session.doc, path, { binary: Boolean(p.binary) });
      return { ok: true, ...res };
    }
    case "export_dwg": {
      const path = p.path || (session.path ? session.path.replace(/\.[^.]+$/, ".dwg") : "selm-export.dwg");
      const res = await writeDwg(session.doc, path, { version: p.version });
      return { ok: true, ...res };
    }
    case "export_svg": {
      const path = p.path || "selm-export.svg";
      const res = await renderDocToSvgFile(session.doc, path, { width: p.width || 1600, height: p.height || 1200 });
      return { ok: true, ...res };
    }
    case "export_png": {
      const path = p.path || "selm-export.png";
      const res = await renderDocToPng(session.doc, path, { width: p.width || 1600, height: p.height || 1200 });
      return { ok: true, ...res };
    }
    case "import_dxf":
    case "import_dwg":
    case "load": {
      if (!p.path) throw new Error("path required");
      const res = await session.load(p.path);
      return { ok: true, ...res };
    }
    case "save": {
      const path = p.path || session.path;
      if (!path) throw new Error("path required");
      const res = await session.save(path, { version: p.version });
      return { ok: true, ...res };
    }
    case "zoom_extents": {
      await session.startCommand("ZOOM", "E", "ZOOM E");
      return { ok: true, view: session.view };
    }
    case "list_entities": {
      const limit = Number(p.limit || 500);
      const entities = session.allEntities().slice(0, limit).map((e) => session.entitySummary(e));
      return { ok: true, count: entities.length, total: session.doc.modelSpace.entities.count, entities };
    }
    case "erase": {
      const ents = p.handle !== undefined ? session.allEntities().filter((e) => e.handle === Number(p.handle)) : session.resolveSelection(p.selection || "ALL").entities;
      for (const e of ents) session.removeEntity(e);
      return { ok: true, removed: ents.length };
    }
    case "move":
    case "copy":
    case "rotate":
    case "scale": {
      const sel = session.resolveSelection(p.selection || "ALL");
      const base = pointOf(p.base || p.p1 || [0, 0, 0]);
      if (act === "move" || act === "copy") {
        const dest = pointOf(p.dest || p.p2 || [0, 0, 0]);
        const dx = dest[0] - base[0], dy = dest[1] - base[1], dz = (dest[2] || 0) - (base[2] || 0);
        if (act === "move") { for (const e of sel.entities) session.translate(e, dx, dy, dz); return { ok: true, moved: sel.entities.length }; }
        const created = [];
        for (const e of sel.entities) { const c = e.clone(); c.applyTranslation(new (await import("@node-projects/acad-ts")).XYZ(dx, dy, dz)); session.addEntity(c, c.layer?.name || session.currentLayer); created.push(c); }
        return { ok: true, copied: created.length };
      }
      if (act === "rotate") { for (const e of sel.entities) session.rotate(e, base, Number(p.angle || 0)); return { ok: true, rotated: sel.entities.length }; }
      for (const e of sel.entities) session.scale(e, base, Number(p.factor || 1));
      return { ok: true, scaled: sel.entities.length };
    }
    case "script": {
      let text = p.text || "";
      if (p.path) text = await readFile(p.path, "utf8");
      const res = await session.runScript(text);
      return { ok: res.ok, executed: res.executed, output: res.output, errors: res.errors, info: res.info };
    }
    case "lisp": {
      let code = p.code || p.text || "";
      if (p.path) code = await readFile(p.path, "utf8");
      const res = evalLisp(session.lisp, `(progn ${code})`);
      return { ok: true, result: res === undefined ? null : res, output: session.output.slice(-50) };
    }
    case "audit": {
      const r = session.audit();
      return { ok: r.ok, ...r };
    }
    case "purge": {
      const r = session.purge();
      return { ok: true, ...r };
    }
    case "set_variable": {
      const k = String(p.name || "").toUpperCase();
      session.vars[k] = p.value;
      if (k === "CLAYER") session.currentLayer = String(p.value);
      return { ok: true, name: k, value: p.value };
    }
    case "get_variable":
      return { ok: true, name: String(p.name || "").toUpperCase(), value: session.vars[String(p.name || "").toUpperCase()] ?? null };
    case "render_svg": {
      const svg = docToSvg(session.doc, { width: p.width || 1600, height: p.height || 1200 });
      return { ok: true, svg };
    }
    default:
      throw new Error(`Unknown AutoCAD action: ${action}`);
  }
}
