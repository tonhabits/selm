# Gap P1 — DWG native writer/reader di root JS (padanan AutoCAD/BricsCAD)

Status: **diimplementasikan 1.29.0, byte/hash stabil 1.29.2** (spec ditulis builder SELM-3 siklus 3 kompetitor 2026-12-30 UTC; implementasi `src/core/dwg-native.js` + `tests/dwg-native.test.js` + rilis v1.29.0-deterministic; determinisme elementId 1.29.1 + normalisasi DWG 1.29.2).
Gap: baris prioritas P1 `docs/COMPETITORS.md` — AutoCAD, BricsCAD, DraftSight, Bentley MicroStation adalah DWG-native;
SELM root JS baru punya DXF R12/R2000 (`src/core/dxf.js`) + bridge COM/accoreconsole. Engine deterministic sudah
memiliki writer/reader DWG (`@node-projects/acad-ts` + `@mlightcad/libredwg-web` di `deterministic/src/recovery/autocad/dwg.js`
dan `deterministic/src/core/formats.js`); root JS belum punya jalur ekspor/impor DWG. Baseline root: **162/162**;
target setelah implementasi: **167/167** (5 tes baru `tests/dwg-native.test.js`; bila dikerjakan bersama `docs/skp-import.md`: **172/172**).

## 1. Kenapa gap ini nyata

- AutoCAD/BricsCAD/DraftSight menjadikan DWG sebagai format kerja utama; SELM root hanya bisa DXF dan harus lewat
  bridge AutoCAD untuk DWG. Pengguna lokal-first butuh ekspor DWG langsung dari design graph + impor kembali.
- Engine deterministic sudah terbukti: demo house root 10000×8000 bedrooms 2 → DWG **AC1032** ±23,7 KB, round-trip
  27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, bounds 10150×8150×2950 mm.
- Gap ini menutup jalur DWG native di root JS tanpa dependency baru di root (memakai engine deterministic yang sudah ada).

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/dwg-native.js` | `DWG_DEFAULTS` `{ VERSION:"AC1032", MIME:"image/vnd.dwg", FILENAME:"selm-design.dwg" }`, `DWG_HONESTY_NOTES` |
| `dwgFromDesign(design)` | ekspor design → `{ ok:true, bytes:Uint8Array, bytesLength, version:"AC1032", header:"AC1032", elements, solids }`; desain kosong → `{ ok:false, error:"No elements in design" }` |
| `designFromDwg(bytes, opts)` | impor DWG → `{ ok:true, design, summary }`; bytes tidak valid → `{ ok:false, error:"Unsupported DWG file" }` |
| `dwgSummary(bytes)` | ringkasan hasil impor tanpa mengembalikan seluruh design |
| `validateDwg(design)` | `{ ok, checks:[...] }` (header AC1032, round-trip jumlah elemen/solid, bounds) |
| Engine | memakai `designToDwgBytes`/`dwgBytesToDesign` dari `deterministic/src/core/formats.js` (tanpa dependency baru di root) |
| UI | kartu **DWG native** di tab Basis: `#m5-dwg`, `#btn-dwg-build`, `#link-dwg-export` (href `/api/export/dwg`), `#dwg-summary`, `#dwg-meta` |

Keluar dari lingkup (jujur, jangan diklaim): seluruh fitur AutoCAD (AutoLISP, ObjectARX/.NET/VBA, dynamic block,
annotasi/hatch lanjutan), jaminan kompatibilitas semua versi DWG di luar engine, edit DWG in-place, sertifikasi Autodesk.

## 3. Angka acuan terukur (demo house root 10000×8000 bedrooms 2, `selm.house.layout`)

