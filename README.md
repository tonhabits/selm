# SELM

**Spatial Engineering & Layout Machine** — companion lokal untuk SketchUp + AutoCAD yang membangun geometri secara **deterministik (non-generative, no slop)**, menjalankan otomasi agentik paralel, dan dilengkapi mesin neural mini (`SELM-Nano`) yang menghasilkan DSL geometri tervalidasi.

> Repo ini adalah fondasi yang bisa langsung dijalankan di laptop ini (i5-6300HQ, 8 GB RAM, GTX 960M 4 GB) tanpa GPU cloud dan tanpa API key.

> **SELM Deterministic 1.0.0** — edisi mandiri cross-platform (Linux + Windows) ada di folder [`deterministic/`](deterministic/README.md): headless recovery AutoCAD + SketchUp (DWG/DXF/SKP/GLB/OBJ/STL/IFC/DAE), 4D Gantt, 5D cashflow, quantity takeoff, versioning/diff, web UI 7 tab, CLI, MCP, dan benchmark 752 High St (9 apartemen). Tidak butuh AutoCAD/SketchUp terpasang. Rilis: tag `v1.0.0-deterministic`.

## Kenapa "no slop"?

Semua output geometri berasal dari **kernel parametrik deterministik** (dinding, ruang, kolom, balok, tangga, atap, jalan, layout rumah) yang dihitung dengan matematika eksak dalam milimeter. Model neural tidak pernah "mengarang" bentuk 3D: ia hanya menghasilkan **DSL** yang dikompilasi, divalidasi, dan diverifikasi. Jika DSL tidak valid, output ditolak.

## Peta fitur: 6 modul SUAPP AI + 8 ELF

| SUAPP AI | Padanan lokal SELM | Status |
| --- | --- | --- |
| AIR (AI render) | `selm.render.svg` — render plan/axon deterministik + tema material | ✅ |
| AIC (konsep) | `selm.concept.generate` — varian palet, massing, style sheet | ✅ |
| AIA (animasi) | `selm.animate.generate` — camera path + viewer HTML | ✅ |
| AIM (3D modeling) | `selm.asset.add` + generator parametrik (dinding, atap, tangga, furnitur) | ✅ |
| AIT (asisten desain) | `selm.agent.run` — planner, tool calling, critic/verifier loop | ✅ |
| AIF (canvas) | Web UI lokal `npm run web` — canvas 2D/3D, timeline agent, artifacts | ✅ |

| SUAPP ELF | Padanan lokal SELM | Status |
| --- | --- | --- |
| Road Elf | `selm.road.add` — jalan parametrik (centerline, lebar, elevasi, curb, marka) | ✅ |
| Sunlight Elf | `selm.sunlight.analyze` — posisi matahari NOAA + ray-cast bayangan | ✅ |
| Material Elf | `selm.material.apply` — library material + apply per target | ✅ |
| CleanUp Elf | `selm.cleanup.run` — dedupe, hapus elemen invalid, purge | ✅ |
| MakeFace Elf | `selm.makefaces.run` + op Ruby `make_faces` | ✅ |
| Selection Elf | `selm.select.query` + op Ruby `select` | ✅ |
| AIFlow Elf | `selm.nano.generate` / LLM lokal opsional | ✅ |
| HouseLayout Elf | `selm.house.layout` — dinding, pintu, jendela, kolom, balok | ✅ |

## Control Deck 4D/5D + Parametrik (interaktif)

Web UI (`npm run web`) punya **Control Deck** yang bisa di-collapse/resize di sisi kanan, **command palette** (`Ctrl+K`), dan tab **4D/5D** khusus:

