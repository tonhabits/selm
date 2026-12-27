# SELM Deterministic — Rust Engine Validation (v1.2.0)

Engine: `selm-rs` / `selm-gui` release build (Rust 1.99.0, `--release`, stripped). All numbers below are from the release binaries in this run.

## Test suite

| Suite | Result |
|---|---|
| `cargo test` selm-core | 3/3 parity |
| `cargo test` selm-nano | 3/3 parity |
| `cargo test` workspace | 6/6 |

## SELM-Nano parity vs JS reference

| Metric | Rust | JS reference | Match |
|---|---:|---:|:---:|
| Held-out NLL | 0.8694 | 0.8694 | yes |
| Held-out perplexity | 2.386 | 2.386 | yes |
| Held-out top-1 | 82.27% | 82.27% | yes |
| Held-out top-5 | 94.17% | 94.17% | yes |
| Train NLL / ppl | 0.8252 / 2.282 | 0.8252 / 2.282 | yes |
| Bigram baseline NLL / ppl | 1.6356 / 5.132 | 1.6356 / 5.132 | yes |
| Grammar-masked raw | 58/58 valid, 49 unique, success 80.56% | 58/58, 49 unique, 80.56% | yes |
| `generateDSL` 30 lines | validRate 1.0, nanoRate 1.0, fallback 0, unique 27, commands 12 | same | yes |
| Compile / verify | 0 compile errors, 0 verify errors, 1 warning, 27 elements | same | yes |
| Template baseline | 100/100 valid, 79 unique | 100/100, 79 unique | yes |
| Raw prompt completion | 0/10 valid | 0/10 | yes |
| Corpus chars train / held-out | 122953 / 30384 | 122953 / 30384 | yes |

Generated line sets are bit-identical to the JS engine: `generateDSL` SHA-256 `b4ef1b8037fbec9a5dc3481305d37b0fd4c530142ecee3fa47fb8738657e5fd7`, raw grammar SHA-256 `2b87f6efdac9ca02c117a0b003413b32c108a96b2141b8372be2be1edf112714`.

## External validators on Rust exports

| Check | demo house | 752 High St |
|---|---|---|
| DXF (ezdxf strict `readfile` + audit) | AC1032, 800 entities, 15 layers, audit 0 errors / 0 fixes | AC1015, 1125 entities, 16 layers, audit 0 errors / 0 fixes |
| IFC4 (IfcOpenShell validate) | IFC4, 68459 bytes, 0 validation issues; walls 17, slabs 5, columns 4, stairs 1, roofs 1, face sets 84, property sets 33 | IFC4, 121719 bytes, 0 validation issues; walls 36, slabs 18, columns 36, stairs 0, roofs 9, face sets 99, property sets 99 |
| GLB (trimesh) | 3132 verts, 1044 faces | 3564 verts, 1188 faces |
| OBJ (trimesh) | 1782 verts, 1044 faces | 2376 verts, 1188 faces |
| STL (trimesh) | 543 verts, 1044 faces | 792 verts, 1188 faces, watertight true |
| DAE (XML well-formed) | 33 geometries, 33 triangle sets | 99 geometries, 99 triangle sets |
| SVG (XML well-formed) | 25253 bytes | 53928 bytes |
| PNG demo-rumah-2br-axon.png (Pillow) | 1600×1000, 4238 colors, non-background 51.3% | |
| PNG demo-rumah-2br-iso.png (Pillow) | 1600×1000, 1361 colors, non-background 33.3% | |
| PNG 752-high-st-axon.png (Pillow) | | 1600×1000, 4099 colors, non-background 22.6% |
| PNG 752-high-st-iso.png (Pillow) | | 1600×1000, 2144 colors, non-background 27.1% |
| Walkthrough HTML | 65199 bytes, canvas True, WASD True, minimap True | 92728 bytes, canvas True, WASD True, minimap True |
| Takeoff CSV | 39 rows | 109 rows |

### Khronos glTF-Validator

| File | Errors | Warnings | Infos | Hints | Generator | Draw calls | Vertices | Triangles | Materials |
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|
| demo-rumah-2br.glb | 0 | 0 | 0 | 0 | SELM Rust Exporter | 7 | 3132 | 1044 | 7 |
| 752-high-st.glb | 0 | 0 | 0 | 0 | SELM Rust Exporter | 4 | 3564 | 1188 | 4 |

## Round-trip and AutoCAD ↔ SketchUp bridge

- DXF export → Rust import: JSON equality exact (True).
- DWG export via bridge: 38467 bytes; LibreDWG `dwgread` → SUCCESS (223416 byte DXF); re-import 38 elements.
- SKP export via bridge: 57950 bytes; re-import 38 elements.

## GUI evidence

- Screenshots (1280×800, native eframe app): `gui-plan.png`, `gui-3d.png`, `gui-walk.png`, `gui-takeoff.png`, `gui-layers.png`, `gui-inspector.png`, `gui-nano.png`, `gui-files.png`, `gui-752-plan.png`, `gui-752-3d.png`, `gui-752-walk.png`.
- Walkthrough videos recorded from the native app: `rust-walkthrough-demo.mp4` (42 s, demo house auto-tour through all 5 rooms and doors), `rust-walkthrough-752.mp4` (32 s, 9-apartment auto-tour), `rust-walkthrough-demo-contact-sheet.png`.
- Headless export check: `selm-gui --export-all` wrote all 14 formats including DWG/SKP bridge outputs.
