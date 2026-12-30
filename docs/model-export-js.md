# Gap #13 — Model export di JS: GLB / OBJ+MTL / STL / IFC4

Status: **diimplementasikan (1.21.0)** — gap #13 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10 (ditulis reviewer HOME-6, 2026-12-30 UTC).
Gap: baris #13 `docs/replace-all-matrix.md` — "Rust punya PDF/GLB/IFC4/OBJ/STL/DAE/PNG, JS hanya DXF/SVG/JSON/CSV/HTML".

## 1. Kenapa gap ini nyata

Mesin Rust (`deterministic/`) sudah mengekspor GLB, IFC4, OBJ, STL, DAE, PNG, PDF. Workspace JS
5D Model (`src/web/`) **tidak bisa mengeluarkan model 3D sama sekali** — hanya DXF, SVG, JSON, CSV,
dan HTML mandiri. Akibatnya pengguna web yang tidak memasang CLI Rust tidak punya jalan memberi
model ke SketchUp/AutoCAD/Blender/viewer eksternal, padahal geometri (vertex + face mm) sudah ada
di `designToSolids(design)`.

Catatan: PDF **tidak** termasuk spec ini (tetap lewat Rust, sudah ada di 1.7.0–1.9.0).

## 2. Ruang lingkup

Masuk (semua murni JS, tanpa dependency baru):

| Format | Isi | Catatan |
| --- | --- | --- |
| `glb` | glTF 2.0 binary: 1 node + 1 mesh per elemen, 1 primitive per solid | mm → **meter** (÷1000), material `baseColorFactor` dari `design.materials` |
| `obj` | OBJ teks + MTL pasangan (`mtllib selm-model.mtl`) | satuan **mm**, quad dipertahankan |
| `stl` | STL ASCII **dan** binary (opsi `binary: true`) | satuan mm, tanpa material (format tidak punya) |
| `ifc` | IFC4 SPF tekstual (ISO 10303-21): project/site/building/storey + `IfcBuildingElementProxy` + `IfcFacetedBrep` | "IFC-lite": tanpa `IfcRel*` lengkap, tanpa properti PSet |

Keluar dari lingkup (jujur, jangan diklaim): PDF (Rust), **STEP AP214**, **3MF**, UV/TEXCOORD,
NORMAL tersimpan, animasi, tekstur PBR, validasi buildingSMART resmi.

## 3. Angka acuan terukur (diukur reviewer di `bd7fa2c`, runtime segar)

Contoh baku: `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` (tanpa `selm.temp.auto`).

| Besaran | Nilai |
| --- | --- |
| Elemen | **27** (17 wall / 5 floor / 5 label) |
| Solid (`designToSolids`) | **42** (37 wall / 5 floor) |
| Vertex | **336** (8 per solid, kotak) |
| Face | **262** = 20 segitiga + 242 segi empat |
| Triangle (`Σ face.length−2`) | **504** (wall 444, floor 60) |
| Bounds mm | min `[-75,-75,-150]` / max `[10075,8075,2800]` → **10150 × 8150 × 2950** |
| Bounds GLB (m) | min `[-0.075,-0.075,-0.15]` / max `[10.075,8.075,2.8]` → **10.15 × 8.15 × 2.95** |
| Material terpakai | **brick** 37 solid / 444 tris `#b5651d`, **concrete** 5 solid / 60 tris `#9a9a9a` |
| Layer | `A-WALL` 444 tris, `A-FLOOR` 60 tris (dari 12 layer design) |
| GLB buffer BIN | posisi `336 × 3 × 4 = 4032` B + indeks `504 × 3 × 4 = 6048` B = **10.080 B** |
| STL binary | `84 + 50 × 504` = **25.284 B** |
| Warna linear (sRGB → linear) | brick `[0.4621, 0.1301, 0.0123, 1]`, concrete `[0.3231, 0.3231, 0.3231, 1]` |

Angka-angka ini yang dikunci di test — bukan angka karangan.

## 4. Modul `src/core/model-export.js`

