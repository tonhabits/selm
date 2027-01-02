## Sedang dikerjakan (siklus 14, target 1.47.3) — kejujuran evidence Rust + regenerasi native (issue #170)
- [x] **Increment 1** hardening `scripts/gen-rust-validation.py`: mode historis default preservasi `version`/`generatedAt`/judul/autopilot; `--native` untuk run native sungguhan; tanpa pembacaan file lokal autopilot (hanya `--autopilot-json` eksplisit); `--json-path`/`--md-path`; `tests/rust-validation-generator.test.js` 2/2; deterministic 64/64; sisa build native + regenerasi angka + sync 60 aset.
- [x] **Increment 2** guard `--native` wajib `--native-evidence` (builtAt + sha256 `selm-rs`/`selm-gui` + `cargoTest.ok`), cek binary ada + sha cocok + build >= HEAD, simpan `nativeEvidence`; `verify-evidence.py` wajib `nativeEvidence` untuk non-historis; `tests/rust-validation-generator.test.js` 3/3; deterministic 65/65; sisa build native sungguhan + regenerasi + sync 60 aset.

## Sedang dikerjakan (siklus 13, target 1.47.2) — determinisme sisa jam dinding (issue #165)
- [x] **Increment 1** `DESIGN_STAMP` untuk `generatedAt` (schedule root+det, takeoff det), `createdAt` share root, tanggal SVG render root+det; `tests/clock-determinism.test.js` 5/5; root 302/302, deterministic 62/62.
- [x] **Increment 2** `sheet-review.updatedAt`, runtime root+det `createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator `startedAt`/`endedAt` interval logis `[0,1]` ms, snapshot diff deterministik, feedback deterministic, client copy stamp; `tests/clock-determinism.test.js` 7/7; root 304/304, deterministic 62/62; launcher timestamp metadata instalasi (honesty note).
- [x] **Increment 3** bump 1.47.2 seragam (package, Cargo.toml/Cargo.lock 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, launcher manifest latest 1.47.2 + entry baru, launcher-docs, tests launcher/deterministic, export-all) + `docs/release-notes/v1.47.2.md` + README/docs sinkron + `rust-validation` ditandai historis (`historical: true`, issue #170) + `verify-evidence.py` WARN untuk data historis; verifikasi bump launcher 8/8 + deterministic 62/62 + `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.47.2`) + `RELEASE_ASSETS_OK count=52`; sisa rilis `v1.47.2-deterministic` + tutup #165.
- [x] **Increment 4** rilis `v1.47.2-deterministic` terbit **2027-01-02T14:18:44Z** (tag target `dabb443`, workflow `53309502157` success): **60 aset**, **4/4 `.sha256` lolos** (tar 7.692.780 B `585a1192582b…`, zip 7.302.989 B `3681c45aa3d2…`, `selm-rs` 5.616.752 B `739f55d3dfd8…`, `selm-gui` 10.752.888 B `40b432e8a923…`), tar 23/zip 11, `--version` `selm-rs 1.47.2`, `SMOKE_GUI_OK` (screenshot 347.440 B), glibc 2.35, PE GUI=2/CUI=3, 0 VCRUNTIME140, manifest `releasedAt` `2027-01-02T14:18:44Z`, sync final 52/52 body==notes; QUALITY #12 ✅.

## Sedang dikerjakan (siklus 13, target 1.47.2) — determinisme sisa jam dinding (issue #165)
- [x] **Increment 1** `DESIGN_STAMP` untuk `generatedAt` (schedule root+det, takeoff det), `createdAt` share root, tanggal SVG render root+det; `tests/clock-determinism.test.js` 5/5; root 302/302, deterministic 62/62.
- [x] **Increment 2** `sheet-review.updatedAt`, runtime root+det `createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator `startedAt`/`endedAt` interval logis `[0,1]` ms, snapshot diff deterministik (id hash + label/at stamp), feedback deterministic (createdAt/id/updatedAt), client copy stamp; `tests/clock-determinism.test.js` 7/7; root 304/304, deterministic 62/62; launcher timestamp metadata instalasi (honesty note); sisa bump/rilis 1.47.2.

