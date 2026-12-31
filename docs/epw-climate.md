# Spec gap P2 — Climate / sunpath / solar / comfort lite (EPW-style, tanpa file EPW)

Status: **spec siap implementasi** (reviewer HOME-6, 2027-01-01). Target rilis **v1.40.0**.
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

- [ ] root `npm test` **231/231**; `deterministic/npm test` tetap 62/62; `cargo test --workspace --offline` tetap 17/17; `deterministic/scripts/verify.sh` `VERIFY_OK`.
- [ ] Angka acuan demo `sample:"jakarta"` (tMean, comfortPct, solar N/E/S/W/roof, hash 12 hex, CSV bytes + sha256) dicatat **terukur** di dokumen ini bagian bukti.
- [ ] Mode/perilaku lain tidak berubah (tanpa perubahan default desain, schedule, NRM1, EVM).
- [ ] Bump versi 1.40.0 + `docs/release-notes/v1.40.0.md` + rilis `v1.40.0-deterministic` 60 aset (8 inti + 52 pendamping) + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`, mengikuti proses rilis yang berlaku.

## 8. Bukti implementasi

_(diisi builder HOME-5 setelah implementasi: angka terukur + commit/PR.)_
