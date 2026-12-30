# Gap P1 kecil — elementId deterministik (hash IFC / DWG / SKP portabel lintas proses)

Status: **diimplementasikan 1.29.1** (spec ditulis reviewer HOME-6, 2026-12-30 12:0x UTC; implementasi `src/core/design-graph.js` + normalisasi export DWG/SKP + `tests/element-id.test.js` + rilis v1.29.1-deterministic).
Gap: catatan kejujuran terbuka di `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` §6 dan `docs/skp-import.md` §6 —
hash/byte hasil ekspor **tidak portabel lintas proses** karena id elemen memuat cap waktu.
Baseline root: **172/172**; target setelah implementasi: **176/176** (4 tes baru `tests/element-id.test.js`).

## 1. Kenapa gap ini nyata (terukur, 2026-12-30)

`src/core/design-graph.js` membuat id dengan cap waktu:

```js
let seq = 0;
function nextId(prefix = "el") {
  seq++;
  return `${prefix}_${Date.now().toString(36)}_${seq.toString(36)}`;
}
```

`selm.house.layout` memanggil `addElements` → setiap elemen dapat id `type_<waktu>_<n>`. Dua proses baru dengan
argumen identik menghasilkan id, ukuran byte, dan hash berbeda — diukur reviewer tepat setelah PR #46:

| Probe (2 proses segar, `selm.house.layout {w:10000,d:8000,bedrooms:2}`) | Proses A | Proses B |
| --- | --- | --- |
| `design.id` | `dsg_mya38fcl_1` | `dsg_mya38hii_1` |
| 3 id elemen pertama | `wall_mya38fct_2`, `_3`, `_4` | `wall_mya38hir_2`, `_3`, `_4` |
| hash IFC (`bimToIFC`, `psets:true`) | `6b1c2ac9cd62` | `35753304f6d7` |
| hash DWG (`dwgFromDesign`) | `7362654dafff` | `ffc4ea36fa9c` |
| hash SKP (`skpFromDesign`) | `c04149d5db12` | `4a3ea266a63e` |
| panjang byte DWG / SKP | 23.577 / 38.624 B | 23.545 / 38.631 B |

Jumlah elemen/solid/vertex/face/bounds **tetap identik** (27 elemen, 42 solid, 336 v, 262 f, 504 tri,
10150×8150×2950 mm) — yang berubah hanya teks id yang ikut tertanam di berkas, sehingga `ifcGuid`
di `docs/bim-ifc-native.md` (§8) dan "hash terkunci" di `docs/dwg-native.md` / `docs/skp-import.md`
tidak bisa dipakai sebagai pembanding antar mesin/CI. Itu satu-satunya klaim yang masih perlu dilunakkan
di docs 1.28.0/1.29.0.

## 2. Ruang lingkup

| Bagian | Isi |
| --- | --- |
| `src/core/design-graph.js` | `nextId(prefix, design)` deterministik: `el` → `<prefix>_0001`, `<prefix>_0002`, … ; `createDesign` memakai `dsg_0001` |
| `addElement(design, element)` | id dari pemanggil dihormati; kalau kosong → id urut deterministik; **anti-tabrakan**: lewati nomor yang sudah dipakai (`while (design.elements.some(e => e.id === id)) n++`) |
| `createDesign()` | id design deterministik (`dsg_0001`) — bukan cap waktu |
| `design.meta.createdAt/updatedAt` | **tidak diubah** (tetap ISO waktu nyata; tidak ikut di hash ekspor IFC/DWG/SKP — sudah dicek: ketiga ekspor tidak menulis `meta`) |
| `idsFromDesign(design)` | helper opsional untuk tes: `design.elements.map(e => e.id)`; tidak wajib kalau tes bisa membaca langsung |

Keluar dari lingkup (jujur, jangan diklaim): stabilitas id **antar design berbeda** (design berbeda boleh memakai
nomor sama), id yang bisa digabung antar model (tidak ada GUID global), migrasi id design lama di `data/` (design
tersimpan tetap memakai id lamanya; nomor urut baru dihitung dari id yang sudah ada supaya tidak tabrakan).

## 3. Angka acuan (harus terkunci setelah implementasi)

