import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { writeFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { modelMeshes, meshTriangles } from "../core/model-export.js";
import { resolveMaterial } from "../core/materials.js";

const execFileAsync = promisify(execFile);

export const BLENDER_DEFAULTS = {
  BIN: process.env.SELM_BLENDER_BIN || "blender",
  TIMEOUT_MS: 30000,
  UNIT_SCALE: 0.001,
  SCRIPT_VERSION: "1.0",
};

export const BLENDER_HONESTY_NOTES = [
  "Blender tidak dibundel dan tidak ada daemon/WebSocket; tanpa Blender terpasang bridge berjalan script-only (script bpy siap dijalankan manual).",
  "Script memakai from_pydata (bukan impor GLB/IFC); material Principled BSDF sederhana tanpa node tekstur/PBR map.",
  "Tidak ada render Cycles/EEVEE dari SELM dan tidak ada file .blend biner yang dibuat JS.",
];

let blenderCache = { ts: 0, value: null };

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

function hexToRgb(hex) {
  const h = String(hex || "#cccccc").replace(/^#/, "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.padEnd(6, "c").slice(0, 6);
  return [parseInt(full.slice(0, 2), 16) || 0, parseInt(full.slice(2, 4), 16) || 0, parseInt(full.slice(4, 6), 16) || 0];
}

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearColor(hex, opacity = 1) {
  const [r, g, b] = hexToRgb(hex).map((v) => srgbToLinear(v / 255));
  return [round4(r), round4(g), round4(b), round4(opacity ?? 1)];
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = stableValue(value[key]);
    return out;
  }
  return value;
}

async function resolveBin(bin) {
  if (bin.includes("/") || bin.includes("\\")) return existsSync(bin) ? bin : null;
  const finder = process.platform === "win32" ? "where" : "which";
  try {
    const { stdout } = await execFileAsync(finder, [bin], { timeout: 2000 });
    return String(stdout).trim().split(/\r?\n/)[0] || null;
  } catch {
    return null;
  }
}

export async function blenderStatus({ force = false } = {}) {
  if (!force && blenderCache.value && Date.now() - blenderCache.ts < 15000) return blenderCache.value;
  const configured = BLENDER_DEFAULTS.BIN;
  const path = await resolveBin(configured);
  let version = null;
  let error = null;
  if (path) {
    try {
      const { stdout } = await execFileAsync(path, ["--version"], { timeout: 5000, maxBuffer: 2 * 1024 * 1024 });
      const text = String(stdout || "");
      const match = text.match(/Blender\s+([0-9][^\s\r\n]*)/i);
      version = match ? match[1] : text.split(/\r?\n/)[0].trim() || null;
    } catch (e) {
      error = String(e.message || e);
    }
  }
  const installed = Boolean(path && version);
  const value = {
    ok: installed,
    installed,
    bin: path || configured,
    version,
    mode: installed ? "headless" : "script-only",
  };
  if (!installed) value.error = error || `Blender not found: ${configured}`;
  blenderCache = { ts: Date.now(), value };
  return value;
}

export function blenderPayload(design) {
  const meshes = modelMeshes(design);
  const objects = [];
  const materials = new Map();
  let skippedLabels = 0;
  let vertices = 0;
  let faces = 0;
  let triangles = 0;
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const mesh of meshes) {
    if (!mesh.faces || mesh.faces.length === 0) {
      skippedLabels += 1;
      continue;
    }
    const resolved = resolveMaterial(design, mesh.material);
    const obj = {
      name: mesh.name,
      type: mesh.type,
      layer: mesh.layer,
      material: mesh.material,
      color: mesh.color,
      roughness: round4(mesh.roughness ?? resolved.roughness ?? 0.8),
      opacity: round4(mesh.opacity ?? resolved.opacity ?? 1),
      vertices: mesh.vertices,
      faces: mesh.faces,
    };
    objects.push(obj);
    vertices += obj.vertices.length;
    faces += obj.faces.length;
    triangles += meshTriangles(obj);
    for (const v of obj.vertices) {
      for (let i = 0; i < 3; i++) {
        if (v[i] < min[i]) min[i] = v[i];
        if (v[i] > max[i]) max[i] = v[i];
      }
    }
    if (!materials.has(obj.material)) {
      materials.set(obj.material, {
        name: obj.material,
        baseColorLinear: linearColor(resolved.color, resolved.opacity ?? 1),
        roughness: round4(resolved.roughness ?? 0.8),
        metallic: 0,
        transmission: 0,
        ior: 1.5,
      });
    }
  }
  if (objects.length === 0) return { ok: false, error: "No mesh objects in design" };
  return {
    ok: true,
    objects,
    materials: [...materials.values()],
    skippedLabels,
    vertices,
    faces,
    triangles,
    bounds: { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] },
  };
}

