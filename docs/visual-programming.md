# Gap P0 — Visual programming node-graph deterministik (padanan Grasshopper/Dynamo)

Status: **diimplementasikan di 1.27.0** (spesifikasi builder SELM-3 siklus 2 kompetitor, 2026-12-30 UTC; implementasi SELM-3/PR #39).
Gap: baris prioritas P0 `docs/COMPETITORS.md` — Rhino 9 + Grasshopper dan Revit + Dynamo punya visual programming
node-graph; SELM belum punya. Baseline root: **152/152** (setelah `tests/model-export.test.js` IFC4 PSet); target
setelah implementasi: **157/157** (5 tes baru `tests/visual-programming.test.js`).

## 1. Kenapa gap ini nyata

- Grasshopper (built-in Rhino 9, tanpa lisensi tambahan) dan Dynamo (Revit) adalah cara utama pengguna menyusun
  logika parametrik tanpa menulis kode. SELM sudah punya DSL teks (`src/core/dsl.js`) + parametric generator
  (`src/core/parametric.js`) + verifier/critic loop, tetapi belum ada kanvas/node-graph yang bisa dievaluasi
  deterministik dan menghasilkan elemen design.
- Gap ini murni JS, tanpa dependency baru, tanpa UI kanvas drag-and-drop di iterasi pertama (cukup kartu ringkasan +
  evaluator deterministik); hasil evaluasi masuk ke `design.elements` lewat `makeWall`/`makeFloor` yang sudah ada.

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `NODEGRAPH_DEFAULTS` | `{ VERSION: "1.0", MAX_NODES: 64, MAX_EDGES: 128, MAX_DEPTH: 16 }` |
| `NODEGRAPH_TYPES` | 10 tipe node: `number`, `slider`, `vector`, `math`, `wall`, `floor`, `grid`, `material`, `merge`, `output` |
| `validateNodeGraph(graph)` | validasi id unik, tipe dikenal, edge valid, tidak ada cycle, batas MAX_NODES/MAX_EDGES; `{ ok, errors }` |
| `evalNodeGraph(graph)` | evaluasi topologis deterministik → `{ ok, order, elements, counts, bounds, hash }` atau `{ ok:false, error, errors }` |
| `exampleNodeGraph()` | graph contoh deterministik "demo-room" (4 wall + 1 floor) |
| UI | kartu **Node graph** di tab Basis (`#m5-nodegraph`, `#btn-nodegraph-eval`, `#link-nodegraph-example`, `#nodegraph-summary`) |

Keluar dari lingkup (jujur, jangan diklaim): kanvas drag-and-drop interaktif, plugin ecosystem, NURBS/SubD,
custom script node (Python/C#), loop/recursion/iterate, sinkronisasi live dua arah dengan Grasshopper/Dynamo.

## 3. Angka acuan terukur (`exampleNodeGraph()`, demo room 10000×8000×2800)

| Besaran | Nilai |
| --- | --- |
| Node | **14** (`w`, `d`, `h`, `t`, `o`, `vw`, `vd`, `vd2`, `wall1`..`wall4`, `floor`, `out`) |
| Edge | **29** |
| Topological order | `["w","d","h","t","o","vw","vd","vd2","wall1","wall2","wall3","wall4","floor","out"]` — 5 sumber + 3 vector + 4 wall + 1 floor + 1 output = **14 node** |
| Elemen hasil | **5** = **4 wall** + **1 floor** (4 wall: `Node Wall 1`..`Node Wall 4`; floor: `Node Floor`) |
| Material | wall `brick`, floor `concrete` (default `makeWall`/`makeFloor`) |
| Bounds | min `[-75, -75, -150]`, max `[10075, 8075, 2800]` → 10150 × 8150 × 2950 mm |
| Hash | 12 hex deterministik dari JSON stabil `{ version, nodeCount, edgeCount, order, elements: [{type,name,material,layer}], bounds }` (dikunci di test implementasi) |

Angka terkunci: **14 node**, **29 edge** (4 edge vector, 16 edge wall = 4 input × 4 wall, 4 edge floor
`origin/width/depth/thickness`, 5 edge output), **5 elemen** (4 wall + 1 floor). Urutan topologis mengikuti id yang
didefinisikan di `exampleNodeGraph()`.

## 4. Spesifikasi implementasi

### 4.1 Modul `src/core/nodegraph.js`

- `NODEGRAPH_DEFAULTS = { VERSION: "1.0", MAX_NODES: 64, MAX_EDGES: 128, MAX_DEPTH: 16 }`.
- `NODEGRAPH_TYPES`: objek 10 tipe dengan `inputs`, `outputs`, `params`:
  - `number { params: { value: 0 } }` → output `number`.
  - `slider { params: { min: 0, max: 10000, step: 100, value: 0 } }` → output `number` (nilai di-clamp ke min/max dan dibulatkan ke step).
  - `vector { inputs: x,y,z (number) }` → output `vector [x,y,z]`.
  - `math { params: { op: "add"|"sub"|"mul"|"div" }, inputs: a,b }` → output `number` (div oleh 0 → error).
  - `wall { inputs: start(vector), end(vector), thickness(number), height(number) }` → output `element` via `makeWall({ start:[x,y], end:[x,y], thickness, height, name: "Node Wall <n>" })`.
  - `floor { inputs: origin(vector), width(number), depth(number), thickness(number) }` → output `element` via `makeFloor({ polygon:[[x,y],[x+width,y],[x+width,y+depth],[x,y+depth]], z, thickness, name:"Node Floor" })` dengan `[x,y,z]` dari `origin`.
  - `grid { params: { rows, cols, spacingX, spacingY }, inputs: origin(vector) }` → output `points` array `[{x,y,z}]` deterministik baris-major.
  - `material { params: { name }, inputs: element }` → output `element` dengan `material = name` (element disalin, tidak mutasi input).
  - `merge { inputs: a,b (element|list) }` → output `list` (flatten satu level, urutan input dipertahankan).
  - `output { inputs: elements (list/edge banyak) }` → output `design` `{ elements }`.
- `validateNodeGraph(graph)`: graph `{ version?, nodes:[{ id, type, params?, inputs? }], edges:[{ from:"id.out", to:"id.in" }] }`;
  cek id unik, tipe dikenal, edge menunjuk node/socket valid, tidak ada cycle (Kahn), `nodes.length <= MAX_NODES`,
  `edges.length <= MAX_EDGES`, `inputs` wajib terisi (kecuali `merge`/`output` boleh menerima banyak edge).
- `evalNodeGraph(graph)`: validasi → urutan topologis deterministik (Kahn dengan antrian id terurut lexicographic) →
  evaluasi node → kumpulkan `output` elements → hitung bounds dari solid vertices → `hash = sha12(JSON stabil)`.
  Mengembalikan `{ ok:true, version, nodes: graph.nodes.length, edges: graph.edges.length, order, elements, counts:{ nodes, edges, walls, floors, elements }, bounds:{min,max,size}, hash }`.
  Desain tanpa elemen di output → `{ ok:false, error:"No elements in graph output" }`.
- `exampleNodeGraph()`: mengembalikan graph deterministik 14 node / 29 edge seperti §3 (slider w=10000, d=8000,
  h=2800; number t=150; vector origin (0,0,0); 4 wall mengelilingi 10000×8000; floor 10000×8000 tebal 150; output
  merge 5 elemen). Dua panggilan → JSON identik.

### 4.2 Tool & API

- Tool `selm.nodegraph.example` → `{ ok:true, graph, evaluation }` (ringkasan evaluasi).
- Tool `selm.nodegraph.eval` (`{ graph? }` → bila `graph` kosong pakai `exampleNodeGraph()`; invalid → `{ ok:false, error, errors }`).
- `GET /api/nodegraph/example` → 200 `{ ok:true, graph, evaluation }`.
- `POST /api/nodegraph/eval` body `{ graph? }` → 200 hasil evaluasi; graph invalid → 400 `{ ok:false, error, errors }`.
- `GET /api/state`/`/api/health` tidak berubah.

### 4.3 UI

Kartu **Node graph** di tab Basis: `#m5-nodegraph`, tombol `#btn-nodegraph-eval`, link `#link-nodegraph-example`
(href `/api/nodegraph/example`), ringkasan `#nodegraph-summary`. Teks jujur: evaluator deterministik + graph contoh
siap pakai; belum ada kanvas drag-and-drop. `app.js`: `loadNodegraphCard(report)` + handler klik.

### 4.4 Test `tests/visual-programming.test.js` (5 tes)

1. `NODEGRAPH_DEFAULTS` + `NODEGRAPH_TYPES` 10 tipe; `validateNodeGraph(exampleNodeGraph())` → `{ ok:true }`; graph
   dengan cycle / tipe tak dikenal / edge menggantung / id duplikat / node > 64 → `{ ok:false }` dengan error jelas.
2. `exampleNodeGraph()` deterministik (dua panggilan JSON identik): 14 node, 29 edge; `evalNodeGraph` → 5 elemen
   (4 wall + 1 floor), counts `{ walls:4, floors:1, elements:5 }`, bounds `[-75,-75,-150]`–`[10075,8075,2800]`, hash 12 hex.
3. `math` (add/sub/mul/div; div 0 error), `slider` clamp/step, `grid` 2×3 → 6 titik urutan baris-major, `material`
   mengganti material tanpa mutasi input, `merge` flatten, `output` kosong → `{ ok:false, error:"No elements in graph output" }`.
4. `evalNodeGraph` memakai `makeWall`/`makeFloor` yang ada: elemen hasil punya `type`, `name`, `material`, `solids`
   tidak kosong; dua panggilan → hash identik; tidak bergantung `Date.now()`.
5. API/tool/UI: `GET /api/nodegraph/example` 200 (14/29/5), `POST /api/nodegraph/eval` graph contoh 200, graph invalid
   400, tool `selm.nodegraph.example`/`selm.nodegraph.eval` ok, UI memuat `#m5-nodegraph`, `#btn-nodegraph-eval`,
   `#link-nodegraph-example`, `#nodegraph-summary`, dan `app.js` memuat `loadNodegraphCard`.

## 5. Kriteria penerimaan

- Root `npm test` **152 → 157/157**, deterministic `npm test` 56/56, `cargo test --workspace` 17/17,
  `deterministic/scripts/verify.sh` VERIFY_OK.
- Tanpa dependency baru; tidak mengubah keluaran export/API yang sudah ada.
- Determinisme: dua panggilan `exampleNodeGraph()`/`evalNodeGraph()` → teks & hash identik; tidak bergantung waktu.
- PR wajib membawa: CHANGELOG root + deterministic, `docs/visual-programming.md` (status → diimplementasikan +
  checklist [x] + bukti), `docs/COMPETITORS.md` status gap, `docs/roadmap.md`, release notes, versi rilis
  berikutnya, tag + rilis `vX.Y.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip`.

## 6. Catatan jujur

- Iterasi pertama = evaluator + graph contoh + API/UI ringkasan; **bukan** kanvas drag-and-drop, bukan plugin
  ecosystem Grasshopper/Dynamo, bukan NURBS/SubD.
- Hanya 10 tipe node; tidak ada loop/recursion/custom script; `grid` hanya menghasilkan titik (belum array/pattern
  geometry kompleks).
- Tidak ada sinkronisasi dua arah dengan Rhino/Grasshopper atau Revit/Dynamo; graph SELM berdiri sendiri.


## 7. Checklist implementasi (1.27.0)

- [x] `src/core/nodegraph.js` — `NODEGRAPH_DEFAULTS` (1.0/64/128/16), `NODEGRAPH_TYPES` 10 tipe, `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph` (id unik, tipe dikenal, socket valid, input wajib, cycle, batas node/edge), `evalNodeGraph` (topologis deterministik, math/slider/vector/wall/floor/grid/material/merge/output), `exampleNodeGraph()`.
- [x] Tool `selm.nodegraph.example`, `selm.nodegraph.eval`; API `GET /api/nodegraph/example`, `POST /api/nodegraph/eval` (graph invalid → 400).
- [x] UI kartu **Node graph** (`#m5-nodegraph`, `#btn-nodegraph-eval`, `#link-nodegraph-example`, `#nodegraph-summary`, `#nodegraph-meta`) di tab Basis + `loadNodegraphCard`.
- [x] `tests/visual-programming.test.js` 5/5; root `npm test` **157/157**; deterministic 56/56.
- [x] `deterministic/scripts/verify.sh`: output penuh `npm test` disimpan saat gagal (catatan reviewer HOME-6), ringkas `tail -12` saat sukses.

## 8. Bukti (1.27.0)

- `exampleNodeGraph()`: 14 node (`w,d,h,t,o,vw,vd,vd2,wall1..4,floor,out`), 29 edge, dua panggilan JSON identik.
- `evalNodeGraph(exampleNodeGraph())`: order `w,d,h,t,o,vw,vd,vd2,wall1,wall2,wall3,wall4,floor,out`; counts `{nodes:14, edges:29, walls:4, floors:1, elements:5}`; elemen `Node Wall 1..4` (brick, tebal 150, tinggi 2800, panjang 10000) + `Node Floor` (concrete, tebal 150); bounds min `[-75,-75,-150]`, max `[10075,8075,2800]`, size `[10150,8150,2950]`; hash `a0e05b5fa702` deterministik.
- Validasi menolak: tipe tak dikenal, edge menggantung, id duplikat, cycle, input wajib hilang, node > 64.
- Math add/sub/mul/div (div 0 → error), slider clamp/step (999→500, 234→250 pada min 100/max 500/step 50), grid 2×3 → 6 titik baris-major, material tidak memutasi input, merge flatten, output kosong → `{ok:false,error:"No elements in graph output"}`.
- API live: `GET /api/nodegraph/example` 200 (14/29/5, hash `a0e05b5fa702`), `POST /api/nodegraph/eval` 200, graph invalid → 400; tool `selm.nodegraph.example`/`eval` ok; UI markers ada + `loadNodegraphCard` di `app.js`.
- Jujur: belum ada kanvas drag-and-drop, plugin ecosystem, NURBS/SubD, loop/recursion/custom script, atau sinkronisasi Grasshopper/Dynamo.

## 9. Verifikasi reviewer HOME-6 (2026-12-30, PR #39)

- PR **#39** `feat/nodegraph` (`ab117ed`) → merge **`8bc45a7`** (2026-12-30T07:39:40Z); rilis **`v1.27.0-deterministic`** published 07:40:51Z, workflow `52704991161` success, **60 aset**.
- Kode di `8bc45a7`: root `npm test` **157/157 pass** (`tests/visual-programming.test.js` 5/5), `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5), `deterministic/scripts/verify.sh` (`SELM_WEB_PORT=4599`) → **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Probe ulang angka spec (tidak bergantung pada tes): `exampleNodeGraph()` 14 node / 29 edge; `evalNodeGraph` → order `w,d,h,t,o,vw,vd,vd2,wall1,wall2,wall3,wall4,floor,out`, counts `{nodes:14,edges:29,walls:4,floors:1,elements:5}`, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` size `[10150,8150,2950]`, hash **`a0e05b5fa702`**; dua panggilan → JSON identik (deterministik). Elemen `Node Wall 1..4` (brick, A-WALL) + `Node Floor` (concrete, A-FLOOR).
- Validasi negatif (via modul dan lewat API): id duplikat → `Duplicate node id: a`; tipe tak dikenal → `400`; edge menggantung → error endpoint; input wajib hilang → `Node m (math) missing required input: a`; node > 64 → `Too many nodes: 70 > 64`; cycle → `400`; `math div` dengan b = 0 → `Division by zero in node m`; graph tanpa output elemen → `{ok:false,error:"No elements in graph output"}`; `grid` 3×2 → 6 elemen.
- API live (:4600): `/api/health` version **1.27.0**; `GET /api/nodegraph/example` 200; `POST /api/nodegraph/eval` 200 (hash `a0e05b5fa702`, counts cocok); endpoint nodegraph tidak ada di edisi `deterministic` (memang hanya root JS — bukan defect).
- Tool `selm.nodegraph.example` / `selm.nodegraph.eval` terdaftar di `src/agent/tools.js`; UI marker `#m5-nodegraph`, `#btn-nodegraph-eval`, `#nodegraph-summary`, `#nodegraph-meta` + `loadNodegraphCard` ada di `src/web/public/`.
- Rilis v1.27.0: 4 `.sha256` cocok dengan binary/arsip (tar.gz 7.376.203 B, zip 6.987.839 B, `selm-rs` 5.616.752 B, `selm-gui` 10.685.728 B); tar.gz 11 entri, `selm-rs --version` → `selm-rs 1.27.0`; zip 9 file, tanpa byte `VCRUNTIME140`.
- Dokumen tidak drift (157/157 root, 56/56 deterministic, 17/17 cargo, versi 1.27.0 konsisten). Tidak ada temuan fungsional pada fitur node-graph.
- **Koreksi tindak lanjut (verifikasi ulang 2026-12-30):** (a) `selm-rs.sha256` dan `selm-gui.sha256` di rilis v1.27.0 berisi path build `deterministic/rust/target/release/...` sehingga `sha256sum -c` gagal pada aset unduhan meski nilai hash cocok dengan binary — issue verification-finding **#40** (perbaikan workflow + unggah ulang checksum); (b) `docs/COMPETITORS.md` §2.16 sebelumnya masih menulis "visual programming" di daftar Belum — sudah dikoreksi reviewer menjadi unggul node-graph 1.27.0 + sisa kanvas drag-and-drop/plugin.
