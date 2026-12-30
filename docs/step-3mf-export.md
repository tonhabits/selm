# Gap P2 — STEP AP214 + 3MF export di root JS

Status: **diimplementasikan di v1.30.0** (spec + WIP awal ditulis reviewer HOME-6 2026-12-30; difinalkan, diverifikasi, dan dirilis builder HOME-5).
Gap: catatan kejujuran terbuka `MODEL_HONESTY_NOTES` di `src/core/model-export.js`
("Tidak ada STEP AP214, 3MF, atau PDF di JS (PDF tetap Rust)") dan baris sisa jujur di
`docs/replace-all-matrix.md` §akhir ("JS PDF/STEP/3MF"). STEP dan 3MF sudah lama jadi
format tukar wajib di alur CAD/CAM-CNC dan slicer 3D print; sekarang SELM hanya bisa
GLB/OBJ/STL/IFC di root JS.
Baseline root saat spec ditulis: **172/172** → sesudah `elementId` deterministik (1.29.1) baseline menjadi **176/176**; setelah implementasi: **181/181** (5 tes baru `tests/step-3mf.test.js`).

## 1. Kenapa gap ini nyata (terukur, 2026-12-30)

`MODEL_FORMATS = ["glb", "obj", "stl", "ifc"]`; `MODEL_CONTENT_TYPES` tidak punya entri STEP/3MF.
Probe reviewer pada demo house (`selm.house.layout {w:10000,d:8000,bedrooms:2}`):

| Ukuran | Nilai |
| --- | --- |
| elemen / mesh | 27 (17 wall, 5 floor, 5 label) |
| solid | 42 |
| vertex | 336 |
| face | 262 (`faceSizes` 3→20, 4→242) |
| triangle | 504 (wall 444, floor 60, label 0) |
| bounds | 10150×8150×2950 mm |

Label punya 0 geometri → 22 elemen ber-geometri, 42 solid, 504 triangle yang harus muncul di STEP dan 3MF.
Catatan: `modelMeshes()` mengembalikan 27 mesh termasuk label kosong; STEP/3MF **harus melewati mesh
dengan `faces.length === 0`** supaya tidak menghasilkan entitas kosong yang membuat viewer/slicer gagal.

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/step-3mf.js` (baru) | `STEP_DEFAULTS`, `TF3_DEFAULTS`, `STEP_HONESTY_NOTES`, `TF3_HONESTY_NOTES`, `meshToSTEP`, `meshTo3MF`, `stepFromDesign`, `tf3FromDesign`, `stepSummary`, `tf3Summary`, `validateStep`, `validate3mf` |
| `src/core/model-export.js` | `MODEL_FORMATS` → `["glb","obj","stl","ifc","step","3mf"]`; `MODEL_CONTENT_TYPES.step = "model/step"`, `.3mf = "application/vnd.ms-package.3dmanufacturing-3dmodel+xml"`; `MODEL_HONESTY_NOTES` diperbarui: STL tetap tanpa satuan, **tidak ada lagi klaim "tidak ada STEP/3MF"**; PDF tetap Rust |
| Tool | `selm.step.export` (`{format:"step"\|"summary"}`), `selm.3mf.export` (`{format:"3mf"\|"summary"}`) |
| API | `GET /api/export/step` (attachment `selm-design.step`), `GET /api/export/3mf` (attachment `selm-design.3mf`), `GET /api/step-3mf/summary`; desain kosong → **400** `"No elements in design"` |
| UI | kartu `#m5-step3mf` di tab Basis: `#step-summary`, `#tf3-summary`, `#link-step-export`, `#link-tf3-export`, `#btn-step-build`, `#btn-tf3-build` + `loadStep3mfCard()` (pola sama seperti `loadDwgCard`/`loadSkpCard`) |
| Tes | `tests/step-3mf.test.js` **5 tes** |
| Versi | 1.30.0 (JS/MCP/CLI/web/Cargo/Cargo.lock + `launcher/manifest.json`), rilis `v1.30.0-deterministic` **60 aset** (8 berkas inti dari workflow + 52 aset pendamping diunggah reviewer HOME-6 2026-12-31) + 4 `.sha256` lolos + `smoke-gui.sh` (lihat §9) |

