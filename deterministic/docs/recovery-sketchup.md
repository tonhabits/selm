# SketchUp Headless Recovery (SELM Deterministic 1.0.0)

Tujuan: menjalankan fungsi SketchUp yang dibutuhkan pipeline SELM secara presisi di Linux dan Windows **tanpa SketchUp terpasang**, sambil tetap kompatibel dengan ekstensi Ruby SELM asli saat SketchUp tersedia.

## Arsitektur

| Modul | Fungsi |
| --- | --- |
| `src/recovery/sketchup/model.js` | Ruby API compatible: Model, Entities, Group, ComponentInstance/Definition, Face, Edge, Vertex, Loop, Material, Layer, Camera, View, ShadowInfo, Pages, Selection, Transform, Bounds, AttributeHolder |
| `src/recovery/sketchup/skp.js` | Tulis/baca SKP VFF 2021+ via `openskp`; fallback SKP 2017; `skpInfo` |
| `src/recovery/sketchup/exporters.js` | Export SKP/DXF/DWG/GLB/OBJ/STL/IFC4/DAE/JSON/SVG/PNG; import SKP/DXF/DWG/JSON; `mergeModel` |
| `src/recovery/sketchup/render.js` | Software renderer SVG/PNG (grid, axes, shadow, edge, material) via resvg-js |
| `src/recovery/sketchup/ops.js` | Semua aksi bridge (create_solids, load_model, get_scene, save, screenshot, export_*, import_*, camera, shadow, pages, measure, stats, cleanup, make_faces, select, apply_material, delete_by_tag, zoom_extents, create_demo_house) |
| `src/recovery/sketchup/bridge.js` | HTTP bridge :4571 (`/status`, `/exec`) |
| `src/recovery/sketchup/ruby-runtime/` | `sketchup.rb` shim + `run.rb` untuk menjalankan ekstensi Ruby SELM asli tanpa SketchUp |
| `src/bridges/sketchup-client.js` | Client auto-start bridge (Node default, Ruby opsional) |

## Model API

- `Sketchup.active_model`, `model.entities.add_group`, `add_face`, `add_line`, `add_text`, `add_dimension_linear`, `add_image` (jika ada), `model.layers.add`, `model.materials.add`, `model.pages.add`, `model.active_view.camera`, `model.shadow_info`, `model.selection`, `model.start_operation/commit_operation/abort_operation`.
- Group/Face/Edge/Text mendukung `set_attribute`/`get_attribute`; atribut `selm` (`id`, `type`, `params`, `solid`) dipakai untuk round-trip exact.
- Satuan internal: inci (SketchUp native); konversi `mm()`/`toMm()` tersedia.

## SKP & format

- `modelToSkpBytes(model, { format: "vff" })` → SKP VFF 2021+; `skpBytesToModel(bytes)` → Model; `writeSkpFile`/`readSkpFile`; `skpInfo(bytes)` → `{ valid, version, layers, materials, definitions, rootVertices, rootEdges, rootFaces, rootInstances, pages, camera }`.
- Export: GLB (glTF 2.0 binary), OBJ, STL ASCII, IFC4 STEP, DAE COLLADA, DXF, DWG, JSON, SVG, PNG.
- Import: SKP, DXF, DWG, JSON.

## Bridge HTTP :4571

`GET /status` → service, runtime, entities, layers, materials. `POST /exec` dengan `{ action, params }`. Start: `npm run sketchup:bridge` atau `node src/cli.js sketchup bridge [--runtime node|ruby]`.

## Ruby runtime (opsional)

`ruby src/recovery/sketchup/ruby-runtime/run.rb --port 4571` memuat `src/bridges/sketchup/selm.rb` (ekstensi asli, tanpa modifikasi) di atas shim `sketchup.rb`. Test `tests/deterministic.test.js` menjalankan create_demo_house, inspect, save .skp, screenshot PNG, export DXF. Di Windows tanpa Ruby, Node headless engine tetap menjadi default dan seluruh fitur tetap berjalan.

## Reverse sync exact

`selm.sketchup.sync` pada Node engine memakai `load_model` (model JSON lengkap dari `designToSkpModel`), sehingga `selm.sketchup.reverse_sync` mengembalikan design graph identik: 38 elemen, 84 solids, 80 m², 66.2 m wall, params + id sama. Pada Ruby runtime (ekstensi asli), sync memakai `create_solids` (satu group per solid) sehingga reverse sync menghasilkan satu elemen per solid — perilaku yang sama dengan SketchUp asli.

## Verifikasi

`npm run recovery:verify` (17 checks) + test di `tests/deterministic.test.js` (model/SKP round-trip, 10 format export, bridge load_model/save/screenshot/GLB, Ruby runtime).
