# Peta Replace Referensi → SELM

Dokumen ini adalah ringkasan paritas terkini. Matriks lengkap per fitur, per video, benchmark, dan gap ada di [`docs/replace-all-matrix.md`](replace-all-matrix.md); temuan frame-by-frame 11 video ada di [`docs/research/videos.md`](research/videos.md).

## Cakupan referensi

- **11 video** ditonton ulang frame-by-frame: 1.354 frame, 90 contact sheet (1 frame / 4 detik, 4×4 berlabel timestamp).
- **AutoCAD 2021** dan **SketchUp 2026** (bridge + format).
- **SUAPP AI** (6 modul) dan **SUAPP ELF** (8 plugin).
- **Model AI**: GPT-6.3 Astra, GPT-6.2 Astra, Claude Opus 5.6, Claude Fable 5.2, GPT-Ada (proprietary — tidak direcovery, tidak diklaim setara) + SELM-Nano 109.219 params + Qwen2.5 lokal (diukur).
- **Benchmark 752 High St**: drawing pack 9 apartemen, 639,1 m², 38 jendela, 9 pintu masuk.

## Status ringkas

| Area | Status | Bukti terukur |
| --- | --- | --- |
| 5D Model workspace (KPI, 18 packages, 3D, Drawings, Programme, Cash flow, Cost plan, Basis, timeline, Save copy/Undo/Reset) | ✅ | CDP 0 console error; 5 KPI, 18 packages, 944×427 canvas, 38 Gantt rows, 4 critical, 38 baseline, drag 0→13 + undo, 10 sheet tabs, overlay 76% di hari 60, 7 baris cash flow, 19 baris cost plan, 10 assumptions, 4 risks |
| 10 construction sheets | ✅ | A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402 |
| Benchmark 752 High St | ✅ | 9 apartments 639,1 m²; 38 schedule rows; 9 entry doors; frame 153,104 m²; glazed 115,93 m²; entry door 19,44 m²; SELM 639,094 m² (-0,001%); vector 637,54 m² (-0,243%) |
| Takeoff deterministik + confidence + flags | ✅ | `benchmarks/takeoff-752high.mjs`, `benchmarks/report-752high.md` |
| Kernel solid eksak + DSL + verifier + critic loop | ✅ | `tests/core.test.js`, `tests/dsl.test.js` |
| DXF R12/R2000, SVG/PNG, PDF/GLB/IFC4/OBJ/STL/DAE (Rust) | ✅ | `deterministic/benchmarks/rust/rust-validation.md` |
| SketchUp 2026 + AutoCAD 2021 bridge | ✅ | sync 84 solids → 84 groups, 8 layer, 7 material; DXF R12 dibuka `accoreconsole` exit 0 |
| SELM-Nano 109.219 params | ✅ | held-out NLL 0,8694 / ppl 2,386 / top-1 82,27% / top-5 94,17%; grammar-masked 58/58; generateDSL 30/30 |
| SELM-3 Rust v1.18.0 (GUI 9 tab, path tracer, walkthrough, active CAD editing, PDF plot A4/A3/A2 + multi-page + elevasi ortografis + section potongan; landing page + upgrade pricing gap #7 + driver briefing video gap #5 + bid proposal/pitch deck gap #6 + Excel/ProjectLibre import gap #12 + flood/drainage gap #4 + stress test gap #3 + launcher manager + temporary works; arsip rilis Linux `.tar.gz` + Windows `.zip`) | ✅ | `deterministic/docs/replacement-matrix.md`, `deterministic/benchmarks/rust/plot-752-a3.pdf`, `plot-752-a4.pdf`, `plot-752-a3-set.pdf` |
| Test root | ✅ | `npm test` 115/115 lulus |
| Drawing ref / cost plan ref (gap #21) | ✅ | `src/core/element-refs.js` (`drawingRefsForElement`, `costPlanRefForElement`, `elementRefs`, `SHEET_LABELS`); `GET /api/element/refs?id=` 200/404; chip `data-open-sheet` + `data-open-costplan` di inspector + selected 5D; `tests/element-refs.test.js` 3/3 |
| Baseline/current toggle (gap #20) | ✅ | `src/core/baseline.js` (`baselineDiff`, `baselineCashFlow`); API `POST /api/baseline` (38 aktivitas, cost per aktivitas) + `/api/baseline/reset` + `baseline` di `/api/state`; toggle Current/Baseline + Capture/Reset di Programme; `tests/baseline.test.js` 4/4 |
| NRM1 elemental cost plan (gap #11) | ✅ | `src/core/nrm1.js`; `GET /api/nrm1` 14 rows, base = `/api/state` totalCost, project = base × 1,19; `/api/export/nrm1.csv` 36 baris; toggle Package/NRM1; `tests/nrm1.test.js` 4/4 |
| Earned value PV/EV/AC (gap #19) | ✅ | `src/core/earned-value.js`; `GET /api/earned-value?day=60` bac 86.957.986, pv=ev=ac 66.463.440, spi=cpi=1; CSV 121 baris data; override `progress`/`actualCost` → cpi 0,972; `tests/earned-value.test.js` 5/5 |
| Agree/Clear sheet review (gap #22) | ✅ | `src/core/sheet-review.js`; `GET/POST /api/sheets/review` + `/reset` + `/api/export/sheets-review.csv` (10 baris); tombol Agree/Clear/Reset + badge tab + ringkasan; `tests/sheet-review.test.js` 4/4 |
| Landing page + upgrade pricing (gap #7) | ✅ | `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`); tool `selm.landing.build`/`selm.landing.apply`; API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`; kartu Landing page di Basis; house 10000×8000 → base 48.913.200, paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 → kuota 141.293.900, `floor-tile` → total 60.913.200; `tests/landing.test.js` 5/5; jujur: harga indikatif tanpa PPN, tanpa checkout, Step inside = anchor viewer 3D orbit, tanpa URL eksternal |
| Driver briefing video (gap #5) | ✅ | `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`); tool `selm.briefing.build`/`selm.briefing.gatepass`; API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`; kartu Driver briefing di Basis; house + temp.auto → bounds 10150×22150×6950, totalCost 2.162.690.700, gate 8–15, lift 9–16, EV hari 60 etc 509.760; `tests/driver-briefing.test.js` 5/5; jujur: tanpa MP4/TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, read-only |
| Bid proposal + pitch deck (gap #6) | ✅ | `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` mandiri tanpa URL eksternal + toggle opsi, `bidToJSON`, `bidForRuntime`); tool `selm.bid.build`/`selm.bid.deck`; API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`; kartu Bid proposal di Basis; house layout 10000×8000 → base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894; `tests/bid.test.js` 5/5 |
| Excel/ProjectLibre import (gap #12) | ✅ | `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx, `applyImport` lewat `scheduleOverrides` + `evmOverrides` + `externalActivities`, `scheduleTemplateCSV`); tool `selm.schedule.import`/`selm.schedule.export-template`; API `POST /api/schedule/import` + `GET /api/schedule/import/template`; panel Import programme di tab Programme; contoh 3 task → 0–5 / 5–20 / 20–40, total 90 jt; `tests/schedule-import.test.js` 5/5 |
| Flood/drainage (gap #4) | ✅ | `src/core/flood.js` (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`); tool `selm.flood.analyze`/`selm.flood.report`; API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`; kartu Flood / drainage di Basis; contoh roof 60 + road 20 + grass 100 → weightedC 0,478, runoff 8,6 m³, peak 2,389 L/s, storage 1,4 m³, ponding 7,778 mm @2 L/s; `tests/flood.test.js` 5/5 |
| Stress test (gap #3) | ✅ | `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`, `stressReport`, `stressToCSV`); tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`; tombol Stress test di inspector + selected 5D; baja 100×200 L6000 P10000 N → σ 22,5 MPa, SF 12,222, δ 3,375 mm; kolom 100×100 L3000 → Pcr 1.827.704,5 N, buckling 182,77; `tests/stress.test.js` 5/5 |
| Temporary works (gap #2) | ✅ | `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`, `hoardingRun`, `autoTempLayout`); tool `selm.temp.add`/`selm.temp.auto` (6 elemen: hoarding, crane, store+toilet, 2 scaffold); layer `T-*`, package `site` (NRM1 group 0), phase `sitework`; API `/api/temp-works` + `/api/export/temp-works.csv`; `tests/temporary-works.test.js` 5/5 |
| Share link / multi-user LAN (gap #10) | ✅ | `src/core/share.js` (`SHARE_ID_RE`, `buildShareSnapshot`, `shareIdFor`, `shareSummary`, `renderShareHTML`, `shareToCSV`); API `POST /api/share`, `GET /api/shares`, `GET/DELETE /api/share/<id>`, `/api/share/<id>/design.json`, `/api/share/<id>/schedule.csv`, `/s/<id>` read-only; `--host 0.0.0.0`; `tests/share.test.js` 3/3 |
| MEP/services geometry (gap #1/#23) | ✅ | `src/core/mep.js` (`mepLayers`, `ductRun`, `pipeRun`, `conduitRun`, `autoMepLayout`); tool `selm.mep.add`/`selm.mep.auto` (4 run: HVAC/PLUMB/ELEC/FIRE, layer `M-*`); takeoff `mepCount` 4, NRM1 group 5 > 0, package hvac/publichealth/electrical/fire > 0; `tests/mep.test.js` 5/5 |
| Generator great rhombicosidodecahedron (gap #16) | ✅ | `src/core/polyhedron.js` (`greatRhombicosidodecahedron`, `verifyArchimedeanSolid`); tool `selm.polyhedron.generate` (addToDesign → `A-POLYHEDRON`, DXF 62 3DFACE); 120 vertex / 180 edge / 62 face (12×10 + 20×6 + 30×4), edge 1000, circumradius 3802.3945, volume 206.8034×10⁹ mm³; `tests/polyhedron.test.js` 4/4 |

## Gap yang belum digantikan

Render critic per-room, first-person walkthrough di JS (Rust sudah), glTF/IFC/PDF/STEP/3MF export di JS (Rust sudah PDF/GLB/IFC4/OBJ/STL/DAE), Blender bridge, Poly Haven texture library, Remotion-style data viz, brick-by-brick 18k model.

Detail dan rencana ada di [`docs/replace-all-matrix.md`](replace-all-matrix.md) bagian 10.
