# Riset SUAPP AI + SUAPP ELF

## 6 Modul Utama SUAPP AI

| Modul | Fungsi SUAPP | Padanan SELM | Implementasi |
| --- | --- | --- | --- |
| **AIR** | AI rendering / image-to-image, 50+ editing tools, style gallery | `selm.render.svg` | Render plan & axon deterministik dari design graph (SVG), tema material, dimensi, title block |
| **AIC** | Text-to-image concept, 1000+ preset, multi-direction | `selm.concept.generate` | 5 palet material deterministik + render axon per varian |
| **AIA** | Image-to-video animation, camera move, video filter | `selm.animate.generate` | Camera orbit HTML5 canvas (self-contained), kontrol play/scrub |
| **AIM** | Text/image → 3D model, Part Mode, material/color edit | `selm.asset.add` + generator parametrik | 8 aset parametrik (table, chair, sofa, bed, cabinet, tree, lamp, car) + dinding/atap/tangga/kolom/balok |
| **AIT** | AI design assistant, multi-agent, baca scene SketchUp | `selm.agent.run` | Planner deterministik (ID/EN), tool registry 30+, orchestrator paralel, verifier, LLM lokal opsional |
| **AIF** | Canvas gabungan image/text/model/drawing/video/document | Web UI `npm run web` | Canvas plan/axon/3D, chat agent, timeline paralel, nano panel, files/artifacts |

## 8 Plugin SUAPP ELF

| Elf | Fungsi | Padanan SELM | Status |
| --- | --- | --- | --- |
| **Road Elf** | Jalan parametrik: curve, width, elevation, komponen | `selm.road.add` | ✅ centerline, lebar, elevasi, curb, marka putus-putus + edge line |
| **Sunlight Elf** | Analisis sinar matahari bangunan | `selm.sunlight.analyze` | ✅ posisi matahari NOAA + ray-cast AABB grid + jam penyinaran |
| **Material Elf** | Manajemen material & tekstur | `selm.material.apply`, `selm.material.list` | ✅ 11 material default + custom, apply per all/type/layer/id |
| **CleanUp Elf** | Optimasi & bersihkan model | `selm.cleanup.run` + op Ruby `cleanup` | ✅ dedupe, hapus elemen invalid, purge layer/material/definition |
| **MakeFace Elf** | Buat face dari edge/line | `selm.makefaces.run` + op Ruby `make_faces` | ✅ polyline tertutup → slab; SketchUp `edge.find_faces` |
| **Selection Elf** | Seleksi elemen cerdas | `selm.select.query` + op Ruby `select` | ✅ filter type/layer/material/name/area; SketchUp selection |
| **AIFlow Elf** | Generate image/model/video di dalam SketchUp | `selm.nano.generate`, `selm.aiflow.generate` | ✅ SELM-Nano grammar-constrained DSL; adapter LLM lokal opsional |
| **HouseLayout Elf** | Layout rumah dari denah: wall, door, window, beam, column | `selm.house.layout` | ✅ rooms → walls dengan bukaan, pintu/jendela, kolom, balok, floor, label |

## Catatan Kompetitif

- SUAPP mengandalkan cloud GPU + model generatif besar. SELM membalik hipotesis: **kualitas datang dari kelengkapan tools deterministik + verifier**, bukan dari ukuran model.
- Semua fitur di atas berjalan lokal di i5-6300HQ / 8 GB RAM / GTX 960M 4 GB tanpa API key.
- SELM-Nano-1 hanya 109.219 parameter (2,2 MB JSON), dilatih dari nol di CPU ~7,5 detik, dan menghasilkan DSL yang selalu lolos grammar + compiler.
