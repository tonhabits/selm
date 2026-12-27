import { seededRandom } from "../core/math.js";

const NUM = "0123456789.-";
const STR = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-";
const HEX = "0123456789abcdefABCDEF";
const DATE = "0123456789-";
const POINTS = "0123456789.,;-";
const OPEN = "0123456789:;.-";

export const COMMANDS = {
  PROJECT: { required: ["name"], keys: { name: { type: "string" } } },
  UNITS: { required: ["units"], keys: { units: { type: "enum", values: ["mm", "cm", "m"] } } },
  MATERIAL: { required: ["name"], keys: { name: { type: "string" }, color: { type: "color" }, roughness: { type: "number" }, opacity: { type: "number" } } },
  ROOM: { required: ["name", "x", "y", "w", "h"], keys: { name: { type: "string" }, x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, h: { type: "number" }, material: { type: "enum", values: ["brick", "concrete", "wood", "tile", "plaster"] }, floorThickness: { type: "number" } } },
  WALL: { required: ["x1", "y1", "x2", "y2"], keys: { x1: { type: "number" }, y1: { type: "number" }, x2: { type: "number" }, y2: { type: "number" }, thickness: { type: "number" }, height: { type: "number" }, base: { type: "number" }, material: { type: "enum", values: ["brick", "concrete", "wood", "plaster", "steel"] }, layer: { type: "string" }, openings: { type: "openings" } } },
  DOOR: { required: ["x", "y"], keys: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, height: { type: "number" }, angle: { type: "number" }, label: { type: "string" } } },
  WINDOW: { required: ["x", "y"], keys: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, height: { type: "number" }, sill: { type: "number" }, angle: { type: "number" }, label: { type: "string" } } },
  AUTOWALL: { required: [], keys: { thickness: { type: "number" }, height: { type: "number" } } },
  COLUMN: { required: ["x", "y"], keys: { x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, d: { type: "number" }, height: { type: "number" }, z: { type: "number" }, material: { type: "enum", values: ["concrete", "steel", "wood"] } } },
  BEAM: { required: ["x1", "y1", "x2", "y2"], keys: { x1: { type: "number" }, y1: { type: "number" }, x2: { type: "number" }, y2: { type: "number" }, width: { type: "number" }, depth: { type: "number" }, z: { type: "number" }, material: { type: "enum", values: ["concrete", "steel", "wood"] } } },
  STAIR: { required: ["x", "y"], keys: { x: { type: "number" }, y: { type: "number" }, width: { type: "number" }, run: { type: "number" }, rise: { type: "number" }, steps: { type: "number" }, direction: { type: "enum", values: ["x", "y"] }, material: { type: "enum", values: ["concrete", "wood", "steel"] } } },
  ROOF: { required: ["x", "y", "w", "d"], keys: { type: { type: "enum", values: ["gable", "hip", "flat"] }, x: { type: "number" }, y: { type: "number" }, w: { type: "number" }, d: { type: "number" }, pitch: { type: "number" }, overhang: { type: "number" }, baseZ: { type: "number" }, material: { type: "enum", values: ["tile", "concrete", "steel", "wood"] } } },
  ROAD: { required: ["x1", "y1", "x2", "y2"], keys: { x1: { type: "number" }, y1: { type: "number" }, x2: { type: "number" }, y2: { type: "number" }, z1: { type: "number" }, z2: { type: "number" }, width: { type: "number" }, thickness: { type: "number" }, curb: { type: "number" }, curbHeight: { type: "number" }, markings: { type: "boolean" }, material: { type: "enum", values: ["asphalt", "concrete"] } } },
  ASSET: { required: ["type", "x", "y"], keys: { type: { type: "enum", values: ["table", "chair", "sofa", "bed", "cabinet", "tree", "lamp", "car"] }, x: { type: "number" }, y: { type: "number" }, z: { type: "number" }, rot: { type: "number" }, scale: { type: "number" }, material: { type: "enum", values: ["wood", "fabric", "steel", "grass"] } } },
  LABEL: { required: ["text", "x", "y"], keys: { text: { type: "string" }, x: { type: "number" }, y: { type: "number" }, z: { type: "number" } } },
  POLYLINE: { required: ["points"], keys: { points: { type: "points" }, closed: { type: "boolean" }, layer: { type: "string" } } },
  SUNLIGHT: { required: [], keys: { date: { type: "date" }, lat: { type: "number" }, lon: { type: "number" }, tz: { type: "number" }, step: { type: "number" }, start: { type: "number" }, end: { type: "number" }, interval: { type: "number" } } },
  CLEANUP: { required: [], keys: {} },
};

