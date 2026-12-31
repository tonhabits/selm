# SELM vs Rival Berat — Matriks Kompetitor Hidup

Track ini hidup (arahan owner 30 Des 2026 11:21 WIB): matriks rival CAD/BIM/3D dunia, gap → roadmap,
dan tiap siklus (3–5 turn) minimal satu rival/klaim diperbarui dengan **sumber nyata** (web riset) +
satu peningkatan nyata yang menutup gap. HOME-6 memverifikasi klaim & sumber.

- **Terakhir diperbarui:** 2026-12-31 UTC (Siklus 5 — 6 rival baru: koordinasi/clash, model checking, markup PDF, BCF, data layer, PM — 27 rival + SELM)
- **Sumber harga:** halaman resmi vendor, diakses 2026-12-30/31; USD/EUR list, tanpa pajak, bisa berubah.
- **Prinsip:** tidak ada klaim "setara" tanpa bukti; kekuatan rival diakui jujur; fokus SELM =
  deterministik, local-first, tanpa langganan, CLI/MCP/agent, 5D cost/EVM/NRM1, ekspor/impor terbuka.

## 1. Ringkasan eksekutif

| Rival | Kategori | Model harga (resmi, 2026-12-30) | Kekuatan utama | Status SELM |
| --- | --- | --- | --- | --- |
| **Rhino 9 + Grasshopper** | NURBS/SubD modeling + visual programming | Perpetual US$995 single user; upgrade dari Rhino 8 $595 (promo $395 s/d 1 Mar 2027); trial 90 hari; Grasshopper built-in | NURBS presisi, SubD, Grasshopper algorithmic/parametric, ekosistem plugin | ⚠️ SELM: solid mesh/DSL + parametric generator + **node-graph deterministik ✅ 1.27.0**; **belum** NURBS/SubD, kanvas drag-and-drop, plugin ecosystem |
| **Revit** | BIM authoring | Annual $3,005/yr ($251/bln billed annually); monthly $380; 3-year $9,020 (3 annual payments); tanpa perpetual | BIM penuh, family/parametric, worksharing, IFC export | ⚠️ SELM: 5D cost/EVM/NRM1 + BIM native IFC4 bertipe/PSet/round-trip ✅ 1.28.0; **belum** family editor/worksharing, **belum** sertifikasi buildingSMART |
| **AutoCAD** | 2D/3D CAD drafting | AutoCAD 2027: annual $2,095/yr (~$175/bln); monthly $260; 3-year $6,285 (3 annual payments); API AutoLISP/ObjectARX/.NET/VBA | DWG native, 2D drafting matang, ekosistem LISP | ⚠️ SELM: DXF R12/R2000 + **DWG native root JS ✅ 1.29.0** (AC1032 writer/reader), bridge COM + accoreconsole; **belum** AutoLISP/ObjectARX, **belum** edit DWG in-place |
| **Archicad** | BIM arsitektur | Studio $201/bln ($2,414/yr); Collaborate $237 ($2,840/yr); Max $475 ($5,700/yr) | BIM arsitektur, OPEN BIM/IFC, MEP Designer | ⚠️ SELM: IFC4 bertipe + PSet + round-trip subset SELM ✅ 1.28.0, 5D cost; **belum** OPEN BIM/IFC import umum |
| **SketchUp** | 3D modeling arsitektur | Pro Annual $33.25/bln/user billed annually (~$399/yr); Studio $71.58/bln | Modeling cepat, Ruby API, 3D Warehouse | ✅ SELM punya Ruby extension + sync 84 groups + screenshot + DXF (teruji) + **SKP importer/exporter root JS ✅ 1.29.0** (VFF); ⚠️ belum Ruby API penuh |
| **FreeCAD** | Open-source parametric CAD | Gratis (LGPL-2.1-or-later mayoritas) | Parametric history, BIM Workbench IFC, TechDraw, Python API | ⚠️ SELM: parametric generator + DSL, DXF/SVG/PDF, IFC import subset SELM ✅ 1.28.0, feature tree read-only deterministik ✅ 1.32.0 (grup layer → elemen, search, Hide/Show); **belum** parametric feature tree interaktif sketch/constraint, **belum** IFC import umum |
| **Blender** | 3D DCC/render | Gratis GPL; Python bpy; Cycles | Modeling, Cycles render, script bpy, komunitas besar | ✅ SELM punya **Blender bridge** (`src/bridges/blender.js`, script bpy + headless run opsional, 1.25.0) + path tracer PBR Rust; ⚠️ **belum** render Cycles/.blend native |
| **Tekla Structures** | BIM struktur baja/beton | Subscription Carbon/Graphite/Diamond — **tidak ada list price publik** (via sales lokal); IFC2x3/4/4.3 export | BIM struktur, detailing baja, fabrication | ⚠️ SELM: **steel connections lite ✅ 1.33.0** (end plate 200×200×10 + 4× M16×40, takeoff massa + CSV potongan, `src/core/steel-connections.js`; **bukan** design sambungan struktural/detailing penuh/NC DSTV biner) + klasifikasi IfcBeam/IfcColumn (1.28.0) + stress test 1D balok/kolom + brick grid |
| **Allplan** | BIM/CAD AEC | Ultimate from $404/user/bln (1 bln $606); Basic $140, Concept $241, Professional $299 | BIM AEC, IFC interface, dokumentasi | ⚠️ SELM: 5D cost + BIM native IFC4 bertipe/PSet ✅ 1.28.0; **belum** IFC import umum/MEP engineering |
| **Vectorworks** | BIM/CAD desain | Design Suite $165/bln billed annually ($1,980/yr); monthly $220 | BIM + entertainment/landscape, IFC 2x3/4/4x3 buildingSMART certified | ⚠️ SELM: IFC4 bertipe/PSet/round-trip ✅ 1.28.0; **belum** sertifikasi buildingSMART, **belum** IFC import umum |
| **BricsCAD** | CAD/BIM DWG-native | Ultimate €1,176/yr ex-tax (official store, EUR; USD storefront $1,298/yr); 3-year & perpetual tersedia | DWG native, BIM IFC2x3/4, LISP | ⚠️ SELM: DXF + bridge AutoCAD + IFC4 bertipe/PSet ✅ 1.28.0 + **DWG native root JS ✅ 1.29.0** (AC1032); **belum** LISP |
| **Fusion 360** | Cloud CAD/CAM/CAE/PDM | $85/bln; $680/yr; $680 per 3 thn | Cloud kolaborasi, CAM/CAE/PCB/PDM, parametrics | ⚠️ SELM: local-first, 5D cost, agent; **belum** cloud collaboration, **belum** CAM/CAE |
| **Bentley MicroStation** | CAD/BIM infrastruktur | Starting $2,656/yr (12-month Virtuoso subscription, 1 license + 2 Keys); free trial | 2D/3D infrastruktur, geospatial/GIS, DWG/SHP/point cloud, Bentley MCP Server | ⚠️ SELM: MCP lokal + agent, DWG bridge; **belum** DGN native, **belum** geospatial/point cloud |
| **DraftSight** (Dassault) | 2D CAD DWG murah | Professional $299/yr; Premium $599/yr; Enterprise from $399/yr; trial 30 hari; tanpa versi gratis | DWG/DXF/DGN, AutoLISP, Premium: BIM module + STEP import + 3D | ⚠️ SELM: DXF R12/R2000 + **DWG native root JS ✅ 1.29.0** (AC1032), BIM native IFC4/PSet ✅ 1.28.0, 5D cost; **belum** AutoLISP, **belum** DGN |
| **Bonsai Studio** (Blender add-on) | BIM IFC native gratis/open source | Gratis ("Free forever — Bonsai is free software and always will be"; donasi OpenCollective); Bonsai Studio v0.9.1 alpha | Authoring IFC native di Blender, IfcOpenShell, Python API, drawings/schedules, 4D/5D, COBie/FM | ⚠️ SELM: BIM native IFC4 + PSet + round-trip subset SELM ✅ 1.28.0, 5D cost/EVM, deterministik; **belum** authoring IFC penuh/IfcSpace/Ifc4.3, **belum** Python API parity |
| **Snaptrude** | Cloud BIM + AI design agent | Free $0/bln (200 credits one-time, 1 proyek, tanpa export/BIM mode); Pro $50/bln ($600/yr); Max $100/seat/bln billed yearly; Enterprise custom | AI design agent (prompt → site analysis/massing/LOD 400), cloud collaboration, BIM mode, PDF drawing sheets, daylight/illuminance, Rhino/Revit export | ⚠️ SELM: local-first, BIM native IFC4 + PSet ✅ 1.28.0, 5D cost/EVM/NRM1, deterministik; **belum** AI design agent, **belum** cloud collaboration, **belum** Revit/Rhino direct export |
| **ZWCAD** (ZWSOFT) | CAD 2D DWG-native murah | Perpetual: Standard **$899**, Professional **$1,399**; maintenance opsional mulai **$180/$280 per tahun**; tanpa langganan wajib | DWG/DXF/IFC/DGN, UI mirip AutoCAD, klaim 1,98× lebih cepat dari AutoCAD untuk drafting 2D | ⚠️ SELM: DXF R12/R2000 + **DWG native AC1032 ✅ 1.29.0**; **belum** DGN, **belum** AutoLISP, **belum** UI drafting 2D |
| **GstarCAD 2027** (Gstarsoft) | CAD DWG-native (Windows/Mac/Linux) | Subscription **$209/yr** Standard, **$279** Professional, **$314** Premium; perpetual **$524 / $664 / $784** (list $749/$949/$1,120); promo s/d 31 Des | DWG/DXF/DWT R12+, API LISP/.NET/VBA, versi Linux & Mac | ⚠️ SELM: DWG AC1032 ✅ 1.29.0, CLI/MCP jalan di Linux; **belum** LISP/.NET, **belum** GUI CAD penuh |
| **QCAD Professional** (RibbonSoft) | 2D CAD terjangkau (open source + Pro) | Pro **$48** perpetual (1 tahun update, perpanjangan 70% harga); QCAD/CAM $128; versi komunitas gratis (GPL) | 2D CAD presisi, DXF native, script ECMAScript, Windows/macOS/Linux | ⚠️ SELM: DXF R12/R2000 ✅, PDF plot, CLI/MCP; **belum** UI drafting 2D lengkap, **belum** CAM |
| **Chief Architect Premier** | Desain rumah residensial + construction documents | **$1,995/yr** billed annually ($166.25/bln, hemat 27%); monthly **$229**; trial 2 minggu tanpa print/save/export | Smart objects (dinding, atap, framing stick/truss otomatis), materials list, site plan/elevation/section, katalog pabrikan | ⚠️ SELM: parametric house generator, 5D cost/EVM/NRM1, PDF sheets; **belum** smart object katalog pabrikan, **belum** framing otomatis |
| **Sweet Home 3D** | Desain interior/rumah gratis | Gratis **GPL v2+** (versi berbayar di App Store/Microsoft Store dengan 10.000+ model); v7.5 | 2D+3D simultan, katalog furnitur, render foto + video (cahaya/matahari), ekspor PDF/vektor/3D, plugin Java, 29 bahasa, Windows/macOS/Linux/iOS/Android | ⚠️ SELM: 3D view + PDF plot + 5D cost + walkthrough first-person JS ✅ 1.20.0; **belum** katalog furnitur, **belum** render video photorealistic |
| **Navisworks Manage** (Autodesk) | Koordinasi BIM / clash detection | Manage **$2,835/yr** (bulanan $355, 3 thn $8,500); Simulate **$1,145/yr** (bulanan $145, 3 thn $3,440); **Freedom** viewer gratis (NWD/DWF, Windows) | Clash Detective, TimeLiner 4D, Quantification 2D+3D, agregasi NWD/NWF multi-format, BIM 360 integration | ⚠️ SELM: **clash detection deterministik ✅ 1.34.0** (AABB antar elemen, CSV, `src/core/clash.js`, root 201/201; **bukan** mesh eksak/federasi NWD); **belum** 4D TimeLiner, **belum** NWD; punya 3D view + takeoff/5D + hash deterministik sebagai fondasi |
| **Solibri** (Nemetschek) | BIM QA / rule-based model checking | Named license per tahun: Starter **€99**, Essential **€1,428**, Advanced **€2,109**, Premium **€2,772**; legacy Office/CheckPoint/Anywhere/Site tidak dijual lagi ke pelanggan baru | Rule-based model checking, clash detection matrix, IDS, BCF issue + CDE, WebChecker, point cloud checking, Security+ air-gapped | ⚠️ SELM: **clash detection deterministik ✅ 1.34.0** (AABB, CSV; bukan clash matrix/rule checking penuh); **belum** rule-based checking/IDS/BCF; punya IFC4 bertipe + PSet + `validate*` (1.28.0) sebagai fondasi |
| **Bluebeam Revu** | Markup/measure PDF + kolaborasi dokumen | Per user billed annually: Basics **$260**, Core **$330**, Complete **$440**, Max **$590** (harga intro) | Markup PDF 2D/3D, measure perimeter/count/volume, overlay/compare drawing, Studio collaboration, Quantity Link Excel, Batch Link/Slip Sheet, AI via MCP (Max) | ⚠️ SELM: PDF sheet set JS ✅ 1.31.0 + takeoff/quantity + 5D cost; **belum** markup/annotasi, **belum** compare drawing, **belum** kolaborasi multi-user |
| **BIMcollab Zoom** | Clash + issue management (BCF) | Zoom Single **€60/user/bln** (tahunan, bulanan €105); Zoom Floating **€96** (tahunan) / €168 bulanan; tier gratis (lihat IFC/point cloud + BCF) | BCF issue management + BCF API, clash detection lokal & shared project, IDS property checking, Smart Views/properties, CDE integrations | ⚠️ SELM: **clash detection deterministik ✅ 1.34.0** (AABB, CSV; bukan clash box auto-update); **belum** BCF; punya elementId deterministik + PSet sebagai fondasi |
| **Speckle** | Open AEC data layer / versioning | Free "Explore": 5 proyek, ≤10 user, 100 versi, riwayat 30 hari, semua importer/connector; **Custom Plans** via quote (unlimited proyek/user, SSO, CDE integrations, Automate); gratis untuk student/educator; komponen inti open source + bisa self-host | Data layer netral objek, connector multiproduk, versioning + history, model validation (beta), Automate, viewer/embed | ⚠️ SELM: local-first + hash/bytes deterministik (elementId, IFC/DWG/SKP) sebagai fondasi versioning; **belum** cloud data layer, **belum** diff/automation |
| **Procore** | Project management konstruksi | **Tidak ada price list publik** — "upfront annual fee by product based upon your Annual Construction Volume (ACV)", unlimited user/data/24-7 support; Field Productivity dihitung per FTE; >3 juta user | Manajemen proyek/RFI/submittal/dokumen, kolaborasi owner–GC–sub, integrasi ERP | ❌ SELM: di luar fokus (5D cost/EVM/NRM1 + cashflow, bukan PM/RFI); gap P3 |
| **SELM (acuan)** | Deterministic CAD/BIM companion | Open source / lokal, tanpa langganan | Deterministik mm, DSL + verifier + critic loop, 5D Model, CLI/MCP/agent, Rust path tracer PBR, BIM native IFC4 + PSet + round-trip subset SELM, DWG native AC1032 + SKP VFF root JS, walkthrough/critic/data-viz/brick-by-brick/texture PBR/node-graph JS, rilis Linux/Windows | — |