Keluar dari lingkup (jujur, jangan diklaim): STEP **import**, B-rep analitik (NURBS/PLANE eksak), warna
STEP (AP214 colour), material/cluster 3MF multi-part, `*.model` 3MF production extension, PDF di JS.

## 3. Angka acuan (harus terkunci setelah implementasi)

Demo house root 10000×8000 bedrooms 2, `modelMeshes(design)` → STEP:

- header `ISO-10303-21;` … `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'))`, ekor `END-ISO-10303-21;`
- **42 `FACETED_BREP`** (satu per solid), **42 `CLOSED_SHELL`**, **262 `ADVANCED_FACE`**,
  **262 `FACE_OUTER_BOUND`**, **262 `POLY_LOOP`**, **336 `CARTESIAN_POINT`**
- unit `SI_UNIT($,.MILLI.)`, `CONVERSION_BASED_UNIT` tidak wajib
- `summary.entities` = jumlah baris entitas data section; `summary.solids` 42, `faces` 262, `vertices` 336
- determinisme: dua panggilan berurutan → `hash` (`sha256` 12 hex) **identik** (timestamp STEP harus
  konstanta, lihat §4.1)

Demo house → 3MF:

- zip valid, 4 entri minimal: `[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, `metadata.json` (opsional, boleh di "core properties" via `[Content_Types]`)
- `3D/3dmodel.model` memuat `<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">`
- **22 `<object>`** ber-geometri (`type="model"`, `name` = nama elemen), **336 `<vertex>`**, **504 `<triangle>`**
- `<build>` memuat 22 `<item objectid="…"/>` dalam urutan elemen
- `summary` → `objects` 22, `vertices` 336, `triangles` 504, `bytes` = panjang bytes zip, `hash` 12 hex
- byte zip **identik** antar panggilan (zip store, tanpa kompresi, tanpa timestamp DOS berubah — pakai
  `Date.UTC(1980,0,1)` sebagai time fisktur)

## 4. Spesifikasi implementasi

### 4.1 `meshToSTEP(meshes, opts)` — teks AP214

```js
export const STEP_DEFAULTS = { SCHEMA: "AUTOMOTIVE_DESIGN", MIME: "model/step", FILENAME: "selm-design.step", UNIT: "MILLI" };

export function meshToSTEP(meshes, { schema = STEP_DEFAULTS.SCHEMA, name = "SELM", timestamp = "1970-01-01T00:00:00" } = {}) {
  // ... mengembalikan { text, solids, faces, vertices, entities, hash }
}
```

- Header: `FILE_DESCRIPTION(('SELM design export'),'2;1')`, `FILE_NAME('selm-design.step','<timestamp>',('SELM'),('SELM'),'SELM','SELM','')`,
  `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'))`. **`timestamp` default konstan**
  (bukan `new Date()`) supaya hash stabil; kalau pemanggil mau cap waktu nyata, kirim lewat opsi.
- Untuk tiap mesh dengan `faces.length > 0`:
  `PRODUCT` → `PRODUCT_DEFINITION_FORMATION` → `PRODUCT_DEFINITION` → `PRODUCT_DEFINITION_SHAPE` →
  `SHAPE_DEFINITION_REPRESENTATION` → `ADVANCED_BREP_SHAPE_REPRESENTATION` memuat `FACETED_BREP`;
  `FACETED_BREP` → `CLOSED_SHELL` → per face `ADVANCED_FACE` + `PLANE` + `AXIS2_PLACEMENT_3D` +
  `FACE_OUTER_BOUND` + `POLY_LOOP` → `CARTESIAN_POINT` (satu `CARTESIAN_POINT` per vertex,
  id stabil berurutan `#1..#N`; `POLY_LOOP` menutup loop dengan mengulang titik pertama).
- Angka diformat `round6`; string lewat `stepStr` (escape `'` → `''`).
- Nama produk = `mesh.name` (label dilewati), `PRODUCT('{id}','{name}','',(#ctx))`.
- `hash` = `sha12(text)` (helper `sha12` sudah ada di `model-export.js`; boleh diimpor atau ditulis ulang lokal).

### 4.2 `meshTo3MF(meshes, opts)` — zip OPC store-only

```js
export const TF3_DEFAULTS = { MIME: "application/vnd.ms-package.3dmanufacturing-3dmodel+xml", FILENAME: "selm-design.3mf" };

export function meshTo3MF(meshes, { unit = "millimeter", name = "SELM" } = {}) {
  // ... mengembalikan { bytes, objects, vertices, triangles, hash }
}
```

