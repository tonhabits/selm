import { createHash } from "node:crypto";
import { modelMeshes } from "./model-export.js";
import { buildTakeoff } from "./takeoff.js";

export const PDF_DEFAULTS = {
  VERSION: "%PDF-1.4",
  MIME: "application/pdf",
  FILENAME: "selm-design.pdf",
  SHEET: "A3",
  PAGES: ["index", "plan"],
};

export const PAGE_KEYS = [
  "index",
  "plan",
  "elev-front",
  "elev-right",
  "elev-back",
  "elev-left",
  "section-a",
  "section-b",
];

export const PDF_HONESTY_NOTES = [
  "PDF JS adalah lembar garis skematik (wireframe) deterministik, bukan paritas visual pdf.rs (Rust tetap punya axon, warna/hatch, dimensi otomatis, dan lembar lengkap).",
  "Tanpa raster/bayangan, tanpa isi solid berwarna, tanpa hatch/linetype, tanpa dimensi otomatis, tanpa PDF/A atau tanda tangan digital; font hanya Helvetica base-14 (F1/F2, tanpa embed).",
  "Footprint denah memakai bbox mesh per elemen ber-geometri, bukan potongan dinding offset; label digambar sebagai teks di centroid dan elemen tanpa geometri (label) tidak punya mesh.",
];

const SHEETS = {
  A4: [841.89, 595.28],
  A3: [1190.55, 841.89],
  A2: [1683.78, 1190.55],
};

const PAGE_META = {
  index: { code: "A-001", title: "DRAWING INDEX" },
  plan: { code: "A-101", title: "FLOOR PLAN" },
  "elev-front": { code: "A-201", title: "ELEVATION FRONT" },
  "elev-right": { code: "A-202", title: "ELEVATION RIGHT" },
  "elev-back": { code: "A-203", title: "ELEVATION BACK" },
  "elev-left": { code: "A-204", title: "ELEVATION LEFT" },
  "section-a": { code: "A-301", title: "SECTION A-A" },
  "section-b": { code: "A-302", title: "SECTION B-B" },
};

const HASH_TOKEN = "__PDF_HASH__";

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function fmt(n) {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  return (Object.is(v, -0) ? 0 : v).toFixed(2);
}