- **4D · Time** — scrubber waktu (drag kursor), play/pause (`Space`), speed 0.5×–4×, loop, phase ribbon (Sitework → Structure → Envelope → Fit-out), ghost future, phase color, explode fase, dan timeline 4D overlay di viewport 3D. Elemen yang belum terbangun tampil ghost; plan SVG ikut memudar/terbangun sesuai hari.
- **5D · Cost** — total biaya, biaya per m², breakdown per fase & material, slider rate material (IDR/m³) yang menghitung ulang biaya langsung. Tab **Cost plan** punya toggle **Package / NRM1** (14 group element NRM1 0–13, on-cost 9/10/13) + export **NRM1 CSV** (`/api/export/nrm1.csv`, `GET /api/nrm1`). KPI strip + panel kanan menampilkan **earned value** (BAC/PV/EV/AC/SV/CV/SPI/CPI/EAC/ETC/VAC/TCPI), API `GET /api/earned-value?day=N`, CSV `/api/export/earned-value.csv`; override `progress`/`actualCost` per elemen via `POST /api/element/update` (tanpa input aktual, CPI = 1,0 by construction). Tab **Programme** punya toggle **Current / Baseline** + **Capture baseline** / **Reset baseline** dengan summary Completion & Total cost baseline→current (Δ hari/wks, Δ Rp, ±%); cash flow ikut mode baseline (`POST /api/baseline`, `POST /api/baseline/reset`). Panel elemen menampilkan **Drawing ref** (chip sheet → tab Drawings) dan **Cost plan ref** (package · NRM1, `GET /api/element/refs?id=`). Tab **Drawings** punya review **Agree / Clear / Reset** per sheet dengan badge tab (`✓` agreed, `C` cleared), ringkasan `x/10 agreed · y cleared · z pending`, API `GET/POST /api/sheets/review` + `POST /api/sheets/review/reset`, dan export `/api/export/sheets-review.csv`.
- **Parametric** — slider lebar/kedalaman/kamar/dinding/atap/jalan/tangga/kolom + toggle furnitur & sunlight; auto-apply (debounce) membangun ulang desain deterministik secara live. Preset siap pakai lewat command palette.
- **Layers** — toggle visibilitas per layer di plan dan 3D + preset paket **Structure / Envelope / Fit-out / All**.
- **Inspector** — klik elemen di 3D atau plan untuk melihat material, fase, jadwal, biaya, dan mengedit parameter (tinggi dinding, pitch atap, lebar jalan, dll.) lalu Apply.
- **Camera & Lighting** — slider azimuth/elevasi/zoom, preset Iso/Top/Front/Eye/Dusk, auto-rotate, drag-orbit + scroll-zoom, dan slider **jam 0–24** untuk lighting/sky deterministik (siang → dusk → malam).
- **Tab 4D/5D** — **Gantt 4D** (38 aktivitas, klik bar untuk lompat hari + pilih elemen), **cash flow S-curve 5D** dengan marker hari aktif, **quantity takeoff** (luas lantai, dinding netto, bata 60/m², beton, baja, kayu, kaca, genteng, aspal, atap, jalan, pintu/jendela, tangga, furnitur) + confidence & review flags, dan **BOM / cut list**.
- **Construction Sheets** — 6 lembar deterministik (A-001 Cover, A-101 Floor Plan, A-102 Roof Plan, A-201 Elevations, A-301 Takeoff & Cost, A-302 BOM/Cut List) dalam SVG + HTML siap print → PDF.
- **Roof framing lite (v1.38.0)** — `src/core/roof-framing.js`: `TRUSS_DEFAULTS` (`spacingMm: 600`, `memberW: 90`, `memberH: 200`, `timberDensityKgM3: 500`, `maxTrusses: 200`, `minSpanMm: 600`, `layer: "S-TRUSS"`, `hashLen: 12`), `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers` (tie + 2 rafter + king post), `roofFraming`, `roofFramingSummary` (hash 12 hex SHA-256 pure JS), `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`; tool `selm.roof.framing` + `selm.roof.framing.add`, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` (attachment `selm-roof-framing.csv`) + `POST /api/roof-framing/add`, kartu Basis `#m5-roofframe` + 3 catatan jujur, takeoff `trussCount`/`trussMemberCount`/`trussLengthM`/`trussVolumeM3`/`trussMassKg` + BOM `Rangka atap kayu`, `tests/roof-framing.test.js` 5/5 (root 216 → 221/221). Demo `selm.parametric.update {w:11000}`: 20 truss / 80 anggota / 420260.616 mm / 7.5647 m³ / 3782.35 kg / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfb…`; spacing 1200 → 10/40/3.7823 m³; bump versi 1.38.0 + docs rilis + rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`); jujur: generator geometri + takeoff kasar gable saja, bukan desain struktur, tanpa sambungan/bracing/gording/penutup atap.
- **diffDesigns lokal (v1.37.0)** — `src/core/diff-designs.js`: `DIFF_DEFAULTS` (`fields: ["type","name","layer","material","phase","params","solids"]`, `hashLen: 12`, `baselineKey: "design-baseline"`), `diffFields`, `elementDigest` (12 hex sha256; `wall_0001` `d34c1d64e4c0`), `diffDesigns` (added/removed/changed + fields + before/after, urut id), `designDiffSummary` (hash 12 hex baris `+id`/`-id`/`~id:fields`; self-diff `e3b0c44298fc`), `diffDesignsCSV` (header `change,id,fields`; mutasi 4 baris 75 B), `validateDesignDiff`, `hasDesignDiff`; baseline di `project.artifacts["design-baseline"]` (salinan desain, tanpa file disk/clock); tool `selm.diff.baseline` + `selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`), kartu Basis `#m5-diff` + `#btn-diff-baseline` + `#btn-diff-run` + `#diff-table` + catatan jujur, `tests/diff-designs.test.js` 5/5 (root 211 → 216/216). Demo house 27 elemen: self-diff 0/0/0 hash `e3b0c44298fc`; mutasi 1 ubah + 1 hapus + 1 tambah → 1/1/1 hash `760f4dc7849d`; `parametric.update {w:11000}` 27 → 38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`); jujur: diff data elemen per id — bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge, baseline hanya salinan memori.
- **Rule check lite / IDS subset (v1.36.0)** — `src/core/rule-check.js` memeriksa 6 aturan tetap R01–R06: `RULE_DEFAULTS` (`minWallHeightMm: 2400`, `minDoorWidthMm: 800`, `minWindowWidthMm: 600`, `minRoomAreaM2: 3.0`, `minBedroomAreaM2: 6.0`), `RULE_HONESTY_NOTES`, `RULE_SET`, `roomBoxes` (bbox polygon lantai 4 titik), `ruleChecks` (tinggi dinding, lebar pintu, lebar jendela, luas ruang, awalan layer, material dikenal), `rulesSummary` (hash 12 hex sha256 `JSON.stringify(results)`), `ruleCheckToCSV` (header `rule,title,severity,element,detail,ok`), `validateRuleCheck`; tool `selm.rules.check` (`{format:"summary"|"csv"}`), API `GET /api/rule-check` + `GET /api/rule-check.csv` (attachment `selm-rule-check.csv`), kartu Basis `#m5-rulecheck` + `#btn-rule-check` + tautan CSV + 3 catatan jujur, `tests/rule-check.test.js` 5/5 (root 211/211). Demo house 27 elemen: **79 cek, 78 lolos, 1 gagal** (`wall_0005` pintu 700 mm < 800), hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`; rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`); jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas.
- **BCF 2.1 lite export (v1.35.0)** — `src/core/bcf.js` topik dari clash AABB + sheet review `cleared`: `BCF_DEFAULTS` (`version: "2.1"`, `stamp: "1970-01-01T00:00:00"`, `maxTopics: 200`, `scale: 1.0`, `aspect: 1.7777778`), `BCF_HONESTY_NOTES`, `bcfGuid` (sha256 `selm-bcf:` → GUID `8-4-4-4-12`), `bcfTopicsFromClashes` (31 clash demo house → 31 topik), `bcfTopicsFromReview` (`Sheet A-101 cleared`), `bcfViewpoint` (OrthogonalCamera + Selection `IfcGuid`), `bcfMarkupXML` (escape XML), `bcfFromDesign` (zip store-only via `zipStore` dari `step-3mf.js`: `bcf.version` + `<guid>/markup.bcf` + `<guid>/viewpoint.bcfv`), `bcfSummary` (hash 12 hex), `validateBcf`; tool `selm.bcf.export` (+ `{format:"bcf"}` base64), API `GET /api/bcf/summary` + `GET /api/export/bcf` (attachment `selm-issues.bcf`), kartu Basis `#m5-bcf` + `#btn-bcf-build`, `tests/bcf-lite.test.js` 5/5 (root 206/206). Demo house 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; review `A-101 cleared` 1 topik / 3 entri / 1.697 B / hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B / hash `b98b9d57c30e`; `maxTopics: 2` → `truncated: true`; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.; jujur: BCF 2.1 lite, bukan GUID IFC asli, tanpa snapshot PNG/komentar bertingkat/DocumentReference/federasi IFC/BCF API/import; id elemen SELM di `IfcGuid` (pemetaan lite).
- **Clash detection deterministik (v1.34.0)** — `src/core/clash.js` AABB antar elemen: `CLASH_DEFAULTS` (`tolMm: 1`, `minOverlapMm3: 1000`, `ignoreTypes: ["label"]`, `ignoreLayers: ["A-ANNO"]`, `maxPairs: 20000`), `elementBox`, `findClashes` (urut `a|b`, id `clash_0001…`), `clashSummary` (hash 12 hex sha256 kanonik), `clashToCSV` (`clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`), `clashBoxes`, `validateClash`; tool `selm.clash.check` (+ `{csv:true}`), API `GET /api/clash-check` + `GET /api/export/clashes.csv`, kartu Basis `#m5-clash` + `#btn-clash-run`, `tests/clash-detection.test.js` 5/5 (root 201/201). Demo house 27 elemen → 22 ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³**, terbesar `wall_0002|wall_0011` 1.377.600.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; rilis `v1.34.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (detail `docs/release-notes/v1.34.0.md`); jujur: AABB saja, bukan mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding termasuk.
- **Steel connections lite (v1.33.0)** — `src/core/steel-connections.js` deteksi joint ujung balok → kolom terdekat (toleransi 300 mm), end plate 200×200×10 + 4× M16×40 per joint, massa pelat/baut, CSV potongan `piece,kind,profile,length_mm,qty,mass_kg`, elemen `conn` layer `S-CONN` + blockout pelat, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, package NRM1 `frame`, warning verify non-blocking, tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + `GET /api/export/steel-connections.csv` + `POST /api/steel-connections/add`, kartu Basis `#m5-steelconn` + badge `Joints: N`, `tests/steel-connections.test.js` 5/5 (root 196/196). Referensi 2 joint = 2 pelat / 8 baut / 6,7851 kg (CSV 256 B sha256 `486054f3c5aa…`); rilis `v1.33.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip (detail `docs/release-notes/v1.33.0.md`); jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV potongan bukan DSTV `.nc1` biner.
- **Feature tree deterministik (v1.32.0)** — `src/core/feature-tree.js` pohon fitur read-only deterministik grup layer → elemen (daun urut id, layer tak dikenal alfabetis, `(no layer)`), `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` (hash 12 hex sha256 JSON tree), `featureTreeToCSV` (`path,kind,id,type,count`), `toggleFeatureGroup` (hanya `design.layers[*].visible`); tool `selm.tree.summary`/`selm.tree.toggle`, API `GET /api/feature-tree` + `GET /api/feature-tree.csv` + `POST /api/feature-tree/toggle`, tab **Tree** di 5D Model workspace (search, expand/collapse, Hide/Show, pilih elemen + chip ref), `tests/feature-tree.test.js` 5/5 (root 191/191). Demo house: 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / maxDepth 2 / hash `666b4fe3aa31`; rilis `v1.32.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (tar.gz `772afa38…` 7.393.282 B, zip `963aff0e…` 7.004.917 B); jujur: bukan riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing.
- **PDF export JS (v1.31.0)** — `src/core/pdf-js.js` penulis PDF 1.4 tanpa dependensi (Helvetica base-14, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp); 8 halaman `PAGE_KEYS` (index A-001, plan A-101, elevasi A-201..A-204, section A-301/A-302), `selm.pdf.export`, API `GET /api/export/pdf` + `/api/pdf-js/summary`, kartu `#m5-pdfjs`, `tests/pdf-js.test.js` 5/5 (root 186/186). Lembar garis skematik deterministik, bukan paritas visual `pdf.rs`.

