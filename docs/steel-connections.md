# Steel connections lite (end plate + baut) + NC/DSTV — Spesifikasi & Kriteria

Status: **diimplementasikan di v1.33.0** (spec reviewer HOME-6 2026-12-31; diimplementasikan, diverifikasi, dan dirilis builder HOME-5 2026-12-31; gap #26 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P1 Tekla** "Steel connection lite + NC/DSTV" di [`COMPETITORS.md`](COMPETITORS.md)).
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `8c7bf2f`.
Target: **v1.33.0**, root test **191 → 196/196** (5 tes baru `tests/steel-connections.test.js`); `deterministic` 56/56 dan cargo 17/17 tidak berubah. Spec ini menyusul [`pdf-export-root.md`](pdf-export-root.md) (v1.31.0, root 181 → 186/186) dan [`feature-tree.md`](feature-tree.md) (v1.32.0, root 186 → 191/191) — **jangan diimplementasikan lebih dulu dari keduanya**.

## 1. Kondisi saat ini (terukur di `8c7bf2f`)

- `design.elements[]` tiap elemen `{ id, type, name, layer, material, params, solids }`. Tipe struktural yang ada: `column` (`params {x,y,w,d,height,z}`, `makeColumn`) dan `beam` (`params {start:[x,y],end:[x,y],width,depth,z}`, `makeBeam`, `src/core/geometry.js:89-113`). Demo house default (`selm.house.layout {w:10000,d:8000,bedrooms:2}`) = 27 elemen **tanpa** column/beam (hanya 17 wall, 5 floor, 5 label).
- `selm.house.layout` menerima `columns` dan `beams` berupa **array** (`src/agent/tools.js:152-172`); nilai boolean → error `columns is not iterable`. Bentuk entri: `columns: [{x,y,w,d,height,material}]`, `beams: [{start,end,width,depth,z,material}]`.
- Material baja ada di `MATERIAL_PROPERTIES` [`src/core/stress.js:1-6`](stress.js): `steel: { E: 200000, fy: 275 }` (MPa); `analyzeBeam`/`analyzeColumn` sudah 1D (σ, SF, δ, buckling Euler) tapi **belum ada** model sambungan.
- `packageIdForElement` (`src/core/nrm1.js:19-24`) memetakan `column`/`beam` dengan material `steel`/`wood` → package **`frame`** ("CLT & structural steel"); `takeoff.js` belum menghitung sambungan; layer `A-BEAM`/`A-COLS` ada di `design.layers` tetapi tidak ada layer sambungan.
- Tidak ada modul sambungan baja, tidak ada NC/DSTV, tidak ada takeoff baut/plat.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan design sambungan struktural (tidak ada cek geser baut, tarik/tekan pelat, las, atau momen kapasitas), bukan pengganti Tekla Connection Designer, dan **bukan file `.nc1` DSTV biner** — keluaran NC berupa CSV potongan (nama file `selm-nc.csv`), bukan format DSTV penuh. Semua angka adalah **takeoff geometrik** (jumlah, volume, massa) dari dimensi yang diberikan pengguna.

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/steel-connections.js`

Konstanta + fungsi murni (tanpa state, tanpa clock):

```js
export const STEEL_CONN_DEFAULTS = {
  plateW: 200, plateH: 200, plateT: 10,      // end plate (mm)
  boltD: 16, boltLen: 40,                    // M16 x 40
  boltRows: 2, boltCols: 2,                  // 4 baut per joint
  jointTolMm: 300,                           // toleransi ujung balok ke kolom
  steelDensityKgM3: 7850,                    // sama dengan massa jenis baja
  layer: "S-CONN",
};
```

- `findJoints(design, opts = {})` → array joint deterministik:
  - Untuk setiap `beam`, cek kedua ujungnya (`start`, `end`): cari `column` terdekat dengan jarak pusat-ke-ujung ≤ `jointTolMm`; yang menang = jarak terkecil, seri → id lebih kecil.
  - Joint: `{ id: "conn_0001", beamId, columnId, at: "start"|"end", x, y, z }`; `id` urut `beamId` lalu `at` (bukan urutan array) − sama dengan konvensi [`element-id-deterministic.md`](element-id-deterministic.md). Tanpa balok→kolom yang cocok → tidak ada joint (tidak error).
- `plateMassKg({ w = plateW, h = plateH, t = plateT } = {})` → `w*h*t * steelDensityKgM3 / 1e9` (kg, dibulatkan 4 desimal).
- `boltMassKg({ d = boltD, len = boltLen } = {})` → `π*(d/2)²*len * steelDensityKgM3 / 1e9` (silinder solid).
- `steelConnections(design, opts = {})` → `{ joints, pieces, summary }`:
  - `pieces`: `{ piece: "conn_0001:plate", kind: "plate", profile: "PL 200x200x10", lengthMm: 0, qty: 1, massKg }` dan `{ piece: "conn_0001:bolt", kind: "bolt", profile: "M16x40", qty: 4, massKg }`.
  - `summary`: `{ joints, plates, bolts, plateMassKg, boltMassKg, totalMassKg }`.
- `steelConnSummary(design, opts = {})` → hanya `summary`.
- `steelConnToCSV(result)` → header `piece,kind,profile,length_mm,qty,mass_kg` + 2 baris per joint, `\n`, escape kutip.
- `makeSteelConnections(design, opts = {})` → array elemen `{ type: "conn", layer: "S-CONN", material: "steel", name: "End plate conn_0001", params: { jointId, beamId, columnId, plateW, plateH, plateT, boltD, boltLen, bolts: 4 }, solids: [] }` untuk ditambahkan lewat `addElements` (blockout volumetrik hanya pelat: `box` 200×200×10 di titik joint).
- `validateSteelConnections(result)` → `{ ok, issues[], joints, bolts, totalMassKg }`; `ok=false` bila `joints < 0`, massa negatif, atau ada joint tanpa `beamId`/`columnId`.

### 3.2 Plumbing

- `packageIdForElement` (`src/core/nrm1.js`): `type === "conn"` → **`frame`** (jangan mengubah pemetaan tipe lain).
- `takeoff.js`: tambah `steelConnCount`, `steelConnBoltCount`, `steelConnMassKg` (0 bila tidak ada `conn`); baris BOM memakai `takeoff` yang sama.
- `verify.js`: warning non-blocking `Steel connection outside beam/column bounds` bila titik joint di luar bbox balok+kolom.
- Tool (`src/agent/tools.js`): `selm.steel.connections` (ringkasan; `{ csv: true }` → CSV) dan `selm.steel.add` `{ addToDesign?: boolean, ...STEEL_CONN_DEFAULTS }` → elemen `conn` (via `addElements`, lalu `rebuildSchedule()` + `verifyDesign()` seperti `selm.mep.auto`).

### 3.3 API (`src/web/server.js`)

- `GET /api/steel-connections` → 200 `{ ok: true, summary, joints, pieces }`.
- `GET /api/export/steel-connections.csv` → 200 `text/csv`, attachment `selm-steel-connections.csv`.
- `POST /api/steel-connections/add` → 200 `{ ok: true, added, summary }`; design tanpa balok/kolom → 200 dengan `added: 0` (bukan error).
- Jangan menambah payload ke `/api/state`.

### 3.4 UI (`src/web/public/app.js` + `index.html`)

- Kartu kecil di tab **Basis** (pola sama dengan `#m5-step3mf`): `#m5-steelconn` — ringkasan `joints / plates / bolts / total mass` + tombol `Add connections` (`data-steelconn-add`) + link CSV.
- Badge di baris elemen `beam`/`column` di inspector: `Joints: 2` (panggil `/api/steel-connections` sekali saat tab Basis dibuka; tidak polling).
- Catatan kejujuran ditampilkan di kartu: "Takeoff geometrik — bukan cek kekuatan sambungan."

### 3.5 Test (`tests/steel-connections.test.js`, 5 tes)

Referensi terukur (desain uji): 2 kolom baja 300×300×2800 di `(0,0)` dan `(5800,0)` + 1 balok baja 200×300 `start [0,0] end [5800,0] z 2500` → **2 joint** (satu di tiap ujung balok).
Angka yang harus cocok (dihitung `python3`: pelat `200*200*10 = 400.000 mm³` → **3,14 kg**; baut `π*8²*40 = 8.042,48 mm³` → **0,0631 kg**; 4 baut → **0,2525 kg**; per joint **3,3925 kg**; 2 joint **6,7851 kg**; 8 baut **0,5051 kg**):

1. Unit: `findJoints` → 2 joint, `id` `conn_0001`/`conn_0002`, `at` `start`/`end`, `beamId`/`columnId` benar; desain tanpa kolom → 0 joint.
2. Unit: `steelConnections` → `summary.joints 2`, `plates 2`, `bolts 8`, `plateMassKg` ≈ 6,2800, `boltMassKg` ≈ 0,5051, `totalMassKg` ≈ 6,7851 (±0,001); dua panggilan → identik (deterministik).
3. Unit: `steelConnToCSV` → header `piece,kind,profile,length_mm,qty,mass_kg` + 4 baris data; `validateSteelConnections` → `ok true`.
4. Unit: `makeSteelConnections` → 2 elemen `type: "conn"` layer `S-CONN`; setelah `addElements` + `rebuildSchedule`, `packageIdForElement` = `frame`, takeoff `steelConnCount 2`, `steelConnBoltCount 8`, `steelConnMassKg` ≈ 6,7851.
5. Web: `GET /api/steel-connections` 200 (summary + joints + pieces), `GET /api/export/steel-connections.csv` 200 `text/csv` header benar, `POST /api/steel-connections/add` menambah elemen `conn`; `index.html` memuat `m5-steelconn` atau `app.js` memuat `loadSteelConnCard`.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [x] Root `npm test` **196/196**, `deterministic/npm test` 56/56, `cargo test --workspace --offline` 17/17, `deterministic/scripts/verify.sh` → `VERIFY_OK` (nyalakan server di port baru dulu).
- [x] `GET /api/steel-connections` 200 dengan angka referensi di atas; CSV header `piece,kind,profile,length_mm,qty,mass_kg`.
- [x] `type: "conn"` masuk package `frame`; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg` terisi; tidak ada perubahan pada desain yang tidak punya `conn`.
- [x] Kartu `#m5-steelconn` + tombol Add + link CSV ada; catatan kejujuran (bukan cek kekuatan sambungan, CSV bukan DSTV `.nc1` biner) tertulis di kartu dan di dokumen ini.
- [x] `docs/replace-all-matrix.md` baris #26 + tabel fitur 5D, [`roadmap.md`](roadmap.md), [`COMPETITORS.md`](COMPETITORS.md) (baris P1 Tekla), `CHANGELOG.md` root + `deterministic/CHANGELOG.md` sinkron dengan angka terukur.
- [x] Versi **1.33.0** seragam (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json`, `/api/health`); rilis `v1.33.0-deterministic` **60 aset** (8 inti + 52 pendamping manual — lihat [`step-3mf-export.md`](step-3mf-export.md) §9).

## 5. Referensi kode

- `src/core/geometry.js:89-113` (`makeColumn`, `makeBeam`) — bentuk `params` yang dirujuk `findJoints`.
- `src/core/stress.js:1-6` (`MATERIAL_PROPERTIES.steel` E 200.000 / fy 275) — dasar material baja.
- `src/core/nrm1.js:19-24` (`packageIdForElement`) — tambah cabang `conn → frame`.
- `src/core/takeoff.js:16` (`buildTakeoff`) — tempat field `steelConn*`.
- `src/agent/tools.js:152-172` (`selm.house.layout`, argumen `columns`/`beams` berupa array) dan `:816` (`selm.stress.analyze`) — pola tool.
- `tests/mep.test.js` — pola `selm.mep.auto` → takeoff (`mepCount`/`mepM3`/`mepByKind`), bisa disalin untuk `steelConn*`.

## 6. Kenapa ini P1

Tekla (dan BricsCAD/Rhino steel) menonjolkan **steel connections + NC/DSTV**; SELM sudah punya balok/kolom deterministik, material baja, dan takeoff 18 package, tapi sambungan belum dihitung sama sekali — takeoff baja berhenti di volume balok. Takeoff sambungan lite menutup gap itemisasi baja tanpa menyentuh kernel geometri, dan tetap jujur: jumlah, massa, CSV potongan — bukan design sambungan.

## Verifikasi ulang reviewer HOME-6 (2026-12-31 01:4x WIB)

- Klaim kondisi saat ini dicek ulang di `main` `70078a5`: `selm.house.layout` menerima `columns`/`beams` bertipe array (`src/agent/tools.js:152-172`); `MATERIAL_PROPERTIES` `src/core/stress.js:1-6` berisi `steel: { E: 200000, fy: 275 }`, `wood`, `concrete`, `default`; `packageIdForElement` (`src/core/nrm1.js:23-31`) memetakan `column`/`beam` material `wood`/`steel` → `frame`; `takeoff.js` belum menghitung sambungan/baut/plat. Tidak ada koreksi.

## 7. Bukti implementasi (v1.33.0, terukur 2026-12-31)

- **Modul**: `src/core/steel-connections.js` — `STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`.
- **Tes**: `tests/steel-connections.test.js` **5/5** (joint/urutan/no-column; summary/massa/determinisme; CSV 5 baris + validasi; make/add + takeoff/NRM1/BOM/schedule/warning; web API/tool/UI/empty 200) → root **196/196**; `deterministic/npm test` 56/56; `cargo test --workspace --offline` 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.33.0 (`EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`).
- **Angka referensi** (2 kolom baja 300×300×2800 di `(0,0)`/`(5800,0)` + 1 balok baja 200×300 `start [0,0] end [5800,0] z 2500`): 2 joint (`conn_0001` start / `conn_0002` end); 2 pelat / 8 baut; `plateMassKg` 6,28; `boltMassKg` 0,5051; `totalMassKg` 6,7851; CSV 5 baris (header + 4 data), 256 B, sha256 `486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c`; `validateSteelConnections` ok; `makeSteelConnections` 2 elemen `conn` layer `S-CONN` + 1 solid pelat; `packageIdForElement` = `frame`; takeoff `steelConnCount` 2 / `steelConnBoltCount` 8 / `steelConnMassKg` 6,7851; desain tanpa conn → 0.
- **Live API root `:4901`**: `/api/health` 1.33.0; desain default server tanpa balok → `/api/steel-connections` 200 0 joint; setelah layout referensi ditambahkan → 2 joint / 4 pieces / total 6,7851 kg; CSV 200 `text/csv` attachment `selm-steel-connections.csv` 256 B sha256 `486054f3c5aa…`; `POST /api/steel-connections/add` 200 `{ok:true,added:2,summary}` report ok; `/api/state` tidak memuat payload steel connections.
- **Version bump 1.33.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.33.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`); rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B); tar.gz 7.395.823 B `e3b4a35c…`, zip 7.007.911 B `e905e395…`, `selm-rs` 5.616.752 B `d8fbb1b9…`, `selm-gui` 10.685.736 B `607f215d…` (detail `docs/release-notes/v1.33.0.md`).
- **Jujur**: takeoff geometrik (jumlah, volume, massa) dari dimensi yang diberikan — bukan design sambungan struktural (tanpa cek geser baut, tarik/tekan pelat, las, momen kapasitas), bukan Tekla Connection Designer, CSV potongan bukan file `.nc1` DSTV biner.