const CHARSETS = { number: NUM, string: STR, color: HEX, date: DATE, points: POINTS, openings: OPEN };
const MAX_LEN = { number: 8, string: 16, color: 7, date: 10, points: 48, openings: 48 };

function maxValueLen(type) {
  return MAX_LEN[type] || 16;
}

function valueValid(type, value) {
  if (!value) return false;
  switch (type) {
    case "number": return /^-?\d+(\.\d+)?$/.test(value);
    case "string": return /^[A-Za-z0-9_-]+$/.test(value);
    case "color": return /^#[0-9a-fA-F]{6}$/.test(value);
    case "date": return /^\d{4}-\d{2}-\d{2}$/.test(value);
    case "points": return /^-?\d+(\.\d+)?,-?\d+(\.\d+)?(;-?\d+(\.\d+)?,-?\d+(\.\d+)?)*$/.test(value);
    case "openings": return /^\d+:\d+(:\d+:\d+)?(;\d+:\d+(:\d+:\d+)?)*$/.test(value);
    case "boolean": return value === "true" || value === "false";
    case "enum": return true;
    default: return false;
  }
}

function valuePrefixAllowed(type, prefix, spec) {
  const allowed = new Set();
  if (type === "enum") {
    for (const v of spec.values) if (v.startsWith(prefix)) allowed.add(v[prefix.length]);
    return allowed;
  }
  if (type === "boolean") {
    for (const v of ["true", "false"]) if (v.startsWith(prefix)) allowed.add(v[prefix.length]);
    return allowed;
  }
  if (type === "color") {
    if (prefix === "") return new Set(["#"]);
    if (prefix[0] !== "#") return allowed;
    if (prefix.length < 7) for (const c of HEX) allowed.add(c);
    return allowed;
  }
  if (type === "number") {
    if (prefix === "") return new Set("0123456789-".split(""));
    if (prefix === "-") return new Set("0123456789".split(""));
    if (prefix.includes(".")) return new Set("0123456789".split(""));
    return new Set("0123456789.".split(""));
  }
  if (type === "date") {
    if (prefix.length === 4 || prefix.length === 7) return new Set(["-"]);
    if (prefix.length < 10) return new Set("0123456789".split(""));
    return allowed;
  }
  const charset = CHARSETS[type] || "";
  for (const c of charset) allowed.add(c);
  return allowed;
}

export function parseLineState(line) {
  const state = { cmd: null, tokens: [], currentKey: null, currentValue: "", atKeyStart: false, complete: false };
  if (!line) return state;
  const firstSpace = line.indexOf(" ");
  if (firstSpace < 0) {
    state.cmd = line;
    return state;
  }
  state.cmd = line.slice(0, firstSpace);
  const rest = line.slice(firstSpace + 1);
  const parts = rest.split(" ");
  state.atKeyStart = line.endsWith(" ");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part === "") continue;
    const eq = part.indexOf("=");
    if (eq < 0) {
      state.currentKey = part;
      state.currentValue = "";
    } else {
      state.currentKey = part.slice(0, eq);
      state.currentValue = part.slice(eq + 1);
      state.tokens.push({ key: state.currentKey, value: state.currentValue });
    }
  }
  return state;
}

