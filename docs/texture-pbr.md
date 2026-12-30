# Gap #15 — Texture PBR + env map (11 material) di JS

Status: **diimplementasikan (1.24.0)** — gap #15 di [`replace-all-matrix.md`](replace-all-matrix.md) (ditulis reviewer HOME-6, 2026-12-30 UTC).
Gap: baris #15 `docs/replace-all-matrix.md` — "Poly Haven texture library | 11 flat material; Rust path tracer material | ⚠️ | Texture PBR + env map".

## 1. Kenapa gap ini nyata

- Material JS (`src/core/materials.js`) hanya flat: `DEFAULT_MATERIALS` 11 entri berisi `color`, `roughness`, `opacity`, `category` — tidak ada metallic, transmission, ior, emission, pattern, maupun tekstur.
- `src/core/model-export.js` menulis GLB `pbrMetallicRoughness` dengan `metallicFactor: 0`, `roughnessFactor` saja, tanpa image/texture; OBJ/MTL hanya `Kd`.
- Render JS (SVG plan/axon, canvas 3D) memakai shading flat; tidak ada map permukaan maupun environment map.
- Rust `selm-render` sudah punya Material PBR (`albedo`, `roughness`, `metallic`, `transmission`, `ior`, `emission`, `pattern`) dengan 5 pola prosedural (`pattern_factor` di `tracer.rs`) dan `EnvMap` equirect dari PNG. JS belum punya padanannya.
- Nama "Poly Haven" di matriks adalah acuan video; **spec ini tidak mengunduh atau membundel foto/HDRI Poly Haven** (tanpa URL eksternal, tanpa dependency) — tekstur dan env map dihasilkan prosedural deterministik.

## 2. Ruang lingkup

Murni JS, tanpa dependency baru (pakai `node:crypto`, `node:zlib`):

| Bagian | Isi |
| --- | --- |
| `PBR_MATERIALS` | 11 material (brick, concrete, wood, glass, steel, asphalt, grass, plaster, tile, water, fabric): `color` hex, `albedoLinear` [r,g,b,a], `roughness`, `metallic`, `transmission`, `ior`, `emission`, `opacity`, `category`, `pattern` (0..5) |
| `TEXTURE_DEFAULTS` | `SIZE` 64, `TILE_MM` 2000, `ENV_WIDTH` 64, `ENV_HEIGHT` 32 |
| `TEXTURE_PATTERNS` | `{ 0:"flat", 1:"brick", 2:"tile", 3:"grass", 4:"noise", 5:"wood" }` (id sama dengan Rust `pattern`) |
| `ENV_PRESETS` | `day`, `dusk`, `night` — tiap preset `{ zenith:[r,g,b], horizon:[r,g,b], ground:[r,g,b] }` linear |
| `patternFactor(pattern, point)` | port deterministik `pattern_factor` Rust (hash integer 24-bit) |
| `textureTile(name, { size })` | 64×64 RGBA prosedural untuk satu material: `{ name, size, raw (Uint8Array 16.384 B), width, height, hash, png (Buffer), bytes }` |
| `envMap(preset)` | equirect 64×32 RGBA + PNG: `{ preset, width, height, raw, hash, png, bytes }` |
| `pbrSummary(design)` | `{ materials: 11, used: [{ name, usage, pattern, hash }], env: 3, hash }` (12 hex) |
| `textureToPNG(width, height, raw)` | encoder PNG 8-bit RGBA deterministik (filter 0, zlib level 9, CRC32) |
| `validatePBR(design)` | `{ ok, checks:[...], summary, hash }` |

Keluar dari lingkup (jujur, jangan diklaim): foto/HDRI asli Poly Haven, unduhan jaringan, dekoder PNG umum, renderer PBR penuh di browser (ray tracer tetap Rust), normal map/roughness map terpisah per kanal, UV per-solid (tekstur = swatch tileable per material), integrasi IFC/GLB image embedding (menyusul bila perlu).

## 3. Angka acuan terukur (diukur reviewer di `aa7f8cd`, runtime segar + prototipe rumus)

Material `DEFAULT_MATERIALS` (sumber `src/core/materials.js`) dengan albedo linear sRGB→linear (pembulatan 4 desimal, rumus sama `model-export.js`):

