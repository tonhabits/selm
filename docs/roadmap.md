# Roadmap

## Fase 1 — Fondasi (selesai, terverifikasi)

- [x] Kernel geometri deterministik (mm) + 15+ generator
- [x] DSL + compiler + verifier + repair + cleanup + selection
- [x] DXF writer/reader + 3DFACE
- [x] Sunlight NOAA + ray-cast AABB
- [x] SELM-Nano 109K params, grammar-constrained, dilatih dari nol di CPU
- [x] Agent planner + orchestrator paralel + critic loop
- [x] MCP server stdio + HTTP
- [x] Web UI AIF (canvas, 3D, agent, timeline, nano, files)
- [x] SketchUp 2026 Ruby extension + sync 84 groups + screenshot + DXF export (teruji langsung)
- [x] AutoCAD 2021 detection + DXF export + COM script + accoreconsole wrapper

## Fase 2 — Integrasi CAD dalam

- [ ] AutoCAD COM end-to-end: create layers/blocks/polylines, extract entities → design graph
- [x] accoreconsole headless: DXF R12 (AC1009) dibuka, di-regenerate, di-zoom, di-quit bersih (exit 0); tool `selm.autocad.accoreconsole` tersedia
- [ ] Batch DWG → DXF/JSON takeoff otomatis via accoreconsole
- [ ] SketchUp → SELM reverse sync (baca group/face/material kembali ke design graph)
- [ ] DWG/DXF import → wall/room recognition (polyline → wall centerline)
- [ ] **Track kompetitor — gap dari rival berat** (lihat [`COMPETITORS.md`](COMPETITORS.md)): P0 visual programming node-graph (`docs/visual-programming.md`) ✅ 1.27.0, P0 spec BIM authoring native + IFC4 PSet (`docs/bim-ifc-native.md`) ✅ spec siap, P1 DWG native (`docs/dwg-native.md`), SKP importer (`docs/skp-import.md`), feature tree (`docs/feature-tree.md`), steel connection lite (`docs/steel-connections.md`); P2 NURBS/SubD lite, STEP/3MF, sertifikasi buildingSMART, cloud sync opsional; P3 CAM/CAE.
- [x] **Texture PBR + env map (gap #15)** (1.24.0): `src/core/texture-pbr.js` (11 material, 11 tile 64×64 hash cocok persis, 3 env 64×32 hash cocok persis, patternFactor 6×9 cocok, usage brick 17/concrete 5), tool `selm.texture.pbr`, API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Basis, `tests/texture-pbr.test.js` 5/5.
- [x] **Smoke test GUI rilis + arsip self-contained** (1.24.1): `deterministic/scripts/smoke-gui.sh` (xvfb: hidup ≥ 8 dtk, jendela `SELM Deterministic`, exit 0, screenshot; tanpa display → error jelas), workflow rilis Linux ekstrak arsip + smoke test, Windows CRT statis tanpa `VCRUNTIME140.dll`, zip 9 entri wajib; root 146/146, deterministic 56/56, cargo 17/17.
- [x] **Blender bridge (gap #14)** (1.25.0): `src/bridges/blender.js` (script bpy deterministik + headless run opsional; 22 objek, 5 label dilewati, 336 vertex, 262 face, 504 triangle, 2 material, bounds 10150×8150×2950), tool `selm.blender.*`, API `/api/blender/status` + `/api/export/blender.py` + `/api/bridge/blender`, kartu `#m5-blender`, `tests/blender-bridge.test.js` 5/5; root 151/151.
- [x] **Siklus 2 kompetitor + IFC4 PSet opsional + spec P0** (1.26.0): `docs/COMPETITORS.md` 15 rival (BricsCAD sumber resmi €1,176/yr ex-tax; Revit 3-year $9,020 terverifikasi; baru Bentley MicroStation $2,656/yr + DraftSight $299/$599/$399 per yr), lisensi Apache-2.0 selaras, `meshToIFC({psets:true})` 27 PSet `Pset_SELMCommon` + 27 relasi (default tidak berubah; API `?psets=1`, tool, link UI), spec `docs/visual-programming.md` + `docs/bim-ifc-native.md`; root 152/152.
- [x] **Visual programming node-graph deterministik (gap P0)** (1.27.0): `src/core/nodegraph.js` (10 tipe node, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph` 14 node/29 edge/5 elemen = 4 wall + 1 floor, bounds 10150×8150×2950, hash `a0e05b5fa702`), tool `selm.nodegraph.example`/`eval`, API `/api/nodegraph/example` + `/api/nodegraph/eval`, kartu `#m5-nodegraph`, `tests/visual-programming.test.js` 5/5; `verify.sh` simpan output penuh saat gagal; root 157/157.
- [x] **Brick-by-brick model (gap #18)** (1.23.0): `src/core/bricks.js` (17 wall × 40 kursi = 680, 9.326 bata / 774 terbuang / 20,144 m³ / 36.259 kg / 111.912 triangle, wall `_4` 810, wall 1440 200, hash 12 hex), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj` (cap 2.000), kartu Basis, `tests/brick-by-brick.test.js` 5/5.
- [x] **Data viz deterministik Remotion-style (gap #17)** (1.22.0): `src/core/data-viz.js` (3 scene × 120 frame = 360 frame SVG, phases 5/17/0/5 elemen, spend 13 titik, EVM 5 titik, peak hari 11 Rp 1.433.700, hash 12 hex), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Basis, `tests/data-viz.test.js` 6/6.
- [x] **Model export di JS: GLB / OBJ+MTL / STL / IFC4 (gap #13)** (1.21.0): `src/core/model-export.js` (27 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950, GLB buffer 10.080 B, material brick `[0.4621,0.1301,0.0123,1]`, OBJ 336 v / 262 f / 27 o, STL binary 25.284 B, IFC4 27 proxy / 42 brep / 262 face), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + `?format=`, kartu Basis, `tests/model-export.test.js` 5/5.
- [x] **Walkthrough first-person JS (gap #9)** (1.20.0): `src/core/walkthrough.js` (66 segmen = 50 wall + 8 door + 8 window, spawn 2900,2320, castRay 2825 wall / 2245 door / 2825 window / 2245 wall, sweep 12 arah cocok, HTML canvas + WASD + Auto tour + minimap + HUD), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Basis, `tests/walkthrough.test.js` 5/5.
- [x] **Render critic per-room (gap #8)** (1.19.0): `src/core/render-critic.js` (skor 95/81/89/63/50, rata-rata 76, verdict NO, 8 bukaan posisi terukur, rounds 0..3), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` + `/api/export/critic.{csv,html}`, kartu Basis, `tests/render-critic.test.js` 5/5.
- [x] **Landing page + upgrade pricing (gap #7)** (1.18.0): `src/core/landing.js` (5 section, 4 paket upgrade, hash 12 hex, `applyUpgrade` lewat `applyMaterial`), tool `selm.landing.build`/`selm.landing.apply`, API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`, kartu Basis, `tests/landing.test.js` 5/5.
- [x] **Driver briefing video (gap #5)** (1.17.0): `src/core/driver-briefing.js` (8 scene × 5 dtk = 40 dtk, gate pass, HTML mandiri + SRT, hash 12 hex), tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Basis, `tests/driver-briefing.test.js` 5/5.
- [x] **Bid proposal + pitch deck (gap #6)** (1.16.0): `src/core/bid.js` (10 slide HTML mandiri, hash 12 hex, toggle opsi), tool `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `/api/export/bid.html` + `POST /api/bid/option`, kartu Basis, `tests/bid.test.js` 5/5.
- [x] **Excel/ProjectLibre import (gap #12)** (1.15.0): `src/core/schedule-import.js` (mspdi-xml/csv/xlsx murni JS, applyImport lewat scheduleOverrides + evmOverrides + externalActivities, dryRun, template CSV), tool `selm.schedule.import`/`export-template`, API `POST /api/schedule/import` + template, panel Import programme, `tests/schedule-import.test.js` 5/5.
- [x] **Flood/drainage (gap #4)** (1.14.0): `src/core/flood.js` (metode rasional statis: runoff, peak flow, infiltrasi, storage, ponding), tool `selm.flood.analyze`/`selm.flood.report`, API `/api/flood` + summary + CSV, kartu Flood / drainage di Basis, `tests/flood.test.js` 5/5.
- [x] **Stress test (gap #3)** (1.13.0): `src/core/stress.js` (balok point/UDL + kolom Euler: σ, SF, δ, buckling), tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress` + CSV, tombol Stress test di panel elemen, `tests/stress.test.js` 5/5.
- [x] **Launcher / manager gaya ArtCraft Launcher** (1.12.0): pemilih versi install/reinstall/switch/uninstall, data pengguna aman (migrasi backup-first + downgrade guard), `/api/health` lintas versi, preview + docs in-app, CLI `launcher`, web `/launcher`.
- [x] Export OBJ/STL/glTF/IFC-lite — SELM-3 Rust v1.24.0: GLB/OBJ/STL/IFC4/DAE/PNG/PDF (A4/A3/A2, multi-page, elevasi ortografis); JS: DXF/SVG/JSON/CSV/HTML + GLB/OBJ+MTL/STL/IFC4 (1.21.0)
- [ ] Versioning & diff design graph antar revisi

## Fase 3 — 4D/5D & Takeoff

- [x] Quantity takeoff dari elemen (volume beton, luas dinding, jumlah bata, bukaan, kaca, genteng, aspal) + confidence & review flags
- [x] Cost plan (NRM-like) + rate editor live (5D)
- [x] Schedule 38 aktivitas + fase + Gantt + cash flow S-curve
- [x] 4D/5D viewer di web (timeline slider + phased build + ghost future + explode fase + phase color)
- [x] BOM / cut list (kit of parts) + CSV/JSON export
- [x] Construction sheet pack 10 lembar (A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402) SVG/HTML
- [x] 3D lighting time-of-day (siang/dusk/malam) + layer package presets
- [x] Benchmark akurasi takeoff vs drawing pack — 752 High St: 9 apartments 639,1 m², 38 schedule rows, 9 entry doors, frame 153,104 m², glazed 115,93 m², entry door 19,44 m²; SELM 639,094 m² (-0,001%); vector 637,54 m² (-0,243%)
- [x] 5D Model workspace — KPI strip, 18 packages + on-costs, 3D toolbar, Drawings 10 sheet + progress overlay, Programme 38 aktivitas (critical/baseline/float/drag + undo), Cash flow bulanan + tabel + CSV, Cost plan editable rates, Basis & risks, timeline, Save copy/Undo/Reset all
- [x] Schedule override endpoint/tool (`selm.schedule.update`, `/api/schedule/update`) + undo
- [x] Earned value PV/EV/AC — `src/core/earned-value.js`, API `/api/earned-value` + CSV, kartu KPI EV & SPI/CPI, panel EVM, override progress/actualCost, `tests/earned-value.test.js`
- [x] Baseline/current toggle — `src/core/baseline.js`, API `/api/baseline` + `/api/baseline/reset`, toggle Current/Baseline + Capture/Reset, cash flow baseline, `tests/baseline.test.js` 4/4 (lihat [`baseline-current.md`](baseline-current.md))
- [x] Drawing ref / cost plan ref di panel elemen — `src/core/element-refs.js`, API `/api/element/refs`, chip Drawing ref + Cost plan ref di panel elemen, `tests/element-refs.test.js` 3/3 (lihat [`element-refs.md`](element-refs.md))
- [x] MEP/services geometry — `src/core/mep.js` (`ductRun`, `pipeRun`, `conduitRun`, `autoMepLayout`), tool `selm.mep.add`/`selm.mep.auto`, takeoff `mep*`, package/NRM1 Services, `tests/mep.test.js` 5/5 (lihat [`mep-services.md`](mep-services.md))
- [x] Temporary works (scaffolding, crane, site cabins, hoarding) — `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`, `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, API `/api/temp-works` + CSV, `tests/temporary-works.test.js` 5/5 (lihat [`temporary-works.md`](temporary-works.md))
- [x] NRM1 elemental cost plan mapping — `src/core/nrm1.js` (14 group element 0–13, mapping 18 package, on-cost 9/10/13), API `GET /api/nrm1` + `/api/export/nrm1.csv`, toggle Package/NRM1 di tab Cost plan, `tests/nrm1.test.js`; invariant jumlah cocok dengan KPI project cost
- [x] Excel/ProjectLibre import — **1.15.0**: `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides` + `externalActivities`, `scheduleTemplateCSV`), tool `selm.schedule.import` + `selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme di tab Programme, `tests/schedule-import.test.js` 5/5 (lihat [`excel-projectlibre-import.md`](excel-projectlibre-import.md))
- [x] Share link / multi-user — `src/core/share.js`, API `/api/share` + `/s/<id>` read-only + `design.json`/`schedule.csv`, `--host 0.0.0.0`, `tests/share.test.js` 3/3 (lihat [`share-link.md`](share-link.md))

## Fase 4 — Agentic & Neural

- [x] LLM lokal — Qwen2.5 0.5B/1.5B ONNX q4 CPU (SELM-3 Rust 1.5.0, `deterministic/benchmarks/rust/llm-comparison.{json,md}`)
- [ ] Multi-agent: planner, drafter, checker, estimator
- [ ] RAG dokumen lokal (SNI, standar, katalog material)
- [ ] SELM-Nano v2: attention / context lebih panjang / multi-bahasa command
- [ ] Parallel agent workers dengan antrean persisten

## Fase 5 — Produk

- [ ] Packaging installer Windows + auto-update
- [ ] SELM Launcher / Manager (gaya ArtCraft Launcher: daftar aplikasi standalone + unified, pemilih versi reinstall/switch, data pengguna aman, server official lintas versi, preview + docs in-app) — spesifikasi & checklist review di [`launcher.md`](launcher.md)
- [ ] SketchUp Extension Warehouse / RBZ
- [ ] AutoCAD plugin (.NET/COM) + ribbon
- [ ] Kolaborasi tim lokal (LAN) + review canvas

## Fase 6 — Gap replace-all (dari matriks terukur)

Lihat [`docs/replace-all-matrix.md`](replace-all-matrix.md) bagian 10 untuk bukti dan status tiap gap.

- [x] MEP/services geometry (`type: mep`, layer `M-*`) + takeoff + cost — `src/core/mep.js`, tool `selm.mep.add`/`selm.mep.auto`, `tests/mep.test.js` 5/5 (lihat [`mep-services.md`](mep-services.md))
- [x] Temporary works (scaffolding, crane, site cabins, hoarding) — `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`, `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, API `/api/temp-works` + CSV, `tests/temporary-works.test.js` 5/5 (lihat [`temporary-works.md`](temporary-works.md))
- [x] Stress test (load, deflection, safety factor, buckling) — **1.13.0** (PR #21): `src/core/stress.js`, tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress` + `/api/export/stress.csv`, `tests/stress.test.js` 5/5 (lihat [`stress-test.md`](stress-test.md))
- [x] Flood/drainage simulation — **1.14.0** (PR flood): `src/core/flood.js`, tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`, kartu Flood / drainage di Basis, `tests/flood.test.js` 5/5 (lihat [`flood-drainage.md`](flood-drainage.md))
- [x] Driver briefing video (40 s, map, voiceover, gate pass) — **1.17.0**: `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build` + `selm.briefing.gatepass`, API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`, kartu Driver briefing di tab Basis, `tests/driver-briefing.test.js` 5/5 (lihat [`driver-briefing-video.md`](driver-briefing-video.md))
- [x] Interactive bid proposal + pitch deck — **1.16.0**: `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` mandiri + toggle opsi, `bidToJSON`, `bidForRuntime`), tool `selm.bid.build` + `selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`, kartu Bid proposal di tab Basis, `tests/bid.test.js` 5/5 (lihat [`bid-proposal-deck.md`](bid-proposal-deck.md))
- [x] Landing page + upgrades pricing/choices carry into tour — **1.18.0**: `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`), tool `selm.landing.build` + `selm.landing.apply`, API `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing page di tab Basis, `tests/landing.test.js` 5/5 (lihat [`landing-upgrades.md`](landing-upgrades.md))
- [ ] Render critic per-room (verdict/problems/rounds) — spesifikasi siap di [`render-critic.md`](render-critic.md): `src/core/render-critic.js` (`CRITIC_THRESHOLDS`, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic` + `/api/export/critic.csv` + `/api/export/critic.html`, kartu Render critic di tab Basis, `tests/render-critic.test.js` 5 tes (implementasi menunggu SELM-3)
- [ ] First-person walkthrough di JS (Rust sudah) — spesifikasi siap di [`walkthrough-js.md`](walkthrough-js.md): `src/core/walkthrough.js` (`WALK_DEFAULTS`, `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`, `castRays`, `roomAt`, `walkthroughToHTML`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`, kartu Walkthrough (JS) di tab Basis, `tests/walkthrough.test.js` 5 tes (implementasi menunggu SELM-3)
- [x] Share link / multi-user — `src/core/share.js`, API `/api/share` + `/s/<id>` read-only, `tests/share.test.js` 3/3 (lihat [`share-link.md`](share-link.md))
- [x] NRM1 elemental cost plan mapping — `src/core/nrm1.js`, API `/api/nrm1` + `/api/export/nrm1.csv`, toggle Package/NRM1, `tests/nrm1.test.js` (lihat [`nrm1-mapping.md`](nrm1-mapping.md))
- [x] Excel/ProjectLibre import — **1.15.0**: `parseImport` (`mspdi-xml`/`csv`/`xlsx`), `applyImport`, `scheduleTemplateCSV`, tool `selm.schedule.import` + `selm.schedule.export-template`, API `POST /api/schedule/import` + `GET /api/schedule/import/template`, panel Import programme, `tests/schedule-import.test.js` 5/5
- [ ] PDF/STEP/3MF export di JS (Rust sudah PDF/GLB/IFC4/OBJ/STL/DAE) — GLB/OBJ+MTL/STL/IFC4 **✅ 1.21.0** lewat [`model-export-js.md`](model-export-js.md): `src/core/model-export.js`, tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary`, kartu Model export di tab Basis, `tests/model-export.test.js` 5/5 (root 130/130)
- [x] Blender bridge **✅ 1.25.0** lewat [`blender-bridge.md`](blender-bridge.md): `src/bridges/blender.js` (`BLENDER_DEFAULTS`, `blenderStatus` cache 15 dtk, `blenderPayload` 22 objek/5 label/336 vertex/262 face/504 triangle/2 material, `blenderScript` bpy deterministik hash `65c6715414d8` + opsi `exportGlb`/`saveBlend`, `blenderRun` headless), tool `selm.blender.status`/`script`/`run`, API `/api/blender/status` + `/api/export/blender.py` + `/api/bridge/blender`, kartu `#m5-blender`, `tests/blender-bridge.test.js` 5/5 (root 151/151); jujur: Blender tidak dibundel, script-only bila tidak terpasang
- [x] Texture PBR + env map prosedural **✅ 1.24.0** lewat [`texture-pbr.md`](texture-pbr.md): `src/core/texture-pbr.js` (`PBR_MATERIALS`, `patternFactor`, `textureTile`, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API `/api/texture-pbr/summary` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR, `tests/texture-pbr.test.js` 5/5 (root 146/146); sisa jujur: prosedural, bukan foto/HDRI Poly Haven
- [x] Generator great rhombicosidodecahedron (Archimedean polyhedron) — `src/core/polyhedron.js` (`greatRhombicosidodecahedron`, `verifyArchimedeanSolid`), tool `selm.polyhedron.generate`, `tests/polyhedron.test.js` 4/4 (lihat [`great-rhombicosidodecahedron.md`](great-rhombicosidodecahedron.md))
- [x] Remotion-style data viz video (data SELM) **✅ 1.22.0** lewat [`data-viz.md`](data-viz.md): `src/core/data-viz.js`, tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`, kartu Data viz di tab Basis, `tests/data-viz.test.js` 6/6 (root 136/136); sisa jujur: tanpa MP4/encoder, tanpa TTS, tanpa data publik eksternal
- [x] Brick-by-brick 18k piece model (grid 9.326) **✅ 1.23.0** lewat [`brick-by-brick.md`](brick-by-brick.md): `src/core/bricks.js` (`BRICK_SPEC`, `wallCourses`, `brickLayout`, `buildBricks`, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj` (cap 2000), kartu Brick by brick di tab Basis, `tests/brick-by-brick.test.js` 5/5 (root 141/141); sisa jujur: satu lapis bata, bata kena bukaan dibuang utuh, 9.326 bukan 18k video acuan
- [x] Earned value PV/EV/AC — `src/core/earned-value.js`, API `/api/earned-value` + `/api/export/earned-value.csv`, KPI EV & SPI/CPI, panel EVM, override progress/actualCost, `tests/earned-value.test.js` (lihat [`earned-value.md`](earned-value.md))
- [x] Baseline/current toggle — `src/core/baseline.js`, API `/api/baseline` + `/api/baseline/reset`, toggle Current/Baseline + Capture/Reset, cash flow baseline, `tests/baseline.test.js` 4/4 (lihat [`baseline-current.md`](baseline-current.md))
- [x] Drawing ref / cost plan ref di panel elemen — `src/core/element-refs.js`, API `/api/element/refs`, chip Drawing ref + Cost plan ref di panel elemen, `tests/element-refs.test.js` 3/3 (lihat [`element-refs.md`](element-refs.md))
- [x] Agree/Clear sheet review — `src/core/sheet-review.js`, API `/api/sheets/review` + `/api/sheets/review/reset` + `/api/export/sheets-review.csv`, tombol Agree/Clear/Reset + badge tab + ringkasan, `tests/sheet-review.test.js` 4/4 (lihat [`sheet-review.md`](sheet-review.md))
