# Gap #18 — Brick-by-brick model (18k piece) di JS

Status: **diimplementasikan (1.23.0)** — gap #18 di [`replace-all-matrix.md`](replace-all-matrix.md) (ditulis reviewer HOME-6, 2026-12-30 UTC).
Gap: baris #18 `docs/replace-all-matrix.md` — "Element graph + takeoff 62.044 bata; **gap**: per-brick solids opsional (berat)".

## 1. Kenapa gap ini nyata

Takeoff JS menjumlah bata sebagai satu angka kasar (`brickPieces = round(netAreaM2 × 60)`), jadi tidak
ada satu pun bata yang punya posisi. Video acuan #18 memperlihatkan pembangunan **bata per bata**
(struktur tersusun berjalan, satu unit bata terlihat jelas) dan itu tidak bisa dijawab modul mana pun
sekarang: tidak ada grid pasangan bata, tidak ada kursi (course), tidak ada clipping bukaan per bata.
Geometri yang dibutuhkan sudah ada semua di wall: `params.length`, `params.height`, `params.thickness`,
dan `params.openings[{ offset, width, height, sill, kind }]` — jadi grid bata bisa dihitung murni di JS
tanpa dependency baru.

## 2. Ruang lingkup

Masuk (murni JS, tanpa dependency baru, tanpa WebGL):

| Bagian | Isi |
| --- | --- |
| `BRICK_SPEC` | modul bata merah tunggal: panjang **240** mm, tinggi **60** mm, siar (joint) **10** mm → pitch **250 × 70** mm, tebal = `wall.params.thickness` (150 mm di demo), ikatan **running bond** (kursi ganjil digeser ½ pitch = 125 mm) |
| grid per wall | `courses = floor(height / 70)`; tiap kursi berisi bata penuh yang **seluruh badannya masuk** (`offset + col·250 + 240 ≤ length`); bata yang **titik tengahnya** jatuh di dalam bukaan dibuang (`skip`) |
| keluaran utama | ringkasan numerik: jumlah wall, kursi, bata, bata terpotong bukaan, volume bata (m³), massa (kg, densitas 1800 kg/m³), per-wall breakdown, hash sha256 12 hex |
| keluaran kedua | `bricksToObj` opsional untuk `limit` bata pertama (default cap 2.000) — 8 vertex + 6 quad per bata, bukan seluruh 9,3k bata |
| UI | kartu **Brick by brick** di tab Basis: tombol hitung, ringkasan teks, link CSV per-wall + OBJ (cap) |

Keluar dari lingkup (jujur, jangan diklaim): mortar/siar sebagai solid terpisah, bata pecah/terpotong
di tepi bukaan (**hanya dibuang**, bukan dipotong setengah), ikatan khusus (stretcher/Flemish),
bata untuk kolom/balok/plester, tekstur/foto-realisme, animasi penumpukan per hari, rendering WebGL,
dinding dua lapis (bata merah + bata ringan). Angka "18k" di matriks adalah bangunan di video acuan;
model ini deterministik untuk design apa pun — pada rumah demo hasilnya **9.326** bata (lihat §3).

## 3. Angka acuan terukur (diukur reviewer di `7fe97a8`, runtime segar)

Contoh baku: `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` (tanpa `selm.temp.auto`).

