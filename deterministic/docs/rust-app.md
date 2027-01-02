# SELM Deterministic — Native Rust CAD/BIM Application (v1.47.2)

Versi 1.47.2 adalah patch determinisme output & metadata runtime (issue #165): `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` untuk `schedule.generatedAt`/`takeoff.generatedAt`, `share.createdAt`, tanggal SVG plan, `sheet-review.updatedAt`, runtime `project.createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator `startedAt`/`endedAt` interval logis `[0,1]` ms, snapshot diff deterministik, feedback deterministik, copy client; `tests/clock-determinism.test.js` 7/7, root 304/304, deterministic 62/62. Jujur: timestamp/`switchedAt` launcher metadata instalasi lokal tetap jam dinding; design lama tidak dimigrasi; `rust-validation.{json,md}` ditandai historis 2026-12-29 (issue #170); rilis `v1.47.2-deterministic` **terbit 2027-01-02T14:18:44Z** (tag `dabb443`, 60 aset + 4/4 `.sha256` + `SMOKE_GUI_OK` + sync 52/52).

Versi 1.47.1 adalah patch determinisme (issue #152): `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` untuk `meta.createdAt/updatedAt` di `src/core/design-graph.js` + salinan `deterministic/src/core/design-graph.js` (id deterministik `dsg_0001`/`wall_0001`), `selm.export.json` via `serializeDesign`; dua proses segar `selm.export.json` 72.750 B sha256 `ae8adafceabe…` identik; `tests/element-id.test.js` 5/5, root 297/297, deterministic 62/62; jujur: design lama tidak dimigrasi, permukaan jam dinding lain (tanggal render SVG, `share.createdAt`, `schedule.generatedAt`, `project.createdAt`) belum diaudit — QUALITY #12 tetap 🟡; rilis `v1.47.1-deterministic` **terbit 2027-01-02T09:49:24Z** (60 aset = 8 inti + 52 pendamping, 4/4 `.sha256` lolos, `SMOKE_GUI_OK`, 52/52 digest pendamping == main, tar 23 entri / zip 11 file, `bin/selm --version` → `selm-rs 1.47.1`).

Versi 1.47.0 menambahkan **kernel loose geometry + definisi parametrik + boolean/offset lite** (arahan Grasshopper, issue #151, QUALITY #13): `src/core/geometry-kernel.js` (validate/repair loose mesh deterministik), `src/core/loose-geometry.js` (loose geometry di design graph: bounds/verify/cleanup/makeFaces/model-export/render), `src/core/parametric-definition.js` (data tree item/list/tree, 13 node, solver + cache, bake idempoten), `src/core/geometry-boolean.js` (boolean kotak sejajar sumbu + offset poligon cembung/kotak, error terstruktur), plumbing user-facing (runtime artifact `geometry-kernel`, 9 tool, API HTTP + `selm-loose.csv`, kartu UI `#m5-kernel` 4 honesty notes); 5 modul tes 5/5, root **296/296**; fix #159/§175; jujur: bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean hanya kotak sejajar sumbu, offset 2D poligon cembung, offset 3D kotak; bump 1.47.0 + docs rilis selesai (6a), rilis `v1.47.0-deterministic` menyusul (6b).

Versi 1.46.0 menambahkan **onboarding/first-run 4 langkah** (QUALITY #10 ✅, produk utama CAD/BIM lokal-first deterministik): core `src/core/onboarding.js` + 5 tes (root **271/271**), endpoint read-only `GET /api/onboarding`, overlay `#onboarding` + tombol topbar `#btn-onboarding` + empty-state `#onboarding-empty` + `localStorage` `selm.onboarding.v1` fallback memori + aksesibilitas (`aria-controls`/`aria-expanded`/`aria-describedby`/`:focus-visible`/target 44 px/`prefers-reduced-motion`/Esc), aksi `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`/tab Canvas/4D-5D/sheets `/api/export/sheets.html`/scroll `#sched-cards`; bukti visual `docs/assets/selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, 396 KB) + 5 screenshot PNG; jujur: tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock, capture via harness `file://` + payload server (bukan e2e browser headless); bump 1.46.0 + docs rilis selesai (4a); rilis `v1.46.0-deterministic` terbit (tag/commit `143c3c1`, published **2027-01-02T02:04:29Z**, workflow `53233368388` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.544 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI); sync final `sync-release-assets.yml` run `53234619183` success (52/52 aset pendamping 0 mismatch, body exact 9.286 char / 9.368 B, `CHANGELOG.md` 922.977 B digest `fc51695bd01b…` == main) + upload `CHANGELOG.md` manual ke 9 rilis lama v1.45.0–v1.37.0, semua tetap 60 aset digest `fc51695bd01b…`.

Versi 1.45.0 menambahkan **wall/room recognition lite** (DXF ASCII → centerline dinding + loop ruang) (produk utama CAD/BIM lokal-first deterministik; `src/core/plan-recognition.js`, `tests/plan-recognition.test.js` 5/5, root **266/266**, angka acuan denah 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m² hash `a46a5d653a3e`, partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`, polyline A-ROOM 2000×1000 → 2 m²; tool `selm.plan.recognize/recognition/recognition.clear`, API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + CSV, kartu `#m5-planrecognize`; jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung, artifact lokal tidak mengubah design graph/takeoff; bump 1.45.0 + docs rilis selesai (5a), rilis `v1.45.0-deterministic` terbit (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `53216253958` success) **60 aset** + **4/4 `.sha256` lolos** + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.403 B; tar 23 entri/zip 11 file termasuk `.desktop` + ikon; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI)).

Versi 1.44.0 menambahkan **NURBS/SubD lite (kurva/surface dasar + Catmull-Clark 1 level)** (produk utama CAD/BIM lokal-first deterministik; `src/core/nurbs-lite.js`, `tests/nurbs-subd.test.js` 5/5, root **261/261**, hash acuan `curve_ref cd9333d934d5` / `arc_ref 441f68242a9f` / `surf_ref cdf6e4492198` / `cube 2d2409f0e6f6` / `patch e73adc712b40`; tool `selm.nurbs.eval/list/clear`, API `POST/GET/DELETE /api/nurbs` + CSV, kartu `#m5-nurbs`; jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff; rilis `v1.44.0-deterministic` terbit (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B)).

Versi 1.43.0 menambahkan **impor STEP AP214 lite (faceted B-rep)** (produk utama CAD/BIM lokal-first deterministik; `src/core/step-import.js`, `tests/step-import.test.js` 5/5, root **256/256**, demo house 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + CSV, kartu `#m5-stepimport`; jujur: subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff, bukan STEP AP214 penuh; rilis `v1.43.0-deterministic` terbit (tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.484.327 B** `2ece549d8dc9…`, zip **7.095.414 B** `5dc67e25f9b5…`, `selm-rs` **5.616.736 B** `d1c5a79b6179…`, `selm-gui` **10.685.728 B** `27181c4060bc…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.415 B)).

Versi 1.42.0 menambahkan **impor BCF/komentar lite + audit trail review lokal** (produk utama CAD/BIM lokal-first deterministik; `src/core/bcf-import.js` + `src/core/review-audit.js`, `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5, root **251/251**): `readZipStore` (zip store-only + CRC32/EOCD), `parseBcfMarkup`, `importBcf` (summary + hash 12 hex), `bcfImportToCSV`, `validateBcfImport`; `REVIEW_AUDIT_DEFAULTS` + `appendAuditEvent` hash chain 12 hex + `auditSummary` + `auditToCSV` + `validateReviewAudit`; tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + `/api/export/bcf-import.csv` + `/api/review/audit` + `/api/export/review-audit.csv`, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook `POST /api/sheets/review` + impor BCF; bump 1.42.0 + docs rilis + rilis `v1.42.0-deterministic` terbit (tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.473.817 B** `39e5b6ca06e1…`, zip **7.085.076 B** `2fde8f67e844…`, `selm-rs` **5.616.736 B** `f101f27f07e4…`, `selm-gui` **10.685.736 B** `871f6e357c4c…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.518 B). Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe.

Versi 1.41.0 menambahkan **IDS lite v2 + 4D schedule linking lite** (produk utama CAD/BIM lokal-first deterministik; `src/core/ids-lite.js` + `src/core/schedule-link.js`, `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5, root **241/241**): `IDS_RULES` I01–I10 + `idsCheck`/`idsSummary` hash 12 hex/`idsToCSV`/`validateIds`; `SCHEDULE_LINK_DEFAULTS`/`SCHEDULE_LINK_HONESTY_NOTES`, `normalizeLinks`, `scheduleLinkSummary` hash 12 hex, `applyScheduleLinks` lag/clamp/no-mutasi/skipped, `scheduleLinkToCSV`, `validateScheduleLinks`; tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `/api/ids-check` + CSV + `/api/ids-rules` + `/api/schedule/links` + CSV, kartu `#m5-ids` + `#m5-schedulelink`; demo house IDS 120/120 lolos hash `d5b882025b57`, CSV 727 B; schedule link 2 link -> linkedElements 3/unlinkedElements 24, hash `0e06c165312a` (dasar) / `f1eb2da37ceb` (override), CSV 181 B; bump versi 1.41.0 + docs rilis + rilis `v1.41.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` terbit (tag/commit `d7bb898`, published 2027-01-01T03:59:10Z, workflow `53085455318` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`; jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

Versi 1.40.0 menambahkan **climate/sunpath/solar/comfort lite** (`src/core/climate.js`; `tests/climate.test.js` 5/5; root **231/231**): `CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES` 3 poin, `CLIMATE_SAMPLES` 3 set normal bulanan beku (jakarta/singapore/london), `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` (hash 12 hex SHA-256 pure JS), `climateToCSV`, `validateClimate`; tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu Basis `#m5-climate`; demo `jakarta` mean 27.7 °C / RH 76.9 % / GHI 1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`, CSV 265 B 13 baris sha256 `ed39fafaa9b0…`; bump versi 1.40.0 + docs rilis + rilis `v1.40.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI arsip menyusul increment 3b; jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan standar ASHRAE 55/SNI, comfort default 0 % (RH di atas pita 30–70 %), UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

Versi 1.39.0 menambahkan **viewer BCF viewpoints + pengukuran 3D lite** (`src/core/viewpoint-measure.js`; `tests/bcf-viewer-measure.test.js` 5/5; root **226/226**): `VIEWPOINT_DEFAULTS`, `VIEWPOINT_HONESTY_NOTES`, `boundsCenter`, `orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `viewpointsSummary`, `validateViewpoints`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `facePoint`, `measureDistance`, `measureAngle`, `measuresSummary`, `measuresToCSV`, `validateMeasures`; `bcf.js` `opts.viewpoints` map `topic.key → camera`; tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`, API `GET/POST/DELETE /api/viewpoints`, `GET/POST/DELETE /api/measures`, `GET /api/export/measures.csv`, kartu Basis `#m5-viewer`; demo house `vp_0001` hash `c5288f15b992`, distance 5000.0 mm hash `1c393cb7e99c`, angle 90.0° hash `d3348bc05aa2`; bump versi 1.39.0 + docs rilis + rilis `v1.39.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI arsip menyusul increment 3b; jujur: kamera ortogonal lokal (bukan WebGL/perspektif/FOV), titik ukur center AABB elemen tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade.

Versi 1.38.0 menambahkan **roof framing lite (kuda-kuda kayu gable)** (`src/core/roof-framing.js`; `tests/roof-framing.test.js` 5/5; root **221/221**): `TRUSS_DEFAULTS` (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions` (20 titik demo `-300…11100`), `trussMembers` (tie 8600, rafter 4965.212 ×2, kingpost 2482.606), `roofFraming`, `roofFramingSummary` (hash 12 hex SHA-256 pure JS), `roofFramingToCSV` (header `truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`), `validateRoofFraming`, `makeRoofFraming`; tool `selm.roof.framing` + `selm.roof.framing.add`, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`, kartu Basis `#m5-roofframe` + 3 catatan jujur; `truss` → phase `structure` + package `roofing`, takeoff `trussCount 20`/`trussMemberCount 80`/`trussLengthM 420.261`/`trussVolumeM3 7.5647`/`trussMassKg 3782.3453` + BOM `Rangka atap kayu`; demo `selm.parametric.update {w:11000}` → 20 truss / 80 anggota / `420260.616` mm / `7.5647` m³ / `3782.35` kg / hash `d6be3d562241`, CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³; bump versi 1.38.0 + docs rilis + rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`); jujur: generator geometri + takeoff kasar gable saja, bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap, bukan kuda-kuda hip/mansard/flat.

Versi 1.37.0 menambahkan **diffDesigns lokal (diff dua desain per elementId)** (`src/core/diff-designs.js`; `tests/diff-designs.test.js` 5/5; root **216/216**): `DIFF_DEFAULTS` (`fields` 7 field beku, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest` (`wall_0001` `d34c1d64e4c0`), `diffDesigns` (added/removed/changed + fields + before/after, urut id menaik; elemen dibalik identik), `designDiffSummary` (hash 12 hex baris `+id`/`-id`/`~id:fields`; self-diff `e3b0c44298fc`), `diffDesignsCSV` (header `change,id,fields`; mutasi 4 baris 75 B), `validateDesignDiff`, `hasDesignDiff`; demo house 27 elemen self-diff 0/0/0 unchanged 27 hash `e3b0c44298fc`; mutasi (`wall_0001.params.height` 2800→3000, hapus `wall_0017`, tambah `wall_0099`) → added 1/removed 1/changed 1 (`fields:["params"]`, before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`; `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; baseline `project.artifacts["design-baseline"]` (salinan memori tanpa file disk/clock); tool `selm.diff.baseline`/`selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`; tanpa baseline 200 `hasBaseline:false` / CSV header saja), kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`); deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK 1.37.0; jujur: diff data elemen per id — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge.

Versi 1.36.0 menambahkan **rule check lite / IDS subset** (`src/core/rule-check.js`; `tests/rule-check.test.js` 5/5; root **211/211**): `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES` (3 poin), `RULE_SET` 6 aturan R01–R06, `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks` (R01 tinggi dinding 17/17; R02 lebar pintu 4 → 1 gagal `wall_0005` `width=700 < 800`; R03 lebar jendela 4/4; R04 luas ruang 5/5; R05 awalan layer 27/27; R06 material dikenal 22/22), `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek); demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen) → **79 cek, 78 lolos, 1 gagal**, hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; tool `selm.rules.check` (`{format:"summary"|"csv"}`), API `GET /api/rule-check` 200 `{ok:true,summary}` (memuat `results`), `GET /api/rule-check.csv` 200 `text/csv; charset=utf-8` attachment `selm-rule-check.csv`, desain kosong 200 `ok:true`, `/api/state` tidak berubah; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur; rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`); deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK 1.36.0; jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang = bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas.

Versi 1.35.0 menambahkan **BCF 2.1 lite export** (`src/core/bcf.js`; `tests/bcf-lite.test.js` 5/5; root **206/206**): `BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid` sha256 format `8-4-4-4-12`, `bcfTopicsFromClashes` (31 clash demo house → 31 topik), `bcfTopicsFromReview` (`Sheet A-101 cleared`), `bcfViewpoint` (OrthogonalCamera + Selection `IfcGuid`), `bcfMarkupXML` (escape XML), `bcfFromDesign` (zip store-only via `zipStore` dari `step-3mf.js`; `bcf.version` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (hash 12 hex), `validateBcf`; tool `selm.bcf.export` (+ `{format:"bcf"}`), API `GET /api/bcf/summary` + `GET /api/export/bcf` (attachment `selm-issues.bcf`), kartu Basis `#m5-bcf`; demo house 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; kosong 0 topik / 1 entri / 124 B / hash `b98b9d57c30e`. Jujur: BCF 2.1 lite, tanpa komentar bertingkat/snapshot PNG/federasi IFC/BCF API/import; GUID topik turunan sha256 bukan GUID IFC; id elemen SELM di `IfcGuid` (pemetaan lite). Verifikasi: root `npm test` **206/206**; deterministic `npm test` 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.35.0. Rilis `v1.35.0-deterministic` ((target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B)).

Versi 1.34.0 menambahkan **clash detection deterministik (AABB antar elemen)** (`src/core/clash.js`; `tests/clash-detection.test.js` 5/5; root **201/201**): `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox`, `findClashes` (urut `a|b`, id `clash_0001…`, overlap/volume/center), `clashSummary` (hash 12 hex sha256 kanonik), `clashToCSV` (header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`), `clashBoxes`, `validateClash`; tool `selm.clash.check` (+ `{csv:true}`), API `GET /api/clash-check` + `GET /api/export/clashes.csv`, kartu Basis `#m5-clash`; demo house 27 elemen → 22 elemen ber-solids / 231 pasangan → 31 clash wall/wall, total 3.8325 m³, terbesar `wall_0002|wall_0011` 1.377.600.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f1…`. Jujur: AABB saja, bukan mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding termasuk. Verifikasi: root `npm test` **201/201**; deterministic `npm test` 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.34.0. Rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.398.964 B** `3136e6c8…`, zip **7.010.732 B** `af0c0f67…`, `selm-rs` **5.616.736 B** `f178d550…`, `selm-gui` **10.685.728 B** `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.531 B; detail `docs/release-notes/v1.34.0.md` di repo root).

Versi 1.33.0 menambahkan **steel connections lite (end plate + baut)** (`src/core/steel-connections.js`; `tests/steel-connections.test.js` 5/5; root **196/196**): `STEEL_CONN_DEFAULTS` (pelat 200×200×10 mm, 4× M16×40 per joint, toleransi 300 mm, baja 7850 kg/m³), `findJoints` (2 joint referensi `conn_0001` start / `conn_0002` end; urut beamId lalu at), `plateMassKg` 3,14 kg, `boltMassKg` 0,0631 kg, `steelConnections`/`steelConnSummary` (2 joint: 2 pelat, 8 baut, plateMassKg 6,28, boltMassKg 0,5051, totalMassKg 6,7851), `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg` + 4 baris data), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` + blockout pelat 200×200×10), `validateSteelConnections`; plumbing `conn` → package NRM1 `frame`, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, warning verify non-blocking `Steel connection outside beam/column bounds`, tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + `GET /api/export/steel-connections.csv` + `POST /api/steel-connections/add`, kartu Basis `#m5-steelconn` + badge `Joints: N` di inspector; rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.395.823 B** `e3b4a35c…`, zip **7.007.911 B** `e905e395…`, `selm-rs` **5.616.752 B** `d8fbb1b9…`, `selm-gui` **10.685.736 B** `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.465 B; detail `docs/release-notes/v1.33.0.md` di repo root); jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV potongan bukan DSTV `.nc1` biner. Verifikasi: root `npm test` **196/196**; deterministic `npm test` 56/56; cargo 17/17; `deterministic/scripts/verify.sh` VERIFY_OK 1.33.0.

Versi 1.32.0 menambahkan **feature tree deterministik / project browser read-only** (`src/core/feature-tree.js`; `tests/feature-tree.test.js` 5/5; root **191/191**): `buildFeatureTree` grup layer → elemen (daun urut id, layer tak dikenal alfabetis, `(no layer)`), `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` (hash 12 hex), `featureTreeToCSV` (`path,kind,id,type,count`), `toggleFeatureGroup`; demo house 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / hash `666b4fe3aa31`; CSV 32 baris 2.143 B; tool `selm.tree.summary`/`selm.tree.toggle`, API `GET /api/feature-tree` + `/api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab `Tree` di 5D Model workspace; jujur: bukan riwayat parametrik sketch→pad→pocket, tanpa sketch solver/constraint/replay rebuild, bukan family editor/worksharing. Versi 1.31.0 menambahkan **PDF export di root JS** (`src/core/pdf-js.js`; `tests/pdf-js.test.js` 5/5; root **186/186**): penulis PDF 1.4 tanpa dependensi, 8 halaman `PAGE_KEYS`, demo house `index,plan` A3 2 halaman 5.572 B hash `84bcb548d539`, determinisme lintas proses `Alpha`/`Beta`; jujur: lembar garis skematik, bukan paritas visual `pdf.rs`. Versi 1.30.0 menambahkan STEP AP214 + 3MF export di root JS (`src/core/step-3mf.js`; `tests/step-3mf.test.js` 5/5; root 181/181; 42 FACETED_BREP / 262 ADVANCED_FACE / 336 CARTESIAN_POINT; 3MF 22 object / 336 vertex / 504 triangle). Versi 1.29.2 menambahkan **byte + hash IFC/DWG/SKP deterministik lintas proses** (normalisasi timestamp/GUID/metadata DWG + `createVff` deterministik SKP; `tests/element-id.test.js` 4/4; root 176/176): probe dua proses segar → IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B identik. Verifikasi: root `npm test` **191/191**; deterministic `npm test` 56/56; cargo 17/17. Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).

Versi 1.29.1 menambahkan **elementId deterministik** (`src/core/design-graph.js` id `dsg_0001`/`wall_0001`..`floor_0001`..`label_0001`; hash IFC `a4cfa987148e` 72.205 B; `tests/element-id.test.js` 4/4; root 176/176).

Versi 1.29.0 menambahkan **DWG native + SKP importer/exporter root JS** (gap P1: `src/core/dwg-native.js` + `src/core/skp-import.js`, tool `selm.dwg.*`/`selm.skp.*`, API `/api/export/dwg` + `/api/dwg/import` + `/api/export/skp` + `/api/skp/import`, kartu `#m5-dwg` + `#m5-skp`): demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB; round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label)/42 solid/336 v/262 f, bounds 10150×8150×2950 mm, atribut layer/material/type pulih; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root 172/172). Verifikasi: root `npm test` 172/172; deterministic `npm test` 56/56.

Versi 1.28.0 menambahkan **BIM authoring native + IFC4 PSet + round-trip impor IFC** (root JS: `src/core/bim-native.js`, tool `selm.bim.summary`/`ifc`/`import`, API `/api/bim/summary` + `/api/export/bim.ifc` + `/api/bim/import`, kartu `#m5-bim`): demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; `tests/bim-ifc-native.test.js` 5/5 (root 162/162). Verifikasi: root `npm test` 162/162; deterministic `npm test` 56/56. Jujur: bukan `.rvt`/`.pln`, belum IFC import umum, belum sertifikasi buildingSMART.

Versi 1.27.0 menambahkan **visual programming node-graph** (root JS: `src/core/nodegraph.js`, tool `selm.nodegraph.example`/`eval`, API `/api/nodegraph/example` + `/api/nodegraph/eval`, kartu `#m5-nodegraph`): 10 tipe node, evaluator topologis deterministik, graph contoh 14 node/29 edge → 4 wall + 1 floor, bounds 10150×8150×2950, hash `a0e05b5fa702`; `tests/visual-programming.test.js` 5/5 (root 157/157). `verify.sh` kini mencetak output penuh `npm test` saat gagal. Verifikasi: root `npm test` 157/157; deterministic `npm test` 56/56.

Versi 1.26.0 membawa **siklus 2 kompetitor + IFC4 PSet opsional + spec P0** (root JS: `meshToIFC` opsi `psets:true` → 27 PSet `Pset_SELMCommon` + 27 relasi, API `?psets=1`, link UI `#link-model-ifc-pset`; `docs/COMPETITORS.md` 15 rival dengan sumber resmi + rival baru Bentley MicroStation & DraftSight; lisensi Apache-2.0 selaras; `docs/visual-programming.md` + `docs/bim-ifc-native.md`). Verifikasi: root `npm test` 152/152; deterministic `npm test` 56/56.

Versi 1.25.0 menambahkan **gap #14 Blender bridge** (root JS: `src/bridges/blender.js`, tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` + `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu Blender di tab Basis): script `bpy` deterministik `from_pydata` + Principled BSDF untuk 22 objek ber-solid (336 vertex/262 face/504 triangle/2 material), headless run opsional bila Blender terpasang (`--background --python`), dan `blenderStatus` cache 15 dtk (script-only tanpa Blender). Verifikasi: root `npm test` 151/151; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.24.1 memperkuat rilis: **smoke test GUI dari arsip rilis** (`deterministic/scripts/smoke-gui.sh`: di bawah `xvfb-run`, `selm-gui` harus hidup ≥ 8 dtk dengan jendela `SELM Deterministic`, exit bersih, screenshot 1280×800; tanpa display harus exit 1 dengan pesan `selm-gui error:`) dan **arsip self-contained** (Windows build `+crt-static` sehingga tidak butuh `VCRUNTIME140.dll`; Linux/Windows zip diverifikasi memuat semua entri wajib; build GUI tidak lagi opsional). Verifikasi: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.24.0 menambahkan **gap #15 texture PBR + env map di JS** (root JS: `src/core/texture-pbr.js`, tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR di tab Basis) dan bump versi 1.24.0 di seluruh crate/binary (`selm-rs --version` → `1.24.0`). Verifikasi: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.23.0 menambahkan **gap #18 brick-by-brick model di JS** (root JS: `src/core/bricks.js`, tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj`, kartu Brick by brick di tab Basis) dan bump versi 1.23.0 di seluruh crate/binary (`selm-rs --version` → `1.23.0`). Verifikasi: root `npm test` 141/141; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.22.0 menambahkan **gap #17 data viz deterministik Remotion-style di JS** (root JS: `src/core/data-viz.js`, tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz di tab Basis) dan bump versi 1.22.0 di seluruh crate/binary (`selm-rs --version` → `1.22.0`). Verifikasi: root `npm test` 136/136; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.21.0 menambahkan **gap #13 model export di JS** (root JS: `src/core/model-export.js`, tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary`, kartu Model export di tab Basis) dan bump versi 1.21.0 di seluruh crate/binary (`selm-rs --version` → `1.21.0`). Verifikasi: root `npm test` 130/130; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.20.0 menambahkan **gap #9 walkthrough first-person di JS** (root JS: `src/core/walkthrough.js`, tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis) dan bump versi 1.20.0 di seluruh crate/binary (`selm-rs --version` → `1.20.0`). Verifikasi: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.19.0 menambahkan **gap #8 render critic per-room** (root JS: `src/core/render-critic.js`, tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` + `/api/export/critic.csv` + `/api/export/critic.html`, kartu Render critic di tab Basis) dan bump versi 1.19.0 di seluruh crate/binary (`selm-rs --version` → `1.19.0`). Verifikasi: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.18.0 menambahkan **gap #7 landing page + upgrade pricing** (root JS: `src/core/landing.js`, tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis) dan bump versi 1.18.0 di seluruh crate/binary (`selm-rs --version` → `1.18.0`). Verifikasi: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.17.0 menambahkan **gap #5 driver briefing video (40 s, map, gate pass)** (root JS: `src/core/driver-briefing.js`, tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Driver briefing di tab Basis) dan bump versi 1.17.0 di seluruh crate/binary (`selm-rs --version` → `1.17.0`). Verifikasi: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.16.0 menambahkan **gap #6 interactive bid proposal + pitch deck** (root JS: `src/core/bid.js`, tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `/api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis) dan bump versi 1.16.0 di seluruh crate/binary (`selm-rs --version` → `1.16.0`). Verifikasi: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.15.0 menambahkan **gap #12 Excel/ProjectLibre/MS Project import** (root JS: `src/core/schedule-import.js`, tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme di tab Programme) dan bump versi 1.15.0 di seluruh crate/binary (`selm-rs --version` → `1.15.0`). Verifikasi: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.14.0 menambahkan **gap #4 flood/drainage** (root JS: `src/core/flood.js`, tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis) dan bump versi 1.14.0 di seluruh crate/binary (`selm-rs --version` → `1.14.0`). Verifikasi: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

Versi 1.13.0 menambahkan **gap #3 stress test** (root JS: `src/core/stress.js`, tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress` + CSV, panel Stress test) dan bump versi 1.13.0 di seluruh crate/binary (`selm-rs --version` → `1.13.0`). Verifikasi: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17. Rilis 1.13.0 juga membawa perbaikan artefak rilis issue #17 (glibc ≤ 2.35, wrapper delegasi, zip Windows separator `/`).

Versi 1.12.0 menambahkan **launcher / manager** (`src/core/launcher.js`, CLI `launcher ...`, web `/launcher`, manifest `launcher/manifest.json`, `GET /api/health` lintas versi) dan bump versi 1.12.0 di seluruh crate/binary (`selm-rs --version` → `1.12.0`). Verifikasi: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17. Artefak rilis (issue #17): arsip Linux/Windows dibangun di `ubuntu-22.04` (glibc ≤ 2.35) + smoke test `selm-rs --version`, wrapper `bin/selm` delegasi ke `selm-rs`, zip Windows ber-separator `/`; skrip Node-only tersedia di repo (butuh `npm ci`).

Versi 1.11.0 adalah rilis paritas: workspace Rust (6 crate) dan binary native (`selm-rs`, `selm-gui`) dinaikkan ke 1.11.0, dengan arsip rilis Linux (`.tar.gz`) dan Windows (`.zip`) dibangun lewat workflow GitHub Actions matrix `.github/workflows/release-archives.yml`. `selm-rs --version` → `1.11.0`; `cargo test --workspace` 17/17; deterministic `npm test` 56/56; root `npm test` 72/72.

SELM 1.10.0 adds **section (potongan) pages** (`section-a`, `section-b`) and a **legend +
complete title block (kop)** on every PDF page: a bottom-left `LEGEND` box with 3-column
layer swatches (color, name, element count, hidden layers struck through) and a unified
title block carrying revision (`rev vN`), plot scale, page index (`page i/n`), units
(`units mm`), north reference, hash and takeoff/face counts. `SheetMeta` threads page
numbers through `plot_pdf_pages`; test `pdf_legend_and_title_block_kop` asserts the legend
on plan, axon, elevation and section pages plus `page 1/4` … `page 4/4`.

SELM 1.9.0 adds **orthographic elevation pages** (`elev-front`, `elev-right`, `elev-back`,
`elev-left`) to the native vector PDF plot exporter. SELM 1.8.0 extended the **native vector
PDF plot exporter** (`selm-formats/src/pdf.rs`) to
multi-page sheets: page 1 is the 2D plan (border, 1 m grid, layered geometry, dimensions,
5 m scale bar + printed plot scale, title block) and page 2 an **isometric axonometric view**
of all solids (front-facing faces culled, painter-sorted by depth, shaded by face normal
against a fixed light, title block `SHEET: AXONOMETRIC`). `selm-rs export --format pdf` now
takes `--sheet a4|a3|a2` and `--pages plan,axon` so a single call produces a 1-page or
2-page sheet set. SELM 1.7.0 added the PDF exporter itself (PDF 1.4 written from scratch, no
PDF crate), validated with PyMuPDF (page count, MediaBox, vector path count, text, rendered
non-blank previews).

SELM 1.6.0 added **active CAD editing** to the native GUI (`selm-gui`): **multi-select**
(Shift+click, Ctrl+A, batch delete/duplicate/move), **drag-vertex editing** in 2D Plan
(endpoint/vertex handles on selected walls, beams, floors, polylines, columns, assets, doors,
windows, stairs and labels with live solids rebuild and takeoff/verify recompute), and a
**property edit dialog** in Inspector (name, layer, material, type-specific numeric params,
Apply rebuilds solids from params, undoable). A headless `--selftest` mode exercises these
paths and writes screenshots for evidence. The 1.5.0 critic loop render and local open-LLM
comparison, the 1.4.0 renderer features (equirect PNG environment maps, sunset sky model,
orbit turntable), the self-hosted instabox autoloop, and the 1.3.0 CAD upgrades remain in
place. The JavaScript engine remains the reference implementation and the recovery bridge
for proprietary DWG/SKP bytes.

SELM 1.5.0 added a **critic loop render** to the original Rust PBR path tracer (`selm-render`):
`selm-rs render --critic` renders a low-spp preview, measures tonemapped luminance, highlight
clipping and shadow crushing, adjusts exposure iteratively, then renders the final image and
writes the critic report — the "run 1 → critic → run 2" loop from the reference video,
implemented deterministically in Rust. It also adds a **real local open-LLM comparison**:
Qwen2.5-0.5B-Instruct and Qwen2.5-1.5B-Instruct (ONNX q4, onnxruntime CPU) run on instabox
and generate SELM DSL lines evaluated with the same validator/compiler/verifier as SELM-Nano.
The 1.4.0 renderer features (equirect PNG environment maps, sunset sky model, orbit turntable),
the self-hosted instabox autoloop, and the 1.3.0 CAD upgrades remain in place. The JavaScript
engine remains the reference implementation and the recovery bridge for proprietary DWG/SKP
bytes.

## Workspace layout

```mermaid
flowchart LR
  subgraph Rust["deterministic/rust (native, single binary each)"]
    CORE[selm-core<br/>design graph, solids, geometry,<br/>parametric, schedule, takeoff,<br/>verify, DSL, 752 benchmark]
    FMT[selm-formats<br/>DXF R2000 + DIMENSION/HATCH/MTEXT,<br/>GLB, OBJ, STL, IFC4, DAE,<br/>SVG/PNG, walkthrough HTML]
    NANO[selm-nano<br/>nano model inference,<br/>grammar mask, generateDSL,<br/>held-out eval]
    RENDER[selm-render<br/>original CPU path tracer:<br/>BVH, sun/sky/env NEE, GGX,<br/>Fresnel glass, patterns,<br/>denoise, ACES, orbit anim]
    CLI[selm-rs<br/>CLI]
    GUI[selm-gui<br/>eframe/egui desktop app]
  end
  CORE --> FMT
  CORE --> NANO
  CORE --> RENDER
  CORE --> CLI
  FMT --> CLI
  NANO --> CLI
  RENDER --> CLI
  CORE --> GUI
  FMT --> GUI
  NANO --> GUI
  RENDER --> GUI
  BRIDGE[scripts/rs-bridge.mjs<br/>Node DWG/SKP recovery] -.-> CLI
  BRIDGE -.-> GUI
```

| Crate | Responsibility | Tests |
|---|---|---|
| `selm-core` | Design graph, solids, geometry builders, parametric presets, schedule, takeoff, verify, DSL parser/compiler, 752 High St benchmark, wall pieces/opening parts shared with the renderer | 3/3 parity vs JS |
| `selm-formats` | Native exporters: DXF AC1015 R2000 (handles, subclass markers, tables, blocks, `*D` dimension geometry blocks, `DIMENSION`, `HATCH`, `MTEXT`, ACI layer colours, SELM-META), GLB (glTF 2.0), OBJ, STL, IFC4 STEP, DAE, SVG plan/axon, PNG (resvg), walkthrough HTML; importers JSON/DSL/DXF | validated externally |
| `selm-nano` | `selm-nano-1` model inference, grammar-masked decoding, `generateDSL`, template fallback, held-out eval | 3/3 parity vs JS (bit-identical lines) |
| `selm-render` | Original CPU path tracer: BVH (median split), sun NEE with soft shadows, sky NEE, GGX specular, Fresnel glass with refraction, procedural brick/tile/grass/concrete/wood patterns, interior fill-light NEE, bilateral denoise, ACES tonemap, PNG output, deterministic seed, multithreaded row chunks | 4/4 unit tests (solar position, BVH nearest-hit, determinism + non-blank, interior) |
| `selm-cli` (`selm-rs`) | `info`, `verify`, `takeoff`, `export`, `import`, `walkthrough`, `nano generate`, `nano eval`, `bench752`, `demo`, `render`, `bridge`, `gui` | exercised end-to-end |
| `selm-gui` (`selm-gui`) | Native eframe/egui app: 2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export | screenshots + videos |

## Build and run

Requirements: Rust 1.99+ (stable), Linux (X11/Wayland) or Windows (MSVC). Node.js is optional
and only needed for DWG/SKP bridge import/export.

```bash
cd deterministic/rust
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs --help
./target/release/selm-gui            # opens the demo house
./target/release/selm-gui design.json --tab render
```

Windows: `cargo build --release` produces `selm-rs.exe` and `selm-gui.exe`. The GUI uses
`eframe` with the `glow` backend and `x11` feature; on Windows the native Win32/WGL backend is
selected automatically. No platform-specific code is used outside `cfg!(windows)` for the
`selm-gui.exe` lookup in `selm-rs gui`.

## CLI reference (`selm-rs`)

```
selm-rs info <file> [--json]
selm-rs verify <file>
selm-rs takeoff <file> [--csv out.csv] [--json out.json]
selm-rs export <file> --format <fmt> [-o out] [--view plan|axon] [--width 1600] [--height 1000]
selm-rs import <file> [-o out.json]
selm-rs walkthrough <file> [-o out.html]
selm-rs nano generate --model models/selm-nano.json [--lines 8] [--seed 1] [--command ROOM]
selm-rs nano eval --model models/selm-nano.json [--out eval.json]
selm-rs bench752 --out dir
selm-rs demo --out dir
selm-rs render <file> --out out.png [--camera exterior|interior|custom]
    [--width 1280] [--height 720] [--spp 48] [--bounces 4] [--seed 1]
    [--exposure 1.0] [--hour 10] [--door-open 0] [--eye x,y,z --target x,y,z --fov 55]
    [--no-denoise] [--json stats.json] [--env sky.png]
    [--sun-intensity 1.0] [--sky-intensity 1.0]
selm-rs render <file> --anim frames-dir [--frames 24] [--orbit 360] [--fps 24]
    [--width 640] [--height 360] [--spp 8] [--bounces 2] [--hour 10] [--env sky.png]
selm-rs render <file> --out out.png --critic [--critic-target 0.45] [--json critic.json]
selm-rs bridge import|export <file> [--format dwg|skp] [-o out]
selm-rs gui [file]
```

Input formats: `.json`, `.selm`/`.dsl`, `.dxf`, `.dwg`, `.skp`. Export formats: `dxf`, `dwg`,
`skp`, `glb`, `obj`, `stl`, `ifc`, `dae`, `svg`, `png`, `json`, `dsl`, `walkthrough.html`,
`takeoff.csv`, `pdf`.

## PBR renderer (`selm-render`)

The renderer is written from scratch in Rust with only `selm-core` and `png` as dependencies.
It is not a wrapper around Blender, Cycles, Embree, or any proprietary engine.

**Pipeline**

1. **Scene build** — walks the `Design` graph: walls are rebuilt with `wall_pieces` and
   `wall_opening_parts` (door leaves and glass panes), window elements are split into wood
   frames and thin glass panes, other elements use their solids, and a ground plane is added.
   Materials come from the design material table with renderer overrides (glass transmission
   0.92 / IOR 1.5, water 0.85 / 1.33, steel metallic 0.9, interior plaster/light-concrete
   mixing for walls/floors/ceilings).
2. **Sun and sky** — solar position is ported from the JS NOAA formulas (`date`, `lat`, `lon`,
   `tz`, `hour` from the sunlight element or defaults `2026-06-21`, `-6.2`, `106.8`, `7`,
   `10:00`). Sky zenith/horizon colours, sun colour and ground tint interpolate with sun
   altitude (`day_t = clamp((alt-4)/40)`): at 10:00 the values are identical to 1.3.0, at
   sunset the horizon turns warm orange and the sun dims/warms. `--sun-intensity` and
   `--sky-intensity` scale sun and sky/fill energy independently.
3. **BVH** — median-split AABB tree, leaf size ≤ 4, Möller–Trumbore two-sided intersection,
   separate shadow traversal that skips glass (`shadow_transparent`).
4. **Path tracing** — per sample: direct sun NEE with a 1° soft-shadow cone; sky NEE with 4
   stratified cosine samples (1 in interior mode) or, when an environment map is loaded, one
   luminance-weighted importance sample of the equirect map (`pdf = L / (total · 2π²)`);
   interior fill-light disk NEE (2 samples); GGX specular sampling for metals/glossy surfaces;
   Fresnel glass with refraction and upward-biased sky reflection; cosine-weighted diffuse
   bounce; Russian roulette from depth 2; sky gradient + sun glow (or the environment map
   lookup) on escape rays.
5. **Post** — firefly clamp, edge-aware bilateral denoise (adaptive colour sigma), exposure,
   ACES fitted tonemap, gamma 2.2, RGBA8 PNG. `post::stats` measures tonemapped luminance
   mean/std, clipped highlights (>0.97) and crushed shadows (<0.03) for the critic loop.
6. **Determinism** — per-pixel xorshift RNG seeded from `(seed, y, x)`; the same seed and
   settings produce bit-identical output (covered by a unit test).

**Procedural patterns** — brick courses (75 mm × 225 mm with mortar lines and per-brick
variation), roof tile rows (280 mm × 240 mm), grass multi-scale hash noise, concrete noise,
wood plank stripes. These are evaluated in world space at hit time; no textures are loaded.

**Camera presets** — `exterior` frames the building focus bounds (walls/roof/floor/columns/
beams/stairs/doors/windows, excluding road/landscape) at 36° vertical FOV, azimuth 122°,
elevation 13°; `interior` picks the largest floor polygon, aims at its largest window opening
and places the eye on the opposite side at 1550 mm; `custom` takes eye/target/FOV; `Orbit`
(used by `--anim`) keeps the exterior framing distance and sweeps azimuth around the focus
centre (`--orbit` degrees over `--frames` frames, 13° elevation, 1.45× distance).

**Measured output** (release build, 4 threads, this machine):

| Render | Resolution | SPP | Bounces | Triangles | Time (final run) | Output |
|---|---|---:|---:|---:|---:|---|
| Demo exterior | 1280×720 | 48 | 4 | 1238 | 108.19 s | `benchmarks/rust/renders/demo-exterior-1280x720.png` |
| Demo interior | 1280×720 | 32 | 3 | 1238 | 304.99 s | `benchmarks/rust/renders/demo-interior-1280x720.png` |
| 752 exterior | 1280×720 | 48 | 4 | 4046 | 73.59 s | `benchmarks/rust/renders/752-exterior-1280x720.png` |
| 752 interior | 960×540 | 32 | 3 | 4046 | 100.28 s | `benchmarks/rust/renders/752-interior-960x540.png` |
| Demo exterior + env map (hour 17.5) | 960×540 | 32 | 3 | 1238 | 9.84 s | `benchmarks/rust/renders/demo-exterior-env-sunset-960x540.png` |
| Demo exterior sunset sky (hour 17.5) | 960×540 | 32 | 3 | 1238 | 7.77 s | `benchmarks/rust/renders/demo-exterior-sunset-960x540.png` |
| Demo orbit turntable (24 frames, 12 fps MP4) | 640×360 | 8 | 2 | 1238 | 22.04 s total | `benchmarks/rust/renders/demo-orbit-turntable.mp4` |
| Demo exterior critic before (exposure 1.0) | 960×540 | 32 | 3 | 1238 | 10.56 s | `benchmarks/rust/renders/demo-exterior-critic-before-960x540.png` |
| Demo exterior critic after (exposure 0.852) | 960×540 | 32 | 3 | 1238 | 8.37 s | `benchmarks/rust/renders/demo-exterior-critic-after-960x540.png` |
| Demo interior critic before (exposure 1.0) | 640×360 | 16 | 3 | 1238 | 7.74 s | `benchmarks/rust/renders/demo-interior-critic-before-640x360.png` |
| Demo interior critic after (exposure 0.705) | 640×360 | 16 | 3 | 1238 | 7.51 s | `benchmarks/rust/renders/demo-interior-critic-after-640x360.png` |

The 1.3.0 final run was measured while the shared machine was under heavy external load (load
average ~6–7 on 4 cores); an earlier isolated run of the same settings took 43.98 s, 134.82 s,
33.76 s and 44.82 s respectively. Both sets are honest; the JSON files record the final run.
The 1.4.0 sunset/env/orbit runs were measured on the same 4-core machine (load ~5–6).

Each render has a sibling `.json` with camera eye/target, sun direction, triangle/material
counts, thread count, time, ms/spp and `envMap` flag. The GUI Render tab runs the same
renderer on a background thread, displays the image, reports the same stats and saves PNG.

## Environment maps, sunset sky and turntable (1.4.0)

**Equirectangular environment map** (`selm-render/src/env.rs`) — `--env sky.png` loads an
8-bit PNG in latitude-longitude layout (+Z up, `u = 0.5` at +X, `v = 0` at zenith), converts
sRGB to linear, and builds a luminance × sin(θ) CDF over all pixels. Diffuse sky NEE then
draws one importance-sampled direction per diffuse hit (`pdf = L / (total · 2π²)`), shadow
rays test occlusion, and camera/specular escape rays return bilinearly sampled map radiance.
The map is intended as a **sky-only** environment: the sun stays a separate NEE light, so a
map with a baked sun disk would double-count it (use `--sun-intensity 0` if the map includes
the sun). `scripts/make-env-map.py` synthesizes the original 1024×512 sunset map
(`benchmarks/rust/renders/env-sunset-1024x512.png`) from analytic gradients, a soft sun glow
and value-noise clouds — no third-party HDRI is used.

**Sunset sky model** — without an env map, sky and sun colours now depend on solar altitude.
At hour 17.5 (altitude ≈ 10°) the horizon is warm orange, the sun is dimmer and warmer, and
the ground tint darkens; at hour 10 the output matches 1.3.0.

**Orbit turntable** — `selm-rs render <file> --anim <dir> --frames 24 --width 640 --height 360
--spp 8 --bounces 2` writes `frame_000.png … frame_023.png` plus `anim.json` (per-frame eye,
time, total). The evidence MP4 is encoded with the system `ffmpeg` (12 fps, h264, 2.0 s loop);
the renderer itself writes PNG frames, not video.

## Community feedback (1.10.0)

1.10.0 menambahkan kanal feedback komunitas di engine JS/web (bukan Rust): tab **Feedback** di web UI, CLI `node src/cli.js feedback add|list|inbox|status`, dan API `POST /api/feedback` + `GET /api/feedback?format=md` + `POST /api/feedback/status`; inbox owner di `data/feedback/inbox.json`. Detail: [`feedback.md`](feedback.md). `npm test` **54/54 pass** dan `cargo test --workspace` **14/14 pass**.

## PDF plot exporter (1.7.0 + 1.8.0 + 1.9.0 + 1.10.0)

`selm-formats/src/pdf.rs` writes a PDF 1.4 file from scratch (no PDF crate): catalog, pages,
page with `MediaBox`, one content stream (path/circle-free operators `m`, `l`, `re`, `f`,
`S`, `BT … Tj ET`, `gs` for layer alpha), two base-14 fonts (Helvetica, Courier) and three
`ExtGState` alpha states. Sheet sizes: A4 (841.89×595.28 pt), A3 (1190.55×841.89 pt, default),
A2 (1683.78×1190.55 pt). The plot is computed in millimetres and scaled to the drawing area
at a single uniform factor; the computed scale is printed on the scale bar and title block.

| File | Sheet | Pages | Vector paths per page (PyMuPDF) | Text chars per page | Bytes |
|---|---|---|---|---:|---:|
| `plot-demo-a3.pdf` (demo house) | A3 landscape | 2 (plan + axon) | 172 / 294 | 609 / 465 | 77,862 |
| `plot-752-a3.pdf` (752 High St) | A3 landscape | 2 (plan + axon) | 374 / 346 | 796 / 535 | 103,223 |
| `plot-752-a4.pdf` (752 High St) | A4 landscape | 1 (plan) | 374 | 796 | 40,913 |
| `plot-demo-a3-set.pdf` (demo) | A3 landscape | 4 (plan + axon + elev front + right) | 172 / 294 / 136 / 136 | 609 / 465 / 535 / 533 | 115,907 |
| `plot-752-a3-set.pdf` (752 High St) | A3 landscape | 4 (plan + axon + elev front + right) | 374 / 346 / 174 / 174 | 796 / 535 / 605 / 604 | 155,306 |

Evidence images rendered from the PDFs with PyMuPDF at 110 dpi: `plot-demo-a3-p0.png`
(plan), `plot-demo-a3-axon.png` (isometric), `plot-752-a3-p0.png`, `plot-752-a3-axon.png`,
`plot-752-a4.png` (all non-blank; legend swatches add colour, 2,662–8,585 colours per page).
CLI: `selm-rs export <file> --format pdf [--sheet a3] [--pages plan,axon] --out sheet.pdf`.

**Axonometric page (1.8.0)** — every solid face is projected isometrically
(`sx = (x−y)·cos30°`, `sy = (x+y)·sin30° − z`), back-faces (`n·v ≤ 0`) are culled, the rest
sorted far-to-near by centroid depth along the view axis and filled with the material colour
shaded by `0.42 + 0.58·|n·l|` against a fixed light, with a 0.25 pt outline. The plan page
keeps its own layer order and dimensions. `plot_pdf()` returns plan + axon; `plot_pdf_pages()`
accepts any subset.

**Section page (1.10.0)** — `--pages section-a` (cut plane perpendicular to Y) or `section-b` (perpendicular to X): the cut position is chosen from 48 candidates in the middle 60% of the extent to slice the most structural faces; each solid's cross-section polygon is computed from plane/edge intersections, reduced to a convex hull, filled grey and hatched at 45° through a PDF clip path (`W n`), with the geometry behind the cut shaded normally. Title block `SHEET: SECTION A-A`. PyMuPDF: demo 929 paths / 43,988 B, 752 704 paths / 37,521 B.

**Legend + title block (1.10.0)** — every page carries a bottom-left `LEGEND` box (3 columns of layer swatches: colour, name, element count, hidden layers struck through, `+N more` overflow) and a shared title block with `rev vN`, plot scale/isometric/section, `page i/n`, `units mm`, `north up`, hash and element/layer/solid/face/takeoff counts. `SheetMeta` passes page numbers from `plot_pdf_pages`; unit test `pdf_legend_and_title_block_kop` checks the legend on plan, axon, elevation and section pages and `page 1/4` … `page 4/4`.

**Drawing index page (1.10.0)** — `--pages index,plan,axon,elev-front,section-a` (aliases `daftar`, `sheets`, `sheet-index`) prepends sheet A-001 `DRAWING INDEX`: a ruled table listing every sheet in the set (code, title, paper, `page i/n`) with legend and title block. PyMuPDF: demo 5-page set 146,487 B (42/172/294/136/929 paths), 752 172,534 B (43/374/346/174/704 paths), previews non-blank. Test `index_page_lists_sheet_set`.

**Elevation page (1.9.0)** — `--pages elev-front,elev-right,elev-back,elev-left` projects every
visible solid face orthographically (front looks along +Y, right along −X, back along −Y,
left along +X; screen horizontal comes from the perpendicular horizontal axis and screen
vertical is Z). Back-faces are culled (`n·v ≤ 0`), faces are painter-sorted by centroid
depth, filled with the material colour shaded by `0.46 + 0.54·|n·l|` with a 0.2 pt outline;
the ground line and hatch ticks, width/height dimensions in metres, scale bar, and title block
`SHEET: ELEVATION FRONT|RIGHT|BACK|LEFT` are drawn. `--pages` is case-insensitive and `iso`
is an alias for `axon`. Unit tests cover page counts/labels and the ground-line sheet span
(`selm-formats` 3/3, workspace **14/14**).

## Critic loop render (1.5.0)

`selm-rs render <file> --out out.png --critic [--critic-target 0.45]` runs a deterministic
critic loop before the final render:

1. Render a preview (max 320 px wide, ≤ 8 spp, ≤ 2 bounces) with the current exposure.
2. Measure `post::stats`: mean/std tonemapped luminance, clipped-high fraction (> 0.97),
   crushed-low fraction (< 0.03).
3. Adjust exposure toward the target mean (clamped 0.8–1.6× per step, 0.6–1.25× when too
   bright, ×0.85 when clipping > 6%), up to 5 iterations, stopping when |Δexposure| < 0.01
   and |mean − target| < 0.03.
4. Render the final image at the adjusted exposure and write the report (iterations, final
   stats, original/final exposure) into `--json` or `<out>.critic.json`.

Measured evidence (`benchmarks/rust/renders/`):

| Case | Original exposure | Final exposure | Preview iterations | Final mean lum | Clipped | Crushed |
|---|---:|---:|---:|---:|---:|---:|
| Demo exterior 960×540 32 spp | 1.000 | 0.852 | 3 | 0.466 | 0.000 | 0.000 |
| Demo interior 640×360 16 spp | 1.000 | 0.705 | 4 | 0.499 | 0.000 | 0.000 |

The critic is exposure-only (no relighting, material or composition critic); it is the
deterministic image-statistics critic, not an AI vision critic.

## Local open-LLM comparison (1.5.0)

`scripts/compare-llm-local.py` runs a real open model on the instabox CPU (ONNX q4 via
`onnxruntime`, KV-cache greedy/sampling loop, no API keys, no external service) and
`scripts/eval-llm-output.mjs` evaluates the generated DSL with the same `validateDSLLine`,
`compileDSL` and `verifyDesign` used for SELM-Nano. Task: generate 30 SELM DSL lines for a
2-bedroom house from a zero-shot grammar prompt with two examples.

| Model | Size | Valid lines | Unique valid | Commands | Compile errors | Verify errors | Elements | Time |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Qwen2.5-0.5B-Instruct (q4, CPU) | 750 MB | 9/30 (30.0%) | 9 | 9 | 3 | 0 | 4 | 37.1 s (24.3 tok/s) |
| Qwen2.5-1.5B-Instruct (q4, CPU) | 1.70 GB | 34/35 (97.1%) | 31 | 7 | 0 | 0 | 33 | 133.3 s (6.75 tok/s) |
| SELM-Nano-1 (grammar-masked) | 2.2 MB (109,219 params) | 30/30 (100%) | 27 | 12 | 0 | 0 | 27 | < 1 s |

A no-repetition-penalty run of the 0.5B model produced 29/30 syntactically valid lines but
only 5 unique (it repeated one `DOOR` line); with a repetition penalty it hallucinated keys
and dropped to 9/30 valid. The 1.5B model (repetition penalty 1.05, temperature 0.7) produced
34/35 valid lines, 31 unique, 0 compile errors, 0 verify errors and 33 elements in 133.3 s
(6.75 tok/s) — it follows the grammar well but covers only 7 commands (no STAIR/BEAM/COLUMN/
SUNLIGHT) and takes ~130 s on 4 CPU cores, while SELM-Nano covers 12 commands in < 1 s. These
are real open models running locally; the proprietary gateway models (GPT-Ada, GPT Astra 6.3,
Opus 5.6) are not available on this machine (no credentials, no weights) and are not claimed
or compared. Raw outputs: `benchmarks/rust/llm-qwen*-output.txt`.

## Self-hosted autoloop on instabox (no Capy automation)

The SELM repo runs its own maintenance loop directly on instabox as a **systemd user timer**
(`selm-autoloop.timer`, `OnCalendar=*:5/15` UTC — offset from the shared `instabox-heartbeat.timer`),
installed by `scripts/install-instabox-autoloop.sh`:

- `scripts/instabox-autoloop.sh` — flock (`/tmp/selm-autoloop.lock`), `git fetch` +
  `pull --ff-only` when `main` is clean, ensures the local web server on port 4581, runs
  `scripts/verify.sh`, runs `scripts/autoloop-benchmark.sh` when verify passes, keeps
  `instabox-keepbusy.service` active, writes `status.json`, `stream.jsonl` and `autoloop.log`
  to `/data/home/.capy/autoloop/selm/`.
- `scripts/verify.sh` — `npm test` (50/50), `node --check` on all `scripts/*.mjs`, web-server
  edition check, `scripts/verify-evidence.py` (version consistency, non-blank renders/GUI
  screenshots, env map, orbit MP4, DWG coverage 31/37, nano eval, model file), and when the
  release binary is built: `selm-rs demo` + `verify` + same-seed bit-identical render check.
- `scripts/autoloop-benchmark.sh` — read-only benchmark: JS demo takeoff totals asserted
  against expected values (concrete 17.488 m³, bricks 14882, formwork 201.705 m², rebar
  1748.8 kg, paint 423.48 m², cost Rp 569,399,811), JS verify; when `selm-rs` exists also
  752 takeoff totals (concrete 104.612 m³, bricks 62044, formwork 1189.555 m², rebar
  10461.2 kg, paint 2142.619 m², cost Rp 678,898,347, area 639.094 m²) and a 320×180 8 spp
  render timing.
- `scripts/selm-autopilot.mjs` — optional Node daemon/queue tool (`--once`, `--status`,
  `--enqueue` for `render`/`cargo-test`/`cargo-build`/`script` jobs); the systemd timer is
  the primary loop.

Test run (2026-12-28T02:12:27Z, commit `d5d22fa`): `VERIFY_OK`, `BENCH rc=0`, web
`SELM Deterministic 1.4.0`, npm 50/50, 7 benchmark checks, disk 13.54 GB free. The loop is
deterministic maintenance — it cannot start an LLM agent turn by itself; agent turns still
need a message or platform event.

## CAD upgrades in 1.3.0

**DXF writer** (`selm-formats/src/dxf.rs`)

- `DIMENSION` — two linear dimensions per floor polygon (horizontal width below the room,
  vertical depth to the left), each with a real `*D<n>` geometry block (extension lines,
  dimension line, `SOLID` arrowheads, `MTEXT` measurement, `Defpoints` points), `BLOCK_RECORD`
  entries, `AcDbDimension` + `AcDbAlignedDimension` + `AcDbRotatedDimension` subclass markers.
- `HATCH` — solid-fill hatch on layer `A-HATCH` for every floor polygon and roof footprint,
  emitted before the outline so the outline draws on top.
- `MTEXT` — room labels are written as `AcDbMText` (attachment 5, height 200); metadata
  chunks stay `TEXT` on `SELM-META`.
- **ACI layer colours** — layer hex colours are mapped to the nearest AutoCAD Color Index
  instead of a fixed colour 7.
- **Import** — `MTEXT` is parsed back into label elements; `XLINE`/`RAY` entities from DWG
  are mapped to polylines by the JS recovery bridge.

**2D Plan GUI**

- **OSNAP** — snap markers for wall endpoints (`END`), wall midpoints (`MID`), opening jambs
  (`JAMB`), floor/polyline vertices (`VERT`) and column/asset centres (`CEN`), within 12 px,
  with a marker and label; toggle in the toolbar or Edit menu.
- **Measure** — click two snapped points to draw a dimension line with distance in mm, m and
  angle in degrees; `Esc` clears.
- **Undo / redo** — 64-step design snapshot stack (`Ctrl+Z`, `Ctrl+Y` / `Ctrl+Shift+Z`).
- **Edit** — delete selected (`Del`), duplicate (`Ctrl+D`, +500/+500 mm), move selected with
  arrow keys (100 mm, Shift = 1000 mm); takeoff and verify recompute after every edit.
- **Toolbar** — `OSNAP`, `MEASURE`, `UNDO`, `REDO`, `DELETE`, `DUPLICATE`, `SELECT ALL`, `EDIT` overlay buttons.
- **Multi-select (1.6.0)** — Shift+click toggles elements in the selection set, `Ctrl+A`
  selects all visible non-label elements, `Esc` clears; selection boxes and vertex handles are
  drawn for every selected element; delete/duplicate/move/arrow keys apply to the whole set.
- **Drag vertex (1.6.0)** — selected elements show square handles (wall/beam start/end,
  floor/polyline vertices, column/asset/door/window/stair/label centre); drag a handle to
  move it (OSNAP applies), solids rebuild live, takeoff/verify recompute, one undo snapshot
  per drag.
- **Property edit dialog (1.6.0)** — Inspector `EDIT PROPERTIES`: name, layer combo, material
  combo and type-specific numeric fields (wall thickness/height/base, floor thickness/z,
  column x/y/w/d/height/z, beam width/depth/z, stair x/y/width/run/rise/steps, roof
  x/y/w/d/pitch/overhang/baseZ, door/window x/y/width/height/sill/angle, asset x/y/z/rot/scale,
  polyline closed, label text/x/y/z, road width/thickness/curb/curbHeight/markings); Apply
  rebuilds solids from params and recomputes takeoff + verify (undoable).

## GUI guide (`selm-gui`)

Tabs (keys `1`–`9`):

1. **2D Plan** — CAD plan view with adaptive grid, axes, walls with door swings and window
   symbols, floors, columns, beams, stairs, roofs, roads, furniture, labels; pan (drag),
   zoom (wheel, cursor-anchored), select (click), fit (double-click); OSNAP, measure,
   undo/redo, delete/duplicate/move; scale bar and cursor coordinates in mm.
2. **3D Model** — orbit (drag), pan (right/middle drag), zoom (wheel), fit (double-click);
   painter's-algorithm shaded triangles with wall openings, glass panes, door leaves, ground
   plane, grid, compass and floating labels.
3. **Walkthrough** — first-person interior: WASD/arrows, Shift run, drag look, `E` door
   toggle, `T` auto-tour, `M` minimap, `R` reset. Wall collision respects open doors; doors
   animate; auto-tour follows a room-graph route through doorways; HUD shows room, position,
   yaw, door prompt, tour progress; minimap shows rooms, walls, doors, route and view cone.
4. **Takeoff** — totals cards (floor/wall/roof area, concrete, bricks, formwork, rebar, paint,
   cost IDR), verify report, per-element table, CSV export.
5. **Layers** — per-layer visibility, colour swatch, element counts, show/hide all.
6. **Inspector** — selected element metadata, volume, **EDIT PROPERTIES** dialog (name,
   layer, material, params, Apply/Reset), params JSON, solids list, focus 2D/3D; multi-select
   summary with per-element list and batch actions; design metadata and hash.
7. **Nano AI** — model info, lines/seed/command controls, Generate DSL, Apply to Design,
   Eval Held-out, per-line NANO/FALLBACK badges, raw DSL editor.
8. **Render** — camera (exterior/interior), resolution presets (640×360, 960×540, 1280×720),
   samples, bounces, exposure, sun hour, Render, Save PNG, live status and last-render stats;
   image displayed in the panel.
9. **Files & Export** — open path (JSON/DSL/DXF/DWG/SKP), demo/752 presets, save JSON, export
   buttons for 14 formats, export log, about.

Menu bar: File (open presets, save, export submenu, quit), Edit (undo/redo, duplicate, delete,
measure, OSNAP), View (tabs, grid/labels/solids), Tools (verify, takeoff, nano generate/eval,
PBR render, screenshot), Help. `Ctrl+S` saves JSON.

Headless modes for evidence/CI:

```bash
selm-gui --tab plan --screenshot plan.png --frames 20
selm-gui --tab walk --tour --seconds 40          # auto-tour (record with ffmpeg x11grab)
selm-gui --export-all outdir                     # export all 14 formats without a window
selm-gui design.json --tab render --render-out render.png \
    --render-camera exterior --render-size 1280x720 --render-spp 32 \
    --screenshot render-tab.png
selm-gui design.json --selftest outdir            # multi-select, property edit, vertex drag + 4 screenshots
```

## Measured parity and validation

See `benchmarks/rust/rust-validation.md` for the full evidence table. Summary:

- **Core parity** (`cargo test -p selm-core`): demo 38 elements / 84 solids / 80 m² / 66.2 m
  wall; takeoff concrete 17.488 m³, bricks 14882, formwork 201.705 m², rebar 1748.8 kg,
  paint 423.48 m², cost IDR 569,399,811; 752 benchmark 108 elements / 99 solids / 639.094 m² /
  70.7 m² deck / 38 windows / 153.104 m² frame / 9 entry doors; takeoff concrete 104.612 m³,
  bricks 62044, formwork 1189.555 m², rebar 10461.2 kg, paint 2142.619 m², cost IDR 678,898,347.
- **Nano parity** (`cargo test -p selm-nano`): held-out NLL 0.8694, perplexity 2.386,
  top-1 82.27%, top-5 94.17%; grammar-masked 58/58 valid, 49 unique; `generateDSL` 30 lines
  validRate 1.0, nanoRate 1.0, fallback 0, unique 27, commands 12, compile/verify 0 errors;
  generated line set SHA-256 identical to the JS engine.
- **Render tests** (`cargo test -p selm-render`): 5/5 — solar position sanity, BVH nearest
  hit + occlusion, same-seed bit-identical non-blank render, interior render, post::stats
  black/white/mid luminance statistics.
- **Critic loop**: demo exterior exposure 1.000 → 0.852 (mean 0.466, 3 iterations, 0
  clipped/crushed); demo interior 1.000 → 0.705 (mean 0.499, 4 iterations); before/after
  PNGs + JSON reports in `benchmarks/rust/renders/`.
- **Local open-LLM comparison**: Qwen2.5-0.5B-Instruct (ONNX q4, CPU, 24.3 tok/s, 9/30 valid)
  and Qwen2.5-1.5B-Instruct (6.75 tok/s, 34/35 valid, 0 compile errors, 7 commands, 133 s) vs
  SELM-Nano-1 (30/30 valid, 12 commands, < 1 s) on the same 30-line DSL task; full results in
  `benchmarks/rust/llm-comparison.{json,md}`.
- **DXF**: strict AC1015 R2000; ezdxf `readfile` + audit 0 errors / 0 fixes on demo (827
  entities incl. 10 DIMENSION, 6 HATCH, 5 MTEXT, 11 `*D` blocks) and 752 (1188 entities incl.
  36 DIMENSION, 27 HATCH, 9 MTEXT); DXF round-trip JSON equality exact (38/38 elements).
- **IFC4**: IfcOpenShell 0 validation issues; demo 36 products / 33 with geometry; 752 102/99;
  spatial hierarchy 1/1/1/1.
- **GLB**: Khronos glTF-Validator 0 errors, 0 warnings, 0 infos, 0 hints on both models.
- **OBJ/STL/DAE/SVG/PNG**: trimesh loads, XML well-formed, Pillow non-blank 1600×1000.
- **DWG/SKP bridge**: demo DWG 38,468 bytes (LibreDWG `dwgread` SUCCESS → DXF), SKP 57,979
  bytes; both re-import to 38 elements with all types preserved; 752 DWG 54,772 bytes, SKP
  73,730 bytes, both re-import 108 elements.
- **DWG version coverage**: 31/37 real LibreDWG fixtures imported across R10, R11, R14, 2000,
  2004, 2007, 2010, 2013 and 2018; pre-R10 (AC1003/AC2.10/AC1004) and one ACIS `Solid3D`
  fixture are honest gaps (see `benchmarks/rust/dwg-version-coverage.md`).
- **GUI**: 9 tab screenshots (including Render tab with live path-traced image), 2D OSNAP /
  measure / delete / undo / redo / duplicate / move screenshots, 42 s demo walkthrough video
  and 32 s 752 walkthrough video recorded from the native app.
- **PDF plot (1.7.0–1.9.0)**: native vector PDF 1.4 sheets (A4/A3/A2) with title block,
  scale bar, dimensions and layered plan; 1.8.0 adds the isometric axonometric page; 1.9.0
  adds orthographic elevation pages (`elev-front/right/back/left`) with ground line,
  dimensions and shading; CLI `--sheet` / `--pages`. PyMuPDF: demo A3 2 pages (157 + 280
  vector paths, 73,825 bytes), 752 A3 2 pages (358 + 331 paths, 98,733 bytes), 752 A4 1 page
  (358 paths, 38,661 bytes), 4-page sets demo (157/280/122/122 paths, 108,056 bytes) and 752
  (358/331/159/159 paths, 146,599 bytes); 0 syntax errors; rendered previews non-blank.
- **GUI active editing (1.6.0)**: `--selftest` run — multi-select 2 walls (`gui-2d-multiselect.png`),
  Inspector property edit (`gui-inspector-edit.png`), applied thickness 150→250 / height
  2800→3000 with volume 1.8825→3.4275 m³ and bricks 14882→14983 (`gui-inspector-edit-applied.png`),
  vertex drag start [0,0]→[1200,600] (`gui-2d-vertex-drag.png`), multi-select move +200 mm.
- **Renderer 1.4.0**: equirect env map render (960×540, 32 spp, 9.84 s), sunset sky render
  (960×540, 32 spp, 7.77 s), 24-frame orbit turntable MP4 (640×360, 8 spp, 22.04 s, 12 fps,
  2.0 s) + `demo-orbit-anim.json`; original 1024×512 env map PNG; Pillow non-blank checks on
  all new images.
- **Local autopilot**: `scripts/selm-autopilot.mjs` running on instabox; status JSON records
  web edition, `npm test` 50/50, script syntax, disk free and queued-job results.

## Honest scope

The Rust app is a serious, measured, lightweight unified CAD/BIM workspace with an original
CPU path tracer. It is **not** a complete clone of AutoCAD, SketchUp, Enscape, V-Ray or
Twinmotion: it does not implement every AutoCAD command, ARX/LISP runtime, dynamic blocks,
xrefs, layouts/paperspace plotting, ACIS solids, or every SketchUp extension and Ruby API;
the renderer is a CPU path tracer without GPU denoising, displacement, caustics, volumetrics,
light caches or a built-in video encoder (environment maps are equirect PNGs, sky-only;
turntables are PNG frames encoded with ffmpeg), the critic loop is exposure-only, and its
interior renders take minutes rather than seconds. DWG/SKP binary encoding/decoding is delegated to the existing JS recovery engines
through `scripts/rs-bridge.mjs`. The nano model is SELM's own 109,219-parameter character
model; it is not a recovery or clone of any proprietary model.
