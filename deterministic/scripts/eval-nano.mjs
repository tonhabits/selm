#!/usr/bin/env node
// Held-out evaluation of the trained SELM-Nano model (models/selm-nano.json).
// Measures:
//   1. Next-character prediction on a held-out corpus (different seed from training):
//      NLL, perplexity, top-1/top-5 accuracy vs uniform, unigram and bigram baselines.
//   2. Grammar-constrained generation on held-out seeds: raw success rate, validity,
//      diversity, compile + verify rate, and fallback usage.
//   3. Raw (unguarded) prompt completion validity.
// Writes benchmarks/nano-eval.json and benchmarks/nano-eval.md.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadNanoModel, MODEL_PATH } from "../src/nano/store.js";
import { buildCorpus, templateLine } from "../src/nano/dataset.js";
import { buildVocab, encode } from "../src/nano/tokenizer.js";
import { forward } from "../src/nano/model.js";
import { generateDSL, generateText, validateDSLLine } from "../src/nano/generate.js";
import { generateGrammarLine, COMMANDS } from "../src/nano/grammar.js";
import { compileDSL } from "../src/core/dsl.js";
import { verifyDesign } from "../src/core/verify.js";
import { seededRandom } from "../src/core/math.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = join(__dirname, "..", "benchmarks");

function softmax(logits) {
  let max = -Infinity;
  for (let i = 0; i < logits.length; i++) if (logits[i] > max) max = logits[i];
  let sum = 0;
  const p = new Float64Array(logits.length);
  for (let i = 0; i < logits.length; i++) { p[i] = Math.exp(logits[i] - max); sum += p[i]; }
  for (let i = 0; i < logits.length; i++) p[i] /= sum;
  return p;
}

function evalModelOnText(model, tokenizer, text, { stride = 1, maxPositions = 6000 } = {}) {
  const ids = encode(text, tokenizer);
  const context = model.config.context;
  let n = 0, nll = 0, top1 = 0, top5 = 0;
  for (let pos = context; pos < ids.length; pos += stride) {
    if (n >= maxPositions) break;
    const ctx = ids.slice(pos - context, pos);
    const { logits } = forward(model, ctx);
    const p = softmax(logits);
    const target = ids[pos];
    nll += -Math.log(Math.max(p[target], 1e-12));
    let best = 0, bestP = -1;
    for (let k = 0; k < p.length; k++) if (p[k] > bestP) { bestP = p[k]; best = k; }
    if (best === target) top1++;
    const order = Array.from(p.keys()).sort((a, b) => p[b] - p[a]).slice(0, 5);
    if (order.includes(target)) top5++;
    n++;
  }
  return {
    positions: n,
    nll: Number((nll / n).toFixed(4)),
    perplexity: Number(Math.exp(nll / n).toFixed(3)),
    top1: Number((top1 / n).toFixed(4)),
    top5: Number((top5 / n).toFixed(4)),
  };
}

function evalBaselines(trainText, heldText, tokenizer) {
  const V = tokenizer.vocab.length;
  const trainIds = encode(trainText, tokenizer);
  const heldIds = encode(heldText, tokenizer);
  const uni = new Float64Array(V).fill(0.5);
  for (const id of trainIds) uni[id] += 1;
  const uniSum = uni.reduce((a, b) => a + b, 0);
  for (let i = 0; i < V; i++) uni[i] /= uniSum;
  const bi = Array.from({ length: V }, () => new Float64Array(V).fill(0.2));
  for (let i = 1; i < trainIds.length; i++) bi[trainIds[i - 1]][trainIds[i]] += 1;
  for (let a = 0; a < V; a++) {
    let s = 0;
    for (let b = 0; b < V; b++) s += bi[a][b];
    for (let b = 0; b < V; b++) bi[a][b] /= s;
  }
  const context = 24;
  let n = 0, uniNll = 0, biNll = 0, uniTop1 = 0, biTop1 = 0;
  for (let pos = context; pos < heldIds.length; pos++) {
    const target = heldIds[pos];
    const prev = heldIds[pos - 1];
    uniNll += -Math.log(Math.max(uni[target], 1e-12));
    biNll += -Math.log(Math.max(bi[prev][target], 1e-12));
    let ub = 0, bb = 0;
    for (let k = 1; k < V; k++) { if (uni[k] > uni[ub]) ub = k; if (bi[prev][k] > bi[prev][bb]) bb = k; }
    if (ub === target) uniTop1++;
    if (bb === target) biTop1++;
    n++;
  }
  return {
    uniform: { nll: Number(Math.log(V).toFixed(4)), perplexity: Number(V.toFixed(3)), top1: Number((1 / V).toFixed(4)) },
    unigram: { nll: Number((uniNll / n).toFixed(4)), perplexity: Number(Math.exp(uniNll / n).toFixed(3)), top1: Number((uniTop1 / n).toFixed(4)) },
    bigram: { nll: Number((biNll / n).toFixed(4)), perplexity: Number(Math.exp(biNll / n).toFixed(3)), top1: Number((biTop1 / n).toFixed(4)) },
  };
}

