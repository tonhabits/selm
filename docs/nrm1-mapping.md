# NRM1 Elemental Cost Plan Mapping — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #11 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 1/7/10) — `src/core/nrm1.js`, API `/api/nrm1` + `/api/export/nrm1.csv`, toggle Package/NRM1, `tests/nrm1.test.js`.
Pemilik implementasi: SELM-3 (satu-satunya yang mengubah kode produksi). Dokumen ini disusun reviewer (SELM-2) dari kode aktual `main` `b3c1a9b`.

## 1. Kondisi saat ini (terukur)

- `PACKAGES` 18 id di `src/web/public/app.js:119-138`: `site, groundworks, concrete, frame, stairs, facade, windows, roofing, partitions, finishes, joinery, publichealth, hvac, electrical, fire, lift, carstacker, external`.
- `packageIdForElement(el)` di `src/web/public/app.js:140-171` memetakan elemen → package berdasarkan `type`, `material`, `name`, `layer`:
  - `road` → `external`; `floor` → `groundworks` (concrete) / `finishes`; `column|beam` → `frame` (wood/steel) / `concrete`; `stair` → `stairs`; `wall` → `facade` (brick/glass) / `partitions`; `window|door` → `windows`; `roof` → `roofing`; `asset` → `carstacker` (nama mengandung "car") / `external` (tree) / `joinery`; `mep` → `electrical|publichealth|hvac|fire` via layer `M-ELEC|M-PLUMB|M-HVAC|M-FIRE` (default `electrical`); `label|polyline|sunlight` → `site`; default `external`.
- `packageTotals()` (`app.js:214-224`) menjumlahkan `cost` dan `count` per package dari `state.schedule.elements`.
- Cost plan UI (`renderCostPlan`, `app.js:2034-2057`): tabel 18 package (Package / Elemen / Cost / %), 11 rate input material (`DEFAULT_RATES` di `src/core/schedule.js:10-23`), 3 on-cost input (`prelims` 10%, `overheads` 5%, `risk` 4%), total base + on-costs + cost/m².
- Export CSV yang ada: `/api/export/schedule.csv`, `takeoff.csv`, `bom.csv`, `cashflow.csv` (`src/web/server.js:214-270`).
- Belum ada: modul NRM1, baris NRM1 di UI, endpoint `/api/nrm1`, export `nrm1.csv`.

## 2. Mapping package → NRM1 group element

NRM1 (RICS New Rules of Measurement 1) group elements 0–13. Kolom "SELM package" adalah 18 package yang sudah ada; tidak ada package baru yang diperlukan untuk mapping ini.

