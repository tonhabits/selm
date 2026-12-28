#!/usr/bin/env python3
"""Run a real open LLM locally on instabox (Qwen2.5-0.5B-Instruct, ONNX q4, onnxruntime CPU)
and generate SELM DSL lines for a head-to-head comparison with SELM-Nano.

This is NOT a proprietary gateway model: no API keys or external services are used. The model
runs on the device CPU; output is written to benchmarks/rust/llm-qwen-output.txt + meta JSON.

Usage (venv with tokenizers + onnxruntime):
  /data/tmp/selm-ai/venv/bin/python scripts/compare-llm-local.py \
      --model-dir /data/tmp/selm-ai/qwen --out benchmarks/rust/llm-qwen-output.txt
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer

SYSTEM = """You are a CAD DSL generator for SELM. Output ONLY DSL lines, one per line, no markdown, no explanations.
Grammar (KEY=VALUE pairs, strings have no spaces):
PROJECT name=<str>
UNITS units=mm|cm|m
MATERIAL name=<str> color=#RRGGBB roughness=0..1 opacity=0..1
ROOM name=<str> x=<mm> y=<mm> w=<mm> h=<mm> material=brick|concrete|wood|tile|plaster floorThickness=<mm>
WALL x1=<mm> y1=<mm> x2=<mm> y2=<mm> thickness=<mm> height=<mm> material=brick|concrete|wood|plaster|steel openings=<count:offset:width[:sill]>[;...]
DOOR x=<mm> y=<mm> width=<mm> height=<mm> angle=<deg> label=<str>
WINDOW x=<mm> y=<mm> width=<mm> height=<mm> sill=<mm> angle=<deg> label=<str>
AUTOWALL thickness=<mm> height=<mm>
COLUMN x=<mm> y=<mm> w=<mm> d=<mm> height=<mm> material=concrete|steel|wood
BEAM x1=<mm> y1=<mm> x2=<mm> y2=<mm> width=<mm> depth=<mm> material=concrete|steel|wood
STAIR x=<mm> y=<mm> width=<mm> run=<mm> rise=<mm> steps=<n> direction=x|y material=concrete|wood|steel
ROOF type=gable|hip|flat x=<mm> y=<mm> w=<mm> d=<mm> pitch=<deg> overhang=<mm> material=tile|concrete|steel|wood
ROAD x1=<mm> y1=<mm> x2=<mm> y2=<mm> width=<mm> thickness=<mm> material=asphalt|concrete
ASSET type=table|chair|sofa|bed|cabinet|tree|lamp|car x=<mm> y=<mm> rot=<deg> scale=<n> material=wood|fabric|steel|grass
LABEL text=<str> x=<mm> y=<mm>
POLYLINE points=x,y;x,y;... closed=true|false
SUNLIGHT date=YYYY-MM-DD lat=<deg> lon=<deg> tz=<n> start=<h> end=<h>
CLEANUP
Examples:
PROJECT name=rumah-2br
ROOM name=RuangTamu x=0 y=0 w=5000 h=4000 material=tile
WALL x1=0 y1=0 x2=5000 y2=0 thickness=150 height=2800 material=brick openings=1:1500:1200:900
WINDOW x=2500 y=0 width=1200 height=1200 sill=900 angle=0 label=Jendela
ROOF type=gable x=0 y=0 w=5000 d=4000 pitch=30 overhang=400 material=tile"""

USER = """Generate 30 valid DSL lines for a 2-bedroom house: rooms, walls with openings, doors, windows, roof, columns, beams, stairs, furniture assets, labels and sunlight. Output only DSL lines, one per line."""


def build_prompt(tok: Tokenizer) -> str:
    return (
        f"<|im_start|>system\n{SYSTEM}<|im_end|>\n"
        f"<|im_start|>user\n{USER}<|im_end|>\n"
        f"<|im_start|>assistant\n"
    )


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model-dir", default="/data/tmp/selm-ai/qwen")
    ap.add_argument("--out", default="benchmarks/rust/llm-qwen-output.txt")
    ap.add_argument("--meta", default="benchmarks/rust/llm-qwen-meta.json")
    ap.add_argument("--max-new-tokens", type=int, default=900)
    ap.add_argument("--temperature", type=float, default=0.7)
    ap.add_argument("--top-p", type=float, default=0.9)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--repetition-penalty", type=float, default=1.15)
    ap.add_argument("--model-name", default="Qwen2.5-0.5B-Instruct (onnx-community, ONNX q4, CPU)")
    args = ap.parse_args()

    model_dir = Path(args.model_dir)
    tok = Tokenizer.from_file(str(model_dir / "tokenizer.json"))
    vocab = tok.get_vocab()
    im_start = vocab["<|im_start|>"]
    im_end = vocab["<|im_end|>"]
    prompt = build_prompt(tok)
    ids = tok.encode(prompt, add_special_tokens=False).ids

    so = ort.SessionOptions()
    so.intra_op_num_threads = 4
    so.inter_op_num_threads = 1
    t0 = time.time()
    sess = ort.InferenceSession(str(model_dir / "model_q4.onnx"), sess_options=so, providers=["CPUExecutionProvider"])
    load_ms = round((time.time() - t0) * 1000, 1)

    kv_inputs = [i.name for i in sess.get_inputs() if i.name.startswith("past_key_values")]
    head_dim = int(sess.get_inputs()[3].shape[-1])
    empty_kv = {name: np.zeros((1, 2, 0, head_dim), dtype=np.float32) for name in kv_inputs}

    rng = np.random.default_rng(args.seed)
    seq = np.array([ids], dtype=np.int64)
    mask = np.ones((1, len(ids)), dtype=np.int64)
    pos = np.arange(len(ids), dtype=np.int64)[None, :]
    feeds = {"input_ids": seq, "attention_mask": mask, "position_ids": pos, **empty_kv}
    t1 = time.time()
    out = sess.run(None, feeds)
    logits = out[0][0, -1].astype(np.float64)
    kv = {kv_inputs[i]: out[1 + i] for i in range(len(kv_inputs))}
    generated = []
    seen = set()
    total = len(ids)
    for step in range(args.max_new_tokens):
        if args.repetition_penalty and args.repetition_penalty > 1.0 and seen:
            penalized = logits.copy()
            for t in seen:
                penalized[t] = penalized[t] / args.repetition_penalty if penalized[t] > 0 else penalized[t] * args.repetition_penalty
            logits = penalized
        if args.temperature <= 0:
            nxt = int(np.argmax(logits))
        else:
            l = logits / args.temperature
            l = l - l.max()
            p = np.exp(l)
            p /= p.sum()
            order = np.argsort(-p)
            cum = np.cumsum(p[order])
            cutoff = int(np.searchsorted(cum, args.top_p)) + 1
            keep = order[:cutoff]
            pk = p[keep] / p[keep].sum()
            nxt = int(rng.choice(keep, p=pk))
        if nxt == im_end:
            break
        generated.append(nxt)
        seen.add(nxt)
        total += 1
        feeds = {
            "input_ids": np.array([[nxt]], dtype=np.int64),
            "attention_mask": np.ones((1, total), dtype=np.int64),
            "position_ids": np.array([[total - 1]], dtype=np.int64),
            **kv,
        }
        out = sess.run(None, feeds)
        logits = out[0][0, -1].astype(np.float64)
        kv = {kv_inputs[i]: out[1 + i] for i in range(len(kv_inputs))}
    gen_ms = round((time.time() - t1) * 1000, 1)
    text = tok.decode(generated, skip_special_tokens=True)
    Path(args.out).write_text(text + "\n")
    meta = {
        "model": args.model_name,
        "modelFileBytes": (model_dir / "model_q4.onnx").stat().st_size,
        "runtime": f"onnxruntime {ort.__version__} CPUExecutionProvider, 4 intra-op threads",
        "promptTokens": len(ids),
        "generatedTokens": len(generated),
        "maxNewTokens": args.max_new_tokens,
        "temperature": args.temperature,
        "topP": args.top_p,
        "seed": args.seed,
        "repetitionPenalty": args.repetition_penalty,
        "loadMs": load_ms,
        "generateMs": gen_ms,
        "tokensPerSec": round(len(generated) / (gen_ms / 1000), 2) if gen_ms > 0 else None,
        "outputFile": args.out,
        "outputBytes": len(text.encode()),
    }
    Path(args.meta).write_text(json.dumps(meta, indent=2) + "\n")
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
