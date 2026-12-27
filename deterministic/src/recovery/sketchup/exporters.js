import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname } from "node:path";
import * as skp from "openskp";
import * as acad from "@node-projects/acad-ts";
import { Model, Point3d, Vector3d, Color, Transform, Bounds } from "./model.js";
import { modelToSkpBytes, writeSkpFile, readSkpFile, skpBytesToModel } from "./skp.js";
import { newCadDocument, ensureLayer, writeDxf, writeDwg, readCadFile, hexToColor } from "../autocad/dwg.js";
import { renderModelToPng, renderModelToSvgFile } from "./render.js";

const { Line, LwPolyline, LwPolylineVertex, Circle, Arc, TextEntity, Face3D, DimensionLinear, XYZ, XY } = acad;

function collectFaces(model) {
  const out = [];
  const walk = (entities, transform, inheritedLayer, inheritedMaterial) => {
    for (const e of entities.items) {
      if (e.typename === "Face") {
        const pts = e.vertices.map((v) => transform.apply(v.position));
        out.push({ face: e, points: pts, layer: e.layer || inheritedLayer, material: e.material || inheritedMaterial });
      } else if (e.typename === "Group") {
        walk(e.entities, compose(transform, e.transform), e.layer || inheritedLayer, e.material || inheritedMaterial);
      } else if (e.typename === "ComponentInstance") {
        walk(e.definition?.entities || { items: [] }, compose(transform, e.transform), e.layer || inheritedLayer, e.material || inheritedMaterial);
      }
    }
  };
  walk(model.entities, new Transform(), null, null);
  return out;
}

function compose(a, b) {
  const origin = a.apply(b.apply(new Point3d(0, 0, 0)));
  const ex = a.apply(b.apply(new Point3d(1, 0, 0)));
  const ey = a.apply(b.apply(new Point3d(0, 1, 0)));
  const ez = a.apply(b.apply(new Point3d(0, 0, 1)));
  return new Transform({
    translation: [origin.x, origin.y, origin.z],
    scale: [Math.hypot(ex.x - origin.x, ex.y - origin.y, ex.z - origin.z), Math.hypot(ey.x - origin.x, ey.y - origin.y, ey.z - origin.z), Math.hypot(ez.x - origin.x, ez.y - origin.y, ez.z - origin.z)],
    rotation: [0, 0, 0],
  });
}

