# Spec gap P2 — Impor BCF/komentar lite + audit trail review lokal (local-first)

Status: **implementasi increment 1–3 selesai** (builder HOME-5, 2027-01-01); target rilis **v1.42.0**, root **241 → 251/251** (10 tes baru: 5 impor BCF + 5 audit trail), 5 increment.
Asal gap: [`COMPETITORS.md`](COMPETITORS.md) §2.36 Dalux + baris §3 P2 "Kandidat impor BCF/komentar + audit trail review lokal".
Spec ini dibangun di atas [`bcf-lite.md`](bcf-lite.md) (v1.35.0, BCF 2.1 lite export store-only zip), [`sheet-review.md`](sheet-review.md) (review 10 lembar `pending|agreed|cleared` + `note`) dan [`bcf-viewer-measure.md`](bcf-viewer-measure.md) (v1.39.0, viewpoint/measure). **Bukan** BCF 2.1 penuh, **bukan** CDE/cloud, **bukan** audit trail bertanda tangan digital.

## 1. Kondisi saat ini (terukur di `main` 2027-01-01, v1.41.0)

- `src/core/bcf.js`: `BCF_DEFAULTS` (`version "2.1"`, `author "selm@local"`, `topicType "Clash"`, `topicStatus "Open"`, `priority "Normal"`, `stamp "1970-01-01T00:00:00"`, `maxTopics 200`, `scale 1`, `aspect 1.7777778`), `BCF_HONESTY_NOTES`, `bcfGuid`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign` (zip store-only: `bcf.version` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (hash 12 hex), `validateBcf`; tool `selm.bcf.export`, API `GET /api/export/bcf` + `GET /api/bcf/summary`, kartu Basis `#m5-bcf`; `tests/bcf-lite.test.js` 5/5.
- `src/core/sheet-review.js`: `SHEET_IDS` 10 lembar, `normalizeReview`, `setSheetReview`, `reviewSummary`, `sheetReviewToCSV`; tersimpan di `project.sheetReview`; API `GET/POST/DELETE /api/sheets/review`, export `sheets-review.csv`; belum ada pencatatan riwayat perubahan.
- `src/core/viewpoint-measure.js`: `viewpointFromDesign`, `bcfViewpointWithCamera`, `parseBcfViewpoint` (parser XML viewpoint lite sudah ada untuk import viewpoint BCF, dipakai viewer v1.39.0).
- `src/core/step-3mf.js`: penulis zip store-only `zipStore`; **belum ada pembaca zip** di core.
- `src/core/ids-lite.js`: mengekspor `sha256Hex`/`stableStringify` (pure JS, tanpa `node:crypto`) untuk hash 12 hex.
- Belum ada: pembaca zip store-only, parser `markup.bcf` (Topic/Comment/Viewpoints), impor `.bcf`, penyimpanan komentar impor, audit trail perubahan review lokal. Tidak ada dependensi baru; semua murni JS deterministik.

## 2. Lingkup yang jujur (batas tegas)

**Impor BCF/komentar lite** — hanya **zip store-only** (method 0) berisi `bcf.version`, `<guid>/markup.bcf` dan `<guid>/viewpoint.bcfv` teks; komentar dibaca datar (`<Comment>` di dalam `<Comments>`) tanpa threading/status workflow BCF penuh; tanpa bitmap/snapshot PNG, tanpa `<DocumentReference>`, tanpa federasi model IFC, tanpa BCF API server/cloud sync, tanpa menulis balik ke berkas `.bcf`. Komentar impor disimpan sebagai data lokal (`project.artifacts["bcf-import"]`), bukan sebagai topik BCF baru di file.

**Audit trail review lokal** — rantai event hash deterministik untuk aksi review SELM (status/note sheet, impor BCF, komentar, resolve) di `project.artifacts["review-audit"]`; **bukan** CDE/cloud, **bukan** audit trail hukum, **bukan** tanda tangan digital/PKI, tanpa timestamp jam dinding (stempel konstan `1970-01-01T00:00:00`, urutan `seq`), tanpa identitas pengguna nyata (`author` string default `selm@local`).

