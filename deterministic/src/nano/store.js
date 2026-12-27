import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { deserializeModel, serializeModel, countParams } from "./model.js";
import { trainNano } from "./train.js";

export const MODEL_PATH = process.env.SELM_NANO_PATH || join(process.cwd(), "models", "selm-nano.json");

export async function loadNanoModel(path = MODEL_PATH) {
  if (!existsSync(path)) return null;
  const raw = await readFile(path, "utf8");
  const { model, tokenizer } = deserializeModel(raw);
  return {
    model, tokenizer,
    info: {
      format: "selm-nano-1",
      params: countParams(model),
      vocab: tokenizer.vocab.length,
      context: model.config.context,
      embDim: model.config.embDim,
      hiddenDim: model.config.hiddenDim,
      path,
      bytes: Buffer.byteLength(raw),
    },
  };
}

export async function saveNanoModel(model, tokenizer, path = MODEL_PATH) {
  await mkdir(dirname(path), { recursive: true });
  const raw = serializeModel(model, tokenizer);
  await writeFile(path, raw, "utf8");
  return { path, bytes: Buffer.byteLength(raw) };
}

export async function ensureNanoModel({ path = MODEL_PATH, steps = 320, force = false, onLog = null } = {}) {
  if (!force) {
    const existing = await loadNanoModel(path);
    if (existing) return { ...existing, trainedNow: false };
  }
  const res = trainNano({ steps, batchSize: 16, lr: 0.012, context: 24, embDim: 32, hiddenDim: 128, onLog });
  const saved = await saveNanoModel(res.model, res.tokenizer, path);
  return {
    model: res.model,
    tokenizer: res.tokenizer,
    trainedNow: true,
    info: {
      format: "selm-nano-1",
      params: res.stats.params,
      vocab: res.stats.vocab,
      context: res.model.config.context,
      embDim: res.model.config.embDim,
      hiddenDim: res.model.config.hiddenDim,
      finalLoss: Number(res.finalLoss.toFixed(4)),
      trainMs: res.stats.ms,
      path: saved.path,
      bytes: saved.bytes,
    },
  };
}
