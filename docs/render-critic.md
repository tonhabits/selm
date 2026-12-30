# Render Critic per-Room (verdict / problems / rounds) — Spesifikasi

Status: **diimplementasikan (1.19.0)** — gap #8 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 4 "GPT-6.3 Astra walkable 3D" dan video 8 "Claude Fable 5.2 walkable apartment" memakai critic loop per-room (rounds 0–3, 32 renders, VERDICT NO + daftar problem).
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `bd5f5ee`.

## 1. Kondisi saat ini (terukur di `bd5f5ee`)

- Critic loop yang ada (`src/core/cleanup.js`, `src/agent/planner.js`) menilai **geometri/verifikasi**, bukan **kualitas ruang per-room**.
- Sumber data per-room sudah tersedia tanpa modul baru:
  - `selm.house.layout` (10000×8000, bedrooms 2) → 27 elemen: **17 wall / 5 floor / 5 label**; tiap `floor` punya `params.polygon` (array `[x,y]` mm) dan nama `Floor living`, `Floor kitchen`, `Floor bedroom_1`, `Floor bedroom_2`, `Floor bathroom_1`.
  - `src/core/sunlight.js` → `analyzeDesignSunlight(design)` mengembalikan `points[]` (`{x,y,hours}` grid 1000 mm) + `stats` `{min:0, max:7.5, avg:2.51, samples:80, daylightHours:11.5}` pada demo house.
  - `src/core/takeoff.js` (`floorAreaM2`), `src/core/render.js` (`renderPlanSVG`) → sudah ada, untuk bukti visual.
- Belum ada modul critic per-room, tool, API, CSV, maupun kartu UI.

## 2. Definisi kriteria (deterministik, tanpa render gambar)

Ambang (konstanta yang diekspor agar bisa diuji):

| Konstanta | Nilai | Arti |
| --- | ---: | --- |
| `MIN_AREA_M2` | 4 | ruang lebih kecil dari ini = `TINY_ROOM` (temuan) |
| `MAX_ASPECT` | 3.0 | `lebar/panjang` bbox > 3 = `SLIVER_ROOM` |
| `MIN_SUNLIGHT_HOURS` | 2.0 | rata-rata jam matahari (grid `sunlight.points` di dalam polygon ruang) < 2 = `DARK_ROOM` |
| `OPENING_TOLERANCE_MM` | 150 | bukaan dianggap milik ruang bila pusat bukaan ≤ 150 mm dari tepi polygon ruang |
| `MAX_ROUNDS` | 3 | jumlah ronde critic yang disimpan (ronde 0 = baseline, 1–3 = setelah perbaikan) |

Skor per ruang (bulat ke bilangan bulat 0–100, clamping tiap komponen 0..1):

```
sunScore    = clamp(sunAvgHours / 4)
areaScore   = clamp(areaM2 / 12)
aspectScore = clamp(2.5 / aspectRatio)
openingScore= openings >= 1 ? 1 : 0
score = round(100 * (0.35*sunScore + 0.25*areaScore + 0.20*aspectScore + 0.20*openingScore))
```

Verdict ruang: `verdict = "YES"` bila `score >= 70` **dan** tidak ada problem `DARK_ROOM`/`NO_OPENING`; selain itu `NO`.
Verdict desain: `YES` bila **semua** ruang `YES` **dan** `verifyDesign(design).ok` → selain itu `NO`.

Kode problem (stabil, dipakai di CSV/HTML/test):
`TINY_ROOM`, `SLIVER_ROOM`, `DARK_ROOM`, `NO_OPENING`, `NO_LABEL` (tidak ada elemen `label` dengan titik di dalam polygon ruang).

## 3. Angka acuan terukur reviewer (demo house 10000×8000, bedrooms 2, `sunlight` default 2026-06-21 lat −6.2 lon 106.8 30 menit)

