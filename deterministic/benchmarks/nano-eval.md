# SELM-Nano — Held-Out Evaluation

Model: `/data/home/.capy/worktrees/jam_01MAW2YJ8RAZ1DE41KF42MYDQ6/selm/deterministic/models/selm-nano.json` · 109,219 params · vocab 67 · context 24 · emb 32 · hidden 128 · 2,222,616 bytes

## Next-character prediction

| Corpus | Positions | NLL | Perplexity | Top-1 | Top-5 |
|---|---:|---:|---:|---:|---:|
| Train (seed 42) | 6000 | 0.8252 | 2.282 | 82.7% | 94.4% |
| **Held-out (seed 2027)** | 3000 | **0.8694** | **2.386** | **82.3%** | **94.2%** |
| Uniform baseline | 3000 | 4.2047 | 67 | 1.5% | — |
| Unigram baseline | 3000 | 3.4316 | 30.927 | 16.3% | — |
| Bigram baseline | 3000 | 1.6356 | 5.132 | 41.2% | — |

Generalization gap (held-out − train NLL): +0.0442. Held-out perplexity is 0.465× the bigram baseline.

## Grammar-constrained generation (held-out seeds)

- Raw grammar-masked generation: 58/58 valid (100.0%), success 80.6%, unique 49/58 (84.5%) across 18 commands.
- `generateDSL` (1 run × 30 lines): validRate 1, nanoRate 1, fallback lines 0/30, unique 27/30 (90.0%), commands used 12/18.
- Compile rate 100.0% · verify rate 100.0% (compile errors 0, verify errors 0).
- Template baseline (no model): 100/100 valid (100.0%), unique 79/100 (79.0%).
- Raw unguarded prompt completion (no grammar mask): 0/10 valid (0.0%).

### Raw prompt completion samples

| Prompt | Completion | Valid |
|---|---|---|
| `ROOM name=living x=` | `0 y=0 w=5000 h=8000` | no |
| `ROOM name=living x=` | `0 y=0 w=5400 h=8000` | no |
| `WALL x1=0 y1=0 x2=` | `000 y=2000 y=2000 y=1000 w=4d0 y=200 xy2` | no |
| `WALL x1=0 y1=0 x2=` | `1 0iyy0062200I00 y=2e0 deity00 x=5700 y=` | no |
| `ROOF type=gable x=0 y=0 w=` | `8000 s=8000` | no |
| `ROOF type=gable x=0 y=0 w=` | `4000 rdto==00 ricu=2800 siic` | no |
| `DOOR x=` | `2100 y=0000 w=5000 h=2000` | no |
| `DOOR x=` | `4000 y=0 width=400 heug=3` | no |
