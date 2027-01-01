# Spec gap P1 — NURBS/SubD lite (kurva/surface dasar + Catmull-Clark 1 level, local-first deterministik)

Status: **increment 1 selesai** — core `src/core/nurbs-lite.js` + `tests/nurbs-subd.test.js` 5/5, root **261/261** (builder HOME-5, 2027-01-01); increment 2–5 (plumbing, UI, hardening, bump+rilis **v1.44.0**) belum dikerjakan.
Asal gap: [`COMPETITORS.md`](COMPETITORS.md) — baris Rhino 9 + Grasshopper (`P1 NURBS/SubD lite (kurva/surface dasar + evaluasi)`) dan tabel gap `P2 NURBS/SubD lite — belum ada spec`. FreeCAD/Fusion juga mencatat NURBS/SubD sebagai gap "SELM belum".
Spec ini menambahkan **evaluasi deterministik NURBS kurva/surface dasar** dan **satu level Catmull-Clark SubD** untuk quad mesh, murni JS tanpa dependensi. **Bukan** modeler NURBS/SubD penuh: tanpa trimming, boolean, fillet, surface-surface intersection, tanpa impor/ekspor `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, dan tidak mengubah design graph/takeoff/render.

## 1. Kondisi saat ini (terukur di `main` 2027-01-01, v1.43.0)

- Geometri SELM saat ini berbasis mesh faceted B-rep/DSL (`src/core/step-3mf.js` menulis STEP AP214 + 3MF faceted; `src/core/step-import.js` membaca kembali faceted B-rep; `src/core/model-export.js` GLB/OBJ/STL/IFC4). Tidak ada modul NURBS/SubD, tidak ada tes NURBS/SubD, tidak ada tool/API/UI-nya.
- Hash deterministik 12 hex memakai `sha256Hex`/`stableStringify` pure JS dari `src/core/ids-lite.js` (tanpa `node:crypto`, tanpa clock/`Math.random`); unit panjang milimeter.
- Baseline tes: root **256/256** (122,5 dtk, increment 4 STEP import), `deterministic` **62/62**, `tests/launcher.test.js` 8/8; versi terbaru `v1.43.0-deterministic` (60 aset). Tidak ada dependensi baru; ESM (`"type": "module"`).

## 2. Lingkup yang jujur (batas tegas)

**NURBS/SubD lite** — hanya:
- **Kurva NURBS/B-spline rasional** derajat 1–5, knot vector clamped/terbuka non-decreasing, control points 3D `[x,y,z]` dalam mm, bobot positif (default 1), evaluasi `C(t)` dengan algoritma de Boor homogen (numerik/denominator) → titik `round6`.
- **Surface tensor-product NURBS** derajat 1–5 di U dan V, control net `rows × cols`, bobot positif (default 1), knot vector U/V masing-masing, evaluasi `S(u,v)` dengan de Boor homogen dua arah → titik `round6`.
- **SubD lite Catmull-Clark 1 level** untuk quad mesh tertutup atau terbuka: face point = rata-rata vertex face; edge point interior = rata-rata 2 endpoint + 2 face point; edge point boundary = midpoint; vertex interior = `(F + 2R + (n-3)V) / n`; vertex boundary = `(a + 6V + b) / 8` (a,b tetangga boundary); hasil semua quad, urut deterministik; hanya `levels: 1`.
- Hasil evaluasi disimpan sebagai artifact lokal `project.artifacts["nurbs-lite"]` (array entri `{ id, kind, name, summary, points, mesh? }`) dan bisa diekspor ringkasan/CSV; **tidak** mengubah design graph/takeoff/render, **tidak** menulis file model, **tidak** mengimpor/mengekspor `.3dm`, IGES, atau NURBS STEP.

Keluar dari lingkup (jujur, jangan diklaim): trimming/offset/boolean/fillet NURBS, surface-surface intersection, NURBS solid/brep analitik, SubD level >1/loop subdivision/edge crease, impor/ekspor `.3dm`/IGES/NURBS STEP, viewer 3D/WebGL/GPU, tessellation ke mesh elemen SELM, dan koreksi/sertifikasi geometri CAD.

Wajib tampil di UI + `NURBS_HONESTY_NOTES` (3 poin).

## 3. Spesifikasi core — `src/core/nurbs-lite.js`

### 3.1 Data + default

- `NURBS_DEFAULTS` beku: `{ hashLen: 12, maxDegree: 5, maxControlPoints: 256, maxKnots: 1_024, maxSamples: 64, samples: 16, surfaceSamples: 8, maxFaces: 5_000, maxModels: 100, maxLevels: 1, tolerance: 1e-6, stamp: "1970-01-01T00:00:00" }`.
- `NURBS_HONESTY_NOTES` (3 poin):
  1. "Hanya evaluasi NURBS kurva/surface dasar (B-spline rasional, knot clamped) dan Catmull-Clark 1 level untuk quad mesh — tanpa trimming, boolean, fillet, atau SubD lanjutan";
  2. "Tanpa impor/ekspor .3dm, IGES, atau NURBS STEP; tanpa viewer 3D/GPU — hasil berupa angka ringkasan + CSV";
  3. "Hasil disimpan sebagai artifact lokal (nurbs-lite); tidak mengubah design graph/takeoff/render dan tidak menulis file model".
- Bentuk model:
  - Kurva: `{ kind: "curve", name?: string, degree: number, controlPoints: [[x,y,z], ...], weights?: number[], knots: number[] }`; `weights` default `1` semua; `weights.length === controlPoints.length`; `knots.length === controlPoints.length + degree + 1`; `knots` non-decreasing; domain `[knots[degree], knots[n]]` (`n = controlPoints.length`).
  - Surface: `{ kind: "surface", name?: string, degreeU, degreeV, controlPoints: [[ [x,y,z], ... ] ...] (rows × cols), weights?: rows × cols, knotsU, knotsV }`; `controlPoints.length` = rows (U), tiap baris `cols` (V); `knotsU.length === rows + degreeU + 1`; `knotsV.length === cols + degreeV + 1`; domain `[knotsU[degreeU], knotsU[rows]] × [knotsV[degreeV], knotsV[cols]]`.
  - SubD: `{ kind: "subd", name?: string, vertices: [[x,y,z], ...], faces: [[a,b,c,d], ...] }`; semua face harus quad (4 indeks unik valid `< vertices.length`), `faces.length` 1..`maxFaces`; `levels` hanya 1.
- Semua angka output dibulatkan `round6` (6 desimal, hindari `-0`); urutan titik/vertex/face deterministik (face point urut face, edge point urut edge `(min,max)` yang ditemukan, vertex point urut vertex asli lalu baru).

### 3.2 Fungsi

- `validateNurbsModel(model, opts = {})` → `{ ok, issues[] }`: validasi `kind` (`curve`/`surface`/`subd`), `name` string bila ada, derajat 1..`maxDegree`, jumlah control point 2..`maxControlPoints`, panjang knot & non-decreasing, bobot positif finite & panjang sama, titik finite, `rows`/`cols` surface ≥ 2, face SubD quad + indeks valid + `maxFaces`, `levels` 1.
- `evalCurve(curve, t, opts = {})` → `[x,y,z]` (`round6`): evaluasi NURBS rasional via de Boor homogen (cari span knot, hitung basis Cox–de Boor, jumlahkan `basis_i * w_i * P_i` lalu bagi `sum basis_i * w_i`); di luar domain/`t` bukan angka finite → lempar `Error` pesan jelas (`t out of range`); bobot 1 semua = B-spline biasa.
- `sampleCurve(curve, count = NURBS_DEFAULTS.samples, opts = {})` → array `count` titik `[x,y,z]` inklusif kedua ujung domain, `t_i = u0 + (u1-u0)*i/(count-1)`; `count` 2..`maxSamples`.
- `evalSurface(surface, u, v, opts = {})` → `[x,y,z]` (`round6`): evaluasi tensor-product NURBS rasional — basis U & V Cox–de Boor, jumlahkan `Bu_i * Bv_j * w_ij * P_ij` lalu bagi `sum Bu_i * Bv_j * w_ij`; di luar domain → lempar `Error` (`u/v out of range`).
- `sampleSurface(surface, nu = NURBS_DEFAULTS.surfaceSamples, nv = NURBS_DEFAULTS.surfaceSamples, opts = {})` → grid `nu × nv` titik `[x,y,z]` inklusif ujung domain; `nu`/`nv` 2..`maxSamples`.
- `subdivideQuadMesh(mesh, opts = {})` → `{ vertices, faces }`: Catmull-Clark 1 level aturan §2; edge dideteksi dengan key `min(a,b)+":"+max(a,b)`; boundary edge = edge dengan 1 face; vertex boundary = vertex yang menyentuh boundary edge; interior vertex pakai `n = valence`; output semua quad urut face asli; `levels` selain 1 atau face non-quad → lempar `Error`.
- `evaluateNurbs(model, opts = {})` → `{ ok, kind, name, summary, points, grid?, mesh?, issues }`:
  - sukses: `summary = { ok:true, kind, name, degree?/degreeU?/degreeV?, controlPoints, rows?, cols?, samples?, samplesU?, samplesV?, vertices?, faces?, bounds:[min,max], hash }`; `hash` 12 hex SHA-256 pure JS dari `stableStringify({ kind, name, summary-counts, bounds, points/mesh })` (tanpa timestamp); `points` array `[x,y,z]` (kurva: sampel; surface: flatten row-major grid; subd: vertex hasil); `grid` 2D untuk surface; `mesh = { vertices, faces }` untuk subd;
  - invalid: `{ ok:false, kind: model?.kind || "", name: model?.name || "", summary: { ok:false, kind, name, hash:"0".repeat(hashLen) }, points: [], issues:[...] }` tanpa melempar untuk model invalid (error domain `t`/`u,v` dari API/tool → `ok:false` issue).
- `nurbsSummary(model, opts = {})` → `summary` dari `evaluateNurbs(model, opts)` (termasuk `ok:false`).
- `nurbsToCSV(entries, opts = {})` → header `id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max`; satu baris per entri artifact urut id; `degree` = `degree` (curve) / `degreeU x degreeV` (surface) / `-` (subd); `points` = jumlah titik; `faces` = jumlah face SubD atau kosong; bounds `x|y|z`; quoting aman; `entries` kosong → hanya header.
- `validateNurbsArtifact(entries, opts = {})` → `{ ok, issues[] }`: `entries` array; tiap entri `id` string unik (`nurbs_0001`...), `kind` valid, `summary` cocok hasil `evaluateNurbs` (hash 12 hex + counts + bounds), `points` array titik finite, `mesh` SubD face quad valid, jumlah entri ≤ `maxModels`; array kosong valid.

### 3.3 Plumbing (increment 2–3)

- Runtime (`src/agent/runtime.js`): `nurbsLite()`, `setNurbsLite(entries)`, `clearNurbsLite()` di `project.artifacts["nurbs-lite"]`; `/api/state` hanya ringkasan `nurbsLite: { models, curves, surfaces, subd, hash }` tanpa `points`/`mesh` mentah.
- Tool (`src/agent/tools.js`): `selm.nurbs.eval` `{ model }` atau `{ models: [...] }` → evaluasi + `validateNurbsArtifact` + simpan artifact (append, id `nurbs_0001` dst deterministik; tolak bila > `maxModels`); return `{ ok, entries, summary, validation, defaults, honestyNotes }`; invalid → `{ ok:false, error, issues, summary }`; `selm.nurbs.list` `{ format?: "summary"|"csv" }`; `selm.nurbs.clear`.
- API (`src/web/server.js`): `POST /api/nurbs/eval` body `{ model }`/`{ models }` → 200 `{ ok:true, entries, summary, validation }`, invalid → 400 `{ ok:false, error, issues, summary }`; `GET /api/nurbs` → 200 `{ ok, entries, summary, validation }`; `DELETE /api/nurbs` → 200 `{ ok:true, cleared, summary }`; `GET /api/export/nurbs.csv` → 200 `text/csv; charset=utf-8` attachment `selm-nurbs.csv`; `/api/state` tanpa payload mentah.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-nurbs` di tab Basis tepat setelah `#m5-stepimport` sebelum `#m5-pdfjs` — `#nurbs-model` textarea JSON, `#btn-nurbs-eval`, `#btn-nurbs-clear`, `#nurbs-summary`, `#nurbs-list`, `#link-nurbs-csv` (`/api/export/nurbs.csv`), `#nurbs-honesty` 3 catatan jujur, `#nurbs-meta`; fungsi `loadNurbsCard`, `evalNurbsModel`, `clearNurbs`; init `loadNurbsCard(false)`.

