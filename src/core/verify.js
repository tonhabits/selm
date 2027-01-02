import { polygonArea, round } from "./math.js";
import { solidsBounds, solidVolume } from "./solids.js";
import { designBounds, designLooseGeometry } from "./loose-geometry.js";
import { DEFAULT_MATERIALS } from "./materials.js";
import { findJoints } from "./steel-connections.js";
import { TRUSS_DEFAULTS } from "./roof-framing.js";

function finiteAll(obj, path = "", errors = []) {
  if (typeof obj === "number") {
    if (!Number.isFinite(obj)) errors.push(`Non-finite number at ${path}`);
  } else if (Array.isArray(obj)) {
    obj.forEach((v, i) => finiteAll(v, `${path}[${i}]`, errors));
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) finiteAll(v, `${path}.${k}`, errors);
  }
  return errors;
}

function rectOfFloor(el) {
  if (el.params?.room) {
    const r = el.params.room;
    return { x: r.x, y: r.y, w: r.w, h: r.h, name: r.name };
  }
  const p = el.params?.polygon;
  if (!p || p.length !== 4) return null;
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  return { x: minX, y: minY, w: maxX - minX, h: maxY - minY, name: el.name };
}

export function verifyDesign(design) {
  const errors = [];
  const warnings = [];
  const elements = design.elements || [];
  if (!elements.length) warnings.push("Design is empty");
  const counts = {};
  let floorArea = 0;
  let wallLength = 0;
  let concreteVolume = 0;
  const floors = [];
  for (const el of elements) {
    counts[el.type] = (counts[el.type] || 0) + 1;
    finiteAll(el.params || {}, `${el.type}:${el.name || el.id}`, errors);
    if (el.material && !design.materials?.[el.material] && !DEFAULT_MATERIALS[el.material]) {
      warnings.push(`Unknown material "${el.material}" on ${el.name || el.id}`);
    }
    if (el.type === "wall") {
      const p = el.params || {};
      const L = p.length ?? Math.hypot((p.end?.[0] ?? 0) - (p.start?.[0] ?? 0), (p.end?.[1] ?? 0) - (p.start?.[1] ?? 0));
      if (!(L > 0)) errors.push(`Wall "${el.name}" has zero length`);
      if (!(p.thickness > 0)) errors.push(`Wall "${el.name}" thickness must be > 0`);
      if (!(p.height > 0)) errors.push(`Wall "${el.name}" height must be > 0`);
      wallLength += L;
      const ops = (p.openings || []).slice().sort((a, b) => a.offset - b.offset);
      let prevEnd = -1;
      for (const o of ops) {
        if (!(o.width > 0)) errors.push(`Wall "${el.name}" has opening with width <= 0`);
        if (o.offset < -0.01) errors.push(`Wall "${el.name}" opening offset < 0`);
        if (o.offset + o.width > L + 0.01) errors.push(`Wall "${el.name}" opening exceeds wall length`);
        if ((o.sill ?? 0) < 0) errors.push(`Wall "${el.name}" opening sill < 0`);
        if ((o.sill ?? 0) + (o.height ?? 0) > (p.height ?? 0) + 0.01) errors.push(`Wall "${el.name}" opening exceeds wall height`);
        if (o.offset < prevEnd - 0.01) warnings.push(`Wall "${el.name}" has overlapping openings`);
        prevEnd = Math.max(prevEnd, o.offset + o.width);
      }
      if (!el.solids?.length) warnings.push(`Wall "${el.name}" has no solids (fully open?)`);
    } else if (el.type === "floor") {
      const r = rectOfFloor(el);
      if (r) {
        if (!(r.w > 0 && r.h > 0)) errors.push(`Floor "${el.name}" has non-positive size`);
        floorArea += r.w * r.h;
        floors.push({ ...r, id: el.id });
      } else if (el.params?.polygon) {
        const a = polygonArea(el.params.polygon);
        if (!(a > 0)) errors.push(`Floor "${el.name}" has zero area`);
        floorArea += a;
      }
    } else if (el.type === "roof") {
      const p = el.params || {};
      if (!(p.w > 0 && p.d > 0)) errors.push(`Roof "${el.name}" has non-positive size`);
      if (!(p.pitch >= 0 && p.pitch <= 75)) errors.push(`Roof "${el.name}" pitch out of range 0..75`);
    } else if (el.type === "road") {
      const p = el.params || {};
      if (!Array.isArray(p.centerline) || p.centerline.length < 2) errors.push(`Road "${el.name}" needs >= 2 centerline points`);
      if (!(p.width > 0)) errors.push(`Road "${el.name}" width must be > 0`);
    } else if (el.type === "stair") {
      const p = el.params || {};
      if (!(p.steps >= 1)) errors.push(`Stair "${el.name}" steps must be >= 1`);
      if (!(p.run > 0 && p.rise > 0)) errors.push(`Stair "${el.name}" run/rise must be > 0`);
    } else if (el.type === "column") {
      const p = el.params || {};
      if (!(p.w > 0 && p.d > 0 && p.height > 0)) errors.push(`Column "${el.name}" has non-positive size`);
    } else if (el.type === "beam") {
      const p = el.params || {};
      if (!(p.width > 0 && p.depth > 0)) errors.push(`Beam "${el.name}" has non-positive size`);
    }
    if (el.material === "concrete") {
      for (const s of el.solids || []) concreteVolume += solidVolume(s);
    }
  }
  const looseInfo = designLooseGeometry(design);
  for (const info of looseInfo.elements) {
    if (info.type === "mesh") {
      const structural = info.issues.some((i) => ["invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range", "too-many-vertices", "too-many-faces"].includes(i));
      if (structural) errors.push(`Loose mesh "${info.name || info.id}" has structural issues: ${info.issues.join(", ")}`);
      else if (info.issues.length) warnings.push(`Loose mesh "${info.name || info.id}" has issues: ${info.issues.join(", ")}`);
    } else if (!info.valid) {
      errors.push(`${info.type === "label" ? "Label" : "Polyline"} "${info.name || info.id}" has invalid geometry`);
    }
  }
  const mepElements = elements.filter((el) => el.type === "mep");
  if (mepElements.length) {
    const buildingSolids = elements.filter((el) => el.type !== "mep").flatMap((el) => el.solids || []);
    if (buildingSolids.length) {
      const bb = solidsBounds(buildingSolids);
      const margin = 1000;
      for (const el of mepElements) {
        const pts = el.params?.path || [];
        const outside = pts.some((p) => Array.isArray(p) && (p[0] < bb.min[0] - margin || p[0] > bb.max[0] + margin || p[1] < bb.min[1] - margin || p[1] > bb.max[1] + margin || p[2] < bb.min[2] - margin || p[2] > bb.max[2] + margin));
        if (outside) warnings.push(`MEP outside building bounds: ${el.name || el.id}`);
      }
    }
  }
  const tempElements = elements.filter((el) => el.type === "temp");
  if (tempElements.length) {
    const siteSolids = elements.filter((el) => el.type !== "temp").flatMap((el) => el.solids || []);
    if (siteSolids.length) {
      const sb = solidsBounds(siteSolids);
      const margin = 3000;
      for (const el of tempElements) {
        let outside = false;
        for (const s of el.solids || []) {
          for (const v of s.vertices || []) {
            if (v[0] < sb.min[0] - margin || v[0] > sb.max[0] + margin || v[1] < sb.min[1] - margin || v[1] > sb.max[1] + margin || v[2] < sb.min[2] - margin || v[2] > sb.max[2] + margin) {
              outside = true;
              break;
            }
          }
          if (outside) break;
        }
        if (outside) warnings.push(`Temporary works outside site bounds: ${el.name || el.id}`);
      }
    }
  }
  const connElements = elements.filter((el) => el.type === "conn");
  if (connElements.length) {
    const joints = findJoints(design);
    const jointById = new Map(joints.map((j) => [j.id, j]));
    const byId = new Map(elements.map((el) => [el.id, el]));
    const bboxOf = (el) => {
      if (!el) return [];
      const boxes = [];
      if (el.solids?.length) {
        const b = solidsBounds(el.solids);
        if (Number.isFinite(b.min[0])) boxes.push(b);
      }
      const p = el.params || {};
      if (el.type === "column") {
        const x = Number(p.x) || 0, y = Number(p.y) || 0, z = Number(p.z) || 0;
        const w = Number(p.w) || 0, d = Number(p.d) || 0, h = Number(p.height) || 0;
        boxes.push({ min: [x - w / 2, y - d / 2, z], max: [x + w / 2, y + d / 2, z + h] });
      } else if (el.type === "beam" && Array.isArray(p.start) && Array.isArray(p.end)) {
        const x1 = Number(p.start[0]) || 0, y1 = Number(p.start[1]) || 0;
        const x2 = Number(p.end[0]) || 0, y2 = Number(p.end[1]) || 0;
        const z = Number(p.z) || 0;
        const half = Math.max(Number(p.width) || 0, Number(p.depth) || 0) / 2;
        boxes.push({
          min: [Math.min(x1, x2) - half, Math.min(y1, y2) - half, z],
          max: [Math.max(x1, x2) + half, Math.max(y1, y2) + half, z + (Number(p.depth) || 0)],
        });
      }
      return boxes;
    };
    const inside = (pt, b) => pt[0] >= b.min[0] - 1 && pt[0] <= b.max[0] + 1
      && pt[1] >= b.min[1] - 1 && pt[1] <= b.max[1] + 1
      && pt[2] >= b.min[2] - 1 && pt[2] <= b.max[2] + 1;
    for (const el of connElements) {
      const p = el.params || {};
      const beam = p.beamId ? byId.get(p.beamId) : null;
      const column = p.columnId ? byId.get(p.columnId) : null;
      const refBoxes = [beam, column].filter(Boolean).flatMap(bboxOf);
      if (!refBoxes.length) continue;
      let point = null;
      if (Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)) && Number.isFinite(Number(p.z))) {
        point = [Number(p.x), Number(p.y), Number(p.z)];
      }
      if (!point) {
        const j = p.jointId ? jointById.get(p.jointId) : null;
        if (j) point = [j.x, j.y, j.z];
      }
      if (!point && el.solids?.length) {
        const b = solidsBounds(el.solids);
        if (Number.isFinite(b.min[0])) point = [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
      }
      if (!point && beam) {
        const bp = beam.params || {};
        const at = p.at === "end" ? bp.end : bp.start;
        if (Array.isArray(at)) point = [Number(at[0]) || 0, Number(at[1]) || 0, Number(bp.z) || 0];
      }
      if (!point) continue;
      if (refBoxes.some((b) => !inside(point, b))) {
        warnings.push("Steel connection outside beam/column bounds");
      }
    }
  }
  for (let i = 0; i < floors.length; i++) {
    for (let j = i + 1; j < floors.length; j++) {
      const a = floors[i], b = floors[j];
      const ox = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const oy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      const overlap = ox * oy;
      const minArea = Math.min(a.w * a.h, b.w * b.h);
      if (overlap > minArea * 0.02) {
        warnings.push(`Rooms "${a.name}" and "${b.name}" overlap by ${Math.round(overlap / 1e6 * 100) / 100} m²`);
      }
    }
  }
  const solids = elements.flatMap((e) => e.solids || []);
  const bounds = designBounds(design);
  const metrics = {
    elements: elements.length,
    counts,
    solids: solids.length,
    triangles: solids.reduce((s, so) => s + so.faces.reduce((t, f) => t + Math.max(0, f.length - 2), 0), 0),
    loose: {
      elements: looseInfo.summary.elements,
      points: looseInfo.summary.points,
      polylines: looseInfo.summary.polylines,
      openPolylines: looseInfo.summary.openPolylines,
      closedPolylines: looseInfo.summary.closedPolylines,
      meshes: looseInfo.summary.meshes,
      closedMeshes: looseInfo.summary.closedMeshes,
      openShells: looseInfo.summary.openShells,
      nonManifoldEdges: looseInfo.summary.nonManifoldEdges,
      invalid: looseInfo.summary.invalid,
      hash: looseInfo.summary.hash,
    },
    floorAreaM2: round(floorArea / 1e6, 2),
    wallLengthM: round(wallLength / 1000, 2),
    concreteVolumeM3: round(concreteVolume / 1e9, 3),
    bounds: {
      min: bounds.min.map((v) => Math.round(v)),
      max: bounds.max.map((v) => Math.round(v)),
      w: Math.round(bounds.w),
      d: Math.round(bounds.d),
      h: Math.round(bounds.h),
    },
  };
  const trussElements = elements.filter((el) => el.type === "truss");
  if (trussElements.length) {
    const roofs = elements.filter((el) => el.type === "roof");
    const roofById = new Map(roofs.map((el) => [el.id, el]));
    for (const el of trussElements) {
      const roof = roofById.get(el.params?.roofId) || roofs[0];
      if (!roof || !roof.solids?.length) continue;
      const bb = solidsBounds(roof.solids);
      const margin = Number.isFinite(Number(el.params?.spacingMm)) ? Number(el.params.spacingMm) : TRUSS_DEFAULTS.spacingMm;
      let outside = false;
      for (const s of el.solids || []) {
        for (const v of s.vertices || []) {
          if (v[0] < bb.min[0] - margin || v[0] > bb.max[0] + margin || v[1] < bb.min[1] - margin || v[1] > bb.max[1] + margin || v[2] < bb.min[2] - margin || v[2] > bb.max[2] + margin) {
            outside = true;
            break;
          }
        }
        if (outside) break;
      }
      if (outside) { warnings.push("Roof framing outside roof bounds"); break; }
    }
  }
  return { ok: errors.length === 0, errors, warnings, metrics };
}