function pdfEsc(s) {
  return String(s ?? "")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function resolveOptions(opts = {}) {
  const sheetRaw = opts.sheet === undefined || opts.sheet === null ? PDF_DEFAULTS.SHEET : String(opts.sheet).toUpperCase();
  if (!SHEETS[sheetRaw]) return { ok: false, error: `Unknown sheet: ${opts.sheet}` };
  let list;
  if (opts.pages === undefined || opts.pages === null) list = [...PDF_DEFAULTS.PAGES];
  else if (Array.isArray(opts.pages)) list = opts.pages.map((p) => String(p).trim()).filter(Boolean);
  else if (typeof opts.pages === "string") list = opts.pages.split(",").map((p) => p.trim()).filter(Boolean);
  else list = [String(opts.pages).trim()].filter(Boolean);
  if (!list.length) return { ok: false, error: "Unknown page key: " };
  for (const key of list) {
    if (!PAGE_META[key]) return { ok: false, error: `Unknown page key: ${key}` };
  }
  const [width, height] = SHEETS[sheetRaw];
  return { ok: true, sheet: sheetRaw, pages: list, width, height };
}

export function pdfPagesFor(design, opts = {}) {
  if (!design || !Array.isArray(design.elements) || !design.elements.length) {
    return { ok: false, error: "No elements in design" };
  }
  const o = resolveOptions(opts);
  if (!o.ok) return o;
  return {
    ok: true,
    sheet: o.sheet,
    width: o.width,
    height: o.height,
    pages: o.pages.map((key) => ({ key, code: PAGE_META[key].code, title: PAGE_META[key].title, paper: o.sheet })),
  };
}

function buildContext(design, opt) {
  const meshes = modelMeshes(design);
  const meshById = new Map(meshes.map((m) => [m.elementId, m]));
  const layerCounts = new Map();
  const elements = [];
  let solidCount = 0;
  for (let i = 0; i < design.elements.length; i++) {
    const el = design.elements[i];
    const mesh = meshById.get(el.id) || meshes[i] || {};
    const layer = el.layer || mesh.layer || "0";
    layerCounts.set(layer, (layerCounts.get(layer) || 0) + 1);
    const solidList = el.solids || mesh.solids || [];
    solidCount += solidList.length;
    let min = [Infinity, Infinity, Infinity];
    let max = [-Infinity, -Infinity, -Infinity];
    let hasGeom = false;
    for (const solid of solidList) {
      for (const v of solid.vertices || []) {
        const x = Number(v[0]) || 0;
        const y = Number(v[1]) || 0;
        const z = Number(v[2]) || 0;
        hasGeom = true;
        if (x < min[0]) min[0] = x;
        if (y < min[1]) min[1] = y;
        if (z < min[2]) min[2] = z;
        if (x > max[0]) max[0] = x;
        if (y > max[1]) max[1] = y;
        if (z > max[2]) max[2] = z;
      }
    }
    const params = el.params || {};
    const px = Number(params.x);
    const py = Number(params.y);
    elements.push({
      id: el.id,
      type: el.type,
      name: el.name || el.id,
      layer,
      labelText: String(params.text ?? params.label ?? el.name ?? el.id),
      labelX: Number.isFinite(px) ? px : null,
      labelY: Number.isFinite(py) ? py : null,
      hasGeom,
      bbox: hasGeom ? { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] } : null,
    });
  }
  const geom = elements.filter((e) => e.hasGeom);
  let bounds;
  if (geom.length) {
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    for (const e of geom) {
      for (let k = 0; k < 3; k++) {
        if (e.bbox.min[k] < min[k]) min[k] = e.bbox.min[k];
        if (e.bbox.max[k] > max[k]) max[k] = e.bbox.max[k];
      }
    }
    bounds = { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] };
  } else {
    bounds = { min: [0, 0, 0], max: [1000, 1000, 1000], w: 1000, d: 1000, h: 1000 };
  }
  const takeoff = buildTakeoff(design);
  const area = Number(takeoff?.quantities?.floorAreaM2) || 0;
  const usableW = opt.width - 88;
  const usableH = opt.height - 220;
  const planScale = Math.min(usableW / Math.max(bounds.w, 1), usableH / Math.max(bounds.d, 1));
  return {
    opt,
    elements,
    geom,
    labels: elements.filter((e) => e.type === "label" || e.labelText),
    layers: [...layerCounts.keys()],
    layerCounts,
    elems: design.elements.length,
    solids: solidCount,
    area,
    bounds,
    planScale,
    scaleN: Math.max(1, Math.round(1 / Math.max(planScale, 1e-6))),
  };
}

function makeCanvas(width, height) {
  const cmds = ["q", "0.6 w"];
  const text = (x, y, str, size = 10, bold = false) => {
    cmds.push(`BT /${bold ? "F2" : "F1"} ${fmt(size)} Tf ${fmt(x)} ${fmt(height - y)} Td (${pdfEsc(str)}) Tj ET`);
  };
  const line = (x1, y1, x2, y2) => {
    cmds.push(`${fmt(x1)} ${fmt(height - y1)} m ${fmt(x2)} ${fmt(height - y2)} l S`);
  };
  const rect = (x, y, w, h) => {
    cmds.push(`${fmt(x)} ${fmt(height - y - h)} ${fmt(w)} ${fmt(h)} re S`);
  };
  return {
    width,
    height,
    line,
    rect,
    text,
    stream() {
      return `${[...cmds, "Q"].join("\n")}\n`;
    },
  };
}

function project(ctx, uMin, uMax, vMin, vMax) {
  const ux0 = 44;
  const uy0 = 44;
  const uw = ctx.opt.width - 88;
  const uh = ctx.opt.height - 220;
  const sc = Math.min(uw / Math.max(uMax - uMin, 1), uh / Math.max(vMax - vMin, 1));
  const offX = (uw - (uMax - uMin) * sc) / 2;
  const offY = (uh - (vMax - vMin) * sc) / 2;
  return {
    sc,
    X: (u) => ux0 + offX + (u - uMin) * sc,
    YTop: (v) => uy0 + offY + (vMax - v) * sc,
  };
}

function drawFrame(canvas, opt) {
  canvas.rect(28, 28, opt.width - 56, opt.height - 172);
}