## 4. Tes `tests/nurbs-subd.test.js` (5 tes)

1. Defaults/honesty + validasi model: `NURBS_DEFAULTS` beku, 3 honesty notes, `validateNurbsModel` menolak kind salah/derajat di luar 1–5/knot length salah/knot turun/bobot ≤0 atau panjang beda/titik non-finite/rows-cols <2/face bukan quad/indeks di luar range/`levels` 2/`maxFaces`.
2. Kurva: quadratic Bezier `curve_ref` (`controlPoints [[0,0,0],[5000,0,0],[5000,5000,0]]`, weights `[1,1,1]`, knots `[0,0,0,1,1,1]`) — `evalCurve` t=0/0.25/0.5/0.75/1 → `[0,0,0]`, `[2187.5,312.5,0]`, `[3750,1250,0]`, `[4687.5,2812.5,0]`, `[5000,5000,0]`; `sampleCurve(curve,5)` 5 titik inklusif ujung; kurva rasional quarter arc `arc_ref` (`[[1000,0,0],[1000,1000,0],[0,1000,0]]`, weights `[1, Math.SQRT1_2, 1]`) t=0.5 → `[707.106781,707.106781,0]`; determinisme dua panggilan + proses segar (`spawnSync`) seluruh summary + points identik; `t` di luar domain/NaN → error jelas / `evaluateNurbs` `ok:false`.
3. Surface: quadratic 3×3 control net planar (`x` U `[0,5000,10000]`, `y` V `[0,5000,10000]`, z 0), weights 1, knots `[0,0,0,1,1,1]` U/V — `evalSurface(0.25,0.75)` → `[2500,7500,0]`, `(0.5,0.5)` → `[5000,5000,0]`; `sampleSurface(surface,3,3)` grid 9 titik inklusif ujung, bounds `[0,0,0]`–`[10000,10000,0]`; determinisme dua panggilan + proses segar; `u`/`v` di luar domain → error jelas / `ok:false`; surface dengan bobot rasional (mis. weights `[1,1,1]` vs `[1,2,1]`) mengubah hasil di tengah secara deterministik.
4. SubD Catmull-Clark: unit cube 1000 mm (`8 vertices`, `6 quad faces`) 1 level → **26 vertex / 24 face**, bounds mesh `[0,0,0]`–`[1000,1000,1000]` (vertex sudut asli `[222.222222,222.222222,222.222222]`–`[777.777778,777.777778,777.777778]`), semua face quad valid, hash `2d2409f0e6f6` + determinisme lintas proses; patch terbuka 2 quad berdampingan → 15 vertex / 8 face, edge point boundary = midpoint, vertex boundary ikut aturan `(a+6V+b)/8`; `levels:2`/face non-quad → error; `evaluateNurbs` invalid → `ok:false`.
5. CSV + validasi + wiring: `evaluateNurbs` untuk curve/surface/subd → summary `ok:true` + hash 12 hex + bounds; `nurbsToCSV` header persis `id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max`, quoting nama koma/kutip, baris per entri, header saja untuk array kosong; `validateNurbsArtifact` menangkap hash salah/points invalid/mesh face invalid/duplikat id/melebihi `maxModels`; marker UI `#m5-nurbs`/`#nurbs-model`/`#btn-nurbs-eval`/`#nurbs-list`/`#link-nurbs-csv`/`#nurbs-honesty`; tool `selm.nurbs.eval`/`selm.nurbs.list`/`selm.nurbs.clear`; API `POST/GET/DELETE /api/nurbs` + `/api/export/nurbs.csv`; runtime `project.artifacts["nurbs-lite"]`; HTTP probe 200/400 + `/api/state` ringkasan tanpa points mentah.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 1:** `src/core/nurbs-lite.js` + `tests/nurbs-subd.test.js` 5/5 (root 256 → **261/261**); docs spec §7 bukti; CHANGELOG.
2. **Increment 2:** plumbing tool `selm.nurbs.eval/list/clear`, API `POST/GET/DELETE /api/nurbs` + `GET /api/export/nurbs.csv`, runtime `project.artifacts["nurbs-lite"]`; perluas tes ke-5 jadi wiring; root tetap 261/261.
3. **Increment 3:** UI `#m5-nurbs` di tab Basis + honesty notes + `loadNurbsCard`/`evalNurbsModel`/`clearNurbs`; docs/README/COMPETITORS/matrix sinkron; root tetap 261/261.
4. **Increment 4:** hardening round-trip + docs bukti: determinisme lintas proses seluruh summary (curve/surface/subd), bounds, derajat 1/3, bobot rasional, boundary SubD, batas `maxDegree`/`maxControlPoints`/`maxFaces`/`maxSamples`/`maxModels`, validasi API/tool, spec §7 lengkap; root tetap 261/261.
5. **Increment 5:** bump versi **1.44.0** + `docs/release-notes/v1.44.0.md` + rilis **`v1.44.0-deterministic`** 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (boleh dipecah 5a bump/docs dan 5b rilis).

