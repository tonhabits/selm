# Viewer BCF viewpoints + pengukuran 3D lite di UI lokal — Spesifikasi & Kriteria

Status: **increment 1+2 implemented** (core + plumbing/UI + 5 tes, root 226/226; builder HOME-5, 2026-12-31; rilis `v1.39.0-deterministic` selesai (60 aset + 4/4 `.sha256` + smoke GUI `SMOKE_GUI_OK`)); sebelumnya increment 1 implemented (core + 5 tes; sisa increment 2 plumbing/UI + increment 3 rilis); sebelumnya spec siap implementasi ( gap P2 dari [`COMPETITORS.md`](COMPETITORS.md) §3 — xeokit SDK / That Open Company / Qonic; di atas [`bcf-lite.md`](bcf-lite.md) dan [`clash-detection.md`](clash-detection.md)). Target: **v1.39.0**, root test **221 → 226/226** (5 tes baru `tests/bcf-viewer-measure.test.js`); `deterministic` 62/62 dan cargo 17/17 tidak berubah. Belum ada kode implementasi di spec ini (docs-only).

## 1. Kondisi saat ini (terukur di `9dda016`)

- **BCF 2.1 lite** sudah ada: `src/core/bcf.js` — `BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign`, `bcfSummary`, `validateBcf`; export zip store-only, tanpa snapshot/import/komentar. `bcfViewpoint` saat ini selalu menulis kamera ortogonal tetap: `CameraViewPoint = center + [15000,15000,15000]`, `CameraDirection = [-1,-1,-1]`, `CameraUpVector = [0,0,1]`, `ViewToWorldScale = 1.0`, `AspectRatio = 1.7777778` — belum mengikuti sudut pandang pengguna.
- **Clash detection AABB** (`src/core/clash.js`): `findClashes`, `clashBoxes`, `clashSummary`, `clashToCSV`, `validateClash`; topik BCF dari clash + sheet review cleared.
- **UI 3D lokal** (`src/web/public/app.js`): `view3d = { canvas, ctx, solids, az: 0.8, el: 0.55, zoom: 1, auto, drag, paused, pickFaces }` — proyeksi 2D canvas (bukan WebGL), orbit drag az/el, zoom, picking face via `pickFaces`; 2D plan view terpisah. Belum ada penyimpanan viewpoint, playback kamera, atau pengukuran 3D.
- **Belum ada** modul viewpoint/measure, tool/API/CSV, atau kartu UI terkait.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan WebGL/Fragments viewer, bukan kamera perspektif (hanya ortogonal tanpa FOV), bukan snapshot PNG, bukan import BCF, bukan playback animasi/section plane, bukan pengukuran snap ke vertex/edge/arc presisi CAD (titik ukur = centroid face hasil pick atau center AABB elemen), bukan survey-grade, bukan penyimpanan ke IFC, bukan BCF API server. Kamera disimpan sebagai `az/el/zoom/target` lokal dan dipetakan ke `OrthogonalCamera` BCF; GUID viewpoint tetap turunan sha256 (`bcfGuid`) bukan GUID IFC. Semua batas ini wajib tampil di `VIEWPOINT_HONESTY_NOTES` + kartu UI.

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/viewpoint-measure.js`

Fungsi murni tanpa state/clock/`Math.random`, SHA-256 pure JS (pola `bcf.js`):

- `VIEWPOINT_DEFAULTS = { az: 0.8, el: 0.55, zoom: 1, maxMeasures: 200, precisionMm: 1, precisionDeg: 1, aspect: 1.7777778, cameraDistanceFactor: 2.5 }`; `VIEWPOINT_HONESTY_NOTES` (array 4 poin: proyeksi 2D canvas bukan WebGL; kamera ortogonal tanpa FOV/perspektif; titik ukur centroid face/center AABB tanpa snap vertex/edge; tanpa snapshot PNG/import BCF).
- `boundsCenter(design)` → center AABB semua elemen + radius (min 1 mm) untuk target kamera; `orbitCamera({ az, el, zoom, target, radius }, opts)` → `{ position:[x,y,z], direction:[dx,dy,dz], up:[0,0,1], scale, aspect, az, el, zoom, target }` dengan jarak `radius * 2.5 / zoom`, posisi = target + jarak × `[cos(el)cos(az), cos(el)sin(az), sin(el)]`, direction = -unit(posisi-target), up `[0,0,1]` (fallback `[0,1,0]` bila sejajar vertikal), `scale = 2 * radius / zoom` (mm), angka dibulatkan 6 desimal; `cameraToOrbit(camera)` kebalikannya (round-trip toleransi 1e-4).
- `viewpointFromDesign(design, { key, az, el, zoom, target, elements }, opts)` → `{ key, guid: bcfGuid(key), title, az, el, zoom, target, camera, elements, hash }` (hash 12 hex sha256 kanonik); `viewpointsSummary(viewpoints)` → `{ count, hash }`; `validateViewpoints(list)` → `{ ok, issues[] }` (guid unik, az/el/zoom finite, zoom > 0, elemen ada di desain).
- `bcfViewpointWithCamera(topic, camera, opts)` → XML `VisualizationInfo` dengan `<OrthogonalCamera>` dari `camera` (posisi/direction/up/scale/aspect) dan `<Components><Selection>` elemen topik; `parseBcfViewpoint(xml)` → `{ camera: { position, direction, up, scale, aspect }, elements[] }` via regex ketat; `bcfViewpoint` lama **tidak diubah perilakunya** (default tetap kamera tetap) agar tes BCF 5/5 tetap pass; `bcfFromDesign` menerima `opts.viewpoints` map `topic.key → camera` dan memakai `bcfViewpointWithCamera` bila ada.
- Pengukuran: `facePoint(solid, faceIndex)` → centroid face (rata-rata vertex face, mm); `measureDistance(a, b, opts)` → `{ kind:"distance", a, b, mm, m, formatted, hash }` (mm 1 desimal, format `"1234.5 mm (1.235 m)"`); `measureAngle(a, b, c, opts)` → `{ kind:"angle", a, b, c, deg, formatted, hash }` (sudut di titik b, derajat 1 desimal, rentang 0–180, `"90.0°"`); `measuresSummary(measures)` → `{ count, hash }`; `measuresToCSV(measures)` → header `kind,label,value,unit,formatted,hash`; `validateMeasures(measures)` → `{ ok, issues[] }` (maks 200, angka finite, kind valid).

### 3.2 Plumbing

- Tool (`src/agent/tools.js`): `selm.viewpoint.save` `{ key?, az?, el?, zoom?, target?, elements? }`, `selm.viewpoint.list`, `selm.viewpoint.apply` `{ key }`, `selm.measure.distance` `{ a:[x,y,z], b:[x,y,z], label? }`, `selm.measure.angle` `{ a, b, c, label? }`.
- API (`src/web/server.js`): `GET /api/viewpoints` → `{ ok, viewpoints, summary }`; `POST /api/viewpoints` `{ key?, az, el, zoom, target?, elements? }` (400 bila angka invalid); `DELETE /api/viewpoints/:key`; `GET /api/measures` + `POST /api/measures` `{ kind, points, label? }` + `DELETE /api/measures` (clear); `GET /api/export/measures.csv` → `text/csv` attachment `selm-measures.csv`; `GET /api/export/bcf` memakai kamera viewpoint tersimpan bila key cocok dengan topik clash/review.
- UI (`src/web/public/app.js` + `index.html`): kartu `#m5-viewer` di tab **Basis** (sebelah `#m5-bcf`) — tombol `#btn-vp-save` "Simpan viewpoint" (mengambil `view3d.az/el/zoom` + elemen terpilih), daftar `#vp-list` dengan tombol Terapkan/Hapus per viewpoint (playback mengatur `view3d.az/el/zoom` lalu `draw3D()`), mode ukur `#btn-measure-distance` / `#btn-measure-angle` (klik face 2×/3× di canvas 3D → tampilkan hasil + simpan), daftar `#measure-list`, tombol Clear, tautan CSV; catatan jujur `VIEWPOINT_HONESTY_NOTES`.
- `src/core/model-export.js`: tidak diubah (`MODEL_FORMATS` tetap 7). `docs/roadmap.md`, `docs/replace-all-matrix.md`, baris gap P2 di `docs/COMPETITORS.md` → ✅ saat rilis v1.39.0.

