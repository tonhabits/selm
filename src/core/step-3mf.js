import { createHash } from "node:crypto";
import { modelMeshes, triangulateFaces } from "./model-export.js";

export const STEP_DEFAULTS = {
  SCHEMA: "AUTOMOTIVE_DESIGN",
  MIME: "model/step",
  FILENAME: "selm-design.step",
  UNIT: "MILLI",
};

export const TF3_DEFAULTS = {
  MIME: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
  FILENAME: "selm-design.3mf",
};

export const STEP_HONESTY_NOTES = [
  "STEP AP214 di root JS memakai faceted B-rep (polygon planar per face): tanpa B-rep analitik (NURBS/PLANE eksak), tanpa warna/layer AP214, dan tanpa import STEP.",
  "Byte STEP deterministik: timestamp header konstan (1970-01-01T00:00:00) dan urutan id mengikuti urutan elemen.",
];

export const TF3_HONESTY_NOTES = [
  "3MF memakai core spec saja: mesh + unit + build item. Tanpa materials/clusters, tanpa production extension, tanpa thumbnail.",
  "Zip ditulis store-only (tanpa kompresi) dengan waktu fisktur 1980-01-01 supaya byte deterministik antar panggilan.",
];

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function round6(v) {
  return Math.round((Number(v) || 0) * 1e6) / 1e6;
}

function stepReal(v) {
  const n = round6(v);
  return Number.isInteger(n) ? `${n}.` : String(n);
}