## 6. Kriteria penerimaan

- [ ] Root `npm test` **261/261** (5 tes baru `tests/nurbs-subd.test.js`) — **lulus 261/261 di increment 1** (129,1 dtk); `deterministic/npm test` 62/62 terakhir 5a, `deterministic/scripts/verify.sh` `VERIFY_OK` terakhir 5a (dijalankan ulang di increment 4/5); cargo 17/17 tidak dijalankan lokal.
- [ ] Angka acuan terukur di §7: kurva Bezier/rational arc, surface 3×3, SubD cube 26/24 + bounds, kasus boundary/limit/invalid — dikunci increment 1 + hardening increment 4.
- [ ] Mode/perilaku lain tidak berubah (STEP/3MF export+import, BCF export/import, model export GLB/OBJ/STL/IFC, PDF, sheet review/audit, design graph/takeoff tidak berubah) — root 261/261 lulus penuh; artifact `nurbs-lite` terpisah dari design graph/takeoff.
- [ ] Bump 1.44.0 + `docs/release-notes/v1.44.0.md` + rilis `v1.44.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sinkron body/pendamping + rilis lama tetap 60 aset.
- [ ] Jujur di UI + docs: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level; tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — 3 honesty notes di kartu `#m5-nurbs`, spec, README, COMPETITORS.

