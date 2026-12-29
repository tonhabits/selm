# Gap #5 — Driver briefing video (40 s, map, gate pass)

Status: **diimplementasikan (1.17.0)** — spec reviewer HOME-6, 2026-12-30. Implementasi: `src/core/driver-briefing.js`, tool `selm.briefing.build`/`selm.briefing.gatepass`, API `GET /api/briefing` + `GET /api/briefing/gatepass` + `GET /api/export/briefing.html` + `GET /api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5.
Sumber gap: baris #5 di [replace-all-matrix.md](replace-all-matrix.md) dan baris #5 di tabel gap
[roadmap.md](roadmap.md) ("Video 6/10 tidak tergantikan" — driver briefing video 40 s, map,
voiceover, gate pass).

## Tujuan

Dari data yang **sudah ada** di runtime (design graph + schedule + takeoff + temporary works +
earned value), hasilkan **satu file HTML mandiri** berisi *driver briefing* 40 detik untuk
kurir/subkontraktor yang datang ke site: peta site sederhana, urutan 8 scene × 5 detik,
narasi/subtitle, dan **gate pass** yang bisa dicetak. Semua angka diambil apa adanya dari model —
bukan diketik tangan.

Batasan kejujuran (tulis di scene penutup dan di README, jangan disembunyikan):

- Generator **deterministik & statis**: tidak ada model video generatif, tidak ada gambar AI.
- **Tidak ada MP4** yang dihasilkan tool ini. Keluaran = HTML yang beranimasi di browser
  (CSS keyframes + navigasi keyboard) + SRT. Bila MP4 diinginkan, itu langkah manual di luar
  tool (`ffmpeg` screen/record), dan itu bukan klaim tool.
- **Tidak ada TTS** bawaan. Narasi = teks per scene + SRT; browser boleh membacakannya lewat
  `speechSynthesis` (opsional, satu tombol, mati secara default).
- Peta = **denah 2D SVG** (bounds + temp works + fase), bukan render 3D/path tracer.
- Gate pass = **kartu cetak informatif**, bukan dokumen legal/izin kerja resmi. Tidak ada
  tanda tangan, tidak ada nomor izin.
- Briefing tidak mengubah design/schedule: modul ini **read-only**.

## Modul baru

`src/core/driver-briefing.js` (murni JS, tanpa dependency baru; hanya mengimpor modul core yang
sudah ada):

```js
export const SCENE_SECONDS = 5;
export const BRIEFING_SCENES = ["site","programme","setup","gate","structure","cost","evm","close"];

export function gatePass({ projectName, schedule, temp, bounds } = {}) -> {
  title, projectName, siteAddress, extents: { wMm, dMm, hMm },
  access: { startDay, endDay, startDate, endDate },   // dari temp hoarding
  lift:   { startDay, endDay, craneHeightMm, craneCost } , // dari temp crane
  facilities: [{ name, startDay, endDay }],           // store + toilet + scaffold
  ppe: ["helmet","vest","boots","glasses","gloves"],
  ref: string                                         // sha256 hex 12, deterministik
};

export function buildBriefing(schedule, { takeoff, temp, bounds, earnedValue, projectName = "",
                                          day = null, scenes = BRIEFING_SCENES } = {}) -> {
  ok: boolean, errors: string[],
  durationSec: 40, sceneSeconds: 5,
  scenes: [{ id, index, startSec, endSec, title, narration, facts: {...}, svg? }],
  narration: string,          // semua narasi digabung, satu baris per scene
  gatePass: {...},
  warnings: string[],         // dari verifyDesign + catatan kejujuran
  hash: string                // sha256 hex 12 atas angka scene + gate pass ref
};

