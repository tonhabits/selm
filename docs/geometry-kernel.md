# Kernel Loose Geometry SELM — Spec & Increment 1–5 (issue #151)

Status: **increment 1 selesai (core validasi/repair mesh longgar)**, **increment 2 selesai (integrasi loose geometry ke design graph: bounds/verify/cleanup/makeFaces/model-export)**, **increment 3 selesai (definisi parametrik umum: data tree item/list/tree + solver + bake + node curve/surface/loose — lihat [`parametric-definition.md`](parametric-definition.md))**, **increment 4 selesai (boolean/offset lite tahan gagal — lihat [`geometry-boolean.md`](geometry-boolean.md))**, **increment 5 selesai (plumbing user-facing: runtime artifact, 9 tool, API HTTP, CSV loose, kartu UI `#m5-kernel` + honesty notes)** — 2027-01-02. Bump **1.47.0** + release notes selesai (increment 6a); **rilis `v1.47.0-deterministic` terverifikasi 2027-01-02 (increment 6b: 60 aset, 4/4 `.sha256`, smoke GUI arsip `SMOKE_GUI_OK`, sync 52/52)** — item [`QUALITY.md`](QUALITY.md) #13 ✅ dengan batas jujur (bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2).

Arahan owner 2 Jan 2027 02:13 UTC: **Grasshopper adalah referensi konsistensi utama SELM**, bukan hanya Rhino. SELM wajib punya kernel geometri sendiri yang lebih kuat untuk **loose geometry** (edge/face/shell tak terikat, toleransi, healing) dan **definisi parametrik** (data tree item/list/tree, solver, bake), tanpa bergantung model data Rhino.

## 1. Baseline audit (issue #151, reviewer HOME-6 2027-01-02)

Probe independen pada kode sebelum increment 1 membuktikan gap nyata:

- `solidFromVertices(null, null)` tidak memvalidasi input; `solidToTriangles` menerima face index 99 tanpa error.
- `solidVolume` kotak 1000³ tertutup = `999999999.9999999` dan kotak terbuka 5 face = nilai sama → open shell tidak terdeteksi.
- Loose triangle / non-manifold / degenerate tidak dilaporkan; stray vertex `[5000,5000,5000]` memperluas bounds ke 5000³.
- Design graph wall + label `[50000,50000]` + open polyline → elements 3, solids 1, bounds hanya wall 1000×150×2800, `verifyDesign` errors/warnings kosong, `designToSolids` 1; `makeFacesFromDesign` open polyline created 0 / closed 1; `cleanupDesign` hanya hapus duplikat.
- `nodegraph` 10 tipe tanpa data tree; `buildParametricDesign({})` 38 elemen layout tetap.

Riset nyata Grasshopper/Rhino + sumber dicatat di [`INSIGHTS-cad.md`](INSIGHTS-cad.md) S7/S8: tiga struktur data (single item, list, tree; Panel/Param Viewer; wire single/double/dashed; flatten/graft/simplify), GH2 `Solver`/`GH2ShowBakeData`/`GH2WipeBakeData`, `BakeContext` (`BakeTree`/`BakeObject`/`FindBakedObjects`), dan definisi Rhino ShowEdges (naked edge = edge tak terhubung edge lain; non-manifold = dipakai >2 face; solid = tanpa naked edge).

## 2. Ruang lingkup increment 1 (core)

Modul: [`src/core/geometry-kernel.js`](../src/core/geometry-kernel.js), tes [`tests/geometry-kernel.test.js`](../tests/geometry-kernel.test.js) (5 tes). Pure JS, tanpa dependensi, tanpa clock/random/cloud — hanya `sha256Hex` + `stableStringify` dari `src/core/ids-lite.js`.

**Honesty notes (`KERNEL_HONESTY_NOTES`, 3 poin):**

1. Kernel loose geometry deterministik pure JS — validasi/repair mesh longgar (edge/face/shell tak terikat), **bukan** kernel B-rep/NURBS penuh dan bukan pengganti Rhino/Grasshopper.
2. Repair hanya operasi aman yang tidak mengarang geometri: buang face invalid/degenerate/duplikat, weld vertex dalam toleransi, buang stray vertex; open shell/non-manifold dilaporkan jujur dan tidak ditutup paksa.
3. Tanpa clock/random/cloud; hasil hanya bergantung pada input + opsi; **boolean/offset tahan gagal belum ada di modul kernel ini** — tersedia terpisah di [`geometry-boolean.md`](geometry-boolean.md) lite (hanya kotak sejajar sumbu/poligon cembung), belum terintegrasi ke solver. *(Catatan reviewer HOME-6 2027-01-02 tentang teks stale sudah diperbaiki builder HOME-5 di increment 5; teks kode `KERNEL_HONESTY_NOTES[2]` kini menyebut modul terpisah.)*

