# Spec gap P1 — DWG/DXF import → wall/room recognition lite (polyline → wall centerline + loop ruang, local-first deterministik)

Status: **spec selesai (increment 0), implementasi increment 1–5 belum** — target rilis **v1.45.0**, root baseline **261/261** → target **266/266** (5 tes baru `tests/plan-recognition.test.js`).
Asal gap: [`roadmap.md`](roadmap.md) baris `DWG/DXF import → wall/room recognition (polyline → wall centerline)` dan [`COMPETITORS.md`](COMPETITORS.md) — gap AutoCAD/BricsCAD/Allplan/FreeCAD: SELM sudah punya DWG native (`src/core/dwg-native.js`, format DWG-like sendiri) dan DXF export/import geometri mentah (`src/core/dxf.js`: `designToDXF`, `parseDXF`, `designFromDXF` → polyline/label), tetapi **belum** mengenali dinding (centerline + tebal) dan ruang (loop tertutup) dari DXF denah. Spec ini menambahkan **recognition lite deterministik** murni JS tanpa dependensi. **Bukan** parser DWG biner Autodesk, bukan pengenalan lengkap: tanpa ARC/CIRCLE/SPLINE/BLOCK/INSERT, tanpa OCR teks/nama ruang, tanpa lubang/ruang bersarang, tanpa dinding lengkung, dan tidak mengubah design graph/takeoff/render.

## 1. Kondisi saat ini (terukur di `main` 2027-01-01, v1.44.0-deterministic)

- `src/core/dxf.js`: `designToDXF` (ASCII DXF R12, AC1009), `parseDXF` (SECTION/ENDSEC/EOF, LAYER, LINE, LWPOLYLINE, POLYLINE/VERTEX/SEQEND, TEXT; simpan `layers` + `entities` dengan `data` kode grup), `designFromDXF` (LINE/LWPOLYLINE/POLYLINE → elemen `polyline`, TEXT → `label`; **tanpa** filter layer dinding/ruang, tanpa centerline, tanpa tebal, tanpa ruang). `src/core/dwg-native.js` adalah format DWG-like internal SELM (`dwgFromDesign`/`designFromDwg`), **bukan** pembaca DWG biner Autodesk.
- Belum ada modul `src/core/plan-recognition.js`, belum ada `tests/plan-recognition.test.js`, belum ada tool/API/UI recognition.
- Hash deterministik 12 hex memakai `sha256Hex`/`stableStringify` pure JS dari `src/core/ids-lite.js` (tanpa `node:crypto`, tanpa clock/`Math.random`); unit panjang milimeter; ESM (`"type": "module"`), tanpa dependensi baru.
- Baseline tes: root **261/261** (139,7 dtk, increment 4 NURBS/SubD lite), `deterministic` **62/62**, `tests/launcher.test.js` 8/8; rilis terbaru `v1.44.0-deterministic` (60 aset).

## 2. Lingkup yang jujur (batas tegas)