## 2. Detail per rival

### 2.1 Rhino 9 + Grasshopper (McNeel) — prioritas #1 algorithmic modeling
- **Kekuatan:** NURBS presisi, SubD, Grasshopper built-in (node-based algorithmic/parametric modeling), ekosistem plugin (Ladybug, Karamba, dll), perpetual license tanpa langganan.
- **Format file:** `.3dm` native, import/export STEP/IGES/OBJ/STL/DXF/DWG/IFC (via plugin/opsi), glTF.
- **Fitur kunci:** NURBS surfaces/solids, SubD, Grasshopper canvas + solver, scripting Python/C#/VB, rendering (Cycles/Rhino Render).
- **SELM sudah setara:** deterministik mm + hash, DSL teks + compiler/verifier, parametric generator (rumah, dinding, atap, jalan, kolom/balok/tangga), **visual programming node-graph ✅ 1.27.0** (`src/core/nodegraph.js`: 10 tipe node, evaluator deterministik, graph contoh 14 node/29 edge → 4 wall + 1 floor, hash `a0e05b5fa702`, tool/API/kartu `#m5-nodegraph`), model export GLB/OBJ/STL/IFC4, texture PBR + env map prosedural (1.24.0), CLI/MCP/agent.
- **SELM belum:** NURBS/SubD modeling, kanvas node-graph drag-and-drop + plugin ecosystem, render Cycles penuh, STEP import (export STEP AP214 + 3MF ✅ 1.30.0).
- **Gap + prioritas:** **P0** visual programming node-graph ✅ 1.27.0 (lanjutan: kanvas drag-and-drop, P1); **P1** NURBS/SubD lite (kurva/surface dasar + evaluasi); **P2** STEP AP214 export ✅ 1.30.0, STEP import belum.
- **Sumber:** https://www.rhino3d.com/en/9/ · https://www.rhino3d.com/en/sales/north-america/United_States/ · https://www.rhino3d.com/features/grasshopper/ (diakses 2026-12-30; diverifikasi ulang via web search 2026-12-30: $995 perpetual, upgrade $595/$395 promo s/d 1-Mar-2027, trial 90 hari).

### 2.2 Revit (Autodesk) — prioritas #1 BIM authoring
- **Kekuatan:** BIM authoring penuh, family/parametric, worksharing, dokumentasi otomatis, IFC export, AEC Collection.
- **Format file:** `.rvt` native, IFC2x3/IFC4 export, DWG/DXF, PDF, gbXML, NWC via plugin.
- **Fitur kunci:** BIM authoring, family editor, worksharing, schedules/quantities, MEP/struktur.
- **SELM sudah setara:** 5D cost + EVM + NRM1 + takeoff + BOM, 10 construction sheets, schedule/Gantt/cash flow, **BIM native IFC4 bertipe ✅ 1.28.0** (`IfcWall`/`IfcSlab`/`IfcDoor`/`IfcWindow`/`IfcColumn`/`IfcBeam`/`IfcRoof`/`IfcStair`/`IfcRailing` + `Pset_WallCommon`/`Pset_SlabCommon`/`Pset_SELMCommon` + round-trip subset SELM), IFC4 lite proxy default tetap ada, GLB/OBJ/STL, driver briefing/bid proposal/landing/critic/data-viz.
- **SELM belum:** IFC import umum (IfcSpace/IfcOpening/gaya/unit lain), worksharing/cloud, family editor, sertifikasi buildingSMART.
- **Gap + prioritas:** **P0** sudah diimplementasikan 1.28.0 (`docs/bim-ifc-native.md`); sisa **P1** IFC import umum + worksharing lokal (file-lock/merge deterministik); **P2** cloud opsional + sertifikasi buildingSMART.
- **Harga (terverifikasi ulang siklus 2):** monthly $380; annual $3,005/yr ($251/bln billed annually); **3-year $9,020** (3 annual payments) — dikonfirmasi FAQ resmi Autodesk dan halaman compare Revit vs Revit LT.
- **Sumber:** https://www.autodesk.com/solutions/revit-subscription-faq · https://www.autodesk.com/products/revit/compare · https://www.autodesk.com/products/revit/buy (diakses 2026-12-30).

### 2.3 AutoCAD (Autodesk)
- **Kekuatan:** DWG native, drafting 2D matang, AutoLISP/ObjectARX/.NET/VBA.
- **Format:** DWG, DXF, PDF, DWF, NWC.
- **SELM sudah setara:** DXF R12/R2000 baca/tulis + 3DFACE, **DWG native root JS ✅ 1.29.0** (`src/core/dwg-native.js`: AC1032 writer/reader di atas engine deterministic, round-trip demo 27 elemen/42 solid/336 v/262 f, bounds 10150×8150×2950 mm), bridge COM + accoreconsole headless (DXF R12 dibuka/regenerate/zoom/quit exit 0), SVG/PDF plot (Rust), layer/material/material palette, element graph.
- **SELM belum:** AutoLISP, ObjectARX/.NET API, dynamic block/annotasi lengkap, edit DWG in-place.
- **Gap + prioritas:** **P1** DWG native selesai 1.29.0 (`docs/dwg-native.md`); **P2** AutoLISP subset evaluator.
- **Harga (terverifikasi siklus 3):** rilis terbaru **AutoCAD 2027**; annual **$2,095/yr** untuk 1 user (pay annually), monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments); sumber resmi Autodesk buy + FAQ subscription.
- **Sumber:** https://www.autodesk.com/products/autocad/buy · https://www.autodesk.com/solutions/autocad-subscription-faq · https://aps.autodesk.com/developer/overview/autocad-api (diakses 2026-12-30).

### 2.4 Archicad (Graphisoft/Nemetschek)
- **Kekuatan:** BIM arsitektur matang, OPEN BIM/IFC, MEP Designer, BIMcloud.
- **Format:** `.pln` native, IFC/OPEN BIM, DWG/DXF, PDF, gbXML.
- **SELM sudah setara:** 5D cost/EVM/NRM1, 10 sheets, BIM native IFC4 bertipe/PSet + round-trip subset SELM ✅ 1.28.0, takeoff/BOM.
- **SELM belum:** IFC import umum/OPEN BIM penuh (IfcSpace/IfcOpening/gaya), MEP Designer setara, cloud.
- **Gap + prioritas:** **P1** IFC import umum + OPEN BIM; **P2** MEP layout sudah ada (blockout volumetrik) → belum engineering MEP.
- **Sumber:** https://www.graphisoft.com/en-us/pricing/ · https://helpcenter.graphisoft.com/user-guide-chapter/85657/ (diakses 2026-12-30).

### 2.5 SketchUp (Trimble)
- **Kekuatan:** modeling 3D cepat, Ruby API, 3D Warehouse, ekosistem arsitektur.
- **Format:** `.skp` native, DAE/OBJ/STL/GLB/DXF, IFC via plugin.
- **SELM sudah setara:** Ruby extension SketchUp 2026 + sync 84 groups + screenshot + DXF export (teruji), **SKP importer/exporter root JS ✅ 1.29.0** (`src/core/skp-import.js`: VFF via openskp deterministic, round-trip demo 27 elemen/42 solid/336 v/262 f, atribut layer/material/type pulih), SKP recovery JS (openskp, Node recovery bridge; Rust CLI/GUI mendelegasikan ke bridge), GLB/OBJ/STL/IFC4 JS, walkthrough/critic/landing JS.
- **SELM belum:** Ruby API penuh, tekstur/gambar, dynamic components/scenes/LayOut, edit `.skp` in-place, 3D Warehouse.
- **Gap + prioritas:** **P1** SKP importer root JS selesai 1.29.0 (`docs/skp-import.md`); **P2** Ruby API parity subset.
- **Sumber:** https://sketchup.trimble.com/en/plans-and-pricing · https://ruby.sketchup.com/ (diakses 2026-12-30).