## 8. Verifikasi reviewer HOME-6 (v1.33.0, PR #57 + #58, 2026-12-31 08:0x WIB)

Verifikasi independen di worktree bersih terpisah @ `8633a71` (merge PR #57 `feat/steel-connections`, 00:47Z; fitur `a93200c`), tanpa `node_modules` lama:

- **Instalasi segar**: `cd deterministic && npm ci` sukses (9 packages, 0 vulnerabilities).
- **Tes**: root **196/196** (`tests/steel-connections.test.js` 5/5), deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), CLI `1.33.0`, `verify.sh` port 4630 **VERIFY_OK** (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (2 `SelmRuntime` segar `Alpha` vs `Beta`, layout referensi: 2 kolom baja 300×300×2800 di (0,0)/(5800,0) + balok baja 200×300 `start [0,0] end [5800,0] z 2500`): `STEEL_CONN_DEFAULTS` persis (`plateW:200, plateH:200, plateT:10, boltD:16, boltLen:40, boltRows:2, boltCols:2, jointTolMm:300, steelDensityKgM3:7850, layer:"S-CONN"`); `findJoints` 2 joint `conn_0001` start (0,0,2500) / `conn_0002` end (5800,0,2500) identik; array elemen dibalik → joint identik; tanpa kolom → `[]`; `plateMassKg()` 3.14, `boltMassKg()` 0.0631; `steelConnections` summary `{joints:2,plates:2,bolts:8,plateMassKg:6.28,boltMassKg:0.5051,totalMassKg:6.7851}` identik; 4 pieces (`conn_0001:plate` PL 200x200x10 q1 3.14, `conn_0001:bolt` M16x40 q4 0.2525, `conn_0002:plate`, `conn_0002:bolt`); CSV **256 B**, 5 baris (header + 4), header `piece,kind,profile,length_mm,qty,mass_kg`, sha256 **`486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c`** identik keduanya; `validateSteelConnections` `{ok:true,issues:[],joints:2,bolts:8,totalMassKg:6.7851}`.
- **Live API :4632** (design default server tanpa balok): `/api/health` 1.33.0; `GET /api/steel-connections` 200 `{ok:true,summary:{joints:0,plates:0,bolts:0,...},joints:[],pieces:[]}`. UI kartu `#m5-steelconn` (`index.html:506`, `#steelconn-summary`, `loadSteelConnCard` `app.js:2659`); tool `selm.steel.connections` (`tools.js:583`).
- **Rilis `v1.33.0-deterministic`** (00:47:59Z, target `8633a71`, workflow `52873412175` success): **60 aset**; 4/4 `.sha256` lolos `sha256sum -c` (tar.gz `e3b4a35c4f68…` 7.395.823 B, zip `e905e395ce5f…` 7.007.911 B, selm-rs `d8fbb1b963a7…` 5.616.752 B, selm-gui `607f215d12c3…` 10.685.736 B); tar.gz 11 entri versi `1.33.0` glibc maks 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.567 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows `zip entries: 9 self-contained CRT OK`. Aset sempat 50 saat pertama dicek 00:56 UTC lalu lengkap 60 pada 00:58 UTC; aset `release-notes-v1.33.0.md` (10.219 B, `3b3069c44de4…`) dan `CHANGELOG.md` (258.294 B, `41ca7d666ffa…`) final identik `origin/main` `0b0e643` (dicek ulang setelah builder unggah ulang); `smoke-gui.sh` `35643b1aa2b3…`, `verify.sh` `400003656d0d…`, `README.md` `fb37b9a52a53…` identik repo.
- **Drift**: tidak ada — versi 1.33.0 konsisten (`deterministic/package.json`, `Cargo.toml`, `launcher/manifest.json` latest 1.33.0, `docs/launcher-docs.json`, web health), `docs/reference-parity.md` 196/196, `docs/replace-all-matrix.md` 196/196 + steel ✅ 1.33.0, `docs/roadmap.md` steel ✅ 1.33.0, `deterministic/README.md` 1.33.0. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