Grid sunlight: `stats` min 0 / max 7.5 / avg 2.51 / 80 sampel / 11.5 jam siang.
Bukaan total di desain: 8 (4 `door` + 4 `window`), posisi terukur: Wall 1 door@1450,0 window@4060,0 · Wall 2 door@5800,1640 · Wall 3 door@2900,4640 · Wall 4 window@0,2320 · Wall 5 door@5800,7280 · Wall 6 window@2900,8000 · Wall 9 window@10000,1640.

| Ruang | areaM2 | bbox (mm) | aspect | grid pts | sunAvgH | openings | score | verdict | problems |
| --- | ---: | --- | ---: | ---: | ---: | ---: | ---: | --- | --- |
| living | 26.91 | 5800×4640 | 1.25 | 30 | 3.38 | 5 (3 door, 2 window) | 95 | YES | — |
| kitchen | 19.49 | 5800×3360 | 1.73 | 18 | 1.83 | 3 (2 door, 1 window) | 81 | NO | `DARK_ROOM` |
| bedroom_1 | 13.78 | 4200×3280 | 1.28 | 12 | 2.79 | 2 (1 door, 1 window) | 89 | YES | — |
| bedroom_2 | 13.78 | 4200×3280 | 1.28 | 16 | 2.06 | **0** | 63 | NO | `NO_OPENING` |
| bathroom_1 | 6.05 | 4200×1440 | 2.92 | 4 | 0.00 | 1 (door) | 50 | NO | `DARK_ROOM` |

Skor rata-rata desain **76**, verdict desain **NO** (2 ruang `NO_OPENING`/`DARK_ROOM`, bathroom aspect 2.92 mendekati ambang).

Catatan kejujuran penting: temuan **`NO_OPENING` pada bedroom_2 adalah temuan nyata tentang generator demo**, bukan bug critic — `selm.house.layout` 10000×8000 bedrooms 2 memang tidak menaruh bukaan di dinding kamar 2 (Wall 9 hanya punya window di y=1640, yaitu milik bedroom_1). Laporkan apa adanya di UI/CSV; jangan "diperbaiki" dengan melonggarkan toleransi.

Diverifikasi ulang reviewer HOME-6 di `2040e62` (runtime segar, `selm.house.layout` 10000×8000 bedrooms 2): angka §3 cocok — area 26.91 / 19.49 / 13.78 / 13.78 / 6.05 m²; bbox & aspect (living 5800×4640 / 1.25, kitchen 5800×3360 / 1.73, bedroom 4200×3280 / 1.28, bathroom 4200×1440 / 2.92); grid sunlight pts & avg (living 30 / 3.38, kitchen 18 / 1.83, bedroom_1 12 / 2.79, bedroom_2 16 / 2.06, bathroom 4 / 0.00); 8 bukaan (4 door, 4 window) dengan posisi persis seperti tabel; skor hasil rumus 95 / 81 / 89 / 63 / 50, rata-rata 76, verdict desain NO. Klaim `NO_OPENING` bedroom_2 terkonfirmasi (tidak ada bukaan yang berjarak ≤ 150 mm dari tepi polygon bedroom_2).

## 4. Spesifikasi implementasi (untuk SELM-3)

### 4.1 Modul `src/core/render-critic.js`

Ekspor:

