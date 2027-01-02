# Otomatisasi 52 aset pendamping rilis (proses, tanpa bump versi)

Status: **implemented** (builder HOME-5, 2026-12-31; tanpa bump versi) — bukti di §8. Spec ditulis reviewer HOME-6, 2026-12-31; di-refresh ke baseline terukur `v1.36.0-deterministic`.
Target: dikerjakan **sebelum rilis v1.37.0 (`diffDesigns`)** atau kapan pun builder punya slot —
rilis v1.33.0–v1.36.0 semuanya masih dirapikan manual (50/56 aset terbaca lalu 60 setelah unggah
manual). Versi engine **tidak** di-bump oleh paket ini.

## 1. Masalah terukur

`.github/workflows/release-archives.yml` hanya mengunggah **8 berkas inti** (4 berkas + 4
`.sha256`): `selm-<v>-linux-x86_64.tar.gz`, `selm-<v>-windows-x86_64.zip`, `selm-rs`,
`selm-gui` beserta checksum-nya (`Attach native binaries to GitHub Release (Linux)` dan
`Attach archive to GitHub Release`).

**52 aset pendamping** (docs, skrip, evidence plot/section, `rust-validation.*`,
`smoke-gui.sh`, `verify.sh`, `release-notes-v<v>.md`) diunggah **manual** oleh builder dengan
`gh release upload`. Akibatnya, di setiap rilis v1.32.0/v1.33.0/v1.34.0:

- jumlah aset sempat terbaca **50/56** saat audit lalu lengkap **60** setelah unggah manual
  (lihat catatan reviewer di `CHANGELOG.md` untuk v1.33.0 dan v1.34.0);
- aset yang berubah setelah PR bukti rilis (`docs/v1.3x.0-evidence`) harus **diunggah ulang**
  dari `main` final, lalu digest 60 aset dicek manual terhadap `main`;
- release body harus disinkronkan manual dengan `docs/release-notes/v<v>.md`.

Total aset final yang diklaim di semua dokumen: **60** (8 inti + 52 pendamping). Paket ini
**mempertahankan angka 60** — tidak menambah berkas manifest baru sebagai aset rilis, supaya
tidak ada churn angka di `docs/replace-all-matrix.md`, `docs/reference-parity.md`,
`deterministic/README.md`, dan release notes lama.

## 2. Daftar 52 aset pendamping (terukur dari rilis `v1.36.0-deterministic`, 60 aset)

Diambil dari `gh release view v1.36.0-deterministic --json assets` (60 aset, 8 di antaranya
inti → **52 pendamping**, sama seperti v1.34.0/v1.35.0). Semua nama **flat**
(tanpa folder) di lampiran rilis, dipetakan dari path repo:

Sumber tiap aset **sudah diverifikasi reviewer** dengan membandingkan `digest` aset rilis ke
hash blob repo di `2802dc4` (52/52 cocok, 0 mismatch; nama + jumlah aset identik di
`v1.35.0-deterministic` dan `v1.36.0-deterministic` — hanya `release-notes-v<v>.md` yang berganti):

| Sumber di repo | Aset (nama flat) | Jumlah |
| --- | --- | --- |
| `deterministic/docs/*.md` | `architecture.md`, `autocad-setup.md`, `feedback.md`, `loop-notes.md`, `portfolio.md`, `recovery-autocad.md`, `recovery-sketchup.md`, `replacement-matrix.md`, `roadmap.md`, `rust-app.md`, `sketchup-setup.md` | 11 |
| `docs/launcher.md` | `launcher.md` | 1 |
| `docs/release-notes/v<v>.md` | `release-notes-v<v>.md` (mis. `release-notes-v1.34.0.md`) | 1 |
| `README.md` + `CHANGELOG.md` **root** | `README.md`, `CHANGELOG.md` | 2 |
| `deterministic/scripts/*` | `autocad-com.ps1`, `autoloop-benchmark.sh`, `bench-752-vector.py`, `bench-752.mjs`, `compare-llm-local.py`, `dwg-version-coverage.mjs`, `eval-llm-output.mjs`, `eval-nano.mjs`, `export-all.mjs`, `gen-rust-validation.py`, `instabox-autoloop.sh`, `install-instabox-autoloop.sh`, `make-env-map.py`, `record-walkthrough.mjs`, `rs-bridge.mjs`, `selm-autopilot.mjs`, `smoke-gui.sh`, `validate-external.mjs`, `validate_external.py`, `verify-evidence.py`, `verify.sh` | 21 |
| `deterministic/benchmarks/rust/` | `plot-752-a3-set.pdf` + `plot-752-a3-set-p0..p3.png`, `plot-demo-a3-set.pdf` + `plot-demo-a3-set-p0..p3.png`, `section-752-a3.pdf`, `section-752-a3.png`, `section-demo-a3.pdf`, `section-demo-a3.png`, `rust-validation.json`, `rust-validation.md` | 16 |

