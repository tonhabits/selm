import { sha256Hex, stableStringify } from "./ids-lite.js";
import { makePolyline } from "./geometry.js";
import { validateLooseMesh } from "./geometry-kernel.js";
import { designBounds, designLooseGeometry } from "./loose-geometry.js";
import { designSummary } from "./design-graph.js";

export const PARAMETRIC_DEFAULTS = Object.freeze({
  version: "1.0",
  hashLen: 12,
  maxNodes: 128,
  maxEdges: 256,
  maxDepth: 16,
  maxItems: 10000,
  stamp: "1970-01-01T00:00:00",
});

export const PARAMETRIC_HONESTY_NOTES = Object.freeze([
  "Definisi parametrik SELM = data tree item/list/tree + solver berurutan + bake idempoten pure JS deterministik; bukan runtime GH2/Grasshopper dan tidak mengeksekusi komponen Grasshopper asli.",
  "Node curve/surface/loose hanya geometri longgar (polyline/mesh/label) lewat kernel SELM; surface = mesh grid quad terbuka (bukan NURBS/B-rep tertutup), tanpa boolean/offset.",
  "Bake menambah elemen ke design graph dengan id deterministik + bakeKey idempoten tanpa jam dinding; belum mengubah skema meta/export bytes (issue #152 terpisah).",
]);

export const PARAMETRIC_NODE_TYPES = Object.freeze({
  number: { inputs: [], outputs: ["out"], optional: [] },
  slider: { inputs: [], outputs: ["out"], optional: [] },
  vector: { inputs: ["x", "y", "z"], outputs: ["out"], optional: ["x", "y", "z"] },
  math: { inputs: ["a", "b"], outputs: ["out"], optional: [] },
  grid: { inputs: ["origin"], outputs: ["out"], optional: ["origin"] },
  curve: { inputs: ["points"], outputs: ["out"], optional: ["points"] },
  surface: { inputs: ["points"], outputs: ["out"], optional: ["points"] },
  loose: { inputs: ["element"], outputs: ["out"], optional: ["element"] },
  flatten: { inputs: ["in"], outputs: ["out"], optional: [] },
  graft: { inputs: ["in"], outputs: ["out"], optional: [] },
  simplify: { inputs: ["in"], outputs: ["out"], optional: [] },
  merge: { inputs: ["a", "b"], outputs: ["out"], optional: ["a", "b"], multi: ["a", "b"] },
  output: { inputs: ["elements"], outputs: ["out"], optional: ["elements"], multi: ["elements"] },
});

function normalizeOptions(opts) {
  const o = { ...PARAMETRIC_DEFAULTS, ...(opts && typeof opts === "object" && !Array.isArray(opts) ? opts : {}) };
  const num = (v, d, min) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= min ? n : d;
  };
  o.hashLen = Math.max(1, Math.min(64, Math.trunc(num(o.hashLen, PARAMETRIC_DEFAULTS.hashLen, 1))));
  o.maxNodes = Math.max(1, Math.trunc(num(o.maxNodes, PARAMETRIC_DEFAULTS.maxNodes, 1)));
  o.maxEdges = Math.max(1, Math.trunc(num(o.maxEdges, PARAMETRIC_DEFAULTS.maxEdges, 1)));
  o.maxDepth = Math.max(1, Math.trunc(num(o.maxDepth, PARAMETRIC_DEFAULTS.maxDepth, 1)));
  o.maxItems = Math.max(1, Math.trunc(num(o.maxItems, PARAMETRIC_DEFAULTS.maxItems, 1)));
  return o;
}

const round6 = (v) => Math.round(v * 1e6) / 1e6;

export function treePathKey(path) {
  return `{${(Array.isArray(path) ? path : []).join(";")}}`;
}

function validPath(path) {
  return Array.isArray(path) && path.length > 0 && path.every((n) => Number.isInteger(n) && n >= 0);
}

function comparePaths(a, b) {
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return a.length - b.length;
}

export function isDataTree(value) {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && Array.isArray(value.branches) && typeof value.kind === "string");
}