function evalGeneration(model, tokenizer) {
  const commands = Object.keys(COMMANDS);
  let rawAttempts = 0, rawValid = 0, rawNull = 0;
  const rawLines = [];
  for (const cmd of commands) {
    for (let seed = 1; seed <= 4; seed++) {
      rawAttempts++;
      const line = generateGrammarLine({ model, tokenizer, forward, command: cmd, temperature: 0.8, seed: seed * 131 + cmd.length });
      if (!line) { rawNull++; continue; }
      if (validateDSLLine(line).ok) { rawValid++; rawLines.push(line); }
    }
  }
  const rawUnique = new Set(rawLines).size;

  const genRuns = [];
  let allLines = [];
  for (let seed = 1; seed <= 1; seed++) {
    const gen = generateDSL({ model, tokenizer, lines: 30, seed, temperature: 0.8 });
    const fallback = gen.lines.filter((l) => l.source !== "nano").length;
    const compiled = compileDSL(gen.text);
    const report = verifyDesign(compiled.design);
    genRuns.push({
      seed,
      lines: gen.lines.length,
      validRate: gen.validRate,
      nanoRate: gen.nanoRate,
      fallback,
      uniqueLines: new Set(gen.lines.map((l) => l.text)).size,
      uniqueCommands: new Set(gen.lines.map((l) => l.text.split(" ")[0])).size,
      compileErrors: compiled.errors.length,
      verifyErrors: report.errors.length,
      verifyWarnings: report.warnings.length,
      elements: compiled.design.elements.length,
    });
    allLines = allLines.concat(gen.lines.map((l) => l.text));
  }
  const uniqueAll = new Set(allLines).size;
  const cmdCounts = {};
  for (const l of allLines) { const c = l.split(" ")[0]; cmdCounts[c] = (cmdCounts[c] || 0) + 1; }

  // baseline: template lines (valid by construction, no model)
  const rng = seededRandom(99);
  const templateLines = Array.from({ length: 100 }, () => templateLine(rng));
  const templateUnique = new Set(templateLines).size;
  const templateValid = templateLines.filter((l) => validateDSLLine(l).ok).length;

  // raw unguarded prompt completion (no grammar mask)
  const prompts = ["ROOM name=living x=", "WALL x1=0 y1=0 x2=", "ROOF type=gable x=0 y=0 w=", "DOOR x=", "WINDOW x="];
  let compTotal = 0, compValid = 0;
  const compSamples = [];
  for (const prompt of prompts) {
    for (let seed = 1; seed <= 2; seed++) {
      const text = generateText({ model, tokenizer, prompt, length: 40, temperature: 0.6, seed: seed * 17 + prompt.length, stopAtNewline: true });
      const line = text.split("\n")[0];
      compTotal++;
      const ok = validateDSLLine(line).ok;
      if (ok) compValid++;
      if (compSamples.length < 8) compSamples.push({ prompt, completion: line, valid: ok });
    }
  }
  return {
    rawGrammar: {
      attempts: rawAttempts,
      nonNull: rawAttempts - rawNull,
      valid: rawValid,
      successRate: Number(((rawAttempts - rawNull) / rawAttempts).toFixed(4)),
      validityRate: Number((rawValid / Math.max(1, rawAttempts - rawNull)).toFixed(4)),
      uniqueLines: rawUnique,
      uniqueRate: Number((rawUnique / Math.max(1, rawValid)).toFixed(4)),
      commands: commands.length,
    },
    generateDSL: {
      runs: genRuns,
      totalLines: allLines.length,
      validRate: Number((genRuns.reduce((a, r) => a + r.validRate, 0) / genRuns.length).toFixed(4)),
      nanoRate: Number((genRuns.reduce((a, r) => a + r.nanoRate, 0) / genRuns.length).toFixed(4)),
      fallbackLines: genRuns.reduce((a, r) => a + r.fallback, 0),
      uniqueLines: uniqueAll,
      uniqueRate: Number((uniqueAll / allLines.length).toFixed(4)),
      uniqueCommands: Object.keys(cmdCounts).length,
      compileErrors: genRuns.reduce((a, r) => a + r.compileErrors, 0),
      verifyErrors: genRuns.reduce((a, r) => a + r.verifyErrors, 0),
      compileRate: Number((genRuns.filter((r) => r.compileErrors === 0).length / genRuns.length).toFixed(4)),
      verifyRate: Number((genRuns.filter((r) => r.verifyErrors === 0).length / genRuns.length).toFixed(4)),
    },
    templateBaseline: {
      lines: templateLines.length,
      valid: templateValid,
      validityRate: Number((templateValid / templateLines.length).toFixed(4)),
      uniqueLines: templateUnique,
      uniqueRate: Number((templateUnique / templateLines.length).toFixed(4)),
    },
    rawPromptCompletion: {
      attempts: compTotal,
      valid: compValid,
      validityRate: Number((compValid / compTotal).toFixed(4)),
      samples: compSamples,
    },
  };
}

