import { createHash } from "node:crypto";
import { designToSolids } from "./design-graph.js";
import { resolveMaterial } from "./materials.js";
import { designBounds, designLooseGeometry, looseMeshOf } from "./loose-geometry.js";
import { validateLooseMesh } from "./geometry-kernel.js";

export const MODEL_FORMATS = ["glb", "obj", "stl", "ifc", "step", "3mf", "pdf"];
export const MODEL_CONTENT_TYPES = {
  glb: "model/gltf-binary",
  obj: "text/plain; charset=utf-8",
  mtl: "text/plain; charset=utf-8",
  stl: "model/stl",
  ifc: "application/x-step",
  step: "model/step",
  "3mf": "application/vnd.ms-package.3dmanufacturing-3dmodel+xml",
  pdf: "application/pdf",
};

export const MODEL_HONESTY_NOTES = [
  "GLB tanpa NORMAL/TEXCOORD/tekstur — warna rata dari material design, viewer melakukan flat shading.",
  "IFC hanya IfcBuildingElementProxy + IfcFacetedBrep; opsi psets=true menambah Pset_SELMCommon + IfcRelDefinesByProperties per elemen (belum klasifikasi IfcWall/IfcSlab, belum validasi buildingSMART).",
  "STL tidak menyimpan satuan; konvensi SELM = mm. STEP AP214 dan 3MF ada di JS lewat src/core/step-3mf.js (faceted B-rep, core spec 3MF; tanpa B-rep analitik, tanpa STEP import, tanpa material/cluster 3MF). PDF JS ada lewat src/core/pdf-js.js: lembar garis skematik deterministik (wireframe), bukan paritas visual pdf.rs (tanpa axon/raster/bayangan/hatch/dimensi otomatis, font base-14 saja).",
];

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