export function allowedNext(line, { command = null } = {}) {
  const allowed = new Set();
  if (!line) {
    if (command) return new Set([command[0]]);
    for (const c of Object.keys(COMMANDS)) allowed.add(c[0]);
    return allowed;
  }
  const firstSpace = line.indexOf(" ");
  if (firstSpace < 0) {
    const prefix = line;
    const candidates = command ? [command] : Object.keys(COMMANDS);
    const matches = candidates.filter((c) => c.startsWith(prefix));
    if (!matches.length) return allowed;
    for (const c of matches) {
      if (c.length === prefix.length) allowed.add(" ");
      else allowed.add(c[prefix.length]);
    }
    return allowed;
  }
  const cmd = line.slice(0, firstSpace);
  const spec = COMMANDS[cmd];
  if (!spec) return allowed;
  const rest = line.slice(firstSpace + 1);
  const state = parseLineState(line);
  const usedKeys = new Set(state.tokens.map((t) => t.key));
  if (state.currentKey && !state.currentValue && !rest.endsWith("=")) {
    // typing a key name
    const prefix = state.currentKey;
    const keys = Object.keys(spec.keys).filter((k) => !usedKeys.has(k) || k === prefix);
    const matches = keys.filter((k) => k.startsWith(prefix));
    for (const k of matches) {
      if (k.length === prefix.length) allowed.add("=");
      else allowed.add(k[prefix.length]);
    }
    return allowed;
  }
  if (rest.endsWith("=")) {
    const key = state.currentKey;
    const kspec = spec.keys[key];
    if (!kspec) return allowed;
    for (const c of valuePrefixAllowed(kspec.type, "", kspec)) allowed.add(c);
    return allowed;
  }
  if (state.atKeyStart) {
    const requiredDone = spec.required.every((r) => usedKeys.has(r));
    if (requiredDone) allowed.add("\n");
    for (const k of Object.keys(spec.keys)) {
      if (!usedKeys.has(k)) allowed.add(k[0]);
    }
    return allowed;
  }
  if (state.currentKey && state.currentValue) {
    const key = state.currentKey;
    const kspec = spec.keys[key];
    if (!kspec) return allowed;
    const prefix = state.currentValue;
    const valid = valueValid(kspec.type, prefix) && (kspec.type !== "enum" || kspec.values.includes(prefix));
    if (valid) {
      allowed.add(" ");
      const requiredDone = spec.required.every((r) => usedKeys.has(r));
      if (requiredDone) allowed.add("\n");
    }
    if (prefix.length < maxValueLen(kspec.type)) {
      if (kspec.type === "number" && (prefix === "0" || prefix === "-0")) {
        allowed.add(".");
      } else {
        for (const c of valuePrefixAllowed(kspec.type, prefix, kspec)) allowed.add(c);
      }
    }
    return allowed;
  }
  return allowed;
}

export function isCompleteLine(line) {
  if (!line || line.includes("\n")) return false;
  const st = parseLineState(line);
  if (!st.cmd || !COMMANDS[st.cmd]) return false;
  const spec = COMMANDS[st.cmd];
  if (line.endsWith(" ") || line.endsWith("=")) return false;
  const keys = new Map(st.tokens.map((t) => [t.key, t.value]));
  for (const r of spec.required) if (!keys.has(r)) return false;
  for (const [k, v] of keys) {
    const ks = spec.keys[k];
    if (!ks) return false;
    if (!valueValid(ks.type, v)) return false;
    if (ks.type === "enum" && !ks.values.includes(v)) return false;
  }
  return true;
}

export function maskLogits(logits, tokenizer, allowed) {
  const masked = new Float64Array(logits.length);
  for (let i = 0; i < logits.length; i++) {
    const ch = tokenizer.itos[i];
    masked[i] = allowed.has(ch) ? logits[i] : -1e9;
  }
  return masked;
}

export function sampleMasked(logits, tokenizer, allowed, temperature, rng) {
  const masked = maskLogits(logits, tokenizer, allowed);
  const t = Math.max(0.05, temperature);
  let max = -Infinity;
  for (let i = 0; i < masked.length; i++) if (masked[i] > max) max = masked[i];
  let sum = 0;
  const probs = new Float64Array(masked.length);
  for (let i = 0; i < masked.length; i++) {
    if (masked[i] <= -1e8) continue;
    probs[i] = Math.exp((masked[i] - max) / t);
    sum += probs[i];
  }
  if (sum <= 0) return null;
  let r = rng() * sum;
  for (let i = 0; i < masked.length; i++) {
    if (probs[i] <= 0) continue;
    r -= probs[i];
    if (r <= 0) return tokenizer.itos[i];
  }
  return null;
}

export function generateGrammarLine({ model, tokenizer, forward, command = null, temperature = 0.8, seed = 1, maxLen = 160 }) {
  const rng = seededRandom(seed);
  const context = model.config.context;
  let line = command ? command + " " : "";
  if (command && !COMMANDS[command]) return null;
  for (let step = 0; step < maxLen; step++) {
    const allowed = allowedNext(line, { command });
    if (!allowed.size) break;
    const ids = [];
    for (const ch of line) ids.push(tokenizer.stoi[ch] ?? 1);
    const ctx = new Array(context).fill(0);
    const recent = ids.slice(-context);
    for (let j = 0; j < recent.length; j++) ctx[context - recent.length + j] = recent[j];
    const { logits } = forward(model, ctx);
    const ch = sampleMasked(logits, tokenizer, allowed, temperature, rng);
    if (ch === null) break;
    if (ch === "\n") {
      if (isCompleteLine(line)) return line;
      break;
    }
    line += ch;
    if (isCompleteLine(line) && (step > 25 || line.length > 50) && rng() < 0.45) return line;
  }
  return isCompleteLine(line) ? line : null;
}