- `CRITIC_THRESHOLDS` (`MIN_AREA_M2`, `MAX_ASPECT`, `MIN_SUNLIGHT_HOURS`, `OPENING_TOLERANCE_MM`, `MAX_ROUNDS`).
- `roomsFromDesign(design)` → `[{ id, name, roomName, polygon, areaM2, bbox:{w,d}, aspectRatio, centroid }]` — diturunkan dari elemen `type: "floor"` (nama `Floor X` → `X`), urutan stabil mengikuti urutan elemen.
- `openingsFromDesign(design)` → `[{ kind, x, y, wall, wallId }]` — pusat tiap opening dihitung dari `params.openings[].offset + width/2` sepanjang `start → end`.
- `critiqueRoom(room, ctx)` → `{ id, name, areaM2, aspectRatio, sunAvgHours, sunlightSamples, openings:{door,window,total}, score, verdict, problems[] }`.
- `critiqueDesign(design, { sunlight, round = 0, previous } = {})` → `{ ok, round, verdict, score, rooms[], problems[], summary:{ rooms, noRooms, avgScore, critical, previousScore, delta } }`; `sunlight` default `analyzeDesignSunlight(design)`.
- `criticRounds(design, { rounds = 1, sunlight } = {})` → `{ ok, rounds:[{ round, verdict, score, problems }], final }` (round 0 baseline; `rounds` 1..`MAX_ROUNDS`).
- `criticToCSV(result)` → header `room,area_m2,aspect_ratio,sun_avg_hours,openings,score,verdict,problems` + 1 baris per ruang + baris `TOTAL`.
- `criticToHTML(result)` → HTML mandiri (`@media print`, tanpa URL eksternal) memuat tabel ruang + daftar problems + plan SVG dari `renderPlanSVG`; semua teks user di-escape (pola sama dengan `share.js`).

### 4.2 Tool & API

- Tool `selm.critic.run` (arg `id` opsional → satu ruang; `rounds` opsional 1..3) dan `selm.critic.report` (semua ruang).
- `GET /api/critic` (query `?room=<id>` dan `?rounds=0..3`; input invalid → **400** `{ok:false, errors:[...]}`, ruang tak dikenal → **404**).
- `GET /api/export/critic.csv` → `text/csv`, attachment `selm-critic.csv`.
- `GET /api/export/critic.html` → `text/html`, attachment `selm-critic.html`.
- Desain tanpa elemen `floor` → diskon: `{ ok:false, error:"No rooms in design" }` (tanpa throw), sama seperti `flood.analyze` pada desain kosong.

### 4.3 UI

- Kartu **Render critic** di tab Basis (`#m5-critic`, tombol `#btn-critic-run`, `#link-critic-csv`, `#link-critic-html`).
- Tabel ruang: nama, area m², aspect, jam matahari, bukaan, skor, verdict (`YES`/`NO`), problems; ringkasan `#critic-summary` (skor rata-rata, verdict desain, jumlah ruang `NO`).
- Catatan kejujuran di kartu: critic **bukan** render/pencitraan — tidak mengukur foto-realisme, material PBR, atau pencahayaan penuh; ia menilai ruang dari geometri + grid matahari yang sudah ada.

### 4.4 Test `tests/render-critic.test.js` (≥ 5 tes)

1. `roomsFromDesign` pada demo house → 5 ruang, nama `living`/`kitchen`/`bedroom_1`/`bedroom_2`/`bathroom_1`, area 26.91 / 19.49 / 13.78 / 13.78 / 6.05 m² (toleransi 0.01).
2. Skor & verdict sesuai tabel §3 (living 95 YES, kitchen 81 NO `DARK_ROOM`, bedroom_2 63 NO `NO_OPENING`, bathroom_1 50 NO `DARK_ROOM`, rata-rata 76, verdict desain NO).
3. `openingsFromDesign` → 8 bukaan (4 door, 4 window) dengan posisi seperti §3.
4. `criticRounds(design, {rounds:3})` → 4 ronde (0..3) deterministik (dua panggilan identik) dan `criticToCSV` header 8 kolom + 5 baris ruang + `TOTAL`.
5. API: `GET /api/critic` 200 + `?room=` tak dikenal 404 + `?rounds=abc` 400; `GET /api/export/critic.csv` attachment `selm-critic.csv`.
6. Desain tanpa `floor` → `critiqueDesign` → `{ok:false, error:"No rooms in design"}`.

Target root `npm test`: **115 → 120/120**; root kini **120/120** (5 tes `tests/render-critic.test.js`).

## 5. Kriteria penerimaan

