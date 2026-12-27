# SELM Deterministic — External Tool Validation

Generated: 2026-12-27T18:06:35.863Z

| Tool | Version | Result |
|---|---|---|
| ezdxf (DXF audit) | 1.4.5 | PASS |
| IfcOpenShell (IFC4 validation) | 0.9.0.post1 | PASS |
| trimesh (GLB/OBJ/STL) | 5.2.6 | PASS |
| Pillow (PNG render) | 13.0.0 | PASS |
| Khronos glTF-Validator | 2.0.0-dev.3.10 | PASS |
| GNU LibreDWG CLI | dwgread 0.15.9629 | PASS |
| Real-world DWG import (LibreDWG test-data) | — | PASS |

## ezdxf — DXF audit

| File | DXF version | Entities | Layers | Blocks | Audit errors | Audit fixes | Types |
|---|---|---:|---:|---:|---:|---:|---|
| demo DXF | AC1032 | 801 | 15 | 4 | 0 | 0 | 3DFACE:554, TEXT:150, LWPOLYLINE:79, LINE:16, DIMENSION:2 |
| 752 benchmark DXF | AC1032 | 1099 | 16 | 4 | 0 | 0 | 3DFACE:648, TEXT:256, LWPOLYLINE:99, LINE:94, DIMENSION:2 |

## IfcOpenShell — IFC4 validation

| File | Schema | Entities | Validation issues | Products / with geometry | Spatial (Project/Site/Building/Storey) |
|---|---|---:|---:|---|---|
| demo IFC | IFC4 | 455 | 0 | 36 / 33 | 1/1/1/1 |
| 752 benchmark IFC | IFC4 | 1233 | 0 | 102 / 99 | 1/1/1/1 |

## trimesh — mesh load

| File | Vertices | Faces | Extents (m) | Volume (m³) | Area (m²) | Watertight |
|---|---:|---:|---|---:|---:|---|
| demo GLB | 1902 | 1044 | 12.7 × 5.433 × 14.45 | 169.889 | 942.811 | false |
| demo OBJ | 1782 | 1044 | 12.7 × 5.433 × 14.45 | 169.889 | 942.811 | false |
| demo STL | 543 | 1044 | 12.7 × 5.433 × 14.45 | 169.889 | 942.811 | false |
| 752 benchmark GLB | 2376 | 1188 | 67.941 × 3.05 × 27.858 | 372.845 | 4854.111 | false |

## Pillow — PNG render

| File | Size | Mode | Unique colors | Stddev RGB | Non-blank |
|---|---|---|---:|---|---|
| demo PNG render | 1600×900 | RGBA | 6624 | 50.73, 26.58, 13.54 | true |

## Khronos glTF-Validator — GLB

| File | Errors | Warnings | Infos | Hints | Generator | Draw calls | Vertices | Triangles | Materials |
|---|---:|---:|---:|---:|---|---:|---:|---:|---:|
| demo GLB | 0 | 0 | 33 | 0 | OpenSKP TypeScript Exporter | 33 | 1902 | 1044 | 7 |
| 752 benchmark GLB | 0 | 0 | 99 | 0 | OpenSKP TypeScript Exporter | 99 | 2376 | 1188 | 4 |

## GNU LibreDWG CLI — DWG → DXF

| File | Exit code | Output bytes | ezdxf audit errors | ezdxf entities |
|---|---:|---:|---:|---:|
| demo DWG | 0 | 223960 | 0 | 801 |
| 752 benchmark DWG | 0 | 306240 | 0 | 1099 |

## Real-world DWG import (LibreDWG test-data)

| File | Import | Elements | Types |
|---|---|---:|---|
| example_2000.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_2004.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_2007.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_2010.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_2013.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_2018.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| example_r13.dwg | OK | 1345 | polyline, arc, label, circle, dimension |
| example_r14.dwg | OK | 46 | polyline, arc, label, circle, hatch, dimension |
| sample_2000.dwg | OK | 6 | circle, label, polyline |
| sample_2018.dwg | OK | 6 | circle, label, polyline |

| Version dir | Files | OK | Fail | Avg elements |
|---|---:|---:|---:|---:|
| 2000 | 22 | 22 | 0 | 2 |
| 2004 | 21 | 21 | 0 | 1 |
| 2007 | 19 | 19 | 0 | 1 |
| 2010 | 18 | 18 | 0 | 1 |
| 2013 | 20 | 20 | 0 | 23 |
| 2018 | 44 | 44 | 0 | 1738 |

Round-trip: `example_2000.dwg` → SELM import (46 elements) → DXF → ezdxf audit: 0 errors, 900 entities.
