# SELM Deterministic 1.44.0

**Spatial Engineering & Layout Machine — Deterministic Edition.** Edisi terpisah di folder `deterministic/` yang berjalan **cross-platform (Linux + Windows)** tanpa perlu AutoCAD atau SketchUp terpasang. Seluruh geometri dihitung deterministik dalam milimeter; tidak ada generative geometry, tidak ada API key, tidak ada GPU.

**Otomatisasi rilis (tanpa bump versi):** `.github/workflows/release-archives.yml` kini punya job `companion-assets` yang mengunggah **52 aset pendamping** dari allowlist eksplisit lewat `deterministic/scripts/release-assets.mjs` (`--list`/`--json`/`--check`, 52 nama flat, `--check` → `RELEASE_ASSETS_OK count=52`) sehingga total rilis tetap **60 aset** (8 inti + 52 pendamping); input `workflow_dispatch.ref` memungkinkan unggah ulang pendamping dari `main` final setelah PR bukti rilis, dan job gagal keras bila total aset < 60. `deterministic/tests/release-assets.test.js` 5/5 → deterministic **62/62** (root **226/226**). Jujur: ini perbaikan proses rilis, bukan fitur CAD; release body masih disinkronkan manual; workflow tetap butuh `GITHUB_TOKEN` dan menit Actions.

## Media

![Screenshot UI deterministik SELM — 2D Plan demo house](../docs/assets/selm-ui.png)

*UI deterministik `selm-gui` (Rust, tab 2D Plan — demo house 38 elemen, 12 layer, 84 solids).*

![Alur design → sheets deterministik SELM (GIF)](../docs/assets/selm-design-to-sheets.gif)

*Alur **design → sheets**: 2D Plan → 3D Model → A3 sheet index → A3 axonometric → A3 floor plan (GIF 6 dtk, 720×450, ±4,2 MB).*

<video controls muted loop playsinline width="720" src="../docs/assets/selm-turntable.mp4"></video>

*Turntable orbit PBR Rust (`selm-turntable.mp4`, 169 KB; fallback: [selm-turntable.mp4](../docs/assets/selm-turntable.mp4)).*

*Aplikasi desktop: `selm-gui` adalah app desktop sejati (Windows GUI subsystem tanpa jendela konsol, ikon jendela ter-embed dari [`docs/assets/selm-icon.png`](../docs/assets/selm-icon.png)/`.ico`/`.svg`, error start ditulis ke `~/.selm-gui-error.log` atau `SELM_GUI_ERROR_LOG`); arsip rilis Linux menyertakan `selm-deterministic.desktop` + ikon (`share/applications`, `share/icons/hicolor/scalable/apps`), arsip Windows menyertakan `selm-deterministic.ico`/`.png`.*

Rilis `1.44.0` menambahkan **NURBS/SubD lite (kurva/surface dasar + Catmull-Clark 1 level)** (produk utama CAD/BIM lokal-first deterministik): `src/core/nurbs-lite.js` (`NURBS_DEFAULTS` hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1_024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp 1970-01-01T00:00:00, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` de Boor homogen, `sampleCurve`, `evalSurface` tensor-product rasional, `sampleSurface`, `subdivideQuadMesh` Catmull-Clark 1 level, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`, `nurbsArtifactSummary`) + runtime `nurbsLite()`/`setNurbsLite()`/`clearNurbsLite()` di `project.artifacts["nurbs-lite"]` + tool `selm.nurbs.eval/list/clear` + API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + `GET /api/export/nurbs.csv` + kartu Basis `#m5-nurbs`; hash acuan `curve_ref` 5 sampel `cd9333d934d5` (t=0.5 `[3750,1250,0]`), `arc_ref` 16 sampel `441f68242a9f` (t=0.5 `[707.106781,707.106781,0]`), `surf_ref` 3×3 `cdf6e4492198` (`(0.25,0.75)` `[2500,7500,0]`), SubD cube 1000 mm 1 level 26 vertex/24 face bounds mesh `[0,0,0]`–`[1000,1000,1000]` hash `2d2409f0e6f6`, patch terbuka 2 quad 15 vertex/8 face hash `e73adc712b40`; `tests/nurbs-subd.test.js` 5/5 (10,0 dtk, increment 4), root **261/261** (139,7 dtk); hardening round-trip (derajat 1/3, domain non-0..1, bobot rasional eksak, surface bilinear, single quad boundary, limit, CSV lintas proses, validasi API/tool/artifact). Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe, bukan e2e browser headless; rilis `v1.44.0-deterministic` terbit (tag/commit `b630b4a`, published **2027-01-01T13:22:38Z**, workflow `53144477736` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.457 B).

Rilis `1.43.0` menambahkan **impor STEP AP214 lite (faceted B-rep)** (produk utama CAD/BIM lokal-first deterministik): `src/core/step-import.js` (`STEP_IMPORT_DEFAULTS` hashLen 12/maxBytes 2_000_000/maxEntities 20_000/maxProducts 500/maxSolids 500/maxFaces 5_000/stamp 1970-01-01T00:00:00, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex pure JS, `stepImportToCSV`, `validateStepImport`) + runtime `stepImports()`/`setStepImports()`/`clearStepImports()` di `project.artifacts["step-import"]` + tool `selm.step.import/imports/imports.clear` + API `POST/GET/DELETE /api/step/import(s)` + `GET /api/export/step-import.csv` + kartu Basis `#m5-stepimport`; demo house STEP export 102.243 B hash `0116aa28b03d` (2.461 entitas) → impor **22 produk / 42 solid / 262 face / 336 vertex / 102.243 B**, `summary.hash b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; `tests/step-import.test.js` 5/5 (root **256/256**); hardening round-trip (determinisme lintas proses seluruh summary, 22 product id/name == entity PRODUCT, batas maxProducts/maxSolids/maxFaces, fallback multi-orphan, tool/API error). Jujur: subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + HTTP probe, bukan e2e browser headless; rilis `v1.43.0-deterministic` terbit (tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.484.327 B** `2ece549d8dc9…`, zip **7.095.414 B** `5dc67e25f9b5…`, `selm-rs` **5.616.736 B** `d1c5a79b6179…`, `selm-gui` **10.685.728 B** `27181c4060bc…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.415 B).

Rilis `1.42.0` menambahkan **impor BCF/komentar lite + audit trail review lokal** (produk utama CAD/BIM lokal-first deterministik): `src/core/bcf-import.js` (`BCF_IMPORT_DEFAULTS` hashLen 12/maxTopics 200/maxComments 500/maxBytes 5_000_000/maxEntries 1000/stamp, `BCF_IMPORT_HONESTY_NOTES` 3 poin, `readZipStore` store-only + CRC32/EOCD, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf` summary + hash 12 hex SHA-256 pure JS, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`) + `src/core/review-audit.js` (`REVIEW_AUDIT_DEFAULTS` hashLen 12/maxEvents 1000/stamp/author `selm@local`/genesis `000000000000`, `REVIEW_AUDIT_HONESTY_NOTES` 3 poin, `normalizeAuditEvents`, `appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`); tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `POST /api/bcf/import` + `GET/DELETE /api/bcf/imports` + `GET /api/export/bcf-import.csv` + `GET/DELETE /api/review/audit` + `GET /api/export/review-audit.csv`, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook `POST /api/sheets/review` + impor BCF; `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 -> root **251/251**; demo house impor BCF 31 topik / 31 viewpoint / 63 entri / 53.654 B hash `1a971467aec3`, CSV 3.053 B 32 baris sha256 `3382560a2773`; audit 33 event hash `deabfd2cb994`, CSV 4.091 B 34 baris sha256 `932cc7f9f36c`; bump 1.42.0 + docs rilis + rilis `v1.42.0-deterministic` terbit (tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.473.817 B** `39e5b6ca06e1…`, zip **7.085.076 B** `2fde8f67e844…`, `selm-rs` **5.616.736 B** `f101f27f07e4…`, `selm-gui` **10.685.736 B** `871f6e357c4c…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.518 B); jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

Rilis `1.41.0` menambahkan **IDS lite v2 + 4D schedule linking lite** (produk utama CAD/BIM lokal-first deterministik): `src/core/ids-lite.js` (`IDS_DEFAULTS` hashLen 12/maxRules 64, `IDS_HONESTY_NOTES` 3 poin, `IDS_RULES` I01–I10 facets range/presence/property/enum/layer, `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` hash 12 hex SHA-256 pure JS, `idsToCSV`, `validateIds`) + `src/core/schedule-link.js` (`SCHEDULE_LINK_DEFAULTS` hashLen 12/maxLinks 500/defaultLagDays 0, `SCHEDULE_LINK_HONESTY_NOTES` 3 poin, `normalizeLinks`, `scheduleLinkSummary` hash 12 hex, `applyScheduleLinks` lag/clamp/no-mutasi/skipped, `scheduleLinkToCSV`, `validateScheduleLinks`); tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `GET /api/ids-check` + `/api/ids-check.csv` + `/api/ids-rules` + `GET/POST/DELETE /api/schedule/links` + `/api/export/schedule-links.csv`, kartu `#m5-ids` (tab Basis) + `#m5-schedulelink` (tab Programme); `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root **241/241**; demo house IDS 120/120 lolos hash `d5b882025b57`, CSV 727 B 11 baris sha256 `8baa634518e5…`; schedule link 2 link -> linkedElements 3/unlinkedElements 24/externalLinked 1 hash `0e06c165312a` (dasar) / `f1eb2da37ceb` (override aktif), CSV 181 B 4 baris sha256 `2e1149632d3b…`; bump 1.41.0 + docs rilis (rilis `v1.41.0-deterministic` terbit (tag/commit `d7bb898`, published 2027-01-01T03:59:10Z, workflow `53085455318` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`); jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

Rilis `1.40.0` menambahkan **climate/sunpath/solar/comfort lite** (`src/core/climate.js`): `CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES` 3 poin, `CLIMATE_SAMPLES` 3 set normal bulanan beku (jakarta/singapore/london), `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` (hash 12 hex SHA-256 pure JS), `climateToCSV`, `validateClimate`; tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu Basis `#m5-climate`; `tests/climate.test.js` 5/5 → root **231/231**; demo `jakarta` mean 27.7 °C / RH 76.9 % / GHI 1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`, CSV 265 B 13 baris sha256 `ed39fafaa9b0…`; bump 1.40.0 + docs rilis (rilis `v1.40.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip menyusul); jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan standar ASHRAE 55/SNI, comfort default 0 % (RH 71–87 % di atas pita 30–70 %), UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