```js
export const MODEL_FORMATS = ["glb", "obj", "stl", "ifc"];
export const MODEL_CONTENT_TYPES = {
  glb: "model/gltf-binary",
  obj: "text/plain; charset=utf-8",
  mtl: "text/plain; charset=utf-8",
  stl: "model/stl",          // binary (opsi ?binary=1)
  ifc: "application/x-step",
};

modelMeshes(design)          // -> [{ elementId, name, type, layer, material, color, vertices, faces }]
meshTriangles(mesh)          // -> Σ face.length - 2
exportSummary(design)        // -> { elements, meshes, vertices, faces, triangles, bounds, layers, materials,
                             //      trisByMaterial, trisByLayer, formats, hash }
meshToGLB(meshes, { scale = 0.001 } = {})
                             // -> { bytes: Uint8Array, jsonBytes, bufferBytes, nodes, meshes, primitives,
                             //      accessors, bufferViews, triangles, hash }
meshToOBJ(meshes)            // -> { obj, mtl, vertices, faces, triangles, objects, hash }
meshToSTL(meshes, { binary = false } = {})
                             // -> { text } (ASCII) atau { bytes } (binary); fields: triangles, hash
meshToIFC(meshes, { projectName = "SELM", storeyName = "Level 1" } = {})
                             // -> { text, counts: { proxies, breps, faces, points, loops }, hash }
validateModelExport(design)  // -> { ok, checks: [...], summary, hash }
```

Aturan tetap:

- **Deterministik**: dua panggilan berturut-turut menghasilkan `bytes`/`text` identik; `hash` =
  sha256 12 hex dari keluaran (dipakai tes & UI). Tanpa `Date.now()`, tanpa urutan acak.
- **Urutan stabil**: mesh mengikuti urutan `design.elements`, face mengikuti urutan `solid.faces`.
- **Index**: 1-based untuk OBJ/IFC (`f`/`IFCPOLYLOOP`), 0-based untuk GLB.
- **Tanpa NORMAL/TEXCOORD** di GLB → viewer melakukan flat shading sendiri (sah menurut spec glTF 2.0).
- **Skala**: hanya GLB yang dikonversi ke meter (`scale = 0.001`, bisa di-override `?scale=`); OBJ,
  STL, IFC memakai **mm** (IFC menuliskan unit `IFCSIUNIT .MILLI. .METRE.`).
- **Warna**: hex sRGB → linear memakai rumus baku (`c ≤ 0.04045 ? c/12.92 : ((c+0.055)/1.055)^2.4`),
  lalu `baseColorFactor [r,g,b,1]`; `opacity < 1` (mis. `glass` 0.45) → alpha = opacity.

### 4.1 Struktur GLB

- Header 12 B: magic `glTF` (0x46546C67), version 2, total length.
- Chunk 0 JSON (`asset.version "2.0"`, `scenes[{nodes:[0..n-1]}]`, `nodes` = 27 dengan `name` =
  `element.name`/`elementId`, `meshes` = 27 dengan `primitives` = solid per elemen → total **42**,
  `materials` = material terpakai (2 untuk demo), `accessors`/`bufferViews` = 2 per primitive → **84**).
- Chunk 1 BIN: POSITION `VEC3 FLOAT` (float32, meter) lalu indices `SCALAR UNSIGNED_INT` (uint32).
  Untuk demo: **10.080 B** (kelipatan 4, tanpa padding).
- `primitive.attributes` hanya `POSITION`; `indices` menunjuk accessor indeks; `material` menunjuk
  indeks material; `mode` 4 (TRIANGLES).

### 4.2 Struktur IFC4

```
ISO-10303-21; HEADER; FILE_DESCRIPTION(('ViewDefinition [ReferenceView_V1.2]'),'2;1');
FILE_NAME(...); FILE_SCHEMA(('IFC4')); ENDSEC;
DATA;
 #1=IFCPROJECT(...); #2=IFCSITE(...); #3=IFCBUILDING(...); #4=IFCBUILDINGSTOREY(...);
 ... IFCLOCALPLACEMENT, IFCSIUNIT(.MILLI.,.METRE.), IFCCARTESIANPOINT per vertex,
 IFCPOLYLOOP + IFCFACEOUTERBOUND + IFCFACE per face, IFCCLOSEDSHELL + IFCFACETEDBREP per solid,
 IFCBUILDINGELEMENTPROXY per elemen (ObjectType = layer, Name = element.name, Tag = elementId);
ENDSEC; END-ISO-10303-21;
```

Jumlah entitas demo (dikunci di test): `IFCBUILDINGELEMENTPROXY` **27**, `IFCFACETEDBREP` **42**,
`IFCFACE` **262**, `IFCPOLYLOOP` **262**, `IFCCARTESIANPOINT` ≥ **336** (titik placement menambah
beberapa). Resource: `IFCRELAGGREGATES` dan `IFCRELCONTAINEDINSPATIALSTRUCTURE` minimal 1 masing-masing
supaya model bisa dibuka viewer IFC (tetap jujur: bukan PSet lengkap).

