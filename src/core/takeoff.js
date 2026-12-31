import { polygonArea } from "./math.js";
import { elementVolumeM3, elementCostBasisM3, DEFAULT_RATES } from "./schedule.js";
import { verifyDesign } from "./verify.js";
import { STEEL_CONN_DEFAULTS } from "./steel-connections.js";
import { TRUSS_DEFAULTS } from "./roof-framing.js";

function round3(v) {
  return Math.round((Number(v) || 0) * 1000) / 1000;
}
function round4(v) {
  return Math.round((Number(v) || 0) * 10000) / 10000;
}
function roundObj(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = v && typeof v === "object" ? roundObj(v) : round3(v);
  }
  return out;
}

export function buildTakeoff(design, schedule = null) {
  const schedMap = new Map((schedule?.elements || []).map((e) => [e.id, e]));
  const q = {
    floorAreaM2: 0, wallLengthM: 0, wallAreaGrossM2: 0, wallAreaNetM2: 0,
    openingsAreaM2: 0, doorAreaM2: 0, glassAreaM2: 0, doors: 0, windows: 0, brickPieces: 0,
    concreteM3: 0, brickM3: 0, woodM3: 0, glassM3: 0, steelM3: 0, tileM3: 0,
    asphaltM3: 0, plasterM3: 0, fabricM3: 0, grassM3: 0, waterM3: 0,
    roofAreaM2: 0, roadAreaM2: 0, stairSteps: 0, columns: 0, beams: 0, assets: 0,
    mepCount: 0, mepM3: 0,
    mepByKind: { duct: { count: 0, volumeM3: 0 }, pipe: { count: 0, volumeM3: 0 }, conduit: { count: 0, volumeM3: 0 } },
    tempCount: 0, tempM3: 0,
    tempByKind: { scaffold: { count: 0, volumeM3: 0 }, crane: { count: 0, volumeM3: 0 }, cabin: { count: 0, volumeM3: 0 }, hoarding: { count: 0, volumeM3: 0 } },
    steelConnCount: 0, steelConnBoltCount: 0, steelConnMassKg: 0,
    trussCount: 0, trussMemberCount: 0, trussLengthM: 0, trussVolumeM3: 0, trussMassKg: 0,
  };
  const byType = {};
  const byMaterial = {};
  const flags = [];
  for (const el of design.elements) {
    if (el.type === "sunlight") continue;
    const sched = schedMap.get(el.id);
    const cost = sched?.cost ?? 0;
    const vol = elementVolumeM3(el);
    const basis = elementCostBasisM3(el);
    const typeRow = byType[el.type] || (byType[el.type] = { count: 0, cost: 0, volumeM3: 0 });
    typeRow.count++;
    typeRow.cost += cost;
    typeRow.volumeM3 += vol;
    if (el.material) {
      const matRow = byMaterial[el.material] || (byMaterial[el.material] = { count: 0, cost: 0, volumeM3: 0 });
      matRow.count++;
      matRow.cost += cost;
      matRow.volumeM3 += basis;
      const key = `${el.material}M3`;
      if (key in q) q[key] += basis;
    }
    switch (el.type) {
      case "floor": {
        q.floorAreaM2 += polygonArea(el.params?.polygon || []) / 1e6;
        break;
      }
      case "wall": {
        const p = el.params || {};
        const L = p.length || Math.hypot((p.end?.[0] ?? 0) - (p.start?.[0] ?? 0), (p.end?.[1] ?? 0) - (p.start?.[1] ?? 0));
        const gross = (L * (p.height || 0)) / 1e6;
        let openArea = 0;
        for (const o of p.openings || []) {
          const oa = (o.width * (o.height ?? 2100)) / 1e6;
          openArea += oa;
          if (o.kind === "window") { q.windows++; q.glassAreaM2 += oa; }
          else { q.doors++; q.doorAreaM2 += oa; }
        }
        const net = Math.max(0, gross - openArea);
        q.wallLengthM += L / 1000;
        q.wallAreaGrossM2 += gross;
        q.wallAreaNetM2 += net;
        q.openingsAreaM2 += openArea;
        q.brickPieces += Math.round(net * 60);
        break;
      }
      case "roof": {
        const p = el.params || {};
        const w = ((p.w || 0) + 2 * (p.overhang || 0)) / 1000;
        const d = ((p.d || 0) + 2 * (p.overhang || 0)) / 1000;
        const pitch = Math.max(0, Math.min(60, p.pitch || 0));
        const slope = p.type === "flat" ? 1 : 1 / Math.cos((pitch * Math.PI) / 180);
        q.roofAreaM2 += w * d * slope;
        break;
      }
      case "road": {
        const p = el.params || {};
        let len = 0;
        const pts = p.centerline || [];
        for (let i = 0; i < pts.length - 1; i++) len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        q.roadAreaM2 += (len * (p.width || 0)) / 1e6;
        break;
      }
      case "stair": q.stairSteps += el.params?.steps || 0; break;
      case "column": q.columns++; break;
      case "beam": q.beams++; break;
      case "asset": q.assets++; break;
      case "mep": {
        q.mepCount++;
        q.mepM3 += vol;
        const kind = el.params?.kind;
        if (kind && q.mepByKind[kind]) {
          q.mepByKind[kind].count++;
          q.mepByKind[kind].volumeM3 += vol;
        }
        break;
      }
      case "temp": {
        q.tempCount++;
        q.tempM3 += vol;
        const kind = el.params?.kind;
        if (kind && q.tempByKind[kind]) {
          q.tempByKind[kind].count++;
          q.tempByKind[kind].volumeM3 += vol;
        }
        break;
      }
      case "conn": {
        const p = el.params || {};
        const density = STEEL_CONN_DEFAULTS.steelDensityKgM3;
        const plateW = Number(p.plateW ?? STEEL_CONN_DEFAULTS.plateW);
        const plateH = Number(p.plateH ?? STEEL_CONN_DEFAULTS.plateH);
        const plateT = Number(p.plateT ?? STEEL_CONN_DEFAULTS.plateT);
        const boltD = Number(p.boltD ?? STEEL_CONN_DEFAULTS.boltD);
        const boltLen = Number(p.boltLen ?? STEEL_CONN_DEFAULTS.boltLen);
        const bolts = Number.isFinite(Number(p.bolts)) ? Number(p.bolts) : STEEL_CONN_DEFAULTS.boltRows * STEEL_CONN_DEFAULTS.boltCols;
        const plateMass = (plateW * plateH * plateT * density) / 1e9;
        const boltMass = (Math.PI * (boltD / 2) ** 2 * boltLen * density) / 1e9;
        q.steelConnCount++;
        q.steelConnBoltCount += bolts;
        q.steelConnMassKg += plateMass + boltMass * bolts;
        break;
      }
      case "truss": {
        const p = el.params || {};
        const memberW = Number(p.memberW ?? TRUSS_DEFAULTS.memberW);
        const memberH = Number(p.memberH ?? TRUSS_DEFAULTS.memberH);
        const density = Number(p.timberDensityKgM3 ?? TRUSS_DEFAULTS.timberDensityKgM3);
        const members = Number.isFinite(Number(p.members)) ? Number(p.members) : (el.solids?.length || 0);
        const vol = elementVolumeM3(el);
        q.trussCount++;
        q.trussMemberCount += members;
        q.trussVolumeM3 += vol;
        q.trussMassKg += vol * density;
        if (memberW > 0 && memberH > 0) q.trussLengthM += (vol * 1e6) / (memberW * memberH);
        break;
      }
      case "door": q.doors++; break;
      case "window": q.windows++; break;
      default: break;
    }
    if (!["label", "polyline", "sunlight"].includes(el.type)) {
      if (!el.material) flags.push({ id: el.id, severity: "warn", message: `${el.name}: material belum diset` });
      if (vol <= 0) flags.push({ id: el.id, severity: "warn", message: `${el.name}: volume nol` });
    }
  }
  const report = verifyDesign(design);
  for (const err of report.errors) flags.push({ severity: "error", message: String(err) });
  for (const warn of report.warnings) {
    if (!/empty/i.test(String(warn))) flags.push({ severity: "warn", message: String(warn) });
  }
  const totalCost = schedule?.totalCost ?? Object.values(byType).reduce((a, r) => a + r.cost, 0);
  const errorCount = flags.filter((f) => f.severity === "error").length;
  const warnCount = flags.filter((f) => f.severity === "warn").length;
  const confidence = Math.max(0, Math.min(1, 1 - errorCount * 0.15 - warnCount * 0.02));
  const quantities = roundObj(q);
  const steelConnMassKg = round4(q.steelConnMassKg);
  quantities.steelConnMassKg = steelConnMassKg;
  const trussMassKg = round4(q.trussMassKg);
  const trussVolumeM3 = round4(q.trussVolumeM3);
  quantities.trussMassKg = trussMassKg;
  quantities.trussVolumeM3 = trussVolumeM3;
  return {
    quantities,
    mepCount: quantities.mepCount,
    mepM3: quantities.mepM3,
    mepByKind: quantities.mepByKind,
    tempCount: quantities.tempCount,
    tempM3: quantities.tempM3,
    tempByKind: quantities.tempByKind,
    steelConnCount: quantities.steelConnCount,
    steelConnBoltCount: quantities.steelConnBoltCount,
    steelConnMassKg,
    trussCount: quantities.trussCount,
    trussMemberCount: quantities.trussMemberCount,
    trussLengthM: quantities.trussLengthM,
    trussVolumeM3,
    trussMassKg,
    byType,
    byMaterial,
    totalCost,
    flags,
    confidence: Number(confidence.toFixed(2)),
    assumptions: [
      "Bata dihitung 60 pcs/m² dinding netto (bata 200×100×50 mm + mortar).",
      "Luas atap = proyeksi datar × faktor kemiringan (1/cos pitch).",
      "Volume beton/baja/kayu dihitung dari solid geometri eksak (m³).",
      "Harga memakai rate 5D aktif (IDR/m³); atap memakai lapisan genteng 50 mm.",
      "MEP (duct/pipe/conduit) dihitung dari volume solid prismatik 12 sisi untuk pipa/konduit.",
      "Sambungan baja dihitung dari end plate + baut (takeoff geometrik, bukan cek kekuatan sambungan).",
      "Rangka atap kayu dihitung dari volume solid kuda-kuda (takeoff geometrik, bukan desain struktur).",
    ],
  };
}

