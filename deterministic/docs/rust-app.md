# SELM Deterministic — Native Rust CAD/BIM Application (v1.3.0)

SELM 1.3.0 adds an **original Rust PBR path tracer** (`selm-render`) and a second round of
CAD upgrades to the native Rust workspace under `deterministic/rust/`: DXF `DIMENSION`,
`HATCH` and `MTEXT` entities, ACI layer colours, 2D object snap (OSNAP), a measure tool,
undo/redo with delete/duplicate/move, and a DWG/SKP version-coverage test against real
LibreDWG fixtures. The JavaScript engine remains the reference implementation and the
recovery bridge for proprietary DWG/SKP bytes.

## Workspace layout

```mermaid
flowchart LR
  subgraph Rust["deterministic/rust (native, single binary each)"]
    CORE[selm-core<br/>design graph, solids, geometry,<br/>parametric, schedule, takeoff,<br/>verify, DSL, 752 benchmark]
    FMT[selm-formats<br/>DXF R2000 + DIMENSION/HATCH/MTEXT,<br/>GLB, OBJ, STL, IFC4, DAE,<br/>SVG/PNG, walkthrough HTML]
    NANO[selm-nano<br/>nano model inference,<br/>grammar mask, generateDSL,<br/>held-out eval]
    RENDER[selm-render<br/>original CPU path tracer:<br/>BVH, sun/sky NEE, GGX,<br/>Fresnel glass, procedural<br/>patterns, denoise, ACES]
    CLI[selm-rs<br/>CLI]
    GUI[selm-gui<br/>eframe/egui desktop app]
  end
  CORE --> FMT
  CORE --> NANO
  CORE --> RENDER
  CORE --> CLI
  FMT --> CLI
  NANO --> CLI
  RENDER --> CLI
  CORE --> GUI
  FMT --> GUI
  NANO --> GUI
  RENDER --> GUI
  BRIDGE[scripts/rs-bridge.mjs<br/>Node DWG/SKP recovery] -.-> CLI
  BRIDGE -.-> GUI
```

| Crate | Responsibility | Tests |
|---|---|---|
| `selm-core` | Design graph, solids, geometry builders, parametric presets, schedule, takeoff, verify, DSL parser/compiler, 752 High St benchmark, wall pieces/opening parts shared with the renderer | 3/3 parity vs JS |
| `selm-formats` | Native exporters: DXF AC1015 R2000 (handles, subclass markers, tables, blocks, `*D` dimension geometry blocks, `DIMENSION`, `HATCH`, `MTEXT`, ACI layer colours, SELM-META), GLB (glTF 2.0), OBJ, STL, IFC4 STEP, DAE, SVG plan/axon, PNG (resvg), walkthrough HTML; importers JSON/DSL/DXF | validated externally |
| `selm-nano` | `selm-nano-1` model inference, grammar-masked decoding, `generateDSL`, template fallback, held-out eval | 3/3 parity vs JS (bit-identical lines) |
| `selm-render` | Original CPU path tracer: BVH (median split), sun NEE with soft shadows, sky NEE, GGX specular, Fresnel glass with refraction, procedural brick/tile/grass/concrete/wood patterns, interior fill-light NEE, bilateral denoise, ACES tonemap, PNG output, deterministic seed, multithreaded row chunks | 4/4 unit tests (solar position, BVH nearest-hit, determinism + non-blank, interior) |
| `selm-cli` (`selm-rs`) | `info`, `verify`, `takeoff`, `export`, `import`, `walkthrough`, `nano generate`, `nano eval`, `bench752`, `demo`, `render`, `bridge`, `gui` | exercised end-to-end |
| `selm-gui` (`selm-gui`) | Native eframe/egui app: 2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export | screenshots + videos |

## Build and run

Requirements: Rust 1.99+ (stable), Linux (X11/Wayland) or Windows (MSVC). Node.js is optional
and only needed for DWG/SKP bridge import/export.

