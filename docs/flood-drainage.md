# Flood / Drainage Simulation — Spesifikasi & Bukti

Status: **diimplementasikan (1.14.0)** — gap #4 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 6 "flood simulation". Implementasi: `src/core/flood.js`, tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; test `tests/flood.test.js` 5/5.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `80bf3f4`.

## 1. Kondisi saat ini (terukur)

- `src/core/` belum punya modul hidrologi/drainase (tidak ada `flood.js`/`drainage.js`); `src/core/verify.js` hanya cek geometri/overlap dan warning non-blocking MEP/temporary works di luar bbox.
- Data yang sudah tersedia untuk menghitung catchment:
  - `src/core/takeoff.js` → `buildTakeoff(design)` menghitung `floorAreaM2` (dari `params.polygon` tipe `floor`), `roofAreaM2`, `roadAreaM2`, `grassM3` (material `grass`), `waterM3` (material `water`).
  - Material di `src/core/materials.js`: `asphalt` (road), `grass` (landscape), `water`, `tile` (roof), `concrete`, `steel`, `wood`, `glass`, `brick`, `plaster`, `fabric`.
  - Tipe elemen: `wall`, `floor`, `roof`, `label`, `column`, `beam`, `asset`, `mep`, `temp`, `sunlight`.
- Pola yang sudah dipakai fitur tetangga (ikuti persis): modul murni di `src/core/<x>.js` + tool `selm.<x>.*` di `src/agent/tools.js`, API `GET /api/<x>` + `GET /api/export/<x>.csv` di `src/web/server.js`, ringkasan di tab **Basis**, tes `tests/<x>.test.js` (node:test).
- Acuan API identik: `GET /api/temp-works` + `GET /api/export/temp-works.csv` (`docs/temporary-works.md`), `GET /api/stress` + `/api/export/stress.csv` (`docs/stress-test.md`).

## 2. Model & formula (metode rasional, satuan m, mm, L/s)

Catatan kejujuran: ini **perhitungan hidrologi statis metode rasional** — bukan simulasi hidrodinamika 2D, tidak ada routing aliran di permukaan, tidak ada hidraulika jaringan pipa, tidak ada model infiltrasi Green–Ampt.

### 2.1 Koefisien runoff permukaan (`SURFACE_RUNOFF`)

| Permukaan | Penentuan | C |
| --- | --- | ---: |
| `roof` | tipe `roof`, atau material `tile` | 0.90 |
| `road` | material `asphalt`, atau tipe `road` | 0.85 |
| `paving` | tipe `floor` (hardstanding) | 0.85 |
| `water` | material `water` | 1.00 |
| `grass` | material `grass` | 0.15 |
| `other` | sisanya | 0.50 |

### 2.2 Intensitas hujan (`RAINFALL_EVENTS`, deterministik)

| Nama | `mmPerHour` | `durationMin` |
| --- | ---: | ---: |
| `2yr` | 60 | 60 |
| `5yr` | 90 | 60 |
| `10yr` | 120 | 60 |
| `100yr` | 200 | 60 |

Default analisis: `rainfallMmPerHour = 100` (dipakai bila tidak ada argumen), `durationMin = 60`, `infiltrationMmPerHour = 12`, `drainCapacityLps = 10`.

### 2.3 Formula

