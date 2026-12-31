export const PACKAGES = [
  { id: "site", name: "Site & preliminaries", color: "#8b9bb0", mep: false },
  { id: "groundworks", name: "Groundworks", color: "#a1887f", mep: false },
  { id: "concrete", name: "Concrete & podium", color: "#90a4ae", mep: false },
  { id: "frame", name: "CLT & structural steel", color: "#d29922", mep: false },
  { id: "stairs", name: "Stairs & guarding", color: "#bcaaa4", mep: false },
  { id: "facade", name: "Façade & screens", color: "#c97b63", mep: false },
  { id: "windows", name: "Windows & doors", color: "#4cc2ff", mep: false },
  { id: "roofing", name: "Roofing & decks", color: "#e05d44", mep: false },
  { id: "partitions", name: "Partitions & linings", color: "#cfd8dc", mep: false },
  { id: "finishes", name: "Finishes", color: "#7c5cff", mep: false },
  { id: "joinery", name: "Joinery & equipment", color: "#3fb950", mep: false },
  { id: "publichealth", name: "Public health", color: "#26c6da", mep: true },
  { id: "hvac", name: "Heating & ventilation", color: "#66bb6a", mep: true },
  { id: "electrical", name: "Electrical & PV", color: "#ffca28", mep: true },
  { id: "fire", name: "Fire protection", color: "#ef5350", mep: true },
  { id: "lift", name: "Passenger lift", color: "#ab47bc", mep: true },
  { id: "carstacker", name: "Car stacker", color: "#78909c", mep: true },
  { id: "external", name: "External works", color: "#8d6e63", mep: false },
];

export function packageIdForElement(el) {
  const t = el.type;
  const m = el.material || "";
  const n = String(el.name || "").toLowerCase();
  const layer = el.layer || "";
  if (t === "road") return "external";
  if (t === "floor") return m === "concrete" ? "groundworks" : "finishes";
  if (t === "column" || t === "beam") return (m === "wood" || m === "steel") ? "frame" : "concrete";
  if (t === "conn") return "frame";
  if (t === "stair") return "stairs";
  if (t === "wall") return (m === "brick" || m === "glass") ? "facade" : "partitions";
  if (t === "window" || t === "door") return "windows";
  if (t === "roof" || t === "truss") return "roofing";
  if (t === "asset") {
    if (n.includes("car")) return "carstacker";
    if (n.includes("tree")) return "external";
    return "joinery";
  }
  if (t === "mep") {
    if (layer === "M-ELEC") return "electrical";
    if (layer === "M-PLUMB") return "publichealth";
    if (layer === "M-HVAC") return "hvac";
    if (layer === "M-FIRE") return "fire";
    if (layer === "M-LIFT") return "lift";
    return "electrical";
  }
  if (t === "temp") return "site";
  if (t === "label" || t === "polyline" || t === "sunlight") return "site";
  return "external";
}

export const NRM1_GROUPS = [
  { code: "0", name: "Facilitating works", packages: ["site"] },
  { code: "1", name: "Substructure", packages: ["groundworks", "concrete"] },
  { code: "2", name: "Superstructure", packages: ["frame", "stairs", "facade", "windows", "roofing", "partitions"] },
  { code: "3", name: "Internal finishes", packages: ["finishes"] },
  { code: "4", name: "Fittings, furnishings and equipment", packages: ["joinery"] },
  { code: "5", name: "Services", packages: ["publichealth", "hvac", "electrical", "fire", "lift", "carstacker"] },
  { code: "6", name: "Prefabricated buildings and building units", packages: [] },
  { code: "7", name: "Work to existing buildings", packages: [] },
  { code: "8", name: "External works", packages: ["external"] },
  { code: "9", name: "Main contractor's preliminaries", packages: [], onCost: "prelims" },
  { code: "10", name: "Main contractor's overheads and profit", packages: [], onCost: "overheads" },
  { code: "11", name: "Project/design team fees", packages: [] },
  { code: "12", name: "Other development/project costs", packages: [] },
  { code: "13", name: "Risks", packages: [], onCost: "risk" },
];

