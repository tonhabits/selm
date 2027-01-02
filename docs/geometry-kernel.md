# Kernel Loose Geometry SELM — Spec & Increment 1 (issue #151)

Status: **increment 1 selesai (core validasi/repair mesh longgar)** — 2027-01-02. Item [`QUALITY.md`](QUALITY.md) #13 berstatus 🟡 sampai integrasi design graph, definisi parametrik umum, dan boolean/offset tahan gagal selesai.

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
3. Tanpa clock/random/cloud; hasil hanya bergantung pada input + opsi; **boolean/offset tahan gagal belum ada** (increment berikutnya).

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
- `manifold` = `nonManifoldEdges === 0` (mesh kosong = `false`).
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

## 4. Rencana increment berikutnya (belum dikerjakan — jujur)

- **Increment 2 — loose geometry masuk design graph:** elemen loose (polyline, label, face/shell lepas) ikut `designSummary.bounds`, `verifyDesign`, export JSON/GLB/OBJ/STL, `cleanupDesign` memakai repair kernel, dan `makeFacesFromDesign` melaporkan open/closed jujur. Tes angka terkunci untuk bounds/verify/export.
- **Increment 3 — definisi parametrik umum (referensi Grasshopper):** data tree deterministik `item`/`list`/`tree` (path + branch), node graph dengan data tree, flatten/graft/simplify, solver berurutan deterministik + cache, bake ke design graph/artifact lokal (idempoten, tanpa jam dinding), node curve/surface/loose geometry. Tes lintas proses + angka terkunci.
- **Increment 4 — boolean/offset tahan gagal:** union/difference/intersection + offset/inset 2D/3D dengan pemeriksaan topologi, penolakan input invalid/open shell dengan error terstruktur (bukan crash/hasil salah), healing pasca-operasi; tes kasus gagal + angka terkunci.
- Plumbing UI/API/tool/CSV, audit, CHANGELOG, dan bump rilis mengikuti setelah kernel + integrasi cukup material (target rilis berikutnya: v1.47.0).

## 5. Verifikasi increment 1

- `node --test tests/geometry-kernel.test.js` → **5/5 pass** (1,4 dtk).
- `npm test` root → **276/276 pass, 0 fail, 0 skipped** (lihat laporan turn/CHANGELOG).
- `git diff --check` bersih; tidak ada perubahan di luar `src/core/geometry-kernel.js`, `tests/geometry-kernel.test.js`, dan dokumen.
- **Verifikasi reviewer HOME-6 (2027-01-02):** PR #155 (`feat(core): kernel loose geometry increment 1 — validasi/repair mesh longgar deterministik (issue #151)`, isi `cd1afe4`, merge `47bdf3a`) 9 file +729 (`src/core/geometry-kernel.js` 448 baris, `tests/geometry-kernel.test.js` 244 baris/5 tes, `docs/geometry-kernel.md` 138 baris, `docs/INSIGHTS-cad.md` +3, `docs/QUALITY.md` +3/−1 (#13 🟡), `docs/roadmap.md` +9, CHANGELOG root/det +7). Tes fokus `tests/geometry-kernel.test.js` **5/5 pass** (0,9 dtk); root **276/276 pass, 0 fail** (183,0 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 195,8 dtk). Probe independen cocok angka terkunci §3: kotak tertutup `10de0109c859` (volume 1e9, closed true), kotak terbuka `23b0e85a9640` (boundaryEdges 4, volume 0), non-manifold `8dd348c8a9b5`, dirty box `98a6dd511e0c` (bounds tetap 1000³ — stray vertex tidak memperluas), repair dirty → `10de0109c859` (welded 1, removedStray 1, output 8/6, idempoten, input tidak dimutasi), mesh kosong `d485a11fd819`, invalid → `["invalid-mesh"]`/`000000000000`; `KERNEL_DEFAULTS`/`KERNEL_HONESTY_NOTES` beku 3 poin. Catatan minor non-blocking: `canonicalMesh` membulatkan koordinat + `stableStringify` tetapi tidak menormalkan urutan vertex/face (hash bergantung urutan input); integrasi design graph/parametrik umum/boolean memang belum (increment 2–4, jujur di §4). Tidak ada temuan; issue #151 tetap terbuka untuk increment 2–4. Audit §172.

### Catatan pemakaian (probe reviewer HOME-6, audit §173)

1. **Satuan mm wajib.** Default `weldToleranceMm: 1` menganggap 1 satuan = 1 mm; mesh berskala 1 satuan (mis. kubus 1×1×1 yang dimaksudkan sebagai meter) dilaporkan `duplicate-vertex` lalu turunannya `open-shell`/`non-manifold-edge`. Pakai satuan mm atau turunkan `weldToleranceMm`.
2. **Tanpa guard overflow.** Koordinat ekstrem (mis. `1e308`) membuat `bounds.w/d/h` = `Infinity`; di luar domain rancangan, bukan regresi.
3. **Belum ada jalur pemanggilan lain.** `grep -rln geometry-kernel src/` → hanya modulnya sendiri; wiring ke design graph/CLI/API/tool adalah lingkup increment 2.
