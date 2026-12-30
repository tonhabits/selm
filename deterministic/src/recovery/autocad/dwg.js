import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, extname } from "node:path";
import { createRequire } from "node:module";
import * as acad from "@node-projects/acad-ts";

const {
  CadDocument, DwgWriter, DwgReader, DxfWriter, DxfReader, ACadVersion,
  Layer, Color, UnitsType, SvgWriter,
} = acad;

export const ACAD_VERSIONS = {
  R12: ACadVersion.AC1009,
  AC1009: ACadVersion.AC1009,
  R13: ACadVersion.AC1012,
  AC1012: ACadVersion.AC1012,
  R14: ACadVersion.AC1014,
  AC1014: ACadVersion.AC1014,
  "2000": ACadVersion.AC1015,
  AC1015: ACadVersion.AC1015,
  "2004": ACadVersion.AC1018,
  AC1018: ACadVersion.AC1018,
  "2007": ACadVersion.AC1021,
  AC1021: ACadVersion.AC1021,
  "2010": ACadVersion.AC1024,
  AC1024: ACadVersion.AC1024,
  "2013": ACadVersion.AC1027,
  AC1027: ACadVersion.AC1027,
  "2018": ACadVersion.AC1032,
  AC1032: ACadVersion.AC1032,
};

export function resolveVersion(v = "AC1032") {
  if (typeof v === "number") return v;
  const key = String(v).toUpperCase().replace(/^ACAD\s*/, "");
  return ACAD_VERSIONS[key] ?? ACAD_VERSIONS[v] ?? ACadVersion.AC1032;
}

export function versionName(v) {
  const n = Number(v);
  for (const [k, val] of Object.entries(ACadVersion)) {
    if (typeof val === "number" && val === n && /^AC\d+$/.test(k)) return k;
  }
  return String(v);
}

export function newCadDocument({ version = "AC1032", units = "mm" } = {}) {
  const doc = new CadDocument();
  doc.header.version = resolveVersion(version);
  doc.header.insUnits = units === "m" ? UnitsType.Meters : units === "cm" ? UnitsType.Centimeters : UnitsType.Millimeters;
  return doc;
}

export function hexToColor(hex, fallback = [204, 204, 204]) {
  if (typeof hex !== "string") return new Color(...fallback);
  const h = hex.replace("#", "").trim();
  if (h.length === 6) {
    const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if ([r, g, b].every(Number.isFinite)) return new Color(r, g, b);
  }
  return new Color(...fallback);
}

export function colorToHex(color) {
  try {
    if (!color) return "#cccccc";
    const rgb = color.isTrueColor ? color.getTrueColorRgb() : color.getRgb();
    if (!rgb || rgb.length < 3) return "#cccccc";
    return "#" + rgb.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
  } catch {
    return "#cccccc";
  }
}

export function ensureLayer(doc, name, colorHex = "#cccccc") {
  const key = String(name || "0");
  let layer = doc.layers.contains(key) ? doc.layers.get(key) : null;
  if (!layer) {
    layer = new Layer(key);
    layer.color = hexToColor(colorHex);
    doc.layers.add(layer);
  }
  return layer;
}

const FIXED_CAD_DATE = new Date("2026-01-01T00:00:00.000Z");
const FIXED_CAD_GUID = "00000000-0000-4000-8000-000000000001";
const FIXED_CAD_VERSION_GUID = "00000000-0000-4000-8000-000000000002";

export function writeDwgBuffer(doc, opts = {}) {
  if (opts.version) doc.header.version = resolveVersion(opts.version);
  const header = doc.header;
  header.createDateTime = FIXED_CAD_DATE;
  header.updateDateTime = FIXED_CAD_DATE;
  header.universalCreateDateTime = FIXED_CAD_DATE;
  header.universalUpdateDateTime = FIXED_CAD_DATE;
  header.fingerPrintGuid = FIXED_CAD_GUID;
  header.versionGuid = FIXED_CAD_VERSION_GUID;
  if (doc.summaryInfo) {
    doc.summaryInfo.createdDate = FIXED_CAD_DATE;
    doc.summaryInfo.modifiedDate = FIXED_CAD_DATE;
  }
  return DwgWriter.writeToBuffer(doc);
}

export async function writeDwg(doc, path, opts = {}) {
  const bytes = writeDwgBuffer(doc, opts);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(bytes));
  return {
    ok: true, format: "dwg", path, bytes: bytes.length,
    version: versionName(doc.header.version),
    entities: doc.modelSpace.entities.count,
    layers: doc.layers.count,
  };
}