export function treeFromBranches(branches) {
  const map = new Map();
  for (const branch of branches || []) {
    const path = validPath(branch?.path) ? branch.path.slice() : [0];
    const items = Array.isArray(branch?.items) ? branch.items.slice() : [];
    const key = treePathKey(path);
    if (map.has(key)) map.get(key).items.push(...items);
    else map.set(key, { path, items });
  }
  const normalized = [...map.values()].sort((a, b) => comparePaths(a.path, b.path));
  const count = normalized.reduce((s, b) => s + b.items.length, 0);
  const kind = normalized.length > 1 ? "tree" : normalized.length === 1 && normalized[0].items.length === 1 ? "item" : "list";
  return { kind, branches: normalized, branchCount: normalized.length, count };
}

export function itemTree(value, path = [0]) {
  return { kind: "item", branches: [{ path: path.slice(), items: [value] }], branchCount: 1, count: 1 };
}

export function listTree(values, path = [0]) {
  const items = Array.isArray(values) ? values.slice() : [];
  return { kind: "list", branches: [{ path: path.slice(), items }], branchCount: 1, count: items.length };
}

export function normalizeDataTree(input) {
  if (isDataTree(input)) return treeFromBranches(input.branches);
  if (Array.isArray(input)) return listTree(input);
  return itemTree(input);
}

export function flattenTree(tree) {
  const t = normalizeDataTree(tree);
  const out = [];
  for (const branch of t.branches) out.push(...branch.items);
  return out;
}

export function graftTree(tree) {
  const t = normalizeDataTree(tree);
  const branches = [];
  for (const branch of t.branches) {
    for (let i = 0; i < branch.items.length; i++) branches.push({ path: [...branch.path, i], items: [branch.items[i]] });
  }
  return treeFromBranches(branches);
}

export function simplifyTree(tree) {
  const t = normalizeDataTree(tree);
  return treeFromBranches(t.branches.filter((b) => b.items.length > 0));
}

export function treeStats(tree, opts = {}) {
  const o = normalizeOptions(opts);
  const t = normalizeDataTree(tree);
  const maxDepth = t.branches.reduce((m, b) => Math.max(m, b.path.length), 0);
  const paths = t.branches.map((b) => treePathKey(b.path));
  return {
    kind: t.kind,
    branches: t.branchCount,
    items: t.count,
    maxDepth,
    paths,
    hash: sha256Hex(stableStringify({ branches: t.branches })).slice(0, o.hashLen),
  };
}

function firstItem(tree) {
  const t = normalizeDataTree(tree);
  for (const b of t.branches) if (b.items.length) return b.items[0];
  return undefined;
}

function branchItemsFor(tree, path) {
  const t = normalizeDataTree(tree);
  const found = t.branches.find((b) => treePathKey(b.path) === treePathKey(path));
  if (found) return found.items;
  if (t.branchCount === 1) return t.branches[0].items;
  return null;
}

function mapTreeUnary(tree, fn) {
  const t = normalizeDataTree(tree);
  const branches = [];
  for (const branch of t.branches) {
    const items = [];
    for (let i = 0; i < branch.items.length; i++) {
      try {
        items.push(fn(branch.items[i], branch.path, i));
      } catch (err) {
        throw new Error(`${err.message} (branch ${treePathKey(branch.path)} item ${i})`);
      }
    }
    branches.push({ path: branch.path, items });
  }
  return treeFromBranches(branches);
}