Wajib tampil di UI + `BCF_IMPORT_HONESTY_NOTES` / `REVIEW_AUDIT_HONESTY_NOTES` (masing-masing 3 poin).

## 3. Spesifikasi impor BCF/komentar lite — `src/core/bcf-import.js`

### 3.1 Data + default

- `BCF_IMPORT_DEFAULTS` beku: `{ hashLen: 12, maxTopics: 200, maxComments: 500, maxBytes: 5_000_000, maxEntries: 1000, stamp: "1970-01-01T00:00:00" }`.
- `BCF_IMPORT_HONESTY_NOTES` (3 poin): hanya zip store-only `markup.bcf`/`viewpoint.bcfv` teks (tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC); komentar dibaca datar tanpa threading/status workflow BCF penuh; bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`.
- Bentuk topik impor: `{ guid, title, description, topicType, topicStatus, priority, author, date, comments: [{ guid, author, date, text }], viewpoint: { guid, fileName, present } | null, sourceFile }`.
- Disimpan di `project.artifacts["bcf-import"]` (array topik urut `guid`, tanpa file disk/clock).

### 3.2 Fungsi

- `readZipStore(bytes, opts = {})` → array `{ name, data: Uint8Array }` dari zip store-only (method 0); verifikasi EOCD + CRC32 tiap entri + ukuran; tolak `maxBytes`/`maxEntries`/zip terkompresi/rusak dengan error jelas (dilempar, ditangkap `validateBcfImport`/tool).
- `decodeXmlEntities(text)` → decode `&amp; &lt; &gt; &quot; &apos;` (dan `&#NN;`/`&#xHH;` dasar); dipakai parser lite.
- `parseBcfMarkup(xml, opts = {})` → `{ topic: { guid, title, description, topicType, topicStatus, priority, author, date, comments: [...] }, viewpoints: [{ guid, fileName, present }] }`; parser string lite tanpa dependensi: atribut `<Topic Guid=... TopicType=... TopicStatus=... Priority=...>`, elemen `<Title>`, `<Description>`, `<CreationAuthor>`, `<CreationDate>`, `<Comment Guid=...><Date>...<Author>...<Comment>...` di `<Comments>`, `<Viewpoints><Viewpoint Guid=...><Viewpoint>file</Viewpoint>`; urut komentar sesuai dokumen; invalid (tanpa `<Topic>`/`Guid`) → error.
- `importBcf(bytes, opts = {})` → `{ ok, topics, summary, issues }`; baca `bcf.version` (harus ada; isi versi dicatat), setiap `<guid>/markup.bcf` → topik (cari `<guid>/viewpoint.bcfv` untuk `present`), urut `guid`, batasi `maxTopics`/`maxComments` (sisa ditandai `truncated: true` di summary); `summary = { ok, topics, comments, viewpoints, entries, bytesLength, version, truncated, hash }`; `hash` 12 hex SHA-256 pure JS dari `stableStringify(topics)` (tanpa timestamp); `issues` kosong untuk input valid; input invalid → `{ ok: false, topics: [], summary: { ok: false, topics: 0, comments: 0, viewpoints: 0, entries: 0, bytesLength, hash: "000000000000" }, issues: [pesan] }` (tidak melempar untuk error format).
- `bcfImportSummary(topics, opts = {})` → ringkasan dari topik tersimpan (`{ ok, topics, comments, viewpoints, hash }`, hash sama definisi).
- `bcfImportToCSV(topics, opts = {})` → header `topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint`; satu baris per komentar (topik tanpa komentar tetap 1 baris dengan kolom komentar kosong); quoting aman; urut `guid` lalu komentar.
- `validateBcfImport(result, opts = {})` → `{ ok, issues[] }`: `guid` topik unik, tiap `comment.guid` unik dalam topik, `hash` 12 hex cocok `bcfImportSummary`, tidak ada `&amp;`/`<` mentah di teks ter-decode, `topics <= maxTopics`, `comments <= maxComments`.