## 7. Angka acuan & bukti implementasi

- Baseline (terukur 2027-01-01, v1.43.0): root **256/256** (122,5 dtk), `deterministic` 62/62, `tests/launcher.test.js` 8/8; belum ada `src/core/nurbs-lite.js` / `tests/nurbs-subd.test.js`.
- Target evaluasi (diukur & dikunci di increment 1):
  - Kurva `curve_ref` quadratic Bezier: t=0.5 → `[3750,1250,0]`, t=0.25 → `[2187.5,312.5,0]`, t=0.75 → `[4687.5,2812.5,0]`, bounds `[0,0,0]`–`[5000,5000,0]`; `sampleCurve(5)` 5 titik.
  - Kurva `arc_ref` rational quarter arc (weights `[1, Math.SQRT1_2, 1]`): t=0.5 → `[707.106781,707.106781,0]`, bounds `[0,0,0]`–`[1000,1000,0]`.
  - Surface quadratic 3×3 planar: `evalSurface(0.25,0.75)` → `[2500,7500,0]`, `(0.5,0.5)` → `[5000,5000,0]`, bounds `[0,0,0]`–`[10000,10000,0]`.
  - SubD cube 1000 mm 1 level: **26 vertex / 24 face**, bounds mesh `[0,0,0]`–`[1000,1000,1000]` (vertex sudut asli `[222.222222,222.222222,222.222222]`–`[777.777778,777.777778,777.777778]`), hash **`2d2409f0e6f6`**; patch terbuka 2 quad → **15 vertex / 8 face**, bounds `[0,0,0]`–`[2000,1000,0]`, hash **`e73adc712b40`**.
  - `summary.hash` 12 hex dikunci: `curve_ref` 5 sampel **`cd9333d934d5`**; `arc_ref` default 16 sampel **`441f68242a9f`**; `surf_ref` 3×3 **`cdf6e4492198`**; `cube` **`2d2409f0e6f6`**; `patch` **`e73adc712b40`**.
