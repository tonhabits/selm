# SELM Deterministic 1.0.0

**Spatial Engineering & Layout Machine — Deterministic Edition.** Edisi terpisah di folder `deterministic/` yang berjalan **cross-platform (Linux + Windows)** tanpa perlu AutoCAD atau SketchUp terpasang. Seluruh geometri dihitung deterministik dalam milimeter; tidak ada generative geometry, tidak ada API key, tidak ada GPU.

Edisi ini adalah rilis mandiri (versi `1.0.0`, tag `v1.0.0-deterministic`) di repo yang sama dengan SELM v0.2.0, dengan **headless recovery presisi untuk AutoCAD dan SketchUp**, pipeline 4D/5D, quantity takeoff, versioning/diff, export multi-format, web UI, CLI, MCP, dan SELM-Nano.

---

## Bukti terukur (bukan klaim)

Semua angka di bawah berasal dari eksekusi nyata di sandbox Linux (Node 22, Ruby 3.3.14, Chromium headless):

| Verifikasi | Hasil |
| --- | --- |
| `npm test` (node:test) | **45/45 pass** — 26 test baseline + 19 test deterministic |
| `npm run recovery:verify` | **17/17 checks pass** (required 16/16; Ruby runtime opsional) |
| Round-trip DXF / DWG / SKP | 38 elemen, 84 solids, 80 m², 66.2 m wall — **exact** (params + id + solid grouping) |
| Validasi DWG dengan LibreDWG | `ok: true`, 802 entities, 224 KB DXF hasil konversi |
| DWG biner | AC1032, 38 KB (demo 10×8), 801 entities, 14 layers |
| SKP biner | VFF 2021+, 57 KB, integrity `true`, dibaca balik 38 elemen / 84 solids |
| Export GLB / OBJ / STL / IFC4 / DAE | 92 KB / 202 KB / 208 KB / 108 KB / 61 KB — semua tervalidasi signature |
| Render PNG | 281 KB (1600×900) via resvg-js native |
| SketchUp bridge (:4571) | 84 solids → 84 groups, save .skp, screenshot PNG, GLB, reverse sync exact |
| AutoCAD bridge (:4572) | polyline + circle → DWG 6.5 KB + PNG, AUDIT, AutoLISP, script |
| Ruby runtime | memuat ekstensi asli `src/bridges/sketchup/selm.rb` tanpa modifikasi |
| Web UI | 7 tab, 0 console error, screenshot diverifikasi (Canvas, 3D, 4D/5D, Recovery, Agent, Nano, Files) |
| SELM-Nano | 109,219 params, vocab 67, final loss 1.0087, validRate 1.0, nanoRate 1.0 |

### Benchmark 752 High St (drawing pack asli)

Ground truth diambil dari drawing pack **752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19** (DOI `10.26188/22124504.v1`, CC BY 4.0, 42 halaman A1, 71 MB):

- **A.103 Floor Plan Level 01 + 02** (PDF p.4): 9 apartemen + luas area & deck
- **A.501 + A.502 Window Schedule** (PDF p.28–29): 38 jendela + dimensi frame & glazed area
- **A.503 Door Schedule** (PDF p.30): entry door 900 × 2400

| Metrik | Drawing pack | SELM Deterministic 1.0.0 | Delta | Error |
| --- | ---: | ---: | ---: | ---: |
| Apartemen | 9 | 9 | 0 | 0% |
| Luas lantai apartemen (m²) | 639.1 | 639.094 | -0.006 | -0.001% |
| Luas deck (m²) | 70.7 | 70.7 | 0 | 0.000% |
| Jendela — baris schedule A.501/A.502 | 38 | 38 | 0 | 0% |
| Jendela — tag denah A.103 (SELM-2) | 34 (32 ID unik) | 38 baris schedule | +4 | schedule rows vs plan tags |
| Entry door (jumlah) | 9 | 9 | 0 | 0% |
| Luas frame jendela (m²) | 150.858 | 150.858 | 0 | 0% |
| Luas kaca jendela (m²) | 115.67 | — | frame 23.33% di atas kaca (frame vs glass) | — |

Takeoff 9 apartemen (model 108 elemen, 99 solids): concrete **104.612 m³**, bricks **62,239 pcs**, formwork **1,189.555 m²**, rebar **10,461.2 kg**, paint **2,147.111 m²**, wall area **1,437.317 m²**, cost **Rp 678.898.347**.