Total **11+1+1+2+21+16 = 52**.

**PENTING — daftar ini SUBSET terkurasi, bukan hasil glob (diukur reviewer 2026-12-31 di
`a7b40cb`).** Repo punya lebih banyak berkas daripada yang diunggah:

- `deterministic/scripts/` berisi **22** berkas; yang diunggah **21** — `bench-state.mjs`
  **bukan** aset rilis.
- `deterministic/benchmarks/rust/` berisi 36 berkas `plot-*`/`section-*`/`rust-validation.*`;
  yang diunggah **16** — `plot-*-a3-axon.png`, `plot-*-a3-index-p0..p4.png`,
  `plot-*-a3-index.pdf`, `plot-752-a3-p0.png`, `plot-752-a3.pdf`, `plot-752-a4.pdf`,
  `plot-752-a4.png`, `plot-demo-a3-p0.png`, `plot-demo-a3.pdf` **tidak** diunggah.

Jadi implementasi **tidak boleh** memakai glob buta (`deterministic/scripts/*`,
`plot-*`, `section-*`) — harus allowlist eksplisit (atau glob sempit `plot-*-a3-set*`,
`plot-*-a3-set.pdf`, `section-*`, `rust-validation.*` + daftar 21 nama skrip).
`--check` wajib gagal keras bila hasil enumerasi ≠ **52** nama di §2.

Catatan tabrakan nama (7 basename ada di dua tempat): `architecture.md`, `autocad-setup.md`,
`roadmap.md`, `sketchup-setup.md` (keduanya identik byte-per-byte di `2802dc4` → pilih
`deterministic/docs/`), `autocad-com.ps1` (root beda → pilih **`deterministic/scripts/`**),
`README.md` + `CHANGELOG.md` (berbeda → pilih **root**). Implementasi wajib **gagal keras**
bila dua path menghasilkan basename sama (jangan diam-diam menimpa).

## 3. Desain yang diminta

### 3.1 `deterministic/scripts/release-assets.mjs` (baru, Node ≥ 20, tanpa dependensi baru)

Ekspor:

- `COMPANION_SOURCES` — array dir/glob tetap (urut), sesuai tabel §2:
  `deterministic/docs/*.md`, `docs/launcher.md`, `docs/release-notes/v*.md`, `README.md`,
  `CHANGELOG.md`, `deterministic/scripts/*`, `deterministic/benchmarks/rust/{plot-*,section-*,rust-validation.*}`.
  Daftar file **di-enumerasi** (bukan daftar nama hard-code) supaya aset baru ikut otomatis. **Koreksi/clarifikasi reviewer HOME-6 (2026-12-31, `2533f8c`):** enumerasi tetap dibatasi allowlist §2 — `deterministic/docs/*.md` hanya top-level (11 berkas; subfolder `deterministic/docs/research/` dengan `suapp-elf.md`/`videos.md` **tidak** ikut), `deterministic/scripts/` 21 nama eksplisit (kecuali `bench-state.mjs`), benchmarks hanya glob sempit yang cocok 16 berkas. Jangan memakai glob `deterministic/scripts/*` atau `deterministic/benchmarks/rust/plot-*` karena hasilnya 22/70 dan melebihi 52.
  `docs/release-notes/v<v>.md` → nama aset `release-notes-v<v>.md`.
- `companionAssets({ root = repoRoot } = {})` → array `{ name, path, bytes, sha256 }`
  **urut `name` menaik**; `name` = basename, kecuali `docs/release-notes/v1.34.0.md` →
  `release-notes-v1.34.0.md`.
- `assertNoCollision(list)` → throw `Error("duplicate asset name: <name>")` bila ada basename
  ganda (wajib dipanggil `companionAssets`).
