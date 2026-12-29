# Earned Value (PV/EV/AC, SPI/CPI) — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #19 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; terkait #20 baseline/current toggle) — `src/core/earned-value.js`, API `/api/earned-value` + `/api/export/earned-value.csv`, override `progress`/`actualCost`, KPI + panel EVM, `tests/earned-value.test.js`.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `4329d30`.

## 1. Kondisi saat ini (terukur)

- `state.baseline` dibuat di `src/web/public/app.js:2359-2365` saat `refreshState` pertama:
  `{ durationDays, totalCost, activities: { [id]: { startDay, endDay } } }`.
- `elementSpentToDate(e, day)` (`app.js:177-183`): interpolasi linear `cost * clamp((day - startDay) / (endDay - startDay), 0, 1)`.
- `visibleScopeAt(day)` (`app.js:185-190`): `{ elements, total, toDate, pct, left }` atas elemen yang package-nya visible.
- KPI strip `renderKpis` (`app.js:1736-1758`): 5 kartu — Project cost, Cost/m², Completion, Time impact (pakai `state.baseline.durationDays`), Planned to date (`visibleScopeAt(day).toDate`).
- `buildCashFlow(schedule)` (`src/core/cashflow.js:3-33`): `daily[]` dan `cumulative[]` dari jadwal aktif.
- Panel elemen terpilih (`app.js:712-750`): Schedule item, Float/critical, Cost, Budget (package), Spent to date, Remaining.
- Belum ada: PV/EV/AC, SPI/CPI, SV/CV, EAC/ETC/VAC/TCPI, endpoint EVM, kartu/panel EVM.

## 2. Definisi & formula (deterministik, IDR)

Semua nilai dihitung pada hari `d` (`0 ≤ d ≤ schedule.durationDays`), atas elemen yang package-nya visible (sama dengan `visibleScopeAt`), memakai `cost` elemen dari jadwal aktif.

| Istilah | Formula | Sumber |
| --- | --- | --- |
| BAC | `sum(cost_i)` untuk semua elemen visible | `schedule.elements` |
| PV (Planned Value) | `sum(cost_i * plannedFrac_i(d))` | `plannedFrac_i` dari **baseline** `activities[id]` bila ada; fallback jadwal aktif |
| EV (Earned Value) | `sum(cost_i * progress_i(d))` | `progress_i` = override `element.progress` (0..1) bila ada; default `clamp((d - startDay)/(endDay - startDay), 0, 1)` dari jadwal aktif |
| AC (Actual Cost) | `sum(cost_i * actualFrac_i(d))` | `actualFrac_i` = override `element.actualCost` (0..1) bila ada; default sama dengan `progress_i` |
| SV | `EV - PV` | — |
| CV | `EV - AC` | — |
| SPI | `EV / PV` (0 bila PV = 0) | — |
| CPI | `EV / AC` (0 bila AC = 0) | — |
| EAC | `CPI > 0 ? BAC / CPI : BAC` | — |
| ETC | `max(0, EAC - AC)` | — |
| VAC | `BAC - EAC` | — |
| TCPI | `(BAC - EV) / (BAC - AC)` (0 bila penyebut ≤ 0) | — |

Catatan kejujuran (wajib ditampilkan di UI/Basis): tanpa input progres aktual terpisah, `progress_i = actualFrac_i` sehingga **CPI = 1,0 dan CV = 0 by construction**; SPI baru berbeda dari 1,0 bila baseline ada dan jadwal aktif bergeser (drag activity / durasi berubah). Jangan mengklaim CPI bermakna tanpa input aktual. Sediakan override `progress`/`actualCost` per elemen lewat `POST /api/element/update` (field opsional) agar CPI bisa diuji dengan data aktual.

Baseline tanpa `cost`: baseline hanya menyimpan `startDay`/`endDay`; PV memakai `cost` jadwal aktif × `plannedFrac` baseline. Bila `state.baseline` belum ada, `baselineAvailable = false` dan PV = EV (SPI = 1,0).

## 3. Spesifikasi implementasi (untuk SELM-3)

### 3.1 Modul `src/core/earned-value.js`

Ekspor:

- `plannedFraction(activity, day)`: `clamp((day - startDay) / max(1, endDay - startDay), 0, 1)`.
- `buildEarnedValue(schedule, { day, baseline = null, visibleIds = null, progressById = {}, actualById = {} } = {})`:
  - Filter elemen: `visibleIds` (Set) bila diberikan, else semua.
  - Hitung `bac`, `pv`, `ev`, `ac` sesuai tabel bagian 2; `baselineAvailable = Boolean(baseline?.activities)`.
  - Kembalikan `{ day, date: addDays(schedule.startDate, day), bac, pv, ev, ac, sv, cv, spi, cpi, eac, etc, vac, tcpi, baselineAvailable, byPackage: { [pkgId]: { bac, pv, ev, ac } } }` (pembulatan uang ke rupiah bulat, rasio 3 desimal).
