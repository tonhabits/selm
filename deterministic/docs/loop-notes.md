## Siklus 13 (1.47.2-dev) — determinisme sisa jam dinding (issue #165)

- **Produk utama CAD/BIM lokal-first deterministik:** `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` untuk `generatedAt` schedule root+det dan takeoff det, `createdAt` `buildShareSnapshot` root, tanggal SVG `renderPlanSVG` root+det; `tests/clock-determinism.test.js` 5/5 (dua proses Node segar deterministic hash schedule/takeoff/svg identik; share dua runtime segar identik); root 302/302 (145,4 dtk); deterministic 62/62 (54,2 dtk).
- **Jujur:** `sheet-review.updatedAt`, runtime `project.createdAt`/events/`capturedAt`/`savedAt`, orchestrator `startedAt/endedAt` belum diubah (increment 2); design lama tidak dimigrasi; bump/rilis patch 1.47.2 menyusul; QUALITY #12 tetap 🟡.

## SELM Deterministic 1.47.1 — determinisme meta clock (issue #152, bump versi)

- **Produk utama CAD/BIM lokal-first deterministik:** `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` di `src/core/design-graph.js` + `deterministic/src/core/design-graph.js`; `selm.export.json` via `serializeDesign`; edisi deterministic ikut id deterministik `dsg_0001`/`wall_0001`; tes baru bytes export JSON identik di `tests/element-id.test.js` (5/5); dua proses segar `selm.export.json` 72.750 B sha256 `ae8adafceabe…` bytes identik; root 297/297, deterministic 62/62; PR #164 merge `7dcf070`; reviewer PASS + #152 ditutup.
- **Bump 1.47.1:** seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.47.1.md` + CHANGELOG/docs sinkron; verifikasi bump launcher **8/8** (16,6 dtk) + deterministic **62/62** (65,8 dtk) + `verify.sh` **`VERIFY_OK`** (78,4 dtk; deterministic 62/62 55,0 dtk; `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`; rilis `v1.47.1-deterministic` **terbit 2027-01-02T09:49:24Z** (increment 3 selesai: 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, 52/52 digest pendamping == main, body == notes 3.913 char).
- **Jujur:** design lama tetap membawa timestamp lama (tidak dimigrasi); permukaan jam dinding lain (tanggal render SVG, `share.createdAt`, `schedule.generatedAt`, `project.createdAt`) belum diaudit; bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean hanya kotak sejajar sumbu, offset 2D poligon cembung, offset 3D kotak.

## SELM Deterministic 1.47.0 — kernel loose geometry + definisi parametrik + boolean/offset + plumbing user-facing (bump versi)

- **Produk utama CAD/BIM lokal-first deterministik (arahan Grasshopper 2 Jan 2027 02:13 UTC, issue #151):** siklus 11 increment 1–5 selesai — `src/core/geometry-kernel.js` (validasi/repair mesh longgar deterministik, 12 issue code, shell closed/open/manifold, bounds hanya vertex dirujuk, weld toleransi), `src/core/loose-geometry.js` (label/polyline/mesh di design graph: bounds/verify/cleanup/makeFaces/model-export/render), `src/core/parametric-definition.js` (data tree item/list/tree, 13 node termasuk curve/surface/loose, solver deterministik + cache, bake idempoten), `src/core/geometry-boolean.js` (union/difference/intersection kotak sejajar sumbu + offset poligon cembung/kotak, error terstruktur), plumbing user-facing (runtime artifact `geometry-kernel` kompak, 9 tool, API HTTP + `selm-loose.csv`, kartu UI `#m5-kernel` + 4 honesty notes).
- **Tes & angka terkunci:** `tests/geometry-kernel|loose-geometry|parametric-definition|geometry-boolean|geometry-plumbing.test.js` masing-masing 5/5; root **296/296** (215,4 dtk); validate kotak `10de0109c859`, dirty `98a6dd511e0c` → repair `10de0109c859`; solve `4e705220418f`; bake `75b17b011f79`/`6568779fa701` → `e70707d14de6` skipped 3; union `ab867c257595`; offset polygon `5799a42121ab`; offset mesh `c2788398aba7`; CSV loose 4 baris deterministik; #159 union celah 0.5 mm `eda84cc6f332` + `delta: null` `invalid-delta`; §175 mesh invalid kosong dihapus; honesty note stale diperbarui.
- **Bump 1.47.0:** seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.47.0.md` + CHANGELOG/docs sinkron; verifikasi bump launcher **8/8** (21,8 dtk) + deterministic **62/62** (79,8 dtk) + `verify.sh` **`VERIFY_OK`** (110,8 dtk; `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`; rilis `v1.47.0-deterministic` menyusul increment 6b.
- **Jujur:** bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean hanya kotak sejajar sumbu, offset 2D hanya poligon cembung, offset 3D hanya kotak; belum integrasi boolean ke solver; meta clock `meta.createdAt/updatedAt` masih issue #152; QUALITY #13 tetap 🟡 sampai rilis v1.47.0 terverifikasi.

## SELM Deterministic 1.46.0 — onboarding/first-run 4 langkah + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: onboarding/first-run 4 langkah (QUALITY #10 ✅) — `src/core/onboarding.js` (`ONBOARDING_DEFAULTS`, `ONBOARDING_STEPS` 4 langkah, `ONBOARDING_HONESTY_NOTES` 3 poin, state machine pure JS) + 5 tes `tests/onboarding.test.js` (root **271/271**); endpoint read-only `GET /api/onboarding`; overlay `#onboarding` + tombol `#btn-onboarding` + empty-state `#onboarding-empty` + `localStorage` `selm.onboarding.v1` fallback memori + aksesibilitas (`role="dialog"`/`aria-labelledby`/`aria-describedby`/`aria-controls`/`aria-expanded`/`aria-live`/`:focus-visible`/target 44 px/`prefers-reduced-motion`/Esc); aksi `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, tab Canvas/4D-5D, `/api/export/sheets.html`, scroll `#sched-cards`.
- **Bukti visual**: `docs/assets/selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, 396.219 B) + `selm-onboarding-empty.png`/`step1.png`/`3d.png`/`sheets.png`/`takeoff.png`; alur empty 0 elemen → demo house 27 elemen → Plan 2D → 3D 42/42 solids 262 face → sheets A-101 → 4D/5D Rp 48,9 jt · 120 hari → selesai overlay hidden; dijalankan pada app asli + payload server deterministik via harness `file://` + CDP.
- **Bump 1.46.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.46.0.md` + CHANGELOG/docs sinkron; verifikasi bump launcher 8/8 + deterministic 62/62 + `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`) + `RELEASE_ASSETS_OK count=52`; rilis `v1.46.0-deterministic` terbit (tag/commit `143c3c1`, published **2027-01-02T02:04:29Z**, workflow `53233368388` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.661.243 B** `f5f8fc45d270…`, zip **7.271.966 B** `f0a0ea6102b7…`, `selm-rs` **5.616.736 B** `3d3ce64a74dc…`, `selm-gui` **10.752.880 B** `fa47422baf4a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.544 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); sync final `sync-release-assets.yml` run `53234619183` success (52/52 aset pendamping 0 mismatch, body exact 9.286 char / 9.368 B, `CHANGELOG.md` 922.977 B digest `fc51695bd01b…` == main) + upload `CHANGELOG.md` manual ke 9 rilis lama v1.45.0–v1.37.0, semua tetap 60 aset digest `fc51695bd01b…`.
- **Jujur**: tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock, capture via harness `file://` + payload server (Chromium headless device tidak bisa akses localhost), bukan e2e browser headless.