## Sedang dikerjakan (siklus 12, target 1.47.1) — determinisme meta clock (issue #152)
- [x] **Increment 1** `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` + id deterministik di `src/core/design-graph.js` + `deterministic/src/core/design-graph.js`, `selm.export.json` via `serializeDesign`, tes `tests/element-id.test.js` 5/5; root `selm.export.json` dua proses segar 72.750 B sha256 `ae8adafc…` identik; PR #164 merge `7dcf070`.
- [x] **Increment 2** bump 1.47.1 seragam (package, Cargo.toml/Cargo.lock 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, launcher manifest latest 1.47.1 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.47.1.md` + CHANGELOG/docs sinkron; verifikasi bump launcher **8/8** (16,6 dtk) + deterministic **62/62** (65,8 dtk) + `verify.sh` **`VERIFY_OK`** (78,4 dtk; deterministic 62/62 55,0 dtk; `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`; sisa rilis `v1.47.1-deterministic` (increment 3) — **increment 3 selesai**.
- [x] **Increment 3** rilis `v1.47.1-deterministic` terbit **2027-01-02T09:49:24Z** (tag → `49f8d25`, workflow `53280634537` success): **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos**, `SMOKE_GUI_OK`, **52/52 digest pendamping == main**, body == `docs/release-notes/v1.47.1.md` (3.913 char); tar 23 entri / zip 11 file; `bin/selm --version` → `selm-rs 1.47.1`.

## Selesai di 1.47.0 (rilis v1.47.0-deterministic 60 aset, 2027-01-02T05:49:55Z) — kernel loose geometry + definisi parametrik + boolean/offset + plumbing user-facing (issue #151 ditutup)
- [x] **Increment 1** `src/core/geometry-kernel.js` validate/repair loose mesh deterministik + `tests/geometry-kernel.test.js` 5/5 (root 276/276, PR #155 merge `47bdf3a`); angka terkunci `10de0109c859`/`98a6dd511e0c` → `10de0109c859`.
- [x] **Increment 2** `src/core/loose-geometry.js` + wiring design graph bounds/verify/cleanup/makeFaces/model-export/render + 5 tes (root 281/281, PR #156 merge `d3b29df`).
- [x] **Increment 3** `src/core/parametric-definition.js` data tree item/list/tree + 13 node + solver + cache + bake idempoten + 5 tes (root 286/286, PR #157 merge `5f20db9`).
- [x] **Increment 4** `src/core/geometry-boolean.js` union/difference/intersection kotak sejajar sumbu + offset poligon cembung/kotak + error terstruktur + 5 tes (root 291/291, PR #158 merge `4d69056`).
- [x] **Increment 5** plumbing user-facing runtime artifact `geometry-kernel`, 9 tool, API HTTP + CSV loose, kartu UI `#m5-kernel` + 4 honesty notes + fix #159/§175 + 5 tes (root 296/296, PR #160 merge `76ad8dc`).
- [x] **Version bump 1.47.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.47.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.47.0.md` + CHANGELOG/docs sinkron; verifikasi bump launcher **8/8** (21,8 dtk) + deterministic **62/62** (79,8 dtk) + `verify.sh` **`VERIFY_OK`** (110,8 dtk; `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`.
- [x] **Rilis `v1.47.0-deterministic`** (increment 6b, 2027-01-02): tag target `4be2958d418c4053de5b827ba3d3d4365ba54457754e7ace4b1790c185885ba4`, published `2027-01-02T05:49:55Z`, workflow `53256348210` success → **60 aset** + **4/4 `.sha256` lolos** + tar 23 entri/zip 11 file + `--version` `selm-rs 1.47.0` + **smoke GUI arsip `SMOKE_GUI_OK`** (screenshot 347.494 B) + glibc maks GLIBC_2.35 + PE GUI=2/CUI=3 + 0 VCRUNTIME140; sync final 52/52 pasca-merge PR bukti rilis; rilis lama v1.46.0–v1.37.0 CHANGELOG manual; manifest `releasedAt` nyata; QUALITY #13 ✅.

## Selesai di 1.46.0 (onboarding/first-run 4 langkah + rilis v1.46.0-deterministic 60 aset)
- [x] **Core + 5 tes** `src/core/onboarding.js` + `tests/onboarding.test.js` → root **271/271** (PR #146 merge `81368f0`).
- [x] **Endpoint + UI**: `GET /api/onboarding` read-only + overlay `#onboarding` + tombol `#btn-onboarding` + empty-state `#onboarding-empty` + `styles.css` + wiring `app.js` + tes ke-5 diperluas (PR #147 merge `d2f1322`).
- [x] **Hardening + bukti visual**: `aria-controls`/`aria-expanded`/`aria-describedby`, `:focus-visible`, target 44 px, `prefers-reduced-motion`; `docs/assets/selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, 396.219 B) + 5 screenshot PNG di README; QUALITY #10 ✅ (PR #148 merge `9e5ad71`).
- [x] **Version bump 1.46.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.46.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.46.0.md` + CHANGELOG/docs sinkron; verifikasi bump launcher 8/8 + deterministic 62/62 + `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`.
- [x] **Rilis `v1.46.0-deterministic`**: tag/commit `143c3c1`, published **2027-01-02T02:04:29Z**, workflow `53233368388` success → **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.661.243 B** `f5f8fc45d270…`, zip **7.271.966 B** `f0a0ea6102b7…`, `selm-rs` **5.616.736 B** `3d3ce64a74dc…`, `selm-gui` **10.752.880 B** `fa47422baf4a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.544 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); sync final `sync-release-assets.yml` run `53234619183` success (52/52 aset pendamping 0 mismatch, body exact 9.286 char / 9.368 B, `CHANGELOG.md` 922.977 B digest `fc51695bd01b…` == main) + upload `CHANGELOG.md` manual ke 9 rilis lama v1.45.0–v1.37.0, semua tetap 60 aset digest `fc51695bd01b…`.

## Selesai di 1.45.0 (wall/room recognition lite + rilis v1.45.0-deterministic 60 aset)
- [x] `src/core/plan-recognition.js` (`PLAN_RECOGNITION_DEFAULTS`, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`) + `tests/plan-recognition.test.js` 5/5 → root **266/266** (103,7 dtk increment 4); denah 10000×8000 tebal 150 → 4 wall `pair` 9850×7850 + 1 room 77.3225 m² perimeter 35400 hash `a46a5d653a3e`; partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`; polyline A-ROOM 2000×1000 → 2 m² perimeter 6000.
- [x] Plumbing/UI: runtime `planRecognition()`/`setPlanRecognition()`/`clearPlanRecognition()`, tool `selm.plan.recognize/recognition/recognition.clear`, API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + `GET /api/export/plan-recognition.csv`, `/api/state` ringkasan `planRecognition`, kartu Basis `#m5-planrecognize` + `loadPlanRecognitionCard`/`runPlanRecognition`/`clearPlanRecognition`.
- [x] Hardening round-trip + kasus sudut: nested room ditolak hash `2eb873789e8e`/`5bdb545e6f12`, pasangan miring 3-4-5 hash `2079dca8725e`, non-sejajar 5.7° 2 single, overlap 30% 2 single/penuh pair, boundary snap 1 mm hash `4d829b564e71`, validasi API/tool/CSV, determinisme lintas proses `deepEqual` seluruh artifact + CSV.
- [x] **Version bump 1.45.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.45.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.45.0.md` + CHANGELOG/docs sinkron; verifikasi bump deterministic 62/62 + `verify.sh` `VERIFY_OK` + `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37` + `RELEASE_ASSETS_OK count=52`.
- [x] **Rilis `v1.45.0-deterministic`**: tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `53216253958` success → **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.651.135 B** `c40aca3a7d0a…`, zip **7.261.970 B** `51e95eff9ade…`, `selm-rs` **5.616.752 B** `bd7acb1f4af4…`, `selm-gui` **10.752.888 B** `91e97951e204…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.403 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); sync `sync-release-assets.yml` run `53218958512` success (52/52 pendamping 0 mismatch, body exact 10.544 B, CHANGELOG 893.484 B `a8677fce54dd…` == main) + upload `CHANGELOG.md` manual ke 8 rilis lama v1.44.0–v1.37.0 tetap 60 aset digest `a8677fce54dd…`.
- Jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE tanpa DWG biner/ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT/OCR/lubang/ruang bersarang/dinding lengkung/wall opening, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## Selesai di 1.44.0 (NURBS/SubD lite + rilis v1.44.0-deterministic 60 aset)
- [x] `src/core/nurbs-lite.js` (NURBS_DEFAULTS hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1_024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp, NURBS_HONESTY_NOTES 3 poin, validateNurbsModel, evalCurve de Boor homogen, sampleCurve, evalSurface tensor-product rasional, sampleSurface, subdivideQuadMesh Catmull-Clark 1 level, evaluateNurbs, nurbsSummary, nurbsToCSV, validateNurbsArtifact, nurbsArtifactSummary) + `tests/nurbs-subd.test.js` 5/5 → root **261/261** (129,1 dtk increment 1; 140,7 dtk increment 2; 141,7 dtk increment 3; 139,7 dtk increment 4); hash acuan `curve_ref cd9333d934d5`, `arc_ref 441f68242a9f`, `surf_ref cdf6e4492198`, `cube 2d2409f0e6f6`, `patch e73adc712b40`.
- [x] Plumbing tool/API/UI: runtime `nurbsLite()`/`setNurbsLite()`/`clearNurbsLite()`, tool `selm.nurbs.eval/list/clear`, API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + `GET /api/export/nurbs.csv`, `/api/state` ringkasan `nurbsLite`, kartu Basis `#m5-nurbs` + `loadNurbsCard`/`evalNurbsModel`/`clearNurbs`.
- [x] Hardening round-trip + bukti §7: derajat 1/3, domain non-0..1, bobot rasional eksak, surface bilinear, single quad boundary, limit, CSV lintas proses, validasi API/tool/artifact.
- [x] **Version bump 1.44.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.44.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.44.0.md` + CHANGELOG/docs sinkron; rilis `v1.44.0-deterministic` terbit (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B); tar 11 entri/zip 9 file, `selm-rs 1.44.0`, glibc maks `GLIBC_2.35`, 0 `VCRUNTIME140`.
- Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## Selesai di 1.43.0 (impor STEP AP214 lite + rilis v1.43.0-deterministic 60 aset)
- [x] `src/core/step-import.js` (STEP_IMPORT_DEFAULTS hashLen 12/maxBytes 2_000_000/maxEntities 20_000/maxProducts 500/maxSolids 500/maxFaces 5_000/stamp, STEP_IMPORT_HONESTY_NOTES 3 poin, parseStepEntities, importStep, stepImportSummary hash 12 hex pure JS, stepImportToCSV, validateStepImport) + `tests/step-import.test.js` 5/5 → root **256/256** (122,5 dtk increment 4); demo house 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm.
- [x] Plumbing tool/API/UI: runtime `stepImports()`/`setStepImports()`/`clearStepImports()`, tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + `GET /api/export/step-import.csv`, `/api/state` ringkasan `stepImports`, kartu Basis `#m5-stepimport` + `loadStepImportCard`/`importStepFile`/`clearStepImports`.
- [x] Hardening round-trip + bukti §7: determinisme lintas proses seluruh summary, 22 product id/name == entity PRODUCT, batas maxProducts/maxSolids/maxFaces pada demo house, fallback multi-orphan `product_1`/`product_2`, tool/API error limit/unit.
- [x] **Version bump 1.43.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.43.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.43.0.md` + CHANGELOG/docs sinkron; rilis `v1.43.0-deterministic` terbit (tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.484.327 B** `2ece549d8dc9…`, zip **7.095.414 B** `5dc67e25f9b5…`, `selm-rs` **5.616.736 B** `d1c5a79b6179…`, `selm-gui` **10.685.728 B** `27181c4060bc…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.415 B).
- Jujur: subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## Selesai di 1.42.0 (impor BCF/komentar lite + audit trail review lokal + bump versi)
- [x] `src/core/bcf-import.js` (BCF_IMPORT_DEFAULTS hashLen 12/maxTopics 200/maxComments 500/maxBytes 5_000_000/maxEntries 1000/stamp, BCF_IMPORT_HONESTY_NOTES 3 poin, readZipStore store-only + CRC32/EOCD, decodeXmlEntities, parseBcfMarkup, importBcf summary + hash 12 hex SHA-256 pure JS, bcfImportSummary, bcfImportToCSV, validateBcfImport) + `src/core/review-audit.js` (REVIEW_AUDIT_DEFAULTS hashLen 12/maxEvents 1000/stamp/author selm@local/genesis 000000000000, REVIEW_AUDIT_HONESTY_NOTES 3 poin, normalizeAuditEvents, appendAuditEvent hash chain 12 hex, auditSummary, auditToCSV, validateReviewAudit).
- [x] Plumbing tool/API/UI: `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `POST /api/bcf/import` + `GET/DELETE /api/bcf/imports` + `GET /api/export/bcf-import.csv` + `GET/DELETE /api/review/audit` + `GET /api/export/review-audit.csv`, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook `POST /api/sheets/review` + impor BCF; `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 -> root **251/251** (150,8 dtk; increment 4).
- [x] **Version bump 1.42.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.42.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.42.0.md` + CHANGELOG/docs sinkron; rilis `v1.42.0-deterministic` terbit (tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.473.817 B** `39e5b6ca06e1…`, zip **7.085.076 B** `2fde8f67e844…`, `selm-rs` **5.616.736 B** `f101f27f07e4…`, `selm-gui` **10.685.736 B** `871f6e357c4c…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.518 B).
- Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

## Selesai di 1.41.0 (IDS lite v2 + 4D schedule linking lite + bump versi)
- [x] `src/core/ids-lite.js` (IDS_DEFAULTS hashLen 12/maxRules 64, IDS_HONESTY_NOTES 3 poin, IDS_RULES I01–I10, idsSpecs, idsApplicable, idsCheck, idsSummary hash 12 hex, idsToCSV, validateIds) + `src/core/schedule-link.js` (SCHEDULE_LINK_DEFAULTS hashLen 12/maxLinks 500/defaultLagDays 0, SCHEDULE_LINK_HONESTY_NOTES 3 poin, normalizeLinks, scheduleLinkSummary hash 12 hex, applyScheduleLinks lag/clamp/no-mutasi/skipped, scheduleLinkToCSV, validateScheduleLinks).
- [x] Plumbing tool/API/UI: `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `/api/ids-check` + CSV + `/api/ids-rules` + `/api/schedule/links` + CSV, kartu Basis `#m5-ids` + kartu Programme `#m5-schedulelink`.
- [x] `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root **241/241** (176,4 dtk); deterministic **62/62** dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan logika `deterministic/`/Rust selain string versi).
- [x] **Version bump 1.41.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.41.0 + entry baru, launcher-docs, tests/launcher, deterministic.test, rust-validation) + `docs/release-notes/v1.41.0.md` + CHANGELOG/docs sinkron; rilis `v1.41.0-deterministic` **terbit** (tag/commit `d7bb898`, published **2027-01-01T03:59:10Z**, workflow `53085455318` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK`; detail `docs/release-notes/v1.41.0.md`.
- Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

## Selesai di 1.40.0 (climate/sunpath/solar/comfort lite + bump versi)
- [x] `src/core/climate.js` (`CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES`, `CLIMATE_SAMPLES` 3 set beku, `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` hash 12 hex, `climateToCSV`, `validateClimate`) + tool `selm.climate.summary/sun` + API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv` + kartu Basis `#m5-climate`.
- [x] `tests/climate.test.js` 5/5 → root **231/231**; deterministic **62/62** (verifikasi reviewer terakhir); `verify-evidence.py` `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`.
- [x] **Version bump 1.40.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.40.0 + entry baru, launcher-docs, tests/launcher, rust-validation) + `docs/release-notes/v1.40.0.md` + CHANGELOG/docs sinkron; rilis `v1.40.0-deterministic` **terbit** (target `60378ad`, published **2027-01-01T01:09:55Z**, workflow `53067127385` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK`; detail `docs/release-notes/v1.40.0.md`.
- Jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi per orientasi indeks relatif, comfort memakai pita tetap 20–26 °C / RH 30–70 % (default comfort 0 % untuk ketiga sample karena RH 71–87 %), bukan standar ASHRAE 55/SNI; UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

## Selesai di 1.39.0 (viewer BCF viewpoints + pengukuran 3D lite + bump versi)
- [x] `src/core/viewpoint-measure.js` + `src/core/bcf.js` `opts.viewpoints` + tool `selm.viewpoint.*`/`selm.measure.*` + API `/api/viewpoints`/`/api/measures`/`/api/export/measures.csv` + kartu Basis `#m5-viewer`.
- [x] `tests/bcf-viewer-measure.test.js` 5/5 → root **226/226**; deterministic **62/62** (reviewer terakhir); `verify-evidence.py` `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`.
- [x] **Version bump 1.39.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.39.0 + entry baru, launcher-docs, tests/launcher, rust-validation) + `docs/release-notes/v1.39.0.md` + CHANGELOG/docs sinkron; rilis `v1.39.0-deterministic` (tag `a8546a1`, published **2026-12-31T17:04:31Z**, workflow `53004969870` success; 60 aset + 4/4 `.sha256` + smoke GUI `SMOKE_GUI_OK` 347.534 B).
- Jujur: kamera ortogonal lokal di atas proyeksi 2D canvas (bukan WebGL/perspektif), titik ukur center AABB elemen tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade; UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

