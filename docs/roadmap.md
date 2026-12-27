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
- [ ] Export OBJ/STL/glTF/IFC-lite
- [ ] Versioning & diff design graph antar revisi

## Fase 3 — 4D/5D & Takeoff

- [x] Quantity takeoff dari elemen (volume beton, luas dinding, jumlah bata, bukaan, kaca, genteng, aspal) + confidence & review flags
- [x] Cost plan (NRM-like) + rate editor live (5D)
- [x] Schedule 38 aktivitas + fase + Gantt + cash flow S-curve
- [x] 4D/5D viewer di web (timeline slider + phased build + ghost future + explode fase + phase color)
- [x] BOM / cut list (kit of parts) + CSV/JSON export
- [x] Construction sheet pack 6 lembar (cover, floor plan, roof plan, elevations, takeoff, BOM) SVG/HTML
- [x] 3D lighting time-of-day (siang/dusk/malam) + layer package presets
- [ ] Benchmark akurasi takeoff vs drawing pack

## Fase 4 — Agentic & Neural

- [ ] LLM lokal (Qwen3-0.6B/1.7B, Gemma 3 1B, LFM2.5-350M) via Ollama/llama.cpp
- [ ] Multi-agent: planner, drafter, checker, estimator
- [ ] RAG dokumen lokal (SNI, standar, katalog material)
- [ ] SELM-Nano v2: attention / context lebih panjang / multi-bahasa command
- [ ] Parallel agent workers dengan antrean persisten

## Fase 5 — Produk

- [ ] Packaging installer Windows + auto-update
- [ ] SketchUp Extension Warehouse / RBZ
- [ ] AutoCAD plugin (.NET/COM) + ribbon
- [ ] Kolaborasi tim lokal (LAN) + review canvas