## SELM Deterministic 1.45.0 — wall/room recognition lite + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/plan-recognition.js` (`PLAN_RECOGNITION_DEFAULTS` hashLen 12/maxEntities 5_000/maxWalls 500/maxRooms 200/maxPoints 20_000/snapTolerance 1/minWallLength 100/defaultThickness 150/maxThickness 600/minRoomAreaM2 1/parallelAngleDeg 2/minOverlapRatio 0.5/stamp, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`) + runtime artifact `plan-recognition` + tool `selm.plan.recognize/recognition/recognition.clear` + API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + CSV + kartu Basis `#m5-planrecognize`.
- **Angka acuan**: denah 10000×8000 tebal 150 → 4 wall `pair` 9850×7850 + 1 room 77.3225 m² perimeter 35400 hash `a46a5d653a3e`; partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`; polyline `A-ROOM` 2000×1000 → 2 m² perimeter 6000 hash `6f5fae04b5c7`; ruang bersarang eksplisit/loop ditolak hash `2eb873789e8e`/`5bdb545e6f12`; pasangan miring 3-4-5 hash `2079dca8725e`; boundary snap 1 mm hash `4d829b564e71`; `tests/plan-recognition.test.js` 5/5; root **266/266** (103,7 dtk increment 4).
- **Bump 1.45.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.45.0.md` + CHANGELOG/docs sinkron; rilis `v1.45.0-deterministic` terbit (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `53216253958` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.651.135 B** `c40aca3a7d0a…`, zip **7.261.970 B** `51e95eff9ade…`, `selm-rs` **5.616.752 B** `bd7acb1f4af4…`, `selm-gui` **10.752.888 B** `91e97951e204…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.403 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); sync `sync-release-assets.yml` run `53218958512` success (52/52 pendamping 0 mismatch, body exact 10.544 B, CHANGELOG 893.484 B `a8677fce54dd…` == main) + upload `CHANGELOG.md` manual ke 8 rilis lama v1.44.0–v1.37.0 tetap 60 aset digest `a8677fce54dd…`).
- **Jujur**: hanya DXF ASCII `LINE`/`LWPOLYLINE`/`POLYLINE` tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung/wall opening, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## SELM Deterministic 1.44.0 — NURBS/SubD lite + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/nurbs-lite.js` (NURBS_DEFAULTS hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp, NURBS_HONESTY_NOTES 3 poin, validateNurbsModel, evalCurve de Boor homogen, sampleCurve, evalSurface tensor-product rasional, sampleSurface, subdivideQuadMesh Catmull-Clark 1 level, evaluateNurbs, nurbsSummary, nurbsToCSV, validateNurbsArtifact, nurbsArtifactSummary) + runtime artifact `nurbs-lite` + tool `selm.nurbs.eval/list/clear` + API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + CSV + kartu Basis `#m5-nurbs`.
- **Angka acuan**: `curve_ref` 5 sampel hash `cd9333d934d5` (t=0.5 `[3750,1250,0]`), `arc_ref` 16 sampel hash `441f68242a9f` (t=0.5 `[707.106781,707.106781,0]`), `surf_ref` 3×3 hash `cdf6e4492198`, SubD cube 1000 mm 1 level 26 vertex/24 face bounds mesh `[0,0,0]`–`[1000,1000,1000]` (vertex sudut asli 222.222222–777.777778) hash `2d2409f0e6f6`, patch terbuka 2 quad 15 vertex/8 face hash `e73adc712b40`; `tests/nurbs-subd.test.js` 5/5; root **261/261** (139,7 dtk increment 4); hardening round-trip (derajat 1/3, domain non-0..1, bobot rasional eksak `[[1,2],[3,4]]` → `[416.666667,833.333333,0]`, bilinear `c03761a94b23`, single quad 9/4 hash `3d46edfcd565`, limit, CSV lintas proses, validasi API/tool/artifact).
- **Bump 1.44.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.44.0.md` + CHANGELOG/docs sinkron; rilis `v1.44.0-deterministic` terbit (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B); tar 11 entri/zip 9 file, `selm-rs 1.44.0`, glibc maks `GLIBC_2.35`, 0 `VCRUNTIME140`; sync `sync-release-assets.yml` `53147884507` success (52/52 pendamping 0 mismatch, body exact 8.887 B, CHANGELOG digest `ef6b1b6ba9b0…` == main) + CHANGELOG manual ke 7 rilis lama v1.43.0–v1.37.0 tetap 60 aset.
- **Jujur**: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## SELM Deterministic 1.43.0 — impor STEP AP214 lite + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/step-import.js` (STEP_IMPORT_DEFAULTS hashLen 12/maxBytes 2_000_000/maxEntities 20_000/maxProducts 500/maxSolids 500/maxFaces 5_000/stamp, STEP_IMPORT_HONESTY_NOTES 3 poin, parseStepEntities, importStep, stepImportSummary hash 12 hex pure JS, stepImportToCSV, validateStepImport) + runtime artifact `step-import` + tool `selm.step.import/imports/imports.clear` + API `POST/GET/DELETE /api/step/import(s)` + CSV + kartu Basis `#m5-stepimport`.
- **Demo house**: STEP export 102.243 B hash `0116aa28b03d` (2.461 entitas) → impor **22 produk / 42 solid / 262 face / 336 vertex / 102.243 B**, `summary.hash b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; `tests/step-import.test.js` 5/5; root **256/256** (122,5 dtk increment 4); hardening round-trip (seluruh summary lintas proses, 22 product id/name == entity PRODUCT, maxProducts/maxSolids/maxFaces demo house, fallback multi-orphan `product_1`/`product_2`, tool/API error limit/unit).
- **Bump 1.43.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.43.0.md` + CHANGELOG/docs sinkron; rilis `v1.43.0-deterministic` terbit (tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.484.327 B** `2ece549d8dc9…`, zip **7.095.414 B** `5dc67e25f9b5…`, `selm-rs` **5.616.736 B** `d1c5a79b6179…`, `selm-gui` **10.685.728 B** `27181c4060bc…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.415 B).
- **Jujur**: subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## SELM Deterministic 1.42.0 — impor BCF/komentar lite + audit trail review lokal + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/bcf-import.js` (BCF_IMPORT_DEFAULTS hashLen 12/maxTopics 200/maxComments 500/maxBytes 5_000_000/maxEntries 1000/stamp, BCF_IMPORT_HONESTY_NOTES 3 poin, readZipStore store-only + CRC32/EOCD, decodeXmlEntities, parseBcfMarkup, importBcf summary + hash 12 hex SHA-256 pure JS, bcfImportSummary, bcfImportToCSV, validateBcfImport) + `src/core/review-audit.js` (REVIEW_AUDIT_DEFAULTS hashLen 12/maxEvents 1000/stamp/author selm@local/genesis 000000000000, REVIEW_AUDIT_HONESTY_NOTES 3 poin, normalizeAuditEvents, appendAuditEvent hash chain 12 hex, auditSummary, auditToCSV, validateReviewAudit).
- **Plumbing**: tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `POST /api/bcf/import` + `GET/DELETE /api/bcf/imports` + `GET /api/export/bcf-import.csv` + `GET/DELETE /api/review/audit` + `GET /api/export/review-audit.csv`, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook `POST /api/sheets/review` + impor BCF; `/api/state` hanya ringkasan `bcfImports` + `reviewAudit`.
- **Tes**: `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 -> root **251/251** (150,8 dtk; increment 4); deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang di bump ini (tidak ada perubahan logika Rust selain string versi; verifikasi reviewer menyusul).
- **Bump 1.42.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.42.0.md` + CHANGELOG/docs sinkron; rilis `v1.42.0-deterministic` terbit (tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.473.817 B** `39e5b6ca06e1…`, zip **7.085.076 B** `2fde8f67e844…`, `selm-rs` **5.616.736 B** `f101f27f07e4…`, `selm-gui` **10.685.736 B** `871f6e357c4c…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.518 B).
- **Jujur**: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

## SELM Deterministic 1.41.0 — IDS lite v2 + 4D schedule linking lite + bump versi

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/ids-lite.js` (IDS_DEFAULTS hashLen 12/maxRules 64, IDS_HONESTY_NOTES 3 poin, IDS_RULES I01–I10 facets range/presence/property/enum/layer, idsSpecs, idsApplicable, idsCheck, idsSummary hash 12 hex SHA-256 pure JS, idsToCSV, validateIds) + `src/core/schedule-link.js` (SCHEDULE_LINK_DEFAULTS hashLen 12/maxLinks 500/defaultLagDays 0, SCHEDULE_LINK_HONESTY_NOTES 3 poin, normalizeLinks, scheduleLinkSummary hash 12 hex, applyScheduleLinks lag/clamp/no-mutasi/skipped, scheduleLinkToCSV, validateScheduleLinks).
- **Plumbing**: tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `GET /api/ids-check` + `/api/ids-check.csv` + `/api/ids-rules` + `GET/POST/DELETE /api/schedule/links` + `/api/export/schedule-links.csv`, kartu Basis `#m5-ids` + kartu Programme `#m5-schedulelink`; `/api/state` tanpa payload IDS/link mentah (hanya ringkasan `scheduleLinks`).
- **Tes**: `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root **241/241** (176,4 dtk); deterministic 62/62 pass (163,2 dtk, dijalankan ulang setelah bump string versi); cargo 17/17 tidak dijalankan ulang (tidak ada perubahan logika Rust selain string versi).
- **Bump 1.41.0**: seragam di package/Cargo/CLI/MCP/web/recovery/GUI/launcher manifest + entry baru/launcher-docs/tests/rust-validation + `docs/release-notes/v1.41.0.md` + CHANGELOG/docs sinkron; rilis `v1.41.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` terbit (tag/commit `d7bb898`, published 2027-01-01T03:59:10Z, workflow `53085455318` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`.
- **Jujur**: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

# SELM-3 Loop — 2026-12-28

- Repo: tonhabits/selm, branch main, merge commit 15fa1dc (PR #1).
- Paket kerja: SELM Deterministic 1.9.0 — halaman elevasi ortografis PDF (front/right/back/left).
- Implementasi: `pdf.rs` `build_elev_page`, CLI `--pages plan,axon,elev-front,elev-right,elev-back,elev-left`, 2 unit test baru, versi 1.9.0 di Rust workspace/JS/MCP/GUI/IFC, dokumen README/rust-app/roadmap/replacement-matrix/portfolio/root matriks.
- Verifikasi: cargo test --workspace 14/14 pass; deterministic npm test 50/50 pass; PyMuPDF set A3 4 halaman demo 157/280/122/122 path 108.056 B, 752 358/331/159/159 path 146.599 B, 0 error, preview non-blank.
- Release: v1.9.0-deterministic https://github.com/tonhabits/selm/releases/tag/v1.9.0-deterministic
- CDN/PR: https://github.com/tonhabits/selm/pull/1 (merged).
- Berikutnya: multi-sheet per lantai + section/potongan, atau kop/legenda tambahan di PDF.

## SELM Deterministic 1.40.0 — climate/sunpath/solar/comfort lite + bump versi
- **Increment 1**: `src/core/climate.js` + `tests/climate.test.js` 5/5; root 231/231; `docs/epw-climate.md` §8 bukti.
- **Increment 2**: tool `selm.climate.summary/sun`, API `/api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, UI kartu `#m5-climate`; tes wiring + runtime + HTTP probe; root 231/231.
- **Increment 3a**: bump versi 1.40.0 seragam + `docs/release-notes/v1.40.0.md` + CHANGELOG/docs sinkron; rilis `v1.40.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul 3b.

## SELM Deterministic 1.39.0 — viewer BCF viewpoints + pengukuran 3D lite + bump versi
- **Increment 1**: `src/core/viewpoint-measure.js` + `bcf.js` `opts.viewpoints` + `tests/bcf-viewer-measure.test.js` 5/5; root 226/226.
- **Increment 2**: tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`, API `/api/viewpoints` + `/api/measures` + `/api/export/measures.csv`, UI kartu `#m5-viewer` + playback/measure; tes wiring + runtime + HTTP probe; root 226/226.
- **Increment 3a**: bump versi 1.39.0 seragam + `docs/release-notes/v1.39.0.md` + CHANGELOG/docs sinkron; rilis `v1.39.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul 3b.

## SELM Deterministic 1.38.0 — roof framing lite (kuda-kuda kayu gable) + bump versi

- **Increment 1** (PR #72 `8b3f432`): `src/core/roof-framing.js` + `tests/roof-framing.test.js` 5/5; 20 truss / 80 anggota / 420260.616 mm / 7.5647 m³ / 3782.35 kg / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfb…`.
- **Increment 2** (PR #73 `3fc5e87`): tool `selm.roof.framing` + `selm.roof.framing.add`, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`, takeoff `trussCount 20`/`trussMemberCount 80`/`trussLengthM 420.261`/`trussVolumeM3 7.5647`/`trussMassKg 3782.3453` + BOM `Rangka atap kayu`, warning verify non-blocking, kartu Basis `#m5-roofframe`; root **221/221**.
- **Increment 3a**: bump versi 1.38.0 seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.38.0 + entry baru, launcher-docs, tests/launcher, rust-validation) + `docs/release-notes/v1.38.0.md` + CHANGELOG/docs sinkron; `verify-evidence.py` `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`; deterministic 61/61.
- **Increment 3b**: rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`); workflow `52924397961` build inti sukses tetapi `companion-assets` gagal checkout SHA-256 → fix PR #75 `39d365f`, dispatch `52927179574` sukses 60 aset; smoke GUI `SMOKE_GUI_OK` screenshot 347.651 B.
- **Jujur**: generator geometri + takeoff kasar gable saja — bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap, bukan kuda-kuda hip/mansard/flat; takeoff geometrik.

## SELM Deterministic 1.37.0 — diffDesigns lokal (diff dua desain per elementId) + rilis

- `src/core/diff-designs.js` baru: `DIFF_DEFAULTS`, `diffFields`, `elementDigest`, `diffDesigns`, `designDiffSummary`, `diffDesignsCSV`, `validateDesignDiff`, `hasDesignDiff`; SHA-256 pure JS; baseline `project.artifacts["design-baseline"]` (salinan memori tanpa file disk/clock).
- Demo house 27 elemen: `elementDigest("wall_0001")` `d34c1d64e4c0`; self-diff 0/0/0 unchanged 27 hash `e3b0c44298fc`; mutasi `wall_0001.params.height` 2800→3000 + hapus `wall_0017` + tambah `wall_0099` → added 1/removed 1/changed 1 (`fields:["params"]`, before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`, CSV 4 baris 75 B; `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; elemen dibalik identik.
- Tool `selm.diff.baseline`/`selm.diff.designs`; API `POST /api/diff-baseline` 200 `{ok:true,elements}`, `GET /api/diff-designs` 200 `{ok:true,hasBaseline,summary,diff}` (tanpa baseline `hasBaseline:false`), `GET /api/export/design-diff.csv` 200 `text/csv` attachment `selm-design-diff.csv`; kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur; `/api/state` tidak berubah.
- `tests/diff-designs.test.js` 5/5 → root 216/216; deterministic 56/56; cargo 17/17; verify.sh VERIFY_OK 1.37.0; bump 1.37.0 + manifest latest 1.37.0; CHANGELOG + release-notes v1.37.0; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`).
- Jujur: diff data elemen per id — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan memori.

## SELM Deterministic 1.36.0 — Rule check lite / IDS subset + rilis

- `src/core/rule-check.js` baru: `RULE_DEFAULTS`, `RULE_HONESTY_NOTES`, `RULE_SET` 6 aturan R01–R06, `roomBoxes`, `ruleChecks`, `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek); SHA-256 pure JS tanpa `node:crypto`.
- Demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen): R01 17/17; R02 4 pintu → 1 gagal `wall_0005` `width=700 < 800`; R03 4/4; R04 5/5; R05 27/27; R06 22/22 → **79 cek, 78 lolos, 1 gagal** (`ok:false`), hash `89cff6fd1a93`; koreksi spec: 17+4+4+5+27+22 = 79 (bukan 80), dengan 1 gagal → passed 78. CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`.
- Tool `selm.rules.check` (`{format:"summary"|"csv"}`); API `GET /api/rule-check` 200 `{ok:true,summary}` (memuat `results`), `GET /api/rule-check.csv` 200 `text/csv; charset=utf-8` attachment `selm-rule-check.csv`; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur; `/api/state` tidak berubah.
- `tests/rule-check.test.js` 5/5 → root 211/211; deterministic 56/56; cargo 17/17; verify.sh VERIFY_OK 1.36.0; bump 1.36.0 + manifest latest 1.36.0; CHANGELOG + release-notes v1.36.0; rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`).
- Jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas.

## SELM Deterministic 1.35.0 — BCF 2.1 lite export + rilis

- `src/core/bcf.js` baru: `BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign`, `bcfSummary`, `validateBcf`; SHA-256 pure JS; zip store-only via `zipStore` yang diekspor dari `step-3mf.js`; escape XML `& < > " '`.
- Demo house 10000×8000 bedrooms 2 bathrooms 1: 31 clash → 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163`; review `A-101 cleared` note `cek ulang` → 1 topik `Sheet A-101 cleared` 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`.
- Tool `selm.bcf.export` (+ `{format:"bcf"}` base64); API `GET /api/bcf/summary` + `GET /api/export/bcf` (attachment `selm-issues.bcf`); kartu Basis `#m5-bcf` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur; `/api/state` tidak berubah.
- `tests/bcf-lite.test.js` 5/5 → root 206/206; deterministic 56/56; cargo 17/17; verify.sh VERIFY_OK 1.35.0; bump 1.35.0 + manifest latest 1.35.0; CHANGELOG + release-notes v1.35.0; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.; jujur: BCF 2.1 lite, GUID turunan sha256 bukan GUID IFC, tanpa snapshot PNG/komentar bertingkat/BCF API/import.

## SELM Deterministic 1.34.0 — Clash detection deterministik (AABB) + rilis

- `src/core/clash.js` baru: `CLASH_DEFAULTS`, `elementBox`, `findClashes`, `clashSummary`, `clashToCSV`, `clashBoxes`, `validateClash`; SHA-256 pure JS (tanpa `node:crypto`) agar modul aman diimpor browser; urutan deterministik `pairKey = a|b`, id `clash_0001…`; label/anotasi dilewati; `maxPairs` → `truncated`.
- Demo house 10000×8000 bedrooms 2 bathrooms 1: 27 elemen → 22 elemen ber-solids / 231 pasangan → 31 clash wall/wall, total 3.8325 m³ (3.832.500.000 mm³); terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³; 24 clash [75,75,2800] 15.750.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; hash `906be0a81f85`.
- Tool `selm.clash.check` (+ `{csv:true}`); API `GET /api/clash-check` + `GET /api/export/clashes.csv` (attachment `selm-clashes.csv`); kartu Basis `#m5-clash` + `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk"; `/api/state` tidak berubah.
- `tests/clash-detection.test.js` 5/5 → root 201/201; deterministic 56/56; cargo 17/17; verify.sh VERIFY_OK 1.34.0; bump 1.34.0 + manifest latest 1.34.0; CHANGELOG + release-notes v1.34.0; rilis `v1.34.0-deterministic` (target `721943d`, published 2026-12-31T02:01:15Z, workflow `52883034843` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B); jujur: AABB saja, bukan mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding termasuk.

## SELM Deterministic 1.33.0 — Steel connections lite (end plate + baut) + rilis

- `src/core/steel-connections.js` baru: `STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`; elemen `conn` layer `S-CONN` + blockout pelat 200×200×10.
- Referensi 2 kolom baja 300×300×2800 di (0,0)/(5800,0) + balok baja 200×300 start [0,0] end [5800,0] z 2500: 2 joint (`conn_0001` start / `conn_0002` end); plate 3,14 kg; bolt 0,0631 kg; 2 pelat / 8 baut; plateMassKg 6,28; boltMassKg 0,5051; totalMassKg 6,7851; CSV 5 baris (header + 4 data) 256 B sha256 `486054f3c5aa…`.
- Plumbing: `conn` → NRM1 `frame`, phase structure, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, BOM `Sambungan baja`, warning verify non-blocking `Steel connection outside beam/column bounds`; tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + `GET /api/export/steel-connections.csv` + `POST /api/steel-connections/add`, kartu `#m5-steelconn` + badge `Joints: N`.
- `tests/steel-connections.test.js` 5/5 → root 196/196; deterministic 56/56; cargo 17/17; verify.sh VERIFY_OK 1.33.0; bump 1.33.0 + manifest latest 1.33.0; CHANGELOG + release-notes v1.33.0; rilis `v1.33.0-deterministic` (target `8633a71`, published 2026-12-31T00:47:59Z, workflow `52873412175` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B); jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV bukan DSTV `.nc1` biner.

## SELM Deterministic 1.32.0 — Feature tree deterministik (project browser) + rilis

- `src/core/feature-tree.js` baru: `FEATURE_TREE_KINDS`, `buildFeatureTree`, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary`, `featureTreeToCSV`, `toggleFeatureGroup`; SHA-256 pure JS (tanpa `node:crypto`) supaya `/core/feature-tree.js` bisa diimpor browser; grup layer urut `Object.keys(design.layers)` lalu unknown alfabetis, daun urut id, `(no layer)`.
- Demo house 10000x8000: 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV 32 baris (header + 31 node) 2.143 B sha256 `0437832f24c4…`; tool `selm.tree.summary`/`selm.tree.toggle`, API `GET /api/feature-tree` + `/api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab `Tree` di 5D Model; `tests/feature-tree.test.js` 5/5 → root 191/191; deterministic 56/56; cargo 17/17; bump 1.32.0 + manifest latest 1.32.0; CHANGELOG + release-notes v1.32.0; Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).; jujur: read-only deterministik, bukan riwayat parametrik sketch→pad→pocket/replay rebuild.

## SELM Deterministic 1.31.0 — PDF export di root JS + rilis

- `src/core/pdf-js.js` baru: penulis PDF 1.4 tanpa dependensi (Helvetica base-14 F1/F2, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp), 8 halaman `PAGE_KEYS`, `PDF_HONESTY_NOTES`, `pdfPagesFor`/`designToPDF`/`pdfSummary`/`validatePdf`; `MODEL_FORMATS` + `pdf`, tool `selm.pdf.export`, API `/api/export/pdf` + `/api/pdf-js/summary`, kartu `#m5-pdfjs`.
- Demo house 10000x8000 `index,plan` A3: 2 halaman 5.572 B hash `84bcb548d539`; determinisme lintas proses `Alpha`/`Beta`; `validatePdf` 3 cek; `tests/pdf-js.test.js` 5/5 -> root 186/186; bump 1.31.0 + manifest latest 1.31.0; issue #49 openskp ^1.11.0 ikut rilis; CHANGELOG + release-notes v1.31.0; jujur: lembar garis skematik, bukan paritas visual `pdf.rs`.

## SELM Deterministic 1.30.0 — STEP AP214 + 3MF export di root JS + rilis

- `src/core/step-3mf.js` baru: `meshToSTEP`/`meshTo3MF`/`stepFromDesign`/`tf3FromDesign`/`stepSummary`/`tf3Summary`/`validateStep`/`validate3mf`; `MODEL_FORMATS` jadi `glb,obj,stl,ifc,step,3mf`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF".
- Demo house 10000x8000 bedrooms 2: 42 FACETED_BREP / 42 CLOSED_SHELL / 262 ADVANCED_FACE / 262 FACE_OUTER_BOUND / 262 POLY_LOOP / 336 CARTESIAN_POINT / 22 PRODUCT (STEP 2.461 entitas, 102.243 B, hash `0116aa28b03d`; 3MF 39.311 B, 22 object / 336 vertex / 504 triangle, hash `4543b3981609`); determinisme dua panggilan identik; finalisasi builder: 0/284 AXIS2_PLACEMENT_3D sejajar, REAL STEP bertitik desimal, `[Content_Types].xml` + `json`, tes zip parse + CRC32.
- `tests/step-3mf.test.js` 5/5 -> root 181/181; bump 1.30.0 + manifest latest 1.30.0; CHANGELOG + release-notes v1.30.0.

## SELM Deterministic 1.29.2 — byte + hash IFC/DWG/SKP deterministik (gap P1 kecil) + rilis
- Melanjutkan 1.29.1: normalisasi DWG (`deterministic/src/recovery/autocad/dwg.js` timestamp/GUID tetap + `document.js` metadata tanpa createdAt/updatedAt/nama design, judul `SELM`) dan SKP (`deterministic/src/recovery/sketchup/skp.js` `createVff` guidSeed/saveTime/definitionTime/modelGuid tetap).
- Probe dua proses segar (nama runtime berbeda): IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B identik; `tests/element-id.test.js` 4/4 (tes 4 hash+bytesLength ketiganya) → root 176/176; bump 1.29.2 + manifest latest 1.29.2; docs/CHANGELOG/release-notes v1.29.2.

## SELM Deterministic 1.29.1 — elementId deterministik root JS (gap P1 kecil) + rilis
- `src/core/design-graph.js`: `nextId` tanpa `Date.now()`/acak, `dsg_0001`, anti-tabrakan (`wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`); IFC `a4cfa987148e` 72.205 B; `tests/element-id.test.js` 4/4; root 176/176.

## SELM Deterministic 1.29.0 — DWG native + SKP importer/exporter root JS (gap P1) + rilis
- `src/core/dwg-native.js`: `DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`; `src/core/skp-import.js`: `SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`; tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`, API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root 172/172).
- Angka terkunci: demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label)/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm; wall `Wall 1` A-WALL/brick, floor A-FLOOR/concrete.
- Bump 1.29.0 di package.json/Cargo.toml/Cargo.lock (selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.29.0; CHANGELOG root + deterministic, `docs/release-notes/v1.29.0.md`, `docs/dwg-native.md` + `docs/skp-import.md` status + checklist + bukti, `docs/COMPETITORS.md` status, rust-validation 1.29.0.

## SELM Deterministic 1.28.0 — BIM authoring native + IFC4 PSet + round-trip impor IFC (gap P0) + rilis
- `src/core/bim-native.js`: `BIM_IFC_VERSION`, `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`; tool `selm.bim.summary`/`ifc`/`import`, API `GET /api/bim/summary` + `GET /api/export/bim.ifc` (`?psets=0`) + `POST /api/bim/import`, kartu `#m5-bim`; `tests/bim-ifc-native.test.js` 5/5 (root 162/162).
- Angka terkunci: 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 brep, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, 368 titik, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- Bump 1.28.0 di package.json/Cargo.toml/Cargo.lock (selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.28.0; CHANGELOG root + deterministic, `docs/release-notes/v1.28.0.md`, `docs/bim-ifc-native.md` status + checklist + bukti, `docs/COMPETITORS.md` status, rust-validation 1.28.0.

## SELM Deterministic 1.27.0 — visual programming node-graph (gap P0) + rilis
- `src/core/nodegraph.js`: `NODEGRAPH_DEFAULTS`, `NODEGRAPH_TYPES` 10 tipe, `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph` 14 node/29 edge/5 elemen (4 wall + 1 floor, bounds 10150×8150×2950, hash `a0e05b5fa702`); tool `selm.nodegraph.example`/`eval`, API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`, kartu `#m5-nodegraph`; `tests/visual-programming.test.js` 5/5 (root 157/157).
- `deterministic/scripts/verify.sh`: output penuh `npm test` disimpan + dicetak saat gagal (catatan reviewer HOME-6).
- Bump 1.27.0 di package.json/Cargo.toml/Cargo.lock (selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.27.0; CHANGELOG root + deterministic, `docs/release-notes/v1.27.0.md`, `docs/visual-programming.md` status + checklist + bukti, `docs/COMPETITORS.md` status, rust-validation 1.27.0.

## SELM Deterministic 1.26.0 — siklus 2 kompetitor + IFC4 PSet opsional + spec P0
- `src/core/model-export.js`: `meshToIFC(meshes,{psets:true})` → 27 `IFCPROPERTYSET` `Pset_SELMCommon` (7 props) + 27 `IFCRELDEFINESBYPROPERTIES` (counts `psets:27`), geometri tetap 27 proxy/42 brep/262 face/262 loop/368 point; default tanpa PSet tidak berubah. API `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model {format:"ifc",psets:true}`, link `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root 152/152).
- `docs/COMPETITORS.md` siklus 2: BricsCAD sumber resmi Bricsys store (€1,176/yr ex-tax; $1,298/yr USD storefront; 3-year & perpetual tersedia), Revit 3-year $9,020 (FAQ + compare resmi), rival baru Bentley MicroStation ($2,656/yr) + DraftSight ($299/$599/$399 per yr), Blender bridge ✅ 1.25.0; lisensi Apache-2.0 diselaraskan (`deterministic/package.json`, `Cargo.toml`, root `package.json`).
- Spec P0 ditulis: `docs/visual-programming.md` (14 node/29 edge/5 elemen) + `docs/bim-ifc-native.md` (22 produk/44 PSet/220 properti; round-trip 22 elemen/42 solid/336 vertex/262 face/504 triangle).
- Bump 1.26.0 di package.json/Cargo.toml/Cargo.lock (selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.26.0; CHANGELOG root + deterministic, `docs/release-notes/v1.26.0.md`, rust-validation 1.26.0.

## SELM Deterministic 1.25.0 — gap #14 Blender bridge (script bpy + headless run opsional) + rilis
- `src/bridges/blender.js`: `BLENDER_DEFAULTS` (BIN env/`blender`, 30000, 0.001, "1.0"), `blenderStatus` cache 15 dtk, `blenderPayload` 22 objek/5 skipped/336 vertex/262 face/504 triangle/2 material/bounds 10150×8150×2950, `blenderScript` bpy deterministik hash `65c6715414d8`, `blenderRun` `--background --python` (script-only error tanpa Blender), `validateBlenderBridge`.
- Tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` + `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu `#m5-blender`; `tests/blender-bridge.test.js` 5/5 (root 151/151).
- Bump 1.25.0 di package.json/Cargo.toml/Cargo.lock (selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.25.0; CHANGELOG root + deterministic, `docs/release-notes/v1.25.0.md`, `docs/blender-bridge.md` status + checklist + bukti, rust-validation 1.25.0.
- Rilis v1.25.0-deterministic lewat workflow `release-archives.yml` (smoke test GUI dari arsip Linux + CRT statis Windows).

## SELM Deterministic 1.24.1 — smoke test GUI rilis + arsip self-contained
- Uji `selm-gui` dari arsip rilis v1.23.0 dan v1.24.0 di bawah `xvfb-run`: hidup ≥ 8 dtk, jendela `SELM Deterministic` 1280×800 ada, exit 0 setelah `--seconds 12`, stderr kosong; tanpa display exit 1 dengan pesan `selm-gui error:`; screenshot 1280×800 dari cwd `/` berhasil.
- Temuan: `selm-rs.exe`/`selm-gui.exe` Windows mengimpor `VCRUNTIME140.dll` (tidak ada di zip) → build Windows kini `RUSTFLAGS=-C target-feature=+crt-static`; zip diverifikasi 9 entri wajib + tanpa `VCRUNTIME140`.
- `deterministic/scripts/smoke-gui.sh` + workflow rilis: Linux mengekstrak arsip dan menjalankan smoke test GUI; build GUI wajib; bump 1.24.1 + manifest latest 1.24.1.

## SELM Deterministic 1.24.0 — gap #15 texture PBR + env map di JS + rilis

- `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material, `TEXTURE_DEFAULTS`, `TEXTURE_PATTERNS`, `ENV_PRESETS` day/dusk/night, `patternFactor`, `textureTile`, `textureToPNG`, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR (`#m5-textures`) di tab Basis; `tests/texture-pbr.test.js` 5/5 (root 146/146).
- Angka acuan cocok persis: 11 material & pattern 1/2/3/4/5/0; patternFactor 6×9 cocok; 11 raw hash tile cocok (brick `c02fdaeb9105`, concrete `18232b5877d2`, dst); 3 env raw hash cocok (day `0b5a0e46be25`, dusk `0433eb99a179`, night `e1a6bdb26d2e`); usage demo brick 17/concrete 5; summary hash `7c6d042176ac`. Catatan implementasi: piksel tile memakai albedo linear eksak dari hex (bukan 4-desimal tabel) agar semua hash cocok.
- Bump 1.24.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.24.0; root + deterministic CHANGELOG, `docs/release-notes/v1.24.0.md`, docs + `docs/texture-pbr.md` checklist + bukti, rust-validation 1.24.0.
- Rilis v1.24.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #14 Blender bridge (`docs/blender-bridge.md`, spec reviewer `d99302b`).

## SELM Deterministic 1.23.0 — gap #18 brick-by-brick model di JS + rilis

- `src/core/bricks.js` (`BRICK_SPEC`, `BRICK_EXPORT_LIMIT`, `wallCourses`, `brickLayout`, `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj` (cap 2.000), kartu Brick by brick (`#m5-bricks`) di tab Basis; `tests/brick-by-brick.test.js` 5/5 (root 141/141).
- Angka acuan cocok: 27 elemen / 17 wall; 40 kursi per wall = 680; 9.326 bata; 774 skipped; 20,144 m³; 36.259 kg; 111.912 triangle; wall `_4` 810/90; wall 1440 200; wall 5800 tanpa bukaan 900 (23/22); wall 4200 640; takeoff `brickPieces` tetap 10.306.
- Bump 1.23.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.23.0; root + deterministic CHANGELOG, `docs/release-notes/v1.23.0.md`, docs + `docs/brick-by-brick.md` checklist + bukti, rust-validation 1.23.0.
- Rilis v1.23.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #15 texture PBR + env map (`docs/texture-pbr.md`, spec reviewer `fed4bce`).

## SELM Deterministic 1.22.0 — gap #17 data viz deterministik Remotion-style di JS + rilis

- `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES` 3 scene, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz (`#m5-viz`) di tab Basis; `tests/data-viz.test.js` 6/6 (root 136/136).
- Angka acuan cocok: 3 scene × 120 frame = 360 frame SVG; phases 5/17/0/5 elemen dengan biaya 18.000.000 / 30.913.200 / 0 / 0 dan hari 0–24 / 18–66 / 60–96 / 90–120; spend 13 titik (hari 60 48.403.440, hari 70 48.913.200); EVM 5 titik (hari 30 24.531.223, hari 60 48.403.440, hari 90/120 48.913.200, spi/cpi 1); peak `{day:11, cost:1433700}`; hash 12 hex deterministik.
- Bump 1.22.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.22.0; root + deterministic CHANGELOG, `docs/release-notes/v1.22.0.md`, docs + `docs/data-viz.md` checklist + bukti, rust-validation 1.22.0.
- Rilis v1.22.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #18 brick-by-brick (`docs/brick-by-brick.md`).

## SELM Deterministic 1.21.0 — gap #13 model export di JS + rilis

- `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc, `MODEL_CONTENT_TYPES`, `modelMeshes`, `meshTriangles`, `exportSummary`, `meshToGLB`, `meshToOBJ`, `meshToSTL`, `meshToIFC`, `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + `/api/export/model?format=`, kartu Model export (`#m5-modelexport`) di tab Basis; `tests/model-export.test.js` 5/5 (root 130/130).
- Angka acuan cocok: 27 elemen / 42 solid / 336 vertex / 262 face / 504 triangle; bounds 10150×8150×2950; GLB 27 node / 27 mesh / 42 primitive / 84 accessor / buffer 10.080 B; material brick `[0.4621,0.1301,0.0123,1]`, concrete `[0.3231,0.3231,0.3231,1]`; OBJ 336 v / 262 f / 27 o; STL ASCII 504 facet / binary 25.284 B; IFC4 27 proxy / 42 brep / 262 face / 262 loop / 368 point.
- Bump 1.21.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.21.0; root + deterministic CHANGELOG, `docs/release-notes/v1.21.0.md`, docs + `docs/model-export-js.md` checklist + bukti, rust-validation 1.21.0.
- Rilis v1.21.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #17 data viz (`docs/data-viz.md`), gap #18 brick-by-brick (`docs/brick-by-brick.md`).

## SELM Deterministic 1.20.0 — gap #9 walkthrough first-person di JS + rilis

- `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`/`castRays`, `roomAt`, `walkthroughToHTML`, `WALK_HONESTY_NOTES`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis; `tests/walkthrough.test.js` 5/5 (root 125/125).
- Angka acuan cocok: 66 segmen = 50 wall + 8 door + 8 window; spawn 2900,2320; castRay 0° 2825 wall / 90° 2245 door / 180° 2825 window / 270° 2245 wall; sweep 12 arah `2825 3262 2592 2245 2592 3262 2825 3262 2592 2245 2592 3262`; hash 12 hex deterministik.
- Bump 1.20.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.20.0; root + deterministic CHANGELOG, `docs/release-notes/v1.20.0.md`, docs + `docs/walkthrough-js.md` checklist + bukti, rust-validation 1.20.0.
- Rilis v1.20.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #13 model export JS (`docs/model-export-js.md`), gap #17 data viz (`docs/data-viz.md`), gap #18 brick-by-brick (`docs/brick-by-brick.md`).

## SELM Deterministic 1.19.0 — gap #8 render critic per-room + rilis

- `src/core/render-critic.js` (`CRITIC_THRESHOLDS`, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`, `CRITIC_HONESTY_NOTES`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `/api/export/critic.csv` + `/api/export/critic.html`, kartu Render critic di tab Basis; `tests/render-critic.test.js` 5/5 (root 120/120).
- Angka acuan cocok: living 26.91 m² / 30 pts / 3.38 h / 5 bukaan / 95 YES; kitchen 19.49 / 18 / 1.83 / 3 / 81 NO `DARK_ROOM`; bedroom_1 13.78 / 12 / 2.79 / 2 / 89 YES; bedroom_2 13.78 / 16 / 2.06 / 0 / 63 NO `NO_OPENING`; bathroom_1 6.05 / 4 / 0.00 / 1 / 50 NO `DARK_ROOM`; rata-rata 76, verdict NO; 8 bukaan posisi terukur; rounds 0..3 deterministik.
- Bump 1.19.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.19.0; root + deterministic CHANGELOG, `docs/release-notes/v1.19.0.md`, docs + `docs/render-critic.md` checklist + bukti, rust-validation 1.19.0.
- Rilis v1.19.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #9 walkthrough JS (`docs/walkthrough-js.md` + koreksi `9ad2f5a`), gap #13 model export JS (`docs/model-export-js.md`), gap #17 data viz (`docs/data-viz.md`), gap #18 brick-by-brick (`docs/brick-by-brick.md`).

## SELM Deterministic 1.18.0 — gap #7 landing page + upgrade pricing + rilis

- `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`, `LANDING_HONESTY_NOTES`), tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis; `tests/landing.test.js` 5/5 (root 115/115).
- Angka acuan cocok: base 48.913.200, paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 → kuota 141.293.900; `floor-tile` → tile 5 / 30.000.000, total 60.913.200; hash 12 hex.
- Bump 1.18.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.18.0; root + deterministic CHANGELOG, `docs/release-notes/v1.18.0.md`, docs + `docs/landing-upgrades.md` checklist + bukti, rust-validation 1.18.0.
- Rilis v1.18.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #8 render critic (`docs/render-critic.md`), gap #9 walkthrough JS (`docs/walkthrough-js.md` + koreksi `9ad2f5a`), gap #13 model export JS (`docs/model-export-js.md`), gap #17 data viz (`docs/data-viz.md`).

## SELM Deterministic 1.17.0 — gap #5 driver briefing video + rilis

- `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5 (root 110/110).
- Angka acuan cocok: bounds 10150×22150×6950, totalCost 2.162.690.700, fase 0–22 / 18–64 / 90–116, 6 temp, gate 8–15, lift 9–16, EV hari 60 pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds.
- Bump 1.17.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.17.0; root + deterministic CHANGELOG, `docs/release-notes/v1.17.0.md`, docs + `docs/driver-briefing-video.md` checklist + bukti, rust-validation 1.17.0.
- Rilis v1.17.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #7 landing/upgrades (`docs/landing-upgrades.md` + koreksi biaya `25c4bd8`), gap #8 render critic (`docs/render-critic.md`), gap #9 walkthrough JS (`docs/walkthrough-js.md`).

## SELM Deterministic 1.16.0 — gap #6 bid proposal/pitch deck + rilis

- `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` HTML mandiri tanpa URL eksternal + toggle opsi, `bidToJSON`, `bidForRuntime`), tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis; `tests/bid.test.js` 5/5 (root 105/105).
- Bump 1.16.0 di package.json/Cargo.toml/Cargo.lock (hanya crate selm-*)/MCP/CLI/web/recovery/GUI + manifest latest 1.16.0; root + deterministic CHANGELOG, `docs/release-notes/v1.16.0.md`, docs + `docs/bid-proposal-deck.md` checklist + bukti, rust-validation 1.16.0.
- Rilis v1.16.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #5 driver briefing video (`docs/driver-briefing-video.md`).

## SELM Deterministic 1.15.0 — gap #12 Excel/ProjectLibre import + rilis

- `src/core/schedule-import.js` (parseImport mspdi-xml/csv/xlsx murni JS, applyImport lewat scheduleOverrides + evmOverrides, externalActivities, scheduleTemplateCSV), tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` (limit 2 MB → 413) + `GET /api/schedule/import/template`, panel Import programme di tab Programme; `tests/schedule-import.test.js` 5/5 (root 100/100).
- Bump 1.15.0 di package.json/Cargo.toml/Cargo.lock/MCP/CLI/web/recovery/GUI + manifest latest 1.15.0; root + deterministic CHANGELOG, `docs/release-notes/v1.15.0.md`, docs + `docs/excel-projectlibre-import.md` checklist + bukti, rust-validation 1.15.0.
- Rilis v1.15.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (event release, concurrency per tag).
- Berikutnya: gap #6 bid proposal/pitch deck (`docs/bid-proposal-deck.md`).

## SELM Deterministic 1.14.0 — gap #4 flood/drainage + rilis

- `src/core/flood.js` (metode rasional statis: SURFACE_RUNOFF, RAINFALL_EVENTS, DEFAULT_FLOOD_INPUTS, surfaceClass, catchments, floodAnalysis, floodSummary, floodToCSV), tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5 (root 95/95).
- Bump 1.14.0 di package.json/Cargo.toml/Cargo.lock/MCP/CLI/web/recovery/GUI + manifest latest 1.14.0; root + deterministic CHANGELOG, `docs/release-notes/v1.14.0.md`, docs + `docs/flood-drainage.md` checklist + bukti, rust-validation 1.14.0; workflow rilis ditambah `concurrency` per tag (hindari balapan release event vs dispatch).
- Rilis v1.14.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml`.
- Berikutnya: gap #12 Excel/ProjectLibre import (`docs/excel-projectlibre-import.md`).

## SELM Deterministic 1.13.0 — gap #3 stress test + rilis

- `src/core/stress.js` (balok point/UDL + kolom Euler, validasi, fallback material + warnings, `stressReport`, `stressToCSV`), tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress` + `/api/export/stress.csv`, tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5 (root 90/90).
- Bump 1.13.0 di package.json/Cargo.toml/Cargo.lock/MCP/CLI/web/recovery/GUI + manifest latest 1.13.0; root + deterministic CHANGELOG, `docs/release-notes/v1.13.0.md`, docs + `docs/stress-test.md` checklist + bukti, rust-validation 1.13.0.
- Rilis v1.13.0-deterministic dengan arsip Linux/Windows hasil workflow `release-archives.yml` (ubuntu-22.04 + windows-latest).
- Berikutnya: gap #4 flood/drainage (kandidat spec).

## SELM Deterministic 1.12.0 — perbaikan artefak rilis issue #17

- Workflow `release-archives.yml`: runner Linux `ubuntu-22.04` (glibc ≤ 2.35) + smoke test `selm-rs --version` di kedua OS; wrapper arsip delegasi ke `selm-rs`; skrip Node-only dihapus dari arsip (didokumentasikan di `README-RELEASE.md`); zip Windows via Python `zipfile` (separator `/`); upload ulang binary utama `selm-rs`/`selm-gui` dari build `ubuntu-22.04`.
- Verifikasi pasca-rebuild: arsip Linux diunduh & `./selm-rs --version` jalan di device (glibc 2.41), `objdump` max `GLIBC_2.35`; `./bin/selm --version` → `selm-rs 1.12.0`; zip Windows dicek `unzip -Z1` tanpa backslash; aset utama `selm-rs`/`selm-gui` glibc ≤ 2.35.
- Catatan: versi tetap 1.12.0 (repackaging artefak, bukan perubahan kode); issue #17 diverifikasi ulang HOME-6.

## SELM Deterministic 1.12.0 — launcher manager + temporary works

- Paket kerja: launcher gaya ArtCraft Launcher (`deterministic/src/core/launcher.js`, `launcher-ui.js`, `launcher/manifest.json`), CLI `launcher`, web `/launcher` + `/api/launcher/*`, `/api/health` di root + deterministic server; bump versi 1.12.0; root CHANGELOG + deterministic CHANGELOG; root JS gap #2 temporary works ikut dalam rilis.
- Test: `tests/launcher.test.js` 8/8 (manifest validation, data safety switch/reinstall, migrasi backup-first + restore, downgrade guard, logout/delete account, server compat/minClient, docs/preview in-app, web actions + CLI); root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.
- Berikutnya: gap #3 stress test (`docs/stress-test.md`), rilis v1.12.0-deterministic + arsip Linux/Windows.

## SELM Deterministic 1.11.0 — release parity + arsip Linux/Windows

- Paket kerja: rilis v1.11.0-deterministic — bump versi 1.11.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock), rebuild binary `selm-rs` + `selm-gui`, workflow GitHub Actions matrix `ubuntu-latest` + `windows-latest` untuk arsip Linux `.tar.gz` + Windows `.zip`, catatan rilis + 49 aset seperti v1.10.0.
- Verifikasi: root `npm test` 72/72; deterministic `npm test` 56/56; `cargo test --workspace --offline` 17/17 (core 3, formats 6, nano 3, render 5); `selm-rs --version` → 1.11.0; `scripts/verify.sh` VERIFY_OK.
- Fitur repo yang ikut rilis: PR #2–#11 (legend+kop PDF, index A-001, NRM1, EVM, baseline toggle, element refs, Agree/Clear sheet review, polyhedron Archimedean, MEP/services, share link lokal/LAN).

## SELM Deterministic 1.10.0 — community feedback

- Paket kerja: fitur community feedback (form web UI + CLI + API) yang mengirim laporan ke inbox owner.
- Implementasi: `src/core/feedback.js` (validasi, store atomik `data/feedback/inbox.json`, stats, status+notes, Markdown), rute `POST /api/feedback`, `GET /api/feedback(?format=md)`, `POST /api/feedback/status`, tab **Feedback** di web UI, CLI `feedback add|list|inbox|status`, tes `tests/feedback.test.js` 4/4, dokumen `docs/feedback.md` + README/roadmap/replacement-matrix (cross-link ke `docs/replace-all-matrix.md` milik SELM-2), versi 1.10.0 di JS/MCP/GUI/IFC/Cargo.
- Verifikasi: `npm test` 54/54 pass; `cargo test --workspace` 14/14 pass; `selm-rs --version` 1.10.0; smoke CLI add/list/inbox tercatat di `/data/tmp/fb-smoke`.

## Siklus 13 increment 2 — determinisme sheet-review/runtime/orchestrator/diff/feedback (issue #165, 2027-01-02)

- `src/core/sheet-review.js` `updatedAt` = `DESIGN_STAMP`; runtime root+det `project.createdAt`/event `ts`/`capturedAt`/`savedAt` = stamp (`ts` = 0); orchestrator root+det `startedAt`/`endedAt` = interval logis `[0,1]` ms; `src/web/public/app.js` `savedAt`/`capturedAt`/nama file copy stamp; `deterministic/src/core/diff.js` snapshot id hash + label/at stamp; `deterministic/src/core/feedback.js` createdAt/id/updatedAt deterministik (opsi `meta.now` eksplisit tetap).
- `tests/clock-determinism.test.js` **7/7**; root `npm test` **304/304**; deterministic `npm test` **62/62**; launcher timestamp/`switchedAt` metadata instalasi tetap jam dinding (honesty note); sisa bump/rilis patch `v1.47.2-deterministic`.

## Siklus 13 increment 3 — bump 1.47.2 + release notes determinisme #165 (2027-01-02)

- Bump seragam 1.47.2 (package, Cargo 6 crate, CLI/MCP/web/recovery/GUI, launcher manifest latest 1.47.2 + entry placeholder, launcher-docs, tests launcher/deterministic, export-all) + `docs/release-notes/v1.47.2.md` + README/portfolio/rust-app/replacement-matrix/roadmap/CHANGELOG sinkron.
- `rust-validation.{json,md}` tidak dilabeli ulang saat bump: ditandai `historical: true` data run 2026-12-29 (v1.10.0), `gen-rust-validation.py` ambil versi dari package.json + regex judul, `verify-evidence.py` WARN untuk data historis (issue #170 tetap terbuka untuk regenerasi native).
- Verifikasi bump: launcher 8/8, deterministic 62/62, `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.47.2 renders=10 gui=22 dwg=31/37`), `RELEASE_ASSETS_OK count=52`; sisa rilis `v1.47.2-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + tutup #165.

## Siklus 13 increment 4 — rilis v1.47.2-deterministic + QUALITY #12 ✅ (2027-01-02)

- Rilis `v1.47.2-deterministic` terbit **2027-01-02T14:18:44Z** (tag target `dabb443`, workflow `53309502157` success): **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar 7.692.780 B `585a1192582b…`, zip 7.302.989 B `3681c45aa3d2…`, `selm-rs` 5.616.752 B `739f55d3dfd8…`, `selm-gui` 10.752.888 B `40b432e8a923…`), tar 23/zip 11, `selm-rs --version` 1.47.2, glibc 2.35, PE GUI=2/CUI=3, 0 VCRUNTIME140, `SMOKE_GUI_OK` (screenshot 347.440 B), manifest `releasedAt` `2027-01-02T14:18:44Z`, release notes released, sync final 52/52 body==notes; QUALITY #12 ✅.
- Jujur: timestamp/`switchedAt` launcher metadata instalasi lokal tetap jam dinding; design lama tidak dimigrasi; `rust-validation` historis 2026-12-29 (#170); #165 ditutup reviewer; sisa #170/#163/#144.

## Siklus 14 increment 1 — hardening generator evidence Rust (issue #170, 2027-01-02)

- `deterministic/scripts/gen-rust-validation.py`: mode default historis mempertahankan `version`/`generatedAt`/judul/autopilot; `--native` hanya untuk run native (update versi/generatedAt/judul + baris sumber, buang autopilot lama); file lokal `~/.capy/autoloop/selm/status.json` dan `~/.capy/work/selm-autopilot/status.json` tidak pernah dibaca — autopilot hanya lewat `--autopilot-json` eksplisit; opsi `--json-path`/`--md-path`.
- Tes baru `tests/rust-validation-generator.test.js` 2/2 (historical preservasi metadata; native refresh metadata + autopilot eksplisit; tanpa path lokal); deterministic 64/64; sisa build native + regenerasi angka `rust-validation.{json,md}` + sync 60 aset.

## Siklus 14 increment 2 — guard `--native` wajib bukti build native (issue #170, 2027-01-03)

- `gen-rust-validation.py`: `--native` menolak tanpa `--native-evidence` (JSON `builtAt`, `selmRsSha256`, `selmGuiSha256`, `cargoTest.ok`), memeriksa binary `selm-rs`/`selm-gui` ada dan sha256 cocok, menolak `builtAt` lebih lama dari commit HEAD, mengganti `cargoTest` dari bukti dan menyimpan `nativeEvidence` (`evidenceSha256`, hashes, `builtAt`, `cargoTest`); opsi `--binary-dir` untuk tes.
- `verify-evidence.py`: non-historis wajib `nativeEvidence` valid (sha256 64 hex `selmRsSha256`/`selmGuiSha256`/`evidenceSha256`, `builtAt`, `cargoTest.ok`).
- Tes `rust-validation-generator.test.js` 3/3 (negatif tanpa bukti/sha mismatch tidak mengubah file; positif dengan fake binary + bukti); deterministic 65/65; sisa build native sungguhan + regenerasi angka + sync 60 aset.

## Backfill checksum rilis lama (issue #175, 2027-01-03)

- 13 rilis stable di manifest (`v1.11.0-deterministic`–`v1.23.0-deterministic`) mendapat sidecar `.sha256` Linux + Windows (26 arsip diunduh, `sha256sum`, upload `--clobber`, verifikasi lokal + digest remote 26/26). Jumlah aset: v1.11.0 53, v1.12–v1.23 57, v1.24.0+ tetap. `docs/launcher.md` §10; batas jujur: hanya checksum, bukan audit ulang isi arsip.
