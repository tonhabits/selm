import * as skp from "openskp";
import { createDesign, addElement, designSummary } from "./design-graph.js";
import { DEFAULT_MATERIALS } from "./materials.js";
import { renderPlanSVG, renderAxonSVG, animationHTML } from "./render.js";
import { walkthroughHTML } from "./walkthrough.js";
import { compileDSL, designToDSL } from "./dsl.js";
import { buildSchedule } from "./schedule.js";
import { computeTakeoff, takeoffCSV } from "./takeoff.js";
import { buildGantt, renderGanttSVG, cashflow, renderCashflowSVG } from "./gantt.js";
import { designToCadDocument, cadDocumentToDesign } from "../recovery/autocad/document.js";
import { writeDwgBuffer, writeDxfBuffer, readDwgBytes, readDxfBytes } from "../recovery/autocad/dwg.js";
import { createModel, Point3d, Color, Transform, Group, Face, mm, toMm } from "../recovery/sketchup/model.js";
import { modelToSkpBytes, skpBytesToModel } from "../recovery/sketchup/skp.js";
import { renderModelToPng, renderModelToSvg, svgToPng } from "../recovery/sketchup/render.js";

export const EXPORT_FORMATS = ["dxf", "dwg", "skp", "glb", "obj", "stl", "ifc", "dae", "json", "dsl", "svg", "png", "csv", "html", "walkthrough.html", "gantt.svg", "cashflow.svg", "schedule.json", "schedule.csv", "takeoff.csv"];

export function mimeFor(format) {
  const f = String(format).toLowerCase();
  if (f === "dwg") return "image/vnd.dwg";
  if (f === "dxf") return "application/dxf";
  if (f === "skp") return "application/vnd.sketchup.skp";
  if (f === "glb" || f === "gltf") return "model/gltf-binary";
  if (f === "obj") return "model/obj";
  if (f === "stl") return "model/stl";
  if (f === "ifc") return "application/x-step";
  if (f === "dae") return "model/vnd.collada+xml";
  if (f === "json") return "application/json";
  if (f === "svg" || f === "gantt.svg" || f === "cashflow.svg") return "image/svg+xml";
  if (f === "png") return "image/png";
  if (f === "csv" || f === "schedule.csv" || f === "takeoff.csv") return "text/csv";
  if (f === "html" || f === "walkthrough.html" || f === "walkthrough") return "text/html";
  return "application/octet-stream";
}

export function designToSkpModel(design, { name = null } = {}) {
  const model = createModel({ name: name || design.name || "SELM Design" });
  for (const [lname, def] of Object.entries(design.layers || {})) {
    const layer = model.layers.add(lname);
    layer.color = new Color(def.color || "#cccccc");
    layer.visible = def.visible !== false;
  }
  const usedMats = new Set((design.elements || []).map((e) => e.material).filter(Boolean));
  for (const mname of new Set([...Object.keys(design.materials || {}), ...usedMats])) {
    const mat = model.materials.add(mname);
    const def = design.materials?.[mname] || DEFAULT_MATERIALS[mname] || {};
    mat.color = new Color(def.color || "#cccccc");
    mat.opacity = def.opacity ?? 1;
  }
  const layerOf = (n) => model.layers.get(n) || model.layers.add(n || "0");
  const matOf = (n) => (n ? model.materials.add(n) : null);
  for (const el of design.elements || []) {
    if (el.type === "sunlight") continue;
    if (el.type === "label") {
      const p = el.params || {};
      const t = model.entities.add_text(p.text || "", new Point3d(mm(p.x || 0), mm(p.y || 0), mm(p.z || 0)));
      t.layer = layerOf(el.layer || "A-ANNO");
      continue;
    }
    if (!el.solids?.length) continue;
    const group = model.entities.add_group();
    group.name = el.name || `${el.type} ${el.id}`;
    group.layer = layerOf(el.layer || "0");
    const mat = matOf(el.material);
    group.material = mat;
    el.solids.forEach((s, si) => {
      for (const f of s.faces || []) {
        if (f.length < 3) continue;
        const pts = f.map((i) => s.vertices[i]).filter(Boolean).map((v) => new Point3d(mm(v[0]), mm(v[1]), mm(v[2])));
        if (pts.length < 3) continue;
        const face = group.entities.add_face(pts);
        if (!face) continue;
        if (mat) { face.material = mat; face.back_material = mat; }
        face.set_attribute("selm", "solid", String(si));
      }
    });
    group.set_attribute("selm", "id", el.id);
    group.set_attribute("selm", "type", el.type);
    try { group.set_attribute("selm", "params", JSON.stringify(el.params || {})); } catch { /* optional */ }
  }
  model.active_view.zoom_extents();
  model.pages.add("Overview");
  return model;
}

