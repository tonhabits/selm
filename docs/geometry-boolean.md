# Boolean & Offset Tahan Gagal SELM — Increment 4 + perbaikan #159 (issue #151)

Status: **increment 4 selesai (core boolean/offset lite deterministik + error terstruktur)** — 2027-01-02; **perbaikan temuan #159 (weld tolerance boolean + delta null)** dan **plumbing tool/API/UI (increment 5)** selesai 2027-01-02. Bump **1.47.0** + release notes selesai (increment 6a); **rilis `v1.47.0-deterministic` terverifikasi 2027-01-02 (increment 6b)** — item [`QUALITY.md`](QUALITY.md) #13 ✅; issue #151 ditutup dengan generalisasi boolean/offset dicatat sebagai backlog terpisah. Batas tetap: hanya axis-aligned box + poligon cembung 2D + kotak 3D.

Melanjutkan [`geometry-kernel.md`](geometry-kernel.md) (increment 1–2) dan [`parametric-definition.md`](parametric-definition.md) (increment 3). Arahan owner 2 Jan 2027 02:13 UTC: kernel geometri SELM sendiri lebih kuat untuk loose geometry + definisi parametrik, termasuk **boolean/offset tahan gagal**.

## 1. Honesty notes (`GEOMETRY_BOOLEAN_HONESTY_NOTES`, 3 poin)

1. Boolean lite deterministik **hanya untuk solid kotak sejajar sumbu (axis-aligned box)** via dekomposisi sel; bukan B-rep/NURBS boolean umum dan bukan pengganti Rhino/Grasshopper.
2. Offset/inset 2D **hanya poligon cembung** (miter), 3D **hanya kotak sejajar sumbu**; input open shell/non-manifold/shape lain ditolak dengan **error terstruktur** (tidak crash dan tidak mengarang hasil).
3. Tanpa clock/random/cloud; hasil hanya bergantung input + opsi; healing pasca-operasi memakai `validateLooseMesh`/`repairLooseMesh`.

## 2. API & default

Modul: [`src/core/geometry-boolean.js`](../src/core/geometry-boolean.js), tes [`tests/geometry-boolean.test.js`](../tests/geometry-boolean.test.js) (5 tes). Tanpa dependensi baru; memakai `ids-lite.js`, `geometry-kernel.js`, `solids.js`.

- `GEOMETRY_BOOLEAN_DEFAULTS` (beku): `{hashLen:12, toleranceMm:1e-6, minAreaMm2:1e-6, maxCells:100000, stamp:"1970-01-01T00:00:00"}`; opsi invalid dinormalisasi.
- `GEOMETRY_BOOLEAN_HONESTY_NOTES` (beku 3 poin); `BOOLEAN_OPERATIONS` = `["union","difference","intersection"]` (beku).
- `meshBoolean(meshA, meshB, op, opts)` → `{ok:true, op, mesh, empty, cells, healed, summary, hash, inputs:{a:{hash,volumeMm3,bounds}, b:{...}}}` atau `{ok:false, code, error, errors, ...}`.
- `offsetPolygon(points, delta, opts)` → `{ok:true, op:"offset"|"inset", delta, points, summary:{vertices, areaMm2, perimeterMm, bounds, hash}, hash}` atau error terstruktur.
- `offsetMesh(mesh, delta, opts)` → `{ok:true, op, delta, mesh, summary, hash}` atau error terstruktur.

## 3. Algoritma & aturan gagal

### 3.1 Validasi input (fail-safe)

- Validasi via `validateLooseMesh`: issue struktural (`invalid-mesh`, `invalid-vertex`, `invalid-face`, `face-index-out-of-range`, `too-many-*`) → `code:"invalid-input"`.
- Open shell / non-manifold / tidak closed → `code:"not-closed"` dengan `issues` jujur; tidak ada crash.
- Solid valid tapi bukan kotak sejajar sumbu (mis. prisma segitiga) → `code:"unsupported-shape"`.
- Operasi tidak dikenal → `code:"invalid-operation"`; delta tidak finite → `code:"invalid-delta"`; polygon <3 titik/area nol → `code:"invalid-polygon"`; polygon non-cembung → `code:"unsupported-polygon"`; hasil offset runtuh → `code:"offset-collapsed"`; sel melebihi `maxCells` → `code:"too-many-cells"`; hasil boolean gagal topologi → `code:"healing-failed"`.

