import { createHash } from "node:crypto";
import { makeWall, makeFloor } from "./geometry.js";

export const NODEGRAPH_DEFAULTS = { VERSION: "1.0", MAX_NODES: 64, MAX_EDGES: 128, MAX_DEPTH: 16 };

export const NODEGRAPH_TYPES = {
  number: { inputs: [], outputs: ["out"], params: { value: 0 } },
  slider: { inputs: [], outputs: ["out"], params: { min: 0, max: 10000, step: 100, value: 0 } },
  vector: { inputs: ["x", "y", "z"], outputs: ["out"], optional: ["x", "y", "z"], params: { x: 0, y: 0, z: 0 } },
  math: { inputs: ["a", "b"], outputs: ["out"], params: { op: "add" } },
  wall: { inputs: ["start", "end", "thickness", "height"], outputs: ["out"], params: {} },
  floor: { inputs: ["origin", "width", "depth", "thickness"], outputs: ["out"], params: {} },
  grid: { inputs: ["origin"], outputs: ["out"], optional: ["origin"], params: { rows: 1, cols: 1, spacingX: 1000, spacingY: 1000 } },
  material: { inputs: ["element"], outputs: ["out"], params: { name: "brick" } },
  merge: { inputs: ["a", "b"], outputs: ["out"], multi: ["a", "b"], optional: ["a", "b"], params: {} },
  output: { inputs: ["elements"], outputs: ["out"], multi: ["elements"], optional: ["elements"], params: {} },
};

export const NODEGRAPH_HONESTY_NOTES = [
  "Iterasi pertama = evaluator deterministik + graph contoh + API/UI ringkasan; bukan kanvas drag-and-drop.",
  "Hanya 10 tipe node; tanpa loop/recursion/custom script; grid hanya menghasilkan titik.",
  "Tidak ada sinkronisasi dua arah dengan Grasshopper/Dynamo; graph SELM berdiri sendiri.",
];

function sha12(input) {
  return createHash("sha256").update(input).digest("hex").slice(0, 12);
}

function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === "object") {
    const out = {};
    for (const key of Object.keys(value).sort()) out[key] = stableValue(value[key]);
    return out;
  }
  return value;
}

function parseEndpoint(text) {
  const s = String(text ?? "");
  const idx = s.lastIndexOf(".");
  if (idx <= 0 || idx === s.length - 1) return null;
  return { node: s.slice(0, idx), socket: s.slice(idx + 1) };
}

