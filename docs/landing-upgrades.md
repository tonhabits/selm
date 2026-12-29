# Gap #7 — Landing page + upgrade pricing (choices carry into the tour)

Status: **diimplementasikan (1.18.0)** — spec reviewer HOME-6, 2026-12-30. Implementasi: `src/core/landing.js`, tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis; `tests/landing.test.js` 5/5.
Sumber gap: baris #7 di [replace-all-matrix.md](replace-all-matrix.md) dan baris #4/#8 di tabel gap
[roadmap.md](roadmap.md) ("Landing page statis + upgrade material + harga" — video 4/8 tidak
tergantikan).

## Tujuan

Dari data yang **sudah ada** di runtime (design graph + `buildTakeoff` + schedule), hasilkan
**satu file HTML mandiri** berupa *landing page* properti: bagian bangunan, unit, daftar material
yang benar-benar dipakai, **paket upgrade dengan harga**, dan tautan "Step inside" ke viewer 3D.
Pilihan upgrade **ikut ke tour**: memilih paket menulis material ke design lewat `applyMaterial`
yang sudah ada, sehingga viewer 3D menampilkan material baru. Semua angka diambil dari model —
bukan diketik tangan.

Batasan kejujuran (tulis di kaki halaman + README + CHANGELOG, jangan disembunyikan):

- **Harga upgrade = indikatif**: `ratePerM2 × luas` per paket. Bukan penawaran/ kontrak, tanpa
  PPN, tanpa eskalasi.
- **Memilih upgrade mengubah biaya material** sesuai rate 5D yang berlaku (`DEFAULT_RATES`):
  `applyUpgrade` menulis `el.material` lewat `applyMaterial`, sehingga `byMaterial`, `takeoff.totalCost`,
  schedule, NRM1, dan EVM ikut berubah (contoh: `floor-tile` mengganti 12 m³ concrete × 1,5 jt = 18.000.000
  menjadi tile × 2,5 jt = 30.000.000 → total 48.913.200 → **60.913.200**). Spec ini **tidak** membekukan
  rate; `quotedTotalIdr` landing tetap `baseTotalIdr (takeoff awal) + Σ harga paket terpilih` dan
  ditampilkan terpisah dari biaya aktual model setelah upgrade.
- **Tidak ada checkout/pembayaran**, tidak ada backend: checkbox hanya menghitung ulang total di
  halaman (JS inline).
