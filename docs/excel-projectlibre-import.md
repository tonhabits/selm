# Excel / ProjectLibre / MS Project Import — Spesifikasi & Bukti

Status: **diimplementasikan (1.15.0)** — gap #12 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10. Implementasi: `src/core/schedule-import.js`, tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme di tab Programme; test `tests/schedule-import.test.js` 5/5.
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `17bc64c`.

## 1. Kondisi saat ini (terukur)

- Repo ini **tanpa dependency npm** (`package.json` tanpa `dependencies`) — impor harus murni JS stdlib (`node:zlib` boleh, `node:fs`/`node:path` untuk route). Jangan menambah dependency.
- Ekspor yang sudah ada: `GET /api/schedule` (JSON), `GET /api/export/*` (CSV), `GET /api/design`. **Belum ada impor** dari luar.
- Struktur jadwal (`src/core/schedule.js` → `buildSchedule`): `schedule = { startDate, durationDays, endDate, phases, elements[], totalCost, ... }`; tiap activity: `{ id, type, name, material, layer, phase, startDay, endDay, volumeM3, costBasisM3, cost }`. `startDay`/`endDay` adalah hari integer 0..`durationDays` dengan `endDay` **eksklusif** (`0 <= startDay < endDay <= durationDays`, sama seperti `buildSchedule` dan clamp override `startDay 0..durationDays-1`, `endDay startDay+1..durationDays`); `startDate` default `2026-01-05`, `durationDays` default 120, `endDate = startDate + durationDays`.
- Override yang sudah ada di runtime (`src/agent/runtime.js`): `project.scheduleOverrides[id] = { startDay, endDay }` (di-clamp 0..durationDays di `rebuildSchedule`) dan `project.evmOverrides[id] = { progress, actualCost }` (0..1, dipakai EVM `src/core/earned-value.js`). Tool terkait: `selm.schedule.update`, `selm.element.update`. **Impor harus menulis lewat dua override ini**, bukan membuat jalur data baru.
- Pola fitur tetangga (ikuti persis): modul murni `src/core/<x>.js`, tool `selm.<x>.*` di `src/agent/tools.js`, route di `src/web/server.js`, tes `tests/<x>.test.js` (node:test).

## 2. Ruang lingkup (3 format, satu jalur)

Semua format masuk ke satu fungsi normalisasi `parseImport(kind, content)` → daftar baris kegiatan `{ key, name, start, finish, durationDays, cost, percentComplete }`, lalu satu fungsi penerap `applyImport(runtime|schedule, rows, opts)`.

| `kind` | Isi | Cara baca |
| --- | --- | --- |
| `mspdi-xml` | XML ProjectLibre / MS Project (MSPDI, tag `Task`) | regex-tag reader murni JS: ambil blok `<Task>…</Task>`, di dalamnya `<UID>`, `<Name>`, `<Start>`, `<Finish>`, `<Cost>`, `<PercentComplete>`; abaikan `<Summary>`=1 dan task tanpa `<Name>`; abaikan deklarasi namespace |
| `csv` | CSV/TSV hasil ekspor siapa pun | header deteksi: `name`/`task name`/`nama`, `start`/`mulai`, `finish`/`end`/`selesai`, `cost`/`harga`/`biaya`, `percentcomplete`/`progress`/`progres`; pemisah `,` atau `;` atau tab; kutip `"` didukung |
| `xlsx` | `.xlsx` (base64 atau buffer) | **sheet pertama saja**: ZIP reader minimal (local file header, method 0 stored **dan** 8 deflate via `zlib.inflateRawSync`), ambil `xl/worksheets/sheet1.xml` + `xl/sharedStrings.xml`, baca nilai cache `<v>` dan string `t="s"` → `inlineStr`; tidak ada evaluasi formula |

Batasan jujur yang **wajib** ditulis di UI dan di output impor:
- XLSX: hanya sheet pertama, hanya nilai cache (file yang belum pernah dibuka Excel bisa kosong), tanpa formula, tanpa `.xls` lama, tanpa `.ods`.
- MSPDI: hanya `Task` (bukan resource assignment/WBS/calendar), durasi dihitung dalam **hari kalender**, tanggal dibaca naif (tanpa zona waktu), `<PredecessorsLink>` tidak dipakai (tidak ada penjadwalan ulang CPM).
- Impor **tidak** mengubah geometri, material, atau volume; hanya tanggal kegiatan + biaya + progres.
- Biaya yang diimpor adalah **biaya rencana** dari file; `totalCost` SELM tetap dihitung dari rate material — impor masuk lewat `cost` per activity bila cocok, dan tidak mengubah `rates`.

