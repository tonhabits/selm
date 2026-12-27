# SELM Deterministic 1.2.0 — Portfolio

**Satu aplikasi Rust ringan untuk menggantikan alur AutoCAD + SketchUp:** drafting 2D presisi,
model 3D, walkthrough first-person, quantity takeoff, layer, inspector, nano AI lokal, dan
pertukaran format CAD/BIM — semuanya dari satu design graph deterministik dalam milimeter.

- **Rilis:** [v1.2.0-deterministic](https://github.com/tonhabits/selm/releases/tag/v1.2.0-deterministic) · commit `6721b46`
- **Binary:** `selm-rs` 5,1 MB · `selm-gui` 10,2 MB (stripped, Linux x86_64; source cross-platform Linux + Windows)
- **Kode:** `deterministic/rust/` (5 crate) · **Bukti:** `deterministic/benchmarks/rust/`

---

## 1. Aplikasi dalam satu layar

| 2D Plan — drafting CAD | 3D Model — orbit & shading |
|---|---|
| ![2D Plan](../benchmarks/rust/gui-plan.png) | ![3D Model](../benchmarks/rust/gui-3d.png) |

| Walkthrough — first-person, pintu, minimap, HUD | Takeoff — kuantitas & biaya |
|---|---|
| ![Walkthrough](../benchmarks/rust/gui-walk.png) | ![Takeoff](../benchmarks/rust/gui-takeoff.png) |

| Nano AI — generate DSL lokal | Files & Export — 14 format |
|---|---|
| ![Nano AI](../benchmarks/rust/gui-nano.png) | ![Files](../benchmarks/rust/gui-files.png) |

Model benchmark **752 High St — 9 Apartments** di aplikasi yang sama:

| 2D Plan | 3D Model | Walkthrough |
|---|---|---|
| ![752 Plan](../benchmarks/rust/gui-752-plan.png) | ![752 3D](../benchmarks/rust/gui-752-3d.png) | ![752 Walk](../benchmarks/rust/gui-752-walk.png) |

Video walkthrough direkam langsung dari window native (`ffmpeg x11grab`, 1280×800, 30 fps):

- `../benchmarks/rust/rust-walkthrough-demo.mp4` — 42 s, auto-tour rumah demo melalui 5 ruang dan pintu berengsel.
- `../benchmarks/rust/rust-walkthrough-752.mp4` — 32 s, auto-tour 9 apartemen.
- `../benchmarks/rust/rust-walkthrough-demo-contact-sheet.png` — contact sheet frame.

---

## 2. Bukti terukur (release build, bukan klaim)

| Verifikasi | Hasil |
|---|---|
| `cargo test --workspace` | **6/6 pass** (selm-core 3/3, selm-nano 3/3) |
| `npm test` (engine JS) | **50/50 pass** |
| Paritas core vs JS | demo 38 elemen / 84 solids / 80 m² / 66,2 m dinding; 752 108 elemen / 99 solids / 639,094 m² / 70,7 m² deck / 38 jendela / 153,104 m² frame / 9 pintu |
| Takeoff demo | beton 17,488 m³ · bata 14.882 · bekisting 201,705 m² · rebar 1.748,8 kg · cat 423,48 m² · biaya **Rp 569.399.811** |
| Takeoff 752 | beton 104,612 m³ · bata 62.044 · bekisting 1.189,555 m² · rebar 10.461,2 kg · cat 2.142,619 m² · biaya **Rp 678.898.347** |
| SELM-Nano held-out | NLL **0.8694** · ppl **2.386** (bigram 5.132, unigram 30.927) · top-1 **82,27%** · top-5 **94,17%** |
| SELM-Nano generasi | grammar-masked 58/58 valid, 49 unik; `generateDSL` 30 baris validRate 1.0, nanoRate 1.0, fallback 0, 27 unik, 12 command, 0 compile/verify error; **SHA-256 baris identik dengan JS** |
| DXF native | AC1015 R2000; ezdxf strict `readfile` + audit **0 error / 0 fix** (demo 811, 752 1125 entitas); round-trip DXF→JSON **exact** |
| IFC4 native | IfcOpenShell **0 validation issue** (demo 601, 752 1228 entitas; 36/33 dan 102/99 produk/bergeometri) |
| GLB native | Khronos glTF-Validator **0 error / 0 warning / 0 info / 0 hint** (demo & 752) |
| OBJ / STL / DAE / SVG / PNG | trimesh load OK · XML well-formed · Pillow non-blank 1600×1000 |
| Bridge DWG/SKP | DWG 38.467 byte (LibreDWG `dwgread` SUCCESS → 223.416 byte DXF) · SKP 57.950 byte · re-import 38 elemen keduanya |
| GUI | 11 screenshot 1280×800 · 2 video native · `--export-all` 14 format |

Tabel lengkap: [`../benchmarks/rust/rust-validation.md`](../benchmarks/rust/rust-validation.md) ·
JSON: [`../benchmarks/rust/rust-validation.json`](../benchmarks/rust/rust-validation.json).

---

## 3. Arsitektur

```mermaid
flowchart LR
  CORE[selm-core<br/>design graph · solids · geometry<br/>takeoff · verify · DSL · 752] --> FMT[selm-formats<br/>DXF R2000 · GLB · OBJ · STL<br/>IFC4 · DAE · SVG/PNG · walkthrough]
  CORE --> NANO[selm-nano<br/>inference · grammar mask<br/>generateDSL · eval]
  CORE --> CLI[selm-rs]
  FMT --> CLI
  NANO --> CLI
  CORE --> GUI[selm-gui<br/>eframe/egui 8 tab]
  FMT --> GUI
  NANO --> GUI
  BRIDGE[scripts/rs-bridge.mjs<br/>DWG/SKP recovery] -.-> CLI
  BRIDGE -.-> GUI
```

| Crate | Isi | Test |
|---|---|---|
| `selm-core` | design graph, solids, geometry, parametric, schedule, takeoff, verify, DSL, benchmark 752 | 3/3 paritas |
| `selm-formats` | DXF R2000, GLB, OBJ, STL, IFC4, DAE, SVG, PNG, walkthrough HTML; import JSON/DSL/DXF | validasi eksternal |
| `selm-nano` | model `selm-nano-1`, grammar mask, generateDSL, eval held-out | 3/3 paritas |
| `selm-cli` (`selm-rs`) | info, verify, takeoff, export, import, walkthrough, nano, bench752, demo, bridge, gui | end-to-end |
| `selm-gui` (`selm-gui`) | 2D Plan, 3D Model, Walkthrough, Takeoff, Layers, Inspector, Nano AI, Files & Export | screenshot + video |

---

## 4. Jalankan sendiri

```bash
cd deterministic/rust
cargo test --workspace
cargo build --release -p selm-cli -p selm-gui
./target/release/selm-rs demo --out /tmp/selm-demo
./target/release/selm-rs bench752 --out /tmp/selm-752
./target/release/selm-rs nano eval --model ../models/selm-nano.json
./target/release/selm-gui                       # aplikasi desktop
./target/release/selm-gui --tab walk --tour     # auto-tour walkthrough
```

Panduan lengkap: [`docs/rust-app.md`](docs/rust-app.md) · matriks penggantian:
[`docs/replacement-matrix.md`](docs/replacement-matrix.md).

---

## 5. Batas jujur

Ini adalah fondasi CAD/BIM terpadu yang serius dan terukur — **bukan** klon penuh AutoCAD atau
SketchUp. DIMENSION, HATCH, MTEXT/MLEADER, layout/paperspace/plot, xref, blok/INSERT, ACIS 3D
solid, AutoLISP/ARX, komponen/scene/LayOut SketchUp, dan Ruby API belum diimplementasikan di
Rust. Encoding/decoding biner DWG/SKP masih melalui bridge Node ke engine recovery JS. Model
proprietary (GPT-Ada, GPT Astra 6.3, Opus 5.6) **tidak** direcovery, tidak dikloning, dan tidak
diklaim setara; hanya SELM-Nano (109.219 parameter) milik sendiri yang diukur.