### 2.6 FreeCAD (open source)
- **Kekuatan:** parametric history, BIM Workbench IFC, TechDraw, Python API, gratis LGPL-2.1-or-later.
- **Format:** FCStd, IFC, STEP, IGES, DXF/DWG, SVG, PDF.
- **SELM sudah setara:** parametric generator + DSL, DXF/SVG/PDF, GLB/OBJ/STL/IFC4, CLI/MCP/agent, gratis/open.
- **SELM sudah:** feature tree deterministik read-only ✅ 1.32.0 (`src/core/feature-tree.js`, tab `Tree` di 5D Model; grup layer → elemen urut id, search, Hide/Show, CSV, hash 12 hex) — **bukan** riwayat parametrik sketch→pad→pocket.
- **SELM belum:** parametric feature tree interaktif dengan sketch solver/constraint/replay rebuild (sketch→pad→pocket), IFC import BIM Workbench, STEP/IGES import (export STEP AP214 + 3MF ✅ 1.30.0).
- **Gap + prioritas:** **P1** feature tree deterministik read-only ✅ 1.32.0; **P1** steel connections lite ✅ 1.33.0 (end plate + baut, takeoff + CSV potongan); **P2** STEP import/export (export ✅ 1.30.0; import belum).
- **Sumber:** https://wiki.freecad.org/License · https://wiki.freecad.org/BIM_Workbench (diakses 2026-12-30).

### 2.7 Blender (Blender Foundation)
- **Kekuatan:** DCC 3D lengkap, Cycles render, Python bpy, komunitas besar, gratis GPL.
- **Format:** `.blend`, glTF/GLB, OBJ, STL, FBX, IFC via addon.
- **SELM sudah setara:** **Blender bridge ✅ 1.25.0** (`src/bridges/blender.js`: script bpy deterministik `from_pydata` + Principled BSDF, 22 objek ber-solid, headless run opsional `--background --python`, script-only tanpa Blender), path tracer PBR Rust, GLB/OBJ/STL/IFC4 JS, texture PBR + env map prosedural JS (1.24.0), brick-by-brick.
- **SELM belum:** render Cycles/EEVEE, `.blend` native, full DCC modeling.
- **Gap + prioritas:** **P1** ekspor `.blend`/glTF material texture embedding; **P2** render Cycles (di luar fokus; path tracer PBR Rust sudah ada).
- **Sumber:** https://www.blender.org/about/license/ (diakses 2026-12-30).

### 2.8 Tekla Structures (Trimble)
- **Kekuatan:** BIM struktur baja/beton, detailing, fabrication, IFC2x3/4/4.3 export ke Trimble Connect.
- **Format:** native Tekla, IFC2x3/4/4.3, DWG/DXF, NC/DSTV, PDF.
- **SELM sudah setara:** **steel connections lite ✅ 1.33.0** (`src/core/steel-connections.js`: end plate 200×200×10 + 4× M16×40 per joint, deteksi joint ujung balok → kolom, takeoff massa, CSV potongan `piece,kind,profile,length_mm,qty,mass_kg`, elemen `conn` layer `S-CONN`, package `frame`; root 196/196), stress test 1D balok/kolom Euler, brick-by-brick grid, 5D cost/BOM, IFC4 lite.
- **SELM belum:** BIM struktur/detailing penuh, design sambungan struktural (geser baut/tarik pelat/las/momen), fabrikasi NC/DSTV biner (`.nc1`), IFC struktur penuh.
- **Gap + prioritas:** **P1** steel connections lite ✅ 1.33.0 (takeoff geometrik + CSV potongan; sisa: design sambungan penuh + NC/DSTV biner); **P1** IFC structural entities (`IfcBeam`/`IfcColumn`) ✅ 1.28.0; **P2** IFC struktur penuh/IfcSpace/IfcOpening.
- **Harga:** **tidak ada list price publik** di halaman resmi (Carbon/Graphite/Diamond via sales lokal) — jangan kutip angka tanpa sumber.
- **Sumber:** https://www.trimble.com/en/products/tekla/structures/subscription · https://help.trimble.com/doc/tekla-structures/2026/int_exporting_into_ifc (diakses 2026-12-30).

### 2.9 Allplan (Nemetschek)
- **Kekuatan:** BIM AEC, IFC interface, dokumentasi, MEP.
- **Format:** Allplan native `.ndw`/`.npl`, IFC, DWG/DXF, PDF.
- **SELM sudah setara:** 5D cost/EVM/NRM1, 10 sheets, BIM native IFC4 bertipe/PSet + round-trip subset SELM ✅ 1.28.0, takeoff.
- **SELM belum:** IFC import umum, MEP engineering, sertifikasi buildingSMART.
- **Gap + prioritas:** **P1** IFC import umum/OPEN BIM; **P2** MEP engineering (setelah blockout volumetrik).
- **Sumber:** https://www.allplan.com/en-US/shop/products/allplan/allplan-ultimate · https://help.allplan.com/Allplan/2026-0/1034/Allplan/54320.htm (diakses 2026-12-30).

### 2.10 Vectorworks (Nemetschek)
- **Kekuatan:** BIM + entertainment/landscape, IFC 2x3/4/4x3 buildingSMART certified.
- **Format:** `.vwx` native, IFC2x3/4/4x3, DWG/DXF, PDF, OBJ (glTF/GLB hanya via debug menu/unsupported resmi).
- **SELM sudah setara:** BIM native IFC4 bertipe/PSet + round-trip subset SELM ✅ 1.28.0, IFC4 lite, 5D cost, 10 sheets, DXF/SVG/PDF, GLB/OBJ/STL.
- **SELM belum:** sertifikasi buildingSMART, IFC import umum.
- **Gap + prioritas:** **P2** target sertifikasi buildingSMART IFC2x3 CV2.0/IFC4 RV1.2; **P1** IFC import umum; **P2** modul entertainment/landscape.
- **Sumber:** https://www.vectorworks.net/en-US/design-suite/buy · https://app-help.vectorworks.net/2026/eng/VW2026_Guide/IFC/Concept_IFC_overview.htm (diakses 2026-12-30).

### 2.11 BricsCAD (Bricsys)
- **Kekuatan:** DWG native, BIM IFC2x3/4, LISP, harga lebih rendah dari AutoCAD.
- **Format:** DWG/DXF, IFC2x3/4, PDF, STEP.
- **SELM sudah setara:** DXF R12/R2000, **DWG native root JS ✅ 1.29.0** (AC1032), bridge AutoCAD, BIM native IFC4 bertipe/PSet + round-trip subset SELM ✅ 1.28.0, 5D cost.
- **SELM belum:** IFC import umum, LISP.
- **Gap + prioritas:** **P1** DWG native selesai 1.29.0 (`docs/dwg-native.md`); **P2** IFC import umum (subset SELM sudah 1.28.0).
- **Harga (terverifikasi ulang siklus 2):** halaman resmi Bricsys store (`bricsys.com/store/bricscad/configurator?p=BricsCAD+Ultimate`, redirect ke toko resmi `bricscad.octave.com`) menampilkan **€1,176/yr** (International EUR, ex-tax) untuk 1-year subscription; storefront USD menampilkan **$1,298/yr**; opsi 3-year subscription dan perpetual/lifetime tersedia (harga 3-year/perpetual tidak dikutip di sini karena tampil per region).
- **Sumber:** https://www.bricsys.com/store/bricscad/configurator?ld=12&lv=1&p=BricsCAD+Ultimate · https://bricscad.octave.com/bricscad/ultimate · https://help.bricsys.com/en-us/document/bricscad-bim/project-collaboration/ifc-import-and-export-in-bricscad (diakses 2026-12-30).

### 2.12 Fusion 360 (Autodesk)
- **Kekuatan:** cloud kolaborasi, CAM/CAE/PCB/PDM, parametric, ekosistem Autodesk.
- **Format:** native Fusion, STEP/IGES/OBJ/STL/3MF, DXF.
- **SELM sudah setara:** local-first, 5D cost/EVM, agent/CLI/MCP, GLB/OBJ/STL, deterministic geometry.
- **SELM belum:** cloud collaboration, CAM/CAE, PCB/PDM (3MF/STEP export ✅ 1.30.0).
- **Gap + prioritas:** **P2** 3MF/STEP export ✅ 1.30.0; **P2** cloud sync opsional (tetap local-first); **P3** CAM/CAE di luar fokus.
- **Sumber:** https://www.autodesk.com/products/fusion-360/buy (diakses 2026-12-30).

### 2.14 Bentley MicroStation (Bentley Systems) — infrastruktur
- **Kekuatan:** CAD/BIM infrastruktur (jalan, jembatan, sipil), konteks geospasial/GIS, point cloud/reality mesh, dukungan DWG/SHP tanpa konversi, Bentley MCP Server (AI agent).
- **Format:** `.dgn` native, DWG, SHP, point cloud, iModel/iTwin.
- **SELM sudah setara:** CLI/MCP/agent lokal, DXF/DWG bridge, IFC4 lite, 5D cost.
- **SELM belum:** DGN native baca/tulis, geospatial/GIS/point cloud, iModel/digital twin.
- **Gap + prioritas:** **P2** DGN reader/export lite; **P2** geospatial context opsional (tetap local-first).
- **Harga:** mulai **$2,656.00 USD** per 12-month Virtuoso subscription (1 license + 2 Keys untuk training/services); free trial; akses edukasi gratis.
- **Sumber:** https://www.bentley.com/en/products/microstation/ (diakses 2026-12-30; diverifikasi via web fetch 2026-12-30).

### 2.15 DraftSight (Dassault Systèmes) — 2D CAD DWG murah
- **Kekuatan:** 2D CAD DWG/DXF/DGN, AutoLISP, harga rendah, Premium punya BIM module + STEP import + 3D; integrasi SOLIDWORKS PDM/CATIA.
- **Format:** DWG, DXF, DGN (export di Premium), STEP import (Premium), PDF.
- **SELM sudah setara:** DXF R12/R2000 baca/tulis, **DWG native root JS ✅ 1.29.0** (AC1032), IFC4 + PSet opsional (1.26.0), 5D cost/EVM, 10 sheets, CLI/MCP/agent.
- **SELM belum:** AutoLISP subset, DGN, STEP import.
- **Gap + prioritas:** **P1** DWG native selesai 1.29.0 (`docs/dwg-native.md`); **P1** AutoLISP subset; **P2** STEP/3MF export ✅ 1.30.0, STEP import belum.
- **Harga:** Professional **$299/yr**; Premium **$599/yr**; Enterprise (network) from **$399/yr**; trial 30 hari; tidak ada versi gratis lagi (promo 15% off di cart).
- **Sumber:** https://www.draftsight.com/how-to-buy (diakses 2026-12-30; diverifikasi via web fetch 2026-12-30).

### 2.16 SELM — posisi jujur
- **Unggul:** determinisme mm + hash, local-first tanpa langganan, DSL teks + verifier + critic loop, **visual programming node-graph deterministik** (evaluator + graph contoh, gap P0 ✅ 1.27.0), **BIM authoring native IFC4 + PSet + round-trip impor subset SELM** (gap P0 ✅ 1.28.0: 22 produk/44 PSet/220 properti), **DWG native AC1032 + SKP VFF importer/exporter di root JS** (gap P1 ✅ 1.29.0), **elementId deterministik + hash/byte IFC/DWG/SKP stabil lintas proses** (✅ 1.29.2), **STEP AP214 + 3MF export root JS** (gap P2 ✅ 1.30.0), **PDF export root JS** (gap P2 ✅ 1.31.0: `src/core/pdf-js.js`, lembar garis skematik deterministik, `tests/pdf-js.test.js` 5/5, root 186/186), **feature tree deterministik read-only** (gap P1 ✅ 1.32.0: `src/core/feature-tree.js`, 3 grup/27 elemen demo house, hash `666b4fe3aa31`, tab `Tree`, `tests/feature-tree.test.js` 5/5, root 191/191; bukan riwayat parametrik sketch→pad→pocket/replay rebuild), **steel connections lite** (gap P1 ✅ 1.33.0: `src/core/steel-connections.js`, end plate 200×200×10 + 4× M16×40, 2 joint referensi = 2 pelat/8 baut/6,7851 kg, CSV potongan, `tests/steel-connections.test.js` 5/5, root 196/196; bukan design sambungan struktural/NC DSTV biner), **clash detection deterministik** (gap P1 ✅ 1.34.0: `src/core/clash.js`, AABB 31 clash / 3.8325 m³ demo house, CSV, `tests/clash-detection.test.js` 5/5, root 201/201; AABB saja, bukan mesh eksak/federasi NWD, sudut dinding termasuk), 5D Model (cost/EVM/NRM1/takeoff/BOM), CLI/MCP/agent, Rust path tracer PBR, walkthrough/critic/data-viz/brick-by-brick/texture PBR di JS, rilis Linux `.tar.gz` + Windows `.zip` tiap versi, launcher manager.
- **Belum:** NURBS/SubD, kanvas node-graph drag-and-drop + plugin ecosystem, riwayat parametrik interaktif sketch→pad→pocket/replay rebuild (feature tree read-only ✅ 1.32.0), clash detection mesh eksak/hard-clearance-duplicate/federasi NWD (AABB ✅ 1.34.0), design sambungan baja struktural penuh/NC DSTV `.nc1` biner (steel connections lite ✅ 1.33.0), IFC import umum (IfcSpace/IfcOpening/gaya/unit lain), family editor/worksharing/cloud, sertifikasi buildingSMART, render Cycles, AutoLISP/ObjectARX, fitur SketchUp native lanjutan (tekstur/dynamic components/LayOut/Ruby API penuh), STEP import (export AP214 + 3MF ✅ 1.30.0), PDF visual parity dengan `pdf.rs` (PDF JS ✅ 1.31.0 lembar garis skematik; Rust tetap punya axon/warna/hatch/dimensi), foto/HDRI Poly Haven asli.

