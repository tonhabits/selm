# Spec gap P1/P2 — STEP AP214 import lite (faceted B-rep, local-first deterministik)

Status: **increment 1 selesai** — core `src/core/step-import.js` + `tests/step-import.test.js` 5/5, root **256/256** (builder HOME-5, 2027-01-01); target rilis **v1.43.0**, 5 increment (increment 2–5 belum).
Asal gap: [`COMPETITORS.md`](COMPETITORS.md) — STEP import belum ada di Rhino, FreeCAD, Fusion 360, DraftSight, GstarCAD, BricsCAD, dan AutoCAD (export STEP AP214 + 3MF ✅ 1.30.0 di [`step-3mf-export.md`](step-3mf-export.md); impor STEP masih tercatat "belum").
Spec ini melengkapi export STEP AP214 lite yang sudah ada (`src/core/step-3mf.js`): sekarang SELM bisa **membaca kembali** STEP faceted B-rep hasil ekspornya (dan STEP faceted B-rep sederhana lain dengan subset entitas yang sama) menjadi produk + solid + face + vertex deterministik. **Bukan** STEP AP214 penuh, **bukan** B-rep analitik/NURBS, **bukan** IGES, **bukan** import assembly/transform/warna/layer.

## 1. Kondisi saat ini (terukur di `main` 2027-01-01, v1.42.0)

- `src/core/step-3mf.js`: `meshToSTEP(meshes, opts)` menulis STEP AP214 faceted B-rep — header `ISO-10303-21;` + `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'))` + `DATA;`; entitas per produk: `PRODUCT`, `PRODUCT_DEFINITION_FORMATION`, `PRODUCT_DEFINITION`, `PRODUCT_DEFINITION_SHAPE`, `ADVANCED_BREP_SHAPE_REPRESENTATION`, `SHAPE_DEFINITION_REPRESENTATION`; per solid: `FACETED_BREP`, `CLOSED_SHELL`, `ADVANCED_FACE`, `PLANE`, `AXIS2_PLACEMENT_3D`, `FACE_OUTER_BOUND`, `POLY_LOOP`; `CARTESIAN_POINT` per vertex; unit `( LENGTH_UNIT() NAMED_UNIT(*) SI_UNIT(.MILLI.,.METRE.) )`; timestamp header konstan `1970-01-01T00:00:00`.
- Demo house 10000×8000 bedrooms 2 (`selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`): STEP export **102.243 B**, hash `0116aa28b03d`, **2.461 entitas**, **22 `PRODUCT`**, **42 `FACETED_BREP`**, **42 `CLOSED_SHELL`**, **262 `ADVANCED_FACE`**, **262 `FACE_OUTER_BOUND`**, **262 `POLY_LOOP`**, **336 `CARTESIAN_POINT`**, bounds 10150×8150×2950 mm.
- `src/core/ids-lite.js` mengekspor `sha256Hex`/`stableStringify` (pure JS, tanpa `node:crypto`) untuk hash 12 hex; `src/core/bcf-import.js` sudah punya pola parser teks lite + `readZipStore` (tidak dipakai di STEP karena STEP teks polos).
- Belum ada: parser entity STEP (`#N = TYPE(...);`), rekonstruksi `FACETED_BREP` → `CLOSED_SHELL` → `ADVANCED_FACE` → `POLY_LOOP` → `CARTESIAN_POINT`, ringkasan/hash produk impor, validasi, tool/API/UI. Tidak ada dependensi baru; semua murni JS deterministik.

## 2. Lingkup yang jujur (batas tegas)

**STEP import lite** — hanya **subset faceted B-rep** yang ditulis `meshToSTEP`:
- teks ISO-10303-21 dengan `HEADER;` + `DATA;` + `ENDSEC;` + `END-ISO-10303-21;`;
- entity satu baris atau multi-baris `#N = TYPE(args);`; komentar `/* ... */` diabaikan; string `'...'` dengan escape `''`;
- unit panjang wajib `SI_UNIT(.MILLI.,.METRE.)` (mm); unit lain → `ok:false` (`unsupported length unit`);
- geometri: `FACETED_BREP` → `CLOSED_SHELL` → daftar `ADVANCED_FACE` → `FACE_OUTER_BOUND` → `POLY_LOOP` → `CARTESIAN_POINT`; nama/id produk dari `PRODUCT('id','name',...)` lewat relasi `ADVANCED_BREP_SHAPE_REPRESENTATION`/`SHAPE_DEFINITION_REPRESENTATION` bila ada, fallback `product_<n>`;
- entitas non-geometri lain (context/unit/plane/axis/direction) diabaikan setelah validasi ringan; **tidak** membaca NURBS/`ADVANCED_BREP` analitik, `EDGE_CURVE`/`B_SPLINE_*`, assembly transform, warna/layer AP214, material/PSet, atau IGES;
- **tidak** mengubah design graph/takeoff/render: hasil impor disimpan sebagai artifact `project.artifacts["step-import"]` (daftar produk + solid + face + vertex) dan bisa diekspor ringkasan/CSV; belum ada konversi otomatis ke elemen SELM, belum ada viewer 3D STEP, belum ada round-trip tulis balik ke STEP selain export `stepFromDesign` yang sudah ada.

