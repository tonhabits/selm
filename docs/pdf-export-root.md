# Gap P2 — PDF export di root JS (drawing set deterministik)

Status: **diimplementasikan di v1.31.0** (spec ditulis reviewer HOME-6 2026-12-30; diimplementasikan, diverifikasi, dan dirilis builder HOME-5 2026-12-31).
Gap: catatan kejujuran `MODEL_HONESTY_NOTES` di `src/core/model-export.js` masih berakhir "PDF tetap Rust",
dan baris sisa jujur `docs/replace-all-matrix.md` §akhir masih menulis "JS PDF/STEP/3MF" (STEP + 3MF sedang
dikerjakan builder di v1.30.0, `docs/step-3mf-export.md`). Di `main` saat koreksi ini (be25e5f) root JS baru bisa GLB/OBJ/STL/IFC4; STEP/3MF masih WIP builder v1.30.0 (belum merged),
tetapi **tidak bisa PDF**: satu-satunya pencetak lembar adalah Rust (`deterministic/rust/crates/selm-formats/src/pdf.rs`,
1.211 baris: `build_plan_page_meta`, `build_axon_page_meta`, `build_elev_page_meta`, `build_section_page_meta`,
`build_index_page_meta`, `draw_legend`, `draw_title_block`, `plot_pdf_pages`).
Akibat nyata: instalasi JS-only (server LAN, share link, edge worker tanpa `selm-rs`) tidak bisa mengeluarkan
lembar cetak sama sekali — hanya SVG layar dari `src/core/sheets.js` (`renderPlanSVG`) yang bukan berkas PDF.

Baseline root di `main` saat koreksi ini: **176/176** (v1.29.2, 4 format model). Setelah PR v1.30.0 STEP/3MF merged
baseline menjadi **181/181** → target setelah implementasi PDF **186/186** (5 tes baru `tests/pdf-js.test.js`);
jika PDF dikerjakan sebelum v1.30.0 merged, target sementara 176 → 181.

## 1. Kenapa gap ini nyata (terukur, 2026-12-30)

`grep -rn "pdf" src/core/*.js src/web/server.js src/agent/tools.js` → **tidak ada satu pun** penulis PDF di root JS.
`MODEL_FORMATS` root di `main` saat ini = `glb, obj, stl, ifc` (4 format); setelah v1.30.0 STEP/3MF merged menjadi `glb, obj, stl, ifc, step, 3mf` (6 format, tanpa PDF). 10 lembar yang dipakai alur review
sudah baku di dua tempat root: `SHEET_IDS` (`src/core/sheet-review.js`) dan `SHEET_LABELS`
(`src/core/element-refs.js`) — kode lembar yang harus dipakai PDF JS sama dengan kode di Rust `sheet_entry`
(`plan` → A-101 FLOOR PLAN, `elev-*` → A-201..A-204, `section-*` → A-301/A-302, index → A-001).

Probe reviewer pada demo house (`selm.house.layout {w:10000,d:8000,bedrooms:2}`) di baseline `2daacdd`:

| Ukuran | Nilai |
| --- | --- |
| elemen / mesh | 27 (17 wall, 5 floor, 5 label) |
| solid | 42 |
| vertex | 336 |
| face | 262 |
| layer | `A-WALL` 17, `A-FLOOR` 5, `A-ANNO` 5 |
| bounds | 10150×8150×2950 mm |