export function briefingToSRT(briefing) -> string;   // SRT 8 cue (00:00:00,000 --> 00:00:05,000 ...)
export function briefingToHTML(briefing) -> string;  // HTML mandiri, tanpa URL eksternal, @media print
```

### Aturan angka (semua dari runtime, jangan hardcode)

| Scene | Sumber |
| --- | --- |
| `site` | `bounds` (`w`,`d`,`h`), `counts`, `solids` |
| `programme` | `schedule.startDate/durationDays/endDate`, rentang hari per `phase` (min `startDay`, max `endDay`) |
| `setup` | elemen `type: "temp"` di `schedule.elements` (nama, `phase`, `startDay`, `endDay`, `cost`) |
| `gate` | `gatePass(...)`: hoarding → access, crane → lift, store/toilet → facilities, `bounds.h` |
| `structure` | baris `phase: "structure"` (jumlah, rentang hari), `takeoff.quantities` (concreteM3, brickPieces, wallAreaGrossM2, wallAreaNetM2) |
| `cost` | `schedule.totalCost`, `costByPhase`, paket dari earned value `byPackage` |
| `evm` | `buildEarnedValue(schedule, { day })` — `day` default `60`, `null` = hari terakhir |
| `close` | `verifyDesign` warnings (mis. "Temporary works outside site bounds") + `hash` |

Fase yang tidak punya aktivitas **dilewati** (mis. `envelope` kosong bila tidak ada roof/door/window)
dan disebut sebagai "—" di scene `programme`; jangan mengarang rentang hari.

## Tool, API, UI

- Tool: `selm.briefing.build` (arg: `day?`, `scenes?`), `selm.briefing.gatepass`.
- API:
  - `GET /api/briefing` → `buildBriefing(...)` (200; tanpa elemen → `ok:false` + 400).
  - `GET /api/briefing/gatepass` → `gatePass(...)`.
  - `GET /api/export/briefing.html` → attachment `selm-briefing.html` (`text/html`).
  - `GET /api/export/briefing.srt` → attachment `selm-briefing.srt` (`text/plain`).
- UI: kartu **Driver briefing** di tab Basis (`#m5-briefing`), tombol `#btn-briefing-build`
  (memanggil tool, menampilkan durasi + jumlah scene + hash), link `#link-briefing-html`
  (unduh HTML), dan `#link-briefing-srt`. Nama/ID mengikuti pola kartu Bid proposal
  (`#m5-bid` / `#btn-bid-build` / `#link-bid-html`).
- HTML mandiri: tanpa `fetch`, tanpa CDN, tanpa gambar eksternal; timeline + tombol next/prev +
  tombol Print; satu tombol opsional `speechSynthesis` (matikan bila tidak ada di browser).

## Test (`tests/driver-briefing.test.js`, 5 tes → root 105 → 110/110 — angka disinkronkan reviewer 2026-12-29 setelah PR #25)

1. `buildBriefing` pada design kosong → `ok:false`, `errors` berisi "No elements in design".
2. `BRIEFING_SCENES` panjang 8, `SCENE_SECONDS` 5, `durationSec` 40, scene `startSec`/`endSec`
   berurutan 0-5, 5-10, … 35-40, tanpa celah.
3. `gatePass`: access dari hoarding, lift dari crane, `ref` 12 hex deterministik (dua panggilan
   sama), `ppe` 5 item.
4. `briefingToSRT` → 8 cue, cue pertama `00:00:00,000 --> 00:00:05,000`, cue terakhir
   `00:00:35,000 --> 00:00:40,000`; `briefingToHTML` → ada `<style>`, tidak ada `http://` /
   `https://` / `<script src`.
5. `GET /api/briefing` + `GET /api/export/briefing.html` (`content-disposition` attachment
   `selm-briefing.html`) + `GET /api/export/briefing.srt` + `GET /api/briefing/gatepass`
   end-to-end lewat `startWebServer`.

## Contoh acuan terverifikasi (reviewer, `d83509a`, runtime segar)

Setup: `SelmRuntime` baru di temp dir, `selm.house.layout` 10000×8000 mm (bedrooms 2) lalu
`selm.temp.auto`, schedule default (start 2026-01-05, 120 hari).

- **Ikhtisar**: 33 elemen (17 wall, 5 floor, 5 label, 6 temp), 84 solids, 1.008 triangle,
  floorAreaM2 80, wallLengthM 66,2, bounds w **10150** × d **22150** × h **6950** mm
  (min [-75,-12075,-150], max [10075,10075,6800]).
