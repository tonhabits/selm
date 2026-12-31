import { bcfGuid, sha256Hex, xmlEscape } from "./bcf.js";

export const VIEWPOINT_DEFAULTS = {
  az: 0.8,
  el: 0.55,
  zoom: 1,
  maxMeasures: 200,
  precisionMm: 1,
  precisionDeg: 1,
  aspect: 1.7777778,
  cameraDistanceFactor: 2.5,
};

export const VIEWPOINT_HONESTY_NOTES = [
  "proyeksi 2D canvas lokal, bukan WebGL/Fragments viewer",
  "kamera ortogonal tanpa FOV/perspektif",
  "titik ukur centroid face atau center AABB, tanpa snap vertex/edge/arc",
  "tanpa snapshot PNG, tanpa import BCF, bukan survey-grade",
];

const round6 = (v) => { const n = Number(v) || 0; const r = Math.round((n + Number.EPSILON) * 1e6) / 1e6; return Object.is(r, -0) ? 0 : r; };
const round1 = (v) => { const n = Number(v) || 0; const r = Math.round((n + Number.EPSILON) * 10) / 10; return Object.is(r, -0) ? 0 : r; };
const fmtNum = (v) => { const n = Number(v); const r = Number.isFinite(n) ? Math.round((n + Number.EPSILON) * 1e9) / 1e9 : 0; return String(Object.is(r, -0) ? 0 : r); };
const numOr = (v, f) => { if (v === undefined || v === null || v === "") return f; const n = Number(v); return Number.isFinite(n) ? n : f; };
const vec3 = (v, f = [0, 0, 0]) => (Array.isArray(v) && v.length >= 3 ? [0, 1, 2].map((i) => numOr(v[i], f[i])) : f.slice());
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (v) => Math.sqrt(dot(v, v));
const unit = (v) => { const l = len(v); return l > 1e-12 ? [v[0] / l, v[1] / l, v[2] / l] : [0, 0, 0]; };
const canonical = (v) => `[${vec3(v).map((n) => round6(n)).join(",")}]`;
const hash12 = (s) => sha256Hex(s).slice(0, 12);

export function boundsCenter(design) {
  let min = null, max = null;
  for (const el of Array.isArray(design?.elements) ? design.elements : []) {
    for (const solid of Array.isArray(el?.solids) ? el.solids : []) {
      for (const v of Array.isArray(solid?.vertices) ? solid.vertices : []) {
        const p = Array.isArray(v) ? vec3(v) : [numOr(v?.x, 0), numOr(v?.y, 0), numOr(v?.z, 0)];
        if (!min) { min = p.slice(); max = p.slice(); }
        else for (let i = 0; i < 3; i++) { if (p[i] < min[i]) min[i] = p[i]; if (p[i] > max[i]) max[i] = p[i]; }
      }
    }
  }
  if (!min) return { center: [0, 0, 0], radius: 1, min: [0, 0, 0], max: [0, 0, 0], empty: true };
  const center = [0, 1, 2].map((i) => round6((min[i] + max[i]) / 2));
  const radius = Math.max(round6(len(sub(max, min)) / 2), 1);
  return { center, radius, min: min.map(round6), max: max.map(round6), empty: false };
}

export function orbitCamera(input = {}, opts = {}) {
  const src = input && typeof input === "object" ? input : {};
  const o = opts && typeof opts === "object" ? opts : {};
  const az = numOr(src.az, VIEWPOINT_DEFAULTS.az);
  const el = numOr(src.el, VIEWPOINT_DEFAULTS.el);
  const zoomRaw = numOr(src.zoom, VIEWPOINT_DEFAULTS.zoom);
  const zoom = zoomRaw > 0 ? zoomRaw : VIEWPOINT_DEFAULTS.zoom;
  const target = vec3(src.target, [0, 0, 0]);
  const radiusRaw = numOr(src.radius, numOr(o.radius, 10000));
  const radius = radiusRaw > 0 ? radiusRaw : 10000;
  const aspect = numOr(src.aspect, numOr(o.aspect, VIEWPOINT_DEFAULTS.aspect));
  const factor = numOr(o.cameraDistanceFactor, VIEWPOINT_DEFAULTS.cameraDistanceFactor);
  const dist = radius * factor / zoom;
  const dirToCam = [Math.cos(el) * Math.cos(az), Math.cos(el) * Math.sin(az), Math.sin(el)];
  const position = [0, 1, 2].map((i) => round6(target[i] + dist * dirToCam[i]));
  const direction = unit(dirToCam).map((v) => round6(-v));
  const up = Math.abs(direction[2]) > 0.9999 ? [0, 1, 0] : [0, 0, 1];
  const scale = round6(2 * radius / zoom);
  return { position, direction, up, scale, aspect: round6(aspect), az: round6(az), el: round6(el), zoom: round6(zoom), target: target.map(round6), radius: round6(radius) };
}