export function validateNodeGraph(graph) {
  const errors = [];
  if (!graph || typeof graph !== "object") return { ok: false, error: "Graph must be an object", errors: ["Graph must be an object"] };
  const nodes = Array.isArray(graph.nodes) ? graph.nodes : null;
  const edges = Array.isArray(graph.edges) ? graph.edges : null;
  if (!nodes) errors.push("Graph nodes must be an array");
  if (!edges) errors.push("Graph edges must be an array");
  if (!nodes || !edges) return { ok: false, error: errors[0], errors };
  if (nodes.length === 0) errors.push("Graph has no nodes");
  if (nodes.length > NODEGRAPH_DEFAULTS.MAX_NODES) errors.push(`Too many nodes: ${nodes.length} > ${NODEGRAPH_DEFAULTS.MAX_NODES}`);
  if (edges.length > NODEGRAPH_DEFAULTS.MAX_EDGES) errors.push(`Too many edges: ${edges.length} > ${NODEGRAPH_DEFAULTS.MAX_EDGES}`);
  const byId = new Map();
  nodes.forEach((node, index) => {
    if (!node || typeof node !== "object") { errors.push(`Node at index ${index} must be an object`); return; }
    const id = String(node.id ?? "");
    if (!id) { errors.push(`Node at index ${index} has no id`); return; }
    if (byId.has(id)) { errors.push(`Duplicate node id: ${id}`); return; }
    if (!NODEGRAPH_TYPES[node.type]) { errors.push(`Unknown node type: ${node.type} (node ${id})`); return; }
    byId.set(id, { node, index });
  });
  const incoming = new Map();
  const adjacency = new Map();
  for (const id of byId.keys()) { incoming.set(id, []); adjacency.set(id, []); }
  edges.forEach((edge, index) => {
    if (!edge || typeof edge !== "object") { errors.push(`Edge at index ${index} must be an object`); return; }
    const from = parseEndpoint(edge.from);
    const to = parseEndpoint(edge.to);
    if (!from || !to) { errors.push(`Edge at index ${index} has invalid endpoint: ${edge.from} -> ${edge.to}`); return; }
    const source = byId.get(from.node);
    const target = byId.get(to.node);
    if (!source) { errors.push(`Edge ${from.node} -> ${to.node} references unknown source node`); return; }
    if (!target) { errors.push(`Edge ${from.node} -> ${to.node} references unknown target node`); return; }
    const sourceType = NODEGRAPH_TYPES[source.node.type];
    if (!sourceType.outputs.includes(from.socket)) { errors.push(`Unknown output socket ${from.socket} on node ${from.node}`); return; }
    const targetType = NODEGRAPH_TYPES[target.node.type];
    if (!targetType.inputs.includes(to.socket)) { errors.push(`Unknown input socket ${to.socket} on node ${to.node}`); return; }
    incoming.get(to.node).push({ socket: to.socket, from: from.node });
    adjacency.get(from.node).push(to.node);
  });
  for (const [id, { node }] of byId.entries()) {
    const type = NODEGRAPH_TYPES[node.type];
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
    if (visited !== byId.size) errors.push("Graph contains a cycle");
  }
  if (errors.length) return { ok: false, error: errors[0], errors };
  return { ok: true, errors: [], nodes: nodes.length, edges: edges.length };
}

