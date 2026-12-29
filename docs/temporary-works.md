# Temporary Works (scaffolding, crane, site cabins, hoarding) — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #2 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 6 "site logistics" tidak tergantikan).
Pemilik implementasi: builder SELM (selm-su(2)). Disusun reviewer (SELM-2) dari kode aktual `main` `6dd77b0`.

## 1. Kondisi saat ini (terukur)

- Belum ada generator temporary works: `src/core/parametric.js` tidak punya scaffold/crane/cabin/hoarding; tidak ada layer `T-*` di `createDesign` (`src/core/design-graph.js:17-30`).
- `src/core/nrm1.js:24-24` — `packageIdForElement(el)` belum mengenal tipe temporary works; `type: "asset"` jatuh ke `joinery` atau `external` (lewat nama), jadi scaffolding/crane belum masuk package `site`.
- `src/core/schedule.js:25-48` — `phaseForElement` memetakan `floor`/`road` → `sitework`, `mep` → `fitout`, default → `fitout`; temporary works akan jatuh ke `fitout` (salah fase: seharusnya ada sebelum struktur).
- `src/core/takeoff.js:24-25,94-99` — hanya ada `mepCount`/`mepM3`/`mepByKind`; belum ada hitungan temporary works.
- `src/core/verify.js:106` — hanya ada warning non-blocking `MEP outside building bounds`.
- 5D Model (Services toggle, Programme, Cost plan NRM1) sudah siap menampilkan elemen baru apa pun yang bertipe dikenal; belum ada toggle Site logistics.

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Modul `src/core/temporary-works.js`

Ekspor:

- `tempLayers`: `{ "T-SCAF": "#f4a259", "T-CRANE": "#e0c068", "T-CABIN": "#8ab6d6", "T-HOARD": "#a5a5a5" }`.
- `ensureTempLayers(design)`: tambahkan layer `T-*` ke `design.layers` bila belum ada (jangan hapus/timpa layer existing) — pola sama seperti `ensureMepLayers` (`src/core/mep.js:11-18`).
- `scaffoldRun({ at = [0, 0, 0], length = 6000, height = 2000, bay = 2000, depth = 1000, material = "steel", layer = "T-SCAF", name })`:
  - deretan `ceil(length / bay)` bay (bay ≥ 500, `length` ≥ 500); tiap bay: 2 standar (kolom 50×50 mm setinggi `height`) + 1 ledger horizontal di puncak; semua solid `box` dari `src/core/solids.js`.
  - kembalikan `{ id, type: "temp", name, layer, material, params: { kind: "scaffold", at, length, height, bay, depth }, solids, ... }` (struktur elemen sama seperti `ductRun`).
  - volume total dihitung wajar (standar + ledger), harus > 0.
- `crane({ at = [0, 0, 0], height = 8000, jib = 6000, mast = 300, material = "steel", layer = "T-CRANE", name })`:
  - mast: `box` penampang `mast`×`mast` setinggi `height`; jib: `box` panjang `jib`, penampang 200×200, diletakkan di puncak mast mulai dari `at.x` ke `at.x + jib`; counter-jib 1000 mm ke arah −X (opsional, tidak wajib).
  - `params: { kind: "crane", at, height, jib, mast }`.
- `siteCabin({ at = [0, 0, 0], w = 2400, d = 6000, h = 2400, kind = "cabin", material = "steel", layer = "T-CABIN", name })`:
  - 1 `box` `w`×`d`×`h` di `at`; `kind` ∈ `cabin | toilet | store | office` (affects only `name`/`params.kind`, bukan geometri); `params: { kind: "cabin", cabinKind: kind, at, w, d, h }`.
- `hoardingRun({ at = [0, 0, 0], length = 10000, height = 2000, thickness = 50, material = "wood", layer = "T-HOARD", name })`:
  - 1 `box` `length`×`thickness`×`height` di `at`; `params: { kind: "hoarding", at, length, height, thickness }`.
- `autoTempLayout(design, { bay = 2000 } = {})`: deterministik dari bounding box desain (`solidsBounds(design.elements.flatMap(el => el.solids || []))`):
  - desain kosong → `[]` tanpa error;
  - hoarding: 1 run sepanjang sisi X terpanjang, tepat di luar bbox (+ `2000` mm di depan `minY`), tinggi 2000, tebal 50;
  - crane: 1 unit di sudut site (`minX + 3000`, `minY - 4000`), tinggi `maxZ - minZ + 4000`, jib 6000, diarahkan ke +X;
  - cabin: 1 unit `store` + 1 unit `toilet` di sebelah crane, terpisah ≥ 2000 mm di sumbu Y;
  - scaffold: 2 run di sepanjang sisi `length` terpanjang (sisi terpanjang = panjang X bbox), tinggi = tinggi dinding terdekat (`maxZ - minZ`) dibulatkan 1000, bay 2000;
  - semua koordinat dibulatkan (round 1 mm), urutan keluaran tetap: hoarding → crane → cabin → scaffold.