- **Increment 1 — core + 5 tes (selesai 2027-01-01)**: `src/core/nurbs-lite.js` (ekspor `NURBS_DEFAULTS` beku, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` de Boor homogen, `sampleCurve`, `evalSurface` tensor-product rasional, `sampleSurface`, `subdivideQuadMesh` Catmull-Clark 1 level, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`; hash 12 hex pure JS via `sha256Hex`/`stableStringify`, `round6`). `tests/nurbs-subd.test.js` **5/5 pass** (2,4 dtk): (1) defaults/honesty + validasi model (kind/derajat/knot/bobot/titik/surface/subd/limit), (2) kurva Bezier t=0/0.25/0.5/0.75/1, sampling 5 titik, rational arc t=0.5 `707.106781`, determinisme lintas proses (`spawnSync`) seluruh summary+points, `t` di luar domain/NaN error, (3) surface 3×3 `(0.25,0.75)` `[2500,7500,0]`, grid 9 titik, bobot rasional mengubah hasil, determinisme lintas proses, domain error, (4) SubD cube 26/24 bounds mesh 0–1000 vertex sudut 222.222222–777.777778 hash `2d2409f0e6f6`, patch terbuka 15/8 hash `e73adc712b40`, boundary midpoint `[500,0,0]` + vertex boundary `[125,125,0]`, `levels:2`/non-quad/limit error, (5) CSV header persis + quoting + header saja, `validateNurbsArtifact` menangkap duplikat/hash/bounds/points/mesh/maxModels, limit `maxDegree`/`maxControlPoints`/`maxKnots`/`maxSamples`/`maxFaces`. Root `npm test` **261/261 pass** (129,1 dtk). Catatan koreksi spec: bounds seluruh mesh cube tetap `[0,0,0]`–`[1000,1000,1000]` karena face point/edge point berada di permukaan kubus (vertex sudut asli saja yang 222.222222–777.777778). Belum ada: plumbing tool/API/CSV/runtime (increment 2), UI `#m5-nurbs` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5).