export function cameraToOrbit(camera) {
  const cam = camera && typeof camera === "object" ? camera : {};
  const position = vec3(cam.position, [0, 0, 0]);
  const target = vec3(cam.target, [0, 0, 0]);
  const radiusRaw = numOr(cam.radius, numOr(cam.scale, 2) / 2);
  const radius = radiusRaw > 0 ? radiusRaw : 10000;
  const factor = numOr(cam.cameraDistanceFactor, VIEWPOINT_DEFAULTS.cameraDistanceFactor);
  const delta = sub(position, target);
  const dist = len(delta);
  if (!(dist > 1e-9)) return { az: VIEWPOINT_DEFAULTS.az, el: VIEWPOINT_DEFAULTS.el, zoom: VIEWPOINT_DEFAULTS.zoom, target: target.map(round6), radius: round6(radius) };
  const az = Math.atan2(delta[1], delta[0]);
  const el = Math.atan2(delta[2], Math.sqrt(delta[0] * delta[0] + delta[1] * delta[1]));
  const zoom = radius * factor / dist;
  return { az: round6(az), el: round6(el), zoom: round6(zoom), target: target.map(round6), radius: round6(radius) };
}

export function viewpointFromDesign(design, opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const b = boundsCenter(design);
  const key = String(o.key ?? "vp_0001");
  const az = numOr(o.az, VIEWPOINT_DEFAULTS.az);
  const el = numOr(o.el, VIEWPOINT_DEFAULTS.el);
  const zoomRaw = numOr(o.zoom, VIEWPOINT_DEFAULTS.zoom);
  const zoom = zoomRaw > 0 ? zoomRaw : VIEWPOINT_DEFAULTS.zoom;
  const target = Array.isArray(o.target) ? vec3(o.target, b.center) : b.center;
  const radius = numOr(o.radius, b.radius);
  const camera = orbitCamera({ az, el, zoom, target, radius, aspect: o.aspect }, o);
  const elements = Array.isArray(o.elements) ? o.elements.map(String) : [];
  const base = { key, guid: bcfGuid(key), title: String(o.title ?? `Viewpoint ${key}`), az: camera.az, el: camera.el, zoom: camera.zoom, target: camera.target, camera, elements };
  return { ...base, hash: hash12(`vp:${key}:${camera.az}:${camera.el}:${camera.zoom}:${camera.position.join(",")}:${elements.join(",")}`) };
}

export function viewpointsSummary(list) {
  const arr = Array.isArray(list) ? list : [];
  const sorted = [...arr].sort((a, b) => String(a?.key ?? "") < String(b?.key ?? "") ? -1 : String(a?.key ?? "") > String(b?.key ?? "") ? 1 : 0);
  const lines = sorted.map((v) => `${String(v?.key ?? "")}:${String(v?.guid ?? "")}:${String(v?.hash ?? "")}`).join("\n");
  return { count: arr.length, hash: hash12(`vps:${lines}`) };
}

