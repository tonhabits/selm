# First-Person Walkthrough di JS — Spesifikasi

Status: **diimplementasikan (1.20.0)** — gap #9 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; walkthrough first-person sudah ada di **Rust** (native `selm-gui`), di **JS** baru ada orbit 3D + `selm.animate.generate` (AIA HTML camera-orbit), belum ada kamera orang pertama di browser.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `ea8a2bd`.

## 1. Kondisi saat ini (terukur di `ea8a2bd`)

- 5D Model JS (`src/web/public/app.js`) menggambar orbit 3D canvas + picking; `src/core/render.js` hanya punya `renderPlanSVG` (2D) + `animationHTML` (kamera orbit deterministik), **tidak** ada kamera orang pertama.
- Geometri sudah lengkap untuk raycast 2D dari lantai: setiap elemen `wall` punya `params.start`/`end` (centerline mm), `thickness`, `height`, `openings[]` (`{kind:"door"|"window", offset, width, height, sill}`), dan `solids`. Elemen `floor` punya `params.polygon` (`[x,y]` mm); `label` punya `params.x/y/text/room`.
- `selm.house.layout` (10000×8000, bedrooms 2) sebagai desain uji — angka terukur reviewer:
  - 27 elemen (17 `wall` / 5 `floor` / 5 `label`), 42 solids, 504 triangle; bounds `min [-75,-75,-150]`, `max [10075,8075,2800]` → 10150×8150×2950 mm.
  - Bukaan: **8** = 4 `door` + 4 `window` (tersebar di 17 wall).
  - Ruang (dari `floor.params.polygon`): living 26.912 m² @ (2900,2320) · kitchen 19.488 @ (2900,6320) · bedroom_1 13.776 @ (7900,1640) · bedroom_2 13.776 @ (7900,4920) · bathroom_1 6.048 @ (7900,7280).
- Belum ada modul walkthrough JS, tool, API, HTML export, maupun kartu UI.

## 2. Desain: raycaster 2D → kamera orang pertama (tanpa WebGL, tanpa dependency)

Kamera orang pertama klasik (raycasting ala Wolfenstein/Doom) di atas bidang lantai 2D: segmen dinding dari footprint wall, satu ray per kolom layar, tinggi dinding dari `params.height`. Semua deterministik, tanpa dependency baru (`package.json` tetap nol dependency), tanpa URL eksternal di HTML.

### 2.1 Konstanta (ekspor `WALK_DEFAULTS`)

| Konstanta | Nilai | Arti |
| --- | ---: | --- |
| `EYE_HEIGHT_MM` | 1650 | tinggi mata kamera |
| `RADIUS_MM` | 220 | radius tabrakan pemain (ball sliding terhadap segmen) |
| `MOVE_SPEED_MM_PER_SEC` | 1400 | kecepatan maju/mundur (strafe 0,8×) |
| `TURN_DEG_PER_SEC` | 90 | kecepatan putar keyboard (panah kiri/kanan) |
| `FOV_DEG` | 66 | field of view horizontal |
| `RAY_COUNT` | 120 | jumlah kolom ray untuk `castRays` (deterministik, bukan per-pixel) |
| `MAX_DIST_MM` | 12000 | jarak pandang maksimum |

### 2.2 Pembentukan segmen collider (deterministik)

Untuk setiap elemen `wall`:

1. Centerline `start → end`, panjang `L`, `dir`, `perp`; dua sisi pada offset `±thickness/2`.
2. Setiap sisi dipotong oleh bukaan: interval `[offset, offset+width]` per opening (`offset` diukur dari `start` sepanjang centerline).
3. Potongan menghasilkan segmen dengan `kind`: `"wall"` (solid), `"door"` (bukaan pintu, **tidak** memblokir gerak saat pintu dibuka), `"window"` (memblokir gerak, tapi digambar semi-transparan).
4. Segmen < 1 mm diabaikan.

Hasil pada demo house: **66 segmen** = 50 `wall` + 8 `door` + 8 `window` (2 sisi × 17 wall, dipotong 8 bukaan; tiap bukaan muncul di kedua sisi).