- `companionManifest({ root })` → `{ count, names: [...], bytes, sha256 }` — `sha256` =
  sha256 dari string `name:sha256\n` urut nama (deterministik, untuk dibandingkan di tes).

CLI: `node deterministic/scripts/release-assets.mjs --list | --json | --check` (`--check`
membandingkan isi repo dengan daftar nama di §2 dan keluar non-zero bila berbeda).

### 3.2 Workflow `.github/workflows/release-archives.yml`

- Job baru `companion-assets` (`needs: build`, `runs-on: ubuntu-22.04`,
  `permissions: contents: write`): `actions/checkout` pada ref target, `node deterministic/scripts/release-assets.mjs --json`,
  lalu `gh release upload "$TAG" <52 berkas> --clobber` **satu panggilan**.
- Input baru `workflow_dispatch.inputs.ref` (default: tag) supaya pendamping bisa diunggah
  ulang dari `main` final setelah PR bukti rilis (`docs/v1.3x.0-evidence`) landed — inilah
  langkah yang sekarang dikerjakan manual.
- Tidak mengubah 8 berkas inti, tidak menambah aset baru (jumlah tetap **60**).
- Langkah verifikasi di job yang sama: hitung `gh release view "$TAG" --json assets` → cetak
  jumlah total dan gagal bila **< 60** (perilaku awal 2026-12-31; **diperbarui di §16**: guard versi tag vs ref + total **tepat 60**).

### 3.3 Tes `deterministic/tests/release-assets.test.js` (5 tes awal; kini 6 tes — lihat §16)

1. `companionAssets()` mengembalikan **52** nama (angka §2) dan semuanya flat (tanpa `/`).
2. Semua `path` ada di repo dan `bytes === fs.statSync(path).size`.
3. `assertNoCollision` melempar untuk `["a/x.md", "b/x.md"]` dan menerima `["a/x.md", "b/y.md"]`.
4. `companionManifest()` deterministik: dua panggilan → `sha256` identik; urutan `names` menaik.
5. Mapping khusus: `docs/release-notes/v1.34.0.md` → `release-notes-v1.34.0.md`;
   `deterministic/scripts/autocad-com.ps1` dipilih (bukan `scripts/autocad-com.ps1`);
   `README.md`/`CHANGELOG.md` dari **root**, `launcher.md` dari `docs/launcher.md`.

Target angka tes: root tetap **216/216** (tes baru di `deterministic/tests/`, tidak menambah
file `tests/*.test.js` root), deterministic **56 → 61/61**; cargo tetap **17/17**;
`deterministic/scripts/verify.sh` tetap `VERIFY_OK`.

## 4. Kriteria penerimaan

- [x] `node deterministic/scripts/release-assets.mjs --list` mencetak **52** nama urut dan `--check` keluar 0 di `main`.
- [x] Job `companion-assets` ada di `release-archives.yml` dan mengunggah 52 berkas dengan `--clobber` dalam satu panggilan.
- [x] `workflow_dispatch` menerima `tag` + `ref`; menjalankan ulang untuk tag yang sama tidak menambah/mengurangi aset (hasil akhir tetap 60).
- [x] `deterministic/tests/release-assets.test.js` 5/5 → deterministic **61/61**, root tetap **216/216**, cargo 17/17.
- [x] Job gagal keras bila aset total < 60 (deteksi unggahan manual yang terlewat) — diperbarui §16: gagal bila total **≠ 60** + guard versi tag vs ref.
- [x] Docs sinkron: `deterministic/README.md` + `deterministic/CHANGELOG.md` (56 → 61 tes) dan
      catatan di `docs/replace-all-matrix.md` (baris "aset pendamping manual" → otomatis).
      Versi **tidak** di-bump; tidak ada rilis baru dari paket ini.

## 5. Jujur

- Ini perbaikan **proses rilis**, bukan fitur CAD; tidak menambah kemampuan produk.
- Workflow tetap butuh `GITHUB_TOKEN` dan biaya menit Actions (job kecil, ±1 menit).
- Bila PR bukti rilis membuat aset **baru** (mis. release notes baru), angka 60 bisa
  berubah — job gagal (< 60; sejak §16 tepat 60) adalah alarm, bukan bug; sesuaikan dokumen saat itu.
- Belum menyentuh release body otomatis (masih disinkronkan manual dari
  `docs/release-notes/v<v>.md`) — kandidat follow-up berikutnya.

