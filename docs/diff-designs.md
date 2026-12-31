# diffDesigns(a,b) lokal — diff dua desain per elementId (versioning tanpa server) — Spesifikasi & Kriteria

Status: **implemented v1.37.0** (gap #30 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P2** "`diffDesigns(a,b)` lokal (versioning tanpa server)" di [`COMPETITORS.md`](COMPETITORS.md) §3 hasil Siklus 5 — Speckle "versioning + history").
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `833dbd9`.
Target: **v1.37.0**, root test **211 → 216/216** (5 tes baru `tests/diff-designs.test.js`); `deterministic` 56/56 dan cargo 17/17 tidak berubah. Spec ini **menyusul** [`clash-detection.md`](clash-detection.md) (v1.34.0, 196 → 201), [`bcf-lite.md`](bcf-lite.md) (v1.35.0, 201 → 206) dan [`rule-check.md`](rule-check.md) (v1.36.0, 206 → 211) — jangan dikerjakan lebih dulu.

## 1. Kondisi saat ini (terukur di `833dbd9`)

- `design.elements[]` tiap elemen `{ id, type, name, layer, material, params, solids }` (`phase` opsional); `id` deterministik (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`), lihat [`element-id-deterministic.md`](element-id-deterministic.md).
- **Belum ada** perbandingan dua desain. Yang ada hanya: `designFingerprint()` (`src/agent/runtime.js:92`) — string JSON untuk invalidasi cache schedule, **bukan** diff; `designHashOf(design)` (`src/core/share.js:25`) — sha256 `stableStringify({elements, layers, materials, version})` untuk id share (server-only, `node:crypto`); `baselineDiff` (`src/core/baseline.js`) — baseline **schedule** 4D, bukan baseline desain.
- Tidak ada daftar "ditambah / dihapus / diubah" antar dua desain, tidak ada CSV diff, tidak ada API/tool/kartu terkait.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan version control seperti git (tanpa riwayat banyak versi, tanpa branch/merge, tanpa penyimpanan server), bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex (perbandingan hanya pada **data elemen**: `params` + jumlah/isi `solids` sebagai nilai JSON), bukan visual diff 3D/overlay, bukan auto-merge. Yang dihitung hanya **tiga himpunan per `elementId`**: `added` (id baru), `removed` (id hilang), `changed` (id sama, sidik jari beda) + field mana yang berbeda.

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/diff-designs.js`

Konstanta + fungsi murni (tanpa state, tanpa clock, tanpa `Math.random`):

```js
export const DIFF_DEFAULTS = {
  fields: ["type", "name", "layer", "material", "phase", "params", "solids"], // urutan dibandingkan
  hashLen: 12,        // panjang hash 12 hex
  baselineKey: "design-baseline", // kunci artifact baseline di project.artifacts
};
```

- `diffFields()` → `DIFF_DEFAULTS.fields` (beku).
- `elementDigest(el, opts = {})` → **12 hex** pertama sha256 dari `stableStringify` pasangan `[field, nilai]` untuk tiap field di `opts.fields` (nilai hilang → `null`). Dipakai untuk membandingkan dan dilaporkan apa adanya.
- `diffDesigns(a, b, opts = {})` → `{ ok: true, added: [id…], removed: [id…], changed: [{ id, fields: ["params"], before, after }], unchanged, totalA, totalB }`, semua daftar **urut id menaik** (bukan urutan array — desain dengan elemen dibalik harus menghasilkan diff identik); `before`/`after` = `elementDigest`; `fields` urut sesuai `DIFF_DEFAULTS.fields`.
- `designDiffSummary(a, b, opts = {})` → `{ ok, added, removed, changed, unchanged, totalA, totalB, hash }` — `added`/`removed`/`changed` di sini **jumlah** (number), `hash` = 12 hex pertama sha256 dari baris kanonik `+id` (added), `-id` (removed), `~id:field1,field2` (changed), urut added → removed → changed, digabung `\n`. Dua desain identik → **hash sha256("") = `e3b0c44298fc`** (konstanta, bukan kebetulan).
- `diffDesignsCSV(diff)` → header `change,id,fields` + satu baris per perubahan (`add,<id>,` / `remove,<id>,` / `change,<id>,"params"`), `\n`, escape kutip, urut added → removed → changed.
- `validateDesignDiff(diff)` → `{ ok, issues[], added, removed, changed }`; `ok=false` bila ada id di `added` **dan** `removed`, ada entri `changed` dengan `fields` kosong, atau `totalA`/`totalB` tidak sama dengan jumlah id unik.
- `hasDesignDiff(summary)` → `true` bila `added + removed + changed > 0` (dipakai badge UI).

Boleh memakai `stableStringify` yang sudah ada (`src/core/share.js`, salin — jangan impor `node:crypto` di modul core ini: `/core/*.js` juga diimpor browser). sha256 pure-JS boleh disalin dari `src/core/feature-tree.js` atau diekspor darinya.

### 3.2 Baseline di runtime

- `project.artifacts["design-baseline"]` menyimpan **salinan** desain (`JSON.parse(JSON.stringify(design))`) saat baseline ditetapkan; tidak ada file di disk, tidak ada clock di nilai.
- Tool (`src/agent/tools.js`):
  - `selm.diff.baseline` `{ clear?: boolean }` → `{ ok: true, elements, cleared }`; `clear: true` menghapus artifact; default menetapkan baseline = desain sekarang.
  - `selm.diff.designs` `{ csv?: boolean }` → `designDiffSummary` + `diff` (ringkasan JSON), atau CSV bila `csv: true`; tanpa baseline → `{ ok: false, error: "no baseline" }` (bukan throw).
- API (`src/web/server.js`): `POST /api/diff-baseline` → 200 `{ ok: true, elements }`; `GET /api/diff-designs` → 200 `{ ok, hasBaseline, summary, diff }` (tanpa baseline → 200 `{ ok: true, hasBaseline: false }`); `GET /api/export/design-diff.csv` → 200 `text/csv; charset=utf-8`, attachment `selm-design-diff.csv` (tanpa baseline → 200 CSV hanya header). `/api/state` tidak ditambah payload.
- UI (`src/web/public/app.js` + `index.html`): kartu `#m5-diff` di tab **Basis** (sebelah `#m5-rulecheck`), tombol `#btn-diff-baseline` ("Set baseline") + `#btn-diff-run` ("Diff"), ringkasan `+n / −n / ~n`, tabel `#diff-table` (5 baris pertama), tautan CSV, catatan jujur "Diff data elemen per id — bukan riwayat versi/merge."

### 3.3 Tes `tests/diff-designs.test.js` (5 tes)

1. Demo house (`selm.house.layout {w:10000,d:8000,bedrooms:2}`, 27 elemen) vs dirinya sendiri → `added 0, removed 0, changed 0, unchanged 27, totalA 27, totalB 27`, `hash === "e3b0c44298fc"`.
2. Mutasi (ubah `params` satu dinding, hapus `wall_0017`, tambah `wall_0099` salinan dinding yang diubah) → `added 1 ["wall_0099"], removed 1 ["wall_0017"], changed 1 [{id:"wall_0001",fields:["params"]}]`, `unchanged 25`, `hash 760f4dc7849d`.
3. Determinisme: elemen `a` dibalik (`reverse()`) → daftar + `hash` + CSV identik; `selm.parametric.update {w:11000}` → `added 11, removed 0, changed 25, unchanged 2, totalA 27, totalB 38`, `hash eed7905572e6`.
4. `diffDesignsCSV` → 4 baris (`change,id,fields` + add + remove + change) 75 B, baris terakhir `change,wall_0001,"params"`.
5. `validateDesignDiff` → `{ ok: true }` untuk diff demo house; diff tanpa-baseline ditolak di API (`hasBaseline: false`), `{ elements: [] }` → `added 27, removed 0, changed 0, unchanged 0`.

### 3.4 Kriteria penerimaan

- Root **211 → 216/216**; `deterministic` tetap **56/56**; `cargo test --workspace --offline` tetap **17/17**.
- `deterministic/scripts/verify.sh` → `VERIFY_OK`, `web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`.
- Versi 1.37.0 di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + `launcher/manifest.json` latest 1.37.0; CHANGELOG root + deterministic; `docs/release-notes/v1.37.0.md`.
- Rilis `v1.37.0-deterministic`: **60 aset**, 4/4 `.sha256` lolos, tar.gz 11 entri glibc maks 2.35, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK`.
- `GET /api/diff-designs` di server root → 200; setelah `POST /api/diff-baseline` + satu perubahan → `changed >= 1`.

## 4. Referensi kode yang dipakai

- `src/core/share.js:14-31` — `stableStringify` + `designHashOf` (pola hash desain; salin `stableStringify`, jangan impor `node:crypto`).
- `src/core/feature-tree.js` — sha256 pure-JS 12 hex (pola hash + CSV deterministik).
- `src/core/steel-connections.js` — pola CSV + `validate*` (v1.33.0).
- `src/agent/runtime.js:92` `designFingerprint()` dan `setArtifact()` (`runtime.js:86`) — tempat baseline disimpan.
- `src/agent/tools.js` — pendaftaran tool; `src/web/server.js` — pola endpoint `GET`/`POST` + CSV.

## 5. Angka acuan (diukur reviewer HOME-6 di `833dbd9`, dua proses Node segar)

| Ukuran | Nilai |
| --- | --- |
| `elementDigest("wall_0001")` demo house | `d34c1d64e4c0` |
| Diff desain vs dirinya sendiri | `0/0/0`, `unchanged 27`, `hash e3b0c44298fc` |
| Diff setelah mutasi (1 ubah + 1 hapus + 1 tambah) | `added 1`, `removed 1`, `changed 1` (`wall_0001`, fields `["params"]`), `unchanged 25`, `hash 760f4dc7849d` |
| `elementDigest` setelah `wall_0001` diubah | `389a20302a6b` |
| CSV mutasi | 4 baris / **75 B**: `change,id,fields` + `add,wall_0099,` + `remove,wall_0017,` + `change,wall_0001,"params"` |
| `selm.parametric.update {w:11000}` | 27 → **38** elemen (17 wall/5 floor/5 label/4 column/1 roof/1 road/1 stair/4 asset) → `added 11, removed 0, changed 25, unchanged 2`, `hash eed7905572e6` |
| Desain kosong vs demo house | `added 27, removed 0, changed 0, unchanged 0`, `hash 87b24fc93ff2` |
| Urutan elemen dibalik | ringkasan + hash identik |

## 6. Kalau ditunda

Tidak ada dependensi kode ke clash/BCF/rule-check; bila dikerjakan lebih dulu, hanya nomor versi/test yang bergeser (root 211 → 216 mengasumsikan rule-check v1.36.0 sudah mendarat).

## Verifikasi ulang reviewer HOME-6 (2026-12-31 08:3x WIB)

- Klaim kondisi saat ini dicek ulang di `main` `833dbd9`/`a928236`: `designFingerprint()` ada di `src/agent/runtime.js:92` (bukan diff); `project.artifacts` ada (`runtime.js:18/72/87`); `stableStringify` `src/core/share.js:14` dan `designHashOf` `share.js:25`; `sha256Hex` pure JS `src/core/feature-tree.js:18`; belum ada modul `src/core/diff-designs.js`/API/tool/kartu diff. Target 211→216 konsisten menyusul clash (196→201), BCF (201→206), rule-check (206→211). Tidak ada koreksi.

## 7. Bukti implementasi (v1.37.0, terukur 2026-12-31)

- **Modul**: `src/core/diff-designs.js` — `DIFF_DEFAULTS` (`fields` beku, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest`, `diffDesigns`, `designDiffSummary`, `diffDesignsCSV`, `validateDesignDiff`, `hasDesignDiff`; SHA-256 pure JS tanpa `node:crypto`.
- **Tes**: `tests/diff-designs.test.js` **5/5** (defaults/fields beku/elementDigest `d34c1d64e4c0` + self-diff; mutasi 1 ubah + 1 hapus + 1 tambah → 1/1/1 hash `760f4dc7849d`; determinisme elemen dibalik + `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`; CSV 4 baris 75 B; validate + tool + API tanpa/dengan baseline + UI markers + desain kosong) → root **216/216**; `deterministic/npm test` 56/56; `cargo test --workspace --offline` 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0 (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Angka acuan** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): `elementDigest("wall_0001")` `d34c1d64e4c0`; self-diff 0/0/0 unchanged 27 hash `e3b0c44298fc`; mutasi (`wall_0001.params.height` 2800→3000, hapus `wall_0017`, tambah `wall_0099` salinan) → added 1 `wall_0099`, removed 1 `wall_0017`, changed 1 `wall_0001` fields `["params"]` before `d34c1d64e4c0` after `1a677e1b8929`, unchanged 25, hash `760f4dc7849d`, CSV 4 baris 75 B; `selm.parametric.update {w:11000}` → 38 elemen, added 11, removed 0, changed 25, unchanged 2, hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; elemen dibalik identik. Catatan: digest `after` bergantung pada mutasi yang dipilih; `after` di sini untuk `params.height=3000`, sedangkan hash ringkasan tidak bergantung nilai before/after.
- **Tool/API/UI**: `selm.diff.baseline` (`{clear?:boolean}`), `selm.diff.designs` (`{csv?:boolean}`; tanpa baseline `{ok:false,error:"no baseline"}`); `POST /api/diff-baseline` 200 `{ok:true,elements}`, `GET /api/diff-designs` 200 `{ok:true,hasBaseline,summary,diff}` (tanpa baseline 200 `{ok:true,hasBaseline:false}`), `GET /api/export/design-diff.csv` 200 `text/csv; charset=utf-8` attachment `selm-design-diff.csv` (tanpa baseline header saja); `/api/state` tanpa payload diff; kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur + `setDiffBaseline()`/`loadDiffCard()`.
- **Rilis**: `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); seluruh 60 digest vs main final 0 mismatch; detail `docs/release-notes/v1.37.0.md`.
- **Jujur**: diff data elemen per id — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan di memori `project.artifacts["design-baseline"]` (hilang saat proses berakhir/reset), tanpa file disk dan tanpa clock di nilai; field di luar `DIFF_DEFAULTS.fields` tidak terdeteksi.

## 8. Verifikasi reviewer HOME-6 — PR #66/#67 + rilis `v1.37.0-deterministic` (2026-12-31 12:0x WIB) — PASS
- **PR**: #66 `feat/diff-designs` merged `da084e8` (fitur `51f1565`, merge main `807dbbf`), #67 `docs/v1.37.0-evidence` merged `d1e4809` (`40a746e`); `main` = `d1e4809`; 0 PR/issue terbuka; worktree builder bersih.
- **Tes**: root **216/216** (diff-designs 5/5), deterministic **56/56**, cargo **17/17** (3+6+3+5); `deterministic/scripts/verify.sh` port 4946 → **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (dua proses Node segar, output identik): self-diff `0/0/0` unchanged 27 hash **`e3b0c44298fc`**; `elementDigest("wall_0001")` **`d34c1d64e4c0`**; mutasi 1 ubah + 1 hapus + 1 tambah → `1/1/1` unchanged 25 hash **`760f4dc7849d`**, `wall_0001` `params` `d34c1d64e4c0 → 1a677e1b8929`; CSV 4 baris **75 B** (`add,wall_0099,` / `remove,wall_0017,` / `change,wall_0001,"params"`); elemen dibalik → diff + hash + CSV identik; kosong vs house → added 27 hash `87b24fc93ff2`; `selm.parametric.update {w:11000}` → 27→38 elemen `11/0/25/2` hash **`eed7905572e6`**; `validateDesignDiff` ok.
- **API root**: `/api/diff-designs` tanpa baseline 200 `{ok:true,hasBaseline:false}`; `POST /api/diff-baseline` 200 `{ok:true,elements:38}`; setelah `selm.parametric.update {w:11000}` → `changed 33 / unchanged 5` hash `3a938f4356e2`; `/api/export/design-diff.csv` 200 `text/csv; charset=utf-8` 1.118 B; `{clear:true}` → `{ok:true,elements:0,cleared:true}` lalu `hasBaseline:false` dan CSV `change,id,fields` 16 B; UI `#m5-diff`/`#btn-diff-baseline`/`#btn-diff-run`/`#diff-table`; `/core/diff-designs.js` 200.
- **Rilis `v1.37.0-deterministic`**: target `da084e8`, published `2026-12-31T04:46:27Z`, **60 aset**, workflow `52903692427` success; 4/4 `.sha256` lolos — tar.gz `d26ce47d…` 7.405.292 B, zip `a4164198…` 7.017.485 B, `selm-rs` `1b666bf3…` 5.616.736 B, `selm-gui` `bbf53019…` 10.685.736 B; tar 11 entri (`bin/selm` → `selm-rs 1.37.0`), glibc maks `GLIBC_2.35`, `selm-rs`/`selm-gui` identik aset native, smoke GUI arsip **SMOKE_GUI_OK** (screenshot 347.370 B); zip 9 entri, `unzip -t` OK, tanpa `VCRUNTIME140`.
- **Docs**: `release-notes-v1.37.0.md` aset 8.624 B == `main` == body rilis (8.625 B, +1 newline akhir), `CHANGELOG.md` aset == `main`, `smoke-gui.sh`/`verify.sh`/`README.md` aset == `main`; `launcher/manifest.json` latest 1.37.0 `releasedAt` `04:46:27Z`; drift matrix 216/216, roadmap 1.37, reference-parity/COMPETITORS konsisten; tidak ada klaim kompetitor baru.
