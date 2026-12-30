export const FEATURE_TREE_KINDS = ["group", "element"];

const NO_LAYER = "(no layer)";

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

const rotr = (x, n) => ((x >>> n) | (x << (32 - n))) >>> 0;

function sha256Hex(text) {
  const bytes = new TextEncoder().encode(String(text));
  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const data = new Uint8Array(paddedLen);
  data.set(bytes);
  data[bytes.length] = 0x80;
  const view = new DataView(data.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000));
  view.setUint32(paddedLen - 4, bitLen >>> 0);
  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);
  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + temp1) >>> 0;
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, "0")).join("");
}

const cmpId = (a, b) => {
  const x = String(a?.id ?? "");
  const y = String(b?.id ?? "");
  return x < y ? -1 : x > y ? 1 : 0;
};

function layerOf(el) {
  const raw = el?.layer;
  if (raw === undefined || raw === null || raw === "") return NO_LAYER;
  return String(raw);
}

export function buildFeatureTree(design) {
  const d = design && typeof design === "object" ? design : {};
  const layers = d.layers && typeof d.layers === "object" ? d.layers : {};
  const elements = Array.isArray(d.elements) ? d.elements : [];
  const knownOrder = Object.keys(layers);
  const known = new Set(knownOrder);
  const buckets = new Map();
  for (const layer of knownOrder) buckets.set(layer, []);
  for (const el of elements) {
    const layer = layerOf(el);
    if (!buckets.has(layer)) buckets.set(layer, []);
    buckets.get(layer).push(el);
  }
  const unknown = [...buckets.keys()].filter((l) => !known.has(l) && buckets.get(l).length > 0).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  const groupLayers = [
    ...knownOrder.filter((l) => buckets.get(l).length > 0),
    ...unknown,
  ];
  const children = groupLayers.map((layer) => {
    const def = layers[layer];
    const visible = def && typeof def === "object" && def.visible === false ? false : true;
    const leaves = buckets.get(layer).slice().sort(cmpId).map((el) => ({
      kind: "element",
      id: el.id ?? "",
      type: el.type ?? null,
      name: el.name ?? el.id ?? "",
      layer,
      count: 1,
    }));
    return {
      kind: "group",
      id: `tree:layer:${layer}`,
      label: layer,
      layer,
      visible,
      count: leaves.length,
      children: leaves,
    };
  });
  const count = children.reduce((sum, group) => sum + group.count, 0);
  return {
    kind: "group",
    id: "tree:root",
    label: String(d.name ?? "Untitled"),
    count,
    children,
  };
}

export function flattenFeatureTree(tree) {
  const rows = [];
  const visit = (node, depth) => {
    if (!node || typeof node !== "object") return;
    const isGroup = node.kind === "group";
    rows.push({
      depth,
      id: node.id ?? "",
      kind: node.kind ?? "",
      label: isGroup ? (node.label ?? "") : (node.name ?? ""),
      type: isGroup ? null : (node.type ?? null),
      layer: node.layer ?? null,
      count: node.count ?? 0,
    });
    for (const child of node.children || []) visit(child, depth + 1);
  };
  visit(tree, 0);
  return rows;
}

export function searchFeatureTree(tree, query) {
  if (!tree || typeof tree !== "object") return tree;
  const q = String(query ?? "").trim().toLowerCase();
  if (!q) return tree;
  const hit = (...values) => values.some((v) => v !== undefined && v !== null && String(v).toLowerCase().includes(q));
  const visit = (node) => {
    if (node.kind === "element") {
      return hit(node.name, node.id, node.type, node.layer) ? { ...node } : null;
    }
    const children = [];
    for (const child of node.children || []) {
      const found = visit(child);
      if (found) children.push(found);
    }
    const selfHit = hit(node.label, node.id, node.layer);
    const isRoot = node.id === "tree:root";
    if (!isRoot && !selfHit && children.length === 0) return null;
    return { ...node, count: children.reduce((sum, child) => sum + (child.count || 0), 0), children };
  };
  const result = visit(tree);
  return result || { ...tree, count: 0, children: [] };
}

export function featureTreeSummary(design) {
  const tree = buildFeatureTree(design);
  const rows = flattenFeatureTree(tree);
  const groups = (tree.children || []).length;
  const elements = rows.filter((row) => row.kind === "element").length;
  const maxDepth = rows.reduce((max, row) => Math.max(max, row.depth), 0);
  const byLayer = {};
  for (const group of tree.children || []) byLayer[group.layer] = group.count;
  const layers = design?.layers && typeof design.layers === "object" ? design.layers : {};
  const usedLayers = new Set((Array.isArray(design?.elements) ? design.elements : []).map(layerOf));
  const emptyGroups = Object.keys(layers).filter((layer) => !usedLayers.has(layer)).length;
  const hash = sha256Hex(JSON.stringify(tree)).slice(0, 12);
  return { groups, elements, maxDepth, byLayer, emptyGroups, hash };
}

export function featureTreeToCSV(tree) {
  const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = ["path,kind,id,type,count"];
  const walk = (node, parentPath) => {
    if (!node || typeof node !== "object") return;
    const isGroup = node.kind === "group";
    const label = isGroup ? (node.label ?? "") : (node.name ?? "");
    const path = [...parentPath, label];
    lines.push([path.join(" / "), node.kind ?? "", node.id ?? "", node.type ?? "", node.count ?? 0].map(q).join(","));
    for (const child of node.children || []) walk(child, path);
  };
  walk(tree, []);
  return lines.join("\n").replace(/\r\n?/g, "\n");
}

export function toggleFeatureGroup(design, layer, visible) {
  const layers = design?.layers;
  if (!layers || typeof layers !== "object" || !Object.prototype.hasOwnProperty.call(layers, layer)) return null;
  const entry = layers[layer];
  if (!entry || typeof entry !== "object") return null;
  entry.visible = !!visible;
  return entry;
}
