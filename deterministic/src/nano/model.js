import { seededRandom } from "../core/math.js";

export function createModel({ vocabSize, context = 16, embDim = 24, hiddenDim = 96, seed = 42 }) {
  const rng = seededRandom(seed);
  const randn = () => {
    let u = 0, v = 0;
    while (u === 0) u = rng();
    while (v === 0) v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const D = context * embDim;
  const E = Array.from({ length: vocabSize }, () => Array.from({ length: embDim }, () => randn() * 0.08));
  const W1 = Array.from({ length: D }, () => Array.from({ length: hiddenDim }, () => randn() * Math.sqrt(2 / D)));
  const b1 = new Array(hiddenDim).fill(0);
  const W2 = Array.from({ length: hiddenDim }, () => Array.from({ length: vocabSize }, () => randn() * Math.sqrt(2 / hiddenDim)));
  const b2 = new Array(vocabSize).fill(0);
  return { config: { vocabSize, context, embDim, hiddenDim }, E, W1, b1, W2, b2 };
}

export function zeroGrads(model) {
  const { vocabSize, context, embDim, hiddenDim } = model.config;
  return {
    E: Array.from({ length: vocabSize }, () => new Float64Array(embDim)),
    W1: Array.from({ length: context * embDim }, () => new Float64Array(hiddenDim)),
    b1: new Float64Array(hiddenDim),
    W2: Array.from({ length: hiddenDim }, () => new Float64Array(vocabSize)),
    b2: new Float64Array(vocabSize),
  };
}

export function zeroGradsInPlace(g) {
  for (const row of g.E) row.fill(0);
  for (const row of g.W1) row.fill(0);
  g.b1.fill(0);
  for (const row of g.W2) row.fill(0);
  g.b2.fill(0);
}

export function forward(model, contextIds) {
  const { E, W1, b1, W2, b2 } = model;
  const { context, embDim, hiddenDim, vocabSize } = model.config;
  const x = new Float64Array(context * embDim);
  for (let t = 0; t < context; t++) {
    const id = contextIds[t] ?? 0;
    const e = E[id] || E[0];
    for (let j = 0; j < embDim; j++) x[t * embDim + j] = e[j];
  }
  const h = new Float64Array(hiddenDim);
  for (let j = 0; j < hiddenDim; j++) {
    let s = b1[j];
    for (let i = 0; i < x.length; i++) s += x[i] * W1[i][j];
    h[j] = Math.tanh(s);
  }
  const logits = new Float64Array(vocabSize);
  for (let k = 0; k < vocabSize; k++) {
    let s = b2[k];
    for (let j = 0; j < hiddenDim; j++) s += h[j] * W2[j][k];
    logits[k] = s;
  }
  return { x, h, logits, contextIds };
}

export function backward(model, cache, target, grads) {
  const { W1, W2 } = model;
  const { context, embDim, hiddenDim, vocabSize } = model.config;
  const { x, h, logits, contextIds } = cache;
  let max = -Infinity;
  for (let k = 0; k < vocabSize; k++) if (logits[k] > max) max = logits[k];
  const probs = new Float64Array(vocabSize);
  let sum = 0;
  for (let k = 0; k < vocabSize; k++) { probs[k] = Math.exp(logits[k] - max); sum += probs[k]; }
  for (let k = 0; k < vocabSize; k++) probs[k] /= sum;
  const loss = -Math.log(Math.max(probs[target], 1e-12));
  const dlogits = probs;
  dlogits[target] -= 1;
  for (let j = 0; j < hiddenDim; j++) {
    const hj = h[j];
    const gRow = grads.W2[j];
    for (let k = 0; k < vocabSize; k++) gRow[k] += hj * dlogits[k];
  }
  for (let k = 0; k < vocabSize; k++) grads.b2[k] += dlogits[k];
  const dh = new Float64Array(hiddenDim);
  for (let j = 0; j < hiddenDim; j++) {
    let s = 0;
    const row = W2[j];
    for (let k = 0; k < vocabSize; k++) s += row[k] * dlogits[k];
    dh[j] = s * (1 - h[j] * h[j]);
  }
  for (let i = 0; i < x.length; i++) {
    const xi = x[i];
    const gRow = grads.W1[i];
    for (let j = 0; j < hiddenDim; j++) gRow[j] += xi * dh[j];
  }
  for (let j = 0; j < hiddenDim; j++) grads.b1[j] += dh[j];
  for (let t = 0; t < context; t++) {
    const id = contextIds[t] ?? 0;
    const gRow = grads.E[id];
    for (let j = 0; j < embDim; j++) {
      let s = 0;
      const row = W1[t * embDim + j];
      for (let k = 0; k < hiddenDim; k++) s += row[k] * dh[k];
      gRow[j] += s;
    }
  }
  return loss;
}

export function createAdam(model) {
  const { vocabSize, context, embDim, hiddenDim } = model.config;
  const mk = () => ({
    E: Array.from({ length: vocabSize }, () => new Float64Array(embDim)),
    W1: Array.from({ length: context * embDim }, () => new Float64Array(hiddenDim)),
    b1: new Float64Array(hiddenDim),
    W2: Array.from({ length: hiddenDim }, () => new Float64Array(vocabSize)),
    b2: new Float64Array(vocabSize),
  });
  return { m: mk(), v: mk(), t: 0 };
}

function adamArray(param, grad, m, v, lr, b1, b2, eps, bc1, bc2) {
  for (let i = 0; i < param.length; i++) {
    const g = grad[i];
    m[i] = b1 * m[i] + (1 - b1) * g;
    v[i] = b2 * v[i] + (1 - b2) * g * g;
    const mh = m[i] / bc1;
    const vh = v[i] / bc2;
    param[i] -= lr * mh / (Math.sqrt(vh) + eps);
  }
}

export function adamStep(model, grads, state, lr = 0.01) {
  state.t++;
  const b1 = 0.9, b2 = 0.999, eps = 1e-8;
  const bc1 = 1 - Math.pow(b1, state.t);
  const bc2 = 1 - Math.pow(b2, state.t);
  for (let i = 0; i < model.E.length; i++) adamArray(model.E[i], grads.E[i], state.m.E[i], state.v.E[i], lr, b1, b2, eps, bc1, bc2);
  for (let i = 0; i < model.W1.length; i++) adamArray(model.W1[i], grads.W1[i], state.m.W1[i], state.v.W1[i], lr, b1, b2, eps, bc1, bc2);
  adamArray(model.b1, grads.b1, state.m.b1, state.v.b1, lr, b1, b2, eps, bc1, bc2);
  for (let i = 0; i < model.W2.length; i++) adamArray(model.W2[i], grads.W2[i], state.m.W2[i], state.v.W2[i], lr, b1, b2, eps, bc1, bc2);
  adamArray(model.b2, grads.b2, state.m.b2, state.v.b2, lr, b1, b2, eps, bc1, bc2);
}

export function scaleGrads(g, s) {
  for (const row of g.E) for (let i = 0; i < row.length; i++) row[i] *= s;
  for (const row of g.W1) for (let i = 0; i < row.length; i++) row[i] *= s;
  for (let i = 0; i < g.b1.length; i++) g.b1[i] *= s;
  for (const row of g.W2) for (let i = 0; i < row.length; i++) row[i] *= s;
  for (let i = 0; i < g.b2.length; i++) g.b2[i] *= s;
}

export function countParams(model) {
  const { vocabSize, context, embDim, hiddenDim } = model.config;
  return vocabSize * embDim + context * embDim * hiddenDim + hiddenDim + hiddenDim * vocabSize + vocabSize;
}

export function serializeModel(model, tokenizer) {
  return JSON.stringify({
    format: "selm-nano-1",
    config: model.config,
    vocab: tokenizer.vocab,
    weights: { E: model.E, W1: model.W1, b1: model.b1, W2: model.W2, b2: model.b2 },
  });
}

export function deserializeModel(json) {
  const obj = typeof json === "string" ? JSON.parse(json) : json;
  if (obj.format !== "selm-nano-1") throw new Error("Unsupported model format");
  const vocab = obj.vocab;
  const stoi = {};
  vocab.forEach((c, i) => { stoi[c] = i; });
  const model = {
    config: obj.config,
    E: obj.weights.E.map((r) => Array.from(r)),
    W1: obj.weights.W1.map((r) => Array.from(r)),
    b1: Array.from(obj.weights.b1),
    W2: obj.weights.W2.map((r) => Array.from(r)),
    b2: Array.from(obj.weights.b2),
  };
  return { model, tokenizer: { vocab, stoi, itos: vocab } };
}