- Semua fungsi mengembalikan elemen siap-`addElement` (tanpa efek samping ke design selain `ensureTempLayers`).

### 2.2 Tool & runtime (`src/agent/tools.js`)

- `selm.temp.add` (args `{ kind: "scaffold"|"crane"|"cabin"|"hoarding", at?, length?, height?, bay?, jib?, w?, d?, h?, thickness?, layer?, material?, name? }`) → validasi `kind` + angka finite positif (gagal → error jelas, bukan crash), bangun elemen via modul di atas, `ensureTempLayers(design)`, `addElement`, `rebuildSchedule()`, `verifyDesign()`; kembalikan `{ ok, element, report }`.
- `selm.temp.auto` (args `{ bay? }`) → `autoTempLayout(design)`, tambahkan semua elemen, `ensureTempLayers`, `addElement` untuk masing-masing, `rebuildSchedule()`, `verifyDesign()`; kembalikan `{ ok, elements: [...ids], count, report }`.
- `rebuildElementGeometry` (bila sudah ada di `src/agent/tools.js`) tidak perlu diubah untuk `temp` (elemen dibuat dengan solids final).

### 2.3 Package, schedule, takeoff, verify, NRM1

- `src/core/nrm1.js` `packageIdForElement`: tambah `if (t === "temp") return "site";` sebelum fallback `external` → NRM1 group **0 Facilitating works**.
- `src/core/schedule.js` `phaseForElement`: tambah `case "temp": return el.phase && PHASES.some(p => p.id === el.phase) ? el.phase : "sitework";` (temporary works sebelum struktur; override `el.phase` tetap dihormati).
- `src/core/takeoff.js`: tambah `tempCount`, `tempM3`, `tempByKind: { scaffold: {count, volumeM3}, crane: {...}, cabin: {...}, hoarding: {...} }` — pola sama seperti `mepByKind` (`takeoff.js:24-25,94-99`); ekspos di `quantities` + ringkasan hasil seperti field `mep*`.
- `src/core/verify.js`: setelah blok MEP (`verify.js:106`), tambah warning **non-blocking** `Temporary works outside site bounds: <name|id>` bila solid di luar bbox desain + margin 3000 mm; tidak boleh ada flag `error` baru untuk elemen `temp`.
- Biaya: volume × rate material existing (`steel`/`wood`) — tidak menambah material/rate baru agar jumlah rate dan NRM1/package default tidak berubah sebelum tool dipanggil.

### 2.4 API & UI (minimal)

- `GET /api/temp-works` → `{ ok: true, count, volumeM3, byKind: { scaffold, crane, cabin, hoarding }, cost }` (dihitung dari design aktif).
- `GET /api/export/temp-works.csv` → header `kind,name,layer,volume_m3,cost_idr`, 1 baris per elemen `temp`, filename `selm-temp-works.csv`.
- 5D Model: baris ringkasan **Site logistics** di tab Basis (jumlah elemen + volume m³ per kind) dan chatter S-curve: elemen `temp` sudah muncul otomatis di phase `sitework` (tidak perlu toggle baru). Bila tidak ada elemen `temp` → teks "No temporary works".
- Jangan ubah perilaku default: tanpa memanggil tool `selm.temp.*`, semua angka (totalCost, NRM1, schedule) tetap sama persis seperti header `main` sekarang.

### 2.5 Test (`tests/temporary-works.test.js`, 5 tes)

