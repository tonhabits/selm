# Data Viz Deterministik (Remotion-style) di JS — Spesifikasi

Status: **diimplementasikan (1.22.0)** — gap #17 di [`replace-all-matrix.md`](replace-all-matrix.md) (video 9 `T7DA5wbz08w` — Remotion data viz); di JS baru ada `selm.animate.generate` (AIA HTML kamera orbit) + SVG chart statis (Gantt, cash flow, EVM), belum ada **generator data viz berbasis timeline** (scene + frame + play).
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `9ad2f5a`.

## 1. Kondisi saat ini (terukur di `9ad2f5a`)

- `src/core/render.js` punya `renderPlanSVG` + `animationHTML` (kamera orbit); grafik Gantt/cash flow/EVM ada sebagai SVG statis di `src/web/public/app.js` dan modul `cashflow.js` / `earned-value.js`.
- **Belum ada** modul data viz: tidak ada timeline scene→frame, tidak ada fungsi `vizToSVG`/`vizToHTML`, tidak ada route `GET /api/viz`, tidak ada kartu UI.
- Data sumber sudah deterministik di `schedule` dari `rt.ensureSchedule()` — angka terukur reviewer (`selm.house.layout` 10000×8000 bedrooms 2, startDate **2026-01-05**, durationDays **120**, endDate **2026-05-05**, totalCost **48.913.200**):
  - **27 elemen**, `costByPhase` = `{sitework: 18.000.000, structure: 30.913.200, envelope: 0, fitout: 0}`; jumlah elemen per fase **5 / 17 / 0 / 5** (`costByType` floor 18.000.000 / wall 30.913.200 / label 0).
  - `phases` (fraksi durasi × 120 hari) → sitework `0–24`, structure `18–66`, envelope `60–96`, fitout `90–120`; warna `#8b9bb0` / `#d29922` / `#4cc2ff` / `#3fb950`.
  - `buildCashFlow(schedule)` → `daily` **121** angka, `cumulative` **121** angka, `buckets` 12, `points` 13. Puncak harian **1.433.700** di hari **11**; hari berbiaya > 0: **64**.
  - `cumulative` tiap 10 hari: `0, 11.220.300, 18.152.614, 24.531.223, 34.440.171, 43.294.320, 48.403.440, 48.913.200, …` (flat mulai hari 70), `pct` 0.2294 / 0.3711 / 0.5015 / 0.7041 / 0.8851 / 0.9896 / 1.
  - `buildEarnedValue(schedule, {day, baseline: null})`: hari 0 → pv=ev=ac **0**; hari 30 → **24.531.223**; hari 60 → **48.403.440**; hari 90 dan 120 → **48.913.200**; `spi` = `cpi` = **1** di semua hari > 0.

## 2. Desain: timeline scene → frame, render SVG per frame (tanpa dependency, tanpa video encoding)

Satu "film" deterministik = `N` scene × `SCENE_SECONDS` × `FPS` frame. Setiap frame adalah **SVG mandiri** yang bisa dirender server-side (tanpa browser); HTML export memutar frame di browser dengan JS inline. Tidak ada encoder MP4, tidak ada dependency baru (`package.json` tetap nol dependency), tanpa URL eksternal.

### 2.1 Konstanta (ekspor `VIZ_DEFAULTS`)

| Konstanta | Nilai | Arti |
| --- | ---: | --- |
| `FPS` | 30 | frame per detik (nominal, tanpa render real-time) |
| `SCENE_SECONDS` | 4 | durasi satu scene |
| `WIDTH` | 1280 | lebar SVG frame |
| `HEIGHT` | 720 | tinggi SVG frame |
| `MARGIN` | 64 | padding dalam SVG |
| `SAMPLE_DAYS` | 10 | jarak sampel kurva spend (0..durationDays) |
| `EVM_DAYS` | `[0, 30, 60, 90, 120]` | titik EVM yang diplot |

### 2.2 Scene (ekspor `VIZ_SCENES`)

| # | id | Judul | Isi frame |
| ---: | --- | --- | --- |
| 0 | `phases` | Cost by phase | 4 bar fase (sitework / structure / envelope / fitout): biaya + jumlah elemen + rentang hari, bar tumbuh dari 0 ke nilai penuh mengikuti progres frame |
| 1 | `spend` | Cumulative spend | kurva kumulatif 13 titik (hari 0..120 langkah 10) + bar harian 121 hari; garis bergerak mengikuti hari `t = round(frame/SCENE_FRAMES × durationDays)` |
| 2 | `evm` | PV / EV / AC | 3 garis PV/EV/AC di 5 titik `EVM_DAYS`, plus `spi`/`cpi` di kanan atas |