function round6(v) {
  return Math.round(v * 1e6) / 1e6;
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

function srgbColor(hex) {
  return hexToRgb(hex).map((v) => round4(v / 255));
}

function elementMaterial(design, el) {
  const resolved = resolveMaterial(design, el.material);
  return { name: el.material || resolved.name || "default", color: resolved.color, opacity: resolved.opacity ?? 1, roughness: resolved.roughness ?? 0.8 };
}

export function modelMeshes(design) {
  const out = [];
  for (const el of design?.elements || []) {
    const mat = elementMaterial(design, el);
    const solids = (el.solids || []).map((solid) => ({
      vertices: solid.vertices.map((v) => [Number(v[0]) || 0, Number(v[1]) || 0, Number(v[2]) || 0]),
      faces: solid.faces.map((f) => f.slice()),
    }));
    if (el.type === "mesh") {
      const mesh = looseMeshOf(el);
      if (mesh) {
        const v = validateLooseMesh(mesh);
        const structural = v.issues.some((i) => ["invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range"].includes(i));
        if (!structural && mesh.vertices.length && mesh.faces.length) {
          solids.push({
            vertices: mesh.vertices.map((p) => [Number(p[0]) || 0, Number(p[1]) || 0, Number(p[2]) || 0]),
            faces: mesh.faces.map((f) => f.slice()),
          });
        }
      }
    }
    const vertices = [];
    const faces = [];
    for (const solid of solids) {
      const base = vertices.length;
      for (const v of solid.vertices) vertices.push(v);
      for (const f of solid.faces) faces.push(f.map((i) => i + base));
    }
    out.push({
      elementId: el.id,
      name: el.name || el.id,
      type: el.type,
      layer: el.layer || "0",
      material: mat.name,
      color: mat.color,
      opacity: mat.opacity,
      roughness: mat.roughness,
      vertices,
      faces,
      solids,
    });
  }
  return out;
}

export function meshTriangles(mesh) {
  return (mesh.faces || []).reduce((s, f) => s + Math.max(0, f.length - 2), 0);
}

function summaryHash(summary) {
  const stable = {
    elements: summary.elements,
    meshes: summary.meshes,
    vertices: summary.vertices,
    faces: summary.faces,
    triangles: summary.triangles,
    bounds: summary.bounds,
    loose: summary.loose,
    layers: summary.layers,
    materials: summary.materials,
    trisByMaterial: summary.trisByMaterial,
    trisByLayer: summary.trisByLayer,
  };
  return sha12(JSON.stringify(stable));
}

export function exportSummary(design) {
  const elements = design?.elements || [];
  const meshes = modelMeshes(design);
  const trisByMaterial = {};
  const trisByLayer = {};
  const layers = new Set();
  const materials = new Set();
  let solidCount = 0;
  for (const m of meshes) {
    const solidList = m.solids || [];
    solidCount += solidList.length;
    for (const solid of solidList) {
      const t = triangulateFaces(solid.vertices, solid.faces).length;
      trisByMaterial[m.material] = (trisByMaterial[m.material] || 0) + t;
      trisByLayer[m.layer] = (trisByLayer[m.layer] || 0) + t;
    }
    if (solidList.length) {
      layers.add(m.layer);
      materials.add(m.material);
    }
  }
  const b = designBounds(design);
  const bounds = {
    min: b.min.map((v) => Math.round(v)),
    max: b.max.map((v) => Math.round(v)),
    w: Math.round(b.w),
    d: Math.round(b.d),
    h: Math.round(b.h),
  };
  const loose = designLooseGeometry(design).summary;
  const summary = {
    elements: elements.length,
    meshes: solidCount,
    vertices: meshes.reduce((s, m) => s + m.vertices.length, 0),
    faces: meshes.reduce((s, m) => s + m.faces.length, 0),
    triangles: meshes.reduce((s, m) => s + meshTriangles(m), 0),
    bounds,
    loose: {
      elements: loose.elements,
      points: loose.points,
      polylines: loose.polylines,
      openPolylines: loose.openPolylines,
      closedPolylines: loose.closedPolylines,
      meshes: loose.meshes,
      closedMeshes: loose.closedMeshes,
      openShells: loose.openShells,
      nonManifoldEdges: loose.nonManifoldEdges,
      invalid: loose.invalid,
      hash: loose.hash,
    },
    layers: [...layers],
    materials: [...materials],
    trisByMaterial,
    trisByLayer,
    formats: [...MODEL_FORMATS],
  };
  summary.hash = summaryHash(summary);
  return summary;
}

export function triangulateFaces(vertices, faces) {
  const tris = [];
  for (const face of faces) {
    for (let i = 1; i < face.length - 1; i++) tris.push([face[0], face[i], face[i + 1]]);
  }
  return tris;
}

function normalOf(a, b, c) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  const len = Math.hypot(nx, ny, nz);
  if (!(len > 0)) return [0, 0, 0];
  return [nx / len, ny / len, nz / len];
}