Rilis `1.39.0` menambahkan **viewer BCF viewpoints + pengukuran 3D lite** (`src/core/viewpoint-measure.js`): `VIEWPOINT_DEFAULTS`, `VIEWPOINT_HONESTY_NOTES`, `boundsCenter`, `orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `viewpointsSummary`, `validateViewpoints`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `facePoint`, `measureDistance`, `measureAngle`, `measuresSummary`, `measuresToCSV`, `validateMeasures`; `src/core/bcf.js` menerima `opts.viewpoints` map `topic.key → camera` (default tanpa viewpoints tidak berubah); tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`, API `GET/POST/DELETE /api/viewpoints`, `GET/POST/DELETE /api/measures`, `GET /api/export/measures.csv`, kartu Basis `#m5-viewer`; `tests/bcf-viewer-measure.test.js` 5/5 → root **226/226**; demo house `vp_0001` hash `c5288f15b992`, `measureDistance` 5000.0 mm (5.000 m) hash `1c393cb7e99c`, `measureAngle` 90.0° hash `d3348bc05aa2`; bump 1.39.0 + docs rilis (rilis `v1.39.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip menyusul); jujur: kamera ortogonal lokal (bukan WebGL/perspektif/FOV), titik ukur center AABB elemen tanpa snap vertex/edge, tanpa snapshot PNG/import BCF, bukan survey-grade.

Rilis `1.38.0` menambahkan **roof framing lite (kuda-kuda kayu gable)** (`src/core/roof-framing.js`): `TRUSS_DEFAULTS` (`spacingMm 600`, `memberW 90`, `memberH 200`, `timberDensityKgM3 500`, `maxTrusses 200`, `minSpanMm 600`, `layer "S-TRUSS"`, `hashLen 12`), `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers` (tie + 2 rafter + king post), `roofFraming`, `roofFramingSummary` (hash 12 hex SHA-256 pure JS), `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming` (4 solid/truss, 8 vertex/solid); tool `selm.roof.framing` + `selm.roof.framing.add` (`selm.roof.add` lama tetap), API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`, kartu Basis `#m5-roofframe` + 3 catatan jujur; `truss` → phase `structure` + package `roofing`, `DEFAULT_RATES.timber = 6_000_000`, takeoff `trussCount`/`trussMemberCount`/`trussLengthM`/`trussVolumeM3`/`trussMassKg` + BOM `Rangka atap kayu`, warning verify non-blocking; `tests/roof-framing.test.js` 5/5 → root **221/221**; demo `selm.parametric.update {w:11000}` → 20 truss / 80 anggota / `420260.616` mm / `7.5647` m³ / `3782.35` kg / hash `d6be3d562241`, CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³; bump versi 1.38.0 + docs rilis + rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`); jujur: generator geometri + takeoff kasar gable saja, bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap, bukan kuda-kuda hip/mansard/flat.

Rilis `1.37.0` menambahkan **diffDesigns lokal (diff dua desain per elementId)** (`src/core/diff-designs.js`): `DIFF_DEFAULTS` (`fields: ["type","name","layer","material","phase","params","solids"]` beku, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest` (12 hex sha256 `stableStringify` pasangan field/nilai; `wall_0001` `d34c1d64e4c0`), `diffDesigns` (added/removed/changed + fields + before/after, urut id menaik), `designDiffSummary` (jumlah + hash 12 hex baris `+id`/`-id`/`~id:fields`; self-diff `e3b0c44298fc`), `diffDesignsCSV` (header `change,id,fields`; mutasi 4 baris 75 B), `validateDesignDiff`, `hasDesignDiff`; baseline di `project.artifacts["design-baseline"]` (salinan desain, tanpa file disk/clock); tool `selm.diff.baseline` + `selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`), kartu Basis `#m5-diff` + `#diff-summary` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + `#link-diff-csv` + catatan jujur; `tests/diff-designs.test.js` 5/5 → root **216/216**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0; demo house 27 elemen self-diff 0/0/0 hash `e3b0c44298fc`, mutasi 1 ubah + 1 hapus + 1 tambah → added 1/removed 1/changed 1 hash `760f4dc7849d` CSV 4 baris 75 B, `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`, kosong vs house added 27 hash `87b24fc93ff2`; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`); jujur: diff data elemen per id (fields type/name/layer/material/phase/params/solids; solids sebagai nilai JSON) — bukan git/version control, bukan riwayat banyak versi/branch/merge, bukan sinkronisasi cloud Speckle/ACC, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan memori tanpa file disk/clock.

Rilis `1.36.0` menambahkan **rule check lite / IDS subset** (`src/core/rule-check.js`): `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES` (3 poin), `RULE_SET` 6 aturan R01–R06 (tinggi dinding, lebar pintu, lebar jendela, luas ruang, awalan layer, material dikenal), `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks`, `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck` (3 cek); tool `selm.rules.check` (`{format:"summary"|"csv"}`), API `GET /api/rule-check` 200 `{ok:true,summary}` (memuat `results`), `GET /api/rule-check.csv` 200 `text/csv; charset=utf-8` attachment `selm-rule-check.csv`, desain kosong 200 `ok:true`; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur; `tests/rule-check.test.js` 5/5 → root **211/211**; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0; demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen) → **79 cek, 78 lolos, 1 gagal** (`wall_0005` `width=700 < 800`; koreksi spec: 17+4+4+5+27+22 = 79, bukan 80), hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`); jujur: IDS subset — tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas.

Rilis `1.35.0` menambahkan **BCF 2.1 lite export** (`src/core/bcf.js`): `BCF_DEFAULTS` (`version: "2.1"`, `author: "selm@local"`, `topicType: "Clash"`, `topicStatus: "Open"`, `priority: "Normal"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES` (3 poin), `bcfGuid` (sha256 `selm-bcf:` → GUID `8-4-4-4-12` huruf besar), `bcfTopicsFromClashes` (31 clash demo house → 31 topik urut `clash_0001…`), `bcfTopicsFromReview` (sheet `cleared` → `Sheet A-101 cleared`), `bcfViewpoint` (OrthogonalCamera + Selection `IfcGuid`), `bcfMarkupXML` (escape `& < > " '`), `bcfFromDesign` (zip store-only via `zipStore` dari `step-3mf.js`: `bcf.version` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (hash 12 hex sha256 byte zip), `validateBcf`. Demo house 10000×8000: 31 topik / 31 viewpoint / 63 entri / **53.654 B** / hash `b10cfe475efb`; review `A-101 cleared` → 1 topik / 3 entri / 1.697 B / hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B / hash `b98b9d57c30e`; `maxTopics: 2` → `truncated: true`. Tool `selm.bcf.export` (+ `{format:"bcf"}` base64), API `GET /api/bcf/summary` + `GET /api/export/bcf` (attachment `selm-issues.bcf`), kartu Basis `#m5-bcf` + `#btn-bcf-build` + tautan `.bcf` + 3 catatan jujur; `tests/bcf-lite.test.js` 5/5 (root **206/206**). Rilis `v1.35.0-deterministic` ((target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B)). Jujur: BCF 2.1 lite — tanpa header lengkap/komentar bertingkat/DocumentReference/snapshot PNG/federasi IFC/BCF API/import; GUID topik turunan sha256 bukan GUID IFC; id elemen SELM di `IfcGuid` sebagai pemetaan lite.

Rilis `1.34.0` menambahkan **clash detection deterministik (AABB antar elemen)** (`src/core/clash.js`): `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`, `layer: "C-CLASH"`), `elementBox` (dari `solidsBounds`; tanpa solids → `null`), `findClashes` (urut `a|b`, id `clash_0001…`, `overlap`, `volumeMm3`, `center`; label/anotasi dilewati; `maxPairs` → `truncated: true` tanpa error), `clashSummary` (`elements`, `pairsChecked`, `clashes`, `totalVolumeMm3`, `totalVolumeM3`, `byKind`, `truncated`, `hash` 12 hex sha256 kanonik), `clashToCSV` (header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, LF, mm bulat, m³ 4 desimal), `clashBoxes`, `validateClash`. Demo house `selm.house.layout {w:10000,d:8000,bedrooms:2,bathrooms:1}`: 27 elemen → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³**, terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³; CSV 32 baris (header + 31 data) 2.181 B sha256 `212584beb1f1…`. Tool `selm.clash.check` (+ `{csv:true}`), API `GET /api/clash-check` 200 `{ok,summary,clashes,boxes}` + `GET /api/export/clashes.csv` 200 `text/csv` attachment `selm-clashes.csv`, kartu Basis `#m5-clash` + tombol `#btn-clash-run` + tautan CSV + catatan jujur "AABB, sudut dinding termasuk"; `tests/clash-detection.test.js` 5/5 (root **201/201**). Rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.398.964 B** `3136e6c8…`, zip **7.010.732 B** `af0c0f67…`, `selm-rs` **5.616.736 B** `f178d550…`, `selm-gui` **10.685.728 B** `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.531 B; detail `docs/release-notes/v1.34.0.md` di repo root). Jujur: AABB kotak batas per elemen — **bukan** uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding ikut terhitung karena ketebalan 150 mm.

Rilis `1.33.0` menambahkan **steel connections lite (end plate + baut)** (`src/core/steel-connections.js`): `STEEL_CONN_DEFAULTS` (pelat 200×200×10 mm, 4× M16×40 per joint, toleransi ujung balok–kolom 300 mm, baja 7850 kg/m³), `findJoints` (ujung balok → kolom terdekat, id `conn_0001…` urut `beamId` lalu `start`/`end`), `plateMassKg` 3,14 kg, `boltMassKg` 0,0631 kg, `steelConnections`/`steelConnSummary` (2 joint = 2 pelat + 8 baut; plateMassKg 6,28; boltMassKg 0,5051; totalMassKg 6,7851), `steelConnToCSV` (header `piece,kind,profile,length_mm,qty,mass_kg`, 2 baris per joint), `makeSteelConnections` (elemen `type: "conn"` layer `S-CONN` + blockout pelat `box` 200×200×10 di titik joint), `validateSteelConnections`. Plumbing: `conn` → package NRM1 `frame`, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, warning `verifyDesign` non-blocking `Steel connection outside beam/column bounds`, tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + `GET /api/export/steel-connections.csv` + `POST /api/steel-connections/add`, kartu Basis `#m5-steelconn` + badge `Joints: N` di inspector; `tests/steel-connections.test.js` 5/5 (root **196/196**). Rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.395.823 B** `e3b4a35c…`, zip **7.007.911 B** `e905e395…`, `selm-rs` **5.616.752 B** `d8fbb1b9…`, `selm-gui` **10.685.736 B** `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.465 B); detail `docs/release-notes/v1.33.0.md` di repo root; verifikasi root 196/196, deterministic 56/56, cargo 17/17. Jujur: takeoff geometrik (jumlah, volume, massa) dari dimensi yang diberikan — **bukan** design sambungan struktural (tanpa cek geser baut, tarik/tekan pelat, las, momen kapasitas), bukan Tekla Connection Designer, dan CSV potongan **bukan** file `.nc1` DSTV biner.

Rilis `1.32.0` menambahkan **feature tree deterministik (project browser read-only)** (`src/core/feature-tree.js`): `FEATURE_TREE_KINDS`, `buildFeatureTree` (grup layer → elemen, daun urut `el.id`, layer tak dikenal alfabetis, `(no layer)`), `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex sha256 JSON tree dengan SHA-256 pure JS agar modul bisa diimpor browser), `featureTreeToCSV` (header `path,kind,id,type,count`, LF, escape kutip), `toggleFeatureGroup` (hanya `design.layers[*].visible`, layer tak dikenal → `null`). Demo house 10000×8000: **3 grup** (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / **27 elemen** / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV 32 baris (header + 31 node) 2.143 B sha256 `0437832f24c4…`; tool `selm.tree.summary` + `selm.tree.toggle`, API `GET /api/feature-tree` + `GET /api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab `Tree` di 5D Model workspace; `tests/feature-tree.test.js` 5/5 (root **191/191**). Jujur: pohon fitur read-only deterministik atas design saat ini — **bukan** riwayat parametrik sketch → pad → pocket, tanpa sketch solver/constraint/replay rebuild, bukan family editor/worksharing; perubahan design tetap lewat tool yang ada. Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).

