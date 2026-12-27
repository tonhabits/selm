import { existsSync, statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import {
  Sketchup, Model, Point3d, Vector3d, Color, Camera, Group, Face, Edge, ComponentInstance,
  mm, toMm,
} from "./model.js";
import { exportModelFile, importModelFile } from "./exporters.js";
import { renderModelToPng, renderModelToSvg } from "./render.js";
import { writeSkpFile } from "./skp.js";

export const OPS_VERSION = "1.0.0";

function boundsMm(b) {
  if (!b || !b.valid) return null;
  return {
    min: [toMm(b.min.x), toMm(b.min.y), toMm(b.min.z)],
    max: [toMm(b.max.x), toMm(b.max.y), toMm(b.max.z)],
  };
}

function layerOf(model, name) {
  return model.layers.get(name) || model.layers.add(name || "SELM");
}

function materialOf(model, name, color) {
  const mat = model.materials.add(name || "SELM Material");
  if (color) {
    const c = String(color).replace("#", "");
    if (c.length === 6) mat.color = new Color(parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16));
  }
  return mat;
}

export async function dispatch(model, action, params = {}, meta = {}) {
  const p = params || {};
  const act = String(action || "").toLowerCase();
  try {
    switch (act) {
      case "status":
        return {
          ok: true, service: "selm-sketchup-bridge", version: OPS_VERSION,
          sketchup: Sketchup.version, ruby: null, runtime: "node-headless-recovery",
          model: model.title, path: model.path, entities: model.entities.length,
          selection: model.selection.length, layers: model.layers.length,
          materials: model.materials.length, port: meta.port || null,
        };
      case "inspect": {
        const counts = {};
        for (const e of model.entities.items) counts[e.typename] = (counts[e.typename] || 0) + 1;
        const b = model.bounds;
        return {
          ok: true, title: model.title, path: model.path, counts,
          entities: model.entities.length,
          layers: model.layers.map((l) => ({ name: l.name, visible: l.visible })),
          materials: model.materials.map((m) => ({ name: m.name, color: m.color.to_a().slice(0, 3) })),
          bounds_mm: boundsMm(b),
          groups: model.entities.grep(Group).slice(0, 300).map((g) => ({
            name: g.name, layer: g.layer?.name, entities: g.entities.length,
            selm_id: g.get_attribute("selm", "id"), selm_type: g.get_attribute("selm", "type"),
          })),
        };
      }
      case "create_solids": {
        const solids = p.solids || [];
        const clear = p.clear === true;
        model.start_operation("SELM Create Solids", true);
        if (clear) model.entities.clear();
        let created = 0;
        for (const s of solids) {
          const verts = (s.vertices || []).map((v) => new Point3d(mm(v[0]), mm(v[1]), mm(v[2])));
          if (verts.length < 3) continue;
          const group = model.entities.add_group();
          group.name = s.name || `SELM ${s.type || "element"}`;
          group.layer = layerOf(model, s.layer || "SELM");
          let mat = null;
          if (s.material) mat = materialOf(model, s.material, s.color);
          for (const f of s.faces || []) {
            const pts = f.map((i) => verts[i]).filter(Boolean);
            if (pts.length < 3) continue;
            const face = group.entities.add_face(pts);
            if (!face) continue;
            if (mat) { face.material = mat; face.back_material = mat; }
          }
          if (s.id) group.set_attribute("selm", "id", s.id);
          if (s.type) group.set_attribute("selm", "type", s.type);
          created++;
        }
        model.commit_operation();
        model.active_view.invalidate();
        return { ok: true, created, cleared: clear, entities: model.entities.length };
      }
      case "load_model": {
        if (!p.model || typeof p.model !== "object") return { ok: false, error: "model JSON required" };
        model._loadJSON(p.model);
        model.active_view.invalidate();
        return { ok: true, entities: model.entities.length, groups: model.entities.grep(Group).length, layers: model.layers.length, materials: model.materials.length };
      }
      case "clear": {
        if (p.confirm !== true) return { ok: false, error: "confirm=true required" };
        model.start_operation("SELM Clear", true);
        model.entities.clear();
        model.commit_operation();
        model.active_view.invalidate();
        return { ok: true, entities: model.entities.length };
      }
      case "make_faces": {
        const scope = p.selection === true ? model.selection : model.entities;
        const edges = scope.grep(Edge);
        const before = model.entities.grep(Face).length;
        model.start_operation("SELM Make Faces", true);
        let created = 0;
        for (const edge of edges) {
          if (edge.faces.length > 0) continue;
          try { created += edge.find_faces(); } catch { /* skip */ }
        }
        model.commit_operation();
        const after = model.entities.grep(Face).length;
        return { ok: true, edges: edges.length, faces_before: before, faces_after: after, created: after - before };
      }
      case "cleanup": {
        model.start_operation("SELM CleanUp", true);
        let removedEdges = 0;
        for (const e of model.entities.grep(Edge)) {
          if (e.length < 0.001) { try { e.erase(); removedEdges++; } catch { /* skip */ } }
        }
        model.definitions.purge_unused();
        model.materials.purge_unused();
        model.layers.purge_unused();
        model.commit_operation();
        return { ok: true, removed_edges: removedEdges, entities: model.entities.length, definitions: model.definitions.length, materials: model.materials.length, layers: model.layers.length };
      }
      case "select": {
        model.selection.clear();
        const type = p.type ? String(p.type).toLowerCase() : null;
        const layer = p.layer || null;
        const material = p.material || null;
        const nameIncludes = p.nameIncludes ? String(p.nameIncludes).toLowerCase() : null;
        let count = 0;
        for (const e of model.entities.items) {
          if (!(e instanceof Group || e instanceof ComponentInstance || e instanceof Face || e instanceof Edge)) continue;
          if (type) {
            const okType = (type === "group" && e instanceof Group) || (type === "component" && e instanceof ComponentInstance) || (type === "face" && e instanceof Face) || (type === "edge" && e instanceof Edge);
            if (!okType) continue;
          }
          if (layer && (e.layer?.name || null) !== layer) continue;
          if (nameIncludes && !(String(e.name || "").toLowerCase().includes(nameIncludes))) continue;
          if (material) {
            if (e instanceof Group) {
              const faces = e.entities.grep(Face);
              if (!faces.some((f) => f.material && f.material.name === material)) continue;
            } else if (!(e.material && e.material.name === material)) continue;
          }
          model.selection.add(e);
          count++;
        }
        return { ok: true, selected: count };
      }
      case "apply_material": {
        const name = p.name || "SELM Material";
        const mat = materialOf(model, name, p.color);
        const target = p.target || "selection";
        let count = 0;
        model.start_operation("SELM Apply Material", true);
        if (target === "selection") {
          for (const e of model.selection.items) {
            if (e instanceof Group) {
              for (const f of e.entities.grep(Face)) { f.material = mat; f.back_material = mat; count++; }
            } else if ("material" in e) { e.material = mat; count++; }
          }
        } else {
          for (const g of model.entities.grep(Group)) {
            if (target === "all" || (target === "layer" && g.layer?.name === p.layer)) {
              for (const f of g.entities.grep(Face)) { f.material = mat; f.back_material = mat; count++; }
            }
          }
        }
        model.commit_operation();
        return { ok: true, material: name, faces: count };
      }
      case "export_dxf": {
        const path = p.path;
        if (!path) return { ok: false, error: "path required" };
        const res = await exportModelFile(model, path, "dxf", p);
        return { ok: true, path, exists: existsSync(path), size: existsSync(path) ? statSync(path).size : 0, ...res };
      }
      case "import_dxf": {
        const path = p.path;
        if (!path) return { ok: false, error: "path required" };
        const res = await importModelFile(model, path, "dxf", p);
        return { ok: true, path, entities: model.entities.length, ...res };
      }
      case "import_dwg": {
        const path = p.path;
        if (!path) return { ok: false, error: "path required" };
        const res = await importModelFile(model, path, "dwg", p);
        return { ok: true, path, entities: model.entities.length, ...res };
      }
      case "save":
      case "export_skp": {
        const path = p.path;
        if (path) {
          const res = await writeSkpFile(model, path, p);
          model.path = path;
          return { ok: true, path, bytes: res.bytes, integrity: res.integrity };
        }
        if (!model.path) return { ok: false, error: "path required" };
        const res = await writeSkpFile(model, model.path, p);
        return { ok: true, path: model.path, bytes: res.bytes, integrity: res.integrity };
      }
      case "import_skp": {
        if (!p.path) return { ok: false, error: "path required" };
        const res = await importModelFile(model, p.path, "skp", p);
        return { ok: true, ...res };
      }
      case "export_dwg":
      case "export_glb":
      case "export_obj":
      case "export_stl":
      case "export_ifc":
      case "export_dae":
      case "export_json":
      case "export_svg":
      case "export_png": {
        const ext = act.replace("export_", "");
        const path = p.path || `selm-export.${ext}`;
        const res = await exportModelFile(model, path, ext, p);
        return { ok: true, ...res };
      }
      case "screenshot": {
        const path = p.path || "selm_screenshot.png";
        const width = Number(p.width || 1600), height = Number(p.height || 900);
        const res = await renderModelToPng(model, path, { width, height, antialias: p.antialias !== false });
        return { ok: true, path, exists: existsSync(path), bytes: res.bytes, width, height };
      }
      case "render_svg": {
        const svg = renderModelToSvg(model, { width: p.width || 1600, height: p.height || 900 });
        return { ok: true, svg };
      }
      case "camera": {
        const view = model.active_view;
        if (p.zoom === true) { view.zoom_extents(); return { ok: true, zoomed: true }; }
        const eye = p.eye || [10000, -10000, 8000];
        const target = p.target || [5000, 4000, 0];
        const up = p.up || [0, 0, 1];
        const cam = new Camera(
          new Point3d(mm(eye[0]), mm(eye[1]), mm(eye[2])),
          new Point3d(mm(target[0]), mm(target[1]), mm(target[2])),
          new Vector3d(up[0], up[1], up[2]),
          p.perspective !== false,
        );
        view.camera = cam;
        return { ok: true };
      }
      case "set_shadow": {
        const si = model.shadow_info;
        si.set("DisplayShadows", true);
        si.set("Latitude", p.lat ?? -6.2);
        si.set("Longitude", p.lon ?? 106.8);
        si.set("TZOffset", p.tz ?? 7.0);
        if (p.date) {
          const hour = Number(p.hour ?? 12);
          si.set("ShadowTime", new Date(`${p.date}T${String(hour).padStart(2, "0")}:00:00Z`));
        }
        return { ok: true, latitude: si.get("Latitude"), longitude: si.get("Longitude"), time: String(si.get("ShadowTime")) };
      }
      case "list_entities": {
        const limit = Number(p.limit || 500);
        const out = [];
        for (const e of model.entities.items) {
          if (out.length >= limit) break;
          if (e instanceof Group) {
            const b = e.bounds;
            out.push({
              kind: "group", name: e.name, layer: e.layer?.name, entities: e.entities.length,
              selm_id: e.get_attribute("selm", "id"), selm_type: e.get_attribute("selm", "type"),
              bounds_mm: boundsMm(b),
            });
          } else if (e instanceof ComponentInstance) {
            out.push({ kind: "component", name: e.definition?.name || e.name, layer: e.layer?.name });
          } else {
            out.push({ kind: e.typename });
          }
        }
        return { ok: true, count: out.length, entities: out };
      }
      case "delete_by_tag": {
        const id = p.id, type = p.type, name = p.name;
        let removed = 0;
        model.start_operation("SELM Delete", true);
        for (const e of [...model.entities.items]) {
          if (!(e instanceof Group)) continue;
          const match = (id && e.get_attribute("selm", "id") === id) || (type && e.get_attribute("selm", "type") === type) || (name && e.name === name);
          if (match) { e.erase(); removed++; }
        }
        model.commit_operation();
        return { ok: true, removed };
      }
      case "zoom_extents":
        model.active_view.zoom_extents();
        return { ok: true };
      case "create_demo_house": {
        model.start_operation("SELM Demo House", true);
        const g = model.entities.add_group();
        g.name = "SELM Demo House";
        const w = 6000, d = 4000, h = 2800;
        const pts = [[0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0], [0, 0, h], [w, 0, h], [w, d, h], [0, d, h]].map((q) => new Point3d(mm(q[0]), mm(q[1]), mm(q[2])));
        for (const f of [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]]) g.entities.add_face(f.map((i) => pts[i]));
        const r1 = new Point3d(mm(0), mm(d / 2), mm(h + 1200));
        const r2 = new Point3d(mm(w), mm(d / 2), mm(h + 1200));
        g.entities.add_face([pts[4], pts[5], r2, r1]);
        g.entities.add_face([pts[6], pts[7], r1, r2]);
        g.entities.add_face([pts[7], pts[4], r1]);
        g.entities.add_face([pts[5], pts[6], r2]);
        model.commit_operation();
        model.active_view.zoom_extents();
        return { ok: true, group: g.name };
      }
      case "add_scene": {
        const page = model.pages.add(p.name || `Scene ${model.pages.length + 1}`);
        return { ok: true, name: page.name, pages: model.pages.length };
      }
      case "set_layer_visibility": {
        const l = layerOf(model, p.name || "Layer0");
        l.visible = p.visible !== false;
        return { ok: true, layer: l.name, visible: l.visible };
      }
      case "get_scene":
        return { ok: true, model: model.toJSON() };
      case "measure": {
        const a = new Point3d(mm(p.p1[0]), mm(p.p1[1]), mm(p.p1[2] ?? 0));
        const b = new Point3d(mm(p.p2[0]), mm(p.p2[1]), mm(p.p2[2] ?? 0));
        return { ok: true, distance_mm: toMm(a.distance(b)) };
      }
      case "stats": {
        const b = model.bounds;
        return {
          ok: true, entities: model.entities.length, groups: model.entities.grep(Group).length,
          faces: model.entities.grep(Face).length, edges: model.entities.grep(Edge).length,
          layers: model.layers.length, materials: model.materials.length, pages: model.pages.length,
          bounds_mm: boundsMm(b),
        };
      }
      case "version":
        return { ok: true, version: OPS_VERSION, sketchup: Sketchup.version, runtime: "node-headless-recovery" };
      default:
        return { ok: false, error: `Unknown action: ${action}` };
    }
  } catch (e) {
    return { ok: false, error: `${e.name || "Error"}: ${e.message || e}`, stack: String(e.stack || "").split("\n").slice(0, 5) };
  }
}