**Wall/room recognition lite** — hanya:
- **Input DXF ASCII** (string/`Buffer` UTF-8) berisi `LINE`, `LWPOLYLINE`, `POLYLINE` (dengan `VERTEX`) pada layer dinding; layer ruang eksplisit `LWPOLYLINE`/`POLYLINE` tertutup pada layer ruang. Parsing memakai `parseDXF` yang sudah ada (tanpa dependensi baru).
- **Filter layer**: prefix case-insensitive `A-WALL`, `WALL`, `W-`, `S-WALL`, `ARCH-WALL` untuk dinding; `A-ROOM`, `ROOM`, `SPACE`, `A-SPACE` untuk ruang; layer lain diabaikan (tetap dihitung di `entities`).
- **Dinding centerline**: segmen LINE/polyline layer dinding dipotong per segmen; dua segmen sejajar (selisih sudut ≤ 2°, jarak tegak lurus 50..`maxThickness` mm, overlap proyeksi ≥ 50% panjang segmen pendek) dipasangkan menjadi **satu** wall centerline di tengah kedua garis dengan `thickness` = jarak; segmen tak berpasangan menjadi centerline dengan `defaultThickness` (150 mm). Ujung segmen di-snap ke grid `snapTolerance` (default 1 mm) sebelum dipasangkan; segmen < `minWallLength` (100 mm) dibuang. Pairing greedy urut input (segmen pertama yang belum dipasangkan mengambil pasangan valid pertama urut input); wall diurutkan deterministik berdasarkan `(minX, minY, maxX, maxY, thickness, layer)`.
- **Ruang**: (a) polyline tertutup (`70 & 1` atau titik pertama == titik terakhir setelah snap) pada layer ruang → poligon ruang langsung; (b) loop tertutup dari graf centerline dinding (node = ujung tersnap, edge = wall; half-edge traversal deterministik memilih tetangga berikutnya searah jarum jam; face interior CCW, outer face dan face dengan luas < `minRoomAreaM2` (1 m²) dibuang); duplikat poligon (kunci titik ternormalisasi) dibuang. Ruang diurutkan deterministik berdasarkan `(areaM2 desc, minX, minY)`. **Tanpa** lubang/nested room, tanpa dinding lengkung, tanpa penggabungan ruang dari polyline terbuka.
- **Output**: wall `{ id: "wall_0001", layer, start:[x,y], end:[x,y], length: round6, thickness: round6, source: "pair"|"single", bounds:[minx,miny,maxx,maxy] }`; room `{ id: "room_0001", layer, points:[[x,y],...], areaM2: round6, perimeter: round6, bounds:[minx,miny,maxx,maxy], source: "loop"|"polyline" }`; summary `{ ok, walls, rooms, entities, wallEntities, roomEntities, bounds:[minx,miny,maxx,maxy], areaM2, truncated, hash }`, hash 12 hex SHA-256 pure JS dari `stableStringify({ walls, rooms })`.
- Hasil disimpan sebagai artifact lokal `project.artifacts["plan-recognition"]` (satu artifact terakhir, bukan daftar model) dan bisa diekspor ringkasan/CSV; **tidak** mengubah design graph/takeoff/render, **tidak** menulis balik DXF/DWG, **tidak** membuat elemen `wall`/`room` SELM otomatis.

Keluar dari lingkup (jujur, jangan diklaim): DWG biner Autodesk (butuh konversi ke DXF dulu), ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT/hatch/dimensi, OCR teks/nama ruang, ruang berlubang atau bersarang, dinding lengkung/miring 3D, wall opening (pintu/jendela) recognition, layer standar AIA penuh, dan konversi otomatis ke design graph/takeoff.

Wajib tampil di UI + `PLAN_RECOGNITION_HONESTY_NOTES` (3 poin):
1. "Hanya membaca DXF ASCII (LINE/LWPOLYLINE/POLYLINE) pada layer dinding/ruang — tanpa ARC/CIRCLE/BLOCK/INSERT, tanpa DWG biner langsung, tanpa OCR teks";
2. "Ruang hanya dari loop tertutup centerline dinding (tanpa lubang/ruang bersarang, tanpa dinding lengkung) atau polyline ruang tertutup; denah terbuka = 0 ruang";
3. "Hasil disimpan sebagai artifact lokal (plan-recognition); tidak mengubah design graph/takeoff/render dan tidak menulis balik DXF/DWG".

## 3. Spesifikasi core — `src/core/plan-recognition.js`

### 3.1 Data + default

- `PLAN_RECOGNITION_DEFAULTS` beku: `{ hashLen: 12, maxEntities: 5_000, maxWalls: 500, maxRooms: 200, maxPoints: 20_000, snapTolerance: 1, minWallLength: 100, defaultThickness: 150, maxThickness: 600, minRoomAreaM2: 1, parallelAngleDeg: 2, minOverlapRatio: 0.5, wallLayerPrefixes: ["A-WALL","WALL","W-","S-WALL","ARCH-WALL"], roomLayerPrefixes: ["A-ROOM","ROOM","SPACE","A-SPACE"], stamp: "1970-01-01T00:00:00" }`.
- `PLAN_RECOGNITION_HONESTY_NOTES` (3 poin) seperti §2.
- Helper internal: `round6` (6 desimal, hindari `-0`), `snapPoint(p, tol)`, `isWallLayer(layer, opts)`, `isRoomLayer(layer, opts)`, `segmentLength`, `lineDistance`/`pointLineDistance`, `polygonArea` (shoelace, mm²), `polygonPerimeter`, `polygonBounds`, `normalizePolygonKey`.

### 3.2 Fungsi

