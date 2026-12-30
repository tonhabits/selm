# Feature Tree deterministik (Project Browser) — Spesifikasi & Kriteria

Status: **diimplementasikan di v1.32.0** (spec reviewer HOME-6 2026-12-31; diimplementasikan, diverifikasi, dan dirilis builder HOME-5 2026-12-31). Gap #25 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: FreeCAD "parametric feature tree" di [`COMPETITORS.md`](COMPETITORS.md) §FreeCAD, prioritas **P1**.
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `523cee3`.
Target: **v1.32.0**, root test **186 → 191/191** (5 tes baru `tests/feature-tree.test.js`), `deterministic` 56/56 dan cargo 17/17 tidak berubah.

## 1. Kondisi saat ini (terukur di `523cee3`)

- `design.elements[]` tiap elemen berisi `{ id, type, name, layer, material, params, solids }` — id deterministik dari [`element-id-deterministic.md`](element-id-deterministic.md) (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, `dsg_0001`).
- Demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}` → **27 elemen**: `A-WALL` 17, `A-FLOOR` 5, `A-ANNO` 5 (dihitung `node -e` dari `rt.project.design.elements`); `design.layers` 12 layer (`A-WALL`, `A-FLOOR`, `A-COLS`, `A-BEAM`, `A-STAIR`, `A-ROOF`, `A-DOOR`, `A-WINDOW`, `A-FURN`, `A-ANNO`, `C-ROAD`, `0`).
- 5D Model workspace (`src/web/public/index.html:177-184`) punya 6 tab: `model`, `drawings`, `programme`, `cashflow`, `costplan`, `basis`; router di `app.js:1951-1962` (`state.m5Tab`). **Belum ada** panel pohon / daftar fitur; elemen hanya bisa dipilih dari kanvas 3D, tabel schedule, atau chip `element-refs` ([`element-refs.md`](element-refs.md)).
- Tidak ada struktur `parent`/`children` atau riwayat fitur di `design` — `design.version` hanya counter integer, `design.meta` hanya `{createdAt, updatedAt, generator, checks}`.
- `src/core/parametric.js` adalah generator satu arah (`DEFAULT_PARAMS` → `buildParametricDesign`) — tidak menyimpan langkah/langkah-nya sebagai pohon.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan riwayat parametrik sketch → pad → pocket seperti FreeCAD (tidak ada sketch solver, constraint, atau replay rebuild), bukan family editor/worksharing Revit. Yang dikerjakan: **pohon fitur read-only deterministik** atas design saat ini — grup → elemen, urutan stabil, bisa dicari, dipilih (memakai `state.selectedId` yang sudah ada), dan disembunyikan per grup lewat `design.layers[*].visible` yang sudah ada. Perubahan apa pun pada design tetap lewat tool yang ada (`selm.element.add`, `selm.mep.auto`, …).

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/feature-tree.js` (tanpa dependency, tanpa state)

- `FEATURE_TREE_KINDS = ["group", "element"]`.
- `buildFeatureTree(design)` → `{ kind: "group", id: "tree:root", label: design.name, count: N, children: [...] }`.
  - Grup = layer, urut pakai urutan `Object.keys(design.layers)` lalu layer tak dikenal di urut alfabetis (agar deterministik).
  - Node grup: `{ kind: "group", id: "tree:layer:A-WALL", label: "A-WALL", layer, visible, count, children }`.
  - Node elemen (daun): `{ kind: "element", id: el.id, type, name, layer, count: 1 }`.
  - Daun di dalam grup urut `el.id` (bukan urutan array), supaya hash stabil.
  - Elemen tanpa `layer` masuk grup `"(no layer)"` dan tetap terhitung.
- `flattenFeatureTree(tree)` → array baris `{ depth, id, kind, label, type, layer, count }` (pre-order; grup dulu, `depth` 0 = root).
- `searchFeatureTree(tree, query)` → tree subset: cocok pada `label`, `id`, `type`, atau `layer` (case-insensitive substring); grup ikut muncul bila ada keturunan cocok, `count` = jumlah keturunan cocok.
- `featureTreeSummary(design)` → `{ groups, elements, maxDepth, byLayer, emptyGroups, hash }`; `hash` = 12 hex dari `sha256` JSON tree (pola sama dengan `stepSummary`/`shareIdFor`).
- `featureTreeToCSV(tree)` → header `path,kind,id,type,count` + 1 baris per node (path = `label/label/…` dipisah `" / "`), CRLF → `\n`, escape kutip.
- `toggleFeatureGroup(design, layer, visible)` → set `design.layers[layer].visible = !!visible` untuk layer yang ada (tidak menambah layer baru), kembalikan layer (immutable-pattern seperti `setSheetReview`).

