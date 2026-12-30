# Gap P1 — SKP importer/exporter di root JS (padanan SketchUp)

Status: **diimplementasikan 1.29.0, byte/hash stabil 1.29.2** (spec ditulis builder SELM-3 siklus 3 kompetitor 2026-12-30 UTC; implementasi `src/core/skp-import.js` + `tests/skp-import.test.js` + rilis v1.29.0-deterministic; determinisme elementId 1.29.1 + normalisasi SKP 1.29.2).
Gap: baris prioritas P1 `docs/COMPETITORS.md` — SketchUp adalah `.skp` native; SELM root JS belum punya jalur SKP
(engine deterministic sudah punya `openskp`: `designToSkpBytes`/`skpBytesToDesign` di `deterministic/src/core/formats.js`
dan `deterministic/src/recovery/sketchup/`). Baseline root: **162/162**; target setelah implementasi: **167/167**
(5 tes baru `tests/skp-import.test.js`; bila dikerjakan bersama `docs/dwg-native.md`: **172/172**).

## 1. Kenapa gap ini nyata

- SketchUp pengguna menyimpan model di `.skp`; SELM sudah punya Ruby extension + sync 84 groups + SKP recovery di
  deterministic, tetapi root JS (5D Model/CLI/MCP) belum bisa ekspor/impor `.skp` langsung.