function mapTreeBinary(aTree, bTree, fn) {
  const a = normalizeDataTree(aTree), b = normalizeDataTree(bTree);
  const pathMap = new Map();
  for (const branch of [...a.branches, ...b.branches]) pathMap.set(treePathKey(branch.path), branch.path);
  const paths = [...pathMap.values()].sort(comparePaths);
  const branches = [];
  for (const path of paths) {
    const ai = branchItemsFor(a, path), bi = branchItemsFor(b, path);
    if (!ai || !bi) throw new Error(`Missing branch ${treePathKey(path)} in tree input`);
    let len;
    if (ai.length === bi.length) len = ai.length;
    else if (ai.length === 1) len = bi.length;
    else if (bi.length === 1) len = ai.length;
    else throw new Error(`Tree item count mismatch at branch ${treePathKey(path)} (${ai.length} vs ${bi.length})`);
    const items = [];
    for (let i = 0; i < len; i++) {
      const av = ai.length === 1 ? ai[0] : ai[i];
      const bv = bi.length === 1 ? bi[0] : bi[i];
      try {
        items.push(fn(av, bv));
      } catch (err) {
        throw new Error(`${err.message} (branch ${treePathKey(path)} item ${i})`);
      }
    }
    branches.push({ path, items });
  }
  return treeFromBranches(branches);
}

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toPoint(p, fallback = [0, 0, 0]) {
  if (Array.isArray(p)) return [num(p[0], fallback[0]), num(p[1], fallback[1]), num(p[2] ?? fallback[2], fallback[2])];
  if (p && typeof p === "object") return [num(p.x, fallback[0]), num(p.y, fallback[1]), num(p.z ?? fallback[2], fallback[2])];
  return fallback.slice();
}

function parseEndpoint(text) {
  const s = String(text ?? "");
  const idx = s.lastIndexOf(".");
  if (idx <= 0 || idx === s.length - 1) return null;
  return { node: s.slice(0, idx), socket: s.slice(idx + 1) };
}

function topologicalOrder(definition) {
  const nodes = definition.nodes;
  const byId = new Map(nodes.map((node, index) => [node.id, { node, index }]));
  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  const adjacency = new Map(nodes.map((node) => [node.id, []]));
  for (const edge of definition.edges) {
    const from = parseEndpoint(edge.from).node;
    const to = parseEndpoint(edge.to).node;
    adjacency.get(from).push(to);
    indegree.set(to, indegree.get(to) + 1);
  }
  const ready = nodes.filter((node) => indegree.get(node.id) === 0).map((node) => node.id);
  const order = [];
  while (ready.length) {
    const id = ready.shift();
    order.push(id);
    for (const target of adjacency.get(id)) {
      indegree.set(target, indegree.get(target) - 1);
      if (indegree.get(target) === 0) {
        const idx = byId.get(target).index;
        const pos = ready.findIndex((r) => byId.get(r).index > idx);
        if (pos < 0) ready.push(target); else ready.splice(pos, 0, target);
      }
    }
  }
  return order;
}

function depthOf(definition, order) {
  const depth = new Map(definition.nodes.map((n) => [n.id, 0]));
  const incoming = new Map(definition.nodes.map((n) => [n.id, []]));
  for (const edge of definition.edges) incoming.get(parseEndpoint(edge.to).node).push(parseEndpoint(edge.from).node);
  let max = 0;
  for (const id of order) {
    let d = 0;
    for (const src of incoming.get(id)) d = Math.max(d, (depth.get(src) || 0) + 1);
    depth.set(id, d);
    max = Math.max(max, d);
  }
  return max;
}