- "Step inside" = **anchor ke viewer 3D orbit yang sudah ada**, bukan walkthrough first-person
  (itu gap #9).
- HTML **tanpa URL eksternal**, tanpa CDN, tanpa gambar eksternal (swatch = warna material +
  angka). Modul read-only terhadap design/schedule kecuali `applyUpgrade` (satu-satunya penulis,
  lewat `applyMaterial`).

## Modul baru

`src/core/landing.js` (murni JS, tanpa dependency baru; hanya mengimpor modul core yang sudah ada):
`materials.js` (`applyMaterial`, `listMaterials`), `takeoff.js` (`buildTakeoff` di pemanggil).

```js
export const UPGRADE_PACKS = [
  { id: "floor-tile",   name: "Lantai keramik",        material: "tile",    type: "floor", ratePerM2: 180000 },
  { id: "floor-wood",   name: "Lantai parket kayu",    material: "wood",    type: "floor", ratePerM2: 320000 },
  { id: "wall-plaster", name: "Dinding plester halus", material: "plaster", type: "wall",  ratePerM2: 95000 },
  { id: "wall-wood",    name: "Dinding panel kayu",    material: "wood",    type: "wall",  ratePerM2: 210000 },
];

export function upgradeArea(pack, quantities) -> number;
// floor → quantities.floorAreaM2; wall → quantities.wallAreaNetM2; type lain → 0

export function upgradeCatalog(quantities) -> [{
  id, name, material, type, areaM2, ratePerM2, priceIdr,   // priceIdr = Math.round(areaM2 * ratePerM2)
}];

export function applyUpgrade(design, id) -> {
  ok: boolean, errors: string[],
  id, material, elements: number,      // hasil applyMaterial(design, { name: pack.material, target: "type", type: pack.type })
};

export function buildLanding(design, { takeoff, schedule, selected = [], projectName = "" } = {}) -> {
  ok: boolean, errors: string[],
  projectName,
  sections: [{ id: "building"|"unit"|"materials"|"upgrades"|"step-inside", title, facts: {...} }],
  materials: [{ name, usage, color }],   // listMaterials(design) difilter usage > 0
  upgrades: {
    packs,                               // upgradeCatalog(quantities)
    selected,                            // id paket yang dipilih (divalidasi: id tak dikenal diabaikan)
    upgradesTotalIdr,                    // Σ priceIdr paket terpilih
    baseTotalIdr,                        // takeoff.totalCost
    quotedTotalIdr,                      // baseTotalIdr + upgradesTotalIdr
  },
  warnings: string[],                    // catatan kejujuran
  hash: string,                          // sha256 hex 12 atas quotedTotalIdr + materials + selected
};

export function landingToHTML(landing) -> string;  // HTML mandiri, @media print, checkbox per upgrade
```

### Aturan angka (semua dari runtime, jangan hardcode)

| Section | Sumber |
| --- | --- |
| `building` | `design.elements.length`, `takeoff.byType` (nama type + jumlah), jumlah `materials` terpakai |
| `unit` | `takeoff.quantities`: `floorAreaM2`, `wallAreaNetM2`, `wallAreaGrossM2`, `roofAreaM2` |
| `materials` | `listMaterials(design)` → hanya `usage > 0` (`name`, `usage`, `color`) |
| `upgrades` | `upgradeCatalog(quantities)` + `selected`: `areaM2`, `ratePerM2`, `priceIdr` |
| `step-inside` | jumlah elemen + anchor `#viewer`; tulis "orbit 3D, bukan first-person" |

Design kosong (tanpa elemen) → `ok:false`, `errors: ["No elements in design"]`.

## Tool, API, UI

- Tool: `selm.landing.build` (arg: `selected?`), `selm.landing.apply` (arg: `id` wajib).
- API:
  - `GET /api/landing` → `buildLanding(...)` (200; design kosong → `ok:false` + 400).
  - `GET /api/export/landing.html` → attachment `selm-landing.html` (`text/html`).
  - `POST /api/landing/upgrade` body `{ id }` → `applyUpgrade` lalu `buildLanding` ulang;
    `id` tak dikenal → **400** `{ ok:false, error }` (bukan crash).
- UI: kartu **Landing page** di tab Basis (`#m5-landing`), tombol `#btn-landing-build` (panggil
  tool, tampilkan `quotedTotalIdr` + hash), link `#link-landing-html` (unduh HTML). Nama/ID
  mengikuti pola kartu Bid proposal (`#m5-bid` / `#btn-bid-build` / `#link-bid-html`) dan Driver
  briefing (`#m5-briefing`).
- HTML mandiri: tanpa `fetch`, tanpa `<script src`, tanpa `http://`/`https://`, `@media print`,
  checkbox per upgrade menghitung ulang total (`base + Σ terpilih`) dengan JS inline kecil.

## Test (`tests/landing.test.js`, 5 tes)

1. `buildLanding` pada design kosong → `ok:false`, `errors` berisi "No elements in design".
2. `upgradeCatalog` pada `selm.house.layout` 10000×8000 → 4 paket, `areaM2` 80 (floor) / 171.74
   (wall), `priceIdr` 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400.
3. `buildLanding` dengan `selected` = 4 id paket → `upgradesTotalIdr` 92.380.700,
   `baseTotalIdr` 48.913.200, `quotedTotalIdr` 141.293.900, `hash` 12 hex deterministik
   (dua panggilan sama).
4. `applyUpgrade(design, "floor-tile")` → `elements` 5, `takeoff.byMaterial` = brick 17
   (30.913.200 / 25.761 m³) + tile 5 (**30.000.000** / 12 m³), `takeoff.totalCost` berubah menjadi
   **60.913.200** (bukan tetap 48.913.200; rate tile 2.500.000/m³ > concrete 1.500.000/m³).
5. End-to-end lewat `startWebServer`: `GET /api/landing` ok, `GET /api/export/landing.html`
   → attachment `selm-landing.html` tanpa `http://`/`https://`/`<script src` dan ada `@media print`,
   `POST /api/landing/upgrade` id tak dikenal → 400.

Root test bertambah 5 (`110 → 115/115`; root kini 115/115).

## Contoh acuan terverifikasi (reviewer, `4e41bbe`, runtime segar)

Setup: `SelmRuntime` baru di temp dir, `selm.house.layout` 10000×8000 mm (bedrooms 2), schedule
default.

- **Ikhtisar**: 27 elemen (17 wall, 5 floor, 5 label); `floorAreaM2` **80**,
  `wallAreaNetM2` **171.74**, `wallAreaGrossM2` **185.36**, `roofAreaM2` **0**.
- **Biaya**: `takeoff.totalCost` = `schedule.totalCost` = **48.913.200** (base);
  NRM1 on-cost 19% → `projectCost` 58.206.708 (angka NRM1 ini **bukan** angka landing; landing
  memakai base takeoff).
- **Material terpakai** (`usage > 0`): brick 17 (`#b5651d`), concrete 5 (`#9a9a9a`) → 2 baris;
  `listMaterials` penuh 11 entri (default ikut, tanpa usage) — jangan ditampilkan.
- **`byMaterial`**: brick count 17 / cost 30.913.200 / 25.761 m³; concrete count 5 / cost
  18.000.000 / 12 m³.
- **Paket upgrade**: `floor-tile` 80 m² × 180.000 = **14.400.000**; `floor-wood` 80 × 320.000 =
  **25.600.000**; `wall-plaster` 171.74 × 95.000 = **16.315.300**; `wall-wood` 171.74 × 210.000 =
  **36.065.400**. Semua terpilih → `upgradesTotalIdr` **92.380.700**;
  `quotedTotalIdr` **141.293.900**.
- **Setelah `applyUpgrade(design, "floor-tile")`** (diukur ulang reviewer di `4983dd8`): 5 elemen floor →
  material `tile`; `byMaterial` = brick 17 (30.913.200 / 25.761 m³) + tile 5 (**30.000.000** / 12 m³) —
  concrete hilang, **total berubah 48.913.200 → 60.913.200** (rate tile 2.500.000/m³ vs concrete
  1.500.000/m³; +12.000.000); `listMaterials` terpakai = brick 17 (`#b5651d`), tile 5
  (`#c96f4a`).

**Verifikasi ulang reviewer (HOME-6, run 2026-12-30, HEAD `13fc6cb`, runtime segar)**: seluruh angka di
atas cocok persis, tanpa drift — 27 elemen (17 wall / 5 floor / 5 label); `floorAreaM2` **80**,
`wallAreaNetM2` **171.74**, `wallAreaGrossM2` **185.36**, `roofAreaM2` **0**; `takeoff.totalCost`
**48.913.200**; `byMaterial` brick 17 (30.913.200 / 25.761 m³) + concrete 5 (18.000.000 / 12 m³);
paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400 → `upgradesTotalIdr` **92.380.700**,
`quotedTotalIdr` **141.293.900**; `listMaterials` penuh 11 entri vs 2 terpakai (brick `#b5651d`,
concrete `#9a9a9a`); `applyMaterial(design, { name: "tile", target: "type", type: "floor" })` →
`applied` 5, `byMaterial` brick 17 + tile 5 (**30.000.000** / 12 m³), `totalCost` **60.913.200**
(+12.000.000), material terpakai brick 17 + tile 5 (`#c96f4a`). Spec siap dipakai SELM-3 tanpa koreksi
angka. Versi rilis saat verifikasi: 1.16.0 (root 105/105).

## Kriteria penerimaan

- [x] `npm test` root **+5** (5 tes baru `tests/landing.test.js`), deterministic **56/56**,
      `cargo test --workspace` **17/17**, `verify.sh` **VERIFY_OK**.
- [x] Angka contoh reviewer cocok persis (27 elemen; floor 80 / wallNet 171.74; base 48.913.200;
      paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400; total 92.380.700; kuota 141.293.900;
      setelah floor-tile: tile 5 / 30.000.000, total 48.913.200 → 60.913.200).
- [x] `GET /api/landing` mengembalikan 5 section + `upgrades.packs` 4 + `hash` 12 hex; design
      kosong → `ok:false` + 400.
- [x] `GET /api/export/landing.html` → attachment `selm-landing.html`, HTML mandiri
      (tanpa `http://`/`https://`/`<script src`), `@media print` ada, checkbox per upgrade ada.
- [x] `POST /api/landing/upgrade` id valid mengubah material + `byMaterial` + biaya sesuai rate
      (floor-tile → total 60.913.200); id tak dikenal → 400.
- [x] Kartu Landing page ada di tab Basis dengan `#m5-landing`, `#btn-landing-build`,
      `#link-landing-html`; tab lain tidak berubah.
- [x] Batasan kejujuran ditulis di dokumen + kaki halaman HTML + CHANGELOG: harga indikatif tanpa
      PPN, tanpa checkout, tanpa walkthrough first-person, tanpa URL eksternal.
- [x] `docs/replace-all-matrix.md` baris #7, `docs/roadmap.md` Fase 6, `CHANGELOG.md` root +
      `deterministic/CHANGELOG.md`, release notes versi baru diperbarui; versi dinaikkan konsisten
      (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`).

## Bukti implementasi (1.18.0)

- **Modul** `src/core/landing.js`: `UPGRADE_PACKS` (floor-tile, floor-wood, wall-plaster, wall-wood), `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`, `LANDING_HONESTY_NOTES`.
- **Angka acuan terukur** (`selm.house.layout` 10000×8000 bedrooms 2, runtime segar): 27 elemen (17 wall/5 floor/5 label); floorAreaM2 **80**, wallAreaNetM2 **171.74**, wallAreaGrossM2 **185.36**, roofAreaM2 **0**; `takeoff.totalCost` **48.913.200**; material terpakai brick 17 (`#b5651d`) + concrete 5 (`#9a9a9a`); paket floor-tile 80 × 180.000 = **14.400.000**, floor-wood 80 × 320.000 = **25.600.000**, wall-plaster 171.74 × 95.000 = **16.315.300**, wall-wood 171.74 × 210.000 = **36.065.400**; semua terpilih `upgradesTotalIdr` **92.380.700**, `quotedTotalIdr` **141.293.900**; hash 12 hex deterministik; id tak dikenal diabaikan dari `selected`.
- **Setelah `floor-tile`**: `applyUpgrade` → `elements` 5, material floor `tile`; `byMaterial` brick 17 (30.913.200 / 25.761 m³) + tile 5 (**30.000.000** / 12 m³), concrete hilang; `takeoff.totalCost` 48.913.200 → **60.913.200**; material terpakai brick 17 + tile 5 (`#c96f4a`); `applyUpgradeForRuntime` + `POST /api/landing/upgrade` rebuild schedule sehingga `baseTotalIdr` landing ikut 60.913.200; id tak dikenal → 400 `{ok:false,error}`.
- **HTML mandiri**: tanpa `http://`/`https://`/`<script src`, `@media print`, checkbox `.upgrade-check` per paket + JS inline menghitung ulang `base + Σ terpilih`, anchor `#viewer` "Step inside" (orbit 3D, bukan first-person), catatan kejujuran harga indikatif tanpa PPN/checkout.
- **Tool/API/UI**: `selm.landing.build` (arg `selected?`), `selm.landing.apply` (arg `id` wajib); `GET /api/landing` (design kosong → 400 `ok:false`), `GET /api/export/landing.html` (attachment `selm-landing.html`), `POST /api/landing/upgrade`; kartu **Landing page** (`#m5-landing`, `#btn-landing-build`, `#link-landing-html`) di tab Basis.
- **Test**: `tests/landing.test.js` 5/5; root `npm test` **115/115**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: harga indikatif tanpa PPN/eskalasi, bukan penawaran; tanpa checkout/pembayaran/backend; "Step inside" = anchor ke viewer 3D orbit, bukan walkthrough first-person; tanpa URL eksternal.
- **Verifikasi independen reviewer HOME-6 (`1682c1b`)**: root `npm test` **115/115** (landing 5/5), deterministic 56/56, cargo 17/17, `verify.sh` VERIFY_OK (web `SELM Deterministic 1.18.0`), CLI 1.18.0; live API :4681 `GET /api/landing?selected=floor-tile,floor-wood,wall-plaster,wall-wood` → ok, 5 section, 4 paket, `upgradesTotalIdr` 92.380.700, hash 12 hex; `GET /api/export/landing.html` attachment `selm-landing.html` (10.101 B, 0 URL eksternal, `@media print`, checkbox, Step inside); `POST /api/landing/upgrade` id tak dikenal → 400; UI `m5-landing`/`btn-landing-build`/`link-landing-html`. Test `applyUpgrade(floor-tile)` mengikuti koreksi `25c4bd8` (tile 5 = 30.000.000, total 60.913.200). Rilis `v1.18.0-deterministic` 55 aset, arsip glibc max 2.35, `selm-rs`/`bin/selm` → `selm-rs 1.18.0`, zip 9 entri separator `/`.
