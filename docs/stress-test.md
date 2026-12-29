# Stress Test (Load, Deflection, Safety Factor, Buckling) — Spesifikasi & Bukti

Status: **spesifikasi siap implementasi** (gap #3 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 5 "simulate stress tests" — load 167 kg, safety factor 14, deflection 0.026 mm, buckling factor 2.7).
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `f4cbd8b`.

## 1. Kondisi saat ini (terukur)

- Belum ada modul analisis struktur: `src/core/` tidak punya stress/beam/column; `src/core/verify.js` hanya cek geometri/overlap.
- Elemen `beam` (`src/core/parametric.js` — `makeBeam` dengan `params.width`, `params.depth`) dan `column` (`params.w`, `params.d`, `params.height`) sudah ada; material dari `design.materials` (`steel`, `wood`, `concrete`, dll).
- `src/core/solids.js` punya `solidVolume`/`solidsBounds`; belum ada penampang/I/S.
- Tidak ada tool/API/UI stress test.

## 2. Model & formula (satuan N, mm, MPa)

Tabel material (deterministik, sama dengan video 5 untuk baja: yield 275 MPa):

| Material | E (MPa) | Yield/fy (MPa) | Catatan |
| --- | ---: | ---: | --- |
| `steel` | 200000 | 275 | sesuai video 5 (Yield 275 MPa) |
| `wood` | 11000 | 30 | kayu struktural |
| `concrete` | 30000 | 25 | tekan |
| default | 11000 | 30 | fallback |

Penampang persegi `b × h` (mm): `I = b·h³/12`, `S = b·h²/6`, `A = b·h`.

- Balok simply supported, bentang `L` (mm), beban:
  - UDL `w` (N/mm total atau N/m? definisi: `loadN` = total beban N; UDL: `w = loadN / L` N/mm): `M = w·L²/8 = loadN·L/8`; `δ = 5·w·L⁴/(384·E·I) = 5·loadN·L³/(384·E·I)`.
  - Point load tengah bentang (`loadType: "point"`): `M = loadN·L/4`; `δ = loadN·L³/(48·E·I)`.
  - Tegangan lentur `σ = M / S` (MPa); safety factor `SF = fy / σ`; batas defleksi `δ_lim = L / 360`; `pass = SF ≥ sfMin (default 1.5) && δ ≤ δ_lim`.
- Kolom (tekanan aksial `P = loadN`, panjang `L = height` mm, faktor panjang efektif `K` default 1.0):
  - Euler: `Pcr = π²·E·I / (K·L)²`; `bucklingFactor = Pcr / P`; tegangan tekan `σ = P / A`; `SF = fy / σ`; `pass = bucklingFactor ≥ bfMin (default 2.0) && SF ≥ sfMin`.
- Semua angka dibulatkan 3 desimal pada output.

Contoh terverifikasi reviewer (uji acuan):
- Baja `b=100, h=200, L=6000, P=10000 N, point`: `I = 66.666.667 mm⁴`, `S = 666.667 mm³`, `M = 15.000.000 Nmm`, `σ = 22.5 MPa`, `SF = 12.222`, `δ = 3.375 mm`, `δ_lim = 16.667 mm` → `pass: true`.
- Kolom baja `100×100, L=3000, K=1, P=10000 N`: `I = 8.333.333 mm⁴`, `A = 10.000 mm²`, `Pcr ≈ 1.827.704,5 N`, `bucklingFactor ≈ 182.77`, `σ = 1.0 MPa`, `SF = 275` → `pass: true`.

## 3. Spesifikasi implementasi (untuk SELM-3)

### 3.1 Modul `src/core/stress.js`

Ekspor:

- `MATERIAL_PROPERTIES` (tabel di atas), `sectionProps({ width, depth })` → `{ b, h, A, I, S }` (validasi > 0).
- `analyzeBeam({ span, width, depth, material, loadN, loadType = "point", sfMin = 1.5 })` → `{ ok, kind: "beam", span, loadN, loadType, section, material, E, fy, momentNmm, stressMPa, safetyFactor, deflectionMm, deflectionLimitMm, deflectionRatio, pass, errors }`.
- `analyzeColumn({ height, width, depth, material, loadN, kFactor = 1, sfMin = 1.5, bfMin = 2 })` → `{ ok, kind: "column", height, loadN, kFactor, section, material, E, fy, axialStressMPa, safetyFactor, eulerLoadN, bucklingFactor, pass, errors }`.
- `analyzeElement(el, { loadN, loadType = "point", kFactor = 1, sfMin = 1.5, bfMin = 2 })`:
  - `beam`: `span = el.params.length` (fallback jarak 2D antar endpoint bila ada; error jelas bila tidak tersedia), `width = params.width`, `depth = params.depth`.
  - `column`: `height = params.height`, `width = params.w`, `depth = params.d`.
  - tipe lain → `{ ok: false, errors: ["Unsupported element type: ..."] }`.
- Validasi: semua input numerik finite > 0 (selain default); material tidak dikenal → fallback default + `warnings` (bukan crash).

### 3.2 Tool & API

- Tool `selm.stress.analyze` (args `{ id, loadN, loadType?, kFactor?, sfMin?, bfMin? }`): cari elemen di design → `analyzeElement`; kembalikan hasil + `element: { id, name, type }`. Elemen tidak ada → `{ ok: false, errors: [...] }` (bukan throw).
- Tool `selm.stress.report` (args `{ loadN?, ... }` opsional): analisis semua elemen `beam`/`column` di design dengan beban default deterministik (mis. `loadN` per elemen = `loadN ?? 5000`), kembalikan `{ ok, results: [...], failing: [...] }`.
- API: `GET /api/stress?id=<elementId>&loadN=<n>&loadType=point|udl&kFactor=1` → JSON hasil `analyzeElement`; id tidak ada → 404; `POST /api/stress` body `{ id, loadN, ... }` → JSON sama.
- Ekspor CSV opsional: `GET /api/export/stress.csv` (header `element_id,name,type,material,loadN,stressMPa,safetyFactor,deflectionMm,bucklingFactor,pass`).

### 3.3 UI (minimal)

- Panel elemen terpilih (inspector + selected 5D): untuk `beam`/`column` tampil tombol **Stress test** (`#btn-stress-test`) → panggil `POST /api/stress {id, loadN: 10000}` → tampil baris hasil (σ, SF, δ atau buckling factor, PASS/FAIL) di panel; input beban (N) kecil di samping tombol.
- Bila tipe lain → tombol tidak tampil. Jangan ubah perilaku elemen/tab lain.

### 3.4 Test (`tests/stress.test.js`)

1. Unit balok baja contoh reviewer: `σ 22.5`, `SF 12.222`, `δ 3.375`, `δ_lim 16.667`, `pass true` (toleransi 1e-3).
2. Unit kolom baja contoh reviewer: `Pcr ≈ 1.827.704,5 N`, `bucklingFactor ≈ 182.77`, `axialStress 1.0`, `pass true`.
3. Unit gagal: baja `b=50,h=100,L=6000,P=50000 N point` → `SF < 1.5`, `pass false`; kolom langsing `L=12000, 50×50, P=50000` → `bucklingFactor < 2`, `pass false`; input negatif/0 → `ok false` + errors.
4. Tool/element: `selm.stress.analyze` pada beam demo (`selm.house.layout` atau `selm.parametric.update` dengan kolom/beam) → ok + field lengkap; id tidak ada → `ok false`; `selm.stress.report` → results array.
5. Web: `GET /api/stress?id=<beam>&loadN=10000` 200; id salah 404; `POST /api/stress` 200; UI markup memuat `btn-stress-test`/`Stress test`; `/core/stress.js` 200.
6. Regresi: root `npm test` 72/72 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 4. Kriteria penerimaan (verifikasi reviewer)

- [ ] Test lulus semua (72 + test baru), deterministic 56/56, cargo 17/17.
- [ ] Angka contoh reviewer cocok persis (σ 22.5, SF 12.222, δ 3.375; kolom Pcr 1.827.704,5, bf 182.77).
- [ ] `selm.stress.analyze`/`/api/stress` mengembalikan `ok` + metrik; elemen tidak didukung/tidak ada → error jelas, bukan crash.
- [ ] Panel elemen beam/column menampilkan hasil Stress test (PASS/FAIL); tipe lain tidak berubah.
- [ ] Catatan kejujuran: analisis 1D balok/kolom Euler sederhana (bukan FEM, bukan sambungan/tekuk lokal/beban gempa).
- [ ] `docs/replace-all-matrix.md` baris #3 + matriks video 5 diperbarui dengan bukti terukur.