```bash
cd deterministic/rust
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs --help
./target/release/selm-gui            # opens the demo house
./target/release/selm-gui design.json --tab render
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
selm-rs render <file> --out out.png [--camera exterior|interior|custom]
    [--width 1280] [--height 720] [--spp 48] [--bounces 4] [--seed 1]
    [--exposure 1.0] [--hour 10] [--door-open 0] [--eye x,y,z --target x,y,z --fov 55]
    [--no-denoise] [--json stats.json]
selm-rs bridge import|export <file> [--format dwg|skp] [-o out]
selm-rs gui [file]
```

Input formats: `.json`, `.selm`/`.dsl`, `.dxf`, `.dwg`, `.skp`. Export formats: `dxf`, `dwg`,
`skp`, `glb`, `obj`, `stl`, `ifc`, `dae`, `svg`, `png`, `json`, `dsl`, `walkthrough.html`,
`takeoff.csv`.

## PBR renderer (`selm-render`)

The renderer is written from scratch in Rust with only `selm-core` and `png` as dependencies.
It is not a wrapper around Blender, Cycles, Embree, or any proprietary engine.

**Pipeline**

1. **Scene build** — walks the `Design` graph: walls are rebuilt with `wall_pieces` and
   `wall_opening_parts` (door leaves and glass panes), window elements are split into wood
   frames and thin glass panes, other elements use their solids, and a ground plane is added.
   Materials come from the design material table with renderer overrides (glass transmission
   0.92 / IOR 1.5, water 0.85 / 1.33, steel metallic 0.9, interior plaster/light-concrete
   mixing for walls/floors/ceilings).
2. **Sun** — solar position is ported from the JS NOAA formulas (`date`, `lat`, `lon`, `tz`,
   `hour` from the sunlight element or defaults `2026-06-21`, `-6.2`, `106.8`, `7`, `10:00`).
3. **BVH** — median-split AABB tree, leaf size ≤ 4, Möller–Trumbore two-sided intersection,
   separate shadow traversal that skips glass (`shadow_transparent`).
4. **Path tracing** — per sample: direct sun NEE with a 1° soft-shadow cone; sky NEE with 4
   stratified cosine samples (1 in interior mode); interior fill-light disk NEE (2 samples);
   GGX specular sampling for metals/glossy surfaces; Fresnel glass with refraction and
   upward-biased sky reflection; cosine-weighted diffuse bounce; Russian roulette from depth 2;
   sky gradient + sun glow on escape rays.
5. **Post** — firefly clamp, edge-aware bilateral denoise (adaptive colour sigma), exposure,
   ACES fitted tonemap, gamma 2.2, RGBA8 PNG.
6. **Determinism** — per-pixel xorshift RNG seeded from `(seed, y, x)`; the same seed and
   settings produce bit-identical output (covered by a unit test).

**Procedural patterns** — brick courses (75 mm × 225 mm with mortar lines and per-brick
variation), roof tile rows (280 mm × 240 mm), grass multi-scale hash noise, concrete noise,
wood plank stripes. These are evaluated in world space at hit time; no textures are loaded.

**Camera presets** — `exterior` frames the building focus bounds (walls/roof/floor/columns/
beams/stairs/doors/windows, excluding road/landscape) at 36° vertical FOV, azimuth 122°,
elevation 13°; `interior` picks the largest floor polygon, aims at its largest window opening
and places the eye on the opposite side at 1550 mm; `custom` takes eye/target/FOV.

**Measured output** (release build, 4 threads, this machine):

| Render | Resolution | SPP | Bounces | Triangles | Time (final run) | Output |
|---|---|---:|---:|---:|---:|---|
| Demo exterior | 1280×720 | 48 | 4 | 1238 | 108.19 s | `benchmarks/rust/renders/demo-exterior-1280x720.png` |
| Demo interior | 1280×720 | 32 | 3 | 1238 | 304.99 s | `benchmarks/rust/renders/demo-interior-1280x720.png` |
| 752 exterior | 1280×720 | 48 | 4 | 4046 | 73.59 s | `benchmarks/rust/renders/752-exterior-1280x720.png` |
| 752 interior | 960×540 | 32 | 3 | 4046 | 100.28 s | `benchmarks/rust/renders/752-interior-960x540.png` |