| Material | Hex | Linear [r,g,b,a] | Roughness | Opacity | Category | Pattern | Metallic | Transmission | IOR |
| --- | --- | --- | ---: | ---: | --- | ---: | ---: | ---: | ---: |
| brick | `#b5651d` | [0.4621, 0.1301, 0.0123, 1] | 0.9 | 1 | masonry | 1 | 0 | 0 | 1.5 |
| concrete | `#9a9a9a` | [0.3231, 0.3231, 0.3231, 1] | 0.85 | 1 | structure | 4 | 0 | 0 | 1.5 |
| wood | `#8b5a2b` | [0.2582, 0.1022, 0.0242, 1] | 0.7 | 1 | finish | 5 | 0 | 0 | 1.5 |
| glass | `#7fb3d5` | [0.2122, 0.4508, 0.6654, 1] | 0.1 | 0.45 | glazing | 0 | 0 | 0.92 | 1.5 |
| steel | `#6c7a89` | [0.15, 0.1946, 0.2502, 1] | 0.4 | 1 | metal | 0 | 0.9 | 0 | 1.5 |
| asphalt | `#3a3a3a` | [0.0423, 0.0423, 0.0423, 1] | 0.95 | 1 | road | 4 | 0 | 0 | 1.5 |
| grass | `#4f8a4f` | [0.0782, 0.2542, 0.0782, 1] | 0.95 | 1 | landscape | 3 | 0 | 0 | 1.5 |
| plaster | `#e8e0d0` | [0.807, 0.7454, 0.6308, 1] | 0.8 | 1 | finish | 4 | 0 | 0 | 1.5 |
| tile | `#c96f4a` | [0.5841, 0.159, 0.0685, 1] | 0.6 | 1 | roof | 2 | 0 | 0 | 1.5 |
| water | `#3f8fc4` | [0.0497, 0.2747, 0.552, 1] | 0.15 | 0.7 | landscape | 0 | 0 | 0.85 | 1.33 |
| fabric | `#5b6c8f` | [0.1046, 0.15, 0.2747, 1] | 0.95 | 1 | furniture | 0 | 0 | 0 | 1.5 |

Catatan: Rust `scene.rs` memakai override albedo/roughness untuk glass (roughness 0.03), water (0.05), steel (0.32), wood (0.55), dan pattern 1..5; tabel di atas adalah nilai **JS** yang menjadi sumber `PBR_MATERIALS` (pattern & transmission/metallic/ior disamakan dengan Rust).

Demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`: `listMaterials` → 11 material terdaftar, **2 terpakai**: brick **17** (17 wall), concrete **5** (5 floor); total usage 22.

`patternFactor(pattern, [x,y,z])` di 9 titik uji `[0,0,0] · [100,0,40] · [100,0,10] · [500,0,200] · [500,0,80] · [1200,300,0] · [3000,3000,0] · [120,0,0] · [600,0,100]`:

| Pattern | Nilai (4 desimal, urut titik uji) |
| ---: | --- |
| 0 flat | 1, 1, 1, 1, 1, 1, 1, 1, 1 |
| 1 brick | 0.7173, 0.9963, 0.9963, 1.0747, 0.6719, 0.6551, 0.7609, 0.7173, 0.9332 |
| 2 tile | 0.8445, 1.0827, 0.8445, 0.9735, 0.9735, 0.7881, 0.8477, 0.8445, 0.9735 |
| 3 grass | 1.0458, 1.0458, 1.0458, 1.0059, 1.0059, 1.1618, 0.9447, 1.0458, 1.1116 |
| 4 noise | 0.9711, 0.9711, 0.9711, 1.022, 1.022, 0.9804, 0.9429, 0.9711, 1.022 |
| 5 wood | 0.8365, 1.0456, 1.0456, 1.1177, 1.1177, 0.8858, 1.0839, 1.0456, 1.0639 |

Tile 64×64 RGBA (16.384 B) — hash sha256 12 hex dari **raw RGBA** (bukan byte PNG, agar tidak bergantung versi zlib), plus piksel (0,0) dan (32,32) RGBA:

| Material | raw hash | px (0,0) | px (32,32) |
| --- | --- | --- | --- |
| brick | `c02fdaeb9105` | 183,102,29,255 | 174,97,27,255 |
| concrete | `18232b5877d2` | 152,152,152,255 | 154,154,154,255 |
| wood | `5026d4564d94` | 135,88,42,255 | 138,90,43,255 |
| glass | `408ccbb2b033` | 127,179,213,115 | 127,179,213,115 |
| steel | `0f11fcd300c1` | 108,122,137,255 | 108,122,137,255 |
| asphalt | `dc7de8ef1c46` | 57,57,57,255 | 58,58,58,255 |
| grass | `4538a8929614` | 81,141,81,255 | 81,141,81,255 |
| plaster | `ad8cb61e1658` | 229,221,205,255 | 231,223,207,255 |
| tile | `3dd770c732d3` | 173,95,63,255 | 202,112,75,255 |
| water | `7b3592a6d303` | 63,143,196,179 | 63,143,196,179 |
| fabric | `6361a7e14ed6` | 91,108,143,255 | 91,108,143,255 |

Env map equirect 64×32 RGBA — hash raw + piksel baris atas (0,0), tengah (0,16), bawah (0,31):

| Preset | raw hash | top | mid | bottom |
| --- | --- | --- | --- | --- |
| day | `0b5a0e46be25` | 123,176,238,255 | 219,234,248,255 | 156,153,145,255 |
| dusk | `0433eb99a179` | 119,126,173,255 | 247,189,143,255 | 135,121,113,255 |
| night | `e1a6bdb26d2e` | 41,51,82,255 | 88,96,128,255 | 58,58,67,255 |

## 4. Spesifikasi implementasi

### 4.1 Modul `src/core/texture-pbr.js`

Ekspor: `PBR_MATERIALS`, `TEXTURE_DEFAULTS`, `TEXTURE_PATTERNS`, `ENV_PRESETS`, `PBR_HONESTY_NOTES`, `patternFactor`, `textureTile`, `envMap`, `pbrSummary`, `textureToPNG`, `validatePBR`.

Rumus tetap:

- `hash_i(x, y, z)`: `h = (Math.imul(x,374761393) ^ Math.imul(y,668265263) ^ Math.imul(z,2147483647)) >>> 0`; `h = Math.imul((h ^ (h >>> 13)) >>> 0, 1274126177) >>> 0`; `h = (h ^ (h >>> 16)) >>> 0`; hasil `(h & 0xffffff) / 16777216`.
- `patternFactor` = port langsung `pattern_factor` Rust (`tracer.rs`): brick (baris 75, kolom 225, offset baris ganjil 112.5, mortar fz<8 atau fu<8 → ×0.72), tile (baris 280, kolom 240, mortar fz<18 atau fu<12 → ×0.78), grass (0.82 + 0.22·hash(180 mm, z=3) + 0.18·hash(1400 mm, z=4)), noise (0.94 + 0.12·hash(350 mm, z=5)), wood (kolom 130, garis u<6 → ×0.8, hash z=6 per 600 mm), selain itu 1.
- `textureTile(name)`: ukuran default 64; untuk tiap piksel (i,j): `u=(i+0.5)/size×2000`, `v=(j+0.5)/size×2000`; pola vertikal (pattern 1, 2, 5) memakai titik `[u, 0, 2000 - v]`, pola horizontal (0, 3, 4) memakai `[u, v, 0]`; faktor `f = patternFactor(pattern, point)`; linear `clamp(albedoLinear[c] × f, 0, 1)` → sRGB encode (`c <= 0.0031308 ? 12.92c : 1.055c^(1/2.4) - 0.055`) → `round(×255)`; alpha `round(opacity × 255)` (glass 115, water 179, lain 255). Nama tak dikenal → `{ ok:false, error:"Unknown material: <name>" }`.
- `envMap(preset)`: 64×32; untuk baris y, `t=(y+0.5)/32`; `t<0.5` interpolasi linear `zenith→horizon` dengan `t/0.5`, selain itu `horizon→ground` dengan `(t-0.5)/0.5`; linear → sRGB → byte; alpha 255. Preset tak dikenal → `{ ok:false, error:"Unknown env preset: <preset>" }`.
- Hash: `sha256(raw).slice(0,12)`; `pbrSummary(design).hash` = sha256 12 hex dari `{ materials: 11, used, env: ["day","dusk","night"] }` kanonik.
- `textureToPNG`: signature 8 byte + IHDR + IDAT (filter byte 0 tiap scanline, `zlib.deflateSync(raw, { level: 9 })`) + IEND, CRC32 standar; deterministik.

### 4.2 Tool & API

- Tool `selm.texture.pbr` (`{ name?, preset?, format?: "summary" | "png" | "mtl" }`).
- `GET /api/texture-pbr/summary` → JSON `pbrSummary(design)` + `envPresets` 3 + hash 12 hex.
- `GET /api/textures` → daftar 11 material + pattern + hash; `GET /api/textures/{name}.png` → `image/png`, attachment `selm-texture-{name}.png`; nama tak dikenal → **404**.
- `GET /api/env/{preset}.png` → `image/png`, attachment `selm-env-{preset}.png`; preset tak dikenal → **404**.
- `GET /api/export/materials.mtl` → `text/plain`, attachment `selm-materials.mtl` (11 `newmtl`, `Kd` = albedo sRGB, `Ns` dari roughness).

### 4.3 UI

Kartu **Textures & PBR** di tab Basis (`#m5-textures`, tombol `#btn-textures-build`, ringkasan `#textures-summary`, link `#link-texture-brick`, `#link-env-day`). Catatan kejujuran: tekstur prosedural, bukan foto Poly Haven; ray tracer PBR tetap di Rust.