## 5. API + tool + UI

| Rute | Hasil |
| --- | --- |
| `GET /api/export/model.glb` | `model/gltf-binary`, attachment `selm-model.glb`, 200 (400 bila design kosong) |
| `GET /api/export/model.obj` | `text/plain`, attachment `selm-model.obj` |
| `GET /api/export/model.mtl` | `text/plain`, attachment `selm-model.mtl` |
| `GET /api/export/model.stl` | `model/stl`, attachment `selm-model.stl` (ASCII; `?binary=1` → binary) |
| `GET /api/export/model.ifc` | `application/x-step`, attachment `selm-model.ifc` |
| `GET /api/export/model/summary` | JSON `exportSummary` + `hash` |
| `GET /api/export/model?format=<f>` | 200 sesuai format; **400** format tidak dikenal; **400** `"No elements in design"` |

Tool: `selm.export.model` `{ format, scale?, binary?, summary? }` → `{ ok, format, bytes|text,
summary, hash }` (tanpa `format` → `summary` saja).

UI (tab Basis): kartu **Model export** (`#m5-modelexport`) berisi 4 link unduh (`#link-model-glb`,
`#link-model-obj`, `#link-model-stl`, `#link-model-ifc`) + ringkasan `#model-export-summary`
("27 elemen · 42 mesh · 504 triangle · 10.080 B GLB").

## 6. Test — `tests/model-export.test.js` 5 tes

1. `exportSummary(demo)` → 27 elemen, 42 mesh, 336 vertex, 262 face, **504** triangle, bounds
   `10150×8150×2950`, `trisByMaterial` brick 444 / concrete 60, `trisByLayer` A-WALL 444 / A-FLOOR 60.
2. `meshToGLB` → magic `glTF`, version 2, `bufferBytes === 10080`, `nodes 27`, `meshes 27`,
   `primitives 42`, `accessors 84`, posisi pertama dalam **meter** (≤ 10.075), `materials` 2 dengan
   `baseColorFactor` brick ≈ `[0.4621,0.1301,0.0123,1]`, deterministik (dua panggilan → hash sama).
3. `meshToOBJ` → 336 `v`, 262 `f`, 27 `o`, `mtllib selm-model.mtl`, `usemtl brick|concrete`, MTL
   memuat `Kd` brick/concrete; `meshToSTL` ASCII → **504** `facet normal`; binary → **25.284** B.
4. `meshToIFC` → `FILE_SCHEMA(('IFC4'))`, 27 `IFCBUILDINGELEMENTPROXY`, 42 `IFCFACETEDBREP`,
   262 `IFCFACE`, ≥336 `IFCCARTESIANPOINT`, `IFCSIUNIT` mm, ditutup `ENDSEC;` + `END-ISO-10303-21;`.
5. API: `/api/export/model.glb` 200 + attachment + content-type, `/api/export/model?format=3mf` 400,
   `/api/export/model/summary` 200, design kosong → 400 `"No elements in design"`; UI memuat
   `#m5-modelexport` + 4 link unduh.

## 7. Kriteria penerimaan

- [x] root `npm test` **125 → 130/130** (5 tes baru `tests/model-export.test.js`), `deterministic/npm test` 56/56, `cargo test
  --workspace` 17/17 tidak berubah, `deterministic/scripts/verify.sh` VERIFY_OK.
- [x] Tanpa dependency baru; tanpa mengubah keluaran export yang sudah ada (DXF/SVG/JSON/CSV/HTML).
- [x] Keluaran byte-identik antar panggilan; `hash` 12 hex ada di `/api/export/model/summary`.
- [x] PR wajib membawa: CHANGELOG root + deterministic, `docs/model-export-js.md` (status → diimplementasikan
  + checklist [x] + bukti), baris #13 matrix → ✅, `docs/roadmap.md`, release notes, versi **1.21.0**,
  tag + rilis `v1.21.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` di hari yang sama.

## 8. Catatan jujur (tulis di CHANGELOG / release notes)

- Tanpa NORMAL/UV/tekstur — warna rata dari material design; viewer melakukan flat shading.
- IFC hanya `IfcBuildingElementProxy` + `IfcFacetedBrep` (tanpa PSet, tanpa klasifikasi IfcWall/IfcSlab,
  tanpa validasi buildingSMART/model-viewer resmi).
- STL tidak menyimpan satuan; konvensi SELM = mm.
- Tidak ada STEP AP214, 3MF, PDF di JS; PDF tetap Rust.
- Ekspor memuat **seluruh** solid design, tanpa filter layer/selection (bila nanti perlu, `?layers=A-WALL`).