export function meshToGLB(meshes, { scale = 0.001, design = null } = {}) {
  const groups = meshes.map((m) => ({
    elementId: m.elementId,
    name: m.name,
    solids: (m.solids || []).map((so) => ({ ...so, material: m.material, color: m.color, opacity: m.opacity, roughness: m.roughness })),
  }));
  const materialOrder = [];
  const materialIndex = new Map();
  for (const m of meshes) {
    if (!(m.solids || []).length) continue;
    if (!materialIndex.has(m.material)) {
      materialIndex.set(m.material, materialOrder.length);
      materialOrder.push(m);
    }
  }
  const materials = materialOrder.map((m) => ({
    name: m.material,
    pbrMetallicRoughness: {
      baseColorFactor: linearColor(m.color, m.opacity ?? 1),
      metallicFactor: 0,
      roughnessFactor: round4(m.roughness ?? 0.8),
    },
    doubleSided: true,
  }));
  const binParts = [];
  let byteOffset = 0;
  const bufferViews = [];
  const accessors = [];
  const gltfMeshes = [];
  const nodes = [];
  let primitives = 0;
  let triangles = 0;

  for (let gi = 0; gi < groups.length; gi++) {
    const g = groups[gi];
    const prims = [];
    for (const solid of g.solids) {
      const pos = new Float32Array(solid.vertices.length * 3);
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      solid.vertices.forEach((v, i) => {
        for (let k = 0; k < 3; k++) {
          const val = v[k] * scale;
          pos[i * 3 + k] = val;
          if (val < min[k]) min[k] = val;
          if (val > max[k]) max[k] = val;
        }
      });
      const tris = triangulateFaces(solid.vertices, solid.faces);
      const idx = new Uint32Array(tris.length * 3);
      tris.forEach((t, i) => { idx[i * 3] = t[0]; idx[i * 3 + 1] = t[1]; idx[i * 3 + 2] = t[2]; });
      const posBytes = Buffer.from(pos.buffer, pos.byteOffset, pos.byteLength);
      const idxBytes = Buffer.from(idx.buffer, idx.byteOffset, idx.byteLength);
      const posView = bufferViews.length;
      bufferViews.push({ buffer: 0, byteOffset, byteLength: posBytes.length, target: 34962 });
      binParts.push(posBytes);
      byteOffset += posBytes.length;
      const idxView = bufferViews.length;
      bufferViews.push({ buffer: 0, byteOffset, byteLength: idxBytes.length, target: 34963 });
      binParts.push(idxBytes);
      byteOffset += idxBytes.length;
      const posAcc = accessors.length;
      accessors.push({
        bufferView: posView, componentType: 5126, count: solid.vertices.length, type: "VEC3",
        min: min.map(round6), max: max.map(round6),
      });
      const idxAcc = accessors.length;
      accessors.push({ bufferView: idxView, componentType: 5125, count: idx.length, type: "SCALAR" });
      prims.push({
        attributes: { POSITION: posAcc },
        indices: idxAcc,
        material: materialIndex.get(solid.material),
        mode: 4,
      });
      primitives++;
      triangles += tris.length;
    }
    gltfMeshes.push({ name: g.name, primitives: prims });
    nodes.push({ name: g.name, mesh: gi });
  }

  const binBuf = Buffer.concat(binParts);
  const binPad = (4 - (binBuf.length % 4)) % 4;
  const binChunk = binPad ? Buffer.concat([binBuf, Buffer.alloc(binPad)]) : binBuf;

  const gltf = {
    asset: { version: "2.0", generator: "SELM JS model-export" },
    scene: 0,
    scenes: [{ nodes: nodes.map((_, i) => i) }],
    nodes,
    meshes: gltfMeshes,
    materials,
    accessors,
    bufferViews,
    buffers: [{ byteLength: binChunk.length }],
  };
  let jsonBuf = Buffer.from(JSON.stringify(gltf), "utf8");
  const jsonPad = (4 - (jsonBuf.length % 4)) % 4;
  if (jsonPad) jsonBuf = Buffer.concat([jsonBuf, Buffer.alloc(jsonPad, 0x20)]);
  const total = 12 + 8 + jsonBuf.length + 8 + binChunk.length;
  const bytes = Buffer.alloc(total);
  bytes.writeUInt32LE(0x46546c67, 0);
  bytes.writeUInt32LE(2, 4);
  bytes.writeUInt32LE(total, 8);
  bytes.writeUInt32LE(jsonBuf.length, 12);
  bytes.writeUInt32LE(0x4e4f534a, 16);
  jsonBuf.copy(bytes, 20);
  let off = 20 + jsonBuf.length;
  bytes.writeUInt32LE(binChunk.length, off);
  bytes.writeUInt32LE(0x004e4942, off + 4);
  binChunk.copy(bytes, off + 8);

  return {
    bytes: new Uint8Array(bytes),
    jsonBytes: jsonBuf.length,
    bufferBytes: binChunk.length,
    nodes: nodes.length,
    meshes: gltfMeshes.length,
    primitives,
    accessors: accessors.length,
    bufferViews: bufferViews.length,
    triangles,
    hash: sha12(bytes),
  };
}

