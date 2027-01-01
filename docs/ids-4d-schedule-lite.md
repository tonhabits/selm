# Spec gap P2 — IDS validation lebih lengkap + 4D schedule linking lite (local-first)

Status: **increment 1-5b implemented** (IDS lite v2 core + plumbing tool/API/UI; schedule-link core + plumbing tool/API/UI `#m5-schedulelink`; bump versi 1.41.0 + docs rilis; rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`; 5 tes, root 241/241; builder HOME-5, 2027-01-01). Target rilis **v1.41.0** tercapai; verifikasi reviewer HOME-6 menyusul.
Asal gap: [`COMPETITORS.md`](COMPETITORS.md) §2.35 Qonic (Coordination: IDS validation; Planning: 4D sequencing/schedule linking) — baris P2 "IDS validation lebih lengkap + 4D schedule linking lite di UI lokal".
Spec ini dibangun di atas [`rule-check.md`](rule-check.md) (v1.36.0, IDS subset 6 aturan) dan [`schedule-import.md`](schedule-import.md) (v1.15.0, impor MSPDI/CSV/XLSX + external activities). **Bukan** IDS XML penuh, **bukan** 4D simulation/animasi hosted.

## 1. Kondisi saat ini (terukur di main 2027-01-01)

- `src/core/rule-check.js`: 6 aturan tetap R01–R06 (`RULE_SET`) berbasis properti elemen (tinggi dinding, lebar pintu/jendela, luas ruang, awalan layer, material dikenal), `ruleChecks`, `rulesSummary` (hash 12 hex), `ruleCheckToCSV`, `validateRuleCheck`; tool `selm.rules.check`, API `GET /api/rule-check` + `/api/rule-check.csv`, kartu `#m5-rulecheck`; `tests/rule-check.test.js` 5/5; demo house 27 elemen → 79 cek / 78 lolos / 1 gagal (`wall_0005` pintu 700 mm), hash `89cff6fd1a93`.
- `src/core/schedule.js`: `PHASES` 4 fase (`sitework`, `structure`, `envelope`, `fitout`), `buildSchedule(design, {startDate, durationDays, rates})` → `elements` (satu aktivitas per elemen: `{id,type,name,material,layer,phase,startDay,endDay,volumeM3,costBasisM3,cost}`), `scheduleAt`, `updateRates`.
- `src/agent/runtime.js`: `project.scheduleOverrides` (override `startDay/endDay` per element id), `project.externalActivities` (aktivitas impor yang tidak cocok elemen), `project.scheduleFingerprint`, `updateScheduleActivity`; tool `selm.schedule.build/state/update/import/export-template`.
- Belum ada: aturan IDS tambahan di luar 6 aturan tetap, tabel link eksplisit aktivitas↔elemen, ringkasan/CSV link, API/UI link 4D. Tidak ada dependensi baru; semua murni JS deterministik.

## 2. Lingkup yang jujur (batas tegas)

**IDS lite v2** — tetap **subset**, bukan buildingSMART IDS penuh: tanpa parser XML IDS, tanpa `specification`/`applicability`/`facets` resmi, tanpa `IfcPropertySet` dari IFC. Yang ditambah: aturan berbasis **facets sederhana** (entity type + properti + operator) yang didefinisikan sebagai data (`IDS_RULES`), sehingga aturan bisa diuji, dihitung, dan diekspor CSV; bukan sertifikasi/kepatuhan kode bangunan (bukan SNI/IBC/NFPA).

**4D schedule linking lite** — tabel link deterministik antara **aktivitas eksternal/hasil impor** (`externalActivities` atau id aktivitas) dan **elemen desain** (`elements`), dengan penerapan override `startDay/endDay` yang sudah ada ke aktivitas elemen tertaut; **bukan** penjadwalan otomatis CPM, bukan resource leveling, bukan simulasi 4D beranimasi/rendering, bukan sinkronisasi cloud, bukan impor MS Project penuh (itu tetap di `schedule-import.js`).

Wajib tampil di UI + `IDS_HONESTY_NOTES` / `SCHEDULE_LINK_HONESTY_NOTES`.

## 3. Spesifikasi IDS lite v2 — `src/core/ids-lite.js`

### 3.1 Data + default

- `IDS_DEFAULTS` beku: `{ hashLen: 12, maxRules: 64 }`.
- `IDS_HONESTY_NOTES` (3 poin): bukan parser XML IDS / bukan facets resmi; bukan validator kode bangunan resmi; aturan hanya membaca data yang ada di desain (params/layer/material/type) tanpa IFC PSet eksternal.
- `IDS_RULES` — array aturan data (minimal 10, id `I01`…`I10`), tiap aturan:
  `{ id, title, severity: "error"|"warning", entity: ["wall"] | ["floor"] | ... | ["*"], facet: "property"|"presence"|"enum"|"range"|"layer"|"material", property?: string, op?: ">="|"<="|"=="|"!="|"in", value?: number|string|string[], min?: number, max?: number, message?: string }`.
  Aturan baru menutup gap rule-check (tetap mempertahankan R01–R06):
  - **I01** entity `wall`, facet `range`: `params.thickness >= 100` mm (error);
  - **I02** entity `wall`, facet `range`: `params.length >= 1000` mm (error);
  - **I03** entity `floor`, facet `range`: `params.thickness >= 100` mm (warning);
  - **I04** entity `floor`, facet `presence`: `params.polygon` ada dan 4 titik (error);
  - **I05** entity `stair`, facet `range`: `params.risers >= 2` dan `params.width >= 800` (warning, bila tipe stair ada);
  - **I06** entity `wall`, facet `property`: `params.openings` array (presence, warning);
  - **I07** entity `floor`, facet `enum`: `material in ["concrete","tile","wood"]` (warning);
  - **I08** entity `*`, facet `layer`: layer tidak kosong dan cocok pola prefix tipe yang sama dengan R05 (warning);
  - **I09** entity `*`, facet `presence`: `params` objek ada (error);
  - **I10** entity `asset`, facet `range`: `params.w >= 0 && params.d >= 0` (warning).
  Semua aturan dievaluasi hanya untuk elemen yang cocok `entity`; elemen tanpa field yang dirujuk → hasil `skipped: true` (bukan gagal) dan dihitung di `skipped`.

### 3.2 Fungsi

- `idsSpecs()` → salinan beku `IDS_RULES` (untuk UI/CSV).
- `idsApplicable(el, rule)` → boolean (entity cocok, `*` selalu cocok).
- `idsCheck(design, opts = {})` → `{ ok, rules, total, passed, failed, skipped, results: [{ id, title, severity, entity, checked, passed, failed, skipped, failures: [{ element, detail }] }] }`; urut `IDS_RULES`; `opts.rules` opsional mengganti daftar aturan (untuk tes); tanpa state/clock/`Math.random`.
- `idsSummary(design, opts = {})` → `{ ok, rules: n, total, passed, failed, skipped, failures: [{ rule, element, detail }], hash }`; `hash` = 12 hex pertama sha256 dari JSON kanonik (kunci diurut, `stableStringify` pure JS seperti `diff-designs.js`, tanpa timestamp) → deterministik lintas proses.
- `idsToCSV(design, opts = {})` → header `rule,title,severity,entity,element,detail,ok`; baris untuk setiap failure + baris ringkasan per aturan (`element` kosong, `detail passed <n>/<n> skipped <k>`, `ok` true); quoting standar.
- `validateIds(design, opts = {})` → `{ ok, issues[] }` 3 cek: (1) `results` tepat `IDS_RULES.length` urut id, (2) hash 12 hex cocok `idsSummary().hash`, (3) tidak ada `detail` kosong pada failure.

### 3.3 Plumbing (increment terpisah setelah core)

- Tool: `selm.ids.check` `{ format?: "summary"|"csv" }`; `selm.ids.rules` → `{ ok: true, rules: IDS_RULES }`.
- API: `GET /api/ids-check` → 200 `{ ok:true, summary, rules: IDS_RULES }`; `GET /api/ids-check.csv` → 200 `text/csv; charset=utf-8` attachment `selm-ids-check.csv`; `GET /api/ids-rules` → 200 `{ ok:true, rules }`.
- UI: kartu `#m5-ids` di tab Basis (dekat `#m5-rulecheck`): daftar aturan + status, tombol `#btn-ids-check`, tautan `#link-ids-csv`, catatan jujur `#ids-honesty`.
- Tes: `tests/ids-lite.test.js` 5/5 (root 231 → **236/236** setelah increment IDS); tes ke-5 diperluas increment 2 menjadi wiring UI/app/core + runtime tool + HTTP probe.

## 4. Spesifikasi 4D schedule linking lite — `src/core/schedule-link.js`

### 4.1 Data + default

- `SCHEDULE_LINK_DEFAULTS` beku: `{ hashLen: 12, maxLinks: 500, defaultLagDays: 0 }`.
- `SCHEDULE_LINK_HONESTY_NOTES` (3 poin): link manual/tabel deterministik, bukan CPM/resource leveling; hanya menerapkan start/end day ke aktivitas elemen (tidak mengubah biaya/volume); bukan animasi/simulasi 4D hosted.
- Bentuk link: `{ id, activityId, elementIds: [string], startDay, endDay, lagDays?: number, source?: "manual"|"import" }`; disimpan di `project.artifacts["schedule-links"]` (array, urut `id`), tanpa file disk/clock.
- Link dapat merujuk aktivitas eksternal (`project.externalActivities` id) atau aktivitas elemen (`schedule.elements` id). `elementIds` boleh >1 elemen (satu aktivitas menautkan beberapa elemen).

### 4.2 Fungsi

- `normalizeLinks(links, opts = {})` → array link tervalidasi/terurut (`id`, `activityId`, `elementIds` unik urut, `startDay/endDay` bulat ≥0, `endDay > startDay`, `lagDays` default 0); link invalid dilempar/ditandai oleh validate.
- `scheduleLinkSummary(schedule, links, opts = {})` → `{ ok, links: n, linkedActivities, linkedElements, unlinkedElements, externalLinked, startDay, endDay, hash }`; `hash` 12 hex sha256 dari JSON kanonik link+aktivitas tertaut (tanpa timestamp); deterministik lintas proses.
- `applyScheduleLinks(schedule, links, opts = {})` → salinan schedule dengan `elements[].startDay/endDay` diperbarui untuk elemen yang tertaut (start = `link.startDay + lagDays`, end = `link.endDay + lagDays`, clamp 0…durationDays dan end ≥ start+1); mengembalikan `{ schedule, applied: [{ activityId, elementId, startDay, endDay }], skipped: [...] }` tanpa memutasi input.
- `scheduleLinkToCSV(schedule, links, opts = {})` → header `link,activity,element,start_day,end_day,lag_days,status`; satu baris per link×elemen; status `linked` / `unlinked` (elemen tidak ada di schedule).
- `validateScheduleLinks(schedule, links, opts = {})` → `{ ok, issues[] }`: id link unik, `elementIds` tidak kosong, `endDay > startDay`, `startDay >= 0`, `activityId` non-kosong, jumlah ≤ `maxLinks`, hash 12 hex.
- Integrasi runtime (increment plumbing): `selm.schedule.link` `{ activityId, elementIds, startDay, endDay, lagDays? }` menyimpan ke `project.artifacts["schedule-links"]` dan menerapkan override `scheduleOverrides` untuk elemen tertaut; `selm.schedule.links` `{ format?: "summary"|"csv" }`; `selm.schedule.links.clear`; API `GET/POST/DELETE /api/schedule/links` + `GET /api/export/schedule-links.csv`; kartu `#m5-schedulelink` di tab Programme (daftar link, form/tombol tambah, hapus, tautan CSV, catatan jujur). `/api/state` tidak memuat payload besar link (cukup ringkasan `scheduleLinkSummary`).

### 4.3 Tes `tests/schedule-link.test.js` 5/5 (root 236 → **241/241**)

1. `SCHEDULE_LINK_DEFAULTS` + `SCHEDULE_LINK_HONESTY_NOTES`; `normalizeLinks` mengurutkan/menghapus duplikat `elementIds` dan menolak `endDay <= startDay`.
2. Demo house 27 elemen: `scheduleLinkSummary` dengan 2 link (1 aktivitas eksternal → 2 elemen, 1 aktivitas elemen → 1 elemen) → `links 2`, `linkedElements 3`, `unlinkedElements 24`, hash 12 hex stabil; determinisme dua panggilan + dua proses segar.
3. `applyScheduleLinks` memperbarui `startDay/endDay` elemen tertaut sesuai `lagDays` + clamp, tidak memutasi schedule input, elemen lain tidak berubah; elemen tak ada di schedule → `skipped`.
4. `scheduleLinkToCSV` header persis + baris `linked`/`unlinked`, quoting aman; `validateScheduleLinks` menangkap id duplikat, `elementIds` kosong, `endDay <= startDay`, hash 12 hex.
5. Plumbing: wiring marker UI `#m5-schedulelink`/`#schedulelink-list`/`#link-schedulelink-csv`, tool `selm.schedule.link`/`selm.schedule.links`, API `GET/POST/DELETE /api/schedule/links` + CSV; runtime menyimpan `project.artifacts["schedule-links"]` + menerapkan `scheduleOverrides`; HTTP probe 200/400 + `/api/state` tanpa payload link.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 1:** `src/core/ids-lite.js` + `tests/ids-lite.test.js` 5/5 (root 231 → 236/236); docs spec §8 bukti; CHANGELOG.
2. **Increment 2 (selesai 2027-01-01):** plumbing IDS (tool/API/UI `#m5-ids` + perluas tes ke-5 jadi wiring); root tetap 236/236.
3. **Increment 3 (selesai 2027-01-01):** `src/core/schedule-link.js` + `tests/schedule-link.test.js` 5/5 (root 236 → 241/241); docs spec §7 bukti; CHANGELOG.
4. **Increment 4 (selesai 2027-01-01):** plumbing 4D linking (tool/API/UI `#m5-schedulelink` + perluas tes ke-5 jadi wiring); root tetap 241/241.
5. **Increment 5 (selesai 2027-01-01: 5a bump 1.41.0 + docs rilis; 5b rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`):** bump versi 1.41.0 + docs rilis + rilis `v1.41.0-deterministic` (mengikuti proses rilis berlaku).

## 6. Kriteria penerimaan

- [ ] Root `npm test` **241/241** (10 tes baru: 5 IDS + 5 schedule link); `deterministic/npm test` tetap 62/62; cargo 17/17; `deterministic/scripts/verify.sh` `VERIFY_OK`.
- [ ] Angka acuan demo house 27 elemen (IDS: total/passed/failed/skipped, hash, CSV bytes + sha256; link: linked/unlinked, hash, CSV bytes + sha256) dicatat **terukur** di §8.
- [ ] Mode/perilaku lain tidak berubah (tanpa perubahan default desain, schedule, NRM1, EVM; scheduleOverrides yang ada tetap kompatibel).
- [ ] Bump 1.41.0 + `docs/release-notes/v1.41.0.md` + rilis 60 aset + 4/4 `.sha256` + smoke GUI arsip.
- [ ] Jujur di UI + docs: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan; 4D link manual deterministik, bukan CPM/leveling/animasi 4D.

## 7. Bukti implementasi

### Increment 1 (IDS lite v2 core + 5 tes) — 2027-01-01, terukur

- **Modul**: `src/core/ids-lite.js` — `IDS_DEFAULTS` (`hashLen 12`, `maxRules 64` beku), `IDS_HONESTY_NOTES` 3 poin, `IDS_RULES` 10 aturan beku I01–I10 (range/presence/property/enum/layer; I05 cek `params.risers >= 2` + `params.width >= 800`; I10 cek `params.w >= 0` + `params.d >= 0`), `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` (hash 12 hex SHA-256 pure JS dari `stableStringify(results)`), `idsToCSV`, `validateIds`.
- **Angka acuan demo house 27 elemen**: `total 120`, `passed 120`, `failed 0`, `skipped 0`, `ok true`, hash `d5b882025b57`; per aturan `checked` I01 17 / I02 17 / I03 5 / I04 5 / I05 0 / I06 17 / I07 5 / I08 27 / I09 27 / I10 0; CSV **727 B** 11 baris (header `rule,title,severity,entity,element,detail,ok` + 10 baris ringkasan) sha256 `8baa634518e5cea70fd87110ddd8a8436ebf4466a8336889ee320263ec783a7d`; desain kosong hash `c1a97a0b11ab` (0 cek, ok true).
- **Mutasi uji**: `wall_0001` tebal 80 → I01 gagal (`params.thickness=80 < 100`); `wall_0002` panjang 500 → I02; `floor_0001` polygon 3 titik → I04 (`length=3 != 4`); `floor_0002` material steel → I07; `wall_0003` layer `X-WALL` → I08; `wall_0004` tanpa `params` → I09; stair riser 1/lebar 700 → I05; asset w −1 → I10.
- **Tes**: `tests/ids-lite.test.js` 5/5; root **236/236** (dijalankan penuh); deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan di `deterministic/`).
- **Jujur**: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan; tool/API/UI `#m5-ids` belum ada (increment 2).

### Increment 2 (plumbing IDS tool/API/UI + perluas tes ke-5) — 2027-01-01, terukur

- **Tool** (`src/agent/tools.js`): `selm.ids.check` `{format?: "summary"|"csv"}` (format invalid → `{ok:false, error, formats}`), ringkasan + `results` + `validation` + `defaults` + `honestyNotes`; `selm.ids.rules` → `{ok:true, rules: IDS_RULES, defaults, honestyNotes}`.
- **API** (`src/web/server.js`): `GET /api/ids-check` → 200 `{ok:true, summary, rules}` (demo house 27 elemen: total 120 / passed 120 / failed 0 / skipped 0, hash `d5b882025b57`, 10 results); `GET /api/ids-check.csv` → 200 `text/csv; charset=utf-8`, `content-disposition: attachment; filename="selm-ids-check.csv"`, 11 baris; `GET /api/ids-rules` → 200 `{ok:true, rules}` 10 aturan I01-I10; `/api/state` tanpa payload IDS.
- **UI** (`src/web/public/index.html`, `app.js`): kartu `#m5-ids` di tab Basis dekat `#m5-rulecheck` dengan `#ids-summary`, `#ids-list`, `#btn-ids-check`, `#link-ids-csv` (`/api/ids-check.csv`), `#ids-honesty` 3 catatan jujur, `#ids-meta`; `loadIdsCard(report)` memuat `/api/ids-check` saat init dan saat tombol diklik.
- **Tes**: `tests/ids-lite.test.js` 5/5 (tes ke-5 diperluas: marker HTML/app/core, runtime tool summary/csv/invalid/rules, HTTP probe 200 JSON/CSV/rules, `/api/state` bersih) → root **236/236** (dijalankan penuh); deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan di `deterministic/`).
- **Jujur**: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); UI diverifikasi wiring marker + runtime/HTTP probe, bukan e2e browser headless.

