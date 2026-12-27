# Peta Replace Referensi → SELM

Dokumen ini memetakan setiap fitur dari **8 video referensi** dan **SUAPP AI + SUAPP ELF** ke implementasi SELM yang menggantikannya — deterministik, lokal, dan terverifikasi.

## 8 Video Referensi

| # | Referensi | Fitur referensi | Replace SELM | Status |
| --- | --- | --- | --- | --- |
| 1 | 5D Model di browser | Toggle paket/MEP, explode, level, cut roof, Gantt, cash flow, ubah rate live | **Control Deck 4D/5D** + tab **4D/5D**: timeline scrubber, play/pause, phase ribbon, ghost future, phase color, explode fase, cut roof, layer preset Structure/Envelope/Fit-out, Gantt 38 aktivitas (klik bar → lompat hari + pilih elemen), cash flow S-curve, slider rate live | ✅ terverifikasi via CDP |
| 2 | Takeoff drawing pack | Benchmark takeoff, confidence, flag human review | **Takeoff deterministik** dari solid eksak: luas lantai, dinding bruto/netto, bata 60/m², beton, baja, kayu, kaca, genteng, aspal, atap, jalan, pintu/jendela, tangga, furnitur + **confidence** + **review flags** + asumsi eksplisit | ✅ (benchmark vs drawing pack masih roadmap) |
| 3 | Image editing per objek | Edit per objek, layer, hex color, konsistensi tahap, ekstraksi objek | **Inspector** per elemen (material, fase, parameter), **Isolate** elemen, layer toggle + preset paket, material palette deterministik, konsep palet AIC | ✅ |
| 4 | Walkable 3D building | Walkthrough, material nyata, critic loop, dusk mode | **3D viewport** orbit + picking + eye preset + **lighting jam 0–24** (siang/dusk/malam), material nyata dari design graph, **critic loop** (`selm.design.critic`: verify → repair → verify + flags), AIA animation | ✅ (first-person walk masih roadmap) |
| 5 | Bongkar objek 3D | Kit of parts, cut list, stress test, prefab | **BOM / cut list** (18 part), explode fase, isolate, parametric assets, construction sheets | ✅ (stress test masih roadmap) |
| 6 | Foto → bata, 10 sheet, video, flood | Dekomposisi, gambar konstruksi, video briefing, simulasi banjir | **Element graph** deterministik, **6 construction sheets** (A-001 Cover, A-101 Floor Plan, A-102 Roof Plan, A-201 Elevations, A-301 Takeoff & Cost, A-302 BOM/Cut List) SVG + HTML print→PDF, AIA animation HTML, sunlight NOAA | ✅ (flood simulation masih roadmap) |
| 7 | Great Rhombicosidodecahedron | Geometri sejati non-generative | **Kernel solid eksak** (box, orientedBox, prism, cylinder, cone) + generator parametrik; tidak ada bentuk hasil tebakan model | ✅ |
| 8 | Data viz tanpa video AI | Remotion-style timeline, data publik, narasi | **AIA animation** murni kode + **Gantt/cash flow SVG** + data deterministik dari design graph | ✅ (Remotion-style timeline masih roadmap) |

## SUAPP AI (6 modul)

| SUAPP | Replace SELM | Lebih dari referensi |
| --- | --- | --- |
| AIR | `selm.render.svg` — plan/axon SVG deterministik, tema material, dimensi | Plan SVG punya `data-id/data-phase/data-start/data-end` sehingga ikut 4D; bisa di-klik untuk inspector |
| AIC | `selm.concept.generate` — 5 palet material + axon | Palet diterapkan ke design graph yang sama, bukan gambar terpisah |
| AIA | `selm.animate.generate` — camera orbit HTML5 canvas | Self-contained, tanpa dependensi |
| AIM | `selm.asset.add` + generator parametrik | 8 aset + dinding/atap/tangga/kolom/balok; semua punya volume & biaya 5D |
| AIT | `selm.agent.run` — planner ID/EN, 35+ tool, DAG paralel, critic loop | Semua lokal, tanpa API key; SSE timeline di UI |
| AIF | Web UI `npm run web` | Control Deck 4D/5D, tab 4D/5D, command palette, inspector, isolate, lighting |

## SUAPP ELF (8 plugin)

| ELF | Replace SELM | Lebih dari referensi |
| --- | --- | --- |
| Road Elf | `selm.road.add` | Centerline, lebar, elevasi, curb, marka; masuk takeoff aspal & 4D |
| Sunlight Elf | `selm.sunlight.analyze` | NOAA + ray-cast AABB; terhubung ke lighting 3D (jam 0–24) |
| Material Elf | `selm.material.apply/list` | 11 material + custom; rate 5D per material |
| CleanUp Elf | `selm.cleanup.run` + critic loop | Dedupe, hapus invalid, purge; critic loop verify→repair→verify |
| MakeFace Elf | `selm.makefaces.run` + Ruby `make_faces` | Polyline tertutup → slab |
| Selection Elf | `selm.select.query` + Ruby `select` | Filter type/layer/material/name/area + isolate di UI |
| AIFlow Elf | `selm.nano.generate`, `selm.aiflow.generate` | SELM-Nano 109K params grammar-constrained; LLM lokal opsional |
| HouseLayout Elf | `selm.house.layout` + `selm.parametric.update` | Rooms → walls + bukaan + kolom/balok + atap + jalan + tangga + furnitur; parametrik live |

## Bukti Verifikasi

- `npm test`: **35/35 lulus** (kernel, DSL, DXF R12, sunlight, Nano, agent, web, control, takeoff/cashflow/sheets).
- **SketchUp 2026** (26.0.429, Ruby 3.2.2): sync 84 solids → 84 groups, 8 layer, 7 material; `set_shadow` timezone `10:00 +0700`; `zoom_extents`; screenshot 1600×900.
- **AutoCAD 2021** `accoreconsole.exe`: DXF R12 (AC1009) dibuka, `Regenerating model`, `_ZOOM _E`, `_QUIT` bersih, exit 0.
- **Web UI** via CDP (Edge headless): 4D slider drag, play/pause, 5D rate live + reset, parametric live rebuild, plan click, 3D picking, inspector apply, layer toggle/preset, isolate, cut roof, Gantt click, cash flow, takeoff, BOM, command palette, dusk/night lighting — 0 console error setelah reload bersih.
