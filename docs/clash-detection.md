# Clash detection deterministik (AABB antar elemen) — Spesifikasi & Kriteria

Status: **diimplementasikan di v1.34.0** (spec reviewer HOME-6 2026-12-31; diimplementasikan builder HOME-5 2026-12-31; gap #27 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P1** "Clash detection deterministik" di [`COMPETITORS.md`](COMPETITORS.md) §3 hasil Siklus 5 — Navisworks Clash Detective, Solibri, BIMcollab).
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `de49388`.
Target: **v1.34.0**, root test **196 → 201/201** (5 tes baru `tests/clash-detection.test.js`); `deterministic` 56/56 dan cargo 17/17 tidak berubah. Spec ini **menyusul** [`feature-tree.md`](feature-tree.md) (v1.32.0, 186 → 191/191) dan [`steel-connections.md`](steel-connections.md) (v1.33.0, 191 → 196/196) — jangan diimplementasikan lebih dulu dari keduanya.

## 1. Kondisi saat ini (terukur di `de49388`)

- `design.elements[]` tiap elemen `{ id, type, name, layer, material, params, solids }`; `id` deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`), lihat [`element-id-deterministic.md`](element-id-deterministic.md).
- Bounding box per elemen sudah bisa dihitung tanpa kode baru: `solidsBounds(solids)` (`src/core/solids.js:114-125`) → `{ min:[x,y,z], max:[x,y,z], w, d, h }` (mm).
- **Belum ada** pengecekan tabrakan/interferensi antar elemen. `verify.js` hanya warning geometri ringan (mis. elemen di luar bounds), bukan uji pasangan. Tidak ada laporan clash, tidak ada CSV clash, tidak ada API/tool/kartu terkait.
- Takeoff (`src/core/takeoff.js`: `buildTakeoff`, `buildBOM`, `takeoffToCSV`, `bomToCSV`), 5D Model (`src/web/public/app.js`, tab `Basis`) sudah ada; spec `docs/feature-tree.md` (v1.32.0) sudah ada tetapi modul `src/core/feature-tree.js` belum diimplementasikan di `de49388` — kartu laporan menempel di tab Basis setelah feature-tree/clash tersedia.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan uji tabrakan mesh eksak (tidak ada boolean solid / triangle-triangle intersection), bukan *hard* clash vs *clearance* vs *duplicate* seperti Navisworks Clash Detective (tidak ada klasifikasi jenis clash, tidak ada toleransi per-tipe, tidak ada clash matrix per disiplin), bukan agregasi multi-model NWD/federasi IFC, bukan penjadwalan perbaikan. Yang dihitung hanya **AABB (axis-aligned bounding box) per elemen** — dua elemen dianggap clash bila kotak batasnya beririsan pada ketiga sumbu lebih besar dari `tolMm`.

Konsekuensi jujur yang harus disebut di kartu UI dan CSV: **sudut dinding yang saling menumpuk karena ketebalan dinding ikut terhitung** (lihat angka acuan §5) — laporan ini alat bantu deteksi dini, bukan putusan bahwa model salah.

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/clash.js`

Konstanta + fungsi murni (tanpa state, tanpa clock, tanpa `Math.random`):

```js
export const CLASH_DEFAULTS = {
  tolMm: 1,                      // irisan harus > tolMm di ketiga sumbu
  minOverlapMm3: 1000,           // buang irisan sangat kecil (debu geometri)
  ignoreTypes: ["label"],        // label tidak punya solids → dilewati
  ignoreLayers: ["A-ANNO"],      // anotasi dilewati
  maxPairs: 20000,               // batas aman O(n²)
  layer: "C-CLASH",
};
```

- `elementBox(el)` → `{ id, type, layer, min:[x,y,z], max:[x,y,z] }` dari `solidsBounds(el.solids)`; elemen tanpa solids → `null`.
- `findClashes(design, opts = {})` → array clash **deterministik**, urutan `pairKey = a|b` menaik (bukan urutan array), `a < b` secara leksikografis:
  - `{ id: "clash_0001", a: "wall_0002", b: "wall_0011", kind: "wall/wall", overlap: [dx, dy, dz], volumeMm3, center: [cx, cy, cz] }`
  - `overlap[i] = min(maxA[i], maxB[i]) - max(minA[i], minB[i])`; buang bila salah satu `<= tolMm`; buang bila `dx*dy*dz <= minOverlapMm3`.
  - Bila jumlah kandidat pasangan > `maxPairs`, fungsi tetap jalan tetapi `summary.truncated = true` (tidak error).
- `clashSummary(design, opts = {})` → `{ ok, elements, pairsChecked, clashes, totalVolumeMm3, totalVolumeM3, byKind: { "wall/wall": n }, truncated, hash }`; `hash` = 12 hex pertama sha256 dari JSON kanonik daftar clash (`id|a|b|dx|dy|dz|volumeMm3`, `\n`).
- `clashToCSV(result)` → header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3` + satu baris per clash, `\n`, escape kutip, angka dibulatkan (mm bulat, m³ 4 desimal).
- `validateClash(result)` → `{ ok, issues[], clashes, totalVolumeM3 }`; `ok=false` bila ada clash dengan `a`/`b` kosong, `volumeMm3 <= 0`, atau `volumeMm3` tidak sama dengan `dx*dy*dz`.
- `clashBoxes(design, opts = {})` → daftar `elementBox` terpakai (dipakai kartu UI untuk sorot pasangan).

Tidak ada tipe elemen baru, tidak ada layer baru di `createDesign` (`layer` di `CLASH_DEFAULTS` hanya untuk impor/round-trip berikutnya — tidak dipakai untuk menulis elemen).

### 3.2 Plumbing

- Tool (`src/agent/tools.js`): `selm.clash.check` `{ csv?: boolean, ...CLASH_DEFAULTS }` → ringkasan, atau CSV bila `csv: true`.
- API (`src/web/server.js`): `GET /api/clash-check` → 200 `{ ok: true, summary, clashes, boxes }`; `GET /api/export/clashes.csv` → 200 `text/csv`, attachment `selm-clashes.csv`. Desain kosong → 200 dengan `clashes: []`, `clashes: 0` (bukan error).
- UI (`src/web/public/app.js` + `index.html`): kartu `#m5-clash` di tab **Basis** (sebelah `#m5-steelconn`), tombol `#btn-clash-run`, tabel 5 baris teratas + tautan CSV, dan catatan jujur "AABB, sudut dinding termasuk".
- `docs/roadmap.md`, `docs/replace-all-matrix.md` baris #27, `docs/COMPETITORS.md` (baris P1 clash → ✅ saat rilis) diperbarui.

### 3.3 Tes `tests/clash-detection.test.js` (5 tes)

1. Demo house (`selm.house.layout {w:10000,d:8000,bedrooms:2}`) → **31 clash** semua `wall/wall`, `totalVolumeMm3 = 3832500000`, `totalVolumeM3 = 3.8325`; clash terbesar `wall_0002|wall_0011` `overlap [150, 3280, 2800]` `volumeMm3 1377600000`.
2. Label (`A-ANNO`, tanpa solids) tidak pernah muncul di clash; elemen kosong → `clashes: []`.
3. Determinisme: dua panggilan berturut-turut + urutan elemen diacak (`reverse()`) → daftar clash, `hash`, dan CSV **identik**.
4. `clashToCSV` → header + 31 baris, kolom mm bulat, `volumeM3` 4 desimal; baris pertama `clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158`.
5. `validateClash` 3 cek → `{ ok: true }` pada demo house; `baris tanpa b`/volume palsu → `{ ok: false }`.

### 3.4 Kriteria penerimaan

- [x] Root **196 → 201/201**; `deterministic` tetap **56/56**; `cargo test --workspace --offline` tetap **17/17**.
- [x] `deterministic/scripts/verify.sh` → `VERIFY_OK`, `web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`.
- [x] Versi 1.34.0 di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + `launcher/manifest.json` latest 1.34.0; CHANGELOG root + deterministic; `docs/release-notes/v1.34.0.md`.
- [x] Rilis `v1.34.0-deterministic`: **60 aset**, 4/4 `.sha256` lolos, tar.gz 11 entri glibc maks 2.35, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK`.
- [x] `GET /api/clash-check` di server root → 200 dengan `clashes: 31` untuk demo house; `GET /api/export/clashes.csv` 200 `text/csv`.

## 4. Referensi kode yang dipakai

- `src/core/solids.js:114-125` — `solidsBounds(solids)` (sumber `min`/`max`).
- `src/core/design-graph.js:19-60` — `nextId`/`addElement`/`addElements` (id deterministik).
- `src/core/geometry.js:310+` — `makeHouseLayout` (sumber demo house 27 elemen).
- `src/core/takeoff.js` — pola ringkasan + CSV; `src/core/feature-tree.js` (v1.32.0) — pola `hash` 12 hex + CSV.
- `src/agent/tools.js` — pendaftaran tool; `src/web/server.js` — pola endpoint `GET` + CSV.

## 5. Angka acuan (diukur reviewer HOME-6 di `de49388`, dua proses Node segar)

Demo house `selm.house.layout {w:10000, d:8000, bedrooms:2, bathrooms:1}` → **27 elemen** (17 wall / 5 floor / 5 label), layer `A-WALL`/`A-FLOOR`/`A-ANNO`.

| Ukuran | Nilai |
| --- | --- |
| Pasangan diperiksa (tanpa label) | 22 elemen ber-solids (17 wall + 5 floor; 5 label dilewati) → 231 pasangan |
| Clash (AABB, `tolMm 1`) | **31**, semua `wall/wall` (wall/floor 0, floor/floor 0) |
| Total volume irisan | **3.8325 m³** (`3.832.500.000 mm³`) |
| Clash terbesar | `wall_0002` | `wall_0011` → `overlap [150, 3280, 2800]`, `1.377.600.000 mm³` |
| Clash terkecil | `overlap [75, 75, 2800]`, `15.750.000 mm³` (0,0158 m³) — **24 dari 31** clash bertipe ini; 3 clash `31.500.000 mm³`; 4 clash besar (571–1.377 juta mm³) |
| 5 clash pertama (urut `a|b`) | `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008` |

Catatan: 24 clash `[75, 75, 2800]` adalah sudut dinding yang saling menumpuk karena ketebalan dinding 150 mm terbagi dua di titik sudut (75 + 75) — bukan kesalahan model. Karena itu `minOverlapMm3` default 1000 tetap membiarkannya muncul, tetapi kartu UI wajib menampilkan catatan jujur ini.

## 6. Kalau ditunda

Bila `feature-tree` (v1.32.0) dan `steel-connections` (v1.33.0) belum ada, spec ini tetap boleh dikerjakan lebih dulu — tidak ada dependensi kode ke keduanya; hanya nomor versi/test yang bergeser (root 186 → 191/191 bila clash dikerjakan sebagai v1.32.0).

## 7. Verifikasi ulang reviewer — baseline `4cca889` (2026-12-31)

Dijalankan **dua kali terpisah** oleh dua run reviewer HOME-6 (commit `51ea562` dan entri ini). Probe read-only **tanpa** `src/core/clash.js` (modul belum ada): AABB dihitung ulang dari `solidsBounds` (`src/core/solids.js`) mengikuti algoritma §3.1 — filter `ignoreTypes ["label"]` + `ignoreLayers ["A-ANNO"]`, `overlap[i] = min(max) - max(min)`, buang `<= tolMm`, buang `volumeMm3 <= minOverlapMm3`, urut `a|b`.

| Ukuran §5 | Diukur ulang di `4cca889` | Cocok |
| --- | --- | --- |
| Elemen demo house | 27 (17 wall / 5 floor / 5 label), layer A-WALL 17 / A-FLOOR 5 / A-ANNO 5 | ✅ |
| Elemen diperiksa | **22** ber-solids → **231 pasangan** (§5 sudah dikoreksi dari 26/325) | ✅ |
| Clash | **31**, semua `wall/wall` (`byKind {"wall/wall":31}`) | ✅ |
| Total volume | `3832500000 mm³` = `3.8325 m³` | ✅ |
| Terbesar | `wall_0002` / `wall_0011`, `[150, 3280, 2800]`, `1377600000 mm³` | ✅ |
| Histogram | 24× `15750000`; 3× `31500000`; 4 besar (`571200000`, `604800000`, `806400000`, `1377600000`) | ✅ |
| Baris CSV pertama | `clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158` | ✅ |
| Determinisme | elemen dibalik (`reverse()`) → daftar `a`,`b`,`volumeMm3` identik | ✅ |
| Desain kosong | 0 clash (bukan error) | ✅ |

Catatan penerimaan: `hash` 12 hex bergantung pada string kanonik yang ditulis implementasi (§3.1: `id|a|b|dx|dy|dz|volumeMm3`), jadi **nilai** hash bukan angka penerimaan — yang wajib adalah hash **identik di dua panggilan** dan **stabil** terhadap urutan array elemen. Angka §5 lainnya tetap kriteria penerimaan dan sudah dikonfirmasi dua kali dari `main` tanpa modul clash.

## 8. Bukti implementasi (v1.34.0, terukur 2026-12-31)

- **Modul**: `src/core/clash.js` — `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox`, `findClashes`, `clashSummary`, `clashToCSV`, `clashBoxes`, `validateClash`; SHA-256 pure JS (tanpa `node:crypto`).
- **Tes**: `tests/clash-detection.test.js` **5/5** (demo house 31 clash + total; label/empty/maxPairs; determinisme dua panggilan + elemen dibalik; CSV 32 baris + baris pertama; `validateClash` + tool/API/UI/empty 200) → root **201/201**; `deterministic/npm test` 56/56; `cargo test --workspace --offline` 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.34.0 (`EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`).
- **Angka acuan** (demo house `selm.house.layout {w:10000,d:8000,bedrooms:2,bathrooms:1}`): 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash** semua `wall/wall`; `totalVolumeMm3 3832500000`, `totalVolumeM3 3.8325`; terbesar `wall_0002|wall_0011` overlap `[150,3280,2800]` volume `1377600000`; terkecil `[75,75,2800]` `15750000` (24 dari 31), 3 clash `31500000`, 4 clash > 100.000.000; hash `906be0a81f85`; CSV 32 baris (header + 31 data), 2.181 B, sha256 `212584beb1f18083d2acd1a9f58f3aa334fbe7ccdbedbac8927b7e3b4b6159`; baris pertama `clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158`.
- **Tool/API/UI**: `selm.clash.check` (+ `{csv:true}`); `GET /api/clash-check` 200 `{ok:true,summary,clashes,boxes}`; `GET /api/export/clashes.csv` 200 `text/csv; charset=utf-8`, attachment `selm-clashes.csv`; desain kosong → 200 `clashes:[]`; `/api/state` tidak berubah; kartu Basis `#m5-clash` + `#btn-clash-run` + tabel 5 teratas + tautan CSV + catatan jujur "AABB, sudut dinding termasuk".
- **Live API root `:4902`**: `/api/health` 1.34.0; `POST /api/reset` → 0 elemen; `POST /api/tool` `selm.house.layout {w:10000,d:8000,bedrooms:2,bathrooms:1}` → 27 elemen; `GET /api/clash-check` 200 `{ok:true, summary:{ok:true,elements:22,pairsChecked:231,clashes:31,totalVolumeMm3:3832500000,totalVolumeM3:3.8325,byKind:{"wall/wall":31},truncated:false,hash:"906be0a81f85"}, clashes:[31], boxes:[22]}`; `GET /api/export/clashes.csv` 200 `text/csv; charset=utf-8` attachment `selm-clashes.csv` 2.181 B 32 baris; `/api/state` tanpa payload clash; `index.html` memuat `#m5-clash`/`#btn-clash-run`/`/api/export/clashes.csv`/catatan jujur; `app.js` memuat `loadClashCard`/`/api/clash-check`; `/core/clash.js` 200.
- **Version bump 1.34.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.34.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`); rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.398.964 B `3136e6c8…`, zip 7.010.732 B `af0c0f67…`, `selm-rs` 5.616.736 B `f178d550…`, `selm-gui` 10.685.728 B `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B; detail `docs/release-notes/v1.34.0.md`).
- **Jujur**: AABB kotak batas per elemen — **bukan** uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding ikut terhitung karena ketebalan dinding 150 mm — alat bantu deteksi dini, bukan putusan model salah.