- Zip ditulis sendiri **store (method 0)**: local file header `PK\x03\x04`, central directory `PK\x01\x02`,
  EOCD `PK\x05\x06`; CRC32 dihitung lokal (tabel 256 entri); waktu fisktur `1980-01-01 00:00` di kedua
  header supaya byte deterministik. (`node:zlib` tidak punya writer zip — jangan tarik dependensi baru.)
- `[Content_Types].xml`: `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` dengan
  `Default Extension="rels"` (`application/vnd.openxmlformats-package.relationships+xml`) dan
  `Default Extension="model"` (`application/vnd.ms-package.3dmanufacturing-3dmodel+xml`) + rels.
- `_rels/.rels`: `Relationship Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel" Target="/3D/3dmodel.model"`.
- `3D/3dmodel.model`: `<resources>` dengan `<object id="1..22" type="model" name="…"><mesh><vertices>…</vertices><triangles>…</triangles></mesh></object>`,
  lalu `<build><item objectid="1" … /></build>`. Hanya mesh ber-geometri yang jadi object.
- Triangulasi memakai `meshTriangles`/triangulate yang sudah ada di `model-export.js` (fan triangulation
  dari `faces[i]`, sama seperti STL) — jangan menulis triangulator kedua.
- escape XML untuk nama elemen (`& < > " '`).

### 4.3 Tool, API, UI

- `selm.step.export` → `{ok:true, format:"step", solids, faces, vertices, entities, bytesLength, hash, filename}` atau `{format:"summary"}`.
- `selm.3mf.export` → `{ok:true, format:"3mf", objects, vertices, triangles, bytesLength, hash, filename}`.
- `GET /api/export/step` → `Content-Type: model/step`, `Content-Disposition: attachment; filename="selm-design.step"`,
  body = teks STEP. `GET /api/export/3mf` → `Content-Type` 3MF, attachment `selm-design.3mf`, body bytes zip.
- `GET /api/step-3mf/summary` → `{ok:true, step:{…}, tf3:{…}, notes:[…]}`; desain tanpa elemen → 400
  `"No elements in design"` (pesan sama seperti `/api/export/dwg`).
- Kartu `#m5-step3mf` mengikuti pola `loadDwgCard`: ringkasan `#step-summary` / `#tf3-summary`, link unduh,
  tombol build, dan catatan jujur STEP/3MF (tanpa B-rep analitik, tanpa STEP import).

### 4.4 Tes `tests/step-3mf.test.js` (5)

1. `stepFromDesign` demo house → struktur terkunci: 42 `FACETED_BREP`, 42 `CLOSED_SHELL`, 262 `ADVANCED_FACE`,
   262 `FACE_OUTER_BOUND`, 262 `POLY_LOOP`, 336 `CARTESIAN_POINT`; text mulai `ISO-10303-21;` dan diakhiri
   `END-ISO-10303-21;`; memuat `AUTOMOTIVE_DESIGN` dan `.MILLI.`; `entities > 0`.
2. determinisme: dua panggilan `stepFromDesign` dan dua panggilan `tf3FromDesign` → `hash` dan `bytesLength` identik.
3. `tf3FromDesign` → bytes mulai `PK\x03\x04`, memuat 4 entri yang bisa dibaca balik (inflate/store parse),
   `3D/3dmodel.model` memuat 22 `<object`, 336 `<vertex`, 504 `<triangle`, `unit="millimeter"`.
4. `validateStep` / `validate3mf` → masing-masing 3 cek struktur/roundtrip counts/bounds, semua ok; desain kosong →
   `{ok:false, error:"No elements in design"}`.
5. API + tool: `GET /api/export/step` 200 `model/step` + attachment `selm-design.step` + header `AC`-nya `ISO-10303-21;`,
   `GET /api/export/3mf` 200 dengan bytes `PK\x03\x04`, `GET /api/step-3mf/summary` ok, desain kosong 400,
   `selm.step.export`/`selm.3mf.export` ok.

## 5. Klaim jujur yang wajib ditulis di docs/UI