function drawTitleBlock(canvas, ctx, page, pageNo, pageTotal, hashToken) {
  const { width, height } = canvas;
  const x = 28;
  const y = height - 132;
  const w = width - 56;
  canvas.rect(x, y, w, 104);
  canvas.line(x, y + 34, x + w, y + 34);
  canvas.text(x + 10, y + 22, `SHEET: ${page.title}`, 11, true);
  canvas.text(x + 10, y + 48, `rev v1   scale 1:${ctx.scaleN}   page ${pageNo}/${pageTotal}`, 9);
  canvas.text(x + 10, y + 64, `units mm   north up   hash ${hashToken}`, 9);
  canvas.text(x + 10, y + 80, `elems ${ctx.elems} / layers ${ctx.layers.length} / solids ${ctx.solids} / area ${ctx.area.toFixed(1)} m2`, 9);
  canvas.text(x + 10, y + 96, `${page.code} ${page.title}  |  SELM JS PDF`, 8);
}

function drawIndex(canvas, ctx, page) {
  const { width } = canvas;
  drawFrame(canvas, ctx.opt);
  canvas.text(48, 64, "DRAWING INDEX", 20, true);
  canvas.text(48, 84, `SELM JS PDF  |  sheet ${ctx.opt.sheet}  |  rev v1`, 9);
  const colSheet = 52;
  const colTitle = 152;
  const colPaper = Math.max(colTitle + 330, width - 240);
  const colPage = Math.max(colPaper + 90, width - 130);
  const headerY = 126;
  canvas.text(colSheet, headerY, "SHEET", 9, true);
  canvas.text(colTitle, headerY, "TITLE", 9, true);
  canvas.text(colPaper, headerY, "PAPER", 9, true);
  canvas.text(colPage, headerY, "PAGE", 9, true);
  canvas.line(48, headerY + 8, width - 48, headerY + 8);
  for (let i = 0; i < PAGE_KEYS.length; i++) {
    const key = PAGE_KEYS[i];
    const meta = PAGE_META[key];
    const rowY = headerY + 28 + i * 20;
    canvas.text(colSheet, rowY, meta.code, 9);
    canvas.text(colTitle, rowY, meta.title, 9);
    canvas.text(colPaper, rowY, ctx.opt.sheet, 9);
    canvas.text(colPage, rowY, `${i + 1}/${PAGE_KEYS.length}`, 9);
  }
  const legendY = headerY + 28 + PAGE_KEYS.length * 20 + 22;
  canvas.text(48, legendY, "LEGEND", 12, true);
  const layers = ctx.layers;
  const colW = Math.min(240, (width - 112) / 3);
  for (let i = 0; i < layers.length; i++) {
    const layer = layers[i];
    const col = i % 3;
    const row = Math.floor(i / 3);
    const lx = 52 + col * colW;
    const ly = legendY + 24 + row * 22;
    canvas.rect(lx, ly - 2, 18, 10);
    canvas.text(lx + 26, ly + 7, `${layer} ${ctx.layerCounts.get(layer) || 0}`, 9);
  }
  canvas.text(48, legendY + 24 + Math.ceil(Math.max(layers.length, 1) / 3) * 22 + 16, "10 halaman standar: index, plan, elev-front/right/back/left, section-a/b.", 8);
  canvas.text(48, legendY + 24 + Math.ceil(Math.max(layers.length, 1) / 3) * 22 + 32, "Lembar garis skematik deterministik - bukan paritas visual pdf.rs.", 8);
  void page;
}

function drawPlan(canvas, ctx, page) {
  drawFrame(canvas, ctx.opt);
  canvas.text(48, 58, `${page.code} ${page.title}`, 14, true);
  const b = ctx.bounds;
  const p = project(ctx, b.min[0], b.max[0], b.min[1], b.max[1]);
  for (const e of ctx.geom) {
    const x = p.X(e.bbox.min[0]);
    const y = p.YTop(e.bbox.max[1]);
    canvas.rect(x, y, (e.bbox.max[0] - e.bbox.min[0]) * p.sc, (e.bbox.max[1] - e.bbox.min[1]) * p.sc);
  }
  for (const e of ctx.elements) {
    if (e.type !== "label" && e.hasGeom) continue;
    if (e.labelX === null || e.labelY === null) continue;
    canvas.text(p.X(e.labelX), p.YTop(e.labelY), e.labelText, 9);
  }
  const nx = ctx.opt.width - 82;
  const ny = 76;
  canvas.line(nx, ny + 26, nx, ny);
  canvas.line(nx, ny, nx - 5, ny + 8);
  canvas.line(nx, ny, nx + 5, ny + 8);
  canvas.text(nx - 20, ny + 42, "north up", 9);
  canvas.text(48, ctx.opt.height - 154, "Footprint = bbox mesh per elemen ber-geometri; label di centroid; north up.", 8);
}