export const NRM1_BY_PACKAGE = Object.fromEntries(
  NRM1_GROUPS.flatMap((g) => g.packages.map((id) => [id, g.code])),
);

export const DEFAULT_ON_COSTS = { prelims: 10, overheads: 5, risk: 4 };

const round2 = (v) => Math.round(v * 100) / 100;

export function buildNRM1CostPlan(schedule, { onCosts = DEFAULT_ON_COSTS, areaM2 = 0 } = {}) {
  const oc = { ...DEFAULT_ON_COSTS, ...(onCosts || {}) };
  const totals = Object.fromEntries(PACKAGES.map((p) => [p.id, { cost: 0, count: 0 }]));
  let baseCost = 0;
  for (const e of schedule?.elements || []) {
    const id = packageIdForElement(e);
    if (!totals[id]) totals[id] = { cost: 0, count: 0 };
    totals[id].cost += Number(e.cost) || 0;
    totals[id].count++;
    baseCost += Number(e.cost) || 0;
  }
  const pkgName = (id) => PACKAGES.find((p) => p.id === id)?.name || id;
  const onCostAmounts = {
    prelims: baseCost * (Number(oc.prelims) || 0) / 100,
    overheads: baseCost * (Number(oc.overheads) || 0) / 100,
    risk: baseCost * (Number(oc.risk) || 0) / 100,
  };
  const onCostAmount = onCostAmounts.prelims + onCostAmounts.overheads + onCostAmounts.risk;
  const onCostPct = (Number(oc.prelims) || 0) + (Number(oc.overheads) || 0) + (Number(oc.risk) || 0);
  const rows = NRM1_GROUPS.map((g) => {
    const packages = g.packages.map((id) => ({
      id,
      name: pkgName(id),
      cost: totals[id]?.cost || 0,
      count: totals[id]?.count || 0,
    }));
    let cost = packages.reduce((s, p) => s + p.cost, 0);
    let count = packages.reduce((s, p) => s + p.count, 0);
    if (g.onCost) {
      cost = onCostAmounts[g.onCost];
      count = 0;
    }
    return {
      code: g.code,
      name: g.name,
      cost,
      count,
      pctOfBase: baseCost ? round2((cost / baseCost) * 100) : 0,
      packages,
      ...(g.onCost ? { onCost: g.onCost } : {}),
    };
  });
  const projectCost = baseCost + onCostAmount;
  return {
    rows,
    baseCost,
    onCosts: {
      prelims: Number(oc.prelims) || 0,
      overheads: Number(oc.overheads) || 0,
      risk: Number(oc.risk) || 0,
      pct: onCostPct,
      amount: onCostAmount,
      amounts: onCostAmounts,
    },
    projectCost,
    areaM2: Number(areaM2) || 0,
    costPerM2: areaM2 > 0 ? projectCost / areaM2 : 0,
  };
}

export function nrm1ToCSV(plan) {
  const q = (v) => `"${String(v).replace(/"/g, '""')}"`;
  const lines = ["nrm1_code,nrm1_name,package,cost_idr,count,pct_of_base"];
  for (const row of plan.rows) {
    for (const p of row.packages) {
      const pct = plan.baseCost ? round2((p.cost / plan.baseCost) * 100) : 0;
      lines.push([row.code, row.name, p.name, p.cost, p.count, pct].map(q).join(","));
    }
    if (row.onCost) {
      lines.push([row.code, row.name, `on-cost:${row.onCost}`, row.cost, row.count, row.pctOfBase].map(q).join(","));
    }
    lines.push([row.code, row.name, "SUBTOTAL", row.cost, row.count, row.pctOfBase].map(q).join(","));
  }
  return lines.join("\n");
}
