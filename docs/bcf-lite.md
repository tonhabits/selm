# BCF 2.1 lite export (issue koordinasi dari elemen SELM) — Spesifikasi & Kriteria

Status: **implemented** (builder HOME-5, 2026-12-31; gap #28 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P1** "BCF 2.1 lite export" di [`COMPETITORS.md`](COMPETITORS.md) §3 hasil Siklus 5 — BIMcollab Zoom, Solibri; menunggu verifikasi reviewer HOME-6).
Disusun reviewer (SELM-2, HOME-6) 2026-12-31 dari kode aktual `main` `d18c955`.
Target: **v1.35.0**, root test **201 → 206/206** (5 tes baru `tests/bcf-lite.test.js`); `deterministic` 56/56 dan cargo 17/17 tidak berubah. Spec ini **menyusul** [`feature-tree.md`](feature-tree.md) (v1.32.0, 186 → 191/191), [`steel-connections.md`](steel-connections.md) (v1.33.0, 191 → 196/196) dan [`clash-detection.md`](clash-detection.md) (v1.34.0, 196 → 201/201) — jangan diimplementasikan lebih dulu.

## 1. Kondisi saat ini (terukur di `d18c955`)

- `src/core/step-3mf.js` sudah punya penulis zip **store-only** internal: `crc32(buf)` (`step-3mf.js:166`), `zipStore(entries)` (`step-3mf.js:175`) — lokal header, central directory, EOCD, waktu fisktur 1980-01-01, **belum diekspor**. Tes `tests/step-3mf.test.js` sudah punya pembaca zip mini (`tests/step-3mf.test.js:32-60`, `crc32` + parse local header).
- Sumber topik issue yang sudah ada/antre: clash detection AABB [`clash-detection.md`](clash-detection.md) (`findClashes` → `clash_0001`, `a`, `b`, `kind`, `overlap`, `volumeMm3`), review lembar [`sheet-review.md`](sheet-review.md) (`sheetReview` 10 sheet: `pending|agreed|cleared` + `note`), id elemen deterministik [`element-id-deterministic.md`](element-id-deterministic.md) (`wall_0001`..).
- **Belum ada** ekspor BCF, belum ada XML writer, belum ada route/tool/kartu terkait. XML string dibangun manual (escape sendiri) — tidak ada dependensi baru.

## 2. Lingkup yang jujur (batas tegas)

Yang **tidak** diklaim: bukan implementasi penuh BCF 2.1 (tanpa `bcf.version` header lengkap, tanpa komentar bertingkat/`<Comment>`, tanpa `<DocumentReference>`, tanpa bitmap/snapshot PNG, tanpa `IFC` model federation, tanpa BCF API server, tanpa import BCF); GUID topik **bukan** GUID IFC asli (turunan sha256 dari kunci topik), dan id elemen SELM (`wall_0001`) ditulis di atribut `IfcGuid` sebagai pemetaan lite — **wajib** disebut di kartu UI + `BCF_HONESTY_NOTES`.

Konsekuensi jujur: berkas `.bcf` ini bisa dibuka di pembaca BCF yang menerima viewer sederhana, tetapi tidak akan melakukan *clash box auto-update* atau *Smart View* seperti BIMcollab Zoom; sudut dinding yang masuk daftar clash (AABB) ikut menjadi topik (lihat angka acuan §5 di `clash-detection.md`).

## 3. Spesifikasi implementasi

### 3.1 Modul `src/core/bcf.js`

Konstanta + fungsi murni (tanpa state, tanpa clock, tanpa `Math.random`):

```js
export const BCF_DEFAULTS = {
  version: "2.1",
  author: "selm@local",
  topicType: "Clash",
  topicStatus: "Open",
  priority: "Normal",
  stamp: "1970-01-01T00:00:00",     // timestamp konstan → deterministik
  maxTopics: 200,
  scale: 1.0,                        // ViewToWorldScale ortho camera
  aspect: 1.7777778,
};

export const BCF_HONESTY_NOTES = [
  "GUID topik turunan sha256 dari kunci topik, bukan GUID IFC",
  "id elemen SELM ditulis di atribut IfcGuid (pemetaan lite, bukan IFC GlobalId)",
  "tanpa snapshot PNG, tanpa komentar bertingkat, tanpa import BCF",
];
```

Fungsi:

- `bcfGuid(key)` → GUID deterministik format `8-4-4-4-12` hex huruf besar dari sha256(`"selm-bcf:" + key`) — 32 hex dipecah `8/4/4/4/12`.
- `bcfTopicsFromClashes(clashes, opts = {})` → satu topik per clash: `{ guid, key: "clash_0001", title: "Clash wall_0002 vs wall_0011", description: "kind=wall/wall overlap=[150,3280,2800] mm volume=1.3776 m3", elements: ["wall_0002","wall_0011"], center: [x,y,z] }`, urut `clash.id`; dipotong ke `maxTopics` (sisanya `truncated: true` di summary).
- `bcfTopicsFromReview(design, opts = {})` → satu topik per sheet dengan status `cleared` (title `Sheet A-101 cleared`, description = `note` atau `-`), urut `SHEET_IDS`.
- `bcfViewpoint(topic, opts = {})` → XML `VisualizationInfo` string: `<OrthogonalCamera>` dengan `CameraViewPoint` = `center + [15000, 15000, 15000]`, `CameraDirection` `-1` di ketiga sumbu, `CameraUpVector` `[0,0,1]`, `ViewToWorldScale` = `scale`, `AspectRatio` = `aspect`; `<Components><Selection>` satu `<Component IfcGuid="…"/>` per elemen topik.
- `bcfMarkupXML(topics, opts = {})` → XML `Markup` string: `<Header><File IfcProject="selm"><Filename>selm-issues.bcf</Filename><Date>stamp</Date></File></Header>`, lalu per topik `<Topic Guid=… TopicType=… TopicStatus=…><Title/><Priority/><CreationDate>stamp</CreationDate><CreationAuthor>author</CreationAuthor><Description/></Topic>` + `<Viewpoints Guid=…><Viewpoint>viewpoint.bcfv</Viewpoint></Viewpoints>`; **semua teks di-escape** (`& < > " '`).
- `bcfFromDesign(design, opts = {})` → `Uint8Array` zip store-only: `bcf.version` (isi `"2.1\n"`), lalu per topik `<guid>/markup.bcf` dan `<guid>/viewpoint.bcfv`. Tidak ada entri lain. Memakai `zipStore` yang diekspor dari `src/core/step-3mf.js` (satu penulis zip, tidak ada duplikat).
- `bcfSummary(design, opts = {})` → `{ ok, topics, viewpoints, entries, bytesLength, hash }`; `hash` = 12 hex pertama sha256 dari byte zip.
- `validateBcf(design, opts = {})` → `{ ok, issues[] }`: cek `bcf.version` ada, tiap topik punya `markup.bcf` + `viewpoint.bcfv`, `Guid` unik, tidak ada `&`/`<` mentah di teks (escape bocor), zip dimulai `PK\u0003\u0004`.

### 3.2 Plumbing

- Export `zipStore` dari `src/core/step-3mf.js` (tambahkan `export` pada fungsi; tidak mengubah perilaku 3MF — tes step-3mf 5/5 harus tetap pass).
- Tool (`src/agent/tools.js`): `selm.bcf.export` `{ source?: "clashes"|"review"|"both" (default "both"), format?: "bcf"|"summary" }` → ringkasan atau base64/bytes zip.
- API (`src/web/server.js`): `GET /api/export/bcf` → 200 `application/octet-stream`, attachment `selm-issues.bcf`; `GET /api/bcf/summary` → 200 `{ ok: true, summary }`. Desain tanpa clash dan tanpa sheet cleared → 200 dengan topik 0 (zip valid, **bukan** error).
- UI (`src/web/public/app.js` + `index.html`): kartu `#m5-bcf` di tab **Basis** (sebelah `#m5-clash`), ringkasan `#bcf-summary`, tombol `#btn-bcf-build`, tautan `#link-bcf-export`, catatan jujur 3 poin `BCF_HONESTY_NOTES`.
- `src/core/model-export.js`: tidak diubah (`MODEL_FORMATS` tetap 7 format — BCF bukan model export).
- `docs/roadmap.md`, `docs/replace-all-matrix.md` baris #28, `docs/COMPETITORS.md` (baris P1 BCF → ✅ saat rilis) diperbarui.

### 3.3 Tes `tests/bcf-lite.test.js` (5 tes)

1. **Determinisme**: dua panggilan `bcfFromDesign` (demo house 10000×8000 bedrooms 2 setelah `selm.clash.check`) → byte + `hash` identik; zip berisi `bcf.version` + 2 entri per topik; tidak ada timestamp berjalan (cari `1970-01-01T00:00:00`).
2. **Struktur zip valid**: parse dengan pembaca zip mini (pola `tests/step-3mf.test.js:32-60`), semua CRC32 cocok, entri pertama `bcf.version` isi `2.1`, jumlah entri = `1 + 2 * topics`, tiap `markup.bcf` dimulai `<?xml` dan memuat `<Markup`.
3. **Topik dari clash**: 31 clash demo house → 31 topik (≤ `maxTopics` 200), `Guid` unik format `8-4-4-4-12`, topik pertama `clash_0001` dengan `<Component IfcGuid="wall_0001"/>` + `wall_0002` (atau pasangan clash pertama), `TopicType="Clash"`, `TopicStatus="Open"`.
4. **Escape XML**: nama/topik dengan `A & B <x> "q"` → `&amp;`/`&lt;`/`&gt;`/`&quot;` di `markup.bcf`, tidak ada `&` mentah, dan `validateBcf` `ok=true`.
5. **Sumber review + kosong**: `sheetReview` dengan `A-101 cleared` + `note "cek ulang"` → 1 topik `Sheet A-101 cleared`; desain kosong tanpa clash → zip valid dengan **0 topik** dan `bcfSummary` `{topics:0, entries:1}`; `maxTopics: 2` → `truncated: true` dan 2 topik.

## 4. Kriteria penerimaan

- `npm test` root **206/206 pass**; `deterministic/npm test` **56/56**; `cargo test --workspace --offline` **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK**.
- `GET /api/export/bcf` → 200, `attachment selm-issues.bcf`, mulai `PK\u0003\u0004`; `GET /api/bcf/summary` → `{ok:true}`; determinisme lintas proses (`Alpha`/`Beta`) byte + `hash` identik.
- `MODEL_FORMATS` tidak berubah; tes `step-3mf` tetap 5/5 setelah `zipStore` diekspor.
- Versi 1.35.0 di semua manifest + CHANGELOG root/deterministic + `docs/release-notes/v1.35.0.md`; rilis 60 aset + 4 `.sha256` + smoke arsip.

## 5. Referensi kode

- Penulis zip + CRC32: `src/core/step-3mf.js:166` (`crc32`), `src/core/step-3mf.js:175` (`zipStore`), `src/core/step-3mf.js:299` (pemakaian di `meshTo3MF`).
- Pembaca zip mini untuk tes: `tests/step-3mf.test.js:32-60`.
- Sumber clash: `docs/clash-detection.md` §3.1 (`findClashes`, `clashSummary`, `clashToCSV`).
- Sumber review: `docs/sheet-review.md` §3.1 (`SHEET_IDS`, `sheetReview`, `reviewSummary`).
- Id elemen deterministik: `docs/element-id-deterministic.md`.

## 6. Bukti implementasi (v1.35.0, terukur 2026-12-31)

- **Modul**: `src/core/bcf.js` — `BCF_DEFAULTS` (`version: "2.1"`, `author: "selm@local"`, `topicType: "Clash"`, `topicStatus: "Open"`, `priority: "Normal"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES` (3 poin), `bcfGuid` (sha256 `selm-bcf:` → `8-4-4-4-12` huruf besar), `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign` (zip store-only via `zipStore` yang diekspor dari `step-3mf.js`), `bcfSummary`, `validateBcf`; SHA-256 pure JS (tanpa `node:crypto`).
- **Tes**: `tests/bcf-lite.test.js` **5/5** (determinisme + zip `bcf.version` + 2 entri/topik; zip store-only CRC32 + XML; 31 topik clash + GUID unik + `IfcGuid` + kamera; escape XML `& < > " '` + `validateBcf` ok; review + kosong 0 topik + `maxTopics: 2` truncated + tool/API/UI) → root **206/206**; `tests/step-3mf.test.js` tetap 5/5; `MODEL_FORMATS` tetap 7 format; `deterministic/npm test` 56/56; `cargo test --workspace --offline` 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.35.0 (`EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`).
- **Angka acuan** (demo house 10000×8000 bedrooms 2 bathrooms 1 setelah `selm.clash.check`): 31 clash → **31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`** (sha256 `b10cfe475efbf60fd0aff52c9be3c9749ec183302ca32b4d633a0d170da5079a`); topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163` (= `bcfGuid("clash_0001")`), judul `Clash wall_0001 vs wall_0002`, deskripsi `kind=wall/wall overlap=[75,75,2800] mm volume=0.0158 m3`, elemen `wall_0001` + `wall_0002`, center `[5762.5, 37.5, 1400]`, kamera `[20762.5, 15037.5, 16400]`; topik terakhir `clash_0031` GUID `3C886E52-B7A9-D266-9193-58B50B96292B`, judul `Clash wall_0016 vs wall_0017`; review `A-101 cleared` note `cek ulang` → 1 topik `review:A-101` GUID `3E13B0D9-C1FB-946C-AFE5-A10FB31751EB`, summary 1 topik / 1 viewpoint / 3 entri / 1.697 B / hash `343fa1c4eaaf`; clash+review 32 topik / 65 entri / 55.227 B / hash `4a4f2ee8efb3`; kosong 0 topik / 1 entri / 124 B / hash `b98b9d57c30e`; `maxTopics: 2` 2 topik / 5 entri / 3.578 B / hash `05c561dff57c` `truncated: true`.
- **Tool/API/UI**: `selm.bcf.export` (`{source, format}` → ringkasan atau base64); `GET /api/bcf/summary` 200 `{ok:true,summary}`; `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf` mulai `PK\u0003\u0004`; desain kosong 200 topik 0; `/api/state` tanpa payload BCF; kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur + `loadBcfCard()`.
- **Version bump 1.35.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.35.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`); rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- **Jujur**: BCF 2.1 lite — tanpa header `bcf.version` lengkap, tanpa komentar bertingkat/`<Comment>`, tanpa `<DocumentReference>`, tanpa snapshot PNG, tanpa federasi IFC, tanpa BCF API/import; GUID topik turunan sha256 dari kunci topik **bukan GUID IFC**; id elemen SELM di `IfcGuid` sebagai pemetaan lite bukan IFC GlobalId; sudut dinding AABB ikut menjadi topik.

## 7. Verifikasi reviewer HOME-6 — PR #61/#62/#63 + rilis `v1.35.0-deterministic` (2026-12-31 10:3x WIB) — PASS
- **PR**: #61 `feat/bcf-lite` merged `f9da0f4` (fitur `91fcf65`, merge main `210d887`), #62 `docs/v1.35.0-evidence` merged `3616569` (`0c5eeb9`), #63 `docs/v1.35.0-body` merged `8928030` (`f4925e0`); `main` = `8928030`; 0 PR/issue terbuka.
- **Tes**: root **206/206** (bcf-lite 5/5), deterministic **56/56**, cargo **17/17** (3+6+3+5); `deterministic/scripts/verify.sh` port 4941 → **VERIFY_OK** (`web: SELM Deterministic 1.35.0`, `EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (dua proses Node segar, demo house 10000×8000 bedrooms 2 bathrooms 1 setelah `selm.clash.check`, output identik): **31 topik / 31 viewpoint / 63 entri / 53.654 B**, hash **`b10cfe475efb`** (sha256 `b10cfe475efbf60fd0aff52c9be3c9749ec183302ca32b4d633a0d170da5079a`), entri pertama `bcf.version`; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163`, `Clash wall_0001 vs wall_0002`; review `A-101 cleared` + note `cek ulang` → 1/1/3/1.697 B hash `343fa1c4eaaf`; both → 32/32/65/55.227 B hash `4a4f2ee8efb3`; kosong → 0/0/1/124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2/2/5/3.578 B hash `05c561dff57c` truncated; `validateBcf` ok.
- **API root**: `/api/bcf/summary` 200 (state default 33 elemen → 49 topik / 49 viewpoint / 99 entri / 84.766 B hash `df928a3825b0`), `/api/export/bcf` 200 `application/octet-stream` 84.766 B diawali `PK`, `/api/state` tanpa payload BCF, `/core/bcf.js` 200; UI `#m5-bcf` + teks jujur ada.
- **Rilis `v1.35.0-deterministic`**: target `f9da0f4`, published `2026-12-31T03:13:29Z`, **60 aset**, workflow `52892198980` success; 4/4 `.sha256` lolos — tar.gz `a8427ba5…` 7.402.717 B, zip `d8c02951…` 7.012.952 B, `selm-rs` `0c810f72…` 5.616.736 B, `selm-gui` `f87b5f39…` 10.685.728 B; tar 11 entri (`bin/selm` → `selm-rs 1.35.0`), glibc maks `GLIBC_2.35`, `selm-rs`/`selm-gui` identik aset native, smoke GUI arsip **SMOKE_GUI_OK** (screenshot 347.410 B); zip 9 entri, `unzip -t` OK, tanpa `VCRUNTIME140`.
- **Docs**: `release-notes-v1.35.0.md` aset == `main` == body rilis (+1 newline akhir, 9.500 vs 9.499 B), `CHANGELOG.md` aset == `main`, `smoke-gui.sh`/`verify.sh`/`README.md` aset == `main`; `launcher/manifest.json` latest 1.35.0 `releasedAt` 03:13:29Z; drift matrix 206/206, roadmap 1.35, reference-parity/COMPETITORS konsisten; tidak ada klaim kompetitor baru.