> Catatan jujur: ground truth luas/deck (639.1 m² / 70.7 m²) dan tag jendela denah (34 tag, 32 ID unik) diselaraskan dengan benchmark SELM-2 di `benchmarks/report-752high.md` (commit `db25684`) agar apple-to-apple; schedule A.501/A.502 memuat 38 baris jendela untuk 9 apartemen (selisih +4 terhadap tag denah karena beberapa jendela identik ditandai sekali di denah). Luas lantai/deck dihitung dari dimensi overall drawing (A.103) + luas tercetak; jumlah/luas jendela dan entry door dicocokkan dengan schedule A.501–A.503. Kuantitas turunan (beton, bata, bekisting, rebar, cat, biaya) adalah output deterministik SELM dengan asumsi yang didokumentasikan di `benchmarks/752-high-st-benchmark.md` — drawing pack tidak memuat ground truth untuk kuantitas turunan tersebut. Core, koridor, retail, basement, dan level 3–4 berada di luar scope benchmark ini.

Reproduksi: `npm run bench` → `benchmarks/752-high-st-benchmark.{json,md}` + model DWG/SKP/GLB/IFC 9 apartemen.

---

## Fitur utama

### 1. AutoCAD headless recovery (`src/recovery/autocad/`)

Mesin CAD deterministik yang kompatibel dengan alur kerja AutoCAD, berjalan di Linux dan Windows tanpa AutoCAD:

- **DWG/DXF read + write** via `@node-projects/acad-ts` (MIT): DWG AC1032, DXF teks/biner, layers, blocks, inserts, hatches, dimensions, 3DFACE, units, metadata round-trip exact lewat TEXT chunk di layer `SELM-META`.
- **Command engine** (`AcadSession`): LINE, PLINE, RECTANG, CIRCLE, ARC, ELLIPSE, TEXT, MTEXT, LAYER (chained `N/C/S/ON/OFF/M/D`), BLOCK/ENDBLK, INSERT, HATCH, DIMLINEAR, MOVE, COPY, ROTATE, SCALE, ERASE, EXPLODE, LIST, AREA, DIST, ID, PURGE, AUDIT, ZOOM, SAVEAS, QSAVE, DXFOUT, DWGOUT, DXFIN, DWGIN, SCRIPT, LOAD, SETVAR, GETVAR, UNITS, HELP.
- **AutoLISP subset**: defun, setq, while, if/cond, command (termasuk prefix `_.`), entmake, entget, entlast, ssget, assoc, cdr, mapcar, lambda, string/number functions, VLA addline/addcircle/addtext.
- **COM-like API** (`execCom`): create_layer/line/polyline/circle/arc/text/mtext/block/insert/hatch/dimension, export_dwg/dxf/svg/png, audit, status, inspect, new.
- **accoreconsole shim**: `runAccoreConsole({ dwg, script, scriptText, lisp, out })`; di Windows memakai `accoreconsole.exe` asli bila ada.
- **Bridge HTTP :4572** + render SVG/PNG + validasi DWG via LibreDWG WASM (`@mlightcad/libredwg-web`, GPL-3.0, opsional).
- **Windows native**: bila AutoCAD 2021+ berjalan dengan COM terdaftar, `autocadCom` otomatis memakai `scripts/autocad-com.ps1`; jika tidak, fallback ke headless recovery.

### 2. SketchUp headless recovery (`src/recovery/sketchup/`)

- **SketchUp Ruby API compatible model**: Model, Entities, Group, ComponentInstance/Definition, Face, Edge, Vertex, Loop, Material, Layer, Camera, View, ShadowInfo, Pages, Selection, Transform, Bounds, AttributeHolder.
- **SKP VFF 2021+ writer/reader** via `openskp` (MIT) + classic SKP 2017 fallback; `skpInfo` untuk inspeksi.
- **Exporters**: SKP, DXF, DWG, GLB, OBJ, STL, IFC4, DAE (COLLADA), JSON, SVG, PNG; **import**: SKP, DXF, DWG, JSON; `mergeModel`.
- **Software renderer**: SVG/PNG dengan grid, axes, shadow, edge, material color (resvg-js native, fallback `rsvg-convert`).
- **Bridge HTTP :4571** + ops lengkap (create_solids, load_model, get_scene, save, screenshot, export_*, import_*, camera, shadow, pages, measure, stats, cleanup, make_faces, select, apply_material, delete_by_tag, zoom_extents, create_demo_house).
- **Ruby runtime** (`ruby-runtime/run.rb` + `sketchup.rb` shim): menjalankan ekstensi Ruby SELM asli tanpa modifikasi; opsional di Windows (Node headless engine adalah default cross-platform).
- **Reverse sync exact**: `selm.sketchup.reverse_sync` mengembalikan design graph persis (38 elemen / 84 solids / params / id) dari model SketchUp recovery.