- Demo house root 10000×8000 bedrooms 2: id elemen `wall_0001`, `wall_0002`, … `wall_0017`, `floor_0018`… (urutan
  pembuatan dipertahankan `makeHouseLayout`), `design.id` = `dsg_0001`.
- Dua proses segar → **hash IFC, DWG, SKP, dan `bytesLength` identik** (bukan hanya counts/bounds).
- Dua pemanggilan `selm.house.layout` pada design yang sama → id berbeda (nomor lanjut), tidak ada tabrakan.

## 4. Spesifikasi implementasi

### 4.1 `src/core/design-graph.js`

```js
const pad = (n) => String(n).padStart(4, "0");
function nextId(design, prefix = "el") {
  let n = 1;
  const used = new Set((design?.elements || []).map((e) => e.id));
  while (used.has(`${prefix}_${pad(n)}`)) n++;
  return `${prefix}_${pad(n)}`;
}
export function addElement(design, element) {
  const el = { id: element.id || nextId(design, element.type || "el"), ...element };
  ...
}
export function createDesign(...) { // id: "dsg_0001"
```

- Hapus `let seq = 0` global dan `Date.now().toString(36)` dari jalur id.
- `clearDesign` tidak perlu reset nomor (nomor dihitung dari elemen yang ada → mulai lagi dari 0001 setelah kosong).
- `loadDesign`/persistensi tidak berubah.

### 4.2 Test `tests/element-id.test.js` (4 tes)