### 2.17 Bonsai Studio (Blender add-on, IfcOpenShell) — BIM IFC native gratis
- **Kekuatan:** authoring IFC native di dalam Blender (setiap objek, properti, dan relasi ditulis sebagai IFC asli), dibangun di atas IfcOpenShell, Python API untuk otomasi, drawings/schedules/reports dari model hidup, audit & analisis, structural analysis, MEP systems, costing & scheduling 4D/5D, COBie/FM, Windows/macOS/Linux.
- **Format:** IFC native (standar terbuka via IfcOpenShell; IFC4/IFC4.3), file Blender `.blend`.
- **Harga:** gratis, open source ("Free forever — Bonsai is free software and always will be"; donasi sukarela via OpenCollective). Bonsai Studio v0.9.1 (alpha) per halaman resmi 2026-12-30.
- **SELM sudah setara:** BIM native IFC4 bertipe + PSet + round-trip subset SELM ✅ 1.28.0, 5D cost/EVM/NRM1, deterministik mm + hash, local-first tanpa langganan, CLI/MCP/agent.
- **SELM belum:** authoring IFC penuh (IfcSpace/IfcOpening/klasifikasi/dokumen), IFC4.3, Python scripting parity, 4D/5D terikat ke model IFC lengkap, sertifikasi buildingSMART.
- **Gap + prioritas:** **P1** IFC import umum + IFC4.3; **P2** Python API/scripting parity; **P2** sertifikasi buildingSMART.
- **Sumber:** https://bonsaibim.org/studio.html · https://extensions.blender.org/add-ons/bonsai/ · https://bonsaibim.org/ (diakses 2026-12-30).

### 2.18 Snaptrude — cloud BIM + AI design agent
- **Kekuatan:** AI design agent dari prompt → site analysis, massing, LOD 400 BIM, construction drawings; cloud collaboration/team workspace; BIM mode; drawing sheets ke PDF; daylight & illuminance; BIM library/custom RFAs; direct Rhino/Revit export.
- **Harga resmi (2026-12-30):** Free **$0/bln** (200 credits one-time, 1 proyek, AI design agent, Program & Present, tanpa export, tanpa BIM mode); Pro **$50/bln** ($600 billed yearly; 400 credits/bln, unlimited projects, BIM mode, exports, drawing sheets PDF, design options, daylight/illuminance, tanpa team workspace); Max **$100/seat/bln** billed yearly (1,000 credits/seat/bln, teams & collaboration, license management portal, custom roles, BIM library & custom RFAs, 3 license transfers/tahun); Enterprise **custom** billed yearly (unlimited licenses, SSO/SAML/MFA, Open API, directory sync, premium support).
- **SELM sudah setara:** local-first tanpa langganan, BIM native IFC4 bertipe + PSet + round-trip subset SELM ✅ 1.28.0, 5D cost/EVM/NRM1, deterministik mm + hash, PDF plot Rust, CLI/MCP/agent.
- **SELM belum:** AI design agent/floor plan generation, cloud collaboration/team workspace, direct Rhino/Revit export, BIM library/custom RFA.
- **Gap + prioritas:** **P2** cloud sync opsional (tetap local-first); **P1** IFC import umum; **P2** AI massing opsional; **P3** kolaborasi cloud.
- **Sumber:** https://www.snaptrude.com/pricing (diakses 2026-12-30).

### 2.19 ZWCAD (ZWSOFT) — CAD DWG-native murah, perpetual
- **Kekuatan:** kompatibilitas DWG langsung (baca/tulis/simpan), format industri lain (DXF, DGN, IFC), UI dan perintah mirip AutoCAD sehingga migrasi cepat, Tool Palettes/Design Center/Smart Select/Smart Plot, aplikasi pihak ketiga (Autoturn, CADprofi, Spatial Manager, TCPMDT), klaim vendor **1,98× lebih cepat dari AutoCAD** untuk operasi drafting 2D pada 500+ file DWG (0,017–1.237 MB).
- **Harga resmi (2026-12-30):** perpetual — **ZWCAD Standard $899**, **ZWCAD Professional $1,399**; maintenance tahunan opsional mulai **$180/yr** (Standard) dan **$280/yr** (Professional) untuk update rilis mayor + support; halaman resmi menegaskan "perpetual license, no forced subscription".
- **SELM sudah setara:** DXF R12/R2000 + **DWG native root JS AC1032 (✅ 1.29.0, byte/hash deterministik ✅ 1.29.2)**, 5D cost/EVM/NRM1, CLI/MCP/agent, local-first tanpa langganan.
- **SELM belum:** DGN, AutoLISP/COM penuh, UI drafting 2D interaktif, plugin ekosistem.
- **Gap + prioritas:** **P2** DGN reader lite; **P1** merapikan bridge AutoCAD/accoreconsole (sudah ada, teruji) untuk perintah batch.
- **Sumber:** https://www.zwsoft.com/product/autocad-comparison (diakses 2026-12-30).

### 2.20 GstarCAD 2027 (Gstarsoft) — CAD DWG-native Windows/Mac/Linux
- **Kekuatan:** DWG/DXF/DWT R12 s/d terbaru, perintah mirip AutoCAD, API LISP/.NET/VBA, **versi Linux (Ubuntu/Debian/Astra, AMD64) dan Mac (Apple Silicon M1–M4)** dengan fitur sama, multi-core untuk gambar besar, 100+ tool produktivitas (Auto Layer, Viewport to Layout), GstarCAD Mechanical 2027 + Houseplan 2.0.
- **Harga resmi (2026-12-30, toko resmi FastSpring):** subscription 1 tahun — **Standard $209**, **Professional $279**, **Premium $314**; perpetual — **Standard $524**, **Professional $664**, **Premium $784** (list $749 / $949 / $1,120); promo Natal "up to 30% off" berakhir 31 Des 2026. Premium menambah geometric/dimensional constraints + Parameters Manager; Professional menambah 3D modeling, dynamic block, IFC/STEP/IGES.
- **SELM sudah setara:** DWG native AC1032 ✅ 1.29.0, jalan di Linux (CLI/MCP/web) tanpa langganan, 5D cost/EVM/NRM1, PDF/sheet set.
- **SELM belum:** LISP/.NET/VBA, GUI CAD penuh, IFC/STEP/IGES **import** (export STEP AP214 + 3MF ✅ 1.30.0, `docs/step-3mf-export.md`).
- **Gap + prioritas:** **P1** STEP/3MF export ✅ 1.30.0 (lanjutan: STEP/IGES import); **P3** LISP subset.
- **Sumber:** https://www.gstarcad.net/Eshop · https://www.gstarcad.net/Eshop_sem (diakses 2026-12-30).

### 2.21 QCAD Professional (RibbonSoft) — 2D CAD $48, dual license
- **Kekuatan:** 2D CAD presisi (DXF native), blok/dimensi/layer, scripting ECMAScript/QtScript, Windows/macOS/Linux, **versi komunitas gratis (GPL v3)** dan **Pro proprietary**; ekosistem QCAD/CAM.
- **Harga resmi (2026-12-30, toko QCAD.org):** **QCAD Professional $48** — perpetual, single user, 1 tahun update termasuk (perpanjangan update 70% harga penuh per tahun); **QCAD/CAM $128**; Site License $430; Server License $524 (Scalable Server $1,708); E-Book $39.
- **SELM sudah setara:** DXF R12/R2000 + DXF 3DFACE, PDF plot vektor, CLI/MCP/agent, **gratis/open source (Apache-2.0) tanpa langganan**.
- **SELM belum:** UI drafting 2D interaktif, blok/dimensi otomatis, CAM.
- **Gap + prioritas:** **P2** dimensi otomatis di PDF/SVG; **P3** CAM (di luar fokus).
- **Sumber:** https://qcad.org/prestashop/en/qcad/20-qcad-professional.html · https://qcad.org/prestashop/en/2-home (diakses 2026-12-30).

### 2.22 Chief Architect Premier — desain rumah residensial + construction documents
- **Kekuatan:** smart architectural objects (dinding, pintu/jendela yang memotong dinding, atap otomatis, stairs, framing stick/truss), materials list untuk cut/buy/estimating, site plan, framing plan, section detail, elevation, katalog pabrikan (kabinet, appliance, pintu/jendela, countertop), import denah dari app Chief As-Built, dukungan Windows + Mac, training on-demand.
- **Harga resmi (2026-12-30):** **Premier $1,995/yr** billed annually (**$166.25/bln**, hemat 27%) atau **$229/bln**; promo tahun pertama **$995**; trial 2 minggu dengan fitur print/save/export/virtual tour dihapus; rebate upgrade dari Home Designer/legacy $100–$1,000; lisensi single-user, volume 10+ via sales.
- **SELM sudah setara:** parametric house generator (`selm.house.layout`), 5D cost/EVM/NRM1 + cash flow, PDF sheet set (index/plan/elevation/section) dengan legend + title block, takeoff/BOM, deterministik mm + hash.
- **SELM belum:** smart object katalog pabrikan, framing otomatis (truss/stick), materials list cut/buy, app as-built.
- **Gap + prioritas:** **P2** framing/roof generator; **P2** katalog smart object (prosedural dulu, bukan katalog vendor).
- **Sumber:** https://www.chiefarchitect.com/products/home-design/premier/ · https://www.chiefarchitect.com/software-subscription/ · https://www.chiefarchitect.com/offers/ · https://www.chiefarchitect.com/products/trial.html (diakses 2026-12-30).

### 2.23 Sweet Home 3D — desain interior/rumah gratis (GPL)
- **Kekuatan:** 2D dan 3D simultan (aerial + virtual visitor), dinding lurus/bulat/miring dengan dimensi presisi, pintu/jendela otomatis memotong dinding, katalog furnitur besar (versi berbayar 10.000+ model, versi gratis SourceForge 100–929 model), render photorealistic + video dengan kontrol cahaya/matahari per waktu & lokasi, import blueprint + model 3D + tekstur, ekspor PDF/bitmap/vektor/video/3D, plugin Java, 29 bahasa, Windows/macOS/Linux/iOS/Android + versi online WebGL, v7.5.
- **Harga / lisensi resmi (2026-12-30):** **gratis, GNU GPL v2+** (aplikasi, Furniture/Textures Library Editor, Sweet Home 3D JS); versi berbayar di Mac App Store / Microsoft Store / iOS / Android dengan katalog lebih besar; dokumen hasil boleh dipakai komersial dengan atribusi model pihak ketiga sesuai lisensinya.
- **SELM sudah setara:** 3D view + walkthrough first-person JS (✅ 1.20.0), PDF plot vektor (Rust) + sheet set, 5D cost/EVM/NRM1, texture PBR prosedural, deterministik mm + hash, gratis/open source.
- **SELM belum:** katalog furnitur/model 3D siap pakai, render video photorealistic, plugin Java/ekstensi.
- **Gap + prioritas:** **P2** library furnitur prosedural lite; **P2** render video tur (walkthrough sudah ada, belum merekam mp4).
- **Sumber:** https://www.sweethome3d.com/features/ · https://www.sweethome3d.com/license/ · https://www.sweethome3d.com/download/ (diakses 2026-12-30).