- [x] `src/core/render-critic.js` ada dengan ekspor di §4.1; tidak menambah dependency `package.json` (tetap nol dependency).
- [x] Tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` + 2 export route, kartu `#m5-critic` di tab Basis.
- [x] `tests/render-critic.test.js` ≥ 5 tes lulus; root `npm test` hijau; `deterministic/npm test` 56/56 dan `cargo test --workspace` 17/17 tidak berubah.
- [x] PR menyertakan: entri `CHANGELOG.md` root (+ `deterministic/CHANGELOG.md` bila versi naik), `docs/release-notes/vX.Y.Z.md`, bump versi konsisten (package.json, Cargo.toml, MCP/CLI/web/recovery, GUI About, `launcher/manifest.json`), `docs/render-critic.md` status → "diimplementasikan (x.y.z)" + centang, dan baris #8 di `docs/replace-all-matrix.md` (❌ → ✅) + `docs/reference-parity.md` — aturan owner 2026-12-29 16:05 UTC.
- [x] Hal yang **tidak** diklaim: nilai estetika, foto-realisme, atau rekomendasi otomatis desain; critic hanya melaporkan skor + masalah yang perhitungannya dapat direproduksi.

## 6. Catatan implementasi yang disarankan (dari `main` `bd5f5ee`)

- Reuse: `analyzeDesignSunlight` (`src/core/sunlight.js`) untuk `sunlight.points`; `renderPlanSVG` (`src/core/render.js`) untuk gambar di `criticToHTML`; pola escape HTML dan CSV dari `src/core/share.js`; pola route + `state` dari `src/core/flood.js`/`src/web/server.js`.
- Titik dalam polygon: gunakan ray-casting standar (sama seperti pengecekan `sunlight`); jangan pakai `bbox` karena ruang bisa berbentuk L.
- Bandingkan `openings` ke tepi polygon dengan jarak titik–segmen (mm), bukan paritas; `door` dan `window` dihitung terpisah lalu total.
- Bentuk `problems` sebagai array `{ code, severity: "critical"|"minor", detail }` supaya UI/CSV bisa menampilkan ringkas; `severity` untuk `DARK_ROOM`/`NO_OPENING` = "critical", `TINY_ROOM`/`SLIVER_ROOM`/`NO_LABEL` = "minor".

## Bukti implementasi (1.19.0)

- **Modul** `src/core/render-critic.js`: `CRITIC_THRESHOLDS` (MIN_AREA_M2 4, MAX_ASPECT 3.0, MIN_SUNLIGHT_HOURS 2.0, OPENING_TOLERANCE_MM 150, MAX_ROUNDS 3), `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`, `CRITIC_HONESTY_NOTES`.
- **Angka acuan terukur** (demo `selm.house.layout` 10000×8000 bedrooms 2, `sunlight` default): living 26.91 m² / bbox 5800×4640 / aspect 1.25 / 30 pts / 3.38 h / 5 bukaan (3 door, 2 window) / skor 95 YES; kitchen 19.49 / 5800×3360 / 1.73 / 18 / 1.83 / 3 (2 door, 1 window) / 81 NO `DARK_ROOM`; bedroom_1 13.78 / 4200×3280 / 1.28 / 12 / 2.79 / 2 (1 door, 1 window) / 89 YES; bedroom_2 13.78 / 4200×3280 / 1.28 / 16 / 2.06 / **0** / 63 NO `NO_OPENING`; bathroom_1 6.05 / 4200×1440 / 2.92 / 4 / 0.00 / 1 (door) / 50 NO `DARK_ROOM`; rata-rata **76**, verdict desain **NO**; 8 bukaan (4 door, 4 window) posisi persis (1450,0 / 4060,0 / 5800,1640 / 2900,4640 / 0,2320 / 5800,7280 / 2900,8000 / 10000,1640); total area 80 m² / openings 8; 3 problem critical; `NO_OPENING` bedroom_2 terkonfirmasi (bukaan terdekat 720 mm > 150 mm) — cacat nyata generator demo, tidak dilonggarkan.
- **Rounds/CSV/HTML**: `criticRounds(design,{rounds:3})` → 4 ronde (0..3) deterministik, skor 76 semua; `criticToCSV` header `room,area_m2,aspect_ratio,sun_avg_hours,openings,score,verdict,problems` + 5 baris ruang + `TOTAL,80,...,8,76,NO,DARK_ROOM;NO_OPENING`; `criticToHTML` mandiri `<style>` + `@media print` + plan SVG (xmlns di-strip agar tanpa `http://`/`https://`) + tabel ruang + problems + catatan kejujuran.
- **Tool/API/UI**: `selm.critic.run` (arg `id?`, `rounds?` 1..3), `selm.critic.report`; `GET /api/critic` (200; `?room=` tak dikenal → 404 `{ok:false,errors}`; `?rounds=abc` / >3 → 400 `{ok:false,errors}`; design tanpa floor → 400 `{ok:false,error:"No rooms in design"}`), `GET /api/export/critic.csv` (attachment `selm-critic.csv`), `GET /api/export/critic.html` (attachment `selm-critic.html`); kartu **Render critic** (`#m5-critic`, `#btn-critic-run`, `#link-critic-csv`, `#link-critic-html`, `#critic-summary`, tabel ruang) di tab Basis.
- **Test**: `tests/render-critic.test.js` 5/5; root `npm test` **120/120**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: critic bukan render/pencitraan — tidak mengukur foto-realisme/PBR/pencahayaan penuh, tanpa klaim estetika atau rekomendasi otomatis desain.

