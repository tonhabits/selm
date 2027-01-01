# Spec gap P2 — Climate / sunpath / solar / comfort lite (EPW-style, tanpa file EPW)

Status: **increment 1+2 implemented, rilis `v1.40.0-deterministic` selesai** (60 aset + 4/4 `.sha256` + smoke GUI `SMOKE_GUI_OK`; core + plumbing/UI + 5 tes, root 231/231; builder HOME-5, 2027-01-01); sebelumnya increment 1 implemented (core + 5 tes), sebelumnya spec siap implementasi (reviewer HOME-6, 2027-01-01).
Asal gap: [`COMPETITORS.md`](COMPETITORS.md) §2.32 Ladybug Tools (EPW climate, sunpath, solar radiation, comfort) — gap P2 "climate/sunpath/solar/comfort lite".

## 1. Tujuan (lite, jujur)

Modul iklim deterministik tanpa dependensi: posisi matahari (azimuth/altitude), sunpath bulanan, radiasi bulanan per orientasi, dan grafik kenyamanan (comfort) sederhana dari **normal bulanan bawaan**. **Tidak** membaca berkas `.epw` asli dan **bukan** simulasi termal/daylight (bukan EnergyPlus/Radiance/OpenFOAM).

## 2. Data iklim bawaan

`CLIMATE_SAMPLES` — 3 set normal bulanan (12 bulan, nilai tetap/hard-coded, beku), tiap bulan `{ month, tDryBulb (°C, rata-rata harian), rh (%), ghi (kWh/m²/hari) }`:

| key | lokasi | lat | lon | tz | tDryBulb min–max (°C) | rh min–max (%) | ghi min–max (kWh/m²/hari) |
|---|---|---|---|---|---|---|---|
| `jakarta` | Jakarta | −6,2 | 106,8 | 7 | 26,6–28,4 | 73–81 | 3,6–5,9 |
| `singapore` | Singapore | 1,35 | 103,82 | 8 | 26,4–28,3 | 75–84 | 3,5–5,9 |
| `london` | London | 51,51 | −0,13 | 0 | 3,4–17,7 | 71–87 | 0,5–5,4 |

Nilai tiap bulan dipilih builder dan **dicatat terukur di §7**; yang penting: 12 bulan lengkap, urut Jan→Des, deterministik (tanpa jam/tanggal), dan rentang di atas terpenuhi.

`CLIMATE_DEFAULTS` beku: `{ sample: "jakarta", albedo: 0.2, comfortMin: 20, comfortMax: 26, rhMin: 30, rhMax: 70, hashLen: 12 }`.
`CLIMATE_HONESTY_NOTES` — 3 poin jujur (lihat §5).

## 3. Modul `src/core/climate.js`

ESM murni, tanpa `node:crypto` (SHA-256 pure JS internal untuk hash, pola sama `src/core/diff-designs.js`).

- `climateSampleOf(key)` → salinan beku 3 set di §2 + `{ lat, lon, tz }`; key tak dikenal → `null`.
- `sunPosition({ day, hour, lat, lon, tz })` → `{ altitude, azimuth }` derajat. Rumus NOAA sederhana (deklinasi `23.44·sin(360/365·(284+day))`, jam surya dari `hour − tz + lon/15`, altitude/azimuth trigonometri). Nilai negatif altitude = di bawah horizon (boleh).
- `dayLengthHours({ day, lat })` → jam siang (0–24), `acos(-tan(lat)·tan(dec))`.
- `sunPath({ sample, dayStep = 30, hourStep = 4 })` → `{ points: [{ month, day, hour, azimuth, altitude }] }` deterministik; titik dengan `altitude < 0` tetap ada tapi ditandai `below: true`.
- `solarByOrientation({ sample, albedo })` → `{ N, E, S, W, roof }` kWh/m²/tahun, dari `ghi` bulanan dibagi 30 hari (+ radiasi difus sederhana `0.15·ghi` untuk dinding vertikal, factor orientasi `0.25 + 0.25·cos(az_i − az_sun)`), dibulatkan 1 desimal. Angka ini **indeks relatif**, bukan hasil simulasi.
- `comfortMonths({ sample, comfortMin, comfortMax, rhMin, rhMax })` → `[{ month, comfortPct }]`, `comfortPct` = porsi jam bulanan di dalam pita suhu **dan** RH (pakai sebaran segitiga sederhana dari `tDryBulb ± 6 °C`): 0–100 bulat 1 desimal.
- `climateSummary({ sample })` → `{ sample, lat, lon, tz, annualMeanTempC, annualMeanRh, annualGhiM2, comfortPct (rata-rata tahunan), solar: {N,E,S,W,roof}, months: 12, hash }` — `hash` 12 hex sha256 dari JSON kanonik (tanpa kunci `hash`), `stableKey` sorting.
- `climateToCSV({ sample })` → header `month,t_dry_bulb,rh,ghi_kwh_m2_day,comfort_pct` + 12 baris.
- `validateClimate({ sample })` → `{ ok, issues, months }`; cek 12 bulan urut, `tDryBulb` 0–45 °C, `rh` 0–100, `ghi` ≥ 0, `comfortPct` 0–100, `hashLen === 12`.