function stepStr(v) {
  return String(v ?? "").replace(/'/g, "''");
}

function xmlEscape(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function faceNormal(vertices, face) {
  const [i0, i1, i2] = face;
  const a = vertices[i0] || [0, 0, 0];
  const b = vertices[i1] || [0, 0, 0];
  const c = vertices[i2] || [0, 0, 0];
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  if (!(len > 0)) return [0, 0, 1];
  return [nx / len, ny / len, nz / len];
}

function refDir(normal) {
  return Math.abs(normal[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
}

/* ------------------------------------------------------------------ STEP */

export function meshToSTEP(meshes, opts = {}) {
  const { schema = STEP_DEFAULTS.SCHEMA, name = "SELM", timestamp = "1970-01-01T00:00:00", unit = STEP_DEFAULTS.UNIT } = opts;
  const lines = [];
  let nextId = 1;
  const add = (body) => {
    const id = nextId++;
    lines.push(`#${id} = ${body};`);
    return id;
  };

  const appCtx = add("APPLICATION_CONTEXT('automotive design')");
  add(`APPLICATION_PROTOCOL_DEFINITION('international standard','${stepStr(schema).toLowerCase()}',2000,#${appCtx})`);
  const prodCtx = add(`PRODUCT_CONTEXT('',#${appCtx},'mechanical')`);
  const pdCtx = add(`PRODUCT_DEFINITION_CONTEXT('part definition',#${appCtx},'design')`);
  const lengthUnit = add(`( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.${unit}.,.METRE.) )`);
  const angleUnit = add("( NAMED_UNIT(*) PLANE_ANGLE_UNIT() SI_UNIT($,.RADIAN.) )");
  const solidUnit = add("( NAMED_UNIT(*) SI_UNIT($,.STERADIAN.) SOLID_ANGLE_UNIT() )");
  const uncertainty = add(`UNCERTAINTY_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.E-07),#${lengthUnit},'distance_accuracy_value','Maximum model space distance between geometric entities at asserted cvalues')`);
  const geomCtx = add(
    `( GEOMETRIC_REPRESENTATION_CONTEXT(3) GLOBAL_UNCERTAINTY_ASSIGNED_CONTEXT((#${uncertainty})) GLOBAL_UNIT_ASSIGNED_CONTEXT((#${lengthUnit},#${angleUnit},#${solidUnit})) REPRESENTATION_CONTEXT('Context #1','3D Context with UNIT and UNCERTAINTY') )`
  );

  let solids = 0, faces = 0, vertices = 0, products = 0;
  const products_ = [];

  for (const mesh of meshes || []) {
    const meshSolids = (mesh.solids || []).filter((s) => (s.faces || []).length > 0);
    if (!meshSolids.length) continue;
    products++;
    const p = add(`PRODUCT('${stepStr(mesh.elementId || mesh.name || `p${products}`)}','${stepStr(mesh.name || "element")}','',(#${prodCtx}))`);
    const pdf = add(`PRODUCT_DEFINITION_FORMATION('','',#${p})`);
    const pd = add(`PRODUCT_DEFINITION('design','',#${pdf},#${pdCtx})`);
    const pds = add(`PRODUCT_DEFINITION_SHAPE('','',#${pd})`);
    const brepIds = [];
    let originPointId = null;
    for (const solid of meshSolids) {
      const verts = solid.vertices || [];
      if (!verts.length) continue;
      const pointIds = verts.map((v) => add(`CARTESIAN_POINT('',(${stepReal(v[0])},${stepReal(v[1])},${stepReal(v[2])}))`));
      if (originPointId === null) originPointId = pointIds[0];
      vertices += verts.length;
      const faceIds = [];
      for (const face of solid.faces || []) {
        if ((face || []).length < 3) continue;
        const normal = faceNormal(verts, face);
        const dir = add(`DIRECTION('',(${stepReal(normal[0])},${stepReal(normal[1])},${stepReal(normal[2])}))`);
        const refDir_ = refDir(normal);
        const dir2 = add(`DIRECTION('',(${stepReal(refDir_[0])},${stepReal(refDir_[1])},${stepReal(refDir_[2])}))`);
        const loopRefs = [...face, face[0]].map((i) => `#${pointIds[i] ?? pointIds[0]}`).join(",");
        const loop = add(`POLY_LOOP('',(${loopRefs}))`);
        const bound = add(`FACE_OUTER_BOUND('',#${loop},.T.)`);
        const axis = add(`AXIS2_PLACEMENT_3D('',#${pointIds[face[0]] ?? pointIds[0]},#${dir},#${dir2})`);
        const plane = add(`PLANE('',#${axis})`);
        faceIds.push(add(`ADVANCED_FACE('',(#${bound}),#${plane},.T.)`));
        faces++;
      }
      const shell = add(`CLOSED_SHELL('',(${faceIds.map((f) => `#${f}`).join(",")}))`);
      brepIds.push(add(`FACETED_BREP('',#${shell})`));
      solids++;
    }
    const axisPlacement = add(`AXIS2_PLACEMENT_3D('',#${originPointId},#${add("DIRECTION('',(0.,0.,1.))")},#${add("DIRECTION('',(1.,0.,0.))")})`);
    const rep = add(
      `ADVANCED_BREP_SHAPE_REPRESENTATION('${stepStr(mesh.name || "element")}',(${[...brepIds.map((b) => `#${b}`), `#${axisPlacement}`].join(",")}),#${geomCtx})`
    );
    add(`SHAPE_DEFINITION_REPRESENTATION(#${pds},#${rep})`);
    products_.push({ product: p, rep });
  }

  const header = [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('SELM design export'),'2;1');",
    `FILE_NAME('${STEP_DEFAULTS.FILENAME}','${stepStr(timestamp)}',('${stepStr(name)}'),('${stepStr(name)}'),'SELM','SELM','');`,
    `FILE_SCHEMA(('${schema} { 1 0 10303 214 1 1 1 1 }'));`,
    "ENDSEC;",
    "DATA;",
  ];
  const footer = ["ENDSEC;", "END-ISO-10303-21;"];
  const text = [...header, ...lines, ...footer].join("\n") + "\n";

  return { text, solids, faces, vertices, entities: lines.length, products, hash: sha12(text) };
}

/* ------------------------------------------------------------------- 3MF */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const DOS_TIME = 0;          // 00:00:00
const DOS_DATE = 0x21;       // 1980-01-01 (year 0, month 1, day 1)

export function zipStore(entries) {
  const chunks = [];
  const central = [];
  let offset = 0;
  for (const entry of entries) {
    const nameBytes = Buffer.from(entry.name, "utf8");
    const data = Buffer.from(entry.data);
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0, 6);
    local.writeUInt16LE(0, 8);           // method 0 = store
    local.writeUInt16LE(DOS_TIME, 10);
    local.writeUInt16LE(DOS_DATE, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBytes, data);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(0, 8);
    cd.writeUInt16LE(0, 10);
    cd.writeUInt16LE(DOS_TIME, 12);
    cd.writeUInt16LE(DOS_DATE, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(data.length, 20);
    cd.writeUInt32LE(data.length, 24);
    cd.writeUInt16LE(nameBytes.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBytes);

    offset += local.length + nameBytes.length + data.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...chunks, centralBuf, eocd]);
}

export function meshTo3MF(meshes, opts = {}) {
  const { unit = "millimeter", name = "SELM" } = opts;
  const objects = [];
  let vertices = 0, triangles = 0;

  for (const mesh of meshes || []) {
    const verts = [];
    const tris = [];
    for (const solid of mesh.solids || []) {
      const base = verts.length;
      for (const v of solid.vertices || []) verts.push([round6(v[0]), round6(v[1]), round6(v[2])]);
      for (const [a, b, c] of triangulateFaces(solid.vertices || [], solid.faces || [])) {
        tris.push([a + base, b + base, c + base]);
      }
    }
    if (!verts.length || !tris.length) continue;
    vertices += verts.length;
    triangles += tris.length;
    objects.push({ id: objects.length + 1, name: mesh.name || mesh.elementId || `object${objects.length + 1}`, verts, tris });
  }

  const modelXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<model unit="${xmlEscape(unit)}" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">`,
    ` <metadata name="Title">${xmlEscape(name)}</metadata>`,
    ` <metadata name="Application">SELM</metadata>`,
    " <resources>",
    ...objects.map((o) =>
      [
        `  <object id="${o.id}" type="model" name="${xmlEscape(o.name)}">`,
        "   <mesh>",
        "    <vertices>",
        ...o.verts.map((v) => `     <vertex x="${v[0]}" y="${v[1]}" z="${v[2]}" />`),
        "    </vertices>",
        "    <triangles>",
        ...o.tris.map((t) => `     <triangle v1="${t[0]}" v2="${t[1]}" v3="${t[2]}" />`),
        "    </triangles>",
        "   </mesh>",
        "  </object>",
      ].join("\n")
    ),
    " </resources>",
    " <build>",
    ...objects.map((o) => `  <item objectid="${o.id}" />`),
    " </build>",
    "</model>",
    "",
  ].join("\n");

  const contentTypes = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
    ' <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml" />',
    ` <Default Extension="model" ContentType="${TF3_DEFAULTS.MIME}" />`,
    ' <Default Extension="json" ContentType="application/json" />',
    "</Types>",
    "",
  ].join("\n");

  const rels = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
    ' <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" />',
    "</Relationships>",
    "",
  ].join("\n");

  const bytes = zipStore([
    { name: "[Content_Types].xml", data: contentTypes },
    { name: "_rels/.rels", data: rels },
    { name: "3D/3dmodel.model", data: modelXml },
    { name: "metadata.json", data: JSON.stringify({ application: "SELM", unit, objects: objects.length, vertices, triangles }) + "\n" },
  ]);

  return { bytes, objects: objects.length, vertices, triangles, hash: sha12(bytes) };
}