export function designToSkpBytes(design, opts = {}) {
  const model = designToSkpModel(design, opts);
  return modelToSkpBytes(model, { format: opts.format || "vff" });
}

function inferType(layerName, name) {
  const l = String(layerName || "").toUpperCase();
  if (l.includes("WALL")) return "wall";
  if (l.includes("FLOOR")) return "floor";
  if (l.includes("ROOF")) return "roof";
  if (l.includes("COLS") || l.includes("COLUMN")) return "column";
  if (l.includes("BEAM")) return "beam";
  if (l.includes("STAIR")) return "stair";
  if (l.includes("ROAD")) return "road";
  if (l.includes("FURN")) return "asset";
  if (l.includes("DOOR")) return "door";
  if (l.includes("WINDOW")) return "window";
  const n = String(name || "").toLowerCase();
  if (n.includes("wall")) return "wall";
  if (n.includes("floor")) return "floor";
  if (n.includes("roof")) return "roof";
  return "mesh";
}

export function skpModelToDesign(model, { name = null } = {}) {
  const design = createDesign({ name: name || model.title || "Imported SKP" });
  design.layers = {};
  for (const l of model.layers.items) design.layers[l.name] = { color: l.color.to_s(), visible: l.visible };
  if (!design.layers["0"]) design.layers["0"] = { color: "#cccccc", visible: true };
  for (const m of model.materials.items) design.materials[m.name] = { color: m.color.to_s(), roughness: 0.8, opacity: m.opacity ?? 1 };
  const collectFaces = (entities, transform, out) => {
    for (const e of entities.items) {
      if (e.typename === "Face") {
        const pts = e.vertices.map((v) => transform.apply(v.position));
        out.push({ pts, material: e.material?.name || null, layer: e.layer?.name || "0", solid: e.attributes?.selm?.solid ?? null });
      } else if (e.typename === "Group") {
        collectFaces(e.entities, transform, out);
      } else if (e.typename === "ComponentInstance") {
        collectFaces(e.definition?.entities || { items: [] }, transform, out);
      }
    }
  };
  const buildSolid = (faceList) => {
    const vmap = new Map();
    const vertices = [];
    const faceIdx = [];
    for (const f of faceList) {
      const idx = [];
      for (const p of f.pts) {
        const key = `${Math.round(p.x * 1e4)},${Math.round(p.y * 1e4)},${Math.round(p.z * 1e4)}`;
        let i = vmap.get(key);
        if (i === undefined) {
          i = vertices.length;
          vmap.set(key, i);
          vertices.push([toMm(p.x), toMm(p.y), toMm(p.z)]);
        }
        idx.push(i);
      }
      if (idx.length >= 3) faceIdx.push(idx);
    }
    return faceIdx.length ? { vertices, faces: faceIdx } : null;
  };
  for (const g of model.entities.grep(Group)) {
    const faces = [];
    collectFaces(g.entities, new Transform(), faces);
    if (!faces.length) continue;
    const groups = new Map();
    for (const f of faces) {
      const key = f.solid === null || f.solid === undefined ? "0" : String(f.solid);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(f);
    }
    const solids = [];
    for (const key of [...groups.keys()].sort((a, b) => Number(a) - Number(b))) {
      const s = buildSolid(groups.get(key));
      if (s) solids.push(s);
    }
    if (!solids.length) continue;
    const allVerts = solids.flatMap((s) => s.vertices);
    const xs = allVerts.map((v) => v[0]), ys = allVerts.map((v) => v[1]), zs = allVerts.map((v) => v[2]);
    const bounds = { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] };
    const type = g.get_attribute("selm", "type") || inferType(g.layer?.name, g.name);
    let params = null;
    try { const raw = g.get_attribute("selm", "params"); if (raw) params = JSON.parse(raw); } catch { /* ignore */ }
    if (!params) params = { source: "skp", bounds, faces: solids.reduce((n, s) => n + s.faces.length, 0) };
    const el = {
      id: g.get_attribute("selm", "id") || undefined,
      type, name: g.name || `${type} ${design.elements.length + 1}`,
      layer: g.layer?.name || "0", material: g.material?.name || faces[0].material || null,
      params,
      solids,
    };
    addElement(design, el);
  }
  for (const t of model.entities.items.filter((e) => e.typename === "Text")) {
    addElement(design, { type: "label", name: `Label ${t.text}`, layer: t.layer?.name || "A-ANNO", material: null, params: { text: t.text, x: toMm(t.point.x), y: toMm(t.point.y), z: toMm(t.point.z) }, solids: [] });
  }
  return design;
}

