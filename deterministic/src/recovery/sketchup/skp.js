import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import * as skp from "openskp";
import {
  Model, Point3d, Vector3d, Color, Transform, Camera, Page, Bounds,
} from "./model.js";

const { create, createVff, parseSkp, checkIntegrity } = skp;

function attrDicts(attributes) {
  const out = [];
  for (const [dict, values] of Object.entries(attributes || {})) {
    const flat = {};
    for (const [k, v] of Object.entries(values || {})) {
      if (v === null || v === undefined) continue;
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") flat[k] = v;
      else flat[k] = JSON.stringify(v);
    }
    if (Object.keys(flat).length) out.push([dict, flat]);
  }
  return out;
}

function composeTransform(a, b) {
  if (!a || !b) return a || b || new Transform();
  const pts = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const o = pts.map((p) => a.apply(new Point3d(p)));
  const q = pts.map((p) => b.apply(new Point3d(p)));
  const origin = a.apply(b.apply(new Point3d(0, 0, 0)));
  const ex = a.apply(b.apply(new Point3d(1, 0, 0)));
  const ey = a.apply(b.apply(new Point3d(0, 1, 0)));
  const ez = a.apply(b.apply(new Point3d(0, 0, 1)));
  const sx = Math.hypot(ex.x - origin.x, ex.y - origin.y, ex.z - origin.z);
  const sy = Math.hypot(ey.x - origin.x, ey.y - origin.y, ey.z - origin.z);
  const sz = Math.hypot(ez.x - origin.x, ez.y - origin.y, ez.z - origin.z);
  return new Transform({ translation: [origin.x, origin.y, origin.z], scale: [sx, sy, sz], rotation: [0, 0, 0] });
}

export function modelToSkpBytes(model, { format = "vff" } = {}) {
  const builder = format === "classic"
    ? create()
    : createVff({
      guidSeed: 1,
      saveTime: 1767225600,
      definitionTime: 1767225600,
      modelGuid: "00000000-0000-4000-8000-000000000001",
    });
  try { builder.setDocumentOptions?.({ lengthUnit: 2, lengthPrecision: 2 }); } catch { /* optional */ }
  const matHandles = new Map();
  for (const m of model.materials.items) {
    try {
      const c = m.color;
      matHandles.set(m.name, builder.addMaterial(m.name, [c.r, c.g, c.b], { opacity: m.opacity ?? 1 }));
    } catch { /* skip invalid material */ }
  }
  const layerHandles = new Map();
  for (const l of model.layers.items) {
    if (l.name === "Layer0" || l.name === "Untagged") continue;
    try {
      layerHandles.set(l.name, builder.addLayer(l.name, { color: [l.color.r, l.color.g, l.color.b], hidden: !l.visible }));
    } catch { /* skip invalid layer */ }
  }
  const matHandle = (m) => (m && matHandles.has(m.name) ? matHandles.get(m.name) : undefined);
  const layerHandle = (l) => (l && layerHandles.has(l.name) ? layerHandles.get(l.name) : undefined);

  const writeEntities = (target, entities, transform, allowGroups) => {
    for (const e of entities.items) {
      if (e.typename === "Face") {
        const pts = e.vertices.map((v) => transform.apply(v.position).to_a());
        if (pts.length < 3) continue;
        const opts = {};
        const mh = matHandle(e.material); if (mh !== undefined) opts.material = mh;
        const bmh = matHandle(e.back_material); if (bmh !== undefined) opts.backMaterial = bmh;
        const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
        if (e.hidden) opts.hidden = true;
        const attrs = attrDicts(e.attributes);
        if (attrs.length) opts.attributeDicts = attrs;
        try { target.addFace(pts, opts); } catch { /* skip degenerate face */ }
      } else if (e.typename === "Edge") {
        if (e.faces && e.faces.length > 0) continue;
        const a = transform.apply(e.start).to_a(), b = transform.apply(e.end).to_a();
        const opts = {};
        const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
        try { target.addPolyline([a, b], opts); } catch { /* skip */ }
      } else if (e.typename === "Group") {
        const nextT = composeTransform(transform, e.transform);
        if (allowGroups && typeof target.addGroup === "function") {
          const opts = { name: e.name || "Group" };
          const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
          const mh = matHandle(e.material); if (mh !== undefined) opts.material = mh;
          if (e.hidden) opts.hidden = true;
          const attrs = attrDicts(e.attributes);
          if (attrs.length) opts.attributeDicts = attrs;
          try {
            target.addGroup((def) => writeEntities(def, e.entities, nextT, false), opts);
          } catch {
            writeEntities(target, e.entities, nextT, false);
          }
        } else {
          writeEntities(target, e.entities, nextT, false);
        }
      } else if (e.typename === "ComponentInstance") {
        const nextT = composeTransform(transform, e.transform);
        const name = e.definition?.name || e.name || "Component";
        if (allowGroups && typeof target.addGroup === "function") {
          const opts = { name };
          const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
          const mh = matHandle(e.material); if (mh !== undefined) opts.material = mh;
          if (e.hidden) opts.hidden = true;
          const attrs = attrDicts(e.attributes);
          if (attrs.length) opts.attributeDicts = attrs;
          try {
            target.addGroup((def) => writeEntities(def, e.definition?.entities || { items: [] }, nextT, false), opts);
          } catch {
            writeEntities(target, e.definition?.entities || { items: [] }, nextT, false);
          }
        } else {
          writeEntities(target, e.definition?.entities || { items: [] }, nextT, false);
        }
      } else if (e.typename === "Text") {
        const p = transform.apply(e.point).to_a();
        const opts = {};
        const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
        try { target.addText(e.text, p, undefined, opts); } catch { /* skip */ }
      } else if (e.typename === "DimensionLinear") {
        const a = transform.apply(e.p1).to_a(), b = transform.apply(e.p2).to_a();
        const opts = {};
        const lh = layerHandle(e.layer); if (lh !== undefined) opts.layer = lh;
        try { target.addDimension(a, b, e.offset.to_a(), opts); } catch { /* skip */ }
      }
    }
  };

  writeEntities(builder, model.entities, new Transform(), true);

  const cam = model.active_view.camera;
  if (typeof builder.setCamera === "function") {
    try {
      builder.setCamera(cam.eye.to_a(), cam.target.to_a(), {
        up: cam.up.to_a(), perspective: cam.perspective, fov: cam.fov,
        orthoHeight: cam.height || undefined,
      });
    } catch { /* optional */ }
  }
  for (const page of model.pages.items) {
    if (!page.camera) continue;
    try {
      const hiddenLayers = (page.hiddenLayers || []).map((n) => layerHandles.get(n)).filter((v) => v !== undefined);
      builder.addScene(page.name, page.camera.eye.to_a(), page.camera.target.to_a(), {
        up: page.camera.up.to_a(), perspective: page.camera.perspective, fov: page.camera.fov,
        orthoHeight: page.camera.height || undefined, hiddenLayers,
      });
    } catch { /* optional */ }
  }
  return builder.toBytes();
}