### 3.2 Tool (`src/agent/tools.js`)

- `selm.tree.summary` (tanpa argumen) → `featureTreeSummary(design)`; `{ csv: true }` mengembalikan CSV.
- `selm.tree.toggle` `{ layer, visible }` → `toggleFeatureGroup` + `rebuildSchedule()` tidak perlu; wajib `verifyDesign()` tetap `ok`.

### 3.3 API (`src/web/server.js`)

- `GET /api/feature-tree` → 200 `{ ok: true, tree, rows, summary }`.
- `GET /api/feature-tree.csv` → 200 `text/csv`, attachment `selm-feature-tree.csv`.
- `POST /api/feature-tree/toggle` `{ layer, visible }` → 200 `{ ok: true, layers }`; layer tak dikenal → 400.
- Jangan menambah payload besar ke `/api/state` (cukup `/api/feature-tree`).

### 3.4 UI (`src/web/public/app.js` + `index.html`)

- Tab baru di `#m5-tabs`: `<button data-m5="tree">Tree</button>` + `<div class="m5-view" id="m5-view-tree">` (judul `FEATURE TREE`, kotak cari `#m5-tree-search`, `<ul id="m5-tree">`).
- `renderFeatureTree()` dipanggil dari router `app.js:1951-1962` (`if (tab === "tree") renderFeatureTree();`), memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js` (server sudah menyajikan `/core/*.js`).
- Baris grup: ikon buka/tutup, nama layer, badge `count`, tombol `Hide/Show` (`data-tree-toggle="A-WALL"`) → `POST /api/feature-tree/toggle` lalu refresh 3D. Baris elemen: `id` + `name`, klik → `state.selectedId = id` + `renderInspector()` (memakai jalur pilih yang sudah ada), plus chip drawing/cost plan ref yang sudah ada.
- Badge tab: `Tree` + jumlah grup (mis. `Tree 3`) setelah data siap.

### 3.5 Test (`tests/feature-tree.test.js`, 5 tes)

1. Unit: `buildFeatureTree` demo house → grup `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5, total 27, `flattenFeatureTree` jumlah baris = grup + 27 + root.
2. Unit: determinisme — dua panggilan `featureTreeSummary` pada design yang sama → `hash` identik; urutan daun = urut id (bukan urut tambah) setelah elemen ditambah terbalik.
3. Unit: `searchFeatureTree(tree, "wall")` menyisakan grup `A-WALL` + keturunannya; `featureTreeToCSV` punya header `path,kind,id,type,count` dan tepat `groups + elements + 1` baris.
4. Unit: `toggleFeatureGroup(design, "A-WALL", false)` → `design.layers["A-WALL"].visible === false`; layer tak dikenal → `null` (tidak menambah layer).
5. Web: `GET /api/feature-tree` 200 memuat `tree` + `summary` (elements 27), `GET /api/feature-tree.csv` 200 `text/csv` header benar, `POST /api/feature-tree/toggle` layer salah → 400; `index.html` memuat `data-m5="tree"` dan `app.js` memuat `renderFeatureTree`.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [x] Root `npm test` **191/191**, `deterministic/npm test` 56/56, `cargo test --workspace --offline` 17/17, `deterministic/scripts/verify.sh` → `VERIFY_OK` (server di port baru dulu).
- [x] `GET /api/feature-tree` 200: 3 grup / 27 elemen / `hash` 12 hex stabil dua panggilan; CSV header `path,kind,id,type,count`.
- [x] Tab `Tree` ada di 5D Model workspace, muncul di `index.html`, `renderFeatureTree` ada di `app.js`.
- [x] Tidak ada klaim riwayat parametrik (sketch/pad/pocket) atau replay rebuild; catatan kejujuran ditulis di kartu tab.
- [x] Baris gap #25 + tabel fitur 5D di [`replace-all-matrix.md`](replace-all-matrix.md), [`roadmap.md`](roadmap.md), `CHANGELOG.md` root + `deterministic/CHANGELOG.md` sinkron dan memuat angka terukur.
- [x] Versi **1.32.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json`, `/api/health` web; rilis `v1.32.0-deterministic` (60 aset: 8 inti + 52 pendamping — ingat langkah unggah manual, lihat [`step-3mf-export.md`](step-3mf-export.md) §9).

## 5. Referensi kode yang relevan

- `src/core/design-graph.js` (`createDesign`, `addElement`, `designSummary`) — struktur `design.elements` + `design.layers`.
- `src/core/element-refs.js` (`drawingRefsForElement`, `costPlanRefForElement`) — chip yang dipakai ulang di baris elemen.
- `src/web/public/index.html:177-184` (tab 5D), `app.js:1951-1962` (router tab), `app.js:712-750` (`renderInspector`).
- `src/web/server.js:583` (`/api/nrm1`), `:655` (`/api/element/refs`) — pola route JSON + CSV.
- `tests/step-3mf.test.js:12-20` — pola `SelmRuntime` + `selm.house.layout` untuk demo house.

## 6. Kenapa ini P1

FreeCAD (LGPL) sudah punya parametric feature tree + BIM Workbench; Revit/BricsCAD punya project browser hierarkis. SELM punya id elemen deterministik (`element-id-deterministic.md`), layer, dan referensi silang drawing/cost plan — pohon fitur adalah lapisan navigasi termurah untuk menutup gap "project browser" tanpa menyentuh kernel geometri, dan tidak mengubah perilaku default apa pun.

## 7. Bukti implementasi (v1.32.0, terukur 2026-12-31)

- **Tes**: `tests/feature-tree.test.js` **5/5** (grup demo house A-WALL 17 / A-FLOOR 5 / A-ANNO 5 total 27 + `(no layer)`; determinisme hash dua panggilan + elemen ditambah terbalik, daun urut id; search `"wall"` + CSV header/escape; toggle existing + unknown null; API/tool/UI). Root **191/191**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.32.0`, `EVIDENCE_OK version=1.32.0`).
- **Modul**: `src/core/feature-tree.js` — `FEATURE_TREE_KINDS`, `buildFeatureTree`, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex; SHA-256 pure JS agar `/core/feature-tree.js` bisa diimpor browser tanpa `node:crypto`), `featureTreeToCSV`, `toggleFeatureGroup`; grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis; daun urut `el.id`; `(no layer)` untuk elemen tanpa layer; layer tak dikenal → `null` tanpa menambah layer.
- **Demo house 10000×8000** (runtime `SELM Project`): **3 grup** (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / **27 elemen** / maxDepth 2 / 9 layer kosong (`emptyGroups: 9`) / hash `666b4fe3aa31`; CSV header `path,kind,id,type,count` + 31 baris node (root + 3 grup + 27 elemen) = 32 baris, 2.143 B, sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567`; dua panggilan + elemen ditambah terbalik hash identik, daun urut id.
- **Live API root `:4871`** (default server 38 elemen): `/api/health` → `1.32.0`; `GET /api/feature-tree` 200 `{ok:true,tree,rows,summary}` → 8 grup / 38 elemen / 47 baris / maxDepth 2 / `emptyGroups` 4 / hash `a6419c6dadc4`; `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv`, 3.265 B, 47 baris node + header, sha256 `58f22e2ff6884c05f977ec94efbf51ddeaddda814b6324aec4c7e9a4a7d22e70`; `POST /api/feature-tree/toggle` layer salah → 400, `A-WALL` false → 200 `{ok:true,layers}` lalu true → 200.
- **Tool/UI**: `selm.tree.summary` (`{csv:true}` → CSV) + `selm.tree.toggle` (`verifyDesign` tetap `ok`); `index.html` tab `Tree` (`data-m5="tree"`, `#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, judul `FEATURE TREE`, catatan kejujuran); `app.js` `renderFeatureTree()` memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js`, Hide/Show via POST + refresh 3D, pilih elemen lewat `state.selectedId` + `renderInspector()`, chip drawing/cost plan; badge tab `Tree 3` pada demo house.
- **Versi/rilis**: bump 1.32.0 seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.32.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`); rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B); detail di `docs/release-notes/v1.32.0.md`.

## Verifikasi ulang reviewer HOME-6 (2026-12-31 01:4x WIB)

- Klaim kondisi saat ini dicek ulang di `main` `70078a5`: 6 tab 5D Model (`model`, `drawings`, `programme`, `cashflow`, `costplan`, `basis`) ada di `src/web/public/index.html:177-184`; router `state.m5Tab` di `app.js:1951-1962`; `src/core/parametric.js` mengekspor `DEFAULT_PARAMS`, `normalizeParams`, `buildParametricDesign`; `src/core/design-graph.js` memakai `version: 1` + increment; demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}` → **27 elemen**, **12 layer** (`0`, `A-WALL`, `A-FLOOR`, `A-COLS`, `A-BEAM`, `A-STAIR`, `A-ROOF`, `A-DOOR`, `A-WINDOW`, `A-FURN`, `A-ANNO`, `C-ROAD`). Tidak ada koreksi.

## 8. Verifikasi reviewer HOME-6 (v1.32.0, PR #55, 2026-12-31 06:4x WIB)

Verifikasi independen di worktree bersih terpisah @ `8633ff9` (merge PR #55 `feat/feature-tree`, 23:20:46Z; fitur `8dacef3`), tanpa `node_modules` lama:

- **Instalasi segar**: `cd deterministic && npm ci` sukses (9 packages, 0 vulnerabilities).
- **Tes**: root **191/191** (`tests/feature-tree.test.js` 5/5), deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), CLI `1.32.0`, `verify.sh` port 4622 **VERIFY_OK** (`web: SELM Deterministic 1.32.0`, `EVIDENCE_OK version=1.32.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (2 `SelmRuntime` segar bernama sama `SELM Project`, demo house 10000×8000 bedrooms 2): root `tree:root` count 27, label = nama design; grup `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5; `flattenFeatureTree` 31 node (root + 3 grup + 27 daun, daun urut `wall_0001..0017`/`floor_0001..0005`/`label_0001..0005`); `featureTreeSummary` `{groups:3,elements:27,maxDepth:2,byLayer:{A-WALL:17,A-FLOOR:5,A-ANNO:5},emptyGroups:9,hash:"666b4fe3aa31"}` identik keduanya; CSV 2.143 B / 32 baris / header `path,kind,id,type,count` / sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567` identik keduanya; `searchFeatureTree(tree,"wall")` mengembalikan subtree 17 elemen; `toggleFeatureGroup(design,"A-WALL",false)` → `{visible:false}`, layer tak dikenal → `null`. Catatan: hash memuat label root = nama design, jadi dua proses dengan nama design berbeda menghasilkan hash berbeda (sesuai desain); dengan design/nama sama hash identik.
- **Live API :4626** (design default server 38 elemen): `/api/health` 1.32.0; `GET /api/feature-tree` 200 `{ok:true,tree,rows,summary}` → 8 grup / 38 elemen / 47 baris / maxDepth 2 / emptyGroups 4 / hash `a6419c6dadc4`; `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv` 3.265 B 47 baris sha256 `58f22e2ff688…`; `POST /api/feature-tree/toggle` `{layer:"A-WALL",visible:false}` 200 ok, layer tak dikenal → 400 `Unknown layer: NOPE`. Tool `selm.tree.summary` (`tools.js:544`) + `selm.tree.toggle` (`tools.js:554`); UI tab Tree (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, `renderFeatureTree` di `app.js`).
- **Rilis `v1.32.0-deterministic`** (23:21:01Z, target `8633ff9`, workflow `52861054795` success): **60 aset**; 4/4 `.sha256` lolos `sha256sum -c` (tar.gz `772afa38d11b…` 7.393.282 B, zip `963aff0ef3bd…` 7.004.917 B, selm-rs `d75a9e94a255…` 5.616.736 B, selm-gui `5dca2e50ce8a…` 10.685.736 B); tar.gz 11 entri versi `1.32.0` glibc maks 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.507 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset release notes `37a28e42720a…` 8.119 B, `CHANGELOG.md` `a3d3e9a6de28…` 246.711 B, `smoke-gui.sh` `35643b1aa2b3…` identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows `zip entries: 9 self-contained CRT OK`. Catatan: aset rilis sempat 56 saat pertama dicek 23:34 UTC lalu lengkap 60 pada 23:36 UTC (builder masih mengunggah pendamping); audit final di 60 aset.
- **Drift ditemukan & dikoreksi**: `docs/replace-all-matrix.md` §8 + §11 masih `186/186` (diperbarui ke **191/191** + `feature-tree 5` di daftar modul); versi 1.32.0 konsisten (`deterministic/package.json`, `Cargo.toml`, `launcher/manifest.json` latest 1.32.0, `docs/launcher-docs.json`, web health), `docs/reference-parity.md` 191/191, `docs/roadmap.md` feature-tree ✅ 1.32.0. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