export function validateViewpoints(list, design) {
  const issues = [];
  if (!Array.isArray(list)) return { ok: false, issues: ["viewpoints bukan array"] };
  const ids = new Set(Array.isArray(design?.elements) ? design.elements.map((e) => String(e?.id ?? "")) : []);
  const seen = new Set();
  for (const vp of list) {
    if (!vp || typeof vp !== "object") { issues.push("viewpoint bukan object"); continue; }
    const key = String(vp.key ?? "");
    if (!key) issues.push("key kosong");
    if (vp.guid && seen.has(String(vp.guid))) issues.push(`guid duplikat ${vp.guid}`);
    if (vp.guid) seen.add(String(vp.guid));
    for (const f of ["az", "el", "zoom"]) if (!Number.isFinite(Number(vp[f]))) issues.push(`${key}: ${f} tidak finite`);
    if (Number.isFinite(Number(vp.zoom)) && Number(vp.zoom) <= 0) issues.push(`${key}: zoom harus > 0`);
    if (ids.size && Array.isArray(vp.elements)) for (const el of vp.elements) if (!ids.has(String(el))) issues.push(`${key}: elemen ${el} tidak ada di desain`);
  }
  return { ok: issues.length === 0, issues };
}

export function bcfViewpointWithCamera(topic, camera, opts = {}) {
  const t = topic && typeof topic === "object" ? topic : {};
  const key = String(t.key ?? t.guid ?? "topic");
  const guid = String(t.guid ?? bcfGuid(key));
  const elements = Array.isArray(t.elements) ? t.elements.map(String) : [];
  const cam = camera && typeof camera === "object" ? camera : {};
  const position = vec3(cam.position, [15000, 15000, 15000]).map(fmtNum);
  const direction = vec3(cam.direction, [-1, -1, -1]).map(fmtNum);
  const up = vec3(cam.up, [0, 0, 1]).map(fmtNum);
  const scale = numOr(cam.scale, numOr(opts?.scale, 1));
  const aspect = numOr(cam.aspect, numOr(opts?.aspect, VIEWPOINT_DEFAULTS.aspect));
  const components = elements.length
    ? `  <Components>\n    <Selection>\n${elements.map((id) => `      <Component IfcGuid="${xmlEscape(id)}" />`).join("\n")}\n    </Selection>\n  </Components>`
    : "  <Components>\n    <Selection />\n  </Components>";
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<VisualizationInfo Guid="${xmlEscape(guid)}">`,
    components,
    "  <OrthogonalCamera>",
    "    <CameraViewPoint>",
    `      <X>${position[0]}</X>`, `      <Y>${position[1]}</Y>`, `      <Z>${position[2]}</Z>`,
    "    </CameraViewPoint>",
    "    <CameraDirection>",
    `      <X>${direction[0]}</X>`, `      <Y>${direction[1]}</Y>`, `      <Z>${direction[2]}</Z>`,
    "    </CameraDirection>",
    "    <CameraUpVector>",
    `      <X>${up[0]}</X>`, `      <Y>${up[1]}</Y>`, `      <Z>${up[2]}</Z>`,
    "    </CameraUpVector>",
    `    <ViewToWorldScale>${fmtNum(scale)}</ViewToWorldScale>`,
    `    <AspectRatio>${fmtNum(aspect)}</AspectRatio>`,
    "  </OrthogonalCamera>",
    "</VisualizationInfo>",
    "",
  ].join("\n");
}

function triple(xml, tag) {
  const m = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`).exec(xml);
  if (!m) return null;
  const pick = (axis) => { const r = new RegExp(`<${axis}>([^<]+)</${axis}>`).exec(m[1]); return r ? Number(r[1]) : NaN; };
  return [pick("X"), pick("Y"), pick("Z")];
}

export function parseBcfViewpoint(xml) {
  const text = String(xml ?? "");
  const camBlock = /<OrthogonalCamera>([\s\S]*?)<\/OrthogonalCamera>/.exec(text);
  if (!camBlock) throw new Error("OrthogonalCamera tidak ditemukan");
  const block = `<OrthogonalCamera>${camBlock[1]}</OrthogonalCamera>`;
  const scaleM = /<ViewToWorldScale>([^<]+)<\/ViewToWorldScale>/.exec(block);
  const aspectM = /<AspectRatio>([^<]+)<\/AspectRatio>/.exec(block);
  const camera = {
    position: triple(block, "CameraViewPoint"),
    direction: triple(block, "CameraDirection"),
    up: triple(block, "CameraUpVector"),
    scale: scaleM ? Number(scaleM[1]) : NaN,
    aspect: aspectM ? Number(aspectM[1]) : NaN,
  };
  const elements = [...text.matchAll(/<Component IfcGuid="([^"]*)"/g)].map((m) => m[1]);
  return { camera, elements };
}