export function readDwgBytes(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  const warnings = [];
  const doc = DwgReader.readFromStream(ab, (sender, e) => {
    if (e?.message) warnings.push(String(e.message));
  });
  return { doc, warnings };
}

export async function readDwg(path) {
  const buf = await readFile(path);
  return readDwgBytes(buf);
}

export function writeDxfBuffer(doc, { binary = false } = {}) {
  if (binary) {
    const chunks = [];
    const target = { write(v) { chunks.push(Buffer.from(v)); }, close() {} };
    const writer = new DxfWriter(target, doc, true);
    writer.write();
    return new Uint8Array(Buffer.concat(chunks));
  }
  const chunks = [];
  const target = { write(v) { chunks.push(String(v)); }, close() {} };
  const writer = new DxfWriter(target, doc, false);
  writer.write();
  return new TextEncoder().encode(chunks.join(""));
}

export async function writeDxf(doc, path, opts = {}) {
  const bytes = writeDxfBuffer(doc, opts);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, Buffer.from(bytes));
  return {
    ok: true, format: "dxf", path, bytes: bytes.length,
    version: versionName(doc.header.version),
    entities: doc.modelSpace.entities.count,
    layers: doc.layers.count,
  };
}

export function readDxfBytes(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const warnings = [];
  const doc = DxfReader.readFromStream(u8, (sender, e) => {
    if (e?.message) warnings.push(String(e.message));
  });
  return { doc, warnings };
}

export async function readDxf(path) {
  const buf = await readFile(path);
  return readDxfBytes(buf);
}

export async function readCadFile(path) {
  const ext = extname(path).toLowerCase();
  if (ext === ".dwg") return { ...(await readDwg(path)), format: "dwg" };
  if (ext === ".dxf") return { ...(await readDxf(path)), format: "dxf" };
  throw new Error(`Unsupported CAD file extension: ${ext}`);
}

export async function writeCadFile(doc, path, opts = {}) {
  const ext = extname(path).toLowerCase();
  if (ext === ".dwg") return writeDwg(doc, path, opts);
  if (ext === ".dxf") return writeDxf(doc, path, opts);
  throw new Error(`Unsupported CAD file extension: ${ext}`);
}

export function docToSvg(doc, { width = 1600, height = 1200 } = {}) {
  try {
    const buf = new Uint8Array(16 * 1024 * 1024);
    const writer = new SvgWriter(buf, doc);
    writer.write();
    let end = buf.indexOf(0);
    if (end < 0) end = buf.length;
    let svg = Buffer.from(buf.subarray(0, end)).toString("utf8");
    if (svg.includes("<svg")) {
      svg = svg.replace(/width="[^"]*"/, `width="${width}"`).replace(/height="[^"]*"/, `height="${height}"`);
      svg = svg.replace(/\s*vector-effect="non-scaling-stroke"/g, "");
      const vbMatch = svg.match(/viewBox="([^"]+)"/);
      if (vbMatch) {
        const [vx, vy, vw, vh] = vbMatch[1].split(/\s+/).map(Number);
        const sw = Math.max(1, Math.max(vw, vh) / 900);
        svg = svg.replace(/stroke-width="[^"]*"/g, `stroke-width="${sw.toFixed(2)}"`);
        svg = svg.replace(/(<svg[^>]*>)/, `$1\n  <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="#0d1117"/>\n  <g font-family="Inter, Segoe UI, sans-serif">`);
        svg = svg.replace(/<\/svg>\s*$/, "  </g>\n</svg>");
      }
      return svg;
    }
  } catch { /* fall through to deterministic fallback */ }
  return fallbackDocSvg(doc, { width, height });
}