## 3. Konversi tanggal → hari (deterministik)

- `projectStart = schedule.startDate` (string `YYYY-MM-DD`).
- `dayOf(dateStr) = floor((Date.UTC(Y,M-1,D) − Date.UTC(startY,startM-1,startD)) / 86400000)`, dengan `Y-M-D` diambil dari 10 karakter pertama `<Start>`/`<Finish>` (jam diabaikan).
- `startDay = max(0, dayOf(start))`, `endDay = max(startDay + 1, dayOf(finish) + 1)` — tanggal `<Finish>` adalah hari terakhir inklusif, sedangkan `endDay` SELM eksklusif (`endDay > d` berarti masih berjalan pada hari `d`), jadi harus `+1`.
- `durationDays = endDay − startDay` (minimal 1) — dengan contoh §6: 5 / 15 / 20 hari.
- Baris tanpa `start` atau `finish` valid → **dilewati** (`skipped`), tidak menebak.
- Bila `max(endDay)` lebih besar dari `schedule.durationDays`, `opts.extendDuration` (default `true`) menaikkan `durationDays` ke `max(endDay)` (karena clamp `endDay <= durationDays`) sehingga override tidak ter-clamp; ini ditampilkan di laporan (`extendedDuration: { from, to }`).

## 4. Pencocokan ke activity (`applyImport`)

Urutan pencocokan per baris:
1. `key` (kolom `id`/`uid`/`key` di file) sama persis dengan `element.id` di `schedule.elements` → **match**.
2. else `name` sama dengan `element.name` setelah `String(x).trim().toLowerCase()` → **match** (ambil match pertama yang belum terpakai).
3. else → **added** (activity sintetis `{ id: "ext_" + (n), type: "external", name, phase: opts.defaultPhase || "fitout", startDay, endDay, cost }` ditambahkan ke `project.externalActivities[]` supaya ikut tampil di Programme; overrides tidak ditulis untuk baris added).

Untuk setiap **match**, tulis:
- `scheduleOverrides[id] = { startDay, endDay }` (clamp ke `0..durationDays`).
- `evmOverrides[id] = { ...(existing), progress: Number(percentComplete)/100 }` bila `percentComplete` ada di file (0..100 → 0..1, clamp).
- `cost` dari file **tidak** menimpa `element.cost` (cost dihitung dari rate) — nilainya hanya dilaporkan di `report.costDelta = sum(file.cost) − sum(matched cost)` dengan tanda.

Output `report` wajib: `{ kind, rows, matched, added, skipped, extendedDuration, costDelta, activities: [{ key, name, status: "matched"|"added"|"skipped", id?, startDay?, endDay?, progress?, reason? }] }`.

## 5. Tool + API + UI

- Tool baru:
  - `selm.schedule.import` — args `{ kind, content (string; untuk xlsx base64), dryRun?: boolean, extendDuration?: boolean }` → `{ ok, report, schedule }`; `dryRun` hanya mengembalikan report, tanpa menulis override.
  - `selm.schedule.export-template` — mengembalikan CSV contoh (header `id,name,start,finish,cost,percentcomplete`) dari 5 activity pertama, dipakai untuk "download template".
- API (`src/web/server.js`):
  - `POST /api/schedule/import` — body JSON `{ kind, content, dryRun? }`; 200 `{ ok: true, report }`; 400 untuk `kind` tidak dikenal, body kosong, atau XML/CSV tanpa satu pun task valid (`{ ok: false, error }`).
  - `GET /api/schedule/import/template` — CSV dengan `Content-Disposition: attachment; filename="selm-schedule-template.csv"`.
  - **Batas ukuran**: tolak body > 2 MB (`413`).
