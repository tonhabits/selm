# Gap #14 — Blender bridge (script bpy + headless run)

Status: **diimplementasikan di 1.25.0** (spesifikasi reviewer HOME-6, 2026-12-30 UTC; implementasi SELM-3/PR #36).
Gap: baris #14 `docs/replace-all-matrix.md` — "Blender bridge | MCP ada; Blender belum | ❌ | MCP tool Blender".

## 1. Kenapa gap ini nyata

- Bridge yang ada baru SketchUp (`src/bridges/sketchup-client.js`, HTTP `/status` + `/exec`) dan AutoCAD (`src/bridges/autocad.js`, COM + `accoreconsole`); tool `selm.sketchup.*` / `selm.autocad.*` dan route `/api/bridge/*` + `/api/*/status` sudah ada.
- Blender belum punya bridge, status, script, maupun tool — padahal `src/core/model-export.js` sudah menyediakan `modelMeshes(design)` (vertex/face per elemen, material) dan Rust/JS sudah bisa ekspor GLB/OBJ/STL/IFC4.
- Video acuan memakai Blender sebagai perantara 2D → 3D → walkthrough; gap ini menutup jalur itu dengan **script bpy deterministik** yang bisa dijalankan siapa pun tanpa bundel Blender.

## 2. Ruang lingkup

Murni JS, tanpa dependency baru, tanpa Blender dibundel:

| Bagian | Isi |
| --- | --- |
| `BLENDER_DEFAULTS` | `BIN` (`process.env.SELM_BLENDER_BIN \|\| "blender"`), `TIMEOUT_MS` 30000, `UNIT_SCALE` 0.001 (mm → m), `SCRIPT_VERSION` "1.0" |
| `blenderStatus({ force })` | deteksi biner (`which`/`where`) + `--version` → `{ ok, installed, bin, version, mode: "headless" \| "script-only", error? }`, cache 15 dtk (pola `autocadStatus`) |
| `blenderPayload(design)` | payload deterministik dari `modelMeshes(design)`: objek ber-solid saja, material unik, vertex/face |
| `blenderScript(design, opts)` | teks Python `bpy` deterministik + `{ ok, text, bytes, lines, objects, vertices, faces, triangles, materials, skippedLabels, hash }` |
| `blenderRun(design, opts)` | tulis script ke temp, jalankan `<bin> --background --python <script>` bila terpasang; bila tidak → `{ ok:false, error:"Blender not found (script-only mode)" }` |
| UI | kartu **Blender** di tab Basis (`#m5-blender`, `#btn-blender-script`, `#link-blender-py`, `#blender-status`) |

Keluar dari lingkup (jujur, jangan diklaim): Blender tidak dibundel; tidak ada daemon/WebSocket Blender; tidak membuat file `.blend` biner di JS; tidak ada render Blender/Cycles dari SELM; script tidak mengunduh addon.

## 3. Angka acuan terukur (demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, diukur reviewer di `7cd2236`)

| Besaran | Nilai |
| --- | --- |
| Elemen `modelMeshes` | **27** (17 wall, 5 floor, 5 label) |
| Objek ber-solid (dibuat di Blender) | **22** (17 wall + 5 floor) |
| Label dilewati (`skippedLabels`) | **5** |
| Vertex / face / triangle | **336** / **262** (20 tri + 242 quad) / **504** |
| Material unik | **2**: brick (`#b5651d`, linear [0.4621, 0.1301, 0.0123, 1], roughness 0.9), concrete (`#9a9a9a`, linear [0.3231, 0.3231, 0.3231, 1], roughness 0.85) |
| Bounds (mm) | min [-75, -75, -150], max [10075, 8075, 2800] → 10150 × 8150 × 2950 |
| Skala unit | mm → m (`0.001`), Blender unit scale 0.001 |

## 4. Spesifikasi implementasi

### 4.1 Modul `src/bridges/blender.js`

- `blenderPayload(design)`: ambil `modelMeshes(design)`; objek = entri dengan `faces.length > 0` (urutan elemen dipertahankan); tiap objek `{ name, type, layer, material, color, roughness, opacity, vertices, faces }`; material unik `{ name, baseColorLinear:[r,g,b,a], roughness, metallic:0, transmission:0, ior:1.5 }` (linear sRGB→linear rumus sama `model-export.js`; nilai dari `resolveMaterial` + `DEFAULT_MATERIALS`); `skippedLabels` = jumlah entri tanpa face. Desain tanpa objek ber-face → `{ ok:false, error:"No mesh objects in design" }`.
- `blenderScript(design, { exportGlb = false, saveBlend = false } = {})`: teks Python deterministik, memuat JSON payload kompak (kunci terurut), struktur:
  1. `import bpy, json`; `bpy.ops.wm.read_factory_settings(use_empty=True)`;
  2. buat collection `SELM`; untuk tiap objek: `bpy.data.meshes.new(name)` + `from_pydata(verts, [], faces)` + `update()`, buat object, link ke collection;
  3. buat material `Principled BSDF` per material unik: `Base Color` = `baseColorLinear` (RGBA), `Roughness`, `Metallic`, `IOR`, `Transmission Weight` (bila > 0), alpha = opacity;
  4. bila `saveBlend`: `bpy.ops.wm.save_as_mainfile(filepath=...)`; bila `exportGlb`: `bpy.ops.export_scene.gltf(filepath=..., export_format='GLB')`;
  5. `print("SELM_BLENDER_OK", len(objects))`.
  `hash` = `sha256(text).slice(0,12)`; `bytes` = panjang UTF-8; `lines` = jumlah baris; `objects/vertices/faces/triangles/materials/skippedLabels` sesuai §3.
- `blenderRun(design, { exportGlb, saveBlend, bin, timeoutMs } = {})`: panggil `blenderStatus({ force:true })`; bila `!installed` → `{ ok:false, error:"Blender not found (script-only mode)" }`; tulis script ke `os.tmpdir()/selm-blender-<hash>.py`, jalankan `execFile(bin, ["--background", "--python", scriptPath], { timeout })`, kembalikan `{ ok, ran:true, bin, version, scriptPath, stdout: tail 4000, stderr: tail 2000, hash }`. Tanpa argumen path absolut pengguna; file temp dibersihkan bila `cleanup !== false`.

### 4.2 Tool & API

- Tool `selm.blender.status`; `selm.blender.script` (`{ exportGlb?, saveBlend? }` → menulis artifact `selm-blender.py` + ringkasan); `selm.blender.run` (`{ exportGlb?, saveBlend?, timeoutMs? }`).
- `GET /api/blender/status` → JSON `blenderStatus()` (200).
- `GET /api/export/blender.py` → `text/x-python`, attachment `selm-blender.py`; desain tanpa objek → **400** `{ ok:false, error:"No mesh objects in design" }`.
- `POST /api/bridge/blender` body `{ action: "script" \| "run", exportGlb?, saveBlend?, timeoutMs? }` → 200 hasil; action tak dikenal → 400.
- `GET /api/state`/`/api/health` tidak berubah; status bridge Blender boleh ditambahkan ke `bridgeCache` server (opsional).

### 4.3 UI

Kartu **Blender** di tab Basis (`#m5-blender`, tombol `#btn-blender-script`, status `#blender-status`, link `#link-blender-py`). Teks jujur: Blender tidak dibundel; script bpy bisa dijalankan manual atau via tombol Run bila Blender terpasang.

### 4.4 Test `tests/blender-bridge.test.js` (5 tes)

1. `blenderStatus()` → bentuk `{ ok, installed, bin, version, mode }`; tanpa Blender terpasang `installed:false`, `mode:"script-only"` (tes tidak boleh gagal bila Blender tidak ada).
2. `blenderPayload(demo)` → 22 objek, 5 `skippedLabels`, 336 vertex, 262 face, 504 triangle, 2 material (brick linear [0.4621,0.1301,0.0123,1] roughness 0.9; concrete [0.3231,0.3231,0.3231,1] roughness 0.85); `{elements:[]}` → `{ok:false, error:"No mesh objects in design"}`.
3. `blenderScript(demo)` → memuat `import bpy`, `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`, `export_scene.gltf` hanya bila `exportGlb:true`, `save_as_mainfile` hanya bila `saveBlend:true`; dua panggilan → hash 12 hex identik; counts 22/336/262/504/2/5.
4. `blenderRun(demo)` tanpa Blender → `{ ok:false, error:"Blender not found (script-only mode)" }` (tidak throw).
5. API: `GET /api/blender/status` 200, `GET /api/export/blender.py` 200 `text/x-python` + attachment `selm-blender.py`, desain kosong → 400, `POST /api/bridge/blender` action `script` 200 + action tak dikenal 400; UI memuat `#m5-blender`, `#btn-blender-script`, `#link-blender-py`, `#blender-status`.

## 5. Kriteria penerimaan

- root `npm test` **146 → 151/151** (5 tes baru; angka setelah #18 dan #15 merged — sinkronkan bila jumlah tes root berubah sebelum PR dibuka), `deterministic/npm test` 56/56, `cargo test --workspace` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- Tanpa dependency baru; tanpa mengubah keluaran export yang sudah ada; script tidak memuat URL eksternal.
- Determinisme: dua panggilan `blenderScript` pada desain sama → teks & hash identik; tidak bergantung `Date.now()`.
- PR wajib membawa: CHANGELOG root + deterministic, `docs/blender-bridge.md` (status → diimplementasikan + checklist [x] + bukti), baris #14 matrix (❌ → ✅ script + headless run opsional; jujur Blender tidak dibundel), `docs/roadmap.md`, release notes, versi rilis berikutnya, tag + rilis `vX.Y.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` hari yang sama.

## 6. Catatan jujur (tulis di CHANGELOG / release notes)

- Blender tidak dibundel dan tidak ada daemon; tanpa Blender terpasang bridge berjalan `script-only` (script bpy siap dijalankan manual).
- Script memakai `from_pydata` (bukan impor GLB/IFC); material Principled BSDF sederhana (tanpa node tekstur/PBR map).
- Tidak ada render Cycles/EEVEE dari SELM; tidak ada file `.blend` biner yang dibuat JS.
- Ekspor GLB/Blender memakai skala meter (`0.001` dari mm) dan mengikuti material linear yang sama dengan `model-export.js`.

## 7. Verifikasi angka acuan

Diukur reviewer HOME-6 di `7cd2236` dengan runtime segar `SelmRuntime` + `selm.house.layout 10000×8000 bedrooms 2` + `modelMeshes`: 27 elemen (17 wall, 5 floor, 5 label), 22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face (20 tri + 242 quad), 504 triangle, 2 material (brick/concrete), bounds [-75,-75,-150]–[10075,8075,2800]. Angka siap dikunci test.


## 8. Checklist implementasi (1.25.0)

- [x] `src/bridges/blender.js` — `BLENDER_DEFAULTS` (BIN env/`blender`, TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"), `BLENDER_HONESTY_NOTES`, `blenderStatus` cache 15 dtk, `blenderPayload`, `blenderScript` (deterministik, `hash` 12 hex), `blenderRun` (temp `selm-blender-<hash>.py`, `--background --python`, tail stdout 4000/stderr 2000, cleanup), `validateBlenderBridge`.
- [x] Tool `selm.blender.status`, `selm.blender.script` (artifact `selm-blender.py`), `selm.blender.run`.
- [x] API `GET /api/blender/status`, `GET /api/export/blender.py` (`text/x-python`, attachment `selm-blender.py`; desain kosong → 400 `"No mesh objects in design"`; `?exportGlb=1`/`?saveBlend=1`), `POST /api/bridge/blender` (`script`/`run`; action tak dikenal → 400).
- [x] UI kartu **Blender** (`#m5-blender`, `#btn-blender-script`, `#link-blender-py`, `#blender-status`, `#blender-meta`) di tab Basis + `loadBlenderCard`.
- [x] `tests/blender-bridge.test.js` 5/5; root `npm test` **151/151**; deterministic 56/56.

## 9. Bukti (1.25.0)

- Demo house 10000×8000 bedrooms 2: 27 elemen `modelMeshes` (17 wall, 5 floor, 5 label) → **22 objek**, **5 `skippedLabels`**, **336 vertex**, **262 face**, **504 triangle**, **2 material** (brick linear `[0.4621, 0.1301, 0.0123, 1]` roughness 0.9; concrete `[0.3231, 0.3231, 0.3231, 1]` roughness 0.85), bounds min `[-75,-75,-150]` max `[10075,8075,2800]` (10150×8150×2950).
- `blenderScript(demo)`: hash `65c6715414d8` (deterministik, dua panggilan identik), 13.942 B, 41 baris; memuat `import bpy`, `read_factory_settings`, `from_pydata`, `Principled BSDF`, `SELM_BLENDER_OK`; `export_scene.gltf` hanya dengan `exportGlb:true`; `save_as_mainfile` hanya dengan `saveBlend:true`.
- `blenderStatus()` tanpa Blender → `{ ok:false, installed:false, bin:"blender", version:null, mode:"script-only" }`; `blenderRun(demo)` → `{ ok:false, error:"Blender not found (script-only mode)" }` (tidak throw).
- API live: `GET /api/blender/status` 200; `GET /api/export/blender.py` 200 `text/x-python` attachment `selm-blender.py`; desain kosong → 400; `POST /api/bridge/blender` action `script` 200 (22 objek / 504 triangle / hash), action tak dikenal → 400; UI markers ada di HTML + `loadBlenderCard` di `app.js`.
- Jujur: Blender tidak dibundel; headless run hanya bila Blender terpasang; tanpa render Cycles/EEVEE; tanpa file `.blend` biner di JS; script memakai `from_pydata` (bukan impor GLB/IFC).

## 10. Verifikasi reviewer HOME-6 (2026-12-30, PR #36 merge `9f86c3a`)

- PASS, tidak ada temuan. Angka §3/§9 diukur ulang dengan runtime segar: 22 objek / 5 `skippedLabels` / 336 vertex / 262 face / 504 triangle / 2 material, hash `65c6715414d8` (13.942 B, 41 baris) identik dua panggilan → deterministik.
- Tes di `9f86c3a`: root **151/151**, deterministic **56/56**, cargo **17/17**, CLI `SELM Deterministic 1.25.0`, `deterministic/scripts/verify.sh` (`SELM_WEB_PORT=4594`) **VERIFY_OK** (`EVIDENCE_OK version=1.25.0`).
- API live: `/api/blender/status` 200, `/api/export/blender.py` 200 `text/x-python` attachment `selm-blender.py` (opsi `exportGlb`/`saveBlend` menambah `export_scene.gltf`/`save_as_mainfile`), `POST /api/bridge/blender` `script` 200 / action tak dikenal 400; marker UI lengkap.
- Rilis `v1.25.0-deterministic`: workflow `52692944057` success, 56 aset; Linux tar.gz 11 entri, `selm-rs 1.25.0`, GLIBC maks 2.35, `smoke-gui.sh` pada binary ekstrak → **SMOKE_GUI_OK**; Windows zip 9 entri, kedua exe tanpa `VCRUNTIME140`.