## Selesai di 1.38.0 (roof framing lite + bump versi + rilis)

- [x] `src/core/roof-framing.js`: `TRUSS_DEFAULTS` beku (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary`, `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`; SHA-256 pure JS tanpa `node:crypto`.
- [x] Demo `selm.parametric.update {w:11000}`: 20 truss / 80 anggota / `totalLengthMm 420260.616` / `volumeM3 7.5647` / `massKg 3782.35` / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³ hash `c09487895d4c`; tanpa atap → 0 hash `e3b0c44298fc`.
- [x] Tool `selm.roof.framing`/`selm.roof.framing.add` (`selm.roof.add` lama tetap); API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`; takeoff `trussCount 20`/`trussMemberCount 80`/`trussLengthM 420.261`/`trussVolumeM3 7.5647`/`trussMassKg 3782.3453` + BOM `Rangka atap kayu`; `truss` → phase `structure` + package `roofing`; warning verify non-blocking; kartu Basis `#m5-roofframe` + 3 catatan jujur; `/api/state` tidak berubah.
- [x] `tests/roof-framing.test.js` 5/5 → root **221/221**; deterministic **61/61**; `tests/launcher.test.js` 8/8; `verify-evidence.py` `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`.
- [x] **Version bump 1.38.0** seragam + `docs/release-notes/v1.38.0.md` + docs sinkron; rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`).
- [x] Jujur: generator geometri + takeoff kasar atap gable saja — bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap, bukan kuda-kuda hip/mansard/flat.

## Selesai di 1.37.0 (diffDesigns lokal + rilis)

- [x] `src/core/diff-designs.js`: `DIFF_DEFAULTS`, `diffFields`, `elementDigest`, `diffDesigns`, `designDiffSummary`, `diffDesignsCSV`, `validateDesignDiff`, `hasDesignDiff`; SHA-256 pure JS; baseline `project.artifacts["design-baseline"]`.
- [x] Demo house 27 elemen: self-diff 0/0/0 hash `e3b0c44298fc`; mutasi 1 ubah `wall_0001.params.height` 2800→3000 + hapus `wall_0017` + tambah `wall_0099` → added 1/removed 1/changed 1 hash `760f4dc7849d` CSV 4 baris 75 B; `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; elemen dibalik identik.
- [x] Tool `selm.diff.baseline`/`selm.diff.designs`; API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv`; kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur; `/api/state` tidak berubah.
- [x] `tests/diff-designs.test.js` 5/5 → root **216/216**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK 1.37.0; live API health 1.37.0.
- [x] **Version bump 1.37.0** + rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`).
- [x] Jujur: diff data elemen per id — bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline salinan memori tanpa file disk/clock.

## Selesai di 1.36.0 (Rule check lite / IDS subset + rilis)

- [x] `src/core/rule-check.js`: `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES`, `RULE_SET` 6 aturan R01–R06, `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks`, `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek).
- [x] Demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen): R01 17/17; R02 4 pintu → 1 gagal `wall_0005` `width=700 < 800`; R03 4/4; R04 5/5; R05 27/27; R06 22/22 → **79 cek, 78 lolos, 1 gagal**, hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; koreksi spec: 17+4+4+5+27+22 = 79 (bukan 80), dengan 1 gagal → passed 78.
- [x] Tool `selm.rules.check` (`{format:"summary"|"csv"}`); API `GET /api/rule-check` 200 `{ok:true,summary}` (memuat `results`), `GET /api/rule-check.csv` 200 `text/csv; charset=utf-8` attachment `selm-rule-check.csv`, desain kosong 200 `ok:true`; `/api/state` tidak berubah; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur.
- [x] `tests/rule-check.test.js` 5/5 → root **211/211**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0; live API health 1.36.0.
- [x] **Version bump 1.36.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.36.0.
- [x] Rilis `v1.36.0-deterministic` — (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`).
- [x] Jujur: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum; 6 aturan tetap belum bisa dikonfigurasi pengguna lewat berkas.

## Selesai di 1.35.0 (BCF 2.1 lite + rilis)

- [x] `src/core/bcf.js`: `BCF_DEFAULTS` (`version: "2.1"`, `author: "selm@local"`, `topicType: "Clash"`, `topicStatus: "Open"`, `priority: "Normal"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES`, `bcfGuid` (sha256 `selm-bcf:` → `8-4-4-4-12`), `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign` (zip store-only via `zipStore` dari `step-3mf.js`), `bcfSummary`, `validateBcf`; `zipStore` diekspor dari `step-3mf.js`.
- [x] Referensi demo house 10000×8000 bedrooms 2 bathrooms 1: 31 clash → **31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`**; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163` `Clash wall_0001 vs wall_0002`; review `A-101 cleared` note `cek ulang` → 1 topik `Sheet A-101 cleared` 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`.
- [x] Tool `selm.bcf.export` (+ `{format:"bcf"}` base64); API `GET /api/bcf/summary` 200 `{ok:true,summary}`, `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf` mulai `PK\u0003\u0004`; desain kosong 200 topik 0; `/api/state` tidak berubah; UI kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur.
- [x] `tests/bcf-lite.test.js` 5/5 → root **206/206**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.35.0; live API health 1.35.0.
- [x] **Version bump 1.35.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.35.0.
- [x] Rilis `v1.35.0-deterministic` — (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- [x] Jujur: BCF 2.1 lite — tanpa header `bcf.version` lengkap, tanpa komentar bertingkat/`<Comment>`, tanpa `<DocumentReference>`, tanpa snapshot PNG, tanpa federasi IFC, tanpa BCF API/import; GUID topik turunan sha256 bukan GUID IFC; id elemen SELM di `IfcGuid` (pemetaan lite); sudut dinding AABB ikut menjadi topik.

## Selesai di 1.34.0 (Clash detection deterministik + rilis)

- [x] `src/core/clash.js`: `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox` (`solidsBounds`; tanpa solids → `null`), `findClashes` (urut `a|b`, id `clash_0001…`, overlap/volume/center), `clashSummary` (`elements`, `pairsChecked`, `clashes`, `totalVolumeMm3`, `totalVolumeM3`, `byKind`, `truncated`, `hash` 12 hex sha256 kanonik), `clashToCSV` (header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`), `clashBoxes`, `validateClash`.
- [x] Referensi demo house 10000×8000 bedrooms 2 bathrooms 1: 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³** (3.832.500.000 mm³); terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³; 24 clash [75,75,2800] 15.750.000 mm³; 3 clash 31.500.000 mm³; CSV 32 baris (header + 31) 2.181 B sha256 `212584beb1f1…`; `validateClash` ok.
- [x] Tool `selm.clash.check` (+ `{csv:true}`); API `GET /api/clash-check` 200 `{ok,summary,clashes,boxes}`, `GET /api/export/clashes.csv` 200 `text/csv; charset=utf-8` attachment `selm-clashes.csv`; `/api/state` tidak berubah; UI kartu Basis `#m5-clash` + `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk".
- [x] `tests/clash-detection.test.js` 5/5 → root **201/201**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.34.0; live API root health 1.34.0.
- [x] **Version bump 1.34.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.34.0.
- [x] Rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) — 60 aset (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.398.964 B `3136e6c8…`, zip 7.010.732 B `af0c0f67…`, selm-rs 5.616.736 B `f178d550…`, selm-gui 10.685.728 B `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B; detail `docs/release-notes/v1.34.0.md`).
- [x] Jujur: AABB kotak batas per elemen — **bukan** uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding ikut terhitung karena ketebalan dinding 150 mm — alat bantu deteksi dini, bukan putusan model salah.

## Selesai di 1.33.0 (Steel connections lite + rilis)