Total: **3 scene × 4 s × 30 fps = 360 frame** (`sceneFrames` = 120 per scene).

### 2.3 Aturan determinisme

- Tidak ada `Date.now()`, tidak ada `Math.random()`, tidak ada nilai floating dari lingkungan; semua angka dari `schedule` + `buildCashFlow` + `buildEarnedValue`.
- `hash` = sha256 **12 hex** atas JSON `{series}` stabil-kunci — dua panggilan pada runtime identik menghasilkan hash sama.
- Warna fase diambil dari `schedule.phases[].color`; warna PV/EV/AC tetap `#4cc2ff` / `#3fb950` / `#d29922`.
- Angka uang diformat `Rp` dengan pemisah ribuan titik (pola `fmtIdr` yang sudah ada di `src/core/bid.js`), tanpa desimal.

## 3. Ekspor modul (`src/core/data-viz.js`)

- `VIZ_DEFAULTS`, `VIZ_SCENES` (lihat §2.1/§2.2).
- `vizSeries(schedule, { cashflow = buildCashFlow(schedule), earnedValue } = {})` →
  ```
  {
    durationDays, startDate, endDate, totalCost,
    days: [0..durationDays],                 // 121 angka
    daily: [...], cumulative: [...],         // 121 angka, dari buildCashFlow
    spend: [{ day, date, cost, pct }],       // 13 titik (langkah SAMPLE_DAYS)
    phases: [{ id, name, color, count, cost, startDay, endDay }],   // 4 baris
    evm: [{ day, pv, ev, ac, spi, cpi }],    // 5 titik EVM_DAYS
    peak: { day, cost }                      // { day: 11, cost: 1433700 } pada demo house
  }
  ```
- `buildDataViz(schedule, opts)` → `{ ok, meta:{ startDate, endDate, durationDays, totalCost, hash }, timeline:{ fps, sceneSeconds, totalSeconds: 12, frames: 360, sceneFrames: 120, scenes:[{ id, title, startFrame, endFrame }] }, series }`; `schedule` tanpa elemen → `{ ok:false, error:"No schedule elements" }` (tanpa throw).
- `vizFrame(viz, frame)` → `{ scene, localFrame, t }` (peta frame → scene + hari).
- `vizToSVG(viz, { frame = 0 } = {})` → string SVG mandiri `width=1280 height=720 viewBox="0 0 1280 720"` dengan `data-scene="phases|spend|evm"` dan `data-frame="N"`; teks user di-escape.
- `vizToHTML(viz)` → satu file HTML mandiri: `<svg` host + JS inline (play/pause, slider frame 0..359, tab 3 scene, label hari/tanggal, `@media print` menumpuk 3 frame kunci), **tanpa URL eksternal**.
- `vizToJSON(viz)` → objek/`JSON.stringify` siap kirim (tanpa HTML).
- Tool `selm.viz.build` (arg opsional `frame`) → `{ ok, hash, frames, scenes, path: "data-viz.html" }` (artifact) dan `selm.viz.frame` (arg `frame` wajib angka → hasil `vizToSVG`).

## 4. Tool, API, UI

### 4.1 API (`src/web/server.js`)

- `GET /api/viz` → 200 `{ ok, meta, timeline, series }`; schedule tanpa elemen → **400** `{ ok:false, error:"No schedule elements" }`.
- `GET /api/viz/frame?frame=N` → `image/svg+xml` (`Content-Type: image/svg+xml; charset=utf-8`); `frame` bukan angka atau di luar **0..359** → **400**.
- `GET /api/export/viz.html` → `text/html`, attachment **`selm-data-viz.html`**.
- `GET /api/export/viz.svg` (default `frame=0`) → `image/svg+xml`, attachment **`selm-data-viz-frame-0.svg`**.

### 4.2 UI (tab Basis)

- Kartu **Data viz** (`#m5-viz`) berisi `#btn-viz-build`, `#link-viz-html`, `#viz-frame` (host SVG), `#viz-frame-slider` (0..359), `#viz-summary` (scene count, frames, hash, total biaya), dan catatan kejujuran di kartu.
- `#btn-viz-build` memanggil `GET /api/viz` lalu `GET /api/viz/frame?frame=<slider>`; slider menggambar ulang frame tanpa reload halaman.