export function modelToCadDocument(model) {
  const doc = newCadDocument({ version: "AC1032", units: "mm" });
  const layerMap = new Map();
  for (const l of model.layers.items) {
    layerMap.set(l.name, ensureLayer(doc, l.name, l.color.to_s()));
  }
  const getLayer = (l) => layerMap.get(l?.name || "Layer0") || ensureLayer(doc, l?.name || "Layer0", l?.color?.to_s?.() || "#cccccc");
  const walk = (entities, transform, inheritedLayer) => {
    for (const e of entities.items) {
      if (e.typename === "Face") {
        const pts = e.vertices.map((v) => transform.apply(v.position));
        const layer = getLayer(e.layer || inheritedLayer);
        if (pts.length <= 4) {
          const f = new Face3D();
          const p = pts.length === 3 ? [...pts, pts[2]] : pts;
          f.firstCorner = new XYZ(p[0].x, p[0].y, p[0].z);
          f.secondCorner = new XYZ(p[1].x, p[1].y, p[1].z);
          f.thirdCorner = new XYZ(p[2].x, p[2].y, p[2].z);
          f.fourthCorner = new XYZ(p[3].x, p[3].y, p[3].z);
          f.layer = layer;
          doc.modelSpace.entities.add(f);
        } else {
          for (let i = 1; i < pts.length - 1; i++) {
            const f = new Face3D();
            f.firstCorner = new XYZ(pts[0].x, pts[0].y, pts[0].z);
            f.secondCorner = new XYZ(pts[i].x, pts[i].y, pts[i].z);
            f.thirdCorner = new XYZ(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
            f.fourthCorner = new XYZ(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
            f.layer = layer;
            doc.modelSpace.entities.add(f);
          }
        }
        if (pts.every((p) => Math.abs(p.z) < 1e-6)) {
          const pl = new LwPolyline(pts.map((p) => new LwPolylineVertex(new XY(p.x, p.y))));
          pl.isClosed = true;
          pl.layer = layer;
          doc.modelSpace.entities.add(pl);
        }
      } else if (e.typename === "Edge") {
        if (e.faces && e.faces.length > 0) continue;
        const a = transform.apply(e.start), b = transform.apply(e.end);
        const line = new Line(new XYZ(a.x, a.y, a.z), new XYZ(b.x, b.y, b.z));
        line.layer = getLayer(e.layer || inheritedLayer);
        doc.modelSpace.entities.add(line);
      } else if (e.typename === "Group") {
        walk(e.entities, compose(transform, e.transform), e.layer || inheritedLayer);
      } else if (e.typename === "ComponentInstance") {
        walk(e.definition?.entities || { items: [] }, compose(transform, e.transform), e.layer || inheritedLayer);
      } else if (e.typename === "Text") {
        const p = transform.apply(e.point);
        const t = new TextEntity(e.text);
        t.insertPoint = new XYZ(p.x, p.y, p.z);
        t.height = 200;
        t.layer = getLayer(e.layer || inheritedLayer);
        doc.modelSpace.entities.add(t);
      } else if (e.typename === "DimensionLinear") {
        const a = transform.apply(e.p1), b = transform.apply(e.p2);
        const d = new DimensionLinear();
        d.firstPoint = new XYZ(a.x, a.y, a.z);
        d.secondPoint = new XYZ(b.x, b.y, b.z);
        d.textMiddlePoint = new XYZ((a.x + b.x) / 2 + e.offset.x, (a.y + b.y) / 2 + e.offset.y, 0);
        d.layer = getLayer(e.layer || inheritedLayer);
        doc.modelSpace.entities.add(d);
      }
    }
  };
  walk(model.entities, new Transform(), null);
  return doc;
}

function toU8(out) {
  if (out instanceof Uint8Array) return out;
  if (out instanceof ArrayBuffer) return new Uint8Array(out);
  if (out && out.buffer instanceof ArrayBuffer) return new Uint8Array(out.buffer, out.byteOffset || 0, out.byteLength || out.length);
  if (typeof out === "string") return new TextEncoder().encode(out);
  if (out && out.bytes) return toU8(out.bytes);
  throw new Error("Unsupported binary output from exporter");
}

export async function exportModelFile(model, path, ext = extname(path).slice(1).toLowerCase(), options = {}) {
  const e = String(ext).toLowerCase();
  await mkdir(dirname(path), { recursive: true });
  if (e === "skp") return writeSkpFile(model, path, options);
  if (e === "json") {
    const text = JSON.stringify(model.toJSON(), null, 2);
    await writeFile(path, text, "utf8");
    return { ok: true, format: "json", path, bytes: Buffer.byteLength(text) };
  }
  if (e === "dxf" || e === "dwg") {
    const doc = modelToCadDocument(model);
    const res = e === "dwg" ? await writeDwg(doc, path) : await writeDxf(doc, path);
    return { ok: true, ...res };
  }
  if (e === "svg") return renderModelToSvgFile(model, path, options);
  if (e === "png") return renderModelToPng(model, path, options);
  if (["glb", "gltf", "obj", "stl", "ifc", "dae"].includes(e)) {
    const bytes = modelToSkpBytes(model, { format: "vff" });
    const scene = skp.buildScene(bytes);
    let data;
    if (e === "glb" || e === "gltf") data = toU8(skp.toGLB(scene));
    else if (e === "obj") data = new TextEncoder().encode(skp.toOBJ(scene));
    else if (e === "stl") data = new TextEncoder().encode(skp.toSTLAscii(scene));
    else if (e === "ifc") data = new TextEncoder().encode(skp.toIFC(scene));
    else if (e === "dae") { const dae = skp.toDAE(scene); data = new TextEncoder().encode(typeof dae === "string" ? dae : dae.xml); }
    await writeFile(path, Buffer.from(data));
    return { ok: true, format: e, path, bytes: data.length };
  }
  throw new Error(`Unsupported export format: ${e}`);
}

export function mergeModel(target, source) {
  for (const l of source.layers.items) {
    const layer = target.layers.add(l.name);
    layer.color = l.color.clone();
    layer.visible = l.visible;
  }
  for (const m of source.materials.items) {
    const mat = target.materials.add(m.name);
    mat.color = m.color.clone();
    mat.opacity = m.opacity;
  }
  const copyEntities = (src, dst) => {
    for (const e of src.items) {
      if (e.typename === "Face") {
        const f = dst.add_face(e.vertices.map((v) => v.position));
        if (f) {
          f.layer = target.layers.get(e.layer?.name) || target.layers.add(e.layer?.name || "Layer0");
          f.material = e.material ? target.materials.add(e.material.name) : null;
          f.back_material = e.back_material ? target.materials.add(e.back_material.name) : null;
          f.hidden = e.hidden;
          f.attributes = JSON.parse(JSON.stringify(e.attributes || {}));
        }
      } else if (e.typename === "Edge") {
        if (e.faces && e.faces.length > 0) continue;
        const edge = dst.add_line(e.start, e.end);
        edge.layer = target.layers.get(e.layer?.name) || target.layers.add(e.layer?.name || "Layer0");
      } else if (e.typename === "Group") {
        const g = dst.add_group();
        g.name = e.name;
        g.layer = target.layers.get(e.layer?.name) || target.layers.add(e.layer?.name || "Layer0");
        g.material = e.material ? target.materials.add(e.material.name) : null;
        g.transform = e.transform;
        g.hidden = e.hidden;
        g.attributes = JSON.parse(JSON.stringify(e.attributes || {}));
        copyEntities(e.entities, g.entities);
      } else if (e.typename === "ComponentInstance") {
        const g = dst.add_group();
        g.name = e.definition?.name || e.name;
        g.layer = target.layers.get(e.layer?.name) || target.layers.add(e.layer?.name || "Layer0");
        g.transform = e.transform;
        g.hidden = e.hidden;
        copyEntities(e.definition?.entities || { items: [] }, g.entities);
      } else if (e.typename === "Text") {
        const t = dst.add_text(e.text, e.point);
        t.layer = target.layers.get(e.layer?.name) || target.layers.add(e.layer?.name || "Layer0");
      } else if (e.typename === "DimensionLinear") {
        dst.add_dimension_linear(e.p1, e.p2, e.offset);
      }
    }
  };
  copyEntities(source.entities, target.entities);
  return target;
}

export async function importModelFile(model, path, ext = extname(path).slice(1).toLowerCase(), options = {}) {
  const e = String(ext).toLowerCase();
  if (e === "skp") {
    const imported = await readSkpFile(path);
    mergeModel(model, imported);
    return { ok: true, format: "skp", path, entities: model.entities.length };
  }
  if (e === "json") {
    const data = JSON.parse(await readFile(path, "utf8"));
    mergeModel(model, Model.fromJSON(data));
    return { ok: true, format: "json", path, entities: model.entities.length };
  }
  if (e === "dxf" || e === "dwg") {
    const { doc } = await readCadFile(path);
    for (const l of doc.layers) {
      const layer = model.layers.add(l.name);
      layer.color = new Color(l.color?.r ?? 200, l.color?.g ?? 200, l.color?.b ?? 200);
    }
    const layerOf = (name) => model.layers.get(name) || model.layers.add(name || "Layer0");
    const addEntity = (ent) => {
      const n = ent.constructor.name;
      const layer = layerOf(ent.layer?.name);
      if (n === "Line") {
        const edge = model.entities.add_line([ent.startPoint.x, ent.startPoint.y, ent.startPoint.z], [ent.endPoint.x, ent.endPoint.y, ent.endPoint.z]);
        edge.layer = layer;
      } else if (n === "LwPolyline") {
        const pts = ent.getPoints().map((p) => [p.x, p.y, p.z || 0]);
        const edges = model.entities.add_edges(ent.isClosed ? [...pts, pts[0]] : pts);
        for (const edge of edges) edge.layer = layer;
        if (ent.isClosed && pts.length >= 3) { const f = model.entities.add_face(pts); if (f) f.layer = layer; }
      } else if (n === "Circle") {
        const edges = model.entities.add_circle([ent.center.x, ent.center.y, ent.center.z], [0, 0, 1], ent.radius, 24);
        for (const edge of edges) edge.layer = layer;
      } else if (n === "Arc") {
        const edges = model.entities.add_arc([ent.center.x, ent.center.y, ent.center.z], [0, 0, 1], ent.startAngle, ent.endAngle, ent.radius, 12);
        for (const edge of edges) edge.layer = layer;
      } else if (n === "TextEntity" || n === "MText") {
        const t = model.entities.add_text(ent.value || "", [ent.insertPoint.x, ent.insertPoint.y, ent.insertPoint.z || 0]);
        t.layer = layer;
      } else if (n === "Insert") {
        try { for (const child of ent.explode()) addEntity(child); } catch { /* ignore */ }
      } else if (n === "Hatch") {
        const pts = ent.paths?.[0]?.getPoints?.() || [];
        if (pts.length >= 3) { const f = model.entities.add_face(pts.map((p) => [p.x, p.y, p.z || 0])); if (f) f.layer = layer; }
      } else if (n === "Face3D") {
        const pts = [ent.firstCorner, ent.secondCorner, ent.thirdCorner, ent.fourthCorner].map((p) => [p.x, p.y, p.z]);
        const f = model.entities.add_face(pts);
        if (f) f.layer = layer;
      }
    };
    for (const ent of doc.modelSpace.entities) addEntity(ent);
    return { ok: true, format: e, path, entities: model.entities.length };
  }
  throw new Error(`Unsupported import format: ${e}`);
}