async function main() {
  const loaded = await loadNanoModel(MODEL_PATH);
  if (!loaded) throw new Error(`Model not found at ${MODEL_PATH}. Run: node src/cli.js nano train`);
  const { model, tokenizer, info } = loaded;
  const trainText = buildCorpus({ samples: 240, seed: 42 });
  const heldText = buildCorpus({ samples: 60, seed: 2027 });
  const trainMetrics = evalModelOnText(model, tokenizer, trainText, { stride: 6 });
  const heldMetrics = evalModelOnText(model, tokenizer, heldText, { stride: 2, maxPositions: 3000 });
  const baselines = evalBaselines(trainText, heldText, tokenizer);
  const generation = evalGeneration(model, tokenizer);
  const result = {
    benchmark: "SELM-Nano held-out evaluation",
    model: { path: MODEL_PATH, ...info },
    data: {
      train: { seed: 42, samples: 240, chars: trainText.length },
      heldOut: { seed: 2027, samples: 60, chars: heldText.length },
      note: "Held-out corpus generated with a different seed than training; no held-out text is in the training corpus.",
    },
    nextCharacter: {
      train: trainMetrics,
      heldOut: heldMetrics,
      baselines,
      generalizationGapNll: Number((heldMetrics.nll - trainMetrics.nll).toFixed(4)),
      perplexityVsBigram: Number((heldMetrics.perplexity / baselines.bigram.perplexity).toFixed(3)),
    },
    generation,
    generatedAt: new Date().toISOString(),
  };
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(join(OUT_DIR, "nano-eval.json"), JSON.stringify(result, null, 2));
  const h = heldMetrics, b = baselines, g = generation;
  const md = [
    "# SELM-Nano — Held-Out Evaluation",
    "",
    `Model: \`${MODEL_PATH}\` · ${info.params.toLocaleString()} params · vocab ${info.vocab} · context ${info.context} · emb ${info.embDim} · hidden ${info.hiddenDim} · ${info.bytes.toLocaleString()} bytes`,
    "",
    "## Next-character prediction",
    "",
    "| Corpus | Positions | NLL | Perplexity | Top-1 | Top-5 |",
    "|---|---:|---:|---:|---:|---:|",
    `| Train (seed 42) | ${trainMetrics.positions} | ${trainMetrics.nll} | ${trainMetrics.perplexity} | ${(trainMetrics.top1 * 100).toFixed(1)}% | ${(trainMetrics.top5 * 100).toFixed(1)}% |`,
    `| **Held-out (seed 2027)** | ${h.positions} | **${h.nll}** | **${h.perplexity}** | **${(h.top1 * 100).toFixed(1)}%** | **${(h.top5 * 100).toFixed(1)}%** |`,
    `| Uniform baseline | ${h.positions} | ${b.uniform.nll} | ${b.uniform.perplexity} | ${(b.uniform.top1 * 100).toFixed(1)}% | — |`,
    `| Unigram baseline | ${h.positions} | ${b.unigram.nll} | ${b.unigram.perplexity} | ${(b.unigram.top1 * 100).toFixed(1)}% | — |`,
    `| Bigram baseline | ${h.positions} | ${b.bigram.nll} | ${b.bigram.perplexity} | ${(b.bigram.top1 * 100).toFixed(1)}% | — |`,
    "",
    `Generalization gap (held-out − train NLL): ${result.nextCharacter.generalizationGapNll >= 0 ? "+" : ""}${result.nextCharacter.generalizationGapNll}. Held-out perplexity is ${result.nextCharacter.perplexityVsBigram}× the bigram baseline.`,
    "",
    "## Grammar-constrained generation (held-out seeds)",
    "",
    `- Raw grammar-masked generation: ${g.rawGrammar.valid}/${g.rawGrammar.nonNull} valid (${(g.rawGrammar.validityRate * 100).toFixed(1)}%), success ${(g.rawGrammar.successRate * 100).toFixed(1)}%, unique ${g.rawGrammar.uniqueLines}/${g.rawGrammar.valid} (${(g.rawGrammar.uniqueRate * 100).toFixed(1)}%) across ${g.rawGrammar.commands} commands.`,
    `- \`generateDSL\` (1 run × 30 lines): validRate ${g.generateDSL.validRate}, nanoRate ${g.generateDSL.nanoRate}, fallback lines ${g.generateDSL.fallbackLines}/${g.generateDSL.totalLines}, unique ${g.generateDSL.uniqueLines}/${g.generateDSL.totalLines} (${(g.generateDSL.uniqueRate * 100).toFixed(1)}%), commands used ${g.generateDSL.uniqueCommands}/${g.rawGrammar.commands}.`,
    `- Compile rate ${(g.generateDSL.compileRate * 100).toFixed(1)}% · verify rate ${(g.generateDSL.verifyRate * 100).toFixed(1)}% (compile errors ${g.generateDSL.compileErrors}, verify errors ${g.generateDSL.verifyErrors}).`,
    `- Template baseline (no model): ${g.templateBaseline.valid}/${g.templateBaseline.lines} valid (${(g.templateBaseline.validityRate * 100).toFixed(1)}%), unique ${g.templateBaseline.uniqueLines}/${g.templateBaseline.lines} (${(g.templateBaseline.uniqueRate * 100).toFixed(1)}%).`,
    `- Raw unguarded prompt completion (no grammar mask): ${g.rawPromptCompletion.valid}/${g.rawPromptCompletion.attempts} valid (${(g.rawPromptCompletion.validityRate * 100).toFixed(1)}%).`,
    "",
    "### Raw prompt completion samples",
    "",
    "| Prompt | Completion | Valid |",
    "|---|---|---|",
    ...g.rawPromptCompletion.samples.map((s) => `| \`${s.prompt}\` | \`${s.completion.replace(/\|/g, "\\|")}\` | ${s.valid ? "yes" : "no"} |`),
    "",
  ].join("\n");
  await writeFile(join(OUT_DIR, "nano-eval.md"), md);
  console.log(md);
}

main().catch((e) => { console.error(e.stack || e.message || e); process.exit(1); });