- **Programme**: start 2026-01-05, durasi **120** hari, end 2026-05-05, `totalCost`
  **2.162.690.700**. Rentang per fase: `sitework` 11 baris hari **0–22** (biaya 2.131.777.500),
  `structure` 17 baris hari **18–64** (biaya 30.913.200), `fitout` 5 baris hari **90–116**
  (biaya 0); `envelope` tidak ada → tampil "—".
- **Setup / gate** (6 temp, urut `schedule.elements`): Site hoarding hari 8–15 (6.090.000),
  Site tower crane 9–16 (27.165.000), Site store 11–18 (1.036.800.000), Site toilet 12–19
  (1.036.800.000), Scaffold front 14–21 (3.461.250), Scaffold rear 15–22 (3.461.250).
  `gatePass.access` = hari **8–15**, `lift` = hari **9–16**, `facilities` = 4 item
  (store, toilet, 2 scaffold), `ppe` 5 item, `extents` 10150 × 22150 × 6950.
- **Structure**: 17 baris hari 18–64; takeoff `concreteM3` **12**, `brickPieces` **10306**,
  `wallAreaGrossM2` **185.36**, `wallAreaNetM2` **171.74**, `woodM3` 1.015,
  `steelM3` 70.256, `tempCount` 6.
- **Cost** (`byPackage` EV): site **2.113.777.500** (97,74%), facade **30.913.200** (1,43%),
  groundworks **18.000.000** (0,83%) → jumlah = `totalCost` 2.162.690.700.
- **EVM hari 60** (tanggal 2026-03-06): bac **2.162.690.700**, pv = ev = ac **2.162.180.940**,
  sv 0, cv 0, spi **1**, cpi **1**, eac 2.162.690.700, etc **509.760**, vac 0, tcpi 1.
  (Bonus yang boleh ditulis: EV hari 120 → bac = pv = ev = ac 2.162.690.700, etc 0.)
- **Close**: 3 warning verify — "Temporary works outside site bounds: Site tower crane",
  "…: Site store", "…: Site toilet".

Diverifikasi ulang reviewer HOME-6 di `bd5f5ee` (runtime segar): semua angka di atas cocok persis
(bounds min [-75,-12075,-150] / max [10075,10075,6800] → 10150×22150×6950; totalCost 2.162.690.700;
sitework 11 baris 0–22 / structure 17 baris 18–64 / fitout 5 baris 90–116; 6 temp dengan hari & biaya
sesuai tabel; takeoff concreteM3 12, brickPieces 10306, wallAreaGrossM2 185.36, wallAreaNetM2 171.74,
woodM3 1.015, steelM3 70.256, tempCount 6; EV hari 60 bac 2.162.690.700, pv=ev=ac 2.162.180.940,
spi/cpi 1, etc 509.760, byPackage site 2.113.777.500 / facade 30.913.200 / groundworks 18.000.000;
3 warning temp di luar site bounds).

## Kriteria penerimaan

- [x] `npm test` root **110/110** (5 tes baru di `tests/driver-briefing.test.js`), deterministic
      **56/56**, `cargo test --workspace` **17/17**, `verify.sh` **VERIFY_OK**.
- [x] Angka contoh reviewer cocok persis (bounds 10150×22150×6950; totalCost 2.162.690.700;
      fase 0–22 / 18–64 / 90–116; 6 temp dengan hari seperti tabel; EV hari 60 pv=ev=ac
      2.162.180.940, etc 509.760; 3 warning temp di luar site bounds).
- [x] `GET /api/briefing` mengembalikan 8 scene, `durationSec` 40, `hash` 12 hex deterministik;
      design kosong → `ok:false` + 400 (bukan crash).
- [x] `GET /api/export/briefing.html` → attachment `selm-briefing.html`, HTML mandiri
      (tanpa `http://`/`https://`/`<script src`), `@media print` ada.
- [x] `GET /api/export/briefing.srt` → 8 cue, cue terakhir berakhir di 00:00:40,000.
- [x] Kartu Driver briefing ada di tab Basis dengan `#m5-briefing`, `#btn-briefing-build`,
      `#link-briefing-html`; tab lain tidak berubah.