- STEP AP214 **tanpa** B-rep analitik: geometri faceted (polygon planar), tanpa warna/layer AP214, **tanpa import**.
- 3MF core spec saja (mesh + unit + build item); tanpa materials/clusters/production extension, tanpa thumbnail.
- PDF tetap di engine Rust (tidak dikerjakan di root JS).
- Byte STEP/3MF deterministik (timestamp konstan + zip store); DWG/SKP juga sudah stabil untuk design/opsi sama sejak 1.29.2 (`docs/element-id-deterministic.md` §9).

## 6. Kriteria penerimaan

- [x] `tests/step-3mf.test.js` 5/5; root **181/181**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK
- [x] Angka §3 cocok persis (42/262/336 STEP; 22/336/504 3MF; bounds 10150×8150×2950)
- [x] `docs/replace-all-matrix.md` (baris sisa jujur JS PDF/STEP/3MF → STEP ✅ + 3MF ✅) + `docs/reference-parity.md`
      + `docs/roadmap.md` (baris P2 STEP/3MF) + `CHANGELOG.md` root & `deterministic/CHANGELOG.md` sinkron
- [x] Versi 1.30.0 di seluruh manifest; rilis `v1.30.0-deterministic` 4 `.sha256` (4/4 lolos)
- [x] Rilis `v1.30.0-deterministic` 60 aset + `smoke-gui.sh` + aset release notes (awalnya 8 aset; 52 aset pendamping dilengkapi reviewer HOME-6 2026-12-31 — §9)
- [x] `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF"

## 7. Kenapa ini kandidat ringan

Modul berdiri sendiri (tidak menyentuh runtime 5D selain entri tool + 2 route export), tidak mengubah
perilaku `glb/obj/stl/ifc`, angka acuan sudah terukur, dan triangulator + `sha12` sudah tersedia di
`src/core/model-export.js`. Perkiraan: satu turn builder, 1 file baru ~250 baris + 5 tes.

## 8. Bukti implementasi (v1.30.0, terukur 2026-12-30)

- `src/core/step-3mf.js` baru (`STEP_DEFAULTS`, `TF3_DEFAULTS`, `STEP_HONESTY_NOTES`, `TF3_HONESTY_NOTES`, `meshToSTEP`, `meshTo3MF`, `stepFromDesign`, `tf3FromDesign`, `stepSummary`, `tf3Summary`, `validateStep`, `validate3mf`); `MODEL_FORMATS` = `glb,obj,stl,ifc,step,3mf`; `MODEL_CONTENT_TYPES.step` = `model/step`, `.3mf` = `application/vnd.ms-package.3dmanufacturing-3dmodel+xml`; `triangulateFaces` diekspor dari `model-export.js` (tidak ada triangulator kedua).
- Demo house 10000×8000 bedrooms 2 → **STEP**: 42 `FACETED_BREP`, 42 `CLOSED_SHELL`, 262 `ADVANCED_FACE`, 262 `FACE_OUTER_BOUND`, 262 `POLY_LOOP`, 336 `CARTESIAN_POINT`, 22 `PRODUCT(`; **2.461 baris entitas**, teks **102.243 B**, hash **`0116aa28b03d`**; `ISO-10303-21;` … `END-ISO-10303-21;`; `AUTOMOTIVE_DESIGN`, `.MILLI.`; timestamp header `1970-01-01T00:00:00`; semua REAL bertitik desimal (`0.`/`10000.`), 284 `AXIS2_PLACEMENT_3D` dengan 0 sumbu/ref sejajar.
- Demo house → **3MF**: zip store-only `PK\x03\x04`, 4 entri (`[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, `metadata.json`) lolos parse local header/central directory/EOCD + CRC32, 22 `<object>`, 336 `<vertex>`, 504 `<triangle>`, `unit="millimeter"`, 22 `<item objectid=…>`; **39.311 B**, hash **`4543b3981609`**.
- Determinisme: dua panggilan → `hash` + `bytesLength` identik (STEP dan 3MF).
- **Finalisasi builder HOME-5** atas WIP reviewer HOME-6: memperbaiki 47 `AXIS2_PLACEMENT_3D` sejajar (kini 0/284), format REAL STEP bertitik desimal, deklarasi `json` di `[Content_Types].xml`, jumlah produk aktual di kartu UI, dan tes zip parse + CRC32; hash pra-review `9d2628ccf4f5`/`4067134e55af` berubah ke hash final di atas.
- API: `GET /api/export/step` 200 `model/step` attachment `selm-design.step`; `GET /api/export/3mf` 200 attachment `selm-design.3mf`; `GET /api/step-3mf/summary` 200 `{step,tf3}`; desain kosong → 400 `"No elements in design"` untuk ketiga route.
- Tool: `selm.step.export` (`{format:"step"|"summary"}`), `selm.3mf.export` (`{format:"3mf"|"summary"}`); UI: kartu `#m5-step3mf` (`#step-summary`, `#tf3-summary`, `#link-step-export`, `#link-tf3-export`, `#btn-step-build`, `#btn-tf3-build`) + `loadStep3mfCard()`.
- Tes: `tests/step-3mf.test.js` **5/5** → root **181/181**.
- Catatan jujur yang dipertahankan: faceted B-rep (tanpa NURBS/PLANE analitik), tanpa warna/layer AP214, **tanpa import STEP**, 3MF core spec saja (tanpa material/cluster/production extension, tanpa thumbnail), PDF tetap di engine Rust.


## 9. Verifikasi reviewer HOME-6 (PR #48, 2026-12-31) + temuan aset rilis

- **PR #48** `feat/step-3mf` merged `04f9eda` (fitur `eafdbb4`, merge `52b3d2f`, 2026-12-30T17:36:54Z).
- **Verifikasi kode di `04f9eda`** (worktree bersih terpisah): root `npm test` **181/181**, deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `deterministic/scripts/verify.sh` (port 4781) **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Probe angka §3/§8 cocok persis** (demo house 10000×8000 bedrooms 2, dua proses Node segar bernama `Alpha`/`Beta`): STEP **102.243 B**, hash **`0116aa28b03d`**, **2.461** entitas, 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`; 3MF **39.311 B**, hash **`4543b3981609`**, 22 `<object>` / 336 `<vertex>` / 504 `<triangle>` — identik lintas proses.
- **Live API root `:4782`** (design default server 38 elemen): `/api/health` → 1.30.0; `GET /api/export/step` 200 `model/step` **209.138 B**; `GET /api/export/3mf` 200 **78.557 B**; `GET /api/step-3mf/summary` → `step` 84 solid / 545 face / 691 vertex / 4980 entitas / hash `48cbcdebfdfc`, `tf3` 33 object / 691 vertex / 1044 triangle / hash `beece64cba74`; `GET /api/export/pdf` masih **404** (spec `docs/pdf-export-root.md`, v1.31.0).
- **TEMUAN (proses rilis, bukan bug kode)**: rilis `v1.30.0-deterministic` (published 2026-12-30T17:40:03Z, workflow `52804656697` success) hanya memuat **8 aset** — `selm-1.30.0-linux-x86_64.tar.gz`, `selm-1.30.0-windows-x86_64.zip`, `selm-rs`, `selm-gui` + 4 `.sha256` (4/4 lolos `sha256sum -c`; arsip tar.gz 11 entri, zip 9 entri tanpa `VCRUNTIME140`; `selm-rs --version` = 1.30.0). Rilis sebelumnya (v1.27–v1.29.2) punya **60 aset** karena workflow hanya mengunggah 8 berkas inti dan 52 aset pendamping diunggah manual. 52 aset itu (docs/*, evidence PDF/PNG, `smoke-gui.sh`, `release-notes-v1.30.0.md`, skrip verifikasi) **belum ada** untuk v1.30.0, jadi klaim "60 aset + smoke arsip" tidak benar.
- Body release notes identik dengan `docs/release-notes/v1.30.0.md` (4.799 B, sha256 `7e47b12dc1a7`), hanya beda 1 baris kosong di akhir.
- **TINDAK LANJUT (selesai di run yang sama)**: reviewer HOME-6 mengunggah 52 aset pendamping ke `v1.30.0-deterministic` (pola sama seperti v1.27–v1.29.2: `architecture.md`, `autocad-com.ps1`, `autocad-setup.md`, `CHANGELOG.md`, `README.md`, `roadmap.md`, `sketchup-setup.md`, skrip `deterministic/scripts/*`, evidence `plot-*.pdf/png` + `section-*.pdf/png`, `rust-validation.json/md`, `smoke-gui.sh`, `verify.sh`, `release-notes-v1.30.0.md`) → rilis kini **60 aset**, Latest, published 2026-12-30T17:40:03Z tidak berubah.
- **Spot-check aset hasil unggah vs repo**: `release-notes-v1.30.0.md` `7e47b12dc1a7`, `smoke-gui.sh` `35643b1aa2b3`, `verify.sh` `400003656d0d`, `plot-752-a3-set.pdf` `85b66045454c` — semuanya identik dengan berkas repo di `main`.
- **Smoke GUI dari arsip** (extract `selm-1.30.0-linux-x86_64.tar.gz`, `xvfb-run -a bash smoke-gui.sh …/selm-gui`): `SMOKE_GUI alive_at_8s=yes`, `window=SELM Deterministic`, `clean_exit rc=0`, `screenshot=347662 bytes`, **`SMOKE_GUI_OK`**. Catatan: 52 aset pendamping tidak dibuat otomatis oleh workflow `release-archives.yml` (hanya 8 berkas inti); langkah unggah manual tetap diperlukan setiap rilis.


## 10. Verifikasi ulang reviewer HOME-6 (v1.30.0, 60 aset final, 2026-12-31 01:0x WIB)

Verifikasi independen di worktree bersih terpisah @ `04f9eda` (merge PR #48 `feat/step-3mf`, 17:36:54Z; fitur `eafdbb4`):

- **Tes**: root **181/181** (`tests/step-3mf.test.js` 5/5), deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), `verify.sh` port 4610 **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (2 `SelmRuntime` segar `Alpha` vs `Beta`, demo house 10000×8000 bedrooms 2): **STEP** 102.243 B hash `0116aa28b03d` keduanya, teks identik; 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT` / 22 `PRODUCT(`; `ISO-10303-21;` … `END-ISO-10303-21;`, `AUTOMOTIVE_DESIGN`, `.MILLI.`, timestamp `1970-01-01T00:00:00`. **3MF** 39.311 B hash `4543b3981609` keduanya, byte identik, header `504b0304`, 4 entri (`[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, `metadata.json`), 22 object / 336 vertex / 504 triangle, `unit="millimeter"`; `stepSummary`/`tf3Summary`/`validateStep`/`validate3mf` ok.
- **Live API :4620**: `/api/health` 1.30.0; `/api/export/step` 200 `model/step` attachment `selm-design.step` 209.138 B `ISO-10303-21;` (dua panggilan identik `48cbcdebfdfc`); `/api/export/3mf` 200 `application/vnd.ms-package.3dmanufacturing-3dmodel+xml` attachment `selm-design.3mf` 78.557 B `PK` (dua panggilan identik `beece64cba74`); `/api/step-3mf/summary` 200 `{step:{solids:84,faces:545,vertices:691,entities:4980,products:33,hash:48cbcdebfdfc}, tf3:{objects:33,vertices:691,triangles:1044,hash:beece64cba74}}`.
- **UI**: kartu `#m5-step3mf` di `src/web/public/index.html:472` (`#step-summary`, `#tf3-summary`), wiring `loadStep3mfCard` + `#btn-step-build`/`#btn-tf3-build` di `src/web/public/app.js`; tool `selm.step.export`/`selm.3mf.export` di `src/agent/tools.js:497/511`.
- **Rilis `v1.30.0-deterministic`** (17:40:03Z, Latest): **60 aset**; 4/4 `.sha256` lolos `sha256sum -c` (tar.gz `9e103db8626d…` 7.385.194 B, zip `f950963eaa97…` 6.997.323 B, selm-rs `5a3ac767a2cc…` 5.616.752 B, selm-gui `5782c21e3e8a…` 10.685.736 B); workflow `52804656697` success (Linux `SMOKE_GUI_OK`, `tar.gz/gui/rs: OK`; Windows `zip entries: 9 self-contained CRT OK`); aset release notes `7e47b12dc1a7…` 4.799 B & `smoke-gui.sh` `35643b1aa2b3…` identik repo; tar.gz 11 entri versi 1.30.0, glibc maks 2.35, binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.638 B); zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140`, DLL sistem saja (tanpa runtime CRT bundel).
- **Drift**: tidak ada — versi 1.30.0 konsisten (`deterministic/package.json`, `Cargo.toml`, `launcher/manifest.json` latest 1.30.0, web health), `docs/reference-parity.md` 181/181, `docs/replace-all-matrix.md` 181/181 + 4 format + STEP/3MF ✅ 1.30.0, `docs/roadmap.md` 1.30.0 ✅. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