### 3.2 Boolean kotak sejajar sumbu (dekomposisi sel)

- Kedua mesh harus kotak sejajar sumbu: 8 vertex unik membentuk 8 sudut AABB, closed manifold.
- Koordinat X/Y/Z gabungan min/max kedua kotak (maks 4 nilai per sumbu → ≤27 sel); setiap sel diuji titik tengahnya: `union` = inA∨inB, `intersection` = inA∧inB, `difference` = inA∧¬inB.
- Sel terpilih → face batas (6 arah) hanya untuk sisi yang tetangganya tidak terpilih; vertex di-dedupe dengan key koordinat bulat 6 desimal; urutan sel/face deterministik.
- Hasil divalidasi + diheal via `repairLooseMesh`; harus closed manifold (kecuali hasil kosong). `empty:true` untuk intersection/difference kosong (`mesh {vertices:[],faces:[]}`, volume 0, hash `d485a11fd819` untuk summary).
- Volume/topologi dilaporkan dari `validateLooseMesh` hasil; `hash` 12 hex dari `{op, mesh}`.

**Perbaikan #159 (2027-01-02):** `meshBoolean` dan `offsetMesh` memanggil validasi/healing kernel dengan `weldToleranceMm = toleranceMm` (default 1e-6), bukan default kernel 1 mm. Dengan begitu dua kotak sejajar sumbu valid yang berjarak 0.5–1 mm (atau difference dengan sisa dinding 0.5–1 mm) tidak lagi salah ditolak `healing-failed`/`duplicate-vertex`; angka hasil lama tidak berubah.

### 3.3 Offset/inset 2D poligon cembung

- Normalisasi titik 2D finite (buang titik penutup ganda), pastikan area > 0, orientasi dipaksa CCW (input CW sama hasilnya).
- Cek cembung (cross ≥ -1e-6); selain itu `unsupported-polygon`.
- Tiap edge digeser sejauh `delta` sepanjang normal luar (`[dy,-dx]` untuk CCW); vertex baru = perpotongan garis offset edge sebelumnya dan edge berikutnya (miter). Delta positif = offset keluar, negatif = inset.
- Hasil harus area > `minAreaMm2`, edge > `toleranceMm`, tetap cembung; jika tidak → `offset-collapsed`.
- `hash` 12 hex dari `{op, delta, points}`.
- `delta` `null`/`undefined`/string kosong ditolak `invalid-delta` (tidak dikoersi menjadi 0).

### 3.4 Offset/inset 3D kotak sejajar sumbu

- Input harus kotak sejajar sumbu closed manifold (validasi sama); bounds diperluas `±delta`; jika ada dimensi ≤ `toleranceMm` → `offset-collapsed`.
- Mesh kotak dibangun ulang dengan urutan vertex/face `box()` (koordinat bulat 6 desimal), divalidasi kernel; `hash` 12 hex dari `{op, delta, mesh}`.

## 4. Angka acuan terkunci

