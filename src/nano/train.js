import { buildCorpus } from "./dataset.js";
import { buildVocab, encode } from "./tokenizer.js";
import {
  createModel, zeroGrads, zeroGradsInPlace, forward, backward, createAdam, adamStep, scaleGrads, countParams,
} from "./model.js";
import { seededRandom } from "../core/math.js";

export function trainNano({
  corpus, steps = 260, batchSize = 16, lr = 0.012, context = 24, embDim = 32, hiddenDim = 128,
  seed = 42, onLog = null,
} = {}) {
  const text = corpus || buildCorpus({ samples: 240, seed });
  const tokenizer = buildVocab([text]);
  const ids = encode(text, tokenizer);
  const model = createModel({ vocabSize: tokenizer.vocab.length, context, embDim, hiddenDim, seed });
  const grads = zeroGrads(model);
  const adam = createAdam(model);
  const rng = seededRandom(seed + 7);
  let lastLoss = 0;
  const t0 = Date.now();
  for (let step = 1; step <= steps; step++) {
    zeroGradsInPlace(grads);
    let lossSum = 0;
    for (let b = 0; b < batchSize; b++) {
      const pos = context + Math.floor(rng() * (ids.length - context - 1));
      const ctx = ids.slice(pos - context, pos);
      const target = ids[pos];
      const cache = forward(model, ctx);
      lossSum += backward(model, cache, target, grads);
    }
    scaleGrads(grads, 1 / batchSize);
    adamStep(model, grads, adam, lr);
    lastLoss = lossSum / batchSize;
    if (onLog && (step === 1 || step % 40 === 0 || step === steps)) {
      onLog({ step, loss: Number(lastLoss.toFixed(4)), ms: Date.now() - t0 });
    }
  }
  return {
    model, tokenizer, finalLoss: lastLoss,
    stats: { params: countParams(model), vocab: tokenizer.vocab.length, corpusChars: text.length, steps, batchSize, ms: Date.now() - t0 },
  };
}