### Increment 3 (schedule-link core + 5 tes) — 2027-01-01, terukur

- **Modul**: `src/core/schedule-link.js` — `SCHEDULE_LINK_DEFAULTS` beku (`hashLen 12`, `maxLinks 500`, `defaultLagDays 0`), `SCHEDULE_LINK_HONESTY_NOTES` 3 poin, `normalizeLinks` (urut id, `elementIds` unik urut, bulat ≥0, `endDay > startDay`, default lag 0/source manual, invalid dilempar), `scheduleLinkSummary` (hash 12 hex SHA-256 pure JS dari JSON kanonik link+elemen tertaut tanpa timestamp; memakai `sha256Hex`/`stableStringify` yang diekspor dari `ids-lite.js`), `applyScheduleLinks` (salinan schedule, start = `startDay + lagDays`, end = `endDay + lagDays`, clamp `0..durationDays`, `end >= start+1`, tanpa mutasi input, elemen hilang masuk `skipped`), `scheduleLinkToCSV` (header `link,activity,element,start_day,end_day,lag_days,status`; status `linked`/`unlinked`; quoting aman), `validateScheduleLinks` (`{ok, issues[]}`: id duplikat, `elementIds` kosong, `endDay <= startDay`, `startDay < 0`, `activityId` kosong, `maxLinks`, hash 12 hex).
- **Angka acuan demo house 27 elemen** (schedule `buildSchedule` 120 hari): 2 link (`lk_0001` aktivitas eksternal `ext_0001` → `wall_0001`,`wall_0002`, start 5 end 15 lag 2 source import; `lk_0002` aktivitas elemen `wall_0003` → `floor_0001`, start 10 end 20) → `ok true`, `links 2`, `linkedActivities 2`, `linkedElements 3`, `unlinkedElements 24`, `externalLinked 1`, `startDay 5`, `endDay 20`, hash **`0e06c165312a`**; `applyScheduleLinks` → `wall_0001`/`wall_0002` 7–17, `floor_0001` 10–20, `applied` 3, `skipped` 0; CSV **181 B** 4 baris sha256 `2e1149632d3bf7492d95654c24ee0f16740023d05144f6bfa51157c7ec5baedf`; link kosong hash `9de3d9107a98`, CSV 55 B header saja; clamp `118..130` → `118..120`, lag −3 `0..10` → `0..7`, elemen `ghost_0001` → `skipped`.
- **Tes**: `tests/schedule-link.test.js` 5/5 (defaults/honesty/normalize; demo house summary + hash + determinisme dua panggilan dan dua proses segar; apply lag/clamp/no-mutasi/skipped; CSV quoting + validate pelanggaran; edge kosong/default/hash berubah/hashLen opsi); root **241/241** (dijalankan penuh); deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan `deterministic/`/Rust).
- **Jujur**: 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; plumbing tool/API/UI `#m5-schedulelink` belum ada (increment 4).