### 4.3 Test `tests/data-viz.test.js` (≥ 5 tes)

1. `vizSeries` pada demo house → `phases` 4 baris dengan `count` 5 / 17 / 0 / 5, `cost` 18.000.000 / 30.913.200 / 0 / 0, `startDay`–`endDay` 0–24 / 18–66 / 60–96 / 90–120; `spend` **13** titik dan `spend[6].cost === 48.403.440` (hari 60), `spend[7].cost === 48.913.200` (hari 70); `evm` **5** titik dengan hari 30 → 24.531.223, hari 60 → 48.403.440, hari 90 → 48.913.200, `spi`/`cpi` 1; `peak` = `{ day: 11, cost: 1433700 }`; `daily.length === 121`.
2. `buildDataViz` → `timeline.frames` **360**, `sceneFrames` 120, `totalSeconds` 12, 3 scene (`phases` 0–119, `spend` 120–239, `evm` 240–359), `hash` 12 hex dan deterministik (dua panggilan → hash sama); `{elements:[]}` → `{ ok:false, error:"No schedule elements" }`.
3. `vizFrame` → frame 0 → `{scene:"phases", localFrame:0, t:0}`; 119 → `phases`; 120 → `spend`; 239 → `spend`; 240 → `evm`; 359 → `evm`.
4. `vizToSVG` → `viewBox="0 0 1280 720"`, `data-scene`, 4 bar fase di scene `phases` (18.000.000/30.913.200/0/0 ditulis sebagai teks `Rp`), `0` `http://`/`https://`; frame 180 (scene `spend`) memuat 13 titik kurva.
5. `vizToHTML` → ada `<svg`, `play`/`pause`, slider, `@media print`, **0** URL eksternal.
6. API: `GET /api/viz` 200 (`timeline.frames` 360), `GET /api/viz/frame?frame=abc` → **400**, `GET /api/viz/frame?frame=999` → **400**, `GET /api/viz/frame?frame=0` → `image/svg+xml` + `data-scene="phases"`, `GET /api/export/viz.html` → attachment `selm-data-viz.html`.

Target root `npm test`: **130 → 136/136** (6 tes `tests/data-viz.test.js`); root kini **136/136**.

## 5. Kriteria penerimaan

- [x] `src/core/data-viz.js` ada dengan ekspor §3; `package.json` tetap tanpa dependency; tidak ada encoder video/`ffmpeg`/`canvas` baru.
- [x] Tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `GET /api/viz/frame` + `GET /api/export/viz.html` + `GET /api/export/viz.svg`, kartu `#m5-viz` di tab Basis.
- [x] `tests/data-viz.test.js` 6 tes lulus; root `npm test` hijau; `deterministic/npm test` 56/56 dan `cargo test --workspace` 17/17 tidak berubah.
- [x] PR menyertakan: entri `CHANGELOG.md` root (+ `deterministic/CHANGELOG.md` bila versi naik), `docs/release-notes/vX.Y.Z.md`, bump versi konsisten (package.json, Cargo.toml, MCP/CLI/web/recovery, GUI About, `launcher/manifest.json`), `docs/data-viz.md` status → "diimplementasikan (x.y.z)" + centang, baris video 9 di `docs/replace-all-matrix.md` (⚠️ → ✅) + `docs/reference-parity.md` + `docs/roadmap.md`; tag + rilis `vX.Y.0-deterministic` + arsip Linux/Windows pada hari yang sama (aturan owner 2026-12-29 16:05 UTC).
- [x] Hal yang **tidak** diklaim: **tidak ada** file MP4/WebM (tidak ada encoding video), tanpa TTS/narasi, tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM — semua angka dari `schedule` SELM sendiri), tanpa WebGL/GPU; "video" = SVG per frame + pemutar JS di browser.

## 6. Catatan implementasi yang disarankan (dari `main` `9ad2f5a`)