| Besaran | Nilai |
| --- | --- |
| Elemen / wall | **27** elemen / **17** wall (tebal 150 mm, tinggi 2800 mm) |
| Kursi per wall | **40** (`floor(2800 / 70)`), total **680** kursi |
| Bata total | **9.326** (17 wall) |
| Bata terbuang karena bukaan | **774** |
| Volume bata | **20,144 m³** (`9.326 × 0,24 × 0,06 × 0,15`) |
| Massa bata | **36.259 kg** (`20,144 × 1800`) |
| Triangle bila semua bata dijadikan solid | **111.912** (`9.326 × 12`) |
| Per wall (wallId:length:courses:bata:skip) | `_2` 5800:40:**690**:210 · `_3` 4640:40:**615**:105 · `_4` 5800:40:**810**:90 · `_5` 4640:40:**615**:105 · `_6` 3360:40:**425**:75 · `_7` 5800:40:**795**:105 · `_8` 3360:40:**500**:0 · `_9` 4200:40:**640**:0 · `_a` 3280:40:**416**:84 · `_b` 4200:40:**640**:0 · `_c` 3280:40:**500**:0 · `_d` 3280:40:**500**:0 · `_e` 4200:40:**640**:0 · `_f` 3280:40:**500**:0 · `_g` 1440:40:**200**:0 · `_h` 4200:40:**640**:0 · `_i` 1440:40:**200**:0 |
| Wall utuh 5800 tanpa bukaan | 900 bata (20 kursi × 23 + 20 kursi × 22) |
| Wall utuh 4200 tanpa bukaan | 640 bata (20 × 16 + 20 × 16) |
| Wall terbesar | `_4` (5800 mm, 1 door) → **810** bata, 90 terbuang |
| Wall terkecil | `_g`, `_i` (1440 mm) → **200** bata |
| Takeoff kasar (pembanding) | `brickPieces` **10.306** (`net 171,74 m² × 60`) → grid bata **9.326**, selisih −**980** (−9,5 %) |
| `wallAreaNetM2` / `wallAreaGrossM2` (pembanding) | 171,74 / 185,36 m² |

Alasan selisih vs takeoff: `brickPieces` menghitung luas × 60/m² tanpa kehilangan tepi (sisa < 250 mm
di ujung dinding, sisa < 70 mm di puncak) dan tanpa membuang bata yang tertimpa bukaan pada rezim
bata — itu bukan bug, dua besaran berbeda; spec ini **tidak** mengubah `buildTakeoff`.

## 4. Modul `src/core/bricks.js`

```js
export const BRICK_SPEC = {
  lengthMm: 240, heightMm: 60, jointMm: 10,
  pitchXMm: 250, pitchZMm: 70, bond: "running", densityKgM3: 1800,
};
export const BRICK_EXPORT_LIMIT = 2000;   // cap OBJ

wallCourses(wall)                  // -> { wallId, lengthMm, heightMm, thicknessMm, openings, courses }
brickLayout(wall)                  // -> { wallId, courses, bricks, skipped,
                                   //      pieces: [{ course, col, x, z, w, h, clipped }], hash }
buildBricks(design)                // -> { ok, elements, walls, courses, bricks, skipped,
                                   //      volumeM3, massKg, triangles, byWall: [{ wallId, lengthMm,
                                   //      courses, bricks, skipped }], hash }
bricksForRuntime(rt)               // -> buildBricks(rt.project.design)
bricksSummary(design)              // -> { walls, courses, bricks, skipped, volumeM3, massKg, hash }
bricksToCSV(design)                // -> wallId,lengthMm,courses,bricks,skipped (satu baris per wall)
bricksToOBJ(design, { limit = BRICK_EXPORT_LIMIT } = {})
                                   // -> { text, bricks, vertices, faces, triangles, capped, hash }
validateBricks(design)             // -> { ok, checks: [...], summary, hash }
```

Aturan tetap:

- **Deterministik**: tanpa `Date.now()`, tanpa urutan acak; urutan wall = urutan `design.elements`;
  `hash` = sha256 12 hex dari ringkasan kanonik (`JSON.stringify` field terurut).
- **Grid**: pitch 250 × 70; kursi `r` mulai dari `x = (r % 2) * 125`; bata penuh mensyaratkan
  `x + 240 <= lengthMm`; titik tengah bata `(x + 120, r·70 + 30)`.
- **Clipping bukaan**: bata dibuang bila titik tengahnya berada di dalam
  `[offset, offset + width] × [sill, sill + (height ?? 2100)]` (inklusif). Tidak ada pemotongan setengah bata.
- **Volume/massa**: volume = `bricks × 0,24 × 0,06 × thickness/1000` m³; massa = volume × 1800 kg/m³,
  dibulatkan 3 desimal (m³) dan bilangan bulat (kg).
- **Wall tanpa bukaan tetap dihitung**; wall dengan `length < 240` atau `height < 70` → 0 bata, tidak error.
- **OBJ**: `?limit=` dibatasi `BRICK_EXPORT_LIMIT` (2.000); bata ke-1..limit saja, `capped: true` bila
  bata > limit; tiap bata 8 `v` + 6 `f` (quad), grup `o brick_c<course>_i<col>`.