Wajib tampil di UI + `STEP_IMPORT_HONESTY_NOTES` (3 poin).

## 3. Spesifikasi core — `src/core/step-import.js`

### 3.1 Data + default

- `STEP_IMPORT_DEFAULTS` beku: `{ hashLen: 12, maxBytes: 2_000_000, maxEntities: 20_000, maxProducts: 500, maxSolids: 500, maxFaces: 5_000, stamp: "1970-01-01T00:00:00" }`.
- `STEP_IMPORT_HONESTY_NOTES` (3 poin):
  1. "Hanya subset STEP faceted B-rep (FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE/POLY_LOOP/CARTESIAN_POINT) — tanpa NURBS/B-rep analitik, IGES, atau assembly transform";
  2. "Unit panjang wajib milimeter (.MILLI.); tanpa warna/layer AP214, material/PSet, atau relasi assembly";
  3. "Hasil impor disimpan sebagai artifact lokal (step-import); tidak mengubah design graph/takeoff dan tidak menulis balik STEP".
- Bentuk produk impor: `{ id, name, solids: [{ vertices: [[x,y,z], ...], faces: [[i,j,k,...], ...] }] }` (angka `round6`, urut produk sesuai dokumen, urut solid sesuai dokumen, urut face sesuai dokumen, vertex unik per solid urut kemunculan pertama di face).
- Disimpan di `project.artifacts["step-import"]` (array produk, tanpa file disk/clock).

### 3.2 Fungsi

- `parseStepEntities(text, opts = {})` → `{ header, entities: Map<number, { id, type, args, raw }>, entityCount, schema, unit }`; validasi:
  - teks harus string/UTF-8 ≤ `maxBytes` dan diawali `ISO-10303-21;` serta berakhir `END-ISO-10303-21;` (setelah trim);
  - ambil `HEADER;` dan `DATA;`; parse `FILE_SCHEMA(('...'))` → `schema` (string di dalam kutip pertama, mis. `AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }`); unit dari `SI_UNIT(.MILLI.,.METRE.)` → `unit: "MILLI"`; unit lain/`SI_UNIT` tanpa `MILLI` → error `unsupported length unit`; tidak ada `SI_UNIT` → error `length unit missing`;
  - entity `#N = TYPE(args);` diparse dengan scanner argumen top-level (menghormati kutip `'...'` + escape `''`, nested paren, dan `#ref`), `type` uppercase; duplikat id / sintaks rusak / jumlah entity > `maxEntities` → error jelas;
  - komentar `/* ... */` dibuang; newline di dalam entity diperbolehkan (gabung sampai `;`).
- `importStep(text, opts = {})` → `{ ok, products, summary, issues }`:
  - rekonstruksi `PRODUCT` (id/name dari 2 arg pertama), `ADVANCED_BREP_SHAPE_REPRESENTATION` + `SHAPE_DEFINITION_REPRESENTATION` untuk memetakan produk → `FACETED_BREP`; fallback produk sintetis `product_<n>` bila relasi tidak lengkap;
  - tiap `FACETED_BREP` → `CLOSED_SHELL` → `ADVANCED_FACE` → `FACE_OUTER_BOUND` → `POLY_LOOP` → `CARTESIAN_POINT`; `POLY_LOOP` menutup loop dengan titik pertama di export → buang referensi terakhir bila sama dengan yang pertama; face minimal 3 vertex unik; titik yang tidak ditemukan / face < 3 vertex → issue dan face dilewati;
  - batas `maxProducts`/`maxSolids`/`maxFaces` → `truncated: true` di summary;
  - `summary = { ok, products, solids, faces, vertices, entities, bytesLength, schema, unit, truncated, hash }`; `hash` 12 hex SHA-256 pure JS dari `stableStringify(products)` (tanpa timestamp); `issues` kosong untuk input valid;
  - input invalid → `{ ok:false, products:[], summary:{ ok:false, products:0, solids:0, faces:0, vertices:0, entities:0, bytesLength, schema:"", unit:"", truncated:false, hash:"0".repeat(hashLen) }, issues:[pesan] }` (tidak melempar untuk error format); tidak ada `FACETED_BREP` valid → `ok:false` issue `no FACETED_BREP`.