- [x] Batasan kejujuran ditulis di scene penutup + CHANGELOG: tanpa MP4, tanpa TTS bawaan,
      peta 2D SVG, gate pass bukan dokumen legal, modul read-only.
- [x] `docs/replace-all-matrix.md` baris #5, `docs/roadmap.md`, `CHANGELOG.md` root +
      `deterministic/CHANGELOG.md`, release notes versi baru diperbarui; versi dinaikkan
      konsisten (`deterministic/package.json`, `rust/Cargo.toml`, `launcher/manifest.json`).

## Bukti implementasi (1.17.0)

- **Modul** `src/core/driver-briefing.js`: `SCENE_SECONDS` 5, `BRIEFING_SCENES` 8 (`site`, `programme`, `setup`, `gate`, `structure`, `cost`, `evm`, `close`), `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`, `briefingToSRT`, `briefingToHTML`, `HONESTY_NOTES`.
- **Angka acuan terukur** (`selm.house.layout` 10000×8000 bedrooms 2 + `selm.temp.auto`, runtime segar): 33 elemen (17 wall/5 floor/5 label/6 temp), 84 solids, 1008 triangle, floorAreaM2 80, wallLengthM 66.2, bounds 10150×22150×6950 (min [-75,-12075,-150] / max [10075,10075,6800]); `totalCost` 2.162.690.700; fase sitework 11 baris 0–22 (2.131.777.500), structure 17 baris 18–64 (30.913.200), envelope —, fitout 5 baris 90–116 (0); 6 temp (hoarding 8–15, crane 9–16, store 11–18, toilet 12–19, scaffold 14–21 & 15–22) dengan biaya 6.090.000 / 27.165.000 / 1.036.800.000 / 1.036.800.000 / 3.461.250 / 3.461.250; takeoff concreteM3 12, brickPieces 10306, wallAreaGrossM2 185.36, wallAreaNetM2 171.74, woodM3 1.015, steelM3 70.256, tempCount 6; EV hari 60 (2026-03-06) bac 2.162.690.700 / pv=ev=ac 2.162.180.940 / spi 1 / cpi 1 / etc 509.760 / tcpi 1; paket site 2.113.777.500 (97.74%) / facade 30.913.200 (1.43%) / groundworks 18.000.000 (0.83%); 3 warning verify temp di luar site bounds.
- **Gate pass**: `access` hoarding 8–15 (2026-01-13 s/d 2026-01-20), `lift` crane 9–16 (craneHeightMm 6950, craneCost 27.165.000), `facilities` 4 item (store, toilet, 2 scaffold), `ppe` 5 item, `extents` 10150×22150×6950, `ref` sha256 12 hex deterministik (dua panggilan sama; `gatePassForRuntime` sama dengan `gatePass`).
- **SRT/HTML**: SRT 8 cue, cue pertama `00:00:00,000 --> 00:00:05,000`, cue terakhir `00:00:35,000 --> 00:00:40,000`; HTML mandiri `<style>` + `@media print` + `page-break-after` + `@keyframes`, 8 `<section class="scene" data-scene>`, Prev/Next + ArrowLeft/ArrowRight + Print + speechSynthesis opsional (mati default), tanpa `http://`/`https://`/`<script src`, peta 2D SVG inline, gate pass cetak; narasi penutup memuat hash + catatan jujur.
- **Tool/API/UI**: `selm.briefing.build` (arg `day?`, `scenes?`), `selm.briefing.gatepass`; `GET /api/briefing` (200; design kosong → 400 `ok:false` `errors:["No elements in design"]`), `GET /api/briefing/gatepass`, `GET /api/export/briefing.html` (attachment `selm-briefing.html`), `GET /api/export/briefing.srt` (attachment `selm-briefing.srt`); kartu **Driver briefing** (`#m5-briefing`, `#btn-briefing-build`, `#link-briefing-html`, `#link-briefing-srt`) di tab Basis.
- **Test**: `tests/driver-briefing.test.js` 5/5; root `npm test` **110/110**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: tanpa MP4, tanpa TTS bawaan, peta 2D SVG, gate pass bukan dokumen legal, modul read-only.