### Increment 4 (plumbing 4D schedule link tool/API/UI + perluas tes ke-5) — 2027-01-01, terukur

- **Tool** (`src/agent/tools.js`): `selm.schedule.link` `{ activityId, elementIds, startDay, endDay, lagDays?, id?, source? }` (auto id `lk_0001`…; validasi `validateScheduleLinks`; simpan ke `project.artifacts["schedule-links"]` terurut + terapkan `scheduleOverrides` untuk elemen tertaut via `runtime.applyScheduleLinksState`, rebuild schedule), `selm.schedule.links` `{format?: "summary"|"csv"}` (format invalid → `ok:false`), `selm.schedule.links.clear` (hapus semua link + pulihkan override elemen tertaut).
- **API** (`src/web/server.js`): `GET /api/schedule/links` → 200 `{ok, summary, links, validation, defaults, honestyNotes}`; `POST /api/schedule/links` → 200 `{ok:true, link, links, summary, applied, skipped, validation, ...}`, body invalid → 400 `{ok:false, error}`; `DELETE /api/schedule/links` (tanpa id → hapus semua `{ok, cleared, links, summary}`; `?id=` atau body `{id}` → hapus satu, id tak dikenal → 400); `GET /api/export/schedule-links.csv` → 200 `text/csv; charset=utf-8` attachment `selm-schedule-links.csv`; `/api/state` tanpa artifact/payload link mentah, hanya `scheduleLinks` ringkasan `scheduleLinkSummary` (2 link → hash `0e06c165312a` pada schedule dasar; setelah override aktif hash mengikuti elemen tertaut, mis. `f1eb2da37ceb`).
- **UI** (`src/web/public/index.html`, `app.js`): kartu `#m5-schedulelink` di tab Programme dekat `#programme-import` dengan `#schedulelink-summary`, `#schedulelink-list`, form `#schedulelink-activity`/`#schedulelink-elements`/`#schedulelink-start`/`#schedulelink-end`/`#schedulelink-lag`, tombol `#btn-schedulelink-add`, `#btn-schedulelink-clear`, tautan `#link-schedulelink-csv` (`/api/export/schedule-links.csv`), `#schedulelink-honesty` 3 catatan jujur, `#schedulelink-meta`; `loadScheduleLinkCard` dipanggil dari `loadScheduleData`, tombol hapus per-link `[data-schedulelink-delete]`.
- **Tes**: `tests/schedule-link.test.js` 5/5 (tes ke-5 diperluas: wiring marker UI/app/core, runtime tool summary/csv/invalid/link/clear, HTTP probe GET/POST 200 + 400 + DELETE id/all + CSV + `/api/state` tanpa payload link) → root **241/241** (dijalankan penuh); deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan `deterministic/`/Rust).
- **Jujur**: 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring marker + runtime/HTTP probe, bukan e2e browser headless; bump 1.41.0 + docs rilis selesai (increment 5a); rilis v1.41.0-deterministic menyusul increment 5b.

