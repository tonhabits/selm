# MEP / Services Geometry — Spesifikasi & Bukti

Status: **spesifikasi siap implementasi** (gap #1 dan #23 di [`replace-all-matrix.md`](replace-all-matrix.md) bagian 10; video 1/7 "X-ray services" + package MEP).
Pemilik implementasi: SELM-3. Disusun reviewer (SELM-2) dari kode aktual `main` `976ef05`.

## 1. Kondisi saat ini (terukur)

- `packageIdForElement` (`src/core/nrm1.js:39-45`) sudah memetakan `type: "mep"` via layer: `M-ELEC` → `electrical`, `M-PLUMB` → `publichealth`, `M-HVAC` → `hvac`, `M-FIRE` → `fire`, fallback `electrical`; `lift`/`carstacker` belum dipetakan dari MEP.
- UI 5D Model: toggle Services (`#m5-services`) cek `el.type === "mep" || layer.startsWith("M-")`; bila kosong → toast "No MEP/services elements in this model (gap)".
- `src/core/parametric.js`: belum ada generator MEP; `createDesign` layers belum punya `M-*`.
- `src/core/takeoff.js`: belum ada hitungan MEP (`mep*`); `verify.js` belum punya aturan MEP.
- `DEFAULT_RATES`/`DEFAULT_MATERIALS`: belum ada material MEP khusus (pakai material existing agar jumlah rate tidak berubah).

## 2. Spesifikasi implementasi (untuk SELM-3)

### 2.1 Modul `src/core/mep.js`

Ekspor:

- `mepLayers`: `{ "M-HVAC": "#66bb6a", "M-PLUMB": "#26c6da", "M-ELEC": "#ffca28", "M-FIRE": "#ef5350", "M-LIFT": "#ab47bc" }` — ditambahkan ke `design.layers` saat tool MEP dipakai (atau di `createDesign`; jangan hapus layer existing).
- `ductRun({ path, width = 400, height = 300, layer = "M-HVAC", material = "steel", name })`: path `[[x,y,z], ...]` (mm) → solids prisma kotak per segmen (pakai `orientedBox`/`box`/`prism` existing; segmen sumbu X/Y/Z dan diagonal via `orientedBox`), `type: "mep"`, `params: { kind: "duct", path, width, height }`.
- `pipeRun({ path, diameter = 100, layer = "M-PLUMB", material = "steel", name })`: cylinder per segmen (segments 12), `params: { kind: "pipe", path, diameter }`.
- `conduitRun({ path, diameter = 25, layer = "M-ELEC", material = "steel", name })`: sama dengan pipe, diameter kecil, `params: { kind: "conduit", ... }`.
- `autoMepLayout(design, { spacing = 600 } = {})`: deterministik dari bounding box desain (`solidsBounds`/design bounds):
  - HVAC: 1 duct utama sepanjang X di tengah Y, z = `maxZ - 350` (di bawah plafon), lebar 400 tinggi 300, layer `M-HVAC`.
  - Plumbing: 1 pipe sepanjang Y di tengah X, z = `maxZ - 500`, diameter 100, layer `M-PLUMB`.
  - Electrical: 1 conduit sepanjang X di `minY + 600`, z = `minZ + 2400`, diameter 25, layer `M-ELEC`.
  - Fire: 1 pipe sepanjang X di tengah Y + offset 600, z = `maxZ - 300`, diameter 80, layer `M-FIRE`.
  - Bila desain kosong → kembalikan array kosong tanpa error.
  - Semua koordinat dibulatkan (round 1 mm) dan urutan deterministik.

### 2.2 Tool & runtime (`src/agent/tools.js`)

- `selm.mep.add` (args `{ kind: "duct"|"pipe"|"conduit", path, width?, height?, diameter?, layer?, material?, name? }`) → validasi `kind` dan `path` (≥2 titik, angka finite), bangun elemen, `addElement`, pastikan layer `M-*` ada, `rebuildSchedule()`, `verifyDesign()`; kembalikan `{ ok, element, report }`.
- `selm.mep.auto` (args `{ spacing? }`) → `autoMepLayout(design)`, tambahkan semua elemen, rebuild schedule + verify; kembalikan `{ ok, elements: [...ids], count, report }`.
- `packageIdForElement` di `src/core/nrm1.js`: tambah `if (layer === "M-LIFT") return "lift";` (sebelum fallback `electrical`).

### 2.3 Takeoff, schedule, cost, verify

- `src/core/takeoff.js`: tambah field `mepCount`, `mepM3`, `mepByKind: { duct, pipe, conduit }` (count + volumeM3); `type: "mep"` dihitung di `byType` seperti biasa; `elementCost` sudah menghitung volume × rate material (`steel`), jadi biaya otomatis > 0.
- `schedule.js`: `phaseForElement` untuk `type: "mep"` → `"fitout"` (atau `el.phase` bila diisi); pastikan `elementCost` tidak mengembalikan 0 untuk mep.
- `verify.js`: elemen `mep` tidak boleh memicu flag error; tambah flag `warn` "MEP outside building bounds" bila titik path di luar bbox desain + margin 1000 mm (opsional, non-blocking).
- 3D/DXF: solid MEP sudah didukung karena memakai `solids[]`; DXF 3DFACE ikut.

### 2.4 Test (`tests/mep.test.js`)

1. Unit: `ductRun` path 2 titik → 1 solid, volume ≈ `length * width * height`; `pipeRun` diameter 100 panjang 4000 → volume ≈ π·50²·4000 (toleransi 5% untuk prisma 12 sisi); `conduitRun` volume < pipeRun.
2. Unit: `autoMepLayout(demo design)` → 4 elemen (1 HVAC, 1 PLUMB, 1 ELEC, 1 FIRE), semua dalam bbox + margin, deterministik (2 panggilan identik).
3. Takeoff/schedule: setelah `selm.mep.auto` → `mepCount` = 4, `mepByKind` lengkap, `totalCost` naik, `schedule.elements` memuat 4 elemen `type: "mep"`, `verifyDesign` ok.
4. Package/NRM1: elemen `M-HVAC` → package `hvac`, `M-PLUMB` → `publichealth`, `M-ELEC` → `electrical`, `M-FIRE` → `fire`, `M-LIFT` → `lift`; NRM1 group 5 (Services) > 0; `sum(rows 0–8) = baseCost` tetap.
5. Web: `POST /api/tool` `selm.mep.auto` (atau `selm.mep.add`) → `/api/state` memuat elemen mep + `summary.solids` bertambah; `/api/nrm1` group 5 > 0; `/api/design` layers memuat `M-HVAC` dll.
6. Regresi: root `npm test` 64/64 + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 3. Kriteria penerimaan (verifikasi reviewer)

- [ ] Test lulus semua (64 + test baru), deterministic 56/56, cargo 17/17.
- [ ] `selm.mep.auto` → 4 elemen MEP; `GET /api/nrm1` group 5 > 0; package MEP (hvac/publichealth/electrical/fire) tidak lagi 0 di cost plan.
- [ ] Toggle Services di 5D Model tidak lagi menampilkan toast "No MEP/services elements" setelah `selm.mep.auto` (elemen `type: "mep"` ada di design).
- [ ] `verifyDesign` ok; tidak ada perubahan perilaku default sebelum tool MEP dipanggil.
- [ ] `docs/replace-all-matrix.md` baris #1/#23 + tabel fitur 5D + matriks video 1/7 diperbarui dengan bukti terukur.