export function validateDefinition(definition) {
  const errors = [];
  if (!definition || typeof definition !== "object") return { ok: false, error: "Definition must be an object", errors: ["Definition must be an object"] };
  const nodes = Array.isArray(definition.nodes) ? definition.nodes : null;
  const edges = Array.isArray(definition.edges) ? definition.edges : null;
  if (!nodes) errors.push("Definition nodes must be an array");
  if (!edges) errors.push("Definition edges must be an array");
  if (!nodes || !edges) return { ok: false, error: errors[0], errors };
  if (nodes.length === 0) errors.push("Definition has no nodes");
  if (nodes.length > PARAMETRIC_DEFAULTS.maxNodes) errors.push(`Too many nodes: ${nodes.length} > ${PARAMETRIC_DEFAULTS.maxNodes}`);
  if (edges.length > PARAMETRIC_DEFAULTS.maxEdges) errors.push(`Too many edges: ${edges.length} > ${PARAMETRIC_DEFAULTS.maxEdges}`);
  const byId = new Map();
  nodes.forEach((node, index) => {
    if (!node || typeof node !== "object") { errors.push(`Node at index ${index} must be an object`); return; }
    const id = String(node.id ?? "");
    if (!id) { errors.push(`Node at index ${index} has no id`); return; }
    if (byId.has(id)) { errors.push(`Duplicate node id: ${id}`); return; }
    if (!PARAMETRIC_NODE_TYPES[node.type]) { errors.push(`Unknown node type: ${node.type} (node ${id})`); return; }
    byId.set(id, { node, index });
  });
  const incoming = new Map();
  const adjacency = new Map();
  for (const id of byId.keys()) { incoming.set(id, []); adjacency.set(id, []); }
  edges.forEach((edge, index) => {
    if (!edge || typeof edge !== "object") { errors.push(`Edge at index ${index} must be an object`); return; }
    const from = parseEndpoint(edge.from), to = parseEndpoint(edge.to);
    if (!from || !to) { errors.push(`Edge at index ${index} has invalid endpoint: ${edge.from} -> ${edge.to}`); return; }
    const source = byId.get(from.node), target = byId.get(to.node);
    if (!source) { errors.push(`Edge ${from.node} -> ${to.node} references unknown source node`); return; }
    if (!target) { errors.push(`Edge ${from.node} -> ${to.node} references unknown target node`); return; }
    if (!PARAMETRIC_NODE_TYPES[source.node.type].outputs.includes(from.socket)) { errors.push(`Unknown output socket ${from.socket} on node ${from.node}`); return; }
    if (!PARAMETRIC_NODE_TYPES[target.node.type].inputs.includes(to.socket)) { errors.push(`Unknown input socket ${to.socket} on node ${to.node}`); return; }
    incoming.get(to.node).push({ socket: to.socket, from: from.node });
    adjacency.get(from.node).push(to.node);
  });
  for (const [id, { node }] of byId.entries()) {
    const type = PARAMETRIC_NODE_TYPES[node.type];
    const optional = new Set(type.optional || []);
    const multi = new Set(type.multi || []);
    for (const socket of type.inputs) {
      const count = incoming.get(id).filter((e) => e.socket === socket).length;
      if (optional.has(socket)) {
        if (count > 1 && !multi.has(socket)) errors.push(`Node ${id} input ${socket} accepts at most one edge`);
      } else if (count === 0) {
        errors.push(`Node ${id} (${node.type}) missing required input: ${socket}`);
      } else if (count > 1 && !multi.has(socket)) {
        errors.push(`Node ${id} input ${socket} accepts one edge (got ${count})`);
      }
    }
  }
  if (errors.length === 0) {
    const indegree = new Map();
    for (const id of byId.keys()) indegree.set(id, 0);
    for (const list of adjacency.values()) for (const target of list) indegree.set(target, indegree.get(target) + 1);
    const ready = [...byId.entries()].filter(([id]) => indegree.get(id) === 0).sort((a, b) => a[1].index - b[1].index).map(([id]) => id);
    let visited = 0;
    while (ready.length) {
      const id = ready.shift();
      visited++;
      for (const target of adjacency.get(id)) {
        indegree.set(target, indegree.get(target) - 1);
        if (indegree.get(target) === 0) {
          const idx = byId.get(target).index;
          const pos = ready.findIndex((r) => byId.get(r).index > idx);
          if (pos < 0) ready.push(target); else ready.splice(pos, 0, target);
        }
      }
    }
    if (visited !== byId.size) errors.push("Definition contains a cycle");
    else {
      const order = topologicalOrder(definition);
      const depth = depthOf(definition, order);
      if (depth > PARAMETRIC_DEFAULTS.maxDepth) errors.push(`Definition depth ${depth} exceeds maxDepth ${PARAMETRIC_DEFAULTS.maxDepth}`);
    }
  }
  if (errors.length) return { ok: false, error: errors[0], errors };
  return { ok: true, errors: [], nodes: nodes.length, edges: edges.length };
}