export function skpBytesToDesign(bytes, opts = {}) {
  const model = skpBytesToModel(bytes, { name: opts.name || "Imported SKP" });
  return skpModelToDesign(model, opts);
}

export function designToDwgBytes(design, opts = {}) {
  const doc = designToCadDocument(design, opts);
  return writeDwgBuffer(doc, opts);
}

export function designToDxfBytes(design, opts = {}) {
  const doc = designToCadDocument(design, opts);
  return writeDxfBuffer(doc, opts);
}

export function dwgBytesToDesign(bytes, opts = {}) {
  const { doc } = readDwgBytes(bytes);
  return cadDocumentToDesign(doc, opts);
}

export function dxfBytesToDesign(bytes, opts = {}) {
  const { doc } = readDxfBytes(bytes);
  return cadDocumentToDesign(doc, opts);
}

function sceneFromDesign(design) {
  const bytes = designToSkpBytes(design);
  return skp.buildScene(bytes);
}

function toU8(out) {
  if (out instanceof Uint8Array) return out;
  if (out instanceof ArrayBuffer) return new Uint8Array(out);
  if (out && out.buffer instanceof ArrayBuffer) return new Uint8Array(out.buffer, out.byteOffset || 0, out.byteLength || out.length);
  if (typeof out === "string") return new TextEncoder().encode(out);
  if (out && out.bytes) return toU8(out.bytes);
  throw new Error("Unsupported binary output");
}

export function designToGlb(design) {
  return toU8(skp.toGLB(sceneFromDesign(design)));
}

export function designToObj(design) {
  return skp.toOBJ(sceneFromDesign(design));
}

export function designToStl(design) {
  return skp.toSTLAscii(sceneFromDesign(design));
}

export function designToIfc(design) {
  return skp.toIFC(sceneFromDesign(design));
}

export function designToDae(design) {
  const dae = skp.toDAE(sceneFromDesign(design));
  return typeof dae === "string" ? dae : dae.xml;
}

export async function designToPng(design, { view = "iso", width = 1600, height = 900 } = {}) {
  if (view === "plan") {
    const svg = renderPlanSVG(design, { width, height });
    return await svgToPng(svg, { width, height });
  }
  const model = designToSkpModel(design);
  const svg = renderModelToSvg(model, { width, height, autoFit: true, title: design.name });
  return await svgToPng(svg, { width, height });
}