- `recognizePlan(input, opts = {})` → `{ ok, walls, rooms, summary, issues }`:
  - input string atau `{ text }`/`{ bytesBase64 }`; decode UTF-8; batas `maxEntities` (entitas DXF dihitung dari `parseDXF`; jika > `maxEntities` → `ok:false` issue `too many entities` atau `truncated`? **keputusan spec**: tolak keras `ok:false` `too many entities` agar deterministik); DXF tanpa `SECTION`/`EOF`/entitas → `ok:false` issue `not a DXF`; DXF valid tanpa entitas layer dinding/ruang → `ok:true` walls 0 rooms 0 hash tetap;
  - ekstraksi segmen dinding + pairing + wall list (urut deterministik); bila jumlah wall > `maxWalls` → potong ke `maxWalls` dan `truncated:true` (atau tolak? **keputusan spec**: potong + `truncated:true`, validasi artifact tetap ok; tool/API melaporkan `truncated`); bila titik total > `maxPoints` → `ok:false` issue `too many points`;
  - ekstraksi ruang (loop + polyline eksplisit); bila jumlah ruang > `maxRooms` → potong ke `maxRooms` + `truncated:true`;
  - summary `{ ok, walls, rooms, entities, wallEntities, roomEntities, bounds:[minx,miny,maxx,maxy], areaM2, truncated, hash }`; `hash` 12 hex SHA-256 pure JS dari `stableStringify({ walls, rooms })`; `bounds` union bounds wall+room, atau `[0,0,0,0]` bila kosong; `areaM2` = jumlah `areaM2` ruang (round6);
  - invalid: `{ ok:false, walls:[], rooms:[], summary:{ ok:false, walls:0, rooms:0, entities:0, wallEntities:0, roomEntities:0, bounds:[0,0,0,0], areaM2:0, truncated:false, hash:"000000000000" }, issues:[pesan] }` tanpa melempar.
- `recognitionSummary(artifact, opts = {})` → `summary` (dari artifact tersimpan; hitung ulang hash dari `walls`/`rooms`).
- `recognitionToCSV(artifact, opts = {})` → header `kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max`; baris wall lalu room urut id; wall: `points` 2, `length_mm`, `thickness_mm`, `area_m2`/`perimeter_mm` kosong; room: `points` jumlah vertex, `length_mm`/`thickness_mm` kosong, `area_m2`, `perimeter_mm`; bounds `x|y`; quoting aman (koma/kutip); artifact kosong → hanya header.
- `validateRecognitionArtifact(artifact, opts = {})` → `{ ok, issues[] }`: `walls`/`rooms` array; id wall `wall_0001` dst unik & berurutan, id room `room_0001` dst unik & berurutan; titik finite; wall `length`/`thickness` > 0, `thickness` ≤ `maxThickness` (pair) atau `defaultThickness` (single); room `points` ≥ 3, `areaM2` > 0; `summary` cocok hitung ulang (`walls`/`rooms`/`areaM2`/`bounds`/`hash` 12 hex); jumlah wall ≤ `maxWalls`, room ≤ `maxRooms`.
- `planRecognitionToDesign` **tidak ada** (di luar lingkup — tidak membuat elemen SELM).

### 3.3 Plumbing (increment 2–3)

- Runtime (`src/agent/runtime.js`): `planRecognition()`, `setPlanRecognition(artifact)`, `clearPlanRecognition()` di `project.artifacts["plan-recognition"]`; `/api/state` hanya ringkasan `planRecognition: { walls, rooms, areaM2, hash }` tanpa `walls`/`rooms` mentah.
- Tool (`src/agent/tools.js`): `selm.plan.recognize` (`text? | bytesBase64?`, `format: "summary"|"csv"`, opsional limit `maxEntities`/`maxWalls`/`maxRooms`/`snapTolerance`/`minWallLength`/`defaultThickness`/`maxThickness`/`minRoomAreaM2`; validasi artifact lalu simpan), `selm.plan.recognition` (`format: "summary"|"csv"`), `selm.plan.recognition.clear`.
- API (`src/web/server.js`): `POST /api/plan/recognize` body `{ text }`/`{ bytesBase64 }` → 200 `{ ok:true, summary, walls, rooms, validation }`, invalid → 400 `{ ok:false, error, issues, summary }`; `GET /api/plan/recognition` → 200 `{ ok, artifact, summary, validation }`; `DELETE /api/plan/recognition` → 200 `{ ok:true, cleared, summary }`; `GET /api/export/plan-recognition.csv` → 200 `text/csv; charset=utf-8` attachment `selm-plan-recognition.csv`; body limit 8 MB (DXF denah bisa besar).
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-planrecognize` di tab Basis tepat setelah `#m5-nurbs` sebelum `#m5-pdfjs` — `#planrec-file` (`accept=".dxf,text/plain"`), `#planrec-text` textarea tempel DXF, `#btn-planrec-run`, `#btn-planrec-clear`, `#planrec-summary`, `#planrec-list`, `#link-planrec-csv` (`/api/export/plan-recognition.csv`, `selm-plan-recognition.csv`), `#planrec-honesty` 3 catatan jujur, `#planrec-meta`; fungsi `loadPlanRecognitionCard`, `runPlanRecognition`, `clearPlanRecognition`; init `loadPlanRecognitionCard(false)` setelah `loadNurbsCard`.