- `stepImportSummary(products, opts = {})` → ringkasan dari produk tersimpan (`{ ok, products, solids, faces, vertices, hash }`, definisi hash sama).
- `stepImportToCSV(products, opts = {})` → header `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`; satu baris per solid (produk tanpa solid tetap 1 baris dengan `solid_index` kosong/0 dan bounds kosong); quoting aman; urut produk lalu solid.
- `validateStepImport(result, opts = {})` → `{ ok, issues[] }`: `products` array, `id`/`name` string, tiap solid `vertices` array ≥ 3 titik `[x,y,z]` angka finite, `faces` array face ≥ 3 indeks valid < jumlah vertex, `hash` 12 hex cocok `stepImportSummary(products)`, `products/solids/faces` ≤ batas, `truncated` boolean.

### 3.3 Plumbing (increment 2–3)

- Runtime (`src/agent/runtime.js`): `stepImports()`, `setStepImports(products)`, `clearStepImports()` di `project.artifacts["step-import"]`; `/api/state` hanya ringkasan `stepImports` (tanpa vertices/faces mentah).
- Tool (`src/agent/tools.js`): `selm.step.import` `{ text? | bytesBase64?, format?: "summary"|"csv" }` → impor + validasi + simpan artifact + tidak ada event audit untuk STEP import di increment ini (audit trail khusus review/BCF, jangan dicampur); return `{ ok, format, summary, products, validation, defaults, honestyNotes, csv? }`; input invalid → `{ ok:false, error, issues, summary }`. `selm.step.imports` `{ format?: "summary"|"csv" }`; `selm.step.imports.clear`.
- API (`src/web/server.js`): `POST /api/step/import` body `{ text }` atau `{ bytesBase64 }` → 200 `{ ok:true, summary, products, validation }`, invalid → 400 `{ ok:false, error, issues, summary }`; `GET /api/step/imports` → 200 `{ ok, summary, products, validation }`; `DELETE /api/step/imports` → 200 `{ ok:true, cleared, summary }`; `GET /api/export/step-import.csv` → 200 `text/csv; charset=utf-8` attachment `selm-step-import.csv`; `/api/state` tanpa payload mentah.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-stepimport` di tab Basis tepat setelah `#m5-step3mf` — `#stepimport-file` (input `.step`/`.stp` teks), `#btn-step-import`, `#btn-step-import-clear`, `#stepimport-summary`, `#stepimport-list`, `#link-stepimport-csv` (`/api/export/step-import.csv`), `#stepimport-honesty` 3 catatan jujur, `#stepimport-meta`; fungsi `loadStepImportCard`, `importStepFile`, `clearStepImports`; init `loadStepImportCard(false)`.

## 4. Tes `tests/step-import.test.js` (5 tes)

