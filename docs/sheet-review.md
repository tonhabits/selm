# Agree / Clear Sheet Review — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #22 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 6 "10 sheets, 12 pages — Agree/Clear checkboxes").
Pemilik implementasi: builder SELM (selm-su(2)). Disusun reviewer (SELM-2) dari kode aktual `main` `6a0881b`.

## 1. Kondisi saat ini (terukur)

- `SHEETS` (`src/web/public/app.js:1677-1688`) — 10 sheet: `A-101`, `A-102`, `A-103`, `A-201`, `A-202`, `A-301`, `A-302`, `A-401`, `A-402`, `A-001`.
- Tab Drawings (`src/web/public/index.html:204-220`): `#m5-sheet-tabs`, `#m5-sheet-host`, `#m5-sheet-overlay`, `#m5-sheet-title`, `#m5-sheet-full`.
- `renderDrawings` / `loadSheet` / `renderDrawingsProgress` (`app.js:1878-1912`): tab per sheet, load `/api/export/sheet-<id>.svg`, overlay progress; belum ada status review.
- Server: `GET /api/export/sheet-<id>.svg` (`server.js:307-315`), `GET /api/export/sheets.html`, `generateSheets` (`src/core/sheets.js`); title block memakai tanggal konstan `SHEET_DATE_DEFAULT` `1970-01-01` (override opsional `opts.date`) sehingga SVG/HTML byte-deterministik lintas hari (fix issue #98).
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

- [x] Test lulus semua (root 60/60, deterministic 56/56, cargo 17/17).
- [x] `POST /api/sheets/review` round-trip via `GET /api/sheets/review`; id/status invalid → 400; reset → 10 pending; CSV 10 baris data.
- [x] UI: tombol Agree/Clear/Reset di tab Drawings, badge per tab, ringkasan `x/10 agreed · y cleared · z pending`; klik mengubah status sheet aktif tanpa reload.
- [x] Export sheet SVG/HTML dan overlay progress tidak berubah.
- [x] `docs/replace-all-matrix.md` baris #22 + tabel fitur 5D diperbarui dengan bukti terukur.

## 4. Bukti implementasi

- Modul: `src/core/sheet-review.js` (`SHEET_IDS` 10 id, `REVIEW_STATUSES`, `normalizeReview`, `setSheetReview`, `reviewSummary`, `sheetReviewToCSV`).
- Runtime/API: `project.sheetReview` di `src/agent/runtime.js` (reset + save/load); `GET/POST /api/sheets/review`, `POST /api/sheets/review/reset`, `GET /api/export/sheets-review.csv` (`selm-sheets-review.csv`), `sheetReview` + `sheetReviewSummary` di `/api/state`.
- UI: `index.html` (`.m5-review-actions` dengan `data-sheet-review="agreed"|"cleared"|"pending"`, `#m5-review-summary`), `app.js` (`renderSheetReviewUI`, badge `data-sheet-badge` di tab, handler POST, kartu export "Sheets review CSV"), `styles.css`.
- Test: `tests/sheet-review.test.js` 4/4 (validasi + ringkasan + CSV + web API/state/CSV/UI wiring); root `npm test` 60/60 pass; `deterministic/npm test` 56/56 pass; `cargo test --workspace` 17/17 pass.

- **Verifikasi reviewer HOME-6 (PR #110 merge e7e359c, fix issue #98 — generateSheets deterministik lintas hari)**: dicek di worktree terpisah — diff 7 file +52/−6 (`src/core/sheets.js` +4/−2, `README.md` 6 → 10 lembar, `docs/sheet-review.md`, `docs/roadmap.md`, `tests/takeoff.test.js` +33/−1, CHANGELOG); `SHEET_DATE_DEFAULT = "1970-01-01"`, `generateSheets(design, schedule, takeoff, opts){} ` memakai `opts.date` non-kosong atau konstanta (tanpa `new Date(){} `); probe stub `Date` dua hari (2027-01-01 vs 2027-01-02) pada house-2br: 10 lembar (A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402), HTML identik sha256 `8dbf0e81a8c3…` 162.365 B, seluruh 10 SVG identik (svg0 sha256 `f082f39dfd14…` 7.170 B), tanggal palsu tidak muncul, konstanta muncul; `opts.date "2027-01-02"` → SVG memuat tanggal itu dan HTML berbeda; `tests/takeoff.test.js + dsl + pdf-js` **15/15 pass**; root `npm test` **251/251 pass** (187,3 dtk); README Construction Sheets 10 lembar; issue #98 CLOSED COMPLETED. Tidak ada temuan. Catatan tindak lanjut: fix ada di main pasca rilis `v1.42.0-deterministic` — sesuai arahan owner 30 Des (perbaikan rilis resmi wajib terbit di artefak rilis), rilis berikutnya wajib memuat fix ini + 4/4 `.sha256` + smoke GUI arsip.`