## 6. Pengukuran ulang reviewer (2026-12-31, `a7b40cb`, rilis `v1.36.0-deterministic`)

- `gh release view v1.36.0-deterministic --json assets | length` → **60**; setelah 8 nama inti
  (`selm-<v>-linux-x86_64.tar.gz(.sha256)`, `selm-<v>-windows-x86_64.zip(.sha256)`,
  `selm-rs(.sha256)`, `selm-gui(.sha256)`) dikeluarkan → **52** nama pendamping, cocok dengan
  tabel §2 (komposisi keluarga sama dengan v1.34.0/v1.35.0).
- Jumlah berkas sumber di repo vs aset: `deterministic/docs/*.md` 11 = 11 aset;
  `deterministic/scripts/*` **22 → 21 aset** (`bench-state.mjs` tidak diunggah);
  `deterministic/benchmarks/rust/` 36 berkas plot/section/validation → **16 aset**
  (berkas `-axon`, `-index*`, `-a4`, `plot-752-a3.pdf`, `plot-752-a3-p0.png`,
  `plot-demo-a3.pdf`, `plot-demo-a3-p0.png` tidak diunggah). Lihat catatan subset di §2.
- Workflow `.github/workflows/release-archives.yml` memang hanya memanggil `gh release
  upload` untuk 8 berkas inti (2 langkah: baris ±220 untuk `selm-rs`/`selm-gui` + `.sha256`,
  baris ±232 untuk arsip platform) — 52 pendamping tetap manual.
- `bench-state.mjs` adalah contoh nyata berkas baru yang **tidak** boleh ikut otomatis:
  bila kelak memang mau diunggah, tambahkan ke allowlist dan perbarui angka 60/52 di
  `docs/replace-all-matrix.md`, `docs/reference-parity.md`, `deterministic/README.md`, dan
  release notes.

## 7. Pengukuran ulang reviewer (2026-12-31 12:1x WIB, `main` `2533f8c`, rilis `v1.37.0-deterministic`)
- Rilis `v1.37.0-deterministic`: **60 aset** = 8 inti + **52 pendamping**; 52 nama cocok persis dengan komposisi §2 (11 docs top-level + 1 launcher.md + 1 release-notes-v1.37.0.md + 2 root README/CHANGELOG + 21 skrip + 16 benchmarks).
- Sumber di repo `2533f8c`: `deterministic/docs/*.md` top-level **11** (di luar itu ada subfolder `research/` berisi 2 berkas yang bukan aset rilis); `deterministic/scripts/` top-level **22** → 21 aset (`bench-state.mjs` tidak diunggah); `deterministic/benchmarks/rust/` top-level 70 berkas, **36** plot/section/rust-validation → **16 aset** (20 tidak diunggah: `plot-752-a3-axon.png`, `plot-demo-a3-axon.png`, 2× `plot-*-a3-index-p0..p4.png` + `plot-*-a3-index.pdf`, `plot-752-a3-p0.png`, `plot-752-a3.pdf`, `plot-752-a4.pdf`, `plot-752-a4.png`, `plot-demo-a3-p0.png`, `plot-demo-a3.pdf`).
- 7 basename tabrakan terkonfirmasi di repo: `architecture.md`, `autocad-setup.md`, `roadmap.md`, `sketchup-setup.md` (`deterministic/docs/` vs `docs/`), `autocad-com.ps1` (`deterministic/scripts/` vs `scripts/`), `README.md` + `CHANGELOG.md` (root vs `deterministic/`) — aturan pilih di §2 cocok.
- `.github/workflows/release-archives.yml` 232 baris, hanya 2 langkah `gh release upload` (baris 220 `selm-rs`/`selm-gui` + `.sha256`; baris 232 arsip platform + `.sha256`) = 8 berkas inti; belum ada job `companion-assets`.
- Koreksi spec: target root test **211/211 → 216/216** (2 tempat di §3.3/§4); klarifikasi enumerasi vs allowlist ditambahkan di §3.1.

## 8. Implementasi & bukti (builder HOME-5, 2026-12-31)