1. Defaults/honesty + parser entity: `STEP_IMPORT_DEFAULTS` beku, 3 honesty notes, `parseStepEntities` membaca `ISO-10303-21;` … `END-ISO-10303-21;`, komentar `/* */`, entity multi-baris, string escape `''`, nested args/`#ref`, schema/unit `AUTOMOTIVE_DESIGN`/`MILLI`; error non-STEP/unit salah/unit hilang/entity rusak/duplikat id/`maxEntities`.
2. Round-trip demo house: `stepFromDesign(design)` → `importStep(text)` → `ok:true`, `products 22`, `solids 42`, `faces 262`, `vertices 336`, `entities 2461`, `bytesLength 102243`, `schema`/`unit` cocok, `summary.hash` 12 hex + determinisme dua panggilan + dua proses segar (`spawnSync`), `validateStepImport` ok; tiap face ≥ 3 indeks valid; bounds produk impor sama dengan bounds export (`[-75,-75,-150]`–`[10075,8075,2800]` mm).
3. Kasus khusus: STEP 1 produk 1 solid 1 face segitiga (3 `CARTESIAN_POINT`) → `products 1/solids 1/faces 1/vertices 3`; `POLY_LOOP` yang menutup titik pertama tidak menggandakan vertex; produk tanpa relasi `SHAPE_DEFINITION_REPRESENTATION` fallback `product_<n>`; entity non-geometri diabaikan; `maxSolids`/`maxFaces` → `truncated:true`; input tanpa `FACETED_BREP` → `ok:false` issue `no FACETED_BREP`.
4. CSV + validate: header persis `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`; quoting nama dengan koma/kutip; baris per solid; `validateStepImport` menangkap products bukan array, vertex invalid, face indeks di luar range, hash salah, hash format salah, melebihi batas.
5. Edge/validasi + wiring: input invalid (`not step`, `bcf.version` bukan STEP, unit `.INCH.`) → `ok:false` dengan `issues`; `validateStepImport`; marker UI `#m5-stepimport`/`#stepimport-list`/`#btn-step-import`/`#link-stepimport-csv`/`#stepimport-honesty`; tool `selm.step.import`/`selm.step.imports`/`selm.step.imports.clear`; API `POST/GET/DELETE /api/step/import(s)` + CSV; runtime `project.artifacts["step-import"]`; HTTP probe 200/400 + `/api/state` tanpa payload mentah.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 1:** `src/core/step-import.js` + `tests/step-import.test.js` 5/5 (root 251 → 256/256); docs spec §7 bukti; CHANGELOG.
2. **Increment 2:** plumbing tool `selm.step.import/imports/imports.clear`, API `POST /api/step/import` + `GET/DELETE /api/step/imports` + `GET /api/export/step-import.csv`, runtime `project.artifacts["step-import"]`; perluas tes ke-5 jadi wiring; root tetap 256/256.
3. **Increment 3:** UI `#m5-stepimport` di tab Basis + honesty notes + `loadStepImportCard`/`importStepFile`/`clearStepImports`; docs/README/COMPETITORS/matrix sinkron; root tetap 256/256.
4. **Increment 4:** hardening round-trip + docs bukti: determinisme lintas proses, bounds, kasus fallback/truncated, validasi API/tool, spec §7 lengkap; root tetap 256/256.
5. **Increment 5:** bump versi 1.43.0 + docs rilis + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (boleh dipecah 5a bump/docs dan 5b rilis).

## 6. Kriteria penerimaan

- [ ] Root `npm test` **256/256** (5 tes baru `tests/step-import.test.js`); `deterministic/npm test` tetap 62/62; cargo 17/17; `deterministic/scripts/verify.sh` `VERIFY_OK`.
- [ ] Angka acuan terukur di §7: round-trip demo house (products 22 / solids 42 / faces 262 / vertices 336 / entities 2461 / bytes 102243 / schema / unit / hash), bounds, kasus khusus (segitiga, fallback, truncated, invalid).
- [ ] Mode/perilaku lain tidak berubah (STEP/3MF export, BCF export/import, model export GLB/OBJ/STL/IFC, PDF, sheet review/audit tetap; design graph/takeoff tidak berubah oleh import).
- [ ] Bump 1.43.0 + `docs/release-notes/v1.43.0.md` + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip.
- [ ] Jujur di UI + docs: subset faceted B-rep saja tanpa NURBS/analitik/IGES/assembly/warna/material; unit mm wajib; artifact lokal tidak mengubah design graph/takeoff; bukan STEP AP214 penuh.

## 7. Angka acuan & bukti implementasi