### 2.3 Spawn & yaw

- `spawn` = centroid polygon ruang **terluas** (living → **2900, 2320**), `z = 0`, `yawDeg = 0` (`+X`), ditulis juga sebagai `spawn: {x, y, z, yawDeg}`.
- Ruang terdeteksi otomatis dari `floor.params.polygon` (point-in-polygon ray-casting standar); nama ruang dari elemen `label` dengan titik di dalam polygon (`living`, `kitchen`, `bedroom_1`, `bedroom_2`, `bathroom_1`).

### 2.4 Raycast (ekspor `castRay` / `castRays`)

Ray dari `(x, y)` arah `yawDeg`, hanya segmen dengan `t > 0.5`. Nilai acuan terukur di `ea8a2bd` (spawn 2900,2320, `maxDist 12000`):

| yaw | jarak (mm) | kind |
| ---: | ---: | --- |
| 0° | **2825** | wall |
| 90° | **2245** | door |
| 180° | **2825** | window |
| 270° | **2245** | wall |

Sapuan 12 arah (0°..330° langkah 30°) → `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`.
Jarak terdekat dipakai untuk HUD (kolom depth + dinding proyeksi); `castRays(walk, pose, { rayCount })` mengembalikan array `{ angleDeg, dist, kind }` dengan panjang `rayCount`.

### 2.5 Navigasi & pintu

- WASD/arrow: maju/mundur/strafe dengan sliding collision (clamp posisi supaya jarak ke segmen collider ≥ `RADIUS_MM`); mouse-drag / pointer lock untuk yaw; sentuh: drag kiri = lihat, tombol kanan-bawah = gerak.
- `E`/Spasi: toggle pintu terdekat (< 900 mm) → segmen `door` penyusunnya berubah `solid: false` → pintu bisa dilewati.
- `autoTour`: daftar waypoint deterministik `[spawn → pusat ruang terluas berikutnya → pintu terdekat …]` maksimal 8 titik, diinterpolasi lurus; tombol **Auto tour** mematikan kontrol manual sementara.

### 2.6 Render HTML mandiri (`walkthroughToHTML(walk)`)