- `earnedValueToCSV(ev)`: header `metric,value` atau tabel harian `day,date,pv,ev,ac,spi,cpi` (pilih satu; rekomendasi tabel harian untuk grafik S-curve EVM).

### 3.2 API (`src/web/server.js`)

- `GET /api/earned-value?day=N` → JSON `buildEarnedValue` dengan `day` default `runtime.project.day` atau `schedule.durationDays`; pakai baseline yang tersimpan di runtime (bila ada) dan `visibleIds` dari package visibility (bila server menyimpan; jika tidak, semua elemen).
- `GET /api/export/earned-value.csv` → CSV harian `day,date,pv,ev,ac,spi,cpi` untuk `d = 0..durationDays`.
- `POST /api/element/update` menerima field opsional `progress` (0..1) dan `actualCost` (0..1) per elemen; simpan di runtime dan kembalikan di `/api/state` (`schedule.elements[].progress/actualCost` atau map terpisah).

### 3.3 UI (`src/web/public/app.js`, `index.html`)

- KPI strip: tambah 2 kartu — **EV** (`fmtIDR(ev)`, sub `PV ${fmtIDR(pv)} · AC ${fmtIDR(ac)}`) dan **SPI / CPI** (`${spi.toFixed(2)} / ${cpi.toFixed(2)}`, sub `SV ${fmtIDR(sv)} · CV ${fmtIDR(cv)}`, cls warn bila SPI < 1 atau CPI < 1).
- Panel kanan (atau kartu di tab Cost plan): ringkasan EVM — BAC, PV, EV, AC, SV, CV, SPI, CPI, EAC, ETC, VAC, TCPI + catatan kejujuran CPI by construction.
- Panel elemen terpilih: tambah baris `PV / EV / AC` elemen (pakai `plannedFraction` baseline, `progress`, `actualFrac`).
- Update saat `state.day` berubah (timeline/slider) dan saat baseline/schedule berubah; jangan memanggil endpoint berulang per frame — hitung di client dari `state.schedule` + `state.baseline` atau cache hasil `/api/earned-value?day=` saat day berubah (debounce).
- Toggle Baseline/Current (gap #20) boleh menyusul; EVM tidak bergantung padanya.

### 3.4 Test (`tests/earned-value.test.js`)

1. Unit: schedule demo, `day = durationDays` → `pv = ev = ac = bac`, `spi = cpi = 1`, `sv = cv = 0`, `eac = bac`, `vac = 0`.
2. Unit: `day = 0` → `pv = ev = ac = 0`, rasio 0 (tidak NaN).
3. Baseline bergeser: baseline `endDay` lebih awal dari jadwal aktif pada `day` tengah → `pv > ev`, `spi < 1`.
4. Override `progress`/`actualCost`: elemen dengan `progress = 0.5`, `actualCost = 0.8` → `ev` dan `ac` sesuai, `cpi = ev/ac < 1`.
5. Invariant: `sum(byPackage.*.bac) === bac`; `sv === ev - pv`; `cv === ev - ac`.
6. Web: `GET /api/earned-value?day=60` 200 JSON field lengkap; `GET /api/export/earned-value.csv` 200 text/csv header benar, baris `durationDays + 1`.
7. Regresi: root `npm test` 40/40 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 16/16.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [ ] `npm test` lulus semua (40 + test baru), `deterministic/npm test` 56/56, `cargo test --workspace` 16/16.
- [ ] `curl -s 'localhost:4581/api/earned-value?day=60'` → JSON dengan `bac, pv, ev, ac, sv, cv, spi, cpi, eac, etc, vac, tcpi, baselineAvailable, byPackage`.
- [ ] `curl -s localhost:4581/api/export/earned-value.csv` → header `day,date,pv,ev,ac,spi,cpi`, `durationDays + 1` baris data.
- [ ] CDP/UI: KPI strip menampilkan kartu EV dan SPI/CPI; ubah day → nilai berubah; drag activity di Gantt (baseline tetap) → SPI < 1; catatan "CPI = 1 by construction tanpa input aktual" tampil.
- [ ] Tidak ada NaN/Infinity pada `day = 0` atau `bac = 0`.
- [ ] `docs/replace-all-matrix.md` baris #19 dan tabel fitur 5D diperbarui dengan bukti terukur setelah implementasi.

## 5. Verifikasi baseline reviewer (2026-12-29, `4329d30`)

- Root `npm test` 40/40 pass; `deterministic/npm test` 56/56 pass; `cargo test --workspace --offline` 16/16 pass.
- PR #2 (PDF legend + kop) terverifikasi PASS; tidak ada temuan.