export function meshToOBJ(meshes) {
  const lines = ["# SELM model export (mm)", "mtllib selm-model.mtl"];
  let vertexOffset = 0;
  let vertices = 0;
  let faces = 0;
  let triangles = 0;
  const objects = new Set();
  const materialOrder = [];
  const materialSeen = new Set();
  for (const m of meshes) {
    const objName = String(m.name || m.elementId).replace(/\s+/g, "_");
    objects.add(objName);
    lines.push(`o ${objName}`);
    for (const solid of m.solids || []) {
      for (const v of solid.vertices) {
        lines.push(`v ${round6(v[0])} ${round6(v[1])} ${round6(v[2])}`);
        vertices++;
      }
      if (!materialSeen.has(m.material)) {
        materialSeen.add(m.material);
        materialOrder.push(m);
      }
      lines.push(`usemtl ${m.material}`);
      for (const face of solid.faces) {
        lines.push(`f ${face.map((i) => vertexOffset + i + 1).join(" ")}`);
        faces++;
        triangles += Math.max(0, face.length - 2);
      }
      vertexOffset += solid.vertices.length;
    }
  }
  const obj = lines.join("\n") + "\n";
  const mtlLines = ["# SELM model materials"];
  for (const m of materialOrder) {
    const [r, g, b] = srgbColor(m.color);
    mtlLines.push(`newmtl ${m.material}`);
    mtlLines.push(`Kd ${r} ${g} ${b}`);
    mtlLines.push(`d ${round4(m.opacity ?? 1)}`);
  }
  const mtl = mtlLines.join("\n") + "\n";
  return { obj, mtl, vertices, faces, triangles, objects: objects.size, hash: sha12(obj) };
}

export function meshToSTL(meshes, { binary = false } = {}) {
  const tris = [];
  for (const m of meshes) {
    for (const solid of m.solids || []) {
      for (const t of triangulateFaces(solid.vertices, solid.faces)) {
        tris.push({ a: solid.vertices[t[0]], b: solid.vertices[t[1]], c: solid.vertices[t[2]] });
      }
    }
  }
  if (!binary) {
    const lines = ["solid selm-model"];
    for (const t of tris) {
      const n = normalOf(t.a, t.b, t.c);
      lines.push(`facet normal ${round6(n[0])} ${round6(n[1])} ${round6(n[2])}`);
      lines.push("  outer loop");
      lines.push(`    vertex ${round6(t.a[0])} ${round6(t.a[1])} ${round6(t.a[2])}`);
      lines.push(`    vertex ${round6(t.b[0])} ${round6(t.b[1])} ${round6(t.b[2])}`);
      lines.push(`    vertex ${round6(t.c[0])} ${round6(t.c[1])} ${round6(t.c[2])}`);
      lines.push("  endloop");
      lines.push("endfacet");
    }
    lines.push("endsolid selm-model");
    const text = lines.join("\n") + "\n";
    return { text, triangles: tris.length, hash: sha12(text) };
  }
  const buf = Buffer.alloc(84 + 50 * tris.length);
  buf.write("SELM model export STL binary (mm)", 0, "utf8");
  buf.writeUInt32LE(tris.length, 80);
  let off = 84;
  for (const t of tris) {
    const n = normalOf(t.a, t.b, t.c);
    buf.writeFloatLE(n[0], off); buf.writeFloatLE(n[1], off + 4); buf.writeFloatLE(n[2], off + 8);
    off += 12;
    for (const v of [t.a, t.b, t.c]) {
      buf.writeFloatLE(v[0], off); buf.writeFloatLE(v[1], off + 4); buf.writeFloatLE(v[2], off + 8);
      off += 12;
    }
    buf.writeUInt16LE(0, off);
    off += 2;
  }
  return { bytes: new Uint8Array(buf), triangles: tris.length, hash: sha12(buf) };
}

const IFC_GUID_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";

function ifcGuid(seed) {
  const hex = createHash("sha256").update(String(seed)).digest("hex");
  let out = "";
  for (let i = 0; i < 22; i++) out += IFC_GUID_CHARS[parseInt(hex.slice(i * 2, i * 2 + 2), 16) % 64];
  return out;
}

function ifcStr(v) {
  return `'${String(v ?? "").replace(/'/g, "''")}'`;
}

