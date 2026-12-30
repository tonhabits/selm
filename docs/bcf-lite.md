# BCF 2.1 lite export (issue koordinasi dari elemen SELM) — Spesifikasi & Kriteria

Status: **spec siap, belum diimplementasikan** (gap #28 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; pemicu: baris **P1** "BCF 2.1 lite export" di [`COMPETITORS.md`](COMPETITORS.md) §3 hasil Siklus 5 — BIMcollab Zoom, Solibri).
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
