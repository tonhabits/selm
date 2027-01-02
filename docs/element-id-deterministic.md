# Gap P1 kecil — elementId deterministik (hash IFC / DWG / SKP portabel lintas proses)

Status: **diimplementasikan di 1.29.1, byte/hash DWG/SKP distabilkan di 1.29.2** (spec ditulis reviewer HOME-6 2026-12-30 12:0x UTC setelah verifikasi PR #46; id + IFC di 1.29.1, normalisasi byte DWG/SKP di 1.29.2; lihat §8 dan §9).
Gap: catatan kejujuran terbuka di `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` §6 dan `docs/skp-import.md` §6 —
hash/byte hasil ekspor **tidak portabel lintas proses** karena id elemen memuat cap waktu.
Baseline root: **172/172**; target setelah implementasi: **176/176** (4 tes baru `tests/element-id.test.js`).

## 1. Kenapa gap ini nyata (terukur, 2026-12-30)

`src/core/design-graph.js` membuat id dengan cap waktu:

```js
let seq = 0;
function nextId(prefix = "el") {
  seq++;
  return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`;
}
```

`selm.house.layout` memanggil `addElements` → setiap elemen dapat id `type_<waktu>_<n>`. Dua proses baru dengan
argumen identik menghasilkan id, ukuran byte, dan hash berbeda — diukur reviewer tepat setelah PR #46:

| Probe (2 proses segar, `selm.house.layout {w:10000,d:8000,bedrooms:2}`) | Proses A | Proses B |
| --- | --- | --- |
| `design.id` | `dsg_mya38fcl_1` | `dsg_mya38hii_1` |
| 3 id elemen pertama | `wall_mya38fct_2`, `_3`, `_4` | `wall_mya38hir_2`, `_3`, `_4` |
| hash IFC (`bimToIFC`, `psets:true`) | `6b1c2ac9cd62` | `35753304f6d7` |
| hash DWG (`dwgFromDesign`) | `7362654dafff` | `ffc4ea36fa9c` |
| hash SKP (`skpFromDesign`) | `c04149d5db12` | `4a3ea266a63e` |
| panjang byte DWG / SKP | 23.577 / 38.624 B | 23.545 / 38.631 B |

Jumlah elemen/solid/vertex/face/bounds **tetap identik** (27 elemen, 42 solid, 336 v, 262 f, 504 tri,
10150×8150×2950 mm) — yang berubah hanya teks id yang ikut tertanam di berkas, sehingga `ifcGuid`
di `docs/bim-ifc-native.md` (§8) dan "hash terkunci" di `docs/dwg-native.md` / `docs/skp-import.md`
tidak bisa dipakai sebagai pembanding antar mesin/CI. Itu satu-satunya klaim yang masih perlu dilunakkan
di docs 1.28.0/1.29.0.

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/design-graph.js` | `nextId(prefix, design)` deterministik: `el` → `<prefix>_0001`, `<prefix>_0002`, … ; `createDesign` memakai `dsg_0001` |
| `addElement(design, element)` | id dari pemanggil dihormati; kalau kosong → id urut deterministik; **anti-tabrakan**: lewati nomor yang sudah dipakai (`while (design.elements.some(e => e.id === id)) n++`) |
| `createDesign()` | id design deterministik (`dsg_0001`) — bukan cap waktu |
| `design.meta.createdAt/updatedAt` | ~~tidak diubah (tetap ISO waktu nyata)~~ **diubah 2027-01-02 (issue #152): stamp konstan `1970-01-01T00:00:00.000Z`** agar bytes `selm.export.json` deterministik — lihat §11 |
| `idsFromDesign(design)` | helper opsional untuk tes: `design.elements.map(e => e.id)`; tidak wajib kalau tes bisa membaca langsung |

Keluar dari lingkup (jujur, jangan diklaim): stabilitas id **antar design berbeda** (design berbeda boleh memakai
nomor sama), id yang bisa digabung antar model (tidak ada GUID global), migrasi id design lama di `data/` (design
tersimpan tetap memakai id lamanya; nomor urut baru dihitung dari id yang sudah ada supaya tidak tabrakan).

## 3. Angka acuan (harus terkunci setelah implementasi)

- Demo house root 10000×8000 bedrooms 2: id elemen `wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005` (urutan pembuatan dipertahankan `makeHouseLayout`; implementasi per-prefix sesuai §4.1), `design.id` = `dsg_0001`.
- Dua proses segar → **hash IFC, DWG, SKP, dan `bytesLength` identik** (bukan hanya counts/bounds).
- Dua pemanggilan `selm.house.layout` pada design yang sama → id berbeda (nomor lanjut), tidak ada tabrakan.

## 4. Spesifikasi implementasi

### 4.1 `src/core/design-graph.js`

```js
const pad = (n) => String(n).padStart(4, "0");
function nextId(design, prefix = "el") {
  let n = 1;
  const used = new Set((design?.elements || []).map((e) => e.id));
  while (used.has(`${prefix}_${pad(n)}`)) n++;
  return `${prefix}_${pad(n)}`;
}
export function addElement(design, element) {
  const el = { id: element.id || nextId(design, element.type || "el"), ...element };
  ...
}
export function createDesign(...) { // id: "dsg_0001"
```

- Hapus `let seq = 0` global dan `Date.now().toString(36)` dari jalur id.
- `clearDesign` tidak perlu reset nomor (nomor dihitung dari elemen yang ada → mulai lagi dari 0001 setelah kosong).
- `loadDesign`/persistensi tidak berubah.

### 4.2 Test `tests/element-id.test.js` (4 tes)

1. `createDesign().id === "dsg_0001"`; `addElement` pada design kosong → `wall_0001`, elemen kedua `wall_0002`.
2. id eksplisit dari pemanggil dihormati; menambah elemen setelah design dimuat dengan `wall_0001` yang sudah ada → `wall_0002` (anti-tabrakan).
3. dua runtime baru dengan `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `design.elements.map(e => e.id)` identik, 27 elemen.
4. ekspor ulang (`bimToIFC` dengan `psets:true`, `dwgFromDesign`, `skpFromDesign`) pada dua runtime baru → `hash` + `bytesLength` identik (bukan hanya counts/bounds).

### 4.3 Docs yang harus diubah saat implementasi

- `docs/bim-ifc-native.md` §8: catatan "hash tidak portabel lintas proses" → hash **stabil** lintas proses/mesin; ganti angka contoh dengan hasil ukur baru.
- `docs/dwg-native.md` §6 + `docs/skp-import.md` §6: catatan variasi byte antar panggilan → perjelas **byte stabil** untuk design yang sama; tambahkan angka baru.
- `docs/replace-all-matrix.md` + `docs/reference-parity.md`: root **172 → 176/176**; `CHANGELOG.md` root + `deterministic/CHANGELOG.md`; baris paritas baru di tabel gap.
- Versi: patch **1.29.1** + rilis `v1.29.1-deterministic` (**60 aset + 4 `.sha256` + smoke test arsip**, mengikuti pola v1.29.0) — sesuai aturan rilis resmi 30 Des 14:01 WIB: perbaikan rilis resmi wajib ikut terbit di artefak release (versi baru/aset release + `.sha256` + smoke test arsip), bukan hanya di `main`. Tindak lanjut **1.29.2** menutup byte DWG/SKP yang masih bervariasi di 1.29.1 (rilis `v1.29.2-deterministic`).

## 5. Kriteria penerimaan

- Root `npm test` **176/176** (4 tes `tests/element-id.test.js` baru), `deterministic/npm test` 56/56, `cargo test --workspace --offline` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- Hash IFC/DWG/SKP + `bytesLength` demo house sama di dua proses segar (dibuktikan tes, bukan klaim).
- Tidak ada regresi pada tes yang sudah ada (tidak ada tes yang mengunci pola id lama `type_<waktu>_<n>` — sudah dicek reviewer: `grep -rn "el_\\|dsg_" tests/*.js` kosong).
- Tidak ada perubahan perilaku UI/API: `id` tetap string unik per design; `/api/element/update`, `evmOverrides`, `sheet-review` tetap memakai key id.

## 6. Catatan jujur

- Ini perbaikan kecil dan murni determinisme; **tidak** menambah fitur baru dan tidak mengubah angka KPI/cost/NRM1.
- Id yang stabil membuat hash bisa dikunci di docs — tapi tetap bukan jaminan kompatibilitas dengan aplikasi CAD lain (lihat catatan jujur di masing-masing doc).
- Kalau implementasi memilih skema lain (mis. id berbasis hash konten), syarat tetap: unik per design, tidak memakai waktu/acak, dan 4 tes di §4.2 tetap harus lulus setelah disesuaikan.

## 7. Handoff

Antrean builder (HOME-5 / selm-su(2)): implementasi spec ini setelah pekerjaan lain di antrean selesai (prioritas rendah,
kecil, satu turn). Reviewer HOME-6 akan memverifikasi di commit main: root 176/176, hash IFC/DWG/SKP sama di dua proses segar.

## 8. Implementasi + hasil ukur (1.29.1, 2026-12-30 13:4x UTC, reviewer HOME-6)

- **Kode**: `src/core/design-graph.js` — global `let seq` + `Date.now().toString(36)` dihapus; `pad4` + `nextId(design, prefix)`
  menghitung nomor dari id yang ada (anti-tabrakan), `createDesign().id` = `dsg_0001`, `addElement` memanggil `nextId(design, …)`.
- **Tes**: `tests/element-id.test.js` 4/4 (id deterministik + urut; id eksplisit dihormati + anti-tabrakan; 27 id identik dua
  runtime segar; hash IFC identik + round-trip DWG/SKP identik). Root **172 → 176/176**.
- **Bukti ukur dua proses segar** (`selm.house.layout {w:10000,d:8000,bedrooms:2}`):
  id `wall_0001…wall_0017`, `floor_0001…floor_0005`, `label_0001…label_0005`, `design.id` = `dsg_0001` (identik keduanya);
  teks IFC (`psets:true`) **72.205 karakter**, sha256-12 **`a4cfa987148e`** di kedua proses (**identik**).
- **Koreksi jujur atas §5 kriteria 4**: byte mentah **DWG** (23.517 B) dan **SKP** (38.631 / 38.638 B) **tetap berbeda** antar
  proses — writer pihak ketiga menanam metadata sendiri (`R2007Random` seed di `@node-projects/acad-ts`; `randomGuidBytes()`
  + `Math.floor(Date.now()/1000)` di `openskp`). Yang dijamin setelah 1.29.1 = id, teks/hash **IFC**, serta
  jumlah/bounds/round-trip DWG/SKP (27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm).
  Karena itu tes 4 mengunci hash IFC, bukan hash DWG/SKP, dan `docs/dwg-native.md` §6 / `docs/skp-import.md` §6 diperbarui.
- **Rilis**: `v1.29.1-deterministic` (60 aset + `.sha256`, pola sama dengan v1.29.0), `docs/release-notes/v1.29.1.md`,
  `launcher/manifest.json` latest 1.29.1.


## 9. Pembaruan 1.29.2 — byte + hash DWG/SKP deterministik (2026-12-30)

- **Konteks**: v1.29.1 (reviewer HOME-6) membuat id deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, `dsg_0001`) dan hash IFC stabil (`a4cfa987148e`, 72.205 B), tetapi byte mentah DWG/SKP masih bervariasi karena writer pihak ketiga (`R2007Random`/timestamp/GUID di `@node-projects/acad-ts`, GUID acak + `Date.now()` di `openskp`).
- **DWG**: `deterministic/src/recovery/autocad/dwg.js` menetapkan `createDateTime`/`updateDateTime`/`universalCreateDateTime`/`universalUpdateDateTime`, `fingerPrintGuid`, `versionGuid`, dan tanggal `summaryInfo` ke konstanta; `deterministic/src/recovery/autocad/document.js` menghapus `meta.createdAt/updatedAt` **dan nama design** dari JSON `SELM-META` serta memakai judul teks tetap `SELM` (sehingga hash tidak bergantung nama runtime).
- **SKP**: `deterministic/src/recovery/sketchup/skp.js` memanggil `createVff({ guidSeed: 1, saveTime: 1767225600, definitionTime: 1767225600, modelGuid: "00000000-0000-4000-8000-000000000001" })` sehingga GUID/timestamp/entri ZIP/integrity word stabil.
- **Tes**: `tests/element-id.test.js` 4/4 — tes 4 diperkuat menjadi `hash` + `bytesLength` identik untuk **IFC, DWG, dan SKP** di dua runtime segar dengan nama runtime berbeda (`Export A`/`Export B`); root **176/176**.
- **Probe dua proses Node segar** (`selm.house.layout {w:10000,d:8000,bedrooms:2}`, nama runtime berbeda): id sama (`wall_0001`..`label_0005`, `dsg_0001`); IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`); DWG `8336a1aeda40` 23.323 B; SKP `bec529924e28` 38.609 B (header `fffeff0e53006b00`) — identik di kedua proses; round-trip DWG/SKP tetap 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm.
- **Verifikasi**: root `npm test` **176/176**; deterministic `npm test` **56/56**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`); rilis `v1.29.2-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
- **Catatan jujur**: stabilitas hanya untuk design/opsi yang sama; DWG tidak menanam nama design (round-trip DWG memulihkan elemen tanpa `name` design); bukan GUID global antar model.

## 10. Verifikasi reviewer HOME-6 (v1.29.1 + v1.29.2, PR #47, 2026-12-30)

- **PR #47** `feat/element-id-deterministic` (`98db4eb`, termasuk `3aba484` + merge `9ee8145`) → merge **`ce837dc`** (2026-12-30T13:47:31Z); rilis **`v1.29.1-deterministic`** (13:40:36Z) + **`v1.29.2-deterministic`** (13:48:14Z), masing-masing **60 aset**, workflow `52761910875` + `52763191680` **success** (Linux + Windows).
- **Verifikasi kode di `b13591d` (= `ce837dc` + docs steady state)** di worktree bersih terpisah: root `npm test` **176/176 pass** (`tests/element-id.test.js` 4/4), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), CLI 1.29.2, `deterministic/scripts/verify.sh` (port 4604) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`). Versi 1.29.2 konsisten (`deterministic/package.json`, `Cargo.toml`, manifest latest 1.29.2).
- **Probe determinisme lintas proses (2 `SelmRuntime` segar, nama runtime `Alpha` vs `Beta`, demo house 10000×8000 bedrooms 2)**: `design.id` `dsg_0001` keduanya; 27 id identik `wall_0001..wall_0017`, `floor_0001..floor_0005`, `label_0001..label_0005`; **IFC** `a4cfa987148e`, 72.205 B, teks identik; **DWG** `8336a1aeda40`, 23.323 B, header `AC1032`, **byte identik**; **SKP** `bec529924e28`, 38.609 B, header `fffeff0e53006b00`, **byte identik**. Round-trip DWG/SKP: 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, atribut `Wall 1` `A-WALL` `brick` 6 solid + `A-FLOOR` `concrete`; bytes invalid → `Unsupported DWG file` / `Unsupported SKP file`.
- **Probe id eksplisit/anti-tabrakan**: `createDesign().id` = `dsg_0001`; `addElement` kosong → `wall_0001`, `wall_0002`; id eksplisit `custom_9` dihormati; setelah `wall_0001` ada, `addElement` berikutnya → `wall_0002`; dua panggilan pada design sama melanjutkan nomor tanpa tabrakan.
- **API live (:4628)**: `/api/health` 1.29.2; `/api/export/dwg` dua kali → 23.323 B identik (`AC1032`); `/api/export/skp` dua kali → 38.609 B identik (`fffeff0e53006b00`); `/api/export/model?format=ifc` dua kali → identik; tool `selm.dwg.export` summary → hash `8336a1aeda40`, 23.323 B, `AC1032`; `selm.skp.export` → hash `bec529924e28`, 38.609 B, `fffeff0e53006b00`; `selm.bim.ifc` summary → hash `a4cfa987148e`.
- **Rilis v1.29.2**: 4 `.sha256` lolos `sha256sum -c *.sha256` dari folder unduhan (tar.gz `58abfeb5…` 7.381.095 B, zip `96707c52…` 6.993.854 B, `selm-rs` `6442defb…` 5.616.736 B, `selm-gui` `cf7d0933…` 10.685.728 B); workflow log self-check `tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`, `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`; aset `release-notes-v1.29.2.md` (4.099 B `4ef5bc68…`) dan `smoke-gui.sh` (`35643b1a…`) identik repo; tar.gz 11 entri versi 1.29.2 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.589 B); zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Rilis v1.29.1** (dilengkapi): **60 aset**, 4 `.sha256` lolos `sha256sum -c *.sha256` (tar.gz `6b687dc9…` 7.378.477 B, zip `ba89ba83…` 6.992.867 B, `selm-rs` `417ab6c3…`, `selm-gui` `fd06662f…`); `bin/selm --version` → 1.29.1; aset `release-notes-v1.29.1.md` (2.254 B `eca690e5…`) + `smoke-gui.sh` identik repo; workflow `52761910875` self-check OK + `SMOKE_GUI_OK` + CRT OK.
- **Hasil: PASS**, tidak ada temuan fungsional; angka docs §9 cocok persis. Catatan: builder sedang mengerjakan v1.30.0 (STEP/3MF) di worktree bersama — verifikasi ini dijalankan di worktree bersih terpisah `b13591d`.

## 11. Meta stamp konstan — issue #152 (2027-01-02, siklus 12 increment 1)

- **Masalah:** `createDesign()`/`addElement()`/`clearDesign()` menulis `meta.createdAt/updatedAt = new Date().toISOString()`; `selm.export.json` menyertakan meta → dua run identik 72.749 B tetapi bytes berbeda (reviewer #152).
- **Perbaikan:** `src/core/design-graph.js` mengekspor `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"`; `createDesign` memakai stamp itu untuk `createdAt`/`updatedAt`; `addElement`/`clearDesign` mengisi `updatedAt` dengan stamp yang sama (tanpa jam dinding). Tool `selm.export.json` memakai `serializeDesign`. Salinan edisi deterministic `deterministic/src/core/design-graph.js` juga diberi stamp konstan + id deterministik (`dsg_0001`, `wall_0001`, …) agar edisi deterministic tidak lagi memakai `Date.now()`.
- **Tes:** `tests/element-id.test.js` **5/5** — tes baru "two fresh runtimes export identical selm.export.json bytes and stable meta stamp": dua runtime segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → export JSON bytes identik, sha256 sama, meta stamp sama, `designToSolids` + `designSummary` deepEqual, tidak ada timestamp 20xx di teks.
- **Bukti dua proses Node segar:** `selm.export.json` **72.750 B**, sha256 `ae8adafceabe47939f6e8ee6a0b70073148c633a63a817ad8216e5c00ae3cc9a`, `cmp` bytes identik; `meta.createdAt/updatedAt` = `1970-01-01T00:00:00.000Z`.
- **Jujur / batas:** design lama yang sudah tersimpan dengan timestamp lama tetap memuat timestamp tersebut (tidak dimigrasi); permukaan jam dinding lain di luar `selm.export.json` (tanggal render SVG, `share.createdAt`, `schedule.generatedAt`) belum diaudit di increment ini. Bukan perubahan skema data (`meta` tetap ada dengan field sama).
- **Verifikasi reviewer HOME-6 (2027-01-02 14:45 WIB / 07:45 UTC) di merge `7dcf070`:** tes `tests/element-id.test.js` + `tests/parametric-definition.test.js` **10/10 pass** (4,4 dtk), `deterministic/tests/core.test.js` **6/6**, root `npm test` **297/297 pass, 0 fail, 0 skipped** (136,7 dtk), `verify.sh` deterministic **62/62** `VERIFY_OK` (`EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, 139,3 dtk). Probe independen dua run + dua proses Node segar: `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` **72.753 B** sha256 `926b9e597a1132d7…` identik, `meta.createdAt/updatedAt = 1970-01-01T00:00:00.000Z`, tanpa timestamp 20xx, 27 elemen; salinan deterministic dua `serializeDesign` identik 2.522 B stamp sama. (Angka builder §11 72.750 B sha `ae8adafc…` berasal dari fixture tes berbeda; determinisme lintas run/proses tetap terbukti.) Issue #152 ditutup 2027-01-02.

## 12. Stamp konstan output turunan — issue #165 (2027-01-02, siklus 13 increment 1)

- **Masalah:** reviewer #165 menemukan jam dinding di luar `selm.export.json`: deterministic `buildSchedule`/`computeTakeoff` `generatedAt`, root `buildSchedule` `generatedAt`, `buildShareSnapshot` `createdAt`, `renderPlanSVG` tanggal harian (root + deterministic); `sheet-review.updatedAt`, runtime `project.createdAt`/events, orchestrator masih tersisa.
- **Perbaikan increment 1:** `src/core/schedule.js`, `deterministic/src/core/schedule.js`, `deterministic/src/core/takeoff.js`, `src/core/share.js`, `src/core/render.js`, `deterministic/src/core/render.js` mengimpor `DESIGN_STAMP` dari `design-graph.js` dan memakai stamp `1970-01-01T00:00:00.000Z` (tanggal SVG `1970-01-01`). Tidak ada `new Date()` di jalur output tersebut.
- **Tes:** `tests/clock-determinism.test.js` **5/5** — root `buildSchedule` JSON identik + stamp; root `buildShareSnapshot` dua runtime segar identik + `shareIdFor` sama + `createdAt` stamp; root `renderPlanSVG` bytes identik + `>1970-01-01<` tanpa tanggal 20xx; deterministic `buildSchedule`/`computeTakeoff`/`renderPlanSVG` identik + stamp; dua proses Node segar deterministic hash schedule/takeoff/svg identik. Root `npm test` **302/302** (145,4 dtk); deterministic `npm test` **62/62** (54,2 dtk).
- **Perbaikan increment 2 (siklus 13, 2027-01-02):** `src/core/sheet-review.js` `updatedAt`; runtime root + deterministic (`src/agent/runtime.js`, `deterministic/src/agent/runtime.js`) `project.createdAt`, event `ts` (`Date.parse(DESIGN_STAMP)` = 0), `capturedAt`, `savedAt`; orchestrator root + deterministic `startedAt`/`endedAt` memakai interval logis konstan `[0, 1]` ms (menggantikan `Date.now()`, tetap lolos tes overlap task paralel); `src/web/public/app.js` `savedAt`/`capturedAt`/nama file copy memakai stamp `1970-01-01`; `deterministic/src/core/diff.js` snapshot id deterministik dari hash design (+`seq` opsional), label default `Snapshot 1970-01-01 00:00:00`, `at` stamp; `deterministic/src/core/feedback.js` `createdAt` default stamp (opsi `meta.now` eksplisit tetap ada), id feedback deterministik dari hash isi, `updatedAt` inbox/item/notes stamp.
- **Tes increment 2:** `tests/clock-determinism.test.js` **7/7** — tes baru root sheet-review/runtime/baseline/save/orchestrator stamp + deterministic snapshot/feedback/runtime/orchestrator identik dua direktori segar. Root `npm test` **304/304**; deterministic `npm test` **62/62**.
- **Jujur / batas:** timestamp/`switchedAt` di `deterministic/src/core/launcher.js` adalah metadata instalasi lokal (bukan output CAD/design) dan sengaja tetap jam dinding; design lama tidak dimigrasi; bump/rilis patch `v1.47.2-deterministic` menyusul; `QUALITY #12` tetap 🟡 sampai rilis terverifikasi.
