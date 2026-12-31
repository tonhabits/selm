# Rule check lite / IDS subset (pemeriksaan kepatuhan deterministik) — Spesifikasi & Kriteria

Status: **terimplementasi di v1.36.0** (gap #29 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P2** "rule check lite / IDS subset" di [`COMPETITORS.md`](COMPETITORS.md) §3 — Solibri, BIMcollab Zoom, Navisworks).
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `adc63a7`.
Target: **v1.36.0**, root test **206 → 211/211** (5 tes baru `tests/rule-check.test.js`); `deterministic` 56/56 dan cargo 17/17 tidak berubah. Spec ini **menyusul** [`feature-tree.md`](feature-tree.md) (v1.32.0, 186 → 191/191), [`steel-connections.md`](steel-connections.md) (v1.33.0, 191 → 196/196), [`clash-detection.md`](clash-detection.md) (v1.34.0, 196 → 201/201) dan [`bcf-lite.md`](bcf-lite.md) (v1.35.0, 201 → 206/206) — jangan diimplementasikan lebih dulu.

## 1. Kondisi saat ini (terukur di `adc63a7`)

- Elemen desain sudah punya bentuk seragam: `{ id, type, name, layer, material, params, solids }`, `id` deterministik (`wall_0001`, `floor_0001`, `label_0001`), `type` ∈ `wall | floor | label | column | roof | road | stair | asset | mep | conn | temp*` (lihat `src/core/design-graph.js`, `src/core/geometry.js`, `src/core/temporary-works.js`).
- Data yang dibutuhkan untuk aturan pertama sudah ada di `params`:
  - dinding: `params.height` (mm), `params.thickness` (mm), `params.length`, `params.openings[]` dengan `kind: "door"|"window"`, `width`, `height`, `sill` (lihat `src/core/geometry.js:343-351`);
  - lantai: `params.polygon` (4 titik persegi dari `makeHouseLayout`), `params.thickness`; `verify.js` sudah punya pembaca kotak `rectOfFloor` (`src/core/verify.js:18-26`);
  - fungsi geometri: `solidsBounds` di `src/core/solids.js:114-125`; material terdaftar di `src/core/materials.js`.
- **Belum ada** modul aturan/kepatuhan, belum ada API/tool/kartu terkait. Tidak ada dependensi baru; semua murni JS.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan buildingSMART **IDS** penuh (tidak ada parser XML IDS, tidak ada `specification`/`facets`/`applicability`), bukan **validator kode bangunan** resmi (bukan cek SNI/Permen PUPR/NFPA/IBC), bukan pembacaan dokumen/berkas eksternal, bukan `IfcPropertySet` dari model IFC. "IDS subset" di sini berarti **peta nama aturan → cek properti elemen** yang deterministik dan bisa diimpor nanti. Wajib disebut di kartu UI + `RULE_HONESTY_NOTES`.

Konsekuensi jujur: aturan hanya berbasis data yang memang ada di desain (tinggi/tebal dinding, lebar bukaan pintu/jendela, luas ruang dari polygon lantai, awalan layer, nama material) — tidak ada pengecekan struktur, akuistik, atau keselamatan kebakaran.

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/rule-check.js`

Konstanta + fungsi murni (tanpa state, tanpa clock, tanpa `Math.random`):

```js
export const RULE_DEFAULTS = {
  minWallHeightMm: 2400,
  minDoorWidthMm: 800,
  minWindowWidthMm: 600,
  minRoomAreaM2: 3.0,
  minBedroomAreaM2: 6.0,
};

export const RULE_HONESTY_NOTES = [
  "IDS subset: peta aturan tetap berbasis properti elemen, tanpa parser XML IDS",
  "bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA)",
  "luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum",
];

export const RULE_SET = [
  { id: "R01", title: "Tinggi dinding minimum", severity: "error" },
  { id: "R02", title: "Lebar pintu minimum", severity: "error" },
  { id: "R03", title: "Lebar jendela minimum", severity: "warning" },
  { id: "R04", title: "Luas ruang minimum", severity: "warning" },
  { id: "R05", title: "Awalan layer sesuai tipe", severity: "warning" },
  { id: "R06", title: "Material dikenal", severity: "warning" },
];
```

Fungsi:

- `roomBoxes(design)` → daftar ruang dari elemen `type: "floor"` yang punya `params.polygon` 4 titik: `{ id, name, w, h, areaMm2 }` (bbox min/max x/y — sama seperti `rectOfFloor` di `verify.js`), urut `id`.
- `ruleChecks(design, opts = {})` →objek `{ ok, total, passed, failed, results: [...] }`. Tiap hasil: `{ id, title, severity, checked, failures: [{ element, detail }] }`, urut `RULE_SET`. Aturannya:
  - **R01** — tiap dinding `params.height >= minWallHeightMm`; detail `height=<mm> < min`;
  - **R02** — tiap `openings[]` dengan `kind === "door"` → `width >= minDoorWidthMm`;
  - **R03** — tiap `openings[]` dengan `kind === "window"` → `width >= minWindowWidthMm`;
  - **R04** — tiap ruang → `room.name.startsWith("bedroom")` memakai `minBedroomAreaM2`, lainnya `minRoomAreaM2`; detail `<m2> m2 < <min>`;
  - **R05** — layer elemen harus berawalan sesuai tipe: `wall→A-WALL`, `floor→A-FLOOR`, `label→A-ANNO`, `column→A-COLS`, `roof→A-ROOF`, `stair→A-STAIR`, `road→C-ROAD`, `asset→A-FURN`, `mep→M-`, `conn→S-CONN`, `temp→T-` (lihat `src/core/geometry.js`, `mep.js`, `temporary-works.js`, `docs/steel-connections.md`); tipe lain dilewati (`checked` dihitung hanya yang relevan);
  - **R06** — `material` null/undefined dilewati (label); material harus ada di `DEFAULT_MATERIALS` (`src/core/materials.js`) atau `design.materials`.
- `rulesSummary(design, opts = {})` → `{ ok, rules: RULE_SET.length, total, passed, failed, failures: [{ rule, element, detail }], hash }`; `hash` = 12 hex pertama sha256 dari JSON.stringify(results) (kunci diurut, tanpa timestamp) → deterministik lintas proses.
- `ruleCheckToCSV(design, opts = {})` → CSV header `rule,title,severity,element,detail,ok`; baris untuk setiap failure + satu baris ringkasan per aturan yang lolos (`element` kosong, `detail` `passed <n>/<n>`, `ok` `true`); quoting standar (`"` digandakan) seperti modul CSV lain.
- `validateRuleCheck(design, opts = {})` → `{ ok, checks[] }` 3 cek: (1) `results` berisi tepat `RULE_SET.length` aturan urut id, (2) hash 12 hex cocok `rulesSummary().hash`, (3) tidak ada `detail` kosong pada failure.

### 3.2 Plumbing

- Export di permukaan yang sama dengan modul lain (`src/core/index` tidak ada — impor langsung seperti `pdf-js.js`/`step-3mf.js`).
- Tool (`src/agent/tools.js`): `selm.rules.check` `{ format?: "summary"|"csv" (default "summary") }` → ringkasan JSON atau string CSV.
- API (`src/web/server.js`): `GET /api/rule-check` → 200 `{ ok: true, summary }`; `GET /api/rule-check.csv` → 200 `text/csv`, attachment `selm-rule-check.csv`. Desain kosong → 200 dengan `rules: 6, total: 0, passed: 0, failed: 0, ok: true` (**bukan** error).
- UI (`src/web/public/app.js` + `index.html`): kartu `#m5-rulecheck` di tab **Basis** dengan judul "Rule check (lite)", daftar 6 aturan (status ✔/✘ + jumlah checked), tombol `#btn-rule-check` memanggil endpoint, dan catatan jujur `RULE_HONESTY_NOTES`.
- Tidak ada perubahan pada modul lain; tidak menyentuh `deterministic/`.

### 3.3 Tes `tests/rule-check.test.js` (5 tes, mengikuti pola `tests/pdf-js.test.js`)

1. `RULE_DEFAULTS`, 6 aturan di `RULE_SET` urut `R01..R06`, `RULE_HONESTY_NOTES` ≥ 3.
2. Demo house 10000×8000 bedrooms 2 (27 elemen) → `total 79`, `passed 78`, `failed 1` (R02 `wall_0005` pintu 700 mm), `results` 6 aturan (koreksi angka spec: jumlah per aturan 17+4+4+5+27+22 = 79, bukan 80).
3. Determinisme dua panggilan + dua proses segar (`Alpha`/`Beta`) → `hash` dan CSV byte identik.
4. `ruleCheckToCSV` header persis `rule,title,severity,element,detail,ok`, baris gagal R02 ada, quoting aman.
5. `validateRuleCheck` 3 cek ok; API `GET /api/rule-check` 200 + `GET /api/rule-check.csv` 200 `text/csv`; desain kosong 200 `ok: true`.

## 4. Angka acuan terukur di `adc63a7` (demo house 10000×8000 bedrooms 2, 27 elemen)

- **R01** tinggi dinding: 17 dinding, semua 2800 mm ≥ 2400 → **17/17 lolos**.
- **R02** lebar pintu: 4 pintu (900, 800, 800, 700) → **1 gagal**: `wall_0005` lebar 700 < 800 mm.
- **R03** lebar jendela: 4 jendela (1200, 1200, 1200, 1000) → **4/4 lolos** (≥ 600).
- **R04** luas ruang (bbox polygon lantai): living 26.912 m², kitchen 19.488 m², bedroom_1 13.776 m², bedroom_2 13.776 m², bathroom_1 6.048 m² → **5/5 lolos**.
- **R05** awalan layer: 17 `A-WALL`, 5 `A-FLOOR`, 5 `A-ANNO` → **27/27 lolos**.
- **R06** material dikenal: 17 `brick`, 5 `concrete`, 5 label tanpa material (dilewati) → **22/22 lolos**.
- **Total 79 cek, 78 lolos, 1 gagal** (`ok: false`), 6 aturan; `hash` 12 hex deterministik lintas proses. Catatan koreksi: spec semula menulis total 80 / passed 79; jumlah per aturan `17 + 4 + 4 + 5 + 27 + 22 = 79`, dengan 1 gagal → passed 78; implementasi dan tes memakai angka terukur ini.

## 5. Batas yang diakui

- Bukan IDS penuh / bukan parser XML IDS; aturan adalah 6 cek tetap, belum bisa dikonfigurasi pengguna lewat berkas.
- Bukan validasi kode bangunan/perizinan; ambang (2400 mm, 800 mm, 600 mm, 3 m², 6 m²) adalah heuristik wajar, bukan kutipan regulasi.
- Luas ruang dihitung dari bounding box polygon lantai 4 titik, bukan luas polygon/dinding bersih.
- Pilihan layer: elemen temp memakai awalan `T-` (lihat `temporary-works.md`), `mep` memakai `M-`, `road` default `C-ROAD` bukan `A-*`; jika tipe baru nyata masuk, daftar peta layer perlu ditambah.

## Verifikasi ulang reviewer HOME-6 (2026-12-31 05:5x WIB)

- Klaim kondisi saat ini dicek ulang di `main` `75b4ac6`: `params.openings[]` berisi `kind`, `offset`, `width`, `height`, `sill`, `label` (`src/core/geometry.js:343-351`); `rectOfFloor` (`src/core/verify.js:18-26`) membaca `params.room` atau `params.polygon` 4 titik; `DEFAULT_MATERIALS` ada di `src/core/materials.js`; `solidsBounds` `src/core/solids.js:114-125`. Target 206→211 konsisten menyusul feature-tree (186→191), steel-connections (191→196), clash (196→201), BCF (201→206). Tidak ada koreksi.

## 6. Bukti implementasi (v1.36.0, terukur 2026-12-31)

- **Modul**: `src/core/rule-check.js` — `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES` (3 poin), `RULE_SET` 6 aturan R01–R06, `roomBoxes`, `ruleChecks`, `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck`; SHA-256 pure JS (tanpa `node:crypto`).
- **Tes**: `tests/rule-check.test.js` **5/5** (defaults/aturan/honesty; demo house 79 cek/78 lolos/1 gagal + `roomBoxes`; determinisme dua panggilan + elemen dibalik + dua proses segar `Alpha`/`Beta`; CSV header/failure R02/ringkasan lolos/quoting aman; `validateRuleCheck` + tool + API + UI markers + desain kosong) → root **211/211**; `deterministic/npm test` 56/56; `cargo test --workspace --offline` 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0 (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`).
- **Angka acuan** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): R01 17/17; R02 4 pintu → 1 gagal `wall_0005` `width=700 < 800`; R03 4/4; R04 5/5 (living 26.912, kitchen 19.488, bedroom_1 13.776, bedroom_2 13.776, bathroom_1 6.048 m²); R05 27/27; R06 22/22; **total 79 cek, 78 lolos, 1 gagal**, hash **`89cff6fd1a93`**; CSV 7 baris, **354 B**, sha256 `6c4898f563fb4f0d41c10b6d75f1f2acc6ee4c50d2e6f2a462264c64b715f28a`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa24507a76e0d1a6494d5b5a1d227c95ff2c034e256733b3bd330722c`.
- **Tool/API/UI**: `selm.rules.check` (`{format:"summary"|"csv"}` → ringkasan JSON atau CSV); `GET /api/rule-check` 200 `{ok:true,summary}` (summary memuat `results` 6 aturan); `GET /api/rule-check.csv` 200 `text/csv; charset=utf-8` attachment `selm-rule-check.csv`; desain kosong 200 `ok:true`; `/api/state` tanpa payload rule check; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur + `loadRuleCheckCard()`.
- **Version bump 1.36.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.36.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`); rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`).
- **Jujur**: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum.

## 7. Verifikasi reviewer HOME-6 — PR #64/#65 + rilis `v1.36.0-deterministic` (2026-12-31 11:3x WIB) — PASS
- **PR**: #64 `feat/rule-check` merged `55771dd` (fitur `0538b45`), #65 `docs/v1.36.0-evidence` merged `0c81228` (`1a02083`); `main` = `0c81228`; 0 PR/issue terbuka; worktree builder bersih.
- **Tes**: root **211/211** (rule-check 5/5), deterministic **56/56**, cargo **17/17** (3+6+3+5; dua retry awal gagal karena disk-cleanup menghapus `/data/cargo-target`/registry src di tengah build, retry ketiga penuh lulus); `deterministic/scripts/verify.sh` port 4944 → **VERIFY_OK** (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (dua proses Node segar, demo house 10000×8000 bedrooms 2 bathrooms 1, output identik): total **79 cek / 78 lolos / 1 gagal** (`ok:false`), R01 17, R02 4 (1 gagal `wall_0005` `width=700 < 800`), R03 4, R04 5, R05 27, R06 22; `rulesSummary().hash` **`89cff6fd1a93`**; CSV 7 baris **354 B** sha256 `6c4898f563fb4f0d41c10b6d75f1f2acc6ee4c50d2e6f2a462264c64b715f28a`, baris terakhir `R06,Material dikenal,warning,,passed 22/22,true`; elemen dibalik → hash + CSV identik; kosong → 0 cek hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa24507a76e0d1a6494d5b5a1d227c95ff2c034e256733b3bd330722c`; `validateRuleCheck` ok. Koreksi §4 (79/78/1, bukan 80/79) terkonfirmasi.
- **API root**: `/api/rule-check` 200 `{ok:true,summary}` (state default 33 elemen → 101 cek / 100 lolos / 1 gagal, hash `cb47e4b12959`, `results` 6 aturan), `/api/rule-check.csv` 200 `text/csv; charset=utf-8` 354 B, `/api/state` tanpa payload rule check, `/core/rule-check.js` 200; UI `#m5-rulecheck` + teks jujur ada.
- **Rilis `v1.36.0-deterministic`**: target `55771dd`, published `2026-12-31T03:58:46Z`, **60 aset**, workflow `52897752433` success (job Linux rerun setelah apt macet); 4/4 `.sha256` lolos — tar.gz `3a14650d…` 7.403.432 B, zip `3c1cb800…` 7.015.237 B, `selm-rs` `70153d5e…` 5.616.736 B, `selm-gui` `c2fed64c…` 10.685.736 B; tar 11 entri (`bin/selm` → `selm-rs 1.36.0`), glibc maks `GLIBC_2.35`, `selm-rs`/`selm-gui` identik aset native, smoke GUI arsip **SMOKE_GUI_OK** (screenshot 347.462 B); zip 9 entri, `unzip -t` OK, tanpa `VCRUNTIME140`.
- **Docs**: `release-notes-v1.36.0.md` aset 8.751 B == `main` == body rilis (8.752 B, +1 newline akhir), `CHANGELOG.md` aset == `main`, `smoke-gui.sh`/`verify.sh`/`README.md` aset == `main`; `launcher/manifest.json` latest 1.36.0 `releasedAt` `03:58:46Z`; drift matrix 211/211, roadmap 1.36, reference-parity/COMPETITORS konsisten; tidak ada klaim kompetitor baru.