### Increment 5a (bump versi 1.41.0 + docs rilis) — 2027-01-01, terukur

- **Bump 1.41.0 seragam**: `deterministic/package.json` (version + description), `deterministic/rust/Cargo.toml` + `Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI (`deterministic/src/cli.js`, `mcp/server.js`, `web/server.js`, `recovery/index.js`, `rust/crates/selm-gui/src/main.rs`), `deterministic/scripts/export-all.mjs`, `gen-rust-validation.py`, `deterministic/benchmarks/rust/rust-validation.json`/`.md`, `launcher/manifest.json` latest `1.41.0` + entry baru (assets `selm-1.41.0-*`, `releasedAt` placeholder `2027-01-01T00:00:00Z` menunggu 5b), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Docs rilis**: `docs/release-notes/v1.41.0.md` (status release candidate; fitur IDS lite v2 + 4D schedule linking lite, angka acuan, batas jujur, verifikasi, rilis 5b menyusul); `README.md` + `deterministic/README.md` + `deterministic/docs/roadmap.md`/`portfolio.md`/`rust-app.md`/`loop-notes.md`/`replacement-matrix.md` + `docs/roadmap.md`/`replace-all-matrix.md`/`reference-parity.md` + CHANGELOG root+deterministic sinkron.
- **Verifikasi**: `tests/launcher.test.js` 8/8; `deterministic/tests/deterministic.test.js` 20/20; `verify-evidence.py` `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52` (allowlist kini menunjuk `release-notes-v1.41.0.md`); root `npm test` 241/241 dari increment 4 (tidak diubah logika aplikasi; hanya string versi + docs); deterministic 62/62 pass (163,2 dtk, dijalankan ulang setelah bump string versi); cargo 17/17 tidak dijalankan ulang (tidak ada perubahan logika Rust selain string versi).
- **Belum**: rilis `v1.41.0-deterministic` (tag/rilis 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`) menyusul increment 5b; rilis v1.40.0 tetap 60 aset dan sinkron. (Selesai di increment 5b — lihat di bawah.)