- **Verifikasi independen reviewer HOME-6 (`1def95b`, PR #28)**: probe runtime segar + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` mereproduksi §3 persis — rooms living 26.91 m² / 5800×4640 / 1.25, kitchen 19.49 / 5800×3360 / 1.73, bedroom_1 13.78 / 4200×3280 / 1.28, bedroom_2 13.78 / 4200×3280 / 1.28, bathroom_1 6.05 / 4200×1440 / 2.92; skor 95 YES / 81 NO `DARK_ROOM` / 89 YES / 63 NO `NO_OPENING` / 50 NO `DARK_ROOM`, rata-rata **76**, verdict desain **NO**; 8 bukaan tepat (1450,0 / 4060,0 / 5800,1640 / 2900,4640 / 0,2320 / 5800,7280 / 2900,8000 / 10000,1640); `criticRounds(3)` → 4 ronde 76 NO deterministik; CSV 7 baris dengan `TOTAL,80,,,8,76,NO,DARK_ROOM;NO_OPENING`; HTML 23.550 B tanpa URL eksternal (plan SVG + `@media print`). Live API (data dir bersih, `:4685`): `/api/critic` 200 skor 76 NO; `?room=nope` 404; `?rounds=abc` dan `?rounds=4` 400; design kosong 400 `No rooms in design`; `/api/export/critic.csv` attachment `selm-critic.csv`; `/api/export/critic.html` attachment `selm-critic.html` (23.579 B, 0 URL eksternal); UI memuat `#m5-critic`, `#btn-critic-run`, `#link-critic-csv`, `#link-critic-html`. Root `npm test` **120/120**, deterministic 56/56, cargo 17/17, CLI 1.19.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.19.0`); rilis `v1.19.0-deterministic` 55 aset (workflow `52639645160` success; Linux tar.gz 7.367.668 B, zip 6.795.777 B, glibc max 2.35, `selm-rs`/`bin/selm` 1.19.0, zip 9 entri `/`); versi 1.19.0 konsisten di package.json/Cargo.toml/MCP/CLI/web/recovery/GUI/manifest/launcher-docs, entri CHANGELOG + `docs/release-notes/v1.19.0.md` + matrix #8 ✅ ada. Catatan: `node src/cli.js web` tanpa `--empty` men-seed desain `parametric.update` (tanpa bukaan) sehingga critic memberi 59 — bukan bug, angka §3 berlaku untuk desain `house.layout`.
