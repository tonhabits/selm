import { encode, decode } from "./tokenizer.js";
import { forward } from "./model.js";
import { seededRandom } from "../core/math.js";
import { parseDSL } from "../core/dsl.js";
import { templateLine } from "./dataset.js";
import { COMMANDS, generateGrammarLine } from "./grammar.js";

const KNOWN = new Set(Object.keys(COMMANDS));

export function sampleFromLogits(logits, temperature = 0.8, topK = 0, rng = Math.random) {
  const n = logits.length;
  let idx = Array.from({ length: n }, (_, i) => i);
  if (topK > 0 && topK < n) {
    idx.sort((a, b) => logits[b] - logits[a]);
    idx = idx.slice(0, topK);
  }
  const t = Math.max(0.05, temperature);
  let max = -Infinity;
  for (const i of idx) if (logits[i] > max) max = logits[i];
  const probs = idx.map((i) => Math.exp((logits[i] - max) / t));
  const sum = probs.reduce((a, b) => a + b, 0);
  let r = rng() * sum;
  for (let k = 0; k < idx.length; k++) {
    r -= probs[k];
    if (r <= 0) return idx[k];
  }
  return idx[idx.length - 1];
}

export function generateText({ model, tokenizer, prompt = "", length = 160, temperature = 0.75, topK = 0, seed = 1, stopAtNewline = false }) {
  const rng = seededRandom(seed);
  const context = model.config.context;
  const ids = encode(prompt, tokenizer);
  const out = [];
  for (let i = 0; i < length; i++) {
    const ctx = new Array(context).fill(0);
    const recent = ids.slice(-context);
    for (let j = 0; j < recent.length; j++) ctx[context - recent.length + j] = recent[j];
    const { logits } = forward(model, ctx);
    const next = sampleFromLogits(logits, temperature, topK, rng);
    ids.push(next);
    out.push(next);
    if (stopAtNewline && tokenizer.itos[next] === "\n") break;
  }
  return decode(out, tokenizer);
}

export function validateDSLLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return { ok: false, reason: "empty" };
  const parsed = parseDSL(trimmed);
  if (parsed.errors.length) return { ok: false, reason: parsed.errors[0] };
  if (parsed.statements.length !== 1) return { ok: false, reason: "expected one statement" };
  const st = parsed.statements[0];
  if (!KNOWN.has(st.cmd)) return { ok: false, reason: `unknown command ${st.cmd}` };
  return { ok: true, statement: st };
}

export function generateDSL({
  model, tokenizer, prompt = "", lines = 6, temperature = 0.8, seed = 1, maxRetries = 8, command = null,
} = {}) {
  const rng = seededRandom(seed * 7919 + 13);
  const out = [];
  const commands = Object.keys(COMMANDS);
  for (let i = 0; i < lines; i++) {
    let chosen = null;
    const forced = command || (prompt && COMMANDS[prompt.toUpperCase()] ? prompt.toUpperCase() : null);
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      const cmd = forced || commands[Math.floor(rng() * commands.length)];
      const line = generateGrammarLine({
        model, tokenizer, forward,
        command: cmd,
        temperature: temperature + attempt * 0.1,
        seed: seed + i * 101 + attempt * 17,
      });
      if (line) {
        const v = validateDSLLine(line);
        if (v.ok) { chosen = { text: line, valid: true, source: "nano" }; break; }
      }
    }
    if (!chosen) chosen = { text: templateLine(rng), valid: true, source: "template-fallback" };
    out.push(chosen);
  }
  const nanoCount = out.filter((l) => l.source === "nano").length;
  return {
    text: out.map((l) => l.text).join("\n") + "\n",
    lines: out,
    validRate: out.length ? Number((out.filter((l) => l.valid).length / out.length).toFixed(3)) : 0,
    nanoRate: out.length ? Number((nanoCount / out.length).toFixed(3)) : 0,
  };
}
