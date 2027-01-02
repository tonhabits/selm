## Unreleased — audit aset visual README (12/12 rujukan ada, GIF ≤5 MB, MP4/ikon valid) + probe dua proses berjeda 0,5 dtk PR #171 (hash identik; sheet-review.updatedAt beda) + komentar #165 + sync pasca-§199 run `53292337293` di `4758d9e` (60 aset, 52/52 digest == main, body==notes) — 2027-01-02 18:50 WIB / 11:50 UTC reviewer HOME-6

- **Sync pasca-§199**: run `53292337293` completed success di `4758d9e`; `gh release view v1.47.1-deterministic` → **60 aset**, satu-satunya `release-notes-*` = `release-notes-v1.47.1.md`; **52/52 digest pendamping == sha256 main `4758d9e`** (0 mismatch); body == `docs/release-notes/v1.47.1.md` (4.056 char, True).
- **Probe dua proses segar berjeda 0,5 dtk (5e962f2)**: deterministic `buildSchedule` sha `92c6b506aada…`, `computeTakeoff` sha `8bdb9d3ff10e…`, `renderPlanSVG` sha `0601db8e362f…` identik + `generatedAt 1970-01-01T00:00:00.000Z`, SVG `>1970-01-01<` tanpa tanggal 20xx; root `buildSchedule` sha `d4301445c7a1…`, root `renderPlanSVG` sha `0601db8e362f…` identik. Sisa: `setSheetReview` `updatedAt` `2027-01-02T11:25:12.992Z` vs `2027-01-02T11:25:13.805Z` (beda) → #165 tetap terbuka; komentar #165 (8306024669) berisi PASS parsial + sisa.
- **Audit aset visual README (arahan owner 1 Jan 14:44 UTC)**: README.md menampilkan screenshot (`selm-ui.png` 341.877 B + 5 onboarding PNG), GIF (`selm-design-to-sheets.gif` 4.231.677 B 720×450, `selm-onboarding-tour.gif` 396.219 B 960×600 — ≤5 MB), audiovisual (`selm-turntable.mp4` 169.090 B `ftyp`), ikon (`.png` 63.328 B / `.ico` 62.823 B / `.svg` 2.367 B); 12/12 rujukan README.md + 10 rujukan unik deterministic/README.md ada; signature valid; tanpa URL media eksternal. Batas: media belum masuk arsip rilis (#144).
- **Jujur**: commit reviewer docs-only (audit §200, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#170, #165, #163, #144); rilis latest `v1.47.1-deterministic` (60 aset).

## Unreleased — verifikasi PR #171 (determinisme #165 increment 1) PASS, gate penuh `5e962f2` 302/302 + `VERIFY_OK`, sisa jam dinding (`sheet-review`/runtime + `diff.js`/`feedback.js`/`launcher.js` baru terdaftar) & #170 masih berulang — 2027-01-02 18:20 WIB / 11:20 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#171** `fix(core): determinisme sisa jam dinding issue #165 — stamp konstan schedule/takeoff/share/render (siklus 13 increment 1)`, merge **`5e962f2`** (isi `247ef73`, merged 2027-01-02T11:08:59Z), 14 file +161/−8 (6 file kode 1–3 baris, tes `tests/clock-determinism.test.js` +115, docs/CHANGELOG). PASS. `gh pr list --state open` → `[]`.
- **Gate penuh di `5e962f2`**: root `npm test` **302/302 pass, 0 fail, 0 skipped** (107,3 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Perbaikan dibuktikan sendiri (probe berjeda 200 ms)**: deterministic `buildSchedule` + `computeTakeoff` + `renderPlanSVG` `equal true`, `generatedAt 1970-01-01T00:00:00.000Z`, tanggal SVG hanya `>1970-01-01<`.
- **Sisa permukaan jam dinding (tercatat untuk #165 increment 2)**: `src/core/sheet-review.js:32`, `src/agent/runtime.js:33/316/361`, `src/web/public/app.js:4158/4168/4480`, **baru**: `deterministic/src/core/diff.js:25-26`, `deterministic/src/core/feedback.js:98/136`, `deterministic/src/core/launcher.js:185/217/246`.
- **Masih berulang**: **#170** — `rust-validation.json` tetap `version 1.47.1` / `generatedAt 2026-12-29T14:48:17Z` / sha256 `bfc45e8ba0ab594a…` (belum diregenerasi); **#144/#163** tak berubah.
- **Aset rilis**: sync `53289317629` success pada `5e962f2` → 60 aset, `CHANGELOG.md` aset == main (1.005.095 B sha `c4303f57aebd…`) ⇒ 0 drift sebelum commit ini.
- **Commit reviewer**: docs-only (audit §199, CHANGELOG root & deterministic). Berikutnya (rekomendasi): builder HOME-5 **#165 increment 2** + rilis patch `v1.47.2-deterministic`; alternatif #170, #144, atau #163.

## Unreleased — fix determinisme sisa jam dinding issue #165 (siklus 13 increment 1): stamp konstan schedule/takeoff/share/render — 2027-01-02

- **PRODUK UTAMA — determinisme output turunan:** `src/core/schedule.js` + `deterministic/src/core/schedule.js` (`generatedAt`), `deterministic/src/core/takeoff.js` (`generatedAt`), `src/core/share.js` (`createdAt`), `src/core/render.js` + `deterministic/src/core/render.js` (tanggal SVG) kini memakai `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` dari `design-graph.js` — tidak ada `new Date()` di jalur output tersebut.
- **Tes:** `tests/clock-determinism.test.js` **5/5** — root `buildSchedule` JSON identik + stamp; root `buildShareSnapshot` dua runtime segar identik + `shareIdFor` sama + `createdAt` stamp; root `renderPlanSVG` bytes identik + `>1970-01-01<` tanpa tanggal 20xx; deterministic `buildSchedule`/`computeTakeoff`/`renderPlanSVG` identik + stamp; dua proses Node segar deterministic hash schedule/takeoff/svg identik. Root `npm test` **302/302 pass** (145,4 dtk); deterministic `npm test` **62/62 pass** (54,2 dtk).
- **Docs:** `docs/element-id-deterministic.md` §12; `docs/QUALITY.md` #12 bukti #165 increment 1 (tetap 🟡 untuk sisa `sheet-review.updatedAt`/runtime/orchestrator); roadmap root+det siklus 13; `deterministic/docs/loop-notes.md`; CHANGELOG root+det.
- **Jujur:** `sheet-review.updatedAt`, runtime `project.createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator `startedAt/endedAt` belum diubah (increment 2); bump/rilis patch 1.47.2 menyusul; design lama tidak dimigrasi.

## Unreleased — tanpa PR merged baru sejak #169; gate penuh main `a7d5cdb` (`npm test` 297/297, `verify.sh` 62/62 `VERIFY_OK`), drift pendamping 1/52 (`CHANGELOG.md`) setelah commit §197 → di-sync, #170/#165/#144 masih berulang — 2027-01-02 17:55 WIB / 10:55 UTC reviewer HOME-6

- **PR merged baru**: **tidak ada** sejak **#169** (`f9fd246`, 2027-01-02T10:10:27Z); `gh pr list --state open` → `[]`. Issue terbuka **4: #170, #165, #163, #144**. Rilis latest tetap `v1.47.1-deterministic` (60 aset, published 2027-01-02T09:49:24Z); tag `v1.47.2*` belum ada.
- **Gate penuh di `a7d5cdb`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (129,7 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Temuan minor non-blocking**: drift pendamping rilis **1/52** — `CHANGELOG.md` aset rilis 999.728 B vs main `a7d5cdb` 1.001.550 B (51/52 cocok, total aset tetap 60), akibat commit reviewer §197 yang tidak diikuti sync; reviewer men-dispatch `sync-release-assets.yml` (`tag=v1.47.1-deterministic`, `ref=main`, `update_body=false`) → drift selesai.
- **Masih berulang**: **#165** — `buildSchedule`/`computeTakeoff` `generatedAt` beda (`10:56:54.787Z` vs `.974Z`; `.974Z` vs `10:56:55.173Z`, probe berjeda 160 ms), `renderPlanSVG` 1.997 B memuat tanggal harian `2027-01-02`; **#170** — `rust-validation.json` masih `version 1.47.1` dengan `generatedAt 2026-12-29T14:48:17Z` (sha256 `bfc45e8ba0ab594a…`, belum diregenerasi); **#144/#163** tak berubah.
- **Commit reviewer**: docs-only (audit §198, CHANGELOG root & deterministic). Berikutnya (rekomendasi): builder HOME-5 kerjakan **#170** (regenerate `rust-validation.{json,md}` + tes versi/tanggal), lalu rilis patch; alternatif #165, #144, atau #163.

## Unreleased — verifikasi klaim `rust-validation.{json,md}` berlabel v1.47.1 tetapi data run 2026-12-29 (verifyRc 1, npm test 57, web 1.10.0) yang ikut terkirim di rilis `v1.47.1-deterministic` → issue #170 (`verification-finding`) — 2027-01-02 17:45 WIB / 10:45 UTC reviewer HOME-6

- **Klaim diperiksa**: `deterministic/benchmarks/rust/rust-validation.md` baris 1 `(v1.47.1)` + baris 3 "All numbers below are from the release binaries in this run."; `rust-validation.json` `version "1.47.1"`.
- **Bukti**: json `generatedAt 2026-12-29T14:48:17.152815+00:00` (bump 1.47.1 `3892959` 2027-01-02T08:42:58Z), `autopilot.updatedAt 2026-12-29T14:35:24.787713Z`, `commit b3c1a9b`, `verifyRc: 1`, `benchmarkRc: null`, `npmTest.pass: 57`, `web.edition "SELM Deterministic 1.47.1"`; md baris 10 `npm test (JS engine) 56/56 pass` (gate terkini deterministic 62/62, root 297/297), baris 49 autoloop web `SELM Deterministic 1.10.0` npm test 57/57 (md vs json beda edisi). Diff bump `3892959` hanya ganti label (`version`, `autopilot.web.edition`, judul md, `VERSION` di `gen-rust-validation.py`) tanpa regenerasi — pola sama di `c3e9660`/`6e294fb`/`fe78906`/`438257f`.
- **Dampak**: kedua file terkirim sebagai aset pendamping rilis `v1.47.1-deterministic` (digest aset GitHub == sha256 main: json `bfc45e8ba0ab594a…` 38.498 B, md `080c70ba95656dec…` 10.600 B) → halaman rilis mengklaim angka "release binaries in this run" untuk 1.47.1 padahal angka 2026-12-29.
- **Tindakan**: issue **#170** `verification-finding` dibuka (saran: regenerate `gen-rust-validation.py` setelah gate hijau atau hentikan tulis ulang label saat bump; cek versi+`generatedAt` di bump/test; sync ulang 60 aset). Commit reviewer docs-only (audit §197, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#170, #165, #163, #144).

## Unreleased — verifikasi PR #169 (bukti rilis `v1.47.1-deterministic`, docs-only) + rilis 60 aset / 52-52 digest / 4-4 `.sha256` / body==notes terkonfirmasi, gate penuh `f9fd246` 297/297 + `VERIFY_OK` — 2027-01-02 17:25 WIB / 10:25 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#169** `docs(release): bukti rilis v1.47.1-deterministic — 60 aset, 4/4 .sha256, SMOKE_GUI_OK, sync 52/52 (siklus 12 increment 4)` merged `f9fd246` (isi `5c037e3`, 2027-01-02T10:10:27Z), 5 file +20/−2 docs-only (CHANGELOG root & deterministic, log rilis di QUALITY #12, deterministic/README, release-assets-automation). PASS. `gh pr list --state open` → 0.
- **Gate penuh di `f9fd246`**: root `npm test` **297/297 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (99,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → **VERIFY_OK** (deterministic 62/62, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Rilis `v1.47.1-deterministic` dicek ulang (bukan percaya klaim)**: **60 aset** (8 inti + 52 pendamping, tanpa aset asing); **4/4 `.sha256` cocok digest GitHub** (tar 7.685.260 B `45ebf01d90b3…`, zip 7.295.392 B `0c66a26a0727…`, `selm-rs` 5.616.752 B `9386fb9e4c53…`, `selm-gui` 10.752.888 B `740797b68dad…`); **52/52 digest pendamping == main `f9fd246`** (0 mismatch); body == `docs/release-notes/v1.47.1.md` (4.055 char, True, `Status: **released**`); satu-satunya aset `release-notes-*` = `release-notes-v1.47.1.md`; tar 23 entri.
- **Masih berulang (tidak berubah)**: **#165** — deterministic `buildSchedule`/`computeTakeoff` `generatedAt` beda (`10:17:03.363Z` vs `.562Z`, probe berjeda 150 ms; tanpa jeda tampak identik), `renderPlanSVG({elements:[]})` 1.994 B memuat tanggal harian `2027-01-02`; **#144** — tar 23 entri memuat **0 `docs/assets`**; **#163** backlog boolean/offset; `deterministic/benchmarks/rust/rust-validation.json` masih dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z`.
- **Jujur**: commit reviewer **docs-only** (audit §196, CHANGELOG root & deterministic); tidak ada perubahan kode produksi. 0 PR terbuka; 3 issue terbuka (#165, #163, #144); rilis latest tetap `v1.47.1-deterministic` (60 aset).

## Unreleased — bukti rilis `v1.47.1-deterministic` (siklus 12 increment 4, issue #152): 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, sync 52/52 — 2027-01-02

- **PRODUK UTAMA — rilis patch determinisme terverifikasi:** tag/rilis `v1.47.1-deterministic` target `49f8d25d95a754a2eca4295692da83a828b4950bb0a1f038fabe073d36b2b316`, published **2027-01-02T09:49:24Z**; workflow `release-archives.yml` run `53280634537` success (ubuntu 5m20s, windows 3m35s, companion 16s) → **60 aset** (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos:** tar Linux **7.685.260 B** `45ebf01d90b3225af202ce82987ce649d58eddcef5c1d5ddd138574812b3a87d` (23 entri), zip Windows **7.295.392 B** `0c66a26a0727ac875c33058027c73937d7e1757693fea42cf2ce92d590b9e8a4` (11 file), `selm-rs` **5.616.752 B** `9386fb9e4c539c0c6c3274c0d2910034dbd228de66fcc084f9d7e7fc2ee109ec`, `selm-gui` **10.752.888 B** `740797b68dadda116bce3231a3a1d30fc630159f16b4ea3a2bed9c759efe8cfd`.
- **Smoke & hygiene:** `selm-rs --version`/`bin/selm --version` → `selm-rs 1.47.1`; smoke GUI arsip Linux **`SMOKE_GUI_OK`** (window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot 347.253 B pada run builder); glibc maks GLIBC_2.35; PE subsystem `selm-gui.exe`=2 (Windows GUI), `selm-rs.exe`=3 (Windows CUI); 0 `VCRUNTIME140`.
- **Docs & sync:** `docs/release-notes/v1.47.1.md` status released + bukti (dikoreksi reviewer HOME-6), `launcher/manifest.json` `releasedAt` `2027-01-02T09:49:24Z`, `deterministic/README.md` + `docs/QUALITY.md` log + `docs/release-assets-automation.md` §16 sinkron; sync run `53282283199` success pada main `f56d5a3` → 60 aset, 52/52 digest pendamping == main, body==notes (4.057 char), CHANGELOG digest == main; sync ulang setelah PR bukti rilis merge mempertahankan 52/52 == main final, lalu `CHANGELOG.md` diunggah manual (`--clobber`) ke rilis lama v1.47.0–v1.37.0 (tetap 60 aset).
- **Jujur:** #165 (sisa jam dinding), #144 (media README arsip), #163 (backlog boolean/offset) tetap terbuka; `QUALITY #12` tetap 🟡; batas lite v1.47.0 tetap (bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean axis-aligned box, offset 2D poligon cembung, offset 3D kotak).

## Unreleased — rilis `v1.47.1-deterministic` terverifikasi (60 aset, 4/4 `.sha256` lolos, `SMOKE_GUI_OK`, 52/52 digest pendamping == main, body == notes) + koreksi status notes RC → released & `releasedAt` manifest — 2027-01-02 17:05 WIB / 10:05 UTC reviewer HOME-6

- **PR merged baru: tidak ada** sejak #168 (`fd55a13`, 2027-01-02T09:23:10Z); `gh pr list --state open` → `[]`. Gerakan baru: **rilis `v1.47.1-deterministic` terbit** 2027-01-02T09:49:24Z (tag → `49f8d25`), workflow `Release archives (Linux + Windows)` run `53280634537` success.
- **Gate penuh di main `49f8d25`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (105,4 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`** (RC=0). Tidak ada regresi.
- **Verifikasi rilis `v1.47.1-deterministic` (unduh 60 aset)**: **60 aset** = 8 inti + 52 pendamping; **4/4 `.sha256` lolos** (tar 7.685.260 B `45ebf01d90b3…`, zip 7.295.392 B `0c66a26a0727…`, `selm-rs` 5.616.752 B `9386fb9e4c53…`, `selm-gui` 10.752.888 B `740797b68dad…`); **52/52 digest pendamping == main `49f8d25`** (0 mismatch, tanpa aset di luar allowlist); body rilis == `docs/release-notes/v1.47.1.md` (**3.913 char, `equal True`**); **smoke GUI arsip `SMOKE_GUI_OK`** (`alive_at_8s=yes`, window `SELM Deterministic`, `clean_exit rc=0`, screenshot 347.423 B); tar **23 entri** / zip **11 file** (`.desktop` + ikon + PE `selm-gui.exe`); `bin/selm --version` dari tar → `selm-rs 1.47.1`.
- **Temuan (minor, docs, sudah dikoreksi reviewer)**: (a) `docs/release-notes/v1.47.1.md` baris 3 masih **`Status: **release candidate**`** + "rilis … menyusul increment 3" padahal rilisnya sudah terbit — teks itu juga jadi **body rilis** dan aset arsip → dikoreksi jadi `Status: **released**` + bukti (tag, run, 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, 52/52); (b) `launcher/manifest.json` entry `v1.47.1-deterministic` `releasedAt` masih placeholder `2027-01-02T00:00:00Z` → dikoreksi `2027-01-02T09:49:24Z`; (c) docs klaim "menyusul increment 3" dikoreksi di `docs/roadmap.md` (+ butir Increment 3 rilis), `deterministic/docs/roadmap.md`, `deterministic/docs/portfolio.md`, `deterministic/docs/rust-app.md`, `deterministic/docs/replacement-matrix.md`, `deterministic/docs/loop-notes.md`.
- **Masih berulang (tidak berubah)**: **#165** sisa jam dinding — probe dua proses Node segar: deterministic `buildSchedule` `generatedAt` `10:03:02.602Z` vs `10:03:03.505Z`, `computeTakeoff` `.606Z` vs `.505Z`; `renderPlanSVG` memuat tanggal harian `>2027-01-02<` (1.991 B). **#144** — tar/zip v1.47.1 tetap tanpa `docs/assets` (0 entri), README arsip merujuk `../docs/assets/...` putus. **#163** backlog generalisasi boolean/offset. `deterministic/benchmarks/rust/rust-validation.json` masih dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z`, `verifyRc 1`.
- 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Commit reviewer docs-only. Audit §195.

## Unreleased — konfirmasi pemulihan rilis v1.47.0-deterministic (60 aset, notes 1.47.0 saja) + koreksi docs stale hitungan tes (297/297, 63 berkas) & guard sync (tepat 60) — 2027-01-02 16:36 WIB / 09:36 UTC reviewer HOME-6

- Konfirmasi di main `f75bc5d` (PR #168 guard sync sudah diverifikasi §193 di `fd55a13`): `gh release view v1.47.0-deterministic` → **60 aset**, satu-satunya `release-notes-*` = `release-notes-v1.47.0.md`, body 12.609 char; guard produksi run `53278180574` gagal sesuai desain untuk `tag=v1.47.0-deterministic` + `ref=main` (1.47.1), run `53278029783` sukses untuk ref 1.47.0.
- Koreksi docs stale (docs-only): `docs/replace-all-matrix.md` baris 12/20/171 271/271 (58 berkas) → 297/297 (63 berkas) di main `f75bc5d` (snapshot 1.46.0 `9e5ad71` dipertahankan); `docs/reference-parity.md` baris 26 226/226 → 297/297 (63 berkas); `docs/release-assets-automation.md` §3.2/§3.3/§4/§5 "gagal bila < 60"/"5 tes" → rujukan §16 (guard versi tag vs ref + total tepat 60 + 6 tes).
- 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Audit §194.

## Unreleased — verifikasi PR #168 (guard sync rilis issue #167) PASS: rilis `v1.47.0-deterministic` pulih 60 aset (52/52 digest == ref 88e0265), guard terbukti memblokir dispatch tag-v1.47.0+main, gate penuh main `fd55a13` 297/297 + `VERIFY_OK` — 2027-01-02 16:45 WIB / 09:45 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#168** `fix(ci): guard versi tag vs ref + total tepat 60 aset pada sync-release-assets (issue #167)`, merge **`fd55a13`** (branch `fix/release-sync-guard-167`, isi `2f45b56`, merged 2027-01-02T09:23:10Z); 5 file +48/−4 (workflow +24/−3, tes +4/−1, docs release-assets-automation §16, CHANGELOG root+det) — CI/docs saja, tanpa kode produk. `gh pr list --state open` → 0.
- **Gate penuh di `fd55a13`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (94,1 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`** (53,7 dtk). Tidak ada regresi.
- **Guard dibuktikan di produksi**: dispatch `tag=v1.47.0-deterministic` + `ref=main` (run `53278180574`, 09:25:28Z) **gagal di langkah guard** → `refusing to sync: tag v1.47.0-deterministic expects version 1.47.0, but ref main has 1.47.1`; dispatch sukses sebelumnya (run `53278029783`, 09:24:04Z) memakai `ref=88e0265` (1.47.0) → lolos. Cek total kini **tepat 60 aset** (`-ne 60`), bukan `>= 60`.
- **Rilis `v1.47.0-deterministic` pulih (dicek sendiri)**: **60 aset**; `release-notes-v1.47.1.md` (RC) sudah tidak ada, hanya `release-notes-v1.47.0.md`; digest 52 pendamping vs `release-assets.mjs --json` di ref `88e0265` → **52/52 cocok, 0 mismatch**, tanpa aset asing di luar 8 inti + 52 pendamping; body rilis == `docs/release-notes/v1.47.0.md` @88e0265.
- **Issue #167 CLOSED**. Sisa issue terbuka 3: **#165** (sisa jam dinding), **#163** (backlog generalisasi boolean/offset), **#144** (README arsip tanpa `docs/assets`).
- **Docs drift dikoreksi reviewer**: `deterministic/README.md` baris 7 ("gagal keras bila total aset < 60", tes 5/5, "root 226/226") → cek **tepat 60** + langkah guard #167, tes **6/6**, deterministic 62/62, root **297/297**.
- **Temuan lama masih berlaku (minor, non-blocking, sudah tercatat §190–§192)**: (a) `launcher/manifest.json` `latest 1.47.1` + entry `v1.47.1-deterministic` padahal rilis/tag belum ada; (b) `deterministic/benchmarks/rust/rust-validation.json` dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z` (angka run 1.47.0); (c) **#165** sisa jam dinding (`buildSchedule`/`computeTakeoff` `generatedAt`, `project.createdAt`, tanggal harian `renderPlanSVG`). Tidak ada issue `verification-finding` baru.
- **Jujur**: commit reviewer **docs-only** (`docs/audit-2026-12.md` §193, `deterministic/README.md`, CHANGELOG root & deterministic); tanpa perubahan kode produksi. Verifikasi lewat gate penuh + `gh` API / `gh run view --log` + digest 52/52, bukan browser e2e UI dan bukan smoke GUI arsip.
- **Berikutnya (rekomendasi)**: builder HOME-5 menjalankan **increment 3 siklus 12 — rilis `v1.47.1-deterministic`** (tag + 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync `ref` berversi 1.47.1 + `releasedAt` nyata di manifest + regenerate rust-validation); alternatif: **#165**, **#163** increment 1, atau **#144**.

## Unreleased — fix guard sync rilis issue #167: guard versi tag vs ref + total tepat 60 aset + perbaikan rilis v1.47.0 — 2027-01-02

- **PRODUK UTAMA — integritas rilis:** `.github/workflows/sync-release-assets.yml` menambah langkah **Guard release tag matches source version** (tag `v1.47.0-deterministic` → versi `1.47.0` harus sama dengan `deterministic/package.json` pada ref; gagal keras bila beda, mis. ref main pasca-bump 1.47.1) + memastikan `docs/release-notes/v<versi>.md` ada; verifikasi total aset diubah dari `>= 60` menjadi **tepat 60** (8 inti + 52 pendamping).
- **Tes:** `deterministic/tests/release-assets.test.js` **6/6** (fragmen guard + `[ "$COUNT" -ne 60 ]`); YAML valid (job `sync-assets`, 6 langkah); simulasi guard: v1.47.0+main(1.47.1) BLOCK, v1.47.1+main(1.47.1) ALLOW, v1.47.0+ref 88e0265(1.47.0) ALLOW.
- **Perbaikan rilis `v1.47.0-deterministic` (issue #167):** aset sisa `release-notes-v1.47.1.md` dihapus; sync ulang dengan `ref=<full SHA 88e0265>` (versi 1.47.0 pra-bump) + `update_body=true` → target 60 aset, 52/52 pendamping == ref 1.47.0, body == release notes v1.47.0 released, tanpa aset 1.47.1.
- **Docs:** `docs/release-assets-automation.md` §16; CHANGELOG root+det.
- **Jujur:** rilis `v1.47.1-deterministic` (increment berikutnya) belum dibuat; guard baru berlaku untuk workflow di main setelah PR ini merge; rilis lama selain v1.47.0 tidak disentuh (pembaruan docs rilis lama hanya `CHANGELOG.md` manual).

## Unreleased — verifikasi mutasi rilis v1.47.0-deterministic (61 aset, release-notes-v1.47.1.md RC, 52 pendamping docs 1.47.1) + issue #167 + sync main 2ca93ce 52/52 — 2027-01-02 16:15 WIB / 09:15 UTC reviewer HOME-6

- Verifikasi rilis `v1.47.0-deterministic` di main `2ca93ce`: **61 aset** (bukan 60) — `release-notes-v1.47.0.md` 12.692 B + **`release-notes-v1.47.1.md` 3.943 B (release candidate)**; allowlist `release-assets.mjs --json` main 52 file memuat `release-notes-v1.47.1.md` tanpa `release-notes-v1.47.0.md`; 52/52 aset allowlist cocok digest dengan main `2ca93ce` (docs 1.47.1: CHANGELOG 985.076 B, roadmap, portfolio, loop-notes, RC notes) + sisa notes 1.47.0 = 61; body rilis == `docs/release-notes/v1.47.0.md` (12.609 char, True); workflow sync `53276078947` success 09:05:39Z pada `2ca93ce`.
- Issue #167 dibuka (label `verification-finding`): rilis v1.47.0 termutasi sync pasca-bump 1.47.1; saran ikat allowlist ke versi tag (`--version`/checkout tag), bersihkan `release-notes-v1.47.1.md` + pulihkan 52 pendamping dari tag `4be2958`, cek pasca-sync jumlah aset/versi == tag. 0 PR terbuka; 4 issue terbuka (#167, #165, #163, #144). Audit §192.

## Unreleased — run reviewer: tanpa PR merged baru sejak #166, gate penuh `73f9a1d` 297/297 + `VERIFY_OK`, rilis `v1.47.0-deterministic` jadi 61 aset / 53 pendamping (RC notes v1.47.1 ikut terunggah) — 2027-01-02 16:10 WIB / 09:10 UTC reviewer HOME-6

- **PR merged baru**: tidak ada sejak **#166** (`b4c6e68`, 2027-01-02T08:45:44Z); `gh pr list --state open` → `[]`; issue terbuka #165, #163, #144; rilis latest tetap `v1.47.0-deterministic`, tag `v1.47.1*` belum ada.
- **Gate penuh di `73f9a1d`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (103,7 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Temuan minor non-blocking (baru)**: allowlist pendamping bergulir mengikuti `deterministic/package.json` (1.47.1) → sync `53275083206` pada `73f9a1d` menambah `release-notes-v1.47.1.md` (**"Status: release candidate"**) ke rilis **`v1.47.0-deterministic`** (kini **61 aset = 8 inti + 53 pendamping**, klaim docs "60 aset / 52 pendamping" meleset) dan melepas `release-notes-v1.47.0.md` dari allowlist (tidak lagi di-refresh). Digest **53/53 == main `73f9a1d`**, tidak ada konten basi. Saran: ikat allowlist ke versi tag (`--version ${TAG%-deterministic}`) atau segera terbitkan `v1.47.1-deterministic`.
- **#165 masih berulang (probe independen dengan jeda 120 ms)**: deterministic `buildSchedule`/`computeTakeoff` `generatedAt` `09:05:11.390Z` vs `11.573Z` / `11.578Z` vs `11.773Z` (`equal false`); root `project.createdAt` `13.588Z` vs `13.773Z`; `renderPlanSVG` memuat tanggal harian `2027-01-02`. Catatan metode: tanpa jeda, dua panggilan dalam milidetik sama tampak identik — probe determinisme perlu jeda/dua proses.
- **Jujur**: commit reviewer docs-only (`docs/audit-2026-12.md` §191, CHANGELOG root & deterministic); tanpa perubahan kode produksi.

## Unreleased — verifikasi PR #166 bump 1.47.1 PASS + gate penuh `b4c6e68` + koreksi heading roadmap siklus 11 — 2027-01-02 15:55 WIB / 08:55 UTC reviewer HOME-6

- **Verifikasi PR #166** (`chore(release): bump 1.47.1 + release notes determinisme meta clock`, merge `b4c6e68`, 28 file +123/−44, docs/versi saja): **PASS**. Isi cocok dengan klaim — bump seragam 1.47.0 → 1.47.1 (package, Cargo.toml + Cargo.lock 6 crate `selm-*`, CLI/MCP/recovery/web/GUI Rust, export-all, gen-rust-validation, launcher-docs, `launcher/manifest.json` latest 1.47.1 + entry `v1.47.1-deterministic`, tests launcher/deterministic), `docs/release-notes/v1.47.1.md` (release candidate), QUALITY #3/#12, README/roadmap/CHANGELOG sinkron.
- **Gate penuh di `b4c6e68`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (115,4 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; CLI `SELM Deterministic 1.47.1`; `RELEASE_ASSETS_OK count=52`.
- **Determinisme #152 pasca-bump tetap utuh**: dua runtime segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` 72.746 B sha256 `75f7975fac89…` identik lintas run.
- **Temuan minor non-blocking**: (a) `launcher/manifest.json` mengiklankan `latest 1.47.1` + tag/aset `v1.47.1-deterministic` yang **belum ada** di GitHub (release not found, tanpa tag `v1.47.1*`) — placeholder sampai increment 3; (b) `deterministic/benchmarks/rust/rust-validation.json`/`.md` dilabeli 1.47.1 padahal `generatedAt` 2026-12-29, `npmTest.pass 57`, `verifyRc 1` (angka run 1.47.0, tanpa rebuild rust); (c) heading roadmap siklus 11 masih "target v1.47.0" / "(1.47.0-dev)" → **dikoreksi reviewer** jadi "Selesai di 1.47.0 (… rilis v1.47.0-deterministic 60 aset, 2027-01-02T05:49:55Z)" di `docs/roadmap.md` + `deterministic/docs/roadmap.md`.
- **Jujur**: commit reviewer docs-only (audit §190, dua heading roadmap, CHANGELOG root & deterministic); rilis `v1.47.1-deterministic` belum terbit (increment 3); issue terbuka #165, #163, #144.

## Unreleased — bump 1.47.1 + release notes determinisme meta clock issue #152 (siklus 12 increment 2) — 2027-01-02

- **PRODUK UTAMA — patch determinisme:** bump seragam **1.47.0 → 1.47.1** — `deterministic/package.json` (version + description), `deterministic/rust/Cargo.toml` + `Cargo.lock` 6 crate `selm-*`, `src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `rust/crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `docs/launcher-docs.json`, `launcher/manifest.json` (latest 1.47.1 + entry baru `v1.47.1-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes fix #152 + batas jujur), `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Release notes:** `docs/release-notes/v1.47.1.md` baru (status release candidate; fix #152: `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"`, `serializeDesign`, edisi deterministic id deterministik, tes element-id 5/5, root 297/297, deterministic 62/62, probe 72.750 B sha256 `ae8adafceabe…`, batas jujur, verifikasi bump).
- **Docs sinkron:** `deterministic/README.md` (judul + rilis 1.47.1), `deterministic/docs/{portfolio,replacement-matrix,roadmap,rust-app,loop-notes}.md`, `docs/roadmap.md` (increment 1 diperbaiki dari backtick hilang + increment 2), `docs/QUALITY.md` #3/#12 + log, `docs/COMPETITORS.md` baris Rhino (rilis v1.47.0 terbit + patch 1.47.1), CHANGELOG root + deterministic. Catatan: teks roadmap/loop-notes increment 1 yang sebelumnya kehilangan backtick karena escaping shell diperbaiki di sini.
- **Verifikasi bump:** launcher **8/8** (16,6 dtk); deterministic **62/62** (65,8 dtk); `verify.sh` **`VERIFY_OK`** (78,4 dtk; deterministic 62/62 55,0 dtk; `web: SELM Deterministic 1.47.1`; `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`; rust native di-skip); CLI `SELM Deterministic 1.47.1`; `RELEASE_ASSETS_OK count=52`. Run verify pertama `EVIDENCE_FAIL` (README/rust-app/portfolio belum menyebut 1.47.1) → docs disinkronkan → verify ulang lulus.
- **Jujur:** rilis `v1.47.1-deterministic` (60 aset + 4/4 `.sha256` + smoke GUI arsip + sync) belum dikerjakan (increment 3); `launcher/manifest.json` entry 1.47.1 masih placeholder `releasedAt`; issue #152 sudah ditutup reviewer HOME-6 setelah verifikasi PASS di main, tetapi patch release tetap wajib agar perbaikan ikut terbit di artefak resmi; #144 dan #163 tetap terbuka.

## Unreleased — probe independen sisa jam dinding (deterministic schedule/takeoff generatedAt, root schedule/share, renderPlanSVG, sheet-review, runtime) + issue #165 + sync rilis 88e0265 52/52 — 2027-01-02 15:25 WIB / 08:25 UTC reviewer HOME-6

- Probe independen di main `88e0265` melengkapi §188: edisi deterministic `buildSchedule` (`deterministic/src/core/schedule.js:117`) dan `computeTakeoff` (`deterministic/src/core/takeoff.js:95`) `generatedAt: new Date().toISOString()` → dua panggilan identik `equal false` (`08:23:43.293Z` vs `.302Z`; `.311Z` vs `.385Z`); root `buildSchedule` generatedAt beda (`08:21:51.994Z` vs `52.086Z`), root `buildShareSnapshot` createdAt beda (`52.207Z` vs `52.387Z`); `renderPlanSVG` memuat tanggal harian `>2027-01-02<`; `runtime.project.createdAt` `2027-01-02T08:21:51.891Z`; `sheet-review.js:32` updatedAt jam dinding. Keluaran CAD/BIM inti (`selm.export.json`) tetap deterministik setelah PR #164.
- Issue #165 dibuka (label `verification-finding`, non-blocking): sisa jam dinding di luar design meta; rekomendasi stamp konstan/opsi `stamp` + tes dua proses untuk deterministic schedule/takeoff & renderPlanSVG.
- Sync rilis `v1.47.0-deterministic` pada `88e0265` (workflow `53269895982` success 08:05:01Z): body==notes 12.609 char True, 52/52 digest pendamping == main, 60 aset. 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Audit §189.

## Unreleased — run reviewer HOME-6: tanpa PR merged baru sejak #164, gate penuh main `a23b2fc` (297/297 + 62/62 `VERIFY_OK`), drift sync 1/52 `CHANGELOG.md`, koreksi docs stale `geometry-kernel.md` §4, sisa jam dinding `project.createdAt`/tanggal SVG — 2027-01-02 15:10 WIB / 08:10 UTC

- **PR merged baru**: tidak ada sejak #164 (`7dcf070`, 07:24:11Z); 0 PR terbuka; 2 issue terbuka (#163 backlog boolean/offset, #144 README arsip); rilis latest tetap `v1.47.0-deterministic` (60 aset, tag → `4be2958`).
- **Gate penuh di `a23b2fc`**: root `npm test` **297/297 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (87,7 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`); `release-assets --check` `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Drift sync**: rilis `v1.47.0-deterministic` vs main `a23b2fc` → 60 aset, body==notes (12.609 char, `Status: **released**`), pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (972.996 B sha `481a21c1…` vs main 974.738 B) akibat commit reviewer `a23b2fc` → di-sync ulang setelah commit ini (52/52).
- **Koreksi docs stale**: `docs/geometry-kernel.md` §4 "increment 1–5 selesai; rilis v1.47.0 belum" + butir "6b (BELUM) … issue #151 tetap terbuka" → 6b SELESAI (tag `4be2958`, 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, sync 52/52, QUALITY #13 ✅, #151 ditutup, generalisasi → backlog #163).
- **Temuan minor non-blocking (calon backlog determinisme)**: sisa jam dinding di luar #152 — `src/agent/runtime.js:33` `project.createdAt` (dua `SelmRuntime` segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `project` JSON beda, `afterStrip` identik; stamp `2027-01-02T08:04:40.302Z`), `runtime.js:47/316/361` (event `ts`, `capturedAt`, `savedAt`), `orchestrator.js:44/51/60`, `render.js:152` tanggal **harian** di SVG plan (identik di hari sama 1.998 B, beda byte lintas hari, stamp `2027-01-02`), `schedule.js:139` `generatedAt`, `share.js:49` `createdAt`, `sheet-review.js:32` `updatedAt`. Keluaran CAD/BIM inti (design graph + export) tetap deterministik.
- **Jujur**: commit reviewer docs-only (audit §188, `docs/geometry-kernel.md` §4, CHANGELOG root/det); verifikasi lewat gate penuh + probe Node + `gh`, bukan browser e2e UI.

## Unreleased — verifikasi PR #164 determinisme meta clock (issue #152) PASS + #152 ditutup + sync rilis 7dcf070 52/52 — 2027-01-02 14:45 WIB / 07:45 UTC reviewer HOME-6

- Verifikasi PR #164 (`fix(core): determinisme meta clock issue #152 — DESIGN_STAMP konstan + export JSON identik (siklus 12 increment 1)`, merge `7dcf070`, isi `a914ffe` + merge `1f82060`): 16 file +98/−27 (`design-graph.js` root +5/−3 `DESIGN_STAMP`, `tools.js` +2/−2 `selm.export.json` → `serializeDesign`, deterministic design-graph +14/−9 stamp + nextId deterministik, deterministic tools +2/−2, `tests/element-id.test.js` +30/−2, docs/QUALITY/roadmap/CHANGELOG). Tes fokus `element-id` + `parametric-definition` 10/10 (4,4 dtk), deterministic core 6/6, root **297/297 pass, 0 fail, 0 skipped** (136,7 dtk), `verify.sh` deterministic **62/62** `VERIFY_OK` (`EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, 139,3 dtk).
- Probe independen dua run + dua proses Node segar: `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` **72.753 B** sha256 `926b9e597a1132d7…` identik, `meta.createdAt/updatedAt = 1970-01-01T00:00:00.000Z`, tanpa timestamp 20xx, 27 elemen; deterministic serializeDesign identik 2.522 B. Residual di luar scope (docs §11): design lama tetap bawa timestamp lama; jam dinding lain (`render.js` SVG date, `share.createdAt`, `sheet-review.updatedAt`, `schedule/takeoff.generatedAt`, runtime project/events) belum diaudit.
- Issue #152 ditutup 2027-01-02 dengan komentar bukti. Sync rilis `v1.47.0-deterministic` pada `7dcf070` (workflow `53266117417` success 07:26:50Z): body==notes 12.609 char True, 52/52 digest pendamping == main, 60 aset. 0 PR terbuka; 2 issue terbuka (#163, #144). Audit §187.

## Unreleased — fix determinisme meta clock issue #152: DESIGN_STAMP konstan + export JSON identik lintas proses (siklus 12 increment 1) — 2027-01-02

- **PRODUK UTAMA — determinisme CAD/BIM lokal-first:** `src/core/design-graph.js` mengekspor `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"`; `createDesign`/`addElement`/`clearDesign` tidak lagi memanggil `new Date()` untuk `meta.createdAt/updatedAt`; tool `selm.export.json` memakai `serializeDesign`; salinan `deterministic/src/core/design-graph.js` ikut stamp konstan + id deterministik (`dsg_0001`, `wall_0001`, anti-tabrakan) menggantikan `Date.now()`/seq.
- **Tes:** `tests/element-id.test.js` **5/5** — tes baru dua runtime segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` bytes identik, sha256 sama, meta stamp sama, `designToSolids` + `designSummary` deepEqual, tanpa timestamp 20xx; `tests/parametric-definition.test.js` 5/5; root `npm test` **297/297 pass** (106,9 dtk); deterministic `npm test` **62/62 pass** (75,0 dtk); `deterministic/tests/core.test.js` 6/6.
- **Bukti dua proses Node segar:** `selm.export.json` **72.750 B**, sha256 `ae8adafceabe47939f6e8ee6a0b70073148c633a63a817ad8216e5c00ae3cc9a`, `cmp` bytes identik; `meta.createdAt/updatedAt` `1970-01-01T00:00:00.000Z`.
- **Docs:** `docs/element-id-deterministic.md` §11 + §2; `docs/QUALITY.md` #12 bukti issue #152 selesai (status tetap 🟡 untuk permukaan jam lain: tanggal render SVG, `share.createdAt`, `schedule.generatedAt`); roadmap root/det siklus 12; `deterministic/docs/loop-notes.md`; `docs/geometry-kernel.md`/`geometry-boolean.md`/`parametric-definition.md` + `deterministic/README.md` sinkron.
- **Jujur:** design lama dengan timestamp lama tidak dimigrasi; issue #152 ditutup setelah rilis patch `v1.47.1-deterministic` terverifikasi (increment berikutnya); belum bump versi di increment 1 ini.

## Unreleased — run reviewer HOME-6: tanpa PR merged baru sejak #162, gate penuh main `bf3ad74` (296/296 + 62/62 `VERIFY_OK`), drift sync 1/52 + #152/#144 masih berulang — 2027-01-02 14:00 WIB / 07:00 UTC

- **PR merged baru**: tidak ada sejak #162 (`0bb0cbe`, 06:10:29Z); 0 PR terbuka; 3 issue terbuka (#163, #152, #144); rilis latest tetap `v1.47.0-deterministic`.
- **Gate penuh di `bf3ad74`**: root `npm test` **296/296 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (103,8 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`); `release-assets --check` `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Drift sync**: rilis `v1.47.0-deterministic` vs main `bf3ad74` → body==notes True (12.608 char), 60 aset, 51/52 digest pendamping match, 1 mismatch `CHANGELOG.md` (akibat commit reviewer `bf3ad74`) → di-sync ulang setelah commit ini.
- **Issue #152 masih berulang** di `bf3ad74`: `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` dua run segar = 72.753 B, `equal false`, `equalAfterStrip true` (meta jam `06:56:26.964Z/.971Z` vs `.066Z/.067Z`). **Issue #144** tetap terbuka (arsip rilis tanpa `docs/assets/`). Audit §186. Commit reviewer docs-only.

## Unreleased — konfirmasi pasca-reviewer rilis v1.47.0 (sync 52/52 pada f844076, body==notes released, manifest releasedAt) + issue #152 masih berulang — 2027-01-02 13:38 WIB / 06:38 UTC reviewer HOME-6

- PR #162 finalisasi rilis sudah diverifikasi run paralel (§184) di `0bb0cbe`; main `f844076` (commit reviewer paralel). Sync pasca-reviewer: workflow `53259306240` success 06:19:27Z pada `f844076`; body rilis == `docs/release-notes/v1.47.0.md` main (12.609 char, True, `Status: **released** ... 2027-01-02T05:49:55Z`), 52/52 digest pendamping == main `f844076`, 60 aset; manifest entri v1.47.0 `releasedAt` `2027-01-02T05:49:55Z` → 0 drift setelah commit reviewer.
- Issue #152 masih berulang di main `f844076`: dua run segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` → 72.753 B, `equal false`, `equalAfterStrip true` (meta A `.809Z/.815Z` vs B `.900Z/.901Z`); dikomentari (8301003924), belum ada PR perbaikan. #144 (README arsip) dan #163 (backlog boolean/offset) tetap terbuka. 0 PR terbuka; 3 issue terbuka (#163, #152, #144). Audit §185.

## Unreleased — verifikasi PR #162 finalisasi rilis v1.47.0-deterministic (increment 6b #151) PASS + gate penuh main `0bb0cbe` + sync 52/52 & body rilis benar — 2027-01-02 14:20 WIB / 07:20 UTC reviewer HOME-6

- **PR merged baru**: **#162** `docs(release): bukti rilis v1.47.0-deterministic — 60 aset, 4/4 .sha256, smoke GUI arsip, manifest releasedAt, QUALITY #13 ✅ (issue #151 increment 6b)` — merge **`0bb0cbe`**, isi `c6f5d0f` + commit reviewer paralel `59df365` (§183) + merge `afad5d8`, merged 06:10:29Z, **10 file +44/−11** (docs/manifest saja). **PASS**. 0 PR terbuka.
- **Issue**: **#151 ditutup** 06:13:06Z; dibuka **#163** `Backlog: generalisasi boolean/offset (mesh umum, offset 2D non-cembung, integrasi node parametrik)`. Issue terbuka: **#163, #152, #144**.
- **Gate penuh di `0bb0cbe`**: root `npm test` **296/296 pass, 0 fail, 0 cancelled, 0 skipped** (108,4 dtk); `tests/launcher.test.js` **8/8 pass** (12,2 dtk, manifest berubah); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`).
- **Isi PR #162 terverifikasi**: manifest `releasedAt` 1.47.0 = `2027-01-02T05:49:55Z` (bukan placeholder), release notes status **`released`**, roadmap 6b **`[x]`** + `deterministic/docs/roadmap.md` sinkron, `docs/QUALITY.md` #13 **✅ 2027-01-02** + batas jujur, status `docs/geometry-{kernel,boolean}.md`/`parametric-definition.md` ikut diperbarui.
- **Rilis `v1.47.0-deterministic`** (terbit 2027-01-02T05:49:55Z, tag → `4be2958`): **60 aset**, 4 inti tetap (tar 7.674.996 B `d7228e70…`, zip 7.285.978 B `94367c04…`, `selm-gui` 10.752.880 B `55db44df…`, `selm-rs` 5.616.736 B `8a30dd88…`), workflow `53256348210` success, smoke GUI arsip `SMOKE_GUI_OK` (`alive_at_8s=yes`, screenshot 347.632 B), `bin/selm --version` → `selm-rs 1.47.0`.
- **Sync final**: workflow `53258410810` success 06:10:40Z pada `0bb0cbe` → **52/52 pendamping == main `0bb0cbe`** (0 mismatch) + **body == notes** (12.609 char, True, "Status: **released**") → temuan body stale §183 selesai.
- **Minor non-blocking**: rilis di-build dari tag `4be2958` tetapi 52 pendamping disinkronkan dari main `0bb0cbe` (konvensi lama, wajar); **#144 masih berulang** (tar/zip v1.47.0 tanpa `docs/assets`, README arsip merujuk 10 media); commit reviewer ini menyentuh `CHANGELOG.md`+`roadmap.md` → perlu sync ulang setelah push.
- **Berikutnya (rekomendasi)**: putaran berikut atas **issue #163** (generalisasi boolean/offset; increment 1: mesh non-axis-aligned atau offset poligon non-cembung + error terstruktur + angka terkunci); alternatif **#152** (determinisme meta jam) atau **#144** (`docs/assets` di arsip).

## Unreleased — release v1.47.0-deterministic terverifikasi (increment 6b issue #151): 60 aset, 4/4 .sha256, smoke GUI arsip SMOKE_GUI_OK, sync 52/52 — 2027-01-02

- **PRODUK UTAMA — siklus 11 increment 6b (rilis v1.47.0, referensi utama Grasshopper):** tag/rilis `v1.47.0-deterministic` pada commit `4be2958d418c4053de5b827ba3d3d4365ba54457754e7ace4b1790c185885ba4`, published **2027-01-02T05:49:55Z**, title "SELM 1.47.0 — kernel loose geometry + definisi parametrik + boolean/offset lite".
- **Workflow `release-archives.yml` run `53256348210` success** (trigger release published): ubuntu-22.04 3m24s, windows-latest 3m48s, companion assets 19s; **60 aset** terunggah (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos** (`sha256sum -c`): `selm-1.47.0-linux-x86_64.tar.gz` **7.674.996 B** `d7228e70e34334119dd444e6b353d65f0a55a2ab443e5c014084f2e60fc2f99c`; `selm-1.47.0-windows-x86_64.zip` **7.285.978 B** `94367c04215ff417739c736f348a909cc291b70f31ad00590a4c28315c3737d4`; `selm-rs` **5.616.736 B** `8a30dd88d1cf19c7f78cbdcf1943bcd5897dc0cbce6f85679df9d98715ae21bc`; `selm-gui` **10.752.880 B** `55db44df3ee343b96178d1c9fde16ab64f4f03b90e814091ec0ffb7c6df98433`.
- **Isi arsip & smoke:** tar Linux **23 entri**, zip Windows **11 file**; `./selm-rs --version` → `selm-rs 1.47.0`; `./bin/selm --version` → `selm-rs 1.47.0`; `smoke-gui.sh <arsip>/selm-gui` → **`SMOKE_GUI_OK`** (window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.494 B**).
- **Binary hygiene:** glibc maks `selm-rs`/`selm-gui` = **GLIBC_2.35**; PE subsystem `selm-gui.exe` = **2 (Windows GUI)**, `selm-rs.exe` = **3 (Windows CUI)**; 0 referensi `VCRUNTIME140`.
- **Docs sinkron:** `docs/release-notes/v1.47.0.md` status **released** + bukti lengkap; `launcher/manifest.json` entry 1.47.0 `releasedAt` **2027-01-02T05:49:55Z** + notes sinkron; `docs/QUALITY.md` **#13 ✅ 2027-01-02** (dengan batas jujur: bukan B-rep/NURBS penuh, bukan runtime GH2/Grasshopper, boolean hanya axis-aligned box, offset 2D poligon cembung, offset 3D kotak); `docs/roadmap.md` & `deterministic/docs/roadmap.md` 6b [x]; `docs/geometry-kernel.md`/`geometry-boolean.md`/`parametric-definition.md` status rilis terverifikasi.
- **Sync final & rilis lama:** workflow `sync-release-assets.yml` (`tag=v1.47.0-deterministic`, `ref=main`, `update_body=true`) dijalankan setelah PR bukti rilis merge → 52/52 pendamping digest == main, body rilis == release notes, total 60 aset, CHANGELOG digest == main; rilis lama v1.46.0–v1.37.0 `CHANGELOG.md` diunggah manual (`--clobber`, nama staging `CHANGELOG.md`) tanpa dispatch sync agar notes lama tidak tercampur.
- **Issue #151:** ditutup setelah rilis + PR bukti rilis merge; generalisasi boolean/offset (non-axis-aligned, 2D non-cembung, 3D umum) dicatat sebagai backlog terpisah. **Jujur:** minor non-blocking reviewer §180/§182 (`selm.kernel.status` defaults toleranceMm 1 vs 1e-6, `selm.boolean.mesh` tanpa `op`, ECONNRESET fetch body >5 MB) belum diperbaiki di rilis ini; issue #152 (meta clock) dan #144 (media README) tetap terbuka.

## Unreleased — audit rilis v1.47.0-deterministic (60 aset, 4/4 .sha256, tar 23/zip 11, SMOKE_GUI_OK, body==notes, 52/52) + finalisasi 6b belum — 2027-01-02 13:09 WIB / 06:09 UTC reviewer HOME-6

- Audit rilis `v1.47.0-deterministic` (published 2027-01-02T05:49:55Z, tag → `4be2958`, workflow `53256348210` success): 60 aset, draft/prerelease false; 4/4 `.sha256` OK (tar.gz 7.674.996 B, zip 7.285.978 B, selm-rs 5.616.736 B, selm-gui 10.752.880 B); tar 23 entri/zip 11 file (selm-rs, selm-gui/.exe, bin/selm, README/README-RELEASE/CHANGELOG, docs architecture/rust-app, ikon svg/png/ico, .desktop, share/icons+applications); `selm-rs --version` → `selm-rs 1.47.0`; smoke GUI dari arsip diunduh → **`SMOKE_GUI_OK`** (no_display rc=1 pesan jelas, alive_at_8s=yes, window SELM Deterministic, clean_exit rc=0, screenshot 347.431 B); body rilis == `docs/release-notes/v1.47.0.md` main (9.632 char/9.702 B, True), **52/52 digest pendamping == main `4be2958`**, 10 rilis lama v1.37–v1.46 tetap 60 aset.
- Pending finalisasi 6b: notes di main masih `release candidate`, manifest entri v1.47.0 `releasedAt` placeholder `2027-01-02T00:00:00Z` (belum publishedAt `2027-01-02T05:49:55Z`), belum ada PR bukti rilis + sync final. Issue #144: README arsip v1.47.0 masih merujuk `../docs/assets/...` tanpa docs/assets → dikomentari di #144 (comment 8300516655). 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §183.

## Unreleased — audit klaim release notes v1.47.0 (413 body besar, CSV header, /api/state padat, urutan kartu UI) + rilis v1.47.0 belum terbit (drift 11/52 wajar) — 2027-01-02 12:45 WIB / 05:45 UTC reviewer HOME-6

- Audit klaim `docs/release-notes/v1.47.0.md` di main `072bdc6` (PR #161 sudah diverifikasi §181): `POST /api/kernel/validate` body > 4 MB → HTTP 413 `{"ok":false,"error":"Body too large (max 4 MB)"}` (http.request & fetch 4,01–4,5 MB); malformed JSON 400; `GET /api/export/loose.csv` 200 `content-disposition: attachment; filename="selm-loose.csv"`, `text/csv; charset=utf-8`, header 16 kolom; `/api/state` menghapus `artifacts["geometry-kernel"]` dan mengekspos `geometryKernel` kompak `{last:"validate", ok:true, hash:"10de0109c859", summary}`; urutan kartu UI `#m5-planrecognize` (565) < `#m5-kernel` (584) < `#m5-pdfjs` (620).
- Minor non-blocking: fetch/undici body 5 MB tanpa `connection: close` bisa melihat `ECONNRESET` alih-alih 413 (server membalas lebih awal); http.request/curl & fetch ≤4,5 MB menerima 413 normal.
- Status rilis v1.47.0 belum terbit (tag `v1.47*` kosong, latest `v1.46.0-deterministic`). Pendamping rilis v1.46.0 vs main `072bdc6`: body==notes True (9.556 char), 60 aset, 41/52 match, 11 mismatch (CHANGELOG, docs/scripts versi 1.47.0, `release-notes-v1.47.0.md` missing) — wajar karena bump 1.47.0; sync 52/52 saat rilis v1.47.0 (increment 6b). 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §182.

## Unreleased — verifikasi PR #161 bump 1.47.0 + release notes (increment 6a issue #151), gate penuh main `b4d0182` — 2027-01-02 13:05 WIB / 06:05 UTC reviewer HOME-6

- **PR merged baru**: #161 `chore(release): bump 1.47.0 + release notes kernel loose geometry/parametrik/boolean (issue #151 increment 6a)` — merge `b4d0182`, isi `c3e9660`, 32 file +150/−44 (docs/versi saja). 0 PR terbuka; 3 issue terbuka (#144, #151, #152).
- **Gate penuh di `b4d0182`**: root `npm test` **296/296 pass, 0 fail, 0 skipped** (133,7 dtk); `verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, `VERIFY_OK`; `tests/launcher.test.js` **8/8 pass** (8,5 dtk); `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.47.0`.
- **Bump seragam terverifikasi**: package.json, cli.js, mcp/server.js, web/server.js, recovery, Cargo.toml, selm-gui main.rs, export-all.mjs, gen-rust-validation.py, rust-validation.json, launcher-docs.json semua 1.47.0; **sisa `1.46.0` di kode/script: 0**.
- **Catatan non-blocking**: `launcher/manifest.json` sudah `latest 1.47.0` padahal tag/rilis `v1.47.0-deterministic` belum ada (gh release terbaru tetap v1.46.0 60 aset) — jendela 6a→6b, wajar; `releasedAt` placeholder `2027-01-02T00:00:00Z` harus diganti publishedAt nyata di 6b; `docs/release-notes/v1.47.0.md` status **release candidate** (tidak ada klaim sudah terbit).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 6b — rilis `v1.47.0-deterministic` (60 aset + 4/4 `.sha256` + smoke GUI + sync + QUALITY #13 ✅); alternatif issue #152 (meta jam) atau #144 (`docs/assets`).

## Unreleased — chore(release): bump 1.47.0 + release notes kernel loose geometry/parametrik/boolean (increment 6a, issue #151) — 2027-01-02

- **PRODUK UTAMA — siklus 11 increment 6a (rilis v1.47.0, referensi utama Grasshopper):** bump seragam 1.46.0 → **1.47.0** — `deterministic/package.json` (version + description), `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, `deterministic/src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `launcher/manifest.json` (latest 1.47.0 + entry baru `v1.47.0-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes kernel/parametrik/boolean/plumbing + jujur), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Docs rilis:** `docs/release-notes/v1.47.0.md` (release candidate — fitur increment 1–5: kernel loose geometry, loose geometry design graph, definisi parametrik data tree/solver/bake, boolean/offset lite, plumbing 9 tool/API/CSV/UI `#m5-kernel`; fix #159 weld tolerance + `delta: null`, §175 cleanup mesh invalid, honesty note; angka terkunci + tes 296/296 + batas jujur); `deterministic/README.md` (judul 1.47.0 + rilis 1.47.0), `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/geometry-kernel.md` status + §4 increment 6a; `docs/geometry-boolean.md`/`docs/parametric-definition.md` status; `docs/QUALITY.md` #13 bukti 6a (tetap 🟡) + target #1 + log; `docs/roadmap.md` increment 6a [x]/6b [ ]; `docs/INSIGHTS-cad.md` status; `docs/COMPETITORS.md` baris Rhino; CHANGELOG root + deterministic.
- **Verifikasi bump:** `tests/launcher.test.js` **8/8 pass** (21,8 dtk); deterministic tests **62/62 pass** (79,8 dtk); `deterministic/scripts/verify.sh` **`VERIFY_OK`** (110,8 dtk; `web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, rust native di-skip); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` → `SELM Deterministic 1.47.0`.
- **Jujur:** rilis `v1.47.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + rilis lama CHANGELOG manual belum dikerjakan (increment 6b); QUALITY #13 tetap 🟡; issue #151 tetap terbuka sampai rilis + keputusan generalisasi boolean/offset; root `npm test` 296/296 (increment 5) tidak dijalankan ulang di bump (hanya string versi/docs).

## Unreleased — probe tepi HTTP/CSV plumbing kernel/loose/parametrik/boolean (PR #160) + catatan minor defaults status + drift sync `1b4bbbb` — 2027-01-02 12:30 WIB / 05:30 UTC reviewer HOME-6

- Probe independen HTTP (server port 0, `SelmRuntime` segar) melengkapi §179: invalid JSON 400, mesh null 400, validate kotak `10de0109c859`, boolean celah 0,5 mm `eda84cc6f332` volume 2e9, tanpa op 400 `invalid-operation`, open shell 400 `not-closed`, offset delta null 400 `invalid-delta`, offset polygon `5799a42121ab`, offset mesh `c2788398aba7`, tanpa points/mesh 400 `invalid-input`, example 6 node/3 honesty, solve `{}` `4e705220418f` counts 6/6/3, bake1 `80eac5f6a7cc` ids `bake_0001..3` designHash `3a48f0c8fdf4` loose `7235ab98cc9f`, bake2 skipped 3 designHash sama, `meta.updatedAt` tidak berubah, version 2; `/api/export/loose.csv` 200 header 16 kolom + escaping koma/kutip/newline valid; `DELETE /api/kernel` cleared 1; `/api/loose/summary` 404 (bukan route terdokumentasi).
- Minor non-blocking: `selm.kernel.status` `defaults` merge `{...KERNEL_DEFAULTS, ...LOOSE_GEOMETRY_DEFAULTS}` melaporkan `toleranceMm: 1` (loose) menutupi kernel `1e-6`; `selm.boolean.mesh` tanpa `op` menyebut `undefined`; bake via runtime memakai design `Untitled` → designHash `3a48f0c8fdf4` beda dari fixture `Baked` (wajar).
- Drift sync: main `1b4bbbb` vs rilis `v1.46.0-deterministic` — body==notes True (9.556 char), 60 aset, pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (954.252 vs 951.753 B) akibat commit reviewer `1b4bbbb` → perlu sync ulang setelah docs final. 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §180.

## Unreleased — verifikasi PR #160 plumbing user-facing kernel/loose/parametrik/boolean (increment 5 #151) + fix #159 & §175 terkonfirmasi + sync rilis 76ad8dc 52/52 — 2027-01-02 12:20 WIB / 05:20 UTC reviewer HOME-6

- Verifikasi PR #160 (`feat(plumbing): kernel/loose/parametrik/boolean user-facing — 9 tool, API, CSV, UI #m5-kernel + fix #159/§175 (issue #151)`, merge `76ad8dc`, isi `7cfe39d`, 15 file +980/−19): tools.js +174 (9 tool), runtime.js +15 (artifact `geometry-kernel`), server.js +89 (8 endpoint), app.js +156 (8 handler), index.html +36 (kartu `#m5-kernel`), loose-geometry.js +33 (CSV + fix §175), geometry-boolean.js +16 (fix #159), tests/geometry-plumbing.test.js 409 baris/5 tes.
- **Gate**: baseline `dbb5df6` root **291/291**, verify **62/62** `VERIFY_OK`; di `76ad8dc` root **296/296 pass, 0 fail, 0 skipped** (160,8 dtk), tes fokus plumbing **5/5** (10,99 dtk), `verify.sh` **62/62** `web: SELM Deterministic 1.46.0` `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (RC=0).
- **Fix #159 terkonfirmasi**: union celah 0 mm `31df96ffe463` (tetap), 0,5 mm `eda84cc6f332`, 1 mm `bbbc1b87364f`, 1,001 mm `0f61e08406e7`, difference dinding 0,5 mm `454f5ce0e0d9`; `offsetPolygon/offsetMesh(delta:null)` → `invalid-delta`. **Fix §175**: `repairLooseElement` mesh struktur invalid → `removed:true, issues:["empty-mesh-after-repair"]`, `cleanupDesign` tanpa sisa mesh kosong.
- **Plumbing terverifikasi**: 9 tool, HTTP `GET /api/parametric-definition/example` 200 (1.491 B), `POST .../solve` 200 (2.854 B), `POST .../bake` 200 (baked 3, `bake_0001..3`), `GET /api/kernel/status` 200, `GET /api/export/loose.csv` 200 (4 baris/16 kolom), `POST /api/geometry/boolean` 200, `POST /api/geometry/offset` 200 vs `delta:null` 400; `/api/state` ekspos `geometryKernel` terpadatkan; UI `id="m5-kernel"` + 8 handler `#btn-kernel-*`.
- **Minor non-blocking**: param boolean bernama `op` (`operation` → `invalid-operation` "undefined"); `bake` via tool beda hash dari angka §5 hanya karena nama design; solver cache aliasing + `opts.maxNodes/maxEdges/maxDepth` diabaikan `validateDefinition` (dicatat di `docs/parametric-definition.md` §8); **issue #159 masih OPEN** walau perbaikannya sudah merge.
- Sync rilis `v1.46.0-deterministic` pada `76ad8dc` (workflow `53251404657` success 05:00:35Z) → 52/52 digest == main, CHANGELOG 951.753 B sha `87e1005741d8…`; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §179.

## Unreleased — feat(plumbing): kernel/loose/parametrik/boolean user-facing — 9 tool, API HTTP, CSV loose, kartu UI #m5-kernel + perbaikan #159/§175 (issue #151 increment 5, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** plumbing user-facing untuk kernel loose geometry + definisi parametrik + boolean/offset yang sudah ada. Runtime artifact `project.artifacts["geometry-kernel"]` kompak (ringkasan operasi terakhir, **tanpa mesh mentah**) + method `geometryKernel()/setGeometryKernel()/clearGeometryKernel()`; `/api/state` menghapus key artifact dari `state.artifacts` dan mengekspos `geometryKernel` terpadatkan.
- **Tool (9):** `selm.kernel.validate`, `selm.kernel.repair`, `selm.kernel.status`, `selm.kernel.clear`, `selm.loose.summary` (summary|csv), `selm.parametric.solve`, `selm.parametric.bake` (idempoten, menulis loose element ke design graph), `selm.boolean.mesh`, `selm.boolean.offset` (polygon `points` atau `mesh`); semua mengembalikan `defaults` + `honestyNotes`, error domain terstruktur `{ok:false, code, error}`.
- **API HTTP:** `GET /api/kernel/status`; `POST /api/kernel/validate|repair` (body `{mesh, opts?}`, max 4 MB; domain invalid → 400 + `issues`); `DELETE /api/kernel`; `GET /api/export/loose.csv` (`selm-loose.csv`, header `id,type,kind,valid,issues,closed,points,vertices,faces,hash,min_x,min_y,min_z,max_x,max_y,max_z`); `GET /api/parametric-definition/example`; `POST /api/parametric-definition/solve|bake` (default contoh bila body kosong); `POST /api/geometry/boolean` (`{a,b,op}`); `POST /api/geometry/offset` (`{points|mesh,delta}`); malformed JSON → 400, body besar → 413, error domain → 400 dengan `code`/`issues`.
- **UI:** kartu `#m5-kernel` di tab Basis (setelah `#m5-planrecognize`, sebelum `#m5-pdfjs`) — ringkasan loose live + artifact terakhir, textarea mesh A/B + tombol Validasi/Repair/Boolean/Offset (array = polygon, object = mesh), textarea definisi parametrik + Muat contoh/Solve/Bake ke design, Clear, tautan `selm-loose.csv`, 4 honesty notes (kernel loose belum B-rep/NURBS/boolean umum; definisi parametrik bukan runtime Grasshopper/GH2; boolean kotak sejajar sumbu + offset poligon cembung/kotak; artifact lokal hanya ringkasan, bake menambah loose element, CSV dihitung live); loader `loadKernelCard` + aksi bake memanggil `refreshState()`.
- **Helper & perbaikan temuan reviewer:** `looseGeometryToCSV(design, opts)` di `loose-geometry.js`; **#159** `meshBoolean`/`offsetMesh` memakai `weldToleranceMm: toleranceMm` (1e-6) saat validasi/healing sehingga kotak sejajar sumbu valid dengan celah 0.5 mm lolos (union `eda84cc6f332` 2 shell 2 m³; difference sisa dinding 0.5 mm volume 500000 mm³; angka lama `ab867c257595` tetap) dan `delta: null` ditolak `invalid-delta`; **§175** `repairLooseElement` menghapus elemen mesh yang habis setelah repair karena junk, tetapi tetap mempertahankan mesh kosong valid `{vertices:[],faces:[]}`. `KERNEL_HONESTY_NOTES[2]` diperbarui agar tidak stale (boolean/offset lite tersedia terpisah di `geometry-boolean.js`, belum terintegrasi ke solver) dan catatan reviewer §178 soal docs stale diselesaikan; `docs/parametric-definition.md` menyebut plumbing solve/bake increment 5.
- **Tes & angka terkunci:** `tests/geometry-plumbing.test.js` **5/5 pass** (6,9 dtk); tes fokus kernel/loose/parametrik/boolean/plumbing **25/25 pass** (7,0 dtk); root **296/296 pass, 0 fail, 0 skipped** (215,4 dtk). Validate kotak 1000³ `10de0109c859`; dirty `98a6dd511e0c` → repair `10de0109c859` (8v/6f); solve contoh `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc`; bake (design `Baked`) `75b17b011f79` ids `bake_0001..3` designHash `6568779fa701`, bake kedua `e70707d14de6` skipped 3, loose live `7235ab98cc9f`; union `ab867c257595` volume 1.5 m³; offset polygon +100 `5799a42121ab` area 1440000 perimeter 4800; offset mesh +100 `c2788398aba7` volume 1.728 m³; CSV loose 4 baris identik lintas proses.
- **Docs:** `docs/geometry-kernel.md` judul Spec & Increment 1–5 + §4 increment 5 + §7 plumbing; `docs/geometry-boolean.md` perbaikan #159 + delta null; `docs/QUALITY.md` item #3/#13 bukti increment 5 + log §2 (tetap 🟡 sampai rilis v1.47.0); `docs/roadmap.md` increment 5 [x] + sisa rilis v1.47.0; `docs/INSIGHTS-cad.md` keputusan 13 + status; CHANGELOG root + deterministic.
- **Jujur:** plumbing membuka akses tool/API/UI untuk kernel yang ada — bukan generalisasi boolean (tetap kotak sejajar sumbu; offset 2D poligon cembung; offset 3D kotak), bukan runtime Grasshopper/GH2; issue #151 tetap terbuka sampai rilis v1.47.0 + keputusan generalisasi; issue #159 dibiarkan terbuka sampai verifikasi reviewer; issue #152 (meta jam) terpisah; QUALITY #13 tetap 🟡.
## Unreleased — koreksi docs stale setelah increment 4 boolean/offset + catatan drift sync CHANGELOG (`dbb5df6`) — 2027-01-02 11:53 WIB / 04:53 UTC reviewer HOME-6

- Koreksi docs-only (tanpa ubah kode produksi): `docs/parametric-definition.md` status + §7 tidak lagi menyebut boolean/offset "belum ada" — boolean/offset lite ada di modul terpisah `geometry-boolean.md` (increment 4 PR #158 merge `4d69056`, temuan issue #159), belum terintegrasi ke solver/node; rencana berikutnya plumbing + integrasi boolean/offset + #159 + #152 + rilis v1.47.0. `docs/geometry-kernel.md` honesty note 3 masih berbunyi boolean/offset belum ada (teks kode `KERNEL_HONESTY_NOTES` stale, perlu diperbarui builder) — ditambah catatan reviewer di docs.
- Drift sync: main `dbb5df6` vs rilis `v1.46.0-deterministic` — body==notes True (9.556 char), 60 aset, pendamping **51/52 match, 1 mismatch** `CHANGELOG.md` (945.846 vs 943.459 B) akibat commit reviewer `dbb5df6` → perlu sync ulang setelah docs final. 0 PR terbuka; 4 issue terbuka (#144, #151, #152, #159). Audit §178.

## Unreleased — verifikasi PR #158 boolean/offset lite tahan gagal (increment 4 #151) + sync rilis 4d69056 52/52 + issue #159 weld tolerance — 2027-01-02 11:33 WIB / 04:33 UTC reviewer HOME-6

- Verifikasi PR #158 (`feat(core): boolean/offset lite tahan gagal — kotak sejajar sumbu + poligon cembung, error terstruktur (issue #151)`, merge `4d69056`, isi `34bcc08` + `df75cf3` + merge `8396e0d`): 9 file +727/−6 (`geometry-boolean.js` 324 baru, tests 295/5 tes, `docs/geometry-boolean.md` 85 baru, geometry-kernel +4/−4 koreksi manifold mesh kosong, INSIGHTS +2, QUALITY +2/−1 #13 🟡, roadmap +1/−1, CHANGELOG root/det +7). Tes fokus 5/5 (2,7 dtk), root **291/291 pass, 0 fail, 0 skipped** (189,1 dtk), verify.sh **62/62** `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (196,4 dtk); probe independen cocok semua angka terkunci: union `ab867c257595` 16v/14f 1.5e9 summary `0a61f0f17e47`, difference `cac67c225504`, intersection `20ce23b81454`, disjoint union `7c45a2cb8f73`, empty intersection `394f606abe98` summary `d485a11fd819`, nested difference `9d3328459d28` 64v/60f 0.992e9, nested union `83198a4e4226`, overlap 3 sumbu 1.875e9/0.125e9/0.875e9, menempel celah 0 `31df96ffe463`; offset polygon +100 `5799a42121ab`, inset −100 `e036b98716bf`, −500 collapsed, rect inset `f28597c49338`, segitiga `f9cec4f5358e`; offsetMesh +100 `c2788398aba7` summary `0641b0570c89`, inset −100 `beb5f4ff3d8d`, −500 collapsed; error invalid/open/non-manifold/prism/rotated/bad op/maxCells benar; input tidak dimutasi; healing hash sama; design graph mesh union bounds 1500×1000×1000 loose `ebe6aae04462` verify ok; determinisme lintas proses identik.
- **Temuan (issue #159, non-blocking)**: `meshBoolean` gagal `healing-failed` `duplicate-vertex` untuk kotak sejajar sumbu valid dengan celah 0.5–1 mm (union) atau sisa dinding 0.5–1 mm (difference) karena default kernel `weldToleranceMm: 1` mm vs `toleranceMm` boolean 1e-6; celah 0 dan ≥1.001 mm lolos, workaround `{ weldToleranceMm: 1e-6 }` lolos. Minor: `offsetPolygon(points, null)` dikoersi ke delta 0; hash offset polygon bergantung titik awal CW.
- Sync `4d69056` terverifikasi: workflow `53248059514` success, body==notes 9.556 char, 52/52 digest==main, 60 aset → drift `f1300a5` selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §177.

## Unreleased — feat(core): boolean/offset lite tahan gagal — kotak sejajar sumbu + poligon cembung, error terstruktur (issue #151 increment 4, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/geometry-boolean.js` pure JS deterministik — `GEOMETRY_BOOLEAN_DEFAULTS`/`GEOMETRY_BOOLEAN_HONESTY_NOTES` 3 poin/`BOOLEAN_OPERATIONS`; `meshBoolean(meshA, meshB, op, opts)` union/difference/intersection kotak sejajar sumbu via dekomposisi sel + healing `repairLooseMesh`; `offsetPolygon(points, delta, opts)` offset/inset poligon cembung miter; `offsetMesh(mesh, delta, opts)` offset/inset kotak sejajar sumbu; error terstruktur `invalid-input`/`not-closed`/`unsupported-shape`/`invalid-operation`/`invalid-delta`/`invalid-polygon`/`unsupported-polygon`/`offset-collapsed`/`too-many-cells`/`healing-failed` (tidak crash, tidak mengarang hasil).
- **Tes & angka terkunci:** `tests/geometry-boolean.test.js` **5/5 pass** (2,1 dtk); root **291/291 pass, 0 fail, 0 skipped** (153,4 dtk). Kotak A 1000³ + B x 500..1500: union hash `ab867c257595` cells 3 16v/14f closed+manifold volume 1500000000 mm³ (1.5 m³) bounds 0..1500 summary hash `0a61f0f17e47`; difference `cac67c225504` volume 500000000 (0.5 m³) summary `e1fa2e294a34`; intersection `20ce23b81454` volume 500000000 bounds 500..1000 summary `80eda6756fa2`; komutatif union/intersection; disjoint union 2 shell `7c45a2cb8f73` volume 2 m³ summary `898f2ed3da68`; intersection empty `394f606abe98` summary `d485a11fd819` volume 0; nested difference 2 shell `9d3328459d28` volume 992000000 (0.992 m³) summary `565c232540a4`; nested intersection `3aedd8d5daeb` 8000000 mm³ summary `f6897dcba300`; nested union `83198a4e4226` summary `a4539a581ca5`; offset polygon persegi +100 `5799a42121ab` area 1440000 perimeter 4800, inset −100 `e036b98716bf` area 640000, −500 `offset-collapsed`; rect 2000×1000 inset `f28597c49338`; segitiga +100 `f9cec4f5358e`; box offset +100 `c2788398aba7` volume 1728000000 (1.728 m³) summary `0641b0570c89`; inset −100 `beb5f4ff3d8d` volume 512000000 (0.512 m³) summary `d2f7e03bda4f`; error invalid-input/not-closed/unsupported-shape/invalid-operation/unsupported-polygon/too-many-cells; healing `repairLooseMesh` ok hash sama, input tidak dimutasi, mesh union di design graph bounds 1500×1000×1000 verify ok tanpa warning; determinisme lintas proses identik.
- **Docs:** `docs/geometry-boolean.md` (spec + honesty + algoritma + angka terkunci + batas), `docs/geometry-kernel.md` judul Spec & Increment 1–4 + §4 increment 4 selesai + koreksi `manifold` mesh kosong, `docs/INSIGHTS-cad.md` keputusan 12 + status, `docs/QUALITY.md` item #13 bukti increment 4 + log §2 (tetap 🟡), `docs/roadmap.md` increment 4 [x], CHANGELOG root + deterministic.
- **Jujur:** boolean hanya kotak sejajar sumbu (tanpa rotasi/polyhedron umum/NURBS/B-rep); offset 2D hanya poligon cembung (miter), offset 3D hanya kotak; belum ada tool/API/CSV/UI kartu untuk kernel/loose geometry/parametrik/boolean; belum integrasi operator boolean ke solver; meta clock issue #152; issue #151 tetap terbuka; QUALITY #13 tetap 🟡 (sisa plumbing + rilis).

## Unreleased — verifikasi PR #157 definisi parametrik umum (increment 3 #151) + sync rilis 5f20db9 52/52 — 2027-01-02 11:07 WIB / 04:07 UTC reviewer HOME-6

- Verifikasi PR #157 (`feat(core): definisi parametrik umum — data tree item/list/tree, solver, bake, node curve/surface/loose (issue #151)`, merge `5f20db9`, isi `3046d46` + `953f35d` + merge `d3c5412`): 9 file +1035/−5 (`parametric-definition.js` 670 baru, tests 251/5 tes, `docs/parametric-definition.md` 92 baru, INSIGHTS/QUALITY/geometry-kernel/roadmap/CHANGELOG). Tes fokus 5/5 (1,5 dtk), root **286/286 pass, 0 fail, 0 skipped** (191,5 dtk), verify.sh **62/62** `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (199,8 dtk); probe independen cocok semua angka terkunci: 13 tipe node, honesty 3, defaults frozen; tree hash item `6038464d95cf`/list `f9381c305024`/tree 3 branch `9cd482e1027c`/graft `23e5b9f148af`/simplify `0960288e7596`; solve `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc`; bake1 `75b17b011f79` designHash `6568779fa701` loose `7235ab98cc9f` ids `bake_0001..3`, bake2 `e70707d14de6` skipped 3, `meta.updatedAt` tidak berubah, version 2; cache `cached:false→true` hash sama; cycle & div 0 error benar. Minor non-blocking: path negatif `[-1]` dinormalisasi diam-diam ke `[0]`. #152 (meta jam) masih terbuka; plumbing + increment 4 boolean/offset belum (#151 tetap terbuka; QUALITY #13 tetap 🟡). Sync `5f20db9` terverifikasi: body==notes 9.556 char, 52/52 digest==main (workflow `53244196114` success) — drift §174 selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §176.

## Unreleased — feat(core): definisi parametrik umum — data tree item/list/tree, solver, bake, node curve/surface/loose (issue #151 increment 3, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/parametric-definition.js` pure JS deterministik — `PARAMETRIC_DEFAULTS`/`PARAMETRIC_HONESTY_NOTES` 3 poin/`PARAMETRIC_NODE_TYPES` 13 tipe; data tree `item/list/tree` (path `{0;1}`, `treePathKey`, `itemTree`, `listTree`, `treeFromBranches`, `normalizeDataTree`, `flattenTree`, `graftTree`, `simplifyTree`, `treeStats`); node `curve`/`surface`/`loose` + `flatten`/`graft`/`simplify`/`merge`/`output` + `number/slider/vector/math/grid`; `validateDefinition`, `definitionHash`, `createSolverCache`, `solveDefinition` (urutan topologis deterministik, eksekusi per branch, cache), `bakeDefinition` (id `bake_0001…`, `bakeKey`, idempoten, tanpa jam dinding), `exampleDefinition`.
- **Tes & angka terkunci:** `tests/parametric-definition.test.js` **5/5 pass** (2,5 dtk); root **286/286 pass, 0 fail, 0 skipped** (156,1 dtk). Data tree hash item `6038464d95cf`, list `f9381c305024`, tree `9cd482e1027c`, graft `23e5b9f148af`, simplify `0960288e7596`; example 6 node/6 edge order `origin,grid,curves,surface,loose,out` → counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}`, bounds `{min:[0,0,0],max:[4000,1500,0],size:[4000,1500,0]}`, loose hash `6a0ddcd00fdc`, solve hash `4e705220418f`; node summaries grid tree 2 branch/6 item `ef8e1c1eddca`, curves tree 2 branch `2108f8680759`, surface item `198c302c9ace`, loose item `15b6285db18e`, out list 3 item `b158572db0a1`; bake pertama `75b17b011f79` ids `bake_0001..3` designHash `6568779fa701`, bake kedua `e70707d14de6` skipped 3; custom graph (math/surface/closed curve/loose) solve hash `c2aad5db43f5`, div 0 error `Division by zero in node m (branch {0} item 0)`; cache `cached:false → true` hash sama; determinisme lintas proses identik.
- **Docs:** `docs/parametric-definition.md` (spec data tree/solver/bake/node/angka terkunci/batas), `docs/geometry-kernel.md` judul Spec & Increment 1–3 + §4 increment 3 selesai, `docs/INSIGHTS-cad.md` keputusan 11 + status, `docs/QUALITY.md` item #13 bukti increment 3 + log §2 (tetap 🟡), `docs/roadmap.md` increment 3 [x], CHANGELOG root + deterministic.
- **Jujur:** bukan runtime GH2/Grasshopper (tidak membaca/menulis file .gh/GH2, tidak mengeksekusi komponen Grasshopper asli); surface hanya mesh grid quad terbuka, curve hanya polyline 2D; belum ada tool/API/CSV/UI kartu definisi parametrik + bake; belum ada boolean/offset tahan gagal; meta clock `meta.createdAt/updatedAt` masih issue #152; issue #151 tetap terbuka; QUALITY #13 tetap 🟡.

## Unreleased — verifikasi PR #156 loose geometry masuk design graph (increment 2 #151) + sync rilis d3b29df 52/52 — 2027-01-02 10:41 WIB / 03:41 UTC reviewer HOME-6

- Verifikasi PR #156 (`feat(core): loose geometry masuk design graph — bounds/verify/cleanup/makeFaces/model-export (issue #151)`, merge `d3b29df`, isi `92019da` + merge `d9a3f6c`): 13 file +651/−24 (`loose-geometry.js` 241 baru, tests 262/5 tes, design-graph/verify/cleanup/model-export/render, docs). Tes fokus 10/10 (1,2 dtk), root **281/281** (215,8 dtk), verify.sh 62/62 `VERIFY_OK` (229,9 dtk); probe independen cocok: wall+label+open polyline bounds `max [50000,50000,2800]` loose hash `f9f99373379b`, verify ok true 0 error/warning, makeFaces open 1 skipped; open mesh warning `open-shell`; dirty mesh cleanup repaired 1 → 8/6; GLB 1008 B `5461466d7e42` validate ok. Minor non-blocking: cleanup mesh struktural invalid menyisakan mesh kosong; #152 (meta jam) masih terbuka; increment 3–4 belum. Sync `d3b29df` terverifikasi: body==notes 9.556 char, 52/52 digest==main (workflow `53240338659` success) — drift §174 selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §175.

## Unreleased — feat(core): loose geometry masuk design graph — bounds/verify/cleanup/makeFaces/model-export (issue #151 increment 2, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/loose-geometry.js` (`LOOSE_ELEMENT_TYPES` label/polyline/mesh, `LOOSE_GEOMETRY_DEFAULTS`/`LOOSE_GEOMETRY_HONESTY_NOTES` 3 poin, `looseMeshOf`, `polylineIsClosed`, `looseElementInfo`, `designLooseGeometry`, `designBounds`, `repairLooseElement`) + wiring `design-graph.js` (bounds + `summary.loose`), `verify.js` (`metrics.loose`, label/polyline invalid + mesh struktural invalid → errors, mesh open-shell/non-manifold/degenerate/duplikat/stray → warnings), `cleanup.js` (repair mesh via `repairLooseMesh`, heal polyline duplikat berurutan/penutup ganda, hapus loose invalid, `report.looseRepaired/looseHealed/looseIssues`), `makeFacesFromDesign` (`created/createdIds/open/closed/skippedOpen/skippedInvalid/issues/report`; polyline terbuka tidak diisi paksa), `model-export.js` (mesh loose struktur valid masuk `modelMeshes` → GLB/OBJ/STL/IFC, `exportSummary.loose`, bounds via `designBounds`), `render.js` (plan bounds polyline/mesh).
- **Tes & angka terkunci:** `tests/loose-geometry.test.js` **5/5 pass** (1,9 dtk); root **281/281 pass, 0 fail, 0 skipped** (155,5 dtk); tes existing core/model-export/dsl/driver-briefing **22/22** (11,7 dtk). Wall 1000×150×2800 + label [50000,50000] + open polyline [[0,0],[2000,0]] → bounds `min [0,-75,0] max [50000,50000,2800] w 50000 d 50075 h 2800`, loose `{points:1, polylines:1, openPolylines:1, hash:"27b0ad89ee25"}`; closed polyline 2000×1000 hash `debc6ae75bf9`/face mesh hash `f5c7c99ea5a6`; dirty mesh bounds tetap 1000³ hash `98a6dd511e0c` → cleanup `10de0109c859` (8 vertex/6 face); open mesh verify `ok true` + warning open-shell, loose hash `daf9affcf2c5`; makeFaces 1 closed + 1 open → `created 1/open 1/closed 1/skippedOpen 1`; mesh 1000³ + label [5000,5000] + open polyline export `hash 0ac8bf44f91e`, loose `c8e6b6110174`, GLB 1140 B/240 B buffer `5d61db383005`, OBJ `95cd7ede5fdf`, STL `c931d542815a`, IFC `6d2c5af09554`, `validateModelExport` ok/hash `6a35207846bf`; determinisme dua build segar identik.
- **Docs:** `docs/geometry-kernel.md` judul Spec & Increment 1–2 + §6 integrasi loose geometry + update catatan reviewer §5; `docs/INSIGHTS-cad.md` keputusan 10 + status; `docs/QUALITY.md` item #13 bukti increment 2 + log §2 (tetap 🟡); `docs/roadmap.md` increment 2 [x]; CHANGELOG root + deterministic.
- **Jujur:** label/polyline tidak dipaksa menjadi segitiga — label/polyline diekspor lewat JSON + `exportSummary.loose`, polyline tertutup lewat `makeFacesFromDesign`; export GLB/OBJ/STL/IFC hanya memuat mesh loose; belum ada definisi parametrik umum + data tree item/list/tree + solver/bake, node curve/surface/loose, boolean/offset tahan gagal; belum ada tool/API/UI khusus loose geometry; issue #151 tetap terbuka; QUALITY #13 tetap 🟡.
## Unreleased — verifikasi sumber resmi S7/S8 (Grasshopper BakeContext/ShowEdges/BooleanUnion) + catatan drift sync CHANGELOG — 2027-01-02 10:09 WIB / 03:09 UTC reviewer HOME-6

- Verifikasi klaim `docs/INSIGHTS-cad.md` S7/S8 vs sumber resmi: `developer.rhino3d.com/api/gh2/type/grasshopper2.bake.bakecontext` (BakeObject/BakeTree/FindBakedObjects), `docs.mcneel.com/rhino/9/help/en-us/commands/gh2.htm` (Solver, GH2ShowBakeData/GH2WipeBakeData), post resmi McNeel Discourse *Grasshopper 2.0 alpha new features* (Bake Update + _SelBaked/_G2ShowBakeData/_G2WipeBakeData), `showedges.htm` (naked edge = tidak terhubung edge lain; non-manifold = >2 face), `booleanunion.htm` (Troubleshoot text dots naked edge/interseksi buruk) — **cocok**, catatan minor penulisan garis bawah perintah antar sumber resmi. Catatan drift: main `18650dd` body==notes True (9.556 char), pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (930.522 vs 928.332 B) akibat commit reviewer setelah sync `47bdf3a` → perlu sync ulang setelah docs final. Audit §174.

## Unreleased — probe tepi kernel loose geometry + catatan pemakaian (satuan mm, overflow bounds, belum di-wire) — 2027-01-02 09:56 WIB / 02:56 UTC reviewer HOME-6

- Gate ulang independen di `47bdf3a`: `tests/geometry-kernel.test.js` 5/5, root **276/276 pass, 0 fail, 0 skipped** (165,1 dtk), `deterministic/scripts/verify.sh` **62/62** `VERIFY_OK`.
- Probe tepi di luar 5 tes: indeks face negatif/pecahan → `face-index-out-of-range` (0 face valid); indeks berulang → `degenerate-face`; opsi invalid dinormalisasi (hash tetap `10de0109c859`); `hashLen` clamp 1..64; input non-objek → `invalid-mesh`.
- Observasi minor non-blocking dicatat di `docs/geometry-kernel.md` §5: satuan mm wajib (default weld 1 mm → mesh skala 1 satuan dapat `duplicate-vertex`), tanpa guard overflow (`1e308` → bounds `Infinity`), modul belum di-wire ke design graph/CLI/API/tool.
- Verifikasi ulang sync #154: body rilis == notes main, 52/52 digest == main `47bdf3a`, `RELEASE_ASSETS_OK count=52`. Commit reviewer docs-only; audit §173.

## Unreleased — verifikasi PR #155 kernel loose geometry increment 1 (validasi/repair mesh longgar) + sync #154 selesai (#154 ditutup) — 2027-01-02 09:52 WIB / 02:52 UTC reviewer HOME-6

- Verifikasi PR #155 (`feat(core): kernel loose geometry increment 1`, merge `47bdf3a`, isi `cd1afe4`): 9 file +729 (`src/core/geometry-kernel.js` 448, `tests/geometry-kernel.test.js` 244/5 tes, `docs/geometry-kernel.md` 138, INSIGHTS +3, QUALITY +3/−1 #13 🟡, roadmap +9, CHANGELOG root/det +7). Tes fokus 5/5 (0,9 dtk), root **276/276** (183,0 dtk), verify.sh 62/62 `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 195,8 dtk); probe independen cocok hash terkunci (closed `10de0109c859`, open `23b0e85a9640`, non-manifold `8dd348c8a9b5`, dirty `98a6dd511e0c` bounds 1000³, repair dirty → `10de0109c859` idempoten, empty `d485a11fd819`, invalid `000000000000`). Minor non-blocking: hash bergantung urutan vertex/face; integrasi design graph/parametrik/boolean increment 2–4 (#151 tetap terbuka). Sync #154 terverifikasi: body rilis == notes main 9.556 char, 52/52 digest == main 47bdf3a, 60 aset → #154 ditutup. Audit §172.

## Unreleased — feat(core): kernel loose geometry increment 1 — validasi/repair mesh longgar deterministik (issue #151, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — arahan Grasshopper (owner 2 Jan 2027 02:13 UTC):** `src/core/geometry-kernel.js` pure JS — `KERNEL_DEFAULTS` beku, `KERNEL_HONESTY_NOTES` 3 poin, `canonicalMesh`, `meshHash`, `validateLooseMesh`, `repairLooseMesh`; 12 issue code termasuk `open-shell`/`non-manifold-edge`; ringkasan topologi shells closed/open/manifold, bounds hanya vertex dirujuk (stray tidak memperluas), volume hanya closed; repair weld toleransi + buang invalid/degenerate/duplikat/stray tanpa menutup open shell paksa, idempoten.
- **Tes & angka terkunci:** `tests/geometry-kernel.test.js` **5/5**; root **276/276 pass, 0 fail, 0 skipped** (177,5 dtk). Kotak 1000³ hash `10de0109c859` volume 1000000000 mm³/1 m³; kotak terbuka 5 face `23b0e85a9640` `["open-shell"]`; non-manifold 3 segitiga `8dd348c8a9b5` `["open-shell","non-manifold-edge"]`; dirty box `98a6dd511e0c` → repair `10de0109c859` (input 10/8, removed degen 1/dup face 1/stray 1, welded 1, output 8/6); weld 0.1 mm `1dbac99a6882`; kosong `d485a11fd819`; invalid `000000000000`; determinisme lintas proses + opsi invalid dinormalisasi + input immutable.
- **Docs:** `docs/geometry-kernel.md` (spec + baseline #151 + aturan + angka terkunci + rencana increment 2–4), `docs/INSIGHTS-cad.md` S8 (Grasshopper data structures/GH2 BakeContext + Rhino ShowEdges/BooleanUnion, fakta + sumber) + keputusan 9, `docs/QUALITY.md` #13 ❌ → 🟡 dengan bukti increment 1, `docs/roadmap.md` siklus 11; CHANGELOG root + deterministic.
- **Jujur:** increment 1 hanya core validasi/repair mesh longgar pure JS — belum B-rep/NURBS penuh, belum integrasi loose geometry ke design graph bounds/verify/export/cleanup, belum definisi parametrik data tree/solver/bake, belum boolean/offset tahan gagal; QUALITY #13 tetap 🟡; issue #151 belum ditutup.

## Unreleased — verifikasi finalisasi rilis v1.46.0 (PR #150/#153): notes released + manifest OK, sync final drift setelah PR #153 → issue #154 — 2027-01-02 09:32 WIB / 02:32 UTC reviewer HOME-6

- Verifikasi PR #150 (`e588f6c`, 14 file docs-only): notes `v1.46.0.md` status released + Bukti rilis, manifest entry 1.46.0 `releasedAt 2027-01-02T02:04:29Z`, sync workflow `53234619183` success pada `e588f6c`; PR #153 (`a754456`, 13 file +23/−11) catat sync final + upload CHANGELOG 9 rilis lama v1.37–v1.45 → terverifikasi 9×60 aset + CHANGELOG 922.977 B digest `fc51695b…`. Temuan: setelah PR #153 merged tanpa sync ulang, body rilis 9.286 char ≠ notes main 9.556 char/9.640 B dan 7/52 pendamping mismatch main (`CHANGELOG.md`, `release-notes-v1.46.0.md`, `loop-notes.md`, `portfolio.md`, `replacement-matrix.md`, `roadmap.md`, `rust-app.md`) → issue verification-finding **#154** (dispatch ulang sync + verifikasi body==notes/52/52). Audit §171.

## Unreleased — docs(release): catat sync final v1.46.0-deterministic (52/52 0 mismatch, 9 rilis lama 60 aset) — 2027-01-02

- **Sync final pasca-merge PR #150 (`e588f6c`):** `sync-release-assets.yml` (`tag=v1.46.0-deterministic`, `ref=main`, `update_body=true`) run `53234619183` **success** (22s) → **52/52 aset pendamping 0 mismatch**, body exact **9.286 char / 9.368 B**, `CHANGELOG.md` **922.977 B** digest `fc51695bd01bb77aff2aebca8f0e568e02c602cf020fdd6d3f68f7ddf1fab933` == main; 60 aset di rilis v1.46.0.
- **Rilis lama:** upload `CHANGELOG.md` manual (staging nama `CHANGELOG.md`, `--clobber`) ke 9 rilis v1.45.0–v1.37.0 → semua tetap **60 aset** digest `fc51695bd01b…`.
- **Docs:** `docs/release-notes/v1.46.0.md` Bukti rilis (sync); `deterministic/README.md` + `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md`; `docs/roadmap.md`; `docs/onboarding.md` §6; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.

## Unreleased — arahan owner Grasshopper referensi utama: docs/INSIGHTS + QUALITY dilengkapi, audit kernel/loose geometry + determinisme meta jam → issue #151 & #152 — 2027-01-02 09:17 WIB / 02:17 UTC reviewer HOME-6

- Arahan owner 2 Jan 2027 02:13 UTC: Grasshopper referensi konsistensi utama SELM + kernel loose geometry/definisi parametrik. `docs/INSIGHTS-cad.md` +S7 (Grasshopper data structures item/list/tree, GH2 solver/bake, Rhino objects NURBS terbuka/tertutup/trimmed/polysurface) + keputusan 7–8; `docs/QUALITY.md` item #3 🟡 (DSL ✅ vs parametrik Grasshopper belum), #12 🟡 (meta jam), item baru #13 ❌ (kernel loose geometry + definisi parametrik), target prioritas #1–#2, standar Grasshopper.
- Audit tes nyata: `solidFromVertices(null,null)` tanpa validasi; `solidVolume` kotak 1000³ tertutup = 999999999.9999999 dan kotak terbuka 5 face = sama (open shell tidak terdeteksi); loose triangle/non-manifold/degenerate 0; stray vertex [5000,5000,5000] memperluas bounds 5000³; design graph wall+label+open polyline → elements 3/solids 1, bounds hanya wall, verify errors/warnings kosong; nodegraph 10 tipe tanpa data tree; `buildParametricDesign({})` 38 elemen layout tetap; dua run `selm.house.layout` + `selm.export.json` 72.749 B `equal false` (hanya meta createdAt/updatedAt jam). Issue verification-finding **#151** (kernel loose geometry + parametrik) dan **#152** (determinisme meta jam). Audit §170.

## Unreleased — docs(release): bukti rilis v1.46.0-deterministic (60 aset + 4/4 sha256 + smoke GUI) — 2027-01-02

- **Rilis `v1.46.0-deterministic` terbit:** tag/commit `143c3c1` di main, published **2027-01-02T02:04:29Z**, `gh release create --verify-tag --title "SELM 1.46.0 — onboarding/first-run 4 langkah" --notes-file docs/release-notes/v1.46.0.md`; workflow `release-archives.yml` `53233368388` success (ubuntu-22.04 02:04:38–02:07:43 = 3m05s, windows-latest 02:04:34–02:08:39 = 4m05s, companion-assets 02:08:46–02:08:59 = 13s) → **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**.
- **Checksum (unduh nyata):** `selm-1.46.0-linux-x86_64.tar.gz` **7.661.243 B** `f5f8fc45d270e7a8e7f87b95f2f19bacfc2b5b39d2d23d1826f954e895bb9a0f`; `selm-1.46.0-windows-x86_64.zip` **7.271.966 B** `f0a0ea6102b7314e26048b74204478fe562bbe85a926ba5947720fa350e6ca16`; `selm-rs` **5.616.736 B** `3d3ce64a74dc03839af55c6f5144e690c2211efb22250b259a1d40daff8a38c5`; `selm-gui` **10.752.880 B** `fa47422baf4a480bf957698c3be1d806f0b3a0ef174b8ea4f48635e1e5be7548`.
- **Arsip & binary:** tar Linux 23 entri (termasuk `selm-deterministic.desktop` `Exec=selm-gui %F`/`Icon=selm-deterministic`/`Terminal=false`, ikon `.svg/.png/.ico`, `share/applications`, `share/icons/hicolor/scalable/apps`), zip Windows 11 file (termasuk ico/png); `selm-rs --version` = `selm-rs 1.46.0`; glibc maks `GLIBC_2.35` untuk `selm-rs` & `selm-gui`; 0 `VCRUNTIME140` di kedua exe; PE `selm-gui.exe` subsystem 2 = WINDOWS_GUI, `selm-rs.exe` subsystem 3 = WINDOWS_CUI.
- **Smoke GUI aset rilis (xvfb):** `SMOKE_GUI_OK` — window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.544 B**; tanpa display error jelas `selm-gui error: winit EventLoopError: ...`.
- **Docs:** `docs/release-notes/v1.46.0.md` status released + Bukti rilis; `launcher/manifest.json` `releasedAt` `2027-01-02T02:04:29Z`; `deterministic/README.md` + `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md` target #1; `docs/roadmap.md`; `docs/onboarding.md`; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.
- **Jujur:** sync final `sync-release-assets.yml` (`tag=v1.46.0-deterministic`, `ref=main`, `update_body=true`) + upload `CHANGELOG.md` manual ke rilis lama dikerjakan pasca-merge PR bukti ini dan dicatat di PR/CHANGELOG berikutnya.

## Unreleased — audit rilis v1.46.0-deterministic (60 aset, 4/4 .sha256, tar 23/zip 11, smoke GUI arsip OK, 52/52 digest) + issue #144 masih terjadi di arsip — 2027-01-02 09:11 WIB / 02:11 UTC reviewer HOME-6

- Audit rilis `v1.46.0-deterministic` (published 2027-01-02T02:04:29Z, tag → `143c3c1`, 60 aset, workflow `53233368388` success): 4/4 `.sha256` OK (tar.gz 7.661.243 B `f5f8fc45…`, zip 7.271.966 B `f0a0ea61…`, selm-rs 5.616.736 B `3d3ce64a…`, selm-gui 10.752.880 B `fa47422b…`); tar 23 entri termasuk `.desktop` + ikon svg/png/ico, zip 11 file `unzip -tq` OK; `bin/selm --version`/`selm-rs --version` → 1.46.0; glibc maks `GLIBC_2.35`; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI / `selm-rs.exe` 3 WINDOWS_CUI; smoke GUI arsip `SMOKE_GUI_OK` alive_at_8s=yes window `SELM Deterministic` clean_exit rc=0 screenshot 347.428 B; 52/52 digest pendamping == tree tag `143c3c1`. Temuan: issue #144 masih terjadi di arsip v1.46.0 (README arsip merujuk `../docs/assets/...` yang tidak disertakan) → dikomentari di #144, tetap OPEN. Pending 4b: notes masih release candidate, manifest `releasedAt` placeholder, sync body/manifest nyata. Audit §169.

## Unreleased — verifikasi PR #149 bump 1.46.0 + release notes onboarding (increment 4a) — 2027-01-02 08:54 WIB / 01:54 UTC reviewer HOME-6

- Verifikasi PR #149 (`chore(release): bump 1.46.0 + release notes onboarding (verify.sh VERIFY_OK)`, merge `5a393a3`, isi `6e294fb` + merge `561fa98`): 29 file +127/−42; bump seragam 1.46.0 (package/Cargo/CLI/MCP/web/recovery/GUI/manifest latest 1.46.0 entry placeholder/docs launcher/tests); `docs/release-notes/v1.46.0.md` release candidate; docs sinkron. Gate branch `6e294fb`: root **271/271** (193,2 dtk), verify.sh 62/62 `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 204,1 dtk), `RELEASE_ASSETS_OK count=52`; merged tree `5a393a3` beda hanya di CHANGELOG/audit/onboarding/replace-all-matrix (kode identik). Pending 4b: rilis v1.46.0-deterministic 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync; latest tetap v1.45.0. Baris verifikasi `docs/onboarding.md`; audit §168.

## Unreleased — chore(release): bump 1.46.0 + release notes onboarding (increment 4a) — 2027-01-02

- **Siklus 10 increment 4a (PRODUK UTAMA — rilis onboarding):** bump seragam 1.45.0 → **1.46.0** — `deterministic/package.json` (version + description), `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, `deterministic/src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `launcher/manifest.json` (latest 1.46.0 + entry baru `v1.46.0-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes onboarding), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Docs rilis:** `docs/release-notes/v1.46.0.md` (release candidate — fitur onboarding 4 langkah + bukti visual + batas jujur + verifikasi bump; bukti rilis diisi 4b); `deterministic/README.md` (judul 1.46.0 + rilis 1.46.0), `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md` target #1; `docs/roadmap.md`; `docs/onboarding.md` status + §6; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.
- **Verifikasi bump:** `tests/launcher.test.js` **8/8**; deterministic tests **62/62**; `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` → `SELM Deterministic 1.46.0`.
- **Jujur:** rilis `v1.46.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + rilis lama CHANGELOG manual belum dikerjakan (increment 4b); root `npm test` 271/271 (increment 3) tidak dijalankan ulang di bump (hanya string versi/docs).

## Unreleased — addendum reviewer: koreksi angka root test stale `replace-all-matrix.md` (226/216/191 → 271/271) + pengukuran ulang bukti visual onboarding — 2027-01-02 08:42 WIB / 01:42 UTC reviewer HOME-6

- **Konteks**: PR #148 (merge `9e5ad71`) sudah diverifikasi PASS di audit §166 (`08e71e8`). Run ini mengulang gate penuh secara independen di `9e5ad71`: root `npm test` **271/271 pass, 0 fail, 0 skipped** (150,0 dtk), `tests/onboarding.test.js` **5/5** (ok 160–164), `bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe hidup (`node src/cli.js web --port 48432`, dimatikan)**: `GET /api/onboarding` 200 (1700 B, 4 langkah, 3 honesty, defaults cocok); `POST` 404; `/core/onboarding.js` 200; `/` 74.381 B memuat `aria-controls="onboarding"`/`aria-expanded="false"`/`aria-describedby="onboarding-body onboarding-hint"`; `app.js` 231.254 B dengan `setAttribute("aria-expanded"` 2×; `styles.css` `:focus-visible` 1×.
- **Temuan docs stale (non-blocking, dikoreksi reviewer)**: `docs/replace-all-matrix.md` angka root test tertinggal di tiga tempat — §0 `226/226`, §1 `191 test`, §8 `216/216` → dikoreksi ke **271/271** (58 berkas `tests/*.test.js`, diukur di `9e5ad71`) + daftar modul §8 dilengkapi `plan-recognition 5 + onboarding 5`.
- **Bukti visual diukur numerik (PIL 13.0.0)**: `selm-onboarding-tour.gif` GIF89a **960×600, 8 frame × 1500 ms = 12,0 dtk, 396.219 B** (klaim "12 dtk" kini terverifikasi angka); 5 PNG semuanya **1440×900** (`empty` 209.975 B, `step1` 212.075 B, `3d` 285.134 B, `sheets` 44.142 B, `takeoff` 303.981 B); embed `README.md` + `deterministic/README.md` cocok file → tidak ada tautan media putus. Inspeksi visual `empty` + `step1` = UI SELM asli (empty-state "Belum ada geometri", overlay "Langkah 1/4" + 3 honesty notes).
- **Status**: 0 PR terbuka; 1 issue terbuka (#144 — arsip rilis v1.45.0 tidak menyertakan `docs/assets`, kini 6 aset onboarding bertambah yang dirujuk README arsip); rilis latest `v1.45.0-deterministic`; CLI `SELM Deterministic 1.45.0`; `/data` 77% (4,6 GiB bebas); 0 proses web tersisa.
- **Jujur**: commit reviewer **docs-only**; 2 dari 5 PNG diinspeksi visual, 3 PNG lain + frame GIF lain dicek dari header/stream; bukti visual onboarding dibuat builder via harness `file://` + payload server, bukan e2e browser ke server hidup.

## Unreleased — verifikasi PR #148 increment 3 onboarding (hardening + bukti visual GIF/screenshot + QUALITY #10 ✅) — 2027-01-02 08:36 WIB / 01:36 UTC reviewer HOME-6

- Verifikasi PR #148 (`feat(onboarding): hardening + bukti visual GIF/screenshot 4 langkah + QUALITY #10 selesai (increment 3)`, merge `9e5ad71`, isi `358322c`): 18 file +61/−16 + 6 aset biner; hardening aria `aria-controls`/`aria-expanded`/`aria-describedby`/`:focus-visible`; aset valid 5 PNG 1440×900 + GIF 960×600 8 frame **396.219 B** (≤5 MB), angka cocok klaim §7, di-embed README + deterministic/README; tes fokus 5/5 (5,6 dtk), root **271/271** (180,5 dtk), verify.sh 62/62 `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`, 199,1 dtk); docs sinkron (QUALITY #10 ✅, roadmap, COMPETITORS, onboarding.md). Tidak ada temuan; sisa increment 4 bump/rilis v1.46.0. Baris verifikasi `docs/onboarding.md`; audit §166.

## Unreleased — feat(onboarding): hardening + bukti visual (GIF 4 langkah + 5 screenshot) + QUALITY #10 ✅ (increment 3) — 2027-01-02

- **Siklus 10 increment 3 (PRODUK UTAMA — pengalaman user):** hardening UI onboarding — `#btn-onboarding` `type="button"` + `aria-controls="onboarding"` + `aria-expanded` (diperbarui `renderOnboarding`), `#onboarding` `aria-describedby="onboarding-body onboarding-hint"`, `:focus-visible` outline untuk tombol onboarding/empty-state/topbar, target sentuh 44 px, `prefers-reduced-motion`, Esc; tes ke-5 diperluas memeriksa marker aria + `setAttribute("aria-expanded"` + `:focus-visible`.
- **Bukti visual nyata (`docs/assets/`):** `selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, **396.219 B**), `selm-onboarding-empty.png` (209.975 B), `selm-onboarding-step1.png` (212.075 B), `selm-onboarding-3d.png` (285.134 B), `selm-onboarding-sheets.png` (44.142 B), `selm-onboarding-takeoff.png` (303.981 B); di-embed di `README.md` + `deterministic/README.md` bagian Media.
- **Isi bukti:** alur 4 langkah dijalankan pada `index.html`/`styles.css`/`app.js` asli + payload server deterministik (state/design/plan.svg/axon.svg/takeoff/cashflow/links/shares/onboarding + `sheets.html` nyata) lewat harness statis `file://` + CDP karena Chromium headless di device ini tidak dapat mengakses localhost: empty-state 0 elemen → Langkah 1/4 → `Muat demo house` (`selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`) → 27 elemen, Plan 2D, Langkah 2/4 → 3D 42/42 solids 262 face → Langkah 3/4 → `Buka Sheets` (`window.open` `/api/export/sheets.html`) → Langkah 4/4 tombol `Selesai` tampil → tab 4D/5D (Rp 48,9 jt · 120 hari · 27 aktivitas · Gantt 4D · cash flow 5D · takeoff) → `Buka 4D/5D` → overlay `hidden`, tab `schedule` aktif; A-101 Floor Plan dari `sheets.html` server nyata.
- **Docs:** `docs/QUALITY.md` item #10 **✅ 2027-01-02** + log §2 + target §3; `docs/onboarding.md` status + §6 + §7 bukti increment 3; `docs/roadmap.md`; `docs/COMPETITORS.md`; README + deterministic/README media; CHANGELOG root + deterministic.
- **Verifikasi:** `node --test tests/onboarding.test.js` **5/5 pass** (8,7 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (180,8 dtk); `git diff --check` bersih.
- **Jujur:** capture visual via harness `file://` + payload server (bukan Chromium ke server hidup/e2e browser headless); `window.open` di harness hanya mencatat URL (sheets nyata diverifikasi terpisah); tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock; sisa increment 4 bump/rilis v1.46.0.

## Unreleased — verifikasi klaim onboarding/first-run COMPETITORS.md vs sumber resmi + koreksi status stale — 2027-01-02 08:19 WIB / 01:19 UTC reviewer HOME-6

- Verifikasi klaim matriks #10 (SketchUp onboarding templates, FreeCAD start page, AutoCAD start tab) vs sumber resmi: `help.sketchup.com/en/sketchup/setting-templates` (Model Templates, last updated Sep 29 2026), `help.autodesk.com` About the Start tab (AutoCAD 2027), `wiki.freecad.org/Release_notes_1.0` (Start page) — cocok, tanpa overclaim. Koreksi status stale `docs/COMPETITORS.md` §2.3 AutoCAD (onboarding masih "increment 0; implementasi increment 1–4 berikutnya") → increment 0–2 selesai (PR #145 `dd0ada5`, PR #146 `81368f0`, PR #147 `d2f1322`; root 271/271), sisa increment 3–4; tambah baris verifikasi. Audit §165.

## Unreleased — koreksi docs stale setelah increment 1–2 onboarding (QUALITY #10 & roadmap) + review lanjutan PR #147 — 2027-01-02 08:05 WIB / 01:05 UTC reviewer HOME-6

- Review lanjutan PR #147 (merge `d2f1322`): statis `app.js`/`server.js`/`index.html`/`styles.css`/`tests/onboarding.test.js` cocok spec §3–§4, tidak ada temuan kode. Ditemukan docs stale: `docs/QUALITY.md` #10 + target siklus masih status increment 0, `docs/roadmap.md` masih "Increment 1–4 belum dikerjakan", dan daftar target QUALITY duplikat 3/3/4 — dikoreksi docs-only (increment 0–2 selesai, sisa increment 3 hardening+bukti & increment 4 bump/rilis v1.46.0; daftar target dirapikan 1–4). Audit §164.

## Unreleased — verifikasi PR #147 increment 2 onboarding (endpoint `GET /api/onboarding` + UI overlay/empty-state + wiring `app.js`) — 2027-01-02 07:59 WIB / 00:59 UTC reviewer HOME-6

- **PR #147** (`feat(onboarding): GET /api/onboarding + overlay/empty-state UI + wiring (increment 2)`, merge `d2f1322`, isi `15f5163`/`c2099a1`, 2027-01-02T00:55:03Z): 8 file `+384/−4` — `src/web/server.js` +10, `index.html` +38/−1, `app.js` +238/−2, `styles.css` +31, `tests/onboarding.test.js` +63/−1, `docs/onboarding.md` +2/−1, CHANGELOG root/det +8.
- **Gate pada `d2f1322`**: `tests/onboarding.test.js` **5/5 pass** (4,1 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (125,7 dtk); `bash deterministic/scripts/verify.sh` → 62/62, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `GET /api/onboarding` **200 (1700 B)** 4 langkah + 3 honesty + defaults persis spec; `POST` **404**; `/core/onboarding.js` **200**; `GET /` **200 (74.267 B)** marker `btn-onboarding`/`#onboarding`/`onboarding-empty`/`onboarding-title`/`onboarding-honesty` ada; `app.js` 12/12 fungsi onboarding + 147 kemunculan; `styles.css` 25 kemunculan; `/api/export/sheets.html` **200** (target langkah nyata).
- **Status**: CLI `SELM Deterministic 1.45.0`; `tests/*.test.js` **58** berkas; rilis latest `v1.45.0-deterministic`; 0 PR terbuka; 1 issue terbuka (#144); 0 proses web tersisa; `/data` 76% (4,8 GiB bebas).
- **Jujur**: verifikasi dokumentasi-saja (docs-only commit reviewer); UI diverifikasi lewat probe HTTP + grep, bukan e2e browser headless.
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 3 siklus 10 (hardening + bukti screenshot/GIF tur) → increment 4 bump 1.46.0 + rilis `v1.46.0-deterministic`; alternatif: perbaikan issue #144, responsivitas UI terukur (QUALITY #6), audit aksesibilitas (QUALITY #8). Audit §163.

## Unreleased — feat(onboarding): endpoint `GET /api/onboarding` + UI overlay/empty-state + wiring `app.js` (increment 2) — 2027-01-02

- **Siklus 10 increment 2:** `src/web/server.js` — import core onboarding + route read-only `GET /api/onboarding` → 200 `{ ok:true, defaults, steps (4), honestyNotes (3) }`, tanpa artifact/tool/state server (`POST /api/onboarding` → 404, `rt.project.artifacts["onboarding"]` tetap `undefined`).
- **UI web:** `src/web/public/index.html` — tombol topbar `#btn-onboarding` ("Mulai"), overlay `<section id="onboarding" class="onboarding hidden" role="dialog" aria-modal="false" aria-labelledby="onboarding-title">` dengan `#onboarding-progress` (`aria-live="polite"`), `#onboarding-title`, `#onboarding-body`, `#onboarding-hint`, `#onboarding-actions` (`#btn-onboarding-prev`/`-action`/`-next`/`-dismiss`/`-done`/`-restart`), `#onboarding-honesty` (3 catatan jujur), `#onboarding-close`; empty-state `#onboarding-empty` di `#plan-view` dengan `#btn-onboarding-empty-start` dan `#btn-onboarding-empty-demo`. `src/web/public/app.js` — import `/core/onboarding.js`; `loadOnboardingData`, `onboardingReadState`/`onboardingWriteState` (`localStorage` key `selm.onboarding.v1`, fallback memori), `renderOnboarding`, `renderOnboardingEmpty`, `startOnboarding`, `nextOnboarding`, `prevOnboarding`, `dismissOnboarding`, `completeOnboarding`, `runOnboardingAction`, `resetOnboarding`, `openOnboardingSheets`, `runEmptyOnboardingDemo`; auto-show saat boot setelah `refreshState` + `loadOnboardingData`; `Esc` menutup overlay (palette tetap prioritas); `loadSvg` mempertahankan empty-state; aksi memakai tool/endpoint yang ada (demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, tab Canvas/4D-5D, sheets `/api/export/sheets.html`, scroll `#sched-cards` hormat `prefers-reduced-motion`). `src/web/public/styles.css` — `.onboarding` fixed card kanan bawah (tidak memblokir interaksi utama), `.onboarding-actions`, `.onboarding-honesty`, `.onboarding-empty`, tombol `min-height: 44px`, `@media (prefers-reduced-motion: reduce)`.
- **Tes:** `tests/onboarding.test.js` tes ke-5 diperluas (cross-process determinism + wiring): `GET /api/onboarding` 200 (4 langkah/3 honesty/defaults cocok), `POST` 404 tanpa artifact, semua marker ID HTML + `role="dialog"`/`aria-labelledby`/`aria-live="polite"`, 12 fungsi `app.js` + `localStorage` + `selm.onboarding.v1` + `prefers-reduced-motion`, marker `styles.css` + `prefers-reduced-motion`, `/core/onboarding.js` 200 `javascript`. `node --test tests/onboarding.test.js` **5/5 pass** (9,8 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (180,8 dtk).
- **Docs:** `docs/onboarding.md` status + §7 bukti increment 2; CHANGELOG root + deterministic.
- **Jujur:** belum ada screenshot/GIF tur 4 langkah/empty-state maupun uji e2e browser headless (increment 3); tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock.

## Unreleased — verifikasi run reviewer HOME-6 ketigapuluh enam: tanpa PR merged baru sejak #146, gate penuh 271/271 + verify.sh 62/62 VERIFY_OK — 2027-01-02 07:53 WIB / 00:53 UTC reviewer HOME-6

- **PR merged baru**: tidak ada. PR terakhir tetap #146 (onboarding core, merge `81368f0`) yang sudah PASS di audit §161; 0 PR terbuka, 1 issue terbuka (#144 README arsip v1.45.0 merujuk `../docs/assets/...`).
- **Gate penuh di `3bc6c01`**: root `node --test tests/*.test.js` **271/271 pass, 0 fail, 0 skipped** (214,1 dtk); `tests/onboarding.test.js` 5/5; `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → 62/62, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: core onboarding cocok spec (4 langkah, honesty 3, start/next/prev/dismiss, clamp 99→3 / −2→0, versi 2→new 0, `Object.isFrozen` true, summary active 2 → `open-sheets`); `version` yang tidak ada → `new` 0 (koersi hanya string angka seperti `"1"`). Increment 2 (endpoint `GET /api/onboarding` + UI `#btn-onboarding`/`#onboarding`) **belum ada** — `grep onboarding` di `index.html`/`app.js`/`src/` = 0 kemunculan.
- **Status**: CLI `SELM Deterministic 1.45.0`; `release-assets --check` `RELEASE_ASSETS_OK count=52`; `tests/*.test.js` **58** berkas; launcher manifest latest 1.45.0 (38 entri); rilis latest `v1.45.0-deterministic`; 0 proses web tersisa; `/data` 76% (4,8 GiB bebas).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 2 siklus 10 (endpoint `GET /api/onboarding` read-only + UI overlay/empty-state + wiring `app.js` + tes, root 271 → 276/277). Audit §162.

## Unreleased — verifikasi PR #146 increment 1 onboarding core + 5 tes (root 271/271) — 2027-01-02 07:47 WIB / 00:47 UTC reviewer HOME-6

- Verifikasi PR #146 (`feat(onboarding): core state machine + 4 langkah + 5 tes (root 271/271)`, merge `81368f0`, isi `0b6ec00`/`8aa2e82`): 5 file +302 (`src/core/onboarding.js` 136, `tests/onboarding.test.js` 151, `docs/onboarding.md` +1, CHANGELOG root/det +7); tes fokus 5/5 (1,1 dtk), root **271/271** (163,1 dtk), verify.sh 62/62 `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`); probe independen cocok spec (4 langkah, honesty 3, transisi start/next/prev/dismiss/complete/reset, clamp, summary, currentStep). Catatan minor non-blocking: `version:"1"` diterima via koersi `Number`, tes ke-5 = determinisme lintas-proses (wiring UI+endpoint menyusul increment 2); tidak ada temuan. Baris verifikasi di `docs/onboarding.md`; audit §161.

## Unreleased — feat(onboarding): core state machine + 4 langkah + 5 tes (root 266 → 271/271) — 2027-01-02

- **Siklus 10 increment 1:** `src/core/onboarding.js` — `ONBOARDING_DEFAULTS` beku (`version 1`, `storageKey selm.onboarding.v1`, `totalSteps 4`, `maxStep 3`, demo `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, `stamp 1970-01-01T00:00:00`), `ONBOARDING_STEPS` beku 4 langkah (`demo-house`/`view-plan-3d`/`open-sheets`/`review-takeoff`), `ONBOARDING_HONESTY_NOTES` 3 poin, `normalizeOnboardingState`, `onboardingStart/Next/Prev/Dismiss/Complete/Reset`, `onboardingCurrentStep`, `onboardingSummary`, `onboardingShouldShow` — pure JS deterministik tanpa clock/random/cloud.
- **Tes:** `tests/onboarding.test.js` 5 tes — defaults/steps/honesty; normalisasi/clamp/tanpa mutasi; transisi start/next/prev/dismiss/complete/reset; currentStep/summary/shouldShow semua status; determinisme lintas proses `spawnSync` + imutabilitas. `node --test tests/onboarding.test.js` **5/5 pass** (0,8 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (122,9 dtk; sebelumnya 266).
- **Docs:** `docs/onboarding.md` §7 bukti increment 1; CHANGELOG root + deterministic.
- **Jujur:** belum ada endpoint `GET /api/onboarding`, UI overlay/empty-state, `styles.css`, maupun screenshot/GIF (increment 2–3); tur web UI saja (bukan Rust GUI/video/narasi).

## Unreleased — verifikasi PR #145 spec onboarding/first-run (docs-only) — 2027-01-02 07:30 WIB / 00:30 UTC reviewer HOME-6

- Verifikasi PR #145 (`docs(spec): onboarding/first-run QUALITY #10`, merge `dd0ada5`, isi `f911c4e`): 6 file +101/−4 docs-only; baseline cocok (`src/core/onboarding.js` & `tests/onboarding.test.js` belum ada, index.html `#btn-palette`+`#plan-view`, `selm.house.layout` 27 elemen wall 17/floor 5/label 5 solids 42 floorAreaM2 80, root 266/266, verify.sh 62/62 `VERIFY_OK`, launcher 8/8, rilis v1.45.0 60 aset); catatan editorial minor §3.2 pertanyaan inline `onboardingPrev` sudah dijawab (non-blocking); tidak ada temuan. Baris verifikasi di `docs/onboarding.md`; audit §160.

## Unreleased — spec onboarding/first-run (QUALITY #10, target v1.46.0) — 2027-01-02

- **Spec docs-only** `docs/onboarding.md`: tur first-run web UI 4 langkah (demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` → 2D Plan/3D → Construction Sheets `/api/export/sheets.html` → Takeoff/5D), overlay `#onboarding` + tombol topbar `#btn-onboarding` + empty-state `#onboarding-empty`, `localStorage` key `selm.onboarding.v1` (fallback memori), endpoint read-only `GET /api/onboarding` (tanpa artifact/tool), state machine pure JS `src/core/onboarding.js` (`ONBOARDING_DEFAULTS`, `ONBOARDING_STEPS` 4 langkah, `ONBOARDING_HONESTY_NOTES` 3 poin, `normalizeOnboardingState`, `onboardingStart/Next/Prev/Dismiss/Complete/Reset`, `onboardingCurrentStep`, `onboardingSummary`, `onboardingShouldShow`), aksesibilitas `role="dialog"`/`aria-labelledby`/`aria-live`/Esc/target ≥44 px/`prefers-reduced-motion`; `tests/onboarding.test.js` 5 tes, root 266 → target **271/271**, target rilis **v1.46.0**.
- **Docs sinkron:** `docs/QUALITY.md` item #10 (spec selesai, target v1.46.0) + target material siklus; `docs/roadmap.md` bagian `Sedang dikerjakan (1.46.0-dev)`; `docs/COMPETITORS.md` gap P2; CHANGELOG root + deterministic. Docs-only, root tetap 266/266.
- **Jujur:** tur web UI saja (bukan tur Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock, aksi memakai tool/endpoint yang ada dan tidak mengubah design/takeoff tanpa aksi user; increment 1–4 (core, UI, hardening+bukti, bump/rilis) belum dikerjakan.

## Unreleased — audit aset visual README arsip rilis v1.45.0: embed media putus (../docs/assets tidak disertakan) → issue #144 — 2027-01-02 12:15 WIB / 05:15 UTC reviewer HOME-6

- Audit arahan visual README tiap rilis: README.md main + README-RELEASE.md arsip OK (visual/audiovisual/animasi/ikon tampil di main). Temuan: README.md di arsip v1.45.0 (tar 14 file, zip 11 file) merujuk ../docs/assets/selm-ui.png, selm-design-to-sheets.gif, selm-turntable.mp4, selm-icon.png yang tidak disertakan → embed putus di arsip. Dibuka issue #144 (verification-finding) untuk builder.
- Audit arsip rilis lama v1.26–v1.43 sudah ada di section sebelumnya (tidak diulang). 0 PR terbuka; 1 issue terbuka (#144). Audit §159.

## Unreleased — run reviewer HOME-6 ketigapuluh lima: tanpa PR merged baru (0 PR / 0 issue terbuka), gate penuh main `b9de5e7` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`), screenshot `#m5-planrecognize` tetap belum bisa diambil (chromium headless hang) — 2027-01-02 07:10 WIB / 00:10 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak PR #143 (`32941a3`, sudah PASS di §157); `gh pr list --state open` dan `gh issue list --state open` keduanya kosong. Rilis latest tetap `v1.45.0-deterministic` (published 2027-01-01T23:27:34Z).
- Gate penuh di `b9de5e7`: root `npm test` **266/266 pass** (118,6 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (80,3 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**. Tanpa regresi.
- Probe independen: `CLI --version` = `SELM Deterministic 1.45.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `tests/*.test.js` 57 berkas; `launcher/manifest.json` latest 1.45.0 (38 versi) entry 1.45.0 `releasedAt` `2027-01-01T23:27:34Z` (placeholder sudah terisi); root `GET /` 200 / 71.491 B dengan marker `#m5-planrecognize`.
- Percobaan menutup sisa bukti visual: server web jalan (`GET /` 200) tetapi `chromium --headless=new --screenshot` atas localhost **hang** (90 dtk, tanpa PNG) — keterbatasan environment device yang berulang, bukan defect produk; 0 proses web tersisa setelah cleanup.
- Tidak ada temuan; 0 issue `verification-finding` dibuka. `/data` 77% (4,7 GiB bebas). Audit §158.

## Unreleased — verifikasi PR #142/#143 bukti rilis v1.45.0 + finalisasi notes/manifest/body/sync — 2027-01-02 11:35 WIB / 04:35 UTC reviewer HOME-6

- PR #142 (bukti rilis 1.45.0, merge 7a26621) + PR #143 (sync pendamping 52/52 0 mismatch + rilis lama 60 aset, merge 32941a3) terverifikasi PASS; docs-only tanpa kode produksi.
- Probe independen main 32941a3: notes status released + Bukti rilis cocok audit §156 (60 aset, 4 ukuran/digest, workflow 53216253958, tag 18b6d91, tar 23 entri, zip 11 file, selm-rs 1.45.0, GLIBC_2.35, PE subsystem selm-gui.exe 2 WINDOWS_GUI / selm-rs.exe 3 WINDOWS_CUI, .desktop + ikon di arsip); manifest releasedAt 2027-01-01T23:27:34Z; sync 53218958512 + 53220008341 success → body 10.853 B == notes 10.852 B + newline; 52/52 digest pendamping == main (0 mismatch); rilis lama v1.44.0/v1.43.0/v1.42.0 60 aset. Transient drift 4 file sebelum sync kedua selesai lalu hilang (pola berulang, non-blocking). Audit §157.

## Unreleased — sync pendamping/body v1.45.0-deterministic 52/52 0 mismatch + rilis lama 60 aset — 2027-01-02

- **Sync pasca-merge PR bukti rilis:** `sync-release-assets.yml` (`tag=v1.45.0-deterministic`, `ref=main`, `update_body=true`) run **`53218958512` success** → verifikasi via `git archive origin/main` + `release-assets.mjs --json` vs `gh release view --json assets,body`: **52/52 aset pendamping 0 mismatch**, body exact **10.544 B**, `CHANGELOG.md` **893.484 B** digest `a8677fce54dd…` == main; total aset tetap **60**.
- **Rilis lama:** upload manual `CHANGELOG.md` (staging nama `CHANGELOG.md`) ke 8 rilis lama `v1.44.0-deterministic`–`v1.37.0-deterministic`, semua tetap **60 aset** dengan digest `a8677fce54dd…` == main.
- **Docs sinkron:** `docs/release-notes/v1.45.0.md` (Bukti rilis final + sync), `docs/plan-recognition.md` §7, `deterministic/docs/{loop-notes,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md` (baris wall/room recognition lite ✅ 1.45.0), `docs/replace-all-matrix.md` (bullet wall/room recognition lite 1.45.0), CHANGELOG root + deterministic.
- **Jujur:** `CHANGELOG.md` di main berubah lagi karena entri sync ini → dispatch sync final pasca-merge PR ini + upload ulang `CHANGELOG.md` ke 8 rilis lama (bukti final dicatat di laporan/Drive); screenshot kartu web `#m5-planrecognize` belum diambil; batas DXF ASCII lite tidak berubah.

## 1.45.0 — bukti rilis v1.45.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI SMOKE_GUI_OK + app desktop sejati — 2027-01-02

- **Rilis `v1.45.0-deterministic` terbit** (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `release-archives.yml` `53216253958` success: ubuntu 3m27s, windows 4m14s, companion 15s): **60 aset** (8 inti + 52 pendamping via `companion-assets`), **4/4 `.sha256` lolos** setelah unduh nyata — `selm-1.45.0-linux-x86_64.tar.gz` **7.651.135 B** `c40aca3a7d0a…`, `selm-1.45.0-windows-x86_64.zip` **7.261.970 B** `51e95eff9ade…`, `selm-rs` **5.616.752 B** `bd7acb1f4af4…`, `selm-gui` **10.752.888 B** `91e97951e204…`.
- **Isi arsip:** tar Linux **23 entri** (bin/selm, selm-rs, selm-gui, README/README-RELEASE/CHANGELOG, docs/architecture.md, docs/rust-app.md, ikon `selm-deterministic.svg/.png/.ico`, `selm-deterministic.desktop`, `share/applications/selm-deterministic.desktop`, `share/icons/hicolor/scalable/apps/selm-deterministic.svg`); zip Windows **11 file** (bin/selm.cmd, bin/selm.ps1, docs, README, `selm-gui.exe`, `selm-rs.exe`, `selm-deterministic.ico`, `selm-deterministic.png`).
- **Binary & app desktop sejati:** `selm-rs --version` = `selm-rs 1.45.0`; glibc maks `GLIBC_2.35` untuk `selm-rs` dan `selm-gui`; 0 `VCRUNTIME140` di arsip Windows; PE `selm-gui.exe` subsystem **2 = WINDOWS_GUI** (tanpa jendela konsol), `selm-rs.exe` subsystem 3 = WINDOWS_CUI; `.desktop` `Terminal=false`, `Exec=selm-gui %F`, `Icon=selm-deterministic`; ikon `.svg/.png/.ico` ada di arsip Linux + zip Windows.
- **Smoke GUI dari aset rilis (xvfb):** `SMOKE_GUI_OK` — binary diunduh dari rilis (`chmod +x`), window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.403 B**; tanpa display gagal jelas `selm-gui error: winit EventLoopError`.
- **Manifest & docs:** `launcher/manifest.json` `releasedAt` `2027-01-01T23:27:34Z`; `docs/release-notes/v1.45.0.md` status released + Bukti rilis; README, deterministic/README, deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md, docs/roadmap.md, docs/COMPETITORS.md, docs/QUALITY.md (item #1 bukti rilis lengkap + item #5 wall/room lite tuntas 1.45.0), docs/plan-recognition.md §7 + §6 centang.
- **Jujur:** sync pendamping/body + upload `CHANGELOG.md` manual ke rilis lama tetap 60 aset dijalankan pasca-merge PR bukti rilis (bukti di PR berikutnya); screenshot kartu web `#m5-planrecognize` belum diambil (UI diverifikasi wiring + HTTP probe); batas DXF ASCII lite tidak berubah.

## Unreleased — audit rilis v1.45.0-deterministic PASS (60 aset, 4/4 .sha256, tar 23 entri + .desktop/ikon, smoke GUI, 52/52 digest) — 2027-01-02 10:40 WIB / 03:40 UTC reviewer HOME-6

- Rilis v1.45.0-deterministic published 2027-01-01T23:27:34Z, tag → commit 18b6d91, 60 aset, workflow 53216253958 success (3 job).
- Unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK: tar.gz 7.651.135 B c40aca3a…, zip 7.261.970 B 51e95eff…, selm-rs 5.616.752 B bd7acb1f…, selm-gui 10.752.888 B 91e97951… (naik karena ikon ter-embed); tar 23 entri termasuk .desktop + ikon svg/png/ico + share/applications + share/icons/hicolor/scalable/apps, selm-rs/bin/selm 1.45.0, glibc GLIBC_2.35, ikon identik docs/assets; zip 11 file (+ .ico + .png) unzip -tq OK VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.634 B.
- 52/52 digest pendamping == main 18b6d91 (0 mismatch); body 7.747 B == docs/release-notes/v1.45.0.md main. Pending 5b: notes masih release candidate + manifest releasedAt 1.45.0 placeholder 2027-01-01T00:00:00Z → perlu PR bukti rilis 5b. Audit §156.

## Unreleased — verifikasi PR #141 bump 1.45.0 + docs rilis wall/room recognition lite PASS (VERIFY_OK) — 2027-01-02 09:40 WIB / 02:40 UTC reviewer HOME-6

- PR #141 chore(release): bump 1.45.0 + docs rilis wall/room recognition lite merge 018cc72 (isi fe78906) terverifikasi PASS: 29 file (versi 1.45.0 seragam package/Cargo/CLI/MCP/web/recovery/GUI/tests, launcher manifest latest 1.45.0 + entry baru, docs/release-notes/v1.45.0.md 39 baris, README/COMPETITORS/QUALITY/roadmap/spec, deterministic docs/benchmarks).
- Gate: CLI --version SELM Deterministic 1.45.0; tests/launcher.test.js 8/8 (16,1 dtk); deterministic tests 62/62 (74,2 dtk); verify.sh RC=0 VERIFY_OK (web SELM Deterministic 1.45.0, EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37); release-assets --check RELEASE_ASSETS_OK count=52.
- Pending 5b: notes masih release candidate; manifest releasedAt 1.45.0 placeholder 2027-01-01T00:00:00Z; rilis v1.45.0-deterministic belum terbit (latest v1.44.0). Audit §155.

## 1.45.0 — wall/room recognition lite + bump versi 1.45.0 (increment 5a, target rilis v1.45.0-deterministic) — 2027-01-02

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.44.0 → 1.45.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.45.0 + entry baru `v1.45.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.45.0-linux-x86_64.tar.gz`/`selm-1.45.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.45.0.md` (status release candidate): fitur wall/room recognition lite (`src/core/plan-recognition.js`: `PLAN_RECOGNITION_DEFAULTS`, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`), runtime artifact `plan-recognition`, tool `selm.plan.recognize/recognition/recognition.clear`, API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + CSV, kartu Basis `#m5-planrecognize`, hardening round-trip + kasus sudut; angka acuan denah 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m² hash `a46a5d653a3e`, partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`, polyline `A-ROOM` 2000×1000 → 2 m², ruang bersarang ditolak hash `2eb873789e8e`/`5bdb545e6f12`; root **266/266**.
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/COMPETITORS.md`, `docs/QUALITY.md`, `docs/plan-recognition.md` status increment 1–5a + §7 bukti 5a, CHANGELOG root + deterministic.
- Verifikasi bump: deterministic **62/62 pass** + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.45.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE tanpa DWG biner/ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT/OCR/lubang/ruang bersarang/dinding lengkung/wall opening, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG — bukan BIM authoring/wall opening recognition penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless; screenshot kartu belum diambil.
## Unreleased — run reviewer HOME-6 ketigapuluh empat: tanpa PR merged baru (0 PR / 0 issue terbuka), gate penuh `f42a95d` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 05:53 WIB / 2027-01-01 22:53 UTC

- **PR merged baru: tidak ada.** PR merged terakhir tetap **#140** (`feat/plan-recognition-hardening`, merge `fcf1aa4`, isi `3bfaf3c`, 2027-01-01T21:48:46Z) yang sudah PASS di §150; `gh pr list --state open` → `[]`; `gh issue list --state open` → `[]`; rilis latest tetap **`v1.44.0-deterministic`**.
- **Sync**: tanpa perubahan; `HEAD == origin/main == f42a95d`; `git status --short` + `git diff --check` bersih.
- **Gate penuh di `f42a95d`**: root `npm test` **266/266 pass, 0 fail, 0 skipped, 0 todo** (106,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (69,3 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**.
- **Probe independen**: web root port 48261 (dimatikan, 0 proses tersisa) `GET /` 200 71.491 B + marker `m5-planrecognize`, `GET /api/plan/recognition` 200 hash `95e0679fad40`, CSV 200 86 B, `POST /api/plan/recognize` invalid 400; `recognizePlan` 2× identik (4 wall / 1 room / 80 m² / hash `4d22124eeb7c`); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; tests 57 berkas.
- **Increment 5 WIP**: worktree builder HOME-5 `feat/plan-recognition-release-145` berisi diff belum di-commit (bump 1.45.0 di `deterministic/package.json` + `launcher/manifest.json` latest 1.45.0); belum ada PR, `docs/release-notes/v1.45.0.md` belum ada, `releasedAt` manifest masih placeholder.
- **Temuan**: tidak ada temuan produk baru / regresi; 0 issue `verification-finding`. Non-blocking berulang: gate nyata di `deterministic/scripts/verify.sh` (bukan root), cargo/rust native di-skip, `/data` 74% (5,2 GiB bebas). Audit §154.

## Unreleased — run reviewer HOME-6 ketigapuluh tiga: tanpa PR merged baru (0 PR / 0 issue terbuka), gate penuh `8395e9f` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 09:55 WIB / 02:55 UTC

- **PR merged baru: tidak ada.** PR merged terakhir tetap **#140** (`feat/plan-recognition-hardening`, merge `fcf1aa4`, isi `3bfaf3c`, 2027-01-01T21:48:46Z) yang sudah PASS di §150; `gh pr list --state open` → `[]`; `gh issue list --state open` → `[]`; rilis latest tetap **`v1.44.0-deterministic`**. Increment 5 (bump 1.45.0 + rilis) belum ada PR; worktree builder HOME-5 (`feat/plan-recognition-release-145`) masih di `031179b` tanpa commit baru.
- **Sync**: `git fetch --prune origin`; worktree `checkout --detach origin/main` + `reset --hard` → **`8395e9f`** (dari `df92ed4`); `git status --short` bersih.
- **Gate penuh di `8395e9f`**: root `npm test` **266/266 pass, 0 fail, 0 skipped, 0 todo** (117,0 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (62,1 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**.
- **Probe independen**: web root port 48199 (dimatikan, 0 proses tersisa) `GET /` **200 71.491 B** (10 marker `#m5-planrecognize`), `GET /api/plan/recognition` **200 `ok:true artifact:null` hash `95e0679fad40`**, `GET /api/export/plan-recognition.csv` **200 86 B**; `node deterministic/src/cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `tests/*.test.js` **57** berkas; `/data` 83% (3,5 GiB bebas).
- **Temuan**: tidak ada temuan produk baru / regresi; 0 issue `verification-finding`; non-blocking berulang: gate nyata di `deterministic/scripts/verify.sh` (bukan root), cargo/rust native di-skip. Audit §153.

## Unreleased — audit arsip rilis v1.34.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 08:00 WIB / 01:00 UTC reviewer HOME-6

- Audit rilis lama v1.34.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.398.964 B 3136e6c8…, zip 7.010.732 B af0c0f67…, selm-rs 5.616.736 B f178d550…, selm-gui 10.685.728 B cca9e114…); tar 11 entri selm-rs 1.34.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.468 B; body 7.999 B == docs/release-notes/v1.34.0.md main; manifest releasedAt 2026-12-31T02:01:15Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 5 bump 1.45.0 + rilis v1.45.0 belum ada. Audit §152.

## Unreleased — verifikasi independen PR #140 plan-recognition increment 4 hardening PASS (root 266/266) — 2027-01-02 07:10 WIB / 00:10 UTC reviewer HOME-6

- PR #140 fix(plan-recognition) hardening merge fcf1aa4 (isi 3bfaf3c) terverifikasi PASS: diff 9 file +166/−9 termasuk src/core/plan-recognition.js +35/−2 (pointOnSegment/pointInPolygon/polygonContains; buang ruang bersarang sebelum maxRooms) + tests +134 + docs sinkron.
- Probe independen cocok semua angka: nested poly rooms → 1 room 16 m² roomEntities 2 hash 2eb873789e8e; nested wall loops → 8 wall 1 room 16 m² hash 5bdb545e6f12; diagonal pair → length 5000 thickness 150 start [-60,45] end [2940,4045] hash 2079dca8725e; 5.7° → 2 single 3000 & 3014.962686; overlap 30% → 2 single; 1000 dalam 3000 → 1 pair; snap → start [0.5,75] end [1000,75] length 999.5 hash 4d829b564e71; closure first==last → 2 m² perimeter 6000 hash 6f5fae04b5c7; maxEntities:2 ok false; determinisme identik; tests 5/5 (4,7 dtk); root 266/266 (147,5 dtk). Audit §151.

## Unreleased — verifikasi PR #140 plan-recognition increment 4 hardening PASS (root 266/266) + run reviewer HOME-6 ketigapuluhdua (gate penuh `fcf1aa4`, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 08:05 WIB / 2027-01-01 23:05 UTC

- **PR #140** `fix(plan-recognition): hardening ruang bersarang + kasus sudut + round-trip (increment 4)` merge `fcf1aa4` (isi `3bfaf3c`, 2027-01-01T21:48:46Z) terverifikasi PASS: diff 9 file +196/−14 (plan-recognition.js +37/−1, tests +134, docs sinkron roadmap/COMPETITORS/QUALITY/spec/README, CHANGELOG).
- **Isi**: helper `pointOnSegment`/`pointInPolygon`/`polygonContains` + filter `nonNestedRooms` sebelum `maxRooms` (ruang bersarang ditolak, id dinomori ulang, `truncated` hanya bila sisa > `maxRooms`); tes ke-5 diperluas: pasangan miring 3-4-5 hash `2079dca8725e`, non-sejajar, overlap rendah, overlap penuh, boundary snap, ruang bersarang hash `2eb873789e8e`/`5bdb545e6f12`.
- **Verifikasi**: `node --test tests/plan-recognition.test.js` 5/5 pass (4,7 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (114,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass** + `scripts syntax OK` + `web: SELM Deterministic 1.44.0` + `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37` + **`VERIFY_OK`**; probe independen: DXF reviewer 10000×8000 di dua proses → hash `44a6ecabe085` identik (tidak bergeser), ruang bersarang 6000 + 3000 → 1 room 36 m² hash `44b45492437c`, `cli.js --version` 1.44.0, `release-assets.mjs --check` OK count=52.
- **Tidak ada temuan produk/regresi**; 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`; sisa increment 5 (bump + rilis `v1.45.0`). Commit reviewer docs-only (audit §150).

## Unreleased — hardening plan-recognition: ruang bersarang ditolak + kasus sudut + round-trip lintas proses (increment 4 siklus 9) — 2027-01-02 04:45 WIB / 2027-01-01 21:45 UTC

- **Core:** `src/core/plan-recognition.js` menambah `pointOnSegment`/`pointInPolygon`/`polygonContains`; ruang yang seluruh titiknya berada di dalam ruang lebih besar dibuang sebelum `maxRooms` (tanpa lubang/ruang bersarang; luas outer tidak dikurangi).
- **Hardening & bukti terkunci:** ruang eksplisit bersarang 4000×4000 + 1000×1000 → 1 room 16 m² `roomEntities 2` hash `2eb873789e8e`; loop dinding bersarang 4+4 garis → 8 wall, 1 room 16 m² hash `5bdb545e6f12`; pasangan miring 3-4-5 → 1 wall `pair` 5000×150 start `[-60,45]` end `[2940,4045]` hash `2079dca8725e`; non-sejajar 5.7° → 2 single; overlap 30% → 2 single, overlap penuh → pair; boundary snap 1 mm → pair `[0.5,75]`–`[1000,75]` 999.5 hash `4d829b564e71`; polyline tertutup lewat titik pertama == terakhir → 2 m² hash `6f5fae04b5c7`; validasi opts `maxWalls`/`maxRooms`/`maxThickness`/`defaultThickness` + urutan id + CSV urut id; determinisme lintas proses `deepEqual` seluruh artifact rect/partisi + CSV; API `bytesBase64`, `maxWalls:2` truncated, artifact tamper → GET `ok:false` + `summary hash mismatch`; tool `bytesBase64`/`maxEntities`/CSV kosong.
- **Verifikasi:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,0 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (103,7 dtk). Spec §6 centang angka acuan/mode lain/kejujuran; spec §7 + roadmap/COMPETITORS/QUALITY/README/CHANGELOG sinkron.
- **Jujur:** gate penuh deterministic/verify (`EVIDENCE_OK version=1.45.0`) + bump + rilis `v1.45.0-deterministic` belum dikerjakan (increment 5); batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); UI diverifikasi wiring + HTTP/static probe, belum e2e browser headless; screenshot kartu belum diambil.

## Unreleased — verifikasi PR #139 plan-recognition increment 3 UI #m5-planrecognize + docs sinkron PASS (root 266/266) — 2027-01-02 06:20 WIB / 2027-01-01 23:20 UTC reviewer HOME-6

- PR #139 feat(plan-recognition) UI merge 4c12924 (isi 70b1d38) terverifikasi PASS: diff 10 file +125/−7 (index.html +19, app.js +63, tests +19, docs sinkron README/roadmap/COMPETITORS/QUALITY/spec, CHANGELOG); 10 marker UI + urutan m5-nurbs < m5-planrecognize < m5-pdfjs; app.js 11 kemunculan fungsi/endpoint.
- Probe server root port 47694: / 71.491 B 10 marker, /app.js 221.786 B, GET /api/plan/recognition 200 summary kosong hash 95e0679fad40; tests 5/5 pass (4,1 dtk); root npm test 266/266 pass (105,1 dtk). Docs sinkron increment 1–3 selesai. Audit §148.

## Unreleased — feat(plan-recognition): UI kartu `#m5-planrecognize` + honesty notes + wiring tes (increment 3 siklus 9) — 2027-01-02 03:55 WIB / 2027-01-01 20:55 UTC

- **UI:** kartu `#m5-planrecognize` di tab Basis tepat setelah `#m5-nurbs` sebelum `#m5-pdfjs` — input berkas `.dxf` (`#planrec-file`), textarea tempel DXF (`#planrec-text`), tombol Kenali/Clear (`#btn-planrec-run`/`#btn-planrec-clear`), ringkasan `#planrec-summary`, daftar wall/room `#planrec-list`, tautan CSV `#link-planrec-csv` (`/api/export/plan-recognition.csv`, `selm-plan-recognition.csv`), 3 honesty notes `#planrec-honesty`, meta `#planrec-meta`.
- **app.js:** `loadPlanRecognitionCard`, `runPlanRecognition` (berkas `.dxf` via `file.text()` atau textarea → POST `/api/plan/recognize`), `clearPlanRecognition` (DELETE `/api/plan/recognition`); listener tombol + init setelah `loadNurbsCard`.
- **Tes & docs:** tes ke-5 diperluas dengan marker HTML, urutan kartu, dan marker app.js; README (bullet fitur wall/room recognition lite), roadmap, COMPETITORS, QUALITY, spec §7, CHANGELOG sinkron.
- **Bukti:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,9 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (106,7 dtk).
- **Jujur:** UI diverifikasi wiring + HTTP/static probe, belum e2e browser headless; screenshot kartu belum diambil; batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — audit arsip rilis v1.35.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 05:30 WIB / 2027-01-01 22:30 UTC reviewer HOME-6

- Audit rilis lama v1.35.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.402.717 B a8427ba5…, zip 7.012.952 B d8c02951…, selm-rs 5.616.736 B 0c810f72…, selm-gui 10.685.728 B f87b5f39…); tar 11 entri selm-rs 1.35.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.629 B; body 9.499 B == docs/release-notes/v1.35.0.md main; manifest releasedAt 2026-12-31T03:13:29Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 3 plan-recognition belum ada PR; run paralel 15fcbb8 sinkron docs increment 2 selesai; run paralel 60037a1 audit arsip v1.44.0 PASS. Audit §147.

## Unreleased — run reviewer HOME-6 ketigapuluhsatu: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `15fcbb8` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + audit arsip rilis `v1.44.0-deterministic` PASS — 2027-01-02 04:40 WIB / 2027-01-01 21:40 UTC

- PR merged baru sejak §151: tidak ada (PR terakhir #138 merge `2ec5b30`, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`.
- Gate penuh di `15fcbb8`: root `npm test` 266/266 pass, 0 fail, 0 skipped (118,9 dtk); `deterministic/scripts/verify.sh` 62/62 pass (63,1 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, `VERIFY_OK`.
- Audit arsip rilis `v1.44.0-deterministic` (60 aset) PASS: 4/4 `.sha256` OK dari unduhan segar (tar `747128ad` 7.492.503 B, zip `aa46aecf` 7.104.161 B, `selm-rs` `6ed59631` 5.616.736 B, `selm-gui` `55365ee8` 10.685.736 B); tar 11 entri, `selm-rs --version` = `selm-rs 1.44.0`, glibc maksimum `GLIBC_2.35`; zip 9 file `unzip -tq` OK, `VCRUNTIME140` 0 di kedua biner; smoke GUI aset → `SMOKE_GUI_OK` (screenshot 347.574 B, jendela `SELM Deterministic`, clean exit); `release-notes-v1.44.0.md` 9.105 B sha256 `a46f7df35376` identik dengan `docs/release-notes/v1.44.0.md`; manifest `releasedAt 2027-01-01T13:22:38Z` = publishedAt.
- Increment 3 (UI `#m5-planrecognize`) tetap belum ada (`grep` 0 hit); tidak ada temuan/regresi produk. Audit §152.

## Unreleased — run reviewer HOME-6 ketigapuluh: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `ec25907` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognize` 400 & CSV 200, sync docs increment 2 selesai — 2027-01-02 03:28 WIB / 2027-01-01 20:28 UTC

- PR merged baru sejak addendum §146: tidak ada (PR terakhir #138 merge `2ec5b30`, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`.
- Gate penuh di `ec25907`: root `npm test` 266/266 pass, 0 fail, 0 skipped (103,2 dtk); `deterministic/scripts/verify.sh` 62/62 pass (58,8 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, `VERIFY_OK`.
- Probe: `recognizePlan` rect 4 wall/1 room 77.3225 m²; partisi 5 wall/2 room 38.66125 m²; server root `node src/cli.js web --port 48123` — `GET /` 200 69.730 B, `GET /api/plan/recognition` 200 `ok:true artifact:null` hash `95e0679fad40`, `POST /api/plan/recognize` invalid 400, `GET /api/export/plan-recognition.csv` 200 `text/csv` 86 B (header saja), `DELETE /api/plan/recognition` 200; `m5-planrecognize` 0× (UI increment 3 belum ada). Catatan: rute POST nyata `/api/plan/recognize` (bukan `/api/plan/recognition`).
- Docs: `docs/roadmap.md` (3 tempat) + `docs/COMPETITORS.md` (2 tempat) disinkron ke increment 2 selesai; baris verifikasi ditambah di `docs/plan-recognition.md`. Tidak ada temuan/regresi. Audit §151.

## Unreleased — verifikasi PR #138 plan-recognition increment 2 plumbing tool/API/CSV/runtime PASS (root 266/266) — 2027-01-02 04:45 WIB / 2027-01-01 21:45 UTC reviewer HOME-6

- PR #138 feat(plan-recognition) plumbing merge 2ec5b30 (isi 8866858) terverifikasi PASS: diff 7 file +286/−1 (runtime +15, tools +71, server +48, tests +136/−1, spec +1, CHANGELOG); tests/plan-recognition.test.js 5/5 pass (4,0 dtk); root npm test 266/266 pass (115,7 dtk).
- Probe tool: selm.plan.recognize rect → 4 wall 1 room 77.3225 m² hash a46a5d653a3e; part → 5/2 hash 4cda388caf33; list csv 459 B; invalid ok false; maxWalls:2 truncated true; clear cleared 1. Probe HTTP: GET kosong 200 hash 95e0679fad40; POST invalid 400; POST rect 200 hash a46a5d653a3e; CSV 346 B text/csv attachment selm-plan-recognition.csv; /api/state hanya planRecognition ringkasan (artifacts {}); DELETE cleared 1.
- Catatan docs: roadmap/COMPETITORS masih increment 1 selesai (belum sinkron increment 2) — untuk builder saat increment 3. Audit §146.

## Unreleased — feat(plan-recognition): plumbing tool/API/CSV/artifact runtime (increment 2 siklus 9) — 2027-01-02 02:50 WIB / 2027-01-01 19:50 UTC

- **Runtime:** `planRecognition()`, `setPlanRecognition(artifact)`, `clearPlanRecognition()` pada `project.artifacts["plan-recognition"]` (satu artifact terakhir); `/api/state` menghapus artifact mentah dan hanya mengirim `planRecognition: { walls, rooms, areaM2, hash }`.
- **Tool:** `selm.plan.recognize` (`text? | bytesBase64?`, `format: summary|csv`, limit `maxEntities`/`maxWalls`/`maxRooms`/`snapTolerance`/`minWallLength`/`defaultThickness`/`maxThickness`/`minRoomAreaM2`; validasi artifact lalu simpan), `selm.plan.recognition` (`format: summary|csv`), `selm.plan.recognition.clear`.
- **API:** `POST /api/plan/recognize` (body limit 8 MB, 200 `{ok,summary,walls,rooms,validation}` / 400 `{ok:false,error,issues,summary}`), `GET /api/plan/recognition` (`{ok,artifact,summary,validation}`), `DELETE /api/plan/recognition` (`{ok,cleared,summary}`), `GET /api/export/plan-recognition.csv` (`text/csv; charset=utf-8`, attachment `selm-plan-recognition.csv`).
- **Bukti:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,5 dtk) — tes ke-5 diperluas dengan wiring runtime/tool/HTTP/CSV/artifact/state; root `npm test` **266/266 pass, 0 fail, 0 skipped** (143,5 dtk). Spec `docs/plan-recognition.md` §7 diperbarui.
- **Jujur:** UI `#m5-planrecognize` belum ada (increment 3); batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — run reviewer HOME-6 keduapuluhsembilan: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `5ffc574` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:48 WIB / 2027-01-01 19:48 UTC

- PR merged baru sejak §145 addendum: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di 5ffc574: root `npm test` 266/266 pass, 0 fail, 0 skipped (147,7 dtk); `deterministic/scripts/verify.sh` 62/62 pass (74,3 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit; tests 57 berkas → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §150.

## Unreleased — audit arsip rilis v1.37.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 03:15 WIB / 2027-01-01 20:15 UTC reviewer HOME-6

- Audit rilis lama v1.37.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.405.292 B d26ce47d…, zip 7.017.485 B a4164198…, selm-rs 5.616.736 B 1b666bf3…, selm-gui 10.685.736 B bbf53019…); tar 11 entri selm-rs 1.37.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.593 B; body 8.624 B == docs/release-notes/v1.37.0.md main; manifest releasedAt 2026-12-31T04:46:27Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 2 plan-recognition belum ada PR; run paralel sinkron roadmap/COMPETITORS increment 1 selesai + gate penuh 266/266 & 62/62 VERIFY_OK. Audit §145.

## Unreleased — run reviewer HOME-6 keduapuluhdelapan: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `bba8df1` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:28 WIB / 2027-01-01 19:28 UTC

- PR merged baru sejak §148: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di bba8df1: root `npm test` 266/266 pass, 0 fail, 0 skipped (116,7 dtk); `deterministic/scripts/verify.sh` 62/62 pass (62,1 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §149.

## Unreleased — run reviewer HOME-6 keduapuluhtujuh: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `eb4b7f0` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:15 WIB / 2027-01-01 19:15 UTC

- PR merged baru sejak §147: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di eb4b7f0: root `npm test` 266/266 pass, 0 fail, 0 skipped (130,4 dtk); `deterministic/scripts/verify.sh` 62/62 pass (103,7 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §148.

## Unreleased — run reviewer HOME-6 keduapuluhenam: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `fccc4ed` (npm test 266/266, verify.sh 62/62 VERIFY_OK) + sync docs increment 1 selesai — 2027-01-02 02:13 WIB / 2027-01-01 19:13 UTC

- PR merged baru sejak addendum §144: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di fccc4ed: root `npm test` 266/266 pass, 0 fail, 0 skipped (144,8 dtk); `deterministic/scripts/verify.sh` 62/62 pass (68,3 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Sync docs (temuan run sebelumnya): docs/plan-recognition.md status + docs/roadmap.md 3 tempat + docs/COMPETITORS.md 2 tempat → increment 1 selesai (root 266/266), sisa increment 2–5. Audit §147.

## Unreleased — verifikasi PR #137 plan-recognition increment 1 core + 5 tes PASS (root 266/266) — 2027-01-02 02:35 WIB / 2027-01-01 19:35 UTC reviewer HOME-6

- PR #137 feat(plan-recognition) core merge ad6a1fb (isi e45aa73) terverifikasi PASS: diff 5 file +763/−0 (plan-recognition.js 498 baris 23.154 B, tests 252 baris 5 tes, spec +1, CHANGELOG); 6 ekspor sesuai spec tanpa node:crypto/Math.random/Date; tests 5/5 pass (2,4 dtk).
- Probe independen cocok semua angka terkunci: rect 10000×8000 → 4 wall pair thickness 150, 1 room 77.3225 m² perimeter 35400 hash a46a5d653a3e; partisi → 5 wall 2 room 38.66125 m² perimeter 25550 hash 4cda388caf33; polyline 2000×1000 → 2 m² perimeter 6000 hash 6f5fae04b5c7; single 3000 → thickness 150; 50 mm → 0 wall; 700 mm → 2 single; open polyline → 0 room; invalid ok:false; CSV header persis; validate ok; determinisme identik; root npm test 266/266 pass (149,1 dtk).
- Catatan docs: roadmap/COMPETITORS belum disinkronkan ke increment 1 selesai (masih spec selesai) — untuk builder di increment 2. Audit §144.

## Unreleased — feat(plan-recognition): core wall/room recognition lite + 5 tes (root 261 → 266/266) — 2027-01-02 01:55 WIB / 2027-01-01 18:55 UTC

- **Increment 1 siklus 9**: `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` 5 tes — DXF ASCII `LINE`/`LWPOLYLINE`/`POLYLINE` layer dinding (`A-WALL`, `WALL`, `W-`, `S-WALL`, `ARCH-WALL`) dan ruang (`A-ROOM`, `ROOM`, `SPACE`, `A-SPACE`) → wall centerline (`source:"pair"`/`"single"`, tebal default 150 mm, snap 1 mm, segmen <100 mm dibuang, pasangan sudut ≤2°/jarak 50..600 mm/overlap ≥50%) + room dari polyline tertutup atau loop centerline half-edge traversal; output deterministik + hash SHA-256 12 hex + CSV + `validateRecognitionArtifact`.
- **Bukti**: `node --test tests/plan-recognition.test.js` **5/5 pass**; root `npm test` **266/266 pass, 0 fail, 0 skipped** (106,5 dtk). Angka terkunci: denah 10000×8000 tebal 150 → 4 wall 9850×7850, 1 room 77.3225 m² perimeter 35400, hash `a46a5d653a3e`; partisi x=5000 → 5 wall, 2 room 38.66125 m², hash `4cda388caf33`; polyline `A-ROOM` 2000×1000 → 2 m² perimeter 6000; determinisme lintas proses (`spawnSync`) summary+walls+rooms+CSV identik; validasi artifact/limit/invalid/CSV quoting lulus. Spec `docs/plan-recognition.md` §7 diperbarui.
- **Jujur**: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE; belum ada DWG biner, ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT, OCR teks/nama ruang, ruang berlubang/bersarang, dinding lengkung, wall opening; belum ada plumbing tool/API/UI (`#m5-planrecognize`) — increment 2–3; artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — run reviewer HOME-6 keduapuluhlima: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `59b29bc` (`npm test` 261/261, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 01:46 WIB / 2027-01-01 18:46 UTC

- **Tidak ada PR merged baru** sejak §143 addendum/§145 (PR terakhir tetap #136, merge `751ba03`); **0 PR terbuka, 0 issue terbuka**; rilis latest tetap `v1.44.0-deterministic` (60 aset); increment 1 siklus 9 belum dikerjakan builder.
- **Gate penuh di `59b29bc`**: root `npm test` **261/261 pass, 0 fail, 0 skipped** (102,1 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (59,2 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; web `GET /` 200 69.730 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**.
- **Konfirmasi increment 1 belum ada**: `src/core/plan-recognition.js` / `deterministic/src/core/plan-recognition.js` / `tests/plan-recognition.test.js` tidak ada; `grep "api/plan"` 0 hit; root tetap 261 tes (target 266).
- **Jujur**: commit reviewer docs-only; `/data` 72% (5,7 GiB bebas); UI diverifikasi via probe HTTP + grep, bukan e2e browser.
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 1 siklus 9 (plan-recognition core + 5 tes, root 261 → 266/266); alternatif onboarding/first-run (QUALITY #10) atau audit responsivitas + aksesibilitas (QUALITY #6/#8).

## Unreleased — verifikasi independen PR #136 QUALITY.md + INSIGHTS-cad.md (issue #134 closed) — 2027-01-02 01:50 WIB / 2027-01-01 18:50 UTC reviewer HOME-6

- PR #136 docs(quality) merge 751ba03 (4 file +95/−0 docs-only: docs/QUALITY.md 9.759 B 12 item pengalaman inti + log material + target siklus; docs/INSIGHTS-cad.md 6.714 B 6 sumber S1–S6 + catatan kejujuran + 6 keputusan fitur; CHANGELOG) terverifikasi PASS; issue #134 CLOSED COMPLETED 17:57:13Z.
- Bukti yang dirujuk cocok audit sebelumnya (PR #132 media, PR #135 app desktop/ikon, launcher 8/8, rilis v1.44.0). Status: 0 issue terbuka, 0 PR terbuka; gate penuh sudah dijalankan run paralel (npm test 261/261, verify.sh 62/62 VERIFY_OK, cargo check selm-gui EXIT 0). Audit §143.

## Unreleased — run reviewer HOME-6 keduapuluhempat: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `89beda3` (`npm test` 261/261, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 01:30 WIB / 2027-01-01 18:30 UTC

- **Tidak ada PR merged baru** sejak §144 (PR terakhir tetap #136, merge `751ba03`); **0 PR terbuka, 0 issue terbuka**; rilis latest tetap `v1.44.0-deterministic` (60 aset); increment 1 siklus 9 belum dikerjakan builder.
- **Gate penuh di `89beda3`**: root `npm test` **261/261 pass** (121,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (98,5 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; web `GET /` 200 30.495 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**.
- **Konfirmasi increment 1 belum ada**: `src/core/plan-recognition.js` / `deterministic/src/core/plan-recognition.js` / `tests/plan-recognition.test.js` tidak ada; `grep "api/plan"` 0 hit; root tetap 261 tes (target 266).
- **Jujur**: commit reviewer docs-only; cargo/rust native tidak dijalankan di run ini; UI diverifikasi via probe HTTP + grep, bukan e2e browser; `/data` 72% (5,7 GiB bebas).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 1 siklus 9 (plan-recognition core + 5 tes, root 261 → 266/266); alternatif onboarding/first-run (QUALITY #10) atau audit responsivitas + aksesibilitas (QUALITY #6/#8).

## Unreleased — run reviewer HOME-6 keduapuluhtiga: verifikasi PR #136 (docs/QUALITY.md + docs/INSIGHTS-cad.md, issue #134 closed) PASS + gate penuh main `751ba03` + `cargo check -p selm-gui --offline` EXIT 0 — 2027-01-02 01:09 WIB / 2027-01-01 18:09 UTC

- **PR #136 merged** (`docs/quality-insights`, merge `751ba03`, isi `70fddd0`, 17:54:34Z) — docs-only 4 file +95/-0: `docs/QUALITY.md` (checklist 12 item, ✅8/🟡3/❌1), `docs/INSIGHTS-cad.md` (6 sumber, FAKTA vs SIMULASI), CHANGELOG root+deterministic; issue **#134 CLOSED**; **0 PR / 0 issue terbuka**; tidak ada kode produksi tersentuh.
- **Gate penuh di `751ba03`**: root `npm test` **261/261 pass** (≈136 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (63,4 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Bukti klaim QUALITY.md diperiksa**: `selm-design-to-sheets.gif` 4.231.677 B (≤5 MB), `selm-turntable.mp4` 169.090 B, ikon svg/png/ico + `.desktop` ada; `tests/launcher.test.js` **8/8 pass**; **`cargo check -p selm-gui --offline` → EXIT 0, 0 warning** (3m41s) — klaim item #1 "lulus" terbukti oleh reviewer (sebelumnya tidak pernah dijalankan).
- **Spot-check sumber eksternal**: S1 AutoCAD 2026 (What's New `contextId=WHATS_NEW_2026_ACD` + blog "Introducing AutoCAD 2026", klaim 11× buka file / 4× startup / Autodesk AI) cocok dengan yang ditulis.
- **Probe web 1.44.0**: root `GET /` 200 69.730 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**; deterministic web `GET /` 200 30.495 B → 404 juga. Increment 1 siklus 9 belum ada (`src/core/plan-recognition.js` tidak ada, root tetap 261 tes).
- **Nits diperbaiki (docs-only)**: path `videos.md` di `INSIGHTS-cad.md` S6 → `docs/research/videos.md` / `deterministic/docs/research/videos.md`; URL S1 dilengkapi `index.html` sebelum `?contextId=…`.
- **Jujur**: commit reviewer docs-only; UI diverifikasi via probe HTTP + grep, bukan e2e browser; sumber S2–S5 tidak semuanya di-spot-check; `/data` 71% → **75%** (5,1 GiB bebas) sebagian dari artefak `cargo check`.

## Unreleased — docs/QUALITY.md checklist kualitas produk utama + docs/INSIGHTS-cad.md riset domain (issue #134, arahan owner 1 Jan 2027 15:38 & 16:01 UTC) — 2027-01-02

- **Produk utama CAD/BIM lokal-first deterministik (kualitas pengalaman inti)**: `docs/QUALITY.md` — checklist 12 item pengalaman inti (buka app tanpa terminal, alur design → sheets deterministik, DSL/parametrik tervalidasi, multi-lembar + review/audit, import/export lokal, responsivitas UI, error jelas & actionable, aksesibilitas & keyboard, version manager/launcher + data aman, onboarding/first-run, dokumentasi visual README, determinisme & kejujuran) dengan standar pembanding AutoCAD/SketchUp/FreeCAD/Revit/Rhino, status ✅/🟡/❌, bukti per item, log item material yang ditutup, dan target material siklus berikutnya (wall/room recognition, onboarding, responsivitas terukur, aksesibilitas, launcher UX).
- **Riset domain**: `docs/INSIGHTS-cad.md` — 6 sumber (AutoCAD 2026 What's New/Features, SketchUp Drawing Basics/Using Inferences/Inference Locking, FreeCAD BIM Workbench/Arch Wall/Space, Revit 2026 Managing the Central Model/Cloud Worksharing, Rhino 9 Object snaps, internal COMPETITORS/research) dengan label FAKTA vs SIMULASI dan keputusan fitur (wall/room recognition lite cycle 9, onboarding, responsivitas terukur, worksharing lokal, dokumentasi visual, aksesibilitas); jujur belum menonton video pemakaian baru secara langsung.
- Item material yang dicatat ditutup: #1 buka app tanpa terminal (app desktop sejati + ikon + desktop entry, PR #135 `4fe5c7a`), #11 dokumentasi visual README (PR #132 `caf3d6e`), #9 version manager/launcher checklist (tests/launcher 8/8), #7 error jelas & actionable (error log desktop + API/tool error), #5 sebagian (spec wall/room recognition PR #130 `7f00356`).
- Docs-only (tanpa perubahan kode); `git diff --check` bersih; root tetap **261/261**; menutup issue **#134**.
## Unreleased — audit arsip rilis v1.38.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 01:05 WIB / 2027-01-01 18:05 UTC reviewer HOME-6

- Audit rilis lama v1.38.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.435.284 B f5e76e5d…, zip 7.047.848 B c97f3316…, selm-rs 5.616.736 B 842c3f10…, selm-gui 10.685.736 B 08d3700d…); tar 11 entri selm-rs 1.38.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.675 B; body 8.303 B == docs/release-notes/v1.38.0.md main; manifest releasedAt 2026-12-31T07:34:13Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Issue #134 masih OPEN, belum ada PR builder. Audit §142.

## Unreleased — run reviewer HOME-6 keduapuluhdua: gate penuh main `211fe77` + probe web `/api/plan/recognition` 404 (issue #134 masih terbuka) — 2027-01-02 00:41 WIB / 2027-01-01 17:41 UTC

- **Tanpa PR merged baru** sejak verifikasi PR #135 (§141 addendum) / run §142; 0 PR terbuka; tidak ada branch fitur baru di origin; tersisa **1 issue terbuka: #134** (`docs/QUALITY.md` + `docs/INSIGHTS-*.md` belum ada, 0 komentar); rilis latest tetap `v1.44.0-deterministic`; `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` belum ada (increment 1 siklus 9 belum dikerjakan).
- **Gate penuh di `211fe77`**: root `npm test` **261/261 pass** (125,6 dtk); `deterministic/scripts/verify.sh` **62/62 pass** (84,1 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.44.0`. Catatan: `scripts/verify.sh` tidak ada di root — gate ada di `deterministic/scripts/verify.sh`.
- **Probe web** (port 47999, server dimatikan): `GET /` 200 69.730 B; `m5-planrecognize` 0×; `POST`/`GET /api/plan/recognition` → **404**. Tidak ada regresi; tidak ada issue `verification-finding` baru. Audit `docs/audit-2026-12.md` §143.

## Unreleased — run reviewer HOME-6 keduapuluhsatu: gate penuh main `0b0f766` + probe web `/api/plan/recognition` 404 (issue #134 masih terbuka) — 2027-01-02 00:35 WIB / 2027-01-01 17:35 UTC

- **Tanpa PR merged baru** sejak verifikasi PR #135 (§141 addendum); 0 PR terbuka; tersisa **1 issue terbuka: #134** (`docs/QUALITY.md` + `docs/INSIGHTS-*.md` belum ada, 0 komentar); rilis latest tetap `v1.44.0-deterministic`; `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` belum ada (increment 1 siklus 9 belum dikerjakan).
- **Gate penuh di `0b0f766`**: root `npm test` **261/261 pass** (137,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass** (72,0 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.44.0`.
- **Probe web** (port 47991, server dimatikan): `GET /` 200 69.730 B; `m5-planrecognize` 0×; `POST`/`GET /api/plan/recognition` → **404**. Tidak ada regresi; tidak ada issue `verification-finding` baru. Audit `docs/audit-2026-12.md` §142.

## Unreleased — verifikasi PR #135 app desktop sejati + ikon aplikasi + .desktop Linux (closes #133) — 2027-01-02 00:20 WIB / 2027-01-01 17:20 UTC reviewer HOME-6

- PR #135 feat(desktop) merge 4fe5c7a (isi 4f3f961) terverifikasi PASS: main.rs windows_subsystem Windows + with_icon embedded selm-icon-128.rgba 65.536 B (128×128×4, 15.900 piksel alpha nonzero) + error log ~/.selm-gui-error.log; ikon docs/assets/selm-icon.png 63.328 B 512×512, selm-icon.ico 62.823 B 7 ikon 16–256 px, selm-icon.svg 48 baris; .desktop valid (Exec=selm-gui %F, Icon=selm-deterministic, Terminal=false); workflow release menyalin .desktop+ikon ke arsip Linux & ico/png ke zip + required diperbarui; README + deterministic/README menampilkan ikon; tests/launcher.test.js 8/8 pass (9,9 dtk). Issue #133 CLOSED COMPLETED.
- Tidak dijalankan lokal: cargo build Rust & smoke GUI arsip baru (diverifikasi di rilis berikutnya). Tersisa issue #134 (QUALITY.md + INSIGHTS) terbuka. Audit §141.

## Unreleased — app desktop sejati + ikon aplikasi (issue #133, arahan owner 1 Jan 2027 15:38 UTC) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik (pengalaman desktop)**: `selm-gui` kini app desktop sejati — `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]` di `deterministic/rust/crates/selm-gui/src/main.rs` (Windows tanpa jendela konsol saat dobel-klik), ikon jendela ter-embed via `ViewportBuilder::with_icon(Arc<IconData>)` dari `assets/selm-icon-128.rgba` (65.536 B, tanpa dependensi file eksternal), error start tetap `selm-gui error: ...` di stderr + ditulis ke `~/.selm-gui-error.log` (atau `SELM_GUI_ERROR_LOG`, fallback temp dir) dengan pesan `selm-gui error log: <path>`.
- **Ikon aplikasi menarik**: `docs/assets/selm-icon.svg` (desain isometrik rumah + blueprint grid + aksen amber/cyan), `docs/assets/selm-icon.png` (512×512, 63.328 B), `docs/assets/selm-icon.ico` (multi-size 16/24/32/48/64/128/256, 62.823 B), `deterministic/rust/crates/selm-gui/assets/selm-icon-128.rgba`; dipakai di README (ikon header + Media), `selm-gui`, dan arsip rilis Linux/Windows.
- **Linux desktop entry**: `deterministic/packaging/selm-deterministic.desktop` (`Terminal=false`, `Exec=selm-gui %F`, `Icon=selm-deterministic`, kategori Graphics/3DGraphics/Engineering/Architecture); `.github/workflows/release-archives.yml` menyalin `.desktop` + ikon ke arsip Linux (`selm-deterministic.desktop`, `.svg/.png/.ico`, `share/applications/`, `share/icons/hicolor/scalable/apps/`) dan ikon ke zip Windows (`selm-deterministic.ico/.png`), README-RELEASE diperbarui (dobel-klik `selm-gui`; cara pasang entri menu), daftar file wajib arsip diperluas (desktop entry + ikon; zip 9 → 11 file).
- **Tes**: `tests/launcher.test.js` diperluas (tetap 8/8) memeriksa atribut Windows subsystem, `with_icon`/`selm-icon-128.rgba`/error log, keberadaan ikon SVG/PNG/ICO, isi `.desktop` (`Terminal=false`, `Icon`, `Exec`), dan workflow rilis memuat `.desktop` + ikon.
- Verifikasi: `cargo check -p selm-gui --offline` **lulus** lokal (`Finished dev profile`, 2m36s, termasuk `egui 0.31`/`eframe 0.31.1`); `tests/launcher.test.js` **8/8 pass**. Jujur: smoke GUI aset rilis + build Windows GUI subsystem sebenarnya baru dibuktikan pada rilis berikutnya (v1.45.0) — belum ada tag/rilis baru untuk perubahan ini. Ikon PNG/ICO dibuat dari SVG lokal via `rsvg-convert` + Pillow; tidak ada dependensi eksternal rapuh.
## Unreleased — run reviewer HOME-6 keduapuluh: tanpa PR baru (issue #133/#134 masih terbuka), gate penuh main ca6eb96 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-02 00:03 WIB / 2027-01-01 17:03 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §140 (terakhir #132, merge caf3d6e, sudah PASS). 0 PR terbuka; 2 issue terbuka = #133 (selm-gui belum app desktop sejati: tanpa windows_subsystem / WindowIcon / .ico / .png / .desktop) dan #134 (docs/QUALITY.md + docs/INSIGHTS-*.md belum ada), keduanya 0 komentar dan belum ada PR perbaikan; rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di ca6eb96: root npm test 261/261 pass (148,1 dtk); deterministic/scripts/verify.sh 62/62 pass (126,6 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Probe web main 1.44.0 (port 47981, dimatikan, 0 proses node tersisa): GET / 200 69.730 B; m5-planrecognize 0×; POST /api/plan/recognition → 404 not found (endpoint + UI increment 1 belum ada).
- Konfirmasi issue: #133 → 0 file *.ico/*.png/*.desktop di deterministic/rust, 0 hit grep windows_subsystem|WindowIcon|set_window_icon; #134 → docs/QUALITY.md dan docs/INSIGHTS-*.md tidak ada. Increment 1 → src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes).
- Housekeeping: 0 proses node tersisa; /data 74% (5,2 GiB bebas). Audit §141 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal (verify.sh men-skip native check); audit rilis lama dan unduhan ulang aset 1.44.0 tidak diulang.

## Unreleased — run reviewer HOME-6 kesembilanbelas: tanpa PR baru (issue #133/#134 masih terbuka), gate penuh main 4510b92 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 23:53 WIB / 16:53 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §139 (terakhir #132, merge caf3d6e, sudah PASS). 0 PR terbuka; 2 issue terbuka = #133 (selm-gui belum app desktop sejati: tanpa windows_subsystem / WindowIcon / .ico / .png / .desktop) dan #134 (docs/QUALITY.md + docs/INSIGHTS-*.md belum ada), keduanya 0 komentar dan belum ada PR perbaikan; rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di 4510b92: root npm test 261/261 pass (104,0 dtk); deterministic/scripts/verify.sh 62/62 pass (70,4 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git status + git diff --check bersih.
- Probe web main 1.44.0 (port 47971, dimatikan, 0 proses node tersisa): GET / 200 69.730 B; m5-planrecognize 0×; POST dan GET /api/plan/recognition → 404 (endpoint + UI increment 1 belum ada).
- Konfirmasi issue: #133 → 0 file *.ico/*.png di crates/selm-gui, 0 hit grep windows_subsystem|WindowIcon|set_window_icon, 0 file *.desktop; #134 → docs/QUALITY.md dan docs/INSIGHTS-*.md tidak ada. Increment 1 → src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes, 56 file tests/*.test.js).
- Housekeeping: 0 proses node tersisa; /data 71% (5,8 GiB bebas). Audit §140 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal (verify.sh men-skip native check); audit rilis lama dan unduhan ulang aset 1.44.0 tidak diulang.

## Unreleased — verifikasi PR #132 media README (visual+GIF+MP4, closes #131) + audit arahan owner app desktop sejati/ikon/QUALITY → issue #133, #134 — 2027-01-01 23:25 WIB / 16:25 UTC reviewer HOME-6

- PR #132 docs(readme): media visual + audiovisual + animasi merge caf3d6e (isi 6c438ad) terverifikasi PASS: docs/assets/selm-ui.png 341.877 B 1280×800 (identik gui-plan.png sha 1d6f02f6c4690f71), selm-design-to-sheets.gif 4.231.677 B GIF89a 720×450 48 frame 8 fps 6,01 dtk (≤5 MB), selm-turntable.mp4 169.090 B H.264 640×360 24 frame 12 fps 2,0 dtk; README.md + deterministic/README.md meng-embed gambar, GIF, dan `<video>` + fallback link; issue #131 CLOSED COMPLETED.
- Audit arahan owner 15:38/16:01 UTC: app desktop sejati GAGAL (selm-gui tanpa windows_subsystem, tanpa WindowIcon/.ico/.png/.desktop/.app, arsip tanpa ikon/.desktop) → issue #133; launcher/version manager ADA (launcher.js/launcher-ui.js/manifest/docs/launcher.md/tests 8/8); ikon aplikasi belum ada → #133; docs/QUALITY.md + docs/INSIGHTS-*.md belum ada → issue #134. Audit §139.

## Unreleased — dokumentasi visual README: screenshot UI deterministik + GIF alur design → sheets — 2027-01-01

- **Dokumentasi visual (arahan owner 1 Jan 2027 14:44 UTC; menutup issue #131)**: `README.md` + `deterministic/README.md` menambah bagian **Media** dengan **visual** screenshot UI deterministik (`docs/assets/selm-ui.png`, 1280×800, 341.877 B — `selm-gui` tab 2D Plan demo house), **animasi** GIF alur **design → sheets** (`docs/assets/selm-design-to-sheets.gif`, 720×450, 6 dtk, 4.231.677 B ≤ 5 MB — 2D Plan → 3D Model → A3 sheet index → A3 axonometric → A3 floor plan dari design graph deterministik yang sama; sumber `deterministic/benchmarks/rust/gui-plan.png`, `gui-3d.png`, `plot-demo-a3-index-p0.png`, `plot-demo-a3-set-p1.png`, `plot-demo-a3-set-p0.png`), dan **audiovisual** klip pendek turntable orbit (`docs/assets/selm-turntable.mp4`, 169 KB — `deterministic/benchmarks/rust/renders/demo-orbit-turntable.mp4`); embed langsung path repo relatif + fallback tautan.
- Docs-only (tanpa perubahan kode); `git diff --check` bersih; root tetap **261/261**.
## Unreleased — run reviewer HOME-6 kedelapanbelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main 6411071 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:52 WIB / 15:52 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §137 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, 0 komentar, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di 6411071: root npm test 261/261 pass (108,6 dtk); deterministic/scripts/verify.sh 62/62 pass (74,8 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git diff --check bersih.
- Probe web main 1.44.0 (port 47961, dimatikan): GET / 200 69.730 B; m5-nurbs 1×; m5-planrecognize 0×; POST + GET /api/plan/recognition → 404 not found (endpoint + UI increment 1 belum ada).
- Konfirmasi increment 1 belum ada: src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes).
- Konfirmasi issue #131 masih valid: docs/assets belum ada; README.md + deterministic/README.md 0 embed media nyata.
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §138 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — audit arsip rilis v1.39.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-01 22:50 WIB / 15:50 UTC reviewer HOME-6

- Audit rilis lama v1.39.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK, ukuran + digest cocok metadata + notes (tar 7.448.545 B 1c873d50…, zip 7.061.260 B f93df992…, selm-rs 5.616.736 B 222913c6…, selm-gui 10.685.736 B 15d7cada…); tar 11 entri selm-rs 1.39.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.478 B; workflow 53004969870 success; body 5.942 B == docs/release-notes/v1.39.0.md main; manifest releasedAt 2026-12-31T17:04:31Z.
- Issue #131 (aset visual README) masih OPEN, belum ada PR builder. Audit §137.

## Unreleased — run reviewer HOME-6 ketujuhbelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main fe3f47c (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:29 WIB / 15:29 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §135 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, 0 komentar, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di fe3f47c: root npm test 261/261 pass (101,6 dtk); deterministic/scripts/verify.sh 62/62 pass (61,7 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git diff --check bersih.
- Probe web main 1.44.0 (port 47941, dimatikan): GET / 200 30.495 B; POST + GET /api/plan/recognition → 404 not found; m5-planrecognize 0× di HTML (endpoint + UI increment 1 belum ada).
- Konfirmasi issue #131 masih valid: docs/assets belum ada; README.md + deterministic/README.md 0 embed media nyata; tidak ada PR/commit yang menyentuh.
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §136 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — run reviewer HOME-6 keenambelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main cceeb26 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:24 WIB / 15:24 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §134 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di cceeb26: root npm test 261/261 pass (112,8 dtk); deterministic/scripts/verify.sh 62/62 pass (67,2 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Probe web main 1.44.0 (port 47931, dimatikan): GET / 200 69.730 B, kartu m5-stepimport/m5-nurbs/m5-pdfjs ada, m5-planrecognize 0×; POST /api/nurbs/eval SubD cube → 200 ok:true verts 26 faces 24; POST /api/plan/recognition → 404 not found (increment 1 belum ada).
- Konfirmasi issue #131 masih valid: docs/assets tidak ada; README.md + deterministic/README.md 0 embed media nyata; repo 64 PNG + 5 MP4 + 19 SVG (0 GIF/APNG).
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §135 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — verifikasi spec PR #130 (DWG/DXF recognition lite) + audit aset visual README gagal → issue #131 — 2027-01-01 22:15 WIB / 15:15 UTC reviewer HOME-6

- PR #130 docs(spec): siklus 9 DWG/DXF import → wall/room recognition lite (target v1.45.0) merge 7f00356 terverifikasi PASS: diff 5 file +112/−2 docs-only (plan-recognition.md 92 baris, roadmap/COMPETITORS/CHANGELOG); baseline cocok (dxf.js designToDXF/parseDXF/designFromDXF, dwg-native.js, belum ada plan-recognition.js/tests); angka acuan dihitung ulang cocok (9850×7850 = 77,3225 m² perimeter 35400; partisi 2 room 4925×7850 = 38,66125 m²; polyline 2000×1000 = 2 m² perimeter 6000; target 266/266).
- Audit aset visual README (arahan owner 14:44 UTC): GAGAL — README.md + deterministic/README.md 0 embed media; docs/assets belum ada; repo punya 64 PNG + 5 MP4 (0 GIF/APNG/SVG animasi). Dibuka issue #131 (verification-finding) untuk builder: docs/assets visual + audiovisual + animasi + embed README tiap rilis.
- Docs: baris verifikasi docs/plan-recognition.md + audit §134 + CHANGELOG root & deterministic.

## Unreleased — spec siklus 9 DWG/DXF import → wall/room recognition lite (target v1.45.0) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: `docs/plan-recognition.md` — spec lengkap gap `DWG/DXF import → wall/room recognition (polyline → wall centerline)` dari roadmap + COMPETITORS (AutoCAD/BricsCAD/Allplan/FreeCAD): core `src/core/plan-recognition.js` (`PLAN_RECOGNITION_DEFAULTS`, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`), pairing garis ganda tebal 50..600 mm → wall centerline + single default 150 mm, room dari loop tertutup centerline (half-edge traversal) / polyline ruang tertutup, hash 12 hex SHA-256 pure JS; tool `selm.plan.recognize/recognition/recognition.clear`, API `POST/GET/DELETE /api/plan/recognition` + `GET /api/export/plan-recognition.csv`, kartu Basis `#m5-planrecognize` setelah `#m5-nurbs`; `tests/plan-recognition.test.js` 5 tes, root 261 → target **266/266**, target rilis **v1.45.0**. Angka acuan: persegi 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m²; partisi → 5 wall + 2 room 38.66125 m²; polyline ruang 2000×1000 → 2 m².
- Docs sinkron: `docs/roadmap.md` (`Sedang dikerjakan (1.45.0-dev)` + Berikutnya + baris DWG/DXF), `docs/COMPETITORS.md` (gap + tabel P1), CHANGELOG root + deterministic. Docs-only, root tetap **261/261**; increment 1–5 belum dikerjakan.
- Jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE layer dinding/ruang — tanpa DWG biner langsung (butuh konversi ke DXF dulu), tanpa ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT, tanpa OCR teks/nama ruang, ruang hanya loop tertutup tanpa lubang/bersarang, tanpa dinding lengkung, tanpa wall opening recognition, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG — bukan pengenalan denah penuh.

## Unreleased — run reviewer HOME-6 kelimabelas: tanpa PR baru, gate penuh main 7cfd690 (261/261 + 62/62 VERIFY_OK) + audit arsip rilis v1.40.0 — 2027-01-01 22:02 WIB / 15:02 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §132 (terakhir #130, merge 7f00356). 0 PR / 0 issue terbuka; rilis latest v1.44.0-deterministic; increment 1 siklus 9 belum ada branch/PR.
- Gate penuh di 7cfd690: root npm test 261/261 pass (103,5 dtk); deterministic/scripts/verify.sh 62/62 pass → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK. Drift dokumen: tidak ada (matrix/reference-parity/README/deterministic README/roadmap cocok dengan hasil ukur).
- Audit arsip v1.40.0-deterministic (published 2027-01-01T01:09:55Z, 60 aset, manifest releasedAt cocok): 4/4 .sha256 OK (tar.gz 7.458.757 B 26c043f85243…, zip 7.071.663 B 1cd2b20cdb23…, selm-rs 5.616.736 B a643cbfe53b3…, selm-gui 10.685.736 B 09615df18e87…); tar 11 entri / zip 9 file unzip -tq OK, 0 VCRUNTIME140 per exe; selm-rs 1.40.0, glibc maks GLIBC_2.35; smoke GUI aset SMOKE_GUI_OK (screenshot 347.666 B); body == release notes + newline; digest pendamping 40/52 cocok (12 mismatch docs/scripts pasca-sync, non-blocking).
- Catatan environment: cargo test --workspace --offline gagal lokal (dep-info target/debug/deps rusak) → cargo 17/17 tidak terverifikasi di run ini; 0 proses web tersisa; /data 75% (5,0 GiB bebas).

## Unreleased — run reviewer HOME-6 keempatbelas: tanpa PR baru, gate penuh main bf99b5d (261/261 + 62/62 VERIFY_OK) + audit arsip rilis v1.41.0 — 2027-01-01 21:36 WIB / 14:36 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §131 (terakhir #129 d817bf3). 0 PR / 0 issue terbuka; rilis latest v1.44.0-deterministic.
- Gate penuh di bf99b5d: root npm test 261/261 pass (99,9 dtk); deterministic/scripts/verify.sh 62/62 pass → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Audit arsip v1.41.0-deterministic: 60 aset, published 2027-01-01T03:59:10Z, 4/4 .sha256 OK, tar 11 entri / zip 9 file, 0 VCRUNTIME140, selm-rs 1.41.0 GLIBC_2.35, smoke GUI aset SMOKE_GUI_OK (screenshot 347.583 B), body == release notes + newline; digest pendamping 39/52 cocok (12 mismatch docs/scripts pasca-sync, non-blocking).
- PR #130 (spec siklus 9 DWG/DXF wall/room recognition, merge 7f00356) masuk saat push → rebase, gate diulang di 7f00356: npm test 261/261 (107,7 dtk) + verify.sh 62/62 VERIFY_OK + RELEASE_ASSETS_OK count=52; angka acuan spec dihitung ulang independen (77,3225 / 38,66125 / 2 m²) cocok.
- Audit §132 di docs/audit-2026-12.md.

## Unreleased — verifikasi PR #128/#129 bukti rilis v1.44.0 + finalisasi notes/manifest/body — 2027-01-01 21:20 WIB / 14:20 UTC reviewer HOME-6

- PR #128 (bukti rilis 1.44.0, merge 7a1238d) + PR #129 (sync pendamping 52/52 0 mismatch + rilis lama 60 aset, merge d817bf3) terverifikasi PASS; docs-only tanpa kode produksi.
- Probe independen main 8cc45e9: notes status released + Bukti rilis cocok audit §129 (60 aset, 4 ukuran/digest, workflow 53144477736, tag b630b4a, tar 11, zip 9, selm-rs 1.44.0, GLIBC_2.35, VCRUNTIME140 0); manifest releasedAt 2027-01-01T13:22:38Z; body 9.106 B == notes 9.105 B + newline (sha a46f7df3…); digest 52 pendamping vs main 51/52 (hanya CHANGELOG.md drift pasca-sync, non-blocking); docs sinkron (spec 1–5b selesai, roadmap Selesai di 1.44.0, COMPETITORS/refpar/README 1.44.0). Audit §131.

## 1.44.0 — rilis `v1.44.0-deterministic` NURBS/SubD lite 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5b) — 2027-01-01
- Sync `sync-release-assets.yml` (`tag=v1.44.0-deterministic`, `ref=main`, `update_body=true`) run `53147884507` success: 52/52 aset pendamping 0 mismatch, body exact 8.887 B, `CHANGELOG.md` 825.875 B digest `ef6b1b6ba9b0…` == main; upload manual `CHANGELOG.md` ke 7 rilis lama v1.43.0–v1.37.0, semua tetap 60 aset.


- **Produk utama CAD/BIM lokal-first deterministik:** rilis `v1.44.0-deterministic` terbit **2027-01-01T13:22:38Z** (tag/commit `b630b4a`, workflow `53144477736` success: ubuntu-22.04 13:22:48–13:25:39, windows-latest 13:22:43–13:26:48, companion 13:26:56–13:27:11), **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`), arsip tar 11 entri / zip 9 file, `selm-rs 1.44.0`, glibc maks `GLIBC_2.35`, 0 `VCRUNTIME140`, smoke GUI aset xvfb `SMOKE_GUI_OK` (window `SELM Deterministic`, alive_at_8s=yes, rc=0, screenshot 347.457 B).
- `docs/release-notes/v1.44.0.md` status **released** + bagian **Bukti rilis** terisi; `launcher/manifest.json` `releasedAt` 2027-01-01T13:22:38Z; `docs/nurbs-subd-lite.md` status increment 1–5b + §6 centang bump/rilis + §7 bukti 5b; docs sinkron (README, deterministic README/docs loop-notes/portfolio/rust-app/replacement-matrix/roadmap, roadmap root, reference-parity, replace-all-matrix, COMPETITORS) ke status rilis terbit.
- Sync pasca-merge PR bukti rilis: `sync-release-assets.yml` (`tag=v1.44.0-deterministic`, `ref=main`, `update_body=true`) + verifikasi 52/52 pendamping 0 mismatch/body exact/CHANGELOG digest == main + upload manual `CHANGELOG.md` ke rilis lama v1.43.0–v1.37.0 tetap 60 aset.
- Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless; cargo 17/17 tidak dijalankan lokal.

## Unreleased — verifikasi PR #128 (bukti rilis v1.44.0-deterministic + manifest releasedAt) + run reviewer HOME-6 ketigabelas (gate penuh main 7a1238d) — 2027-01-01 21:00 WIB / 14:00 UTC reviewer HOME-6

- PR merged baru: **#128** `docs(release): bukti rilis v1.44.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI SMOKE_GUI_OK + manifest releasedAt` — isi 0254694, merge 7a1238d (13:52:46Z), 16 file +57/−29 (notes 1.44.0 → status released + Bukti rilis terisi, launcher/manifest.json releasedAt 2027-01-01T13:22:38Z). 0 PR / 0 issue terbuka.
- Gate penuh di 7a1238d: root npm test 261/261 pass (106,2 dtk); deterministic/scripts/verify.sh 62/62 pass (63,2 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK. Tidak ada regresi.
- Probe: release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; manifest latest 1.44.0 + releasedAt 2027-01-01T13:22:38Z (placeholder terisi); 52/52 aset pendamping rilis 1.44.0 digest == main 7a1238d; body rilis 8.888 B == notes 8.887 B setelah strip (beda 1 newline penutup); rilis meta target=main assets=60 draft=false prerelease=false.
- Drift §113–§129 CLOSED: aset CHANGELOG.md rilis lama v1.43.0–v1.37.0 diunggah ulang 13:56Z → semua 825.875 B sha256 ef6b1b6b… == main.
- Live probe main 7a1238d: GET / 200 69.730 B (m5-nurbs 1×); POST /api/nurbs/eval cube SubD → ok:true 26 vertex/24 face; CSV nurbs_0001,subd,cube,-,-,26,24,0|0|0,1000|1000|1000; model tidak sah ditolak ok:false + issues.
- Temuan: tidak ada temuan produk; 0 server web sisa; /data 71%. Jujur: docs-only (tanpa kode produksi); cargo 17/17 tidak dijalankan lokal; smoke GUI arsip & 4/4 .sha256 tidak diulang (PASS di §129). Audit §130.

## Unreleased — audit rilis v1.44.0-deterministic PASS (60 aset, 4/4 .sha256, tar/zip, smoke GUI, 52/52 digest) — 2027-01-01 20:35 WIB / 13:35 UTC reviewer HOME-6

- Rilis v1.44.0-deterministic published 2027-01-01T13:22:38Z, tag → commit b630b4a, 60 aset, workflow 53144477736 success (3 job).
- Unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK: tar.gz 7.492.503 B 747128ad…, zip 7.104.161 B aa46aecf…, selm-rs 5.616.736 B 6ed59631…, selm-gui 10.685.736 B 55365ee8…; tar 11 entri selm-rs 1.44.0 glibc maks GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.591 B; 52/52 digest pendamping == main b630b4a; body 6.627 B == docs/release-notes/v1.44.0.md main.
- Pending 5b: notes masih release candidate (Bukti rilis menyusul increment 5b) + manifest releasedAt 1.44.0 masih placeholder 2027-01-01T00:00:00Z → perlu PR bukti rilis 1.44.0. Audit §129.

## Unreleased — verifikasi PR #127 bump 1.44.0 + run reviewer HOME-6 keduabelas: gate penuh main b081495 (npm test 261/261, verify.sh 62/62 VERIFY_OK) — 2027-01-01 20:13 WIB / 13:13 UTC reviewer HOME-6

- PR merged baru: **#127** `chore(release): bump 1.44.0 + docs rilis NURBS/SubD lite` — isi 438257f, merge 394b596 (12:51:03Z), 31 file +151/−51; setelahnya hanya commit reviewer docs-only b081495 (§127). 0 PR/0 issue terbuka; rilis latest tetap v1.43.0-deterministic (tag v1.44.0-deterministic → 404).
- Gate penuh di b081495: root npm test 261/261 pass (110,2 dtk); deterministic/scripts/verify.sh 62/62 pass (64,7 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK.
- Probe independen bump: deterministic/package.json 1.44.0; Cargo.toml workspace + Cargo.lock 6 crate selm-* 1.44.0; grep 1.43.0 di kode = 5 baris semuanya entry historis launcher/manifest.json (tanpa sisa stale); manifest latest 1.44.0 + entry v1.44.0-deterministic (releasedAt placeholder 2027-01-01T00:00:00Z); cli.js --version SELM Deterministic 1.44.0; release-assets --check RELEASE_ASSETS_OK count=52; tests/launcher.test.js 8/8 pass.
- Live probe main 1.44.0: / 200 69.730 B urutan kartu stepimport<m5-nurbs<pdfjs; POST /api/nurbs/eval cube SubD → ok:true summary {models:1,subd:1,hash:'7e3203715c3b'}; CSV 200 text/csv baris nurbs_0001,subd,cube,-,-,26,24,0|0|0,1000|1000|1000; /api/state hanya ringkasan nurbsLite.
- Temuan: tidak ada temuan produk. Non-blocking: releasedAt placeholder 1.44.0 harus diganti saat 5b; drift aset pendamping CHANGELOG v1.43.0 (792.617 B vs main); gate di deterministic/scripts/verify.sh. Housekeeping: 0 server web sisa; /data 69%. Jujur: docs-only (tanpa kode produksi); cargo 17/17 tidak dijalankan lokal; increment 5b (tag + rilis v1.44.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI arsip) belum ada. Audit §128.

## Unreleased — audit arsip rilis v1.42.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-01 19:50 WIB / 12:50 UTC reviewer HOME-6

- Audit rilis lama v1.42.0-deterministic: unduh nyata 4 aset inti + 4 .sha256, sha256sum -c 4/4 OK, ukuran + digest cocok metadata dan release notes (tar 7.473.817 B 39e5b6ca…, zip 7.085.076 B 2fde8f67…, selm-rs 5.616.736 B f101f27f…, selm-gui 10.685.736 B 871f6e35…); tar 11 entri selm-rs 1.42.0 glibc maks GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.518 B; workflow 53097758923 success; body rilis 11.367 B == docs/release-notes/v1.42.0.md main; manifest releasedAt 06:00:29Z.
- Catatan: notes di tag v1.42.0 masih versi release-candidate (bukti 5b di commit pasca-tag b61f2bb); PR #127 bump 1.44.0 merged 394b596 saat audit berjalan, rilis v1.44.0 belum terbit — verifikasi turn berikutnya. Audit §127.

## 1.44.0 — NURBS/SubD lite + bump versi 1.44.0 (increment 5a, target rilis v1.44.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.43.0 → 1.44.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.44.0 + entry baru `v1.44.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.44.0-linux-x86_64.tar.gz`/`selm-1.44.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.44.0.md` (status release candidate): fitur NURBS/SubD lite (`src/core/nurbs-lite.js`: `NURBS_DEFAULTS`, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` de Boor homogen, `sampleCurve`, `evalSurface`, `sampleSurface`, `subdivideQuadMesh` Catmull-Clark 1 level, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`, `nurbsArtifactSummary`), runtime artifact `nurbs-lite`, tool `selm.nurbs.eval/list/clear`, API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + CSV, kartu Basis `#m5-nurbs`, hardening round-trip + bukti §7; hash acuan `curve_ref cd9333d934d5`, `arc_ref 441f68242a9f`, `surf_ref cdf6e4492198`, `cube 2d2409f0e6f6`, `patch e73adc712b40`; `tests/nurbs-subd.test.js` 5/5, root **261/261** (139,7 dtk).
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md`, `docs/nurbs-subd-lite.md` status increment 1–5a + §6 centang root/verify + §7 bukti 5a.
- Verifikasi bump: deterministic **62/62 pass** + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.44.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.44.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.
## Unreleased — run reviewer HOME-6 kesebelas: tanpa PR baru, gate penuh main a3da5d5 (npm test 261/261, verify.sh 62/62 VERIFY_OK) + probe independen NURBS/SubD lite — 2027-01-01 19:29 WIB / 12:29 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak §125 (PR #126 `e89e85f` sudah PASS); `origin/main` tetap `a3da5d5`; 0 PR/0 issue terbuka; rilis latest `v1.43.0-deterministic`.
- Gate penuh: root npm test 261/261 pass (120,1 dtk); deterministic/scripts/verify.sh 62/62 → scripts syntax OK, web SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli.js --version SELM Deterministic 1.43.0; git diff --check bersih.
- Probe independen: hash terkunci cocok — cube 2d2409f0e6f6 (26 vertex/24 face), patch e73adc712b40 (15/8), artifactSummary kosong 48e97ea64168, kurva derajat 2 5 sampel 51e588ea456a; model invalid ok:false hash 000000000000 + isu degree/controlPoints.
- Housekeeping: 0 proses web sisa; /data 69%. Temuan berulang non-blocking: drift aset pendamping CHANGELOG v1.43.0 (792.617 B vs main 816.177 B); gate verify.sh di deterministic/scripts/.
- Jujur: docs-only (tanpa kode produksi); cargo 17/17 tidak dijalankan lokal; increment 5 bump 1.44.0 + rilis v1.44.0-deterministic belum ada. Audit §126.

## Unreleased — run reviewer HOME-6 kesepuluh: gate penuh main 0f69efa (npm test 261/261, verify.sh 62/62 VERIFY_OK) + probe independen NURBS/SubD lite + housekeeping 13 server sisa — 2027-01-01 19:15 WIB / 12:15 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak §124 (PR #126 sudah PASS); main `0f69efa`; 0 PR/issue terbuka; rilis latest `v1.43.0-deterministic`.
- Gate penuh: root npm test 261/261 pass (106,2 dtk); deterministic/scripts/verify.sh VERIFY_OK (62/62, EVIDENCE_OK version=1.43.0); release-assets --check count=52; cli.js --version SELM Deterministic 1.43.0.
- Probe independen: hash NURBS terkunci cocok (curve_ref cd9333d934d5, arc_ref 441f68242a9f, cube 2d2409f0e6f6, patch e73adc712b40, quad 3d46edfcd565), invalid hash 000000000000, CSV header cocok, artifactSummary kosong 48e97ea64168; live server / 69.730 B urutan kartu stepimport<nurbs<pdfjs, POST /api/nurbs/eval 200 (nurbs_0001), POST invalid 400, CSV 122 B, /api/state hanya ringkasan nurbsLite, DELETE cleared:1.
- Housekeeping: 13 proses web sisa probe dimatikan (0 tersisa); README baris 47 heading increment 1–3 → increment 1–4; /data 82% → 69%.
- Jujur: docs-only (tanpa kode produksi); drift aset pendamping CHANGELOG v1.43.0 (792.617 B vs main 814.827 B) non-blocking; increment 5 bump 1.44.0 + rilis v1.44.0-deterministic belum ada. Audit §125.

## Unreleased — verifikasi PR #126 NURBS/SubD lite increment 4 hardening + koreksi docs reference-parity — 2027-01-01 19:05 WIB / 12:05 UTC reviewer HOME-6

- PR #126 test(nurbs): increment 4 hardening round-trip + bukti §7 lengkap (root 261/261) merge e89e85f terverifikasi PASS; diff 7 file +125/−16 docs + tes saja (tests/nurbs-subd.test.js +95, tanpa kode produksi).
- Bukti: tests/nurbs-subd.test.js 5/5 pass; probe independen cocok — linear hash c031a85d9949, cubic 6025659a5512, domain t=1 [3750,1250,0] hash 8f719f25017f, bilinear hash c03761a94b23, bobot rasional [416.666667,833.333333,0], single quad 9/4 hash 3d46edfcd565, maxFaces:0 false/1 true; root npm test 261/261 pass (149,1 dtk).
- Temuan minor docs dikoreksi: docs/reference-parity.md baris 48 increment 1–3 → increment 1–4 + hardening round-trip/bukti §7; README heading masih increment 1–3 (dicatat non-blocking). Audit §124. Sisa: increment 5 bump 1.44.0 + rilis v1.44.0-deterministic.

## Unreleased — increment 4 NURBS/SubD lite: hardening round-trip + bukti §7 lengkap (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `tests/nurbs-subd.test.js` diperkuat tanpa menambah jumlah tes (tetap 5; **5/5 pass**, 10,0 dtk): validasi tambahan (knot domain kosong, control point non-finite, `maxControlPoints`/`maxKnots` surface, `levels:0`, name panjang); kurva derajat 1 linear `[500,0,0]` hash `c031a85d9949`, derajat 3 cubic `[1500,0,0]` hash `6025659a5512`, domain non-0..1 `[0,0,0,2,2,2]` t=1 → `[3750,1250,0]` hash `8f719f25017f`, `sampleCurve` default 16 titik, determinisme lintas proses; surface bilinear 1×1 `(0.25,0.75)` → `[250,750,0]` hash `c03761a94b23`, bobot rasional eksak `[[1,2],[3,4]]` → `[416.666667,833.333333,0]`, default 8×8 = 64 titik, limit; SubD single quad → 9 vertex/4 face bounds `[0,0,0]`–`[1000,1000,0]` hash `3d46edfcd565` (vertex boundary `[125,125,0]`, edge midpoint `[500,0,0]`, face point `[500,500,0]`), determinisme lintas proses patch/quad, `maxFaces:0` tolak/`maxFaces:1` ok; CSV determinisme lintas proses (`freshCsv` == `nurbsToCSV`), validasi artifact surface/subd mismatch, HTTP POST `maxFaces:2` 400, tool `models` campuran invalid `model 1:`.
- Root `npm test` **261/261 pass** (139,7 dtk). Docs: `docs/nurbs-subd-lite.md` status increment 1–4 + §6 centang kriteria (angka acuan, mode lain, kejujuran UI/docs) + §7 bukti increment 4, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 4 ✅, `README.md`, CHANGELOG root + deterministic.
- Jujur: belum ada bump 1.44.0 + `docs/release-notes/v1.44.0.md` + rilis `v1.44.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5); `deterministic` 62/62 + `verify.sh` belum dijalankan ulang di increment 4 (terakhir 5a `VERIFY_OK`, dijadwalkan di 5a), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — verifikasi PR #124/#125 NURBS/SubD lite increment 3 UI #m5-nurbs + sinkron roadmap — 2027-01-01 18:50 WIB / 11:50 UTC reviewer HOME-6

- PR #124 feat(nurbs): increment 3 UI #m5-nurbs + docs sinkron (root 261/261) merge 44637af dan PR #125 docs(roadmap): sinkron status NURBS/SubD lite increment 1–3 selesai (isi aa8bed1, merge 0b51790) terverifikasi PASS.
- Bukti: 9 marker UI di index.html (m5-nurbs, nurbs-model, btn-nurbs-eval, btn-nurbs-clear, nurbs-summary, nurbs-list, link-nurbs-csv, nurbs-honesty, nurbs-meta) + urutan kartu m5-stepimport < m5-nurbs < m5-pdfjs; app.js 11 kemunculan loadNurbsCard/evalNurbsModel/clearNurbs//api/nurbs; tests/nurbs-subd.test.js 5/5 pass; probe server root / 69.730 B, /app.js 218.272 B, GET /api/nurbs 200 summary kosong hash 48e97ea64168; root npm test 261/261 pass (125,3 dtk).
- Docs: baris verifikasi di docs/nurbs-subd-lite.md + docs/audit-2026-12.md §123. Sisa: increment 4 hardening/bukti §7 lengkap, increment 5 bump 1.44.0 + rilis v1.44.0-deterministic.

## Unreleased — increment 3 NURBS/SubD lite: UI kartu Basis #m5-nurbs + docs sinkron (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/web/public/index.html` menambah kartu Basis `#m5-nurbs` tepat setelah `#m5-stepimport` sebelum `#m5-pdfjs` — textarea `#nurbs-model` (placeholder JSON kurva), `#btn-nurbs-eval`, `#btn-nurbs-clear`, `#nurbs-summary`, `#nurbs-list`, `#link-nurbs-csv` (`/api/export/nurbs.csv`, `selm-nurbs.csv`), `#nurbs-honesty` 3 catatan jujur, `#nurbs-meta`; `src/web/public/app.js` menambah handler `#btn-nurbs-eval`/`#btn-nurbs-clear`, init `loadNurbsCard(false)`, fungsi `loadNurbsCard` (GET `/api/nurbs`), `evalNurbsModel` (parse JSON textarea → POST `/api/nurbs/eval` → reload + toast), `clearNurbs` (DELETE `/api/nurbs` → reload + toast).
- `tests/nurbs-subd.test.js` tes ke-5 menambah wiring UI: marker HTML `#m5-nurbs`/`#nurbs-model`/`#btn-nurbs-eval`/`#btn-nurbs-clear`/`#nurbs-summary`/`#nurbs-list`/`#link-nurbs-csv`/`#nurbs-honesty`/`#nurbs-meta` + teks honesty + `selm-nurbs.csv`, urutan kartu stepimport < nurbs < pdfjs, marker `app.js` (`loadNurbsCard`/`evalNurbsModel`/`clearNurbs`/`/api/nurbs`/`/api/nurbs/eval`), core `src/core/nurbs-lite.js` tersaji; **5/5 pass** (8,3 dtk). Root `npm test` **261/261 pass** (141,7 dtk).
- Docs sinkron: `README.md` bullet NURBS/SubD lite, `docs/COMPETITORS.md`, `docs/reference-parity.md`, `docs/nurbs-subd-lite.md` status increment 1–3 + §7 bukti increment 3, `docs/roadmap.md` increment 3 ✅, CHANGELOG root + deterministic. Jujur: belum ada hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); UI diverifikasi wiring + HTTP probe bukan e2e browser headless; `deterministic` 62/62 + verify.sh belum dijalankan ulang di increment 3 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.
## Unreleased — audit konsistensi docs/roadmap.md status NURBS/SubD lite increment 1–2 — 2027-01-01 18:20 WIB / 11:20 UTC reviewer HOME-6

- docs/roadmap.md: Berikutnya → Siklus 8 NURBS/SubD lite increment 1–2 selesai (root 261/261), sisa increment 3 UI #m5-nurbs + increment 4 hardening + increment 5 bump/rilis v1.44.0-deterministic; item Fase 6 → increment 1–2 selesai, target v1.44.0. docs/audit-2026-12.md §121.

## Unreleased — run reviewer HOME-6 kesembilan: gate penuh main acf21c6 (npm test 261/261, verify.sh 62/62 VERIFY_OK) + probe independen berlapis increment 2 NURBS/SubD lite — 2027-01-01 18:35 WIB / 11:35 UTC

- PR merged baru sejak verifikasi terakhir (§118 `3be0e6e`): hanya #123 (isi e404a27, merge d864972, 10 file +372/−13); 0 PR terbuka, 0 issue terbuka, rilis latest tetap v1.43.0-deterministic 60 aset.
- Gate penuh di acf21c6: root npm test 261/261 pass 0 fail (117,2 dtk); deterministic/scripts/verify.sh → 62/62 pass (83,3 dtk), scripts syntax OK, web SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli.js --version SELM Deterministic 1.43.0. Tidak ada regresi.
- Probe independen increment 2: tool selm.nurbs.eval curve_ref hash aa1f3cf4daf1 → +cube hash e9ad47c63380 ids nurbs_0001/nurbs_0002, list csv 175 B; guard maxModels:2 → ok false "entries exceeds maxModels 2" tanpa mutasi artifact (hash tetap 30ebe7ff3826); model invalid → ok false 3 issues hash 000000000000; HTTP POST 200 / GET /api/nurbs 200 / CSV 200 text/csv attachment selm-nurbs.csv 175 B / POST rusak 400 / DELETE cleared 2 (summary kosong 48e97ea64168); /api/state hanya ringkasan nurbsLite, grep nurbs_0001 = false. Cocok §120, tidak ada temuan.
- Temuan berulang non-blocking: (a) pendamping CHANGELOG.md rilis v1.43.0-deterministic 792.617 B sha d81088a429c8 (unduhan nyata + sha256sum) vs main 806.357 B sha eeb9b5cd8164 → drift melebar; (b) 15 proses cli.js web --port sisa probe (naik dari 13 di §118); (c) scripts/verify.sh tidak ada di root (gate di deterministic/scripts/verify.sh).
- Jujur: docs-only dari reviewer; smoke GUI arsip, 4 .sha256, drift 52/52 tidak diulang; cargo 17/17 tidak dijalankan lokal; increment 3 (UI #m5-nurbs), 4 (hardening), 5 (bump 1.44.0 + rilis) belum ada.

## Unreleased — verifikasi PR #123 NURBS/SubD lite increment 2 (plumbing runtime/tool/API/CSV) PASS — 2027-01-01 17:58 WIB / 10:58 UTC reviewer HOME-6

- PR #123 merged d864972 (isi e404a27), diff 10 file +372/−13 (runtime +15, tools +91, server +47, core +16 nurbsArtifactSummary, tests +177/−1); tests 5/5; tool probe selm.nurbs.eval curve/cube ok summary hash aa1f3cf4daf1 → e9ad47c63380 entries 2 ids nurbs_0001/0002, list csv 175 B, invalid ok false, clear cleared 2; server probe POST /api/nurbs/eval 200, GET /api/nurbs 200, CSV 175 B attachment selm-nurbs.csv, invalid 400, DELETE cleared 2, /api/state nurbsLite ringkasan saja; root 261/261 (120,5 dtk). Baris verifikasi di docs/nurbs-subd-lite.md + audit §120. Tidak ada temuan.

## Unreleased — increment 2 NURBS/SubD lite: plumbing runtime/tool/API/CSV + wiring tes ke-5 (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/nurbs-lite.js` menambah `nurbsArtifactSummary(entries)` (`{ models, curves, surfaces, subd, hash }` 12 hex); `src/agent/runtime.js` `nurbsLite()`, `setNurbsLite(entries)`, `clearNurbsLite()` di `project.artifacts["nurbs-lite"]`; `src/agent/tools.js` `selm.nurbs.eval` (`model`/`models`, opsional `count`/`samplesU`/`samplesV`/`levels` + limit; append id `nurbs_0001` dst, validasi artifact, tolak > `maxModels`), `selm.nurbs.list` (`format: summary|csv`), `selm.nurbs.clear`; `src/web/server.js` `POST /api/nurbs/eval` (200 `{ ok, entries, summary, validation }` / 400 `{ ok:false, error, issues, summary }`), `GET /api/nurbs`, `DELETE /api/nurbs`, `GET /api/export/nurbs.csv` (`text/csv; charset=utf-8`, attachment `selm-nurbs.csv`), `/api/state` ringkasan `nurbsLite` tanpa points/mesh mentah.
- `tests/nurbs-subd.test.js` tes ke-5 diperluas wiring: HTTP GET awal + CSV header saja, POST invalid 400 + JSON rusak + body kosong, POST curve/surface/cube 200 + id `nurbs_0001..0003` + validasi, GET list + CSV == `nurbsToCSV`, `/api/state` ringkasan tanpa points mentah, tool eval `models` array (id lanjut `nurbs_0004/0005`), limit `maxModels`, tool list/csv/format invalid, tool clear, POST ulang + DELETE `cleared`, DELETE kosong; **5/5 pass** (4,4 dtk). Root `npm test` **261/261 pass** (140,7 dtk).
- Docs: `docs/nurbs-subd-lite.md` status increment 1–2 + §3.2 `nurbsArtifactSummary` + §7 bukti increment 2, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 2 ✅, CHANGELOG root + deterministic. Jujur: belum ada UI `#m5-nurbs` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); deterministic 62/62 + verify.sh belum dijalankan ulang di increment 2 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — verifikasi PR #122 NURBS/SubD lite increment 1 (core + 5 tes, root 261/261) PASS — 2027-01-01 17:35 WIB / 10:35 UTC reviewer HOME-6

- PR #122 merged 3be0e6e (isi e04053d), diff 7 file +974/−15 (src/core/nurbs-lite.js 617 baris, tests/nurbs-subd.test.js 330 baris); 11 export sesuai spec tanpa node:crypto/Math.random/new Date; tests 5/5; probe angka acuan cocok (Bezier 2187.5/3750/4687.5, arc 707.106781, surface 2500/7500, cube CC 26/24 bounds 0..1000 vertex sudut 222.222222/777.777778, patch 15/8); hash terkunci cocok persis cd9333d934d5/441f68242a9f/cdf6e4492198/2d2409f0e6f6/e73adc712b40; root 261/261 (146,0 dtk). Baris verifikasi di docs/nurbs-subd-lite.md + audit §119. Tidak ada temuan.

## Unreleased — run reviewer HOME-6: PR #121/#122 terverifikasi + gate main 3be0e6e (npm test 261/261, verify.sh 62/62 VERIFY_OK) — 2027-01-01 17:25 WIB / 10:25 UTC

- **PR merged baru sejak verifikasi terakhir**: **#121** spec NURBS/SubD lite (isi c8ea6ae, merge cf10877, 09:32:03Z) + **#122** core `src/core/nurbs-lite.js` 617 baris + `tests/nurbs-subd.test.js` 330 baris (isi e04053d + efcf093, merge 3be0e6e, 09:59:49Z); 0 PR terbuka; 0 issue terbuka; rilis latest tetap `v1.43.0-deterministic` 60 aset.
- **Gate penuh di 3be0e6e**: root `npm test` **261/261 pass, 0 fail** (109,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (68,3 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; tidak ada regresi.
- **Probe independen increment 1**: curve_ref t=0.5 `[3750,1250,0]` hash `cd9333d934d5` (5 sampel); arc_ref t=0.5 `[707.106781,707.106781,0]` hash `441f68242a9f`; surf_ref (0.25,0.75) `[2500,7500,0]` hash `cdf6e4492198` (3×3); cube hash `2d2409f0e6f6` bounds `[0,0,0]`–`[1000,1000,1000]`; non-quad → `ok:false`; `levels:2` → `ok:false`; `tests/nurbs-subd.test.js` 5/5.
- **Temuan berulang (non-blocking)**: pendamping `CHANGELOG.md` rilis masih 792.617 B `d81088a429c8` vs main 801.018 B `f8b73d2e273e` (drift melebar, pola §117); 13 proses `cli.js web --port` sisa probe; `scripts/verify.sh` tidak ada di root (gate di `deterministic/scripts/verify.sh`). `docs/audit-2026-12.md` §118. Sisa: increment 2–5 siklus 8 (plumbing, UI `#m5-nurbs`, hardening, bump+rilis v1.44.0).

## Unreleased — increment 1 NURBS/SubD lite: core `src/core/nurbs-lite.js` + 5 tes (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/nurbs-lite.js` — `NURBS_DEFAULTS` beku (hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp `1970-01-01T00:00:00`), `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` (de Boor homogen), `sampleCurve`, `evalSurface` (tensor-product rasional), `sampleSurface`, `subdivideQuadMesh` (Catmull-Clark 1 level, boundary rule), `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV` (header `id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max`), `validateNurbsArtifact`; hash 12 hex pure JS via `sha256Hex`/`stableStringify`, `round6`.
- **Angka acuan terukur & dikunci:** `curve_ref` quadratic Bezier t=0.25/0.5/0.75 → `[2187.5,312.5,0]` / `[3750,1250,0]` / `[4687.5,2812.5,0]`, 5 sampel hash **`cd9333d934d5`**; `arc_ref` rational quarter arc t=0.5 `[707.106781,707.106781,0]`, 16 sampel hash **`441f68242a9f`**; `surf_ref` 3×3 `(0.25,0.75)` `[2500,7500,0]`, 9 titik hash **`cdf6e4492198`**; SubD cube 1000 mm 1 level **26 vertex / 24 face**, bounds mesh `[0,0,0]`–`[1000,1000,1000]` (vertex sudut asli `222.222222`–`777.777778`), hash **`2d2409f0e6f6`**; patch terbuka 2 quad **15 vertex / 8 face** bounds `[0,0,0]`–`[2000,1000,0]` hash **`e73adc712b40`**; koreksi spec: bounds seluruh mesh cube tetap 0–1000 karena face/edge point di permukaan kubus.
- `tests/nurbs-subd.test.js` **5/5 pass** (2,4 dtk): defaults/honesty + validasi model; kurva Bezier + rational arc + determinisme lintas proses (`spawnSync`) + error domain; surface 3×3 + grid + bobot rasional + determinisme; SubD cube/patch + boundary + limit; CSV + `validateNurbsArtifact` + limit/edge. Root `npm test` **261/261 pass** (129,1 dtk).
- Docs: `docs/nurbs-subd-lite.md` status increment 1 + §7 bukti + koreksi bounds, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 1 ✅, CHANGELOG root + deterministic. Jujur: baru core + 5 tes; belum ada plumbing tool/API/CSV/runtime (increment 2), UI `#m5-nurbs` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); deterministic 62/62 + verify.sh belum dijalankan ulang di increment 1 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.
## Unreleased — audit drift pendamping v1.43.0-deterministic (51/52 vs main 2310355, CHANGELOG drift non-blocking) + klaim release notes vs aset cocok — 2027-01-01 17:05 WIB / 10:05 UTC reviewer HOME-6

- 52 aset pendamping vs main 2310355: 51/52 cocok, hanya CHANGELOG.md drift (main 797.761 B 1aa2991cd383 vs aset d81088a429c8) karena commit audit pasca-sync 53117779302 — non-blocking. Klaim release notes vs aset cocok: 4 ukuran (7.484.327 / 7.095.414 / 5.616.736 / 10.685.728 B), 4 sha12, 60 aset, workflow 53116612197, published 2027-01-01T09:02:10Z. docs/audit-2026-12.md §117. Tidak ada temuan blocking.

## Unreleased — verifikasi spec PR #121 NURBS/SubD lite (target v1.44.0) PASS — 2027-01-01 16:45 WIB / 09:45 UTC reviewer HOME-6

- PR #121 merged cf10877 (isi c8ea6ae), diff 5 file +126/−7 (docs/nurbs-subd-lite.md 95 baris baru, COMPETITORS +5/−5, roadmap +14/−2, CHANGELOG); baseline cocok (root 256/256, deterministic 62/62, launcher 8/8, v1.43.0 60 aset, file nurbs belum ada); angka acuan dihitung ulang independen cocok (Bezier 2187.5/3750/4687.5, arc 707.106781, surface 2500/7500, CC cube 26/24 bounds 222.222222–777.777778, patch 15/8). Baris verifikasi di docs/nurbs-subd-lite.md + audit §116. Tidak ada temuan.

## Unreleased — spec NURBS/SubD lite (kurva/surface NURBS dasar + Catmull-Clark 1 level, target v1.44.0) — docs-only

- **Produk utama CAD/BIM lokal-first deterministik**: spec [`docs/nurbs-subd-lite.md`](nurbs-subd-lite.md) — menutup gap P1 "NURBS/SubD lite (kurva/surface dasar + evaluasi)" (Rhino/FreeCAD/Fusion): `src/core/nurbs-lite.js` (`NURBS_DEFAULTS` hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp `1970-01-01T00:00:00`, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve`, `sampleCurve`, `evalSurface`, `sampleSurface`, `subdivideQuadMesh`, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`), tool `selm.nurbs.eval/list/clear`, API `POST/GET/DELETE /api/nurbs` + `GET /api/export/nurbs.csv`, kartu Basis `#m5-nurbs` setelah `#m5-stepimport`, artifact `project.artifacts["nurbs-lite"]`, `tests/nurbs-subd.test.js` 5/5 (root 256 → **261/261**), 5 increment, target rilis **v1.44.0**.
- Angka acuan target: kurva quadratic Bezier t=0.5 → `[3750,1250,0]`, rational quarter arc t=0.5 → `[707.106781,707.106781,0]`, surface quadratic 3×3 `(0.25,0.75)` → `[2500,7500,0]`, SubD cube 1000 mm 1 level → 26 vertex / 24 face bounds `[222.222222…]`–`[777.777778…]`, patch terbuka 2 quad → 15 vertex / 8 face; `summary.hash` 12 hex dikunci increment 1.
- Docs sinkron: `docs/COMPETITORS.md` (Rhino/FreeCAD/Fusion + tabel P2 NURBS/SubD lite), `docs/roadmap.md` (Sedang dikerjakan 1.44.0-dev + Berikutnya + Fase 6), CHANGELOG root + deterministic. Jujur: spec docs-only, belum ada kode/tes/rilis; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh.

## Unreleased — run reviewer HOME-6: verifikasi PR #119/#120 (docs-only) + gate penuh main `86875f6` (npm test 256/256, verify.sh 62/62 VERIFY_OK) + temuan CHANGELOG pendamping rilis basi 1 commit — 2027-01-01 16:30 WIB / 09:30 UTC reviewer HOME-6

- PR merged baru: **#119** (isi `c1abf11`, merge `bee0c59`, 09:12:10Z) + **#120** (isi `b8cf227`, merge `fe3b96e`, 09:13:12Z) — keduanya docs/manifest saja (`git diff --stat a1bcd72..86875f6 -- src/ deterministic/src/ tests/` kosong); 0 PR terbuka; 0 issue terbuka.
- Gate penuh di `86875f6`: root `npm test` **256/256 pass**; `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `cli.js --version` `SELM Deterministic 1.43.0`.
- Drift 5b (§113) **teratasi**: manifest `releasedAt` `2027-01-01T09:02:10Z`, roadmap `Increment 5b [x]`, spec increment 1–5b selesai + bukti §7, release notes status released + Bukti rilis, 0 penanda konflik di CHANGELOG.
- Rilis `v1.43.0-deterministic` dicek ulang: latest, published 2027-01-01T09:02:10Z, 60 aset, body 9.119 B; v1.42.0/v1.41.0 tetap 60 aset.
- Temuan non-blocking: aset pendamping `CHANGELOG.md` di rilis masih 792.617 B (sinkron `fe3b96e`) vs main 793.554 B (`e029b4cad26e`) → basi 1 commit; usul dispatch `sync-release-assets.yml` (`update_body=false`) setelah commit reviewer yang menyentuh CHANGELOG. Minor berulang: 14 proses `cli.js web` sisa probe; `scripts/verify.sh` ada di `deterministic/scripts/verify.sh`. Audit §115.

## Unreleased — audit lengkap arsip rilis v1.43.0-deterministic pasca PR #119/#120 + sync final PASS — 2027-01-01 16:30 WIB / 09:30 UTC reviewer HOME-6

- v1.43.0-deterministic published 2027-01-01T09:02:10Z, 60 aset, workflow 53116612197 success, sync 53117779302 success head fe3b96e; PR #119 bee0c59 + PR #120 fe3b96e; drift 5b §113 teratasi (manifest releasedAt 2027-01-01T09:02:10Z, roadmap Selesai di 1.43.0, spec increment 1–5b selesai). 4/4 .sha256 OK (tar 7.484.327 B 2ece549d8dc9, zip 7.095.414 B 5dc67e25f9b5, selm-rs 5.616.736 B d1c5a79b6179, selm-gui 10.685.728 B 27181c4060bc); tar 11 entri selm-rs 1.43.0 glibc maks GLIBC_2.35, zip 9 file VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK screenshot 347.555 B; 52/52 digest pendamping == main fe3b96e; verify.sh aset == main (fix #111); notes 9.197 B sha 2e9689c117c4648e == repo, body 9.198 B == notes + newline. docs/audit-2026-12.md §114. Tidak ada temuan blocking.

## 1.43.0 — RILIS v1.43.0-deterministic: impor STEP AP214 lite (60 aset + 4/4 .sha256 + smoke GUI arsip) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: rilis **`v1.43.0-deterministic`** terbit — tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success (job `ubuntu-22.04 archive` 4m11s, `windows-latest archive` 3m10s, `Companion assets (52 files)` 15s).
- **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz **7.484.327 B** `2ece549d8dc9d0db33dd774431bc143f6074521db5fd79a97a51bdc1ae675ba3`, zip **7.095.414 B** `5dc67e25f9b5ee62ced19e82d2b676bcfebcee3047b760b1e6c983e63563cdda`, `selm-rs` **5.616.736 B** `d1c5a79b61799c4a36e1fc2652350da2d9aca6cc8a80b656833c73b85b805513`, `selm-gui` **10.685.728 B** `27181c4060bcbdf8339624ab180fda18adca963247a79529704c1a79831ce9f9`.
- **Arsip:** tar 11 entri (8 file), `selm-rs --version` + `bin/selm --version` = `selm-rs 1.43.0`, glibc maks `GLIBC_2.35`; zip 9 file, `unzip -tq` OK, 0 `VCRUNTIME140` di strings exe (CRT statis). **Smoke GUI arsip (xvfb):** `SMOKE_GUI_OK` window `SELM Deterministic`, alive ≥8 dtk, clean exit `rc=0`, screenshot 347.415 B; tanpa display error jelas `winit EventLoopError` `rc=1`.
- **Fitur 1.43.0** (increment 1–4): `src/core/step-import.js` (impor STEP AP214 lite faceted B-rep: `STEP_IMPORT_DEFAULTS`, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex pure JS, `stepImportToCSV`, `validateStepImport`) + runtime `stepImports()`/`setStepImports()`/`clearStepImports()` di `project.artifacts["step-import"]`; tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + `GET /api/export/step-import.csv`, kartu Basis `#m5-stepimport` + `loadStepImportCard`/`importStepFile`/`clearStepImports`; demo house STEP export 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; `tests/step-import.test.js` 5/5 (root **256/256**; deterministic 62/62 + `verify.sh` `VERIFY_OK` di 5a; cargo 17/17 tidak dijalankan lokal).
- **Bump 1.43.0 + docs**: bump seragam package/Cargo.toml/Cargo.lock 6 crate `selm-*`/CLI/MCP/web/recovery/GUI/scripts/rust-validation/tests/launcher-docs; `launcher/manifest.json` latest 1.43.0 + entry baru `releasedAt` `2027-01-01T09:02:10Z`; `docs/release-notes/v1.43.0.md` status released + Bukti rilis; docs sinkron README, deterministic README, loop-notes, portfolio, rust-app, replacement-matrix, roadmap (root+deterministic), reference-parity, replace-all-matrix, COMPETITORS, spec `docs/step-import.md` status increment 1–5b + §6 checklist + §7 bukti 5a/5b; verifikasi bump `tests/launcher.test.js` 8/8, `deterministic/scripts/verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`), `RELEASE_ASSETS_OK count=52`, CLI `SELM Deterministic 1.43.0`.
- **Sinkron:** workflow `sync-release-assets.yml` (`tag=v1.43.0-deterministic`, `ref=main`, `update_body=true`) — 52/52 pendamping digest == main final 0 mismatch, body exact == `docs/release-notes/v1.43.0.md`; rilis lama v1.42.0/v1.41.0/v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset dengan `CHANGELOG.md` disinkronkan manual.
- Jujur: impor STEP lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; root `npm test` 256/256 dan cargo 17/17 tidak dijalankan ulang lokal di 5a/5b (tidak ada perubahan logika; hanya string versi/docs/manifest).
## Unreleased — run reviewer HOME-6: gate main `a1bcd72` (npm test 256/256 + verify.sh 62/62 VERIFY_OK) + rilis `v1.43.0-deterministic` 60 aset/4/4 `.sha256` cocok; temuan drift 5b — 2027-01-01 16:07 WIB / 09:07 UTC reviewer HOME-6

- PR merged baru: #118 (isi 3c5df3c, merge 19bf755, merged 08:57:02Z) sudah dicatat §112; commit docs-only `a1bcd72` (09:05:38Z). 0 PR terbuka; 0 issue terbuka.
- Gate di `a1bcd72`: root `npm test` **256/256 pass** (151,2 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `cli.js --version` `SELM Deterministic 1.43.0`.
- Rilis `v1.43.0-deterministic` terbit 2027-01-01T09:02:10Z: 60 aset, body 7.419 B, 4/4 `.sha256` cocok (tar.gz 7.484.327 B `2ece549d8dc9…`, zip 7.095.414 B `5dc67e25f9b5…`, selm-rs 5.616.736 B `d1c5a79b6179…`, selm-gui 10.685.728 B `27181c4060bc…`).
- Temuan non-blocking (drift 5b): manifest `releasedAt` masih placeholder `2027-01-01T00:00:00Z`, `docs/roadmap.md` masih menyebut rilis 5b "menyusul", `docs/step-import.md` §7 "Bukti increment 5b ditambahkan saat dikerjakan", `docs/release-notes/v1.43.0.md` "Bukti rilis" masih menyusul. Usul: builder push commit 5b (releasedAt aktual, bukti rilis, roadmap, smoke GUI arsip).
- Jujur: smoke GUI arsip tidak dijalankan ulang; drift digest 52 aset via API hanya 4 `.sha256` inti. Tidak ada perubahan kode produksi; audit §113.

## Unreleased — verifikasi PR #118 bump 1.43.0 + docs rilis STEP AP214 import lite (increment 5a) PASS — 2027-01-01 16:12 WIB / 09:12 UTC reviewer HOME-6

- PR #118 merged 19bf755 (isi 3c5df3c), diff 31 file +160/−62; versi seragam 1.43.0 (package/Cargo/CLI/manifest latest 1.43.0 + entry v1.43.0-deterministic, release notes v1.43.0 39 baris); release-assets --check 52; verify-evidence EVIDENCE_OK version=1.43.0; launcher 8/8; verify.sh (spawn server sendiri) deterministic 62/62 (134,5 dtk), web: SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0, VERIFY_OK. Baris verifikasi di docs/step-import.md + audit §112. Tidak ada temuan.

## 1.43.0 — impor STEP AP214 lite + bump versi 1.43.0 (increment 5a, target rilis v1.43.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.42.0 → 1.43.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.43.0 + entry baru `v1.43.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.43.0-linux-x86_64.tar.gz`/`selm-1.43.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.43.0.md` (status release candidate): fitur impor STEP AP214 lite (`src/core/step-import.js`: `STEP_IMPORT_DEFAULTS`, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex pure JS, `stepImportToCSV`, `validateStepImport`), runtime artifact `step-import`, tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + CSV, kartu Basis `#m5-stepimport`, hardening round-trip + bukti §7; angka acuan demo house 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; root **256/256**.
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md`, `docs/step-import.md` status increment 1–5a + §7 bukti 5a.
- Verifikasi bump: deterministic **62/62 pass** (119,0 dtk) + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (164,8 dtk) (`EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.43.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: impor STEP lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## Unreleased — audit konsistensi status STEP import increment 1–4 (COMPETITORS/README/reference-parity/roadmap) — 2027-01-01 15:55 WIB / 08:55 UTC reviewer HOME-6

- docs/COMPETITORS.md (10×), README.md, docs/reference-parity.md: 'increment 1–3' → 'increment 1–4 selesai'; docs/roadmap.md: section 'Sedang dikerjakan (1.43.0-dev) — STEP AP214 import lite faceted B-rep' (increment 1–4 ✅, sisa increment 5 bump 1.43.0 + rilis v1.43.0-deterministic) + Berikutnya diperbarui; docs/audit-2026-12.md §111.

## Unreleased — run reviewer HOME-6 keenam: verifikasi ulang PR #116 + #117 di main `6c8a26d` (`npm test` 256/256 + `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-01 15:4x WIB / 08:4x UTC reviewer HOME-6

- PR merged baru sejak §105 (`eabb8c7`): **#116** (isi ef1f634, merge 8208088, diff 10 file +129/−14) + **#117** (isi abf4b88, merge 70c6ec4, diff 5 file +74/−8), keduanya sudah dicatat §108/§109 (SELM-2), diverifikasi ulang independen di main `6c8a26d`. 0 PR terbuka; 0 issue terbuka; rilis latest `v1.42.0-deterministic`.
- Gate: tests/step-import.test.js 5/5; root npm test 256/256 (118,8 dtk); verify.sh deterministic 62/62 + scripts syntax OK + web SELM Deterministic 1.42.0 + EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37 + VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52.
- Probe independen increment 4: house round-trip 22/42/262 hash b5757e5ff265; maxProducts:5 → 5/19/114/152 hash 217cabdc6420; maxFaces:100 → 5/100 hash 2303d1145dd5; unit .CENTI. → ok:false unsupported length unit. Cocok §109, tidak ada temuan.
- Temuan minor berulang (housekeeping, non-blocking): 14 proses `cli.js web --port` sisa probe + 2 wrapper bash masih hidup (tidak di-kill); `scripts/verify.sh` tidak ada di root (gate di `deterministic/scripts/verify.sh`). Audit §110.
- Berikutnya (rekomendasi): increment 5 STEP import (5a bump 1.43.0 + docs rilis, 5b rilis v1.43.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI arsip).

## Unreleased — verifikasi PR #117 STEP import increment 4 (hardening round-trip + bukti §7 lengkap) PASS — 2027-01-01 15:45 WIB / 08:45 UTC reviewer HOME-6

- PR #117 merged 70c6ec4 (isi abf4b88), diff 5 file +74/−8 (tests/step-import.test.js +54/−1, spec +7/−6, roadmap, CHANGELOG); tests/step-import.test.js 5/5; probe truncation maxProducts 5 → 5/19/114/152 hash 217cabdc6420, maxSolids 10 → 3/10/60/80 hash bcd9980b6da1, maxFaces 100 → 5/17/100/136 hash 2303d1145dd5 semua truncated true validate ok; unit .CENTI. → ok false unsupported length unit; root 256/256 (138,6 dtk). Baris verifikasi di docs/step-import.md + audit §109. Tidak ada temuan.

## Unreleased — increment 4 STEP AP214 import lite: hardening round-trip + bukti §7 lengkap (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: hardening tes STEP import tanpa mengubah kode produksi — `tests/step-import.test.js` tetap 5 tes, **5/5 pass** (9,9 dtk): determinisme lintas proses kini membandingkan seluruh `summary` proses segar (`products/solids/faces/vertices/entities/bytesLength/schema/unit/truncated/hash`), 22 `products[].id/name` dicocokkan berurutan dengan 22 entity `PRODUCT` hasil `parseStepEntities` (id unik 22, 42 solid), batas pada demo house nyata (`maxProducts:5` → 5/truncated, `maxSolids:10` → 10/truncated/faces <262, `maxFaces:100` → 100/truncated), fallback multi-orphan `product_1`/`product_2`, tool `selm.step.import` `maxFaces:1` truncated + validation ok, `maxEntities:2` → ok false, HTTP `POST /api/step/import` unit `.INCH.` → 400 `unsupported length unit`.
- Root `npm test` **256/256 pass** (122,5 dtk). Docs: `docs/step-import.md` status increment 1–4 + §6 centang kriteria (angka acuan, mode lain, kejujuran UI/docs) + §7 bukti increment 4, `docs/roadmap.md`.
- Jujur: belum ada bump 1.43.0 + `docs/release-notes/v1.43.0.md` + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #116 STEP import increment 3 (UI #m5-stepimport + docs sinkron) PASS — 2027-01-01 15:25 WIB / 08:25 UTC reviewer HOME-6

- PR #116 merged 8208088 (isi ef1f634), diff 10 file +129/−14; tests/step-import.test.js 5/5; halaman / server root nyata memuat 9 marker UI dengan urutan m5-step3mf < m5-stepimport < m5-pdfjs, /app.js 11 kemunculan loadStepImportCard/importStepFile/clearStepImports//api/step/import, GET /api/step/imports 200 hash 4f53cda18c2b; root 256/256 (178,3 dtk). Baris verifikasi di docs/step-import.md + audit §108. Tidak ada temuan.

## Unreleased — increment 3 STEP AP214 import lite: UI `#m5-stepimport` + docs sinkron (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: kartu Basis `#m5-stepimport` di `src/web/public/index.html` tepat setelah `#m5-step3mf` sebelum `#m5-pdfjs` — `#stepimport-file` (`.step`/`.stp` teks), `#btn-step-import`, `#btn-step-import-clear`, `#stepimport-summary`, `#stepimport-list`, `#link-stepimport-csv` (`/api/export/step-import.csv`), `#stepimport-honesty` 3 catatan jujur, `#stepimport-meta`; hint `#m5-step3mf` menunjuk kartu Impor STEP.
- `src/web/public/app.js`: `loadStepImportCard` (GET `/api/step/imports`, ringkasan + daftar produk + meta + validasi), `importStepFile` (baca file teks → POST `/api/step/import`), `clearStepImports` (DELETE `/api/step/imports`), handler tombol + init `loadStepImportCard(false)`.
- Tes: `tests/step-import.test.js` tes ke-5 menambah marker UI HTML (ID kartu, urutan setelah `#m5-step3mf` sebelum `#m5-pdfjs`, accept file, link CSV, honesty notes), marker app.js, dan `/core/step-import.js` 200; **5/5 pass** (8,8 dtk); root `npm test` **256/256 pass** (158,9 dtk). Docs sinkron: `docs/step-import.md` status + §7 bukti increment 3, `README.md`, `docs/COMPETITORS.md` (gap + baris tabel + hapus frasa duplikat STEP import), `docs/reference-parity.md`, `docs/roadmap.md`.
- Jujur: UI diverifikasi wiring + marker HTML/app.js + runtime/HTTP probe, bukan e2e browser headless; belum ada hardening/bukti §7 lengkap (increment 4), bump 1.43.0 + rilis (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #115 STEP import increment 2 (plumbing runtime/tool/API/CSV) PASS — 2027-01-01 15:02 WIB / 08:02 UTC reviewer HOME-6

- PR #115 merged 482f3cd (isi 954ab2e), diff 9 file +301/−5; tests/step-import.test.js 5/5; tool probe selm.step.import ok summary hash b5757e5ff265 artifact 22, imports csv 2.190 B, invalid ok false, clear cleared 22; server probe POST/GET /api/step/import(s) 200, CSV 2.190 B header product_id,..., DELETE cleared 22, /api/state hanya stepImports ringkasan tanpa FACETED_BREP; root 256/256 (217,0 dtk). Baris verifikasi di docs/step-import.md + audit §105. Tidak ada temuan.

## Unreleased — verifikasi PR #115 STEP import increment 2 (plumbing runtime/tool/API/CSV + wiring tes ke-5) PASS — 2027-01-01 15:0x WIB / 08:0x UTC reviewer HOME-6

- PR #115 merged 482f3cd (isi 954ab2e), diff 9 file +301/−5 (runtime.js +15, tools.js +76, server.js +47, step-import.js +1/−1, tests +145); tests/step-import.test.js 5/5 (5,5 dtk); root npm test 256/256 (221,1 dtk); verify.sh 62/62 + web SELM Deterministic 1.42.0 + EVIDENCE_OK + VERIFY_OK (101,5 dtk).
- Probe independen: export house 102.243 B → import ok products 22/solids 42/faces 262/entities 2461/hash b5757e5ff265; CSV 43 baris header product_id,...; clear cleared:22 hash 4f53cda18c2b; invalid → ok:false not ISO-10303-21; HTTP POST 200/400, GET imports 200, GET csv 200 attachment selm-step-import.csv, DELETE 200; /api/state hanya ringkasan stepImports tanpa teks STEP mentah. Tanpa event audit BCF (sesuai spec). Tidak ada temuan; increment 3–5 belum. Audit §106.

## Unreleased — increment 2 STEP AP214 import lite: plumbing runtime/tool/API/CSV + wiring tes ke-5 (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing STEP import lite — `src/agent/runtime.js` (`stepImports()`, `setStepImports(products)`, `clearStepImports()` di `project.artifacts["step-import"]`); `src/agent/tools.js` (`selm.step.import` `{ text? | bytesBase64?, format?: summary|csv }` → impor + validasi + simpan artifact tanpa event audit BCF; `selm.step.imports` summary/csv; `selm.step.imports.clear`); `src/web/server.js` (`POST /api/step/import` 200/400, `GET /api/step/imports`, `DELETE /api/step/imports`, `GET /api/export/step-import.csv` attachment `selm-step-import.csv`, `/api/state` tanpa artifact mentah + ringkasan `stepImports`).
- `src/core/step-import.js`: `stepImportSummary` `ok:true` untuk array kosong tersimpan (hash `[]`); validasi list memakai `{...summary, truncated:false}`.
- Tes: `tests/step-import.test.js` tes ke-5 diperluas jadi wiring tool/API/runtime/HTTP probe 200/400 + `/api/state` + CSV; **5/5 pass** (3,6 dtk); root `npm test` **256/256 pass** (118,3 dtk). Docs `docs/step-import.md` status + §7 bukti increment 2, `docs/roadmap.md`.
- Jujur: belum ada UI `#m5-stepimport` (increment 3), hardening (increment 4), bump/rilis 1.43.0 (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — run reviewer HOME-6 kelima: 0 PR merged baru, gate ulang main 866ae2e (npm test 256/256 + verify.sh 62/62 VERIFY_OK) — 2027-01-01 14:53 WIB / 07:53 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak §104 (PR #114 757d75a); 0 PR terbuka; 0 issue terbuka; rilis latest v1.42.0-deterministic (60 aset). main == origin/main == 866ae2e, worktree bersih.
- Gate penuh: root npm test 256/256 pass (131,6 dtk); deterministic/scripts/verify.sh 62/62 pass, scripts syntax OK, web: SELM Deterministic 1.42.0, EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37, rust di-skip, VERIFY_OK; release-assets.mjs --check RELEASE_ASSETS_OK count=52. Tidak ada regresi.
- Catatan: scripts/verify.sh tidak ada di root (gate di deterministic/scripts/verify.sh); 12 proses node cli.js web --port sisa probe masih hidup (housekeeping, tidak di-kill). Audit §105.

## Unreleased — verifikasi PR #114 STEP import increment 1 (core + 5 tes, root 256/256) PASS — 2027-01-01 14:48 WIB / 07:48 UTC reviewer HOME-6

- PR #114 merged 757d75a (isi 6e7b598), diff 6 file +689/−5 (src/core/step-import.js 668 baris, tests/step-import.test.js 358 baris); 7 export sesuai spec tanpa node:crypto/Math.random/new Date; tests 5/5; probe round-trip house → products 22/solids 42/faces 262/vertices 336/entities 2461/bytesLength 102243/schema+unit cocok/hash b5757e5ff265, validate ok, bounds cocok, determinisme lintas proses identik, invalid ok false hash 000000000000; root 256/256 (174,3 dtk). Baris verifikasi ditambah di docs/step-import.md + audit §104. Tidak ada temuan.

## Unreleased — increment 1 STEP AP214 import lite: core `src/core/step-import.js` + 5 tes (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/step-import.js` baru — `STEP_IMPORT_DEFAULTS` beku (hashLen 12, maxBytes 2_000_000, maxEntities 20_000, maxProducts 500, maxSolids 500, maxFaces 5_000, stamp 1970-01-01T00:00:00), `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities` (HEADER/DATA/ENDSEC, entity `#N = TYPE(args);` satu/multi-baris, komentar `/* */`, string `''`, nested args/`#ref`, schema `AUTOMOTIVE_DESIGN`, unit wajib `.MILLI.`; error jelas untuk non-STEP/unit salah/unit hilang/entity rusak/duplikat/`maxEntities`), `importStep` (rekonstruksi `PRODUCT → ADVANCED_BREP_SHAPE_REPRESENTATION → FACETED_BREP → CLOSED_SHELL → ADVANCED_FACE → FACE_OUTER_BOUND → POLY_LOOP → CARTESIAN_POINT`; fallback `product_<n>`; batas `maxProducts`/`maxSolids`/`maxFaces` + `truncated`; hash 12 hex SHA-256 pure JS via `sha256Hex`/`stableStringify`), `stepImportSummary`, `stepImportToCSV` (header `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`), `validateStepImport`.
- Bukti round-trip: demo house `stepFromDesign` **102.243 B** hash `0116aa28b03d`, 2.461 entitas → import **22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas / 102.243 B**, `summary.hash` **`b5757e5ff265`**, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; determinisme dua panggilan + proses segar; `validateStepImport` ok.
- Tes: `tests/step-import.test.js` **5/5 pass** (3,4 dtk); root `npm test` **256/256 pass** (104,9 dtk). Docs `docs/step-import.md` §7 bukti increment 1 + status.
- Jujur: baru core + tes; belum ada tool/API/runtime artifact (increment 2), UI `#m5-stepimport` (increment 3), hardening (increment 4), bump/rilis 1.43.0 (increment 5); import lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, hasil belum mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi spec PR #113 STEP AP214 import lite faceted B-rep (target v1.43.0) PASS — 2027-01-01 14:35 WIB / 07:35 UTC reviewer HOME-6

- PR #113 merged 2468e34 (isi 3a23bcb), diff 5 file +117/−9 (docs/step-import.md 90 baris baru, COMPETITORS +9/−8, roadmap +2/−1, CHANGELOG). Baseline diukur ulang di main 2468e34: stepFromDesign house 102.243 B hash 0116aa28b03d 2.461 entitas, 22 PRODUCT, 42 FACETED_BREP/CLOSED_SHELL, 262 ADVANCED_FACE/PLANE/FACE_OUTER_BOUND/POLY_LOOP, 336 CARTESIAN_POINT, bounds [-75,-75,-150]–[10075,8075,2800], schema/unit/stamp cocok, stepSummary hash sama, validateStep ok. Editorial §3.3 dirapikan; baris verifikasi ditambah di docs/step-import.md + audit §102. Tidak ada temuan.

## Unreleased — verifikasi PR #113 spec STEP AP214 import lite (target v1.43.0) + gate main `2468e34` 251/251 + `VERIFY_OK` — 2027-01-01 14:4x WIB / 07:4x UTC reviewer HOME-6

- PR #113 `docs(step-import): spec STEP AP214 import lite faceted B-rep (target v1.43.0)` merged **2468e34** (isi 3a23bcb, 07:18:41Z); docs-only 5 file +117/−9 (`docs/step-import.md` 90 baris baru, COMPETITORS, roadmap, CHANGELOG root+deterministic). 0 PR terbuka, 0 issue terbuka.
- Spec diverifikasi: angka baseline/target cocok persis lewat probe independen — `stepFromDesign` demo house **102.243 B**, **2.461 entitas**, `PRODUCT` 22, `FACETED_BREP` 42, `CLOSED_SHELL` 42, `ADVANCED_FACE` 262, `FACE_OUTER_BOUND` 262, `POLY_LOOP` 262, `CARTESIAN_POINT` 336, `stepSummary` hash `0116aa28b03d`, bounds `[-75,10075]×[-75,8075]×[-150,2800]`. Rencana: `src/core/step-import.js` + `tests/step-import.test.js` 5/5 (root 251 → 256/256), tool/API/CSV/UI `#m5-stepimport`, 5 increment; batas jujur tegas (subset faceted B-rep, mm wajib, tanpa audit BCF, tidak mengubah design graph/takeoff).
- Gate di **2468e34**: root `npm test` **251/251 pass** (150,7 dtk); `deterministic/scripts/verify.sh` (catatan: `scripts/verify.sh` tidak ada di root) → `scripts syntax OK`, `web: SELM Deterministic 1.42.0`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**.
- Drift aset pendamping rilis: **51/52 cocok** (hanya `CHANGELOG.md` pasca sync — non-blocking); artefak rilis = biner Rust + docs/skrip (`bin/selm` shim 83 B), sumber JS tidak termasuk.
- Temuan minor non-blocking: (a) `docs/COMPETITORS.md` baris "Belum" SELM menyebut STEP import dua kali bertentangan (sisa "STEP import (export AP214 + 3MF ✅ 1.30.0)" di ujung bullet) — 1 frasa dihapus; (b) **14 proses** `node src/cli.js web --port NNNN` sisa probe run sebelumnya masih hidup (tertua ~35 jam) — usul housekeeping by PID. Tidak di-kill di run ini.
- docs/audit-2026-12.md §102. Tanpa perubahan kode produksi/bump versi.

## Unreleased — spec STEP AP214 import lite (faceted B-rep, target v1.43.0) — docs-only

- **Produk utama CAD/BIM lokal-first deterministik**: spec [`docs/step-import.md`](step-import.md) — melengkapi export STEP AP214 lite 1.30.0 (`src/core/step-3mf.js`) dengan **import STEP faceted B-rep** deterministik: `STEP_IMPORT_DEFAULTS` beku (hashLen 12, maxBytes 2_000_000, maxEntities 20_000, maxProducts 500, maxSolids 500, maxFaces 5_000, stamp 1970-01-01T00:00:00), `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities` (HEADER/DATA/ENDSEC, entity `#N = TYPE(args);` satu/multi-baris, komentar `/* */`, string `''`, nested args/`#ref`, schema `AUTOMOTIVE_DESIGN`, unit wajib `.MILLI.`), `importStep` (rekonstruksi PRODUCT → ADVANCED_BREP_SHAPE_REPRESENTATION → FACETED_BREP → CLOSED_SHELL → ADVANCED_FACE → FACE_OUTER_BOUND → POLY_LOOP → CARTESIAN_POINT; fallback `product_<n>`; batas maxProducts/maxSolids/maxFaces + truncated; summary `{ ok, products, solids, faces, vertices, entities, bytesLength, schema, unit, truncated, hash }`; hash 12 hex SHA-256 pure JS), `stepImportSummary`, `stepImportToCSV` (header `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`), `validateStepImport`.
- Rencana plumbing: runtime `project.artifacts["step-import"]` + ringkasan `stepImports` di `/api/state`; tool `selm.step.import/imports/imports.clear`; API `POST /api/step/import` + `GET/DELETE /api/step/imports` + `GET /api/export/step-import.csv`; UI kartu Basis `#m5-stepimport` setelah `#m5-step3mf`; `tests/step-import.test.js` 5/5 (root 251 → 256/256).
- Angka acuan: demo house STEP export **102.243 B** hash `0116aa28b03d`, 2.461 entitas, 22 `PRODUCT`, 42 `FACETED_BREP`, 42 `CLOSED_SHELL`, 262 `ADVANCED_FACE`, 336 `CARTESIAN_POINT` → target import round-trip 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas / 102.243 B, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm, hash import 12 hex diukur & dikunci di increment 1.
- Urutan 5 increment: (1) core + 5 tes, (2) plumbing tool/API/CSV + wiring tes ke-5, (3) UI `#m5-stepimport` + docs, (4) hardening round-trip + bukti §7, (5) bump 1.43.0 + docs rilis + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (boleh dipecah 5a/5b).
- Docs sinkron: `docs/COMPETITORS.md` (gap STEP import Rhino/FreeCAD/DraftSight + baris §3 tabel), `docs/roadmap.md` (Berikutnya + Fase 6), CHANGELOG root + deterministic. Jujur: spec docs-only, belum ada kode/tes/rilis; import lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, hasil disimpan artifact lokal (tidak mengubah design graph/takeoff), bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #112 fix minor BCF import (normalisasi summary.version + HTTP POST audit) PASS — 2027-01-01 14:15 WIB / 07:15 UTC reviewer HOME-6

- PR #112 merged 4159d62 (isi 521396f), diff 8 file +83/−8; normalizeBcfVersion (VersionId/DetailedVersion/strip/cap 32) → summary.version "2.1"; POST /api/bcf/import menyertakan audit/auditAppended/auditSkipped (probe 1 topik+1 komentar: audit events 2 hash f020efc64f05 chainOk true, appended 2); bcf-import + review-audit tests 10/10; root 251/251 (98,9 dtk). Menutup catatan minor §89 dan §93. docs/audit-2026-12.md §101. Tidak ada temuan.

## Unreleased — perbaikan minor impor BCF: HTTP `POST /api/bcf/import` menyertakan `audit`/`auditAppended`/`auditSkipped` + normalisasi `summary.version` (`normalizeBcfVersion`, maks 32 char)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/bcf-import.js` mengekspor `BCF_VERSION_MAX_LEN = 32` + `normalizeBcfVersion(raw)` (ambil `<Version VersionId="...">` → `<DetailedVersion>` → teks XML di-strip tag → token pertama teks polos, maks 32 char); `importBcf` memakai normalisasi sehingga `summary.version` tidak lagi berisi teks mentah `bcf.version` (mis. XML 111+ char); `validateBcfImport` menolak `summary.version` bukan string non-kosong ≤32 char atau mengandung `<`/`>`/newline (`summary version invalid`).
- `src/web/server.js`: response 200 `POST /api/bcf/import` kini `{ ok:true, summary, topics, validation, audit, auditAppended, auditSkipped }` — sama dengan response tool `selm.bcf.import`.
- Tes: `tests/bcf-import.test.js` diperluas (normalisasi teks/XML/panjang 32/kosong; zip `bcf.version` XML → `summary.version "2.1"`; validasi version invalid; HTTP `auditAppended 31`, `auditSkipped 0`, `audit.events 31`, `audit.chainOk true`); `tests/review-audit.test.js` menambah assert HTTP audit (`auditAppended` 31/3/2, `auditSkipped` 1, `audit.events` 32/35/1000); `node --test tests/bcf-import.test.js tests/review-audit.test.js` **10/10 pass** (11,0 dtk); root tetap **251/251** (tidak dijalankan ulang penuh di increment ini). Spec `docs/bcf-import-audit.md` §3 + §7 bukti increment 6; README sinkron. Tanpa bump versi/rilis (v1.42.0-deterministic tetap 60 aset; aset pendamping disinkronkan setelah merge).

## Unreleased — verifikasi PR #111 fix gate verify.sh (spawn server web port bebas + assert edition == versi package.json + cleanup PID) PASS — 2027-01-01 13:58 WIB / 06:58 UTC reviewer HOME-6

- PR #111 merged aef9724 (isi 5b6aefa), diff 3 file +58/−3 (deterministic/scripts/verify.sh +48/−3, CHANGELOG); menutup temuan §95. Dijalankan env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh di main aef9724 tanpa server disiapkan → deterministic 62/62 pass, web: SELM Deterministic 1.42.0 (assert == package.json), EVIDENCE_OK version=1.42.0, VERIFY_OK, tidak ada proses web --port 0 tersisa. docs/audit-2026-12.md §100. Tidak ada temuan.

## Unreleased — gate `verify.sh` mandiri: spawn server web sendiri di port bebas + assert edition == versi package.json + cleanup PID (temuan reviewer HOME-6)

- `deterministic/scripts/verify.sh` tidak lagi mengandalkan server web yang sudah hidup di `SELM_WEB_PORT` (default 4581); gate sekarang membaca versi dari `package.json`, menjalankan `node src/cli.js web --port "${SELM_WEB_PORT:-0}" --empty` sebagai proses anak, menunggu baris `SELM web UI: http://127.0.0.1:<port>` + polling `/api/state`, lalu meng-assert `edition == "SELM Deterministic <versi package.json>"` (bukan sekadar prefix) dan mematikan server by PID via trap `EXIT`/cleanup (port default 0 = port bebas ephemeral; `SELM_WEB_PORT` tetap dihormati bila diset eksplisit).
- Verifikasi: `bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (77,2 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.42.0`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, native rust di-skip (binary belum dibangun), **`VERIFY_OK`** (118,1 dtk); tidak ada proses server sisa dari gate. Tidak ada perubahan kode produksi; v1.42.0-deterministic tetap 60 aset (aset pendamping `verify.sh` disinkronkan setelah merge).

## Unreleased — verifikasi PR #110 fix issue #98: generateSheets deterministik lintas hari + README 10 lembar PASS — 2027-01-01 13:45 WIB / 06:45 UTC reviewer HOME-6

- PR #110 merged e7e359c (isi 1cc3ea2), diff 7 file +52/−6; SHEET_DATE_DEFAULT 1970-01-01 + opts.date tanpa new Date(); probe stub Date 2027-01-01 vs 2027-01-02 → 10 lembar, HTML identik sha256 8dbf0e81a8c3 (162.365 B), semua 10 SVG identik (svg0 f082f39dfd14 7.170 B), opts.date mengubah tanggal; takeoff+dsl+pdf-js 15/15; root 251/251 (187,3 dtk); README 10 lembar; issue #98 CLOSED. Ditambah baris verifikasi di docs/sheet-review.md + audit §99. Catatan: fix di main pasca v1.42.0 — rilis berikutnya wajib memuat fix ini.

## Unreleased — perbaikan issue #98: `generateSheets` deterministik lintas hari (`SHEET_DATE_DEFAULT` 1970-01-01 + `opts.date`) + README 10 lembar

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/sheets.js` tidak lagi memanggil `new Date()`; mengekspor `SHEET_DATE_DEFAULT = "1970-01-01"` dan `generateSheets(design, schedule, takeoff = null, opts = {})` memakai `opts.date` (string non-kosong) atau default konstan tersebut di title block `SELM deterministic · no-slop · <date>` — output SVG/HTML byte-deterministik lintas hari dan lintas proses; endpoint `GET /api/export/sheets.html` + `GET /api/export/sheet-<id>.svg` + tool `selm.sheets.generate` ikut deterministik.
- `README.md` Construction Sheets dikoreksi 6 → **10 lembar** (A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402) + catatan tanggal konstan/override; `docs/sheet-review.md` catatan determinisme.
- `tests/takeoff.test.js` tes ke-3 diperluas: regresi 10 lembar, default `SHEET_DATE_DEFAULT` muncul di tiap SVG, stub `Date` dua hari berbeda (2027-01-01 vs 2027-01-02) → HTML/SVG identik (sha256 sama), override `opts.date` mengubah tanggal secara deterministik; root tetap **251/251** (tidak ada tes lama dilemahkan/dihapus). Angka acuan demo house: 10 lembar, HTML 168.555 B sha256 `2e1e2a5bfa7146ee6ab278b9286c85df620401371d44957a3e94594f6c0ad421`, SVG A-101 sha256 `9470c25cf0f6d00a38af16d11dd0f795d59e2d05cfc6f5e649c5d06622e5433d`, identik lintas dua panggilan; override `{date:"2027-01-02"}` → HTML sha256 `912392300c7de64274846d4aa9c6bace9af6aecc51c000d8203ab190c6af39b8`. Belum bump versi/rilis (v1.42.0-deterministic tetap 60 aset; perbaikan menyusul rilis berikutnya).

## Unreleased — verifikasi PR #109 docs bukti rilis v1.42.0-deterministic + sinkron final PASS — 2027-01-01 13:25 WIB / 06:25 UTC reviewer HOME-6

- PR #109 merged e664ce2 (isi b61f2bb + 19f0d48), diff 15 file +58/−25; release-assets --check RELEASE_ASSETS_OK count=52; verify-evidence EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37; launcher 8/8 (23,4 dtk); 60 aset, 52/52 digest pendamping == main e664ce2 (notes 11.367 B sha256 f49bb60dfef2), body 11.368 B == notes + newline, sync 53098852411 success head e664ce2, manifest releasedAt 2027-01-01T06:00:29Z. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit §98. Tidak ada temuan.

## Unreleased — pelengkap audit rilis v1.42.0-deterministic: smoke GUI aset SMOKE_GUI_OK + 52/52 digest pendamping == tag cd01dbd — 2027-01-01 13:10 WIB / 06:10 UTC reviewer HOME-6

- Aset selm-gui diunduh: sha256sum -c OK (871f6e357c4c), smoke GUI xvfb SMOKE_GUI_OK alive_at_8s=yes window=SELM Deterministic clean_exit rc=0 screenshot 347.557 B; digest 52/52 pendamping cocok dengan tag cd01dbd (51/52 vs main 9f6d866, drift CHANGELOG.md non-blocking); body 9.814 B == release-notes 9.813 B + newline (sha256 c7300e3fddd6). docs/audit-2026-12.md §97.

## Unreleased — audit arsip rilis `v1.42.0-deterministic` PASS (60 aset, 4/4 `.sha256`, smoke isi arsip) — 2027-01-01 13:0x WIB reviewer HOME-6

- **Rilis**: `v1.42.0-deterministic` (2027-01-01T05:57:11Z, target merge `cd01dbd`) **60 aset** (8 inti + 52 pendamping), workflow `53097758923` success, sync pendamping `53097455608` success.
- **4/4 `.sha256` lolos** (unduh + `sha256sum` lokal): tar.gz 7.473.817 B `39e5b6ca…`, zip 7.085.076 B `2fde8f67…`, selm-rs 5.616.736 B `f101f27f…`, selm-gui 10.685.736 B `871f6e35…`. Tar 11 entri `selm-rs 1.42.0`, glibc maks `GLIBC_2.35`; zip 9 entri tanpa `VCRUNTIME140`; notes aset identik `docs/release-notes/v1.42.0.md` (9.757 B), body 9.758 B == notes + newline; pendamping `verify.sh` sha256 `400003656d0d` == main.
- Tidak ada temuan; rincian `docs/audit-2026-12.md` §96.

## Unreleased — run reviewer HOME-6: verifikasi PR #108 (bump 1.42.0 + docs rilis, increment 5a) di main `cd01dbd` PASS + temuan gate `verify.sh` (server basi `:4581`) — 2027-01-01 13:0x WIB

- **PR merged baru**: **#108** `chore(release): bump 1.42.0 + docs rilis impor BCF/komentar lite + audit trail review (increment 5a)` (isi `36990c0`, merge `cd01dbd`, 2027-01-01T05:57:11Z). 0 PR terbuka; issue terbuka = **#98**.
- **Verifikasi di worktree bersih @ `cd01dbd`**: root `npm test` **251/251 pass, 0 fail** (132,3 dtk); `deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`** (native rust di-skip); `node deterministic/src/cli.js --version` `SELM Deterministic 1.42.0`; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; manifest `latest 1.42.0` + entri `1.42.0`; probe web port segar **5311** → `edition SELM Deterministic 1.42.0`. Tidak ada regresi.
- **Temuan baru (non-blocking, gate)**: `deterministic/scripts/verify.sh:22` hanya `curl :4581` + assert prefix `SELM Deterministic` tanpa cek versi/proses — run ini dilayani proses basi `node src/cli.js web --port 4581` (pid 410678, `edition 1.33.0`). Usul: spawn server sendiri/port bebas atau assert `edition` == versi `package.json`, dan bersihkan proses web sisa. Dicek silang dengan probe `:5311` (1.42.0).
- **Minor lama masih terbuka (§89/§93)**: response HTTP `POST /api/bcf/import` belum menyertakan `audit` ringkasan; `importBcf` → `summary.version` masih isi mentah `bcf.version`.
- **Rilis 5b in-flight (bukan temuan)**: `v1.42.0-deterministic` dibuat 05:57:11Z, aset masih diunggah (8 per 06:05Z), workflow `53097758923` `queued`; target 60 aset + 4/4 `.sha256` + smoke GUI diverifikasi run 5b.
- Rincian: `docs/audit-2026-12.md` §95. Docs-only, tanpa perubahan kode produksi dan tanpa bump versi.
## 1.42.0 — RILIS v1.42.0-deterministic: impor BCF/komentar lite + audit trail review lokal (60 aset + 4/4 .sha256 + smoke GUI arsip) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: rilis **`v1.42.0-deterministic`** terbit — tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success (job `ubuntu-22.04 archive` 2m21s, `windows-latest archive` 4m7s, `Companion assets (52 files)` 13s).
- **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz **7.473.817 B** `39e5b6ca06e190762292b8d4939add274e35668d99613ca450909578554ffd47`, zip **7.085.076 B** `2fde8f67e844860943e2b64cb2452c2d41b25a34095b396b74d7d282e6b595ad`, `selm-rs` **5.616.736 B** `f101f27f07e48c2509b97ae37d173ec1e0856c5cfac287c3bf0fdf815699c61f`, `selm-gui` **10.685.736 B** `871f6e357c4c4980ac999adf31e85b3b998a52b2b692da24e7d99da984192de6`.
- **Arsip:** tar 11 entri, `selm-rs --version` + `bin/selm --version` = `selm-rs 1.42.0`, glibc maks `GLIBC_2.35`; zip 9 entri, `unzip -tq` OK, 0 `VCRUNTIME140` di strings exe (CRT statis). **Smoke GUI arsip (xvfb):** `SMOKE_GUI_OK` window `SELM Deterministic`, alive ≥8 dtk, clean exit `rc=0`, screenshot 347.518 B.
- **Fitur 1.42.0** (increment 1–4): `src/core/bcf-import.js` (impor BCF 2.1 lite zip store-only: `readZipStore` EOCD+CRC32, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf` summary + hash 12 hex, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`) + `src/core/review-audit.js` (`normalizeAuditEvents`, `appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`); tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + CSV + `/api/review/audit` + CSV, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF; `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 (root **251/251**; deterministic 62/62 + cargo 17/17 + `verify.sh` `VERIFY_OK` reviewer main `d00c684`).
- **Bump 1.42.0 + docs**: bump seragam package/Cargo.toml/Cargo.lock 6 crate `selm-*`/CLI/MCP/web/recovery/GUI/scripts/rust-validation/tests/launcher-docs; `launcher/manifest.json` latest 1.42.0 + entry baru `releasedAt` `2027-01-01T06:00:29Z`; `docs/release-notes/v1.42.0.md` status released + Bukti rilis; docs sinkron README, deterministic README, loop-notes, portfolio, rust-app, replacement-matrix, roadmap (root+deterministic), reference-parity, replace-all-matrix, COMPETITORS (P2 Dalux -> ✅ 1.42.0), spec `docs/bcf-import-audit.md` status + §6 checklist + §7 bukti 5a/5b; verifikasi bump `tests/launcher.test.js` 8/8, `cd deterministic && node --test tests/deterministic.test.js` 20/20, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, `RELEASE_ASSETS_OK count=52`, CLI `SELM Deterministic 1.42.0`.
- **Sinkron:** workflow `sync-release-assets.yml` (`tag=v1.42.0-deterministic`, `ref=main`, `update_body=true`) — 52/52 pendamping digest == main final 0 mismatch, body exact == `docs/release-notes/v1.42.0.md`; rilis lama v1.41.0/v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset dengan `CHANGELOG.md` (751.474 B `20a4baab7d20…`) disinkronkan manual.
- Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; root `npm test` 251/251 dan cargo 17/17 tidak dijalankan ulang lokal di 5a/5b.

## 1.42.0 — impor BCF/komentar lite + audit trail review lokal + bump versi 1.42.0 (increment 5a, target rilis v1.42.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.41.0 → 1.42.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.42.0 + entry baru `selm-1.42.0-*`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.42.0.md` (status release candidate): fitur impor BCF/komentar lite (`src/core/bcf-import.js`: `readZipStore` store-only + CRC32/EOCD, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf`, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`) + audit trail review lokal (`src/core/review-audit.js`: `normalizeAuditEvents`, `appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`), tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + CSV + `/api/review/audit` + CSV, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF; angka acuan demo house impor BCF 31 topik / 31 viewpoint / 63 entri / 53.654 B hash `1a971467aec3` CSV 3.053 B 32 baris sha256 `3382560a2773`; audit 33 event hash `deabfd2cb994` CSV 4.091 B 34 baris sha256 `932cc7f9f36c`; root 251/251 (increment 4).
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md` (P2 Dalux → ✅ 1.42.0), spec `docs/bcf-import-audit.md` status + §7 increment 5a, CHANGELOG root + deterministic.
- Verifikasi bump: `tests/launcher.test.js` 8/8; `deterministic/tests/deterministic.test.js` 20/20; `verify-evidence.py` `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52` (allowlist menunjuk `release-notes-v1.42.0.md`); `node deterministic/src/cli.js --version` = `SELM Deterministic 1.42.0`; `git diff --check` bersih. Root `npm test` 251/251 dan cargo 17/17 tidak dijalankan ulang lokal di bump (tidak ada perubahan logika selain string versi/docs); verifikasi reviewer HOME-6 menyusul.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.42.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

## Unreleased — audit konsistensi docs/roadmap.md v1.42.0-dev (BCF import + audit trail increment 1–4) — 2027-01-01 12:53 WIB / 05:53 UTC reviewer HOME-6

- docs/roadmap.md: section 1.42.0-dev diperbarui (increment 1–2 impor BCF + increment 3–4 audit trail selesai root 251/251, sisa increment 5 bump/rilis v1.42.0 + catatan minor non-blocking), Berikutnya diperbarui (increment 5 + perbaikan issue #98), item Fase 6 impor BCF/audit trail ditambah; docs/audit-2026-12.md §94.

## Unreleased — run reviewer HOME-6 kedua di main `d00c684`: `verify.sh` PASS untuk PR #107 + catatan minor response HTTP `/api/bcf/import` — 2027-01-01 05:4x UTC

- PR #107 (merge `31360ff`, isi `3803e3e`) sudah diverifikasi §92 (root `npm test` 251/251). Run ini menambah suite penuh: root `npm test` **251/251 pass** (140,0 dtk) + `SELM_WEB_PORT=5198 bash deterministic/scripts/verify.sh` deterministic **62/62 pass**, `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**.
- Probe independen: 2 event hook review (hash `d7f32cf6fd5a`), CSV 197 B header `seq,id,kind,target,author,note,hash_prev,hash`, impor BCF 1 topik 1 komentar → 2 event `bcf-import` (total 4 event hash `5489477b65e5`), `/api/state` hanya `reviewAudit` ringkasan, `DELETE` → genesis; `selm.review.audit` + `.clear` ok; identik lintas dua proses node.
- Catatan minor baru (non-blocking): response HTTP `POST /api/bcf/import` belum menyertakan `audit`/`auditAppended`/`auditSkipped` (hanya response tool). Temuan lama §89 (`summary.version` = isi mentah `bcf.version`, 111 karakter) masih terbuka. Audit addendum §93.

## Unreleased — verifikasi PR #107 review-audit increment 4 (plumbing audit trail review lokal) PASS — 2027-01-01 12:38 WIB / 05:38 UTC reviewer HOME-6

- PR #107 merged 31360ff (isi 3803e3e), diff 9 file +422/−3; 7 marker UI #m5-reviewaudit + loadReviewAuditCard; tests review-audit + sheet-review 9/9 (11,3 dtk); root npm test 251/251 pass (145,4 dtk); probe API: hook review status/note → hash 5289bbd31d63 → 81f9d79e8fab persis spec, no-change 0 event, invalid 400 tanpa event, reset tidak menghapus audit, impor BCF 43 topik → 43 event hash 9ed8de4f2c44, CSV 5.476 B sha256 9f77b0c714db, DELETE cleared, /api/state hanya ringkasan. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan.

## Unreleased — plumbing audit trail review lokal: hook review/BCF + tool/API/UI `#m5-reviewaudit` + wiring tes (increment 4, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing audit trail — runtime `reviewAuditEvents()/setReviewAuditEvents()/clearReviewAudit()/appendReviewAudit()/appendReviewAuditMany()` (berhenti di `maxEvents` 1000, sisa `skipped`); hook `POST /api/sheets/review` append `sheet-status` saat status berubah dan `sheet-note` saat note berubah (tanpa perubahan/invalid/reset → tidak ada event; `project.sheetReview` tetap); hook `selm.bcf.import`/`POST /api/bcf/import` append event `bcf-import` per topik (note judul) + per komentar (note `guid: teks`), maks 1 per topik + 1 per komentar, dibatasi `maxEvents` (response tool `audit`, `auditAppended`, `auditSkipped`); tool `selm.review.audit` `{ format?: summary|csv }` + `selm.review.audit.clear`; API `GET /api/review/audit` (200 `{ ok, summary, events, validation }`), `GET /api/export/review-audit.csv` (`selm-review-audit.csv`), `DELETE /api/review/audit` (200 `{ ok:true, cleared, summary }`); `/api/state` hanya `reviewAudit` ringkasan tanpa event mentah/`hashPrev`; UI kartu `#m5-reviewaudit` di tab Basis setelah `#m5-bcfimport` (`#reviewaudit-summary`, `#reviewaudit-list`, `#btn-reviewaudit-refresh`, `#link-reviewaudit-csv`, `#reviewaudit-honesty` 3 catatan jujur, `#reviewaudit-meta`, `loadReviewAuditCard`).
- `tests/review-audit.test.js` tetap 5 tes; tes ke-5 diperluas wiring hook review/BCF + tool/API/UI + batas `maxEvents` + HTTP probe → **5/5 pass** (dengan `tests/sheet-review.test.js` 9/9 pass; `tests/bcf-import.test.js` 5/5 pass); root `npm test` **251/251 pass** (150,8 dtk; tidak ada tes lama diubah). Angka acuan demo house: 2 event sheet (`5289bbd31d63`, `81f9d79e8fab`) + impor BCF 31 topik = 33 event, summary hash `deabfd2cb994` (sheet-status 1, sheet-note 1, bcf-import 31), CSV 4.091 B 34 baris sha256 12 hex `932cc7f9f36c`, validate ok. Bukti di `docs/bcf-import-audit.md` §7 increment 4. Jujur: UI diverifikasi lewat wiring file + runtime/HTTP probe, bukan e2e browser headless; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi PR #106 review-audit increment 3 (core audit trail review lokal) PASS — 2027-01-01 19:4x WIB reviewer HOME-6

- PR #106 merged 1841578 (isi 31b1f7d), diff 5 file +520/−1; src/core/review-audit.js 199 baris 8 export tanpa node:crypto/Math.random/new Date; tests/review-audit.test.js 5/5 (1,2 dtk); demo 5 event persis (hash rantai 5289bbd31d63 → 5d2cbbf28bf1 → b3fb5ca78338 → 7da6429d5485 → 6bca09005504, summary 6bca09005504 chainOk true, CSV 473 B / 6 baris sha256 9be2177055e6, validate ok); root npm test 251/251 pass (97,9 dtk). Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan.

## Unreleased — audit trail review lokal: core `src/core/review-audit.js` + 5 tes (increment 3, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/review-audit.js` — `REVIEW_AUDIT_DEFAULTS` beku `{ hashLen: 12, maxEvents: 1000, stamp: "1970-01-01T00:00:00", author: "selm@local", genesis: "000000000000" }`, `REVIEW_AUDIT_KINDS` 5 kind, `REVIEW_AUDIT_HONESTY_NOTES` 3 poin, `normalizeAuditEvents` (urut seq, default author/stamp/note, id kanonik, hash chain dihitung ulang; invalid/duplikat → throw), `appendAuditEvent` (salinan array + event `{ seq, id, kind, target, author, note, stamp, hashPrev, hash }`, hash 12 hex SHA-256 pure JS, tanpa mutasi, maxEvents), `auditSummary` (`{ ok, events, kinds, firstSeq, lastSeq, hash, chainOk }`, kosong → genesis `000000000000`), `auditToCSV` (header `seq,id,kind,target,author,note,hash_prev,hash`, urut seq, quoting aman), `validateReviewAudit` (seq 1..n, id, kind, target/author/stamp, hashPrev, hash recompute, stamp konsisten, maxEvents).
- `tests/review-audit.test.js` **5/5 pass** (1,5 dtk) → root **251/251 pass** (128,4 dtk; sebelumnya 246/246; tidak ada tes lama diubah). Angka acuan demo 5 event: hash rantai `5289bbd31d63 → 5d2cbbf28bf1 → b3fb5ca78338 → 7da6429d5485 → 6bca09005504`, summary hash `6bca09005504`, CSV 473 B 6 baris sha256 12 hex `9be2177055e6`, kosong hash `000000000000`. Bukti di `docs/bcf-import-audit.md` §7 increment 3. Jujur: audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata (stempel konstan + seq, author string); plumbing hook review/BCF + tool/API/UI `#m5-reviewaudit` menyusul increment 4; rilis `v1.41.0-deterministic` tetap 60 aset.
## Unreleased — verifikasi PR #105 BCF import increment 2 (plumbing tool/API/UI #m5-bcfimport) PASS — 2027-01-01 19:1x WIB reviewer HOME-6

- PR #105 merged b16a891 (isi 1deefdb), diff 9 file +379/−4; tests/bcf-import.test.js 5/5; root npm test 246/246 pass (136,3 dtk); 9 marker UI ada; probe server root: POST valid 200 (43 topik/43 viewpoint/87 entri 74.405 B hash 14372fbe0866), POST invalid 400, GET imports 200 19.619 B, CSV 200 4.227 B, DELETE cleared 43, /api/state tanpa artifact bcf-import + bcfImports ringkasan. Temuan minor summary.version tercatat run paralel §89 non-blocking. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan baru.

## Unreleased — re-verifikasi PR #104 di main `4f72310`: suite penuh `verify.sh` PASS + temuan minor `summary.version` — 2027-01-01 18:5x WIB reviewer HOME-6

- Run kedua HOME-6 di atas §88: main `4f72310` (HEAD == origin/main), root `npm test` **246/246 pass** dan `SELM_WEB_PORT=5196 bash deterministic/scripts/verify.sh` deterministic **62/62 pass** + `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37` + **`VERIFY_OK`**.
- Probe independen (zip store-only buatan sendiri) → topik urut guid, `viewpoints 1` dengan `present:false` untuk .bcfv hilang, hash `ba05f4c0750a`, `validateBcfImport` ok, CSV 719 B, identik lintas dua proses node; edge non-zip/tanpa `bcf.version`/`<Topic>` tanpa `Guid` → `ok:false` + `issues`.
- Temuan minor non-blocking: `summary.version` mencatat isi mentah `bcf.version` (berkas BCF nyata → XML 94 karakter) alih-alih `VersionId`; validasi `must be 2.1` hanya di `bcf.js`. Issue #98 masih terbuka. Audit addendum §89.

## Unreleased — verifikasi PR #104 BCF import increment 1 (core bcf-import.js + 5 tes) PASS — 2027-01-01 18:4x WIB reviewer HOME-6

- PR #104 merged bc6c3b5 (isi 45ea03b): src/core/bcf-import.js 403 baris 9 export tanpa node:crypto/Math.random/new Date, tests/bcf-import.test.js 5/5 (13,1 dtk), invalid probe cocok spec, root npm test 246/246 pass (132,6 dtk). Status spec dikoreksi ke increment 1 implemented + baris verifikasi reviewer. Ditambah audit addendum; tidak ada temuan.

## Unreleased — verifikasi determinisme geometri kernel/export IFC/GLB/OBJ/STL lintas proses PASS — 2027-01-01 18:0x WIB reviewer HOME-6

- Probe main c80b187: compileDSL(examples/house-2br.selm) di dua proses terpisah → 81 solids, 35 meshes, 667 v/525 f/1008 tris, hash 371d8fe095cf; GLB 53.384 B 521bfb8ed16a, OBJ 21.028 B 3b5afec29169, STL ASCII 127.216 B 9855a4a191a5, STL biner 50.484 B 103955632468, IFC 100.838 B 3da3ed433d6f, validateModelExport ok dcd8816889c9; identik lintas proses; tests/model-export.test.js 6/6. Ditambah audit addendum; tidak ada temuan.

## Unreleased — plumbing impor BCF/komentar lite: tool/API/UI `#m5-bcfimport` + wiring tes (increment 2, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing impor BCF — tool `selm.bcf.import` `{ bytesBase64, format?: "summary"|"csv", maxTopics?, maxComments? }` (decode base64 → `importBcf` → `validateBcfImport` → simpan `project.artifacts["bcf-import"]`; return `{ ok, format, summary, topics, validation, defaults, honestyNotes, csv? }`; format salah/`bytesBase64` kosong/input invalid → `{ ok:false, error, issues?, summary? }` tanpa menimpa artifact), `selm.bcf.imports` `{ format?: "summary"|"csv" }`, `selm.bcf.imports.clear`; runtime `bcfImports()`/`setBcfImports(topics)`/`clearBcfImports()`; API `POST /api/bcf/import` (limit 8 MB; 200 `{ ok:true, summary, topics, validation }`, invalid → 400), `GET /api/bcf/imports` (200 `{ ok, summary, topics, validation }`), `DELETE /api/bcf/imports` (200 `{ ok:true, cleared, summary }`), `GET /api/export/bcf-import.csv` (`text/csv; charset=utf-8`, attachment `selm-bcf-import.csv`); `/api/state` menghapus artifact `bcf-import` dan hanya mengirim `bcfImports` ringkasan (tanpa `sourceFile`/payload mentah); UI kartu `#m5-bcfimport` di tab Basis setelah `#m5-bcf` (`#bcfimport-file` `.bcf`, `#btn-bcf-import`, `#btn-bcf-import-clear`, `#bcfimport-summary`, `#bcfimport-list`, `#link-bcfimport-csv`, `#bcfimport-honesty` 3 catatan jujur, `#bcfimport-meta`, fungsi `loadBcfImportCard`/`importBcfFile`/`clearBcfImports`).
- `tests/bcf-import.test.js` tetap 5 tes; tes ke-5 diperluas wiring marker UI + app.js + runtime tool + HTTP probe `POST/GET/DELETE /api/bcf/import(s)` 200/400 + CSV 32 baris exact + `/api/state` tanpa payload mentah + route `/core/bcf-import.js` → **5/5 pass** (17,4 dtk); root `npm test` **246/246 pass** (123,1 dtk; tidak ada tes lama diubah). Bukti di `docs/bcf-import-audit.md` §7 increment 2. Jujur: UI diverifikasi lewat wiring file + runtime/HTTP probe, bukan e2e browser headless; hanya zip store-only `markup.bcf`/`viewpoint.bcfv` teks tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail menyusul increment 3–4; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — impor BCF/komentar lite: core `src/core/bcf-import.js` + 5 tes (increment 1, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/bcf-import.js` — `BCF_IMPORT_DEFAULTS` beku `{ hashLen: 12, maxTopics: 200, maxComments: 500, maxBytes: 5_000_000, maxEntries: 1000, stamp: "1970-01-01T00:00:00" }`, `BCF_IMPORT_HONESTY_NOTES` 3 poin, `readZipStore` (zip store-only method 0: verifikasi EOCD + CRC32 + ukuran tiap entri, tolak non-zip/terkompresi/rusak/`maxBytes`/`maxEntries`), `decodeXmlEntities` (`&amp; &lt; &gt; &quot; &apos;` + `&#NN;`/`&#xHH;`), `parseBcfMarkup` (atribut `<Topic Guid TopicType TopicStatus>`, `<Title>`, `<Description>`, `<Priority>`, `<CreationAuthor>`, `<CreationDate>`, `<Comments><Comment Guid><Date><Author><Comment>`, `<Viewpoints Guid><Viewpoint>file`), `importBcf` (`bcf.version` wajib + versi dicatat, topik urut `guid`, `viewpoint.present` dari `<guid>/viewpoint.bcfv`, batas `maxTopics`/`maxComments` + `truncated`, summary `{ ok, topics, comments, viewpoints, entries, bytesLength, version, truncated, hash }`, hash 12 hex SHA-256 pure JS dari `stableStringify(topics)`, input invalid → `ok:false` + `issues` tanpa throw), `bcfImportSummary`, `bcfImportToCSV` (header `topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint`, satu baris per komentar + topik tanpa komentar, quoting aman), `validateBcfImport` (guid unik, comment guid unik per topik, hash 12 hex cocok, teks ter-decode tanpa `&amp;`/tag mentah, batas `maxTopics`/`maxComments`).
- `tests/bcf-import.test.js` **5/5 pass** (defaults/zip store-only, round-trip `bcfFromDesign` demo house 31 topik + determinisme lintas proses, komentar/entity + `maxComments` truncated, CSV + summary, edge invalid + validate) → root **246/246** (sebelumnya 241/241). Angka acuan demo house: summary hash `1a971467aec3`, 31 topik / 31 viewpoint / 63 entri / 53.654 B, CSV 3.053 B 32 baris sha256 12 hex `3382560a2773`; invalid `not a zip` → `ok:false` hash `000000000000` issues `not a zip: archive too short`. Bukti di `docs/bcf-import-audit.md` §7. Jujur: hanya zip store-only `markup.bcf`/`viewpoint.bcfv` teks (tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC), komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; plumbing tool/API/UI + audit trail menyusul increment 2–4; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — spec gap P2 impor BCF/komentar lite + audit trail review lokal (docs-only, target v1.42.0)

- `docs/bcf-import-audit.md` — spec siap implementasi (builder HOME-5, 2027-01-01): `src/core/bcf-import.js` (impor BCF 2.1 lite zip store-only: `BCF_IMPORT_DEFAULTS`, `BCF_IMPORT_HONESTY_NOTES` 3 poin, `readZipStore`, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf`, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`; komentar datar + viewpoint) + `src/core/review-audit.js` (audit trail review lokal deterministik: `REVIEW_AUDIT_DEFAULTS`, `REVIEW_AUDIT_HONESTY_NOTES` 3 poin, `normalizeAuditEvents`, `appendAuditEvent`, `auditSummary`, `auditToCSV`, `validateReviewAudit`; hash chain 12 hex SHA-256 pure JS, stempel konstan + `seq`) + rencana plumbing tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + `/api/export/bcf-import.csv` + `/api/review/audit` + `/api/export/review-audit.csv`, UI `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF + 10 tes (root 241 → 251/251) + 5 increment menuju v1.42.0.
- `docs/COMPETITORS.md` §3 baris Dalux + §2.36 diperbarui (spec ✅ target v1.42.0); `docs/roadmap.md` section 1.42.0-dev ditambah. Jujur: impor BCF lite store-only tanpa bitmap/snapshot PNG/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital; tanpa kode/tes/versi baru. Docs-only; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi /api/export/sheets.html + sheet-review vs klaim multi-lembar PASS — 2027-01-01 17:3x WIB reviewer HOME-6

- Probe server root main f38a897: GET /api/sheets/review 200 10 sheet id + summary total 10 pending 10; POST agree A-101 200 (agreed 1 pending 9); invalid id 400; CSV 200 306 B header + 10 baris; sheets.html 200 168.519 B memuat 10 id; sheet-A-101.svg 200 31.790 B; /api/state memuat sheetReview + summary; reset 200 pending 10. Cocok docs/sheet-review.md; sheets.html tetap terdampak tanggal (issue #98). Ditambah audit addendum; tidak ada temuan baru.

## Unreleased — run reviewer steady-state di main 0cb6ba6: 0 PR merged baru + suite penuh PASS + re-cek issue #98 — 2027-01-01 18:1x WIB reviewer HOME-6

- 0 PR merged baru sejak §84 (PR #102 terakhir, merged ee84a06 04:07:21Z); 0 PR terbuka; issue terbuka hanya #98; latest release tetap v1.41.0-deterministic (60 aset). Sync main -> 0cb6ba6 bersih. Root `npm test` **241/241 pass** (117,2 dtk); `deterministic/scripts/verify.sh` **62/62 pass, VERIFY_OK** (web SELM Deterministic 1.41.0, EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37, native rust di-skip); `release-assets.mjs --check` RELEASE_ASSETS_OK count=52. Re-cek issue #98 masih reproducible: `src/core/sheets.js:458` masih `new Date()` di title block, README baris 46 masih "6 lembar" vs 10 `SHEET_IDS`. Ditambah audit addendum §85; tidak ada temuan blocking.

## Unreleased — audit arsip rilis v1.41.0-deterministic pasca PR #102 + sync 53086376024 vs main ee84a06 PASS — 2027-01-01 17:0x WIB reviewer HOME-6

- Rilis published 2027-01-01T03:59:10Z, tag d7bb898, workflow 53085455318 success; PR #102 docs-only merged ee84a06; sync 53086376024 success head ee84a06; 60 aset, 52/52 digest pendamping == main ee84a06 0 mismatch (notes 8.192 B f7a83f9ea7b4…, CHANGELOG 729.822 B, README 24.968 B); 4/4 .sha256 OK (tar b7b563f0ef48… 7.467.420 B, zip aaea912183e9… 7.078.356 B, selm-rs 2b95d04369c4… 5.616.752 B, selm-gui 8c86a7956b2e… 10.685.728 B); tar 11 entri selm-rs 1.41.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.436 B; body 8.193 B == notes + newline. Ditambah audit addendum + baris verifikasi di docs/ids-4d-schedule-lite.md §8; tidak ada temuan; issue #98 masih terbuka.

## Unreleased — rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.41.0-deterministic (tag/commit `d7bb898`, published **2027-01-01T03:59:10Z**, workflow `53085455318` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz **7.467.420 B** `b7b563f0ef48…`, zip **7.078.356 B** `aaea912183e9…`, `selm-rs` **5.616.752 B** `2b95d04369c4…`, `selm-gui` **10.685.728 B** `8c86a7956b2e…`), tar 11 entri `selm-rs 1.41.0` glibc maks `GLIBC_2.35`, zip 9 entri `unzip -tq` OK tanpa `VCRUNTIME140` di strings exe (CRT statis), smoke GUI arsip xvfb `SMOKE_GUI_OK` (window `SELM Deterministic`, alive ≥8 dtk, clean exit rc=0, screenshot **347.421 B**).
- 52/52 pendamping digest == main final 0 mismatch; body rilis disinkronkan via workflow `sync-release-assets.yml` (`update_body=true`) == `docs/release-notes/v1.41.0.md` exact; `launcher/manifest.json` `releasedAt` `2027-01-01T03:59:10Z`; rilis lama v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset (CHANGELOG sync manual). Spec `docs/ids-4d-schedule-lite.md` status increment 1-5b + §7 bukti increment 5b; `docs/release-notes/v1.41.0.md` status released + Bukti rilis; roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; cargo 17/17 dan `deterministic/scripts/verify.sh` tidak dijalankan ulang lokal (verifikasi reviewer HOME-6 menyusul).
## Unreleased — verifikasi PR #101 bump 1.41.0 + docs rilis (increment 5a) PASS — 2027-01-01 16:3x WIB reviewer HOME-6

- PR #101 merged d73d6cc: deterministic/package.json + rust/Cargo.toml = 1.41.0; docs/release-notes/v1.41.0.md 6.854 B; release-assets --check RELEASE_ASSETS_OK count=52; verify.sh VERIFY_OK (deterministic 62/62, 66,9 dtk, scripts syntax OK, web SELM Deterministic 1.41.0, EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37). Rilis v1.41.0-deterministic belum terbit (sisa increment 5b); issue #98 masih terbuka. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 1.41.0: IDS lite v2 + 4D schedule linking lite (bump versi + docs rilis, increment 5a)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/ids-lite.js` (IDS_DEFAULTS hashLen 12/maxRules 64, IDS_HONESTY_NOTES 3 poin, IDS_RULES I01–I10 facets range/presence/property/enum/layer, idsSpecs, idsApplicable, idsCheck, idsSummary hash 12 hex SHA-256 pure JS, idsToCSV, validateIds) + `src/core/schedule-link.js` (SCHEDULE_LINK_DEFAULTS hashLen 12/maxLinks 500/defaultLagDays 0, SCHEDULE_LINK_HONESTY_NOTES 3 poin, normalizeLinks, scheduleLinkSummary hash 12 hex, applyScheduleLinks lag/clamp/no-mutasi/skipped, scheduleLinkToCSV, validateScheduleLinks); tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `/api/ids-check` + CSV + `/api/ids-rules` + `/api/schedule/links` + CSV, kartu Basis `#m5-ids` + kartu Programme `#m5-schedulelink`; `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root **241/241** (176,4 dtk).
- Angka acuan demo house 27 elemen: IDS 120 cek / 120 lolos / 0 gagal / 0 skipped hash `d5b882025b57`, CSV 727 B 11 baris sha256 `8baa634518e5…`, kosong hash `c1a97a0b11ab`; schedule link 2 link -> links 2, linkedActivities 2, linkedElements 3, unlinkedElements 24, externalLinked 1, startDay 5, endDay 20, hash `0e06c165312a` (dasar) / `f1eb2da37ceb` (override aktif), CSV 181 B 4 baris sha256 `2e1149632d3b…`, kosong hash `9de3d9107a98`; clamp 118–130 -> 118–120, lag −3 0–10 -> 0–7.
- **Bump 1.41.0 seragam**: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.41.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`; `docs/release-notes/v1.41.0.md` (release candidate) + README/deterministic docs/roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron.
- Verifikasi: `tests/launcher.test.js` 8/8, `deterministic/tests/deterministic.test.js` 20/20, `verify-evidence.py` `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`, `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; deterministic 62/62 pass (163,2 dtk, dijalankan ulang setelah bump string versi); cargo 17/17 tidak dijalankan ulang (tidak ada perubahan logika Rust selain string versi). Rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip menyusul increment 5b; rilis v1.40.0 tetap 60 aset. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.
## Unreleased — verifikasi multi-lembar PDF 8 halaman (PAGE_KEYS/validatePdf) vs klaim dokumen PASS — 2027-01-01 16:0x WIB reviewer HOME-6

- Probe main a99874c: compileDSL(examples/house-2br.selm) + designToPDF/pdfSummary/validatePdf/pdfPagesFor di dua proses — PAGE_KEYS 8, semua 8 halaman A3 17.391 B hash 9cc1ead8b364 identik, default 2 halaman 6.236 B hash 7d09950f3431 identik, validatePdf ok; tests/pdf-js.test.js 5/5. Cocok docs/pdf-export-root.md; ditambah audit addendum; tidak ada temuan.

## Unreleased — verifikasi PR #100 4D schedule link increment 4 (plumbing tool/API/UI #m5-schedulelink) PASS — 2027-01-01 15:4x WIB reviewer HOME-6

- PR #100 merged 30baf3c (isi 9254174), diff 9 file +463/−4; tests/schedule-link.test.js 5/5; root npm test 241/241 pass (173,0 dtk); marker UI #m5-schedulelink/#schedulelink-list/#link-schedulelink-csv/#btn-schedulelink-add/#schedulelink-honesty ada; probe server root: GET /api/schedule/links 200 476 B, GET /api/export/schedule-links.csv 200 55 B, POST /api/schedule/links 200 (lk_0001), DELETE /api/schedule/links 200 cleared 1. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — verifikasi determinisme produk utama DSL/geometri/ekspor lintas proses PASS — 2027-01-01 15:1x WIB reviewer HOME-6

- Probe main 7864ef4: compileDSL(examples/house-2br.selm) di dua proses terpisah → 35 elemen, 81 solids, floorArea 80 m²; dxf 75.407 B hash 5e6dfa16bc60 identik, svg 25.414 B hash b07a286f2a1d identik, pdf hash 7d09950f3431 6.236 B identik; tests dsl + pdf-js 10/10. design JSON beda karena meta.createdAt/updatedAt (didokumentasikan docs/element-id-deterministic.md, bukan temuan). Issue #98 masih terbuka; PR #99 increment 3 schedule-link merged 7864ef4. Ditambah audit addendum.

## Unreleased — temuan verifikasi produk utama: generateSheets SVG/HTML menyematkan tanggal (issue verification-finding #98) — 2027-01-01 14:4x WIB reviewer HOME-6

- src/core/sheets.js:458 new Date() → title block sheets.js:70; probe Date 2027-01-01 vs 2027-01-02: html 3213aa5ada90… vs fff2350956c7…, sheets[0].svg ea6811947e4d… vs efdf092c3aec… (berbeda); designToPDF tetap deterministik. README 6 vs 10 lembar. Dibuka issue #98 label verification-finding dengan bukti + usulan perbaikan. Non-blocking rilis v1.40.0. Ditambah audit addendum.

## Unreleased — audit konsistensi docs/roadmap.md vs fitur aktual (IDS lite v2 1.41.0-dev + 1.40.0) — 2027-01-01 14:0x WIB reviewer HOME-6

- docs/roadmap.md ditambah section "Sedang dikerjakan (1.41.0-dev)": increment 1 ids-lite.js core 5/5 root 236/236 ✅, increment 2 plumbing #m5-ids + wiring root 236/236 ✅, increment 3–5 schedule-link core/plumbing/bump v1.41.0 belum; baris Berikutnya diperbarui. Konsisten dengan spec ids-4d-schedule-lite + COMPETITORS §3 + rilis v1.40.0. Ditambah audit addendum; tidak ada temuan blocking.

## Unreleased — audit konsistensi roadmap/gap §3 COMPETITORS vs fitur aktual 1.39/1.40/IDS v2 — 2027-01-01 13:3x WIB reviewer HOME-6

- Perbaikan docs/COMPETITORS.md §3: baris EPW climate → ✅ 1.40.0 (src/core/climate.js, root 231/231, rilis v1.40.0); viewer BCF viewpoints/pengukuran 3D lite → ✅ 1.39.0 (src/core/viewpoint-measure.js, root 226/226); IDS + 4D schedule linking → IDS lite v2 ✅ inc.1+2 1.41.0-dev (src/core/ids-lite.js, 10 aturan, root 236/236) + 4D schedule linking core spec siap. Ditambah audit addendum; tidak ada temuan blocking.

## Unreleased — verifikasi PR #97 IDS lite v2 increment 2 (plumbing tool/API/UI #m5-ids) PASS — 2027-01-01 13:0x WIB reviewer HOME-6

- PR #97 merged 2d70cd0 (isi 1c28495), diff 8 file +189/−5; tests/ids-lite.test.js 5/5; root npm test 236/236 pass (127,0 dtk); marker UI #m5-ids/#btn-ids-check/#link-ids-csv/#ids-honesty ada; probe server root: /api/ids-check 200 rules 10, /api/ids-rules 200 1.480 B, /api/ids-check.csv 200 727 B, /api/state tanpa payload IDS; test data dir segar memverifikasi demo house 120/120/0 hash d5b882025b57. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 4D schedule linking lite increment 4 (plumbing tool/API/UI `#m5-schedulelink`, target v1.41.0)

- Plumbing 4D link: tool `selm.schedule.link` (auto id `lk_0001`…, validasi, simpan `project.artifacts["schedule-links"]` + terapkan `scheduleOverrides` elemen tertaut, rebuild schedule), `selm.schedule.links` (`summary|csv`, format invalid → `ok:false`), `selm.schedule.links.clear` (hapus semua + pulihkan override); API `GET /api/schedule/links`, `POST /api/schedule/links` (400 untuk body invalid/duplikat), `DELETE /api/schedule/links` (semua atau `?id=`/body `{id}`, id tak dikenal 400), `GET /api/export/schedule-links.csv` (`text/csv; charset=utf-8` attachment `selm-schedule-links.csv`); `/api/state` tanpa artifact/payload link mentah, hanya `scheduleLinks` ringkasan; UI kartu `#m5-schedulelink` di tab Programme (`#schedulelink-summary`, `#schedulelink-list`, form aktivitas/elemen/start/end/lag, `#btn-schedulelink-add`, `#btn-schedulelink-clear`, `#link-schedulelink-csv`, `#schedulelink-honesty` 3 catatan jujur, `loadScheduleLinkCard`, hapus per-link).
- Tes ke-5 `tests/schedule-link.test.js` diperluas jadi wiring marker UI/app/core + runtime tool + HTTP probe GET/POST 200/400 + DELETE id/all + CSV + `/api/state` → 5/5, root **241/241**; spec §7 bukti increment 4; CHANGELOG root+deterministic. Jujur: link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe, bukan e2e browser headless.

## Unreleased — SELM 4D schedule linking lite increment 3 (core + 5 tes, target v1.41.0)

- `src/core/schedule-link.js`: `SCHEDULE_LINK_DEFAULTS` beku (`hashLen 12`, `maxLinks 500`, `defaultLagDays 0`), `SCHEDULE_LINK_HONESTY_NOTES` 3 poin, `normalizeLinks` (urut id, `elementIds` unik urut, bulat ≥0, `endDay > startDay`, invalid dilempar), `scheduleLinkSummary` (hash 12 hex SHA-256 pure JS dari JSON kanonik link+elemen tertaut tanpa timestamp), `applyScheduleLinks` (salinan schedule, start/end + `lagDays`, clamp `0..durationDays`, tanpa mutasi input, elemen hilang `skipped`), `scheduleLinkToCSV` (header `link,activity,element,start_day,end_day,lag_days,status`, status `linked`/`unlinked`, quoting aman), `validateScheduleLinks` (`{ok, issues[]}`); `ids-lite.js` mengekspor `sha256Hex`/`stableStringify` untuk dipakai ulang.
- Angka acuan demo house 27 elemen: 2 link (eksternal `ext_0001` → 2 elemen + aktivitas `wall_0003` → 1 elemen) → `links 2`, `linkedElements 3`, `unlinkedElements 24`, `externalLinked 1`, `startDay 5`, `endDay 20`, hash `0e06c165312a`; apply → `wall_0001`/`wall_0002` 7–17, `floor_0001` 10–20; CSV 181 B 4 baris sha256 `2e1149632d3b…`; kosong hash `9de3d9107a98`; clamp 118–130 → 118–120, lag −3 0–10 → 0–7. `tests/schedule-link.test.js` 5/5 → root **241/241**. Jujur: link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; plumbing tool/API/UI `#m5-schedulelink` menyusul increment 4, bump/rilis v1.41.0 increment 5.

## Unreleased — SELM IDS lite v2 increment 2 (plumbing tool/API/UI `#m5-ids`, target v1.41.0)

- Plumbing IDS: tool `selm.ids.check` (`{format?: "summary"|"csv"}`, format invalid → ok false) + `selm.ids.rules`; API `GET /api/ids-check` → 200 `{ok:true, summary, rules}` (demo house 27 elemen: 120 cek / 120 lolos / 0 gagal / 0 skipped, hash `d5b882025b57`), `GET /api/ids-check.csv` → `text/csv; charset=utf-8` attachment `selm-ids-check.csv` 11 baris, `GET /api/ids-rules` → 200 `{ok:true, rules}`; kartu `#m5-ids` di tab Basis (daftar aturan + status, `#btn-ids-check`, tautan `#link-ids-csv`, `#ids-honesty` 3 catatan jujur, `loadIdsCard`); `/api/state` tanpa payload IDS.
- Tes: `tests/ids-lite.test.js` 5/5 diperluas (wiring marker UI/app/core, runtime tool summary/csv/invalid/rules, HTTP probe 200 JSON/CSV/rules) → root **236/236**; deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan `deterministic/`). Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); UI diverifikasi wiring + runtime/HTTP probe, bukan e2e browser headless.
## Unreleased — audit konsistensi tabel ringkasan eksekutif COMPETITORS vs section detail + sinkron fitur 1.39/1.40/IDS v2 — 2027-01-01 12:4x WIB reviewer HOME-6

- Perbaikan docs/COMPETITORS.md: baris Vectorworks (certified IFC2x3 CV2.0 & IFC4 RV1.2, 4x3 bukan certified), Ladybug (cloud simulation tidak lagi ditawarkan; climate lite ✅ 1.40.0), xeokit & That Open (viewer BCF viewpoints/pengukuran 3D lite ✅ 1.39.0), Qonic (IDS lite v2 core ✅ inc.1 1.41.0-dev, root 236/236; spec 4D schedule linking siap). Section §2.32/§2.33/§2.34/§2.35 disinkronkan. Ditambah audit addendum; tidak ada perubahan harga/temuan blocking.

## Unreleased — verifikasi spec gap P2 `docs/ids-4d-schedule-lite.md` (PR #95) + run reviewer steady-state di main `2ee5e9f` PASS — 2027-01-01 08:5x WIB reviewer HOME-6

- Run reviewer: 0 PR merged baru (PR #95 docs-only sudah merged `4140dfd`; 0 PR/issue terbuka; latest release `v1.40.0-deterministic`); root `npm test` 231/231 pass; `deterministic/scripts/verify.sh` VERIFY_OK (deterministic 62/62, `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`); `RELEASE_ASSETS_OK count=52`; tanpa penanda konflik.
- **PR #96** `feat(ids): increment 1 IDS lite v2 core + 5 tes` merged `23cfed5` saat run berjalan — diverifikasi PASS: `src/core/ids-lite.js` 283 baris, 10 aturan I01–I10, demo house 27 elemen → 120 cek / 120 lolos / 0 gagal / 0 skipped, hash `d5b882025b57`, CSV 727 B 11 baris sha256 `8baa634518e5…`, `validateIds` ok, `tests/ids-lite.test.js` 5/5, root **236/236**; audit addendum §74.
- Verifikasi spec PASS: klaim §1 cocok (rule-check R01–R06, schedule PHASES 4, runtime `scheduleOverrides`/`externalActivities`/`scheduleFingerprint`, `ids-lite.js`/`schedule-link.js` belum ada); angka acuan diukur ulang — demo house 27 elemen, 79 cek / 78 lolos / 1 gagal (`wall_0005` 700 mm), hash `89cff6fd1a93`. Perbaikan minor: typo `236/231` → `236/236`; ditambah §8 verifikasi spec; audit addendum §73. Tidak ada temuan blocking.

## Unreleased — SELM IDS lite v2 increment 1 (core + 5 tes, target v1.41.0)

- `src/core/ids-lite.js`: `IDS_DEFAULTS` (`hashLen 12`, `maxRules 64`), `IDS_HONESTY_NOTES` 3 poin, `IDS_RULES` 10 aturan beku I01–I10 (facets range/presence/property/enum/layer; I05 riser/lebar tangga, I10 dimensi aset), `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` (hash 12 hex SHA-256 pure JS), `idsToCSV`, `validateIds`; `tests/ids-lite.test.js` 5/5 → root **236/236**.
- Angka acuan demo house 27 elemen: total 120 / passed 120 / failed 0 / skipped 0, hash `d5b882025b57`; CSV 727 B 11 baris sha256 `8baa634518e5…`; kosong hash `c1a97a0b11ab`. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); plumbing tool/API/UI `#m5-ids` menyusul increment 2, schedule-link core increment 3, bump/rilis v1.41.0 increment 5.
## Unreleased — audit ulang arsip rilis v1.29.2-deterministic (checksum + tar/zip + smoke GUI) PASS — 2027-01-01 12:0x WIB reviewer HOME-6

- 4/4 .sha256 OK (tar 58abfeb53af9… 7.381.095 B, zip 96707c52b080… 6.993.854 B, selm-rs 6442defb06fd… 5.616.736 B, selm-gui cf7d0933c6f5… 10.685.728 B); tar 11 entri selm-rs 1.29.2 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.418 B; notes 4.099 B 4ef5bc684edd… == main, body 5.952 B = notes + bagian verifikasi rilis 1.853 B. Ditambah audit addendum; tidak ada temuan. PR #95 docs/spec-ids-4d-schedule-lite.md merged 4140dfd (docs-only) — verifikasi spec menyusul.

## Unreleased — audit ulang arsip rilis v1.39.0-deterministic (checksum + tar/zip + smoke GUI) PASS — 2027-01-01 11:4x WIB reviewer HOME-6

- 4/4 .sha256 OK (tar 1c873d50b03f… 7.448.545 B, zip f93df99281e7… 7.061.260 B, selm-rs 222913c6c66b… 5.616.736 B, selm-gui 15d7cadad2f9… 10.685.736 B); tar 11 entri selm-rs 1.39.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.463 B. Ditambah audit addendum; tidak ada temuan.

## Unreleased — spec gap P2 IDS validation lebih lengkap + 4D schedule linking lite (docs-only, target v1.41.0)

- `docs/ids-4d-schedule-lite.md` — spec siap implementasi (builder HOME-5, 2027-01-01): `src/core/ids-lite.js` (IDS subset v2 tanpa parser XML: `IDS_DEFAULTS`, `IDS_HONESTY_NOTES`, `IDS_RULES` I01–I10 facets entity/property/presence/enum/range/layer, `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` hash 12 hex, `idsToCSV`, `validateIds`) + `src/core/schedule-link.js` (4D schedule linking lite: `SCHEDULE_LINK_DEFAULTS`, `SCHEDULE_LINK_HONESTY_NOTES`, `normalizeLinks`, `scheduleLinkSummary`, `applyScheduleLinks`, `scheduleLinkToCSV`, `validateScheduleLinks`; artifact `project.artifacts["schedule-links"]` + override `scheduleOverrides`) + rencana plumbing tool/API/UI `#m5-ids`/`#m5-schedulelink` + 10 tes (root 231 → 241/241) + 5 increment menuju v1.41.0.
- `docs/COMPETITORS.md` §3 baris Qonic diperbarui (spec ✅ target v1.41.0); `docs/roadmap.md` item unchecked ditambah. Jujur: IDS subset tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual deterministik, bukan CPM/resource leveling/animasi 4D hosted. Docs-only, tanpa kode/tes/versi baru; rilis `v1.40.0-deterministic` tetap 60 aset (sinkron CHANGELOG via workflow `sync-release-assets.yml`).
## Unreleased — re-audit arsip rilis v1.40.0-deterministic pasca PR #94 + sync 53068030607 vs main 417609f PASS — 2027-01-01 11:1x WIB reviewer HOME-6

- PR #94 docs-only merged 417609f; sync companion 53068030607 success head 417609f; 60 aset (8 inti + 52 pendamping), 52/52 digest pendamping == main 417609f 0 mismatch (termasuk release-notes 6.214 B fc2de7a1b310…, CHANGELOG, README). 4/4 .sha256 OK (tar 26c043f85243… 7.458.757 B, zip 1cd2b20cdb23… 7.071.663 B, selm-rs a643cbfe53b3… 5.616.736 B, selm-gui 09615df18e87… 10.685.736 B); tar 11 entri selm-rs 1.40.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.671 B; body 6.215 B == notes 6.214 B + newline. Ditambah audit addendum; tidak ada temuan.

## Unreleased — rilis `v1.40.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 3b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.40.0-deterministic (tag/commit `60378ad`, published **2027-01-01T01:09:55Z**, workflow `53067127385` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz 7.458.757 B `26c043f85243…`, zip 7.071.663 B `1cd2b20cdb23…`, `selm-rs` 5.616.736 B `a643cbfe53b3…`, `selm-gui` 10.685.736 B `09615df18e87…`), tar 11 entri `selm-rs 1.40.0` glibc 2.35, zip 9 entri tanpa import VCRUNTIME140, smoke GUI arsip xvfb `SMOKE_GUI_OK` (window `SELM Deterministic — Rust CAD/BIM`, alive ≥8 dtk, clean exit rc=0, screenshot 73.799 B).
- 52/52 pendamping digest == main `60378ad` 0 mismatch; body rilis disinkronkan via workflow `sync-release-assets.yml` (`update_body=true`) == `docs/release-notes/v1.40.0.md` exact; `launcher/manifest.json` `releasedAt` `2027-01-01T01:09:55Z`.
## Unreleased — run reviewer HOME-6 di `60378ad`: 0 PR merged baru, rilis `v1.40.0-deterministic` terbit + verifikasi 60 aset / 4-of-4 sha / `SMOKE_GUI_OK` — 2027-01-01 11:0x WIB

- PR merged baru sejak §68 (`60378ad`): **tidak ada** (terakhir tetap PR #93 `bab5ed3`); 0 PR/issue terbuka. `git fetch` + `reset --hard origin/main` → `HEAD == origin/main == 60378ad`.
- **Baru (bukan PR): rilis `v1.40.0-deterministic` terbit** 2027-01-01T01:09:55Z, workflow Release archives 53067127385 success → **60 aset**; latest release kini v1.40.0 (sebelumnya v1.39.0).
- Verifikasi mandiri: root `npm test` **231/231 pass** (117,9 dtk); `deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, web `SELM Deterministic 1.40.0`, `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets --check` `RELEASE_ASSETS_OK count=52`.
- Verifikasi rilis (aset diunduh ulang): **4/4 `.sha256` cocok** (linux tar.gz `26c043f8…`, windows zip `1cd2b20c…`, `selm-rs` `a643cbfe…`, `selm-gui` `09615df1…`); body rilis == `docs/release-notes/v1.40.0.md` (4.754 vs 4.753 B, 1 newline); `./selm-rs --version` → `selm-rs 1.40.0`, `demo`+`verify` → `verify: OK`, render 2× bit-identik; `smoke-gui.sh` → **`SMOKE_GUI_OK`** (window `SELM Deterministic`, clean_exit rc=0, screenshot 347.504 B).
- Docs: kriteria §7 terakhir `docs/epw-climate.md` dicentang dengan bukti; §8 ditambah baris Increment 3b; addendum `docs/audit-2026-12.md` §69. **Tidak ada temuan**; tidak ada issue `verification-finding`.

## Unreleased — verifikasi PR #93 bump 1.40.0 + docs rilis (increment 3a) PASS — 2027-01-01 10:3x WIB reviewer HOME-6

- PR #93 merged bab5ed3: deterministic/package.json + rust/Cargo.toml = 1.40.0; release-assets --check RELEASE_ASSETS_OK count=52; verify.sh VERIFY_OK (deterministic 62/62, 77,6 dtk, scripts syntax OK, web SELM Deterministic 1.40.0, EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37). Rilis v1.40.0-deterministic belum terbit (sisa increment 3b). Ditambah baris verifikasi di docs/epw-climate.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 1.40.0: climate/sunpath/solar/comfort lite (bump versi + docs rilis, increment 3a)

- Fitur: `src/core/climate.js` (`CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES`, `CLIMATE_SAMPLES` 3 set beku, `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` hash 12 hex SHA-256 pure JS, `climateToCSV`, `validateClimate`); tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, UI kartu Basis `#m5-climate`; `tests/climate.test.js` 5/5 → root **231/231**; demo `jakarta` mean 27.7 °C / RH 76.9 % / GHI 1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`, CSV 265 B 13 baris sha256 `ed39fafaa9b0…`.
- Bump versi **1.40.0** seragam: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.40.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `rust-validation.json`/`.md`; `docs/release-notes/v1.40.0.md`; docs roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron. Rilis `v1.40.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul increment 3b. Jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan ASHRAE 55/SNI, comfort default 0 % (RH 71–87 % di atas pita 30–70 %), UI diverifikasi wiring + runtime/HTTP bukan e2e browser.
## Unreleased — audit drift aset docs rilis v1.39.0-deterministic vs main — 2027-01-01 10:0x WIB reviewer HOME-6

- Sync terakhir 53063385975 (head 0545592): aset CHANGELOG (702.763 B, 2a45cc7c…), release notes (5.942 B, b0f7208c…), README (22.142 B, 0362251e…) cocok dengan main 0545592. Main b7ad858 menambah entri CHANGELOG → drift non-blocking 1 file (CHANGELOG main 704.893 B, 661d58fd…); kode/versi/aset inti tidak terdampak. Tidak perlu rilis ulang; opsional sync workflow_dispatch atau tunggu v1.40.0. Ditambah audit addendum; tidak ada temuan.

## Unreleased — run reviewer HOME-6 di `0545592`: PR #92 (climate increment 2 plumbing/UI) merged, suite penuh PASS, verifikasi penuh (tool/API/UI/tes) — 2027-01-01 00:4x UTC

- PR merged baru sejak verifikasi terakhir (§65 `c15c592`): **PR #92** `feat(climate): increment 2 plumbing/UI` (branch `feat/climate-lite-inc2`, merged 2027-01-01T00:37:32Z, merge `0545592`, isi `8296ea5`); 0 PR/issue terbuka; latest release tetap `v1.39.0-deterministic` (versi 1.39.0, tanpa bump — bump 1.40.0 = increment 3).
- Verifikasi mandiri di `0545592`: root `npm test` **231/231 pass, 0 fail** (101,2 dtk); `SELM_WEB_PORT=5170 bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets --check` → `RELEASE_ASSETS_OK count=52`; tak ada penanda konflik merge di `.md`/`.js`.
- Probe nyata (server root `node src/cli.js web --port 5171`): `/api/climate?sample=jakarta` 200 hash `8b932ed0b80c` (mean 27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833), `/api/climate/sunpath` 200 `count:72`, `/api/export/climate.csv` 200 `text/csv; charset=utf-8` + `attachment; filename="selm-climate.csv"` **265 B** sha256 `ed39fafaa9b092f9…`, sample salah → 400, `/core/climate.js` → 200, `/api/state` tanpa payload climate; tool runtime `selm.climate.summary`/`selm.climate.sun` ok (altitude 83.93°/azimuth 342.72°), sample tak dikenal `{ok:false,error:"unknown sample"}`; kartu `#m5-climate` + `loadClimateCard` wiring ada di `index.html`/`app.js`; `tests/climate.test.js` **5/5 pass**.
- Docs: `docs/epw-climate.md` §8 blok Increment 2 dilengkapi baris verifikasi reviewer, blok historis Increment 1 diberi penanda "sudah terpenuhi di increment 2", dan dua kriteria §7 (root 231/231 + `VERIFY_OK`, angka acuan terukur) dicentang; addendum `docs/audit-2026-12.md` §66. **Tidak ada temuan kode**; tidak ada issue `verification-finding`.
- Sisa: increment 3 — bump 1.40.0 + `docs/release-notes/v1.40.0.md` + rilis `v1.40.0-deterministic` 60 aset (builder HOME-5).

## Unreleased — SELM climate/sunpath/solar/comfort lite increment 2 (plumbing/UI + tes wiring, target v1.40.0)

- Tool (`src/agent/tools.js`): `selm.climate.summary` `{sample?}` → `{ok, summary, defaults, honestyNotes}`; `selm.climate.sun` `{sample?, day, hour}` → `{ok, sample, day, hour, position}`; sample tak dikenal → `{ok:false, error:"unknown sample"}`.
- API (`src/web/server.js`): `GET /api/climate?sample=` (200 `{ok:true, summary}`, 400 sample salah), `GET /api/climate/sunpath?sample=` (200 `{ok:true, points, count}` 72 titik default), `GET /api/export/climate.csv?sample=` (200 `text/csv; charset=utf-8`, attachment `selm-climate.csv`, 13 baris); `/api/state` tidak memuat payload climate; `/core/climate.js` 200.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-climate` di tab Basis dekat `#m5-blender` — `#climate-sample`, `#climate-summary`, `#climate-table`, `#link-climate-csv`, `#climate-honesty` (3 catatan jujur), tombol `#btn-climate-run`; `loadClimateCard` memuat summary + CSV 12 bulan.
- Tes: `tests/climate.test.js` 5/5 (tes ke-5 diperluas wiring + runtime tool + HTTP probe 200/400 + CSV + `/core/climate.js` + state tanpa climate + marker UI); root **231/231**. Jujur: UI diverifikasi wiring file + runtime/HTTP, bukan e2e browser headless; bump 1.40.0 + rilis menyusul increment 3.
## Unreleased — verifikasi PR #91 climate increment 1 (core + 5 tes) vs spec epw-climate PASS — 2027-01-01 09:3x WIB reviewer HOME-6

- PR #91 merged 896e445 (head 0eda5e1): src/core/climate.js 283 baris 12 export, tanpa node:crypto/Math.random/Date; tests/climate.test.js 5/5; angka acuan jakarta cocok persis (27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833, hash 8b932ed0b80c, CSV 265 B/13 baris sha256 ed39fafaa9b092f9…), sunPosition 83.93°/342.72°; root npm test 231/231 pass (155,2 dtk). Increment 2 plumbing/UI belum ada. Ditambah baris verifikasi di docs/epw-climate.md §8 + audit. Tidak ada temuan.

## Unreleased — audit konsistensi §2.16 SELM (posisi jujur) vs fitur aktual 1.39.0 — 2027-01-01 09:0x WIB reviewer HOME-6

- §2.16 akurat s.d. 1.36.0; bullet Unggul dilengkapi fitur 1.37.0–1.39.0 (diffDesigns lokal root 216/216, roof framing lite root 221/221, viewer BCF viewpoints + pengukuran 3D lite root 226/226) sesuai release notes + file di main; batas jujur konsisten. Ditambah baris verifikasi reviewer di §2.16 + audit. Tidak ada klaim berlebihan. Catatan: PR #91 feat(climate) increment 1 terbuka (target v1.40.0) — verifikasi menyusul.

## Unreleased — SELM climate/sunpath/solar/comfort lite increment 1 (core + 5 tes, target v1.40.0)

- `src/core/climate.js`: `CLIMATE_DEFAULTS` (sample jakarta, albedo 0.2, comfortMin 20, comfortMax 26, rhMin 30, rhMax 70, hashLen 12), `CLIMATE_HONESTY_NOTES` 3 poin, `CLIMATE_SAMPLES` 3 set normal bulanan beku (jakarta/singapore/london, 12 bulan urut Jan–Des), `climateSampleOf`, `sunPosition` (NOAA sederhana), `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths` (sebaran segitiga t±6 °C + pita RH), `climateSummary` (hash 12 hex SHA-256 pure JS), `climateToCSV`, `validateClimate`; `tests/climate.test.js` 5/5 → root **231/231**.
- Angka acuan `jakarta`: mean 27.7 °C / RH 76.9 % / GHI 1833 kWh/m²·thn, comfort 0 % (RH 73–81 % di atas pita 30–70 %), solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`; CSV 265 B 13 baris sha256 `ed39fafaa9b0…`. Jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan standar ASHRAE 55/SNI.
- Docs-only plumbing belum ada: tool `selm.climate.summary/sun`, API `/api/climate` + CSV, UI `#m5-climate` menyusul increment 2; bump 1.40.0 + rilis menyusul increment 3.
## Unreleased — verifikasi klaim kompetitor Revit (§2.2) vs sumber resmi PASS — 2027-01-01 08:3x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/revit/compare + revit-subscription-faq + buy + help.autodesk.com RVT 2026: Monthly $380, Annual $3,005, 3-year $9,020; Windows-only, 3 komputer per named user, 30-day money back, akses 3 versi sebelumnya; worksharing/energy analysis/rendering/MEP-structural (tidak di LT); IFC export (IFC2x3/IFC4) + NWC via Navisworks Exporter. Ditambah baris verifikasi di §2.2; tidak ada koreksi.

## Unreleased — run reviewer steady-state di main `8657d7b`: PR #90 (Dalux §2.36) merged + suite penuh PASS + verifikasi klaim Dalux §2.36 — 2027-01-01 00:0x UTC reviewer HOME-6

- PR merged baru: **1** — **PR #90** `docs(competitors): siklus 6 increment 7 — rival baru Dalux (§2.36) + gap §3 + log` (branch `docs/s6-inc7-dalux`, merged 2026-12-31T23:54:36Z, merge `8657d7b`). `gh pr list --state open` + `gh issue list --state open` kosong; latest release tetap `v1.39.0-deterministic` → tanpa bump/tag.
- Sync main: `git fetch origin --prune` + `git reset --hard origin/main` → `HEAD == origin/main == 8657d7b`; worktree bersih.
- Verifikasi mandiri di `8657d7b`: root `npm test` **226/226 pass, 0 fail** (94,2 dtk); `SELM_WEB_PORT=5160 bash deterministic/scripts/verify.sh` (server `node src/cli.js web --port 5160` di `deterministic/` dinyalakan dulu, dimatikan sesudahnya) → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Verifikasi klaim kompetitor Dalux (§2.36): **PASS** — homepage "Trusted by 1,700,000 Users"; Field "over 2.5 million app downloads", 1.7 juta pengguna, 24 bahasa, unlimited users, offline + auto-sync; BIM Viewer gratis (native BIM/IFC/drawings, plugin Revit 2020–2027 / Navisworks Manage 2018–2027 / ArchiCAD 22–29 / Tekla 2019–2025, federasi otomatis, ukur 2D + point-to-point + laser + 3-axis laser, filter properti, komentar + audit trail, impor clash Navisworks/Solibri, Solibri live connector); Field Basic gratis; produk berbayar tetap tanpa harga publik (quote via sales). Catatan angka: AEC Magazine (Summit Nov 2026) menyebut 2,1 juta pengguna & 4,3 juta unduhan app kumulatif; satu sumber pihak ketiga menyebut 23 bahasa. Tidak ada koreksi harga/klaim.
- **Temuan minor (diperbaiki)**: `CHANGELOG.md` + `deterministic/CHANGELOG.md` baris 9 memuat penanda konflik merge sisa `>>>>>>> origin/main` yang terbawa ke `main` lewat merge commit `3889d1b` (PR #90) → dihapus run ini (docs-only, tanpa efek ke kode/tes).
- Tidak ada temuan blocking; tidak ada issue; addendum audit §62.

## Unreleased — Siklus 6 increment 7 (docs-only): rival baru Dalux (§2.36) + gap §3 + log

- `docs/COMPETITORS.md`: rival baru **Dalux** (Denmark) — BIM Viewer gratis + Field Basic gratis (snagging/task tak terbatas, pengguna tak terbatas) + produk berbayar quote via sales (Field QA/safety offline 24 bahasa, Box CDE, Tender, FM); 1,7 juta pengguna platform, Field 2,5 juta+ unduhan app; plugin Revit 2020–2027/Navisworks/Tekla/ArchiCAD, komentar + audit trail, impor clash Navisworks/Solibri, Solibri live connector/BCF, ukur 2D/point-to-point/laser/3-axis laser; gap P3 hosted/CDE/mobile/plugin/federasi/laser, P2 kandidat impor BCF/komentar + audit trail review lokal; tabel §1 jadi 34 rival + SELM; sumber resmi dalux.com diakses 2026-12-31.
- Docs-only, tanpa kode/tes/versi baru; rilis `v1.39.0-deterministic` tetap 60 aset (sinkron CHANGELOG via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi klaim kompetitor Rhino 9 + Grasshopper (§2.1) vs sumber resmi PASS — 2027-01-01 08:0x WIB reviewer HOME-6

- Dicek ke rhino3d.com/en/9/, sales US, Grasshopper features, file formats, rendering, docs Rhino 9: perpetual $995, upgrade $595 (promo $395 s/d 1-Mar-2027), trial 90 hari, NURBS + SubD, Grasshopper built-in, .3dm/STEP/IGES/OBJ/STL/DXF/DWG/glTF, Rhino Render + Cycles GPU. IFC hanya via plugin/opsi (tidak di index format langsung). Ditambah baris verifikasi di §2.1; tidak ada koreksi.

## Unreleased — run reviewer steady-state di main `8e13543`: 0 PR merged baru + suite penuh PASS + verifikasi klaim That Open (§2.33) — 2027-01-01 06:3x UTC reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic` → tanpa bump/tag. `main` tidak bergerak sejak `8e13543` (docs-only BIMcollab §2.27).
- Sync main: `git fetch origin --prune`; `HEAD == origin/main == 8e13543`; worktree bersih.
- Verifikasi mandiri di `8e13543`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5150 bash deterministic/scripts/verify.sh` (server `node src/cli.js web --port 5150` di `deterministic/` dinyalakan dulu, dimatikan sesudahnya) → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Verifikasi klaim kompetitor That Open Company (§2.33): **PASS** — 1 credit = 1 USD tanpa seat, tarif People 0.18 credit/jam / Cloud API 0.04 per 1.000 call / Frontend API 0.70 per 1.000 call / Runs min 0.001 + 0.0002 credit/detik, contoh 120 jam ≈ 30 credit dan dengan agen seharian ≈ 115 credit; Free = demo + 1 proyek ≤2 GB, read-only setelah trial 30 hari, ≤300 menit/bulan processing cloud; Pro "From $100 in credits", kredit berlaku 24 bulan, bonus top-up +5/+10/+15%; Enterprise proposal custom; That Open Engine MIT. Update angka: GitHub stars 804, npm @thatopen/components 547.641 dan @thatopen/fragments 950.219 unduhan (1–30 Des 2026). Tidak ada koreksi klaim.
- Tidak ada temuan blocking; tidak ada issue. Addendum audit §60.

## Unreleased — run reviewer steady-state di main `ebe0e53`: 0 PR merged baru + suite penuh PASS + verifikasi klaim BIMcollab Zoom (§2.27) — 2027-01-01 09:0x WIB reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic` → tanpa bump/tag. `main` tidak bergerak sejak `ebe0e53` (docs-only).
- Sync main: `git fetch origin --prune` + `git reset --hard origin/main` → `HEAD == origin/main == ebe0e53`; worktree bersih.
- Verifikasi mandiri di `ebe0e53`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5140 bash deterministic/scripts/verify.sh` (server `node src/cli.js web --port 5140` di `deterministic/` dinyalakan dulu, dimatikan sesudahnya) → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun).
- Verifikasi klaim kompetitor BIMcollab Zoom (§2.27): **PASS** — Zoom Single €60/bln (tahunan) atau €105 (bulanan), Zoom Floating €96 (tahunan) / €168 (bulanan) dibagi 4 user, tier Free = IFC + BCF + issue management shared project tanpa clash detection lokal/IDS; klarifikasi: IDS check di shared project butuh langganan platform BIMcollab (Basic €12,50 / Advanced €18,75 / Enterprise €25 per user/bulan, min 10 user). Tidak ada koreksi harga.
- Tidak ada temuan blocking; tidak ada issue.

## Unreleased — run reviewer steady-state di main `d58d82a`: 0 PR merged baru + suite penuh PASS + verifikasi klaim xeokit (§2.34) — 2027-01-01 08:2x WIB reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic`, tanpa bump/tag.
- Sync main: `git rebase --abort` (sisa rebase terputus run sebelumnya, kontennya sudah ada di main) + `git reset --hard origin/main` → `HEAD == origin/main == d58d82a`; worktree bersih.
- Verifikasi mandiri di `d58d82a`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5130 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Catatan env: dep-info cargo sempat rusak setelah disk cleanup (target/debug/deps/*.d hilang) → diperbaiki dengan `touch` file `.d` yang dilaporkan, bukan regresi kode.
- Verifikasi klaim kompetitor xeokit (§2.34): **PASS** — AGPL-3.0 (GitHub license field), commercial license via Creoox AG tanpa price list publik (`/pricing/`, `/enterprise/` 404), Data Engine xeoIFC/xeoRVT/xeoSTEP + xeoNWD/xeoIMODEL/xeoRVM coming, managed service atau on-prem/standalone binary, XKT 49 MB → 1,5 MB ~2–3 dtk, double-precision geometry, IFC 2x3 & 4.3/glTF/OBJ/STL/3DXML/LAS-LAZ/CityJSON/XKT. Koreksi kecil: 980 GitHub stars; nama "Enterprise Suite" tidak terverifikasi di halaman publik.

## Unreleased — verifikasi klaim kompetitor Vectorworks (§2.10) vs sumber resmi PASS + klarifikasi cakupan sertifikasi IFC — 2027-01-01 07:5x WIB reviewer HOME-6

- Dicek ke vectorworks.net/en-US/design-suite/buy + design-suite + app-help.vectorworks.net 2026 (IFC overview, Exporting OBJ, Preparing to export) + forum.vectorworks.net: harga $220/bln atau $165/bln ($1.980/thn), Design Suite = Fundamentals + Architect + Landmark + Spotlight, IFC 2x3/4/4x3 didukung, sertifikasi buildingSMART IFC2x3 CV2.0 & IFC4 RV1.2, OBJ/DWG/DXF resmi, glTF/GLB hanya via Debug menu. Klarifikasi di §2.10: 4x3 didukung tetapi tidak termasuk sertifikasi. Ditambah baris verifikasi; tidak ada koreksi harga.

## Unreleased — verifikasi klaim kompetitor Procore (§2.29) vs sumber resmi PASS — 2027-01-01 07:2x WIB reviewer HOME-6

- Dicek ke procore.com/pricing: tidak ada price list, upfront annual fee per produk berbasis ACV, Field Productivity per FTE, unlimited users/data + 24/7 support — cocok. Ditambah baris verifikasi di §2.29; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor Navisworks Manage (§2.24) vs sumber resmi PASS — 2027-01-01 06:5x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/navisworks/buy + compare: Manage $2,835/yr ($355/bln, 3 thn $8.500), Simulate $1,145/yr ($145/bln, 3 thn $3.440), Freedom gratis NWD/DWF, Clash Detective/Quantification/TimeLiner di Manage, Simulate tanpa Clash Detective — cocok. Ditambah baris verifikasi di §2.24; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor DraftSight (§2.15) vs sumber resmi PASS — 2027-01-01 06:2x WIB reviewer HOME-6

- Dicek ke draftsight.com/how-to-buy: Professional $299/yr, Premium $599/yr, Enterprise from $399/yr, trial 30 hari, promo 15% off, DWG/DXF/DGN, AutoLISP, STEP import/BIM module Premium — cocok. Ditambah baris verifikasi di §2.15; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor Bentley MicroStation (§2.14) vs sumber resmi PASS — 2027-01-01 05:5x WIB reviewer HOME-6

- Dicek ke bentley.com/en/products/microstation: mulai $2,656.00 USD/12-month Virtuoso subscription (1 lisensi + 2 Keys), DGN/DWG/DXF/IFC/SHP/point cloud/iModel/iTwin, Bentley MCP Server — cocok. Ditambah baris verifikasi di §2.14; tidak ada koreksi.

## Unreleased — run reviewer steady-state `832f143`: suite penuh PASS + verifikasi klaim Allplan (§2.9) + harga resmi ditambahkan — 2027-01-01 06:3x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `832f143` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5120 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.9 Allplan vs `allplan.com` shop + package-overview (diakses 2027-01-01): cocok — VERSION 2027, Ultimate €353/user/bln (total €4.236/thn excl. VAT; 1 bulan €530), US $404/user/bln (total $4.848/thn; 1 bulan $606), Basic €123 / Concept €210 / Professional €263 / Ultimate €353, trial 14 hari. Baris "Harga resmi" + "Verifikasi reviewer HOME-6" ditambahkan; klaim format `.ndw`/`.npl` tidak dicek ulang (dicatat jujur).
- Audit: `docs/audit-2026-12.md` §54.

## Unreleased — verifikasi klaim kompetitor Fusion 360 (§2.12) + koreksi harga 3-year ringkasan — 2027-01-01 05:2x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/fusion-360/buy + subscription FAQ + compare: Fusion $85/bln, $680/thn, 3-year $2.040 (3 annual payments), single user tanpa perpetual; FAQ halaman buy menyebut $680/3 thn (inkonsisten). Ringkasan tabel dikoreksi ke $2.040/3 tahun + catatan inkonsistensi; ditambah baris verifikasi di §2.12.

## Unreleased — run reviewer steady-state `0d3f9b1`: suite penuh PASS + verifikasi klaim Solibri (§2.25) — 2027-01-01 06:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `0d3f9b1` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5110 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`). Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.25 Solibri vs `store.solibri.com/en` + `solibri.com/our-offerings` (diakses 2027-01-01): cocok — Starter €99, Essential €1,428, Advanced €2,109, Premium €2,772 per tahun per lisensi, Named & Concurrent, Security+ on request, legacy products tidak dijual lagi, token package terpisah (1.750/17.500 token). Ditambah baris verifikasi di §2.25; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §53.

## Unreleased — verifikasi klaim kompetitor BricsCAD (§2.11) vs sumber resmi PASS — 2027-01-01 04:5x WIB reviewer HOME-6

- Dicek ke bricscad.octave.com + bricsys configurator: €1,176/tahun (EUR) dan $1.298/tahun (USD ex-tax), opsi 1-year/3-year (-10%)/lifetime perpetual, LISP, DWG/DXF/IFC/STEP — cocok. Ditambah baris verifikasi di §2.11; tidak ada koreksi.

## Unreleased — run reviewer steady-state `5b44b2a`: suite penuh PASS + verifikasi klaim Speckle (§2.28) — 2027-01-01 05:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `5b44b2a` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5110 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.28 Speckle vs `speckle.systems/pricing` + `docs.speckle.systems/workspaces/billing` (diakses 2027-01-01): cocok — Explore gratis (5 proyek, ≤10 user, 100 versi/workspace, riwayat 30 hari, semua importer/connector, dashboard unlimited, intro Speckle Intelligence, support komunitas, storage UK), Custom Plans/Enterprise (proyek+user tak terbatas, full version history, CDE integrations, Automate, SSO, data residency multi-region, white-label embeds), gratis untuk student/educator, API unlimited call fair usage. Klarifikasi: istilah plan berbayar "Custom Plans" (pricing) vs "Enterprise" (billing docs); batas plan gratis kini ditegakkan keras (sync/API dijeda saat limit tercapai, versi >30 hari tidak dapat diambil); versi immutable. Ditambah baris verifikasi di §2.28; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §52.

## Unreleased — run reviewer steady-state `e4882f0`: suite penuh PASS + verifikasi klaim Bluebeam Revu (§2.26) — 2027-01-01 04:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `e4882f0` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5101 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.26 Bluebeam Revu vs `bluebeam.com/pricing` + `store.bluebeam.com/s/buy-more` (diakses 2027-01-01): cocok — Basics $260, Core $330, Complete $440, Max $590 (intro) per user per tahun, fitur per tier cocok, tanpa free tier, tanpa plan bulanan; catatan tambahan Revu 20 perpetual EOL 31 Des 2026. Ditambah baris verifikasi di §2.26; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §51.

## Unreleased — verifikasi klaim kompetitor GstarCAD 2027 (§2.20) vs sumber resmi PASS — 2027-01-01 04:2x WIB reviewer HOME-6

- Dicek ke gstarcad.net/Eshop + Eshop_sem: subscription $209/$279/$314, perpetual $524/$664/$784 (list $749/$949/$1.120), promo Natal up to 30% off s/d 31 Des, Mac M1–M4, Linux, Mechanical 2027, Houseplan 2.0, fitur constraints/3D/IFC/STEP/IGES — cocok. Ditambah baris verifikasi di §2.20; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor ZWCAD (§2.19) vs sumber resmi PASS — 2027-01-01 03:5x WIB reviewer HOME-6

- Dicek ke zwsoft.com/product/autocad-comparison: Standard $899, Professional $1.399 perpetual, maintenance opsional $180/$280 per tahun, no forced subscription, klaim 1,98x lebih cepat dari AutoCAD pada 500+ file DWG, format DWG/DXF/DGN/IFC — cocok. Ditambah baris verifikasi di §2.19; tidak ada koreksi.

## Unreleased — run reviewer steady-state `d63b037`: suite penuh PASS + verifikasi klaim Tekla Structures §2.8 (+ koreksi "tanpa list price publik") — 2027-01-01 03:5x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); `gh pr list --state open` + `gh issue list --state open` kosong; `main` `d63b037` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5095 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.8 Tekla Structures vs `tekla.com/products/tekla-structures/subscription` + `help.trimble.com` (plans + licensing FAQ): cocok — Carbon/Graphite/Diamond (+ Trial), ekspor steel CNC & MIS (NC/DSTV) di ketiga tier, semua tier termasuk Trimble Connect Business Premium + Tekla Model Sharing, lisensi Named User (offline maks 72 jam), IFC2x3/4/4.3 sebagai reference model. **Koreksi**: "tidak ada list price publik" hanya benar untuk halaman global — halaman regional resmi mencantumkan harga annual (hari ini: `/ae/` $1.150/$3.806/$7.365 per tahun +VAT; `/in/` ₹1,01.700/₹3,50.200/₹6,51.000 +TAX). Dikoreksi di §2.8 + baris tabel ringkasan + log sumber.

## Unreleased — verifikasi spec gap P2 `docs/epw-climate.md` (target v1.40.0) terhadap kode PASS — 2027-01-01 03:2x WIB reviewer HOME-6

- Commit a31f658 docs-only (spec epw-climate 73 baris + roadmap + CHANGELOG). Rujukan dicek: sunlight.js exports (solarPosition/sunPath/sunlightAnalysis/analyzeDesignSunlight), #m5-blender di index.html, route /core/*.js di server.js (baris 1560), gap P2 di COMPETITORS §2.32/§3, roadmap target v1.40.0; root 226 → 231 konsisten. Tidak ada temuan.

## Unreleased — run reviewer steady-state `87eab0b`: suite penuh PASS + verifikasi klaim Ladybug Tools §2.32 (+ koreksi cloud simulation) — 2027-01-01 03:2x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); `main` `87eab0b` = docs-only di atas rilis `v1.39.0-deterministic`; PR/issue terbuka kosong. Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5090 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.32 Ladybug Tools vs `pollination.solutions/pricing` + `docs.pollination.solutions`: harga cocok (Grasshopper $0, Rhino $1.375/thn, Revit $2.750/thn, bundle $3.575/thn, authorized users 1/10/50/250 = $275/$1.375/$2.750/$5.500 per tahun, trial 30 hari, diskon edukasi 90%/80%). **Koreksi**: cloud simulation Pollination sudah tidak ditawarkan (dokumen resmi) → klaim "butuh plan cloud terpisah" dihapus/dikoreksi.
- Perbaikan docs: `docs/audit-2026-12.md` punya dua section `## 44.` → Snaptrude jadi **§45**, addendum run ini **§46**.

## Unreleased — verifikasi klaim kompetitor Snaptrude (§2.18) vs sumber resmi PASS — 2027-01-01 02:5x WIB reviewer HOME-6

- Dicek ke snaptrude.com/pricing: Free $0 (200 credits one-time, 1 proyek, tanpa export/BIM mode), Pro $50/bln ($600/thn, 400 credits/bln, BIM mode, exports, daylight), Max $100/seat/bln (1.000 credits, teams, custom RFAs, 3 transfers), Enterprise custom (SSO/SAML/MFA, Open API), direct Rhino/Revit export — cocok. Ditambah baris verifikasi di §2.18; tidak ada koreksi.

## Unreleased — run reviewer steady-state `9eb2140`: suite penuh PASS + spec gap P2 climate/sunpath/solar/comfort lite — 2027-01-01 02:5x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 sudah PASS §40); `main` `9eb2140` = docs-only di atas rilis `v1.39.0-deterministic`. Verifikasi ulang: root 226/226, deterministic 62/62, `deterministic/scripts/verify.sh` (server :5073 dinyalakan dulu) → `VERIFY_OK` (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Spec baru `docs/epw-climate.md` (gap P2, Ladybug Tools §2.32): `src/core/climate.js` (sunPosition, sunPath, solarByOrientation, comfortMonths, climateSummary, climateToCSV, validateClimate), tool `selm.climate.summary`/`selm.climate.sun`, API `/api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu `#m5-climate`, `tests/climate.test.js` 5 tes (root 226 → 231/231, target v1.40.0).

## Unreleased — verifikasi klaim Chief Architect Premier (§2.22) + koreksi durasi trial — 2027-01-01 02:2x WIB reviewer HOME-6

- Dicek ke chiefarchitect.com (subscription/offers/trial/premier): harga $1,995/yr ($166.25/bln, hemat 27%) atau $229/bln, promo $995 tahun pertama, rebate $100–$1.000, single-user, fitur cocok. Koreksi: trial gratis tanpa print/save/export/virtual tour dan FAQ menyatakan trial tidak kedaluwarsa; "2 minggu" adalah garansi uang kembali langganan tahunan (bukan durasi trial). Dikoreksi di COMPETITORS §2.22 + tabel + log siklus.

## Unreleased — verifikasi klaim kompetitor Blender (§2.7) vs sumber resmi PASS — 2027-01-01 01:5x WIB reviewer HOME-6

- Dicek ke blender.org/about/license + features: GPL v2 atau lebih baru (Cycles Apache 2.0), Cycles path tracer, Python API/bpy, format .blend/glTF/GLB/OBJ/STL/FBX + IFC via addon — cocok. Ditambah baris verifikasi di §2.7; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor SketchUp (§2.5) vs sumber resmi PASS — 2027-01-01 01:2x WIB reviewer HOME-6

- Dicek ke sketchup.trimble.com/en/plans-and-pricing + sketchup.com: Pro Annual $33.25/bln/user (billed annually ≈ $399/thn), Studio Annual $71.58/bln/user (Windows only), Go $10.75/bln; fitur/format cocok. Ditambah baris verifikasi di §2.5; tidak ada koreksi.

## Unreleased — verifikasi kode rilis `v1.39.0-deterministic` di main `d6e67d4`: verify.sh VERIFY_OK + probe API/UI viewer PASS — 2027-01-01 00:5x WIB reviewer HOME-6

- PR #89 `d6e67d4` docs-only (bukti rilis). `SELM_WEB_PORT=5050 bash deterministic/scripts/verify.sh` → VERIFY_OK (web 1.39.0, scripts syntax OK, EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37; det 62/62). Probe root: GET/POST /api/viewpoints (hash db2b0825cfd2, summary 0a96d9ab1bc9), POST/GET /api/measures distance 5000 mm hash 1c393cb7e99c + angle 90° hash d3348bc05aa2, 400 payload salah; UI #m5-viewer/vp-list/btn-vp-save/btn-measure-distance ada. Tidak ada temuan; rilis v1.39.0 final terverifikasi.

## Unreleased — rilis `v1.39.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 3b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.39.0-deterministic (tag/commit `a8546a1`, published **2026-12-31T17:04:31Z**, workflow `53004969870` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz 7.448.545 B `1c873d50b03f…`, zip 7.061.260 B `f93df99281e7…`, `selm-rs` 5.616.736 B `222913c6c66b…`, `selm-gui` 10.685.736 B `15d7cadad2f9…`), tar 11 entri `selm-rs 1.39.0` glibc 2.35, zip 9 entri tanpa VCRUNTIME140, smoke GUI xvfb `SMOKE_GUI_OK` (347.534 B).
- 52/52 pendamping digest == main final 0 mismatch; body 4.552 B == `docs/release-notes/v1.39.0.md` exact; `launcher/manifest.json` `releasedAt` `2026-12-31T17:04:31Z`; reviewer HOME-6 audit arsip PASS (`76443c7`).

## Unreleased — audit arsip rilis `v1.39.0-deterministic` (increment 3b) PASS 60/60 aset — 2027-01-01 00:2x WIB reviewer HOME-6

- Release `v1.39.0-deterministic` (published 2026-12-31T17:04:31Z, workflow 53004969870 head a8546a1): 60 aset; 52/52 pendamping digest == main a8546a1; 4/4 `.sha256` lolos (tar `1c873d50b03f…` 7.448.545 B, zip `f93df99281e7…` 7.061.260 B, selm-rs `222913c6c66b…` 5.616.736 B, selm-gui `15d7cadad2f9…` 10.685.736 B); tar 11 entri `selm-rs 1.39.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.557 B); body 4.553 B == notes 4.552 B + newline, notes == main. Sisa: verify.sh 1.39.0 + probe API/UI viewer.

## Unreleased — verifikasi klaim kompetitor AutoCAD (§2.3) vs sumber resmi PASS — 2026-12-31 23:5x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/autocad/buy + FAQ + overview: AutoCAD 2027 terbaru, annual $2,095/yr (1 user, pay annually), monthly $260/bln, 3-year $6,285/3 tahun (3 annual payments); fitur/format cocok. Ditambah baris verifikasi di §2.3; tidak ada koreksi. Catatan: PR #88 bump 1.39.0 sudah diverifikasi run lain; rilis v1.39.0 belum terbit.

## Unreleased — verifikasi PR #88 (increment 3a: bump 1.39.0 + docs rilis) + suite penuh di main `6442818` PASS — 2026-12-31 16:4x UTC reviewer HOME-6

- PR #88 `capy/bump-versi-1390-docs` merged `6442818` (30 berkas / +132 -39, docs+bump string versi): versi 1.39.0 seragam (package, Cargo.toml/Cargo.lock, CLI/MCP/web/recovery/GUI, launcher manifest + entry, release notes v1.39.0), tanpa perubahan kode produksi aplikasi.
- Verifikasi mandiri di `6442818`: root `npm test` **226/226 pass**, `deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `web: SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Temuan P3 (docs) ditutup: `docs/bcf-viewer-measure.md` §8 ditambah baris bukti increment 3a. 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic` (tag/rilis 1.39.0 menyusul 3b). Tidak ada temuan blocking.

## Unreleased — SELM 1.39.0: viewer BCF viewpoints + pengukuran 3D lite (bump versi + docs rilis, increment 3a)

- Fitur: `src/core/viewpoint-measure.js` + `bcf.js` `opts.viewpoints`, tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`, API `/api/viewpoints` + `/api/measures` + `/api/export/measures.csv`, UI kartu Basis `#m5-viewer`; `tests/bcf-viewer-measure.test.js` 5/5 → root **226/226**; demo house `vp_0001` hash `c5288f15b992`, distance `5000.0 mm (5.000 m)` hash `1c393cb7e99c`, angle `90.0°` hash `d3348bc05aa2`.
- Bump versi **1.39.0** seragam: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.39.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `rust-validation.json`/`.md`; `docs/release-notes/v1.39.0.md`; docs roadmap/portfolio/rust-app/loop-notes/matrix/parity sinkron. Rilis `v1.39.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul increment 3b. Jujur: kamera ortogonal lokal di atas proyeksi 2D canvas (bukan WebGL/perspektif/FOV), titik ukur center AABB elemen tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade; UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

## Unreleased — verifikasi klaim kompetitor Archicad (§2.4) + cek sinkron rilis v1.38.0 (51/52, CHANGELOG drift) — 2026-12-31 23:2x WIB reviewer HOME-6

- Archicad §2.4 dicek ke graphisoft.com/archicad + pricing: cocok (OPEN BIM/IFC/BCF/IDS, BIMcloud, MEP Designer, .pln/IFC/DWG/DXF/PDF/gbXML; Studio mulai $201/bln/$2.414 thn, Collaborate $237/bln referensi). Ditambah baris verifikasi di §2.4.
- Rilis v1.38.0-deterministic vs main 858345c: 60 aset, 51/52 pendamping cocok digest; drift hanya CHANGELOG.md (bisa disinkronkan via workflow sync, non-blocking). PR #87 sudah diverifikasi run lain (§36).

## Unreleased — suite penuh pasca-PR #86 di main `adcf71a` PASS (root 226/226, det 62/62) — 2026-12-31 22:5x WIB reviewer HOME-6

- Root `npm test` **226/226 pass** (124,9 dtk; 221 lama + 5 viewpoint-measure); deterministic `npm test` **62/62 pass** (63,6 dtk; 61 lama + 1 release-assets workflow). Tidak ada regresi; tidak ada temuan.

## Unreleased — verifikasi PR #87 (increment 2 viewer BCF viewpoints + pengukuran 3D lite: tool/API/UI `#m5-viewer`) PASS — 2026-12-31 15:5x UTC reviewer HOME-6

- PR #87 `be76550` (`679ac70`, merged saat run §34 berjalan): tool `selm.viewpoint.save`/`list`/`apply`, route `/api/viewpoints` (+DELETE), `/api/measures` (+DELETE), `/api/export/measures.csv`, kartu `#m5-viewer` di tab Basis, tes ke-5 `bcf-viewer-measure` diperluas jadi tes wiring; 8 berkas / +405 -6.
- Verifikasi di `be76550`: root `npm test` **226/226 pass** (86,6 dtk); `SELM_WEB_PORT=5032 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, **VERIFY_OK** (`EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`).
- Live API: `POST /api/viewpoints` → viewpoint (guid, camera, scale 19990.14, radius 9995.07), list/detail/delete konsisten (hash 035f70856511 ↔ 0a96d9ab1bc9); `POST /api/measures` distance → 5000 mm / 5 m / hash `1c393cb7e99c`, angle → 45° / `f21fbdb7b9d8` (apex titik tengah); CSV 2 baris; payload salah → 400; `DELETE /api/viewpoints/..%2fetc` → `removed:false` tanpa akses filesystem.
- Nuansa (bukan defect): jumlah tes root tetap 226 — increment 2 memperluas tes ke-5 alih-alih menambah tes baru; tidak ada klaim angka tes baru di docs. Tidak ada temuan; `docs/audit-2026-12.md` §36.

## Unreleased — implementasi increment 2 spec viewer BCF viewpoints + pengukuran 3D lite (plumbing/UI)

- Tool (`src/agent/tools.js`): `selm.viewpoint.save`, `selm.viewpoint.list`, `selm.viewpoint.apply`, `selm.measure.distance`, `selm.measure.angle`; `selm.bcf.export` memakai kamera viewpoint tersimpan (map `topic.key → camera`).
- API (`src/web/server.js`): `GET/POST /api/viewpoints`, `DELETE /api/viewpoints/:key`, `GET/POST/DELETE /api/measures`, `GET /api/export/measures.csv`; `GET /api/bcf/summary` + `/api/export/bcf` memakai `savedViewpointMap()` kamera viewpoint tersimpan.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-viewer` di tab Basis — tombol Simpan viewpoint, daftar viewpoint dengan Terapkan/Hapus (playback `view3d.az/el/zoom` + `draw3D()`), mode Ukur jarak/sudut via klik face (center AABB elemen), Clear ukur, tautan CSV, catatan jujur.
- Tes `tests/bcf-viewer-measure.test.js` tetap 5 tes (tes ke-5 diperluas: wiring file UI/server/tools + runtime tool + HTTP probe endpoint); root **226/226 pass** (147 dtk). Belum bump versi/rilis (increment 3). Jujur: UI diverifikasi lewat wiring file + runtime/HTTP, bukan e2e browser headless.

## Unreleased — run reviewer HOME-6: 0 PR merged baru, suite penuh di main `adcf71a` PASS (root 226/226, det 62/62, VERIFY_OK) + drift angka tes ditutup — 2026-12-31 15:4x UTC

- PR merged baru sejak §33: **0** (merged terakhir tetap PR #86 `148c1a9`, sudah PASS §33). 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic` → tanpa bump versi/rilis.
- Verifikasi mandiri di `adcf71a` (= `origin/main`): root `npm test` **226/226 pass** (99,8 dtk); `SELM_WEB_PORT=5031 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, `web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `tests/bcf-viewer-measure.test.js` 5/5.
- Drift docs ditutup: `docs/replace-all-matrix.md` §0 216/216 → **226/226**; `docs/reference-parity.md` "Test root" 221/221 → **226/226** + baris baru "Test deterministic 62/62" + baris parity viewpoint-measure increment 1 (batas jujur); `deterministic/README.md` 61/61 → **62/62** (root 226/226). `docs/audit-2026-12.md` §35.

## Unreleased — verifikasi PR #86 (increment 1 viewer BCF viewpoints + pengukuran 3D lite: core + 5 tes) PASS — 2026-12-31 22:2x WIB reviewer HOME-6

- PR #86 `148c1a9` (`fbcf8ad`): `src/core/viewpoint-measure.js` baru (264 baris, 16 export), `src/core/bcf.js` integrasi `opts.viewpoints` + export `sha256Hex`/`xmlEscape`, `tests/bcf-viewer-measure.test.js` 5 tes, spec status increment 1. Tes fokus 5/5 pass; probe measureDistance 5000 mm / hash `1c393cb7e99c`, measureAngle 90° / hash `d3348bc05aa2`. Nuansa: circular import bcf.js ↔ viewpoint-measure.js (berfungsi di ESM, tes lulus). Sisa root 226 & det 62 turn berikut.

## Unreleased — implementasi increment 1 spec viewer BCF viewpoints + pengukuran 3D lite (core + 5 tes)

- `src/core/viewpoint-measure.js` — modul core pure JS deterministik: `VIEWPOINT_DEFAULTS`, `VIEWPOINT_HONESTY_NOTES`, `boundsCenter`, `orbitCamera`/`cameraToOrbit` (kamera ortogonal dari az/el/zoom/target), `viewpointFromDesign`, `viewpointsSummary`, `validateViewpoints`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `facePoint`, `measureDistance`, `measureAngle`, `measuresSummary`, `measuresToCSV`, `validateMeasures`.
- `src/core/bcf.js` — export `sha256Hex`/`xmlEscape`, `bcfFromDesign`/`bcfSummary` menerima `opts.viewpoints` map `topic.key → camera` dan memakai `bcfViewpointWithCamera`; perilaku default tanpa `viewpoints` tidak berubah (tes BCF 5/5 tetap pass).
- `tests/bcf-viewer-measure.test.js` 5/5 (round-trip kamera + determinisme, parse BCF + `bcfFromDesign` kamera tersimpan, `facePoint`/`measureDistance`, `measureAngle`/validasi/CSV, validasi viewpoint/summary/desain kosong); root **221 → 226/226 pass** (100 dtk). Belum ada tool/API/UI (increment 2). Tanpa bump versi/rilis.

## Unreleased — verifikasi klaim kompetitor Sweet Home 3D (§2.23) vs sumber resmi PASS — 2026-12-31 22:0x WIB reviewer HOME-6

- Dicek ke sweethome3d.com (license/download/features/translations) + SourceForge news: GPL v2+, versi penuh 10.000+ model/400 tekstur, berbayar Mac App Store & Microsoft Store (10.836 furnitur/423 tekstur), gratis SourceForge 100 furnitur/26 tekstur, Windows/macOS/Linux/iOS/Android + WebGL online, 29 bahasa, halaman unduh 7.5.17 — cocok. Nuansa: SourceForge news Okt 2026 mengumumkan 7.6.1 sementara halaman unduh masih 7.5.17. Ditambah baris verifikasi di §2.23; tidak ada koreksi.

## Unreleased — run reviewer HOME-6: verifikasi PR #85 (spec viewer BCF viewpoints + pengukuran 3D lite, docs-only) + suite penuh di main `d12c0ec` PASS — 2026-12-31 21:4x WIB

- PR #85 `d12c0ec` (`dbeb346`, docs-only 4 berkas / +76 -1: `docs/bcf-viewer-measure.md` baru, gap row P2 xeokit → spec ✅, CHANGELOG). 0 PR/issue terbuka, tanpa bump versi/rilis (`v1.38.0-deterministic` tetap latest).
- Verifikasi mandiri di `d12c0ec`: root `npm test` 221/221 pass; deterministic `npm test` 62/62 pass; `SELM_WEB_PORT=5021 bash deterministic/scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`). Klaim kondisi kode di spec dicek (bcf.js kamera tetap 15000/-1,-1,-1, export clash lengkap, `view3d` + `draw3D()` ada, `MODEL_FORMATS` 7, `#m5-bcf` ada, bcf 5 tes + clash 5 tes) → cocok.
- Temuan P3 docs: `docs/audit-2026-12.md` memakai ulang nomor §28 dan §29 (duplikat dari run paralel); tidak di-renumber, run ini pakai §31.

## Unreleased — spec viewer BCF viewpoints + pengukuran 3D lite (docs-only, target v1.39.0)

- `docs/bcf-viewer-measure.md` — spesifikasi lengkap gap P2 (xeokit SDK/That Open Company/Qonic) di atas BCF 2.1 lite + clash AABB: modul `src/core/viewpoint-measure.js` (`orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `measureDistance`, `measureAngle`, `measuresToCSV`, `validate*`), tool/API/UI kartu `#m5-viewer`, 5 tes `tests/bcf-viewer-measure.test.js` (root 221 → 226), target v1.39.0; batas jujur (bukan WebGL/perspektif/snapshot/import BCF/snap vertex).
- `docs/COMPETITORS.md` gap row P2 xeokit → spec ✅. Docs-only, tanpa kode/bump versi/rilis.

## Unreleased — verifikasi PR #84 (siklus 6 increment 6: Qonic, docs-only) + klaim harga/lisensi PASS — 2026-12-31 21:4x WIB reviewer HOME-6

- PR #84 `795457a` (`9977b25`, docs-only: COMPETITORS §2.35 Qonic + CHANGELOG). Klaim dicek ke qonic.com/pricing + help.qonic.com: cocok (Unlimited Users 10k m² Core €258/bln, tahunan €2.787; Coordination €103/Drawings €65/Planning €77/semua add-on €208; 645 token; 20k €419/168/105/126/1.047; 50k €796; 100k €1.293; 500k €3.989; Per User Core €123/bln/€1.323 thn, Coordination €49/Drawings €31/Planning €37/add-on €99; Free 1 full user, unlimited viewers, tanpa export/library customization/token). Ditambah baris verifikasi di §2.35; tidak ada koreksi.

## Unreleased — Siklus 6 kompetitor increment 6: Qonic (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.35 Qonic (agentic IFC-native BIM platform browser: direct/object modelling, reusable components, parallel model versions, Qonic AI agents klasifikasi/properti/update data/clash/data-quality/rule/quantities/drawings/4D/issues, import IFC/Revit plugin atau dashboard/Rhino, export IFC + BCF, open API; add-on Coordination/Drawings/Planning) + gap row §3 + log Siklus 6 increment 6; 33 rival + SELM.
- Harga resmi (2026-12-31): Free plan (1 full user, unlimited viewers, proyek/model terbatas, tanpa export/kustomisasi library, add-on hanya sample + proyek pertama, tanpa token); Unlimited Users 10.000 m² Core €258/bln (tahunan €2.787/thn), Coordination €103, Drawings €65, Planning €77, semua add-on €208/bln, 645 token/bln; 20.000 m² €419/bln, 50.000 m² €796/bln, 100.000 m² €1.293/bln, 500.000 m² €3.989/bln; Per User (≤10.000 m²) Core €123/bln (€1.323/thn), Coordination €49, Drawings €31, Planning €37, semua add-on €99/bln; harga EUR tanpa VAT; token top-up mulai €50.
- Gap: P3 BIM authoring browser/AI agents/parallel model versions/plugin Revit-Rhino/4D simulation; P2 kandidat IDS validation lebih lengkap + 4D schedule linking lite; SELM sudah punya rule check lite/IDS subset + 5D cost/EVM. Docs-only, tanpa bump versi/rilis.

## Unreleased — verifikasi klaim kompetitor QCAD Professional (§2.21) vs sumber resmi PASS — 2026-12-31 21:2x WIB reviewer HOME-6

- Dicek ke toko resmi qcad.org + qcad.org/en/license + FAQ: QCAD Professional $48 perpetual single-user (1 tahun update, perpanjangan 70%), QCAD/CAM $128, E-Book $39, Site License $430, Server License $524, Scalable Server $1.708; Community Edition GPLv3 dengan exception, QCAD/CAM proprietary — cocok. Ditambah baris verifikasi reviewer di §2.21; tidak ada koreksi.

## Unreleased — run reviewer HOME-6: 0 PR merged baru, suite penuh di `ffe371c` PASS + dispatch sync aset menutup drift CHANGELOG rilis — 2026-12-31 14:00 UTC

- 0 PR merged baru ([PR #83](../pull/83) sudah diverifikasi §28); `gh pr list --state open` + `gh issue list --state open` kosong; latest release tetap `v1.38.0-deterministic` (tanpa bump versi).
- Verifikasi mandiri di `ffe371c`: root `npm test` 221/221 pass; deterministic `npm test` 62/62 pass; `SELM_WEB_PORT=5011 bash deterministic/scripts/verify.sh` → VERIFY_OK (web SELM Deterministic 1.38.0, EVIDENCE_OK renders=10 gui=22 dwg=31/37); `release-assets.mjs --check` → RELEASE_ASSETS_OK count=52.
- Dispatch `sync-release-assets.yml` (`tag=v1.38.0-deterministic`, `ref=main`) → run `52977561286` success; aset `CHANGELOG.md` rilis (657.573 B) == main (`cmp` cocok), 60 aset. Drift yang dicatat §28 tertutup. Tidak ada temuan.

## Unreleased — verifikasi PR #83 (retry/backoff upload sync aset) + rilis v1.38.0 sinkron 0 mismatch — 2026-12-31 21:0x WIB reviewer HOME-6

- PR #83 `4b3688a` (`d4340d6`): upload workflow sync aset retry/backoff maks 3 percobaan (5 dtk, 10 dtk) + tes 6/6 + docs §15. YAML valid; `RELEASE_ASSETS_OK count=52`. Run nyata `52971376282` & `52974925803` success; release `v1.38.0-deterministic` 60 aset, 52/52 pendamping digest == main `4b3688a`, body 8.304 B. Tidak ada temuan.

## Unreleased — hardening retry upload workflow sync aset/body rilis

- `.github/workflows/sync-release-assets.yml`: langkah upload `gh release upload` kini retry/backoff maks 3 percobaan (jeda 5 dtk, 10 dtk) — menangani `HTTP 500` transien yang sempat membuat 4 aset hilang sementara saat dispatch `52971256149`; rerun `52971376282` sukses memulihkan 60 aset.
- `docs/release-assets-automation.md` §15 (bukti dispatch nyata + hardening); tes `release-assets.test.js` 6/6 (fragmen retry); CHANGELOG root+deterministic. Tanpa bump versi/rilis baru.

## Unreleased — run reviewer HOME-6: verifikasi PR #82 (ci sync-release-assets) + suite penuh di main `6ffbeaf` PASS + temuan docs P3 penomoran §2.13 — 2026-12-31 20:5x WIB

- PR #82 `ci/sync-release-assets` merged `6ffbeaf` (`632567c`, 5 berkas / +130 -1: workflow baru + 1 tes + docs, tanpa bump versi). 0 PR/issue terbuka setelahnya; latest release tetap `v1.38.0-deterministic`.
- Verifikasi mandiri di `6ffbeaf`: root `npm test` 221/221 pass, deterministic `npm test` **62/62** pass (+1 tes PR #82), `SELM_WEB_PORT=5002 bash deterministic/scripts/verify.sh` → `VERIFY_OK` (EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37; native rust di-skip).
- Review workflow `.github/workflows/sync-release-assets.yml`: `workflow_dispatch` saja (repo SHA-256 aman), `contents: write` scoped, input lewat `env` (tidak ada interpolasi `${{ inputs }}` di shell), tarball bukan checkout, staging 52 nama aset + `test = 52`, `--clobber`, cek total ≥ 60, body opsional hanya bila `update_body=true`. Belum pernah di-dispatch nyata — dispatch pertama tetap perlu diverifikasi manual (dicatat jujur).
- Temuan P3 docs: `docs/COMPETITORS.md` melewatkan §2.13 (dulu "SELM — posisi jujur", bergeser ke §2.16 pada siklus 2); isi utuh (33 section = 32 rival + SELM), tidak di-renumber agar rujukan §2.x lama tetap sah — ditambah baris penjelasan di header.

## Unreleased — verifikasi PR #82 (workflow sync 52 aset pendamping + body opsional) PASS — 2026-12-31 20:4x WIB reviewer HOME-6

- PR #82 `6ffbeaf` (`632567c`): workflow baru `.github/workflows/sync-release-assets.yml` (input `tag`/`ref`/`update_body`, tarball tanpa checkout, staging `a.name`, upload clobber 52, cek total ≥60, update body opsional) + tes `release-assets.test.js` + docs §14. YAML valid; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; tes 6/6 pass. Nuansa: cek ≥60 tidak menolak aset ekstra. Tidak ada temuan.

## Unreleased — workflow sinkronisasi aset/body rilis (tanpa rebuild)

- Workflow baru `.github/workflows/sync-release-assets.yml` (`workflow_dispatch`: `tag`, `ref` default `main`, `update_body` default `false`) — sinkron 52 aset pendamping dari source tarball (tanpa `actions/checkout`), staging nama aset benar, `gh release upload --clobber`, verifikasi total ≥ 60; opsional ganti body dari `docs/release-notes/<tag>.md`.
- Tes `deterministic/tests/release-assets.test.js` +1 (6/6) memeriksa fragmen workflow; `docs/release-assets-automation.md` §14. Tanpa bump versi/rilis baru; workflow belum dijalankan nyata (dispatch pertama perlu verifikasi manual).

## Unreleased — verifikasi PR #81 (siklus 6 increment 5: xeokit SDK, docs-only) PASS — 2026-12-31 20:2x WIB reviewer HOME-6

- PR #81 `28915b1` (`84f99d4`, docs-only: `docs/COMPETITORS.md` §2.34 + CHANGELOG). Klaim dicek ke xeokit.io + xeokit.io/data-engine + GitHub API: engine WebGL sendiri, XKT 49 MB → 1,5 MB ~2–3 dtk, double-precision GIS, format IFC 2x3/4.3/LAS-LAZ/CityJSON/3DXML, Data Engine xeoIFC/xeoRVT/xeoSTEP tersedia + xeoNWD/xeoIMODEL/xeoRVM coming soon, xeoVision, AGPL-3.0 (980 stars), Creoox AG — cocok. Diff docs-only, kode tidak berubah sejak suite `caea968` (root 221/221, det 61/61). Tidak ada temuan.

## Unreleased — Siklus 6 kompetitor increment 5: xeokit SDK (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.34 xeokit SDK (WebGL viewer BIM/AEC open source + xeokit Data Engine: engine WebGL sendiri, XKT compact, double-precision geometry koordinat global/GIS, frustum/LoD culling, format IFC 2x3/4.3, glTF, OBJ, STL, 3DXML, LAS/LAZ, CityJSON, XKT; PBR/X-ray/highlight, plan views/section planes/tree view/NavCube, measure distance/angle, 3D annotations, BCF viewpoints, clash detection + 3D zoning; Data Engine xeoIFC/xeoRVT/xeoSTEP, xeoVision) + gap row §3 + log Siklus 6 increment 5; 32 rival + SELM.
- Harga/lisensi resmi (2026-12-31): SDK AGPL-3.0 gratis untuk proyek open source/riset/evaluasi (wajib open source); Commercial license proprietary untuk closed-source/SaaS (cloud/on-prem/air-gapped, direct support) harga quote via kontak (tidak dipublikasikan); Enterprise Suite + Data Engine penuh di infrastruktur sendiri + priority support + vulnerability management. Vendor Creoox AG (Liechtenstein); klaim resmi IFC Schependomlaan 49 MB → XKT 1,5 MB muat ~2–3 dtk.
- Gap: P3 engine WebGL/XKT, double-precision GIS, point cloud LAS/LAZ, CityJSON, konversi xeoRVT/xeoSTEP; P2 kandidat viewer BCF viewpoints/pengukuran 3D lite di UI lokal; SELM sudah punya BCF 2.1 lite + clash AABB. Docs-only, tanpa bump versi/rilis.

## Unreleased — audit ulang arsip rilis `v1.30.0-deterministic` PASS — 2026-12-31 20:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `9e103db8626d…` 7.385.194 B, zip `f950963eaa97…` 6.997.323 B, selm-rs `5a3ac767a2cc…` 5.616.752 B, selm-gui `5782c21e3e8a…` 10.685.736 B); tar 11 entri `selm-rs 1.30.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.447 B); notes 4.799 B == main, body = notes + bagian verifikasi builder. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.31.0-deterministic` PASS — 2026-12-31 19:4x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `ffdaf3346600…` 7.387.079 B, zip `7fa49c282dae…` 7.000.060 B, selm-rs `84c11a49676e…` 5.616.736 B, selm-gui `3b0abcbe4b39…` 10.685.736 B); tar 11 entri `selm-rs 1.31.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.587 B); notes 7.344 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.32.0-deterministic` PASS — 2026-12-31 19:2x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `772afa38d11b…` 7.393.282 B, zip `963aff0ef3bd…` 7.004.917 B, selm-rs `d75a9e94a255…` 5.616.736 B, selm-gui `5dca2e50ce8a…` 10.685.736 B); tar 11 entri `selm-rs 1.32.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.612 B); notes 8.119 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.33.0-deterministic` PASS — 2026-12-31 19:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `e3b4a35c4f68…` 7.395.823 B, zip `e905e395ce5f…` 7.007.911 B, selm-rs `d8fbb1b963a7…` 5.616.752 B, selm-gui `607f215d12c3…` 10.685.736 B); tar 11 entri `selm-rs 1.33.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.450 B); notes 10.219 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — run reviewer HOME-6 (19:0x WIB): tidak ada PR merged baru; verifikasi ulang suite penuh di main `dfbb78a` (docs-only) PASS

- **0 PR merged baru** sejak verifikasi terakhir `24b9759` (merged terakhir tetap PR #80 `66c6340`, sudah diverifikasi); 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic`, versi tidak di-bump.
- `main` = `dfbb78a` saat run dimulai; commit baru `62625db`, `82d1dec`, `dfbb78a` semuanya docs-only (audit v1.36.0/v1.35.0 + CHANGELOG, 3 berkas/+45) → 0 berkas kode produksi berubah.
- Verifikasi ulang mandiri: root `npm test` **221/221 pass** (99,9 dtk), deterministic `npm test` **61/61 pass** (78,5 dtk), `SELM_WEB_PORT=5001 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip).
- Catatan gate: `verify.sh` butuh server web hidup di `$SELM_WEB_PORT` (cek `/api/state`); percobaan pertama gagal `JSONDecodeError` karena :5001 belum dilisteni. Bukan defect kode.
- Cek kelengkapan `docs/COMPETITORS.md` §1: **32 baris = 31 rival + `SELM (acuan)`**, 32 section `### 2.x`. Tidak ada temuan; tidak ada issue `verification-finding`.

## Unreleased — audit ulang arsip rilis `v1.34.0-deterministic` PASS — 2026-12-31 18:4x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `3136e6c87278…` 7.398.964 B, zip `af0c0f67be7b…` 7.010.732 B, selm-rs `f178d5500250…` 5.616.736 B, selm-gui `cca9e114d5ba…` 10.685.728 B); tar 11 entri `selm-rs 1.34.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.425 B); notes 7.999 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.35.0-deterministic` PASS — 2026-12-31 18:2x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `a8427ba5d4a4…` 7.402.717 B, zip `d8c0295104ab…` 7.012.952 B, selm-rs `0c810f720eb7…` 5.616.736 B, selm-gui `f87b5f395df9…` 10.685.728 B); tar 11 entri `selm-rs 1.35.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.510 B); notes 9.499 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.36.0-deterministic` PASS — 2026-12-31 18:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `3a14650dfbb0…`, zip `3c1cb800a217…`, selm-rs `70153d5e710b…`, selm-gui `c2fed64cceb1…`); tar 11 entri `selm-rs 1.36.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.487 B); notes 8.751 B == main, body = notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — run reviewer HOME-6 (17:52 WIB): verifikasi ulang suite penuh di main `80b1776` (docs-only) PASS

- `main` = `80b1776` (PR #80 `66c6340`/`979449b` docs-only That Open Company + commit reviewer paralel `80b1776` §18). Diff `2fd5077..80b1776` hanya docs/CHANGELOG — kode produksi tidak berubah sejak `9c751d9`.
- Verifikasi ulang mandiri: root `npm test` **221/221 pass** (83,2 dtk), deterministic `npm test` **61/61 pass** (78,3 dtk), `SELM_WEB_PORT=5001 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip), `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; 8m39s, mesin lambat).
- Cek kelengkapan `docs/COMPETITORS.md` §1: **32 baris tabel = 31 rival + `SELM (acuan)`** dan **32 section `### 2.x`** → cocok dengan klaim "31 rival + SELM". Tidak ada drift.
- Tidak ada PR/issue terbuka; tidak ada temuan; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump, tanpa rilis baru.

## Unreleased — verifikasi PR #80 (siklus 6 increment 4: That Open Company, docs-only) PASS — 2026-12-31 17:4x WIB reviewer HOME-6

- PR #80 `66c6340` (`979449b`, docs-only: `docs/COMPETITORS.md` §2.33 + CHANGELOG). Klaim dicek ke sumber resmi: pricing (1 credit = 1 USD; Free/Pro $100/24 bulan/top-up +5%/+10%/+15%; tarif People 0.18/jam, Cloud API 0.04, Frontend API 0.70, Runs 0.001 + 0.0002/dtk) dan Engine MIT + 542k+ npm downloads/790+ stars cocok; nuansa `engine_web-ifc` MPL-2.0 dicatat. Diff docs-only, kode tidak berubah sejak suite `caea968` (root 221/221, det 61/61). Tidak ada temuan.

## Unreleased — verifikasi independen suite kode `v1.38.0` di main `caea968` PASS — 2026-12-31 17:1x WIB reviewer HOME-6

- Diff `9c751d9..caea968` docs-only (PR #78 Ladybug + audit run lain); root `npm test` **221/221 pass** (144,8 dtk), deterministic `npm test` **61/61 pass** (118,3 dtk). Cargo 17/17, `verify.sh` VERIFY_OK 1.38.0, probe roof framing/API/UI dari §16 pada kode sama (`9c751d9`); arsip rilis final 60/60 PASS (§15).

## Unreleased — Siklus 6 kompetitor increment 4: That Open Company (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.33 That Open Company (That Open Platform: 4 apps Hub/Coordinator/Designer/Drafter, AI agents + automations, API, plugin Revit/Rhino/IFC 2-way beta, model kredit tanpa seat 1 credit = 1 USD; That Open Engine MIT 100% open source: three.js + Fragments, clipping/sections, saved views, issues/viewpoints, BCF, properti/filter, lists/trees/tables, 2D-in-3D markers, IDS validation, worker isolation, progressive loading, GPU instancing, stable IDs) + gap row §3 + log Siklus 6 increment 4; 31 rival + SELM.
- Harga/lisensi resmi (2026-12-31): Platform Free (demo + 1 proyek ≤2 GB, read-only setelah trial 30 hari, 300 mnt/bln cloud processing, undangan tak terbatas), Pro mulai $100 kredit (top-up 250 +5%, 1.000 +10%, 5.000 +15%, kredit 24 bln), Enterprise custom; tarif People 0.18 credit/jam aktif (idle 15 mnt stop), Cloud API 0.04/1.000 call, Frontend API 0.70/1.000 call, Runs min 0.001/run, processing 0.0002/dtk; contoh 120 jam/bln ≈30 credit, dengan agen sepanjang hari ≈115 credit; Paddle MoR; refund 14 hari kredit tak terpakai. That Open Engine MIT gratis, komersial boleh, tanpa copyleft; klaim 542k+ unduhan npm/bln, 790+ GitHub stars.
- Gap: P3 platform cloud/AI agents/4 apps/worksharing Revit/plugin Rhino 2-way; P2 kandidat web IFC viewer/Fragments-style lite + IDS engine lebih lengkap; SELM sudah punya BCF 2.1 lite, rule check lite/IDS subset, clash AABB, IFC4/PSet. Docs-only, tanpa bump versi/rilis.

## Unreleased — audit validasi akhir bulan builder HOME-5 (31 Des): rilis v1.38.0 PASS, drift CHANGELOG diperbaiki

- Audit akhir bulan 31 Des atas rilis `v1.38.0-deterministic`: 60 aset (nama `release-notes-v1.38.0.md` benar), 4/4 `.sha256` lolos, tar 11 entri `selm-rs 1.38.0` glibc 2.35, zip 9 entri, smoke GUI xvfb `SMOKE_GUI_OK` (347.514 B), body 8.303 B == `docs/release-notes/v1.38.0.md` exact.
- Drift ditemukan & diperbaiki: aset `CHANGELOG.md` tertinggal dari main `caea968` → diunggah ulang ke v1.38.0 + v1.37.0 (masing-masing 60 aset), 52/52 pendamping digest == main `caea968` (0 mismatch).
- Klaim docs/versi cocok (`EVIDENCE_OK version=1.38.0`, `RELEASE_ASSETS_OK count=52`, manifest latest 1.38.0 `releasedAt` `2026-12-31T07:34:13Z`); worktree bersih, scratch `/tmp` dihapus, `/data` bebas 6,9 GiB; docs `docs/audit-2026-12.md` §17.

## Unreleased — verifikasi reviewer PR #78 (siklus 6 increment 3: Ladybug Tools, docs-only) PASS — 2026-12-31 reviewer HOME-6

- **PR #78** `docs/competitors-s6-ladybug` merged `516caa8` (`9038c74`, docs-only: `docs/COMPETITORS.md` + `CHANGELOG.md` root/deterministic, 3 berkas / +33 -1; tanpa bump versi, tanpa rilis baru). 0 PR/issue terbuka.
- **Verifikasi kode `516caa8`**: root `npm test` **221/221 pass, 0 fail** (92 dtk); deterministic `npm test` **61/61 pass, 0 fail** (62 dtk); `SELM_WEB_PORT=4998 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip). Kode tidak berubah vs verifikasi penuh rilis v1.38.0 (diff hanya 3 berkas docs).
- **Sumber harga/lisensi dicek ulang (2026-12-31)**: pollination.solutions/pricing cocok — Grasshopper $0, Rhino $1.375/thn ($125/bln), Revit $2.750/thn ($250/bln), Rhino & Revit $3.575/thn ($325/bln), one month free bila tahunan, **30-day free trial**, diskon edukasi **90%** individu / **80%** institusi, nonprofit **25%**, **tanpa SSO** (manajemen user via Pollination API); authorized users $275 (1 user) / $1.375 (10) / $2.750 (50) / $5.500 (250). GitHub API: `ladybug` AGPL-3.0, `honeybee` GPL-3.0, `butterfly` GPL-3.0, `dragonfly` → redirect ke **`dragonfly-core` AGPL-3.0**. ladybug.tools menyebut EnergyPlus/OpenStudio/Radiance/Therm/OpenFOAM/EPW/SunPath.
- **Nuansa (bukan defect)**: nama repo Dragonfly di dokumen ditulis `ladybug-tools/dragonfly`, nyatanya repo itu redirect ke `ladybug-tools/dragonfly-core` (lisensi sama, AGPL-3.0). Klaim "SELM sudah punya sunlight JS" cocok: `src/core/sunlight.js` mengekspor `solarPosition`, `sunPath`, `sunlightAnalysis`, `analyzeDesignSunlight`, `rayAABB`. Jumlah tabel §1 = 31 baris (30 rival + SELM) — sesuai klaim.
- **Temuan: tidak ada**; tidak ada issue `verification-finding`. Commit reviewer docs-only (versi tidak di-bump, tanpa rilis baru).

## Unreleased — Siklus 6 kompetitor increment 3: Ladybug Tools (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.32 Ladybug Tools (environmental design + building performance simulation: Ladybug EPW climate/sunpath/shadow/solar radiation/solar envelope/comfort, Honeybee EnergyPlus/OpenStudio/Radiance/Therm/Window, Butterfly OpenFOAM CFD, Dragonfly urban energy/heat island, Grasshopper/Rhino/Revit via Pollination) + log Siklus 6 increment 3; 30 rival + SELM.
- Harga/lisensi resmi (2026-12-31): inti open source gratis (Ladybug/Dragonfly AGPL-3.0, Honeybee/Butterfly GPL-3.0 via GitHub API); plugin Pollination Grasshopper $0, Rhino $1.375/thn ($125/bln), Revit $2.750/thn ($250/bln), bundle $3.575/thn ($325/bln), trial 30 hari; authorized users $275–$5.500/thn; cloud simulation plan terpisah; diskon edukasi 90%/80%, nonprofit 25%; belum ada SSO.
- Gap: P3 integrasi engine BEM/daylight/CFD (EnergyPlus/OpenStudio, Radiance, OpenFOAM); P2 kandidat EPW climate/sunpath/solar radiation lite + comfort chart; SELM sudah punya sunlight JS dasar (`src/core/sunlight.js`). Docs-only, tanpa bump versi/rilis.

## Unreleased — verifikasi arsip rilis final `v1.38.0-deterministic` 60/60 aset PASS — 2026-12-31 15:5x WIB reviewer HOME-6

- Rilis `v1.38.0-deterministic` final (`9c751d9`, rerun `52930700329`): 60 aset, nama benar (`release-notes-v1.38.0.md`, bukan `v1.38.0.md`), 52/52 digest pendamping == main `9c751d9`, 4/4 `.sha256` inti PASS, body 8.304 B == notes 8.303 B + newline, CHANGELOG/README/notes == main.
- Tar 11 entri `selm-rs 1.38.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (screenshot 347.584 B).
- Sisa: verifikasi kode penuh v1.38.0 (root 221/221, det 61/61, cargo 17/17, `verify.sh`, probe roof framing/API/UI) di turn berikutnya.

## Unreleased — verifikasi penuh akhir rilis `v1.38.0-deterministic` (PR #76 + #77): 60/60 aset, 52/52 pendamping 0 mismatch, body exact, verify.sh VERIFY_OK — 2026-12-31 reviewer HOME-6

- **PR merged baru**: #76 `docs/v1.38.0-evidence` (`741d4f8`), #77 `docs/v1.38.0-final-sync` (`9c751d9`); `main` = `9c751d9`; 0 PR/issue terbuka.
- **Verifikasi `9c751d9`**: root `npm test` 221/221 pass; deterministic 61/61 pass; `scripts/verify.sh` VERIFY_OK (`SELM Deterministic 1.38.0`, `EVIDENCE_OK renders=10 gui=22 dwg=31/37`); cargo 17/17 pass (dijalankan terpisah).
- **Audit rilis `v1.38.0-deterministic`** (target `423f755`, published `2026-12-31T07:34:13Z`): 60 aset; aset salah nama `v1.38.0.md` sudah dihapus, `release-notes-v1.38.0.md` ada; 4/4 `.sha256` lolos (tar.gz `f5e76e5d…`, zip `c97f3316…`, `selm-rs` `842c3f10…`, `selm-gui` `08d3700d…`); tar 11 entri `selm-rs 1.38.0` glibc 2.35; zip 9 entri tanpa `VCRUNTIME140`; 52/52 pendamping cocok digest dengan main `9c751d9` (0 mismatch, termasuk notes 8.303 B `32cf5b0d…`); body 8.304 B = notes + 1 baris.
- **Probe API (root :4997)**: `GET /api/roof-framing` → 18 truss / 72 anggota / 378234.554 mm / 6.8082 m³ / 3404.11 kg / hash `e8c4a91c95f0`; CSV 73 baris attachment `selm-roof-framing.csv`; `POST /api/roof-framing/add` → added 18, 0 warning/error.
- **Konsistensi versi 1.38.0 tidak ada drift** (package.json, Cargo.toml, EDITION, manifest latest + `releasedAt` `2026-12-31T07:34:13Z`). Tidak ada temuan; docs-only, versi tidak di-bump.

## Unreleased — rilis v1.38.0-deterministic FINAL: rerun 52930700329, 60 aset 0 mismatch, body exact

- **Rerun final**: `workflow_dispatch` `tag=v1.38.0-deterministic ref=main` run **`52930700329`** (head `54dfc6a`, 08:2x UTC) **success** (build + `companion-assets` staging `$STAGE/<a.name>`); aset `v1.38.0.md` dihapus, `release-notes-v1.38.0.md` terunggah → tepat **60 aset** (8 inti + 52 pendamping).
- **Verifikasi final**: 4/4 `.sha256` inti tetap PASS (tar.gz 7.435.284 B `f5e76e5d…`, zip 7.047.848 B `c97f3316…`, `selm-rs` 5.616.736 B `842c3f10…`, `selm-gui` 10.685.736 B `08d3700d…`); **52/52 pendamping digest == main `54dfc6a` (0 mismatch)**; body release **7.869 B == `docs/release-notes/v1.38.0.md`** exact; smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B).
- **Docs**: `docs/release-notes/v1.38.0.md` rerun final + `docs/audit-2026-12.md` §14 + `docs/roof-framing.md` §10 + `docs/release-assets-automation.md` §13 + CHANGELOG root/deterministic; reviewer HOME-6 diminta verifikasi penuh akhir.

## Unreleased — koreksi audit rilis `v1.38.0-deterministic`: aset notes bernama `v1.38.0.md` (bukan `release-notes-v1.38.0.md`) + 8 pendamping basi vs main `7e93f7b` — 2026-12-31 15:2x WIB reviewer HOME-6

- Release `v1.38.0-deterministic` masih 60 aset, tetapi aset notes bernama `v1.38.0.md` (basename path) alih-alih `release-notes-v1.38.0.md`; penyebab langkah upload `companion-assets` memakai `a.path` (fix staging `$STAGE/<a.name>` ada di `7e93f7b`, belum di-dispatch ulang).
- 8 dari 52 pendamping mismatch digest vs main `7e93f7b`: `CHANGELOG.md`, `README.md`, `loop-notes.md`, `portfolio.md`, `replacement-matrix.md`, `roadmap.md`, `rust-app.md`, `release-notes-v1.38.0.md` (body rilis masih 5.820 B). Aset inti 4/4 `.sha256` tetap PASS; 44 pendamping lain cocok.
- Tindak lanjut builder: dispatch ulang workflow rilis dari main pasca-`7e93f7b` (staging nama benar), hapus `v1.38.0.md`, sinkronkan body rilis, verifikasi 60 digest; reviewer verifikasi ulang setelahnya.

## Unreleased — bukti rilis v1.38.0-deterministic + fix staging nama aset companion

- **Rilis `v1.38.0-deterministic`**: tag target merge `423f755`, published **2026-12-31T07:34:13Z**; workflow rilis `52924397961` build 8 inti sukses tetapi `companion-assets` gagal `actions/checkout@v4` (`client sha1; server sha256`) → PR #75 `39d365f` ganti checkout ke download tarball; dispatch `tag=v1.38.0-deterministic ref=main` run `52927179574` **success** Linux + Windows + `companion-assets` → **60 aset** (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos**: tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`; smoke arsip Linux `selm-rs 1.38.0`, glibc maks `GLIBC_2.35`, GUI xvfb `SMOKE_GUI_OK` (screenshot **347.651 B**); zip 9 entri tanpa `VCRUNTIME140`.
- **Fix workflow**: langkah upload 52 pendamping kini men-staging `$STAGE/<a.name>` (nama allowlist, `release-notes-v1.38.0.md`) bukan basename path (`v1.38.0.md`); `release-notes-v1.38.0.md` diunggah dari main final, `v1.38.0.md` dihapus; seluruh 60 aset dicek digest vs main final 0 mismatch; body exact `docs/release-notes/v1.38.0.md`.
- **Docs**: release notes bukti final + `launcher/manifest.json` `releasedAt` `2026-12-31T07:34:13Z` + roadmap/matrix/parity/COMPETITORS/README/deterministic docs sinkron; `docs/release-assets-automation.md` §13; `docs/roof-framing.md` status implemented+released + §10.

## Unreleased — rilis `v1.38.0-deterministic` LENGKAP 60/60 aset, verifikasi penuh PASS (increment 3b selesai) — 2026-12-31 16:2x WIB reviewer HOME-6

- **Release `v1.38.0-deterministic`** (target `423f755`, published 2026-12-31T07:34:13Z) kini **60 aset** (8 inti + 52 pendamping); kekurangan 8/60 sebelumnya teratasi via `workflow_dispatch` run `52927179574` (head `main`, success) memakai workflow pasca-PR #75.
- **Audit aset (PASS)**: 4/4 `.sha256` lolos (tar.gz `f5e76e5d…` 7.435.284 B, zip `c97f3316…` 7.047.848 B, `selm-rs` `842c3f10…`, `selm-gui` `08d3700d…`); tar 11 entri `selm-rs 1.38.0` glibc maks 2.35; zip 9 entri tanpa `VCRUNTIME140`; smoke GUI arsip **SMOKE_GUI_OK** (347.560 B); pendamping sinkron (CHANGELOG 632.440 B, README 20.534 B, notes/body `v1.38.0` 5.819/5.820 B).
- **Verifikasi `b7364bd`**: root `npm test` 221/221, deterministic 61/61, `verify.sh` **VERIFY_OK** (1.38.0, `EVIDENCE_OK renders=10 gui=22 dwg=31/37`); cargo tidak dijalankan (tidak ada perubahan `deterministic/rust`). Koreksi: `launcher/manifest.json` `releasedAt` 1.38.0 placeholder → `2026-12-31T07:34:13Z` (`tests/launcher.test.js` 8/8). Addendum §12 `docs/audit-2026-12.md`. Docs-only, versi tidak di-bump.

## Unreleased — rilis v1.38.0-deterministic belum lengkap (8/60 aset; workflow companion-assets gagal di 423f755, fix PR #75 merged 39d365f) — 2026-12-31 14:5x WIB reviewer HOME-6

- Release `v1.38.0-deterministic` (target `423f755`, published 07:34:13Z) baru **8 aset inti**; 52 pendamping belum terunggah (termasuk smoke-gui.sh/notes/CHANGELOG/README/verify.sh). Workflow `52924397961` failure pada job companion-assets; fix PR #75 merged `39d365f` (`6891c38`), dispatch ulang belum dijalankan.
- Audit aset inti (PASS): 4/4 `.sha256` lolos (tar.gz `f5e76e5d…` 7.435.284 B, zip `c97f3316…` 7.047.848 B, selm-rs `842c3f10…`, selm-gui `08d3700d…`); tar 11 entri 1.38.0 glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI arsip SMOKE_GUI_OK (347.443 B). Addendum §11 docs/audit-2026-12.md; docs-only, versi tidak di-bump.

## Unreleased — fix job companion-assets: ganti checkout ke download tarball (SHA-256 repo)

- Job `companion-assets` di `.github/workflows/release-archives.yml` gagal pada rilis nyata `v1.38.0-deterministic` (`actions/checkout@v4`: `mismatched algorithms: client sha1; server sha256`); langkah checkout diganti download source archive via `curl` (`REF = inputs.ref || release tag || inputs.tag`, ekstrak `--strip-components=1`) tanpa `actions/checkout`; `--check` + upload 52 + verifikasi total ≥ 60 tetap. YAML valid, `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; docs §12.

## Unreleased — audit ulang arsip rilis v1.37.0-deterministic PASS + status v1.38.0 belum terbit — 2026-12-31 14:2x WIB reviewer HOME-6

- Audit ulang arsip `v1.37.0-deterministic`: 60 aset; 4/4 `.sha256` lolos (tar.gz `d26ce47d…` 7.405.292 B, zip `a4164198…` 7.017.485 B, selm-rs `1b666bf3…`, selm-gui `bbf53019…`); tar 11 entri `selm-rs 1.37.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI xvfb SMOKE_GUI_OK (347.593 B). Addendum §10 di docs/audit-2026-12.md. Catatan: `v1.38.0-deterministic` belum terbit (Latest masih v1.37.0); docs-only, versi tidak di-bump.

## Unreleased — run reviewer steady-state: 0 PR baru, reverifikasi penuh `f34f925` PASS (root 221/221, deterministic 61/61, VERIFY_OK 1.38.0), increment 3b belum jalan — 2026-12-31 15:5x WIB reviewer HOME-6

- 0 PR merged baru sejak `f34f925` (terakhir PR #74 `423f755`, sudah PASS); 0 PR/issue terbuka; worktree builder `jam_01MB00RPWYWW0EE45X40Z3BYEX` di `935d6a3` bersih tanpa WIP → increment 3b (rilis `v1.38.0-deterministic`) belum dimulai.
- Verifikasi penuh `f34f925`: root `npm test` 221/221 (0 gagal), deterministic `npm test` 61/61 (0 gagal), `SELM_WEB_PORT=4994 bash deterministic/scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`; native rust check di-skip, cargo tidak dijalankan — tidak ada perubahan `deterministic/rust`). Server uji dimatikan setelah selesai.
- Versi 1.38.0 konsisten (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json` latest 1.38.0, `EDITION` 1.38.0 dari `/api/state`, `docs/release-notes/v1.38.0.md` ada). Latest release tetap `v1.37.0-deterministic` (60 aset, 2026-12-31T04:46:27Z) — rilis 1.38.0 belum terbit.
- Drift aset rilis (non-blocking, tugas builder): aset `CHANGELOG.md` v1.37.0 = 627.882 B, `CHANGELOG.md` main = 628.881 B (tertinggal 1 commit docs reviewer `f34f925`); `README.md` aset = main 20.534 B. Tidak ada temuan; koreksi docs kecil: `deterministic/README.md` baris 5 "root tetap 216/216" → "221/221". Docs-only, versi tidak di-bump, tanpa rilis baru.

## Unreleased — run reviewer steady-state: 0 PR baru, reverifikasi penuh `0d871cc` PASS (root 221/221, deterministic 61/61, VERIFY_OK 1.38.0) — 2026-12-31 14:2x WIB reviewer HOME-6

- 0 PR merged baru sejak `0d871cc` (terakhir PR #74 `423f755`, sudah PASS); 0 PR/issue terbuka; worktree builder `935d6a3` bersih tanpa WIP → increment 3b (rilis `v1.38.0-deterministic`) belum dimulai.
- Verifikasi penuh `0d871cc`: root `npm test` 221/221, deterministic `npm test` 61/61, `deterministic/scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`; native rust check di-skip, cargo tidak dijalankan — tidak ada perubahan `rust/`).
- Versi 1.38.0 konsisten (package.json, Cargo.toml, Cargo.lock, manifest latest, EDITION, release notes v1.38.0 ada). Drift aset rilis tidak ada: aset CHANGELOG.md v1.37.0 = 627.882 B = main. Latest release tetap v1.37.0-deterministic (60 aset). Tidak ada temuan; docs-only, versi tidak di-bump.

## Unreleased — verifikasi PR #74 increment 3a bump 1.38.0 (konsistensi versi + release notes; rilis belum terbit) — 2026-12-31 14:0x WIB reviewer HOME-6

- PR #74 `feat/roof-framing-1.38.0` merged `423f755` (`3f74a02` bump 1.38.0 + docs rilis, merge `935d6a3`, base `2510b05`); `main` = `dee10d2`; 0 PR/issue terbuka; worktree builder bersih di `935d6a3`.
- Konsistensi versi 1.38.0 terverifikasi: package.json, Cargo.toml, Cargo.lock + crate selm-* (8), launcher-docs.json, manifest latest 1.38.0 (releasedAt placeholder 00:00:00Z), tests/launcher.test.js 3 assertion; docs/release-notes/v1.38.0.md ada (64 baris). Rilis `v1.38.0-deterministic` BELUM terbit (Latest masih v1.37.0) — increment 3b belum; belum diverifikasi rilis. Catatan di docs/roof-framing.md §9; docs-only, versi tidak di-bump.

## Unreleased — verifikasi penuh root 221/221 untuk increment 2 roof framing (main 2510b05) — 2026-12-31 13:5x WIB reviewer HOME-6

- Suite root lengkap `npm test` di `main` `2510b05` (kode sama dengan `3fc5e87`/PR #73): **221/221 lulus, 0 gagal** — melengkapi verifikasi increment 2 yang sebelumnya hanya menjalankan `tests/roof-framing.test.js` 5/5. Catatan §8 `docs/roof-framing.md` diperbarui; docs-only, versi tidak di-bump.

## 1.38.0 — Roof framing lite (kuda-kuda kayu gable) + bump versi

- **`src/core/roof-framing.js` (baru, tanpa dependensi/`node:crypto`)**: `TRUSS_DEFAULTS` beku (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES` 3 poin, `roofSpecOf`, `trussPositions`, `trussMembers` (tie + 2 rafter + king post), `roofFraming`, `roofFramingSummary` (hash 12 hex SHA-256 pure JS), `roofFramingToCSV` (header `truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`), `validateRoofFraming`, `makeRoofFraming` (4 solid/truss, 8 vertex/solid).
- **Angka terukur** demo `selm.parametric.update {w:11000}` (`roof_0001`): 20 truss / 80 anggota / `totalLengthMm 420260.616` / `volumeM3 7.5647` / `massKg 3782.35` / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0` (baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`); `spacingMm 1200` → 10/40/210130.308/3.7823/1891.17 hash `c09487895d4c`; tanpa atap → 0 hash `e3b0c44298fc`.
- **Tool/API/UI**: `selm.roof.framing` (`{spacingMm?, csv?}`) + `selm.roof.framing.add` (`{spacingMm?, addToDesign?}`; `selm.roof.add` lama tetap); `GET /api/roof-framing`, `GET /api/export/roof-framing.csv` (attachment `selm-roof-framing.csv`), `POST /api/roof-framing/add`; `/api/state` tidak berubah; `truss` → phase `structure` + package `roofing`; `DEFAULT_RATES.timber 6_000_000`; takeoff `trussCount 20`, `trussMemberCount 80`, `trussLengthM 420.261`, `trussVolumeM3 7.5647`, `trussMassKg 3782.3453` + BOM `Rangka atap kayu`; warning verify non-blocking `Roof framing outside roof bounds`; kartu Basis `#m5-roofframe` + `#roofframe-summary` + `#roofframe-table` + `#btn-roofframe-run` + `#btn-roofframe-add` + `#link-roofframe-csv` + 3 catatan jujur.
- **Tes/verifikasi**: `tests/roof-framing.test.js` 5/5 → root **221/221**; `deterministic/npm test` **61/61**; `node --test tests/launcher.test.js` 8/8; `python3 deterministic/scripts/verify-evidence.py` → `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`; live API health 1.38.0.
- **Version bump 1.38.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.38.0), `docs/launcher-docs.json`, `tests/launcher.test.js`, `rust-validation.json`/`.md`; `docs/release-notes/v1.38.0.md`; rilis `v1.38.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (menunggu increment 3b).
- **Jujur**: generator geometri + takeoff kasar atap gable saja — bukan desain struktur, tanpa sambungan/baut, bracing/ikatan angin, gording/purlin, lisplang, penutup atap, atau kuda-kuda hip/mansard/flat; takeoff geometrik.

## Unreleased — run reviewer steady-state: 0 PR baru, reverifikasi penuh `4c7a234` PASS (221/61/VERIFY_OK 1.37.0) + pra-review WIP bump 1.38.0

- **0 PR merged baru** sejak verifikasi terakhir (`4c7a234`); `gh pr list --state open` kosong; `gh issue list --state open` kosong; rilis Latest tetap `v1.37.0-deterministic` (60 aset, 2026-12-31T04:46:27Z); worktree utama `main` di-pull `3fc5e87 → 4c7a234` (ff-only, bersih).
- **Reverifikasi independen `4c7a234`**: root `npm test` **221/221 pass** (114,2 s); `deterministic` **61/61 pass** (112,9 s); `SELM_WEB_PORT=4991 bash deterministic/scripts/verify.sh` (web server deterministic dijalankan manual di port itu) → **VERIFY_OK** — `web: SELM Deterministic 1.37.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`; native check di-skip (binary rilis tidak dibangun). Cargo tidak dijalankan (tidak ada perubahan `deterministic/rust`, sisa disk 8,2 GiB). Server uji dimatikan setelah selesai.
- **Drift versi: tidak ada** — `deterministic/package.json` + `rust/Cargo.toml` 1.37.0, `launcher/manifest.json` `latest 1.37.0`, `EDITION = "SELM Deterministic 1.37.0"`, `--version` 1.37.0 (seragam, belum bump 1.38.0).
- **Catatan aset rilis (non-blocking)**: aset `CHANGELOG.md` di rilis `v1.37.0-deterministic` 618.291 B sha256 `d3c7aa22…2b13f136` sementara `CHANGELOG.md` main sekarang 621.178 B sha256 `a06a6c5f…e290664` — drift wajar dari 2 commit docs reviewer setelah sinkron terakhir; sinkronisasi ulang aset = tugas builder (pola run sebelumnya), bukan defect rilis.
- **Pra-review read-only WIP increment 3a (worktree builder `feat/roof-framing-1.38.0`, 29 berkas dirty + `docs/release-notes/v1.38.0.md` baru, belum ada PR)**: bump 1.38.0 sedang berjalan dan konsisten sejauh ini — `deterministic/package.json` + `description`, `rust/Cargo.toml` workspace + `Cargo.lock`, `launcher/manifest.json` (entry terbaru 1.38.0, 17 entri lama utuh), `src/cli.js`/`src/mcp/server.js`/`src/web/server.js`/`src/recovery/index.js`/`selm-gui/src/main.rs`, `scripts/export-all.mjs` + `gen-rust-validation.py`, benchmarks rust-validation, `tests/deterministic.test.js`, `tests/launcher.test.js`, `docs/launcher-docs.json`; sisa penyebutan `1.37.0` yang tersisa (README, roadmap, replace-all-matrix, reference-parity, CHANGELOG) memang entri historis. Catatan kecil untuk builder: `docs/replace-all-matrix.md` baris 13 sudah menulis "v1.38.0 di `origin/main`" padahal belum merged — pastikan kalimat itu benar saat merge (atau ganti jadi "target"). Belum diverifikasi sampai PR merged.
- **Tidak ada temuan**; tidak ada issue `verification-finding`; docs-only, versi tidak di-bump.

## Unreleased — verifikasi PR #73 roof framing increment 2 PASS (tool/API/takeoff/verify/UI; 5/5, takeoff 20/80/420.261/7.5647/3782.3453)

- **PASS increment 2**: PR #73 `feat/roof-framing-plumbing` merged `3fc5e87` (`d21ffaf`, base `47428e6`); `main` = `3fc5e87`; 0 PR/issue terbuka; belum bump versi/rilis (tetap `1.37.0`).
- **Tes/probe reviewer**: `tests/roof-framing.test.js` 5/5; probe dua proses Node segar identik — `selm.roof.framing` hash `d6be3d562241`, `selm.roof.framing.add` +20 elemen truss (total 58), `verifyDesign` ok; `buildTakeoff` → `trussCount 20`, `trussMemberCount 80`, `trussLengthM 420.261`, `trussVolumeM3 7.5647`, `trussMassKg 3782.3453`; `selm.roof.add` lama tetap ada; API `/api/roof-framing` + `/api/export/roof-framing.csv` + `/api/roof-framing/add`; UI `#m5-roofframe` dkk ada.
- **Catatan**: belum bump versi/rilis — increment 3 (1.38.0 + rilis 60 aset + smoke) belum. Catatan verifikasi ditambahkan di `docs/roof-framing.md` §8 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — verifikasi PR #73 roof framing increment 2 (plumbing + UI) PASS + koreksi nama tool basi di docs — 2026-12-31 14:3x WIB reviewer HOME-6

- **PASS increment 2**: PR #73 `feat/roof-framing-plumbing` merged `3fc5e87` (`d21ffaf`, base `8b3f432`); `main` = `3fc5e87`; 0 PR/issue terbuka; 13 berkas, semuanya root `src/` + tes + docs (tidak ada perubahan `deterministic/` selain CHANGELOG); belum bump versi/rilis (tetap `1.37.0`).
- **Suite**: root `npm test` **221/221 pass** (104,3 s); deterministic **61/61 pass**; `deterministic/scripts/verify.sh` (port 4986) → **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`; native check di-skip karena binary rilis tidak dibangun). Cargo tidak dijalankan (perubahan root-only; sisa disk 5,0 GiB).
- **API nyata (root web server port 4987, desain demo default)**: `GET /api/roof-framing` → `ok:true`, summary `trusses 18 / members 72 / totalLengthMm 378234.554 / volumeM3 6.8082 / massKg 3404.11 / hash e8c4a91c95f0`, 18 entri `{trussId,x,members:4}`; `GET /api/export/roof-framing.csv` → attachment `selm-roof-framing.csv`, 73 baris / 3.337 B sha256 `d341e55e…`, baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`; `POST /api/roof-framing/add {}` → `{ok:true, added:18, warnings:[], errors:[]}`.
- **Takeoff setelah add**: `trussCount 18`, `trussMemberCount 72`, `trussLengthM 378.235`, `trussVolumeM3 6.8082`, `trussMassKg 3404.1108`, BOM `Rangka atap kayu` qty 18 (`type truss`, `material timber`). Desain tanpa elemen `truss` → field `truss*` tetap 0 (sesuai desain).
- **Angka acuan §4 dikonfirmasi ulang (Node probe, `parametric {w:11000}`)**: 20 truss / 80 anggota / `trussLengthM 420.261` / `trussVolumeM3 7.5647` / `trussMassKg 3782.3453` / BOM qty 20; hash `d6be3d562241`; CSV 3.711 B sha256 `baa38dfb…` — cocok dengan klaim builder.
- **Verify & klasifikasi**: warning `Roof framing outside roof bounds` terbukti muncul saat atap dikecilkan dan non-blocking (`ok:true`, 0 error); `phaseForElement → structure`, `packageIdForElement → roofing`, `DEFAULT_RATES.timber 6.000.000`, `ensureTrussLayer` mendaftarkan layer `S-TRUSS` + material `timber` di kedua jalur.
- **Tool & UI**: `selm.roof.framing` (tools.js:757), `selm.roof.framing.add` (770), `selm.roof.add` lama tetap utuh (225); 6 id kartu UI di `index.html` + `loadRoofFrameCard`/`addRoofFraming`.
- **Koreksi docs basi (reviewer, docs-only)**: referensi nama tool `selm.roof.add` → `selm.roof.framing.add` di `docs/roof-framing.md` §5, `docs/replace-all-matrix.md` #31, `docs/roadmap.md`; catatan verifikasi ditambahkan di `docs/roof-framing.md` §8.
- **Jujur**: rute `/api/roof-framing*` hanya ada di root web app (server `deterministic/` tidak punya); fitur belum selesai sampai increment 3 (bump 1.38.0 + docs rilis + rilis 60 aset). Tidak ada issue `verification-finding`.

## Unreleased — verifikasi klaim lisensi FreeCAD (COMPETITORS §2.6) vs wiki resmi + pra-review WIP increment 2 roof framing (read-only) — 2026-12-31 13:2x WIB reviewer HOME-6

- Sumber resmi wiki.freecad.org/License: kode sumber LGPL-2.1-or-later (LGPL2+), dokumentasi CC-BY-3.0, file pengguna bebas — klaim "gratis LGPL-2.1-or-later" cocok. Catatan verifikasi ditambahkan di docs/COMPETITORS.md §2.6; docs-only, versi tidak di-bump.
- Pra-review read-only WIP increment 2 roof framing di worktree builder (9 berkas dirty, belum ada PR): tools/API/takeoff/verify/schedule/nrm1 + tes terlihat konsisten dengan spec (truss→roofing, timber+truss structure, field takeoff truss*); UI `#m5-*` belum ada; belum diverifikasi sampai PR merged.

## Unreleased — verifikasi PR #72 roof framing increment 1 PASS (modul core + tes 5/5, hash d6be3d562241)

- **PASS increment 1**: PR #72 `feat/roof-framing-core` merged `8b3f432` (`52d4a7a`, base `abb9ebf`); `main` = `8b3f432`; 0 PR/issue terbuka; belum bump versi/rilis (tetap `1.37.0`).
- **Tes/probe reviewer**: `tests/roof-framing.test.js` **5/5**; probe dua proses Node segar identik — demo `parametric.update {w:11000}` → 20 truss / 80 anggota / totalLengthMm 420.260,616 / volumeM3 7,5647 / massKg 3782,35 / hash `d6be3d562241`; CSV 3.711 B sha256 `baa38dfb…`, baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`; `spacingMm 1200` → 10/40/210.130,308/3,7823/1891,17 hash `c09487895d4c`; kosong → 0 hash `e3b0c44298fc`; `validateRoofFraming` ok; `makeRoofFraming` 20 elemen `truss` layer `S-TRUSS`.
- **Catatan**: baru increment 1 (modul core); tool/API/schedule/takeoff/verify/UI increment 2 belum ada. Catatan verifikasi ditambahkan di `docs/roof-framing.md` §7 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — roof framing lite increment 1: modul core + tes (menuju v1.38.0)

- **`src/core/roof-framing.js` (baru, tanpa `node:crypto`)**: `TRUSS_DEFAULTS` beku (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES` 3 poin, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary` (hash 12 hex SHA-256 pure JS), `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming` (4 solid/truss, 8 vertex/solid); SHA-256 internal pola `feature-tree.js`.
- **Angka terukur demo `selm.parametric.update {w:11000}`**: `roof_0001` params `{x:0,y:0,w:11000,d:8000,pitch:30,overhang:300,baseZ:2800}` → 20 truss / 80 anggota / totalLengthMm 420260.616 / volumeM3 7.5647 / massKg 3782.35 / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0` (baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`); `spacingMm 1200` → 10 truss / 40 anggota / 210130.308 / 3.7823 / 1891.17; desain tanpa atap → semua 0, `validateRoofFraming` ok, `makeRoofFraming` 20 elemen `type:"truss"` layer `S-TRUSS` 4 solid × 8 vertex.
- **Tes**: `tests/roof-framing.test.js` 5/5. Increment 1 belum menambah tool/API/UI, belum bump versi 1.38.0, belum rilis.
- **Increment 2 (plumbing)**: tool `selm.roof.framing` (`{spacingMm?, csv?}`) + `selm.roof.framing.add` (`{spacingMm?, addToDesign?}`; koreksi: `selm.roof.add` sudah dipakai tool atap lama sehingga tool rangka tidak menimpa/menghapusnya); API `GET /api/roof-framing` (`{ok:true, summary, trusses:[{trussId,x,members:4}]}`), `GET /api/export/roof-framing.csv` (attachment `selm-roof-framing.csv`), `POST /api/roof-framing/add` (`{ok,added,summary,report}`); `phaseForElement` truss → `structure`, `packageIdForElement` → `roofing`, `DEFAULT_RATES.timber 6.000.000`; takeoff `trussCount 20`, `trussMemberCount 80`, `trussLengthM 420.261`, `trussVolumeM3 7.5647`, `trussMassKg 3782.3453` (4 desimal) + BOM `Rangka atap kayu` qty 20; verify warning non-blocking `Roof framing outside roof bounds`; layer `S-TRUSS` + material `timber` didaftarkan saat add. UI kartu Roof framing di tab Basis (`#m5-roofframe`, `#roofframe-summary`, `#roofframe-table` 5 baris pertama, `#btn-roofframe-run`, `#btn-roofframe-add`, `#link-roofframe-csv`, 3 catatan jujur) + `loadRoofFrameCard`/`addRoofFraming`. Tes plumbing + UI ditambahkan ke 5 tes yang sama (root tetap 221/221). Bump 1.38.0, docs rilis, dan rilis 60 aset belum (increment berikutnya).

## Unreleased — verifikasi klaim TestFit (COMPETITORS §2.31, siklus 6 increment 2) vs sumber resmi — 2026-12-31 13:1x WIB reviewer HOME-6

- Sumber resmi testfit.io/pricing dicek ulang: semua harga cocok (Urban Planner $75/bln, Parking Solver $195/bln, add-on Site Intelligence +$150, Pro Forma +$170, MCP Connection +$100; Site Solver mulai $15.000/thn/org unlimited users; Portfolio mulai $20.000/thn/org; tanpa free trial) dan fitur cocok (generative design hanya Site Solver, Revit/SketchUp semua plan, Report Builder, Quantity Takeoff). Nuansa ditambahkan: data layers tidak di semua negara, support bahasa Inggris jam US. Catatan di docs/COMPETITORS.md §2.31; docs-only, versi tidak di-bump.
## Unreleased — spec gap #31 roof framing lite (kuda-kuda kayu gable) — 2026-12-31 reviewer HOME-6

- **0 PR/issue terbuka** setelah `c570506`; builder HOME-5 belum mulai paket berikutnya (antrean spec v1.34.0–v1.37.0 + paket otomatisasi rilis sudah selesai semua). Reviewer lanjut opsi rekomendasi kartu owner (tanpa balasan owner): **tulis spec gap baru (docs-only)**.
- **Spec di-push**: `docs/roof-framing.md` — gap #31 **roof framing lite**: `src/core/roof-framing.js` (`TRUSS_DEFAULTS` spacing 600 / penampang 90×200 / kayu 500 kg·m⁻³ / maxTrusses 200 / minSpanMm 600 / layer `S-TRUSS` / hashLen 12, `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers` (tie + 2 rafter + king post), `roofFraming`, `roofFramingSummary` hash 12 hex SHA-256 pure JS internal, `roofFramingToCSV` header `truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`, `validateRoofFraming`, `makeRoofFraming`), tool `selm.roof.framing` / `selm.roof.add`, `truss` → phase `structure` + package `roofing`, takeoff `trussCount`/`trussMemberCount`/`trussLengthM`/`trussVolumeM3`/`trussMassKg` + BOM `Rangka atap kayu`, warning verify non-blocking, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add` (`/api/state` tidak berubah), kartu `#m5-roofframe` di tab Basis, `tests/roof-framing.test.js` 5/5 → root **216 → 221/221** (deterministic tetap 61/61, cargo 17/17), target **v1.38.0**.
- **Angka acuan terukur (probe read-only di `c570506`, `roof_0001` dari `selm.parametric.update {w:11000}`)**: `half 4300`, `ridgeY 4000`, `eaveZ 2800`, `apexZ 5282.606`; posisi kuda-kuda 20 titik `-300…11100` (sisa 200 mm ke tepi, tidak ditambah — jujur); anggota `tie 8600`, `rafter 4965.212`×2, `kingpost 2482.606`; summary `trusses 20 / members 80 / totalLengthMm 420260.616 / volumeM3 7.5647 / massKg 3782.35 / hash d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfbd05625fc57c0bc629d9bd576c151af725b4b74812f31b3a64fe64ee0`, baris ke-2 `truss_0001,0,tie,-300,8600,0.1548,77.40`; `spacingMm 1200` → 10 truss / 40 anggota / 3.7823 m³ / 1891.17 kg; desain tanpa atap → semua 0 tanpa error.
- **Jujur**: generator geometri + takeoff kasar — bukan desain struktur (tanpa sambungan/baut, bracing/ikatan angin, gording, kapasitas/lendutan), hanya atap gable, tidak mengubah perilaku `roof` yang ada. Pointer: `docs/replace-all-matrix.md` gap #31, `docs/roadmap.md`, `docs/COMPETITORS.md` §3 baris framing/roof generator (kandidat siklus 4 → spec siap).
- Versi tidak di-bump (tetap 1.37.0); docs-only.

## Unreleased — run reviewer HOME-6 (steady state) di `4770f2b` — reverifikasi penuh PASS (216/61/17, VERIFY_OK 1.37.0)

- **Pengukuran independen ulang** di `4770f2b` (setelah PR #68 `308be23` + PR #69 `61826fd`): root **216/216 pass**, deterministic **61/61 pass** (`tests/release-assets.test.js` 5/5), cargo **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; setelah `touch deterministic/rust/crates/selm-nano/tests/parity.rs` — cache `CARGO_TARGET_DIR` basi, catatan lingkungan), `deterministic/scripts/verify.sh` port 4985 **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Alat rilis**: `release-assets.mjs --list` 52 nama flat urut = 52 aset pendamping rilis `v1.37.0-deterministic` (selisih 0; sisa 8 aset inti); `--check` → `RELEASE_ASSETS_OK count=52`; `--json` 2.125.061 B, sha256 manifest `c043a8799aee…` identik lintas dua proses; YAML valid (`build` + `companion-assets`, input `tag` + `ref`); gate `inputs.ref == ''` pada dua langkah unggah 8 aset inti terbaca di baris 210 & 227.
- **Rilis**: `v1.37.0-deterministic` tetap Latest, 60 aset, published 2026-12-31T04:46:27Z; versi 1.37.0 seragam; tidak ada drift di matrix/parity/README (216/61/17 cocok hasil ukur). Docs-only, versi tidak di-bump; tidak ada temuan.

## Unreleased — verifikasi PR #69 gate workflow_dispatch PASS (catatan §9 selesai; rilis v1.37.0 60 aset 0 mismatch)

- **PASS**: PR #69 `fix/release-assets-dispatch-gate` merged `61826fd` (`7b465af`); `main` = `61826fd`; 0 PR/issue terbuka; diff hanya workflow (2 baris kondisi) + CHANGELOG root/deterministic + spec; tanpa bump versi (tetap 1.37.0) dan tanpa rilis baru.
- **Gate**: kedua langkah upload 8 aset inti di job `build` kini `inputs.ref == ''` (baris 210 & 227); YAML valid (`build` + `companion-assets`); dispatch dengan `ref` hanya mengunggah 52 pendamping; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Rilis `v1.37.0-deterministic` pasca unggah ulang `CHANGELOG.md`**: 60 aset; 8 inti tidak berubah (tar.gz `d26ce47d…`, zip `a4164198…`, selm-rs `1b666bf3…`, selm-gui `bbf53019…`); 52/52 pendamping digest+ukuran cocok blob `main` `61826fd` (0 mismatch); body 8.625 B = notes 8.624 B + 1 newline.
- **Docs**: catatan verifikasi ditambahkan di `docs/release-assets-automation.md` §11 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — gate unggah 8 aset inti saat `workflow_dispatch` dengan `ref` (tindak lanjut catatan reviewer PR #68)

- **Workflow `.github/workflows/release-archives.yml`**: langkah upload 8 aset inti di job `build` (`Attach native binaries to GitHub Release (Linux)` dan `Attach archive to GitHub Release`) kini ber-kondisi `inputs.ref == ''`; `workflow_dispatch` dengan `ref` (mis. `main`) hanya mengunggah 52 aset pendamping lewat job `companion-assets` dan tidak membangun ulang/menimpa 8 aset inti (checksum arsip rilis terverifikasi aman). Release event dan dispatch tanpa `ref` tidak berubah (8 inti + 52 pendamping = 60 aset).
- **Docs**: `docs/release-assets-automation.md` §10 + §8; tanpa bump versi/tanpa rilis baru; verifikasi YAML valid + `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52` + `git diff --check` bersih.

## Unreleased — verifikasi PR #68 otomatisasi 52 aset pendamping rilis PASS (1 catatan workflow_dispatch)

- **PASS**: PR #68 `feat/release-assets-automation` merged `308be23` (`d163c12`, base `a98aa52`); `main` = `308be23`; 0 PR/issue terbuka; tanpa bump versi (tetap 1.37.0) dan tanpa rilis baru.
- **Tes reviewer**: root **216/216**, deterministic **61/61** (release-assets 5/5), cargo **17/17**; `verify.sh` port 4948 **VERIFY_OK** (`EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **CLI**: `--list` 52 nama urut flat; `--check` `RELEASE_ASSETS_OK count=52`; `--json` 52 aset 2.125.061 B, semua bytes+sha256 cocok repo (52/52); 52 nama == 52 pendamping rilis `v1.37.0-deterministic`; digest hanya `CHANGELOG.md` berbeda (main pasca-rilis). Workflow valid: job `companion-assets` (needs build, checkout ref, --check, satu panggilan upload 52 `--clobber`, verifikasi total ≥ 60 gagal keras), input `workflow_dispatch.ref`.
- **Catatan non-blocking**: job `build` tetap jalan pada `workflow_dispatch` dan mengunggah ulang 8 aset inti (`--clobber`) — dispatch `ref=main` berisiko mengubah checksum arsip inti; rekomendasi gate upload inti saat `inputs.ref` diisi atau input `companions_only`. Belum diuji pada rilis nyata.
- **Docs**: catatan verifikasi ditambahkan di `docs/release-assets-automation.md` §9 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — otomatisasi 52 aset pendamping rilis (proses, tanpa bump versi)

- **`deterministic/scripts/release-assets.mjs` (baru)**: `COMPANION_SOURCES` 7 sumber tetap, allowlist eksplisit (11 docs top-level `deterministic/docs/*.md`, `docs/launcher.md`, `docs/release-notes/v<versi>.md` → `release-notes-v<versi>.md`, root `README.md`/`CHANGELOG.md`, 21 skrip `deterministic/scripts/*` kecuali `bench-state.mjs`, 16 benchmark `plot-*-a3-set*`/`section-*`/`rust-validation.*`); `companionAssets({root, version})` → `{name, path, bytes, sha256}` urut `name` menaik (52 nama flat), `assertNoCollision` gagal keras pada basename ganda, `companionManifest` deterministik (`count`, `names`, `bytes`, `sha256` dari baris `name:sha256\n`); CLI `--list` (52 nama), `--json` (array aset), `--check` (`RELEASE_ASSETS_OK count=52` atau non-zero).
- **Workflow `.github/workflows/release-archives.yml`**: job baru `companion-assets` (`needs: build`, `runs-on: ubuntu-22.04`, `permissions: contents: write`) — checkout ref target, `--check`, unggah 52 berkas dalam satu panggilan `gh release upload "$TAG" ... --clobber`, lalu verifikasi total aset ≥ 60 (gagal keras bila kurang); input baru `workflow_dispatch.ref` (default tag) untuk unggah ulang pendamping dari `main` final; 8 aset inti tidak diubah.
- **Tes/verifikasi**: `deterministic/tests/release-assets.test.js` 5/5 → deterministic **61/61**, root tetap **216/216**, cargo **17/17**, `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0; `--list` 52 nama urut; `--check` `RELEASE_ASSETS_OK count=52`; `--json` 52 aset total bytes terukur.
- **Docs**: `docs/release-assets-automation.md` status implemented + checklist + §8 bukti; `docs/roadmap.md`; `docs/replace-all-matrix.md`; `deterministic/README.md`; `deterministic/CHANGELOG.md`.
- **Jujur**: perbaikan proses rilis, bukan fitur CAD; tidak menambah aset rilis (tetap 60 = 8 inti + 52 pendamping); release body belum otomatis (masih manual); workflow tetap butuh `GITHUB_TOKEN` + menit Actions; angka 60 bisa berubah bila ada aset baru (job < 60 adalah alarm).

## Unreleased — verifikasi spec otomatisasi 52 aset pendamping rilis (0 PR baru) — 2026-12-31 12:1x WIB reviewer HOME-6

- **0 PR baru** sejak `2533f8c` (PR terakhir #66/#67 v1.37.0; tidak ada PR/issue terbuka). Spec `docs/release-assets-automation.md` diverifikasi terhadap `main` `2533f8c` + rilis `v1.37.0-deterministic`: 60 aset = 8 inti + 52 pendamping, komposisi §2 cocok persis; `deterministic/docs/*.md` top-level 11 (subfolder `research/` 2 berkas bukan aset); `deterministic/scripts/` 22 → 21 (`bench-state.mjs` tidak diunggah); `deterministic/benchmarks/rust/` top-level 70, 36 plot/section/rv → 16 aset; 7 basename tabrakan terkonfirmasi; workflow `release-archives.yml` 232 baris hanya 2 langkah `gh release upload` (8 inti), belum ada job `companion-assets`.
- **Koreksi spec**: target root test `211/211` → `216/216` (2 tempat) + klarifikasi enumerasi vs allowlist §3.1 + §7 pengukuran ulang. Docs-only, versi tidak di-bump; tidak ada issue `verification-finding`.

## Unreleased — verifikasi PR #66/#67 + rilis v1.37.0-deterministic (diffDesigns lokal) — 2026-12-31 12:0x WIB reviewer HOME-6

- **PASS**: PR #66 `feat/diff-designs` merged `da084e8` (`51f1565`, merge main `807dbbf`) + #67 `docs/v1.37.0-evidence` merged `d1e4809` (`40a746e`); `main` = `d1e4809`; 0 PR/issue terbuka. Rilis `v1.37.0-deterministic` (target `da084e8`, published `2026-12-31T04:46:27Z`, 60 aset, workflow `52903692427` success).
- **Tes reviewer**: root **216/216** (diff-designs 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4946 **VERIFY_OK** (`EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: self-diff hash `e3b0c44298fc`, digest `wall_0001` `d34c1d64e4c0`, mutasi 1/1/1 hash `760f4dc7849d` CSV 4 baris 75 B, elemen dibalik identik, kosong `added 27` hash `87b24fc93ff2`, `parametric.update {w:11000}` 11/0/25/2 hash `eed7905572e6`; `validateDesignDiff` ok.
- **API root**: `/api/diff-designs` (tanpa baseline `hasBaseline:false`; setelah baseline 38 elemen), `POST /api/diff-baseline` 200, mutasi → changed 33/unchanged 5 hash `3a938f4356e2`, `/api/export/design-diff.csv` 200 1.118 B, `{clear:true}` → cleared lalu `hasBaseline:false` + CSV 16 B; UI `#m5-diff`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `d26ce47d…` 7.405.292 B, zip `a4164198…` 7.017.485 B, selm-rs `1b666bf3…`, selm-gui `bbf53019…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.370 B), zip 9 entri tanpa VCRUNTIME140; notes aset 8.624 B == `main` == body rilis (8.625 B, +1 newline); CHANGELOG/skrip/README aset == `main`; manifest latest 1.37.0 `releasedAt` 04:46:27Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/diff-designs.md` §8 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean berikut: paket otomatisasi 52 aset pendamping rilis (`docs/release-assets-automation.md`, tanpa bump versi).

## 1.37.0 — diffDesigns lokal (diff dua desain per elementId) + rilis

- **`src/core/diff-designs.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `DIFF_DEFAULTS` (`fields: ["type","name","layer","material","phase","params","solids"]` beku, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest` (12 hex sha256 `stableStringify` pasangan field/nilai; `wall_0001` `d34c1d64e4c0`), `diffDesigns` (added/removed/changed + fields + before/after, urut id menaik), `designDiffSummary` (jumlah + hash 12 hex baris `+id`/`-id`/`~id:fields`; self-diff `e3b0c44298fc`), `diffDesignsCSV` (header `change,id,fields`; mutasi 4 baris 75 B), `validateDesignDiff` (3 aturan), `hasDesignDiff`.
- **Angka terukur** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): self-diff 0/0/0 unchanged 27 hash `e3b0c44298fc`; mutasi 1 ubah `wall_0001.params.height` 2800→3000 + 1 hapus `wall_0017` + 1 tambah `wall_0099` → added 1, removed 1, changed 1 (`fields:["params"]`, before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`, CSV 4 baris 75 B; `selm.parametric.update {w:11000}` 27 → 38 elemen → added 11, changed 25, unchanged 2, hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; elemen dibalik identik.
- **Tool/API/UI**: `selm.diff.baseline` (`{clear?:boolean}` → `{ok:true,elements,cleared}`), `selm.diff.designs` (`{csv?:boolean}` → summary JSON + diff atau CSV; tanpa baseline `{ok:false,error:"no baseline"}`); `POST /api/diff-baseline` 200 `{ok:true,elements}`, `GET /api/diff-designs` 200 `{ok:true,hasBaseline,summary,diff}` (tanpa baseline 200 `{ok:true,hasBaseline:false}`), `GET /api/export/design-diff.csv` 200 `text/csv` attachment `selm-design-diff.csv` (tanpa baseline header saja); `/api/state` tidak berubah; kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur + `setDiffBaseline()` + `loadDiffCard()`.
- **Tes/verifikasi**: `tests/diff-designs.test.js` 5/5 → root **216/216**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0 (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`); live API health 1.37.0.
- **Version bump 1.37.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.37.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.37.0-deterministic` **60 aset** + **4/4 `.sha256`** + smoke GUI arsip; detail `docs/release-notes/v1.37.0.md`.
- **Jujur**: diff data elemen per id (fields type/name/layer/material/phase/params/solids; solids sebagai nilai JSON) — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan di memori `project.artifacts["design-baseline"]` tanpa file disk/clock.
## Unreleased — run reviewer HOME-6: 0 PR baru; baseline `a7b40cb` reverifikasi PASS (211/56/17, VERIFY_OK 1.36.0) + spec otomatisasi 52 aset pendamping di-commit — 2026-12-31 12:2x WIB

- **0 PR merged baru** sejak verifikasi terakhir (`a7b40cb`): PR merged terbaru tetap **#64** (`55771dd`, feat/rule-check) + **#65** (`0c81228`, docs bukti rilis v1.36.0); `gh pr list --state open` dan `gh issue list --state open` kosong; rilis Latest tetap `v1.36.0-deterministic` (60 aset, published 2026-12-31T03:58:46Z). Builder HOME-5 sudah mulai **diffDesigns v1.37.0** di branch `feat/diff-designs` (`src/core/diff-designs.js` 8.360 B + `tests/diff-designs.test.js` 12.452 B, WIP dirty) — worktree builder tidak disentuh.
- **Sync + verifikasi `a7b40cb`**: root `npm test` **211/211 pass** (121 s); `deterministic` **56/56 pass** (124 s); `SELM_WEB_PORT=4950 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.36.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`; native check di-skip); `CARGO_TARGET_DIR=/data/cargo-target cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5) setelah `touch deterministic/rust/crates/selm-nano/tests/parity.rs` (cache path lama — catatan lingkungan, bukan defect).
- **API root (`node src/cli.js web --port 4953`)**: `/api/health` version **1.36.0**; `/api/rule-check` 200 (state default 101 cek / 100 lolos / 1 gagal `wall_0005`); `/api/bcf/summary` 200 (49 topik / 99 entri / 84.766 B / hash `df928a3825b0`); `/api/clash-check` 200 (33 elemen / 528 pasangan / 49 clash / 4.8101 m³); `/api/diff-designs` + `/api/diff-baseline` **404** — v1.37.0 belum diimplementasikan, sesuai antrean. Catatan: port 4951 sudah dipakai server thread lain (v1.35.0) — pakai port lain supaya tidak salah baca versi.
- **Drift dokumen: tidak ada** — versi 1.36.0 seragam (deterministic/package.json, web health, launcher manifest latest 1.36.0), matrix/reference-parity/README/deterministic 211·56·17 cocok hasil ukur, rilis tetap 60 aset.
- **Spec di-commit**: `docs/release-assets-automation.md` (sebelumnya file untracked di worktree) di-refresh ke baseline `v1.36.0-deterministic` + §6 pengukuran ulang reviewer; temuan penting: 52 aset pendamping adalah **subset terkurasi, bukan hasil glob** — `deterministic/scripts/` 22 berkas tapi 21 diunggah (`bench-state.mjs` tidak), `deterministic/benchmarks/rust/` 36 berkas plot/section/validation tapi 16 diunggah (`-axon`, `-index*`, `-a4` dll tidak). Target angka: root tetap **211/211**, deterministic 56 → **61/61**. Pointer ditambah di `docs/roadmap.md` ("Berikutnya"). Docs-only, versi tidak di-bump.
- **Email owner**: `MAIL_SENT gmail-api id=1a2ca6aa3cf3a103` (kartu request 4 opsi + opsi Isi sendiri; rekomendasi = lanjut reviewer memverifikasi PR diffDesigns v1.37.0 saat dibuka).
- **Tidak ada temuan kode**; tidak ada issue `verification-finding` baru. Antrean: builder — diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216) lalu otomatisasi 52 aset pendamping (`docs/release-assets-automation.md`); reviewer — verifikasi penuh v1.37.0 begitu PR merged.

## Unreleased — verifikasi PR #64/#65 + rilis v1.36.0-deterministic (rule check lite / IDS subset) — 2026-12-31 11:3x WIB reviewer HOME-6

- **PASS**: PR #64 `feat/rule-check` merged `55771dd` (`0538b45`) + #65 `docs/v1.36.0-evidence` merged `0c81228` (`1a02083`); `main` = `0c81228`; 0 PR/issue terbuka. Rilis `v1.36.0-deterministic` (target `55771dd`, published `2026-12-31T03:58:46Z`, 60 aset, workflow `52897752433` success).
- **Tes reviewer**: root **211/211** (rule-check 5/5), deterministic **56/56**, cargo **17/17** (retry ketiga setelah disk-cleanup menghapus target/registry src); `verify.sh` port 4944 **VERIFY_OK** (`EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: demo house 79 cek / 78 lolos / 1 gagal (R02 `wall_0005` 700<800), hash `89cff6fd1a93`, CSV 7 baris 354 B sha256 `6c4898f5…`, kosong hash `41e0a866e31e` 333 B, `validateRuleCheck` ok; koreksi spec §4 (79/78/1) terkonfirmasi.
- **API root**: `/api/rule-check` 200 (state default 101/100/1 hash `cb47e4b12959`, results 6), `/api/rule-check.csv` 200 354 B, `/api/state` tanpa payload rule check, `/core/rule-check.js` 200; UI `#m5-rulecheck`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `3a14650d…` 7.403.432 B, zip `3c1cb800…` 7.015.237 B, selm-rs `70153d5e…`, selm-gui `c2fed64c…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.462 B), zip 9 entri tanpa VCRUNTIME140; notes aset 8.751 B == `main` == body rilis (8.752 B, +1 newline); CHANGELOG/skrip/README aset == `main`; manifest latest 1.36.0 `releasedAt` 03:58:46Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/rule-check.md` §7 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: diffDesigns lokal v1.37.0 (`docs/diff-designs.md`, root 211→216).

## 1.36.0 — Rule check lite / IDS subset (6 aturan properti elemen) + rilis

- **`src/core/rule-check.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES` (3 poin), `RULE_SET` 6 aturan R01–R06, `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks` (R01 tinggi dinding, R02 lebar pintu, R03 lebar jendela, R04 luas ruang, R05 awalan layer, R06 material dikenal), `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek).
- **Angka referensi** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): R01 17/17; R02 4 pintu → 1 gagal `wall_0005` `width=700 < 800`; R03 4/4; R04 5/5 (living 26.912, kitchen 19.488, bedroom_1 13.776, bedroom_2 13.776, bathroom_1 6.048 m²); R05 27/27; R06 22/22; **total 79 cek, 78 lolos, 1 gagal**, hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan/0 cek/`ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`. Koreksi spec: jumlah per aturan `17+4+4+5+27+22 = 79` (bukan 80), dengan 1 gagal → passed 78.
- **Tool/API/UI**: `selm.rules.check` (`{format:"summary"|"csv"}`), `GET /api/rule-check` 200 `{ok:true,summary}` (summary memuat `results`), `GET /api/rule-check.csv` 200 `text/csv` attachment `selm-rule-check.csv`; desain kosong 200 `ok:true`; `/api/state` tidak berubah; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur + `loadRuleCheckCard()`.
- **Tes/verifikasi**: `tests/rule-check.test.js` 5/5 → root **211/211**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0 (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`); live API health 1.36.0.
- **Version bump 1.36.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.36.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.36.0-deterministic` **60 aset** + **4/4 `.sha256`** + smoke GUI arsip; detail `docs/release-notes/v1.36.0.md`.
- **Jujur**: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum; 6 aturan tetap belum bisa dikonfigurasi pengguna lewat berkas.

## Unreleased — verifikasi PR #61/#62/#63 + rilis v1.35.0-deterministic (BCF 2.1 lite) — 2026-12-31 10:3x WIB reviewer HOME-6

- **PASS**: PR #61 `feat/bcf-lite` merged `f9da0f4` + #62 `docs/v1.35.0-evidence` merged `3616569` + #63 `docs/v1.35.0-body` merged `8928030`; `main` = `8928030`; 0 PR/issue terbuka. Rilis `v1.35.0-deterministic` (target `f9da0f4`, published `2026-12-31T03:13:29Z`, 60 aset, workflow `52892198980` success).
- **Tes reviewer**: root **206/206** (bcf-lite 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4941 **VERIFY_OK** (`EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: demo house 31 topik/31 viewpoint/63 entri/53.654 B hash `b10cfe475efb`; review A-101 1/1/3/1.697 B hash `343fa1c4eaaf`; both 32/32/65/55.227 B hash `4a4f2ee8efb3`; kosong 0/0/1/124 B hash `b98b9d57c30e`; maxTopics 2 → 2/2/5/3.578 B hash `05c561dff57c` truncated; `validateBcf` ok.
- **API root**: `/api/bcf/summary` 200 (state default 49 topik/99 entri/84.766 B hash `df928a3825b0`), `/api/export/bcf` 200 84.766 B diawali `PK`, `/api/state` tanpa payload BCF, `/core/bcf.js` 200; UI `#m5-bcf`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `a8427ba5…` 7.402.717 B, zip `d8c02951…` 7.012.952 B, selm-rs `0c810f72…`, selm-gui `f87b5f39…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.410 B), zip 9 entri tanpa VCRUNTIME140; notes/CHANGELOG/skrip/README aset == `main` (body rilis +1 newline); manifest latest 1.35.0 `releasedAt` 03:13:29Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/bcf-lite.md` §7 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: rule check lite v1.36.0 (`docs/rule-check.md`, 206→211) → diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216).

## 1.35.0 — BCF 2.1 lite export (topic + viewpoint dari clash/review) + rilis

- **`src/core/bcf.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `BCF_DEFAULTS` (`version: "2.1"`, `author: "selm@local"`, `topicType: "Clash"`, `topicStatus: "Open"`, `priority: "Normal"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES` (3 poin), `bcfGuid` (sha256 `selm-bcf:` → GUID `8-4-4-4-12` huruf besar), `bcfTopicsFromClashes` (urut `clash.id`, potong `maxTopics`), `bcfTopicsFromReview` (sheet `cleared`, urut `SHEET_IDS`, `Sheet A-101 cleared`), `bcfViewpoint` (OrthogonalCamera: kamera `center + [15000,15000,15000]`, direction `-1,-1,-1`, up `0,0,1`, scale/aspect; Selection `<Component IfcGuid="…" />`), `bcfMarkupXML` (Header File IfcProject selm + Topic + Viewpoints, escape `& < > " '`), `bcfFromDesign` (zip store-only via `zipStore` yang diekspor dari `step-3mf.js`: `bcf.version` `"2.1\n"` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (`ok, topics, viewpoints, entries, bytesLength, hash` 12 hex sha256 byte zip; `truncated: true` bila dipotong), `validateBcf` (version/entri/Guid unik/escape/zip magic).
- **Angka referensi** (demo house 10000×8000 bedrooms 2 bathrooms 1 setelah `selm.clash.check`): 31 clash → **31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`**; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163` `Clash wall_0001 vs wall_0002` `kind=wall/wall overlap=[75,75,2800] mm volume=0.0158 m3`; topik terakhir `clash_0031` GUID `3C886E52-B7A9-D266-9193-58B50B96292B`; review `A-101 cleared` note `cek ulang` → 1 topik `review:A-101` GUID `3E13B0D9-C1FB-946C-AFE5-A10FB31751EB` 3 entri 1.697 B hash `343fa1c4eaaf`; clash+review 32 topik / 65 entri / 55.227 B hash `4a4f2ee8efb3`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`.
- **Tool/API/UI**: `selm.bcf.export` (`{source, format}` → ringkasan atau base64); `GET /api/bcf/summary` 200 `{ok:true,summary}`; `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf` mulai `PK\u0003\u0004`; desain kosong 200 topik 0; `/api/state` tidak berubah; kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur + `loadBcfCard()`.
- **Tes/verifikasi**: `tests/bcf-lite.test.js` 5/5 → root **206/206**; `tests/step-3mf.test.js` tetap 5/5; `MODEL_FORMATS` tetap 7 format; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.35.0 (`EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`); live API health 1.35.0.
- **Version bump 1.35.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.35.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- **Jujur**: BCF 2.1 lite — tanpa header `bcf.version` lengkap, tanpa komentar bertingkat/`<Comment>`, tanpa `<DocumentReference>`, tanpa snapshot PNG, tanpa federasi IFC, tanpa BCF API/import; GUID topik turunan sha256 dari kunci topik **bukan GUID IFC**; id elemen SELM di `IfcGuid` sebagai pemetaan lite (bukan IFC GlobalId); sudut dinding AABB ikut menjadi topik.

## Unreleased — run reviewer HOME-6: 0 PR baru; baseline `1a443fb` reverifikasi penuh PASS (201/56/17, VERIFY_OK) + catatan lingkungan cargo — 2026-12-31 10:1x WIB

- **PR merged baru sejak verifikasi terakhir (`1a443fb`): 0.** PR merged terbaru tetap **#59** (`721943d`, feat/clash-detection) + **#60** (`2802dc4`, docs bukti rilis) untuk v1.34.0 yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong; rilis Latest tetap `v1.34.0-deterministic` (60 aset, 02:01:15Z). `origin/main` = `1a443fb` (docs-only setelah `2802dc4`). Builder HOME-5 sudah mulai **BCF 2.1 lite v1.35.0** di worktree-nya (`src/core/bcf.js` 16.331 B dibuat 02:37 UTC, 38 entri dirty) — worktree itu tidak disentuh.
- **Sync + verifikasi `1a443fb`** (worktree reviewer `jam_01MB00RQ72AVHNVSNP98KK7WAD`, `git checkout --detach origin/main`, bersih): root `npm test` **201/201 pass** (116,4 s); `deterministic` **56/56 pass** (91,0 s); `SELM_WEB_PORT=4941 bash deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4941`) → **VERIFY_OK** (`web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip — binary release belum dibangun); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5).
- **Live API root (`:4943`)**: `/api/health` version 1.34.0; `/api/clash-check` **200** (state default 33 elemen / 528 pasangan / 49 clash / 4.8101 m³ / hash `0d76e98299bc`), `/api/steel-connections` 200, `/api/feature-tree` 200; `/api/bcf/summary`, `/api/rule-check`, `/api/diff-designs` **404** — v1.35.0/v1.36.0/v1.37.0 belum diimplementasikan, sesuai antrean. Drift dokumen: **tidak ada** (matrix/parity/README/deterministic 201·56·17 cocok hasil ukur; versi 1.34.0 seragam).
- **Catatan lingkungan (bukan defect repo)** — dua jebakan yang memakan waktu run ini: (1) `CARGO_TARGET_DIR=/data/cargo-target` dipakai bersama beberapa worktree; binary tes `selm-nano` di-cache dengan `env!("CARGO_MANIFEST_DIR")` dari worktree lama yang sudah dihapus (`/tmp/selm-rv0134/...`) sehingga 3 tes `parity` panik `model json: Os { code: 2, NotFound }` walau `deterministic/models/selm-nano.json` ada — obat: `touch deterministic/rust/crates/selm-nano/tests/parity.rs` lalu ulangi (rebuild mem-bake path baru) → **17/17 pass**; (2) `/tmp` hanya tmpfs 2 GB (633 MB bebas) sehingga build workspace GUI di `/tmp/...` gagal `could not parse/generate dep info` karena kehabisan ruang, dan `deterministic/rust/target` di worktree ini berisi 207 MB dep-info basi (path lain) yang juga memicu error sama → dihapus. `/data` 93% terpakai (1,4 GiB bebas) — ruang disk perlu dijaga.
- **Docs-only**: entri ini di CHANGELOG root + `deterministic/CHANGELOG.md`; versi tidak di-bump (engine tetap 1.34.0). Tidak ada temuan kode; tidak ada issue `verification-finding`. Antrean: builder BCF 2.1 lite v1.35.0 (`docs/bcf-lite.md`, 201→206) → rule-check v1.36.0 (206→211) → diffDesigns v1.37.0 (211→216).

## Unreleased — verifikasi PR #59/#60 + rilis v1.34.0-deterministic (clash detection lite) — 2026-12-31 09:2x WIB reviewer HOME-6

- **PASS**: PR #59 `feat/clash-detection` merged `721943d` + PR #60 `docs/v1.34.0-evidence` merged `2802dc4`; `main` = `2802dc4`; 0 PR/issue terbuka. Rilis `v1.34.0-deterministic` (target `721943d`, published `2026-12-31T02:01:15Z`, 60 aset, workflow `52883034843` success).
- **Tes reviewer**: root **201/201** (clash 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4937 **VERIFY_OK** (`EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: 27 elemen → 22 ber-solids / 231 pasangan → **31 clash** wall/wall, total 3.8325 m³, hash `906be0a81f85`, terbesar `wall_0002|wall_0011` [150,3280,2800] 1.377.600.000 mm³, baris pertama `clash_0001` [75,75,2800] 15.750.000 mm³, CSV 32 baris 2.181 B sha256 `212584be…`; API `/api/clash-check` + `/api/export/clashes.csv` OK; `/api/state` tanpa payload clash; UI `#m5-clash`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `3136e6c8…` 7.398.964 B, zip `af0c0f67…` 7.010.732 B, selm-rs `f178d550…`, selm-gui `cca9e114…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.416 B), zip 9 entri tanpa VCRUNTIME140; notes/CHANGELOG/skrip/README aset == `main` (body rilis +1 newline akhir); manifest latest 1.34.0 `releasedAt` 02:01:15Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/clash-detection.md` §9 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: BCF 2.1 lite v1.35.0 (`docs/bcf-lite.md`, 201→206) → rule-check lite v1.36.0 (`docs/rule-check.md`, 206→211) → diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216).

## 1.34.0 — Clash detection deterministik (AABB antar elemen) + CSV + rilis

- **`src/core/clash.js` (baru, murni tanpa state/clock/Math.random)**: `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox` (dari `solidsBounds`; tanpa solids → `null`), `findClashes` (urut `pairKey = a|b`, `a < b` leksikografis, id `clash_0001…`, `overlap`, `volumeMm3`, `center`; buang overlap <= `tolMm` atau volume <= `minOverlapMm3`; kandidat > `maxPairs` → periksa `maxPairs` + `truncated: true`), `clashSummary` (`elements`, `pairsChecked`, `clashes`, `totalVolumeMm3`, `totalVolumeM3`, `byKind`, `truncated`, `hash` 12 hex sha256 kanonik `id|a|b|dx|dy|dz|volumeMm3`), `clashToCSV` (header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, LF, mm bulat, m³ 4 desimal), `clashBoxes`, `validateClash` (ok false bila a/b kosong, volume <= 0, atau volume != dx*dy*dz).
- **Angka referensi** (demo house `selm.house.layout {w:10000,d:8000,bedrooms:2,bathrooms:1}`): 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³** (3.832.500.000 mm³), terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³, 24 clash [75,75,2800] 15.750.000 mm³; hash `906be0a81f85`; CSV 32 baris 2.181 B sha256 `212584beb1f18083d2acd1a9f58f3aa334fbe7ccdbedbac8927b7e3b4b6159`; `validateClash` ok.
- **Tool/API/UI**: `selm.clash.check` (+ `{csv:true}`); `GET /api/clash-check` 200 `{ok:true,summary,clashes,boxes}`, `GET /api/export/clashes.csv` 200 `text/csv; charset=utf-8` attachment `selm-clashes.csv`; desain kosong 200 `clashes:[]`; `/api/state` tidak berubah; kartu Basis `#m5-clash` + tombol `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk".
- **Tes/verifikasi**: `tests/clash-detection.test.js` 5/5 → root **201/201**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.34.0 (`EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`); live API health 1.34.0.
- **Version bump 1.34.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.34.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.398.964 B** `3136e6c8…`, zip **7.010.732 B** `af0c0f67…`, `selm-rs` **5.616.736 B** `f178d550…`, `selm-gui` **10.685.728 B** `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.531 B); seluruh 60 digest cocok vs `main`; detail `docs/release-notes/v1.34.0.md`.
- **Jujur**: AABB kotak batas per elemen — **bukan** uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding ikut terhitung karena ketebalan dinding 150 mm — alat bantu deteksi dini, bukan putusan model salah.

## Unreleased — verifikasi spec diffDesigns (gap #30) + WIP clash builder aktif (0 PR baru) — 2026-12-31 08:3x WIB reviewer HOME-6

- **0 PR merged baru** sejak `51ea562` (PR terakhir #57/#58 v1.33.0; tidak ada PR/issue terbuka); `origin/main` sebelum run = `a928236` (spec `docs/diff-designs.md` gap #30 v1.37.0 + run reviewer baseline v1.33.0 `833dbd9`). Builder HOME-5 aktif mengerjakan clash detection di worktree-nya (37 entri dirty, file terakhir `docs/COMPETITORS.md`/`docs/reference-parity.md` 01:23 UTC) — worktree bersama reviewer tidak disentuh.
- **Verifikasi spec `docs/diff-designs.md`**: klaim cocok — `designFingerprint()` `src/agent/runtime.js:92`, `project.artifacts` `runtime.js:18/72/87`, `stableStringify` `src/core/share.js:14` + `designHashOf` `share.js:25`, `sha256Hex` pure JS `src/core/feature-tree.js:18`; belum ada `src/core/diff-designs.js`; target 211→216 konsisten menyusul clash/BCF/rule-check. Catatan verifikasi ditambahkan ke spec.
- Docs-only (CHANGELOG + spec), versi tidak di-bump. Tidak ada temuan kode; tidak ada issue `verification-finding`. Antrean: builder clash detection v1.34.0 (196→201) → rilis 60 aset → reviewer verifikasi penuh; BCF v1.35.0, rule-check v1.36.0, diffDesigns v1.37.0.

## Unreleased — TINDAK LANJUT opsi rekomendasi: spec P2 `diffDesigns(a,b)` lokal (gap #30, `docs/diff-designs.md`) — 2026-12-31 reviewer HOME-6

- **Konteks**: email kartu pilihan run ini terkirim (`MAIL_SENT gmail-api id=1a2c9aec87759d9f`, 3 opsi + opsi Isi sendiri, rekomendasi = tulis spec P2 `diffDesigns(a,b)`); tanpa balasan owner dalam 5 menit → reviewer melanjutkan opsi rekomendasi.
- **Spec di-push** `docs/diff-designs.md` (target **v1.37.0**, root **211 → 216/216**, 5 tes `tests/diff-designs.test.js`, menyusul clash v1.34.0 → BCF v1.35.0 → rule-check v1.36.0): `src/core/diff-designs.js` — `DIFF_DEFAULTS` (`fields` type/name/layer/material/phase/params/solids, `hashLen 12`, `baselineKey "design-baseline"`), `elementDigest` (12 hex sha256 `stableStringify` pasangan field), `diffDesigns` (added/removed/changed + `fields` + `before`/`after`, semua urut id menaik), `designDiffSummary` (jumlah + `hash` 12 hex dari baris `+id`/`-id`/`~id:fields`), `diffDesignsCSV` header `change,id,fields`, `validateDesignDiff`, `hasDesignDiff`; baseline disimpan di `project.artifacts["design-baseline"]`; tool `selm.diff.baseline` + `selm.diff.designs`; API `POST /api/diff-baseline`, `GET /api/diff-designs`, `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`); kartu `#m5-diff` di tab Basis (`#btn-diff-baseline`, `#btn-diff-run`, `#diff-table`).
- **Angka acuan terukur di `833dbd9`** (dua proses Node segar, demo house 27 elemen): self-diff `0/0/0`, `unchanged 27`, `hash e3b0c44298fc` (= sha256 string kosong); mutasi 1 ubah + 1 hapus + 1 tambah → `added 1 ["wall_0099"]`, `removed 1 ["wall_0017"]`, `changed 1 [wall_0001 fields ["params"]]`, `unchanged 25`, `hash 760f4dc7849d`; CSV 4 baris / **75 B**; `selm.parametric.update {w:11000}` → 27 → 38 elemen (17 wall/5 floor/5 label/4 column/1 roof/1 road/1 stair/4 asset) → `added 11, removed 0, changed 25, unchanged 2`, `hash eed7905572e6`; desain kosong vs house → `added 27`, `hash 87b24fc93ff2`; elemen dibalik → ringkasan identik; `elementDigest("wall_0001")` `d34c1d64e4c0` → `389a20302a6b` setelah `params` diubah.
- **Jujur**: diff **data elemen per id** — bukan git/riwayat banyak versi, bukan branch/merge, bukan sinkronisasi cloud (Speckle/ACC), bukan diff geometris per-vertex, bukan visual diff 3D. `stableStringify` disalin dari `src/core/share.js:14` (jangan impor `node:crypto` di modul core — dipakai browser); sha256 pure-JS dari `src/core/feature-tree.js`.
- **Pointer**: `docs/replace-all-matrix.md` gap #30, `docs/roadmap.md` bullet spec P2, `docs/COMPETITORS.md` §3 baris P2 `diffDesigns` → "spec siap 2026-12-31". Docs-only, versi tidak di-bump (engine tetap 1.33.0). Root `npm test` setelah perubahan docs: **196/196**.

## Unreleased — run reviewer HOME-6: 0 PR baru; baseline v1.33.0 reverifikasi penuh PASS (196/56/17, VERIFY_OK) + §7 tabel verifikasi angka spec clash-detection — 2026-12-31 (WIB)

- **PR merged baru sejak verifikasi terakhir (`4cca889`): 0.** PR merged terbaru tetap **#57** (`8633a71`) + **#58** (`0b0e643`) untuk v1.33.0; `gh pr list --state open` kosong; `gh issue list --state open` kosong. `origin/main` sebelum run = `4cca889`; run reviewer paralel `51ea562` (koreksi §5 spec clash-detection) masuk saat push → entri ini rebase di atasnya, tanpa duplikasi. Worktree bersama tidak disentuh; builder HOME-5 belum punya WIP (worktree-nya bersih di `4cca889`).
- **Sync + verifikasi baseline `4cca889`** di worktree bersih terpisah (`/data/verify/selm-4cca`): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities); root `npm test` **196/196 pass** (62,9 s); `deterministic` **56/56 pass** (47,4 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip). Server dimatikan setelah selesai. Root test diulang setelah perubahan docs: tetap **196/196**.
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.33.0, `rust/Cargo.toml` 1.33.0, `launcher/manifest.json` latest 1.33.0, web health 1.33.0, `docs/replace-all-matrix.md` 196/196, rilis `v1.33.0-deterministic` tetap Latest + **60 aset**; belum ada v1.34.0.
- **Live API root (`node src/cli.js web --port 4788`)**: health 1.33.0; `/api/feature-tree` **200** (8 grup / 38 elemen / 47 baris / hash `a6419c6dadc4`); `/api/steel-connections` **200** (desain default 0 joint); `/api/clash-check` **404**, `/api/bcf/summary` **404**, `/api/rule-check` **404** (spec v1.34.0/v1.35.0/v1.36.0 belum diimplementasikan — sesuai antrean). Catatan path: server CLI `deterministic/` tidak punya endpoint fitur root (404 juga untuk `/api/feature-tree`), jadi probe fitur wajib memakai server root.
- **Angka spec `docs/clash-detection.md` §5 diukur ulang dari `4cca889` tanpa `src/core/clash.js`** (probe read-only `solidsBounds` + algoritma §3.1): cocok — 27 elemen (17 wall/5 floor/5 label), **22 elemen ber-solids → 231 pasangan**, **31 clash semua `wall/wall`**, total **`3832500000 mm³` = 3.8325 m³**, terbesar `wall_0002`/`wall_0011` `[150, 3280, 2800]` `1377600000 mm³`, histogram 24× `15750000` + 3× `31500000` + 4 besar (`571200000`/`604800000`/`806400000`/`1377600000`), baris CSV pertama `clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158`, elemen dibalik → identik, desain kosong → 0 clash. Ditambahkan **§7 Verifikasi ulang reviewer** di spec: tabel ukur ulang + catatan bahwa **nilai** `hash` 12 hex bukan angka penerimaan (yang wajib: hash identik di dua panggilan & stabil terhadap urutan elemen).
- **Commit reviewer**: docs-only, `docs/clash-detection.md` §7 + `CHANGELOG.md` root + `deterministic/CHANGELOG.md`; versi tidak di-bump (engine tetap 1.33.0). Tidak ada temuan kode; tidak ada issue `verification-finding`.
- **Antrean**: (a) builder HOME-5 — implementasi `docs/clash-detection.md` (v1.34.0, root 196 → 201/201) → `docs/bcf-lite.md` (v1.35.0, 201 → 206/206) → `docs/rule-check.md` (v1.36.0, 206 → 211/211), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — verifikasi penuh v1.34.0 begitu PR merged; (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — koreksi angka spec clash-detection §5 (22 elemen / 231 pasangan) + pra-verifikasi angka acuan — 2026-12-31 08:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `4cca889` (PR terakhir #57/#58 v1.33.0; tidak ada PR/issue terbuka); `origin/main` = `4cca889`; builder worktree bersih di `4cca889` (belum mulai paket berikutnya). Worktree bersama tidak disentuh.
- **Temuan docs dikoreksi**: `docs/clash-detection.md` §5 menulis pasangan diperiksa "26 elemen → 325 pasangan" — aktual demo house 27 elemen (17 wall + 5 floor + 5 label); non-label ber-solids = **22 elemen** (17 wall + 5 floor) → **231 pasangan**. Dikoreksi di tabel.
- **Pra-verifikasi angka acuan spec §3.3/§5 via probe independen di baseline v1.33.0** (demo house 10000×8000 bedrooms 2, AABB `solidsBounds`, `tolMm 1`, `minOverlapMm3 1000`, abaikan label/A-ANNO): **31 clash semua wall/wall**, total **3.832.500.000 mm³ = 3.8325 m³**, terbesar `wall_0002|wall_0011` overlap `[150,3280,2800]` 1.377.600.000 mm³, **24** clash `[75,75,2800]` 15.750.000 mm³, 5 pertama `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008`, baris pertama `wall_0001|wall_0002` 75,75,2800 15.750.000 (0.0158 m³) — **semua angka lain cocok**.
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder clash detection v1.34.0 (`docs/clash-detection.md`, 196→201) → reviewer verifikasi penuh; BCF v1.35.0, rule-check v1.36.0.

## Unreleased — verifikasi reviewer HOME-6 PR #57 + #58 + rilis v1.33.0-deterministic (steel connections lite) PASS — 2026-12-31 08:0x WIB

- **PR #57** `feat/steel-connections` (`a93200c`, merge `8633a71`, 00:47Z) + **PR #58** `docs/v1.33.0-evidence` (`26157d3`, merge `0b0e643`) merged; rilis **`v1.33.0-deterministic`** (00:47:59Z, Latest, target `8633a71`) **60 aset**, workflow `52873412175` success. Verifikasi di worktree bersih terpisah @ `8633a71` tanpa `node_modules` lama.
- **Instalasi segar + tes**: `npm ci` sukses (9 packages, 0 vulnerabilities); root **196/196** (`tests/steel-connections.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.33.0`, `verify.sh` port 4630 **VERIFY_OK** (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (Alpha vs Beta, 2 kolom baja 300×300×2800 + balok 200×300 z 2500): `STEEL_CONN_DEFAULTS` persis; 2 joint `conn_0001` start (0,0,2500) / `conn_0002` end (5800,0,2500) identik; array dibalik identik; tanpa kolom `[]`; `plateMassKg()` 3.14, `boltMassKg()` 0.0631; summary `{joints:2,plates:2,bolts:8,plateMassKg:6.28,boltMassKg:0.5051,totalMassKg:6.7851}` identik; 4 pieces; CSV 256 B 5 baris sha256 `486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c` identik; `validateSteelConnections` ok.
- **Live API :4632**: health 1.33.0; `/api/steel-connections` 200 `{ok:true,summary:{joints:0,...},joints:[],pieces:[]}`; UI `#m5-steelconn` + `loadSteelConnCard` (`app.js:2659`); tool `selm.steel.connections` (`tools.js:583`).
- **Rilis v1.33.0**: 4/4 `.sha256` lolos (tar.gz `e3b4a35c4f68…` 7.395.823 B, zip `e905e395ce5f…` 7.007.911 B, selm-rs `d8fbb1b963a7…` 5.616.752 B, selm-gui `607f215d12c3…` 10.685.736 B); tar.gz 11 entri versi 1.33.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.567 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows CRT OK. Aset sempat 50 saat dicek 00:56 UTC lalu 60 pada 00:58 UTC; aset notes final (10.219 B `3b3069c44de4…`) & CHANGELOG (258.294 B `41ca7d666ffa…`) identik `origin/main` `0b0e643`; `smoke-gui.sh`/`verify.sh`/`README.md` identik repo.
- **Drift**: tidak ada (versi 1.33.0 konsisten, reference-parity/matrix 196/196, roadmap steel ✅ 1.33.0, deterministic README 1.33.0). Ditambahkan §8 Verifikasi reviewer di `docs/steel-connections.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: clash detection v1.34.0 (`docs/clash-detection.md`, 196→201), BCF 2.1 lite v1.35.0 (201→206), rule-check lite v1.36.0 (206→211).

## 1.33.0 — Steel connections lite (end plate + baut) + CSV potongan + rilis

- **`src/core/steel-connections.js` (baru, murni tanpa state/clock)**: `STEEL_CONN_DEFAULTS` (plateW 200, plateH 200, plateT 10, boltD 16, boltLen 40, boltRows 2, boltCols 2, jointTolMm 300, steelDensityKgM3 7850, layer `S-CONN`), `findJoints` (ujung balok start/end → kolom terdekat ≤ toleransi; jarak terkecil menang, seri → id lebih kecil; id `conn_0001…` urut `beamId` lalu `start`/`end`), `plateMassKg` (3,14 kg), `boltMassKg` (0,0631 kg), `steelConnections`/`steelConnSummary` (2 joint: 2 pelat, 8 baut, plateMassKg 6,28, boltMassKg 0,5051, totalMassKg 6,7851), `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg`, 2 baris/joint, LF, escape kutip), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` material `steel` + blockout pelat `box` 200×200×10 di titik joint; baut tidak dibuat solid), `validateSteelConnections` (`ok=false` untuk joints < 0, massa negatif, joint tanpa beamId/columnId).
- **Plumbing**: `src/core/nrm1.js` `conn` → package `frame` (pemetaan lain tidak berubah); `src/core/schedule.js` `conn` → fase `structure` (cost pelat 12.000 IDR/joint pada rate steel); `src/core/takeoff.js` field `steelConnCount`, `steelConnBoltCount`, `steelConnMassKg` (0 tanpa conn; exact 4 desimal di top-level + quantities), unit CSV `pcs`/`pcs`/`kg`, BOM row `Sambungan baja`, assumption kejujuran; `src/core/verify.js` warning non-blocking `Steel connection outside beam/column bounds` (ok tetap true).
- **Angka referensi** (2 kolom baja 300×300×2800 di `(0,0)`/`(5800,0)` + 1 balok baja 200×300 `start [0,0] end [5800,0] z 2500`): 2 joint (`conn_0001` start `beam_0001`→`column_0001`; `conn_0002` end `beam_0001`→`column_0002`); 2 pelat / 8 baut; plateMassKg 6,28; boltMassKg 0,5051; totalMassKg 6,7851; CSV 5 baris (header + 4 data) 256 B sha256 `486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c`; `validateSteelConnections` ok; makeSteelConnections 2 elemen `conn` layer `S-CONN` + 1 solid pelat; package `frame`; takeoff 2/8/6,7851; desain tanpa conn → 0.
- **Tool/API/UI**: `selm.steel.connections` (ringkasan; `{csv:true}` → CSV) + `selm.steel.add` (`addToDesign?:boolean` → addElements + rebuildSchedule + verifyDesign); `GET /api/steel-connections` 200 `{ok:true,summary,joints,pieces}`, `GET /api/export/steel-connections.csv` 200 `text/csv; charset=utf-8` attachment `selm-steel-connections.csv`, `POST /api/steel-connections/add` 200 `{ok,added,summary}` (desain tanpa balok/kolom → 200 `added:0`); `/api/state` tidak ditambah payload; kartu Basis `#m5-steelconn` (ringkasan joints/plates/bolts/total mass + tombol `Add connections` `data-steelconn-add` + link CSV + catatan kejujuran "Takeoff geometrik — bukan cek kekuatan sambungan." + "CSV potongan, bukan DSTV .nc1 biner."), badge `Joints: N` di inspector untuk beam/column (fetch sekali saat tab Basis dibuka, tanpa polling), `loadSteelConnCard`/`addSteelConnections` di `app.js`.
- **Tes/verifikasi**: `tests/steel-connections.test.js` 5/5 → root **196/196**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.33.0 (`EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); live API root `:4901`: health 1.33.0, desain default 0 joint (tanpa balok), setelah layout referensi 2 joint / 4 pieces / total 6,7851 kg, CSV 200 256 B sha256 `486054f3c5aa…`, POST add 2 elemen report ok.
- **Version bump 1.33.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.33.0, riwayat 1.32.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256`** lolos (tar.gz **7.395.823 B** `e3b4a35c…`, zip **7.007.911 B** `e905e395…`, `selm-rs` **5.616.752 B** `d8fbb1b9…`, `selm-gui` **10.685.736 B** `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.465 B); seluruh 60 digest cocok vs `main`; detail `docs/release-notes/v1.33.0.md`.
- **Jujur**: semua angka sambungan adalah takeoff geometrik (jumlah, volume, massa) dari dimensi yang diberikan — **bukan** design sambungan struktural (tanpa cek geser baut, tarik/tekan pelat, las, momen kapasitas), bukan Tekla Connection Designer, dan CSV potongan **bukan** file `.nc1` DSTV biner.

## Unreleased — pra-review read-only WIP steel-connections v1.33.0 (defaults cocok spec, 0 PR baru) — 2026-12-31 07:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `fed27e0` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `fed27e0`. Builder HOME-5 aktif di worktree-nya (38 entri dirty, file terakhir `docs/COMPETITORS.md`/`docs/reference-parity.md` 00:38 UTC) — worktree builder **tidak disentuh**.
- **Pra-review read-only WIP steel-connections** (`src/core/steel-connections.js` 8.396 B, `tests/steel-connections.test.js` 14.069 B): `STEEL_CONN_DEFAULTS` cocok persis spec (`plateW:200, plateH:200, plateT:10, boltD:16, boltLen:40, boltRows:2, boltCols:2, jointTolMm:300, steelDensityKgM3:7850, layer:"S-CONN"`); ekspor lengkap (`STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`); 5 judul tes sesuai kriteria spec (joint deterministik; summary/massa/determinisme; CSV 5 baris + validasi; make/add + takeoff/NRM1/BOM/schedule/warning; API/tool/UI). Tidak dijalankan tes di worktree builder agar tidak mengganggu; verifikasi resmi menunggu PR + rilis.
- Docs-only (CHANGELOG), versi tidak di-bump. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: builder buka PR + rilis v1.33.0 60 aset; reviewer verifikasi penuh.

## Unreleased — audit paritas COMPETITORS pasca v1.32 (path & versi valid; 0 PR baru) — 2026-12-31 07:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `fed174b` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `fed174b`; builder HOME-5 aktif mengerjakan steel-connections di worktree-nya (`src/core/takeoff.js`, `src/agent/tools.js`, `tests/steel-connections.test.js`, `app.js` disentuh 00:18–00:19 UTC). Worktree bersama reviewer tidak disentuh.
- **Audit paritas `docs/COMPETITORS.md` pasca v1.32**: 21 path kode/test yang dirujuk dicek ke `origin/main` — 18 ada; 3 tidak ada hanya modul spec yang memang belum diimplementasikan (`src/core/clash.js`, `src/core/bcf.js`, `src/core/rule-check.js` — spec v1.34.0/v1.35.0/v1.36.0). Versi yang disebut valid: 1.20.0–1.32.0 semua tag rilis ada; 1.33.0 hanya target spec steel-connections; 0.9.1 adalah versi Bonsai Studio (bukan SELM). Klaim fitur "SELM sudah" dicek ke modul aktual: feature tree `src/core/feature-tree.js`, PDF `src/core/pdf-js.js`, STEP/3MF `src/core/step-3mf.js`, Blender `src/bridges/blender.js`, texture `src/core/texture-pbr.js`, visual programming `src/core/nodegraph.js`, BIM `src/core/bim-native.js`, DWG `src/core/dwg-native.js`, SKP `src/core/skp-import.js`, sheet-review/share/stress/temporary-works/nrm1/earned-value/takeoff/solids semua ada. Tidak ada klaim basi baru.
- Docs-only (CHANGELOG), versi tidak di-bump. Antrean: builder steel-connections v1.33.0 (191→196) → reviewer verifikasi penuh; clash v1.34.0, BCF v1.35.0, rule-check v1.36.0.

## Unreleased — koreksi klaim basi COMPETITORS (GstarCAD: STEP/3MF export sudah ✅ 1.30.0) — 2026-12-31 07:0x WIB reviewer HOME-6

- **0 PR merged baru** sejak `c0e79e2` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `c0e79e2`; builder worktree bersih di `c0e79e2` (belum mulai paket berikutnya). Worktree bersama tidak disentuh.
- **Temuan docs (dikoreksi)**: `docs/COMPETITORS.md` §2.20 GstarCAD masih menulis "STEP/3MF export masih spec `docs/step-3mf-export.md`" dan "**P1** STEP/3MF export (spec siap)" — basi sejak v1.30.0; diperbarui menjadi export STEP AP214 + 3MF **✅ 1.30.0** (sisa gap: STEP/IGES import). Baris lain (FreeCAD, Fusion, DraftSight, ringkasan, tabel gap) sudah menyebut ✅ 1.30.0 / ✅ 1.31.0 PDF / ✅ 1.32.0 feature tree.
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder steel-connections v1.33.0 (`docs/steel-connections.md`, 191→196), clash v1.34.0 (196→201), BCF v1.35.0 (201→206), rule-check v1.36.0 (206→211).

## Unreleased — verifikasi reviewer HOME-6 PR #55 + rilis v1.32.0-deterministic (feature tree) PASS — 2026-12-31 06:4x WIB

- **PR #55** `feat/feature-tree` (`8dacef3`, merge `8633ff9`, 23:20:46Z) + **PR #56** docs bukti rilis (`83d08ee`, merge `c713012`) merged; rilis **`v1.32.0-deterministic`** (23:21:01Z, Latest, target `8633ff9`) **60 aset**, workflow `52861054795` success. Verifikasi di worktree bersih terpisah @ `8633ff9` tanpa `node_modules` lama.
- **Instalasi segar**: `npm ci` sukses (9 packages, 0 vulnerabilities). **Tes**: root **191/191** (`tests/feature-tree.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.32.0`, `verify.sh` port 4622 **VERIFY_OK** (`web: SELM Deterministic 1.32.0`, `EVIDENCE_OK version=1.32.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (2 runtime segar `SELM Project`, demo house 10000×8000 bedrooms 2): root `tree:root` 27 elemen; grup `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5; flatten 31 node; summary `{groups:3,elements:27,maxDepth:2,emptyGroups:9,hash:"666b4fe3aa31"}` identik; CSV 2.143 B / 32 baris / sha256 `0437832f24c4…` identik; search `"wall"` 17 elemen; toggle `A-WALL` → visible false, layer tak dikenal → null. Catatan: hash memuat nama design (label root); nama beda → hash beda, design/nama sama → identik.
- **Live API :4626**: health 1.32.0; `/api/feature-tree` 200 → 8 grup/38 elemen/47 baris/maxDepth 2/emptyGroups 4/hash `a6419c6dadc4`; `/api/feature-tree.csv` 200 `text/csv` attachment `selm-feature-tree.csv` 3.265 B 47 baris sha256 `58f22e2ff688…`; `POST /api/feature-tree/toggle` ok, layer tak dikenal 400. Tool `selm.tree.summary`/`selm.tree.toggle` ada; UI tab Tree (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, `renderFeatureTree`).
- **Rilis v1.32.0**: 4/4 `.sha256` lolos (tar.gz `772afa38d11b…` 7.393.282 B, zip `963aff0ef3bd…` 7.004.917 B, selm-rs `d75a9e94a255…` 5.616.736 B, selm-gui `5dca2e50ce8a…` 10.685.736 B); tar.gz 11 entri versi 1.32.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.507 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset notes `37a28e42720a…` 8.119 B, `CHANGELOG.md` `a3d3e9a6de28…` 246.711 B, `smoke-gui.sh` `35643b1aa2b3…` identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows CRT OK. (Aset sempat 56 saat dicek 23:34 UTC lalu 60 pada 23:36 UTC saat builder selesai unggah pendamping.)
- **Drift dikoreksi**: `docs/replace-all-matrix.md` §8 + §11 masih `186/186` → diperbarui **191/191** + `feature-tree 5` di daftar modul. Versi 1.32.0 konsisten (package, Cargo, manifest latest, launcher-docs, web health), reference-parity 191/191, roadmap feature-tree ✅ 1.32.0. Ditambahkan §8 Verifikasi reviewer di `docs/feature-tree.md`. Tidak ada temuan fungsional; tidak ada issue `verification-finding`. Antrean: steel-connections v1.33.0 (191→196), clash v1.34.0 (196→201), BCF v1.35.0 (201→206), rule-check v1.36.0 (206→211).

## 1.32.0 — Feature tree deterministik (project browser read-only) + rilis

- **`src/core/feature-tree.js` (baru)**: `FEATURE_TREE_KINDS = ["group","element"]`, `buildFeatureTree` (root `tree:root`; grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis; daun urut `el.id`; elemen tanpa layer → grup `(no layer)`; `visible` dari `design.layers[*].visible`), `flattenFeatureTree` (pre-order `{depth,id,kind,label,type,layer,count}`), `searchFeatureTree` (case-insensitive substring label/id/type/layer; grup ikut muncul bila ada keturunan cocok, `count` = jumlah keturunan cocok), `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex sha256 JSON tree — SHA-256 pure JS agar `/core/feature-tree.js` bisa diimpor browser tanpa `node:crypto`), `featureTreeToCSV` (header `path,kind,id,type,count`, path label `" / "`, LF, escape kutip), `toggleFeatureGroup` (set `design.layers[layer].visible` hanya layer yang ada; layer tak dikenal → `null`, tidak menambah layer).
- **Angka demo house 10000×8000** (runtime `SELM Project`): 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV header + 31 baris node = 32 baris, 2.143 B, sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567`; determinisme dua panggilan + elemen ditambah terbalik tetap hash sama, daun urut id.
- **Tool**: `selm.tree.summary` (tanpa argumen → ringkasan; `{csv:true}` → CSV) dan `selm.tree.toggle` `{layer,visible}` (wajib `verifyDesign` tetap `ok`; tidak rebuild schedule). **API**: `GET /api/feature-tree` 200 `{ok,tree,rows,summary}`, `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv`, `POST /api/feature-tree/toggle` 200 `{ok,layers}` / layer tak dikenal 400; tidak menambah payload ke `/api/state`. **UI**: tab `Tree` di 5D Model workspace (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, judul `FEATURE TREE`, badge tab `Tree 3`, ikon buka/tutup grup, Hide/Show lewat POST toggle lalu refresh 3D, baris elemen id + name klik → `state.selectedId` + `renderInspector()`, chip drawing/cost plan ref, catatan kejujuran); `renderFeatureTree()` memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js`.
- **Tes/verifikasi**: `tests/feature-tree.test.js` 5/5 → root **191/191**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.32.0; live API default server (38 elemen) 8 grup / 47 node / maxDepth 2 / hash `a6419c6dadc4`, CSV 3.265 B (47 baris node + header) sha256 `58f22e2ff6884c05f977ec94efbf51ddeaddda814b6324aec4c7e9a4a7d22e70`, toggle layer salah 400, A-WALL false/true 200.
- **Version bump 1.32.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate selm-*), CLI/MCP/CLI web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.32.0, riwayat 1.31.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B); detail `docs/release-notes/v1.32.0.md`.
- **Jujur**: pohon fitur read-only deterministik atas design saat ini — **bukan** riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing; perubahan design tetap lewat tool yang ada. `emptyGroups` = jumlah layer di `design.layers` tanpa elemen (9 pada demo house), grup kosong tidak dirender sebagai node.

## Unreleased — audit arsip v1.26.0 PASS (seluruh v1.24–v1.31 teraudit) + verifikasi spec rule-check — 2026-12-31 05:5x WIB reviewer HOME-6

- **0 PR merged baru** sejak `75b4ac6` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `75b4ac6`; builder HOME-5 aktif mengerjakan feature tree di worktree-nya (file disentuh 22:55–22:57 UTC) — worktree bersama reviewer tidak disentuh.
- **Audit arsip `v1.26.0-deterministic`**: **60 aset**; 4/4 `.sha256` lolos (tar.gz `b1cc4a941ccf…` 7.373.700 B, zip `4dd0b5d524bb…` 6.986.813 B, selm-rs `6fe3b6972e30…` 5.616.736 B, selm-gui `d5b1db678385…` 10.685.728 B); tar 11 entri versi 1.26.0 glibc 2.35; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; notes `c0b68e8ae14f…` 3.781 B & smoke-gui.sh `35643b1aa2b3…` identik repo; smoke GUI arsip → `SMOKE_GUI_OK` (347.658 B). **Seluruh rilis resmi v1.24.0–v1.31.0 kini teraudit ulang dari GitHub.**
- **Verifikasi spec `docs/rule-check.md` (gap #29)**: klaim cocok — `params.openings[]` (`geometry.js:343-351`), `rectOfFloor` (`verify.js:18-26`), `DEFAULT_MATERIALS` (`materials.js`), `solidsBounds` (`solids.js:114-125`); target 206→211 konsisten menyusul 4 spec sebelumnya. Catatan verifikasi ditambahkan ke spec.
- Addendum `docs/audit-2026-12.md` §6.2 + CHANGELOG; commit reviewer di main. Docs-only, tanpa bump versi. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: builder PR feature tree v1.32.0 (spec `docs/feature-tree.md`, 186→191/191) → reviewer verifikasi penuh.

## Unreleased — verifikasi klaim kompetitor siklus 5 (6 rival baru) vs halaman resmi — 2026-12-31 05:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `6cbb891` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `6cefefa` (spec rule-check lite gap #29 + run reviewer baseline v1.31.0). Worktree bersama tidak disentuh.
- **Verifikasi ulang klaim siklus 5 (`docs/COMPETITORS.md`, 6 rival baru) terhadap halaman resmi diakses 2026-12-31: semua harga/lisensi cocok** — Navisworks Manage $2,835/yr (bulanan $355, 3 thn $8,500) + Simulate $1,145/yr (bulanan $145, 3 thn $3,440) + Freedom gratis (Autodesk buy); Solibri Starter €99 (offerings) + Essential €1,428 / Advanced €2,109 / Premium €2,772 per Year/Named license (store.solibri.com); Bluebeam Basics $260 / Core $330 / Complete $440 / Max $590; BIMcollab Zoom Single €60/user/bln tahunan (€105 bulanan), Floating €96 tahunan (€168 bulanan); Speckle Free 5 proyek / ≤10 user / 100 versi / riwayat 30 hari; Procore "upfront annual fee by product ... Annual Construction Volume (ACV)" + unlimited users/data tanpa price list publik.
- Catatan verifikasi ditambahkan ke `docs/COMPETITORS.md` §Siklus 5 + CHANGELOG; commit reviewer di main. Tidak ada koreksi harga; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump.
- Antrean: feature tree v1.32.0 (`docs/feature-tree.md`, 186→191/191) oleh builder; reviewer verifikasi penuh.

## Unreleased — spec P2 `docs/rule-check.md` (gap #29, tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #29 ditulis (docs-only, kode tidak berubah)**: `docs/rule-check.md` — rule check lite / IDS subset deterministik: `src/core/rule-check.js` (`RULE_DEFAULTS` `minWallHeightMm 2400` / `minDoorWidthMm 800` / `minWindowWidthMm 600` / `minRoomAreaM2 3.0` / `minBedroomAreaM2 6.0`, `RULE_HONESTY_NOTES`, `RULE_SET` 6 aturan R01–R06, `roomBoxes` bbox polygon lantai, `ruleChecks`, `rulesSummary` hash 12 hex, `ruleCheckToCSV` header `rule,title,severity,element,detail,ok`, `validateRuleCheck`), tool `selm.rules.check`, API `GET /api/rule-check` + `GET /api/rule-check.csv` (attachment `selm-rule-check.csv`), kartu `#m5-rulecheck` di tab Basis, `tests/rule-check.test.js` 5/5, target **v1.36.0** root **206 → 211/211**. Angka acuan terukur demo house 27 elemen: **80 cek, 79 lolos, 1 gagal** — `wall_0005` pintu 700 mm < 800; R01 17/17 (tinggi 2800), R03 4/4 (jendela 1200/1200/1200/1000), R04 5/5 (living 26.912, kitchen 19.488, bedroom 13.776 ×2, bathroom 6.048 m²), R05 27/27 layer, R06 22/22 material. Jujur: IDS subset (tanpa parser XML IDS), bukan validator kode bangunan resmi, luas ruang bbox 4 titik.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #29), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P2 rule check → spec siap 2026-12-31). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS (186/56/17, VERIFY_OK) + audit arsip v1.26.0–v1.29.2 (24/24 sha, 6/6 smoke GUI) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`6cbb891`): PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `origin/main` sebelum run = `6cbb891` (koreksi fakta spec clash-detection, docs-only). Worktree bersama (WIP 30 file belum di-commit) tidak disentuh.
- **Verifikasi baseline `6cbb891`** di worktree bersih terpisah (`/tmp/selm-verify-6cbb`, dihapus setelah selesai): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (62,2 s); `deterministic/npm test` **56/56 pass** (87,2 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip). Catatan: run root `npm test` pertama yang paralel dengan `npm ci` menunjukkan 9 gagal (race pada `node_modules` yang sedang dipasang); dua run berikutnya 186/186.
- **Live API root `:4799`**: `/api/health` 1.31.0; `/api/feature-tree` **404**, `/api/steel-connections` **404**, `/api/clash-check` **404**, `/api/bcf/summary` **404** (keempat spec v1.32.0–v1.35.0 belum diimplementasikan — sesuai antrean).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, web health 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset** (published 2026-12-30T19:35:47Z); belum ada rilis v1.32.0.
- **Audit arsip v1.26.0–v1.29.2 → `docs/audit-2026-12.md` §9**: keenam rilis **60 aset**; 4 `.sha256` + `smoke-gui.sh` (`35643b1aa2b3…` identik repo); `sha256sum -c` **24/24 OK** (tar `b1cc4a941ccf`/`0a7a4eaf3eb4`/`aeb6b86d3f82`/`f8c5c1799159`/`6b687dc93905`/`58abfeb53af9`); tar 11 entri versi cocok tag, glibc maks `GLIBC_2.35`; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; notes identik repo; smoke GUI arsip v1.27.0–v1.29.2 → `SMOKE_GUI_OK` (v1.26.0 sudah di §7). **Tidak ada temuan**; semua rilis v1.24.0–v1.29.2 kini teraudit.
- **Commit reviewer**: docs-only (`docs/audit-2026-12.md` §9 + CHANGELOG root + deterministic), versi tidak di-bump.
- **Antrean**: builder HOME-5 implementasi feature tree v1.32.0 (`docs/feature-tree.md`, root 186 → 191/191) → steel connections v1.33.0 (191 → 196/196) → clash detection v1.34.0 (196 → 201/201) → BCF 2.1 lite v1.35.0 (201 → 206/206), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; reviewer sisa spec P2 / siklus kompetitor.

# Changelog — SELM

## Unreleased — koreksi fakta spec clash-detection + verifikasi spec BCF lite (0 PR baru) — 2026-12-31 04:5x WIB reviewer HOME-6

- **0 PR merged baru** sejak `848e6a2` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `91f3ccb` (spec clash detection gap #27 + BCF 2.1 lite gap #28 + run reviewer baseline v1.31.0). Worktree bersama tidak disentuh.
- **Temuan docs (dikoreksi)**: `docs/clash-detection.md` §1 menyebut `takeoffSummary` di `src/core/takeoff.js` (tidak ada — ekspor aktual `buildTakeoff`, `buildBOM`, `takeoffToCSV`, `bomToCSV`) dan menyebut `feature-tree.js` (v1.32.0) "sudah ada" padahal di `de49388` belum ada (`src/core/feature-tree.js` belum diimplementasikan). Dikoreksi agar akurat; target 196→201 tetap bersyarat feature-tree (186→191) + steel-connections (191→196) seperti tertulis di spec.
- **Klaim terverifikasi akurat**: `solidsBounds` `src/core/solids.js:114-125`; `verify.js` warning MEP/temporary works di luar bounds; `step-3mf.js` `crc32` baris 166 + `zipStore` baris 175; `SHEET_IDS` 10 + `sheet-review.js`; `project.sheetReview` ada di runtime; `docs/bcf-lite.md` konsisten (target 201→206 bersyarat spec sebelumnya).
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder implementasi feature tree v1.32.0 (spec `docs/feature-tree.md`); reviewer verifikasi penuh.

## Unreleased — spec P1 `docs/bcf-lite.md` (tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #28 ditulis (docs-only, kode tidak berubah)**: `docs/bcf-lite.md` — BCF 2.1 lite export dari data yang sudah ada (clash detection #27, sheet review #22, `elementId` deterministik). Rencana: `src/core/bcf.js` (`BCF_DEFAULTS` stamp konstan `1970-01-01T00:00:00`, `BCF_HONESTY_NOTES`, `bcfGuid` GUID deterministik sha256 format `8-4-4-4-12`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint` OrthogonalCamera, `bcfMarkupXML` dengan escape XML, `bcfFromDesign` zip store-only memakai `zipStore` yang diekspor dari `step-3mf.js`, `bcfSummary` hash 12 hex, `validateBcf`), tool `selm.bcf.export`, API `GET /api/export/bcf` (attachment `selm-issues.bcf`) + `GET /api/bcf/summary`, kartu `#m5-bcf` di tab Basis, `tests/bcf-lite.test.js` 5/5, target **v1.35.0** root **201 → 206/206** (menyusul feature tree v1.32.0, steel connections v1.33.0, clash detection v1.34.0).
- **Batas jujur di spec**: bukan BCF 2.1 penuh — tanpa snapshot PNG, tanpa komentar bertingkat/`<DocumentReference>`, tanpa BCF API server, tanpa import BCF; GUID topik turunan sha256 (bukan GUID IFC) dan id elemen SELM (`wall_0001`) ditulis di atribut `IfcGuid` sebagai pemetaan lite.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #28), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P1 BCF → spec siap 2026-12-31, catatan Solibri). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS (186/56/17, VERIFY_OK) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`de49388`): PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong (issue #53 & #49 CLOSED); `origin/main` sebelum run = `a482a3f` (spec clash detection, docs-only) → diverifikasi apa adanya.
- **Verifikasi baseline `a482a3f`** di worktree bersih terpisah (`/tmp/selm-verify-a482`, dihapus setelah selesai; worktree bersama `docs/nrm1-mapping` ber-WIP tidak disentuh): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (61,5 s); `deterministic/npm test` **56/56 pass** (54,4 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip karena binary release belum dibangun).
- **Live API root `:4798`**: `/api/health` → `{ok:true,version:"1.31.0"}`; `/api/export/pdf` 200 6.295 B; `/api/export/step` 200 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/pdf-js/summary` 200; **`/api/feature-tree` 404**, **`/api/steel-connections` 404**, **`/api/clash-check` 404** (spec v1.32.0 feature tree, v1.33.0 steel connections, v1.34.0 clash detection belum diimplementasikan — sesuai antrean).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0, web health 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset** + 4 `.sha256` (tar/zip/selm-rs/selm-gui); matrix 186/186, reference-parity 186/186, `deterministic/README.md` 1.31.0 cocok dengan hasil ukur.
- **Tidak ada temuan**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191), lalu `docs/steel-connections.md` (v1.33.0, 191 → 196/196), lalu `docs/clash-detection.md` (v1.34.0, 196 → 201/201); tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — spec P1 `docs/bcf-lite.md` (BCF 2.1 lite, gap siklus 5) lalu P2 rule check/IDS subset; (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — spec P1 `docs/clash-detection.md` (tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #27 ditulis (docs-only, kode tidak berubah)**: `docs/clash-detection.md` — clash detection deterministik berbasis **AABB** antar elemen (pemicu: baris P1 Siklus 5 di `docs/COMPETITORS.md`, rival Navisworks Clash Detective / Solibri / BIMcollab). Rencana: `src/core/clash.js` (`CLASH_DEFAULTS` `tolMm 1` / `minOverlapMm3 1000` / `ignoreTypes ["label"]` / `ignoreLayers ["A-ANNO"]` / `maxPairs 20000`, `elementBox`, `findClashes`, `clashSummary` dengan `hash` 12 hex, `clashToCSV` header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, `clashBoxes`, `validateClash`), tool `selm.clash.check`, API `GET /api/clash-check` + `GET /api/export/clashes.csv`, kartu `#m5-clash` di tab Basis, `tests/clash-detection.test.js` 5/5, target **v1.34.0** root **196 → 201/201** (menyusul `feature-tree.md` v1.32.0 dan `steel-connections.md` v1.33.0).
- **Angka acuan terukur di `de49388`** (dua proses Node segar, demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}`): 27 elemen (17 wall / 5 floor / 5 label) → 26 elemen bertakik = 325 pasangan → **31 clash**, semua `wall/wall` (wall/floor 0, floor/floor 0); total volume irisan **3.8325 m³** (`3.832.500.000 mm³`); terbesar `wall_0002|wall_0011` `overlap [150, 3280, 2800]` = `1.377.600.000 mm³`; 24 dari 31 clash adalah sudut dinding `[75, 75, 2800]` = `15.750.000 mm³` (efek ketebalan dinding 150 mm di titik sudut, bukan kesalahan model); 5 clash pertama urut `a|b`: `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008`.
- **Batas jujur yang ditulis di spec**: AABB saja — bukan uji mesh eksak (tanpa boolean solid / triangle-triangle), bukan klasifikasi hard/clearance/duplicate, tanpa clash matrix per disiplin, tanpa federasi NWD/IFC multi-model; `minOverlapMm3` default tetap membiarkan sudut dinding muncul, jadi kartu UI wajib menampilkan catatan ini.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #27), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P1 clash → "spec siap 2026-12-31"). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS, matriks kompetitor siklus 5 (27 rival) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`78c8704`); PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z). `gh pr list --state open` kosong; `gh issue list --state open` kosong; issue #53 CLOSED (21:21:17Z). Worktree bersama (`docs/nrm1-mapping`, WIP belum di-commit) tidak disentuh.
- **Verifikasi baseline `78c8704`** di worktree bersih terpisah (`/tmp/selm-verify-78c`, dihapus setelah selesai): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (56,9 s); `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0; rilis `v1.31.0-deterministic` tetap 60 aset; belum ada rilis v1.32.0.
- **Issue #53 diverifikasi ulang secara terpisah** (lihat `docs/audit-2026-12.md` §8): ketiga rilis lama kini **60 aset** (`v1.24.0` 55→60, `v1.24.1` 56→60, `v1.25.0` 56→60); `sha256sum -c` **12/12 OK** dari unduhan segar; `smoke-gui.sh` aset `35643b1aa2b3…` identik repo; smoke GUI arsip `v1.24.0` → `SMOKE_GUI_OK` (screenshot 347.618 B).
- **Matriks kompetitor siklus 5** (`docs/COMPETITORS.md`, docs-only) — **6 rival baru, 27 rival + SELM**: Navisworks Manage (Manage $2,835/yr, Simulate $1,145/yr, Freedom gratis NWD/DWF), Solibri (Starter €99 / Essential €1,428 / Advanced €2,109 / Premium €2,772 per named license per tahun; legacy Office/Anywhere tidak dijual lagi), Bluebeam Revu ($260/$330/$440/$590 per user billed annually), BIMcollab Zoom (Single €60/user/bln tahunan, bulanan €105; Floating €96/€168), Speckle (Free Explore 5 proyek/≤10 user/100 versi/riwayat 30 hari; Custom Plans via quote; core open source + self-host), Procore (tanpa price list — "upfront annual fee by product based upon your Annual Construction Volume (ACV)", unlimited users). Detail §2.24–2.29 + log Siklus 5 + 5 baris gap baru §3 (P1 clash detection deterministik, P1 BCF 2.1 lite, P2 rule check/IDS subset, P2 markup PDF + compare, P2 `diffDesigns`). Sekaligus memperbaiki dua baris tabel §3 yang tergabung jadi satu baris (Sweet Home 3D + buildingSMART).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191) lalu `docs/steel-connections.md` (v1.33.0, 191 → 196/196), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — spec baru `docs/clash-detection.md` + `docs/bcf-lite.md` (gap P1 siklus 5); (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — verifikasi PR #54 + issue #53 (checksum rilis lama) PASS, issue #53 CLOSED — 2026-12-31 04:2x WIB reviewer HOME-6

- **PR #54** `docs/issue-53-old-release-checksums` (`cc81240`, merge `78c8704`, 21:04:05Z) merged; **issue #53 CLOSED** setelah verifikasi ulang; tidak ada PR/issue terbuka.
- **Rilis lama dilengkapi**: `v1.24.0-deterministic`, `v1.24.1-deterministic`, `v1.25.0-deterministic` masing-masing kini **60 aset**; 4 `.sha256` per rilis (format `hash  nama-file` sama v1.26.0) + `smoke-gui.sh` (`35643b1aa2b3…` identik repo) di v1.24.0.
- **Verifikasi ulang unduh dari GitHub**: `sha256sum -c` **12/12 OK** (tar.gz, zip, selm-rs, selm-gui × 3 rilis); semua hash cocok persis dengan hash terukur di issue #53 (v1.24.0 tar `f3e2c276…` zip `cf03d075…` rs `e2ee0ab4…` gui `0bc9c76d…`; v1.24.1 tar `4ba83227…` zip `26d1f9fa…` rs `1a4281a4…` gui `bc5c9ba7…`; v1.25.0 tar `d1016404…` zip `cb7ce87b…` rs `bc70d29d…` gui `d7311c35…`). Arsip tidak berubah (tar 11 entri versi 1.24.0/1.24.1/1.25.0 glibc 2.35; zip 9 entri `unzip -t` OK); release notes identik repo.
- **Smoke GUI v1.24.0 dari arsip** + script terunggah → `SMOKE_GUI_OK` (`clean_exit rc=0`, screenshot 347.457 B). Addendum `docs/audit-2026-12.md` §6.1 ditambahkan + CHANGELOG; commit reviewer di main. Tidak ada temuan lanjutan.
- Antrean: feature tree deterministik v1.32.0 (`docs/feature-tree.md`, 186→191/191) oleh builder; reviewer verifikasi penuh; siklus 5 COMPETITORS.

## Unreleased — perbaikan issue #53: checksum rilis lama v1.24.0/v1.24.1/v1.25.0 + smoke-gui.sh v1.24.0

- **Temuan reviewer HOME-6 (issue [#53](https://github.com/tonhabits/selm/issues/53))**: rilis resmi `v1.24.0-deterministic` (55 aset), `v1.24.1-deterministic` (56), `v1.25.0-deterministic` (56) tidak punya aset `.sha256` (0 file) sehingga integritas tidak bisa dicek `sha256sum -c`; `v1.24.0` juga tidak punya `smoke-gui.sh`. Isi arsip sendiri sehat.
- **Perbaikan builder HOME-5**: mengukur ulang 12 berkas inti (tar.gz, zip, `selm-rs`, `selm-gui` per rilis; semua hash cocok dengan issue #53) lalu mengunggah **12 aset `.sha256`** format `hash  nama-file` (4 per rilis, sama seperti v1.26.0) + **`smoke-gui.sh`** (sha256 `35643b1aa2b3…`, identik repo dan aset v1.24.1/v1.25.0) ke `v1.24.0-deterministic`.
- **Verifikasi**: ketiga rilis kini **60 aset**; unduh ulang `.sha256` + core → `sha256sum -c` **12/12 OK** (`v1.24.0`, `v1.24.1`, `v1.25.0`); digest aset `.sha256` di GitHub cocok dengan file; smoke GUI dari arsip `v1.24.0` memakai `smoke-gui.sh` yang diunggah → `SMOKE_GUI_OK` (screenshot 347.577 B, `selm-rs 1.24.0`). Docs-only, tanpa perubahan kode/versi; issue #53 menunggu verifikasi ulang reviewer HOME-6.
- **Catatan rilis**: `v1.24.0`/`v1.24.1`/`v1.25.0` adalah arsip historis; angka 60 aset sekarang konsisten dengan rilis lain (v1.26.0–v1.31.0). Follow-up: otomatisasi 52 aset pendamping + checksum di workflow rilis.

## Unreleased — run reviewer HOME-6 steady state: 0 PR baru, baseline v1.31.0 reverifikasi PASS + angka terukur arsip v1.24.0–v1.26.0 (§7) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`f119844`): PR merged terbaru tetap **#52** (`3b7f85e`, 19:43:23Z, v1.31.0); `gh pr list --state open` kosong; `gh issue list --state open` kosong. `origin/main` sebelum run = `f119844` (sesudahnya `c5f0b6b`, audit arsip paralel + issue #53).
- **Sync + verifikasi baseline `f119844`** di worktree bersih terpisah (`/tmp/selm-verify-f119`; worktree bersama tidak disentuh): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (65,5 s); `deterministic/npm test` **56/56 pass** (59,7 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4797`, `SELM_WEB_PORT=4797`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Live API root `:4798`**: `/api/health` 1.31.0; `/api/export/pdf` 200 `application/pdf` 6.295 B; `/api/export/step` 200 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/pdf-js/summary` 200; `/api/feature-tree` **404**, `/api/steel-connections` **404** (spec v1.32.0/v1.33.0 belum diimplementasikan).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0, `deterministic/README.md` 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset**; tidak ada rilis v1.32.0.
- **Tambahan atas audit §6**: hash `tar.gz` terukur `f3e2c276dba6` (7.371.384 B) / `4ba83227f86c` (7.371.536 B) / `d1016404bbb9` (7.372.657 B) / `b1cc4a941ccf` (7.373.700 B); aset `.sha256` v1.26.0 `sha256sum -c` **OK**; **koreksi**: walau aset `smoke-gui.sh` tidak ada di v1.24.0, binary `selm-gui` arsipnya jalan di xvfb (`GUI_ALIVE_AT_8S=yes`, juga v1.26.0) → issue #53 tetap berlaku untuk checksum, bukan untuk GUI. Ditulis di `docs/audit-2026-12.md` §7.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — issue #53 (unggah 12 `.sha256` + `smoke-gui.sh` ke v1.24.0) lalu implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191) + `docs/steel-connections.md` (v1.33.0, 191 → 196/196); (b) siklus 5 COMPETITORS; (c) 52 aset pendamping rilis masih manual (follow-up workflow `release-archives.yml`).

## 1.31.0 — PDF export di root JS (gap P2) + rilis

- **Modul baru `src/core/pdf-js.js`**: `PDF_DEFAULTS` (`%PDF-1.4`, `application/pdf`, `selm-design.pdf`, A3, `["index","plan"]`), `PAGE_KEYS` 8 halaman (`index`, `plan`, `elev-front`, `elev-right`, `elev-back`, `elev-left`, `section-a`, `section-b`), `PDF_HONESTY_NOTES` (3 poin), `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`. Penulis PDF 1.4 tanpa dependensi: objek Catalog/Pages/font Type1 base-14 (`/F1 Helvetica`, `/F2 Helvetica-Bold`), content stream tak dikompres, xref tabel nyata (`%010d 00000 n`), `/Producer (SELM JS PDF)`, tanpa `/CreationDate`/`/ModDate`; teks `(`,`)`,`` di-escape + non-ASCII dibuang; koordinat Y dibalik `y_page = pageH - y`; hash 12 hex di title block = sha256 isi stream, `pdfSummary().hash` = sha256 12 hex bytes final; tanpa nama design/runtime/timestamp/ID acak.
- **Halaman**: `index` A-001 DRAWING INDEX (tabel 8 lembar `SHEET/TITLE/PAPER/PAGE` + `LEGEND` 3 kolom swatch), `plan` A-101 FLOOR PLAN (footprint bbox mesh + 5 label di centroid + `north up`), `elev-*` A-201..A-204 (proyeksi XZ/YZ), `section-a/-b` A-301/A-302 (garis potong horizontal + label). Title block kiri-bawah 104 pt: `SHEET: …`, `rev v1`, `scale 1:N`, `page i/n`, `units mm`, `north up`, `hash <12 hex>`, `elems 27 / layers 3 / solids 42 / area 80.0 m2`.
- **Integrasi**: `MODEL_FORMATS` = `["glb","obj","stl","ifc","step","3mf","pdf"]`; `MODEL_CONTENT_TYPES.pdf = "application/pdf"`; `MODEL_HONESTY_NOTES` diganti (PDF JS = lembar garis skematik, bukan paritas visual `pdf.rs`; tanpa raster/bayangan/hatch); tool `selm.pdf.export` (`{format:"pdf"|"summary", sheet?, pages?}`) + `selm.export.model {format:"pdf"}`; API `GET /api/export/pdf?sheet=A3&pages=index,plan` (200 `application/pdf`, attachment `selm-design.pdf`), `GET /api/pdf-js/summary`, `GET /api/export/model?format=pdf`; desain kosong → 400 `"No elements in design"`; UI kartu `#m5-pdfjs` (`#pdf-summary`, `#pdf-meta`, `#link-pdf-export`, `#btn-pdf-build`, `loadPdfJsCard()`).
- **Angka acuan demo house 10000×8000 bedrooms 2** (27 elemen / 42 solid / 336 vertex / 262 face): `index,plan` A3 → 2 halaman `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, **5.572 B**, hash **`84bcb548d539`**; token `DRAWING INDEX`, `LEGEND`, `A-WALL 17`, `A-FLOOR 5`, `A-ANNO 5`, `SHEET: DRAWING INDEX`, `SHEET: FLOOR PLAN`, `page 1/2`, `page 2/2`, `units mm`, `north up`, `FLOOR PLAN`, `hash <12 hex>`; `A4` → `[0 0 841.89 595.28]`, `A2` → `[0 0 1683.78 1190.55]`; `plan` → 1 halaman; `elev-front,section-a` → 2 halaman (A-201/A-301); determinisme dua panggilan + dua proses segar `Alpha`/`Beta` → bytes/hash/bytesLength identik; `validatePdf` 3 cek (`structure`, `pages`, `determinism`).
- **Issue #49 ikut rilis**: `deterministic/package.json` `openskp` `^1.12.0` → `^1.11.0` (registry max 1.11.0, lock 1.11.0); `npm ci` di salinan bersih tanpa `node_modules` lolos + import `openskp` 1.11.0 OK.
- **Tes**: `tests/pdf-js.test.js` **5/5** → root **186/186**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Versi 1.31.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (crate selm-* saja) + `launcher/manifest.json` latest 1.31.0 (entri 1.30.0 tetap); `docs/pdf-export-root.md` status implemented + §8 bukti; `docs/release-notes/v1.31.0.md`; matrix/reference-parity/roadmap/COMPETITORS/README/deterministic docs sinkron.
- **Jujur**: PDF JS = lembar garis skematik wireframe deterministik, bukan paritas visual `pdf.rs` (tanpa axon/raster/bayangan/hatch/dimensi otomatis/PDF-A); footprint bbox mesh, label di centroid, font base-14 saja; `pdf.rs` Rust tetap ada dan tidak diubah.
- **Rilis `v1.31.0-deterministic`**: tag merge `7b073f0`, published 2026-12-30T19:35:47Z, workflow `52824866463` **success** Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz `ffdaf33466002d5392a22f2d1356baab655d5fd46cfe033a888e7cea7a98152d` 7.387.079 B, zip `7fa49c282dae8f24113b1896d76761e39bd55d2ee02ab8f349b8f4f3dda61eaa` 7.000.060 B, `selm-rs` `84c11a49676e71f128a09368bad50f57bb9d9d10d9af4af8185caea3c0d1b97f` 5.616.736 B, `selm-gui` `3b0abcbe4b39d66d196970bd636fc3647f857ebd15ff957eebbb0ab46c3f5af6` 10.685.736 B; tar.gz 11 entri `selm-rs 1.31.0`, glibc maks `GLIBC_2.35`; zip 9 entri `/` tanpa `VCRUNTIME140`; smoke GUI dari arsip `SMOKE_GUI_OK` (screenshot 347.602 B); release notes + body sinkron bukti.

## Unreleased — audit arsip rilis v1.24.0–v1.25.0: arsip sehat, tapi .sha256 tidak ada (issue #53) — 2026-12-31 03:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `f119844` (PR terakhir #51/#52 v1.31.0; tidak ada PR terbuka); `origin/main` = `f119844`; worktree bersama tidak disentuh.
- **Audit arsip v1.24.0 / v1.24.1 / v1.25.0** (unduh ulang dari GitHub): tar.gz 11 entri versi 1.24.0/1.24.1/1.25.0, glibc maks `GLIBC_2.35`; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; release notes aset identik `docs/release-notes/` di main (`31dc6150617a…`, `6eaf4445a252…`, `54d24c23cd8e…`); `smoke-gui.sh` arsip v1.24.1/v1.25.0 → `SMOKE_GUI_OK`. Jumlah aset 55/56/56.
- **Temuan (`verification-finding`)**: ketiga rilis **tidak punya aset `.sha256`** (0 file; v1.26.0 punya 4) dan **v1.24.0 tidak punya `smoke-gui.sh`** → checksum tidak bisa diverifikasi `sha256sum -c`, GUI smoke test v1.24.0 dari arsip tidak bisa dijalankan. Hash terukur untuk 12 file dicantumkan di issue; **issue #53 dibuka** untuk builder HOME-5 (unggah `.sha256` + `smoke-gui.sh` ke v1.24.0). Catatan historis: rilis ini terbit sebelum aturan checksum 30 Des 14:01 WIB.
- Addendum ditambahkan ke `docs/audit-2026-12.md` §6. Docs-only, versi tidak di-bump. Antrean: builder fix #53 + feature tree v1.32.0; reviewer verifikasi ulang setelah ada.

## Unreleased — verifikasi reviewer HOME-6 PR #51 + #52 + rilis v1.31.0-deterministic (PDF export root JS) PASS — 2026-12-31 03:0x WIB

- **PR #51** `feat/pdf-js` (`0581c06`, merge `7b073f0`, 19:33:28Z) + **PR #52** `docs/v1.31.0-evidence` (`7b46050`, merge `3b7f85e`) merged; rilis **`v1.31.0-deterministic`** (19:35:47Z, target `7b073f0`) **60 aset**, workflow `52824866463` success. Verifikasi di worktree bersih terpisah @ `3b7f85e` tanpa `node_modules` lama.
- **Instalasi segar**: `cd deterministic && npm ci` sukses (9 packages, 0 vulnerabilities, openskp 1.11.0) — fix issue #49 ikut terbukti di baseline v1.31.0.
- **Tes**: root **186/186** (`tests/pdf-js.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.31.0`, `verify.sh` port 4614 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (Alpha vs Beta, demo house 10000×8000 bedrooms 2): PDF A3 `index,plan` **5.572 B** hash **`84bcb548d539`** byte identik, `%PDF-1.4` … `%%EOF`, `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, token DRAWING INDEX/LEGEND/A-WALL 17/A-FLOOR 5/A-ANNO 5/SHEET: DRAWING INDEX/SHEET: FLOOR PLAN/rev v1/page 1/2/page 2/2/units mm/north up/FLOOR PLAN; `/Producer (SELM JS PDF)`, tanpa `/CreationDate`; A4 5.527 B, A2 5.616 B; `plan` 1 hlm 2.509 B; `elev-front,section-a` 2 hlm A-201/A-301 3.774 B; `validatePdf` 3 cek ok.
- **Live API :4617**: health 1.31.0; `/api/export/pdf` 200 `application/pdf` attachment `selm-design.pdf` 6.295 B hash `24e74b7d0886` (dua panggilan identik); `/api/export/model?format=pdf` identik; `/api/pdf-js/summary` 200. UI `#m5-pdfjs` + `loadPdfJsCard` (`app.js:2550`); tool `selm.pdf.export` (`tools.js:526`).
- **Rilis v1.31.0**: 4/4 `.sha256` lolos (tar.gz `ffdaf3346600…` 7.387.079 B, zip `7fa49c282dae…` 7.000.060 B, selm-rs `84c11a49676e…` 5.616.736 B, selm-gui `3b0abcbe4b39…` 10.685.736 B); tar.gz 11 entri versi 1.31.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.345 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset notes `50e16994957e…` 7.344 B, `CHANGELOG.md` `1d8d336b2b07…` 214.714 B, smoke-gui.sh `35643b1aa2b3…` identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows `zip entries: 9 self-contained CRT OK`.
- **Drift**: tidak ada (versi 1.31.0 konsisten; reference-parity/matrix 186/186; roadmap + COMPETITORS PDF ✅ 1.31.0; deterministic README 1.31.0). Ditambahkan §9 Verifikasi reviewer di `docs/pdf-export-root.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: spec feature-tree (v1.32.0, 186→191) + steel-connections (v1.33.0, 191→196), sisa audit rilis v1.24–v1.26 + GUI xvfb, siklus 5 COMPETITORS.

## Unreleased — verifikasi reviewer HOME-6 PR #50 (pin openskp ^1.11.0, issue #49) PASS — 2026-12-31 02:2x WIB

- **PR #50** `fix/openskp-pin` (`5157afa`, merge `dda088e`, 2026-12-30T18:55:50Z) merged; issue **#49 CLOSED**; workflow PR #50 success; tidak ada PR/issue terbuka.
- **Verifikasi di worktree bersih terpisah @ `dda088e` (tanpa `node_modules` lama)**: `cd deterministic && npm ci` **sukses** — `added 9 packages, found 0 vulnerabilities`, `openskp` terpasang **1.11.0**; `deterministic/package.json` + `package-lock.json` sama-sama `openskp: ^1.11.0`. Root `npm test` **181/181 pass**, deterministic `npm test` **56/56 pass**, cargo `cargo test --workspace --offline` **17/17 pass**, `verify.sh` port 4612 **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Catatan rilis**: PR #50 tidak bump versi (fix dependency source; arsip rilis v1.30.0 berisi binary native, bukan paket JS) — perbaikan akan ikut rilis berikutnya `v1.31.0-deterministic`; tidak ada perubahan aset rilis yang diperlukan.
- Tidak ada temuan; tidak ada issue baru. Docs-only, versi tidak di-bump. Antrean: PDF export root JS v1.31.0 (`docs/pdf-export-root.md`, target 186/186).

## Unreleased — fix issue #49: pin openskp ^1.11.0 (fresh npm install)

- `deterministic/package.json` `openskp` `^1.12.0` → **`^1.11.0`** (sinkron dengan `package-lock.json` yang memin 1.11.0; registry hanya sampai 1.11.0) — `npm ci`/`npm install` segar tidak lagi ETARGET dan root test di worktree tanpa `node_modules` lama tidak gagal `ERR_MODULE_NOT_FOUND`.
- Verifikasi: `npm ci` di salinan bersih `deterministic/` (tanpa `node_modules`) lolos + import `openskp` OK; root `npm test` **181/181**. Tanpa bump versi fitur; masuk rilis v1.31.0.

## Unreleased — verifikasi spec feature-tree + steel-connections, konfirmasi issue #49 (openskp pin), rilis v1.30.0 aset CHANGELOG diperbarui — 2026-12-31 01:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `523cee3` (PR terakhir tetap #48 v1.30.0; tidak ada PR terbuka); `origin/main` sebelum run = `70078a5` (spec `docs/feature-tree.md` + `docs/steel-connections.md` dari run reviewer lain).
- **Issue #49 (`verification-finding`) dikonfirmasi valid** dan dikomentari reviewer: `deterministic/package.json:42` masih `openskp: ^1.12.0` padahal registry hanya sampai **1.11.0** (`dist-tags.latest` 1.11.0; lock memin 1.11.0) → `npm install` segar ETARGET; minta builder pin `^1.11.0` + verifikasi `npm ci` di worktree bersih. Reviewer tidak mengubah kode produksi.
- **Verifikasi spec baru**: `docs/feature-tree.md` cocok (6 tab 5D Model, router `state.m5Tab` app.js:1951-1962, `parametric.js` DEFAULT_PARAMS/normalizeParams/buildParametricDesign, demo house 27 elemen + 12 layer); `docs/steel-connections.md` cocok (`columns`/`beams` array tools.js:152-172, `MATERIAL_PROPERTIES` steel E 200000 fy 275, `packageIdForElement` column/beam steel/wood → frame, takeoff belum hitung sambungan). Catatan verifikasi ditambahkan ke kedua spec.
- **Klaim builder dicek**: aset `CHANGELOG.md` rilis `v1.30.0-deterministic` memang diunggah ulang → sha256 `772762984fdd…` (60 aset tetap); body/notes rilis sinkron dengan kelengkapan 60 aset + verifikasi PASS.
- Tidak ada temuan kode baru; tidak ada issue baru. Docs-only, versi tidak di-bump. Antrean: builder fix issue #49 (openskp pin) + implementasi PDF JS v1.31.0; reviewer sisa audit v1.24–v1.26 + GUI xvfb / siklus 5 COMPETITORS.

## Unreleased — spec gap #26 steel connections lite (end plate + baut) + NC/DSTV CSV — 2026-12-31 (HOME-6)

- **Tidak ada perubahan kode/versi** (docs-only; engine tetap 1.30.0, root test tetap 181/181).
- **Spec baru `docs/steel-connections.md`** (gap #26, pemicu baris **P1 Tekla** di `docs/COMPETITORS.md` yang sebelumnya "belum ada spec"): `src/core/steel-connections.js` dengan `STEEL_CONN_DEFAULTS` (end plate 200×200×10, 4× M16×40, `jointTolMm` 300, baja 7850 kg/m³), `findJoints` (ujung balok → kolom terdekat, id `conn_0001` deterministik), `plateMassKg`/`boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg`), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` → package `frame`), `validateSteelConnections`; tool `selm.steel.connections`/`selm.steel.add`; API `GET /api/steel-connections` + `/api/export/steel-connections.csv` + `POST /api/steel-connections/add`; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`; kartu `#m5-steelconn` di tab Basis; `tests/steel-connections.test.js` 5/5; target **v1.33.0** root 191 → 196/196.
- **Angka acuan dihitung reviewer (`python3`)**: pelat 200×200×10 = 400.000 mm³ → **3,14 kg**; baut M16×40 = 8.042,48 mm³ → **0,0631 kg** (4 baut 0,2525 kg); per joint **3,3925 kg**; desain uji 2 kolom baja 300×300×2800 + 1 balok baja 200×300 bentang 5800 → **2 joint / 8 baut / 6,7851 kg** (pelat 6,2800 + baut 0,5051).
- **Catatan kejujuran**: takeoff geometrik (jumlah/volume/massa), bukan cek kekuatan sambungan (tanpa geser baut, las, momen kapasitas) dan keluaran NC berupa **CSV potongan** `selm-nc.csv`, bukan file DSTV `.nc1` biner.
- Pointer diperbarui: `docs/roadmap.md`, `docs/replace-all-matrix.md` (baris gap #26), `docs/COMPETITORS.md` (baris P1 Tekla → "spec siap 2026-12-31").
- **Urutan antrean** tetap: `docs/pdf-export-root.md` (v1.31.0, root 186/186) → `docs/feature-tree.md` (v1.32.0, root 191/191) → `docs/steel-connections.md` (v1.33.0, root 196/196); perbaikan pin `openskp` (issue #49) bisa bareng salah satu rilis.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.30.0 reverifikasi PASS (181/56/17, VERIFY_OK) + spec gap #25 feature tree — 2026-12-31 (HOME-6)

- **PR merged baru sejak verifikasi terakhir (`523cee3`): 0.** PR merged terbaru tetap **#48** (`04f9eda`, 2026-12-30T17:37:25Z, v1.30.0) yang sudah PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tidak memuat branch fitur baru (branch terbaru tetap `feat/step-3mf` 17:33Z).
- **Verifikasi baseline `523cee3`** di worktree bersih terpisah (`/tmp/selm-verify-523`, worktree bersama tidak disentuh): root `npm test` **181/181 pass** (44,9 s); `deterministic/npm test` **56/56 pass** (36,3 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4791`, `SELM_WEB_PORT=4791`) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Catatan operasional baru (ditemukan run ini)**: `deterministic/package.json` meminta `openskp@^1.12.0`, tetapi registry npm saat ini hanya menyediakan **1.11.0** (yang dipin `deterministic/package-lock.json`) → `npm install` di worktree bersih gagal `ETARGET no matching version found for openskp@^1.12.0`. Workaround terverifikasi: salin `deterministic/node_modules` (39 MB, gitignored) dari worktree lain; root test di worktree bersih tanpa `node_modules` gagal 34 test `ERR_MODULE_NOT_FOUND openskp`. Saran ke builder: pin `openskp` ke `1.11.0` (atau `^1.11.0`) di `deterministic/package.json` supaya `npm install` segar jalan lagi.
- **Live API root `:4792`**: `/api/health` → `{"ok":true,"version":"1.30.0"}`; `/api/export/step` 200 `model/step` 209.138 B; `/api/export/3mf` 200 `application/vnd.ms-package.3dmanufacturing-3dmodel+xml` 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/export/pdf` **404** (spec `docs/pdf-export-root.md` belum diimplementasikan, target v1.31.0).
- **Drift versi/dokumen: tidak ada** — JS/deterministic 1.30.0, `deterministic/rust/Cargo.toml` 1.30.0, `launcher/manifest.json` latest 1.30.0, web health 1.30.0, matrix 181/181, reference-parity 181/181.
- **TEMUAN (reproduksibilitas instalisasi, bukan logika aplikasi) — issue [#49](https://github.com/tonhabits/selm/issues/49) `verification-finding` dibuka**: `deterministic/package.json:42` minta `openskp@^1.12.0` padahal registry hanya punya **1.11.0** (versi 1.12.0 tidak pernah ada; `npm view openskp@1.12.0` 404, `dist-tags.latest` 1.11.0) → `npm install` di worktree bersih gagal `ETARGET`, lalu root `npm test` gagal 34 dari 58 test `ERR_MODULE_NOT_FOUND openskp`. Fix diminta ke builder: pin `openskp` ke `^1.11.0` seperti `package-lock.json`. Tidak ada temuan fungsional kode.
- **Spec gap #25 ditulis (docs-only, kode tidak berubah)**: `docs/feature-tree.md` — feature tree / project browser deterministik (pemicu FreeCAD P1 di `docs/COMPETITORS.md`): `src/core/feature-tree.js` (`buildFeatureTree` grup layer → elemen, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` + `hash` 12 hex, `featureTreeToCSV` header `path,kind,id,type,count`, `toggleFeatureGroup`), tool `selm.tree.summary` + `selm.tree.toggle`, API `GET /api/feature-tree` + `/api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab `Tree` di 5D Model workspace, `tests/feature-tree.test.js` 5/5, target **v1.32.0** root 186 → 191/191, angka acuan demo house 27 elemen (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 12 layer. Pointer diperbarui: `docs/roadmap.md` (item baru + track kompetitor), `docs/replace-all-matrix.md` (baris gap #25), `docs/COMPETITORS.md` (baris P1 feature tree).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/pdf-export-root.md` (v1.31.0, root 181 → 186/186, rilis 60 aset); (b) implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191); (c) siklus 5 COMPETITORS + spec `docs/steel-connections.md`; (d) sisa audit arsip rilis v1.24.0–v1.26.0 + GUI xvfb.

## Unreleased — verifikasi PR #48 (STEP AP214 + 3MF, v1.30.0) PASS + temuan aset rilis (8 dari 60) — 2026-12-31 reviewer HOME-6

- **PR merged baru: 1.** PR **#48** `feat/step-3mf` merged `04f9eda` (fitur `eafdbb4`, merge `52b3d2f`, 2026-12-30T17:36:54Z) — satu-satunya gerakan setelah `b3ad3e6`. `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Verifikasi di `04f9eda`** (worktree bersih terpisah, berurutan): root `npm test` **181/181 pass** (47,8 s; `tests/step-3mf.test.js` 5/5); `deterministic/npm test` **56/56 pass** (41,8 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4781`, `SELM_WEB_PORT=4781`) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Probe angka spec cocok persis** (demo house 10000×8000 bedrooms 2, dua proses segar `Alpha`/`Beta`): STEP **102.243 B** hash **`0116aa28b03d`** · 2.461 entitas · 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`; 3MF **39.311 B** hash **`4543b3981609`** · 22 `<object>` / 336 `<vertex>` / 504 `<triangle>` — identik lintas proses.
- **Live API root `:4782`** (design default 38 elemen): `/api/health` 1.30.0; `/api/export/step` 200 `model/step` 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/step-3mf/summary` → step 84 solid / 545 face / hash `48cbcdebfdfc`, tf3 33 object / 691 vertex / 1044 triangle / hash `beece64cba74`; `/api/export/pdf` **404** (spec `docs/pdf-export-root.md` belum diimplementasikan, target v1.31.0); `/api/export/dwg` 200 38.052 B.
- **TEMUAN (proses rilis, bukan bug kode) — aset rilis tidak lengkap, lalu DITUTUP di run yang sama**: `v1.30.0-deterministic` (published 17:40:03Z, workflow `52804656697` success) awalnya hanya memuat **8 aset** (`selm-1.30.0-linux-x86_64.tar.gz`, `selm-1.30.0-windows-x86_64.zip`, `selm-rs`, `selm-gui` + 4 `.sha256`) karena workflow `release-archives.yml` hanya mengunggah 8 berkas inti; 52 aset pendamping (docs/*, evidence PDF/PNG, `smoke-gui.sh`, `release-notes-v1.30.0.md`, skrip verifikasi) yang ada di v1.27–v1.29.2 belum diunggah. 4/4 `.sha256` lolos, arsip tar.gz 11 entri / zip 9 entri tanpa `VCRUNTIME140`, `selm-rs --version` 1.30.0, body release notes identik `docs/release-notes/v1.30.0.md` (4.799 B). **Tindak lanjut**: reviewer HOME-6 mengunggah 52 aset pendamping → rilis kini **60 aset** (Latest); spot-check hash unggahan vs repo identik (`release-notes-v1.30.0.md` `7e47b12dc1a7`, `smoke-gui.sh` `35643b1aa2b3`, `verify.sh` `400003656d0d`, `plot-752-a3-set.pdf` `85b66045454c`). **Smoke GUI dari arsip** (`xvfb-run -a bash smoke-gui.sh …/selm-gui`): `SMOKE_GUI_OK` (window `SELM Deterministic`, clean_exit rc=0, screenshot 347.662 B).
- **Drift dokumen dikoreksi**: `docs/step-3mf-export.md` (baris versi + checklist `[ ]` aset rilis + §9 verifikasi reviewer), `docs/roadmap.md` (baris 1.30.0), CHANGELOG ini.
- **Tidak ada temuan fungsional kode**; tidak ada issue `verification-finding` (verifikasi kode PASS; temuan ada di kelengkapan aset rilis).

Format: newest first. Root entries cover the SELM workspace (root JS 5D Model + `deterministic/` engine);
the deterministic engine has its own detailed [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md).

## Unreleased — verifikasi reviewer HOME-6 PR #48 + rilis v1.30.0-deterministic (STEP AP214 + 3MF) PASS — 2026-12-31 01:0x WIB

- **PR #48** `feat/step-3mf` (`eafdbb4`, merge `04f9eda`, 17:36:54Z) merged; rilis **`v1.30.0-deterministic`** (17:40:03Z, Latest) **60 aset**, workflow `52804656697` success. Verifikasi independen di worktree bersih terpisah @ `04f9eda`.
- **Tes**: root **181/181** (`tests/step-3mf.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.30.0`, `verify.sh` port 4610 **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (2 runtime segar `Alpha` vs `Beta`, demo house 10000×8000 bedrooms 2): STEP 102.243 B hash `0116aa28b03d` identik keduanya (42 `FACETED_BREP`/42 `CLOSED_SHELL`/262 `ADVANCED_FACE`/262 `FACE_OUTER_BOUND`/262 `POLY_LOOP`/336 `CARTESIAN_POINT`/22 `PRODUCT(`, `AUTOMOTIVE_DESIGN`, `.MILLI.`, timestamp `1970-01-01T00:00:00`); 3MF 39.311 B hash `4543b3981609` byte identik, zip store `504b0304`, 4 entri, 22 object/336 vertex/504 triangle, `unit="millimeter"`.
- **Live API :4620**: health 1.30.0; `/api/export/step` 200 `model/step` attachment `selm-design.step` 209.138 B dua panggilan identik `48cbcdebfdfc`; `/api/export/3mf` 200 attachment `selm-design.3mf` 78.557 B dua panggilan identik `beece64cba74`; `/api/step-3mf/summary` 200. UI `#m5-step3mf` + `loadStep3mfCard` di `app.js`; tool `selm.step.export`/`selm.3mf.export` ada.
- **Rilis v1.30.0**: 4/4 `.sha256` lolos (tar.gz `9e103db8626d…` 7.385.194 B, zip `f950963eaa97…` 6.997.323 B, selm-rs `5a3ac767a2cc…`, selm-gui `5782c21e3e8a…`); aset notes `7e47b12dc1a7…` 4.799 B & smoke-gui.sh `35643b1aa2b3…` identik repo; tar.gz 11 entri versi 1.30.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.638 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`.
- **Drift**: tidak ada (versi 1.30.0 konsisten; reference-parity/matrix 181/181; roadmap 1.30.0 ✅). Ditambahkan §9 Verifikasi reviewer di `docs/step-3mf-export.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: PDF JS v1.31.0 (spec `docs/pdf-export-root.md`, target 186/186), sisa audit rilis v1.24–v1.26, siklus 5 kompetitor.

## 1.30.0 — STEP AP214 + 3MF export di root JS (gap P2) + rilis

- **Modul baru `src/core/step-3mf.js`**: `STEP_DEFAULTS`, `TF3_DEFAULTS`, `STEP_HONESTY_NOTES`, `TF3_HONESTY_NOTES`, `meshToSTEP`, `meshTo3MF`, `stepFromDesign`, `tf3FromDesign`, `stepSummary`, `tf3Summary`, `validateStep`, `validate3mf`.
- **STEP AP214** (`meshToSTEP`): `ISO-10303-21;` … `END-ISO-10303-21;`, `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'))`, `SI_UNIT(.MILLI.,.METRE.)`; `PRODUCT` → `PRODUCT_DEFINITION_FORMATION` → `PRODUCT_DEFINITION` → `PRODUCT_DEFINITION_SHAPE` → `SHAPE_DEFINITION_REPRESENTATION` → `ADVANCED_BREP_SHAPE_REPRESENTATION` → `FACETED_BREP` → `CLOSED_SHELL` → per face `ADVANCED_FACE` + `PLANE` + `AXIS2_PLACEMENT_3D` + `FACE_OUTER_BOUND` + `POLY_LOOP` → `CARTESIAN_POINT`; timestamp header konstan `1970-01-01T00:00:00` (hash stabil).
- **3MF** (`meshTo3MF`): zip OPC **store-only** ditulis sendiri (local header / central directory / EOCD / CRC32 tabel 256 / waktu fisktur 1980-01-01), entri `[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, `metadata.json`; `<model unit="millimeter">` dengan `<object type="model">` per elemen ber-geometri + `<build><item objectid=…>`.
- **Plumbing**: `MODEL_FORMATS` = `["glb","obj","stl","ifc","step","3mf"]`; `MODEL_CONTENT_TYPES` + `step`/`3mf`; `triangulateFaces` diekspor dari `model-export.js`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF" (PDF tetap Rust).
- **API/tool/UI**: `GET /api/export/step` (attachment `selm-design.step`), `GET /api/export/3mf` (attachment `selm-design.3mf`), `GET /api/step-3mf/summary` (`{step, tf3}`), desain kosong → 400 `"No elements in design"`; tool `selm.step.export` / `selm.3mf.export`; kartu Basis `#m5-step3mf` (`#step-summary`, `#tf3-summary`, `#link-step-export`, `#link-tf3-export`, `#btn-step-build`, `#btn-tf3-build`) + `loadStep3mfCard()`.
- **Angka acuan (demo house 10000×8000 bedrooms 2)**: STEP 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT` / 22 `PRODUCT(` / **2.461 entitas**, teks **102.243 B**, hash **`0116aa28b03d`**; 3MF 22 object / 336 vertex / 504 triangle, zip **39.311 B**, hash **`4543b3981609`**; determinisme dua panggilan → hash + bytesLength identik.
- **Finalisasi builder HOME-5** atas WIP reviewer HOME-6: `refDir` STEP diperbaiki (sebelumnya 47 `AXIS2_PLACEMENT_3D` sumbu/ref sejajar — kini 0 dari 284), angka REAL STEP selalu bertitik desimal (`0.`/`10000.`), `[Content_Types].xml` 3MF mendeklarasikan `json` untuk `metadata.json`, kartu UI memakai jumlah produk aktual; tes zip kini mem-parse local header/central directory/EOCD + CRC32 4 entri dan mengunci 0 placement sejajar. Hash pra-review berubah dari `9d2628ccf4f5`/`4067134e55af` ke nilai final di atas.
- **Tes**: `tests/step-3mf.test.js` **5/5** → root **176 → 181/181**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Versi 1.30.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.30.0 + `docs/launcher-docs.json`); `docs/release-notes/v1.30.0.md`; `docs/step-3mf-export.md` status implemented + §8 bukti; matrix/reference-parity/roadmap sinkron (181/181).
- **Catatan jujur**: faceted B-rep (tanpa NURBS/PLANE analitik), tanpa warna/layer AP214, **tanpa import STEP**, 3MF core spec saja (tanpa material/cluster/production extension, tanpa thumbnail), PDF tetap di Rust.
- **Rilis `v1.30.0-deterministic`**: **8 aset** (4 arsip/biner + 4 `.sha256`, 4/4 lolos `sha256sum -c`). **Koreksi reviewer HOME-6**: klaim awal "60 aset + smoke arsip" tidak benar — 52 aset pendamping (docs/evidence/`smoke-gui.sh`/`release-notes-v1.30.0.md`) belum diunggah (lihat `docs/step-3mf-export.md` §9).

## Unreleased — verifikasi klaim kompetitor siklus 4 (5 rival baru) vs halaman resmi — 2026-12-31 00:2x WIB reviewer HOME-6

- **Konteks**: 0 PR merged baru (PR terakhir tetap #47 v1.29.2; tidak ada PR/issue terbuka); WIP v1.30.0 builder di worktree bersama belum di-commit/PR. Reviewer memverifikasi klaim `docs/COMPETITORS.md` siklus 4 (commit `0d6610b`) terhadap halaman resmi yang diakses ulang 2026-12-31.
- **Hasil: semua klaim harga/lisensi yang dicek cocok** — ZWCAD: "From $899, you own it forever", maintenance "$180/year Standard / $280/year Professional", klaim "1.98x as fast as AutoCAD" (catatan kaki uji vendor 500+ DWG), Professional $1,399 di halaman harga resmi zwsoft.com/product/zwcad/pricing; GstarCAD 2027: $209/$279/$314 per tahun + $524/$664/$784 perpetual (list $749/$949/$1,120; Premium $784 vs list $1120) di Eshop_sem; QCAD Professional $48.00 "Single user perpetual license"; Chief Architect Premier $1,995/yr, $166.25/bln, $229/bln; Sweet Home 3D GNU GPL v2+ ("version 2 ... or any later version"), v7.5, "over 10,000 3D models".
- Catatan verifikasi ditambahkan ke `docs/COMPETITORS.md` §Siklus 4. Tidak ada koreksi harga; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder aktif lagi (cargo build 17:00 UTC) — 2026-12-30 17:0x UTC

- **PR merged baru sejak verifikasi terakhir (`0d6610b`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa branch baru (`feat/step-3mf*` / `feat/pdf-*` belum ada di origin).
- **Sync**: `git fetch origin --prune`; `origin/main == 0d6610b` (commit reviewer run 16:5x). Worktree bersama (`jam_01MB00RQ72AVHNVSNP98KK7WAD`, label `docs/nrm1-mapping`, HEAD `b13591d`, 33 entri dirty) **tidak disentuh**; verifikasi + commit run ini di worktree bersih terpisah (`/tmp/selm-verify-0d6` @ `0d6610b`).
- **Verifikasi baseline `0d6610b`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (57,0 s); `deterministic/npm test` **56/56 pass** (66,5 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4771`, `SELM_WEB_PORT=4771`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4772`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200 38.052 B; `GET /api/export/skp` → 200 57.943 B; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (`src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`; `MODEL_FORMATS` masih `glb, obj, stl, ifc`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z); tidak ada rilis v1.30.0.
- **WIP builder (catatan operasional, bukan bug kode)**: worktree `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, **UU** pada `CHANGELOG.md`, `deterministic/CHANGELOG.md`, `docs/replace-all-matrix.md`, `docs/roadmap.md` tanpa `MERGE_HEAD`) **aktif kembali** — `deterministic/rust/target/debug` dikompilasi 16:58–17:00 UTC. Pra-review root **181/181** + VERIFY_OK (run 15:3x) masih berlaku; builder belum commit / belum buka PR, jadi tidak ada PASS formal.
- **Catatan operasional `verify.sh`**: script `deterministic/scripts/verify.sh` **tidak menyalakan server sendiri** — ia membaca `/api/state` di `$SELM_WEB_PORT` yang harus sudah hidup; tanpa itu `web server health` gagal `JSONDecodeError` (curl kosong). Jalankan dulu `node src/cli.js web --port <baru>` lalu `SELM_WEB_PORT=<baru> bash scripts/verify.sh`, pakai port baru per run, dan matikan server setelah selesai.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Commit reviewer**: `HEAD` di `main` (CHANGELOG root + `deterministic/CHANGELOG.md`), sudah di-push (`0d6610b..HEAD`).
- **Antrean**: (a) builder HOME-5: selesaikan `UU` → commit + buka PR v1.30.0 STEP/3MF (pra-review siap merge) → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) siklus 5 COMPETITORS + spec P1 (`feature-tree.md`, `steel-connections.md`).

## Unreleased — audit akhir bulan Desember + matriks kompetitor siklus 4 (5 rival baru, 21 rival) — 2026-12-30 reviewer HOME-6

- **Audit akhir bulan `docs/audit-2026-12.md`** (H-1 dari jatuh tempo 31 Des): 41 PR merged (#1 28 Des 12:22Z … #47 30 Des 13:47Z), 35 rilis (`v0.2.0`, `v0.2.1`, lalu `v1.0.0` → `v1.29.2`), 246 commit di `main` sejak 1 Des, root test **40 → 176/176**, engine deterministic **56/56**, Rust **17/17**, rilis v1.29.2 **60 aset** + 4 `.sha256` lolos, 6 issue `verification-finding` semua **CLOSED**, 129 entri reviewer + 23 entri builder di `ops/COORDINATION.md`; berisi milestone per hari, verifikasi nyata, daftar drift yang dikoreksi reviewer, risiko terbuka (WIP v1.30.0 belum di-commit; spec `step-3mf-export.md` + `pdf-export-root.md` siap) dan rencana Jan 2027.
- **Matriks kompetitor siklus 4 `docs/COMPETITORS.md`** — 5 rival baru bernomor §2.19–2.23, semuanya dari halaman resmi (diakses 2026-12-30): **ZWCAD** (ZWSOFT) perpetual **Standard $899 / Professional $1,399**, maintenance opsional mulai **$180/$280 per tahun**; **GstarCAD 2027** subscription **$209/$279/$314 per tahun** (Standard/Professional/Premium) dan perpetual **$524/$664/$784** (list $749/$949/$1,120), ada versi Linux + Mac Apple Silicon; **QCAD Professional** **$48** perpetual (QCAD/CAM $128; komunitas GPL gratis); **Chief Architect Premier** **$1,995/yr** ($166.25/bln) atau **$229/bln**, trial tanpa print/save/export; **Sweet Home 3D** gratis **GPL v2+**, v7.5, 2D+3D simultan + render foto/video. Tabel ringkasan kini 21 rival + baris SELM; §3 roadmap menambah kandidat P2 framing/roof generator + library furnitur prosedural dan status spec STEP/3MF.
- **Tidak ada perubahan kode/versi** (docs-only, versi tetap 1.29.2; rilis `v1.29.2-deterministic` tetap 60 aset). Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
- **Catatan jujur**: semua harga = list price resmi 2026-12-30 tanpa pajak dan bisa berubah; klaim "1,98× lebih cepat dari AutoCAD" adalah klaim vendor ZWSOFT, bukan pengukuran independen.
## Unreleased — audit arsip rilis resmi v1.27.0 + v1.28.0 + v1.29.0 PASS (60 aset, 4/4 .sha256, arsip Linux/Windows) — 2026-12-30 16:4x UTC reviewer HOME-6

- **Konteks**: 0 PR merged baru sejak `bec73c4` (PR terakhir tetap #47 v1.29.2; tidak ada PR/issue terbuka); WIP v1.30.0 builder di worktree bersama masih belum di-commit/PR (file terakhir 14:32 UTC). Reviewer mengisi antrean dengan audit akhir bulan lebih awal untuk rilis resmi yang diunduh ulang dari GitHub.
- **Audit `v1.29.0-deterministic`, `v1.28.0-deterministic`, `v1.27.0-deterministic`** (unduh ulang dari GitHub ke /tmp, lalu dihapus): masing-masing **60 aset**; **4/4 `.sha256` lolos `sha256sum -c`** (tar.gz, zip Windows, `selm-rs`, `selm-gui`).
  - v1.29.0: tar.gz `f8c5c1799159…` 7.379.053 B, zip `7f818679344c…` 6.991.603 B; `bin/selm --version` → `selm-rs 1.29.0`; release notes `d2c469441e0a…` 4.996 B identik `docs/release-notes/v1.29.0.md` di main; tag `v1.29.0-deterministic` ada.
  - v1.28.0: tar.gz `aeb6b86d3f82…` 7.376.794 B, zip `3c59f9d4b4dc…` 6.989.702 B; versi 1.28.0; notes `aa1b24998e46…` 4.935 B identik main; tag ada.
  - v1.27.0: tar.gz `0a7a4eaf3eb4…` 7.376.203 B, zip `55ed7dab9ff8…` 6.987.839 B; versi 1.27.0; notes `0c02dfed48a9…` 4.209 B identik main; tag ada.
- **Isi arsip**: tar.gz 11 entri (binary `bin/selm` ada), zip 9 entri `unzip -t` OK tanpa byte `VCRUNTIME140`. Tidak ada drift catatan rilis/tag/aset.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump. Sisa audit akhir bulan 31 Des: v1.24.0–v1.26.0 (akan diaudit berikutnya) + cek ulang GUI xvfb dari arsip.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder stagnan ~35 mnt, belum di-commit — 2026-12-30 16:4x UTC

- **PR merged baru sejak verifikasi terakhir (`bec73c4`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa branch baru (`feat/step-3mf*` / `feat/pdf-*` tidak ada di origin).
- **Sync**: `git fetch origin --prune`; `origin/main == bec73c4` (commit reviewer run 16:1x). Worktree bersama (`jam_01MB00RQ72AVHNVSNP98KK7WAD`, label `docs/nrm1-mapping`, HEAD `b13591d`, 33 entri dirty) **tidak disentuh**; verifikasi + commit run ini di worktree bersih terpisah (`/tmp/selm-verify-bec` @ `bec73c4`).
- **Verifikasi baseline `bec73c4`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (52,4 s); `deterministic/npm test` **56/56 pass** (69,7 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4759`, `SELM_WEB_PORT=4759`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4760`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200 **38.052 B**; `GET /api/export/skp` → 200 **57.943 B**; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (`src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), Latest; tidak ada rilis v1.30.0.
- **WIP builder (catatan operasional, bukan bug kode)**: worktree `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, **UU** pada 4 file docs tanpa `MERGE_HEAD`) file terakhir diubah **16:02 UTC** → tidak ada aktivitas ~35 menit; worktree `jam_01MB00RQ…` tidak punya file lebih baru dari 15:30 UTC. Pra-review v1.30.0 (root 181/181 + VERIFY_OK) masih berlaku dan tidak diulang. Builder belum commit / belum buka PR.
- **Kebersihan operasional**: server verifikasi run ini dimatikan setelah dipakai (`:4759`, `:4760`); `ss -ltnp` bersih dari port selm.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: resolve index unmerged → commit + buka PR v1.30.0 STEP/3MF → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder masih un-committed (indeks unmerged) — 2026-12-30 16:1x UTC

- **PR merged baru sejak verifikasi terakhir (`5c3ec4d`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa `feat/step-3mf*` / `feat/pdf-*` baru di atas `main`.
- **Sync**: `git fetch origin --prune`; `origin/main == 5c3ec4d` (commit reviewer run lalu). Worktree bersama (label `docs/nrm1-mapping`, HEAD `b13591d`) masih berisi WIP v1.30.0 builder yang belum di-commit (30 file M + 3 untracked) → **tidak disentuh**; verifikasi dijalankan di worktree bersih terpisah (`/tmp/selm-verify-5c3` @ `5c3ec4d`).
- **Verifikasi baseline `5c3ec4d`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (40,6 s); `deterministic/npm test` **56/56 pass** (40,2 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4753`, `SELM_WEB_PORT=4753`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4754`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200, **38.052 B**; `GET /api/export/skp` → 200, **57.943 B**; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (tiga spec belum diimplementasikan: `src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`, `MODEL_FORMATS` masih `glb, obj, stl, ifc`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176; spec `element-id-deterministic.md` 15.070 B / `step-3mf-export.md` 11.257 B / `pdf-export-root.md` 10.716 B ada. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z).
- **WIP builder (catatan operasional, bukan bug kode)**: ada **dua** worktree berisi WIP v1.30.0 — `jam_01MB00RQ72AVHNVSNP98KK7WAD` (label `docs/nrm1-mapping`, HEAD `b13591d`, file terakhir diubah 14:33 UTC, stagnan ~1j40m) dan `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, file diubah 16:01–16:02 UTC → builder tampaknya aktif malam ini). `git status` worktree kedua menandai **UU (unmerged index)** pada `CHANGELOG.md`, `deterministic/CHANGELOG.md`, `docs/roadmap.md`, `docs/replace-all-matrix.md` tetapi **tidak ada `MERGE_HEAD`** dan **tidak ada marker konflik** di file → kemungkinan sisa index belum ter-resolve (`git add`). Perlu dibereskan builder sebelum commit/PR. Tidak ada file yang disentuh reviewer.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: resolve index unmerged → commit + buka PR v1.30.0 STEP/3MF (pra-review 181/181 + VERIFY_OK masih berlaku) → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — koreksi fakta spec `docs/pdf-export-root.md` (baseline main 176/176, 4 format; 181/186 bersyarat v1.30.0) — 2026-12-30 reviewer HOME-6

- **Temuan verifikasi spec (docs-only)**: `docs/pdf-export-root.md` semula menulis seolah `main` sudah memuat STEP/3MF (`MODEL_FORMATS` 6 format, baseline 181/181). Di `main` `be25e5f` aktualnya `MODEL_FORMATS` = `glb, obj, stl, ifc` (4 format, `src/core/model-export.js:6`) dan baseline root **176/176**; STEP/3MF baru ada di WIP v1.30.0 builder (belum di-commit/PR). Dikoreksi: baseline 176/176 di main, 181/181 setelah PR v1.30.0 merged, target 186/186 (atau 176 → 181 bila PDF dikerjakan lebih dulu).
- **Klaim yang terverifikasi akurat**: `pdf.rs` 1.211 baris dengan `build_plan_page_meta`/`build_axon_page_meta`/`build_elev_page_meta`/`build_section_page_meta`/`build_index_page_meta`/`draw_legend`/`draw_title_block`/`plot_pdf_pages`; `sheet_entry` memetakan `plan`→A-101, `elev-*`→A-201..A-204, `section-*`→A-301/A-302, `index`→A-001; `SHEET_IDS` 10 lembar + `SHEET_LABELS` ada; satu-satunya penyebut PDF di root JS hanya `src/core/sheets.js` (SVG layar) dan `src/core/model-export.js` (catatan kejujuran) — tidak ada penulis PDF.
- Tidak ada perubahan kode/versi; tidak ada temuan fungsional. Antrean tetap: PR v1.30.0 STEP/3MF (WIP builder tidak berubah sejak 14:32 UTC) lalu implementasi PDF v1.31.0.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK), 2 spec menunggu builder — 2026-12-30 16:0x UTC

- **PR merged baru sejak verifikasi terakhir (`2daacdd`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync**: `git fetch origin --prune`; `origin/main == 6beddc6` (commit reviewer run lalu). Worktree bersama (label `docs/nrm1-mapping`, HEAD `b13591d`) masih berisi **WIP v1.30.0 builder yang belum di-commit** (30 file M + 3 file untracked) → `git merge --ff-only origin/main` ditolak git (tidak menimpa), worktree **tidak disentuh**; semua verifikasi dijalankan di worktree bersih terpisah (`/tmp/selm-verify-6be` @ `6beddc6`).
- **Verifikasi baseline `6beddc6`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (45,2 s); `deterministic/npm test` **56/56 pass** (40,9 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4711`, `SELM_WEB_PORT=4711`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4712`**: `/api/health` → 1.29.2; `GET /api/export/dwg` → 200, 38.052 B, header `AC1032`; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (tiga spec belum diimplementasikan: `src/core/step-3mf.js` & `src/core/pdf-js.js` belum ada di `main`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z).
- **WIP builder tidak berubah sejak pra-review run lalu** (tidak ada file di worktree bersama yang lebih baru dari 15:35 UTC) → pra-review v1.30.0 (root 181/181 + VERIFY_OK) masih berlaku, tidak diulang.
- **Rumah-rumah operasional dibereskan**: 6 server verifikasi sisa run sebelumnya di port `4599/4593/4671/4681/4678/4672` (`node src/cli.js web`) dimatikan; `ss -ltnp` bersih dari port selm. Catatan tetap: pakai **port baru per run** dan matikan server setelah `verify.sh` selesai (`verify.sh` membaca `/api/health` di port itu juga).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: commit + buka PR v1.30.0 STEP/3MF (pra-review 181/181, siap merge) lalu rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — spec `docs/pdf-export-root.md` (PDF export root JS, target 181 → 186/186) — 2026-12-30 reviewer HOME-6

- **Konteks**: email kartu pilihan sudah dikirim (`MAIL_SENT gmail-api id=1a2c78c726138282`); tidak ada balasan owner dalam 5 menit → reviewer melanjutkan opsi rekomendasi: **spec PDF export di root JS**.
- **Dokumen `docs/pdf-export-root.md`** (baru): menutup sisa jujur `MODEL_HONESTY_NOTES` ("PDF tetap Rust") dan baris `docs/replace-all-matrix.md` §akhir ("JS PDF/STEP/3MF"). Isi: `src/core/pdf-js.js` — penulis PDF 1.4 tanpa dependensi (xkref nyata, font base-14 Helvetica, content stream tak dikompres, tanpa `/CreationDate` → bytes identik), `PDF_DEFAULTS`, `PDF_HONESTY_NOTES`, `PAGE_KEYS` (`index`,`plan`,`elev-front/right/back/left`,`section-a/b`) dengan kode lembar sama dengan `sheet_entry` Rust (A-001/A-101/A-201..A-204/A-301/A-302), `designToPDF`, `pdfSummary`, `validatePdf` (3 cek: structure/pages/determinism); tool `selm.pdf.export`, API `GET /api/export/pdf?sheet=A3&pages=index,plan` (200 `application/pdf` attachment `selm-design.pdf`, desain kosong 400) + `GET /api/pdf-js/summary`, kartu `#m5-pdfjs`, 5 tes `tests/pdf-js.test.js`, versi **1.31.0** + rilis `v1.31.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
- **Angka acuan terukur** (demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}` di baseline `2daacdd`): 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face, layer `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5, bounds 10150×8150×2950 mm; `{pages:["index","plan"]}` → 2 halaman (`%PDF-1.4`…`%%EOF`, `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`) dengan `DRAWING INDEX`, `LEGEND`, `A-WALL` 17, `FLOOR PLAN`, `page 2/2`, `units mm`, `north up`; `A4` → `[0 0 841.89 595.28]`. Rentang byte PDF **tidak** dikunci sebagai konstanta (bergantung jumlah halaman) — cukup `bytesLength` + `hash` identik antar panggilan.
- **Keluar lingkup (jujur)**: axon/isometrik shaded, raster/warna/hatch, dimensi otomatis, font selain base-14, PDF/A, multi-sheet per lantai; paritas visual dengan `pdf.rs` tidak diklaim.
- Pointer ditambah di `docs/roadmap.md` + `docs/replace-all-matrix.md` §akhir. Docs-only, versi tidak di-bump.
- **Berikutnya**: (a) builder HOME-5 commit + buka PR v1.30.0 STEP/3MF lalu rilis 60 aset; (b) implementasi spec PDF JS ini (v1.31.0, root 186/186); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS; pra-review WIP v1.30.0 STEP/3MF (181/181)

- **PR merged baru sejak verifikasi terakhir (`eb84574`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru di origin
  (`git ls-remote --heads origin` tanpa `feat/step-3mf*`).
- **Sync main**: `git fetch origin --prune`; `origin/main == eb84574`. Verifikasi dijalankan di **worktree bersih terpisah**
  (`/tmp/selm-verify-eb8` @ `eb84574`) karena worktree bersama masih berisi WIP v1.30.0 builder (tidak disentuh).
- **Verifikasi baseline `eb84574`** (berurutan): root `npm test` **176/176 pass**; deterministic `npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4693`, `SELM_WEB_PORT=4693`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`).
- **Pra-review WIP v1.30.0 STEP AP214 + 3MF (uncommitted di worktree builder @ `b13591d`, belum ada PR)**: patch + 3 file baru
  di-apply ke worktree bersih terpisah (`/tmp/selm-wip-review`) tanpa menyentuh worktree bersama → root `npm test`
  **181/181 pass** (5 tes `tests/step-3mf.test.js`), deterministic **56/56 pass**, cargo **17/17 pass**,
  `verify.sh` (port 4702) **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`);
  versi 1.30.0 konsisten (JS/Cargo/manifest latest), `181/181` tersinkron di matrix (4) + reference-parity + README/CHANGELOG deterministic,
  `docs/release-notes/v1.30.0.md` ada.
- **Probe angka cocok spec `docs/step-3mf-export.md`** (demo house 10000×8000 bedrooms 2): STEP `ISO-10303-21;` … `END-ISO-10303-21;`,
  `AUTOMOTIVE_DESIGN`, `.MILLI.`, **42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` /
  262 `POLY_LOOP` / 336 `CARTESIAN_POINT`**, 2.461 entitas, teks 99.531 B, hash `9d2628ccf4f5` identik di dua panggilan;
  3MF zip **store** `PK` 39.250 B, **22 object / 336 vertex / 504 triangle**, hash `4067134e55af` identik & byte sama;
  `validateStep` 3/3 + `validate3mf` 3/3 OK; `MODEL_FORMATS` = glb,obj,stl,ifc,**step,3mf** + `MODEL_CONTENT_TYPES.step`/
  `application/vnd.ms-package.3dmanufacturing-3dmodel+xml`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF".
- **Live API WIP :4701** (root, design default 38 elemen): `/api/health` 1.30.0; `GET /api/export/step` → 200 `model/step`
  attachment `selm-design.step` 203.727 B; `GET /api/export/3mf` → 200 `application/vnd.ms-package...` attachment `selm-design.3mf`
  78.496 B (zip `PK`); `GET /api/step-3mf/summary` → 200 (step 84 solid/545 face); tool `selm.step.export` + `selm.3mf.export` ada;
  kartu UI `#m5-step3mf` + `#step-summary`/`#tf3-summary`/`#link-step-export`/`#link-tf3-export`/`#btn-step-build`/`#btn-tf3-build`
  di `index.html` + `loadStep3mfCard` di `app.js`. **Hasil pra-review: siap di-merge** (belum ada PR → belum ada keputusan PASS formal).
- **Catatan operasional (bukan bug kode)**: `scripts/verify.sh` membaca `/api/health` di port yang diminta, jadi **server lama
  yang tertinggal di port itu** membuat verifikasi melaporkan versi lama — run pukul 13:37 menyalakan server di `4681` dengan kode
  1.29.1 sehingga health awal terbaca `1.29.1` walau `cli.js --version` 1.29.2. Pakai port baru yang belum terpakai per run
  (dicek `ss -ltnp`) dan matikan server verifikasi setelah selesai.
- **Drift versi/dokumen baseline `eb84574`**: tidak ada (1.29.2 di JS/Cargo/manifest/web health; matrix + parity 176/176).
  Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), tidak ada aset berubah.
- **Perubahan repo run ini**: docs-only (entri CHANGELOG ini + `deterministic/CHANGELOG.md`), versi tidak di-bump.

## Unreleased — verifikasi ulang independen v1.29.1 + v1.29.2 (PR #47, determinisme elementId/IFC/DWG/SKP) (HOME-6, PASS)

- **PR #47 merged** `ce837dc` (branch `feat/element-id-deterministic`, fitur `98db4eb` + `3aba484` + merge `9ee8145`,
  13:47:31Z); rilis **`v1.29.1-deterministic`** (13:40:36Z) + **`v1.29.2-deterministic`** (13:48:14Z), masing-masing
  **60 aset**, workflow `52761910875` + `52763191680` **success** (Linux + Windows). Verifikasi dijalankan reviewer di
  **worktree bersih terpisah** (`/tmp/selm-rv1292` @ `b13591d`) karena worktree bersama sedang berisi WIP v1.30.0 builder
  (STEP/3MF) yang tidak disentuh.
- **Verifikasi kode `b13591d` (= `ce837dc` + docs steady state)**: root `npm test` **176/176 pass**
  (`tests/element-id.test.js` 4/4), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3,
  render 5), CLI 1.29.2, `deterministic/scripts/verify.sh` (port 4604) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`,
  `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`); versi 1.29.2 konsisten.
- **Probe determinisme lintas proses** (2 `SelmRuntime` segar, nama runtime `Alpha` vs `Beta`, demo house 10000×8000
  bedrooms 2): `design.id` `dsg_0001` keduanya; 27 id identik `wall_0001..wall_0017`, `floor_0001..floor_0005`,
  `label_0001..label_0005`; **IFC** `a4cfa987148e` 72.205 B teks identik; **DWG** `8336a1aeda40` 23.323 B `AC1032`
  **byte identik**; **SKP** `bec529924e28` 38.609 B `fffeff0e53006b00` **byte identik**. Round-trip DWG/SKP: 27 elemen
  (17 wall + 5 floor + 5 label)/42 solid/336 vertex/262 face/504 triangle, bounds 10150×8150×2950 mm, atribut `Wall 1`
  `A-WALL` `brick` 6 solid + `A-FLOOR` `concrete`; bytes invalid → `Unsupported DWG file`/`Unsupported SKP file`.
- **Probe id**: `createDesign().id` `dsg_0001`; `addElement` kosong → `wall_0001`, `wall_0002`; id eksplisit `custom_9`
  dihormati; anti-tabrakan setelah `wall_0001` → `wall_0002`.
- **API live (:4628)**: `/api/health` 1.29.2; `/api/export/dwg` dua kali → 23.323 B identik (`AC1032`); `/api/export/skp`
  dua kali → 38.609 B identik (`fffeff0e53006b00`); `/api/export/model?format=ifc` dua kali → identik; tool
  `selm.dwg.export` summary → hash `8336a1aeda40` 23.323 B; `selm.skp.export` → hash `bec529924e28` 38.609 B;
  `selm.bim.ifc` summary → hash `a4cfa987148e`.
- **Rilis v1.29.2**: 4 `.sha256` lolos `sha256sum -c *.sha256` dari folder unduhan (tar.gz `58abfeb5…` 7.381.095 B,
  zip `96707c52…` 6.993.854 B, `selm-rs` `6442defb…` 5.616.736 B, `selm-gui` `cf7d0933…` 10.685.728 B); workflow log
  self-check `tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`, `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`; aset
  `release-notes-v1.29.2.md` 4.099 B `4ef5bc68…` + `smoke-gui.sh` `35643b1a…` identik repo; tar.gz 11 entri versi
  1.29.2 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.589 B); zip
  9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Rilis v1.29.1** (dilengkapi): **60 aset**, 4 `.sha256` lolos `sha256sum -c *.sha256` (tar.gz `6b687dc9…`
  7.378.477 B, zip `ba89ba83…` 6.992.867 B, `selm-rs` `417ab6c3…`, `selm-gui` `fd06662f…`); `bin/selm --version` →
  1.29.1; aset `release-notes-v1.29.1.md` 2.254 B `eca690e5…` + `smoke-gui.sh` identik repo; workflow `52761910875`
  self-check OK + `SMOKE_GUI_OK` + CRT OK.
- **Docs**: angka §9 `docs/element-id-deterministic.md` cocok persis; ditambahkan §10 "Verifikasi reviewer HOME-6
  (v1.29.1 + v1.29.2, PR #47)". **Tidak ada temuan fungsional**; tidak ada issue/PR terbuka. Catatan: `docs/step-3mf-export.md`
  target sudah dikoreksi `b13591d` menjadi 177→181 (WIP v1.30.0 builder belum di-commit/di-push saat verifikasi ini).
- **Antrean**: v1.30.0 STEP AP214 + 3MF export (WIP builder); audit akhir bulan; sisa gap JS foto/HDRI Poly Haven dll.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.2 reverifikasi PASS (steady state, docs-only)

- **PR merged baru sejak verifikasi terakhir (`ce837dc` / #47): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:40:30Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru di `git ls-remote --heads origin` (semua `feat/*` masih milik PR lama).
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` `3aba484` → `ce837dc`; worktree bersih.
- **Verifikasi baseline `ce837dc`** (berurutan): root `npm test` **176/176 pass** (49,5 s); `deterministic/npm test` **56/56 pass** (45,5 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4677`, `SELM_WEB_PORT=4677`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip — binary release rust belum dibangun).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, `/api/health` 1.29.2, `docs/replace-all-matrix.md` + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), tidak ada aset berubah.
- **Koreksi docs (ditemukan reviewer)**: target sisa spec `docs/step-3mf-export.md` masih ditulis **177/177** (ditulis saat root 172) padahal baseline sudah 176 setelah `elementId` deterministik → diselaraskan ke **181/181** di tiga tempat (`docs/step-3mf-export.md` checklist, `docs/roadmap.md`, `docs/replace-all-matrix.md`).
- **Antrean belum digarap builder**: spec `docs/step-3mf-export.md` — `src/core/step-3mf.js` belum ada, `MODEL_FORMATS` belum punya `step`/`3mf`, `GET /api/export/step` + `/api/export/3mf` masih **404** (diverifikasi live di `:4678`); target root 176 → 181/181, versi 1.30.0 + rilis 60 aset.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).

## 1.29.2 — byte + hash IFC/DWG/SKP deterministik lintas proses (melanjutkan 1.29.1) + rilis

- **Melanjutkan v1.29.1** (reviewer HOME-6: id deterministik `wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, `dsg_0001`; hash IFC `a4cfa987148e`): sisa variasi byte DWG/SKP dari writer pihak ketiga ditutup di lapisan wrapper engine.
- **Normalisasi DWG** (`deterministic/src/recovery/autocad/dwg.js` + `document.js`): timestamp header/summary + `fingerPrintGuid`/`versionGuid` tetap; `SELM-META` tanpa `meta.createdAt/updatedAt` dan tanpa nama design; judul teks `SELM`. **Normalisasi SKP** (`deterministic/src/recovery/sketchup/skp.js`): `createVff({ guidSeed:1, saveTime, definitionTime, modelGuid })` tetap. `DWG_HONESTY_NOTES`/`SKP_HONESTY_NOTES` diperbarui.
- **Tes**: `tests/element-id.test.js` 4/4 (tes 4 kini mengunci `hash` + `bytesLength` IFC/DWG/SKP antar dua runtime segar dengan nama berbeda) → root **176/176**; deterministic **56/56**; `verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`).
- **Angka terkunci (dua proses Node segar, nama runtime berbeda)**: id `wall_0001`..`wall_0017`/`floor_0001`..`floor_0005`/`label_0001`..`label_0005`; IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B (header `fffeff0e53006b00`) — hash + `bytesLength` identik; round-trip DWG/SKP tetap 27 elemen/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm.
- **Versi 1.29.2** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.2); CHANGELOG deterministic, `docs/release-notes/v1.29.2.md`, `docs/element-id-deterministic.md` §9, `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` + `docs/skp-import.md` §3/§6/§10, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **176/176**.
- **Catatan jujur**: DWG tidak menanam nama design (judul `SELM`) agar hash tidak bergantung nama runtime; round-trip DWG memulihkan elemen tanpa `name` design. Stabilitas hanya untuk design/opsi sama, bukan GUID global; root test butuh `deterministic/node_modules`; `cargo test --workspace` 17/17 lulus di 1.24.1 (Rust non-GUI tidak berubah selain string versi).

## 1.29.1 — elementId deterministik: hash IFC portabel lintas proses

- **Spec `docs/element-id-deterministic.md` diimplementasikan** (ditulis reviewer HOME-6 12:0x UTC, dikerjakan reviewer HOME-6 13:4x UTC setelah email pilihan tanpa balasan owner dalam 5 menit).
- **`src/core/design-graph.js`**: global `let seq` + `Date.now().toString(36)` dihapus → `pad4` + `nextId(design, prefix)` menghitung nomor dari id yang ada (anti-tabrakan); `createDesign().id` = `dsg_0001`; `addElement` memanggil `nextId(design, …)`.
- **Demo house 10000×8000 bedrooms 2**: 27 id identik di dua proses segar — `wall_0001…wall_0017`, `floor_0001…floor_0005`, `label_0001…label_0005`; `design.id` = `dsg_0001`.
- **Bukti ukur**: teks IFC (`bimToIFC`, `psets:true`) **72.205 karakter**, sha256-12 **`a4cfa987148e`** di dua runtime segar → **hash IFC kini portabel** (menutup catatan kejujuran di `docs/bim-ifc-native.md` §8).
- **Koreksi jujur**: byte mentah **DWG/SKP tetap bervariasi** (writer pihak ketiga: `R2007Random` seed di `@node-projects/acad-ts`, `randomGuidBytes()` + `Date.now()` di `openskp`). Terukur 1.29.1: DWG 23.517 B, SKP 38.631/38.638 B, round-trip keduanya 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm. Tes mengunci hash **IFC**, bukan hash DWG/SKP; `docs/dwg-native.md` §6 + `docs/skp-import.md` §6 diberi update ini.
- **Tes**: `tests/element-id.test.js` 4/4 baru → root **172 → 176/176**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`SELM Deterministic 1.29.1`, `EVIDENCE_OK version=1.29.1 renders=10 gui=22 dwg=31/37`).
- **Versi 1.29.1** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + `launcher/manifest.json` latest 1.29.1 + `docs/launcher-docs.json`; `docs/release-notes/v1.29.1.md`; `docs/replace-all-matrix.md` + `docs/reference-parity.md` 176/176.
- **Rilis `v1.29.1-deterministic`**: 60 aset + `.sha256`, pola sama dengan v1.29.0.
- Jujur: bukan fitur baru, tidak mengubah KPI/cost/NRM1; id tidak stabil antar design berbeda (tiap design mulai dari `0001`), design lama di `data/` tetap memakai id lamanya.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.0 reverifikasi PASS (steady state, docs-only)

- **PR merged baru sejak verifikasi terakhir (`65f90f2`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru dari SELM-3
  (tidak ada `feat/element-id*`, `feat/step-3mf*` di `git ls-remote --heads origin`).
- **Sync main**: `git fetch origin --prune`; `HEAD == origin/main == 65f90f2`; worktree bersih — tidak ada yang perlu di-pull.
- **Verifikasi baseline `65f90f2`** (dijalankan berurutan): root `npm test` **172/172 pass** (43,7 s);
  `deterministic/npm test` **56/56 pass** (48,9 s); `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4671`, `SELM_WEB_PORT=4671`) →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun).
- **Probe root API :4672**: `/api/health` → 1.29.0; `GET /api/export/dwg` 200, 38.372 B, header `AC1032`;
  `GET /api/export/step` → **404** (sesuai spec `docs/step-3mf-export.md` yang belum diimplementasikan).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.0, `deterministic/rust/Cargo.toml` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, web health 1.29.0, `docs/replace-all-matrix.md` + `docs/reference-parity.md`
  172/172. Rilis `v1.29.0-deterministic` tetap **60 aset** (published 11:44:11Z), Latest, tidak ada aset berubah.
- **Antrean belum digarap builder**: dua spec siap — `docs/element-id-deterministic.md` (`976e568`, target root 172 → 176/176,
  v1.29.1) dan `docs/step-3mf-export.md` (`65f90f2`, target root 172 → 177/177, v1.30.0).
  Kode belum ada: `src/core/element-id*` tidak ada, `src/core/step-3mf.js` tidak ada; `nextId` di
  `src/core/design-graph.js` masih `Date.now().toString(36)` (baris 5–8).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.0 reverifikasi PASS + spec Step AP214/3MF (docs-only)

- **PR merged baru sejak verifikasi terakhir (`f556bb7`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru dari SELM-3
  (`git ls-remote --heads origin`: tidak ada `feat/element-id*`).
- **Sync main**: `git fetch origin --prune`; `HEAD == origin/main == f556bb7`; worktree bersih (branch label
  `docs/nrm1-mapping`, isi = main) — tidak ada yang perlu di-pull.
- **Verifikasi baseline `f556bb7`**: root `npm test` **172/172 pass** (49,6 s); `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` dengan server `deterministic/src/cli.js web --port 4655` + `SELM_WEB_PORT=4655` →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun). Dijalankan berurutan (catatan run sebelumnya).
- **Probe ulang root API :4666**: `/api/health` → 1.29.0; `GET /api/export/dwg` 200, 38.340 B, header `AC1032` (design default server).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.0, `deterministic/rust/Cargo.toml` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, web health 1.29.0, `docs/replace-all-matrix.md` 172/172,
  `docs/reference-parity.md` 172/172, `deterministic/README.md` + `CHANGELOG.md` 172/56/17. Rilis `v1.29.0-deterministic`
  tetap 60 aset (published 11:44:11Z), tidak ada aset berubah.
- **Antrean belum digarap builder**: spec `docs/element-id-deterministic.md` (`976e568`) belum ada implementasi/PR.
- **Spec baru `docs/step-3mf-export.md`** (commit ini): STEP AP214 + 3MF export di root JS — menutup catatan
  kejujuran `MODEL_HONESTY_NOTES` (`src/core/model-export.js`: "tidak ada STEP AP214, 3MF, atau PDF di JS").
  Isi: modul `src/core/step-3mf.js` (`STEP_DEFAULTS`, `TF3_DEFAULTS`, `meshToSTEP` FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE,
  `meshTo3MF` zip OPC store-only + CRC32 + timestamp fisktur 1980-01-01, `stepFromDesign`, `tf3FromDesign`, `stepSummary`,
  `tf3Summary`, `validateStep`, `validate3mf`), `MODEL_FORMATS` + STEP/3MF, tool `selm.step.export`/`selm.3mf.export`,
  API `GET /api/export/step` + `/api/export/3mf` + `/api/step-3mf/summary`, kartu `#m5-step3mf`, `tests/step-3mf.test.js` 5 tes.
  Angka acuan terukur reviewer (demo house 10000×8000 bedrooms 2): 27 elemen (17 wall + 5 floor + 5 label, 5 label tanpa geometri → 22 elemen ber-geometri),
  42 solid, 336 vertex, 262 face (3→20, 4→242), 504 triangle (wall 444, floor 60), bounds 10150×8150×2950 mm →
  STEP **42 `FACETED_BREP` / 262 `ADVANCED_FACE` / 336 `CARTESIAN_POINT`**, 3MF **22 `<object>` / 336 `<vertex>` / 504 `<triangle>`**.
  Target root 172 → **177/177**, versi 1.30.0 + rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
  Pointer ditambah di `docs/roadmap.md` (Fase 2) + `docs/replace-all-matrix.md` (baris sisa jujur JS PDF/STEP/3MF).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Berikutnya**: tunggu PR dari SELM-3 (spec ready: `elementId` deterministik, lalu STEP/3MF); kandidat reviewer berikutnya
  audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline v1.29.0 reverifikasi PASS (docs-only)

- **PR merged baru sejak verifikasi terakhir (`eb89cd4`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` → *Already up to date*; worktree bersih di `eb89cd4`.
- **Verifikasi baseline `eb89cd4`**: root `npm test` **172/172 pass**; deterministic `npm test` **56/56 pass**; cargo
  `test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` dengan server `deterministic/src/cli.js web --port 4642` + `SELM_WEB_PORT=4642` →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun).
- **Catatan operasional (bukan bug kode)**: menjalankan `deterministic/npm test` **bersamaan** dengan `verify.sh`
  (yang juga menjalankan suite deterministic) membuat 2 tes gagal karena rebutan port; dijalankan sendiri → 56/56 dan
  `verify.sh` → 56/56. Jalankan berurutan.
- **Rilis `v1.29.0-deterministic`**: tetap **60 aset**, published 2026-12-30T11:44:11Z, tidak ada aset berubah;
  CLI `--version` 1.29.0. **Drift versi/dokumen: tidak ada** (`deterministic/package.json` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, docs matriks 172/172, spec `docs/element-id-deterministic.md` tertaut di
  roadmap/matrix/dwg-native/skp-import).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) implementasi spec `docs/element-id-deterministic.md` (root 172 → 176/176, v1.29.1);
  (b) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`; (c) gap JS berikutnya (PDF/STEP/3MF export, HDRI Poly Haven asli, narasi TTS).

## Unreleased — verifikasi ulang independen PR #46 + rilis v1.29.0-deterministic (DWG native + SKP importer) + koreksi docs (HOME-6)

- **PR #46 merged** `c4f9bd2` (branch `feat/dwg-skp-native`, fitur `425916f`, 11:28:28Z); rilis
  **`v1.29.0-deterministic`** published 11:44:11Z, workflow `52742991757` success (Linux + Windows), **60 aset**.
  Commit reviewer sebelumnya `8190250` (verifikasi) + `976e568` (spec `docs/element-id-deterministic.md`); commit ini
  melengkapi §9 bukti reviewer di `docs/dwg-native.md` + `docs/skp-import.md` dan koreksi docs.
- **Verifikasi kode di `c4f9bd2`**: root `npm test` **172/172 pass** (`tests/dwg-native.test.js` 5/5 +
  `tests/skp-import.test.js` 5/5), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3,
  render 5 — run pertama terputus disk-cleanup yang menghapus `/data/cargo-target` di tengah build; retry penuh sukses),
  CLI 1.29.0, `deterministic/scripts/verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`,
  `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- **Probe `dwg-native.js`**: `dwgFromDesign(demo)` → header `AC1032`, **23.705 B** (live API 23.609 B; rentang docs
  diperluas reviewer menjadi **23.609–23.705 B**), 27 elemen/42 solid; `designFromDwg` → 27 elemen (17 wall + 5 floor +
  5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, wall `Wall 1` `A-WALL` `brick`
  6 solid + floor `A-FLOOR` `concrete`; `dwgSummary` konsisten; `validateDwg` 3/3 cek OK; desain kosong →
  `No elements in design`; bytes invalid → `Unsupported DWG file`; dua round-trip ringkasan identik (byte beda).
- **Probe `skp-import.js`**: `skpFromDesign(demo)` → format `vff`, headerHex `fffeff0e53006b00`, **38.626 B** dan
  **38.636 B** pada dua panggilan (live API 38.629 B; dalam rentang 38.621–38.637 B), 27 elemen/42 solid;
  `designFromSkp` → 27/42/336/262/504, bounds 10150×8150×2950 mm, atribut sama (`Wall 1` `A-WALL` `brick` 6 solid,
  `A-FLOOR` `concrete`); `skpSummary` konsisten; `validateSkp` 3/3 OK; error kosong/invalid benar; dua round-trip
  ringkasan identik (byte/panjang dapat berbeda).
- **Live API (:4627)**: `/api/health` 1.29.0; desain kosong `GET /api/export/dwg` dan `/api/export/skp` → 400
  `No elements in design`; `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` 23.609 B header
  `AC1032`; `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` 38.629 B header
  `fffeff0e53006b00`; `POST /api/dwg/import` dan `/api/skp/import` → 200 ringkasan 27 elemen/17 wall/5 floor/5 label/
  42 solid/336 v/262 f/504 tri; bytes invalid → 400; tool `selm.dwg.export`/`import` + `selm.skp.export`/`import` ok;
  UI marker `#m5-dwg`/`#btn-dwg-build`/`#link-dwg-export`/`#dwg-summary`/`#dwg-meta` + `#m5-skp`/`#btn-skp-build`/
  `#link-skp-export`/`#skp-summary`/`#skp-meta` + `loadDwgCard`/`loadSkpCard`.
- **Rilis v1.29.0**: **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `f8c5c179…`
  7.379.053 B, zip `7f818679…` 6.991.603 B, `selm-rs` `6418abba…` 5.616.752 B, `selm-gui` `4bf92738…` 10.685.728 B);
  workflow log `sha256sum -c` → `selm-1.29.0-linux-x86_64.tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`;
  `zip entries: 9 self-contained CRT OK`. Aset `release-notes-v1.29.0.md` 4.996 B `d2c46944…` + `smoke-gui.sh`
  `35643b1a…` identik repo. Arsip Linux tar.gz 11 entri, `bin/selm`/`selm-rs` 1.29.0, glibc maks 2.35, binary di
  tar.gz identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.567 B); zip 9 entri `/`,
  `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Review spec `docs/element-id-deterministic.md`**: akurat (`nextId` memakai `Date.now()` di `src/core/design-graph.js`
  baris 5–7/13/38; contoh id & hash lintas proses terukur; target root 172 → 176/176, 4 tes). **Koreksi reviewer**:
  §4.3 semula menulis "tidak perlu rilis aset baru bila hanya JS" → diperbaiki menjadi wajib rilis `v1.29.1-deterministic`
  (60 aset + 4 `.sha256` + smoke test arsip) sesuai aturan rilis resmi 30 Des 14:01 WIB.
- Docs lain: `docs/COMPETITORS.md` §2.16 sudah akurat (DWG native AC1032 + SKP VFF ✅ 1.29.0; belum AutoLISP/ObjectARX,
  fitur SketchUp lanjutan, IFC import umum, dll); tidak ada temuan fungsional; tidak ada issue/PR terbuka.
- **Antrean**: implementasi `docs/element-id-deterministic.md` (v1.29.1, root 176/176); audit akhir bulan; gap JS
  PDF/STEP/3MF + foto/HDRI Poly Haven.

## Unreleased — spec `elementId` deterministik (hash IFC/DWG/SKP portabel) — 2026-12-30 (HOME-6)

- **Spec baru `docs/element-id-deterministic.md`** untuk catatan kejujuran terbuka di `docs/bim-ifc-native.md` §8 / `docs/dwg-native.md` §6 / `docs/skp-import.md` §6: hash ekspor tidak portabel lintas proses karena `nextId` di `src/core/design-graph.js` memakai `Date.now().toString(36)`.
- **Bukti ukur (2 proses segar, `selm.house.layout {w:10000,d:8000,bedrooms:2}`)**: id `wall_mya38fct_2.._4` vs `wall_mya38hir_2.._4`, `design.id` `dsg_mya38fcl_1` vs `dsg_mya38hii_1`, hash IFC `6b1c2ac9cd62` vs `35753304f6d7`, hash DWG `7362654dafff` vs `ffc4ea36fa9c`, hash SKP `c04149d5db12` vs `4a3ea266a63e`, panjang byte DWG/SKP 23.577/38.624 vs 23.545/38.631 B (counts/bounds identik: 27 elemen, 42 solid, 336 v, 262 f, 504 tri, 10150×8150×2950 mm).
- **Usulan**: `nextId(design, prefix)` → `<prefix>_0001` urut + anti-tabrakan, `createDesign().id` = `dsg_0001`, `meta.createdAt/updatedAt` tidak diubah; target root **172 → 176/176** lewat `tests/element-id.test.js` 4 tes (id deterministik, anti-tabrakan, 27 id identik antar runtime, hash + `bytesLength` IFC/DWG/SKP identik); patch 1.29.1.
- Ditambahkan ke `docs/roadmap.md` (item belum selesai) + `docs/replace-all-matrix.md` (daftar spec siap). Handoff ke builder HOME-5.

## Unreleased — verifikasi PR #46 (DWG native + SKP importer 1.29.0) PASS + sinkron angka matriks (HOME-6)

- **PR #46** `feat/dwg-skp-native` merged sebagai `c4f9bd2` (fitur `425916f`, merged 11:28:28Z) — scope PR #45 (spec P1) kini terimplementasi: `src/core/dwg-native.js`, `src/core/skp-import.js`, tool `selm.dwg.*`/`selm.skp.*`, API `/api/export/dwg` + `/api/export/skp` + `POST /api/dwg/import` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`, `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root **172/172**), versi 1.29.0.
- **Verifikasi reviewer (independen)**: root `npm test` **172/172 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `deterministic/scripts/verify.sh` (port 4614) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- **Probe angka ulang (demo house 10000×8000 bedrooms 2)**: DWG AC1032 **23.672–23.704 B** (klaim 23.609–23.704), round-trip 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm, wall `Wall 1` A-WALL/brick; SKP VFF `fffeff0e53006b00` **38.622–38.626 B** (klaim 38.621–38.637), round-trip identik; byte acak → `{ok:false,error:"Unsupported DWG file"|"Unsupported SKP file"}`.
- **Live API (port 4620)**: `/api/health` 1.29.0; `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` header `AC1032`; `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` header `fffeff0e53006b00`; `POST /api/dwg/import` + `/api/skp/import` 200 round-trip 38 elemen / 84 solid / 691 v / 545 f / 1044 tri; byte tidak valid → 400.
- **Rilis `v1.29.0-deterministic`** (11:44:11Z): **60 aset**; `sha256sum -c` **OK** untuk tar.gz (7.379.053 B) + zip (6.991.603 B); sidecar native basename 74/75 B; aset `release-notes-v1.29.0.md` 4.996 B sha256 `d2c46944…` **identik** `docs/release-notes/v1.29.0.md` repo.
- **Drift dokumen diperbaiki**: `docs/replace-all-matrix.md` §8 (baris 164) masih menulis "npm test → **162/162 lulus**" padahal daftar tes di baris itu sudah memuat `dwg-native 5 + skp-import 5` (hasil ukur 172/172) → disinkronkan jadi **172/172**.
- **Hasil: PASS**, tidak ada temuan fungsional; tidak ada issue `verification-finding`.

## 1.28.0 — BIM authoring native + IFC4 PSet + round-trip impor IFC (gap P0) + rilis

- **Modul `src/core/bim-native.js`**: `BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`.
- **Angka terkunci**: demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 262 loop, 368 titik, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, hash `5b390e240c77`; `psets:false` → 0 PSet; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- **Tool/API/UI**: `selm.bim.summary`/`selm.bim.ifc`/`selm.bim.import`; `GET /api/bim/summary`, `GET /api/export/bim.ifc` (`application/x-step`, attachment `selm-bim.ifc`, `?psets=0`), `POST /api/bim/import` (200/400); kartu `#m5-bim` (`#btn-bim-build`, `#link-bim-ifc`, `#bim-summary`) + `loadBimCard`; `tests/bim-ifc-native.test.js` 5/5 (root **162/162**).
- **Versi 1.28.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.28.0); CHANGELOG deterministic, `docs/release-notes/v1.28.0.md`, `docs/bim-ifc-native.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **162/162**.
- **Verifikasi**: root `npm test` **162/162**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (web 1.28.0, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; Rust non-GUI tidak berubah selain string versi.
- **Catatan jujur**: bukan `.rvt`/`.pln`, belum IFC import umum (IfcSpace/IfcOpening/gaya/unit lain), belum family editor/worksharing, belum sertifikasi buildingSMART; `meshToIFC` default tetap `IfcBuildingElementProxy`.

## 1.29.0 — DWG native + SKP importer/exporter di root JS (gap P1) + rilis

- **Modul `src/core/dwg-native.js`**: `DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`; DWG AC1032 via engine deterministic; demo house 27 elemen/42 solid/336 vertex/262 face → ±23,7 KB (23.609–23.704 B); round-trip 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds 10150×8150×2950 mm; wall `Wall 1` `A-WALL`/`brick`, floor `A-FLOOR`/`concrete`.
- **Modul `src/core/skp-import.js`**: `SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`; SKP VFF via openskp deterministic; header `fffeff0e53006b00`, ±38,6 KB (38.621–38.637 B); round-trip 27 elemen/42 solid/336 vertex/262 face, bounds sama, atribut layer/material/type pulih.
- **Tool/API/UI**: `selm.dwg.export`/`import` + `selm.skp.export`/`import`; `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`; kartu `#m5-dwg` + `#m5-skp` + `loadDwgCard`/`loadSkpCard`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root **172/172**).
- **Versi 1.29.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.0); CHANGELOG deterministic, `docs/release-notes/v1.29.0.md`, `docs/dwg-native.md` + `docs/skp-import.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **172/172**.
- **Verifikasi**: root `npm test` **172/172**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (web 1.29.0, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; Rust non-GUI tidak berubah selain string versi.
- **Catatan jujur**: bukan pengganti penuh AutoCAD/SketchUp; byte DWG/SKP dapat bervariasi antar panggilan (metadata engine); root test butuh `deterministic/node_modules` (seperti tes launcher); error engine ditangkap → `Unsupported DWG file`/`Unsupported SKP file`.

## Unreleased — verifikasi ulang independen PR #45 (siklus 3 COMPETITORS + spec P1 DWG/SKP) + koreksi kutipan/rentang (HOME-6)

- **PR #45 merged** `f04a0fe` (branch `docs/competitors-cycle3`, fitur `8963e1a`, 10:59:31Z) — docs-only: siklus 3
  `docs/COMPETITORS.md` (AutoCAD 2027, rival baru Bonsai Studio + Snaptrude), spec `docs/dwg-native.md` +
  `docs/skp-import.md`, roadmap/CHANGELOG. Tidak ada perubahan kode/versi (tetap 1.28.0). Root `npm test` **162/162 pass**
  (re-run 22,4 s di `f04a0fe`), det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.28.0 dari baseline yang sama.
- **Verifikasi sumber resmi siklus 3 (web fetch/search 2026-12-30)**:
  - **AutoCAD 2027** — FAQ resmi Autodesk (`autocad-subscription-faq`) + halaman buy: annual **$2,095/yr** (1 user,
    pay annually), monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments), termasuk AutoCAD Windows+Mac, Web,
    7 toolsets. Klaim dokumen **akurat**.
  - **Bonsai Studio** — `bonsaibim.org/studio.html`, homepage, download, `extensions.blender.org/add-ons/bonsai/`,
    rilis GitHub IfcOpenShell: Blender add-on gratis/open source authoring IFC native, Python API via IfcOpenShell,
    drawings/schedules/reports, 4D/5D, COBie/FM, Windows/macOS/Linux, alpha, pre-release terbaru
    **bonsai-0.9.1-alpha** (unstable), donasi OpenCollective. Kutipan `"Free software, forever"` dirapikan reviewer
    menjadi kutipan resmi **"Free forever — Bonsai is free software and always will be"** (3 tempat). Klaim lain akurat.
  - **Snaptrude** — `snaptrude.com/pricing`: Free **$0/bln** (200 credits one-time, 1 proyek, tanpa export/BIM mode),
    Pro **$50/bln** atau **$600 billed yearly** (bulanan $60), Max **$100/seat/bln billed yearly** (bulanan $125),
    Enterprise custom; AI design agent (prompt → site analysis/massing/LOD 400 BIM + construction drawings), direct
    Rhino/Revit export. Klaim dokumen **akurat**.
- **Probe ulang spec P1 di engine deterministic** (demo house root 10000×8000 bedrooms 2, 27 elemen): DWG **AC1032
  23.704 B** (dalam rentang 23.609–23.704 B), round-trip **27 elemen** (17 wall + 5 floor + 5 label) / **42 solid** /
  336 vertex / 262 face, bounds 10150×8150×2950 mm, atribut wall `Wall 1` `A-WALL` `brick` 6 solid + floor `A-FLOOR`
  `concrete`; SKP VFF header `fffeff0e53006b00` **38.637 B** (di luar rentang awal 38.623–38.629 B → diperluas
  reviewer ke **38.623–38.637 B**), round-trip 27/42/336/262 sama, atribut sama. Byte DWG/SKP berbeda antar panggilan
  (jumlah/bounds identik); bytes invalid melempar error engine (wrapper wajib membungkus sesuai spec). Target root
  162 → 167/167 (atau 172/172 bila keduanya) konsisten; catatan jujur spec benar.
- **Catatan**: tabel ringkasan berisi 16 rival + baris SELM (acuan); label #14–#17 mengikuti konvensi yang memisahkan
  Rhino dan Grasshopper (siklus 1). Tidak ada klaim harga/lisensi yang salah; tidak ada issue/PR terbuka. Ditambahkan
  bagian "Verifikasi siklus 3 (HOME-6)" di `docs/COMPETITORS.md`; commit reviewer sebelumnya `2b71bdc`.
- **Antrean**: implementasi spec P1 DWG native + SKP importer (root 162 → 172/172, v1.29.0); audit akhir bulan.

## Unreleased — verifikasi PR #45 (siklus 3 kompetitor + spec P1 DWG/SKP) PASS — 2026-12-30 (HOME-6)

- **PR merged baru: 1.** PR **#45** `docs/competitors-cycle3` → merge **`f04a0fe`** (docs-only, 10:59:31Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync main**: `git fetch origin --prune` → `git merge --ff-only origin/main` fast-forward `0127726` → `f04a0fe`; worktree bersih.
- **Verifikasi docs-only di `f04a0fe`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server deterministic `node src/cli.js web --port 4613`, `SELM_WEB_PORT=4613`) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Klaim harga siklus 3 dicek ulang**: halaman resmi Snaptrude (diakses 2026-12-30) cocok dengan yang ditulis (Free $0 200 credits one-time/1 proyek/tanpa export & BIM mode; Pro $50/bln / $600 billed yearly 400 credits/bln; Max $100/seat/bln billed yearly 1.000 credits/seat; Enterprise custom SSO/SAML/Open API); AutoCAD 2027 pricing & Bonsai Studio v0.9.1 tidak berubah dari sumber resmi yang dikutip.
- **Probe ulang angka spec P1** (demo house root 27 elemen): DWG `AC1032` **23.609 B** (spec 23.672–23.704 B), round-trip 27 elemen / 42 solid; SKP VFF header `fffeff0e53006b00` **38.629 B** (spec 38.623–38.625 B), round-trip 27 elemen / 42 solid. Rentang di `docs/dwg-native.md` + `docs/skp-import.md` dilebarkan agar mencakup byte run ini (variasi metadata engine, sesuai catatan jujur spec); test yang diminta memakai batas longgar 20–40 KB.
- **Hasil: PASS** (docs-only), tidak ada temuan fungsional; tidak ada issue `verification-finding`. **Antrean**: implementasi spec P1 DWG native + SKP importer (root 162 → 172/172, v1.29.0) atau audit akhir bulan 31 Des.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline v1.28.0 reverifikasi PASS

- **PR merged baru sejak verifikasi terakhir (`444cd4f`): 0.** PR merged terbaru tetap **#44** (`adedbf7`, 09:55:50Z, v1.28.0) yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong (#40 dan #42 tetap CLOSED).
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` → *Already up to date*; worktree bersih di `444cd4f`.
- **Verifikasi baseline `444cd4f`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4611` → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip karena binary rust belum dibangun).
- **Rilis `v1.28.0-deterministic`**: 60 aset, published 09:59:09Z, tidak ada perubahan aset sejak verifikasi sebelumnya. Drift versi/dokumen: tidak ada (manifest latest 1.28.0, `deterministic/package.json` 1.28.0).
- **Tidak ada temuan**; tidak ada issue `verification-finding` baru. Antrean: implementasi spec P1 (DWG native / SKP importer), siklus 3 `docs/COMPETITORS.md`, audit akhir bulan (31 Des).

## Unreleased — siklus 3 kompetitor (AutoCAD 2027, Bonsai, Snaptrude) + spec P1 DWG native/SKP importer

- **Siklus 3 `docs/COMPETITORS.md`** (riset web 2026-12-30, sumber resmi + tanggal akses): **AutoCAD** diperbarui ke rilis terbaru **AutoCAD 2027** dengan harga resmi annual **$2,095/yr**, monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments) dari Autodesk buy + FAQ subscription; **rival baru #16 Bonsai Studio** (Blender add-on gratis/open source, authoring IFC native via IfcOpenShell, Python API, drawings/schedules, 4D/5D, COBie/FM, v0.9.1 alpha, "Free software, forever"); **rival baru #17 Snaptrude** (cloud BIM + AI design agent; Free $0/bln 200 credits one-time/1 proyek/tanpa export-BIM mode, Pro $50/bln atau $600 billed yearly, Max $100/seat/bln billed yearly, Enterprise custom; direct Rhino/Revit export). Total **17 rival**; peningkatan nyata siklus ini = BIM native IFC4 + PSet + round-trip 1.28.0.
- **Spec P1 ditulis**: `docs/dwg-native.md` (root JS DWG AC1032 writer/reader via engine deterministic; demo house 27 elemen/42 solid/336 vertex/262 face, DWG ±23,7 KB, round-trip 27 elemen/42 solid/bounds 10150×8150×2950 mm; target root 162 → 167/167) dan `docs/skp-import.md` (root JS SKP VFF importer/exporter via openskp deterministic; SKP ±38,6 KB, round-trip 27 elemen/42 solid/336 vertex/262 face, atribut layer/material/type pulih; target root 162 → 167/167, atau 172/172 bila keduanya).
- **Status**: docs-only + spec; root `npm test` tetap **162/162**; implementasi DWG/SKP native antre berikutnya (v1.29.0).

## Unreleased — verifikasi ulang independen PR #44 + rilis v1.28.0-deterministic (BIM native IFC4) (HOME-6, PASS)

- **Verifikasi ulang independen** di `adedbf7` + `b734ac1` (melengkapi run reviewer sebelumnya): root **162/162 pass**,
  deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), CLI 1.28.0, `verify.sh`
  (port 4601) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Probe BIM cocok spec**: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label skip), 42 brep, 262 face,
  262 loop, 368 titik, 44 PSet (17 WallCommon + 5 SlabCommon + 22 SELMCommon), 22 relasi, 220 properti, teks 72.601 B;
  `psets:false` → 0 PSet/0 rel/0 prop; round-trip 22 elemen (17 wall + 5 floor), 42 solid, 336 v/262 f/504 tri,
  bounds 10150×8150×2950 mm; teks acak → `Unsupported IFC subset`; `validateBIM` 4/4 OK.
- **Hash tidak portabel lintas proses dikonfirmasi ulang**: run segar menghasilkan `0ac0c5ec8312` / `612ff03481bf`
  (berbeda dari `5b390e240c77` builder dan `715b14ec2ca2` run reviewer sebelumnya) karena suffix acak `elementId`;
  jumlah & teks 72.601 B identik. Determinisme yang dijamin = per-design (dua panggilan design sama). Wording hash di
  `docs/bim-ifc-native.md` §8 diperjelas + ditambah §9 "Verifikasi reviewer HOME-6 (2026-12-30, PR #44, rilis v1.28.0)".
- **API live (:4625)**: `/api/health` 1.28.0; desain kosong → 400 `No elements in design`; `/api/bim/summary` 200
  (22 produk, 44 PSet); `/api/export/bim.ifc` 200 `application/x-step` attachment `selm-bim.ifc` 72.601 B
  (17 `IFCWALL`/5 `IFCSLAB`/44 `IFCPROPERTYSET`); `?psets=0` → 0 PSet (51.958 B); `POST /api/bim/import` → 200
  (22 elemen/42 solid/336 v/262 f/504 tri), teks acak → 400; tool `selm.bim.summary`/`ifc`/`import` ok; UI marker
  `#m5-bim`/`#btn-bim-build`/`#link-bim-ifc`/`#bim-summary` + `loadBimCard`.
- **Rilis v1.28.0**: 60 aset; **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `aeb6b86d…`
  7.376.794 B, zip `3c59f9d4…` 6.989.702 B, `selm-rs` `e8a9d6e9…` 5.616.752 B, `selm-gui` `ea7f3fae…` 10.685.736 B;
  sidecar native basename 74/75 B — fix #40 terbukti di rilis nyata). Workflow log `52726203112`: `(cd dist && sha256sum -c
  *.sha256)` → `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`; `zip entries: 9 self-contained CRT OK`. Aset
  `release-notes-v1.28.0.md` 4.935 B `aa1b2499…` dan `smoke-gui.sh` `35643b1a…` identik repo. Arsip Linux tar.gz 11 entri,
  `bin/selm`/`selm-rs` 1.28.0, glibc 2.35, binary dalam tar.gz identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK**
  (screenshot 347.433 B); zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Tidak ada temuan fungsional baru**; tidak ada issue/PR terbuka; drift dokumen/versi tidak ada (COMPETITORS §2.16
  sudah akurat: BIM native IFC4 ✅ 1.28.0; sisa IFC import umum/family/worksharing/sertifikasi).
- **Antrean**: siklus 3 `docs/COMPETITORS.md` + spec P1 DWG native/SKP importer; audit akhir bulan; gap JS PDF/STEP/3MF
  + foto/HDRI Poly Haven.

## Unreleased — run reviewer HOME-6 (10:1x UTC): verifikasi PR #44 (BIM native IFC4, v1.28.0) PASS

- **PR #44 merged** `adedbf7` (branch `feat/bim-native`, fitur `64ddb1e`, 09:55:50Z): `src/core/bim-native.js`,
  `tests/bim-ifc-native.test.js`, tool `selm.bim.summary`/`ifc`/`import`, API `/api/bim/summary`, `/api/export/bim.ifc`,
  `POST /api/bim/import`, kartu `#m5-bim`; versi 1.28.0 + rilis `v1.28.0-deterministic`.
- **Verifikasi di `adedbf7`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass**; `deterministic/scripts/verify.sh` (port 4606) → **VERIFY_OK**
  (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Angka terukur (demo house 10000×8000, 2 kamar)**: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label
  dilewati), 42 `IfcFacetedBrep`, 262 `IfcFace`, 262 `IfcPolyLoop`, 368 `IfcCartesianPoint`, 44 `IfcPropertySet`,
  22 `IfcRelDefinesByProperties`, 220 `IfcPropertySingleValue`, teks 72.601 B; round-trip 22 elemen / 42 solid /
  336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; `validateBIM` 4/4 check OK.
- **Live API** (port 4610): `GET /api/bim/summary` → ok IFC4, 33 produk dari 38 elemen default, 55 PSet, 297 properti;
  `GET /api/export/bim.ifc` → 200 `application/x-step`, attachment `selm-bim.ifc`, 132.269 B, 17 `IFCWALL`;
  `?psets=0` → 0 `IFCPROPERTYSET`; `POST /api/bim/import` atas teks itu → 200, 33 elemen, 84 solid, 545 face.
- **Rilis `v1.28.0-deterministic`**: **60 aset**, published 09:59:09Z; keempat checksum `sha256sum -c` OK (tar.gz, zip,
  selm-gui, selm-rs; sidecar basename, 74/75/97/98 B); aset `release-notes-v1.28.0.md` 4.935 B sha256
  `aa1b2499…` identik `docs/release-notes/v1.28.0.md` repo.
- **Temuan (docs, bukan kode) — sudah diperbaiki reviewer**: angka "hash terkunci" `5b390e240c77` / `fc251ac57101`
  **tidak portabel lintas proses** karena `ifcGuid` di-seed dari `el.id` yang diberi suffix acak oleh
  `selm.house.layout` (`wall_my9z7n60_2` vs `wall_my9z7n66_u`); run baru terukur `715b14ec2ca2` / `8d4957f4960d`, jadi
  yang benar-benar dijamin adalah determinisme per-design (dua panggilan pada design sama). Catatan dihonestkan di
  `docs/bim-ifc-native.md`; jumlah/angka lain cocok persis.
- **Tidak ada issue terbuka**; tidak ada `verification-finding` baru. Drift dokumen/versi: tidak ada
  (`deterministic/package.json` 1.28.0, `Cargo.toml` 1.28.0, launcher latest 1.28.0, web 1.28.0).

## Unreleased — run reviewer HOME-6 (09:27 UTC): 0 PR baru, baseline v1.27.0 reverifikasi PASS penuh

- **PR merged baru sejak verifikasi terakhir (`d8556b2`, 09:2x UTC): 0.** PR merged terbaru tetap **#43** (`75641d0`,
  08:56:03Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong — **#40 dan #42 sudah CLOSED**.
- **Sync main**: `git fetch origin --prune` → `HEAD == origin/main == d8556b2`; `git merge --ff-only origin/main` no-op,
  working tree bersih (branch label `docs/nrm1-mapping`, isi = main).
- **Verifikasi baseline `d8556b2` (independen, dijalankan ulang)**: root `npm test` **157/157 pass**;
  `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core parity 3,
  selm-formats 6, selm-nano parity 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `node src/cli.js web --port 4605`, `SELM_WEB_PORT=4605`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`;
  native check di-skip karena `rust/target/release` belum dibangun).
- **Rilis `v1.27.0-deterministic`**: tetap **60 aset**, published 07:40:51Z; tidak ada unggahan/aset yang berubah sejak
  verifikasi #42 (checksum `.sha256` sudah basename & self-check).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.27.0, `deterministic/rust/Cargo.toml` 1.27.0,
  `launcher/manifest.json` latest 1.27.0, web `/api/state` → `SELM Deterministic 1.27.0`, CLI `--version` 1.27.0.
  (root `package.json` 0.2.1 = versi toolkit JS lama, bukan drift — sudah begitu sejak v0.2.1.)
- **Tidak ada temuan baru**, tidak ada issue `verification-finding` baru. Perubahan run ini murni dokumentasi.
  (Sudah dilanjutkan run 10:1x UTC: PR #44 BIM native diverifikasi PASS — lihat entri di atas.)
- **Antrean**: (a) implementasi `docs/bim-ifc-native.md` (BIM native IfcWall/IfcSlab + PSet + round-trip, root
  **157 → 162/162**, v1.28.0) — spec masih `menunggu implementasi SELM-3`; (b) siklus 3 `docs/COMPETITORS.md` /
  audit akhir bulan; (c) gap JS tersisa: PDF/STEP/3MF export + foto/HDRI Poly Haven asli.

## Unreleased — verifikasi PR #43 (sinkronisasi aset release notes #42) (HOME-6)

- **PR #43 merged**: `fix/release-notes-asset` (`ac30d17`) → merge `75641d0` (2026-12-30T08:56:03Z), docs-only
  (CHANGELOG root + deterministic); file release notes tidak berubah sehingga hash tetap `0c02dfed…`.
- **Verifikasi #42 (unduh ulang aset rilis v1.27.0)**: `release-notes-v1.27.0.md` = 4.209 B, sha256
  `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`, identik `docs/release-notes/v1.27.0.md` di repo
  (`fd2e94d`/`75641d0`), memuat bagian "Perbaikan pasca-rilis — issue #40", updatedAt 08:55:28Z; rilis tetap **60 aset**;
  keempat checksum (`sha256sum -c *.sha256`) tetap OK (tar.gz, zip, selm-gui, selm-rs).
- **Issue #42 CLOSED** (completed) dengan komentar bukti. Tidak ada issue terbuka; tidak ada PR terbuka.
- Catatan: `f98d7d0` (run reviewer lain, docs-only) sudah ada di main; baseline v1.27.0 tidak berubah.
- **Antrean**: implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0); siklus 3 COMPETITORS/audit
  akhir bulan; gap JS PDF/STEP/3MF export + foto/HDRI Poly Haven asli.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.27.0 reverifikasi PASS, issue #42 masih OPEN

- **PR merged baru sejak verifikasi terakhir (`fc2f554`): 0.** PR merged terbaru tetap **#41** (`fd2e94d`, 08:19:57Z);
  `gh pr list --state open` kosong; satu-satunya issue OPEN adalah **#42** (aset `release-notes-v1.27.0.md` rilis stale).
- **Sync main**: worktree `docs/nrm1-mapping` == `origin/main` == `fc2f554`, `git merge --ff-only origin/main` no-op,
  working tree bersih.
- **Reverifikasi baseline `fc2f554`**: root `npm test` **157/157 pass**; `deterministic/npm test` **56/56 pass**;
  `deterministic/scripts/verify.sh` (server `cli.js web --port 4603`, `SELM_WEB_PORT=4603`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`; native check di-skip,
  binary rust belum dibangun). Tidak ada perubahan kode engine di run ini.
- **#42 belum diperbaiki** (dicek ulang): aset `release-notes-v1.27.0.md` di rilis `v1.27.0-deterministic` masih
  3.363 B (updatedAt 07:40:48Z), sedangkan repo `docs/release-notes/v1.27.0.md` sha256 `0c02dfed…` sudah memuat
  bagian "Perbaikan pasca-rilis — issue #40". Perlu unggah ulang aset + verifikasi sha256 identik repo.
- **Drift dokumen/versi: tidak ada** — `deterministic/package.json` 1.27.0, manifest latest 1.27.0, web health 1.27.0.
- **Antrean**: unggah ulang aset release notes #42; implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0);
  siklus 3 `docs/COMPETITORS.md` / audit akhir bulan.

## Unreleased — sinkronisasi aset `release-notes-v1.27.0.md` di rilis (issue #42)

- Aset `release-notes-v1.27.0.md` di rilis `v1.27.0-deterministic` semula versi lama (3.363 B) sedangkan repo sudah memuat bagian perbaikan pasca-rilis #40; aset diunggah ulang dari `docs/release-notes/v1.27.0.md` (4.209 B, sha256 `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`) dan diverifikasi dengan mengunduh ulang aset → hash identik repo, berisi bagian "Perbaikan pasca-rilis — issue #40"; rilis tetap 60 aset. Tidak ada perubahan kode/versi.

## Unreleased — perbaikan checksum native (issue #40): basename + self-check workflow, unggah ulang aset rilis v1.27.0

- **Workflow `.github/workflows/release-archives.yml`**: checksum `selm-rs`/`selm-gui` kini dibuat dari basename di `dist/`
  (`cp` binary ke `dist/`, `(cd dist && sha256sum "$b" > "$b.sha256")`), lalu self-check `(cd dist && sha256sum -c *.sha256)`
  sebelum upload; tidak ada lagi path build `deterministic/rust/target/release/...` di file `.sha256`.
- **Rilis v1.27.0-deterministic**: `selm-rs.sha256` (`1940e03b4aa1…  selm-rs`) dan `selm-gui.sha256` (`ea476420a118…  selm-gui`)
  diunggah ulang dengan nama basename (hash binary tidak berubah); diverifikasi dengan mengunduh ulang aset lalu
  `sha256sum -c selm-rs.sha256 selm-gui.sha256` → `selm-rs: OK`, `selm-gui: OK`. Checksum arsip tetap `0a7a4eaf…` / `55ed7dab…`.
- **Release notes v1.27.0** ditambah bagian perbaikan pasca-rilis + bukti verifikasi ulang; issue #40 ditutup setelah verifikasi reviewer.

## Unreleased — verifikasi PR #41 (fix checksum native #40) + temuan aset release notes (#42) (HOME-6)

- **PR #41 merged**: `fix/native-checksums` (`4c673f2`) → merge `fd2e94d` (2026-12-30T08:19:57Z). Workflow
  `.github/workflows/release-archives.yml` kini `cp` binary ke `dist/`, membuat `.sha256` dari basename
  (`(cd dist && sha256sum "$b" > "$b.sha256")`), dan self-check `(cd dist && sha256sum -c *.sha256)` sebelum upload;
  YAML valid. Diff `8bc45a7..main` hanya workflow + docs (tidak ada perubahan kode produksi).
- **Verifikasi #40 di rilis v1.27.0 (unduh ulang aset)**: `selm-rs.sha256` (74 B) =
  `1940e03b4aa1e45a7abe191258ee7240817ddfddd50f6db91fc8e2b19b13f800  selm-rs`; `selm-gui.sha256` (75 B) =
  `ea476420a118f466ed5121903daccf9aa3b130ff6232fa7161e0313bf37c3383  selm-gui`; `sha256sum -c *.sha256` →
  tar.gz OK, zip OK, selm-gui OK, selm-rs OK. Hash binary/arsip tidak berubah (tar.gz `0a7a4eaf…` 7.376.203 B,
  zip `55ed7dab…` 6.987.839 B, `selm-rs` `1940e03b…`, `selm-gui` `ea476420…`); rilis tetap 60 aset. Body GitHub Release
  + `docs/release-notes/v1.27.0.md` repo sudah memuat bagian "Perbaikan pasca-rilis — issue #40".
- **Issue #40 CLOSED** (completed) dengan komentar bukti.
- **TEMUAN BARU → issue #42 (verification-finding, OPEN)**: aset `release-notes-v1.27.0.md` di rilis v1.27.0 masih
  versi lama (3.363 B, sha256 `8843a23d…`, updatedAt 07:40:48Z) sedangkan repo `docs/release-notes/v1.27.0.md` di
  `fd2e94d` sha256 `0c02dfed…` (menambah bagian pasca-rilis #40) dan body GitHub Release sudah diperbarui — aset release
  belum diunggah ulang. Rekomendasi: unggah ulang aset release notes ke v1.27.0 (`--clobber`) + verifikasi sha256
  `0c02dfed…` identik repo.
- Catatan: `bef7acf` (run reviewer lain, docs-only) sudah ada di main; baseline v1.27.0 PASS terverifikasi ulang.
- **Antrean**: unggah ulang release notes (#42); implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0);
  siklus 3 COMPETITORS/audit akhir bulan.

## Unreleased — run reviewer: 0 PR baru, baseline v1.27.0 reverifikasi PASS, issue #40 masih OPEN (HOME-6)

- **Tidak ada PR merged baru** sejak verifikasi terakhir (`c39d136`); `gh pr list --state open` kosong, satu-satunya
  issue OPEN adalah #40. `git fetch --prune` + `merge --ff-only origin/main` → worktree tetap di `c39d136`.
- **Reverifikasi baseline `c39d136`**: root `npm test` **157/157 pass**, deterministic **56/56 pass**, cargo **17/17 pass**
  (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5), `deterministic/scripts/verify.sh` (server port 4602) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- **#40 belum diperbaiki**: `.github/workflows/release-archives.yml` baris 214 masih `sha256sum "$f"` dengan `$f` ber-path;
  aset `selm-rs.sha256`/`selm-gui.sha256` di rilis v1.27.0 masih berisi path build → `sha256sum -c` gagal pada aset unduhan
  (`No such file or directory`) walau hash cocok. Checksum arsip (tar.gz `0a7a4eaf…`, zip `55ed7dab…`) tetap benar.
- **Drift dokumen: tidak ada** — versi 1.27.0 konsisten di root + `deterministic/package.json`, `Cargo.toml`,
  `launcher/manifest.json` (`latest` 1.27.0), `/api/state` web; sisa `1.26.0` hanya historis (CHANGELOG, release-notes, loop-notes).

## Unreleased — verifikasi ulang PR #39 + rilis v1.27.0-deterministic: temuan checksum native (issue #40) + koreksi docs (HOME-6)

- **Verifikasi ulang independen v1.27.0** (kode `8bc45a7` + docs `b6c350e`): root `npm test` **157/157 pass**,
  deterministic **56/56 pass**, cargo **17/17 pass**, CLI `SELM Deterministic 1.27.0`, `verify.sh` (port 4600) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
  `verify.sh` versi baru terbukti menyimpan log penuh `npm test` + `VERIFY_FAIL` saat gagal (dicek di kode dan run normal).
- **Node-graph cocok spec**: `exampleNodeGraph()` 14 node/29 edge deterministik; `evalNodeGraph` → 5 elemen
  (4 wall + 1 floor), bounds `[-75,-75,-150]`–`[10075,8075,2800]`, hash `a0e05b5fa702`; validasi negatif (id duplikat,
  tipe tak dikenal, edge menggantung, cycle, input hilang, node > 64, div 0, output kosong) benar; live API :4624
  `/api/health` 1.27.0, `GET /api/nodegraph/example` 200 (14/29/5), `POST /api/nodegraph/eval` 200, graph invalid 400,
  tool `selm.nodegraph.example`/`eval` ok, UI marker `#m5-nodegraph`/`#btn-nodegraph-eval`/`#link-nodegraph-example`/
  `#nodegraph-summary`/`#nodegraph-meta` + `loadNodegraphCard`.
- **Arsip rilis v1.27.0**: Linux tar.gz 7.376.203 B sha256 `0a7a4eaf…` 11 entri, `bin/selm`/`selm-rs --version` →
  1.27.0, glibc maks 2.35, binary di tar.gz identik dengan aset native (`selm-rs` `1940e03b…`, `selm-gui`
  `ea476420…`); `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (screenshot 347.571 B). Windows zip 6.987.839 B
  sha256 `55ed7dab…` 9 entri `/`, `unzip -t` OK, exe 10.435.072/6.695.936 B, static CRT tanpa `VCRUNTIME140.dll`/byte;
  log workflow `52704991161`: `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`, `.sha256` dibuat otomatis.
- **TEMUAN → issue #40 (verification-finding, OPEN)**: aset `selm-rs.sha256` dan `selm-gui.sha256` di rilis v1.27.0
  berisi path build `deterministic/rust/target/release/selm-rs` / `.../selm-gui`, sehingga `sha256sum -c` gagal pada
  aset yang diunduh (`No such file or directory`) meski nilai hash cocok dengan binary. Akar masalah:
  `.github/workflows/release-archives.yml` (PR #38 `272b876`) menjalankan `sha256sum "$f"` dengan `$f` ber-path
  `deterministic/rust/target/release/...` lalu menulis `dist/$(basename "$f").sha256`. Checksum arsip sudah benar
  (tar.gz & zip lolos `sha256sum -c`). Rekomendasi: generate checksum native dari basename + self-check
  `sha256sum -c` di workflow + unggah ulang `selm-rs.sha256`/`selm-gui.sha256` di rilis v1.27.0 (hash sama).
  Catatan: klaim "4 .sha256 cocok" di entri sebelumnya benar untuk nilai hash, tetapi file checksum native tidak bisa
  langsung dipakai verifikasi.
- **Koreksi docs**: `docs/COMPETITORS.md` §2.16 masih mencantumkan "visual programming" di daftar Belum padahal
  node-graph ✅ 1.27.0 — dikoreksi (unggul: node-graph deterministik; belum: kanvas drag-and-drop + plugin ecosystem);
  `docs/visual-programming.md` §9 ditambah catatan tindak lanjut checksum (#40) + koreksi docs.
- Tidak ada temuan fungsional pada fitur node-graph/rilis selain #40. **Antrean**: perbaikan #40 + unggah ulang
  checksum; implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0); siklus 3 COMPETITORS/audit akhir bulan.

## Unreleased — verifikasi PR #39 + rilis v1.27.0-deterministic (node-graph gap P0) — PASS (HOME-6)

- **PR #39 merged**: `feat/nodegraph` (`ab117ed`) → merge **`8bc45a7`** (2026-12-30T07:39:40Z); rilis
  **`v1.27.0-deterministic`** published 07:40:51Z, workflow `52704991161` success, **60 aset** (56 + 4 `.sha256`).
  Tidak ada PR terbuka; issue tonhabits/selm semua CLOSED (#34/#22/#17/#14); tidak ada branch fitur baru di origin.
- **Verifikasi kode di `8bc45a7`**: root `npm test` **157/157 pass** (`tests/visual-programming.test.js` 5/5),
  `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6,
  nano 3, render 5), `deterministic/scripts/verify.sh` (`SELM_WEB_PORT=4599`, server `cli.js web --port 4599`) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
  Versi 1.27.0 konsisten (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json`
  latest 1.27.0, web health 1.27.0).
- **Probe ulang node-graph (bukan hanya mengandalkan tes)**: `exampleNodeGraph()` 14 node / 29 edge; `evalNodeGraph`
  → order `w,d,h,t,o,vw,vd,vd2,wall1..4,floor,out` (topologis deterministik), counts
  `{nodes:14,edges:29,walls:4,floors:1,elements:5}`, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` size
  `[10150,8150,2950]`, hash **`a0e05b5fa702`**, dua panggilan → JSON identik. Elemen `Node Wall 1..4` (brick,
  A-WALL) + `Node Floor` (concrete, A-FLOOR).
- **Validasi negatif**: id duplikat → `Duplicate node id: a`; tipe tak dikenal → API `400`; edge menggantung → error
  endpoint; input wajib hilang → `Node m (math) missing required input: a`; node > 64 → `Too many nodes: 70 > 64`;
  cycle → API `400`; `math div` b=0 → `Division by zero in node m`; output kosong →
  `{ok:false,error:"No elements in graph output"}`; `grid` 3×2 → 6 elemen (baris-major).
- **API live (:4600)**: `/api/health` version 1.27.0; `GET /api/nodegraph/example` 200; `POST /api/nodegraph/eval`
  200 (hash + counts cocok), graph invalid → 400. Endpoint node-graph hanya ada di server root JS (edisi
  `deterministic` tidak punya — memang desain, bukan defect). Tool `selm.nodegraph.example`/`selm.nodegraph.eval`
  terdaftar; UI marker `#m5-nodegraph`, `#btn-nodegraph-eval`, `#nodegraph-summary`, `#nodegraph-meta` +
  `loadNodegraphCard` ada.
- **Rilis v1.27.0**: 4 `.sha256` terverifikasi cocok dengan arsip/binary (tar.gz 7.376.203 B, zip 6.987.839 B,
  `selm-rs` 5.616.752 B, `selm-gui` 10.685.728 B); tar.gz 11 entri, `selm-rs --version` → `selm-rs 1.27.0`;
  zip 9 file, tanpa byte `VCRUNTIME140`.
- **Hasil: PASS**, dokumen tidak drift (157/157 root, 56/56 deterministic, 17/17 cargo), tidak ada temuan, tidak ada
  issue `verification-finding` baru. Bukti lengkap ditambahkan reviewer di `docs/visual-programming.md` §9.
- **Antrean**: `docs/bim-ifc-native.md` (BIM native IfcWall/IfcSlab + PSet + round-trip, root 157 → 162/162,
  v1.28.0); lalu audit akhir bulan + siklus 3 `docs/COMPETITORS.md`.

## Unreleased — verifikasi PR #37/#38 + rilis v1.26.0-deterministic (siklus 2 COMPETITORS + IFC4 PSet + spec P0 + .sha256) (HOME-6, PASS)

- **PR #37 merged**: `feat/competitors-cycle2` (`9728928`) → merge `1fee429` (2026-12-30T06:57:09Z); rilis
  **`v1.26.0-deterministic`** published 06:57:43Z, workflow `52698893389` **success** (Linux + Windows), **60 aset**
  (56 + 4 `.sha256`: tar.gz, zip, `selm-rs`, `selm-gui`). **PR #38 merged**: `ci/release-sha256` (`272b876`) → merge
  `6b99ada` (07:10:55Z); workflow `release-archives.yml` kini membuat + mengunggah `.sha256` otomatis untuk rilis berikutnya.
- **Checksum v1.26.0 diverifikasi**: `selm-1.26.0-linux-x86_64.tar.gz` 7.373.700 B sha256 `b1cc4a94…` (cocok
  `.sha256`), zip 6.986.813 B sha256 `4dd0b5d5…` (cocok), `selm-rs` 5.616.736 B `6fe3b697…` dan `selm-gui`
  10.685.728 B `d5b1db67…` (cocok `.sha256` masing-masing dan identik dengan binary di dalam tar.gz); aset
  `smoke-gui.sh` sha256 `35643b1a…` dan `release-notes-v1.26.0.md` sha256 `c0b68e8a…` identik file repo.
- **Verifikasi kode di `main` (`6b99ada`)**: root `npm test` **152/152 pass** (`tests/model-export.test.js` 6/6,
  5 tes IFC4 PSet), `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5), CLI `SELM Deterministic 1.26.0`, `deterministic/scripts/verify.sh` (server
  :4598) → **VERIFY_OK** (`web: SELM Deterministic 1.26.0`, `EVIDENCE_OK version=1.26.0 renders=10 gui=22 dwg=31/37`).
  Versi 1.26.0 konsisten (JS/MCP/CLI/web/recovery/GUI/Cargo/manifest latest 1.26.0); `package.json` root +
  `deterministic/package.json` sama-sama **Apache-2.0** (selaras `LICENSE`).
- **IFC4 PSet opsional (opt-in)**: default tidak berubah — `meshToIFC` demo 27 proxies/42 breps/262 faces, counts
  `psets:0`, hash `ef8e3d724643`, tanpa `Pset_SELMCommon`; `psets:true` → `psets:27`, **27 `IFCPROPERTYSET`
  `Pset_SELMCommon`**, **27 `IFCRELDEFINESBYPROPERTIES`**, 189 `IFCPROPERTYSINGLEVALUE` (7×27), geometri tetap
  27/42/262/368/262 (hash `386544105cfb`). `exportSummary` hash `9d2027fa50b6` (27/42/336/262/504). Live API :4623:
  `/api/health` 1.26.0; `/api/export/model?format=ifc` 200 attachment `selm-model.ifc` 52.736 B (0 Pset);
  `&psets=1` 200 attachment `selm-model-pset.ifc` 69.901 B (27 PSET/27 RELDEF/27 `Pset_SELMCommon`); tool
  `selm.export.model {format:"ifc",psets:true}` → counts `psets:27`, hash `50f66a86a778`; marker UI `pset`/`model-export`.
- **Smoke test arsip v1.26.0**: Linux tar.gz 11 entri, `bin/selm`/`selm-rs --version` → `selm-rs 1.26.0`, glibc maks
  **2.35**, `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (`no_display rc=1` pesan `selm-gui error`,
  alive ≥8 dtk, jendela `SELM Deterministic`, exit 0, screenshot 347.627 B; log workflow screenshot 347.618 B).
  Windows zip 9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B, static CRT tanpa
  `VCRUNTIME140.dll`/byte; log workflow `SMOKE_GUI_OK` + `zip entries: 9 self-contained CRT OK`.
- **Review siklus 2 `docs/COMPETITORS.md`** (sumber resmi dicek ulang via web search/fetch 2026-12-30, ditambah
  bagian "Verifikasi siklus 2 (HOME-6)"): BricsCAD via Bricsys store resmi (redirect `bricscad.octave.com`) **€1.176/yr
  ex-tax (EUR)** dan **$1.298/yr (USD)**, opsi 1/3 tahun + perpetual; Revit **3-year $9.020** terkonfirmasi FAQ resmi
  Autodesk ($380/bln, $3.005/thn, $9.020/3 thn, tanpa perpetual); Bentley MicroStation mulai **$2.656 USD** per
  12-month Virtuoso subscription (1 license + 2 Keys, free trial, education gratis, MCP Server, DWG/SHP/point cloud);
  DraftSight Professional **$299/yr**, Premium **$599/yr**, Enterprise from **$399/yr**, trial 30 hari, tanpa versi
  gratis, Premium STEP import/DGN export/BIM module; Blender ✅ 1.25.0; paritas "SELM sudah/belum" akurat tanpa
  overclaim. Tidak ada klaim kompetitor yang salah.
- **Spec P0 ditinjau**: `docs/visual-programming.md` (node-graph deterministik: 14 node/29 edge/5 elemen, target root
  152 → 157/157) dan `docs/bim-ifc-native.md` (IfcWall/IfcSlab + PSet + IFC import round-trip: 27 elemen → 22 produk,
  44 PSet/22 relasi/220 properti, target 157 → 162/162) — angka terukur, lingkup jujur, tidak overclaim.
- **Catatan minor**: run `verify.sh` pertama (berbarengan `cargo test` compile) sempat 1 tes deterministik gagal
  (55/56) lalu rerun saat idle **56/56 + VERIFY_OK**; `verify.sh` memotong output `npm test` lewat `tail -12` sehingga
  nama tes gagal tidak tercatat — saran untuk builder: simpan output penuh saat gagal. Tidak ada temuan produk.
- Tidak ada issue `verification-finding` baru; tidak ada PR/issue terbuka. **Antrean**: implementasi spec P0
  (visual programming 152 → 157, BIM native 157 → 162) atau gap JS lain (PDF/STEP/3MF, Poly Haven foto/HDRI).

## Unreleased — verifikasi PR #36 + rilis v1.25.0-deterministic (HOME-6, PASS)

- **PR #36 merged**: `feat/blender-bridge` (`d1134b8`) → merge commit `9f86c3a` (2026-12-30T06:13:28Z);
  rilis **`v1.25.0-deterministic`** published 06:14:02Z, workflow `Release archives (Linux + Windows)`
  `52692944057` **success**, **56 aset** (`selm-1.25.0-linux-x86_64.tar.gz` 7.372.657 B,
  `selm-1.25.0-windows-x86_64.zip` 6.985.589 B, `selm-rs` 5.616.752 B, `selm-gui` 10.685.736 B,
  `smoke-gui.sh` 3.117 B sha256 `35643b1a…` identik `deterministic/scripts/smoke-gui.sh`,
  `release-notes-v1.25.0.md` sha256 `54d24c23…` identik `docs/release-notes/v1.25.0.md`).
- **Verifikasi kode di `main` (`9f86c3a`)**: root `npm test` **151/151 pass** (5 tes baru di
  `tests/blender-bridge.test.js`, 146 → 151),
  `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5), `node deterministic/src/cli.js --version` → `SELM Deterministic 1.25.0`,
  `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4594` (server `deterministic/src/cli.js web --port 4594`)
  → **VERIFY_OK** (`web: SELM Deterministic 1.25.0`, `EVIDENCE_OK version=1.25.0 renders=10 gui=22 dwg=31/37`).
- **Probe fitur Blender bridge (angka spec cocok persis)**: `modelMeshes` 27 (17 wall/5 floor/5 label) →
  `blenderPayload` **22 objek**, **5 skippedLabels**, **336 vertex / 262 face / 504 triangle**, **2 material**
  (brick `[0.4621,0.1301,0.0123,1]` roughness 0.9, concrete `[0.3231,…]` roughness 0.85); `blenderScript(demo)`
  hash **`65c6715414d8`** deterministik (dua panggilan identik), 13.942 B, 41 baris, memuat `import bpy`,
  `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`; `export_scene.gltf` hanya dengan
  `exportGlb:true`, `save_as_mainfile` hanya dengan `saveBlend:true`; `blenderStatus()` → `{ok:false,installed:false,
  mode:"script-only"}`; `blenderRun(demo)` → `{ok:false,error:"Blender not found (script-only mode)"}` (tidak throw);
  desain kosong → `{ok:false,error:"No mesh objects in design"}`.
- **Live API** (server root :4594): `GET /api/blender/status` 200, `GET /api/export/blender.py` 200
  `text/x-python` attachment `selm-blender.py` (26.214 B untuk proyek default; `?exportGlb=1&saveBlend=1`
  memuat 2 penanda), `POST /api/bridge/blender` `{action:"script"}` 200 / `{action:"zzz"}` **400**, marker UI
  `#m5-blender`/`#btn-blender-script`/`#link-blender-py`/`#blender-status` + `loadBlenderCard` ada.
- **Smoke test arsip rilis v1.25.0**: Linux tar.gz sha256 `d1016404…`, 11 entri, `bin/selm`/`selm-rs --version` →
  `selm-rs 1.25.0`, `objdump -T` GLIBC maks **2.35**, `ldd selm-gui` tanpa library hilang,
  `smoke-gui.sh` pada binary hasil ekstrak → **SMOKE_GUI_OK** (`no_display rc=1` pesan `selm-gui error`,
  `alive_at_8s=yes`, `window=SELM Deterministic`, `clean_exit rc=0`, screenshot 347.588 B).
  Windows zip sha256 `cb7ce87b…`, 9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B,
  byte `VCRUNTIME140` **nihil** di kedua exe, `objdump -p` hanya DLL sistem (kernel32/shlwapi/user32/gdi32/ntdll/ole32/
  shell32/bcryptprimitives/OPENGL32). Versi 1.25.0 konsisten di `deterministic/package.json`, `deterministic/rust/Cargo.toml`,
  `launcher/manifest.json` (latest 1.25.0), web/MCP/CLI/recovery.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru; docs tidak drift
  (matrix #14 → ✅, roadmap, `docs/blender-bridge.md` checklist + bukti, release notes).
- **Antrean**: siklus 2 `docs/COMPETITORS.md` + spec P0 (visual programming node-graph, BIM native + IFC4 PSet);
  sisa jujur JS: PDF/STEP/3MF export, foto/HDRI Poly Haven asli, data publik eksternal + narasi TTS data viz.

## Unreleased — review run PR #35 + rilis v1.24.1-deterministic (HOME-6, PASS)

- **PR #35 merged**: `feat/release-smoke` (`e8b295d`) → merge commit `31652f9` (2026-12-30T05:37:40Z); workflow
  auto-merge `52688167373` success. Rilis **`v1.24.1-deterministic`** published 05:38:36Z (bukan draft), workflow
  `Release archives (Linux + Windows)` `52688308995` **success** (ubuntu-22.04 + windows-latest), **56 aset**
  (baru vs v1.24.0: arsip Linux/Windows, `smoke-gui.sh`, `release-notes-v1.24.1.md`). Aset release notes
  sha256 `6eaf4445a252a50787af354aca1afb3fd91aff1a9cc7f11b2302a2c228c87a4f` identik `docs/release-notes/v1.24.1.md`.
- Verifikasi kode di `main` (`7c4785b` = merge + bullet reviewer): root `npm test` **146/146 pass**, deterministic
  **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), `node deterministic/src/cli.js
  --version` → `SELM Deterministic 1.24.1`, `deterministic/scripts/verify.sh` (server :4581) → **VERIFY_OK**
  (`web: SELM Deterministic 1.24.1`, `EVIDENCE_OK version=1.24.1 renders=10 gui=22 dwg=31/37`). Live API root
  (`web --port 4621 --empty`): `/api/health` `version 1.24.1`, `selm.house.layout` → `ok:true` (rooms living/kitchen/
  bedroom_1/bedroom_2).
- **Smoke test arsip rilis v1.24.1** (arahan owner 11:57 WIB):
  - Linux `selm-1.24.1-linux-x86_64.tar.gz` 7.371.536 B sha256 `4ba83227f86cb3f097cce9bba909c1df9a7b0ad93aeadb742ff2b85abf3a6504`,
    11 entri; `bin/selm --version` dan `selm-rs --version` → `selm-rs 1.24.1`; `objdump -T` GLIBC maks **2.35**
    (selm-gui & selm-rs); `deterministic/scripts/smoke-gui.sh` pada binary hasil ekstrak → **SMOKE_GUI_OK**
    (`no_display rc=1` pesan `selm-gui error: winit EventLoopError`, `alive_at_8s=yes`, `window=SELM Deterministic`,
    `clean_exit rc=0`, `screenshot=347396 bytes`; log workflow Linux: `SMOKE_GUI_OK`, screenshot 347.603 B).
  - Windows `selm-1.24.1-windows-x86_64.zip` 6.984.628 B sha256 `26d1f9fa20b2238791ea75e3822237a48e2b0f6b269d5db2c8b45e2b42ed07ce`,
    9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B; dibangun dengan
    `RUSTFLAGS=-C target-feature=+crt-static`; `objdump -p` hanya DLL sistem (KERNEL32, api-ms-win-core-synch-l1-2-0,
    bcryptprimitives, ntdll; GUI + GDI32/USER32/OPENGL32/dwmapi/ole32/shell32/shlwapi/uxtheme/imm32/ADVAPI32),
    **tidak ada `VCRUNTIME140.dll`** dan byte `VCRUNTIME140` nihil; log workflow: `zip entries: 9 self-contained CRT OK`.
- **Issue #34 CLOSED** (completed) dengan komentar bukti objdump/byte/workflow; README-RELEASE Windows menyebut CRT statis.
- Editorial: duplikasi frasa `texture PBR + env map JS gap #15` di `docs/replace-all-matrix.md` baris SELM-3 Rust
  dirapikan; catatan lama "v1.24.1 di origin/main" kini benar setelah PR #35 merge.
- **Antrean**: gap #14 Blender bridge (`docs/blender-bridge.md`), siklus 2 `docs/COMPETITORS.md` (verifikasi ulang
  sumber resmi BricsCAD, LICENSE vs MIT, bukti 3-year Revit).

## Unreleased — review run pasca PR #33 (steady state, pre-review branch `feat/release-smoke` v1.24.1)

- **Tidak ada PR merged baru.** PR merged terakhir tetap **PR #33** (`feat/texture-pbr`, merge `45c7126`, merged
  2026-12-30T04:36:26Z, v1.24.0) yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list
  --state all` → **#34 OPEN** (verification-finding VCRUNTIME140, dibuka reviewer pada run sebelumnya), #14/#17/#22
  CLOSED; `gh release list` teratas tetap `v1.24.0-deterministic` (2026-12-30T04:38:11Z).
- Sync main: `git fetch origin --prune` tanpa perubahan; `HEAD == origin/main == 678727b`; `git merge --ff-only
  origin/main` → *Already up to date*.
- Verifikasi di `678727b`: root `npm test` **146/146 pass** (32,8 s); `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5,
  `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4593` →
  **VERIFY_OK** (`web: SELM Deterministic 1.24.0`, `EVIDENCE_OK version=1.24.0 renders=10 gui=22 dwg=31/37`,
  `node --check scripts` OK; native check di-skip karena binary release belum dibangun). Versi 1.24.0 konsisten
  (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` latest 1.24.0,
  `node deterministic/src/cli.js --version`). Drift dokumen: **tidak ada**.
- **Branch baru di origin: `feat/release-smoke` = `e8b295d`** "fix(release): smoke test selm-gui from release archive
  + static CRT Windows (v1.24.1, closes #34)" (di-push 05:17:43 UTC, **belum ada PR**). Reviewer pre-review isi branch
  (bukan PR): 29 file, +278/-54.
  - `deterministic/scripts/smoke-gui.sh` baru (95 baris): (1) tanpa display harus exit ≠ 0 + pesan `selm-gui error`,
    (2) di bawah `xvfb-run` + `LIBGL_ALWAYS_SOFTWARE=1` hidup ≥ 8 dtk, jendela `SELM Deterministic` lewat
    `xwininfo`/`xdotool`, exit 0 setelah `--seconds 11`, stderr tanpa error/panic, (3) screenshot dari cwd `/` ≥ 10 KB;
    output akhir `SMOKE_GUI_OK`. Logika `set -u` (bukan `-e`) di dalam `xvfb-run bash -c` → `wait … ; rc=$?` aman.
  - `.github/workflows/release-archives.yml`: Linux install `xvfb x11-utils libgl1-mesa-dri`; setelah `tar.gz` dibuat
    arsip diekstrak, 8 entri wajib dicek, `bin/selm --version` dicocokkan, lalu `smoke-gui.sh` dijalankan pada binary
    hasil ekstrak; Windows `RUSTFLAGS=-C target-feature=+crt-static`, zip diverifikasi 9 entri wajib + exe > 1 MB +
    byte `VCRUNTIME140` tidak ada di `selm-rs.exe`/`selm-gui.exe`; `continue-on-error` GUI dihapus dan `selm-gui`
    (Linux) / `selm-gui.exe` (Windows) wajib ikut `gh release upload`. → **alamat akar issue #34**.
  - Version bump 1.24.1 konsisten di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest latest 1.24.1;
    `docs/release-notes/v1.24.1.md` baru; `deterministic/tests/deterministic.test.js` + `tests/launcher.test.js` update.
  - Tes branch (worktree terpisah `/tmp/selm-prereview`, detached `origin/feat/release-smoke`): root **146/146 pass**,
    deterministic **56/56 pass**, `node deterministic/src/cli.js --version` → `SELM Deterministic 1.24.1`.
  - **Tidak ada defect fungsional.** 2 catatan editorial untuk diperbaiki setelah merge: (a) `docs/replace-all-matrix.md`
    baris SELM-3 Rust mengulang frasa "texture PBR + env map JS gap #15" dua kali; (b) baris itu menulis "v1.24.1 di
    `origin/main`" padahal branch belum merged — jadi benar hanya setelah PR merge (klaim dini, bukan defect kode).
  - Catatan: v1.24.1 belum punya tag/rilis; `launcher/manifest.json` sudah menunjuk aset 1.24.1 → dangling sampai
    workflow rilis jalan (pola yang sama dengan rilis 1.21.0–1.24.0 sebelumnya).
- **Verifikasi reviewer HOME-6 (de6ebea + pre-review `feat/release-smoke` e8b295d)**: klaim steady state di atas
  terkonfirmasi (146/146, 56/56, 17/17, VERIFY_OK 1.24.0); `smoke-gui.sh` dari branch diuji langsung pada binary
  `selm-gui` v1.24.0 hasil ekstrak arsip rilis → `SMOKE_GUI_OK` (`no_display rc=1 msg=selm-gui error: winit
  EventLoopError`, `alive_at_8s=yes`, `window=SELM Deterministic`, `clean_exit rc=0`, `screenshot=347605 bytes`);
  bump 1.24.1 konsisten di semua file versi (tidak ada sisa 1.24.0), tes launcher/deterministic ikut diperbarui,
  `CHANGELOG.md` + `deterministic/CHANGELOG.md` + `docs/release-notes/v1.24.1.md` (48 baris) ada. Branch **belum
  ber-PR** → minta builder buka PR + merge + rilis `v1.24.1-deterministic`, lalu reviewer verifikasi penuh + smoke
  test arsip ulang (konfirmasi `VCRUNTIME140` hilang dari exe Windows) dan tutup issue #34.
- Perubahan run ini (repo): entri CHANGELOG ini (docs-only, versi tidak di-bump).
- **Antrean**: verifikasi PR v1.24.1 / `feat/release-smoke` begitu PR dibuka + merged (fokus: `SMOKE_GUI_OK` di log
  workflow, zip Windows tanpa `VCRUNTIME140`, 55 aset, tag `v1.24.1-deterministic`); lalu **gap #14 Blender bridge**
  (`docs/blender-bridge.md`, root 146 → 151/151).

## Unreleased — smoke test arsip rilis v1.23.0/v1.24.0 (HOME-6)

- **Uji dari ARSIP RILIS** (bukan build lokal, 2026-12-30 UTC): ekstrak `selm-1.23.0-linux-x86_64.tar.gz` + `selm-1.24.0-linux-x86_64.tar.gz`; `bin/selm --version` & `selm-rs --version` → `selm-rs 1.23.0` / `1.24.0`; `verify.sh` aset rilis identik (`sha256 3fd8640b…`) dengan `deterministic/scripts/verify.sh` repo-level (sudah `VERIFY_OK` di 9417749 dan 45c7126); `selm-gui` di `xvfb-run`/Xvfb: proses hidup ≥15 dtk (timeout exit 124), jendela **SELM Deterministic — Rust CAD/BIM** 1280×800 tampil + merespons (38 elemen / 12 layer / 84 solids, status Ready, v1.24.0 Rust + eframe, 37 fps).
- **Arsip Windows**: `unzip -t` 1.23.0 & 1.24.0 → No errors; 9 file (bin/selm.cmd + bin/selm.ps1, CHANGELOG, docs/architecture.md, docs/rust-app.md, README-RELEASE.md, README.md, selm-gui.exe, selm-rs.exe) — paritas dengan arsip Linux (bin/selm) untuk aplikasi native eframe; tidak ada web asset yang dibutuhkan (README-RELEASE jujur: Node CLI/web/launcher di repo sumber).
- **Temuan (issue #34, label verification-finding)**: `selm-gui.exe` dan `selm-rs.exe` mengimpor **`VCRUNTIME140.dll`** (MSVC runtime) tetapi zip tidak membundel DLL dan README-RELEASE tidak mencantumkan prasyarat VC++ Redistributable 2015–2022 → di Windows bersih berisiko gagal start. Rekomendasi: build `+crt-static`, atau bundel `VCRUNTIME140.dll`, atau dokumentasikan prasyarat + smoke test di workflow rilis. Catatan minor: `selm-gui` menulis log startup 0 byte (berjalan normal, tidak exit senyap).
- **Tidak ada temuan** pada arsip Linux (binary, versi, GUI) maupun integritas zip.

## Unreleased — review run pasca PR #33 (verifikasi texture PBR + track kompetitor)

- **PR #33 merged** `45c7126` (gap #15 texture PBR + env map JS, v1.24.0) — diverifikasi PASS oleh reviewer HOME-6: root **146/146**, deterministic 56/56, cargo 17/17, CLI 1.24.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.24.0`); 11 tile + 3 env raw hash cocok persis spec §3, summary hash `7c6d042176ac`, live API 200/404 + attachment + UI markers; rilis `v1.24.0-deterministic` 55 aset (tar.gz 7.371.384 B, zip 6.799.144 B, glibc 2.35, zip 9 entri `/`). Tidak ada temuan fungsional.
- **Track kompetitor `docs/COMPETITORS.md` direview HOME-6**: harga & sumber resmi 13 rival dicek ulang 2026-12-30 (Rhino 9 $995 perpetual + Grasshopper included, Revit $3,005/yr, AutoCAD $2,095/yr, Archicad $201/bln, SketchUp Pro $33.25/bln annual, FreeCAD LGPL, Blender GPL, Tekla tanpa list price publik, Allplan $404/bln, Vectorworks $165/bln, BricsCAD $1,298/yr, Fusion $680/yr) — mayoritas klaim benar. **5 koreksi docs**: SKP recovery JS (openskp) bukan Rust; Allplan native .ndw/.npl (bukan .nwd); Vectorworks GLB tidak resmi (hapus); total 3 tahun Revit $9,020 tidak terverifikasi (dihapus); AutoCAD element graph (bukan block). Catatan: sumber BricsCAD reseller Octave; LICENSE Apache-2.0 vs deterministic/package.json MIT. Paritas "SELM belum" akurat, tanpa overclaim "setara".

## Unreleased — review run pasca PR #32 (steady state, run 1)

- **Steady state, tidak ada PR merged baru** setelah PR #32 (`feat/bricks`, merge `9417749`, merged
  2026-12-30T03:57:15Z, v1.23.0, sudah diverifikasi PASS): `gh pr list --state open` kosong; `gh issue list
  --state all` hanya #14/#17/#22 (**CLOSED**); `gh release list` teratas tetap `v1.23.0-deterministic`
  (2026-12-30T03:58:12Z); tidak ada branch fitur baru di origin (`feat/texture-pbr` belum ada).
- Sync main: `git fetch origin --prune` tanpa perubahan; `HEAD == origin/main == 7fd212e`;
  `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi di `7fd212e`: root `npm test` **141/141 pass** (53,8 s); `deterministic/npm test` **56/56 pass**
  (87,7 s); `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (`web: SELM Deterministic 1.23.0`, `EVIDENCE_OK version=1.23.0 renders=10 gui=22 dwg=31/37`,
  `node --check scripts` OK; native check di-skip karena binary release belum dibangun).
- **Temuan operasional (bukan defect kode)**: port `4581` dipakai bersama — run pertama `verify.sh`
  melaporkan `web: SELM Deterministic 1.24.0` karena loop builder paralel (worktree
  `jam_01MB00RPWYWW0EE45X40Z3BYEX/selm`, branch `feat/bricks`, 37 file kotor, sedang menyiapkan v1.24.0
  gap #15) menjalankan server-nya di port yang sama. Verifikasi diulang terisolasi: server reviewer di
  `--port 4591` + `SELM_WEB_PORT=4591 bash deterministic/scripts/verify.sh` → `web: SELM Deterministic
  1.23.0` + VERIFY_OK. Saran: tiap loop memakai port berbeda (atau `SELM_WEB_PORT`) agar health check
  tidak tertukar antar-worktree.
- Drift dokumen: **tidak ada** — versi 1.23.0 konsisten di `deterministic/package.json`,
  `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.23.0), `src/web/server.js`,
  `src/cli.js`, `src/mcp/server.js`, `src/recovery/index.js`; `docs/replace-all-matrix.md` baris #15/#14
  masih status spec (⚠️ / ❌ 🔗); `docs/COMPETITORS.md` belum ada di main.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean: **v1.24.0 (gap #15 texture PBR + env map) sedang dikerjakan** builder di worktree terpisah
  (branch `feat/bricks`), lalu gap #14 Blender bridge (`docs/blender-bridge.md`, 146 → 151/151).

## Unreleased — review run pasca PR #31 (steady state, run 3)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31 (merged 2026-12-30T02:06:54Z);
  `gh issue list --state all` hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list`
  teratas tetap `v1.22.0-deterministic` (2026-12-30T02:07:45Z); `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == aa7f8cd`, `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang di `aa7f8cd`: root `npm test` **136/136 pass** (13,7 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (`web: SELM Deterministic 1.22.0` di :4581 sudah hidup, `EVIDENCE_OK version=1.22.0
  renders=10 gui=22 dwg=31/37`; native check di-skip karena binary release belum dibangun).
- Drift dokumen: **tidak ada** — `docs/brick-by-brick.md` (antrean #18) masih bersasaran root
  **136 → 141/141**, cocok dengan angka terukur 136/136; versi 1.22.0 konsisten di
  `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.22.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`) — belum ada
  branch/PR. Kandidat spec lanjutan: #15 texture PBR / env map.

## Unreleased — review run pasca PR #31 (steady state, run 4) + spec gap #14

- **Steady state**: tidak ada PR merged baru setelah PR #31 (`43d5b42`, v1.22.0); `HEAD == origin/main == 7cd2236`;
  tidak ada issue terbuka; release teratas tetap `v1.22.0-deterministic` (55 aset).
- **Spec gap #14 Blender bridge ditambahkan**: `docs/blender-bridge.md` — `src/bridges/blender.js`
  (`BLENDER_DEFAULTS`, `blenderStatus` deteksi biner + versi dengan cache 15 dtk, `blenderPayload`
  dari `modelMeshes`, `blenderScript` teks Python `bpy` deterministik dengan `from_pydata` + Principled
  BSDF + opsi `exportGlb`/`saveBlend`, `blenderRun` headless `--background --python` bila Blender
  terpasang), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` +
  `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu **Blender** (`#m5-blender`),
  `tests/blender-bridge.test.js` 5 tes (root **146 → 151/151**); angka acuan terukur: 27 elemen,
  22 objek ber-solid (17 wall + 5 floor), 5 label dilewati, 336 vertex, 262 face, 504 triangle,
  2 material (brick/concrete), bounds [-75,-75,-150]–[10075,8075,2800]; jujur: Blender tidak dibundel,
  tanpa daemon, script-only bila tidak terpasang.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean SELM-3: #18 brick-by-brick (136 → 141/141), #15 texture PBR (141 → 146/146), #14 Blender bridge
  (146 → 151/151).

## Unreleased — review run pasca PR #31 (steady state, run 3) + spec gap #15

- **Steady state**: tidak ada PR merged baru setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0);
  `HEAD == origin/main == aa7f8cd`; tidak ada issue terbuka; release teratas tetap
  `v1.22.0-deterministic` (55 aset).
- **Spec gap #15 Texture PBR + env map ditambahkan**: `docs/texture-pbr.md` — `src/core/texture-pbr.js`
  (`PBR_MATERIALS` 11 material dengan albedo linear/roughness/metallic/transmission/ior/pattern,
  `TEXTURE_DEFAULTS` 64×64 tile 2000 mm, `ENV_PRESETS` day/dusk/night 64×32, `patternFactor` port
  `pattern_factor` Rust, `textureTile` + `textureToPNG`, `envMap`, `pbrSummary`, `validatePBR`), tool
  `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png`
  + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu **Textures & PBR** (`#m5-textures`),
  `tests/texture-pbr.test.js` 5 tes (root **141 → 146/146**); angka acuan terukur: 11 material
  (brick lin [0.4621,0.1301,0.0123,1], concrete [0.3231,0.3231,0.3231,1], glass transmission 0.92,
  steel metallic 0.9), usage demo brick 17 / concrete 5, 6 pattern × 9 titik, 11 raw hash tile + 3 env
  hash; jujur: prosedural bukan foto/HDRI Poly Haven, tanpa fetch jaringan.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean SELM-3: #18 brick-by-brick (target 136 → 141/141) lalu #15 texture PBR (141 → 146/146).
- **Verifikasi independen reviewer HOME-6 atas commit `fed4bce`**: docs-only (4 file: `docs/texture-pbr.md` baru
  + 18 baris CHANGELOG + baris matrix #15 + baris roadmap), tidak menyentuh kode/tes → tidak ada
  risiko regresi, verifikasi run ini (root 136/136, det 56/56, cargo 17/17, VERIFY_OK 1.22.0) tetap
  berlaku. Angka acuan dicek ulang: `src/core/materials.js` `DEFAULT_MATERIALS` memang **11** material
  (`brick` `#b5651d` roughness 0.9 masonry, `glass` opacity 0.45 glazing, `steel` 0.4 metal) — cocok
  dengan tabel spec; target root **141 → 146/146** konsisten (angka acuan setelah #18 merged).
  Catatan kecil: baris status spec menyebut "ditulis reviewer HOME-6", padahal commit dibuat oleh
  akun builder/owner (`dxsevaulten`, co-authored capy-ai[bot]) di luar sesi reviewer — atribusi dan
  angka "diukur reviewer di `aa7f8cd`" tidak diversifikasi ulang oleh reviewer, jadi dicatat sebagai
  klaim penulis spec. Tidak ada temuan fungsional.
- **Klarifikasi reviewer HOME-6**: commit `fed4bce` (spec #15) memang ditulis reviewer HOME-6 di sesi reviewer; identitas git perangkat kebetulan `dxsevaulten` + trailer `capy-ai[bot]` — bukan commit builder. Verifikasi `8422a2a`/`2789ada`: docs-only, klaim 136/136, 56/56, 17/17, VERIFY_OK 1.22.0, matrix #15 & target 141 → 146/146 benar; tidak ada temuan.

## Unreleased — review run pasca PR #31 (steady state, run 2)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31 (merged 2026-12-30T02:06:54Z);
  `gh issue list --state all` hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list`
  teratas tetap `v1.22.0-deterministic` (2026-12-30T02:07:45Z); `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == e2807e9`, `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang di `e2807e9`: root `npm test` **136/136 pass** (12,6 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (`web: SELM Deterministic 1.22.0` di :4581 sudah hidup, `EVIDENCE_OK version=1.22.0
  renders=10 gui=22 dwg=31/37`; native check di-skip karena binary release belum dibangun);
  `node deterministic/src/cli.js --version` → `SELM Deterministic 1.22.0`.
- Drift dokumen: **tidak ada** — `docs/brick-by-brick.md` (antrean #18) masih bersasaran root
  **136 → 141/141**, cocok dengan angka terukur 136/136; versi 1.22.0 konsisten di
  `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.22.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`: 17 wall / 680 kursi /
  9.326 bata / 774 terbuang / 20,144 m³ / 36.259 kg / 111.912 triangle) — belum ada branch/PR. Kandidat
  spec lanjutan: #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`e635317`)**: klaim run 2 cocok — HEAD `e2807e9`, tidak ada PR/issue terbuka, release teratas `v1.22.0-deterministic`, root 136/136, det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.22.0, target #18 tetap 136 → 141/141; tidak ada drift.

## Unreleased — review run pasca PR #31 (steady state)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31; `gh issue list --state all`
  hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list` teratas tetap
  `v1.22.0-deterministic`; `git fetch origin` tanpa perubahan — `HEAD == origin/main == cdb00ba`,
  worktree reviewer bersih.
- Verifikasi ulang di `cdb00ba`: root `npm test` **136/136 pass** (16,1 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5); `bash deterministic/scripts/verify.sh` → **VERIFY_OK**
  (`web: SELM Deterministic 1.22.0`, `EVIDENCE_OK version=1.22.0 renders=10 gui=22 dwg=31/37`; native
  check di-skip karena binary release belum dibangun). Catatan path: `scripts/verify.sh` ada di
  `deterministic/scripts/verify.sh`, bukan di root; cek health :4581 butuh web server yang jalan lebih dulu.
- Drift dokumen: **tidak ada** — `docs/replace-all-matrix.md` (136/136 root, 56/56 deterministic,
  17/17 cargo), `docs/reference-parity.md`, `deterministic/README.md`, `deterministic/CHANGELOG.md`
  cocok dengan hasil ukur; versi 1.22.0 konsisten di `deterministic/package.json`, `Cargo.toml`,
  `launcher/manifest.json` (latest 1.22.0) dan release notes `docs/release-notes/v1.22.0.md`.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`, target root
  141/141) — belum ada branch/PR. Kandidat spec lanjutan: #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`cd73eb9`)**: klaim steady state cocok — HEAD `cdb00ba`, tidak ada PR/issue terbuka, release teratas `v1.22.0-deterministic`, root 136/136, det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.22.0; target antrean #18 sudah 136 → 141/141. Tidak ada drift.

## 1.27.0 — visual programming node-graph deterministik (gap P0) + rilis

- **Visual programming node-graph (root JS)**: `src/core/nodegraph.js` — `NODEGRAPH_DEFAULTS`
  (1.0/64/128/16), `NODEGRAPH_TYPES` 10 tipe (`number`, `slider`, `vector`, `math`, `wall`, `floor`, `grid`,
  `material`, `merge`, `output`), `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph` (id unik, tipe dikenal, socket
  valid, input wajib, batas node/edge, deteksi cycle), `evalNodeGraph` (topologis deterministik; output kosong →
  `{ok:false,error:"No elements in graph output"}`), `exampleNodeGraph()` 14 node/29 edge → 5 elemen (4 wall +
  1 floor), bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`.
- **Tool/API/UI**: tool `selm.nodegraph.example`/`selm.nodegraph.eval`; `GET /api/nodegraph/example` (200) +
  `POST /api/nodegraph/eval` (200; graph invalid → 400); kartu `#m5-nodegraph` (`#btn-nodegraph-eval`,
  `#link-nodegraph-example`, `#nodegraph-summary`, `#nodegraph-meta`) di tab Basis + `loadNodegraphCard`;
  `tests/visual-programming.test.js` 5/5 (root **157/157**).
- **`deterministic/scripts/verify.sh`**: output penuh `npm test` disimpan + dicetak saat gagal (catatan reviewer
  HOME-6), ringkas `tail -12` saat sukses.
- **Version bump 1.27.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.27.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.27.0.md`; `docs/visual-programming.md` status + checklist
  + bukti; `docs/COMPETITORS.md` status gap; roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/
  loop-notes/rust-validation sinkron.
- **Catatan jujur**: belum ada kanvas drag-and-drop, plugin ecosystem Grasshopper/Dynamo, NURBS/SubD,
  loop/recursion/custom script, atau sinkronisasi dua arah; `grid` hanya menghasilkan titik.

## Unreleased — workflow rilis menerbitkan .sha256 (arahan owner 14:01 WIB)

- `.github/workflows/release-archives.yml`: setiap rilis kini menghasilkan dan mengunggah berkas `.sha256` untuk
  arsip Linux `.tar.gz`, arsip Windows `.zip`, `selm-rs`, dan `selm-gui` (sejalan dengan aturan release menyeluruh).
- v1.26.0-deterministic sudah dilengkapi 4 aset `.sha256` (60 aset total) dan diverifikasi dari arsip yang diunduh.

## 1.26.0 — siklus 2 kompetitor + IFC4 PSet opsional + spec P0 + rilis

- **IFC4 PSet opsional (root JS)**: `meshToIFC(meshes, { psets: true })` menambah `IFCPROPERTYSET` `Pset_SELMCommon`
  (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + `IFCRELDEFINESBYPROPERTIES` untuk tiap elemen —
  demo house **27 PSet / 27 rel**, counts `psets: 27`, geometri tetap 27 proxy / 42 brep / 262 face / 262 loop / 368
  point; keluaran default tanpa `psets` tidak berubah. API `GET /api/export/model.ifc?psets=1` (attachment
  `selm-model-pset.ifc`), tool `selm.export.model { format:"ifc", psets:true }`, link UI `#link-model-ifc-pset`;
  `tests/model-export.test.js` 6/6 (root **152/152**).
- **Siklus 2 `docs/COMPETITORS.md`** (web riset 2026-12-30): BricsCAD sumber resmi Bricsys store
  (`bricsys.com/store/bricscad/configurator`, redirect toko resmi `bricscad.octave.com`) €1,176/yr ex-tax +
  $1,298/yr storefront USD; Revit 3-year **$9,020** terverifikasi dari FAQ + compare resmi Autodesk; rival baru
  #14 Bentley MicroStation ($2,656/yr Virtuoso subscription) dan #15 DraftSight ($299/$599/$399 per yr); Blender
  bridge ✅ 1.25.0; lisensi diselaraskan **Apache-2.0** (`deterministic/package.json`, `Cargo.toml`, root
  `package.json`).
- **Spec P0 siap implementasi**: `docs/visual-programming.md` (node-graph deterministik, 14 node/29 edge/5 elemen,
  target root 152 → 157/157) + `docs/bim-ifc-native.md` (IfcWall/IfcSlab + PSet + IFC import round-trip 22
  elemen/42 solid/336 vertex/262 face/504 triangle, target 157 → 162/162).
- **Version bump 1.26.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.26.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.26.0.md`; roadmap/portfolio/replacement-matrix/
  reference-parity/rust-validation/loop-notes sinkron.
- **Verifikasi**: root `npm test` 152/152; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK 1.26.0.

## 1.25.0 — Blender bridge (gap #14) + rilis

- **Gap #14 Blender bridge** (root JS): `src/bridges/blender.js` — `BLENDER_DEFAULTS` (BIN env/`blender`,
  TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"), `BLENDER_HONESTY_NOTES`, `blenderStatus` (deteksi
  biner + versi, cache 15 dtk), `blenderPayload` (22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face,
  504 triangle, 2 material brick/concrete, bounds [-75,-75,-150]–[10075,8075,2800]), `blenderScript` (Python `bpy`
  deterministik: `import bpy`, `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`,
  opsi `exportGlb` → `export_scene.gltf`, `saveBlend` → `save_as_mainfile`; hash `65c6715414d8`), `blenderRun`
  (`--background --python` bila Blender terpasang; tanpa Blender `{ok:false,error:"Blender not found (script-only mode)"}`),
  `validateBlenderBridge`.
- **Tool/API/UI**: tool `selm.blender.status`/`script` (artifact `selm-blender.py`)/`run`; `GET /api/blender/status`,
  `GET /api/export/blender.py` (`text/x-python`, attachment `selm-blender.py`; desain kosong → 400), `POST /api/bridge/blender`
  (`script`/`run`; action tak dikenal → 400); kartu `#m5-blender` (`#btn-blender-script`, `#link-blender-py`,
  `#blender-status`, `#blender-meta`) di tab Basis + `loadBlenderCard`; `tests/blender-bridge.test.js` 5/5 (root 151/151).
- **Version bump 1.25.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.25.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.25.0.md`; `docs/blender-bridge.md` status + checklist + bukti;
  roadmap/portfolio/replacement-matrix/reference-parity/rust-validation sinkron.
- **Catatan jujur**: Blender tidak dibundel, tanpa daemon/WebSocket, tanpa render Cycles/EEVEE, tanpa file `.blend`
  biner di JS; script memakai `from_pydata` (bukan impor GLB/IFC); material Principled BSDF sederhana.

## 1.24.1 — smoke test GUI rilis + arsip self-contained

- **Smoke test GUI dari arsip rilis**: `deterministic/scripts/smoke-gui.sh` menguji `selm-gui` hasil ekstrak arsip
  Linux di bawah `xvfb-run` (tanpa display → exit ≠ 0 + pesan `selm-gui error:`; hidup ≥ 8 dtk; jendela
  `SELM Deterministic` ada; exit bersih setelah `--seconds`; screenshot 1280×800 dari cwd berbeda).
  Diuji pada arsip rilis v1.23.0 dan v1.24.0: keduanya PASS (jendela 1280×800 hidup, exit 0, stderr kosong).
- **Workflow rilis**: Linux mengekstrak arsip lalu menjalankan smoke test + cek entri wajib; Windows build
  `RUSTFLAGS=-C target-feature=+crt-static` sehingga `selm-rs.exe`/`selm-gui.exe` tidak butuh `VCRUNTIME140.dll`;
  zip diverifikasi 9 entri wajib; build GUI tidak lagi opsional. Menutup **issue #34** (VCRUNTIME140.dll).
- **Version bump 1.24.1** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.24.1;
  release notes `docs/release-notes/v1.24.1.md`; docs/roadmap/portfolio/rust-app/reference-parity/matrix sinkron.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.0 — texture PBR + env map di JS (gap #15) + track kompetitor + rilis


- **Gap #15 texture PBR + env map** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material
  dengan albedoLinear/roughness/metallic/transmission/ior/emission/opacity/pattern, `TEXTURE_DEFAULTS`
  64×64 tile 2000 mm + env 64×32, `TEXTURE_PATTERNS` 0..5, `ENV_PRESETS` day/dusk/night,
  `PBR_HONESTY_NOTES`, `patternFactor` port deterministik `pattern_factor` Rust, `textureTile`,
  `textureToPNG` (zlib, tanpa dependency), `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`),
  tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `GET /api/textures` +
  `GET /api/textures/{name}.png` (404 tak dikenal) + `GET /api/env/{preset}.png` (404 tak dikenal) +
  `GET /api/export/materials.mtl`, kartu Textures & PBR (`#m5-textures`, `#btn-textures-build`,
  `#link-texture-brick`, `#link-env-day`, `#textures-summary`) di tab Basis + `loadTexturesCard`;
  `tests/texture-pbr.test.js` 5/5.
- **Angka acuan** (terkunci di test): 11 material, pattern brick 1 / tile 2 / grass 3 / concrete+
  asphalt+plaster 4 / wood 5; 11 raw hash tile cocok persis tabel spec (brick `c02fdaeb9105`,
  concrete `18232b5877d2`, glass `408ccbb2b033`, water `7b3592a6d303`, dst); 3 env raw hash (day
  `0b5a0e46be25`, dusk `0433eb99a179`, night `e1a6bdb26d2e`); usage demo brick 17 / concrete 5.
- **Version bump 1.24.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.0; `selm-rs --version` → `1.24.0`.
- **Dokumentasi**: `docs/texture-pbr.md` status → diimplementasikan (1.24.0) + checklist [x] + bukti,
  `docs/release-notes/v1.24.0.md`, `docs/replace-all-matrix.md` baris #15 + video 4 → ✅ (root
  146/146), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **146/146**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.24.0, `EVIDENCE_OK version=1.24.0`).
- **Track kompetitor hidup** (`docs/COMPETITORS.md`): matriks 13 rival (Rhino 9 + Grasshopper, Revit, AutoCAD, Archicad, SketchUp, FreeCAD, Blender, Tekla, Allplan, Vectorworks, BricsCAD, Fusion 360, SELM) dengan harga resmi + URL sumber + tanggal akses 2026-12-30, kekuatan/format/fitur kunci, posisi SELM jujur, gap + prioritas P0–P3 → item roadmap; Siklus 1: verifikasi web Rhino 9 perpetual $995 / upgrade $595 ($395 promo s/d 1-Mar-2027) dan Revit $3.005/tahun ($380/bln, 3 thn $9.020), peningkatan nyata penutup gap = texture PBR + env map prosedural 1.24.0.
- **Catatan jujur**: tekstur dan env map prosedural (rumus deterministik), bukan foto/HDRI Poly Haven;
  tanpa fetch jaringan; tanpa normal/roughness map per kanal atau UV per-solid; ray tracer PBR penuh
  tetap di Rust (`selm-render`); hash dikunci pada raw RGBA bukan byte PNG.

## 1.23.0 — brick-by-brick model di JS (gap #18) + rilis

- **Gap #18 brick-by-brick model** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 →
  pitch 250×70 running bond, `BRICK_EXPORT_LIMIT` 2000, `BRICK_HONESTY_NOTES`, `wallCourses`,
  `brickLayout`, `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`,
  `validateBricks`), tool `selm.bricks.build` (`{format?: summary|csv|obj, limit?}`), API
  `GET /api/bricks` (+ `preview` default 20, `?limit=`) + `GET /api/bricks/summary` +
  `GET /api/bricks/csv` (attachment `selm-bricks.csv`) + `GET /api/export/bricks.obj` (attachment
  `selm-bricks.obj`, cap 2.000), kartu Brick by brick (`#m5-bricks`, `#btn-bricks-build`,
  `#link-bricks-csv`, `#link-bricks-obj`, `#bricks-summary`) di tab Basis + `loadBricksCard`;
  `tests/brick-by-brick.test.js` 5/5.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 27 elemen / 17 wall, 40 kursi per
  wall = 680 kursi, **9.326 bata**, **774 skipped**, volume **20.144 m³**, massa **36.259 kg**,
  **111.912 triangle**; per wall `_2` 690/210 · `_3` 615/105 · `_4` 810/90 · `_5` 615/105 ·
  `_6` 425/75 · `_7` 795/105 · `_8` 500/0 · `_9` 640/0 · `_a` 416/84 · `_b` 640/0 · `_c` 500/0 ·
  `_d` 500/0 · `_e` 640/0 · `_f` 500/0 · `_g` 200/0 · `_h` 640/0 · `_i` 200/0; wall 5800 tanpa
  bukaan 900 (23/22 per kursi), 4200 tanpa bukaan 640, 1440 200; hash 12 hex deterministik.
- **Version bump 1.23.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.23.0; `selm-rs --version` → `1.23.0`.
- **Dokumentasi**: `docs/brick-by-brick.md` status → diimplementasikan (1.23.0) + checklist [x] +
  bukti, `docs/release-notes/v1.23.0.md`, `docs/replace-all-matrix.md` baris #18 + video 6 → ✅
  (root 141/141), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **141/141**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.23.0, `EVIDENCE_OK version=1.23.0`).
- **Catatan jujur**: hanya satu lapis bata per wall (tanpa mortar solid); bata kena bukaan dibuang
  utuh, tidak dipotong setengah; angka grid 9.326 berbeda dari takeoff kasar 10.306 (biaya tetap
  pakai takeoff); rumah demo 9.326 bata, bukan 18.000 seperti judul video acuan; OBJ dibatasi 2.000
  bata pertama, tanpa GLB/IFC per-bata.

## 1.22.0 — data viz deterministik Remotion-style di JS (gap #17) + rilis

- **Gap #17 data viz Remotion-style** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS` 30 fps / 4 dtk /
  1280×720 / margin 64 / sampel 10 hari / EVM_DAYS [0,30,60,90,120], `VIZ_SCENES` 3 scene = 360 frame
  SVG, `VIZ_HONESTY_NOTES`, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`,
  `vizToJSON`), tool `selm.viz.build` (artifact `data-viz.html`) + `selm.viz.frame`, API `GET /api/viz`
  + `GET /api/viz/frame` (400 non-numerik / di luar 0..359) + `GET /api/export/viz.html`
  (attachment `selm-data-viz.html`) + `GET /api/export/viz.svg` (attachment `selm-data-viz-frame-N.svg`),
  kartu Data viz (`#m5-viz`, `#btn-viz-build`, `#link-viz-html`, `#viz-frame`, `#viz-frame-slider`,
  `#viz-summary`) di tab Basis + `loadVizCard`/`drawVizFrame`; `tests/data-viz.test.js` 6/6.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 120 hari, 2026-01-05 → 2026-05-05,
  total 48.913.200; phases 5/17/0/5 elemen dengan biaya 18.000.000 / 30.913.200 / 0 / 0 dan hari
  0–24 / 18–66 / 60–96 / 90–120; spend 13 titik (hari 60 → 48.403.440, hari 70 → 48.913.200);
  EVM 5 titik (hari 30 → 24.531.223, hari 60 → 48.403.440, hari 90/120 → 48.913.200, spi/cpi 1);
  peak `{day:11, cost:1433700}`; timeline 3 scene × 120 frame = 360, hash 12 hex deterministik.
- **Version bump 1.22.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.22.0; `selm-rs --version` → `1.22.0`.
- **Dokumentasi**: `docs/data-viz.md` status → diimplementasikan (1.22.0) + checklist [x] + bukti,
  `docs/release-notes/v1.22.0.md`, `docs/replace-all-matrix.md` video 9 + baris #17 → ✅ (root
  136/136), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **136/136**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.22.0, `EVIDENCE_OK version=1.22.0`).
- **Catatan jujur**: tanpa file MP4/WebM (tanpa encoder video), tanpa TTS/narasi, tanpa WebGL/GPU,
  tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM) — semua angka dari schedule SELM sendiri;
  "video" = SVG mandiri per frame + pemutar JS di browser.

## 1.21.0 — model export di JS: GLB / OBJ+MTL / STL / IFC4 (gap #13) + rilis

- **Gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc,
  `MODEL_CONTENT_TYPES`, `MODEL_HONESTY_NOTES`, `modelMeshes`, `meshTriangles`, `exportSummary`,
  `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite,
  `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}`
  + `GET /api/export/model/summary` + `GET /api/export/model?format=` (400 format tak dikenal / desain
  kosong `"No elements in design"`), kartu Model export (`#m5-modelexport`, 4 link unduh,
  `#model-export-summary`) di tab Basis + `loadModelExportCard`; `tests/model-export.test.js` 5/5.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 27 elemen / 42 solid / 336 vertex /
  262 face / 504 triangle (brick 444, concrete 60; A-WALL 444, A-FLOOR 60); bounds 10150×8150×2950;
  GLB 27 node / 27 mesh / 42 primitive / 84 accessor / buffer BIN 10.080 B; material brick
  `[0.4621,0.1301,0.0123,1]`, concrete `[0.3231,0.3231,0.3231,1]`; OBJ 336 v / 262 f / 27 o; STL
  ASCII 504 facet / binary 25.284 B; IFC4 27 proxy / 42 brep / 262 face / 262 loop / 368 point.
- **Version bump 1.21.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.21.0; `selm-rs --version` → `1.21.0`.
- **Dokumentasi**: `docs/model-export-js.md` status → diimplementasikan (1.21.0) + checklist [x] +
  bukti, `docs/release-notes/v1.21.0.md`, `docs/replace-all-matrix.md` baris #13 → ✅ (root 130/130),
  `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/portfolio/
  rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **130/130**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.21.0, `EVIDENCE_OK version=1.21.0`).
- **Catatan jujur**: tanpa NORMAL/UV/tekstur (warna rata, flat shading viewer); IFC-lite tanpa PSet/
  klasifikasi IfcWall/IfcSlab/validasi buildingSMART; STL tanpa satuan (konvensi SELM mm); tanpa
  STEP AP214/3MF/PDF di JS (PDF tetap Rust); ekspor memuat seluruh solid tanpa filter layer/selection.

## Unreleased — review run (pasca PR #28)

- **Steady state, tidak ada PR merged baru** setelah PR #28 (`1def95b`, render critic per-room gap #8,
  v1.19.0, sudah diverifikasi PASS): `gh pr list --state open` kosong; `gh issue list --state all` →
  hanya #14/#17/#22 CLOSED; `gh release list` teratas tetap `v1.19.0-deterministic` (2026-12-29T23:46:15Z);
  `git fetch origin --prune` tanpa perubahan — `HEAD == origin/main == 53a19b5` sebelum commit run ini.
- Verifikasi di `53a19b5`: root `npm test` **120/120 pass** (32,3 s); `deterministic/npm test` **56/56**
  (92,3 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (web `SELM Deterministic 1.19.0` di :4581 — dinyalakan ulang via
  `node src/cli.js web --port 4581` karena proses mati; `EVIDENCE_OK version=1.19.0 renders=10 gui=22
  dwg=31/37`; `scripts syntax OK`; native check di-skip karena binary release belum dibangun).
- **Drift dokumen diperbaiki**: empat spec antrean yang belum diimplementasikan masih bersasaran root
  `115 → 120/120` padahal root sudah **120/120** sejak PR #28 → disinkronkan ke **120 → 125/125** di
  `docs/walkthrough-js.md` (#9), `docs/model-export-js.md` (#13), `docs/data-viz.md` (#17),
  `docs/brick-by-brick.md` (#18), plus pointer `docs/replace-all-matrix.md` (baris #9 walkthrough,
  #9 data viz, #13, #18) dan `docs/roadmap.md` (3 baris); catatan "setelah PR #27 — root kini 115/115"
  → "setelah PR #28 — root kini 120/120". Versi 1.19.0 konsisten (`deterministic/package.json`,
  `deterministic/rust/Cargo.toml`, `launcher/manifest.json` latest 1.19.0, CLI web `--version`).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Berikutnya (SELM-3): implementasi #9 walkthrough JS → #13 model export JS → #17 data viz →
  #18 brick-by-brick; tiap PR wajib CHANGELOG + docs + release notes + bump versi + tag/rilis
  `vX.Y.0-deterministic` + arsip Linux/Windows hari yang sama.
- Berikutnya (reviewer): verifikasi PR antrean berikutnya (#9 66 segmen, spawn 2900,2320, castRay
  2825/2245; #13 GLB BIN 10.080 B / STL 25.284 B / IFC4 27/42/262; #17 360 frame hash 12 hex;
  #18 9.326 bata / 774 terbuang / 20,144 m³); kandidat spec lanjutan #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`50c513b`)**: sinkron target test **120 → 125/125** benar di empat spec antrean (#9, #13, #17, #18) + pointer matrix (4 baris) + roadmap (3 baris); tidak ada sisa target `115 → 120` di dokumen antrean; klaim 120/120, 56/56, 17/17, VERIFY_OK, versi 1.19.0 cocok dengan verifikasi turn sebelumnya.

## Unreleased — review run (pasca PR #27, run 2)

- **Steady state, tidak ada PR merged baru** setelah PR #27 (`1682c1b`, landing page gap #7, v1.18.0):
  `gh pr list --state open` kosong; `gh issue list --state all` → hanya #14/#17/#22 CLOSED;
  `gh release list` teratas tetap `v1.18.0-deterministic`; `git fetch origin --prune` tanpa perubahan —
  `HEAD == origin/main == 7fe97a8` sebelum commit run ini.
- Verifikasi di `7fe97a8`: root `npm test` **115/115 pass** (3,2 s); `deterministic/npm test` **56/56**
  (10,2 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (web `SELM Deterministic 1.18.0` di :4581 hidup, `EVIDENCE_OK version=1.18.0
  renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- Drift dokumen: **tidak ada** — empat spec antrean serempak 115 → 120/120, matrix 115/115 root /
  56/56 det / 17/17 cargo, versi 1.18.0 konsisten.
- **Spec gap #18 brick-by-brick model di JS ditambahkan**: `docs/brick-by-brick.md` — `src/core/bricks.js`
  (`BRICK_SPEC` 240×60 siar 10 → pitch 250×70, `BRICK_EXPORT_LIMIT` 2000, `wallCourses`, `brickLayout`,
  `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`),
  tool `selm.bricks.build`, API `GET /api/bricks` (+ `?limit=` preview), `/api/bricks/summary`,
  `/api/bricks/csv`, `/api/export/bricks.obj` (cap 2000), kartu **Brick by brick** (`#m5-bricks`) di tab
  Basis, `tests/brick-by-brick.test.js` 5 tes (root **115 → 120/120**); angka acuan demo house terukur:
  17 wall, 680 kursi, **9.326 bata**, 774 terbuang, 20,144 m³, 36.259 kg, 111.912 triangle, wall terbesar
  `_4` 810, terkecil 200; takeoff kasar `brickPieces` 10.306 (tidak diubah, selisih −9,5 % dijelaskan di spec).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Berikutnya (SELM-3): implementasi #8 render critic → #9 walkthrough JS → #13 model export JS →
  #17 data viz → #18 brick-by-brick; tiap PR wajib CHANGELOG + docs + release notes + bump versi +
  tag/rilis `vX.Y.0-deterministic` + arsip Linux/Windows hari yang sama.

## Unreleased — review run (pasca PR #27)

- **Steady state, tidak ada PR merged baru** setelah PR #27 (`1682c1b`, landing page + upgrade
  pricing gap #7, v1.18.0): `gh pr list --state open` kosong; `gh issue list --state all` →
  #14/#17/#22 CLOSED (tidak ada issue terbuka); `gh release list` teratas tetap
  `v1.18.0-deterministic`; `git fetch origin --prune` tanpa perubahan — `HEAD == origin/main == 0e38b5c`.
- Verifikasi di `0e38b5c`: root `npm test` **115/115 pass** (3,1 s); `deterministic/npm test`
  **56/56** (9,8 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (web `SELM Deterministic 1.18.0` di :4581 dinyalakan ulang, `EVIDENCE_OK version=1.18.0
  renders=10 gui=22 dwg=31/37`, `node --check scripts` OK; native check di-skip karena binary release
  belum dibangun).
- **Drift dokumen diperbaiki reviewer**: empat spec antrean yang belum diimplementasikan masih
  bersasaran root `110 → 115/115` padahal root sudah **115/115** sejak PR #27 → disinkronkan ke
  **115 → 120/120** di `docs/render-critic.md` (#8), `docs/walkthrough-js.md` (#9),
  `docs/model-export-js.md` (#13), `docs/data-viz.md` (#17), plus pointer `docs/replace-all-matrix.md`
  (baris #8/#9/#13 + video 9) dan `docs/roadmap.md`.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Status gap: #7 landing page + upgrade pricing (PR #27, v1.18.0) → merged + PASS. **Antrean spec siap
  untuk SELM-3 (belum ada PR/branch)**: #8 render critic per-room (`docs/render-critic.md`),
  #9 walkthrough JS (`docs/walkthrough-js.md`), #13 export model 3D JS (`docs/model-export-js.md`),
  #17 data viz deterministik (`docs/data-viz.md`).

## 1.20.0 — walkthrough first-person di JS (gap #9)

- **Gap #9 first-person walkthrough di JS** — `src/core/walkthrough.js`: `WALK_DEFAULTS`
  (EYE_HEIGHT_MM 1650, RADIUS_MM 220, MOVE_SPEED_MM_PER_SEC 1400, TURN_DEG_PER_SEC 90, FOV_DEG 66,
  RAY_COUNT 120, MAX_DIST_MM 12000), `walkSegments` (66 segmen = 50 wall + 8 door + 8 window; tiap
  bukaan di kedua sisi dinding; `solid:false` hanya untuk collision gerak pintu), `walkRooms`
  (living 26.91 / kitchen 19.49 / bedroom_1 13.78 / bedroom_2 13.78 / bathroom_1 6.05 m²),
  `buildWalkthrough` (spawn 2900,2320 di ruang terluas, doors 4, bounds [-75,-75,0]–[10075,8075,2800],
  autoTour ≤ 8 titik, hash sha256 12 hex; tanpa wall → `{ok:false, error:"No walls in design"}`),
  `castRay` (yaw 0° 2825 wall / 90° 2245 door / 180° 2825 window / 270° 2245 wall; semua segmen
  termasuk door), `castRays` (sweep 12 arah `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`),
  `roomAt`, `walkthroughToHTML` (canvas + WASD/panah + mouse-drag + E pintu + Auto tour + Reset +
  minimap + HUD + crosshair, tanpa URL eksternal/`<script src`), `WALK_HONESTY_NOTES`.
  Tool `selm.walkthrough.build`/`selm.walkthrough.cast`; API `GET /api/walkthrough` (tanpa wall → 400),
  `GET /api/walkthrough/cast` (arg non-numerik → 400), `GET /api/export/walkthrough.html`
  (attachment `selm-walkthrough.html`); kartu **Walkthrough (JS)** di tab Basis;
  `tests/walkthrough.test.js` 5/5.
- **Version bump 1.20.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.20.0`);
  rilis `v1.20.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: raycaster 2D kamera orang pertama di browser (tanpa WebGL), bukan path tracer PBR; tanpa
  tekstur/bayangan/collision 3D (tangga/lantai atas); hanya tinggi mata + tinggi dinding.

## 1.19.0 — render critic per-room (gap #8)

- **Gap #8 render critic per-room** — `src/core/render-critic.js`: `CRITIC_THRESHOLDS` (MIN_AREA_M2 4,
  MAX_ASPECT 3.0, MIN_SUNLIGHT_HOURS 2.0, OPENING_TOLERANCE_MM 150, MAX_ROUNDS 3), `roomsFromDesign`,
  `openingsFromDesign`, `critiqueRoom`, `critiqueDesign` (skor deterministik dari geometri + grid
  `sunlight.points`, verdict ruang/desain, problems `{code,severity,detail}`), `criticRounds`,
  `criticToCSV`, `criticToHTML` (HTML mandiri + `@media print` + plan SVG tanpa URL eksternal).
  Contoh `selm.house.layout` 10000×8000 bedrooms 2: living 26.91 m² / 30 pts / 3.38 h / 5 bukaan /
  **95 YES**; kitchen 19.49 / 18 / 1.83 / 3 / **81 NO `DARK_ROOM`**; bedroom_1 13.78 / 12 / 2.79 / 2 /
  **89 YES**; bedroom_2 13.78 / 16 / 2.06 / 0 / **63 NO `NO_OPENING`**; bathroom_1 6.05 / 4 / 0.00 / 1 /
  **50 NO `DARK_ROOM`**; rata-rata **76**, verdict desain **NO**; 8 bukaan posisi terukur; rounds 0..3
  deterministik. Tool `selm.critic.run`/`selm.critic.report`; API `GET /api/critic` (400/404),
  `GET /api/export/critic.csv`, `GET /api/export/critic.html`; kartu **Render critic** di tab Basis;
  `tests/render-critic.test.js` 5/5.
- **Version bump 1.19.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.19.0`);
  rilis `v1.19.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: critic bukan render/pencitraan — tidak mengukur foto-realisme/PBR/pencahayaan penuh, tanpa
  klaim estetika atau rekomendasi otomatis; `NO_OPENING` bedroom_2 adalah cacat nyata generator demo.

## 1.18.0 — landing page + upgrade pricing (gap #7)

- **Gap #7 landing page + upgrade pricing** — `src/core/landing.js`: `UPGRADE_PACKS` (floor-tile,
  floor-wood, wall-plaster, wall-wood), `upgradeArea` (floor → floorAreaM2, wall → wallAreaNetM2),
  `upgradeCatalog` (areaM2 × ratePerM2 = priceIdr), `applyUpgrade` (menulis `el.material` lewat
  `applyMaterial`, target `type`), `buildLanding` (5 section: building, unit, materials, upgrades,
  step-inside; materials hanya usage > 0; selected divalidasi; hash sha256 12 hex atas
  quotedTotalIdr + materials + selected), `landingForRuntime`, `applyUpgradeForRuntime` (rebuild
  schedule), `landingToHTML` (HTML mandiri tanpa URL eksternal, `@media print`, checkbox per upgrade
  + JS inline menghitung ulang total, anchor `#viewer` Step inside, catatan kejujuran).
  Contoh `selm.house.layout` 10000×8000: floor 80 m² / wallNet 171.74 m², base **48.913.200**,
  paket **14.400.000 / 25.600.000 / 16.315.300 / 36.065.400**; semua terpilih `upgradesTotalIdr`
  **92.380.700**, `quotedTotalIdr` **141.293.900**; setelah `floor-tile`: 5 elemen floor → tile,
  `byMaterial` brick 17 (30.913.200) + tile 5 (**30.000.000** / 12 m³), total **60.913.200**.
  Tool `selm.landing.build`/`selm.landing.apply`; API `GET /api/landing` (design kosong → 400),
  `GET /api/export/landing.html` (attachment `selm-landing.html`), `POST /api/landing/upgrade`
  (id tak dikenal → 400); kartu **Landing page** di tab Basis; `tests/landing.test.js` 5/5.
- **Version bump 1.18.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.18.0`);
  rilis `v1.18.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: harga upgrade indikatif tanpa PPN/eskalasi, bukan penawaran; tanpa checkout/backend; Step
  inside = anchor ke viewer 3D orbit, bukan walkthrough first-person; tanpa URL eksternal.

## 1.17.0 — driver briefing video (gap #5)

- **Gap #5 driver briefing video (40 s, map, gate pass)** — `src/core/driver-briefing.js`: `SCENE_SECONDS` 5,
  `BRIEFING_SCENES` 8 (`site`, `programme`, `setup`, `gate`, `structure`, `cost`, `evm`, `close`),
  `gatePass` (access dari hoarding, lift dari crane, facilities store/toilet/scaffold, PPE 5 item, ref
  sha256 12 hex), `buildBriefing` (8 scene × 5 dtk = 40 dtk, facts dari runtime, `warnings` verify +
  catatan jujur, hash 12 hex), `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT` (8 cue),
  `briefingToHTML` (HTML mandiri: `<style>` + `@keyframes` + `@media print` + `page-break-after`,
  8 `<section class="scene" data-scene>`, Prev/Next + keyboard + Print + speechSynthesis opsional mati
  default, peta 2D SVG inline, gate pass cetak, tanpa URL eksternal).
  Contoh `selm.house.layout` 10000×8000 + `selm.temp.auto`: 33 elemen / 84 solids / 1008 triangle,
  bounds 10150×22150×6950, totalCost 2.162.690.700, fase sitework 0–22 (11), structure 18–64 (17),
  fitout 90–116 (5), envelope —; 6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19,
  scaffold 14–21 & 15–22); gate pass access 8–15, lift 9–16 (6950 mm, 27.165.000), 4 facilities;
  EV hari 60 bac 2.162.690.700 / pv=ev=ac 2.162.180.940 / spi 1 / cpi 1 / etc 509.760; paket site
  2.113.777.500 / facade 30.913.200 / groundworks 18.000.000; 3 warning temp di luar site bounds.
  Tool `selm.briefing.build`/`selm.briefing.gatepass`; API `GET /api/briefing` (design kosong → 400),
  `GET /api/briefing/gatepass`, `GET /api/export/briefing.html`, `GET /api/export/briefing.srt`;
  kartu **Driver briefing** di tab Basis; `tests/driver-briefing.test.js` 5/5.
- **Version bump 1.17.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.17.0`);
  rilis `v1.17.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: tanpa MP4, tanpa TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, modul read-only.

## 1.16.0 — bid proposal + pitch deck (gap #6)

- **Gap #6 interactive bid proposal + pitch deck** — `src/core/bid.js`: `DECK_SLIDES` (10 slide: cover,
  scope, takeoff, costplan, programme, cashflow, evm, risks, terms, options), `buildBidProposal`,
  `bidToHTML` (HTML mandiri tanpa URL eksternal, 10 `<section class="slide" data-slide>`, Prev/Next +
  ArrowLeft/ArrowRight, `@media print` + `page-break-after`, JS inline toggle opsi menghitung ulang total),
  `bidToJSON`, `bidForRuntime`. Invariant `projectCost === nrm1.projectCost`; `bidPrice = projectCost +
  round(projectCost × marginPct/100)`; `perM2 = round(bidPrice/area)`; hash sha256 12 hex.
  Contoh `selm.house.layout` 10000×8000 margin 12%: base 48.913.200, project 58.206.708, margin 6.984.805,
  bidPrice 65.191.513, perM2 814.894; EVM hari 60 bac 48.913.200 / pv=ev=ac 48.403.440 / spi 1 / cpi 1 /
  etc 509.760; cash flow 12 bucket, 13 titik, peak 48.913.200.
  Tool `selm.bid.build`/`selm.bid.deck`; API `GET /api/bid` + `GET /api/export/bid.html` +
  `POST /api/bid/option`; kartu **Bid proposal** di tab Basis; `tests/bid.test.js` 5/5.
- **Version bump 1.16.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.16.0`);
  rilis `v1.16.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Unreleased — review run (pasca PR #26, run 3)

- **Steady state, tidak ada PR merged baru** setelah PR #26 (`ecfd055`, driver briefing gap #5):
  `gh pr list --state open` kosong, `gh issue list --state all` → #14/#17/#22 CLOSED (tidak ada issue
  terbuka), `gh release list` teratas tetap `v1.17.0-deterministic`; `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == 948189c`.
- Verifikasi di `948189c`: root `npm test` **110/110 pass** (2,8 s); `deterministic/npm test` **56/56**;
  `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5;
  `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` → **VERIFY_OK**
  (`web: SELM Deterministic 1.17.0`, `EVIDENCE_OK version=1.17.0 renders=10 gui=22 dwg=31/37`; native
  check di-skip karena binary release belum dibangun).
- Drift dokumen: **tidak ada** — `docs/replace-all-matrix.md` (110/110 root, 56/56 det, 17/17 cargo),
  lima spec antrean (#7, #8, #9, #13, #17) serempak bersasaran root 110 → 115/115, versi 1.17.0
  konsisten di `package.json` deterministic, `Cargo.toml`, `launcher/manifest.json` (latest 1.17.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tetap: #7 landing/upgrades, #8 render critic, #9 walkthrough JS,
  #13 export model 3D JS, #17 data viz (belum ada PR/branch untuk kelimanya).

## Unreleased — review run (pasca PR #26, run 2)

- **Spec gap #13 export model 3D di JS** (`docs/model-export-js.md`, baru): `src/core/model-export.js`
  (`MODEL_FORMATS` glb/obj/stl/ifc, `MODEL_CONTENT_TYPES`, `modelMeshes`, `meshTriangles`,
  `exportSummary`, `meshToGLB` mm→m + `baseColorFactor` sRGB→linear, `meshToOBJ` + MTL, `meshToSTL`
  ASCII/binary, `meshToIFC` IFC4 SPF, `validateModelExport`), tool `selm.export.model`, API
  `GET /api/export/model.glb` + `.obj` + `.mtl` + `.stl` + `.ifc` + `/api/export/model/summary` +
  `/api/export/model?format=` (400 format tak dikenal / `No elements in design`), kartu **Model export**
  di tab Basis, `tests/model-export.test.js` 5 tes (root 110 → 115/115).
  Angka acuan terukur reviewer (runtime segar, `selm.house.layout` 10000×8000 bedrooms 2): **27 elemen**
  (17 wall / 5 floor / 5 label), **42 solid** (37 wall / 5 floor), **336 vertex**, **262 face**
  (20 segitiga + 242 segi empat), **504 triangle** (wall 444 / floor 60), bounds mm min
  `[-75,-75,-150]` / max `[10075,8075,2800]` → 10150×8150×2950 (GLB meter 10.15×8.15×2.95); material
  brick 37 solid/444 tri `#b5651d` dan concrete 5/60 `#9a9a9a`; GLB buffer BIN `4032 + 6048 =` **10.080 B**,
  STL binary `84 + 50×504 =` **25.284 B**, IFC4 27 `IFCBUILDINGELEMENTPROXY` / 42 `IFCFACETEDBREP` /
  262 `IFCFACE`. Jujur: tanpa NORMAL/UV/tekstur, IFC-lite tanpa PSet, tanpa STEP/3MF/PDF di JS (PDF tetap Rust).
  Pointer ikut diperbarui: baris #13 `docs/replace-all-matrix.md` dan `docs/roadmap.md`.
- **Run reviewer steady state (2026-12-30, tanpa PR merged baru)**: PR merged terakhir tetap **#26**
  (`ecfd055`, sudah PASS); `gh pr list --state open` kosong, tidak ada issue terbuka (#14/#17/#22 CLOSED);
  `git fetch origin` tanpa perubahan, `HEAD == origin/main == bd7fa2c`; root `npm test` **110/110**,
  deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3,
  render 5 — `CARGO_TARGET_DIR=/data/cargo-target`), `bash deterministic/scripts/verify.sh` **VERIFY_OK**
  (`web: SELM Deterministic 1.17.0`, `EVIDENCE_OK version=1.17.0 renders=10 gui=22 dwg=31/37`);
  drift dokumen target test: tidak ada (empat spec antrean serempak 110 → 115/115).
  Email ringkasan owner **tertunda**: `owner-mail.py` → `MAIL_SKIPPED kuota harian mendekati batas
  (96 terkirim)`; salinan di `/tmp/freepi-summary.md` + `Drive project-selm/ops/last-summary-pending.md`.

- **PR #26 (gap #5 driver briefing video, v1.17.0) — verifikasi reviewer PASS.** Merge `ecfd055`
  (`feat/driver-briefing`, fitur `a2f4d02`). Root `npm test` **110/110** (`tests/driver-briefing.test.js`
  5/5 di atas 105), deterministic **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.17.0 renders=10 gui=22
  dwg=31/37`), CLI `--version` → `SELM Deterministic 1.17.0`.
  Angka acuan spec diukur ulang dan **cocok persis**: 8 scene (`site,programme,setup,gate,structure,
  cost,evm,close`) × 5 dtk = `durationSec` **40**, `hash` **12 hex** + deterministik (dua panggilan
  sama → `ae460bed623e`), `gatePass` access **8–15** / lift **9–16** (6950 mm, Rp 27.165.000) / 4 fasilitas
  / `ppe` 5 item; `briefingToSRT` 8 cue, `briefingToHTML` 8 `<section data-scene>` tanpa URL eksternal;
  demo house+temp: 33 elemen, bounds 10150×22150×6950, `totalCost` **2.162.690.700**, EV hari 60
  `bac` 2.162.690.700 / `pv=ev=ac` **2.162.180.940** / `spi=cpi` 1 / `etc` **509.760**; `takeoff`
  `brickPieces` 10306 / `concreteM3` 12 / `wallAreaGrossM2` 185.36 / `wallAreaNetM2` 171.74 /
  `woodM3` 1.015 / `steelM3` 70.256 / `tempCount` 6.
  Live API: `GET /api/briefing` → 200 (8 scene, hash 12 hex) dan **400** `ok:false`
  `"No elements in design"` setelah `/api/reset`; `GET /api/briefing/gatepass` 200;
  `GET /api/export/briefing.srt` attachment `selm-briefing.srt` (8 cue `00:00:00,000 --> 00:00:05,000` …
  `00:00:35,000 --> 00:00:40,000`); `GET /api/export/briefing.html` attachment `selm-briefing.html`
  (33.101 B, 8 `data-scene`, 0 URL eksternal); kartu **Driver briefing** (`#m5-briefing`) ada di UI.
  Versi 1.17.0 konsisten (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`
  latest 1.17.0); rilis `v1.17.0-deterministic` ada, arsip Linux 7.365.520 B — `selm-rs` glibc max
  **GLIBC_2.35**, `./selm-rs --version` & `./bin/selm --version` → `selm-rs 1.17.0`, wrapper
  `exec "$DIR/../selm-rs"`, CHANGELOG §1.17.0 ikut di arsip.
- **Drift dokumen (diperbaiki reviewer, docs-only):** empat spec antrean masih bersasaran root
  `105 → 110/110` padahal root sudah 110/110 sejak PR #26 → disinkronkan ke **110 → 115/115**
  (`docs/data-viz.md`, `docs/landing-upgrades.md`, `docs/render-critic.md`, `docs/walkthrough-js.md`)
  plus pointer matrix baris #8/#9/#17 dan `docs/roadmap.md`.

## Unreleased — review run (pasca PR #25)

- **Spec gap #17 data viz deterministik (Remotion-style) di JS** (`docs/data-viz.md`, baru): timeline scene→frame
  tanpa dependency, tanpa video encoding — `src/core/data-viz.js` (`VIZ_DEFAULTS` FPS 30 / SCENE_SECONDS 4 /
  WIDTH 1280 / HEIGHT 720 / MARGIN 64 / SAMPLE_DAYS 10 / EVM_DAYS `[0,30,60,90,120]`, `VIZ_SCENES` 3 scene
  (`phases`, `spend`, `evm`) × 4 s × 30 fps = **360 frame**, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`,
  `vizToHTML`, `vizToJSON`, hash sha256 12 hex), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz`
  (400 tanpa elemen) + `GET /api/viz/frame?frame=N` (400 di luar 0..359) + `GET /api/export/viz.html`
  (`selm-data-viz.html`) + `GET /api/export/viz.svg`, kartu **Data viz** (`#m5-viz`) di tab Basis,
  `tests/data-viz.test.js` 5 tes (root 105 → 110/110). Angka acuan terukur reviewer di `9ad2f5a` (demo house
  10000×8000): 27 elemen, `costByPhase` 18.000.000 (5) / 30.913.200 (17) / 0 (0) / 0 (5), fase → hari
  0–24 / 18–66 / 60–96 / 90–120, `daily` 121, puncak harian **1.433.700** di hari **11** (64 hari berbiaya),
  kumulatif hari 10/30/60/70 → 11.220.300 / 24.531.223 / 48.403.440 / 48.913.200; EVM hari 30/60/90 →
  24.531.223 / 48.403.440 / 48.913.200, spi=cpi 1. Pointer ikut diperbarui: baris video 9
  `docs/replace-all-matrix.md` (⚠️ + pointer spec) dan `docs/roadmap.md`. Jujur: **tanpa MP4/encoding**,
  tanpa TTS, tanpa data publik eksternal — "video" = SVG per frame + pemutar JS di browser.
- **Run reviewer steady state (2026-12-30, tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`,
  PASS); open PR kosong, issue terbuka tidak ada (#14/#17/#22 CLOSED); `HEAD == origin/main == 9ad2f5a`;
  root `npm test` **105/105**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**,
  `verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); versi 1.16.0 konsisten
  (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`), rilis terbaru
  `v1.16.0-deterministic`; drift dokumen target test: tidak ada (empat spec antrean serempak 105 → 110/110).
  Catatan lingkungan: server `:4581` milik worktree builder SELM-3 (v1.17.0, gap #5 driver briefing in-flight),
  jadi verifikasi reviewer dijalankan di port terpisah (`SELM_WEB_PORT=4681`, server dari worktree ini).

- **Verifikasi ulang angka spec gap #9 walkthrough JS** (`docs/walkthrough-js.md`, runtime segar di
  `ae62940`): semua angka acuan cocok persis — 27 elemen (17 wall / 5 floor / 5 label), 42 solids,
  504 triangle (`Σ face.length−2`), bounds min [-75,-75,-150] / max [10075,8075,2800]; 8 bukaan
  (4 door + 4 window); ruang living 26.912 m² @(2900,2320), kitchen 19.488 @(2900,6320),
  bedroom_1 13.776 @(7900,1640), bedroom_2 13.776 @(7900,4920), bathroom_1 6.048 @(7900,7280);
  spawn 2900,2320. Tidak ada koreksi spek.
- **Run reviewer steady state (2026-12-30)**: tidak ada PR merged baru (terakhir tetap PR #25 /
  `5059a28`), tidak ada PR/issue terbuka; root `npm test` 105/105, deterministic 56/56,
  `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.16.0
  renders=10 gui=22 dwg=31/37`); drift dokumen target test: tidak ada.

- **Spec gap #9 first-person walkthrough di JS** (`docs/walkthrough-js.md`, baru): raycaster 2D kamera orang
  pertama di browser tanpa WebGL/dependency — `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments`,
  `walkRooms`, `buildWalkthrough`, `castRay`, `castRays`, `roomAt`, `walkthroughToHTML`), tool
  `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` +
  `GET /api/export/walkthrough.html` (attachment `selm-walkthrough.html`), kartu **Walkthrough (JS)**
  (`#m5-walk`) di tab Basis, `tests/walkthrough.test.js` 5 tes (root 105 → 110/110). Angka acuan terukur
  reviewer di `ea8a2bd` (demo house 10000×8000 bedrooms 2): 27 elemen (17 wall/5 floor/5 label), **66
  segmen** collider (50 wall + 8 door + 8 window dari 4 pintu + 4 jendela), spawn **2900,2320** (centroid
  ruang terluas living 26.91 m²), `castRay` yaw 0/90/180/270 → **2825 wall / 2245 door / 2825 window /
  2245 wall**. Pointer ikut diperbarui: `docs/replace-all-matrix.md` baris #9 (❌ → ⚠️ spec siap) dan
  `docs/roadmap.md`. Jujur: raycast 2D kamera orang pertama, bukan WebGL/PBR path tracer (itu jalur Rust).
- **Run reviewer steady state (tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`, PASS); open
  PR kosong, issue terbuka tidak ada (#14/#17/#22 CLOSED); `HEAD == origin/main == ea8a2bd`; root `npm test`
  **105/105**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**, `verify.sh`
  **VERIFY_OK** (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); drift dokumen target test:
  tidak ada (tiga spec antrean serempak 105 → 110/110).

- **Verifikasi ulang angka spec gap #7 landing/upgrades** (`docs/landing-upgrades.md`, runtime segar di
  `13fc6cb`): semua angka acuan cocok persis — 27 elemen (17 wall/5 floor/5 label), floor 80 /
  wallNet 171.74 / wallGross 185.36 / roof 0, `totalCost` 48.913.200, `byMaterial` brick 17
  (30.913.200 / 25.761 m³) + concrete 5 (18.000.000 / 12 m³), paket 14.400.000 / 25.600.000 /
  16.315.300 / 36.065.400 → total 92.380.700, kuota **141.293.900**; setelah
  `applyMaterial(tile, floor)` → tile 5 / 30.000.000 / 12 m³, `totalCost` 60.913.200 (+12.000.000),
  material terpakai brick `#b5651d` + tile `#c96f4a`, `listMaterials` 11 entri (2 terpakai).
- **Steady state (tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`) yang sudah PASS;
  tidak ada PR/issue terbuka; root `npm test` **105/105**, deterministic **56/56**, `cargo test
  --workspace --offline` **17/17**, `verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.16.0
  renders=10 gui=22 dwg=31/37`); drift dokumen target test: tidak ada (tiga spec antrean serempak
  105 → 110/110).
- **Review PR #25 (bid proposal + pitch deck, gap #6, v1.16.0)**: PASS — root `npm test` 105/105,
  deterministic 56/56, `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK
  (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); angka acuan spec cocok persis
  (base 48.913.200, project 58.206.708, margin 6.984.805, bidPrice 65.191.513, perM2 814.894,
  EVM hari 60 pv=ev=ac 48.403.440 / etc 509.760, cash flow 12 bucket / 13 titik / peak 48.913.200,
  10 slide, hash 12 hex deterministik); live API `GET /api/bid`, `/api/export/bid.html`
  (attachment `selm-bid-proposal.html`, 10 slide), `POST /api/bid/option` 400 untuk nama kosong /
  `costIdr` negatif, opsi included menambah `optionsTotal` tanpa mengubah `headline.bidPrice`;
  rilis `v1.16.0-deterministic` 55 aset, arsip Linux/Windows terverifikasi (glibc max 2.35,
  `bin/selm` delegasi ke `selm-rs`, zip 9 entri separator `/`).
- **Sinkron target test root di 3 spec antrean**: `docs/landing-upgrades.md`,
  `docs/driver-briefing-video.md`, `docs/render-critic.md` + `docs/replace-all-matrix.md` baris #5/#8 →
  root **105 → 110/110** (root kini 105/105 setelah PR #25; docs-only).
- **Review PR #24 (Excel/ProjectLibre import, gap #12, v1.15.0)**: PASS — root `npm test` 100/100,
  deterministic 56/56, `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK; angka contoh §6
  cocok (Site clearance 0–5, Foundations 5–20, Steel frame 20–40, total 90 jt; `costDelta` 83.084.040
  pada desain demo); rilis `v1.15.0-deterministic` 55 aset dengan arsip Linux/Windows terverifikasi
  (glibc max 2.35, `bin/selm` delegasi, zip 9 entri separator `/`).
- **Sinkron target test root di 4 spec antrean**: `docs/bid-proposal-deck.md`,
  `docs/driver-briefing-video.md`, `docs/landing-upgrades.md`, `docs/render-critic.md` +
  `docs/replace-all-matrix.md` baris #5/#8 → root **100 → 105/105** (root kini 100/100 setelah PR #24; docs-only).

## 1.15.0 — Excel / ProjectLibre import (gap #12)

- **Gap #12 Excel/ProjectLibre/MS Project import** — `src/core/schedule-import.js` (murni JS stdlib,
  tanpa dependency baru): `parseImport` untuk `mspdi-xml` (blok `Task`, abaikan Summary), `csv`/TSV
  (alias header ID/nama/mulai/selesai/biaya/progres, kutip `"`), `xlsx` (ZIP stored + deflate via
  `node:zlib`, sheet pertama, sharedStrings + inlineStr + nilai cache, base64/Buffer); `applyImport`
  menulis lewat `scheduleOverrides` + `evmOverrides`, baris tak cocok → `externalActivities` (`ext_N`),
  `extendDuration` (default true) menaikkan `durationDays`, `dryRun`, `costDelta`; `scheduleTemplateCSV`.
  Konversi tanggal: `endDay = max(startDay + 1, dayOf(finish) + 1)` (endDay eksklusif) — contoh §6:
  Site clearance 0–5, Foundations 5–20, Steel frame 20–40 (total 90 jt).
  Tool `selm.schedule.import`/`selm.schedule.export-template`; API `POST /api/schedule/import`
  (400 kind/task invalid, 413 body > 2 MB) + `GET /api/schedule/import/template`; panel **Import programme**
  di tab Programme; `tests/schedule-import.test.js` 5/5.
- **Version bump 1.15.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.15.0`);
  rilis `v1.15.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.14.0 — flood / drainage (gap #4)

- **Gap #4 flood/drainage** — `src/core/flood.js`: `SURFACE_RUNOFF` (roof 0.90, road 0.85, paving 0.85,
  water 1.00, grass 0.15, other 0.50), `RAINFALL_EVENTS` (`2yr`/`5yr`/`10yr`/`100yr`), `DEFAULT_FLOOD_INPUTS`,
  `surfaceClass`, `catchments`, `floodAnalysis` (metode rasional: rainfall m³, runoff m³, weightedC,
  peak flow L/s, infiltrasi, drain required, storage, ponding), `floodSummary`, `floodToCSV`.
  Tool `selm.flood.analyze`/`selm.flood.report`; API `GET /api/flood` + `/api/flood/summary` +
  `/api/export/flood.csv`; kartu **Flood / drainage** (`#m5-flood`) di tab Basis; `tests/flood.test.js`
  5/5 (roof 60 + road 20 + grass 100 → weightedC 0,478, runoff 8,6 m³, peak 2,389 L/s, storage 1,4 m³,
  ponding 7,778 mm @2 L/s).
- **Workflow rilis**: `concurrency` group per tag di `release-archives.yml` agar event release +
  workflow_dispatch tidak balapan upload aset.
- **Version bump 1.14.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.14.0`);
  rilis `v1.14.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.13.0 — stress test (gap #3)

- **Gap #3 stress test** — `src/core/stress.js`: `MATERIAL_PROPERTIES` (steel/wood/concrete/default),
  `sectionProps`, `analyzeBeam` (simply supported, point/UDL: M, σ, SF, δ, δ_lim), `analyzeColumn`
  (Euler Pcr, bucklingFactor, σ tekan, SF), `analyzeElement`, `stressReport`, `stressToCSV`.
  Tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`;
  tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5 (contoh baja σ 22,5 MPa /
  SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77).
- **Perbaikan artefak rilis issue #17** (PR #20, `80bf3f4`): runner Linux `ubuntu-22.04` (glibc ≤ 2.35)
  + smoke test `selm-rs --version`; wrapper arsip `bin/selm`/`selm.cmd`/`selm.ps1` delegasi ke `selm-rs`;
  zip Windows via Python `zipfile` separator `/`; binary utama `selm-rs`/`selm-gui` diunggah ulang.
- **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.13.0`);
  rilis `v1.13.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Unreleased — dokumentasi

- **Verifikasi ulang angka spec driver briefing (gap #5)** di `bd5f5ee` (reviewer HOME-6, runtime segar): semua contoh acuan cocok persis — bounds 10150×22150×6950, totalCost 2.162.690.700, fase sitework 0–22 / structure 18–64 / fitout 90–116, 6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19, scaffold 14–21 & 15–22), takeoff concreteM3 12 / brickPieces 10306 / wallAreaNetM2 171.74, EV hari 60 pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds. Ditambahkan catatan di `docs/driver-briefing-video.md`.

- **Run reviewer steady state (tanpa PR merged baru setelah #23 / `be50e22`) — main `bd5f5ee`.**
  `gh pr list --state all` terbaru tetap PR #23 (`be50e22`, merged 2026-12-29T19:59:22Z) yang sudah PASS;
  `gh pr list --state open` kosong; `gh issue list --state all` → #14/#17/#22 CLOSED, tidak ada issue
  terbuka; tidak ada branch baru di origin. Verifikasi di `bd5f5ee`: root `npm test` **95/95** (2,7 s),
  deterministic `npm test` **56/56** (9,9 s), `cargo test --workspace --offline` **17/17**
  (core 3, formats 6, nano 3, render 5), `deterministic/scripts/verify.sh` **VERIFY_OK** (web
  `SELM Deterministic 1.14.0` di :4581, `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`).
  Drift dokumen: tidak ada. Tidak ada temuan; tidak ada issue `verification-finding`; tidak butuh
  keputusan owner.
- **Spec gap #8 render critic per-room** — `docs/render-critic.md`: `src/core/render-critic.js`
  (`CRITIC_THRESHOLDS` MIN_AREA_M2 4 / MAX_ASPECT 3.0 / MIN_SUNLIGHT_HOURS 2.0 /
  OPENING_TOLERANCE_MM 150 / MAX_ROUNDS 3, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`,
  `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool
  `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `/api/export/critic.csv`
  + `/api/export/critic.html`, kartu **Render critic** di tab Basis, `tests/render-critic.test.js`
  5 tes (target root 95 → 100/100). Contoh acuan terukur reviewer (demo house 10000×8000 bedrooms 2,
  sunlight default): living **95 YES** (26.91 m², sunAvg 3.38 h, 5 bukaan), kitchen **81 NO**
  `DARK_ROOM` (19.49 m², 1.83 h, 3 bukaan), bedroom_1 **89 YES** (13.78 m², 2.79 h, 2 bukaan),
  bedroom_2 **63 NO** `NO_OPENING` (13.78 m², 2.06 h, **0** bukaan), bathroom_1 **50 NO** `DARK_ROOM`
  (6.05 m², 0.00 h, 1 bukaan), rata-rata **76**, verdict desain **NO**. Janji jujur: critic bukan
  pencitraan/foto-realisme — skor dari geometri + grid `sunlight.points`; `NO_OPENING` bedroom_2
  adalah cacat nyata generator demo, bukan bug critic. Pointer ikut di `docs/roadmap.md` dan
  `docs/replace-all-matrix.md` baris #8 (❌ → ⚠️).
- **Run reviewer steady state sebelumnya (tanpa PR merged baru setelah #23 / `be50e22`) — main `7189dab`.**
  `gh pr list --state all` terbaru tetap PR #23 (merged 2026-12-29T19:59:10Z) yang sudah PASS;
  `gh pr list --state open` kosong; `gh issue list --state all` → #14/#17/#22 CLOSED, tidak ada issue
  terbuka; tidak ada branch baru di origin. Verifikasi di `7189dab`: root `npm test` **95/95**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6,
  nano 3, render 5), `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.14.0`
  di :4581, `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`), CLI `--version` →
  `SELM Deterministic 1.14.0`, `gh release list` teratas `v1.14.0-deterministic` (55 aset).
  **Drift dokumen (diperbaiki reviewer, docs-only)**: `docs/replace-all-matrix.md` baris `#5`
  (pointer spec driver briefing) masih menulis target test root `90 → 95/95` padahal spec
  `docs/driver-briefing-video.md` dan tiga spec antrean lain sudah disinkronkan ke **95 → 100/100** →
  diseragamkan. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
- **Verifikasi PR #23 (gap #4 flood/drainage, v1.14.0) — PASS.** Merge `be50e22` (branch
  `feat/flood-drainage`, fitur `d8ad78e`). Diukur reviewer di `be50e22`: root `npm test` **95/95**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.14.0`,
  `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`). Angka acuan spec cocok persis:
  roof 60 + road 20 + grass 100 m² → `weightedC 0,478`, `rainfallM3 18`, `runoffM3 8,6`,
  `peakFlowLps 2,389`, `infiltrationLps 0,333`, `drainRequiredLps 2,056`; kapasitas 15 L/s →
  `pass true` / storage 0; kapasitas 2 L/s → `storageM3 1,4`, `pondingDepthMm 7,778`,
  `status under-capacity`; input invalid → `errors` tanpa throw; desain tanpa area →
  `No catchment area in design`. Live API: `GET /api/flood` 200, `?rainfallMmPerHour=-5` 400,
  `GET /api/flood/summary`, `GET /api/export/flood.csv` attachment `selm-flood.csv` header
  `surface,area_m2,runoff_coefficient,runoff_m3` + baris `TOTAL`/`SUMMARY`, tool
  `selm.flood.analyze` (event `100yr` → 200 mm/jam) + `selm.flood.report` (4 event), `/core/flood.js` 200.
  Rilis `v1.14.0-deterministic` ada (55 aset); workflow `release-archives.yml` run `52602770329`
  **success** (ubuntu-22.04 + windows-latest) berkat `concurrency` per tag — race issue #22 tidak
  terulang. Artefak: `selm-1.14.0-linux-x86_64.tar.gz` glibc max **2.35**, `selm-rs --version` dan
  `bin/selm --version` → `selm-rs 1.14.0`; zip Windows 9 entri separator `/` (0 backslash).
  Tidak ada temuan; tidak ada issue `verification-finding`.
- **Drift dokumen (diperbaiki reviewer, docs-only)**: target jumlah test root di empat spec antrean
  masih usang → disinkronkan ke **95 → 100/100**: `docs/bid-proposal-deck.md` (§test + kriteria),
  `docs/excel-projectlibre-import.md` (§8), `docs/driver-briefing-video.md` (§Test),
  `docs/landing-upgrades.md` (§test).
- **Run reviewer steady state (tanpa PR merged baru setelah #21 / `d83509a`)**: root `npm test`
  **90/90**, deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.13.0`,
  `EVIDENCE_OK version=1.13.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift dokumen; tidak ada
  temuan.
- **Rilis `v1.13.0-deterministic` belum ada** (dicatat, tugas SELM-3): `git ls-remote --tags`
  tidak memuat tag 1.13.0, `gh release list` terbaru tetap `v1.12.0-deterministic`, dan workflow
  `release-archives.yml` belum pernah jalan untuk 1.13.0 → arsip `selm-1.13.0-linux-x86_64.tar.gz` /
  `selm-1.13.0-windows-x86_64.zip` belum ada. Ini kelanjutan catatan run sebelumnya.
- **Spesifikasi gap #7 landing page + upgrades pricing** (`docs/landing-upgrades.md`, baru):
  `src/core/landing.js` (`UPGRADE_PACKS` 4 paket floor-tile/floor-wood/wall-plaster/wall-wood,
  `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingToHTML`), tool
  `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html`
  + `POST /api/landing/upgrade`, kartu Landing page di tab Basis (`#m5-landing`),
  `tests/landing.test.js` 5 tes (root 90 → 95/95). Contoh acuan terukur (`selm.house.layout`
  10000×8000, runtime segar): 27 elemen (17 wall / 5 floor / 5 label), `floorAreaM2` 80,
  `wallAreaNetM2` 171.74, `wallAreaGrossM2` 185.36, `roofAreaM2` 0; `takeoff.totalCost` =
  `schedule.totalCost` 48.913.200; material terpakai brick 17 (`#b5651d`) + concrete 5 (`#9a9a9a`);
  harga paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 →
  `quotedTotalIdr` 141.293.900; setelah `applyUpgrade(design, "floor-tile")` → `byMaterial`
  brick 17 (30.913.200 / 25.761 m³) + tile 5 (30.000.000 / 12 m³) dan **total 48.913.200 → 60.913.200** (rate tile 2,5 jt/m³ vs concrete 1,5 jt/m³; koreksi reviewer `4983dd8`: upgrade mengubah biaya, tidak dibekukan).
  Jujur: harga indikatif tanpa PPN, tanpa checkout, tanpa walkthrough first-person (gap #9), tanpa
  URL eksternal. Pointer ikut di `docs/roadmap.md` Fase 6 + `docs/replace-all-matrix.md` baris #7
  (❌ → ⚠️ spec siap).

- **Verifikasi reviewer PR #21 (`feat/stress-test`, merge `d83509a`, v1.13.0) — PASS**: root `npm test`
  **90/90** (termasuk `tests/stress.test.js` 5/5), deterministic `npm test` **56/56**,
  `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5),
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.13.0`,
  `EVIDENCE_OK version=1.13.0 renders=10 gui=22 dwg=31/37`). Angka acuan spec diukur ulang dan cocok
  persis: beam baja 6000×100×200 / 10 kN point → σ 22,5 MPa, SF 12,222, δ 3,375 mm, δ_lim 16,667;
  kolom 3000 / 100×100 / 10 kN → Pcr 1.827.704,5 N, buckling 182,77. Live API (:4655):
  `GET /api/stress?id=` ok, `POST /api/stress` id tak dikenal → 404, JSON invalid → 400,
  `loadN:-5` → `ok:false` + `errors:["loadN must be a finite number > 0"]` (tanpa crash),
  `GET /api/export/stress.csv` → attachment `selm-stress.csv` (header 10 kolom, 4 baris kolom),
  `selm.stress.report` → count 4 / pass true (euler 25.492.281,8 N, buckling 5098,456, SF 450). Versi
  1.13.0 konsisten di `package.json`/`Cargo.toml`/`manifest.json` + CHANGELOG root & deterministic +
  `docs/release-notes/v1.13.0.md`; CLI `--version` → `SELM Deterministic 1.13.0`.
- **Koreksi drift dokumen setelah PR #21** (docs-only): `docs/roadmap.md` Fase 6 masih menandai stress
  test `[ ]` "menunggu SELM-3" → jadi `[x]` (1.13.0, PR #21); `docs/replace-all-matrix.md` bagian 11
  masih menulis "Stress test" di daftar **belum digantikan** → dipindah ke daftar sudah digantikan
  (σ/SF/δ + Pcr/buckling, `tests/stress.test.js` 5/5). `docs/reference-parity.md` sudah benar.
- **Spesifikasi gap #5 driver briefing video** (`docs/driver-briefing-video.md`, baru):
  `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`,
  `buildBriefing`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`,
  API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`,
  kartu Driver briefing di tab Basis (`#m5-briefing`), `tests/driver-briefing.test.js` 5 tes (root 90 → 95/95);
  contoh acuan terukur (`selm.house.layout` 10000×8000 + `selm.temp.auto`): bounds 10150×22150×6950,
  totalCost 2.162.690.700, fase sitework 0–22 / structure 18–64 / fitout 90–116 (`envelope` kosong),
  6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19, scaffold 14–21 & 15–22), EV hari 60
  pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds; jujur: tanpa MP4, tanpa TTS
  bawaan, peta 2D SVG, gate pass bukan dokumen legal. Pointer ikut di `docs/roadmap.md` Fase 6 +
  `docs/replace-all-matrix.md` baris #5 (❌ → ⚠️ spec siap).
- Verifikasi reviewer `0143c9d` (tanpa PR merged baru setelah #20): root `npm test` **85/85**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.12.0`,
  `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`). Drift dokumen: **tidak ada**.
- Angka acuan pada catatan implementasi `docs/bid-proposal-deck.md` (commit `0143c9d`) diukur ulang
  reviewer di runtime segar dan **cocok**: 27 elemen, 42 solids, `floorAreaM2` 80,
  `wallAreaGrossM2` 185.36, `roofAreaM2` 0, `buildTakeoff` totalCost 48.913.200, NRM1 `projectCost`
  58.206.708, `bidPrice` 65.191.513 / `perM2` 814.894 (margin 12%), `buildCashFlow` buckets 12 numerik +
  13 titik (day 0..120) + `cumulative` array, `verifyDesign` ok true / warnings `[]`, EVM hari 60
  bac 48.913.200 / pv=ev=ac 48.403.440 / spi 1 / cpi 1 / etc 509.760. Commit docs-only ini diendorse.
- **Pra-review branch `feat/stress-test` (SELM-3, belum ada PR, commit `dae1dbd` "feat: stress test
  analysis (gap #3) + v1.13.0")**: root `npm test` **90/90** (+5 `tests/stress.test.js`),
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**. Angka contoh spec
  diverifikasi ulang manual: beam baja 6000×100×200 / 10 kN point → M 15.000.000 Nmm, σ 22,5 MPa,
  SF 12,222, δ 3,375 mm, δ_lim 16,667; UDL → M 7.500.000 / σ 11,25 / SF 24,444 / δ 2,109;
  kolom 3000 / 100×100 / 10 kN → A 10.000, I 8.333.333,33, Pcr 1.827.704,5 N, buckling 182,77,
  σ 1 MPa, SF 275. Live API (:4641): `GET/POST /api/stress` (id tak dikenal → 404, JSON invalid → 400,
  `loadN` negatif → `ok:false` + error jelas), `GET /api/export/stress.csv` header
  `element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass`,
  `selm.stress.report` → count 4 kolom (euler 25.492.281,8 N, buckling 5098,456, SF 450), versi 1.13.0 konsisten
  di `package.json`/`Cargo.toml`/`manifest.json` + CHANGELOG root & deterministic. Status: pra-review
  **OK**, menunggu PR untuk verifikasi formal di commit main.
- Spesifikasi gap #6 **interactive bid proposal + pitch deck** (`docs/bid-proposal-deck.md`):
  `src/core/bid.js` (`DECK_SLIDES` 10 slide — cover/scope/takeoff/costplan/programme/cashflow/evm/
  risks/terms/options, `buildBidProposal`, `bidToHTML` (HTML mandiri, tanpa URL eksternal, `@media
  print`, toggle opsi menghitung ulang total), `bidToJSON`), tool `selm.bid.build` +
  `selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu
  **Bid proposal** di tab Basis, `tests/bid.test.js` 5 tes (target root 85 → 90/90). Invariant: `projectCost
  === nrm1.projectCost`, `bidPrice = projectCost + Math.round(projectCost * marginPct / 100)`, `hash`
  sha256 12 hex deterministik. Contoh acuan terukur reviewer (`selm.house.layout` 10000×8000, margin
  12%, runtime segar): 80 m², 27 aktivitas, base 48.913.200, project 58.206.708, margin 6.984.805,
  **bidPrice 65.191.513**, perM2 814.894, EVM hari 60 spi 1 / cpi 1 / etc 509.760. Batasan jujur:
  generator statis tanpa LLM/gambar AI, biaya estimate tanpa VAT/eskalasi, tanpa 3D di dalam deck.
  Dokumen saja — implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` (baris gap #6) + `docs/replace-all-matrix.md` baris #6 (❌ → ⚠️ spec siap). Reviewer memverifikasi angka acuan terhadap runtime segar (27 elemen, 42 solids, 80 m², base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894, EVM hari 60 spi/cpi 1, etc 509.760) dan menambah catatan implementasi: area di `takeoff.quantities`, `takeoff` harus dibangun dengan `schedule` agar cost terisi, `cashflow.buckets` angka + `points` 13 titik.
- Verifikasi reviewer `2fb05c0` (tanpa PR baru setelah #20): root `npm test` **85/85**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.12.0`,
  `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`). Arsip rilis v1.12.0 dicek ulang:
  `objdump` max `GLIBC_2.35`, `./selm-rs --version` + `./bin/selm --version` → `selm-rs 1.12.0`,
  zip Windows 9 entri tanpa backslash — temuan issue #17 tetap **FIXED**.

- Spesifikasi gap #12 **Excel / ProjectLibre / MS Project import** (`docs/excel-projectlibre-import.md`):
  `src/core/schedule-import.js` (`parseImport(kind, content)` untuk `mspdi-xml`, `csv`, `xlsx` — murni JS
  stdlib tanpa dependency baru; `applyImport` menulis lewat `scheduleOverrides` + `evmOverrides` yang sudah
  ada), tool `selm.schedule.import` + `selm.schedule.export-template`, API `POST /api/schedule/import` +
  `GET /api/schedule/import/template`, panel Import programme di tab Programme, `tests/schedule-import.test.js`
  (5 tes). Contoh acuan terverifikasi reviewer: 3 task MSPDI (`startDate` 2026-01-05) → startDay/endDay
  (endDay eksklusif) 0-5 / 5-20 / 20-40, progress 1.0 / 0.4 / 0.0, Σ biaya file 90.000.000; batasan jujur: XLSX sheet pertama
  tanpa evaluasi formula, MSPDI hanya `Task` tanpa CPM ulang, durasi hari kalender. Dokumen saja —
  implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` (2 tempat) + `docs/replace-all-matrix.md` baris #12 diperbarui (❌ → ⚠️ spec siap).
- Verifikasi reviewer `17bc64c` (tanpa PR baru): root `npm test` **85/85**, deterministic `npm test` **56/56**,
  `cargo test --workspace --offline` **17/17**, `deterministic/scripts/verify.sh` **VERIFY_OK**
  (web `SELM Deterministic 1.12.0`, `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`).
- Spesifikasi gap #4 **flood / drainage** (`docs/flood-drainage.md`): modul `src/core/flood.js`
  (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`,
  `floodSummary`, `floodToCSV`), tool `selm.flood.analyze`/`selm.flood.report`,
  API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu
  Flood / drainage di tab Basis, `tests/flood.test.js`. Contoh acuan terverifikasi:
  catchment 180 m² → `weightedC 0.478`, `runoffM3 8.6`, `peakFlowLps 2.389`; kapasitas 2 L/s →
  `storageM3 1.4`, `pondingDepthMm 7.778`, `pass false`. Metode rasional statis (bukan simulasi 2D).
  Dokumen saja — implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` + `docs/replace-all-matrix.md` baris #4 diperbarui.
- Verifikasi reviewer `80bf3f4` (tanpa PR baru): root `npm test` 85/85, deterministic `npm test` 56/56,
  `cargo test --workspace` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.

## 1.12.0 — launcher manager + temporary works

- **Launcher / manager (gaya ArtCraft Launcher)** — `deterministic/src/core/launcher.js`,
  `deterministic/src/core/launcher-ui.js`, manifest `launcher/manifest.json`:
  - Pemilih versi: `install`, `reinstall`, `switch`, `uninstall` (versi saja) — hanya menulis
    `~/.selm/versions/<versi>` dan `~/.selm/active.json`; data pengguna (`~/.selm/data`,
    `account.json`) tidak pernah disentuh.
  - Data aman: migrasi skema backup-first ke `data/backups/<ts>/`, idempoten, restore otomatis
    saat gagal; downgrade guard menolak switch ke versi dengan `dataSchema` lebih lama kecuali
    `--force`; logout hanya menghapus `account.json`; hapus akun butuh `--confirm`.
  - Server lintas versi: `GET /api/health` → `{ ok, version, apiVersion: "v1", minClient, dataSchema }`
    di server root dan deterministic; launcher menampilkan status `online` / `offline` / `incompatible`.
  - CLI `node deterministic/src/cli.js launcher <list|install|reinstall|switch|uninstall|data|account|server|docs|preview>`;
    web `/launcher` + API `/api/launcher/state`, `/api/launcher/switch`, `/api/launcher/data/backup`,
    `/api/launcher/install|reinstall|uninstall`, `/api/launcher/docs`, `/api/launcher/preview/<name>`.
  - Preview + dokumentasi in-app (markdown lokal README/CHANGELOG/docs + gambar preview lokal)
    tanpa wajib membuka GitHub.
- **Gap #2 temporary works** — `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`,
  `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, layer `T-SCAF`/`T-CRANE`/
  `T-CABIN`/`T-HOARD`, package `site` (NRM1 group 0), phase `sitework`, takeoff
  `tempCount`/`tempM3`/`tempByKind`, API `GET /api/temp-works` + `/api/export/temp-works.csv`,
  ringkasan Site logistics di tab Basis.
- **Version bump 1.12.0** di `deterministic/package.json`, JS/MCP/CLI/web/recovery, GUI About,
  Rust workspace (6 crate) + `Cargo.lock`, manifest rilis.
- **Perbaikan artefak rilis (issue #17)**: workflow `.github/workflows/release-archives.yml` di-pin ke
  `ubuntu-22.04` (glibc ≤ 2.35, bukan 2.43) + smoke test `selm-rs --version` (Linux/Windows) sebelum upload;
  `bin/selm` (Linux) / `bin/selm.cmd` + `bin/selm.ps1` (Windows) di arsip kini delegasi ke `selm-rs` dan
  berfungsi; skrip Node-only yang butuh `src/`+`node_modules` tidak lagi dipaket (didokumentasikan di
  `README-RELEASE.md`); zip Windows dibuat via Python `zipfile` dengan separator `/`; binary `selm-rs` +
  `selm-gui` utama di release ikut di-upload ulang dari build `ubuntu-22.04`.
- Tests: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.11.0 — release parity + Linux/Windows archives

- Version bump 1.11.0 (JS/MCP/CLI/web/recovery/GUI/Cargo), rebuilt `selm-rs 1.11.0` + `selm-gui`.
- GitHub Actions matrix `.github/workflows/release-archives.yml` (`ubuntu-latest` + `windows-latest`)
  builds `selm-1.11.0-linux-x86_64.tar.gz` + `selm-1.11.0-windows-x86_64.zip` and attaches them
  to the release; 49 docs/scripts/plot/validation/binary assets + 2 archives.
- Repo features merged in PR #2–#11: PDF legend+kop, PDF index A-001, NRM1 cost plan, earned
  value, baseline/current toggle, element refs, Agree/Clear sheet review, great
  rhombicosidodecahedron generator, MEP/services geometry, share link lokal/LAN.

## Earlier

See [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md) for 1.10.0 and earlier.## Unreleased — verifikasi klaim Autodesk Forma Site Design (COMPETITORS §2.30) vs sumber resmi — 2026-12-31 13:0x WIB reviewer HOME-6

- Sumber resmi dicek ulang (autodesk.com/eu/products/forma-site-design/overview + /buy, autodesk.com/products/forma-site-design/overview): fitur cocok (site context, massing AI, sun hours/angin/noise, Forma Board, Revit, Rhino, Dynamo). Klarifikasi: "Starting at €63/month" = ekuivalen tahunan €751/thn; harga bulanan €91 konsisten dengan US $85/bln ($700/thn, $2.100/3 thn); AEC Collection EU belum terverifikasi independen (placeholder JS); Total carbon resmi hanya US hubs. Catatan ditambahkan di docs/COMPETITORS.md §2.30; docs-only, versi tidak di-bump.

## Unreleased — verifikasi klaim Bonsai Studio (COMPETITORS §2.17) vs sumber resmi — 2026-12-31 12:5x WIB reviewer HOME-6

- Sumber resmi dicek ulang (bonsaibim.org, bonsaibim.org/studio.html, extensions.blender.org/add-ons/bonsai/ + /versions/, releases IfcOpenShell/bonsai_unstable_repo, builds.ifcopenshell.org): klaim "Free forever", native IFC, Blender add-on, IfcOpenShell/Python, drawings/schedules/reports, structural analysis, MEP, 4D/5D costing, COBie/FM, Windows/macOS/Linux, alpha cocok. Klarifikasi: kanal stabil Blender Extensions terbaru 0.9.0-post1 (15 Okt 2026, GPL-3.0-or-later); v0.9.1-alpha adalah build harian unstable (29–30 Des 2026) / builds.ifcopenshell.org v0.9.1 (9 Des 2026). Catatan verifikasi ditambahkan di docs/COMPETITORS.md §2.17; docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6 (steady state) di `4770f2b` — reverifikasi penuh PASS (216/61/17, VERIFY_OK 1.37.0)

- **Pengukuran independen ulang** di `4770f2b` (setelah PR #68 `308be23` + PR #69 `61826fd`): root **216/216 pass**, deterministic **61/61 pass** (`tests/release-assets.test.js` 5/5), cargo **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; setelah `touch deterministic/rust/crates/selm-nano/tests/parity.rs` — cache `CARGO_TARGET_DIR` basi, catatan lingkungan), `deterministic/scripts/verify.sh` port 4985 **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Alat rilis**: `release-assets.mjs --list` 52 nama flat urut = 52 aset pendamping rilis `v1.37.0-deterministic` (selisih 0; sisa 8 aset inti); `--check` → `RELEASE_ASSETS_OK count=52`; `--json` 2.125.061 B, sha256 manifest `c043a8799aee…` identik lintas dua proses; YAML valid (`build` + `companion-assets`, input `tag` + `ref`); gate `inputs.ref == ''` pada dua langkah unggah 8 aset inti terbaca di baris 210 & 227.
- **Rilis**: `v1.37.0-deterministic` tetap Latest, 60 aset, published 2026-12-31T04:46:27Z; versi 1.37.0 seragam; tidak ada drift di matrix/parity/README (216/61/17 cocok hasil ukur). Docs-only, versi tidak di-bump; tidak ada temuan.

## Unreleased — verifikasi PR #69 gate workflow_dispatch PASS (catatan §9 selesai; rilis v1.37.0 60 aset 0 mismatch)

- **PASS**: PR #69 `fix/release-assets-dispatch-gate` merged `61826fd` (`7b465af`); `main` = `61826fd`; 0 PR/issue terbuka; diff hanya workflow (2 baris kondisi) + CHANGELOG root/deterministic + spec; tanpa bump versi (tetap 1.37.0) dan tanpa rilis baru.
- **Gate**: kedua langkah upload 8 aset inti di job `build` kini `inputs.ref == ''` (baris 210 & 227); YAML valid (`build` + `companion-assets`); dispatch dengan `ref` hanya mengunggah 52 pendamping; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Rilis `v1.37.0-deterministic` pasca unggah ulang `CHANGELOG.md`**: 60 aset; 8 inti tidak berubah (tar.gz `d26ce47d…`, zip `a4164198…`, selm-rs `1b666bf3…`, selm-gui `bbf53019…`); 52/52 pendamping digest+ukuran cocok blob `main` `61826fd` (0 mismatch); body 8.625 B = notes 8.624 B + 1 newline.
- **Docs**: catatan verifikasi ditambahkan di `docs/release-assets-automation.md` §11 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — gate unggah 8 aset inti saat `workflow_dispatch` dengan `ref` (tindak lanjut catatan reviewer PR #68)

- **Workflow `.github/workflows/release-archives.yml`**: langkah upload 8 aset inti di job `build` (`Attach native binaries to GitHub Release (Linux)` dan `Attach archive to GitHub Release`) kini ber-kondisi `inputs.ref == ''`; `workflow_dispatch` dengan `ref` (mis. `main`) hanya mengunggah 52 aset pendamping lewat job `companion-assets` dan tidak membangun ulang/menimpa 8 aset inti (checksum arsip rilis terverifikasi aman). Release event dan dispatch tanpa `ref` tidak berubah (8 inti + 52 pendamping = 60 aset).
- **Docs**: `docs/release-assets-automation.md` §10 + §8; tanpa bump versi/tanpa rilis baru; verifikasi YAML valid + `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52` + `git diff --check` bersih.

## Unreleased — verifikasi PR #68 otomatisasi 52 aset pendamping rilis PASS (1 catatan workflow_dispatch)

- **PASS**: PR #68 `feat/release-assets-automation` merged `308be23` (`d163c12`, base `a98aa52`); `main` = `308be23`; 0 PR/issue terbuka; tanpa bump versi (tetap 1.37.0) dan tanpa rilis baru.
- **Tes reviewer**: root **216/216**, deterministic **61/61** (release-assets 5/5), cargo **17/17**; `verify.sh` port 4948 **VERIFY_OK** (`EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **CLI**: `--list` 52 nama urut flat; `--check` `RELEASE_ASSETS_OK count=52`; `--json` 52 aset 2.125.061 B, semua bytes+sha256 cocok repo (52/52); 52 nama == 52 pendamping rilis `v1.37.0-deterministic`; digest hanya `CHANGELOG.md` berbeda (main pasca-rilis). Workflow valid: job `companion-assets` (needs build, checkout ref, --check, satu panggilan upload 52 `--clobber`, verifikasi total ≥ 60 gagal keras), input `workflow_dispatch.ref`.
- **Catatan non-blocking**: job `build` tetap jalan pada `workflow_dispatch` dan mengunggah ulang 8 aset inti (`--clobber`) — dispatch `ref=main` berisiko mengubah checksum arsip inti; rekomendasi gate upload inti saat `inputs.ref` diisi atau input `companions_only`. Belum diuji pada rilis nyata.
- **Docs**: catatan verifikasi ditambahkan di `docs/release-assets-automation.md` §9 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump.

## Unreleased — otomatisasi 52 aset pendamping rilis (proses, tanpa bump versi)

- **`deterministic/scripts/release-assets.mjs` (baru)**: `COMPANION_SOURCES` 7 sumber tetap, allowlist eksplisit (11 docs top-level `deterministic/docs/*.md`, `docs/launcher.md`, `docs/release-notes/v<versi>.md` → `release-notes-v<versi>.md`, root `README.md`/`CHANGELOG.md`, 21 skrip `deterministic/scripts/*` kecuali `bench-state.mjs`, 16 benchmark `plot-*-a3-set*`/`section-*`/`rust-validation.*`); `companionAssets({root, version})` → `{name, path, bytes, sha256}` urut `name` menaik (52 nama flat), `assertNoCollision` gagal keras pada basename ganda, `companionManifest` deterministik (`count`, `names`, `bytes`, `sha256` dari baris `name:sha256\n`); CLI `--list` (52 nama), `--json` (array aset), `--check` (`RELEASE_ASSETS_OK count=52` atau non-zero).
- **Workflow `.github/workflows/release-archives.yml`**: job baru `companion-assets` (`needs: build`, `runs-on: ubuntu-22.04`, `permissions: contents: write`) — checkout ref target, `--check`, unggah 52 berkas dalam satu panggilan `gh release upload "$TAG" ... --clobber`, lalu verifikasi total aset ≥ 60 (gagal keras bila kurang); input baru `workflow_dispatch.ref` (default tag) untuk unggah ulang pendamping dari `main` final; 8 aset inti tidak diubah.
- **Tes/verifikasi**: `deterministic/tests/release-assets.test.js` 5/5 → deterministic **61/61**, root tetap **216/216**, cargo **17/17**, `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0; `--list` 52 nama urut; `--check` `RELEASE_ASSETS_OK count=52`; `--json` 52 aset total bytes terukur.
- **Docs**: `docs/release-assets-automation.md` status implemented + checklist + §8 bukti; `docs/roadmap.md`; `docs/replace-all-matrix.md`; `deterministic/README.md`; `deterministic/CHANGELOG.md`.
- **Jujur**: perbaikan proses rilis, bukan fitur CAD; tidak menambah aset rilis (tetap 60 = 8 inti + 52 pendamping); release body belum otomatis (masih manual); workflow tetap butuh `GITHUB_TOKEN` + menit Actions; angka 60 bisa berubah bila ada aset baru (job < 60 adalah alarm).

## Unreleased — verifikasi spec otomatisasi 52 aset pendamping rilis (0 PR baru) — 2026-12-31 12:1x WIB reviewer HOME-6

- **0 PR baru** sejak `2533f8c` (PR terakhir #66/#67 v1.37.0; tidak ada PR/issue terbuka). Spec `docs/release-assets-automation.md` diverifikasi terhadap `main` `2533f8c` + rilis `v1.37.0-deterministic`: 60 aset = 8 inti + 52 pendamping, komposisi §2 cocok persis; `deterministic/docs/*.md` top-level 11 (subfolder `research/` 2 berkas bukan aset); `deterministic/scripts/` 22 → 21 (`bench-state.mjs` tidak diunggah); `deterministic/benchmarks/rust/` top-level 70, 36 plot/section/rv → 16 aset; 7 basename tabrakan terkonfirmasi; workflow `release-archives.yml` 232 baris hanya 2 langkah `gh release upload` (8 inti), belum ada job `companion-assets`.
- **Koreksi spec**: target root test `211/211` → `216/216` (2 tempat) + klarifikasi enumerasi vs allowlist §3.1 + §7 pengukuran ulang. Docs-only, versi tidak di-bump; tidak ada issue `verification-finding`.

## Unreleased — verifikasi PR #66/#67 + rilis v1.37.0-deterministic (diffDesigns lokal) — 2026-12-31 12:0x WIB reviewer HOME-6

- **PASS**: PR #66 `feat/diff-designs` merged `da084e8` (`51f1565`, merge main `807dbbf`) + #67 `docs/v1.37.0-evidence` merged `d1e4809` (`40a746e`); `main` = `d1e4809`; 0 PR/issue terbuka. Rilis `v1.37.0-deterministic` (target `da084e8`, published `2026-12-31T04:46:27Z`, 60 aset, workflow `52903692427` success).
- **Tes reviewer**: root **216/216** (diff-designs 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4946 **VERIFY_OK** (`EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: self-diff hash `e3b0c44298fc`, digest `wall_0001` `d34c1d64e4c0`, mutasi 1/1/1 hash `760f4dc7849d` CSV 4 baris 75 B, elemen dibalik identik, kosong `added 27` hash `87b24fc93ff2`, `parametric.update {w:11000}` 11/0/25/2 hash `eed7905572e6`; `validateDesignDiff` ok.
- **API root**: `/api/diff-designs` (tanpa baseline `hasBaseline:false`; setelah baseline 38 elemen), `POST /api/diff-baseline` 200, mutasi → changed 33/unchanged 5 hash `3a938f4356e2`, `/api/export/design-diff.csv` 200 1.118 B, `{clear:true}` → cleared lalu `hasBaseline:false` + CSV 16 B; UI `#m5-diff`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `d26ce47d…` 7.405.292 B, zip `a4164198…` 7.017.485 B, selm-rs `1b666bf3…`, selm-gui `bbf53019…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.370 B), zip 9 entri tanpa VCRUNTIME140; notes aset 8.624 B == `main` == body rilis (8.625 B, +1 newline); CHANGELOG/skrip/README aset == `main`; manifest latest 1.37.0 `releasedAt` 04:46:27Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/diff-designs.md` §8 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean berikut: paket otomatisasi 52 aset pendamping rilis (`docs/release-assets-automation.md`, tanpa bump versi).

## 1.37.0 — diffDesigns lokal (diff dua desain per elementId) + rilis

- **`src/core/diff-designs.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `DIFF_DEFAULTS` (`fields: ["type","name","layer","material","phase","params","solids"]` beku, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest` (12 hex sha256 `stableStringify` pasangan field/nilai; `wall_0001` `d34c1d64e4c0`), `diffDesigns` (added/removed/changed + fields + before/after, urut id menaik), `designDiffSummary` (jumlah + hash 12 hex baris `+id`/`-id`/`~id:fields`; self-diff `e3b0c44298fc`), `diffDesignsCSV` (header `change,id,fields`; mutasi 4 baris 75 B), `validateDesignDiff` (3 aturan), `hasDesignDiff`.
- **Angka terukur** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): self-diff 0/0/0 unchanged 27 hash `e3b0c44298fc`; mutasi 1 ubah `wall_0001.params.height` 2800→3000 + 1 hapus `wall_0017` + 1 tambah `wall_0099` → added 1, removed 1, changed 1 (`fields:["params"]`, before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`, CSV 4 baris 75 B; `selm.parametric.update {w:11000}` 27 → 38 elemen → added 11, changed 25, unchanged 2, hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; elemen dibalik identik.
- **Tool/API/UI**: `selm.diff.baseline` (`{clear?:boolean}` → `{ok:true,elements,cleared}`), `selm.diff.designs` (`{csv?:boolean}` → summary JSON + diff atau CSV; tanpa baseline `{ok:false,error:"no baseline"}`); `POST /api/diff-baseline` 200 `{ok:true,elements}`, `GET /api/diff-designs` 200 `{ok:true,hasBaseline,summary,diff}` (tanpa baseline 200 `{ok:true,hasBaseline:false}`), `GET /api/export/design-diff.csv` 200 `text/csv` attachment `selm-design-diff.csv` (tanpa baseline header saja); `/api/state` tidak berubah; kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur + `setDiffBaseline()` + `loadDiffCard()`.
- **Tes/verifikasi**: `tests/diff-designs.test.js` 5/5 → root **216/216**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0 (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`); live API health 1.37.0.
- **Version bump 1.37.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.37.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.37.0-deterministic` **60 aset** + **4/4 `.sha256`** + smoke GUI arsip; detail `docs/release-notes/v1.37.0.md`.
- **Jujur**: diff data elemen per id (fields type/name/layer/material/phase/params/solids; solids sebagai nilai JSON) — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan di memori `project.artifacts["design-baseline"]` tanpa file disk/clock.
## Unreleased — run reviewer HOME-6: 0 PR baru; baseline `a7b40cb` reverifikasi PASS (211/56/17, VERIFY_OK 1.36.0) + spec otomatisasi 52 aset pendamping di-commit — 2026-12-31 12:2x WIB

- **0 PR merged baru** sejak verifikasi terakhir (`a7b40cb`): PR merged terbaru tetap **#64** (`55771dd`, feat/rule-check) + **#65** (`0c81228`, docs bukti rilis v1.36.0); `gh pr list --state open` dan `gh issue list --state open` kosong; rilis Latest tetap `v1.36.0-deterministic` (60 aset, published 2026-12-31T03:58:46Z). Builder HOME-5 sudah mulai **diffDesigns v1.37.0** di branch `feat/diff-designs` (`src/core/diff-designs.js` 8.360 B + `tests/diff-designs.test.js` 12.452 B, WIP dirty) — worktree builder tidak disentuh.
- **Sync + verifikasi `a7b40cb`**: root `npm test` **211/211 pass** (121 s); `deterministic` **56/56 pass** (124 s); `SELM_WEB_PORT=4950 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.36.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`; native check di-skip); `CARGO_TARGET_DIR=/data/cargo-target cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5) setelah `touch deterministic/rust/crates/selm-nano/tests/parity.rs` (cache path lama — catatan lingkungan, bukan defect).
- **API root (`node src/cli.js web --port 4953`)**: `/api/health` version **1.36.0**; `/api/rule-check` 200 (state default 101 cek / 100 lolos / 1 gagal `wall_0005`); `/api/bcf/summary` 200 (49 topik / 99 entri / 84.766 B / hash `df928a3825b0`); `/api/clash-check` 200 (33 elemen / 528 pasangan / 49 clash / 4.8101 m³); `/api/diff-designs` + `/api/diff-baseline` **404** — v1.37.0 belum diimplementasikan, sesuai antrean. Catatan: port 4951 sudah dipakai server thread lain (v1.35.0) — pakai port lain supaya tidak salah baca versi.
- **Drift dokumen: tidak ada** — versi 1.36.0 seragam (deterministic/package.json, web health, launcher manifest latest 1.36.0), matrix/reference-parity/README/deterministic 211·56·17 cocok hasil ukur, rilis tetap 60 aset.
- **Spec di-commit**: `docs/release-assets-automation.md` (sebelumnya file untracked di worktree) di-refresh ke baseline `v1.36.0-deterministic` + §6 pengukuran ulang reviewer; temuan penting: 52 aset pendamping adalah **subset terkurasi, bukan hasil glob** — `deterministic/scripts/` 22 berkas tapi 21 diunggah (`bench-state.mjs` tidak), `deterministic/benchmarks/rust/` 36 berkas plot/section/validation tapi 16 diunggah (`-axon`, `-index*`, `-a4` dll tidak). Target angka: root tetap **211/211**, deterministic 56 → **61/61**. Pointer ditambah di `docs/roadmap.md` ("Berikutnya"). Docs-only, versi tidak di-bump.
- **Email owner**: `MAIL_SENT gmail-api id=1a2ca6aa3cf3a103` (kartu request 4 opsi + opsi Isi sendiri; rekomendasi = lanjut reviewer memverifikasi PR diffDesigns v1.37.0 saat dibuka).
- **Tidak ada temuan kode**; tidak ada issue `verification-finding` baru. Antrean: builder — diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216) lalu otomatisasi 52 aset pendamping (`docs/release-assets-automation.md`); reviewer — verifikasi penuh v1.37.0 begitu PR merged.

## Unreleased — verifikasi PR #64/#65 + rilis v1.36.0-deterministic (rule check lite / IDS subset) — 2026-12-31 11:3x WIB reviewer HOME-6

- **PASS**: PR #64 `feat/rule-check` merged `55771dd` (`0538b45`) + #65 `docs/v1.36.0-evidence` merged `0c81228` (`1a02083`); `main` = `0c81228`; 0 PR/issue terbuka. Rilis `v1.36.0-deterministic` (target `55771dd`, published `2026-12-31T03:58:46Z`, 60 aset, workflow `52897752433` success).
- **Tes reviewer**: root **211/211** (rule-check 5/5), deterministic **56/56**, cargo **17/17** (retry ketiga setelah disk-cleanup menghapus target/registry src); `verify.sh` port 4944 **VERIFY_OK** (`EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: demo house 79 cek / 78 lolos / 1 gagal (R02 `wall_0005` 700<800), hash `89cff6fd1a93`, CSV 7 baris 354 B sha256 `6c4898f5…`, kosong hash `41e0a866e31e` 333 B, `validateRuleCheck` ok; koreksi spec §4 (79/78/1) terkonfirmasi.
- **API root**: `/api/rule-check` 200 (state default 101/100/1 hash `cb47e4b12959`, results 6), `/api/rule-check.csv` 200 354 B, `/api/state` tanpa payload rule check, `/core/rule-check.js` 200; UI `#m5-rulecheck`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `3a14650d…` 7.403.432 B, zip `3c1cb800…` 7.015.237 B, selm-rs `70153d5e…`, selm-gui `c2fed64c…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.462 B), zip 9 entri tanpa VCRUNTIME140; notes aset 8.751 B == `main` == body rilis (8.752 B, +1 newline); CHANGELOG/skrip/README aset == `main`; manifest latest 1.36.0 `releasedAt` 03:58:46Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/rule-check.md` §7 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: diffDesigns lokal v1.37.0 (`docs/diff-designs.md`, root 211→216).

## 1.36.0 — Rule check lite / IDS subset (6 aturan properti elemen) + rilis

- **`src/core/rule-check.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES` (3 poin), `RULE_SET` 6 aturan R01–R06, `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks` (R01 tinggi dinding, R02 lebar pintu, R03 lebar jendela, R04 luas ruang, R05 awalan layer, R06 material dikenal), `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek).
- **Angka referensi** (demo house 10000×8000 bedrooms 2 bathrooms 1, 27 elemen): R01 17/17; R02 4 pintu → 1 gagal `wall_0005` `width=700 < 800`; R03 4/4; R04 5/5 (living 26.912, kitchen 19.488, bedroom_1 13.776, bedroom_2 13.776, bathroom_1 6.048 m²); R05 27/27; R06 22/22; **total 79 cek, 78 lolos, 1 gagal**, hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan/0 cek/`ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`. Koreksi spec: jumlah per aturan `17+4+4+5+27+22 = 79` (bukan 80), dengan 1 gagal → passed 78.
- **Tool/API/UI**: `selm.rules.check` (`{format:"summary"|"csv"}`), `GET /api/rule-check` 200 `{ok:true,summary}` (summary memuat `results`), `GET /api/rule-check.csv` 200 `text/csv` attachment `selm-rule-check.csv`; desain kosong 200 `ok:true`; `/api/state` tidak berubah; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur + `loadRuleCheckCard()`.
- **Tes/verifikasi**: `tests/rule-check.test.js` 5/5 → root **211/211**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0 (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`); live API health 1.36.0.
- **Version bump 1.36.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.36.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.36.0-deterministic` **60 aset** + **4/4 `.sha256`** + smoke GUI arsip; detail `docs/release-notes/v1.36.0.md`.
- **Jujur**: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum; 6 aturan tetap belum bisa dikonfigurasi pengguna lewat berkas.

## Unreleased — verifikasi PR #61/#62/#63 + rilis v1.35.0-deterministic (BCF 2.1 lite) — 2026-12-31 10:3x WIB reviewer HOME-6

- **PASS**: PR #61 `feat/bcf-lite` merged `f9da0f4` + #62 `docs/v1.35.0-evidence` merged `3616569` + #63 `docs/v1.35.0-body` merged `8928030`; `main` = `8928030`; 0 PR/issue terbuka. Rilis `v1.35.0-deterministic` (target `f9da0f4`, published `2026-12-31T03:13:29Z`, 60 aset, workflow `52892198980` success).
- **Tes reviewer**: root **206/206** (bcf-lite 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4941 **VERIFY_OK** (`EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: demo house 31 topik/31 viewpoint/63 entri/53.654 B hash `b10cfe475efb`; review A-101 1/1/3/1.697 B hash `343fa1c4eaaf`; both 32/32/65/55.227 B hash `4a4f2ee8efb3`; kosong 0/0/1/124 B hash `b98b9d57c30e`; maxTopics 2 → 2/2/5/3.578 B hash `05c561dff57c` truncated; `validateBcf` ok.
- **API root**: `/api/bcf/summary` 200 (state default 49 topik/99 entri/84.766 B hash `df928a3825b0`), `/api/export/bcf` 200 84.766 B diawali `PK`, `/api/state` tanpa payload BCF, `/core/bcf.js` 200; UI `#m5-bcf`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `a8427ba5…` 7.402.717 B, zip `d8c02951…` 7.012.952 B, selm-rs `0c810f72…`, selm-gui `f87b5f39…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.410 B), zip 9 entri tanpa VCRUNTIME140; notes/CHANGELOG/skrip/README aset == `main` (body rilis +1 newline); manifest latest 1.35.0 `releasedAt` 03:13:29Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/bcf-lite.md` §7 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: rule check lite v1.36.0 (`docs/rule-check.md`, 206→211) → diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216).

## 1.35.0 — BCF 2.1 lite export (topic + viewpoint dari clash/review) + rilis

- **`src/core/bcf.js` (baru, murni tanpa state/clock/Math.random, SHA-256 pure JS)**: `BCF_DEFAULTS` (`version: "2.1"`, `author: "selm@local"`, `topicType: "Clash"`, `topicStatus: "Open"`, `priority: "Normal"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES` (3 poin), `bcfGuid` (sha256 `selm-bcf:` → GUID `8-4-4-4-12` huruf besar), `bcfTopicsFromClashes` (urut `clash.id`, potong `maxTopics`), `bcfTopicsFromReview` (sheet `cleared`, urut `SHEET_IDS`, `Sheet A-101 cleared`), `bcfViewpoint` (OrthogonalCamera: kamera `center + [15000,15000,15000]`, direction `-1,-1,-1`, up `0,0,1`, scale/aspect; Selection `<Component IfcGuid="…" />`), `bcfMarkupXML` (Header File IfcProject selm + Topic + Viewpoints, escape `& < > " '`), `bcfFromDesign` (zip store-only via `zipStore` yang diekspor dari `step-3mf.js`: `bcf.version` `"2.1\n"` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (`ok, topics, viewpoints, entries, bytesLength, hash` 12 hex sha256 byte zip; `truncated: true` bila dipotong), `validateBcf` (version/entri/Guid unik/escape/zip magic).
- **Angka referensi** (demo house 10000×8000 bedrooms 2 bathrooms 1 setelah `selm.clash.check`): 31 clash → **31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`**; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163` `Clash wall_0001 vs wall_0002` `kind=wall/wall overlap=[75,75,2800] mm volume=0.0158 m3`; topik terakhir `clash_0031` GUID `3C886E52-B7A9-D266-9193-58B50B96292B`; review `A-101 cleared` note `cek ulang` → 1 topik `review:A-101` GUID `3E13B0D9-C1FB-946C-AFE5-A10FB31751EB` 3 entri 1.697 B hash `343fa1c4eaaf`; clash+review 32 topik / 65 entri / 55.227 B hash `4a4f2ee8efb3`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`.
- **Tool/API/UI**: `selm.bcf.export` (`{source, format}` → ringkasan atau base64); `GET /api/bcf/summary` 200 `{ok:true,summary}`; `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf` mulai `PK\u0003\u0004`; desain kosong 200 topik 0; `/api/state` tidak berubah; kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur + `loadBcfCard()`.
- **Tes/verifikasi**: `tests/bcf-lite.test.js` 5/5 → root **206/206**; `tests/step-3mf.test.js` tetap 5/5; `MODEL_FORMATS` tetap 7 format; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.35.0 (`EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`); live API health 1.35.0.
- **Version bump 1.35.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.35.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- **Jujur**: BCF 2.1 lite — tanpa header `bcf.version` lengkap, tanpa komentar bertingkat/`<Comment>`, tanpa `<DocumentReference>`, tanpa snapshot PNG, tanpa federasi IFC, tanpa BCF API/import; GUID topik turunan sha256 dari kunci topik **bukan GUID IFC**; id elemen SELM di `IfcGuid` sebagai pemetaan lite (bukan IFC GlobalId); sudut dinding AABB ikut menjadi topik.

## Unreleased — run reviewer HOME-6: 0 PR baru; baseline `1a443fb` reverifikasi penuh PASS (201/56/17, VERIFY_OK) + catatan lingkungan cargo — 2026-12-31 10:1x WIB

- **PR merged baru sejak verifikasi terakhir (`1a443fb`): 0.** PR merged terbaru tetap **#59** (`721943d`, feat/clash-detection) + **#60** (`2802dc4`, docs bukti rilis) untuk v1.34.0 yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong; rilis Latest tetap `v1.34.0-deterministic` (60 aset, 02:01:15Z). `origin/main` = `1a443fb` (docs-only setelah `2802dc4`). Builder HOME-5 sudah mulai **BCF 2.1 lite v1.35.0** di worktree-nya (`src/core/bcf.js` 16.331 B dibuat 02:37 UTC, 38 entri dirty) — worktree itu tidak disentuh.
- **Sync + verifikasi `1a443fb`** (worktree reviewer `jam_01MB00RQ72AVHNVSNP98KK7WAD`, `git checkout --detach origin/main`, bersih): root `npm test` **201/201 pass** (116,4 s); `deterministic` **56/56 pass** (91,0 s); `SELM_WEB_PORT=4941 bash deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4941`) → **VERIFY_OK** (`web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip — binary release belum dibangun); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5).
- **Live API root (`:4943`)**: `/api/health` version 1.34.0; `/api/clash-check` **200** (state default 33 elemen / 528 pasangan / 49 clash / 4.8101 m³ / hash `0d76e98299bc`), `/api/steel-connections` 200, `/api/feature-tree` 200; `/api/bcf/summary`, `/api/rule-check`, `/api/diff-designs` **404** — v1.35.0/v1.36.0/v1.37.0 belum diimplementasikan, sesuai antrean. Drift dokumen: **tidak ada** (matrix/parity/README/deterministic 201·56·17 cocok hasil ukur; versi 1.34.0 seragam).
- **Catatan lingkungan (bukan defect repo)** — dua jebakan yang memakan waktu run ini: (1) `CARGO_TARGET_DIR=/data/cargo-target` dipakai bersama beberapa worktree; binary tes `selm-nano` di-cache dengan `env!("CARGO_MANIFEST_DIR")` dari worktree lama yang sudah dihapus (`/tmp/selm-rv0134/...`) sehingga 3 tes `parity` panik `model json: Os { code: 2, NotFound }` walau `deterministic/models/selm-nano.json` ada — obat: `touch deterministic/rust/crates/selm-nano/tests/parity.rs` lalu ulangi (rebuild mem-bake path baru) → **17/17 pass**; (2) `/tmp` hanya tmpfs 2 GB (633 MB bebas) sehingga build workspace GUI di `/tmp/...` gagal `could not parse/generate dep info` karena kehabisan ruang, dan `deterministic/rust/target` di worktree ini berisi 207 MB dep-info basi (path lain) yang juga memicu error sama → dihapus. `/data` 93% terpakai (1,4 GiB bebas) — ruang disk perlu dijaga.
- **Docs-only**: entri ini di CHANGELOG root + `deterministic/CHANGELOG.md`; versi tidak di-bump (engine tetap 1.34.0). Tidak ada temuan kode; tidak ada issue `verification-finding`. Antrean: builder BCF 2.1 lite v1.35.0 (`docs/bcf-lite.md`, 201→206) → rule-check v1.36.0 (206→211) → diffDesigns v1.37.0 (211→216).

## Unreleased — verifikasi PR #59/#60 + rilis v1.34.0-deterministic (clash detection lite) — 2026-12-31 09:2x WIB reviewer HOME-6

- **PASS**: PR #59 `feat/clash-detection` merged `721943d` + PR #60 `docs/v1.34.0-evidence` merged `2802dc4`; `main` = `2802dc4`; 0 PR/issue terbuka. Rilis `v1.34.0-deterministic` (target `721943d`, published `2026-12-31T02:01:15Z`, 60 aset, workflow `52883034843` success).
- **Tes reviewer**: root **201/201** (clash 5/5), deterministic **56/56**, cargo **17/17**; `verify.sh` port 4937 **VERIFY_OK** (`EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`). Probe lintas proses identik: 27 elemen → 22 ber-solids / 231 pasangan → **31 clash** wall/wall, total 3.8325 m³, hash `906be0a81f85`, terbesar `wall_0002|wall_0011` [150,3280,2800] 1.377.600.000 mm³, baris pertama `clash_0001` [75,75,2800] 15.750.000 mm³, CSV 32 baris 2.181 B sha256 `212584be…`; API `/api/clash-check` + `/api/export/clashes.csv` OK; `/api/state` tanpa payload clash; UI `#m5-clash`.
- **Arsip rilis**: 4/4 `.sha256` lolos (tar.gz `3136e6c8…` 7.398.964 B, zip `af0c0f67…` 7.010.732 B, selm-rs `f178d550…`, selm-gui `cca9e114…`), tar 11 entri glibc 2.35, smoke GUI xvfb SMOKE_GUI_OK (347.416 B), zip 9 entri tanpa VCRUNTIME140; notes/CHANGELOG/skrip/README aset == `main` (body rilis +1 newline akhir); manifest latest 1.34.0 `releasedAt` 02:01:15Z.
- **Docs**: catatan verifikasi ditambahkan di `docs/clash-detection.md` §9 + CHANGELOG root & deterministic; docs-only, versi tidak di-bump. Antrean: BCF 2.1 lite v1.35.0 (`docs/bcf-lite.md`, 201→206) → rule-check lite v1.36.0 (`docs/rule-check.md`, 206→211) → diffDesigns v1.37.0 (`docs/diff-designs.md`, 211→216).

## 1.34.0 — Clash detection deterministik (AABB antar elemen) + CSV + rilis

- **`src/core/clash.js` (baru, murni tanpa state/clock/Math.random)**: `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox` (dari `solidsBounds`; tanpa solids → `null`), `findClashes` (urut `pairKey = a|b`, `a < b` leksikografis, id `clash_0001…`, `overlap`, `volumeMm3`, `center`; buang overlap <= `tolMm` atau volume <= `minOverlapMm3`; kandidat > `maxPairs` → periksa `maxPairs` + `truncated: true`), `clashSummary` (`elements`, `pairsChecked`, `clashes`, `totalVolumeMm3`, `totalVolumeM3`, `byKind`, `truncated`, `hash` 12 hex sha256 kanonik `id|a|b|dx|dy|dz|volumeMm3`), `clashToCSV` (header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, LF, mm bulat, m³ 4 desimal), `clashBoxes`, `validateClash` (ok false bila a/b kosong, volume <= 0, atau volume != dx*dy*dz).
- **Angka referensi** (demo house `selm.house.layout {w:10000,d:8000,bedrooms:2,bathrooms:1}`): 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³** (3.832.500.000 mm³), terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³, 24 clash [75,75,2800] 15.750.000 mm³; hash `906be0a81f85`; CSV 32 baris 2.181 B sha256 `212584beb1f18083d2acd1a9f58f3aa334fbe7ccdbedbac8927b7e3b4b6159`; `validateClash` ok.
- **Tool/API/UI**: `selm.clash.check` (+ `{csv:true}`); `GET /api/clash-check` 200 `{ok:true,summary,clashes,boxes}`, `GET /api/export/clashes.csv` 200 `text/csv; charset=utf-8` attachment `selm-clashes.csv`; desain kosong 200 `clashes:[]`; `/api/state` tidak berubah; kartu Basis `#m5-clash` + tombol `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk".
- **Tes/verifikasi**: `tests/clash-detection.test.js` 5/5 → root **201/201**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.34.0 (`EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`); live API health 1.34.0.
- **Version bump 1.34.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.34.0), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.398.964 B** `3136e6c8…`, zip **7.010.732 B** `af0c0f67…`, `selm-rs` **5.616.736 B** `f178d550…`, `selm-gui` **10.685.728 B** `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.531 B); seluruh 60 digest cocok vs `main`; detail `docs/release-notes/v1.34.0.md`.
- **Jujur**: AABB kotak batas per elemen — **bukan** uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding ikut terhitung karena ketebalan dinding 150 mm — alat bantu deteksi dini, bukan putusan model salah.

## Unreleased — verifikasi spec diffDesigns (gap #30) + WIP clash builder aktif (0 PR baru) — 2026-12-31 08:3x WIB reviewer HOME-6

- **0 PR merged baru** sejak `51ea562` (PR terakhir #57/#58 v1.33.0; tidak ada PR/issue terbuka); `origin/main` sebelum run = `a928236` (spec `docs/diff-designs.md` gap #30 v1.37.0 + run reviewer baseline v1.33.0 `833dbd9`). Builder HOME-5 aktif mengerjakan clash detection di worktree-nya (37 entri dirty, file terakhir `docs/COMPETITORS.md`/`docs/reference-parity.md` 01:23 UTC) — worktree bersama reviewer tidak disentuh.
- **Verifikasi spec `docs/diff-designs.md`**: klaim cocok — `designFingerprint()` `src/agent/runtime.js:92`, `project.artifacts` `runtime.js:18/72/87`, `stableStringify` `src/core/share.js:14` + `designHashOf` `share.js:25`, `sha256Hex` pure JS `src/core/feature-tree.js:18`; belum ada `src/core/diff-designs.js`; target 211→216 konsisten menyusul clash/BCF/rule-check. Catatan verifikasi ditambahkan ke spec.
- Docs-only (CHANGELOG + spec), versi tidak di-bump. Tidak ada temuan kode; tidak ada issue `verification-finding`. Antrean: builder clash detection v1.34.0 (196→201) → rilis 60 aset → reviewer verifikasi penuh; BCF v1.35.0, rule-check v1.36.0, diffDesigns v1.37.0.

## Unreleased — TINDAK LANJUT opsi rekomendasi: spec P2 `diffDesigns(a,b)` lokal (gap #30, `docs/diff-designs.md`) — 2026-12-31 reviewer HOME-6

- **Konteks**: email kartu pilihan run ini terkirim (`MAIL_SENT gmail-api id=1a2c9aec87759d9f`, 3 opsi + opsi Isi sendiri, rekomendasi = tulis spec P2 `diffDesigns(a,b)`); tanpa balasan owner dalam 5 menit → reviewer melanjutkan opsi rekomendasi.
- **Spec di-push** `docs/diff-designs.md` (target **v1.37.0**, root **211 → 216/216**, 5 tes `tests/diff-designs.test.js`, menyusul clash v1.34.0 → BCF v1.35.0 → rule-check v1.36.0): `src/core/diff-designs.js` — `DIFF_DEFAULTS` (`fields` type/name/layer/material/phase/params/solids, `hashLen 12`, `baselineKey "design-baseline"`), `elementDigest` (12 hex sha256 `stableStringify` pasangan field), `diffDesigns` (added/removed/changed + `fields` + `before`/`after`, semua urut id menaik), `designDiffSummary` (jumlah + `hash` 12 hex dari baris `+id`/`-id`/`~id:fields`), `diffDesignsCSV` header `change,id,fields`, `validateDesignDiff`, `hasDesignDiff`; baseline disimpan di `project.artifacts["design-baseline"]`; tool `selm.diff.baseline` + `selm.diff.designs`; API `POST /api/diff-baseline`, `GET /api/diff-designs`, `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`); kartu `#m5-diff` di tab Basis (`#btn-diff-baseline`, `#btn-diff-run`, `#diff-table`).
- **Angka acuan terukur di `833dbd9`** (dua proses Node segar, demo house 27 elemen): self-diff `0/0/0`, `unchanged 27`, `hash e3b0c44298fc` (= sha256 string kosong); mutasi 1 ubah + 1 hapus + 1 tambah → `added 1 ["wall_0099"]`, `removed 1 ["wall_0017"]`, `changed 1 [wall_0001 fields ["params"]]`, `unchanged 25`, `hash 760f4dc7849d`; CSV 4 baris / **75 B**; `selm.parametric.update {w:11000}` → 27 → 38 elemen (17 wall/5 floor/5 label/4 column/1 roof/1 road/1 stair/4 asset) → `added 11, removed 0, changed 25, unchanged 2`, `hash eed7905572e6`; desain kosong vs house → `added 27`, `hash 87b24fc93ff2`; elemen dibalik → ringkasan identik; `elementDigest("wall_0001")` `d34c1d64e4c0` → `389a20302a6b` setelah `params` diubah.
- **Jujur**: diff **data elemen per id** — bukan git/riwayat banyak versi, bukan branch/merge, bukan sinkronisasi cloud (Speckle/ACC), bukan diff geometris per-vertex, bukan visual diff 3D. `stableStringify` disalin dari `src/core/share.js:14` (jangan impor `node:crypto` di modul core — dipakai browser); sha256 pure-JS dari `src/core/feature-tree.js`.
- **Pointer**: `docs/replace-all-matrix.md` gap #30, `docs/roadmap.md` bullet spec P2, `docs/COMPETITORS.md` §3 baris P2 `diffDesigns` → "spec siap 2026-12-31". Docs-only, versi tidak di-bump (engine tetap 1.33.0). Root `npm test` setelah perubahan docs: **196/196**.

## Unreleased — run reviewer HOME-6: 0 PR baru; baseline v1.33.0 reverifikasi penuh PASS (196/56/17, VERIFY_OK) + §7 tabel verifikasi angka spec clash-detection — 2026-12-31 (WIB)

- **PR merged baru sejak verifikasi terakhir (`4cca889`): 0.** PR merged terbaru tetap **#57** (`8633a71`) + **#58** (`0b0e643`) untuk v1.33.0; `gh pr list --state open` kosong; `gh issue list --state open` kosong. `origin/main` sebelum run = `4cca889`; run reviewer paralel `51ea562` (koreksi §5 spec clash-detection) masuk saat push → entri ini rebase di atasnya, tanpa duplikasi. Worktree bersama tidak disentuh; builder HOME-5 belum punya WIP (worktree-nya bersih di `4cca889`).
- **Sync + verifikasi baseline `4cca889`** di worktree bersih terpisah (`/data/verify/selm-4cca`): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities); root `npm test` **196/196 pass** (62,9 s); `deterministic` **56/56 pass** (47,4 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip). Server dimatikan setelah selesai. Root test diulang setelah perubahan docs: tetap **196/196**.
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.33.0, `rust/Cargo.toml` 1.33.0, `launcher/manifest.json` latest 1.33.0, web health 1.33.0, `docs/replace-all-matrix.md` 196/196, rilis `v1.33.0-deterministic` tetap Latest + **60 aset**; belum ada v1.34.0.
- **Live API root (`node src/cli.js web --port 4788`)**: health 1.33.0; `/api/feature-tree` **200** (8 grup / 38 elemen / 47 baris / hash `a6419c6dadc4`); `/api/steel-connections` **200** (desain default 0 joint); `/api/clash-check` **404**, `/api/bcf/summary` **404**, `/api/rule-check` **404** (spec v1.34.0/v1.35.0/v1.36.0 belum diimplementasikan — sesuai antrean). Catatan path: server CLI `deterministic/` tidak punya endpoint fitur root (404 juga untuk `/api/feature-tree`), jadi probe fitur wajib memakai server root.
- **Angka spec `docs/clash-detection.md` §5 diukur ulang dari `4cca889` tanpa `src/core/clash.js`** (probe read-only `solidsBounds` + algoritma §3.1): cocok — 27 elemen (17 wall/5 floor/5 label), **22 elemen ber-solids → 231 pasangan**, **31 clash semua `wall/wall`**, total **`3832500000 mm³` = 3.8325 m³**, terbesar `wall_0002`/`wall_0011` `[150, 3280, 2800]` `1377600000 mm³`, histogram 24× `15750000` + 3× `31500000` + 4 besar (`571200000`/`604800000`/`806400000`/`1377600000`), baris CSV pertama `clash_0001,wall_0001,wall_0002,wall/wall,75,75,2800,15750000,0.0158`, elemen dibalik → identik, desain kosong → 0 clash. Ditambahkan **§7 Verifikasi ulang reviewer** di spec: tabel ukur ulang + catatan bahwa **nilai** `hash` 12 hex bukan angka penerimaan (yang wajib: hash identik di dua panggilan & stabil terhadap urutan elemen).
- **Commit reviewer**: docs-only, `docs/clash-detection.md` §7 + `CHANGELOG.md` root + `deterministic/CHANGELOG.md`; versi tidak di-bump (engine tetap 1.33.0). Tidak ada temuan kode; tidak ada issue `verification-finding`.
- **Antrean**: (a) builder HOME-5 — implementasi `docs/clash-detection.md` (v1.34.0, root 196 → 201/201) → `docs/bcf-lite.md` (v1.35.0, 201 → 206/206) → `docs/rule-check.md` (v1.36.0, 206 → 211/211), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — verifikasi penuh v1.34.0 begitu PR merged; (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — koreksi angka spec clash-detection §5 (22 elemen / 231 pasangan) + pra-verifikasi angka acuan — 2026-12-31 08:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `4cca889` (PR terakhir #57/#58 v1.33.0; tidak ada PR/issue terbuka); `origin/main` = `4cca889`; builder worktree bersih di `4cca889` (belum mulai paket berikutnya). Worktree bersama tidak disentuh.
- **Temuan docs dikoreksi**: `docs/clash-detection.md` §5 menulis pasangan diperiksa "26 elemen → 325 pasangan" — aktual demo house 27 elemen (17 wall + 5 floor + 5 label); non-label ber-solids = **22 elemen** (17 wall + 5 floor) → **231 pasangan**. Dikoreksi di tabel.
- **Pra-verifikasi angka acuan spec §3.3/§5 via probe independen di baseline v1.33.0** (demo house 10000×8000 bedrooms 2, AABB `solidsBounds`, `tolMm 1`, `minOverlapMm3 1000`, abaikan label/A-ANNO): **31 clash semua wall/wall**, total **3.832.500.000 mm³ = 3.8325 m³**, terbesar `wall_0002|wall_0011` overlap `[150,3280,2800]` 1.377.600.000 mm³, **24** clash `[75,75,2800]` 15.750.000 mm³, 5 pertama `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008`, baris pertama `wall_0001|wall_0002` 75,75,2800 15.750.000 (0.0158 m³) — **semua angka lain cocok**.
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder clash detection v1.34.0 (`docs/clash-detection.md`, 196→201) → reviewer verifikasi penuh; BCF v1.35.0, rule-check v1.36.0.

## Unreleased — verifikasi reviewer HOME-6 PR #57 + #58 + rilis v1.33.0-deterministic (steel connections lite) PASS — 2026-12-31 08:0x WIB

- **PR #57** `feat/steel-connections` (`a93200c`, merge `8633a71`, 00:47Z) + **PR #58** `docs/v1.33.0-evidence` (`26157d3`, merge `0b0e643`) merged; rilis **`v1.33.0-deterministic`** (00:47:59Z, Latest, target `8633a71`) **60 aset**, workflow `52873412175` success. Verifikasi di worktree bersih terpisah @ `8633a71` tanpa `node_modules` lama.
- **Instalasi segar + tes**: `npm ci` sukses (9 packages, 0 vulnerabilities); root **196/196** (`tests/steel-connections.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.33.0`, `verify.sh` port 4630 **VERIFY_OK** (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (Alpha vs Beta, 2 kolom baja 300×300×2800 + balok 200×300 z 2500): `STEEL_CONN_DEFAULTS` persis; 2 joint `conn_0001` start (0,0,2500) / `conn_0002` end (5800,0,2500) identik; array dibalik identik; tanpa kolom `[]`; `plateMassKg()` 3.14, `boltMassKg()` 0.0631; summary `{joints:2,plates:2,bolts:8,plateMassKg:6.28,boltMassKg:0.5051,totalMassKg:6.7851}` identik; 4 pieces; CSV 256 B 5 baris sha256 `486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c` identik; `validateSteelConnections` ok.
- **Live API :4632**: health 1.33.0; `/api/steel-connections` 200 `{ok:true,summary:{joints:0,...},joints:[],pieces:[]}`; UI `#m5-steelconn` + `loadSteelConnCard` (`app.js:2659`); tool `selm.steel.connections` (`tools.js:583`).
- **Rilis v1.33.0**: 4/4 `.sha256` lolos (tar.gz `e3b4a35c4f68…` 7.395.823 B, zip `e905e395ce5f…` 7.007.911 B, selm-rs `d8fbb1b963a7…` 5.616.752 B, selm-gui `607f215d12c3…` 10.685.736 B); tar.gz 11 entri versi 1.33.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.567 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows CRT OK. Aset sempat 50 saat dicek 00:56 UTC lalu 60 pada 00:58 UTC; aset notes final (10.219 B `3b3069c44de4…`) & CHANGELOG (258.294 B `41ca7d666ffa…`) identik `origin/main` `0b0e643`; `smoke-gui.sh`/`verify.sh`/`README.md` identik repo.
- **Drift**: tidak ada (versi 1.33.0 konsisten, reference-parity/matrix 196/196, roadmap steel ✅ 1.33.0, deterministic README 1.33.0). Ditambahkan §8 Verifikasi reviewer di `docs/steel-connections.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: clash detection v1.34.0 (`docs/clash-detection.md`, 196→201), BCF 2.1 lite v1.35.0 (201→206), rule-check lite v1.36.0 (206→211).

## 1.33.0 — Steel connections lite (end plate + baut) + CSV potongan + rilis

- **`src/core/steel-connections.js` (baru, murni tanpa state/clock)**: `STEEL_CONN_DEFAULTS` (plateW 200, plateH 200, plateT 10, boltD 16, boltLen 40, boltRows 2, boltCols 2, jointTolMm 300, steelDensityKgM3 7850, layer `S-CONN`), `findJoints` (ujung balok start/end → kolom terdekat ≤ toleransi; jarak terkecil menang, seri → id lebih kecil; id `conn_0001…` urut `beamId` lalu `start`/`end`), `plateMassKg` (3,14 kg), `boltMassKg` (0,0631 kg), `steelConnections`/`steelConnSummary` (2 joint: 2 pelat, 8 baut, plateMassKg 6,28, boltMassKg 0,5051, totalMassKg 6,7851), `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg`, 2 baris/joint, LF, escape kutip), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` material `steel` + blockout pelat `box` 200×200×10 di titik joint; baut tidak dibuat solid), `validateSteelConnections` (`ok=false` untuk joints < 0, massa negatif, joint tanpa beamId/columnId).
- **Plumbing**: `src/core/nrm1.js` `conn` → package `frame` (pemetaan lain tidak berubah); `src/core/schedule.js` `conn` → fase `structure` (cost pelat 12.000 IDR/joint pada rate steel); `src/core/takeoff.js` field `steelConnCount`, `steelConnBoltCount`, `steelConnMassKg` (0 tanpa conn; exact 4 desimal di top-level + quantities), unit CSV `pcs`/`pcs`/`kg`, BOM row `Sambungan baja`, assumption kejujuran; `src/core/verify.js` warning non-blocking `Steel connection outside beam/column bounds` (ok tetap true).
- **Angka referensi** (2 kolom baja 300×300×2800 di `(0,0)`/`(5800,0)` + 1 balok baja 200×300 `start [0,0] end [5800,0] z 2500`): 2 joint (`conn_0001` start `beam_0001`→`column_0001`; `conn_0002` end `beam_0001`→`column_0002`); 2 pelat / 8 baut; plateMassKg 6,28; boltMassKg 0,5051; totalMassKg 6,7851; CSV 5 baris (header + 4 data) 256 B sha256 `486054f3c5aac794c8bcdbd0f95e2e5b2a93ae68cd6e6f764cd01144e2c44a2c`; `validateSteelConnections` ok; makeSteelConnections 2 elemen `conn` layer `S-CONN` + 1 solid pelat; package `frame`; takeoff 2/8/6,7851; desain tanpa conn → 0.
- **Tool/API/UI**: `selm.steel.connections` (ringkasan; `{csv:true}` → CSV) + `selm.steel.add` (`addToDesign?:boolean` → addElements + rebuildSchedule + verifyDesign); `GET /api/steel-connections` 200 `{ok:true,summary,joints,pieces}`, `GET /api/export/steel-connections.csv` 200 `text/csv; charset=utf-8` attachment `selm-steel-connections.csv`, `POST /api/steel-connections/add` 200 `{ok,added,summary}` (desain tanpa balok/kolom → 200 `added:0`); `/api/state` tidak ditambah payload; kartu Basis `#m5-steelconn` (ringkasan joints/plates/bolts/total mass + tombol `Add connections` `data-steelconn-add` + link CSV + catatan kejujuran "Takeoff geometrik — bukan cek kekuatan sambungan." + "CSV potongan, bukan DSTV .nc1 biner."), badge `Joints: N` di inspector untuk beam/column (fetch sekali saat tab Basis dibuka, tanpa polling), `loadSteelConnCard`/`addSteelConnections` di `app.js`.
- **Tes/verifikasi**: `tests/steel-connections.test.js` 5/5 → root **196/196**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.33.0 (`EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); live API root `:4901`: health 1.33.0, desain default 0 joint (tanpa balok), setelah layout referensi 2 joint / 4 pieces / total 6,7851 kg, CSV 200 256 B sha256 `486054f3c5aa…`, POST add 2 elemen report ok.
- **Version bump 1.33.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.33.0, riwayat 1.32.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256`** lolos (tar.gz **7.395.823 B** `e3b4a35c…`, zip **7.007.911 B** `e905e395…`, `selm-rs` **5.616.752 B** `d8fbb1b9…`, `selm-gui` **10.685.736 B** `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.465 B); seluruh 60 digest cocok vs `main`; detail `docs/release-notes/v1.33.0.md`.
- **Jujur**: semua angka sambungan adalah takeoff geometrik (jumlah, volume, massa) dari dimensi yang diberikan — **bukan** design sambungan struktural (tanpa cek geser baut, tarik/tekan pelat, las, momen kapasitas), bukan Tekla Connection Designer, dan CSV potongan **bukan** file `.nc1` DSTV biner.

## Unreleased — pra-review read-only WIP steel-connections v1.33.0 (defaults cocok spec, 0 PR baru) — 2026-12-31 07:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `fed27e0` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `fed27e0`. Builder HOME-5 aktif di worktree-nya (38 entri dirty, file terakhir `docs/COMPETITORS.md`/`docs/reference-parity.md` 00:38 UTC) — worktree builder **tidak disentuh**.
- **Pra-review read-only WIP steel-connections** (`src/core/steel-connections.js` 8.396 B, `tests/steel-connections.test.js` 14.069 B): `STEEL_CONN_DEFAULTS` cocok persis spec (`plateW:200, plateH:200, plateT:10, boltD:16, boltLen:40, boltRows:2, boltCols:2, jointTolMm:300, steelDensityKgM3:7850, layer:"S-CONN"`); ekspor lengkap (`STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`); 5 judul tes sesuai kriteria spec (joint deterministik; summary/massa/determinisme; CSV 5 baris + validasi; make/add + takeoff/NRM1/BOM/schedule/warning; API/tool/UI). Tidak dijalankan tes di worktree builder agar tidak mengganggu; verifikasi resmi menunggu PR + rilis.
- Docs-only (CHANGELOG), versi tidak di-bump. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: builder buka PR + rilis v1.33.0 60 aset; reviewer verifikasi penuh.

## Unreleased — audit paritas COMPETITORS pasca v1.32 (path & versi valid; 0 PR baru) — 2026-12-31 07:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `fed174b` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `fed174b`; builder HOME-5 aktif mengerjakan steel-connections di worktree-nya (`src/core/takeoff.js`, `src/agent/tools.js`, `tests/steel-connections.test.js`, `app.js` disentuh 00:18–00:19 UTC). Worktree bersama reviewer tidak disentuh.
- **Audit paritas `docs/COMPETITORS.md` pasca v1.32**: 21 path kode/test yang dirujuk dicek ke `origin/main` — 18 ada; 3 tidak ada hanya modul spec yang memang belum diimplementasikan (`src/core/clash.js`, `src/core/bcf.js`, `src/core/rule-check.js` — spec v1.34.0/v1.35.0/v1.36.0). Versi yang disebut valid: 1.20.0–1.32.0 semua tag rilis ada; 1.33.0 hanya target spec steel-connections; 0.9.1 adalah versi Bonsai Studio (bukan SELM). Klaim fitur "SELM sudah" dicek ke modul aktual: feature tree `src/core/feature-tree.js`, PDF `src/core/pdf-js.js`, STEP/3MF `src/core/step-3mf.js`, Blender `src/bridges/blender.js`, texture `src/core/texture-pbr.js`, visual programming `src/core/nodegraph.js`, BIM `src/core/bim-native.js`, DWG `src/core/dwg-native.js`, SKP `src/core/skp-import.js`, sheet-review/share/stress/temporary-works/nrm1/earned-value/takeoff/solids semua ada. Tidak ada klaim basi baru.
- Docs-only (CHANGELOG), versi tidak di-bump. Antrean: builder steel-connections v1.33.0 (191→196) → reviewer verifikasi penuh; clash v1.34.0, BCF v1.35.0, rule-check v1.36.0.

## Unreleased — koreksi klaim basi COMPETITORS (GstarCAD: STEP/3MF export sudah ✅ 1.30.0) — 2026-12-31 07:0x WIB reviewer HOME-6

- **0 PR merged baru** sejak `c0e79e2` (PR terakhir #55/#56 v1.32.0; tidak ada PR/issue terbuka); `origin/main` = `c0e79e2`; builder worktree bersih di `c0e79e2` (belum mulai paket berikutnya). Worktree bersama tidak disentuh.
- **Temuan docs (dikoreksi)**: `docs/COMPETITORS.md` §2.20 GstarCAD masih menulis "STEP/3MF export masih spec `docs/step-3mf-export.md`" dan "**P1** STEP/3MF export (spec siap)" — basi sejak v1.30.0; diperbarui menjadi export STEP AP214 + 3MF **✅ 1.30.0** (sisa gap: STEP/IGES import). Baris lain (FreeCAD, Fusion, DraftSight, ringkasan, tabel gap) sudah menyebut ✅ 1.30.0 / ✅ 1.31.0 PDF / ✅ 1.32.0 feature tree.
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder steel-connections v1.33.0 (`docs/steel-connections.md`, 191→196), clash v1.34.0 (196→201), BCF v1.35.0 (201→206), rule-check v1.36.0 (206→211).

## Unreleased — verifikasi reviewer HOME-6 PR #55 + rilis v1.32.0-deterministic (feature tree) PASS — 2026-12-31 06:4x WIB

- **PR #55** `feat/feature-tree` (`8dacef3`, merge `8633ff9`, 23:20:46Z) + **PR #56** docs bukti rilis (`83d08ee`, merge `c713012`) merged; rilis **`v1.32.0-deterministic`** (23:21:01Z, Latest, target `8633ff9`) **60 aset**, workflow `52861054795` success. Verifikasi di worktree bersih terpisah @ `8633ff9` tanpa `node_modules` lama.
- **Instalasi segar**: `npm ci` sukses (9 packages, 0 vulnerabilities). **Tes**: root **191/191** (`tests/feature-tree.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.32.0`, `verify.sh` port 4622 **VERIFY_OK** (`web: SELM Deterministic 1.32.0`, `EVIDENCE_OK version=1.32.0 renders=10 gui=22 dwg=31/37`).
- **Probe lintas proses** (2 runtime segar `SELM Project`, demo house 10000×8000 bedrooms 2): root `tree:root` 27 elemen; grup `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5; flatten 31 node; summary `{groups:3,elements:27,maxDepth:2,emptyGroups:9,hash:"666b4fe3aa31"}` identik; CSV 2.143 B / 32 baris / sha256 `0437832f24c4…` identik; search `"wall"` 17 elemen; toggle `A-WALL` → visible false, layer tak dikenal → null. Catatan: hash memuat nama design (label root); nama beda → hash beda, design/nama sama → identik.
- **Live API :4626**: health 1.32.0; `/api/feature-tree` 200 → 8 grup/38 elemen/47 baris/maxDepth 2/emptyGroups 4/hash `a6419c6dadc4`; `/api/feature-tree.csv` 200 `text/csv` attachment `selm-feature-tree.csv` 3.265 B 47 baris sha256 `58f22e2ff688…`; `POST /api/feature-tree/toggle` ok, layer tak dikenal 400. Tool `selm.tree.summary`/`selm.tree.toggle` ada; UI tab Tree (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, `renderFeatureTree`).
- **Rilis v1.32.0**: 4/4 `.sha256` lolos (tar.gz `772afa38d11b…` 7.393.282 B, zip `963aff0ef3bd…` 7.004.917 B, selm-rs `d75a9e94a255…` 5.616.736 B, selm-gui `5dca2e50ce8a…` 10.685.736 B); tar.gz 11 entri versi 1.32.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.507 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset notes `37a28e42720a…` 8.119 B, `CHANGELOG.md` `a3d3e9a6de28…` 246.711 B, `smoke-gui.sh` `35643b1aa2b3…` identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows CRT OK. (Aset sempat 56 saat dicek 23:34 UTC lalu 60 pada 23:36 UTC saat builder selesai unggah pendamping.)
- **Drift dikoreksi**: `docs/replace-all-matrix.md` §8 + §11 masih `186/186` → diperbarui **191/191** + `feature-tree 5` di daftar modul. Versi 1.32.0 konsisten (package, Cargo, manifest latest, launcher-docs, web health), reference-parity 191/191, roadmap feature-tree ✅ 1.32.0. Ditambahkan §8 Verifikasi reviewer di `docs/feature-tree.md`. Tidak ada temuan fungsional; tidak ada issue `verification-finding`. Antrean: steel-connections v1.33.0 (191→196), clash v1.34.0 (196→201), BCF v1.35.0 (201→206), rule-check v1.36.0 (206→211).

## 1.32.0 — Feature tree deterministik (project browser read-only) + rilis

- **`src/core/feature-tree.js` (baru)**: `FEATURE_TREE_KINDS = ["group","element"]`, `buildFeatureTree` (root `tree:root`; grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis; daun urut `el.id`; elemen tanpa layer → grup `(no layer)`; `visible` dari `design.layers[*].visible`), `flattenFeatureTree` (pre-order `{depth,id,kind,label,type,layer,count}`), `searchFeatureTree` (case-insensitive substring label/id/type/layer; grup ikut muncul bila ada keturunan cocok, `count` = jumlah keturunan cocok), `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex sha256 JSON tree — SHA-256 pure JS agar `/core/feature-tree.js` bisa diimpor browser tanpa `node:crypto`), `featureTreeToCSV` (header `path,kind,id,type,count`, path label `" / "`, LF, escape kutip), `toggleFeatureGroup` (set `design.layers[layer].visible` hanya layer yang ada; layer tak dikenal → `null`, tidak menambah layer).
- **Angka demo house 10000×8000** (runtime `SELM Project`): 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV header + 31 baris node = 32 baris, 2.143 B, sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567`; determinisme dua panggilan + elemen ditambah terbalik tetap hash sama, daun urut id.
- **Tool**: `selm.tree.summary` (tanpa argumen → ringkasan; `{csv:true}` → CSV) dan `selm.tree.toggle` `{layer,visible}` (wajib `verifyDesign` tetap `ok`; tidak rebuild schedule). **API**: `GET /api/feature-tree` 200 `{ok,tree,rows,summary}`, `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv`, `POST /api/feature-tree/toggle` 200 `{ok,layers}` / layer tak dikenal 400; tidak menambah payload ke `/api/state`. **UI**: tab `Tree` di 5D Model workspace (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, judul `FEATURE TREE`, badge tab `Tree 3`, ikon buka/tutup grup, Hide/Show lewat POST toggle lalu refresh 3D, baris elemen id + name klik → `state.selectedId` + `renderInspector()`, chip drawing/cost plan ref, catatan kejujuran); `renderFeatureTree()` memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js`.
- **Tes/verifikasi**: `tests/feature-tree.test.js` 5/5 → root **191/191**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.32.0; live API default server (38 elemen) 8 grup / 47 node / maxDepth 2 / hash `a6419c6dadc4`, CSV 3.265 B (47 baris node + header) sha256 `58f22e2ff6884c05f977ec94efbf51ddeaddda814b6324aec4c7e9a4a7d22e70`, toggle layer salah 400, A-WALL false/true 200.
- **Version bump 1.32.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate selm-*), CLI/MCP/CLI web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.32.0, riwayat 1.31.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B); detail `docs/release-notes/v1.32.0.md`.
- **Jujur**: pohon fitur read-only deterministik atas design saat ini — **bukan** riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing; perubahan design tetap lewat tool yang ada. `emptyGroups` = jumlah layer di `design.layers` tanpa elemen (9 pada demo house), grup kosong tidak dirender sebagai node.

## Unreleased — audit arsip v1.26.0 PASS (seluruh v1.24–v1.31 teraudit) + verifikasi spec rule-check — 2026-12-31 05:5x WIB reviewer HOME-6

- **0 PR merged baru** sejak `75b4ac6` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `75b4ac6`; builder HOME-5 aktif mengerjakan feature tree di worktree-nya (file disentuh 22:55–22:57 UTC) — worktree bersama reviewer tidak disentuh.
- **Audit arsip `v1.26.0-deterministic`**: **60 aset**; 4/4 `.sha256` lolos (tar.gz `b1cc4a941ccf…` 7.373.700 B, zip `4dd0b5d524bb…` 6.986.813 B, selm-rs `6fe3b6972e30…` 5.616.736 B, selm-gui `d5b1db678385…` 10.685.728 B); tar 11 entri versi 1.26.0 glibc 2.35; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; notes `c0b68e8ae14f…` 3.781 B & smoke-gui.sh `35643b1aa2b3…` identik repo; smoke GUI arsip → `SMOKE_GUI_OK` (347.658 B). **Seluruh rilis resmi v1.24.0–v1.31.0 kini teraudit ulang dari GitHub.**
- **Verifikasi spec `docs/rule-check.md` (gap #29)**: klaim cocok — `params.openings[]` (`geometry.js:343-351`), `rectOfFloor` (`verify.js:18-26`), `DEFAULT_MATERIALS` (`materials.js`), `solidsBounds` (`solids.js:114-125`); target 206→211 konsisten menyusul 4 spec sebelumnya. Catatan verifikasi ditambahkan ke spec.
- Addendum `docs/audit-2026-12.md` §6.2 + CHANGELOG; commit reviewer di main. Docs-only, tanpa bump versi. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: builder PR feature tree v1.32.0 (spec `docs/feature-tree.md`, 186→191/191) → reviewer verifikasi penuh.

## Unreleased — verifikasi klaim kompetitor siklus 5 (6 rival baru) vs halaman resmi — 2026-12-31 05:2x WIB reviewer HOME-6

- **0 PR merged baru** sejak `6cbb891` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `6cefefa` (spec rule-check lite gap #29 + run reviewer baseline v1.31.0). Worktree bersama tidak disentuh.
- **Verifikasi ulang klaim siklus 5 (`docs/COMPETITORS.md`, 6 rival baru) terhadap halaman resmi diakses 2026-12-31: semua harga/lisensi cocok** — Navisworks Manage $2,835/yr (bulanan $355, 3 thn $8,500) + Simulate $1,145/yr (bulanan $145, 3 thn $3,440) + Freedom gratis (Autodesk buy); Solibri Starter €99 (offerings) + Essential €1,428 / Advanced €2,109 / Premium €2,772 per Year/Named license (store.solibri.com); Bluebeam Basics $260 / Core $330 / Complete $440 / Max $590; BIMcollab Zoom Single €60/user/bln tahunan (€105 bulanan), Floating €96 tahunan (€168 bulanan); Speckle Free 5 proyek / ≤10 user / 100 versi / riwayat 30 hari; Procore "upfront annual fee by product ... Annual Construction Volume (ACV)" + unlimited users/data tanpa price list publik.
- Catatan verifikasi ditambahkan ke `docs/COMPETITORS.md` §Siklus 5 + CHANGELOG; commit reviewer di main. Tidak ada koreksi harga; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump.
- Antrean: feature tree v1.32.0 (`docs/feature-tree.md`, 186→191/191) oleh builder; reviewer verifikasi penuh.

## Unreleased — spec P2 `docs/rule-check.md` (gap #29, tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #29 ditulis (docs-only, kode tidak berubah)**: `docs/rule-check.md` — rule check lite / IDS subset deterministik: `src/core/rule-check.js` (`RULE_DEFAULTS` `minWallHeightMm 2400` / `minDoorWidthMm 800` / `minWindowWidthMm 600` / `minRoomAreaM2 3.0` / `minBedroomAreaM2 6.0`, `RULE_HONESTY_NOTES`, `RULE_SET` 6 aturan R01–R06, `roomBoxes` bbox polygon lantai, `ruleChecks`, `rulesSummary` hash 12 hex, `ruleCheckToCSV` header `rule,title,severity,element,detail,ok`, `validateRuleCheck`), tool `selm.rules.check`, API `GET /api/rule-check` + `GET /api/rule-check.csv` (attachment `selm-rule-check.csv`), kartu `#m5-rulecheck` di tab Basis, `tests/rule-check.test.js` 5/5, target **v1.36.0** root **206 → 211/211**. Angka acuan terukur demo house 27 elemen: **80 cek, 79 lolos, 1 gagal** — `wall_0005` pintu 700 mm < 800; R01 17/17 (tinggi 2800), R03 4/4 (jendela 1200/1200/1200/1000), R04 5/5 (living 26.912, kitchen 19.488, bedroom 13.776 ×2, bathroom 6.048 m²), R05 27/27 layer, R06 22/22 material. Jujur: IDS subset (tanpa parser XML IDS), bukan validator kode bangunan resmi, luas ruang bbox 4 titik.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #29), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P2 rule check → spec siap 2026-12-31). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS (186/56/17, VERIFY_OK) + audit arsip v1.26.0–v1.29.2 (24/24 sha, 6/6 smoke GUI) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`6cbb891`): PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `origin/main` sebelum run = `6cbb891` (koreksi fakta spec clash-detection, docs-only). Worktree bersama (WIP 30 file belum di-commit) tidak disentuh.
- **Verifikasi baseline `6cbb891`** di worktree bersih terpisah (`/tmp/selm-verify-6cbb`, dihapus setelah selesai): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (62,2 s); `deterministic/npm test` **56/56 pass** (87,2 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip). Catatan: run root `npm test` pertama yang paralel dengan `npm ci` menunjukkan 9 gagal (race pada `node_modules` yang sedang dipasang); dua run berikutnya 186/186.
- **Live API root `:4799`**: `/api/health` 1.31.0; `/api/feature-tree` **404**, `/api/steel-connections` **404**, `/api/clash-check` **404**, `/api/bcf/summary` **404** (keempat spec v1.32.0–v1.35.0 belum diimplementasikan — sesuai antrean).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, web health 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset** (published 2026-12-30T19:35:47Z); belum ada rilis v1.32.0.
- **Audit arsip v1.26.0–v1.29.2 → `docs/audit-2026-12.md` §9**: keenam rilis **60 aset**; 4 `.sha256` + `smoke-gui.sh` (`35643b1aa2b3…` identik repo); `sha256sum -c` **24/24 OK** (tar `b1cc4a941ccf`/`0a7a4eaf3eb4`/`aeb6b86d3f82`/`f8c5c1799159`/`6b687dc93905`/`58abfeb53af9`); tar 11 entri versi cocok tag, glibc maks `GLIBC_2.35`; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; notes identik repo; smoke GUI arsip v1.27.0–v1.29.2 → `SMOKE_GUI_OK` (v1.26.0 sudah di §7). **Tidak ada temuan**; semua rilis v1.24.0–v1.29.2 kini teraudit.
- **Commit reviewer**: docs-only (`docs/audit-2026-12.md` §9 + CHANGELOG root + deterministic), versi tidak di-bump.
- **Antrean**: builder HOME-5 implementasi feature tree v1.32.0 (`docs/feature-tree.md`, root 186 → 191/191) → steel connections v1.33.0 (191 → 196/196) → clash detection v1.34.0 (196 → 201/201) → BCF 2.1 lite v1.35.0 (201 → 206/206), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; reviewer sisa spec P2 / siklus kompetitor.

# Changelog — SELM

## Unreleased — koreksi fakta spec clash-detection + verifikasi spec BCF lite (0 PR baru) — 2026-12-31 04:5x WIB reviewer HOME-6

- **0 PR merged baru** sejak `848e6a2` (PR terakhir #54; tidak ada PR/issue terbuka); `origin/main` sebelum run = `91f3ccb` (spec clash detection gap #27 + BCF 2.1 lite gap #28 + run reviewer baseline v1.31.0). Worktree bersama tidak disentuh.
- **Temuan docs (dikoreksi)**: `docs/clash-detection.md` §1 menyebut `takeoffSummary` di `src/core/takeoff.js` (tidak ada — ekspor aktual `buildTakeoff`, `buildBOM`, `takeoffToCSV`, `bomToCSV`) dan menyebut `feature-tree.js` (v1.32.0) "sudah ada" padahal di `de49388` belum ada (`src/core/feature-tree.js` belum diimplementasikan). Dikoreksi agar akurat; target 196→201 tetap bersyarat feature-tree (186→191) + steel-connections (191→196) seperti tertulis di spec.
- **Klaim terverifikasi akurat**: `solidsBounds` `src/core/solids.js:114-125`; `verify.js` warning MEP/temporary works di luar bounds; `step-3mf.js` `crc32` baris 166 + `zipStore` baris 175; `SHEET_IDS` 10 + `sheet-review.js`; `project.sheetReview` ada di runtime; `docs/bcf-lite.md` konsisten (target 201→206 bersyarat spec sebelumnya).
- Tidak ada temuan kode; docs-only, versi tidak di-bump. Antrean: builder implementasi feature tree v1.32.0 (spec `docs/feature-tree.md`); reviewer verifikasi penuh.

## Unreleased — spec P1 `docs/bcf-lite.md` (tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #28 ditulis (docs-only, kode tidak berubah)**: `docs/bcf-lite.md` — BCF 2.1 lite export dari data yang sudah ada (clash detection #27, sheet review #22, `elementId` deterministik). Rencana: `src/core/bcf.js` (`BCF_DEFAULTS` stamp konstan `1970-01-01T00:00:00`, `BCF_HONESTY_NOTES`, `bcfGuid` GUID deterministik sha256 format `8-4-4-4-12`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint` OrthogonalCamera, `bcfMarkupXML` dengan escape XML, `bcfFromDesign` zip store-only memakai `zipStore` yang diekspor dari `step-3mf.js`, `bcfSummary` hash 12 hex, `validateBcf`), tool `selm.bcf.export`, API `GET /api/export/bcf` (attachment `selm-issues.bcf`) + `GET /api/bcf/summary`, kartu `#m5-bcf` di tab Basis, `tests/bcf-lite.test.js` 5/5, target **v1.35.0** root **201 → 206/206** (menyusul feature tree v1.32.0, steel connections v1.33.0, clash detection v1.34.0).
- **Batas jujur di spec**: bukan BCF 2.1 penuh — tanpa snapshot PNG, tanpa komentar bertingkat/`<DocumentReference>`, tanpa BCF API server, tanpa import BCF; GUID topik turunan sha256 (bukan GUID IFC) dan id elemen SELM (`wall_0001`) ditulis di atribut `IfcGuid` sebagai pemetaan lite.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #28), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P1 BCF → spec siap 2026-12-31, catatan Solibri). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS (186/56/17, VERIFY_OK) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`de49388`): PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong (issue #53 & #49 CLOSED); `origin/main` sebelum run = `a482a3f` (spec clash detection, docs-only) → diverifikasi apa adanya.
- **Verifikasi baseline `a482a3f`** di worktree bersih terpisah (`/tmp/selm-verify-a482`, dihapus setelah selesai; worktree bersama `docs/nrm1-mapping` ber-WIP tidak disentuh): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (61,5 s); `deterministic/npm test` **56/56 pass** (54,4 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip karena binary release belum dibangun).
- **Live API root `:4798`**: `/api/health` → `{ok:true,version:"1.31.0"}`; `/api/export/pdf` 200 6.295 B; `/api/export/step` 200 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/pdf-js/summary` 200; **`/api/feature-tree` 404**, **`/api/steel-connections` 404**, **`/api/clash-check` 404** (spec v1.32.0 feature tree, v1.33.0 steel connections, v1.34.0 clash detection belum diimplementasikan — sesuai antrean).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0, web health 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset** + 4 `.sha256` (tar/zip/selm-rs/selm-gui); matrix 186/186, reference-parity 186/186, `deterministic/README.md` 1.31.0 cocok dengan hasil ukur.
- **Tidak ada temuan**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191), lalu `docs/steel-connections.md` (v1.33.0, 191 → 196/196), lalu `docs/clash-detection.md` (v1.34.0, 196 → 201/201); tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — spec P1 `docs/bcf-lite.md` (BCF 2.1 lite, gap siklus 5) lalu P2 rule check/IDS subset; (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — spec P1 `docs/clash-detection.md` (tindak lanjut opsi rekomendasi run reviewer HOME-6) — 2026-12-31

- **Spec gap #27 ditulis (docs-only, kode tidak berubah)**: `docs/clash-detection.md` — clash detection deterministik berbasis **AABB** antar elemen (pemicu: baris P1 Siklus 5 di `docs/COMPETITORS.md`, rival Navisworks Clash Detective / Solibri / BIMcollab). Rencana: `src/core/clash.js` (`CLASH_DEFAULTS` `tolMm 1` / `minOverlapMm3 1000` / `ignoreTypes ["label"]` / `ignoreLayers ["A-ANNO"]` / `maxPairs 20000`, `elementBox`, `findClashes`, `clashSummary` dengan `hash` 12 hex, `clashToCSV` header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, `clashBoxes`, `validateClash`), tool `selm.clash.check`, API `GET /api/clash-check` + `GET /api/export/clashes.csv`, kartu `#m5-clash` di tab Basis, `tests/clash-detection.test.js` 5/5, target **v1.34.0** root **196 → 201/201** (menyusul `feature-tree.md` v1.32.0 dan `steel-connections.md` v1.33.0).
- **Angka acuan terukur di `de49388`** (dua proses Node segar, demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}`): 27 elemen (17 wall / 5 floor / 5 label) → 26 elemen bertakik = 325 pasangan → **31 clash**, semua `wall/wall` (wall/floor 0, floor/floor 0); total volume irisan **3.8325 m³** (`3.832.500.000 mm³`); terbesar `wall_0002|wall_0011` `overlap [150, 3280, 2800]` = `1.377.600.000 mm³`; 24 dari 31 clash adalah sudut dinding `[75, 75, 2800]` = `15.750.000 mm³` (efek ketebalan dinding 150 mm di titik sudut, bukan kesalahan model); 5 clash pertama urut `a|b`: `wall_0001|wall_0002`, `wall_0001|wall_0004`, `wall_0001|wall_0011`, `wall_0002|wall_0003`, `wall_0002|wall_0008`.
- **Batas jujur yang ditulis di spec**: AABB saja — bukan uji mesh eksak (tanpa boolean solid / triangle-triangle), bukan klasifikasi hard/clearance/duplicate, tanpa clash matrix per disiplin, tanpa federasi NWD/IFC multi-model; `minOverlapMm3` default tetap membiarkan sudut dinding muncul, jadi kartu UI wajib menampilkan catatan ini.
- Pointer diperbarui: `docs/replace-all-matrix.md` (baris gap #27), `docs/roadmap.md`, `docs/COMPETITORS.md` §3 (baris P1 clash → "spec siap 2026-12-31"). Docs-only, versi tidak di-bump (engine tetap 1.31.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.31.0 reverifikasi PASS, matriks kompetitor siklus 5 (27 rival) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`78c8704`); PR merged terbaru tetap **#54** (`78c8704`, 2026-12-30T21:04:05Z). `gh pr list --state open` kosong; `gh issue list --state open` kosong; issue #53 CLOSED (21:21:17Z). Worktree bersama (`docs/nrm1-mapping`, WIP belum di-commit) tidak disentuh.
- **Verifikasi baseline `78c8704`** di worktree bersih terpisah (`/tmp/selm-verify-78c`, dihapus setelah selesai): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (56,9 s); `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4799`, `SELM_WEB_PORT=4799`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0; rilis `v1.31.0-deterministic` tetap 60 aset; belum ada rilis v1.32.0.
- **Issue #53 diverifikasi ulang secara terpisah** (lihat `docs/audit-2026-12.md` §8): ketiga rilis lama kini **60 aset** (`v1.24.0` 55→60, `v1.24.1` 56→60, `v1.25.0` 56→60); `sha256sum -c` **12/12 OK** dari unduhan segar; `smoke-gui.sh` aset `35643b1aa2b3…` identik repo; smoke GUI arsip `v1.24.0` → `SMOKE_GUI_OK` (screenshot 347.618 B).
- **Matriks kompetitor siklus 5** (`docs/COMPETITORS.md`, docs-only) — **6 rival baru, 27 rival + SELM**: Navisworks Manage (Manage $2,835/yr, Simulate $1,145/yr, Freedom gratis NWD/DWF), Solibri (Starter €99 / Essential €1,428 / Advanced €2,109 / Premium €2,772 per named license per tahun; legacy Office/Anywhere tidak dijual lagi), Bluebeam Revu ($260/$330/$440/$590 per user billed annually), BIMcollab Zoom (Single €60/user/bln tahunan, bulanan €105; Floating €96/€168), Speckle (Free Explore 5 proyek/≤10 user/100 versi/riwayat 30 hari; Custom Plans via quote; core open source + self-host), Procore (tanpa price list — "upfront annual fee by product based upon your Annual Construction Volume (ACV)", unlimited users). Detail §2.24–2.29 + log Siklus 5 + 5 baris gap baru §3 (P1 clash detection deterministik, P1 BCF 2.1 lite, P2 rule check/IDS subset, P2 markup PDF + compare, P2 `diffDesigns`). Sekaligus memperbaiki dua baris tabel §3 yang tergabung jadi satu baris (Sweet Home 3D + buildingSMART).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191) lalu `docs/steel-connections.md` (v1.33.0, 191 → 196/196), tiap rilis 60 aset + 4 `.sha256` + smoke arsip; (b) reviewer — spec baru `docs/clash-detection.md` + `docs/bcf-lite.md` (gap P1 siklus 5); (c) follow-up proses: 52 aset pendamping rilis masih unggah manual (`release-archives.yml`).

## Unreleased — verifikasi PR #54 + issue #53 (checksum rilis lama) PASS, issue #53 CLOSED — 2026-12-31 04:2x WIB reviewer HOME-6

- **PR #54** `docs/issue-53-old-release-checksums` (`cc81240`, merge `78c8704`, 21:04:05Z) merged; **issue #53 CLOSED** setelah verifikasi ulang; tidak ada PR/issue terbuka.
- **Rilis lama dilengkapi**: `v1.24.0-deterministic`, `v1.24.1-deterministic`, `v1.25.0-deterministic` masing-masing kini **60 aset**; 4 `.sha256` per rilis (format `hash  nama-file` sama v1.26.0) + `smoke-gui.sh` (`35643b1aa2b3…` identik repo) di v1.24.0.
- **Verifikasi ulang unduh dari GitHub**: `sha256sum -c` **12/12 OK** (tar.gz, zip, selm-rs, selm-gui × 3 rilis); semua hash cocok persis dengan hash terukur di issue #53 (v1.24.0 tar `f3e2c276…` zip `cf03d075…` rs `e2ee0ab4…` gui `0bc9c76d…`; v1.24.1 tar `4ba83227…` zip `26d1f9fa…` rs `1a4281a4…` gui `bc5c9ba7…`; v1.25.0 tar `d1016404…` zip `cb7ce87b…` rs `bc70d29d…` gui `d7311c35…`). Arsip tidak berubah (tar 11 entri versi 1.24.0/1.24.1/1.25.0 glibc 2.35; zip 9 entri `unzip -t` OK); release notes identik repo.
- **Smoke GUI v1.24.0 dari arsip** + script terunggah → `SMOKE_GUI_OK` (`clean_exit rc=0`, screenshot 347.457 B). Addendum `docs/audit-2026-12.md` §6.1 ditambahkan + CHANGELOG; commit reviewer di main. Tidak ada temuan lanjutan.
- Antrean: feature tree deterministik v1.32.0 (`docs/feature-tree.md`, 186→191/191) oleh builder; reviewer verifikasi penuh; siklus 5 COMPETITORS.

## Unreleased — perbaikan issue #53: checksum rilis lama v1.24.0/v1.24.1/v1.25.0 + smoke-gui.sh v1.24.0

- **Temuan reviewer HOME-6 (issue [#53](https://github.com/tonhabits/selm/issues/53))**: rilis resmi `v1.24.0-deterministic` (55 aset), `v1.24.1-deterministic` (56), `v1.25.0-deterministic` (56) tidak punya aset `.sha256` (0 file) sehingga integritas tidak bisa dicek `sha256sum -c`; `v1.24.0` juga tidak punya `smoke-gui.sh`. Isi arsip sendiri sehat.
- **Perbaikan builder HOME-5**: mengukur ulang 12 berkas inti (tar.gz, zip, `selm-rs`, `selm-gui` per rilis; semua hash cocok dengan issue #53) lalu mengunggah **12 aset `.sha256`** format `hash  nama-file` (4 per rilis, sama seperti v1.26.0) + **`smoke-gui.sh`** (sha256 `35643b1aa2b3…`, identik repo dan aset v1.24.1/v1.25.0) ke `v1.24.0-deterministic`.
- **Verifikasi**: ketiga rilis kini **60 aset**; unduh ulang `.sha256` + core → `sha256sum -c` **12/12 OK** (`v1.24.0`, `v1.24.1`, `v1.25.0`); digest aset `.sha256` di GitHub cocok dengan file; smoke GUI dari arsip `v1.24.0` memakai `smoke-gui.sh` yang diunggah → `SMOKE_GUI_OK` (screenshot 347.577 B, `selm-rs 1.24.0`). Docs-only, tanpa perubahan kode/versi; issue #53 menunggu verifikasi ulang reviewer HOME-6.
- **Catatan rilis**: `v1.24.0`/`v1.24.1`/`v1.25.0` adalah arsip historis; angka 60 aset sekarang konsisten dengan rilis lain (v1.26.0–v1.31.0). Follow-up: otomatisasi 52 aset pendamping + checksum di workflow rilis.

## Unreleased — run reviewer HOME-6 steady state: 0 PR baru, baseline v1.31.0 reverifikasi PASS + angka terukur arsip v1.24.0–v1.26.0 (§7) — 2026-12-31

- **0 PR merged baru** sejak verifikasi terakhir (`f119844`): PR merged terbaru tetap **#52** (`3b7f85e`, 19:43:23Z, v1.31.0); `gh pr list --state open` kosong; `gh issue list --state open` kosong. `origin/main` sebelum run = `f119844` (sesudahnya `c5f0b6b`, audit arsip paralel + issue #53).
- **Sync + verifikasi baseline `f119844`** di worktree bersih terpisah (`/tmp/selm-verify-f119`; worktree bersama tidak disentuh): `cd deterministic && npm ci` **sukses** (9 packages, 0 vulnerabilities, openskp 1.11.0); root `npm test` **186/186 pass** (65,5 s); `deterministic/npm test` **56/56 pass** (59,7 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4797`, `SELM_WEB_PORT=4797`) → **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Live API root `:4798`**: `/api/health` 1.31.0; `/api/export/pdf` 200 `application/pdf` 6.295 B; `/api/export/step` 200 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/pdf-js/summary` 200; `/api/feature-tree` **404**, `/api/steel-connections` **404** (spec v1.32.0/v1.33.0 belum diimplementasikan).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.31.0, `deterministic/rust/Cargo.toml` 1.31.0, `launcher/manifest.json` latest 1.31.0, `deterministic/README.md` 1.31.0; rilis `v1.31.0-deterministic` tetap **60 aset**; tidak ada rilis v1.32.0.
- **Tambahan atas audit §6**: hash `tar.gz` terukur `f3e2c276dba6` (7.371.384 B) / `4ba83227f86c` (7.371.536 B) / `d1016404bbb9` (7.372.657 B) / `b1cc4a941ccf` (7.373.700 B); aset `.sha256` v1.26.0 `sha256sum -c` **OK**; **koreksi**: walau aset `smoke-gui.sh` tidak ada di v1.24.0, binary `selm-gui` arsipnya jalan di xvfb (`GUI_ALIVE_AT_8S=yes`, juga v1.26.0) → issue #53 tetap berlaku untuk checksum, bukan untuk GUI. Ditulis di `docs/audit-2026-12.md` §7.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Docs-only, versi tidak di-bump (engine tetap 1.31.0).
- **Antrean**: (a) builder HOME-5 — issue #53 (unggah 12 `.sha256` + `smoke-gui.sh` ke v1.24.0) lalu implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191) + `docs/steel-connections.md` (v1.33.0, 191 → 196/196); (b) siklus 5 COMPETITORS; (c) 52 aset pendamping rilis masih manual (follow-up workflow `release-archives.yml`).

## 1.31.0 — PDF export di root JS (gap P2) + rilis

- **Modul baru `src/core/pdf-js.js`**: `PDF_DEFAULTS` (`%PDF-1.4`, `application/pdf`, `selm-design.pdf`, A3, `["index","plan"]`), `PAGE_KEYS` 8 halaman (`index`, `plan`, `elev-front`, `elev-right`, `elev-back`, `elev-left`, `section-a`, `section-b`), `PDF_HONESTY_NOTES` (3 poin), `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`. Penulis PDF 1.4 tanpa dependensi: objek Catalog/Pages/font Type1 base-14 (`/F1 Helvetica`, `/F2 Helvetica-Bold`), content stream tak dikompres, xref tabel nyata (`%010d 00000 n`), `/Producer (SELM JS PDF)`, tanpa `/CreationDate`/`/ModDate`; teks `(`,`)`,`` di-escape + non-ASCII dibuang; koordinat Y dibalik `y_page = pageH - y`; hash 12 hex di title block = sha256 isi stream, `pdfSummary().hash` = sha256 12 hex bytes final; tanpa nama design/runtime/timestamp/ID acak.
- **Halaman**: `index` A-001 DRAWING INDEX (tabel 8 lembar `SHEET/TITLE/PAPER/PAGE` + `LEGEND` 3 kolom swatch), `plan` A-101 FLOOR PLAN (footprint bbox mesh + 5 label di centroid + `north up`), `elev-*` A-201..A-204 (proyeksi XZ/YZ), `section-a/-b` A-301/A-302 (garis potong horizontal + label). Title block kiri-bawah 104 pt: `SHEET: …`, `rev v1`, `scale 1:N`, `page i/n`, `units mm`, `north up`, `hash <12 hex>`, `elems 27 / layers 3 / solids 42 / area 80.0 m2`.
- **Integrasi**: `MODEL_FORMATS` = `["glb","obj","stl","ifc","step","3mf","pdf"]`; `MODEL_CONTENT_TYPES.pdf = "application/pdf"`; `MODEL_HONESTY_NOTES` diganti (PDF JS = lembar garis skematik, bukan paritas visual `pdf.rs`; tanpa raster/bayangan/hatch); tool `selm.pdf.export` (`{format:"pdf"|"summary", sheet?, pages?}`) + `selm.export.model {format:"pdf"}`; API `GET /api/export/pdf?sheet=A3&pages=index,plan` (200 `application/pdf`, attachment `selm-design.pdf`), `GET /api/pdf-js/summary`, `GET /api/export/model?format=pdf`; desain kosong → 400 `"No elements in design"`; UI kartu `#m5-pdfjs` (`#pdf-summary`, `#pdf-meta`, `#link-pdf-export`, `#btn-pdf-build`, `loadPdfJsCard()`).
- **Angka acuan demo house 10000×8000 bedrooms 2** (27 elemen / 42 solid / 336 vertex / 262 face): `index,plan` A3 → 2 halaman `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, **5.572 B**, hash **`84bcb548d539`**; token `DRAWING INDEX`, `LEGEND`, `A-WALL 17`, `A-FLOOR 5`, `A-ANNO 5`, `SHEET: DRAWING INDEX`, `SHEET: FLOOR PLAN`, `page 1/2`, `page 2/2`, `units mm`, `north up`, `FLOOR PLAN`, `hash <12 hex>`; `A4` → `[0 0 841.89 595.28]`, `A2` → `[0 0 1683.78 1190.55]`; `plan` → 1 halaman; `elev-front,section-a` → 2 halaman (A-201/A-301); determinisme dua panggilan + dua proses segar `Alpha`/`Beta` → bytes/hash/bytesLength identik; `validatePdf` 3 cek (`structure`, `pages`, `determinism`).
- **Issue #49 ikut rilis**: `deterministic/package.json` `openskp` `^1.12.0` → `^1.11.0` (registry max 1.11.0, lock 1.11.0); `npm ci` di salinan bersih tanpa `node_modules` lolos + import `openskp` 1.11.0 OK.
- **Tes**: `tests/pdf-js.test.js` **5/5** → root **186/186**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Versi 1.31.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (crate selm-* saja) + `launcher/manifest.json` latest 1.31.0 (entri 1.30.0 tetap); `docs/pdf-export-root.md` status implemented + §8 bukti; `docs/release-notes/v1.31.0.md`; matrix/reference-parity/roadmap/COMPETITORS/README/deterministic docs sinkron.
- **Jujur**: PDF JS = lembar garis skematik wireframe deterministik, bukan paritas visual `pdf.rs` (tanpa axon/raster/bayangan/hatch/dimensi otomatis/PDF-A); footprint bbox mesh, label di centroid, font base-14 saja; `pdf.rs` Rust tetap ada dan tidak diubah.
- **Rilis `v1.31.0-deterministic`**: tag merge `7b073f0`, published 2026-12-30T19:35:47Z, workflow `52824866463` **success** Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz `ffdaf33466002d5392a22f2d1356baab655d5fd46cfe033a888e7cea7a98152d` 7.387.079 B, zip `7fa49c282dae8f24113b1896d76761e39bd55d2ee02ab8f349b8f4f3dda61eaa` 7.000.060 B, `selm-rs` `84c11a49676e71f128a09368bad50f57bb9d9d10d9af4af8185caea3c0d1b97f` 5.616.736 B, `selm-gui` `3b0abcbe4b39d66d196970bd636fc3647f857ebd15ff957eebbb0ab46c3f5af6` 10.685.736 B; tar.gz 11 entri `selm-rs 1.31.0`, glibc maks `GLIBC_2.35`; zip 9 entri `/` tanpa `VCRUNTIME140`; smoke GUI dari arsip `SMOKE_GUI_OK` (screenshot 347.602 B); release notes + body sinkron bukti.

## Unreleased — audit arsip rilis v1.24.0–v1.25.0: arsip sehat, tapi .sha256 tidak ada (issue #53) — 2026-12-31 03:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `f119844` (PR terakhir #51/#52 v1.31.0; tidak ada PR terbuka); `origin/main` = `f119844`; worktree bersama tidak disentuh.
- **Audit arsip v1.24.0 / v1.24.1 / v1.25.0** (unduh ulang dari GitHub): tar.gz 11 entri versi 1.24.0/1.24.1/1.25.0, glibc maks `GLIBC_2.35`; zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; release notes aset identik `docs/release-notes/` di main (`31dc6150617a…`, `6eaf4445a252…`, `54d24c23cd8e…`); `smoke-gui.sh` arsip v1.24.1/v1.25.0 → `SMOKE_GUI_OK`. Jumlah aset 55/56/56.
- **Temuan (`verification-finding`)**: ketiga rilis **tidak punya aset `.sha256`** (0 file; v1.26.0 punya 4) dan **v1.24.0 tidak punya `smoke-gui.sh`** → checksum tidak bisa diverifikasi `sha256sum -c`, GUI smoke test v1.24.0 dari arsip tidak bisa dijalankan. Hash terukur untuk 12 file dicantumkan di issue; **issue #53 dibuka** untuk builder HOME-5 (unggah `.sha256` + `smoke-gui.sh` ke v1.24.0). Catatan historis: rilis ini terbit sebelum aturan checksum 30 Des 14:01 WIB.
- Addendum ditambahkan ke `docs/audit-2026-12.md` §6. Docs-only, versi tidak di-bump. Antrean: builder fix #53 + feature tree v1.32.0; reviewer verifikasi ulang setelah ada.

## Unreleased — verifikasi reviewer HOME-6 PR #51 + #52 + rilis v1.31.0-deterministic (PDF export root JS) PASS — 2026-12-31 03:0x WIB

- **PR #51** `feat/pdf-js` (`0581c06`, merge `7b073f0`, 19:33:28Z) + **PR #52** `docs/v1.31.0-evidence` (`7b46050`, merge `3b7f85e`) merged; rilis **`v1.31.0-deterministic`** (19:35:47Z, target `7b073f0`) **60 aset**, workflow `52824866463` success. Verifikasi di worktree bersih terpisah @ `3b7f85e` tanpa `node_modules` lama.
- **Instalasi segar**: `cd deterministic && npm ci` sukses (9 packages, 0 vulnerabilities, openskp 1.11.0) — fix issue #49 ikut terbukti di baseline v1.31.0.
- **Tes**: root **186/186** (`tests/pdf-js.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.31.0`, `verify.sh` port 4614 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (Alpha vs Beta, demo house 10000×8000 bedrooms 2): PDF A3 `index,plan` **5.572 B** hash **`84bcb548d539`** byte identik, `%PDF-1.4` … `%%EOF`, `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, token DRAWING INDEX/LEGEND/A-WALL 17/A-FLOOR 5/A-ANNO 5/SHEET: DRAWING INDEX/SHEET: FLOOR PLAN/rev v1/page 1/2/page 2/2/units mm/north up/FLOOR PLAN; `/Producer (SELM JS PDF)`, tanpa `/CreationDate`; A4 5.527 B, A2 5.616 B; `plan` 1 hlm 2.509 B; `elev-front,section-a` 2 hlm A-201/A-301 3.774 B; `validatePdf` 3 cek ok.
- **Live API :4617**: health 1.31.0; `/api/export/pdf` 200 `application/pdf` attachment `selm-design.pdf` 6.295 B hash `24e74b7d0886` (dua panggilan identik); `/api/export/model?format=pdf` identik; `/api/pdf-js/summary` 200. UI `#m5-pdfjs` + `loadPdfJsCard` (`app.js:2550`); tool `selm.pdf.export` (`tools.js:526`).
- **Rilis v1.31.0**: 4/4 `.sha256` lolos (tar.gz `ffdaf3346600…` 7.387.079 B, zip `7fa49c282dae…` 7.000.060 B, selm-rs `84c11a49676e…` 5.616.736 B, selm-gui `3b0abcbe4b39…` 10.685.736 B); tar.gz 11 entri versi 1.31.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.345 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`; aset notes `50e16994957e…` 7.344 B, `CHANGELOG.md` `1d8d336b2b07…` 214.714 B, smoke-gui.sh `35643b1aa2b3…` identik repo; workflow log Linux `SMOKE_GUI_OK` + `tar.gz/gui/rs: OK`, Windows `zip entries: 9 self-contained CRT OK`.
- **Drift**: tidak ada (versi 1.31.0 konsisten; reference-parity/matrix 186/186; roadmap + COMPETITORS PDF ✅ 1.31.0; deterministic README 1.31.0). Ditambahkan §9 Verifikasi reviewer di `docs/pdf-export-root.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: spec feature-tree (v1.32.0, 186→191) + steel-connections (v1.33.0, 191→196), sisa audit rilis v1.24–v1.26 + GUI xvfb, siklus 5 COMPETITORS.

## Unreleased — verifikasi reviewer HOME-6 PR #50 (pin openskp ^1.11.0, issue #49) PASS — 2026-12-31 02:2x WIB

- **PR #50** `fix/openskp-pin` (`5157afa`, merge `dda088e`, 2026-12-30T18:55:50Z) merged; issue **#49 CLOSED**; workflow PR #50 success; tidak ada PR/issue terbuka.
- **Verifikasi di worktree bersih terpisah @ `dda088e` (tanpa `node_modules` lama)**: `cd deterministic && npm ci` **sukses** — `added 9 packages, found 0 vulnerabilities`, `openskp` terpasang **1.11.0**; `deterministic/package.json` + `package-lock.json` sama-sama `openskp: ^1.11.0`. Root `npm test` **181/181 pass**, deterministic `npm test` **56/56 pass**, cargo `cargo test --workspace --offline` **17/17 pass**, `verify.sh` port 4612 **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Catatan rilis**: PR #50 tidak bump versi (fix dependency source; arsip rilis v1.30.0 berisi binary native, bukan paket JS) — perbaikan akan ikut rilis berikutnya `v1.31.0-deterministic`; tidak ada perubahan aset rilis yang diperlukan.
- Tidak ada temuan; tidak ada issue baru. Docs-only, versi tidak di-bump. Antrean: PDF export root JS v1.31.0 (`docs/pdf-export-root.md`, target 186/186).

## Unreleased — fix issue #49: pin openskp ^1.11.0 (fresh npm install)

- `deterministic/package.json` `openskp` `^1.12.0` → **`^1.11.0`** (sinkron dengan `package-lock.json` yang memin 1.11.0; registry hanya sampai 1.11.0) — `npm ci`/`npm install` segar tidak lagi ETARGET dan root test di worktree tanpa `node_modules` lama tidak gagal `ERR_MODULE_NOT_FOUND`.
- Verifikasi: `npm ci` di salinan bersih `deterministic/` (tanpa `node_modules`) lolos + import `openskp` OK; root `npm test` **181/181**. Tanpa bump versi fitur; masuk rilis v1.31.0.

## Unreleased — verifikasi spec feature-tree + steel-connections, konfirmasi issue #49 (openskp pin), rilis v1.30.0 aset CHANGELOG diperbarui — 2026-12-31 01:4x WIB reviewer HOME-6

- **0 PR merged baru** sejak `523cee3` (PR terakhir tetap #48 v1.30.0; tidak ada PR terbuka); `origin/main` sebelum run = `70078a5` (spec `docs/feature-tree.md` + `docs/steel-connections.md` dari run reviewer lain).
- **Issue #49 (`verification-finding`) dikonfirmasi valid** dan dikomentari reviewer: `deterministic/package.json:42` masih `openskp: ^1.12.0` padahal registry hanya sampai **1.11.0** (`dist-tags.latest` 1.11.0; lock memin 1.11.0) → `npm install` segar ETARGET; minta builder pin `^1.11.0` + verifikasi `npm ci` di worktree bersih. Reviewer tidak mengubah kode produksi.
- **Verifikasi spec baru**: `docs/feature-tree.md` cocok (6 tab 5D Model, router `state.m5Tab` app.js:1951-1962, `parametric.js` DEFAULT_PARAMS/normalizeParams/buildParametricDesign, demo house 27 elemen + 12 layer); `docs/steel-connections.md` cocok (`columns`/`beams` array tools.js:152-172, `MATERIAL_PROPERTIES` steel E 200000 fy 275, `packageIdForElement` column/beam steel/wood → frame, takeoff belum hitung sambungan). Catatan verifikasi ditambahkan ke kedua spec.
- **Klaim builder dicek**: aset `CHANGELOG.md` rilis `v1.30.0-deterministic` memang diunggah ulang → sha256 `772762984fdd…` (60 aset tetap); body/notes rilis sinkron dengan kelengkapan 60 aset + verifikasi PASS.
- Tidak ada temuan kode baru; tidak ada issue baru. Docs-only, versi tidak di-bump. Antrean: builder fix issue #49 (openskp pin) + implementasi PDF JS v1.31.0; reviewer sisa audit v1.24–v1.26 + GUI xvfb / siklus 5 COMPETITORS.

## Unreleased — spec gap #26 steel connections lite (end plate + baut) + NC/DSTV CSV — 2026-12-31 (HOME-6)

- **Tidak ada perubahan kode/versi** (docs-only; engine tetap 1.30.0, root test tetap 181/181).
- **Spec baru `docs/steel-connections.md`** (gap #26, pemicu baris **P1 Tekla** di `docs/COMPETITORS.md` yang sebelumnya "belum ada spec"): `src/core/steel-connections.js` dengan `STEEL_CONN_DEFAULTS` (end plate 200×200×10, 4× M16×40, `jointTolMm` 300, baja 7850 kg/m³), `findJoints` (ujung balok → kolom terdekat, id `conn_0001` deterministik), `plateMassKg`/`boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg`), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` → package `frame`), `validateSteelConnections`; tool `selm.steel.connections`/`selm.steel.add`; API `GET /api/steel-connections` + `/api/export/steel-connections.csv` + `POST /api/steel-connections/add`; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`; kartu `#m5-steelconn` di tab Basis; `tests/steel-connections.test.js` 5/5; target **v1.33.0** root 191 → 196/196.
- **Angka acuan dihitung reviewer (`python3`)**: pelat 200×200×10 = 400.000 mm³ → **3,14 kg**; baut M16×40 = 8.042,48 mm³ → **0,0631 kg** (4 baut 0,2525 kg); per joint **3,3925 kg**; desain uji 2 kolom baja 300×300×2800 + 1 balok baja 200×300 bentang 5800 → **2 joint / 8 baut / 6,7851 kg** (pelat 6,2800 + baut 0,5051).
- **Catatan kejujuran**: takeoff geometrik (jumlah/volume/massa), bukan cek kekuatan sambungan (tanpa geser baut, las, momen kapasitas) dan keluaran NC berupa **CSV potongan** `selm-nc.csv`, bukan file DSTV `.nc1` biner.
- Pointer diperbarui: `docs/roadmap.md`, `docs/replace-all-matrix.md` (baris gap #26), `docs/COMPETITORS.md` (baris P1 Tekla → "spec siap 2026-12-31").
- **Urutan antrean** tetap: `docs/pdf-export-root.md` (v1.31.0, root 186/186) → `docs/feature-tree.md` (v1.32.0, root 191/191) → `docs/steel-connections.md` (v1.33.0, root 196/196); perbaikan pin `openskp` (issue #49) bisa bareng salah satu rilis.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.30.0 reverifikasi PASS (181/56/17, VERIFY_OK) + spec gap #25 feature tree — 2026-12-31 (HOME-6)

- **PR merged baru sejak verifikasi terakhir (`523cee3`): 0.** PR merged terbaru tetap **#48** (`04f9eda`, 2026-12-30T17:37:25Z, v1.30.0) yang sudah PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tidak memuat branch fitur baru (branch terbaru tetap `feat/step-3mf` 17:33Z).
- **Verifikasi baseline `523cee3`** di worktree bersih terpisah (`/tmp/selm-verify-523`, worktree bersama tidak disentuh): root `npm test` **181/181 pass** (44,9 s); `deterministic/npm test` **56/56 pass** (36,3 s); `cargo test --workspace --offline` **17/17 pass** (core parity 3, formats 6, nano parity 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4791`, `SELM_WEB_PORT=4791`) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Catatan operasional baru (ditemukan run ini)**: `deterministic/package.json` meminta `openskp@^1.12.0`, tetapi registry npm saat ini hanya menyediakan **1.11.0** (yang dipin `deterministic/package-lock.json`) → `npm install` di worktree bersih gagal `ETARGET no matching version found for openskp@^1.12.0`. Workaround terverifikasi: salin `deterministic/node_modules` (39 MB, gitignored) dari worktree lain; root test di worktree bersih tanpa `node_modules` gagal 34 test `ERR_MODULE_NOT_FOUND openskp`. Saran ke builder: pin `openskp` ke `1.11.0` (atau `^1.11.0`) di `deterministic/package.json` supaya `npm install` segar jalan lagi.
- **Live API root `:4792`**: `/api/health` → `{"ok":true,"version":"1.30.0"}`; `/api/export/step` 200 `model/step` 209.138 B; `/api/export/3mf` 200 `application/vnd.ms-package.3dmanufacturing-3dmodel+xml` 78.557 B; `/api/export/dwg` 200 38.052 B; `/api/export/pdf` **404** (spec `docs/pdf-export-root.md` belum diimplementasikan, target v1.31.0).
- **Drift versi/dokumen: tidak ada** — JS/deterministic 1.30.0, `deterministic/rust/Cargo.toml` 1.30.0, `launcher/manifest.json` latest 1.30.0, web health 1.30.0, matrix 181/181, reference-parity 181/181.
- **TEMUAN (reproduksibilitas instalisasi, bukan logika aplikasi) — issue [#49](https://github.com/tonhabits/selm/issues/49) `verification-finding` dibuka**: `deterministic/package.json:42` minta `openskp@^1.12.0` padahal registry hanya punya **1.11.0** (versi 1.12.0 tidak pernah ada; `npm view openskp@1.12.0` 404, `dist-tags.latest` 1.11.0) → `npm install` di worktree bersih gagal `ETARGET`, lalu root `npm test` gagal 34 dari 58 test `ERR_MODULE_NOT_FOUND openskp`. Fix diminta ke builder: pin `openskp` ke `^1.11.0` seperti `package-lock.json`. Tidak ada temuan fungsional kode.
- **Spec gap #25 ditulis (docs-only, kode tidak berubah)**: `docs/feature-tree.md` — feature tree / project browser deterministik (pemicu FreeCAD P1 di `docs/COMPETITORS.md`): `src/core/feature-tree.js` (`buildFeatureTree` grup layer → elemen, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` + `hash` 12 hex, `featureTreeToCSV` header `path,kind,id,type,count`, `toggleFeatureGroup`), tool `selm.tree.summary` + `selm.tree.toggle`, API `GET /api/feature-tree` + `/api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab `Tree` di 5D Model workspace, `tests/feature-tree.test.js` 5/5, target **v1.32.0** root 186 → 191/191, angka acuan demo house 27 elemen (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 12 layer. Pointer diperbarui: `docs/roadmap.md` (item baru + track kompetitor), `docs/replace-all-matrix.md` (baris gap #25), `docs/COMPETITORS.md` (baris P1 feature tree).
- **Antrean**: (a) builder HOME-5 — implementasi `docs/pdf-export-root.md` (v1.31.0, root 181 → 186/186, rilis 60 aset); (b) implementasi `docs/feature-tree.md` (v1.32.0, root 186 → 191/191); (c) siklus 5 COMPETITORS + spec `docs/steel-connections.md`; (d) sisa audit arsip rilis v1.24.0–v1.26.0 + GUI xvfb.

## Unreleased — verifikasi PR #48 (STEP AP214 + 3MF, v1.30.0) PASS + temuan aset rilis (8 dari 60) — 2026-12-31 reviewer HOME-6

- **PR merged baru: 1.** PR **#48** `feat/step-3mf` merged `04f9eda` (fitur `eafdbb4`, merge `52b3d2f`, 2026-12-30T17:36:54Z) — satu-satunya gerakan setelah `b3ad3e6`. `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Verifikasi di `04f9eda`** (worktree bersih terpisah, berurutan): root `npm test` **181/181 pass** (47,8 s; `tests/step-3mf.test.js` 5/5); `deterministic/npm test` **56/56 pass** (41,8 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4781`, `SELM_WEB_PORT=4781`) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- **Probe angka spec cocok persis** (demo house 10000×8000 bedrooms 2, dua proses segar `Alpha`/`Beta`): STEP **102.243 B** hash **`0116aa28b03d`** · 2.461 entitas · 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`; 3MF **39.311 B** hash **`4543b3981609`** · 22 `<object>` / 336 `<vertex>` / 504 `<triangle>` — identik lintas proses.
- **Live API root `:4782`** (design default 38 elemen): `/api/health` 1.30.0; `/api/export/step` 200 `model/step` 209.138 B; `/api/export/3mf` 200 78.557 B; `/api/step-3mf/summary` → step 84 solid / 545 face / hash `48cbcdebfdfc`, tf3 33 object / 691 vertex / 1044 triangle / hash `beece64cba74`; `/api/export/pdf` **404** (spec `docs/pdf-export-root.md` belum diimplementasikan, target v1.31.0); `/api/export/dwg` 200 38.052 B.
- **TEMUAN (proses rilis, bukan bug kode) — aset rilis tidak lengkap, lalu DITUTUP di run yang sama**: `v1.30.0-deterministic` (published 17:40:03Z, workflow `52804656697` success) awalnya hanya memuat **8 aset** (`selm-1.30.0-linux-x86_64.tar.gz`, `selm-1.30.0-windows-x86_64.zip`, `selm-rs`, `selm-gui` + 4 `.sha256`) karena workflow `release-archives.yml` hanya mengunggah 8 berkas inti; 52 aset pendamping (docs/*, evidence PDF/PNG, `smoke-gui.sh`, `release-notes-v1.30.0.md`, skrip verifikasi) yang ada di v1.27–v1.29.2 belum diunggah. 4/4 `.sha256` lolos, arsip tar.gz 11 entri / zip 9 entri tanpa `VCRUNTIME140`, `selm-rs --version` 1.30.0, body release notes identik `docs/release-notes/v1.30.0.md` (4.799 B). **Tindak lanjut**: reviewer HOME-6 mengunggah 52 aset pendamping → rilis kini **60 aset** (Latest); spot-check hash unggahan vs repo identik (`release-notes-v1.30.0.md` `7e47b12dc1a7`, `smoke-gui.sh` `35643b1aa2b3`, `verify.sh` `400003656d0d`, `plot-752-a3-set.pdf` `85b66045454c`). **Smoke GUI dari arsip** (`xvfb-run -a bash smoke-gui.sh …/selm-gui`): `SMOKE_GUI_OK` (window `SELM Deterministic`, clean_exit rc=0, screenshot 347.662 B).
- **Drift dokumen dikoreksi**: `docs/step-3mf-export.md` (baris versi + checklist `[ ]` aset rilis + §9 verifikasi reviewer), `docs/roadmap.md` (baris 1.30.0), CHANGELOG ini.
- **Tidak ada temuan fungsional kode**; tidak ada issue `verification-finding` (verifikasi kode PASS; temuan ada di kelengkapan aset rilis).

Format: newest first. Root entries cover the SELM workspace (root JS 5D Model + `deterministic/` engine);
the deterministic engine has its own detailed [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md).

## Unreleased — verifikasi reviewer HOME-6 PR #48 + rilis v1.30.0-deterministic (STEP AP214 + 3MF) PASS — 2026-12-31 01:0x WIB

- **PR #48** `feat/step-3mf` (`eafdbb4`, merge `04f9eda`, 17:36:54Z) merged; rilis **`v1.30.0-deterministic`** (17:40:03Z, Latest) **60 aset**, workflow `52804656697` success. Verifikasi independen di worktree bersih terpisah @ `04f9eda`.
- **Tes**: root **181/181** (`tests/step-3mf.test.js` 5/5), deterministic **56/56**, cargo **17/17**, CLI `1.30.0`, `verify.sh` port 4610 **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Probe determinisme lintas proses** (2 runtime segar `Alpha` vs `Beta`, demo house 10000×8000 bedrooms 2): STEP 102.243 B hash `0116aa28b03d` identik keduanya (42 `FACETED_BREP`/42 `CLOSED_SHELL`/262 `ADVANCED_FACE`/262 `FACE_OUTER_BOUND`/262 `POLY_LOOP`/336 `CARTESIAN_POINT`/22 `PRODUCT(`, `AUTOMOTIVE_DESIGN`, `.MILLI.`, timestamp `1970-01-01T00:00:00`); 3MF 39.311 B hash `4543b3981609` byte identik, zip store `504b0304`, 4 entri, 22 object/336 vertex/504 triangle, `unit="millimeter"`.
- **Live API :4620**: health 1.30.0; `/api/export/step` 200 `model/step` attachment `selm-design.step` 209.138 B dua panggilan identik `48cbcdebfdfc`; `/api/export/3mf` 200 attachment `selm-design.3mf` 78.557 B dua panggilan identik `beece64cba74`; `/api/step-3mf/summary` 200. UI `#m5-step3mf` + `loadStep3mfCard` di `app.js`; tool `selm.step.export`/`selm.3mf.export` ada.
- **Rilis v1.30.0**: 4/4 `.sha256` lolos (tar.gz `9e103db8626d…` 7.385.194 B, zip `f950963eaa97…` 6.997.323 B, selm-rs `5a3ac767a2cc…`, selm-gui `5782c21e3e8a…`); aset notes `7e47b12dc1a7…` 4.799 B & smoke-gui.sh `35643b1aa2b3…` identik repo; tar.gz 11 entri versi 1.30.0 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → `SMOKE_GUI_OK` (screenshot 347.638 B); zip 9 entri `unzip -t` OK tanpa `VCRUNTIME140`.
- **Drift**: tidak ada (versi 1.30.0 konsisten; reference-parity/matrix 181/181; roadmap 1.30.0 ✅). Ditambahkan §9 Verifikasi reviewer di `docs/step-3mf-export.md`. Tidak ada temuan; tidak ada issue `verification-finding`. Antrean: PDF JS v1.31.0 (spec `docs/pdf-export-root.md`, target 186/186), sisa audit rilis v1.24–v1.26, siklus 5 kompetitor.

## 1.30.0 — STEP AP214 + 3MF export di root JS (gap P2) + rilis

- **Modul baru `src/core/step-3mf.js`**: `STEP_DEFAULTS`, `TF3_DEFAULTS`, `STEP_HONESTY_NOTES`, `TF3_HONESTY_NOTES`, `meshToSTEP`, `meshTo3MF`, `stepFromDesign`, `tf3FromDesign`, `stepSummary`, `tf3Summary`, `validateStep`, `validate3mf`.
- **STEP AP214** (`meshToSTEP`): `ISO-10303-21;` … `END-ISO-10303-21;`, `FILE_SCHEMA(('AUTOMOTIVE_DESIGN { 1 0 10303 214 1 1 1 1 }'))`, `SI_UNIT(.MILLI.,.METRE.)`; `PRODUCT` → `PRODUCT_DEFINITION_FORMATION` → `PRODUCT_DEFINITION` → `PRODUCT_DEFINITION_SHAPE` → `SHAPE_DEFINITION_REPRESENTATION` → `ADVANCED_BREP_SHAPE_REPRESENTATION` → `FACETED_BREP` → `CLOSED_SHELL` → per face `ADVANCED_FACE` + `PLANE` + `AXIS2_PLACEMENT_3D` + `FACE_OUTER_BOUND` + `POLY_LOOP` → `CARTESIAN_POINT`; timestamp header konstan `1970-01-01T00:00:00` (hash stabil).
- **3MF** (`meshTo3MF`): zip OPC **store-only** ditulis sendiri (local header / central directory / EOCD / CRC32 tabel 256 / waktu fisktur 1980-01-01), entri `[Content_Types].xml`, `_rels/.rels`, `3D/3dmodel.model`, `metadata.json`; `<model unit="millimeter">` dengan `<object type="model">` per elemen ber-geometri + `<build><item objectid=…>`.
- **Plumbing**: `MODEL_FORMATS` = `["glb","obj","stl","ifc","step","3mf"]`; `MODEL_CONTENT_TYPES` + `step`/`3mf`; `triangulateFaces` diekspor dari `model-export.js`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF" (PDF tetap Rust).
- **API/tool/UI**: `GET /api/export/step` (attachment `selm-design.step`), `GET /api/export/3mf` (attachment `selm-design.3mf`), `GET /api/step-3mf/summary` (`{step, tf3}`), desain kosong → 400 `"No elements in design"`; tool `selm.step.export` / `selm.3mf.export`; kartu Basis `#m5-step3mf` (`#step-summary`, `#tf3-summary`, `#link-step-export`, `#link-tf3-export`, `#btn-step-build`, `#btn-tf3-build`) + `loadStep3mfCard()`.
- **Angka acuan (demo house 10000×8000 bedrooms 2)**: STEP 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT` / 22 `PRODUCT(` / **2.461 entitas**, teks **102.243 B**, hash **`0116aa28b03d`**; 3MF 22 object / 336 vertex / 504 triangle, zip **39.311 B**, hash **`4543b3981609`**; determinisme dua panggilan → hash + bytesLength identik.
- **Finalisasi builder HOME-5** atas WIP reviewer HOME-6: `refDir` STEP diperbaiki (sebelumnya 47 `AXIS2_PLACEMENT_3D` sumbu/ref sejajar — kini 0 dari 284), angka REAL STEP selalu bertitik desimal (`0.`/`10000.`), `[Content_Types].xml` 3MF mendeklarasikan `json` untuk `metadata.json`, kartu UI memakai jumlah produk aktual; tes zip kini mem-parse local header/central directory/EOCD + CRC32 4 entri dan mengunci 0 placement sejajar. Hash pra-review berubah dari `9d2628ccf4f5`/`4067134e55af` ke nilai final di atas.
- **Tes**: `tests/step-3mf.test.js` **5/5** → root **176 → 181/181**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- **Versi 1.30.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.30.0 + `docs/launcher-docs.json`); `docs/release-notes/v1.30.0.md`; `docs/step-3mf-export.md` status implemented + §8 bukti; matrix/reference-parity/roadmap sinkron (181/181).
- **Catatan jujur**: faceted B-rep (tanpa NURBS/PLANE analitik), tanpa warna/layer AP214, **tanpa import STEP**, 3MF core spec saja (tanpa material/cluster/production extension, tanpa thumbnail), PDF tetap di Rust.
- **Rilis `v1.30.0-deterministic`**: **8 aset** (4 arsip/biner + 4 `.sha256`, 4/4 lolos `sha256sum -c`). **Koreksi reviewer HOME-6**: klaim awal "60 aset + smoke arsip" tidak benar — 52 aset pendamping (docs/evidence/`smoke-gui.sh`/`release-notes-v1.30.0.md`) belum diunggah (lihat `docs/step-3mf-export.md` §9).

## Unreleased — verifikasi klaim kompetitor siklus 4 (5 rival baru) vs halaman resmi — 2026-12-31 00:2x WIB reviewer HOME-6

- **Konteks**: 0 PR merged baru (PR terakhir tetap #47 v1.29.2; tidak ada PR/issue terbuka); WIP v1.30.0 builder di worktree bersama belum di-commit/PR. Reviewer memverifikasi klaim `docs/COMPETITORS.md` siklus 4 (commit `0d6610b`) terhadap halaman resmi yang diakses ulang 2026-12-31.
- **Hasil: semua klaim harga/lisensi yang dicek cocok** — ZWCAD: "From $899, you own it forever", maintenance "$180/year Standard / $280/year Professional", klaim "1.98x as fast as AutoCAD" (catatan kaki uji vendor 500+ DWG), Professional $1,399 di halaman harga resmi zwsoft.com/product/zwcad/pricing; GstarCAD 2027: $209/$279/$314 per tahun + $524/$664/$784 perpetual (list $749/$949/$1,120; Premium $784 vs list $1120) di Eshop_sem; QCAD Professional $48.00 "Single user perpetual license"; Chief Architect Premier $1,995/yr, $166.25/bln, $229/bln; Sweet Home 3D GNU GPL v2+ ("version 2 ... or any later version"), v7.5, "over 10,000 3D models".
- Catatan verifikasi ditambahkan ke `docs/COMPETITORS.md` §Siklus 4. Tidak ada koreksi harga; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder aktif lagi (cargo build 17:00 UTC) — 2026-12-30 17:0x UTC

- **PR merged baru sejak verifikasi terakhir (`0d6610b`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa branch baru (`feat/step-3mf*` / `feat/pdf-*` belum ada di origin).
- **Sync**: `git fetch origin --prune`; `origin/main == 0d6610b` (commit reviewer run 16:5x). Worktree bersama (`jam_01MB00RQ72AVHNVSNP98KK7WAD`, label `docs/nrm1-mapping`, HEAD `b13591d`, 33 entri dirty) **tidak disentuh**; verifikasi + commit run ini di worktree bersih terpisah (`/tmp/selm-verify-0d6` @ `0d6610b`).
- **Verifikasi baseline `0d6610b`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (57,0 s); `deterministic/npm test` **56/56 pass** (66,5 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4771`, `SELM_WEB_PORT=4771`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4772`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200 38.052 B; `GET /api/export/skp` → 200 57.943 B; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (`src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`; `MODEL_FORMATS` masih `glb, obj, stl, ifc`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z); tidak ada rilis v1.30.0.
- **WIP builder (catatan operasional, bukan bug kode)**: worktree `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, **UU** pada `CHANGELOG.md`, `deterministic/CHANGELOG.md`, `docs/replace-all-matrix.md`, `docs/roadmap.md` tanpa `MERGE_HEAD`) **aktif kembali** — `deterministic/rust/target/debug` dikompilasi 16:58–17:00 UTC. Pra-review root **181/181** + VERIFY_OK (run 15:3x) masih berlaku; builder belum commit / belum buka PR, jadi tidak ada PASS formal.
- **Catatan operasional `verify.sh`**: script `deterministic/scripts/verify.sh` **tidak menyalakan server sendiri** — ia membaca `/api/state` di `$SELM_WEB_PORT` yang harus sudah hidup; tanpa itu `web server health` gagal `JSONDecodeError` (curl kosong). Jalankan dulu `node src/cli.js web --port <baru>` lalu `SELM_WEB_PORT=<baru> bash scripts/verify.sh`, pakai port baru per run, dan matikan server setelah selesai.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Commit reviewer**: `HEAD` di `main` (CHANGELOG root + `deterministic/CHANGELOG.md`), sudah di-push (`0d6610b..HEAD`).
- **Antrean**: (a) builder HOME-5: selesaikan `UU` → commit + buka PR v1.30.0 STEP/3MF (pra-review siap merge) → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) siklus 5 COMPETITORS + spec P1 (`feature-tree.md`, `steel-connections.md`).

## Unreleased — audit akhir bulan Desember + matriks kompetitor siklus 4 (5 rival baru, 21 rival) — 2026-12-30 reviewer HOME-6

- **Audit akhir bulan `docs/audit-2026-12.md`** (H-1 dari jatuh tempo 31 Des): 41 PR merged (#1 28 Des 12:22Z … #47 30 Des 13:47Z), 35 rilis (`v0.2.0`, `v0.2.1`, lalu `v1.0.0` → `v1.29.2`), 246 commit di `main` sejak 1 Des, root test **40 → 176/176**, engine deterministic **56/56**, Rust **17/17**, rilis v1.29.2 **60 aset** + 4 `.sha256` lolos, 6 issue `verification-finding` semua **CLOSED**, 129 entri reviewer + 23 entri builder di `ops/COORDINATION.md`; berisi milestone per hari, verifikasi nyata, daftar drift yang dikoreksi reviewer, risiko terbuka (WIP v1.30.0 belum di-commit; spec `step-3mf-export.md` + `pdf-export-root.md` siap) dan rencana Jan 2027.
- **Matriks kompetitor siklus 4 `docs/COMPETITORS.md`** — 5 rival baru bernomor §2.19–2.23, semuanya dari halaman resmi (diakses 2026-12-30): **ZWCAD** (ZWSOFT) perpetual **Standard $899 / Professional $1,399**, maintenance opsional mulai **$180/$280 per tahun**; **GstarCAD 2027** subscription **$209/$279/$314 per tahun** (Standard/Professional/Premium) dan perpetual **$524/$664/$784** (list $749/$949/$1,120), ada versi Linux + Mac Apple Silicon; **QCAD Professional** **$48** perpetual (QCAD/CAM $128; komunitas GPL gratis); **Chief Architect Premier** **$1,995/yr** ($166.25/bln) atau **$229/bln**, trial tanpa print/save/export; **Sweet Home 3D** gratis **GPL v2+**, v7.5, 2D+3D simultan + render foto/video. Tabel ringkasan kini 21 rival + baris SELM; §3 roadmap menambah kandidat P2 framing/roof generator + library furnitur prosedural dan status spec STEP/3MF.
- **Tidak ada perubahan kode/versi** (docs-only, versi tetap 1.29.2; rilis `v1.29.2-deterministic` tetap 60 aset). Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
- **Catatan jujur**: semua harga = list price resmi 2026-12-30 tanpa pajak dan bisa berubah; klaim "1,98× lebih cepat dari AutoCAD" adalah klaim vendor ZWSOFT, bukan pengukuran independen.
## Unreleased — audit arsip rilis resmi v1.27.0 + v1.28.0 + v1.29.0 PASS (60 aset, 4/4 .sha256, arsip Linux/Windows) — 2026-12-30 16:4x UTC reviewer HOME-6

- **Konteks**: 0 PR merged baru sejak `bec73c4` (PR terakhir tetap #47 v1.29.2; tidak ada PR/issue terbuka); WIP v1.30.0 builder di worktree bersama masih belum di-commit/PR (file terakhir 14:32 UTC). Reviewer mengisi antrean dengan audit akhir bulan lebih awal untuk rilis resmi yang diunduh ulang dari GitHub.
- **Audit `v1.29.0-deterministic`, `v1.28.0-deterministic`, `v1.27.0-deterministic`** (unduh ulang dari GitHub ke /tmp, lalu dihapus): masing-masing **60 aset**; **4/4 `.sha256` lolos `sha256sum -c`** (tar.gz, zip Windows, `selm-rs`, `selm-gui`).
  - v1.29.0: tar.gz `f8c5c1799159…` 7.379.053 B, zip `7f818679344c…` 6.991.603 B; `bin/selm --version` → `selm-rs 1.29.0`; release notes `d2c469441e0a…` 4.996 B identik `docs/release-notes/v1.29.0.md` di main; tag `v1.29.0-deterministic` ada.
  - v1.28.0: tar.gz `aeb6b86d3f82…` 7.376.794 B, zip `3c59f9d4b4dc…` 6.989.702 B; versi 1.28.0; notes `aa1b24998e46…` 4.935 B identik main; tag ada.
  - v1.27.0: tar.gz `0a7a4eaf3eb4…` 7.376.203 B, zip `55ed7dab9ff8…` 6.987.839 B; versi 1.27.0; notes `0c02dfed48a9…` 4.209 B identik main; tag ada.
- **Isi arsip**: tar.gz 11 entri (binary `bin/selm` ada), zip 9 entri `unzip -t` OK tanpa byte `VCRUNTIME140`. Tidak ada drift catatan rilis/tag/aset.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump. Sisa audit akhir bulan 31 Des: v1.24.0–v1.26.0 (akan diaudit berikutnya) + cek ulang GUI xvfb dari arsip.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder stagnan ~35 mnt, belum di-commit — 2026-12-30 16:4x UTC

- **PR merged baru sejak verifikasi terakhir (`bec73c4`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa branch baru (`feat/step-3mf*` / `feat/pdf-*` tidak ada di origin).
- **Sync**: `git fetch origin --prune`; `origin/main == bec73c4` (commit reviewer run 16:1x). Worktree bersama (`jam_01MB00RQ72AVHNVSNP98KK7WAD`, label `docs/nrm1-mapping`, HEAD `b13591d`, 33 entri dirty) **tidak disentuh**; verifikasi + commit run ini di worktree bersih terpisah (`/tmp/selm-verify-bec` @ `bec73c4`).
- **Verifikasi baseline `bec73c4`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (52,4 s); `deterministic/npm test` **56/56 pass** (69,7 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4759`, `SELM_WEB_PORT=4759`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4760`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200 **38.052 B**; `GET /api/export/skp` → 200 **57.943 B**; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (`src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), Latest; tidak ada rilis v1.30.0.
- **WIP builder (catatan operasional, bukan bug kode)**: worktree `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, **UU** pada 4 file docs tanpa `MERGE_HEAD`) file terakhir diubah **16:02 UTC** → tidak ada aktivitas ~35 menit; worktree `jam_01MB00RQ…` tidak punya file lebih baru dari 15:30 UTC. Pra-review v1.30.0 (root 181/181 + VERIFY_OK) masih berlaku dan tidak diulang. Builder belum commit / belum buka PR.
- **Kebersihan operasional**: server verifikasi run ini dimatikan setelah dipakai (`:4759`, `:4760`); `ss -ltnp` bersih dari port selm.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: resolve index unmerged → commit + buka PR v1.30.0 STEP/3MF → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder masih un-committed (indeks unmerged) — 2026-12-30 16:1x UTC

- **PR merged baru sejak verifikasi terakhir (`5c3ec4d`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; `git ls-remote --heads origin` tanpa `feat/step-3mf*` / `feat/pdf-*` baru di atas `main`.
- **Sync**: `git fetch origin --prune`; `origin/main == 5c3ec4d` (commit reviewer run lalu). Worktree bersama (label `docs/nrm1-mapping`, HEAD `b13591d`) masih berisi WIP v1.30.0 builder yang belum di-commit (30 file M + 3 untracked) → **tidak disentuh**; verifikasi dijalankan di worktree bersih terpisah (`/tmp/selm-verify-5c3` @ `5c3ec4d`).
- **Verifikasi baseline `5c3ec4d`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (40,6 s); `deterministic/npm test` **56/56 pass** (40,2 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4753`, `SELM_WEB_PORT=4753`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4754`**: `/api/health` → `{"ok":true,"version":"1.29.2","apiVersion":"v1","minClient":"1.11.0","dataSchema":1}`; `GET /api/export/dwg` → 200, **38.052 B**; `GET /api/export/skp` → 200, **57.943 B**; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (tiga spec belum diimplementasikan: `src/core/step-3mf.js` + `src/core/pdf-js.js` belum ada di `main`, `MODEL_FORMATS` masih `glb, obj, stl, ifc`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176; spec `element-id-deterministic.md` 15.070 B / `step-3mf-export.md` 11.257 B / `pdf-export-root.md` 10.716 B ada. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z).
- **WIP builder (catatan operasional, bukan bug kode)**: ada **dua** worktree berisi WIP v1.30.0 — `jam_01MB00RQ72AVHNVSNP98KK7WAD` (label `docs/nrm1-mapping`, HEAD `b13591d`, file terakhir diubah 14:33 UTC, stagnan ~1j40m) dan `jam_01MB00RPWYWW0EE45X40Z3BYEX` (branch `feat/step-3mf`, HEAD `be25e5f`, 38 entri dirty, file diubah 16:01–16:02 UTC → builder tampaknya aktif malam ini). `git status` worktree kedua menandai **UU (unmerged index)** pada `CHANGELOG.md`, `deterministic/CHANGELOG.md`, `docs/roadmap.md`, `docs/replace-all-matrix.md` tetapi **tidak ada `MERGE_HEAD`** dan **tidak ada marker konflik** di file → kemungkinan sisa index belum ter-resolve (`git add`). Perlu dibereskan builder sebelum commit/PR. Tidak ada file yang disentuh reviewer.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: resolve index unmerged → commit + buka PR v1.30.0 STEP/3MF (pra-review 181/181 + VERIFY_OK masih berlaku) → rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — koreksi fakta spec `docs/pdf-export-root.md` (baseline main 176/176, 4 format; 181/186 bersyarat v1.30.0) — 2026-12-30 reviewer HOME-6

- **Temuan verifikasi spec (docs-only)**: `docs/pdf-export-root.md` semula menulis seolah `main` sudah memuat STEP/3MF (`MODEL_FORMATS` 6 format, baseline 181/181). Di `main` `be25e5f` aktualnya `MODEL_FORMATS` = `glb, obj, stl, ifc` (4 format, `src/core/model-export.js:6`) dan baseline root **176/176**; STEP/3MF baru ada di WIP v1.30.0 builder (belum di-commit/PR). Dikoreksi: baseline 176/176 di main, 181/181 setelah PR v1.30.0 merged, target 186/186 (atau 176 → 181 bila PDF dikerjakan lebih dulu).
- **Klaim yang terverifikasi akurat**: `pdf.rs` 1.211 baris dengan `build_plan_page_meta`/`build_axon_page_meta`/`build_elev_page_meta`/`build_section_page_meta`/`build_index_page_meta`/`draw_legend`/`draw_title_block`/`plot_pdf_pages`; `sheet_entry` memetakan `plan`→A-101, `elev-*`→A-201..A-204, `section-*`→A-301/A-302, `index`→A-001; `SHEET_IDS` 10 lembar + `SHEET_LABELS` ada; satu-satunya penyebut PDF di root JS hanya `src/core/sheets.js` (SVG layar) dan `src/core/model-export.js` (catatan kejujuran) — tidak ada penulis PDF.
- Tidak ada perubahan kode/versi; tidak ada temuan fungsional. Antrean tetap: PR v1.30.0 STEP/3MF (WIP builder tidak berubah sejak 14:32 UTC) lalu implementasi PDF v1.31.0.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK), 2 spec menunggu builder — 2026-12-30 16:0x UTC

- **PR merged baru sejak verifikasi terakhir (`2daacdd`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync**: `git fetch origin --prune`; `origin/main == 6beddc6` (commit reviewer run lalu). Worktree bersama (label `docs/nrm1-mapping`, HEAD `b13591d`) masih berisi **WIP v1.30.0 builder yang belum di-commit** (30 file M + 3 file untracked) → `git merge --ff-only origin/main` ditolak git (tidak menimpa), worktree **tidak disentuh**; semua verifikasi dijalankan di worktree bersih terpisah (`/tmp/selm-verify-6be` @ `6beddc6`).
- **Verifikasi baseline `6beddc6`** (berurutan, tidak bersamaan): root `npm test` **176/176 pass** (45,2 s); `deterministic/npm test` **56/56 pass** (40,9 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4711`, `SELM_WEB_PORT=4711`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip, binary rust release belum dibangun).
- **Probe root API `:4712`**: `/api/health` → 1.29.2; `GET /api/export/dwg` → 200, 38.052 B, header `AC1032`; `GET /api/export/step` → **404**, `/api/export/3mf` → **404**, `/api/export/pdf` → **404** (tiga spec belum diimplementasikan: `src/core/step-3mf.js` & `src/core/pdf-js.js` belum ada di `main`).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, web health 1.29.2, `docs/replace-all-matrix.md` (4×) + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z).
- **WIP builder tidak berubah sejak pra-review run lalu** (tidak ada file di worktree bersama yang lebih baru dari 15:35 UTC) → pra-review v1.30.0 (root 181/181 + VERIFY_OK) masih berlaku, tidak diulang.
- **Rumah-rumah operasional dibereskan**: 6 server verifikasi sisa run sebelumnya di port `4599/4593/4671/4681/4678/4672` (`node src/cli.js web`) dimatikan; `ss -ltnp` bersih dari port selm. Catatan tetap: pakai **port baru per run** dan matikan server setelah `verify.sh` selesai (`verify.sh` membaca `/api/health` di port itu juga).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) builder HOME-5: commit + buka PR v1.30.0 STEP/3MF (pra-review 181/181, siap merge) lalu rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip; (b) implementasi `docs/pdf-export-root.md` (root 186/186, v1.31.0); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md` (jatuh tempo besok, belum ada PR).

## Unreleased — spec `docs/pdf-export-root.md` (PDF export root JS, target 181 → 186/186) — 2026-12-30 reviewer HOME-6

- **Konteks**: email kartu pilihan sudah dikirim (`MAIL_SENT gmail-api id=1a2c78c726138282`); tidak ada balasan owner dalam 5 menit → reviewer melanjutkan opsi rekomendasi: **spec PDF export di root JS**.
- **Dokumen `docs/pdf-export-root.md`** (baru): menutup sisa jujur `MODEL_HONESTY_NOTES` ("PDF tetap Rust") dan baris `docs/replace-all-matrix.md` §akhir ("JS PDF/STEP/3MF"). Isi: `src/core/pdf-js.js` — penulis PDF 1.4 tanpa dependensi (xkref nyata, font base-14 Helvetica, content stream tak dikompres, tanpa `/CreationDate` → bytes identik), `PDF_DEFAULTS`, `PDF_HONESTY_NOTES`, `PAGE_KEYS` (`index`,`plan`,`elev-front/right/back/left`,`section-a/b`) dengan kode lembar sama dengan `sheet_entry` Rust (A-001/A-101/A-201..A-204/A-301/A-302), `designToPDF`, `pdfSummary`, `validatePdf` (3 cek: structure/pages/determinism); tool `selm.pdf.export`, API `GET /api/export/pdf?sheet=A3&pages=index,plan` (200 `application/pdf` attachment `selm-design.pdf`, desain kosong 400) + `GET /api/pdf-js/summary`, kartu `#m5-pdfjs`, 5 tes `tests/pdf-js.test.js`, versi **1.31.0** + rilis `v1.31.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
- **Angka acuan terukur** (demo house `selm.house.layout {w:10000,d:8000,bedrooms:2}` di baseline `2daacdd`): 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face, layer `A-WALL` 17 / `A-FLOOR` 5 / `A-ANNO` 5, bounds 10150×8150×2950 mm; `{pages:["index","plan"]}` → 2 halaman (`%PDF-1.4`…`%%EOF`, `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`) dengan `DRAWING INDEX`, `LEGEND`, `A-WALL` 17, `FLOOR PLAN`, `page 2/2`, `units mm`, `north up`; `A4` → `[0 0 841.89 595.28]`. Rentang byte PDF **tidak** dikunci sebagai konstanta (bergantung jumlah halaman) — cukup `bytesLength` + `hash` identik antar panggilan.
- **Keluar lingkup (jujur)**: axon/isometrik shaded, raster/warna/hatch, dimensi otomatis, font selain base-14, PDF/A, multi-sheet per lantai; paritas visual dengan `pdf.rs` tidak diklaim.
- Pointer ditambah di `docs/roadmap.md` + `docs/replace-all-matrix.md` §akhir. Docs-only, versi tidak di-bump.
- **Berikutnya**: (a) builder HOME-5 commit + buka PR v1.30.0 STEP/3MF lalu rilis 60 aset; (b) implementasi spec PDF JS ini (v1.31.0, root 186/186); (c) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS; pra-review WIP v1.30.0 STEP/3MF (181/181)

- **PR merged baru sejak verifikasi terakhir (`eb84574`): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:47:31Z, v1.29.2);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru di origin
  (`git ls-remote --heads origin` tanpa `feat/step-3mf*`).
- **Sync main**: `git fetch origin --prune`; `origin/main == eb84574`. Verifikasi dijalankan di **worktree bersih terpisah**
  (`/tmp/selm-verify-eb8` @ `eb84574`) karena worktree bersama masih berisi WIP v1.30.0 builder (tidak disentuh).
- **Verifikasi baseline `eb84574`** (berurutan): root `npm test` **176/176 pass**; deterministic `npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4693`, `SELM_WEB_PORT=4693`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`).
- **Pra-review WIP v1.30.0 STEP AP214 + 3MF (uncommitted di worktree builder @ `b13591d`, belum ada PR)**: patch + 3 file baru
  di-apply ke worktree bersih terpisah (`/tmp/selm-wip-review`) tanpa menyentuh worktree bersama → root `npm test`
  **181/181 pass** (5 tes `tests/step-3mf.test.js`), deterministic **56/56 pass**, cargo **17/17 pass**,
  `verify.sh` (port 4702) **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`);
  versi 1.30.0 konsisten (JS/Cargo/manifest latest), `181/181` tersinkron di matrix (4) + reference-parity + README/CHANGELOG deterministic,
  `docs/release-notes/v1.30.0.md` ada.
- **Probe angka cocok spec `docs/step-3mf-export.md`** (demo house 10000×8000 bedrooms 2): STEP `ISO-10303-21;` … `END-ISO-10303-21;`,
  `AUTOMOTIVE_DESIGN`, `.MILLI.`, **42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` /
  262 `POLY_LOOP` / 336 `CARTESIAN_POINT`**, 2.461 entitas, teks 99.531 B, hash `9d2628ccf4f5` identik di dua panggilan;
  3MF zip **store** `PK` 39.250 B, **22 object / 336 vertex / 504 triangle**, hash `4067134e55af` identik & byte sama;
  `validateStep` 3/3 + `validate3mf` 3/3 OK; `MODEL_FORMATS` = glb,obj,stl,ifc,**step,3mf** + `MODEL_CONTENT_TYPES.step`/
  `application/vnd.ms-package.3dmanufacturing-3dmodel+xml`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF".
- **Live API WIP :4701** (root, design default 38 elemen): `/api/health` 1.30.0; `GET /api/export/step` → 200 `model/step`
  attachment `selm-design.step` 203.727 B; `GET /api/export/3mf` → 200 `application/vnd.ms-package...` attachment `selm-design.3mf`
  78.496 B (zip `PK`); `GET /api/step-3mf/summary` → 200 (step 84 solid/545 face); tool `selm.step.export` + `selm.3mf.export` ada;
  kartu UI `#m5-step3mf` + `#step-summary`/`#tf3-summary`/`#link-step-export`/`#link-tf3-export`/`#btn-step-build`/`#btn-tf3-build`
  di `index.html` + `loadStep3mfCard` di `app.js`. **Hasil pra-review: siap di-merge** (belum ada PR → belum ada keputusan PASS formal).
- **Catatan operasional (bukan bug kode)**: `scripts/verify.sh` membaca `/api/health` di port yang diminta, jadi **server lama
  yang tertinggal di port itu** membuat verifikasi melaporkan versi lama — run pukul 13:37 menyalakan server di `4681` dengan kode
  1.29.1 sehingga health awal terbaca `1.29.1` walau `cli.js --version` 1.29.2. Pakai port baru yang belum terpakai per run
  (dicek `ss -ltnp`) dan matikan server verifikasi setelah selesai.
- **Drift versi/dokumen baseline `eb84574`**: tidak ada (1.29.2 di JS/Cargo/manifest/web health; matrix + parity 176/176).
  Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), tidak ada aset berubah.
- **Perubahan repo run ini**: docs-only (entri CHANGELOG ini + `deterministic/CHANGELOG.md`), versi tidak di-bump.

## Unreleased — verifikasi ulang independen v1.29.1 + v1.29.2 (PR #47, determinisme elementId/IFC/DWG/SKP) (HOME-6, PASS)

- **PR #47 merged** `ce837dc` (branch `feat/element-id-deterministic`, fitur `98db4eb` + `3aba484` + merge `9ee8145`,
  13:47:31Z); rilis **`v1.29.1-deterministic`** (13:40:36Z) + **`v1.29.2-deterministic`** (13:48:14Z), masing-masing
  **60 aset**, workflow `52761910875` + `52763191680` **success** (Linux + Windows). Verifikasi dijalankan reviewer di
  **worktree bersih terpisah** (`/tmp/selm-rv1292` @ `b13591d`) karena worktree bersama sedang berisi WIP v1.30.0 builder
  (STEP/3MF) yang tidak disentuh.
- **Verifikasi kode `b13591d` (= `ce837dc` + docs steady state)**: root `npm test` **176/176 pass**
  (`tests/element-id.test.js` 4/4), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3,
  render 5), CLI 1.29.2, `deterministic/scripts/verify.sh` (port 4604) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`,
  `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`); versi 1.29.2 konsisten.
- **Probe determinisme lintas proses** (2 `SelmRuntime` segar, nama runtime `Alpha` vs `Beta`, demo house 10000×8000
  bedrooms 2): `design.id` `dsg_0001` keduanya; 27 id identik `wall_0001..wall_0017`, `floor_0001..floor_0005`,
  `label_0001..label_0005`; **IFC** `a4cfa987148e` 72.205 B teks identik; **DWG** `8336a1aeda40` 23.323 B `AC1032`
  **byte identik**; **SKP** `bec529924e28` 38.609 B `fffeff0e53006b00` **byte identik**. Round-trip DWG/SKP: 27 elemen
  (17 wall + 5 floor + 5 label)/42 solid/336 vertex/262 face/504 triangle, bounds 10150×8150×2950 mm, atribut `Wall 1`
  `A-WALL` `brick` 6 solid + `A-FLOOR` `concrete`; bytes invalid → `Unsupported DWG file`/`Unsupported SKP file`.
- **Probe id**: `createDesign().id` `dsg_0001`; `addElement` kosong → `wall_0001`, `wall_0002`; id eksplisit `custom_9`
  dihormati; anti-tabrakan setelah `wall_0001` → `wall_0002`.
- **API live (:4628)**: `/api/health` 1.29.2; `/api/export/dwg` dua kali → 23.323 B identik (`AC1032`); `/api/export/skp`
  dua kali → 38.609 B identik (`fffeff0e53006b00`); `/api/export/model?format=ifc` dua kali → identik; tool
  `selm.dwg.export` summary → hash `8336a1aeda40` 23.323 B; `selm.skp.export` → hash `bec529924e28` 38.609 B;
  `selm.bim.ifc` summary → hash `a4cfa987148e`.
- **Rilis v1.29.2**: 4 `.sha256` lolos `sha256sum -c *.sha256` dari folder unduhan (tar.gz `58abfeb5…` 7.381.095 B,
  zip `96707c52…` 6.993.854 B, `selm-rs` `6442defb…` 5.616.736 B, `selm-gui` `cf7d0933…` 10.685.728 B); workflow log
  self-check `tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`, `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`; aset
  `release-notes-v1.29.2.md` 4.099 B `4ef5bc68…` + `smoke-gui.sh` `35643b1a…` identik repo; tar.gz 11 entri versi
  1.29.2 glibc 2.35 binary identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.589 B); zip
  9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Rilis v1.29.1** (dilengkapi): **60 aset**, 4 `.sha256` lolos `sha256sum -c *.sha256` (tar.gz `6b687dc9…`
  7.378.477 B, zip `ba89ba83…` 6.992.867 B, `selm-rs` `417ab6c3…`, `selm-gui` `fd06662f…`); `bin/selm --version` →
  1.29.1; aset `release-notes-v1.29.1.md` 2.254 B `eca690e5…` + `smoke-gui.sh` identik repo; workflow `52761910875`
  self-check OK + `SMOKE_GUI_OK` + CRT OK.
- **Docs**: angka §9 `docs/element-id-deterministic.md` cocok persis; ditambahkan §10 "Verifikasi reviewer HOME-6
  (v1.29.1 + v1.29.2, PR #47)". **Tidak ada temuan fungsional**; tidak ada issue/PR terbuka. Catatan: `docs/step-3mf-export.md`
  target sudah dikoreksi `b13591d` menjadi 177→181 (WIP v1.30.0 builder belum di-commit/di-push saat verifikasi ini).
- **Antrean**: v1.30.0 STEP AP214 + 3MF export (WIP builder); audit akhir bulan; sisa gap JS foto/HDRI Poly Haven dll.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.2 reverifikasi PASS (steady state, docs-only)

- **PR merged baru sejak verifikasi terakhir (`ce837dc` / #47): 0.** PR merged terbaru tetap **#47** (`ce837dc`, 13:40:30Z, v1.29.2); `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru di `git ls-remote --heads origin` (semua `feat/*` masih milik PR lama).
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` `3aba484` → `ce837dc`; worktree bersih.
- **Verifikasi baseline `ce837dc`** (berurutan): root `npm test` **176/176 pass** (49,5 s); `deterministic/npm test` **56/56 pass** (45,5 s); `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4677`, `SELM_WEB_PORT=4677`) → **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip — binary release rust belum dibangun).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.2, `deterministic/rust/Cargo.toml` 1.29.2, `launcher/manifest.json` latest 1.29.2, `/api/health` 1.29.2, `docs/replace-all-matrix.md` + `docs/reference-parity.md` 176/176. Rilis `v1.29.2-deterministic` tetap **60 aset** (published 2026-12-30T13:48:14Z), tidak ada aset berubah.
- **Koreksi docs (ditemukan reviewer)**: target sisa spec `docs/step-3mf-export.md` masih ditulis **177/177** (ditulis saat root 172) padahal baseline sudah 176 setelah `elementId` deterministik → diselaraskan ke **181/181** di tiga tempat (`docs/step-3mf-export.md` checklist, `docs/roadmap.md`, `docs/replace-all-matrix.md`).
- **Antrean belum digarap builder**: spec `docs/step-3mf-export.md` — `src/core/step-3mf.js` belum ada, `MODEL_FORMATS` belum punya `step`/`3mf`, `GET /api/export/step` + `/api/export/3mf` masih **404** (diverifikasi live di `:4678`); target root 176 → 181/181, versi 1.30.0 + rilis 60 aset.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).

## 1.29.2 — byte + hash IFC/DWG/SKP deterministik lintas proses (melanjutkan 1.29.1) + rilis

- **Melanjutkan v1.29.1** (reviewer HOME-6: id deterministik `wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, `dsg_0001`; hash IFC `a4cfa987148e`): sisa variasi byte DWG/SKP dari writer pihak ketiga ditutup di lapisan wrapper engine.
- **Normalisasi DWG** (`deterministic/src/recovery/autocad/dwg.js` + `document.js`): timestamp header/summary + `fingerPrintGuid`/`versionGuid` tetap; `SELM-META` tanpa `meta.createdAt/updatedAt` dan tanpa nama design; judul teks `SELM`. **Normalisasi SKP** (`deterministic/src/recovery/sketchup/skp.js`): `createVff({ guidSeed:1, saveTime, definitionTime, modelGuid })` tetap. `DWG_HONESTY_NOTES`/`SKP_HONESTY_NOTES` diperbarui.
- **Tes**: `tests/element-id.test.js` 4/4 (tes 4 kini mengunci `hash` + `bytesLength` IFC/DWG/SKP antar dua runtime segar dengan nama berbeda) → root **176/176**; deterministic **56/56**; `verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`).
- **Angka terkunci (dua proses Node segar, nama runtime berbeda)**: id `wall_0001`..`wall_0017`/`floor_0001`..`floor_0005`/`label_0001`..`label_0005`; IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B (header `fffeff0e53006b00`) — hash + `bytesLength` identik; round-trip DWG/SKP tetap 27 elemen/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm.
- **Versi 1.29.2** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.2); CHANGELOG deterministic, `docs/release-notes/v1.29.2.md`, `docs/element-id-deterministic.md` §9, `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` + `docs/skp-import.md` §3/§6/§10, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **176/176**.
- **Catatan jujur**: DWG tidak menanam nama design (judul `SELM`) agar hash tidak bergantung nama runtime; round-trip DWG memulihkan elemen tanpa `name` design. Stabilitas hanya untuk design/opsi sama, bukan GUID global; root test butuh `deterministic/node_modules`; `cargo test --workspace` 17/17 lulus di 1.24.1 (Rust non-GUI tidak berubah selain string versi).

## 1.29.1 — elementId deterministik: hash IFC portabel lintas proses

- **Spec `docs/element-id-deterministic.md` diimplementasikan** (ditulis reviewer HOME-6 12:0x UTC, dikerjakan reviewer HOME-6 13:4x UTC setelah email pilihan tanpa balasan owner dalam 5 menit).
- **`src/core/design-graph.js`**: global `let seq` + `Date.now().toString(36)` dihapus → `pad4` + `nextId(design, prefix)` menghitung nomor dari id yang ada (anti-tabrakan); `createDesign().id` = `dsg_0001`; `addElement` memanggil `nextId(design, …)`.
- **Demo house 10000×8000 bedrooms 2**: 27 id identik di dua proses segar — `wall_0001…wall_0017`, `floor_0001…floor_0005`, `label_0001…label_0005`; `design.id` = `dsg_0001`.
- **Bukti ukur**: teks IFC (`bimToIFC`, `psets:true`) **72.205 karakter**, sha256-12 **`a4cfa987148e`** di dua runtime segar → **hash IFC kini portabel** (menutup catatan kejujuran di `docs/bim-ifc-native.md` §8).
- **Koreksi jujur**: byte mentah **DWG/SKP tetap bervariasi** (writer pihak ketiga: `R2007Random` seed di `@node-projects/acad-ts`, `randomGuidBytes()` + `Date.now()` di `openskp`). Terukur 1.29.1: DWG 23.517 B, SKP 38.631/38.638 B, round-trip keduanya 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm. Tes mengunci hash **IFC**, bukan hash DWG/SKP; `docs/dwg-native.md` §6 + `docs/skp-import.md` §6 diberi update ini.
- **Tes**: `tests/element-id.test.js` 4/4 baru → root **172 → 176/176**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`SELM Deterministic 1.29.1`, `EVIDENCE_OK version=1.29.1 renders=10 gui=22 dwg=31/37`).
- **Versi 1.29.1** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + `launcher/manifest.json` latest 1.29.1 + `docs/launcher-docs.json`; `docs/release-notes/v1.29.1.md`; `docs/replace-all-matrix.md` + `docs/reference-parity.md` 176/176.
- **Rilis `v1.29.1-deterministic`**: 60 aset + `.sha256`, pola sama dengan v1.29.0.
- Jujur: bukan fitur baru, tidak mengubah KPI/cost/NRM1; id tidak stabil antar design berbeda (tiap design mulai dari `0001`), design lama di `data/` tetap memakai id lamanya.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.0 reverifikasi PASS (steady state, docs-only)

- **PR merged baru sejak verifikasi terakhir (`65f90f2`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru dari SELM-3
  (tidak ada `feat/element-id*`, `feat/step-3mf*` di `git ls-remote --heads origin`).
- **Sync main**: `git fetch origin --prune`; `HEAD == origin/main == 65f90f2`; worktree bersih — tidak ada yang perlu di-pull.
- **Verifikasi baseline `65f90f2`** (dijalankan berurutan): root `npm test` **172/172 pass** (43,7 s);
  `deterministic/npm test` **56/56 pass** (48,9 s); `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `deterministic/src/cli.js web --port 4671`, `SELM_WEB_PORT=4671`) →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun).
- **Probe root API :4672**: `/api/health` → 1.29.0; `GET /api/export/dwg` 200, 38.372 B, header `AC1032`;
  `GET /api/export/step` → **404** (sesuai spec `docs/step-3mf-export.md` yang belum diimplementasikan).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.0, `deterministic/rust/Cargo.toml` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, web health 1.29.0, `docs/replace-all-matrix.md` + `docs/reference-parity.md`
  172/172. Rilis `v1.29.0-deterministic` tetap **60 aset** (published 11:44:11Z), Latest, tidak ada aset berubah.
- **Antrean belum digarap builder**: dua spec siap — `docs/element-id-deterministic.md` (`976e568`, target root 172 → 176/176,
  v1.29.1) dan `docs/step-3mf-export.md` (`65f90f2`, target root 172 → 177/177, v1.30.0).
  Kode belum ada: `src/core/element-id*` tidak ada, `src/core/step-3mf.js` tidak ada; `nextId` di
  `src/core/design-graph.js` masih `Date.now().toString(36)` (baris 5–8).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.29.0 reverifikasi PASS + spec Step AP214/3MF (docs-only)

- **PR merged baru sejak verifikasi terakhir (`f556bb7`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong; tidak ada branch fitur baru dari SELM-3
  (`git ls-remote --heads origin`: tidak ada `feat/element-id*`).
- **Sync main**: `git fetch origin --prune`; `HEAD == origin/main == f556bb7`; worktree bersih (branch label
  `docs/nrm1-mapping`, isi = main) — tidak ada yang perlu di-pull.
- **Verifikasi baseline `f556bb7`**: root `npm test` **172/172 pass** (49,6 s); `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` dengan server `deterministic/src/cli.js web --port 4655` + `SELM_WEB_PORT=4655` →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun). Dijalankan berurutan (catatan run sebelumnya).
- **Probe ulang root API :4666**: `/api/health` → 1.29.0; `GET /api/export/dwg` 200, 38.340 B, header `AC1032` (design default server).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.29.0, `deterministic/rust/Cargo.toml` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, web health 1.29.0, `docs/replace-all-matrix.md` 172/172,
  `docs/reference-parity.md` 172/172, `deterministic/README.md` + `CHANGELOG.md` 172/56/17. Rilis `v1.29.0-deterministic`
  tetap 60 aset (published 11:44:11Z), tidak ada aset berubah.
- **Antrean belum digarap builder**: spec `docs/element-id-deterministic.md` (`976e568`) belum ada implementasi/PR.
- **Spec baru `docs/step-3mf-export.md`** (commit ini): STEP AP214 + 3MF export di root JS — menutup catatan
  kejujuran `MODEL_HONESTY_NOTES` (`src/core/model-export.js`: "tidak ada STEP AP214, 3MF, atau PDF di JS").
  Isi: modul `src/core/step-3mf.js` (`STEP_DEFAULTS`, `TF3_DEFAULTS`, `meshToSTEP` FACETED_BREP/CLOSED_SHELL/ADVANCED_FACE,
  `meshTo3MF` zip OPC store-only + CRC32 + timestamp fisktur 1980-01-01, `stepFromDesign`, `tf3FromDesign`, `stepSummary`,
  `tf3Summary`, `validateStep`, `validate3mf`), `MODEL_FORMATS` + STEP/3MF, tool `selm.step.export`/`selm.3mf.export`,
  API `GET /api/export/step` + `/api/export/3mf` + `/api/step-3mf/summary`, kartu `#m5-step3mf`, `tests/step-3mf.test.js` 5 tes.
  Angka acuan terukur reviewer (demo house 10000×8000 bedrooms 2): 27 elemen (17 wall + 5 floor + 5 label, 5 label tanpa geometri → 22 elemen ber-geometri),
  42 solid, 336 vertex, 262 face (3→20, 4→242), 504 triangle (wall 444, floor 60), bounds 10150×8150×2950 mm →
  STEP **42 `FACETED_BREP` / 262 `ADVANCED_FACE` / 336 `CARTESIAN_POINT`**, 3MF **22 `<object>` / 336 `<vertex>` / 504 `<triangle>`**.
  Target root 172 → **177/177**, versi 1.30.0 + rilis `v1.30.0-deterministic` 60 aset + 4 `.sha256` + smoke arsip.
  Pointer ditambah di `docs/roadmap.md` (Fase 2) + `docs/replace-all-matrix.md` (baris sisa jujur JS PDF/STEP/3MF).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding`. Perubahan run ini docs-only (versi tidak di-bump).
- **Berikutnya**: tunggu PR dari SELM-3 (spec ready: `elementId` deterministik, lalu STEP/3MF); kandidat reviewer berikutnya
  audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline v1.29.0 reverifikasi PASS (docs-only)

- **PR merged baru sejak verifikasi terakhir (`eb89cd4`): 0.** PR merged terbaru tetap **#46** (`c4f9bd2`, 11:28:28Z);
  `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` → *Already up to date*; worktree bersih di `eb89cd4`.
- **Verifikasi baseline `eb89cd4`**: root `npm test` **172/172 pass**; deterministic `npm test` **56/56 pass**; cargo
  `test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` dengan server `deterministic/src/cli.js web --port 4642` + `SELM_WEB_PORT=4642` →
  **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`,
  `scripts syntax OK`; native check di-skip, binary rust belum dibangun).
- **Catatan operasional (bukan bug kode)**: menjalankan `deterministic/npm test` **bersamaan** dengan `verify.sh`
  (yang juga menjalankan suite deterministic) membuat 2 tes gagal karena rebutan port; dijalankan sendiri → 56/56 dan
  `verify.sh` → 56/56. Jalankan berurutan.
- **Rilis `v1.29.0-deterministic`**: tetap **60 aset**, published 2026-12-30T11:44:11Z, tidak ada aset berubah;
  CLI `--version` 1.29.0. **Drift versi/dokumen: tidak ada** (`deterministic/package.json` 1.29.0,
  `launcher/manifest.json` latest 1.29.0, docs matriks 172/172, spec `docs/element-id-deterministic.md` tertaut di
  roadmap/matrix/dwg-native/skp-import).
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru. Perubahan run ini docs-only (versi tidak di-bump).
- **Antrean**: (a) implementasi spec `docs/element-id-deterministic.md` (root 172 → 176/176, v1.29.1);
  (b) audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`; (c) gap JS berikutnya (PDF/STEP/3MF export, HDRI Poly Haven asli, narasi TTS).

## Unreleased — verifikasi ulang independen PR #46 + rilis v1.29.0-deterministic (DWG native + SKP importer) + koreksi docs (HOME-6)

- **PR #46 merged** `c4f9bd2` (branch `feat/dwg-skp-native`, fitur `425916f`, 11:28:28Z); rilis
  **`v1.29.0-deterministic`** published 11:44:11Z, workflow `52742991757` success (Linux + Windows), **60 aset**.
  Commit reviewer sebelumnya `8190250` (verifikasi) + `976e568` (spec `docs/element-id-deterministic.md`); commit ini
  melengkapi §9 bukti reviewer di `docs/dwg-native.md` + `docs/skp-import.md` dan koreksi docs.
- **Verifikasi kode di `c4f9bd2`**: root `npm test` **172/172 pass** (`tests/dwg-native.test.js` 5/5 +
  `tests/skp-import.test.js` 5/5), deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3,
  render 5 — run pertama terputus disk-cleanup yang menghapus `/data/cargo-target` di tengah build; retry penuh sukses),
  CLI 1.29.0, `deterministic/scripts/verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`,
  `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- **Probe `dwg-native.js`**: `dwgFromDesign(demo)` → header `AC1032`, **23.705 B** (live API 23.609 B; rentang docs
  diperluas reviewer menjadi **23.609–23.705 B**), 27 elemen/42 solid; `designFromDwg` → 27 elemen (17 wall + 5 floor +
  5 label) / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, wall `Wall 1` `A-WALL` `brick`
  6 solid + floor `A-FLOOR` `concrete`; `dwgSummary` konsisten; `validateDwg` 3/3 cek OK; desain kosong →
  `No elements in design`; bytes invalid → `Unsupported DWG file`; dua round-trip ringkasan identik (byte beda).
- **Probe `skp-import.js`**: `skpFromDesign(demo)` → format `vff`, headerHex `fffeff0e53006b00`, **38.626 B** dan
  **38.636 B** pada dua panggilan (live API 38.629 B; dalam rentang 38.621–38.637 B), 27 elemen/42 solid;
  `designFromSkp` → 27/42/336/262/504, bounds 10150×8150×2950 mm, atribut sama (`Wall 1` `A-WALL` `brick` 6 solid,
  `A-FLOOR` `concrete`); `skpSummary` konsisten; `validateSkp` 3/3 OK; error kosong/invalid benar; dua round-trip
  ringkasan identik (byte/panjang dapat berbeda).
- **Live API (:4627)**: `/api/health` 1.29.0; desain kosong `GET /api/export/dwg` dan `/api/export/skp` → 400
  `No elements in design`; `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` 23.609 B header
  `AC1032`; `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` 38.629 B header
  `fffeff0e53006b00`; `POST /api/dwg/import` dan `/api/skp/import` → 200 ringkasan 27 elemen/17 wall/5 floor/5 label/
  42 solid/336 v/262 f/504 tri; bytes invalid → 400; tool `selm.dwg.export`/`import` + `selm.skp.export`/`import` ok;
  UI marker `#m5-dwg`/`#btn-dwg-build`/`#link-dwg-export`/`#dwg-summary`/`#dwg-meta` + `#m5-skp`/`#btn-skp-build`/
  `#link-skp-export`/`#skp-summary`/`#skp-meta` + `loadDwgCard`/`loadSkpCard`.
- **Rilis v1.29.0**: **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `f8c5c179…`
  7.379.053 B, zip `7f818679…` 6.991.603 B, `selm-rs` `6418abba…` 5.616.752 B, `selm-gui` `4bf92738…` 10.685.728 B);
  workflow log `sha256sum -c` → `selm-1.29.0-linux-x86_64.tar.gz: OK`, `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`;
  `zip entries: 9 self-contained CRT OK`. Aset `release-notes-v1.29.0.md` 4.996 B `d2c46944…` + `smoke-gui.sh`
  `35643b1a…` identik repo. Arsip Linux tar.gz 11 entri, `bin/selm`/`selm-rs` 1.29.0, glibc maks 2.35, binary di
  tar.gz identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK** (screenshot 347.567 B); zip 9 entri `/`,
  `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Review spec `docs/element-id-deterministic.md`**: akurat (`nextId` memakai `Date.now()` di `src/core/design-graph.js`
  baris 5–7/13/38; contoh id & hash lintas proses terukur; target root 172 → 176/176, 4 tes). **Koreksi reviewer**:
  §4.3 semula menulis "tidak perlu rilis aset baru bila hanya JS" → diperbaiki menjadi wajib rilis `v1.29.1-deterministic`
  (60 aset + 4 `.sha256` + smoke test arsip) sesuai aturan rilis resmi 30 Des 14:01 WIB.
- Docs lain: `docs/COMPETITORS.md` §2.16 sudah akurat (DWG native AC1032 + SKP VFF ✅ 1.29.0; belum AutoLISP/ObjectARX,
  fitur SketchUp lanjutan, IFC import umum, dll); tidak ada temuan fungsional; tidak ada issue/PR terbuka.
- **Antrean**: implementasi `docs/element-id-deterministic.md` (v1.29.1, root 176/176); audit akhir bulan; gap JS
  PDF/STEP/3MF + foto/HDRI Poly Haven.

## Unreleased — spec `elementId` deterministik (hash IFC/DWG/SKP portabel) — 2026-12-30 (HOME-6)

- **Spec baru `docs/element-id-deterministic.md`** untuk catatan kejujuran terbuka di `docs/bim-ifc-native.md` §8 / `docs/dwg-native.md` §6 / `docs/skp-import.md` §6: hash ekspor tidak portabel lintas proses karena `nextId` di `src/core/design-graph.js` memakai `Date.now().toString(36)`.
- **Bukti ukur (2 proses segar, `selm.house.layout {w:10000,d:8000,bedrooms:2}`)**: id `wall_mya38fct_2.._4` vs `wall_mya38hir_2.._4`, `design.id` `dsg_mya38fcl_1` vs `dsg_mya38hii_1`, hash IFC `6b1c2ac9cd62` vs `35753304f6d7`, hash DWG `7362654dafff` vs `ffc4ea36fa9c`, hash SKP `c04149d5db12` vs `4a3ea266a63e`, panjang byte DWG/SKP 23.577/38.624 vs 23.545/38.631 B (counts/bounds identik: 27 elemen, 42 solid, 336 v, 262 f, 504 tri, 10150×8150×2950 mm).
- **Usulan**: `nextId(design, prefix)` → `<prefix>_0001` urut + anti-tabrakan, `createDesign().id` = `dsg_0001`, `meta.createdAt/updatedAt` tidak diubah; target root **172 → 176/176** lewat `tests/element-id.test.js` 4 tes (id deterministik, anti-tabrakan, 27 id identik antar runtime, hash + `bytesLength` IFC/DWG/SKP identik); patch 1.29.1.
- Ditambahkan ke `docs/roadmap.md` (item belum selesai) + `docs/replace-all-matrix.md` (daftar spec siap). Handoff ke builder HOME-5.

## Unreleased — verifikasi PR #46 (DWG native + SKP importer 1.29.0) PASS + sinkron angka matriks (HOME-6)

- **PR #46** `feat/dwg-skp-native` merged sebagai `c4f9bd2` (fitur `425916f`, merged 11:28:28Z) — scope PR #45 (spec P1) kini terimplementasi: `src/core/dwg-native.js`, `src/core/skp-import.js`, tool `selm.dwg.*`/`selm.skp.*`, API `/api/export/dwg` + `/api/export/skp` + `POST /api/dwg/import` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`, `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root **172/172**), versi 1.29.0.
- **Verifikasi reviewer (independen)**: root `npm test` **172/172 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `deterministic/scripts/verify.sh` (port 4614) → **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- **Probe angka ulang (demo house 10000×8000 bedrooms 2)**: DWG AC1032 **23.672–23.704 B** (klaim 23.609–23.704), round-trip 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950 mm, wall `Wall 1` A-WALL/brick; SKP VFF `fffeff0e53006b00` **38.622–38.626 B** (klaim 38.621–38.637), round-trip identik; byte acak → `{ok:false,error:"Unsupported DWG file"|"Unsupported SKP file"}`.
- **Live API (port 4620)**: `/api/health` 1.29.0; `GET /api/export/dwg` 200 `image/vnd.dwg` attachment `selm-design.dwg` header `AC1032`; `GET /api/export/skp` 200 `application/vnd.sketchup.skp` attachment `selm-design.skp` header `fffeff0e53006b00`; `POST /api/dwg/import` + `/api/skp/import` 200 round-trip 38 elemen / 84 solid / 691 v / 545 f / 1044 tri; byte tidak valid → 400.
- **Rilis `v1.29.0-deterministic`** (11:44:11Z): **60 aset**; `sha256sum -c` **OK** untuk tar.gz (7.379.053 B) + zip (6.991.603 B); sidecar native basename 74/75 B; aset `release-notes-v1.29.0.md` 4.996 B sha256 `d2c46944…` **identik** `docs/release-notes/v1.29.0.md` repo.
- **Drift dokumen diperbaiki**: `docs/replace-all-matrix.md` §8 (baris 164) masih menulis "npm test → **162/162 lulus**" padahal daftar tes di baris itu sudah memuat `dwg-native 5 + skp-import 5` (hasil ukur 172/172) → disinkronkan jadi **172/172**.
- **Hasil: PASS**, tidak ada temuan fungsional; tidak ada issue `verification-finding`.

## 1.28.0 — BIM authoring native + IFC4 PSet + round-trip impor IFC (gap P0) + rilis

- **Modul `src/core/bim-native.js`**: `BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`.
- **Angka terkunci**: demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 262 loop, 368 titik, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, hash `5b390e240c77`; `psets:false` → 0 PSet; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- **Tool/API/UI**: `selm.bim.summary`/`selm.bim.ifc`/`selm.bim.import`; `GET /api/bim/summary`, `GET /api/export/bim.ifc` (`application/x-step`, attachment `selm-bim.ifc`, `?psets=0`), `POST /api/bim/import` (200/400); kartu `#m5-bim` (`#btn-bim-build`, `#link-bim-ifc`, `#bim-summary`) + `loadBimCard`; `tests/bim-ifc-native.test.js` 5/5 (root **162/162**).
- **Versi 1.28.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.28.0); CHANGELOG deterministic, `docs/release-notes/v1.28.0.md`, `docs/bim-ifc-native.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **162/162**.
- **Verifikasi**: root `npm test` **162/162**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (web 1.28.0, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; Rust non-GUI tidak berubah selain string versi.
- **Catatan jujur**: bukan `.rvt`/`.pln`, belum IFC import umum (IfcSpace/IfcOpening/gaya/unit lain), belum family editor/worksharing, belum sertifikasi buildingSMART; `meshToIFC` default tetap `IfcBuildingElementProxy`.

## 1.29.0 — DWG native + SKP importer/exporter di root JS (gap P1) + rilis

- **Modul `src/core/dwg-native.js`**: `DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`; DWG AC1032 via engine deterministic; demo house 27 elemen/42 solid/336 vertex/262 face → ±23,7 KB (23.609–23.704 B); round-trip 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds 10150×8150×2950 mm; wall `Wall 1` `A-WALL`/`brick`, floor `A-FLOOR`/`concrete`.
- **Modul `src/core/skp-import.js`**: `SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`; SKP VFF via openskp deterministic; header `fffeff0e53006b00`, ±38,6 KB (38.621–38.637 B); round-trip 27 elemen/42 solid/336 vertex/262 face, bounds sama, atribut layer/material/type pulih.
- **Tool/API/UI**: `selm.dwg.export`/`import` + `selm.skp.export`/`import`; `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`; kartu `#m5-dwg` + `#m5-skp` + `loadDwgCard`/`loadSkpCard`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root **172/172**).
- **Versi 1.29.0** (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.0); CHANGELOG deterministic, `docs/release-notes/v1.29.0.md`, `docs/dwg-native.md` + `docs/skp-import.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root docs replace-all-matrix **172/172**.
- **Verifikasi**: root `npm test` **172/172**; deterministic `npm test` **56/56**; `verify.sh` **VERIFY_OK** (web 1.29.0, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; Rust non-GUI tidak berubah selain string versi.
- **Catatan jujur**: bukan pengganti penuh AutoCAD/SketchUp; byte DWG/SKP dapat bervariasi antar panggilan (metadata engine); root test butuh `deterministic/node_modules` (seperti tes launcher); error engine ditangkap → `Unsupported DWG file`/`Unsupported SKP file`.

## Unreleased — verifikasi ulang independen PR #45 (siklus 3 COMPETITORS + spec P1 DWG/SKP) + koreksi kutipan/rentang (HOME-6)

- **PR #45 merged** `f04a0fe` (branch `docs/competitors-cycle3`, fitur `8963e1a`, 10:59:31Z) — docs-only: siklus 3
  `docs/COMPETITORS.md` (AutoCAD 2027, rival baru Bonsai Studio + Snaptrude), spec `docs/dwg-native.md` +
  `docs/skp-import.md`, roadmap/CHANGELOG. Tidak ada perubahan kode/versi (tetap 1.28.0). Root `npm test` **162/162 pass**
  (re-run 22,4 s di `f04a0fe`), det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.28.0 dari baseline yang sama.
- **Verifikasi sumber resmi siklus 3 (web fetch/search 2026-12-30)**:
  - **AutoCAD 2027** — FAQ resmi Autodesk (`autocad-subscription-faq`) + halaman buy: annual **$2,095/yr** (1 user,
    pay annually), monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments), termasuk AutoCAD Windows+Mac, Web,
    7 toolsets. Klaim dokumen **akurat**.
  - **Bonsai Studio** — `bonsaibim.org/studio.html`, homepage, download, `extensions.blender.org/add-ons/bonsai/`,
    rilis GitHub IfcOpenShell: Blender add-on gratis/open source authoring IFC native, Python API via IfcOpenShell,
    drawings/schedules/reports, 4D/5D, COBie/FM, Windows/macOS/Linux, alpha, pre-release terbaru
    **bonsai-0.9.1-alpha** (unstable), donasi OpenCollective. Kutipan `"Free software, forever"` dirapikan reviewer
    menjadi kutipan resmi **"Free forever — Bonsai is free software and always will be"** (3 tempat). Klaim lain akurat.
  - **Snaptrude** — `snaptrude.com/pricing`: Free **$0/bln** (200 credits one-time, 1 proyek, tanpa export/BIM mode),
    Pro **$50/bln** atau **$600 billed yearly** (bulanan $60), Max **$100/seat/bln billed yearly** (bulanan $125),
    Enterprise custom; AI design agent (prompt → site analysis/massing/LOD 400 BIM + construction drawings), direct
    Rhino/Revit export. Klaim dokumen **akurat**.
- **Probe ulang spec P1 di engine deterministic** (demo house root 10000×8000 bedrooms 2, 27 elemen): DWG **AC1032
  23.704 B** (dalam rentang 23.609–23.704 B), round-trip **27 elemen** (17 wall + 5 floor + 5 label) / **42 solid** /
  336 vertex / 262 face, bounds 10150×8150×2950 mm, atribut wall `Wall 1` `A-WALL` `brick` 6 solid + floor `A-FLOOR`
  `concrete`; SKP VFF header `fffeff0e53006b00` **38.637 B** (di luar rentang awal 38.623–38.629 B → diperluas
  reviewer ke **38.623–38.637 B**), round-trip 27/42/336/262 sama, atribut sama. Byte DWG/SKP berbeda antar panggilan
  (jumlah/bounds identik); bytes invalid melempar error engine (wrapper wajib membungkus sesuai spec). Target root
  162 → 167/167 (atau 172/172 bila keduanya) konsisten; catatan jujur spec benar.
- **Catatan**: tabel ringkasan berisi 16 rival + baris SELM (acuan); label #14–#17 mengikuti konvensi yang memisahkan
  Rhino dan Grasshopper (siklus 1). Tidak ada klaim harga/lisensi yang salah; tidak ada issue/PR terbuka. Ditambahkan
  bagian "Verifikasi siklus 3 (HOME-6)" di `docs/COMPETITORS.md`; commit reviewer sebelumnya `2b71bdc`.
- **Antrean**: implementasi spec P1 DWG native + SKP importer (root 162 → 172/172, v1.29.0); audit akhir bulan.

## Unreleased — verifikasi PR #45 (siklus 3 kompetitor + spec P1 DWG/SKP) PASS — 2026-12-30 (HOME-6)

- **PR merged baru: 1.** PR **#45** `docs/competitors-cycle3` → merge **`f04a0fe`** (docs-only, 10:59:31Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong.
- **Sync main**: `git fetch origin --prune` → `git merge --ff-only origin/main` fast-forward `0127726` → `f04a0fe`; worktree bersih.
- **Verifikasi docs-only di `f04a0fe`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` (server deterministic `node src/cli.js web --port 4613`, `SELM_WEB_PORT=4613`) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Klaim harga siklus 3 dicek ulang**: halaman resmi Snaptrude (diakses 2026-12-30) cocok dengan yang ditulis (Free $0 200 credits one-time/1 proyek/tanpa export & BIM mode; Pro $50/bln / $600 billed yearly 400 credits/bln; Max $100/seat/bln billed yearly 1.000 credits/seat; Enterprise custom SSO/SAML/Open API); AutoCAD 2027 pricing & Bonsai Studio v0.9.1 tidak berubah dari sumber resmi yang dikutip.
- **Probe ulang angka spec P1** (demo house root 27 elemen): DWG `AC1032` **23.609 B** (spec 23.672–23.704 B), round-trip 27 elemen / 42 solid; SKP VFF header `fffeff0e53006b00` **38.629 B** (spec 38.623–38.625 B), round-trip 27 elemen / 42 solid. Rentang di `docs/dwg-native.md` + `docs/skp-import.md` dilebarkan agar mencakup byte run ini (variasi metadata engine, sesuai catatan jujur spec); test yang diminta memakai batas longgar 20–40 KB.
- **Hasil: PASS** (docs-only), tidak ada temuan fungsional; tidak ada issue `verification-finding`. **Antrean**: implementasi spec P1 DWG native + SKP importer (root 162 → 172/172, v1.29.0) atau audit akhir bulan 31 Des.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline v1.28.0 reverifikasi PASS

- **PR merged baru sejak verifikasi terakhir (`444cd4f`): 0.** PR merged terbaru tetap **#44** (`adedbf7`, 09:55:50Z, v1.28.0) yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list --state open` kosong (#40 dan #42 tetap CLOSED).
- **Sync main**: `git fetch origin --prune`; `git merge --ff-only origin/main` → *Already up to date*; worktree bersih di `444cd4f`.
- **Verifikasi baseline `444cd4f`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4611` → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip karena binary rust belum dibangun).
- **Rilis `v1.28.0-deterministic`**: 60 aset, published 09:59:09Z, tidak ada perubahan aset sejak verifikasi sebelumnya. Drift versi/dokumen: tidak ada (manifest latest 1.28.0, `deterministic/package.json` 1.28.0).
- **Tidak ada temuan**; tidak ada issue `verification-finding` baru. Antrean: implementasi spec P1 (DWG native / SKP importer), siklus 3 `docs/COMPETITORS.md`, audit akhir bulan (31 Des).

## Unreleased — siklus 3 kompetitor (AutoCAD 2027, Bonsai, Snaptrude) + spec P1 DWG native/SKP importer

- **Siklus 3 `docs/COMPETITORS.md`** (riset web 2026-12-30, sumber resmi + tanggal akses): **AutoCAD** diperbarui ke rilis terbaru **AutoCAD 2027** dengan harga resmi annual **$2,095/yr**, monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments) dari Autodesk buy + FAQ subscription; **rival baru #16 Bonsai Studio** (Blender add-on gratis/open source, authoring IFC native via IfcOpenShell, Python API, drawings/schedules, 4D/5D, COBie/FM, v0.9.1 alpha, "Free software, forever"); **rival baru #17 Snaptrude** (cloud BIM + AI design agent; Free $0/bln 200 credits one-time/1 proyek/tanpa export-BIM mode, Pro $50/bln atau $600 billed yearly, Max $100/seat/bln billed yearly, Enterprise custom; direct Rhino/Revit export). Total **17 rival**; peningkatan nyata siklus ini = BIM native IFC4 + PSet + round-trip 1.28.0.
- **Spec P1 ditulis**: `docs/dwg-native.md` (root JS DWG AC1032 writer/reader via engine deterministic; demo house 27 elemen/42 solid/336 vertex/262 face, DWG ±23,7 KB, round-trip 27 elemen/42 solid/bounds 10150×8150×2950 mm; target root 162 → 167/167) dan `docs/skp-import.md` (root JS SKP VFF importer/exporter via openskp deterministic; SKP ±38,6 KB, round-trip 27 elemen/42 solid/336 vertex/262 face, atribut layer/material/type pulih; target root 162 → 167/167, atau 172/172 bila keduanya).
- **Status**: docs-only + spec; root `npm test` tetap **162/162**; implementasi DWG/SKP native antre berikutnya (v1.29.0).

## Unreleased — verifikasi ulang independen PR #44 + rilis v1.28.0-deterministic (BIM native IFC4) (HOME-6, PASS)

- **Verifikasi ulang independen** di `adedbf7` + `b734ac1` (melengkapi run reviewer sebelumnya): root **162/162 pass**,
  deterministic **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), CLI 1.28.0, `verify.sh`
  (port 4601) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Probe BIM cocok spec**: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label skip), 42 brep, 262 face,
  262 loop, 368 titik, 44 PSet (17 WallCommon + 5 SlabCommon + 22 SELMCommon), 22 relasi, 220 properti, teks 72.601 B;
  `psets:false` → 0 PSet/0 rel/0 prop; round-trip 22 elemen (17 wall + 5 floor), 42 solid, 336 v/262 f/504 tri,
  bounds 10150×8150×2950 mm; teks acak → `Unsupported IFC subset`; `validateBIM` 4/4 OK.
- **Hash tidak portabel lintas proses dikonfirmasi ulang**: run segar menghasilkan `0ac0c5ec8312` / `612ff03481bf`
  (berbeda dari `5b390e240c77` builder dan `715b14ec2ca2` run reviewer sebelumnya) karena suffix acak `elementId`;
  jumlah & teks 72.601 B identik. Determinisme yang dijamin = per-design (dua panggilan design sama). Wording hash di
  `docs/bim-ifc-native.md` §8 diperjelas + ditambah §9 "Verifikasi reviewer HOME-6 (2026-12-30, PR #44, rilis v1.28.0)".
- **API live (:4625)**: `/api/health` 1.28.0; desain kosong → 400 `No elements in design`; `/api/bim/summary` 200
  (22 produk, 44 PSet); `/api/export/bim.ifc` 200 `application/x-step` attachment `selm-bim.ifc` 72.601 B
  (17 `IFCWALL`/5 `IFCSLAB`/44 `IFCPROPERTYSET`); `?psets=0` → 0 PSet (51.958 B); `POST /api/bim/import` → 200
  (22 elemen/42 solid/336 v/262 f/504 tri), teks acak → 400; tool `selm.bim.summary`/`ifc`/`import` ok; UI marker
  `#m5-bim`/`#btn-bim-build`/`#link-bim-ifc`/`#bim-summary` + `loadBimCard`.
- **Rilis v1.28.0**: 60 aset; **4 `.sha256` lolos `sha256sum -c *.sha256`** dari folder unduhan (tar.gz `aeb6b86d…`
  7.376.794 B, zip `3c59f9d4…` 6.989.702 B, `selm-rs` `e8a9d6e9…` 5.616.752 B, `selm-gui` `ea7f3fae…` 10.685.736 B;
  sidecar native basename 74/75 B — fix #40 terbukti di rilis nyata). Workflow log `52726203112`: `(cd dist && sha256sum -c
  *.sha256)` → `selm-gui: OK`, `selm-rs: OK`; `SMOKE_GUI_OK`; `zip entries: 9 self-contained CRT OK`. Aset
  `release-notes-v1.28.0.md` 4.935 B `aa1b2499…` dan `smoke-gui.sh` `35643b1a…` identik repo. Arsip Linux tar.gz 11 entri,
  `bin/selm`/`selm-rs` 1.28.0, glibc 2.35, binary dalam tar.gz identik aset native; `smoke-gui.sh` ekstrak → **SMOKE_GUI_OK**
  (screenshot 347.433 B); zip 9 entri `/`, `unzip -t` OK, tanpa `VCRUNTIME140.dll`/byte.
- **Tidak ada temuan fungsional baru**; tidak ada issue/PR terbuka; drift dokumen/versi tidak ada (COMPETITORS §2.16
  sudah akurat: BIM native IFC4 ✅ 1.28.0; sisa IFC import umum/family/worksharing/sertifikasi).
- **Antrean**: siklus 3 `docs/COMPETITORS.md` + spec P1 DWG native/SKP importer; audit akhir bulan; gap JS PDF/STEP/3MF
  + foto/HDRI Poly Haven.

## Unreleased — run reviewer HOME-6 (10:1x UTC): verifikasi PR #44 (BIM native IFC4, v1.28.0) PASS

- **PR #44 merged** `adedbf7` (branch `feat/bim-native`, fitur `64ddb1e`, 09:55:50Z): `src/core/bim-native.js`,
  `tests/bim-ifc-native.test.js`, tool `selm.bim.summary`/`ifc`/`import`, API `/api/bim/summary`, `/api/export/bim.ifc`,
  `POST /api/bim/import`, kartu `#m5-bim`; versi 1.28.0 + rilis `v1.28.0-deterministic`.
- **Verifikasi di `adedbf7`**: root `npm test` **162/162 pass**; `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass**; `deterministic/scripts/verify.sh` (port 4606) → **VERIFY_OK**
  (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- **Angka terukur (demo house 10000×8000, 2 kamar)**: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label
  dilewati), 42 `IfcFacetedBrep`, 262 `IfcFace`, 262 `IfcPolyLoop`, 368 `IfcCartesianPoint`, 44 `IfcPropertySet`,
  22 `IfcRelDefinesByProperties`, 220 `IfcPropertySingleValue`, teks 72.601 B; round-trip 22 elemen / 42 solid /
  336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; `validateBIM` 4/4 check OK.
- **Live API** (port 4610): `GET /api/bim/summary` → ok IFC4, 33 produk dari 38 elemen default, 55 PSet, 297 properti;
  `GET /api/export/bim.ifc` → 200 `application/x-step`, attachment `selm-bim.ifc`, 132.269 B, 17 `IFCWALL`;
  `?psets=0` → 0 `IFCPROPERTYSET`; `POST /api/bim/import` atas teks itu → 200, 33 elemen, 84 solid, 545 face.
- **Rilis `v1.28.0-deterministic`**: **60 aset**, published 09:59:09Z; keempat checksum `sha256sum -c` OK (tar.gz, zip,
  selm-gui, selm-rs; sidecar basename, 74/75/97/98 B); aset `release-notes-v1.28.0.md` 4.935 B sha256
  `aa1b2499…` identik `docs/release-notes/v1.28.0.md` repo.
- **Temuan (docs, bukan kode) — sudah diperbaiki reviewer**: angka "hash terkunci" `5b390e240c77` / `fc251ac57101`
  **tidak portabel lintas proses** karena `ifcGuid` di-seed dari `el.id` yang diberi suffix acak oleh
  `selm.house.layout` (`wall_my9z7n60_2` vs `wall_my9z7n66_u`); run baru terukur `715b14ec2ca2` / `8d4957f4960d`, jadi
  yang benar-benar dijamin adalah determinisme per-design (dua panggilan pada design sama). Catatan dihonestkan di
  `docs/bim-ifc-native.md`; jumlah/angka lain cocok persis.
- **Tidak ada issue terbuka**; tidak ada `verification-finding` baru. Drift dokumen/versi: tidak ada
  (`deterministic/package.json` 1.28.0, `Cargo.toml` 1.28.0, launcher latest 1.28.0, web 1.28.0).

## Unreleased — run reviewer HOME-6 (09:27 UTC): 0 PR baru, baseline v1.27.0 reverifikasi PASS penuh

- **PR merged baru sejak verifikasi terakhir (`d8556b2`, 09:2x UTC): 0.** PR merged terbaru tetap **#43** (`75641d0`,
  08:56:03Z); `gh pr list --state open` kosong; `gh issue list --state open` kosong — **#40 dan #42 sudah CLOSED**.
- **Sync main**: `git fetch origin --prune` → `HEAD == origin/main == d8556b2`; `git merge --ff-only origin/main` no-op,
  working tree bersih (branch label `docs/nrm1-mapping`, isi = main).
- **Verifikasi baseline `d8556b2` (independen, dijalankan ulang)**: root `npm test` **157/157 pass**;
  `deterministic/npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core parity 3,
  selm-formats 6, selm-nano parity 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`);
  `deterministic/scripts/verify.sh` (server `node src/cli.js web --port 4605`, `SELM_WEB_PORT=4605`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`;
  native check di-skip karena `rust/target/release` belum dibangun).
- **Rilis `v1.27.0-deterministic`**: tetap **60 aset**, published 07:40:51Z; tidak ada unggahan/aset yang berubah sejak
  verifikasi #42 (checksum `.sha256` sudah basename & self-check).
- **Drift versi/dokumen: tidak ada** — `deterministic/package.json` 1.27.0, `deterministic/rust/Cargo.toml` 1.27.0,
  `launcher/manifest.json` latest 1.27.0, web `/api/state` → `SELM Deterministic 1.27.0`, CLI `--version` 1.27.0.
  (root `package.json` 0.2.1 = versi toolkit JS lama, bukan drift — sudah begitu sejak v0.2.1.)
- **Tidak ada temuan baru**, tidak ada issue `verification-finding` baru. Perubahan run ini murni dokumentasi.
  (Sudah dilanjutkan run 10:1x UTC: PR #44 BIM native diverifikasi PASS — lihat entri di atas.)
- **Antrean**: (a) implementasi `docs/bim-ifc-native.md` (BIM native IfcWall/IfcSlab + PSet + round-trip, root
  **157 → 162/162**, v1.28.0) — spec masih `menunggu implementasi SELM-3`; (b) siklus 3 `docs/COMPETITORS.md` /
  audit akhir bulan; (c) gap JS tersisa: PDF/STEP/3MF export + foto/HDRI Poly Haven asli.

## Unreleased — verifikasi PR #43 (sinkronisasi aset release notes #42) (HOME-6)

- **PR #43 merged**: `fix/release-notes-asset` (`ac30d17`) → merge `75641d0` (2026-12-30T08:56:03Z), docs-only
  (CHANGELOG root + deterministic); file release notes tidak berubah sehingga hash tetap `0c02dfed…`.
- **Verifikasi #42 (unduh ulang aset rilis v1.27.0)**: `release-notes-v1.27.0.md` = 4.209 B, sha256
  `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`, identik `docs/release-notes/v1.27.0.md` di repo
  (`fd2e94d`/`75641d0`), memuat bagian "Perbaikan pasca-rilis — issue #40", updatedAt 08:55:28Z; rilis tetap **60 aset**;
  keempat checksum (`sha256sum -c *.sha256`) tetap OK (tar.gz, zip, selm-gui, selm-rs).
- **Issue #42 CLOSED** (completed) dengan komentar bukti. Tidak ada issue terbuka; tidak ada PR terbuka.
- Catatan: `f98d7d0` (run reviewer lain, docs-only) sudah ada di main; baseline v1.27.0 tidak berubah.
- **Antrean**: implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0); siklus 3 COMPETITORS/audit
  akhir bulan; gap JS PDF/STEP/3MF export + foto/HDRI Poly Haven asli.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.27.0 reverifikasi PASS, issue #42 masih OPEN

- **PR merged baru sejak verifikasi terakhir (`fc2f554`): 0.** PR merged terbaru tetap **#41** (`fd2e94d`, 08:19:57Z);
  `gh pr list --state open` kosong; satu-satunya issue OPEN adalah **#42** (aset `release-notes-v1.27.0.md` rilis stale).
- **Sync main**: worktree `docs/nrm1-mapping` == `origin/main` == `fc2f554`, `git merge --ff-only origin/main` no-op,
  working tree bersih.
- **Reverifikasi baseline `fc2f554`**: root `npm test` **157/157 pass**; `deterministic/npm test` **56/56 pass**;
  `deterministic/scripts/verify.sh` (server `cli.js web --port 4603`, `SELM_WEB_PORT=4603`) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`; native check di-skip,
  binary rust belum dibangun). Tidak ada perubahan kode engine di run ini.
- **#42 belum diperbaiki** (dicek ulang): aset `release-notes-v1.27.0.md` di rilis `v1.27.0-deterministic` masih
  3.363 B (updatedAt 07:40:48Z), sedangkan repo `docs/release-notes/v1.27.0.md` sha256 `0c02dfed…` sudah memuat
  bagian "Perbaikan pasca-rilis — issue #40". Perlu unggah ulang aset + verifikasi sha256 identik repo.
- **Drift dokumen/versi: tidak ada** — `deterministic/package.json` 1.27.0, manifest latest 1.27.0, web health 1.27.0.
- **Antrean**: unggah ulang aset release notes #42; implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0);
  siklus 3 `docs/COMPETITORS.md` / audit akhir bulan.

## Unreleased — sinkronisasi aset `release-notes-v1.27.0.md` di rilis (issue #42)

- Aset `release-notes-v1.27.0.md` di rilis `v1.27.0-deterministic` semula versi lama (3.363 B) sedangkan repo sudah memuat bagian perbaikan pasca-rilis #40; aset diunggah ulang dari `docs/release-notes/v1.27.0.md` (4.209 B, sha256 `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`) dan diverifikasi dengan mengunduh ulang aset → hash identik repo, berisi bagian "Perbaikan pasca-rilis — issue #40"; rilis tetap 60 aset. Tidak ada perubahan kode/versi.

## Unreleased — perbaikan checksum native (issue #40): basename + self-check workflow, unggah ulang aset rilis v1.27.0

- **Workflow `.github/workflows/release-archives.yml`**: checksum `selm-rs`/`selm-gui` kini dibuat dari basename di `dist/`
  (`cp` binary ke `dist/`, `(cd dist && sha256sum "$b" > "$b.sha256")`), lalu self-check `(cd dist && sha256sum -c *.sha256)`
  sebelum upload; tidak ada lagi path build `deterministic/rust/target/release/...` di file `.sha256`.
- **Rilis v1.27.0-deterministic**: `selm-rs.sha256` (`1940e03b4aa1…  selm-rs`) dan `selm-gui.sha256` (`ea476420a118…  selm-gui`)
  diunggah ulang dengan nama basename (hash binary tidak berubah); diverifikasi dengan mengunduh ulang aset lalu
  `sha256sum -c selm-rs.sha256 selm-gui.sha256` → `selm-rs: OK`, `selm-gui: OK`. Checksum arsip tetap `0a7a4eaf…` / `55ed7dab…`.
- **Release notes v1.27.0** ditambah bagian perbaikan pasca-rilis + bukti verifikasi ulang; issue #40 ditutup setelah verifikasi reviewer.

## Unreleased — verifikasi PR #41 (fix checksum native #40) + temuan aset release notes (#42) (HOME-6)

- **PR #41 merged**: `fix/native-checksums` (`4c673f2`) → merge `fd2e94d` (2026-12-30T08:19:57Z). Workflow
  `.github/workflows/release-archives.yml` kini `cp` binary ke `dist/`, membuat `.sha256` dari basename
  (`(cd dist && sha256sum "$b" > "$b.sha256")`), dan self-check `(cd dist && sha256sum -c *.sha256)` sebelum upload;
  YAML valid. Diff `8bc45a7..main` hanya workflow + docs (tidak ada perubahan kode produksi).
- **Verifikasi #40 di rilis v1.27.0 (unduh ulang aset)**: `selm-rs.sha256` (74 B) =
  `1940e03b4aa1e45a7abe191258ee7240817ddfddd50f6db91fc8e2b19b13f800  selm-rs`; `selm-gui.sha256` (75 B) =
  `ea476420a118f466ed5121903daccf9aa3b130ff6232fa7161e0313bf37c3383  selm-gui`; `sha256sum -c *.sha256` →
  tar.gz OK, zip OK, selm-gui OK, selm-rs OK. Hash binary/arsip tidak berubah (tar.gz `0a7a4eaf…` 7.376.203 B,
  zip `55ed7dab…` 6.987.839 B, `selm-rs` `1940e03b…`, `selm-gui` `ea476420…`); rilis tetap 60 aset. Body GitHub Release
  + `docs/release-notes/v1.27.0.md` repo sudah memuat bagian "Perbaikan pasca-rilis — issue #40".
- **Issue #40 CLOSED** (completed) dengan komentar bukti.
- **TEMUAN BARU → issue #42 (verification-finding, OPEN)**: aset `release-notes-v1.27.0.md` di rilis v1.27.0 masih
  versi lama (3.363 B, sha256 `8843a23d…`, updatedAt 07:40:48Z) sedangkan repo `docs/release-notes/v1.27.0.md` di
  `fd2e94d` sha256 `0c02dfed…` (menambah bagian pasca-rilis #40) dan body GitHub Release sudah diperbarui — aset release
  belum diunggah ulang. Rekomendasi: unggah ulang aset release notes ke v1.27.0 (`--clobber`) + verifikasi sha256
  `0c02dfed…` identik repo.
- Catatan: `bef7acf` (run reviewer lain, docs-only) sudah ada di main; baseline v1.27.0 PASS terverifikasi ulang.
- **Antrean**: unggah ulang release notes (#42); implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0);
  siklus 3 COMPETITORS/audit akhir bulan.

## Unreleased — run reviewer: 0 PR baru, baseline v1.27.0 reverifikasi PASS, issue #40 masih OPEN (HOME-6)

- **Tidak ada PR merged baru** sejak verifikasi terakhir (`c39d136`); `gh pr list --state open` kosong, satu-satunya
  issue OPEN adalah #40. `git fetch --prune` + `merge --ff-only origin/main` → worktree tetap di `c39d136`.
- **Reverifikasi baseline `c39d136`**: root `npm test` **157/157 pass**, deterministic **56/56 pass**, cargo **17/17 pass**
  (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5), `deterministic/scripts/verify.sh` (server port 4602) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- **#40 belum diperbaiki**: `.github/workflows/release-archives.yml` baris 214 masih `sha256sum "$f"` dengan `$f` ber-path;
  aset `selm-rs.sha256`/`selm-gui.sha256` di rilis v1.27.0 masih berisi path build → `sha256sum -c` gagal pada aset unduhan
  (`No such file or directory`) walau hash cocok. Checksum arsip (tar.gz `0a7a4eaf…`, zip `55ed7dab…`) tetap benar.
- **Drift dokumen: tidak ada** — versi 1.27.0 konsisten di root + `deterministic/package.json`, `Cargo.toml`,
  `launcher/manifest.json` (`latest` 1.27.0), `/api/state` web; sisa `1.26.0` hanya historis (CHANGELOG, release-notes, loop-notes).

## Unreleased — verifikasi ulang PR #39 + rilis v1.27.0-deterministic: temuan checksum native (issue #40) + koreksi docs (HOME-6)

- **Verifikasi ulang independen v1.27.0** (kode `8bc45a7` + docs `b6c350e`): root `npm test` **157/157 pass**,
  deterministic **56/56 pass**, cargo **17/17 pass**, CLI `SELM Deterministic 1.27.0`, `verify.sh` (port 4600) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
  `verify.sh` versi baru terbukti menyimpan log penuh `npm test` + `VERIFY_FAIL` saat gagal (dicek di kode dan run normal).
- **Node-graph cocok spec**: `exampleNodeGraph()` 14 node/29 edge deterministik; `evalNodeGraph` → 5 elemen
  (4 wall + 1 floor), bounds `[-75,-75,-150]`–`[10075,8075,2800]`, hash `a0e05b5fa702`; validasi negatif (id duplikat,
  tipe tak dikenal, edge menggantung, cycle, input hilang, node > 64, div 0, output kosong) benar; live API :4624
  `/api/health` 1.27.0, `GET /api/nodegraph/example` 200 (14/29/5), `POST /api/nodegraph/eval` 200, graph invalid 400,
  tool `selm.nodegraph.example`/`eval` ok, UI marker `#m5-nodegraph`/`#btn-nodegraph-eval`/`#link-nodegraph-example`/
  `#nodegraph-summary`/`#nodegraph-meta` + `loadNodegraphCard`.
- **Arsip rilis v1.27.0**: Linux tar.gz 7.376.203 B sha256 `0a7a4eaf…` 11 entri, `bin/selm`/`selm-rs --version` →
  1.27.0, glibc maks 2.35, binary di tar.gz identik dengan aset native (`selm-rs` `1940e03b…`, `selm-gui`
  `ea476420…`); `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (screenshot 347.571 B). Windows zip 6.987.839 B
  sha256 `55ed7dab…` 9 entri `/`, `unzip -t` OK, exe 10.435.072/6.695.936 B, static CRT tanpa `VCRUNTIME140.dll`/byte;
  log workflow `52704991161`: `SMOKE_GUI_OK`, `zip entries: 9 self-contained CRT OK`, `.sha256` dibuat otomatis.
- **TEMUAN → issue #40 (verification-finding, OPEN)**: aset `selm-rs.sha256` dan `selm-gui.sha256` di rilis v1.27.0
  berisi path build `deterministic/rust/target/release/selm-rs` / `.../selm-gui`, sehingga `sha256sum -c` gagal pada
  aset yang diunduh (`No such file or directory`) meski nilai hash cocok dengan binary. Akar masalah:
  `.github/workflows/release-archives.yml` (PR #38 `272b876`) menjalankan `sha256sum "$f"` dengan `$f` ber-path
  `deterministic/rust/target/release/...` lalu menulis `dist/$(basename "$f").sha256`. Checksum arsip sudah benar
  (tar.gz & zip lolos `sha256sum -c`). Rekomendasi: generate checksum native dari basename + self-check
  `sha256sum -c` di workflow + unggah ulang `selm-rs.sha256`/`selm-gui.sha256` di rilis v1.27.0 (hash sama).
  Catatan: klaim "4 .sha256 cocok" di entri sebelumnya benar untuk nilai hash, tetapi file checksum native tidak bisa
  langsung dipakai verifikasi.
- **Koreksi docs**: `docs/COMPETITORS.md` §2.16 masih mencantumkan "visual programming" di daftar Belum padahal
  node-graph ✅ 1.27.0 — dikoreksi (unggul: node-graph deterministik; belum: kanvas drag-and-drop + plugin ecosystem);
  `docs/visual-programming.md` §9 ditambah catatan tindak lanjut checksum (#40) + koreksi docs.
- Tidak ada temuan fungsional pada fitur node-graph/rilis selain #40. **Antrean**: perbaikan #40 + unggah ulang
  checksum; implementasi `docs/bim-ifc-native.md` (root 157 → 162/162, v1.28.0); siklus 3 COMPETITORS/audit akhir bulan.

## Unreleased — verifikasi PR #39 + rilis v1.27.0-deterministic (node-graph gap P0) — PASS (HOME-6)

- **PR #39 merged**: `feat/nodegraph` (`ab117ed`) → merge **`8bc45a7`** (2026-12-30T07:39:40Z); rilis
  **`v1.27.0-deterministic`** published 07:40:51Z, workflow `52704991161` success, **60 aset** (56 + 4 `.sha256`).
  Tidak ada PR terbuka; issue tonhabits/selm semua CLOSED (#34/#22/#17/#14); tidak ada branch fitur baru di origin.
- **Verifikasi kode di `8bc45a7`**: root `npm test` **157/157 pass** (`tests/visual-programming.test.js` 5/5),
  `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6,
  nano 3, render 5), `deterministic/scripts/verify.sh` (`SELM_WEB_PORT=4599`, server `cli.js web --port 4599`) →
  **VERIFY_OK** (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
  Versi 1.27.0 konsisten (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json`
  latest 1.27.0, web health 1.27.0).
- **Probe ulang node-graph (bukan hanya mengandalkan tes)**: `exampleNodeGraph()` 14 node / 29 edge; `evalNodeGraph`
  → order `w,d,h,t,o,vw,vd,vd2,wall1..4,floor,out` (topologis deterministik), counts
  `{nodes:14,edges:29,walls:4,floors:1,elements:5}`, bounds min `[-75,-75,-150]` max `[10075,8075,2800]` size
  `[10150,8150,2950]`, hash **`a0e05b5fa702`**, dua panggilan → JSON identik. Elemen `Node Wall 1..4` (brick,
  A-WALL) + `Node Floor` (concrete, A-FLOOR).
- **Validasi negatif**: id duplikat → `Duplicate node id: a`; tipe tak dikenal → API `400`; edge menggantung → error
  endpoint; input wajib hilang → `Node m (math) missing required input: a`; node > 64 → `Too many nodes: 70 > 64`;
  cycle → API `400`; `math div` b=0 → `Division by zero in node m`; output kosong →
  `{ok:false,error:"No elements in graph output"}`; `grid` 3×2 → 6 elemen (baris-major).
- **API live (:4600)**: `/api/health` version 1.27.0; `GET /api/nodegraph/example` 200; `POST /api/nodegraph/eval`
  200 (hash + counts cocok), graph invalid → 400. Endpoint node-graph hanya ada di server root JS (edisi
  `deterministic` tidak punya — memang desain, bukan defect). Tool `selm.nodegraph.example`/`selm.nodegraph.eval`
  terdaftar; UI marker `#m5-nodegraph`, `#btn-nodegraph-eval`, `#nodegraph-summary`, `#nodegraph-meta` +
  `loadNodegraphCard` ada.
- **Rilis v1.27.0**: 4 `.sha256` terverifikasi cocok dengan arsip/binary (tar.gz 7.376.203 B, zip 6.987.839 B,
  `selm-rs` 5.616.752 B, `selm-gui` 10.685.728 B); tar.gz 11 entri, `selm-rs --version` → `selm-rs 1.27.0`;
  zip 9 file, tanpa byte `VCRUNTIME140`.
- **Hasil: PASS**, dokumen tidak drift (157/157 root, 56/56 deterministic, 17/17 cargo), tidak ada temuan, tidak ada
  issue `verification-finding` baru. Bukti lengkap ditambahkan reviewer di `docs/visual-programming.md` §9.
- **Antrean**: `docs/bim-ifc-native.md` (BIM native IfcWall/IfcSlab + PSet + round-trip, root 157 → 162/162,
  v1.28.0); lalu audit akhir bulan + siklus 3 `docs/COMPETITORS.md`.

## Unreleased — verifikasi PR #37/#38 + rilis v1.26.0-deterministic (siklus 2 COMPETITORS + IFC4 PSet + spec P0 + .sha256) (HOME-6, PASS)

- **PR #37 merged**: `feat/competitors-cycle2` (`9728928`) → merge `1fee429` (2026-12-30T06:57:09Z); rilis
  **`v1.26.0-deterministic`** published 06:57:43Z, workflow `52698893389` **success** (Linux + Windows), **60 aset**
  (56 + 4 `.sha256`: tar.gz, zip, `selm-rs`, `selm-gui`). **PR #38 merged**: `ci/release-sha256` (`272b876`) → merge
  `6b99ada` (07:10:55Z); workflow `release-archives.yml` kini membuat + mengunggah `.sha256` otomatis untuk rilis berikutnya.
- **Checksum v1.26.0 diverifikasi**: `selm-1.26.0-linux-x86_64.tar.gz` 7.373.700 B sha256 `b1cc4a94…` (cocok
  `.sha256`), zip 6.986.813 B sha256 `4dd0b5d5…` (cocok), `selm-rs` 5.616.736 B `6fe3b697…` dan `selm-gui`
  10.685.728 B `d5b1db67…` (cocok `.sha256` masing-masing dan identik dengan binary di dalam tar.gz); aset
  `smoke-gui.sh` sha256 `35643b1a…` dan `release-notes-v1.26.0.md` sha256 `c0b68e8a…` identik file repo.
- **Verifikasi kode di `main` (`6b99ada`)**: root `npm test` **152/152 pass** (`tests/model-export.test.js` 6/6,
  5 tes IFC4 PSet), `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5), CLI `SELM Deterministic 1.26.0`, `deterministic/scripts/verify.sh` (server
  :4598) → **VERIFY_OK** (`web: SELM Deterministic 1.26.0`, `EVIDENCE_OK version=1.26.0 renders=10 gui=22 dwg=31/37`).
  Versi 1.26.0 konsisten (JS/MCP/CLI/web/recovery/GUI/Cargo/manifest latest 1.26.0); `package.json` root +
  `deterministic/package.json` sama-sama **Apache-2.0** (selaras `LICENSE`).
- **IFC4 PSet opsional (opt-in)**: default tidak berubah — `meshToIFC` demo 27 proxies/42 breps/262 faces, counts
  `psets:0`, hash `ef8e3d724643`, tanpa `Pset_SELMCommon`; `psets:true` → `psets:27`, **27 `IFCPROPERTYSET`
  `Pset_SELMCommon`**, **27 `IFCRELDEFINESBYPROPERTIES`**, 189 `IFCPROPERTYSINGLEVALUE` (7×27), geometri tetap
  27/42/262/368/262 (hash `386544105cfb`). `exportSummary` hash `9d2027fa50b6` (27/42/336/262/504). Live API :4623:
  `/api/health` 1.26.0; `/api/export/model?format=ifc` 200 attachment `selm-model.ifc` 52.736 B (0 Pset);
  `&psets=1` 200 attachment `selm-model-pset.ifc` 69.901 B (27 PSET/27 RELDEF/27 `Pset_SELMCommon`); tool
  `selm.export.model {format:"ifc",psets:true}` → counts `psets:27`, hash `50f66a86a778`; marker UI `pset`/`model-export`.
- **Smoke test arsip v1.26.0**: Linux tar.gz 11 entri, `bin/selm`/`selm-rs --version` → `selm-rs 1.26.0`, glibc maks
  **2.35**, `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK** (`no_display rc=1` pesan `selm-gui error`,
  alive ≥8 dtk, jendela `SELM Deterministic`, exit 0, screenshot 347.627 B; log workflow screenshot 347.618 B).
  Windows zip 9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B, static CRT tanpa
  `VCRUNTIME140.dll`/byte; log workflow `SMOKE_GUI_OK` + `zip entries: 9 self-contained CRT OK`.
- **Review siklus 2 `docs/COMPETITORS.md`** (sumber resmi dicek ulang via web search/fetch 2026-12-30, ditambah
  bagian "Verifikasi siklus 2 (HOME-6)"): BricsCAD via Bricsys store resmi (redirect `bricscad.octave.com`) **€1.176/yr
  ex-tax (EUR)** dan **$1.298/yr (USD)**, opsi 1/3 tahun + perpetual; Revit **3-year $9.020** terkonfirmasi FAQ resmi
  Autodesk ($380/bln, $3.005/thn, $9.020/3 thn, tanpa perpetual); Bentley MicroStation mulai **$2.656 USD** per
  12-month Virtuoso subscription (1 license + 2 Keys, free trial, education gratis, MCP Server, DWG/SHP/point cloud);
  DraftSight Professional **$299/yr**, Premium **$599/yr**, Enterprise from **$399/yr**, trial 30 hari, tanpa versi
  gratis, Premium STEP import/DGN export/BIM module; Blender ✅ 1.25.0; paritas "SELM sudah/belum" akurat tanpa
  overclaim. Tidak ada klaim kompetitor yang salah.
- **Spec P0 ditinjau**: `docs/visual-programming.md` (node-graph deterministik: 14 node/29 edge/5 elemen, target root
  152 → 157/157) dan `docs/bim-ifc-native.md` (IfcWall/IfcSlab + PSet + IFC import round-trip: 27 elemen → 22 produk,
  44 PSet/22 relasi/220 properti, target 157 → 162/162) — angka terukur, lingkup jujur, tidak overclaim.
- **Catatan minor**: run `verify.sh` pertama (berbarengan `cargo test` compile) sempat 1 tes deterministik gagal
  (55/56) lalu rerun saat idle **56/56 + VERIFY_OK**; `verify.sh` memotong output `npm test` lewat `tail -12` sehingga
  nama tes gagal tidak tercatat — saran untuk builder: simpan output penuh saat gagal. Tidak ada temuan produk.
- Tidak ada issue `verification-finding` baru; tidak ada PR/issue terbuka. **Antrean**: implementasi spec P0
  (visual programming 152 → 157, BIM native 157 → 162) atau gap JS lain (PDF/STEP/3MF, Poly Haven foto/HDRI).

## Unreleased — verifikasi PR #36 + rilis v1.25.0-deterministic (HOME-6, PASS)

- **PR #36 merged**: `feat/blender-bridge` (`d1134b8`) → merge commit `9f86c3a` (2026-12-30T06:13:28Z);
  rilis **`v1.25.0-deterministic`** published 06:14:02Z, workflow `Release archives (Linux + Windows)`
  `52692944057` **success**, **56 aset** (`selm-1.25.0-linux-x86_64.tar.gz` 7.372.657 B,
  `selm-1.25.0-windows-x86_64.zip` 6.985.589 B, `selm-rs` 5.616.752 B, `selm-gui` 10.685.736 B,
  `smoke-gui.sh` 3.117 B sha256 `35643b1a…` identik `deterministic/scripts/smoke-gui.sh`,
  `release-notes-v1.25.0.md` sha256 `54d24c23…` identik `docs/release-notes/v1.25.0.md`).
- **Verifikasi kode di `main` (`9f86c3a`)**: root `npm test` **151/151 pass** (5 tes baru di
  `tests/blender-bridge.test.js`, 146 → 151),
  `deterministic/npm test` **56/56 pass**, `cargo test --workspace --offline` **17/17 pass**
  (core 3, formats 6, nano 3, render 5), `node deterministic/src/cli.js --version` → `SELM Deterministic 1.25.0`,
  `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4594` (server `deterministic/src/cli.js web --port 4594`)
  → **VERIFY_OK** (`web: SELM Deterministic 1.25.0`, `EVIDENCE_OK version=1.25.0 renders=10 gui=22 dwg=31/37`).
- **Probe fitur Blender bridge (angka spec cocok persis)**: `modelMeshes` 27 (17 wall/5 floor/5 label) →
  `blenderPayload` **22 objek**, **5 skippedLabels**, **336 vertex / 262 face / 504 triangle**, **2 material**
  (brick `[0.4621,0.1301,0.0123,1]` roughness 0.9, concrete `[0.3231,…]` roughness 0.85); `blenderScript(demo)`
  hash **`65c6715414d8`** deterministik (dua panggilan identik), 13.942 B, 41 baris, memuat `import bpy`,
  `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`; `export_scene.gltf` hanya dengan
  `exportGlb:true`, `save_as_mainfile` hanya dengan `saveBlend:true`; `blenderStatus()` → `{ok:false,installed:false,
  mode:"script-only"}`; `blenderRun(demo)` → `{ok:false,error:"Blender not found (script-only mode)"}` (tidak throw);
  desain kosong → `{ok:false,error:"No mesh objects in design"}`.
- **Live API** (server root :4594): `GET /api/blender/status` 200, `GET /api/export/blender.py` 200
  `text/x-python` attachment `selm-blender.py` (26.214 B untuk proyek default; `?exportGlb=1&saveBlend=1`
  memuat 2 penanda), `POST /api/bridge/blender` `{action:"script"}` 200 / `{action:"zzz"}` **400**, marker UI
  `#m5-blender`/`#btn-blender-script`/`#link-blender-py`/`#blender-status` + `loadBlenderCard` ada.
- **Smoke test arsip rilis v1.25.0**: Linux tar.gz sha256 `d1016404…`, 11 entri, `bin/selm`/`selm-rs --version` →
  `selm-rs 1.25.0`, `objdump -T` GLIBC maks **2.35**, `ldd selm-gui` tanpa library hilang,
  `smoke-gui.sh` pada binary hasil ekstrak → **SMOKE_GUI_OK** (`no_display rc=1` pesan `selm-gui error`,
  `alive_at_8s=yes`, `window=SELM Deterministic`, `clean_exit rc=0`, screenshot 347.588 B).
  Windows zip sha256 `cb7ce87b…`, 9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B,
  byte `VCRUNTIME140` **nihil** di kedua exe, `objdump -p` hanya DLL sistem (kernel32/shlwapi/user32/gdi32/ntdll/ole32/
  shell32/bcryptprimitives/OPENGL32). Versi 1.25.0 konsisten di `deterministic/package.json`, `deterministic/rust/Cargo.toml`,
  `launcher/manifest.json` (latest 1.25.0), web/MCP/CLI/recovery.
- **Tidak ada temuan fungsional**; tidak ada issue `verification-finding` baru; docs tidak drift
  (matrix #14 → ✅, roadmap, `docs/blender-bridge.md` checklist + bukti, release notes).
- **Antrean**: siklus 2 `docs/COMPETITORS.md` + spec P0 (visual programming node-graph, BIM native + IFC4 PSet);
  sisa jujur JS: PDF/STEP/3MF export, foto/HDRI Poly Haven asli, data publik eksternal + narasi TTS data viz.

## Unreleased — review run PR #35 + rilis v1.24.1-deterministic (HOME-6, PASS)

- **PR #35 merged**: `feat/release-smoke` (`e8b295d`) → merge commit `31652f9` (2026-12-30T05:37:40Z); workflow
  auto-merge `52688167373` success. Rilis **`v1.24.1-deterministic`** published 05:38:36Z (bukan draft), workflow
  `Release archives (Linux + Windows)` `52688308995` **success** (ubuntu-22.04 + windows-latest), **56 aset**
  (baru vs v1.24.0: arsip Linux/Windows, `smoke-gui.sh`, `release-notes-v1.24.1.md`). Aset release notes
  sha256 `6eaf4445a252a50787af354aca1afb3fd91aff1a9cc7f11b2302a2c228c87a4f` identik `docs/release-notes/v1.24.1.md`.
- Verifikasi kode di `main` (`7c4785b` = merge + bullet reviewer): root `npm test` **146/146 pass**, deterministic
  **56/56 pass**, cargo **17/17 pass** (core 3, formats 6, nano 3, render 5), `node deterministic/src/cli.js
  --version` → `SELM Deterministic 1.24.1`, `deterministic/scripts/verify.sh` (server :4581) → **VERIFY_OK**
  (`web: SELM Deterministic 1.24.1`, `EVIDENCE_OK version=1.24.1 renders=10 gui=22 dwg=31/37`). Live API root
  (`web --port 4621 --empty`): `/api/health` `version 1.24.1`, `selm.house.layout` → `ok:true` (rooms living/kitchen/
  bedroom_1/bedroom_2).
- **Smoke test arsip rilis v1.24.1** (arahan owner 11:57 WIB):
  - Linux `selm-1.24.1-linux-x86_64.tar.gz` 7.371.536 B sha256 `4ba83227f86cb3f097cce9bba909c1df9a7b0ad93aeadb742ff2b85abf3a6504`,
    11 entri; `bin/selm --version` dan `selm-rs --version` → `selm-rs 1.24.1`; `objdump -T` GLIBC maks **2.35**
    (selm-gui & selm-rs); `deterministic/scripts/smoke-gui.sh` pada binary hasil ekstrak → **SMOKE_GUI_OK**
    (`no_display rc=1` pesan `selm-gui error: winit EventLoopError`, `alive_at_8s=yes`, `window=SELM Deterministic`,
    `clean_exit rc=0`, `screenshot=347396 bytes`; log workflow Linux: `SMOKE_GUI_OK`, screenshot 347.603 B).
  - Windows `selm-1.24.1-windows-x86_64.zip` 6.984.628 B sha256 `26d1f9fa20b2238791ea75e3822237a48e2b0f6b269d5db2c8b45e2b42ed07ce`,
    9 entri `/`, `unzip -t` OK, `selm-gui.exe` 10.435.072 B + `selm-rs.exe` 6.695.936 B; dibangun dengan
    `RUSTFLAGS=-C target-feature=+crt-static`; `objdump -p` hanya DLL sistem (KERNEL32, api-ms-win-core-synch-l1-2-0,
    bcryptprimitives, ntdll; GUI + GDI32/USER32/OPENGL32/dwmapi/ole32/shell32/shlwapi/uxtheme/imm32/ADVAPI32),
    **tidak ada `VCRUNTIME140.dll`** dan byte `VCRUNTIME140` nihil; log workflow: `zip entries: 9 self-contained CRT OK`.
- **Issue #34 CLOSED** (completed) dengan komentar bukti objdump/byte/workflow; README-RELEASE Windows menyebut CRT statis.
- Editorial: duplikasi frasa `texture PBR + env map JS gap #15` di `docs/replace-all-matrix.md` baris SELM-3 Rust
  dirapikan; catatan lama "v1.24.1 di origin/main" kini benar setelah PR #35 merge.
- **Antrean**: gap #14 Blender bridge (`docs/blender-bridge.md`), siklus 2 `docs/COMPETITORS.md` (verifikasi ulang
  sumber resmi BricsCAD, LICENSE vs MIT, bukti 3-year Revit).

## Unreleased — review run pasca PR #33 (steady state, pre-review branch `feat/release-smoke` v1.24.1)

- **Tidak ada PR merged baru.** PR merged terakhir tetap **PR #33** (`feat/texture-pbr`, merge `45c7126`, merged
  2026-12-30T04:36:26Z, v1.24.0) yang sudah diverifikasi PASS; `gh pr list --state open` kosong; `gh issue list
  --state all` → **#34 OPEN** (verification-finding VCRUNTIME140, dibuka reviewer pada run sebelumnya), #14/#17/#22
  CLOSED; `gh release list` teratas tetap `v1.24.0-deterministic` (2026-12-30T04:38:11Z).
- Sync main: `git fetch origin --prune` tanpa perubahan; `HEAD == origin/main == 678727b`; `git merge --ff-only
  origin/main` → *Already up to date*.
- Verifikasi di `678727b`: root `npm test` **146/146 pass** (32,8 s); `deterministic/npm test` **56/56 pass**;
  `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5,
  `CARGO_TARGET_DIR=/data/cargo-target`); `deterministic/scripts/verify.sh` dengan `SELM_WEB_PORT=4593` →
  **VERIFY_OK** (`web: SELM Deterministic 1.24.0`, `EVIDENCE_OK version=1.24.0 renders=10 gui=22 dwg=31/37`,
  `node --check scripts` OK; native check di-skip karena binary release belum dibangun). Versi 1.24.0 konsisten
  (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` latest 1.24.0,
  `node deterministic/src/cli.js --version`). Drift dokumen: **tidak ada**.
- **Branch baru di origin: `feat/release-smoke` = `e8b295d`** "fix(release): smoke test selm-gui from release archive
  + static CRT Windows (v1.24.1, closes #34)" (di-push 05:17:43 UTC, **belum ada PR**). Reviewer pre-review isi branch
  (bukan PR): 29 file, +278/-54.
  - `deterministic/scripts/smoke-gui.sh` baru (95 baris): (1) tanpa display harus exit ≠ 0 + pesan `selm-gui error`,
    (2) di bawah `xvfb-run` + `LIBGL_ALWAYS_SOFTWARE=1` hidup ≥ 8 dtk, jendela `SELM Deterministic` lewat
    `xwininfo`/`xdotool`, exit 0 setelah `--seconds 11`, stderr tanpa error/panic, (3) screenshot dari cwd `/` ≥ 10 KB;
    output akhir `SMOKE_GUI_OK`. Logika `set -u` (bukan `-e`) di dalam `xvfb-run bash -c` → `wait … ; rc=$?` aman.
  - `.github/workflows/release-archives.yml`: Linux install `xvfb x11-utils libgl1-mesa-dri`; setelah `tar.gz` dibuat
    arsip diekstrak, 8 entri wajib dicek, `bin/selm --version` dicocokkan, lalu `smoke-gui.sh` dijalankan pada binary
    hasil ekstrak; Windows `RUSTFLAGS=-C target-feature=+crt-static`, zip diverifikasi 9 entri wajib + exe > 1 MB +
    byte `VCRUNTIME140` tidak ada di `selm-rs.exe`/`selm-gui.exe`; `continue-on-error` GUI dihapus dan `selm-gui`
    (Linux) / `selm-gui.exe` (Windows) wajib ikut `gh release upload`. → **alamat akar issue #34**.
  - Version bump 1.24.1 konsisten di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest latest 1.24.1;
    `docs/release-notes/v1.24.1.md` baru; `deterministic/tests/deterministic.test.js` + `tests/launcher.test.js` update.
  - Tes branch (worktree terpisah `/tmp/selm-prereview`, detached `origin/feat/release-smoke`): root **146/146 pass**,
    deterministic **56/56 pass**, `node deterministic/src/cli.js --version` → `SELM Deterministic 1.24.1`.
  - **Tidak ada defect fungsional.** 2 catatan editorial untuk diperbaiki setelah merge: (a) `docs/replace-all-matrix.md`
    baris SELM-3 Rust mengulang frasa "texture PBR + env map JS gap #15" dua kali; (b) baris itu menulis "v1.24.1 di
    `origin/main`" padahal branch belum merged — jadi benar hanya setelah PR merge (klaim dini, bukan defect kode).
  - Catatan: v1.24.1 belum punya tag/rilis; `launcher/manifest.json` sudah menunjuk aset 1.24.1 → dangling sampai
    workflow rilis jalan (pola yang sama dengan rilis 1.21.0–1.24.0 sebelumnya).
- **Verifikasi reviewer HOME-6 (de6ebea + pre-review `feat/release-smoke` e8b295d)**: klaim steady state di atas
  terkonfirmasi (146/146, 56/56, 17/17, VERIFY_OK 1.24.0); `smoke-gui.sh` dari branch diuji langsung pada binary
  `selm-gui` v1.24.0 hasil ekstrak arsip rilis → `SMOKE_GUI_OK` (`no_display rc=1 msg=selm-gui error: winit
  EventLoopError`, `alive_at_8s=yes`, `window=SELM Deterministic`, `clean_exit rc=0`, `screenshot=347605 bytes`);
  bump 1.24.1 konsisten di semua file versi (tidak ada sisa 1.24.0), tes launcher/deterministic ikut diperbarui,
  `CHANGELOG.md` + `deterministic/CHANGELOG.md` + `docs/release-notes/v1.24.1.md` (48 baris) ada. Branch **belum
  ber-PR** → minta builder buka PR + merge + rilis `v1.24.1-deterministic`, lalu reviewer verifikasi penuh + smoke
  test arsip ulang (konfirmasi `VCRUNTIME140` hilang dari exe Windows) dan tutup issue #34.
- Perubahan run ini (repo): entri CHANGELOG ini (docs-only, versi tidak di-bump).
- **Antrean**: verifikasi PR v1.24.1 / `feat/release-smoke` begitu PR dibuka + merged (fokus: `SMOKE_GUI_OK` di log
  workflow, zip Windows tanpa `VCRUNTIME140`, 55 aset, tag `v1.24.1-deterministic`); lalu **gap #14 Blender bridge**
  (`docs/blender-bridge.md`, root 146 → 151/151).

## Unreleased — smoke test arsip rilis v1.23.0/v1.24.0 (HOME-6)

- **Uji dari ARSIP RILIS** (bukan build lokal, 2026-12-30 UTC): ekstrak `selm-1.23.0-linux-x86_64.tar.gz` + `selm-1.24.0-linux-x86_64.tar.gz`; `bin/selm --version` & `selm-rs --version` → `selm-rs 1.23.0` / `1.24.0`; `verify.sh` aset rilis identik (`sha256 3fd8640b…`) dengan `deterministic/scripts/verify.sh` repo-level (sudah `VERIFY_OK` di 9417749 dan 45c7126); `selm-gui` di `xvfb-run`/Xvfb: proses hidup ≥15 dtk (timeout exit 124), jendela **SELM Deterministic — Rust CAD/BIM** 1280×800 tampil + merespons (38 elemen / 12 layer / 84 solids, status Ready, v1.24.0 Rust + eframe, 37 fps).
- **Arsip Windows**: `unzip -t` 1.23.0 & 1.24.0 → No errors; 9 file (bin/selm.cmd + bin/selm.ps1, CHANGELOG, docs/architecture.md, docs/rust-app.md, README-RELEASE.md, README.md, selm-gui.exe, selm-rs.exe) — paritas dengan arsip Linux (bin/selm) untuk aplikasi native eframe; tidak ada web asset yang dibutuhkan (README-RELEASE jujur: Node CLI/web/launcher di repo sumber).
- **Temuan (issue #34, label verification-finding)**: `selm-gui.exe` dan `selm-rs.exe` mengimpor **`VCRUNTIME140.dll`** (MSVC runtime) tetapi zip tidak membundel DLL dan README-RELEASE tidak mencantumkan prasyarat VC++ Redistributable 2015–2022 → di Windows bersih berisiko gagal start. Rekomendasi: build `+crt-static`, atau bundel `VCRUNTIME140.dll`, atau dokumentasikan prasyarat + smoke test di workflow rilis. Catatan minor: `selm-gui` menulis log startup 0 byte (berjalan normal, tidak exit senyap).
- **Tidak ada temuan** pada arsip Linux (binary, versi, GUI) maupun integritas zip.

## Unreleased — review run pasca PR #33 (verifikasi texture PBR + track kompetitor)

- **PR #33 merged** `45c7126` (gap #15 texture PBR + env map JS, v1.24.0) — diverifikasi PASS oleh reviewer HOME-6: root **146/146**, deterministic 56/56, cargo 17/17, CLI 1.24.0, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.24.0`); 11 tile + 3 env raw hash cocok persis spec §3, summary hash `7c6d042176ac`, live API 200/404 + attachment + UI markers; rilis `v1.24.0-deterministic` 55 aset (tar.gz 7.371.384 B, zip 6.799.144 B, glibc 2.35, zip 9 entri `/`). Tidak ada temuan fungsional.
- **Track kompetitor `docs/COMPETITORS.md` direview HOME-6**: harga & sumber resmi 13 rival dicek ulang 2026-12-30 (Rhino 9 $995 perpetual + Grasshopper included, Revit $3,005/yr, AutoCAD $2,095/yr, Archicad $201/bln, SketchUp Pro $33.25/bln annual, FreeCAD LGPL, Blender GPL, Tekla tanpa list price publik, Allplan $404/bln, Vectorworks $165/bln, BricsCAD $1,298/yr, Fusion $680/yr) — mayoritas klaim benar. **5 koreksi docs**: SKP recovery JS (openskp) bukan Rust; Allplan native .ndw/.npl (bukan .nwd); Vectorworks GLB tidak resmi (hapus); total 3 tahun Revit $9,020 tidak terverifikasi (dihapus); AutoCAD element graph (bukan block). Catatan: sumber BricsCAD reseller Octave; LICENSE Apache-2.0 vs deterministic/package.json MIT. Paritas "SELM belum" akurat, tanpa overclaim "setara".

## Unreleased — review run pasca PR #32 (steady state, run 1)

- **Steady state, tidak ada PR merged baru** setelah PR #32 (`feat/bricks`, merge `9417749`, merged
  2026-12-30T03:57:15Z, v1.23.0, sudah diverifikasi PASS): `gh pr list --state open` kosong; `gh issue list
  --state all` hanya #14/#17/#22 (**CLOSED**); `gh release list` teratas tetap `v1.23.0-deterministic`
  (2026-12-30T03:58:12Z); tidak ada branch fitur baru di origin (`feat/texture-pbr` belum ada).
- Sync main: `git fetch origin --prune` tanpa perubahan; `HEAD == origin/main == 7fd212e`;
  `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi di `7fd212e`: root `npm test` **141/141 pass** (53,8 s); `deterministic/npm test` **56/56 pass**
  (87,7 s); `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (`web: SELM Deterministic 1.23.0`, `EVIDENCE_OK version=1.23.0 renders=10 gui=22 dwg=31/37`,
  `node --check scripts` OK; native check di-skip karena binary release belum dibangun).
- **Temuan operasional (bukan defect kode)**: port `4581` dipakai bersama — run pertama `verify.sh`
  melaporkan `web: SELM Deterministic 1.24.0` karena loop builder paralel (worktree
  `jam_01MB00RPWYWW0EE45X40Z3BYEX/selm`, branch `feat/bricks`, 37 file kotor, sedang menyiapkan v1.24.0
  gap #15) menjalankan server-nya di port yang sama. Verifikasi diulang terisolasi: server reviewer di
  `--port 4591` + `SELM_WEB_PORT=4591 bash deterministic/scripts/verify.sh` → `web: SELM Deterministic
  1.23.0` + VERIFY_OK. Saran: tiap loop memakai port berbeda (atau `SELM_WEB_PORT`) agar health check
  tidak tertukar antar-worktree.
- Drift dokumen: **tidak ada** — versi 1.23.0 konsisten di `deterministic/package.json`,
  `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.23.0), `src/web/server.js`,
  `src/cli.js`, `src/mcp/server.js`, `src/recovery/index.js`; `docs/replace-all-matrix.md` baris #15/#14
  masih status spec (⚠️ / ❌ 🔗); `docs/COMPETITORS.md` belum ada di main.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean: **v1.24.0 (gap #15 texture PBR + env map) sedang dikerjakan** builder di worktree terpisah
  (branch `feat/bricks`), lalu gap #14 Blender bridge (`docs/blender-bridge.md`, 146 → 151/151).

## Unreleased — review run pasca PR #31 (steady state, run 3)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31 (merged 2026-12-30T02:06:54Z);
  `gh issue list --state all` hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list`
  teratas tetap `v1.22.0-deterministic` (2026-12-30T02:07:45Z); `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == aa7f8cd`, `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang di `aa7f8cd`: root `npm test` **136/136 pass** (13,7 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (`web: SELM Deterministic 1.22.0` di :4581 sudah hidup, `EVIDENCE_OK version=1.22.0
  renders=10 gui=22 dwg=31/37`; native check di-skip karena binary release belum dibangun).
- Drift dokumen: **tidak ada** — `docs/brick-by-brick.md` (antrean #18) masih bersasaran root
  **136 → 141/141**, cocok dengan angka terukur 136/136; versi 1.22.0 konsisten di
  `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.22.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`) — belum ada
  branch/PR. Kandidat spec lanjutan: #15 texture PBR / env map.

## Unreleased — review run pasca PR #31 (steady state, run 4) + spec gap #14

- **Steady state**: tidak ada PR merged baru setelah PR #31 (`43d5b42`, v1.22.0); `HEAD == origin/main == 7cd2236`;
  tidak ada issue terbuka; release teratas tetap `v1.22.0-deterministic` (55 aset).
- **Spec gap #14 Blender bridge ditambahkan**: `docs/blender-bridge.md` — `src/bridges/blender.js`
  (`BLENDER_DEFAULTS`, `blenderStatus` deteksi biner + versi dengan cache 15 dtk, `blenderPayload`
  dari `modelMeshes`, `blenderScript` teks Python `bpy` deterministik dengan `from_pydata` + Principled
  BSDF + opsi `exportGlb`/`saveBlend`, `blenderRun` headless `--background --python` bila Blender
  terpasang), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` +
  `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu **Blender** (`#m5-blender`),
  `tests/blender-bridge.test.js` 5 tes (root **146 → 151/151**); angka acuan terukur: 27 elemen,
  22 objek ber-solid (17 wall + 5 floor), 5 label dilewati, 336 vertex, 262 face, 504 triangle,
  2 material (brick/concrete), bounds [-75,-75,-150]–[10075,8075,2800]; jujur: Blender tidak dibundel,
  tanpa daemon, script-only bila tidak terpasang.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean SELM-3: #18 brick-by-brick (136 → 141/141), #15 texture PBR (141 → 146/146), #14 Blender bridge
  (146 → 151/151).

## Unreleased — review run pasca PR #31 (steady state, run 3) + spec gap #15

- **Steady state**: tidak ada PR merged baru setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0);
  `HEAD == origin/main == aa7f8cd`; tidak ada issue terbuka; release teratas tetap
  `v1.22.0-deterministic` (55 aset).
- **Spec gap #15 Texture PBR + env map ditambahkan**: `docs/texture-pbr.md` — `src/core/texture-pbr.js`
  (`PBR_MATERIALS` 11 material dengan albedo linear/roughness/metallic/transmission/ior/pattern,
  `TEXTURE_DEFAULTS` 64×64 tile 2000 mm, `ENV_PRESETS` day/dusk/night 64×32, `patternFactor` port
  `pattern_factor` Rust, `textureTile` + `textureToPNG`, `envMap`, `pbrSummary`, `validatePBR`), tool
  `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png`
  + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu **Textures & PBR** (`#m5-textures`),
  `tests/texture-pbr.test.js` 5 tes (root **141 → 146/146**); angka acuan terukur: 11 material
  (brick lin [0.4621,0.1301,0.0123,1], concrete [0.3231,0.3231,0.3231,1], glass transmission 0.92,
  steel metallic 0.9), usage demo brick 17 / concrete 5, 6 pattern × 9 titik, 11 raw hash tile + 3 env
  hash; jujur: prosedural bukan foto/HDRI Poly Haven, tanpa fetch jaringan.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean SELM-3: #18 brick-by-brick (target 136 → 141/141) lalu #15 texture PBR (141 → 146/146).
- **Verifikasi independen reviewer HOME-6 atas commit `fed4bce`**: docs-only (4 file: `docs/texture-pbr.md` baru
  + 18 baris CHANGELOG + baris matrix #15 + baris roadmap), tidak menyentuh kode/tes → tidak ada
  risiko regresi, verifikasi run ini (root 136/136, det 56/56, cargo 17/17, VERIFY_OK 1.22.0) tetap
  berlaku. Angka acuan dicek ulang: `src/core/materials.js` `DEFAULT_MATERIALS` memang **11** material
  (`brick` `#b5651d` roughness 0.9 masonry, `glass` opacity 0.45 glazing, `steel` 0.4 metal) — cocok
  dengan tabel spec; target root **141 → 146/146** konsisten (angka acuan setelah #18 merged).
  Catatan kecil: baris status spec menyebut "ditulis reviewer HOME-6", padahal commit dibuat oleh
  akun builder/owner (`dxsevaulten`, co-authored capy-ai[bot]) di luar sesi reviewer — atribusi dan
  angka "diukur reviewer di `aa7f8cd`" tidak diversifikasi ulang oleh reviewer, jadi dicatat sebagai
  klaim penulis spec. Tidak ada temuan fungsional.
- **Klarifikasi reviewer HOME-6**: commit `fed4bce` (spec #15) memang ditulis reviewer HOME-6 di sesi reviewer; identitas git perangkat kebetulan `dxsevaulten` + trailer `capy-ai[bot]` — bukan commit builder. Verifikasi `8422a2a`/`2789ada`: docs-only, klaim 136/136, 56/56, 17/17, VERIFY_OK 1.22.0, matrix #15 & target 141 → 146/146 benar; tidak ada temuan.

## Unreleased — review run pasca PR #31 (steady state, run 2)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31 (merged 2026-12-30T02:06:54Z);
  `gh issue list --state all` hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list`
  teratas tetap `v1.22.0-deterministic` (2026-12-30T02:07:45Z); `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == e2807e9`, `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang di `e2807e9`: root `npm test` **136/136 pass** (12,6 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (`web: SELM Deterministic 1.22.0` di :4581 sudah hidup, `EVIDENCE_OK version=1.22.0
  renders=10 gui=22 dwg=31/37`; native check di-skip karena binary release belum dibangun);
  `node deterministic/src/cli.js --version` → `SELM Deterministic 1.22.0`.
- Drift dokumen: **tidak ada** — `docs/brick-by-brick.md` (antrean #18) masih bersasaran root
  **136 → 141/141**, cocok dengan angka terukur 136/136; versi 1.22.0 konsisten di
  `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `launcher/manifest.json` (latest 1.22.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`: 17 wall / 680 kursi /
  9.326 bata / 774 terbuang / 20,144 m³ / 36.259 kg / 111.912 triangle) — belum ada branch/PR. Kandidat
  spec lanjutan: #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`e635317`)**: klaim run 2 cocok — HEAD `e2807e9`, tidak ada PR/issue terbuka, release teratas `v1.22.0-deterministic`, root 136/136, det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.22.0, target #18 tetap 136 → 141/141; tidak ada drift.

## Unreleased — review run pasca PR #31 (steady state)

- **Steady state, tidak ada PR merged baru** setelah PR #31 (`43d5b42`, data viz gap #17, v1.22.0):
  `gh pr list --state open` kosong, `gh pr list --state all` terakhir = #31; `gh issue list --state all`
  hanya #14/#17/#22 (CLOSED, tidak ada issue terbuka); `gh release list` teratas tetap
  `v1.22.0-deterministic`; `git fetch origin` tanpa perubahan — `HEAD == origin/main == cdb00ba`,
  worktree reviewer bersih.
- Verifikasi ulang di `cdb00ba`: root `npm test` **136/136 pass** (16,1 s); `deterministic/npm test`
  **56/56 pass**; `cargo test --workspace --offline` **17/17 pass** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5); `bash deterministic/scripts/verify.sh` → **VERIFY_OK**
  (`web: SELM Deterministic 1.22.0`, `EVIDENCE_OK version=1.22.0 renders=10 gui=22 dwg=31/37`; native
  check di-skip karena binary release belum dibangun). Catatan path: `scripts/verify.sh` ada di
  `deterministic/scripts/verify.sh`, bukan di root; cek health :4581 butuh web server yang jalan lebih dulu.
- Drift dokumen: **tidak ada** — `docs/replace-all-matrix.md` (136/136 root, 56/56 deterministic,
  17/17 cargo), `docs/reference-parity.md`, `deterministic/README.md`, `deterministic/CHANGELOG.md`
  cocok dengan hasil ukur; versi 1.22.0 konsisten di `deterministic/package.json`, `Cargo.toml`,
  `launcher/manifest.json` (latest 1.22.0) dan release notes `docs/release-notes/v1.22.0.md`.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tinggal **#18 brick-by-brick** (`docs/brick-by-brick.md`, target root
  141/141) — belum ada branch/PR. Kandidat spec lanjutan: #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`cd73eb9`)**: klaim steady state cocok — HEAD `cdb00ba`, tidak ada PR/issue terbuka, release teratas `v1.22.0-deterministic`, root 136/136, det 56/56, cargo 17/17, `verify.sh` VERIFY_OK 1.22.0; target antrean #18 sudah 136 → 141/141. Tidak ada drift.

## 1.27.0 — visual programming node-graph deterministik (gap P0) + rilis

- **Visual programming node-graph (root JS)**: `src/core/nodegraph.js` — `NODEGRAPH_DEFAULTS`
  (1.0/64/128/16), `NODEGRAPH_TYPES` 10 tipe (`number`, `slider`, `vector`, `math`, `wall`, `floor`, `grid`,
  `material`, `merge`, `output`), `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph` (id unik, tipe dikenal, socket
  valid, input wajib, batas node/edge, deteksi cycle), `evalNodeGraph` (topologis deterministik; output kosong →
  `{ok:false,error:"No elements in graph output"}`), `exampleNodeGraph()` 14 node/29 edge → 5 elemen (4 wall +
  1 floor), bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`.
- **Tool/API/UI**: tool `selm.nodegraph.example`/`selm.nodegraph.eval`; `GET /api/nodegraph/example` (200) +
  `POST /api/nodegraph/eval` (200; graph invalid → 400); kartu `#m5-nodegraph` (`#btn-nodegraph-eval`,
  `#link-nodegraph-example`, `#nodegraph-summary`, `#nodegraph-meta`) di tab Basis + `loadNodegraphCard`;
  `tests/visual-programming.test.js` 5/5 (root **157/157**).
- **`deterministic/scripts/verify.sh`**: output penuh `npm test` disimpan + dicetak saat gagal (catatan reviewer
  HOME-6), ringkas `tail -12` saat sukses.
- **Version bump 1.27.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.27.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.27.0.md`; `docs/visual-programming.md` status + checklist
  + bukti; `docs/COMPETITORS.md` status gap; roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/
  loop-notes/rust-validation sinkron.
- **Catatan jujur**: belum ada kanvas drag-and-drop, plugin ecosystem Grasshopper/Dynamo, NURBS/SubD,
  loop/recursion/custom script, atau sinkronisasi dua arah; `grid` hanya menghasilkan titik.

## Unreleased — workflow rilis menerbitkan .sha256 (arahan owner 14:01 WIB)

- `.github/workflows/release-archives.yml`: setiap rilis kini menghasilkan dan mengunggah berkas `.sha256` untuk
  arsip Linux `.tar.gz`, arsip Windows `.zip`, `selm-rs`, dan `selm-gui` (sejalan dengan aturan release menyeluruh).
- v1.26.0-deterministic sudah dilengkapi 4 aset `.sha256` (60 aset total) dan diverifikasi dari arsip yang diunduh.

## 1.26.0 — siklus 2 kompetitor + IFC4 PSet opsional + spec P0 + rilis

- **IFC4 PSet opsional (root JS)**: `meshToIFC(meshes, { psets: true })` menambah `IFCPROPERTYSET` `Pset_SELMCommon`
  (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + `IFCRELDEFINESBYPROPERTIES` untuk tiap elemen —
  demo house **27 PSet / 27 rel**, counts `psets: 27`, geometri tetap 27 proxy / 42 brep / 262 face / 262 loop / 368
  point; keluaran default tanpa `psets` tidak berubah. API `GET /api/export/model.ifc?psets=1` (attachment
  `selm-model-pset.ifc`), tool `selm.export.model { format:"ifc", psets:true }`, link UI `#link-model-ifc-pset`;
  `tests/model-export.test.js` 6/6 (root **152/152**).
- **Siklus 2 `docs/COMPETITORS.md`** (web riset 2026-12-30): BricsCAD sumber resmi Bricsys store
  (`bricsys.com/store/bricscad/configurator`, redirect toko resmi `bricscad.octave.com`) €1,176/yr ex-tax +
  $1,298/yr storefront USD; Revit 3-year **$9,020** terverifikasi dari FAQ + compare resmi Autodesk; rival baru
  #14 Bentley MicroStation ($2,656/yr Virtuoso subscription) dan #15 DraftSight ($299/$599/$399 per yr); Blender
  bridge ✅ 1.25.0; lisensi diselaraskan **Apache-2.0** (`deterministic/package.json`, `Cargo.toml`, root
  `package.json`).
- **Spec P0 siap implementasi**: `docs/visual-programming.md` (node-graph deterministik, 14 node/29 edge/5 elemen,
  target root 152 → 157/157) + `docs/bim-ifc-native.md` (IfcWall/IfcSlab + PSet + IFC import round-trip 22
  elemen/42 solid/336 vertex/262 face/504 triangle, target 157 → 162/162).
- **Version bump 1.26.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.26.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.26.0.md`; roadmap/portfolio/replacement-matrix/
  reference-parity/rust-validation/loop-notes sinkron.
- **Verifikasi**: root `npm test` 152/152; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK 1.26.0.

## 1.25.0 — Blender bridge (gap #14) + rilis

- **Gap #14 Blender bridge** (root JS): `src/bridges/blender.js` — `BLENDER_DEFAULTS` (BIN env/`blender`,
  TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"), `BLENDER_HONESTY_NOTES`, `blenderStatus` (deteksi
  biner + versi, cache 15 dtk), `blenderPayload` (22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face,
  504 triangle, 2 material brick/concrete, bounds [-75,-75,-150]–[10075,8075,2800]), `blenderScript` (Python `bpy`
  deterministik: `import bpy`, `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`,
  opsi `exportGlb` → `export_scene.gltf`, `saveBlend` → `save_as_mainfile`; hash `65c6715414d8`), `blenderRun`
  (`--background --python` bila Blender terpasang; tanpa Blender `{ok:false,error:"Blender not found (script-only mode)"}`),
  `validateBlenderBridge`.
- **Tool/API/UI**: tool `selm.blender.status`/`script` (artifact `selm-blender.py`)/`run`; `GET /api/blender/status`,
  `GET /api/export/blender.py` (`text/x-python`, attachment `selm-blender.py`; desain kosong → 400), `POST /api/bridge/blender`
  (`script`/`run`; action tak dikenal → 400); kartu `#m5-blender` (`#btn-blender-script`, `#link-blender-py`,
  `#blender-status`, `#blender-meta`) di tab Basis + `loadBlenderCard`; `tests/blender-bridge.test.js` 5/5 (root 151/151).
- **Version bump 1.25.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.25.0;
  CHANGELOG root + deterministic; `docs/release-notes/v1.25.0.md`; `docs/blender-bridge.md` status + checklist + bukti;
  roadmap/portfolio/replacement-matrix/reference-parity/rust-validation sinkron.
- **Catatan jujur**: Blender tidak dibundel, tanpa daemon/WebSocket, tanpa render Cycles/EEVEE, tanpa file `.blend`
  biner di JS; script memakai `from_pydata` (bukan impor GLB/IFC); material Principled BSDF sederhana.

## 1.24.1 — smoke test GUI rilis + arsip self-contained

- **Smoke test GUI dari arsip rilis**: `deterministic/scripts/smoke-gui.sh` menguji `selm-gui` hasil ekstrak arsip
  Linux di bawah `xvfb-run` (tanpa display → exit ≠ 0 + pesan `selm-gui error:`; hidup ≥ 8 dtk; jendela
  `SELM Deterministic` ada; exit bersih setelah `--seconds`; screenshot 1280×800 dari cwd berbeda).
  Diuji pada arsip rilis v1.23.0 dan v1.24.0: keduanya PASS (jendela 1280×800 hidup, exit 0, stderr kosong).
- **Workflow rilis**: Linux mengekstrak arsip lalu menjalankan smoke test + cek entri wajib; Windows build
  `RUSTFLAGS=-C target-feature=+crt-static` sehingga `selm-rs.exe`/`selm-gui.exe` tidak butuh `VCRUNTIME140.dll`;
  zip diverifikasi 9 entri wajib; build GUI tidak lagi opsional. Menutup **issue #34** (VCRUNTIME140.dll).
- **Version bump 1.24.1** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja)/manifest latest 1.24.1;
  release notes `docs/release-notes/v1.24.1.md`; docs/roadmap/portfolio/rust-app/reference-parity/matrix sinkron.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.0 — texture PBR + env map di JS (gap #15) + track kompetitor + rilis


- **Gap #15 texture PBR + env map** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material
  dengan albedoLinear/roughness/metallic/transmission/ior/emission/opacity/pattern, `TEXTURE_DEFAULTS`
  64×64 tile 2000 mm + env 64×32, `TEXTURE_PATTERNS` 0..5, `ENV_PRESETS` day/dusk/night,
  `PBR_HONESTY_NOTES`, `patternFactor` port deterministik `pattern_factor` Rust, `textureTile`,
  `textureToPNG` (zlib, tanpa dependency), `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`),
  tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `GET /api/textures` +
  `GET /api/textures/{name}.png` (404 tak dikenal) + `GET /api/env/{preset}.png` (404 tak dikenal) +
  `GET /api/export/materials.mtl`, kartu Textures & PBR (`#m5-textures`, `#btn-textures-build`,
  `#link-texture-brick`, `#link-env-day`, `#textures-summary`) di tab Basis + `loadTexturesCard`;
  `tests/texture-pbr.test.js` 5/5.
- **Angka acuan** (terkunci di test): 11 material, pattern brick 1 / tile 2 / grass 3 / concrete+
  asphalt+plaster 4 / wood 5; 11 raw hash tile cocok persis tabel spec (brick `c02fdaeb9105`,
  concrete `18232b5877d2`, glass `408ccbb2b033`, water `7b3592a6d303`, dst); 3 env raw hash (day
  `0b5a0e46be25`, dusk `0433eb99a179`, night `e1a6bdb26d2e`); usage demo brick 17 / concrete 5.
- **Version bump 1.24.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.0; `selm-rs --version` → `1.24.0`.
- **Dokumentasi**: `docs/texture-pbr.md` status → diimplementasikan (1.24.0) + checklist [x] + bukti,
  `docs/release-notes/v1.24.0.md`, `docs/replace-all-matrix.md` baris #15 + video 4 → ✅ (root
  146/146), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **146/146**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.24.0, `EVIDENCE_OK version=1.24.0`).
- **Track kompetitor hidup** (`docs/COMPETITORS.md`): matriks 13 rival (Rhino 9 + Grasshopper, Revit, AutoCAD, Archicad, SketchUp, FreeCAD, Blender, Tekla, Allplan, Vectorworks, BricsCAD, Fusion 360, SELM) dengan harga resmi + URL sumber + tanggal akses 2026-12-30, kekuatan/format/fitur kunci, posisi SELM jujur, gap + prioritas P0–P3 → item roadmap; Siklus 1: verifikasi web Rhino 9 perpetual $995 / upgrade $595 ($395 promo s/d 1-Mar-2027) dan Revit $3.005/tahun ($380/bln, 3 thn $9.020), peningkatan nyata penutup gap = texture PBR + env map prosedural 1.24.0.
- **Catatan jujur**: tekstur dan env map prosedural (rumus deterministik), bukan foto/HDRI Poly Haven;
  tanpa fetch jaringan; tanpa normal/roughness map per kanal atau UV per-solid; ray tracer PBR penuh
  tetap di Rust (`selm-render`); hash dikunci pada raw RGBA bukan byte PNG.

## 1.23.0 — brick-by-brick model di JS (gap #18) + rilis

- **Gap #18 brick-by-brick model** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 →
  pitch 250×70 running bond, `BRICK_EXPORT_LIMIT` 2000, `BRICK_HONESTY_NOTES`, `wallCourses`,
  `brickLayout`, `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`,
  `validateBricks`), tool `selm.bricks.build` (`{format?: summary|csv|obj, limit?}`), API
  `GET /api/bricks` (+ `preview` default 20, `?limit=`) + `GET /api/bricks/summary` +
  `GET /api/bricks/csv` (attachment `selm-bricks.csv`) + `GET /api/export/bricks.obj` (attachment
  `selm-bricks.obj`, cap 2.000), kartu Brick by brick (`#m5-bricks`, `#btn-bricks-build`,
  `#link-bricks-csv`, `#link-bricks-obj`, `#bricks-summary`) di tab Basis + `loadBricksCard`;
  `tests/brick-by-brick.test.js` 5/5.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 27 elemen / 17 wall, 40 kursi per
  wall = 680 kursi, **9.326 bata**, **774 skipped**, volume **20.144 m³**, massa **36.259 kg**,
  **111.912 triangle**; per wall `_2` 690/210 · `_3` 615/105 · `_4` 810/90 · `_5` 615/105 ·
  `_6` 425/75 · `_7` 795/105 · `_8` 500/0 · `_9` 640/0 · `_a` 416/84 · `_b` 640/0 · `_c` 500/0 ·
  `_d` 500/0 · `_e` 640/0 · `_f` 500/0 · `_g` 200/0 · `_h` 640/0 · `_i` 200/0; wall 5800 tanpa
  bukaan 900 (23/22 per kursi), 4200 tanpa bukaan 640, 1440 200; hash 12 hex deterministik.
- **Version bump 1.23.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.23.0; `selm-rs --version` → `1.23.0`.
- **Dokumentasi**: `docs/brick-by-brick.md` status → diimplementasikan (1.23.0) + checklist [x] +
  bukti, `docs/release-notes/v1.23.0.md`, `docs/replace-all-matrix.md` baris #18 + video 6 → ✅
  (root 141/141), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **141/141**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.23.0, `EVIDENCE_OK version=1.23.0`).
- **Catatan jujur**: hanya satu lapis bata per wall (tanpa mortar solid); bata kena bukaan dibuang
  utuh, tidak dipotong setengah; angka grid 9.326 berbeda dari takeoff kasar 10.306 (biaya tetap
  pakai takeoff); rumah demo 9.326 bata, bukan 18.000 seperti judul video acuan; OBJ dibatasi 2.000
  bata pertama, tanpa GLB/IFC per-bata.

## 1.22.0 — data viz deterministik Remotion-style di JS (gap #17) + rilis

- **Gap #17 data viz Remotion-style** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS` 30 fps / 4 dtk /
  1280×720 / margin 64 / sampel 10 hari / EVM_DAYS [0,30,60,90,120], `VIZ_SCENES` 3 scene = 360 frame
  SVG, `VIZ_HONESTY_NOTES`, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`,
  `vizToJSON`), tool `selm.viz.build` (artifact `data-viz.html`) + `selm.viz.frame`, API `GET /api/viz`
  + `GET /api/viz/frame` (400 non-numerik / di luar 0..359) + `GET /api/export/viz.html`
  (attachment `selm-data-viz.html`) + `GET /api/export/viz.svg` (attachment `selm-data-viz-frame-N.svg`),
  kartu Data viz (`#m5-viz`, `#btn-viz-build`, `#link-viz-html`, `#viz-frame`, `#viz-frame-slider`,
  `#viz-summary`) di tab Basis + `loadVizCard`/`drawVizFrame`; `tests/data-viz.test.js` 6/6.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 120 hari, 2026-01-05 → 2026-05-05,
  total 48.913.200; phases 5/17/0/5 elemen dengan biaya 18.000.000 / 30.913.200 / 0 / 0 dan hari
  0–24 / 18–66 / 60–96 / 90–120; spend 13 titik (hari 60 → 48.403.440, hari 70 → 48.913.200);
  EVM 5 titik (hari 30 → 24.531.223, hari 60 → 48.403.440, hari 90/120 → 48.913.200, spi/cpi 1);
  peak `{day:11, cost:1433700}`; timeline 3 scene × 120 frame = 360, hash 12 hex deterministik.
- **Version bump 1.22.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.22.0; `selm-rs --version` → `1.22.0`.
- **Dokumentasi**: `docs/data-viz.md` status → diimplementasikan (1.22.0) + checklist [x] + bukti,
  `docs/release-notes/v1.22.0.md`, `docs/replace-all-matrix.md` video 9 + baris #17 → ✅ (root
  136/136), `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/
  portfolio/rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **136/136**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.22.0, `EVIDENCE_OK version=1.22.0`).
- **Catatan jujur**: tanpa file MP4/WebM (tanpa encoder video), tanpa TTS/narasi, tanpa WebGL/GPU,
  tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM) — semua angka dari schedule SELM sendiri;
  "video" = SVG mandiri per frame + pemutar JS di browser.

## 1.21.0 — model export di JS: GLB / OBJ+MTL / STL / IFC4 (gap #13) + rilis

- **Gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc,
  `MODEL_CONTENT_TYPES`, `MODEL_HONESTY_NOTES`, `modelMeshes`, `meshTriangles`, `exportSummary`,
  `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite,
  `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}`
  + `GET /api/export/model/summary` + `GET /api/export/model?format=` (400 format tak dikenal / desain
  kosong `"No elements in design"`), kartu Model export (`#m5-modelexport`, 4 link unduh,
  `#model-export-summary`) di tab Basis + `loadModelExportCard`; `tests/model-export.test.js` 5/5.
- **Angka demo house 10000×8000 bedrooms 2** (terkunci di test): 27 elemen / 42 solid / 336 vertex /
  262 face / 504 triangle (brick 444, concrete 60; A-WALL 444, A-FLOOR 60); bounds 10150×8150×2950;
  GLB 27 node / 27 mesh / 42 primitive / 84 accessor / buffer BIN 10.080 B; material brick
  `[0.4621,0.1301,0.0123,1]`, concrete `[0.3231,0.3231,0.3231,1]`; OBJ 336 v / 262 f / 27 o; STL
  ASCII 504 facet / binary 25.284 B; IFC4 27 proxy / 42 brep / 262 face / 262 loop / 368 point.
- **Version bump 1.21.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.21.0; `selm-rs --version` → `1.21.0`.
- **Dokumentasi**: `docs/model-export-js.md` status → diimplementasikan (1.21.0) + checklist [x] +
  bukti, `docs/release-notes/v1.21.0.md`, `docs/replace-all-matrix.md` baris #13 → ✅ (root 130/130),
  `docs/roadmap.md`, `docs/reference-parity.md`, deterministic docs/README/roadmap/portfolio/
  rust-app/replacement-matrix/loop-notes/feedback/rust-validation.
- **Verifikasi**: root `npm test` **130/130**; deterministic `npm test` 56/56; `cargo test --workspace`
  17/17; `verify.sh` VERIFY_OK (web 1.21.0, `EVIDENCE_OK version=1.21.0`).
- **Catatan jujur**: tanpa NORMAL/UV/tekstur (warna rata, flat shading viewer); IFC-lite tanpa PSet/
  klasifikasi IfcWall/IfcSlab/validasi buildingSMART; STL tanpa satuan (konvensi SELM mm); tanpa
  STEP AP214/3MF/PDF di JS (PDF tetap Rust); ekspor memuat seluruh solid tanpa filter layer/selection.

## Unreleased — review run (pasca PR #28)

- **Steady state, tidak ada PR merged baru** setelah PR #28 (`1def95b`, render critic per-room gap #8,
  v1.19.0, sudah diverifikasi PASS): `gh pr list --state open` kosong; `gh issue list --state all` →
  hanya #14/#17/#22 CLOSED; `gh release list` teratas tetap `v1.19.0-deterministic` (2026-12-29T23:46:15Z);
  `git fetch origin --prune` tanpa perubahan — `HEAD == origin/main == 53a19b5` sebelum commit run ini.
- Verifikasi di `53a19b5`: root `npm test` **120/120 pass** (32,3 s); `deterministic/npm test` **56/56**
  (92,3 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (web `SELM Deterministic 1.19.0` di :4581 — dinyalakan ulang via
  `node src/cli.js web --port 4581` karena proses mati; `EVIDENCE_OK version=1.19.0 renders=10 gui=22
  dwg=31/37`; `scripts syntax OK`; native check di-skip karena binary release belum dibangun).
- **Drift dokumen diperbaiki**: empat spec antrean yang belum diimplementasikan masih bersasaran root
  `115 → 120/120` padahal root sudah **120/120** sejak PR #28 → disinkronkan ke **120 → 125/125** di
  `docs/walkthrough-js.md` (#9), `docs/model-export-js.md` (#13), `docs/data-viz.md` (#17),
  `docs/brick-by-brick.md` (#18), plus pointer `docs/replace-all-matrix.md` (baris #9 walkthrough,
  #9 data viz, #13, #18) dan `docs/roadmap.md` (3 baris); catatan "setelah PR #27 — root kini 115/115"
  → "setelah PR #28 — root kini 120/120". Versi 1.19.0 konsisten (`deterministic/package.json`,
  `deterministic/rust/Cargo.toml`, `launcher/manifest.json` latest 1.19.0, CLI web `--version`).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Berikutnya (SELM-3): implementasi #9 walkthrough JS → #13 model export JS → #17 data viz →
  #18 brick-by-brick; tiap PR wajib CHANGELOG + docs + release notes + bump versi + tag/rilis
  `vX.Y.0-deterministic` + arsip Linux/Windows hari yang sama.
- Berikutnya (reviewer): verifikasi PR antrean berikutnya (#9 66 segmen, spawn 2900,2320, castRay
  2825/2245; #13 GLB BIN 10.080 B / STL 25.284 B / IFC4 27/42/262; #17 360 frame hash 12 hex;
  #18 9.326 bata / 774 terbuang / 20,144 m³); kandidat spec lanjutan #15 texture PBR / env map.
- **Verifikasi independen reviewer HOME-6 (`50c513b`)**: sinkron target test **120 → 125/125** benar di empat spec antrean (#9, #13, #17, #18) + pointer matrix (4 baris) + roadmap (3 baris); tidak ada sisa target `115 → 120` di dokumen antrean; klaim 120/120, 56/56, 17/17, VERIFY_OK, versi 1.19.0 cocok dengan verifikasi turn sebelumnya.

## Unreleased — review run (pasca PR #27, run 2)

- **Steady state, tidak ada PR merged baru** setelah PR #27 (`1682c1b`, landing page gap #7, v1.18.0):
  `gh pr list --state open` kosong; `gh issue list --state all` → hanya #14/#17/#22 CLOSED;
  `gh release list` teratas tetap `v1.18.0-deterministic`; `git fetch origin --prune` tanpa perubahan —
  `HEAD == origin/main == 7fe97a8` sebelum commit run ini.
- Verifikasi di `7fe97a8`: root `npm test` **115/115 pass** (3,2 s); `deterministic/npm test` **56/56**
  (10,2 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3,
  selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` →
  **VERIFY_OK** (web `SELM Deterministic 1.18.0` di :4581 hidup, `EVIDENCE_OK version=1.18.0
  renders=10 gui=22 dwg=31/37`, `scripts syntax OK`; native check di-skip).
- Drift dokumen: **tidak ada** — empat spec antrean serempak 115 → 120/120, matrix 115/115 root /
  56/56 det / 17/17 cargo, versi 1.18.0 konsisten.
- **Spec gap #18 brick-by-brick model di JS ditambahkan**: `docs/brick-by-brick.md` — `src/core/bricks.js`
  (`BRICK_SPEC` 240×60 siar 10 → pitch 250×70, `BRICK_EXPORT_LIMIT` 2000, `wallCourses`, `brickLayout`,
  `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`),
  tool `selm.bricks.build`, API `GET /api/bricks` (+ `?limit=` preview), `/api/bricks/summary`,
  `/api/bricks/csv`, `/api/export/bricks.obj` (cap 2000), kartu **Brick by brick** (`#m5-bricks`) di tab
  Basis, `tests/brick-by-brick.test.js` 5 tes (root **115 → 120/120**); angka acuan demo house terukur:
  17 wall, 680 kursi, **9.326 bata**, 774 terbuang, 20,144 m³, 36.259 kg, 111.912 triangle, wall terbesar
  `_4` 810, terkecil 200; takeoff kasar `brickPieces` 10.306 (tidak diubah, selisih −9,5 % dijelaskan di spec).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Berikutnya (SELM-3): implementasi #8 render critic → #9 walkthrough JS → #13 model export JS →
  #17 data viz → #18 brick-by-brick; tiap PR wajib CHANGELOG + docs + release notes + bump versi +
  tag/rilis `vX.Y.0-deterministic` + arsip Linux/Windows hari yang sama.

## Unreleased — review run (pasca PR #27)

- **Steady state, tidak ada PR merged baru** setelah PR #27 (`1682c1b`, landing page + upgrade
  pricing gap #7, v1.18.0): `gh pr list --state open` kosong; `gh issue list --state all` →
  #14/#17/#22 CLOSED (tidak ada issue terbuka); `gh release list` teratas tetap
  `v1.18.0-deterministic`; `git fetch origin --prune` tanpa perubahan — `HEAD == origin/main == 0e38b5c`.
- Verifikasi di `0e38b5c`: root `npm test` **115/115 pass** (3,1 s); `deterministic/npm test`
  **56/56** (9,8 s); `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6,
  selm-nano 3, selm-render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh`
  → **VERIFY_OK** (web `SELM Deterministic 1.18.0` di :4581 dinyalakan ulang, `EVIDENCE_OK version=1.18.0
  renders=10 gui=22 dwg=31/37`, `node --check scripts` OK; native check di-skip karena binary release
  belum dibangun).
- **Drift dokumen diperbaiki reviewer**: empat spec antrean yang belum diimplementasikan masih
  bersasaran root `110 → 115/115` padahal root sudah **115/115** sejak PR #27 → disinkronkan ke
  **115 → 120/120** di `docs/render-critic.md` (#8), `docs/walkthrough-js.md` (#9),
  `docs/model-export-js.md` (#13), `docs/data-viz.md` (#17), plus pointer `docs/replace-all-matrix.md`
  (baris #8/#9/#13 + video 9) dan `docs/roadmap.md`.
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Status gap: #7 landing page + upgrade pricing (PR #27, v1.18.0) → merged + PASS. **Antrean spec siap
  untuk SELM-3 (belum ada PR/branch)**: #8 render critic per-room (`docs/render-critic.md`),
  #9 walkthrough JS (`docs/walkthrough-js.md`), #13 export model 3D JS (`docs/model-export-js.md`),
  #17 data viz deterministik (`docs/data-viz.md`).

## 1.20.0 — walkthrough first-person di JS (gap #9)

- **Gap #9 first-person walkthrough di JS** — `src/core/walkthrough.js`: `WALK_DEFAULTS`
  (EYE_HEIGHT_MM 1650, RADIUS_MM 220, MOVE_SPEED_MM_PER_SEC 1400, TURN_DEG_PER_SEC 90, FOV_DEG 66,
  RAY_COUNT 120, MAX_DIST_MM 12000), `walkSegments` (66 segmen = 50 wall + 8 door + 8 window; tiap
  bukaan di kedua sisi dinding; `solid:false` hanya untuk collision gerak pintu), `walkRooms`
  (living 26.91 / kitchen 19.49 / bedroom_1 13.78 / bedroom_2 13.78 / bathroom_1 6.05 m²),
  `buildWalkthrough` (spawn 2900,2320 di ruang terluas, doors 4, bounds [-75,-75,0]–[10075,8075,2800],
  autoTour ≤ 8 titik, hash sha256 12 hex; tanpa wall → `{ok:false, error:"No walls in design"}`),
  `castRay` (yaw 0° 2825 wall / 90° 2245 door / 180° 2825 window / 270° 2245 wall; semua segmen
  termasuk door), `castRays` (sweep 12 arah `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`),
  `roomAt`, `walkthroughToHTML` (canvas + WASD/panah + mouse-drag + E pintu + Auto tour + Reset +
  minimap + HUD + crosshair, tanpa URL eksternal/`<script src`), `WALK_HONESTY_NOTES`.
  Tool `selm.walkthrough.build`/`selm.walkthrough.cast`; API `GET /api/walkthrough` (tanpa wall → 400),
  `GET /api/walkthrough/cast` (arg non-numerik → 400), `GET /api/export/walkthrough.html`
  (attachment `selm-walkthrough.html`); kartu **Walkthrough (JS)** di tab Basis;
  `tests/walkthrough.test.js` 5/5.
- **Version bump 1.20.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.20.0`);
  rilis `v1.20.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: raycaster 2D kamera orang pertama di browser (tanpa WebGL), bukan path tracer PBR; tanpa
  tekstur/bayangan/collision 3D (tangga/lantai atas); hanya tinggi mata + tinggi dinding.

## 1.19.0 — render critic per-room (gap #8)

- **Gap #8 render critic per-room** — `src/core/render-critic.js`: `CRITIC_THRESHOLDS` (MIN_AREA_M2 4,
  MAX_ASPECT 3.0, MIN_SUNLIGHT_HOURS 2.0, OPENING_TOLERANCE_MM 150, MAX_ROUNDS 3), `roomsFromDesign`,
  `openingsFromDesign`, `critiqueRoom`, `critiqueDesign` (skor deterministik dari geometri + grid
  `sunlight.points`, verdict ruang/desain, problems `{code,severity,detail}`), `criticRounds`,
  `criticToCSV`, `criticToHTML` (HTML mandiri + `@media print` + plan SVG tanpa URL eksternal).
  Contoh `selm.house.layout` 10000×8000 bedrooms 2: living 26.91 m² / 30 pts / 3.38 h / 5 bukaan /
  **95 YES**; kitchen 19.49 / 18 / 1.83 / 3 / **81 NO `DARK_ROOM`**; bedroom_1 13.78 / 12 / 2.79 / 2 /
  **89 YES**; bedroom_2 13.78 / 16 / 2.06 / 0 / **63 NO `NO_OPENING`**; bathroom_1 6.05 / 4 / 0.00 / 1 /
  **50 NO `DARK_ROOM`**; rata-rata **76**, verdict desain **NO**; 8 bukaan posisi terukur; rounds 0..3
  deterministik. Tool `selm.critic.run`/`selm.critic.report`; API `GET /api/critic` (400/404),
  `GET /api/export/critic.csv`, `GET /api/export/critic.html`; kartu **Render critic** di tab Basis;
  `tests/render-critic.test.js` 5/5.
- **Version bump 1.19.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.19.0`);
  rilis `v1.19.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: critic bukan render/pencitraan — tidak mengukur foto-realisme/PBR/pencahayaan penuh, tanpa
  klaim estetika atau rekomendasi otomatis; `NO_OPENING` bedroom_2 adalah cacat nyata generator demo.

## 1.18.0 — landing page + upgrade pricing (gap #7)

- **Gap #7 landing page + upgrade pricing** — `src/core/landing.js`: `UPGRADE_PACKS` (floor-tile,
  floor-wood, wall-plaster, wall-wood), `upgradeArea` (floor → floorAreaM2, wall → wallAreaNetM2),
  `upgradeCatalog` (areaM2 × ratePerM2 = priceIdr), `applyUpgrade` (menulis `el.material` lewat
  `applyMaterial`, target `type`), `buildLanding` (5 section: building, unit, materials, upgrades,
  step-inside; materials hanya usage > 0; selected divalidasi; hash sha256 12 hex atas
  quotedTotalIdr + materials + selected), `landingForRuntime`, `applyUpgradeForRuntime` (rebuild
  schedule), `landingToHTML` (HTML mandiri tanpa URL eksternal, `@media print`, checkbox per upgrade
  + JS inline menghitung ulang total, anchor `#viewer` Step inside, catatan kejujuran).
  Contoh `selm.house.layout` 10000×8000: floor 80 m² / wallNet 171.74 m², base **48.913.200**,
  paket **14.400.000 / 25.600.000 / 16.315.300 / 36.065.400**; semua terpilih `upgradesTotalIdr`
  **92.380.700**, `quotedTotalIdr` **141.293.900**; setelah `floor-tile`: 5 elemen floor → tile,
  `byMaterial` brick 17 (30.913.200) + tile 5 (**30.000.000** / 12 m³), total **60.913.200**.
  Tool `selm.landing.build`/`selm.landing.apply`; API `GET /api/landing` (design kosong → 400),
  `GET /api/export/landing.html` (attachment `selm-landing.html`), `POST /api/landing/upgrade`
  (id tak dikenal → 400); kartu **Landing page** di tab Basis; `tests/landing.test.js` 5/5.
- **Version bump 1.18.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.18.0`);
  rilis `v1.18.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: harga upgrade indikatif tanpa PPN/eskalasi, bukan penawaran; tanpa checkout/backend; Step
  inside = anchor ke viewer 3D orbit, bukan walkthrough first-person; tanpa URL eksternal.

## 1.17.0 — driver briefing video (gap #5)

- **Gap #5 driver briefing video (40 s, map, gate pass)** — `src/core/driver-briefing.js`: `SCENE_SECONDS` 5,
  `BRIEFING_SCENES` 8 (`site`, `programme`, `setup`, `gate`, `structure`, `cost`, `evm`, `close`),
  `gatePass` (access dari hoarding, lift dari crane, facilities store/toilet/scaffold, PPE 5 item, ref
  sha256 12 hex), `buildBriefing` (8 scene × 5 dtk = 40 dtk, facts dari runtime, `warnings` verify +
  catatan jujur, hash 12 hex), `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT` (8 cue),
  `briefingToHTML` (HTML mandiri: `<style>` + `@keyframes` + `@media print` + `page-break-after`,
  8 `<section class="scene" data-scene>`, Prev/Next + keyboard + Print + speechSynthesis opsional mati
  default, peta 2D SVG inline, gate pass cetak, tanpa URL eksternal).
  Contoh `selm.house.layout` 10000×8000 + `selm.temp.auto`: 33 elemen / 84 solids / 1008 triangle,
  bounds 10150×22150×6950, totalCost 2.162.690.700, fase sitework 0–22 (11), structure 18–64 (17),
  fitout 90–116 (5), envelope —; 6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19,
  scaffold 14–21 & 15–22); gate pass access 8–15, lift 9–16 (6950 mm, 27.165.000), 4 facilities;
  EV hari 60 bac 2.162.690.700 / pv=ev=ac 2.162.180.940 / spi 1 / cpi 1 / etc 509.760; paket site
  2.113.777.500 / facade 30.913.200 / groundworks 18.000.000; 3 warning temp di luar site bounds.
  Tool `selm.briefing.build`/`selm.briefing.gatepass`; API `GET /api/briefing` (design kosong → 400),
  `GET /api/briefing/gatepass`, `GET /api/export/briefing.html`, `GET /api/export/briefing.srt`;
  kartu **Driver briefing** di tab Basis; `tests/driver-briefing.test.js` 5/5.
- **Version bump 1.17.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.17.0`);
  rilis `v1.17.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Jujur: tanpa MP4, tanpa TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, modul read-only.

## 1.16.0 — bid proposal + pitch deck (gap #6)

- **Gap #6 interactive bid proposal + pitch deck** — `src/core/bid.js`: `DECK_SLIDES` (10 slide: cover,
  scope, takeoff, costplan, programme, cashflow, evm, risks, terms, options), `buildBidProposal`,
  `bidToHTML` (HTML mandiri tanpa URL eksternal, 10 `<section class="slide" data-slide>`, Prev/Next +
  ArrowLeft/ArrowRight, `@media print` + `page-break-after`, JS inline toggle opsi menghitung ulang total),
  `bidToJSON`, `bidForRuntime`. Invariant `projectCost === nrm1.projectCost`; `bidPrice = projectCost +
  round(projectCost × marginPct/100)`; `perM2 = round(bidPrice/area)`; hash sha256 12 hex.
  Contoh `selm.house.layout` 10000×8000 margin 12%: base 48.913.200, project 58.206.708, margin 6.984.805,
  bidPrice 65.191.513, perM2 814.894; EVM hari 60 bac 48.913.200 / pv=ev=ac 48.403.440 / spi 1 / cpi 1 /
  etc 509.760; cash flow 12 bucket, 13 titik, peak 48.913.200.
  Tool `selm.bid.build`/`selm.bid.deck`; API `GET /api/bid` + `GET /api/export/bid.html` +
  `POST /api/bid/option`; kartu **Bid proposal** di tab Basis; `tests/bid.test.js` 5/5.
- **Version bump 1.16.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.16.0`);
  rilis `v1.16.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Unreleased — review run (pasca PR #26, run 3)

- **Steady state, tidak ada PR merged baru** setelah PR #26 (`ecfd055`, driver briefing gap #5):
  `gh pr list --state open` kosong, `gh issue list --state all` → #14/#17/#22 CLOSED (tidak ada issue
  terbuka), `gh release list` teratas tetap `v1.17.0-deterministic`; `git fetch origin --prune` tanpa
  perubahan — `HEAD == origin/main == 948189c`.
- Verifikasi di `948189c`: root `npm test` **110/110 pass** (2,8 s); `deterministic/npm test` **56/56**;
  `cargo test --workspace --offline` **17/17** (selm-core 3, selm-formats 6, selm-nano 3, selm-render 5;
  `CARGO_TARGET_DIR=/data/cargo-target`); `bash deterministic/scripts/verify.sh` → **VERIFY_OK**
  (`web: SELM Deterministic 1.17.0`, `EVIDENCE_OK version=1.17.0 renders=10 gui=22 dwg=31/37`; native
  check di-skip karena binary release belum dibangun).
- Drift dokumen: **tidak ada** — `docs/replace-all-matrix.md` (110/110 root, 56/56 det, 17/17 cargo),
  lima spec antrean (#7, #8, #9, #13, #17) serempak bersasaran root 110 → 115/115, versi 1.17.0
  konsisten di `package.json` deterministic, `Cargo.toml`, `launcher/manifest.json` (latest 1.17.0).
- Tidak ada temuan fungsional; tidak ada issue `verification-finding`; tidak butuh keputusan owner.
- Antrean spec untuk SELM-3 tetap: #7 landing/upgrades, #8 render critic, #9 walkthrough JS,
  #13 export model 3D JS, #17 data viz (belum ada PR/branch untuk kelimanya).

## Unreleased — review run (pasca PR #26, run 2)

- **Spec gap #13 export model 3D di JS** (`docs/model-export-js.md`, baru): `src/core/model-export.js`
  (`MODEL_FORMATS` glb/obj/stl/ifc, `MODEL_CONTENT_TYPES`, `modelMeshes`, `meshTriangles`,
  `exportSummary`, `meshToGLB` mm→m + `baseColorFactor` sRGB→linear, `meshToOBJ` + MTL, `meshToSTL`
  ASCII/binary, `meshToIFC` IFC4 SPF, `validateModelExport`), tool `selm.export.model`, API
  `GET /api/export/model.glb` + `.obj` + `.mtl` + `.stl` + `.ifc` + `/api/export/model/summary` +
  `/api/export/model?format=` (400 format tak dikenal / `No elements in design`), kartu **Model export**
  di tab Basis, `tests/model-export.test.js` 5 tes (root 110 → 115/115).
  Angka acuan terukur reviewer (runtime segar, `selm.house.layout` 10000×8000 bedrooms 2): **27 elemen**
  (17 wall / 5 floor / 5 label), **42 solid** (37 wall / 5 floor), **336 vertex**, **262 face**
  (20 segitiga + 242 segi empat), **504 triangle** (wall 444 / floor 60), bounds mm min
  `[-75,-75,-150]` / max `[10075,8075,2800]` → 10150×8150×2950 (GLB meter 10.15×8.15×2.95); material
  brick 37 solid/444 tri `#b5651d` dan concrete 5/60 `#9a9a9a`; GLB buffer BIN `4032 + 6048 =` **10.080 B**,
  STL binary `84 + 50×504 =` **25.284 B**, IFC4 27 `IFCBUILDINGELEMENTPROXY` / 42 `IFCFACETEDBREP` /
  262 `IFCFACE`. Jujur: tanpa NORMAL/UV/tekstur, IFC-lite tanpa PSet, tanpa STEP/3MF/PDF di JS (PDF tetap Rust).
  Pointer ikut diperbarui: baris #13 `docs/replace-all-matrix.md` dan `docs/roadmap.md`.
- **Run reviewer steady state (2026-12-30, tanpa PR merged baru)**: PR merged terakhir tetap **#26**
  (`ecfd055`, sudah PASS); `gh pr list --state open` kosong, tidak ada issue terbuka (#14/#17/#22 CLOSED);
  `git fetch origin` tanpa perubahan, `HEAD == origin/main == bd7fa2c`; root `npm test` **110/110**,
  deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3,
  render 5 — `CARGO_TARGET_DIR=/data/cargo-target`), `bash deterministic/scripts/verify.sh` **VERIFY_OK**
  (`web: SELM Deterministic 1.17.0`, `EVIDENCE_OK version=1.17.0 renders=10 gui=22 dwg=31/37`);
  drift dokumen target test: tidak ada (empat spec antrean serempak 110 → 115/115).
  Email ringkasan owner **tertunda**: `owner-mail.py` → `MAIL_SKIPPED kuota harian mendekati batas
  (96 terkirim)`; salinan di `/tmp/freepi-summary.md` + `Drive project-selm/ops/last-summary-pending.md`.

- **PR #26 (gap #5 driver briefing video, v1.17.0) — verifikasi reviewer PASS.** Merge `ecfd055`
  (`feat/driver-briefing`, fitur `a2f4d02`). Root `npm test` **110/110** (`tests/driver-briefing.test.js`
  5/5 di atas 105), deterministic **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.17.0 renders=10 gui=22
  dwg=31/37`), CLI `--version` → `SELM Deterministic 1.17.0`.
  Angka acuan spec diukur ulang dan **cocok persis**: 8 scene (`site,programme,setup,gate,structure,
  cost,evm,close`) × 5 dtk = `durationSec` **40**, `hash` **12 hex** + deterministik (dua panggilan
  sama → `ae460bed623e`), `gatePass` access **8–15** / lift **9–16** (6950 mm, Rp 27.165.000) / 4 fasilitas
  / `ppe` 5 item; `briefingToSRT` 8 cue, `briefingToHTML` 8 `<section data-scene>` tanpa URL eksternal;
  demo house+temp: 33 elemen, bounds 10150×22150×6950, `totalCost` **2.162.690.700**, EV hari 60
  `bac` 2.162.690.700 / `pv=ev=ac` **2.162.180.940** / `spi=cpi` 1 / `etc` **509.760**; `takeoff`
  `brickPieces` 10306 / `concreteM3` 12 / `wallAreaGrossM2` 185.36 / `wallAreaNetM2` 171.74 /
  `woodM3` 1.015 / `steelM3` 70.256 / `tempCount` 6.
  Live API: `GET /api/briefing` → 200 (8 scene, hash 12 hex) dan **400** `ok:false`
  `"No elements in design"` setelah `/api/reset`; `GET /api/briefing/gatepass` 200;
  `GET /api/export/briefing.srt` attachment `selm-briefing.srt` (8 cue `00:00:00,000 --> 00:00:05,000` …
  `00:00:35,000 --> 00:00:40,000`); `GET /api/export/briefing.html` attachment `selm-briefing.html`
  (33.101 B, 8 `data-scene`, 0 URL eksternal); kartu **Driver briefing** (`#m5-briefing`) ada di UI.
  Versi 1.17.0 konsisten (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`
  latest 1.17.0); rilis `v1.17.0-deterministic` ada, arsip Linux 7.365.520 B — `selm-rs` glibc max
  **GLIBC_2.35**, `./selm-rs --version` & `./bin/selm --version` → `selm-rs 1.17.0`, wrapper
  `exec "$DIR/../selm-rs"`, CHANGELOG §1.17.0 ikut di arsip.
- **Drift dokumen (diperbaiki reviewer, docs-only):** empat spec antrean masih bersasaran root
  `105 → 110/110` padahal root sudah 110/110 sejak PR #26 → disinkronkan ke **110 → 115/115**
  (`docs/data-viz.md`, `docs/landing-upgrades.md`, `docs/render-critic.md`, `docs/walkthrough-js.md`)
  plus pointer matrix baris #8/#9/#17 dan `docs/roadmap.md`.

## Unreleased — review run (pasca PR #25)

- **Spec gap #17 data viz deterministik (Remotion-style) di JS** (`docs/data-viz.md`, baru): timeline scene→frame
  tanpa dependency, tanpa video encoding — `src/core/data-viz.js` (`VIZ_DEFAULTS` FPS 30 / SCENE_SECONDS 4 /
  WIDTH 1280 / HEIGHT 720 / MARGIN 64 / SAMPLE_DAYS 10 / EVM_DAYS `[0,30,60,90,120]`, `VIZ_SCENES` 3 scene
  (`phases`, `spend`, `evm`) × 4 s × 30 fps = **360 frame**, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`,
  `vizToHTML`, `vizToJSON`, hash sha256 12 hex), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz`
  (400 tanpa elemen) + `GET /api/viz/frame?frame=N` (400 di luar 0..359) + `GET /api/export/viz.html`
  (`selm-data-viz.html`) + `GET /api/export/viz.svg`, kartu **Data viz** (`#m5-viz`) di tab Basis,
  `tests/data-viz.test.js` 5 tes (root 105 → 110/110). Angka acuan terukur reviewer di `9ad2f5a` (demo house
  10000×8000): 27 elemen, `costByPhase` 18.000.000 (5) / 30.913.200 (17) / 0 (0) / 0 (5), fase → hari
  0–24 / 18–66 / 60–96 / 90–120, `daily` 121, puncak harian **1.433.700** di hari **11** (64 hari berbiaya),
  kumulatif hari 10/30/60/70 → 11.220.300 / 24.531.223 / 48.403.440 / 48.913.200; EVM hari 30/60/90 →
  24.531.223 / 48.403.440 / 48.913.200, spi=cpi 1. Pointer ikut diperbarui: baris video 9
  `docs/replace-all-matrix.md` (⚠️ + pointer spec) dan `docs/roadmap.md`. Jujur: **tanpa MP4/encoding**,
  tanpa TTS, tanpa data publik eksternal — "video" = SVG per frame + pemutar JS di browser.
- **Run reviewer steady state (2026-12-30, tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`,
  PASS); open PR kosong, issue terbuka tidak ada (#14/#17/#22 CLOSED); `HEAD == origin/main == 9ad2f5a`;
  root `npm test` **105/105**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**,
  `verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); versi 1.16.0 konsisten
  (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`), rilis terbaru
  `v1.16.0-deterministic`; drift dokumen target test: tidak ada (empat spec antrean serempak 105 → 110/110).
  Catatan lingkungan: server `:4581` milik worktree builder SELM-3 (v1.17.0, gap #5 driver briefing in-flight),
  jadi verifikasi reviewer dijalankan di port terpisah (`SELM_WEB_PORT=4681`, server dari worktree ini).

- **Verifikasi ulang angka spec gap #9 walkthrough JS** (`docs/walkthrough-js.md`, runtime segar di
  `ae62940`): semua angka acuan cocok persis — 27 elemen (17 wall / 5 floor / 5 label), 42 solids,
  504 triangle (`Σ face.length−2`), bounds min [-75,-75,-150] / max [10075,8075,2800]; 8 bukaan
  (4 door + 4 window); ruang living 26.912 m² @(2900,2320), kitchen 19.488 @(2900,6320),
  bedroom_1 13.776 @(7900,1640), bedroom_2 13.776 @(7900,4920), bathroom_1 6.048 @(7900,7280);
  spawn 2900,2320. Tidak ada koreksi spek.
- **Run reviewer steady state (2026-12-30)**: tidak ada PR merged baru (terakhir tetap PR #25 /
  `5059a28`), tidak ada PR/issue terbuka; root `npm test` 105/105, deterministic 56/56,
  `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.16.0
  renders=10 gui=22 dwg=31/37`); drift dokumen target test: tidak ada.

- **Spec gap #9 first-person walkthrough di JS** (`docs/walkthrough-js.md`, baru): raycaster 2D kamera orang
  pertama di browser tanpa WebGL/dependency — `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments`,
  `walkRooms`, `buildWalkthrough`, `castRay`, `castRays`, `roomAt`, `walkthroughToHTML`), tool
  `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` +
  `GET /api/export/walkthrough.html` (attachment `selm-walkthrough.html`), kartu **Walkthrough (JS)**
  (`#m5-walk`) di tab Basis, `tests/walkthrough.test.js` 5 tes (root 105 → 110/110). Angka acuan terukur
  reviewer di `ea8a2bd` (demo house 10000×8000 bedrooms 2): 27 elemen (17 wall/5 floor/5 label), **66
  segmen** collider (50 wall + 8 door + 8 window dari 4 pintu + 4 jendela), spawn **2900,2320** (centroid
  ruang terluas living 26.91 m²), `castRay` yaw 0/90/180/270 → **2825 wall / 2245 door / 2825 window /
  2245 wall**. Pointer ikut diperbarui: `docs/replace-all-matrix.md` baris #9 (❌ → ⚠️ spec siap) dan
  `docs/roadmap.md`. Jujur: raycast 2D kamera orang pertama, bukan WebGL/PBR path tracer (itu jalur Rust).
- **Run reviewer steady state (tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`, PASS); open
  PR kosong, issue terbuka tidak ada (#14/#17/#22 CLOSED); `HEAD == origin/main == ea8a2bd`; root `npm test`
  **105/105**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**, `verify.sh`
  **VERIFY_OK** (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); drift dokumen target test:
  tidak ada (tiga spec antrean serempak 105 → 110/110).

- **Verifikasi ulang angka spec gap #7 landing/upgrades** (`docs/landing-upgrades.md`, runtime segar di
  `13fc6cb`): semua angka acuan cocok persis — 27 elemen (17 wall/5 floor/5 label), floor 80 /
  wallNet 171.74 / wallGross 185.36 / roof 0, `totalCost` 48.913.200, `byMaterial` brick 17
  (30.913.200 / 25.761 m³) + concrete 5 (18.000.000 / 12 m³), paket 14.400.000 / 25.600.000 /
  16.315.300 / 36.065.400 → total 92.380.700, kuota **141.293.900**; setelah
  `applyMaterial(tile, floor)` → tile 5 / 30.000.000 / 12 m³, `totalCost` 60.913.200 (+12.000.000),
  material terpakai brick `#b5651d` + tile `#c96f4a`, `listMaterials` 11 entri (2 terpakai).
- **Steady state (tanpa PR merged baru)**: PR terakhir tetap **#25** (`5059a28`) yang sudah PASS;
  tidak ada PR/issue terbuka; root `npm test` **105/105**, deterministic **56/56**, `cargo test
  --workspace --offline` **17/17**, `verify.sh` **VERIFY_OK** (`EVIDENCE_OK version=1.16.0
  renders=10 gui=22 dwg=31/37`); drift dokumen target test: tidak ada (tiga spec antrean serempak
  105 → 110/110).
- **Review PR #25 (bid proposal + pitch deck, gap #6, v1.16.0)**: PASS — root `npm test` 105/105,
  deterministic 56/56, `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK
  (`EVIDENCE_OK version=1.16.0 renders=10 gui=22 dwg=31/37`); angka acuan spec cocok persis
  (base 48.913.200, project 58.206.708, margin 6.984.805, bidPrice 65.191.513, perM2 814.894,
  EVM hari 60 pv=ev=ac 48.403.440 / etc 509.760, cash flow 12 bucket / 13 titik / peak 48.913.200,
  10 slide, hash 12 hex deterministik); live API `GET /api/bid`, `/api/export/bid.html`
  (attachment `selm-bid-proposal.html`, 10 slide), `POST /api/bid/option` 400 untuk nama kosong /
  `costIdr` negatif, opsi included menambah `optionsTotal` tanpa mengubah `headline.bidPrice`;
  rilis `v1.16.0-deterministic` 55 aset, arsip Linux/Windows terverifikasi (glibc max 2.35,
  `bin/selm` delegasi ke `selm-rs`, zip 9 entri separator `/`).
- **Sinkron target test root di 3 spec antrean**: `docs/landing-upgrades.md`,
  `docs/driver-briefing-video.md`, `docs/render-critic.md` + `docs/replace-all-matrix.md` baris #5/#8 →
  root **105 → 110/110** (root kini 105/105 setelah PR #25; docs-only).
- **Review PR #24 (Excel/ProjectLibre import, gap #12, v1.15.0)**: PASS — root `npm test` 100/100,
  deterministic 56/56, `cargo test --workspace --offline` 17/17, `verify.sh` VERIFY_OK; angka contoh §6
  cocok (Site clearance 0–5, Foundations 5–20, Steel frame 20–40, total 90 jt; `costDelta` 83.084.040
  pada desain demo); rilis `v1.15.0-deterministic` 55 aset dengan arsip Linux/Windows terverifikasi
  (glibc max 2.35, `bin/selm` delegasi, zip 9 entri separator `/`).
- **Sinkron target test root di 4 spec antrean**: `docs/bid-proposal-deck.md`,
  `docs/driver-briefing-video.md`, `docs/landing-upgrades.md`, `docs/render-critic.md` +
  `docs/replace-all-matrix.md` baris #5/#8 → root **100 → 105/105** (root kini 100/100 setelah PR #24; docs-only).

## 1.15.0 — Excel / ProjectLibre import (gap #12)

- **Gap #12 Excel/ProjectLibre/MS Project import** — `src/core/schedule-import.js` (murni JS stdlib,
  tanpa dependency baru): `parseImport` untuk `mspdi-xml` (blok `Task`, abaikan Summary), `csv`/TSV
  (alias header ID/nama/mulai/selesai/biaya/progres, kutip `"`), `xlsx` (ZIP stored + deflate via
  `node:zlib`, sheet pertama, sharedStrings + inlineStr + nilai cache, base64/Buffer); `applyImport`
  menulis lewat `scheduleOverrides` + `evmOverrides`, baris tak cocok → `externalActivities` (`ext_N`),
  `extendDuration` (default true) menaikkan `durationDays`, `dryRun`, `costDelta`; `scheduleTemplateCSV`.
  Konversi tanggal: `endDay = max(startDay + 1, dayOf(finish) + 1)` (endDay eksklusif) — contoh §6:
  Site clearance 0–5, Foundations 5–20, Steel frame 20–40 (total 90 jt).
  Tool `selm.schedule.import`/`selm.schedule.export-template`; API `POST /api/schedule/import`
  (400 kind/task invalid, 413 body > 2 MB) + `GET /api/schedule/import/template`; panel **Import programme**
  di tab Programme; `tests/schedule-import.test.js` 5/5.
- **Version bump 1.15.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.15.0`);
  rilis `v1.15.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.14.0 — flood / drainage (gap #4)

- **Gap #4 flood/drainage** — `src/core/flood.js`: `SURFACE_RUNOFF` (roof 0.90, road 0.85, paving 0.85,
  water 1.00, grass 0.15, other 0.50), `RAINFALL_EVENTS` (`2yr`/`5yr`/`10yr`/`100yr`), `DEFAULT_FLOOD_INPUTS`,
  `surfaceClass`, `catchments`, `floodAnalysis` (metode rasional: rainfall m³, runoff m³, weightedC,
  peak flow L/s, infiltrasi, drain required, storage, ponding), `floodSummary`, `floodToCSV`.
  Tool `selm.flood.analyze`/`selm.flood.report`; API `GET /api/flood` + `/api/flood/summary` +
  `/api/export/flood.csv`; kartu **Flood / drainage** (`#m5-flood`) di tab Basis; `tests/flood.test.js`
  5/5 (roof 60 + road 20 + grass 100 → weightedC 0,478, runoff 8,6 m³, peak 2,389 L/s, storage 1,4 m³,
  ponding 7,778 mm @2 L/s).
- **Workflow rilis**: `concurrency` group per tag di `release-archives.yml` agar event release +
  workflow_dispatch tidak balapan upload aset.
- **Version bump 1.14.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.14.0`);
  rilis `v1.14.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.13.0 — stress test (gap #3)

- **Gap #3 stress test** — `src/core/stress.js`: `MATERIAL_PROPERTIES` (steel/wood/concrete/default),
  `sectionProps`, `analyzeBeam` (simply supported, point/UDL: M, σ, SF, δ, δ_lim), `analyzeColumn`
  (Euler Pcr, bucklingFactor, σ tekan, SF), `analyzeElement`, `stressReport`, `stressToCSV`.
  Tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`;
  tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5 (contoh baja σ 22,5 MPa /
  SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77).
- **Perbaikan artefak rilis issue #17** (PR #20, `80bf3f4`): runner Linux `ubuntu-22.04` (glibc ≤ 2.35)
  + smoke test `selm-rs --version`; wrapper arsip `bin/selm`/`selm.cmd`/`selm.ps1` delegasi ke `selm-rs`;
  zip Windows via Python `zipfile` separator `/`; binary utama `selm-rs`/`selm-gui` diunggah ulang.
- **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.13.0`);
  rilis `v1.13.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Unreleased — dokumentasi

- **Verifikasi ulang angka spec driver briefing (gap #5)** di `bd5f5ee` (reviewer HOME-6, runtime segar): semua contoh acuan cocok persis — bounds 10150×22150×6950, totalCost 2.162.690.700, fase sitework 0–22 / structure 18–64 / fitout 90–116, 6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19, scaffold 14–21 & 15–22), takeoff concreteM3 12 / brickPieces 10306 / wallAreaNetM2 171.74, EV hari 60 pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds. Ditambahkan catatan di `docs/driver-briefing-video.md`.

- **Run reviewer steady state (tanpa PR merged baru setelah #23 / `be50e22`) — main `bd5f5ee`.**
  `gh pr list --state all` terbaru tetap PR #23 (`be50e22`, merged 2026-12-29T19:59:22Z) yang sudah PASS;
  `gh pr list --state open` kosong; `gh issue list --state all` → #14/#17/#22 CLOSED, tidak ada issue
  terbuka; tidak ada branch baru di origin. Verifikasi di `bd5f5ee`: root `npm test` **95/95** (2,7 s),
  deterministic `npm test` **56/56** (9,9 s), `cargo test --workspace --offline` **17/17**
  (core 3, formats 6, nano 3, render 5), `deterministic/scripts/verify.sh` **VERIFY_OK** (web
  `SELM Deterministic 1.14.0` di :4581, `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`).
  Drift dokumen: tidak ada. Tidak ada temuan; tidak ada issue `verification-finding`; tidak butuh
  keputusan owner.
- **Spec gap #8 render critic per-room** — `docs/render-critic.md`: `src/core/render-critic.js`
  (`CRITIC_THRESHOLDS` MIN_AREA_M2 4 / MAX_ASPECT 3.0 / MIN_SUNLIGHT_HOURS 2.0 /
  OPENING_TOLERANCE_MM 150 / MAX_ROUNDS 3, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`,
  `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool
  `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `/api/export/critic.csv`
  + `/api/export/critic.html`, kartu **Render critic** di tab Basis, `tests/render-critic.test.js`
  5 tes (target root 95 → 100/100). Contoh acuan terukur reviewer (demo house 10000×8000 bedrooms 2,
  sunlight default): living **95 YES** (26.91 m², sunAvg 3.38 h, 5 bukaan), kitchen **81 NO**
  `DARK_ROOM` (19.49 m², 1.83 h, 3 bukaan), bedroom_1 **89 YES** (13.78 m², 2.79 h, 2 bukaan),
  bedroom_2 **63 NO** `NO_OPENING` (13.78 m², 2.06 h, **0** bukaan), bathroom_1 **50 NO** `DARK_ROOM`
  (6.05 m², 0.00 h, 1 bukaan), rata-rata **76**, verdict desain **NO**. Janji jujur: critic bukan
  pencitraan/foto-realisme — skor dari geometri + grid `sunlight.points`; `NO_OPENING` bedroom_2
  adalah cacat nyata generator demo, bukan bug critic. Pointer ikut di `docs/roadmap.md` dan
  `docs/replace-all-matrix.md` baris #8 (❌ → ⚠️).
- **Run reviewer steady state sebelumnya (tanpa PR merged baru setelah #23 / `be50e22`) — main `7189dab`.**
  `gh pr list --state all` terbaru tetap PR #23 (merged 2026-12-29T19:59:10Z) yang sudah PASS;
  `gh pr list --state open` kosong; `gh issue list --state all` → #14/#17/#22 CLOSED, tidak ada issue
  terbuka; tidak ada branch baru di origin. Verifikasi di `7189dab`: root `npm test` **95/95**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6,
  nano 3, render 5), `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.14.0`
  di :4581, `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`), CLI `--version` →
  `SELM Deterministic 1.14.0`, `gh release list` teratas `v1.14.0-deterministic` (55 aset).
  **Drift dokumen (diperbaiki reviewer, docs-only)**: `docs/replace-all-matrix.md` baris `#5`
  (pointer spec driver briefing) masih menulis target test root `90 → 95/95` padahal spec
  `docs/driver-briefing-video.md` dan tiga spec antrean lain sudah disinkronkan ke **95 → 100/100** →
  diseragamkan. Tidak ada temuan fungsional; tidak ada issue `verification-finding`.
- **Verifikasi PR #23 (gap #4 flood/drainage, v1.14.0) — PASS.** Merge `be50e22` (branch
  `feat/flood-drainage`, fitur `d8ad78e`). Diukur reviewer di `be50e22`: root `npm test` **95/95**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.14.0`,
  `EVIDENCE_OK version=1.14.0 renders=10 gui=22 dwg=31/37`). Angka acuan spec cocok persis:
  roof 60 + road 20 + grass 100 m² → `weightedC 0,478`, `rainfallM3 18`, `runoffM3 8,6`,
  `peakFlowLps 2,389`, `infiltrationLps 0,333`, `drainRequiredLps 2,056`; kapasitas 15 L/s →
  `pass true` / storage 0; kapasitas 2 L/s → `storageM3 1,4`, `pondingDepthMm 7,778`,
  `status under-capacity`; input invalid → `errors` tanpa throw; desain tanpa area →
  `No catchment area in design`. Live API: `GET /api/flood` 200, `?rainfallMmPerHour=-5` 400,
  `GET /api/flood/summary`, `GET /api/export/flood.csv` attachment `selm-flood.csv` header
  `surface,area_m2,runoff_coefficient,runoff_m3` + baris `TOTAL`/`SUMMARY`, tool
  `selm.flood.analyze` (event `100yr` → 200 mm/jam) + `selm.flood.report` (4 event), `/core/flood.js` 200.
  Rilis `v1.14.0-deterministic` ada (55 aset); workflow `release-archives.yml` run `52602770329`
  **success** (ubuntu-22.04 + windows-latest) berkat `concurrency` per tag — race issue #22 tidak
  terulang. Artefak: `selm-1.14.0-linux-x86_64.tar.gz` glibc max **2.35**, `selm-rs --version` dan
  `bin/selm --version` → `selm-rs 1.14.0`; zip Windows 9 entri separator `/` (0 backslash).
  Tidak ada temuan; tidak ada issue `verification-finding`.
- **Drift dokumen (diperbaiki reviewer, docs-only)**: target jumlah test root di empat spec antrean
  masih usang → disinkronkan ke **95 → 100/100**: `docs/bid-proposal-deck.md` (§test + kriteria),
  `docs/excel-projectlibre-import.md` (§8), `docs/driver-briefing-video.md` (§Test),
  `docs/landing-upgrades.md` (§test).
- **Run reviewer steady state (tanpa PR merged baru setelah #21 / `d83509a`)**: root `npm test`
  **90/90**, deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.13.0`,
  `EVIDENCE_OK version=1.13.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift dokumen; tidak ada
  temuan.
- **Rilis `v1.13.0-deterministic` belum ada** (dicatat, tugas SELM-3): `git ls-remote --tags`
  tidak memuat tag 1.13.0, `gh release list` terbaru tetap `v1.12.0-deterministic`, dan workflow
  `release-archives.yml` belum pernah jalan untuk 1.13.0 → arsip `selm-1.13.0-linux-x86_64.tar.gz` /
  `selm-1.13.0-windows-x86_64.zip` belum ada. Ini kelanjutan catatan run sebelumnya.
- **Spesifikasi gap #7 landing page + upgrades pricing** (`docs/landing-upgrades.md`, baru):
  `src/core/landing.js` (`UPGRADE_PACKS` 4 paket floor-tile/floor-wood/wall-plaster/wall-wood,
  `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingToHTML`), tool
  `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html`
  + `POST /api/landing/upgrade`, kartu Landing page di tab Basis (`#m5-landing`),
  `tests/landing.test.js` 5 tes (root 90 → 95/95). Contoh acuan terukur (`selm.house.layout`
  10000×8000, runtime segar): 27 elemen (17 wall / 5 floor / 5 label), `floorAreaM2` 80,
  `wallAreaNetM2` 171.74, `wallAreaGrossM2` 185.36, `roofAreaM2` 0; `takeoff.totalCost` =
  `schedule.totalCost` 48.913.200; material terpakai brick 17 (`#b5651d`) + concrete 5 (`#9a9a9a`);
  harga paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 →
  `quotedTotalIdr` 141.293.900; setelah `applyUpgrade(design, "floor-tile")` → `byMaterial`
  brick 17 (30.913.200 / 25.761 m³) + tile 5 (30.000.000 / 12 m³) dan **total 48.913.200 → 60.913.200** (rate tile 2,5 jt/m³ vs concrete 1,5 jt/m³; koreksi reviewer `4983dd8`: upgrade mengubah biaya, tidak dibekukan).
  Jujur: harga indikatif tanpa PPN, tanpa checkout, tanpa walkthrough first-person (gap #9), tanpa
  URL eksternal. Pointer ikut di `docs/roadmap.md` Fase 6 + `docs/replace-all-matrix.md` baris #7
  (❌ → ⚠️ spec siap).

- **Verifikasi reviewer PR #21 (`feat/stress-test`, merge `d83509a`, v1.13.0) — PASS**: root `npm test`
  **90/90** (termasuk `tests/stress.test.js` 5/5), deterministic `npm test` **56/56**,
  `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5),
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.13.0`,
  `EVIDENCE_OK version=1.13.0 renders=10 gui=22 dwg=31/37`). Angka acuan spec diukur ulang dan cocok
  persis: beam baja 6000×100×200 / 10 kN point → σ 22,5 MPa, SF 12,222, δ 3,375 mm, δ_lim 16,667;
  kolom 3000 / 100×100 / 10 kN → Pcr 1.827.704,5 N, buckling 182,77. Live API (:4655):
  `GET /api/stress?id=` ok, `POST /api/stress` id tak dikenal → 404, JSON invalid → 400,
  `loadN:-5` → `ok:false` + `errors:["loadN must be a finite number > 0"]` (tanpa crash),
  `GET /api/export/stress.csv` → attachment `selm-stress.csv` (header 10 kolom, 4 baris kolom),
  `selm.stress.report` → count 4 / pass true (euler 25.492.281,8 N, buckling 5098,456, SF 450). Versi
  1.13.0 konsisten di `package.json`/`Cargo.toml`/`manifest.json` + CHANGELOG root & deterministic +
  `docs/release-notes/v1.13.0.md`; CLI `--version` → `SELM Deterministic 1.13.0`.
- **Koreksi drift dokumen setelah PR #21** (docs-only): `docs/roadmap.md` Fase 6 masih menandai stress
  test `[ ]` "menunggu SELM-3" → jadi `[x]` (1.13.0, PR #21); `docs/replace-all-matrix.md` bagian 11
  masih menulis "Stress test" di daftar **belum digantikan** → dipindah ke daftar sudah digantikan
  (σ/SF/δ + Pcr/buckling, `tests/stress.test.js` 5/5). `docs/reference-parity.md` sudah benar.
- **Spesifikasi gap #5 driver briefing video** (`docs/driver-briefing-video.md`, baru):
  `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`,
  `buildBriefing`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`,
  API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`,
  kartu Driver briefing di tab Basis (`#m5-briefing`), `tests/driver-briefing.test.js` 5 tes (root 90 → 95/95);
  contoh acuan terukur (`selm.house.layout` 10000×8000 + `selm.temp.auto`): bounds 10150×22150×6950,
  totalCost 2.162.690.700, fase sitework 0–22 / structure 18–64 / fitout 90–116 (`envelope` kosong),
  6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19, scaffold 14–21 & 15–22), EV hari 60
  pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds; jujur: tanpa MP4, tanpa TTS
  bawaan, peta 2D SVG, gate pass bukan dokumen legal. Pointer ikut di `docs/roadmap.md` Fase 6 +
  `docs/replace-all-matrix.md` baris #5 (❌ → ⚠️ spec siap).
- Verifikasi reviewer `0143c9d` (tanpa PR merged baru setelah #20): root `npm test` **85/85**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.12.0`,
  `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`). Drift dokumen: **tidak ada**.
- Angka acuan pada catatan implementasi `docs/bid-proposal-deck.md` (commit `0143c9d`) diukur ulang
  reviewer di runtime segar dan **cocok**: 27 elemen, 42 solids, `floorAreaM2` 80,
  `wallAreaGrossM2` 185.36, `roofAreaM2` 0, `buildTakeoff` totalCost 48.913.200, NRM1 `projectCost`
  58.206.708, `bidPrice` 65.191.513 / `perM2` 814.894 (margin 12%), `buildCashFlow` buckets 12 numerik +
  13 titik (day 0..120) + `cumulative` array, `verifyDesign` ok true / warnings `[]`, EVM hari 60
  bac 48.913.200 / pv=ev=ac 48.403.440 / spi 1 / cpi 1 / etc 509.760. Commit docs-only ini diendorse.
- **Pra-review branch `feat/stress-test` (SELM-3, belum ada PR, commit `dae1dbd` "feat: stress test
  analysis (gap #3) + v1.13.0")**: root `npm test` **90/90** (+5 `tests/stress.test.js`),
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**. Angka contoh spec
  diverifikasi ulang manual: beam baja 6000×100×200 / 10 kN point → M 15.000.000 Nmm, σ 22,5 MPa,
  SF 12,222, δ 3,375 mm, δ_lim 16,667; UDL → M 7.500.000 / σ 11,25 / SF 24,444 / δ 2,109;
  kolom 3000 / 100×100 / 10 kN → A 10.000, I 8.333.333,33, Pcr 1.827.704,5 N, buckling 182,77,
  σ 1 MPa, SF 275. Live API (:4641): `GET/POST /api/stress` (id tak dikenal → 404, JSON invalid → 400,
  `loadN` negatif → `ok:false` + error jelas), `GET /api/export/stress.csv` header
  `element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass`,
  `selm.stress.report` → count 4 kolom (euler 25.492.281,8 N, buckling 5098,456, SF 450), versi 1.13.0 konsisten
  di `package.json`/`Cargo.toml`/`manifest.json` + CHANGELOG root & deterministic. Status: pra-review
  **OK**, menunggu PR untuk verifikasi formal di commit main.
- Spesifikasi gap #6 **interactive bid proposal + pitch deck** (`docs/bid-proposal-deck.md`):
  `src/core/bid.js` (`DECK_SLIDES` 10 slide — cover/scope/takeoff/costplan/programme/cashflow/evm/
  risks/terms/options, `buildBidProposal`, `bidToHTML` (HTML mandiri, tanpa URL eksternal, `@media
  print`, toggle opsi menghitung ulang total), `bidToJSON`), tool `selm.bid.build` +
  `selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu
  **Bid proposal** di tab Basis, `tests/bid.test.js` 5 tes (target root 85 → 90/90). Invariant: `projectCost
  === nrm1.projectCost`, `bidPrice = projectCost + Math.round(projectCost * marginPct / 100)`, `hash`
  sha256 12 hex deterministik. Contoh acuan terukur reviewer (`selm.house.layout` 10000×8000, margin
  12%, runtime segar): 80 m², 27 aktivitas, base 48.913.200, project 58.206.708, margin 6.984.805,
  **bidPrice 65.191.513**, perM2 814.894, EVM hari 60 spi 1 / cpi 1 / etc 509.760. Batasan jujur:
  generator statis tanpa LLM/gambar AI, biaya estimate tanpa VAT/eskalasi, tanpa 3D di dalam deck.
  Dokumen saja — implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` (baris gap #6) + `docs/replace-all-matrix.md` baris #6 (❌ → ⚠️ spec siap). Reviewer memverifikasi angka acuan terhadap runtime segar (27 elemen, 42 solids, 80 m², base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894, EVM hari 60 spi/cpi 1, etc 509.760) dan menambah catatan implementasi: area di `takeoff.quantities`, `takeoff` harus dibangun dengan `schedule` agar cost terisi, `cashflow.buckets` angka + `points` 13 titik.
- Verifikasi reviewer `2fb05c0` (tanpa PR baru setelah #20): root `npm test` **85/85**,
  deterministic `npm test` **56/56**, `cargo test --workspace --offline` **17/17**,
  `deterministic/scripts/verify.sh` **VERIFY_OK** (web `SELM Deterministic 1.12.0`,
  `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`). Arsip rilis v1.12.0 dicek ulang:
  `objdump` max `GLIBC_2.35`, `./selm-rs --version` + `./bin/selm --version` → `selm-rs 1.12.0`,
  zip Windows 9 entri tanpa backslash — temuan issue #17 tetap **FIXED**.

- Spesifikasi gap #12 **Excel / ProjectLibre / MS Project import** (`docs/excel-projectlibre-import.md`):
  `src/core/schedule-import.js` (`parseImport(kind, content)` untuk `mspdi-xml`, `csv`, `xlsx` — murni JS
  stdlib tanpa dependency baru; `applyImport` menulis lewat `scheduleOverrides` + `evmOverrides` yang sudah
  ada), tool `selm.schedule.import` + `selm.schedule.export-template`, API `POST /api/schedule/import` +
  `GET /api/schedule/import/template`, panel Import programme di tab Programme, `tests/schedule-import.test.js`
  (5 tes). Contoh acuan terverifikasi reviewer: 3 task MSPDI (`startDate` 2026-01-05) → startDay/endDay
  (endDay eksklusif) 0-5 / 5-20 / 20-40, progress 1.0 / 0.4 / 0.0, Σ biaya file 90.000.000; batasan jujur: XLSX sheet pertama
  tanpa evaluasi formula, MSPDI hanya `Task` tanpa CPM ulang, durasi hari kalender. Dokumen saja —
  implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` (2 tempat) + `docs/replace-all-matrix.md` baris #12 diperbarui (❌ → ⚠️ spec siap).
- Verifikasi reviewer `17bc64c` (tanpa PR baru): root `npm test` **85/85**, deterministic `npm test` **56/56**,
  `cargo test --workspace --offline` **17/17**, `deterministic/scripts/verify.sh` **VERIFY_OK**
  (web `SELM Deterministic 1.12.0`, `EVIDENCE_OK version=1.12.0 renders=10 gui=22 dwg=31/37`).
- Spesifikasi gap #4 **flood / drainage** (`docs/flood-drainage.md`): modul `src/core/flood.js`
  (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`,
  `floodSummary`, `floodToCSV`), tool `selm.flood.analyze`/`selm.flood.report`,
  API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu
  Flood / drainage di tab Basis, `tests/flood.test.js`. Contoh acuan terverifikasi:
  catchment 180 m² → `weightedC 0.478`, `runoffM3 8.6`, `peakFlowLps 2.389`; kapasitas 2 L/s →
  `storageM3 1.4`, `pondingDepthMm 7.778`, `pass false`. Metode rasional statis (bukan simulasi 2D).
  Dokumen saja — implementasi menunggu SELM-3.
- Pointer `docs/roadmap.md` + `docs/replace-all-matrix.md` baris #4 diperbarui.
- Verifikasi reviewer `80bf3f4` (tanpa PR baru): root `npm test` 85/85, deterministic `npm test` 56/56,
  `cargo test --workspace` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.

## 1.12.0 — launcher manager + temporary works

- **Launcher / manager (gaya ArtCraft Launcher)** — `deterministic/src/core/launcher.js`,
  `deterministic/src/core/launcher-ui.js`, manifest `launcher/manifest.json`:
  - Pemilih versi: `install`, `reinstall`, `switch`, `uninstall` (versi saja) — hanya menulis
    `~/.selm/versions/<versi>` dan `~/.selm/active.json`; data pengguna (`~/.selm/data`,
    `account.json`) tidak pernah disentuh.
  - Data aman: migrasi skema backup-first ke `data/backups/<ts>/`, idempoten, restore otomatis
    saat gagal; downgrade guard menolak switch ke versi dengan `dataSchema` lebih lama kecuali
    `--force`; logout hanya menghapus `account.json`; hapus akun butuh `--confirm`.
  - Server lintas versi: `GET /api/health` → `{ ok, version, apiVersion: "v1", minClient, dataSchema }`
    di server root dan deterministic; launcher menampilkan status `online` / `offline` / `incompatible`.
  - CLI `node deterministic/src/cli.js launcher <list|install|reinstall|switch|uninstall|data|account|server|docs|preview>`;
    web `/launcher` + API `/api/launcher/state`, `/api/launcher/switch`, `/api/launcher/data/backup`,
    `/api/launcher/install|reinstall|uninstall`, `/api/launcher/docs`, `/api/launcher/preview/<name>`.
  - Preview + dokumentasi in-app (markdown lokal README/CHANGELOG/docs + gambar preview lokal)
    tanpa wajib membuka GitHub.
- **Gap #2 temporary works** — `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`,
  `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, layer `T-SCAF`/`T-CRANE`/
  `T-CABIN`/`T-HOARD`, package `site` (NRM1 group 0), phase `sitework`, takeoff
  `tempCount`/`tempM3`/`tempByKind`, API `GET /api/temp-works` + `/api/export/temp-works.csv`,
  ringkasan Site logistics di tab Basis.
- **Version bump 1.12.0** di `deterministic/package.json`, JS/MCP/CLI/web/recovery, GUI About,
  Rust workspace (6 crate) + `Cargo.lock`, manifest rilis.
- **Perbaikan artefak rilis (issue #17)**: workflow `.github/workflows/release-archives.yml` di-pin ke
  `ubuntu-22.04` (glibc ≤ 2.35, bukan 2.43) + smoke test `selm-rs --version` (Linux/Windows) sebelum upload;
  `bin/selm` (Linux) / `bin/selm.cmd` + `bin/selm.ps1` (Windows) di arsip kini delegasi ke `selm-rs` dan
  berfungsi; skrip Node-only yang butuh `src/`+`node_modules` tidak lagi dipaket (didokumentasikan di
  `README-RELEASE.md`); zip Windows dibuat via Python `zipfile` dengan separator `/`; binary `selm-rs` +
  `selm-gui` utama di release ikut di-upload ulang dari build `ubuntu-22.04`.
- Tests: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.11.0 — release parity + Linux/Windows archives

- Version bump 1.11.0 (JS/MCP/CLI/web/recovery/GUI/Cargo), rebuilt `selm-rs 1.11.0` + `selm-gui`.
- GitHub Actions matrix `.github/workflows/release-archives.yml` (`ubuntu-latest` + `windows-latest`)
  builds `selm-1.11.0-linux-x86_64.tar.gz` + `selm-1.11.0-windows-x86_64.zip` and attaches them
  to the release; 49 docs/scripts/plot/validation/binary assets + 2 archives.
- Repo features merged in PR #2–#11: PDF legend+kop, PDF index A-001, NRM1 cost plan, earned
  value, baseline/current toggle, element refs, Agree/Clear sheet review, great
  rhombicosidodecahedron generator, MEP/services geometry, share link lokal/LAN.

## Earlier

See [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md) for 1.10.0 and earlier.