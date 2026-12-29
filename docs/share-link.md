# Share Link / Multi-user (LAN) — Spesifikasi & Bukti

Status: **diimplementasikan** (gap #10 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 7 "Share it with the team").
Pemilik implementasi: builder SELM (selm-su(2)). Disusun reviewer (SELM-2) dari kode aktual `main` `32c1f9d`.

## 1. Kondisi saat ini (terukur)

- `startWebServer(runtime, { port = 4580, host = "127.0.0.1" })` (`src/web/server.js:50`) — server lokal; `selm web --port 4580` (`src/cli.js`), belum ada flag `--host`.
- Runtime menyimpan proyek di `this.dataDir` (`src/agent/runtime.js:191` — `join(dataDir, "projects")`), format Save copy JSON sudah ada (`saveCopy` di UI / `runtime.save`).
- Belum ada share artifact: `POST /api/share`, halaman read-only `/s/<id>`, daftar share, atau hapus share.
- Catatan kejujuran: tidak ada auth/hosting cloud; share = file snapshot di mesin sendiri + URL LAN (host harus di-bind ke `0.0.0.0` untuk akses perangkat lain).

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Modul `src/core/share.js`

Ekspor:

- `SHARE_ID_RE = /^[a-z0-9]{10}$/`.
- `buildShareSnapshot(runtime, { title = "" } = {})`: ambil dari runtime —
  - `design`, `schedule` (`ensureSchedule()`), `takeoff` (`buildTakeoff`), `cashflow` (`buildCashFlow`), `nrm1` (`buildNRM1CostPlan` dengan `onCosts`/`areaM2`), `earnedValue` (`buildEarnedValue` day = durationDays atau `runtime.project.day`), `baseline`, `sheetReview` + `sheetReviewSummary`, `params`, `rates`, `onCosts`, `summary` (`designSummary`), `verify` (`verifyDesign`), `createdAt` ISO, `title`.
  - Jangan menyertakan path lokal absolut atau data artifacts (hanya data murni JSON).
- `shareIdFor(snapshot)`: `sha256` dari JSON kanonik `{ designHash: design.hash(), totalCost: schedule.totalCost, rates, baseline, sheetReview, params, onCosts }` → 10 hex pertama; idempoten untuk state sama.
- `shareSummary(snapshot)`: `{ id, title, createdAt, projectName, totalCost, projectCost, floorAreaM2, activities, sheets, agreed, cleared, bytes }`.
- `renderShareHTML(snapshot)`: HTML mandiri read-only (tanpa dependensi eksternal, semua CSS inline) berisi:
  - header project name + `SHARED SNAPSHOT · <createdAt> · id <id>` + badge "Read-only";
  - KPI: project cost (base + on-costs), cost/m², durasi/hari, GIFA, completion;
  - tabel NRM1 0–13 (code, name, cost, %);
  - ringkasan EVM (BAC/PV/EV/AC/SPI/CPI);
  - tabel sheet review (10 sheet: id, status);
  - plan SVG inline (`renderPlanSVG(snapshot.design, { schedule: snapshot.schedule })`) — bila gagal, lewati tanpa crash;
  - link download `/api/share/<id>/design.json` dan `/api/share/<id>/schedule.csv` (read-only);
  - footer "Snapshot lokal SELM — tidak ada data yang dikirim ke internet."
  - Semua teks user di-escape (`& < > "`).
- `shareToCSV(snapshot)`: ringkasan NRM1 + review (opsional; minimal `GET /api/share/<id>/schedule.csv`).

### 2.2 API & penyimpanan (`src/web/server.js`)

- Simpan di `join(runtime.dataDir || "data", "shares", "<id>.json")`; `mkdir recursive`.
- `POST /api/share` body `{ title? }` → 200 `{ ok: true, id, url: "/s/<id>", summary }`; tulis file snapshot (JSON indent 2).
- `GET /api/shares` → `{ ok: true, shares: [summary...] }` (urut terbaru dulu; baca file di folder shares, abaikan file invalid).
- `GET /api/share/<id>` → snapshot JSON; id invalid/tidak ada → 404 `{ ok: false, error }`.
- `GET /s/<id>` → `text/html; charset=utf-8` dari `renderShareHTML`; id invalid/tidak ada → 404 HTML/JSON; **validasi `SHARE_ID_RE` wajib** (tolak `../`, slash, dsb).
- `GET /api/share/<id>/design.json` → `attachment; filename="selm-share-<id>-design.json"`.
- `GET /api/share/<id>/schedule.csv` → CSV schedule (header sama dengan `/api/export/schedule.csv`).
- `DELETE /api/share/<id>` → 200 `{ ok: true }`, 404 bila tidak ada.
- `selm web --host 0.0.0.0` (CLI): teruskan `host` ke `startWebServer`; default tetap `127.0.0.1`. Saat share dibuat, URL LAN memakai header `Host` request (mis. `http://192.168.x.x:4580/s/<id>`) bila ada, else `http://127.0.0.1:<port>/s/<id>`.

### 2.3 UI (`src/web/public/app.js`)

- Tombol `Share` di toolbar 5D Model / panel Files: klik → `POST /api/share` → tampilkan URL `/s/<id>` + tombol copy (pakai `navigator.clipboard` bila ada, fallback `prompt`/toast) + link "Open ↗".
- Panel kecil daftar share (`GET /api/shares`) dengan tombol Delete (`DELETE /api/share/<id>`).
- Tidak mengubah Save copy / Undo / Reset all.

### 2.4 Test (`tests/share.test.js`)

1. Unit: `shareIdFor` idempoten (2 panggilan sama → id sama, 10 char `[a-z0-9]`); berubah saat rates berubah.
2. Unit: `renderShareHTML` memuat nama proyek, `Read-only`, angka project cost, baris NRM1 `13`, 10 sheet review, dan meng-escape `<script>` pada nama proyek (tidak ada `<script>` mentah dari input).
3. Web: `POST /api/share` → 200 id + url; `GET /s/<id>` 200 HTML; `GET /api/share/<id>` 200 JSON cocok; `GET /api/share/<id>/design.json` 200 attachment; `GET /api/share/<id>/schedule.csv` 200 CSV; `GET /api/shares` memuat id; `DELETE /api/share/<id>` → 200 lalu GET → 404; id invalid (`../x`, `ABCDEFGHIJ`) → 404.
4. CLI/opsional: `startWebServer(rt, { port: 0, host: "127.0.0.1" })` tetap jalan; tidak ada file share tertulis di luar `dataDir/shares` (test pakai `dataDir` temp).
5. Regresi: root `npm test` 64/64 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [x] Test lulus semua (root 72/72, deterministic 56/56, cargo 17/17).
- [x] Live: `POST /api/share` → `GET /s/<id>` HTML memuat project cost + NRM1 + review; `GET /api/share/<id>` JSON; `DELETE` → 404 setelahnya; `../` ditolak 404.
- [x] UI: tombol Share menampilkan URL `/s/<id>` dan daftar share bisa dihapus.
- [x] Catatan kejujuran tampil: snapshot lokal, read-only, tanpa auth — jangan expose ke internet; LAN butuh `--host 0.0.0.0`.
- [x] `docs/replace-all-matrix.md` baris #10 + tabel fitur 5D diperbarui dengan bukti terukur.

## 4. Bukti implementasi

- `src/core/share.js`: `SHARE_ID_RE = /^[a-z0-9]{10}$/`, `buildShareSnapshot(runtime, { title })` (design, schedule, takeoff, cashflow, nrm1, earnedValue, baseline, sheetReview + summary, params, rates, onCosts, summary, verify; tanpa path lokal/artifacts), `shareIdFor` (sha256 JSON kanonik → 10 hex, idempoten), `shareSummary`, `renderShareHTML` (HTML mandiri inline CSS, KPI, tabel NRM1 0–13, EVM, review 10 sheet, plan SVG inline fallback aman, link download, footer lokal, semua teks user di-escape), `shareToCSV`.
- API/penyimpanan: snapshot JSON indent 2 di `dataDir/shares/<id>.json`; `POST /api/share` (`{ ok, id, url: "/s/<id>", absoluteUrl, summary }`), `GET /api/shares`, `GET /api/share/<id>`, `DELETE /api/share/<id>`, `GET /api/share/<id>/design.json` (attachment `selm-share-<id>-design.json`), `GET /api/share/<id>/schedule.csv` (header sama dengan `/api/export/schedule.csv`), `GET /s/<id>` HTML read-only; validasi `SHARE_ID_RE` menolak `../`, slash, uppercase, panjang salah → 404.
- CLI: `selm web --host 0.0.0.0` diteruskan ke `startWebServer` (default tetap `127.0.0.1`).
- UI: tombol `Share` di toolbar 5D Model + panel Files (`#m5-share`, `#btn-share-create`, `#share-result`, `#share-list`), copy URL via clipboard/prompt, link Open ↗, daftar share + Delete, catatan kejujuran lokal/LAN.
- Test: `tests/share.test.js` 3/3. Root `npm test` 72/72 pass.