| Kasus | Hasil |
|---|---|
| A = kotak 0..1000³ (hash `10de0109c859`); B = kotak x 500..1500 (hash `f588b06dea63`) | — |
| `union(A,B)` | cells 3, hash `ab867c257595`, 16 vertex/14 face, shells 1, closed+manifold, volume 1500000000 mm³ (1.5 m³), bounds `[0,0,0]–[1500,1000,1000]`, summary hash `0a61f0f17e47` |
| `difference(A,B)` | cells 1, hash `cac67c225504`, 8 vertex/6 face, volume 500000000 (0.5 m³), bounds `[0,0,0]–[500,1000,1000]`, summary hash `e1fa2e294a34` |
| `intersection(A,B)` | cells 1, hash `20ce23b81454`, 8 vertex/6 face, volume 500000000, bounds `[500,0,0]–[1000,1000,1000]`, summary hash `80eda6756fa2` |
| Komutatif | `union(B,A)` hash sama; `intersection(B,A)` hash sama; `difference(B,A)` volume 500000000, bounds `[1000,0,0]–[1500,1000,1000]` w 500 |
| Disjoint B2 x 2000..3000 | union hash `7c45a2cb8f73`, 2 shell, volume 2000000000 (2 m³), summary hash `898f2ed3da68`; intersection empty `hash 394f606abe98`, summary hash `d485a11fd819`, volume 0; difference(A,B2) hash `6aad77557c90`, volume 1000000000, summary hash `1817118193ba` |
| Nested C 200³ di 400..600 | difference cells 26, hash `9d3328459d28`, 2 shell (rongga), closed+manifold, volume 992000000 (0.992 m³), summary hash `565c232540a4`; intersection hash `3aedd8d5daeb`, volume 8000000 (0.008 m³), bounds 200³, summary hash `f6897dcba300`; union hash `83198a4e4226`, volume 1000000000, summary hash `a4539a581ca5` |
| `offsetPolygon` persegi 1000² +100 | points `[-100,-100]..[1100,1100]`, area 1440000 mm², perimeter 4800, hash `5799a42121ab` (input CW sama) |
| `offsetPolygon` persegi −100 / −500 | inset points `[100,100]..[900,900]`, area 640000, perimeter 3200, hash `e036b98716bf`; −500 → `offset-collapsed` |
| `offsetPolygon` rect 2000×1000 −100 | points `[100,100]..[1900,900]`, area 1440000, perimeter 5200, hash `f28597c49338` |
| `offsetPolygon` segitiga siku 1000 +100 | area 899705.627166, perimeter 4579.898987, hash `f9cec4f5358e` |
| `offsetMesh` A +100 | hash `c2788398aba7`, 8 vertex/6 face, closed, volume 1728000000 mm³ (1.728 m³), bounds `[-100,-100,-100]–[1100,1100,1100]`, summary hash `0641b0570c89` |
| `offsetMesh` A −100 / −500 | inset hash `beb5f4ff3d8d`, volume 512000000 (0.512 m³), bounds `[100,100,100]–[900,900,900]`, summary hash `d2f7e03bda4f`; −500 → `offset-collapsed` |
| Error terstruktur | invalid mesh → `invalid-input`; open shell/non-manifold → `not-closed`; prisma segitiga → `unsupported-shape`; op `xor` → `invalid-operation`; polygon cekung → `unsupported-polygon`; `maxCells:1` → `too-many-cells` |
| Perbaikan #159 (celah 0.5 mm) | union A + kotak x 1000.5..2000.5 → `ok true`, hash `eda84cc6f332`, 2 shell, volume 2000000000 mm³; difference A − kotak 999.5³ → `ok true`, closed, volume 500000 mm³; `delta: null` → `invalid-delta` |
| Healing & integrasi | hasil union valid (`validateLooseMesh` ok closed volume 1.5e9 hash `0a61f0f17e47`) dan `repairLooseMesh` ok hash sama; input tidak dimutasi; sebagai elemen mesh design graph → `designSummary.bounds` `[0,0,0]–[1500,1000,1000]`, `loose.meshes 1/closedMeshes 1/invalid 0`, `verifyDesign` ok tanpa warning |
| Determinisme lintas proses | proses Node baru: union `ab867c257595`, intersection `20ce23b81454`, nested difference `9d3328459d28`, polygon offset `5799a42121ab`, mesh offset `c2788398aba7` identik |

## 5. Verifikasi

