import test from "node:test";
import assert from "node:assert/strict";
import { trainNano } from "../src/nano/train.js";
import { generateDSL, validateDSLLine } from "../src/nano/generate.js";
import { allowedNext, isCompleteLine, COMMANDS } from "../src/nano/grammar.js";
import { compileDSL } from "../src/core/dsl.js";
import { serializeModel, deserializeModel, countParams } from "../src/nano/model.js";

test("grammar allows only valid next characters", () => {
  assert.ok(allowedNext("").has("R"));
  assert.ok(allowedNext("ROOM ").has("n"));
  assert.ok(allowedNext("ROOM name=").has("a"));
  assert.equal(isCompleteLine("ROOM name=living x=0 y=0 w=6000 h=4000"), true);
  assert.equal(isCompleteLine("ROOM name=living x=0"), false);
  assert.equal(isCompleteLine("ROOM name=living x=0 y=0 w=6000 h=4000 extra=1"), false);
  assert.ok(Object.keys(COMMANDS).length >= 15);
});

test("nano model trains from scratch and serializes", () => {
  const res = trainNano({ steps: 80, batchSize: 8, seed: 7 });
  assert.ok(res.stats.params > 50_000);
  assert.ok(res.finalLoss < 4.0, `loss ${res.finalLoss}`);
  assert.equal(countParams(res.model), res.stats.params);
  const raw = serializeModel(res.model, res.tokenizer);
  const loaded = deserializeModel(raw);
  assert.equal(loaded.model.config.vocabSize, res.model.config.vocabSize);
  assert.equal(loaded.tokenizer.vocab.length, res.tokenizer.vocab.length);
});

test("grammar-constrained generation yields valid DSL lines", () => {
  const res = trainNano({ steps: 120, batchSize: 8, seed: 11 });
  const gen = generateDSL({ model: res.model, tokenizer: res.tokenizer, command: "WALL", lines: 4, seed: 3 });
  assert.equal(gen.lines.length, 4);
  assert.equal(gen.validRate, 1);
  assert.ok(gen.nanoRate >= 0.75, `nanoRate ${gen.nanoRate}`);
  for (const line of gen.lines) {
    assert.equal(validateDSLLine(line.text).ok, true, line.text);
  }
  const compiled = compileDSL(gen.text);
  assert.ok(Array.isArray(compiled.errors));
});