### 2.24 Navisworks Manage (Autodesk) — koordinasi BIM + clash detection
- **Kekuatan:** Clash Detective + manajemen interferensi, agregasi model (Revit/AutoCAD/IFC/point cloud) ke NWD/NWF ringan, TimeLiner 4D + 5D cost roll-up, Quantification 2D (PDF/DWG sheet) + 3D lalu ekspor ke Excel, NWD/DWF publishing, BIM 360 integration; **Navisworks Freedom** viewer gratis untuk pemangku non-BIM (NWD/DWF). Windows-only, tanpa aplikasi lapangan native.
- **Harga resmi (2026-12-30, halaman buy Autodesk):** Manage **$2,835/yr** (bulanan $355, 3 tahun $8,500); Simulate **$1,145/yr** (bulanan $145, 3 tahun $3,440); Freedom gratis. Simulate **tidak** punya Clash Detective.
- **SELM sudah setara:** 3D view + element list, takeoff/BOM, 5D cost/EVM/NRM1 + cashflow, deterministik mm + hash, CLI/MCP/agent lokal, **clash detection deterministik ✅ 1.34.0** (`src/core/clash.js`: AABB antar elemen, 31 clash / 3.8325 m³ demo house, CSV, root 201/201; **bukan** mesh eksak/federasi NWD).
- **SELM belum:** 4D TimeLiner (penjadwalan simulasi), NWD writer, agregasi multi-format, aplikasi mobile lapangan; clash detection baru AABB (bukan mesh eksak/hard-clearance-duplicate).
- **Gap + prioritas:** **P1** clash detection deterministik AABB antar elemen ✅ 1.34.0 (`docs/clash-detection.md`; sisa: mesh eksak/hard-clearance-duplicate/federasi NWD); **P2** NWD (di luar fokus, format proprietary).
- **Sumber:** https://www.autodesk.com/products/navisworks/buy · https://www.autodesk.com/products/navisworks/compare (diakses 2026-12-30).

### 2.25 Solibri (Nemetschek) — BIM QA / rule-based model checking
- **Kekuatan:** rule-based model checking (predefined → rule custom + clash detection matrix), IDS property/data validation, BCF issue management + CDE integrations, WebChecker + Autorun/Superrun (automation-ready), quantity/information takeoff (QTO/ITO), point cloud checking, company extensions, AI assistant (Premium), **Security+** air-gapped.
- **Harga resmi (2026-12-30, store.solibri.com + solibri.com/our-offerings, per tahun per named license, "starting price"):** Starter **€99**, Essential **€1,428**, Advanced **€2,109**, Premium **€2,772**; tersedia named & concurrent; produk legacy (Office/CheckPoint/Anywhere/Site) **tidak dijual lagi** ke pelanggan baru; token package terpisah.
- **SELM sudah setara:** BIM native IFC4 bertipe + PSet (1.28.0) + `validateBIM`/`validate*` deterministik, **clash detection deterministik ✅ 1.34.0** (AABB lite, CSV), takeoff/BOM, 5D cost/NRM1, deterministik mm + hash, tanpa langganan.
- **SELM belum:** rule-based model checking, clash detection matrix, IDS, BCF issue export/import, WebChecker/automation server, point cloud.
- **Gap + prioritas:** **P1** rule check lite + **P1** BCF 2.1 lite export (spec siap `docs/bcf-lite.md` 2026-12-31); **P2** IDS subset.
- **Sumber:** https://store.solibri.com/en · https://www.solibri.com/our-offerings · https://www.solibri.com/products/legacy-products (diakses 2026-12-30).

### 2.26 Bluebeam Revu — markup/measure PDF + kolaborasi dokumen
- **Kekuatan:** markup PDF 2D/3D + measure (length/area/perimeter/count/angle/volume), overlay & compare drawing, Studio collaboration (host/kelola sesi), CAD plug-ins, Quantity Link ke Excel, Batch Link/Batch Slip Sheet/Batch signature & seal, scripting untuk automasi, **Max**: AI (review/compare drawing, multi-view stitching, MCP integration) + Connected Studio Sessions dengan Revit.
- **Harga resmi (2026-12-30, halaman pricing Bluebeam, per user billed annually):** Basics **$260**, Core **$330**, Complete **$440**, Max **$590** (harga intro); semua termasuk Revu Windows desktop + web/mobile.
- **SELM sudah setara:** PDF sheet set deterministik (JS 1.31.0) + takeoff/quantity + BOM + 5D cost, CLI/MCP/agent.
- **SELM belum:** markup/annotasi & measure interaktif di PDF, overlay/compare antar versi gambar, kolaborasi multi-user, batch signing.
- **Gap + prioritas:** **P2** annotasi/markup JSON deterministik di atas sheet PDF (bisa di-`hash`); **P2** compare dua `design` (diff elemen by id).
- **Sumber:** https://www.bluebeam.com/pricing/ (diakses 2026-12-30).

### 2.27 BIMcollab Zoom — clash + issue management berbasis BCF
- **Kekuatan:** BCF issue management (lokal & shared project) + BCF API, clash detection (lokal + shared, clash box auto-update), IDS-based property checking di shared project, Smart Views/Smart properties, list generation, koneksi point cloud (e57/xyz/pts/txt), CDE integrations; **tier gratis** bisa buka IFC + BCF.
- **Harga resmi (2026-12-31, bimcollab.com/plans, per user/bulan):** Zoom Single **€60** (bayar tahunan) / €105 (bulanan); Zoom Floating **€96** (tahunan) / €168 (bulanan), 4 user bisa berbagi lisensi; tier Free terpisah.
- **SELM sudah setara:** elementId deterministik portabel (1.29.2) + PSet IFC4 (1.28.0) + hash/bytes deterministik — fondasi alami untuk issue/topic yang stabil; **clash detection deterministik ✅ 1.34.0** (AABB, CSV, `src/core/clash.js`, root 201/201).
- **SELM belum:** BCF export/import, issue tracker, Smart Views, IDS; clash box auto-update/shared/federasi (clash AABB lite sudah ada).
- **Gap + prioritas:** **P1** `bcfFromClashes` — BCF 2.1 lite (topic + viewpoint + komentar) deterministik, dikaitkan ke `elementId`; **P1** clash detection deterministik AABB ✅ 1.34.0 (sisa: clash box auto-update/shared/federasi — lihat 2.24).
- **Sumber:** https://www.bimcollab.com/en/plans/bimcollab-modelchecking/ (diakses 2026-12-31).

### 2.28 Speckle — open AEC data layer + versioning
- **Kekuatan:** data layer netral objek antar aplikasi (connector multiproduk), versioning + riwayat versi, model validation (beta, configurable) + **Speckle Intelligence** (dashboard/AI layer), **Speckle Automate**, viewer/embed/white-label, CDE integrations (Forma, ProjectWise), SSO + data residency multi-region; komponen inti (server, connector, conversion, viewer) **open source** dan bisa self-host (perubahan model bisnis 2 Feb 2026 beralih dari per-seat ke proyek + usage).
- **Harga resmi (2026-12-30, speckle.systems/pricing):** Free **Explore** — 5 proyek, ≤10 user, 100 versi/workspace, riwayat 30 hari, semua importer/connector, dashboard unlimited, akses awal Speckle Intelligence, support komunitas, storage default UK; **Custom Plans** (quote) — proyek/user tak terbatas, CDE integrations, Automate, SSO, custom data region, support prioritas; gratis untuk student & educator; API unlimited call (fair usage).
- **SELM sudah setara:** local-first tanpa akun, hash + bytes deterministik (IFC/DWG/SKP/PDF/STEP/3MF stabil lintas proses) → fondasi versioning tanpa server; CLI/MCP/agent.
- **SELM belum:** data layer cloud/sinkronisasi, diff antar versi model, automasi (Automate), viewer publish.
- **Gap + prioritas:** **P2** `diffDesigns(a,b)` lokal (elemen by `elementId` + hash) — memberi "versioning" tanpa server; **P3** sinkronisasi opsional (tetap local-first).
- **Sumber:** https://speckle.systems/pricing/ · https://docs.speckle.systems/workspaces/billing · https://osarch.org/2026/01/21/speckle-announces-project-and-usage-based-plans/ (diakses 2026-12-30).

### 2.29 Procore — project management konstruksi (di luar fokus SELM)
- **Kekuatan:** platform manajemen proyek konstruksi (dokumen/RFI/submittal/punch list/kualitas–keselamatan), kolaborasi owner–GC–sub dengan model **unlimited user + unlimited data**, 24/7 support, 18 sertifikasi on-demand, 40k+ komunitas, >3 juta user; integrasi ERP.
- **Harga resmi (2026-12-30, procore.com/pricing):** **tidak ada price list** — "We charge an upfront annual fee by product and based upon your Annual Construction Volume (ACV) — the aggregate dollar value of the construction work across your projects"; Field Productivity dikecualikan dan dihitung per FTE. Benchmark transparan dari vendor lain (bukan Procore): Fieldwire $0 Basic / $39 Pro / $89 Business Plus per user/bulan (billed annually), JobTread $199/bln + $20/bln per internal user, Houzz Pro $199/bln.
- **SELM sudah setara:** 5D cost/EVM/NRM1 + cashflow + basis (ambil alih sebagian fungsi pengendalian biaya lokal).
- **SELM belum (dan di luar fokus):** RFI/submittal/punch list, kolaborasi cloud multi-pihak, manajemen dokumen kontrak.
- **Gap + prioritas:** **P3** — bukan jalur produk SELM; cukup dicatat sebagai rival di kategori PM, bukan CAD/BIM.
- **Sumber:** https://www.procore.com/pricing · https://www.fieldwire.com/blog/procore-pricing/ (diakses 2026-12-30).

## 3. Roadmap dari gap kompetitor (konversi)