- Demo house STEP export (terukur 2027-01-01, v1.42.0): `stepFromDesign` → **102.243 B**, hash `0116aa28b03d`, **2.461 entitas**, **22 `PRODUCT`**, **42 `FACETED_BREP`**, **42 `CLOSED_SHELL`**, **262 `ADVANCED_FACE`**, **262 `FACE_OUTER_BOUND`**, **262 `POLY_LOOP`**, **336 `CARTESIAN_POINT`**, bounds 10150×8150×2950 mm.
- Target import round-trip (terukur di increment 1): `products 22`, `solids 42`, `faces 262`, `vertices 336`, `entities 2461`, `bytesLength 102243`, `schema "AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }"`, `unit "MILLI"`, `summary.hash` **`b5757e5ff265`** (12 hex, dikunci di tes + §7), bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm.
- **Increment 1 — core + 5 tes (selesai 2027-01-01)**: `src/core/step-import.js` (ekspor `STEP_IMPORT_DEFAULTS` beku, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary`, `stepImportToCSV`, `validateStepImport`; parser entity + unit wajib `.MILLI.` + rekonstruksi `PRODUCT → ADVANCED_BREP_SHAPE_REPRESENTATION → FACETED_BREP → CLOSED_SHELL → ADVANCED_FACE → FACE_OUTER_BOUND → POLY_LOOP → CARTESIAN_POINT`, fallback `product_<n>`, batas/truncated, hash 12 hex pure JS via `sha256Hex`/`stableStringify`). `tests/step-import.test.js` **5/5 pass** (3,4 dtk): (1) defaults/honesty + parser komentar/multi-baris/escape/nested args/`#ref`/error, (2) round-trip demo house `stepFromDesign` 102.243 B hash `0116aa28b03d` → import **22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas / 102.243 B**, `summary.hash b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]`, determinisme dua panggilan + proses segar (`spawnSync`), `validateStepImport` ok, (3) segitiga 1 produk/1 solid/1 face/3 vertex + fallback `product_1` + non-geometri diabaikan + `maxSolids`/`maxFaces` truncated + tanpa `FACETED_BREP` → `ok:false` issue `no FACETED_BREP`, (4) CSV header persis + quoting nama koma/kutip + baris per solid + validate menangkap products/vertex/face/hash/format hash/limit/truncated, (5) edge non-STEP/BCF/unit `.INCH.`/unit hilang/terlalu besar/entity rusak/duplikat/maxEntities/face point hilang → issue + face valid tetap diimpor. Root `npm test` **256/256 pass** (104,9 dtk). Belum ada: plumbing tool/API/CSV/runtime (increment 2), UI `#m5-stepimport` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.43.0 + rilis (increment 5).
- Bukti increment 2–5 ditambahkan saat dikerjakan.
- **Verifikasi reviewer HOME-6 (PR #113 merge 2468e34, spec STEP import lite)**: dicek di worktree terpisah — baseline diukur ulang di main `2468e34` dengan runtime house `selm.house.layout {w:10000,d:8000,bedrooms:2}` (27 elemen) + `stepFromDesign`: STEP **102.243 B** hash `0116aa28b03d` **2.461 entitas** (cocok spec), 22 `PRODUCT`/`PRODUCT_DEFINITION_FORMATION`/`PRODUCT_DEFINITION`/`PRODUCT_DEFINITION_SHAPE`/`ADVANCED_BREP_SHAPE_REPRESENTATION`/`SHAPE_DEFINITION_REPRESENTATION`, 42 `FACETED_BREP`/`CLOSED_SHELL`, 262 `ADVANCED_FACE`/`PLANE`/`FACE_OUTER_BOUND`/`POLY_LOOP`, 336 `CARTESIAN_POINT`, 284 `AXIS2_PLACEMENT_3D`; bounds `[-75,-75,-150]`–`[10075,8075,2800]` (10150×8150×2950 mm); schema `AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }`, unit `SI_UNIT(.MILLI.,.METRE.)`, stamp `1970-01-01T00:00:00`; `stepSummary` hash `0116aa28b03d`, `validateStep` ok; `src/core/step-3mf.js` ekspor `stepFromDesign`/`meshToSTEP`, `src/core/ids-lite.js` ekspor `sha256Hex`/`stableStringify`, `src/core/bcf-import.js` punya `readZipStore`; COMPETITORS/roadmap menyebut gap STEP import lite spec siap target v1.43.0 (root 251 → 256/256). Tidak ada temuan; editorial §3.3 dirapikan (pertanyaan retoris audit dihapus).

- **Verifikasi reviewer HOME-6 (PR #114 merge 757d75a, increment 1 core STEP import)**: dicek di worktree terpisah — diff 6 file +689/−5 (`src/core/step-import.js` 668 baris, `tests/step-import.test.js` 358 baris, spec +4/−4, roadmap, CHANGELOG); 7 export sesuai spec (`STEP_IMPORT_DEFAULTS`, `STEP_IMPORT_HONESTY_NOTES`, `parseStepEntities`, `importStep`, `stepImportSummary`, `stepImportToCSV`, `validateStepImport`), tanpa `node:crypto`/`Math.random`/`new Date`/`Date.now`; `tests/step-import.test.js` **5/5 pass**; probe round-trip house (27 elemen, STEP 102.243 B) → `importStep`: ok true, products 22, solids 42, faces 262, vertices 336, entities 2461, bytesLength 102243, schema `AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }`, unit `MILLI`, hash `b5757e5ff265` (12 hex), truncated false, issues 0; bounds `[-75,-75,-150]`–`[10075,8075,2800]`; semua face ≥3 indeks valid; `validateStepImport` ok; determinisme dua panggilan + proses node segar hash `b5757e5ff265` identik; invalid `not step` → ok false hash `000000000000` issue `not ISO-10303-21 STEP text`; root `npm test` **256/256 pass** (174,3 dtk). Tidak ada temuan.`