### 3.3 Plumbing (increment 2)

- Tool: `selm.bcf.import` `{ bytesBase64, format?: "summary"|"csv" }` → impor + simpan artifact + append audit event (`bcf-import`), return `{ ok, summary, topics, validation, audit?, csv? }`; input invalid/format salah → `{ ok: false, error, issues? }`; `selm.bcf.imports` `{ format?: "summary"|"csv" }`; `selm.bcf.imports.clear`.
- API: `POST /api/bcf/import` body `{ bytesBase64 }` → 200 `{ ok:true, summary, topics, validation }`, body invalid → 400; `GET /api/bcf/imports` → 200 `{ ok, summary, topics, validation }`; `DELETE /api/bcf/imports` → 200 `{ ok:true, cleared, summary }`; `GET /api/export/bcf-import.csv` → 200 `text/csv; charset=utf-8` attachment `selm-bcf-import.csv`; `/api/state` tanpa payload mentah (hanya `bcfImports` ringkasan).
- UI: kartu `#m5-bcfimport` di tab Basis dekat `#m5-bcf` — input file `#bcfimport-file` (`.bcf`), tombol `#btn-bcf-import`, `#bcfimport-summary`, `#bcfimport-list`, `#link-bcfimport-csv` (`/api/export/bcf-import.csv`), `#bcfimport-honesty` 3 catatan jujur, `#bcfimport-meta`; `loadBcfImportCard`.

### 3.4 Tes `tests/bcf-import.test.js` 5/5 (root 241 → 246/246)

1. `BCF_IMPORT_DEFAULTS` beku + `BCF_IMPORT_HONESTY_NOTES` 3 poin; `readZipStore` membaca zip store-only buatan `bcfFromDesign`/`zipStore`, CRC32 cocok, menolak byte bukan zip dan zip terkompresi.
2. Round-trip export→import: `bcfFromDesign(design, { source: "clashes" })` demo house → `importBcf(bytes)` topik == `bcfSummary.topics`, tiap topik punya `guid` `8-4-4-4-12`, `viewpoint.present === true`, `hash` 12 hex; determinisme dua panggilan + dua proses segar.
3. Komentar + viewpoint: `markup.bcf` dengan 2 `<Comment>` (termasuk entity `&amp;`/`&lt;` dan kutip) → ter-decode benar, `comments.length === 2`, `viewpoints` 1, `validateBcfImport` ok; `maxComments: 1` → `truncated: true` dan 1 komentar.
4. `bcfImportToCSV`: header persis, baris per komentar + topik tanpa komentar, quoting aman (`Judul, "kutip"`), determinisme urutan; `bcfImportSummary` hash 12 hex.
5. Edge/validasi + wiring (diperluas increment 2): input invalid (`not a zip`, tanpa `bcf.version`, `<Topic>` tanpa `Guid`) → `ok:false` dengan `issues`; `validateBcfImport` menangkap hash/guid duplikat/teks mentah; marker UI `#m5-bcfimport`/`#bcfimport-list`/`#btn-bcf-import`/`#link-bcfimport-csv`/`#bcfimport-honesty`, tool `selm.bcf.import`/`selm.bcf.imports`/`selm.bcf.imports.clear`, API `POST/GET/DELETE /api/bcf/import(s)` + CSV, runtime `project.artifacts["bcf-import"]`, HTTP probe 200/400 + `/api/state` tanpa payload mentah.

## 4. Spesifikasi audit trail review lokal — `src/core/review-audit.js`

### 4.1 Data + default