export function definitionHash(definition, opts = {}) {
  const o = normalizeOptions(opts);
  return sha256Hex(stableStringify(definition)).slice(0, o.hashLen);
}

export function createSolverCache() {
  return { definitions: new Map() };
}

function normalizeGridPoints(tree) {
  const t = normalizeDataTree(tree);
  const rows = [];
  for (const branch of t.branches) rows.push(branch.items.map((p) => toPoint(p)));
  return { tree: t, rows };
}

export function solveDefinition(definition, opts = {}) {
  const o = normalizeOptions(opts);
  const cache = opts.cache;
  const store = cache?.definitions instanceof Map ? cache.definitions : cache instanceof Map ? cache : null;
  const key = store ? `def:${definitionHash(definition, o)}` : null;
  if (store && store.has(key)) {
    const hit = store.get(key);
    return { ...hit, cached: true };
  }
  const validation = validateDefinition(definition);
  if (!validation.ok) return { ok: false, error: validation.error, errors: validation.errors };
  const order = topologicalOrder(definition);
  const nodesById = new Map(definition.nodes.map((node) => [node.id, node]));
  const incoming = new Map(definition.nodes.map((node) => [node.id, []]));
  definition.edges.forEach((edge, index) => {
    const from = parseEndpoint(edge.from), to = parseEndpoint(edge.to);
    incoming.get(to.node).push({ socket: to.socket, from: from.node, index });
  });
  const values = new Map();
  try {
    for (const id of order) {
      const node = nodesById.get(id);
      const params = node.params || {};
      const edges = incoming.get(id).slice().sort((a, b) => a.index - b.index);
      const inputTree = (socket) => {
        const found = edges.find((e) => e.socket === socket);
        return found ? values.get(found.from) : undefined;
      };
      const inputTrees = (socket) => edges.filter((e) => e.socket === socket).map((e) => values.get(e.from));
      let value;
      if (node.type === "number") {
        value = itemTree(num(params.value, 0));
      } else if (node.type === "slider") {
        const min = num(params.min, 0), max = num(params.max, 10000), step = num(params.step, 100);
        const raw = Math.min(max, Math.max(min, num(params.value, min)));
        if (step > 0) {
          const snapped = min + Math.round((raw - min) / step) * step;
          value = itemTree(round6(Math.min(max, Math.max(min, snapped))));
        } else value = itemTree(raw);
      } else if (node.type === "vector") {
        const xt = inputTree("x") || itemTree(num(params.x, 0));
        const yt = inputTree("y") || itemTree(num(params.y, 0));
        const zt = inputTree("z") || itemTree(num(params.z, 0));
        const xy = mapTreeBinary(xt, yt, (x, y) => [x, y, 0]);
        const xyBranches = xy.branches;
        const pathMap = new Map();
        for (const b of [...xyBranches, ...normalizeDataTree(zt).branches]) pathMap.set(treePathKey(b.path), b.path);
        const paths = [...pathMap.values()].sort(comparePaths);
        const branches = [];
        for (const path of paths) {
          const xyItems = branchItemsFor(xy, path);
          const zItems = branchItemsFor(zt, path);
          if (!xyItems || !zItems) throw new Error(`Missing branch ${treePathKey(path)} in vector input`);
          let len;
          if (xyItems.length === zItems.length) len = xyItems.length;
          else if (xyItems.length === 1) len = zItems.length;
          else if (zItems.length === 1) len = xyItems.length;
          else throw new Error(`Tree item count mismatch at branch ${treePathKey(path)} (${xyItems.length} vs ${zItems.length})`);
          const items = [];
          for (let i = 0; i < len; i++) {
            const v = xyItems.length === 1 ? xyItems[0] : xyItems[i];
            const z = zItems.length === 1 ? zItems[0] : zItems[i];
            items.push([round6(v[0]), round6(v[1]), round6(z)]);
          }
          branches.push({ path, items });
        }
        value = treeFromBranches(branches);
      } else if (node.type === "math") {
        const a = inputTree("a") || itemTree(0), b = inputTree("b") || itemTree(0);
        const op = String(params.op || "add");
        value = mapTreeBinary(a, b, (av, bv) => {
          const x = num(av, 0), y = num(bv, 0);
          if (op === "add") return round6(x + y);
          if (op === "sub") return round6(x - y);
          if (op === "mul") return round6(x * y);
          if (op === "div") {
            if (y === 0) throw new Error(`Division by zero in node ${id}`);
            return round6(x / y);
          }
          throw new Error(`Unknown math op: ${op}`);
        });
      } else if (node.type === "grid") {
        const originTree = inputTree("origin");
        const origin = originTree ? toPoint(firstItem(originTree)) : [0, 0, 0];
        const rows = Math.floor(num(params.rows, 1));
        const cols = Math.floor(num(params.cols, 1));
        if (!(rows >= 1 && cols >= 1)) throw new Error(`Grid node ${id} needs rows/cols >= 1`);
        if (rows * cols > o.maxItems) throw new Error(`Grid node ${id} exceeds maxItems ${o.maxItems}`);
        const spacingX = num(params.spacingX, 1000), spacingY = num(params.spacingY, 1000);
        const branches = [];
        for (let r = 0; r < rows; r++) {
          const items = [];
          for (let c = 0; c < cols; c++) items.push([round6(origin[0] + c * spacingX), round6(origin[1] + r * spacingY), round6(origin[2])]);
          branches.push({ path: [r], items });
        }
        value = treeFromBranches(branches);
      } else if (node.type === "curve") {
        let source = inputTree("points");
        if (!source) {
          const pts = Array.isArray(params.points) ? params.points : [];
          if (pts.length < 2) throw new Error(`Curve node ${id} requires points input or >= 2 params.points`);
          source = listTree(pts);
        }
        const t = normalizeDataTree(source);
        const closed = params.closed === true;
        const name = String(params.name || "Parametric Curve");
        const branches = [];
        let idx = 0;
        for (const branch of t.branches) {
          if (branch.items.length < 2) throw new Error(`Curve node ${id} needs >= 2 points per branch ${treePathKey(branch.path)}`);
          idx++;
          const pts2 = branch.items.map((p) => {
            const q = toPoint(p);
            return [q[0], q[1]];
          });
          const el = makePolyline({ points: pts2, closed, layer: params.layer || "0", material: params.material ?? null, name: `${name} ${idx}` });
          branches.push({ path: branch.path, items: [{ ...el, id: `pd-${id}-${idx}` }] });
        }
        value = treeFromBranches(branches);
      } else if (node.type === "surface") {
        let source = inputTree("points");
        if (!source) {
          const pts = Array.isArray(params.points) ? params.points : [];
          if (pts.length < 4) throw new Error(`Surface node ${id} requires points input or >= 4 params.points`);
          source = listTree(pts);
        }
        const { rows } = normalizeGridPoints(source);
        let gridRows, gridCols, flat;
        if (rows.length > 1) {
          gridRows = rows.length;
          gridCols = rows[0].length;
          if (gridCols < 2 || rows.some((r) => r.length !== gridCols)) throw new Error(`Surface node ${id} needs equal >= 2 points per branch`);
          flat = rows.flat();
        } else {
          flat = rows[0] || [];
          gridRows = Math.max(1, Math.floor(num(params.rows, 2)));
          gridCols = Math.max(1, Math.floor(num(params.cols, Math.ceil(flat.length / gridRows))));
          if (gridRows < 2 || gridCols < 2 || flat.length !== gridRows * gridCols) throw new Error(`Surface node ${id} needs a rectangular grid (${gridRows}x${gridCols} != ${flat.length} points)`);
        }
        if (gridRows * gridCols > o.maxItems) throw new Error(`Surface node ${id} exceeds maxItems ${o.maxItems}`);
        const vertices = flat.map((p) => toPoint(p));
        const faces = [];
        for (let r = 0; r < gridRows - 1; r++) {
          for (let c = 0; c < gridCols - 1; c++) {
            faces.push([r * gridCols + c, r * gridCols + c + 1, (r + 1) * gridCols + c + 1, (r + 1) * gridCols + c]);
          }
        }
        const mesh = { vertices, faces };
        const check = validateLooseMesh(mesh, opts);
        if (check.issues.some((i) => ["invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range"].includes(i))) throw new Error(`Surface node ${id} produced invalid mesh: ${check.issues.join(", ")}`);
        const el = {
          id: `pd-${id}-1`,
          type: "mesh",
          name: String(params.name || "Parametric Surface"),
          layer: params.layer || "0",
          material: params.material ?? null,
          params: { mesh, rows: gridRows, cols: gridCols },
          solids: [],
        };
        value = itemTree(el);
      } else if (node.type === "loose") {
        const src = inputTree("element");
        if (src) {
          const t = normalizeDataTree(src);
          const branches = [];
          let idx = 0;
          for (const branch of t.branches) {
            const items = [];
            for (const el of branch.items) {
              if (!el || !["mesh", "polyline", "label"].includes(el.type)) throw new Error(`Loose node ${id} requires mesh/polyline/label element`);
              idx++;
              items.push({
                ...el,
                id: `pd-${id}-${idx}`,
                name: params.name ? String(params.name) : el.name,
                layer: params.layer || el.layer,
                material: params.material !== undefined ? params.material : el.material,
              });
            }
            branches.push({ path: branch.path, items });
          }
          value = treeFromBranches(branches);
        } else {
          if (!Array.isArray(params.vertices) || !Array.isArray(params.faces)) throw new Error(`Loose node ${id} requires element input or params.vertices/faces`);
          const mesh = { vertices: params.vertices, faces: params.faces };
          const check = validateLooseMesh(mesh, opts);
          if (check.issues.some((i) => ["invalid-mesh", "invalid-vertex", "invalid-face", "face-index-out-of-range"].includes(i))) throw new Error(`Loose node ${id} produced invalid mesh: ${check.issues.join(", ")}`);
          value = itemTree({
            id: `pd-${id}-1`,
            type: "mesh",
            name: String(params.name || "Parametric Loose Mesh"),
            layer: params.layer || "0",
            material: params.material ?? null,
            params: { mesh },
            solids: [],
          });
        }
      } else if (node.type === "flatten") {
        value = listTree(flattenTree(inputTree("in")));
      } else if (node.type === "graft") {
        value = graftTree(inputTree("in"));
      } else if (node.type === "simplify") {
        value = simplifyTree(inputTree("in"));
      } else if (node.type === "merge") {
        const branches = [];
        for (const t of [...inputTrees("a"), ...inputTrees("b")]) branches.push(...normalizeDataTree(t).branches);
        value = treeFromBranches(branches);
      } else if (node.type === "output") {
        const items = [];
        for (const t of inputTrees("elements")) items.push(...flattenTree(t));
        value = listTree(items);
      } else {
        throw new Error(`Unknown node type: ${node.type}`);
      }
      values.set(id, value);
    }
  } catch (err) {
    const message = err?.message || String(err);
    return { ok: false, error: message, errors: [message] };
  }
  const outputNodes = definition.nodes.filter((node) => node.type === "output");
  const elements = [];
  for (const node of outputNodes) {
    const t = values.get(node.id);
    if (t) elements.push(...flattenTree(t));
  }
  if (elements.length === 0) return { ok: false, error: "No elements in definition output" };
  const byType = {};
  for (const el of elements) byType[el.type] = (byType[el.type] || 0) + 1;
  const bounds = designBounds({ elements });
  const loose = designLooseGeometry({ elements }).summary;
  const nodeSummaries = {};
  for (const id of order) nodeSummaries[id] = treeStats(values.get(id), o);
  const counts = { nodes: definition.nodes.length, edges: definition.edges.length, elements: elements.length, byType };
  const hash = sha256Hex(stableStringify({
    version: PARAMETRIC_DEFAULTS.version,
    order,
    elements: elements.map((el) => ({ id: el.id, type: el.type, name: el.name, layer: el.layer, material: el.material, params: el.params, solids: el.solids })),
    counts,
    bounds,
  })).slice(0, o.hashLen);
  const result = {
    ok: true,
    version: PARAMETRIC_DEFAULTS.version,
    nodes: definition.nodes.length,
    edges: definition.edges.length,
    order,
    elements,
    counts,
    bounds: { min: bounds.min, max: bounds.max, size: [bounds.w, bounds.d, bounds.h] },
    loose: { elements: loose.elements, points: loose.points, polylines: loose.polylines, openPolylines: loose.openPolylines, closedPolylines: loose.closedPolylines, meshes: loose.meshes, openShells: loose.openShells, nonManifoldEdges: loose.nonManifoldEdges, invalid: loose.invalid, hash: loose.hash },
    nodeSummaries,
    hash,
    cached: false,
  };
  if (store) store.set(key, result);
  return result;
}

