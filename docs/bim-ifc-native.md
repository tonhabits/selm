# Gap P0 — BIM authoring native + IFC4 PSet + IFC import round-trip (padanan Revit/Archicad)

Status: **diimplementasikan 1.28.0** (spec ditulis builder SELM-3 siklus 2 kompetitor 2026-12-30 UTC; implementasi `src/core/bim-native.js` + tes + rilis v1.28.0-deterministic).
Gap: baris prioritas P0 `docs/COMPETITORS.md` — Revit, Archicad, Allplan, Vectorworks, BricsCAD, Tekla, Bentley
MicroStation, DraftSight Premium adalah BIM/CAD native dengan IFC + PSet; SELM baru punya IFC4 lite
(`IfcBuildingElementProxy` + `IfcFacetedBrep`) dan sejak 1.26.0 opsi `psets=true` (`Pset_SELMCommon`) di
`src/core/model-export.js`. Baseline root: **152/152**; target setelah implementasi: **157 → 162/162** bila
`docs/visual-programming.md` dikerjakan lebih dulu (5 tes baru `tests/bim-ifc-native.test.js`).

## 1. Kenapa gap ini nyata

- `meshToIFC` saat ini menulis semua elemen sebagai `IFCBUILDINGELEMENTPROXY`; belum ada klasifikasi `IfcWall`,
  `IfcSlab`, `IfcDoor`, `IfcWindow`, `IfcColumn`, `IfcBeam`, `IfcRoof`, `IfcStair`, `IfcRailing`, belum ada PSet
  standar (`Pset_WallCommon`, `Pset_SlabCommon`, dst.), belum ada impor IFC kembali ke design graph.
- Video acuan memakai Revit/Blender sebagai BIM authoring; gap ini menutup jalur BIM native di JS: klasifikasi
  elemen → IFC4 bertipe + PSet + relasi, plus round-trip impor untuk file IFC yang dihasilkan SELM sendiri.

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `BIM_IFC_VERSION` | `"IFC4"` |
| `BIM_CLASS_MAP` | wall→IfcWall, floor→IfcSlab, door→IfcDoor, window→IfcWindow, column→IfcColumn, beam→IfcBeam, roof→IfcRoof, stair→IfcStair, railing→IfcRailing, label→skip, lainnya→IfcBuildingElementProxy |
| `BIM_PSETS` | `Pset_WallCommon`, `Pset_SlabCommon`, `Pset_DoorCommon`, `Pset_WindowCommon`, `Pset_SELMCommon` |
| `bimClassify(design)` | ringkasan klasifikasi: counts per kelas IFC + `skippedLabels` |
| `bimPSets(design)` | daftar PSet per elemen (nama PSet + properti) |
| `bimToIFC(design, opts)` | tulis IFC4 SPF bertipe (`IfcWall`/`IfcSlab`/… + `IfcFacetedBrep` + PSet + relasi) |
| `ifcToDesign(text)` | impor balik subset IFC4 SELM → `{ ok, design, summary }` |
| `bimSummary(design)` / `validateBIM(design)` | ringkasan + cek determinisme/klasifikasi |
| UI | kartu **BIM native** di tab Basis (`#m5-bim`, `#btn-bim-build`, `#link-bim-ifc`, `#bim-summary`) |

Keluar dari lingkup (jujur, jangan diklaim): file `.rvt`/`.pln`/`.ndw` native, family editor, worksharing/cloud,
sertifikasi buildingSMART, impor IFC umum (IfcSpace/IfcOpening/IfcRelVoids, gaya/unit selain mm), MEP/fabrikasi.

## 3. Angka acuan terukur (demo house 10000×8000 bedrooms 2)