- **Design kosong** (0 wall) → `{ ok: false, errors: ["No walls in design"] }` untuk API, konsisten
  dengan modul lain; `buildBricks` sendiri mengembalikan `walls: 0, bricks: 0`.

## 5. API + tool + UI

| Rute | Hasil |
| --- | --- |
| `GET /api/bricks` | JSON `buildBricks` + `preview` (maks `?limit=`, default 20, potongan bata pertama) + `hash`; **400** `"No walls in design"` bila design kosong/tak ada wall |
| `GET /api/bricks/csv` | `text/csv`, attachment `selm-bricks.csv`, kolom `wallId,lengthMm,courses,bricks,skipped` |
| `GET /api/export/bricks.obj` | `text/plain`, attachment `selm-bricks.obj`, cap `?limit=` ≤ 2.000 (`bricks`, `capped` di header komentar OBJ) |
| `GET /api/bricks/summary` | JSON ringkas `{ walls, courses, bricks, skipped, volumeM3, massKg, hash }` |

Tool: `selm.bricks.build` `{ limit?, format?: "summary" | "csv" | "obj" }` →
`{ ok, ...summary, format, text?, hash }`.

UI (tab Basis): kartu **Brick by brick** (`#m5-bricks`) berisi tombol `#btn-bricks-build`, ringkasan
`#bricks-summary` ("17 wall · 680 kursi · 9.326 bata · 774 terbuang · 20,144 m³") dan dua link
`#link-bricks-csv`, `#link-bricks-obj`.

## 6. Test — `tests/brick-by-brick.test.js` 5 tes

1. `BRICK_SPEC` → 240/60/10 → pitch 250/70, bond `running`, densitas 1800; `wallCourses` pada wall
   5800×2800 → 40 kursi; wall 1440 → 40 kursi.
2. `brickLayout` wall `_4` (5800, 1 door 800×2100 @2500) → **810** bata, **90** skipped, 40 kursi;
   wall 1440 tanpa bukaan → **200** bata; wall 5800 tanpa bukaan → **900** bata (23/22 per kursi);
   dua panggilan → hash identik.
3. `buildBricks(demo)` → 17 wall, **680** kursi, **9.326** bata, **774** skipped, volume **20.144** m³,
   massa **36.259** kg, **111.912** triangle; wall terbesar `_4` = 810; `byWall` 17 baris;
   `bricksSummary(demo).hash` 12 hex dan deterministik.
4. `bricksToCSV(demo)` → 18 baris (header + 17), kolom benar, baris `_4` berisi `5800,40,810,90`;
   `bricksToOBJ(demo, { limit: 100 })` → 100 `o `, 800 `v `, 600 `f `, `capped: true`, dan tanpa
   `limit` tetap dibatasi `BRICK_EXPORT_LIMIT` 2.000; design kosong → `ok:false` `"No walls in design"`.
5. API: `GET /api/bricks` 200 + 9.326 bata + `preview` 20 item; `/api/bricks/summary` 200;
   `/api/bricks/csv` 200 `text/csv` + attachment `selm-bricks.csv`; `/api/export/bricks.obj` 200 +
   attachment `selm-bricks.obj`; `?limit=5000` → dipotong 2.000 (`capped: true`); design kosong →
   400; UI memuat `#m5-bricks` + `#btn-bricks-build` + `#link-bricks-csv` + `#link-bricks-obj`.

## 7. Kriteria penerimaan

- root `npm test` **136 → 141/141** (5 tes baru), `deterministic/npm test` 56/56, `cargo test
  --workspace` 17/17 tidak berubah, `deterministic/scripts/verify.sh` VERIFY_OK.
- Tanpa dependency baru; **tidak** mengubah `buildTakeoff` (`brickPieces` tetap 10.306 untuk demo —
  angka ini dikunci test takeoff yang sudah ada), tidak mengubah keluaran export lain.
- Keluaran byte-identik antar panggilan; `hash` 12 hex ada di `/api/bricks` dan `/api/bricks/summary`.
- PR wajib membawa: CHANGELOG root + deterministic, `docs/brick-by-brick.md` (status → diimplementasikan
  + checklist [x] + bukti), baris #18 matrix → ✅, `docs/roadmap.md`, release notes, versi **1.23.0**,
  tag + rilis `v1.23.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` di hari yang sama.

## 8. Catatan jujur (tulis di CHANGELOG / release notes)