- Satu file HTML, `<canvas>` + JS inline (±10 KB), CSS inline, **tanpa URL eksternal**, tanpa library; `<script>` tidak memuat data user tanpa di-escape.
- Layer: langit/lantai gradien, kolom dinding (painter's order, warna per `kind`: wall `#9a9a9a`, window `rgba(...)`, door `#b5651d`), HUD (koordinat x/y, yaw, ruang aktif, jarak dinding terdekat, FPS-independen `dt` clamp), minimap 2D (segmen + pemain + jejak), crosshair.
- Tombol di halaman: Reset, Auto tour, pintu (E), dan teks bantuan kontrol.

## 3. Ekspor modul (`src/core/walkthrough.js`)

- `WALK_DEFAULTS` (`EYE_HEIGHT_MM`, `RADIUS_MM`, `MOVE_SPEED_MM_PER_SEC`, `TURN_DEG_PER_SEC`, `FOV_DEG`, `RAY_COUNT`, `MAX_DIST_MM`).
- `walkSegments(design)` → `[{ x1, y1, x2, y2, kind: "wall"|"door"|"window", height, wallId, solid }]` (urutan stabil mengikuti urutan elemen + urutan bukaan).
- `walkRooms(design)` → `[{ id, name, polygon, areaM2, centroid }]` — dari elemen `type: "floor"`, nama dari `label` di dalam polygon.
- `buildWalkthrough(design, opts)` → `{ ok, spawn:{x,y,z,yawDeg}, bounds:{min,max}, segments, segmentCounts:{wall,door,window}, rooms, doors, autoTour, hash }`; `hash` = sha256 12 hex atas JSON segmen + spawn (deterministik); desain tanpa elemen `wall` → `{ ok:false, error:"No walls in design" }` (tanpa throw).
- `castRay(walk, { x, y, yawDeg }, maxDistMm?)` → `{ dist, kind }` (atau `{ dist: null, kind: null }`).
- `castRays(walk, pose, { rayCount = RAY_COUNT } = {})` → `[{ angleDeg, dist, kind }]`.
- `roomAt(walk, x, y)` → nama ruang atau `null`.
- `walkthroughToHTML(walk)` → string HTML mandiri (lihat §2.6).
- Tool `selm.walkthrough.build` (arg `addToDesign` tidak dipakai; mengembalikan `ok`, `segmentCounts`, `spawn`, `hash`, `path` artifact `walkthrough.html`) dan `selm.walkthrough.cast` (arg `x`, `y`, `yawDeg`, `rayCount` opsional → hasil `castRay`/`castRays`).

## 4. Tool, API, UI

### 4.1 API (`src/web/server.js`)

- `GET /api/walkthrough` → `{ ok, spawn, segmentCounts, rooms, doors, hash, bounds }`; desain tanpa wall → **400** `{ ok:false, error:"No walls in design" }`.
- `GET /api/export/walkthrough.html` → `text/html`, attachment **`selm-walkthrough.html`**.
- `GET /api/walkthrough/cast?x=&y=&yaw=&rays=` → `{ ok, hit:{dist,kind}, rays:[...] }`; arg bukan angka → **400**.

### 4.2 UI (tab Basis)

- Kartu **Walkthrough (JS)** (`#m5-walk`) berisi tombol `#btn-walk-build`, link `#link-walk-html`, ringkasan `#walk-summary` (spawn, jumlah segmen wall/door/window, jumlah pintu, jumlah ruang), dan catatan kejujuran di kartu.
- Aksi klik `#btn-walk-build` memanggil `GET /api/walkthrough` lalu menampilkan ringkasan; link HTML membuka file export.

### 4.3 Test `tests/walkthrough.test.js` (≥ 5 tes)

1. `walkSegments` pada demo house → **66** segmen = 50 wall + 8 door + 8 window; tiap bukaan hadir di kedua sisi dindingnya.
2. `walkRooms` → 5 ruang bernama living/kitchen/bedroom_1/bedroom_2/bathroom_1 dengan area 26.91 / 19.49 / 13.78 / 13.78 / 6.05 m² (toleransi 0.01) dan centroid seperti §1.
3. `buildWalkthrough` → spawn **2900, 2320** (ruang terluas), `doors` 4, `hash` 12 hex dan deterministik (dua panggilan → hash sama).
4. `castRay` pada spawn → yaw 0° 2825 wall, 90° 2245 door, 180° 2825 window, 270° 2245 wall; `castRays` 12 arah → deret `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`.
5. `walkthroughToHTML` → ada `<canvas`, `WASD`, `auto tour`/`Auto tour`, minimap, HUD, **0** `http://`/`https://` eksternal; desain `{elements:[]}` → `{ ok:false, error:"No walls in design" }`.
6. API: `GET /api/walkthrough` 200 + `GET /api/walkthrough/cast?x=abc` **400** + `GET /api/export/walkthrough.html` attachment `selm-walkthrough.html`.

Target root `npm test`: **120 → 125/125**; root kini **125/125** (5 tes `tests/walkthrough.test.js`).

## 5. Kriteria penerimaan

- [x] `src/core/walkthrough.js` ada dengan ekspor §3; `package.json` tetap tanpa dependency.
- [x] Tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `GET /api/walkthrough/cast` + `GET /api/export/walkthrough.html`, kartu `#m5-walk` di tab Basis.
- [x] `tests/walkthrough.test.js` ≥ 5 tes lulus; root `npm test` hijau; `deterministic/npm test` 56/56 dan `cargo test --workspace` 17/17 tidak berubah.
- [x] PR menyertakan: entri `CHANGELOG.md` root (+ `deterministic/CHANGELOG.md` bila versi naik), `docs/release-notes/vX.Y.Z.md`, bump versi konsisten (package.json, Cargo.toml, MCP/CLI/web/recovery, GUI About, `launcher/manifest.json`), `docs/walkthrough-js.md` status → "diimplementasikan (x.y.z)" + centang, baris #9 di `docs/replace-all-matrix.md` (⚠️ → ✅) + `docs/reference-parity.md` + `docs/roadmap.md`; tag + rilis `vX.Y.0-deterministic` + arsip Linux/Windows pada hari yang sama (aturan owner 2026-12-29 16:05 UTC).
- [x] Hal yang **tidak** diklaim: bukan WebGL/PBR path tracer (itu jalur Rust), tanpa tekstur PBR, tanpa collision 3D (tangga/lantai atas), tanpa render bayangan; tinggi mata dan tinggi dinding saja.

## 6. Catatan implementasi yang disarankan (dari `main` `ea8a2bd`)

- Reuse: pola escape HTML + CSV dari `src/core/share.js`; pola route/state dari `src/core/flood.js` + `src/web/server.js`; `renderPlanSVG` (`src/core/render.js`) bila ingin thumbnail minimap di HTML; `WALK_DEFAULTS` sejajar pola `CRITIC_THRESHOLDS`/`DEFAULT_FLOOD_INPUTS`.
- Pembagian segmen dinding: hitung titik potong `start + dir*t + perp*(±thickness/2)` dengan `t` dalam mm sepanjang centerline — jangan pakai sudut solid (solid bisa miring 45° dan terduplikasi).
- Collision: sliding per-axis (coba X lalu Y) dengan clamp `dist(point, segmen) >= RADIUS_MM`; jangan refleksi vektor (bisa nyangkut di sudut).
- `castRay`/`castRays` memeriksa **semua** segmen (termasuk `door` dengan `solid: false`) supaya angka acuan §2.4 cocok: yaw 90° dari spawn → 2245 `door`, sweep 12 arah → `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`. Flag `solid: false` hanya dipakai untuk collision gerak (pintu bisa dilewati setelah dibuka), bukan untuk raycast/HUD; `kind` tetap dikirim agar pintu/jendela digambar berbeda.
- Canvas loop pakai `requestAnimationFrame` dengan `dt` di-clamp 50 ms; tidak ada state global yang tumbuh (minimap jejak dibatasi 200 titik).

## 7. Verifikasi angka acuan (reviewer HOME-6, `966ab44`)

Diukur ulang di runtime segar (`selm.house.layout` 10000×8000 bedrooms 2): 27 elemen (17 wall/5 floor/5 label), 42 solids, 504 triangle, bounds min [-75,-75,-150] / max [10075,8075,2800] → 10150×8150×2950; ruang & centroid persis (living 26.912 @ 2900,2320; kitchen 19.488 @ 2900,6320; bedroom_1 13.776 @ 7900,1640; bedroom_2 13.776 @ 7900,4920; bathroom_1 6.048 @ 7900,7280); 66 segmen = 50 wall + 8 door + 8 window; spawn 2900,2320; castRay 0° 2825 wall / 90° 2245 door / 180° 2825 window / 270° 2245 wall; sweep 12 arah cocok persis. Catatan §6 dikoreksi reviewer: raycast memeriksa semua segmen termasuk `door` (`solid: false` hanya untuk collision gerak).

## Bukti implementasi (1.20.0)

- **Modul** `src/core/walkthrough.js`: `WALK_DEFAULTS` (EYE_HEIGHT_MM 1650, RADIUS_MM 220, MOVE_SPEED_MM_PER_SEC 1400, TURN_DEG_PER_SEC 90, FOV_DEG 66, RAY_COUNT 120, MAX_DIST_MM 12000), `walkSegments` (66 segmen = 50 wall + 8 door + 8 window; tiap bukaan di kedua sisi dinding; door `solid:false` hanya untuk collision gerak), `walkRooms` (living 26.91 @ 2900,2320; kitchen 19.49 @ 2900,6320; bedroom_1 13.78 @ 7900,1640; bedroom_2 13.78 @ 7900,4920; bathroom_1 6.05 @ 7900,7280), `buildWalkthrough` (spawn 2900,2320, doors 4, bounds min [-75,-75,0] / max [10075,8075,2800], autoTour ≤ 8 titik, hash sha256 12 hex deterministik; `{elements:[]}` → `{ok:false, error:"No walls in design"}`), `castRay` (spawn yaw 0° 2825 wall / 90° 2245 door / 180° 2825 window / 270° 2245 wall; memeriksa semua segmen termasuk door), `castRays` (sweep 12 arah `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`; default 120 ray), `roomAt`, `walkthroughToHTML` (canvas + WASD/panah + mouse-drag + E pintu + Auto tour + Reset + minimap + HUD + crosshair, tanpa URL eksternal/`<script src`), `WALK_HONESTY_NOTES`.
- **Tool/API/UI**: `selm.walkthrough.build` (artifact `walkthrough.html`), `selm.walkthrough.cast` (arg `x`, `y`, `yawDeg`, `rayCount?`); `GET /api/walkthrough` (200; tanpa wall → 400 `{ok:false,error:"No walls in design"}`), `GET /api/walkthrough/cast` (arg numerik; `x=abc` → 400), `GET /api/export/walkthrough.html` (attachment `selm-walkthrough.html`); kartu **Walkthrough (JS)** (`#m5-walk`, `#btn-walk-build`, `#link-walk-html`, `#walk-summary`) di tab Basis.
- **Test**: `tests/walkthrough.test.js` 5/5; root `npm test` **125/125**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: raycaster 2D kamera orang pertama di browser (tanpa WebGL), bukan path tracer PBR; tanpa tekstur/bayangan/collision 3D (tangga/lantai atas); hanya tinggi mata + tinggi dinding.

- **Verifikasi independen reviewer HOME-6 (`b051531`, PR #29)**: probe runtime segar + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` mereproduksi semua angka — `walkSegments` **66 segmen** = 50 wall + 8 door + 8 window (8 door `solid:false`), `walkRooms` living 26.91@2900,2320 · kitchen 19.49@2900,6320 · bedroom_1 13.78@7900,1640 · bedroom_2 13.78@7900,4920 · bathroom_1 6.05@7900,7280, spawn **2900,2320**, doors 4, bounds min [-75,-75,0] / max [10075,8075,2800], autoTour 8; `castRay` yaw 0/90/180/270 → **2825 wall / 2245 door / 2825 window / 2245 wall**; sweep 12 arah (0..330 step 30) → `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`; default 120 ray tengah 2825; `buildWalkthrough` dua panggilan → hash identik (12 hex; catatan: hash memuat `wallId` sehingga antar runtime segar dengan id baru nilainya berbeda — deterministik per desain); HTML 23.792 B, 0 URL eksternal, tanpa `<script src>`, ada canvas/WASD/minimap; `{elements:[]}` → `{ok:false, error:"No walls in design"}`. Live API (data dir bersih `:4686`): `/api/walkthrough` 200 (segmentCounts 50/8/8, spawn 2900,2320, doors 4), desain kosong → 400 `No walls in design`, `/api/walkthrough/cast?x=2900&y=2320&yawDeg=90` → 2245 door, `x=abc` → 400; `/api/export/walkthrough.html` attachment `selm-walkthrough.html` (23.807 B, 0 URL eksternal); UI memuat `#m5-walk`, `#btn-walk-build`, `#link-walk-html`, `#walk-summary`. Root `npm test` **125/125**, deterministic 56/56, cargo 17/17, CLI 1.20.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.20.0`); rilis `v1.20.0-deterministic` 55 aset (workflow `52648830245` success; Linux tar.gz 7.369.662 B, zip 6.796.344 B, glibc max 2.35, `selm-rs`/`bin/selm` 1.20.0, zip 9 entri `/`); versi 1.20.0 konsisten di package.json/Cargo.toml/MCP/CLI/web/recovery/GUI/manifest/launcher-docs, CHANGELOG root+deterministic, `docs/release-notes/v1.20.0.md`, matrix #9 ✅, reference-parity.