### 2.1 Data model loose mesh

```json
{ "vertices": [[x, y, z], ...], "faces": [[i, j, k, ...], ...] }
```

- `vertices`: array titik 3D finite (angka; satuan mm, konsisten dengan inti SELM).
- `faces`: array poligon 0-based, minimal 3 indeks integer unik dalam rentang vertex; face boleh segitiga atau poligon (n-gon).
- Mesh longgar = kumpulan vertex/face/shell tanpa keharusan solid tertutup; shell terhubung lewat vertex bersama.

### 2.2 Default & opsi (`KERNEL_DEFAULTS`, frozen)

| Opsi | Default | Arti |
|---|---|---|
| `hashLen` | 12 | panjang hash hex SHA-256 (1..64) |
| `toleranceMm` | 1e-6 | toleransi numerik umum (mm) |
| `weldToleranceMm` | 1 | jarak maksimum vertex di-weld (mm); `0` = hanya koordinat identik |
| `minFaceAreaMm2` | 1e-6 | luas minimum face valid (mm²); di bawahnya = degenerate |
| `maxVertices` | 200000 | batas jumlah vertex input |
| `maxFaces` | 200000 | batas jumlah face input |
| `stamp` | `1970-01-01T00:00:00` | stempel konstan (tanpa jam dinding) |

Normalisasi opsi: nilai non-numerik/negatif/NaN jatuh ke default; `hashLen` di-clamp 1..64; `maxVertices`/`maxFaces` minimal 1.

### 2.3 API publik

- `KERNEL_DEFAULTS` — objek beku default.
- `KERNEL_HONESTY_NOTES` — array beku 3 poin batas jujur.
- `canonicalMesh(mesh, opts)` — koordinat dibulatkan 6 desimal, validasi struktur; `null` bila mesh/vertex/face invalid.
- `meshHash(mesh, opts)` — SHA-256 dari `stableStringify({vertices, faces})` canonical, dipotong `hashLen` hex; mesh invalid → `"0".repeat(hashLen)`.
- `validateLooseMesh(mesh, opts)` → `{ ok, issues, summary }`.
- `repairLooseMesh(mesh, opts)` → `{ ok, mesh, report, issues, summary }`.

### 2.4 Issue codes validasi

| Kode | Arti |
|---|---|
| `invalid-mesh` | mesh bukan objek dengan array `vertices` dan `faces` |
| `too-many-vertices` | jumlah vertex > `maxVertices` |
| `too-many-faces` | jumlah face > `maxFaces` |
| `invalid-vertex` | ada titik bukan array 3 angka finite |
| `invalid-face` | face bukan array minimal 3 indeks |
| `face-index-out-of-range` | indeks face di luar rentang / bukan integer / menunjuk vertex invalid |
| `degenerate-face` | indeks berulang dalam face atau luas poligon ≤ `minFaceAreaMm2` |
| `duplicate-face` | dua face dengan himpunan vertex sama (tanpa peduli urutan) |
| `duplicate-vertex` | ada pasangan vertex berjarak ≤ `weldToleranceMm` |
| `stray-vertex` | vertex finite tak dirujuk face valid mana pun |
| `open-shell` | ada edge batas (dipakai tepat 1 face) / shell terbuka |
| `non-manifold-edge` | ada edge dipakai >2 face |

Urutan `issues` deterministik sesuai deteksi: limit → invalid vertex/face → degenerate/duplicate face → duplicate vertex → stray vertex → open shell → non-manifold edge.

### 2.5 Ringkasan topologi (`summary`)

Field: `vertices`, `faces` (face valid), `triangles`, `edges`, `boundaryEdges`, `nonManifoldEdges`, `shells`, `closedShells`, `openShells`, `closed`, `manifold`, `duplicateVertices`, `strayVertices`, `duplicateFaces`, `degenerateFaces`, `invalidFaces`, `bounds {min,max,w,d,h}`, `volumeMm3`, `volumeM3`, `hash`.

Aturan:

- Edge dihitung dari face valid; `boundaryEdges` = count 1, `nonManifoldEdges` = count >2.
- Shell = komponen terhubung face valid via vertex bersama; shell tertutup bila setiap edge-nya dipakai tepat 2 face.
- `closed` = tanpa boundary/non-manifold edge, `shells > 0`, dan semua shell tertutup.
- `manifold` = `nonManifoldEdges === 0` (mesh kosong = `true` karena tidak ada non-manifold edge; `closed` tetap `false`).
- `bounds` hanya dari vertex yang dirujuk face valid → **stray vertex tidak memperluas bounds**.
- `volumeMm3`/`volumeM3` = volume bertanda (triangulasi fan) dibulatkan 6/9 desimal, hanya bila `closed`; selain itu `0`.
- `hash` = `meshHash` dari input; mesh dengan struktur invalid (`invalid-mesh`/`invalid-vertex`/`invalid-face`/`face-index-out-of-range`) → `"000000000000"`.

