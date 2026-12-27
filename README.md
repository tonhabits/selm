# SELM

**Spatial Engineering & Layout Machine** — companion lokal untuk SketchUp + AutoCAD yang membangun geometri secara **deterministik (non-generative, no slop)**, menjalankan otomasi agentik paralel, dan dilengkapi mesin neural mini (`SELM-Nano`) yang menghasilkan DSL geometri tervalidasi.

> Repo ini adalah fondasi yang bisa langsung dijalankan di laptop ini (i5-6300HQ, 8 GB RAM, GTX 960M 4 GB) tanpa GPU cloud dan tanpa API key.

## Kenapa "no slop"?

Semua output geometri berasal dari **kernel parametrik deterministik** (dinding, ruang, kolom, balok, tangga, atap, jalan, layout rumah) yang dihitung dengan matematika eksak dalam milimeter. Model neural tidak pernah "mengarang" bentuk 3D: ia hanya menghasilkan **DSL** yang dikompilasi, divalidasi, dan diverifikasi. Jika DSL tidak valid, output ditolak.

## Peta fitur: 6 modul SUAPP AI + 8 ELF

| SUAPP AI | Padanan lokal SELM | Status |
| --- | --- | --- |
| AIR (AI render) | `selm.render.svg` — render plan/axon deterministik + tema material | ✅ |
| AIC (konsep) | `selm.concept.generate` — varian palet, massing, style sheet | ✅ |
| AIA (animasi) | `selm.animate.generate` — camera path + viewer HTML | ✅ |
| AIM (3D modeling) | `selm.asset.add` + generator parametrik (dinding, atap, tangga, furnitur) | ✅ |
| AIT (asisten desain) | `selm.agent.run` — planner, tool calling, critic/verifier loop | ✅ |
| AIF (canvas) | Web UI lokal `npm run web` — canvas 2D/3D, timeline agent, artifacts | ✅ |

| SUAPP ELF | Padanan lokal SELM | Status |
| --- | --- | --- |
| Road Elf | `selm.road.add` — jalan parametrik (centerline, lebar, elevasi, curb, marka) | ✅ |
| Sunlight Elf | `selm.sunlight.analyze` — posisi matahari NOAA + ray-cast bayangan | ✅ |
| Material Elf | `selm.material.apply` — library material + apply per target | ✅ |
| CleanUp Elf | `selm.cleanup.run` — dedupe, hapus elemen invalid, purge | ✅ |
| MakeFace Elf | `selm.makefaces.run` + op Ruby `make_faces` | ✅ |
| Selection Elf | `selm.select.query` + op Ruby `select` | ✅ |
| AIFlow Elf | `selm.nano.generate` / LLM lokal opsional | ✅ |
| HouseLayout Elf | `selm.house.layout` — dinding, pintu, jendela, kolom, balok | ✅ |

## Control Deck 4D/5D + Parametrik (interaktif)

Web UI (`npm run web`) kini punya **Control Deck** yang bisa di-collapse/resize di sisi kanan, plus **command palette** (`Ctrl+K`):

- **4D · Time** — scrubber waktu (drag kursor), play/pause (`Space`), speed 0.5×–4×, loop, phase ribbon (Sitework → Structure → Envelope → Fit-out), ghost future, phase color, explode fase, dan timeline 4D overlay di viewport 3D. Elemen yang belum terbangun tampil ghost; plan SVG ikut memudar/terbangun sesuai hari.
- **5D · Cost** — total biaya, biaya per m², breakdown per fase & material, slider rate material (IDR/m³) yang menghitung ulang biaya langsung.
- **Parametric** — slider lebar/kedalaman/kamar/dinding/atap/jalan/tangga/kolom + toggle furnitur & sunlight; auto-apply (debounce) membangun ulang desain deterministik secara live. Preset siap pakai lewat command palette.
- **Layers** — toggle visibilitas per layer di plan dan 3D.
- **Inspector** — klik elemen di 3D atau plan untuk melihat material, fase, jadwal, biaya, dan mengedit parameter (tinggi dinding, pitch atap, lebar jalan, dll.) lalu Apply.
- **Camera** — slider azimuth/elevasi/zoom, preset Iso/Top/Front/Eye, auto-rotate, dan drag-orbit + scroll-zoom di canvas 3D.

Tool baru: `selm.parametric.update`, `selm.schedule.build`, `selm.schedule.state`, `selm.cost.rates`, `selm.element.update`.
Endpoint baru: `GET /api/schedule?day=`, `POST /api/parametric`, `POST /api/rates`, `POST /api/element/update`, `GET /api/export/schedule.json`, `GET /api/export/schedule.csv`.

## Integrasi SketchUp + AutoCAD

- **SketchUp 2026**: ekstensi Ruby di `src/bridges/sketchup/`. Jalankan `npm run install:sketchup` untuk menyalin ke folder Plugins. Saat SketchUp dibuka, bridge HTTP lokal aktif di `127.0.0.1:4571` (menu **Plugins → SELM**).
- **AutoCAD 2021**: bridge DXF (offline, tanpa AutoCAD) + COM/accoreconsole di `src/bridges/autocad.js`.
- **Satu sumber kebenaran**: *design graph* JSON (mm) → dikirim sebagai solids ke SketchUp, sebagai DXF ke AutoCAD, dan dirender di web canvas.

## Quick start

```bash
npm test                 # unit + integration tests (node:test)
npm run demo             # bangun rumah contoh, verifikasi, export DXF/SVG, jalankan agent
npm run nano:train       # latih SELM-Nano (109K params) dari nol di CPU
npm run nano:generate    # generate DSL tervalidasi
npm run web              # buka http://127.0.0.1:4580 (AIF canvas)
npm run mcp              # MCP server stdio untuk Capy/Claude/Cursor
npm run install:sketchup # pasang ekstensi ke SketchUp 2026
```

## Struktur

```
src/core/      kernel matematika, solid, generator, DXF, DSL, sunlight, verifier
src/nano/      SELM-Nano: tokenizer, MLP LM, dataset sintetis, training, constrained decode
src/agent/     tool registry, planner deterministik, orchestrator paralel, LLM adapter
src/mcp/       MCP server (stdio + HTTP)
src/bridges/   SketchUp Ruby extension + AutoCAD bridge
src/web/       web UI lokal (AIF canvas)
tests/         node:test
docs/          arsitektur, riset video, riset SUAPP/ELF, roadmap
```

## Lisensi

Apache-2.0 (lihat `LICENSE`).