/* ------------------------------------------------------- design wrappers */

export function stepFromDesign(design, opts = {}) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
  const meshes = modelMeshes(design);
  const step = meshToSTEP(meshes, opts);
  return {
    ok: true,
    text: step.text,
    bytesLength: Buffer.byteLength(step.text, "utf8"),
    solids: step.solids,
    faces: step.faces,
    vertices: step.vertices,
    entities: step.entities,
    products: step.products,
    hash: step.hash,
    filename: STEP_DEFAULTS.FILENAME,
  };
}

export function tf3FromDesign(design, opts = {}) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
  const meshes = modelMeshes(design);
  const tf3 = meshTo3MF(meshes, opts);
  return {
    ok: true,
    bytes: tf3.bytes,
    bytesLength: tf3.bytes.length,
    objects: tf3.objects,
    vertices: tf3.vertices,
    triangles: tf3.triangles,
    hash: tf3.hash,
    filename: TF3_DEFAULTS.FILENAME,
  };
}

export function stepSummary(design) {
  const step = stepFromDesign(design);
  if (!step.ok) return step;
  return { ok: true, solids: step.solids, faces: step.faces, vertices: step.vertices, entities: step.entities, products: step.products, bytesLength: step.bytesLength, hash: step.hash };
}

export function tf3Summary(design) {
  const tf3 = tf3FromDesign(design);
  if (!tf3.ok) return tf3;
  return { ok: true, objects: tf3.objects, vertices: tf3.vertices, triangles: tf3.triangles, bytesLength: tf3.bytesLength, hash: tf3.hash };
}

