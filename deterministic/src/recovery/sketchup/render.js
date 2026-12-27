import { writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { Point3d, Vector3d, Color, Transform, Bounds, Camera } from "./model.js";

let resvgMod = null;
async function loadResvg() {
  if (resvgMod !== null) return resvgMod;
  try { resvgMod = await import("@resvg/resvg-js"); } catch { resvgMod = false; }
  return resvgMod;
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

function collectScene(model) {
  const faces = [], edges = [], texts = [], dims = [];
  const walk = (entities, transform, inheritedLayer, inheritedMaterial) => {
    for (const e of entities.items) {
      if (e.typename === "Face") {
        const layer = e.layer || inheritedLayer;
        if (layer && layer.visible === false) continue;
        if (e.hidden) continue;
        const pts = e.vertices.map((v) => transform.apply(v.position));
        faces.push({ entity: e, points: pts, layer, material: e.material || inheritedMaterial, normal: e.normal, attributes: e.attributes });
      } else if (e.typename === "Edge") {
        const layer = e.layer || inheritedLayer;
        if (layer && layer.visible === false) continue;
        if (e.hidden) continue;
        if (e.faces && e.faces.length > 0) continue;
        edges.push({ entity: e, a: transform.apply(e.start), b: transform.apply(e.end), layer });
      } else if (e.typename === "Group") {
        if (e.hidden) continue;
        walk(e.entities, compose(transform, e.transform), e.layer || inheritedLayer, e.material || inheritedMaterial);
      } else if (e.typename === "ComponentInstance") {
        if (e.hidden) continue;
        walk(e.definition?.entities || { items: [] }, compose(transform, e.transform), e.layer || inheritedLayer, e.material || inheritedMaterial);
      } else if (e.typename === "Text") {
        texts.push({ entity: e, point: transform.apply(e.point), layer: e.layer || inheritedLayer });
      } else if (e.typename === "DimensionLinear") {
        dims.push({ entity: e, a: transform.apply(e.p1), b: transform.apply(e.p2), offset: e.offset });
      }
    }
  };
  walk(model.entities, new Transform(), null, null);
  return { faces, edges, texts, dims };
}

function fitCamera(bounds) {
  if (!bounds.valid) return new Camera(new Point3d(100, -100, 100), new Point3d(0, 0, 0), new Vector3d(0, 0, 1), true);
  const c = bounds.center;
  const diag = Math.max(bounds.diagonal, 100);
  const eye = new Point3d(c.x + diag * 0.72, c.y - diag * 0.95, c.z + diag * 0.62);
  const cam = new Camera(eye, c, new Vector3d(0, 0, 1), true);
  cam.fov = 35;
  return cam;
}

function shade(hex, factor) {
  const c = new Color(hex);
  const f = Math.max(0, Math.min(1.6, factor));
  return "#" + [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, "0")).join("");
}

export function renderModelToSvg(model, {
  width = 1600, height = 900, camera = null, autoFit = true,
  background = ["#0b1020", "#111827"], showGrid = true, showAxes = true, showEdges = true,
  shadows = true, sun = [-0.45, -0.55, 0.7], selected = null, sectionZ = null, title = null,
} = {}) {
  const scene = collectScene(model);
  let cam = camera || model.active_view.camera;
  const isDefault = cam && Math.abs(cam.eye.x) < 1e-6 && Math.abs(cam.eye.y + 100) < 1e-6 && Math.abs(cam.eye.z - 100) < 1e-6 && Math.abs(cam.target.x) < 1e-6 && Math.abs(cam.target.y) < 1e-6 && Math.abs(cam.target.z) < 1e-6;
  if (autoFit && (!cam || isDefault)) cam = fitCamera(model.bounds);

  const eye = cam.eye, target = cam.target;
  const forward = new Vector3d(target.x - eye.x, target.y - eye.y, target.z - eye.z).normalize();
  let up = cam.up && cam.up.length > 1e-9 ? cam.up.clone().normalize() : new Vector3d(0, 0, 1);
  let right = forward.cross(up).normalize();
  if (right.length < 1e-9) right = new Vector3d(1, 0, 0);
  const trueUp = right.cross(forward).normalize();
  const focal = (height / 2) / Math.tan(((cam.fov || 35) * Math.PI / 180) / 2);
  const orthoScale = cam.perspective ? 0 : height / Math.max(cam.height || model.bounds.diagonal || 1000, 1);

  const project = (p) => {
    const dx = p.x - eye.x, dy = p.y - eye.y, dz = p.z - eye.z;
    const depth = dx * forward.x + dy * forward.y + dz * forward.z;
    const rx = dx * right.x + dy * right.y + dz * right.z;
    const ry = dx * trueUp.x + dy * trueUp.y + dz * trueUp.z;
    if (cam.perspective) {
      const d = Math.max(depth, 1e-3);
      return { x: width / 2 + (rx / d) * focal, y: height / 2 - (ry / d) * focal, depth };
    }
    return { x: width / 2 + rx * orthoScale, y: height / 2 - ry * orthoScale, depth };
  };

  const light = new Vector3d(sun).normalize();
  const drawFaces = [];
  for (const f of scene.faces) {
    let pts = f.points;
    if (sectionZ !== null && sectionZ !== undefined) {
      pts = pts.filter((p) => p.z <= sectionZ);
      if (pts.length < 3) continue;
    }
    const projected = pts.map(project);
    if (projected.some((p) => p.depth <= 0) && cam.perspective) continue;
    const centroid = pts.reduce((a, p) => ({ x: a.x + p.x / pts.length, y: a.y + p.y / pts.length, z: a.z + p.z / pts.length }), { x: 0, y: 0, z: 0 });
    const toEye = new Vector3d(eye.x - centroid.x, eye.y - centroid.y, eye.z - centroid.z);
    const normal = f.normal;
    const facing = normal.dot(toEye) >= 0;
    const base = f.material?.color?.to_s?.() || f.layer?.color?.to_s?.() || "#b8c4d6";
    const intensity = 0.5 + 0.5 * Math.abs(normal.dot(light));
    const color = shade(base, facing ? intensity : intensity * 0.72);
    const depth = projected.reduce((s, p) => s + p.depth, 0) / projected.length;
    const isSelected = selected && (selected.has(f.entity) || selected.has(f.entity?.attributes?.selm?.id) || selected.has(f.entity?.attributes?.selm?.type));
    drawFaces.push({ projected, color, depth, isSelected, pts, normal, centroid });
  }
  drawFaces.sort((a, b) => b.depth - a.depth);

  const svg = [];
  svg.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`);
  svg.push(`<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${background[0]}"/><stop offset="1" stop-color="${background[1]}"/></linearGradient></defs>`);
  svg.push(`<rect width="${width}" height="${height}" fill="url(#bg)"/>`);

  const bounds = model.bounds;
  if (showGrid && bounds.valid) {
    const span = Math.max(bounds.width, bounds.height, 1000);
    const step = Math.pow(10, Math.floor(Math.log10(span / 8)));
    const cx = bounds.center.x, cy = bounds.center.y;
    const n = 10;
    const lines = [];
    for (let i = -n; i <= n; i++) {
      const x = cx + i * step, y = cy + i * step;
      const a1 = project(new Point3d(x, cy - n * step, 0)), b1 = project(new Point3d(x, cy + n * step, 0));
      const a2 = project(new Point3d(cx - n * step, y, 0)), b2 = project(new Point3d(cx + n * step, y, 0));
      if (a1.depth > 0 && b1.depth > 0) lines.push(`<line x1="${a1.x.toFixed(1)}" y1="${a1.y.toFixed(1)}" x2="${b1.x.toFixed(1)}" y2="${b1.y.toFixed(1)}"/>`);
      if (a2.depth > 0 && b2.depth > 0) lines.push(`<line x1="${a2.x.toFixed(1)}" y1="${a2.y.toFixed(1)}" x2="${b2.x.toFixed(1)}" y2="${b2.y.toFixed(1)}"/>`);
    }
    svg.push(`<g stroke="#ffffff" stroke-opacity="0.06" stroke-width="1">${lines.join("")}</g>`);
  }

  if (shadows && bounds.valid) {
    const dir = new Vector3d(sun[0], sun[1], -Math.abs(sun[2]) - 0.2).normalize();
    const shadowPolys = [];
    for (const f of drawFaces) {
      if (f.pts.every((p) => p.z < 1e-6)) continue;
      const proj = f.pts.map((p) => {
        const t = p.z / Math.max(0.05, -dir.z);
        return project(new Point3d(p.x + dir.x * t, p.y + dir.y * t, 0));
      });
      if (proj.some((p) => p.depth <= 0)) continue;
      shadowPolys.push(`<polygon points="${proj.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")}" fill="#000000" fill-opacity="0.22"/>`);
    }
    svg.push(`<g>${shadowPolys.join("")}</g>`);
  }

  if (showAxes) {
    const o = project(new Point3d(0, 0, 0));
    const ax = project(new Point3d(1000, 0, 0)), ay = project(new Point3d(0, 1000, 0)), az = project(new Point3d(0, 0, 1000));
    if ([o, ax, ay, az].every((p) => p.depth > 0)) {
      svg.push(`<g stroke-width="2.5" stroke-linecap="round"><line x1="${o.x}" y1="${o.y}" x2="${ax.x}" y2="${ax.y}" stroke="#ff5c5c"/><line x1="${o.x}" y1="${o.y}" x2="${ay.x}" y2="${ay.y}" stroke="#4ade80"/><line x1="${o.x}" y1="${o.y}" x2="${az.x}" y2="${az.y}" stroke="#60a5fa"/></g>`);
    }
  }

  for (const f of drawFaces) {
    const pts = f.projected.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const stroke = f.isSelected ? "#ffd166" : "#0b1020";
    const sw = f.isSelected ? 2.5 : 0.7;
    svg.push(`<polygon points="${pts}" fill="${f.color}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round" fill-opacity="0.97"/>`);
  }

  if (showEdges) {
    for (const e of scene.edges) {
      const a = project(e.a), b = project(e.b);
      if (a.depth <= 0 || b.depth <= 0) continue;
      svg.push(`<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="#dbeafe" stroke-opacity="0.7" stroke-width="1.2"/>`);
    }
  }

  for (const t of scene.texts) {
    const p = project(t.point);
    if (p.depth <= 0) continue;
    svg.push(`<text x="${p.x.toFixed(1)}" y="${p.y.toFixed(1)}" fill="#f8fafc" font-size="14" font-family="Inter, Segoe UI, sans-serif" paint-order="stroke" stroke="#0b1020" stroke-width="3">${String(t.entity.text || "").replace(/[<>&]/g, "")}</text>`);
  }
  for (const d of scene.dims) {
    const a = project(d.a), b = project(d.b);
    if (a.depth <= 0 || b.depth <= 0) continue;
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 - 18;
    const lenMm = (d.entity.p1.distance(d.entity.p2) * 25.4).toFixed(0);
    svg.push(`<g stroke="#fbbf24" stroke-width="1.2"><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><text x="${mx}" y="${my}" fill="#fbbf24" stroke="none" font-size="13" text-anchor="middle" font-family="Inter, Segoe UI, sans-serif">${lenMm} mm</text></g>`);
  }

  if (title) {
    svg.push(`<text x="24" y="36" fill="#e2e8f0" font-size="18" font-weight="600" font-family="Inter, Segoe UI, sans-serif">${String(title).replace(/[<>&]/g, "")}</text>`);
  }
  svg.push(`<text x="${width - 20}" y="${height - 16}" fill="#94a3b8" font-size="12" text-anchor="end" font-family="Inter, Segoe UI, sans-serif">SELM SketchUp Recovery · ${scene.faces.length} faces · ${scene.edges.length} edges</text>`);
  svg.push("</svg>");
  return svg.join("\n");
}

export async function svgToPng(svg, { width = 1600, height = 900 } = {}) {
  const mod = await loadResvg();
  if (mod?.Resvg) {
    const resvg = new mod.Resvg(svg, { fitTo: { mode: "width", value: width }, background: "#0b1020" });
    return Buffer.from(resvg.render().asPng());
  }
  const { spawn } = await import("node:child_process");
  return await new Promise((resolve, reject) => {
    const child = spawn("rsvg-convert", ["-w", String(width), "-h", String(height), "-b", "#0b1020"], { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [], errs = [];
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.on("data", (c) => errs.push(c));
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error("rsvg-convert failed: " + Buffer.concat(errs).toString())));
    child.stdin.end(svg);
  });
}

export async function renderModelToPng(model, path, opts = {}) {
  const width = Number(opts.width || 1600), height = Number(opts.height || 900);
  const svg = renderModelToSvg(model, { ...opts, width, height });
  const png = await svgToPng(svg, { width, height });
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, png);
  return { ok: true, path, bytes: png.length, width, height, svgBytes: svg.length };
}

export async function renderModelToSvgFile(model, path, opts = {}) {
  const svg = renderModelToSvg(model, opts);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, svg, "utf8");
  return { ok: true, path, bytes: Buffer.byteLength(svg) };
}