const pad4 = (n) => String(n).padStart(4, "0");

export function bakeDefinition(result, design, opts = {}) {
  if (!result || !result.ok || !Array.isArray(result.elements)) return { ok: false, error: "Invalid solve result" };
  if (!design || !Array.isArray(design.elements)) return { ok: false, error: "Invalid design graph" };
  const prefix = String(opts.prefix || "bake");
  const existingKeys = new Set(design.elements.map((e) => e?.params?.bakeKey).filter(Boolean));
  const usedIds = new Set(design.elements.map((e) => e?.id));
  const ids = [];
  let baked = 0, skipped = 0;
  const nextId = () => {
    let n = 1;
    while (usedIds.has(`${prefix}_${pad4(n)}`)) n++;
    return `${prefix}_${pad4(n)}`;
  };
  for (let i = 0; i < result.elements.length; i++) {
    const src = result.elements[i];
    const bakeKey = `${result.hash}:${i}`;
    if (existingKeys.has(bakeKey)) { skipped++; continue; }
    const id = nextId();
    const el = JSON.parse(JSON.stringify(src));
    el.id = id;
    if (opts.layer) el.layer = String(opts.layer);
    if (opts.material !== undefined) el.material = opts.material;
    el.params = { ...(el.params || {}), bakeKey };
    design.elements.push(el);
    usedIds.add(id);
    existingKeys.add(bakeKey);
    ids.push(id);
    baked++;
  }
  if (baked > 0) design.version = (design.version || 0) + 1;
  const designHash = sha256Hex(stableStringify(designSummary(design))).slice(0, normalizeOptions(opts).hashLen);
  const hash = sha256Hex(stableStringify({ baked, skipped, ids, designHash })).slice(0, normalizeOptions(opts).hashLen);
  return { ok: true, baked, skipped, ids, hash, designHash, design, loose: designLooseGeometry(design).summary };
}

export function exampleDefinition() {
  return {
    version: PARAMETRIC_DEFAULTS.version,
    nodes: [
      { id: "origin", type: "vector", params: { x: 0, y: 0, z: 0 } },
      { id: "grid", type: "grid", params: { rows: 2, cols: 3, spacingX: 2000, spacingY: 1500 } },
      { id: "curves", type: "curve", params: { closed: false, name: "Grid Curve", layer: "0", material: null } },
      { id: "surface", type: "surface", params: { name: "Grid Surface", layer: "A-FLOOR", material: "concrete" } },
      { id: "loose", type: "loose", params: { name: "Loose Surface", layer: "A-FLOOR", material: "concrete" } },
      { id: "out", type: "output" },
    ],
    edges: [
      { from: "origin.out", to: "grid.origin" },
      { from: "grid.out", to: "curves.points" },
      { from: "grid.out", to: "surface.points" },
      { from: "surface.out", to: "loose.element" },
      { from: "curves.out", to: "out.elements" },
      { from: "loose.out", to: "out.elements" },
    ],
  };
}
