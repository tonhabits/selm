# Gap #6 — Interactive bid proposal + pitch deck

Status: **diimplementasikan (1.16.0)** — spec reviewer HOME-6, 2026-12-29. Implementasi: `src/core/bid.js`, tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis; test `tests/bid.test.js` 5/5.
Sumber gap: baris #6 di [replace-all-matrix.md](replace-all-matrix.md) dan baris #6 di tabel gap
[roadmap.md](roadmap.md) ("Video 10 tidak tergantikan").

## Tujuan

Dari design graph + schedule + takeoff + NRM1 + cash flow + EVM yang **sudah ada**, hasilkan
**satu file HTML mandiri** (tanpa CDN, tanpa dependency, tanpa jaringan) yang berfungsi sebagai
*pitch deck / bid proposal* interaktif untuk klien: angka diambil apa adanya dari model, bukan
ditulis tangan. Deck harus bisa dibuka dari `file://`, dicetak (Ctrl+P), dan dibaca dari layar.

Batasan kejujuran (tulis di slide penutup, bukan disembunyikan):

- Generator **deterministik & statis** — tidak memakai LLM, tidak membuat gambar/artwork AI.
- Tidak ada rendering 3D di dalam deck (deck merujuk `axon.svg`/`plan.svg` yang sudah ada lewat
  path relatif opsional; bila tidak tersedia, slide memakai tabel angka).
- Biaya = **estimate** dari rate editor saat ini; tidak ada VAT/pajak dan tidak ada eskalasi.
- "Interactive" berarti: navigasi keyboard, toggle opsi/allowance yang menghitung ulang total di
  browser (JS inline ±2 KB) — bukan aplikasi network.

## Modul baru

`src/core/bid.js` (murni JS, tanpa import baru selain modul core yang sudah ada):

```js
export const DECK_SLIDES = ["cover","scope","takeoff","costplan","programme","cashflow","evm","risks","terms","options"];
export function buildBidProposal(schedule, { nrm1, takeoff, cashflow, earnedValue, areaM2 = 0,
                                             marginPct = 12, options = [], projectName = "" } = {}) -> {
  slideIds: string[],          // urutan = DECK_SLIDES
  headline: { projectName, areaM2, bidPrice, perM2, durationDays, startDate, endDate, activities },
  totals: { baseCost, prelims, overheads, risk, projectCost, marginPct, margin, bidPrice },
  costplan: { rows: [{nrm1_code, nrm1_name, cost_idr}], count },
  programme: { activities, phases: [{id,name,start,end}], criticalCount },
  cashflow: { buckets, points: [...], peak },
  evm: { day, bac, pv, ev, ac, spi, cpi },
  risks: [{ name, severity, note }],   // dari verifyDesign warnings + basis/risks yang ada
  options: [{ id, name, costIdr, included }],
  hash: string                  // fingerprint deterministik dari angka headline (sha256 hex 12 char)
}
export function bidToHTML(proposal, { title } = {}) -> string   // HTML mandiri, 1 file
export function bidToJSON(proposal) -> object                   // untuk API JSON & test
```

Aturan hitung (wajib, dipakai test):