Tool baru: `selm.parametric.update`, `selm.schedule.build`, `selm.schedule.state`, `selm.cost.rates`, `selm.element.update`, `selm.polyhedron.generate`, `selm.takeoff.build`, `selm.cashflow.build`, `selm.sheets.generate`, `selm.autocad.accoreconsole`.

**Share link (lokal/LAN)** — tombol **Share** membuat snapshot read-only (`POST /api/share` → `/s/<id>` HTML mandiri dengan KPI, NRM1 0–13, EVM, review 10 sheet, plan SVG, link `design.json`/`schedule.csv`), daftar share bisa dihapus (`GET /api/shares`, `DELETE /api/share/<id>`). Tanpa auth/hosting — snapshot tersimpan di `dataDir/shares/<id>.json`; untuk akses perangkat lain jalankan `selm web --host 0.0.0.0`, jangan expose ke internet.

**Temporary works** — `selm.temp.add` (scaffold run, tower crane blockout, site cabin store/toilet/office, hoarding) dan `selm.temp.auto` (6 elemen deterministik dari bbox: hoarding, crane, store + toilet, 2 scaffold run) di layer `T-SCAF`/`T-CRANE`/`T-CABIN`/`T-HOARD`; elemen `type: "temp"` ikut takeoff (`tempCount`, `tempM3`, `tempByKind`), schedule fase `sitework`, cost plan package `site` + NRM1 group 0 Facilitating works; API `GET /api/temp-works` + `/api/export/temp-works.csv`, ringkasan Site logistics di tab Basis. Blockout volumetrik untuk biaya/site logistics — bukan analisis struktur atau clash detection.