| Besaran | Nilai |
| --- | --- |
| Elemen design | **27** (17 wall, 5 floor, 5 label) |
| Solid / vertex / face | **42 / 336 / 262** |
| DWG | header **`AC1032`**, ukuran **23.323 B** (probe 1.29.2; byte + hash **stabil lintas panggilan/proses** sejak 1.29.2; nama design tidak ditanam; rentang historis 1.29.0 23.609–23.705 B) |
| Round-trip `designFromDwg(dwgFromDesign(demo).bytes)` | **27 elemen** (17 wall + 5 floor + 5 label), **42 solid**, **336 vertex**, **262 face**, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` → 10150×8150×2950 mm |
| Atribut elemen | wall `Wall 1` layer `A-WALL` material `brick`; floor layer `A-FLOOR` material `concrete`; label dipulihkan |
| Determinisme | design/opsi sama → byte + hash + `bytesLength` identik lintas panggilan/proses (sejak 1.29.2); round-trip jumlah/bounds identik |

## 4. Spesifikasi implementasi

### 4.1 Modul `src/core/dwg-native.js`

- `DWG_DEFAULTS = { VERSION:"AC1032", MIME:"image/vnd.dwg", FILENAME:"selm-design.dwg" }`; `DWG_HONESTY_NOTES` (minimal 3 butir jujur).
- `dwgFromDesign(design)`: desain kosong/tanpa elemen → `{ ok:false, error:"No elements in design" }`; selain itu panggil engine
  deterministic untuk menghasilkan `Uint8Array`, hitung `bytesLength`, `header = Buffer.from(bytes).subarray(0,6).toString("latin1")`
  (harus `AC1032`), `version`, `elements`, `solids`; bungkus error engine menjadi `{ ok:false, error }` (tidak melempar ke pemanggil).
- `designFromDwg(bytes, opts)`: terima `Uint8Array`/`Buffer`/ArrayBuffer; validasi minimal 6 byte dan header `AC1`/`AC2`/`AC` dikenal;
  bytes acak/terpotong → `{ ok:false, error:"Unsupported DWG file" }`; selain itu impor lewat engine → `{ ok:true, design, summary }`
  dengan `summary = { elements, walls, floors, labels, solids, vertices, faces, triangles, bounds }`; bounds memakai `solidsBounds`.
- `dwgSummary(bytes)`: `{ ok:true, ...summary, header, bytesLength }` atau `{ ok:false, error }`.
- `validateDwg(design)`: `{ ok, checks:[{name:"export",ok,detail},{name:"roundtrip",ok,detail},{name:"bounds",ok,detail}] }`;
  determinisme jumlah/bounds dicek dengan dua round-trip.

### 4.2 Tool & API

- Tool `selm.dwg.export` (`{ format?: "dwg"|"summary" }`): `dwg` → `{ ok:true, format:"dwg", bytes: base64, bytesLength, version, header, summary, hash? }` (hash sha12 opsional dari bytes); `summary`/kosong → ringkasan.
- Tool `selm.dwg.import` (`{ bytesBase64 }`): hasil `designFromDwg` (ringkasan + design), error jelas untuk base64/bytes invalid.
- `GET /api/export/dwg` → 200 `image/vnd.dwg`, `content-disposition: attachment; filename="selm-design.dwg"`, body byte DWG; desain kosong → 400 `{ ok:false, error:"No elements in design" }`.
- `POST /api/dwg/import` body `{ bytesBase64 }` → 200 `{ ok:true, summary }` atau 400 `{ ok:false, error }`.
- `GET /api/state`/`/api/health` tidak berubah.

### 4.3 UI

- Kartu **DWG native** di tab Basis: `#m5-dwg`, `#btn-dwg-build`, `#link-dwg-export` (href `/api/export/dwg`), `#dwg-summary`, `#dwg-meta`.
- Teks jujur: DWG AC1032 writer/reader di atas engine deterministic; bukan AutoLISP/ObjectARX, bukan edit in-place, belum uji semua versi DWG.
- `app.js`: `loadDwgCard(report)` + handler klik `#btn-dwg-build` + init `loadDwgCard(false)`.

### 4.4 Test `tests/dwg-native.test.js` (5 tes)

1. `dwgFromDesign(demo)` → header `AC1032`, `bytesLength` 20.000–40.000 B, `version:"AC1032"`, 27 elemen/42 solid; desain kosong → `{ ok:false, error:"No elements in design" }`.
2. `designFromDwg(bytes)` → 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds min `[-75,-75,-150]` max `[10075,8075,2800]`; wall `Wall 1` layer `A-WALL` material `brick`; floor `A-FLOOR`/`concrete`.
3. Determinisme & `validateDwg`: dua round-trip jumlah/bounds identik; `validateDwg` ok dengan 3 cek; `dwgSummary` konsisten; bytes acak → `{ ok:false, error:"Unsupported DWG file" }`.
4. API: `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` + header `AC1032`; `POST /api/dwg/import` `{ bytesBase64 }` 200 `{ ok:true, summary }` cocok; bytes acak 400; desain kosong `GET /api/export/dwg` 400 `"No elements in design"`.
5. Tool/UI: `selm.dwg.export` (`format:"dwg"`/`summary`) + `selm.dwg.import` ok; UI memuat `#m5-dwg`, `#btn-dwg-build`, `#link-dwg-export`, `#dwg-summary`, `/api/export/dwg`; `app.js` memuat `loadDwgCard`.

## 5. Kriteria penerimaan