1. `createDesign().id === "dsg_0001"`; `addElement` pada design kosong → `wall_0001`, elemen kedua `wall_0002`.
2. id eksplisit dari pemanggil dihormati; menambah elemen setelah design dimuat dengan `wall_0001` yang sudah ada → `wall_0002` (anti-tabrakan).
3. dua runtime baru dengan `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `design.elements.map(e => e.id)` identik, 27 elemen.
4. ekspor ulang (`bimToIFC` dengan `psets:true`, `dwgFromDesign`, `skpFromDesign`) pada dua runtime baru → `hash` + `bytesLength` identik (bukan hanya counts/bounds).

### 4.3 Docs yang harus diubah saat implementasi

- `docs/bim-ifc-native.md` §8: catatan "hash tidak portabel lintas proses" → hash **stabil** lintas proses/mesin; ganti angka contoh dengan hasil ukur baru.
- `docs/dwg-native.md` §6 + `docs/skp-import.md` §6: catatan variasi byte antar panggilan → perjelas **byte stabil** untuk design yang sama; tambahkan angka baru.
- `docs/replace-all-matrix.md` + `docs/reference-parity.md`: root **172 → 176/176**; `CHANGELOG.md` root + `deterministic/CHANGELOG.md`; baris paritas baru di tabel gap.
- Versi: patch **1.29.1** + rilis `v1.29.1-deterministic` (**60 aset + 4 `.sha256` + smoke test arsip**, mengikuti pola v1.29.0) — sesuai aturan rilis resmi 30 Des 14:01 WIB: perbaikan rilis resmi wajib ikut terbit di artefak release (versi baru/aset release + `.sha256` + smoke test arsip), bukan hanya di `main`.

## 5. Kriteria penerimaan

- Root `npm test` **176/176** (4 tes `tests/element-id.test.js` baru), `deterministic/npm test` 56/56, `cargo test --workspace --offline` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- Hash IFC/DWG/SKP + `bytesLength` demo house sama di dua proses segar (dibuktikan tes, bukan klaim).
- Tidak ada regresi pada tes yang sudah ada (tidak ada tes yang mengunci pola id lama `type_<waktu>_<n>` — sudah dicek reviewer: `grep -rn "el_\\|dsg_" tests/*.js` kosong).
- Tidak ada perubahan perilaku UI/API: `id` tetap string unik per design; `/api/element/update`, `evmOverrides`, `sheet-review` tetap memakai key id.

## 6. Catatan jujur

- Ini perbaikan kecil dan murni determinisme; **tidak** menambah fitur baru dan tidak mengubah angka KPI/cost/NRM1.
- Id yang stabil membuat hash bisa dikunci di docs — tapi tetap bukan jaminan kompatibilitas dengan aplikasi CAD lain (lihat catatan jujur di masing-masing doc).
- Kalau implementasi memilih skema lain (mis. id berbasis hash konten), syarat tetap: unik per design, tidak memakai waktu/acak, dan 4 tes di §4.2 tetap harus lulus setelah disesuaikan.

## 7. Handoff

Antrean builder (HOME-5 / selm-su(2)): implementasi spec ini setelah pekerjaan lain di antrean selesai (prioritas rendah,
kecil, satu turn). Reviewer HOME-6 akan memverifikasi di commit main: root 176/176, hash IFC/DWG/SKP sama di dua proses segar.


## 8. Implementasi dan bukti (1.29.1, 2026-12-30)

- **`src/core/design-graph.js`**: `seq` global dan `Date.now().toString(36)` dihapus; `nextId(design, prefix)` memindai suffix numerik `_\d+$` semua id yang ada untuk mencari nomor terkecil yang belum dipakai (global lintas prefix, sehingga demo house `wall_0001`..`wall_0017`, `floor_0018`..`floor_0022`, `label_0023`..`label_0027` sesuai §3), lalu `addElement` memakai `element.id || nextId(design, element.type || "el")`; `createDesign().id = "dsg_0001"`; `meta.createdAt/updatedAt` tetap ISO waktu nyata.
  *Catatan implementasi*: §4.1 memakai skema per-prefix; implementasi memilih nomor global lintas prefix agar angka acuan §3 (`floor_0018`) cocok. §6 mengizinkan skema lain selama unik, non-waktu/non-acak, dan 4 tes lulus. Panggilan `selm.house.layout` kedua pada design yang sama melanjutkan ke `wall_0028` (54 id unik).
- **Determinisme export**: selain id, dua sumber variasi ditutup: (a) `deterministic/src/recovery/autocad/dwg.js` menetapkan `createDateTime/updateDateTime/universalCreateDateTime/universalUpdateDateTime`, `fingerPrintGuid`, `versionGuid`, dan tanggal `summaryInfo` ke konstanta; `deterministic/src/recovery/autocad/document.js` menghapus `meta.createdAt/updatedAt` dari JSON `SELM-META` yang ditanam di DWG (nama design tetap ikut sehingga design berbeda tetap berbeda byte); (b) `deterministic/src/recovery/sketchup/skp.js` memanggil `createVff` dengan `guidSeed`, `saveTime`, `definitionTime`, `modelGuid` tetap.
- **Tes**: `tests/element-id.test.js` 4/4 — `createDesign`/`addElement` (`dsg_0001`, `wall_0001`, `wall_0002`, `floor_0003`); id eksplisit + anti-tabrakan; dua runtime baru house layout → 27 id identik (`wall_0001`..`wall_0017`, `floor_0018`..`label_0027`) + panggilan kedua 54 id unik (`wall_0028`); dua runtime baru dengan design sama (nama `Element ID Export`) → IFC/DWG/SKP `hash` + `bytesLength` identik.
- **Probe dua proses Node segar** (design `Element ID Export`, `selm.house.layout {w:10000,d:8000,bedrooms:2}`): IFC `bimToIFC({psets:true})` hash **`8d4336cb6d06`**, teks **72.205 B**; round-trip IFC hash **`695a3a34588e`**; DWG `dwgFromDesign` hash **`6f604033271e`**, **23.545 B**; SKP `skpFromDesign` hash **`95ede8eda1cf`**, **38.612 B**, header `fffeff0e53006b00` — identik di kedua proses.
- **Verifikasi**: root `npm test` **176/176**; deterministic `npm test` **56/56**; `deterministic/scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.1`, `EVIDENCE_OK version=1.29.1 renders=10 gui=22 dwg=31/37`); rilis `v1.29.1-deterministic` (60 aset, 4 `.sha256`, smoke arsip).
- **Catatan jujur**: stabilitas byte/hash berlaku untuk design yang sama (termasuk nama design; DWG menanam nama di judul/`SELM-META`); bukan GUID global yang bisa digabung antar model, dan bukan jaminan kompatibilitas format dengan aplikasi CAD lain di luar subset engine.