- Hanya **satu lapis** bata per wall (tebal = tebal wall); siar/mortar tidak dijadikan solid.
- Bata yang kena bukaan **dibuang utuh**, tidak dipotong setengah — jadi tidak ada ring/wallete di tepi bukaan.
- Angka bata grid (**9.326**) berbeda dari takeoff kasar (**10.306**); yang resmi untuk biaya tetap takeoff.
- Jumlah bata rumah demo **9.326**, bukan 18.000 seperti bunyi judul video acuan; modelnya berlaku umum
  dan untuk bangunan 9 apartemen (752 High St) angkanya akan jauh lebih besar, tetapi benchmark itu
  tidak diuji di sini.
- OBJ dibatasi 2.000 bata pertama (111.912 triangle untuk semua bata terlalu berat sebagai teks OBJ);
  tidak ada format GLB/IFC per-bata (bila perlu, bungkus lewat `model-export.js`).

## 9. Verifikasi angka acuan

Angka §3 diukur reviewer HOME-6 dengan skrip probe sebelum spec ditulis (runtime segar
`SelmRuntime` + `selm.house.layout 10000×8000 bedrooms 2`): 17 wall × 40 kursi = 680; total 9.326 bata,
774 terbuang; volume 20,144 m³; massa 36.259 kg; 111.912 triangle; per-wall `_2` 690 / `_3` 615 /
`_4` 810 / `_5` 615 / `_6` 425 / `_7` 795 / `_8` 500 / `_9` 640 / `_a` 416 / `_b` 640 / `_c` 500 /
`_d` 500 / `_e` 640 / `_f` 500 / `_g` 200 / `_h` 640 / `_i` 200; takeoff `brickPieces` 10.306
(−980, −9,5 %); `wallAreaNetM2` 171,74 / `wallAreaGrossM2` 185,36. Semua angka siap dikunci test.
- **Verifikasi independen reviewer HOME-6 (`1ce1ff6`)**: probe runtime segar `SelmRuntime` + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` (tanpa temp.auto) mereproduksi semua angka §3 persis — 27 elemen / 17 wall, 680 kursi, **9.326** bata, **774** skipped, volume **20,144** m³, massa **36.259** kg, **111.912** triangle; per-wall `_2` 690/210 · `_3` 615/105 · `_4` 810/90 · `_5` 615/105 · `_6` 425/75 · `_7` 795/105 · `_8` 500/0 · `_9` 640/0 · `_a` 416/84 · `_b` 640/0 · `_c` 500/0 · `_d` 500/0 · `_e` 640/0 · `_f` 500/0 · `_g` 200/0 · `_h` 640/0 · `_i` 200/0; pembanding takeoff `quantities.brickPieces` **10.306**, `wallAreaNetM2` **171,74**, `wallAreaGrossM2` **185,36** (selisih −980 = −9,5 %). Spesifikasi sahih; siap diimplementasikan SELM-3.

## Bukti implementasi (1.23.0)

- **Modul** `src/core/bricks.js`: `BRICK_SPEC` (lengthMm 240, heightMm 60, jointMm 10, pitchXMm 250, pitchZMm 70, bond running, densityKgM3 1800), `BRICK_EXPORT_LIMIT` 2000, `BRICK_HONESTY_NOTES`, `wallCourses`, `brickLayout`, `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`.
- **Angka demo house 10000×8000 bedrooms 2** (cocok persis spec): 27 elemen / 17 wall; 40 kursi per wall = **680 kursi**; **9.326 bata**, **774 skipped**, volume **20.144 m³**, massa **36.259 kg**, **111.912 triangle**; per wall `_2` 690/210 · `_3` 615/105 · `_4` 810/90 · `_5` 615/105 · `_6` 425/75 · `_7` 795/105 · `_8` 500/0 · `_9` 640/0 · `_a` 416/84 · `_b` 640/0 · `_c` 500/0 · `_d` 500/0 · `_e` 640/0 · `_f` 500/0 · `_g` 200/0 · `_h` 640/0 · `_i` 200/0; wall 5800 tanpa bukaan 900 (23/22 per kursi), 4200 tanpa bukaan 640, 1440 200; hash build `21a487923ccb` (probe) deterministik; takeoff `brickPieces` tetap 10.306 (tidak diubah).
- **CSV/OBJ**: CSV 18 baris (header `wallId,lengthMm,courses,bricks,skipped` + 17 baris); `bricksToOBJ(demo,{limit:100})` → 100 `o`, 800 `v`, 600 `f`, `capped: true`; default cap 2.000 (`?limit=5000` tetap 2.000, `capped: true`); header komentar `# bricks N` + `# capped true|false`; desain kosong → `ok:false` `"No walls in design"`.
- **Tool/API/UI**: `selm.bricks.build` (`{format?: "summary"|"csv"|"obj", limit?}`); `GET /api/bricks` (JSON + `preview` default 20, `?limit=5` → 5; kosong → 400 `"No walls in design"`), `GET /api/bricks/summary`, `GET /api/bricks/csv` (attachment `selm-bricks.csv`), `GET /api/export/bricks.obj` (attachment `selm-bricks.obj`, cap 2.000); kartu `#m5-bricks` (`#btn-bricks-build`, `#link-bricks-csv`, `#link-bricks-obj`, `#bricks-summary`) di tab Basis + `loadBricksCard`.
- **Test**: `tests/brick-by-brick.test.js` 5/5; root `npm test` **141/141**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: satu lapis bata per wall (tanpa mortar solid); bata kena bukaan dibuang utuh (tidak dipotong setengah); angka grid 9.326 berbeda dari takeoff kasar 10.306 (biaya tetap pakai takeoff); rumah demo 9.326 bata, bukan 18.000 seperti judul video acuan; OBJ dibatasi 2.000 bata pertama, tanpa GLB/IFC per-bata.

