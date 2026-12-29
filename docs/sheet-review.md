# Agree / Clear Sheet Review — Spesifikasi & Bukti

Status: **spesifikasi siap implementasi** (gap #22 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 6 "10 sheets, 12 pages — Agree/Clear checkboxes").
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `6a0881b`.

## 1. Kondisi saat ini (terukur)

- `SHEETS` (`src/web/public/app.js:1677-1688`) — 10 sheet: `A-101`, `A-102`, `A-103`, `A-201`, `A-202`, `A-301`, `A-302`, `A-401`, `A-402`, `A-001`.
- Tab Drawings (`src/web/public/index.html:204-220`): `#m5-sheet-tabs`, `#m5-sheet-host`, `#m5-sheet-overlay`, `#m5-sheet-title`, `#m5-sheet-full`.
- `renderDrawings` / `loadSheet` / `renderDrawingsProgress` (`app.js:1878-1912`): tab per sheet, load `/api/export/sheet-<id>.svg`, overlay progress; belum ada status review.
- Server: `GET /api/export/sheet-<id>.svg` (`server.js:307-315`), `GET /api/export/sheets.html`, `generateSheets` (`src/core/sheets.js:438-475`).
- Belum ada: status review per sheet (Agree/Clear), badge di tab, ringkasan, persistensi, export review.

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Data & modul `src/core/sheet-review.js`

- Status per sheet: `"pending" | "agreed" | "cleared"` (default `pending`).
- Bentuk data: `{ [sheetId]: { status, note, updatedAt } }`; hanya sheet id yang valid (`A-001`, `A-101`, `A-102`, `A-103`, `A-201`, `A-202`, `A-301`, `A-302`, `A-401`, `A-402`).
- Ekspor:
  - `SHEET_IDS` (10 id) — konsisten dengan `SHEETS` di app.js dan `generateSheets`.
  - `normalizeReview(map)` → map lengkap 10 sheet dengan default `pending`.
  - `setSheetReview(review, id, { status, note })` → validasi id (throw/400 bila tidak dikenal) dan status; kembalikan map baru (immutable) + timestamp ISO.
  - `reviewSummary(review)` → `{ total: 10, pending, agreed, cleared, complete: boolean }`.
  - `sheetReviewToCSV(review)` → header `sheet_id,status,note,updated_at`, 10 baris.

### 2.2 Runtime & API (`src/agent/runtime.js`, `src/web/server.js`)

- `project.sheetReview = {}` di runtime (reset di `resetProject`, ikut `saveToFile`/`loadFromFile`).
- `GET /api/sheets/review` → `{ ok: true, review: normalizeReview(...), summary }`.
- `POST /api/sheets/review` body `{ id, status, note? }` → 200 `{ ok: true, review, summary }`; 400 untuk id/status tidak valid.
- `POST /api/sheets/review/reset` → kosongkan semua ke `pending`.
- `GET /api/export/sheets-review.csv` → CSV 10 baris.
- Sertakan `sheetReview` + `summary` di `GET /api/state` (atau cukup endpoint terpisah; rekomendasi: sertakan di `/api/state` agar refresh UI konsisten).

### 2.3 UI (`app.js`, `index.html`)

- Di tab Drawings, tambah kontrol review untuk sheet aktif (di header atau baris legend):
  - dua tombol `Agree` (`data-sheet-review="agreed"`) dan `Clear` (`data-sheet-review="cleared"`), plus tombol `Reset` (kembali `pending`); tombol aktif di-highlight sesuai status sheet.
  - Badge status di tiap tab sheet (`data-sheet-badge`): `✓` agreed, `✕`/`C` cleared, tanpa badge untuk pending; ringkasan `#m5-review-summary` mis. `2/10 agreed · 1 cleared`.
- Klik Agree/Clear → `POST /api/sheets/review`, update `state.sheetReview`, re-render tabs + badge + ringkasan; `Clear` berarti review selesai tanpa catatan (bukan hapus data).
- Jangan mengubah overlay progress, `Full size ↗`, atau export sheet yang sudah ada.
- `SHEETS` di app.js tetap sumber tab; pastikan 10 id sama dengan `SHEET_IDS`.

### 2.4 Test (`tests/sheet-review.test.js`)

1. Unit: `normalizeReview({})` → 10 pending; `setSheetReview` valid → status berubah + `updatedAt` ISO; id/status tidak valid → throw.
2. Unit: `reviewSummary` menghitung agreed/cleared/pending dan `complete` hanya bila 10 sheet tidak pending.
3. Unit: `sheetReviewToCSV` header + 10 baris.
4. Web: `GET /api/sheets/review` 200 10 pending; `POST /api/sheets/review {id:"A-101", status:"agreed"}` 200; `GET` mencerminkan perubahan; id salah → 400; `POST /api/sheets/review/reset` → 10 pending; `GET /api/export/sheets-review.csv` 200 text/csv.
5. UI markup/wiring: `index.html`/`app.js` memuat `data-sheet-review`, `m5-review-summary`, handler POST; `/core/sheet-review.js` 200.
6. Regresi: root `npm test` 49/49 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [ ] Test lulus semua (49 + test baru), deterministic 56/56, cargo 17/17.
- [ ] `POST /api/sheets/review` round-trip via `GET /api/sheets/review`; id/status invalid → 400; reset → 10 pending; CSV 10 baris data.
- [ ] UI: tombol Agree/Clear/Reset di tab Drawings, badge per tab, ringkasan `x/10 agreed · y cleared`; klik mengubah status sheet aktif tanpa reload.
- [ ] Export sheet SVG/HTML dan overlay progress tidak berubah.
- [ ] `docs/replace-all-matrix.md` baris #22 + tabel fitur 5D diperbarui dengan bukti terukur.