### 3.3 Tes `tests/bcf-viewer-measure.test.js` (5 tes)

1. **Determinisme kamera**: `orbitCamera` + `cameraToOrbit` round-trip untuk 3 sudut (`az 0.8/el 0.55`, `az 1.57/el 0.2`, `az -0.4/el 1.2`), toleransi 1e-4; dua panggilan `viewpointFromDesign` byte/hash identik; `bcfViewpointWithCamera` XML memuat posisi/direction/scale sesuai kamera.
2. **Parse + kompatibilitas BCF**: `parseBcfViewpoint(bcfViewpointWithCamera(...))` mengembalikan camera+elements sama; `bcfFromDesign` tanpa `viewpoints` byte identik dengan perilaku lama (tes BCF 5/5 tetap pass); dengan `viewpoints` kamera berubah sesuai map dan `validateBcf` ok.
3. **Pengukuran jarak**: `facePoint` pada solid kubus 1000 mm → centroid benar; `measureDistance([0,0,0],[3000,4000,0])` → `mm 5000`, `m 5`, formatted `"5000.0 mm (5.000 m)"`, hash 12 hex; simetri a↔b menghasilkan nilai sama (hash boleh sama bila kanonik urut titik).
4. **Pengukuran sudut + validasi**: `measureAngle([0,0,0],[1000,0,0],[1000,1000,0])` → `deg 90`, formatted `"90.0°"`; sudut segaris 180°, titik berimpit → `deg 0`/error terkendali; `validateMeasures` menolak NaN/kind salah/lebih dari 200; `measuresToCSV` header benar + baris stabil.
5. **Viewpoint + summary**: `viewpointFromDesign` dengan elemen tak ada → `validateViewpoints` issue; `viewpointsSummary` + `measuresSummary` hash stabil; `maxMeasures` memotong/`truncated`; desain kosong → `boundsCenter` fallback aman.