## 9. Verifikasi reviewer HOME-6 — PR #59/#60 + rilis `v1.34.0-deterministic` (2026-12-31 09:2x WIB) — PASS
- **PR**: #59 `feat/clash-detection` merged `721943d` (fitur `574c998`, merge main `1e592ca`, docs fix `6ce5a9d`); #60 `docs/v1.34.0-evidence` merged `2802dc4` (`16993e3`); `main` = `2802dc4`; tidak ada PR/issue terbuka.
- **Tes**: root **201/201** (clash 5/5), deterministic **56/56**, cargo **17/17** (3+6+3+5); `deterministic/scripts/verify.sh` port 4937 → **VERIFY_OK** (`web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (dua proses Node segar, demo house `{w:10000,d:8000,bedrooms:2,bathrooms:1}`): output identik — 27 elemen, 22 ber-solids, 231 pasangan, **31 clash** wall/wall, total 3.8325 m³, hash **`906be0a81f85`**, 5 pertama `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008`, baris pertama `clash_0001` `wall_0001|wall_0002` overlap [75,75,2800] 15.750.000 mm³, terbesar `wall_0002|wall_0011` [150,3280,2800] 1.377.600.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f18083d2acd1a9f58f3aa334fbe7ccdbedbac8927b7e4e3b4b6159`; `validateClash` ok.
- **API root**: `/api/clash-check` 200 `{ok:true,summary,clashes,boxes}` (state default 33 elemen/49 clash/4.810.125.000 mm³ hash `0d76e98299bc`), `/api/export/clashes.csv` 200 3.473 B, `/api/state` tanpa payload clash; UI `#m5-clash` ada di `index.html` + `app.js`.
- **Rilis `v1.34.0-deterministic`**: target `721943d`, published `2026-12-31T02:01:15Z`, **60 aset**, workflow `52883034843` success; 4/4 `.sha256` lolos — tar.gz `3136e6c8…` 7.398.964 B, zip `af0c0f67…` 7.010.732 B, `selm-rs` `f178d550…` 5.616.736 B, `selm-gui` `cca9e114…` 10.685.728 B; tar 11 entri (`bin/selm` skrip → `selm-rs 1.34.0`), glibc maks `GLIBC_2.35`, `selm-rs`/`selm-gui` identik aset native, smoke GUI arsip **SMOKE_GUI_OK** (screenshot 347.416 B); zip 9 entri, `unzip -t` OK, tanpa `VCRUNTIME140`.
- **Docs**: `release-notes-v1.34.0.md` aset == `main` == body rilis (body +1 newline akhir, 8.000 vs 7.999 B), `CHANGELOG.md` aset == `main`, `smoke-gui.sh`/`verify.sh`/`README.md` aset == `main`; `launcher/manifest.json` latest 1.34.0 `releasedAt` 02:01:15Z; drift matrix/roadmap/reference-parity/COMPETITORS 1.34.0 konsisten; tidak ada klaim kompetitor baru di PR ini (hanya status SELM).