- `areaHa = totalAreaM2 / 10000`
- `rainfallM3 = (rainfallMmPerHour / 1000) × (durationMin / 60) × totalAreaM2`
- `weightedC = Σ (C_surface × A_surface) / totalAreaM2`
- `runoffM3 = Σ (C_surface × A_surface × rainfallMmPerHour/1000 × durationMin/60)`
- `peakFlowLps = weightedC × rainfallMmPerHour × areaHa / 0.36` (rasional: `Q(m³/s) = C·i·A(ha)/360`)
- `infiltrationLps = (A_perviousM2 × infiltrationMmPerHour/1000) × 1000 / (durationMin × 60)` dengan `A_pervious` = jumlah area `grass`
- `drainRequiredLps = max(0, peakFlowLps − infiltrationLps)`
- `storageM3 = max(0, runoffM3 − drainCapacityLps × durationMin × 60 / 1000)`
- `pondingDepthMm = totalAreaM2 > 0 ? (storageM3 / totalAreaM2) × 1000 : 0`
- `pass = peakFlowLps <= drainCapacityLps`; `status = pass ? "ok" : "under-capacity"`
- Semua angka output dibulatkan 3 desimal; pembulatan hanya saat output (bukan di tengah rumus).

### 2.4 Contoh terverifikasi reviewer (uji acuan)

Catchment buatan: `roof 60 m²` (C 0.90), `road 20 m²` (C 0.85), `grass 100 m²` (C 0.15) → `totalAreaM2 = 180`.
`rainfallMmPerHour = 100`, `durationMin = 60`, `infiltrationMmPerHour = 12`.

- `rainfallM3 = 18` (18.000 L); `weightedC = 86/180 = 0.478` (0.47778 eksak)
- `runoffM3 = 8.6`; `areaHa = 0.018`; `peakFlowLps = 2.389` (2.38889 eksak)
- `infiltrationLps = 0.333` (0.33333 eksak); `drainRequiredLps = 2.056`
- Kasus A (`drainCapacityLps = 15`): `storageM3 = 0`, `pondingDepthMm = 0`, `pass = true`
- Kasus B (`drainCapacityLps = 2`): `storageM3 = 1.4`, `pondingDepthMm = 7.778`, `pass = false`, `status = "under-capacity"`

## 3. Spesifikasi implementasi (untuk SELM-3)

### 3.1 Modul `src/core/flood.js`

Ekspor:

