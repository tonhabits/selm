# SELM Deterministic — Native Rust CAD/BIM Application (v1.2.0)

SELM 1.2.0 adds a native Rust workspace under `deterministic/rust/` that unifies the
AutoCAD-style drafting workspace and the SketchUp-style 3D/walkthrough workspace into one
lightweight desktop application (`selm-gui`) and one CLI (`selm-rs`). The JavaScript engine
remains the reference implementation and the recovery bridge for proprietary DWG/SKP bytes.

## Workspace layout

```mermaid
flowchart LR
  subgraph Rust["deterministic/rust (native, single binary each)"]
    CORE[selm-core<br/>design graph, solids, geometry,<br/>parametric, schedule, takeoff,<br/>verify, DSL, 752 benchmark]
    FMT[selm-formats<br/>DXF R2000, GLB, OBJ, STL,<br/>IFC4, DAE, SVG/PNG,<br/>walkthrough HTML]
    NANO[selm-nano<br/>nano model inference,<br/>grammar mask, generateDSL,<br/>held-out eval]
    CLI[selm-rs<br/>CLI]
    GUI[selm-gui<br/>eframe/egui desktop app]
  end
  CORE --> FMT
  CORE --> NANO
  CORE --> CLI
  FMT --> CLI
  NANO --> CLI
  CORE --> GUI
  FMT --> GUI
  NANO --> GUI
  BRIDGE[scripts/rs-bridge.mjs<br/>Node DWG/SKP recovery] -.-> CLI
  BRIDGE -.-> GUI
```

| Crate | Responsibility | Tests |
|---|---|---|
| `selm-core` | Design graph, solids, geometry builders, parametric presets, schedule, takeoff, verify, DSL parser/compiler, 752 High St benchmark | 3/3 parity vs JS |
| `selm-formats` | Native exporters: DXF AC1015 R2000 (handles, subclass markers, tables, blocks, SELM-META), GLB (glTF 2.0), OBJ, STL, IFC4 STEP, DAE, SVG plan/axon, PNG (resvg), walkthrough HTML; importers JSON/DSL/DXF | validated externally |
| `selm-nano` | `selm-nano-1` model inference, grammar-masked decoding, `generateDSL`, template fallback, held-out eval | 3/3 parity vs JS (bit-identical lines) |
| `selm-cli` (`selm-rs`) | `info`, `verify`, `takeoff`, `export`, `import`, `walkthrough`, `nano generate`, `nano eval`, `bench752`, `demo`, `bridge`, `gui` | exercised end-to-end |
| `selm-gui` (`selm-gui`) | Native eframe/egui app: 2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Files & Export | screenshots + videos |

## Build and run

Requirements: Rust 1.99+ (stable), Linux (X11/Wayland) or Windows (MSVC). Node.js is optional
and only needed for DWG/SKP bridge import/export.

```bash
cd deterministic/rust
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs --help
./target/release/selm-gui            # opens the demo house
./target/release/selm-gui design.json --tab 3d
```

Windows: `cargo build --release` produces `selm-rs.exe` and `selm-gui.exe`. The GUI uses
`eframe` with the `glow` backend and `x11` feature; on Windows the native Win32/WGL backend is
selected automatically. No platform-specific code is used outside `cfg!(windows)` for the
`selm-gui.exe` lookup in `selm-rs gui`.

## CLI reference (`selm-rs`)

```
selm-rs info <file> [--json]
selm-rs verify <file>
selm-rs takeoff <file> [--csv out.csv] [--json out.json]
selm-rs export <file> --format <fmt> [-o out] [--view plan|axon] [--width 1600] [--height 1000]
selm-rs import <file> [-o out.json]
selm-rs walkthrough <file> [-o out.html]
selm-rs nano generate --model models/selm-nano.json [--lines 8] [--seed 1] [--command ROOM]
selm-rs nano eval --model models/selm-nano.json [--out eval.json]
selm-rs bench752 --out dir
selm-rs demo --out dir
selm-rs bridge import|export <file> [--format dwg|skp] [-o out]
selm-rs gui [file]
```

Input formats: `.json`, `.selm`/`.dsl`, `.dxf`, `.dwg`, `.skp`. Export formats: `dxf`, `dwg`,
`skp`, `glb`, `obj`, `stl`, `ifc`, `dae`, `svg`, `png`, `json`, `dsl`, `walkthrough.html`,
`takeoff.csv`.

## GUI guide (`selm-gui`)

Tabs (keys `1`–`8`):

1. **2D Plan** — CAD plan view with adaptive grid, axes, walls with door swings and window
   symbols, floors, columns, beams, stairs, roofs, roads, furniture, labels; pan (drag),
   zoom (wheel, cursor-anchored), select (click), fit (double-click); scale bar and cursor
   coordinates in mm.