Label (`A-ANNO`, 5 elemen) tidak punya geometri → hanya 22 elemen ber-geometri yang digambar;
nama label digambar sebagai teks di centroid footprint-nya (bukan mesh).

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/pdf-js.js` (baru) | `PDF_DEFAULTS`, `PDF_HONESTY_NOTES`, `PAGE_KEYS`, `pdfPagesFor(design, {sheet, pages})`, `designToPDF(design, opts)`, `pdfSummary(design, opts)`, `validatePdf(design, opts)` |
| `src/core/model-export.js` | `MODEL_FORMATS` → `+ "pdf"`; `MODEL_CONTENT_TYPES.pdf = "application/pdf"`; `MODEL_HONESTY_NOTES` diganti: PDF JS = **lembar garis skematik** (bukan paritas visual Rust), tetap tanpa raster/bayangan |
| Tool | `selm.pdf.export` (`{format:"pdf"\|"summary", sheet?, pages?}`) |
| API | `GET /api/export/pdf?sheet=A3&pages=index,plan` → 200 `application/pdf`, attachment `selm-design.pdf`; `GET /api/pdf-js/summary`; desain kosong → **400** `"No elements in design"` |
| UI | kartu `#m5-pdfjs` di tab Basis: `#pdf-summary`, `#pdf-meta`, `#link-pdf-export`, `#btn-pdf-build` + `loadPdfJsCard()` (pola sama `loadStep3mfCard`) |
| Tes | `tests/pdf-js.test.js` **5 tes** |
| Versi | 1.31.0 (JS/MCP/CLI/web/Cargo/Cargo.lock + `launcher/manifest.json`), rilis `v1.31.0-deterministic` **60 aset** + 4 `.sha256` + smoke arsip sesuai aturan rilis resmi (30 Des 14:01) |

Keluar dari lingkup (jujur, jangan diklaim): **axon/isometrik shaded**, raster/gambar, warna isi solid,
hatch/linetype, dimensi otomatis, font selain Helvetica standar (Type1 base-14), PDF/A, tanda tangan digital,
multi-sheet per lantai. Paritas visual dengan `pdf.rs` **tidak** diklaim — ini lembar garis (wireframe) skematik.

## 3. Angka acuan (harus terkunci setelah implementasi)

`designToPDF(design, {sheet:"A3", pages:["index","plan"]})` (demo house 10000×8000 bedrooms 2):

- bytes mulai `%PDF-1.4` dan berakhir `%%EOF`; **2 halaman** (`/Count 2`); tiap `/MediaBox [0 0 1190.55 841.89]` (A3 landscape)
- teks memuat `DRAWING INDEX` (halaman 1), `LEGEND`, `LEGEND` 3 kolom swatch: `A-WALL` 17, `A-FLOOR` 5, `A-ANNO` 5
- title block tiap halaman: `SHEET: DRAWING INDEX` / `SHEET: FLOOR PLAN`, `rev v1`, `page 1/2` … `page 2/2`, `units mm`, `north up`, hash 12 hex
- `pages:["plan"]` → **1 halaman**; `pages:["elev-front","section-a"]` → **2 halaman** (A-201, A-301)
- `pdfSummary()` → `{ok:true, pages, bytesLength, hash}`; `hash` = sha256 12 hex dari bytes **identik** pada dua panggilan berturut-turut
- `sheet:"A4"` → `/MediaBox [0 0 841.89 595.28]`; `sheet:"A2"` → `[0 0 1683.78 1190.55]`

Catatan angka byte: rentang byte PDF JS dilaporkan builder di PR (seperti STEP/3MF); yang **dikunci tes** hanya
struktur + jumlah halaman + token teks + `hash`/`bytesLength` identik antar panggilan, bukan konstanta byte global
(byte bergantung jumlah halaman). Jangan menulis angka byte global di docs sebelum diukur ulang.

## 4. Spesifikasi implementasi

### 4.1 `PDF_DEFAULTS` / `PDF_HONESTY_NOTES`

```js
export const PDF_DEFAULTS = { VERSION: "%PDF-1.4", MIME: "application/pdf", FILENAME: "selm-design.pdf", SHEET: "A3", PAGES: ["index","plan"] };
export const PAGE_KEYS = ["index","plan","elev-front","elev-right","elev-back","elev-left","section-a","section-b"];
```

`PDF_HONESTY_NOTES` minimal 3 poin: (1) lembar garis skematik, bukan paritas visual `pdf.rs`; (2) tanpa raster/bayangan/hatch;
(3) footprint memakai **bbox mesh** per elemen, bukan potongan dinding offset.