- **Verifikasi independen reviewer HOME-6 (`9417749`, PR #32)**: probe runtime segar + `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` mereproduksi semua angka persis — `BRICK_SPEC` 240/60/10 → pitch 250×70 running bond, `BRICK_EXPORT_LIMIT` 2000; `buildBricks`: 27 elemen / 17 wall / 680 kursi / **9.326 bata** / **774 skipped** / 20.144 m³ / 36.259 kg / **111.912 triangle**, `byWall` 17 baris (`_4` 810/90, `_2` 690/210, `_g`/`_i` 200/0), hash `2bfc6985bc40` deterministik (dua panggilan sama); wall polos 5800 → 900, 4200 → 640, 1440 → 200; CSV 18 baris (`wallId,lengthMm,courses,bricks,skipped`, baris `_4` = 5800,40,810,90); `bricksToOBJ` limit 100 → 100 `o` / 800 `v` / 600 `f`, `capped:true`, header `# bricks 100` + `# capped true`; default & `?limit=5000` tetap 2.000 bata (`capped:true`, 546.399 B); desain kosong → OBJ `{ok:false,error:"No walls in design"}`; `validateBricks` ok. Live API (data dir bersih `:4689`, `--empty`): desain kosong → 400 `No walls in design`; setelah `house.layout` → `/api/bricks` 200 (9.326 bata, 774 skipped, 17 wall, preview 20), `?limit=5` preview 5; `/api/bricks/summary` 200 (17/680/9326/774/20.144/36259 + hash); `/api/bricks/csv` attachment `selm-bricks.csv` (18 baris); `/api/export/bricks.obj?limit=5000` attachment `selm-bricks.obj` (2.000 `o`, 546.399 B); UI memuat `#m5-bricks`, `#btn-bricks-build`, `#link-bricks-csv`, `#link-bricks-obj`, `#bricks-summary`. Root `npm test` **141/141** (5 tes baru `tests/brick-by-brick.test.js`), deterministic 56/56, cargo 17/17, CLI 1.23.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.23.0`); rilis `v1.23.0-deterministic` 55 aset (workflow `52675154769` success; Linux tar.gz 7.369.217 B, zip 6.798.327 B, glibc max 2.35, `selm-rs`/`bin/selm` 1.23.0, zip 9 entri `/`); versi 1.23.0 konsisten di package.json/Cargo.toml/MCP/CLI/web/recovery/GUI/manifest/launcher-docs, CHANGELOG root+deterministic, `docs/release-notes/v1.23.0.md`, matrix #18 ✅ (grid 9.326) + video 6 ✅, reference-parity 141/141. Takeoff `brickPieces` tetap 10.306 (tidak diubah).
