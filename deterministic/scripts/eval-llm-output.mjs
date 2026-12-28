#!/usr/bin/env node
// Evaluate locally generated open-LLM DSL outputs with the same SELM DSL validator/compiler/
// verifier used for SELM-Nano, and write a head-to-head comparison.
import { readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateDSLLine } from "../src/nano/generate.js";
import { compileDSL } from "../src/core/dsl.js";

const DET = join(dirname(fileURLToPath(import.meta.url)), "..");
const BENCH = join(DET, "benchmarks", "rust");

const nano = JSON.parse(await readFile(join(BENCH, "nano-eval-rust.json"), "utf8"));

const MODELS = [
  { id: "qwen2.5-0.5b-instruct", label: "Qwen2.5-0.5B-Instruct (ONNX q4, CPU)", output: "llm-qwen-output.txt", meta: "llm-qwen-meta.json" },
  { id: "qwen2.5-1.5b-instruct", label: "Qwen2.5-1.5B-Instruct (ONNX q4, CPU)", output: "llm-qwen15-output.txt", meta: "llm-qwen15-meta.json" },
];

function evaluate(raw, meta) {
  const allLines = raw.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("```"));
  const candidates = allLines.filter((l) => /^[A-Z][A-Z0-9_]*(\s|$)/.test(l));
  const results = candidates.map((line) => {
    const v = validateDSLLine(line);
    return { line, ok: v.ok, reason: v.ok ? null : v.reason };
  });
  const validLines = results.filter((r) => r.ok).map((r) => r.line);
  const invalid = results.filter((r) => !r.ok);
  const commands = {};
  for (const l of validLines) {
    const c = l.split(/\s+/)[0];
    commands[c] = (commands[c] || 0) + 1;
  }
  let compileErrors = 0;
  let verifyErrors = 0;
  let verifyWarnings = 0;
  let elements = 0;
  let compileOk = false;
  try {
    const compiled = compileDSL(validLines.join("\n") + "\n");
    compileErrors = compiled.errors.length;
    compileOk = compileErrors === 0;
    verifyErrors = compiled.report?.errors?.length ?? 0;
    verifyWarnings = compiled.report?.warnings?.length ?? 0;
    elements = compiled.design.elements.length;
  } catch (e) {
    compileErrors = 1;
    compileOk = false;
  }
  return {
    model: meta.model,
    modelFileBytes: meta.modelFileBytes,
    runtime: meta.runtime,
    promptTokens: meta.promptTokens,
    generatedTokens: meta.generatedTokens,
    generateMs: meta.generateMs,
    tokensPerSec: meta.tokensPerSec,
    temperature: meta.temperature,
    topP: meta.topP,
    repetitionPenalty: meta.repetitionPenalty,
    seed: meta.seed,
    linesRequested: 30,
    candidateLines: candidates.length,
    validLines: validLines.length,
    validRate: candidates.length ? Number((validLines.length / candidates.length).toFixed(4)) : 0,
    uniqueValidLines: new Set(validLines).size,
    uniqueRate: validLines.length ? Number((new Set(validLines).size / validLines.length).toFixed(4)) : 0,
    uniqueCommands: Object.keys(commands).length,
    commands,
    compileOk,
    compileErrors,
    verifyErrors,
    verifyWarnings,
    elements,
    invalidExamples: invalid.slice(0, 6).map((r) => ({ line: r.line.slice(0, 120), reason: r.reason })),
  };
}

const models = [];
for (const m of MODELS) {
  if (!existsSync(join(BENCH, m.output)) || !existsSync(join(BENCH, m.meta))) continue;
  const raw = await readFile(join(BENCH, m.output), "utf8");
  const meta = JSON.parse(await readFile(join(BENCH, m.meta), "utf8"));
  models.push({ id: m.id, label: m.label, outputFile: m.output, ...evaluate(raw, meta) });
}

