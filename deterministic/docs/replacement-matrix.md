# Matriks Penggantian Referensi — SELM Deterministic 1.3.0

Dokumen ini memetakan **apa yang benar-benar sudah digantikan** oleh aplikasi Rust
(`selm-gui` + `selm-rs`) dan engine JS (`deterministic/`), terhadap referensi nyata:
AutoCAD, SketchUp, SUAPP AI/ELF, 8 video referensi, benchmark 752 High St (SELM-2), dan
model AI proprietary. Setiap status "tercapai" harus punya bukti terukur di
`benchmarks/rust/rust-validation.md` atau `benchmarks/` — bukan klaim.

## 1. Referensi yang dipakai

| Referensi | Sumber | Dipakai untuk |
|---|---|---|
| AutoCAD (DWG/DXF, 2D drafting, layers, blocks, 3D solids) | standar format + LibreDWG test-data + ezdxf | matriks AutoCAD |
| SketchUp (SKP, 3D modeling, walkthrough, komponen, Ruby API) | standar format + OpenSKP + recovery JS | matriks SketchUp |
| SUAPP AI (6 modul) + SUAPP ELF (8 plugin) | `docs/research/suapp-elf.md` | matriks fitur AI/plugin |
| 8 video referensi (Astra 6.3, Opus 5.6, Nano Banana 3, Claude 3D, dll.) | `docs/research/videos.md` | analisis video + pelajaran produk |
| 752 High St drawing pack (CC BY 4.0) + benchmark SELM-2 | `benchmarks/752-high-st-benchmark.md`, `benchmarks/report-752high.md` (commit `db25684`) | ground truth takeoff |
| Video walkthrough JS (demo 43.5 s, 752 38.6 s) | `benchmarks/walkthrough.mp4`, `benchmarks/752-high-st-9-apartments-walkthrough.mp4` | perbandingan visual multimodal |
| Video walkthrough Rust (demo 42 s, 752 32 s) | `benchmarks/rust/rust-walkthrough-demo.mp4`, `benchmarks/rust/rust-walkthrough-752.mp4` | bukti aplikasi Rust |
| Model proprietary (GPT-Ada, GPT Astra 6.3, Opus 5.6) | — | **tidak** direcovery; lihat §7 |
| Render engine proprietary (Enscape, V-Ray, Twinmotion) | fitur publik yang dipublikasikan (bukan kode/aset proprietary) | perbandingan renderer §9 |

## 2. Analisis video multimodal (frame-by-frame)

Frame diekstrak dengan ffmpeg (1 frame / 4–4.5 s) dan diperiksa visual; contact sheet Rust
ada di `benchmarks/rust/rust-walkthrough-demo-contact-sheet.png`.

| Video | Yang terlihat di frame | Yang dipelajari / diterapkan |
|---|---|---|
| **JS demo** `walkthrough.mp4` (1280×720, 24 fps, 43.5 s) | Interior dinding plaster krem, pintu kayu terbuka, jendela kaca biru dengan langit, sofa biru, tangga beton, meja, HUD kiri-atas (judul, room, posisi, yaw, FPS), minimap kanan-atas (denah + pemain + jalur), progress bar auto-tour, bar kontrol bawah (Auto tour, Doors, Map, speed slider) | Warna interior = material dinding dicampur plaster `#ece5d8` 62%, lantai dicampur `#d6cfc2` 40%, tanah hijau `#5d8a55`; HUD + minimap + progress bar dipertahankan di Rust |
| **JS 752** `752-high-st-9-apartments-walkthrough.mp4` (38.6 s) | 9 apartemen berjajar, interior unit, jendela besar, pintu masuk, minimap 9 unit, HUD ruang "Apt N" | Tour per unit; label ruang dari nama floor; minimap harus menampilkan seluruh site |
| **Rust demo** `rust-walkthrough-demo.mp4` (1280×800, 30 fps, 42 s) | Dinding plaster krem, plafon plaster, pintu kayu berengsel yang membuka otomatis (prompt "Door N · opening"), jendela kaca, tangga, sofa, kasur, meja, HUD (room, posisi, yaw, mode), minimap dengan ruangan + pintu + jalur + view cone, progress bar tour, crosshair | Auto-tour melalui graph ruangan→pintu (living → bedroom_1 → bedroom_2 → living → kitchen → bathroom_1), collision hanya di mode manual, pintu dianimasikan 0→90° |
| **Rust 752** `rust-walkthrough-752.mp4` (32 s) | Interior apartemen, jendela, plafon, lantai, minimap 9 unit + jalur, HUD "Room: Apt N Floor" | Tour 9 unit; kamera glide antar unit di mode tour |

**Temuan jujur:** video JS memakai WebGL2 dengan kontrol bawah lengkap (tombol Auto tour /
Doors / Map / slider kecepatan); aplikasi Rust memakai eframe/egui dengan tab, menu, HUD,
minimap, dan tombol keyboard (`T`, `M`, `E`, `R`, Shift) — fungsi setara, bukan pixel-identik.
Video Rust direkam dari window native 1280×800 (bukan browser) via `ffmpeg x11grab`.

### Referensi video tambahan (ringkasan transkrip dari SELM-2 — belum diverifikasi frame-by-frame di thread ini)

SELM-2 menemukan 3 video tambahan saat device-nya offline; ringkasan di bawah berasal dari
transkrip, bukan review frame-by-frame. Jangan dikutip sebagai bukti visual sampai diverifikasi.

| Video | Inti (dari transkrip) | Pelajaran untuk SELM |
|---|---|---|
| `RKnvXouBrrw` — Turn Construction Drawings into a 5D Cost Model with Claude (Full Tutorial), 12:29, Opus 5.5, 5 prompt | 5D model dengan komponen clickable; toggle trade package (frame, facade, dll.); klik elemen → schedule item + cost + budget + spent to date; cost plan ter-link ke model; track against baseline; format shareable; detail konstruksi (hoarding, edge protection, temporary works, cranage, scaffolding, facade, timber roof, CLT frame) | Melengkapi video 1 (Astra 6.3): baseline/change tracking + share. SELM sudah punya takeoff + biaya per elemen (Rust) dan Gantt/cashflow (JS); baseline/change-order tracking dan shareable 5D view belum ada di GUI Rust |
| `i3BVK_LaWJc` — Claude Fable 5.2 Turned Construction Drawings Into a Walkable 3D Apartment | Walkthrough fotoreal dari drawing pack; critic loop (run 1 → critic → run 2); "how close it is to the drawings"; landing page marketing + kustomisasi apartemen | Melengkapi video 4 (walkable 3D building). SELM Rust sudah punya walkthrough native + verifier; **critic loop render (exposure critic) sudah ada di 1.5.0** (`selm-rs render --critic`, preview → stats → adjust → final); landing page dan kustomisasi unit belum ada |
| `IWrF7GBWXhI` — GPT Astra 6.2 vs Claude Fable 5.2 on Construction Use Cases, 11:41 | 4 tes: 5D cost model dari 2D drawing, video briefing driver 40 detik, proposal bid interaktif HTML, pitch deck PowerPoint; Fable lebih detail (brick-by-brick), Astra lebih murah/cepat | Menambah use case non-5D (briefing video, bid proposal, deck) yang belum ada di matriks SELM |

