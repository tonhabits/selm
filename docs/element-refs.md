# Drawing Ref / Cost Plan Ref di Panel Elemen — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #21 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 7 "Click any part") — `src/core/element-refs.js`, API `GET /api/element/refs?id=`, chip Drawing ref + Cost plan ref di panel elemen, `tests/element-refs.test.js`.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `6a0881b`.

## 1. Kondisi saat ini (terukur)

- `renderInspector` (`src/web/public/app.js:712-750`) dan `renderSelected5D` (`app.js:1798-1820`) menampilkan: Package, Schedule item, Float/critical, Cost, Budget (package), Spent to date, PV/EV/AC, Remaining. Belum ada drawing ref atau cost plan ref.
- `SHEETS` (`app.js:1677-1688`) — 10 sheet: `A-101` Ground floor, `A-102` Roof plan, `A-103` Sections, `A-201` Elevations, `A-202` Site plan, `A-301` Takeoff & cost, `A-302` BOM / cut list, `A-401` Schedules, `A-402` Details, `A-001` Cover.
- `src/core/sheets.js:446-455` — daftar sheet server yang sama (A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402).
- `src/core/nrm1.js` — `packageIdForElement(el)`, `PACKAGES`, `NRM1_BY_PACKAGE` (18 package → NRM1 0–13).
- Tab Drawings: `state.sheetId`, `loadSheet(id)` (`app.js:1885-1900`), `#m5-sheet-tabs` (`data-sheet`).

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Modul `src/core/element-refs.js`

Ekspor deterministik (tanpa state):

- `drawingRefsForElement(el)` → array `{ id, label }` sheet yang relevan, urut prioritas:
  - `wall`, `column`, `beam`, `floor`, `stair`, `window`, `door` → `A-101` Ground floor; plus `A-402` Details (wall/floor/roof/column/beam/stair) atau `A-401` Schedules (window/door).
  - `roof` → `A-102` Roof plan + `A-402` Details.
  - `stair` → `A-103` Sections + `A-402` Details.
  - `asset` → `A-101` + `A-202` (bila di luar footprint) / `A-402`.
  - `road`, `label`, `polyline`, `sunlight` → `A-202` Site plan (label → `A-001` Cover + `A-202`).
  - fallback: `A-101`.
  - Elemen dengan `el.params?.level` > 1 tetap `A-101` (catatan: sheet per lantai belum ada — gap multi-sheet per lantai di Rust roadmap; jangan mengklaim sheet lantai).
- `costPlanRefForElement(el)` → `{ packageId, packageName, nrm1Code, nrm1Name, rowKey }` dari `packageIdForElement` + `NRM1_BY_PACKAGE` + `NRM1_GROUPS` (`rowKey` = `"package:<id>"` dan `"nrm1:<code>"`).
- `elementRefs(el)` → `{ drawings: [...], costPlan: {...} }`.

### 2.2 API (`src/web/server.js`)

- `GET /api/element/refs?id=<elementId>` → 200 `{ ok: true, elementId, drawings, costPlan }`; 404 bila elemen tidak ada.
- (Opsional) sertakan `refs` di `GET /api/elements/:id` bila sudah ada; jangan membengkakkan `/api/state`.

### 2.3 UI (`app.js`)

- Di `renderInspector` dan `renderSelected5D`, tambah dua baris `kv`:
  - `Drawing ref`: chip tombol per sheet (`A-101`, `A-402`) dengan `data-open-sheet="A-101"`; klik → `switchTab("drawings")` (via `switchM5Tab`/tab 5D) + `state.sheetId = id` + `loadSheet(id)` + `renderDrawings()`.
  - `Cost plan ref`: `${packageName} · NRM1 ${code} ${nrm1Name}` (mis. `Façade & screens · NRM1 2 Superstructure`); klik (opsional) → `switchTab("model5d")` + tab `costplan` + mode NRM1 (`state.costPlanMode = "nrm1"`).
- Pastikan `elementRefs` tersedia di browser: import dari `/core/element-refs.js` (server sudah menyajikan `/core/*.js` via regex aman).

### 2.4 Test (`tests/element-refs.test.js`)

1. Unit: tiap tipe elemen (`wall`, `floor`, `column`, `beam`, `stair`, `roof`, `window`, `door`, `asset`, `road`, `label`) → drawing refs tidak kosong dan semua id ada di daftar 10 sheet.
2. Unit: `costPlanRefForElement` untuk tiap package contoh → `nrm1Code` = `NRM1_BY_PACKAGE[packageId]`, `nrm1Name` cocok dengan `NRM1_GROUPS`.
3. Web: `GET /api/element/refs?id=<id>` 200 struktur benar; id tidak dikenal → 404; `/core/element-refs.js` 200.
4. UI markup/wiring: `app.js` memuat `data-open-sheet` dan `Cost plan ref`; `index.html` tidak perlu elemen baru (panel dinamis).
5. Regresi: root `npm test` 49/49 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [ ] Test lulus semua; `GET /api/element/refs?id=...` 200 dengan `drawings` + `costPlan`.
- [ ] Panel elemen (inspector + selected 5D) menampilkan Drawing ref dan Cost plan ref; klik chip membuka sheet yang benar di tab Drawings.
- [ ] Tidak ada klaim sheet lantai ganda (multi-sheet per lantai belum ada).
- [ ] `docs/replace-all-matrix.md` baris #21 + tabel fitur 5D diperbarui dengan bukti terukur.