- Reuse: pola hash + `fmtIdr` + escape HTML dari `src/core/bid.js`; pola `buildCashFlow`/`buildEarnedValue` apa adanya — **jangan** menghitung ulang kurva; pola route + attachment dari `src/core/bid.js` + `src/web/server.js` (`/api/bid`, `/api/export/bid.html`).
- Kurva `spend` harus disampel dari `cashflow.cumulative` (indeks = hari), bukan dari `points` (13 titik itu jarak 10 hari — sama, tapi `cumulative` juga memberi bar harian 121 titik untuk scene `spend`).
- Bar fase: nilai 0 (envelope) tetap digambar sebagai bar setinggi 0 + label `Rp 0` + `0 elemen` — jangan dilewati (kalau dilewati, jumlah `rect[data-bar]` jadi 3 dan test #4 gagal).
- `vizToSVG` harus deterministik per frame: jangan pakai `performance.now()` untuk fase animasi bar; gunakan `localFrame/sceneFrames`.
- HTML export: gambar frame di `<canvas>`/`<svg>` yang di-inject dari string SVG yang sama dengan server (satu sumber kebenaran), atau inline semua 360 frame (≈ 300 KB) — pilih yang pertama bila ukuran jadi masalah.

## 7. Verifikasi angka acuan (reviewer HOME-6, `9ad2f5a`)

Diukur ulang di runtime segar (`selm.house.layout` 10000×8000 bedrooms 2): 27 elemen; `costByPhase` sitework 18.000.000 (5 elemen) / structure 30.913.200 (17) / envelope 0 (0) / fitout 0 (5); `costByType` floor 18.000.000 / wall 30.913.200 / label 0; durationDays 120, startDate 2026-01-05, endDate 2026-05-05, totalCost 48.913.200; fase → hari 0–24 / 18–66 / 60–96 / 90–120; `buildCashFlow` → `daily` 121, `cumulative` 121, `buckets` 12, `points` 13, puncak harian **1.433.700** di hari **11**, hari berbiaya **64**; `cumulative` tiap 10 hari `0, 11.220.300, 18.152.614, 24.531.223, 34.440.171, 43.294.320, 48.403.440, 48.913.200` (flat ≥ hari 70); `buildEarnedValue` hari 30 → 24.531.223, hari 60 → 48.403.440, hari 90/120 → 48.913.200, `spi`/`cpi` 1.

## Bukti implementasi (1.22.0)

- **Modul** `src/core/data-viz.js`: `VIZ_DEFAULTS` (FPS 30, SCENE_SECONDS 4, WIDTH 1280, HEIGHT 720, MARGIN 64, SAMPLE_DAYS 10, EVM_DAYS `[0,30,60,90,120]`), `VIZ_SCENES` (phases / spend / evm), `VIZ_HONESTY_NOTES`, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`.
- **Angka demo house 10000×8000 bedrooms 2** (cocok persis spec): durationDays 120, startDate 2026-01-05, endDate 2026-05-05, totalCost 48.913.200; phases sitework 5 elemen / Rp 18.000.000 / hari 0–24, structure 17 / Rp 30.913.200 / 18–66, envelope 0 / Rp 0 / 60–96, fitout 5 / Rp 0 / 90–120; spend 13 titik (hari 60 Rp 48.403.440, hari 70 Rp 48.913.200); EVM 5 titik (hari 30 Rp 24.531.223, hari 60 Rp 48.403.440, hari 90/120 Rp 48.913.200, spi/cpi 1); peak `{day:11, cost:1433700}`; daily/cumulative 121 angka.
- **Timeline**: 3 scene × 4 dtk × 30 fps = 360 frame (sceneFrames 120); `phases` 0–119, `spend` 120–239, `evm` 240–359; hash 12 hex deterministik (`b5254f98e4a1` pada runtime probe); `{elements:[]}` → `{ok:false,error:"No schedule elements"}`.
- **SVG/HTML**: `vizToSVG` 1280×720 `viewBox="0 0 1280 720"`, `data-scene`, `data-frame`, 4 `rect[data-bar]` termasuk bar nol envelope, label `Rp 18.000.000` / `Rp 30.913.200` / `Rp 0`, 13 `data-point` + 64 bar harian non-zero (`data-daily`, dari 121 hari) di scene spend, 3 seri PV/EV/AC × 5 titik (15 circle `data-series` + 3 polyline) + SPI/CPI di scene evm, 0 URL eksternal; `vizToHTML` pemutar mandiri dengan `<svg`, Play/Pause, slider 0..359, tab 3 scene, `@media print` 3 frame kunci, 0 URL eksternal.
- **Tool/API/UI**: `selm.viz.build` (artifact `data-viz.html`, opsional `frame`), `selm.viz.frame` (frame 0..359 wajib); `GET /api/viz` (200; kosong → 400), `GET /api/viz/frame?frame=N` (200 `image/svg+xml`; `abc`/`999` → 400), `GET /api/export/viz.html` (attachment `selm-data-viz.html`), `GET /api/export/viz.svg` (attachment `selm-data-viz-frame-N.svg`); kartu `#m5-viz` (`#btn-viz-build`, `#link-viz-html`, `#viz-frame`, `#viz-frame-slider`, `#viz-summary`) di tab Basis + `loadVizCard`/`drawVizFrame`.
- **Test**: `tests/data-viz.test.js` 6/6; root `npm test` **136/136**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: tanpa file MP4/WebM (tanpa encoder video), tanpa TTS/narasi, tanpa WebGL/GPU, tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM) — semua angka dari schedule SELM sendiri; "video" = SVG per frame + pemutar JS di browser. Catatan kecil: label biaya fase memakai nilai penuh `Rp 18.000.000` untuk sitework (spec §4.3 sempat menulis 12.000.000 — sudah dikoreksi reviewer HOME-6; angka terkunci di §4.3 tes 1 adalah 18.000.000).