## 4. Kriteria penerimaan

- Root `npm test` **226/226 pass**; `deterministic` **62/62**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK**.
- `GET /api/viewpoints` 200 `{ok:true}`; `POST /api/viewpoints` valid → tersimpan, invalid → 400; playback UI mengubah `view3d` dan `draw3D()`; `GET /api/export/measures.csv` 200 `text/csv`; `GET /api/export/bcf` tetap zip valid dan memakai kamera tersimpan bila ada.
- `MODEL_FORMATS` tidak berubah; tes BCF 5/5 + clash 5/5 tetap pass; determinisme lintas proses (dua proses Node segar) untuk viewpoint + measure + CSV.
- Versi 1.39.0 di semua manifest + CHANGELOG root/deterministic + `docs/release-notes/v1.39.0.md`; rilis 60 aset + 4 `.sha256` + smoke arsip GUI.

## 5. Referensi kode

- BCF: `src/core/bcf.js` (`bcfViewpoint`, `bcfFromDesign`, `validateBcf`), `docs/bcf-lite.md` §3.
- Clash: `src/core/clash.js` (`findClashes`, `clashBoxes`), `docs/clash-detection.md` §3.
- UI 3D: `src/web/public/app.js` (`view3d`, `draw3D`, `draw3DCanvas`, `pickFaces`), `src/web/public/index.html` (`#m5-bcf`).
- Tes zip mini: `tests/step-3mf.test.js`; tes BCF: `tests/bcf-lite.test.js`.

## 6. Rencana increment (menuju v1.39.0)

1. **Increment 1** — `src/core/viewpoint-measure.js` + `tests/bcf-viewer-measure.test.js` 5/5 (root 221 → 226); belum ada UI/API.
2. **Increment 2** — tool + API + UI `#m5-viewer` + playback/measure di canvas + CSV; tes wiring.
3. **Increment 3** — bump 1.39.0 + docs rilis + rilis `v1.39.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI + bukti final.

## 7. Kalau ditunda

Tidak ada dependensi eksternal; seluruhnya pure JS lokal. Bila ditunda, gap P2 tetap terbuka dan BCF export tetap memakai kamera ortogonal tetap (tidak ada playback viewpoint/pengukuran di UI).


## 8. Bukti implementasi increment 1+2 (2026-12-31, terukur)

- **Modul**: `src/core/viewpoint-measure.js` (semua fungsi §3.1) + `src/core/bcf.js` export `sha256Hex`/`xmlEscape` + `opts.viewpoints` map `topic.key → camera`; tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`; API `GET/POST /api/viewpoints`, `DELETE /api/viewpoints/:key`, `GET/POST/DELETE /api/measures`, `GET /api/export/measures.csv`; UI kartu `#m5-viewer` (`#btn-vp-save`, `#btn-measure-distance`, `#btn-measure-angle`, `#btn-measure-clear`, `#link-measures-csv`, `#vp-list`, `#measure-list`).
- **Angka acuan (probe Node, demo house 10000×8000 bedrooms 2 bathrooms 1)**: `selm.viewpoint.save {az:0.8, el:0.55, zoom:1, elements:["wall_0001"]}` → key `vp_0001`, guid `1EDC556D-C9A5-D13F-0B5F-299FB1465482`, camera position `[14909.614313, 14203.320982, 10045.507662]`, direction `[-0.59396, -0.611564, -0.522687]`, scale `13347.190716`, hash `c5288f15b992`; summary `{count:1, hash:"ed5e8a6f67bb"}`. `measureDistance([0,0,0],[3000,4000,0])` → `5000.0 mm (5.000 m)` hash `1c393cb7e99c`; `measureAngle([0,0,0],[1000,0,0],[1000,1000,0])` → `90.0°` hash `d3348bc05aa2`; summary 2 ukur `{count:2, hash:"0e22d2ab7851"}`.
- **Tes**: `tests/bcf-viewer-measure.test.js` 5/5 (tes ke-5 diperluas wiring file UI/server/tools + runtime tool + HTTP probe endpoint: invalid 400, POST/GET/DELETE viewpoints, POST measures, CSV, DELETE measures, BCF export 200); root **226/226 pass** (147 dtk); `git diff --check` bersih.
- **Jujur**: UI diverifikasi lewat wiring file + runtime/HTTP, bukan e2e browser headless; increment 3 (bump/rilis v1.39.0) menyusul.
- **Increment 3a (2026-12-31)**: bump 1.39.0 + docs rilis merged PR #88 (`6442818`) — `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, root 226/226, deterministic 62/62; sisa increment 3b: tag + rilis `v1.39.0-deterministic` (60 aset + 4 `.sha256` + smoke GUI arsip).