| Besaran | Nilai |
| --- | --- |
| Elemen design | **27** (17 wall, 5 floor, 5 label) |
| Produk IFC | **22** = **17 `IfcWall`** + **5 `IfcSlab`**; **5 label dilewati** |
| Geometri | **42 `IfcFacetedBrep`**, **262 `IfcFace`**, **262 `IfcPolyLoop`**, **368 `IfcCartesianPoint`** |
| PSet | **44 `IfcPropertySet`** = 17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon` |
| Relasi PSet | **22 `IfcRelDefinesByProperties`** |
| Properti | **220 `IfcPropertySingleValue`** = 51 (WallCommon 3×17) + 15 (SlabCommon 3×5) + 154 (SELMCommon 7×22) |
| Bounds | min `[-75, -75, -150]`, max `[10075, 8075, 2800]` → 10150 × 8150 × 2950 mm |
| Round-trip `ifcToDesign(bimToIFC(demo))` | **22 elemen** (17 wall + 5 floor), **42 solid**, **336 vertex**, **262 face**, **504 triangle**; bounds sama; label tidak dipulihkan |

`Pset_WallCommon`: Reference (IfcLabel = elementId), IsExternal (IfcBoolean `.F.`), LoadBearing (IfcBoolean `.T.`).
`Pset_SlabCommon`: Reference, IsExternal `.F.`, LoadBearing `.T.`.
`Pset_SELMCommon`: ElementId, Type, Layer, Material, Color (IfcLabel), Roughness, Opacity (IfcReal).
`Pset_DoorCommon`: Reference, IsExternal `.F.`, FireRating `'none'`. `Pset_WindowCommon`: Reference, IsExternal `.F.`,
ThermalTransmittance `0.`. Hash teks IFC deterministik 12 hex (dua panggilan identik).

## 4. Spesifikasi implementasi

### 4.1 Modul `src/core/bim-native.js`

- `BIM_IFC_VERSION = "IFC4"`; `BIM_CLASS_MAP` (lihat tabel §2; `label` → `null`/skip); `BIM_PSET_NAMES`.
- `bimClassify(design)`: iterasi `design.elements`; hitung per tipe/kelas; `{ ok, total, products, skippedLabels, classes: { IfcWall: 17, IfcSlab: 5, ... }, byType: { wall: 17, floor: 5, label: 5 } }`.
- `bimPSets(design)`: per elemen non-label → `{ elementId, ifcClass, psets: [{ name, props: [{ name, type, value }] }] }`.
- `bimToIFC(design, { projectName = "SELM", storeyName = "Level 1", psets = true } = {})`:
  - header SPF IFC4 sama seperti `meshToIFC` (units mm, context, project/site/building/storey);
  - tiap elemen non-label ditulis dengan entitas bertipe: `IFCWALL(...,.STANDARD.)`, `IFCSLAB(...,.FLOOR.)`,
    `IFCCOLUMN(...,.COLUMN.)`, `IFCBEAM(...,.BEAM.)`, `IFCROOF(...,.NOTDEFINED.)`, `IFCSTAIR(...,.NOTDEFINED.)`,
    `IFCRAILING(...,.NOTDEFINED.)`, `IFCDOOR` (13 atribut IFC4 termasuk OverallHeight/OverallWidth/OperationType),
    `IFCWINDOW` (13 atribut IFC4 termasuk OverallHeight/OverallWidth/PartitioningType), `IFCBUILDINGELEMENTPROXY`
    (8 atribut + `$`); geometri tetap `IFCFACETEDBREP` per solid (sama `modelMeshes`/`designToSolids`);
  - `psets: true` (default) menulis `IFCPROPERTYSET` + `IFCRELDEFINESBYPROPERTIES` sesuai §3; `psets:false` hanya klasifikasi tanpa PSet;
  - rel agregasi project/site/building/storey + `IFCRELCONTAINEDINSPATIALSTRUCTURE`;
  - kembalikan `{ ok:true, text, counts:{ products, walls, slabs, breps, faces, loops, points, psets, rels, props, skippedLabels }, hash }`.
- `ifcToDesign(text)`: parse subset IFC4 SELM (IFCWALL/IFCSLAB/…/IFCBUILDINGELEMENTPROXY, IFCFACETEDBREP,
  IFCCLOSEDSHELL, IFCFACE, IFCPOLYLOOP, IFCCARTESIANPOINT, IFCLOCALPLACEMENT/AXIS2PLACEMENT3D) → design
  `{ name:"IFC Import", elements:[{ id, type, name, layer, material, solids }] }`; PSet `Pset_SELMCommon` dipakai
  untuk material/type bila ada; label tidak dibuat; teks bukan subset SELM → `{ ok:false, error:"Unsupported IFC subset" }`.
  Kembalikan `{ ok:true, design, summary:{ elements, walls, floors, solids, vertices, faces, triangles, bounds } }`.
- `bimSummary(design)` → `{ ok, version, ...bimClassify, psets, hash }`; `validateBIM(design)` → `{ ok, checks:[...] }`
  (klasifikasi, PSet, determinisme `bimToIFC`, round-trip jumlah elemen/solid).

### 4.2 Tool & API

- Tool `selm.bim.summary` → ringkasan klasifikasi + PSet + hash.
- Tool `selm.bim.ifc` (`{ format?: "ifc"|"summary", psets?: boolean }`) → teks IFC4 bertipe (artifact `selm-bim.ifc`
  bila format `ifc`) atau ringkasan.
- Tool `selm.bim.import` (`{ text }`) → hasil `ifcToDesign`.
- `GET /api/bim/summary` → 200 ringkasan; `GET /api/export/bim.ifc` → `application/x-step`, attachment `selm-bim.ifc`
  (`?psets=0` mematikan PSet; desain kosong → 400 `"No elements in design"`); `POST /api/bim/import` body `{ text }` →
  200 `{ ok:true, summary }` atau 400 `{ ok:false, error }`.
- `GET /api/state`/`/api/health` tidak berubah.

### 4.3 UI

Kartu **BIM native** di tab Basis: `#m5-bim`, `#btn-bim-build`, `#link-bim-ifc` (href `/api/export/bim.ifc`),
`#bim-summary`. Teks jujur: klasifikasi IfcWall/IfcSlab + PSet + round-trip IFC4 subset SELM; bukan `.rvt`, belum
sertifikasi buildingSMART. `app.js`: `loadBimCard(report)` + handler klik.