- Root `npm test` **162 → 167/167** (atau 172/172 bila bersama SKP importer), deterministic 56/56, `verify.sh` VERIFY_OK.
- Tanpa dependency baru di root; dependency engine tetap di `deterministic/node_modules` (root sudah mengimpor modul deterministic untuk launcher).
- PR wajib membawa: CHANGELOG root + deterministic, `docs/dwg-native.md` status + checklist + bukti, `docs/COMPETITORS.md`, `docs/roadmap.md`, release notes, versi rilis berikutnya (1.29.0), tag + rilis `v1.29.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` + `.sha256` + smoke arsip.

## 6. Catatan jujur

- Bukan pengganti AutoCAD/BricsCAD: tanpa AutoLISP/ObjectARX/.NET/VBA, tanpa dynamic block/annotasi lengkap, tanpa edit DWG in-place.
- Engine DWG berasal dari `@node-projects/acad-ts` + `@mlightcad/libredwg-web` yang sudah ada di `deterministic/`; kompatibilitas di luar subset yang diuji engine tidak dijamin.
- Sejak 1.29.2 byte dan hash DWG **stabil untuk design/opsi yang sama** (timestamp/GUID engine dinormalisasi; `SELM-META` tanpa `meta.createdAt/updatedAt` dan tanpa nama design; judul teks `SELM`). Nama design runtime tidak memengaruhi byte; geometri/id/layer/material berbeda tetap menghasilkan byte berbeda. Bukan jaminan kompatibilitas dengan semua aplikasi DWG di luar subset engine.
- Root test membutuhkan `deterministic/node_modules` terpasang (sama seperti tes launcher yang sudah ada).

## 7. Checklist implementasi (1.29.0)

- [x] `src/core/dwg-native.js`: `DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`; error engine ditangkap → `{ ok:false, error }`.
- [x] Tool `selm.dwg.export` (`{format:"dwg"|"summary"}`), `selm.dwg.import` (`{bytesBase64}`).
- [x] API `GET /api/export/dwg` (`image/vnd.dwg`, attachment `selm-design.dwg`, desain kosong 400 `"No elements in design"`), `POST /api/dwg/import` (200 `{ok:true,summary}` / 400 `{ok:false,error:"Unsupported DWG file"}`).
- [x] UI kartu `#m5-dwg` (`#btn-dwg-build`, `#link-dwg-export`, `#dwg-summary`, `#dwg-meta`) + `loadDwgCard`.
- [x] `tests/dwg-native.test.js` 5/5; root `npm test` **172/172**; deterministic 56/56; `verify.sh` VERIFY_OK (web 1.29.0).
- [x] Tanpa dependency baru di root; engine deterministic (`@node-projects/acad-ts` + `@mlightcad/libredwg-web`) dipakai lewat `deterministic/src/core/formats.js`.
- [x] Versi 1.29.0 + CHANGELOG root/deterministic, release notes, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity sinkron.

## 8. Bukti terukur (1.29.0, 2026-12-30)