2. **3D Model** — orbit (drag), pan (right/middle drag), zoom (wheel), fit (double-click);
   painter's-algorithm shaded triangles with wall openings, glass panes, door leaves, ground
   plane, grid, compass and floating labels.
3. **Walkthrough** — first-person interior: WASD/arrows, Shift run, drag look, `E` door
   toggle, `T` auto-tour, `M` minimap, `R` reset. Wall collision respects open doors; doors
   animate; auto-tour follows a room-graph route through doorways; HUD shows room, position,
   yaw, door prompt, tour progress; minimap shows rooms, walls, doors, route and view cone.
4. **Takeoff** — totals cards (floor/wall/roof area, concrete, bricks, formwork, rebar, paint,
   cost IDR), verify report, per-element table, CSV export.
5. **Layers** — per-layer visibility, colour swatch, element counts, show/hide all.
6. **Inspector** — selected element metadata, volume, params JSON, solids list, focus 2D/3D;
   design metadata and hash.
7. **Nano AI** — model info, lines/seed/command controls, Generate DSL, Apply to Design,
   Eval Held-out, per-line NANO/FALLBACK badges, raw DSL editor.
8. **Files & Export** — open path (JSON/DSL/DXF/DWG/SKP), demo/752 presets, save JSON, export
   buttons for 14 formats, export log, about.

Menu bar: File (open presets, save, export submenu, quit), View (tabs, grid/labels/solids),
Tools (verify, takeoff, nano generate/eval, screenshot), Help. `Ctrl+S` saves JSON.

Headless modes for evidence/CI:

```bash
selm-gui --tab plan --screenshot plan.png --frames 20
selm-gui --tab walk --tour --seconds 40          # auto-tour (record with ffmpeg x11grab)
selm-gui --export-all outdir                     # export all 14 formats without a window
```

## Measured parity and validation

See `benchmarks/rust-validation.md` for the full evidence table. Summary:

- **Core parity** (`cargo test -p selm-core`): demo 38 elements / 84 solids / 80 m² / 66.2 m
  wall; takeoff concrete 17.488 m³, bricks 14882, formwork 201.705 m², rebar 1748.8 kg,
  paint 423.48 m², cost IDR 569,399,811; 752 benchmark 108 elements / 99 solids / 639.094 m² /
  70.7 m² deck / 38 windows / 153.104 m² frame / 9 entry doors; takeoff concrete 104.612 m³,
  bricks 62044, formwork 1189.555 m², rebar 10461.2 kg, paint 2142.619 m², cost IDR 678,898,347.
- **Nano parity** (`cargo test -p selm-nano`): held-out NLL 0.8694, perplexity 2.386,
  top-1 82.27%, top-5 94.17%; grammar-masked 58/58 valid, 49 unique; `generateDSL` 30 lines
  validRate 1.0, nanoRate 1.0, fallback 0, unique 27, commands 12, compile/verify 0 errors;
  generated line set SHA-256 identical to the JS engine.
- **DXF**: strict AC1015 R2000; ezdxf `readfile` + audit 0 errors / 0 fixes on demo (811
  entities) and 752 (1125 entities); DXF round-trip JSON equality exact (38/38 elements).
- **IFC4**: IfcOpenShell 0 validation issues; demo 36 products / 33 with geometry; 752 102/99;
  spatial hierarchy 1/1/1/1.
- **GLB**: Khronos glTF-Validator 0 errors, 0 warnings, 0 infos, 0 hints on both models.
- **OBJ/STL/DAE/SVG/PNG**: trimesh loads, XML well-formed, Pillow non-blank 1600×1000.
- **DWG/SKP bridge**: demo DWG 38,467 bytes (LibreDWG `dwgread` SUCCESS → 223,416-byte DXF),
  SKP 57,949 bytes; both re-import to 38 elements with all types preserved.
- **GUI**: 8 tab screenshots, 752 plan/3D/walk screenshots, 42 s demo walkthrough video and
  32 s 752 walkthrough video recorded from the native app.

## Honest scope

The Rust app is a serious, measured, lightweight unified CAD/BIM workspace. It is **not** a
complete clone of AutoCAD or SketchUp: it does not implement every AutoCAD command, ARX/LISP
runtime, dynamic blocks, xrefs, layouts/paperspace plotting, or every SketchUp extension and
Ruby API. DWG/SKP binary encoding/decoding is delegated to the existing JS recovery engines
through `scripts/rs-bridge.mjs`. The nano model is SELM's own 109,219-parameter character
model; it is not a recovery or clone of any proprietary model.