- `REVIEW_AUDIT_DEFAULTS` beku: `{ hashLen: 12, maxEvents: 1000, stamp: "1970-01-01T00:00:00", author: "selm@local", genesis: "000000000000" }`.
- `REVIEW_AUDIT_HONESTY_NOTES` (3 poin): audit trail lokal deterministik, bukan CDE/cloud/audit trail hukum; hanya mencatat aksi review SELM (status/note sheet, impor BCF, komentar, resolve) tanpa identitas pengguna nyata; tanpa timestamp jam dinding/tanda tangan digital (stempel konstan + urutan `seq`, `author` string).
- Bentuk event: `{ seq, id, kind, target, author, note, stamp, hashPrev, hash }`; `kind` ∈ `["sheet-status", "sheet-note", "bcf-import", "comment", "resolve"]`; `target` string (mis. `A-101` atau guid topik); `note` string (boleh kosong); `id` = `aud_0001`…; `hashPrev` = hash event sebelumnya (`genesis` untuk seq 1); `hash` 12 hex SHA-256 pure JS dari `stableStringify({ seq, id, kind, target, author, note, stamp, hashPrev })`.
- Disimpan di `project.artifacts["review-audit"]` (array urut `seq`, tanpa file disk/clock).

### 4.2 Fungsi

- `normalizeAuditEvents(events, opts = {})` → array event tervalidasi/terurut `seq`; event tanpa `seq`/invalid dilempar; default `stamp`/`author` dari opts/`REVIEW_AUDIT_DEFAULTS`.
- `appendAuditEvent(events, event, opts = {})` → salinan array + event baru `seq = events.length + 1`, `id = "aud_" + pad4(seq)`, `hashPrev` = hash event terakhir atau `genesis`, `hash` dihitung ulang; tidak memutasi input; `kind` invalid/`target` kosong dilempar; melebihi `maxEvents` dilempar.
- `auditSummary(events, opts = {})` → `{ ok, events, kinds: { [kind]: n }, firstSeq, lastSeq, hash, chainOk }`; `hash` 12 hex SHA-256 dari `stableStringify(events)` (atau hash event terakhir? gunakan hash rantai terakhir; `chainOk` hasil verifikasi ulang); kosong → `events 0`, `hash = genesis` (`000000000000`).
- `auditToCSV(events, opts = {})` → header `seq,id,kind,target,author,note,hash_prev,hash`; satu baris per event; quoting aman.
- `validateReviewAudit(events, opts = {})` → `{ ok, issues[] }`: `seq` berurutan 1..n, `id` `aud_0001`…, `kind` dikenal, `target` non-kosong, `hashPrev` == hash sebelumnya (`genesis` di seq 1), `hash` cocok recompute 12 hex, jumlah ≤ `maxEvents`, `stamp` konsisten.

### 4.3 Plumbing (increment 4)

