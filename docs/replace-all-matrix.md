# Matriks Replace-All Terukur — SELM vs Referensi

Dokumen ini memetakan **apa yang benar-benar sudah digantikan** oleh SELM (root JS + aplikasi Rust `deterministic/`) terhadap referensi nyata: 11 video, AutoCAD, SketchUp, SUAPP AI/ELF, benchmark 752 High St, dan model AI proprietary. Setiap status "tercapai" harus punya bukti terukur — test, benchmark, angka, file, atau verifikasi CDP — bukan klaim atau screenshot generatif.

> Prinsip dari video 10 (`IWrF7GBWXhI`, 10:32): **"Generated images are not evidence of anything you have built."** Karena itu bukti SELM selalu berupa angka/test/file yang bisa dibuka.

## 0. Ringkasan eksekutif

- **11 video referensi** ditonton ulang frame-by-frame: **1.354 frame**, **90 contact sheet** (1 frame / 4 detik, 4×4 berlabel timestamp). Semua 90 sheet diperiksa visual; temuan ada di `docs/research/videos.md`.
- **SELM JS (root)**: 110/110 test lulus; 5D Model workspace (KPI, 18 packages, 3D, Drawings 10 sheet, Programme, Cash flow, Cost plan, Basis, right panel, timeline, Save copy/Undo/Reset all); 10 construction sheets; benchmark 752 High St diperbarui (38 schedule rows, 9 entry doors, vector 637.54 m² / -0.243%); CDP 5D Model **0 console error**.
- **SELM-3 Rust (`deterministic/`)**: v1.17.0 di `origin/main` (rilis v1.17.0-deterministic: driver briefing video gap #5 + bid proposal/pitch deck gap #6 + Excel/ProjectLibre import gap #12 + flood/drainage gap #4 + stress test gap #3 + launcher manager + temporary works + arsip Linux `.tar.gz` + Windows `.zip` via workflow matrix); 6 crate, GUI 9 tab, path tracer PBR, walkthrough first-person, active CAD editing, PDF plot A4/A3/A2 + multi-page + elevasi ortografis + section (potongan), vector benchmark 637.54 m² (-0.243%), 38 window rows, 9 entry doors, 153.104 m² frame, 115.93 m² glazed, 19.44 m² entry doors.
- **Yang belum digantikan (jujur)**: landing page + upgrades, render critic per-room, first-person walkthrough di JS (Rust sudah), glTF/IFC/PDF/STEP/3MF export di JS, Blender bridge, Poly Haven texture library, Remotion-style data viz, brick-by-brick 18k piece model.
- **Model proprietary** (GPT-6.3 Astra, GPT-6.2 Astra, Claude Opus 5.6, Claude Fable 5.2, GPT-Ada) **tidak** direcovery/dicloning; tidak ada klaim ekuivalensi. Yang diukur hanya perilaku eksternal dari video/benchmark publik dan model lokal sendiri (SELM-Nano 109.219 params + Qwen2.5 lokal di Rust).

## 1. Metode & kebijakan bukti

1. **Video**: `yt-dlp` (2026.12.12) → `ffmpeg-static` 1 frame / 4 s, 480 px → contact sheet 4×4 berlabel timestamp. Semua 11 video, 1.354 frame, 90 sheet. File video/frame/sheet di scratch `C:/Users/lenovo/.capy/work/serious/`, tidak di-commit.
2. **Bukti SELM**: `npm test` (root, 40 test), benchmark `benchmarks/takeoff-752high.mjs`, verifikasi CDP (Edge headless, 1440×900), file ekspor yang bisa dibuka (DXF/SVG/JSON/CSV/HTML/PDF di Rust), dan test Rust di `deterministic/`.
3. **Status**: ✅ terverifikasi; ⚠️ sebagian; ❌ belum; 🔗 sudah ada di SELM-3 Rust (`deterministic/`).
4. **Model AI**: proprietary tidak direcovery, tidak diklaim setara. Hanya perilaku eksternal + benchmark publik + model lokal sendiri yang diukur.

## 2. Matriks 11 video (ringkas)

| # | Video | Fitur referensi utama | Replace SELM | Status | Bukti terukur |
| --- | --- | --- | --- | --- | --- |
| 1 | `FKwGpuHDdPs` — GPT-6.3 Astra 5D model (8:24) | KPI strip, 20 packages + main contractor, 3D toolbar, Gantt critical/baseline/float, cash flow + CSV, Drawings progress overlay, editable cost plan, Basis, comparison card | **5D Model workspace** (KPI, 18 packages + on-costs, 3D toolbar, Drawings 10 sheet + overlay, Programme critical/baseline/float/drag, Cash flow bulanan + tabel + CSV, Cost plan editable rates, Basis & risks, timeline, Save copy/Undo/Reset) + MEP/services geometry | ✅ | CDP: 5 KPI, 18 packages, 944×427 canvas, 38 Gantt rows, 4 critical, 38 baseline, drag 0→13 + undo, 10 sheet tabs, overlay 76% di hari 60, 0 console error; MEP: `selm.mep.auto` 4 run (HVAC/PLUMB/ELEC/FIRE), `tests/mep.test.js` 5/5 |
| 2 | `iyChTN9VE_E` — GPT-6.3 Astra takeoff (5:30) | 9 apartments, 639 m², 38 windows, per-apartment GIFA/window count/widths, confidence, assumptions, flag human review | **Benchmark 752 High St** + takeoff deterministik + confidence/flags | ✅ | 9 apartments 639.1 m²; 38 schedule rows; 9 entry doors; frame 153.104 m²; glazed 115.93 m²; SELM 639.094 m² (-0.001%); vector 637.54 m² (-0.243%) |
| 3 | `us2fvguylAU` — Nano Banana 3 (9:53) | Per-object edit (tap/doodle/prompt), hex color/font, multi-turn consistency, transparent background, layers/SVG, Blueprint Editor | Inspector per elemen (material/hex, fase, parameter), isolate, layer toggle/preset, material palette deterministik, SVG/PNG | ⚠️ | JS: inspector + isolate + layer + SVG; **gap**: tidak ada image generation/edit gambar generatif (by design no-slop), tidak ada font control, transparent background export |
| 4 | `qxqAyk6N9sk` — GPT-6.3 Astra walkable 3D (11:11) | 2D → Blender → browser walkthrough, critic loop per-room (scores + "what looks fake"), Poly Haven materials, landing page, upgrades | 3D orbit + picking + lighting; SELM-3 Rust walkthrough + rooms/doors/minimap; 752 benchmark | ⚠️ | JS: 3D canvas 84/84 solids, 545 faces, click select; Rust: walkthrough native + exposure critic; **gap**: render critic per-room, Poly Haven textures, landing page, upgrade pricing, JS first-person walk |
| 5 | `VVOZEPtdns0` — Claude 3D Builds (10:13) | Text/photo → 3D, kit of parts, cut list CSV, stress test (load/deflection/safety factor/buckling), STEP/STL/3MF, change tracking, share | Parametric generators + DSL + BOM/cut list CSV + verifier + critic loop verify→repair→verify | ⚠️ | JS: BOM/cut list CSV, 8 assets + builders, verifier, critic loop, **stress test** (`src/core/stress.js`, `selm.stress.analyze`/`report`, `/api/stress` + CSV, tombol Stress test, `tests/stress.test.js` 5/5; σ 22,5 MPa / SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77), share link; Rust: GLB/OBJ/STL/IFC4/DAE/PNG; **gap**: STEP/3MF, change tracking panel, photo→3D generative |
| 6 | `zla9__3BcaQ` — Claude Opus 5.6 4 use cases (9:39) | Photo → brick-by-brick 18,798 pieces, 10 sheets, driver briefing video, flood simulation, 5D cost-loaded programme, earned value | 10 construction sheets; 5D Model; 752 benchmark; verifier | ⚠️ | JS: 10 sheets (A-001/A-101/A-102/A-103/A-201/A-202/A-301/A-302/A-401/A-402), Agree/Clear sheet review (badge tab + ringkasan + CSV), 5D Model, **flood/drainage** (`src/core/flood.js`, `selm.flood.analyze`/`report`, `/api/flood` + summary + CSV, kartu Basis, `tests/flood.test.js` 5/5; weightedC 0,478 / runoff 8,6 m³ / peak 2,389 L/s / storage 1,4 m³ @2 L/s); **gap**: brick-by-brick 18k solids |
| 7 | `RKnvXouBrrw` — 5D cost model tutorial (12:29) | 5-step workflow (align baseline → load cost → build 5D → track baseline → share), clickable components, 20 packages + prelims/overheads/risk, baseline/current, share artifact, Excel/ProjectLibre, 10 sheets | **5D Model workspace** + schedule override + 10 sheets + Save copy/Undo/Reset + MEP services + share snapshot read-only | ⚠️ | JS: 6-tab workspace, click element → schedule/cost/spent, packages, Gantt critical/baseline/float/drag, cash flow, cost plan (Package/NRM1), MEP services (`selm.mep.auto` → package hvac/publichealth/electrical/fire > 0, NRM1 group 5 > 0), share link lokal (`POST /api/share` → `/s/<id>` read-only + JSON/CSV + delete, `--host 0.0.0.0` untuk LAN), 10 sheets, basis/risks, **Excel/ProjectLibre/MS Project import** (`src/core/schedule-import.js`, `POST /api/schedule/import` + template, panel Import programme, `tests/schedule-import.test.js` 5/5); **gap**: glTF/IFC/PDF di JS (Rust punya PDF/GLB/IFC4/OBJ/STL/DAE), Blender bridge |
| 8 | `i3BVK_LaWJc` — Claude Fable 5.2 walkable apartment (8:58) | 2D → walkthrough, critic loop rounds 0–3 (32 renders, VERDICT NO + problems), landing page (The building/Apartment 1/Materials/Upgrades/Step inside), upgrades pricing, 4 hours / 2 runs on one PC | 752 benchmark (Apartment 1 79.3 m²), 10 sheets, 5D Model; Rust walkthrough | ⚠️ | JS: 752 Apartment 1 79.3 m², 10 sheets; Rust: walkthrough + rooms/doors/minimap; **gap**: render critic per-room, landing page, upgrade pricing + choices carry into tour, JS first-person walk |
| 9 | `T7DA5wbz08w` — Remotion data viz (1:37) | Video data viz murni kode (Remotion), data publik (PLATEAU/GSI/e-Stat/OSM), narasi Gemini | AIA animation HTML + Gantt/cash flow SVG + data deterministik | ⚠️ | JS: `selm.animate.generate` HTML + SVG charts; **gap**: Remotion-style timeline/data-driven video generator dengan data publik. Spesifikasi siap: [`data-viz.md`](data-viz.md) — `src/core/data-viz.js` (`VIZ_DEFAULTS` FPS 30 / SCENE_SECONDS 4 / WIDTH 1280 / HEIGHT 720 / MARGIN 64 / SAMPLE_DAYS 10, `VIZ_SCENES` 3 scene = 360 frame, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz di tab Basis, `tests/data-viz.test.js` 5 tes (root 110 → 115/115); jujur: SVG per frame + pemutar JS di browser, tanpa MP4/encoding, tanpa TTS, tanpa data publik eksternal — implementasi oleh SELM-3 |
| 10 | `IWrF7GBWXhI` — GPT-6.2 Astra vs Fable 5.2 (11:40) | 4 tes: 5D cost model, driver briefing video, interactive bid proposal, pitch deck; scorecard 8/8 vs 8/8; build time 61 vs 128 min; "Generated images are not evidence" | **5D Model workspace** (6 tab: 3D model/Drawings/Programme/Cash flow/Cost plan/Basis), KPI, packages, Gantt, cash flow, cost plan, basis | ⚠️ | JS: 6-tab workspace, KPI, 18 packages, 38 Gantt rows, cash flow, cost plan, 10 sheets, basis, **bid proposal + pitch deck** (`src/core/bid.js`, 10 slide HTML mandiri + toggle opsi, `/api/bid` + `/api/export/bid.html` + `/api/bid/option`, kartu Basis, `tests/bid.test.js` 5/5; bidPrice 65.191.513 / perM2 814.894; **driver briefing video** (`src/core/driver-briefing.js`, 8 scene × 5 dtk + gate pass + HTML/SRT, `tests/driver-briefing.test.js` 5/5)); **gap**: side-by-side comparison, scorecard |
| 11 | `qNoQXF2dKBs` — Great Rhombicosidodecahedron (0:41) | Objek geometri nyata (Palm Springs Art Museum), Archimedean solid, non-generative | Kernel solid eksak + generator polyhedron Archimedean terverifikasi | ✅ | JS: `src/core/polyhedron.js` + tool `selm.polyhedron.generate`; great rhombicosidodecahedron 120 vertex / 180 edge / 62 face (12 decagon + 20 hexagon + 30 square), edge 1000, circumradius 3802.3945, volume 206.8034×10⁹ mm³, Euler 2, terverifikasi [`great-rhombicosidodecahedron.md`](great-rhombicosidodecahedron.md) |

## 3. Matriks fitur 5D Model (video 1/7/10 vs SELM JS)

| Fitur referensi | SELM JS | Status | Bukti terukur |
| --- | --- | --- | --- |
| KPI strip: project cost, cost/m², completion, time impact, planned to date | `#m5-kpis` 5 kartu; project cost = base + on-costs 19%; cost/m² = project cost / GIFA; completion = endDate; time impact = (duration - baseline)/7; planned to date = visible scope spent | ✅ | CDP: `Rp 103.5 jt`, `Rp 1.3 jt`, `2026-05-05`, `0.0 wks`, `Rp 87.0 jt` (80 m², 120 hari) |
| 18 subcontract packages + All/None/MEP/Solo | `PACKAGES` 18; checkbox, Solo, All/None/MEP; package visibility filters 3D/plan and visible scope | ✅ | CDP: 18 rows, `18/18`; toggle roofing → `17/18`, planned to date `Rp 87.0 jt` → `Rp 73.8 jt` |
| Main contractor prelims/overheads/risk | On-costs scenario 10% / 5% / 4% (editable di Cost plan); tidak mengubah base schedule | ✅ | CDP: `On-costs (19%) Rp 16.5 jt`, project cost `Rp 103.5 jt` |
| 3D model dengan clickable components | `#view5d` canvas; orbit/zoom/click; selected element panel | ✅ | CDP: canvas 944×427, HUD `84/84 solids built · 545 faces`; click Gantt → selected `Floor living`, `Groundworks · concrete`, schedule Hari 0–7, cost Rp 6.1 jt, spent 100%, remaining Rp 0 |
| 3D toolbar: levels, services, x-ray, explode, top, street, home, expand, context, live, day/night | `#m5-level`, `#m5-services`, `#m5-xray`, `#m5-explode`, `#m5-top`, `#m5-street`, `#m5-home`, `#m5-expand`, `#m5-context`, `#m5-live`, `#m5-daynight` | ✅ | CDP: context/live active, day/night `Night`, HUD updates; context boxes + night sky terlihat di screenshot |
| Drawings 10 sheet + progress overlay | `SHEETS` 10; `#m5-sheet-tabs`, `#m5-sheet-host`, `#m5-sheet-overlay`; overlay `--p` + `--live` | ✅ | CDP: 10 tabs; sheet 574×369 di host 922×385; hari 60 overlay `76%`, live `12%`, 4 in progress; title `Ground floor (A-101), progress at 2026-03-06` |
| Programme: ID/Activity/Days/Start/Finish/Float, critical path, baseline, drag | `#m5-gantt` 38 rows; critical = float 0; baseline bars; drag bar → `/api/schedule/update`; undo | ✅ | CDP: 38 rows, 4 critical, 38 baseline; drag first bar start 0→13, undo count `(1)`, undo → 0 |
| Cash flow: monthly bars + cumulative line + table + CSV | `#m5-cashflow-chart` SVG; `#m5-cashflow-table`; link `/api/export/cashflow.csv` | ✅ | CDP: SVG ada, 7 baris tabel (5 bulan + head + total), meta `Rp 87.0 jt / Rp 87.0 jt · 100%` |
| Cost plan: packages + editable rates + on-costs | `#m5-costplan-packages` 18; `#m5-costplan-rates` 11 input; `#m5-oncosts` 3 input; total | ✅ | CDP: 19 baris (18+head), 11 rates, 3 on-costs; edit brick ×2 → project cost `Rp 103.5 jt` → `Rp 140.3 jt`; undo → `Rp 103.5 jt` |
| Basis & assumptions + risks + flags | `#m5-basis-assumptions` 10 item; `RISKS` 4 + expected value; takeoff flags | ✅ | CDP: 10 assumptions, 4 risks (+head), 0 flags, meta `0 flags · 4 risks` |
| Right panel: planned progress, monthly spend, in progress, selected element | `#m5-progress-pct`, `#m5-spend` SVG, `#m5-inprogress-list`, `#m5-selected` | ✅ | CDP: 100% at day 120; 4 in progress at day 60; selected element rows schedule/cost/spent/remaining |
| Bottom timeline: play, date, -7d, +7d, speed, full view | `#m5-timeline`, `[data-play]`, `[data-day-slider]`, `#m5-minus7`, `#m5-plus7`, `#m5-speed`, `#m5-full` | ✅ | CDP: day 120 → 113 → 120; full view 120 |
| Save copy / Undo / Reset all | `#m5-save-copy` JSON download; `#m5-undo` stack 50; `#m5-reset-all` two-click confirm → reset + default parametric | ✅ | CDP: undo count `(1)`, undo restores; Save copy code path; Reset all two-click |
| Baseline/current toggle | Toggle **Current / Baseline** di Programme + **Capture baseline** / **Reset baseline**: mode Baseline menampilkan bar baseline warna fase + ghost jadwal aktif (dashed), kolom tanggal baseline, drag terkunci; cash flow ikut mode baseline; summary Completion & Total cost baseline→current (Δ hari/wks, Δ Rp, ±%) | ✅ | `src/core/baseline.js` (`baselineDiff`, `baselineCashFlow`); API `POST /api/baseline`, `POST /api/baseline/reset`, `baseline` di `/api/state`; `runtime.captureBaseline()`; tombol `data-m5-bmode="current|baseline"` + `#m5-baseline-capture/reset`; `tests/baseline.test.js` 4/4 |
| Share link / multi-user | Share snapshot read-only lokal: `POST /api/share` → id 10 char, `/s/<id>` HTML mandiri (KPI, NRM1 0–13, EVM, review 10 sheet, plan SVG), `/api/share/<id>` JSON + `design.json` + `schedule.csv`, `GET /api/shares`, `DELETE /api/share/<id>`; tombol Share + daftar share di UI; `selm web --host 0.0.0.0` untuk LAN | ✅ | [`share-link.md`](share-link.md): `src/core/share.js` (`SHARE_ID_RE`, `buildShareSnapshot`, `shareIdFor`, `shareSummary`, `renderShareHTML`, `shareToCSV`), `tests/share.test.js` 3/3; tanpa auth/hosting — snapshot lokal, jangan expose ke internet |
| NRM1 elemental cost plan | Cost plan 18 packages + toggle **NRM1** 0–13 (14 group element, on-cost 9/10/13), API `GET /api/nrm1`, CSV `/api/export/nrm1.csv` | ✅ | `src/core/nrm1.js` (`NRM1_GROUPS`, `NRM1_BY_PACKAGE`, `packageIdForElement`, `buildNRM1CostPlan`, `nrm1ToCSV`); invariant `sum(rows 0–8) = baseCost`, `sum(rows 9,10,13) = onCosts.amount`, `projectCost = base + on-costs`; `tests/nrm1.test.js` 4/4; UI toggle Package/NRM1 di tab Cost plan; 18/18 package terpetakan tepat sekali |
| Excel/ProjectLibre import | CSV/JSON export; belum ada import Excel/ProjectLibre | ✅ | **1.15.0**: `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides`, `externalActivities`, `scheduleTemplateCSV`), tool `selm.schedule.import`/`selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme di tab Programme, `tests/schedule-import.test.js` 5/5; contoh 3 task → 0–5 / 5–20 / 20–40 (total 90 jt) |
| glTF/IFC/PDF/STEP/3MF export di JS | JS: DXF/SVG/JSON/CSV/HTML; Rust: PDF/GLB/IFC4/OBJ/STL/DAE/PNG | ⚠️ | Cross-link Rust; gap di JS |
| MEP/services geometry | Generator duct/pipe/conduit + `autoMepLayout` (4 run: HVAC, plumbing, electrical, fire), tool `selm.mep.add`/`selm.mep.auto`, layer `M-*`, takeoff `mep*`, package/NRM1 Services, toggle Services 5D Model menampilkan elemen `type: mep` | ✅ | [`mep-services.md`](mep-services.md): `src/core/mep.js` (`mepLayers`, `ductRun`, `pipeRun`, `conduitRun`, `autoMepLayout`), `tests/mep.test.js` 5/5; `selm.mep.auto` → 4 elemen MEP, takeoff `mepCount` 4, NRM1 group 5 > 0, `verifyDesign` ok |
| Temporary works (scaffolding, crane, site cabins, hoarding) | Scaffold/crane/cabin/hoarding blockout + `autoTempLayout` (hoarding, crane, store+toilet, 2 scaffold run), tool `selm.temp.add`/`selm.temp.auto`, layer `T-*`, takeoff `temp*`, package `site` (NRM1 group 0), phase `sitework`, API `/api/temp-works` + CSV, baris Site logistics di Basis | ✅ | [`temporary-works.md`](temporary-works.md): `src/core/temporary-works.js` (`tempLayers`, `scaffoldRun`, `crane`, `siteCabin`, `hoardingRun`, `autoTempLayout`), `tests/temporary-works.test.js` 5/5; live `selm.temp.auto` → 6 elemen, 71,932 m³, cost Rp 2.127.494.100 (NRM1 group 0), verify ok |
| Click element → drawing ref / cost plan ref | Panel elemen (inspector + Selected 5D) menampilkan chip **Drawing ref** (A-101/A-402/A-401/A-102/A-103/A-202/A-001) dan **Cost plan ref** (`package · NRM1 code name`); klik chip membuka sheet di tab Drawings / baris NRM1 di Cost plan | ✅ | `src/core/element-refs.js` (`drawingRefsForElement`, `costPlanRefForElement`, `elementRefs`, `SHEET_LABELS`); API `GET /api/element/refs?id=` (200/404); handler `data-open-sheet` + `data-open-costplan`; `tests/element-refs.test.js` 3/3; tanpa klaim sheet lantai ganda |
| Earned value PV/EV/AC | BAC/PV/EV/AC/SV/CV/SPI/CPI/EAC/ETC/VAC/TCPI di client + API; 2 kartu KPI (EV, SPI/CPI) + panel EVM + baris PV/EV/AC elemen | ✅ | `src/core/earned-value.js` (`plannedFraction`, `buildEarnedValue`, `earnedValueSeries`, `earnedValueToCSV`); API `GET /api/earned-value?day=N` + `/api/export/earned-value.csv`; override `progress`/`actualCost` via `POST /api/element/update`; `tests/earned-value.test.js` 5/5; catatan kejujuran CPI=1 by construction tampil di panel EVM + Basis |

## 4. Matriks takeoff & benchmark 752 High St

| Metrik | Drawing pack | SELM JS / Rust | Delta | Error | Bukti |
| --- | ---: | ---: | ---: | ---: | --- |
| Apartments | 9 | 9 | 0 | 0% | `benchmarks/data/752high.json` |
| Apartment floor area (m²) | 639.1 | 639.094 | -0.006 | -0.001% | `deterministic/benchmarks/752-high-st-benchmark.md` |
| Deck area (m²) | 70.7 | 70.7 | 0 | 0.000% | idem |
| Windows — schedule rows A.501/A.502 | 38 | 38 | 0 | 0% | `deterministic/benchmarks/752-high-st-vector-benchmark.md` |
| Windows — plan tags A.103 | 34 (32 unique IDs) | 38 schedule rows | 4 | schedule vs plan tags | `benchmarks/data/752high.json`; 4 tag denah tidak lengkap, schedule = ground truth |
| Window frame area (m²) | 153.104 | 153.104 | 0 | 0% | idem |
| Window glazed area (m²) | 115.93 | 115.93 | 0 | 0% | idem |
| Entry doors A.503 | 9 | 9 | 0 | 0% | 900×2400 mm, 19.44 m² |
| Entry door area (m²) | 19.44 | 19.44 | 0 | 0% | idem |
| Vector extraction total (m²) | 639.1 printed | 637.54 vector | -1.56 | -0.243% | independent PyMuPDF + Shapely, no SELM model data |
| Vector max per-apartment error | — | — | — | 0.47% | idem |
| Vector mean abs error | — | — | — | 0.37% | idem |
| Vector deck total (m²) | 70.7 printed | 70.80 vector | +0.10 | +0.14% | idem |
| Reference GPT-6.3 Astra average miss | — | 0.13% per apartment | — | — | video 2; SELM **tidak** mengklaim angka ini; yang diukur adalah error terhadap luas cetak + vector extraction |

**Catatan jujur**: benchmark JS mengukur data text layer PDF (luas cetak, tag jendela) dan memverifikasi aritmetika takeoff SELM. Cross-check vektor penuh (637.54 m², -0.243%) dan 38 baris schedule + 9 entry door ada di `deterministic/benchmarks/752-high-st-vector-benchmark.md` (PyMuPDF + Shapely). Jangan menganggap benchmark JS sebagai ekstraksi vektor penuh.

## 5. Matriks AutoCAD & SketchUp (cross-link SELM-3 Rust)

| Kemampuan | Status SELM Rust v1.17.0 | Bukti / catatan |
| --- | --- | --- |
| DXF R2000 (AC1015) tulis | ✅ | Writer lengkap; ezdxf strict audit 0 error / 0 fix (demo 827 entitas, 752 1188 entitas) |
| DXF baca / round-trip | ✅ | Parser section-aware; round-trip exact 38/38 elemen; import LibreDWG `example_2000.dxf` 21 entitas |
| DWG baca/tulis | ⚠️ via bridge | `selm-rs export --format dwg` / `import file.dwg` via `scripts/rs-bridge.mjs`; LibreDWG `dwgread` SUCCESS |
| Layer, warna, visibility | ✅ | Panel Layers; filter 2D/3D/walkthrough; tabel LAYER DXF |
| Blok / INSERT | ⚠️ sebagian | BLOCK_RECORD + *Model_Space/*Paper_Space; definisi blok/INSERT umum belum |
| Teks / label | ✅ | TEXT DXF + label 2D/3D + Inspector |
| Dimensi (DIMENSION) | ✅ | 2 dimensi linear per floor; demo 10, 752 36 DIMENSION; ezdxf audit 0/0 |
| Hatch / pattern | ✅ | HATCH solid-fill; demo 6, 752 27 HATCH |
| 3D solids / ACIS | ⚠️ sebagian | 3DFACE diekspor; ACIS SAT tidak |
| Layout / paperspace / plot | ❌ | Hanya model space; Rust 1.7.0–1.9.0 punya PDF plot A4/A3/A2 + multi-page + elevasi, bukan layout AutoCAD |
| AutoLISP / ARX / script | ❌ | Tidak ada runtime LISP di Rust; JS punya subset LISP di recovery AutoCAD |
| Xref / external reference | ❌ | — |
| Tabel / MLeader / MTEXT | ⚠️ sebagian | MTEXT ✅; TABLE/MLEADER belum |
| Presisi aktif (mm, deterministik) | ✅ | mm f64, `float_roundtrip`, hash SHA-256, verifier, OSNAP, measure, undo/redo 64, **1.6.0** multi-select/drag vertex/property edit |
| Cross-platform Linux + Windows | ✅ | Rust + eframe; build release Linux teruji; Windows MSVC tanpa perubahan kode |
| SKP baca/tulis | ⚠️ via bridge | `selm-rs export --format skp` / `import file.skp`; demo SKP 57.950 byte, re-import 38 elemen |
| 3D orbit / viewport | ✅ | Tab 3D Model: orbit, pan, zoom, fit, painter's algorithm, shading, ground, grid, compass, label 3D |
| Walkthrough first-person | ✅ | Tab Walkthrough: WASD, mouse look, collision, pintu berengsel, auto-tour, minimap, HUD, crosshair; 2 video native |
| Komponen / grup | ⚠️ sebagian | Elemen = unit logis dengan solids; belum ada definisi komponen reusable/instance |
| Material & warna | ✅ | 11 material default + custom, opacity, campuran interior plaster |
| Aset parametrik | ✅ | 8 aset + dinding/atap/tangga/kolom/balok/pintu/jendela/jalan |
| Scene / halaman | ❌ | Belum ada scene/saved camera di Rust |
| Ruby API / ekstensi | ❌ (di Rust) | Ruby runtime ada di engine JS recovery SketchUp; tidak di Rust |
| Layout / LayOut 2D | ❌ | — |
| Render / ekspor gambar | ✅ | SVG plan/axon + PNG 1600×1000 via resvg; GLB/OBJ/STL/IFC4/DAE; path tracer PBR; env map equirect; sky sunset; turntable 24 frame → MP4; **1.7.0–1.9.0** PDF plot A4/A3/A2 + multi-page + elevasi ortografis |
| Shadow / sunlight | ✅ | NOAA diport ke Rust; soft shadow 1°; sky NEE/env-map NEE; sunset; `--hour` + slider GUI |
| Cross-platform | ✅ | Sama dengan AutoCAD |
| Satu aplikasi, satu model | ✅ | `selm-gui` 9 tab berbagi satu `Design` graph (2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export) |
| Menu terpadu | ✅ | File/Edit/View/Tools/Help + tab bar + status bar + shortcut `1`–`9`, `Ctrl+S`, `Ctrl+Z/Y`, `Ctrl+D`, `Del`, panah |
| Interop AutoCAD ↔ SketchUp | ✅ | DWG/SKP via bridge; DXF round-trip exact; GLB/IFC4/DAE/OBJ/STL/SVG/PNG/PDF |
| Modularitas | ✅ | 6 crate Rust (core/formats/nano/render/cli/gui) + bridge Node; modul GUI `theme/state/scene/view2d/view3d/walkthrough/panels` |
| Ringan | ✅ | `selm-rs` ~5 MB, `selm-gui` ~11 MB; tanpa GPU/cloud/API key; walkthrough 30 fps di Xvfb software; render CPU 4 thread |
| Takeoff & biaya | ✅ | 752: beton 104.612 m³, bata 62.044, bekisting 1.189,555 m², rebar 10.461,2 kg, cat 2.142,619 m², biaya Rp 678.898.347 |
| Nano AI lokal | ✅ | 109.219 params, generate DSL, apply, eval held-out; paritas bit-identik dengan JS |

Bukti lengkap: `deterministic/docs/replacement-matrix.md`, `deterministic/benchmarks/rust/rust-validation.md`, `deterministic/benchmarks/rust/plot-752-a3.pdf`, `plot-752-a4.pdf`, `deterministic/docs/rust-app.md`.

## 6. Matriks SUAPP AI + SUAPP ELF

| Modul SUAPP | Padanan SELM | Status JS | Status Rust | Bukti |
| --- | --- | --- | --- | --- |
| AIR (AI render) | `selm.render.svg` plan/axon; Rust resvg + path tracer | ✅ | ✅ | `tests/control.test.js`, `deterministic/benchmarks/rust/rust-validation.md` |
| AIC (concept) | `selm.concept.generate` 5 palet + axon | ✅ | ⚠️ JS only | `tests/agent.test.js` |
| AIA (animasi kamera) | `selm.animate.generate` HTML5 canvas; Rust walkthrough video | ✅ | ✅ | `tests/agent.test.js`, `benchmarks/rust/rust-walkthrough-*.mp4` |
| AIM (text→3D, part) | 8 aset parametrik + builder | ✅ | ✅ | `tests/core.test.js` |
| AIT (asisten desain) | `selm.agent.run` planner ID/EN, 45 tool, DAG, critic | ✅ | ⚠️ JS only | `tests/agent.test.js` |
| AIF (canvas gabungan) | Web UI 7 tab (Canvas/3D/4D-5D/5D Model/Agent/Nano/Files); Rust GUI 9 tab | ✅ | ✅ | CDP 5D Model 0 error; `deterministic/docs/rust-app.md` |
| Road Elf | `selm.road.add` | ✅ | ✅ | `tests/core.test.js` |
| Sunlight Elf | `selm.sunlight.analyze` NOAA + ray-cast AABB; Rust data + shadow + path tracer | ✅ | ✅ | `tests/sunlight.test.js` |
| Material Elf | `selm.material.apply/list` 11 material + custom | ✅ | ✅ | `tests/core.test.js` |
| CleanUp Elf | `selm.cleanup.run` + critic loop | ✅ | ⚠️ JS | `tests/core.test.js` |
| MakeFace Elf | `selm.makefaces.run` + Ruby `make_faces` | ✅ | ⚠️ JS | `tests/core.test.js` |
| Selection Elf | `selm.select.query` + isolate; Rust 1.6.0 multi-select/drag/property edit | ✅ | ✅ | `tests/control.test.js`; `deterministic/docs/replacement-matrix.md` |
| AIFlow Elf | `selm.nano.generate`, `selm.aiflow.generate` | ✅ | ✅ | `tests/nano.test.js` |
| HouseLayout Elf | `selm.house.layout` + `selm.parametric.update` | ✅ | ✅ | `tests/control.test.js` |

## 7. Matriks model AI (jujur)

| Model | Ukuran / status | Diukur? | Bukti / catatan |
| --- | --- | --- | --- |
| **SELM-Nano** (milik sendiri) | 109.219 params, 2,2 MB JSON, vocab 67, context 24, emb 32, hidden 128 | ✅ | Held-out NLL 0.8694 / ppl 2.386 / top-1 82,27% / top-5 94,17% (bigram 5.132, unigram 30.927); grammar-masked 58/58 valid; `generateDSL` 30/30 valid, 0 fallback, 27 unik, compile+verify 0 error; raw unguarded 0/10 |
| Qwen2.5 0.5B/1.5B (open, lokal) | ONNX q4 CPU di instabox | ✅ | Perbandingan nyata task DSL yang sama; `deterministic/benchmarks/rust/llm-comparison.{json,md}` (SELM-3 1.5.0) |
| GPT-6.3 Astra (OpenAI) | proprietary, tidak diketahui | ❌ tidak direcovery | Video 1: 5D model £5.72m, 18 Feb 2028, 14 min; video 2: 0.13% average miss takeoff; video 4: cost per task $8 vs Fable $33. Tidak ada klaim setara. |
| GPT-6.2 Astra (OpenAI) | proprietary, tidak diketahui | ❌ tidak direcovery | Video 10: scorecard 8/8 vs 8/8; total build time 61 vs 128 min; klaim 20x lebih murah / 5% cost per task; Coding Agent Index flat; SWE-Atlas-AA drop; Pareto frontier cost per task. Tidak ada klaim setara. |
| Claude Opus 5.6 (Anthropic) | proprietary, tidak diketahui | ❌ tidak direcovery | Video 6: 18.798 pieces vs 1.686; 24 vs 36 min; 10 sheets; 4 use cases; known drawing issues 36% vs 19%. Tidak ada klaim setara. |
| Claude Fable 5.2 (Anthropic) | proprietary, tidak diketahui | ❌ tidak direcovery | Video 8: 4 hours / 2 runs on one PC; 32 renders; critic rounds 0–3; video 10: 4/4 tasks, 8/8 scorecard, 128 min total. Tidak ada klaim setara. |
| GPT-Ada (OpenAI internal, Voyager) | tidak tersedia publik | ❌ tidak direcovery | `openai.com/index/voyager`; model internal, bukan API publik. Tidak ada klaim setara. |

**Kebijakan**: tidak ada ekstraksi bobot, cloning, atau bypass lisensi. Model proprietary tidak dapat direproduksi persis dari luar; klaim "setara" tidak dibuat tanpa benchmark head-to-head yang sah. Yang bisa diukur hanya perilaku eksternal (video/benchmark publik) dan model open yang benar-benar berjalan lokal.

## 8. Bukti terukur SELM JS (root)

- **Test**: `npm test` → **110/110 lulus** (agent, benchmark, control, core, dsl, dxf, model5d, nano, sunlight, takeoff, web + nrm1 4 + earned-value 5 + baseline 4 + element-refs 3 + sheet-review 4 + polyhedron 4 + mep 5 + share 3 + temporary-works 5 + launcher 8 + stress 5 + flood 5 + schedule-import 5 + bid 5 + driver-briefing 5).
- **5D Model CDP** (Edge headless 1440×900, 0 console error):
  - KPI: `Rp 103.5 jt`, `Rp 1.3 jt`, `2026-05-05`, `0.0 wks`, `Rp 87.0 jt` (80 m², 120 hari).
  - Packages: 18/18; toggle roofing → 17/18, planned to date `Rp 87.0 jt` → `Rp 73.8 jt`.
  - 3D: canvas 944×427, HUD `84/84 solids built · 545 faces`; click Gantt → selected `Floor living`, `Groundworks · concrete`, schedule Hari 0–7, cost Rp 6.1 jt, spent 100%, remaining Rp 0.
  - Drawings: 10 tabs; sheet 574×369 di host 922×385; hari 60 overlay `76%`, live `12%`, 4 in progress.
  - Programme: 38 rows, 4 critical, 38 baseline; drag first bar start 0→13, undo `(1)` → 0.
  - Cash flow: SVG + 7 baris tabel; meta `Rp 87.0 jt / Rp 87.0 jt · 100%`.
  - Cost plan: 19 baris (18+head), 11 rates, 3 on-costs; edit brick ×2 → project cost `Rp 103.5 jt` → `Rp 140.3 jt`; undo → `Rp 103.5 jt`.
  - Basis: 10 assumptions, 4 risks (+head), 0 flags.
  - Timeline: day 120 → 113 → 120.
- **Benchmark 752 High St**: 9 apartments, 639.1 m², 38 schedule rows, 9 entry doors, frame 153.104 m², glazed 115.93 m², entry door 19.44 m², vector 637.54 m² (-0.243%), SELM 639.094 m² (-0.001%).
- **10 construction sheets**: A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402.
- **Schedule override**: `selm.schedule.update` + `/api/schedule/update`; override persists across rebuilds; cash flow berubah; test `tests/model5d.test.js`.
- **CLI**: `npm run web` membangun default parametric design saat start (bisa `--empty`); `npm run demo`, `npm run mcp`, `node src/cli.js bridges`.
- **File bukti**: `benchmarks/data/752high.json`, `benchmarks/report-752high.md`, `tests/model5d.test.js`, `tests/benchmark.test.js`, `tests/takeoff.test.js`, `src/web/public/{index.html,app.js,styles.css}`, `src/core/sheets.js`, `src/agent/runtime.js`, `src/agent/tools.js`, `src/web/server.js`.

## 9. Bukti terukur SELM-3 Rust (`deterministic/`)

- **Versi**: v1.17.0 di `origin/main`, 6 crate (`selm-cli`/binary `selm-rs`, `selm-core`, `selm-formats`, `selm-gui`, `selm-nano`, `selm-render`).
- **Test (validasi 2026-12-29)**: `deterministic/npm test` 56/56 pass (butuh `npm install` di `deterministic/`), `cargo test --workspace` 17/17 pass; benchmark takeoff 639.1 m² (error 0%), vector 637.54 m² (-0.243%), 9 entry doors.
- **GUI**: 9 tab (2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export); menu File/Edit/View/Tools/Help; shortcut `1`–`9`, `Ctrl+S`, `Ctrl+Z/Y`, `Ctrl+D`, `Del`, panah.
- **Render**: path tracer PBR CPU; env map equirect; sky sunset; soft shadow 1°; turntable 24 frame → MP4; **1.7.0** PDF plot A4/A3/A2 + title block + scale bar; **1.8.0** multi-page PDF (plan + isometric axonometric); **1.9.0** elevasi ortografis (front/right/back/left) dengan garis tanah, dimensi, scale bar; **1.10.0** section (potongan) PDF dengan auto cut plane + hatch + perbaikan orientasi vertikal.
- **Walkthrough**: WASD, mouse look, collision, pintu berengsel, auto-tour, minimap, HUD, crosshair; 2 video native.
- **CAD**: DXF R2000/R12, round-trip exact 38/38, ezdxf audit 0/0; DWG/SKP via bridge; active CAD editing 1.6.0 (multi-select, drag vertex, property edit dialog).
- **Benchmark**: 752 High St 9 apartments 639.094 m² (-0.001%), 38 window rows, 9 entry doors, frame 153.104 m², glazed 115.93 m², entry door 19.44 m²; independent vector 637.54 m² (-0.243%), max 0.47%, mean abs 0.37%, deck 70.80 m².
- **Nano**: 109.219 params, bit-identik JS; held-out NLL 0.8694 / ppl 2.386 / top-1 82,27% / top-5 94,17%; grammar-masked 58/58; generateDSL 30/30.
- **Local LLM comparison**: Qwen2.5 0.5B/1.5B ONNX q4 CPU; `deterministic/benchmarks/rust/llm-comparison.{json,md}`.
- **File bukti**: `deterministic/docs/replacement-matrix.md`, `deterministic/docs/roadmap.md`, `deterministic/docs/rust-app.md`, `deterministic/benchmarks/752-high-st-benchmark.md`, `deterministic/benchmarks/752-high-st-vector-benchmark.md`, `deterministic/benchmarks/rust/rust-validation.md`, `deterministic/benchmarks/rust/plot-752-a3.pdf`, `plot-752-a4.pdf`, `plot-752-a3-set.pdf`.

## 10. Gap jujur & roadmap

| # | Gap | Dampak | Status | Rencana |
| --- | --- | --- | --- | --- |
| 1 | MEP/services geometry (`type: mep`, layer `M-*`) | Toggle Services ada tapi kosong; package MEP 0 | ✅ | [`mep-services.md`](mep-services.md) diimplementasikan: `src/core/mep.js` (`mepLayers`, `ductRun`, `pipeRun`, `conduitRun`, `autoMepLayout`, `ensureMepLayers`), tool `selm.mep.add` + `selm.mep.auto`, takeoff `mepCount`/`mepM3`/`mepByKind`, `M-LIFT` → package `lift`, `schedule` phase `fitout` + `layer`, verify warning MEP di luar bbox, `tests/mep.test.js` 5/5 |
| 2 | Temporary works (scaffolding, crane, site cabins, hoarding) | 3D model belum menampilkan site logistics | ✅ | [`temporary-works.md`](temporary-works.md) diimplementasikan: `src/core/temporary-works.js` (`tempLayers`, `ensureTempLayers`, `scaffoldRun`, `crane`, `siteCabin`, `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, layer `T-SCAF`/`T-CRANE`/`T-CABIN`/`T-HOARD`, type `temp` → package `site` (NRM1 group 0), phase `sitework`, takeoff `tempCount`/`tempM3`/`tempByKind`, API `GET /api/temp-works` + `/api/export/temp-works.csv`, warning non-blocking di luar site bounds, `tests/temporary-works.test.js` 5/5 |
| 3 | Stress test (load, deflection, safety factor, buckling) | Video 5 tidak tergantikan | ✅ | **1.13.0**: `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`, `stressReport`, `stressToCSV`), tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress` + `/api/export/stress.csv`, tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5; contoh baja σ 22,5 MPa / SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77; jujur: 1D balok/kolom Euler, bukan FEM |
| 4 | Flood/drainage simulation | Video 6 tidak tergantikan | ✅ | **1.14.0**: `src/core/flood.js` (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`), tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5; contoh roof 60 + road 20 + grass 100 → weightedC 0,478 / runoff 8,6 m³ / peak 2,389 L/s / storage 1,4 m³ / ponding 7,778 mm @2 L/s; jujur: metode rasional statis, bukan simulasi 2D |
| 5 | Driver briefing video (40 s, map, voiceover, gate pass) | Video 6/10 tidak tergantikan | ✅ | **1.17.0**: [`driver-briefing-video.md`](driver-briefing-video.md) — `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build` + `selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Driver briefing di tab Basis, `tests/driver-briefing.test.js` 5/5; contoh acuan bounds 10150×22150×6950, totalCost 2.162.690.700, fase 0–22 / 18–64 / 90–116, gate hari 8–15, lift hari 9–16, EV hari 60 pv=ev=ac 2.162.180.940, etc 509.760, 3 warning temp di luar site bounds, hash 12 hex; jujur: tanpa MP4, tanpa TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, read-only |
| 6 | Interactive bid proposal + pitch deck | Video 10 tidak tergantikan | ✅ | **1.16.0**: [`bid-proposal-deck.md`](bid-proposal-deck.md) — `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` mandiri + toggle opsi, `bidToJSON`, `bidForRuntime`), tool `selm.bid.build` + `selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis, `tests/bid.test.js` 5/5; contoh `selm.house.layout` 10000×8000 → base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894, hash 12 hex; jujur: statis deterministik tanpa LLM/gambar AI/3D, estimasi tanpa VAT/eskalasi |
| 7 | Landing page + upgrades pricing/choices carry into tour | Video 4/8 tidak tergantikan | ⚠️ | Spesifikasi siap: [`landing-upgrades.md`](landing-upgrades.md) — `src/core/landing.js` (`UPGRADE_PACKS` 4 paket floor-tile/floor-wood/wall-plaster/wall-wood, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingToHTML`), tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis, `tests/landing.test.js` 5 tes; contoh acuan `selm.house.layout` 10000×8000 → floor 80 m² / wallNet 171.74 m², base 48.913.200, paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 → kuota 141.293.900; setelah `floor-tile` byMaterial tile 5 / 30.000.000 dan total 48.913.200 → 60.913.200 (rate tile 2,5 jt/m³); jujur: harga indikatif tanpa PPN, tanpa checkout, tanpa walkthrough first-person — implementasi oleh SELM-3 |
| 8 | Render critic per-room (verdict/problems/rounds) | Video 4/8 tidak tergantikan | ⚠️ | Spesifikasi siap: [`render-critic.md`](render-critic.md) — `src/core/render-critic.js` (`CRITIC_THRESHOLDS` MIN_AREA_M2 4 / MAX_ASPECT 3.0 / MIN_SUNLIGHT_HOURS 2.0 / OPENING_TOLERANCE_MM 150 / MAX_ROUNDS 3, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` (400/404) + `/api/export/critic.csv` + `/api/export/critic.html`, kartu Render critic di tab Basis, `tests/render-critic.test.js` 5 tes (root 110 → 115/115); contoh acuan terukur demo house 10000×8000: living 26.91 m² / sunAvg 3.38 h / 5 bukaan / skor 95 YES, kitchen 19.49 / 1.83 / 3 / 81 NO `DARK_ROOM`, bedroom_1 13.78 / 2.79 / 2 / 89 YES, bedroom_2 13.78 / 2.06 / **0** / 63 NO `NO_OPENING`, bathroom_1 6.05 / 0.00 / 1 / 50 NO `DARK_ROOM`, rata-rata 76, verdict desain NO; jujur: bukan pencitraan/foto-realisme — skor dari geometri + grid `sunlight.points`; temuan `NO_OPENING` bedroom_2 = cacat nyata generator demo — implementasi oleh SELM-3 |
| 9 | First-person walkthrough di JS | JS hanya orbit; Rust sudah | ⚠️ | Spesifikasi siap: [`walkthrough-js.md`](walkthrough-js.md) — `src/core/walkthrough.js` (`WALK_DEFAULTS` EYE_HEIGHT_MM 1650 / RADIUS_MM 220 / MOVE_SPEED_MM_PER_SEC 1400 / TURN_DEG_PER_SEC 90 / FOV_DEG 66 / RAY_COUNT 120 / MAX_DIST_MM 12000, `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`, `castRays`, `roomAt`, `walkthroughToHTML`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis, `tests/walkthrough.test.js` 5 tes (root 110 → 115/115); contoh acuan demo house 10000×8000: 27 elemen (17 wall/5 floor/5 label), 66 segmen (50 wall + 8 door + 8 window), spawn 2900,2320, castRay yaw 0/90/180/270 → 2825 wall / 2245 door / 2825 window / 2245 wall; jujur: raycast 2D kamera orang pertama di browser, bukan WebGL/PBR path tracer — implementasi oleh SELM-3 |
| 10 | Share link / multi-user | Hanya Save copy JSON | ✅ | [`share-link.md`](share-link.md) diimplementasikan: `src/core/share.js` (`SHARE_ID_RE`, `buildShareSnapshot`, `shareIdFor`, `shareSummary`, `renderShareHTML`, `shareToCSV`), snapshot JSON di `dataDir/shares/<id>.json`, API `POST /api/share`, `GET /api/shares`, `GET/DELETE /api/share/<id>`, `GET /api/share/<id>/design.json`, `GET /api/share/<id>/schedule.csv`, halaman read-only `/s/<id>`, `selm web --host 0.0.0.0`, tombol Share + daftar share di UI, `tests/share.test.js` 3/3; tanpa auth — lokal/LAN saja |
| 11 | NRM1 elemental cost plan mapping | Cost plan package-based | ✅ | [`nrm1-mapping.md`](nrm1-mapping.md) diimplementasikan: modul `src/core/nrm1.js`, API `/api/nrm1` + `/api/export/nrm1.csv`, toggle Package/NRM1 di tab Cost plan, `tests/nrm1.test.js`; 14 rows, invariant jumlah cocok, 18/18 package terpetakan |
| 12 | Excel/ProjectLibre import | Hanya CSV/JSON export | ✅ | **1.15.0**: [`excel-projectlibre-import.md`](excel-projectlibre-import.md) — `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx murni JS tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides` + `externalActivities`, `scheduleTemplateCSV`), tool `selm.schedule.import` + `selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme di tab Programme, `tests/schedule-import.test.js` 5/5; contoh 3 task → 0–5 / 5–20 / 20–40 (endDay eksklusif), total 90 jt; jujur: XLSX sheet pertama + nilai cache tanpa formula; MSPDI hanya Task, tanpa CPM/predecessor |
| 13 | glTF/IFC/PDF/STEP/3MF export di JS | Rust punya PDF/GLB/IFC4/OBJ/STL/DAE/PNG | ⚠️ 🔗 | Panggil Rust CLI dari web atau exporter JS |
| 14 | Blender bridge | MCP ada; Blender belum | ❌ | MCP tool Blender |
| 15 | Poly Haven texture library | 11 flat material; Rust path tracer material | ⚠️ | Texture PBR + env map |
| 16 | Generator great rhombicosidodecahedron | Kernel solid eksak ada; generator khusus belum | ✅ | [`great-rhombicosidodecahedron.md`](great-rhombicosidodecahedron.md) diimplementasikan: `src/core/polyhedron.js` (`greatRhombicosidodecahedron`, `verifyArchimedeanSolid`), tool `selm.polyhedron.generate` (edge, center, rotateZ, addToDesign → elemen `A-POLYHEDRON`, schedule + DXF 3DFACE 62 face), `tests/polyhedron.test.js` 4/4 |
| 17 | Remotion-style data viz video | AIA HTML + SVG | ⚠️ | Timeline/data-driven video generator |
| 18 | Brick-by-brick 18k piece model | Element graph + takeoff 62.044 bata | ⚠️ | Per-brick solids opsional (berat) |
| 19 | Earned value PV/EV/AC | Planned/spent only | ✅ | [`earned-value.md`](earned-value.md) diimplementasikan: `src/core/earned-value.js`, API `/api/earned-value?day=N` + `/api/export/earned-value.csv`, kartu KPI EV & SPI/CPI, panel EVM (12 metrik + catatan CPI by construction), override `progress`/`actualCost` via `/api/element/update`, `tests/earned-value.test.js` 5/5 |
| 20 | Baseline/current toggle | Baseline bars + time impact | ✅ | [`baseline-current.md`](baseline-current.md) diimplementasikan: `src/core/baseline.js` (`baselineDiff`, `baselineCashFlow`), API `POST /api/baseline` + `/api/baseline/reset` + `baseline` di `/api/state`, toggle Current/Baseline + Capture/Reset di Programme, cash flow baseline, ghost current di mode Baseline, drag terkunci, `tests/baseline.test.js` 4/4 |
| 21 | Drawing ref / cost plan ref di panel elemen | Selected panel schedule/cost/spent | ✅ | [`element-refs.md`](element-refs.md) diimplementasikan: `src/core/element-refs.js` (`drawingRefsForElement`, `costPlanRefForElement`, `elementRefs`), API `GET /api/element/refs?id=` (200/404), chip Drawing ref + Cost plan ref di `renderInspector` dan `renderSelected5D`, klik chip buka sheet/NRM1, `tests/element-refs.test.js` 3/3 |
| 22 | Agree/Clear sheet review | 10 sheets ada; review checkbox belum | ✅ | [`sheet-review.md`](sheet-review.md) diimplementasikan: `src/core/sheet-review.js` (`normalizeReview`, `setSheetReview`, `reviewSummary`, `sheetReviewToCSV`), API `GET/POST /api/sheets/review` + `/api/sheets/review/reset` + `/api/export/sheets-review.csv` + `sheetReview`/`sheetReviewSummary` di `/api/state`, tombol Agree/Clear/Reset + badge tab (`✓` agreed / `C` cleared) + ringkasan `#m5-review-summary`, `tests/sheet-review.test.js` 4/4 |
| 23 | 5D Model "Services" toggle | Toast "No MEP/services elements" | ✅ | Sama dengan #1 — `selm.mep.auto` menambah 4 elemen `type: mep` layer `M-HVAC`/`M-PLUMB`/`M-ELEC`/`M-FIRE`; toggle Services menampilkan run tersebut (tidak ada toast lagi); package MEP & NRM1 group 5 > 0; [`mep-services.md`](mep-services.md) |

## 11. Kesimpulan

**Sudah benar-benar digantikan (terukur)**:
- Geometri deterministik mm + verifier + critic loop verify→repair→verify.
- 5D Model workspace: KPI, 18 packages, 3D, Drawings 10 sheet + overlay + Agree/Clear review, Programme critical/baseline/float/drag, Cash flow, Cost plan editable (Package/NRM1), Basis/risks, timeline, Save copy/Undo/Reset, MEP services (4 run auto), share snapshot read-only lokal (`/s/<id>`).
- Takeoff benchmark 752 High St: 639.1 m², 38 schedule rows, 9 entry doors, vector 637.54 m² (-0.243%), SELM 639.094 m² (-0.001%).
- 10 construction sheets, DXF R12/R2000, SVG/PNG/PDF (Rust), GLB/OBJ/STL/IFC4/DAE (Rust), walkthrough Rust, path tracer Rust, active CAD editing Rust, SELM-Nano 109K, MCP, SketchUp/AutoCAD bridges.
- Stress test 1D balok/kolom Euler (1.13.0): σ 22,5 MPa / SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77 (`src/core/stress.js`, `/api/stress` + CSV, `tests/stress.test.js` 5/5).
- 110/110 test root; 0 console error CDP 5D Model.

**Belum digantikan (jujur)**:
- Landing page + upgrades, render critic per-room, JS first-person walk, JS glTF/IFC/PDF/STEP/3MF, Blender bridge, Poly Haven textures, Remotion-style data viz, brick-by-brick 18k model. (Stress test ✅ 1.13.0; flood/drainage ✅ 1.14.0; Excel/ProjectLibre import ✅ 1.15.0; bid proposal/pitch deck ✅ 1.16.0; driver briefing video ✅ 1.17.0.)

**Prinsip**: tidak ada klaim tanpa bukti; tidak ada recovery/cloning model proprietary; tidak ada "setara" tanpa benchmark head-to-head. Bukti SELM adalah test, benchmark, angka, file yang bisa dibuka — bukan gambar generatif.