- [x] `src/core/steel-connections.js`: `STEEL_CONN_DEFAULTS` (plateW 200, plateH 200, plateT 10, boltD 16, boltLen 40, boltRows 2, boltCols 2, jointTolMm 300, steelDensityKgM3 7850, layer `S-CONN`), `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`.
- [x] Referensi 2 kolom baja 300×300×2800 di `(0,0)`/`(5800,0)` + 1 balok baja 200×300 `start [0,0] end [5800,0] z 2500` → 2 joint (`conn_0001` start / `conn_0002` end); plateMassKg 6,28; boltMassKg 0,5051; totalMassKg 6,7851; 2 pelat / 8 baut; CSV 5 baris (header + 4 data), 256 B sha256 `486054f3c5aa…`; `validateSteelConnections` ok.
- [x] Plumbing: `conn` → package NRM1 `frame`; `phaseForElement` conn → structure; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg` (0 tanpa conn); BOM row `Sambungan baja`; warning verify non-blocking `Steel connection outside beam/column bounds`.
- [x] Tool `selm.steel.connections` (+ `{csv:true}`) dan `selm.steel.add` (`addToDesign?:boolean`); API `GET /api/steel-connections` 200 `{ok,summary,joints,pieces}`, `GET /api/export/steel-connections.csv` 200 `text/csv` attachment `selm-steel-connections.csv`, `POST /api/steel-connections/add` 200 `{ok,added,summary}` (design tanpa balok/kolom → added 0); `/api/state` tidak berubah; UI kartu `#m5-steelconn` + tombol `data-steelconn-add` + link CSV + badge `Joints: N`.
- [x] `tests/steel-connections.test.js` 5/5 → root **196/196**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.33.0; live API root `:4901`: `/api/health` 1.33.0, default design 0 joint (tanpa balok), setelah layout referensi 2 joint / 4 pieces / total 6,7851 kg, CSV 256 B sha256 `486054f3c5aa…`, POST add 2 elemen report ok.
- [x] **Version bump 1.33.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.33.0.
- [x] Rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success Linux + Windows) — 60 aset (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.395.823 B `e3b4a35c…`, zip 7.007.911 B `e905e395…`, selm-rs 5.616.752 B `d8fbb1b9…`, selm-gui 10.685.736 B `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B; detail `docs/release-notes/v1.33.0.md`).
- [x] Jujur: takeoff geometrik (jumlah, volume, massa) dari dimensi yang diberikan — **bukan** design sambungan struktural (tanpa cek geser baut, tarik/tekan pelat, las, momen kapasitas), bukan Tekla Connection Designer, CSV potongan **bukan** file `.nc1` DSTV biner.

## Selesai di 1.32.0 (Feature tree deterministik / project browser)

- [x] `src/core/feature-tree.js`: `FEATURE_TREE_KINDS`, `buildFeatureTree`, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex; SHA-256 pure JS tanpa `node:crypto` agar `/core/feature-tree.js` bisa diimpor browser), `featureTreeToCSV` (header `path,kind,id,type,count`, LF, escape kutip), `toggleFeatureGroup` (hanya layer yang ada; layer tak dikenal → `null`, tidak menambah layer). Grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis; daun urut `el.id`; elemen tanpa layer masuk grup `(no layer)`.
- [x] Demo house 10000×8000: 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31` (runtime `SELM Project`); CSV 32 baris (header + 31 node) 2.143 B sha256 `0437832f24c4…`; determinisme dua panggilan + elemen ditambah terbalik tetap hash sama, daun urut id.
- [x] Tool `selm.tree.summary` (+ `{csv:true}`) dan `selm.tree.toggle` (`verifyDesign` tetap `ok`); API `GET /api/feature-tree` (200 `{ok,tree,rows,summary}`), `GET /api/feature-tree.csv` (200 `text/csv`, attachment `selm-feature-tree.csv`), `POST /api/feature-tree/toggle` (200 `{ok,layers}`, layer salah 400); `/api/state` tidak berubah; UI tab `Tree` (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, Hide/Show, chip ref, catatan kejujuran) + `renderFeatureTree` di `app.js`.
- [x] `tests/feature-tree.test.js` 5/5 → root **191/191**; deterministic 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.32.0.
- [x] **Version bump 1.32.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.32.0.
- [x] Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).
- [x] Jujur: pohon fitur read-only deterministik grup layer → elemen; **bukan** riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing.

## Selesai di 1.31.0 (PDF export di root JS)

- [x] `src/core/pdf-js.js`: `PDF_DEFAULTS`, `PAGE_KEYS` 8 halaman, `PDF_HONESTY_NOTES`, `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`; penulis PDF 1.4 tanpa dependensi (Helvetica base-14 F1/F2, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp).
- [x] Demo house 10000x8000 `index,plan` A3: 2 halaman `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, 5.572 B, hash `84bcb548d539`; A4 `[0 0 841.89 595.28]`, A2 `[0 0 1683.78 1190.55]`; determinisme lintas proses `Alpha`/`Beta`; `validatePdf` 3 cek.
- [x] `MODEL_FORMATS` + `pdf`, tool `selm.pdf.export` + `selm.export.model {format:"pdf"}`, API `GET /api/export/pdf` + `/api/pdf-js/summary`, kartu `#m5-pdfjs` + `loadPdfJsCard`; `tests/pdf-js.test.js` 5/5 → root **186/186**; deterministic 56/56; cargo 17/17.
- [x] **Version bump 1.31.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.31.0; issue #49 `openskp` `^1.11.0` ikut rilis.
- [x] Jujur: PDF JS lembar garis skematik wireframe, bukan paritas visual `pdf.rs` (tanpa axon/raster/hatch/dimensi otomatis/PDF-A; footprint bbox mesh, label centroid, font base-14); `pdf.rs` Rust tetap ada.

## Selesai di 1.30.0 (STEP AP214 + 3MF export di root JS)

- [x] `src/core/step-3mf.js`: `meshToSTEP` (42 FACETED_BREP / 42 CLOSED_SHELL / 262 ADVANCED_FACE / 262 FACE_OUTER_BOUND / 262 POLY_LOOP / 336 CARTESIAN_POINT, timestamp header konstan `1970-01-01T00:00:00`) + `meshTo3MF` (zip store-only + CRC32, 22 object / 336 vertex / 504 triangle, `unit="millimeter"`); `MODEL_FORMATS` + `MODEL_CONTENT_TYPES` memuat `step`/`3mf`.
- [x] API `GET /api/export/step` + `GET /api/export/3mf` + `GET /api/step-3mf/summary`; tool `selm.step.export`/`selm.3mf.export`; kartu Basis `#m5-step3mf` + `loadStep3mfCard`.
- [x] `tests/step-3mf.test.js` 5/5 → root **181/181**; deterministic 56/56; cargo 17/17.
- [x] **Version bump 1.30.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.30.0.
- [x] Jujur: tanpa B-rep analitik, tanpa warna/layer AP214, tanpa import STEP, 3MF core spec saja, PDF tetap Rust.

## Selesai di 1.29.2 (byte + hash IFC/DWG/SKP deterministik gap P1 kecil)

- [x] **Normalisasi DWG**: `deterministic/src/recovery/autocad/dwg.js` timestamp header/summary + `fingerPrintGuid`/`versionGuid` tetap; `document.js` `SELM-META` tanpa `meta.createdAt/updatedAt`/nama design, judul `SELM`.
- [x] **Normalisasi SKP**: `deterministic/src/recovery/sketchup/skp.js` `createVff({guidSeed:1, saveTime, definitionTime, modelGuid})` tetap.
- [x] **Tes/bukti**: `tests/element-id.test.js` 4/4 (hash + bytesLength IFC/DWG/SKP); root **176/176**; probe dua proses segar: IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B.
- [x] **Version bump 1.29.2** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.29.2.

## Selesai di 1.29.1 (elementId deterministik root JS gap P1 kecil)

