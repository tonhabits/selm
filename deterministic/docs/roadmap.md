# Roadmap & Status — SELM Deterministic 1.0.0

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

## Berikutnya (pasca-1.0.0)

- [ ] Benchmark kuantitas turunan (beton/bata/bekisting/rebar) terhadap QTO manual independen — drawing pack 752 High St tidak memuat ground truth kuantitas.
- [ ] Dukungan multi-storey penuh (level/z offset di parametric + schedule) dan core/corridor/retail.
- [ ] Import PDF/vector drawing langsung (OCR/dimension extraction) untuk benchmark otomatis.
- [ ] IFC4 dengan properti kuantitas (IfcElementQuantity) dan klasifikasi OmniClass.
- [ ] Real-time collaborative editing / CRDT untuk design graph.
- [ ] DXF/DWG 3D solid (ACIS) dan hatch pattern lengkap.
- [ ] Plugin marketplace & integrasi cloud opsional.