### 4.4 Test `tests/texture-pbr.test.js` (5 tes)

1. `PBR_MATERIALS` → 11 material; linear albedo cocok tabel §3; pattern ids brick 1 / tile 2 / grass 3 / concrete+asphalt+plaster 4 / wood 5 / lain 0; glass transmission 0.92 opacity 0.45, water transmission 0.85 ior 1.33, steel metallic 0.9.
2. `patternFactor` → 6 pattern × 9 titik cocok tabel §3 (toleransi 1e-4).
3. `textureTile` → tiap material 64×64 RGBA 16.384 B; raw hash 12 hex cocok 11 baris tabel §3; glass alpha 115, water alpha 179; dua panggilan hash identik; `png` diawali magic `89 50 4e 47`; nama tak dikenal → error.
4. `envMap` → 3 preset, 64×32, raw hash cocok tabel §3; PNG valid; preset tak dikenal → error.
5. API: `GET /api/texture-pbr/summary` 200 (11 material, 3 env, hash 12 hex), `GET /api/textures/brick.png` 200 `image/png` + attachment `selm-texture-brick.png`, `GET /api/textures/nope.png` 404, `GET /api/env/day.png` 200 + attachment `selm-env-day.png`, `GET /api/env/nope.png` 404; UI memuat `#m5-textures`, `#btn-textures-build`, `#link-texture-brick`, `#link-env-day`.

## 5. Kriteria penerimaan

- [x] root `npm test` **141 → 146/146** (5 tes baru `tests/texture-pbr.test.js`), `deterministic/npm test` 56/56, `cargo test --workspace` 17/17, `deterministic/scripts/verify.sh` VERIFY_OK.
- [x] Tanpa dependency baru; tanpa URL eksternal di kode/PNG/HTML; tidak mengubah `DEFAULT_MATERIALS` atau keluaran export yang sudah ada (GLB/OBJ/MTL/STL/IFC4/model, DXF, SVG, CSV, HTML).
- [x] Determinisme: raw hash 12 hex cocok tabel §3; byte PNG identik antar panggilan (encoder sama).
- [x] PR wajib membawa: CHANGELOG root + deterministic, `docs/texture-pbr.md` (status → diimplementasikan + checklist [x] + bukti), baris #15 matrix → ✅ (texture PBR + env map; foto Poly Haven tetap tidak dibundel — jujur), `docs/roadmap.md`, release notes, versi rilis berikutnya, tag + rilis `vX.Y.0-deterministic`, arsip Linux `.tar.gz` + Windows `.zip` hari yang sama.

## 6. Catatan jujur (tulis di CHANGELOG / release notes)

- Tekstur dan env map **prosedural** (rumus deterministik), bukan foto atau HDRI Poly Haven; tidak ada fetch jaringan.
- Tidak ada normal/roughness map per kanal, tidak ada UV per-solid; tekstur adalah swatch tileable per material.
- Ray tracer PBR penuh tetap di Rust (`selm-render`); JS hanya menyediakan tabel PBR, swatch PNG, env map PNG, dan MTL.
- Hash yang dikunci adalah hash **raw RGBA**, bukan byte PNG, supaya tidak rapuh terhadap versi zlib.