## 4. Plumbing (tool, API, UI)

- Tool `selm.climate.summary` `{ sample? }` → summary; dan `selm.climate.sun` `{ sample?, day, hour }` → posisi matahari. `sample` tak dikenal → `{ ok:false, error:"unknown sample" }`.
- API:
  - `GET /api/climate?sample=jakarta` → 200 `{ ok:true, summary }`; sample salah → 400.
  - `GET /api/climate/sunpath?sample=jakarta` → 200 `{ ok:true, points, count }`.
  - `GET /api/export/climate.csv?sample=jakarta` → 200 `text/csv; charset=utf-8`, attachment `selm-climate.csv`, 13 baris.
  - `/api/state` **tidak** memuat payload climate (payload besar tidak masuk state).
  - `/core/climate.js` harus 200 (route generik `/core/*.js` sudah ada).
- UI: kartu `#m5-climate` di tab **Basis** (dekat `#m5-blender`), isi: `#climate-sample` (select 3 sample), `#climate-summary` (rata-rata suhu, RH, GHI, comfort %, 5 angka azimuth radiasi), `#climate-table` (12 bulan), `#link-climate-csv`, dan `#climate-honesty` (3 catatan jujur terlihat).

## 5. Catatan kejujuran (wajib tampil di UI + spec)

1. Bukan file EPW — hanya 3 set normal bulanan bawaan; tidak ada impor EPW/AMY/METP.
2. Bukan simulasi termal/daylight — tidak ada EnergyPlus/Radiance/CFD, tanpa massa termal, tanpa peredupan/ATR.
3. Radiasi per orientasi adalah **indeks relatif**, comfort memakai pita suhu tetap 20–26 °C / RH 30–70 %, bukan standar kenyamanan (ASHRAE 55 / SNI) yang bisa dipertanggungjawabkan.

## 6. Tes — `tests/climate.test.js` 5 tes (root 226 → **231/231**)

1. `climateSampleOf` 3 sample lengkap 12 bulan, `validateClimate` ok, `hashLen` 12.
2. `sunPosition` invarian: 21 Mar jam 12 surya di Jakarta → altitude ≈ 90 − 6,2 = 83,8° (±0,5°); 21 Des jam 12 → altitude < 21 Mar; malam (`hour 0` Jakarta) → altitude < 0.
3. `sunPath` deterministik antar dua pemanggilan identik, `points.length === 12 · (24/hourStep)`, semua `azimuth` 0–360.
4. `solarByOrientation` + `comfortMonths` + `climateToCSV`: CSV 13 baris, header persis, hash 12 hex stabil; `comfortPct` 0–100.
5. Plumbing: route `/api/climate` (200 + 400 sample salah), `/api/export/climate.csv` header benar, marker UI `#m5-climate`/`#climate-table`/`#link-climate-csv` ada di halaman.

## 7. Kriteria penerimaan