## 9. Verifikasi angka acuan (reviewer, `bd7fa2c`)

Diukur ulang dengan `designToSolids` pada runtime segar (`selm.house.layout` 10000×8000 bedrooms 2):
27 elemen / 42 solids / 336 vertex / 262 face (20 segitiga + 242 segi empat) / 504 triangle
(444 wall + 60 floor); bounds min `[-75,-75,-150]` max `[10075,8075,2800]`; material brick 37 solid
444 tri `#b5651d` dan concrete 5 solid 60 tri `#9a9a9a`; GLB buffer 4032 + 6048 = 10080 B; STL binary
84 + 50×504 = 25284 B. Angka ini sudah dicek dengan skrip probe sebelum spec ditulis, jadi bisa
dipakai sebagai angka kunci test.

Diverifikasi ulang reviewer HOME-6 di `b6aaafc` (runtime segar): semua angka cocok persis — 27 elemen / 42 solids / 336 vertex / 262 face (20 segitiga + 242 segi empat) / 504 triangle; bounds min [-75,-75,-150] max [10075,8075,2800]; brick 37 solid 444 tri, concrete 5 solid 60 tri; layer A-WALL 444 / A-FLOOR 60 dari 12 layer; GLB BIN 10.080 B; STL binary 25.284 B; warna linear brick [0.4621,0.1301,0.0123,1], concrete [0.3231,0.3231,0.3231,1].

## Bukti implementasi (1.21.0)

- **Modul** `src/core/model-export.js`: `MODEL_FORMATS` `["glb","obj","stl","ifc"]`, `MODEL_CONTENT_TYPES`, `MODEL_HONESTY_NOTES`, `modelMeshes` (27 entri per elemen, tiap entri membawa `solids` + `vertices`/`faces` gabungan; label tanpa solid tetap jadi node/mesh/proxy kosong), `meshTriangles`, `exportSummary`, `meshToGLB`, `meshToOBJ`, `meshToSTL`, `meshToIFC`, `validateModelExport`.
- **Angka demo house 10000×8000 bedrooms 2** (runtime segar, cocok persis dengan spec): 27 elemen / 42 solid / 336 vertex / 262 face (20 segitiga + 242 segi empat) / **504 triangle** (brick 444, concrete 60; A-WALL 444, A-FLOOR 60); bounds min `[-75,-75,-150]` max `[10075,8075,2800]` → 10150×8150×2950.
- **GLB**: magic `glTF`, version 2, 27 node, 27 mesh, 42 primitive, 84 accessor, 84 bufferView, buffer BIN **10.080 B** (posisi 4032 + indeks 6048); material 2 (`brick` baseColorFactor `[0.4621,0.1301,0.0123,1]`, `concrete` `[0.3231,0.3231,0.3231,1]`); posisi pertama dalam meter (≤ 10.075); hash deterministik.
- **OBJ/MTL**: 336 `v`, 262 `f`, 27 `o`, `mtllib selm-model.mtl`, `usemtl brick`/`concrete`, MTL `Kd 0.7098 0.3961 0.1137` (brick) dan `Kd 0.6039 0.6039 0.6039` (concrete).
- **STL**: ASCII 504 `facet normal`; binary **25.284 B** (84 + 50×504), header count 504.
- **IFC4**: `FILE_SCHEMA(('IFC4'))`, `IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)`, 27 `IFCBUILDINGELEMENTPROXY`, 42 `IFCFACETEDBREP`, 262 `IFCFACE`, 262 `IFCPOLYLOOP`, 368 `IFCCARTESIANPOINT`, 3 `IFCRELAGGREGATES`, 1 `IFCRELCONTAINEDINSPATIALSTRUCTURE`, ditutup `ENDSEC;` + `END-ISO-10303-21;`.
- **Tool/API/UI**: `selm.export.model` (tanpa format → summary; glb/obj/stl/ifc/mtl; binary → base64 + `bytesLength`); `GET /api/export/model.{glb,obj,mtl,stl,ifc}` (attachment `selm-model.*`, content-type sesuai; `?binary=1` untuk STL binary; `?scale=` untuk GLB), `GET /api/export/model/summary` (JSON + hash), `GET /api/export/model?format=<f>` (400 format tak dikenal), desain kosong → 400 `"No elements in design"`; kartu **Model export** (`#m5-modelexport`, `#link-model-glb`, `#link-model-obj`, `#link-model-stl`, `#link-model-ifc`, `#model-export-summary`) di tab Basis + `loadModelExportCard`.
- **Test**: `tests/model-export.test.js` 5/5; root `npm test` **130/130**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: tanpa NORMAL/UV/tekstur (viewer flat shading); IFC-lite tanpa PSet/klasifikasi IfcWall/IfcSlab/validasi buildingSMART; STL tanpa satuan (konvensi SELM mm); tanpa STEP AP214/3MF/PDF di JS (PDF tetap Rust); ekspor memuat seluruh solid tanpa filter layer/selection.