- `node --test tests/geometry-boolean.test.js` → **5/5 pass** (2,1 dtk).
- `npm test` root → **291/291 pass, 0 fail, 0 skipped** (153,4 dtk).
- `git diff --check` bersih; tidak ada perubahan pada modul kernel/parametrik/design graph (hanya modul baru + docs + tes).
- **Perbaikan #159 (builder HOME-5, 2027-01-02, increment 5):** `tests/geometry-plumbing.test.js` 5/5 pass; union celah 0.5 mm hash `eda84cc6f332` (2 shell, 2 m³), difference sisa dinding 0.5 mm volume 500000, `offsetPolygon(points, null)` → `invalid-delta`; angka lama `ab867c257595` tetap. Issue #159 tetap dibuka sampai verifikasi reviewer.
- Verifikasi reviewer HOME-6 (2027-01-02 11:33 WIB / 04:33 UTC) di merge `4d69056`: tes fokus **5/5 pass** (2,7 dtk); root **291/291 pass, 0 fail, 0 skipped** (189,1 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`, `VERIFY_OK` (196,4 dtk). Probe independen cocok semua angka terkunci: defaults frozen/honesty 3/ops 3; union `ab867c257595` 16v/14f volume 1.5e9 summary `0a61f0f17e47`, difference `cac67c225504` 0.5e9, intersection `20ce23b81454` 0.5e9, komutatif union/intersection, disjoint union `7c45a2cb8f73` 2 shell 2e9, empty intersection `394f606abe98` summary `d485a11fd819`, nested difference `9d3328459d28` 64v/60f 2 shell 0.992e9, nested intersection `3aedd8d5daeb`, nested union `83198a4e4226`, overlap 3 sumbu volume 1.875e9/0.125e9/0.875e9, menempel (celah 0) union `31df96ffe463` 1 shell 2e9; offset polygon +100 `5799a42121ab` area 1440000 perimeter 4800, inset −100 `e036b98716bf` 640000, −500 `offset-collapsed`, rect inset `f28597c49338`, segitiga `f9cec4f5358e`, offsetMesh +100 `c2788398aba7` 1.728e9 summary `0641b0570c89`, inset −100 `beb5f4ff3d8d` 0.512e9, −500 collapsed; error invalid/open/non-manifold/prism/rotated/bad op/`maxCells` benar; input tidak dimutasi; healing `repairLooseMesh` hash sama `0a61f0f17e47`; design graph mesh union bounds 1500×1000×1000 loose `ebe6aae04462` verify ok 0 error/warning; determinisme lintas proses identik. **Temuan diverifikasi (issue #159, non-blocking):** union dua kotak sejajar sumbu dengan celah 0.5–1 mm dan difference dengan sisa dinding 0.5–1 mm gagal `healing-failed` `duplicate-vertex` karena `repairLooseMesh` memakai default `weldToleranceMm: 1` mm sementara boolean `toleranceMm: 1e-6`; celah 0 dan ≥1.001 mm lolos, workaround `{ weldToleranceMm: 1e-6 }` lolos (`eda84cc6f332`/`ddfaa6fa9d01`); `offsetPolygon(points, null)` dikoersi ke delta 0 (bukan `invalid-delta`).

## 6. Batas jujur & rencana berikutnya

- Boolean hanya **axis-aligned box** (tidak ada rotasi, polyhedron umum, NURBS/B-rep, atau CSG bersarang kompleks); hasil union/difference berbentuk sel-grid (vertex/face bisa lebih banyak dari kotak minimal — mis. union overlap 16 vertex/14 face, nested difference 64 vertex/60 face) tetapi tetap closed manifold tervalidasi.
- Offset 2D hanya poligon cembung (miter, tanpa arc/round join, tanpa self-intersection resolution umum); offset 3D hanya kotak sejajar sumbu.
- **Plumbing tersedia sejak increment 5 (2027-01-02):** tool `selm.boolean.mesh`/`selm.boolean.offset`, API `POST /api/geometry/boolean|offset`, kartu UI `#m5-kernel` (boolean mesh + offset mesh/polygon) — lihat [`geometry-kernel.md`](geometry-kernel.md) §7. Belum ada integrasi operator boolean ke solver definisi parametrik; meta clock `meta.createdAt/updatedAt` sudah deterministik (issue #152 selesai 2027-01-02: stamp konstan `1970-01-01T00:00:00.000Z`).
- Rencana berikutnya: generalisasi boolean/offset (backlog #163) dan integrasi ke solver/node; issue #152 selesai 2027-01-02 (stamp konstan, export JSON deterministik).