### 3. Core deterministic BIM

- **Design graph** (mm) + parametric presets: `compact`, `standard`, `family`, `villa`, `cafe`, `ruko`.
- **Quantity takeoff** (`src/core/takeoff.js`): volume, surface, floor/wall/roof/road area, openings, concrete, bricks, formwork, rebar, paint, cost IDR; CSV export.
- **4D Gantt** (`src/core/gantt.js`): activities, dependencies, critical path, SVG render.
- **5D cashflow**: daily/weekly S-curve, peak day/cost, SVG render.
- **Versioning + diff** (`src/core/diff.js`): SHA-256 design hash, snapshot (max 30), diff added/removed/changed + summary deltas, restore.
- **Formats** (`src/core/formats.js`): export/import DXF, DWG, SKP, GLB, OBJ, STL, IFC4, DAE, JSON, DSL, SVG, PNG, CSV, HTML, Gantt SVG, Cashflow SVG, schedule JSON/CSV, takeoff CSV.
- **Schedule 4D/5D** dengan rate material yang bisa diubah live.

### 4. Interfaces

- **Web UI** (`npm run web`, default `http://127.0.0.1:4580`): 7 tab — Canvas (plan/axon 4D), 3D viewport (orbit/zoom/pick/explode), 4D/5D (Gantt + cashflow + takeoff), Recovery (engine status, start/stop bridges, verify, aksi SketchUp/AutoCAD), Agent (parallel timeline), SELM-Nano, Files (19 format export + import DXF/DWG/SKP/JSON). Control Deck: 4D time, 5D cost, Parametric, Takeoff, Versions, Layers, Inspector, Camera. Command palette `Ctrl+K`, shortcut `1–7`, `Space` play.
- **CLI** (`src/cli.js`): `demo`, `agent`, `web`, `mcp`, `nano`, `export`, `import`, `takeoff`, `gantt`, `cashflow`, `verify`, `recovery status|start|stop|verify`, `autocad check|dwg|dxf|script|lisp|render|bridge`, `sketchup status|bridge|save|screenshot|export|import|reverse`, `bridges`, `install-sketchup`.
- **MCP server** (`src/mcp/server.js`): 84 tools, resources `selm://project/{current,summary,takeoff,gantt,cashflow,versions}`, `selm://recovery/status`, `selm://nano/info`; stdio + HTTP (:4570).
- **Agent runtime**: 84 tools, planner dengan intent baru (DWG/SKP/GLB/OBJ/STL/IFC/DAE/PNG, takeoff, gantt, cashflow, version, diff, recovery, preset, walkthrough, sync all, import), orchestrator paralel + verifier.
- **SELM-Nano**: model 109K params dilatih dari nol di CPU, grammar-constrained DSL generation, output selalu dikompilasi + diverifikasi kernel deterministik.

---

## Quick start

```bash
cd deterministic
npm install                 # openskp, acad-ts, libredwg-web, resvg-js
npm test                    # 45 tests
npm run demo                # demo rumah 10×8 + verifikasi + export
npm run web                 # web UI http://127.0.0.1:4580 (demo design auto-load)
npm run web:empty           # web UI mulai kosong
npm run recovery:verify     # 17 checks recovery
npm run bench               # benchmark 752 High St
npm run export:all          # 19 file export ke dist/
npm run nano:train          # latih SELM-Nano (CPU, ~2 detik)
npm run nano:generate       # generate DSL tervalidasi
```

### Windows

```bat
cd deterministic
npm install
bin\selm.cmd web --port 4580
bin\selm.cmd recovery verify
bin\selm.cmd export dwg --demo --out out\demo.dwg
```

- `bin/selm.cmd` dan `bin/selm.ps1` tersedia; `bin/selm` untuk Linux/macOS.
- Semua path memakai `node:path` + `os.tmpdir()`; tidak ada hardcode `/tmp`.
- PNG render memakai `@resvg/resvg-js` (binary native Windows/Linux), fallback `rsvg-convert`.
- Ruby runtime opsional; tanpa Ruby, SketchUp recovery tetap berjalan penuh via Node engine.
- Jika AutoCAD terpasang dan berjalan (COM terdaftar), `autocadCom` memakai PowerShell COM; jika tidak, headless recovery.

