export const DEFAULT_MATERIALS = {
  brick: { color: "#b5651d", roughness: 0.9, category: "masonry" },
  concrete: { color: "#9a9a9a", roughness: 0.85, category: "structure" },
  wood: { color: "#8b5a2b", roughness: 0.7, category: "finish" },
  glass: { color: "#7fb3d5", roughness: 0.1, opacity: 0.45, category: "glazing" },
  steel: { color: "#6c7a89", roughness: 0.4, category: "metal" },
  asphalt: { color: "#3a3a3a", roughness: 0.95, category: "road" },
  grass: { color: "#4f8a4f", roughness: 0.95, category: "landscape" },
  plaster: { color: "#e8e0d0", roughness: 0.8, category: "finish" },
  tile: { color: "#c96f4a", roughness: 0.6, category: "roof" },
  water: { color: "#3f8fc4", roughness: 0.15, opacity: 0.7, category: "landscape" },
  fabric: { color: "#5b6c8f", roughness: 0.95, category: "furniture" },
};

export function resolveMaterial(design, name) {
  if (!name) return { name: null, color: "#cccccc", roughness: 0.8 };
  const custom = design?.materials?.[name];
  const base = DEFAULT_MATERIALS[name] || {};
  return { name, color: custom?.color || base.color || "#cccccc", roughness: custom?.roughness ?? base.roughness ?? 0.8, opacity: custom?.opacity ?? base.opacity ?? 1 };
}

export function registerMaterial(design, { name, color, roughness, opacity, category }) {
  if (!name) throw new Error("material name required");
  design.materials[name] = {
    color: color || DEFAULT_MATERIALS[name]?.color || "#cccccc",
    roughness: roughness ?? DEFAULT_MATERIALS[name]?.roughness ?? 0.8,
    opacity: opacity ?? DEFAULT_MATERIALS[name]?.opacity ?? 1,
    category: category || DEFAULT_MATERIALS[name]?.category || "custom",
  };
  design.version++;
  return design.materials[name];
}

export function applyMaterial(design, { name, color, target = "all", type, layer, id }) {
  if (!name) throw new Error("material name required");
  if (color || !design.materials[name]) registerMaterial(design, { name, color });
  let count = 0;
  for (const el of design.elements) {
    const match =
      (target === "all") ||
      (target === "type" && el.type === type) ||
      (target === "layer" && el.layer === layer) ||
      (target === "id" && el.id === id) ||
      (target === "selection" && Array.isArray(id) && id.includes(el.id));
    if (match && el.type !== "label") {
      el.material = name;
      count++;
    }
  }
  design.version++;
  return { applied: count, material: design.materials[name] };
}

export function listMaterials(design) {
  const used = new Map();
  for (const el of design.elements) {
    if (el.material) used.set(el.material, (used.get(el.material) || 0) + 1);
  }
  const names = new Set([...Object.keys(DEFAULT_MATERIALS), ...Object.keys(design.materials || {}), ...used.keys()]);
  return [...names].map((name) => ({
    name,
    ...resolveMaterial(design, name),
    custom: Boolean(design.materials?.[name]),
    usage: used.get(name) || 0,
  }));
}
