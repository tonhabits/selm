# Arsitektur SELM

```mermaid
flowchart LR
  U[User / MCP client / Web UI] --> P[Planner deterministik / LLM lokal opsional]
  P --> O[Orchestrator paralel]
  O --> T[Tool Registry 30+]
  T --> K[Deterministic Geometry Kernel]
  T --> N[SELM-Nano grammar decoder]
  T --> V[Verifier + Repair]
  K --> G[(Design Graph JSON mm)]
  V --> G
  G --> R[SVG Render AIR/AIC]
  G --> A[AIA Animation HTML]
  G --> D[DXF R12 Export]
  G --> S[SketchUp Bridge 127.0.0.1:4571]
  G --> C[AutoCAD Bridge DXF/COM/accoreconsole]
  G --> Q[4D Schedule + 5D Cost + Takeoff/BOM]
  Q --> SH[Construction Sheets SVG/HTML]
  N --> K
  W[Web UI AIF :4580] --> O
  W --> G
```

## Lapisan

1. **Core (`src/core/`)** — matematika vektor/poligon, solid (box, orientedBox, prism, cylinder, cone), generator parametrik, sunlight, DXF writer/reader (R12 AC1009), DSL parser/compiler, design graph, verifier, cleanup, selection, render SVG, animation HTML, **schedule 4D/5D**, **parametric engine**, **takeoff/BOM**, **cash flow/Gantt**, **construction sheets**.
2. **Nano (`src/nano/`)** — tokenizer char-level, MLP language model (context 24, emb 32, hidden 128, 109.219 params), dataset sintetis DSL, training Adam dari nol, grammar-constrained decoder, store JSON.
3. **Agent (`src/agent/`)** — runtime, tool registry, planner intent (ID/EN), orchestrator DAG paralel dengan concurrency 4, critic/verifier, adapter LLM OpenAI-compatible (Ollama/llama.cpp).
4. **Bridges (`src/bridges/`)** — SketchUp Ruby extension (HTTP server single-thread timer poller), SketchUp client, AutoCAD DXF/COM/accoreconsole.
5. **MCP (`src/mcp/`)** — JSON-RPC 2.0 stdio + HTTP (`/mcp`, `/health`), tools/resources.
6. **Web (`src/web/`)** — server API + SSE + UI vanilla JS (canvas plan/axon interaktif 4D, 3D isometric dengan picking + lighting, **Control Deck** 4D/5D/parametrik/layers/inspector/camera, tab **4D/5D** Gantt + cash flow + takeoff + BOM, agent chat, timeline paralel, nano panel, files).

## Design Graph

```json
{
  "id": "dsg_...",
  "name": "Rumah 2BR",
  "units": "mm",
  "version": 40,
  "layers": { "A-WALL": { "color": "#d9d2c5" } },
  "materials": { "brick": { "color": "#b5651d" } },
  "elements": [
    { "id": "el_...", "type": "wall", "params": { "start": [0,0], "end": [10000,0], "openings": [] }, "solids": [{ "vertices": [], "faces": [] }] }
  ]
}
```

Setiap elemen menyimpan `params` (untuk verifikasi & DSL round-trip) dan `solids` (vertex/face eksplisit untuk SketchUp, DXF 3DFACE, render 3D).

## DSL

```
PROJECT name="Rumah 2BR"
UNITS mm
ROOM name=living x=0 y=0 w=6000 h=4000
DOOR x=2000 y=0 width=900 height=2100
WINDOW x=8000 y=0 width=1200 height=1500 sill=900
AUTOWALL thickness=150 height=2800
ROOF type=gable x=0 y=0 w=10000 d=4000 pitch=30 overhang=300
ROAD x1=0 y1=-3000 x2=10000 y2=-3000 width=6000
SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8
```

## SELM-Nano

- Arsitektur: embedding per karakter → concat 24 token → Linear(768→128) → tanh → Linear(128→67) → softmax.
- Training: 240 program DSL sintetis (~123K karakter), 400 step, batch 16, Adam, ~7,5 detik di CPU.
- Decoding: grammar state machine membatasi karakter berikutnya per command/key/tipe nilai; output selalu lolos `parseDSL` dan `compileDSL`.
- Batas jujur: ini **bukan** LLM umum; ini generator DSL domain-spesifik. Untuk bahasa alami bebas, pakai adapter LLM lokal (`SELM_LLM_ENABLED=1`, `SELM_LLM_URL=http://127.0.0.1:11434/v1`).

## Keamanan & Lokal

- Bridge hanya bind `127.0.0.1`.
- Tidak ada telemetry, tidak ada API key wajib.
- Semua file output di `data/` dan `models/` (di-ignore git).