The final run was measured while the shared machine was under heavy external load (load
average ~6–7 on 4 cores); an earlier isolated run of the same settings took 43.98 s, 134.82 s,
33.76 s and 44.82 s respectively. Both sets are honest; the JSON files record the final run.

Each render has a sibling `.json` with camera eye/target, sun direction, triangle/material
counts, thread count, time and ms/spp. The GUI Render tab runs the same renderer on a
background thread, displays the image, reports the same stats and saves PNG.

## CAD upgrades in 1.3.0

**DXF writer** (`selm-formats/src/dxf.rs`)

- `DIMENSION` — two linear dimensions per floor polygon (horizontal width below the room,
  vertical depth to the left), each with a real `*D<n>` geometry block (extension lines,
  dimension line, `SOLID` arrowheads, `MTEXT` measurement, `Defpoints` points), `BLOCK_RECORD`
  entries, `AcDbDimension` + `AcDbAlignedDimension` + `AcDbRotatedDimension` subclass markers.
- `HATCH` — solid-fill hatch on layer `A-HATCH` for every floor polygon and roof footprint,
  emitted before the outline so the outline draws on top.
- `MTEXT` — room labels are written as `AcDbMText` (attachment 5, height 200); metadata
  chunks stay `TEXT` on `SELM-META`.
- **ACI layer colours** — layer hex colours are mapped to the nearest AutoCAD Color Index
  instead of a fixed colour 7.
- **Import** — `MTEXT` is parsed back into label elements; `XLINE`/`RAY` entities from DWG
  are mapped to polylines by the JS recovery bridge.

**2D Plan GUI**

- **OSNAP** — snap markers for wall endpoints (`END`), wall midpoints (`MID`), opening jambs
  (`JAMB`), floor/polyline vertices (`VERT`) and column/asset centres (`CEN`), within 12 px,
  with a marker and label; toggle in the toolbar or Edit menu.
- **Measure** — click two snapped points to draw a dimension line with distance in mm, m and
  angle in degrees; `Esc` clears.
- **Undo / redo** — 64-step design snapshot stack (`Ctrl+Z`, `Ctrl+Y` / `Ctrl+Shift+Z`).
- **Edit** — delete selected (`Del`), duplicate (`Ctrl+D`, +500/+500 mm), move selected with
  arrow keys (100 mm, Shift = 1000 mm); takeoff and verify recompute after every edit.
- **Toolbar** — `OSNAP`, `MEASURE`, `UNDO`, `REDO`, `DELETE`, `DUPLICATE` overlay buttons.

## GUI guide (`selm-gui`)

Tabs (keys `1`–`9`):

1. **2D Plan** — CAD plan view with adaptive grid, axes, walls with door swings and window
   symbols, floors, columns, beams, stairs, roofs, roads, furniture, labels; pan (drag),
   zoom (wheel, cursor-anchored), select (click), fit (double-click); OSNAP, measure,
   undo/redo, delete/duplicate/move; scale bar and cursor coordinates in mm.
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
8. **Render** — camera (exterior/interior), resolution presets (640×360, 960×540, 1280×720),
   samples, bounces, exposure, sun hour, Render, Save PNG, live status and last-render stats;
   image displayed in the panel.
9. **Files & Export** — open path (JSON/DSL/DXF/DWG/SKP), demo/752 presets, save JSON, export
   buttons for 14 formats, export log, about.

Menu bar: File (open presets, save, export submenu, quit), Edit (undo/redo, duplicate, delete,
measure, OSNAP), View (tabs, grid/labels/solids), Tools (verify, takeoff, nano generate/eval,
PBR render, screenshot), Help. `Ctrl+S` saves JSON.

Headless modes for evidence/CI:

```bash
selm-gui --tab plan --screenshot plan.png --frames 20
selm-gui --tab walk --tour --seconds 40          # auto-tour (record with ffmpeg x11grab)
selm-gui --export-all outdir                     # export all 14 formats without a window
selm-gui design.json --tab render --render-out render.png \
    --render-camera exterior --render-size 1280x720 --render-spp 32 \
    --screenshot render-tab.png
```