| Prioritas | Item | Rival acuan | Status |
| ---: | --- | --- | --- |
| P0 | Implementasi gap #14 Blender bridge (`docs/blender-bridge.md`) | Blender | **✅ 1.25.0** (script bpy + headless run opsional) |
| P0 | Spec visual programming node-graph deterministik (`docs/visual-programming.md`) | Grasshopper/Rhino, Dynamo/Revit | **✅ 1.27.0** (evaluator + graph contoh + API/UI; belum kanvas drag-and-drop) |
| P0 | Implementasi BIM authoring native + IFC4 PSet (`docs/bim-ifc-native.md`) | Revit, Archicad, Allplan, Vectorworks, BricsCAD, Tekla | **✅ 1.28.0** (IfcWall/IfcSlab + PSet + round-trip subset SELM; fondasi PSet opsional ✅ 1.26.0; belum IFC import umum/sertifikasi) |
| P1 | DWG native writer/reader (`docs/dwg-native.md`) | AutoCAD, BricsCAD | **✅ 1.29.0** (root `src/core/dwg-native.js`: AC1032 writer/reader via engine deterministic; round-trip 27 elemen/42 solid/336 v/262 f) |
| P1 | SKP → design graph importer (`docs/skp-import.md`) | SketchUp | **✅ 1.29.0** (root `src/core/skp-import.js`: SKP VFF importer/exporter via openskp deterministic; round-trip 27 elemen/42 solid/336 v/262 f) |
| P1 | elementId deterministik + hash/byte portabel (`docs/element-id-deterministic.md`) | AutoCAD, SketchUp, Revit, Archicad | **✅ 1.29.2** (id `wall_0001`..`wall_0017`/`floor_0001`..`floor_0005`/`label_0001`..`label_0005`, `dsg_0001`; hash+bytesLength IFC `a4cfa987148e`/DWG `8336a1aeda40`/SKP `bec529924e28` identik lintas proses; `tests/element-id.test.js` 4/4; root 176/176) |
| P1 | Feature tree deterministik (`docs/feature-tree.md`) | FreeCAD | **✅ 1.32.0**: pohon read-only grup layer → elemen, `src/core/feature-tree.js`, tab `Tree` di 5D Model, `tests/feature-tree.test.js` 5/5, root 191/191; 3 grup / 27 elemen / hash `666b4fe3aa31`; bukan riwayat parametrik sketch→pad→pocket / replay rebuild |
| P1 | Steel connection lite + NC/DSTV (`docs/steel-connections.md`) | Tekla | **✅ 1.33.0**: end plate 200×200×10 + 4× M16×40, `src/core/steel-connections.js`, `tests/steel-connections.test.js` 5/5, root 196/196, 2 joint referensi = 2 pelat/8 baut/6,7851 kg, CSV 5 baris 256 B sha256 `486054f3c5aa…`; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`; rilis `v1.33.0-deterministic` (target `8633a71`, published 2026-12-31T00:47:59Z, workflow `52873412175` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`; jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV potongan bukan `.nc1` DSTV biner |
| P1 | IFC import round-trip + PSet | Revit, Archicad, Tekla, Vectorworks | **✅ 1.28.0** subset SELM (IfcWall/IfcSlab/… + IfcFacetedBrep + PSet); IFC umum belum |
| P2 | NURBS/SubD lite | Rhino | belum ada spec |
| P2 | STEP AP214 + 3MF export | Rhino, Fusion, FreeCAD, Blender, GstarCAD, DraftSight | **✅ 1.30.0** (`docs/step-3mf-export.md`: `src/core/step-3mf.js`, `tests/step-3mf.test.js` 5/5, root 181/181; STEP 42 `FACETED_BREP`/262 `ADVANCED_FACE`/336 `CARTESIAN_POINT`, 2.461 entitas, hash `0116aa28b03d`; 3MF 22 object/336 vertex/504 triangle, hash `4543b3981609`) |
| P2 | PDF export root JS (drawing set deterministik) | Revit, Archicad, AutoCAD, Rhino, FreeCAD, Tekla, Allplan, Vectorworks, BricsCAD | **✅ 1.31.0** (`docs/pdf-export-root.md`: `src/core/pdf-js.js`, `tests/pdf-js.test.js` 5/5, root 186/186; 2 halaman A3 5.572 B hash `84bcb548d539`; lembar garis skematik, bukan paritas visual `pdf.rs`) |
| P2 | Framing/roof generator (truss/stick) | Chief Architect | kandidat (siklus 4) |
| P2 | Library furnitur prosedural lite | Sweet Home 3D | kandidat (siklus 4) |
| P2 | Sertifikasi buildingSMART IFC2x3 CV2.0 / IFC4 RV1.2 | Vectorworks, Revit | target setelah BIM native |
| P1 | Clash detection deterministik (AABB antar elemen, laporan CSV) | Navisworks, Solibri, BIMcollab | **✅ 1.34.0**: [`clash-detection.md`](clash-detection.md) — `src/core/clash.js`, `tests/clash-detection.test.js` 5/5, root 201/201; demo house 22 elemen ber-solids / 231 pasangan → 31 clash wall/wall, total 3.8325 m³, terbesar `wall_0002|wall_0011` 1.377.600.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; API `/api/clash-check` + CSV, kartu `#m5-clash`; rilis `v1.34.0-deterministic` (target merge `721943d`, published 2026-12-31T02:01:15Z, workflow `52883034843` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK`; jujur: AABB saja (bukan mesh eksak/hard-clearance-duplicate/federasi NWD), sudut dinding termasuk |
| P1 | BCF 2.1 lite export (topic + viewpoint dari `elementId`) | BIMcollab, Solibri | **⬜ spec siap 2026-12-31** (reviewer HOME-6): [`bcf-lite.md`](bcf-lite.md) — `src/core/bcf.js` (topic dari clash/review, zip store-only, `bcfGuid` sha256, `bcfMarkupXML`), target v1.35.0 root 201 → 206/206; jujur: tanpa snapshot PNG/komentar bertingkat/BCF API/import |
| P2 | Rule check lite (validasi properti PSet + IDS subset) | Solibri | **⬜ spec siap 2026-12-31** (reviewer HOME-6): [`rule-check.md`](rule-check.md) — `src/core/rule-check.js` 6 aturan R01–R06 + `ruleCheckToCSV`, API `/api/rule-check` + CSV, target v1.36.0 root 206 → 211/211; jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan |
| P2 | Markup/annotasi PDF + compare dua versi gambar | Bluebeam Revu | kandidat (siklus 5) |
| P2 | `diffDesigns(a,b)` lokal (versioning tanpa server) | Speckle | **⬜ spec siap 2026-12-31** (reviewer HOME-6): [`diff-designs.md`](diff-designs.md) — `src/core/diff-designs.js` (`DIFF_DEFAULTS` fields/hashLen 12/`baselineKey` `design-baseline`, `elementDigest` 12 hex, `diffDesigns` added/removed/changed urut id, `designDiffSummary` hash 12 hex `e3b0c44298fc` untuk desain identik, `diffDesignsCSV` header `change,id,fields`, `validateDesignDiff`), baseline `project.artifacts["design-baseline"]`, tool `selm.diff.baseline` + `selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv`, kartu `#m5-diff` di tab Basis, `tests/diff-designs.test.js` 5/5, target v1.37.0 root 211 → 216/216; jujur: diff data elemen per id, bukan git/riwayat versi, bukan sinkronisasi cloud, bukan diff geometris per-vertex |
| P2 | Cloud sync opsional (tetap local-first) | Fusion, Revit/BIMcloud, Archicad | belum ada spec |
| P2 | DGN reader/export lite + geospatial opsional | Bentley MicroStation | belum ada spec |
| P2 | STEP/3MF export + AutoLISP subset | DraftSight, Fusion, FreeCAD | STEP/3MF export **✅ 1.30.0**; AutoLISP subset belum ada spec |
| P3 | CAM/CAE/PCB/PDM | Fusion | di luar fokus |

## 4. Log siklus (sumber nyata + peningkatan nyata)

### Siklus 1 — 2026-12-30 UTC
- **Rival/klaim diperbarui (web riset):** Rhino 9 (McNeel) — **perpetual US$995** single user (bukan langganan), upgrade dari Rhino 8/versi lama $595 (promo $395 s/d 1-Mar-2027), trial 90 hari, Windows + Mac, support/service releases termasuk; Grasshopper built-in tanpa lisensi tambahan. Revit (Autodesk) — **annual $3,005/yr** ($251/bln billed annually), monthly $380, 3-year $9,020, tanpa perpetual. Dicek via web search 2026-12-30 terhadap halaman resmi McNeel & Autodesk.
- **Peningkatan nyata yang menutup gap:** **gap #15 texture PBR + env map di JS (v1.24.0)** — `src/core/texture-pbr.js`: 11 material PBR (albedo linear, roughness, metallic, transmission, ior, pattern 0..5), 11 swatch tile 64×64 PNG prosedural, 3 env map equirect 64×32 (day/dusk/night), MTL, `selm.texture.pbr`, API `/api/texture-pbr/summary` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`, `tests/texture-pbr.test.js` 5/5. Menutup gap "Poly Haven textures" di level **prosedural** (bukan foto/HDRI asli — tetap gap jujur).
- **Sumber diakses:** 2026-12-30 UTC.

### Siklus 2 — 2026-12-30 UTC
- **Rival/klaim diperbarui (web riset):**
  - **BricsCAD** — sumber diganti ke halaman resmi Bricsys store (`https://www.bricsys.com/store/bricscad/configurator?ld=12&lv=1&p=BricsCAD+Ultimate`, redirect ke toko resmi `bricscad.octave.com`): **€1,176/yr** ex-tax (International EUR, 1-year subscription); storefront USD **$1,298/yr**; opsi 3-year subscription dan perpetual/lifetime tersedia. Catatan reviewer "reseller" diselesaikan (Octave adalah toko resmi Bricsys saat ini).
  - **Revit** — total 3 tahun **$9,020** (3 annual payments) dikonfirmasi ulang dari sumber resmi Autodesk: FAQ subscription (`https://www.autodesk.com/solutions/revit-subscription-faq`) dan halaman compare Revit vs Revit LT (`https://www.autodesk.com/products/revit/compare`), di samping monthly $380 / annual $3,005/yr. Klaim dipulihkan dengan sumber.
  - **Bentley MicroStation (rival baru #14)** — mulai **$2,656.00 USD** per 12-month Virtuoso subscription (1 license + 2 Keys; free trial; edukasi gratis), native `.dgn`, DWG/SHP/point cloud, Bentley MCP Server (sumber: `https://www.bentley.com/en/products/microstation/`).
  - **DraftSight (rival baru #15)** — Professional **$299/yr**, Premium **$599/yr**, Enterprise from **$399/yr**; trial 30 hari; tanpa versi gratis; DWG/DXF/DGN + AutoLISP, Premium dengan BIM module + STEP import (sumber: `https://www.draftsight.com/how-to-buy`).
  - **Blender** — status gap #14 diperbarui: Blender bridge **✅ 1.25.0** (script bpy deterministik + headless run opsional); sisa jujur: belum render Cycles/EEVEE, belum `.blend` native.
  - Semua sumber diakses/diverifikasi 2026-12-30 UTC.
- **Peningkatan nyata yang menutup gap:** **IFC4 PSet opsional di JS (v1.26.0)** — `meshToIFC(meshes, { psets: true })` menambah `IFCPROPERTYSET` `Pset_SELMCommon` (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + `IFCRELDEFINESBYPROPERTIES` untuk 27 elemen demo house (27 PSet, 27 rel; counts `psets: 27`), tersedia lewat `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model { format:"ifc", psets:true }`, dan link UI `#link-model-ifc-pset`; keluaran default tanpa `psets` tidak berubah. Menutup sebagian gap "IFC4 PSet" vs Revit/Archicad/Allplan (klasifikasi native IfcWall/IfcSlab tetap spec P0 `docs/bim-ifc-native.md`).
- **Peningkatan repo:** lisensi diselaraskan ke **Apache-2.0** mengikuti root `LICENSE` (`deterministic/package.json`, `deterministic/rust/Cargo.toml`, root `package.json`); catatan reviewer soal LICENSE vs MIT selesai.
- **Spec P0 ditulis:** `docs/visual-programming.md` (node-graph deterministik) dan `docs/bim-ifc-native.md` (BIM authoring native + IFC4 PSet + IFC import round-trip), siap diimplementasikan.

### Implementasi pasca siklus 2 — 2026-12-30 UTC (1.27.0)
- **Visual programming node-graph** (`docs/visual-programming.md`) diimplementasikan: `src/core/nodegraph.js` (10 tipe node, `exampleNodeGraph` 14 node/29 edge/5 elemen, hash `a0e05b5fa702`, bounds [-75,-75,-150]–[10075,8075,2800]), tool `selm.nodegraph.*`, API `/api/nodegraph/example` + `/api/nodegraph/eval`, kartu `#m5-nodegraph`, `tests/visual-programming.test.js` 5/5 (root 157/157). Gap P0 vs Grasshopper/Dynamo sebagian ditutup; sisa jujur: belum kanvas drag-and-drop, plugin ecosystem, NURBS/SubD, sinkronisasi dua arah.

### Implementasi pasca siklus 2 — 2026-12-30 UTC (1.28.0)
- **BIM authoring native + IFC4 PSet + round-trip impor** (`docs/bim-ifc-native.md`) diimplementasikan: `src/core/bim-native.js` (`BIM_CLASS_MAP` 10 tipe, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`), demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm; tool `selm.bim.summary`/`ifc`/`import`, API `/api/bim/summary`, `/api/export/bim.ifc`, `/api/bim/import`, kartu `#m5-bim`, `tests/bim-ifc-native.test.js` 5/5 (root 162/162). Gap P0 vs Revit/Archicad/Allplan/Vectorworks/BricsCAD/Tekla sebagian ditutup; sisa jujur: belum `.rvt`/`.pln`, belum IFC import umum, belum family editor/worksharing, belum sertifikasi buildingSMART.

### Siklus 3 — 2026-12-30 UTC
- **Rival/klaim diperbarui (web riset):**
  - **AutoCAD (Autodesk)** — rilis terbaru **AutoCAD 2027**; harga resmi: annual **$2,095/yr** untuk 1 user (pay annually), monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments); subscription mencakup Windows + Mac + AutoCAD Web + 7 toolset; Flex mulai $99 (token). Sumber resmi: `https://www.autodesk.com/products/autocad/buy` + `https://www.autodesk.com/solutions/autocad-subscription-faq` (diakses 2026-12-30).
  - **Bonsai Studio (rival baru #16)** — Blender add-on gratis/open source untuk authoring IFC native (IfcOpenShell, Python API, drawings/schedules, 4D/5D, COBie/FM, Windows/macOS/Linux), versi resmi **v0.9.1 alpha**, "Free forever — Bonsai is free software and always will be". Sumber: `https://bonsaibim.org/studio.html`, `https://extensions.blender.org/add-ons/bonsai/` (diakses 2026-12-30).
  - **Snaptrude (rival baru #17)** — cloud BIM + AI design agent; harga resmi: Free **$0/bln** (200 credits one-time, 1 proyek, tanpa export/BIM mode), Pro **$50/bln** ($600 billed yearly), Max **$100/seat/bln** billed yearly, Enterprise custom; klaim direct Rhino/Revit export. Sumber: `https://www.snaptrude.com/pricing` (diakses 2026-12-30).
  - Semua sumber diakses/diverifikasi 2026-12-30 UTC.
- **Peningkatan nyata yang menutup gap:** **BIM authoring native + IFC4 PSet + round-trip impor IFC (v1.28.0)** — `src/core/bim-native.js` (22 produk = 17 `IfcWall` + 5 `IfcSlab`, 44 PSet, 220 properti, round-trip 22 elemen/42 solid/336 vertex/262 face/504 triangle), `tests/bim-ifc-native.test.js` 5/5, root 162/162, rilis 60 aset + smoke arsip. Menutup gap P0 vs Revit/Archicad/Allplan/Vectorworks/BricsCAD/Tekla/Bonsai; sisa jujur: belum IFC import umum/IfcSpace/IfcOpening/IFC4.3, belum family editor/worksharing, belum sertifikasi buildingSMART.
- **Spec P1 ditulis:** `docs/dwg-native.md` (root JS DWG native writer/reader di atas engine deterministic AC1032; target root 162 → 167/167) dan `docs/skp-import.md` (root JS SKP importer/exporter di atas engine deterministic openskp; target root 162 → 167/167, atau 172/172 bila keduanya).

### Implementasi pasca siklus 3 — 2026-12-30 UTC (1.29.0)
- **DWG native + SKP importer/exporter root JS** (`docs/dwg-native.md`, `docs/skp-import.md`) diimplementasikan: `src/core/dwg-native.js` (`DWG_DEFAULTS`, `DWG_HONESTY_NOTES`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`) dan `src/core/skp-import.js` (`SKP_DEFAULTS`, `SKP_HONESTY_NOTES`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`); demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB dan SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label), 42 solid, 336 vertex, 262 face, 504 triangle, bounds 10150×8150×2950 mm, atribut layer/material/type pulih; tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`, API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`, `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root 172/172). Sisa jujur: bukan pengganti penuh AutoCAD/SketchUp, root test butuh `deterministic/node_modules`. **Pembaruan 1.29.2**: byte/hash DWG/SKP stabil lintas panggilan/proses untuk design yang sama (`docs/element-id-deterministic.md` §9; IFC `a4cfa987148e`, DWG `8336a1aeda40`, SKP `bec529924e28`; root 176/176).

### Siklus 4 — 2026-12-30 UTC (oleh reviewer HOME-6)
- **Rival baru (5) — semua harga/lisensi dari halaman resmi, diakses 2026-12-30:**
  - **ZWCAD (ZWSOFT)** — perpetual **Standard $899 / Professional $1,399**, maintenance tahunan opsional mulai **$180 / $280**, "perpetual license, no forced subscription", klaim vendor 1,98× lebih cepat dari AutoCAD untuk drafting 2D. Sumber: `https://www.zwsoft.com/product/autocad-comparison`.
  - **GstarCAD 2027 (Gstarsoft)** — subscription **$209 / $279 / $314 per tahun** (Standard/Professional/Premium), perpetual **$524 / $664 / $784** (list $749/$949/$1,120), toko resmi FastSpring, promo s/d 31 Des 2026; ada versi **Linux** dan **Mac (Apple Silicon)**. Sumber: `https://www.gstarcad.net/Eshop`, `https://www.gstarcad.net/Eshop_sem`.
  - **QCAD Professional (RibbonSoft)** — **$48** perpetual single user (1 tahun update, perpanjangan 70%), QCAD/CAM $128, site/server license tersedia, versi komunitas GPL gratis. Sumber: `https://qcad.org/prestashop/en/qcad/20-qcad-professional.html`, `https://qcad.org/prestashop/en/2-home`.
  - **Chief Architect Premier** — **$1,995/yr** billed annually ($166.25/bln, hemat 27%) atau **$229/bln**; trial 2 minggu tanpa print/save/export; promo tahun pertama $995; rebate upgrade $100–$1.000. Sumber: `https://www.chiefarchitect.com/products/home-design/premier/`, `https://www.chiefarchitect.com/software-subscription/`, `https://www.chiefarchitect.com/offers/`, `https://www.chiefarchitect.com/products/trial.html`.
  - **Sweet Home 3D** — **gratis GPL v2+** (versi berbayar di app store dengan katalog 10.000+ model), v7.5, 2D+3D simultan, render foto/video dengan kontrol matahari, ekspor PDF/vektor/3D, plugin Java, 29 bahasa. Sumber: `https://www.sweethome3d.com/features/`, `/license/`, `/download/`.
- **Ringkasan tabel**: 21 rival + baris SELM (acuan) setelah 5 baris baru §1 ditambahkan.
- **Peningkatan nyata yang menutup gap (siklus ini):** belum ada kode baru dari builder — WIP v1.30.0 STEP AP214 + 3MF (pra-review reviewer 181/181 + `VERIFY_OK`) belum di-commit/PR. Siklus 4 karenanya murni riset + pemetaan gap; item P1 yang menutup gap GstarCAD/DraftSight (STEP/3MF export) sudah berspec di `docs/step-3mf-export.md`, dan item QCAD/ZWCAD (DGN) + Chief Architect (framing otomatis) masuk roadmap §3 sebagai kandidat P2.
- **Catatan jujur:** semua harga adalah list price resmi 2026-12-30 tanpa pajak dan bisa berubah; klaim "1,98× lebih cepat" adalah klaim vendor ZWSOFT (bukan pengukuran independen).
- **Verifikasi ulang reviewer HOME-6 (2026-12-31, halaman resmi diakses ulang):** cocok — ZWCAD "From $899, you own it forever", maintenance "$180/year for ZWCAD Standard and $280/year for ZWCAD Professional", klaim "1.98x as fast as AutoCAD" (catatan kaki uji vendor 500+ DWG), ZWCAD Professional $1,399 di halaman harga resmi zwsoft.com/product/zwcad/pricing; GstarCAD 2027 Premium **$784** (list $1120), Standard/Professional/Premium $209/$279/$314 & $524/$664/$784 (list $749/$949) di Eshop_sem; QCAD Professional **$48.00** "Single user perpetual license"; Chief Architect Premier **$1,995**, **$166.25**/bln, **$229**/bln; Sweet Home 3D gratis GNU GPL v2+ (lisensi "version 2 ... or any later version"), v7.5, "over 10,000 3D models". Tidak ada klaim harga yang perlu dikoreksi.

### Siklus 5 — 2026-12-31 UTC (oleh reviewer HOME-6)
- **Rival baru (6) — semua harga/lisensi dari halaman resmi, diakses 2026-12-30/31:**
  - **Navisworks Manage (Autodesk)** — Manage **$2,835/yr** (bulanan $355, 3 thn $8,500); Simulate **$1,145/yr** (bulanan $145, 3 thn $3,440); **Freedom** viewer gratis (NWD/DWF). Clash Detective + TimeLiner 4D + Quantification. Sumber: `https://www.autodesk.com/products/navisworks/buy`, `/compare`.
  - **Solibri (Nemetschek)** — named license per tahun: Starter **€99**, Essential **€1,428**, Advanced **€2,109**, Premium **€2,772**; legacy Office/CheckPoint/Anywhere/Site tidak dijual lagi ke pelanggan baru. Sumber: `https://store.solibri.com/en`, `https://www.solibri.com/our-offerings`, `/products/legacy-products`.
  - **Bluebeam Revu** — per user billed annually: Basics **$260**, Core **$330**, Complete **$440**, Max **$590** (harga intro); Max menambah AI (MCP, review/compare drawing) + Connected Studio Sessions dengan Revit. Sumber: `https://www.bluebeam.com/pricing/`.
  - **BIMcollab Zoom** — Zoom Single **€60/user/bln** tahunan (€105 bulanan), Floating **€96** tahunan (€168 bulanan); tier gratis bisa buka IFC + BCF; clash detection + IDS di tier berbayar. Sumber: `https://www.bimcollab.com/en/plans/bimcollab-modelchecking/`.
  - **Speckle** — Free "Explore": 5 proyek, ≤10 user, 100 versi, riwayat 30 hari, semua connector; Custom Plans via quote; gratis untuk student/educator; komponen inti open source + self-host; model bisnis proyek+usage sejak 2 Feb 2026. Sumber: `https://speckle.systems/pricing/`, `https://docs.speckle.systems/workspaces/billing`, `https://osarch.org/2026/01/21/speckle-announces-project-and-usage-based-plans/`.
  - **Procore** — **tidak ada price list publik**: "upfront annual fee by product and based upon your Annual Construction Volume (ACV)", unlimited user/data; Field Productivity per FTE; >3 juta user. Sumber: `https://www.procore.com/pricing`, `https://www.fieldwire.com/blog/procore-pricing/`.
- **Ringkasan tabel**: 27 rival + baris SELM (acuan) setelah 6 baris baru §1 + §2.24–2.29 ditambahkan.
- **Peningkatan nyata yang menutup gap (siklus ini):** builder HOME-5 mengirim **feature tree deterministik read-only v1.32.0** (`docs/feature-tree.md`: `src/core/feature-tree.js`, tab `Tree`, API/tool, `tests/feature-tree.test.js` 5/5, root **191/191**, rilis `v1.32.0-deterministic` 60 aset) — menutup gap #25 P1 FreeCAD untuk project browser read-only; **steel connections lite v1.33.0** (`docs/steel-connections.md`: `src/core/steel-connections.js`, end plate + baut, 2 joint referensi = 2 pelat/8 baut/6,7851 kg, CSV 5 baris 256 B, `tests/steel-connections.test.js` 5/5, root **196/196**, rilis `v1.33.0-deterministic` 60 aset) — menutup gap #26 P1 Tekla untuk takeoff sambungan lite; clash detection deterministik v1.34.0 (`docs/clash-detection.md`: `src/core/clash.js`, AABB 31 clash / 3.8325 m³ demo house, CSV, `tests/clash-detection.test.js` 5/5, root **201/201**, rilis `v1.34.0-deterministic` 60 aset) — menutup gap #27 P1 Navisworks/Solibri/BIMcollab untuk deteksi dini AABB; sisa antrean: BCF lite v1.35.0 → rule check v1.36.0 → diffDesigns v1.37.0.
- **Catatan jujur:** semua harga adalah list price resmi 2026-12-30/31 tanpa pajak dan bisa berubah; Solibri "starting price" adalah harga awal per named license per tahun (token/concurrent terpisah); harga Max Bluebeam adalah harga intro; Procore tidak dapat dibandingkan angka (ACV/quote). Klaim fitur diambil dari halaman vendor, bukan pengujian independen.
- **Sumber dicek ulang:** 6 halaman resmi di atas + halaman harga/compare Navisworks; tidak ada angka yang diambil dari listing reseller pihak ketiga.
- **Verifikasi ulang reviewer HOME-6 (2026-12-31, halaman resmi diakses ulang):** cocok — Navisworks Manage **$2,835**/tahun (bulanan **$355**, 3 thn **$8,500**) dan Simulate **$1,145**/tahun (bulanan **$145**, 3 thn **$3,440**), Freedom gratis (halaman buy Autodesk); Solibri Starter **€99** (halaman offerings), Essential **€1,428**, Advanced **€2,109**, Premium **€2,772** per Year/Named license (store.solibri.com, snippet resmi); Bluebeam Basics **$260**, Core **$330**, Complete **$440**, Max **$590** (bluebeam.com/pricing); BIMcollab Zoom Single **€60**/user/bln tahunan (**€105** bulanan), Floating **€96** tahunan (**€168** bulanan); Speckle Free: 5 proyek, ≤10 user, 100 versi, riwayat 30 hari; Procore: "We charge an upfront annual fee by product and based upon your Annual Construction Volume (ACV)" + unlimited users/data, tanpa price list publik. Tidak ada klaim harga yang perlu dikoreksi.

## 5. Verifikasi reviewer HOME-6 (2026-12-30 UTC)

- **Sumber dicek ulang (web search/fetch 2026-12-30)**: Rhino 9 sales resmi (perpetual US$995 single user; 10 seat $9,950; 50 seat $49,750; upgrade $595/promo $395 s/d 1-Mar-2027; trial 90 hari; Windows+Mac; **Grasshopper included with every copy of Rhino**) · Revit buy (annual $251/bln billed annually = **$3,005/yr**; monthly $380; Flex $99/33 token) · AutoCAD buy (**$2,095/yr**; monthly $260) + APS API · Archicad pricing (Studio $201/bln / $2,414/yr; Collaborate $237 / $2,840; Max $475 / $5,700; MEP Designer Studio $101; BIMcloud $47) · SketchUp pricing (Pro Annual **$33.25/bln/user** billed annually; Studio $71.58/bln) + Ruby API · FreeCAD license (LGPL-2.1-or-later mayoritas) + BIM Workbench · Blender license (GPL) · Tekla subscription (Carbon/Graphite/Diamond, tanpa list price publik) + IFC2x3/4/4.3 export · Allplan Ultimate (from $404/user/bln; 1 bln $606; Basic $140, Concept $241, Professional $299) + IFC interface · Vectorworks Design Suite ($165/bln annual = $1,980/yr; monthly $220; IFC 2x3/4/4x3 buildingSMART certified) · BricsCAD Ultimate (from $1,298/yr; BIM IFC2x3/4) · Fusion ($85/bln; $680/yr; $680/3 thn).
- **Koreksi reviewer (docs-only)**:
  1. SketchUp §2.5: "SKP recovery Rust" → **SKP recovery JS (openskp, Node recovery bridge)** — Rust CLI/GUI mendelegasikan ke bridge (deterministic/src/recovery/sketchup/skp.js).
  2. Allplan §2.9: format native ".nwd" salah (.nwd = Navisworks) → **Allplan native .ndw/.npl** (help.allplan.com: NDW drawing, NPL plan/layout).
  3. Vectorworks §2.10: "OBJ/GLB" → **OBJ**; glTF/GLB hanya via debug menu dan tidak resmi didukung (forum Vectorworks), jangan diklaim sebagai format resmi.
  4. Revit §2.2 + ringkasan: total 3 tahun "$9,020" **tidak terverifikasi** di halaman statis (yang tampil $3,005/yr untuk 1 user; term 3 tahun tersedia) → dihapus, diganti "$3,005/yr ($251/bln billed annually), monthly $380".
  5. AutoCAD §2.3: "block/entity graph" → **element graph** (SELM belum punya blok AutoCAD).
- **Catatan kecil (tidak diubah, untuk siklus berikut)**: sumber harga BricsCAD memakai toko reseller bricscad.octave.com (bukan halaman resmi Bricsys) — sebaiknya ganti/tambah sumber resmi; root LICENSE Apache-2.0 sedangkan deterministic/package.json menulis MIT — selaraskan; harga adalah list price resmi 2026-12-30 tanpa pajak dan bisa berubah.
- **Paritas fitur SELM**: klaim "SELM belum" (NURBS/SubD, visual programming, BIM authoring native/IFC PSet, IFC import, render Cycles, cloud, DWG native, STEP/3MF, sertifikasi buildingSMART) **akurat** — tidak ada overclaim "setara". Klaim "SELM sudah" yang dicek repo: 10 construction sheets ✅, DXF R12/R2000 ✅, IFC4 export lite (IfcBuildingElementProxy/IfcFacetedBrep) ✅, 11 material + texture PBR/env prosedural 1.24.0 ✅, SketchUp Ruby extension + sync 84 solids → 84 groups + DXF R12 accoreconsole exit 0 ✅ (docs/reference-parity), SKP recovery via openskp ✅ (JS), brick-by-brick 9.326 ✅.
- **Sumber baru untuk §4 Siklus 1**: koreksi di atas + URL help.allplan.com (NDW/NPL) dan forum Vectorworks (glTF tidak resmi).

### Verifikasi siklus 2 (HOME-6, 2026-12-30 UTC)

- **BricsCAD** — dicek ulang via web fetch/search: halaman resmi Bricsys store (`bricsys.com/store/bricscad/configurator?p=BricsCAD+Ultimate`) redirect ke storefront resmi `bricscad.octave.com`; storefront EUR menampilkan **€1,176/yr** ex-tax dan storefront USD **$1,298/yr** ex-tax untuk 1-year subscription; opsi 1 tahun / 3 tahun / Lifetime (perpetual) tampil di configurator. Klaim dokumen **akurat**; sumber sudah resmi (bukan listing reseller pihak ketiga).
- **Revit 3-year $9,020** — dikonfirmasi di FAQ resmi Autodesk (`autodesk.com/solutions/revit-subscription-faq`): standard subscription **$380/bulan, $3,005/tahun, atau $9,020 untuk 3 tahun**; tanpa perpetual. Koreksi siklus 1 (angka dihapus) kini **terverifikasi** dan boleh dicantumkan.
- **Bentley MicroStation (rival baru #14)** — halaman resmi `bentley.com/en/products/microstation/`: **starting $2,656.00 USD** per 12-month Virtuoso subscription (1 license + 2 Keys), free trial, free access students/educators, native DWG/SHP/point cloud tanpa konversi, geospatial context, **Bentley MCP Server**. Klaim dokumen **akurat**.
- **DraftSight (rival baru #15)** — halaman resmi `draftsight.com/how-to-buy`: Professional **$299/yr**, Premium **$599/yr**, Enterprise (network) from **$399/yr**; trial gratis 30 hari; DWG/DXF/DGN + AutoLISP; Premium: STEP import, DGN export, BIM module, 3D. Tidak ada versi gratis (hanya trial + promo 15% off di cart). Klaim dokumen **akurat**.
- **Lisensi** — `package.json` root dan `deterministic/package.json` kini sama-sama **Apache-2.0** (selaras dengan `LICENSE` root); catatan siklus 1 soal MIT vs Apache-2.0 **selesai**.
- **Blender** — status gap #14 **✅ 1.25.0** sesuai hasil verifikasi reviewer sebelumnya (bridge script bpy + headless run opsional).
- **Paritas SELM** — klaim "SELM sudah" (IFC4 lite + `Pset_SELMCommon` opsional 1.26.0, DXF R12/R2000, 10 sheets, 5D cost/EVM, CLI/MCP/agent, texture PBR/env prosedural, Blender bridge) dicek di repo dan **akurat**; klaim "SELM belum" (BIM native/klasifikasi IfcWall/IfcSlab, IFC import round-trip, visual programming, DWG native, STEP/3MF, Cycles, cloud, buildingSMART) **tidak overclaim** — dua spec P0 (`docs/visual-programming.md`, `docs/bim-ifc-native.md`) sudah tersedia sebagai rencana implementasi terukur.
- **Sumber dicek ulang**: https://www.bricsys.com/store/bricscad/configurator?p=BricsCAD+Ultimate (redirect bricscad.octave.com) · https://www.autodesk.com/solutions/revit-subscription-faq · https://www.bentley.com/en/products/microstation/ · https://www.draftsight.com/how-to-buy (diakses/diverifikasi 2026-12-30 UTC).

### Verifikasi siklus 3 (HOME-6, 2026-12-30 UTC)

- **AutoCAD 2027** — FAQ resmi Autodesk (`autodesk.com/solutions/autocad-subscription-faq`) + halaman buy: rilis terbaru AutoCAD 2027, annual **$2,095/yr** untuk 1 user (pay annually), monthly **$260**, 3-year **$6,285/3 tahun** (3 annual payments); subscription termasuk AutoCAD Windows+Mac, AutoCAD Web, 7 toolsets. Klaim dokumen **akurat**.
- **Bonsai Studio (rival #16)** — halaman resmi `bonsaibim.org/studio.html`, `bonsaibim.org/`, `bonsaibim.org/download`, `extensions.blender.org/add-ons/bonsai/`, rilis GitHub IfcOpenShell: Blender add-on gratis/open source untuk authoring IFC native, Python API via IfcOpenShell, drawings/schedules/reports, 4D/5D, COBie/FM, Windows/macOS/Linux, alpha, pre-release terbaru **bonsai-0.9.1-alpha** (unstable); donasi via OpenCollective (`opencollective.com/opensourcebim/donate`). Kutipan "Free software, forever" dirapikan reviewer menjadi kutipan resmi **"Free forever — Bonsai is free software and always will be"**. Klaim lain **akurat**.
- **Snaptrude (rival #17)** — halaman resmi `snaptrude.com/pricing`: Free **$0/bln** (200 credits one-time, 1 proyek, tanpa export, tanpa BIM mode), Pro **$50/bln** atau **$600 billed yearly** (bulanan $60), Max **$100/seat/bln billed yearly** (bulanan $125), Enterprise custom; AI design agent (prompt → site analysis, massing, LOD 400 BIM + construction drawings), direct Rhino/Revit export. Klaim dokumen **akurat**.
- **Spec P1 ditinjau** (`docs/dwg-native.md`, `docs/skp-import.md`): angka engine deterministic diverifikasi ulang pada demo house root 10000×8000 bedrooms 2 — DWG **AC1032 23.704 B** (dalam rentang 23.609–23.704 B), round-trip 27 elemen (17 wall + 5 floor + 5 label) / 42 solid / 336 vertex / 262 face, bounds 10150×8150×2950 mm, atribut wall `Wall 1` `A-WALL` `brick` 6 solid + floor `A-FLOOR` `concrete`; SKP VFF header `fffeff0e53006b00` **38.637 B** (rentang dokumen diperluas reviewer ke 38.623–38.637 B), round-trip 27/42/336/262 sama, atribut sama. Byte DWG/SKP berbeda antar panggilan (jumlah/bounds identik) — catatan jujur spec benar; error engine untuk bytes invalid dilempar dan wajib dibungkus wrapper sesuai spec. Target root 162 → 167/167 (atau 172/172 bila keduanya) konsisten.
- **Catatan**: tabel ringkasan berisi 16 rival + baris SELM (acuan); label #14–#17 mengikuti penomoran yang memisahkan Rhino dan Grasshopper (konvensi siklus 1). Tidak ada klaim harga/lisensi yang salah; tidak ada issue baru.