## 4. Tes `tests/plan-recognition.test.js` (5 tes)

1. Defaults/honesty + validasi input: `PLAN_RECOGNITION_DEFAULTS` beku, 3 honesty notes, `recognizePlan` menolak non-DXF (`not a DXF`), DXF valid tanpa layer dinding → `ok:true` 0 wall/0 room, `maxEntities` kecil → `ok:false`, `bytesBase64` setara teks; filter layer prefix (`A-WALL`, `W-`, `A-ROOM`; layer `A-ANNO` diabaikan).
2. Wall centerline: DXF sintetis denah persegi 10000×8000 mm dengan 4 garis ganda tebal 150 (`A-WALL`) → 4 wall centerline (`source:"pair"`, `thickness:150`), centerline 9850×7850 (start/end di 75/9925 dan 75/7925), hash 12 hex terkunci; garis tunggal layer `A-WALL` → 1 wall `thickness:150` `source:"single"`; dua garis sejajar jarak > `maxThickness` → dua wall single; segmen < `minWallLength` dibuang; determinisme dua panggilan + proses segar (`spawnSync`) seluruh summary + walls identik.
3. Ruang: loop 4 wall persegi → 1 room `areaM2 77.3225`, `perimeter 35400`, `source:"loop"`; tambah partisi single line `x=5000` dari y=75..7925 → 5 wall, 2 room masing-masing `areaM2 38.66125`; polyline tertutup layer `A-ROOM` (mis. 2000×1000 → `areaM2 2`, `perimeter 6000`, `source:"polyline"`) ditambahkan tanpa duplikat; polyline terbuka → 0 room; denah terbuka (garis L) → 0 room; determinisme lintas proses untuk rooms + hash.
4. CSV/validasi/limit: header persis `kind,id,layer,points,length_mm,thickness_mm,area_m2,perimeter_mm,bounds_min,bounds_max`, baris wall lalu room, quoting aman, artifact kosong header saja; `validateRecognitionArtifact` menangkap hash salah, count/bounds/area tidak cocok, id duplikat, titik non-finite, wall thickness > `maxThickness` (pair), room < 3 titik; `maxWalls`/`maxRooms` memotong + `truncated:true`, `recognitionSummary` hash 12 hex.
5. Wiring: marker UI `#m5-planrecognize`/`#planrec-file`/`#planrec-text`/`#btn-planrec-run`/`#btn-planrec-clear`/`#planrec-summary`/`#planrec-list`/`#link-planrec-csv`/`#planrec-honesty`/`#planrec-meta` + urutan kartu `#m5-nurbs` < `#m5-planrecognize` < `#m5-pdfjs` + marker `app.js`; tool `selm.plan.recognize`/`selm.plan.recognition`/`selm.plan.recognition.clear`; API `POST/GET/DELETE /api/plan/recognition` + `/api/export/plan-recognition.csv`; runtime `project.artifacts["plan-recognition"]`; HTTP probe 200/400 + `/api/state` ringkasan tanpa walls/rooms mentah.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 0:** spec ini (`docs/plan-recognition.md`) + roadmap/COMPETITORS/CHANGELOG docs-only; root tetap 261/261.
2. **Increment 1:** `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` 5/5 (root 261 → **266/266**); docs spec §7 bukti; CHANGELOG.
3. **Increment 2:** plumbing tool `selm.plan.recognize/recognition/recognition.clear`, API `POST/GET/DELETE /api/plan/recognition` + `GET /api/export/plan-recognition.csv`, runtime `project.artifacts["plan-recognition"]`; perluas tes ke-5 jadi wiring; root tetap 266/266.
4. **Increment 3:** UI `#m5-planrecognize` di tab Basis + honesty notes + `loadPlanRecognitionCard`/`runPlanRecognition`/`clearPlanRecognition`; docs/README/COMPETITORS/matrix sinkron; root tetap 266/266.
5. **Increment 4:** hardening round-trip + docs bukti: determinisme lintas proses seluruh summary (walls/rooms/hash), kasus sudut (segmen miring/sejajar, boundary snap, ruang bersarang ditolak, polyline tertutup vs terbuka, limit `maxEntities`/`maxWalls`/`maxRooms`/`maxPoints`), validasi API/tool/CSV, spec §7 lengkap; root tetap 266/266.
6. **Increment 5:** bump versi **1.45.0** + `docs/release-notes/v1.45.0.md` + rilis **`v1.45.0-deterministic`** 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` (5a bump/docs + verify.sh, 5b rilis + sync + rilis lama CHANGELOG manual).

## 6. Kriteria penerimaan

- [ ] Root `npm test` **266/266** (5 tes baru `tests/plan-recognition.test.js`), `deterministic/npm test` 62/62, `deterministic/scripts/verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`), `tests/launcher.test.js` 8/8; cargo 17/17 tidak dijalankan lokal.
- [ ] Angka acuan terukur di §7: wall centerline persegi 10000×8000 tebal 150 → 4 wall 9850×7850, 1 room 77.3225 m²; partisi → 5 wall, 2 room 38.66125 m²; polyline ruang 2000×1000 → 2 m²; hash terkunci; kasus boundary/limit/invalid.
- [ ] Mode/perilaku lain tidak berubah (STEP/3MF, BCF, model export, PDF, review/audit, NURBS/SubD lite, design graph/takeoff) — root 266/266 lulus penuh; artifact `plan-recognition` terpisah dari design graph/takeoff.
- [ ] Bump 1.45.0 + `docs/release-notes/v1.45.0.md` + rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync body/pendamping + rilis lama tetap 60 aset.
- [ ] Jujur di UI + docs: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE layer dinding/ruang, tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR, ruang hanya loop tertutup tanpa lubang, tanpa dinding lengkung, artifact lokal tidak mengubah design graph/takeoff — 3 honesty notes di kartu `#m5-planrecognize`, spec, README, COMPETITORS.