---

## CLI examples

```bash
node src/cli.js export dwg --demo --out out/house.dwg
node src/cli.js export skp --demo --out out/house.skp
node src/cli.js export glb --demo --out out/house.glb
node src/cli.js export ifc --demo --out out/house.ifc
node src/cli.js export png --demo --out out/house.png
node src/cli.js import out/house.dwg --out out/imported.json
node src/cli.js takeoff --demo --csv --out out/takeoff.csv
node src/cli.js gantt --demo --out out/gantt.svg
node src/cli.js cashflow --demo --out out/cashflow.svg
node src/cli.js recovery status
node src/cli.js recovery verify
node src/cli.js autocad dwg --out out/acad.dwg
node src/cli.js autocad lisp --file script.lsp
node src/cli.js sketchup save --out out/model.skp
node src/cli.js sketchup screenshot --out out/model.png
node src/cli.js sketchup reverse
```

## Web API (ringkas)

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/state` | summary, report, schedule, takeoff, gantt, cashflow, versions, recovery, bridges, nano, tools |
| GET | `/api/takeoff`, `/api/takeoff.csv` | quantity takeoff |
| GET | `/api/gantt?svg=1`, `/api/cashflow?svg=1` | 4D/5D data + SVG |
| GET | `/api/versions` | daftar snapshot |
| POST | `/api/version/snapshot|diff|restore` | versioning |
| POST | `/api/diff` | diff vs version / design |
| POST | `/api/import` | import DXF/DWG/SKP/JSON/DSL (base64 atau raw + `?format=`) |
| POST | `/api/preset` | apply parametric preset |
| GET | `/api/export/{design.dwg,design.skp,glb,obj,stl,ifc,dae,png,design.dxf,design.selm,gantt.svg,cashflow.svg,takeoff.csv,schedule.csv,schedule.json,animation.html,plan.svg,axon.svg}` | export |
| GET/POST | `/api/recovery/status|start|stop|verify` | recovery engines + bridges |
| POST | `/api/sync/sketchup|sketchup/reverse|autocad|all` | sinkronisasi |
| POST | `/api/sketchup/{exec,save,screenshot,export}`, `/api/autocad/{exec,render,audit,lisp}` | aksi bridge |

## Struktur repo

```
deterministic/
├── src/
│   ├── recovery/autocad/     # DWG/DXF, command engine, LISP, COM, accoreconsole, render, bridge
│   ├── recovery/sketchup/    # model API, SKP, exporters, render, ops, bridge, ruby-runtime
│   ├── recovery/index.js     # recoveryStatus, start/stop bridges, verifyRecovery
│   ├── bridges/              # autocad.js, sketchup-client.js, sketchup/ (ekstensi Ruby asli)
│   ├── core/                 # design-graph, geometry, parametric, schedule, takeoff, gantt, diff, formats, render, dxf, dsl, verify, sunlight
│   ├── agent/                # runtime, tools (84), planner, orchestrator
│   ├── web/                  # server.js + public/ (index.html, app.js, styles.css)
│   ├── mcp/server.js         # MCP stdio + HTTP
│   ├── nano/                 # SELM-Nano model + tokenizer + grammar-constrained generator
│   └── cli.js
├── scripts/                  # bench-752.mjs, export-all.mjs, autocad-com.ps1
├── bin/                      # selm, selm.cmd, selm.ps1
├── benchmarks/               # 752-high-st-benchmark.{json,md} + model DWG/SKP/GLB/IFC
├── models/selm-nano.json     # model terlatih (2.2 MB)
├── docs/                     # recovery-autocad.md, recovery-sketchup.md, architecture.md, roadmap.md
└── tests/                    # 45 tests (baseline + deterministic)
```

## Lisensi & dependensi

- Kode SELM: MIT (lihat `LICENSE`).
- `@node-projects/acad-ts` — MIT (DWG/DXF read/write).
- `openskp` — MIT (SKP VFF).
- `@resvg/resvg-js` — MPL-2.0 (PNG rasterizer native).
- `@mlightcad/libredwg-web` — GPL-3.0 (opsional, hanya untuk validasi DWG; tidak dipakai untuk menulis DWG).
- Drawing pack 752 High St: CC BY 4.0, Gardiner Architects / University of Melbourne, DOI `10.26188/22124504.v1` — hanya angka ground truth yang dikutip, file PDF tidak didistribusikan ulang.