- Hook `POST /api/sheets/review` (dan tool review yang ada): setiap perubahan `status`/`note` menambah event `sheet-status`/`sheet-note` ke `project.artifacts["review-audit"]` (tidak mengubah `project.sheetReview`); impor BCF (`selm.bcf.import`/`POST /api/bcf/import`) menambah event `bcf-import` per topik/komentar (maks 1 event per topik + 1 per komentar, dibatasi `maxEvents`).
- Tool: `selm.review.audit` `{ format?: "summary"|"csv" }`; `selm.review.audit.clear` (hapus artifact).
- API: `GET /api/review/audit` → 200 `{ ok, summary, events, validation }`; `GET /api/export/review-audit.csv` → 200 `text/csv; charset=utf-8` attachment `selm-review-audit.csv`; `DELETE /api/review/audit` → 200 `{ ok:true, cleared, summary }`; `/api/state` tanpa payload mentah (hanya `reviewAudit` ringkasan).
- UI: kartu `#m5-reviewaudit` di tab Basis dekat `#m5-review`/`#m5-bcfimport` — `#reviewaudit-summary`, `#reviewaudit-list`, `#btn-reviewaudit-refresh`, `#link-reviewaudit-csv` (`/api/export/review-audit.csv`), `#reviewaudit-honesty` 3 catatan jujur; `loadReviewAuditCard`.
- Tes `tests/review-audit.test.js` 5/5 (root 246 → **251/251**): (1) defaults/honesty/normalize + append; (2) hash chain + determinisme lintas proses + genesis; (3) `validateReviewAudit` menangkap seq/hashPrev/hash rusak/maxEvents; (4) CSV header + quoting + summary kinds; (5) wiring marker UI/app/core + tool/API + hook review/BCF + HTTP probe 200/400 + `/api/state` tanpa payload mentah.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 1:** `src/core/bcf-import.js` + `tests/bcf-import.test.js` 5/5 (root 241 → 246/246); docs spec §7 bukti; CHANGELOG.
2. **Increment 2:** plumbing impor BCF (tool `selm.bcf.import/imports/imports.clear`, API `/api/bcf/import` + `/api/bcf/imports` + `/api/export/bcf-import.csv`, UI `#m5-bcfimport` + perluas tes ke-5 jadi wiring); root tetap 246/246.
3. **Increment 3:** `src/core/review-audit.js` + `tests/review-audit.test.js` 5/5 (root 246 → 251/251); docs spec §7 bukti; CHANGELOG.
4. **Increment 4:** plumbing audit trail (hook review + BCF import, tool `selm.review.audit/clear`, API `/api/review/audit` + CSV, UI `#m5-reviewaudit` + perluas tes ke-5 jadi wiring); root tetap 251/251.
5. **Increment 5:** bump versi 1.42.0 + docs rilis + rilis `v1.42.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (mengikuti proses rilis berlaku; boleh dipecah 5a bump/docs dan 5b rilis).

## 6. Kriteria penerimaan

- [ ] Root `npm test` **251/251** (10 tes baru: 5 BCF import + 5 audit trail); `deterministic/npm test` tetap 62/62; cargo 17/17; `deterministic/scripts/verify.sh` `VERIFY_OK`.
- [ ] Angka acuan terukur di §7: impor round-trip `bcfFromDesign` demo house (topics/comments/viewpoints/entries/bytes/hash + CSV bytes/sha256), audit demo (events/kinds/hash/chainOk + CSV bytes/sha256), kasus invalid.
- [ ] Mode/perilaku lain tidak berubah (BCF export lama, sheet review, viewpoint/measure, schedule/IDS v1.41 tetap; `project.sheetReview` tetap kompatibel).
- [ ] Bump 1.42.0 + `docs/release-notes/v1.42.0.md` + rilis `v1.42.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip.
- [ ] Jujur di UI + docs: impor BCF lite store-only tanpa bitmap/DocumentReference/federasi IFC/BCF API; komentar datar; audit trail lokal deterministik bukan CDE/hukum/tanda tangan digital.

## 7. Bukti implementasi

### Increment 1 — `src/core/bcf-import.js` + `tests/bcf-import.test.js` 5/5 (2027-01-01, builder HOME-5)

- File: `src/core/bcf-import.js` mengekspor `BCF_IMPORT_DEFAULTS` (beku), `BCF_IMPORT_HONESTY_NOTES` (3 poin), `readZipStore`, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf`, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`; pure JS tanpa dependensi baru (hash 12 hex via `sha256Hex`/`stableStringify` dari `ids-lite.js`, CRC32 internal).
- Tes: `node --test tests/bcf-import.test.js` **5/5 pass** (12,6 dtk): defaults/honesty/`readZipStore` (tolak non-zip, terkompresi, CRC rusak, terpotong, `maxBytes`, `maxEntries`), round-trip `bcfFromDesign(design, { source: "clashes" })` demo house → 31 topik == `bcfSummary.topics`, guid `8-4-4-4-12`, `viewpoint.present === true`, hash 12 hex, determinisme dua panggilan + dua proses segar (`spawnSync`), komentar/entity (`&amp;`/`&lt;`/`&quot;`) + `maxComments: 1` → `truncated: true` + 1 komentar, CSV header persis + baris per komentar/topik tanpa komentar + quoting aman + urutan deterministik, edge invalid (`not a zip`, tanpa `bcf.version`, `<Topic>` tanpa `Guid`, folder mismatch, terkompresi, `maxBytes`) → `ok:false` + `issues`, `validateBcfImport` menangkap hash salah/format hash/guid topik duplikat/comment guid duplikat/`&amp;` mentah/tag `<Topic>` mentah/`maxTopics`/`maxComments`.
- Angka acuan demo house (`w 10000 d 8000 bedrooms 2 bathrooms 1`, `selm.clash.check`, `source: "clashes"`): summary `{ ok:true, topics:31, comments:0, viewpoints:31, entries:63, bytesLength:53654, version:"2.1", truncated:false, hash:"1a971467aec3" }`; CSV 3.053 B / 32 baris / sha256 12 hex `3382560a2773`; `validateBcfImport(res)` `{ ok:true, issues:[] }`.
- Kasus invalid: `importBcf(Buffer.from("not a zip"))` → `{ ok:false, topics:[], summary:{ ok:false, topics:0, comments:0, viewpoints:0, entries:0, bytesLength:9, hash:"000000000000" }, issues:["not a zip: archive too short"] }`.
- Root `npm test` **246/246 pass** (143,2 dtk; sebelumnya 241/241; 5 tes baru `tests/bcf-import.test.js`); tidak ada tes lama diubah. Belum ada plumbing tool/API/UI (increment 2).