function topologicalOrder(graph) {
  const nodes = graph.nodes;
  const byId = new Map(nodes.map((node, index) => [node.id, { node, index }]));
  const indegree = new Map(nodes.map((node) => [node.id, 0]));
  const adjacency = new Map(nodes.map((node) => [node.id, []]));
  for (const edge of graph.edges) {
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

function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function flattenOneLevel(values) {
  const out = [];
  for (const value of values) {
    if (Array.isArray(value)) out.push(...value);
    else if (value !== undefined && value !== null) out.push(value);
  }
  return out;
}

function elementBounds(elements) {
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const el of elements) {
    for (const solid of el.solids || []) {
      for (const v of solid.vertices || []) {
        for (let i = 0; i < 3; i++) {
          if (v[i] < min[i]) min[i] = v[i];
          if (v[i] > max[i]) max[i] = v[i];
        }
      }
    }
  }
  if (!Number.isFinite(min[0])) { min = [0, 0, 0]; max = [0, 0, 0]; }
  return { min, max, size: [max[0] - min[0], max[1] - min[1], max[2] - min[2]] };
}

export function evalNodeGraph(graph) {
  const validation = validateNodeGraph(graph);
  if (!validation.ok) return { ok: false, error: validation.error, errors: validation.errors };
  const order = topologicalOrder(graph);
  const nodesById = new Map(graph.nodes.map((node) => [node.id, node]));
  const incoming = new Map(graph.nodes.map((node) => [node.id, []]));
  graph.edges.forEach((edge, index) => {
    const from = parseEndpoint(edge.from);
    const to = parseEndpoint(edge.to);
    incoming.get(to.node).push({ socket: to.socket, from: from.node, index });
  });
  const outputs = new Map();
  let wallCount = 0;
  for (const id of order) {
    const node = nodesById.get(id);
    const params = node.params || {};
    const edges = incoming.get(id).slice().sort((a, b) => a.index - b.index);
    const inputValue = (socket) => {
      const found = edges.filter((e) => e.socket === socket);
      if (!found.length) return undefined;
      return outputs.get(found[0].from);
    };
    const inputValues = (socket) => edges.filter((e) => e.socket === socket).map((e) => outputs.get(e.from));
    let value;
    if (node.type === "number") {
      value = num(params.value, 0);
    } else if (node.type === "slider") {
      const min = num(params.min, 0);
      const max = num(params.max, 10000);
      const step = num(params.step, 100);
      const raw = Math.min(max, Math.max(min, num(params.value, min)));
      if (step > 0) {
        const snapped = min + Math.round((raw - min) / step) * step;
        value = Number(Math.min(max, Math.max(min, snapped)).toFixed(6));
      } else {
        value = raw;
      }
    } else if (node.type === "vector") {
      value = ["x", "y", "z"].map((axis) => {
        const v = inputValue(axis);
        return v === undefined ? num(params[axis], 0) : num(v, 0);
      });
    } else if (node.type === "math") {
      const a = num(inputValue("a"), 0);
      const b = num(inputValue("b"), 0);
      const op = String(params.op || "add");
      if (op === "add") value = a + b;
      else if (op === "sub") value = a - b;
      else if (op === "mul") value = a * b;
      else if (op === "div") {
        if (b === 0) return { ok: false, error: `Division by zero in node ${id}`, errors: [`Division by zero in node ${id}`] };
        value = a / b;
      } else {
        return { ok: false, error: `Unknown math op: ${op}`, errors: [`Unknown math op: ${op}`] };
      }
      value = Number(value.toFixed(6));
    } else if (node.type === "wall") {
      const start = inputValue("start");
      const end = inputValue("end");
      if (!Array.isArray(start) || !Array.isArray(end)) return { ok: false, error: `Node ${id} requires vector start/end`, errors: [`Node ${id} requires vector start/end`] };
      wallCount += 1;
      const el = makeWall({
        start: [num(start[0]), num(start[1])],
        end: [num(end[0]), num(end[1])],
        thickness: num(inputValue("thickness"), 150),
        height: num(inputValue("height"), 2800),
        name: `Node Wall ${wallCount}`,
      });
      value = { ...el, id: `ng-${id}` };
    } else if (node.type === "floor") {
      const origin = inputValue("origin") || [0, 0, 0];
      const width = num(inputValue("width"), 1000);
      const depth = num(inputValue("depth"), 1000);
      const thickness = num(inputValue("thickness"), 150);
      const [x, y, z] = [num(origin[0]), num(origin[1]), num(origin[2])];
      const el = makeFloor({
        polygon: [[x, y], [x + width, y], [x + width, y + depth], [x, y + depth]],
        thickness,
        z,
        name: "Node Floor",
      });
      value = { ...el, id: `ng-${id}` };
    } else if (node.type === "grid") {
      const rows = Math.max(0, Math.floor(num(params.rows, 1)));
      const cols = Math.max(0, Math.floor(num(params.cols, 1)));
      const spacingX = num(params.spacingX, 1000);
      const spacingY = num(params.spacingY, 1000);
      const origin = inputValue("origin") || [0, 0, 0];
      const points = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          points.push({ x: num(origin[0]) + c * spacingX, y: num(origin[1]) + r * spacingY, z: num(origin[2]) });
        }
      }
      value = points;
    } else if (node.type === "material") {
      const name = String(params.name || "brick");
      const input = inputValue("element");
      if (Array.isArray(input)) value = input.map((el) => ({ ...el, material: name }));
      else if (input && typeof input === "object") value = { ...input, material: name };
      else return { ok: false, error: `Node ${id} requires an element input`, errors: [`Node ${id} requires an element input`] };
    } else if (node.type === "merge") {
      const vals = [...inputValues("a"), ...inputValues("b")];
      value = flattenOneLevel(vals);
    } else if (node.type === "output") {
      value = flattenOneLevel(inputValues("elements"));
    } else {
      return { ok: false, error: `Unknown node type: ${node.type}`, errors: [`Unknown node type: ${node.type}`] };
    }
    outputs.set(id, value);
  }
  const outputNodes = graph.nodes.filter((node) => node.type === "output");
  const elements = flattenOneLevel(outputNodes.map((node) => outputs.get(node.id)));
  if (elements.length === 0) return { ok: false, error: "No elements in graph output" };
  const walls = elements.filter((el) => el.type === "wall").length;
  const floors = elements.filter((el) => el.type === "floor").length;
  const bounds = elementBounds(elements);
  const counts = { nodes: graph.nodes.length, edges: graph.edges.length, walls, floors, elements: elements.length };
  const hash = sha12(JSON.stringify(stableValue({
    version: NODEGRAPH_DEFAULTS.VERSION,
    nodeCount: graph.nodes.length,
    edgeCount: graph.edges.length,
    order,
    elements: elements.map((el) => ({ type: el.type, name: el.name, material: el.material, layer: el.layer })),
    bounds,
  })));
  return { ok: true, version: NODEGRAPH_DEFAULTS.VERSION, nodes: graph.nodes.length, edges: graph.edges.length, order, elements, counts, bounds, hash };
}

