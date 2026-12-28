# SELM Deterministic — Rust Engine Validation (v1.3.0)

Engine: `selm-rs` / `selm-gui` release build (Rust 1.99.0, `--release`, stripped). All numbers below are from the release binaries in this run.

## Test suite

| Suite | Result |
|---|---|
| `cargo test --workspace` | **10/10 pass** (selm-core 3/3, selm-nano 3/3, selm-render 4/4) |
| `npm test` (JS engine) | 50/50 pass |

## SELM-Nano parity vs JS reference

| Metric | Rust | JS reference | Match |
|---|---:|---:|:---:|
| Held-out NLL | 0.8694 | 0.8694 | yes |
| Held-out perplexity | 2.386 | 2.386 | yes |
| Held-out top-1 | 82.27% | 82.27% | yes |
| Held-out top-5 | 94.17% | 94.17% | yes |
| Grammar-masked raw | 58/58 valid, 49 unique | 58/58, 49 unique | yes |
| `generateDSL` 30 lines | validRate 1.0, nanoRate 1.0, fallback 0, unique 27, commands 12 | same | yes |
| Compile / verify | 0 compile errors, 0 verify errors, 1 warning, 27 elements | same | yes |
| Template baseline | 100/100 valid, 79 unique | 100/100, 79 unique | yes |
| Raw prompt completion | 0/10 valid | 0/10 | yes |

Generated line sets are bit-identical to the JS engine: `generateDSL` SHA-256 `b4ef1b8037fbec9a5dc3481305d37b0fd4c530142ecee3fa47fb8738657e5fd7`, raw grammar SHA-256 `2b87f6efdac9ca02c117a0b003413b32c108a96b2141b8372be2be1edf112714`.

## PBR path tracer (`selm-render`)

| Render | Resolution | SPP | Bounces | Triangles | Materials | Threads | Time | ms/spp | Mean lum | Std lum | Unique colors | Non-blank |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|
| 752-exterior-1280x720.png | 1280×720 | 48 | 4 | 4046 | 6 | 4 | 73.59 s | 1533.0 | 132.53 | 46.75 | 26941 | yes |
| 752-interior-960x540.png | 960×540 | 32 | 3 | 4046 | 6 | 4 | 100.28 s | 3133.7 | 182.39 | 52.64 | 26218 | yes |
| demo-exterior-1280x720.png | 1280×720 | 48 | 4 | 1238 | 8 | 4 | 108.19 s | 2253.9 | 127.56 | 52.88 | 20403 | yes |
| demo-interior-1280x720.png | 1280×720 | 32 | 3 | 1238 | 8 | 4 | 304.99 s | 9531.0 | 171.79 | 48.07 | 24245 | yes |

Unit tests (`cargo test -p selm-render`): solar position sanity, BVH nearest hit + occlusion, same-seed bit-identical non-blank render, interior render. Camera eye/target, sun direction and full stats are in each sibling `.json`.

## External validators on Rust exports

| Check | demo house | 752 High St |
|---|---|---|
| DXF (ezdxf strict `readfile` + audit) | AC1015, 827 entities, 16 layers, audit 0 errors / 0 fixes; types {"LWPOLYLINE": 79, "LINE": 16, "3DFACE": 545, "HATCH": 6, "MTEXT": 5, "DIMENSION": 10, "TEXT": 166} | AC1015, 1188 entities, 17 layers, audit 0 errors / 0 fixes; types {"LWPOLYLINE": 99, "LINE": 94, "3DFACE": 648, "HATCH": 27, "MTEXT": 9, "DIMENSION": 36, "TEXT": 275} |
| IFC4 (IfcOpenShell validate) | IFC4, 68459 bytes, 0 validation issues; walls 17, slabs 5, columns 4, stairs 1, roofs 1, face sets 84, property sets 33 | IFC4, 121719 bytes, 0 validation issues; walls 36, slabs 18, columns 36, stairs 0, roofs 9, face sets 99, property sets 99 |
| GLB (trimesh) | 3132 verts, 1044 faces | 3564 verts, 1188 faces |
| OBJ (trimesh) | 1782 verts, 1044 faces | 2376 verts, 1188 faces |
| STL (trimesh) | 543 verts, 1044 faces | 792 verts, 1188 faces, watertight True |
| DAE (XML well-formed) | 33 geometries, 33 triangle sets | 99 geometries, 99 triangle sets |
| SVG (XML well-formed) | 25253 bytes | 53928 bytes |
| PNG demo-rumah-2br-axon.png (Pillow) | 1600×1000, 4238 colors, non-background 51.3% | |
| PNG demo-rumah-2br-iso.png (Pillow) | 1600×1000, 1361 colors, non-background 33.3% | |
| PNG 752-high-st-axon.png (Pillow) | | 1600×1000, 4099 colors, non-background 22.6% |
| PNG 752-high-st-iso.png (Pillow) | | 1600×1000, 2144 colors, non-background 27.1% |
| Walkthrough HTML | 65199 bytes, canvas True, WASD True, minimap True | 92728 bytes, canvas True, WASD True, minimap True |
| Takeoff CSV | 39 rows | 109 rows |