**MEP / Services** — `selm.mep.add` (duct/pipe/conduit sepanjang path 3D) dan `selm.mep.auto` (4 run deterministik dari bbox desain: HVAC duct, plumbing pipe, electrical conduit, fire main) di layer `M-HVAC`/`M-PLUMB`/`M-ELEC`/`M-FIRE`; elemen `type: "mep"` ikut takeoff (`mepCount`, `mepM3`, `mepByKind`), schedule fase fit-out, cost plan package `hvac`/`publichealth`/`electrical`/`fire` + NRM1 group 5, dan toggle Services di 5D Model.

**Polyhedron Archimedean** — `selm.polyhedron.generate` membangun great rhombicosidodecahedron (truncated icosidodecahedron) terverifikasi topologi: 120 vertex, 180 edge, 62 face (12 decagon + 20 hexagon + 30 square), Euler 2; opsi `addToDesign` menambah elemen layer `A-POLYHEDRON` (ikut schedule + DXF 3DFACE).
Endpoint baru: `GET /api/schedule?day=`, `GET /api/takeoff`, `GET /api/cashflow`, `POST /api/parametric`, `POST /api/rates`, `POST /api/element/update`, `GET /api/export/{schedule.json,schedule.csv,takeoff.json,takeoff.csv,bom.csv,cashflow.csv,sheets.html,sheet-<id>.svg}`.