### 2.6 Aturan repair (`repairLooseMesh`)

1. Mesh invalid → `ok false`, mesh `{vertices:[],faces:[]}`, `issues ["invalid-mesh"]`.
2. Melebihi `maxVertices`/`maxFaces` → ditolak apa adanya dengan `issues` validasi (tidak dipotong diam-diam).
3. Buang vertex invalid; remap indeks face; buang face invalid/out-of-range.
4. Weld vertex dalam `weldToleranceMm` (union-find grid 3×3×3; root = indeks asli terkecil; koordinat root dipakai). `weldedVertices` = jumlah vertex yang dilebur.
5. Buang face degenerate (indeks berulang / luas ≤ `minFaceAreaMm2`) dan duplikat (himpunan vertex sama).
6. Buang stray vertex (tidak dirujuk face tersisa) dan kompakkan indeks.
7. Validasi ulang hasil; `ok` hanya bila tidak ada sisa issue; open shell/non-manifold **tidak ditutup paksa** — tetap dilaporkan di `issues`/`report.remainingIssues`.
8. Idempoten: repair kedua menghasilkan mesh dan hash sama dengan nol penghapusan/weld. Input tidak dimutasi.

`report`: `inputVertices`, `inputFaces`, `removedInvalidVertices`, `removedInvalidFaces`, `removedDegenerateFaces`, `removedDuplicateFaces`, `removedStrayVertices`, `weldedVertices`, `outputVertices`, `outputFaces`, `remainingIssues`.

## 3. Angka acuan terkunci (increment 1)

Diukur nyata dengan `node --test tests/geometry-kernel.test.js` (5/5 pass) dan probe CLI:

| Kasus | Hasil terkunci |
|---|---|
| Kotak 1000³ `box({w:1000,d:1000,h:1000})` | `ok true`, `issues []`, vertices 8, faces 6, triangles 12, edges 12, boundary 0, nonManifold 0, shells 1, closedShells 1, openShells 0, closed true, manifold true, bounds `[0,0,0]`–`[1000,1000,1000]`, volumeMm3 1000000000, volumeM3 1, hash **`10de0109c859`** |
| Kotak terbuka 5 face (`faces.slice(1)`) | `ok false`, `issues ["open-shell"]`, faces 5, edges 12, boundaryEdges 4, closed false, openShells 1, volume 0, hash **`23b0e85a9640`** |
| Non-manifold 3 segitiga berbagi edge `[0,1]` | `ok false`, `issues ["open-shell","non-manifold-edge"]`, vertices 5, faces 3, edges 7, boundary 6, nonManifold 1, manifold false, hash **`8dd348c8a9b5`** |
| Dua segitiga terpisah | shells 2, closedShells 0, openShells 2, `open-shell` |
| Dirty box (vertex duplikat `[0,0,0]` + stray `[5000,5000,5000]`, face degenerate `[0,1,0]`, face duplikat) | `ok false`, `issues ["degenerate-face","duplicate-face","duplicate-vertex","stray-vertex","open-shell"]`, vertices 10, faces 6, dupVerts 1, stray 1, dupFaces 1, degen 1, invalid 0, boundary 4, openShells 1, bounds tetap 1000³ (stray dikecualikan), volume 0, hash **`98a6dd511e0c`** |
| Repair dirty box (default weld 1 mm) | `ok true`, `issues []`, report: input 10/8, removedDegenerate 1, removedDuplicate 1, removedStray 1, welded 1, output 8/6, mesh hash **`10de0109c859`**, volume 1000000000/1, idempoten |
| Dirty box dengan vertex `[0.5,0,0]` + `weldToleranceMm: 0.1` | `ok false`, `issues ["open-shell"]`, welded 0, output 9/6, hash **`1dbac99a6882`**; default weld 1 → `10de0109c859` |
| Mesh kosong `{vertices:[],faces:[]}` | `ok true`, hash **`d485a11fd819`**, closed false, manifold false |
| Mesh invalid (`null`, `{}`, array, dll.) | `ok false`, `issues ["invalid-mesh"]`, hash `000000000000` |
| Bad vertex + face invalid | `issues ["invalid-vertex","face-index-out-of-range","invalid-face","stray-vertex"]`, invalidFaces 2, hash `000000000000` |
| Limit `{maxVertices:4,maxFaces:2}` | `issues ["too-many-vertices","too-many-faces"]`; repair limit `{maxVertices:4}` → `["too-many-vertices"]` |
| Determinisme lintas proses | output `validateLooseMesh`/`repairLooseMesh`/`meshHash` identik dengan proses Node baru; opsi invalid dinormalisasi; input tidak dimutasi |