### 4.2 Penulis PDF (tanpa dependensi)

- Tulis sendiri, tanpa paket npm: objek 1 Catalog, 2 Pages, lalu per halaman `/Page` + content stream; font
  `/F1 /Helvetica`, `/F2 /Helvetica-Bold` sebagai objek Type1 (base-14, tanpa embed).
- Content stream tidak dikompres (`/Length N`); operasi: `q … Q`, `m/l/S` (`w` 0.6), `re S`, `BT /F2 10 Tf x y Td (…) Tj ET`.
- **xref tabel nyata**: satu entri per objek, offset 10 digit `%010d 00000 n \n`, `trailer << /Size n /Root 1 0 R >>`,
  `startxref` = offset tabel. Escape teks: `(`,`)`,`\` di-escape; non-ASCII dibuang (Helvetica standar).
- **Determinisme**: tanpa `/CreationDate`, `/Producer` konstan `SELM JS PDF`, `/ID` dari sha256 isi (atau tanpa `/ID`)
  → dua panggilan berturut-turut menghasilkan bytes **identik** (`hash` sama).

### 4.3 Halaman

| Key | Kode / judul | Isi |
| --- | --- | --- |
| `index` | `A-001 DRAWING INDEX` | tabel `SHEET / TITLE / PAPER / PAGE` untuk `PAGE_KEYS` (8 baris) + `LEGEND` + title block |
| `plan` | `A-101 FLOOR PLAN` | proyeksi XY tiap elemen ber-geometri (bbox mesh → persegi/dinding footprint), garis tapak 5 floor, teks nama 5 label di centroid, `north up` |
| `elev-*` | `A-201…A-204 ELEVATION …` | proyeksi XZ (`front`) / YZ (`right`) / XZ balik (`back`) / YZ balik (`left`) dari bbox mesh |
| `section-a/-b` | `A-301/A-302 SECTION A-A / B-B` | garis potong horizontal pada sumbu Z tengah (a) dan pada tengah bentang pendek (b) + label |

Skala: bounds = gabungan bbox elemen; area gambar = halaman − margin 28 pt − title block 104 pt; `scale = min(areaW/boundsW, areaH/boundsH)`;
semua koordinat Y dibalik ke ruang halaman (`y_page = pageH - y`), nilai dibulatkan 2 desimal (`fmt`).

Title block kiri-bawah high 104 pt: `SHEET`, `rev v1`, `scale 1:N`, `page i/n`, `units mm`, `north up`, `hash <12 hex>`,
`elems 27 / layers 3 / solids 42 / area <m²>` — angka diambil dari design (`buildTakeoff` untuk luas).

### 4.4 Error & validasi

- Desain tanpa elemen → `{ok:false,error:"No elements in design"}` (API 400, sama seperti DWG/SKP/STEP/3MF).
- `pages` kosong / key tak dikenal → `{ok:false,error:"Unknown page key: <x>"}`; `sheet` tak dikenal → `{ok:false,error:"Unknown sheet: <x>"}`.
- `validatePdf(design, opts)` → 3 cek: `structure` (`%PDF-1.4` … `%%EOF`, `/Size` cocok jumlah objek), `pages` (jumlah
  `/Type /Page` = jumlah key yang diminta), `determinism` (dua panggilan → `hash` sama) — pola `validateStep`/`validate3mf`.

## 5. Kriteria penerimaan

1. root `npm test` **181 → 186/186** setelah v1.30.0 merged (atau 176 → 181 jika belum); 5 tes `tests/pdf-js.test.js`; deterministic `npm test` 56/56 tidak berubah.
2. `designToPDF` demo house `{pages:["index","plan"]}` → 2 halaman, token `DRAWING INDEX`, `LEGEND`, `A-WALL`, `FLOOR PLAN`,
   `page 2/2`, `units mm`, `north up`; `hash` + `bytesLength` identik dua panggilan.
3. API `GET /api/export/pdf` → 200 `application/pdf` attachment `selm-design.pdf`; desain kosong 400; `?sheet=A4` → `/MediaBox [0 0 841.89 595.28]`.
4. `MODEL_FORMATS` memuat `pdf`; `MODEL_HONESTY_NOTES` tidak lagi menyebut PDF tidak ada di JS (tapi menyebut keterbatasan lembar garis).
5. `Cargo.toml`/`Cargo.lock selm-*` + `launcher/manifest.json` 1.31.0; `cargo test --workspace --offline` 17/17 tetap lulus;
   `deterministic/scripts/verify.sh` → VERIFY_OK (web 1.31.0, `EVIDENCE_OK version=1.31.0`); rilis `v1.31.0-deterministic` **60 aset**
   + 4 `.sha256` + `smoke-gui.sh` arsip.
6. Docs dihonestkan: `docs/pdf-export-root.md` (status implemented + bukti), `docs/replace-all-matrix.md` §akhir (PDF JS ✅ 1.31.0),
   `docs/roadmap.md`, `docs/reference-parity.md` (186/186), CHANGELOG root + deterministic, `docs/release-notes/v1.31.0.md`.

## 6. Langkah implementasi (1 turn builder)

1. `src/core/pdf-js.js` (§4) + 5 tes `tests/pdf-js.test.js`.
2. `src/core/model-export.js`: `MODEL_FORMATS` + `pdf`, `MODEL_CONTENT_TYPES.pdf`, `MODEL_HONESTY_NOTES`.
3. Tool `selm.pdf.export` di `src/agent/tools.js`; route `GET /api/export/pdf` + `GET /api/pdf-js/summary` di `src/web/server.js`.
4. Kartu `#m5-pdfjs` di `src/web/public/index.html` + `loadPdfJsCard()` di `src/web/public/app.js` (pola `loadStep3mfCard`).
5. Bump 1.31.0 (6 tempat + manifest), rilis 60 aset + 4 `.sha256` + smoke arsip, lalu docs sinkron (§5.6).