- Engine deterministic sudah terbukti: demo house root 10000×8000 bedrooms 2 → SKP VFF ±38,6 KB, round-trip 27 elemen
  (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, bounds 10150×8150×2950 mm, atribut layer/material/type pulih.
- Gap ini menutup jalur SKP importer/exporter root JS tanpa dependency baru di root (memakai `openskp` yang sudah ada di deterministic).

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/skp-import.js` | `SKP_DEFAULTS` `{ FORMAT:"vff", MIME:"application/vnd.sketchup.skp", FILENAME:"selm-design.skp" }`, `SKP_HONESTY_NOTES` |
| `skpFromDesign(design)` | ekspor design → `{ ok:true, bytes:Uint8Array, bytesLength, format:"vff", headerHex, elements, solids }`; desain kosong → `{ ok:false, error:"No elements in design" }` |
| `designFromSkp(bytes, opts)` | impor SKP → `{ ok:true, design, summary }`; bytes tidak valid → `{ ok:false, error:"Unsupported SKP file" }` |
| `skpSummary(bytes)` | ringkasan hasil impor tanpa mengembalikan seluruh design |
| `validateSkp(design)` | `{ ok, checks:[...] }` (header/format, round-trip jumlah elemen/solid, bounds) |
| Engine | memakai `designToSkpBytes`/`skpBytesToDesign` dari `deterministic/src/core/formats.js` (tanpa dependency baru di root) |
| UI | kartu **SKP importer** di tab Basis: `#m5-skp`, `#btn-skp-build`, `#link-skp-export` (href `/api/export/skp`), `#skp-summary`, `#skp-meta` |

Keluar dari lingkup (jujur, jangan diklaim): seluruh fitur SketchUp native (tekstur/gambar, dynamic components, scenes/styles,
LayOut, Ruby API penuh), edit `.skp` in-place, jaminan kompatibilitas semua versi `.skp` di luar engine openskp.

## 3. Angka acuan terukur (demo house root 10000×8000 bedrooms 2, `selm.house.layout`)

| Besaran | Nilai |
| --- | --- |
| Elemen design | **27** (17 wall, 5 floor, 5 label) |
| Solid / vertex / face | **42 / 336 / 262** |
| SKP | format VFF openskp, ukuran **38.609 B** (probe 1.29.2; byte + hash **stabil lintas panggilan/proses** sejak 1.29.2; rentang historis 1.29.0 38.621–38.637 B), header 8 byte `ff fe ff 0e 53 00 6b 00` |
| Round-trip `designFromSkp(skpFromDesign(demo).bytes)` | **27 elemen** (17 wall + 5 floor + 5 label), **42 solid**, **336 vertex**, **262 face**, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` → 10150×8150×2950 mm |
| Atribut elemen | wall `Wall 1` layer `A-WALL` material `brick` (6 solid); floor layer `A-FLOOR` material `concrete`; label dipulihkan |
| Determinisme | design/opsi sama → byte + hash + `bytesLength` identik lintas panggilan/proses (sejak 1.29.2); round-trip jumlah/bounds identik |

## 4. Spesifikasi implementasi

### 4.1 Modul `src/core/skp-import.js`

- `SKP_DEFAULTS = { FORMAT:"vff", MIME:"application/vnd.sketchup.skp", FILENAME:"selm-design.skp" }`; `SKP_HONESTY_NOTES` (minimal 3 butir jujur).
- `skpFromDesign(design)`: desain kosong/tanpa elemen → `{ ok:false, error:"No elements in design" }`; panggil engine deterministic
  untuk menghasilkan `Uint8Array`; hitung `bytesLength`, `headerHex = Buffer.from(bytes).subarray(0,8).toString("hex")`, `elements`, `solids`;
  bungkus error engine menjadi `{ ok:false, error }`.
- `designFromSkp(bytes, opts)`: terima `Uint8Array`/`Buffer`/ArrayBuffer; validasi minimal 8 byte dan header `fffeff0e` (VFF SELM);
  bytes acak/terpotong → `{ ok:false, error:"Unsupported SKP file" }`; impor lewat engine → `{ ok:true, design, summary }` dengan
  `summary = { elements, walls, floors, labels, solids, vertices, faces, triangles, bounds }`; bounds memakai `solidsBounds`.
- `skpSummary(bytes)`: `{ ok:true, ...summary, format:"vff", headerHex, bytesLength }` atau `{ ok:false, error }`.
- `validateSkp(design)`: `{ ok, checks:[{name:"export",ok,detail},{name:"roundtrip",ok,detail},{name:"bounds",ok,detail}] }`.

### 4.2 Tool & API

- Tool `selm.skp.export` (`{ format?: "skp"|"summary" }`): `skp` → `{ ok:true, format:"skp", bytes: base64, bytesLength, headerHex, summary }`; `summary`/kosong → ringkasan.
- Tool `selm.skp.import` (`{ bytesBase64 }`): hasil `designFromSkp` (ringkasan + design), error jelas untuk base64/bytes invalid.
- `GET /api/export/skp` → 200 `application/vnd.sketchup.skp`, `content-disposition: attachment; filename="selm-design.skp"`, body byte SKP; desain kosong → 400 `{ ok:false, error:"No elements in design" }`.
- `POST /api/skp/import` body `{ bytesBase64 }` → 200 `{ ok:true, summary }` atau 400 `{ ok:false, error }`.
- `GET /api/state`/`/api/health` tidak berubah.

### 4.3 UI

- Kartu **SKP importer** di tab Basis: `#m5-skp`, `#btn-skp-build`, `#link-skp-export` (href `/api/export/skp`), `#skp-summary`, `#skp-meta`.
- Teks jujur: SKP VFF openskp subset SELM; bukan seluruh fitur SketchUp native (tekstur/dynamic components/LayOut/Ruby API penuh).
- `app.js`: `loadSkpCard(report)` + handler klik `#btn-skp-build` + init `loadSkpCard(false)`.

### 4.4 Test `tests/skp-import.test.js` (5 tes)

1. `skpFromDesign(demo)` → format VFF, headerHex `fffeff0e...`, `bytesLength` 30.000–50.000 B, 27 elemen/42 solid; desain kosong → `{ ok:false, error:"No elements in design" }`.
2. `designFromSkp(bytes)` → 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds min `[-75,-75,-150]` max `[10075,8075,2800]`; wall `Wall 1` layer `A-WALL` material `brick`; floor `A-FLOOR`/`concrete`.
3. Determinisme & `validateSkp`: dua round-trip jumlah/bounds identik; `validateSkp` ok dengan 3 cek; `skpSummary` konsisten; bytes acak → `{ ok:false, error:"Unsupported SKP file" }`.
4. API: `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` + header VFF; `POST /api/skp/import` `{ bytesBase64 }` 200 `{ ok:true, summary }` cocok; bytes acak 400; desain kosong `GET /api/export/skp` 400 `"No elements in design"`.
5. Tool/UI: `selm.skp.export` (`format:"skp"`/`summary`) + `selm.skp.import` ok; UI memuat `#m5-skp`, `#btn-skp-build`, `#link-skp-export`, `#skp-summary`, `/api/export/skp`; `app.js` memuat `loadSkpCard`.

## 5. Kriteria penerimaan

- Root `npm test` **162 → 167/167** (atau 172/172 bila bersama DWG native), deterministic 56/56, `verify.sh` VERIFY_OK.
- Tanpa dependency baru di root; dependency engine tetap di `deterministic/node_modules` (root sudah mengimpor modul deterministic untuk launcher).
- PR wajib membawa: CHANGELOG root + deterministic, `docs/skp-import.md` status + checklist + bukti, `docs/COMPETITORS.md`, `docs/roadmap.md`, release notes, versi rilis berikutnya (1.29.0), tag + rilis `v1.29.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` + `.sha256` + smoke arsip.

## 6. Catatan jujur

- Bukan pengganti SketchUp: tanpa tekstur/gambar, dynamic components, scenes/styles, LayOut, Ruby API penuh, atau edit `.skp` in-place.
- Engine SKP berasal dari `openskp` yang sudah ada di `deterministic/`; subset VFF/classic yang diuji SELM, bukan seluruh varian `.skp` dunia.
- Sejak 1.29.2 byte dan hash SKP **stabil untuk design/opsi yang sama** (`createVff` dengan `guidSeed:1`, `saveTime`/`definitionTime`, `modelGuid` tetap), tetapi geometri/id/layer/material berbeda tetap menghasilkan byte berbeda. Bukan jaminan kompatibilitas dengan semua varian `.skp` di luar subset engine openskp.
- Root test membutuhkan `deterministic/node_modules` terpasang (sama seperti tes launcher yang sudah ada).

## 7. Checklist implementasi (1.29.0)

- [x] `src/core/skp-import.js`: `SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`; error engine ditangkap → `{ ok:false, error }`.
- [x] Tool `selm.skp.export` (`{format:"skp"|"summary"}`), `selm.skp.import` (`{bytesBase64}`).
- [x] API `GET /api/export/skp` (`application/vnd.sketchup.skp`, attachment `selm-design.skp`, desain kosong 400 `"No elements in design"`), `POST /api/skp/import` (200 `{ok:true,summary}` / 400 `{ok:false,error:"Unsupported SKP file"}`).
- [x] UI kartu `#m5-skp` (`#btn-skp-build`, `#link-skp-export`, `#skp-summary`, `#skp-meta`) + `loadSkpCard`.
- [x] `tests/skp-import.test.js` 5/5; root `npm test` **172/172**; deterministic 56/56; `verify.sh` VERIFY_OK (web 1.29.0).
- [x] Tanpa dependency baru di root; engine deterministic (`openskp`) dipakai lewat `deterministic/src/core/formats.js`.
- [x] Versi 1.29.0 + CHANGELOG root/deterministic, release notes, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity sinkron.

## 8. Bukti terukur (1.29.0, 2026-12-30)

- **Modul**: `src/core/skp-import.js`; tes `tests/skp-import.test.js` 5/5.
- **Export demo house**: format VFF, header `fffeff0e53006b00`, 38.621 B pada probe builder (rentang probe builder + reviewer 38.621–38.637 B), 27 elemen/42 solid; hash 12 hex tersedia di hasil tetapi tidak diklaim stabil antar panggilan.
- **Round-trip** `designFromSkp(skpFromDesign(demo).bytes)`: 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` (10150×8150×2950 mm); wall `Wall 1` `A-WALL`/`brick` (6 solid), floor `A-FLOOR`/`concrete`; label pulih.
- **Error handling**: bytes acak/terpotong → `{ok:false,error:"Unsupported SKP file"}` (engine error ditangkap); desain kosong → `{ok:false,error:"No elements in design"}`.
- **Validasi**: `validateSkp(demo)` → 3 cek (`export`/`roundtrip`/`bounds`) semua OK; dua round-trip → ringkasan identik.
- **Verifikasi**: root `npm test` 172/172; deterministic `npm test` 56/56; `deterministic/scripts/verify.sh` VERIFY_OK (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).

## 9. Verifikasi reviewer HOME-6 (2026-12-30, PR #46, rilis v1.29.0)

- PR **#46** `feat/dwg-skp-native` (`425916f`) → merge **`c4f9bd2`** (2026-12-30T11:28:28Z); rilis **`v1.29.0-deterministic`** published 11:44:11Z, workflow `52742991757` success (Linux + Windows), **60 aset**.
- Kode di `c4f9bd2`: root `npm test` **172/172 pass** (`tests/skp-import.test.js` 5/5 + `tests/dwg-native.test.js` 5/5), deterministic **56/56 pass**, cargo **17/17 pass**, CLI 1.29.0, `verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Probe ulang `skp-import.js`: `skpFromDesign(demo)` → format `vff`, headerHex `fffeff0e53006b00`, **38.626 B** dan **38.636 B** pada dua panggilan (live API 38.629 B; dalam rentang 38.621–38.637 B), 27 elemen/42 solid; `designFromSkp` → 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, wall `Wall 1` `A-WALL` `brick` 6 solid, floor `A-FLOOR` `concrete`; `skpSummary` konsisten; `validateSkp` 3/3 cek OK; desain kosong → `No elements in design`; bytes invalid → `Unsupported SKP file`; dua round-trip ringkasan identik (byte/panjang dapat berbeda — sesuai catatan jujur).
- API live (:4627): `/api/health` 1.29.0; desain kosong `GET /api/export/skp` → 400 `No elements in design`; `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` 38.629 B header `fffeff0e53006b00`; `POST /api/skp/import` `{bytesBase64}` → 200 ringkasan 27 elemen/17 wall/5 floor/5 label/42 solid/336 v/262 f/504 tri; bytes invalid → 400 `Unsupported SKP file`; tool `selm.skp.export` (`format:"summary"` → formatName `vff`, headerHex `fffeff0e53006b00`, 27 elemen, 42 solid, `bytesLength` 38.624) + `selm.skp.import`; UI marker `#m5-skp`/`#btn-skp-build`/`#link-skp-export`/`#skp-summary`/`#skp-meta` + `loadSkpCard`.
- Rilis v1.29.0: **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `f8c5c179…` 7.379.053 B, zip `7f818679…` 6.991.603 B, `selm-rs` `6418abba…`, `selm-gui` `4bf92738…`); workflow log self-check `tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`; `zip entries: 9 self-contained CRT OK`; aset release notes `d2c46944…` & `smoke-gui.sh` `35643b1a…` identik repo; arsip Linux 11 entri versi 1.29.0 glibc 2.35; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.567 B); zip 9 entri `/`, tanpa `VCRUNTIME140`.
- Catatan: hash/byte SKP tidak portabel lintas proses karena `elementId` ber-cap waktu — spec tindak lanjut `docs/element-id-deterministic.md` (target root 172 → 176/176, 4 tes); tidak ada temuan fungsional.
- **Update 1.29.1** (spec diimplementasikan): `elementId` deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`), isi SKP stabil lintas proses; byte mentah saat itu masih bervariasi karena `openskp` menanam GUID acak + cap waktu (38.631 B / 38.638 B, hash beda).
- **Update 1.29.2** (byte deterministik): `createVff` dipanggil dengan `guidSeed:1`, `saveTime`/`definitionTime`, dan `modelGuid` tetap; probe dua proses segar → SKP VFF header `fffeff0e53006b00`, hash **`bec529924e28`**, **38.609 B** identik; round-trip 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm; `tests/element-id.test.js` 4/4 mengunci hash + `bytesLength` IFC/DWG/SKP.


## 10. Pembaruan determinisme (1.29.2, 2026-12-30)

- `deterministic/src/recovery/sketchup/skp.js`: `createVff({ guidSeed: 1, saveTime: 1767225600, definitionTime: 1767225600, modelGuid: "00000000-0000-4000-8000-000000000001" })` sehingga GUID/timestamp/entri ZIP/integrity word stabil.
- **Bukti**: `tests/element-id.test.js` 4/4; probe dua proses Node segar (demo house 10000×8000 bedrooms 2) → SKP VFF header `fffeff0e53006b00`, hash **`bec529924e28`**, **38.609 B** identik; round-trip tetap 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; wall `Wall 1` `A-WALL` `brick` 6 solid, floor `A-FLOOR` `concrete`.
- **Verifikasi**: root `npm test` **176/176**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`); rilis `v1.29.2-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
- Catatan jujur: angka 38.609 B berlaku untuk design/opsi yang sama; design berbeda tetap menghasilkan byte berbeda.