export function repairDesign(design) {
  const fixes = [];
  const seen = new Set();
  const kept = [];
  for (const el of design.elements) {
    if (el.type === "wall") {
      const p = el.params;
      if (!(p.length > 0)) { fixes.push(`Removed zero-length wall "${el.name}"`); continue; }
      if (!(p.thickness > 0)) { p.thickness = 150; fixes.push(`Fixed thickness on "${el.name}"`); }
      if (!(p.height > 0)) { p.height = 2800; fixes.push(`Fixed height on "${el.name}"`); }
      p.openings = (p.openings || []).filter((o) => {
        if (!(o.width > 0) || o.offset < -0.01 || o.offset + o.width > p.length + 0.01) {
          fixes.push(`Removed invalid opening on "${el.name}"`);
          return false;
        }
        if ((o.sill ?? 0) + (o.height ?? 0) > p.height + 0.01) {
          o.height = Math.max(0, p.height - (o.sill ?? 0));
          fixes.push(`Clamped opening height on "${el.name}"`);
        }
        return true;
      });
    }
    if (el.type === "roof") {
      const p = el.params;
      if (!(p.w > 0)) { p.w = 1000; fixes.push(`Fixed roof width on "${el.name}"`); }
      if (!(p.d > 0)) { p.d = 1000; fixes.push(`Fixed roof depth on "${el.name}"`); }
      p.pitch = Math.min(75, Math.max(0, p.pitch ?? 30));
    }
    const sig = `${el.type}|${JSON.stringify(el.params)}|${el.layer}|${el.material}`;
    if (seen.has(sig) && !["label", "sunlight"].includes(el.type)) {
      fixes.push(`Removed duplicate ${el.type} "${el.name}"`);
      continue;
    }
    seen.add(sig);
    kept.push(el);
  }
  design.elements = kept;
  if (fixes.length) design.version++;
  return { design, fixes };
}