| NRM1 | Group element | SELM package | Sub-elemen NRM1 (indikatif) | Catatan |
| --- | --- | --- | --- | --- |
| 0 | Facilitating works | `site` (elemen `label`/`polyline`/`sunlight` tidak berbiaya) | 0.1 Site preparation, 0.2 Temporary works | Elemen `site` berbiaya 0 di model sekarang; baris tetap tampil `—` |
| 1 | Substructure | `groundworks`, `concrete` | 1.1 Substructure, 1.2 Podium | `floor` concrete → `groundworks`; `column`/`beam` non-wood/steel → `concrete` |
| 2 | Superstructure | `frame`, `stairs`, `facade`, `windows`, `roofing`, `partitions` | 2.1 Frame, 2.2 Upper floors, 2.3 Roof, 2.4 Stairs & ramps, 2.5 External walls, 2.6 Windows & external doors, 2.7 Internal walls & partitions, 2.8 Internal doors | `frame`→2.1, `roofing`→2.3, `stairs`→2.4, `facade`→2.5, `windows`→2.6, `partitions`→2.7 |
| 3 | Internal finishes | `finishes` | 3.1 Wall finishes, 3.2 Floor finishes, 3.3 Ceiling finishes | `floor` non-concrete → `finishes` |
| 4 | Fittings, furnishings and equipment | `joinery` | 4.1 Fittings, furnishings & equipment | `asset` non-car/tree → `joinery` |
| 5 | Services | `publichealth`, `hvac`, `electrical`, `fire`, `lift`, `carstacker` | 5.1 Sanitary, 5.2/5.3 HVAC, 5.4/5.5 Electrical & PV, 5.6 Fire, 5.7 Lift, 5.8 Car stacker | Package MEP saat ini 0 elemen (gap #1); baris tampil `—` |
| 6 | Prefabricated buildings and building units | — | 6.1–6.4 | Tidak ada package; baris 0 |
| 7 | Work to existing buildings | — | 7.1–7.6 | Tidak ada package; baris 0 |
| 8 | External works | `external` | 8.1 Site works, 8.2 Roads/paving, 8.3 Landscaping | `road` → `external`; `asset` tree → `external`; default elemen tak dikenal → `external` |
| 9 | Main contractor's preliminaries | on-cost `prelims` (10%) | 9.1–9.7 | Persentase dari base cost plan, bukan elemen |
| 10 | Main contractor's overheads and profit | on-cost `overheads` (5%) | 10.1–10.2 | Persentase dari base cost plan |
| 11 | Project/design team fees | — | 11.1–11.8 | Tidak ada input; baris 0 (opsional: input baru di fase berikut) |
| 12 | Other development/project costs | — | 12.1–12.8 | Tidak ada input; baris 0 |
| 13 | Risks | on-cost `risk` (4%) | 13.1–13.5 | Persentase dari base cost plan; sama dengan `RISKS` expected value di tab Basis |

Catatan kejujuran: video 10 menampilkan baris "1 Substructure … 13 VAT". VAT/pajak **bukan** group element NRM1; di spesifikasi ini baris 13 = Risks (NRM1), dan VAT bila ditampilkan harus sebagai baris terpisah di luar 0–13 (opsional, default off). Jangan mengklaim VAT sebagai NRM1.

## 3. Mapping rate material → package → NRM1

`DEFAULT_RATES` (`src/core/schedule.js:10-23`): `brick, concrete, wood, glass, steel, tile, asphalt, plaster, fabric, grass, water, default`.

| Material | Package utama (via `packageIdForElement`) | NRM1 |
| --- | --- | --- |
| `brick` | `facade` (wall brick) | 2.5 |
| `concrete` | `groundworks` (floor), `concrete` (column/beam) | 1 |
| `wood`, `steel` | `frame` (column/beam), `joinery` (asset) | 2.1 / 4 |
| `glass` | `facade` (wall glass), `windows` (window) | 2.5 / 2.6 |
| `tile` | `finishes` (floor non-concrete) | 3 |
| `asphalt` | `external` (road) | 8 |
| `plaster` | `partitions` (wall non-brick/glass) | 2.7 |
| `fabric` | `joinery` (asset) | 4 |
| `grass`, `water` | `external` (asset/road) | 8 |
| `default` | fallback `external` | 8 |

## 4. Spesifikasi implementasi (untuk SELM-3)

### 4.1 Modul `src/core/nrm1.js`

Ekspor:

- `NRM1_GROUPS`: array 14 item `{ code: "0".."13", name, packages: [...] }` sesuai tabel bagian 2.
- `NRM1_BY_PACKAGE`: map `packageId -> code` (satu package → satu group; `site` → `"0"`, `groundworks`/`concrete` → `"1"`, `frame` → `"2"`, dst.).
- `packageIdForElement(el)`: pindahkan dari `app.js` ke modul core (atau impor ulang) agar server dan UI memakai mapping yang sama — jangan duplikasi logika.
- `buildNRM1CostPlan(schedule, { onCosts = { prelims: 10, overheads: 5, risk: 4 } } = {})`:
  - Hitung `baseCost` per package dari `schedule.elements` (sama dengan `packageTotals`).
  - Agregasi ke group 0–13; group tanpa elemen → `cost: 0, count: 0`.
  - On-costs: `prelims` → 9, `overheads` → 10, `risk` → 13, masing-masing `baseCost * pct / 100` (base = total semua elemen, bukan per group).
  - Kembalikan `{ rows: [{ code, name, cost, count, pctOfBase, packages: [{ id, name, cost, count }] }], baseCost, onCosts, projectCost, areaM2, costPerM2 }`.
  - Invariant: `sum(rows[0..8].cost) === baseCost`; `sum(rows[9,10,13].cost) === onCosts.amount`; `projectCost === baseCost + onCosts.amount`.

### 4.2 API (`src/web/server.js`)

- `GET /api/nrm1` → JSON hasil `buildNRM1CostPlan(runtime.ensureSchedule(), { onCosts: runtime.project.onCosts })` (pakai on-costs aktif di state; default 10/5/4).
- `GET /api/export/nrm1.csv` → CSV kolom `nrm1_code,nrm1_name,package,cost_idr,count,pct_of_base`; baris per package di dalam group + subtotal group; header `content-disposition: attachment; filename="selm-nrm1.csv"`.
- Tambahkan link "NRM1 CSV" di daftar export UI (`app.js` sekitar baris 356-371).

### 4.3 UI Cost plan (`src/web/public/app.js`, `index.html`)

- Tambah toggle dua tombol di header Cost plan: `Package` (default, perilaku sekarang) dan `NRM1`.
- Mode NRM1: render 14 baris group 0–13 (code + name + elemen + cost + % of base), group dengan cost 0 tampil `—`; on-cost rows 9/10/13 memakai nilai on-cost aktif; total project cost & cost/m² sama dengan mode Package.
- Pertahankan 11 rate input dan 3 on-cost input di kedua mode; edit rate/on-cost harus me-render ulang tabel NRM1.
- Jangan ubah perilaku mode Package (test CDP yang ada harus tetap lulus).

### 4.4 Test (`tests/nrm1.test.js`)

1. Unit: `buildNRM1CostPlan` pada design demo → 14 rows, invariant jumlah = baseCost, on-costs = 19% default, `projectCost` = base + on-costs.
2. Mapping: `packageIdForElement` untuk tiap tipe (`floor` concrete/non, `column` wood/steel/concrete, `wall` brick/plaster, `mep` layer M-ELEC/M-PLUMB/M-HVAC/M-FIRE, `asset` car/tree/sofa, `road`, `label`) → package & NRM1 code yang benar.
3. Web: `GET /api/nrm1` 200 JSON 14 rows; `GET /api/export/nrm1.csv` 200 text/csv dengan header benar dan jumlah baris sesuai.
4. Regresi: `npm test` tetap 40/40 + test baru; `cargo test --workspace` tetap 15/15.

## 5. Kriteria penerimaan (verifikasi reviewer)

- [ ] `npm test` lulus semua (40 + test baru), `cargo test --workspace` 15/15.
- [ ] `curl -s localhost:4581/api/nrm1 | node -e ...` → 14 rows, invariant jumlah cocok, `projectCost` sama dengan KPI project cost di `/api/state`.
- [ ] `curl -s localhost:4581/api/export/nrm1.csv` → header `nrm1_code,nrm1_name,package,cost_idr,count,pct_of_base`.
- [ ] CDP/UI: toggle Package ↔ NRM1 di tab Cost plan; mode NRM1 menampilkan 14 baris; edit rate brick ×2 mengubah cost NRM1 group 2.5 dan total; undo mengembalikan.
- [ ] Tidak ada package yang hilang: setiap dari 18 package muncul di tepat satu group 0–8 (kecuali on-cost 9/10/13).
- [ ] `docs/replace-all-matrix.md` baris #11 dan tabel fitur 5D diperbarui dengan bukti terukur setelah implementasi.

## 6. Verifikasi baseline reviewer (2026-12-29, `b3c1a9b`)

- `npm test` → 40/40 pass, 0 fail.
- `cd deterministic/rust && cargo test --workspace --offline` → 15 pass, 0 fail (core parity 3, formats 4, nano parity 3, render 5).
- `gh pr list -R tonhabits/selm --state all` → tidak ada PR merged baru setelah `b3c1a9b` (PR #1 1.9.0 sudah merged sebelumnya).
- Tidak ada temuan verifikasi baru.