function drawElevation(canvas, ctx, page) {
  drawFrame(canvas, ctx.opt);
  canvas.text(48, 58, `${page.code} ${page.title}`, 14, true);
  const b = ctx.bounds;
  let uMin;
  let uMax;
  let transform;
  if (page.key === "elev-front") {
    uMin = b.min[0];
    uMax = b.max[0];
    transform = (v) => v[0];
  } else if (page.key === "elev-right") {
    uMin = b.min[1];
    uMax = b.max[1];
    transform = (v) => v[1];
  } else if (page.key === "elev-back") {
    uMin = -b.max[0];
    uMax = -b.min[0];
    transform = (v) => -v[0];
  } else {
    uMin = -b.max[1];
    uMax = -b.min[1];
    transform = (v) => -v[1];
  }
  const p = project(ctx, uMin, uMax, b.min[2], b.max[2]);
  for (const e of ctx.geom) {
    const uA = transform(e.bbox.min);
    const uB = transform(e.bbox.max);
    const lo = Math.min(uA, uB);
    const hi = Math.max(uA, uB);
    const x = p.X(lo);
    const y = p.YTop(e.bbox.max[2]);
    canvas.rect(x, y, (hi - lo) * p.sc, (e.bbox.max[2] - e.bbox.min[2]) * p.sc);
  }
  canvas.text(48, ctx.opt.height - 154, `Proyeksi ${page.key.includes("front") || page.key.includes("back") ? "XZ" : "YZ"} dari bbox mesh.`, 8);
}

function drawSection(canvas, ctx, page) {
  drawFrame(canvas, ctx.opt);
  canvas.text(48, 58, `${page.code} ${page.title}`, 14, true);
  const b = ctx.bounds;
  if (page.key === "section-a") {
    const p = project(ctx, b.min[0], b.max[0], b.min[2], b.max[2]);
    for (const e of ctx.geom) {
      const x = p.X(e.bbox.min[0]);
      const y = p.YTop(e.bbox.max[2]);
      canvas.rect(x, y, (e.bbox.max[0] - e.bbox.min[0]) * p.sc, (e.bbox.max[2] - e.bbox.min[2]) * p.sc);
    }
    const midZ = (b.min[2] + b.max[2]) / 2;
    const y = p.YTop(midZ);
    canvas.line(44, y, ctx.opt.width - 44, y);
    canvas.text(48, y - 6, `SECTION A-A  cut z ${fmt(midZ)} mm`, 9, true);
  } else {
    const p = project(ctx, b.min[0], b.max[0], b.min[1], b.max[1]);
    for (const e of ctx.geom) {
      const x = p.X(e.bbox.min[0]);
      const y = p.YTop(e.bbox.max[1]);
      canvas.rect(x, y, (e.bbox.max[0] - e.bbox.min[0]) * p.sc, (e.bbox.max[1] - e.bbox.min[1]) * p.sc);
    }
    const midY = (b.min[1] + b.max[1]) / 2;
    const y = p.YTop(midY);
    canvas.line(44, y, ctx.opt.width - 44, y);
    canvas.text(48, y - 6, `SECTION B-B  cut y ${fmt(midY)} mm`, 9, true);
  }
  canvas.text(48, ctx.opt.height - 154, "Garis potong horizontal pada tengah sumbu Z (A-A) / tengah bentang pendek (B-B).", 8);
}

function buildPageStream(ctx, page, pageNo, pageTotal, hashToken) {
  const canvas = makeCanvas(ctx.opt.width, ctx.opt.height);
  if (page.key === "index") drawIndex(canvas, ctx, page);
  else if (page.key === "plan") drawPlan(canvas, ctx, page);
  else if (page.key.startsWith("elev-")) drawElevation(canvas, ctx, page);
  else drawSection(canvas, ctx, page);
  drawTitleBlock(canvas, ctx, page, pageNo, pageTotal, hashToken);
  return canvas.stream();
}

