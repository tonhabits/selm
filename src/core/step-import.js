import { sha256Hex, stableStringify } from "./ids-lite.js";

export const STEP_IMPORT_DEFAULTS = Object.freeze({
  hashLen: 12,
  maxBytes: 2_000_000,
  maxEntities: 20_000,
  maxProducts: 500,
  maxSolids: 500,
  maxFaces: 5_000,
  stamp: "1970-01-01T00:00:00",
});

export const STEP_IMPORT_HONESTY_NOTES = Object.freeze([
  "Hanya subset STEP faceted B-rep (FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE/POLY_LOOP/CARTESIAN_POINT) — tanpa NURBS/B-rep analitik, IGES, atau assembly transform",
  "Unit panjang wajib milimeter (.MILLI.); tanpa warna/layer AP214, material/PSet, atau relasi assembly",
  "Hasil impor disimpan sebagai artifact lokal (step-import); tidak mengubah design graph/takeoff dan tidak menulis balik STEP",
]);

function resolveOpts(opts = {}) {
  const o = opts && typeof opts === "object" ? opts : {};
  const posInt = (v, fallback) => (Number.isInteger(v) && v > 0 ? v : fallback);
  const nonNegInt = (v, fallback) => (Number.isInteger(v) && v >= 0 ? v : fallback);
  return {
    hashLen: posInt(o.hashLen, STEP_IMPORT_DEFAULTS.hashLen),
    maxBytes: posInt(o.maxBytes, STEP_IMPORT_DEFAULTS.maxBytes),
    maxEntities: posInt(o.maxEntities, STEP_IMPORT_DEFAULTS.maxEntities),
    maxProducts: nonNegInt(o.maxProducts, STEP_IMPORT_DEFAULTS.maxProducts),
    maxSolids: nonNegInt(o.maxSolids, STEP_IMPORT_DEFAULTS.maxSolids),
    maxFaces: nonNegInt(o.maxFaces, STEP_IMPORT_DEFAULTS.maxFaces),
    stamp: typeof o.stamp === "string" ? o.stamp : STEP_IMPORT_DEFAULTS.stamp,
  };
}

function round6(v) {
  const n = Math.round((Number(v) || 0) * 1e6) / 1e6;
  return Object.is(n, -0) ? 0 : n;
}

function byteLength(text) {
  return new TextEncoder().encode(String(text)).length;
}

