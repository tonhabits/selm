# Generator Great Rhombicosidodecahedron — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #16 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 11 `qNoQXF2dKBs`).
Pemilik implementasi: builder SELM (selm-su(2)). Disusun reviewer (SELM-2) dari kode aktual `main` `f96444b`.

## 1. Kondisi saat ini (terukur)

- Kernel solid eksak di `src/core/solids.js`: `solidFromVertices(vertices, faces)`, `box`, `orientedBox`, `prism`, `cylinder`, `cone`; dipakai elemen `solids[]` dengan vertex mm.
- `src/agent/tools.js`: belum ada tool polyhedron/Archimedean; `selm.asset.add` hanya aset furnitur.
- `docs/research/videos.md` baris 11: great rhombicosidodecahedron = truncated icosidodecahedron — 12 decagon + 20 hexagon + 30 square, 120 vertex, 180 edge.
- Belum ada generator, verifier topologi, atau test.

## 2. Matematika (terverifikasi reviewer)

Koordinat 120 vertex (semua permutasi genap + semua kombinasi tanda dari 5 keluarga, φ = (1+√5)/2):

```
(±1/φ, ±1/φ, ±(3+φ))
(±2/φ, ±φ, ±(1+2φ))
(±1/φ, ±φ², ±(−1+3φ))
(±(2φ−1), ±2, ±(2+φ))
(±φ, ±3, ±2φ)
```

Hasil verifikasi numerik reviewer (Node):

- 120 vertex unik; setiap vertex berderajat 3; 180 edge; panjang edge = `2/φ` pada koordinat mentah.
- Skala ke edge `a`: `s = a * φ / 2`.
- Circumradius: `R = a * √(31 + 12√5) / 2 ≈ 3,8023945 a` (cocok dengan `|p| * s`).
- Face count: 12 decagon (10 sisi) + 20 hexagon (6 sisi) + 30 square (4 sisi) = 62 face; Euler `V − E + F = 120 − 180 + 62 = 2`.

## 3. Spesifikasi implementasi (untuk SELM-3)

### 3.1 Modul `src/core/polyhedron.js`

Ekspor:

- `greatRhombicosidodecahedron({ edge = 1000, center = [0, 0, 0], rotateZ = 0 } = {})`:
  - Bangun 120 vertex dari 5 keluarga koordinat di atas (permutasi genap `[0,1,2]`, `[1,2,0]`, `[2,0,1]`; 8 kombinasi tanda; tanpa duplikat).
  - Skala `edge * φ / 2`, geser ke `center`, rotasi Z opsional (derajat).
  - Faces: ekstrak dari convex hull (incremental/gift-wrapping) lalu gabungkan segitiga koplanar menjadi face poligon (4/6/10 sisi) dengan winding konsisten (outward normal); urutkan vertex tiap face melingkar.
  - Kembalikan `{ vertices: [[x,y,z],...], faces: [[i,j,k,...],...], stats: { vertices: 120, edges: 180, faces: 62, faceSizes: { "4": 30, "6": 20, "10": 12 }, edgeLength, circumradius, volume, euler: 2 } }`.
  - `volume`: jumlah signed tetrahedra dari origin (positif, deterministik); `edgeLength`: hasil ukur min jarak pasangan vertex (≈ `edge`), bukan hanya input.
- `verifyArchimedeanSolid(solid, { edge })`: cek 120/180/62, distribusi face 30/20/12, semua edge ≈ `edge` (toleransi 1e-6 relatif), tiap vertex di 3 face, Euler 2, volume > 0; kembalikan `{ ok, errors: [] }`.

### 3.2 Tool & runtime (`src/agent/tools.js`, `src/agent/runtime.js`)