function buildPdf(streams, width, height) {
  const numPages = streams.length;
  const pageIds = [];
  const contentIds = [];
  let next = 5;
  for (let i = 0; i < numPages; i++) {
    pageIds.push(next++);
    contentIds.push(next++);
  }
  const infoId = next++;
  const objects = new Map();
  objects.set(1, "<< /Type /Catalog /Pages 2 0 R >>");
  objects.set(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${numPages} >>`);
  objects.set(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");
  objects.set(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>");
  for (let i = 0; i < numPages; i++) {
    objects.set(pageIds[i], `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentIds[i]} 0 R >>`);
    objects.set(contentIds[i], `<< /Length ${Buffer.byteLength(streams[i], "utf8")} >>\nstream\n${streams[i]}endstream`);
  }
  objects.set(infoId, "<< /Producer (SELM JS PDF) /Title (SELM design) >>");
  let out = `${PDF_DEFAULTS.VERSION}\n`;
  const offsets = new Array(next);
  for (let id = 1; id < next; id++) {
    offsets[id] = Buffer.byteLength(out, "utf8");
    out += `${id} 0 obj\n${objects.get(id)}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(out, "utf8");
  out += `xref\n0 ${next}\n0000000000 65535 f \n`;
  for (let id = 1; id < next; id++) out += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  out += `trailer\n<< /Size ${next} /Root 1 0 R /Info ${infoId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  return Buffer.from(out, "utf8");
}

export function designToPDF(design, opts = {}) {
  if (!design || !Array.isArray(design.elements) || !design.elements.length) {
    return { ok: false, error: "No elements in design" };
  }
  const o = resolveOptions(opts);
  if (!o.ok) return o;
  const ctx = buildContext(design, o);
  const pageDefs = o.pages.map((key) => ({ key, ...PAGE_META[key] }));
  const drafts = pageDefs.map((page, i) => buildPageStream(ctx, page, i + 1, pageDefs.length, HASH_TOKEN));
  const contentHash = sha12(drafts.join("\n"));
  const streams = drafts.map((s) => s.replaceAll(HASH_TOKEN, contentHash));
  const bytes = buildPdf(streams, o.width, o.height);
  const hash = sha12(bytes);
  return {
    ok: true,
    bytes,
    bytesLength: bytes.length,
    pages: pageDefs.length,
    pageKeys: [...o.pages],
    sheet: o.sheet,
    hash,
    filename: PDF_DEFAULTS.FILENAME,
  };
}

export function pdfSummary(design, opts = {}) {
  const pdf = designToPDF(design, opts);
  if (!pdf.ok) return pdf;
  return {
    ok: true,
    pages: pdf.pages,
    bytesLength: pdf.bytesLength,
    hash: pdf.hash,
    sheet: pdf.sheet,
    pageKeys: pdf.pageKeys,
  };
}

export function validatePdf(design, opts = {}) {
  const pdf = designToPDF(design, opts);
  if (!pdf.ok) {
    return { ok: false, error: pdf.error, checks: [{ name: "export", ok: false, detail: pdf.error }] };
  }
  const text = pdf.bytes.toString("latin1");
  const sizeMatch = text.match(/\/Size\s+(\d+)/);
  const objectCount = (text.match(/^\d+ 0 obj$/gm) || []).length;
  const structureOk = text.startsWith(PDF_DEFAULTS.VERSION) && text.trimEnd().endsWith("%%EOF") && Boolean(sizeMatch) && Number(sizeMatch[1]) === objectCount + 1;
  const pageCount = (text.match(/\/Type \/Page\b/g) || []).length;
  const pagesOk = pageCount === pdf.pages;
  const again = designToPDF(design, opts);
  const determinismOk = again.ok && again.hash === pdf.hash && again.bytesLength === pdf.bytesLength;
  const checks = [
    { name: "structure", ok: structureOk, detail: `${PDF_DEFAULTS.VERSION}..%%EOF, /Size ${sizeMatch ? sizeMatch[1] : "?"} = ${objectCount} obj + 1` },
    { name: "pages", ok: pagesOk, detail: `${pageCount}/${pdf.pages} /Type /Page` },
    { name: "determinism", ok: determinismOk, detail: `hash ${pdf.hash}${determinismOk ? " identik" : " berubah"}` },
  ];
  return { ok: checks.every((c) => c.ok), checks, hash: pdf.hash };
}