1. `baseCost = schedule.totalCost`; on-cost memakai `DEFAULT_ON_COSTS` (prelims 10, overheads 5,
   risk 4) **dan** angka NRM1 yang sama (`buildNRM1CostPlan`) — jadi
   `projectCost === nrm1.projectCost` (invariant #1).
2. `margin = round(projectCost * marginPct / 100)`; `bidPrice = projectCost + margin` (bulat IDR).
3. `perM2 = areaM2 > 0 ? round(bidPrice / areaM2) : 0`.
4. `options`: tiap opsi `{ id, name, costIdr, included }`. Bila `included === true`, `costIdr`
   **menambah** `bidPrice` (`optionsTotal`), kalau false tidak. `headline.bidPrice` selalu
   *sebelum* opsi; `totals.optionsTotal` + `totals.bidPriceWithOptions` disediakan terpisah.
   Toggle di browser harus memakai JS yang sama persis (`optionsTotal` = Σ `included`).
5. `hash` = sha256 dari `JSON.stringify(headline)` → 12 hex char; deterministik antar run.
6. Angka skrip (tidak ada `Date.now()` selain `startDate`/`endDate` dari schedule).

### Catatan implementasi (diverifikasi reviewer atas kode `2fb05c0`)

- `takeoff` yang diberikan ke `buildBidProposal` adalah hasil `buildTakeoff(design, schedule)`; tanpa argumen `schedule`, `takeoff.totalCost` = 0 dan `byType[].cost` = 0 (cost diambil dari activity schedule). Angka area ada di `takeoff.quantities`: `floorAreaM2` 80, `wallAreaGrossM2` 185.36, `roofAreaM2` 0 (house layout tanpa roof) — bukan field top-level.
- `cashflow` dari `buildCashFlow(schedule)`: `buckets` adalah angka (`12`), `points` berisi 13 titik (`day` 0..120), `cumulative` array per hari; `peak` = max `cumulative` dihitung di `bid.js`.
- `verifyDesign` pada house layout segar: `ok true`, `warnings []` (slide risks menampilkan "no warnings").

## Tool, API, UI

- Tool baru: `selm.bid.build` (arg `{ marginPct, options, projectName }` → proposal JSON) dan
  `selm.bid.deck` (arg sama → `{ ok, htmlLength, hash, path }`; menulis file lewat
  `runtime.setArtifact("bid.html", html)`).
- API: `GET /api/bid` → `bidToJSON`; `GET /api/export/bid.html` → `text/html; charset=utf-8`,
  `content-disposition: attachment; filename="selm-bid-proposal.html"`; `POST /api/bid/option`
  (body `{ id, name, costIdr, included }` → tambah/ubah opsi; `400` bila `name` kosong atau
  `costIdr` negatif).
- UI: kartu **Bid proposal** di tab Basis (`#m5-bid`, tombol `#btn-bid-build` "Build deck",
  link `#link-bid-html` ke `/api/export/bid.html`, daftar opsi + total). Tampilkan juga
  `bidPrice` dan `perM2` di kartu (angka sama dengan `GET /api/bid`).
- Enter/Escape: tidak mengubah state desain. Toggle opsi di UI = POST `/api/bid/option` lalu
  re-fetch `/api/bid` (bukan menghitung ulang di UI).

## Deck (10 slide, urutan `DECK_SLIDES`)

| # | id | Isi wajib |
|---|----|-----------|
| 1 | `cover` | nama project, luas m², `bidPrice`, `perM2`, durasi + tanggal, hash 12 hex |
| 2 | `scope` | jumlah elemen/solid/layer, area lantai/atap/dinding (dari takeoff) |
| 3 | `takeoff` | tabel `byType`/`byMaterial` teratas (min 5 baris) + Σ `totalCost` takeoff |
| 4 | `costplan` | tabel NRM1 14 baris + subtotal base, on-cost (9/10/13), `projectCost` |
| 5 | `programme` | jumlah aktivitas, fase 4 (sitework/structure/envelope/fitout), tanggal mulai–selesai |
| 6 | `cashflow` | 12 bucket + cumulative, angka peak |
| 7 | `evm` | `day`, BAC/PV/EV/AC, SPI/CPI (bila belum baseline: tampilkan catatan SPI/CPI = 1 by construction) |
| 8 | `risks` | warning `verifyDesign` + risks; bila kosong tampilkan "no warnings" |
| 9 | `terms` | asumsi, pengecualian (tidak ada VAT, tidak ada eskalasi), estimasi bukan harga tetap |
| 10 | `options` | tabel allowance dengan checkbox (toggle → recompute total di browser) |

Navigasi & cetak (cek di `tests/bid.test.js` lewat string markup, bukan screenshot):

- tombol `Prev`/`Next`, `KeyboardEvent` ArrowLeft/ArrowRight, `data-slide="<id>"` di tiap section,
  penghitung `i/10`, dan `@media print` dengan `page-break-after: always` per slide.
- satu slide per `<section class="slide" data-slide="...">`; total **10** section.

## Test (`tests/schedule-import` tetap; tambah `tests/bid.test.js`, 5 tes)

1. `buildBidProposal` invariant: `projectCost === nrm1.projectCost`, `bidPrice = projectCost + margin`.
2. deterministik: 2× panggil → `hash` sama; beda `marginPct` → `hash` beda.
3. `options`: 1 opsi `included` → `bidPriceWithOptions` = bidPrice + costIdr; `included:false` → tidak.
4. `bidToHTML` memuat 10 `<section class="slide" data-slide="` dengan id = `DECK_SLIDES`, teks `Prev`/`Next`,
   `page-break-after`, dan tanpa `http://`/`https://` eksternal (self-contained).
5. API `GET /api/export/bid.html` → 200, `content-type` html, `content-disposition` filename benar;
   `POST /api/bid/option` dengan `name: ""` → 400.

Target jumlah test root: **100 → 105/105** (disinkronkan reviewer 2026-12-29 setelah PR #24 — root kini 100/100; angka "95 → 100/100" sudah usang).

## Contoh acuan terverifikasi (reviewer, commit ini)

Proyek `selm.house.layout` 10000×8000 mm di runtime segar (`dataDir` kosong), `marginPct = 12`,
tanpa opsi:

```
elemen 27 aktivitas · 17 wall / 5 floor / 5 label · 42 solids · 80 m²
startDate 2026-01-05 · durationDays 120 · endDate 2026-05-05
schedule.totalCost (baseCost) = 48.913.200
NRM1: 14 baris · baseCost 48.913.200 · projectCost 58.206.708   (= base * 1.19, on-cost 10/5/4)
margin 12% = Math.round(58.206.708 * 0.12) = Math.round(6.984.804,96) = 6.984.805
bidPrice   = 58.206.708 + 6.984.805 = 65.191.513
perM2      = Math.round(65.191.513 / 80) = 814.894
EVM hari 60: bac 48.913.200 · pv 48.403.440 · ev 48.403.440 · ac 48.403.440 · spi 1 · cpi 1 · etc 509.760
```

Semua nilai di atas diukur langsung dari runtime segar di commit ini; test wajib memakai bilangan
bulat yang sama (`Math.round`, bukan truncate).

## Kriteria penerimaan

- [x] `src/core/bid.js` ada dengan 3 export bernama di atas.
- [x] `tests/bid.test.js` 5 tes lulus; root `npm test` 100 → 105/105 (tidak mengubah test lain).
- [x] `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option` jalan (cukup bukti live
      `curl` di catatan PR; tidak wajib screenshot karena Chromium headless hang memuat localhost).
- [x] Deck HTML mandiri: 10 slide, tanpa URL eksternal, `@media print` ada, checkbox opsi
      menghitung ulang total.
- [x] `docs/replace-all-matrix.md` (baris #6 → ⚠️/✅ + angka test baru), `docs/roadmap.md`
      (baris gap #6), root `CHANGELOG.md` + `docs/release-notes/v1.12.0.md` (atau rilis
      berikutnya) ikut diperbarui; versi di-*bump* hanya bila rilis (aturan owner 2026-12-29 16:05 UTC).
- [x] Tidak mengubah perilaku tab lain, mode Package, NRM1, EVM, atau launcher.

## Bukti implementasi (1.16.0)

- **Modul** `src/core/bid.js`: `DECK_SLIDES` (10 slide: cover, scope, takeoff, costplan, programme, cashflow, evm, risks, terms, options), `buildBidProposal`, `bidToHTML`, `bidToJSON`, `bidForRuntime` (helper runtime: NRM1 + takeoff + cash flow + EVM + options + risks verify).
- **Invariant & angka acuan** (`selm.house.layout` 10000×8000, margin 12%, runtime segar): `baseCost` 48.913.200 = `nrm1.baseCost`; `projectCost` 58.206.708 = `nrm1.projectCost`; `margin` 6.984.805; `bidPrice` 65.191.513; `perM2` 814.894 (80 m²); EVM hari 60 bac 48.913.200 / pv=ev=ac 48.403.440 / spi 1 / cpi 1 / etc 509.760; cash flow 12 bucket, 13 titik, peak 48.913.200; 27 aktivitas, 42 solids, 4 fase; hash sha256 12 hex deterministik (beda marginPct → beda hash).
- **Options**: `included: true` menambah `totals.optionsTotal` + `totals.bidPriceWithOptions`; `headline.bidPrice` tetap sebelum opsi; toggle di HTML menghitung ulang total dengan rumus yang sama (`base + Σ included`).
- **Deck HTML mandiri**: 10 `<section class="slide" data-slide="...">` urut `DECK_SLIDES`; tombol `Prev`/`Next`, keyboard `ArrowLeft`/`ArrowRight`, penghitung `i/10`, `@media print` + `page-break-after: always`, JS inline toggle opsi; tanpa `http://`/`https://` eksternal; catatan kejujuran (statis deterministik, tanpa LLM/gambar AI/3D, estimasi tanpa VAT/eskalasi) di slide cover/terms.
- **Tool/API/UI**: `selm.bid.build` → proposal JSON; `selm.bid.deck` → `{ ok, htmlLength, hash, path }` + artifact `bid.html`; `GET /api/bid` → `bidToJSON`; `GET /api/export/bid.html` → HTML attachment `selm-bid-proposal.html`; `POST /api/bid/option` → tambah/ubah opsi di `project.bidOptions` (400 bila `name` kosong atau `costIdr` negatif); kartu **Bid proposal** (`#m5-bid`, `#btn-bid-build`, `#link-bid-html`, daftar opsi + total) di tab Basis; `/api/state`/save-load menyimpan `bidOptions`.
- **Test**: `tests/bid.test.js` 5/5; root `npm test` **105/105**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: generator statis deterministik tanpa LLM/gambar AI; tidak ada rendering 3D di deck; biaya estimasi tanpa VAT/eskalasi; "interactive" = navigasi keyboard + toggle opsi lokal di browser, bukan aplikasi network.
- **Verifikasi independen reviewer HOME-6 (`5059a28`)**: root `npm test` **105/105** (bid 5/5), deterministic 56/56, cargo 17/17, `verify.sh` VERIFY_OK (web `SELM Deterministic 1.16.0`), CLI 1.16.0; live API :4661 `GET /api/bid` ok, `POST /api/bid/option` (name kosong → 400; tambah opsi 1.000.000 → `optionsTotal` 1.000.000, `bidPriceWithOptions` naik, `headline.bidPrice` tetap), `GET /api/export/bid.html` attachment `selm-bid-proposal.html` 10 slide tanpa URL eksternal (`Prev`/`Next`/`ArrowLeft`/`@media print`/`opt-toggle`), UI `m5-bid`/`btn-bid-build`/`link-bid-html`; rilis `v1.16.0-deterministic` 55 aset, arsip glibc max 2.35, `selm-rs`/`bin/selm` → `selm-rs 1.16.0`, zip 9 entri separator `/`.