- Tool `selm.polyhedron.generate` (args `{ edge = 1000, center?, rotateZ?, addToDesign = false, material = "glass" }`):
  - Panggil generator + verifier; bila `addToDesign` true, tambahkan elemen `{ id, type: "asset", name: "Great rhombicosidodecahedron", layer: "A-POLYHEDRON", material, params: { edge, rotateZ }, solids: [solid] }` lewat helper `addElement`/`makeAsset` yang ada (jangan duplikasi struktur design graph), lalu `rebuildSchedule` + `verifyDesign`.
  - Kembalikan `{ ok, solid, stats, element? }` (solid penuh bila `addToDesign` false; bila true sertakan id elemen).
- Ekspor DXF 3DFACE dan SVG axon/plan harus tetap jalan untuk elemen baru (tidak perlu kode khusus bila struktur `solids` sama dengan box/prism).

### 3.3 Test (`tests/polyhedron.test.js`)

1. Unit: `greatRhombicosidodecahedron({ edge: 1000 })` → 120 vertex, 180 edge, 62 face, faceSizes `{4:30, 6:20, 10:12}`, Euler 2, semua edge 1000 ± 1e-6, circumradius ≈ 3802,5 ± 0,1.
2. Deterministik: dua panggilan dengan argumen sama menghasilkan JSON identik (hash sama).
3. `verifyArchimedeanSolid` menolak solid rusak (mis. hapus satu vertex/face → `ok: false`, errors non-kosong).
4. Tool: `selm.polyhedron.generate({ edge: 500 })` → ok, stats.vertices 120, edgeLength ≈ 500; `{ addToDesign: true }` → design memuat elemen `A-POLYHEDRON`, `verifyDesign` ok, schedule memuat elemen tersebut.
5. Regresi: root `npm test` 56/56 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [x] Test lulus semua (root 64/64, deterministic 56/56, cargo 17/17).
- [x] Tool `selm.polyhedron.generate({ edge: 1000 })` → stats 120/180/62, faceSizes `{4:30, 6:20, 10:12}`, edge 1000, circumradius 3802.3945, volume 206.8034×10⁹ mm³, Euler 2.
- [x] `addToDesign: true` → elemen `A-POLYHEDRON` ada di `/api/design` (dan ringkasan `/api/state`: `counts.asset 1`, `solids 1`, `report.ok`), `verifyDesign` ok, DXF export memuat 62 `3DFACE`.
- [x] Tidak ada klaim "Archimedean" tanpa verifier topologi; angka face/edge/vertex terukur.
- [x] `docs/replace-all-matrix.md` baris #16 + tabel fitur video 11 diperbarui dengan bukti terukur.

## 5. Bukti implementasi

- `src/core/polyhedron.js`: `greatRhombicosidodecahedron({ edge, center, rotateZ })` (hull bidang pendukung dari 5 keluarga koordinat, face poligon 4/6/10 sisi winding outward, stats terukur) dan `verifyArchimedeanSolid(solid, { edge })` (120/180/62, distribusi 30/20/12, panjang edge ±1e-6 relatif, tiap vertex 3 face, Euler 2, volume > 0).
- Catatan numerik: circumradius eksak `√(31+12√5)/2 = 3.8023945` × edge (spec menulis 3,8025 — pembulatan; terukur 3802.3945 untuk edge 1000). Volume eksak `95 + 50√5 ≈ 206.8034` × edge³ (terukur 206.8034×10⁹ mm³ untuk edge 1000).
- `src/agent/tools.js`: tool `selm.polyhedron.generate` (`edge`, `center`, `rotateZ`, `addToDesign`, `material`); `addToDesign` menambah elemen `{ type: "asset", name: "Great rhombicosidodecahedron", layer: "A-POLYHEDRON", material, params: { kind: "polyhedron", edge, center, rotateZ, stats }, solids: [solid] }` via `addElement`, lalu `rebuildSchedule()` + `verifyDesign()`; `rebuildElementGeometry` mengenali `params.kind === "polyhedron"` agar update parameter meregenerasi solid.
- Test: `tests/polyhedron.test.js` 4/4 (metrik + determinisme hash + penolakan solid rusak + tool/design/schedule/DXF/web). Root `npm test` 64/64 pass.