- [x] `src/core/design-graph.js`: `nextId` tanpa `Date.now()`/acak, `createDesign().id = dsg_0001`, anti-tabrakan (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`); `tests/element-id.test.js` 4/4; root 176/176; IFC `a4cfa987148e` 72.205 B.

## Selesai di 1.29.0 (DWG native + SKP importer/exporter root JS gap P1)

- [x] **Modul DWG native** (`src/core/dwg-native.js`): `DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`; AC1032 via engine deterministic; round-trip 27 elemen/42 solid/336 v/262 f, bounds 10150×8150×2950 mm.
- [x] **Modul SKP importer/exporter** (`src/core/skp-import.js`): `SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`; VFF via openskp deterministic; header `fffeff0e53006b00`, round-trip 27 elemen/42 solid/336 v/262 f, atribut layer/material/type pulih.
- [x] **Tool/API/UI**: `selm.dwg.export`/`import` + `selm.skp.export`/`import`; `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`; kartu `#m5-dwg` + `#m5-skp`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5.
- [x] **Version bump 1.29.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.29.0.
- [x] **Verifikasi**: root `npm test` 172/172; deterministic `npm test` 56/56.

## Selesai di 1.28.0 (BIM authoring native + IFC4 PSet + round-trip impor IFC gap P0)

- [x] **Modul BIM native** (`src/core/bim-native.js`): `BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`.
- [x] **Angka terkunci**: 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, 368 titik, hash `5b390e240c77`; `psets:false` → 0 PSet; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- [x] **Tool/API/UI**: `selm.bim.summary`/`ifc`/`import`; `GET /api/bim/summary`, `GET /api/export/bim.ifc` (`application/x-step`, `?psets=0`), `POST /api/bim/import`; kartu `#m5-bim`; `tests/bim-ifc-native.test.js` 5/5.
- [x] **Version bump 1.28.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.28.0.
- [x] **Verifikasi**: root `npm test` 162/162; deterministic `npm test` 56/56.

## Selesai di 1.27.0 (visual programming node-graph gap P0)

- [x] **Node-graph deterministik** (`src/core/nodegraph.js`): 10 tipe node, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph` 14 node/29 edge/5 elemen (4 wall + 1 floor), bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`; tool `selm.nodegraph.example`/`eval`, API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`, kartu `#m5-nodegraph`; `tests/visual-programming.test.js` 5/5.
- [x] **`verify.sh`**: simpan output penuh `npm test` saat gagal (catatan reviewer HOME-6), `tail -12` saat sukses.
- [x] **Version bump 1.27.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.27.0.
- [x] **Verifikasi**: root `npm test` 157/157; deterministic `npm test` 56/56.


## Selesai di 1.26.0 (siklus 2 kompetitor + IFC4 PSet opsional + spec P0)

- [x] **IFC4 PSet opsional**: `meshToIFC(..., { psets: true })` → 27 `IFCPROPERTYSET` `Pset_SELMCommon` + 27 `IFCRELDEFINESBYPROPERTIES` (counts `psets: 27`), default tanpa PSet tidak berubah; API `/api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model`, link `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root 152/152).
- [x] **Siklus 2 `docs/COMPETITORS.md`**: BricsCAD sumber resmi Bricsys store (€1,176/yr ex-tax, $1,298/yr USD storefront), Revit 3-year $9,020 (FAQ + compare resmi), rival baru Bentley MicroStation ($2,656/yr) & DraftSight ($299/$599/$399 per yr), Blender bridge ✅ 1.25.0; lisensi Apache-2.0 selaras (`deterministic/package.json`, `Cargo.toml`, root `package.json`).
- [x] **Spec P0**: `docs/visual-programming.md` (node-graph deterministik 14 node/29 edge/5 elemen) + `docs/bim-ifc-native.md` (IfcWall/IfcSlab + PSet + IFC import round-trip 22 elemen/42 solid/336 vertex/262 face/504 triangle).
- [x] **Version bump 1.26.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.26.0.
- [x] **Verifikasi**: root `npm test` 152/152; deterministic `npm test` 56/56.

## Selesai di 1.25.0 (Blender bridge gap #14)

- [x] **Gap #14 Blender bridge** (root JS): `src/bridges/blender.js` (`BLENDER_DEFAULTS`, `blenderStatus` cache 15 dtk, `blenderPayload`, `blenderScript` bpy deterministik + opsi `exportGlb`/`saveBlend`, `blenderRun` headless, `validateBlenderBridge`), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` + `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu `#m5-blender`; `tests/blender-bridge.test.js` 5/5.
- [x] **Angka acuan**: 22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face, 504 triangle, 2 material (brick `[0.4621,0.1301,0.0123,1]` r 0.9; concrete `[0.3231,0.3231,0.3231,1]` r 0.85), bounds 10150×8150×2950, hash script `65c6715414d8`; tanpa Blender → `blenderRun` `{ok:false,error:"Blender not found (script-only mode)"}`.
- [x] **Version bump 1.25.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.25.0.
- [x] **Verifikasi**: root `npm test` 151/151; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.


## Selesai di 1.24.1 (smoke test GUI rilis + arsip self-contained)

- [x] **Smoke test GUI dari arsip rilis**: `deterministic/scripts/smoke-gui.sh` (tanpa display → exit 1 + `selm-gui error:`; xvfb → hidup ≥ 8 dtk, jendela `SELM Deterministic` ada, exit 0 setelah `--seconds`; screenshot dari cwd berbeda).
- [x] **Workflow rilis**: Linux mengekstrak arsip lalu menjalankan smoke test GUI + cek entri wajib; Windows memakai `RUSTFLAGS=-C target-feature=+crt-static` dan zip diverifikasi 9 entri wajib + tanpa `VCRUNTIME140`; build GUI wajib (bukan opsional).
- [x] **Version bump 1.24.1** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*) + manifest latest 1.24.1.
- [x] **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.24.0 (texture PBR + env map di JS gap #15)

- [x] **Gap #15 texture PBR + env map** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material, `TEXTURE_DEFAULTS`, `TEXTURE_PATTERNS`, `ENV_PRESETS` day/dusk/night, `patternFactor`, `textureTile`, `textureToPNG`, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR di tab Basis; `tests/texture-pbr.test.js` 5/5.
- [x] **Version bump 1.24.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.24.0.
- [x] **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.23.0 (brick-by-brick model di JS gap #18)

- [x] **Gap #18 brick-by-brick model** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 → pitch 250×70 running bond, `wallCourses`, `brickLayout`, `buildBricks` 9.326 bata / 774 skipped / 20.144 m³ / 36.259 kg / 111.912 triangle, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj`, kartu Brick by brick di tab Basis; `tests/brick-by-brick.test.js` 5/5.
- [x] **Version bump 1.23.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.23.0.
- [x] **Verifikasi**: root `npm test` 141/141; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.22.0 (data viz deterministik Remotion-style di JS gap #17)

- [x] **Gap #17 data viz Remotion-style** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES` 3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz di tab Basis; `tests/data-viz.test.js` 6/6.
- [x] **Version bump 1.22.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.22.0.
- [x] **Verifikasi**: root `npm test` 136/136; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.21.0 (model export di JS gap #13)

- [x] **Gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc, `modelMeshes`, `meshTriangles`, `exportSummary`, `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite, `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + `/api/export/model?format=`, kartu Model export di tab Basis; `tests/model-export.test.js` 5/5.
- [x] **Version bump 1.21.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.21.0.
- [x] **Verifikasi**: root `npm test` 130/130; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.20.0 (walkthrough first-person di JS gap #9)

- [x] **Gap #9 walkthrough first-person di JS** (root JS): `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`/`castRays`, `roomAt`, `walkthroughToHTML`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis; `tests/walkthrough.test.js` 5/5.
- [x] **Version bump 1.20.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.20.0.
- [x] **Verifikasi**: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.19.0 (render critic per-room gap #8)

- [x] **Gap #8 render critic per-room** (root JS): `src/core/render-critic.js` (`CRITIC_THRESHOLDS`, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `/api/export/critic.csv` + `/api/export/critic.html`, kartu Render critic di tab Basis; `tests/render-critic.test.js` 5/5.
- [x] **Version bump 1.19.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.19.0.
- [x] **Verifikasi**: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.18.0 (landing page + upgrade pricing gap #7)

- [x] **Gap #7 landing page + upgrade pricing** (root JS): `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`), tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis; `tests/landing.test.js` 5/5.
- [x] **Version bump 1.18.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.18.0.
- [x] **Verifikasi**: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.17.0 (driver briefing video gap #5)

- [x] **Gap #5 driver briefing video (40 s, map, gate pass)** (root JS): `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5.
- [x] **Version bump 1.17.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.17.0.
- [x] **Verifikasi**: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.16.0 (bid proposal / pitch deck gap #6)

- [x] **Gap #6 interactive bid proposal + pitch deck** (root JS): `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` HTML mandiri tanpa URL eksternal + toggle opsi, `bidToJSON`, `bidForRuntime`), tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis; `tests/bid.test.js` 5/5.
- [x] **Version bump 1.16.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.16.0.
- [x] **Verifikasi**: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.15.0 (Excel / ProjectLibre import gap #12)

- [x] **Gap #12 Excel/ProjectLibre/MS Project import** (root JS): `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx murni JS tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides`, `externalActivities` untuk baris tak cocok, `scheduleTemplateCSV`), tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` (limit 2 MB → 413) + `GET /api/schedule/import/template`, panel Import programme di tab Programme; `tests/schedule-import.test.js` 5/5.
- [x] **Version bump 1.15.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.15.0.
- [x] **Verifikasi**: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.14.0 (flood / drainage gap #4)

- [x] **Gap #4 flood/drainage** (root JS): `src/core/flood.js` (metode rasional statis: koefisien runoff, catchments, rainfall/runoff m³, peak flow L/s, infiltrasi, drain required, storage, ponding), tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5.
- [x] **Concurrency workflow rilis**: `concurrency.group` per tag agar event `release: published` + `workflow_dispatch` tidak balapan upload aset.
- [x] **Version bump 1.14.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.14.0.
- [x] **Verifikasi**: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.13.0 (stress test gap #3 + fix artefak rilis)

- [x] **Gap #3 stress test** (root JS): `src/core/stress.js` — balok simply supported (point/UDL: M, σ, SF, δ, δ_lim) + kolom Euler (Pcr, bucklingFactor, σ tekan, SF), validasi input, fallback material + warnings; tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`; tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5.
- [x] **Perbaikan artefak rilis issue #17**: workflow `release-archives.yml` runner `ubuntu-22.04` (glibc ≤ 2.35) + smoke test, wrapper `bin/selm` delegasi ke `selm-rs`, zip Windows Python `zipfile` separator `/`, upload ulang binary utama; issue ditutup setelah verifikasi reviewer.
- [x] **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` + manifest latest 1.13.0.
- [x] **Verifikasi**: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.12.0 (launcher manager + temporary works)

- [x] **Launcher / manager gaya ArtCraft Launcher**: `src/core/launcher.js` + `launcher-ui.js` + `launcher/manifest.json` — manifest validation, pemilih versi (install/reinstall/switch/uninstall; hanya `versions/<v>` + `active.json`), data pengguna aman (test byte-identik), migrasi backup-first idempoten + restore saat gagal, downgrade guard + `--force`, logout/delete account eksplisit, `/api/health` (`apiVersion v1`, `minClient 1.11.0`), CLI `launcher ...`, web `/launcher` + `/api/launcher/*`, preview + docs in-app; `tests/launcher.test.js` 8/8.
- [x] **Gap #2 temporary works** (root JS): scaffold/crane/cabin/hoarding + `autoTempLayout`, `selm.temp.add`/`selm.temp.auto`, package `site` (NRM1 group 0), phase `sitework`, takeoff `temp*`, API `/api/temp-works` + CSV, Site logistics di Basis.
- [x] **Version bump 1.12.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.12.0 (dataSchema 2).
- [x] **Verifikasi**: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## Selesai di 1.11.0 (release parity + arsip Linux/Windows)

- [x] **Version bump 1.11.0** di JS engine, MCP, CLI, web edition, recovery, GUI About, Rust workspace (6 crate) + `Cargo.lock`; `selm-rs --version` → `1.11.0`.
- [x] **Arsip rilis cross-platform**: `.github/workflows/release-archives.yml` matrix `ubuntu-latest` + `windows-latest` → `selm-1.11.0-linux-x86_64.tar.gz` dan `selm-1.11.0-windows-x86_64.zip` (binary native CLI + GUI opsional, wrapper scripts, `scripts/`, README, CHANGELOG, docs) dilampirkan ke GitHub Release.
- [x] **Verifikasi rilis**: root `npm test` 72/72; deterministic `npm test` 56/56; `cargo test --workspace` 17/17; `scripts/verify.sh` VERIFY_OK; binary Linux `selm-rs 1.11.0` diuji `--version`.
- [x] **Fitur repo yang ikut rilis** (root JS, PR #2–#11): legend+kop PDF, index sheet A-001, NRM1, EVM, baseline toggle, element refs, Agree/Clear sheet review, polyhedron Archimedean, MEP/services, share link lokal/LAN.

## Selesai di 1.10.0 (community feedback + performa)

- [x] **Halaman index/daftar gambar PDF** di `pdf.rs`: `build_index_page_meta` — halaman A-001 `DRAWING INDEX` dengan tabel lembar (kode A-001/A-101/A-102/A-201…, judul, paper, `page i/n`), legenda + title block; `--pages index,plan,axon,elev-front,section-a` (alias `daftar`/`sheets`/`sheet-index`); tes `index_page_lists_sheet_set`. Validasi PyMuPDF set 5 halaman: demo 146.487 B (42/172/294/136/929 path), 752 172.534 B (43/374/346/174/704 path), preview 110 dpi non-blank.
- [x] **Legenda + kop PDF lengkap** di `pdf.rs`: `draw_legend` (kotak kiri-bawah, 3 kolom, swatch warna layer + nama + jumlah elemen, layer tersembunyi dicoret, `+N more` bila melebihi kapasitas) dan `draw_title_block` terpadu di semua halaman (plan, axon, elevasi, section): judul, `SHEET: ...`, `paper ... · skala/isometrik/section · rev vN`, ukuran/cut + `page i/n`, `hash ... · units mm · north up`, kolom kanan jumlah elemen/layer/solid/face/luas; `SheetMeta` meneruskan nomor halaman lewat `plot_pdf_pages`; tes `pdf_legend_and_title_block_kop` (legenda di 4 jenis halaman, `page 1/4`…`page 4/4`, `page 1/1`).
- [x] **Halaman section (potongan)** di `pdf.rs`: `build_section_page_meta` — bidang potong dipilih otomatis (48 kandidat di 60% tengah bentang, memilih yang memotong face struktural terbanyak), poligon potongan tiap solid dihitung dari irisan bidang dengan edge lalu di-convex-hull, diisi abu-abu + hatch 45° (clip path `W n`) + outline 0.6 pt; geometri di belakang bidang potong digambar dengan shading; garis tanah, dimensi lebar/tinggi, scale bar, title block `SHEET: SECTION A-A` / `B-B`; CLI `--pages section-a|section-b`.
- [x] **Perbaikan orientasi vertikal** elevasi + section: pemetaan sumbu z dibalik ke `oy + (z - min_z) * scale` sehingga atap di atas dan slab di bawah (sebelumnya terbalik); set elevasi diekspor ulang dan diukur ulang.
- [x] Validasi PyMuPDF (diukur ulang setelah legenda+kop): `section-demo-a3.pdf` 1 hal, 929 path, 527 karakter, 43.988 B, cut 1,85 m, 44 face; `section-752-a3.pdf` 1 hal, 704 path, 599 karakter, 37.521 B, cut 20,16 m, 40 face; preview 110 dpi non-blank; set 4 hal: demo 115.907 B (172/294/136/136 path, 609/465/535/533 karakter), 752 155.306 B (374/346/174/174 path, 796/535/605/604 karakter); teks `LEGEND` muncul di 4/4 halaman, `page 1/4`…`page 4/4` terverifikasi.

- [x] **North arrow** di halaman plan PDF (`build_plan_page`, segitiga hitam + label `N` pojok kanan atas), assertion `(N) Tj` di `plot_pdf_has_valid_structure`; diverifikasi PyMuPDF + render preview.

- [x] **Inbox UI**: filter status/kind + tombol Resolve (`POST /api/feedback/status`), CSV export; assertion di `tests/feedback.test.js`.
- [x] **Walkthrough room jump**: bar tombol `#room-jump` di HTML walkthrough (semua nama ruang dari `SCENE.rooms`, klik = teleport pemain + auto-tour off); assertion di `tests/walkthrough.test.js` pass.
- [x] **Shortcut sheet**: tombol `?` membuka overlay daftar shortcut keyboard (1–9 tab termasuk Walkthrough & Feedback, Space play/pause, Ctrl/⌘+K palette, Esc, ?), `#btn-shortcuts-close` menutup; tes markup `shortcuts-overlay` di `tests/feedback.test.js` pass.
- [x] **Performa state API**: `SelmRuntime.derived()` cache (summary/report/takeoff/gantt/cashflow per fingerprint+rates) dan cache `recoveryInfo` 30 s; `scripts/bench-state.mjs` 100 iterasi: `/api/state` p50 **13,931 → 1,343 ms**, p95 21,03 → 2,52 ms; `tests/perf.test.js` 1/1 pass.

- [x] **Modul feedback** `src/core/feedback.js`: validasi (pesan 3–4000 kar., kind/severity/status whitelist, pembuangan karakter kontrol, batas konteks), store atomik `data/feedback/inbox.json`, statistik, update status + catatan, ekspor Markdown.
- [x] **API web**: `POST /api/feedback` (200/400), `GET /api/feedback` (`?status=&kind=&limit=`, `?format=md`), `POST /api/feedback/status` (200/404); event runtime `feedback:new` / `feedback:status` ikut SSE.
- [x] **UI web**: tab **Feedback** (form jenis/tingkat/kontak/pesan + inbox live + link **Inbox (Markdown)**).
- [x] **CLI** `node src/cli.js feedback add|list|inbox|status` (flag `--kind --severity --contact --status --json --out --data`).
- [x] **Tes** `tests/feedback.test.js` 4/4 pass; `npm test` **55/55 pass**; versi 1.10.0 di JS engine, MCP, GUI, IFC exporter, Rust Cargo.
- [x] Dokumen `docs/feedback.md`, README, roadmap, replacement-matrix.

## Selesai di 1.9.0 (halaman elevasi ortografis PDF)

- [x] **Halaman elevasi** di `pdf.rs`: proyeksi ortografis `elev-front` (+Y), `elev-right` (−X), `elev-back` (−Y), `elev-left` (+X); backface cull, painter sort, shading material, outline 0.2 pt, garis tanah + arsir, dimensi lebar/tinggi (m), scale bar, title block `SHEET: ELEVATION FRONT|RIGHT|BACK|LEFT`.
- [x] **CLI** `--pages plan,axon,elev-front,elev-right,elev-back,elev-left` (case-insensitive, `iso` alias `axon`), `plot_pdf_pages()` memilih halaman elevasi.
- [x] Unit test baru: jumlah halaman + label elevasi, rentang garis tanah dalam sheet (`selm-formats` 3/3, workspace **14/14 pass**).
- [x] Validasi PyMuPDF set 4 halaman A3: `plot-demo-a3-set.pdf` 157/280/122/122 path, 402/282/336/334 karakter, 108.056 B; `plot-752-a3-set.pdf` 358/331/159/159 path, 575/342/396/395 karakter, 146.599 B; 0 error; preview 110 dpi non-blank (`-set-p0..p3.png`).
- [x] Versi 1.9.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **14/14 pass**, `npm test` **50/50 pass**.

## Selesai di 1.8.0 (PDF multi-halaman: plan + axon isometrik, --sheet/--pages)

- [x] **Halaman axon isometrik** di `pdf.rs`: proyeksi isometrik semua face solid (`sx=(x−y)cos30°, sy=(x+y)sin30°−z`), backface cull (`n·v ≤ 0`), painter sort jauh→dekat, fill warna material × `0.42+0.58|n·l|`, outline 0.25 pt, title block `SHEET: AXONOMETRIC` + jumlah face/solid.
- [x] **Multi-halaman**: `plot_pdf_pages(design, sheet, pages)` + `write_pdf_pages` (Kids/Count, content per halaman, font & ExtGState bersama); `plot_pdf()` = plan + axon.
- [x] **CLI** `selm-rs export --format pdf --sheet a4|a3|a2 --pages plan,axon` + `export_design_pdf()`; GUI Export menu tetap `PDF Plot (A3)` (2 halaman).
- [x] Validasi PyMuPDF: `plot-demo-a3.pdf` 2 halaman (157 + 280 path, 424 + 295 karakter, 73.825 B), `plot-752-a3.pdf` 2 halaman (358 + 331 path, 601 + 355 karakter, 98.733 B), `plot-752-a4.pdf` 1 halaman (358 path, 38.661 B); preview non-blank 403/598/423/572/453 warna; perbaikan bug sort depth + backface cull di axon.
- [x] Versi 1.8.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **12/12 pass**, `npm test` **50/50 pass**.

## Selesai di 1.7.0 (plot PDF vektor native)

- [x] **Exporter PDF vektor** `selm-formats/src/pdf.rs` (tanpa crate PDF): PDF 1.4 (catalog, pages, page + MediaBox, content stream, font base-14 Helvetica + Courier, ExtGState alpha), sheet **A4/A3/A2 landscape** (A3 default 1190,55×841,89 pt), border ganda, grid 1 m, layer plan lengkap (floor fill alpha, road polygon + centerline putus-putus, roof dashed, wall fill + tick bukaan, column/beam/stair/asset/door/window, polyline, label), dimensi keseluruhan (lebar × tinggi m), scale bar 5 m + skala tercetak (1:8 demo, 1:22 752), title block (nama proyek ter-clip, sheet, paper, skala, ukuran, jumlah elemen/layer/solid, luas floor/wall, hash, versi).
- [x] Format `pdf` di `EXPORT_FORMATS`, `export_design`/`export_design_sheet` (`--format pdf|plot`, `sheet` A3 default), CLI `selm-rs export --format pdf`, GUI Export menu + Files tab (`PDF Plot (A3)`), `--export-all` 15 format, `demo`/`bench752` ikut mengekspor PDF; unit test `plot_pdf_has_valid_structure`.
- [x] Validasi eksternal **PyMuPDF**: `plot-demo-a3.pdf` 1 halaman, MediaBox 1190,6×841,9, 157 path vektor, 424 karakter teks, 22.432 byte; `plot-752-a3.pdf` 358 path, 618 karakter, 38.770 byte; 0 error sintaks setelah perbaikan `ExtGState` (`/G0 gs` reset, bukan `/ca gs`); render 110 dpi non-blank (`benchmarks/rust/plot-demo-a3.png`, `plot-752-a3.png`).
- [x] Versi 1.7.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **12/12 pass** (selm-core 3, selm-nano 3, selm-render 5, selm-formats 1), `npm test` **50/50 pass**.
- [x] Dokumen: `docs/rust-app.md` (bagian PDF plot exporter), `docs/replacement-matrix.md` (baris Print/plot PDF), `docs/portfolio.md`, `README.md`.

## Selesai di 1.6.0 (GUI CAD aktif: multi-select, drag vertex, edit properti)

- [x] **Multi-select**: `selected_set` + `selected` primer; Shift+click toggle, `Ctrl+A` select all visible, `Esc` clear; kotak seleksi + vertex handle digambar untuk semua elemen terpilih; delete/duplicate/move/panah berlaku untuk seluruh set; HUD/top bar menampilkan jumlah terpilih; Inspector menampilkan ringkasan multi-select + aksi batch.
- [x] **Drag vertex**: handle persegi di 2D Plan untuk wall/beam (start/end), floor/polyline (vertex), column/asset/door/window/stair/label (center); drag memakai OSNAP, rebuild solids live (`rebuild_element_solids` via `make_wall`/`make_floor`/`make_column`/`make_beam`/`make_stair`/`make_roof`/`make_door_frame`/`make_window_frame`/`make_asset`/`make_polyline`/`make_label`/`make_road`), takeoff/verify recompute, satu snapshot undo per drag.
- [x] **Dialog edit properti** di Inspector: nama, layer (combo), material (combo), field numerik per tipe (wall thickness/height/base, floor thickness/z, column x/y/w/d/height/z, beam width/depth/z, stair x/y/width/run/rise/steps, roof x/y/w/d/pitch/overhang/baseZ, door/window x/y/width/height/sill/angle, asset x/y/z/rot/scale, polyline closed, label text/x/y/z, road width/thickness/curb/curbHeight/markings); Apply → rebuild solids + recompute takeoff/verify (undoable), Reset.
- [x] **Headless `--selftest <dir>`**: menjalankan multi-select 2 wall, edit properti (thickness 150→250, height 2800→3000; volume 1,8825→3,4275 m³; bricks 14.882→14.983), drag vertex start [0,0]→[1200,600], move multi-select +200 mm; 4 screenshot bukti `gui-2d-multiselect.png`, `gui-inspector-edit.png`, `gui-inspector-edit-applied.png`, `gui-2d-vertex-drag.png`.
- [x] Versi 1.6.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **11/11 pass**, `npm test` **50/50 pass**.
- [x] Dokumen: `docs/rust-app.md`, `docs/replacement-matrix.md`, `docs/portfolio.md`, `README.md`, `benchmarks/rust/rust-validation.{md,json}`.

## Selesai di 1.5.0 (critic loop render + perbandingan LLM lokal nyata)

- [x] **Critic loop render** (`selm-rs render --critic [--critic-target 0.45]`): `post::stats` (mean/std luminance tonemapped, clipped-high >0.97, crushed-low <0.03), preview ≤320 px ≤8 spp ≤2 bounces, penyesuaian exposure iteratif (maks 5, clamp 0.25–4.0), render final + laporan critic di `--json` atau `<out>.critic.json`; unit test `post::stats` (selm-render 5/5).
- [x] Bukti critic: `demo-exterior-critic-{before,after}-960x540.{png,json}` (exposure 1.000→0.852, mean 0.466, 3 iterasi, 10,56 s / 8,37 s), `demo-interior-critic-{before,after}-640x360.{png,json}` (1.000→0.705, mean 0.499, 4 iterasi, 7,74 s / 7,51 s).
- [x] **Perbandingan LLM lokal nyata di instabox**: `scripts/compare-llm-local.py` (Qwen2.5-0.5B-Instruct & 1.5B-Instruct ONNX q4, onnxruntime CPU, KV-cache, tanpa API key) + `scripts/eval-llm-output.mjs` (validator/compiler/verifier SELM yang sama) → `benchmarks/rust/llm-comparison.{json,md}`, `llm-qwen*-output.txt`, `llm-qwen*-meta.json`. Qwen 0.5B: 9/30 valid, 9 unik, 9 command, 3 compile error, 4 elemen, 37,1 s (24,3 tok/s); tanpa repetition penalty 29/30 valid tapi 5 unik (loop DOOR); Qwen 1.5B: 34/35 valid (97,1%), 31 unik, 7 command, 0 compile error, 0 verify error, 33 elemen, 133,3 s (6,75 tok/s); SELM-Nano-1: 30/30 valid, 27 unik, 12 command, 0 error, 27 elemen, < 1 s.
- [x] Versi 1.5.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **11/11 pass** (selm-core 3/3, selm-nano 3/3, selm-render 5/5), `npm test` **50/50 pass**.
- [x] Dokumen: `docs/rust-app.md` (critic loop + LLM lokal), `docs/replacement-matrix.md` (critic loop ✅ di §9 + baris model AI), `docs/portfolio.md`, `README.md`, `benchmarks/rust/rust-validation.{md,json}`.

## Selesai di 1.4.0 (env map, sunset sky, turntable, autopilot lokal)

- [x] `selm-render`: **environment map equirect PNG** (`env.rs`): decode PNG 8-bit, sRGB→linear, CDF luminance×sinθ, importance-sampled diffuse NEE (`pdf = L/(total·2π²)`), lookup bilinear untuk sinar escape/specular; CLI `--env`, `--sun-intensity`, `--sky-intensity`; map asli 1024×512 (`scripts/make-env-map.py` → `benchmarks/rust/renders/env-sunset-1024x512.png`).
- [x] **Sky model menurut altitude matahari**: zenith/horizon/sun/ground berinterpolasi `day_t = clamp((alt−4)/40)`; jam 10 identik dengan 1.3.0, jam 17.5 hangat (sunset).
- [x] **Turntable orbit**: `CameraSpec::Orbit`, CLI `--anim <dir> --frames 24 --orbit 360 --fps 24`; 24 frame 640×360 8 spp 2 bounces = 22,04 s → `demo-orbit-turntable.mp4` (12 fps, 2,0 s) + `demo-orbit-anim.json` + frame 000/012 PNG.
- [x] Bukti render 1.4.0: `demo-exterior-env-sunset-960x540.{png,json}` (9,84 s), `demo-exterior-sunset-960x540.{png,json}` (7,77 s), `demo-orbit-turntable.mp4`, `env-sunset-1024x512.png`; Pillow non-blank check.
- [x] **Autoloop self-hosted instabox** (tanpa Capy automation): `scripts/instabox-autoloop.sh` + `scripts/install-instabox-autoloop.sh` + `scripts/verify.sh` + `scripts/autoloop-benchmark.sh` + `scripts/verify-evidence.py`; systemd user timer `selm-autoloop.timer` (`OnCalendar=*:5/15` UTC, offset dari `instabox-heartbeat.timer`), flock, `git fetch` + `pull --ff-only` bila `main` bersih, ensure web server :4581, verify (`npm test` 50/50, `node --check`, health, evidence, native checks bila binary ada), benchmark (takeoff demo & 752 + render timing), `status.json` + `stream.jsonl` + `autoloop.log` di `/data/home/.capy/autoloop/selm/`. Run uji 2026-12-28T02:12:27Z commit `d5d22fa`: **VERIFY_OK**, **BENCH rc=0** (7 cek), web 1.4.0, npm 50/50, disk 13,54 GB; timer aktif, run berikutnya 02:20 UTC.
- [x] **Autopilot Node opsional** (`scripts/selm-autopilot.mjs`): daemon/queue (`--once`, `--status`, `--enqueue` job `render`/`cargo-test`/`cargo-build`/`script`) untuk kerja manual; loop utama sekarang systemd timer.
- [x] Versi 1.4.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **10/10 pass**, `npm test` **50/50 pass**.
- [x] Dokumen: `docs/rust-app.md`, `docs/replacement-matrix.md` (§9 diperbarui: HDRI env ✅, animasi ✅), `docs/portfolio.md`, `README.md`, `benchmarks/rust/rust-validation.{md,json}`.

## Selesai di 1.3.0 (renderer PBR asli + CAD presisi)

- [x] Crate baru `selm-render` (Rust murni, dependensi hanya `selm-core` + `png`): BVH median-split, sun NEE + soft shadow 1°, sky NEE (4 sampel eksterior / 1 interior), fill-light disk NEE interior, GGX specular, Fresnel glass + refraksi, tekstur prosedural bata/genteng/rumput/beton/kayu, bilateral denoise adaptif, ACES tonemap, PNG, seed deterministik, multithread row chunks — **4/4 unit test**.
- [x] Kamera preset `exterior` (frame focus bounds bangunan), `interior` (ruang terbesar → jendela terbesar), `custom` (eye/target/fov); posisi matahari NOAA diport dari JS (date/lat/lon/tz/hour).
- [x] CLI `selm-rs render` (semua parameter + `--json` statistik) dan tab **Render** ke-9 di `selm-gui` (background thread, preview, Save PNG, slider spp/bounces/exposure/hour, preset resolusi).
- [x] Bukti render final: `benchmarks/rust/renders/{demo-exterior-1280x720,demo-interior-1280x720,752-exterior-1280x720,752-interior-960x540}.{png,json}` — 33,8–134,8 s di 4 core; screenshot tab Render `benchmarks/rust/gui-render.png`.
- [x] DXF writer: `DIMENSION` (2 per floor, blok geometri `*D<n>` lengkap dengan extension line, dimension line, arrow SOLID, MTEXT, Defpoints), `HATCH` solid-fill layer `A-HATCH` (floor + roof), `MTEXT` label ruang, warna layer ACI (hex → ACI terdekat); ezdxf strict audit **0 error / 0 fix** (demo 827 entitas: 10 DIMENSION / 6 HATCH / 5 MTEXT; 752 1188 entitas: 36 DIMENSION / 27 HATCH / 9 MTEXT); round-trip DXF→JSON **exact**.
- [x] GUI 2D Plan: **OSNAP** (END/MID/JAMB/VERT/CEN, marker + label), **measure tool** (mm/m/derajat), **undo/redo** 64 langkah, delete (`Del`), duplicate (`Ctrl+D`), move (panah 100 mm / Shift 1000 mm), toolbar overlay, menu Edit, shortcut `Ctrl+Z/Y`, `Ctrl+D`, `Del`, panah; takeoff + verify recompute otomatis; screenshot bukti `gui-2d-{osnap,measure,delete,duplicate,undo,move}.png`.
- [x] DWG/SKP version coverage (`scripts/dwg-version-coverage.mjs`): **31/37** fixture nyata LibreDWG (R10, R11, R14, 2000, 2004, 2007, 2010, 2013, 2018) + round-trip DWG/SKP demo & 752 OK; pre-R10 (AC1003/AC2.10/AC1004) dan ACIS `Solid3D` jujur gagal; XLINE/RAY dipetakan ke polyline di bridge JS.
- [x] Versi 1.3.0 di Rust workspace, JS engine, MCP, GUI, IFC exporter; `cargo test --workspace` **10/10 pass**, `npm test` **50/50 pass**.
- [x] Dokumen: `docs/rust-app.md` (renderer + CAD 1.3.0), `docs/replacement-matrix.md` (§9 perbandingan renderer vs Enscape/V-Ray/Twinmotion), `docs/portfolio.md`, `benchmarks/rust/rust-validation.{md,json}`, `benchmarks/rust/dwg-version-coverage.{md,json}`.

## Selesai di 1.2.0 (aplikasi native Rust)

- [x] Workspace Rust `deterministic/rust/` (5 crate: `selm-core`, `selm-formats`, `selm-nano`, `selm-cli`, `selm-gui`), versi 1.2.0, binary release `selm-rs` 5,1 MB + `selm-gui` 10,2 MB (stripped).
- [x] `selm-core`: port design graph, solids, geometry, parametric, schedule, takeoff, verify, DSL, benchmark 752 — **3/3 test paritas vs JS** (angka takeoff & geometri identik).
- [x] `selm-formats`: DXF AC1015 R2000 native (handle, subclass marker, tabel, blok, SELM-META) — ezdxf strict audit **0 error / 0 fix**; round-trip DXF→JSON **exact**; GLB (glTF-Validator **0/0/0/0**), OBJ, STL, IFC4 (IfcOpenShell **0 issue**), DAE, SVG, PNG (resvg), walkthrough HTML.
- [x] `selm-nano`: inference + grammar mask + `generateDSL` + eval held-out — **3/3 test paritas**, baris hasil **SHA-256 identik** dengan JS; held-out NLL 0.8694 / ppl 2.386 / top-1 82,27% / top-5 94,17%.
- [x] `selm-rs` CLI: `info`, `verify`, `takeoff`, `export`, `import`, `walkthrough`, `nano generate|eval`, `bench752`, `demo`, `bridge`, `gui`.
- [x] `selm-gui` (eframe/egui): 8 tab — 2D Plan (pan/zoom/select, grid, pintu+jendela, skala), 3D Model (orbit, shading, ground, compass), Walkthrough (WASD, collision, pintu berengsel, auto-tour graph ruangan, minimap, HUD), Takeoff (kartu + tabel + CSV), Layers, Inspector, Nano AI, Files & Export; menu bar File/View/Tools/Help; shortcut 1–8, Ctrl+S; mode headless `--screenshot`, `--export-all`, `--tour`.
- [x] Bukti GUI: 11 screenshot 1280×800 (8 tab demo + 3 tampilan 752), 2 video walkthrough native (`benchmarks/rust/rust-walkthrough-demo.mp4` 42 s, `rust-walkthrough-752.mp4` 32 s), contact sheet.
- [x] Bridge DWG/SKP (`scripts/rs-bridge.mjs`): export DWG 38.467 byte (LibreDWG `dwgread` SUCCESS → 223.416 byte DXF), SKP 57.950 byte; re-import 38 elemen keduanya.
- [x] Dokumen: `docs/rust-app.md`, `docs/replacement-matrix.md` (matriks AutoCAD/SketchUp/SUAPP/video/AI jujur), `benchmarks/rust/rust-validation.{json,md}`, `benchmarks/rust/nano-eval-rust.json`.
- [x] `cargo test --workspace` **6/6 pass**.

## Selesai di 1.1.0

- [x] Walkthrough first-person WebGL2 mandiri (`src/core/walkthrough.js`): WASD + mouse look, collision dinding/furnitur, pintu otomatis, kaca, minimap, HUD, auto-tour A* 43.5 s, API deterministik `window.__walkthrough`; export `walkthrough.html`, tool `selm.walkthrough`, CLI `walkthrough`, route `/api/export/walkthrough.html`, tab Web UI ke-8.
- [x] Rekaman video walkthrough nyata: `benchmarks/walkthrough.mp4` (1280×720, 24 fps, 43.5 s, h264) + poster + screenshot tab UI, direkam via Playwright Chromium + SwiftShader + ffmpeg (`scripts/record-walkthrough.mjs`).
- [x] Walkthrough model benchmark 752 High St: `benchmarks/752-high-st-9-apartments-walkthrough.html` (36 dinding, 9 pintu, 9 ruang, 157 collider, 137 solids, auto-tour 327 s) + video 38.6 s `benchmarks/752-high-st-9-apartments-walkthrough.mp4` + poster, dihasilkan `scripts/bench-752.mjs`.
- [x] Benchmark vektor independen 752 High St (`scripts/bench-752-vector.py`): ekstraksi langsung dari PDF drawing pack (PyMuPDF) — 9/9 apartemen total 637.54 m² vs tercetak 639.1 m² (−0.243%), error per apartemen maks 0.47%; deck 70.80 vs 70.7 m² (+0.14%); jadwal jendela 38/38 baris (frame 153.104 m², kaca 115.93 m²).
- [x] 9 kesalahan transkripsi jadwal jendela di benchmark 1.0.0 ditemukan dan dikoreksi terhadap PDF; `scripts/bench-752.mjs` dijalankan ulang (takeoff: beton 104.612 m³, bata 62,044, bekisting 1,189.555 m², rebar 10,461.2 kg, cat 2,142.619 m², biaya Rp 678,898,347).
- [x] Validasi eksternal dengan tool nyata (`scripts/validate-external.mjs` + `scripts/validate_external.py`): ezdxf 1.4.5 (DXF audit 0 error), IfcOpenShell 0.9.0.post1 (IFC4 0 issue), trimesh 5.2.6 (GLB/OBJ/STL), Pillow 13.0.0 (PNG non-blank), Khronos glTF-Validator 2.0.0-dev.3.10 (0 error/0 warning), GNU LibreDWG CLI `dwgread 0.15.9629` (DWG→DXF 0 error), import 10/10 sample root + 144/144 file DWG nyata dari test-data LibreDWG (versi 2000–2018), round-trip `example_2000.dwg` → import → DXF → ezdxf 0 error.
- [x] Perbaikan bug yang ditemukan validasi eksternal: tessellation polyline ber-bulge di import DWG dibatasi adaptif (sebelumnya 256 titik/segmen → 926,925 titik / 37 MB JSON untuk `example_2000.dwg`; sekarang 3,635 titik / 172 KB JSON, DXF round-trip 640 KB, 0 audit error).
- [x] Evaluasi held-out SELM-Nano (`scripts/eval-nano.mjs`): train NLL 0.8252 / ppl 2.282 / top-1 82.7%; held-out NLL 0.8694 / ppl 2.386 / top-1 82.3% / top-5 94.2%; gap +0.0442; ppl 0.465× bigram; grammar-masked 58/58 valid (100%), 80.6% sukses, 49/58 unik; `generateDSL` 30/30 valid, 0 fallback, 27/30 unik, compile+verify 100%; template baseline 79% unik; raw unguarded completion 0/10 valid (jujur).
- [x] Grammar SELM-Nano dengan rentang numerik min/max + retry default 8; test nano 3/3.
- [x] 50 test pass (45 + 4 walkthrough + 1 regresi tessellation polyline DWG), 17/17 recovery checks, 85 tools MCP/agent, 20 format export, 8 tab Web UI (0 console error).

## Selesai di 1.0.0

- [x] Headless AutoCAD recovery: DWG/DXF read+write, command engine 30+, AutoLISP subset, COM API, accoreconsole shim, render SVG/PNG, bridge :4572, validasi LibreDWG, PowerShell COM untuk Windows.
- [x] Headless SketchUp recovery: Ruby API model, SKP VFF 2021+ read/write, 10 format export, 4 format import, software renderer, bridge :4571, Ruby runtime dengan ekstensi asli.
- [x] Round-trip exact DXF/DWG/SKP (38 elemen / 84 solids / params / id).
- [x] Reverse sync SketchUp → design graph exact (Node engine).
- [x] Quantity takeoff (concrete, bricks, formwork, rebar, paint, openings, cost) + CSV.
- [x] 4D Gantt + critical path + SVG; 5D cashflow S-curve + SVG.
- [x] Versioning (snapshot, list, diff, restore) + design hash.
- [x] Export DWG, DXF, SKP, GLB, OBJ, STL, IFC4, DAE, PNG, SVG, DSL, HTML walkthrough, CSV, JSON; import DXF/DWG/SKP/JSON/DSL.
- [x] Parametric presets: compact, standard, family, villa, cafe, ruko.
- [x] Web UI 7 tab + Control Deck (4D, 5D, Parametric, Takeoff, Versions, Layers, Inspector, Camera) + export menu + import + recovery panel + command palette.
- [x] CLI lengkap (export/import/takeoff/gantt/cashflow/verify/recovery/autocad/sketchup).
- [x] MCP 84 tools + resources baru (takeoff, gantt, cashflow, versions, recovery).
- [x] SELM-Nano terlatih (109K params, loss 1.0087, validRate 1.0) tersimpan di `models/selm-nano.json`.
- [x] Benchmark 752 High St 9 apartemen vs drawing pack (A.103/A.501/A.502/A.503).
- [x] Windows wrappers (`bin/selm.cmd`, `bin/selm.ps1`) + PowerShell COM script.
- [x] 45 test pass, 17/17 recovery checks, screenshot UI terverifikasi.

## Berikutnya (pasca-1.9.0)

- [ ] Renderer: displacement, caustics, volumetrics, light cache, denoiser AI, GPU/realtime viewport, dukungan `.hdr`/`.exr`, timeline animasi/keyframe, encoder video internal, critic loop yang juga menilai material/komposisi.
- [ ] LLM lokal: prompt few-shot lebih kaya / model open lebih besar, plus evaluasi NLL/ppl yang setara tokenizer.
- [ ] DXF: TABLE, MLEADER, layout/paperspace (multi-sheet), xref, blok/INSERT umum.
- [ ] PDF: multi-sheet per lantai (kop/legenda info tambahan + proyeksi section/potongan sudah selesai di 1.10.0).
- [ ] DWG pre-R10 (AC1003/AC2.10/AC1004) dan ACIS `Solid3D` decoding.
- [ ] GUI: scene/halaman, layer manager edit, kontrol env map di tab Render, edit teks/dimensi lanjutan.
- [ ] Windows: verifikasi build release di mesin Windows nyata.

## Berikutnya (pasca-1.1.0)

- [ ] Benchmark kuantitas turunan (beton/bata/bekisting/rebar) terhadap QTO manual independen — drawing pack 752 High St tidak memuat ground truth kuantitas.
- [ ] Dukungan multi-storey penuh (level/z offset di parametric + schedule) dan core/corridor/retail.
- [ ] Import PDF/vector drawing langsung (OCR/dimension extraction) untuk benchmark otomatis.
- [ ] IFC4 dengan properti kuantitas (IfcElementQuantity) dan klasifikasi OmniClass.
- [ ] Real-time collaborative editing / CRDT untuk design graph.
- [ ] DXF/DWG 3D solid (ACIS) dan hatch pattern lengkap.
- [ ] Verifikasi eksekusi nyata di Windows (wrapper `.cmd`/`.ps1` dan COM PowerShell belum dijalankan di mesin Windows).
- [ ] Plugin marketplace & integrasi cloud opsional.
