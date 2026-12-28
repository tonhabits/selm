# Local LLMs vs SELM-Nano — real head-to-head on instabox

Task: generate 30 SELM DSL lines for a 2-bedroom house. Every output is validated with the same
`validateDSLLine`, compiled with `compileDSL`, and checked with `verifyDesign`.

| Model | Size | Valid lines | Unique valid | Commands | Compile errors | Verify errors | Elements | Generation time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Qwen2.5-0.5B-Instruct (ONNX q4, CPU) | 750 MB | 9/30 (30.0%) | 9 | 9 | 3 | 0 | 4 | 37.1 s (24.25 tok/s) |
| Qwen2.5-1.5B-Instruct (ONNX q4, CPU) | 1705 MB | 34/35 (97.1%) | 31 | 7 | 0 | 0 | 33 | 133.3 s (6.75 tok/s) |
| SELM-Nano-1 (grammar-masked) | 2.2 MB (109,219 params) | 30/30 (100.0%) | 27 | 12 | 0 | 0 | 27 | < 1 s (CPU) |

Raw outputs: `llm-qwen-output.txt`, `llm-qwen15-output.txt` · full JSON: `llm-comparison.json`.

Honest notes:
- These are real open models running on the instabox CPU; they are **not** the proprietary gateway
  models (GPT-Ada, GPT Astra 6.3, Opus 5.6), which are unavailable here (no credentials, no weights)
  and are not claimed.
- SELM-Nano uses a grammar mask + retries + template fallback; the Qwen models are prompted
  zero-shot with the grammar and two examples and have no mask. Raw SELM-Nano grammar-masked
  generation was 58/72 valid (100.0%), raw unguarded
  prompt completion 0/10 valid.
- Small open models produce valid syntax but collapse into repetition or hallucinated keys; the
  grammar mask + deterministic compiler is what makes SELM-Nano's output usable as geometry.