export function exampleNodeGraph() {
  return {
    version: NODEGRAPH_DEFAULTS.VERSION,
    nodes: [
      { id: "w", type: "slider", params: { min: 1000, max: 20000, step: 100, value: 10000 } },
      { id: "d", type: "slider", params: { min: 1000, max: 20000, step: 100, value: 8000 } },
      { id: "h", type: "slider", params: { min: 2400, max: 4000, step: 100, value: 2800 } },
      { id: "t", type: "number", params: { value: 150 } },
      { id: "o", type: "vector", params: { x: 0, y: 0, z: 0 } },
      { id: "vw", type: "vector", params: { x: 0, y: 0, z: 0 } },
      { id: "vd", type: "vector", params: { x: 0, y: 0, z: 0 } },
      { id: "vd2", type: "vector", params: { x: 0, y: 0, z: 0 } },
      { id: "wall1", type: "wall" },
      { id: "wall2", type: "wall" },
      { id: "wall3", type: "wall" },
      { id: "wall4", type: "wall" },
      { id: "floor", type: "floor" },
      { id: "out", type: "output" },
    ],
    edges: [
      { from: "w.out", to: "vw.x" },
      { from: "w.out", to: "vd.x" },
      { from: "d.out", to: "vd.y" },
      { from: "d.out", to: "vd2.y" },
      { from: "o.out", to: "wall1.start" },
      { from: "vw.out", to: "wall1.end" },
      { from: "t.out", to: "wall1.thickness" },
      { from: "h.out", to: "wall1.height" },
      { from: "vw.out", to: "wall2.start" },
      { from: "vd.out", to: "wall2.end" },
      { from: "t.out", to: "wall2.thickness" },
      { from: "h.out", to: "wall2.height" },
      { from: "vd.out", to: "wall3.start" },
      { from: "vd2.out", to: "wall3.end" },
      { from: "t.out", to: "wall3.thickness" },
      { from: "h.out", to: "wall3.height" },
      { from: "vd2.out", to: "wall4.start" },
      { from: "o.out", to: "wall4.end" },
      { from: "t.out", to: "wall4.thickness" },
      { from: "h.out", to: "wall4.height" },
      { from: "o.out", to: "floor.origin" },
      { from: "w.out", to: "floor.width" },
      { from: "d.out", to: "floor.depth" },
      { from: "t.out", to: "floor.thickness" },
      { from: "wall1.out", to: "out.elements" },
      { from: "wall2.out", to: "out.elements" },
      { from: "wall3.out", to: "out.elements" },
      { from: "wall4.out", to: "out.elements" },
      { from: "floor.out", to: "out.elements" },
    ],
  };
}
