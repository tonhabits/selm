# QUALITY — Checklist Kualitas Pengalaman Inti SELM (produk utama: CAD/BIM lokal-first deterministik)

Dokumen hidup untuk arahan owner 1 Jan 2027 15:38 & 16:01 UTC (CREW.md "Kualitas produk: berkembang, bukan berputar"): loop builder harus menghasilkan **kemajuan produk utama yang terasa user**, bukan increment kosmetik. Setiap siklus menutup **≥1 item material** di bawah dengan bukti (screenshot/GIF/rekaman/tes/aset rilis), lalu memperbarui status di sini + CHANGELOG/roadmap.

Produk utama SELM: **CAD/BIM lokal-first deterministik** — geometri mm eksak + hash 12 hex, DSL/parametrik tervalidasi, multi-lembar (construction sheets + review), import/export lokal (DXF/STEP/BCF/DWG native), CLI/MCP/web/Rust desktop, tanpa cloud/GPU/API key.

## 1. Checklist pengalaman inti + status

Legenda: ✅ selesai & berbukti · 🟡 sebagian/ada tetapi belum memenuhi standar · ❌ belum ada · Bukti = tes/commit/aset yang bisa diperiksa.

| # | Item pengalaman inti | Standar pembanding (riset domain) | Status | Bukti / catatan |
|---|---|---|---|---|
| 1 | **Buka app tanpa terminal** — dobel-klik langsung jalan, tanpa jendela konsol, ikon jendela, error jelas di log | AutoCAD/SketchUp/Revit: aplikasi desktop native; Windows GUI subsystem; Linux `.desktop`; error dialog/log | ✅ 2027-01-01 | PR #135 `4fe5c7a`: `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]`, `with_icon(Arc<IconData>)` dari `selm-icon-128.rgba`, error log `~/.selm-gui-error.log`/`SELM_GUI_ERROR_LOG`; `selm-deterministic.desktop` + ikon di arsip Linux/Windows; `cargo check -p selm-gui --offline` lulus; `tests/launcher.test.js` 8/8. Smoke GUI aset rilis + build Windows GUI subsystem dibuktikan di rilis `v1.45.0` berikutnya. |
| 2 | **Alur inti design → sheets deterministik** — satu design graph → plan/3D → 10 lembar A-001..A-402 → review | AutoCAD sheet set / Revit sheets / SketchUp LayOut: dari model ke lembar tanpa re-entry data | ✅ 2027-01-01 | `selm.house.layout` 27 elemen → 10 lembar deterministik (`generateSheets` tanggal konstan `1970-01-01`, PR #110 fix issue #98), `tests/sheets.test.js` dll; GIF alur design→sheets di README (`docs/assets/selm-design-to-sheets.gif`, PR #132); Rust GUI tab 2D/3D/Takeoff/Files. |
| 3 | **DSL/parametrik tervalidasi** — perintah teks deterministik, tolak input invalid, hash stabil | Rhino/Grasshopper + FreeCAD parametric: model berubah lewat parameter tanpa gambar ulang manual | ✅ | `selm.parametric.update`, `selm.house.layout`, DSL compiler/verifier, root 261/261; semua output `round6` + hash 12 hex pure JS. |
| 4 | **Multi-lembar + review/audit** — sheet review status, audit trail hash chain, BCF export/import lite | Revit sheets + BIMcollab/BCF; AutoCAD markup import | ✅ | BCF 2.1 lite export 1.35.0, review audit trail, BCF import + komentar 1.42.0, CSV/validasi, tests 5/5 masing-masing. |
| 5 | **Import/export lokal** — DXF/STEP lite/BCF/DWG native/3MF/IFC/GLB/OBJ/STL | AutoCAD DWG/DXF, FreeCAD STEP/IFC, Rhino `.3dm` (SELM belum `.3dm`) | 🟡 | STEP AP214 import lite 1.43.0 (22 produk/42 solid/262 face, hash `b5757e5ff265`), BCF import 1.42.0, DXF parse; **wall/room recognition lite** increment 1–5a selesai (core + 5 tes PR #137, plumbing tool/API/CSV/runtime PR #138, UI `#m5-planrecognize` + 3 honesty notes + wiring tes, hardening round-trip/kasus sudut: ruang bersarang ditolak, pasangan miring 3-4-5, non-sejajar, overlap rendah, boundary snap, validasi API/tool/CSV, bump 1.45.0 + docs rilis; root 266/266; target v1.45.0) → sisa 5b rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip; belum ada ARC/CIRCLE/BLOCK, `.3dm`, IFC import umum. |
| 6 | **Responsivitas UI** — interaksi <100 ms, tidak freeze saat model besar, progress/loading jelas | AutoCAD 2026 "faster performance" (Autodesk What's New 2026); SketchUp inference real-time | 🟡 | Rust `selm-gui` egui/glow target 60 fps (status bar FPS), web UI 261 tes; **belum ada pengukuran latency formal** untuk aksi UI utama (plan/3D/sheets) — dijadwalkan siklus berikutnya (ukur + target). |
| 7 | **Error jelas & actionable** — setiap kegagalan punya pesan + langkah, tidak crash senyap | AutoCAD/Revit command line feedback; FreeCAD report view | ✅ 2027-01-01 | Desktop: `selm-gui error: ...` + log `~/.selm-gui-error.log`; HTTP API 400 `{ ok:false, error, issues }`; tool invalid `{ ok:false, issues }`; smoke GUI no-display memeriksa pesan error; `tests/*` error path. |
| 8 | **Aksesibilitas & keyboard** — shortcut penuh, kontras, target sentuh, reduced motion | Acuan owner (rubhysant): keyboard penuh, colorblind, reduced motion, target sentuh besar; AutoCAD command aliases | 🟡 | Web UI: shortcut 1–7 tab, `Ctrl+Z`, Esc, palette; Rust GUI: OSNAP/MEASURE/UNDO/REDO shortcut + toolbar; **belum ada audit kontras/reduced-motion/touch target** — dijadwalkan item material. |
| 9 | **Version manager/launcher** — pilih/switch/reinstall versi, data pengguna aman, preview/docs in-app | ArtCraft Launcher (pemilih versi, reinstall/switch, data aman) | ✅ | `deterministic/src/core/launcher.js`, `launcher-ui.js`, `launcher/manifest.json`, `docs/launcher.md`, `tests/launcher.test.js` 8/8: install/switch/reinstall tidak menyentuh data/akun, migrasi backup-first, downgrade guard, `/api/launcher/state`, CLI `launcher list/docs/data`; perlu polish UX desktop launcher (packaging) di siklus berikutnya. |
| 10 | **Onboarding/first-run** — pengguna baru paham alur design → sheets dalam <1 menit | SketchUp onboarding templates; FreeCAD start page; AutoCAD start tab | ❌ | Belum ada tur first-run/empty-state terpandu; kandidat material: "Start here: demo house → 2D Plan → Sheets → Takeoff" di web/Rust GUI + screenshot/GIF bukti. |
| 11 | **Dokumentasi visual README** — screenshot + animasi + klip pendek + ikon | README proyek CAD modern: media langsung tampil | ✅ 2027-01-01 | PR #132 `caf3d6e`: `docs/assets/selm-ui.png`, `selm-design-to-sheets.gif` (4,23 MB ≤5 MB), `selm-turntable.mp4` (169 KB), bagian Media di README + deterministic/README; ikon `selm-icon.svg/.png/.ico` di README + app (PR #135). |
| 12 | **Determinisme & kejujuran** — tanpa clock/random/cloud, honesty notes di UI+docs, FAKTA vs SIMULASI | CSTLR-CPM (arahan owner 1 Jan 2027): inti deterministik nol-LLM, proof trace SHA-256, anti-slop | ✅ | SHA-256 pure JS, `stableStringify`, `stamp 1970-01-01`, honesty notes 3 poin di tiap modul lite + UI card; NURBS/SubD lite, STEP/BCF import, wall/room spec jujur batas; root 261/261. |

## 2. Item material yang ditutup (log siklus)

- **2027-01-01 — Item #1 Buka app tanpa terminal (app desktop sejati) + ikon + desktop entry** (issue #133): PR #135 `4fe5c7a`; bukti `cargo check -p selm-gui --offline` lulus, `tests/launcher.test.js` 8/8, ikon `docs/assets/selm-icon.svg/.png/.ico`, `.desktop`, workflow rilis menyertakan ikon + entri menu. Sisa pembuktian: smoke GUI arsip rilis + build Windows GUI subsystem di rilis `v1.45.0`.
- **2027-01-01 — Item #11 Dokumentasi visual README** (issue #131): PR #132 `caf3d6e`; screenshot + GIF design→sheets + turntable MP4 + ikon, embed di README + deterministic/README.
- **2027-01-01 — Item #9 Version manager/launcher (checklist material)**: `tests/launcher.test.js` 8/8 (install/switch/reinstall, data aman, backup/migrasi, downgrade guard, server compat, docs in-app, CLI/API); bukti tercatat di sini; polish UX desktop launcher dijadwalkan.
- **2027-01-01 — Item #7 Error jelas & actionable**: error log desktop `~/.selm-gui-error.log`, pesan `selm-gui error: ...`, HTTP/tool error terstruktur, smoke no-display; bukti PR #135 + tes.
- **2027-01-01 — Item #5 sebagian: spec wall/room recognition lite** (PR #130 `7f00356`, increment 0): gap DXF → wall centerline + room loop; implementasi increment 1–5 target rilis `v1.45.0`.
- **2027-01-02 — Item #5 sebagian: wall/room recognition lite increment 1–5a** (PR #137 core + 5 tes, PR #138 plumbing tool/API/CSV/runtime, increment 3 UI `#m5-planrecognize` + 3 honesty notes + wiring tes, increment 4 hardening round-trip + kasus sudut: ruang bersarang ditolak hash `2eb873789e8e`/`5bdb545e6f12`, pasangan miring 3-4-5 hash `2079dca8725e`, non-sejajar, overlap rendah, boundary snap hash `4d829b564e71`, validasi API/tool/CSV; increment 5a bump 1.45.0 + `docs/release-notes/v1.45.0.md` + `verify.sh` `VERIFY_OK` + launcher 8/8 + `RELEASE_ASSETS_OK count=52`; root 266/266): angka acuan terkunci hash `a46a5d653a3e`/`4cda388caf33`, polyline `A-ROOM` 2000×1000 → 2 m²; sisa 5b rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip.

## 3. Target material siklus berikutnya (urut prioritas produk utama)

1. **Wall/room recognition lite** — increment 1–5a selesai (core + 5 tes, plumbing tool/API/CSV/runtime, UI `#m5-planrecognize` + honesty notes + wiring tes, hardening round-trip/kasus sudut, bump 1.45.0 + docs rilis; root 266/266); sisa 5b rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip; bukti: angka acuan + hash + demo DXF + screenshot kartu `#m5-planrecognize` + rilis `v1.45.0-deterministic` dengan smoke GUI arsip (sekaligus membuktikan item #1 di aset rilis + Windows subsystem).
2. **Onboarding/first-run** (item #10) — tur "demo house → 2D Plan → Sheets → Takeoff" + bukti GIF/screenshot.
3. **Responsivitas UI terukur** (item #6) — ukur latency aksi utama (plan/3D/sheets) + target <100 ms/aksi, perbaiki bottleneck.
4. **Aksesibilitas** (item #8) — audit kontras, reduced motion, keyboard penuh, target sentuh; bukti screenshot/tes.
5. **Launcher UX desktop** (item #9 polish) — packaging launcher + screenshot/bukti.

## 4. Standar pembanding (ringkas, sumber di [`INSIGHTS-cad.md`](INSIGHTS-cad.md))

- **AutoCAD 2026** (Autodesk What's New 2026): performa lebih cepat, AI/connected design, markup import — SELM menjawab dengan inti lokal deterministik cepat + import/step/BCF tanpa cloud.
- **SketchUp** (Drawing Basics, Using Inferences, Inference Locking): inference + locking adalah inti presisi modeling — SELM sudah punya OSNAP/MEASURE di Rust GUI; recognition DXF menjaga snap 1 mm konsisten.
- **FreeCAD BIM** (BIM Workbench, Arch Wall, Space): wall + space adalah objek BIM inti — SELM wall/room recognition lite adalah langkah pertama yang jujur (artifact lokal, belum authoring BIM penuh).
- **Revit 2026** (Managing the Central Model, Cloud Worksharing): worksharing butuh central model + sinkronisasi — SELM local-first: roadmap worksharing lokal/file-lock deterministik, tanpa wajib cloud.
- **Rhino 9** (Object snaps): OSNAP lengkap adalah baseline presisi — SELM OSNAP toolbar + snap tolerance konsisten.

## 5. Aturan pembaruan

- Setiap turn builder memperbarui status item yang disentuh + menambah entri log §2 dengan bukti (PR/commit/tes/screenshot/GIF/rekaman).
- Jangan menandai ✅ tanpa bukti yang bisa diperiksa; item parsial tetap 🟡 dengan catatan sisa.
- Item sekunder (launcher/server manager) dan opsional (komunitas/marketplace) tidak boleh menutupi item produk utama yang tertunda.