### Khronos glTF-Validator

| File | Errors | Warnings | Infos | Hints | Generator | Vertices | Triangles | Materials |
|---|---:|---:|---:|---:|---|---:|---:|---:|
| demo-rumah-2br.glb | 0 | 0 | 0 | 0 | SELM Rust Exporter | 3132 | 1044 | 7 |
| 752-high-st.glb | 0 | 0 | 0 | 0 | SELM Rust Exporter | 3564 | 1188 | 4 |

## Round-trip and AutoCAD ↔ SketchUp bridge

- DXF export → Rust import: JSON equality exact (True).
- DWG export via bridge: demo 38467 bytes; LibreDWG `dwgread` → SUCCESS (223416 byte DXF); re-import 38 elements. 752 54772 bytes; re-import 108 elements.
- SKP export via bridge: demo 57944 bytes; re-import 38 elements. 752 73702 bytes; re-import 108 elements.

## DWG / SKP version coverage

Real LibreDWG test-data fixtures: **31/37** imported across 12 versions. Full table: `dwg-version-coverage.md`.

| Version | Files | Imported | Elements | Solids |
|---|---|---|---|---|
| r2.6 | 2 | 0/2 | 0 | 0 |
| r2.10 | 2 | 0/2 | 0 | 0 |
| r9 | 1 | 0/1 | 0 | 0 |
| r10 | 2 | 2/2 | 10 | 0 |
| r11 | 3 | 3/3 | 1081 | 0 |
| r14 | 3 | 3/3 | 22 | 0 |
| 2000 | 4 | 3/4 | 4 | 0 |
| 2004 | 4 | 4/4 | 5 | 0 |
| 2007 | 4 | 4/4 | 5 | 0 |
| 2010 | 4 | 4/4 | 5 | 0 |
| 2013 | 4 | 4/4 | 5 | 0 |
| 2018 | 4 | 4/4 | 5 | 0 |

Honest gaps: pre-R10 DWG (AC1003 / AC2.10 / AC1004) is not supported by the JS DWG engine; one ACIS `Solid3D` fixture has no recoverable 2D/3D-mesh entities.

## GUI evidence

- Screenshots (1280×800, native eframe app): `gui-plan.png`, `gui-3d.png`, `gui-walk.png`, `gui-takeoff.png`, `gui-layers.png`, `gui-inspector.png`, `gui-nano.png`, `gui-render.png`, `gui-files.png`, `gui-752-plan.png`, `gui-752-3d.png`, `gui-752-walk.png`.
- 2D CAD evidence: `gui-2d-osnap.png` (MID snap marker), `gui-2d-measure.png` (10000 mm / 10.000 m / 0.0° between snapped wall corners), `gui-2d-delete.png` (37 elements after Del), `gui-2d-undo.png` (38 elements restored), `gui-2d-duplicate.png` (39 elements, Wall 6 copy), `gui-2d-move.png` (+100 mm arrow move).
- Render tab: `gui-render.png` (background-thread path trace displayed with stats and saved PNG).
- Walkthrough videos recorded from the native app: `rust-walkthrough-demo.mp4` (42 s), `rust-walkthrough-752.mp4` (32 s), `rust-walkthrough-demo-contact-sheet.png`.
- Headless export check: `selm-gui --export-all` wrote all 14 formats including DWG/SKP bridge outputs.