- **Verifikasi independen reviewer HOME-6 (`3a1e4f9`, PR #30)**: probe runtime segar + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` mereproduksi semua angka — `exportSummary`: 27 elemen / 42 solid / 336 vertex / 262 face (20 tri + 242 quad) / **504 triangle** (brick 444, concrete 60; A-WALL 444, A-FLOOR 60), bounds [-75,-75,-150]–[10075,8075,2800] (10150×8150×2950), hash 12 hex; GLB magic `glTF` v2, 27 node / 27 mesh / 42 primitive / 84 accessor / 84 bufferView, buffer BIN **10.080 B** (total 27.684 B), material brick `[0.4621,0.1301,0.0123,1]` & concrete `[0.3231,0.3231,0.3231,1]`; OBJ 336 `v` / 262 `f` / 27 `o`, `mtllib selm-model.mtl`, usemtl brick+concrete, MTL `Kd 0.7098 0.3961 0.1137` (brick) / `0.6039 0.6039 0.6039` (concrete); STL ASCII 504 facet / binary **25.284 B** count 504; IFC4 `FILE_SCHEMA(('IFC4'))`, unit `IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)`, 27 `IFCBUILDINGELEMENTPROXY`, 42 `IFCFACETEDBREP`, 262 `IFCFACE`, 262 `IFCPOLYLOOP`, 368 `IFCCARTESIANPOINT`, 3 `IFCRELAGGREGATES`, 1 `IFCRELCONTAINEDINSPATIALSTRUCTURE`, ditutup `END-ISO-10303-21;` (52.736 B); `validateModelExport` ok. Live API (data dir bersih `:4687`, `--empty`): desain kosong → 400 `No elements in design`; setelah `house.layout` → `/api/export/model/summary` 27/42/336/262/504 hash 12 hex; `model.glb` 200 `model/gltf-binary` attachment `selm-model.glb` (27.684 B), `model.obj` 10.317 B, `model.mtl` 108 B, `model.stl` ASCII 62.389 B (`?binary=1` 25.284 B), `model.ifc` 52.736 B `application/x-step`, semua attachment `selm-model.*`; `?format=xyz` → 400; UI memuat `#m5-modelexport` + `#link-model-glb`/`-obj`/`-stl`/`-ifc`. Root `npm test` **130/130**, deterministic 56/56, cargo 17/17, CLI 1.21.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.21.0`); rilis `v1.21.0-deterministic` 55 aset (workflow `52656032328` success; Linux tar.gz 7.369.575 B, zip 6.797.028 B, glibc max 2.35, `selm-rs`/`bin/selm` 1.21.0, zip 9 entri `/`); versi 1.21.0 konsisten di package.json/Cargo.toml/MCP/CLI/web/recovery/GUI/manifest/launcher-docs, CHANGELOG root+deterministic, `docs/release-notes/v1.21.0.md`, matrix #13 ✅ (GLB/OBJ/STL/IFC4; PDF/STEP/3MF tetap Rust — jujur), reference-parity. Catatan minor: saat workflow release masih `in_progress`, aset sementara 54 (zip Windows menyusul) — kondisi sesaat, final 55.


## Addendum 1.26.0 — IFC4 PSet opsional

- `meshToIFC(meshes, { psets: true })` menambah `IFCPROPERTYSET` `Pset_SELMCommon` (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + `IFCRELDEFINESBYPROPERTIES` per elemen; demo house 27 PSet + 27 rel, counts `psets: 27`; geometri tetap 27 proxy / 42 brep / 262 face / 262 loop / 368 point.
- Default tanpa `psets` tidak berubah (teks & hash sama; counts `psets: 0`).
- API `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model { format:"ifc", psets:true }`, link UI `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root 152/152).
- Jujur: `Pset_SELMCommon` sederhana, belum klasifikasi `IfcWall`/`IfcSlab` dan belum validasi buildingSMART — desain lengkap di `docs/bim-ifc-native.md`.