### 4.4 Test `tests/bim-ifc-native.test.js` (5 tes)

1. `bimClassify(demo)` → 27 elemen, 22 produk, 5 skipped, `IfcWall` 17, `IfcSlab` 5; `BIM_CLASS_MAP` memetakan
   door/window/column/beam/roof/stair/railing; desain kosong → `{ ok:false, error:"No elements in design" }`.
2. `bimPSets(demo)` → 22 elemen ber-PSet; 17 `Pset_WallCommon` (3 props), 5 `Pset_SlabCommon` (3 props),
   22 `Pset_SELMCommon` (7 props); total properti 220; brick roughness 0.9/opacity 1; concrete roughness 0.85.
3. `bimToIFC(demo)` → 17 `IFCWALL`, 5 `IFCSLAB`, 42 `IFCFACETEDBREP`, 262 `IFCFACE`, 44 `IFCPROPERTYSET`,
   22 `IFCRELDEFINESBYPROPERTIES`, 220 `IFCPROPERTYSINGLEVALUE`; `Pset_WallCommon`/`Pset_SlabCommon`/`Pset_SELMCommon`
   ada; `psets:false` → 0 PSet; dua panggilan → hash identik; `validateBIM` ok.
4. `ifcToDesign(bimToIFC(demo).text)` → 22 elemen (17 wall + 5 floor), 42 solid, 336 vertex, 262 face, 504 triangle,
   bounds sama; teks acak/bukan IFC → `{ ok:false, error:"Unsupported IFC subset" }`.
