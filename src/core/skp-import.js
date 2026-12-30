import { createHash } from "node:crypto";
import { solidsBounds } from "./solids.js";
import { designToSkpBytes, skpBytesToDesign } from "../../deterministic/src/core/formats.js";

export const SKP_DEFAULTS = { FORMAT: "vff", MIME: "application/vnd.sketchup.skp", FILENAME: "selm-design.skp" };

export const SKP_HONESTY_NOTES = [
  "SKP importer/exporter memakai engine deterministic openskp yang sudah ada di deterministic/ (format VFF/classic SELM); root tidak menambah dependency baru.",
  "Bukan pengganti SketchUp: tanpa tekstur/gambar, dynamic components, scenes/styles, LayOut, Ruby API penuh, atau edit .skp in-place.",
  "Byte dan hash SKP stabil untuk design yang sama (GUID, saveTime, definitionTime, dan modelGuid tetap); design berbeda tetap menghasilkan byte berbeda.",
];

function toU8(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  return null;
}

function sha12(bytes) {
  return createHash("sha256").update(Buffer.from(bytes)).digest("hex").slice(0, 12);
}

function summarize(design) {
  const elements = design?.elements || [];
  const solids = elements.flatMap((e) => e.solids || []);
  const bounds = solids.length ? solidsBounds(solids) : { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 };
  return {
    elements: elements.length,
    walls: elements.filter((e) => e.type === "wall").length,
    floors: elements.filter((e) => e.type === "floor").length,
    labels: elements.filter((e) => e.type === "label").length,
    solids: solids.length,
    vertices: solids.reduce((s, so) => s + (so.vertices?.length || 0), 0),
    faces: solids.reduce((s, so) => s + (so.faces?.length || 0), 0),
    triangles: solids.reduce((s, so) => s + (so.faces || []).reduce((t, f) => t + Math.max(0, f.length - 2), 0), 0),
    bounds,
  };
}

function validSkpHeader(u8) {
  if (!u8 || u8.length < 8) return false;
  return Buffer.from(u8).subarray(0, 4).toString("hex") === "fffeff0e";
}

export function skpFromDesign(design) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
  try {
    const bytes = toU8(designToSkpBytes(design));
    const headerHex = Buffer.from(bytes).subarray(0, 8).toString("hex");
    return {
      ok: true,
      bytes,
      bytesLength: bytes.length,
      format: "vff",
      headerHex,
      elements: elements.length,
      solids: elements.reduce((s, e) => s + (e.solids?.length || 0), 0),
      hash: sha12(bytes),
    };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

export function designFromSkp(input, opts = {}) {
  const u8 = toU8(input);
  if (!validSkpHeader(u8)) return { ok: false, error: "Unsupported SKP file" };
  try {
    const design = skpBytesToDesign(u8, opts);
    if (!design || !Array.isArray(design.elements)) return { ok: false, error: "Unsupported SKP file" };
    return { ok: true, design, summary: summarize(design) };
  } catch {
    return { ok: false, error: "Unsupported SKP file" };
  }
}

export function skpSummary(input) {
  const u8 = toU8(input);
  const res = designFromSkp(u8);
  if (!res.ok) return res;
  return {
    ok: true,
    ...res.summary,
    format: "vff",
    headerHex: Buffer.from(u8).subarray(0, 8).toString("hex"),
    bytesLength: u8.length,
  };
}

export function validateSkp(design) {
  const exp = skpFromDesign(design);
  if (!exp.ok) {
    return { ok: false, checks: [{ name: "export", ok: false, detail: exp.error }] };
  }
  const r1 = designFromSkp(exp.bytes);
  const r2 = designFromSkp(exp.bytes);
  const same = r1.ok && r2.ok && JSON.stringify(r1.summary) === JSON.stringify(r2.summary);
  const checks = [
    { name: "export", ok: exp.headerHex.startsWith("fffeff0e") && exp.bytesLength > 0, detail: `${exp.bytesLength} B, header ${exp.headerHex}` },
    {
      name: "roundtrip",
      ok: r1.ok && r1.summary.elements === exp.elements && r1.summary.solids === exp.solids,
      detail: r1.ok ? `${r1.summary.elements} elements / ${r1.summary.solids} solids` : r1.error,
    },
    {
      name: "bounds",
      ok: same,
      detail: same ? JSON.stringify(r1.summary.bounds) : "roundtrip summary mismatch",
    },
  ];
  return { ok: checks.every((c) => c.ok), checks, hash: exp.hash };
}
