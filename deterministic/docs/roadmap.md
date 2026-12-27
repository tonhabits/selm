# Roadmap & Status — SELM Deterministic 1.1.0

## Selesai di 1.1.0

- [x] Walkthrough first-person WebGL2 mandiri (`src/core/walkthrough.js`): WASD + mouse look, collision dinding/furnitur, pintu otomatis, kaca, minimap, HUD, auto-tour A* 43.5 s, API deterministik `window.__walkthrough`; export `walkthrough.html`, tool `selm.walkthrough`, CLI `walkthrough`, route `/api/export/walkthrough.html`, tab Web UI ke-8.
- [x] Rekaman video walkthrough nyata: `benchmarks/walkthrough.mp4` (1280×720, 24 fps, 43.5 s, h264) + poster + screenshot tab UI, direkam via Playwright Chromium + SwiftShader + ffmpeg (`scripts/record-walkthrough.mjs`).
- [x] Walkthrough model benchmark 752 High St: `benchmarks/752-high-st-9-apartments-walkthrough.html` (36 dinding, 9 pintu, 9 ruang, 157 collider, 137 solids, auto-tour 327 s) + video 38.6 s `benchmarks/752-high-st-9-apartments-walkthrough.mp4` + poster, dihasilkan `scripts/bench-752.mjs`.
- [x] Benchmark vektor independen 752 High St (`scripts/bench-752-vector.py`): ekstraksi langsung dari PDF drawing pack (PyMuPDF) — 9/9 apartemen total 637.54 m² vs tercetak 639.1 m² (−0.243%), error per apartemen maks 0.47%; deck 70.80 vs 70.7 m² (+0.14%); jadwal jendela 38/38 baris (frame 153.104 m², kaca 115.93 m²).
- [x] 9 kesalahan transkripsi jadwal jendela di benchmark 1.0.0 ditemukan dan dikoreksi terhadap PDF; `scripts/bench-752.mjs` dijalankan ulang (takeoff: beton 104.612 m³, bata 62,044, bekisting 1,189.555 m², rebar 10,461.2 kg, cat 2,142.619 m², biaya Rp 678,898,347).
- [x] Validasi eksternal dengan tool nyata (`scripts/validate-external.mjs` + `scripts/validate_external.py`): ezdxf 1.4.5 (DXF audit 0 error), IfcOpenShell 0.9.0.post1 (IFC4 0 issue), trimesh 5.2.6 (GLB/OBJ/STL), Pillow 13.0.0 (PNG non-blank), Khronos glTF-Validator 2.0.0-dev.3.10 (0 error/0 warning), GNU LibreDWG CLI `dwgread 0.15.9629` (DWG→DXF 0 error), import 10/10 sample root + 144/144 file DWG nyata dari test-data LibreDWG (versi 2000–2018), round-trip `example_2000.dwg` → import → DXF → ezdxf 0 error.
- [x] Perbaikan bug yang ditemukan validasi eksternal: tessellation polyline ber-bulge di import DWG dibatasi adaptif (sebelumnya 256 titik/segmen → 926,925 titik / 37 MB JSON untuk `example_2000.dwg`; sekarang 3,635 titik / 172 KB JSON, DXF round-trip 640 KB, 0 audit error).
- [x] Evaluasi held-out SELM-Nano (`scripts/eval-nano.mjs`): train NLL 0.8252 / ppl 2.282 / top-1 82.7%; held-out NLL 0.8694 / ppl 2.386 / top-1 82.3% / top-5 94.2%; gap +0.0442; ppl 0.465× bigram; grammar-masked 58/58 valid (100%), 80.6% sukses, 49/58 unik; `generateDSL` 30/30 valid, 0 fallback, 27/30 unik, compile+verify 100%; template baseline 79% unik; raw unguarded completion 0/10 valid (jujur).
- [x] Grammar SELM-Nano dengan rentang numerik min/max + retry default 8; test nano 3/3.
- [x] 50 test pass (45 + 4 walkthrough + 1 regresi tessellation polyline DWG), 17/17 recovery checks, 85 tools MCP/agent, 20 format export, 8 tab Web UI (0 console error).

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

## Berikutnya (pasca-1.1.0)

- [ ] Benchmark kuantitas turunan (beton/bata/bekisting/rebar) terhadap QTO manual independen — drawing pack 752 High St tidak memuat ground truth kuantitas.
- [ ] Dukungan multi-storey penuh (level/z offset di parametric + schedule) dan core/corridor/retail.
- [ ] Import PDF/vector drawing langsung (OCR/dimension extraction) untuk benchmark otomatis.
- [ ] IFC4 dengan properti kuantitas (IfcElementQuantity) dan klasifikasi OmniClass.
- [ ] Real-time collaborative editing / CRDT untuk design graph.
- [ ] DXF/DWG 3D solid (ACIS) dan hatch pattern lengkap.
- [ ] Verifikasi eksekusi nyata di Windows (wrapper `.cmd`/`.ps1` dan COM PowerShell belum dijalankan di mesin Windows).
- [ ] Plugin marketplace & integrasi cloud opsional.