5. API/tool/UI: `GET /api/bim/summary` 200, `GET /api/export/bim.ifc` 200 `application/x-step` attachment
   `selm-bim.ifc`, `?psets=0` tanpa PSet, desain kosong 400, `POST /api/bim/import` teks SELM 200 + teks acak 400,
   tool `selm.bim.summary`/`selm.bim.ifc`/`selm.bim.import` ok, UI memuat `#m5-bim`, `#btn-bim-build`,
   `#link-bim-ifc`, `#bim-summary`, `app.js` memuat `loadBimCard`.

## 5. Kriteria penerimaan

- Root `npm test` **157 → 162/162** (atau 152 → 157/157 bila dikerjakan sebelum visual programming),
  deterministic 56/56, `cargo test --workspace` 17/17, `verify.sh` VERIFY_OK.
- Tanpa dependency baru; **tidak mengubah** keluaran default `meshToIFC`/`/api/export/model.ifc` (opsi `psets=true`
  di `model-export.js` tetap ada, tidak dihapus).
- Determinisme: dua panggilan `bimToIFC`/`ifcToDesign` → hash & ringkasan identik; tidak bergantung `Date.now()`.
- PR wajib membawa: CHANGELOG root + deterministic, `docs/bim-ifc-native.md` status + checklist + bukti,
  `docs/COMPETITORS.md`, `docs/roadmap.md`, release notes, versi rilis berikutnya, tag + rilis
  `vX.Y.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip`.

## 6. Catatan jujur

- Bukan pengganti Revit/Archicad: tanpa `.rvt`/`.pln`, tanpa family editor, worksharing, cloud, MEP engineering.
- Impor IFC hanya subset yang dihasilkan SELM (IfcWall/IfcSlab/… + IfcFacetedBrep + PSet); IFC umum dari Revit
  (IfcSpace, IfcOpening, gaya, unit lain) ditolak jujur dengan `"Unsupported IFC subset"`.
- Belum ada sertifikasi buildingSMART IFC2x3 CV2.0/IFC4 RV1.2; PSet yang ditulis adalah subset properti umum
  (`Pset_WallCommon`/`Pset_SlabCommon`/`Pset_SELMCommon`), bukan seluruh skema IFC4.
- `modelMeshes`/`modelToIFC` default tetap `IfcBuildingElementProxy`; BIM native adalah modul baru terpisah.

## 7. Checklist implementasi (1.28.0)

- [x] `src/core/bim-native.js`: `BIM_IFC_VERSION`, `BIM_CLASS_MAP` (10 tipe; label → skip), `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC` (IFC4 SPF bertipe + `IfcFacetedBrep` + PSet + relasi; `psets:false`), `ifcToDesign` (round-trip subset SELM), `bimSummary`, `validateBIM`.
- [x] Tool `selm.bim.summary`, `selm.bim.ifc` (`{format:"ifc"|"summary", psets?}`, artifact `selm-bim.ifc`), `selm.bim.import`.
- [x] API `GET /api/bim/summary`, `GET /api/export/bim.ifc` (`application/x-step`, attachment `selm-bim.ifc`, `?psets=0`, desain kosong 400 `"No elements in design"`), `POST /api/bim/import` (200 `{ok:true,summary,hash}` / 400 `{ok:false,error:"Unsupported IFC subset"}`).
- [x] UI kartu `#m5-bim` (`#btn-bim-build`, `#link-bim-ifc`, `#bim-summary`, `#bim-meta`) + `loadBimCard` + handler klik; teks jujur bukan `.rvt`, belum sertifikasi buildingSMART.
- [x] `tests/bim-ifc-native.test.js` 5/5; root `npm test` **162/162**; deterministic `npm test` **56/56**; `verify.sh` VERIFY_OK (web 1.28.0).
- [x] Tanpa dependency baru; keluaran default `meshToIFC`/`/api/export/model.ifc` tidak berubah (opsi `psets=true` 1.26.0 tetap ada).
- [x] Versi 1.28.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.28.0), CHANGELOG root + deterministic, release notes, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity sinkron.