## 7. Catatan jujur untuk docs

- Ini **bukan** pengganti `pdf.rs`: tanpa axon, tanpa warna/hatch, tanpa dimensi, font base-14 saja. Paritas visual tidak diklaim.
- Klaim determinisme: bytes identik untuk design + opsi sama pada proses apa pun (karena id sudah deterministik 1.29.1 dan
  PDF JS tidak memakai timestamp) — ini lebih kuat dari DWG/SKP/STEP yang byte-nya bergantung metadata engine.
- `README`/matrix tidak boleh menulis angka byte PDF global sebelum diukur ulang di commit rilis.


## 8. Bukti implementasi (v1.31.0, terukur 2026-12-30/31)

- **Modul**: `src/core/pdf-js.js` — `PDF_DEFAULTS` (`%PDF-1.4`, `application/pdf`, `selm-design.pdf`, A3, `["index","plan"]`), `PAGE_KEYS` 8 halaman, `PDF_HONESTY_NOTES` 3 poin, `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`. Penulis PDF 1.4 tanpa dependensi: objek Catalog/Pages/F1 Helvetica/F2 Helvetica-Bold, content stream tak dikompres, xref tabel nyata (`%010d 00000 n`), `/Producer (SELM JS PDF)`, tanpa `/CreationDate`/`/ModDate`; teks `(`,`)`,`\` di-escape dan non-ASCII dibuang; koordinat memakai `y_page = pageH - y`; hash 12 hex di title block = sha256 isi stream (placeholder diganti setelah stream dibangun), `pdfSummary().hash` = sha256 12 hex dari bytes final. Tidak ada nama runtime/design, timestamp, atau ID acak di dalam PDF sehingga determinisme berlaku lintas proses.
- **Tes**: `tests/pdf-js.test.js` **5/5** (index+plan token/MediaBox/title block; opsi halaman + A4/A2 + error; determinisme dua panggilan + dua proses segar `Alpha` vs `Beta`; `validatePdf` 3 cek; API/tool/model format/UI). Root **186/186**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Probe demo house 10000×8000 bedrooms 2** (27 elemen / 42 solid / 336 vertex / 262 face, bounds 10150×8150×2950): `designToPDF(design, {sheet:"A3", pages:["index","plan"]})` → **2 halaman** `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, **5.572 B**, hash **`84bcb548d539`**; teks memuat `DRAWING INDEX`, `LEGEND`, `A-WALL 17`, `A-FLOOR 5`, `A-ANNO 5`, `SHEET: DRAWING INDEX`, `SHEET: FLOOR PLAN`, `rev v1`, `page 1/2`, `page 2/2`, `units mm`, `north up`, `elems 27 / layers 3 / solids 42 / area 80.0 m2`, `A-101`, `FLOOR PLAN`, `hash <12 hex>`; `A4` → `/MediaBox [0 0 841.89 595.28]`; `A2` → `[0 0 1683.78 1190.55]`; `pages:["plan"]` → 1 halaman; `pages:["elev-front","section-a"]` → 2 halaman (A-201/A-301). Dua panggilan berturut-turut dan dua proses segar (`Alpha`/`Beta`) → bytes + hash + bytesLength identik. `validatePdf` → `structure` (`/Size 10 = 9 obj + 1`), `pages` (`2/2 /Type /Page`), `determinism` (`hash 84bcb548d539 identik`).
- **Live API root `:4796`** (design default 38 elemen): `/api/health` → `1.31.0`; `GET /api/export/pdf` → 200 `application/pdf`, attachment `selm-design.pdf`, **6.295 B**, sha256 `24e74b7d0886…` (dua panggilan identik); `GET /api/export/pdf?sheet=A4&pages=plan` → sha256 `fc45b244d06d…`; `GET /api/export/model?format=pdf` → byte identik dengan `/api/export/pdf`; `GET /api/pdf-js/summary` → `{pages:2, bytesLength:6295, hash:24e74b7d0886, sheet:"A3", pageKeys:["index","plan"]}`; `pdfinfo` → PDF 1.4, 2 pages, A3 1190.55×841.89, Producer `SELM JS PDF`.
- **Integrasi**: `MODEL_FORMATS` = `glb, obj, stl, ifc, step, 3mf, pdf`; `MODEL_CONTENT_TYPES.pdf = "application/pdf"`; `MODEL_HONESTY_NOTES` menyebut PDF JS lembar garis skematik (bukan paritas `pdf.rs`); tool `selm.pdf.export` + `selm.export.model {format:"pdf"}`; API `GET /api/export/pdf` (200 `application/pdf`, attachment `selm-design.pdf`), `GET /api/pdf-js/summary`, `GET /api/export/model?format=pdf`; desain kosong → 400 `"No elements in design"`; UI `#m5-pdfjs` (`#pdf-summary`, `#pdf-meta`, `#link-pdf-export`, `#btn-pdf-build`, `loadPdfJsCard()`).
- **Rilis**: `v1.31.0-deterministic` (target merge `7b073f0`, published 2026-12-30T19:35:47Z, workflow `52824866463` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz `ffdaf33466002d5392a22f2d1356baab655d5fd46cfe033a888e7cea7a98152d` 7.387.079 B, zip `7fa49c282dae8f24113b1896d76761e39bd55d2ee02ab8f349b8f4f3dda61eaa` 7.000.060 B, `selm-rs` `84c11a49676e71f128a09368bad50f57bb9d9d10d9af4af8185caea3c0d1b97f` 5.616.736 B, `selm-gui` `3b0abcbe4b39d66d196970bd636fc3647f857ebd15ff957eebbb0ab46c3f5af6` 10.685.736 B; tar.gz 11 entri `selm-rs 1.31.0` glibc maks `GLIBC_2.35`; zip 9 entri `/` tanpa `VCRUNTIME140`; smoke GUI dari arsip → `SMOKE_GUI_OK` (screenshot 347.602 B); detail di `docs/release-notes/v1.31.0.md`.
- **Jujur**: lembar garis skematik wireframe deterministik; tanpa axon/isometrik shaded, tanpa raster/bayangan, tanpa warna isi solid/hatch/linetype, tanpa dimensi otomatis, font base-14 saja (tanpa embed), tanpa PDF/A atau tanda tangan digital, tanpa multi-sheet per lantai; footprint = bbox mesh per elemen, label di centroid; bukan pengganti visual `pdf.rs`.

## 9. Verifikasi reviewer HOME-6 (v1.31.0, PR #51 + #52, 2026-12-31 03:0x WIB)

Verifikasi independen di worktree bersih terpisah @ `3b7f85e` (tanpa `node_modules` lama; sekaligus membuktikan fix issue #49):

- **Instalasi segar**: `cd deterministic && npm ci` sukses (added 9 packages, 0 vulnerabilities, openskp 1.11.0).
- **Tes**: root **186/186** (`tests/pdf-js.test.js` 5/5), deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), CLI `1.31.0`, `verify.sh` port 4614 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (2 `SelmRuntime` segar `Alpha` vs `Beta`, demo house 10000×8000 bedrooms 2): `designToPDF(design, {sheet:"A3", pages:["index","plan"]})` → **5.572 B** hash **`84bcb548d539`** byte identik keduanya; `%PDF-1.4` … `%%EOF`, `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`; token DRAWING INDEX/LEGEND/A-WALL 17/A-FLOOR 5/A-ANNO 5/SHEET: DRAWING INDEX/SHEET: FLOOR PLAN/rev v1/page 1/2/page 2/2/units mm/north up/FLOOR PLAN semua ada; `/Producer (SELM JS PDF)` ada, tanpa `/CreationDate`; A4 `[0 0 841.89 595.28]` 5.527 B, A2 `[0 0 1683.78 1190.55]` 5.616 B; `plan` 1 halaman 2.509 B; `elev-front,section-a` 2 halaman A-201/A-301 3.774 B; `pdfSummary` `{ok:true,pages:2,bytesLength:5572,hash:"84bcb548d539"}`; `validatePdf` 3 cek ok.
- **Live API :4617**: `/api/health` 1.31.0; `GET /api/export/pdf` 200 `application/pdf` attachment `selm-design.pdf` 6.295 B hash `24e74b7d0886` (dua panggilan identik); `/api/export/model?format=pdf` identik; `/api/pdf-js/summary` `{ok:true,pages:2,bytesLength:6295,hash:"24e74b7d0886",sheet:"A3",pageKeys:["index","plan"]}`. UI `#m5-pdfjs` + `loadPdfJsCard` (`app.js:2550`) + tombol `#btn-pdf-build`; tool `selm.pdf.export` (`tools.js:526`).
- **Rilis `v1.31.0-deterministic`** (19:35:47Z, target `7b073f0`, workflow `52824866463` success): **60 aset**; 4/4 `.sha256` lolos `sha256sum -c` (tar.gz `ffdaf3346600…` 7.387.079 B, zip `7fa49c282dae…` 7.000.060 B, selm-rs `84c11a49676e…` 5.616.736 B, selm-gui `3b0abcbe4b39…` 10.685.736 B); tar.gz 11 entri versi 1.31.0 glibc maks 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.345 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset release notes `50e16994957e…` 7.344 B, `CHANGELOG.md` `1d8d336b2b07…` 214.714 B, `smoke-gui.sh` `35643b1aa2b3…` semuanya identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows `zip entries: 9 self-contained CRT OK`.
- **Drift**: tidak ada — versi 1.31.0 konsisten (`deterministic/package.json`, `Cargo.toml`, `launcher/manifest.json` latest 1.31.0, web health), `docs/reference-parity.md` 186/186, `docs/replace-all-matrix.md` 186/186 + PDF ✅ 1.31.0, `docs/roadmap.md` PDF ✅ 1.31.0, `docs/COMPETITORS.md` baris PDF ✅ 1.31.0, `deterministic/README.md` 1.31.0. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
