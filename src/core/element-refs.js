import { PACKAGES, packageIdForElement, NRM1_GROUPS, NRM1_BY_PACKAGE } from "./nrm1.js";

export const SHEET_LABELS = {
  "A-001": "Cover",
  "A-101": "Ground floor",
  "A-102": "Roof plan",
  "A-103": "Sections",
  "A-201": "Elevations",
  "A-202": "Site plan",
  "A-301": "Takeoff & cost",
  "A-302": "BOM / cut list",
  "A-401": "Schedules",
  "A-402": "Details",
};

const ref = (id) => ({ id, label: SHEET_LABELS[id] || id });

export function drawingRefsForElement(el) {
  const t = el?.type || "";
  const name = String(el?.name || "").toLowerCase();
  const layer = el?.layer || "";
  const ids = [];
  const add = (id) => { if (!ids.includes(id)) ids.push(id); };
  if (t === "wall" || t === "floor" || t === "column" || t === "beam") {
    add("A-101");
    add("A-402");
  } else if (t === "stair") {
    add("A-101");
    add("A-103");
    add("A-402");
  } else if (t === "window" || t === "door") {
    add("A-101");
    add("A-401");
  } else if (t === "roof") {
    add("A-102");
    add("A-402");
  } else if (t === "asset") {
    add("A-101");
    if (name.includes("tree") || layer === "C-SITE" || layer === "L-SITE") add("A-202");
    else add("A-402");
  } else if (t === "road" || t === "polyline" || t === "sunlight") {
    add("A-202");
  } else if (t === "label") {
    add("A-001");
    add("A-202");
  } else {
    add("A-101");
  }
  return ids.map(ref);
}

export function costPlanRefForElement(el) {
  const packageId = packageIdForElement(el || {});
  const packageName = PACKAGES.find((p) => p.id === packageId)?.name || packageId;
  const nrm1Code = NRM1_BY_PACKAGE[packageId] || "8";
  const nrm1Name = NRM1_GROUPS.find((g) => g.code === nrm1Code)?.name || "";
  return {
    packageId,
    packageName,
    nrm1Code,
    nrm1Name,
    rowKey: `package:${packageId}`,
    nrm1RowKey: `nrm1:${nrm1Code}`,
    rowKeys: [`package:${packageId}`, `nrm1:${nrm1Code}`],
  };
}

export function elementRefs(el) {
  return {
    drawings: drawingRefsForElement(el),
    costPlan: costPlanRefForElement(el),
  };
}