/* ------------------------------------------------------------- validation */

export function validateStep(design) {
  const exp = stepFromDesign(design);
  if (!exp.ok) return { ok: false, error: exp.error, checks: [{ name: "export", ok: false, detail: exp.error }] };
  const meshes = modelMeshes(design).filter((m) => (m.solids || []).some((s) => (s.faces || []).length > 0));
  const meshFaces = meshes.reduce((s, m) => s + m.solids.reduce((t, so) => t + (so.faces || []).length, 0), 0);
  const meshVerts = meshes.reduce((s, m) => s + m.solids.reduce((t, so) => t + (so.vertices || []).length, 0), 0);
  const again = stepFromDesign(design);
  const checks = [
    {
      name: "structure",
      ok: exp.text.startsWith("ISO-10303-21;") && exp.text.trimEnd().endsWith("END-ISO-10303-21;") && exp.entities > 0 && exp.text.includes(".MILLI."),
      detail: `${exp.entities} entities, ${exp.bytesLength} B, hash ${exp.hash}`,
    },
    { name: "counts", ok: exp.faces === meshFaces && exp.vertices === meshVerts, detail: `faces ${exp.faces}/${meshFaces}, vertices ${exp.vertices}/${meshVerts}, solids ${exp.solids}` },
    { name: "determinism", ok: again.ok && again.hash === exp.hash && again.bytesLength === exp.bytesLength, detail: `two calls -> hash ${exp.hash}` },
  ];
  return { ok: checks.every((c) => c.ok), checks, hash: exp.hash };
}

export function validate3mf(design) {
  const exp = tf3FromDesign(design);
  if (!exp.ok) return { ok: false, error: exp.error, checks: [{ name: "export", ok: false, detail: exp.error }] };
  const again = tf3FromDesign(design);
  const magic = exp.bytes[0] === 0x50 && exp.bytes[1] === 0x4b && exp.bytes[2] === 0x03 && exp.bytes[3] === 0x04;
  const zipText = exp.bytes.toString("latin1");
  const hasEntries = ["[Content_Types].xml", "_rels/.rels", "3D/3dmodel.model"].every((n) => zipText.includes(n));
  const xml = exp.bytes.toString("utf8");
  const checks = [
    { name: "structure", ok: magic && hasEntries && xml.includes('unit="millimeter"'), detail: `${exp.bytesLength} B, hash ${exp.hash}` },
    {
      name: "counts",
      ok: exp.objects > 0 && (xml.match(/<object /g) || []).length === exp.objects && (xml.match(/<vertex /g) || []).length === exp.vertices && (xml.match(/<triangle /g) || []).length === exp.triangles,
      detail: `${exp.objects} objects, ${exp.vertices} vertices, ${exp.triangles} triangles`,
    },
    { name: "determinism", ok: again.ok && again.hash === exp.hash && again.bytesLength === exp.bytesLength, detail: `two calls -> hash ${exp.hash}` },
  ];
  return { ok: checks.every((c) => c.ok), checks, hash: exp.hash };
}