function stripComments(text) {
  let out = "";
  let i = 0;
  let inStr = false;
  while (i < text.length) {
    const ch = text[i];
    if (inStr) {
      if (ch === "'") {
        if (text[i + 1] === "'") {
          out += "''";
          i += 2;
          continue;
        }
        inStr = false;
      }
      out += ch;
      i++;
      continue;
    }
    if (ch === "'") {
      inStr = true;
      out += ch;
      i++;
      continue;
    }
    if (ch === "/" && text[i + 1] === "*") {
      const end = text.indexOf("*/", i + 2);
      if (end < 0) throw new Error("unterminated comment");
      i = end + 2;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function splitStatements(section) {
  const parts = [];
  let cur = "";
  let inStr = false;
  for (let i = 0; i < section.length; i++) {
    const ch = section[i];
    if (inStr) {
      cur += ch;
      if (ch === "'") {
        if (section[i + 1] === "'") {
          cur += section[i + 1];
          i++;
        } else {
          inStr = false;
        }
      }
      continue;
    }
    if (ch === "'") {
      inStr = true;
      cur += ch;
      continue;
    }
    if (ch === ";") {
      if (cur.trim()) parts.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (inStr) throw new Error("unterminated string");
  if (cur.trim()) throw new Error("statement without semicolon");
  return parts;
}

function parseArgList(src) {
  const len = src.length;
  let i = 0;
  const skipWs = () => {
    while (i < len && /\s/.test(src[i])) i++;
  };
  const parseSeq = (close) => {
    const list = [];
    skipWs();
    if (close && src[i] === close) {
      i++;
      return list;
    }
    for (;;) {
      list.push(parseValue());
      skipWs();
      if (close && src[i] === close) {
        i++;
        return list;
      }
      if (src[i] === ",") {
        i++;
        continue;
      }
      if (i >= len) {
        if (!close) return list;
        throw new Error("unterminated argument list");
      }
      throw new Error("unexpected token in arguments");
    }
  };
  const parseValue = () => {
    skipWs();
    if (i >= len) throw new Error("unexpected end of arguments");
    const ch = src[i];
    if (ch === "'") {
      i++;
      let s = "";
      while (i < len) {
        if (src[i] === "'") {
          if (src[i + 1] === "'") {
            s += "'";
            i += 2;
            continue;
          }
          i++;
          return s;
        }
        s += src[i++];
      }
      throw new Error("unterminated string");
    }
    if (ch === "#") {
      const m = /^#(\d+)/.exec(src.slice(i));
      if (!m) throw new Error("invalid reference");
      i += m[0].length;
      return { ref: Number(m[1]) };
    }
    if (ch === "(") {
      i++;
      return parseSeq(")");
    }
    const start = i;
    while (i < len && !/[\s,()]/.test(src[i])) i++;
    const tok = src.slice(start, i);
    if (!tok) throw new Error("empty argument");
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(tok)) {
      skipWs();
      if (src[i] === "(") {
        i++;
        return { type: tok.toUpperCase(), args: parseSeq(")") };
      }
    }
    if (tok === "$") return null;
    if (tok === "*") return "*";
    if (/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(tok)) return Number(tok);
    return tok;
  };
  const args = parseSeq(null);
  return { args, rest: src.slice(i) };
}

function parseEntityBody(body) {
  const t = body.trim();
  if (t.startsWith("(")) return { type: "COMPLEX", args: [] };
  const m = /^([A-Za-z_][A-Za-z0-9_]*)\s*\(([\s\S]*)\)$/.exec(t);
  if (!m) throw new Error("invalid entity syntax");
  const parsed = parseArgList(m[2]);
  if (parsed.rest.length) throw new Error("invalid entity syntax");
  return { type: m[1].toUpperCase(), args: parsed.args };
}

function parseSchema(headerStatements) {
  for (const st of headerStatements) {
    const m = /^FILE_SCHEMA\s*\(\s*\(\s*'((?:[^']|'')*)'/i.exec(st.trim());
    if (m) return m[1].replace(/''/g, "'");
  }
  return "";
}

export function parseStepEntities(text, opts = {}) {
  const o = resolveOpts(opts);
  if (typeof text !== "string") throw new Error("STEP text must be a string");
  const bytes = byteLength(text);
  if (bytes > o.maxBytes) throw new Error(`STEP text too large (${bytes} > ${o.maxBytes})`);
  const trimmed = text.trim();
  if (!/^ISO-10303-21\s*;/i.test(trimmed) || !/END-ISO-10303-21\s*;$/i.test(trimmed)) {
    throw new Error("not ISO-10303-21 STEP text");
  }
  const cleaned = stripComments(trimmed);
  const headerMatch = /HEADER\s*;\s*([\s\S]*?)\bENDSEC\s*;/i.exec(cleaned);
  if (!headerMatch) throw new Error("missing HEADER section");
  const afterHeader = cleaned.slice(headerMatch.index + headerMatch[0].length);
  const dataMatch = /\bDATA\s*;\s*([\s\S]*?)\bENDSEC\s*;/i.exec(afterHeader);
  if (!dataMatch) throw new Error("missing DATA section");

  const headerStatements = splitStatements(headerMatch[1]);
  const schema = parseSchema(headerStatements);
  const entities = new Map();
  for (const st of splitStatements(dataMatch[1])) {
    const m = /^#(\d+)\s*=\s*([\s\S]+)$/.exec(st.trim());
    if (!m) throw new Error("invalid entity syntax");
    const id = Number(m[1]);
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error("invalid entity id");
    if (entities.has(id)) throw new Error(`duplicate entity id #${id}`);
    if (entities.size >= o.maxEntities) throw new Error(`too many entities (max ${o.maxEntities})`);
    const body = m[2].trim();
    let parsedBody;
    try {
      parsedBody = parseEntityBody(body);
    } catch (err) {
      throw new Error(`invalid entity syntax: ${err.message}`);
    }
    const { type, args } = parsedBody;
    entities.set(id, { id, type, args, raw: `#${id} = ${body};` });
  }

  let unit = "";
  let sawMetre = false;
  for (const ent of entities.values()) {
    const matches = ent.raw.matchAll(/SI_UNIT\s*\(\s*([^,]+?)\s*,\s*\.METRE\.\s*\)/gi);
    for (const m of matches) {
      sawMetre = true;
      if (m[1].trim().toUpperCase() !== ".MILLI.") throw new Error("unsupported length unit");
      unit = "MILLI";
    }
  }
  if (!sawMetre || !unit) throw new Error("length unit missing");

  return { header: headerStatements, entities, entityCount: entities.size, schema, unit };
}

function refId(v) {
  return v && typeof v === "object" && !Array.isArray(v) && Number.isInteger(v.ref) ? v.ref : null;
}

function refList(v) {
  if (!Array.isArray(v)) return [];
  const out = [];
  for (const item of v) {
    const id = refId(item);
    if (id !== null) out.push(id);
  }
  return out;
}

function entityOf(entities, ref) {
  return ref === null || ref === undefined ? null : entities.get(ref) || null;
}

function isFormation(entity) {
  return !!entity && (entity.type === "PRODUCT_DEFINITION_FORMATION" || entity.type === "PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE");
}

function collectProductGroups(entities) {
  const products = [...entities.values()].filter((e) => e.type === "PRODUCT").sort((a, b) => a.id - b.id);
  const breps = [...entities.values()].filter((e) => e.type === "FACETED_BREP").sort((a, b) => a.id - b.id);
  const assigned = new Map();
  const assignedBrep = new Set();
  const sdrs = [...entities.values()].filter((e) => e.type === "SHAPE_DEFINITION_REPRESENTATION").sort((a, b) => a.id - b.id);
  for (const sdr of sdrs) {
    const pds = entityOf(entities, refId(sdr.args[0]));
    if (!pds || pds.type !== "PRODUCT_DEFINITION_SHAPE") continue;
    const pd = entityOf(entities, refId(pds.args[2]));
    if (!pd || pd.type !== "PRODUCT_DEFINITION") continue;
    const pdf = entityOf(entities, refId(pd.args[2]));
    if (!isFormation(pdf)) continue;
    const prod = entityOf(entities, refId(pdf.args[2]));
    if (!prod || prod.type !== "PRODUCT") continue;
    const rep = entityOf(entities, refId(sdr.args[1]));
    if (!rep || rep.type !== "ADVANCED_BREP_SHAPE_REPRESENTATION") continue;
    const refs = refList(rep.args[1]).filter((id) => entities.get(id)?.type === "FACETED_BREP" && !assignedBrep.has(id));
    if (!refs.length) continue;
    const list = assigned.get(prod.id) || [];
    for (const id of refs) {
      list.push(id);
      assignedBrep.add(id);
    }
    assigned.set(prod.id, list);
  }
  const groups = [];
  const usedIds = new Set();
  for (const prod of products) {
    const brepIds = assigned.get(prod.id) || [];
    if (!brepIds.length) continue;
    const id = typeof prod.args[0] === "string" && prod.args[0] ? prod.args[0] : `product_${groups.length + 1}`;
    const name = typeof prod.args[1] === "string" && prod.args[1] ? prod.args[1] : id;
    usedIds.add(id);
    groups.push({ id, name, brepIds });
  }
  let fallback = 1;
  for (const brep of breps) {
    if (assignedBrep.has(brep.id)) continue;
    while (usedIds.has(`product_${fallback}`)) fallback++;
    const id = `product_${fallback}`;
    usedIds.add(id);
    fallback++;
    groups.push({ id, name: id, brepIds: [brep.id] });
  }
  return groups;
}

export function importStep(text, opts = {}) {
  const o = resolveOpts(opts);
  const zeroHash = "0".repeat(o.hashLen);
  const bytes = typeof text === "string" ? byteLength(text) : 0;
  const invalid = (issues, extra = {}) => ({
    ok: false,
    products: [],
    summary: {
      ok: false,
      products: 0,
      solids: 0,
      faces: 0,
      vertices: 0,
      entities: extra.entities || 0,
      bytesLength: extra.bytesLength ?? bytes,
      schema: extra.schema || "",
      unit: extra.unit || "",
      truncated: !!extra.truncated,
      hash: zeroHash,
    },
    issues,
  });

  let parsed;
  try {
    parsed = parseStepEntities(text, o);
  } catch (err) {
    return invalid([String(err?.message || err)]);
  }

  const { entities } = parsed;
  const groups = collectProductGroups(entities);
  const products = [];
  const issues = [];
  let truncated = false;
  let solidCount = 0;
  let faceCount = 0;

  const addIssue = (msg) => {
    if (issues.length < 200) issues.push(msg);
  };

  outer: for (const group of groups) {
    if (products.length >= o.maxProducts) {
      truncated = true;
      break;
    }
    const product = { id: group.id, name: group.name, solids: [] };
    for (const brepId of group.brepIds) {
      if (solidCount >= o.maxSolids) {
        truncated = true;
        break;
      }
      const brep = entities.get(brepId);
      const shell = entityOf(entities, refId(brep?.args?.[1]));
      if (!shell || shell.type !== "CLOSED_SHELL") {
        addIssue(`FACETED_BREP #${brepId}: CLOSED_SHELL not found`);
        continue;
      }
      const faceRefs = refList(shell.args[1]);
      const vertices = [];
      const vertexMap = new Map();
      const faces = [];
      for (const faceId of faceRefs) {
        if (faceCount >= o.maxFaces) {
          truncated = true;
          break;
        }
        const face = entities.get(faceId);
        if (!face || face.type !== "ADVANCED_FACE") {
          addIssue(`face #${faceId}: ADVANCED_FACE not found`);
          continue;
        }
        const boundRefs = refList(face.args[1]);
        let loop = null;
        for (const bId of boundRefs) {
          const bound = entities.get(bId);
          if (!bound || bound.type !== "FACE_OUTER_BOUND") continue;
          const candidate = entityOf(entities, refId(bound.args[1]));
          if (candidate && candidate.type === "POLY_LOOP") {
            loop = candidate;
            break;
          }
        }
        if (!loop) {
          addIssue(`face #${faceId}: POLY_LOOP not found`);
          continue;
        }
        let pointRefs = refList(loop.args[1]);
        if (pointRefs.length > 1 && pointRefs[0] === pointRefs[pointRefs.length - 1]) {
          pointRefs = pointRefs.slice(0, -1);
        }
        const coords = [];
        let bad = false;
        for (const pId of pointRefs) {
          const pt = entities.get(pId);
          if (!pt || pt.type !== "CARTESIAN_POINT") {
            addIssue(`face #${faceId}: CARTESIAN_POINT #${pId} not found`);
            bad = true;
            break;
          }
          const c = pt.args[1];
          if (!Array.isArray(c) || c.length < 3 || !c.slice(0, 3).every((v) => typeof v === "number" && Number.isFinite(v))) {
            addIssue(`face #${faceId}: invalid CARTESIAN_POINT #${pId}`);
            bad = true;
            break;
          }
          coords.push([round6(c[0]), round6(c[1]), round6(c[2])]);
        }
        if (bad) continue;
        if (coords.length > 1) {
          const a = coords[0];
          const b = coords[coords.length - 1];
          if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2]) coords.pop();
        }
        const faceIndices = [];
        const seen = new Set();
        for (const c of coords) {
          const key = `${c[0]},${c[1]},${c[2]}`;
          let idx = vertexMap.get(key);
          if (idx === undefined) {
            idx = vertices.length;
            vertices.push(c);
            vertexMap.set(key, idx);
          }
          if (!seen.has(idx)) {
            seen.add(idx);
            faceIndices.push(idx);
          }
        }
        if (faceIndices.length < 3) {
          addIssue(`face #${faceId}: fewer than 3 unique vertices`);
          continue;
        }
        faces.push(faceIndices);
        faceCount++;
      }
      if (faces.length) {
        product.solids.push({ vertices, faces });
        solidCount++;
      } else {
        addIssue(`FACETED_BREP #${brepId}: no valid faces`);
      }
    }
    if (product.solids.length) products.push(product);
  }

  if (!products.length) {
    if (!issues.includes("no FACETED_BREP")) issues.push("no FACETED_BREP");
    return invalid(issues, {
      entities: parsed.entityCount,
      bytesLength: bytes,
      schema: parsed.schema,
      unit: parsed.unit,
      truncated,
    });
  }

  const totalSolids = products.reduce((n, p) => n + p.solids.length, 0);
  const totalFaces = products.reduce((n, p) => n + p.solids.reduce((m, s) => m + s.faces.length, 0), 0);
  const totalVertices = products.reduce((n, p) => n + p.solids.reduce((m, s) => m + s.vertices.length, 0), 0);
  const summary = {
    ok: true,
    products: products.length,
    solids: totalSolids,
    faces: totalFaces,
    vertices: totalVertices,
    entities: parsed.entityCount,
    bytesLength: bytes,
    schema: parsed.schema,
    unit: parsed.unit,
    truncated,
    hash: sha256Hex(stableStringify(products)).slice(0, o.hashLen),
  };
  return { ok: true, products, summary, issues };
}

export function stepImportSummary(products, opts = {}) {
  const o = resolveOpts(opts);
  const list = Array.isArray(products) ? products : [];
  let solids = 0;
  let faces = 0;
  let vertices = 0;
  for (const p of list) {
    for (const s of Array.isArray(p?.solids) ? p.solids : []) {
      solids++;
      faces += Array.isArray(s?.faces) ? s.faces.length : 0;
      vertices += Array.isArray(s?.vertices) ? s.vertices.length : 0;
    }
  }
  return {
    ok: Array.isArray(products) && products.length > 0,
    products: list.length,
    solids,
    faces,
    vertices,
    hash: sha256Hex(stableStringify(list)).slice(0, o.hashLen),
  };
}

function csvCell(v) {
  const s = String(v ?? "");
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function boundsOf(vertices) {
  const pts = (Array.isArray(vertices) ? vertices : []).filter(
    (v) => Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every((n) => typeof n === "number" && Number.isFinite(n))
  );
  if (!pts.length) return null;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const p of pts) {
    for (let i = 0; i < 3; i++) {
      const n = round6(p[i]);
      if (n < min[i]) min[i] = n;
      if (n > max[i]) max[i] = n;
    }
  }
  return { min, max };
}

export function stepImportToCSV(products, opts = {}) {
  const list = Array.isArray(products) ? products : [];
  const lines = ["product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max"];
  for (const p of list) {
    const solids = Array.isArray(p?.solids) ? p.solids : [];
    if (!solids.length) {
      lines.push([p?.id ?? "", p?.name ?? "", "", 0, 0, "", ""].map(csvCell).join(","));
      continue;
    }
    solids.forEach((s, idx) => {
      const verts = Array.isArray(s?.vertices) ? s.vertices : [];
      const faces = Array.isArray(s?.faces) ? s.faces : [];
      const b = boundsOf(verts);
      lines.push(
        [
          p?.id ?? "",
          p?.name ?? "",
          idx,
          verts.length,
          faces.length,
          b ? b.min.map((n) => String(round6(n))).join("|") : "",
          b ? b.max.map((n) => String(round6(n))).join("|") : "",
        ]
          .map(csvCell)
          .join(",")
      );
    });
  }
  return lines.join("\n");
}

export function validateStepImport(result, opts = {}) {
  const o = resolveOpts(opts);
  const issues = [];
  if (result && typeof result === "object" && !Array.isArray(result) && result.ok === false) {
    const errs = Array.isArray(result.issues) ? result.issues : [];
    return { ok: false, issues: errs.length ? errs.map(String) : ["step import not ok"] };
  }
  const bare = Array.isArray(result);
  const products = bare ? result : result && typeof result === "object" ? result.products : null;
  if (!Array.isArray(products)) return { ok: false, issues: ["products must be an array"] };
  const summary = !bare && result && result.summary && typeof result.summary === "object" ? result.summary : null;
  let solids = 0;
  let faces = 0;
  for (let pi = 0; pi < products.length; pi++) {
    const p = products[pi];
    if (!p || typeof p !== "object" || Array.isArray(p)) {
      issues.push(`product ${pi} must be an object`);
      continue;
    }
    if (typeof p.id !== "string") issues.push(`product ${pi} id must be a string`);
    if (typeof p.name !== "string") issues.push(`product ${pi} name must be a string`);
    if (!Array.isArray(p.solids)) {
      issues.push(`product ${pi} solids must be an array`);
      continue;
    }
    for (let si = 0; si < p.solids.length; si++) {
      solids++;
      const s = p.solids[si];
      if (!s || typeof s !== "object" || Array.isArray(s)) {
        issues.push(`product ${pi} solid ${si} must be an object`);
        continue;
      }
      const verts = s.vertices;
      if (!Array.isArray(verts) || verts.length < 3) {
        issues.push(`product ${pi} solid ${si} vertices must have at least 3 points`);
      }
      const vCount = Array.isArray(verts) ? verts.length : 0;
      if (Array.isArray(verts)) {
        verts.forEach((v, vi) => {
          if (!Array.isArray(v) || v.length !== 3 || !v.every((n) => typeof n === "number" && Number.isFinite(n))) {
            issues.push(`product ${pi} solid ${si} vertex ${vi} invalid`);
          }
        });
      }
      const fs = s.faces;
      if (!Array.isArray(fs)) {
        issues.push(`product ${pi} solid ${si} faces must be an array`);
        continue;
      }
      fs.forEach((f, fi) => {
        faces++;
        if (!Array.isArray(f) || f.length < 3) {
          issues.push(`product ${pi} solid ${si} face ${fi} must have at least 3 indices`);
          return;
        }
        for (const idx of f) {
          if (!Number.isInteger(idx) || idx < 0 || idx >= vCount) {
            issues.push(`product ${pi} solid ${si} face ${fi} index out of range`);
            break;
          }
        }
      });
    }
  }
  if (products.length > o.maxProducts) issues.push(`products ${products.length} > maxProducts ${o.maxProducts}`);
  if (solids > o.maxSolids) issues.push(`solids ${solids} > maxSolids ${o.maxSolids}`);
  if (faces > o.maxFaces) issues.push(`faces ${faces} > maxFaces ${o.maxFaces}`);
  if (summary) {
    const expected = stepImportSummary(products, o);
    const hash = summary.hash;
    if (typeof hash !== "string" || !new RegExp(`^[0-9a-f]{${o.hashLen}}$`).test(hash)) {
      issues.push(`hash must be ${o.hashLen} hex`);
    } else if (hash !== expected.hash) {
      issues.push("hash mismatch");
    }
    if (typeof summary.truncated !== "boolean") issues.push("truncated must be a boolean");
  }
  return { ok: issues.length === 0, issues };
}