function fallbackDocSvg(doc, { width = 1600, height = 1200 } = {}) {
  const ents = [...doc.modelSpace.entities];
  const pts = [];
  const push = (x, y) => { if (Number.isFinite(x) && Number.isFinite(y)) pts.push([x, y]); };
  for (const e of ents) {
    const n = e.constructor.name;
    if (n === "Line") { push(e.startPoint.x, e.startPoint.y); push(e.endPoint.x, e.endPoint.y); }
    else if (n === "LwPolyline") for (const p of e.getPoints()) push(p.x, p.y);
    else if (n === "Circle" || n === "Arc") { push(e.center.x - e.radius, e.center.y - e.radius); push(e.center.x + e.radius, e.center.y + e.radius); }
    else if (n === "TextEntity" || n === "MText") { push(e.insertPoint.x, e.insertPoint.y); }
  }
  if (!pts.length) pts.push([0, 0], [1000, 1000]);
  const minX = Math.min(...pts.map((p) => p[0])), maxX = Math.max(...pts.map((p) => p[0]));
  const minY = Math.min(...pts.map((p) => p[1])), maxY = Math.max(...pts.map((p) => p[1]));
  const pad = Math.max(100, Math.max(maxX - minX, maxY - minY) * 0.05);
  const vb = [minX - pad, -(maxY + pad), (maxX - minX) + pad * 2, (maxY - minY) + pad * 2];
  let body = "";
  for (const e of ents) {
    const n = e.constructor.name;
    const stroke = colorToHex(e.getActiveColor?.() || e.color);
    if (n === "Line") body += `<line x1="${e.startPoint.x}" y1="${-e.startPoint.y}" x2="${e.endPoint.x}" y2="${-e.endPoint.y}" stroke="${stroke}" stroke-width="12"/>`;
    else if (n === "LwPolyline") {
      const p = e.getPoints().map((q) => `${q.x},${-q.y}`).join(" ");
      body += `<polyline points="${p}" fill="none" stroke="${stroke}" stroke-width="12"${e.isClosed ? "" : ""}/>`;
    } else if (n === "Circle") body += `<circle cx="${e.center.x}" cy="${-e.center.y}" r="${e.radius}" fill="none" stroke="${stroke}" stroke-width="12"/>`;
    else if (n === "Arc") {
      const a0 = e.startAngle, a1 = e.endAngle;
      const x0 = e.center.x + e.radius * Math.cos(a0), y0 = -(e.center.y + e.radius * Math.sin(a0));
      const x1 = e.center.x + e.radius * Math.cos(a1), y1 = -(e.center.y + e.radius * Math.sin(a1));
      body += `<path d="M ${x0} ${y0} A ${e.radius} ${e.radius} 0 0 0 ${x1} ${y1}" fill="none" stroke="${stroke}" stroke-width="12"/>`;
    } else if (n === "TextEntity" || n === "MText") {
      body += `<text x="${e.insertPoint.x}" y="${-e.insertPoint.y}" font-size="${e.height || 200}" fill="${stroke}" font-family="sans-serif">${String(e.value || "").replace(/[<>&]/g, "")}</text>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${vb.join(" ")}"><rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#0d1117"/><g>${body}</g></svg>`;
}

export function docInfo(doc) {
  const counts = {};
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const e of doc.modelSpace.entities) {
    const n = e.constructor.name;
    counts[n] = (counts[n] || 0) + 1;
    try {
      const b = e.getBoundingBox?.();
      if (b) {
        minX = Math.min(minX, b.min.x); minY = Math.min(minY, b.min.y);
        maxX = Math.max(maxX, b.max.x); maxY = Math.max(maxY, b.max.y);
      }
    } catch { /* ignore bounds errors */ }
  }
  return {
    version: versionName(doc.header.version),
    units: doc.header.insUnits,
    layers: [...doc.layers].map((l) => ({ name: l.name, color: colorToHex(l.color), on: l.isOn })),
    blocks: [...doc.blockRecords].filter((b) => !b.name.startsWith("*")).map((b) => ({ name: b.name, entities: b.entities.count })),
    entities: doc.modelSpace.entities.count,
    counts,
    bounds: Number.isFinite(minX) ? { min: [minX, minY], max: [maxX, maxY], w: maxX - minX, h: maxY - minY } : null,
  };
}

let libreDwgPromise = null;
export async function getLibreDwg() {
  if (!libreDwgPromise) {
    libreDwgPromise = (async () => {
      const mod = await import("@mlightcad/libredwg-web");
      const require = createRequire(import.meta.url);
      const entry = require.resolve("@mlightcad/libredwg-web");
      const wasmDir = entry.replace(/dist[\\/].*$/, "wasm/");
      return await mod.LibreDwg.create(wasmDir);
    })();
  }
  return libreDwgPromise;
}

export async function dwgToDxfWithLibreDwg(bytes) {
  const lw = await getLibreDwg();
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ab = u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
  const out = lw.dwg_write_dxf(ab);
  if (!out) throw new Error("LibreDWG failed to convert DWG to DXF");
  return out;
}

export async function validateDwgWithLibreDwg(bytes) {
  try {
    const dxf = await dwgToDxfWithLibreDwg(bytes);
    const text = Buffer.from(dxf).toString("utf8");
    const entityCount = (text.match(/\n\s*0\s*\n(?:LINE|LWPOLYLINE|CIRCLE|ARC|TEXT|MTEXT|INSERT|HATCH|DIMENSION|3DFACE)\b/g) || []).length;
    return { ok: true, dxfBytes: dxf.length, entityCount, engine: "libredwg-wasm" };
  } catch (e) {
    return { ok: false, error: String(e.message || e), engine: "libredwg-wasm" };
  }
}