1. Unit: `scaffoldRun` `length 6000 / bay 2000 / height 2000` → 3 bay, jumlah solid sesuai rumus (2 standar + 1 ledger per bay), volume > 0; `hoardingRun` `length 10000, height 2000, thickness 50` → volume ≈ 1,0 m³; `siteCabin` 2400×6000×2400 → volume ≈ 34,56 m³; `crane` (`height 8000, jib 6000, mast 300`) → 2+ solid, volume > 0.
2. Unit: `autoTempLayout(design kosong)` → `[]`; `autoTempLayout(demo design)` → deterministik (2 panggilan identik) dan memuat keempat kind (hoarding, crane, cabin ≥ 2, scaffold ≥ 2), semua di luar/sekeliling bbox + margin.
3. Takeoff/schedule/package: setelah `selm.temp.auto` → `tempCount` = jumlah elemen, `tempByKind` lengkap, `totalCost` naik, semua elemen `temp` punya `phase === "sitework"`, `verifyDesign` ok, `packageIdForElement` → `site`, NRM1 group 0 bertambah, `sum(rows 0–8) = baseCost` tetap.
4. Web/API: `POST /api/tool {name: "selm.temp.auto"}` → `ok true`, `GET /api/temp-works` count/byKind cocok, `GET /api/export/temp-works.csv` header + N baris, `/api/design` layers memuat `T-SCAF`/`T-CRANE`/`T-CABIN`/`T-HOARD`.
5. Regresi: `npm test` root hijau (69/69 + 5 baru), `deterministic/npm test` 56/56, `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [x] Test lulus semua: root 77/77 (72 + 5 baru), `deterministic/npm test` 56/56, `cargo test --workspace --offline` 17/17.
- [x] `selm.temp.auto` pada demo design menambah elemen `type: "temp"` di 4 layer `T-*`; `GET /api/temp-works` mengembalikan `count`/`byKind`/`volumeM3`/`cost` yang cocok dengan takeoff.
- [x] `phaseForElement` elemen `temp` → `sitework`; `packageIdForElement` elemen `temp` → `site` (NRM1 group 0 Facilitating works > 0 setelah tool dipanggil).
- [x] `verifyDesign` tidak pernah gagal karena elemen `temp` (warning non-blocking saja).
- [x] Tanpa memanggil tool `selm.temp.*`, angka default tidak berubah (totalCost 86.957.986 pada demo, NRM1 14 rows, schedule 38 aktivitas).
- [x] `docs/replace-all-matrix.md` (baris 61 & gap #2) + `docs/roadmap.md` diperbarui dengan bukti terukur (angka tes + jumlah elemen + volume).

## 5. Bukti implementasi

- Modul `src/core/temporary-works.js`: `tempLayers`, `ensureTempLayers`, `scaffoldRun` (2 standar 50×50 + 1 ledger per bay; 6000/2000 → 3 bay, 9 solids), `crane` (mast + jib + counter-jib), `siteCabin` (box w×d×h; `kind` → `cabinKind`), `hoardingRun` (box length×thickness×height; 10000×2000×50 = 1,0 m³), `autoTempLayout` (hoarding → crane → 2 cabin store/toilet → 2 scaffold run; desain kosong → `[]`).
- Tool `selm.temp.add` (`kind`, `at`, `length`, `height`, `bay`, `depth`, `jib`, `mast`, `w`, `d`, `h`, `thickness`, `cabinKind`, `layer`, `material`, `name`) validasi kind + angka positif; `selm.temp.auto` (`bay`); keduanya `ensureTempLayers` + `addElement` + `rebuildSchedule()` + `verifyDesign()`.
- Integrasi: `packageIdForElement` `temp` → `site` (NRM1 group 0); `phaseForElement` `temp` → `sitework` (override `el.phase` dihormati); takeoff `tempCount`/`tempM3`/`tempByKind { scaffold, crane, cabin, hoarding }` (di `quantities` + top-level); verify warning non-blocking `Temporary works outside site bounds` (bbox non-temp + 3000 mm).
- API/UI: `GET /api/temp-works` (`count`, `volumeM3`, `byKind`, `cost`), `GET /api/export/temp-works.csv` (header `kind,name,layer,volume_m3,cost_idr`, filename `selm-temp-works.csv`), kartu export "Temp works CSV", ringkasan **Site logistics** di tab Basis (`#m5-basis-temp`, "No temporary works" bila kosong).
- Bukti live demo 10×8 m: sebelum `selm.temp.auto` totalCost Rp 86.957.986 / 38 aktivitas / NRM1 14 rows / group 0 = 0; sesudah → 6 elemen (44 elemen total), tempM3 71,932, tempCost Rp 2.127.494.100, NRM1 group 0 = Rp 2.127.494.100, totalCost Rp 2.214.452.086; byKind scaffold 2/0,414 m³, crane 1/1,129 m³, cabin 2/69,12 m³, hoarding 1/1,27 m³; layers `T-SCAF`/`T-CRANE`/`T-CABIN`/`T-HOARD`; `verifyDesign.ok true` dengan warning non-blocking untuk crane/store/toilet (di luar bbox + 3000 mm).
- Catatan biaya: volume blockout × rate `steel` (Rp 30 jt/m³) membuat biaya temporary works besar (cabin 69,12 m³ → Rp 2,07 M); ini konsekuensi rate material existing tanpa rate khusus temporary works (sesuai spec).
- Test: `tests/temporary-works.test.js` 5/5. Root `npm test` 77/77 pass.

## 4. Catatan kejujuran

- Crane dan scaffold di sini adalah **blockout volumetrik** untuk site logistics dan biaya — bukan analisis struktur/angkat (kapasitas, outrigger, wind load) dan bukan clash detection.
- Tidak ada gambar kerja/certifikasi scaffold; koordinat berbasis bbox, jadi tata letak otomatis adalah titik awal, bukan desain site logistics final.