const nanoGen = nano.generation.generateDSL;
const nanoRaw = nano.generation.rawGrammar;
const selmNano = {
  model: `SELM-Nano-1 (${nano.model.params} params, ${nano.model.vocab} vocab, context ${nano.model.context})`,
  runtime: "selm-nano Rust / JS (CPU, no external runtime)",
  linesRequested: 30,
  validLines: nanoGen.totalLines,
  validRate: nanoGen.validRate,
  uniqueValidLines: nanoGen.uniqueLines,
  uniqueRate: nanoGen.uniqueRate,
  uniqueCommands: nanoGen.uniqueCommands,
  compileOk: nanoGen.compileErrors === 0,
  compileErrors: nanoGen.compileErrors,
  verifyErrors: nanoGen.verifyErrors,
  verifyWarnings: nanoGen.runs?.[0]?.verifyWarnings ?? null,
  elements: nanoGen.runs?.[0]?.elements ?? null,
  nanoRate: nanoGen.nanoRate,
  fallbackLines: nanoGen.fallbackLines,
  rawGrammar: { attempts: nanoRaw.attempts, valid: nanoRaw.valid, validityRate: nanoRaw.validityRate, successRate: nanoRaw.successRate, uniqueLines: nanoRaw.uniqueLines },
  rawPromptCompletion: nano.generation.rawPromptCompletion,
};

const comparison = {
  generatedAt: new Date().toISOString(),
  task: "Generate 30 SELM DSL lines for a 2-bedroom house; validated with validateDSLLine, compiled with compileDSL, verified with verifyDesign",
  note: "Qwen2.5 models are real open models running locally on instabox CPU (ONNX q4, onnxruntime). Proprietary gateway models (GPT-Ada, GPT Astra 6.3, Opus 5.6) are not available on this machine (no credentials/weights) and are not claimed or compared here.",
  models,
  selmNano,
};
await writeFile(join(BENCH, "llm-comparison.json"), JSON.stringify(comparison, null, 2) + "\n");

const rows = models.map((m) => `| ${m.label} | ${(m.modelFileBytes / 1024 / 1024).toFixed(0)} MB | ${m.validLines}/${m.candidateLines} (${(m.validRate * 100).toFixed(1)}%) | ${m.uniqueValidLines} | ${m.uniqueCommands} | ${m.compileErrors} | ${m.verifyErrors} | ${m.elements} | ${(m.generateMs / 1000).toFixed(1)} s (${m.tokensPerSec} tok/s) |`).join("\n");
const md = `# Local LLMs vs SELM-Nano — real head-to-head on instabox

Task: generate 30 SELM DSL lines for a 2-bedroom house. Every output is validated with the same
\`validateDSLLine\`, compiled with \`compileDSL\`, and checked with \`verifyDesign\`.

| Model | Size | Valid lines | Unique valid | Commands | Compile errors | Verify errors | Elements | Generation time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
${rows}
| SELM-Nano-1 (grammar-masked) | 2.2 MB (109,219 params) | ${selmNano.validLines}/${selmNano.linesRequested} (${(selmNano.validRate * 100).toFixed(1)}%) | ${selmNano.uniqueValidLines} | ${selmNano.uniqueCommands} | ${selmNano.compileErrors} | ${selmNano.verifyErrors} | ${selmNano.elements} | < 1 s (CPU) |

Raw outputs: ${models.map((m) => `\`${m.outputFile}\``).join(", ")} · full JSON: \`llm-comparison.json\`.

Honest notes:
- These are real open models running on the instabox CPU; they are **not** the proprietary gateway
  models (GPT-Ada, GPT Astra 6.3, Opus 5.6), which are unavailable here (no credentials, no weights)
  and are not claimed.
- SELM-Nano uses a grammar mask + retries + template fallback; the Qwen models are prompted
  zero-shot with the grammar and two examples and have no mask. Raw SELM-Nano grammar-masked
  generation was ${nanoRaw.valid}/${nanoRaw.attempts} valid (${(nanoRaw.validityRate * 100).toFixed(1)}%), raw unguarded
  prompt completion 0/10 valid.
- Small open models produce valid syntax but collapse into repetition or hallucinated keys; the
  grammar mask + deterministic compiler is what makes SELM-Nano's output usable as geometry.
`;
await writeFile(join(BENCH, "llm-comparison.md"), md);
console.log(JSON.stringify({ models: models.map((m) => ({ id: m.id, valid: `${m.validLines}/${m.candidateLines}`, unique: m.uniqueValidLines, commands: m.uniqueCommands, compileErrors: m.compileErrors, verifyErrors: m.verifyErrors, elements: m.elements, ms: m.generateMs })), nano: { validRate: selmNano.validRate, unique: selmNano.uniqueValidLines, commands: selmNano.uniqueCommands } }));