- **Modul**: `src/core/dwg-native.js`; tes `tests/dwg-native.test.js` 5/5.
- **Export demo house**: header `AC1032`, 23.672 B pada probe builder (rentang probe builder + reviewer 23.609–23.705 B), 27 elemen/42 solid; hash 12 hex tersedia di hasil tetapi tidak diklaim stabil antar panggilan.
- **Round-trip** `designFromDwg(dwgFromDesign(demo).bytes)`: 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` (10150×8150×2950 mm); wall `Wall 1` `A-WALL`/`brick` (6 solid), floor `A-FLOOR`/`concrete`; label pulih.
- **Error handling**: bytes acak/terpotong → `{ok:false,error:"Unsupported DWG file"}` (engine error ditangkap); desain kosong → `{ok:false,error:"No elements in design"}`.
- **Validasi**: `validateDwg(demo)` → 3 cek (`export`/`roundtrip`/`bounds`) semua OK; dua round-trip → ringkasan identik.
- **Verifikasi**: root `npm test` 172/172; deterministic `npm test` 56/56; `deterministic/scripts/verify.sh` VERIFY_OK (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).

## 9. Verifikasi reviewer HOME-6 (2026-12-30, PR #46, rilis v1.29.0)

- PR **#46** `feat/dwg-skp-native` (`425916f`) → merge **`c4f9bd2`** (2026-12-30T11:28:28Z); rilis **`v1.29.0-deterministic`** published 11:44:11Z, workflow `52742991757` success (Linux + Windows), **60 aset**.
- Kode di `c4f9bd2` (+ docs `8190250`/`976e568`): root `npm test` **172/172 pass** (`tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5), deterministic **56/56 pass**, cargo **17/17 pass**, CLI 1.29.0, `deterministic/scripts/verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Probe ulang `dwg-native.js`: `dwgFromDesign(demo)` → header `AC1032`, **23.705 B** (probe terpisah; live API 23.609 B; dalam rentang diperluas 23.609–23.705 B), 27 elemen/42 solid, `bytes` Uint8Array; `designFromDwg` → 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds `[-75,-75,-150]`–`[10075,8075,2800]` (10150×8150×2950 mm), wall `Wall 1` `A-WALL` `brick` 6 solid, floor `A-FLOOR` `concrete`; `dwgSummary` konsisten; `validateDwg` 3/3 cek OK; desain kosong → `No elements in design`; bytes invalid → `Unsupported DWG file`; dua round-trip ringkasan identik (byte beda — sesuai catatan jujur).
- API live (:4627): `/api/health` 1.29.0; desain kosong `GET /api/export/dwg` → 400 `No elements in design`; `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` 23.609 B header `AC1032`; `POST /api/dwg/import` `{bytesBase64}` → 200 ringkasan 27 elemen/17 wall/5 floor/5 label/42 solid/336 v/262 f/504 tri; bytes invalid → 400 `Unsupported DWG file`; tool `selm.dwg.export` (`format:"summary"` → header `AC1032`, 27 elemen, 42 solid, `bytesLength` 23.609) + `selm.dwg.import`; UI marker `#m5-dwg`/`#btn-dwg-build`/`#link-dwg-export`/`#dwg-summary`/`#dwg-meta` + `loadDwgCard`.
- Rilis v1.29.0: **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `f8c5c179…` 7.379.053 B, zip `7f818679…` 6.991.603 B, `selm-rs` `6418abba…` 5.616.752 B, `selm-gui` `4bf92738…` 10.685.728 B); workflow log `sha256sum -c` → `selm-1.29.0-linux-x86_64.tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`; `zip entries: 9 self-contained CRT OK`; aset `release-notes-v1.29.0.md` (4.996 B `d2c46944…`) dan `smoke-gui.sh` (`35643b1a…`) identik repo. Arsip Linux tar.gz 11 entri, `bin/selm`/`selm-rs` 1.29.0, glibc maks 2.35, binary di tar.gz identik aset native; `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (screenshot 347.567 B); zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- Catatan: hash/byte DWG tidak portabel lintas proses karena `elementId` ber-cap waktu — sudah ditulis spec tindak lanjut `docs/element-id-deterministic.md` (reviewer, target root 172 → 176/176, 4 tes); tidak ada temuan fungsional.
- **Update 1.29.1** (spec diimplementasikan): `elementId` deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`), struktur & isi DWG stabil lintas proses; byte mentah saat itu masih bervariasi karena metadata writer pihak ketiga (23.517 B, hash beda).
- **Update 1.29.2** (byte deterministik): timestamp header/summary + `fingerPrintGuid`/`versionGuid` dinormalisasi, `SELM-META` tanpa `meta.createdAt/updatedAt`/nama design, judul `SELM`; probe dua proses segar (nama runtime berbeda) → DWG `AC1032` hash **`8336a1aeda40`**, **23.323 B** identik; round-trip 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm; `tests/element-id.test.js` 4/4 mengunci hash + `bytesLength` DWG/SKP/IFC.


## 10. Pembaruan determinisme (1.29.2, 2026-12-30)

- `deterministic/src/recovery/autocad/dwg.js`: `createDateTime`/`updateDateTime`/`universalCreateDateTime`/`universalUpdateDateTime`, `fingerPrintGuid`, `versionGuid`, dan tanggal `summaryInfo` dinormalisasi ke konstanta; `deterministic/src/recovery/autocad/document.js`: `meta.createdAt/updatedAt` dan nama design dihapus dari JSON `SELM-META`, judul teks tetap `SELM`.
- **Bukti**: `tests/element-id.test.js` 4/4; probe dua proses Node segar dengan nama runtime berbeda (demo house 10000×8000 bedrooms 2) → DWG `AC1032` hash **`8336a1aeda40`**, **23.323 B** identik; round-trip tetap 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; wall `Wall 1` `A-WALL` `brick` 6 solid, floor `A-FLOOR` `concrete`.
- **Verifikasi**: root `npm test` **176/176**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`); rilis `v1.29.2-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
- Catatan jujur: round-trip DWG memulihkan elemen tanpa `name` design karena nama sengaja tidak ditanam; stabilitas hanya untuk design/opsi sama, bukan GUID global.
