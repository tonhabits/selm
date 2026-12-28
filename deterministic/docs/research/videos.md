# Riset 8 Video Referensi

Semua video ditonton/ditranskrip pada 27 Desember 2026. Fokus: **no slop** — geometri harus deterministik, terukur, dan bisa diverifikasi; AI hanya boleh mengorkestrasi, bukan mengarang bentuk.

| # | Video | Inti | Pelajaran untuk SELM |
| --- | --- | --- | --- |
| 1 | [GPT-6.3 Astra for Construction: 2D Drawings to a 5D Model](https://youtu.be/FKwGpuHDdPs) | Drawing pack → takeoff NRM → elemental cost plan → ~50 aktivitas ber-logic & cost-loaded → cash flow → 5D model di browser (three.js). Fitur: toggle paket/MEP, explode, level, potong atap, Gantt, cash flow, ubah rate live. | SELM: DSL → design graph → verifier → export DXF/SVG/JSON; roadmap 5D (time + cost) di atas design graph yang sama. |
| 2 | [GPT-6.3 Astra on Construction Drawing Takeoff](https://youtu.be/iyChTN9VE_E) | Benchmark takeoff 1 sheet A1, 9 apartemen; Astra 0.13% average miss; harness > API; "don't guess, flag for human review". | SELM: verifier deterministik + confidence/flag; tidak ada angka tanpa sumber; benchmark takeoff sebagai evaluasi berikutnya. |
| 3 | [Nano Banana 3 Images for Construction & Design](https://youtu.be/us2fvguylAU) | Editing per objek, layer, hex color, konsistensi antar tahap konstruksi, ekstraksi objek, move crane/cabin. | SELM: AIC concept variants deterministik (palet + axon), AIR render SVG; bukan image-generation slop. |
| 4 | [GPT-6.3 Astra Turned Construction Drawings Into a Walkable 3D Building](https://youtu.be/qxqAyk6N9sk) | 2D → Blender → browser walkthrough; 3 tahap: build, material nyata (Polyhaven), critic loop (Claude menilai render); lift, gym, roof pool, dusk mode, sales website. | SELM: **critic loop render sudah diwujudkan di 1.5.0** (`selm-rs render --critic`: preview → ukuran luminance/clipping/crushed → adjust exposure → final + laporan JSON; bukti before/after demo exterior & interior); material library; AIA camera orbit HTML; tidak ada AI image generation — geometri dari model. |
| 5 | [NEW Claude 3D Builds Feature for Construction](https://youtu.be/VVOZEPtdns0) | Objek 3D yang bisa dibongkar, diubah, di-stress test; kit of parts; cut list; pump skid 192 parts; roof pabrikasi. | SELM: AIM parametric assets + part metadata; roadmap: kit-of-parts, cut list, stress test sederhana. |
| 6 | [NEW Claude Opus 5.6: 4 Construction Use Cases](https://youtu.be/zla9__3BcaQ) | (1) foto rumah → dekomposisi tiap bata/komponen; (2) 10 sheet gambar konstruksi; (3) video briefing driver dari kode C++ murni; (4) simulasi banjir 3 ha + redesain drainase. | SELM: dekomposisi = element graph; gambar = DXF/SVG; video = AIA HTML; simulasi = roadmap (sunlight sudah ada, drainage/fluid nanti). |
| 7 | [Great Rhombicosidodecahedron](https://youtu.be/qNoQXF2dKBs) | Objek geometri nyata (Palm Springs Art Museum) — Archimedean solid, non-generative. | SELM: **geometri sejati** — polyhedron/parametric solids dihitung eksak, bukan hasil tebakan model. |
| 8 | [Claude Code x Codex x Gemini — Data Visualize tanpa video generation AI (Remotion x GSI x PLATEAU)](https://youtu.be/T7DA5wbz08w) | Video data viz murni kode (Remotion), data publik (PLATEAU, GSI, e-Stat, OSM), narasi Gemini. | SELM: AIA animation = kode (canvas/HTML) + data deterministik; roadmap: Remotion-style timeline & data-driven viz. |

## Sintesis "No Slop"

1. **Geometri = matematika, bukan generasi.** Dinding, bukaan, atap, jalan, tangga dihitung dalam mm; setiap solid punya vertex/face eksplisit.
2. **AI = planner/orchestrator.** Model neural memilih tool/DSL; tidak pernah menulis koordinat bebas tanpa validasi.
3. **Verifier sebagai critic loop.** Setiap output dicek: dimensi positif, bukaan di dalam dinding, ruang tidak overlap, material dikenal, metrik dihitung ulang.
4. **Satu sumber kebenaran.** Design graph JSON yang sama dipakai untuk SketchUp, AutoCAD (DXF), render SVG, dan web canvas.
5. **Paralel & lokal.** Task independen berjalan paralel; semua jalan di laptop tanpa cloud.