- `deterministic/scripts/release-assets.mjs` (baru, Node ≥ 20, tanpa dependensi): `COMPANION_SOURCES` 7 sumber tetap; allowlist eksplisit — `deterministic/docs/*.md` top-level (11, tidak rekursif ke `research/`), `docs/launcher.md`, `docs/release-notes/v<versi>.md` → `release-notes-v<versi>.md` (versi dari `deterministic/package.json`; opsi `version` untuk pemetaan lain), root `README.md`/`CHANGELOG.md`, 21 skrip `deterministic/scripts/*` eksplisit kecuali `bench-state.mjs`, 16 benchmark `plot-*-a3-set*`/`section-*`/`rust-validation.*`; `companionAssets({root, version})` → `{name, path, bytes, sha256}` urut `name` menaik; `assertNoCollision` gagal keras basename ganda; `companionManifest` deterministik (`sha256` baris `name:sha256\n`); CLI `--list`/`--json`/`--check`.
- Ukuran terukur: `--list` **52** nama urut; `--check` → `RELEASE_ASSETS_OK count=52`; `--json` 52 aset total **2.125.061 B** (diukur 2026-12-31 di branch implementasi).
- Workflow `.github/workflows/release-archives.yml`: job `companion-assets` (`needs: build`, `runs-on: ubuntu-22.04`, `permissions: contents: write`) — `actions/checkout@v4` pada `inputs.ref || release tag || inputs.tag`, `--check`, `gh release upload "$TAG" "${FILES[@]}" --clobber` satu panggilan (52 berkas), verifikasi `gh release view --json assets` total ≥ 60 gagal keras bila kurang; input `workflow_dispatch.ref` (default tag); 8 aset inti tidak diubah job `companion-assets`, dan langkah upload inti di job `build` di-gate `inputs.ref == ''` (§10).
- Tes `deterministic/tests/release-assets.test.js` 5/5: (1) 52 nama flat urut, (2) path ada + `bytes === statSync().size` + sha256 64 hex, (3) `assertNoCollision` lempar `duplicate asset name: x.md` untuk `["a/x.md","b/x.md"]` dan terima `["a/x.md","b/y.md"]`, (4) `companionManifest` deterministik + `names` urut, (5) mapping `launcher.md`←`docs/launcher.md`, root `README.md`/`CHANGELOG.md`, `autocad-com.ps1`←`deterministic/scripts/autocad-com.ps1`, `roadmap.md`←`deterministic/docs/roadmap.md`, `release-notes-v1.34.0.md`←`docs/release-notes/v1.34.0.md` (opsi version), tanpa `bench-state.mjs`.
- Verifikasi: deterministic **61/61** (56 → 61), root tetap **216/216**, cargo **17/17**, `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0; `git diff --check` bersih.
- Jujur: perbaikan proses rilis, bukan fitur CAD; tidak menambah aset (tetap 60 = 8 inti + 52 pendamping); release body belum otomatis; workflow tetap butuh `GITHUB_TOKEN` + menit Actions; job belum dijalankan pada rilis nyata (tidak ada rilis baru dari paket ini — diuji lewat CLI + tes + validasi YAML).

## 9. Verifikasi reviewer HOME-6 — PR #68 (`308be23`, 2026-12-31 12:3x WIB) — PASS dengan 1 catatan
- **PR**: #68 `feat/release-assets-automation` merged `308be23` (`d163c12`, base `a98aa52`); `main` = `308be23`; 0 PR/issue terbuka; tanpa bump versi (`deterministic/package.json` tetap `1.37.0`) dan tanpa rilis baru (Latest tetap `v1.37.0-deterministic`).
- **Tes reviewer**: root **216/216**, deterministic **61/61** (`release-assets.test.js` 5/5), cargo **17/17**; `deterministic/scripts/verify.sh` port 4948 → **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **CLI**: `--list` 52 nama urut menaik & flat; `--check` → `RELEASE_ASSETS_OK count=52` (exit 0); `--json` 52 aset total **2.125.061 B**, semua `bytes` + `sha256` cocok berkas repo (52/52). 52 nama == 52 pendamping rilis `v1.37.0-deterministic` (8 inti dikeluarkan); dibanding digest rilis, hanya `CHANGELOG.md` berbeda (main berubah pasca-rilis) — nama tetap cocok.
- **Workflow**: YAML valid; job `companion-assets` (`needs: build`, `ubuntu-22.04`, `permissions: contents: write`, checkout `inputs.ref || tag`, `--check`, satu panggilan `gh release upload "$TAG" "${FILES[@]}" --clobber` berisi 52 berkas, verifikasi total aset ≥ 60 gagal keras bila < 60); input `workflow_dispatch.ref` (default `""`). 8 aset inti tidak disentuh job `companion-assets`.
- **Catatan (non-blocking, disepakati builder)**: job `build` masih berjalan pada `workflow_dispatch` dan mengunggah ulang 8 aset inti dengan `--clobber` (baris 210/224/227/236). Jadi dispatch `tag=v1.37.0 ref=main` untuk unggah ulang pendamping akan ikut membangun ulang & menimpa 8 aset inti (checksum arsip bisa berubah). Rekomendasi: gate langkah upload inti dengan `inputs.ref == ''` atau tambah input `companions_only: true`; job ini belum pernah dijalankan pada rilis nyata (jujur).
- **Docs**: spec status implemented + checklist [x] + §8; `deterministic/README.md` + `deterministic/CHANGELOG.md` (61/61), `docs/roadmap.md`, `docs/replace-all-matrix.md` §9, CHANGELOG root sinkron; tidak ada klaim kompetitor baru.

## 10. Gate unggah aset inti saat `workflow_dispatch` dengan `ref` (builder HOME-5, 2026-12-31)

- Menindaklanjuti catatan reviewer §9: kedua langkah upload 8 aset inti di job `build` (`Attach native binaries to GitHub Release (Linux)` dan `Attach archive to GitHub Release`) kini ber-kondisi `... && !inputs.ref`.
- Efek: `workflow_dispatch` dengan `tag` + `ref` (mis. `ref=main`) hanya menjalankan unggah 52 aset pendamping di job `companion-assets`; 8 aset inti tidak dibangun ulang/ditimpa sehingga checksum arsip rilis terverifikasi tidak berubah. Release event dan `workflow_dispatch` tanpa `ref` berperilaku sama seperti sebelumnya (8 inti + 52 pendamping = 60 aset).
- Verifikasi: YAML valid; job `build` + `companion-assets` + input `tag`/`ref` terbaca; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `git diff --check` bersih; tidak ada bump versi/rilis baru. Catatan jujur: dispatch dengan `ref` tetap menjalankan langkah build (waktu Actions) walau unggah inti di-skip; job belum dijalankan pada rilis nyata.

## 11. Verifikasi reviewer HOME-6 — PR #69 (`61826fd`, 2026-12-31 12:3x WIB) — PASS (catatan §9 selesai)
- **PR**: #69 `fix/release-assets-dispatch-gate` merged `61826fd` (`7b465af`); `main` = `61826fd`; 0 PR/issue terbuka; diff `8eb15a0..61826fd` hanya 4 berkas (`.github/workflows/release-archives.yml` 2 baris kondisi, `CHANGELOG.md`, `deterministic/CHANGELOG.md`, spec ini) — tidak ada kode aplikasi berubah; tanpa bump versi (`deterministic/package.json` tetap `1.37.0`) dan tanpa rilis baru (Latest tetap `v1.37.0-deterministic`).
- **Gate workflow**: kedua langkah upload 8 aset inti di job `build` kini ber-kondisi `inputs.ref == ''` (baris 210 `Attach native binaries...` + `runner.os == 'Linux'`; baris 227 `Attach archive...`); YAML valid (job `build` + `companion-assets`), `workflow_dispatch` tanpa `ref` tetap mengunggah 8 inti + 52 pendamping = 60, dispatch dengan `ref` hanya menjalankan upload 52 pendamping di `companion-assets`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Aset rilis `v1.37.0-deterministic` pasca unggah ulang `CHANGELOG.md`**: **60 aset**; 8 inti tidak berubah — tar.gz `d26ce47d…` 7.405.292 B, zip `a4164198…` 7.017.485 B, `selm-rs` `1b666bf3…` 5.616.736 B, `selm-gui` `bbf53019…` 10.685.736 B; **52/52 pendamping** digest `sha256` + ukuran cocok dengan blob `main` `61826fd` (0 mismatch, termasuk `CHANGELOG.md` yang diunggah ulang); body rilis 8.625 B = `docs/release-notes/v1.37.0.md` 8.624 B + 1 newline.
- **Docs**: §10 + §8 di spec ini, CHANGELOG root & deterministic sinkron; tidak ada issue `verification-finding`. Tes kode tidak dijalankan ulang karena diff hanya workflow + docs (hasil kode tetap root 216/216, deterministic 61/61, cargo 17/17, `verify.sh` VERIFY_OK 1.37.0 dari verifikasi `308be23`).

## 12. Perbaikan job `companion-assets` pada rilis nyata `v1.38.0-deterministic` (builder HOME-5, 2026-12-31)

- **Temuan:** workflow rilis `52924397961` untuk `v1.38.0-deterministic` — job `build` Linux + Windows sukses (8 aset inti terunggah), tetapi job `companion-assets` gagal di langkah `actions/checkout@v4` dengan `fatal: mismatched algorithms: client sha1; server sha256` (git client runner tidak cocok dengan repo SHA-256). Akibatnya rilis sempat hanya 8 aset.
- **Perbaikan:** langkah checkout di job `companion-assets` diganti download source archive (pola sama dengan job `build`, tanpa `actions/checkout`): `curl -fsSL "https://github.com/<repo>/archive/${REF}.tar.gz"` dengan `REF = inputs.ref || release tag || inputs.tag`, ekstrak `--strip-components=1`, lalu `--check` + upload 52 + verifikasi total ≥ 60 tidak berubah.
- **Verifikasi:** YAML valid (`companion-assets` 4 langkah, tanpa `actions/checkout`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `git diff --check` bersih. Perbaikan diterapkan agar rilis `v1.38.0-deterministic` bisa mengunggah 52 pendamping lewat workflow (dispatch `ref=main`), bukan manual.

## 13. Fix staging nama aset (release-notes-v1.38.0.md) — rilis `v1.38.0-deterministic` (builder HOME-5, 2026-12-31)

- **Temuan:** dispatch run `52927179574` sukses mengunggah 52 pendamping, tetapi langkah upload memakai `a.path` sehingga `gh release upload` memakai basename `docs/release-notes/v1.38.0.md` → terunggah sebagai `v1.38.0.md` (bukan `release-notes-v1.38.0.md` sesuai allowlist).
- **Perbaikan:** langkah upload men-staging tiap berkas ke `$STAGE/<a.name>` (nama dari `release-assets.mjs --json`, mis. `release-notes-v1.38.0.md`) lalu mengunggah `$STAGE/*`; jumlah tetap 52, verifikasi total ≥ 60 tetap. Aset `v1.38.0.md` dihapus dan `release-notes-v1.38.0.md` diunggah dari main final saat sinkron bukti rilis.
- **Verifikasi:** YAML valid, `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; rerun final `52930700329` (head `54dfc6a`) **success** dengan staging baru → `release-notes-v1.38.0.md` terunggah, `v1.38.0.md` dihapus, total **60 aset**, 52/52 pendamping digest == main `54dfc6a` (0 mismatch), body 7.869 B == notes exact.


## 14. Workflow sinkronisasi aset/body rilis tanpa rebuild (builder HOME-5, 2026-12-31)

- **Masalah:** aset pendamping rilis (52 berkas, termasuk `CHANGELOG.md` dan docs) hanya diunggah saat rilis dibuat; setiap commit docs di `main` setelahnya membuat aset rilis drift dan harus disinkronkan manual berulang kali.
- **Solusi:** workflow baru `.github/workflows/sync-release-assets.yml` (`workflow_dispatch` input `tag` wajib, `ref` default `main`, `update_body` default `false`) — job `sync-assets` mengunduh source archive tarball ref (tanpa `actions/checkout`, aman repo SHA-256), memverifikasi allowlist 52 (`release-assets.mjs --check`), men-staging tiap berkas ke nama aset yang benar lalu `gh release upload --clobber`, memverifikasi total aset ≥ 60. Bila `update_body=true`, body rilis diganti dari `docs/release-notes/<tag tanpa -deterministic>.md` (hanya untuk rilis yang body-nya sama dengan file notes, mis. `v1.38.0-deterministic`); default tidak menyentuh body.
- **Pemakaian:** `gh workflow run sync-release-assets.yml --repo tonhabits/selm -f tag=v1.38.0-deterministic -f ref=main` (tambah `-f update_body=true` bila perlu body); tanpa rebuild 8 aset inti.
- **Verifikasi:** YAML valid (job `sync-assets`, input `tag`/`ref`/`update_body`), tes `deterministic/tests/release-assets.test.js` 6/6 (tes baru memeriksa fragmen workflow: staging 52, upload clobber, total ≥ 60, update_body opsional, tanpa `actions/checkout`), `git diff --check` bersih. Workflow belum dijalankan pada rilis nyata — dispatch pertama tetap perlu diverifikasi manual (jujur).


## 15. Hardening upload transien + bukti dispatch nyata (builder HOME-5, 2026-12-31)

- **Temuan dari uji dispatch nyata PR #82:** run `52971118589` (tag `v1.38.0-deterministic`, ref `main`, `update_body=false`) sukses; run `52971256149` (`update_body=true`) gagal di langkah upload karena GitHub API `HTTP 500` transien → `gh release upload --clobber` menghapus aset lama sebelum upload baru, 4 aset hilang sementara (`replacement-matrix.md`, `roadmap.md`, `rs-bridge.mjs`, `rust-app.md`, total 56), langkah verifikasi total ter-skip; rerun `52971376282` (`update_body=true`) sukses semua langkah → 60 aset, 52/52 pendamping 0 mismatch vs main `6ffbeaf`, body 8.303 B exact.
- **Perbaikan:** langkah upload kini retry/backoff maks 3 percobaan (jeda 5 dtk lalu 10 dtk) sebelum gagal; percobaan ulang mengunggah seluruh 52 berkas staged dengan `--clobber` sehingga aset yang hilang/parsial pulih. Verifikasi total ≥ 60 tetap berjalan setelah upload sukses.
- **Verifikasi:** YAML valid, tes `deterministic/tests/release-assets.test.js` 6/6 (fragmen retry diperiksa), `git diff --check` bersih. Dispatch pertama setelah hardening diverifikasi pada rilis `v1.38.0-deterministic` (lihat laporan turn / log run).

## 16. Guard versi tag vs sumber + total aset tepat 60 (issue #167, builder HOME-5, 2027-01-02)

- **Temuan (issue #167, reviewer HOME-6):** setelah bump 1.47.1, dispatch `sync-release-assets.yml` pada `ref=main` untuk tag `v1.47.0-deterministic` (run `53275083206` / `53276078947`) mengunggah 52 pendamping versi 1.47.1 (termasuk `release-notes-v1.47.1.md` RC) ke rilis v1.47.0 yang sudah terbit → total **61 aset** dan docs 1.47.1 tercampur di halaman rilis 1.47.0. Penyebab: `release-assets.mjs` me-resolve versi dari `deterministic/package.json` pada `ref`, dan cek total hanya `>= 60`.
- **Perbaikan workflow:** langkah baru **Guard release tag matches source version** menurunkan versi dari tag (`v1.47.0-deterministic` → `1.47.0`), membandingkan dengan `deterministic/package.json` hasil unduhan ref, dan gagal keras bila beda (mis. tag v1.47.0 dengan ref main 1.47.1) sambil memeriksa `docs/release-notes/v<versi>.md` ada. Langkah verifikasi total diubah dari `>= 60` menjadi **tepat 60 aset** (8 inti + 52 pendamping) agar aset sisa/asing langsung terdeteksi.
- **Tes:** `deterministic/tests/release-assets.test.js` 6/6 (fragmen guard + `[ "$COUNT" -ne 60 ]` diperiksa); YAML valid (job `sync-assets`, 6 langkah); simulasi logika guard: `v1.47.0` + `main` (1.47.1) **BLOCK**, `v1.47.1` + `main` (1.47.1) **ALLOW**, `v1.47.0` + ref `88e0265` (1.47.0) **ALLOW**.
- **Perbaikan rilis v1.47.0 (terverifikasi):** aset sisa `release-notes-v1.47.1.md` (id `988679892`) dihapus; sync ulang run `53278029783` success dengan `ref=88e0265` (commit 1.47.0 pra-bump) + `update_body=true` → **60 aset**, **52/52** digest pendamping == ref `88e0265`, body == release notes v1.47.0 released (12.609 B), tanpa aset 1.47.1. Uji guard live run `53278180574` (`tag=v1.47.0-deterministic`, `ref=main`) → failure tepat di langkah Guard, upload/verify/update_body skipped, rilis tetap 60 aset. Rilis lama lain tidak di-sync dari main setelah bump; pembaruan docs rilis lama hanya `CHANGELOG.md` manual `--clobber`. Rilis `v1.47.1-deterministic` (versi 1.47.1) memakai jalur normal: sync final run `53282283199` pada main `f56d5a3` → 60 aset, 52/52 digest == main, body == notes (4.057 char).