export function meshToIFC(meshes, { projectName = "SELM", storeyName = "Level 1", psets = false } = {}) {
  let next = 1;
  const lines = [];
  const add = (body) => {
    const id = next++;
    lines.push(`#${id}=${body};`);
    return id;
  };
  let pointCount = 0;
  const point = (x, y, z) => {
    pointCount++;
    return add(`IFCCARTESIANPOINT((${round6(x)},${round6(y)},${round6(z)}))`);
  };

  const unitLength = add("IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)");
  const unitArea = add("IFCSIUNIT(*,.AREAUNIT.,$,.SQUARE_METRE.)");
  const unitVolume = add("IFCSIUNIT(*,.VOLUMEUNIT.,$,.CUBIC_METRE.)");
  const units = add(`IFCUNITASSIGNMENT((#${unitLength},#${unitArea},#${unitVolume}))`);
  const origin = point(0, 0, 0);
  const axisZ = add(`IFCAXIS2PLACEMENT3D(#${origin},$,$)`);
  const context = add(`IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.E-05,#${axisZ},$)`);
  const bodyContext = add(`IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Body','Model',*,*,*,*,#${context},$,.MODEL_VIEW.,$)`);
  const projectPlacement = add(`IFCLOCALPLACEMENT($,#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
  const project = add(`IFCPROJECT(${ifcStr(ifcGuid(`${projectName}:project`))},$,'${String(projectName).replace(/'/g, "''")}',$,$,$,$,(#${context}),#${projectPlacement})`);
  const sitePlacement = add(`IFCLOCALPLACEMENT(#${projectPlacement},#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
  const site = add(`IFCSITE(${ifcStr(ifcGuid(`${projectName}:site`))},$,'Site',$,$,#${sitePlacement},$,$,.ELEMENT.,$,$,$,$,$)`);
  const buildingPlacement = add(`IFCLOCALPLACEMENT(#${sitePlacement},#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
  const building = add(`IFCBUILDING(${ifcStr(ifcGuid(`${projectName}:building`))},$,'${String(projectName).replace(/'/g, "''")}',$,$,#${buildingPlacement},$,$,.ELEMENT.,$,$,$)`);
  const storeyPlacement = add(`IFCLOCALPLACEMENT(#${buildingPlacement},#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
  const storey = add(`IFCBUILDINGSTOREY(${ifcStr(ifcGuid(`${projectName}:storey`))},$,'${String(storeyName).replace(/'/g, "''")}',$,$,#${storeyPlacement},$,$,.ELEMENT.,0.)`);

  let proxies = 0;
  let breps = 0;
  let faces = 0;
  let loops = 0;
  let psetsCount = 0;
  const proxyIds = [];
  for (const g of meshes) {
    const elementId = g.elementId;
    const brepIds = [];
    for (const solid of g.solids || []) {
      const ptIds = solid.vertices.map((v) => point(v[0], v[1], v[2]));
      const faceIds = [];
      for (const face of solid.faces) {
        const loopId = add(`IFCPOLYLOOP((${face.map((i) => `#${ptIds[i]}`).join(",")}))`);
        loops++;
        const boundId = add(`IFCFACEOUTERBOUND(#${loopId},.T.)`);
        const faceId = add(`IFCFACE((#${boundId}))`);
        faces++;
        faceIds.push(faceId);
      }
      const shellId = add(`IFCCLOSEDSHELL((${faceIds.map((f) => `#${f}`).join(",")}))`);
      const brepId = add(`IFCFACETEDBREP(#${shellId})`);
      breps++;
      brepIds.push(brepId);
    }
    const placementId = add(`IFCLOCALPLACEMENT(#${storeyPlacement},#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
    let representation = "$";
    if (brepIds.length) {
      const shapeRep = add(`IFCSHAPEREPRESENTATION(#${bodyContext},'Body','Brep',(${brepIds.map((b) => `#${b}`).join(",")}))`);
      representation = `#${add(`IFCPRODUCTDEFINITIONSHAPE($,$,(#${shapeRep}))`)}`;
    }
    const proxy = add(`IFCBUILDINGELEMENTPROXY(${ifcStr(ifcGuid(`${elementId}:proxy`))},$,'${String(g.name || elementId).replace(/'/g, "''")}',$,'${String(g.layer || "0").replace(/'/g, "''")}',#${placementId},${representation},'${String(elementId).replace(/'/g, "''")}',$)`);
    proxies++;
    proxyIds.push(proxy);
    if (psets) {
      const labelProp = (name, value) => add(`IFCPROPERTYSINGLEVALUE('${name}',$,IFCLABEL('${String(value ?? "").replace(/'/g, "''")}'),$)`);
      const realProp = (name, value) => add(`IFCPROPERTYSINGLEVALUE('${name}',$,IFCREAL(${round6(Number(value) || 0)}),$)`);
      const props = [
        labelProp("ElementId", elementId),
        labelProp("Type", g.type || ""),
        labelProp("Layer", g.layer || "0"),
        labelProp("Material", g.material || ""),
        labelProp("Color", g.color || "#cccccc"),
        realProp("Roughness", g.roughness ?? 0.8),
        realProp("Opacity", g.opacity ?? 1),
      ];
      const pset = add(`IFCPROPERTYSET(${ifcStr(ifcGuid(`${elementId}:pset`))},$,'Pset_SELMCommon',$,(${props.map((id) => `#${id}`).join(",")}))`);
      add(`IFCRELDEFINESBYPROPERTIES(${ifcStr(ifcGuid(`${elementId}:rel-pset`))},$,$,$,(#${proxy}),#${pset})`);
      psetsCount++;
    }
  }

  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-project-site`))},$,$,$,#${project},(#${site}))`);
  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-site-building`))},$,$,$,#${site},(#${building}))`);
  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-building-storey`))},$,$,$,#${building},(#${storey}))`);
  if (proxyIds.length) {
    add(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${ifcStr(ifcGuid(`${projectName}:rel-storey-elements`))},$,$,$,(${proxyIds.map((p) => `#${p}`).join(",")}),#${storey})`);
  }

  const header = [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');",
    `FILE_NAME('selm-model.ifc','',('SELM'),('SELM'),'SELM JS model-export','SELM','');`,
    "FILE_SCHEMA(('IFC4'));",
    "ENDSEC;",
    "DATA;",
  ];
  const footer = ["ENDSEC;", "END-ISO-10303-21;", ""];
  const text = [...header, ...lines, ...footer].join("\n");
  return {
    text,
    counts: { proxies, breps, faces, points: pointCount, loops, psets: psetsCount },
    hash: sha12(text),
  };
}

export function validateModelExport(design) {
  const summary = exportSummary(design);
  if (!summary.elements) {
    return {
      ok: false,
      checks: [{ name: "elements", ok: false, detail: "No elements in design" }],
      summary,
      hash: null,
    };
  }
  const meshes = modelMeshes(design);
  const glb = meshToGLB(meshes);
  const obj = meshToOBJ(meshes);
  const stl = meshToSTL(meshes);
  const stlBinary = meshToSTL(meshes, { binary: true });
  const ifc = meshToIFC(meshes);
  const checks = [
    { name: "elements", ok: summary.elements > 0, detail: `${summary.elements} elements / ${summary.meshes} solids` },
    { name: "glb", ok: glb.bytes.length >= 20 && glb.bufferBytes === summary.vertices * 12 + summary.triangles * 12, detail: `${glb.bytes.length} B, ${glb.primitives} primitives` },
    { name: "obj", ok: obj.vertices === summary.vertices && obj.faces === summary.faces, detail: `${obj.vertices} v / ${obj.faces} f` },
    { name: "stl", ok: stl.triangles === summary.triangles && stlBinary.bytes.length === 84 + 50 * stl.triangles, detail: `${stl.triangles} tris, ${stlBinary.bytes.length} B binary` },
    { name: "ifc", ok: ifc.counts.proxies === summary.elements && ifc.counts.breps === summary.meshes && ifc.counts.faces === summary.faces, detail: `${ifc.counts.proxies} proxies / ${ifc.counts.breps} breps / ${ifc.counts.faces} faces` },
  ];
  const hash = sha12(`${glb.hash}:${obj.hash}:${stl.hash}:${ifc.hash}`);
  return { ok: checks.every((c) => c.ok), checks, summary, hash };
}