## Measured parity and validation

See `benchmarks/rust/rust-validation.md` for the full evidence table. Summary:

- **Core parity** (`cargo test -p selm-core`): demo 38 elements / 84 solids / 80 m² / 66.2 m
  wall; takeoff concrete 17.488 m³, bricks 14882, formwork 201.705 m², rebar 1748.8 kg,
  paint 423.48 m², cost IDR 569,399,811; 752 benchmark 108 elements / 99 solids / 639.094 m² /
  70.7 m² deck / 38 windows / 153.104 m² frame / 9 entry doors; takeoff concrete 104.612 m³,
  bricks 62044, formwork 1189.555 m², rebar 10461.2 kg, paint 2142.619 m², cost IDR 678,898,347.
- **Nano parity** (`cargo test -p selm-nano`): held-out NLL 0.8694, perplexity 2.386,
  top-1 82.27%, top-5 94.17%; grammar-masked 58/58 valid, 49 unique; `generateDSL` 30 lines
  validRate 1.0, nanoRate 1.0, fallback 0, unique 27, commands 12, compile/verify 0 errors;
  generated line set SHA-256 identical to the JS engine.
- **Render tests** (`cargo test -p selm-render`): 4/4 — solar position sanity, BVH nearest
  hit + occlusion, same-seed bit-identical non-blank render, interior render.
- **DXF**: strict AC1015 R2000; ezdxf `readfile` + audit 0 errors / 0 fixes on demo (827
  entities incl. 10 DIMENSION, 6 HATCH, 5 MTEXT, 11 `*D` blocks) and 752 (1188 entities incl.
  36 DIMENSION, 27 HATCH, 9 MTEXT); DXF round-trip JSON equality exact (38/38 elements).
- **IFC4**: IfcOpenShell 0 validation issues; demo 36 products / 33 with geometry; 752 102/99;
  spatial hierarchy 1/1/1/1.
- **GLB**: Khronos glTF-Validator 0 errors, 0 warnings, 0 infos, 0 hints on both models.
- **OBJ/STL/DAE/SVG/PNG**: trimesh loads, XML well-formed, Pillow non-blank 1600×1000.
- **DWG/SKP bridge**: demo DWG 38,468 bytes (LibreDWG `dwgread` SUCCESS → DXF), SKP 57,979
  bytes; both re-import to 38 elements with all types preserved; 752 DWG 54,772 bytes, SKP
  73,730 bytes, both re-import 108 elements.
- **DWG version coverage**: 31/37 real LibreDWG fixtures imported across R10, R11, R14, 2000,
  2004, 2007, 2010, 2013 and 2018; pre-R10 (AC1003/AC2.10/AC1004) and one ACIS `Solid3D`
  fixture are honest gaps (see `benchmarks/rust/dwg-version-coverage.md`).
- **GUI**: 9 tab screenshots (including Render tab with live path-traced image), 2D OSNAP /
  measure / delete / undo / redo / duplicate / move screenshots, 42 s demo walkthrough video
  and 32 s 752 walkthrough video recorded from the native app.

## Honest scope

The Rust app is a serious, measured, lightweight unified CAD/BIM workspace with an original
CPU path tracer. It is **not** a complete clone of AutoCAD, SketchUp, Enscape, V-Ray or
Twinmotion: it does not implement every AutoCAD command, ARX/LISP runtime, dynamic blocks,
xrefs, layouts/paperspace plotting, ACIS solids, or every SketchUp extension and Ruby API;
the renderer is a CPU path tracer without GPU denoising, displacement, caustics, volumetrics,
HDRI environment maps or light caches, and its interior renders take minutes rather than
seconds. DWG/SKP binary encoding/decoding is delegated to the existing JS recovery engines
through `scripts/rs-bridge.mjs`. The nano model is SELM's own 109,219-parameter character
model; it is not a recovery or clone of any proprietary model.