export function facePoint(solid, faceIndex) {
  const verts = Array.isArray(solid?.vertices) ? solid.vertices : [];
  const faces = Array.isArray(solid?.faces) ? solid.faces : [];
  const face = faces[Number(faceIndex)];
  if (!Array.isArray(face) || face.length === 0) throw new Error("face tidak valid");
  let sx = 0, sy = 0, sz = 0, n = 0;
  for (const idx of face) {
    const v = verts[Number(idx)];
    if (!Array.isArray(v) || v.length < 3) continue;
    sx += Number(v[0]) || 0; sy += Number(v[1]) || 0; sz += Number(v[2]) || 0; n++;
  }
  if (!n) throw new Error("face tanpa vertex valid");
  return [round6(sx / n), round6(sy / n), round6(sz / n)];
}

export function measureDistance(a, b, opts = {}) {
  const A = vec3(a), B = vec3(b);
  const mm = round1(len(sub(A, B)));
  const m = round6(mm / 1000);
  const formatted = `${mm.toFixed(1)} mm (${(mm / 1000).toFixed(3)} m)`;
  const canon = [canonical(A), canonical(B)].sort().join("|");
  return { kind: "distance", label: String(opts?.label ?? ""), a: A, b: B, mm, m, formatted, hash: hash12(`dist:${canon}:${mm.toFixed(1)}`) };
}

export function measureAngle(a, b, c, opts = {}) {
  const A = vec3(a), B = vec3(b), C = vec3(c);
  const u = sub(A, B), v = sub(C, B);
  const lu = len(u), lv = len(v);
  let deg = 0;
  if (lu > 1e-9 && lv > 1e-9) {
    const cos = Math.max(-1, Math.min(1, dot(u, v) / (lu * lv)));
    deg = round1(Math.acos(cos) * 180 / Math.PI);
  }
  const formatted = `${deg.toFixed(1)}°`;
  const hash = hash12(`angle:${canonical(A)}:${canonical(B)}:${canonical(C)}:${deg.toFixed(1)}`);
  return { kind: "angle", label: String(opts?.label ?? ""), a: A, b: B, c: C, deg, formatted, hash };
}

export function measuresSummary(measures) {
  const arr = Array.isArray(measures) ? measures : [];
  const lines = arr.map((m) => `${String(m?.kind ?? "")}:${String(m?.hash ?? "")}`).join("\n");
  return { count: arr.length, hash: hash12(`measures:${lines}`) };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function measuresToCSV(measures) {
  const arr = Array.isArray(measures) ? measures : [];
  const rows = ["kind,label,value,unit,formatted,hash"];
  for (const m of arr) {
    const kind = String(m?.kind ?? "");
    const value = kind === "angle" ? numOr(m?.deg, 0) : numOr(m?.mm, 0);
    const unit = kind === "angle" ? "deg" : "mm";
    rows.push([kind, csvCell(m?.label ?? ""), value, unit, csvCell(m?.formatted ?? ""), String(m?.hash ?? "")].join(","));
  }
  return rows.join("\n") + "\n";
}

export function validateMeasures(measures, opts = {}) {
  const issues = [];
  if (!Array.isArray(measures)) return { ok: false, issues: ["measures bukan array"] };
  const max = Math.max(0, Math.floor(numOr(opts?.maxMeasures, VIEWPOINT_DEFAULTS.maxMeasures)));
  if (measures.length > max) issues.push(`melebihi maxMeasures ${max}`);
  for (const m of measures) {
    if (!m || typeof m !== "object") { issues.push("measure bukan object"); continue; }
    const kind = String(m.kind ?? "");
    if (kind !== "distance" && kind !== "angle") issues.push(`kind tidak valid: ${kind}`);
    const val = kind === "angle" ? m.deg : m.mm;
    if (!Number.isFinite(Number(val))) issues.push(`${kind}: nilai tidak finite`);
    if (!/^[0-9a-f]{12}$/.test(String(m.hash ?? ""))) issues.push(`${kind}: hash tidak valid`);
  }
  return { ok: issues.length === 0, issues };
}
