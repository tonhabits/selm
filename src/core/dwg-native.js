import { createHash } from "node:crypto";
import { solidsBounds } from "./solids.js";
import { designToDwgBytes, dwgBytesToDesign } from "../../deterministic/src/core/formats.js";

export const DWG_DEFAULTS = { VERSION: "AC1032", MIME: "image/vnd.dwg", FILENAME: "selm-design.dwg" };

export const DWG_HONESTY_NOTES = [
  "DWG native memakai engine deterministic (@node-projects/acad-ts + @mlightcad/libredwg-web) yang sudah ada di deterministic/; root tidak menambah dependency baru.",
  "Bukan pengganti AutoCAD/BricsCAD: tanpa AutoLISP/ObjectARX/.NET/VBA, dynamic block, annotasi lengkap, atau edit DWG in-place.",
  "Byte dan hash DWG stabil untuk design yang sama (timestamp/GUID dinormalisasi; metadata tanpa createdAt/updatedAt/nama design); geometri/id/layer/material berbeda tetap menghasilkan byte berbeda.",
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

export function dwgFromDesign(design) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
  try {
    const bytes = toU8(designToDwgBytes(design));
    const header = Buffer.from(bytes).subarray(0, 6).toString("latin1");
    return {
      ok: true,
      bytes,
      bytesLength: bytes.length,
      version: header,
      header,
      elements: elements.length,
      solids: elements.reduce((s, e) => s + (e.solids?.length || 0), 0),
      hash: sha12(bytes),
    };
  } catch (e) {
    return { ok: false, error: String(e?.message || e) };
  }
}

export function designFromDwg(input, opts = {}) {
  const u8 = toU8(input);
  if (!u8 || u8.length < 6) return { ok: false, error: "Unsupported DWG file" };
  const header = Buffer.from(u8).subarray(0, 6).toString("latin1");
  if (!/^AC\d{4}$/.test(header)) return { ok: false, error: "Unsupported DWG file" };
  try {
    const design = dwgBytesToDesign(u8, opts);
    if (!design || !Array.isArray(design.elements)) return { ok: false, error: "Unsupported DWG file" };
    return { ok: true, design, summary: summarize(design) };
  } catch {
    return { ok: false, error: "Unsupported DWG file" };
  }
}

export function dwgSummary(input) {
  const u8 = toU8(input);
  const res = designFromDwg(u8);
  if (!res.ok) return res;
  return {
    ok: true,
    ...res.summary,
    header: Buffer.from(u8).subarray(0, 6).toString("latin1"),
    bytesLength: u8.length,
  };
}

export function validateDwg(design) {
  const exp = dwgFromDesign(design);
  if (!exp.ok) {
    return { ok: false, checks: [{ name: "export", ok: false, detail: exp.error }] };
  }
  const r1 = designFromDwg(exp.bytes);
  const r2 = designFromDwg(exp.bytes);
  const same = r1.ok && r2.ok && JSON.stringify(r1.summary) === JSON.stringify(r2.summary);
  const checks = [
    { name: "export", ok: exp.header === "AC1032" && exp.bytesLength > 0, detail: `${exp.bytesLength} B, header ${exp.header}` },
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