### Increment 2 — plumbing impor BCF: tool/API/UI `#m5-bcfimport` + wiring tes ke-5 (2027-01-01, builder HOME-5)

- Tool (`src/agent/tools.js`): `selm.bcf.import` `{ bytesBase64, format?: "summary"|"csv", maxTopics?, maxComments? }` → decode base64 → `importBcf` → `validateBcfImport` → simpan `project.artifacts["bcf-import"]`; return `{ ok, format, summary, topics, validation, defaults, honestyNotes, csv? }`; format salah / `bytesBase64` kosong / input invalid → `{ ok:false, error, issues?, summary? }` tanpa menimpa artifact. `selm.bcf.imports` `{ format?: "summary"|"csv" }` → ringkasan + topik + validasi (hash 12 hex) atau CSV; `selm.bcf.imports.clear` → `{ ok:true, cleared, topics:[], summary }`.
- Runtime (`src/agent/runtime.js`): `bcfImports()`, `setBcfImports(topics)`, `clearBcfImports()`.
- API (`src/web/server.js`): `POST /api/bcf/import` body `{ bytesBase64 }` (limit body 8 MB; JSON rusak/kosong → 400; input invalid → 400 `{ ok:false, error, issues, summary }`) → 200 `{ ok:true, summary, topics, validation }`; `GET /api/bcf/imports` → 200 `{ ok, summary, topics, validation }`; `DELETE /api/bcf/imports` → 200 `{ ok:true, cleared, summary }`; `GET /api/export/bcf-import.csv` → 200 `text/csv; charset=utf-8` attachment `selm-bcf-import.csv`; `/api/state` menghapus artifact `bcf-import` dan hanya mengirim `bcfImports` ringkasan (`{ ok, topics, comments, viewpoints, hash }`, tanpa `sourceFile`/payload mentah).
- UI (`src/web/public/index.html` + `src/web/public/app.js`): kartu `#m5-bcfimport` di tab Basis tepat setelah `#m5-bcf` — `#bcfimport-file` (`.bcf`), `#btn-bcf-import` (baca file → base64 → POST → muat ulang kartu), `#btn-bcf-import-clear`, `#bcfimport-summary`, `#bcfimport-list`, `#link-bcfimport-csv` (`/api/export/bcf-import.csv`), `#bcfimport-honesty` 3 catatan jujur, `#bcfimport-meta`; fungsi `loadBcfImportCard`, `importBcfFile`, `clearBcfImports`; inisialisasi `loadBcfImportCard(false)`; teks kartu `#m5-bcf` lama diperbarui menunjuk kartu impor.
- Tes: `tests/bcf-import.test.js` tetap 5 tes; tes ke-5 diperluas wiring — marker UI `#m5-bcfimport`/`#bcfimport-file`/`#btn-bcf-import`/`#btn-bcf-import-clear`/`#bcfimport-summary`/`#bcfimport-list`/`#link-bcfimport-csv`/`#bcfimport-honesty`/`#bcfimport-meta` + catatan jujur, `loadBcfImportCard`/`importBcfFile`/`clearBcfImports` di `app.js`, runtime tool `selm.bcf.import` (summary/csv/invalid format/invalid bytes/kosong), `selm.bcf.imports` (summary/csv/invalid), `selm.bcf.imports.clear`, HTTP probe `POST /api/bcf/import` 200/400 (invalid bytes, JSON rusak, body kosong), `GET /api/bcf/imports`, `DELETE /api/bcf/imports` (cleared 31 lalu 0), CSV 32 baris exact `bcfImportToCSV`, `/api/state` tanpa payload mentah + `bcfImports.hash == 1a971467aec3`, route `/core/bcf-import.js` 200.
- Verifikasi: `node --test tests/bcf-import.test.js` **5/5 pass** (17,4 dtk); root `npm test` **246/246 pass** (123,1 dtk; tidak ada tes lama diubah). Jujur: UI diverifikasi lewat wiring file + runtime/HTTP probe, bukan e2e browser headless; belum ada audit trail (increment 3–4).
- **Verifikasi reviewer HOME-6 (PR #104 merge bc6c3b5, increment 1 core BCF import)**: dicek di worktree terpisah — src/core/bcf-import.js 403 baris, 9 export sesuai spec, tanpa node:crypto/Math.random/new Date/Date.now; tests/bcf-import.test.js **5/5 pass** (13,1 dtk); probe importBcf(Buffer.from("not a zip")) → ok:false issues ["not a zip: archive too short"] summary hash 000000000000 (cocok spec); root npm test **246/246 pass** (132,6 dtk). Status spec dikoreksi dari "spec siap implementasi" ke "increment 1 implemented". Tidak ada temuan.
- **Verifikasi reviewer HOME-6 (PR #105 merge b16a891, increment 2 plumbing impor BCF)**: dicek di worktree terpisah — diff 9 file (+379/−4: runtime.js +15, tools.js +66, app.js +62, index.html +20, server.js +47, tests/bcf-import.test.js +154, spec/CHANGELOG); tests/bcf-import.test.js **5/5 pass**; root npm test **246/246 pass** (136,3 dtk); 9 marker UI #m5-bcfimport/#bcfimport-file/#btn-bcf-import/#btn-bcf-import-clear/#bcfimport-summary/#bcfimport-list/#link-bcfimport-csv/#bcfimport-honesty/#bcfimport-meta ada; probe server root nyata dengan BCF valid dari examples/house-2br.selm (74.405 B): POST /api/bcf/import 200 (43 topik/43 viewpoint/87 entri hash 14372fbe0866), POST invalid 400 (not a zip: archive too short), GET /api/bcf/imports 200 19.619 B, GET /api/export/bcf-import.csv 200 4.227 B header topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint, DELETE /api/bcf/imports 200 cleared 43, /api/state tanpa artifact bcf-import + bcfImports ringkasan. Catatan: temuan minor summary.version (isi mentah bcf.version) sudah tercatat run paralel §89 non-blocking. Tidak ada temuan baru.
- **Verifikasi reviewer HOME-6 (PR #106 merge 1841578, increment 3 audit trail core)**: dicek di worktree terpisah — src/core/review-audit.js 199 baris, 8 export sesuai spec (REVIEW_AUDIT_DEFAULTS, REVIEW_AUDIT_KINDS, REVIEW_AUDIT_HONESTY_NOTES, normalizeAuditEvents, appendAuditEvent, validateReviewAudit, auditSummary, auditToCSV), tanpa node:crypto/Math.random/new Date/Date.now; tests/review-audit.test.js **5/5 pass** (1,2 dtk); angka acuan 5 event direproduksi persis — hash rantai 5289bbd31d63 → 5d2cbbf28bf1 → b3fb5ca78338 → 7da6429d5485 → 6bca09005504, summary hash 6bca09005504 chainOk true, CSV 473 B / 6 baris sha256 9be2177055e6, validate ok; root npm test **251/251 pass** (97,9 dtk). Tidak ada temuan.

### Increment 3 — core audit trail review lokal: `src/core/review-audit.js` + `tests/review-audit.test.js` 5/5 (2027-01-01, builder HOME-5)

- File: `src/core/review-audit.js` mengekspor `REVIEW_AUDIT_DEFAULTS` (beku), `REVIEW_AUDIT_KINDS`, `REVIEW_AUDIT_HONESTY_NOTES` (3 poin), `normalizeAuditEvents`, `appendAuditEvent`, `auditSummary`, `auditToCSV`, `validateReviewAudit`; pure JS tanpa dependensi baru (hash 12 hex via `sha256Hex`/`stableStringify` dari `ids-lite.js`, tanpa clock/acak).
- Bentuk event: `{ seq, id, kind, target, author, note, stamp, hashPrev, hash }`; `kind` ∈ `sheet-status|sheet-note|bcf-import|comment|resolve`; `id` = `aud_0001`…; `hashPrev` = hash event sebelumnya (`genesis` `000000000000` untuk seq 1); `hash` = 12 hex SHA-256 `stableStringify({ seq, id, kind, target, author, note, stamp, hashPrev })`; default `author` `selm@local`, `stamp` `1970-01-01T00:00:00`, `maxEvents` 1000; opsi `hashLen`/`genesis`/`maxEvents`/`author`/`stamp`.
- Fungsi: `normalizeAuditEvents` (urut `seq`, default author/stamp/note, id kanonik `aud_NNNN`, hash chain dihitung ulang; tanpa seq/kind invalid/target kosong/seq duplikat → throw), `appendAuditEvent` (salinan array + event baru `seq = events.length + 1`, tidak memutasi input; kind invalid/target kosong/melebihi `maxEvents` → throw), `auditSummary` (`{ ok, events, kinds (5 kind selalu ada, 0 default), firstSeq, lastSeq, hash (hash rantai terakhir; kosong = genesis), chainOk }`), `auditToCSV` (header `seq,id,kind,target,author,note,hash_prev,hash`, urut seq, quoting aman), `validateReviewAudit` (seq 1..n berurutan, id `aud_NNNN`, kind dikenal, target/author/stamp non-kosong, hashPrev == hash sebelumnya, hash cocok recompute + format `hashLen` hex, stamp konsisten, jumlah ≤ `maxEvents`).
- Tes: `node --test tests/review-audit.test.js` **5/5 pass** (1,5 dtk): defaults/honesty/normalize+append tanpa mutasi, hash chain + genesis + determinisme lintas proses (`spawnSync`), validate tangkap seq/id/kind/target/hashPrev/hash/stamp rusak + maxEvents + opsi hashLen, CSV header/quoting/urut + summary kinds, edge opts `hashLen`/`genesis`/`maxEvents` boundary + summary chain rusak.
- Angka acuan demo 5 event (`sheet-status A-101 agreed`, `sheet-note A-101 cek ulang`, `bcf-import guid impor 1 topik`, `comment guid balas`, `resolve A-102 cleared`): hash rantai `5289bbd31d63` → `5d2cbbf28bf1` → `b3fb5ca78338` → `7da6429d5485` → `6bca09005504`; summary `{ ok:true, events:5, kinds:{ "sheet-status":1, "sheet-note":1, "bcf-import":1, "comment":1, "resolve":1 }, firstSeq:1, lastSeq:5, hash:"6bca09005504", chainOk:true }`; CSV 473 B / 6 baris / sha256 12 hex `9be2177055e6`; `validateReviewAudit(events)` `{ ok:true, issues:[] }`; kosong summary hash `000000000000`.
- Root `npm test` **251/251 pass** (128,4 dtk; sebelumnya 246/246; 5 tes baru `tests/review-audit.test.js`); tidak ada tes lama diubah. Belum ada plumbing audit (increment 4).