export function blenderScript(design, { exportGlb = false, saveBlend = false } = {}) {
  const payload = blenderPayload(design);
  if (!payload.ok) return payload;
  const scriptPayload = stableValue({ objects: payload.objects, materials: payload.materials });
  const payloadText = JSON.stringify(scriptPayload);
  const lines = [
    `# SELM Blender bridge — deterministic bpy script (script version ${BLENDER_DEFAULTS.SCRIPT_VERSION})`,
    "import bpy, json",
    "",
    "bpy.ops.wm.read_factory_settings(use_empty=True)",
    "UNIT_SCALE = 0.001",
    "bpy.context.scene.unit_settings.system = 'METRIC'",
    "bpy.context.scene.unit_settings.scale_length = UNIT_SCALE",
    `PAYLOAD = json.loads(${JSON.stringify(payloadText)})`,
    "",
    "def make_material(spec):",
    "    mat = bpy.data.materials.new(spec['name'])",
    "    mat.use_nodes = True",
    "    bsdf = mat.node_tree.nodes.get('Principled BSDF')",
    "    if bsdf is None:",
    "        bsdf = mat.node_tree.nodes.new('ShaderNodeBsdfPrincipled')",
    "    color = spec['baseColorLinear']",
    "    bsdf.inputs['Base Color'].default_value = (color[0], color[1], color[2], color[3])",
    "    bsdf.inputs['Roughness'].default_value = spec['roughness']",
    "    bsdf.inputs['Metallic'].default_value = spec['metallic']",
    "    bsdf.inputs['IOR'].default_value = spec['ior']",
    "    bsdf.inputs['Alpha'].default_value = color[3]",
    "    for key in ('Transmission Weight', 'Transmission'):",
    "        if key in bsdf.inputs:",
    "            bsdf.inputs[key].default_value = spec['transmission']",
    "            break",
    "    return mat",
    "",
    "collection = bpy.data.collections.new('SELM')",
    "bpy.context.scene.collection.children.link(collection)",
    "materials = {spec['name']: make_material(spec) for spec in PAYLOAD['materials']}",
    "for spec in PAYLOAD['objects']:",
    "    mesh = bpy.data.meshes.new(spec['name'])",
    "    verts = [(v[0], v[1], v[2]) for v in spec['vertices']]",
    "    mesh.from_pydata(verts, [], spec['faces'])",
    "    mesh.update()",
    "    obj = bpy.data.objects.new(spec['name'], mesh)",
    "    collection.objects.link(obj)",
    "    mat = materials.get(spec['material'])",
    "    if mat is not None:",
    "        obj.data.materials.append(mat)",
  ];
  if (saveBlend) lines.push("bpy.ops.wm.save_as_mainfile(filepath='selm-scene.blend')");
  if (exportGlb) lines.push("bpy.ops.export_scene.gltf(filepath='selm-scene.glb', export_format='GLB')");
  lines.push("print('SELM_BLENDER_OK', len(PAYLOAD['objects']))");
  const text = lines.join("\n") + "\n";
  const hash = sha12(text);
  return {
    ok: true,
    text,
    bytes: Buffer.byteLength(text, "utf8"),
    lines: lines.length,
    objects: payload.objects.length,
    vertices: payload.vertices,
    faces: payload.faces,
    triangles: payload.triangles,
    materials: payload.materials.length,
    skippedLabels: payload.skippedLabels,
    hash,
    exportGlb: Boolean(exportGlb),
    saveBlend: Boolean(saveBlend),
    bounds: payload.bounds,
  };
}

function tail(text, limit) {
  const s = String(text || "");
  return s.length > limit ? s.slice(s.length - limit) : s;
}

export async function blenderRun(design, { exportGlb = false, saveBlend = false, bin = null, timeoutMs = null, cleanup = true } = {}) {
  const status = await blenderStatus({ force: true });
  if (!status.installed) return { ok: false, error: "Blender not found (script-only mode)" };
  const script = blenderScript(design, { exportGlb, saveBlend });
  if (!script.ok) return script;
  const scriptPath = join(tmpdir(), `selm-blender-${script.hash}.py`);
  await writeFile(scriptPath, script.text, "utf8");
  const exe = bin || status.bin;
  const timeout = Number.isFinite(Number(timeoutMs)) && Number(timeoutMs) > 0 ? Number(timeoutMs) : BLENDER_DEFAULTS.TIMEOUT_MS;
  try {
    const { stdout, stderr } = await execFileAsync(exe, ["--background", "--python", scriptPath], { timeout, maxBuffer: 16 * 1024 * 1024 });
    if (cleanup !== false) await unlink(scriptPath).catch(() => {});
    return {
      ok: true,
      ran: true,
      bin: exe,
      version: status.version,
      scriptPath,
      stdout: tail(stdout, 4000),
      stderr: tail(stderr, 2000),
      hash: script.hash,
    };
  } catch (e) {
    if (cleanup !== false) await unlink(scriptPath).catch(() => {});
    return {
      ok: false,
      ran: true,
      error: String(e.message || e),
      bin: exe,
      version: status.version,
      scriptPath,
      stdout: tail(e.stdout, 4000),
      stderr: tail(e.stderr, 2000),
      hash: script.hash,
    };
  }
}

export function validateBlenderBridge(design) {
  const payload = blenderPayload(design);
  const script = payload.ok ? blenderScript(design) : payload;
  const checks = [
    { name: "payload", ok: Boolean(payload.ok) },
    { name: "script", ok: Boolean(script.ok) },
    { name: "objects", ok: payload.ok && payload.objects.length > 0 },
    { name: "materials", ok: payload.ok && payload.materials.length > 0 },
    { name: "deterministic", ok: script.ok && blenderScript(design).hash === script.hash },
  ];
  return { ok: checks.every((c) => c.ok), checks, payload: payload.ok ? { objects: payload.objects.length, vertices: payload.vertices, faces: payload.faces, triangles: payload.triangles, materials: payload.materials.length, skippedLabels: payload.skippedLabels } : null, hash: script.ok ? script.hash : null };
}
