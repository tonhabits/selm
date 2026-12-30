import { createHash } from "node:crypto";
import { resolveMaterial } from "./materials.js";
import { solidsBounds } from "./solids.js";

export const BIM_IFC_VERSION = "IFC4";

export const BIM_CLASS_MAP = {
  wall: "IfcWall",
  floor: "IfcSlab",
  door: "IfcDoor",
  window: "IfcWindow",
  column: "IfcColumn",
  beam: "IfcBeam",
  roof: "IfcRoof",
  stair: "IfcStair",
  railing: "IfcRailing",
  label: null,
};

export const BIM_PSET_NAMES = [
  "Pset_WallCommon",
  "Pset_SlabCommon",
  "Pset_DoorCommon",
  "Pset_WindowCommon",
  "Pset_SELMCommon",
];

export const BIM_HONESTY_NOTES = [
  "BIM native menulis IFC4 subset SELM (IfcWall/IfcSlab/IfcDoor/IfcWindow/IfcColumn/IfcBeam/IfcRoof/IfcStair/IfcRailing/IfcBuildingElementProxy + IfcFacetedBrep + PSet umum + relasi); bukan .rvt/.pln/.ndw dan belum sertifikasi buildingSMART.",
  "Impor IFC hanya subset yang dihasilkan SELM (IfcFacetedBrep + PSet SELM); IFC umum dari Revit/Archicad (IfcSpace, IfcOpening, gaya, unit lain) ditolak jujur dengan \"Unsupported IFC subset\".",
  "PSet yang ditulis subset umum (Pset_WallCommon/Pset_SlabCommon/Pset_DoorCommon/Pset_WindowCommon/Pset_SELMCommon), bukan seluruh skema IFC4; tanpa family editor, worksharing, cloud, atau MEP engineering.",
];

const PRODUCT_DEFS = {
  IfcWall: { entity: "IFCWALL", tail: ".STANDARD." },
  IfcSlab: { entity: "IFCSLAB", tail: ".FLOOR." },
  IfcColumn: { entity: "IFCCOLUMN", tail: ".COLUMN." },
  IfcBeam: { entity: "IFCBEAM", tail: ".BEAM." },
  IfcRoof: { entity: "IFCROOF", tail: ".NOTDEFINED." },
  IfcStair: { entity: "IFCSTAIR", tail: ".NOTDEFINED." },
  IfcRailing: { entity: "IFCRAILING", tail: ".NOTDEFINED." },
  IfcDoor: { entity: "IFCDOOR" },
  IfcWindow: { entity: "IFCWINDOW" },
  IfcBuildingElementProxy: { entity: "IFCBUILDINGELEMENTPROXY" },
};

const IFC_TO_TYPE = {
  IFCWALL: "wall",
  IFCSLAB: "floor",
  IFCDOOR: "door",
  IFCWINDOW: "window",
  IFCCOLUMN: "column",
  IFCBEAM: "beam",
  IFCROOF: "roof",
  IFCSTAIR: "stair",
  IFCRAILING: "railing",
  IFCBUILDINGELEMENTPROXY: "proxy",
};

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function round6(v) {
  return Math.round(v * 1e6) / 1e6;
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

function ifcClassFor(type) {
  if (Object.prototype.hasOwnProperty.call(BIM_CLASS_MAP, type)) return BIM_CLASS_MAP[type];
  return "IfcBuildingElementProxy";
}

function elementMaterial(design, el) {
  const resolved = resolveMaterial(design, el.material);
  return {
    name: el.material || resolved.name || "default",
    color: resolved.color || "#cccccc",
    opacity: resolved.opacity ?? 1,
    roughness: resolved.roughness ?? 0.8,
  };
}

function elementSize(el) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const solid of el.solids || []) {
    for (const v of solid.vertices || []) {
      if (v[0] < minX) minX = v[0];
      if (v[0] > maxX) maxX = v[0];
      if (v[2] < minZ) minZ = v[2];
      if (v[2] > maxZ) maxZ = v[2];
    }
  }
  if (!Number.isFinite(minX)) return { h: 0, w: 0 };
  return { h: round6(maxZ - minZ), w: round6(maxX - minX) };
}

