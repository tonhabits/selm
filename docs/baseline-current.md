# Baseline / Current Toggle — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #20 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10) — `src/core/baseline.js`, API `/api/baseline` + `/api/baseline/reset`, toggle Current/Baseline + Capture/Reset di Programme, cash flow baseline, `tests/baseline.test.js`.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `6a0881b`.

## 1. Kondisi saat ini (terukur)

- `state.baseline` di `src/web/public/app.js:2381-2386` (saat `refreshState` pertama):
  `{ durationDays, totalCost, activities: { [id]: { startDay, endDay } } }` — belum menyimpan `cost` per aktivitas.
- `renderProgramme` (`app.js:1928-1940`): bar baseline abu (`m5-gantt-base`) digambar di belakang bar aktif; label `Baseline` ada di legend (`index.html:226-231`).
- KPI `renderKpis` (`app.js:1715-1724`): `Time impact = (schedule.durationDays - baseline.durationDays) / 7`.
- `renderCashflowView` (`app.js:1985-1994`): selalu memakai `state.cashflow` jadwal aktif.
- `updateScheduleActivity` (`app.js:1974-1983`): drag Gantt → `POST /api/schedule/update`; baseline tidak berubah.
- Belum ada: toggle Current/Baseline, ringkasan selisih biaya & durasi, cash flow baseline, persistensi baseline di server.

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Data baseline

Perluas baseline (client + runtime) agar cukup untuk cash flow & EVM:

```
baseline = {
  capturedAt: ISO string,
  startDate: "YYYY-MM-DD",
  durationDays: number,
  totalCost: number,
  rates: { ... },                       // snapshot rates saat capture
  activities: { [id]: { startDay, endDay, cost } },
}
```

- Saat `refreshState` pertama: capture otomatis seperti sekarang, tapi sertakan `cost`, `startDate`, `rates`, `capturedAt`.
- Runtime (`src/agent/runtime.js`): `project.baseline` sudah ada; tambah endpoint:
  - `POST /api/baseline` → capture baseline dari `ensureSchedule()` aktif, simpan di `project.baseline`, kembalikan `{ ok: true, baseline }`.
  - `POST /api/baseline/reset` → `project.baseline = null` (capture ulang otomatis di client).
  - `GET /api/state` sudah mengembalikan `baseline`? Pastikan `baseline` disertakan di `/api/state` (saat ini hanya `runtime.project` di save/load).
- Load/Save copy JSON menyertakan baseline (runtime `saveToFile`/`loadFromFile` sudah menyertakan `baseline`).

### 2.2 Modul `src/core/baseline.js`

- `baselineCashFlow(schedule, baseline, opts)` → struktur sama dengan `buildCashFlow` (`daily`, `cumulative`, `points`, `totalCost`) tetapi memakai `baseline.activities[id].{startDay,endDay}` dan `cost` baseline (fallback `e.cost`).
- `baselineDiff(schedule, baseline)` → `{ available, baselineDurationDays, currentDurationDays, deltaDays, deltaWeeks, baselineCost, currentCost, deltaCost, pctCost, baselineEndDate, currentEndDate, shiftedActivities }` (`shiftedActivities` = daftar id yang start/end berubah).

### 2.3 UI (`app.js`, `index.html`)

- Di header Programme: toggle dua tombol `data-m5-bmode="current|baseline"` (state `state.baselineMode`, default `current`), plus tombol `Capture baseline` (`POST /api/baseline`, lalu refresh) dan `Reset baseline`.
- Mode `current` (default): perilaku sekarang (bar aktif + bar baseline abu di belakang).
- Mode `baseline`: bar utama = bar baseline (warna phase), bar aktif tipis/putus-putus sebagai ghost; header menampilkan `Baseline`; tanggal Start/Finish di kolom memakai baseline; drag dinonaktifkan (atau tetap boleh tetapi mode kembali ke current setelah update).
- Ringkasan selisih (kartu di bawah header Programme atau panel kanan): `Completion: baseline <date> → current <date> (+N hari / +N wks)` dan `Total cost: baseline Rp X → current Rp Y (Δ Rp Z, ±P%)`; warna warn bila delta > 0.
- Cash flow: ikut `state.baselineMode` — mode baseline memakai `baselineCashFlow`; judul/meta menyebut `Baseline`.
- Gantt + KPI + EVM + cash flow harus re-render saat toggle diklik tanpa reload halaman.

### 2.4 Test (`tests/baseline.test.js`)

1. Unit `baselineDiff`: baseline sama dengan current → delta 0; setelah `POST /api/schedule/update` menggeser satu aktivitas +10 hari → `deltaDays`/`shiftedActivities` benar, `currentEndDate` berubah.
2. Unit `baselineCashFlow`: total `cumulative[last]` = total cost baseline; `daily` tidak negatif; bentuk sama dengan `buildCashFlow`.
3. Web: `POST /api/baseline` → 200 + baseline tersimpan; `/api/state` memuat baseline; `POST /api/baseline/reset` → baseline null; capture ulang.
4. UI markup: `index.html` memuat `data-m5-bmode="current"` dan `data-m5-bmode="baseline"`; `app.js` memuat handler toggle + `baselineDiff`.
5. Regresi: root `npm test` 49/49 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [ ] Test lulus semua (49 + test baru), deterministic 56/56, cargo 17/17.
- [ ] `POST /api/baseline` → `GET /api/state` memuat `baseline.activities[id].cost`; setelah `POST /api/schedule/update` delta muncul di `/api/state`/diff.
- [ ] CDP/UI (atau tes markup/wiring bila headless hang): toggle Current ↔ Baseline mengubah Gantt, cash flow, dan ringkasan; `Capture baseline` memperbarui baseline; `Reset baseline` mengosongkan.
- [ ] Mode `current` tidak mengubah perilaku default (baseline bar tetap ada, drag tetap jalan, undo tetap jalan).
- [ ] `docs/replace-all-matrix.md` baris #20 + tabel fitur 5D diperbarui dengan bukti terukur.