Status di SELM Rust 1.3.0: belum diimplementasikan — dicatat sebagai backlog di §8.

## 3. Matriks penggantian AutoCAD

| Kemampuan AutoCAD | Status di SELM Rust 1.3.0 | Bukti / catatan |
|---|---|---|
| DXF R2000 (AC1015) tulis | ✅ tercapai | Writer R2000 lengkap: HEADER, CLASSES, TABLES (VPORT/LTYPE/LAYER/STYLE/VIEW/UCS/APPID/DIMSTYLE/BLOCK_RECORD), BLOCKS (termasuk blok geometri `*D<n>`), ENTITIES (LINE/LWPOLYLINE/TEXT/MTEXT/DIMENSION/HATCH/3DFACE dengan handle + subclass marker), OBJECTS; ezdxf strict `readfile` + audit **0 error / 0 fix** (demo 827 entitas, 752 1188 entitas) |
| DXF baca | ✅ tercapai | Parser section-aware (ENTITIES vs TABLES vs BLOCKS); round-trip DXF→JSON **exact** (38/38 elemen); import DXF nyata LibreDWG `example_2000.dxf` → 21 entitas modelspace (11 LWPOLYLINE, 8 LINE, 2 TEXT) |
| DWG baca/tulis | ⚠️ via bridge | `selm-rs export --format dwg` / `import file.dwg` memanggil `scripts/rs-bridge.mjs` (engine recovery JS); demo DWG 38.467 byte, LibreDWG `dwgread` SUCCESS → 223.416 byte DXF, re-import 38 elemen |
| Layer, warna, visibility | ✅ tercapai | Panel Layers (toggle, swatch, jumlah elemen), filter render 2D/3D/walkthrough, tabel LAYER di DXF dengan warna ACI hasil pemetaan hex → ACI terdekat |
| Blok / INSERT | ⚠️ sebagian | DXF menulis BLOCK_RECORD + *Model_Space/*Paper_Space; definisi blok dan INSERT belum diekspor/diimpor sebagai blok (entitas di-flatten) |
| Teks / label | ✅ tercapai | TEXT DXF + label 2D/3D + panel Inspector |
| Dimensi (DIMENSION) | ✅ tercapai | 2 dimensi linear per floor (lebar + dalam): entity DIMENSION + blok geometri `*D<n>` (extension line, dimension line, arrow SOLID, MTEXT, Defpoints); demo 10 DIMENSION, 752 36 DIMENSION; ezdxf audit 0/0 |
| Hatch / pattern | ✅ tercapai | HATCH solid-fill (SOLID) pada layer `A-HATCH` untuk setiap floor polygon dan footprint atap, digambar sebelum outline; demo 6 HATCH, 752 27 HATCH; ezdxf audit 0/0 |
| 3D solids / ACIS | ⚠️ sebagian | Solid mesh (3DFACE) diekspor; ACIS SAT tidak |
| Layout / paperspace / plot | ❌ belum | Hanya model space; belum ada layout, viewport, plot scale |
| AutoLISP / ARX / script | ❌ belum | Tidak ada runtime LISP di Rust; JS punya subset LISP di recovery AutoCAD |
| Xref / external reference | ❌ belum | — |
| Tabel / MLeader / MTEXT | ⚠️ sebagian | MTEXT ✅ (label ruang, AcDbMText, demo 5 / 752 9, terbaca balik saat import); TABLE dan MLEADER belum |
| Presisi aktif (mm, deterministik) | ✅ tercapai | Semua koordinat mm f64; `float_roundtrip` aktif; hash desain SHA-256; verifier geometri (dimensi positif, bukaan dalam dinding, overlap ruang, material dikenal); OSNAP (END/MID/JAMB/VERT/CEN) + measure tool (mm/m/derajat) + undo/redo 64 langkah di 2D Plan; **1.6.0**: multi-select (Shift+click/Ctrl+A), drag vertex dengan rebuild solids live, dialog edit properti (nama/layer/material/param numerik) + Apply undoable |
| Cross-platform Linux + Windows | ✅ tercapai | Rust workspace tanpa kode platform-spesifik (hanya `cfg!(windows)` untuk nama `selm-gui.exe`); eframe glow X11/Win32 |

## 4. Matriks penggantian SketchUp

| Kemampuan SketchUp | Status di SELM Rust 1.3.0 | Bukti / catatan |
|---|---|---|
| SKP baca/tulis | ⚠️ via bridge | `selm-rs export --format skp` / `import file.skp` via `rs-bridge.mjs`; demo SKP 57.950 byte, re-import 38 elemen |
| 3D orbit / viewport | ✅ tercapai | Tab 3D Model: orbit drag, pan, zoom, fit, painter's algorithm, shading, ground plane, grid, compass, label 3D |
| Walkthrough first-person | ✅ tercapai | Tab Walkthrough: WASD, mouse look, collision, pintu berengsel, auto-tour, minimap, HUD, crosshair; 2 video native |
| Komponen / grup | ⚠️ sebagian | Elemen = unit logis dengan solids; belum ada definisi komponen reusable/instance |
| Material & warna | ✅ tercapai | 11 material default + custom, opacity, campuran interior plaster; panel Layers/Inspector |
| Aset parametrik | ✅ tercapai | 8 aset (table, chair, sofa, bed, cabinet, tree, lamp, car) + dinding/atap/tangga/kolom/balok/pintu/jendela/jalan |
| Scene / halaman | ❌ belum | Belum ada scene/saved camera di Rust (kamera tersimpan di state) |
| Ruby API / ekstensi | ❌ belum (di Rust) | Ruby runtime ada di engine JS recovery SketchUp; tidak di Rust |
| Layout / LayOut 2D | ❌ belum | — |
| Print / plot (PDF) | ✅ tercapai | **1.7.0 + 1.8.0**: `selm-formats/src/pdf.rs` — PDF 1.4 vektor asli dari design graph, sheet A4/A3/A2 landscape dengan border, grid 1 m, layer plan (floor/road/roof/wall+opening/column/beam/stair/asset/door/window/polyline/label), dimensi keseluruhan, scale bar 5 m + skala tercetak (1:8 demo, 1:22 752), title block; **1.8.0** halaman kedua **isometrik axon** (backface cull + painter sort + shading); **1.9.0** halaman **elevasi ortografis** front/right/back/left dengan garis tanah + arsir, dimensi, scale bar, title block; opsi CLI `--sheet a4\|a3\|a2 --pages plan,axon,elev-front,elev-right,elev-back,elev-left`; tervalidasi PyMuPDF: set 4 halaman A3 demo 157/280/122/122 path 108.056 B, 752 358/331/159/159 path 146.599 B, 0 error |
| Render / ekspor gambar | ✅ tercapai | SVG plan/axon + PNG 1600×1000 via resvg; GLB/OBJ/STL/IFC4/DAE; **path tracer PBR asli** (`selm-render`) untuk exterior/interior 1280×720 dengan bukti PNG + statistik waktu; **environment map equirect PNG** (importance sampling), **sky model sunset**, dan **turntable orbit** (24 frame → MP4 via ffmpeg) |
| Shadow / sunlight | ✅ tercapai | Posisi matahari NOAA diport ke Rust dari elemen SUNLIGHT (date/lat/lon/tz/hour); bayangan lembut (soft shadow 1°) + sky NEE / env-map NEE dirender di path tracer; warna langit & matahari berubah menurut altitude (sunset); jam matahari bisa diatur di CLI (`--hour`) dan slider GUI |
| Cross-platform | ✅ tercapai | sama dengan AutoCAD |

## 5. Aplikasi terpadu (AutoCAD + SketchUp dalam satu app)

| Aspek | Status | Bukti |
|---|---|---|
| Satu aplikasi, satu model | ✅ | `selm-gui` 9 tab berbagi satu `Design` graph (2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Render, Files & Export) |
| Menu terpadu | ✅ | Menu bar File / Edit / View / Tools / Help + tab bar + status bar + shortcut `1`–`9`, `Ctrl+S`, `Ctrl+Z/Y`, `Ctrl+D`, `Del`, panah gerak |
| Layout / model terpadu | ⚠️ | Satu model space; layout/paperspace belum |
| Interop AutoCAD ↔ SketchUp | ✅ | DWG/SKP export/import via bridge; DXF round-trip exact; GLB/IFC4/DAE/OBJ/STL/DAE/SVG/PNG |
| Presisi CAD aktif | ✅ | mm f64, `float_roundtrip`, verifier, hash, audit DXF 0 error |
| Modularitas | ✅ | 6 crate Rust terpisah (core/formats/nano/render/cli/gui) + bridge Node terpisah; modul GUI: `theme`, `state`, `scene`, `view2d`, `view3d`, `walkthrough`, `panels` |
| Cross-platform Linux + Windows | ✅ | Rust + eframe; build release Linux teruji; Windows memakai toolchain MSVC tanpa perubahan kode |
| Ringan | ✅ | Binary release stripped: `selm-rs` ~5 MB, `selm-gui` ~11 MB; tanpa GPU/cloud/API key; walkthrough 30 fps di Xvfb software; render CPU 4 thread |
| Takeoff & biaya | ✅ | Panel Takeoff + CSV; 752: beton 104.612 m³, bata 62.044, bekisting 1.189,555 m², rebar 10.461,2 kg, cat 2.142,619 m², biaya Rp 678.898.347 |
| Nano AI lokal | ✅ | Panel Nano AI: model 109.219 params, generate DSL, apply, eval held-out; paritas bit-identik dengan JS |

## 6. Matriks SUAPP AI + SUAPP ELF

| Modul SUAPP | Padanan SELM | Status di Rust 1.3.0 |
|---|---|---|
| AIR (AI render) | SVG plan/axon + PNG + PBR path tracer | ✅ native Rust (resvg + `selm-render` CPU path tracer) |
| AIC (concept) | 5 palet material + axon | ⚠️ ada di engine JS; belum di GUI Rust |
| AIA (animasi kamera) | Walkthrough HTML + video native | ✅ HTML walkthrough native Rust; video direkam dari GUI |
| AIM (text→3D, part) | 8 aset parametrik + builder | ✅ di core Rust |
| AIT (asisten desain) | Agent/planner | ⚠️ ada di engine JS (Node); belum di Rust |
| AIF (canvas gabungan) | GUI 9 tab | ✅ native Rust |
| Road Elf | `make_road` | ✅ |
| Sunlight Elf | data + analisis + render bayangan | ✅ data & posisi matahari di Rust; analisis grid di JS; bayangan + sky dirender di `selm-render` |
| Material Elf | material default + custom | ✅ |
| CleanUp Elf | cleanup | ⚠️ di JS |
| MakeFace Elf | polyline → slab | ⚠️ di JS |
| Selection Elf | klik/hover + Inspector + OSNAP + measure + undo/redo + multi-select + drag vertex + edit properti | ✅ di GUI Rust 1.6.0 |
| AIFlow Elf | Nano generate | ✅ native Rust |
| HouseLayout Elf | `make_house_layout` + preset | ✅ di core Rust |

## 7. Perbandingan model AI (jujur)

| Model | Ukuran | Status | Bukti |
|---|---|---|---|
| SELM-Nano (milik sendiri) | 109.219 params, 2,2 MB JSON, vocab 67, context 24, emb 32, hidden 128 | ✅ dilatih dari nol di CPU; inference Rust bit-identik dengan JS | Held-out NLL 0.8694 / ppl 2.386 / top-1 82,27% / top-5 94,17% (bigram 5.132, unigram 30.927); grammar-masked 58/58 valid; `generateDSL` 30/30 valid, 0 fallback, 27 unik, compile+verify 0 error; raw unguarded 0/10 |
| GPT-Ada, GPT Astra 6.3, Opus 5.6 (proprietary) | tidak diketahui | ❌ **tidak direcovery, tidak diklaim** | Tidak ada ekstraksi bobot, cloning, atau bypass lisensi. GPT-Ada adalah model internal OpenAI (Voyager) yang tidak tersedia publik (riset SELM-2: openai.com/index/voyager); GPT-6.3 Astra dan Claude Opus 5.6 hanya punya halaman resmi publik. Yang bisa diukur hanya perilaku eksternal (video/benchmark); model proprietary tidak dapat direproduksi persis dari luar. Klaim "setara" tidak dibuat tanpa benchmark head-to-head yang sah. **1.5.0**: perbandingan nyata dilakukan terhadap model open yang benar-benar berjalan lokal di instabox (Qwen2.5-0.5B/1.5B-Instruct ONNX q4 CPU) dengan task DSL yang sama; hasil di `benchmarks/rust/llm-comparison.{json,md}`. |

## 8. Celah yang tersisa (jujur)

1. **AutoCAD**: TABLE, MLEADER, layout/paperspace/plot, xref, blok/INSERT umum (blok `*D`
   dimensi sudah ada), ACIS 3D solid, AutoLISP/ARX — belum di Rust.
2. **SketchUp**: komponen reusable/instance, scene/halaman, LayOut, Ruby API di Rust.
3. **DWG/SKP biner**: masih lewat bridge Node (bukan encoder/decoder Rust murni); DWG
   pre-R10 (AC1003/AC2.10/AC1004) dan ACIS `Solid3D` belum terbaca — 31/37 fixture LibreDWG
   berhasil, 6 gagal (lihat `benchmarks/rust/dwg-version-coverage.md`).
4. **GUI**: layer manager edit, scene/halaman, dialog edit material/teks lanjutan;
   multi-select, drag vertex, dialog properti edit (1.6.0) dan **plot PDF + halaman axon**
   (1.7.0/1.8.0/1.9.0) sudah ada.
5. **Renderer**: CPU-only (belum GPU/realtime), belum ada displacement, caustics,
   volumetrics, light cache, asset library, atau denoiser AI; environment map sudah ada
   (equirect PNG sky-only, importance sampling) dan animasi turntable sudah ada (frame PNG →
   MP4 via ffmpeg, bukan encoder internal); interior 1280×720 butuh ~2 menit di 4 core.
6. **Windows**: build release belum dijalankan di mesin Windows nyata (hanya kode
   cross-platform + `cfg!(windows)`).
7. **Model AI proprietary**: tidak ada recovery; hanya SELM-Nano milik sendiri yang terukur.
8. **Use case dari 3 video tambahan (transkrip SELM-2)**: baseline/change-order tracking 5D,
   shareable 5D view, critic loop render, landing page/kustomisasi unit, video briefing,
   proposal bid HTML, dan pitch deck — belum ada di SELM Rust 1.3.0.

## 9. Perbandingan renderer vs Enscape / V-Ray / Twinmotion (jujur)

Tidak ada decompile, kloning, atau ekstraksi aset proprietary. Perbandingan hanya memakai
fitur yang dipublikasikan dan hasil render sendiri.

| Kemampuan | SELM `selm-render` 1.5.0 | Enscape | V-Ray | Twinmotion |
|---|---|---|---|---|
| Sifat | Path tracer CPU asli, Rust, tanpa dependensi render eksternal | Real-time raster/RT GPU, plugin CAD/BIM | Production ray tracer CPU/GPU, plugin CAD/BIM | Real-time GPU, sinkron CAD/BIM |
| Sun + sky | ✅ posisi NOAA + sky gradient + sun glow + sky model sunset | ✅ | ✅ | ✅ |
| Soft shadow | ✅ 1° cone jitter | ✅ | ✅ | ✅ |
| PBR material | ✅ albedo/roughness/metallic/transmission/IOR | ✅ | ✅ | ✅ |
| Glass Fresnel/refraksi | ✅ | ✅ | ✅ | ✅ |
| Interior lighting | ✅ fill-light disk NEE + sky NEE lewat bukaan | ✅ | ✅ | ✅ |
| Denoise | ✅ bilateral (CPU) | ✅ | ✅ denoiser AI | ✅ |
| Tonemap | ✅ ACES + gamma 2.2 | ✅ | ✅ | ✅ |
| Tekstur prosedural | ✅ bata, genteng, rumput, beton, kayu | ✅ | ✅ | ✅ |
| HDRI environment | ✅ equirect PNG sky-only + importance-sampled NEE (belum .hdr/.exr, belum baked sun) | ✅ | ✅ | ✅ |
| Displacement / caustics / volumetrics | ❌ | sebagian | ✅ | sebagian |
| GPU / realtime viewport | ❌ (CPU, ~1–4 s/spp 1280×720) | ✅ | ✅ | ✅ |
| Asset library / vegetasi | ❌ (hanya 8 aset parametrik) | ✅ | ✅ | ✅ |
| Animasi / video render | ✅ turntable orbit PNG frame → MP4 via ffmpeg (24 frame 640×360 8 spp = 22 s; belum ada keyframe/timeline editor) | ✅ | ✅ | ✅ |
| Critic loop render | ✅ exposure critic deterministik (preview 320 px → luminance/clipping stats → adjust → final; 3–4 iterasi; bukan AI vision critic) | ❌ (manual) | ❌ (manual) | ❌ (manual) |
| Integrasi CAD/BIM | ✅ satu model graph dengan 2D/3D/walkthrough/takeoff | ✅ plugin | ✅ plugin | ✅ sinkron |
| Harga / lisensi | ✅ kode sendiri, tanpa lisensi pihak ketiga | komersial | komersial | komersial |

Kesimpulan jujur: `selm-render` adalah path tracer asli yang menghasilkan gambar PBR
terukur dan deterministik, dengan environment map equirect, sky model sunset, dan turntable
orbit; tetapi belum setara fitur dengan Enscape/V-Ray/Twinmotion — terutama GPU realtime,
displacement, volumetrics, asset library, denoiser AI, dan timeline animasi.

## Lintas-dokumen

- Matriks replace-all terukur (11 video, 5D Model, benchmark 752 High St, AutoCAD/SketchUp, SUAPP, model AI; 23 gap jujur) ada di [`../../docs/replace-all-matrix.md`](../../docs/replace-all-matrix.md).
- Panduan community feedback (form UI, CLI, API, inbox owner) ada di [`feedback.md`](feedback.md).

| First-person walkthrough di JS | ✅ tercapai (1.20.0) | **1.20.0**: `src/core/walkthrough.js` (`WALK_DEFAULTS` 1650/220/1400/90/66/120/12000, `walkSegments` 66 segmen = 50 wall + 8 door + 8 window, `walkRooms`, `buildWalkthrough` spawn 2900,2320, `castRay`/`castRays`, `roomAt`, `walkthroughToHTML`); tool `selm.walkthrough.build`/`selm.walkthrough.cast`; API `GET /api/walkthrough` + `/api/walkthrough/cast` + `/api/export/walkthrough.html`; kartu Walkthrough (JS) di Basis; demo house → castRay yaw 0/90/180/270 = 2825 wall / 2245 door / 2825 window / 2245 wall, sweep 12 arah cocok; `tests/walkthrough.test.js` 5/5; root 125/125; jujur: raycaster 2D kamera orang pertama di browser (tanpa WebGL), bukan path tracer PBR, tanpa tekstur/bayangan/collision 3D |
| Render critic per-room | ✅ tercapai (1.19.0) | **1.19.0**: `src/core/render-critic.js` (`CRITIC_THRESHOLDS` MIN_AREA_M2 4 / MAX_ASPECT 3.0 / MIN_SUNLIGHT_HOURS 2.0 / OPENING_TOLERANCE_MM 150 / MAX_ROUNDS 3, `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`, `criticToCSV`, `criticToHTML`); tool `selm.critic.run`/`selm.critic.report`; API `GET /api/critic` (400/404) + `/api/export/critic.csv` + `/api/export/critic.html`; kartu Render critic di Basis; demo house 10000×8000 → living 26.91 m² / 3.38 h / 5 bukaan / 95 YES, kitchen 19.49 / 1.83 / 3 / 81 NO `DARK_ROOM`, bedroom_1 13.78 / 2.79 / 2 / 89 YES, bedroom_2 13.78 / 2.06 / 0 / 63 NO `NO_OPENING`, bathroom_1 6.05 / 0.00 / 1 / 50 NO `DARK_ROOM`, rata-rata 76, verdict NO; 8 bukaan posisi terukur; rounds 0..3 deterministik; `tests/render-critic.test.js` 5/5; root 120/120; jujur: bukan pencitraan/foto-realisme — skor dari geometri + grid `sunlight.points`, tanpa klaim estetika/rekomendasi otomatis |
| Landing page + upgrade pricing | ✅ tercapai (1.18.0) | **1.18.0**: `src/core/landing.js` (`UPGRADE_PACKS` 4 paket, `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`, `applyUpgradeForRuntime`, `landingToHTML`); tool `selm.landing.build`/`selm.landing.apply`; API `GET /api/landing` + `/api/export/landing.html` + `POST /api/landing/upgrade`; kartu Landing page di Basis; contoh house 10000×8000 → base 48.913.200, paket 14.400.000 / 25.600.000 / 16.315.300 / 36.065.400, semua terpilih 92.380.700 → kuota 141.293.900, `floor-tile` → tile 5 / 30.000.000 dan total 60.913.200, hash 12 hex; `tests/landing.test.js` 5/5; root 115/115; jujur: harga indikatif tanpa PPN, tanpa checkout, Step inside = anchor viewer 3D orbit (bukan first-person), tanpa URL eksternal |
| Driver briefing video (40 s, map, gate pass) | ✅ tercapai (1.17.0) | **1.17.0**: `src/core/driver-briefing.js` (`SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 scene = 40 s, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`); tool `selm.briefing.build`/`selm.briefing.gatepass`; API `GET /api/briefing` + `/api/briefing/gatepass` + `/api/export/briefing.html` + `/api/export/briefing.srt`; kartu Driver briefing di Basis; contoh house + temp.auto → bounds 10150×22150×6950, totalCost 2.162.690.700, fase 0–22 / 18–64 / 90–116, gate 8–15, lift 9–16, EV hari 60 pv=ev=ac 2.162.180.940 / etc 509.760, 3 warning temp di luar site bounds, hash 12 hex; `tests/driver-briefing.test.js` 5/5; root 110/110; jujur: tanpa MP4, tanpa TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, read-only |
| Interactive bid proposal + pitch deck | ✅ tercapai (1.16.0) | **1.16.0**: `src/core/bid.js` (`DECK_SLIDES` 10 slide, `buildBidProposal`, `bidToHTML` mandiri tanpa URL eksternal + toggle opsi, `bidToJSON`, `bidForRuntime`); tool `selm.bid.build`/`selm.bid.deck`; API `GET /api/bid` + `GET /api/export/bid.html` + `POST /api/bid/option`; kartu Bid proposal di Basis; contoh house layout → base 48.913.200, project 58.206.708, bidPrice 65.191.513, perM2 814.894, hash 12 hex; `tests/bid.test.js` 5/5; root 105/105 |
| Excel / ProjectLibre / MS Project import | ✅ tercapai (1.15.0) | **1.15.0**: `src/core/schedule-import.js` (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` + `evmOverrides`, `externalActivities`, `scheduleTemplateCSV`); tool `selm.schedule.import`/`selm.schedule.export-template`; API `POST /api/schedule/import` + `GET /api/schedule/import/template`; panel Import programme di tab Programme; contoh 3 task → 0–5 / 5–20 / 20–40 (total 90 jt), `costDelta` = 90 jt − Σ cost matched; `tests/schedule-import.test.js` 5/5; root 100/100 |
| Flood / drainage (metode rasional statis) | ✅ tercapai (1.14.0) | **1.14.0**: `src/core/flood.js` (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`); tool `selm.flood.analyze`/`selm.flood.report`; API `GET /api/flood` + `/api/flood/summary` + `/api/export/flood.csv`; kartu Flood / drainage di Basis; contoh roof 60 + road 20 + grass 100 → weightedC 0,478 / runoff 8,6 m³ / peak 2,389 L/s / storage 1,4 m³ / ponding 7,778 mm @2 L/s; `tests/flood.test.js` 5/5; root 95/95 |
| Stress test (load, deflection, SF, buckling) | ✅ tercapai (1.13.0) | **1.13.0**: `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`, `stressReport`, `stressToCSV`); tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`; tombol Stress test di inspector + selected 5D; contoh baja σ 22,5 MPa / SF 12,222 / δ 3,375 mm, kolom Pcr 1.827.704,5 N / buckling 182,77; `tests/stress.test.js` 5/5; root 90/90 |
| Launcher / manager + temporary works | ✅ tercapai (1.12.0) | **1.12.0**: `src/core/launcher.js` + `launcher-ui.js` + `launcher/manifest.json` (version selector aman data, migrasi backup-first + downgrade guard, `/api/health` + minClient, CLI `launcher`, web `/launcher`, docs/preview in-app), `tests/launcher.test.js` 8/8; root JS gap #2 temporary works (`src/core/temporary-works.js`, `selm.temp.add`/`auto`, NRM1 group 0, `tests/temporary-works.test.js` 5/5); verifikasi root 85/85, deterministic 56/56, cargo 17/17 |
| Release parity + arsip Linux/Windows | ✅ tercapai (1.11.0) | **1.11.0**: version bump di JS/MCP/CLI/web/recovery/GUI/Cargo, binary `selm-rs 1.11.0` + `selm-gui`, workflow GitHub Actions matrix `ubuntu-latest` + `windows-latest` → `selm-1.11.0-linux-x86_64.tar.gz` + `selm-1.11.0-windows-x86_64.zip` (CLI + GUI opsional + scripts + README/docs); verifikasi root 72/72, deterministic 56/56, cargo 17/17, verify.sh VERIFY_OK |
| Community feedback | ✅ tercapai (1.10.0) | **1.10.0**: form tab Feedback di web UI, CLI `feedback add|list|inbox|status`, API `POST /api/feedback` + `GET /api/feedback?format=md` + `POST /api/feedback/status`; inbox owner `data/feedback/inbox.json`; `tests/feedback.test.js` 4/4; panduan `docs/feedback.md` |

Semua angka di dokumen ini dapat direproduksi dengan:

```bash
cd deterministic/rust
cargo test --workspace
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs demo --out /tmp/selm-demo
./target/release/selm-rs bench752 --out /tmp/selm-752
./target/release/selm-rs nano eval --model ../models/selm-nano.json
./target/release/selm-gui --tab plan --screenshot plan.png --frames 20
```
| Model export 3D di JS (GLB / OBJ+MTL / STL / IFC4 / STEP / 3MF / PDF) | ✅ tercapai (1.21.0, STEP/3MF 1.30.0, PDF 1.31.0) | **1.21.0**: `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc/step/3mf/pdf, `modelMeshes`, `exportSummary`, `meshToGLB` mm→m, `meshToOBJ` + MTL, `meshToSTL` ASCII/binary, `meshToIFC` IFC4 SPF lite, `validateModelExport`); tool `selm.export.model`; API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` + `/api/export/model/summary` + `?format=`; kartu Model export di tab Basis; demo house 10000×8000 → 27 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, GLB buffer 10.080 B, STL binary 25.284 B, IFC4 27 proxy / 42 brep / 262 face; `tests/model-export.test.js` 5/5; root 130/130; jujur: tanpa NORMAL/UV/tekstur, IFC-lite tanpa PSet, STEP AP214 + 3MF ✅ 1.30.0 (`src/core/step-3mf.js`, `tests/step-3mf.test.js` 5/5, root 181/181), PDF JS ✅ 1.31.0 (`src/core/pdf-js.js`, `tests/pdf-js.test.js` 5/5, root 186/186, lembar garis skematik deterministik; bukan paritas visual `pdf.rs`) |
| Data viz deterministik Remotion-style di JS | ✅ tercapai (1.22.0) | **1.22.0**: `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES` 3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`, `vizToJSON`); tool `selm.viz.build`/`selm.viz.frame`; API `GET /api/viz` + `/api/viz/frame` + `/api/export/viz.html` + `/api/export/viz.svg`; kartu Data viz di tab Basis; demo house 10000×8000 → 120 hari, total Rp 48.913.200, phases 5/17/0/5, spend 13 titik, EVM 5 titik, peak hari 11 Rp 1.433.700; `tests/data-viz.test.js` 6/6; root 136/136; jujur: tanpa MP4/encoder video, tanpa TTS, tanpa data publik eksternal (PLATEAU/GSI/e-Stat/OSM) |
| Brick-by-brick model di JS (grid 9.326) | ✅ tercapai (1.23.0) | **1.23.0**: `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 → pitch 250×70 running bond, `wallCourses`, `brickLayout`, `buildBricks` 9.326 bata / 774 skipped / 20.144 m³ / 36.259 kg / 111.912 triangle, `bricksSummary`, `bricksToCSV`, `bricksToOBJ` cap 2.000, `validateBricks`); tool `selm.bricks.build`; API `GET /api/bricks` + `/api/bricks/summary` + `/api/bricks/csv` + `/api/export/bricks.obj`; kartu Brick by brick di tab Basis; demo house → 17 wall / 680 kursi / 9.326 bata, wall `_4` 810, wall 1440 200; `tests/brick-by-brick.test.js` 5/5; root 141/141; jujur: satu lapis bata, bata kena bukaan dibuang utuh, 9.326 bukan 18k video acuan, tanpa GLB/IFC per-bata |
| Texture PBR + env map di JS (prosedural) | ✅ tercapai (1.24.0) | **1.24.0**: `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material, `TEXTURE_DEFAULTS` 64×64 tile 2000 mm + env 64×32, `TEXTURE_PATTERNS` 0..5, `ENV_PRESETS` day/dusk/night, `patternFactor` port `pattern_factor` Rust, `textureTile` + `textureToPNG` zlib, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`); tool `selm.texture.pbr`; API `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` + `/api/env/{preset}.png` + `/api/export/materials.mtl`; kartu Textures & PBR di tab Basis; 11 raw hash tile + 3 env hash cocok persis tabel spec; usage demo brick 17/concrete 5; `tests/texture-pbr.test.js` 5/5; root 146/146; jujur: prosedural bukan foto/HDRI Poly Haven, tanpa fetch jaringan, ray tracer PBR tetap Rust |
| Blender bridge (script bpy + headless run opsional) | ✅ tercapai (1.25.0) | **1.25.0**: `src/bridges/blender.js` (`BLENDER_DEFAULTS`, `blenderStatus` cache 15 dtk, `blenderPayload` 22 objek ber-solid / 5 label dilewati / 336 vertex / 262 face / 504 triangle / 2 material, `blenderScript` Python bpy deterministik hash `65c6715414d8` + `exportGlb`/`saveBlend`, `blenderRun` `--background --python`); tool `selm.blender.*`; API `GET /api/blender/status` + `GET /api/export/blender.py` + `POST /api/bridge/blender`; kartu `#m5-blender`; `tests/blender-bridge.test.js` 5/5; root 151/151; jujur: Blender tidak dibundel, script-only tanpa Blender, tanpa render Cycles/EEVEE |
| Visual programming node-graph deterministik | ✅ tercapai (1.27.0) | **1.27.0**: `src/core/nodegraph.js` (`NODEGRAPH_DEFAULTS`, `NODEGRAPH_TYPES` 10 tipe, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph` 14 node/29 edge/5 elemen = 4 wall + 1 floor, bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`); tool `selm.nodegraph.example`/`eval`; API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`; kartu `#m5-nodegraph`; `tests/visual-programming.test.js` 5/5; root 157/157; jujur: belum kanvas drag-and-drop, plugin ecosystem, NURBS/SubD, sinkronisasi Grasshopper/Dynamo |
| BIM authoring native IFC4 + PSet + round-trip impor IFC | ✅ tercapai (1.28.0) | **1.28.0**: `src/core/bim-native.js` (`BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`); tool `selm.bim.summary`/`ifc`/`import`; API `GET /api/bim/summary` + `GET /api/export/bim.ifc` (`?psets=0`) + `POST /api/bim/import`; kartu `#m5-bim`; demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 `IfcFacetedBrep`, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, 368 titik, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`; `tests/bim-ifc-native.test.js` 5/5; root 162/162; jujur: bukan `.rvt`/`.pln`, belum IFC import umum (IfcSpace/IfcOpening/gaya/unit lain), belum family editor/worksharing, belum sertifikasi buildingSMART |
| DWG native + SKP importer/exporter di root JS | ✅ tercapai (1.29.0) | **1.29.0**: `src/core/dwg-native.js` (`DWG_DEFAULTS`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`) + `src/core/skp-import.js` (`SKP_DEFAULTS`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`); tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`; API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`; kartu `#m5-dwg` + `#m5-skp`; demo house 27 elemen/42 solid/336 v/262 f → DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label)/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm, wall A-WALL/brick + floor A-FLOOR/concrete; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5; root 172/172; jujur: bukan pengganti penuh AutoCAD/SketchUp (tanpa AutoLISP/ObjectARX/tekstur/dynamic components/LayOut/Ruby API penuh), byte DWG/SKP dapat bervariasi antar panggilan, root test butuh `deterministic/node_modules` |

| Steel connections lite (end plate + baut) + CSV potongan | ✅ tercapai (1.33.0) | **1.33.0**: `src/core/steel-connections.js` (`STEEL_CONN_DEFAULTS` pelat 200×200×10 + 4× M16×40, `findJoints`, `plateMassKg` 3,14 kg, `boltMassKg` 0,0631 kg, `steelConnections`/`steelConnSummary` 2 joint = 2 pelat/8 baut/6,7851 kg, `steelConnToCSV` header `piece,kind,profile,length_mm,qty,mass_kg`, `makeSteelConnections` elemen `conn` layer `S-CONN` + blockout pelat, `validateSteelConnections`); `conn` → NRM1 `frame`, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, warning verify non-blocking; tool `selm.steel.connections`/`selm.steel.add`, API `GET /api/steel-connections` + CSV + `POST /api/steel-connections/add`, kartu `#m5-steelconn`; `tests/steel-connections.test.js` 5/5; root 196/196; rilis `v1.33.0-deterministic` (target `8633a71`, published 2026-12-31T00:47:59Z, workflow `52873412175` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B); jujur: takeoff geometrik, bukan cek kekuatan sambungan, CSV bukan DSTV `.nc1` biner |
| Feature tree / project browser deterministik (grup layer → elemen) | ✅ tercapai (1.32.0) | **1.32.0**: `src/core/feature-tree.js` (`FEATURE_TREE_KINDS`, `buildFeatureTree`, `flattenFeatureTree`, `searchFeatureTree`, `featureTreeSummary` hash 12 hex, `featureTreeToCSV` header `path,kind,id,type,count`, `toggleFeatureGroup`); tool `selm.tree.summary`/`selm.tree.toggle`; API `GET /api/feature-tree` + `GET /api/feature-tree.csv` + `POST /api/feature-tree/toggle`; tab `Tree` di 5D Model; demo house 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV 32 baris 2.143 B sha256 `0437832f24c4…`; `tests/feature-tree.test.js` 5/5; root 191/191; Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B).; jujur: read-only deterministik, bukan riwayat parametrik sketch→pad→pocket/replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing |
| ElementId deterministik + byte/hash IFC/DWG/SKP portabel | ✅ tercapai (1.29.2) | **1.29.1–1.29.2**: `src/core/design-graph.js` (`dsg_0001`, `wall_0001`..`wall_0017`, `floor_0001`..`floor_0005`, `label_0001`..`label_0005`, anti-tabrakan, tanpa `Date.now()`); normalisasi DWG (`deterministic/src/recovery/autocad/dwg.js` timestamp/GUID tetap + `document.js` metadata tanpa createdAt/updatedAt/nama design, judul `SELM`) dan SKP (`deterministic/src/recovery/sketchup/skp.js` `createVff` guidSeed/saveTime/definitionTime/modelGuid tetap); `tests/element-id.test.js` 4/4 (hash + bytesLength IFC/DWG/SKP); root **176/176**; probe dua proses segar: IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B identik; jujur: stabilitas untuk design/opsi sama, DWG tidak menanam nama design, bukan GUID global, root test butuh `deterministic/node_modules` |

| Climate / sunpath / solar / comfort lite | ✅ tercapai (1.40.0) | **1.40.0**: `src/core/climate.js` (`CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES`, `CLIMATE_SAMPLES` 3 set beku, `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` hash 12 hex, `climateToCSV`, `validateClimate`); tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu `#m5-climate`; `tests/climate.test.js` 5/5; root 231/231; `jakarta` mean 27.7/76.9/1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`; bump 1.40.0 + rilis 60 aset/4 checksum/smoke menyusul; jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan ASHRAE 55/SNI, comfort default 0 % |
| Viewer BCF viewpoints + pengukuran 3D lite | ✅ tercapai (1.39.0) | **1.39.0**: `src/core/viewpoint-measure.js` (`VIEWPOINT_DEFAULTS`, `VIEWPOINT_HONESTY_NOTES`, `boundsCenter`, `orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `viewpointsSummary`, `validateViewpoints`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `facePoint`, `measureDistance`, `measureAngle`, `measuresSummary`, `measuresToCSV`, `validateMeasures`); `bcf.js` `opts.viewpoints`; tool `selm.viewpoint.*`/`selm.measure.*`, API `/api/viewpoints` + `/api/measures` + `/api/export/measures.csv`, kartu `#m5-viewer`; `tests/bcf-viewer-measure.test.js` 5/5; root 226/226; bump 1.39.0 + rilis 60 aset/4 checksum/smoke menyusul 3b; jujur: kamera ortogonal lokal bukan WebGL/perspektif, titik ukur center AABB tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade |
| Roof framing lite (kuda-kuda kayu gable) | ✅ tercapai (1.38.0) | **1.38.0**: `src/core/roof-framing.js` (`TRUSS_DEFAULTS` spacing 600 / penampang 90×200 / kayu 500 kg·m⁻³ / maxTrusses 200 / minSpanMm 600 / layer `S-TRUSS` / hashLen 12, `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary` hash 12 hex, `roofFramingToCSV` header `truss,member,kind,x_mm,length_mm,volume_m3,mass_kg`, `validateRoofFraming`, `makeRoofFraming`); tool `selm.roof.framing`/`selm.roof.framing.add`, API `GET /api/roof-framing` + `GET /api/export/roof-framing.csv` + `POST /api/roof-framing/add`, kartu `#m5-roofframe`; demo `parametric.update {w:11000}` → 20 truss / 80 anggota / 420260.616 mm / 7.5647 m³ / 3782.35 kg / hash `d6be3d562241`, CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³; `tests/roof-framing.test.js` 5/5; root 221/221; bump 1.38.0 + docs rilis + rilis `v1.38.0-deterministic` (target merge `423f755`, published **2026-12-31T07:34:13Z**, workflow `52927179574` success Linux + Windows; **60 aset** (8 inti + 52 pendamping via `companion-assets`) + **4/4 `.sha256` lolos** (tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B); detail `docs/release-notes/v1.38.0.md`); jujur: generator geometri + takeoff kasar gable saja, bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap |
| Diff designs lokal (diff dua desain per elementId) | ✅ tercapai (1.37.0) | **1.37.0**: `src/core/diff-designs.js` (`DIFF_DEFAULTS` fields beku + hashLen 12 + baselineKey `design-baseline`, `diffFields`, `elementDigest` 12 hex, `diffDesigns` added/removed/changed + fields + before/after urut id, `designDiffSummary` hash 12 hex baris `+id`/`-id`/`~id:fields`, `diffDesignsCSV` header `change,id,fields`, `validateDesignDiff`, `hasDesignDiff`); baseline `project.artifacts["design-baseline"]`; tool `selm.diff.baseline`/`selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`), kartu `#m5-diff`; demo house 27 elemen self-diff 0/0/0 hash `e3b0c44298fc`, mutasi 1 ubah + 1 hapus + 1 tambah → 1/1/1 hash `760f4dc7849d` CSV 4 baris 75 B, `parametric.update {w:11000}` 27→38 → added 11/changed 25/unchanged 2 hash `eed7905572e6`, kosong vs house added 27 hash `87b24fc93ff2`; `tests/diff-designs.test.js` 5/5; root 216/216; rilis `v1.37.0-deterministic` (target merge `da084e89b5a47bea86c2bbbf381ce8389cdb643560e6c1edd3751df763124976`, published **2026-12-31T04:46:27Z**, workflow `52903692427` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.405.292 B** `d26ce47d40f4…`, zip **7.017.485 B** `a416419885b1…`, `selm-rs` **5.616.736 B** `1b666bf39b2a…`, `selm-gui` **10.685.736 B** `bbf53019126a…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.422 B); detail `docs/release-notes/v1.37.0.md`); jujur: diff data elemen per id, bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge, baseline salinan memori |
| Rule check lite / IDS subset (6 aturan properti elemen) | ✅ tercapai (1.36.0) | **1.36.0**: `src/core/rule-check.js` (`RULE_DEFAULTS` 2400/800/600/3.0/6.0, `RULE_HONESTY_NOTES`, `RULE_SET` R01–R06, `roomBoxes` bbox polygon lantai 4 titik, `ruleChecks`, `rulesSummary` hash 12 hex sha256 `JSON.stringify(results)`, `ruleCheckToCSV` header `rule,title,severity,element,detail,ok`, `validateRuleCheck`); tool `selm.rules.check` (`{format:"summary"|"csv"}`), API `GET /api/rule-check` + `GET /api/rule-check.csv` (attachment `selm-rule-check.csv`), kartu `#m5-rulecheck`; demo house 27 elemen → 79 cek / 78 lolos / 1 gagal (`wall_0005` pintu 700 mm < 800; koreksi spec 17+4+4+5+27+22 = 79, bukan 80), hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; `tests/rule-check.test.js` 5/5; root 211/211; rilis `v1.36.0-deterministic` (target merge `55771dd3c707df478fa9a431de49c3e37ada3caa328e015c8a96554baa98ffc7`, published **2026-12-31T03:58:46Z**, workflow `52897752433` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.403.432 B** `3a14650dfbb0…`, zip **7.015.237 B** `3c1cb800a217…`, `selm-rs` **5.616.736 B** `70153d5e710b…`, `selm-gui` **10.685.736 B** `c2fed64cceb1…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.433 B); detail `docs/release-notes/v1.36.0.md`); jujur: IDS subset tanpa parser XML IDS, bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA), luas ruang bbox polygon lantai 4 titik, 6 aturan tetap belum bisa dikonfigurasi lewat berkas |
| BCF 2.1 lite export (topic + viewpoint dari clash/review) | ✅ tercapai (1.35.0) | **1.35.0**: `src/core/bcf.js` (`BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid` sha256 `8-4-4-4-12`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign` zip store-only via `zipStore` dari `step-3mf.js`, `bcfSummary`, `validateBcf`); tool `selm.bcf.export` (+ `{format:"bcf"}`), API `GET /api/bcf/summary` + `GET /api/export/bcf`, kartu `#m5-bcf`; demo house 31 clash → 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; review `A-101 cleared` 1 topik 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik 1 entri 124 B hash `b98b9d57c30e`; `tests/bcf-lite.test.js` 5/5; root 206/206; rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.; jujur: BCF 2.1 lite, bukan GUID IFC asli, tanpa snapshot PNG/komentar bertingkat/BCF API/import |
| Clash detection deterministik (AABB antar elemen) | ✅ tercapai (1.34.0) | **1.34.0**: `src/core/clash.js` (`CLASH_DEFAULTS` tol 1 mm / minOverlap 1000 mm³ / ignoreTypes label / ignoreLayers A-ANNO / maxPairs 20000, `elementBox`, `findClashes` urut `a|b`, `clashSummary` hash 12 hex, `clashToCSV` header `clash,a,b,kind,dx_mm,dy_mm,dz_mm,volume_mm3,volume_m3`, `clashBoxes`, `validateClash`); tool `selm.clash.check` (+ `{csv:true}`), API `GET /api/clash-check` + `/api/export/clashes.csv`, kartu `#m5-clash`; demo house 27 elemen → 22 ber-solids / 231 pasangan → 31 clash wall/wall, total 3.8325 m³, terbesar `wall_0002|wall_0011` 1.377.600.000 mm³; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; `tests/clash-detection.test.js` 5/5; root 201/201; rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success) 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B); jujur: AABB saja (bukan mesh eksak, bukan hard/clearance/duplicate, bukan federasi NWD), sudut dinding termasuk |