export function bimClassify(design) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
  const classes = {};
  const byType = {};
  let products = 0;
  let skippedLabels = 0;
  for (const el of elements) {
    const type = String(el.type || "unknown");
    byType[type] = (byType[type] || 0) + 1;
    const cls = ifcClassFor(el.type);
    if (!cls) {
      skippedLabels++;
      continue;
    }
    classes[cls] = (classes[cls] || 0) + 1;
    products++;
  }
  return { ok: true, total: elements.length, products, skippedLabels, classes, byType };
}

function psetProps(design, el, ifcClass, material) {
  const label = (name, value) => ({ name, type: "IfcLabel", value: String(value ?? "") });
  const bool = (name, value) => ({ name, type: "IfcBoolean", value: Boolean(value) });
  const real = (name, value) => ({ name, type: "IfcReal", value: Number(value) || 0 });
  const common = [
    label("ElementId", el.id),
    label("Type", el.type || ""),
    label("Layer", el.layer || "0"),
    label("Material", material.name),
    label("Color", material.color),
    real("Roughness", material.roughness),
    real("Opacity", material.opacity),
  ];
  const psets = [];
  if (ifcClass === "IfcWall") {
    psets.push({
      name: "Pset_WallCommon",
      props: [label("Reference", el.id), bool("IsExternal", false), bool("LoadBearing", true)],
    });
  } else if (ifcClass === "IfcSlab") {
    psets.push({
      name: "Pset_SlabCommon",
      props: [label("Reference", el.id), bool("IsExternal", false), bool("LoadBearing", true)],
    });
  } else if (ifcClass === "IfcDoor") {
    psets.push({
      name: "Pset_DoorCommon",
      props: [label("Reference", el.id), bool("IsExternal", false), label("FireRating", "none")],
    });
  } else if (ifcClass === "IfcWindow") {
    psets.push({
      name: "Pset_WindowCommon",
      props: [label("Reference", el.id), bool("IsExternal", false), real("ThermalTransmittance", 0)],
    });
  }
  psets.push({ name: "Pset_SELMCommon", props: common });
  return psets;
}

export function bimPSets(design) {
  const out = [];
  for (const el of design?.elements || []) {
    const ifcClass = ifcClassFor(el.type);
    if (!ifcClass) continue;
    const material = elementMaterial(design, el);
    out.push({
      elementId: el.id,
      ifcClass,
      psets: psetProps(design, el, ifcClass, material),
    });
  }
  return out;
}