- **Verifikasi independen reviewer HOME-6 (`43d5b42`, PR #31)**: probe runtime segar + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` + `ensureSchedule()` mereproduksi semua angka — duration 120, start 2026-01-05, end 2026-05-05, totalCost 48.913.200; phases sitework 5/Rp 18.000.000/hari 0–24, structure 17/Rp 30.913.200/18–66, envelope 0/Rp 0/60–96, fitout 5/Rp 0/90–120; spend 13 titik (hari 60 Rp 48.403.440, hari 70 Rp 48.913.200); EVM 5 titik (hari 30 24.531.223, 60 48.403.440, 90/120 48.913.200; spi/cpi 1); puncak harian **1.433.700 hari 11**, 64 hari berbiaya, kumulatif 10-harian 11.220.300/18.152.614/24.531.223/34.440.171/43.294.320/48.403.440/48.913.200 lalu datar; `buildDataViz` → 360 frame (3 scene 120), hash `b5254f98e4a1` deterministik; `vizFrame` 0/119 phases, 120/239 spend, 240/359 evm; `vizToSVG` frame 0: viewBox 1280×720, 4 `data-bar`, label Rp 18.000.000/30.913.200/0, 0 URL eksternal; frame 180: 13 `data-point` + 64 `data-daily` (hari non-zero) + 1 polyline, 0 URL eksternal; frame 300: 3 polyline + 15 circle `data-series` (5/seri) + SPI/CPI, 0 URL eksternal; `vizToHTML` 1.870.506 B, `<svg`/Play/Pause/slider/`@media print`/0 URL eksternal; `{elements:[]}` → `{ok:false,error:"No schedule elements"}`. Live API (data dir bersih `:4688`, `--empty`): desain kosong → 400 `No schedule elements`; setelah `house.layout` → `/api/viz` 200 (frames 360, 3 scene, hash `b5254f98e4a1`, totalCost 48.913.200); `/api/viz/frame?frame=0` 200 `image/svg+xml` `data-scene="phases"`; `frame=abc` & `frame=999` → 400; `/api/export/viz.html` attachment `selm-data-viz.html` (1.875.235 B, 0 URL eksternal); `/api/export/viz.svg` attachment `selm-data-viz-frame-0.svg` (3.106 B); UI memuat `#m5-viz`, `#btn-viz-build`, `#link-viz-html`, `#viz-frame-slider`, `#viz-summary`. Root `npm test` **136/136** (6 tes baru `tests/data-viz.test.js`), deterministic 56/56, cargo 17/17, CLI 1.22.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.22.0`); rilis `v1.22.0-deterministic` 55 aset (workflow `52660208842` success; Linux tar.gz 7.368.446 B, zip 6.797.583 B, glibc max 2.35, `selm-rs`/`bin/selm` 1.22.0, zip 9 entri `/`); versi 1.22.0 konsisten di package.json/Cargo.toml/MCP/CLI/web/recovery/GUI/manifest/launcher-docs, CHANGELOG root+deterministic, `docs/release-notes/v1.22.0.md`, matrix #17 ✅ (data SELM), reference-parity. Koreksi docs reviewer: label sitework 12.000.000 → 18.000.000 di §4.3 tes 4, dan klaim "121 bar harian" → 64 bar non-zero (`data-daily`; release notes v1.22.0 masih menyebut 121 bar harian — catatan historis, bukan kode).