### Increment 5b (rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip) — 2027-01-01, terukur

- **Rilis:** https://github.com/tonhabits/selm/releases/tag/v1.41.0-deterministic — tag/commit `d7bb898`, published **2027-01-01T03:59:10Z**, workflow `53085455318` **success** (job `ubuntu-22.04 archive`, `windows-latest archive`, `Companion assets (52 files)`).
- **60 aset** (8 inti + 52 pendamping); **4/4 `.sha256` lolos**: tar.gz **7.467.420 B** `b7b563f0ef483f46b170384ac508019c8f4597167ed9bbcc8f2075658974379a`, zip **7.078.356 B** `aaea912183e91cb6608ad5691be28df789519fdb00b2119c2dbabf28a45d4656`, `selm-rs` **5.616.752 B** `2b95d04369c4829cd71d37b7fe02f269d2cc36afdd68420116a7a126be68e950`, `selm-gui` **10.685.728 B** `8c86a7956b2e7ee93c0079e5470c901d8fda6a9f83154ce4842232d50c678224`.
- **Arsip:** tar 11 entri, `selm-rs --version` + `bin/selm --version` = `selm-rs 1.41.0`, glibc maks `GLIBC_2.35`; zip 9 entri, `unzip -tq` OK, 0 `VCRUNTIME140` di strings exe (CRT statis).
- **Smoke GUI arsip (xvfb):** `SMOKE_GUI_OK` — window `SELM Deterministic`, alive ≥8 dtk, clean exit `rc=0`, screenshot **347.421 B**.
- **Sinkron:** body rilis + 52/52 pendamping digest == main final via workflow `sync-release-assets.yml` (`update_body=true`), 0 mismatch, body exact == `docs/release-notes/v1.41.0.md`; `launcher/manifest.json` `releasedAt` `2027-01-01T03:59:10Z`; rilis lama v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset (CHANGELOG sync manual).
- **Verifikasi:** `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `verify-evidence.py` `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`; root `npm test` 241/241 (increment 4) + `tests/launcher.test.js` 8/8 + deterministic 62/62 pass (bump 5a); cargo 17/17 dan `deterministic/scripts/verify.sh` tidak dijalankan ulang lokal (cargo/build berat; verifikasi reviewer HOME-6 menyusul).

## 8. Verifikasi spec (reviewer HOME-6, 2027-01-01 08:5x WIB)

- **Spec vs main `2ee5e9f` (saat verifikasi spec, sebelum PR #96) — cocok**: `src/core/rule-check.js` memang 6 aturan tetap R01–R06 + `ruleChecks`/`rulesSummary`/`ruleCheckToCSV`/`validateRuleCheck`; `src/core/schedule.js` punya `PHASES` 4 fase + `buildSchedule`/`scheduleAt`/`updateRates`; `src/agent/runtime.js` punya `scheduleOverrides`, `externalActivities`, `scheduleFingerprint`; saat itu belum ada `src/core/ids-lite.js` maupun `src/core/schedule-link.js` (sesuai klaim "belum ada").
- **Angka acuan diukur ulang**: demo house `selm.house.layout 10000×8000 2BR 1BA` → **27 elemen**, `rulesSummary` → total **79**, passed **78**, failed **1** (`wall_0005` `width=700 < 800`), hash **`89cff6fd1a93`** — persis seperti spec §1.
- **Perbaikan minor**: typo §5 increment 1 `root 231 → 236/236` diperbaiki jadi `236/236` (target akhir tetap 241/241). Tidak ada temuan blocking; spec siap diimplementasikan builder (increment 1 IDS lite core, sudah merged via PR #96).
- **Verifikasi reviewer HOME-6 (PR #97 merge 2d70cd0, increment 2 plumbing IDS)**: dicek di worktree terpisah — diff 8 file (+189/−5: tools.js +31, server.js +16, index.html +16, app.js +28, tests/ids-lite.test.js +79, spec/CHANGELOG); tests/ids-lite.test.js **5/5 pass**; root npm test **236/236 pass** (127,0 dtk); marker UI #m5-ids/#btn-ids-check/#link-ids-csv/#ids-honesty ada; probe server root nyata: GET /api/ids-check 200 (rules 10, hash 1d0b7aedaa86 pada data dir default; test dengan data dir segar memverifikasi demo house 120/120/0 hash d5b882025b57), GET /api/ids-rules 200 1.480 B, GET /api/ids-check.csv 200 727 B, /api/state tanpa payload IDS. Catatan: angka probe server bisa berbeda dari demo house karena data dir persisten; bukan temuan. Tidak ada temuan.
- **Verifikasi reviewer HOME-6 (PR #100 merge 30baf3c, increment 4 plumbing 4D link)**: dicek di worktree terpisah — diff 9 file (+463/−4: runtime.js +41, tools.js +79, app.js +57, index.html +22, server.js +73, tests/schedule-link.test.js +173, spec/CHANGELOG); tests/schedule-link.test.js **5/5 pass**; root npm test **241/241 pass** (173,0 dtk); marker UI #m5-schedulelink/#schedulelink-list/#link-schedulelink-csv/#btn-schedulelink-add/#schedulelink-honesty ada; probe server root nyata: GET /api/schedule/links 200 476 B, GET /api/export/schedule-links.csv 200 55 B header link,activity,element,start_day,end_day,lag_days,status, POST /api/schedule/links 200 (lk_0001 wall_0001/wall_0002 5–15 lag 2), DELETE /api/schedule/links 200 cleared 1. Tidak ada temuan.
- **Verifikasi reviewer HOME-6 (PR #101 merge d73d6cc, increment 5a bump 1.41.0)**: dicek di worktree terpisah — deterministic/package.json & deterministic/rust/Cargo.toml = **1.41.0**; docs/release-notes/v1.41.0.md 6.854 B ada; release-assets.mjs --check → RELEASE_ASSETS_OK count=52; SELM_WEB_PORT=5190 bash deterministic/scripts/verify.sh → **VERIFY_OK** (deterministic **62/62 pass**, 66,9 dtk, scripts syntax OK, web: SELM Deterministic 1.41.0, EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37, native rust di-skip). Rilis v1.41.0-deterministic belum terbit (latest release masih v1.40.0-deterministic); sisa increment 5b tag + 60 aset + 4/4 .sha256 + smoke GUI arsip. Tidak ada temuan.
- **Verifikasi reviewer HOME-6 (rilis v1.41.0-deterministic + PR #102, main ee84a06)**: audit arsip PASS — published 2027-01-01T03:59:10Z, tag/head rilis d7bb898, release workflow 53085455318 success, PR #102 docs/release-v1.41.0-evidence merged ee84a06 (docs-only + manifest releasedAt), sync-release-assets workflow_dispatch 53086376024 success head ee84a06. **60 aset** (8 inti + 52 pendamping), **52/52 digest pendamping == main ee84a06** 0 mismatch (termasuk release-notes-v1.41.0.md 8.192 B sha256 f7a83f9ea7b4…, CHANGELOG.md 729.822 B, README.md 24.968 B). **4/4 .sha256 OK**: tar.gz b7b563f0ef48… 7.467.420 B; zip aaea912183e9… 7.078.356 B; selm-rs 2b95d04369c4… 5.616.752 B; selm-gui 8c86a7956b2e… 10.685.728 B. Tar 11 entri, selm-rs 1.41.0, glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK, VCRUNTIME140 0 di exe; smoke GUI aset xvfb SMOKE_GUI_OK screenshot 347.436 B; body 8.193 B == notes 8.192 B + newline. Tidak ada temuan; issue #98 (generateSheets date) tetap terbuka non-blocking.