## 8. Bukti terukur (1.28.0, 2026-12-30)

- **Modul**: `src/core/bim-native.js`; tes `tests/bim-ifc-native.test.js` 5/5.
- **Klasifikasi demo house**: 27 elemen → 22 produk (`IfcWall` 17 + `IfcSlab` 5), 5 label dilewati; `byType` `{wall:17, floor:5, label:5}`.
- **PSet**: 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 `IfcRelDefinesByProperties`, 220 properti; brick roughness 0.9/opacity 1, concrete roughness 0.85.
- **IFC**: 22 produk, 42 `IfcFacetedBrep`, 262 `IfcFace`, 262 `IfcPolyLoop`, 368 `IfcCartesianPoint` (336 vertex + 5 titik header/spatial + 27 placement elemen — placement dibuat untuk tiap elemen sebelum label dilewati), hash per-design (contoh run builder `5b390e240c77`; **sejak 1.29.1 stabil lintas proses/mesin** — lihat pembaruan di bawah); `psets:false` → 0 PSet/rel/prop.
  *Catatan reviewer HOME-6 (2026-12-30)*: nilai hash itu **tidak portabel lintas proses** — `selm.house.layout` memberi
  suffix acak pada `elementId` (`wall_my9z7n60_2` vs `wall_my9z7n66_u`), dan `ifcGuid` di-seed dari `el.id`, jadi run
  baru menghasilkan hash lain (terukur `715b14ec2ca2`, `8d4957f4960d`) walau **jumlahnya identik** (22 produk, 42 brep,
  262 face, 44 PSet, 22 rel, 220 properti, 368 titik, 72601 B teks). Determinisme yang dijanjikan = dua panggilan pada
  design yang sama memberi teks+hash sama (diuji `tests/bim-ifc-native.test.js`), bukan konstanta global.

  *Pembaruan 1.29.1–1.29.2 (2026-12-30)*: `elementId` deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, `dsg_0001`) membuat `ifcGuid` dan hash IFC **portabel lintas proses/mesin** untuk design yang sama. Probe dua proses Node segar (nama runtime berbeda, demo house 10000×8000 bedrooms 2): hash **`a4cfa987148e`**, teks **72.205 B** identik; round-trip `ifcToDesign` hash **`2baf8f620974`**. Sejak 1.29.2 hash + `bytesLength` DWG (`8336a1aeda40`, 23.323 B) dan SKP (`bec529924e28`, 38.609 B) juga identik (lihat `docs/element-id-deterministic.md` §9); `tests/element-id.test.js` 4/4 mengunci ketiganya.