export async function writeSkpFile(model, path, opts = {}) {
  const bytes = modelToSkpBytes(model, opts);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(bytes));
  return { ok: true, format: opts.format || "vff", path, bytes: bytes.length, integrity: checkIntegrity(bytes) };
}

function matrixApply(m, p) {
  if (!m || m.length < 12) return new Point3d(p);
  const x = Number(p.x ?? p[0]), y = Number(p.y ?? p[1]), z = Number(p.z ?? p[2]);
  return new Point3d(
    m[0] * x + m[1] * y + m[2] * z + m[9],
    m[3] * x + m[4] * y + m[5] * z + m[10],
    m[6] * x + m[7] * y + m[8] * z + m[11],
  );
}

export function skpBytesToModel(bytes, { name = "Imported SKP", path = null } = {}) {
  const parsed = parseSkp(bytes);
  const model = new Model({ name, path });
  for (const l of parsed.layers || []) {
    const layer = model.layers.add(l.name);
    layer.color = new Color(l.color?.r ?? 120, l.color?.g ?? 120, l.color?.b ?? 120);
    layer.visible = !l.hidden;
  }
  const matById = new Map();
  for (const m of parsed.materials || []) {
    const mat = model.materials.add(m.name);
    mat.color = new Color(m.color?.r ?? 200, m.color?.g ?? 200, m.color?.b ?? 200, m.color?.a ?? 255);
    mat.opacity = m.transparency ?? 1;
    if (m.id !== undefined) matById.set(m.id, mat);
  }
  if (parsed.materialsById instanceof Map) {
    for (const [id, m] of parsed.materialsById) {
      if (!matById.has(id)) {
        const mat = model.materials.add(m.name);
        mat.color = new Color(m.color?.r ?? 200, m.color?.g ?? 200, m.color?.b ?? 200, m.color?.a ?? 255);
        matById.set(id, mat);
      }
    }
  }
  const defs = parsed.definitions instanceof Map ? parsed.definitions : new Map(Object.entries(parsed.definitions || {}));
  const layerOf = (n) => model.layers.get(n) || model.layers.add(n || "Layer0");
  const matOf = (id) => (id === null || id === undefined ? null : matById.get(id) || null);

  const buildEntities = (target, raw, pointTransform = null) => {
    if (!raw) return;
    const vmap = new Map();
    for (const v of raw.vertices || []) {
      const p = pointTransform ? pointTransform(new Point3d(v.x, v.y, v.z)) : new Point3d(v.x, v.y, v.z);
      vmap.set(v.id, p);
    }
    const emap = new Map();
    for (const e of raw.edges || []) {
      const a = vmap.get(e.v1Id), b = vmap.get(e.v2Id);
      if (!a || !b) continue;
      const edge = target.add_line(a, b);
      edge.layer = layerOf(e.layer);
      if (e.soft) edge.soft = true;
      if (e.smooth) edge.smooth = true;
      if (e.hidden) edge.hidden = true;
      emap.set(e.id, edge);
    }
    for (const f of raw.faces || []) {
      const pts = [];
      for (const loop of f.loops || []) {
        for (const item of loop) {
          const edge = (raw.edges || []).find((e) => e.id === item.edgeId);
          if (!edge) continue;
          const vid = item.orientation >= 0 ? edge.v1Id : edge.v2Id;
          const p = vmap.get(vid);
          if (p) pts.push(p);
        }
      }
      if (pts.length < 3) continue;
      const face = target.add_face(pts);
      if (!face) continue;
      face.layer = layerOf(f.layer);
      face.material = matOf(f.materialId);
      face.back_material = matOf(f.backMaterialId);
      face.hidden = Boolean(f.hidden);
      if (f.attributeDictionaries) face.attributes = JSON.parse(JSON.stringify(f.attributeDictionaries));
    }
    for (const inst of raw.instances || []) {
      const def = defs.get(inst.refIdx) || defs.get(inst.id);
      const g = target.add_group();
      g.name = inst.name || def?.name || "Group";
      g.layer = layerOf(inst.layer);
      g.material = matOf(inst.materialId);
      g.hidden = Boolean(inst.hidden);
      if (inst.attributeDictionaries) g.attributes = JSON.parse(JSON.stringify(inst.attributeDictionaries));
      const m = inst.matrix;
      const tf = (p) => (m ? matrixApply(m, p) : p);
      if (def) buildEntities(g.entities, def, tf);
    }
    for (const t of raw.texts || []) {
      const p = pointTransform ? pointTransform(new Point3d(t.point)) : new Point3d(t.point);
      const te = target.add_text(t.text, p);
      te.layer = layerOf(t.layer);
    }
    for (const d of raw.dimensions || []) {
      const a = pointTransform ? pointTransform(new Point3d(d.a)) : new Point3d(d.a);
      const b = pointTransform ? pointTransform(new Point3d(d.b)) : new Point3d(d.b);
      const dim = target.add_dimension_linear(a, b, d.offsetVector || [0, 0, 0]);
      dim.layer = layerOf(d.layer);
    }
  };

  buildEntities(model.entities, parsed.root);
  if (parsed.camera) {
    const c = parsed.camera;
    const cam = new Camera(c.eye, c.target, c.up, !c.parallel);
    cam.fov = c.fov ?? 35;
    cam.height = c.orthoHeight ?? 0;
    model.active_view.camera = cam;
  }
  for (const p of parsed.pages || []) {
    const cam = new Camera(p.eye, p.target, p.up, !p.parallel);
    cam.fov = p.fov ?? 35;
    cam.height = p.orthoHeight ?? 0;
    const hidden = (p.hiddenLayers || []).map((n) => (typeof n === "string" ? n : null)).filter(Boolean);
    model.pages.items.push(new Page(p.name, cam, hidden));
  }
  model.units = "mm";
  return model;
}

export async function readSkpFile(path) {
  const buf = await readFile(path);
  const model = skpBytesToModel(new Uint8Array(buf), { name: path.split(/[\\/]/).pop(), path });
  return model;
}

export function skpInfo(bytes) {
  const parsed = parseSkp(bytes);
  const defs = parsed.definitions instanceof Map ? parsed.definitions.size : Object.keys(parsed.definitions || {}).length;
  return {
    valid: true,
    version: parsed.version,
    layers: (parsed.layers || []).map((l) => l.name),
    materials: (parsed.materials || []).map((m) => m.name),
    definitions: defs,
    rootVertices: parsed.root?.vertices?.length || 0,
    rootEdges: parsed.root?.edges?.length || 0,
    rootFaces: parsed.root?.faces?.length || 0,
    rootInstances: parsed.root?.instances?.length || 0,
    pages: (parsed.pages || []).length,
    camera: parsed.camera || null,
  };
}