- `SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `DEFAULT_FLOOD_INPUTS` (`{ rainfallMmPerHour: 100, durationMin: 60, infiltrationMmPerHour: 12, drainCapacityLps: 10 }`).
- `surfaceClass(el)` → salah satu kunci `SURFACE_RUNOFF` (aturan tabel 2.1).
- `catchments(design)` → `{ surfaces: [{ key, areaM2, c }], totalAreaM2, perviousAreaM2, weightedC }`.
  Area dari geometri elemen: `floor`/`roof` → `polygonArea(params.polygon)/1e6` (fallback `params.areaM2` bila ada); elemen lain → luas proyeksi XY dari `solidsBounds` (`(maxX-minX) × (maxY-minY) / 1e6`). Sel `sunlight` dan `label` diabaikan. Tipe `mep`/`temp` masuk `other`.
- `floodAnalysis(design, inputs = {})` → `{ ok, inputs, catchments, rainfallM3, runoffM3, weightedC, peakFlowLps, infiltrationLps, drainRequiredLps, drainCapacityLps, storageM3, pondingDepthMm, status, pass, warnings, errors }`. Validasi: `rainfallMmPerHour`, `durationMin`, `drainCapacityLps` harus finite `> 0`; `infiltrationMmPerHour` finite `>= 0`; input invalid → `{ ok: false, errors: [...] }` tanpa throw. `totalAreaM2 === 0` → `ok: false`, `errors: ["No catchment area in design"]`.
- `floodToCSV(result)` → header `surface,area_m2,runoff_coefficient,runoff_m3` + satu baris per surface yang ada (deterministik, urut kunci `SURFACE_RUNOFF`), lalu baris ringkasan `TOTAL,totalAreaM2,weightedC,runoffM3` dan `SUMMARY,,,` dst — minimal header + baris: `surface,area_m2,runoff_coefficient,runoff_m3`.
- `floodSummary(design, inputs = {})` → ringkasan satu baris untuk UI: `{ peakFlowLps, drainCapacityLps, storageM3, pondingDepthMm, pass, status }`.

### 3.2 Tool & API

- Tool `selm.flood.analyze` (args `{ rainfallMmPerHour?, durationMin?, infiltrationMmPerHour?, drainCapacityLps?, event? }`; `event` salah satu `RAINFALL_EVENTS` yang mengisi `rainfallMmPerHour`/`durationMin`) → hasil `floodAnalysis` + `warnings`; tidak throw.
- Tool `selm.flood.report` (args kosong/opsional) → `{ ok, results: [analyze untuk tiap RAINFALL_EVENTS] , worst: {...}, failing: [...] }` — untuk keempat event sekaligus.
- API: `GET /api/flood?rainfallMmPerHour=&durationMin=&infiltrationMmPerHour=&drainCapacityLps=&event=` → JSON `floodAnalysis`; input invalid → 400 `{ ok: false, errors }`; `GET /api/export/flood.csv` → `text/csv`, attachment `selm-flood.csv`; `GET /api/flood/summary` → `floodSummary` (dipakai kartu UI).
- Tool + route modul browser lewat route generik `/core/*.js` yang sudah ada (tanpa perubahan server lain).

### 3.3 UI (minimal, tab Basis)

- Kartu baru **Flood / drainage** (`#m5-flood`) di tab Basis: input `rainfallMmPerHour` (`#flood-rainfall`, default 100), `drainCapacityLps` (`#flood-drain`), tombol **Analyze** (`#btn-flood-analyze`) → memanggil `GET /api/flood/...`, menampilkan `peakFlowLps`, `drainCapacityLps`, `runoffM3`, `storageM3`, `pondingDepthMm`, badge `PASS`/`UNDER-CAPACITY`, plus tautan unduh `selm-flood.csv`.
- Catatan kejujuran ditampilkan di kartu: "Metode rasional statis — bukan simulasi hidrodinamika/banjir 2D."
- Jangan ubah perilaku tab/panel lain; bila `totalAreaM2 = 0` tampilkan pesan error, bukan crash.

### 3.4 Test (`tests/flood.test.js`)

1. Contoh reviewer catchment buatan (roof 60 / road 20 / grass 100): `totalAreaM2 180`, `weightedC 0.478`, `rainfallM3 18`, `runoffM3 8.6`, `peakFlowLps 2.389`, `infiltrationLps 0.333`, `drainRequiredLps 2.056` (toleransi 1e-3).
2. Kasus A (`drainCapacityLps: 15`) → `pass true`, `storageM3 0`, `pondingDepthMm 0`; Kasus B (`drainCapacityLps: 2`) → `pass false`, `storageM3 1.4`, `pondingDepthMm 7.778`, `status "under-capacity"`.
3. `surfaceClass` + `catchments(design)`: desain demo (10×8 m) → `totalAreaM2 > 0`, `weightedC` antara 0 dan 1; material `grass` → C 0.15; `asphalt` → C 0.85; `floor` → 0.85; elemen `sunlight`/`label` tidak dihitung.
4. Validasi: `rainfallMmPerHour: 0` / `-5` / `NaN` → `ok false` + `errors`; desain tanpa catchment (`{ elements: [] }`) → `ok false`, error "No catchment area in design".
5. Web/tool: `selm.flood.analyze` ok + field lengkap; `selm.flood.report` → 4 results; `GET /api/flood?rainfallMmPerHour=100` 200; `GET /api/export/flood.csv` header `surface,area_m2,runoff_coefficient,runoff_m3`; markup Basis memuat `m5-flood` + `btn-flood-analyze`; `/core/flood.js` 200.
6. Regresi: root `npm test` 85/85 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [x] Test lulus semua (85 + test baru), deterministic 56/56, cargo 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- [x] Angka contoh reviewer cocok persis: `weightedC 0.478`, `rainfallM3 18`, `runoffM3 8.6`, `peakFlowLps 2.389`, `storageM3 1.4` + `pondingDepthMm 7.778` pada kapasitas 2 L/s.
- [x] `GET /api/flood` + `selm.flood.analyze` mengembalikan `ok` + metrik; input invalid → 400/`ok false` dengan pesan jelas, bukan crash; desain tanpa area → error jelas.
- [x] Kartu Flood / drainage di tab Basis tampil + tombol Analyze bekerja; catatan kejujuran (rasional statis, bukan simulasi 2D) ada di UI dan di dokumen.
- [x] CSV `selm-flood.csv` header benar dan deterministik (urutan baris stabil).
- [x] `docs/replace-all-matrix.md` baris #4 (dan baris matriks video 6) diperbarui dengan bukti terukur; entri `CHANGELOG.md` + release notes + versi ikut di PR (aturan owner 2026-12-29 16:05 UTC).

## 5. Bukti implementasi (1.14.0)

- **Modul**: `src/core/flood.js` — `SURFACE_RUNOFF` (roof 0.90, road 0.85, paving 0.85, water 1.00, grass 0.15, other 0.50), `RAINFALL_EVENTS` (`2yr` 60 mm/jam, `5yr` 90, `10yr` 120, `100yr` 200; durasi 60 mnt), `DEFAULT_FLOOD_INPUTS` (100 mm/jam, 60 mnt, infiltrasi 12 mm/jam, kapasitas drain 10 L/s), `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`.
- **Angka uji acuan** (roof 60 m² + road 20 m² + grass 100 m², 100 mm/jam, 60 mnt, infiltrasi 12 mm/jam): `totalAreaM2 180`, `areaHa 0.018`, `weightedC 0.478`, `rainfallM3 18`, `runoffM3 8.6`, `peakFlowLps 2.389`, `infiltrationLps 0.333`, `drainRequiredLps 2.056`; kasus A kapasitas 15 L/s → `pass true`, `storageM3 0`, `pondingDepthMm 0`; kasus B kapasitas 2 L/s → `pass false`, `storageM3 1.4`, `pondingDepthMm 7.778`, `status "under-capacity"`.
- **Validasi**: `rainfallMmPerHour` 0/-5/NaN, `durationMin` 0, `drainCapacityLps` -1, `infiltrationMmPerHour` -1, event tidak dikenal → `ok:false` + errors (tanpa throw); desain tanpa area → `ok:false` + `"No catchment area in design"`; `surfaceClass` mengabaikan `sunlight`/`label`; `mep`/`temp` masuk `other`.
- **Tool/API**: `selm.flood.analyze` (field lengkap + warnings), `selm.flood.report` → 4 event + `worst` + `failing`; `GET /api/flood` 200 / input invalid 400, `GET /api/flood/summary` 200, `GET /api/export/flood.csv` attachment `selm-flood.csv` header `surface,area_m2,runoff_coefficient,runoff_m3` + baris `TOTAL`/`SUMMARY` deterministik.
- **UI**: kartu **Flood / drainage** (`#m5-flood`) di tab Basis — input `#flood-rainfall` (default 100) + `#flood-drain` (default 10), tombol `#btn-flood-analyze` (**Analyze**), hasil peak flow / kapasitas / runoff / storage / ponding + badge PASS/UNDER-CAPACITY, tautan unduh `selm-flood.csv`, catatan kejujuran "Metode rasional statis — bukan simulasi hidrodinamika/banjir 2D."
- **Test**: `tests/flood.test.js` 5/5; root `npm test` **95/95**; deterministic `npm test` 56/56; `cargo test --workspace` 17/17; `scripts/verify.sh` VERIFY_OK.
- **Catatan jujur**: perhitungan hidrologi statis metode rasional — bukan simulasi hidrodinamika 2D, tanpa routing aliran permukaan, tanpa hidraulika jaringan pipa, tanpa model infiltrasi Green–Ampt; koefisien runoff tabel tetap, bukan kalibrasi lapangan.