- UI (tab **Programme**, mengikuti gaya panel share/review): bagian "Import programme" dengan `<select id="import-kind">` (XML ProjectLibre / CSV / XLSX), `<input type="file" id="import-file" accept=".xml,.csv,.tsv,.xlsx">`, checkbox "Dry run", tombol **Import** (`#btn-import-schedule`) + tombol **Template CSV**; hasil impor ditampilkan di `#import-report` sebagai tabel ringkas (nama, status, start–end, progres) + catatan kejujuran batasan XLSX/MSPDI.

## 6. Contoh terverifikasi reviewer (uji acuan, angka wajib cocok)

`startDate` proyek = `2026-01-05`, `durationDays` = 120.

XML MSPDI (3 task, semua `Summary` = 0):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<Project xmlns="http://schemas.microsoft.com/project">
  <Nodes><Task><UID>1</UID><Name>Site clearance</Name><Start>2026-01-05T08:00:00</Start><Finish>2026-01-09T17:00:00</Finish><Cost>5000000</Cost><PercentComplete>100</PercentComplete><Summary>0</Summary></Task></Nodes>
  <Nodes><Task><UID>2</UID><Name>Foundations</Name><Start>2026-01-10T08:00:00</Start><Finish>2026-01-24T17:00:00</Finish><Cost>25000000</Cost><PercentComplete>40</PercentComplete><Summary>0</Summary></Task></Nodes>
  <Nodes><Task><UID>3</UID><Name>Steel frame</Name><Start>2026-01-25T08:00:00</Start><Finish>2026-02-13T17:00:00</Finish><Cost>60000000</Cost><PercentComplete>0</PercentComplete><Summary>0</Summary></Task></Nodes>