export function buildBOM(design, schedule = null) {
  const schedMap = new Map((schedule?.elements || []).map((e) => [e.id, e]));
  const groups = new Map();
  const addRow = (part, type, spec, unit, material, cost) => {
    const key = `${part}|${type}|${spec}|${material}`;
    if (!groups.has(key)) groups.set(key, { part, type, spec, unit, material, qty: 0, cost: 0 });
    const row = groups.get(key);
    row.qty++;
    row.cost += cost;
  };
  for (const el of design.elements) {
    if (["label", "polyline", "sunlight"].includes(el.type)) continue;
    const cost = schedMap.get(el.id)?.cost ?? 0;
    const p = el.params || {};
    switch (el.type) {
      case "wall": {
        const L = Math.round(p.length || 0);
        addRow("Dinding", "wall", `${L}×${Math.round(p.height || 0)}×${Math.round(p.thickness || 0)} mm`, "pcs", el.material, cost);
        break;
      }
      case "column":
        addRow("Kolom", "column", `${Math.round(p.w || 0)}×${Math.round(p.d || 0)}×${Math.round(p.height || 0)} mm`, "pcs", el.material, cost);
        break;
      case "beam": {
        const L = Math.round(Math.hypot((p.end?.[0] ?? 0) - (p.start?.[0] ?? 0), (p.end?.[1] ?? 0) - (p.start?.[1] ?? 0)));
        addRow("Balok", "beam", `${L}×${Math.round(p.width || 0)}×${Math.round(p.depth || 0)} mm`, "pcs", el.material, cost);
        break;
      }
      case "roof":
        addRow("Atap", "roof", `${p.type || "gable"} ${Math.round(p.pitch || 0)}° ${Math.round((p.w || 0) / 100) / 10}×${Math.round((p.d || 0) / 100) / 10} m`, "set", el.material, cost);
        break;
      case "floor": {
        const area = polygonArea(p.polygon || []) / 1e6;
        addRow("Slab lantai", "floor", `${area.toFixed(1)} m² × ${Math.round(p.thickness || 0)} mm`, "slab", el.material, cost);
        break;
      }
      case "road": {
        const pts = p.centerline || [];
        let len = 0;
        for (let i = 0; i < pts.length - 1; i++) len += Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
        addRow("Jalan", "road", `${(len / 1000).toFixed(1)}×${((p.width || 0) / 1000).toFixed(1)} m · ${Math.round(p.thickness || 0)} mm`, "m²", el.material, cost);
        break;
      }
      case "stair":
        addRow("Tangga", "stair", `${p.steps || 0} anak tangga · rise ${Math.round(p.rise || 0)} mm`, "set", el.material, cost);
        break;
      case "door":
        addRow("Pintu", "door", `${Math.round(p.width || 0)}×${Math.round(p.height || 0)} mm`, "pcs", el.material, cost);
        break;
      case "window":
        addRow("Jendela", "window", `${Math.round(p.width || 0)}×${Math.round(p.height || 0)} mm`, "pcs", el.material, cost);
        break;
      case "asset":
        addRow("Furnitur", "asset", p.assetType || p.type || "asset", "pcs", el.material, cost);
        break;
      case "truss":
        addRow("Rangka atap kayu", "truss", `${p.members ?? 4} anggota · ${Math.round(p.spanMm || 0)} mm · @${Math.round(p.spacingMm || 0)} mm`, "pcs", el.material, cost);
        break;
      case "conn": {
        const bolts = Number.isFinite(Number(p.bolts)) ? Number(p.bolts) : STEEL_CONN_DEFAULTS.boltRows * STEEL_CONN_DEFAULTS.boltCols;
        addRow("Sambungan baja", "conn", `PL ${Math.round(p.plateW ?? STEEL_CONN_DEFAULTS.plateW)}×${Math.round(p.plateH ?? STEEL_CONN_DEFAULTS.plateH)}×${Math.round(p.plateT ?? STEEL_CONN_DEFAULTS.plateT)} mm + ${bolts}× M${Math.round(p.boltD ?? STEEL_CONN_DEFAULTS.boltD)}×${Math.round(p.boltLen ?? STEEL_CONN_DEFAULTS.boltLen)}`, "joint", el.material, cost);
        break;
      }
      default:
        addRow(el.type, el.type, el.name || el.type, "pcs", el.material, cost);
    }
  }
  return [...groups.values()].sort((a, b) => a.type.localeCompare(b.type) || a.spec.localeCompare(b.spec));
}

export function takeoffToCSV(takeoff) {
  const rows = [["category", "quantity", "unit"]];
  const units = {
    floorAreaM2: "m²", wallLengthM: "m", wallAreaGrossM2: "m²", wallAreaNetM2: "m²", openingsAreaM2: "m²",
    roofAreaM2: "m²", roadAreaM2: "m²", doorAreaM2: "m²", glassAreaM2: "m²", brickPieces: "pcs", doors: "pcs", windows: "pcs", stairSteps: "pcs",
    columns: "pcs", beams: "pcs", assets: "pcs",
    steelConnCount: "pcs", steelConnBoltCount: "pcs", steelConnMassKg: "kg",
    trussCount: "pcs", trussMemberCount: "pcs", trussLengthM: "m", trussVolumeM3: "m³", trussMassKg: "kg",
  };
  for (const [k, v] of Object.entries(takeoff.quantities)) {
    rows.push([k, v, units[k] || "m³"]);
  }
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}

export function bomToCSV(rows) {
  const out = [["part", "type", "spec", "qty", "unit", "material", "costIDR"]];
  for (const r of rows) out.push([r.part, r.type, r.spec, r.qty, r.unit, r.material || "", r.cost]);
  return out.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
}