- **Round-trip** `ifcToDesign(bimToIFC(demo))`: 22 elemen (17 wall + 5 floor), 42 solid, 336 vertex, 262 face, 504 triangle, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` (10150×8150×2950 mm), hash `fc251ac57101` (1.28.0; sejak 1.29.1 stabil lintas proses → probe baru `2baf8f620974`); label tidak dipulihkan; teks acak/bukan subset → `{ok:false,error:"Unsupported IFC subset"}`.
- **Verifikasi**: root `npm test` 162/162; deterministic `npm test` 56/56; `deterministic/scripts/verify.sh` VERIFY_OK (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).

## 9. Verifikasi reviewer HOME-6 (2026-12-30, PR #44, rilis v1.28.0)

- PR **#44** `feat/bim-native` (`64ddb1e`) → merge **`adedbf7`** (2026-12-30T09:55:50Z); rilis **`v1.28.0-deterministic`** published 09:59:09Z, workflow `52726203112` success (Linux + Windows), **60 aset**.
- Kode di `adedbf7`: root `npm test` **162/162 pass** (`tests/bim-ifc-native.test.js` 5/5), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), `deterministic/scripts/verify.sh` (port 4601) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`); CLI 1.28.0; versi 1.28.0 konsisten.
- Probe ulang angka spec (tidak mengandalkan tes): `bimClassify` 27 elemen → **22 produk** (`IfcWall` 17 + `IfcSlab` 5), 5 label skip; `bimPSets` 22 elemen, **44 PSet** (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), **220 properti**; `bimToIFC` 22 produk, 42 `IfcFacetedBrep`, 262 `IfcFace`, 262 `IfcPolyLoop`, 368 `IfcCartesianPoint`, 44 `IfcPropertySet`, 22 `IfcRelDefinesByProperties`, 220 `IfcPropertySingleValue`, teks 72.601 B; `psets:false` → 0 PSet/0 rel/0 prop; dua panggilan design sama → teks+hash identik; `validateBIM` 4/4 check OK.
- **Hash tidak portabel lintas proses — SUDAH DIPERBAIKI di 1.29.1** (`docs/element-id-deterministic.md`): `nextId` tidak lagi memakai cap waktu, `elementId` jadi `wall_0001`, `floor_0001`, `label_0001`, … sehingga teks + hash IFC kini **identik lintas proses** (terukur 1.29.1: 72.205 karakter, sha256-12 `a4cfa987148e` di dua runtime segar; diuji `tests/element-id.test.js`). Catatan historis di bawah berlaku untuk 1.28.0/1.29.0:
- **Hash tidak portabel lintas proses** (dikonfirmasi ulang): run segar menghasilkan `0ac0c5ec8312` / `612ff03481bf` (berbeda dari `5b390e240c77` builder dan `715b14ec2ca2` run reviewer sebelumnya) karena suffix acak pada `elementId` dari `selm.house.layout`; jumlah/teks 72.601 B identik. Yang dijamin = determinisme per-design (dua panggilan design sama), bukan konstanta global — catatan di §8 dan wording hash sudah diperjelas.
- Round-trip `ifcToDesign(bimToIFC(demo))`: 22 elemen (17 wall + 5 floor), 42 solid, 336 vertex, 262 face, 504 triangle, bounds `[-75,-75,-150]`–`[10075,8075,2800]` (10150×8150×2950 mm); teks acak → `{ok:false,error:"Unsupported IFC subset"}`.
- API live (:4625): `/api/health` 1.28.0; desain kosong `GET /api/export/bim.ifc` → 400 `No elements in design`; `/api/bim/summary` 200 (22 produk, 44 PSet); `/api/export/bim.ifc` 200 `application/x-step` attachment `selm-bim.ifc` 72.601 B (17 `IFCWALL`, 5 `IFCSLAB`, 44 `IFCPROPERTYSET`); `?psets=0` → 0 PSet (51.958 B); `POST /api/bim/import` teks IFC → 200 (22 elemen/42 solid/336 v/262 f/504 tri), teks acak → 400; tool `selm.bim.summary`/`ifc`/`import` ok; UI marker `#m5-bim`/`#btn-bim-build`/`#link-bim-ifc`/`#bim-summary` + `loadBimCard`.
- Rilis v1.28.0: **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `aeb6b86d…` 7.376.794 B, zip `3c59f9d4…` 6.989.702 B, `selm-rs` `e8a9d6e9…` 5.616.752 B, `selm-gui` `ea7f3fae…` 10.685.736 B; sidecar native basename 74/75 B — fix #40 terbukti di rilis nyata); workflow log `sha256sum -c` → `selm-gui: OK`, `selm-rs: OK`, `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`. Aset `release-notes-v1.28.0.md` (4.935 B `aa1b2499…`) dan `smoke-gui.sh` (`35643b1a…`) identik repo.
- Arsip Linux tar.gz 11 entri, `bin/selm`/`selm-rs --version` → 1.28.0, glibc maks 2.35, binary di tar.gz identik aset native; `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (screenshot 347.433 B). Zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Tidak ada temuan fungsional baru**; drift dokumen/versi tidak ada (COMPETITORS §2.16 sudah akurat: BIM native IFC4 ✅ 1.28.0, sisa IFC import umum/family/worksharing/sertifikasi).