**AutoCAD 2021**: DXF writer sekarang memakai format **R12 (AC1009, POLYLINE/VERTEX/SEQEND + 3DFACE)** yang sudah diuji dibuka, di-regenerate, di-zoom, dan di-quit bersih oleh `accoreconsole.exe` headless (exit 0). **SketchUp 2026**: sync 84 solids → 84 groups, 8 layer, 7 material, `set_shadow` timezone + screenshot terverifikasi.

Peta lengkap replace 8 video referensi + SUAPP AI/ELF → SELM ada di [`docs/reference-parity.md`](docs/reference-parity.md).

## Integrasi SketchUp + AutoCAD

- **SketchUp 2026**: ekstensi Ruby di `src/bridges/sketchup/`. Jalankan `npm run install:sketchup` untuk menyalin ke folder Plugins. Saat SketchUp dibuka, bridge HTTP lokal aktif di `127.0.0.1:4571` (menu **Plugins → SELM**).
- **AutoCAD 2021**: bridge DXF (offline, tanpa AutoCAD) + COM/accoreconsole di `src/bridges/autocad.js`.
- **Satu sumber kebenaran**: *design graph* JSON (mm) → dikirim sebagai solids ke SketchUp, sebagai DXF ke AutoCAD, dan dirender di web canvas.

## Quick start

```bash
npm test                 # 186 unit + integration tests (node:test)
npm run demo             # bangun rumah contoh, verifikasi, export DXF/SVG, jalankan agent
npm run nano:train       # latih SELM-Nano (109K params) dari nol di CPU
npm run nano:generate    # generate DSL tervalidasi
npm run web              # buka http://127.0.0.1:4580 (AIF canvas)
npm run mcp              # MCP server stdio untuk Capy/Claude/Cursor
npm run install:sketchup # pasang ekstensi ke SketchUp 2026
```

## Struktur

```
src/core/      kernel matematika, solid, generator, DXF, DSL, sunlight, verifier
src/nano/      SELM-Nano: tokenizer, MLP LM, dataset sintetis, training, constrained decode
src/agent/     tool registry, planner deterministik, orchestrator paralel, LLM adapter
src/mcp/       MCP server (stdio + HTTP)
src/bridges/   SketchUp Ruby extension + AutoCAD bridge
src/web/       web UI lokal (AIF canvas)
tests/         node:test
docs/          arsitektur, riset video, riset SUAPP/ELF, roadmap
```

## Lisensi

Apache-2.0 (lihat `LICENSE`).
