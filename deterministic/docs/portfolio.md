# SELM Deterministic 1.47.2 — Portfolio

**Satu aplikasi Rust ringan untuk menggantikan alur AutoCAD + SketchUp, plus renderer PBR
asli:** drafting 2D presisi dengan OSNAP/measure/undo-redo, model 3D, walkthrough
first-person, quantity takeoff, layer, inspector, nano AI lokal, path tracer CPU orisinal,
dan pertukaran format CAD/BIM — semuanya dari satu design graph deterministik dalam milimeter.

- **Rilis:** [v1.47.2-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.47.2-deterministic) (patch determinisme issue #165; tag `dabb443`, published **2027-01-02T14:18:44Z**, workflow `53309502157` success; **60 aset** + **4/4 `.sha256` lolos** + `SMOKE_GUI_OK` + sync 52/52; detail `docs/release-notes/v1.47.2.md`).
- **Rilis:** [v1.47.1-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.47.1-deterministic) (patch determinisme issue #152; tag → `49f8d25`, published 2027-01-02T09:49:24Z, workflow `53280634537` success; **60 aset** + **4/4 `.sha256` lolos** + `SMOKE_GUI_OK` + 52/52 sync; detail `docs/release-notes/v1.47.1.md`).
- **Rilis:** [v1.47.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.47.0-deterministic) (tag/commit `4be2958`, published **2027-01-02T05:49:55Z**, workflow `53256348210` success Linux + Windows; **60 aset** + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK`; sync final `53258410810` 52/52; detail `docs/release-notes/v1.47.0.md`).
- **Rilis:** [v1.46.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.46.0-deterministic) (tag/commit `143c3c1`, published **2027-01-02T02:04:29Z**, workflow `53233368388` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.661.243 B** `f5f8fc45d270…`, zip **7.271.966 B** `f0a0ea6102b7…`, `selm-rs` **5.616.736 B** `3d3ce64a74dc…`, `selm-gui` **10.752.880 B** `fa47422baf4a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.544 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); detail `docs/release-notes/v1.46.0.md`; sync final `sync-release-assets.yml` run `53234619183` success (52/52 aset pendamping 0 mismatch, body exact 9.286 char / 9.368 B, `CHANGELOG.md` 922.977 B digest `fc51695bd01b…` == main) + upload `CHANGELOG.md` manual ke 9 rilis lama v1.45.0–v1.37.0, semua tetap 60 aset digest `fc51695bd01b…`).
- **Rilis:** [v1.45.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.45.0-deterministic) (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `53216253958` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.651.135 B** `c40aca3a7d0a…`, zip **7.261.970 B** `51e95eff9ade…`, `selm-rs` **5.616.752 B** `bd7acb1f4af4…`, `selm-gui` **10.752.888 B** `91e97951e204…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.403 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); detail `docs/release-notes/v1.45.0.md`.
- **Rilis:** [v1.44.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.44.0-deterministic) (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B) (screenshot 347.415 B); detail `docs/release-notes/v1.43.0.md`; sebelumnya [v1.42.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.42.0-deterministic) (tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.473.817 B** `39e5b6ca06e1…`, zip **7.085.076 B** `2fde8f67e844…`, `selm-rs` **5.616.736 B** `f101f27f07e4…`, `selm-gui` **10.685.736 B** `871f6e357c4c…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.518 B); detail `docs/release-notes/v1.42.0.md`; sebelumnya [v1.41.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.41.0-deterministic), [v1.40.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.40.0-deterministic), [v1.39.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.39.0-deterministic), [v1.38.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.38.0-deterministic) (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`; sebelumnya [v1.37.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.37.0-deterministic) (sebelumnya [v1.36.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.36.0-deterministic), [v1.35.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.35.0-deterministic), [v1.34.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.34.0-deterministic), [v1.33.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.33.0-deterministic), [v1.32.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.32.0-deterministic), [v1.31.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.31.0-deterministic), [v1.30.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.30.0-deterministic), [v1.29.2-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.29.2-deterministic), [v1.29.1-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.29.1-deterministic), [v1.28.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.28.0-deterministic), [v1.27.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.27.0-deterministic), [v1.26.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.26.0-deterministic), [v1.25.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.25.0-deterministic), [v1.24.1-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.24.1-deterministic), [v1.24.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.24.0-deterministic), [v1.23.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.23.0-deterministic), [v1.22.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.22.0-deterministic), [v1.21.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.21.0-deterministic), [v1.20.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.20.0-deterministic), [v1.19.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.19.0-deterministic), [v1.18.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.18.0-deterministic), [v1.17.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.17.0-deterministic), [v1.16.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.16.0-deterministic), [v1.15.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.15.0-deterministic), [v1.14.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.14.0-deterministic), [v1.13.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.13.0-deterministic), [v1.12.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.12.0-deterministic), [v1.11.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.11.0-deterministic), [v1.10.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.10.0-deterministic))
- **Binary:** `selm-rs` ~5 MB · `selm-gui` ~11 MB (stripped, Linux x86_64; source cross-platform Linux + Windows)
- **Fitur 1.47.2:** Determinisme output & metadata runtime (issue #165) — `DESIGN_STAMP` untuk `schedule.generatedAt`/`takeoff.generatedAt`, `share.createdAt`, tanggal SVG plan, `sheet-review.updatedAt`, runtime `createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator interval logis `[0,1]` ms, snapshot diff deterministik, feedback deterministik, copy client; `tests/clock-determinism.test.js` 7/7, root 304/304, deterministic 62/62; jujur: launcher timestamp metadata instalasi lokal tetap jam dinding; design lama tidak dimigrasi; `rust-validation` historis 2026-12-29 (issue #170).
- **Fitur 1.47.1:** Determinisme meta clock (issue #152) — `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` untuk `meta.createdAt/updatedAt` di `src/core/design-graph.js` + `deterministic/src/core/design-graph.js`; `selm.export.json` via `serializeDesign`; id deterministik di edisi deterministic; dua proses segar `selm.export.json` 72.750 B sha256 `ae8adafceabe…` identik; `tests/element-id.test.js` 5/5, root 297/297, deterministic 62/62; jujur: design lama tidak dimigrasi, permukaan jam dinding lain belum diaudit (QUALITY #12 tetap 🟡), batas lite v1.47.0 tetap.
- **Fitur 1.47.0:** Kernel loose geometry + definisi parametrik + boolean/offset lite (referensi utama Grasshopper, issue #151, QUALITY #13 🟡 sampai rilis) — `src/core/geometry-kernel.js` (`validateLooseMesh`/`repairLooseMesh` deterministik, 12 issue code, shell closed/open/manifold, bounds hanya vertex dirujuk, weld toleransi), `src/core/loose-geometry.js` (label/polyline/mesh di design graph: bounds/verify/cleanup/makeFaces/model-export/render), `src/core/parametric-definition.js` (data tree item/list/tree path `{0;1}`, 13 node termasuk curve/surface/loose, solver topologis + cache, bake idempoten `bakeKey`), `src/core/geometry-boolean.js` (union/difference/intersection kotak sejajar sumbu via dekomposisi sel + healing, offset poligon cembung miter + kotak, error terstruktur), plumbing user-facing (runtime artifact `geometry-kernel` kompak, 9 tool, API HTTP + `selm-loose.csv`, kartu UI `#m5-kernel` + 4 honesty notes); 5 modul tes 5/5, root **296/296**; angka terkunci kotak `10de0109c859`, solve `4e705220418f`, bake `75b17b011f79`/`6568779fa701` → `e70707d14de6`, union `ab867c257595`, offset polygon `5799a42121ab`, offset mesh `c2788398aba7`; fix #159 weld tolerance boolean celah 0.5 mm `eda84cc6f332` + `delta: null` `invalid-delta` + §175 cleanup mesh invalid kosong; jujur: bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean hanya kotak sejajar sumbu, offset 2D poligon cembung, offset 3D kotak; bump 1.47.0 + docs rilis selesai (6a), rilis `v1.47.0-deterministic` menyusul (6b).
- **Fitur 1.46.0:** Onboarding/first-run 4 langkah (QUALITY #10 ✅, produk utama CAD/BIM lokal-first deterministik) — core `src/core/onboarding.js` (`ONBOARDING_DEFAULTS`, `ONBOARDING_STEPS` 4 langkah, `ONBOARDING_HONESTY_NOTES` 3 poin, state machine pure JS) + 5 tes `tests/onboarding.test.js` (root **271/271**); endpoint read-only `GET /api/onboarding`; overlay `#onboarding` + tombol topbar `#btn-onboarding` + empty-state `#onboarding-empty` + `localStorage` `selm.onboarding.v1` fallback memori + aksesibilitas (`aria-controls`/`aria-expanded`/`aria-describedby`/`:focus-visible`/target 44 px/`prefers-reduced-motion`/Esc); aksi `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, tab Canvas/4D-5D, `/api/export/sheets.html`, scroll `#sched-cards`; bukti visual `docs/assets/selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, 396 KB) + 5 screenshot PNG. Jujur: tur web UI saja, status lokal browser tanpa akun/cloud/clock, capture via harness `file://` + payload server (bukan e2e browser headless); bump 1.46.0 + docs rilis selesai (4a); rilis `v1.46.0-deterministic` terbit (tag/commit `143c3c1`, published **2027-01-02T02:04:29Z**, workflow `53233368388` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.661.243 B** `f5f8fc45d270…`, zip **7.271.966 B** `f0a0ea6102b7…`, `selm-rs` **5.616.736 B** `3d3ce64a74dc…`, `selm-gui` **10.752.880 B** `fa47422baf4a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.544 B).
- **Fitur 1.45.0:** Wall/room recognition lite (DXF ASCII → centerline dinding + loop ruang, produk utama CAD/BIM lokal-first deterministik) — `src/core/plan-recognition.js` (`recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`), runtime artifact `plan-recognition`, tool `selm.plan.recognize/recognition/recognition.clear`, API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + CSV, kartu Basis `#m5-planrecognize`; angka acuan denah 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m² hash `a46a5d653a3e`, partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`, polyline A-ROOM 2000×1000 → 2 m²; ruang bersarang ditolak; `tests/plan-recognition.test.js` 5/5 (root 266/266); bump 1.45.0 + docs rilis selesai (5a), rilis `v1.45.0-deterministic` terbit (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `53216253958` success) **60 aset** + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.403 B). Jujur: hanya DXF ASCII tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung, artifact lokal tidak mengubah design graph/takeoff.
- **Fitur 1.44.0:** NURBS/SubD lite (kurva/surface dasar + Catmull-Clark 1 level, produk utama CAD/BIM lokal-first deterministik) — `src/core/nurbs-lite.js` (`NURBS_DEFAULTS`, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` de Boor homogen, `sampleCurve`, `evalSurface`, `sampleSurface`, `subdivideQuadMesh`, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`, `nurbsArtifactSummary`), runtime artifact `nurbs-lite`, tool `selm.nurbs.eval/list/clear`, API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + CSV, kartu Basis `#m5-nurbs`; hash acuan `curve_ref cd9333d934d5`, `arc_ref 441f68242a9f`, `surf_ref cdf6e4492198`, `cube 2d2409f0e6f6`, `patch e73adc712b40`; `tests/nurbs-subd.test.js` 5/5 (root 261/261); bump 1.44.0 + docs rilis selesai (5a), rilis `v1.44.0-deterministic` terbit (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B). Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.
- **Fitur 1.43.0:** Impor STEP AP214 lite (faceted B-rep, produk utama CAD/BIM lokal-first deterministik) — `src/core/step-import.js` (`parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex, `stepImportToCSV`, `validateStepImport`), runtime artifact `step-import`, tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + CSV, kartu Basis `#m5-stepimport`; demo house 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; `tests/step-import.test.js` 5/5 (root 256/256); bump 1.43.0 + docs rilis selesai (5a), rilis `v1.43.0-deterministic` terbit (tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.484.327 B** `2ece549d8dc9…`, zip **7.095.414 B** `5dc67e25f9b5…`, `selm-rs` **5.616.736 B** `d1c5a79b6179…`, `selm-gui` **10.685.728 B** `27181c4060bc…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.415 B). Jujur: subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.
- **Fitur 1.42.0:** Impor BCF/komentar lite + audit trail review lokal (produk utama CAD/BIM lokal-first deterministik) — `src/core/bcf-import.js` (`readZipStore` store-only + CRC32/EOCD, `parseBcfMarkup`, `importBcf` summary + hash 12 hex, `bcfImportToCSV`, `validateBcfImport`), `src/core/review-audit.js` (`appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`), tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + CSV + `/api/review/audit` + CSV, kartu `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF; `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 (root 251/251). Demo house impor BCF 31 topik / 31 viewpoint / 63 entri / 53.654 B hash `1a971467aec3`; audit 33 event hash `deabfd2cb994`. Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata.
- **Fitur 1.41.0:** IDS lite v2 + 4D schedule linking lite (produk utama CAD/BIM lokal-first deterministik) — `src/core/ids-lite.js` (10 aturan I01–I10, `idsCheck`, `idsSummary` hash 12 hex, `idsToCSV`, `validateIds`), `src/core/schedule-link.js` (`normalizeLinks`, `scheduleLinkSummary` hash 12 hex, `applyScheduleLinks`, `scheduleLinkToCSV`, `validateScheduleLinks`), tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `/api/ids-check` + CSV + `/api/ids-rules` + `/api/schedule/links` + CSV, kartu `#m5-ids` + `#m5-schedulelink`, `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root 241/241; demo house IDS 120/120 lolos hash `d5b882025b57`, link 2 link -> linkedElements 3/unlinkedElements 24 hash `0e06c165312a`; bump 1.41.0 + rilis `v1.41.0-deterministic` 60 aset/4 checksum/smoke `SMOKE_GUI_OK` terbit (tag/commit `d7bb898`, published 2027-01-01T03:59:10Z, workflow `53085455318` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`; jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan; 4D link manual deterministik, bukan CPM/resource leveling/animasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe.
- **Fitur 1.40.0:** Climate / sunpath / solar / comfort lite (`src/core/climate.js`, `tests/climate.test.js` 5/5, root 231/231; `CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES`, `CLIMATE_SAMPLES` 3 set beku, `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` hash 12 hex, `climateToCSV`, `validateClimate`; tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu `#m5-climate`; `jakarta` mean 27.7/76.9/1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`, CSV 265 B 13 baris sha256 `ed39fafaa9b0…`; bump 1.40.0 + rilis `v1.40.0-deterministic` 60 aset/4 checksum/smoke `SMOKE_GUI_OK` (target `60378ad`, published 2027-01-01T01:09:55Z, workflow `53067127385`); jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan standar ASHRAE 55/SNI, comfort default 0 %, UI diverifikasi wiring + runtime/HTTP bukan e2e browser)
- **Fitur 1.39.0:** Viewer BCF viewpoints + pengukuran 3D lite (`src/core/viewpoint-measure.js`, `tests/bcf-viewer-measure.test.js` 5/5, root 226/226; `orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `bcfViewpointWithCamera` + `parseBcfViewpoint`, `measureDistance`/`measureAngle`/`measuresToCSV`, tool/API/UI `#m5-viewer`; `vp_0001` hash `c5288f15b992`, distance 5000.0 mm hash `1c393cb7e99c`, angle 90.0° hash `d3348bc05aa2`; bump 1.39.0 + rilis `v1.39.0-deterministic` 60 aset/4 checksum/smoke `SMOKE_GUI_OK` (target `a8546a1`, published 2026-12-31T17:04:31Z, workflow `53004969870`); jujur: kamera ortogonal lokal bukan WebGL/perspektif, titik ukur center AABB tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade)
- **Fitur 1.38.0:** Roof framing lite — kuda-kuda kayu gable (`src/core/roof-framing.js`, `tests/roof-framing.test.js` 5/5, root 221/221; `TRUSS_DEFAULTS` 600/90×200/500/200/600/`S-TRUSS`/hash 12, `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary` hash 12 hex, `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`; tool `selm.roof.framing`/`selm.roof.framing.add`, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`, kartu `#m5-roofframe`; demo `parametric.update {w:11000}` → 20 truss / 80 anggota / 420260.616 mm / 7.5647 m³ / 3782.35 kg / hash `d6be3d562241`, CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³; takeoff `trussCount`/`trussMemberCount`/`trussLengthM`/`trussVolumeM3`/`trussMassKg` + BOM `Rangka atap kayu`; bump 1.38.0 + rilis 60 aset/4 checksum/smoke `SMOKE_GUI_OK`; jujur: generator geometri + takeoff kasar gable saja, bukan desain struktur, tanpa sambungan/bracing/gording/penutup atap)
- **Fitur 1.37.0:** diffDesigns lokal — diff dua desain per elementId (`src/core/diff-designs.js`, `tests/diff-designs.test.js` 5/5, root 216/216; `DIFF_DEFAULTS`, `diffFields`, `elementDigest` `d34c1d64e4c0`, `diffDesigns`, `designDiffSummary` hash `e3b0c44298fc` self-diff / `760f4dc7849d` mutasi, `diffDesignsCSV` 4 baris 75 B, `validateDesignDiff`, `hasDesignDiff`; baseline `project.artifacts["design-baseline"]`; tool `selm.diff.baseline`/`selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv`, kartu `#m5-diff`; demo house 27 elemen: self-diff 0/0/0, mutasi 1 ubah + 1 hapus + 1 tambah → 1/1/1, `parametric.update {w:11000}` 27→38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`, kosong vs house added 27 hash `87b24fc93ff2`; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`); jujur: bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge)
- **Fitur 1.36.0:** Rule check lite / IDS subset (`src/core/rule-check.js`, `tests/rule-check.test.js` 5/5, root 211/211; `RULE_DEFAULTS` 2400/800/600/3.0/6.0, `RULE_HONESTY_NOTES`, `RULE_SET` R01–R06, `roomBoxes` bbox polygon lantai 4 titik, `ruleChecks`, `rulesSummary` hash 12 hex, `ruleCheckToCSV` header `rule,title,severity,element,detail,ok`, `validateRuleCheck`; demo house 27 elemen → **79 cek / 78 lolos / 1 gagal** `wall_0005` `width=700 < 800`, hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; tool `selm.rules.check`, API `GET /api/rule-check` + `GET /api/rule-check.csv`, kartu `#m5-rulecheck`; rilis `v1.36.0-deterministic` — (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`); jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas)
- **Fitur 1.35.0:** BCF 2.1 lite export (`src/core/bcf.js`, `tests/bcf-lite.test.js` 5/5, root 206/206; demo house 31 clash → 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; review `A-101 cleared` 1 topik 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik 1 entri 124 B hash `b98b9d57c30e`; tool `selm.bcf.export`, API `GET /api/bcf/summary` + `/api/export/bcf`, kartu `#m5-bcf`; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.; jujur: BCF 2.1 lite, bukan GUID IFC asli, tanpa snapshot PNG/komentar bertingkat/BCF API/import) + clash detection 1.34.0
- **Fitur 1.34.0:** Clash detection deterministik AABB antar elemen (`src/core/clash.js`, `tests/clash-detection.test.js` 5/5, root 201/201; demo house 22 elemen ber-solids / 231 pasangan → 31 clash wall/wall, total 3.8325 m³, terbesar `wall_0002|wall_0011` 1.377.600.000 mm³; CSV 32 baris 2.181 B; tool `selm.clash.check`, API `GET /api/clash-check` + CSV, kartu `#m5-clash`; rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B); jujur: AABB saja, bukan mesh eksak/federasi NWD, sudut dinding termasuk) + steel connections lite 1.33.0
- **Fitur 1.33.0:** Steel connections lite — end plate 200×200×10 + 4× M16×40 per joint (`src/core/steel-connections.js`, `tests/steel-connections.test.js` 5/5, root 196/196; 2 joint referensi = 2 pelat / 8 baut / 6,7851 kg; CSV `piece,kind,profile,length_mm,qty,mass_kg`; elemen `conn` layer `S-CONN` → package `frame`; tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + CSV + `POST /api/steel-connections/add`, kartu `#m5-steelconn`; rilis `v1.33.0-deterministic` (target `8633a71`, published 2026-12-31T00:47:59Z, workflow `52873412175` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B), detail `docs/release-notes/v1.33.0.md`; jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV bukan DSTV `.nc1` biner) + feature tree 1.32.0
- **Fitur 1.32.0:** Feature tree deterministik / project browser read-only (`src/core/feature-tree.js`, `tests/feature-tree.test.js` 5/5, root 191/191; demo house 3 grup / 27 elemen / maxDepth 2 / hash `666b4fe3aa31`; CSV 32 baris 2.143 B; tab `Tree` di 5D Model; Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).; jujur: bukan riwayat parametrik sketch→pad→pocket/replay rebuild) + PDF export JS 1.31.0
- **Fitur 1.31.0:** PDF export di root JS (`src/core/pdf-js.js`, `tests/pdf-js.test.js` 5/5, root 186/186; 8 halaman `PAGE_KEYS`, demo house `index,plan` A3 2 halaman 5.572 B hash `84bcb548d539`, lembar garis skematik deterministik) + STEP AP214/3MF 1.30.0
- **Kode:** `deterministic/rust/` (6 crate) · **Bukti:** `deterministic/benchmarks/rust/`

---

## 1. Render PBR asli (1.3.0 + 1.4.0 + 1.5.0)

Path tracer CPU yang ditulis dari nol di Rust (`selm-render`, hanya dependensi `selm-core` +
`png`): BVH median-split, sun NEE + soft shadow, sky NEE, GGX specular, Fresnel glass dengan
refraksi, fill-light interior, tekstur prosedural bata/genteng/rumput/beton/kayu, bilateral
denoise, ACES tonemap, deterministik per seed. **1.4.0:** environment map equirect PNG
(importance-sampled diffuse NEE + lookup specular/kamera), sky model yang berubah menurut
altitude matahari (sunset), dan turntable orbit (`--anim` → frame PNG → MP4 via ffmpeg).
**1.5.0:** **critic loop render** (`--critic`): preview 320 px → ukur luminance/clipping/
crushed → sesuaikan exposure (3–4 iterasi) → render final + laporan critic JSON; dan
**perbandingan LLM lokal nyata** (Qwen2.5-0.5B/1.5B-Instruct ONNX q4 di CPU instabox vs
SELM-Nano pada task DSL yang sama).

| Demo house — exterior 1280×720, 48 spp, 4 bounces | Demo house — interior 1280×720, 32 spp, 3 bounces |
|---|---|
| ![Demo exterior](../benchmarks/rust/renders/demo-exterior-1280x720.png) | ![Demo interior](../benchmarks/rust/renders/demo-interior-1280x720.png) |

| 752 High St — exterior 1280×720, 48 spp | 752 High St — interior 960×540, 32 spp |
|---|---|
| ![752 exterior](../benchmarks/rust/renders/752-exterior-1280x720.png) | ![752 interior](../benchmarks/rust/renders/752-interior-960x540.png) |

| Sunset sky model (hour 17.5, 960×540, 32 spp) | Environment map equirect (960×540, 32 spp) |
|---|---|
| ![Sunset](../benchmarks/rust/renders/demo-exterior-sunset-960x540.png) | ![Env map](../benchmarks/rust/renders/demo-exterior-env-sunset-960x540.png) |

Turntable orbit 24 frame 640×360 (8 spp, 2 bounces, 22 s) → MP4 12 fps:
[`demo-orbit-turntable.mp4`](../benchmarks/rust/renders/demo-orbit-turntable.mp4) ·
frame 0 / frame 12: [`demo-orbit-frame-000.png`](../benchmarks/rust/renders/demo-orbit-frame-000.png),
[`demo-orbit-frame-012.png`](../benchmarks/rust/renders/demo-orbit-frame-012.png) ·
env map asli 1024×512: [`env-sunset-1024x512.png`](../benchmarks/rust/renders/env-sunset-1024x512.png).

Tab **Render** di aplikasi native (render di background thread, tampil di panel, simpan PNG):

![Render tab](../benchmarks/rust/gui-render.png)

---

## 2. Aplikasi dalam satu layar

| 2D Plan — drafting CAD + OSNAP/measure/undo | 3D Model — orbit & shading |
|---|---|
| ![2D Plan](../benchmarks/rust/gui-plan.png) | ![3D Model](../benchmarks/rust/gui-3d.png) |

**1.7.0 + 1.8.0 + 1.9.0 — plot PDF vektor native, 2–4 halaman (plan + axon isometrik + elevasi ortografis front/right/back/left)** dengan skala tercetak 1:8 demo / 1:22 752:

| Plot PDF — demo plan (A3, 157 path) | Plot PDF — demo axon isometrik (A3, 280 path) |
|---|---|
| ![Plot demo plan](../benchmarks/rust/plot-demo-a3-p0.png) | ![Plot demo axon](../benchmarks/rust/plot-demo-a3-axon.png) |

| Plot PDF — 752 plan (A3, 358 path) | Plot PDF — 752 axon (A3, 331 path) |
|---|---|
| ![Plot 752 plan](../benchmarks/rust/plot-752-a3-p0.png) | ![Plot 752 axon](../benchmarks/rust/plot-752-a3-axon.png) |

**1.6.0 — editing CAD aktif:** multi-select (Shift+click/Ctrl+A), drag vertex dengan rebuild solids live, dan dialog edit properti di Inspector:

| Multi-select 2 wall + vertex handle | Inspector — EDIT PROPERTIES |
|---|---|
| ![Multi-select](../benchmarks/rust/gui-2d-multiselect.png) | ![Inspector edit](../benchmarks/rust/gui-inspector-edit.png) |

| Edit diterapkan (thickness 150→250, height 2800→3000; volume 1,8825→3,4275 m³) | Drag vertex start [0,0]→[1200,600] |
|---|---|
| ![Edit applied](../benchmarks/rust/gui-inspector-edit-applied.png) | ![Vertex drag](../benchmarks/rust/gui-2d-vertex-drag.png) |

| Walkthrough — first-person, pintu, minimap, HUD | Takeoff — kuantitas & biaya |
|---|---|
| ![Walkthrough](../benchmarks/rust/gui-walk.png) | ![Takeoff](../benchmarks/rust/gui-takeoff.png) |

| Nano AI — generate DSL lokal | Files & Export — 14 format |
|---|---|
| ![Nano AI](../benchmarks/rust/gui-nano.png) | ![Files](../benchmarks/rust/gui-files.png) |

Model benchmark **752 High St — 9 Apartments** di aplikasi yang sama:

| 2D Plan | 3D Model | Walkthrough |
|---|---|---|
| ![752 Plan](../benchmarks/rust/gui-752-plan.png) | ![752 3D](../benchmarks/rust/gui-752-3d.png) | ![752 Walk](../benchmarks/rust/gui-752-walk.png) |

### 2D CAD aktif (baru di 1.3.0)

| OSNAP (`MID`/`END`/`JAMB`/`VERT`/`CEN`) | Measure tool (mm · m · derajat) |
|---|---|
| ![OSNAP](../benchmarks/rust/gui-2d-osnap.png) | ![Measure](../benchmarks/rust/gui-2d-measure.png) |

| Delete + undo/redo | Duplicate (+500, +500 mm) |
|---|---|
| ![Delete](../benchmarks/rust/gui-2d-delete.png) | ![Duplicate](../benchmarks/rust/gui-2d-duplicate.png) |

Video walkthrough direkam langsung dari window native (`ffmpeg x11grab`, 1280×800, 30 fps):

- `../benchmarks/rust/rust-walkthrough-demo.mp4` — 42 s, auto-tour rumah demo melalui 5 ruang dan pintu berengsel.
- `../benchmarks/rust/rust-walkthrough-752.mp4` — 32 s, auto-tour 9 apartemen.
- `../benchmarks/rust/rust-walkthrough-demo-contact-sheet.png` — contact sheet frame.

---

## 3. Bukti terukur (release build, bukan klaim)

| Verifikasi | Hasil |
|---|---|
| `cargo test --workspace` | **11/11 pass** (selm-core 3/3, selm-nano 3/3, selm-render 5/5) |
| `npm test` (engine JS) | **50/50 pass** |
| Paritas core vs JS | demo 38 elemen / 84 solids / 80 m² / 66,2 m dinding; 752 108 elemen / 99 solids / 639,094 m² / 70,7 m² deck / 38 jendela / 153,104 m² frame / 9 pintu |
| Takeoff demo | beton 17,488 m³ · bata 14.882 · bekisting 201,705 m² · rebar 1.748,8 kg · cat 423,48 m² · biaya **Rp 569.399.811** |
| Takeoff 752 | beton 104,612 m³ · bata 62.044 · bekisting 1.189,555 m² · rebar 10.461,2 kg · cat 2.142,619 m² · biaya **Rp 678.898.347** |
| SELM-Nano held-out | NLL **0.8694** · ppl **2.386** (bigram 5.132, unigram 30.927) · top-1 **82,27%** · top-5 **94,17%** |
| SELM-Nano generasi | grammar-masked 58/58 valid, 49 unik; `generateDSL` 30 baris validRate 1.0, nanoRate 1.0, fallback 0, 27 unik, 12 command, 0 compile/verify error; **SHA-256 baris identik dengan JS** |
| Render PBR | 4 render final 1.3.0 (demo & 752, exterior & interior) + JSON statistik; determinisme per seed diuji; waktu 33,8–134,8 s di 4 core; **1.4.0**: env map 9,84 s, sunset 7,77 s, turntable 24 frame 22,04 s (640×360, 8 spp) → MP4 2,0 s; **1.5.0**: critic loop exterior exposure 1,000→0,852 (mean 0,466, 3 iterasi), interior 1,000→0,705 (mean 0,499, 4 iterasi) |
| LLM lokal nyata | Qwen2.5-0.5B-Instruct ONNX q4 di CPU instabox (24,3 tok/s): 9/30 valid, 9 unik, 9 command, 3 compile error, 4 elemen; Qwen2.5-1.5B-Instruct (6,75 tok/s): 34/35 valid (97,1%), 31 unik, 7 command, 0 compile error, 0 verify error, 33 elemen, 133,3 s; SELM-Nano-1 grammar-masked: 30/30 valid, 27 unik, 12 command, 0 error, 27 elemen, < 1 s; tanpa repetition penalty Qwen 0.5B 29/30 valid tapi hanya 5 unik (loop DOOR) — bukti nyata pentingnya grammar mask + compiler deterministik |
| DXF native | AC1015 R2000; ezdxf strict `readfile` + audit **0 error / 0 fix** (demo 827 entitas: 10 DIMENSION, 6 HATCH, 5 MTEXT, 11 blok `*D`; 752 1188 entitas: 36 DIMENSION, 27 HATCH, 9 MTEXT); round-trip DXF→JSON **exact** |
| IFC4 native | IfcOpenShell **0 validation issue** (demo 601, 752 1228 entitas; 36/33 dan 102/99 produk/bergeometri) |
| GLB native | Khronos glTF-Validator **0 error / 0 warning / 0 info / 0 hint** (demo & 752) |
| OBJ / STL / DAE / SVG / PNG | trimesh load OK · XML well-formed · Pillow non-blank 1600×1000 |
| Bridge DWG/SKP | demo DWG 38.467 byte (LibreDWG `dwgread` SUCCESS → 223.416 byte DXF) · SKP 57.944 byte · re-import 38 elemen; 752 DWG 54.772 byte · SKP 73.702 byte · re-import 108 elemen |
| Coverage versi DWG | **31/37** fixture nyata LibreDWG (R10, R11, R14, 2000, 2004, 2007, 2010, 2013, 2018); pre-R10 & ACIS `Solid3D` jujur gagal |
| GUI | 9 tab · screenshot 2D OSNAP/measure/delete/duplicate/undo/move · screenshot Render tab · 2 video native · `--export-all` 15 format; **1.6.0**: multi-select, drag vertex, edit properti (selftest: volume 1,8825→3,4275 m³, bricks 14.882→14.983, vertex [0,0]→[1200,600]); **1.7.0–1.9.0**: plot PDF vektor A3 multi-halaman plan+axon+elevasi (set 4 halaman: demo 157/280/122/122 path 108.056 B, 752 358/331/159/159 path 146.599 B, 0 error; A4 1 halaman 358 path) |
| Autoloop self-hosted | systemd user timer `selm-autoloop.timer` di instabox (`:05/:20/:35/:50` UTC): flock, git pull --ff-only, verify (`npm test` 50/50, evidence, native checks), benchmark takeoff demo/752, `status.json` + `stream.jsonl` + log di `/data/home/.capy/autoloop/selm/`; run uji `VERIFY_OK` — tanpa Capy automation |

Tabel lengkap: [`../benchmarks/rust/rust-validation.md`](../benchmarks/rust/rust-validation.md) ·
JSON: [`../benchmarks/rust/rust-validation.json`](../benchmarks/rust/rust-validation.json) ·
Coverage: [`../benchmarks/rust/dwg-version-coverage.md`](../benchmarks/rust/dwg-version-coverage.md).

---

## 4. Arsitektur

```mermaid
flowchart LR
  CORE[selm-core<br/>design graph · solids · geometry<br/>takeoff · verify · DSL · 752] --> FMT[selm-formats<br/>DXF R2000 + DIMENSION/HATCH/MTEXT<br/>GLB · OBJ · STL · IFC4 · DAE<br/>SVG/PNG · walkthrough]
  CORE --> NANO[selm-nano<br/>inference · grammar mask<br/>generateDSL · eval]
  CORE --> RENDER[selm-render<br/>BVH · sun/sky/env NEE · GGX<br/>Fresnel glass · patterns<br/>denoise · ACES · orbit]
  CORE --> CLI[selm-rs]
  FMT --> CLI
  NANO --> CLI
  RENDER --> CLI
  CORE --> GUI[selm-gui<br/>eframe/egui 9 tab]
  FMT --> GUI
  NANO --> GUI
  RENDER --> GUI
  BRIDGE[scripts/rs-bridge.mjs<br/>DWG/SKP recovery] -.-> CLI
  BRIDGE -.-> GUI
```

| Crate | Isi | Test |
|---|---|---|
| `selm-core` | design graph, solids, geometry, parametric, schedule, takeoff, verify, DSL, benchmark 752 | 3/3 paritas |
| `selm-formats` | DXF R2000 + DIMENSION/HATCH/MTEXT/ACI, GLB, OBJ, STL, IFC4, DAE, SVG, PNG, walkthrough HTML; import JSON/DSL/DXF | validasi eksternal |
| `selm-nano` | model `selm-nano-1`, grammar mask, generateDSL, eval held-out | 3/3 paritas |
| `selm-render` | path tracer CPU asli: BVH, NEE, env map equirect, GGX, glass, patterns, denoise, ACES, orbit anim, critic loop, PNG | 5/5 unit |
| `selm-cli` (`selm-rs`) | info, verify, takeoff, export, import, walkthrough, nano, bench752, demo, render, bridge, gui | end-to-end |
| `selm-gui` (`selm-gui`) | 2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export | screenshot + video |

---

## 5. Jalankan sendiri

```bash
cd deterministic/rust
cargo test --workspace
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs demo --out /tmp/selm-demo
./target/release/selm-rs bench752 --out /tmp/selm-752
./target/release/selm-rs render /tmp/selm-demo/demo-rumah-2br.json --out render.png \
    --camera exterior --width 1280 --height 720 --spp 48 --bounces 4
./target/release/selm-rs nano eval --model ../models/selm-nano.json
./target/release/selm-gui                       # aplikasi desktop
./target/release/selm-gui --tab render --render-out render.png --render-camera interior
```

Panduan lengkap: [`docs/rust-app.md`](rust-app.md) · matriks penggantian:
[`docs/replacement-matrix.md`](replacement-matrix.md).

---

## 6. Batas jujur

Ini adalah fondasi CAD/BIM terpadu yang serius dan terukur dengan path tracer asli — **bukan**
klon penuh AutoCAD, SketchUp, Enscape, V-Ray, atau Twinmotion. TABLE, MLEADER,
layout/paperspace/plot, xref, blok/INSERT umum, ACIS 3D solid, AutoLISP/ARX,
komponen/scene/LayOut SketchUp, dan Ruby API belum diimplementasikan di Rust. Renderer masih
CPU-only: belum ada GPU realtime, displacement, caustics, volumetrics, light cache, asset
library, atau denoiser AI; environment map sudah ada (equirect PNG sky-only), animasi
turntable sudah ada (frame PNG → MP4 via ffmpeg), dan critic loop-nya exposure-only (bukan
AI vision critic). Perbandingan model memakai model open lokal (Qwen2.5 ONNX) karena model
gateway proprietary (GPT-Ada, GPT Astra 6.3, Opus 5.6) tidak tersedia di mesin ini. Encoding/decoding biner DWG/SKP masih melalui
bridge Node ke engine recovery JS; DWG pre-R10 dan ACIS `Solid3D` belum terbaca. Model
proprietary (GPT-Ada, GPT Astra 6.3, Opus 5.6) **tidak** direcovery, tidak dikloning, dan tidak
diklaim setara; hanya SELM-Nano (109.219 parameter) milik sendiri yang diukur.