export function bimToIFC(design, { projectName = "SELM", storeyName = "Level 1", psets = true } = {}) {
  const elements = design?.elements || [];
  if (!elements.length) return { ok: false, error: "No elements in design" };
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

  const psetList = psets ? bimPSets(design) : [];
  let products = 0;
  let walls = 0;
  let slabs = 0;
  let breps = 0;
  let faces = 0;
  let loops = 0;
  let psetsCount = 0;
  let relsCount = 0;
  let propsCount = 0;
  let skippedLabels = 0;
  const productIds = [];

  for (const el of elements) {
    const placementId = add(`IFCLOCALPLACEMENT(#${storeyPlacement},#${add(`IFCAXIS2PLACEMENT3D(#${point(0, 0, 0)},$,$)`)})`);
    const ifcClass = ifcClassFor(el.type);
    if (!ifcClass) {
      skippedLabels++;
      continue;
    }
    const brepIds = [];
    for (const solid of el.solids || []) {
      const ptIds = (solid.vertices || []).map((v) => point(v[0], v[1], v[2]));
      const faceIds = [];
      for (const face of solid.faces || []) {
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
    let representation = "$";
    if (brepIds.length) {
      const shapeRep = add(`IFCSHAPEREPRESENTATION(#${bodyContext},'Body','Brep',(${brepIds.map((b) => `#${b}`).join(",")}))`);
      representation = `#${add(`IFCPRODUCTDEFINITIONSHAPE($,$,(#${shapeRep}))`)}`;
    }
    const def = PRODUCT_DEFS[ifcClass] || PRODUCT_DEFS.IfcBuildingElementProxy;
    const guid = ifcStr(ifcGuid(`${el.id}:${ifcClass}:product`));
    const tag = ifcStr(el.id);
    let productId;
    if (ifcClass === "IfcDoor" || ifcClass === "IfcWindow") {
      const size = elementSize(el);
      const predefined = ifcClass === "IfcDoor" ? ".DOOR." : ".WINDOW.";
      productId = add(`${def.entity}(${guid},$,'${String(el.name || el.id).replace(/'/g, "''")}',$,'${String(el.layer || "0").replace(/'/g, "''")}',#${placementId},${representation},${tag},${size.h},${size.w},${predefined},.NOTDEFINED.,$)`);
    } else if (ifcClass === "IfcBuildingElementProxy") {
      productId = add(`IFCBUILDINGELEMENTPROXY(${guid},$,'${String(el.name || el.id).replace(/'/g, "''")}',$,'${String(el.layer || "0").replace(/'/g, "''")}',#${placementId},${representation},${tag},$)`);
    } else {
      productId = add(`${def.entity}(${guid},$,'${String(el.name || el.id).replace(/'/g, "''")}',$,'${String(el.layer || "0").replace(/'/g, "''")}',#${placementId},${representation},${tag},${def.tail})`);
    }
    products++;
    if (ifcClass === "IfcWall") walls++;
    if (ifcClass === "IfcSlab") slabs++;
    productIds.push(productId);

    if (psets) {
      const entry = psetList.find((p) => p.elementId === el.id) || { psets: [] };
      const psetIds = [];
      for (const pset of entry.psets) {
        const propIds = pset.props.map((p) => {
          propsCount++;
          if (p.type === "IfcBoolean") {
            return add(`IFCPROPERTYSINGLEVALUE('${p.name}',$,IFCBOOLEAN(${p.value ? ".T." : ".F."}),$)`);
          }
          if (p.type === "IfcReal") {
            return add(`IFCPROPERTYSINGLEVALUE('${p.name}',$,IFCREAL(${round6(Number(p.value) || 0)}),$)`);
          }
          return add(`IFCPROPERTYSINGLEVALUE('${p.name}',$,IFCLABEL(${ifcStr(p.value)}),$)`);
        });
        const psetId = add(`IFCPROPERTYSET(${ifcStr(ifcGuid(`${el.id}:${pset.name}:pset`))},$,'${pset.name}',$,(${propIds.map((x) => `#${x}`).join(",")}))`);
        psetIds.push(psetId);
        psetsCount++;
      }
      if (psetIds.length) {
        add(`IFCRELDEFINESBYPROPERTIES(${ifcStr(ifcGuid(`${el.id}:psets:rel`))},$,$,$,(#${productId}),(${psetIds.map((x) => `#${x}`).join(",")}))`);
        relsCount++;
      }
    }
  }

  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-project-site`))},$,$,$,#${project},(#${site}))`);
  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-site-building`))},$,$,$,#${site},(#${building}))`);
  add(`IFCRELAGGREGATES(${ifcStr(ifcGuid(`${projectName}:rel-building-storey`))},$,$,$,#${building},(#${storey}))`);
  if (productIds.length) {
    add(`IFCRELCONTAINEDINSPATIALSTRUCTURE(${ifcStr(ifcGuid(`${projectName}:rel-storey-elements`))},$,$,$,(${productIds.map((p) => `#${p}`).join(",")}),#${storey})`);
  }

  const header = [
    "ISO-10303-21;",
    "HEADER;",
    "FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');",
    "FILE_NAME('selm-bim.ifc','',('SELM'),('SELM'),'SELM JS bim-native','SELM','');",
    "FILE_SCHEMA(('IFC4'));",
    "ENDSEC;",
    "DATA;",
  ];
  const footer = ["ENDSEC;", "END-ISO-10303-21;", ""];
  const text = [...header, ...lines, ...footer].join("\n");
  return {
    ok: true,
    text,
    counts: {
      products,
      walls,
      slabs,
      breps,
      faces,
      loops,
      points: pointCount,
      psets: psetsCount,
      rels: relsCount,
      props: propsCount,
      skippedLabels,
    },
    hash: sha12(text),
  };
}

function splitArgs(raw) {
  const args = [];
  let depth = 0;
  let cur = "";
  let inStr = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) {
      cur += ch;
      if (ch === "'") {
        if (raw[i + 1] === "'") {
          cur += "'";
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
    if (ch === "(") {
      depth++;
      cur += ch;
      continue;
    }
    if (ch === ")") {
      depth--;
      cur += ch;
      continue;
    }
    if (ch === "," && depth === 0) {
      args.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  if (cur.trim() !== "" || raw.endsWith(",")) args.push(cur.trim());
  return args;
}

function unq(arg) {
  const s = String(arg ?? "").trim();
  if (s === "$" || s === "*" || s === "") return null;
  if (s.startsWith("'") && s.endsWith("'")) return s.slice(1, -1).replace(/''/g, "'");
  return s;
}

function refs(arg) {
  return [...String(arg ?? "").matchAll(/#(\d+)/g)].map((m) => Number(m[1]));
}

function parsePropValue(raw) {
  const s = String(raw ?? "").trim();
  const m = s.match(/^([A-Z0-9_]+)\((.*)\)$/s);
  if (!m) return unq(s) ?? s;
  const [, type, inner] = m;
  if (type === "IFCBOOLEAN") return inner.trim() === ".T.";
  if (type === "IFCREAL" || type === "IFCINTEGER" || type === "IFCCOUNTMEASURE") return Number(inner);
  return unq(inner);
}

function parsePointCoords(arg) {
  const s = String(arg ?? "").trim();
  const inner = s.startsWith("(") && s.endsWith(")") ? s.slice(1, -1) : s;
  const parts = splitArgs(inner);
  return [Number(parts[0]) || 0, Number(parts[1]) || 0, Number(parts[2]) || 0];
}

function parseSolidFromBrep(brepId, entities) {
  const brep = entities.get(brepId);
  if (!brep || brep.type !== "IFCFACETEDBREP") return null;
  const shell = entities.get(refs(brep.args[0])[0]);
  if (!shell || shell.type !== "IFCCLOSEDSHELL") return null;
  const vertices = [];
  const faces = [];
  const pointMap = new Map();
  for (const faceId of refs(shell.args[0])) {
    const face = entities.get(faceId);
    if (!face || face.type !== "IFCFACE") continue;
    let faceIndices = null;
    for (const boundId of refs(face.args[0])) {
      const bound = entities.get(boundId);
      if (!bound || bound.type !== "IFCFACEOUTERBOUND") continue;
      const loop = entities.get(refs(bound.args[0])[0]);
      if (!loop || loop.type !== "IFCPOLYLOOP") continue;
      const loopIndices = [];
      for (const ptId of refs(loop.args[0])) {
        let idx = pointMap.get(ptId);
        if (idx === undefined) {
          const pt = entities.get(ptId);
          if (!pt || pt.type !== "IFCCARTESIANPOINT") continue;
          idx = vertices.length;
          vertices.push(parsePointCoords(pt.args[0]));
          pointMap.set(ptId, idx);
        }
        loopIndices.push(idx);
      }
      if (loopIndices.length >= 3 && !faceIndices) faceIndices = loopIndices;
    }
    if (faceIndices && faceIndices.length >= 3) faces.push(faceIndices);
  }
  return { vertices, faces };
}

function productSolids(product, entities) {
  const solids = [];
  const repId = refs(product.args[6])[0];
  const pds = repId ? entities.get(repId) : null;
  if (!pds || pds.type !== "IFCPRODUCTDEFINITIONSHAPE") return solids;
  for (const srId of refs(pds.args[2])) {
    const sr = entities.get(srId);
    if (!sr || sr.type !== "IFCSHAPEREPRESENTATION") continue;
    for (const itemId of refs(sr.args[3])) {
      const item = entities.get(itemId);
      if (!item || item.type !== "IFCFACETEDBREP") continue;
      const solid = parseSolidFromBrep(itemId, entities);
      if (solid && solid.vertices.length && solid.faces.length) solids.push(solid);
    }
  }
  return solids;
}

export function ifcToDesign(text) {
  if (typeof text !== "string" || !text.includes("ISO-10303-21") || !text.includes("DATA;")) {
    return { ok: false, error: "Unsupported IFC subset" };
  }
  const entities = new Map();
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    const m = line.match(/^#(\d+)\s*=\s*([A-Z][A-Z0-9_]*)\s*\((.*)\);\s*$/);
    if (!m) continue;
    entities.set(Number(m[1]), { id: Number(m[1]), type: m[2], args: splitArgs(m[3]) });
  }
  const products = [...entities.values()].filter((e) => IFC_TO_TYPE[e.type]);
  if (!products.length) return { ok: false, error: "Unsupported IFC subset" };

  const psetsByProduct = new Map();
  for (const e of entities.values()) {
    if (e.type !== "IFCRELDEFINESBYPROPERTIES") continue;
    const relObjs = refs(e.args[4]);
    const psetIds = refs(e.args[5]);
    for (const pid of relObjs) {
      for (const psid of psetIds) {
        const pe = entities.get(psid);
        if (!pe || pe.type !== "IFCPROPERTYSET") continue;
        const name = unq(pe.args[2]) || "Pset";
        const props = {};
        for (const propId of refs(pe.args[4])) {
          const pr = entities.get(propId);
          if (!pr || pr.type !== "IFCPROPERTYSINGLEVALUE") continue;
          props[unq(pr.args[0])] = parsePropValue(pr.args[2]);
        }
        const bucket = psetsByProduct.get(pid) || {};
        bucket[name] = props;
        psetsByProduct.set(pid, bucket);
      }
    }
  }

  const elements = [];
  for (const product of products) {
    const type = IFC_TO_TYPE[product.type];
    const ps = psetsByProduct.get(product.id) || {};
    const selm = ps.Pset_SELMCommon || {};
    const id = selm.ElementId || unq(product.args[7]) || `ifc-${product.id}`;
    const name = unq(product.args[2]) || id;
    const layer = selm.Layer || unq(product.args[4]) || "0";
    const material = selm.Material || "default";
    const solids = productSolids(product, entities);
    elements.push({ id, type, name, layer, material, solids });
  }
  const allSolids = elements.flatMap((e) => e.solids);
  const bounds = allSolids.length ? solidsBounds(allSolids) : { min: [0, 0, 0], max: [0, 0, 0], w: 0, d: 0, h: 0 };
  const summary = {
    elements: elements.length,
    walls: elements.filter((e) => e.type === "wall").length,
    floors: elements.filter((e) => e.type === "floor").length,
    solids: allSolids.length,
    vertices: allSolids.reduce((s, so) => s + so.vertices.length, 0),
    faces: allSolids.reduce((s, so) => s + so.faces.length, 0),
    triangles: allSolids.reduce((s, so) => s + so.faces.reduce((t, f) => t + Math.max(0, f.length - 2), 0), 0),
    bounds,
  };
  const design = { name: "IFC Import", elements };
  return { ok: true, design, summary, hash: sha12(JSON.stringify({ elements, summary })) };
}

export function bimSummary(design) {
  const cls = bimClassify(design);
  if (!cls.ok) return cls;
  const list = bimPSets(design);
  const ifc = bimToIFC(design);
  const psetBreakdown = {};
  let psets = 0;
  let props = 0;
  for (const entry of list) {
    for (const pset of entry.psets) {
      psetBreakdown[pset.name] = (psetBreakdown[pset.name] || 0) + 1;
      psets++;
      props += pset.props.length;
    }
  }
  return {
    ok: true,
    version: BIM_IFC_VERSION,
    ...cls,
    psets,
    psetBreakdown,
    props,
    hash: ifc.hash,
  };
}

export function validateBIM(design) {
  const cls = bimClassify(design);
  if (!cls.ok) {
    return { ok: false, checks: [{ name: "classification", ok: false, detail: cls.error }], hash: null };
  }
  const ifc1 = bimToIFC(design);
  const ifc2 = bimToIFC(design);
  const rt = ifcToDesign(ifc1.text);
  const psetTotal = bimPSets(design).reduce((s, e) => s + e.psets.length, 0);
  const checks = [
    {
      name: "classification",
      ok: cls.products === cls.total - cls.skippedLabels && cls.products > 0,
      detail: `${cls.products} products / ${cls.total} elements / ${cls.skippedLabels} labels skipped`,
    },
    {
      name: "psets",
      ok: psetTotal === ifc1.counts.psets && ifc1.counts.rels === cls.products && ifc1.counts.props > 0,
      detail: `${ifc1.counts.psets} psets / ${ifc1.counts.rels} rels / ${ifc1.counts.props} props`,
    },
    {
      name: "determinism",
      ok: ifc1.hash === ifc2.hash && ifc1.text === ifc2.text,
      detail: `hash ${ifc1.hash}`,
    },
    {
      name: "roundtrip",
      ok: rt.ok && rt.design.elements.length === cls.products && rt.summary.solids === ifc1.counts.breps && rt.summary.faces === ifc1.counts.faces,
      detail: rt.ok ? `${rt.summary.elements} elements / ${rt.summary.solids} solids / ${rt.summary.faces} faces` : rt.error,
    },
  ];
  return { ok: checks.every((c) => c.ok), checks, hash: ifc1.hash };
}