Rilis `1.31.0` menambahkan **PDF export di root JS** (`src/core/pdf-js.js`): penulis PDF 1.4 tanpa dependensi (Helvetica base-14 F1/F2, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp), `PAGE_KEYS` 8 halaman (index A-001, plan A-101, elev A-201..A-204, section A-301/A-302), `designToPDF`/`pdfSummary`/`validatePdf`, `MODEL_FORMATS` + `pdf`, tool `selm.pdf.export`, API `GET /api/export/pdf` + `/api/pdf-js/summary`, kartu `#m5-pdfjs`, `tests/pdf-js.test.js` 5/5 (root **186/186**). Demo house 10000x8000 `index,plan` A3: 2 halaman, 5.572 B, hash `84bcb548d539`; determinisme lintas proses `Alpha`/`Beta`. Jujur: lembar garis skematik wireframe, bukan paritas visual `pdf.rs` (tanpa axon/raster/hatch/dimensi otomatis/PDF-A; footprint bbox mesh, font base-14 saja); `pdf.rs` Rust tetap ada. Issue #49 `openskp` `^1.11.0` ikut rilis.

Rilis `1.30.0` menambahkan **STEP AP214 + 3MF export di root JS** (`src/core/step-3mf.js`): `meshToSTEP` (faceted B-rep: 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `FACE_OUTER_BOUND` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`, header `ISO-10303-21;` + `AUTOMOTIVE_DESIGN`, `.MILLI.`, timestamp header konstan sehingga hash stabil) dan `meshTo3MF` (zip OPC store-only + CRC32 lokal, waktu fisktur 1980-01-01: 22 `<object>` / 336 `<vertex>` / 504 `<triangle>`, `unit="millimeter"`); API `GET /api/export/step` + `GET /api/export/3mf` + `GET /api/step-3mf/summary`, tool `selm.step.export`/`selm.3mf.export`, kartu Basis `#m5-step3mf`, `tests/step-3mf.test.js` 5/5 (root **181/181**). Jujur: tanpa B-rep analitik (NURBS), tanpa warna/layer AP214, tanpa import STEP, 3MF core spec saja (tanpa material/cluster/production extension); PDF JS ✅ 1.31.0 (lembar garis skematik).

Rilis `1.29.2` menambahkan **byte + hash IFC/DWG/SKP deterministik lintas proses** di atas v1.29.1: normalisasi timestamp/GUID/metadata DWG (`deterministic/src/recovery/autocad/dwg.js` + `document.js`, nama design tidak ditanam) dan SKP (`deterministic/src/recovery/sketchup/skp.js`, `createVff` guidSeed/saveTime/definitionTime/modelGuid tetap); probe dua proses segar: IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B — hash + `bytesLength` identik; `tests/element-id.test.js` 4/4 (root **176/176**). Verifikasi: root `npm test` **176/176**, deterministic `npm test` **56/56**. Jujur: stabilitas untuk design/opsi sama, bukan GUID global; root test butuh `deterministic/node_modules`.

Rilis `1.29.1` menambahkan **elementId deterministik** di root JS (`src/core/design-graph.js`: `nextId` tanpa cap waktu, `createDesign().id` = `dsg_0001`, anti-tabrakan nomor terpakai): demo house 27 id identik di dua proses segar (`wall_0001..wall_0017`, `floor_0001..floor_0005`, `label_0001..label_0005`), teks + hash IFC **identik lintas proses** (72.205 karakter, sha256-12 `a4cfa987148e`), `tests/element-id.test.js` 4/4 (root **176/176**). Jujur: saat 1.29.1 byte DWG/SKP masih bervariasi karena metadata writer pihak ketiga (`R2007Random`, GUID/waktu openskp); **1.29.2** menormalkan keduanya sehingga byte + hash IFC/DWG/SKP identik lintas proses.

Rilis `1.29.0` menambahkan **gap P1 DWG native + SKP importer/exporter di root JS**: `src/core/dwg-native.js` (`DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`) dan `src/core/skp-import.js` (`SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`) — demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB dan SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds 10150×8150×2950 mm, atribut layer/material/type pulih; tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`, API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root **172/172**). Verifikasi: root `npm test` **172/172**, deterministic `npm test` **56/56**. Jujur: bukan pengganti penuh AutoCAD/SketchUp, byte DWG/SKP dapat bervariasi antar panggilan, root test butuh `deterministic/node_modules`.

Rilis `1.28.0` menambahkan **gap P0 BIM authoring native + IFC4 PSet + round-trip impor IFC** (root JS): `src/core/bim-native.js` (`BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`) — demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; tool `selm.bim.summary`/`ifc`/`import`, API `GET /api/bim/summary` + `GET /api/export/bim.ifc` (`?psets=0`) + `POST /api/bim/import`, kartu `#m5-bim` di tab Basis; `tests/bim-ifc-native.test.js` 5/5 (root **162/162**). Verifikasi: root `npm test` **162/162**, deterministic `npm test` **56/56**. Jujur: bukan `.rvt`/`.pln`, belum IFC import umum, belum sertifikasi buildingSMART.

Rilis `1.27.0` menambahkan **gap P0 visual programming node-graph** (root JS): `src/core/nodegraph.js` (`NODEGRAPH_DEFAULTS`, `NODEGRAPH_TYPES` 10 tipe, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph` 14 node/29 edge/5 elemen = 4 wall + 1 floor, bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`), tool `selm.nodegraph.example`/`eval`, API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`, kartu `#m5-nodegraph` di tab Basis; `tests/visual-programming.test.js` 5/5 (root **157/157**). `verify.sh` menyimpan output penuh `npm test` saat gagal. Verifikasi: root `npm test` **157/157**, deterministic `npm test` **56/56**.

Rilis `1.26.0` membawa **siklus 2 kompetitor + IFC4 PSet opsional + spec P0**: `meshToIFC(meshes,{psets:true})` menambah 27 `IFCPROPERTYSET` `Pset_SELMCommon` + 27 `IFCRELDEFINESBYPROPERTIES` (counts `psets:27`, keluaran default tidak berubah), API `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model {format:"ifc",psets:true}`, link UI `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root **152/152**). `docs/COMPETITORS.md` siklus 2: sumber resmi BricsCAD (€1,176/yr ex-tax), Revit 3-year $9,020 terverifikasi, rival baru Bentley MicroStation ($2,656/yr) + DraftSight ($299/$599/$399 per yr); lisensi Apache-2.0 selaras; spec P0 `docs/visual-programming.md` + `docs/bim-ifc-native.md`. Verifikasi: root `npm test` **152/152**, deterministic `npm test` **56/56**.

Rilis `1.25.0` menambahkan **gap #14 Blender bridge** (root JS): `src/bridges/blender.js` (`BLENDER_DEFAULTS` BIN env/`blender`, TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"; `blenderStatus` deteksi biner + versi cache 15 dtk; `blenderPayload` 22 objek ber-solid / 5 label dilewati / 336 vertex / 262 face / 504 triangle / 2 material brick+concrete / bounds [-75,-75,-150]–[10075,8075,2800]; `blenderScript` Python `bpy` deterministik `from_pydata` + Principled BSDF + opsi `exportGlb`/`saveBlend`, hash `65c6715414d8`; `blenderRun` `--background --python` bila Blender terpasang), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` + `GET /api/export/blender.py` + `POST /api/bridge/blender`, kartu Blender `#m5-blender` di tab Basis; `tests/blender-bridge.test.js` 5/5 (root **151/151**). Verifikasi: root `npm test` **151/151**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Jujur: Blender tidak dibundel, script-only bila tidak terpasang, tanpa render Cycles/EEVEE.

Rilis `1.24.1` menambahkan **smoke test GUI di rilis + arsip self-contained**: `deterministic/scripts/smoke-gui.sh` menguji `selm-gui` dari arsip rilis di bawah `xvfb-run` (tanpa display harus gagal dengan pesan `selm-gui error:`; jendela `SELM Deterministic` hidup ≥ 8 dtk; exit bersih setelah `--seconds`; screenshot 1280×800 dari cwd berbeda), workflow `.github/workflows/release-archives.yml` mengekstrak arsip Linux dan menjalankannya, build Windows memakai CRT statis (`+crt-static`) sehingga `selm-rs.exe`/`selm-gui.exe` tidak butuh `VCRUNTIME140.dll`, zip diverifikasi memuat 9 entri wajib, dan build GUI tidak lagi opsional. Verifikasi: root `npm test` **146/146**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.24.0` menambahkan **gap #15 texture PBR + env map di JS** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material dengan albedo linear/roughness/metallic/transmission/ior/pattern, `TEXTURE_DEFAULTS` 64×64 tile 2000 mm + env 64×32, `TEXTURE_PATTERNS` 0..5, `ENV_PRESETS` day/dusk/night, `patternFactor` port `pattern_factor` Rust, `textureTile` + `textureToPNG` zlib, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR di tab Basis; `tests/texture-pbr.test.js` 5/5 (11 raw hash tile + 3 env hash cocok persis tabel spec; usage demo brick 17/concrete 5). Rilis ini juga membawa bump versi 1.24.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.24.0. Verifikasi: root `npm test` **146/146**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Tekstur prosedural, bukan foto/HDRI Poly Haven; ray tracer PBR tetap Rust.

Rilis `1.23.0` menambahkan **gap #18 brick-by-brick model di JS** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 → pitch 250×70 running bond, `BRICK_EXPORT_LIMIT` 2000, `wallCourses`, `brickLayout`, `buildBricks`, `bricksForRuntime`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj` (cap 2.000), kartu Brick by brick di tab Basis; `tests/brick-by-brick.test.js` 5/5 (demo house 10000×8000: 17 wall × 40 kursi = 680, 9.326 bata, 774 terbuang, 20,144 m³, 36.259 kg, 111.912 triangle, wall `_4` 810, wall 1440 200; takeoff tetap 10.306). Rilis ini juga membawa bump versi 1.23.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.23.0. Verifikasi: root `npm test` **141/141**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Satu lapis bata, bata kena bukaan dibuang utuh, tanpa mortar solid.

Rilis `1.22.0` menambahkan **gap #17 data viz deterministik Remotion-style di JS** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS` 30 fps / 4 dtk / 1280×720 / margin 64 / sampel 10 hari / EVM_DAYS [0,30,60,90,120], `VIZ_SCENES` 3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz di tab Basis; `tests/data-viz.test.js` 6/6 (demo house 10000×8000: 120 hari, total Rp 48.913.200, phases 5/17/0/5 elemen dengan biaya 18.000.000 / 30.913.200 / 0 / 0, spend 13 titik, EVM 5 titik, peak hari 11 Rp 1.433.700). Rilis ini juga membawa bump versi 1.22.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.22.0. Verifikasi: root `npm test` **136/136**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Tanpa MP4/encoder video, tanpa TTS/narasi, tanpa data publik eksternal.

Rilis `1.21.0` menambahkan **gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc, `modelMeshes`, `meshTriangles`, `exportSummary`, `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite, `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + `/api/export/model?format=`, kartu Model export di tab Basis; `tests/model-export.test.js` 5/5 (demo house 10000×8000: 27 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, GLB buffer 10.080 B, material brick `[0.4621,0.1301,0.0123,1]`, OBJ 336 v / 262 f / 27 o, STL binary 25.284 B, IFC4 27 proxy / 42 brep / 262 face). Rilis ini juga membawa bump versi 1.21.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.21.0. Verifikasi: root `npm test` **130/130**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Tanpa NORMAL/UV/tekstur, IFC-lite tanpa PSet, tanpa STEP/3MF/PDF di JS (PDF tetap Rust).

Rilis `1.20.0` menambahkan **gap #9 walkthrough first-person di JS** (root JS): `src/core/walkthrough.js` (`WALK_DEFAULTS` 1650/220/1400/90/66/120/12000, `walkSegments` 66 segmen = 50 wall + 8 door + 8 window, `walkRooms`, `buildWalkthrough` spawn 2900,2320, `castRay`/`castRays`, `roomAt`, `walkthroughToHTML` canvas + WASD + Auto tour + minimap + HUD, tanpa URL eksternal), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `GET /api/walkthrough/cast` + `GET /api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis; `tests/walkthrough.test.js` 5/5 (castRay yaw 0/90/180/270 → 2825 wall / 2245 door / 2825 window / 2245 wall; sweep 12 arah cocok). Rilis ini juga membawa bump versi 1.20.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.20.0. Verifikasi: root `npm test` **125/125**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Raycaster 2D kamera orang pertama, bukan WebGL/PBR path tracer.

Rilis `1.19.0` menambahkan **gap #8 render critic per-room** (root JS): `src/core/render-critic.js` (`CRITIC_THRESHOLDS`, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `GET /api/export/critic.csv` + `GET /api/export/critic.html`, kartu Render critic di tab Basis; `tests/render-critic.test.js` 5/5 (demo house 10000×8000: living 95 YES, kitchen 81 NO `DARK_ROOM`, bedroom_1 89 YES, bedroom_2 63 NO `NO_OPENING`, bathroom_1 50 NO `DARK_ROOM`, rata-rata 76, verdict NO; 8 bukaan posisi terukur; rounds 0..3 deterministik). Rilis ini juga membawa bump versi 1.19.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.19.0. Verifikasi: root `npm test` **120/120**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Critic bukan render/foto-realisme — skor dari geometri + grid matahari.

Rilis `1.18.0` menambahkan **gap #7 landing page + upgrade pricing** (root JS): `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`), tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis; `tests/landing.test.js` 5/5 (contoh `selm.house.layout` 10000×8000: base 48.913.200, paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 → kuota 141.293.900; setelah `floor-tile` total 60.913.200). Rilis ini juga membawa bump versi 1.18.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.18.0. Verifikasi: root `npm test` **115/115**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Harga indikatif tanpa PPN; tanpa checkout; Step inside = anchor viewer 3D orbit (bukan first-person).

Rilis `1.17.0` menambahkan **gap #5 driver briefing video (40 s, map, gate pass)** (root JS): `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `GET /api/briefing/gatepass` + `GET /api/export/briefing.html` + `GET /api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5 (contoh `selm.house.layout` + `selm.temp.auto`: bounds 10150×22150×6950, totalCost 2.162.690.700, fase 0–22 / 18–64 / 90–116, gate 8–15, lift 9–16, EV hari 60 pv=ev=ac 2.162.180.940, etc 509.760). Rilis ini juga membawa bump versi 1.17.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.17.0. Verifikasi: root `npm test` **110/110**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**. Tanpa MP4/TTS bawaan; peta 2D SVG; gate pass bukan dokumen legal; read-only.

Rilis `1.16.0` menambahkan **gap #6 interactive bid proposal + pitch deck** (root JS): `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` HTML mandiri tanpa URL eksternal + toggle opsi, `bidToJSON`, `bidForRuntime`), tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis; `tests/bid.test.js` 5/5 (contoh `selm.house.layout` 10000×8000 → base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894). Rilis ini juga membawa bump versi 1.16.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.16.0. Verifikasi: root `npm test` **105/105**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.15.0` menambahkan **gap #12 Excel/ProjectLibre/MS Project import** (root JS): `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx murni JS tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides`, `externalActivities` untuk baris tak cocok, `scheduleTemplateCSV`), tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` (limit 2 MB → 413) + `GET /api/schedule/import/template`, panel Import programme di tab Programme; `tests/schedule-import.test.js` 5/5. Rilis ini juga membawa bump versi 1.15.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.15.0. Verifikasi: root `npm test` **100/100**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.14.0` menambahkan **gap #4 flood/drainage** (root JS): `src/core/flood.js` (metode rasional statis — `SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`), tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5. Rilis ini juga membawa bump versi 1.14.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest latest 1.14.0 dan concurrency fix workflow rilis. Verifikasi: root `npm test` **95/95**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.13.0` menambahkan **gap #3 stress test** (root JS): `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`, `stressReport`, `stressToCSV`) — balok simply supported (point/UDL) dan kolom Euler dengan σ, safety factor, defleksi/buckling; tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`; tombol Stress test di panel elemen; `tests/stress.test.js` 5/5. Rilis ini juga membawa bump versi 1.13.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + manifest (`launcher/manifest.json` latest 1.13.0) dan perbaikan artefak rilis issue #17 (glibc ≤ 2.35, wrapper `bin/selm` delegasi ke `selm-rs`, zip Windows separator `/`). Verifikasi: root `npm test` **90/90**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.12.0` menambahkan **launcher / manager** (gaya ArtCraft Launcher): `src/core/launcher.js` + `src/core/launcher-ui.js` + `launcher/manifest.json` — pemilih versi (install/reinstall/switch/uninstall hanya `versions/<v>` + `active.json`, data `~/.selm/data` + `account.json` aman), migrasi data backup-first + downgrade guard, `GET /api/health` lintas versi (`apiVersion v1`, `minClient 1.11.0`), CLI `launcher ...`, web `/launcher`, preview + dokumentasi in-app. Rilis ini juga membawa gap #2 temporary works (root JS) dan bump versi 1.12.0 di JS/MCP/CLI/web/recovery/GUI/Cargo. Verifikasi: root `npm test` **85/85**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**.

Rilis `1.11.0` adalah rilis paritas: versi engine JS/MCP/CLI/web/recovery/GUI/Cargo dinaikkan ke **1.11.0**, binary native dibangun ulang (`selm-rs 1.11.0`, `selm-gui`), dan workflow GitHub Actions matrix (`ubuntu-latest` + `windows-latest`, `.github/workflows/release-archives.yml`) membangun arsip rilis **Linux `.tar.gz`** dan **Windows `.zip`** berisi binary native/CLI + skrip + README + docs. Fitur repo yang ikut dirilis hari ini (root JS workspace, PR #2–#11): legend + kop PDF di semua halaman plot, index sheet A-001, NRM1 elemental cost plan, earned value PV/EV/AC, baseline/current toggle, drawing/cost-plan refs di panel elemen, Agree/Clear sheet review, generator great rhombicosidodecahedron terverifikasi, MEP/services geometry (duct/pipe/conduit + auto layout), dan share link read-only lokal/LAN. Verifikasi: root `npm test` **72/72**, deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**, `verify.sh` **VERIFY_OK**.

Rilis `1.10.0` menambahkan **community feedback**: form di tab **Feedback** web UI, CLI `feedback add|list|inbox|status`, dan API `POST /api/feedback` + `GET /api/feedback?format=md` yang mengirim semua laporan ke inbox owner (`data/feedback/inbox.json`) — lihat [`docs/feedback.md`](docs/feedback.md). Rilis `1.7.0` menambahkan **plot PDF vektor native** (`selm-formats/src/pdf.rs`), `1.8.0` memperluasnya menjadi **multi-halaman: plan + axon isometrik**, dan `1.9.0` menambahkan **halaman elevasi ortografis** (`elev-front`, `elev-right`, `elev-back`, `elev-left`) dengan backface cull, painter sort, shading, garis tanah + arsir, dimensi lebar/tinggi, scale bar, dan title block `SHEET: ELEVATION FRONT|RIGHT|BACK|LEFT` (sheet A4/A3/A2 landscape) lewat opsi CLI `--sheet a4|a3|a2 --pages plan,axon,elev-front,elev-right`; tervalidasi PyMuPDF (set 4 halaman A3: demo 157/280/122/122 path, 108.056 B; 752 358/331/159/159 path, 146.599 B; 0 error; preview non-blank). Rilis `1.6.0` menambahkan **editing CAD aktif** di GUI native (`selm-gui`): **multi-select** (Shift+click, Ctrl+A, delete/duplicate/move batch), **drag vertex** di 2D Plan (handle endpoint/vertex dengan rebuild solids live + takeoff/verify recompute, undoable), dan **dialog edit properti** di Inspector (nama, layer, material, param numerik per tipe; Apply rebuild solids + recompute). Mode headless `--selftest` menghasilkan 4 screenshot bukti. Fitur 1.5.0 tetap ada: critic loop render (`--critic`) dan perbandingan LLM lokal nyata (Qwen2.5-0.5B/1.5B ONNX q4 vs SELM-Nano); fitur 1.4.0: environment map equirect PNG, sky model sunset, turntable orbit, autoloop systemd timer di instabox; fitur 1.3.0: DXF `DIMENSION` + `HATCH` + `MTEXT` + ACI, OSNAP + measure + undo/redo, tab Render, coverage versi DWG.

| Bukti Rust 1.9.0 | Hasil |
| --- | --- |
| `cargo test --workspace` | **17/17 pass** (selm-core 3/3, selm-nano 3/3, selm-render 5/5, selm-formats 6/6) |
| Render PBR asli | 4 render final 1.3.0 (demo & 752, exterior & interior) + JSON statistik; deterministik per seed; 33,8–134,8 s di 4 core; **1.4.0**: env map 960×540 9,84 s, sunset 7,77 s, turntable 24 frame 640×360 22,04 s → MP4 2,0 s; **1.5.0**: critic loop exterior 1,000→0,852 (mean 0,466, 3 iterasi), interior 1,000→0,705 (mean 0,499, 4 iterasi); tab Render di GUI |
| LLM lokal nyata | Qwen2.5-0.5B-Instruct ONNX q4 di CPU instabox (24,3 tok/s): 9/30 valid, 9 unik, 9 command, 3 compile error, 4 elemen; Qwen2.5-1.5B-Instruct (6,75 tok/s): 34/35 valid (97,1%), 31 unik, 7 command, 0 compile error, 0 verify error, 33 elemen, 133,3 s; SELM-Nano-1: 30/30 valid, 27 unik, 12 command, 0 error, 27 elemen, < 1 s; tanpa repetition penalty Qwen 0.5B 29/30 valid tapi 5 unik (loop DOOR) |
| Paritas core vs JS | demo 38 elemen / 84 solids / 80 m² / 66,2 m dinding; takeoff beton 17,488 m³, bata 14.882, bekisting 201,705 m², rebar 1.748,8 kg, cat 423,48 m², biaya Rp 569.399.811; 752: 108 elemen / 99 solids / 639,094 m² / 70,7 m² deck / 38 jendela / 153,104 m² frame / 9 pintu; beton 104,612 m³, bata 62.044, bekisting 1.189,555 m², rebar 10.461,2 kg, cat 2.142,619 m², biaya Rp 678.898.347 |
| Paritas SELM-Nano vs JS | held-out NLL 0.8694 / ppl 2.386 / top-1 82,27% / top-5 94,17%; grammar-masked 58/58 valid, 49 unik; `generateDSL` 30 baris validRate 1.0, nanoRate 1.0, fallback 0, 27 unik, 12 command, compile+verify 0 error; **SHA-256 baris hasil identik dengan JS** |
| DXF native | AC1015 R2000 dengan handle + subclass marker + tabel + blok + `DIMENSION`/`HATCH`/`MTEXT` + ACI; ezdxf strict `readfile` + audit **0 error / 0 fix** (demo 827 entitas: 10 DIMENSION, 6 HATCH, 5 MTEXT; 752 1188 entitas: 36 DIMENSION, 27 HATCH, 9 MTEXT); round-trip DXF→JSON **exact** |
| IFC4 native | IfcOpenShell **0 validation issue** (demo 601 entitas, 752 1228 entitas; 36/33 dan 102/99 produk/bergeometri) |
| GLB native | Khronos glTF-Validator **0 error / 0 warning / 0 info / 0 hint** (demo & 752) |
| OBJ/STL/DAE/SVG/PNG | trimesh load OK, XML well-formed, Pillow non-blank 1600×1000 |
| Plot PDF (1.7.0–1.9.0) | PDF 1.4 vektor native, A4/A3/A2, `--pages plan,axon,elev-front,elev-right,elev-back,elev-left`; PyMuPDF (diukur ulang 1.10.0 dengan legenda+kop): demo A3 2 hal 172+294 path / 77.862 B; 752 A3 2 hal 374+346 / 103.223 B; 752 A4 1 hal 374 / 40.913 B; set 4 hal: demo 172/294/136/136 path 115.907 B, 752 374/346/174/174 path 155.306 B (elevasi front+right); 0 error; preview 110 dpi non-blank |
| Bridge DWG/SKP | demo DWG 38.467 byte (LibreDWG `dwgread` SUCCESS → 223.416 byte DXF), SKP 57.944 byte; 752 DWG 54.772 byte, SKP 73.702 byte; re-import 38/108 elemen |
| Coverage versi DWG | **31/37** fixture nyata LibreDWG (R10, R11, R14, 2000, 2004, 2007, 2010, 2013, 2018); pre-R10 & ACIS `Solid3D` jujur gagal |
| GUI native | 9 tab + 3 tampilan 752; screenshot 2D OSNAP/measure/delete/duplicate/undo/move + tab Render; video walkthrough native 42 s (demo) + 32 s (752); `--export-all` 14 format; **1.6.0**: `--selftest` multi-select, edit properti (volume 1,8825→3,4275 m³, bricks 14.882→14.983), drag vertex [0,0]→[1200,600] + 4 screenshot |
| Autoloop self-hosted | `scripts/instabox-autoloop.sh` + installer systemd user timer `selm-autoloop.timer` (`:05/:20/:35/:50` UTC): flock, git pull --ff-only, verify (`npm test` 56/56, evidence, native checks), benchmark takeoff demo/752, `status.json` + `stream.jsonl` + log di `/data/home/.capy/autoloop/selm/`; run uji `VERIFY_OK` — tanpa Capy automation |
| Binary release | `selm-rs` ~5 MB, `selm-gui` ~11 MB (stripped) |
| Performa state API (1.10.0) | `runtime.derived()` cache (summary/report/takeoff/gantt/cashflow per fingerprint+rates) + cache `recoveryInfo` 30 s; `scripts/bench-state.mjs` 100 iterasi: `/api/state` p50 **13,931 ms → 1,343 ms** (~10×), p95 21,03 → 2,52 ms; tes `tests/perf.test.js` (cache hit + invalidasi rates/design) |
| Section PDF (1.10.0) | `--pages section-a|section-b`: potongan otomatis (bidang potong dipilih dari 48 kandidat), poligon irisan solid + convex hull, hatch 45° dengan clip path, geometri belakang ter-shading, title block `SHEET: SECTION A-A`; PyMuPDF (diukur ulang dengan legenda+kop): demo 929 path / 43.988 B, 752 704 path / 37.521 B, preview non-blank; perbaikan orientasi vertikal elevasi+section (atap di atas) |
| Legend + kop PDF (1.10.0) | Semua halaman (plan/axon/elevasi/section): kotak **LEGEND** kiri-bawah (3 kolom swatch layer + nama + jumlah elemen, layer off dicoret) dan title block terpadu dengan `rev vN`, skala, `page i/n`, `units mm`, `north up`, hash; `SheetMeta` + tes `pdf_legend_and_title_block_kop` |
| Index sheet PDF (1.10.0) | `--pages index,plan,axon,elev-front,section-a`: halaman A-001 `DRAWING INDEX` dengan tabel lembar (kode, judul, paper, `page i/n`), legenda + title block; alias `daftar`/`sheets`/`sheet-index`; tes `index_page_lists_sheet_set`; PyMuPDF set 5 hal: demo 146.487 B (42/172/294/136/929 path), 752 172.534 B (43/374/346/174/704 path), preview non-blank |
| Walkthrough (JS) 1.20.0 | `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments` 66 segmen, `walkRooms`, `buildWalkthrough` spawn 2900,2320, `castRay`/`castRays`, `roomAt`, `walkthroughToHTML`) + tool `selm.walkthrough.build`/`selm.walkthrough.cast` + API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html` + kartu Basis; `tests/walkthrough.test.js` 5/5 (yaw 0/90/180/270 → 2825 wall / 2245 door / 2825 window / 2245 wall) |
| Model export (JS) 1.21.0 | `src/core/model-export.js` (`modelMeshes`, `exportSummary`, `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite, `validateModelExport`) + tool `selm.export.model` + API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + kartu Basis; `tests/model-export.test.js` 5/5 (27 elemen / 42 solid / 504 triangle, GLB 10.080 B, STL binary 25.284 B, IFC4 27/42/262) |
| Data viz (JS) 1.22.0 | `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES` 3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`) + tool `selm.viz.build`/`selm.viz.frame` + API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg` + kartu Basis; `tests/data-viz.test.js` 6/6 (3 scene × 120 frame, phases 5/17/0/5, spend 13 titik, EVM 5 titik, peak hari 11) |
| Brick by brick (JS) 1.23.0 | `src/core/bricks.js` (`BRICK_SPEC`, `BRICK_EXPORT_LIMIT`, `wallCourses`, `brickLayout`, `buildBricks`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`, `validateBricks`) + tool `selm.bricks.build` + API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj` + kartu Basis; `tests/brick-by-brick.test.js` 5/5 (17 wall / 680 kursi / 9.326 bata / 774 terbuang / 20,144 m³ / 36.259 kg / 111.912 triangle) |
| Textures & PBR (JS) 1.24.0 | `src/core/texture-pbr.js` (`PBR_MATERIALS`, `patternFactor`, `textureTile`, `textureToPNG`, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`) + tool `selm.texture.pbr` + API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl` + kartu Basis; `tests/texture-pbr.test.js` 5/5 (11 tile hash + 3 env hash cocok persis, patternFactor 6×9 cocok) |
| Render critic 1.19.0 | `src/core/render-critic.js` (`CRITIC_THRESHOLDS` 4/3.0/2.0/150/3, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`) + tool `selm.critic.run`/`selm.critic.report` + API `GET /api/critic` + `GET /api/export/critic.{csv,html}` + kartu Basis; `tests/render-critic.test.js` 5/5 (skor 95/81/89/63/50, rata-rata 76, verdict NO, 8 bukaan) |
| Landing page + upgrade 1.18.0 | `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`) + tool `selm.landing.build`/`selm.landing.apply` + API `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade` + kartu Basis; `tests/landing.test.js` 5/5 (base 48.913.200, kuota 141.293.900, floor-tile → 60.913.200, hash 12 hex) |
| Driver briefing video 1.17.0 | `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`) + tool `selm.briefing.build`/`selm.briefing.gatepass` + API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt` + kartu Basis; `tests/driver-briefing.test.js` 5/5 (bounds 10150×22150×6950, totalCost 2.162.690.700, gate 8–15, lift 9–16, EV hari 60 etc 509.760, hash 12 hex) |
| Bid proposal / pitch deck 1.16.0 | `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` mandiri + toggle opsi, `bidToJSON`, `bidForRuntime`) + tool `selm.bid.build`/`selm.bid.deck` + API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option` + kartu Basis; `tests/bid.test.js` 5/5 (bidPrice 65.191.513, perM2 814.894, hash 12 hex) |
| Schedule import 1.15.0 | `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides`, `externalActivities`, `scheduleTemplateCSV`) + tool `selm.schedule.import`/`selm.schedule.export-template` + API `POST /api/schedule/import` + `GET /api/schedule/import/template` + panel Import programme; `tests/schedule-import.test.js` 5/5 (contoh 3 task → 0–5 / 5–20 / 20–40; total 90 jt) |
| Flood / drainage 1.14.0 | `src/core/flood.js` (SURFACE_RUNOFF, RAINFALL_EVENTS, surfaceClass, catchments, floodAnalysis, floodSummary, floodToCSV) + tool `selm.flood.analyze`/`selm.flood.report` + API `/api/flood` + `/api/flood/summary` + `/api/export/flood.csv` + kartu Basis; `tests/flood.test.js` 5/5 (contoh: weightedC 0,478, runoff 8,6 m³, peak 2,389 L/s, storage 1,4 m³, ponding 7,778 mm @2 L/s) |
| Stress test 1.13.0 | `src/core/stress.js` (balok point/UDL + kolom Euler: σ, SF, δ, buckling; validasi input, fallback material + warnings) + tool `selm.stress.analyze`/`selm.stress.report` + API `GET/POST /api/stress` + CSV + tombol Stress test di panel elemen; `tests/stress.test.js` 5/5 |
| Launcher 1.12.0 | `src/core/launcher.js` (manifest validation, install/reinstall/switch/uninstall aman data, migrasi backup-first + restore, downgrade guard, logout/delete account, `/api/health` + minClient, docs/preview in-app) + `launcher-ui.js`; CLI `launcher ...`; web `/launcher` + `/api/launcher/*`; `tests/launcher.test.js` 8/8 |
| Release 1.11.0 | Versi 1.11.0 di JS/MCP/CLI/web/recovery/GUI/Cargo + `selm-rs --version` → `1.11.0`; `cargo test --workspace` 17/17, deterministic `npm test` 56/56, root `npm test` 72/72, `verify.sh` VERIFY_OK; workflow `.github/workflows/release-archives.yml` (matrix ubuntu-latest + windows-latest) → `selm-1.11.0-linux-x86_64.tar.gz` + `selm-1.11.0-windows-x86_64.zip` |
| Community feedback (1.10.0) | Tab **Feedback** di web UI + `node src/cli.js feedback add|list|inbox|status` + API `POST /api/feedback`, `GET /api/feedback(?format=md)`, `POST /api/feedback/status`; inbox JSON di `data/feedback/inbox.json`; `tests/feedback.test.js` 4/4 pass (validasi, round-trip, moderasi ukuran, API end-to-end); panduan [`docs/feedback.md`](docs/feedback.md) |

Detail: [`docs/rust-app.md`](docs/rust-app.md) · [`docs/replacement-matrix.md`](docs/replacement-matrix.md) · [`benchmarks/rust/rust-validation.md`](benchmarks/rust/rust-validation.md) · [`benchmarks/rust/dwg-version-coverage.md`](benchmarks/rust/dwg-version-coverage.md) · screenshot, render & video di [`benchmarks/rust/`](benchmarks/rust/).

> Catatan jujur: aplikasi Rust ini adalah fondasi CAD/BIM terpadu yang terukur dengan path tracer asli, **bukan** klon penuh AutoCAD/SketchUp/Enscape/V-Ray/Twinmotion. TABLE/MLEADER/layout/xref/blok umum/ACIS/LISP dan Ruby API belum di Rust; renderer masih CPU-only tanpa displacement/caustics/volumetrics/GPU (env map equirect PNG & turntable sudah ada); DWG/SKP biner masih lewat bridge Node; DWG pre-R10 dan ACIS `Solid3D` belum terbaca. Model proprietary (GPT-Ada, GPT Astra 6.3, Opus 5.6) **tidak** direcovery dan tidak diklaim setara — hanya SELM-Nano milik sendiri yang diukur.

Rilis `1.1.0` (tag `v1.1.0-deterministic`) berisi bukti sebelumnya: **walkthrough first-person WebGL yang direkam menjadi video MP4**, **benchmark vektor PDF independen untuk 9 apartemen 752 High St**, **validasi eksternal dengan tool nyata (ezdxf, IfcOpenShell, trimesh, Pillow, Khronos glTF-Validator, GNU LibreDWG CLI)**, dan **evaluasi held-out SELM-Nano**.

---

## Bukti terukur (bukan klaim)

Semua angka di bawah berasal dari eksekusi nyata di sandbox Linux (Node 22, Python 3, Chromium headless + SwiftShader, ffmpeg 7.1.6):

| Verifikasi | Hasil |
| --- | --- |
| `npm test` (node:test) | **56/56 pass** (setelah `npm install` di `deterministic/`) |
| `npm run recovery:verify` | **17/17 checks pass** (required 16/16; Ruby runtime opsional) |
| Walkthrough first-person | WebGL2, WASD + mouse look, collision, pintu otomatis, minimap, HUD; demo 10×8: 5 ruang, 4 pintu, auto-tour 43.5 s → video MP4 1280×720 24 fps (`benchmarks/walkthrough.mp4`); model 752 High St: 9 apartemen, 36 dinding, 9 pintu, 157 collider, auto-tour 327 s → video 38.6 s (`benchmarks/752-high-st-9-apartments-walkthrough.mp4`) |
| Benchmark vektor PDF independen | 9/9 apartemen: total **637.54 m² vs 639.1 m² tercetak (−0.243%)**, error per apartemen maks **0.47%**; deck 70.80 vs 70.7 m²; 38/38 baris schedule jendela; 9 kesalahan transkripsi SELM ditemukan & dikoreksi |
| Validasi eksternal | ezdxf audit 0 error; IfcOpenShell IFC4 0 issue; trimesh load OK (volume 372.845 m³); Pillow PNG non-blank; glTF-Validator 0 error/0 warning; LibreDWG CLI DWG→DXF OK; import 144/144 DWG sampel nyata (R2000–R2018) |
| SELM-Nano held-out | NLL 0.8694 / perplexity 2.386 (bigram 5.132, unigram 30.927); top-1 82.3%; grammar-valid 100%; compile+verify 100% (30/30 baris); raw unguarded completion 0/10 |
| Round-trip DXF / DWG / SKP | 38 elemen, 84 solids, 80 m², 66.2 m wall — **exact** (params + id + solid grouping) |
| Validasi DWG dengan LibreDWG | `ok: true`, 802 entities, 224 KB DXF hasil konversi |
| DWG biner | AC1032, 38 KB (demo 10×8), 801 entities, 14 layers |
| SKP biner | VFF 2021+, 57 KB, integrity `true`, dibaca balik 38 elemen / 84 solids |
| Export GLB / OBJ / STL / IFC4 / DAE | 92 KB / 202 KB / 208 KB / 108 KB / 61 KB — semua tervalidasi signature |
| Render PNG | 281 KB (1600×900) via resvg-js native |
| SketchUp bridge (:4571) | 84 solids → 84 groups, save .skp, screenshot PNG, GLB, reverse sync exact |
| AutoCAD bridge (:4572) | polyline + circle → DWG 6.5 KB + PNG, AUDIT, AutoLISP, script |
| Ruby runtime | memuat ekstensi asli `src/bridges/sketchup/selm.rb` tanpa modifikasi |
| Web UI | **8 tab**, 0 console error, screenshot diverifikasi (Canvas, 3D, Walkthrough, 4D/5D, Recovery, Agent, Nano, Files) |
| SELM-Nano | 109,219 params, vocab 67, final loss 1.0087 |

### Benchmark 752 High St (drawing pack asli)

Ground truth diambil dari drawing pack **752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19** (DOI `10.26188/22124504.v1`, CC BY 4.0, 42 halaman A1, 71 MB):

- **A.103 Floor Plan Level 01 + 02** (PDF p.4): 9 apartemen + luas area & deck
- **A.501 + A.502 Window Schedule** (PDF p.28–29): 38 jendela + dimensi frame & glazed area
- **A.503 Door Schedule** (PDF p.30): entry door 900 × 2400

| Metrik | Drawing pack | SELM Deterministic 1.1.0 | Delta | Error |
| --- | ---: | ---: | ---: | ---: |
| Apartemen | 9 | 9 | 0 | 0% |
| Luas lantai apartemen (m²) | 639.1 | 639.094 | -0.006 | -0.001% |
| Luas deck (m²) | 70.7 | 70.7 | 0 | 0.000% |
| Jendela — baris schedule A.501/A.502 | 38 | 38 | 0 | 0% |
| Jendela — tag denah A.103 (SELM-2) | 34 (32 ID unik) | 38 baris schedule | +4 | schedule rows vs plan tags |
| Entry door (jumlah) | 9 | 9 | 0 | 0% |
| Luas frame jendela (m²) | 153.104 | 153.104 | 0 | 0% |
| Luas kaca jendela (m²) | 115.93 | — | frame 24.28% di atas kaca (frame vs glass) | — |

Takeoff 9 apartemen (model 108 elemen, 99 solids): concrete **104.612 m³**, bricks **62,044 pcs**, formwork **1,189.555 m²**, rebar **10,461.2 kg**, paint **2,142.619 m²**, wall area **1,432.825 m²**, cost **Rp 678.898.347**.

### Benchmark vektor PDF independen (`scripts/bench-752-vector.py`)

Ekstraksi langsung dari PDF memakai PyMuPDF + Shapely, **tanpa memakai data model SELM**: poligon floor-finish putih yang memuat label `APARTMENT N` + poligon kamar basah (label BATH/WC/ES) + poligon robe (label R), lalu morphological closing 0.15 m untuk ketebalan dinding internal. Schedule jendela & pintu diparse dari posisi kolom tabel A.501/A.502/A.503.

| Metrik | Tercetak di gambar | Vektor PDF independen | Error | SELM 1.1.0 | Error SELM |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total luas apartemen (m²) | 639.1 | 637.54 | **-0.243%** | 639.094 | -0.001% |
| Error per apartemen (maks) | — | 0.47% (Apt 2) | — | 0.008% | — |
| Error per apartemen (rata-rata) | — | 0.37% | — | 0.003% | — |
| Total deck (m²) | 70.7 | 70.80 | +0.14% | 70.7 | 0% |
| Baris schedule jendela | 38 | 38 | 0 | 38 | 0 |
| Luas frame jendela (m²) | 153.104 | 153.104 | 0 | 153.104 | 0% |
| Luas kaca jendela (m²) | 115.93 | 115.93 | 0 | 115.93 | 0% |
| Entry door | 9 × 900×2400 = 19.44 m² | 9 × 900×2400 = 19.44 m² | 0 | 9 × 19.44 m² | 0% |

Per apartemen (vektor vs tercetak): Apt 1 79.65 vs 79.3 (+0.44%), Apt 2 83.80 vs 84.2 (−0.47%), Apt 3 85.32 vs 85.7 (−0.44%), Apt 4 76.19 vs 76.5 (−0.40%), Apt 5 50.78 vs 51.0 (−0.43%), Apt 6 78.23 vs 78.4 (−0.22%), Apt 7 81.12 vs 81.1 (+0.03%), Apt 8 51.27 vs 51.5 (−0.45%), Apt 9 51.17 vs 51.4 (−0.45%).

**Temuan jujur:** ekstraksi vektor menemukan **9 kesalahan transkripsi di data benchmark SELM sebelumnya** (1.01 lebar 1378 vs 1278; 1.02 1500 vs 1300; 1.07 kaca 8.07 vs 8.03; 1.12 2500/3.52 vs 2300/3.32; 2.02 1500 vs 1300; 2.03 kaca 3.76 vs 3.74; 2.06 1500 vs 1300; 2.11 1500 vs 1300; 2.17 2645 vs 2445). `scripts/bench-752.mjs` sudah dikoreksi terhadap PDF dan dijalankan ulang; total frame naik dari 150.858 → **153.104 m²** dan kaca 115.67 → **115.93 m²**. Catatan deck: Apt 6 vektor +0.88 m² karena poligon deck ikut memuat strip dinding (7.5 tercetak vs 8.38 vektor); 8 apartemen lain dalam ±0.36 m².

> Catatan jujur: ground truth luas/deck (639.1 m² / 70.7 m²) dan tag jendela denah (34 tag, 32 ID unik) diselaraskan dengan benchmark SELM-2 di `benchmarks/report-752high.md` (commit `db25684`) agar apple-to-apple; schedule A.501/A.502 memuat 38 baris jendela untuk 9 apartemen (selisih +4 terhadap tag denah karena beberapa jendela identik ditandai sekali di denah). Kuantitas turunan (beton, bata, bekisting, rebar, cat, biaya) adalah output deterministik SELM dengan asumsi yang didokumentasikan di `benchmarks/752-high-st-benchmark.md` — drawing pack tidak memuat ground truth untuk kuantitas turunan tersebut. Core, koridor, retail, basement, dan level 3–4 berada di luar scope benchmark ini.

Reproduksi: `npm run bench` → `benchmarks/752-high-st-benchmark.{json,md}` + model DWG/SKP/GLB/IFC 9 apartemen; `npm run bench:vector` → `benchmarks/752-high-st-vector-benchmark.{json,md}`.

---

## Walkthrough first-person WebGL

`src/core/walkthrough.js` membangun scene dari design graph (dinding + bukaan, pintu, jendela kaca, lantai, atap/plafon, kolom, tangga, furnitur, label ruangan) dan menghasilkan **satu file HTML mandiri** dengan engine WebGL2:

- **Kontrol**: WASD / panah untuk jalan, mouse look dengan pointer lock (klik canvas), Shift lari, `E` buka/tutup semua pintu, `T` auto-tour, `R` reset.
- **Collision**: circle-vs-segment terhadap dinding (bukaan pintu passable, jendela tidak) + AABB furnitur/kolom; sliding resolution 4 pass. Pintu yang tumpang tindih dengan dinding duplikat (layout rumah) di-subtract otomatis dari collider.
- **Pintu**: daun pintu 3D berengsel yang membuka otomatis saat pemain mendekat (atau manual dengan `E`), swing dipilih ke sisi ruangan.
- **Minimap**: denah live (lantai, dinding, pintu, label, posisi/heading pemain, jalur tour).
- **HUD**: nama ruangan (point-in-polygon lantai), posisi, yaw, status tour, FPS.
- **Auto-tour**: A* grid 80 mm dengan clearance 200 mm dari ruang ke ruang (living → kitchen → bedroom → bathroom → kembali), smoothing line-of-sight, pause 1.2 s sambil scan pandangan; durasi 43.5 s untuk demo 10×8 m.
- **API deterministik**: `window.__walkthrough.setTime(t)` untuk merekam frame per frame, `setPose`, `press`, `setDoors`, `getState`.

Integrasi:
- Web UI: tab **Walkthrough** (iframe `/api/export/walkthrough.html`, tombol Reload / Open in new tab).
- CLI: `node src/cli.js walkthrough [--out f.html] [--demo]`.
- Tool: `selm.walkthrough` (agent/MCP), export format `walkthrough.html`.
- Rekaman: `node scripts/record-walkthrough.mjs --demo --out walkthrough.mp4` (Playwright Chromium + SwiftShader + ffmpeg). Hasil: `benchmarks/walkthrough.mp4` (1280×720, 24 fps, 43.5 s) + `benchmarks/walkthrough-poster.png`.
- Walkthrough model benchmark 752 High St: `benchmarks/752-high-st-9-apartments-walkthrough.html` (36 dinding, 9 pintu, 9 ruang, 157 collider, 137 solids, auto-tour 327 s) + video 38.6 s `benchmarks/752-high-st-9-apartments-walkthrough.mp4` + poster; dihasilkan oleh `scripts/bench-752.mjs`.

---

## Validasi eksternal (`scripts/validate-external.mjs`)

Semua export SELM (demo 10×8 dan model benchmark 752 High St 9 apartemen) divalidasi dengan tool pihak ketiga nyata:

| Tool | Versi | Hasil |
| --- | --- | --- |
| ezdxf | 1.4.5 | DXF AC1032: 801 entities, 15 layers, 4 blocks, **0 audit error / 0 fix** (demo); 752 DXF juga 0 error |
| IfcOpenShell | 0.9.0.post1 | IFC4: 1233 entities, **0 validation issue**, 99 products bergeometri, spatial Project/Site/Building/Storey lengkap |
| trimesh | 5.2.6 | GLB/OBJ/STL load OK; GLB 2376 verts / 1188 faces, volume **372.845 m³** (sama dengan takeoff SELM), bounds 67.941 × 3.05 × 27.858 m |
| Pillow | 13.0.0 | PNG 1600×900, non-blank (stddev RGB > 1) |
| Khronos glTF-Validator | 2.0.0-dev.3.10 | GLB: **0 error, 0 warning**, 99 info `UNUSED_OBJECT` (TEXCOORD_0 tanpa tekstur); glTF 2.0, 4 material, 99 draw call, 1188 triangle |
| GNU LibreDWG CLI | build dari source | `dwgread -O DXF` untuk DWG demo & 752: exit 0, DXF output tervalidasi ezdxf 0 audit error |
| Import DWG nyata | test-data LibreDWG | **144/144 file** R2000/R2004/R2007/R2010/R2013/R2018 terbaca (0 gagal) + 10/10 `example_*.dwg`/`sample_*.dwg`; round-trip `example_2000.dwg` → SELM import → DXF → ezdxf 0 error |

Reproduksi: `npm run validate:external -- --libredwg /path/to/libredwg/programs --gltf-validator /path/to/gltf-validator --samples /path/to/libredwg/test/test-data` → `benchmarks/external-validation.{json,md}`.

---

## SELM-Nano — evaluasi held-out (`scripts/eval-nano.mjs`)

Model terlatih `models/selm-nano.json` (109,219 params, vocab 67, context 24, emb 32, hidden 128, 2.2 MB) diuji pada korpus held-out yang di-generate dengan seed berbeda (2027; training seed 42):

| Metrik next-character | Train (seed 42) | Held-out (seed 2027) | Uniform | Unigram | Bigram |
| --- | ---: | ---: | ---: | ---: | ---: |
| NLL | 0.8252 | **0.8694** | 4.2047 | 3.4316 | 1.6356 |
| Perplexity | 2.282 | **2.386** | 67.0 | 30.927 | 5.132 |
| Top-1 accuracy | 82.7% | **82.3%** | 1.5% | 16.3% | 41.2% |
| Top-5 accuracy | 94.4% | **94.2%** | — | — | — |

- Generalization gap train→held-out: **+0.0442 NLL**; perplexity held-out = **0.465× bigram**.
- Grammar-masked generation (18 command, seed held-out): **58/58 valid (100%)**, success 80.6%, unique 84.5%.
- `generateDSL` 30 baris: validRate **1.0**, nanoRate **1.0**, fallback **0/30**, unique **90%**, 12/18 command terpakai, **compile 100% + verify 100%** (0 error).
- Baseline template (tanpa model): 100/100 valid, unique 79%.
- **Jujur**: raw unguarded completion tanpa mask grammar **0/10 valid** — model 109K params kuat di sintaks/format dan distribusi nilai, tetapi validitas sintaksis tetap dijaga grammar mask; grammar kini juga membatasi range numerik (pitch 0–75, dimensi positif, dll.) sehingga output lolos compile + verify kernel deterministik.

Reproduksi: `npm run eval:nano` → `benchmarks/nano-eval.{json,md}`.

---

## Fitur utama

### 1. AutoCAD headless recovery (`src/recovery/autocad/`)

Mesin CAD deterministik yang kompatibel dengan alur kerja AutoCAD, berjalan di Linux dan Windows tanpa AutoCAD:

- **DWG/DXF read + write** via `@node-projects/acad-ts` (MIT): DWG AC1032, DXF teks/biner, layers, blocks, inserts, hatches, dimensions, 3DFACE, units, metadata round-trip exact lewat TEXT chunk di layer `SELM-META`.
- **Command engine** (`AcadSession`): LINE, PLINE, RECTANG, CIRCLE, ARC, ELLIPSE, TEXT, MTEXT, LAYER (chained `N/C/S/ON/OFF/M/D`), BLOCK/ENDBLK, INSERT, HATCH, DIMLINEAR, MOVE, COPY, ROTATE, SCALE, ERASE, EXPLODE, LIST, AREA, DIST, ID, PURGE, AUDIT, ZOOM, SAVEAS, QSAVE, DXFOUT, DWGOUT, DXFIN, DWGIN, SCRIPT, LOAD, SETVAR, GETVAR, UNITS, HELP.
- **AutoLISP subset**: defun, setq, while, if/cond, command (termasuk prefix `_.`), entmake, entget, entlast, ssget, assoc, cdr, mapcar, lambda, string/number functions, VLA addline/addcircle/addtext.
- **COM-like API** (`execCom`): create_layer/line/polyline/circle/arc/text/mtext/block/insert/hatch/dimension, export_dwg/dxf/svg/png, audit, status, inspect, new.
- **accoreconsole shim**: `runAccoreConsole({ dwg, script, scriptText, lisp, out })`; di Windows memakai `accoreconsole.exe` asli bila ada.
- **Bridge HTTP :4572** + render SVG/PNG + validasi DWG via LibreDWG WASM (`@mlightcad/libredwg-web`, GPL-3.0, opsional).
- **Windows native**: bila AutoCAD 2021+ berjalan dengan COM terdaftar, `autocadCom` otomatis memakai `scripts/autocad-com.ps1`; jika tidak, fallback ke headless recovery.

### 2. SketchUp headless recovery (`src/recovery/sketchup/`)

- **SketchUp Ruby API compatible model**: Model, Entities, Group, ComponentInstance/Definition, Face, Edge, Vertex, Loop, Material, Layer, Camera, View, ShadowInfo, Pages, Selection, Transform, Bounds, AttributeHolder.
- **SKP VFF 2021+ writer/reader** via `openskp` (MIT) + classic SKP 2017 fallback; `skpInfo` untuk inspeksi.
- **Exporters**: SKP, DXF, DWG, GLB, OBJ, STL, IFC4, DAE (COLLADA), JSON, SVG, PNG; **import**: SKP, DXF, DWG, JSON; `mergeModel`.
- **Software renderer**: SVG/PNG dengan grid, axes, shadow, edge, material color (resvg-js native, fallback `rsvg-convert`).
- **Bridge HTTP :4571** + ops lengkap (create_solids, load_model, get_scene, save, screenshot, export_*, import_*, camera, shadow, pages, measure, stats, cleanup, make_faces, select, apply_material, delete_by_tag, zoom_extents, create_demo_house).
- **Ruby runtime** (`ruby-runtime/run.rb` + `sketchup.rb` shim): menjalankan ekstensi Ruby SELM asli tanpa modifikasi; opsional di Windows (Node headless engine adalah default cross-platform).
- **Reverse sync exact**: `selm.sketchup.reverse_sync` mengembalikan design graph persis (38 elemen / 84 solids / params / id) dari model SketchUp recovery.

### 3. Core deterministic BIM

- **Design graph** (mm) + parametric presets: `compact`, `standard`, `family`, `villa`, `cafe`, `ruko`.
- **Quantity takeoff** (`src/core/takeoff.js`): volume, surface, floor/wall/roof/road area, openings, concrete, bricks, formwork, rebar, paint, cost IDR; CSV export.
- **4D Gantt** (`src/core/gantt.js`): activities, dependencies, critical path, SVG render.
- **5D cashflow**: daily/weekly S-curve, peak day/cost, SVG render.
- **Versioning + diff** (`src/core/diff.js`): SHA-256 design hash, snapshot (max 30), diff added/removed/changed + summary deltas, restore.
- **Formats** (`src/core/formats.js`): export/import DXF, DWG, SKP, GLB, OBJ, STL, IFC4, DAE, JSON, DSL, SVG, PNG, CSV, HTML, **walkthrough.html**, Gantt SVG, Cashflow SVG, schedule JSON/CSV, takeoff CSV.
- **Walkthrough** (`src/core/walkthrough.js`): scene builder + first-person WebGL HTML generator.
- **Schedule 4D/5D** dengan rate material yang bisa diubah live.

### 4. Interfaces

- **Web UI** (`npm run web`, default `http://127.0.0.1:4580`): **8 tab** — Canvas (plan/axon 4D), 3D viewport (orbit/zoom/pick/explode), **Walkthrough** (first-person WebGL), 4D/5D (Gantt + cashflow + takeoff), Recovery (engine status, start/stop bridges, verify, aksi SketchUp/AutoCAD), Agent (parallel timeline), SELM-Nano, Files (20 format export + import DXF/DWG/SKP/JSON). Control Deck: 4D time, 5D cost, Parametric, Takeoff, Versions, Layers, Inspector, Camera. Command palette `Ctrl+K`, shortcut `1–8`, `Space` play.
- **CLI** (`src/cli.js`): `demo`, `agent`, `web`, `mcp`, `nano`, `walkthrough`, `export`, `import`, `takeoff`, `gantt`, `cashflow`, `verify`, `recovery status|start|stop|verify`, `autocad check|dwg|dxf|script|lisp|render|bridge`, `sketchup status|bridge|save|screenshot|export|import|reverse`, `bridges`, `install-sketchup`.
- **MCP server** (`src/mcp/server.js`): 85 tools, resources `selm://project/{current,summary,takeoff,gantt,cashflow,versions}`, `selm://recovery/status`, `selm://nano/info`; stdio + HTTP (:4570).
- **Agent runtime**: 85 tools, planner dengan intent baru (DWG/SKP/GLB/OBJ/STL/IFC/DAE/PNG, takeoff, gantt, cashflow, version, diff, recovery, preset, walkthrough, sync all, import), orchestrator paralel + verifier.
- **SELM-Nano**: model 109K params dilatih dari nol di CPU, grammar-constrained DSL generation dengan range numerik, output selalu dikompilasi + diverifikasi kernel deterministik.

---

## Quick start

```bash
cd deterministic
npm install                 # openskp, acad-ts, libredwg-web, resvg-js
npm test                    # 56 tests
npm run demo                # demo rumah 10×8 + verifikasi + export
npm run web                 # web UI http://127.0.0.1:4580 (demo design auto-load)
npm run web:empty           # web UI mulai kosong
npm run walkthrough         # generate walkthrough HTML first-person
npm run recovery:verify     # 17 checks recovery
npm run bench               # benchmark 752 High St
npm run bench:vector        # benchmark vektor PDF independen (butuh PDF 752 High St)
npm run validate:external   # validasi ezdxf/IfcOpenShell/trimesh/Pillow/glTF/LibreDWG
npm run eval:nano           # evaluasi held-out SELM-Nano
npm run export:all          # 20 file export ke dist/
npm run nano:train          # latih SELM-Nano (CPU, ~2 detik)
npm run nano:generate       # generate DSL tervalidasi
```

### Windows

```bat
cd deterministic
npm install
bin\selm.cmd web --port 4580
bin\selm.cmd recovery verify
bin\selm.cmd walkthrough --out out\walkthrough.html
bin\selm.cmd export dwg --demo --out out\demo.dwg
```

- `bin/selm.cmd` dan `bin/selm.ps1` tersedia; `bin/selm` untuk Linux/macOS.
- Semua path memakai `node:path` + `os.tmpdir()`; tidak ada hardcode `/tmp`.
- PNG render memakai `@resvg/resvg-js` (binary native Windows/Linux), fallback `rsvg-convert`.
- Ruby runtime opsional; tanpa Ruby, SketchUp recovery tetap berjalan penuh via Node engine.
- Jika AutoCAD terpasang dan berjalan (COM terdaftar), `autocadCom` memakai PowerShell COM; jika tidak, headless recovery.

---

## CLI examples

```bash
node src/cli.js walkthrough --out out/walkthrough.html
node src/cli.js export walkthrough.html --demo --out out/walkthrough.html
node src/cli.js export dwg --demo --out out/house.dwg
node src/cli.js export skp --demo --out out/house.skp
node src/cli.js export glb --demo --out out/house.glb
node src/cli.js export ifc --demo --out out/house.ifc
node src/cli.js export png --demo --out out/house.png
node src/cli.js import out/house.dwg --out out/imported.json
node src/cli.js takeoff --demo --csv --out out/takeoff.csv
node src/cli.js gantt --demo --out out/gantt.svg
node src/cli.js cashflow --demo --out out/cashflow.svg
node src/cli.js recovery status
node src/cli.js recovery verify
node src/cli.js autocad dwg --out out/acad.dwg
node src/cli.js autocad lisp --file script.lsp
node src/cli.js sketchup save --out out/model.skp
node src/cli.js sketchup screenshot --out out/model.png
node src/cli.js sketchup reverse
```

## Web API (ringkas)

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/state` | summary, report, schedule, takeoff, gantt, cashflow, versions, recovery, bridges, nano, tools |
| GET | `/api/takeoff`, `/api/takeoff.csv` | quantity takeoff |
| GET | `/api/gantt?svg=1`, `/api/cashflow?svg=1` | 4D/5D data + SVG |
| GET | `/api/versions` | daftar snapshot |
| POST | `/api/version/snapshot|diff|restore` | versioning |
| POST | `/api/diff` | diff vs version / design |
| POST | `/api/import` | import DXF/DWG/SKP/JSON/DSL (base64 atau raw + `?format=`) |
| POST | `/api/preset` | apply parametric preset |
| GET | `/api/export/{design.dwg,design.skp,glb,obj,stl,ifc,dae,png,design.dxf,design.selm,gantt.svg,cashflow.svg,takeoff.csv,schedule.csv,schedule.json,animation.html,walkthrough.html,plan.svg,axon.svg}` | export |
| GET/POST | `/api/recovery/status|start|stop|verify` | recovery engines + bridges |
| POST | `/api/sync/sketchup|sketchup/reverse|autocad|all` | sinkronisasi |
| POST | `/api/sketchup/{exec,save,screenshot,export}`, `/api/autocad/{exec,render,audit,lisp}` | aksi bridge |

## Struktur repo

```
deterministic/
├── src/
│   ├── recovery/autocad/     # DWG/DXF, command engine, LISP, COM, accoreconsole, render, bridge
│   ├── recovery/sketchup/    # model API, SKP, exporters, render, ops, bridge, ruby-runtime
│   ├── recovery/index.js     # recoveryStatus, start/stop bridges, verifyRecovery
│   ├── bridges/              # autocad.js, sketchup-client.js, sketchup/ (ekstensi Ruby asli)
│   ├── core/                 # design-graph, geometry, parametric, schedule, takeoff, gantt, diff, formats, render, dxf, dsl, verify, sunlight, walkthrough
│   ├── agent/                # runtime, tools (85), planner, orchestrator
│   ├── web/                  # server.js + public/ (index.html, app.js, styles.css)
│   ├── mcp/server.js         # MCP stdio + HTTP
│   ├── nano/                 # SELM-Nano model + tokenizer + grammar-constrained generator
│   └── cli.js
├── scripts/                  # bench-752.mjs, bench-752-vector.py, validate-external.mjs, validate_external.py, eval-nano.mjs, record-walkthrough.mjs, export-all.mjs, autocad-com.ps1
├── bin/                      # selm, selm.cmd, selm.ps1
├── benchmarks/               # 752-high-st-benchmark.{json,md}, 752-high-st-vector-benchmark.{json,md}, external-validation.{json,md}, nano-eval.{json,md}, walkthrough.{mp4,png}, 752-high-st-9-apartments-walkthrough.{html,mp4,png} + model DWG/SKP/GLB/IFC
├── models/selm-nano.json     # model terlatih (2.2 MB)
├── docs/                     # recovery-autocad.md, recovery-sketchup.md, architecture.md, roadmap.md
└── tests/                    # 50 tests (baseline + deterministic + walkthrough)
```

## Lisensi & dependensi

- Kode SELM: MIT (lihat `LICENSE`).
- `@node-projects/acad-ts` — MIT (DWG/DXF read/write).
- `openskp` — MIT (SKP VFF).
- `@resvg/resvg-js` — MPL-2.0 (PNG rasterizer native).
- `@mlightcad/libredwg-web` — GPL-3.0 (opsional, hanya untuk validasi DWG; tidak dipakai untuk menulis DWG).
- Drawing pack 752 High St: CC BY 4.0, Gardiner Architects / University of Melbourne, DOI `10.26188/22124504.v1` — hanya angka ground truth yang dikutip, file PDF tidak didistribusikan ulang.
