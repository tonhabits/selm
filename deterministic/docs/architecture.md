# Arsitektur SELM Deterministic 1.1.0

```
┌──────────────────────────── Web UI (8 tab) ────────────────────────────┐
│ Canvas 4D │ 3D │ Walkthrough │ 4D/5D │ Recovery │ Agent │ Nano │ Files  │
└───────────────┬───────────────────────────────────────────┬────────────┘
                │ HTTP / SSE                                │
        ┌───────▼────────┐                          ┌───────▼────────┐
        │ web/server.js  │                          │  MCP server    │
        │ 40+ endpoint   │                          │  stdio + HTTP  │
        └───────┬────────┘                          └───────┬────────┘
                │                                           │
        ┌───────▼───────────────────────────────────────────▼────────┐
        │                    SelmRuntime (agent/runtime.js)          │
        │  project: design graph, params, rates, schedule, versions  │
        │  85 tools (agent/tools.js) · planner · orchestrator        │
        └───────┬───────────────────┬───────────────────┬────────────┘
                │                   │                   │
     ┌──────────▼─────────┐ ┌───────▼────────┐ ┌────────▼─────────────┐
     │ core deterministic │ │ recovery       │ │ bridges              │
     │ design-graph       │ │ autocad/       │ │ autocad.js           │
     │ geometry           │ │  dwg, document │ │  COM → accoreconsole │
     │ parametric         │ │  commands,lisp │ │  → headless :4572    │
     │ schedule           │ │  com, accore   │ │ sketchup-client.js   │
     │ takeoff            │ │  render, bridge│ │  Node :4571 / Ruby   │
     │ gantt / cashflow   │ │ sketchup/      │ │  runtime             │
     │ diff / formats     │ │  model, skp    │ └──────────────────────┘
     │ render, dxf, dsl,  │ │  exporters     │
     │ walkthrough, verify│ │  render, ops   │
     └────────────────────┘ │  bridge, ruby  │
                            └────────────────┘
```

## Aliran data

1. **Design graph** (`src/core/design-graph.js`) adalah satu-satunya sumber kebenaran: elemen dalam mm, layer, material, solids (vertices + faces).
2. **Parametric** membangun design graph dari parameter/preset; **planner** memetakan bahasa natural ke urutan tool; **orchestrator** menjalankan task paralel sesuai dependensi dan memverifikasi hasil.
3. **Takeoff / Gantt / Cashflow / Diff** dihitung deterministik dari design graph + schedule.
4. **Formats** mengubah design graph ke DXF/DWG (metadata `SELM-META`), SKP (atribut `selm`), GLB/OBJ/STL/IFC/DAE, PNG/SVG, DSL, CSV, HTML, dan **walkthrough.html** first-person WebGL2 mandiri (`src/core/walkthrough.js`).
5. **Recovery engines** menyediakan AutoCAD-compatible dan SketchUp-compatible runtime + bridge HTTP; **bridges** memilih native (Windows AutoCAD COM / SketchUp Ruby) atau headless recovery.
6. **Web UI** memuat state lengkap dari `/api/state` dan merender plan SVG, 3D canvas, walkthrough iframe, Gantt/cashflow SVG, recovery log, versions, files.

## Prinsip

- **Deterministik**: tidak ada randomness dalam geometri; hash SHA-256 design graph untuk versioning.
- **Cross-platform**: Node 20+, path via `node:path`, temp via `os.tmpdir()`, PNG via resvg-js native, wrapper `.cmd`/`.ps1`.
- **Presisi round-trip**: metadata disimpan di file CAD/SKP sehingga import mengembalikan elemen, params, id, dan solid grouping yang sama.
- **Verifikasi berlapis**: 50 test, 17 recovery checks, benchmark drawing pack 752 High St (vektor PDF independen + takeoff), validasi eksternal (ezdxf, IfcOpenShell, trimesh, Pillow, Khronos glTF-Validator, GNU LibreDWG CLI), evaluasi held-out SELM-Nano, rekaman video walkthrough, screenshot UI.