export async function exportDesign(design, format, opts = {}) {
  let f = String(format || "json").toLowerCase();
  if (f === "animation.html" || f === "animation") f = "html";
  if (f === "walkthrough.html" || f === "walkthrough") f = "walkthrough";
  const slug = (design.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
  const base = opts.filename ? String(opts.filename).replace(/\.[^.]+$/, "") : slug;
  let data, filename;
  if (f === "dxf") { data = Buffer.from(designToDxfBytes(design, opts)); filename = `${base}.dxf`; }
  else if (f === "dwg") { data = Buffer.from(designToDwgBytes(design, opts)); filename = `${base}.dwg`; }
  else if (f === "skp") { data = Buffer.from(designToSkpBytes(design, opts)); filename = `${base}.skp`; }
  else if (f === "glb" || f === "gltf") { data = Buffer.from(designToGlb(design)); filename = `${base}.glb`; }
  else if (f === "obj") { data = designToObj(design); filename = `${base}.obj`; }
  else if (f === "stl") { data = designToStl(design); filename = `${base}.stl`; }
  else if (f === "ifc") { data = designToIfc(design); filename = `${base}.ifc`; }
  else if (f === "dae") { data = designToDae(design); filename = `${base}.dae`; }
  else if (f === "json") { data = JSON.stringify(design, null, 2); filename = `${base}.json`; }
  else if (f === "dsl") { data = designToDSL(design); filename = `${base}.selm`; }
  else if (f === "svg") {
    const view = opts.view || "plan";
    data = view === "axon" ? renderAxonSVG(design, opts) : renderPlanSVG(design, opts);
    filename = `${base}-${view}.svg`;
  } else if (f === "png") {
    const view = opts.view || "iso";
    data = await designToPng(design, { ...opts, view });
    filename = `${base}-${view}.png`;
  } else if (f === "html") {
    data = animationHTML(design, opts);
    filename = `${base}-animation.html`;
  } else if (f === "walkthrough") {
    data = walkthroughHTML(design, opts);
    filename = `${base}-walkthrough.html`;
  } else if (f === "csv" || f === "takeoff.csv") {
    data = takeoffCSV(design, opts);
    filename = `${base}-takeoff.csv`;
  } else if (f === "schedule.csv") {
    const s = opts.schedule || buildSchedule(design, opts);
    const rows = [["id", "type", "name", "material", "phase", "startDay", "endDay", "volumeM3", "costIDR"]];
    for (const e of s.elements) rows.push([e.id, e.type, e.name, e.material || "", e.phase, e.startDay, e.endDay, e.volumeM3, e.cost]);
    data = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    filename = `${base}-schedule.csv`;
  } else if (f === "schedule.json") {
    data = JSON.stringify(opts.schedule || buildSchedule(design, opts), null, 2);
    filename = `${base}-schedule.json`;
  } else if (f === "gantt.svg") {
    const s = opts.schedule || buildSchedule(design, opts);
    data = renderGanttSVG(s, { day: opts.day ?? null });
    filename = `${base}-gantt.svg`;
  } else if (f === "cashflow.svg") {
    const s = opts.schedule || buildSchedule(design, opts);
    data = renderCashflowSVG(s);
    filename = `${base}-cashflow.svg`;
  } else {
    throw new Error(`Unsupported export format: ${format}`);
  }
  const bytes = typeof data === "string" ? Buffer.byteLength(data) : data.length;
  return { ok: true, format: f, filename, mime: mimeFor(f), data, bytes };
}

export function importDesign(data, format, opts = {}) {
  const f = String(format || "json").toLowerCase();
  const buf = typeof data === "string" ? Buffer.from(data) : Buffer.from(data);
  if (f === "json") {
    const d = JSON.parse(buf.toString("utf8"));
    if (!d || !Array.isArray(d.elements)) throw new Error("Invalid design JSON");
    return d;
  }
  if (f === "dsl" || f === "selm") {
    const comp = compileDSL(buf.toString("utf8"), { name: opts.name || "Imported DSL" });
    if (comp.errors.length) throw new Error(comp.errors.join("; "));
    return comp.design;
  }
  if (f === "dxf") return dxfBytesToDesign(new Uint8Array(buf), opts);
  if (f === "dwg") return dwgBytesToDesign(new Uint8Array(buf), opts);
  if (f === "skp") return skpBytesToDesign(new Uint8Array(buf), opts);
  throw new Error(`Unsupported import format: ${format}`);
}