</Project>
```

Hasil yang harus keluar (dihitung reviewer, selisih hari kalender murni):

| Name | startDay | endDay | durationDays | progress | cost |
| --- | ---: | ---: | ---: | ---: | ---: |
| Site clearance | 0 | 5 | 5 | 1.0 | 5.000.000 |
| Foundations | 5 | 20 | 15 | 0.4 | 25.000.000 |
| Steel frame | 20 | 40 | 20 | 0.0 | 60.000.000 |

- `rows = 3`, `sum(file.cost) = 90.000.000`.
- CSV setara (header `id,name,start,finish,cost,percentcomplete`) harus menghasilkan `report` identik.
- XLSX setara (sheet1 dengan header `name,start,finish,cost` + 1 baris `Site clearance,2026-01-05,2026-01-09,5000000`) → `rows = 1`, `startDay 0`, `endDay 5`.
- `kind = "xml-msoffice"` (tidak dikenal) → error 400 + `{ ok: false }`; XML tanpa `<Task>` → 400.
- `dryRun: true` → `report.matched > 0` tapi `scheduleOverrides` tidak berubah (dibuktikan dengan membandingkan `/api/schedule` sebelum/sesudah).

## 7. Tes yang diminta (`tests/schedule-import.test.js`, 5 tes)

1. `parseImport("mspdi-xml")` atas contoh §6 → 3 baris dengan startDay/endDay/progress persis tabel.
2. `parseImport("csv")` atas CSV setara → report identik dengan (1).
3. `buildZip` stored di tes + `parseImport("xlsx")` → 1 baris `Site clearance` startDay 0 endDay 5.
4. `applyImport` menulis `scheduleOverrides`/`evmOverrides` untuk activity cocok dan **tidak** mengubah `element.cost`; `costDelta` = 90.000.000 − Σ cost activity cocok.
5. `POST /api/schedule/import` lewat server tes: `kind` salah → ok:false, dry run tidak mengubah state, template CSV punya header `id,name,start,finish,cost,percentcomplete`.

## 8. Kriteria penerimaan

- [x] root `npm test` naik dari 95 → **100/100** (5 tes baru) dan tetap hijau. (Angka "85 → 90/90" disinkronkan reviewer 2026-12-29 setelah PR #21/#23.)
- [x] deterministic `npm test` 56/56, `cargo test --workspace --offline` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- [x] Tanpa dependency baru di `package.json`.
- [x] Impor menulis hanya lewat `scheduleOverrides` + `evmOverrides` (+ `externalActivities` untuk baris added); `/api/state` tetap konsisten (`totalCost` tidak berubah karena impor kecuali activity baru).
- [x] Angka contoh §6 cocok (diuji di tes + dilaporkan di CHANGELOG).
- [x] Docs: entri `CHANGELOG.md` root (+ deterministic bila relevan), `docs/roadmap.md` gap #12 → ✅, baris #12 di `docs/replace-all-matrix.md`, versi/dokumentasi rilis sesuai aturan owner 2026-12-29 16:05 UTC.

## 9. Bukti implementasi (1.15.0)

- **Modul** `src/core/schedule-import.js` (murni JS stdlib, tanpa dependency baru; hanya `node:zlib` untuk XLSX deflate): `parseImport(kind, content, { startDate })`, `applyImport(target, rows, { kind, dryRun, extendDuration, defaultPhase })`, `scheduleTemplateCSV(schedule, limit)`.
- **Format**: `mspdi-xml` (regex blok `<Task>`, ambil `UID`/`Name`/`Start`/`Finish`/`Cost`/`PercentComplete`; `Summary=1` dan task tanpa `Name` diabaikan), `csv` (delimiter `,`/`;`/tab, kutip `"` + `""`, alias header `id/uid/key`, `name/task name/nama`, `start/mulai`, `finish/end/selesai`, `cost/harga/biaya`, `percentcomplete/progress/progres`), `xlsx` (ZIP reader EOCD + central directory, method 0 stored + method 8 `inflateRawSync`, `xl/worksheets/sheet1.xml` + `xl/sharedStrings.xml`, nilai cache `<v>` + `t="s"` + `inlineStr`; base64 atau Buffer).
- **Konversi tanggal** (`startDate` proyek default `2026-01-05`): `startDay = max(0, dayOf(start))`, `endDay = max(startDay + 1, dayOf(finish) + 1)` (endDay eksklusif, tanggal finish inklusif), `durationDays = endDay − startDay`. Contoh §6: Site clearance 0–5 (5 hari), Foundations 5–20 (15 hari), Steel frame 20–40 (20 hari); progress 1 / 0.4 / 0; cost 5 jt / 25 jt / 60 jt; total 90 jt.
- **applyImport**: cocok via `key` → `name` (case-insensitive, trim) → else `added` (`ext_N` di `project.externalActivities[]`, phase `defaultPhase || "fitout"`); matched menulis `scheduleOverrides[id] = { startDay, endDay }` (clamp `0..durationDays`) dan `evmOverrides[id].progress = percentComplete/100` (clamp 0..1); `element.cost` tidak berubah; `costDelta = sum(file.cost) − sum(matched cost)`; `extendDuration` (default true) menaikkan `durationDays` ke `max(endDay)` dan melaporkan `extendedDuration { from, to }`; `dryRun` hanya report tanpa menulis override/external/duration; baris tanpa tanggal valid → `skipped` dengan alasan.
- **Tool/API/UI**: `selm.schedule.import` → `{ ok, report, schedule }`; `selm.schedule.export-template` → CSV template; `POST /api/schedule/import` 200 `{ ok, report }` / 400 kind tidak dikenal, body kosong, XML/CSV tanpa task valid / 413 body > 2 MB; `GET /api/schedule/import/template` attachment `selm-schedule-template.csv`; `/api/state` memuat `externalActivities`; panel **Import programme** di tab Programme (`#import-kind`, `#import-file`, `#import-dry-run`, `#btn-import-schedule`, `#btn-import-template`, `#import-report`) + catatan kejujuran batasan XLSX/MSPDI.
- **Test**: `tests/schedule-import.test.js` 5/5 (mspdi-xml contoh §6; csv setara + report identik; xlsx stored+deflate+inlineStr; applyImport override + cost tetap + costDelta; web API 400/dry run/template/markup). Root `npm test` **100/100**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: XLSX hanya sheet pertama + nilai cache (file belum pernah dibuka Excel bisa kosong), tanpa formula, tanpa `.xls` lama, tanpa `.ods`; MSPDI hanya `Task` (bukan resource assignment/WBS/calendar), durasi hari kalender, tanggal naif tanpa zona waktu, `<PredecessorsLink>` tidak dipakai (tanpa penjadwalan ulang CPM); impor tidak mengubah geometri/material/volume; biaya file hanya dilaporkan di `costDelta`, `totalCost` tetap dari rate material.
