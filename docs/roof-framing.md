# Gap #31 — Roof framing lite (truss kayu/stick) deterministik

Status: **implemented + released v1.38.0** — increment 1 (modul core + tes 5/5), increment 2 (plumbing tool/API/schedule/takeoff/verify + UI kartu `#m5-roofframe` + tes), increment 3a (bump versi 1.38.0 seragam + `docs/release-notes/v1.38.0.md` + docs rilis), dan increment 3b (rilis `v1.38.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + bukti) selesai 2026-12-31. Spec disusun reviewer HOME-6, 2026-12-31.
Target: **v1.38.0**, root **216 → 221/221** (`tests/roof-framing.test.js` 5/5). Tanpa mengubah perilaku fitur yang sudah ada.

## 1. Masalah

Atap SELM (`roof_0001`, layer `A-ROOF`) hanya **permukaan** (1 solid prisma gable). Takeoff menghitung luas/volume penutup atap, tetapi
tidak ada **rangka atap** (kuda-kuda / truss) — sementara Chief Architect punya framing/roof generator otomatis (lihat
`docs/COMPETITORS.md` §3 baris "Framing/roof generator (truss/stick)", kandidat siklus 4). Akibatnya:

- takeoff kayu/rangka atap = 0 (tidak bisa dipakai untuk BOM/material order),
- tidak ada jumlah kuda-kuda / panjang kayu / berat per truss,
- gambar kerja tidak bisa menampilkan posisi kuda-kuda.

## 2. Ruang lingkup (jujur, lite)

**Termasuk:** rangka **2D per bidang kuda-kuda** dari bbox & pitch atap yang **sudah ada** di `roof.params` — posisi kuda-kuda, 4 anggota per
kuda-kuda (tie beam, 2 rafter, king post), panjang kayu, volume, berat (densitas kayu), CSV, ringkasan, API, tool, kartu UI.

**Tidak termasuk (catat jujur di UI/CSV/summary):** sambungan/baut (pakai `docs/steel-connections.md` bila baja), perhitungan kekuatan
struktural (bukan cek lendutan/momen/kapasitas), bracing/ikatan angin, gording/purlin, lisplang, penutup atap, kuda-kuda non-gable
(hip/mansard/flat), optimasi material, gambar potongan detail. Ini **generator geometri + takeoff kasar**, bukan desain struktur.

## 3. Desain yang diminta

### 3.1 Modul `src/core/roof-framing.js` (baru, ESM, tanpa dependensi, **tanpa `node:crypto`**)

```js
export const TRUSS_DEFAULTS = {
  spacingMm: 600,            // jarak antar kuda-kuda sepanjang arah ridge
  memberW: 90,               // lebar penampang kayu (mm)
  memberH: 200,              // tinggi penampang kayu (mm)
  timberDensityKgM3: 500,    // kayu lunak (kg/m³)
  maxTrusses: 200,           // batas keras jumla kuda-kuda
  minSpanMm: 600,            // di bawah ini → tanpa rangka
  layer: "S-TRUSS",          // layer elemen hasil
  hashLen: 12,
};
export const TRUSS_HONESTY_NOTES = [ /* 3 kalimat: bukan desain struktur, tanpa sambungan/bracing, hanya gable */ ];
```

Fungsi wajib (nama & bentuk **persis**, agar tes deterministik):

| Fungsi | Keluaran |
| --- | --- |
| `roofSpecOf(element)` | `{x, y, w, d, pitch, overhang, baseZ}` dari `element.params` dengan default `pitch 30`, `overhang 300`, `baseZ 2500`; `null` bila `type !== "roof"` |
| `trussPositions(spec, opts)` | array `x` kuda-kuda: mulai `x - overhang`, langkah `spacingMm`, sampai `<= x + w + overhang` (batas inklusif), maksimal `maxTrusses`; dibulatkan 6 desimal |
| `trussMembers(spec, px)` | `{apexZ, half, ridgeY, eaveZ, members[4]}`; anggota = `tie`, `rafter`, `rafter`, `kingpost` (urutan ini) dengan `{kind, x1,y1,z1, x2,y2,z2, lengthMm}` |
| `roofFraming(design, opts)` | baris datar `{roof, truss, index, member, kind, x1..z2, lengthMm}` untuk semua elemen `type:"roof"`, urut elemen lalu `truss_0001…` lalu urutan anggota |
| `roofFramingSummary(design, opts)` | `{trusses, members, totalLengthMm, volumeM3, massKg, hash}` (`hash` 12 hex dari baris kanonik `` `${roof}:${truss}:${kind}:${round3(lengthMm)}` `` digabung `\n`, SHA-256 pure JS internal — pola `sha256Hex` di `src/core/feature-tree.js`) |
| `roofFramingToCSV(design, opts)` | header **`truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`**, satu baris per anggota, newline akhir |
| `validateRoofFraming(design, opts)` | `{ok, issues, trusses, members}`: tiap truss 4 anggota, urutan kind benar, `lengthMm > 0`, jumlah anggota = 4 × jumlah truss, `apexZ > eaveZ` |
| `makeRoofFraming(design, opts)` | element list `type:"truss"`, layer `TRUSS_DEFAULTS.layer`, `params {trussId, roofId, spanMm, spacingMm, members:4}` + 1 solid per anggota (prisma penampang `memberW × memberH` sepanjang anggota, 8 vertex; bangun segi-4 di bidang kuda-kuda lalu tebalkan ke sumbu X) |

Geometri (dipakai apa adanya, **jangan** menyimpang):

- `half = d/2 + overhang`; `ridgeY = y + d/2`; `eaveZ = baseZ`;
- `apexZ = baseZ + tan(pitch°) * half` (sama dengan atap yang ada: `2800 + tan30° × 4300 = 5282.606`);
- `tie`: `(y − overhang, eaveZ) → (y + d + overhang, eaveZ)`, panjang = `d + 2·overhang`;
- `rafter` kiri/kanan: eave → apex, panjang = `hypot(half, apexZ − eaveZ)`;
- `kingpost`: `(ridgeY, eaveZ) → (ridgeY, apexZ)`, panjang = `apexZ − eaveZ`;
- volume anggota = `lengthMm × memberW × memberH / 1e9` (m³), berat = volume × `timberDensityKgM3`.

### 3.2 Plumbing

- **Tool**: `selm.roof.framing` (`{spacingMm?, csv?: boolean}`) → summary JSON atau `{ok:true, format:"csv", csv}`; **koreksi builder 2026-12-31:** nama `selm.roof.add` sudah dipakai tool lama untuk menambah elemen atap (planner agent bergantung padanya) → tool rangka diberi nama **`selm.roof.framing.add`** (`{spacingMm?, addToDesign?: boolean}`) → `{ok, added, summary}`; desain tanpa `roof` → `ok:true, added:0`.
- **Schedule/takeoff**: `truss` → `phase: "structure"` (`phaseForElement`), `packageIdForElement` → **`roofing`**, takeoff `trussCount`, `trussMemberCount`, `trussLengthM`, `trussVolumeM3`, `trussMassKg` (4 desimal) + baris BOM **`Rangka atap kayu`**.
- **Verify**: warning **non-blocking** `Roof framing outside roof bounds` bila solid kuda-kuda keluar bbox atap (toleransi `spacingMm`).
- **API**: `GET /api/roof-framing` → 200 `{ok:true, summary, trusses:[{trussId, x, members:4}]}` (desain tanpa atap → `{ok:true, summary:{trusses:0,...}, trusses:[]}`); `GET /api/export/roof-framing.csv` → 200 `text/csv; charset=utf-8`, attachment **`selm-roof-framing.csv`**; `POST /api/roof-framing/add` → 200 `{ok, added, summary}`. **`/api/state` tidak ditambah payload baru.**
- **UI**: kartu **Roof framing** di tab Basis — `#m5-roofframe`, `#roofframe-summary`, `#roofframe-table` (5 baris pertama), `#btn-roofframe-run`, `#btn-roofframe-add`, `#link-roofframe-csv`, + 3 catatan `TRUSS_HONESTY_NOTES`.
- **Tes**: `tests/roof-framing.test.js` **5 tes** — (1) default beku + `roofSpecOf` + `trussPositions` (20 posisi demo), (2) 4 anggota per truss + `validateRoofFraming` ok, (3) angka acuan demo (lihat §4) + `roofFramingSummary` hash, (4) CSV header + jumlah baris + sha256, (5) determinisme (2 panggilan + elemen dibalik) + desain tanpa atap.

## 4. Angka acuan terukur (di `main` `c570506`, probe read-only)

Probe = implementasi algoritma §3.1 di atas, dijalankan sekali (bukan kode yang di-commit). Desain: `selm.parametric.update {w:11000}`
→ `roof_0001` `params {type:"gable", x:0, y:0, w:11000, d:8000, pitch:30, overhang:300, baseZ:2800}`.

| Ukuran | Nilai |
| --- | --- |
| Geometri | `half = 4300`, `ridgeY = 4000`, `eaveZ = 2800`, `apexZ = 5282.606` |
| Posisi kuda-kuda (`spacingMm 600`) | **20** titik: `-300, 300, 900, …, 11100` (ujung sisa 200 mm ke 11300 — tidak ditambah, jujur) |
| Anggota per truss | `tie 8600`, `rafter 4965.212` ×2, `kingpost 2482.606` |
| `roofFramingSummary` | `trusses 20`, `members 80`, `totalLengthMm 420260.616`, `volumeM3 7.5647`, `massKg 3782.35`, `hash d6be3d562241` |
| CSV | header `truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`, **81 baris** (header + 80), **3.711 B**, sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0`; baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40` |
| `spacingMm 1200` | `trusses 10`, `members 40`, `totalLengthMm 210130.308`, `volumeM3 3.7823`, `massKg 1891.17` |
| Desain tanpa atap | `0/0/0/0/0` (tanpa error) |

## 5. Kriteria penerimaan

- [ ] `src/core/roof-framing.js` ada dengan `TRUSS_DEFAULTS`, `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary`, `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`; tanpa impor `node:crypto`.
- [ ] `TRUSS_DEFAULTS` persis nilai §3.1 (dibekukan); `TRUSS_HONESTY_NOTES` ≥ 3 poin.
- [ ] Demo `selm.parametric.update {w:11000}` → 20 truss / 80 anggota / 420260.616 mm / 7.5647 m³ / 3782.35 kg / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfb…`.
- [ ] `spacingMm:1200` → 10 truss / 40 anggota / 3.7823 m³; tanpa atap → semua 0, tidak melempar.
- [ ] `selm.roof.framing.add` (nama awal di spec ini `selm.roof.add` — sudah dipakai tool atap lama, lihat §3.2) menambah elemen `type:"truss"` layer `S-TRUSS`, 4 solid per truss, masuk schedule phase `structure`, package `roofing`, takeoff `trussCount`/`trussMassKg` + BOM `Rangka atap kayu`.
- [ ] API `GET /api/roof-framing`, `GET /api/export/roof-framing.csv`, `POST /api/roof-framing/add`; `/api/state` tidak berubah.
- [ ] Kartu `#m5-roofframe` + 3 catatan jujur + link CSV di tab Basis.
- [ ] `tests/roof-framing.test.js` 5/5 → root **221/221**; deterministic tetap **61/61**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK**.
- [ ] Versi 1.38.0 seragam (package.json, Cargo.toml + Cargo.lock 6 crate, launcher manifest + entry, `docs/launcher-docs.json`, CLI/MCP/web/GUI/recovery), `docs/release-notes/v1.38.0.md`, CHANGELOG root + deterministic, matrix/parity/roadmap/COMPETITORS sinkron; rilis `v1.38.0-deterministic` **60 aset** (8 inti + 52 pendamping — sekarang lewat job `companion-assets`) + 4/4 `.sha256` + smoke arsip GUI.

## 6. Catatan untuk builder (HOME-5)

- **Tidak** boleh mengubah perilaku `roof` yang sudah ada (`plot`, takeoff atap, NRM1 baris roofing) — rangka adalah **tambahan**.
- Jangan memakai `node:crypto` di modul core (dipakai browser); salin pola `sha256Hex` internal dari `src/core/feature-tree.js`.
- Elemen `truss` **tidak** ikut `clash` demo house (tidak ada atap di `selm.house.layout` default) — cek ulang angka clash/BCF/rules setelah menambah type baru; angka lama harus tetap.
- Soal urutan: kerjakan **spec ini dulu** bila tidak ada arahan owner lain; alternatif yang sudah tercatat: `docs/release-assets-automation.md` (sudah ✅ merged) dan kandidat siklus 5 "markup/annotasi PDF + compare" yang belum punya spec.

## 7. Verifikasi reviewer HOME-6 — PR #72 increment 1 (`8b3f432`, 2026-12-31 13:0x WIB) — PASS
- **PR**: #72 `feat/roof-framing-core` merged `8b3f432` (`52d4a7a`, base `abb9ebf`); `main` = `8b3f432`; 0 PR/issue terbuka; belum bump versi/rilis (tetap `1.37.0`).
- **Tes**: `node --test tests/roof-framing.test.js` → **5/5 lulus**; root klaim 216→**221/221** (5 tes baru; suite penuh tidak dijalankan ulang di turn ini).
- **Probe dua proses Node segar (identik)** demo `selm.parametric.update {w:11000}`: **20 truss / 80 anggota / totalLengthMm 420.260,616 / volumeM3 7,5647 / massKg 3782,35 / hash `d6be3d562241`**; CSV **3.711 B** sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0`, baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`; `spacingMm 1200` → 10/40/210.130,308/3,7823/1891,17 hash `c09487895d4c`; desain kosong → semua 0 hash `e3b0c44298fc`; `validateRoofFraming` ok; `makeRoofFraming` 20 elemen `type:"truss"` layer `S-TRUSS` material `timber` (4 solid/truss, 8 vertex/solid).
- **Modul**: `src/core/roof-framing.js` — `TRUSS_DEFAULTS` beku (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES` 3 poin, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary`, `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`; tanpa dependensi/`node:crypto`.
- **Catatan**: increment 2 (tool/API/schedule/takeoff/verify + UI) belum ada — spec §5 belum seluruhnya terpenuhi; jangan anggap fitur selesai sampai increment 2 merged.

## 8. Verifikasi reviewer HOME-6 — PR #73 increment 2 (`3fc5e87`, 2026-12-31 13:3x WIB) — PASS increment 2
- **PR**: #73 `feat/roof-framing-plumbing` merged `3fc5e87` (`d21ffaf`, base `47428e6`); `main` = `3fc5e87`; 0 PR/issue terbuka; belum bump versi/rilis (tetap `1.37.0`).
- **Tes**: `node --test tests/roof-framing.test.js` **5/5 lulus** (plumbing + UI masuk di 5 tes yang sama); **root 221/221 lulus penuh** (`npm test` suite lengkap, diverifikasi 2026-12-31 13:5x WIB di `main` `2510b05`, kode sama dengan `3fc5e87`).
- **Probe dua proses Node segar (identik)**, demo `selm.parametric.update {w:11000}`: `roofFramingSummary` 20 truss / 80 anggota / 420.260,616 mm / 7,5647 m³ / 3782,35 kg / hash `d6be3d562241`; CSV 3.711 B sha256 `baa38dfb…`; `selm.roof.framing` ok hash sama; `selm.roof.framing.add` → +20 elemen `truss` (total 58 elemen), `verifyDesign` ok tanpa warning; `buildTakeoff` setelah add → `trussCount 20`, `trussMemberCount 80`, `trussLengthM 420.261`, `trussVolumeM3 7.5647`, `trussMassKg 3782.3453`; sebelum add semua field truss 0.
- **Tool/API/UI**: `selm.roof.add` lama tetap ada; tool baru `selm.roof.framing` + `selm.roof.framing.add`; API `GET /api/roof-framing`, `GET /api/export/roof-framing.csv` (`selm-roof-framing.csv`), `POST /api/roof-framing/add`; UI `#m5-roofframe`/`#roofframe-summary`/`#roofframe-table`/`#btn-roofframe-run`/`#btn-roofframe-add`/`#link-roofframe-csv` ada di `index.html` + `app.js`. `phaseForElement` truss→structure, `packageIdForElement` truss→roofing, `DEFAULT_RATES.timber` ada.
- **Catatan**: belum bump versi/rilis — increment 3 (bump 1.38.0 + docs rilis + rilis 60 aset + smoke) belum; verifikasi rilis penuh menyusul.

## 8b. Pengukuran ulang independen reviewer HOME-6 — PR #73 (`3fc5e87`, 2026-12-31 14:3x WIB) — PASS plumbing + UI (belum rilis)
- **PR**: #73 `feat/roof-framing-plumbing` merged `3fc5e87` (`d21ffaf`, base `8b3f432` + `47428e6`); `main` = `3fc5e87`; 0 PR/issue terbuka; belum bump versi/rilis (tetap `1.37.0`). Diff 13 berkas: `src/agent/tools.js`, `src/web/server.js`, `src/web/public/index.html` + `app.js`, `src/core/{takeoff,verify,schedule,nrm1}.js`, `tests/roof-framing.test.js`, docs/CHANGELOG — **tidak ada perubahan di `deterministic/`** (kecuali CHANGELOG).
- **Suite**: root `npm test` **221/221 pass** (104,3 s); `deterministic` **61/61 pass** (64,3 s); `SELM_WEB_PORT=4986 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`; native check di-skip — binary rilis tidak dibangun). Cargo tidak dijalankan (perubahan root-only; sisa disk 5,0 GiB).
- **Tool**: `selm.roof.framing` (tools.js:757) + `selm.roof.framing.add` (tools.js:770); `selm.roof.add` lama tetap ada di tools.js:225 (tidak tertimpa) — koreksi nama di §3.2 benar; referensi basi `selm.roof.add` di §5, `docs/replace-all-matrix.md` #31, `docs/roadmap.md` dikoreksi di commit reviewer ini.
- **API (root web server, probe HTTP nyata di port 4987, desain demo default)**: `GET /api/roof-framing` → `{ok:true, summary:{trusses 18, members 72, totalLengthMm 378234.554, volumeM3 6.8082, massKg 3404.11, hash e8c4a91c95f0}, trusses:[{trussId:"truss_0001",x:-300,members:4}, …18]}`; `GET /api/export/roof-framing.csv` → `content-disposition: attachment; filename="selm-roof-framing.csv"`, 73 baris / 3.337 B sha256 `d341e55e7be46fd990eb51210304f15d71225667b5ee176b08575679598ca1e0`, baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`; `POST /api/roof-framing/add {}` → `{ok:true, added:18, warnings:[], errors:[]}`.
- **Takeoff setelah add (desain demo default)**: `trussCount 18`, `trussMemberCount 72`, `trussLengthM 378.235`, `trussVolumeM3 6.8082`, `trussMassKg 3404.1108` (4 desimal), BOM `{part:"Rangka atap kayu", type:"truss", material:"timber", qty:18}`. Desain yang hanya punya elemen `roof` (tanpa elemen `truss`) → semua field `truss*` **0** (sesuai desain; field dihitung dari elemen `type:"truss"`).
- **Angka acuan §4 dikonfirmasi ulang (probe Node segar, `selm.parametric.update {w:11000}` + `makeRoofFraming`)**: 20 truss / 80 anggota / `trussLengthM 420.261` / `trussVolumeM3 7.5647` / `trussMassKg 3782.3453` / BOM qty 20; summary hash `d6be3d562241`; CSV 3.711 B 81 baris sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0` → **cocok semua** dengan klaim builder.
- **Elemen & klasifikasi**: `truss` 4 solid × 8 vertex, layer `S-TRUSS`, material `timber`; `phaseForElement → structure`, `packageIdForElement → roofing`; `DEFAULT_RATES.timber 6.000.000`; `ensureTrussLayer` mendaftarkan layer+material di kedua jalur (`tools.js:783`, `server.js:746`).
- **Verify**: warning `Roof framing outside roof bounds` **terbukti muncul** saat atap dikecilkan (probe 2D: roof di-skala 0,5) dan **non-blocking** (`ok:true`, 0 error). `ensureTrussLayer` wajib dipanggil sebelum add, jika tidak muncul 20 warning `Unknown material "timber"` — bukan defect (kedua jalur memanggilnya).
- **UI**: `#m5-roofframe`, `#roofframe-meta`, `#roofframe-summary`, `#roofframe-table`, `#btn-roofframe-run`, `#btn-roofframe-add`, `#link-roofframe-csv` ada di `src/web/public/index.html` (baris 565–573) + handler `loadRoofFrameCard`/`addRoofFraming` di `app.js` (3 catatan jujur, tabel 5 truss pertama).
- **Catatan jujur**: `GET /api/roof-framing` dkk. hanya ada di **root** web app (`src/web/server.js`); server `deterministic/` tidak punya rute roof-framing (pola sama dengan `steel-connections`). Fitur belum selesai sampai bump 1.38.0 + rilis 60 aset (increment 3).


## 9. Bukti implementasi increment 3a — bump 1.38.0 + docs rilis (2026-12-31)

- **Versi 1.38.0 seragam**: `deterministic/package.json` (`version` + `description`), `deterministic/rust/Cargo.toml` workspace, `deterministic/rust/Cargo.lock` 6 crate `selm-*`, `deterministic/rust/crates/selm-gui/src/main.rs` (About/toast/status `v1.38.0`), `deterministic/src/cli.js` (edition + `--version`), `deterministic/src/mcp/server.js` (`serverInfo`/`instructions`/health), `deterministic/src/recovery/index.js`, `deterministic/src/web/server.js` `EDITION`, `deterministic/scripts/export-all.mjs`, `deterministic/scripts/gen-rust-validation.py` `VERSION`, `deterministic/tests/deterministic.test.js` (assert 1.38.0), `launcher/manifest.json` (`latest` 1.38.0 + entry `v1.38.0-deterministic`), `docs/launcher-docs.json` (`version` 1.38.0), `tests/launcher.test.js`, `deterministic/benchmarks/rust/rust-validation.json`/`.md`.
- **Docs rilis**: `docs/release-notes/v1.38.0.md` (fitur, angka terukur, verifikasi, jujur, seksi rilis placeholder — checksum/bukti arsip final ditambahkan setelah rilis selesai), `CHANGELOG.md` root + `deterministic/CHANGELOG.md` (`## 1.38.0`), `README.md`, `docs/roadmap.md`, `docs/replace-all-matrix.md` (gap #31 ✅ 1.38.0), `docs/reference-parity.md`, `docs/COMPETITORS.md`, `deterministic/README.md`, `deterministic/docs/{rust-app,portfolio,roadmap,loop-notes,replacement-matrix}.md`.
- **Verifikasi**: `node --test tests/roof-framing.test.js` 5/5; `node --test tests/launcher.test.js` 8/8; `deterministic/npm test` 61/61; `python3 deterministic/scripts/verify-evidence.py` → `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`; `git diff --check` bersih.
- **Belum (increment 3b)**: rilis `v1.38.0-deterministic` 60 aset (8 inti + 52 pendamping lewat job `companion-assets`) + 4/4 `.sha256` + smoke arsip GUI `SMOKE_GUI_OK` + sinkron `releasedAt` manifest + bukti arsip di release notes/docs.

## 9. Verifikasi reviewer HOME-6 — PR #74 increment 3a bump `1.38.0` (`423f755`, 2026-12-31 14:0x WIB)
- **PR**: #74 `feat/roof-framing-1.38.0` merged `423f755` (`3f74a02` bump 1.38.0 + docs rilis, merge `935d6a3`, base `2510b05`); `main` = `dee10d2` (setelah catatan reviewer); 0 PR/issue terbuka; worktree builder bersih di `935d6a3`.
- **Konsistensi versi**: `1.38.0` di `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` + crate `selm-*` (8 kemunculan), `docs/launcher-docs.json`, `launcher/manifest.json` (`latest 1.38.0`, `releasedAt` masih placeholder `2026-12-31T00:00:00Z`), `tests/launcher.test.js` (3 assertion 1.38.0); bump `3f74a02` menyentuh 31 berkas termasuk `docs/release-notes/v1.38.0.md` (64 baris; klaim root 221/221, det 61/61, cargo 17/17, rilis 60 aset).
- **Status rilis**: `v1.38.0-deterministic` **belum terbit** — Latest GitHub Release masih `v1.37.0-deterministic`; increment 3b (tag/rilis 60 aset + 4 `.sha256` + smoke GUI xvfb + evidence PR + sinkron notes/body/CHANGELOG) belum. Belum diverifikasi rilis.

## 10. Bukti rilis `v1.38.0-deterministic` — 60 aset + 4/4 `.sha256` + smoke GUI (increment 3b, 2026-12-31)

- **Tag/rilis**: `v1.38.0-deterministic` target merge `423f75543318992ab362e3b420b5fd2dffeac80870dd4930d0a33cea082e7bfc`, published **2026-12-31T07:34:13Z**; workflow rilis `52924397961` build Linux + Windows sukses (8 aset inti) tetapi `companion-assets` gagal di `actions/checkout@v4` (`fatal: mismatched algorithms: client sha1; server sha256`); PR #75 `39d365f` mengganti checkout dengan download tarball, lalu dispatch `workflow_dispatch` `tag=v1.38.0-deterministic ref=main` run `52927179574` **success** (build + `companion-assets`) → 60 aset (8 inti + 52 pendamping). Fix nama aset `release-notes-v1.38.0.md` (sebelumnya `v1.38.0.md`) lewat staging nama allowlist PR #76; rerun final `52930700329` (head `54dfc6a`) **success**, aset `v1.38.0.md` dihapus, total **60 aset**.
- **4/4 `.sha256` lolos `sha256sum -c`**: tar.gz **7.435.284 B** `f5e76e5d8f1a898c0626c1e1f96f0839c03a110ece316ee662efdc3116c31e8e`; zip **7.047.848 B** `c97f3316e35881318558f73ad06c9639236f2d8f1d2f134f3b2d87655fda990c`; `selm-rs` **5.616.736 B** `842c3f1001ae8ae8e16ef2defe2c712e68b95c8d1820ecd16a5cf272846d17be`; `selm-gui` **10.685.736 B** `08d3700dbd4f40e4ace6ddd4b0d8cd3fde6d3f71f2ffdfe35b8bd4a9556b6557`.
- **Smoke arsip Linux**: tar.gz 11 entri; `selm-rs --version` dan `bin/selm --version` = `selm-rs 1.38.0`; glibc maks `GLIBC_2.35`; `xvfb-run -a bash smoke-gui.sh ./selm-gui` → `SMOKE_GUI alive_at_8s=yes`, window `SELM Deterministic`, clean_exit rc=0, screenshot **347.651 B**, **`SMOKE_GUI_OK`**.
- **Arsip Windows**: 9 entri, separator `/`, 0 backslash, `zipfile.testzip()` OK; `selm-gui.exe` 10.435.072 B, `selm-rs.exe` 6.593.936 B, tanpa `VCRUNTIME140`.
- **Manifest/body**: `launcher/manifest.json` `releasedAt` `2026-12-31T07:34:13Z`; body release **7.869 B == `docs/release-notes/v1.38.0.md`** (exact); 52/52 pendamping digest == main `54dfc6a` (**0 mismatch**), 4/4 `.sha256` inti PASS, aset lama `v1.38.0.md` dihapus.