## 7. Verifikasi angka acuan

Semua angka §3 diukur reviewer HOME-6 sebelum spec ditulis: material & usage dari runtime segar `SelmRuntime` + `selm.house.layout 10000×8000 bedrooms 2`; albedo linear dihitung dengan rumus sRGB→linear yang sama dengan `model-export.js`; `patternFactor` dan hash tile/env dihitung dari prototipe rumus §4.1 di atas. Angka siap dikunci test.

## Bukti implementasi (1.24.0)

- **Modul** `src/core/texture-pbr.js`: `PBR_MATERIALS` 11 material (albedoLinear 4 desimal sesuai tabel §3; pattern brick 1 / tile 2 / grass 3 / concrete+asphalt+plaster 4 / wood 5 / lain 0; glass transmission 0.92 opacity 0.45; water transmission 0.85 ior 1.33 opacity 0.7; steel metallic 0.9), `TEXTURE_DEFAULTS` 64/2000/64/32, `TEXTURE_PATTERNS` 0..5, `ENV_PRESETS` day/dusk/night linear, `PBR_HONESTY_NOTES`, `patternFactor`, `textureTile`, `textureToPNG`, `envMap`, `pbrSummary`, `materialsMTL`, `validatePBR`.
- **patternFactor** 6 pattern × 9 titik cocok persis tabel §3 (toleransi 1e-4); hash_i port `pattern_factor` Rust.
- **Tile 64×64 RGBA 16.384 B**: 11 raw hash cocok persis tabel §3 (brick `c02fdaeb9105`, concrete `18232b5877d2`, wood `5026d4564d94`, glass `408ccbb2b033`, steel `0f11fcd300c1`, asphalt `dc7de8ef1c46`, grass `4538a8929614`, plaster `ad8cb61e1658`, tile `3dd770c732d3`, water `7b3592a6d303`, fabric `6361a7e14ed6`); piksel (0,0)/(32,32) cocok; alpha glass 115, water 179; PNG magic `89 50 4e 47`, byte-identik antar panggilan. Catatan implementasi: piksel tile memakai albedo linear eksak dari hex (bukan versi 4-desimal tabel) — dengan begitu semua hash cocok; `albedoLinear` tetap 4 desimal sesuai tabel.
- **Env map 64×32 RGBA 8.192 B**: 3 preset cocok persis tabel §3 (day `0b5a0e46be25`, dusk `0433eb99a179`, night `e1a6bdb26d2e`); piksel top/mid/bottom cocok; PNG valid + deterministik; preset tak dikenal → `{ok:false,error:"Unknown env preset: <p>"}`.
- **Summary demo house**: `materials 11`, `used` brick 17 (`c02fdaeb9105`) + concrete 5 (`18232b5877d2`), `env 3`, hash `7c6d042176ac`; `validatePBR` ok semua check; `materialsMTL` 11 `newmtl` + Kd/Ns/Pr/Pm/Ni/d.
- **Tool/API/UI**: `selm.texture.pbr` (`{name?, preset?, format?: summary|png|mtl}`); `GET /api/texture-pbr/summary`, `GET /api/textures` (11 material + pattern + hash), `GET /api/textures/{name}.png` (attachment `selm-texture-{name}.png`; nama tak dikenal 404), `GET /api/env/{preset}.png` (attachment `selm-env-{preset}.png`; preset tak dikenal 404), `GET /api/export/materials.mtl` (attachment `selm-materials.mtl`); kartu `#m5-textures` (`#btn-textures-build`, `#link-texture-brick`, `#link-env-day`, `#textures-summary`) di tab Basis + `loadTexturesCard`.
- **Test**: `tests/texture-pbr.test.js` 5/5; root `npm test` **146/146**; deterministic 56/56; cargo 17/17; `verify.sh` VERIFY_OK.
- **Catatan jujur**: tekstur/env prosedural deterministik, bukan foto/HDRI Poly Haven; tanpa fetch jaringan; tanpa normal/roughness map per kanal atau UV per-solid; ray tracer PBR penuh tetap di Rust (`selm-render`); hash dikunci pada raw RGBA bukan byte PNG.
$(cat /data/home/.capy/work/tex-note.md)