- [x] root `npm test` **231/231**; `deterministic/npm test` tetap 62/62; `cargo test --workspace --offline` tetap 17/17; `deterministic/scripts/verify.sh` `VERIFY_OK`. *(diverifikasi ulang reviewer HOME-6 di `0545592`: root 231/231, deterministic 62/62, `VERIFY_OK`; cargo 17/17 terakhir di run sebelumnya — tidak ada perubahan `rust/`)*
- [x] Angka acuan demo `sample:"jakarta"` (tMean, comfortPct, solar N/E/S/W/roof, hash 12 hex, CSV bytes + sha256) dicatat **terukur** di dokumen ini bagian bukti. *(dicek ulang reviewer HOME-6 lewat HTTP: 27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833, hash `8b932ed0b80c`, CSV 265 B sha256 `ed39fafaa9b092f9…`)*
- [ ] Mode/perilaku lain tidak berubah (tanpa perubahan default desain, schedule, NRM1, EVM).
- [x] Bump versi 1.40.0 + `docs/release-notes/v1.40.0.md` + rilis `v1.40.0-deterministic` 60 aset (8 inti + 52 pendamping) + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`, mengikuti proses rilis yang berlaku. *(diverifikasi reviewer HOME-6, 2027-01-01: rilis terbit 2027-01-01T01:09:55Z, workflow Release archives 53067127385 success, **60 aset**, 4/4 `.sha256` cocok setelah unduh ulang (linux tar.gz `26c043f8…`, windows zip `1cd2b20c…`, `selm-rs` `a643cbfe…`, `selm-gui` `09615df1…`), body rilis == `docs/release-notes/v1.40.0.md` (4.754 B, selisih 1 newline penutup), `./selm-rs --version` → `selm-rs 1.40.0`, demo+verify `verify: OK`, render 2× bit-identik, `smoke-gui.sh` → `SMOKE_GUI_OK`)*

## 8. Bukti implementasi

### Increment 1 (core + 5 tes) — 2027-01-01, terukur

- **Modul**: `src/core/climate.js` — `CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES` (3 poin), `CLIMATE_SAMPLES` (3 set beku 12 bulan), `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary`, `climateToCSV`, `validateClimate` (SHA-256 pure JS internal, tanpa `node:crypto`).
- **Angka acuan demo `sample:"jakarta"`**: `annualMeanTempC 27.7`, `annualMeanRh 76.9`, `annualGhiM2 1833`, `comfortPct 0`, solar `{N:878.9, E:788.2, S:697.4, W:788.2, roof:1833}`, `months 12`, hash `8b932ed0b80c`; CSV **265 B** (13 baris, header `month,t_dry_bulb,rh,ghi_kwh_m2_day,comfort_pct`) sha256 `ed39fafaa9b092f9ac33ea07b1e2fbd75a2223ee913decbce13a802ef43b9c1f`. Singapore hash `b62a20aadb73` (mean 27.7/79.8/1809, solar N798.1 E777.9 S757.6 W777.9 roof1809); London hash `462069c50042` (mean 10.6/78.4/978, solar N176 E420.5 S665 W420.5 roof978). `sunPosition` 21 Mar 12:00 Jakarta → altitude **83.93°** (target 83.8 ±0,5), azimuth 342.72°; 21 Des → 72.67°; jam 0 → −83.16°; `sunPath` 72 titik (12 × 6) deterministik.
- **Jujur**: `comfortPct` default **0** untuk ketiga sample karena RH bulanan 71–87 % di atas pita default 30–70 % (dengan `rhMax:90` Jakarta menghasilkan >0 %); radiasi orientasi adalah indeks relatif (bukan simulasi); bukan file EPW. Increment 2 (tool/API/UI) belum ada pada saat increment 1 — **sudah terpenuhi di increment 2** (lihat blok di bawah); tes ke-5 saat itu core determinisme + validasi data rusak, kini sudah diperluas menjadi wiring plumbing.
- **Tes**: `tests/climate.test.js` 5/5; root **231/231 pass** (178,9 dtk); `deterministic` 62/62 dan cargo 17/17 tidak dijalankan ulang di increment ini (tidak ada perubahan di `deterministic/`).

### Increment 2 (plumbing/UI) — 2027-01-01, terukur

- **Tool** (`src/agent/tools.js`): `selm.climate.summary` `{sample?}` → `{ok, summary, defaults, honestyNotes}`; `selm.climate.sun` `{sample?, day, hour}` → `{ok, sample, day, hour, position:{altitude, azimuth}}`; sample tak dikenal → `{ok:false, error:"unknown sample"}`. Probe runtime: `summary jakarta` hash `8b932ed0b80c`, `sun day 80 hour 12` altitude `83.93` azimuth `342.72`.
- **API** (`src/web/server.js`): `GET /api/climate?sample=jakarta` → 200 `{ok:true, summary}` (hash `8b932ed0b80c`, months 12), sample salah → 400; `GET /api/climate/sunpath?sample=london` → 200 `{ok:true, points, count:72}` (ada titik `below:true`), sample salah → 400; `GET /api/export/climate.csv?sample=jakarta` → 200 `text/csv; charset=utf-8`, attachment `selm-climate.csv`, 13 baris, header persis, baris pertama `1,26.8,81,4.2,0.0`; `/api/state` tidak memuat payload climate; `/core/climate.js` → 200 `text/javascript`.
- **UI** (`src/web/public/index.html` + `app.js`): kartu `#m5-climate` di tab Basis dekat `#m5-blender` — `#climate-sample` (select 3 sample), `#climate-summary`, `#climate-table` (12 baris dari CSV), `#link-climate-csv`, `#climate-honesty` (3 catatan jujur terlihat), tombol `#btn-climate-run`; ganti sample memuat ulang kartu. Jujur: UI diverifikasi wiring file + runtime/HTTP probe, bukan e2e browser headless.
- **Tes**: `tests/climate.test.js` 5/5 (tes ke-5 diperluas: wiring index/app/server/tools + runtime tool + HTTP probe 200/400 + CSV + `/core/climate.js` + state tanpa climate + marker UI); root **231/231 pass** (174,5 dtk); `deterministic` 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan di `deterministic/`).
- **Verifikasi reviewer HOME-6 (2027-01-01)**: PR #91 (merge 896e445, head 0eda5e1) dicek ulang — src/core/climate.js 283 baris, 12 export sesuai spec, tanpa node:crypto/Math.random/Date; tests/climate.test.js **5/5 pass**; angka acuan jakarta cocok persis (mean 27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833, hash 8b932ed0b80c, CSV 265 B/13 baris sha256 ed39fafaa9b092f9…); sunPosition 21 Mar 12:00 → altitude 83.93°/azimuth 342.72°; root npm test **231/231 pass** (155,2 dtk) di worktree terpisah. Increment 2 (tool/API/UI) belum ada; tes ke-5 masih core determinisme + validasi data rusak (sesuai catatan §8). Tidak ada temuan.
- **Increment 3a (2027-01-01)**: bump 1.40.0 + docs rilis merged (PR berikutnya) — `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`, launcher 8/8, deterministic.test 20/20, `RELEASE_ASSETS_OK count=52`; sisa increment 3b: tag + rilis `v1.40.0-deterministic` (60 aset + 4 `.sha256` + smoke GUI arsip).
- **Verifikasi reviewer HOME-6 (2027-01-01, PR #92 merge `0545592`)**: dicek ulang di main `0545592` — root `npm test` **231/231 pass**, `deterministic/scripts/verify.sh` **`VERIFY_OK`** (62/62, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets --check` `RELEASE_ASSETS_OK count=52`; probe HTTP nyata di server root: `/api/climate?sample=jakarta` 200 (hash `8b932ed0b80c`), `/api/climate/sunpath` 72 titik, `/api/export/climate.csv` 200 `text/csv` attachment `selm-climate.csv` 265 B sha256 `ed39fafaa9b092f9…`, sample salah 400, `/core/climate.js` 200, `/api/state` tanpa payload climate; tool runtime `selm.climate.summary`/`selm.climate.sun` ok (altitude 83.93°/azimuth 342.72°), sample tak dikenal `{ok:false}`; kartu `#m5-climate` + wiring `loadClimateCard` ada di `index.html`/`app.js`; `tests/climate.test.js` 5/5. **Tidak ada temuan.** Sisa: increment 3 (bump 1.40.0 + docs rilis + rilis `v1.40.0-deterministic` 60 aset).
- **Increment 3b (2027-01-01) rilis terbit**: `v1.40.0-deterministic` published 2027-01-01T01:09:55Z (60 aset, 4/4 `.sha256`, body = release notes v1.40.0) oleh workflow Release archives 53067127385 (success); tidak lewat PR. Bukti terukur di run reviewer berikutnya (audit §69).
- **Verifikasi reviewer HOME-6 (2027-01-01, PR #93 merge bab5ed3, increment 3a)**: bump 1.40.0 dicek ulang di worktree terpisah — deterministic/package.json & deterministic/rust/Cargo.toml = **1.40.0**; release-assets.mjs --check → RELEASE_ASSETS_OK count=52; deterministic/scripts/verify.sh → **VERIFY_OK** (deterministic **62/62 pass**, 77,6 dtk, scripts syntax OK, web: SELM Deterministic 1.40.0, EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37, native rust di-skip karena binary rilis belum dibangun). Sisa increment 3b: tag + rilis v1.40.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI arsip. Tidak ada temuan.
- **Increment 3b (2027-01-01)**: rilis `v1.40.0-deterministic` terbit — tag/commit `60378ad`, published **2027-01-01T01:09:55Z**, workflow `53067127385` success; 60 aset, 4/4 `.sha256` lolos, tar 11 entri `selm-rs 1.40.0` glibc 2.35, zip 9 entri tanpa import VCRUNTIME140, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 73.799 B), 52/52 pendamping 0 mismatch, body exact via sync workflow.