## 7. Angka acuan & bukti implementasi

- Baseline (terukur 2027-01-01, v1.44.0-deterministic): root **261/261** (139,7 dtk), `deterministic` 62/62, `tests/launcher.test.js` 8/8; belum ada `src/core/plan-recognition.js` / `tests/plan-recognition.test.js`.
- Target evaluasi (diukur & dikunci di increment 1):
  - Denah persegi 10000×8000 mm, 4 garis ganda tebal 150 pada `A-WALL` (garis luar 0/10000 dan 0/8000, garis dalam 150/9850 dan 150/7850) → **4 wall** `source:"pair"`, `thickness:150`, centerline **9850×7850 mm** (x 75..9925, y 75..7925), **1 room** `areaM2 77.3225`, `perimeter 35400`, bounds room `[75,75]`–`[9925,7925]`; hash summary 12 hex dikunci di tes.
  - Tambah partisi single line `x=5000`, `y=75..7925`, layer `A-WALL` → **5 wall** (4 pair + 1 single `thickness:150`), **2 room** `areaM2 38.66125` masing-masing (`4925×7850 mm`), total `areaM2 77.3225`.
  - Polyline tertutup `A-ROOM` 2000×1000 mm → **1 room** `source:"polyline"`, `areaM2 2`, `perimeter 6000`.
  - Garis tunggal `A-WALL` 3000 mm → 1 wall `source:"single"`, `thickness:150`, `length:3000`; segmen 50 mm < `minWallLength` dibuang; dua garis sejajar jarak 700 > `maxThickness` 600 → 2 wall single.
  - Determinisme: dua panggilan + proses segar (`spawnSync`) menghasilkan seluruh `summary` (walls/rooms/entities/bounds/areaM2/hash) dan arrays identik.
- **Increment 0 — spec (selesai 2027-01-01)**: `docs/plan-recognition.md` (spec lengkap §1–§7), `docs/roadmap.md` (bagian `Sedang dikerjakan (1.45.0-dev)` + Berikutnya + Fase 6), `docs/COMPETITORS.md` (baris gap + tabel P2), CHANGELOG root + deterministic; docs-only, root tetap 261/261.