## 4. Rencana increment (increment 1–6 selesai; rilis v1.47.0 sudah terbit 2027-01-02T05:49:55Z — jujur)

- **Increment 2 — loose geometry masuk design graph (SELESAI 2027-01-02, §6):** elemen loose (polyline, label, face/shell lepas) ikut `designSummary.bounds`, `verifyDesign`, export JSON/GLB/OBJ/STL, `cleanupDesign` memakai repair kernel, dan `makeFacesFromDesign` melaporkan open/closed jujur. Tes angka terkunci untuk bounds/verify/export.
- **Increment 3 — definisi parametrik umum (referensi Grasshopper) (SELESAI 2027-01-02, [`parametric-definition.md`](parametric-definition.md)):** data tree deterministik `item`/`list`/`tree` (path + branch), node graph dengan data tree (13 tipe), flatten/graft/simplify, solver berurutan deterministik + cache, bake ke design graph idempoten tanpa jam dinding, node curve/surface/loose geometry. Tes lintas proses + angka terkunci (`tests/parametric-definition.test.js` 5/5, root 286/286).
- **Increment 4 — boolean/offset tahan gagal (SELESAI 2027-01-02, [`geometry-boolean.md`](geometry-boolean.md)):** union/difference/intersection kotak sejajar sumbu via dekomposisi sel + offset/inset poligon cembung (miter) + offset/inset kotak, validasi topologi kernel, penolakan input invalid/open shell/non-manifold/shape lain dengan error terstruktur (bukan crash/hasil salah), healing pasca-operasi `repairLooseMesh`; tes `tests/geometry-boolean.test.js` 5/5, root 291/291.
- **Increment 5 — plumbing user-facing (SELESAI 2027-01-02, §7):** runtime artifact `geometry-kernel` (ringkasan operasi terakhir, tanpa mesh mentah), 9 tool `selm.kernel.*`/`selm.loose.summary`/`selm.parametric.solve|bake`/`selm.boolean.mesh|offset`, API `POST /api/kernel/validate|repair`, `GET /api/kernel/status`, `DELETE /api/kernel`, `GET /api/parametric-definition/example`, `POST /api/parametric-definition/solve|bake`, `POST /api/geometry/boolean|offset`, `GET /api/export/loose.csv`, `/api/state` memadatkan artifact + `geometryKernel`, kartu UI `#m5-kernel` (validate/repair/boolean/offset/solve/bake/clear + honesty notes 4 poin), helper `looseGeometryToCSV`; tes `tests/geometry-plumbing.test.js` 5/5, root 296/296. Juga memperbaiki temuan reviewer: weld tolerance boolean (#159, celah 0.5–1 mm) dan cleanup mesh invalid yang habis setelah repair (§175).
- **Increment 6a — bump 1.47.0 + release notes (SELESAI 2027-01-02):** bump seragam 1.47.0 + `docs/release-notes/v1.47.0.md` + README/docs sinkron + CHANGELOG; verifikasi bump launcher **8/8** (21,8 dtk) + deterministic **62/62** (79,8 dtk) + `verify.sh` **`VERIFY_OK`** (110,8 dtk; `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`.
- **Increment 6b — rilis v1.47.0 (SELESAI 2027-01-02):** rilis `v1.47.0-deterministic` terbit **2027-01-02T05:49:55Z** (tag → `4be2958`), 60 aset, 4/4 `.sha256`, tar 23 entri/zip 11 file, smoke GUI arsip `SMOKE_GUI_OK`, sync 52/52 body==notes; `docs/QUALITY.md` #13 ✅; **issue #151 ditutup** dan generalisasi boolean/offset jadi backlog **#163** (bukan lagi bagian issue #151). Koreksi status oleh reviewer HOME-6 (2027-01-02).

## 5. Verifikasi increment 1

- `node --test tests/geometry-kernel.test.js` → **5/5 pass** (1,4 dtk).
- `npm test` root → **276/276 pass, 0 fail, 0 skipped** (lihat laporan turn/CHANGELOG).
- `git diff --check` bersih; tidak ada perubahan di luar `src/core/geometry-kernel.js`, `tests/geometry-kernel.test.js`, dan dokumen.
- **Verifikasi reviewer HOME-6 (2027-01-02):** PR #155 (`feat(core): kernel loose geometry increment 1 — validasi/repair mesh longgar deterministik (issue #151)`, isi `cd1afe4`, merge `47bdf3a`) 9 file +729 (`src/core/geometry-kernel.js` 448 baris, `tests/geometry-kernel.test.js` 244 baris/5 tes, `docs/geometry-kernel.md` 138 baris, `docs/INSIGHTS-cad.md` +3, `docs/QUALITY.md` +3/−1 (#13 🟡), `docs/roadmap.md` +9, CHANGELOG root/det +7). Tes fokus `tests/geometry-kernel.test.js` **5/5 pass** (0,9 dtk); root **276/276 pass, 0 fail** (183,0 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 195,8 dtk). Probe independen cocok angka terkunci §3: kotak tertutup `10de0109c859` (volume 1e9, closed true), kotak terbuka `23b0e85a9640` (boundaryEdges 4, volume 0), non-manifold `8dd348c8a9b5`, dirty box `98a6dd511e0c` (bounds tetap 1000³ — stray vertex tidak memperluas), repair dirty → `10de0109c859` (welded 1, removedStray 1, output 8/6, idempoten, input tidak dimutasi), mesh kosong `d485a11fd819`, invalid → `["invalid-mesh"]`/`000000000000`; `KERNEL_DEFAULTS`/`KERNEL_HONESTY_NOTES` beku 3 poin. Catatan minor non-blocking: `canonicalMesh` membulatkan koordinat + `stableStringify` tetapi tidak menormalkan urutan vertex/face (hash bergantung urutan input); integrasi design graph/parametrik umum/boolean memang belum (increment 2–4, jujur di §4). Tidak ada temuan; issue #151 tetap terbuka untuk increment 2–4. Audit §172.

### Catatan pemakaian (probe reviewer HOME-6, audit §173)

1. **Satuan mm wajib.** Default `weldToleranceMm: 1` menganggap 1 satuan = 1 mm; mesh berskala 1 satuan (mis. kubus 1×1×1 yang dimaksudkan sebagai meter) dilaporkan `duplicate-vertex` lalu turunannya `open-shell`/`non-manifold-edge`. Pakai satuan mm atau turunkan `weldToleranceMm`.
2. **Tanpa guard overflow.** Koordinat ekstrem (mis. `1e308`) membuat `bounds.w/d/h` = `Infinity`; di luar domain rancangan, bukan regresi.
3. **Belum ada jalur pemanggilan lain.** `grep -rln geometry-kernel src/` → hanya modulnya sendiri; wiring ke design graph/CLI/API/tool adalah lingkup increment 2. **Update increment 2 (builder HOME-5 2027-01-02):** kernel kini dipanggil lewat `src/core/loose-geometry.js` oleh `design-graph.js` (bounds + ringkasan loose), `verify.js` (metrics/error/warning loose), `cleanup.js` (repair mesh/polyline/label + makeFacesFromDesign), dan `model-export.js` (mesh loose masuk GLB/OBJ/STL/IFC + bounds/loose summary); belum ada tool/API/UI khusus kernel (menyusul bersama plumbing/parametrik).

## 6. Increment 2 — integrasi loose geometry ke design graph (2027-01-02)

Modul: [`src/core/loose-geometry.js`](../src/core/loose-geometry.js), tes [`tests/loose-geometry.test.js`](../tests/loose-geometry.test.js) (5 tes). Tanpa dependensi baru; memakai `geometry-kernel.js`, `ids-lite.js`, `solids.js`.

- **Tipe loose yang dikenali:** `label` (point `{x,y,z}`), `polyline` (`params.points`, `closed`; pertama==terakhir dalam toleransi 1 mm = tertutup), `mesh` (`params.mesh` atau `params.vertices/faces`).
- **API:** `LOOSE_ELEMENT_TYPES`, `LOOSE_GEOMETRY_DEFAULTS` (`hashLen 12`, `toleranceMm 1`), `LOOSE_GEOMETRY_HONESTY_NOTES` (3 poin), `looseMeshOf`, `polylineIsClosed`, `looseElementInfo`, `designLooseGeometry`, `designBounds`, `repairLooseElement`.
- **Bounds:** `designSummary.bounds`, `verifyDesign.metrics.bounds`, `exportSummary.bounds`, `renderPlanSVG` plan bounds kini menggabungkan solids + loose geometry; bounds loose mesh memakai vertex yang dirujuk face valid (stray vertex tetap tidak memperluas bounds).
- **Verify:** `verifyDesign` menambah `metrics.loose` (`elements/points/polylines/openPolylines/closedPolylines/meshes/closedMeshes/openShells/nonManifoldEdges/invalid/hash`); label/polyline invalid dan mesh struktural invalid → errors; mesh loose dengan `open-shell`/non-manifold/degenerate/duplikat/stray → warning jujur (bukan error, tidak ditutup paksa). Contoh: open box loose → `ok true`, warning `Loose mesh "OpenBox" has issues: open-shell`, `openShells 1`, hash loose `daf9affcf2c5`.
- **Cleanup:** `cleanupDesign` memanggil `repairLooseElement`: mesh loose direparasi lewat `repairLooseMesh` (dirty box → 8 vertex/6 face hash `10de0109c859`), polyline di-heal (duplikat berurutan + penutup ganda, `looseHealed`), label/polyline invalid dihapus (`removedInvalid`), mesh open-shell dipertahankan dan dilaporkan di `report.looseIssues`; idempoten. Report baru: `looseRepaired`, `looseHealed`, `looseIssues`.
- **makeFacesFromDesign:** hanya polyline tertutup valid (≥3 titik unik, luas > 0) yang dibuat floor; hasil mengembalikan `{design, created, createdIds, open, closed, skippedOpen, skippedInvalid, issues, report}`. Contoh: 1 closed (2000×1000) + 1 open → `created 1, open 1, closed 1, skippedOpen 1, skippedInvalid 0`, floor id `floor_0001`, bounds `[0,0,-100]–[2000,1000,0]`.
- **Export:** `serializeDesign`/JSON sudah memuat semua loose element; `model-export` memasukkan mesh loose yang struktur valid ke `modelMeshes` → GLB/OBJ/STL/IFC, dan `exportSummary.loose` mencatat ringkasan loose + hash; bounds export memakai `designBounds`. Label/polyline tidak dipaksa menjadi segitiga (open polyline tidak diisi paksa; bukti lewat `makeFacesFromDesign`/JSON). Contoh desain mesh 1000³ + label [5000,5000] + open polyline: `elements 3, meshes 1, vertices 8, faces 6, triangles 12`, bounds `[0,0,0]–[5000,5000,1000]`, `exportSummary.hash 0ac8bf44f91e`, `loose.hash c8e6b6110174`, GLB 1140 B/240 B buffer hash `5d61db383005`, OBJ hash `95cd7ede5fdf`, STL hash `c931d542815a`, IFC hash `6d2c5af09554`, `validateModelExport` ok/hash `6a35207846bf`.
- **Angka terkunci lain:** desain wall 1000×150×2800 + label [50000,50000] + open polyline [[0,0],[2000,0]] → bounds `min [0,-75,0] max [50000,50000,2800] w 50000 d 50075 h 2800`, `loose {points 1, polylines 1, openPolylines 1, hash 27b0ad89ee25}`; closed polyline 2000×1000 info hash `debc6ae75bf9`, face mesh hash `f5c7c99ea5a6`; dirty mesh bounds tetap 1000³ hash `98a6dd511e0c`.
- **Verifikasi:** `node --test tests/loose-geometry.test.js` **5/5 pass** (1,9 dtk); root `npm test` **281/281 pass, 0 fail, 0 skipped** (155,5 dtk); tes existing core/model-export/dsl/driver-briefing **22/22 pass** (11,7 dtk).
- **Jujur (sisa):** belum ada definisi parametrik umum + data tree item/list/tree + solver/bake, node curve/surface/loose, boolean/offset tahan gagal; belum ada tool/API/UI khusus loose geometry; export GLB/OBJ/STL/IFC hanya memuat mesh loose (label/polyline lewat JSON + ringkasan loose, polyline tertutup lewat `makeFacesFromDesign`); issue #151 tetap terbuka.
- **Verifikasi reviewer HOME-6 (2027-01-02):** PR #156 (`feat(core): loose geometry masuk design graph — bounds/verify/cleanup/makeFaces/model-export (issue #151)`, isi `92019da` + merge `d9a3f6c`, merge `d3b29df`, 2027-01-02T03:11:18Z) 13 file **+651/−24** (`src/core/loose-geometry.js` 241 baris baru, `tests/loose-geometry.test.js` 262 baris/5 tes, `design-graph.js` +16/−2, `verify.js` +25/−1, `cleanup.js` +33/−11, `model-export.js` +31/−3, `render.js` +6, `docs/geometry-kernel.md` +20/−5, `docs/INSIGHTS-cad.md` +2, `docs/QUALITY.md` +2/−1 (#13 🟡), `docs/roadmap.md` +1/−1, CHANGELOG root/det +6). Tes fokus `tests/loose-geometry.test.js` + `tests/geometry-kernel.test.js` **10/10 pass** (1,2 dtk); root **281/281 pass, 0 fail** (215,8 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 229,9 dtk). Probe independen cocok: wall 1000×150×2800 + label [50000,50000] + open polyline → bounds `min [0,-75,0] max [50000,50000,2800] w 50000 d 50075 h 2800`, `loose {elements:2, points:1, polylines:1, openPolylines:1, invalid:0, hash f9f99373379b}`, `verifyDesign` ok true errors/warnings 0, `makeFacesFromDesign` created 0/open 1/skippedOpen 1; open mesh → warning `Loose mesh "Open" has issues: open-shell` (ok true, openShells 1); dirty mesh cleanup repaired 1 → 8 vertex/6 face; export GLB 1008 B hash `5461466d7e42`, `validateModelExport` ok true. Catatan minor non-blocking: `cleanupDesign` pada mesh struktural invalid (vertex/face invalid) membuang junk tetapi menyisakan elemen mesh kosong `{vertices:[],faces:[]}` (dianggap valid empty mesh; loose.meshes 1) — sebaiknya elemen mesh kosong dihapus; issue #152 (meta jam) masih terbuka (probe `serializeDesign` dua run tetap berbeda). Sync rilis `v1.46.0-deterministic` pada `d3b29df` terverifikasi: body==notes (9.556 char), 52/52 digest pendamping==main (workflow `53240338659` success). Audit §175.

## 7. Increment 5 — plumbing user-facing kernel/loose/parametrik/boolean (2027-01-02)

Modul yang disentuh: [`src/agent/runtime.js`](../src/agent/runtime.js), [`src/agent/tools.js`](../src/agent/tools.js), [`src/web/server.js`](../src/web/server.js), [`src/web/public/index.html`](../src/web/public/index.html), [`src/web/public/app.js`](../src/web/public/app.js), [`src/core/loose-geometry.js`](../src/core/loose-geometry.js), [`src/core/geometry-boolean.js`](../src/core/geometry-boolean.js), tes baru [`tests/geometry-plumbing.test.js`](../tests/geometry-plumbing.test.js) (5 tes).

- **Runtime artifact:** `project.artifacts["geometry-kernel"]` berisi ringkasan kompak operasi terakhir `{last, ok, hash?, code?, error?, issues?, op?, delta?, cells?, empty?, healed?, report?, summary?}` — **tanpa mesh mentah**; method `runtime.geometryKernel()`, `setGeometryKernel()`, `clearGeometryKernel()`. `/api/state` menghapus key `geometry-kernel` dari `state.artifacts` dan mengekspos `geometryKernel` terpadatkan (pola sama dengan `plan-recognition`/`nurbs-lite`).
- **Tool (9):** `selm.kernel.validate`, `selm.kernel.repair`, `selm.kernel.status`, `selm.kernel.clear`, `selm.loose.summary` (format `summary|csv`), `selm.parametric.solve`, `selm.parametric.bake` (idempoten, menulis loose element ke design graph), `selm.boolean.mesh`, `selm.boolean.offset` (polygon `points` atau `mesh`). Semua mengembalikan `defaults` + `honestyNotes`; error terstruktur dikembalikan sebagai `{ok:false, code, error}` (bukan crash).
- **API HTTP:** `GET /api/kernel/status`; `POST /api/kernel/validate|repair` (body `{mesh, opts?}`, max 4 MB; domain invalid → HTTP 400 dengan `issues`); `DELETE /api/kernel`; `GET /api/export/loose.csv` (`content-disposition: selm-loose.csv`, header `id,type,kind,valid,issues,closed,points,vertices,faces,hash,min_x,min_y,min_z,max_x,max_y,max_z`); `GET /api/parametric-definition/example`; `POST /api/parametric-definition/solve|bake` (default contoh bila body kosong); `POST /api/geometry/boolean` (`{a,b,op}`); `POST /api/geometry/offset` (`{points|mesh,delta}`). Malformed JSON → 400, body terlalu besar → 413, error domain → 400 dengan `code`/`issues`.
- **UI:** kartu `#m5-kernel` di tab Basis (setelah `#m5-planrecognize`, sebelum `#m5-pdfjs`) berisi ringkasan loose live + artifact terakhir, textarea mesh A/B + tombol Validasi/Repair/Boolean/Offset (deteksi array = polygon, object = mesh), textarea definisi parametrik + Muat contoh/Solve/Bake ke design, tombol Clear, tautan `selm-loose.csv`, dan 4 honesty notes (kernel loose belum B-rep/NURBS/boolean umum; definisi parametrik bukan runtime Grasshopper/GH2; boolean kotak sejajar sumbu + offset poligon cembung/kotak; artifact lokal hanya ringkasan, bake menambah loose element, CSV dihitung live). Loader `loadKernelCard` dipanggil saat inisialisasi; aksi bake memanggil `refreshState()` agar summary/bounds/verify ikut segar.
- **Perbaikan temuan reviewer:** (a) **#159** — `meshBoolean`/`offsetMesh` memakai `weldToleranceMm: toleranceMm` (1e-6) saat validasi/healing, sehingga kotak sejajar sumbu valid dengan celah 0.5 mm kini lolos: union `eda84cc6f332` (2 shell, 2 m³), difference sisa dinding 0.5 mm volume 500000 mm³; angka lama tidak berubah (`ab867c257595`); (b) `offsetPolygon/offsetMesh` menolak `delta: null` sebagai `invalid-delta` (bukan koersi 0); (c) **§175** — `repairLooseElement` menghapus elemen mesh yang setelah repair menjadi kosong karena junk dihapus, tetapi tetap mempertahankan mesh kosong valid `{vertices:[],faces:[]}`.
- **Angka terkunci plumbing:** validate kotak 1000³ `10de0109c859`; validate dirty `98a6dd511e0c` (issues `degenerate-face,duplicate-face,duplicate-vertex,stray-vertex,open-shell`) → repair `10de0109c859` (8v/6f); solve contoh `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc`; bake (design bernama `Baked`) `75b17b011f79` ids `bake_0001..3` designHash `6568779fa701`, bake kedua `e70707d14de6` skipped 3, loose live `7235ab98cc9f`; boolean union `ab867c257595` volume 1.5 m³; offset polygon +100 `5799a42121ab` area 1440000 perimeter 4800; offset mesh +100 `c2788398aba7` volume 1.728 m³; CSV loose 4 baris (header + 3 loose) identik lintas proses.
- **Verifikasi:** `node --test tests/geometry-plumbing.test.js` **5/5 pass** (6,9 dtk); tes fokus kernel/loose/parametrik/boolean/plumbing **25/25 pass** (7,0 dtk); root `npm test` **296/296 pass, 0 fail, 0 skipped** (215,4 dtk). `git diff --check` bersih.
- **Jujur:** plumbing ini membuka akses tool/API/UI untuk kernel yang ada, bukan menambah generalisasi boolean (tetap kotak sejajar sumbu; offset 2D poligon cembung; offset 3D kotak) atau runtime Grasshopper/GH2; `QUALITY #13` ✅ setelah rilis v1.47.0 terverifikasi; issue #151 ditutup; issue #152 (meta jam) selesai 2027-01-02 dengan stamp konstan `1970-01-01T00:00:00.000Z` (export JSON deterministik).
- **Verifikasi reviewer HOME-6 (2027-01-02 12:20 WIB / 05:20 UTC) di merge `76ad8dc`:** tes fokus `tests/geometry-plumbing.test.js` **5/5 pass** (10,99 dtk); root `npm test` **296/296 pass, 0 fail, 0 skipped** (160,8 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`, `VERIFY_OK` (RC=0). Probe independen: perbaikan **#159** cocok — union celah 0 mm `31df96ffe463` (tidak berubah), celah 0,5 mm `eda84cc6f332`, celah 1 mm `bbbc1b87364f`, celah 1,001 mm `0f61e08406e7`, difference sisa dinding 0,5 mm ok `454f5ce0e0d9`; `offsetPolygon(points, null)`/`offsetMesh(box, null)` → `invalid-delta`; perbaikan **§175** cocok — `repairLooseElement` atas mesh struktur invalid → `{removed:true, issues:["empty-mesh-after-repair"]}` dan `cleanupDesign` tidak menyisakan mesh kosong. Plumbing terverifikasi: `selm.boolean.mesh` (`op`, gap 0,5 mm → `eda84cc6f332`), `selm.parametric.solve` tanpa argumen → hash `4e705220418f`, `selm.parametric.bake` → baked 3 / ids `bake_0001..3` (hash tool beda dari angka §7 hanya karena nama design runtime ≠ `Baked`); HTTP `GET /api/parametric-definition/example` 200 (1.491 B), `POST /api/parametric-definition/solve` 200 (2.854 B), `GET /api/kernel/status` 200 (2.065 B), `GET /api/export/loose.csv` 200 (4 baris termasuk header), `POST /api/geometry/boolean` `{a,b,op}` 200, `POST /api/geometry/offset` delta 100 → 200, `delta:null` → **400**; UI `index.html` memuat `id="m5-kernel"`, `app.js` memuat 8 handler `#btn-kernel-*`. Sync rilis `v1.46.0-deterministic` pada `76ad8dc` (workflow `53251404657` success 05:00:35Z) → 52/52 digest == main. Catatan minor non-blocking: nama parameter tool/API boolean adalah `op` (bukan `operation`); bila `op` hilang → `{ok:false, code:"invalid-operation", error:"Unknown boolean operation: undefined …"}` (fail-safe, pesan bisa lebih jelas).

- **Probe tepi HTTP reviewer HOME-6 (2027-01-02 12:30 WIB / 05:30 UTC):** endpoint invalid JSON/mesh null/open shell/op hilang/delta null/tanpa points-mesh → 400 terstruktur; validate/solve/bake/offset/boolean/CSV/DELETE cocok angka terkunci (bake via HTTP: bake1 `80eac5f6a7cc` ids `bake_0001..3` designHash `3a48f0c8fdf4`, bake2 skipped 3 designHash sama, `meta.updatedAt` tidak berubah, version 2); CSV escaping koma/kutip/newline valid. Minor: `selm.kernel.status` `defaults` hasil merge `{...KERNEL_DEFAULTS, ...LOOSE_GEOMETRY_DEFAULTS}` melaporkan `toleranceMm: 1` (loose) sehingga menutupi kernel `toleranceMm: 1e-6` — sebaiknya dipisah; `selm.boolean.mesh` tanpa `op` menyebut "undefined".