- **Verifikasi reviewer HOME-6 (PR #121 merge cf10877, spec NURBS/SubD lite target v1.44.0)**: dicek di worktree terpisah — diff 5 file +126/−7 (`docs/nurbs-subd-lite.md` 95 baris baru, `docs/COMPETITORS.md` +5/−5, `docs/roadmap.md` +14/−2, CHANGELOG); baseline cocok — root **256/256** (55 file tes, 256 `test()`), deterministic 62/62, launcher 8/8, rilis terbaru `v1.43.0-deterministic` 60 aset, `src/core/nurbs-lite.js`/`tests/nurbs-subd.test.js` belum ada, `ids-lite.js` mengekspor `sha256Hex`/`stableStringify`, `step-3mf.js`/`step-import.js`/`model-export.js` ada; angka acuan dihitung ulang independen — Bezier t=0.25/0.5/0.75 → `[2187.5,312.5,0]`/`[3750,1250,0]`/`[4687.5,2812.5,0]`, rational arc t=0.5 → `[707.106781,707.106781,0]` bounds `[0,0,0]`–`[1000,1000,0]`, surface planar 3×3 `(0.25,0.75) → [2500,7500,0]`, SubD cube 1000 mm 1 level 26 vertex/24 face bounds `[222.222222,…]`–`[777.777778,…]`, patch 2 quad → 15 vertex/8 face — semua cocok; COMPETITORS/roadmap menyebut spec siap target 1.44.0 + section `Sedang dikerjakan (1.44.0-dev)` + 5 increment. Tidak ada temuan.`
