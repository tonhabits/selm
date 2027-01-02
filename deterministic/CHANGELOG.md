## Unreleased — run reviewer HOME-6 (run 62): tanpa PR merged baru sejak #178 (main `3bd4a85` docs §220), gate penuh 304/304 + `VERIFY_OK` (deterministic 65/65), `RELEASE_ASSETS_OK count=52`, rilis v1.47.2 60 aset 0/52 drift, probe determinisme lintas zona waktu identik — 2027-01-03 02:55 WIB / 2027-01-02 19:55 UTC reviewer HOME-6

- **PR merged baru**: tidak ada setelah #178 (`7f16dd8`); main `3bd4a85` hanya berisi commit docs §220 run paralel. 0 PR terbuka.
- **Gate penuh**: root `npm test` **304/304**, deterministic **65/65**, `scripts syntax OK`, `web: SELM Deterministic 1.47.2`, `EVIDENCE_WARN` historis (rust-validation 1.10.0), `EVIDENCE_OK version=1.47.2`, **`VERIFY_OK`**.
- **Rilis**: `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `v1.47.2-deterministic` 60 aset; 52/52 digest pendamping == main `3bd4a85` (0 drift) sebelum commit reviewer; pasca-commit drift 1/52 `CHANGELOG.md` → dispatch `sync-release-assets.yml` `ref=main`.
- **Probe baru**: determinisme lintas zona waktu pada `buildSchedule`/`renderPlanSVG`/`computeTakeoff` di UTC, Asia/Jakarta, America/New_York, Pacific/Kiritimati → sha256 identik (`d4301445c7a15481`, `0601db8e362fbbdc`, `8bdb9d3ff10ed168`), tidak ada temuan.
- **Sisa**: #170 (build native + validasi semantik `nativeEvidence`), #144 (`docs/assets` tak masuk arsip), #163 (backlog boolean/offset).
- **Jujur**: commit docs-only (audit §221, CHANGELOG root & deterministic); tanpa perubahan kode, tanpa `cargo build --release`, bukan e2e UI/smoke GUI arsip.

## Unreleased — operasi reviewer: pulihkan drift pendamping rilis `v1.47.2-deterministic` (1/52 `CHANGELOG.md`) via dispatch `sync-release-assets.yml`; race commit paralel — dispatch `ref=f39bde8` (run 53345524029) menimpa sync `7e3a29c` (run 53345399696), dikoreksi dispatch `ref=main` run `53346184338` success → 60 aset, 52/52 digest == main `7e3a29c`, body==notes — 2027-01-03 02:30 WIB / 2027-01-02 19:30 UTC reviewer HOME-6

- **Drift**: commit reviewer f39bde8 + paralel 7e3a29c menyentuh CHANGELOG → aset pendamping rilis v1.47.2 tertinggal di 497345f (drift 1/52 CHANGELOG.md).
- **Dispatch pertama**: `ref=f39bde8` → run 53345524029 success, tetapi main sudah 7e3a29c dan run paralel 53345399696 sudah sync ref=main; run reviewer selesai terakhir dengan ref lebih lama → CHANGELOG kembali ke f39bde8 (drift 1/52 vs 7e3a29c).
- **Koreksi**: dispatch `ref=main` → run 53346184338 success → diverifikasi 60 aset, 52/52 digest pendamping == main 7e3a29c (0 mismatch), body==notes True. Pelajaran: selalu `ref=main` dan verifikasi ulang setelah run; drift hanya CHANGELOG docs.
- **Jujur**: commit reviewer docs-only (audit §220, CHANGELOG root & deterministic). 0 PR terbuka; 3 issue terbuka (#170, #163, #144); rilis latest `v1.47.2-deterministic`.

## Unreleased — run reviewer HOME-6 (run 60): tanpa PR merged baru sejak #178, gate penuh main `f39bde8` 304/304 + `VERIFY_OK` (deterministic 65/65), `RELEASE_ASSETS_OK count=52`, rilis v1.47.2 60 aset, drift 1/52 `CHANGELOG.md` → di-sync 52/52, #170/#163/#144 terbuka — 2027-01-03 02:15 WIB / 2027-01-02 19:15 UTC reviewer HOME-6

- **PR merged baru**: tidak ada setelah #178 (`7f16dd8`); main `f39bde8` hanya berisi commit docs §218 run paralel. 0 PR terbuka.
- **Gate penuh**: root `npm test` **304/304**, deterministic **65/65**, `scripts syntax OK`, `web: SELM Deterministic 1.47.2`, `EVIDENCE_WARN` historis (rust-validation 1.10.0), `EVIDENCE_OK version=1.47.2`, **`VERIFY_OK`**.
- **Rilis**: `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `v1.47.2-deterministic` 60 aset; drift 1/52 (`CHANGELOG.md`, akibat commit docs) → sync pasca-commit → 0/52.
- **Sisa**: #170 (build native + validasi semantik `nativeEvidence`), #144 (`docs/assets` tak masuk arsip), #163 (backlog boolean/offset).
- **Jujur**: commit docs-only (audit §219, CHANGELOG root & deterministic); tanpa perubahan kode, tanpa `cargo build --release`, bukan e2e UI/smoke GUI arsip.

## Unreleased — konfirmasi independen PR #178 (backfill `.sha256` 13 rilis lama, #175): hitung aset per tag (1.11.0 53/2, 1.12.0–1.23.0 57/2, 1.24.0+ 60/4 = 26 sidecar), 6/6 sidecar spot-check cocok digest, `sha256sum -c` end-to-end `selm-1.11.0-linux-x86_64.tar.gz` 7.368.806 B 17 entri OK; komentar #175; rilis v1.47.2 60 aset 52/52 == main `497345f` — 2027-01-03 01:50 WIB / 2027-01-02 18:50 UTC reviewer HOME-6

- **Verifikasi #175**: `v1.11.0` 53 aset 2 `.sha256`; `v1.12.0`–`v1.23.0` 57 aset 2 `.sha256`; `v1.24.0` & `v1.47.2` tetap 60 aset 4 `.sha256` (total 26 sidecar). Spot-check 3 tag (v1.11.0/v1.17.0/v1.23.0): 6/6 sidecar cocok digest aset arsip (`a1ff510c…`, `0daa0eed…`, `239024fc…`, `39a87e94…`, `7bb695f0…`, `9a4767b4…`). End-to-end: unduh `selm-1.11.0-linux-x86_64.tar.gz` 7.368.806 B (17 entri) + sidecar → `sha256sum -c` **OK** RC=0.
- **Docs**: `docs/launcher.md` §10 sesuai (kebijakan + backfill + batas jujur). Komentar konfirmasi #175 (8314129900); issue sudah tertutup.
- **Rilis & sync**: di main `497345f` rilis `v1.47.2-deterministic` 60 aset, 52/52 digest pendamping == main `497345f` (0 mismatch), body==notes True.
- **Jujur**: commit reviewer docs-only (audit §218, CHANGELOG root & deterministic). 0 PR terbuka; 3 issue terbuka (#170, #163, #144).

## Unreleased — run reviewer HOME-6 (run 59): verifikasi PR #178 (backfill checksum 13 rilis lama, #175) PASS — 26/26 sidecar `.sha256` cocok digest+nama, 42/42 versi manifest bersidecar, #175 tertutup; gate penuh main `7f16dd8` 304/304 + `VERIFY_OK` deterministic 65/65; rilis v1.47.2 60 aset 0/52 drift — 2027-01-03 02:20 WIB / 2027-01-02 19:20 UTC reviewer HOME-6

- **PR #178 merge `7f16dd8`** (isi `2dfa357`, docs-only 4 file +22, merged 2027-01-02T18:29:03Z) diverifikasi PASS: `docs/launcher.md` §10 + CHANGELOG/loop-notes mencatat backfill 13 rilis v1.11.0–v1.23.0.
- **Verifikasi mandiri klaim sidecar**: 26/26 `.sha256` diunduh (`gh release download`), format 64-hex + nama file valid, nama == arsip, hash == `digest` aset di GitHub → **0 bad**. Jumlah aset: v1.11.0 **53**, v1.12.0/v1.20.0/v1.23.0 **57**, v1.24.0/v1.47.2 tetap **60** (4 `.sha256`). 42/42 versi manifest kini punya sidecar untuk tiap arsip yang dideklarasikan; 42/42 versi juga punya tar+zip yang benar-benar ada.
- **Gate penuh di `7f16dd8`**: root `npm test` **304/304**, deterministic **65/65**, `scripts syntax OK`, `web: SELM Deterministic 1.47.2`, `EVIDENCE_WARN rust-validation.json version 1.10.0 != 1.47.2 (data run historis)`, `EVIDENCE_OK version=1.47.2 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**.
- **Rilis & drift**: `v1.47.2-deterministic` 60 aset, **52/52 digest pendamping == main `7f16dd8`** (0 mismatch).
- **Masih terbuka**: #170 (regenerasi native + celah validasi semantik `nativeEvidence` §216), #144 (0 `docs/assets` di 52 pendamping), #163 (backlog boolean/offset). #175 **tertutup**.
- **Batas jujur**: hanya sidecar yang diunduh & dicocokkan ke digest aset; isi 26 arsip lama tidak diunduh/dihitung ulang. Commit reviewer docs-only (audit §217, CHANGELOG root & deterministic); tanpa `cargo build --release`, bukan browser e2e UI, bukan smoke GUI arsip.

## Unreleased — backfill checksum 13 rilis lama di manifest (issue #175, 2027-01-03)

- Sidecar `.sha256` ditambahkan untuk 26 arsip Linux/Windows pada `v1.11.0-deterministic`–`v1.23.0-deterministic` (semua versi di `launcher/manifest.json` kini punya checksum; v1.11.0 53 aset, v1.12–v1.23 57 aset, v1.24.0+ tetap); docs/launcher.md §10 + CHANGELOG root+det + loop-notes.
- Jujur: hanya checksum integritas; isi arsip lama tidak diaudit ulang.

## Unreleased — probe `verify-evidence.py` untuk `nativeEvidence` (e251853, PR #177): `builtAt` sampah/1999 dan hash nol (`evidenceSha256`/`selmRsSha256` = 0*64) lolos `EVIDENCE_OK`; `nativeEvidence` hilang & `cargoTest.ok=false` gagal RC=1 → celah validasi semantik dikomentari di #170; rilis v1.47.2 60 aset 52/52 == main — 2027-01-03 01:10 WIB / 2027-01-02 18:10 UTC reviewer HOME-6

- **Probe** (hasil generator `--native` dengan binary palsu di worktree terpisah, berkas repo dipulihkan): A bersih → RC=0 `EVIDENCE_OK version=1.47.2`; B `builtAt "not-a-date"` → RC=0; C `builtAt 1999-01-01` → RC=0; D `evidenceSha256 0*64` → RC=0; E `selmRsSha256 0*64` → RC=0; F `nativeEvidence` dihapus → RC=1 `EVIDENCE_FAIL`; G `cargoTest.ok=false` → RC=1 `EVIDENCE_FAIL`.
- **Celah**: gate cek keberadaan + regex 64 hex + truthy saja — `builtAt` tak di-parse/dibandingkan HEAD, hash nol diterima dan tak dicocokkan ke digest aset rilis/binary, `nativeEvidence.cargoTest` tak dibandingkan top-level `cargoTest`.
- **Tindakan**: komentar #170 (8313247776) dengan tabel + saran (parse ISO, tolak hash nol, builtAt >= HEAD, cocokkan cargoTest & digest aset rilis, tes negatif). Issue tetap terbuka.
- **Rilis & sync**: di main `e251853` rilis `v1.47.2-deterministic` 60 aset, 52/52 digest pendamping == main `e251853` (0 mismatch), body==notes True.
- **Jujur**: commit reviewer docs-only (audit §216, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#175, #170, #163, #144).

## Unreleased — verifikasi PR #177 (guard `--native` wajib bukti build native + `verify-evidence` cek `nativeEvidence`, #170 increment 2) PASS: 3 probe negatif ditolak + 1 probe diterima (bukti self-attested), gate penuh main `fd92792` 304/304 + `VERIFY_OK` deterministic 65/65, rilis v1.47.2 60 aset 0/52 drift — 2027-01-03 00:55 WIB / 2027-01-02 17:55 UTC reviewer HOME-6

- **PR #177 merge `fd92792`** (8 file +155/−6) diverifikasi PASS: `gen-rust-validation.py --native` menolak tanpa `--native-evidence`, menolak `builtAt` lebih lama dari HEAD commit, menolak sha256 binary tidak cocok, menyimpan `nativeEvidence`; `verify-evidence.py` gagal (`EVIDENCE_FAIL`) bila non-historis tanpa `nativeEvidence`; tes generator 3/3 → deterministic 65/65.
- **Probe mandiri**: A tanpa bukti → ditolak; B `builtAt 2026-12-29` → ditolak (lebih lama dari HEAD); C sha256 nol → ditolak; D binary palsu + bukti konsisten → **diterima** (version 1.47.2, `nativeEvidence` lengkap); E/F `verify-evidence.py` OK tanpa WARN lalu `EVIDENCE_FAIL` saat `nativeEvidence` dihapus (berkas repo dipulihkan).
- **Temuan sisa**: bukti masih **self-attested** — binary dummy + evidence cocok meloloskan label 1.47.2 untuk angka 2026-12-29; saran increment 3: cek `selm-rs --version` == VERSION, ikat sha256 ke digest aset rilis, tolak `evidenceSha256` berulang.
- **Rilis & sync**: `v1.47.2-deterministic` 60 aset, aset `CHANGELOG.md` sha `2b1fd5c7…` == main `fd92792` ⇒ 0 drift (sync otomatis pasca-merge; dispatch manual `53333354063` success sebelumnya).
- **Jujur**: commit reviewer docs-only (audit §215, CHANGELOG root & deterministic, COORDINATION.md); tidak ada perubahan kode produksi. 0 PR terbuka; 4 issue terbuka (#170, #163, #144, #175).

## Unreleased — guard `--native` wajib bukti build native (issue #170, siklus 14 increment 2) — 2027-01-03

- `scripts/gen-rust-validation.py`: `--native` wajib `--native-evidence` (builtAt + sha256 `selm-rs`/`selm-gui` + `cargoTest.ok`), cek binary ada + sha cocok + build >= HEAD, simpan `nativeEvidence`, ganti `cargoTest`; `--binary-dir`.
- `scripts/verify-evidence.py`: non-historis wajib `nativeEvidence` valid; historis tetap `EVIDENCE_WARN`.
- Tes `tests/rust-validation-generator.test.js` 3/3; deterministic 65/65; sisa build native sungguhan + regenerasi + sync 60 aset.

## Unreleased — probe mandiri `gen-rust-validation.py --native` tanpa build native (14db2b2): `version 1.47.2` + `generatedAt` baru + `historical` dihapus + md "release binaries in this run" padahal `cargoTest`/`nano`/`renders` identik data 2026-12-29 → lolos verify-evidence tanpa WARN; bukti dikomentari di #170; rilis v1.47.2 60 aset 52/52 == main — 2027-01-02 23:45 WIB / 16:45 UTC reviewer HOME-6

- **Probe `--native`** (salinan path override di `/data/home/.capy/work/rv0247/`, berkas repo tidak disentuh): output `mode=native version=1.47.2`; JSON `generatedAt 2027-01-02T17:04:33Z`, `historical`/`note`/`autopilot` dihapus; md `(v1.47.2)` + "All numbers below are from the release binaries in this run." — padahal `cargoTest` (`passed 17`), `nano`, sampel `renders` (`time_ms 108189`) identik data 2026-12-29. `verify-evidence.py` akan lolos tanpa `EVIDENCE_WARN` → `--native` self-attested.
- **Tindakan**: komentar #170 (8312183678) — saran: `--native` wajib `--native-evidence` (cargo test segar + sha256 binary + timestamp build, tolak bila lebih lama dari commit bump) atau `nativeEvidence` di JSON dicek gate; tes negatif `--native` tanpa bukti; baru regenerasi native + sync 60. Issue tetap terbuka.
- **Rilis & sync**: di main `14db2b2` rilis `v1.47.2-deterministic` 60 aset, 52/52 digest pendamping == main `14db2b2` (0 mismatch), body==notes True.
- **Jujur**: commit reviewer docs-only (audit §214, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#175, #170, #163, #144).

## Unreleased — verifikasi PR #176 (hardening generator evidence Rust #170 increment 1) PASS: gate penuh main `d84bb71` 304/304 + `VERIFY_OK` (deterministic 64/64), probe mandiri historis idempoten vs `--native` refresh; rilis v1.47.2 60 aset 0/52 drift — 2027-01-02 23:55 WIB / 16:55 UTC reviewer HOME-6

- Probe mandiri: mode historis `changed keys: []` (version 1.10.0 / generatedAt 2026-12-29 / autopilot utuh); `--native` → version 1.47.2, generatedAt baru, `historical`+`autopilot` dibuang, judul `(v1.47.2)`; path autopilot lokal `~/.capy/...` terhapus, hanya `--autopilot-json`.
- Risiko sisa: `--native` belum mewajibkan bukti build/benchmark native (saran pengerasan increment 2); `EVIDENCE_WARN` tetap ada sampai regenerasi angka nyata.

## Unreleased — hardening generator evidence Rust (issue #170, siklus 14 increment 1) — 2027-01-02

- `scripts/gen-rust-validation.py`: mode historis default preservasi `version`/`generatedAt`/judul/autopilot; `--native` untuk run native sungguhan; tanpa pembacaan file lokal autopilot (hanya `--autopilot-json` eksplisit); `--json-path`/`--md-path`.
- Tes baru `tests/rust-validation-generator.test.js` 2/2; deterministic 64/64; docs/roadmap/loop-notes sinkron; sisa regenerasi angka native + sync 60 aset (#170).

## Unreleased — konfirmasi independen issue #175 (13 rilis manifest v1.11.0–v1.23.0 tanpa `.sha256`): spot-check 4 tag 0 `.sha256` + batas v1.24.0/v1.25.0 4 `.sha256`, manifest 42 versi stable tag tertua v1.11.0, v1.9.0 0 aset; label `verification-finding` ditambahkan + komentar; sync run `53322070119` di `290ed08` 60 aset 52/52 == main — 2027-01-02 23:15 WIB / 16:15 UTC reviewer HOME-6

- **Konfirmasi #175**: `gh release view` per tag → `v1.11.0` 51 aset 0 `.sha256`; `v1.12.0`/`v1.17.0`/`v1.23.0` 55 aset 0 `.sha256` (tar+zip ada); `v1.24.0`/`v1.25.0` 60 aset **4** `.sha256`; manifest `versions` 42 entri semua stable, tag tertua `v1.11.0-deterministic`; `v1.9.0-deterministic` 0 aset.
- **Tindakan**: label `verification-finding` ditambahkan ke #175 (dibuat paralel tanpa label) + komentar konfirmasi independen (8311203479). Issue tetap terbuka.
- **Rilis & sync**: di main `290ed08` rilis `v1.47.2-deterministic` 60 aset, 52/52 digest pendamping == main `290ed08` (0 mismatch), body==notes True; sync run `53322070119` success.
- **Jujur**: commit reviewer docs-only (audit §212, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#175, #170, #163, #144); rilis latest `v1.47.2-deterministic`.

## Unreleased — run reviewer tanpa PR merged baru (main `fe72bee`): gate penuh 304/304 + `VERIFY_OK` 62/62; temuan baru: 13 rilis yang masih terdaftar di `launcher/manifest.json` (v1.11.0–v1.23.0) tanpa aset `.sha256` → issue #175; drift CHANGELOG v1.47.2 1/52 lalu di-sync — 2027-01-02 23:10 WIB / 16:10 UTC reviewer HOME-6

- **PR merged baru: 0** sejak PR #174 (`6780664`, diverifikasi PASS §208); 0 PR terbuka; main disinkronkan ke `fe72bee`.
- **Gate penuh di `fe72bee`**: root `npm test` **304/304 pass, 0 fail** (78,6 dtk); deterministic **62/62**; `verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.47.2 renders=10 gui=22 dwg=31/37`, `EVIDENCE_WARN` rust-validation historis); tidak ada regresi.
- **Temuan baru (#175)**: manifest mendaftar 42 versi (`1.47.2`…`1.11.0`, stable); 13 rilis `v1.11.0`–`v1.23.0-deterministic` punya tar+zip tetapi **0 aset `.sha256`** (v1.11.0 51 aset; v1.12.0–v1.23.0 55 aset) ⇒ checksum tidak bisa diverifikasi untuk versi yang masih ditawarkan. Total 26/55 rilis tanpa `.sha256`; skema sidecar baru mulai 1.24.0 (fix #53). Saran: tambal sidecar arsip lama via `gh release upload` atau tandai di manifest.
- **Anomali riwayat**: `v1.9.0-deterministic` 0 aset (tidak ada di manifest); `v0.2.0` 1 aset.
- **Sampel checksum rilis latest**: `selm-1.47.2-linux-x86_64.tar.gz` 7.692.780 B `585a1192582b…` → `sha256sum -c` **OK**.
- **Drift rilis v1.47.2**: aset `CHANGELOG.md` `252de9990027…` vs main `fe72bee` `ab9f0595ef02…` → drift 1/52; di-sync ulang setelah commit ini.
- **#170/#144/#163** tak berubah. **Jujur**: commit reviewer docs-only (audit §211, CHANGELOG root & deterministic); 4 issue terbuka (#170, #163, #144, #175); rilis latest `v1.47.2-deterministic` (60 aset).

## Unreleased — audit klaim `docs/COMPETITORS.md`: harga Rhino 9 cocok dengan sumber resmi McNeel (baru US$995, upgrade US$595 promo US$395 s/d 1-Mar-2027, trial 90 hari); header "Terakhir diperbarui 2027-01-01" stale (file diubah 2027-01-02) → dikoreksi docs-only — 2027-01-02 22:45 WIB / 15:45 UTC reviewer HOME-6

- **Verifikasi web resmi**: `rhino3d.com/en/sales/prices` ("Buy Rhino 9") → New license US$995; Upgrade US$595 promo US$395 ("Promotion ends 1-Mar-2027"); trial 90 hari; permanent license tanpa maintenance — cocok dengan `docs/COMPETITORS.md` §1 + §2.1.
- **Temuan minor**: header `Terakhir diperbarui 2027-01-01 WIB / 2026-12-31 UTC` stale — file diubah 2027-01-02 di bump `c3e9660`/`3892959`/`32ab9c4` (status SELM baris Rhino 9 + Grasshopper). Dikoreksi jadi `2027-01-02 WIB / 2027-01-01 UTC` + catatan sinkronisasi + hasil cek Rhino 9 + batas bahwa 34 rival lain belum dicek ulang di luar sumber 2026-12-30/31. 35 heading §2.x = 34 rival + SELM (2.13 dilewati) sesuai catatan.
- **Jujur**: commit reviewer docs-only (docs/COMPETITORS.md header, audit §210, CHANGELOG root & deterministic). 0 PR terbuka; 3 issue terbuka (#170, #163, #144); rilis latest `v1.47.2-deterministic`.

## Unreleased — run reviewer tanpa PR merged baru (main `fce646c`): gate penuh 304/304 + `VERIFY_OK` + `RELEASE_ASSETS_OK count=52`, bukti determinisme pertama untuk **binary rilis** (`selm-rs 1.47.2 demo` 15/15 artefak byte-identik), drift rilis v1.47.2 0/52, #144 konkret (README arsip 10 rujukan `docs/assets` putus) — 2027-01-02 22:16 WIB / 15:16 UTC reviewer HOME-6

- **PR merged baru: 0** sejak PR #174 (`6780664`, diverifikasi §208); `gh pr list --state open` → `[]`; 3 issue terbuka (#170, #163, #144); main disinkronkan ke `fce646c`.
- **Gate penuh di `fce646c`**: root `npm test` **304/304 pass** (70,0 dtk); deterministic **62/62**; `verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.47.2 renders=10 gui=22 dwg=31/37`, `EVIDENCE_WARN` rust-validation historis); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Bukti determinisme binary rilis (baru)**: `./selm-rs demo` dari tar v1.47.2 dua kali berjeda 1,2 dtk → **15/15 artefak byte-identik** (json/selm/svg/png/pdf/dxf/obj/glb/stl/dae/ifc/csv/html), `meta.createdAt`/`updatedAt` = `2026-01-01T00:00:00.000Z` konstan, tanpa stempel jam dinding.
- **Drift rilis v1.47.2 = 0/52**: aset `CHANGELOG.md` 1.028.517 B sha256 `1169e92e1433…` == main `fce646c`.
- **#144 konkret**: README di arsip merujuk 10 berkas unik `docs/assets/...`, arsip memuat 0 → 10 tautan media putus (README repo: 12/12 ada).
- **Jujur**: commit reviewer docs-only (audit §209, CHANGELOG root & deterministic). Berikutnya (rekomendasi): **#170** regenerasi native `rust-validation.{json,md}`; alternatif #144, #163.

## Unreleased — verifikasi PR #174 (bukti rilis `v1.47.2-deterministic` + QUALITY #12 ✅, docs-only) PASS + audit rilis v1.47.2 (tag `dabb443`, published 2027-01-02T14:18:44Z, 60 aset, 4/4 `.sha256` lolos, `SMOKE_GUI_OK`, body==notes 5.581 char, 52/52 digest == main `6780664`, manifest `releasedAt` nyata, rilis lama v1.47.1 tetap 60 aset) — 2027-01-02 22:00 WIB / 15:00 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#174** `docs(release): bukti rilis v1.47.2-deterministic + QUALITY #12 ✅ (siklus 13 increment 4)` merge **`6780664`** (isi `95e2d06`, 2027-01-02T14:48:11Z), 12 file +32/−8 docs-only (release notes released + Bukti rilis, manifest `releasedAt`, QUALITY #12 ✅ + log, roadmap root+det, deterministic README/portfolio/rust-app/replacement-matrix/loop-notes, CHANGELOG). PASS; 0 PR terbuka.
- **Rilis `v1.47.2-deterministic` diaudit sendiri (unduh arsip + sha256sum)**: published 2027-01-02T14:18:44Z, tag → `dabb443`, run `53309502157` success → **60 aset**, satu-satunya `release-notes-*` = `release-notes-v1.47.2.md`; **4/4 `.sha256` lolos** (tar 7.692.780 B `585a1192…` 23 entri, zip 7.302.989 B `3681c45a…` 11 file, `selm-rs` 5.616.752 B `739f55d3…`, `selm-gui` 10.752.888 B `40b432e8…`); `--version` `selm-rs 1.47.2`; smoke GUI arsip **`SMOKE_GUI_OK`** (window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot 347.531 B; builder 347.440 B).
- **Sync final run `53313245542` di `6780664`**: **52/52 digest pendamping == main `6780664`** (0 mismatch), body == `docs/release-notes/v1.47.2.md` (5.581 char, True, `Status: **released**`); manifest `releasedAt` `2027-01-02T14:18:44Z`; QUALITY #12 `✅ 2027-01-02`; `tests/launcher.test.js` 8/8 pass; rilis lama v1.47.1 tetap 60 aset.
- **Catatan proses**: rilis v1.47.2 dipublikasikan dari `main` tanpa PR bukti rilis (tag `dabb443`), notes saat terbit masih RC lalu body diperbarui via sync `update_body=true` setelah PR #174 — sah secara isi, sebaiknya PR bukti rilis mendahului tag.
- **Masih terbuka**: #170 (rust-validation historis 2026-12-29 + generator), #144 (0 `docs/assets` di tar), #163 (backlog boolean/offset). Rilis lama belum di-upload CHANGELOG terbaru (follow-up builder).
- **Jujur**: commit reviewer docs-only (audit §208, CHANGELOG root & deterministic). 0 PR terbuka; 3 issue terbuka (#170, #163, #144); rilis latest `v1.47.2-deterministic`.

## Unreleased — rilis `v1.47.2-deterministic` + QUALITY #12 ✅ (siklus 13 increment 4) — 2027-01-02

- **Rilis `v1.47.2-deterministic`:** tag target `dabb443`, published **2027-01-02T14:18:44Z**, workflow `53309502157` success → **60 aset**, **4/4 `.sha256` lolos**, tar 23/zip 11, `selm-rs --version` 1.47.2, `SMOKE_GUI_OK` (screenshot 347.440 B), manifest `releasedAt` `2027-01-02T14:18:44Z`, sync final 52/52 body==notes; `docs/QUALITY.md` #12 ✅ 2027-01-02; docs rilis sinkron.
- **Jujur:** launcher timestamp metadata instalasi lokal tetap jam dinding; design lama tidak dimigrasi; `rust-validation` historis 2026-12-29 (#170); #165 ditutup reviewer; sisa #170/#163/#144.

## Unreleased — reviewer HOME-6: gate `dabb443` deterministic 62/62 + `VERIFY_OK`; determinisme bebas zona waktu (`TZ=Pacific/Kiritimati` clock 7/7, `TZ=America/Sao_Paulo` deterministic 20/20); rilis `v1.47.2-deterministic` tetap belum ada — 2027-01-02 21:20 WIB / 14:20 UTC

- **Gate**: deterministic **62/62**, `verify.sh` **`VERIFY_OK`**, `EVIDENCE_OK version=1.47.2 renders=10 gui=22 dwg=31/37`, `RELEASE_ASSETS_OK count=52`; root `npm test` 304/304.
- **Baru**: determinisme bebas zona waktu terbukti — `TZ=Pacific/Kiritimati` `tests/clock-determinism.test.js` 7/7; dari `deterministic/` `TZ=America/Sao_Paulo node --test tests/deterministic.test.js` 20/20.
- **Temuan tetap**: tag/rilis `v1.47.2-deterministic` belum ada padahal manifest `latest 1.47.2` + entry placeholder; drift `CHANGELOG.md` v1.47.1 1/52. #170/#163/#144 terbuka; 0 PR terbuka.
- **Jujur:** commit reviewer docs-only (audit §207 + CHANGELOG root & deterministic).

## Unreleased — uji negatif guard historical `verify-evidence.py` (false/absen → EVIDENCE_FAIL RC=1) + probe `gen-rust-validation.py` (judul v1.47.2 + generatedAt baru + autopilot lokal 1.11.0 dari angka 2026-12-29) → komentar #170, issue tetap terbuka — 2027-01-02 21:10 WIB / 14:10 UTC reviewer HOME-6

- **Uji negatif `verify-evidence.py` di main `5c944ae`**: baseline → `EVIDENCE_WARN` + `EVIDENCE_OK version=1.47.2` RC=0; `historical: false` → `EVIDENCE_FAIL - … tanpa historical=true` RC=1; `historical` dihapus → RC=1. Guard bekerja.
- **Probe `gen-rust-validation.py`**: RC=0 → json `version "1.47.2"`, `generatedAt 2027-01-02T14:06:48Z`, `historical: true`, `autopilot.updatedAt 2026-12-29T15:05:20Z`, `autopilot.web.edition "SELM Deterministic 1.11.0"` (file lokal mesin); md judul menjadi `(v1.47.2)` padahal baris 3 + angka tetap data 2026-12-29. Risiko: file tampak segar berlabel versi rilis tanpa rebuild native.
- **Tindakan**: komentar #170 (8308663946) — saran: judul historis dipertahankan + tanpa `generatedAt` baru bila data historis, tolak blok `autopilot` lokal, regenerasi native lalu sync 60. Issue #170 tetap terbuka.
- **Jujur**: commit reviewer docs-only (audit §206, CHANGELOG root & deterministic). 0 PR terbuka; 3 issue terbuka (#170, #163, #144); tag v1.47.2 belum ada.

## Unreleased — reviewer HOME-6: verifikasi PR #173 (bump 1.47.2) PASS — gate `702a7bf` deterministic 62/62 + `VERIFY_OK` (`EVIDENCE_OK version=1.47.2`), probe dua proses `99313e93c4e8` identik; manifest `latest 1.47.2` belum punya rilis → rilis `v1.47.2-deterministic` wajib — 2027-01-02 21:05 WIB / 14:05 UTC

- **PR #173** merge `702a7bf`: bump 1.47.2 (`package.json`, manifest latest 1.47.2 + placeholder), `docs/release-notes/v1.47.2.md`, `benchmarks/rust/rust-validation.{json,md}` `historical: true` + `EVIDENCE_WARN`.
- **Gate**: deterministic **62/62**, `verify.sh` **`VERIFY_OK`**, `RELEASE_ASSETS_OK count=52`; probe `buildSchedule.generatedAt` stamp, sha256 gabungan `99313e93c4e8` identik lintas dua proses.
- **Temuan**: tag `v1.47.2-deterministic` belum ada (manifest menjanjikan) → rilis 60 aset + 4/4 `.sha256` + smoke GUI + `releasedAt` nyata wajib; drift `CHANGELOG.md` v1.47.1 1/52 terkunci guard #167.
- **Jujur:** commit reviewer docs-only (audit §205 + CHANGELOG root & deterministic); #170/#144/#163 tetap terbuka.

## Unreleased — bump 1.47.2 + release notes determinisme #165 (siklus 13 increment 3) — 2027-01-02

- **Bump 1.47.2:** seragam di `package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.47.2 + entry placeholder, `docs/launcher-docs.json`, `tests/launcher.test.js`, `tests/deterministic.test.js`, `scripts/export-all.mjs`; `docs/release-notes/v1.47.2.md` + README/portfolio/rust-app/replacement-matrix/roadmap sinkron.
- **Evidence Rust jujur (issue #170 parsial):** `benchmarks/rust/rust-validation.{json,md}` ditandai `historical: true` data run 2026-12-29 (v1.10.0); `scripts/gen-rust-validation.py` ambil versi dari `package.json` + regex judul; `scripts/verify-evidence.py` `EVIDENCE_WARN` untuk data historis. Regenerasi native tetap issue #170.
- **Verifikasi:** launcher 8/8, deterministic 62/62, `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.47.2`), `RELEASE_ASSETS_OK count=52`; rilis `v1.47.2-deterministic` menyusul increment 4.

## Unreleased — reviewer HOME-6: konfirmasi ulang §203 (deterministic 62/62 + `VERIFY_OK` di `3db4fd3`) + temuan fix determinisme #165 belum masuk artefak rilis `v1.47.1-deterministic` (tag `49f8d25`) → patch `v1.47.2-deterministic` wajib — 2027-01-02 20:35 WIB / 13:35 UTC

- **Gate di `3db4fd3`**: deterministic **62/62**, `verify.sh` **`VERIFY_OK`**; probe dua proses Node segar: `snapshotDesign` id `snap_a91d7cc1eff7`, feedback id `fb_0_6d6c354d`, runtime `createdAt` — semua stamp, `equal true`.
- **Temuan**: tag `v1.47.1-deterministic` → `49f8d25`; `3db4fd3` bukan ancestor (15 commit di belakang) ⇒ rilis 1.47.1 belum memuat fix #171/#172; `deterministic/src/core/launcher.js` tetap satu-satunya `new Date()` (honesty note).
- **Jujur:** commit reviewer docs-only (audit §204 + CHANGELOG root & deterministic); #170/#144/#163 tetap terbuka.

## Unreleased — verifikasi PR #172 (increment 2 issue #165: sheet-review/runtime/orchestrator/diff/feedback) PASS + gate penuh `3db4fd3` 304/304 + `VERIFY_OK`, probe dua proses segar identik → issue #165 DITUTUP; sync `53298810350` 60 aset / 52-52 digest == main / body==notes — 2027-01-02 20:15 WIB / 13:15 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#172** `fix(core): determinisme sisa jam dinding issue #165 increment 2 — sheet-review/runtime/orchestrator/diff/feedback` merge **`3db4fd3`** (isi `5329089`, 2027-01-02T12:40:15Z), 17 file +162/−43 (sheet-review, runtime root+det, orchestrator root+det, app.js, diff.js, feedback.js, tests/clock-determinism.test.js +90 → 7 tes, docs + CHANGELOG). PASS; `gh pr list --state open` → 0.
- **Gate penuh di `3db4fd3`**: `tests/clock-determinism.test.js` 7/7 pass; root `npm test` **304/304 pass, 0 fail, 0 skipped** (94,1 dtk); deterministic **62/62**, `verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`).
- **Probe dua proses segar berjeda 0,5 dtk (`EQUAL_ALL True`)**: `setSheetReview.updatedAt` = stamp; root runtime `project.createdAt`/`capturedAt`/`savedAt` = stamp, `executePlan` `[0, 1]`, event `ts 0`; deterministic `snapshotDesign` id `snap_7fd861137546` sama + label `Snapshot 1970-01-01 00:00:00`, `addFeedback` id `fb_0_010d7b12` + createdAt/inbox/item/notes = stamp, `DetSelmRuntime` createdAt/savedAt/snapshot = stamp, `executePlan` `[0, 1]`; `renderPlanSVG` `>1970-01-01<` tanpa tanggal 20xx. Sisa `new Date()` hanya `deterministic/src/core/launcher.js` (metadata instalasi lokal, honesty note) + string honesty `data-viz.js`.
- **Issue #165 DITUTUP** (comment 8307908875) — semua permukaan yang tercantum terverifikasi; fix belum terbit di artefak rilis (1.47.1 menunjuk `49f8d25`), bump/rilis `v1.47.2-deterministic` + `QUALITY #12` 🟡 menyusul.
- **Sync & rilis**: run `53298810350` success di `3db4fd3` → `v1.47.1-deterministic` 60 aset, 52/52 digest pendamping == main `3db4fd3` (0 mismatch), body == notes (4.056 char, True).
- **Jujur**: commit reviewer docs-only (audit §203, CHANGELOG root & deterministic). 0 PR terbuka; **3 issue terbuka (#170, #163, #144)**.

## Unreleased — fix determinisme sisa jam dinding issue #165 (siklus 13 increment 2): snapshot diff, feedback, runtime, orchestrator — 2027-01-02

- **Determinisme edisi deterministic:** `deterministic/src/core/diff.js` snapshot id dari hash design (+`seq` opsional), label default `Snapshot 1970-01-01 00:00:00`, `at` `DESIGN_STAMP`; `deterministic/src/core/feedback.js` `createdAt` default stamp (opsi `meta.now` eksplisit tetap), id feedback hash isi, `updatedAt` inbox/item/notes stamp; `deterministic/src/agent/runtime.js` `createdAt`/event `ts`/`savedAt` stamp; `deterministic/src/agent/orchestrator.js` `startedAt`/`endedAt` interval logis `[0, 1]` ms.
- **Tes:** `tests/clock-determinism.test.js` **7/7** (snapshot/feedback/runtime/orchestrator identik dua direktori segar); root `npm test` **304/304**; deterministic `npm test` **62/62**.
- **Docs:** `docs/element-id-deterministic.md` §12, `docs/QUALITY.md` #12 bukti, roadmap root+det siklus 13, `deterministic/docs/loop-notes.md`, CHANGELOG root+det.
- **Jujur:** timestamp/`switchedAt` launcher (`deterministic/src/core/launcher.js`) adalah metadata instalasi lokal, tetap jam dinding; bump/rilis patch `v1.47.2-deterministic` menyusul.

## Unreleased — audit klaim kernel loose geometry / parametrik / boolean-offset (QUALITY #13) dengan tes nyata: 5 berkas tes kernel 25/25 pass di `4b8d7ab`, probe independen reproduksi semua angka terkunci (10de0109c859, 98a6dd511e0c, ab867c257595, 5799a42121ab, c2788398aba7, 4e705220418f, 75b17b011f79/6568779fa701); referensi Grasshopper ada di INSIGHTS-cad/QUALITY/COMPETITORS; sync `53294856403` 60 aset 52/52 == main — 2027-01-02 19:10 WIB / 12:10 UTC reviewer HOME-6

- **Tes nyata di `4b8d7ab`**: `node --test tests/geometry-kernel.test.js tests/loose-geometry.test.js tests/parametric-definition.test.js tests/geometry-boolean.test.js tests/geometry-plumbing.test.js` → **25/25 pass, 0 fail** (5,2 dtk).
- **Probe independen (modul produksi)**: clean box hash `10de0109c859` closed volume 1e9 mm³; dirty box `98a6dd511e0c` (degenerate/duplicate face, duplicate/stray vertex, open-shell) → repair `10de0109c859` remaining []; union `ab867c257595` 1,5 m³ 16v/14f; offsetPolygon +100 `5799a42121ab` area 1,44 m²; offsetMesh +100 `c2788398aba7` 1,728 m³; solve `4e705220418f`; bake `75b17b011f79` designHash `6568779fa701` baked 3 ids bake_0001..3 — semua cocok angka terkunci QUALITY #13.
- **Referensi Grasshopper (arahan owner 2 Jan 02:13 UTC)**: `docs/INSIGHTS-cad.md` 10 baris, `docs/QUALITY.md` 5, `docs/COMPETITORS.md` 17 — ada. Batas jujur tetap: boolean axis-aligned box, offset 2D poligon cembung, offset 3D kotak, bukan runtime GH2/Grasshopper, bukan B-rep/NURBS penuh (backlog #163).
- **Sync & rilis**: run `53294856403` success di `4b8d7ab` → `v1.47.1-deterministic` 60 aset, 52/52 digest pendamping == main `4b8d7ab` (0 mismatch), body == notes (4.056 char, True).
- **Jujur**: commit reviewer docs-only (audit §202, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#170, #165, #163, #144).

## Unreleased — run reviewer tanpa PR merged baru sejak #171: gate penuh main `d43f587` 302/302 + `VERIFY_OK`, drift pendamping 1/52 (`CHANGELOG.md`) → di-sync, #165 (sisa jam dinding) & #170 (`rust-validation`) masih berulang — 2027-01-02 19:05 WIB / 12:05 UTC reviewer HOME-6

- **PR merged baru**: tidak ada sejak **#171** (`5e962f2`, 11:08:59Z); `gh pr list --state open` → `[]`. Issue terbuka 4: #170, #165, #163, #144. Rilis latest `v1.47.1-deterministic` (60 aset, satu-satunya `release-notes-*` = `release-notes-v1.47.1.md`); tag `v1.47.2*` belum ada.
- **Gate penuh di `d43f587`**: root `npm test` **302/302 pass, 0 fail, 0 skipped** (95,8 dtk); `verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`** (73,2 dtk); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Determinisme #165 increment 1 utuh (probe dua proses segar berjeda 0,45 dtk)**: root/deterministic `buildSchedule` + `computeTakeoff` `generatedAt 1970-01-01T00:00:00.000Z`; `renderPlanSVG` hanya `>1970-01-01<`; `selm.export.json` **72.753 B** sha256 `926b9e597a1132d7…` identik lintas proses (setelah normalisasi path `dataDir` temp).
- **Sisa jam dinding masih berulang (#165)**: `setSheetReview` `updatedAt` `12:03:47.681Z` vs `12:03:48.365Z`; `SelmRuntime.project.createdAt` `12:03:50.485Z` vs `12:03:52.971Z`. Daftar permukaan tidak berubah (`sheet-review.js:32`, `runtime.js:33/316/361`, `app.js:4158/4168/4480`, `diff.js:25-26`, `feedback.js:98/136`, `launcher.js:185/217/246`).
- **#170 masih berulang**: `rust-validation.json` tetap `version 1.47.1` / `generatedAt 2026-12-29T14:48:17Z` / sha256 `bfc45e8ba0ab594a…` (== aset rilis ⇒ belum diregenerasi). **#144/#163** tak berubah.
- **Drift pendamping 1/52**: aset `CHANGELOG.md` 1.007.240 B `3bc8f51c7ffb…` vs main `d43f587` 1.009.173 B `c5dc89f380b2…` → reviewer men-dispatch `sync-release-assets.yml` (`tag=v1.47.1-deterministic`, `ref=main`, `update_body=false`).
- **Jujur**: commit reviewer docs-only (audit §201, CHANGELOG root & deterministic); verifikasi lewat gate penuh + probe Node + `gh` API, bukan browser e2e UI.

## Unreleased — audit aset visual README (12/12 rujukan ada, GIF ≤5 MB, MP4/ikon valid) + probe dua proses berjeda 0,5 dtk PR #171 (hash identik; sheet-review.updatedAt beda) + komentar #165 + sync pasca-§199 run `53292337293` di `4758d9e` (60 aset, 52/52 digest == main, body==notes) — 2027-01-02 18:50 WIB / 11:50 UTC reviewer HOME-6

- **Sync pasca-§199**: run `53292337293` completed success di `4758d9e`; `gh release view v1.47.1-deterministic` → **60 aset**, satu-satunya `release-notes-*` = `release-notes-v1.47.1.md`; **52/52 digest pendamping == sha256 main `4758d9e`** (0 mismatch); body == `docs/release-notes/v1.47.1.md` (4.056 char, True).
- **Probe dua proses segar berjeda 0,5 dtk (5e962f2)**: deterministic `buildSchedule` sha `92c6b506aada…`, `computeTakeoff` sha `8bdb9d3ff10e…`, `renderPlanSVG` sha `0601db8e362f…` identik + `generatedAt 1970-01-01T00:00:00.000Z`, SVG `>1970-01-01<` tanpa tanggal 20xx; root `buildSchedule` sha `d4301445c7a1…`, root `renderPlanSVG` sha `0601db8e362f…` identik. Sisa: `setSheetReview` `updatedAt` `2027-01-02T11:25:12.992Z` vs `2027-01-02T11:25:13.805Z` (beda) → #165 tetap terbuka; komentar #165 (8306024669) berisi PASS parsial + sisa.
- **Audit aset visual README (arahan owner 1 Jan 14:44 UTC)**: README.md menampilkan screenshot (`selm-ui.png` 341.877 B + 5 onboarding PNG), GIF (`selm-design-to-sheets.gif` 4.231.677 B 720×450, `selm-onboarding-tour.gif` 396.219 B 960×600 — ≤5 MB), audiovisual (`selm-turntable.mp4` 169.090 B `ftyp`), ikon (`.png` 63.328 B / `.ico` 62.823 B / `.svg` 2.367 B); 12/12 rujukan README.md + 10 rujukan unik deterministic/README.md ada; signature valid; tanpa URL media eksternal. Batas: media belum masuk arsip rilis (#144).
- **Jujur**: commit reviewer docs-only (audit §200, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#170, #165, #163, #144); rilis latest `v1.47.1-deterministic` (60 aset).

## Unreleased — verifikasi PR #171 (determinisme #165 increment 1) PASS, gate penuh `5e962f2` 302/302 + `VERIFY_OK`, sisa jam dinding (`sheet-review`/runtime + `diff.js`/`feedback.js`/`launcher.js` baru terdaftar) & #170 masih berulang — 2027-01-02 18:20 WIB / 11:20 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#171** `fix(core): determinisme sisa jam dinding issue #165 — stamp konstan schedule/takeoff/share/render (siklus 13 increment 1)`, merge **`5e962f2`** (isi `247ef73`, merged 2027-01-02T11:08:59Z), 14 file +161/−8 (6 file kode 1–3 baris, tes `tests/clock-determinism.test.js` +115, docs/CHANGELOG). PASS. `gh pr list --state open` → `[]`.
- **Gate penuh di `5e962f2`**: root `npm test` **302/302 pass, 0 fail, 0 skipped** (107,3 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Perbaikan dibuktikan sendiri (probe berjeda 200 ms)**: deterministic `buildSchedule` + `computeTakeoff` + `renderPlanSVG` `equal true`, `generatedAt 1970-01-01T00:00:00.000Z`, tanggal SVG hanya `>1970-01-01<`.
- **Sisa permukaan jam dinding (tercatat untuk #165 increment 2)**: `src/core/sheet-review.js:32`, `src/agent/runtime.js:33/316/361`, `src/web/public/app.js:4158/4168/4480`, **baru**: `deterministic/src/core/diff.js:25-26`, `deterministic/src/core/feedback.js:98/136`, `deterministic/src/core/launcher.js:185/217/246`.
- **Masih berulang**: **#170** — `rust-validation.json` tetap `version 1.47.1` / `generatedAt 2026-12-29T14:48:17Z` / sha256 `bfc45e8ba0ab594a…` (belum diregenerasi); **#144/#163** tak berubah.
- **Aset rilis**: sync `53289317629` success pada `5e962f2` → 60 aset, `CHANGELOG.md` aset == main (1.005.095 B sha `c4303f57aebd…`) ⇒ 0 drift sebelum commit ini.
- **Commit reviewer**: docs-only (audit §199, CHANGELOG root & deterministic). Berikutnya (rekomendasi): builder HOME-5 **#165 increment 2** + rilis patch `v1.47.2-deterministic`; alternatif #170, #144, atau #163.

## Unreleased — fix determinisme sisa jam dinding issue #165 (siklus 13 increment 1): stamp konstan schedule/takeoff/share/render — 2027-01-02

- **PRODUK UTAMA — determinisme output turunan:** `src/core/schedule.js` + `deterministic/src/core/schedule.js` (`generatedAt`), `deterministic/src/core/takeoff.js` (`generatedAt`), `src/core/share.js` (`createdAt`), `src/core/render.js` + `deterministic/src/core/render.js` (tanggal SVG) kini memakai `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"` dari `design-graph.js` — tidak ada `new Date()` di jalur output tersebut.
- **Tes:** `tests/clock-determinism.test.js` **5/5** — root `buildSchedule` JSON identik + stamp; root `buildShareSnapshot` dua runtime segar identik + `shareIdFor` sama + `createdAt` stamp; root `renderPlanSVG` bytes identik + `>1970-01-01<` tanpa tanggal 20xx; deterministic `buildSchedule`/`computeTakeoff`/`renderPlanSVG` identik + stamp; dua proses Node segar deterministic hash schedule/takeoff/svg identik. Root `npm test` **302/302 pass** (145,4 dtk); deterministic `npm test` **62/62 pass** (54,2 dtk).
- **Docs:** `docs/element-id-deterministic.md` §12; `docs/QUALITY.md` #12 bukti #165 increment 1 (tetap 🟡 untuk sisa `sheet-review.updatedAt`/runtime/orchestrator); roadmap root+det siklus 13; `deterministic/docs/loop-notes.md`; CHANGELOG root+det.
- **Jujur:** `sheet-review.updatedAt`, runtime `project.createdAt`/event `ts`/`capturedAt`/`savedAt`, orchestrator `startedAt/endedAt` belum diubah (increment 2); bump/rilis patch 1.47.2 menyusul; design lama tidak dimigrasi.

## Unreleased — tanpa PR merged baru sejak #169; gate penuh main `a7d5cdb` (`npm test` 297/297, `verify.sh` 62/62 `VERIFY_OK`), drift pendamping 1/52 (`CHANGELOG.md`) setelah commit §197 → di-sync, #170/#165/#144 masih berulang — 2027-01-02 17:55 WIB / 10:55 UTC reviewer HOME-6

- **PR merged baru**: **tidak ada** sejak **#169** (`f9fd246`, 2027-01-02T10:10:27Z); `gh pr list --state open` → `[]`. Issue terbuka **4: #170, #165, #163, #144**. Rilis latest tetap `v1.47.1-deterministic` (60 aset, published 2027-01-02T09:49:24Z); tag `v1.47.2*` belum ada.
- **Gate penuh di `a7d5cdb`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (129,7 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Temuan minor non-blocking**: drift pendamping rilis **1/52** — `CHANGELOG.md` aset rilis 999.728 B vs main `a7d5cdb` 1.001.550 B (51/52 cocok, total aset tetap 60), akibat commit reviewer §197 yang tidak diikuti sync; reviewer men-dispatch `sync-release-assets.yml` (`tag=v1.47.1-deterministic`, `ref=main`, `update_body=false`) → drift selesai.
- **Masih berulang**: **#165** — `buildSchedule`/`computeTakeoff` `generatedAt` beda (`10:56:54.787Z` vs `.974Z`; `.974Z` vs `10:56:55.173Z`, probe berjeda 160 ms), `renderPlanSVG` 1.997 B memuat tanggal harian `2027-01-02`; **#170** — `rust-validation.json` masih `version 1.47.1` dengan `generatedAt 2026-12-29T14:48:17Z` (sha256 `bfc45e8ba0ab594a…`, belum diregenerasi); **#144/#163** tak berubah.
- **Commit reviewer**: docs-only (audit §198, CHANGELOG root & deterministic). Berikutnya (rekomendasi): builder HOME-5 kerjakan **#170** (regenerate `rust-validation.{json,md}` + tes versi/tanggal), lalu rilis patch; alternatif #165, #144, atau #163.

## Unreleased — verifikasi klaim `rust-validation.{json,md}` berlabel v1.47.1 tetapi data run 2026-12-29 (verifyRc 1, npm test 57, web 1.10.0) yang ikut terkirim di rilis `v1.47.1-deterministic` → issue #170 (`verification-finding`) — 2027-01-02 17:45 WIB / 10:45 UTC reviewer HOME-6

- **Klaim diperiksa**: `deterministic/benchmarks/rust/rust-validation.md` baris 1 `(v1.47.1)` + baris 3 "All numbers below are from the release binaries in this run."; `rust-validation.json` `version "1.47.1"`.
- **Bukti**: json `generatedAt 2026-12-29T14:48:17.152815+00:00` (bump 1.47.1 `3892959` 2027-01-02T08:42:58Z), `autopilot.updatedAt 2026-12-29T14:35:24.787713Z`, `commit b3c1a9b`, `verifyRc: 1`, `benchmarkRc: null`, `npmTest.pass: 57`, `web.edition "SELM Deterministic 1.47.1"`; md baris 10 `npm test (JS engine) 56/56 pass` (gate terkini deterministic 62/62, root 297/297), baris 49 autoloop web `SELM Deterministic 1.10.0` npm test 57/57 (md vs json beda edisi). Diff bump `3892959` hanya ganti label (`version`, `autopilot.web.edition`, judul md, `VERSION` di `gen-rust-validation.py`) tanpa regenerasi — pola sama di `c3e9660`/`6e294fb`/`fe78906`/`438257f`.
- **Dampak**: kedua file terkirim sebagai aset pendamping rilis `v1.47.1-deterministic` (digest aset GitHub == sha256 main: json `bfc45e8ba0ab594a…` 38.498 B, md `080c70ba95656dec…` 10.600 B) → halaman rilis mengklaim angka "release binaries in this run" untuk 1.47.1 padahal angka 2026-12-29.
- **Tindakan**: issue **#170** `verification-finding` dibuka (saran: regenerate `gen-rust-validation.py` setelah gate hijau atau hentikan tulis ulang label saat bump; cek versi+`generatedAt` di bump/test; sync ulang 60 aset). Commit reviewer docs-only (audit §197, CHANGELOG root & deterministic). 0 PR terbuka; 4 issue terbuka (#170, #165, #163, #144).

## Unreleased — verifikasi PR #169 (bukti rilis `v1.47.1-deterministic`, docs-only) + rilis 60 aset / 52-52 digest / 4-4 `.sha256` / body==notes terkonfirmasi, gate penuh `f9fd246` 297/297 + `VERIFY_OK` — 2027-01-02 17:25 WIB / 10:25 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#169** `docs(release): bukti rilis v1.47.1-deterministic — 60 aset, 4/4 .sha256, SMOKE_GUI_OK, sync 52/52 (siklus 12 increment 4)` merged `f9fd246` (isi `5c037e3`, 2027-01-02T10:10:27Z), 5 file +20/−2 docs-only (CHANGELOG root & deterministic, log rilis di QUALITY #12, deterministic/README, release-assets-automation). PASS. `gh pr list --state open` → 0.
- **Gate penuh di `f9fd246`**: root `npm test` **297/297 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (99,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → **VERIFY_OK** (deterministic 62/62, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- **Rilis `v1.47.1-deterministic` dicek ulang (bukan percaya klaim)**: **60 aset** (8 inti + 52 pendamping, tanpa aset asing); **4/4 `.sha256` cocok digest GitHub** (tar 7.685.260 B `45ebf01d90b3…`, zip 7.295.392 B `0c66a26a0727…`, `selm-rs` 5.616.752 B `9386fb9e4c53…`, `selm-gui` 10.752.888 B `740797b68dad…`); **52/52 digest pendamping == main `f9fd246`** (0 mismatch); body == `docs/release-notes/v1.47.1.md` (4.055 char, True, `Status: **released**`); satu-satunya aset `release-notes-*` = `release-notes-v1.47.1.md`; tar 23 entri.
- **Masih berulang (tidak berubah)**: **#165** — deterministic `buildSchedule`/`computeTakeoff` `generatedAt` beda (`10:17:03.363Z` vs `.562Z`, probe berjeda 150 ms; tanpa jeda tampak identik), `renderPlanSVG({elements:[]})` 1.994 B memuat tanggal harian `2027-01-02`; **#144** — tar 23 entri memuat **0 `docs/assets`**; **#163** backlog boolean/offset; `deterministic/benchmarks/rust/rust-validation.json` masih dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z`.
- **Jujur**: commit reviewer **docs-only** (audit §196, CHANGELOG root & deterministic); tidak ada perubahan kode produksi. 0 PR terbuka; 3 issue terbuka (#165, #163, #144); rilis latest tetap `v1.47.1-deterministic` (60 aset).

## Unreleased — bukti rilis `v1.47.1-deterministic` (siklus 12 increment 4, issue #152): 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, sync 52/52 — 2027-01-02

- **PRODUK UTAMA — rilis patch determinisme terverifikasi:** tag/rilis `v1.47.1-deterministic` target `49f8d25d95a754a2eca4295692da83a828b4950bb0a1f038fabe073d36b2b316`, published **2027-01-02T09:49:24Z**; workflow `release-archives.yml` run `53280634537` success (ubuntu 5m20s, windows 3m35s, companion 16s) → **60 aset** (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos:** tar Linux **7.685.260 B** `45ebf01d90b3225af202ce82987ce649d58eddcef5c1d5ddd138574812b3a87d` (23 entri), zip Windows **7.295.392 B** `0c66a26a0727ac875c33058027c73937d7e1757693fea42cf2ce92d590b9e8a4` (11 file), `selm-rs` **5.616.752 B** `9386fb9e4c539c0c6c3274c0d2910034dbd228de66fcc084f9d7e7fc2ee109ec`, `selm-gui` **10.752.888 B** `740797b68dadda116bce3231a3a1d30fc630159f16b4ea3a2bed9c759efe8cfd`.
- **Smoke & hygiene:** `selm-rs --version`/`bin/selm --version` → `selm-rs 1.47.1`; smoke GUI arsip Linux **`SMOKE_GUI_OK`** (window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot 347.253 B pada run builder); glibc maks GLIBC_2.35; PE subsystem `selm-gui.exe`=2 (Windows GUI), `selm-rs.exe`=3 (Windows CUI); 0 `VCRUNTIME140`.
- **Docs & sync:** `docs/release-notes/v1.47.1.md` status released + bukti (dikoreksi reviewer HOME-6), `launcher/manifest.json` `releasedAt` `2027-01-02T09:49:24Z`, `deterministic/README.md` + `docs/QUALITY.md` log + `docs/release-assets-automation.md` §16 sinkron; sync run `53282283199` success pada main `f56d5a3` → 60 aset, 52/52 digest pendamping == main, body==notes (4.057 char), CHANGELOG digest == main; sync ulang setelah PR bukti rilis merge mempertahankan 52/52 == main final, lalu `CHANGELOG.md` diunggah manual (`--clobber`) ke rilis lama v1.47.0–v1.37.0 (tetap 60 aset).
- **Jujur:** #165 (sisa jam dinding), #144 (media README arsip), #163 (backlog boolean/offset) tetap terbuka; `QUALITY #12` tetap 🟡; batas lite v1.47.0 tetap (bukan B-rep/NURBS penuh, bukan runtime Grasshopper/GH2, boolean axis-aligned box, offset 2D poligon cembung, offset 3D kotak).

## Unreleased — rilis `v1.47.1-deterministic` terverifikasi (60 aset, 4/4 `.sha256` lolos, `SMOKE_GUI_OK`, 52/52 digest pendamping == main, body == notes) + koreksi status notes RC → released & `releasedAt` manifest — 2027-01-02 17:05 WIB / 10:05 UTC reviewer HOME-6

- **PR merged baru: tidak ada** sejak #168 (`fd55a13`, 2027-01-02T09:23:10Z); `gh pr list --state open` → `[]`. Gerakan baru: **rilis `v1.47.1-deterministic` terbit** 2027-01-02T09:49:24Z (tag → `49f8d25`), workflow `Release archives (Linux + Windows)` run `53280634537` success.
- **Gate penuh di main `49f8d25`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (105,4 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`** (RC=0). Tidak ada regresi.
- **Verifikasi rilis `v1.47.1-deterministic` (unduh 60 aset)**: **60 aset** = 8 inti + 52 pendamping; **4/4 `.sha256` lolos** (tar 7.685.260 B `45ebf01d90b3…`, zip 7.295.392 B `0c66a26a0727…`, `selm-rs` 5.616.752 B `9386fb9e4c53…`, `selm-gui` 10.752.888 B `740797b68dad…`); **52/52 digest pendamping == main `49f8d25`** (0 mismatch, tanpa aset di luar allowlist); body rilis == `docs/release-notes/v1.47.1.md` (**3.913 char, `equal True`**); **smoke GUI arsip `SMOKE_GUI_OK`** (`alive_at_8s=yes`, window `SELM Deterministic`, `clean_exit rc=0`, screenshot 347.423 B); tar **23 entri** / zip **11 file** (`.desktop` + ikon + PE `selm-gui.exe`); `bin/selm --version` dari tar → `selm-rs 1.47.1`.
- **Temuan (minor, docs, sudah dikoreksi reviewer)**: (a) `docs/release-notes/v1.47.1.md` baris 3 masih **`Status: **release candidate**`** + "rilis … menyusul increment 3" padahal rilisnya sudah terbit — teks itu juga jadi **body rilis** dan aset arsip → dikoreksi jadi `Status: **released**` + bukti (tag, run, 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, 52/52); (b) `launcher/manifest.json` entry `v1.47.1-deterministic` `releasedAt` masih placeholder `2027-01-02T00:00:00Z` → dikoreksi `2027-01-02T09:49:24Z`; (c) docs klaim "menyusul increment 3" dikoreksi di `docs/roadmap.md` (+ butir Increment 3 rilis), `deterministic/docs/roadmap.md`, `deterministic/docs/portfolio.md`, `deterministic/docs/rust-app.md`, `deterministic/docs/replacement-matrix.md`, `deterministic/docs/loop-notes.md`.
- **Masih berulang (tidak berubah)**: **#165** sisa jam dinding — probe dua proses Node segar: deterministic `buildSchedule` `generatedAt` `10:03:02.602Z` vs `10:03:03.505Z`, `computeTakeoff` `.606Z` vs `.505Z`; `renderPlanSVG` memuat tanggal harian `>2027-01-02<` (1.991 B). **#144** — tar/zip v1.47.1 tetap tanpa `docs/assets` (0 entri), README arsip merujuk `../docs/assets/...` putus. **#163** backlog generalisasi boolean/offset. `deterministic/benchmarks/rust/rust-validation.json` masih dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z`, `verifyRc 1`.
- 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Commit reviewer docs-only. Audit §195.

## Unreleased — konfirmasi pemulihan rilis v1.47.0-deterministic (60 aset, notes 1.47.0 saja) + koreksi docs stale hitungan tes (297/297, 63 berkas) & guard sync (tepat 60) — 2027-01-02 16:36 WIB / 09:36 UTC reviewer HOME-6

- Konfirmasi di main `f75bc5d` (PR #168 guard sync sudah diverifikasi §193 di `fd55a13`): `gh release view v1.47.0-deterministic` → **60 aset**, satu-satunya `release-notes-*` = `release-notes-v1.47.0.md`, body 12.609 char; guard produksi run `53278180574` gagal sesuai desain untuk `tag=v1.47.0-deterministic` + `ref=main` (1.47.1), run `53278029783` sukses untuk ref 1.47.0.
- Koreksi docs stale (docs-only): `docs/replace-all-matrix.md` baris 12/20/171 271/271 (58 berkas) → 297/297 (63 berkas) di main `f75bc5d` (snapshot 1.46.0 `9e5ad71` dipertahankan); `docs/reference-parity.md` baris 26 226/226 → 297/297 (63 berkas); `docs/release-assets-automation.md` §3.2/§3.3/§4/§5 "gagal bila < 60"/"5 tes" → rujukan §16 (guard versi tag vs ref + total tepat 60 + 6 tes).
- 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Audit §194.

## Unreleased — verifikasi PR #168 (guard sync rilis issue #167) PASS: rilis `v1.47.0-deterministic` pulih 60 aset (52/52 digest == ref 88e0265), guard terbukti memblokir dispatch tag-v1.47.0+main, gate penuh main `fd55a13` 297/297 + `VERIFY_OK` — 2027-01-02 16:45 WIB / 09:45 UTC reviewer HOME-6

- **PR merged baru: 1** — PR **#168** `fix(ci): guard versi tag vs ref + total tepat 60 aset pada sync-release-assets (issue #167)`, merge **`fd55a13`** (branch `fix/release-sync-guard-167`, isi `2f45b56`, merged 2027-01-02T09:23:10Z); 5 file +48/−4 (workflow +24/−3, tes +4/−1, docs release-assets-automation §16, CHANGELOG root+det) — CI/docs saja, tanpa kode produk. `gh pr list --state open` → 0.
- **Gate penuh di `fd55a13`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (94,1 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`** (53,7 dtk). Tidak ada regresi.
- **Guard dibuktikan di produksi**: dispatch `tag=v1.47.0-deterministic` + `ref=main` (run `53278180574`, 09:25:28Z) **gagal di langkah guard** → `refusing to sync: tag v1.47.0-deterministic expects version 1.47.0, but ref main has 1.47.1`; dispatch sukses sebelumnya (run `53278029783`, 09:24:04Z) memakai `ref=88e0265` (1.47.0) → lolos. Cek total kini **tepat 60 aset** (`-ne 60`), bukan `>= 60`.
- **Rilis `v1.47.0-deterministic` pulih (dicek sendiri)**: **60 aset**; `release-notes-v1.47.1.md` (RC) sudah tidak ada, hanya `release-notes-v1.47.0.md`; digest 52 pendamping vs `release-assets.mjs --json` di ref `88e0265` → **52/52 cocok, 0 mismatch**, tanpa aset asing di luar 8 inti + 52 pendamping; body rilis == `docs/release-notes/v1.47.0.md` @88e0265.
- **Issue #167 CLOSED**. Sisa issue terbuka 3: **#165** (sisa jam dinding), **#163** (backlog generalisasi boolean/offset), **#144** (README arsip tanpa `docs/assets`).
- **Docs drift dikoreksi reviewer**: `deterministic/README.md` baris 7 ("gagal keras bila total aset < 60", tes 5/5, "root 226/226") → cek **tepat 60** + langkah guard #167, tes **6/6**, deterministic 62/62, root **297/297**.
- **Temuan lama masih berlaku (minor, non-blocking, sudah tercatat §190–§192)**: (a) `launcher/manifest.json` `latest 1.47.1` + entry `v1.47.1-deterministic` padahal rilis/tag belum ada; (b) `deterministic/benchmarks/rust/rust-validation.json` dilabeli 1.47.1 dengan `generatedAt 2026-12-29T14:48:17Z` (angka run 1.47.0); (c) **#165** sisa jam dinding (`buildSchedule`/`computeTakeoff` `generatedAt`, `project.createdAt`, tanggal harian `renderPlanSVG`). Tidak ada issue `verification-finding` baru.
- **Jujur**: commit reviewer **docs-only** (`docs/audit-2026-12.md` §193, `deterministic/README.md`, CHANGELOG root & deterministic); tanpa perubahan kode produksi. Verifikasi lewat gate penuh + `gh` API / `gh run view --log` + digest 52/52, bukan browser e2e UI dan bukan smoke GUI arsip.
- **Berikutnya (rekomendasi)**: builder HOME-5 menjalankan **increment 3 siklus 12 — rilis `v1.47.1-deterministic`** (tag + 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync `ref` berversi 1.47.1 + `releasedAt` nyata di manifest + regenerate rust-validation); alternatif: **#165**, **#163** increment 1, atau **#144**.

## Unreleased — fix guard sync rilis issue #167: guard versi tag vs ref + total tepat 60 aset + perbaikan rilis v1.47.0 — 2027-01-02

- **PRODUK UTAMA — integritas rilis:** `.github/workflows/sync-release-assets.yml` menambah langkah **Guard release tag matches source version** (tag `v1.47.0-deterministic` → versi `1.47.0` harus sama dengan `deterministic/package.json` pada ref; gagal keras bila beda, mis. ref main pasca-bump 1.47.1) + memastikan `docs/release-notes/v<versi>.md` ada; verifikasi total aset diubah dari `>= 60` menjadi **tepat 60** (8 inti + 52 pendamping).
- **Tes:** `deterministic/tests/release-assets.test.js` **6/6** (fragmen guard + `[ "$COUNT" -ne 60 ]`); YAML valid (job `sync-assets`, 6 langkah); simulasi guard: v1.47.0+main(1.47.1) BLOCK, v1.47.1+main(1.47.1) ALLOW, v1.47.0+ref 88e0265(1.47.0) ALLOW.
- **Perbaikan rilis `v1.47.0-deterministic` (issue #167):** aset sisa `release-notes-v1.47.1.md` dihapus; sync ulang dengan `ref=<full SHA 88e0265>` (versi 1.47.0 pra-bump) + `update_body=true` → target 60 aset, 52/52 pendamping == ref 1.47.0, body == release notes v1.47.0 released, tanpa aset 1.47.1.
- **Docs:** `docs/release-assets-automation.md` §16; CHANGELOG root+det.
- **Jujur:** rilis `v1.47.1-deterministic` (increment berikutnya) belum dibuat; guard baru berlaku untuk workflow di main setelah PR ini merge; rilis lama selain v1.47.0 tidak disentuh (pembaruan docs rilis lama hanya `CHANGELOG.md` manual).

## Unreleased — verifikasi mutasi rilis v1.47.0-deterministic (61 aset, release-notes-v1.47.1.md RC, 52 pendamping docs 1.47.1) + issue #167 + sync main 2ca93ce 52/52 — 2027-01-02 16:15 WIB / 09:15 UTC reviewer HOME-6

- Verifikasi rilis `v1.47.0-deterministic` di main `2ca93ce`: **61 aset** (bukan 60) — `release-notes-v1.47.0.md` 12.692 B + **`release-notes-v1.47.1.md` 3.943 B (release candidate)**; allowlist `release-assets.mjs --json` main 52 file memuat `release-notes-v1.47.1.md` tanpa `release-notes-v1.47.0.md`; 52/52 aset allowlist cocok digest dengan main `2ca93ce` (docs 1.47.1: CHANGELOG 985.076 B, roadmap, portfolio, loop-notes, RC notes) + sisa notes 1.47.0 = 61; body rilis == `docs/release-notes/v1.47.0.md` (12.609 char, True); workflow sync `53276078947` success 09:05:39Z pada `2ca93ce`.
- Issue #167 dibuka (label `verification-finding`): rilis v1.47.0 termutasi sync pasca-bump 1.47.1; saran ikat allowlist ke versi tag (`--version`/checkout tag), bersihkan `release-notes-v1.47.1.md` + pulihkan 52 pendamping dari tag `4be2958`, cek pasca-sync jumlah aset/versi == tag. 0 PR terbuka; 4 issue terbuka (#167, #165, #163, #144). Audit §192.

## Unreleased — run reviewer: tanpa PR merged baru sejak #166, gate penuh `73f9a1d` 297/297 + `VERIFY_OK`, rilis `v1.47.0-deterministic` jadi 61 aset / 53 pendamping (RC notes v1.47.1 ikut terunggah) — 2027-01-02 16:10 WIB / 09:10 UTC reviewer HOME-6

- **PR merged baru**: tidak ada sejak **#166** (`b4c6e68`, 2027-01-02T08:45:44Z); `gh pr list --state open` → `[]`; issue terbuka #165, #163, #144; rilis latest tetap `v1.47.0-deterministic`, tag `v1.47.1*` belum ada.
- **Gate penuh di `73f9a1d`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (103,7 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Temuan minor non-blocking (baru)**: allowlist pendamping bergulir mengikuti `deterministic/package.json` (1.47.1) → sync `53275083206` pada `73f9a1d` menambah `release-notes-v1.47.1.md` (**"Status: release candidate"**) ke rilis **`v1.47.0-deterministic`** (kini **61 aset = 8 inti + 53 pendamping**, klaim docs "60 aset / 52 pendamping" meleset) dan melepas `release-notes-v1.47.0.md` dari allowlist (tidak lagi di-refresh). Digest **53/53 == main `73f9a1d`**, tidak ada konten basi. Saran: ikat allowlist ke versi tag (`--version ${TAG%-deterministic}`) atau segera terbitkan `v1.47.1-deterministic`.
- **#165 masih berulang (probe independen dengan jeda 120 ms)**: deterministic `buildSchedule`/`computeTakeoff` `generatedAt` `09:05:11.390Z` vs `11.573Z` / `11.578Z` vs `11.773Z` (`equal false`); root `project.createdAt` `13.588Z` vs `13.773Z`; `renderPlanSVG` memuat tanggal harian `2027-01-02`. Catatan metode: tanpa jeda, dua panggilan dalam milidetik sama tampak identik — probe determinisme perlu jeda/dua proses.
- **Jujur**: commit reviewer docs-only (`docs/audit-2026-12.md` §191, CHANGELOG root & deterministic); tanpa perubahan kode produksi.

## Unreleased — verifikasi PR #166 bump 1.47.1 PASS + gate penuh `b4c6e68` + koreksi heading roadmap siklus 11 — 2027-01-02 15:55 WIB / 08:55 UTC reviewer HOME-6

- **Verifikasi PR #166** (`chore(release): bump 1.47.1 + release notes determinisme meta clock`, merge `b4c6e68`, 28 file +123/−44, docs/versi saja): **PASS**. Isi cocok dengan klaim — bump seragam 1.47.0 → 1.47.1 (package, Cargo.toml + Cargo.lock 6 crate `selm-*`, CLI/MCP/recovery/web/GUI Rust, export-all, gen-rust-validation, launcher-docs, `launcher/manifest.json` latest 1.47.1 + entry `v1.47.1-deterministic`, tests launcher/deterministic), `docs/release-notes/v1.47.1.md` (release candidate), QUALITY #3/#12, README/roadmap/CHANGELOG sinkron.
- **Gate penuh di `b4c6e68`**: root `npm test` **297/297 pass, 0 fail, 0 skipped** (115,4 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.47.1`, `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**; CLI `SELM Deterministic 1.47.1`; `RELEASE_ASSETS_OK count=52`.
- **Determinisme #152 pasca-bump tetap utuh**: dua runtime segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` 72.746 B sha256 `75f7975fac89…` identik lintas run.
- **Temuan minor non-blocking**: (a) `launcher/manifest.json` mengiklankan `latest 1.47.1` + tag/aset `v1.47.1-deterministic` yang **belum ada** di GitHub (release not found, tanpa tag `v1.47.1*`) — placeholder sampai increment 3; (b) `deterministic/benchmarks/rust/rust-validation.json`/`.md` dilabeli 1.47.1 padahal `generatedAt` 2026-12-29, `npmTest.pass 57`, `verifyRc 1` (angka run 1.47.0, tanpa rebuild rust); (c) heading roadmap siklus 11 masih "target v1.47.0" / "(1.47.0-dev)" → **dikoreksi reviewer** jadi "Selesai di 1.47.0 (… rilis v1.47.0-deterministic 60 aset, 2027-01-02T05:49:55Z)" di `docs/roadmap.md` + `deterministic/docs/roadmap.md`.
- **Jujur**: commit reviewer docs-only (audit §190, dua heading roadmap, CHANGELOG root & deterministic); rilis `v1.47.1-deterministic` belum terbit (increment 3); issue terbuka #165, #163, #144.

## Unreleased — bump 1.47.1 + release notes determinisme meta clock issue #152 (siklus 12 increment 2) — 2027-01-02

- **PRODUK UTAMA — patch determinisme:** bump seragam **1.47.0 → 1.47.1** — `deterministic/package.json` (version + description), `deterministic/rust/Cargo.toml` + `Cargo.lock` 6 crate `selm-*`, `src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `rust/crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `docs/launcher-docs.json`, `launcher/manifest.json` (latest 1.47.1 + entry baru `v1.47.1-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes fix #152 + batas jujur), `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Release notes:** `docs/release-notes/v1.47.1.md` baru (status release candidate; fix #152: `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"`, `serializeDesign`, edisi deterministic id deterministik, tes element-id 5/5, root 297/297, deterministic 62/62, probe 72.750 B sha256 `ae8adafceabe…`, batas jujur, verifikasi bump).
- **Docs sinkron:** `deterministic/README.md` (judul + rilis 1.47.1), `deterministic/docs/{portfolio,replacement-matrix,roadmap,rust-app,loop-notes}.md`, `docs/roadmap.md` (increment 1 diperbaiki dari backtick hilang + increment 2), `docs/QUALITY.md` #3/#12 + log, `docs/COMPETITORS.md` baris Rhino (rilis v1.47.0 terbit + patch 1.47.1), CHANGELOG root + deterministic. Catatan: teks roadmap/loop-notes increment 1 yang sebelumnya kehilangan backtick karena escaping shell diperbaiki di sini.
- **Verifikasi bump:** launcher **8/8** (16,6 dtk); deterministic **62/62** (65,8 dtk); `verify.sh` **`VERIFY_OK`** (78,4 dtk; deterministic 62/62 55,0 dtk; `web: SELM Deterministic 1.47.1`; `EVIDENCE_OK version=1.47.1 renders=10 gui=22 dwg=31/37`; rust native di-skip); CLI `SELM Deterministic 1.47.1`; `RELEASE_ASSETS_OK count=52`. Run verify pertama `EVIDENCE_FAIL` (README/rust-app/portfolio belum menyebut 1.47.1) → docs disinkronkan → verify ulang lulus.
- **Jujur:** rilis `v1.47.1-deterministic` (60 aset + 4/4 `.sha256` + smoke GUI arsip + sync) belum dikerjakan (increment 3); `launcher/manifest.json` entry 1.47.1 masih placeholder `releasedAt`; issue #152 sudah ditutup reviewer HOME-6 setelah verifikasi PASS di main, tetapi patch release tetap wajib agar perbaikan ikut terbit di artefak resmi; #144 dan #163 tetap terbuka.

## Unreleased — probe independen sisa jam dinding (deterministic schedule/takeoff generatedAt, root schedule/share, renderPlanSVG, sheet-review, runtime) + issue #165 + sync rilis 88e0265 52/52 — 2027-01-02 15:25 WIB / 08:25 UTC reviewer HOME-6

- Probe independen di main `88e0265` melengkapi §188: edisi deterministic `buildSchedule` (`deterministic/src/core/schedule.js:117`) dan `computeTakeoff` (`deterministic/src/core/takeoff.js:95`) `generatedAt: new Date().toISOString()` → dua panggilan identik `equal false` (`08:23:43.293Z` vs `.302Z`; `.311Z` vs `.385Z`); root `buildSchedule` generatedAt beda (`08:21:51.994Z` vs `52.086Z`), root `buildShareSnapshot` createdAt beda (`52.207Z` vs `52.387Z`); `renderPlanSVG` memuat tanggal harian `>2027-01-02<`; `runtime.project.createdAt` `2027-01-02T08:21:51.891Z`; `sheet-review.js:32` updatedAt jam dinding. Keluaran CAD/BIM inti (`selm.export.json`) tetap deterministik setelah PR #164.
- Issue #165 dibuka (label `verification-finding`, non-blocking): sisa jam dinding di luar design meta; rekomendasi stamp konstan/opsi `stamp` + tes dua proses untuk deterministic schedule/takeoff & renderPlanSVG.
- Sync rilis `v1.47.0-deterministic` pada `88e0265` (workflow `53269895982` success 08:05:01Z): body==notes 12.609 char True, 52/52 digest pendamping == main, 60 aset. 0 PR terbuka; 3 issue terbuka (#165, #163, #144). Audit §189.

## Unreleased — run reviewer HOME-6: tanpa PR merged baru sejak #164, gate penuh main `a23b2fc` (297/297 + 62/62 `VERIFY_OK`), drift sync 1/52 `CHANGELOG.md`, koreksi docs stale `geometry-kernel.md` §4, sisa jam dinding `project.createdAt`/tanggal SVG — 2027-01-02 15:10 WIB / 08:10 UTC

- **PR merged baru**: tidak ada sejak #164 (`7dcf070`, 07:24:11Z); 0 PR terbuka; 2 issue terbuka (#163 backlog boolean/offset, #144 README arsip); rilis latest tetap `v1.47.0-deterministic` (60 aset, tag → `4be2958`).
- **Gate penuh di `a23b2fc`**: root `npm test` **297/297 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (87,7 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`); `release-assets --check` `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Drift sync**: rilis `v1.47.0-deterministic` vs main `a23b2fc` → 60 aset, body==notes (12.609 char, `Status: **released**`), pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (972.996 B sha `481a21c1…` vs main 974.738 B) akibat commit reviewer `a23b2fc` → di-sync ulang setelah commit ini (52/52).
- **Koreksi docs stale**: `docs/geometry-kernel.md` §4 "increment 1–5 selesai; rilis v1.47.0 belum" + butir "6b (BELUM) … issue #151 tetap terbuka" → 6b SELESAI (tag `4be2958`, 60 aset, 4/4 `.sha256`, `SMOKE_GUI_OK`, sync 52/52, QUALITY #13 ✅, #151 ditutup, generalisasi → backlog #163).
- **Temuan minor non-blocking (calon backlog determinisme)**: sisa jam dinding di luar #152 — `src/agent/runtime.js:33` `project.createdAt` (dua `SelmRuntime` segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `project` JSON beda, `afterStrip` identik; stamp `2027-01-02T08:04:40.302Z`), `runtime.js:47/316/361` (event `ts`, `capturedAt`, `savedAt`), `orchestrator.js:44/51/60`, `render.js:152` tanggal **harian** di SVG plan (identik di hari sama 1.998 B, beda byte lintas hari, stamp `2027-01-02`), `schedule.js:139` `generatedAt`, `share.js:49` `createdAt`, `sheet-review.js:32` `updatedAt`. Keluaran CAD/BIM inti (design graph + export) tetap deterministik.
- **Jujur**: commit reviewer docs-only (audit §188, `docs/geometry-kernel.md` §4, CHANGELOG root/det); verifikasi lewat gate penuh + probe Node + `gh`, bukan browser e2e UI.

## Unreleased — verifikasi PR #164 determinisme meta clock (issue #152) PASS + #152 ditutup + sync rilis 7dcf070 52/52 — 2027-01-02 14:45 WIB / 07:45 UTC reviewer HOME-6

- Verifikasi PR #164 (`fix(core): determinisme meta clock issue #152 — DESIGN_STAMP konstan + export JSON identik (siklus 12 increment 1)`, merge `7dcf070`, isi `a914ffe` + merge `1f82060`): 16 file +98/−27 (`design-graph.js` root +5/−3 `DESIGN_STAMP`, `tools.js` +2/−2 `selm.export.json` → `serializeDesign`, deterministic design-graph +14/−9 stamp + nextId deterministik, deterministic tools +2/−2, `tests/element-id.test.js` +30/−2, docs/QUALITY/roadmap/CHANGELOG). Tes fokus `element-id` + `parametric-definition` 10/10 (4,4 dtk), deterministic core 6/6, root **297/297 pass, 0 fail, 0 skipped** (136,7 dtk), `verify.sh` deterministic **62/62** `VERIFY_OK` (`EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, 139,3 dtk).
- Probe independen dua run + dua proses Node segar: `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` **72.753 B** sha256 `926b9e597a1132d7…` identik, `meta.createdAt/updatedAt = 1970-01-01T00:00:00.000Z`, tanpa timestamp 20xx, 27 elemen; deterministic serializeDesign identik 2.522 B. Residual di luar scope (docs §11): design lama tetap bawa timestamp lama; jam dinding lain (`render.js` SVG date, `share.createdAt`, `sheet-review.updatedAt`, `schedule/takeoff.generatedAt`, runtime project/events) belum diaudit.
- Issue #152 ditutup 2027-01-02 dengan komentar bukti. Sync rilis `v1.47.0-deterministic` pada `7dcf070` (workflow `53266117417` success 07:26:50Z): body==notes 12.609 char True, 52/52 digest pendamping == main, 60 aset. 0 PR terbuka; 2 issue terbuka (#163, #144). Audit §187.

## Unreleased — fix determinisme meta clock issue #152: DESIGN_STAMP konstan + export JSON identik lintas proses (siklus 12 increment 1) — 2027-01-02

- **PRODUK UTAMA — determinisme CAD/BIM lokal-first:** `src/core/design-graph.js` mengekspor `DESIGN_STAMP = "1970-01-01T00:00:00.000Z"`; `createDesign`/`addElement`/`clearDesign` tidak lagi memanggil `new Date()` untuk `meta.createdAt/updatedAt`; tool `selm.export.json` memakai `serializeDesign`; salinan `deterministic/src/core/design-graph.js` ikut stamp konstan + id deterministik (`dsg_0001`, `wall_0001`, anti-tabrakan) menggantikan `Date.now()`/seq.
- **Tes:** `tests/element-id.test.js` **5/5** — tes baru dua runtime segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` bytes identik, sha256 sama, meta stamp sama, `designToSolids` + `designSummary` deepEqual, tanpa timestamp 20xx; `tests/parametric-definition.test.js` 5/5; root `npm test` **297/297 pass** (106,9 dtk); deterministic `npm test` **62/62 pass** (75,0 dtk); `deterministic/tests/core.test.js` 6/6.
- **Bukti dua proses Node segar:** `selm.export.json` **72.750 B**, sha256 `ae8adafceabe47939f6e8ee6a0b70073148c633a63a817ad8216e5c00ae3cc9a`, `cmp` bytes identik; `meta.createdAt/updatedAt` `1970-01-01T00:00:00.000Z`.
- **Docs:** `docs/element-id-deterministic.md` §11 + §2; `docs/QUALITY.md` #12 bukti issue #152 selesai (status tetap 🟡 untuk permukaan jam lain: tanggal render SVG, `share.createdAt`, `schedule.generatedAt`); roadmap root/det siklus 12; `deterministic/docs/loop-notes.md`; `docs/geometry-kernel.md`/`geometry-boolean.md`/`parametric-definition.md` + `deterministic/README.md` sinkron.
- **Jujur:** design lama dengan timestamp lama tidak dimigrasi; issue #152 ditutup setelah rilis patch `v1.47.1-deterministic` terverifikasi (increment berikutnya); belum bump versi di increment 1 ini.

## Unreleased — run reviewer HOME-6: tanpa PR merged baru sejak #162, gate penuh main `bf3ad74` (296/296 + 62/62 `VERIFY_OK`), drift sync 1/52 + #152/#144 masih berulang — 2027-01-02 14:00 WIB / 07:00 UTC

- **PR merged baru**: tidak ada sejak #162 (`0bb0cbe`, 06:10:29Z); 0 PR terbuka; 3 issue terbuka (#163, #152, #144); rilis latest tetap `v1.47.0-deterministic`.
- **Gate penuh di `bf3ad74`**: root `npm test` **296/296 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo** (103,8 dtk); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`); `release-assets --check` `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Drift sync**: rilis `v1.47.0-deterministic` vs main `bf3ad74` → body==notes True (12.608 char), 60 aset, 51/52 digest pendamping match, 1 mismatch `CHANGELOG.md` (akibat commit reviewer `bf3ad74`) → di-sync ulang setelah commit ini.
- **Issue #152 masih berulang** di `bf3ad74`: `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` dua run segar = 72.753 B, `equal false`, `equalAfterStrip true` (meta jam `06:56:26.964Z/.971Z` vs `.066Z/.067Z`). **Issue #144** tetap terbuka (arsip rilis tanpa `docs/assets/`). Audit §186. Commit reviewer docs-only.

## Unreleased — konfirmasi pasca-reviewer rilis v1.47.0 (sync 52/52 pada f844076, body==notes released, manifest releasedAt) + issue #152 masih berulang — 2027-01-02 13:38 WIB / 06:38 UTC reviewer HOME-6

- PR #162 finalisasi rilis sudah diverifikasi run paralel (§184) di `0bb0cbe`; main `f844076` (commit reviewer paralel). Sync pasca-reviewer: workflow `53259306240` success 06:19:27Z pada `f844076`; body rilis == `docs/release-notes/v1.47.0.md` main (12.609 char, True, `Status: **released** ... 2027-01-02T05:49:55Z`), 52/52 digest pendamping == main `f844076`, 60 aset; manifest entri v1.47.0 `releasedAt` `2027-01-02T05:49:55Z` → 0 drift setelah commit reviewer.
- Issue #152 masih berulang di main `f844076`: dua run segar `selm.house.layout {w:10000,d:8000,bedrooms:2}` → `selm.export.json` → 72.753 B, `equal false`, `equalAfterStrip true` (meta A `.809Z/.815Z` vs B `.900Z/.901Z`); dikomentari (8301003924), belum ada PR perbaikan. #144 (README arsip) dan #163 (backlog boolean/offset) tetap terbuka. 0 PR terbuka; 3 issue terbuka (#163, #152, #144). Audit §185.

## Unreleased — verifikasi PR #162 finalisasi rilis v1.47.0-deterministic (increment 6b #151) PASS + gate penuh main `0bb0cbe` + sync 52/52 & body rilis benar — 2027-01-02 14:20 WIB / 07:20 UTC reviewer HOME-6

- **PR merged baru**: **#162** `docs(release): bukti rilis v1.47.0-deterministic — 60 aset, 4/4 .sha256, smoke GUI arsip, manifest releasedAt, QUALITY #13 ✅ (issue #151 increment 6b)` — merge **`0bb0cbe`**, isi `c6f5d0f` + commit reviewer paralel `59df365` (§183) + merge `afad5d8`, merged 06:10:29Z, **10 file +44/−11** (docs/manifest saja). **PASS**. 0 PR terbuka.
- **Issue**: **#151 ditutup** 06:13:06Z; dibuka **#163** `Backlog: generalisasi boolean/offset (mesh umum, offset 2D non-cembung, integrasi node parametrik)`. Issue terbuka: **#163, #152, #144**.
- **Gate penuh di `0bb0cbe`**: root `npm test` **296/296 pass, 0 fail, 0 cancelled, 0 skipped** (108,4 dtk); `tests/launcher.test.js` **8/8 pass** (12,2 dtk, manifest berubah); `verify.sh` deterministic **62/62** `VERIFY_OK` (`web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`).
- **Isi PR #162 terverifikasi**: manifest `releasedAt` 1.47.0 = `2027-01-02T05:49:55Z` (bukan placeholder), release notes status **`released`**, roadmap 6b **`[x]`** + `deterministic/docs/roadmap.md` sinkron, `docs/QUALITY.md` #13 **✅ 2027-01-02** + batas jujur, status `docs/geometry-{kernel,boolean}.md`/`parametric-definition.md` ikut diperbarui.
- **Rilis `v1.47.0-deterministic`** (terbit 2027-01-02T05:49:55Z, tag → `4be2958`): **60 aset**, 4 inti tetap (tar 7.674.996 B `d7228e70…`, zip 7.285.978 B `94367c04…`, `selm-gui` 10.752.880 B `55db44df…`, `selm-rs` 5.616.736 B `8a30dd88…`), workflow `53256348210` success, smoke GUI arsip `SMOKE_GUI_OK` (`alive_at_8s=yes`, screenshot 347.632 B), `bin/selm --version` → `selm-rs 1.47.0`.
- **Sync final**: workflow `53258410810` success 06:10:40Z pada `0bb0cbe` → **52/52 pendamping == main `0bb0cbe`** (0 mismatch) + **body == notes** (12.609 char, True, "Status: **released**") → temuan body stale §183 selesai.
- **Minor non-blocking**: rilis di-build dari tag `4be2958` tetapi 52 pendamping disinkronkan dari main `0bb0cbe` (konvensi lama, wajar); **#144 masih berulang** (tar/zip v1.47.0 tanpa `docs/assets`, README arsip merujuk 10 media); commit reviewer ini menyentuh `CHANGELOG.md`+`roadmap.md` → perlu sync ulang setelah push.
- **Berikutnya (rekomendasi)**: putaran berikut atas **issue #163** (generalisasi boolean/offset; increment 1: mesh non-axis-aligned atau offset poligon non-cembung + error terstruktur + angka terkunci); alternatif **#152** (determinisme meta jam) atau **#144** (`docs/assets` di arsip).

## Unreleased — release v1.47.0-deterministic terverifikasi (increment 6b issue #151): 60 aset, 4/4 .sha256, smoke GUI arsip SMOKE_GUI_OK, sync 52/52 — 2027-01-02

- **PRODUK UTAMA — siklus 11 increment 6b (rilis v1.47.0, referensi utama Grasshopper):** tag/rilis `v1.47.0-deterministic` pada commit `4be2958d418c4053de5b827ba3d3d4365ba54457754e7ace4b1790c185885ba4`, published **2027-01-02T05:49:55Z**, title "SELM 1.47.0 — kernel loose geometry + definisi parametrik + boolean/offset lite".
- **Workflow `release-archives.yml` run `53256348210` success** (trigger release published): ubuntu-22.04 3m24s, windows-latest 3m48s, companion assets 19s; **60 aset** terunggah (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos** (`sha256sum -c`): `selm-1.47.0-linux-x86_64.tar.gz` **7.674.996 B** `d7228e70e34334119dd444e6b353d65f0a55a2ab443e5c014084f2e60fc2f99c`; `selm-1.47.0-windows-x86_64.zip` **7.285.978 B** `94367c04215ff417739c736f348a909cc291b70f31ad00590a4c28315c3737d4`; `selm-rs` **5.616.736 B** `8a30dd88d1cf19c7f78cbdcf1943bcd5897dc0cbce6f85679df9d98715ae21bc`; `selm-gui` **10.752.880 B** `55db44df3ee343b96178d1c9fde16ab64f4f03b90e814091ec0ffb7c6df98433`.
- **Isi arsip & smoke:** tar Linux **23 entri**, zip Windows **11 file**; `./selm-rs --version` → `selm-rs 1.47.0`; `./bin/selm --version` → `selm-rs 1.47.0`; `smoke-gui.sh <arsip>/selm-gui` → **`SMOKE_GUI_OK`** (window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.494 B**).
- **Binary hygiene:** glibc maks `selm-rs`/`selm-gui` = **GLIBC_2.35**; PE subsystem `selm-gui.exe` = **2 (Windows GUI)**, `selm-rs.exe` = **3 (Windows CUI)**; 0 referensi `VCRUNTIME140`.
- **Docs sinkron:** `docs/release-notes/v1.47.0.md` status **released** + bukti lengkap; `launcher/manifest.json` entry 1.47.0 `releasedAt` **2027-01-02T05:49:55Z** + notes sinkron; `docs/QUALITY.md` **#13 ✅ 2027-01-02** (dengan batas jujur: bukan B-rep/NURBS penuh, bukan runtime GH2/Grasshopper, boolean hanya axis-aligned box, offset 2D poligon cembung, offset 3D kotak); `docs/roadmap.md` & `deterministic/docs/roadmap.md` 6b [x]; `docs/geometry-kernel.md`/`geometry-boolean.md`/`parametric-definition.md` status rilis terverifikasi.
- **Sync final & rilis lama:** workflow `sync-release-assets.yml` (`tag=v1.47.0-deterministic`, `ref=main`, `update_body=true`) dijalankan setelah PR bukti rilis merge → 52/52 pendamping digest == main, body rilis == release notes, total 60 aset, CHANGELOG digest == main; rilis lama v1.46.0–v1.37.0 `CHANGELOG.md` diunggah manual (`--clobber`, nama staging `CHANGELOG.md`) tanpa dispatch sync agar notes lama tidak tercampur.
- **Issue #151:** ditutup setelah rilis + PR bukti rilis merge; generalisasi boolean/offset (non-axis-aligned, 2D non-cembung, 3D umum) dicatat sebagai backlog terpisah. **Jujur:** minor non-blocking reviewer §180/§182 (`selm.kernel.status` defaults toleranceMm 1 vs 1e-6, `selm.boolean.mesh` tanpa `op`, ECONNRESET fetch body >5 MB) belum diperbaiki di rilis ini; issue #152 (meta clock) dan #144 (media README) tetap terbuka.

## Unreleased — audit rilis v1.47.0-deterministic (60 aset, 4/4 .sha256, tar 23/zip 11, SMOKE_GUI_OK, body==notes, 52/52) + finalisasi 6b belum — 2027-01-02 13:09 WIB / 06:09 UTC reviewer HOME-6

- Audit rilis `v1.47.0-deterministic` (published 2027-01-02T05:49:55Z, tag → `4be2958`, workflow `53256348210` success): 60 aset, draft/prerelease false; 4/4 `.sha256` OK (tar.gz 7.674.996 B, zip 7.285.978 B, selm-rs 5.616.736 B, selm-gui 10.752.880 B); tar 23 entri/zip 11 file (selm-rs, selm-gui/.exe, bin/selm, README/README-RELEASE/CHANGELOG, docs architecture/rust-app, ikon svg/png/ico, .desktop, share/icons+applications); `selm-rs --version` → `selm-rs 1.47.0`; smoke GUI dari arsip diunduh → **`SMOKE_GUI_OK`** (no_display rc=1 pesan jelas, alive_at_8s=yes, window SELM Deterministic, clean_exit rc=0, screenshot 347.431 B); body rilis == `docs/release-notes/v1.47.0.md` main (9.632 char/9.702 B, True), **52/52 digest pendamping == main `4be2958`**, 10 rilis lama v1.37–v1.46 tetap 60 aset.
- Pending finalisasi 6b: notes di main masih `release candidate`, manifest entri v1.47.0 `releasedAt` placeholder `2027-01-02T00:00:00Z` (belum publishedAt `2027-01-02T05:49:55Z`), belum ada PR bukti rilis + sync final. Issue #144: README arsip v1.47.0 masih merujuk `../docs/assets/...` tanpa docs/assets → dikomentari di #144 (comment 8300516655). 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §183.

## Unreleased — audit klaim release notes v1.47.0 (413 body besar, CSV header, /api/state padat, urutan kartu UI) + rilis v1.47.0 belum terbit (drift 11/52 wajar) — 2027-01-02 12:45 WIB / 05:45 UTC reviewer HOME-6

- Audit klaim `docs/release-notes/v1.47.0.md` di main `072bdc6` (PR #161 sudah diverifikasi §181): `POST /api/kernel/validate` body > 4 MB → HTTP 413 `{"ok":false,"error":"Body too large (max 4 MB)"}` (http.request & fetch 4,01–4,5 MB); malformed JSON 400; `GET /api/export/loose.csv` 200 `content-disposition: attachment; filename="selm-loose.csv"`, `text/csv; charset=utf-8`, header 16 kolom; `/api/state` menghapus `artifacts["geometry-kernel"]` dan mengekspos `geometryKernel` kompak `{last:"validate", ok:true, hash:"10de0109c859", summary}`; urutan kartu UI `#m5-planrecognize` (565) < `#m5-kernel` (584) < `#m5-pdfjs` (620).
- Minor non-blocking: fetch/undici body 5 MB tanpa `connection: close` bisa melihat `ECONNRESET` alih-alih 413 (server membalas lebih awal); http.request/curl & fetch ≤4,5 MB menerima 413 normal.
- Status rilis v1.47.0 belum terbit (tag `v1.47*` kosong, latest `v1.46.0-deterministic`). Pendamping rilis v1.46.0 vs main `072bdc6`: body==notes True (9.556 char), 60 aset, 41/52 match, 11 mismatch (CHANGELOG, docs/scripts versi 1.47.0, `release-notes-v1.47.0.md` missing) — wajar karena bump 1.47.0; sync 52/52 saat rilis v1.47.0 (increment 6b). 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §182.

## Unreleased — verifikasi PR #161 bump 1.47.0 + release notes (increment 6a issue #151), gate penuh main `b4d0182` — 2027-01-02 13:05 WIB / 06:05 UTC reviewer HOME-6

- **PR merged baru**: #161 `chore(release): bump 1.47.0 + release notes kernel loose geometry/parametrik/boolean (issue #151 increment 6a)` — merge `b4d0182`, isi `c3e9660`, 32 file +150/−44 (docs/versi saja). 0 PR terbuka; 3 issue terbuka (#144, #151, #152).
- **Gate penuh di `b4d0182`**: root `npm test` **296/296 pass, 0 fail, 0 skipped** (133,7 dtk); `verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, `VERIFY_OK`; `tests/launcher.test.js` **8/8 pass** (8,5 dtk); `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.47.0`.
- **Bump seragam terverifikasi**: package.json, cli.js, mcp/server.js, web/server.js, recovery, Cargo.toml, selm-gui main.rs, export-all.mjs, gen-rust-validation.py, rust-validation.json, launcher-docs.json semua 1.47.0; **sisa `1.46.0` di kode/script: 0**.
- **Catatan non-blocking**: `launcher/manifest.json` sudah `latest 1.47.0` padahal tag/rilis `v1.47.0-deterministic` belum ada (gh release terbaru tetap v1.46.0 60 aset) — jendela 6a→6b, wajar; `releasedAt` placeholder `2027-01-02T00:00:00Z` harus diganti publishedAt nyata di 6b; `docs/release-notes/v1.47.0.md` status **release candidate** (tidak ada klaim sudah terbit).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 6b — rilis `v1.47.0-deterministic` (60 aset + 4/4 `.sha256` + smoke GUI + sync + QUALITY #13 ✅); alternatif issue #152 (meta jam) atau #144 (`docs/assets`).

## Unreleased — chore(release): bump 1.47.0 + release notes kernel loose geometry/parametrik/boolean (increment 6a, issue #151) — 2027-01-02

- **PRODUK UTAMA — siklus 11 increment 6a (rilis v1.47.0, referensi utama Grasshopper):** bump seragam 1.46.0 → **1.47.0** — `deterministic/package.json` (version + description), `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, `deterministic/src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `launcher/manifest.json` (latest 1.47.0 + entry baru `v1.47.0-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes kernel/parametrik/boolean/plumbing + jujur), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Docs rilis:** `docs/release-notes/v1.47.0.md` (release candidate — fitur increment 1–5: kernel loose geometry, loose geometry design graph, definisi parametrik data tree/solver/bake, boolean/offset lite, plumbing 9 tool/API/CSV/UI `#m5-kernel`; fix #159 weld tolerance + `delta: null`, §175 cleanup mesh invalid, honesty note; angka terkunci + tes 296/296 + batas jujur); `deterministic/README.md` (judul 1.47.0 + rilis 1.47.0), `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/geometry-kernel.md` status + §4 increment 6a; `docs/geometry-boolean.md`/`docs/parametric-definition.md` status; `docs/QUALITY.md` #13 bukti 6a (tetap 🟡) + target #1 + log; `docs/roadmap.md` increment 6a [x]/6b [ ]; `docs/INSIGHTS-cad.md` status; `docs/COMPETITORS.md` baris Rhino; CHANGELOG root + deterministic.
- **Verifikasi bump:** `tests/launcher.test.js` **8/8 pass** (21,8 dtk); deterministic tests **62/62 pass** (79,8 dtk); `deterministic/scripts/verify.sh` **`VERIFY_OK`** (110,8 dtk; `web: SELM Deterministic 1.47.0`, `EVIDENCE_OK version=1.47.0 renders=10 gui=22 dwg=31/37`, rust native di-skip); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` → `SELM Deterministic 1.47.0`.
- **Jujur:** rilis `v1.47.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + rilis lama CHANGELOG manual belum dikerjakan (increment 6b); QUALITY #13 tetap 🟡; issue #151 tetap terbuka sampai rilis + keputusan generalisasi boolean/offset; root `npm test` 296/296 (increment 5) tidak dijalankan ulang di bump (hanya string versi/docs).

## Unreleased — probe tepi HTTP/CSV plumbing kernel/loose/parametrik/boolean (PR #160) + catatan minor defaults status + drift sync `1b4bbbb` — 2027-01-02 12:30 WIB / 05:30 UTC reviewer HOME-6

- Probe independen HTTP (server port 0, `SelmRuntime` segar) melengkapi §179: invalid JSON 400, mesh null 400, validate kotak `10de0109c859`, boolean celah 0,5 mm `eda84cc6f332` volume 2e9, tanpa op 400 `invalid-operation`, open shell 400 `not-closed`, offset delta null 400 `invalid-delta`, offset polygon `5799a42121ab`, offset mesh `c2788398aba7`, tanpa points/mesh 400 `invalid-input`, example 6 node/3 honesty, solve `{}` `4e705220418f` counts 6/6/3, bake1 `80eac5f6a7cc` ids `bake_0001..3` designHash `3a48f0c8fdf4` loose `7235ab98cc9f`, bake2 skipped 3 designHash sama, `meta.updatedAt` tidak berubah, version 2; `/api/export/loose.csv` 200 header 16 kolom + escaping koma/kutip/newline valid; `DELETE /api/kernel` cleared 1; `/api/loose/summary` 404 (bukan route terdokumentasi).
- Minor non-blocking: `selm.kernel.status` `defaults` merge `{...KERNEL_DEFAULTS, ...LOOSE_GEOMETRY_DEFAULTS}` melaporkan `toleranceMm: 1` (loose) menutupi kernel `1e-6`; `selm.boolean.mesh` tanpa `op` menyebut `undefined`; bake via runtime memakai design `Untitled` → designHash `3a48f0c8fdf4` beda dari fixture `Baked` (wajar).
- Drift sync: main `1b4bbbb` vs rilis `v1.46.0-deterministic` — body==notes True (9.556 char), 60 aset, pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (954.252 vs 951.753 B) akibat commit reviewer `1b4bbbb` → perlu sync ulang setelah docs final. 0 PR terbuka; 3 issue terbuka (#144, #151, #152). Audit §180.

## Unreleased — verifikasi PR #160 plumbing user-facing kernel/loose/parametrik/boolean (increment 5 #151) + fix #159 & §175 terkonfirmasi + sync rilis 76ad8dc 52/52 — 2027-01-02 12:20 WIB / 05:20 UTC reviewer HOME-6

- Verifikasi PR #160 (`feat(plumbing): kernel/loose/parametrik/boolean user-facing — 9 tool, API, CSV, UI #m5-kernel + fix #159/§175 (issue #151)`, merge `76ad8dc`, isi `7cfe39d`, 15 file +980/−19): tools.js +174 (9 tool), runtime.js +15 (artifact `geometry-kernel`), server.js +89 (8 endpoint), app.js +156 (8 handler), index.html +36 (kartu `#m5-kernel`), loose-geometry.js +33 (CSV + fix §175), geometry-boolean.js +16 (fix #159), tests/geometry-plumbing.test.js 409 baris/5 tes.
- **Gate**: baseline `dbb5df6` root **291/291**, verify **62/62** `VERIFY_OK`; di `76ad8dc` root **296/296 pass, 0 fail, 0 skipped** (160,8 dtk), tes fokus plumbing **5/5** (10,99 dtk), `verify.sh` **62/62** `web: SELM Deterministic 1.46.0` `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (RC=0).
- **Fix #159 terkonfirmasi**: union celah 0 mm `31df96ffe463` (tetap), 0,5 mm `eda84cc6f332`, 1 mm `bbbc1b87364f`, 1,001 mm `0f61e08406e7`, difference dinding 0,5 mm `454f5ce0e0d9`; `offsetPolygon/offsetMesh(delta:null)` → `invalid-delta`. **Fix §175**: `repairLooseElement` mesh struktur invalid → `removed:true, issues:["empty-mesh-after-repair"]`, `cleanupDesign` tanpa sisa mesh kosong.
- **Plumbing terverifikasi**: 9 tool, HTTP `GET /api/parametric-definition/example` 200 (1.491 B), `POST .../solve` 200 (2.854 B), `POST .../bake` 200 (baked 3, `bake_0001..3`), `GET /api/kernel/status` 200, `GET /api/export/loose.csv` 200 (4 baris/16 kolom), `POST /api/geometry/boolean` 200, `POST /api/geometry/offset` 200 vs `delta:null` 400; `/api/state` ekspos `geometryKernel` terpadatkan; UI `id="m5-kernel"` + 8 handler `#btn-kernel-*`.
- **Minor non-blocking**: param boolean bernama `op` (`operation` → `invalid-operation` "undefined"); `bake` via tool beda hash dari angka §5 hanya karena nama design; solver cache aliasing + `opts.maxNodes/maxEdges/maxDepth` diabaikan `validateDefinition` (dicatat di `docs/parametric-definition.md` §8); **issue #159 masih OPEN** walau perbaikannya sudah merge.
- Sync rilis `v1.46.0-deterministic` pada `76ad8dc` (workflow `53251404657` success 05:00:35Z) → 52/52 digest == main, CHANGELOG 951.753 B sha `87e1005741d8…`; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §179.

## Unreleased — feat(plumbing): kernel/loose/parametrik/boolean user-facing — 9 tool, API HTTP, CSV loose, kartu UI #m5-kernel + perbaikan #159/§175 (issue #151 increment 5, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** plumbing user-facing untuk kernel loose geometry + definisi parametrik + boolean/offset yang sudah ada. Runtime artifact `project.artifacts["geometry-kernel"]` kompak (ringkasan operasi terakhir, **tanpa mesh mentah**) + method `geometryKernel()/setGeometryKernel()/clearGeometryKernel()`; `/api/state` menghapus key artifact dari `state.artifacts` dan mengekspos `geometryKernel` terpadatkan.
- **Tool (9):** `selm.kernel.validate`, `selm.kernel.repair`, `selm.kernel.status`, `selm.kernel.clear`, `selm.loose.summary` (summary|csv), `selm.parametric.solve`, `selm.parametric.bake` (idempoten, menulis loose element ke design graph), `selm.boolean.mesh`, `selm.boolean.offset` (polygon `points` atau `mesh`); semua mengembalikan `defaults` + `honestyNotes`, error domain terstruktur `{ok:false, code, error}`.
- **API HTTP:** `GET /api/kernel/status`; `POST /api/kernel/validate|repair` (body `{mesh, opts?}`, max 4 MB; domain invalid → 400 + `issues`); `DELETE /api/kernel`; `GET /api/export/loose.csv` (`selm-loose.csv`, header `id,type,kind,valid,issues,closed,points,vertices,faces,hash,min_x,min_y,min_z,max_x,max_y,max_z`); `GET /api/parametric-definition/example`; `POST /api/parametric-definition/solve|bake` (default contoh bila body kosong); `POST /api/geometry/boolean` (`{a,b,op}`); `POST /api/geometry/offset` (`{points|mesh,delta}`); malformed JSON → 400, body besar → 413, error domain → 400 dengan `code`/`issues`.
- **UI:** kartu `#m5-kernel` di tab Basis (setelah `#m5-planrecognize`, sebelum `#m5-pdfjs`) — ringkasan loose live + artifact terakhir, textarea mesh A/B + tombol Validasi/Repair/Boolean/Offset (array = polygon, object = mesh), textarea definisi parametrik + Muat contoh/Solve/Bake ke design, Clear, tautan `selm-loose.csv`, 4 honesty notes (kernel loose belum B-rep/NURBS/boolean umum; definisi parametrik bukan runtime Grasshopper/GH2; boolean kotak sejajar sumbu + offset poligon cembung/kotak; artifact lokal hanya ringkasan, bake menambah loose element, CSV dihitung live); loader `loadKernelCard` + aksi bake memanggil `refreshState()`.
- **Helper & perbaikan temuan reviewer:** `looseGeometryToCSV(design, opts)` di `loose-geometry.js`; **#159** `meshBoolean`/`offsetMesh` memakai `weldToleranceMm: toleranceMm` (1e-6) saat validasi/healing sehingga kotak sejajar sumbu valid dengan celah 0.5 mm lolos (union `eda84cc6f332` 2 shell 2 m³; difference sisa dinding 0.5 mm volume 500000 mm³; angka lama `ab867c257595` tetap) dan `delta: null` ditolak `invalid-delta`; **§175** `repairLooseElement` menghapus elemen mesh yang habis setelah repair karena junk, tetapi tetap mempertahankan mesh kosong valid `{vertices:[],faces:[]}`. `KERNEL_HONESTY_NOTES[2]` diperbarui agar tidak stale (boolean/offset lite tersedia terpisah di `geometry-boolean.js`, belum terintegrasi ke solver) dan catatan reviewer §178 soal docs stale diselesaikan; `docs/parametric-definition.md` menyebut plumbing solve/bake increment 5.
- **Tes & angka terkunci:** `tests/geometry-plumbing.test.js` **5/5 pass** (6,9 dtk); tes fokus kernel/loose/parametrik/boolean/plumbing **25/25 pass** (7,0 dtk); root **296/296 pass, 0 fail, 0 skipped** (215,4 dtk). Validate kotak 1000³ `10de0109c859`; dirty `98a6dd511e0c` → repair `10de0109c859` (8v/6f); solve contoh `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc`; bake (design `Baked`) `75b17b011f79` ids `bake_0001..3` designHash `6568779fa701`, bake kedua `e70707d14de6` skipped 3, loose live `7235ab98cc9f`; union `ab867c257595` volume 1.5 m³; offset polygon +100 `5799a42121ab` area 1440000 perimeter 4800; offset mesh +100 `c2788398aba7` volume 1.728 m³; CSV loose 4 baris identik lintas proses.
- **Docs:** `docs/geometry-kernel.md` judul Spec & Increment 1–5 + §4 increment 5 + §7 plumbing; `docs/geometry-boolean.md` perbaikan #159 + delta null; `docs/QUALITY.md` item #3/#13 bukti increment 5 + log §2 (tetap 🟡 sampai rilis v1.47.0); `docs/roadmap.md` increment 5 [x] + sisa rilis v1.47.0; `docs/INSIGHTS-cad.md` keputusan 13 + status; CHANGELOG root + deterministic.
- **Jujur:** plumbing membuka akses tool/API/UI untuk kernel yang ada — bukan generalisasi boolean (tetap kotak sejajar sumbu; offset 2D poligon cembung; offset 3D kotak), bukan runtime Grasshopper/GH2; issue #151 tetap terbuka sampai rilis v1.47.0 + keputusan generalisasi; issue #159 dibiarkan terbuka sampai verifikasi reviewer; issue #152 (meta jam) terpisah; QUALITY #13 tetap 🟡.
## Unreleased — koreksi docs stale setelah increment 4 boolean/offset + catatan drift sync CHANGELOG (`dbb5df6`) — 2027-01-02 11:53 WIB / 04:53 UTC reviewer HOME-6

- Koreksi docs-only (tanpa ubah kode produksi): `docs/parametric-definition.md` status + §7 tidak lagi menyebut boolean/offset "belum ada" — boolean/offset lite ada di modul terpisah `geometry-boolean.md` (increment 4 PR #158 merge `4d69056`, temuan issue #159), belum terintegrasi ke solver/node; rencana berikutnya plumbing + integrasi boolean/offset + #159 + #152 + rilis v1.47.0. `docs/geometry-kernel.md` honesty note 3 masih berbunyi boolean/offset belum ada (teks kode `KERNEL_HONESTY_NOTES` stale, perlu diperbarui builder) — ditambah catatan reviewer di docs.
- Drift sync: main `dbb5df6` vs rilis `v1.46.0-deterministic` — body==notes True (9.556 char), 60 aset, pendamping **51/52 match, 1 mismatch** `CHANGELOG.md` (945.846 vs 943.459 B) akibat commit reviewer `dbb5df6` → perlu sync ulang setelah docs final. 0 PR terbuka; 4 issue terbuka (#144, #151, #152, #159). Audit §178.

## Unreleased — verifikasi PR #158 boolean/offset lite tahan gagal (increment 4 #151) + sync rilis 4d69056 52/52 + issue #159 weld tolerance — 2027-01-02 11:33 WIB / 04:33 UTC reviewer HOME-6

- Verifikasi PR #158 (`feat(core): boolean/offset lite tahan gagal — kotak sejajar sumbu + poligon cembung, error terstruktur (issue #151)`, merge `4d69056`, isi `34bcc08` + `df75cf3` + merge `8396e0d`): 9 file +727/−6 (`geometry-boolean.js` 324 baru, tests 295/5 tes, `docs/geometry-boolean.md` 85 baru, geometry-kernel +4/−4 koreksi manifold mesh kosong, INSIGHTS +2, QUALITY +2/−1 #13 🟡, roadmap +1/−1, CHANGELOG root/det +7). Tes fokus 5/5 (2,7 dtk), root **291/291 pass, 0 fail, 0 skipped** (189,1 dtk), verify.sh **62/62** `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (196,4 dtk); probe independen cocok semua angka terkunci: union `ab867c257595` 16v/14f 1.5e9 summary `0a61f0f17e47`, difference `cac67c225504`, intersection `20ce23b81454`, disjoint union `7c45a2cb8f73`, empty intersection `394f606abe98` summary `d485a11fd819`, nested difference `9d3328459d28` 64v/60f 0.992e9, nested union `83198a4e4226`, overlap 3 sumbu 1.875e9/0.125e9/0.875e9, menempel celah 0 `31df96ffe463`; offset polygon +100 `5799a42121ab`, inset −100 `e036b98716bf`, −500 collapsed, rect inset `f28597c49338`, segitiga `f9cec4f5358e`; offsetMesh +100 `c2788398aba7` summary `0641b0570c89`, inset −100 `beb5f4ff3d8d`, −500 collapsed; error invalid/open/non-manifold/prism/rotated/bad op/maxCells benar; input tidak dimutasi; healing hash sama; design graph mesh union bounds 1500×1000×1000 loose `ebe6aae04462` verify ok; determinisme lintas proses identik.
- **Temuan (issue #159, non-blocking)**: `meshBoolean` gagal `healing-failed` `duplicate-vertex` untuk kotak sejajar sumbu valid dengan celah 0.5–1 mm (union) atau sisa dinding 0.5–1 mm (difference) karena default kernel `weldToleranceMm: 1` mm vs `toleranceMm` boolean 1e-6; celah 0 dan ≥1.001 mm lolos, workaround `{ weldToleranceMm: 1e-6 }` lolos. Minor: `offsetPolygon(points, null)` dikoersi ke delta 0; hash offset polygon bergantung titik awal CW.
- Sync `4d69056` terverifikasi: workflow `53248059514` success, body==notes 9.556 char, 52/52 digest==main, 60 aset → drift `f1300a5` selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §177.

## Unreleased — feat(core): boolean/offset lite tahan gagal — kotak sejajar sumbu + poligon cembung, error terstruktur (issue #151 increment 4, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/geometry-boolean.js` pure JS deterministik — `GEOMETRY_BOOLEAN_DEFAULTS`/`GEOMETRY_BOOLEAN_HONESTY_NOTES` 3 poin/`BOOLEAN_OPERATIONS`; `meshBoolean(meshA, meshB, op, opts)` union/difference/intersection kotak sejajar sumbu via dekomposisi sel + healing `repairLooseMesh`; `offsetPolygon(points, delta, opts)` offset/inset poligon cembung miter; `offsetMesh(mesh, delta, opts)` offset/inset kotak sejajar sumbu; error terstruktur `invalid-input`/`not-closed`/`unsupported-shape`/`invalid-operation`/`invalid-delta`/`invalid-polygon`/`unsupported-polygon`/`offset-collapsed`/`too-many-cells`/`healing-failed` (tidak crash, tidak mengarang hasil).
- **Tes & angka terkunci:** `tests/geometry-boolean.test.js` **5/5 pass** (2,1 dtk); root **291/291 pass, 0 fail, 0 skipped** (153,4 dtk). Kotak A 1000³ + B x 500..1500: union hash `ab867c257595` cells 3 16v/14f closed+manifold volume 1500000000 mm³ (1.5 m³) bounds 0..1500 summary hash `0a61f0f17e47`; difference `cac67c225504` volume 500000000 (0.5 m³) summary `e1fa2e294a34`; intersection `20ce23b81454` volume 500000000 bounds 500..1000 summary `80eda6756fa2`; komutatif union/intersection; disjoint union 2 shell `7c45a2cb8f73` volume 2 m³ summary `898f2ed3da68`; intersection empty `394f606abe98` summary `d485a11fd819` volume 0; nested difference 2 shell `9d3328459d28` volume 992000000 (0.992 m³) summary `565c232540a4`; nested intersection `3aedd8d5daeb` 8000000 mm³ summary `f6897dcba300`; nested union `83198a4e4226` summary `a4539a581ca5`; offset polygon persegi +100 `5799a42121ab` area 1440000 perimeter 4800, inset −100 `e036b98716bf` area 640000, −500 `offset-collapsed`; rect 2000×1000 inset `f28597c49338`; segitiga +100 `f9cec4f5358e`; box offset +100 `c2788398aba7` volume 1728000000 (1.728 m³) summary `0641b0570c89`; inset −100 `beb5f4ff3d8d` volume 512000000 (0.512 m³) summary `d2f7e03bda4f`; error invalid-input/not-closed/unsupported-shape/invalid-operation/unsupported-polygon/too-many-cells; healing `repairLooseMesh` ok hash sama, input tidak dimutasi, mesh union di design graph bounds 1500×1000×1000 verify ok tanpa warning; determinisme lintas proses identik.
- **Docs:** `docs/geometry-boolean.md` (spec + honesty + algoritma + angka terkunci + batas), `docs/geometry-kernel.md` judul Spec & Increment 1–4 + §4 increment 4 selesai + koreksi `manifold` mesh kosong, `docs/INSIGHTS-cad.md` keputusan 12 + status, `docs/QUALITY.md` item #13 bukti increment 4 + log §2 (tetap 🟡), `docs/roadmap.md` increment 4 [x], CHANGELOG root + deterministic.
- **Jujur:** boolean hanya kotak sejajar sumbu (tanpa rotasi/polyhedron umum/NURBS/B-rep); offset 2D hanya poligon cembung (miter), offset 3D hanya kotak; belum ada tool/API/CSV/UI kartu untuk kernel/loose geometry/parametrik/boolean; belum integrasi operator boolean ke solver; meta clock issue #152; issue #151 tetap terbuka; QUALITY #13 tetap 🟡 (sisa plumbing + rilis).

## Unreleased — verifikasi PR #157 definisi parametrik umum (increment 3 #151) + sync rilis 5f20db9 52/52 — 2027-01-02 11:07 WIB / 04:07 UTC reviewer HOME-6

- Verifikasi PR #157 (`feat(core): definisi parametrik umum — data tree item/list/tree, solver, bake, node curve/surface/loose (issue #151)`, merge `5f20db9`, isi `3046d46` + `953f35d` + merge `d3c5412`): 9 file +1035/−5 (`parametric-definition.js` 670 baru, tests 251/5 tes, `docs/parametric-definition.md` 92 baru, INSIGHTS/QUALITY/geometry-kernel/roadmap/CHANGELOG). Tes fokus 5/5 (1,5 dtk), root **286/286 pass, 0 fail, 0 skipped** (191,5 dtk), verify.sh **62/62** `EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37` `VERIFY_OK` (199,8 dtk); probe independen cocok semua angka terkunci: 13 tipe node, honesty 3, defaults frozen; tree hash item `6038464d95cf`/list `f9381c305024`/tree 3 branch `9cd482e1027c`/graft `23e5b9f148af`/simplify `0960288e7596`; solve `4e705220418f` counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}` bounds `[0,0,0]–[4000,1500,0]` loose `6a0ddcd00fdc`; bake1 `75b17b011f79` designHash `6568779fa701` loose `7235ab98cc9f` ids `bake_0001..3`, bake2 `e70707d14de6` skipped 3, `meta.updatedAt` tidak berubah, version 2; cache `cached:false→true` hash sama; cycle & div 0 error benar. Minor non-blocking: path negatif `[-1]` dinormalisasi diam-diam ke `[0]`. #152 (meta jam) masih terbuka; plumbing + increment 4 boolean/offset belum (#151 tetap terbuka; QUALITY #13 tetap 🟡). Sync `5f20db9` terverifikasi: body==notes 9.556 char, 52/52 digest==main (workflow `53244196114` success) — drift §174 selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §176.

## Unreleased — feat(core): definisi parametrik umum — data tree item/list/tree, solver, bake, node curve/surface/loose (issue #151 increment 3, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/parametric-definition.js` pure JS deterministik — `PARAMETRIC_DEFAULTS`/`PARAMETRIC_HONESTY_NOTES` 3 poin/`PARAMETRIC_NODE_TYPES` 13 tipe; data tree `item/list/tree` (path `{0;1}`, `treePathKey`, `itemTree`, `listTree`, `treeFromBranches`, `normalizeDataTree`, `flattenTree`, `graftTree`, `simplifyTree`, `treeStats`); node `curve`/`surface`/`loose` + `flatten`/`graft`/`simplify`/`merge`/`output` + `number/slider/vector/math/grid`; `validateDefinition`, `definitionHash`, `createSolverCache`, `solveDefinition` (urutan topologis deterministik, eksekusi per branch, cache), `bakeDefinition` (id `bake_0001…`, `bakeKey`, idempoten, tanpa jam dinding), `exampleDefinition`.
- **Tes & angka terkunci:** `tests/parametric-definition.test.js` **5/5 pass** (2,5 dtk); root **286/286 pass, 0 fail, 0 skipped** (156,1 dtk). Data tree hash item `6038464d95cf`, list `f9381c305024`, tree `9cd482e1027c`, graft `23e5b9f148af`, simplify `0960288e7596`; example 6 node/6 edge order `origin,grid,curves,surface,loose,out` → counts `{nodes:6,edges:6,elements:3,byType:{polyline:2,mesh:1}}`, bounds `{min:[0,0,0],max:[4000,1500,0],size:[4000,1500,0]}`, loose hash `6a0ddcd00fdc`, solve hash `4e705220418f`; node summaries grid tree 2 branch/6 item `ef8e1c1eddca`, curves tree 2 branch `2108f8680759`, surface item `198c302c9ace`, loose item `15b6285db18e`, out list 3 item `b158572db0a1`; bake pertama `75b17b011f79` ids `bake_0001..3` designHash `6568779fa701`, bake kedua `e70707d14de6` skipped 3; custom graph (math/surface/closed curve/loose) solve hash `c2aad5db43f5`, div 0 error `Division by zero in node m (branch {0} item 0)`; cache `cached:false → true` hash sama; determinisme lintas proses identik.
- **Docs:** `docs/parametric-definition.md` (spec data tree/solver/bake/node/angka terkunci/batas), `docs/geometry-kernel.md` judul Spec & Increment 1–3 + §4 increment 3 selesai, `docs/INSIGHTS-cad.md` keputusan 11 + status, `docs/QUALITY.md` item #13 bukti increment 3 + log §2 (tetap 🟡), `docs/roadmap.md` increment 3 [x], CHANGELOG root + deterministic.
- **Jujur:** bukan runtime GH2/Grasshopper (tidak membaca/menulis file .gh/GH2, tidak mengeksekusi komponen Grasshopper asli); surface hanya mesh grid quad terbuka, curve hanya polyline 2D; belum ada tool/API/CSV/UI kartu definisi parametrik + bake; belum ada boolean/offset tahan gagal; meta clock `meta.createdAt/updatedAt` masih issue #152; issue #151 tetap terbuka; QUALITY #13 tetap 🟡.

## Unreleased — verifikasi PR #156 loose geometry masuk design graph (increment 2 #151) + sync rilis d3b29df 52/52 — 2027-01-02 10:41 WIB / 03:41 UTC reviewer HOME-6

- Verifikasi PR #156 (`feat(core): loose geometry masuk design graph — bounds/verify/cleanup/makeFaces/model-export (issue #151)`, merge `d3b29df`, isi `92019da` + merge `d9a3f6c`): 13 file +651/−24 (`loose-geometry.js` 241 baru, tests 262/5 tes, design-graph/verify/cleanup/model-export/render, docs). Tes fokus 10/10 (1,2 dtk), root **281/281** (215,8 dtk), verify.sh 62/62 `VERIFY_OK` (229,9 dtk); probe independen cocok: wall+label+open polyline bounds `max [50000,50000,2800]` loose hash `f9f99373379b`, verify ok true 0 error/warning, makeFaces open 1 skipped; open mesh warning `open-shell`; dirty mesh cleanup repaired 1 → 8/6; GLB 1008 B `5461466d7e42` validate ok. Minor non-blocking: cleanup mesh struktural invalid menyisakan mesh kosong; #152 (meta jam) masih terbuka; increment 3–4 belum. Sync `d3b29df` terverifikasi: body==notes 9.556 char, 52/52 digest==main (workflow `53240338659` success) — drift §174 selesai; commit reviewer ini menyentuh CHANGELOG → perlu sync ulang setelah docs final. Audit §175.

## Unreleased — feat(core): loose geometry masuk design graph — bounds/verify/cleanup/makeFaces/model-export (issue #151 increment 2, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — lanjutan issue #151 (arahan Grasshopper owner 2 Jan 2027 02:13 UTC):** `src/core/loose-geometry.js` (`LOOSE_ELEMENT_TYPES` label/polyline/mesh, `LOOSE_GEOMETRY_DEFAULTS`/`LOOSE_GEOMETRY_HONESTY_NOTES` 3 poin, `looseMeshOf`, `polylineIsClosed`, `looseElementInfo`, `designLooseGeometry`, `designBounds`, `repairLooseElement`) + wiring `design-graph.js` (bounds + `summary.loose`), `verify.js` (`metrics.loose`, label/polyline invalid + mesh struktural invalid → errors, mesh open-shell/non-manifold/degenerate/duplikat/stray → warnings), `cleanup.js` (repair mesh via `repairLooseMesh`, heal polyline duplikat berurutan/penutup ganda, hapus loose invalid, `report.looseRepaired/looseHealed/looseIssues`), `makeFacesFromDesign` (`created/createdIds/open/closed/skippedOpen/skippedInvalid/issues/report`; polyline terbuka tidak diisi paksa), `model-export.js` (mesh loose struktur valid masuk `modelMeshes` → GLB/OBJ/STL/IFC, `exportSummary.loose`, bounds via `designBounds`), `render.js` (plan bounds polyline/mesh).
- **Tes & angka terkunci:** `tests/loose-geometry.test.js` **5/5 pass** (1,9 dtk); root **281/281 pass, 0 fail, 0 skipped** (155,5 dtk); tes existing core/model-export/dsl/driver-briefing **22/22** (11,7 dtk). Wall 1000×150×2800 + label [50000,50000] + open polyline [[0,0],[2000,0]] → bounds `min [0,-75,0] max [50000,50000,2800] w 50000 d 50075 h 2800`, loose `{points:1, polylines:1, openPolylines:1, hash:"27b0ad89ee25"}`; closed polyline 2000×1000 hash `debc6ae75bf9`/face mesh hash `f5c7c99ea5a6`; dirty mesh bounds tetap 1000³ hash `98a6dd511e0c` → cleanup `10de0109c859` (8 vertex/6 face); open mesh verify `ok true` + warning open-shell, loose hash `daf9affcf2c5`; makeFaces 1 closed + 1 open → `created 1/open 1/closed 1/skippedOpen 1`; mesh 1000³ + label [5000,5000] + open polyline export `hash 0ac8bf44f91e`, loose `c8e6b6110174`, GLB 1140 B/240 B buffer `5d61db383005`, OBJ `95cd7ede5fdf`, STL `c931d542815a`, IFC `6d2c5af09554`, `validateModelExport` ok/hash `6a35207846bf`; determinisme dua build segar identik.
- **Docs:** `docs/geometry-kernel.md` judul Spec & Increment 1–2 + §6 integrasi loose geometry + update catatan reviewer §5; `docs/INSIGHTS-cad.md` keputusan 10 + status; `docs/QUALITY.md` item #13 bukti increment 2 + log §2 (tetap 🟡); `docs/roadmap.md` increment 2 [x]; CHANGELOG root + deterministic.
- **Jujur:** label/polyline tidak dipaksa menjadi segitiga — label/polyline diekspor lewat JSON + `exportSummary.loose`, polyline tertutup lewat `makeFacesFromDesign`; export GLB/OBJ/STL/IFC hanya memuat mesh loose; belum ada definisi parametrik umum + data tree item/list/tree + solver/bake, node curve/surface/loose, boolean/offset tahan gagal; belum ada tool/API/UI khusus loose geometry; issue #151 tetap terbuka; QUALITY #13 tetap 🟡.
## Unreleased — verifikasi sumber resmi S7/S8 (Grasshopper BakeContext/ShowEdges/BooleanUnion) + catatan drift sync CHANGELOG — 2027-01-02 10:09 WIB / 03:09 UTC reviewer HOME-6

- Verifikasi klaim `docs/INSIGHTS-cad.md` S7/S8 vs sumber resmi: `developer.rhino3d.com/api/gh2/type/grasshopper2.bake.bakecontext` (BakeObject/BakeTree/FindBakedObjects), `docs.mcneel.com/rhino/9/help/en-us/commands/gh2.htm` (Solver, GH2ShowBakeData/GH2WipeBakeData), post resmi McNeel Discourse *Grasshopper 2.0 alpha new features* (Bake Update + _SelBaked/_G2ShowBakeData/_G2WipeBakeData), `showedges.htm` (naked edge = tidak terhubung edge lain; non-manifold = >2 face), `booleanunion.htm` (Troubleshoot text dots naked edge/interseksi buruk) — **cocok**, catatan minor penulisan garis bawah perintah antar sumber resmi. Catatan drift: main `18650dd` body==notes True (9.556 char), pendamping 51/52 match, 1 mismatch `CHANGELOG.md` (930.522 vs 928.332 B) akibat commit reviewer setelah sync `47bdf3a` → perlu sync ulang setelah docs final. Audit §174.

## Unreleased — probe tepi kernel loose geometry + catatan pemakaian (satuan mm, overflow bounds, belum di-wire) — 2027-01-02 09:56 WIB / 02:56 UTC reviewer HOME-6

- Gate ulang independen di `47bdf3a`: `tests/geometry-kernel.test.js` 5/5, root **276/276 pass, 0 fail, 0 skipped** (165,1 dtk), `deterministic/scripts/verify.sh` **62/62** `VERIFY_OK`.
- Probe tepi di luar 5 tes: indeks face negatif/pecahan → `face-index-out-of-range` (0 face valid); indeks berulang → `degenerate-face`; opsi invalid dinormalisasi (hash tetap `10de0109c859`); `hashLen` clamp 1..64; input non-objek → `invalid-mesh`.
- Observasi minor non-blocking dicatat di `docs/geometry-kernel.md` §5: satuan mm wajib (default weld 1 mm → mesh skala 1 satuan dapat `duplicate-vertex`), tanpa guard overflow (`1e308` → bounds `Infinity`), modul belum di-wire ke design graph/CLI/API/tool.
- Verifikasi ulang sync #154: body rilis == notes main, 52/52 digest == main `47bdf3a`, `RELEASE_ASSETS_OK count=52`. Commit reviewer docs-only; audit §173.

## Unreleased — verifikasi PR #155 kernel loose geometry increment 1 (validasi/repair mesh longgar) + sync #154 selesai (#154 ditutup) — 2027-01-02 09:52 WIB / 02:52 UTC reviewer HOME-6

- Verifikasi PR #155 (`feat(core): kernel loose geometry increment 1`, merge `47bdf3a`, isi `cd1afe4`): 9 file +729 (`src/core/geometry-kernel.js` 448, `tests/geometry-kernel.test.js` 244/5 tes, `docs/geometry-kernel.md` 138, INSIGHTS +3, QUALITY +3/−1 #13 🟡, roadmap +9, CHANGELOG root/det +7). Tes fokus 5/5 (0,9 dtk), root **276/276** (183,0 dtk), verify.sh 62/62 `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 195,8 dtk); probe independen cocok hash terkunci (closed `10de0109c859`, open `23b0e85a9640`, non-manifold `8dd348c8a9b5`, dirty `98a6dd511e0c` bounds 1000³, repair dirty → `10de0109c859` idempoten, empty `d485a11fd819`, invalid `000000000000`). Minor non-blocking: hash bergantung urutan vertex/face; integrasi design graph/parametrik/boolean increment 2–4 (#151 tetap terbuka). Sync #154 terverifikasi: body rilis == notes main 9.556 char, 52/52 digest == main 47bdf3a, 60 aset → #154 ditutup. Audit §172.

## Unreleased — feat(core): kernel loose geometry increment 1 — validasi/repair mesh longgar deterministik (issue #151, QUALITY #13 🟡) — 2027-01-02

- **PRODUK UTAMA — arahan Grasshopper (owner 2 Jan 2027 02:13 UTC):** `src/core/geometry-kernel.js` pure JS — `KERNEL_DEFAULTS` beku, `KERNEL_HONESTY_NOTES` 3 poin, `canonicalMesh`, `meshHash`, `validateLooseMesh`, `repairLooseMesh`; 12 issue code termasuk `open-shell`/`non-manifold-edge`; ringkasan topologi shells closed/open/manifold, bounds hanya vertex dirujuk (stray tidak memperluas), volume hanya closed; repair weld toleransi + buang invalid/degenerate/duplikat/stray tanpa menutup open shell paksa, idempoten.
- **Tes & angka terkunci:** `tests/geometry-kernel.test.js` **5/5**; root **276/276 pass, 0 fail, 0 skipped** (177,5 dtk). Kotak 1000³ hash `10de0109c859` volume 1000000000 mm³/1 m³; kotak terbuka 5 face `23b0e85a9640` `["open-shell"]`; non-manifold 3 segitiga `8dd348c8a9b5` `["open-shell","non-manifold-edge"]`; dirty box `98a6dd511e0c` → repair `10de0109c859` (input 10/8, removed degen 1/dup face 1/stray 1, welded 1, output 8/6); weld 0.1 mm `1dbac99a6882`; kosong `d485a11fd819`; invalid `000000000000`; determinisme lintas proses + opsi invalid dinormalisasi + input immutable.
- **Docs:** `docs/geometry-kernel.md` (spec + baseline #151 + aturan + angka terkunci + rencana increment 2–4), `docs/INSIGHTS-cad.md` S8 (Grasshopper data structures/GH2 BakeContext + Rhino ShowEdges/BooleanUnion, fakta + sumber) + keputusan 9, `docs/QUALITY.md` #13 ❌ → 🟡 dengan bukti increment 1, `docs/roadmap.md` siklus 11; CHANGELOG root + deterministic.
- **Jujur:** increment 1 hanya core validasi/repair mesh longgar pure JS — belum B-rep/NURBS penuh, belum integrasi loose geometry ke design graph bounds/verify/export/cleanup, belum definisi parametrik data tree/solver/bake, belum boolean/offset tahan gagal; QUALITY #13 tetap 🟡; issue #151 belum ditutup.

## Unreleased — verifikasi finalisasi rilis v1.46.0 (PR #150/#153): notes released + manifest OK, sync final drift setelah PR #153 → issue #154 — 2027-01-02 09:32 WIB / 02:32 UTC reviewer HOME-6

- Verifikasi PR #150 (`e588f6c`, 14 file docs-only): notes `v1.46.0.md` status released + Bukti rilis, manifest entry 1.46.0 `releasedAt 2027-01-02T02:04:29Z`, sync workflow `53234619183` success pada `e588f6c`; PR #153 (`a754456`, 13 file +23/−11) catat sync final + upload CHANGELOG 9 rilis lama v1.37–v1.45 → terverifikasi 9×60 aset + CHANGELOG 922.977 B digest `fc51695b…`. Temuan: setelah PR #153 merged tanpa sync ulang, body rilis 9.286 char ≠ notes main 9.556 char/9.640 B dan 7/52 pendamping mismatch main (`CHANGELOG.md`, `release-notes-v1.46.0.md`, `loop-notes.md`, `portfolio.md`, `replacement-matrix.md`, `roadmap.md`, `rust-app.md`) → issue verification-finding **#154** (dispatch ulang sync + verifikasi body==notes/52/52). Audit §171.

## Unreleased — docs(release): catat sync final v1.46.0-deterministic (52/52 0 mismatch, 9 rilis lama 60 aset) — 2027-01-02

- **Sync final pasca-merge PR #150 (`e588f6c`):** `sync-release-assets.yml` (`tag=v1.46.0-deterministic`, `ref=main`, `update_body=true`) run `53234619183` **success** (22s) → **52/52 aset pendamping 0 mismatch**, body exact **9.286 char / 9.368 B**, `CHANGELOG.md` **922.977 B** digest `fc51695bd01bb77aff2aebca8f0e568e02c602cf020fdd6d3f68f7ddf1fab933` == main; 60 aset di rilis v1.46.0.
- **Rilis lama:** upload `CHANGELOG.md` manual (staging nama `CHANGELOG.md`, `--clobber`) ke 9 rilis v1.45.0–v1.37.0 → semua tetap **60 aset** digest `fc51695bd01b…`.
- **Docs:** `docs/release-notes/v1.46.0.md` Bukti rilis (sync); `deterministic/README.md` + `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md`; `docs/roadmap.md`; `docs/onboarding.md` §6; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.

## Unreleased — arahan owner Grasshopper referensi utama: docs/INSIGHTS + QUALITY dilengkapi, audit kernel/loose geometry + determinisme meta jam → issue #151 & #152 — 2027-01-02 09:17 WIB / 02:17 UTC reviewer HOME-6

- Arahan owner 2 Jan 2027 02:13 UTC: Grasshopper referensi konsistensi utama SELM + kernel loose geometry/definisi parametrik. `docs/INSIGHTS-cad.md` +S7 (Grasshopper data structures item/list/tree, GH2 solver/bake, Rhino objects NURBS terbuka/tertutup/trimmed/polysurface) + keputusan 7–8; `docs/QUALITY.md` item #3 🟡 (DSL ✅ vs parametrik Grasshopper belum), #12 🟡 (meta jam), item baru #13 ❌ (kernel loose geometry + definisi parametrik), target prioritas #1–#2, standar Grasshopper.
- Audit tes nyata: `solidFromVertices(null,null)` tanpa validasi; `solidVolume` kotak 1000³ tertutup = 999999999.9999999 dan kotak terbuka 5 face = sama (open shell tidak terdeteksi); loose triangle/non-manifold/degenerate 0; stray vertex [5000,5000,5000] memperluas bounds 5000³; design graph wall+label+open polyline → elements 3/solids 1, bounds hanya wall, verify errors/warnings kosong; nodegraph 10 tipe tanpa data tree; `buildParametricDesign({})` 38 elemen layout tetap; dua run `selm.house.layout` + `selm.export.json` 72.749 B `equal false` (hanya meta createdAt/updatedAt jam). Issue verification-finding **#151** (kernel loose geometry + parametrik) dan **#152** (determinisme meta jam). Audit §170.

## Unreleased — docs(release): bukti rilis v1.46.0-deterministic (60 aset + 4/4 sha256 + smoke GUI) — 2027-01-02

- **Rilis `v1.46.0-deterministic` terbit:** tag/commit `143c3c1` di main, published **2027-01-02T02:04:29Z**, `gh release create --verify-tag --title "SELM 1.46.0 — onboarding/first-run 4 langkah" --notes-file docs/release-notes/v1.46.0.md`; workflow `release-archives.yml` `53233368388` success (ubuntu-22.04 02:04:38–02:07:43 = 3m05s, windows-latest 02:04:34–02:08:39 = 4m05s, companion-assets 02:08:46–02:08:59 = 13s) → **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**.
- **Checksum (unduh nyata):** `selm-1.46.0-linux-x86_64.tar.gz` **7.661.243 B** `f5f8fc45d270e7a8e7f87b95f2f19bacfc2b5b39d2d23d1826f954e895bb9a0f`; `selm-1.46.0-windows-x86_64.zip` **7.271.966 B** `f0a0ea6102b7314e26048b74204478fe562bbe85a926ba5947720fa350e6ca16`; `selm-rs` **5.616.736 B** `3d3ce64a74dc03839af55c6f5144e690c2211efb22250b259a1d40daff8a38c5`; `selm-gui` **10.752.880 B** `fa47422baf4a480bf957698c3be1d806f0b3a0ef174b8ea4f48635e1e5be7548`.
- **Arsip & binary:** tar Linux 23 entri (termasuk `selm-deterministic.desktop` `Exec=selm-gui %F`/`Icon=selm-deterministic`/`Terminal=false`, ikon `.svg/.png/.ico`, `share/applications`, `share/icons/hicolor/scalable/apps`), zip Windows 11 file (termasuk ico/png); `selm-rs --version` = `selm-rs 1.46.0`; glibc maks `GLIBC_2.35` untuk `selm-rs` & `selm-gui`; 0 `VCRUNTIME140` di kedua exe; PE `selm-gui.exe` subsystem 2 = WINDOWS_GUI, `selm-rs.exe` subsystem 3 = WINDOWS_CUI.
- **Smoke GUI aset rilis (xvfb):** `SMOKE_GUI_OK` — window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.544 B**; tanpa display error jelas `selm-gui error: winit EventLoopError: ...`.
- **Docs:** `docs/release-notes/v1.46.0.md` status released + Bukti rilis; `launcher/manifest.json` `releasedAt` `2027-01-02T02:04:29Z`; `deterministic/README.md` + `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md` target #1; `docs/roadmap.md`; `docs/onboarding.md`; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.
- **Jujur:** sync final `sync-release-assets.yml` (`tag=v1.46.0-deterministic`, `ref=main`, `update_body=true`) + upload `CHANGELOG.md` manual ke rilis lama dikerjakan pasca-merge PR bukti ini dan dicatat di PR/CHANGELOG berikutnya.

## Unreleased — audit rilis v1.46.0-deterministic (60 aset, 4/4 .sha256, tar 23/zip 11, smoke GUI arsip OK, 52/52 digest) + issue #144 masih terjadi di arsip — 2027-01-02 09:11 WIB / 02:11 UTC reviewer HOME-6

- Audit rilis `v1.46.0-deterministic` (published 2027-01-02T02:04:29Z, tag → `143c3c1`, 60 aset, workflow `53233368388` success): 4/4 `.sha256` OK (tar.gz 7.661.243 B `f5f8fc45…`, zip 7.271.966 B `f0a0ea61…`, selm-rs 5.616.736 B `3d3ce64a…`, selm-gui 10.752.880 B `fa47422b…`); tar 23 entri termasuk `.desktop` + ikon svg/png/ico, zip 11 file `unzip -tq` OK; `bin/selm --version`/`selm-rs --version` → 1.46.0; glibc maks `GLIBC_2.35`; PE `selm-gui.exe` subsystem 2 WINDOWS_GUI / `selm-rs.exe` 3 WINDOWS_CUI; smoke GUI arsip `SMOKE_GUI_OK` alive_at_8s=yes window `SELM Deterministic` clean_exit rc=0 screenshot 347.428 B; 52/52 digest pendamping == tree tag `143c3c1`. Temuan: issue #144 masih terjadi di arsip v1.46.0 (README arsip merujuk `../docs/assets/...` yang tidak disertakan) → dikomentari di #144, tetap OPEN. Pending 4b: notes masih release candidate, manifest `releasedAt` placeholder, sync body/manifest nyata. Audit §169.

## Unreleased — verifikasi PR #149 bump 1.46.0 + release notes onboarding (increment 4a) — 2027-01-02 08:54 WIB / 01:54 UTC reviewer HOME-6

- Verifikasi PR #149 (`chore(release): bump 1.46.0 + release notes onboarding (verify.sh VERIFY_OK)`, merge `5a393a3`, isi `6e294fb` + merge `561fa98`): 29 file +127/−42; bump seragam 1.46.0 (package/Cargo/CLI/MCP/web/recovery/GUI/manifest latest 1.46.0 entry placeholder/docs launcher/tests); `docs/release-notes/v1.46.0.md` release candidate; docs sinkron. Gate branch `6e294fb`: root **271/271** (193,2 dtk), verify.sh 62/62 `VERIFY_OK` (`web: SELM Deterministic 1.46.0`, `EVIDENCE_OK version=1.46.0`, 204,1 dtk), `RELEASE_ASSETS_OK count=52`; merged tree `5a393a3` beda hanya di CHANGELOG/audit/onboarding/replace-all-matrix (kode identik). Pending 4b: rilis v1.46.0-deterministic 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync; latest tetap v1.45.0. Baris verifikasi `docs/onboarding.md`; audit §168.

## Unreleased — chore(release): bump 1.46.0 + release notes onboarding (increment 4a) — 2027-01-02

- **Siklus 10 increment 4a (PRODUK UTAMA — rilis onboarding):** bump seragam 1.45.0 → **1.46.0** — `deterministic/package.json` (version + description), `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, `deterministic/src/cli.js`, `mcp/server.js`, `recovery/index.js`, `web/server.js`, `crates/selm-gui/src/main.rs`, `scripts/export-all.mjs`, `scripts/gen-rust-validation.py`, `benchmarks/rust/rust-validation.json`/`.md`, `launcher/manifest.json` (latest 1.46.0 + entry baru `v1.46.0-deterministic` placeholder `releasedAt 2027-01-02T00:00:00Z` + notes onboarding), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`.
- **Docs rilis:** `docs/release-notes/v1.46.0.md` (release candidate — fitur onboarding 4 langkah + bukti visual + batas jujur + verifikasi bump; bukti rilis diisi 4b); `deterministic/README.md` (judul 1.46.0 + rilis 1.46.0), `deterministic/docs/{loop-notes,portfolio,replacement-matrix,roadmap,rust-app}.md`; `docs/QUALITY.md` target #1; `docs/roadmap.md`; `docs/onboarding.md` status + §6; `docs/COMPETITORS.md`; CHANGELOG root + deterministic.
- **Verifikasi bump:** `tests/launcher.test.js` **8/8**; deterministic tests **62/62**; `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.46.0 renders=10 gui=22 dwg=31/37`); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` → `SELM Deterministic 1.46.0`.
- **Jujur:** rilis `v1.46.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + rilis lama CHANGELOG manual belum dikerjakan (increment 4b); root `npm test` 271/271 (increment 3) tidak dijalankan ulang di bump (hanya string versi/docs).

## Unreleased — addendum reviewer: koreksi angka root test stale `replace-all-matrix.md` (226/216/191 → 271/271) + pengukuran ulang bukti visual onboarding — 2027-01-02 08:42 WIB / 01:42 UTC reviewer HOME-6

- **Konteks**: PR #148 (merge `9e5ad71`) sudah diverifikasi PASS di audit §166 (`08e71e8`). Run ini mengulang gate penuh secara independen di `9e5ad71`: root `npm test` **271/271 pass, 0 fail, 0 skipped** (150,0 dtk), `tests/onboarding.test.js` **5/5** (ok 160–164), `bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe hidup (`node src/cli.js web --port 48432`, dimatikan)**: `GET /api/onboarding` 200 (1700 B, 4 langkah, 3 honesty, defaults cocok); `POST` 404; `/core/onboarding.js` 200; `/` 74.381 B memuat `aria-controls="onboarding"`/`aria-expanded="false"`/`aria-describedby="onboarding-body onboarding-hint"`; `app.js` 231.254 B dengan `setAttribute("aria-expanded"` 2×; `styles.css` `:focus-visible` 1×.
- **Temuan docs stale (non-blocking, dikoreksi reviewer)**: `docs/replace-all-matrix.md` angka root test tertinggal di tiga tempat — §0 `226/226`, §1 `191 test`, §8 `216/216` → dikoreksi ke **271/271** (58 berkas `tests/*.test.js`, diukur di `9e5ad71`) + daftar modul §8 dilengkapi `plan-recognition 5 + onboarding 5`.
- **Bukti visual diukur numerik (PIL 13.0.0)**: `selm-onboarding-tour.gif` GIF89a **960×600, 8 frame × 1500 ms = 12,0 dtk, 396.219 B** (klaim "12 dtk" kini terverifikasi angka); 5 PNG semuanya **1440×900** (`empty` 209.975 B, `step1` 212.075 B, `3d` 285.134 B, `sheets` 44.142 B, `takeoff` 303.981 B); embed `README.md` + `deterministic/README.md` cocok file → tidak ada tautan media putus. Inspeksi visual `empty` + `step1` = UI SELM asli (empty-state "Belum ada geometri", overlay "Langkah 1/4" + 3 honesty notes).
- **Status**: 0 PR terbuka; 1 issue terbuka (#144 — arsip rilis v1.45.0 tidak menyertakan `docs/assets`, kini 6 aset onboarding bertambah yang dirujuk README arsip); rilis latest `v1.45.0-deterministic`; CLI `SELM Deterministic 1.45.0`; `/data` 77% (4,6 GiB bebas); 0 proses web tersisa.
- **Jujur**: commit reviewer **docs-only**; 2 dari 5 PNG diinspeksi visual, 3 PNG lain + frame GIF lain dicek dari header/stream; bukti visual onboarding dibuat builder via harness `file://` + payload server, bukan e2e browser ke server hidup.

## Unreleased — verifikasi PR #148 increment 3 onboarding (hardening + bukti visual GIF/screenshot + QUALITY #10 ✅) — 2027-01-02 08:36 WIB / 01:36 UTC reviewer HOME-6

- Verifikasi PR #148 (`feat(onboarding): hardening + bukti visual GIF/screenshot 4 langkah + QUALITY #10 selesai (increment 3)`, merge `9e5ad71`, isi `358322c`): 18 file +61/−16 + 6 aset biner; hardening aria `aria-controls`/`aria-expanded`/`aria-describedby`/`:focus-visible`; aset valid 5 PNG 1440×900 + GIF 960×600 8 frame **396.219 B** (≤5 MB), angka cocok klaim §7, di-embed README + deterministic/README; tes fokus 5/5 (5,6 dtk), root **271/271** (180,5 dtk), verify.sh 62/62 `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`, 199,1 dtk); docs sinkron (QUALITY #10 ✅, roadmap, COMPETITORS, onboarding.md). Tidak ada temuan; sisa increment 4 bump/rilis v1.46.0. Baris verifikasi `docs/onboarding.md`; audit §166.

## Unreleased — feat(onboarding): hardening + bukti visual (GIF 4 langkah + 5 screenshot) + QUALITY #10 ✅ (increment 3) — 2027-01-02

- **Siklus 10 increment 3 (PRODUK UTAMA — pengalaman user):** hardening UI onboarding — `#btn-onboarding` `type="button"` + `aria-controls="onboarding"` + `aria-expanded` (diperbarui `renderOnboarding`), `#onboarding` `aria-describedby="onboarding-body onboarding-hint"`, `:focus-visible` outline untuk tombol onboarding/empty-state/topbar, target sentuh 44 px, `prefers-reduced-motion`, Esc; tes ke-5 diperluas memeriksa marker aria + `setAttribute("aria-expanded"` + `:focus-visible`.
- **Bukti visual nyata (`docs/assets/`):** `selm-onboarding-tour.gif` (12 dtk, 960×600, 8 frame, **396.219 B**), `selm-onboarding-empty.png` (209.975 B), `selm-onboarding-step1.png` (212.075 B), `selm-onboarding-3d.png` (285.134 B), `selm-onboarding-sheets.png` (44.142 B), `selm-onboarding-takeoff.png` (303.981 B); di-embed di `README.md` + `deterministic/README.md` bagian Media.
- **Isi bukti:** alur 4 langkah dijalankan pada `index.html`/`styles.css`/`app.js` asli + payload server deterministik (state/design/plan.svg/axon.svg/takeoff/cashflow/links/shares/onboarding + `sheets.html` nyata) lewat harness statis `file://` + CDP karena Chromium headless di device ini tidak dapat mengakses localhost: empty-state 0 elemen → Langkah 1/4 → `Muat demo house` (`selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`) → 27 elemen, Plan 2D, Langkah 2/4 → 3D 42/42 solids 262 face → Langkah 3/4 → `Buka Sheets` (`window.open` `/api/export/sheets.html`) → Langkah 4/4 tombol `Selesai` tampil → tab 4D/5D (Rp 48,9 jt · 120 hari · 27 aktivitas · Gantt 4D · cash flow 5D · takeoff) → `Buka 4D/5D` → overlay `hidden`, tab `schedule` aktif; A-101 Floor Plan dari `sheets.html` server nyata.
- **Docs:** `docs/QUALITY.md` item #10 **✅ 2027-01-02** + log §2 + target §3; `docs/onboarding.md` status + §6 + §7 bukti increment 3; `docs/roadmap.md`; `docs/COMPETITORS.md`; README + deterministic/README media; CHANGELOG root + deterministic.
- **Verifikasi:** `node --test tests/onboarding.test.js` **5/5 pass** (8,7 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (180,8 dtk); `git diff --check` bersih.
- **Jujur:** capture visual via harness `file://` + payload server (bukan Chromium ke server hidup/e2e browser headless); `window.open` di harness hanya mencatat URL (sheets nyata diverifikasi terpisah); tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock; sisa increment 4 bump/rilis v1.46.0.

## Unreleased — verifikasi klaim onboarding/first-run COMPETITORS.md vs sumber resmi + koreksi status stale — 2027-01-02 08:19 WIB / 01:19 UTC reviewer HOME-6

- Verifikasi klaim matriks #10 (SketchUp onboarding templates, FreeCAD start page, AutoCAD start tab) vs sumber resmi: `help.sketchup.com/en/sketchup/setting-templates` (Model Templates, last updated Sep 29 2026), `help.autodesk.com` About the Start tab (AutoCAD 2027), `wiki.freecad.org/Release_notes_1.0` (Start page) — cocok, tanpa overclaim. Koreksi status stale `docs/COMPETITORS.md` §2.3 AutoCAD (onboarding masih "increment 0; implementasi increment 1–4 berikutnya") → increment 0–2 selesai (PR #145 `dd0ada5`, PR #146 `81368f0`, PR #147 `d2f1322`; root 271/271), sisa increment 3–4; tambah baris verifikasi. Audit §165.

## Unreleased — koreksi docs stale setelah increment 1–2 onboarding (QUALITY #10 & roadmap) + review lanjutan PR #147 — 2027-01-02 08:05 WIB / 01:05 UTC reviewer HOME-6

- Review lanjutan PR #147 (merge `d2f1322`): statis `app.js`/`server.js`/`index.html`/`styles.css`/`tests/onboarding.test.js` cocok spec §3–§4, tidak ada temuan kode. Ditemukan docs stale: `docs/QUALITY.md` #10 + target siklus masih status increment 0, `docs/roadmap.md` masih "Increment 1–4 belum dikerjakan", dan daftar target QUALITY duplikat 3/3/4 — dikoreksi docs-only (increment 0–2 selesai, sisa increment 3 hardening+bukti & increment 4 bump/rilis v1.46.0; daftar target dirapikan 1–4). Audit §164.

## Unreleased — verifikasi PR #147 increment 2 onboarding (endpoint `GET /api/onboarding` + UI overlay/empty-state + wiring `app.js`) — 2027-01-02 07:59 WIB / 00:59 UTC reviewer HOME-6

- **PR #147** (`feat(onboarding): GET /api/onboarding + overlay/empty-state UI + wiring (increment 2)`, merge `d2f1322`, isi `15f5163`/`c2099a1`, 2027-01-02T00:55:03Z): 8 file `+384/−4` — `src/web/server.js` +10, `index.html` +38/−1, `app.js` +238/−2, `styles.css` +31, `tests/onboarding.test.js` +63/−1, `docs/onboarding.md` +2/−1, CHANGELOG root/det +8.
- **Gate pada `d2f1322`**: `tests/onboarding.test.js` **5/5 pass** (4,1 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (125,7 dtk); `bash deterministic/scripts/verify.sh` → 62/62, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `GET /api/onboarding` **200 (1700 B)** 4 langkah + 3 honesty + defaults persis spec; `POST` **404**; `/core/onboarding.js` **200**; `GET /` **200 (74.267 B)** marker `btn-onboarding`/`#onboarding`/`onboarding-empty`/`onboarding-title`/`onboarding-honesty` ada; `app.js` 12/12 fungsi onboarding + 147 kemunculan; `styles.css` 25 kemunculan; `/api/export/sheets.html` **200** (target langkah nyata).
- **Status**: CLI `SELM Deterministic 1.45.0`; `tests/*.test.js` **58** berkas; rilis latest `v1.45.0-deterministic`; 0 PR terbuka; 1 issue terbuka (#144); 0 proses web tersisa; `/data` 76% (4,8 GiB bebas).
- **Jujur**: verifikasi dokumentasi-saja (docs-only commit reviewer); UI diverifikasi lewat probe HTTP + grep, bukan e2e browser headless.
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 3 siklus 10 (hardening + bukti screenshot/GIF tur) → increment 4 bump 1.46.0 + rilis `v1.46.0-deterministic`; alternatif: perbaikan issue #144, responsivitas UI terukur (QUALITY #6), audit aksesibilitas (QUALITY #8). Audit §163.

## Unreleased — feat(onboarding): endpoint `GET /api/onboarding` + UI overlay/empty-state + wiring `app.js` (increment 2) — 2027-01-02

- **Siklus 10 increment 2:** `src/web/server.js` — import core onboarding + route read-only `GET /api/onboarding` → 200 `{ ok:true, defaults, steps (4), honestyNotes (3) }`, tanpa artifact/tool/state server (`POST /api/onboarding` → 404, `rt.project.artifacts["onboarding"]` tetap `undefined`).
- **UI web:** `src/web/public/index.html` — tombol topbar `#btn-onboarding` ("Mulai"), overlay `<section id="onboarding" class="onboarding hidden" role="dialog" aria-modal="false" aria-labelledby="onboarding-title">` dengan `#onboarding-progress` (`aria-live="polite"`), `#onboarding-title`, `#onboarding-body`, `#onboarding-hint`, `#onboarding-actions` (`#btn-onboarding-prev`/`-action`/`-next`/`-dismiss`/`-done`/`-restart`), `#onboarding-honesty` (3 catatan jujur), `#onboarding-close`; empty-state `#onboarding-empty` di `#plan-view` dengan `#btn-onboarding-empty-start` dan `#btn-onboarding-empty-demo`. `src/web/public/app.js` — import `/core/onboarding.js`; `loadOnboardingData`, `onboardingReadState`/`onboardingWriteState` (`localStorage` key `selm.onboarding.v1`, fallback memori), `renderOnboarding`, `renderOnboardingEmpty`, `startOnboarding`, `nextOnboarding`, `prevOnboarding`, `dismissOnboarding`, `completeOnboarding`, `runOnboardingAction`, `resetOnboarding`, `openOnboardingSheets`, `runEmptyOnboardingDemo`; auto-show saat boot setelah `refreshState` + `loadOnboardingData`; `Esc` menutup overlay (palette tetap prioritas); `loadSvg` mempertahankan empty-state; aksi memakai tool/endpoint yang ada (demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, tab Canvas/4D-5D, sheets `/api/export/sheets.html`, scroll `#sched-cards` hormat `prefers-reduced-motion`). `src/web/public/styles.css` — `.onboarding` fixed card kanan bawah (tidak memblokir interaksi utama), `.onboarding-actions`, `.onboarding-honesty`, `.onboarding-empty`, tombol `min-height: 44px`, `@media (prefers-reduced-motion: reduce)`.
- **Tes:** `tests/onboarding.test.js` tes ke-5 diperluas (cross-process determinism + wiring): `GET /api/onboarding` 200 (4 langkah/3 honesty/defaults cocok), `POST` 404 tanpa artifact, semua marker ID HTML + `role="dialog"`/`aria-labelledby`/`aria-live="polite"`, 12 fungsi `app.js` + `localStorage` + `selm.onboarding.v1` + `prefers-reduced-motion`, marker `styles.css` + `prefers-reduced-motion`, `/core/onboarding.js` 200 `javascript`. `node --test tests/onboarding.test.js` **5/5 pass** (9,8 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (180,8 dtk).
- **Docs:** `docs/onboarding.md` status + §7 bukti increment 2; CHANGELOG root + deterministic.
- **Jujur:** belum ada screenshot/GIF tur 4 langkah/empty-state maupun uji e2e browser headless (increment 3); tur web UI saja (bukan Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock.

## Unreleased — verifikasi run reviewer HOME-6 ketigapuluh enam: tanpa PR merged baru sejak #146, gate penuh 271/271 + verify.sh 62/62 VERIFY_OK — 2027-01-02 07:53 WIB / 00:53 UTC reviewer HOME-6

- **PR merged baru**: tidak ada. PR terakhir tetap #146 (onboarding core, merge `81368f0`) yang sudah PASS di audit §161; 0 PR terbuka, 1 issue terbuka (#144 README arsip v1.45.0 merujuk `../docs/assets/...`).
- **Gate penuh di `3bc6c01`**: root `node --test tests/*.test.js` **271/271 pass, 0 fail, 0 skipped** (214,1 dtk); `tests/onboarding.test.js` 5/5; `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → 62/62, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: core onboarding cocok spec (4 langkah, honesty 3, start/next/prev/dismiss, clamp 99→3 / −2→0, versi 2→new 0, `Object.isFrozen` true, summary active 2 → `open-sheets`); `version` yang tidak ada → `new` 0 (koersi hanya string angka seperti `"1"`). Increment 2 (endpoint `GET /api/onboarding` + UI `#btn-onboarding`/`#onboarding`) **belum ada** — `grep onboarding` di `index.html`/`app.js`/`src/` = 0 kemunculan.
- **Status**: CLI `SELM Deterministic 1.45.0`; `release-assets --check` `RELEASE_ASSETS_OK count=52`; `tests/*.test.js` **58** berkas; launcher manifest latest 1.45.0 (38 entri); rilis latest `v1.45.0-deterministic`; 0 proses web tersisa; `/data` 76% (4,8 GiB bebas).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 2 siklus 10 (endpoint `GET /api/onboarding` read-only + UI overlay/empty-state + wiring `app.js` + tes, root 271 → 276/277). Audit §162.

## Unreleased — verifikasi PR #146 increment 1 onboarding core + 5 tes (root 271/271) — 2027-01-02 07:47 WIB / 00:47 UTC reviewer HOME-6

- Verifikasi PR #146 (`feat(onboarding): core state machine + 4 langkah + 5 tes (root 271/271)`, merge `81368f0`, isi `0b6ec00`/`8aa2e82`): 5 file +302 (`src/core/onboarding.js` 136, `tests/onboarding.test.js` 151, `docs/onboarding.md` +1, CHANGELOG root/det +7); tes fokus 5/5 (1,1 dtk), root **271/271** (163,1 dtk), verify.sh 62/62 `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`); probe independen cocok spec (4 langkah, honesty 3, transisi start/next/prev/dismiss/complete/reset, clamp, summary, currentStep). Catatan minor non-blocking: `version:"1"` diterima via koersi `Number`, tes ke-5 = determinisme lintas-proses (wiring UI+endpoint menyusul increment 2); tidak ada temuan. Baris verifikasi di `docs/onboarding.md`; audit §161.

## Unreleased — feat(onboarding): core state machine + 4 langkah + 5 tes (root 266 → 271/271) — 2027-01-02

- **Siklus 10 increment 1:** `src/core/onboarding.js` — `ONBOARDING_DEFAULTS` beku (`version 1`, `storageKey selm.onboarding.v1`, `totalSteps 4`, `maxStep 3`, demo `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`, `stamp 1970-01-01T00:00:00`), `ONBOARDING_STEPS` beku 4 langkah (`demo-house`/`view-plan-3d`/`open-sheets`/`review-takeoff`), `ONBOARDING_HONESTY_NOTES` 3 poin, `normalizeOnboardingState`, `onboardingStart/Next/Prev/Dismiss/Complete/Reset`, `onboardingCurrentStep`, `onboardingSummary`, `onboardingShouldShow` — pure JS deterministik tanpa clock/random/cloud.
- **Tes:** `tests/onboarding.test.js` 5 tes — defaults/steps/honesty; normalisasi/clamp/tanpa mutasi; transisi start/next/prev/dismiss/complete/reset; currentStep/summary/shouldShow semua status; determinisme lintas proses `spawnSync` + imutabilitas. `node --test tests/onboarding.test.js` **5/5 pass** (0,8 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (122,9 dtk; sebelumnya 266).
- **Docs:** `docs/onboarding.md` §7 bukti increment 1; CHANGELOG root + deterministic.
- **Jujur:** belum ada endpoint `GET /api/onboarding`, UI overlay/empty-state, `styles.css`, maupun screenshot/GIF (increment 2–3); tur web UI saja (bukan Rust GUI/video/narasi).

## Unreleased — verifikasi PR #145 spec onboarding/first-run (docs-only) — 2027-01-02 07:30 WIB / 00:30 UTC reviewer HOME-6

- Verifikasi PR #145 (`docs(spec): onboarding/first-run QUALITY #10`, merge `dd0ada5`, isi `f911c4e`): 6 file +101/−4 docs-only; baseline cocok (`src/core/onboarding.js` & `tests/onboarding.test.js` belum ada, index.html `#btn-palette`+`#plan-view`, `selm.house.layout` 27 elemen wall 17/floor 5/label 5 solids 42 floorAreaM2 80, root 266/266, verify.sh 62/62 `VERIFY_OK`, launcher 8/8, rilis v1.45.0 60 aset); catatan editorial minor §3.2 pertanyaan inline `onboardingPrev` sudah dijawab (non-blocking); tidak ada temuan. Baris verifikasi di `docs/onboarding.md`; audit §160.

## Unreleased — spec onboarding/first-run (QUALITY #10, target v1.46.0) — 2027-01-02

- **Spec docs-only** `docs/onboarding.md`: tur first-run web UI 4 langkah (demo house `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` → 2D Plan/3D → Construction Sheets `/api/export/sheets.html` → Takeoff/5D), overlay `#onboarding` + tombol topbar `#btn-onboarding` + empty-state `#onboarding-empty`, `localStorage` key `selm.onboarding.v1` (fallback memori), endpoint read-only `GET /api/onboarding` (tanpa artifact/tool), state machine pure JS `src/core/onboarding.js` (`ONBOARDING_DEFAULTS`, `ONBOARDING_STEPS` 4 langkah, `ONBOARDING_HONESTY_NOTES` 3 poin, `normalizeOnboardingState`, `onboardingStart/Next/Prev/Dismiss/Complete/Reset`, `onboardingCurrentStep`, `onboardingSummary`, `onboardingShouldShow`), aksesibilitas `role="dialog"`/`aria-labelledby`/`aria-live`/Esc/target ≥44 px/`prefers-reduced-motion`; `tests/onboarding.test.js` 5 tes, root 266 → target **271/271**, target rilis **v1.46.0**.
- **Docs sinkron:** `docs/QUALITY.md` item #10 (spec selesai, target v1.46.0) + target material siklus; `docs/roadmap.md` bagian `Sedang dikerjakan (1.46.0-dev)`; `docs/COMPETITORS.md` gap P2; CHANGELOG root + deterministic. Docs-only, root tetap 266/266.
- **Jujur:** tur web UI saja (bukan tur Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock, aksi memakai tool/endpoint yang ada dan tidak mengubah design/takeoff tanpa aksi user; increment 1–4 (core, UI, hardening+bukti, bump/rilis) belum dikerjakan.

## Unreleased — audit aset visual README arsip rilis v1.45.0: embed media putus (../docs/assets tidak disertakan) → issue #144 — 2027-01-02 12:15 WIB / 05:15 UTC reviewer HOME-6

- Audit arahan visual README tiap rilis: README.md main + README-RELEASE.md arsip OK (visual/audiovisual/animasi/ikon tampil di main). Temuan: README.md di arsip v1.45.0 (tar 14 file, zip 11 file) merujuk ../docs/assets/selm-ui.png, selm-design-to-sheets.gif, selm-turntable.mp4, selm-icon.png yang tidak disertakan → embed putus di arsip. Dibuka issue #144 (verification-finding) untuk builder.
- Audit arsip rilis lama v1.26–v1.43 sudah ada di section sebelumnya (tidak diulang). 0 PR terbuka; 1 issue terbuka (#144). Audit §159.

## Unreleased — run reviewer HOME-6 ketigapuluh lima: tanpa PR merged baru (0 PR / 0 issue terbuka), gate penuh main `b9de5e7` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`), screenshot `#m5-planrecognize` tetap belum bisa diambil (chromium headless hang) — 2027-01-02 07:10 WIB / 00:10 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak PR #143 (`32941a3`, sudah PASS di §157); `gh pr list --state open` dan `gh issue list --state open` keduanya kosong. Rilis latest tetap `v1.45.0-deterministic` (published 2027-01-01T23:27:34Z).
- Gate penuh di `b9de5e7`: root `npm test` **266/266 pass** (118,6 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (80,3 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.45.0`, `EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`, rust native di-skip, **`VERIFY_OK`**. Tanpa regresi.
- Probe independen: `CLI --version` = `SELM Deterministic 1.45.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `tests/*.test.js` 57 berkas; `launcher/manifest.json` latest 1.45.0 (38 versi) entry 1.45.0 `releasedAt` `2027-01-01T23:27:34Z` (placeholder sudah terisi); root `GET /` 200 / 71.491 B dengan marker `#m5-planrecognize`.
- Percobaan menutup sisa bukti visual: server web jalan (`GET /` 200) tetapi `chromium --headless=new --screenshot` atas localhost **hang** (90 dtk, tanpa PNG) — keterbatasan environment device yang berulang, bukan defect produk; 0 proses web tersisa setelah cleanup.
- Tidak ada temuan; 0 issue `verification-finding` dibuka. `/data` 77% (4,7 GiB bebas). Audit §158.

## Unreleased — verifikasi PR #142/#143 bukti rilis v1.45.0 + finalisasi notes/manifest/body/sync — 2027-01-02 11:35 WIB / 04:35 UTC reviewer HOME-6

- PR #142 (bukti rilis 1.45.0, merge 7a26621) + PR #143 (sync pendamping 52/52 0 mismatch + rilis lama 60 aset, merge 32941a3) terverifikasi PASS; docs-only tanpa kode produksi.
- Probe independen main 32941a3: notes status released + Bukti rilis cocok audit §156 (60 aset, 4 ukuran/digest, workflow 53216253958, tag 18b6d91, tar 23 entri, zip 11 file, selm-rs 1.45.0, GLIBC_2.35, PE subsystem selm-gui.exe 2 WINDOWS_GUI / selm-rs.exe 3 WINDOWS_CUI, .desktop + ikon di arsip); manifest releasedAt 2027-01-01T23:27:34Z; sync 53218958512 + 53220008341 success → body 10.853 B == notes 10.852 B + newline; 52/52 digest pendamping == main (0 mismatch); rilis lama v1.44.0/v1.43.0/v1.42.0 60 aset. Transient drift 4 file sebelum sync kedua selesai lalu hilang (pola berulang, non-blocking). Audit §157.

## Unreleased — sync pendamping/body v1.45.0-deterministic 52/52 0 mismatch + rilis lama 60 aset — 2027-01-02

- **Sync pasca-merge PR bukti rilis:** `sync-release-assets.yml` (`tag=v1.45.0-deterministic`, `ref=main`, `update_body=true`) run **`53218958512` success** → verifikasi via `git archive origin/main` + `release-assets.mjs --json` vs `gh release view --json assets,body`: **52/52 aset pendamping 0 mismatch**, body exact **10.544 B**, `CHANGELOG.md` **893.484 B** digest `a8677fce54dd…` == main; total aset tetap **60**.
- **Rilis lama:** upload manual `CHANGELOG.md` (staging nama `CHANGELOG.md`) ke 8 rilis lama `v1.44.0-deterministic`–`v1.37.0-deterministic`, semua tetap **60 aset** dengan digest `a8677fce54dd…` == main.
- **Docs sinkron:** `docs/release-notes/v1.45.0.md` (Bukti rilis final + sync), `docs/plan-recognition.md` §7, `deterministic/docs/{loop-notes,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md` (baris wall/room recognition lite ✅ 1.45.0), `docs/replace-all-matrix.md` (bullet wall/room recognition lite 1.45.0), CHANGELOG root + deterministic.
- **Jujur:** `CHANGELOG.md` di main berubah lagi karena entri sync ini → dispatch sync final pasca-merge PR ini + upload ulang `CHANGELOG.md` ke 8 rilis lama (bukti final dicatat di laporan/Drive); screenshot kartu web `#m5-planrecognize` belum diambil; batas DXF ASCII lite tidak berubah.

## 1.45.0 — bukti rilis v1.45.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI SMOKE_GUI_OK + app desktop sejati — 2027-01-02

- **Rilis `v1.45.0-deterministic` terbit** (tag/commit `18b6d91`, published **2027-01-01T23:27:34Z**, workflow `release-archives.yml` `53216253958` success: ubuntu 3m27s, windows 4m14s, companion 15s): **60 aset** (8 inti + 52 pendamping via `companion-assets`), **4/4 `.sha256` lolos** setelah unduh nyata — `selm-1.45.0-linux-x86_64.tar.gz` **7.651.135 B** `c40aca3a7d0a…`, `selm-1.45.0-windows-x86_64.zip` **7.261.970 B** `51e95eff9ade…`, `selm-rs` **5.616.752 B** `bd7acb1f4af4…`, `selm-gui` **10.752.888 B** `91e97951e204…`.
- **Isi arsip:** tar Linux **23 entri** (bin/selm, selm-rs, selm-gui, README/README-RELEASE/CHANGELOG, docs/architecture.md, docs/rust-app.md, ikon `selm-deterministic.svg/.png/.ico`, `selm-deterministic.desktop`, `share/applications/selm-deterministic.desktop`, `share/icons/hicolor/scalable/apps/selm-deterministic.svg`); zip Windows **11 file** (bin/selm.cmd, bin/selm.ps1, docs, README, `selm-gui.exe`, `selm-rs.exe`, `selm-deterministic.ico`, `selm-deterministic.png`).
- **Binary & app desktop sejati:** `selm-rs --version` = `selm-rs 1.45.0`; glibc maks `GLIBC_2.35` untuk `selm-rs` dan `selm-gui`; 0 `VCRUNTIME140` di arsip Windows; PE `selm-gui.exe` subsystem **2 = WINDOWS_GUI** (tanpa jendela konsol), `selm-rs.exe` subsystem 3 = WINDOWS_CUI; `.desktop` `Terminal=false`, `Exec=selm-gui %F`, `Icon=selm-deterministic`; ikon `.svg/.png/.ico` ada di arsip Linux + zip Windows.
- **Smoke GUI dari aset rilis (xvfb):** `SMOKE_GUI_OK` — binary diunduh dari rilis (`chmod +x`), window `SELM Deterministic`, alive_at_8s=yes, clean_exit rc=0, screenshot **347.403 B**; tanpa display gagal jelas `selm-gui error: winit EventLoopError`.
- **Manifest & docs:** `launcher/manifest.json` `releasedAt` `2027-01-01T23:27:34Z`; `docs/release-notes/v1.45.0.md` status released + Bukti rilis; README, deterministic/README, deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md, docs/roadmap.md, docs/COMPETITORS.md, docs/QUALITY.md (item #1 bukti rilis lengkap + item #5 wall/room lite tuntas 1.45.0), docs/plan-recognition.md §7 + §6 centang.
- **Jujur:** sync pendamping/body + upload `CHANGELOG.md` manual ke rilis lama tetap 60 aset dijalankan pasca-merge PR bukti rilis (bukti di PR berikutnya); screenshot kartu web `#m5-planrecognize` belum diambil (UI diverifikasi wiring + HTTP probe); batas DXF ASCII lite tidak berubah.

## Unreleased — audit rilis v1.45.0-deterministic PASS (60 aset, 4/4 .sha256, tar 23 entri + .desktop/ikon, smoke GUI, 52/52 digest) — 2027-01-02 10:40 WIB / 03:40 UTC reviewer HOME-6

- Rilis v1.45.0-deterministic published 2027-01-01T23:27:34Z, tag → commit 18b6d91, 60 aset, workflow 53216253958 success (3 job).
- Unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK: tar.gz 7.651.135 B c40aca3a…, zip 7.261.970 B 51e95eff…, selm-rs 5.616.752 B bd7acb1f…, selm-gui 10.752.888 B 91e97951… (naik karena ikon ter-embed); tar 23 entri termasuk .desktop + ikon svg/png/ico + share/applications + share/icons/hicolor/scalable/apps, selm-rs/bin/selm 1.45.0, glibc GLIBC_2.35, ikon identik docs/assets; zip 11 file (+ .ico + .png) unzip -tq OK VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.634 B.
- 52/52 digest pendamping == main 18b6d91 (0 mismatch); body 7.747 B == docs/release-notes/v1.45.0.md main. Pending 5b: notes masih release candidate + manifest releasedAt 1.45.0 placeholder 2027-01-01T00:00:00Z → perlu PR bukti rilis 5b. Audit §156.

## Unreleased — verifikasi PR #141 bump 1.45.0 + docs rilis wall/room recognition lite PASS (VERIFY_OK) — 2027-01-02 09:40 WIB / 02:40 UTC reviewer HOME-6

- PR #141 chore(release): bump 1.45.0 + docs rilis wall/room recognition lite merge 018cc72 (isi fe78906) terverifikasi PASS: 29 file (versi 1.45.0 seragam package/Cargo/CLI/MCP/web/recovery/GUI/tests, launcher manifest latest 1.45.0 + entry baru, docs/release-notes/v1.45.0.md 39 baris, README/COMPETITORS/QUALITY/roadmap/spec, deterministic docs/benchmarks).
- Gate: CLI --version SELM Deterministic 1.45.0; tests/launcher.test.js 8/8 (16,1 dtk); deterministic tests 62/62 (74,2 dtk); verify.sh RC=0 VERIFY_OK (web SELM Deterministic 1.45.0, EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37); release-assets --check RELEASE_ASSETS_OK count=52.
- Pending 5b: notes masih release candidate; manifest releasedAt 1.45.0 placeholder 2027-01-01T00:00:00Z; rilis v1.45.0-deterministic belum terbit (latest v1.44.0). Audit §155.

## 1.45.0 — wall/room recognition lite + bump versi 1.45.0 (increment 5a, target rilis v1.45.0-deterministic) — 2027-01-02

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.44.0 → 1.45.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.45.0 + entry baru `v1.45.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.45.0-linux-x86_64.tar.gz`/`selm-1.45.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.45.0.md` (status release candidate): fitur wall/room recognition lite (`src/core/plan-recognition.js`: `PLAN_RECOGNITION_DEFAULTS`, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`), runtime artifact `plan-recognition`, tool `selm.plan.recognize/recognition/recognition.clear`, API `POST /api/plan/recognize` + `GET/DELETE /api/plan/recognition` + CSV, kartu Basis `#m5-planrecognize`, hardening round-trip + kasus sudut; angka acuan denah 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m² hash `a46a5d653a3e`, partisi x=5000 → 5 wall + 2 room 38.66125 m² hash `4cda388caf33`, polyline `A-ROOM` 2000×1000 → 2 m², ruang bersarang ditolak hash `2eb873789e8e`/`5bdb545e6f12`; root **266/266**.
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/COMPETITORS.md`, `docs/QUALITY.md`, `docs/plan-recognition.md` status increment 1–5a + §7 bukti 5a, CHANGELOG root + deterministic.
- Verifikasi bump: deterministic **62/62 pass** + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.45.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.45.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE tanpa DWG biner/ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT/OCR/lubang/ruang bersarang/dinding lengkung/wall opening, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG — bukan BIM authoring/wall opening recognition penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless; screenshot kartu belum diambil.
## Unreleased — run reviewer HOME-6 ketigapuluh empat: tanpa PR merged baru, gate penuh `f42a95d` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 05:53 WIB / 2027-01-01 22:53 UTC

- Tidak ada PR merged baru sejak #140 (sudah PASS §150/§151); 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`; increment 5 (bump 1.45.0 + rilis `v1.45.0-deterministic`) masih WIP tanpa commit dan tanpa PR di worktree builder HOME-5.
- Gate penuh di `f42a95d`: root `npm test` 266/266 pass (106,5 dtk); `deterministic/scripts/verify.sh` → deterministic 62/62 pass, `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Tidak ada temuan produk / regresi. Audit §154.

## Unreleased — run reviewer HOME-6 ketigapuluh tiga: tanpa PR merged baru, gate penuh `8395e9f` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 09:55 WIB / 02:55 UTC

- Tidak ada PR merged baru sejak #140 (sudah PASS §150); 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`; increment 5 (bump 1.45.0 + rilis `v1.45.0-deterministic`) belum ada PR.
- Gate penuh di `8395e9f`: root `npm test` 266/266 pass (117,0 dtk); `deterministic/scripts/verify.sh` → deterministic 62/62 pass, `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Tidak ada temuan produk / regresi. Audit §153.

## Unreleased — audit arsip rilis v1.34.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 08:00 WIB / 01:00 UTC reviewer HOME-6

- Audit rilis lama v1.34.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.398.964 B 3136e6c8…, zip 7.010.732 B af0c0f67…, selm-rs 5.616.736 B f178d550…, selm-gui 10.685.728 B cca9e114…); tar 11 entri selm-rs 1.34.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.468 B; body 7.999 B == docs/release-notes/v1.34.0.md main; manifest releasedAt 2026-12-31T02:01:15Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 5 bump 1.45.0 + rilis v1.45.0 belum ada. Audit §152.

## Unreleased — verifikasi independen PR #140 plan-recognition increment 4 hardening PASS (root 266/266) — 2027-01-02 07:10 WIB / 00:10 UTC reviewer HOME-6

- PR #140 fix(plan-recognition) hardening merge fcf1aa4 (isi 3bfaf3c) terverifikasi PASS: diff 9 file +166/−9 termasuk src/core/plan-recognition.js +35/−2 (pointOnSegment/pointInPolygon/polygonContains; buang ruang bersarang sebelum maxRooms) + tests +134 + docs sinkron.
- Probe independen cocok semua angka: nested poly rooms → 1 room 16 m² roomEntities 2 hash 2eb873789e8e; nested wall loops → 8 wall 1 room 16 m² hash 5bdb545e6f12; diagonal pair → length 5000 thickness 150 start [-60,45] end [2940,4045] hash 2079dca8725e; 5.7° → 2 single 3000 & 3014.962686; overlap 30% → 2 single; 1000 dalam 3000 → 1 pair; snap → start [0.5,75] end [1000,75] length 999.5 hash 4d829b564e71; closure first==last → 2 m² perimeter 6000 hash 6f5fae04b5c7; maxEntities:2 ok false; determinisme identik; tests 5/5 (4,7 dtk); root 266/266 (147,5 dtk). Audit §151.

## Unreleased — verifikasi PR #140 plan-recognition increment 4 hardening PASS (root 266/266) + run reviewer HOME-6 ketigapuluhdua (gate penuh `fcf1aa4`, `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-02 08:05 WIB / 2027-01-01 23:05 UTC

- **PR #140** `fix(plan-recognition): hardening ruang bersarang + kasus sudut + round-trip (increment 4)` merge `fcf1aa4` (isi `3bfaf3c`, 2027-01-01T21:48:46Z) terverifikasi PASS: diff 9 file +196/−14 (plan-recognition.js +37/−1, tests +134, docs sinkron roadmap/COMPETITORS/QUALITY/spec/README, CHANGELOG).
- **Isi**: helper `pointOnSegment`/`pointInPolygon`/`polygonContains` + filter `nonNestedRooms` sebelum `maxRooms` (ruang bersarang ditolak, id dinomori ulang, `truncated` hanya bila sisa > `maxRooms`); tes ke-5 diperluas: pasangan miring 3-4-5 hash `2079dca8725e`, non-sejajar, overlap rendah, overlap penuh, boundary snap, ruang bersarang hash `2eb873789e8e`/`5bdb545e6f12`.
- **Verifikasi**: `node --test tests/plan-recognition.test.js` 5/5 pass (4,7 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (114,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass** + `scripts syntax OK` + `web: SELM Deterministic 1.44.0` + `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37` + **`VERIFY_OK`**; probe independen: DXF reviewer 10000×8000 di dua proses → hash `44a6ecabe085` identik (tidak bergeser), ruang bersarang 6000 + 3000 → 1 room 36 m² hash `44b45492437c`, `cli.js --version` 1.44.0, `release-assets.mjs --check` OK count=52.
- **Tidak ada temuan produk/regresi**; 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`; sisa increment 5 (bump + rilis `v1.45.0`). Commit reviewer docs-only (audit §150).

## Unreleased — hardening plan-recognition: ruang bersarang ditolak + kasus sudut + round-trip lintas proses (increment 4 siklus 9) — 2027-01-02 04:45 WIB / 2027-01-01 21:45 UTC

- **Core:** `src/core/plan-recognition.js` menambah `pointOnSegment`/`pointInPolygon`/`polygonContains`; ruang yang seluruh titiknya berada di dalam ruang lebih besar dibuang sebelum `maxRooms` (tanpa lubang/ruang bersarang; luas outer tidak dikurangi).
- **Hardening & bukti terkunci:** ruang eksplisit bersarang 4000×4000 + 1000×1000 → 1 room 16 m² `roomEntities 2` hash `2eb873789e8e`; loop dinding bersarang 4+4 garis → 8 wall, 1 room 16 m² hash `5bdb545e6f12`; pasangan miring 3-4-5 → 1 wall `pair` 5000×150 start `[-60,45]` end `[2940,4045]` hash `2079dca8725e`; non-sejajar 5.7° → 2 single; overlap 30% → 2 single, overlap penuh → pair; boundary snap 1 mm → pair `[0.5,75]`–`[1000,75]` 999.5 hash `4d829b564e71`; polyline tertutup lewat titik pertama == terakhir → 2 m² hash `6f5fae04b5c7`; validasi opts `maxWalls`/`maxRooms`/`maxThickness`/`defaultThickness` + urutan id + CSV urut id; determinisme lintas proses `deepEqual` seluruh artifact rect/partisi + CSV; API `bytesBase64`, `maxWalls:2` truncated, artifact tamper → GET `ok:false` + `summary hash mismatch`; tool `bytesBase64`/`maxEntities`/CSV kosong.
- **Verifikasi:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,0 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (103,7 dtk). Spec §6 centang angka acuan/mode lain/kejujuran; spec §7 + roadmap/COMPETITORS/QUALITY/README/CHANGELOG sinkron.
- **Jujur:** gate penuh deterministic/verify (`EVIDENCE_OK version=1.45.0`) + bump + rilis `v1.45.0-deterministic` belum dikerjakan (increment 5); batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); UI diverifikasi wiring + HTTP/static probe, belum e2e browser headless; screenshot kartu belum diambil.

## Unreleased — verifikasi PR #139 plan-recognition increment 3 UI #m5-planrecognize + docs sinkron PASS (root 266/266) — 2027-01-02 06:20 WIB / 2027-01-01 23:20 UTC reviewer HOME-6

- PR #139 feat(plan-recognition) UI merge 4c12924 (isi 70b1d38) terverifikasi PASS: diff 10 file +125/−7 (index.html +19, app.js +63, tests +19, docs sinkron README/roadmap/COMPETITORS/QUALITY/spec, CHANGELOG); 10 marker UI + urutan m5-nurbs < m5-planrecognize < m5-pdfjs; app.js 11 kemunculan fungsi/endpoint.
- Probe server root port 47694: / 71.491 B 10 marker, /app.js 221.786 B, GET /api/plan/recognition 200 summary kosong hash 95e0679fad40; tests 5/5 pass (4,1 dtk); root npm test 266/266 pass (105,1 dtk). Docs sinkron increment 1–3 selesai. Audit §148.

## Unreleased — feat(plan-recognition): UI kartu `#m5-planrecognize` + honesty notes + wiring tes (increment 3 siklus 9) — 2027-01-02 03:55 WIB / 2027-01-01 20:55 UTC

- **UI:** kartu `#m5-planrecognize` di tab Basis tepat setelah `#m5-nurbs` sebelum `#m5-pdfjs` — input berkas `.dxf` (`#planrec-file`), textarea tempel DXF (`#planrec-text`), tombol Kenali/Clear (`#btn-planrec-run`/`#btn-planrec-clear`), ringkasan `#planrec-summary`, daftar wall/room `#planrec-list`, tautan CSV `#link-planrec-csv` (`/api/export/plan-recognition.csv`, `selm-plan-recognition.csv`), 3 honesty notes `#planrec-honesty`, meta `#planrec-meta`.
- **app.js:** `loadPlanRecognitionCard`, `runPlanRecognition` (berkas `.dxf` via `file.text()` atau textarea → POST `/api/plan/recognize`), `clearPlanRecognition` (DELETE `/api/plan/recognition`); listener tombol + init setelah `loadNurbsCard`.
- **Tes & docs:** tes ke-5 diperluas dengan marker HTML, urutan kartu, dan marker app.js; README (bullet fitur wall/room recognition lite), roadmap, COMPETITORS, QUALITY, spec §7, CHANGELOG sinkron.
- **Bukti:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,9 dtk); root `npm test` **266/266 pass, 0 fail, 0 skipped** (106,7 dtk).
- **Jujur:** UI diverifikasi wiring + HTTP/static probe, belum e2e browser headless; screenshot kartu belum diambil; batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — audit arsip rilis v1.35.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 05:30 WIB / 2027-01-01 22:30 UTC reviewer HOME-6

- Audit rilis lama v1.35.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.402.717 B a8427ba5…, zip 7.012.952 B d8c02951…, selm-rs 5.616.736 B 0c810f72…, selm-gui 10.685.728 B f87b5f39…); tar 11 entri selm-rs 1.35.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.629 B; body 9.499 B == docs/release-notes/v1.35.0.md main; manifest releasedAt 2026-12-31T03:13:29Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 3 plan-recognition belum ada PR; run paralel 15fcbb8 sinkron docs increment 2 selesai; run paralel 60037a1 audit arsip v1.44.0 PASS. Audit §147.

## Unreleased — run reviewer HOME-6 ketigapuluhsatu: gate penuh main `15fcbb8` (266/266 root, 62/62 verify `VERIFY_OK`) + audit arsip rilis `v1.44.0-deterministic` PASS — 2027-01-02 04:40 WIB / 2027-01-01 21:40 UTC

- Tanpa PR merged baru (0 PR / 0 issue terbuka); rilis latest `v1.44.0-deterministic` (60 aset). Increment 3 UI `#m5-planrecognize` belum ada.
- Audit arsip rilis PASS: 4/4 `.sha256` OK unduhan segar; tar 11 entri `selm-rs 1.44.0` glibc `GLIBC_2.35`; zip 9 file `unzip -tq` OK tanpa `VCRUNTIME140` di biner; smoke GUI `SMOKE_GUI_OK` (screenshot 347.574 B); release notes identik `a46f7df35376`; manifest `releasedAt 2027-01-01T13:22:38Z`.

## Unreleased — run reviewer HOME-6 ketigapuluh: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `ec25907` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognize` 400 & CSV 200, sync docs increment 2 selesai — 2027-01-02 03:28 WIB / 2027-01-01 20:28 UTC

- PR merged baru sejak addendum §146: tidak ada (PR terakhir #138 merge `2ec5b30`, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap `v1.44.0-deterministic`.
- Gate penuh di `ec25907`: root `npm test` 266/266 pass, 0 fail, 0 skipped (103,2 dtk); `deterministic/scripts/verify.sh` 62/62 pass (58,8 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, `VERIFY_OK`.
- Probe: `recognizePlan` rect 4 wall/1 room 77.3225 m²; partisi 5 wall/2 room 38.66125 m²; server root `node src/cli.js web --port 48123` — `GET /` 200 69.730 B, `GET /api/plan/recognition` 200 `ok:true artifact:null` hash `95e0679fad40`, `POST /api/plan/recognize` invalid 400, `GET /api/export/plan-recognition.csv` 200 `text/csv` 86 B (header saja), `DELETE /api/plan/recognition` 200; `m5-planrecognize` 0× (UI increment 3 belum ada). Catatan: rute POST nyata `/api/plan/recognize` (bukan `/api/plan/recognition`).
- Docs: `docs/roadmap.md` (3 tempat) + `docs/COMPETITORS.md` (2 tempat) disinkron ke increment 2 selesai; baris verifikasi ditambah di `docs/plan-recognition.md`. Tidak ada temuan/regresi. Audit §151.

## Unreleased — verifikasi PR #138 plan-recognition increment 2 plumbing tool/API/CSV/runtime PASS (root 266/266) — 2027-01-02 04:45 WIB / 2027-01-01 21:45 UTC reviewer HOME-6

- PR #138 feat(plan-recognition) plumbing merge 2ec5b30 (isi 8866858) terverifikasi PASS: diff 7 file +286/−1 (runtime +15, tools +71, server +48, tests +136/−1, spec +1, CHANGELOG); tests/plan-recognition.test.js 5/5 pass (4,0 dtk); root npm test 266/266 pass (115,7 dtk).
- Probe tool: selm.plan.recognize rect → 4 wall 1 room 77.3225 m² hash a46a5d653a3e; part → 5/2 hash 4cda388caf33; list csv 459 B; invalid ok false; maxWalls:2 truncated true; clear cleared 1. Probe HTTP: GET kosong 200 hash 95e0679fad40; POST invalid 400; POST rect 200 hash a46a5d653a3e; CSV 346 B text/csv attachment selm-plan-recognition.csv; /api/state hanya planRecognition ringkasan (artifacts {}); DELETE cleared 1.
- Catatan docs: roadmap/COMPETITORS masih increment 1 selesai (belum sinkron increment 2) — untuk builder saat increment 3. Audit §146.

## Unreleased — feat(plan-recognition): plumbing tool/API/CSV/artifact runtime (increment 2 siklus 9) — 2027-01-02 02:50 WIB / 2027-01-01 19:50 UTC

- **Runtime:** `planRecognition()`, `setPlanRecognition(artifact)`, `clearPlanRecognition()` pada `project.artifacts["plan-recognition"]` (satu artifact terakhir); `/api/state` menghapus artifact mentah dan hanya mengirim `planRecognition: { walls, rooms, areaM2, hash }`.
- **Tool:** `selm.plan.recognize` (`text? | bytesBase64?`, `format: summary|csv`, limit `maxEntities`/`maxWalls`/`maxRooms`/`snapTolerance`/`minWallLength`/`defaultThickness`/`maxThickness`/`minRoomAreaM2`; validasi artifact lalu simpan), `selm.plan.recognition` (`format: summary|csv`), `selm.plan.recognition.clear`.
- **API:** `POST /api/plan/recognize` (body limit 8 MB, 200 `{ok,summary,walls,rooms,validation}` / 400 `{ok:false,error,issues,summary}`), `GET /api/plan/recognition` (`{ok,artifact,summary,validation}`), `DELETE /api/plan/recognition` (`{ok,cleared,summary}`), `GET /api/export/plan-recognition.csv` (`text/csv; charset=utf-8`, attachment `selm-plan-recognition.csv`).
- **Bukti:** `node --test tests/plan-recognition.test.js` **5/5 pass** (5,5 dtk) — tes ke-5 diperluas dengan wiring runtime/tool/HTTP/CSV/artifact/state; root `npm test` **266/266 pass, 0 fail, 0 skipped** (143,5 dtk). Spec `docs/plan-recognition.md` §7 diperbarui.
- **Jujur:** UI `#m5-planrecognize` belum ada (increment 3); batas DXF ASCII lite tidak berubah (tanpa DWG biner/ARC/CIRCLE/BLOCK/OCR/lubang/dinding lengkung); artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — run reviewer HOME-6 keduapuluhsembilan: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `5ffc574` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:48 WIB / 2027-01-01 19:48 UTC

- PR merged baru sejak §145 addendum: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di 5ffc574: root `npm test` 266/266 pass, 0 fail, 0 skipped (147,7 dtk); `deterministic/scripts/verify.sh` 62/62 pass (74,3 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit; tests 57 berkas → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §150.

## Unreleased — audit arsip rilis v1.37.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 03:15 WIB / 2027-01-01 20:15 UTC reviewer HOME-6

- Audit rilis lama v1.37.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.405.292 B d26ce47d…, zip 7.017.485 B a4164198…, selm-rs 5.616.736 B 1b666bf3…, selm-gui 10.685.736 B bbf53019…); tar 11 entri selm-rs 1.37.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK screenshot 347.593 B; body 8.624 B == docs/release-notes/v1.37.0.md main; manifest releasedAt 2026-12-31T04:46:27Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Status: 0 issue terbuka, 0 PR terbuka; increment 2 plan-recognition belum ada PR; run paralel sinkron roadmap/COMPETITORS increment 1 selesai + gate penuh 266/266 & 62/62 VERIFY_OK. Audit §145.

## Unreleased — run reviewer HOME-6 keduapuluhdelapan: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `bba8df1` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:28 WIB / 2027-01-01 19:28 UTC

- PR merged baru sejak §148: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di bba8df1: root `npm test` 266/266 pass, 0 fail, 0 skipped (116,7 dtk); `deterministic/scripts/verify.sh` 62/62 pass (62,1 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §149.

## Unreleased — run reviewer HOME-6 keduapuluhtujuh: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `eb4b7f0` (`npm test` 266/266, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 02:15 WIB / 2027-01-01 19:15 UTC

- PR merged baru sejak §147: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di eb4b7f0: root `npm test` 266/266 pass, 0 fail, 0 skipped (130,4 dtk); `deterministic/scripts/verify.sh` 62/62 pass (103,7 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Tidak ada temuan / regresi. Audit §148.

## Unreleased — run reviewer HOME-6 keduapuluhenam: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `fccc4ed` (npm test 266/266, verify.sh 62/62 VERIFY_OK) + sync docs increment 1 selesai — 2027-01-02 02:13 WIB / 2027-01-01 19:13 UTC

- PR merged baru sejak addendum §144: tidak ada (PR terakhir #137 merge ad6a1fb, sudah PASS). 0 PR / 0 issue terbuka; rilis latest tetap v1.44.0-deterministic.
- Gate penuh di fccc4ed: root `npm test` 266/266 pass, 0 fail, 0 skipped (144,8 dtk); `deterministic/scripts/verify.sh` 62/62 pass (68,3 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK.
- Probe: deterministic cli --version = SELM Deterministic 1.44.0; release-assets --check = RELEASE_ASSETS_OK count=52; web GET / 200 30.495 B; `m5-planrecognize` 0x; POST /api/plan/recognition 404; grep "api/plan" 0 hit → increment 2 (plumbing) belum dikerjakan.
- Sync docs (temuan run sebelumnya): docs/plan-recognition.md status + docs/roadmap.md 3 tempat + docs/COMPETITORS.md 2 tempat → increment 1 selesai (root 266/266), sisa increment 2–5. Audit §147.

## Unreleased — verifikasi PR #137 plan-recognition increment 1 core + 5 tes PASS (root 266/266) — 2027-01-02 02:35 WIB / 2027-01-01 19:35 UTC reviewer HOME-6

- PR #137 feat(plan-recognition) core merge ad6a1fb (isi e45aa73) terverifikasi PASS: diff 5 file +763/−0 (plan-recognition.js 498 baris 23.154 B, tests 252 baris 5 tes, spec +1, CHANGELOG); 6 ekspor sesuai spec tanpa node:crypto/Math.random/Date; tests 5/5 pass (2,4 dtk).
- Probe independen cocok semua angka terkunci: rect 10000×8000 → 4 wall pair thickness 150, 1 room 77.3225 m² perimeter 35400 hash a46a5d653a3e; partisi → 5 wall 2 room 38.66125 m² perimeter 25550 hash 4cda388caf33; polyline 2000×1000 → 2 m² perimeter 6000 hash 6f5fae04b5c7; single 3000 → thickness 150; 50 mm → 0 wall; 700 mm → 2 single; open polyline → 0 room; invalid ok:false; CSV header persis; validate ok; determinisme identik; root npm test 266/266 pass (149,1 dtk).
- Catatan docs: roadmap/COMPETITORS belum disinkronkan ke increment 1 selesai (masih spec selesai) — untuk builder di increment 2. Audit §144.

## Unreleased — feat(plan-recognition): core wall/room recognition lite + 5 tes (root 261 → 266/266) — 2027-01-02 01:55 WIB / 2027-01-01 18:55 UTC

- **Increment 1 siklus 9**: `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` (root repo) 5 tes — DXF ASCII `LINE`/`LWPOLYLINE`/`POLYLINE` layer dinding (`A-WALL`, `WALL`, `W-`, `S-WALL`, `ARCH-WALL`) dan ruang (`A-ROOM`, `ROOM`, `SPACE`, `A-SPACE`) → wall centerline (`source:"pair"`/`"single"`, tebal default 150 mm, snap 1 mm, segmen <100 mm dibuang, pasangan sudut ≤2°/jarak 50..600 mm/overlap ≥50%) + room dari polyline tertutup atau loop centerline half-edge traversal; output deterministik + hash SHA-256 12 hex + CSV + `validateRecognitionArtifact`.
- **Bukti**: `node --test tests/plan-recognition.test.js` **5/5 pass**; root `npm test` **266/266 pass, 0 fail, 0 skipped** (106,5 dtk). Angka terkunci: denah 10000×8000 tebal 150 → 4 wall 9850×7850, 1 room 77.3225 m² perimeter 35400, hash `a46a5d653a3e`; partisi x=5000 → 5 wall, 2 room 38.66125 m², hash `4cda388caf33`; polyline `A-ROOM` 2000×1000 → 2 m² perimeter 6000; determinisme lintas proses (`spawnSync`) summary+walls+rooms+CSV identik; validasi artifact/limit/invalid/CSV quoting lulus. Spec `docs/plan-recognition.md` §7 diperbarui.
- **Jujur**: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE; belum ada DWG biner, ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT, OCR teks/nama ruang, ruang berlubang/bersarang, dinding lengkung, wall opening; belum ada plumbing tool/API/UI (`#m5-planrecognize`) — increment 2–3; artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — run reviewer HOME-6 keduapuluhlima: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `59b29bc` (`npm test` 261/261, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 01:46 WIB / 2027-01-01 18:46 UTC

- **Tidak ada PR merged baru** sejak §143 addendum/§145 (PR terakhir tetap #136, merge `751ba03`); **0 PR terbuka, 0 issue terbuka**; rilis latest tetap `v1.44.0-deterministic` (60 aset); increment 1 siklus 9 belum dikerjakan builder.
- **Gate penuh di `59b29bc`**: root `npm test` **261/261 pass, 0 fail, 0 skipped** (102,1 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (59,2 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; web `GET /` 200 69.730 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**.
- **Konfirmasi increment 1 belum ada**: `src/core/plan-recognition.js` / `deterministic/src/core/plan-recognition.js` / `tests/plan-recognition.test.js` tidak ada; `grep "api/plan"` 0 hit; root tetap 261 tes (target 266).
- **Jujur**: commit reviewer docs-only; `/data` 72% (5,7 GiB bebas); UI diverifikasi via probe HTTP + grep, bukan e2e browser.
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 1 siklus 9 (plan-recognition core + 5 tes, root 261 → 266/266); alternatif onboarding/first-run (QUALITY #10) atau audit responsivitas + aksesibilitas (QUALITY #6/#8).

## Unreleased — verifikasi independen PR #136 QUALITY.md + INSIGHTS-cad.md (issue #134 closed) — 2027-01-02 01:50 WIB / 2027-01-01 18:50 UTC reviewer HOME-6

- PR #136 docs(quality) merge 751ba03 (4 file +95/−0 docs-only: docs/QUALITY.md 9.759 B 12 item pengalaman inti + log material + target siklus; docs/INSIGHTS-cad.md 6.714 B 6 sumber S1–S6 + catatan kejujuran + 6 keputusan fitur; CHANGELOG) terverifikasi PASS; issue #134 CLOSED COMPLETED 17:57:13Z.
- Bukti yang dirujuk cocok audit sebelumnya (PR #132 media, PR #135 app desktop/ikon, launcher 8/8, rilis v1.44.0). Status: 0 issue terbuka, 0 PR terbuka; gate penuh sudah dijalankan run paralel (npm test 261/261, verify.sh 62/62 VERIFY_OK, cargo check selm-gui EXIT 0). Audit §143.

## Unreleased — run reviewer HOME-6 keduapuluhempat: tanpa PR merged baru (0 PR/0 issue terbuka), gate penuh main `89beda3` (`npm test` 261/261, `verify.sh` 62/62 `VERIFY_OK`) + probe web `/api/plan/recognition` 404 — 2027-01-02 01:30 WIB / 2027-01-01 18:30 UTC

- **Tidak ada PR merged baru** sejak §144 (PR terakhir tetap #136, merge `751ba03`); **0 PR terbuka, 0 issue terbuka**; rilis latest tetap `v1.44.0-deterministic` (60 aset); increment 1 siklus 9 belum dikerjakan builder.
- **Gate penuh di `89beda3`**: root `npm test` **261/261 pass** (121,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (98,5 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**. Tidak ada regresi.
- **Probe independen**: `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; web `GET /` 200 30.495 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**.
- **Konfirmasi increment 1 belum ada**: `src/core/plan-recognition.js` / `deterministic/src/core/plan-recognition.js` / `tests/plan-recognition.test.js` tidak ada; `grep "api/plan"` 0 hit; root tetap 261 tes (target 266).
- **Jujur**: commit reviewer docs-only; cargo/rust native tidak dijalankan di run ini; UI diverifikasi via probe HTTP + grep, bukan e2e browser; `/data` 72% (5,7 GiB bebas).
- **Berikutnya (rekomendasi)**: builder HOME-5 increment 1 siklus 9 (plan-recognition core + 5 tes, root 261 → 266/266); alternatif onboarding/first-run (QUALITY #10) atau audit responsivitas + aksesibilitas (QUALITY #6/#8).

## Unreleased — run reviewer HOME-6 keduapuluhtiga: verifikasi PR #136 (docs/QUALITY.md + docs/INSIGHTS-cad.md, issue #134 closed) PASS + gate penuh main `751ba03` + `cargo check -p selm-gui --offline` EXIT 0 — 2027-01-02 01:09 WIB / 2027-01-01 18:09 UTC

- **PR #136 merged** (`docs/quality-insights`, merge `751ba03`, isi `70fddd0`, 17:54:34Z) — docs-only 4 file +95/-0: `docs/QUALITY.md` (checklist 12 item, ✅8/🟡3/❌1), `docs/INSIGHTS-cad.md` (6 sumber, FAKTA vs SIMULASI), CHANGELOG root+deterministic; issue **#134 CLOSED**; **0 PR / 0 issue terbuka**; tidak ada kode produksi tersentuh.
- **Gate penuh di `751ba03`**: root `npm test` **261/261 pass** (≈136 dtk); `deterministic/scripts/verify.sh` **62/62 pass, 0 skipped** (63,4 dtk), `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK … renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `cli.js --version` → `SELM Deterministic 1.44.0`; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada regresi.
- **Bukti klaim QUALITY.md diperiksa**: `selm-design-to-sheets.gif` 4.231.677 B (≤5 MB), `selm-turntable.mp4` 169.090 B, ikon svg/png/ico + `.desktop` ada; `tests/launcher.test.js` **8/8 pass**; **`cargo check -p selm-gui --offline` → EXIT 0, 0 warning** (3m41s) — klaim item #1 "lulus" terbukti oleh reviewer (sebelumnya tidak pernah dijalankan).
- **Spot-check sumber eksternal**: S1 AutoCAD 2026 (What's New `contextId=WHATS_NEW_2026_ACD` + blog "Introducing AutoCAD 2026", klaim 11× buka file / 4× startup / Autodesk AI) cocok dengan yang ditulis.
- **Probe web 1.44.0**: root `GET /` 200 69.730 B, `m5-planrecognize` 0×, `POST`/`GET /api/plan/recognition` → **404 `not found`**; deterministic web `GET /` 200 30.495 B → 404 juga. Increment 1 siklus 9 belum ada (`src/core/plan-recognition.js` tidak ada, root tetap 261 tes).
- **Nits diperbaiki (docs-only)**: path `videos.md` di `INSIGHTS-cad.md` S6 → `docs/research/videos.md` / `deterministic/docs/research/videos.md`; URL S1 dilengkapi `index.html` sebelum `?contextId=…`.
- **Jujur**: commit reviewer docs-only; UI diverifikasi via probe HTTP + grep, bukan e2e browser; sumber S2–S5 tidak semuanya di-spot-check; `/data` 71% → **75%** (5,1 GiB bebas) sebagian dari artefak `cargo check`.

## Unreleased — docs/QUALITY.md checklist kualitas produk utama + docs/INSIGHTS-cad.md riset domain (issue #134, arahan owner 1 Jan 2027 15:38 & 16:01 UTC) — 2027-01-02

- **Produk utama CAD/BIM lokal-first deterministik (kualitas pengalaman inti)**: `docs/QUALITY.md` — checklist 12 item pengalaman inti (buka app tanpa terminal, alur design → sheets deterministik, DSL/parametrik tervalidasi, multi-lembar + review/audit, import/export lokal, responsivitas UI, error jelas & actionable, aksesibilitas & keyboard, version manager/launcher + data aman, onboarding/first-run, dokumentasi visual README, determinisme & kejujuran) dengan standar pembanding AutoCAD/SketchUp/FreeCAD/Revit/Rhino, status ✅/🟡/❌, bukti per item, log item material yang ditutup, dan target material siklus berikutnya (wall/room recognition, onboarding, responsivitas terukur, aksesibilitas, launcher UX).
- **Riset domain**: `docs/INSIGHTS-cad.md` — 6 sumber (AutoCAD 2026 What's New/Features, SketchUp Drawing Basics/Using Inferences/Inference Locking, FreeCAD BIM Workbench/Arch Wall/Space, Revit 2026 Managing the Central Model/Cloud Worksharing, Rhino 9 Object snaps, internal COMPETITORS/research) dengan label FAKTA vs SIMULASI dan keputusan fitur (wall/room recognition lite cycle 9, onboarding, responsivitas terukur, worksharing lokal, dokumentasi visual, aksesibilitas); jujur belum menonton video pemakaian baru secara langsung.
- Item material yang dicatat ditutup: #1 buka app tanpa terminal (app desktop sejati + ikon + desktop entry, PR #135 `4fe5c7a`), #11 dokumentasi visual README (PR #132 `caf3d6e`), #9 version manager/launcher checklist (tests/launcher 8/8), #7 error jelas & actionable (error log desktop + API/tool error), #5 sebagian (spec wall/room recognition PR #130 `7f00356`).
- Docs-only (tanpa perubahan kode); `git diff --check` bersih; root tetap **261/261**; menutup issue **#134**.
## Unreleased — audit arsip rilis v1.38.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-02 01:05 WIB / 2027-01-01 18:05 UTC reviewer HOME-6

- Audit rilis lama v1.38.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK (tar 7.435.284 B f5e76e5d…, zip 7.047.848 B c97f3316…, selm-rs 5.616.736 B 842c3f10…, selm-gui 10.685.736 B 08d3700d…); tar 11 entri selm-rs 1.38.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.675 B; body 8.303 B == docs/release-notes/v1.38.0.md main; manifest releasedAt 2026-12-31T07:34:13Z; notes format lama tanpa Bukti rilis, workflow id tidak dicek.
- Issue #134 masih OPEN, belum ada PR builder. Audit §142.

## Unreleased — run reviewer HOME-6 keduapuluhdua: gate penuh main `211fe77` + probe web `/api/plan/recognition` 404 (issue #134 masih terbuka) — 2027-01-02 00:41 WIB / 2027-01-01 17:41 UTC

- **Tanpa PR merged baru** sejak verifikasi PR #135 (§141 addendum) / run §142; 0 PR terbuka; tidak ada branch fitur baru di origin; tersisa **1 issue terbuka: #134** (`docs/QUALITY.md` + `docs/INSIGHTS-*.md` belum ada, 0 komentar); rilis latest tetap `v1.44.0-deterministic`; `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` belum ada (increment 1 siklus 9 belum dikerjakan).
- **Gate penuh di `211fe77`**: root `npm test` **261/261 pass** (125,6 dtk); `deterministic/scripts/verify.sh` **62/62 pass** (84,1 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.44.0`. Catatan: `scripts/verify.sh` tidak ada di root — gate ada di `deterministic/scripts/verify.sh`.
- **Probe web** (port 47999, server dimatikan): `GET /` 200 69.730 B; `m5-planrecognize` 0×; `POST`/`GET /api/plan/recognition` → **404**. Tidak ada regresi; tidak ada issue `verification-finding` baru. Audit `docs/audit-2026-12.md` §143.

## Unreleased — run reviewer HOME-6 keduapuluhsatu: gate penuh main `0b0f766` + probe web `/api/plan/recognition` 404 (issue #134 masih terbuka) — 2027-01-02 00:35 WIB / 2027-01-01 17:35 UTC

- **Tanpa PR merged baru** sejak verifikasi PR #135 (§141 addendum); 0 PR terbuka; tersisa **1 issue terbuka: #134** (`docs/QUALITY.md` + `docs/INSIGHTS-*.md` belum ada, 0 komentar); rilis latest tetap `v1.44.0-deterministic`; `src/core/plan-recognition.js` + `tests/plan-recognition.test.js` belum ada (increment 1 siklus 9 belum dikerjakan).
- **Gate penuh di `0b0f766`**: root `npm test` **261/261 pass** (137,3 dtk); `deterministic/scripts/verify.sh` **62/62 pass** (72,0 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.44.0`, `EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`, native rust di-skip, **`VERIFY_OK`**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `cli.js --version` → `SELM Deterministic 1.44.0`.
- **Probe web** (port 47991, server dimatikan): `GET /` 200 69.730 B; `m5-planrecognize` 0×; `POST`/`GET /api/plan/recognition` → **404**. Tidak ada regresi; tidak ada issue `verification-finding` baru. Audit `docs/audit-2026-12.md` §142.

## Unreleased — verifikasi PR #135 app desktop sejati + ikon aplikasi + .desktop Linux (closes #133) — 2027-01-02 00:20 WIB / 2027-01-01 17:20 UTC reviewer HOME-6

- PR #135 feat(desktop) merge 4fe5c7a (isi 4f3f961) terverifikasi PASS: main.rs windows_subsystem Windows + with_icon embedded selm-icon-128.rgba 65.536 B (128×128×4, 15.900 piksel alpha nonzero) + error log ~/.selm-gui-error.log; ikon docs/assets/selm-icon.png 63.328 B 512×512, selm-icon.ico 62.823 B 7 ikon 16–256 px, selm-icon.svg 48 baris; .desktop valid (Exec=selm-gui %F, Icon=selm-deterministic, Terminal=false); workflow release menyalin .desktop+ikon ke arsip Linux & ico/png ke zip + required diperbarui; README + deterministic/README menampilkan ikon; tests/launcher.test.js 8/8 pass (9,9 dtk). Issue #133 CLOSED COMPLETED.
- Tidak dijalankan lokal: cargo build Rust & smoke GUI arsip baru (diverifikasi di rilis berikutnya). Tersisa issue #134 (QUALITY.md + INSIGHTS) terbuka. Audit §141.

## Unreleased — app desktop sejati + ikon aplikasi (issue #133, arahan owner 1 Jan 2027 15:38 UTC) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik (pengalaman desktop)**: `selm-gui` kini app desktop sejati — `#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]` di `deterministic/rust/crates/selm-gui/src/main.rs` (Windows tanpa jendela konsol saat dobel-klik), ikon jendela ter-embed via `ViewportBuilder::with_icon(Arc<IconData>)` dari `assets/selm-icon-128.rgba` (65.536 B, tanpa dependensi file eksternal), error start tetap `selm-gui error: ...` di stderr + ditulis ke `~/.selm-gui-error.log` (atau `SELM_GUI_ERROR_LOG`, fallback temp dir) dengan pesan `selm-gui error log: <path>`.
- **Ikon aplikasi menarik**: `docs/assets/selm-icon.svg` (desain isometrik rumah + blueprint grid + aksen amber/cyan), `docs/assets/selm-icon.png` (512×512, 63.328 B), `docs/assets/selm-icon.ico` (multi-size 16/24/32/48/64/128/256, 62.823 B), `deterministic/rust/crates/selm-gui/assets/selm-icon-128.rgba`; dipakai di README (ikon header + Media), `selm-gui`, dan arsip rilis Linux/Windows.
- **Linux desktop entry**: `deterministic/packaging/selm-deterministic.desktop` (`Terminal=false`, `Exec=selm-gui %F`, `Icon=selm-deterministic`, kategori Graphics/3DGraphics/Engineering/Architecture); `.github/workflows/release-archives.yml` menyalin `.desktop` + ikon ke arsip Linux (`selm-deterministic.desktop`, `.svg/.png/.ico`, `share/applications/`, `share/icons/hicolor/scalable/apps/`) dan ikon ke zip Windows (`selm-deterministic.ico/.png`), README-RELEASE diperbarui (dobel-klik `selm-gui`; cara pasang entri menu), daftar file wajib arsip diperluas (desktop entry + ikon; zip 9 → 11 file).
- **Tes**: `tests/launcher.test.js` diperluas (tetap 8/8) memeriksa atribut Windows subsystem, `with_icon`/`selm-icon-128.rgba`/error log, keberadaan ikon SVG/PNG/ICO, isi `.desktop` (`Terminal=false`, `Icon`, `Exec`), dan workflow rilis memuat `.desktop` + ikon.
- Verifikasi: `cargo check -p selm-gui --offline` **lulus** lokal (`Finished dev profile`, 2m36s, termasuk `egui 0.31`/`eframe 0.31.1`); `tests/launcher.test.js` **8/8 pass**. Jujur: smoke GUI aset rilis + build Windows GUI subsystem sebenarnya baru dibuktikan pada rilis berikutnya (v1.45.0) — belum ada tag/rilis baru untuk perubahan ini. Ikon PNG/ICO dibuat dari SVG lokal via `rsvg-convert` + Pillow; tidak ada dependensi eksternal rapuh.
## Unreleased — run reviewer HOME-6 keduapuluh: tanpa PR baru (issue #133/#134 masih terbuka), gate penuh main ca6eb96 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-02 00:03 WIB / 2027-01-01 17:03 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §140 (terakhir #132, merge caf3d6e, sudah PASS). 0 PR terbuka; 2 issue terbuka = #133 (selm-gui belum app desktop sejati: tanpa windows_subsystem / WindowIcon / .ico / .png / .desktop) dan #134 (docs/QUALITY.md + docs/INSIGHTS-*.md belum ada), keduanya 0 komentar dan belum ada PR perbaikan; rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di ca6eb96: root npm test 261/261 pass (148,1 dtk); deterministic/scripts/verify.sh 62/62 pass (126,6 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Probe web main 1.44.0 (port 47981, dimatikan, 0 proses node tersisa): GET / 200 69.730 B; m5-planrecognize 0×; POST /api/plan/recognition → 404 not found (endpoint + UI increment 1 belum ada).
- Konfirmasi issue: #133 → 0 file *.ico/*.png/*.desktop di deterministic/rust, 0 hit grep windows_subsystem|WindowIcon|set_window_icon; #134 → docs/QUALITY.md dan docs/INSIGHTS-*.md tidak ada. Increment 1 → src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes).
- Housekeeping: 0 proses node tersisa; /data 74% (5,2 GiB bebas). Audit §141 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal (verify.sh men-skip native check); audit rilis lama dan unduhan ulang aset 1.44.0 tidak diulang.

## Unreleased — run reviewer HOME-6 kesembilanbelas: tanpa PR baru (issue #133/#134 masih terbuka), gate penuh main 4510b92 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 23:53 WIB / 16:53 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §139 (terakhir #132, merge caf3d6e, sudah PASS). 0 PR terbuka; 2 issue terbuka = #133 (selm-gui belum app desktop sejati: tanpa windows_subsystem / WindowIcon / .ico / .png / .desktop) dan #134 (docs/QUALITY.md + docs/INSIGHTS-*.md belum ada), keduanya 0 komentar dan belum ada PR perbaikan; rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di 4510b92: root npm test 261/261 pass (104,0 dtk); deterministic/scripts/verify.sh 62/62 pass (70,4 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git status + git diff --check bersih.
- Probe web main 1.44.0 (port 47971, dimatikan, 0 proses node tersisa): GET / 200 69.730 B; m5-planrecognize 0×; POST dan GET /api/plan/recognition → 404 (endpoint + UI increment 1 belum ada).
- Konfirmasi issue: #133 → 0 file *.ico/*.png di crates/selm-gui, 0 hit grep windows_subsystem|WindowIcon|set_window_icon, 0 file *.desktop; #134 → docs/QUALITY.md dan docs/INSIGHTS-*.md tidak ada. Increment 1 → src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes, 56 file tests/*.test.js).
- Housekeeping: 0 proses node tersisa; /data 71% (5,8 GiB bebas). Audit §140 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal (verify.sh men-skip native check); audit rilis lama dan unduhan ulang aset 1.44.0 tidak diulang.

## Unreleased — verifikasi PR #132 media README (visual+GIF+MP4, closes #131) + audit arahan owner app desktop sejati/ikon/QUALITY → issue #133, #134 — 2027-01-01 23:25 WIB / 16:25 UTC reviewer HOME-6

- PR #132 docs(readme): media visual + audiovisual + animasi merge caf3d6e (isi 6c438ad) terverifikasi PASS: docs/assets/selm-ui.png 341.877 B 1280×800 (identik gui-plan.png sha 1d6f02f6c4690f71), selm-design-to-sheets.gif 4.231.677 B GIF89a 720×450 48 frame 8 fps 6,01 dtk (≤5 MB), selm-turntable.mp4 169.090 B H.264 640×360 24 frame 12 fps 2,0 dtk; README.md + deterministic/README.md meng-embed gambar, GIF, dan `<video>` + fallback link; issue #131 CLOSED COMPLETED.
- Audit arahan owner 15:38/16:01 UTC: app desktop sejati GAGAL (selm-gui tanpa windows_subsystem, tanpa WindowIcon/.ico/.png/.desktop/.app, arsip tanpa ikon/.desktop) → issue #133; launcher/version manager ADA (launcher.js/launcher-ui.js/manifest/docs/launcher.md/tests 8/8); ikon aplikasi belum ada → #133; docs/QUALITY.md + docs/INSIGHTS-*.md belum ada → issue #134. Audit §139.

## Unreleased — dokumentasi visual README: screenshot UI deterministik + GIF alur design → sheets — 2027-01-01

- **Dokumentasi visual (arahan owner 1 Jan 2027 14:44 UTC; menutup issue #131)**: `README.md` + `deterministic/README.md` menambah bagian **Media** dengan **visual** screenshot UI deterministik (`docs/assets/selm-ui.png`, 1280×800, 341.877 B — `selm-gui` tab 2D Plan demo house), **animasi** GIF alur **design → sheets** (`docs/assets/selm-design-to-sheets.gif`, 720×450, 6 dtk, 4.231.677 B ≤ 5 MB — 2D Plan → 3D Model → A3 sheet index → A3 axonometric → A3 floor plan dari design graph deterministik yang sama; sumber `deterministic/benchmarks/rust/gui-plan.png`, `gui-3d.png`, `plot-demo-a3-index-p0.png`, `plot-demo-a3-set-p1.png`, `plot-demo-a3-set-p0.png`), dan **audiovisual** klip pendek turntable orbit (`docs/assets/selm-turntable.mp4`, 169 KB — `deterministic/benchmarks/rust/renders/demo-orbit-turntable.mp4`); embed langsung path repo relatif + fallback tautan.
- Docs-only (tanpa perubahan kode); `git diff --check` bersih; root tetap **261/261**.
## Unreleased — run reviewer HOME-6 kedelapanbelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main 6411071 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:52 WIB / 15:52 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §137 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, 0 komentar, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di 6411071: root npm test 261/261 pass (108,6 dtk); deterministic/scripts/verify.sh 62/62 pass (74,8 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git diff --check bersih.
- Probe web main 1.44.0 (port 47961, dimatikan): GET / 200 69.730 B; m5-nurbs 1×; m5-planrecognize 0×; POST + GET /api/plan/recognition → 404 not found (endpoint + UI increment 1 belum ada).
- Konfirmasi increment 1 belum ada: src/core/plan-recognition.js dan tests/plan-recognition.test.js tidak ada (root tetap 261 tes).
- Konfirmasi issue #131 masih valid: docs/assets belum ada; README.md + deterministic/README.md 0 embed media nyata.
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §138 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — audit arsip rilis v1.39.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-01 22:50 WIB / 15:50 UTC reviewer HOME-6

- Audit rilis lama v1.39.0-deterministic: unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK, ukuran + digest cocok metadata + notes (tar 7.448.545 B 1c873d50…, zip 7.061.260 B f93df992…, selm-rs 5.616.736 B 222913c6…, selm-gui 10.685.736 B 15d7cada…); tar 11 entri selm-rs 1.39.0 glibc GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.478 B; workflow 53004969870 success; body 5.942 B == docs/release-notes/v1.39.0.md main; manifest releasedAt 2026-12-31T17:04:31Z.
- Issue #131 (aset visual README) masih OPEN, belum ada PR builder. Audit §137.

## Unreleased — run reviewer HOME-6 ketujuhbelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main fe3f47c (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:29 WIB / 15:29 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §135 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, 0 komentar, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di fe3f47c: root npm test 261/261 pass (101,6 dtk); deterministic/scripts/verify.sh 62/62 pass (61,7 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; git diff --check bersih.
- Probe web main 1.44.0 (port 47941, dimatikan): GET / 200 30.495 B; POST + GET /api/plan/recognition → 404 not found; m5-planrecognize 0× di HTML (endpoint + UI increment 1 belum ada).
- Konfirmasi issue #131 masih valid: docs/assets belum ada; README.md + deterministic/README.md 0 embed media nyata; tidak ada PR/commit yang menyentuh.
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §136 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — run reviewer HOME-6 keenambelas: tanpa PR baru (issue #131 masih terbuka), gate penuh main cceeb26 (261/261 + 62/62 VERIFY_OK) + probe web /api/plan/recognition 404 — 2027-01-01 22:24 WIB / 15:24 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §134 (terakhir #130, merge 7f00356). 0 PR terbuka; 1 issue terbuka = #131 (README tanpa aset visual, belum ada PR perbaikan); rilis latest v1.44.0-deterministic (60 aset); increment 1 siklus 9 belum dikerjakan.
- Gate penuh di cceeb26: root npm test 261/261 pass (112,8 dtk); deterministic/scripts/verify.sh 62/62 pass (67,2 dtk) → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Probe web main 1.44.0 (port 47931, dimatikan): GET / 200 69.730 B, kartu m5-stepimport/m5-nurbs/m5-pdfjs ada, m5-planrecognize 0×; POST /api/nurbs/eval SubD cube → 200 ok:true verts 26 faces 24; POST /api/plan/recognition → 404 not found (increment 1 belum ada).
- Konfirmasi issue #131 masih valid: docs/assets tidak ada; README.md + deterministic/README.md 0 embed media nyata; repo 64 PNG + 5 MP4 + 19 SVG (0 GIF/APNG).
- Housekeeping: 0 proses web tersisa; /data 71% (5,8 GiB bebas). Audit §135 di docs/audit-2026-12.md. Jujur: docs-only; cargo 17/17 tidak dijalankan lokal; audit rilis lama tidak diulang.

## Unreleased — verifikasi spec PR #130 (DWG/DXF recognition lite) + audit aset visual README gagal → issue #131 — 2027-01-01 22:15 WIB / 15:15 UTC reviewer HOME-6

- PR #130 docs(spec): siklus 9 DWG/DXF import → wall/room recognition lite (target v1.45.0) merge 7f00356 terverifikasi PASS: diff 5 file +112/−2 docs-only (plan-recognition.md 92 baris, roadmap/COMPETITORS/CHANGELOG); baseline cocok (dxf.js designToDXF/parseDXF/designFromDXF, dwg-native.js, belum ada plan-recognition.js/tests); angka acuan dihitung ulang cocok (9850×7850 = 77,3225 m² perimeter 35400; partisi 2 room 4925×7850 = 38,66125 m²; polyline 2000×1000 = 2 m² perimeter 6000; target 266/266).
- Audit aset visual README (arahan owner 14:44 UTC): GAGAL — README.md + deterministic/README.md 0 embed media; docs/assets belum ada; repo punya 64 PNG + 5 MP4 (0 GIF/APNG/SVG animasi). Dibuka issue #131 (verification-finding) untuk builder: docs/assets visual + audiovisual + animasi + embed README tiap rilis.
- Docs: baris verifikasi docs/plan-recognition.md + audit §134 + CHANGELOG root & deterministic.

## Unreleased — spec siklus 9 DWG/DXF import → wall/room recognition lite (target v1.45.0) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: `docs/plan-recognition.md` — spec lengkap gap `DWG/DXF import → wall/room recognition (polyline → wall centerline)` dari roadmap + COMPETITORS (AutoCAD/BricsCAD/Allplan/FreeCAD): core `src/core/plan-recognition.js` (`PLAN_RECOGNITION_DEFAULTS`, `PLAN_RECOGNITION_HONESTY_NOTES` 3 poin, `recognizePlan`, `recognitionSummary`, `recognitionToCSV`, `validateRecognitionArtifact`), pairing garis ganda tebal 50..600 mm → wall centerline + single default 150 mm, room dari loop tertutup centerline (half-edge traversal) / polyline ruang tertutup, hash 12 hex SHA-256 pure JS; tool `selm.plan.recognize/recognition/recognition.clear`, API `POST/GET/DELETE /api/plan/recognition` + `GET /api/export/plan-recognition.csv`, kartu Basis `#m5-planrecognize` setelah `#m5-nurbs`; `tests/plan-recognition.test.js` 5 tes, root 261 → target **266/266**, target rilis **v1.45.0**. Angka acuan: persegi 10000×8000 tebal 150 → 4 wall 9850×7850 + 1 room 77.3225 m²; partisi → 5 wall + 2 room 38.66125 m²; polyline ruang 2000×1000 → 2 m².
- Docs sinkron: `docs/roadmap.md` (`Sedang dikerjakan (1.45.0-dev)` + Berikutnya + baris DWG/DXF), `docs/COMPETITORS.md` (gap + tabel P1), CHANGELOG root + deterministic. Docs-only, root tetap **261/261**; increment 1–5 belum dikerjakan.
- Jujur: hanya DXF ASCII LINE/LWPOLYLINE/POLYLINE layer dinding/ruang — tanpa DWG biner langsung (butuh konversi ke DXF dulu), tanpa ARC/CIRCLE/ELLIPSE/SPLINE/BLOCK/INSERT, tanpa OCR teks/nama ruang, ruang hanya loop tertutup tanpa lubang/bersarang, tanpa dinding lengkung, tanpa wall opening recognition, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik DXF/DWG — bukan pengenalan denah penuh.

## Unreleased — run reviewer HOME-6 kelimabelas: tanpa PR baru, gate penuh main 7cfd690 (261/261 + 62/62 VERIFY_OK) + audit arsip rilis v1.40.0 — 2027-01-01 22:02 WIB / 15:02 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §132 (terakhir #130, merge 7f00356). 0 PR / 0 issue terbuka; rilis latest v1.44.0-deterministic; increment 1 siklus 9 belum ada branch/PR.
- Gate penuh di 7cfd690: root npm test 261/261 pass (103,5 dtk); deterministic/scripts/verify.sh 62/62 pass → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK. Drift dokumen: tidak ada (matrix/reference-parity/README/deterministic README/roadmap cocok dengan hasil ukur).
- Audit arsip v1.40.0-deterministic (published 2027-01-01T01:09:55Z, 60 aset, manifest releasedAt cocok): 4/4 .sha256 OK (tar.gz 7.458.757 B 26c043f85243…, zip 7.071.663 B 1cd2b20cdb23…, selm-rs 5.616.736 B a643cbfe53b3…, selm-gui 10.685.736 B 09615df18e87…); tar 11 entri / zip 9 file unzip -tq OK, 0 VCRUNTIME140 per exe; selm-rs 1.40.0, glibc maks GLIBC_2.35; smoke GUI aset SMOKE_GUI_OK (screenshot 347.666 B); body == release notes + newline; digest pendamping 40/52 cocok (12 mismatch docs/scripts pasca-sync, non-blocking).
- Catatan environment: cargo test --workspace --offline gagal lokal (dep-info target/debug/deps rusak) → cargo 17/17 tidak terverifikasi di run ini; 0 proses web tersisa; /data 75% (5,0 GiB bebas).

## Unreleased — run reviewer HOME-6 keempatbelas: tanpa PR baru, gate penuh main bf99b5d (261/261 + 62/62 VERIFY_OK) + audit arsip rilis v1.41.0 — 2027-01-01 21:36 WIB / 14:36 UTC reviewer HOME-6

- PR merged baru: tidak ada sejak §131 (terakhir #129 d817bf3). 0 PR / 0 issue terbuka; rilis latest v1.44.0-deterministic.
- Gate penuh di bf99b5d: root npm test 261/261 pass (99,9 dtk); deterministic/scripts/verify.sh 62/62 pass → scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0.
- Audit arsip v1.41.0-deterministic: 60 aset, published 2027-01-01T03:59:10Z, 4/4 .sha256 OK, tar 11 entri / zip 9 file, 0 VCRUNTIME140, selm-rs 1.41.0 GLIBC_2.35, smoke GUI aset SMOKE_GUI_OK (screenshot 347.583 B), body == release notes + newline; digest pendamping 39/52 cocok (12 mismatch docs/scripts pasca-sync, non-blocking).
- PR #130 (spec siklus 9, merge 7f00356) masuk saat push → rebase; gate diulang di 7f00356: npm test 261/261, verify.sh 62/62 VERIFY_OK, RELEASE_ASSETS_OK count=52.
- Audit §132 di docs/audit-2026-12.md.

## Unreleased — verifikasi PR #128/#129 bukti rilis v1.44.0 + finalisasi notes/manifest/body — 2027-01-01 21:20 WIB / 14:20 UTC reviewer HOME-6

- PR #128 (bukti rilis 1.44.0, merge 7a1238d) + PR #129 (sync pendamping 52/52 0 mismatch + rilis lama 60 aset, merge d817bf3) terverifikasi PASS; docs-only tanpa kode produksi.
- Probe independen main 8cc45e9: notes status released + Bukti rilis cocok audit §129 (60 aset, 4 ukuran/digest, workflow 53144477736, tag b630b4a, tar 11, zip 9, selm-rs 1.44.0, GLIBC_2.35, VCRUNTIME140 0); manifest releasedAt 2027-01-01T13:22:38Z; body 9.106 B == notes 9.105 B + newline (sha a46f7df3…); digest 52 pendamping vs main 51/52 (hanya CHANGELOG.md drift pasca-sync, non-blocking); docs sinkron (spec 1–5b selesai, roadmap Selesai di 1.44.0, COMPETITORS/refpar/README 1.44.0). Audit §131.

## 1.44.0 — rilis `v1.44.0-deterministic` NURBS/SubD lite 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5b) — 2027-01-01
- Sync `sync-release-assets.yml` (`tag=v1.44.0-deterministic`, `ref=main`, `update_body=true`) run `53147884507` success: 52/52 aset pendamping 0 mismatch, body exact 8.887 B, `CHANGELOG.md` 825.875 B digest `ef6b1b6ba9b0…` == main; upload manual `CHANGELOG.md` ke 7 rilis lama v1.43.0–v1.37.0, semua tetap 60 aset.


- **Produk utama CAD/BIM lokal-first deterministik:** rilis `v1.44.0-deterministic` terbit **2027-01-01T13:22:38Z** (tag/commit `b630b4a`, workflow `53144477736` success: ubuntu-22.04 13:22:48–13:25:39, windows-latest 13:22:43–13:26:48, companion 13:26:56–13:27:11), **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.492.503 B** `747128ad1e4f…`, zip **7.104.161 B** `aa46aecf01db…`, `selm-rs` **5.616.736 B** `6ed596317d66…`, `selm-gui` **10.685.736 B** `55365ee8a25a…`), arsip tar 11 entri / zip 9 file, `selm-rs 1.44.0`, glibc maks `GLIBC_2.35`, 0 `VCRUNTIME140`, smoke GUI aset xvfb `SMOKE_GUI_OK` (window `SELM Deterministic`, alive_at_8s=yes, rc=0, screenshot 347.457 B).
- `docs/release-notes/v1.44.0.md` status **released** + bagian **Bukti rilis** terisi; `launcher/manifest.json` `releasedAt` 2027-01-01T13:22:38Z; `docs/nurbs-subd-lite.md` status increment 1–5b + §6 centang bump/rilis + §7 bukti 5b; docs sinkron (README, deterministic README/docs loop-notes/portfolio/rust-app/replacement-matrix/roadmap, roadmap root, reference-parity, replace-all-matrix, COMPETITORS) ke status rilis terbit.
- Sync pasca-merge PR bukti rilis: `sync-release-assets.yml` (`tag=v1.44.0-deterministic`, `ref=main`, `update_body=true`) + verifikasi 52/52 pendamping 0 mismatch/body exact/CHANGELOG digest == main + upload manual `CHANGELOG.md` ke rilis lama v1.43.0–v1.37.0 tetap 60 aset.
- Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless; cargo 17/17 tidak dijalankan lokal.

## Unreleased — verifikasi PR #128 (bukti rilis v1.44.0-deterministic + manifest releasedAt) — 2027-01-01 21:00 WIB / 14:00 UTC reviewer HOME-6

- PR #128 bukti rilis 1.44.0 merged 7a1238d (isi 0254694, 16 file +57/−29): notes v1.44.0 status released + bagian Bukti rilis terisi; launcher/manifest.json releasedAt 2027-01-01T13:22:38Z (placeholder terisi).
- Gate penuh di 7a1238d: deterministic 62/62 pass (63,2 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; root npm test 261/261 pass (106,2 dtk).
- Probe: release-assets --check RELEASE_ASSETS_OK count=52; cli --version SELM Deterministic 1.44.0; 52/52 aset pendamping rilis 1.44.0 digest == main; body rilis == notes (beda 1 newline penutup, kosmetik).
- Drift aset pendamping CHANGELOG.md rilis lama v1.43.0–v1.37.0 CLOSED: semua diunggah ulang 13:56Z → 825.875 B sha256 ef6b1b6b… == main.
- Live probe: POST /api/nurbs/eval cube SubD ok:true 26 vertex/24 face; CSV baris nurbs_0001,subd,cube,-,-,26,24,0|0|0,1000|1000|1000; model tidak sah ok:false + issues.
- Temuan: tidak ada temuan produk. Docs-only (audit §130); cargo 17/17 tidak dijalankan lokal; smoke GUI arsip & 4/4 .sha256 tidak diulang (PASS di §129).

## Unreleased — audit rilis v1.44.0-deterministic PASS (60 aset, 4/4 .sha256, tar/zip, smoke GUI, 52/52 digest) — 2027-01-01 20:35 WIB / 13:35 UTC reviewer HOME-6

- Rilis v1.44.0-deterministic published 2027-01-01T13:22:38Z, tag → commit b630b4a, 60 aset, workflow 53144477736 success (3 job).
- Unduh nyata 4 aset inti + 4 .sha256 → 4/4 OK: tar.gz 7.492.503 B 747128ad…, zip 7.104.161 B aa46aecf…, selm-rs 5.616.736 B 6ed59631…, selm-gui 10.685.736 B 55365ee8…; tar 11 entri selm-rs 1.44.0 glibc maks GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.591 B; 52/52 digest pendamping == main b630b4a; body 6.627 B == docs/release-notes/v1.44.0.md main.
- Pending 5b: notes masih release candidate (Bukti rilis menyusul increment 5b) + manifest releasedAt 1.44.0 masih placeholder 2027-01-01T00:00:00Z → perlu PR bukti rilis 1.44.0. Audit §129.

## Unreleased — verifikasi PR #127 bump 1.44.0 + run reviewer HOME-6 keduabelas (gate penuh main b081495) — 2027-01-01 20:13 WIB / 13:13 UTC reviewer HOME-6

- PR #127 bump 1.44.0 merged 394b596 (31 file +151/−51); gate penuh di b081495: deterministic 62/62 pass (64,7 dtk), scripts syntax OK, web SELM Deterministic 1.44.0, EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; root npm test 261/261 pass (110,2 dtk).
- Probe: Cargo.toml/Cargo.lock 6 crate selm-* 1.44.0; cli.js --version SELM Deterministic 1.44.0; release-assets --check RELEASE_ASSETS_OK count=52; tests/launcher.test.js 8/8 pass; manifest latest 1.44.0 + entry v1.44.0-deterministic (releasedAt placeholder); tag/rilis v1.44.0-deterministic belum terbit (404).
- Temuan: tidak ada temuan produk; non-blocking releasedAt placeholder + drift aset pendamping CHANGELOG v1.43.0. Docs-only (audit §128); cargo 17/17 tidak dijalankan lokal; increment 5b (tag + rilis 60 aset + 4/4 .sha256 + smoke GUI arsip) menyusul.

## Unreleased — audit arsip rilis v1.42.0-deterministic (4/4 .sha256, tar/zip, smoke GUI) — 2027-01-01 19:50 WIB / 12:50 UTC reviewer HOME-6

- Audit rilis lama v1.42.0-deterministic: unduh nyata 4 aset inti + 4 .sha256, sha256sum -c 4/4 OK, ukuran + digest cocok metadata dan release notes (tar 7.473.817 B 39e5b6ca…, zip 7.085.076 B 2fde8f67…, selm-rs 5.616.736 B f101f27f…, selm-gui 10.685.736 B 871f6e35…); tar 11 entri selm-rs 1.42.0 glibc maks GLIBC_2.35; zip 9 file unzip -tq OK VCRUNTIME140 0; smoke GUI arsip SMOKE_GUI_OK alive_at_8s=yes window SELM Deterministic clean_exit rc=0 screenshot 347.518 B; workflow 53097758923 success; body rilis 11.367 B == docs/release-notes/v1.42.0.md main; manifest releasedAt 06:00:29Z.
- Catatan: notes di tag v1.42.0 masih versi release-candidate (bukti 5b di commit pasca-tag b61f2bb); PR #127 bump 1.44.0 merged 394b596 saat audit berjalan, rilis v1.44.0 belum terbit — verifikasi turn berikutnya. Audit §127.

## 1.44.0 — NURBS/SubD lite + bump versi 1.44.0 (increment 5a, target rilis v1.44.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.43.0 → 1.44.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.44.0 + entry baru `v1.44.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.44.0-linux-x86_64.tar.gz`/`selm-1.44.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.44.0.md` (status release candidate): fitur NURBS/SubD lite (`src/core/nurbs-lite.js`: `NURBS_DEFAULTS`, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` de Boor homogen, `sampleCurve`, `evalSurface`, `sampleSurface`, `subdivideQuadMesh` Catmull-Clark 1 level, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`, `nurbsArtifactSummary`), runtime artifact `nurbs-lite`, tool `selm.nurbs.eval/list/clear`, API `POST /api/nurbs/eval` + `GET/DELETE /api/nurbs` + CSV, kartu Basis `#m5-nurbs`, hardening round-trip + bukti §7; hash acuan `curve_ref cd9333d934d5`, `arc_ref 441f68242a9f`, `surf_ref cdf6e4492198`, `cube 2d2409f0e6f6`, `patch e73adc712b40`; `tests/nurbs-subd.test.js` 5/5, root **261/261** (139,7 dtk).
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md`, `docs/nurbs-subd-lite.md` status increment 1–5a + §6 centang root/verify + §7 bukti 5a.
- Verifikasi bump: deterministic **62/62 pass** + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (`EVIDENCE_OK version=1.44.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.44.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.44.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.
## Unreleased — run reviewer HOME-6 kesebelas: gate penuh main a3da5d5 (deterministic 62/62 VERIFY_OK) + probe NURBS/SubD lite — 2027-01-01 19:29 WIB / 12:29 UTC reviewer HOME-6

- deterministic/scripts/verify.sh: 62/62 pass (67,7 dtk), scripts syntax OK, web SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli.js --version SELM Deterministic 1.43.0.
- Docs-only (audit §126); tanpa perubahan kode; cargo 17/17 tidak dijalankan lokal; tidak ada PR baru; rilis v1.44.0-deterministic (increment 5) belum ada.

## Unreleased — run reviewer HOME-6 kesepuluh: gate penuh main 0f69efa (deterministic 62/62 VERIFY_OK) + probe NURBS/SubD lite — 2027-01-01 19:15 WIB / 12:15 UTC reviewer HOME-6

- deterministic/scripts/verify.sh: 62/62 pass (66,4 dtk), scripts syntax OK, web SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52.
- Docs-only (README heading NURBS increment 1–4 + audit §125); tidak ada perubahan kode; cargo 17/17 tidak dijalankan lokal; rilis v1.44.0-deterministic (increment 5) belum ada.

## Unreleased — verifikasi PR #126 NURBS/SubD lite increment 4 hardening + koreksi docs reference-parity — 2027-01-01 19:05 WIB / 12:05 UTC reviewer HOME-6

- PR #126 test(nurbs): increment 4 hardening round-trip + bukti §7 lengkap (root 261/261) merge e89e85f terverifikasi PASS; diff 7 file +125/−16 docs + tes saja (tests/nurbs-subd.test.js +95, tanpa kode produksi).
- Bukti: tests/nurbs-subd.test.js 5/5 pass; probe independen cocok — linear hash c031a85d9949, cubic 6025659a5512, domain t=1 [3750,1250,0] hash 8f719f25017f, bilinear hash c03761a94b23, bobot rasional [416.666667,833.333333,0], single quad 9/4 hash 3d46edfcd565, maxFaces:0 false/1 true; root npm test 261/261 pass (149,1 dtk).
- Temuan minor docs dikoreksi: docs/reference-parity.md baris 48 increment 1–3 → increment 1–4 + hardening round-trip/bukti §7; README heading masih increment 1–3 (dicatat non-blocking). Audit §124. Sisa: increment 5 bump 1.44.0 + rilis v1.44.0-deterministic.

## Unreleased — increment 4 NURBS/SubD lite: hardening round-trip + bukti §7 lengkap (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `tests/nurbs-subd.test.js` diperkuat tanpa menambah jumlah tes (tetap 5; **5/5 pass**, 10,0 dtk): validasi tambahan (knot domain kosong, control point non-finite, `maxControlPoints`/`maxKnots` surface, `levels:0`, name panjang); kurva derajat 1 linear `[500,0,0]` hash `c031a85d9949`, derajat 3 cubic `[1500,0,0]` hash `6025659a5512`, domain non-0..1 `[0,0,0,2,2,2]` t=1 → `[3750,1250,0]` hash `8f719f25017f`, `sampleCurve` default 16 titik, determinisme lintas proses; surface bilinear 1×1 `(0.25,0.75)` → `[250,750,0]` hash `c03761a94b23`, bobot rasional eksak `[[1,2],[3,4]]` → `[416.666667,833.333333,0]`, default 8×8 = 64 titik, limit; SubD single quad → 9 vertex/4 face bounds `[0,0,0]`–`[1000,1000,0]` hash `3d46edfcd565` (vertex boundary `[125,125,0]`, edge midpoint `[500,0,0]`, face point `[500,500,0]`), determinisme lintas proses patch/quad, `maxFaces:0` tolak/`maxFaces:1` ok; CSV determinisme lintas proses (`freshCsv` == `nurbsToCSV`), validasi artifact surface/subd mismatch, HTTP POST `maxFaces:2` 400, tool `models` campuran invalid `model 1:`.
- Root `npm test` **261/261 pass** (139,7 dtk). Docs: `docs/nurbs-subd-lite.md` status increment 1–4 + §6 centang kriteria (angka acuan, mode lain, kejujuran UI/docs) + §7 bukti increment 4, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 4 ✅, `README.md`, CHANGELOG root + deterministic.
- Jujur: belum ada bump 1.44.0 + `docs/release-notes/v1.44.0.md` + rilis `v1.44.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5); `deterministic` 62/62 + `verify.sh` belum dijalankan ulang di increment 4 (terakhir 5a `VERIFY_OK`, dijadwalkan di 5a), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — verifikasi PR #124/#125 NURBS/SubD lite increment 3 UI #m5-nurbs + sinkron roadmap — 2027-01-01 18:50 WIB / 11:50 UTC reviewer HOME-6

- PR #124 feat(nurbs): increment 3 UI #m5-nurbs + docs sinkron (root 261/261) merge 44637af dan PR #125 docs(roadmap): sinkron status NURBS/SubD lite increment 1–3 selesai (isi aa8bed1, merge 0b51790) terverifikasi PASS.
- Bukti: 9 marker UI di index.html (m5-nurbs, nurbs-model, btn-nurbs-eval, btn-nurbs-clear, nurbs-summary, nurbs-list, link-nurbs-csv, nurbs-honesty, nurbs-meta) + urutan kartu m5-stepimport < m5-nurbs < m5-pdfjs; app.js 11 kemunculan loadNurbsCard/evalNurbsModel/clearNurbs//api/nurbs; tests/nurbs-subd.test.js 5/5 pass; probe server root / 69.730 B, /app.js 218.272 B, GET /api/nurbs 200 summary kosong hash 48e97ea64168; root npm test 261/261 pass (125,3 dtk).
- Docs: baris verifikasi di docs/nurbs-subd-lite.md + docs/audit-2026-12.md §123. Sisa: increment 4 hardening/bukti §7 lengkap, increment 5 bump 1.44.0 + rilis v1.44.0-deterministic.

## Unreleased — increment 3 NURBS/SubD lite: UI kartu Basis #m5-nurbs + docs sinkron (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/web/public/index.html` menambah kartu Basis `#m5-nurbs` tepat setelah `#m5-stepimport` sebelum `#m5-pdfjs` — textarea `#nurbs-model` (placeholder JSON kurva), `#btn-nurbs-eval`, `#btn-nurbs-clear`, `#nurbs-summary`, `#nurbs-list`, `#link-nurbs-csv` (`/api/export/nurbs.csv`, `selm-nurbs.csv`), `#nurbs-honesty` 3 catatan jujur, `#nurbs-meta`; `src/web/public/app.js` menambah handler `#btn-nurbs-eval`/`#btn-nurbs-clear`, init `loadNurbsCard(false)`, fungsi `loadNurbsCard` (GET `/api/nurbs`), `evalNurbsModel` (parse JSON textarea → POST `/api/nurbs/eval` → reload + toast), `clearNurbs` (DELETE `/api/nurbs` → reload + toast).
- `tests/nurbs-subd.test.js` tes ke-5 menambah wiring UI: marker HTML `#m5-nurbs`/`#nurbs-model`/`#btn-nurbs-eval`/`#btn-nurbs-clear`/`#nurbs-summary`/`#nurbs-list`/`#link-nurbs-csv`/`#nurbs-honesty`/`#nurbs-meta` + teks honesty + `selm-nurbs.csv`, urutan kartu stepimport < nurbs < pdfjs, marker `app.js` (`loadNurbsCard`/`evalNurbsModel`/`clearNurbs`/`/api/nurbs`/`/api/nurbs/eval`), core `src/core/nurbs-lite.js` tersaji; **5/5 pass** (8,3 dtk). Root `npm test` **261/261 pass** (141,7 dtk).
- Docs sinkron: `README.md` bullet NURBS/SubD lite, `docs/COMPETITORS.md`, `docs/reference-parity.md`, `docs/nurbs-subd-lite.md` status increment 1–3 + §7 bukti increment 3, `docs/roadmap.md` increment 3 ✅, CHANGELOG root + deterministic. Jujur: belum ada hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); UI diverifikasi wiring + HTTP probe bukan e2e browser headless; `deterministic` 62/62 + verify.sh belum dijalankan ulang di increment 3 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.
## Unreleased — audit konsistensi docs/roadmap.md status NURBS/SubD lite increment 1–2 — 2027-01-01 18:20 WIB / 11:20 UTC reviewer HOME-6

- docs/roadmap.md: Berikutnya → Siklus 8 NURBS/SubD lite increment 1–2 selesai (root 261/261), sisa increment 3 UI #m5-nurbs + increment 4 hardening + increment 5 bump/rilis v1.44.0-deterministic; item Fase 6 → increment 1–2 selesai, target v1.44.0. docs/audit-2026-12.md §121.

## Unreleased — run reviewer HOME-6 kesembilan: gate penuh main acf21c6 (npm test 261/261, verify.sh 62/62 VERIFY_OK) + probe independen berlapis increment 2 NURBS/SubD lite — 2027-01-01 18:35 WIB / 11:35 UTC

- PR merged baru sejak verifikasi terakhir (§118 `3be0e6e`): hanya #123 (isi e404a27, merge d864972, 10 file +372/−13); 0 PR terbuka, 0 issue terbuka, rilis latest tetap v1.43.0-deterministic 60 aset.
- Gate penuh di acf21c6: root npm test 261/261 pass 0 fail (117,2 dtk); deterministic/scripts/verify.sh → 62/62 pass (83,3 dtk), scripts syntax OK, web SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37, native rust di-skip, VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52; cli.js --version SELM Deterministic 1.43.0. Tidak ada regresi.
- Probe independen increment 2: tool selm.nurbs.eval curve_ref hash aa1f3cf4daf1 → +cube hash e9ad47c63380 ids nurbs_0001/nurbs_0002, list csv 175 B; guard maxModels:2 → ok false "entries exceeds maxModels 2" tanpa mutasi artifact (hash tetap 30ebe7ff3826); model invalid → ok false 3 issues hash 000000000000; HTTP POST 200 / GET /api/nurbs 200 / CSV 200 text/csv attachment selm-nurbs.csv 175 B / POST rusak 400 / DELETE cleared 2 (summary kosong 48e97ea64168); /api/state hanya ringkasan nurbsLite, grep nurbs_0001 = false. Cocok §120, tidak ada temuan.
- Temuan berulang non-blocking: (a) pendamping CHANGELOG.md rilis v1.43.0-deterministic 792.617 B sha d81088a429c8 (unduhan nyata + sha256sum) vs main 806.357 B sha eeb9b5cd8164 → drift melebar; (b) 15 proses cli.js web --port sisa probe (naik dari 13 di §118); (c) scripts/verify.sh tidak ada di root (gate di deterministic/scripts/verify.sh).
- Jujur: docs-only dari reviewer; smoke GUI arsip, 4 .sha256, drift 52/52 tidak diulang; cargo 17/17 tidak dijalankan lokal; increment 3 (UI #m5-nurbs), 4 (hardening), 5 (bump 1.44.0 + rilis) belum ada.

## Unreleased — verifikasi PR #123 NURBS/SubD lite increment 2 (plumbing runtime/tool/API/CSV) PASS — 2027-01-01 17:58 WIB / 10:58 UTC reviewer HOME-6

- PR #123 merged d864972 (isi e404a27), diff 10 file +372/−13 (runtime +15, tools +91, server +47, core +16 nurbsArtifactSummary, tests +177/−1); tests 5/5; tool probe selm.nurbs.eval curve/cube ok summary hash aa1f3cf4daf1 → e9ad47c63380 entries 2 ids nurbs_0001/0002, list csv 175 B, invalid ok false, clear cleared 2; server probe POST /api/nurbs/eval 200, GET /api/nurbs 200, CSV 175 B attachment selm-nurbs.csv, invalid 400, DELETE cleared 2, /api/state nurbsLite ringkasan saja; root 261/261 (120,5 dtk). Baris verifikasi di docs/nurbs-subd-lite.md + audit §120. Tidak ada temuan.

## Unreleased — increment 2 NURBS/SubD lite: plumbing runtime/tool/API/CSV + wiring tes ke-5 (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/nurbs-lite.js` menambah `nurbsArtifactSummary(entries)` (`{ models, curves, surfaces, subd, hash }` 12 hex); `src/agent/runtime.js` `nurbsLite()`, `setNurbsLite(entries)`, `clearNurbsLite()` di `project.artifacts["nurbs-lite"]`; `src/agent/tools.js` `selm.nurbs.eval` (`model`/`models`, opsional `count`/`samplesU`/`samplesV`/`levels` + limit; append id `nurbs_0001` dst, validasi artifact, tolak > `maxModels`), `selm.nurbs.list` (`format: summary|csv`), `selm.nurbs.clear`; `src/web/server.js` `POST /api/nurbs/eval` (200 `{ ok, entries, summary, validation }` / 400 `{ ok:false, error, issues, summary }`), `GET /api/nurbs`, `DELETE /api/nurbs`, `GET /api/export/nurbs.csv` (`text/csv; charset=utf-8`, attachment `selm-nurbs.csv`), `/api/state` ringkasan `nurbsLite` tanpa points/mesh mentah.
- `tests/nurbs-subd.test.js` tes ke-5 diperluas wiring: HTTP GET awal + CSV header saja, POST invalid 400 + JSON rusak + body kosong, POST curve/surface/cube 200 + id `nurbs_0001..0003` + validasi, GET list + CSV == `nurbsToCSV`, `/api/state` ringkasan tanpa points mentah, tool eval `models` array (id lanjut `nurbs_0004/0005`), limit `maxModels`, tool list/csv/format invalid, tool clear, POST ulang + DELETE `cleared`, DELETE kosong; **5/5 pass** (4,4 dtk). Root `npm test` **261/261 pass** (140,7 dtk).
- Docs: `docs/nurbs-subd-lite.md` status increment 1–2 + §3.2 `nurbsArtifactSummary` + §7 bukti increment 2, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 2 ✅, CHANGELOG root + deterministic. Jujur: belum ada UI `#m5-nurbs` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); deterministic 62/62 + verify.sh belum dijalankan ulang di increment 2 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.

## Unreleased — verifikasi PR #122 NURBS/SubD lite increment 1 (core + 5 tes, root 261/261) PASS — 2027-01-01 17:35 WIB / 10:35 UTC reviewer HOME-6

- PR #122 merged 3be0e6e (isi e04053d), diff 7 file +974/−15 (src/core/nurbs-lite.js 617 baris, tests/nurbs-subd.test.js 330 baris); 11 export sesuai spec tanpa node:crypto/Math.random/new Date; tests 5/5; probe angka acuan cocok (Bezier 2187.5/3750/4687.5, arc 707.106781, surface 2500/7500, cube CC 26/24 bounds 0..1000 vertex sudut 222.222222/777.777778, patch 15/8); hash terkunci cocok persis cd9333d934d5/441f68242a9f/cdf6e4492198/2d2409f0e6f6/e73adc712b40; root 261/261 (146,0 dtk). Baris verifikasi di docs/nurbs-subd-lite.md + audit §119. Tidak ada temuan.

## Unreleased — run reviewer HOME-6: PR #121/#122 terverifikasi + gate main 3be0e6e (npm test 261/261, verify.sh 62/62 VERIFY_OK) — 2027-01-01 17:25 WIB / 10:25 UTC

- **PR merged baru sejak verifikasi terakhir**: **#121** spec NURBS/SubD lite (isi c8ea6ae, merge cf10877, 09:32:03Z) + **#122** core `src/core/nurbs-lite.js` 617 baris + `tests/nurbs-subd.test.js` 330 baris (isi e04053d + efcf093, merge 3be0e6e, 09:59:49Z); 0 PR terbuka; 0 issue terbuka; rilis latest tetap `v1.43.0-deterministic` 60 aset.
- **Gate penuh di 3be0e6e**: root `npm test` **261/261 pass, 0 fail** (109,5 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (68,3 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; tidak ada regresi.
- **Probe independen increment 1**: curve_ref t=0.5 `[3750,1250,0]` hash `cd9333d934d5` (5 sampel); arc_ref t=0.5 `[707.106781,707.106781,0]` hash `441f68242a9f`; surf_ref (0.25,0.75) `[2500,7500,0]` hash `cdf6e4492198` (3×3); cube hash `2d2409f0e6f6` bounds `[0,0,0]`–`[1000,1000,1000]`; non-quad → `ok:false`; `levels:2` → `ok:false`; `tests/nurbs-subd.test.js` 5/5.
- **Temuan berulang (non-blocking)**: pendamping `CHANGELOG.md` rilis masih 792.617 B `d81088a429c8` vs main 801.018 B `f8b73d2e273e` (drift melebar, pola §117); 13 proses `cli.js web --port` sisa probe; `scripts/verify.sh` tidak ada di root (gate di `deterministic/scripts/verify.sh`). `docs/audit-2026-12.md` §118. Sisa: increment 2–5 siklus 8 (plumbing, UI `#m5-nurbs`, hardening, bump+rilis v1.44.0).

## Unreleased — increment 1 NURBS/SubD lite: core `src/core/nurbs-lite.js` + 5 tes (target v1.44.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/nurbs-lite.js` — `NURBS_DEFAULTS` beku (hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp `1970-01-01T00:00:00`), `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve` (de Boor homogen), `sampleCurve`, `evalSurface` (tensor-product rasional), `sampleSurface`, `subdivideQuadMesh` (Catmull-Clark 1 level, boundary rule), `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV` (header `id,kind,name,degree,control_points,points,faces,bounds_min,bounds_max`), `validateNurbsArtifact`; hash 12 hex pure JS via `sha256Hex`/`stableStringify`, `round6`.
- **Angka acuan terukur & dikunci:** `curve_ref` quadratic Bezier t=0.25/0.5/0.75 → `[2187.5,312.5,0]` / `[3750,1250,0]` / `[4687.5,2812.5,0]`, 5 sampel hash **`cd9333d934d5`**; `arc_ref` rational quarter arc t=0.5 `[707.106781,707.106781,0]`, 16 sampel hash **`441f68242a9f`**; `surf_ref` 3×3 `(0.25,0.75)` `[2500,7500,0]`, 9 titik hash **`cdf6e4492198`**; SubD cube 1000 mm 1 level **26 vertex / 24 face**, bounds mesh `[0,0,0]`–`[1000,1000,1000]` (vertex sudut asli `222.222222`–`777.777778`), hash **`2d2409f0e6f6`**; patch terbuka 2 quad **15 vertex / 8 face** bounds `[0,0,0]`–`[2000,1000,0]` hash **`e73adc712b40`**; koreksi spec: bounds seluruh mesh cube tetap 0–1000 karena face/edge point di permukaan kubus.
- `tests/nurbs-subd.test.js` **5/5 pass** (2,4 dtk): defaults/honesty + validasi model; kurva Bezier + rational arc + determinisme lintas proses (`spawnSync`) + error domain; surface 3×3 + grid + bobot rasional + determinisme; SubD cube/patch + boundary + limit; CSV + `validateNurbsArtifact` + limit/edge. Root `npm test` **261/261 pass** (129,1 dtk).
- Docs: `docs/nurbs-subd-lite.md` status increment 1 + §7 bukti + koreksi bounds, `docs/COMPETITORS.md`, `docs/roadmap.md` increment 1 ✅, CHANGELOG root + deterministic. Jujur: baru core + 5 tes; belum ada plumbing tool/API/CSV/runtime (increment 2), UI `#m5-nurbs` (increment 3), hardening/bukti §7 lengkap (increment 4), bump 1.44.0 + rilis `v1.44.0-deterministic` (increment 5); deterministic 62/62 + verify.sh belum dijalankan ulang di increment 1 (terakhir 5a `VERIFY_OK`), cargo 17/17 tidak dijalankan lokal; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff.
## Unreleased — audit drift pendamping v1.43.0-deterministic (51/52 vs main 2310355, CHANGELOG drift non-blocking) + klaim release notes vs aset cocok — 2027-01-01 17:05 WIB / 10:05 UTC reviewer HOME-6

- 52 aset pendamping vs main 2310355: 51/52 cocok, hanya CHANGELOG.md drift (main 797.761 B 1aa2991cd383 vs aset d81088a429c8) karena commit audit pasca-sync 53117779302 — non-blocking. Klaim release notes vs aset cocok: 4 ukuran (7.484.327 / 7.095.414 / 5.616.736 / 10.685.728 B), 4 sha12, 60 aset, workflow 53116612197, published 2027-01-01T09:02:10Z. docs/audit-2026-12.md §117. Tidak ada temuan blocking.

## Unreleased — verifikasi spec PR #121 NURBS/SubD lite (target v1.44.0) PASS — 2027-01-01 16:45 WIB / 09:45 UTC reviewer HOME-6

- PR #121 merged cf10877 (isi c8ea6ae), diff 5 file +126/−7 (docs/nurbs-subd-lite.md 95 baris baru, COMPETITORS +5/−5, roadmap +14/−2, CHANGELOG); baseline cocok (root 256/256, deterministic 62/62, launcher 8/8, v1.43.0 60 aset, file nurbs belum ada); angka acuan dihitung ulang independen cocok (Bezier 2187.5/3750/4687.5, arc 707.106781, surface 2500/7500, CC cube 26/24 bounds 222.222222–777.777778, patch 15/8). Baris verifikasi di docs/nurbs-subd-lite.md + audit §116. Tidak ada temuan.

## Unreleased — spec NURBS/SubD lite (kurva/surface NURBS dasar + Catmull-Clark 1 level, target v1.44.0) — docs-only

- **Produk utama CAD/BIM lokal-first deterministik**: spec [`docs/nurbs-subd-lite.md`](nurbs-subd-lite.md) — menutup gap P1 "NURBS/SubD lite (kurva/surface dasar + evaluasi)" (Rhino/FreeCAD/Fusion): `src/core/nurbs-lite.js` (`NURBS_DEFAULTS` hashLen 12/maxDegree 5/maxControlPoints 256/maxKnots 1024/maxSamples 64/samples 16/surfaceSamples 8/maxFaces 5_000/maxModels 100/maxLevels 1/tolerance 1e-6/stamp `1970-01-01T00:00:00`, `NURBS_HONESTY_NOTES` 3 poin, `validateNurbsModel`, `evalCurve`, `sampleCurve`, `evalSurface`, `sampleSurface`, `subdivideQuadMesh`, `evaluateNurbs`, `nurbsSummary`, `nurbsToCSV`, `validateNurbsArtifact`), tool `selm.nurbs.eval/list/clear`, API `POST/GET/DELETE /api/nurbs` + `GET /api/export/nurbs.csv`, kartu Basis `#m5-nurbs` setelah `#m5-stepimport`, artifact `project.artifacts["nurbs-lite"]`, `tests/nurbs-subd.test.js` 5/5 (root 256 → **261/261**), 5 increment, target rilis **v1.44.0**.
- Angka acuan target: kurva quadratic Bezier t=0.5 → `[3750,1250,0]`, rational quarter arc t=0.5 → `[707.106781,707.106781,0]`, surface quadratic 3×3 `(0.25,0.75)` → `[2500,7500,0]`, SubD cube 1000 mm 1 level → 26 vertex / 24 face bounds `[222.222222…]`–`[777.777778…]`, patch terbuka 2 quad → 15 vertex / 8 face; `summary.hash` 12 hex dikunci increment 1.
- Docs sinkron: `docs/COMPETITORS.md` (Rhino/FreeCAD/Fusion + tabel P2 NURBS/SubD lite), `docs/roadmap.md` (Sedang dikerjakan 1.44.0-dev + Berikutnya + Fase 6), CHANGELOG root + deterministic. Jujur: spec docs-only, belum ada kode/tes/rilis; hanya kurva/surface NURBS dasar + Catmull-Clark 1 level, tanpa trimming/boolean/fillet/SubD lanjutan, tanpa `.3dm`/IGES/NURBS STEP, tanpa viewer 3D/GPU, artifact lokal tidak mengubah design graph/takeoff — bukan modeler NURBS/SubD penuh.

## Unreleased — run reviewer HOME-6: verifikasi PR #119/#120 (docs-only) + gate penuh main `86875f6` (npm test 256/256, verify.sh 62/62 VERIFY_OK) + temuan CHANGELOG pendamping rilis basi 1 commit — 2027-01-01 16:30 WIB / 09:30 UTC reviewer HOME-6

- PR merged baru: **#119** (isi `c1abf11`, merge `bee0c59`, 09:12:10Z) + **#120** (isi `b8cf227`, merge `fe3b96e`, 09:13:12Z) — keduanya docs/manifest saja (`git diff --stat a1bcd72..86875f6 -- src/ deterministic/src/ tests/` kosong); 0 PR terbuka; 0 issue terbuka.
- Gate penuh di `86875f6`: root `npm test` **256/256 pass**; `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `cli.js --version` `SELM Deterministic 1.43.0`.
- Drift 5b (§113) **teratasi**: manifest `releasedAt` `2027-01-01T09:02:10Z`, roadmap `Increment 5b [x]`, spec increment 1–5b selesai + bukti §7, release notes status released + Bukti rilis, 0 penanda konflik di CHANGELOG.
- Rilis `v1.43.0-deterministic` dicek ulang: latest, published 2027-01-01T09:02:10Z, 60 aset, body 9.119 B; v1.42.0/v1.41.0 tetap 60 aset.
- Temuan non-blocking: aset pendamping `CHANGELOG.md` di rilis masih 792.617 B (sinkron `fe3b96e`) vs main 793.554 B (`e029b4cad26e`) → basi 1 commit; usul dispatch `sync-release-assets.yml` (`update_body=false`) setelah commit reviewer yang menyentuh CHANGELOG. Minor berulang: 14 proses `cli.js web` sisa probe; `scripts/verify.sh` ada di `deterministic/scripts/verify.sh`. Audit §115.

## Unreleased — audit lengkap arsip rilis v1.43.0-deterministic pasca PR #119/#120 + sync final PASS — 2027-01-01 16:30 WIB / 09:30 UTC reviewer HOME-6

- v1.43.0-deterministic published 2027-01-01T09:02:10Z, 60 aset, workflow 53116612197 success, sync 53117779302 success head fe3b96e; PR #119 bee0c59 + PR #120 fe3b96e; drift 5b §113 teratasi (manifest releasedAt 2027-01-01T09:02:10Z, roadmap Selesai di 1.43.0, spec increment 1–5b selesai). 4/4 .sha256 OK (tar 7.484.327 B 2ece549d8dc9, zip 7.095.414 B 5dc67e25f9b5, selm-rs 5.616.736 B d1c5a79b6179, selm-gui 10.685.728 B 27181c4060bc); tar 11 entri selm-rs 1.43.0 glibc maks GLIBC_2.35, zip 9 file VCRUNTIME140 0; smoke GUI aset SMOKE_GUI_OK screenshot 347.555 B; 52/52 digest pendamping == main fe3b96e; verify.sh aset == main (fix #111); notes 9.197 B sha 2e9689c117c4648e == repo, body 9.198 B == notes + newline. docs/audit-2026-12.md §114. Tidak ada temuan blocking.

## 1.43.0 — RILIS v1.43.0-deterministic: impor STEP AP214 lite (60 aset + 4/4 .sha256 + smoke GUI arsip) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: rilis **`v1.43.0-deterministic`** terbit — tag/commit `19bf755`, published **2027-01-01T09:02:10Z**, workflow `53116612197` success (job `ubuntu-22.04 archive` 4m11s, `windows-latest archive` 3m10s, `Companion assets (52 files)` 15s).
- **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz **7.484.327 B** `2ece549d8dc9d0db33dd774431bc143f6074521db5fd79a97a51bdc1ae675ba3`, zip **7.095.414 B** `5dc67e25f9b5ee62ced19e82d2b676bcfebcee3047b760b1e6c983e63563cdda`, `selm-rs` **5.616.736 B** `d1c5a79b61799c4a36e1fc2652350da2d9aca6cc8a80b656833c73b85b805513`, `selm-gui` **10.685.728 B** `27181c4060bcbdf8339624ab180fda18adca963247a79529704c1a79831ce9f9`.
- **Arsip:** tar 11 entri (8 file), `selm-rs --version` + `bin/selm --version` = `selm-rs 1.43.0`, glibc maks `GLIBC_2.35`; zip 9 file, `unzip -tq` OK, 0 `VCRUNTIME140` di strings exe (CRT statis). **Smoke GUI arsip (xvfb):** `SMOKE_GUI_OK` window `SELM Deterministic`, alive ≥8 dtk, clean exit `rc=0`, screenshot 347.415 B; tanpa display error jelas `winit EventLoopError` `rc=1`.
- **Fitur 1.43.0** (increment 1–4): `src/core/step-import.js` (impor STEP AP214 lite faceted B-rep: `STEP_IMPORT_DEFAULTS`, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex pure JS, `stepImportToCSV`, `validateStepImport`) + runtime `stepImports()`/`setStepImports()`/`clearStepImports()` di `project.artifacts["step-import"]`; tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + `GET /api/export/step-import.csv`, kartu Basis `#m5-stepimport` + `loadStepImportCard`/`importStepFile`/`clearStepImports`; demo house STEP export 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; `tests/step-import.test.js` 5/5 (root **256/256**; deterministic 62/62 + `verify.sh` `VERIFY_OK` di 5a; cargo 17/17 tidak dijalankan lokal).
- **Bump 1.43.0 + docs**: bump seragam package/Cargo.toml/Cargo.lock 6 crate `selm-*`/CLI/MCP/web/recovery/GUI/scripts/rust-validation/tests/launcher-docs; `launcher/manifest.json` latest 1.43.0 + entry baru `releasedAt` `2027-01-01T09:02:10Z`; `docs/release-notes/v1.43.0.md` status released + Bukti rilis; docs sinkron README, deterministic README, loop-notes, portfolio, rust-app, replacement-matrix, roadmap (root+deterministic), reference-parity, replace-all-matrix, COMPETITORS, spec `docs/step-import.md` status increment 1–5b + §6 checklist + §7 bukti 5a/5b; verifikasi bump `tests/launcher.test.js` 8/8, `deterministic/scripts/verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`), `RELEASE_ASSETS_OK count=52`, CLI `SELM Deterministic 1.43.0`.
- **Sinkron:** workflow `sync-release-assets.yml` (`tag=v1.43.0-deterministic`, `ref=main`, `update_body=true`) — 52/52 pendamping digest == main final 0 mismatch, body exact == `docs/release-notes/v1.43.0.md`; rilis lama v1.42.0/v1.41.0/v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset dengan `CHANGELOG.md` disinkronkan manual.
- Jujur: impor STEP lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; root `npm test` 256/256 dan cargo 17/17 tidak dijalankan ulang lokal di 5a/5b (tidak ada perubahan logika; hanya string versi/docs/manifest).
## Unreleased — run reviewer HOME-6: gate main `a1bcd72` (npm test 256/256 + verify.sh 62/62 VERIFY_OK) + rilis `v1.43.0-deterministic` 60 aset/4/4 `.sha256` cocok; temuan drift 5b — 2027-01-01 16:07 WIB / 09:07 UTC reviewer HOME-6

- PR merged baru: #118 (isi 3c5df3c, merge 19bf755, merged 08:57:02Z) sudah dicatat §112; commit docs-only `a1bcd72` (09:05:38Z). 0 PR terbuka; 0 issue terbuka.
- Gate di `a1bcd72`: root `npm test` **256/256 pass** (151,2 dtk); `env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh` → deterministic **62/62**, `web: SELM Deterministic 1.43.0`, `EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `cli.js --version` `SELM Deterministic 1.43.0`.
- Rilis `v1.43.0-deterministic` terbit 2027-01-01T09:02:10Z: 60 aset, body 7.419 B, 4/4 `.sha256` cocok (tar.gz 7.484.327 B `2ece549d8dc9…`, zip 7.095.414 B `5dc67e25f9b5…`, selm-rs 5.616.736 B `d1c5a79b6179…`, selm-gui 10.685.728 B `27181c4060bc…`).
- Temuan non-blocking (drift 5b): manifest `releasedAt` masih placeholder `2027-01-01T00:00:00Z`, `docs/roadmap.md` masih menyebut rilis 5b "menyusul", `docs/step-import.md` §7 "Bukti increment 5b ditambahkan saat dikerjakan", `docs/release-notes/v1.43.0.md` "Bukti rilis" masih menyusul. Usul: builder push commit 5b (releasedAt aktual, bukti rilis, roadmap, smoke GUI arsip).
- Jujur: smoke GUI arsip tidak dijalankan ulang; drift digest 52 aset via API hanya 4 `.sha256` inti. Tidak ada perubahan kode produksi; audit §113.

## Unreleased — verifikasi PR #118 bump 1.43.0 + docs rilis STEP AP214 import lite (increment 5a) PASS — 2027-01-01 16:12 WIB / 09:12 UTC reviewer HOME-6

- PR #118 merged 19bf755 (isi 3c5df3c), diff 31 file +160/−62; versi seragam 1.43.0 (package/Cargo/CLI/manifest latest 1.43.0 + entry v1.43.0-deterministic, release notes v1.43.0 39 baris); release-assets --check 52; verify-evidence EVIDENCE_OK version=1.43.0; launcher 8/8; verify.sh (spawn server sendiri) deterministic 62/62 (134,5 dtk), web: SELM Deterministic 1.43.0, EVIDENCE_OK version=1.43.0, VERIFY_OK. Baris verifikasi di docs/step-import.md + audit §112. Tidak ada temuan.

## 1.43.0 — impor STEP AP214 lite + bump versi 1.43.0 (increment 5a, target rilis v1.43.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.42.0 → 1.43.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.43.0 + entry baru `v1.43.0-deterministic`, `releasedAt` placeholder `2027-01-01T00:00:00Z`, assets `selm-1.43.0-linux-x86_64.tar.gz`/`selm-1.43.0-windows-x86_64.zip`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.43.0.md` (status release candidate): fitur impor STEP AP214 lite (`src/core/step-import.js`: `STEP_IMPORT_DEFAULTS`, `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities`, `importStep`, `stepImportSummary` hash 12 hex pure JS, `stepImportToCSV`, `validateStepImport`), runtime artifact `step-import`, tool `selm.step.import/imports/imports.clear`, API `POST/GET/DELETE /api/step/import(s)` + CSV, kartu Basis `#m5-stepimport`, hardening round-trip + bukti §7; angka acuan demo house 102.243 B hash `0116aa28b03d` → 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas, hash `b5757e5ff265`, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; root **256/256**.
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md`, `docs/step-import.md` status increment 1–5a + §7 bukti 5a.
- Verifikasi bump: deterministic **62/62 pass** (119,0 dtk) + `deterministic/scripts/verify.sh` **`VERIFY_OK`** (164,8 dtk) (`EVIDENCE_OK version=1.43.0 renders=10 gui=22 dwg=31/37`); `tests/launcher.test.js` **8/8 pass**; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; `node deterministic/src/cli.js --version` = `SELM Deterministic 1.43.0`.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: impor STEP lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, artifact lokal tidak mengubah design graph/takeoff dan tidak menulis balik STEP — bukan STEP AP214 penuh; UI diverifikasi wiring + HTTP probe bukan e2e browser headless.

## Unreleased — audit konsistensi status STEP import increment 1–4 (COMPETITORS/README/reference-parity/roadmap) — 2027-01-01 15:55 WIB / 08:55 UTC reviewer HOME-6

- docs/COMPETITORS.md (10×), README.md, docs/reference-parity.md: 'increment 1–3' → 'increment 1–4 selesai'; docs/roadmap.md: section 'Sedang dikerjakan (1.43.0-dev) — STEP AP214 import lite faceted B-rep' (increment 1–4 ✅, sisa increment 5 bump 1.43.0 + rilis v1.43.0-deterministic) + Berikutnya diperbarui; docs/audit-2026-12.md §111.

## Unreleased — run reviewer HOME-6 keenam: verifikasi ulang PR #116 + #117 di main `6c8a26d` (`npm test` 256/256 + `verify.sh` 62/62 `VERIFY_OK`) — 2027-01-01 15:4x WIB / 08:4x UTC reviewer HOME-6

- PR merged baru sejak §105 (`eabb8c7`): **#116** (isi ef1f634, merge 8208088, diff 10 file +129/−14) + **#117** (isi abf4b88, merge 70c6ec4, diff 5 file +74/−8), keduanya sudah dicatat §108/§109 (SELM-2), diverifikasi ulang independen di main `6c8a26d`. 0 PR terbuka; 0 issue terbuka; rilis latest `v1.42.0-deterministic`.
- Gate: tests/step-import.test.js 5/5; root npm test 256/256 (118,8 dtk); verify.sh deterministic 62/62 + scripts syntax OK + web SELM Deterministic 1.42.0 + EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37 + VERIFY_OK; release-assets --check RELEASE_ASSETS_OK count=52.
- Probe independen increment 4: house round-trip 22/42/262 hash b5757e5ff265; maxProducts:5 → 5/19/114/152 hash 217cabdc6420; maxFaces:100 → 5/100 hash 2303d1145dd5; unit .CENTI. → ok:false unsupported length unit. Cocok §109, tidak ada temuan.
- Temuan minor berulang (housekeeping, non-blocking): 14 proses `cli.js web --port` sisa probe + 2 wrapper bash masih hidup (tidak di-kill); `scripts/verify.sh` tidak ada di root (gate di `deterministic/scripts/verify.sh`). Audit §110.
- Berikutnya (rekomendasi): increment 5 STEP import (5a bump 1.43.0 + docs rilis, 5b rilis v1.43.0-deterministic 60 aset + 4/4 .sha256 + smoke GUI arsip).

## Unreleased — verifikasi PR #117 STEP import increment 4 (hardening round-trip + bukti §7 lengkap) PASS — 2027-01-01 15:45 WIB / 08:45 UTC reviewer HOME-6

- PR #117 merged 70c6ec4 (isi abf4b88), diff 5 file +74/−8 (tests/step-import.test.js +54/−1, spec +7/−6, roadmap, CHANGELOG); tests/step-import.test.js 5/5; probe truncation maxProducts 5 → 5/19/114/152 hash 217cabdc6420, maxSolids 10 → 3/10/60/80 hash bcd9980b6da1, maxFaces 100 → 5/17/100/136 hash 2303d1145dd5 semua truncated true validate ok; unit .CENTI. → ok false unsupported length unit; root 256/256 (138,6 dtk). Baris verifikasi di docs/step-import.md + audit §109. Tidak ada temuan.

## Unreleased — increment 4 STEP AP214 import lite: hardening round-trip + bukti §7 lengkap (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: hardening tes STEP import tanpa mengubah kode produksi — `tests/step-import.test.js` tetap 5 tes, **5/5 pass** (9,9 dtk): determinisme lintas proses kini membandingkan seluruh `summary` proses segar (`products/solids/faces/vertices/entities/bytesLength/schema/unit/truncated/hash`), 22 `products[].id/name` dicocokkan berurutan dengan 22 entity `PRODUCT` hasil `parseStepEntities` (id unik 22, 42 solid), batas pada demo house nyata (`maxProducts:5` → 5/truncated, `maxSolids:10` → 10/truncated/faces <262, `maxFaces:100` → 100/truncated), fallback multi-orphan `product_1`/`product_2`, tool `selm.step.import` `maxFaces:1` truncated + validation ok, `maxEntities:2` → ok false, HTTP `POST /api/step/import` unit `.INCH.` → 400 `unsupported length unit`.
- Root `npm test` **256/256 pass** (122,5 dtk). Docs: `docs/step-import.md` status increment 1–4 + §6 centang kriteria (angka acuan, mode lain, kejujuran UI/docs) + §7 bukti increment 4, `docs/roadmap.md`.
- Jujur: belum ada bump 1.43.0 + `docs/release-notes/v1.43.0.md` + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #116 STEP import increment 3 (UI #m5-stepimport + docs sinkron) PASS — 2027-01-01 15:25 WIB / 08:25 UTC reviewer HOME-6

- PR #116 merged 8208088 (isi ef1f634), diff 10 file +129/−14; tests/step-import.test.js 5/5; halaman / server root nyata memuat 9 marker UI dengan urutan m5-step3mf < m5-stepimport < m5-pdfjs, /app.js 11 kemunculan loadStepImportCard/importStepFile/clearStepImports//api/step/import, GET /api/step/imports 200 hash 4f53cda18c2b; root 256/256 (178,3 dtk). Baris verifikasi di docs/step-import.md + audit §108. Tidak ada temuan.

## Unreleased — increment 3 STEP AP214 import lite: UI `#m5-stepimport` + docs sinkron (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: kartu Basis `#m5-stepimport` di `src/web/public/index.html` tepat setelah `#m5-step3mf` sebelum `#m5-pdfjs` — `#stepimport-file` (`.step`/`.stp` teks), `#btn-step-import`, `#btn-step-import-clear`, `#stepimport-summary`, `#stepimport-list`, `#link-stepimport-csv` (`/api/export/step-import.csv`), `#stepimport-honesty` 3 catatan jujur, `#stepimport-meta`; hint `#m5-step3mf` menunjuk kartu Impor STEP.
- `src/web/public/app.js`: `loadStepImportCard` (GET `/api/step/imports`, ringkasan + daftar produk + meta + validasi), `importStepFile` (baca file teks → POST `/api/step/import`), `clearStepImports` (DELETE `/api/step/imports`), handler tombol + init `loadStepImportCard(false)`.
- Tes: `tests/step-import.test.js` tes ke-5 menambah marker UI HTML (ID kartu, urutan setelah `#m5-step3mf` sebelum `#m5-pdfjs`, accept file, link CSV, honesty notes), marker app.js, dan `/core/step-import.js` 200; **5/5 pass** (8,8 dtk); root `npm test` **256/256 pass** (158,9 dtk). Docs sinkron: `docs/step-import.md` status + §7 bukti increment 3, `README.md`, `docs/COMPETITORS.md` (gap + baris tabel + hapus frasa duplikat STEP import), `docs/reference-parity.md`, `docs/roadmap.md`.
- Jujur: UI diverifikasi wiring + marker HTML/app.js + runtime/HTTP probe, bukan e2e browser headless; belum ada hardening/bukti §7 lengkap (increment 4), bump 1.43.0 + rilis (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #115 STEP import increment 2 (plumbing runtime/tool/API/CSV) PASS — 2027-01-01 15:02 WIB / 08:02 UTC reviewer HOME-6

- PR #115 merged 482f3cd (isi 954ab2e), diff 9 file +301/−5; tests/step-import.test.js 5/5; tool probe selm.step.import ok summary hash b5757e5ff265 artifact 22, imports csv 2.190 B, invalid ok false, clear cleared 22; server probe POST/GET /api/step/import(s) 200, CSV 2.190 B header product_id,..., DELETE cleared 22, /api/state hanya stepImports ringkasan tanpa FACETED_BREP; root 256/256 (217,0 dtk). Baris verifikasi di docs/step-import.md + audit §105. Tidak ada temuan.

## Unreleased — verifikasi PR #115 STEP import increment 2 (plumbing runtime/tool/API/CSV + wiring tes ke-5) PASS — 2027-01-01 15:0x WIB / 08:0x UTC reviewer HOME-6

- PR #115 merged 482f3cd (isi 954ab2e), diff 9 file +301/−5 (runtime.js +15, tools.js +76, server.js +47, step-import.js +1/−1, tests +145); tests/step-import.test.js 5/5 (5,5 dtk); root npm test 256/256 (221,1 dtk); verify.sh 62/62 + web SELM Deterministic 1.42.0 + EVIDENCE_OK + VERIFY_OK (101,5 dtk).
- Probe independen: export house 102.243 B → import ok products 22/solids 42/faces 262/entities 2461/hash b5757e5ff265; CSV 43 baris header product_id,...; clear cleared:22 hash 4f53cda18c2b; invalid → ok:false not ISO-10303-21; HTTP POST 200/400, GET imports 200, GET csv 200 attachment selm-step-import.csv, DELETE 200; /api/state hanya ringkasan stepImports tanpa teks STEP mentah. Tanpa event audit BCF (sesuai spec). Tidak ada temuan; increment 3–5 belum. Audit §106.

## Unreleased — increment 2 STEP AP214 import lite: plumbing runtime/tool/API/CSV + wiring tes ke-5 (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing STEP import lite — `src/agent/runtime.js` (`stepImports()`, `setStepImports(products)`, `clearStepImports()` di `project.artifacts["step-import"]`); `src/agent/tools.js` (`selm.step.import` `{ text? | bytesBase64?, format?: summary|csv }` → impor + validasi + simpan artifact tanpa event audit BCF; `selm.step.imports` summary/csv; `selm.step.imports.clear`); `src/web/server.js` (`POST /api/step/import` 200/400, `GET /api/step/imports`, `DELETE /api/step/imports`, `GET /api/export/step-import.csv` attachment `selm-step-import.csv`, `/api/state` tanpa artifact mentah + ringkasan `stepImports`).
- `src/core/step-import.js`: `stepImportSummary` `ok:true` untuk array kosong tersimpan (hash `[]`); validasi list memakai `{...summary, truncated:false}`.
- Tes: `tests/step-import.test.js` tes ke-5 diperluas jadi wiring tool/API/runtime/HTTP probe 200/400 + `/api/state` + CSV; **5/5 pass** (3,6 dtk); root `npm test` **256/256 pass** (118,3 dtk). Docs `docs/step-import.md` status + §7 bukti increment 2, `docs/roadmap.md`.
- Jujur: belum ada UI `#m5-stepimport` (increment 3), hardening (increment 4), bump/rilis 1.43.0 (increment 5); import lite subset faceted B-rep tanpa NURBS/analitik/IGES/assembly/warna/material, unit mm wajib, tidak mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — run reviewer HOME-6 kelima: 0 PR merged baru, gate ulang main 866ae2e (npm test 256/256 + verify.sh 62/62 VERIFY_OK) — 2027-01-01 14:53 WIB / 07:53 UTC reviewer HOME-6

- Tidak ada PR merged baru sejak §104 (PR #114 757d75a); 0 PR terbuka; 0 issue terbuka; rilis latest v1.42.0-deterministic (60 aset). main == origin/main == 866ae2e, worktree bersih.
- Gate penuh: root npm test 256/256 pass (131,6 dtk); deterministic/scripts/verify.sh 62/62 pass, scripts syntax OK, web: SELM Deterministic 1.42.0, EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37, rust di-skip, VERIFY_OK; release-assets.mjs --check RELEASE_ASSETS_OK count=52. Tidak ada regresi.
- Catatan: scripts/verify.sh tidak ada di root (gate di deterministic/scripts/verify.sh); 12 proses node cli.js web --port sisa probe masih hidup (housekeeping, tidak di-kill). Audit §105.

## Unreleased — verifikasi PR #114 STEP import increment 1 (core + 5 tes, root 256/256) PASS — 2027-01-01 14:48 WIB / 07:48 UTC reviewer HOME-6

- PR #114 merged 757d75a (isi 6e7b598), diff 6 file +689/−5 (src/core/step-import.js 668 baris, tests/step-import.test.js 358 baris); 7 export sesuai spec tanpa node:crypto/Math.random/new Date; tests 5/5; probe round-trip house → products 22/solids 42/faces 262/vertices 336/entities 2461/bytesLength 102243/schema+unit cocok/hash b5757e5ff265, validate ok, bounds cocok, determinisme lintas proses identik, invalid ok false hash 000000000000; root 256/256 (174,3 dtk). Baris verifikasi ditambah di docs/step-import.md + audit §104. Tidak ada temuan.

## Unreleased — increment 1 STEP AP214 import lite: core `src/core/step-import.js` + 5 tes (target v1.43.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/step-import.js` baru — `STEP_IMPORT_DEFAULTS` beku (hashLen 12, maxBytes 2_000_000, maxEntities 20_000, maxProducts 500, maxSolids 500, maxFaces 5_000, stamp 1970-01-01T00:00:00), `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities` (HEADER/DATA/ENDSEC, entity `#N = TYPE(args);` satu/multi-baris, komentar `/* */`, string `''`, nested args/`#ref`, schema `AUTOMOTIVE_DESIGN`, unit wajib `.MILLI.`; error jelas untuk non-STEP/unit salah/unit hilang/entity rusak/duplikat/`maxEntities`), `importStep` (rekonstruksi `PRODUCT → ADVANCED_BREP_SHAPE_REPRESENTATION → FACETED_BREP → CLOSED_SHELL → ADVANCED_FACE → FACE_OUTER_BOUND → POLY_LOOP → CARTESIAN_POINT`; fallback `product_<n>`; batas `maxProducts`/`maxSolids`/`maxFaces` + `truncated`; hash 12 hex SHA-256 pure JS via `sha256Hex`/`stableStringify`), `stepImportSummary`, `stepImportToCSV` (header `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`), `validateStepImport`.
- Bukti round-trip: demo house `stepFromDesign` **102.243 B** hash `0116aa28b03d`, 2.461 entitas → import **22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas / 102.243 B**, `summary.hash` **`b5757e5ff265`**, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm; determinisme dua panggilan + proses segar; `validateStepImport` ok.
- Tes: `tests/step-import.test.js` **5/5 pass** (3,4 dtk); root `npm test` **256/256 pass** (104,9 dtk). Docs `docs/step-import.md` §7 bukti increment 1 + status.
- Jujur: baru core + tes; belum ada tool/API/runtime artifact (increment 2), UI `#m5-stepimport` (increment 3), hardening (increment 4), bump/rilis 1.43.0 (increment 5); import lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, hasil belum mengubah design graph/takeoff, bukan STEP AP214 penuh.

## Unreleased — verifikasi spec PR #113 STEP AP214 import lite faceted B-rep (target v1.43.0) PASS — 2027-01-01 14:35 WIB / 07:35 UTC reviewer HOME-6

- PR #113 merged 2468e34 (isi 3a23bcb), diff 5 file +117/−9 (docs/step-import.md 90 baris baru, COMPETITORS +9/−8, roadmap +2/−1, CHANGELOG). Baseline diukur ulang di main 2468e34: stepFromDesign house 102.243 B hash 0116aa28b03d 2.461 entitas, 22 PRODUCT, 42 FACETED_BREP/CLOSED_SHELL, 262 ADVANCED_FACE/PLANE/FACE_OUTER_BOUND/POLY_LOOP, 336 CARTESIAN_POINT, bounds [-75,-75,-150]–[10075,8075,2800], schema/unit/stamp cocok, stepSummary hash sama, validateStep ok. Editorial §3.3 dirapikan; baris verifikasi ditambah di docs/step-import.md + audit §102. Tidak ada temuan.

## Unreleased — verifikasi PR #113 spec STEP AP214 import lite (target v1.43.0) + gate main `2468e34` 251/251 + `VERIFY_OK` — 2027-01-01 14:4x WIB / 07:4x UTC reviewer HOME-6

- PR #113 `docs(step-import): spec STEP AP214 import lite faceted B-rep (target v1.43.0)` merged **2468e34** (isi 3a23bcb, 07:18:41Z); docs-only 5 file +117/−9 (`docs/step-import.md` 90 baris baru, COMPETITORS, roadmap, CHANGELOG root+deterministic). 0 PR terbuka, 0 issue terbuka.
- Spec diverifikasi: angka baseline/target cocok persis lewat probe independen — `stepFromDesign` demo house **102.243 B**, **2.461 entitas**, `PRODUCT` 22, `FACETED_BREP` 42, `CLOSED_SHELL` 42, `ADVANCED_FACE` 262, `FACE_OUTER_BOUND` 262, `POLY_LOOP` 262, `CARTESIAN_POINT` 336, `stepSummary` hash `0116aa28b03d`, bounds `[-75,10075]×[-75,8075]×[-150,2800]`. Rencana: `src/core/step-import.js` + `tests/step-import.test.js` 5/5 (root 251 → 256/256), tool/API/CSV/UI `#m5-stepimport`, 5 increment; batas jujur tegas (subset faceted B-rep, mm wajib, tanpa audit BCF, tidak mengubah design graph/takeoff).
- Gate di **2468e34**: root `npm test` **251/251 pass** (150,7 dtk); `deterministic/scripts/verify.sh` (catatan: `scripts/verify.sh` tidak ada di root) → `scripts syntax OK`, `web: SELM Deterministic 1.42.0`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**.
- Drift aset pendamping rilis: **51/52 cocok** (hanya `CHANGELOG.md` pasca sync — non-blocking); artefak rilis = biner Rust + docs/skrip (`bin/selm` shim 83 B), sumber JS tidak termasuk.
- Temuan minor non-blocking: (a) `docs/COMPETITORS.md` baris "Belum" SELM menyebut STEP import dua kali bertentangan (sisa "STEP import (export AP214 + 3MF ✅ 1.30.0)" di ujung bullet) — 1 frasa dihapus; (b) **14 proses** `node src/cli.js web --port NNNN` sisa probe run sebelumnya masih hidup (tertua ~35 jam) — usul housekeeping by PID. Tidak di-kill di run ini.
- docs/audit-2026-12.md §102. Tanpa perubahan kode produksi/bump versi.

## Unreleased — spec STEP AP214 import lite (faceted B-rep, target v1.43.0) — docs-only

- **Produk utama CAD/BIM lokal-first deterministik**: spec [`docs/step-import.md`](step-import.md) — melengkapi export STEP AP214 lite 1.30.0 (`src/core/step-3mf.js`) dengan **import STEP faceted B-rep** deterministik: `STEP_IMPORT_DEFAULTS` beku (hashLen 12, maxBytes 2_000_000, maxEntities 20_000, maxProducts 500, maxSolids 500, maxFaces 5_000, stamp 1970-01-01T00:00:00), `STEP_IMPORT_HONESTY_NOTES` 3 poin, `parseStepEntities` (HEADER/DATA/ENDSEC, entity `#N = TYPE(args);` satu/multi-baris, komentar `/* */`, string `''`, nested args/`#ref`, schema `AUTOMOTIVE_DESIGN`, unit wajib `.MILLI.`), `importStep` (rekonstruksi PRODUCT → ADVANCED_BREP_SHAPE_REPRESENTATION → FACETED_BREP → CLOSED_SHELL → ADVANCED_FACE → FACE_OUTER_BOUND → POLY_LOOP → CARTESIAN_POINT; fallback `product_<n>`; batas maxProducts/maxSolids/maxFaces + truncated; summary `{ ok, products, solids, faces, vertices, entities, bytesLength, schema, unit, truncated, hash }`; hash 12 hex SHA-256 pure JS), `stepImportSummary`, `stepImportToCSV` (header `product_id,product_name,solid_index,vertices,faces,bounds_min,bounds_max`), `validateStepImport`.
- Rencana plumbing: runtime `project.artifacts["step-import"]` + ringkasan `stepImports` di `/api/state`; tool `selm.step.import/imports/imports.clear`; API `POST /api/step/import` + `GET/DELETE /api/step/imports` + `GET /api/export/step-import.csv`; UI kartu Basis `#m5-stepimport` setelah `#m5-step3mf`; `tests/step-import.test.js` 5/5 (root 251 → 256/256).
- Angka acuan: demo house STEP export **102.243 B** hash `0116aa28b03d`, 2.461 entitas, 22 `PRODUCT`, 42 `FACETED_BREP`, 42 `CLOSED_SHELL`, 262 `ADVANCED_FACE`, 336 `CARTESIAN_POINT` → target import round-trip 22 produk / 42 solid / 262 face / 336 vertex / 2.461 entitas / 102.243 B, bounds `[-75,-75,-150]`–`[10075,8075,2800]` mm, hash import 12 hex diukur & dikunci di increment 1.
- Urutan 5 increment: (1) core + 5 tes, (2) plumbing tool/API/CSV + wiring tes ke-5, (3) UI `#m5-stepimport` + docs, (4) hardening round-trip + bukti §7, (5) bump 1.43.0 + docs rilis + rilis `v1.43.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (boleh dipecah 5a/5b).
- Docs sinkron: `docs/COMPETITORS.md` (gap STEP import Rhino/FreeCAD/DraftSight + baris §3 tabel), `docs/roadmap.md` (Berikutnya + Fase 6), CHANGELOG root + deterministic. Jujur: spec docs-only, belum ada kode/tes/rilis; import lite subset faceted B-rep tanpa NURBS/B-rep analitik/IGES/assembly transform/warna/layer AP214/material/PSet, unit mm wajib, hasil disimpan artifact lokal (tidak mengubah design graph/takeoff), bukan STEP AP214 penuh.

## Unreleased — verifikasi PR #112 fix minor BCF import (normalisasi summary.version + HTTP POST audit) PASS — 2027-01-01 14:15 WIB / 07:15 UTC reviewer HOME-6

- PR #112 merged 4159d62 (isi 521396f), diff 8 file +83/−8; normalizeBcfVersion (VersionId/DetailedVersion/strip/cap 32) → summary.version "2.1"; POST /api/bcf/import menyertakan audit/auditAppended/auditSkipped (probe 1 topik+1 komentar: audit events 2 hash f020efc64f05 chainOk true, appended 2); bcf-import + review-audit tests 10/10; root 251/251 (98,9 dtk). Menutup catatan minor §89 dan §93. docs/audit-2026-12.md §101. Tidak ada temuan.

## Unreleased — perbaikan minor impor BCF: HTTP `POST /api/bcf/import` menyertakan `audit`/`auditAppended`/`auditSkipped` + normalisasi `summary.version` (`normalizeBcfVersion`, maks 32 char)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/bcf-import.js` mengekspor `BCF_VERSION_MAX_LEN = 32` + `normalizeBcfVersion(raw)` (ambil `<Version VersionId="...">` → `<DetailedVersion>` → teks XML di-strip tag → token pertama teks polos, maks 32 char); `importBcf` memakai normalisasi sehingga `summary.version` tidak lagi berisi teks mentah `bcf.version` (mis. XML 111+ char); `validateBcfImport` menolak `summary.version` bukan string non-kosong ≤32 char atau mengandung `<`/`>`/newline (`summary version invalid`).
- `src/web/server.js`: response 200 `POST /api/bcf/import` kini `{ ok:true, summary, topics, validation, audit, auditAppended, auditSkipped }` — sama dengan response tool `selm.bcf.import`.
- Tes: `tests/bcf-import.test.js` diperluas (normalisasi teks/XML/panjang 32/kosong; zip `bcf.version` XML → `summary.version "2.1"`; validasi version invalid; HTTP `auditAppended 31`, `auditSkipped 0`, `audit.events 31`, `audit.chainOk true`); `tests/review-audit.test.js` menambah assert HTTP audit (`auditAppended` 31/3/2, `auditSkipped` 1, `audit.events` 32/35/1000); `node --test tests/bcf-import.test.js tests/review-audit.test.js` **10/10 pass** (11,0 dtk); root tetap **251/251** (tidak dijalankan ulang penuh di increment ini). Spec `docs/bcf-import-audit.md` §3 + §7 bukti increment 6; README sinkron. Tanpa bump versi/rilis (v1.42.0-deterministic tetap 60 aset; aset pendamping disinkronkan setelah merge).

## Unreleased — verifikasi PR #111 fix gate verify.sh (spawn server web port bebas + assert edition == versi package.json + cleanup PID) PASS — 2027-01-01 13:58 WIB / 06:58 UTC reviewer HOME-6

- PR #111 merged aef9724 (isi 5b6aefa), diff 3 file +58/−3 (deterministic/scripts/verify.sh +48/−3, CHANGELOG); menutup temuan §95. Dijalankan env -u SELM_WEB_PORT bash deterministic/scripts/verify.sh di main aef9724 tanpa server disiapkan → deterministic 62/62 pass, web: SELM Deterministic 1.42.0 (assert == package.json), EVIDENCE_OK version=1.42.0, VERIFY_OK, tidak ada proses web --port 0 tersisa. docs/audit-2026-12.md §100. Tidak ada temuan.

## Unreleased — gate `verify.sh` mandiri: spawn server web sendiri di port bebas + assert edition == versi package.json + cleanup PID (temuan reviewer HOME-6)

- `deterministic/scripts/verify.sh` tidak lagi mengandalkan server web yang sudah hidup di `SELM_WEB_PORT` (default 4581); gate sekarang membaca versi dari `package.json`, menjalankan `node src/cli.js web --port "${SELM_WEB_PORT:-0}" --empty` sebagai proses anak, menunggu baris `SELM web UI: http://127.0.0.1:<port>` + polling `/api/state`, lalu meng-assert `edition == "SELM Deterministic <versi package.json>"` (bukan sekadar prefix) dan mematikan server by PID via trap `EXIT`/cleanup (port default 0 = port bebas ephemeral; `SELM_WEB_PORT` tetap dihormati bila diset eksplisit).
- Verifikasi: `bash deterministic/scripts/verify.sh` → deterministic **62/62 pass** (77,2 dtk), `scripts syntax OK`, `web: SELM Deterministic 1.42.0`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, native rust di-skip (binary belum dibangun), **`VERIFY_OK`** (118,1 dtk); tidak ada proses server sisa dari gate. Tidak ada perubahan kode produksi; v1.42.0-deterministic tetap 60 aset (aset pendamping `verify.sh` disinkronkan setelah merge).

## Unreleased — verifikasi PR #110 fix issue #98: generateSheets deterministik lintas hari + README 10 lembar PASS — 2027-01-01 13:45 WIB / 06:45 UTC reviewer HOME-6

- PR #110 merged e7e359c (isi 1cc3ea2), diff 7 file +52/−6; SHEET_DATE_DEFAULT 1970-01-01 + opts.date tanpa new Date(); probe stub Date 2027-01-01 vs 2027-01-02 → 10 lembar, HTML identik sha256 8dbf0e81a8c3 (162.365 B), semua 10 SVG identik (svg0 f082f39dfd14 7.170 B), opts.date mengubah tanggal; takeoff+dsl+pdf-js 15/15; root 251/251 (187,3 dtk); README 10 lembar; issue #98 CLOSED. Ditambah baris verifikasi di docs/sheet-review.md + audit §99. Catatan: fix di main pasca v1.42.0 — rilis berikutnya wajib memuat fix ini.

## Unreleased — perbaikan issue #98: `generateSheets` deterministik lintas hari (`SHEET_DATE_DEFAULT` 1970-01-01 + `opts.date`) + README 10 lembar

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/sheets.js` tidak lagi memanggil `new Date()`; mengekspor `SHEET_DATE_DEFAULT = "1970-01-01"` dan `generateSheets(design, schedule, takeoff = null, opts = {})` memakai `opts.date` (string non-kosong) atau default konstan tersebut di title block `SELM deterministic · no-slop · <date>` — output SVG/HTML byte-deterministik lintas hari dan lintas proses; endpoint `GET /api/export/sheets.html` + `GET /api/export/sheet-<id>.svg` + tool `selm.sheets.generate` ikut deterministik.
- `README.md` Construction Sheets dikoreksi 6 → **10 lembar** (A-001, A-101, A-102, A-103, A-201, A-202, A-301, A-302, A-401, A-402) + catatan tanggal konstan/override; `docs/sheet-review.md` catatan determinisme.
- `tests/takeoff.test.js` tes ke-3 diperluas: regresi 10 lembar, default `SHEET_DATE_DEFAULT` muncul di tiap SVG, stub `Date` dua hari berbeda (2027-01-01 vs 2027-01-02) → HTML/SVG identik (sha256 sama), override `opts.date` mengubah tanggal secara deterministik; root tetap **251/251** (tidak ada tes lama dilemahkan/dihapus). Angka acuan demo house: 10 lembar, HTML 168.555 B sha256 `2e1e2a5bfa7146ee6ab278b9286c85df620401371d44957a3e94594f6c0ad421`, SVG A-101 sha256 `9470c25cf0f6d00a38af16d11dd0f795d59e2d05cfc6f5e649c5d06622e5433d`, identik lintas dua panggilan; override `{date:"2027-01-02"}` → HTML sha256 `912392300c7de64274846d4aa9c6bace9af6aecc51c000d8203ab190c6af39b8`. Belum bump versi/rilis (v1.42.0-deterministic tetap 60 aset; perbaikan menyusul rilis berikutnya).

## Unreleased — verifikasi PR #109 docs bukti rilis v1.42.0-deterministic + sinkron final PASS — 2027-01-01 13:25 WIB / 06:25 UTC reviewer HOME-6

- PR #109 merged e664ce2 (isi b61f2bb + 19f0d48), diff 15 file +58/−25; release-assets --check RELEASE_ASSETS_OK count=52; verify-evidence EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37; launcher 8/8 (23,4 dtk); 60 aset, 52/52 digest pendamping == main e664ce2 (notes 11.367 B sha256 f49bb60dfef2), body 11.368 B == notes + newline, sync 53098852411 success head e664ce2, manifest releasedAt 2027-01-01T06:00:29Z. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit §98. Tidak ada temuan.

## Unreleased — pelengkap audit rilis v1.42.0-deterministic: smoke GUI aset SMOKE_GUI_OK + 52/52 digest pendamping == tag cd01dbd — 2027-01-01 13:10 WIB / 06:10 UTC reviewer HOME-6

- Aset selm-gui diunduh: sha256sum -c OK (871f6e357c4c), smoke GUI xvfb SMOKE_GUI_OK alive_at_8s=yes window=SELM Deterministic clean_exit rc=0 screenshot 347.557 B; digest 52/52 pendamping cocok dengan tag cd01dbd (51/52 vs main 9f6d866, drift CHANGELOG.md non-blocking); body 9.814 B == release-notes 9.813 B + newline (sha256 c7300e3fddd6). docs/audit-2026-12.md §97.

## Unreleased — audit arsip rilis `v1.42.0-deterministic` PASS (60 aset, 4/4 `.sha256`, smoke isi arsip) — 2027-01-01 13:0x WIB reviewer HOME-6

- **Rilis**: `v1.42.0-deterministic` (2027-01-01T05:57:11Z, target merge `cd01dbd`) **60 aset** (8 inti + 52 pendamping), workflow `53097758923` success, sync pendamping `53097455608` success.
- **4/4 `.sha256` lolos** (unduh + `sha256sum` lokal): tar.gz 7.473.817 B `39e5b6ca…`, zip 7.085.076 B `2fde8f67…`, selm-rs 5.616.736 B `f101f27f…`, selm-gui 10.685.736 B `871f6e35…`. Tar 11 entri `selm-rs 1.42.0`, glibc maks `GLIBC_2.35`; zip 9 entri tanpa `VCRUNTIME140`; notes aset identik `docs/release-notes/v1.42.0.md` (9.757 B), body 9.758 B == notes + newline; pendamping `verify.sh` sha256 `400003656d0d` == main.
- Tidak ada temuan; rincian `docs/audit-2026-12.md` §96.

## Unreleased — run reviewer HOME-6: verifikasi PR #108 (bump 1.42.0 + docs rilis, increment 5a) di main `cd01dbd` PASS + temuan gate `verify.sh` (server basi `:4581`) — 2027-01-01 13:0x WIB

- **PR merged baru**: **#108** `chore(release): bump 1.42.0 + docs rilis impor BCF/komentar lite + audit trail review (increment 5a)` (isi `36990c0`, merge `cd01dbd`, 2027-01-01T05:57:11Z). 0 PR terbuka; issue terbuka = **#98**.
- **Verifikasi di worktree bersih @ `cd01dbd`**: root `npm test` **251/251 pass, 0 fail** (132,3 dtk); `deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`** (native rust di-skip); `node deterministic/src/cli.js --version` `SELM Deterministic 1.42.0`; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; manifest `latest 1.42.0` + entri `1.42.0`; probe web port segar **5311** → `edition SELM Deterministic 1.42.0`. Tidak ada regresi.
- **Temuan baru (non-blocking, gate)**: `deterministic/scripts/verify.sh:22` hanya `curl :4581` + assert prefix `SELM Deterministic` tanpa cek versi/proses — run ini dilayani proses basi `node src/cli.js web --port 4581` (pid 410678, `edition 1.33.0`). Usul: spawn server sendiri/port bebas atau assert `edition` == versi `package.json`, dan bersihkan proses web sisa. Dicek silang dengan probe `:5311` (1.42.0).
- **Minor lama masih terbuka (§89/§93)**: response HTTP `POST /api/bcf/import` belum menyertakan `audit` ringkasan; `importBcf` → `summary.version` masih isi mentah `bcf.version`.
- **Rilis 5b in-flight (bukan temuan)**: `v1.42.0-deterministic` dibuat 05:57:11Z, aset masih diunggah (8 per 06:05Z), workflow `53097758923` `queued`; target 60 aset + 4/4 `.sha256` + smoke GUI diverifikasi run 5b.
- Rincian: `docs/audit-2026-12.md` §95. Docs-only, tanpa perubahan kode produksi dan tanpa bump versi.
## 1.42.0 — RILIS v1.42.0-deterministic: impor BCF/komentar lite + audit trail review lokal (60 aset + 4/4 .sha256 + smoke GUI arsip) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: rilis **`v1.42.0-deterministic`** terbit — tag/commit `cd01dbd`, published **2027-01-01T06:00:29Z**, workflow `53097758923` success (job `ubuntu-22.04 archive` 2m21s, `windows-latest archive` 4m7s, `Companion assets (52 files)` 13s).
- **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos**: tar.gz **7.473.817 B** `39e5b6ca06e190762292b8d4939add274e35668d99613ca450909578554ffd47`, zip **7.085.076 B** `2fde8f67e844860943e2b64cb2452c2d41b25a34095b396b74d7d282e6b595ad`, `selm-rs` **5.616.736 B** `f101f27f07e48c2509b97ae37d173ec1e0856c5cfac287c3bf0fdf815699c61f`, `selm-gui` **10.685.736 B** `871f6e357c4c4980ac999adf31e85b3b998a52b2b692da24e7d99da984192de6`.
- **Arsip:** tar 11 entri, `selm-rs --version` + `bin/selm --version` = `selm-rs 1.42.0`, glibc maks `GLIBC_2.35`; zip 9 entri, `unzip -tq` OK, 0 `VCRUNTIME140` di strings exe (CRT statis). **Smoke GUI arsip (xvfb):** `SMOKE_GUI_OK` window `SELM Deterministic`, alive ≥8 dtk, clean exit `rc=0`, screenshot 347.518 B.
- **Fitur 1.42.0** (increment 1–4): `src/core/bcf-import.js` (impor BCF 2.1 lite zip store-only: `readZipStore` EOCD+CRC32, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf` summary + hash 12 hex, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`) + `src/core/review-audit.js` (`normalizeAuditEvents`, `appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`); tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + CSV + `/api/review/audit` + CSV, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF; `tests/bcf-import.test.js` 5/5 + `tests/review-audit.test.js` 5/5 (root **251/251**; deterministic 62/62 + cargo 17/17 + `verify.sh` `VERIFY_OK` reviewer main `d00c684`).
- **Bump 1.42.0 + docs**: bump seragam package/Cargo.toml/Cargo.lock 6 crate `selm-*`/CLI/MCP/web/recovery/GUI/scripts/rust-validation/tests/launcher-docs; `launcher/manifest.json` latest 1.42.0 + entry baru `releasedAt` `2027-01-01T06:00:29Z`; `docs/release-notes/v1.42.0.md` status released + Bukti rilis; docs sinkron README, deterministic README, loop-notes, portfolio, rust-app, replacement-matrix, roadmap (root+deterministic), reference-parity, replace-all-matrix, COMPETITORS (P2 Dalux -> ✅ 1.42.0), spec `docs/bcf-import-audit.md` status + §6 checklist + §7 bukti 5a/5b; verifikasi bump `tests/launcher.test.js` 8/8, `cd deterministic && node --test tests/deterministic.test.js` 20/20, `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`, `RELEASE_ASSETS_OK count=52`, CLI `SELM Deterministic 1.42.0`.
- **Sinkron:** workflow `sync-release-assets.yml` (`tag=v1.42.0-deterministic`, `ref=main`, `update_body=true`) — 52/52 pendamping digest == main final 0 mismatch, body exact == `docs/release-notes/v1.42.0.md`; rilis lama v1.41.0/v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset dengan `CHANGELOG.md` (751.474 B `20a4baab7d20…`) disinkronkan manual.
- Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; root `npm test` 251/251 dan cargo 17/17 tidak dijalankan ulang lokal di 5a/5b.

## 1.42.0 — impor BCF/komentar lite + audit trail review lokal + bump versi 1.42.0 (increment 5a, target rilis v1.42.0-deterministic) — 2027-01-01

- **Produk utama CAD/BIM lokal-first deterministik**: bump versi seragam 1.41.0 → 1.42.0 di `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` (6 crate `selm-*`), CLI/MCP/web/recovery/GUI, `launcher/manifest.json` (latest 1.42.0 + entry baru `selm-1.42.0-*`), `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`.
- `docs/release-notes/v1.42.0.md` (status release candidate): fitur impor BCF/komentar lite (`src/core/bcf-import.js`: `readZipStore` store-only + CRC32/EOCD, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf`, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`) + audit trail review lokal (`src/core/review-audit.js`: `normalizeAuditEvents`, `appendAuditEvent` hash chain 12 hex, `auditSummary`, `auditToCSV`, `validateReviewAudit`), tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + CSV + `/api/review/audit` + CSV, kartu Basis `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF; angka acuan demo house impor BCF 31 topik / 31 viewpoint / 63 entri / 53.654 B hash `1a971467aec3` CSV 3.053 B 32 baris sha256 `3382560a2773`; audit 33 event hash `deabfd2cb994` CSV 4.091 B 34 baris sha256 `932cc7f9f36c`; root 251/251 (increment 4).
- Docs sinkron: `README.md`, `deterministic/README.md`, `deterministic/docs/{loop-notes,portfolio,rust-app,replacement-matrix,roadmap}.md`, `docs/roadmap.md`, `docs/reference-parity.md`, `docs/replace-all-matrix.md`, `docs/COMPETITORS.md` (P2 Dalux → ✅ 1.42.0), spec `docs/bcf-import-audit.md` status + §7 increment 5a, CHANGELOG root + deterministic.
- Verifikasi bump: `tests/launcher.test.js` 8/8; `deterministic/tests/deterministic.test.js` 20/20; `verify-evidence.py` `EVIDENCE_OK version=1.42.0 renders=10 gui=22 dwg=31/37`; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52` (allowlist menunjuk `release-notes-v1.42.0.md`); `node deterministic/src/cli.js --version` = `SELM Deterministic 1.42.0`; `git diff --check` bersih. Root `npm test` 251/251 dan cargo 17/17 tidak dijalankan ulang lokal di bump (tidak ada perubahan logika selain string versi/docs); verifikasi reviewer HOME-6 menyusul.
- Tidak ada tag/rilis dibuat di 5a; rilis `v1.42.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip `SMOKE_GUI_OK` + sync body/pendamping dijadwalkan increment 5b. Jujur: impor BCF lite store-only tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.

## Unreleased — audit konsistensi docs/roadmap.md v1.42.0-dev (BCF import + audit trail increment 1–4) — 2027-01-01 12:53 WIB / 05:53 UTC reviewer HOME-6

- docs/roadmap.md: section 1.42.0-dev diperbarui (increment 1–2 impor BCF + increment 3–4 audit trail selesai root 251/251, sisa increment 5 bump/rilis v1.42.0 + catatan minor non-blocking), Berikutnya diperbarui (increment 5 + perbaikan issue #98), item Fase 6 impor BCF/audit trail ditambah; docs/audit-2026-12.md §94.

## Unreleased — run reviewer HOME-6 kedua di main `d00c684`: `verify.sh` PASS untuk PR #107 + catatan minor response HTTP `/api/bcf/import` — 2027-01-01 05:4x UTC

- PR #107 (merge `31360ff`, isi `3803e3e`) sudah diverifikasi §92 (root `npm test` 251/251). Run ini menambah suite penuh: root `npm test` **251/251 pass** (140,0 dtk) + `SELM_WEB_PORT=5198 bash deterministic/scripts/verify.sh` deterministic **62/62 pass**, `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**.
- Probe independen: 2 event hook review (hash `d7f32cf6fd5a`), CSV 197 B header `seq,id,kind,target,author,note,hash_prev,hash`, impor BCF 1 topik 1 komentar → 2 event `bcf-import` (total 4 event hash `5489477b65e5`), `/api/state` hanya `reviewAudit` ringkasan, `DELETE` → genesis; `selm.review.audit` + `.clear` ok; identik lintas dua proses node.
- Catatan minor baru (non-blocking): response HTTP `POST /api/bcf/import` belum menyertakan `audit`/`auditAppended`/`auditSkipped` (hanya response tool). Temuan lama §89 (`summary.version` = isi mentah `bcf.version`, 111 karakter) masih terbuka. Audit addendum §93.

## Unreleased — verifikasi PR #107 review-audit increment 4 (plumbing audit trail review lokal) PASS — 2027-01-01 12:38 WIB / 05:38 UTC reviewer HOME-6

- PR #107 merged 31360ff (isi 3803e3e), diff 9 file +422/−3; 7 marker UI #m5-reviewaudit + loadReviewAuditCard; tests review-audit + sheet-review 9/9 (11,3 dtk); root npm test 251/251 pass (145,4 dtk); probe API: hook review status/note → hash 5289bbd31d63 → 81f9d79e8fab persis spec, no-change 0 event, invalid 400 tanpa event, reset tidak menghapus audit, impor BCF 43 topik → 43 event hash 9ed8de4f2c44, CSV 5.476 B sha256 9f77b0c714db, DELETE cleared, /api/state hanya ringkasan. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan.

## Unreleased — plumbing audit trail review lokal: hook review/BCF + tool/API/UI `#m5-reviewaudit` + wiring tes (increment 4, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing audit trail — runtime `reviewAuditEvents()/setReviewAuditEvents()/clearReviewAudit()/appendReviewAudit()/appendReviewAuditMany()` (berhenti di `maxEvents` 1000, sisa `skipped`); hook `POST /api/sheets/review` append `sheet-status` saat status berubah dan `sheet-note` saat note berubah (tanpa perubahan/invalid/reset → tidak ada event; `project.sheetReview` tetap); hook `selm.bcf.import`/`POST /api/bcf/import` append event `bcf-import` per topik (note judul) + per komentar (note `guid: teks`), maks 1 per topik + 1 per komentar, dibatasi `maxEvents` (response tool `audit`, `auditAppended`, `auditSkipped`); tool `selm.review.audit` `{ format?: summary|csv }` + `selm.review.audit.clear`; API `GET /api/review/audit` (200 `{ ok, summary, events, validation }`), `GET /api/export/review-audit.csv` (`selm-review-audit.csv`), `DELETE /api/review/audit` (200 `{ ok:true, cleared, summary }`); `/api/state` hanya `reviewAudit` ringkasan tanpa event mentah/`hashPrev`; UI kartu `#m5-reviewaudit` di tab Basis setelah `#m5-bcfimport` (`#reviewaudit-summary`, `#reviewaudit-list`, `#btn-reviewaudit-refresh`, `#link-reviewaudit-csv`, `#reviewaudit-honesty` 3 catatan jujur, `#reviewaudit-meta`, `loadReviewAuditCard`).
- `tests/review-audit.test.js` tetap 5 tes; tes ke-5 diperluas wiring hook review/BCF + tool/API/UI + batas `maxEvents` + HTTP probe → **5/5 pass** (dengan `tests/sheet-review.test.js` 9/9 pass; `tests/bcf-import.test.js` 5/5 pass); root `npm test` **251/251 pass** (150,8 dtk; tidak ada tes lama diubah). Angka acuan demo house: 2 event sheet (`5289bbd31d63`, `81f9d79e8fab`) + impor BCF 31 topik = 33 event, summary hash `deabfd2cb994` (sheet-status 1, sheet-note 1, bcf-import 31), CSV 4.091 B 34 baris sha256 12 hex `932cc7f9f36c`, validate ok. Bukti di `docs/bcf-import-audit.md` §7 increment 4. Jujur: UI diverifikasi lewat wiring file + runtime/HTTP probe, bukan e2e browser headless; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi PR #106 review-audit increment 3 (core audit trail review lokal) PASS — 2027-01-01 19:4x WIB reviewer HOME-6

- PR #106 merged 1841578 (isi 31b1f7d), diff 5 file +520/−1; src/core/review-audit.js 199 baris 8 export tanpa node:crypto/Math.random/new Date; tests/review-audit.test.js 5/5 (1,2 dtk); demo 5 event persis (hash rantai 5289bbd31d63 → 5d2cbbf28bf1 → b3fb5ca78338 → 7da6429d5485 → 6bca09005504, summary 6bca09005504 chainOk true, CSV 473 B / 6 baris sha256 9be2177055e6, validate ok); root npm test 251/251 pass (97,9 dtk). Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan.

## Unreleased — audit trail review lokal: core `src/core/review-audit.js` + 5 tes (increment 3, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/review-audit.js` — `REVIEW_AUDIT_DEFAULTS` beku `{ hashLen: 12, maxEvents: 1000, stamp: "1970-01-01T00:00:00", author: "selm@local", genesis: "000000000000" }`, `REVIEW_AUDIT_KINDS` 5 kind, `REVIEW_AUDIT_HONESTY_NOTES` 3 poin, `normalizeAuditEvents` (urut seq, default author/stamp/note, id kanonik, hash chain dihitung ulang; invalid/duplikat → throw), `appendAuditEvent` (salinan array + event `{ seq, id, kind, target, author, note, stamp, hashPrev, hash }`, hash 12 hex SHA-256 pure JS, tanpa mutasi, maxEvents), `auditSummary` (`{ ok, events, kinds, firstSeq, lastSeq, hash, chainOk }`, kosong → genesis `000000000000`), `auditToCSV` (header `seq,id,kind,target,author,note,hash_prev,hash`, urut seq, quoting aman), `validateReviewAudit` (seq 1..n, id, kind, target/author/stamp, hashPrev, hash recompute, stamp konsisten, maxEvents).
- `tests/review-audit.test.js` **5/5 pass** (1,5 dtk) → root **251/251 pass** (128,4 dtk; sebelumnya 246/246; tidak ada tes lama diubah). Angka acuan demo 5 event: hash rantai `5289bbd31d63 → 5d2cbbf28bf1 → b3fb5ca78338 → 7da6429d5485 → 6bca09005504`, summary hash `6bca09005504`, CSV 473 B 6 baris sha256 12 hex `9be2177055e6`, kosong hash `000000000000`. Bukti di `docs/bcf-import-audit.md` §7 increment 3. Jujur: audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital, tanpa timestamp jam dinding/identitas pengguna nyata (stempel konstan + seq, author string); plumbing hook review/BCF + tool/API/UI `#m5-reviewaudit` menyusul increment 4; rilis `v1.41.0-deterministic` tetap 60 aset.
## Unreleased — verifikasi PR #105 BCF import increment 2 (plumbing tool/API/UI #m5-bcfimport) PASS — 2027-01-01 19:1x WIB reviewer HOME-6

- PR #105 merged b16a891 (isi 1deefdb), diff 9 file +379/−4; tests/bcf-import.test.js 5/5; root npm test 246/246 pass (136,3 dtk); 9 marker UI ada; probe server root: POST valid 200 (43 topik/43 viewpoint/87 entri 74.405 B hash 14372fbe0866), POST invalid 400, GET imports 200 19.619 B, CSV 200 4.227 B, DELETE cleared 43, /api/state tanpa artifact bcf-import + bcfImports ringkasan. Temuan minor summary.version tercatat run paralel §89 non-blocking. Ditambah baris verifikasi di docs/bcf-import-audit.md + audit. Tidak ada temuan baru.

## Unreleased — re-verifikasi PR #104 di main `4f72310`: suite penuh `verify.sh` PASS + temuan minor `summary.version` — 2027-01-01 18:5x WIB reviewer HOME-6

- Run kedua HOME-6 di atas §88: main `4f72310` (HEAD == origin/main), root `npm test` **246/246 pass** dan `SELM_WEB_PORT=5196 bash deterministic/scripts/verify.sh` deterministic **62/62 pass** + `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37` + **`VERIFY_OK`**.
- Probe independen (zip store-only buatan sendiri) → topik urut guid, `viewpoints 1` dengan `present:false` untuk .bcfv hilang, hash `ba05f4c0750a`, `validateBcfImport` ok, CSV 719 B, identik lintas dua proses node; edge non-zip/tanpa `bcf.version`/`<Topic>` tanpa `Guid` → `ok:false` + `issues`.
- Temuan minor non-blocking: `summary.version` mencatat isi mentah `bcf.version` (berkas BCF nyata → XML 94 karakter) alih-alih `VersionId`; validasi `must be 2.1` hanya di `bcf.js`. Issue #98 masih terbuka. Audit addendum §89.

## Unreleased — verifikasi PR #104 BCF import increment 1 (core bcf-import.js + 5 tes) PASS — 2027-01-01 18:4x WIB reviewer HOME-6

- PR #104 merged bc6c3b5 (isi 45ea03b): src/core/bcf-import.js 403 baris 9 export tanpa node:crypto/Math.random/new Date, tests/bcf-import.test.js 5/5 (13,1 dtk), invalid probe cocok spec, root npm test 246/246 pass (132,6 dtk). Status spec dikoreksi ke increment 1 implemented + baris verifikasi reviewer. Ditambah audit addendum; tidak ada temuan.

## Unreleased — verifikasi determinisme geometri kernel/export IFC/GLB/OBJ/STL lintas proses PASS — 2027-01-01 18:0x WIB reviewer HOME-6

- Probe main c80b187: compileDSL(examples/house-2br.selm) di dua proses terpisah → 81 solids, 35 meshes, 667 v/525 f/1008 tris, hash 371d8fe095cf; GLB 53.384 B 521bfb8ed16a, OBJ 21.028 B 3b5afec29169, STL ASCII 127.216 B 9855a4a191a5, STL biner 50.484 B 103955632468, IFC 100.838 B 3da3ed433d6f, validateModelExport ok dcd8816889c9; identik lintas proses; tests/model-export.test.js 6/6. Ditambah audit addendum; tidak ada temuan.

## Unreleased — plumbing impor BCF/komentar lite: tool/API/UI `#m5-bcfimport` + wiring tes (increment 2, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: plumbing impor BCF — tool `selm.bcf.import` `{ bytesBase64, format?: "summary"|"csv", maxTopics?, maxComments? }` (decode base64 → `importBcf` → `validateBcfImport` → simpan `project.artifacts["bcf-import"]`; return `{ ok, format, summary, topics, validation, defaults, honestyNotes, csv? }`; format salah/`bytesBase64` kosong/input invalid → `{ ok:false, error, issues?, summary? }` tanpa menimpa artifact), `selm.bcf.imports` `{ format?: "summary"|"csv" }`, `selm.bcf.imports.clear`; runtime `bcfImports()`/`setBcfImports(topics)`/`clearBcfImports()`; API `POST /api/bcf/import` (limit 8 MB; 200 `{ ok:true, summary, topics, validation }`, invalid → 400), `GET /api/bcf/imports` (200 `{ ok, summary, topics, validation }`), `DELETE /api/bcf/imports` (200 `{ ok:true, cleared, summary }`), `GET /api/export/bcf-import.csv` (`text/csv; charset=utf-8`, attachment `selm-bcf-import.csv`); `/api/state` menghapus artifact `bcf-import` dan hanya mengirim `bcfImports` ringkasan (tanpa `sourceFile`/payload mentah); UI kartu `#m5-bcfimport` di tab Basis setelah `#m5-bcf` (`#bcfimport-file` `.bcf`, `#btn-bcf-import`, `#btn-bcf-import-clear`, `#bcfimport-summary`, `#bcfimport-list`, `#link-bcfimport-csv`, `#bcfimport-honesty` 3 catatan jujur, `#bcfimport-meta`, fungsi `loadBcfImportCard`/`importBcfFile`/`clearBcfImports`).
- `tests/bcf-import.test.js` tetap 5 tes; tes ke-5 diperluas wiring marker UI + app.js + runtime tool + HTTP probe `POST/GET/DELETE /api/bcf/import(s)` 200/400 + CSV 32 baris exact + `/api/state` tanpa payload mentah + route `/core/bcf-import.js` → **5/5 pass** (17,4 dtk); root `npm test` **246/246 pass** (123,1 dtk; tidak ada tes lama diubah). Bukti di `docs/bcf-import-audit.md` §7 increment 2. Jujur: UI diverifikasi lewat wiring file + runtime/HTTP probe, bukan e2e browser headless; hanya zip store-only `markup.bcf`/`viewpoint.bcfv` teks tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC, komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; audit trail menyusul increment 3–4; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — impor BCF/komentar lite: core `src/core/bcf-import.js` + 5 tes (increment 1, target v1.42.0)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/bcf-import.js` — `BCF_IMPORT_DEFAULTS` beku `{ hashLen: 12, maxTopics: 200, maxComments: 500, maxBytes: 5_000_000, maxEntries: 1000, stamp: "1970-01-01T00:00:00" }`, `BCF_IMPORT_HONESTY_NOTES` 3 poin, `readZipStore` (zip store-only method 0: verifikasi EOCD + CRC32 + ukuran tiap entri, tolak non-zip/terkompresi/rusak/`maxBytes`/`maxEntries`), `decodeXmlEntities` (`&amp; &lt; &gt; &quot; &apos;` + `&#NN;`/`&#xHH;`), `parseBcfMarkup` (atribut `<Topic Guid TopicType TopicStatus>`, `<Title>`, `<Description>`, `<Priority>`, `<CreationAuthor>`, `<CreationDate>`, `<Comments><Comment Guid><Date><Author><Comment>`, `<Viewpoints Guid><Viewpoint>file`), `importBcf` (`bcf.version` wajib + versi dicatat, topik urut `guid`, `viewpoint.present` dari `<guid>/viewpoint.bcfv`, batas `maxTopics`/`maxComments` + `truncated`, summary `{ ok, topics, comments, viewpoints, entries, bytesLength, version, truncated, hash }`, hash 12 hex SHA-256 pure JS dari `stableStringify(topics)`, input invalid → `ok:false` + `issues` tanpa throw), `bcfImportSummary`, `bcfImportToCSV` (header `topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint`, satu baris per komentar + topik tanpa komentar, quoting aman), `validateBcfImport` (guid unik, comment guid unik per topik, hash 12 hex cocok, teks ter-decode tanpa `&amp;`/tag mentah, batas `maxTopics`/`maxComments`).
- `tests/bcf-import.test.js` **5/5 pass** (defaults/zip store-only, round-trip `bcfFromDesign` demo house 31 topik + determinisme lintas proses, komentar/entity + `maxComments` truncated, CSV + summary, edge invalid + validate) → root **246/246** (sebelumnya 241/241). Angka acuan demo house: summary hash `1a971467aec3`, 31 topik / 31 viewpoint / 63 entri / 53.654 B, CSV 3.053 B 32 baris sha256 12 hex `3382560a2773`; invalid `not a zip` → `ok:false` hash `000000000000` issues `not a zip: archive too short`. Bukti di `docs/bcf-import-audit.md` §7. Jujur: hanya zip store-only `markup.bcf`/`viewpoint.bcfv` teks (tanpa snapshot PNG/bitmap/DocumentReference/federasi IFC), komentar datar tanpa threading/status workflow BCF penuh, bukan BCF API server/cloud sync dan tidak menulis balik `.bcf`; plumbing tool/API/UI + audit trail menyusul increment 2–4; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — spec gap P2 impor BCF/komentar lite + audit trail review lokal (docs-only, target v1.42.0)

- `docs/bcf-import-audit.md` — spec siap implementasi (builder HOME-5, 2027-01-01): `src/core/bcf-import.js` (impor BCF 2.1 lite zip store-only: `BCF_IMPORT_DEFAULTS`, `BCF_IMPORT_HONESTY_NOTES` 3 poin, `readZipStore`, `decodeXmlEntities`, `parseBcfMarkup`, `importBcf`, `bcfImportSummary`, `bcfImportToCSV`, `validateBcfImport`; komentar datar + viewpoint) + `src/core/review-audit.js` (audit trail review lokal deterministik: `REVIEW_AUDIT_DEFAULTS`, `REVIEW_AUDIT_HONESTY_NOTES` 3 poin, `normalizeAuditEvents`, `appendAuditEvent`, `auditSummary`, `auditToCSV`, `validateReviewAudit`; hash chain 12 hex SHA-256 pure JS, stempel konstan + `seq`) + rencana plumbing tool `selm.bcf.import/imports/imports.clear` + `selm.review.audit/clear`, API `/api/bcf/import` + `/api/bcf/imports` + `/api/export/bcf-import.csv` + `/api/review/audit` + `/api/export/review-audit.csv`, UI `#m5-bcfimport` + `#m5-reviewaudit`, hook review/BCF + 10 tes (root 241 → 251/251) + 5 increment menuju v1.42.0.
- `docs/COMPETITORS.md` §3 baris Dalux + §2.36 diperbarui (spec ✅ target v1.42.0); `docs/roadmap.md` section 1.42.0-dev ditambah. Jujur: impor BCF lite store-only tanpa bitmap/snapshot PNG/DocumentReference/federasi IFC/BCF API, komentar datar tanpa threading; audit trail lokal deterministik bukan CDE/cloud/audit trail hukum/tanda tangan digital; tanpa kode/tes/versi baru. Docs-only; rilis `v1.41.0-deterministic` tetap 60 aset (sinkron via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi /api/export/sheets.html + sheet-review vs klaim multi-lembar PASS — 2027-01-01 17:3x WIB reviewer HOME-6

- Probe server root main f38a897: GET /api/sheets/review 200 10 sheet id + summary total 10 pending 10; POST agree A-101 200 (agreed 1 pending 9); invalid id 400; CSV 200 306 B header + 10 baris; sheets.html 200 168.519 B memuat 10 id; sheet-A-101.svg 200 31.790 B; /api/state memuat sheetReview + summary; reset 200 pending 10. Cocok docs/sheet-review.md; sheets.html tetap terdampak tanggal (issue #98). Ditambah audit addendum; tidak ada temuan baru.

## Unreleased — run reviewer steady-state di main 0cb6ba6: 0 PR merged baru + suite penuh PASS + re-cek issue #98 — 2027-01-01 18:1x WIB reviewer HOME-6

- 0 PR merged baru sejak §84 (PR #102 terakhir, merged ee84a06 04:07:21Z); 0 PR terbuka; issue terbuka hanya #98; latest release tetap v1.41.0-deterministic (60 aset). Sync main -> 0cb6ba6 bersih. Root `npm test` **241/241 pass** (117,2 dtk); `deterministic/scripts/verify.sh` **62/62 pass, VERIFY_OK** (web SELM Deterministic 1.41.0, EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37, native rust di-skip); `release-assets.mjs --check` RELEASE_ASSETS_OK count=52. Re-cek issue #98 masih reproducible: `src/core/sheets.js:458` masih `new Date()` di title block, README baris 46 masih "6 lembar" vs 10 `SHEET_IDS`. Ditambah audit addendum §85; tidak ada temuan blocking.

## Unreleased — audit arsip rilis v1.41.0-deterministic pasca PR #102 + sync 53086376024 vs main ee84a06 PASS — 2027-01-01 17:0x WIB reviewer HOME-6

- Rilis published 2027-01-01T03:59:10Z, tag d7bb898, workflow 53085455318 success; PR #102 docs-only merged ee84a06; sync 53086376024 success head ee84a06; 60 aset, 52/52 digest pendamping == main ee84a06 0 mismatch (notes 8.192 B f7a83f9ea7b4…, CHANGELOG 729.822 B, README 24.968 B); 4/4 .sha256 OK (tar b7b563f0ef48… 7.467.420 B, zip aaea912183e9… 7.078.356 B, selm-rs 2b95d04369c4… 5.616.752 B, selm-gui 8c86a7956b2e… 10.685.728 B); tar 11 entri selm-rs 1.41.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.436 B; body 8.193 B == notes + newline. Ditambah audit addendum + baris verifikasi di docs/ids-4d-schedule-lite.md §8; tidak ada temuan; issue #98 masih terbuka.

## Unreleased — rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 5b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.41.0-deterministic (tag/commit `d7bb898`, published **2027-01-01T03:59:10Z**, workflow `53085455318` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz **7.467.420 B** `b7b563f0ef48…`, zip **7.078.356 B** `aaea912183e9…`, `selm-rs` **5.616.752 B** `2b95d04369c4…`, `selm-gui` **10.685.728 B** `8c86a7956b2e…`), tar 11 entri `selm-rs 1.41.0` glibc maks `GLIBC_2.35`, zip 9 entri `unzip -tq` OK tanpa `VCRUNTIME140` di strings exe (CRT statis), smoke GUI arsip xvfb `SMOKE_GUI_OK` (window `SELM Deterministic`, alive ≥8 dtk, clean exit rc=0, screenshot **347.421 B**).
- 52/52 pendamping digest == main final 0 mismatch; body rilis disinkronkan via workflow `sync-release-assets.yml` (`update_body=true`) == `docs/release-notes/v1.41.0.md` exact; `launcher/manifest.json` `releasedAt` `2027-01-01T03:59:10Z`; rilis lama v1.40.0/v1.39.0/v1.38.0/v1.37.0 tetap 60 aset (CHANGELOG sync manual). Spec `docs/ids-4d-schedule-lite.md` status increment 1-5b + §7 bukti increment 5b; `docs/release-notes/v1.41.0.md` status released + Bukti rilis; roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless; cargo 17/17 dan `deterministic/scripts/verify.sh` tidak dijalankan ulang lokal (verifikasi reviewer HOME-6 menyusul).
## Unreleased — verifikasi PR #101 bump 1.41.0 + docs rilis (increment 5a) PASS — 2027-01-01 16:3x WIB reviewer HOME-6

- PR #101 merged d73d6cc: deterministic/package.json + rust/Cargo.toml = 1.41.0; docs/release-notes/v1.41.0.md 6.854 B; release-assets --check RELEASE_ASSETS_OK count=52; verify.sh VERIFY_OK (deterministic 62/62, 66,9 dtk, scripts syntax OK, web SELM Deterministic 1.41.0, EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37). Rilis v1.41.0-deterministic belum terbit (sisa increment 5b); issue #98 masih terbuka. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 1.41.0: IDS lite v2 + 4D schedule linking lite (bump versi + docs rilis, increment 5a)

- **Produk utama CAD/BIM lokal-first deterministik**: `src/core/ids-lite.js` (IDS_DEFAULTS hashLen 12/maxRules 64, IDS_HONESTY_NOTES 3 poin, IDS_RULES I01–I10 facets range/presence/property/enum/layer, idsSpecs, idsApplicable, idsCheck, idsSummary hash 12 hex SHA-256 pure JS, idsToCSV, validateIds) + `src/core/schedule-link.js` (SCHEDULE_LINK_DEFAULTS hashLen 12/maxLinks 500/defaultLagDays 0, SCHEDULE_LINK_HONESTY_NOTES 3 poin, normalizeLinks, scheduleLinkSummary hash 12 hex, applyScheduleLinks lag/clamp/no-mutasi/skipped, scheduleLinkToCSV, validateScheduleLinks); tool `selm.ids.check/rules` + `selm.schedule.link/links/links.clear`, API `/api/ids-check` + CSV + `/api/ids-rules` + `/api/schedule/links` + CSV, kartu Basis `#m5-ids` + kartu Programme `#m5-schedulelink`; `tests/ids-lite.test.js` 5/5 + `tests/schedule-link.test.js` 5/5 -> root **241/241** (176,4 dtk).
- Angka acuan demo house 27 elemen: IDS 120 cek / 120 lolos / 0 gagal / 0 skipped hash `d5b882025b57`, CSV 727 B 11 baris sha256 `8baa634518e5…`, kosong hash `c1a97a0b11ab`; schedule link 2 link -> links 2, linkedActivities 2, linkedElements 3, unlinkedElements 24, externalLinked 1, startDay 5, endDay 20, hash `0e06c165312a` (dasar) / `f1eb2da37ceb` (override aktif), CSV 181 B 4 baris sha256 `2e1149632d3b…`, kosong hash `9de3d9107a98`; clamp 118–130 -> 118–120, lag −3 0–10 -> 0–7.
- **Bump 1.41.0 seragam**: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.41.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `deterministic/tests/deterministic.test.js`, `rust-validation.json`/`.md`, `gen-rust-validation.py`, `export-all.mjs`; `docs/release-notes/v1.41.0.md` (release candidate) + README/deterministic docs/roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron.
- Verifikasi: `tests/launcher.test.js` 8/8, `deterministic/tests/deterministic.test.js` 20/20, `verify-evidence.py` `EVIDENCE_OK version=1.41.0 renders=10 gui=22 dwg=31/37`, `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; deterministic 62/62 pass (163,2 dtk, dijalankan ulang setelah bump string versi); cargo 17/17 tidak dijalankan ulang (tidak ada perubahan logika Rust selain string versi). Rilis `v1.41.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip menyusul increment 5b; rilis v1.40.0 tetap 60 aset. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe bukan e2e browser headless.
## Unreleased — verifikasi multi-lembar PDF 8 halaman (PAGE_KEYS/validatePdf) vs klaim dokumen PASS — 2027-01-01 16:0x WIB reviewer HOME-6

- Probe main a99874c: compileDSL(examples/house-2br.selm) + designToPDF/pdfSummary/validatePdf/pdfPagesFor di dua proses — PAGE_KEYS 8, semua 8 halaman A3 17.391 B hash 9cc1ead8b364 identik, default 2 halaman 6.236 B hash 7d09950f3431 identik, validatePdf ok; tests/pdf-js.test.js 5/5. Cocok docs/pdf-export-root.md; ditambah audit addendum; tidak ada temuan.

## Unreleased — verifikasi PR #100 4D schedule link increment 4 (plumbing tool/API/UI #m5-schedulelink) PASS — 2027-01-01 15:4x WIB reviewer HOME-6

- PR #100 merged 30baf3c (isi 9254174), diff 9 file +463/−4; tests/schedule-link.test.js 5/5; root npm test 241/241 pass (173,0 dtk); marker UI #m5-schedulelink/#schedulelink-list/#link-schedulelink-csv/#btn-schedulelink-add/#schedulelink-honesty ada; probe server root: GET /api/schedule/links 200 476 B, GET /api/export/schedule-links.csv 200 55 B, POST /api/schedule/links 200 (lk_0001), DELETE /api/schedule/links 200 cleared 1. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — verifikasi determinisme produk utama DSL/geometri/ekspor lintas proses PASS — 2027-01-01 15:1x WIB reviewer HOME-6

- Probe main 7864ef4: compileDSL(examples/house-2br.selm) di dua proses terpisah → 35 elemen, 81 solids, floorArea 80 m²; dxf 75.407 B hash 5e6dfa16bc60 identik, svg 25.414 B hash b07a286f2a1d identik, pdf hash 7d09950f3431 6.236 B identik; tests dsl + pdf-js 10/10. design JSON beda karena meta.createdAt/updatedAt (didokumentasikan docs/element-id-deterministic.md, bukan temuan). Issue #98 masih terbuka; PR #99 increment 3 schedule-link merged 7864ef4. Ditambah audit addendum.

## Unreleased — temuan verifikasi produk utama: generateSheets SVG/HTML menyematkan tanggal (issue verification-finding #98) — 2027-01-01 14:4x WIB reviewer HOME-6

- src/core/sheets.js:458 new Date() → title block sheets.js:70; probe Date 2027-01-01 vs 2027-01-02: html 3213aa5ada90… vs fff2350956c7…, sheets[0].svg ea6811947e4d… vs efdf092c3aec… (berbeda); designToPDF tetap deterministik. README 6 vs 10 lembar. Dibuka issue #98 label verification-finding dengan bukti + usulan perbaikan. Non-blocking rilis v1.40.0. Ditambah audit addendum.

## Unreleased — audit konsistensi docs/roadmap.md vs fitur aktual (IDS lite v2 1.41.0-dev + 1.40.0) — 2027-01-01 14:0x WIB reviewer HOME-6

- docs/roadmap.md ditambah section "Sedang dikerjakan (1.41.0-dev)": increment 1 ids-lite.js core 5/5 root 236/236 ✅, increment 2 plumbing #m5-ids + wiring root 236/236 ✅, increment 3–5 schedule-link core/plumbing/bump v1.41.0 belum; baris Berikutnya diperbarui. Konsisten dengan spec ids-4d-schedule-lite + COMPETITORS §3 + rilis v1.40.0. Ditambah audit addendum; tidak ada temuan blocking.

## Unreleased — audit konsistensi roadmap/gap §3 COMPETITORS vs fitur aktual 1.39/1.40/IDS v2 — 2027-01-01 13:3x WIB reviewer HOME-6

- Perbaikan docs/COMPETITORS.md §3: baris EPW climate → ✅ 1.40.0 (src/core/climate.js, root 231/231, rilis v1.40.0); viewer BCF viewpoints/pengukuran 3D lite → ✅ 1.39.0 (src/core/viewpoint-measure.js, root 226/226); IDS + 4D schedule linking → IDS lite v2 ✅ inc.1+2 1.41.0-dev (src/core/ids-lite.js, 10 aturan, root 236/236) + 4D schedule linking core spec siap. Ditambah audit addendum; tidak ada temuan blocking.

## Unreleased — verifikasi PR #97 IDS lite v2 increment 2 (plumbing tool/API/UI #m5-ids) PASS — 2027-01-01 13:0x WIB reviewer HOME-6

- PR #97 merged 2d70cd0 (isi 1c28495), diff 8 file +189/−5; tests/ids-lite.test.js 5/5; root npm test 236/236 pass (127,0 dtk); marker UI #m5-ids/#btn-ids-check/#link-ids-csv/#ids-honesty ada; probe server root: /api/ids-check 200 rules 10, /api/ids-rules 200 1.480 B, /api/ids-check.csv 200 727 B, /api/state tanpa payload IDS; test data dir segar memverifikasi demo house 120/120/0 hash d5b882025b57. Ditambah baris verifikasi di docs/ids-4d-schedule-lite.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 4D schedule linking lite increment 4 (plumbing tool/API/UI `#m5-schedulelink`, target v1.41.0)

- Plumbing 4D link: tool `selm.schedule.link` (auto id `lk_0001`…, validasi, simpan `project.artifacts["schedule-links"]` + terapkan `scheduleOverrides` elemen tertaut, rebuild schedule), `selm.schedule.links` (`summary|csv`, format invalid → `ok:false`), `selm.schedule.links.clear` (hapus semua + pulihkan override); API `GET /api/schedule/links`, `POST /api/schedule/links` (400 untuk body invalid/duplikat), `DELETE /api/schedule/links` (semua atau `?id=`/body `{id}`, id tak dikenal 400), `GET /api/export/schedule-links.csv` (`text/csv; charset=utf-8` attachment `selm-schedule-links.csv`); `/api/state` tanpa artifact/payload link mentah, hanya `scheduleLinks` ringkasan; UI kartu `#m5-schedulelink` di tab Programme (`#schedulelink-summary`, `#schedulelink-list`, form aktivitas/elemen/start/end/lag, `#btn-schedulelink-add`, `#btn-schedulelink-clear`, `#link-schedulelink-csv`, `#schedulelink-honesty` 3 catatan jujur, `loadScheduleLinkCard`, hapus per-link).
- Tes ke-5 `tests/schedule-link.test.js` diperluas jadi wiring marker UI/app/core + runtime tool + HTTP probe GET/POST 200/400 + DELETE id/all + CSV + `/api/state` → 5/5, root **241/241**; spec §7 bukti increment 4; CHANGELOG root+deterministic. Jujur: link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; UI diverifikasi wiring + runtime/HTTP probe, bukan e2e browser headless.

## Unreleased — SELM 4D schedule linking lite increment 3 (core + 5 tes, target v1.41.0)

- `src/core/schedule-link.js`: `SCHEDULE_LINK_DEFAULTS` beku (`hashLen 12`, `maxLinks 500`, `defaultLagDays 0`), `SCHEDULE_LINK_HONESTY_NOTES` 3 poin, `normalizeLinks` (urut id, `elementIds` unik urut, bulat ≥0, `endDay > startDay`, invalid dilempar), `scheduleLinkSummary` (hash 12 hex SHA-256 pure JS dari JSON kanonik link+elemen tertaut tanpa timestamp), `applyScheduleLinks` (salinan schedule, start/end + `lagDays`, clamp `0..durationDays`, tanpa mutasi input, elemen hilang `skipped`), `scheduleLinkToCSV` (header `link,activity,element,start_day,end_day,lag_days,status`, status `linked`/`unlinked`, quoting aman), `validateScheduleLinks` (`{ok, issues[]}`); `ids-lite.js` mengekspor `sha256Hex`/`stableStringify` untuk dipakai ulang.
- Angka acuan demo house 27 elemen: 2 link (eksternal `ext_0001` → 2 elemen + aktivitas `wall_0003` → 1 elemen) → `links 2`, `linkedElements 3`, `unlinkedElements 24`, `externalLinked 1`, `startDay 5`, `endDay 20`, hash `0e06c165312a`; apply → `wall_0001`/`wall_0002` 7–17, `floor_0001` 10–20; CSV 181 B 4 baris sha256 `2e1149632d3b…`; kosong hash `9de3d9107a98`; clamp 118–130 → 118–120, lag −3 0–10 → 0–7. `tests/schedule-link.test.js` 5/5 → root **241/241**. Jujur: link manual/tabel deterministik, bukan CPM/resource leveling, tidak mengubah biaya/volume, bukan animasi/simulasi 4D hosted; plumbing tool/API/UI `#m5-schedulelink` menyusul increment 4, bump/rilis v1.41.0 increment 5.

## Unreleased — SELM IDS lite v2 increment 2 (plumbing tool/API/UI `#m5-ids`, target v1.41.0)

- Plumbing IDS: tool `selm.ids.check` (`{format?: "summary"|"csv"}`, format invalid → ok false) + `selm.ids.rules`; API `GET /api/ids-check` → 200 `{ok:true, summary, rules}` (demo house 27 elemen: 120 cek / 120 lolos / 0 gagal / 0 skipped, hash `d5b882025b57`), `GET /api/ids-check.csv` → `text/csv; charset=utf-8` attachment `selm-ids-check.csv` 11 baris, `GET /api/ids-rules` → 200 `{ok:true, rules}`; kartu `#m5-ids` di tab Basis (daftar aturan + status, `#btn-ids-check`, tautan `#link-ids-csv`, `#ids-honesty` 3 catatan jujur, `loadIdsCard`); `/api/state` tanpa payload IDS.
- Tes: `tests/ids-lite.test.js` 5/5 diperluas (wiring marker UI/app/core, runtime tool summary/csv/invalid/rules, HTTP probe 200 JSON/CSV/rules) → root **236/236**; deterministic 62/62 dan cargo 17/17 tidak dijalankan ulang (tidak ada perubahan `deterministic/`). Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); UI diverifikasi wiring + runtime/HTTP probe, bukan e2e browser headless.
## Unreleased — audit konsistensi tabel ringkasan eksekutif COMPETITORS vs section detail + sinkron fitur 1.39/1.40/IDS v2 — 2027-01-01 12:4x WIB reviewer HOME-6

- Perbaikan docs/COMPETITORS.md: baris Vectorworks (certified IFC2x3 CV2.0 & IFC4 RV1.2, 4x3 bukan certified), Ladybug (cloud simulation tidak lagi ditawarkan; climate lite ✅ 1.40.0), xeokit & That Open (viewer BCF viewpoints/pengukuran 3D lite ✅ 1.39.0), Qonic (IDS lite v2 core ✅ inc.1 1.41.0-dev, root 236/236; spec 4D schedule linking siap). Section §2.32/§2.33/§2.34/§2.35 disinkronkan. Ditambah audit addendum; tidak ada perubahan harga/temuan blocking.

## Unreleased — verifikasi spec gap P2 `docs/ids-4d-schedule-lite.md` (PR #95) + run reviewer steady-state di main `2ee5e9f` PASS — 2027-01-01 08:5x WIB reviewer HOME-6

- Run reviewer: 0 PR merged baru (PR #95 docs-only sudah merged `4140dfd`; 0 PR/issue terbuka; latest release `v1.40.0-deterministic`); root `npm test` 231/231 pass; `deterministic/scripts/verify.sh` VERIFY_OK (deterministic 62/62, `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`); `RELEASE_ASSETS_OK count=52`; tanpa penanda konflik.
- **PR #96** `feat(ids): increment 1 IDS lite v2 core + 5 tes` merged `23cfed5` saat run berjalan — diverifikasi PASS: `src/core/ids-lite.js` 283 baris, 10 aturan I01–I10, demo house 27 elemen → 120 cek / 120 lolos / 0 gagal / 0 skipped, hash `d5b882025b57`, CSV 727 B 11 baris sha256 `8baa634518e5…`, `validateIds` ok, `tests/ids-lite.test.js` 5/5, root **236/236**; audit addendum §74.
- Verifikasi spec PASS: klaim §1 cocok (rule-check R01–R06, schedule PHASES 4, runtime `scheduleOverrides`/`externalActivities`/`scheduleFingerprint`, `ids-lite.js`/`schedule-link.js` belum ada); angka acuan diukur ulang — demo house 27 elemen, 79 cek / 78 lolos / 1 gagal (`wall_0005` 700 mm), hash `89cff6fd1a93`. Perbaikan minor: typo `236/231` → `236/236`; ditambah §8 verifikasi spec; audit addendum §73. Tidak ada temuan blocking.

## Unreleased — SELM IDS lite v2 increment 1 (core + 5 tes, target v1.41.0)

- `src/core/ids-lite.js`: `IDS_DEFAULTS` (`hashLen 12`, `maxRules 64`), `IDS_HONESTY_NOTES` 3 poin, `IDS_RULES` 10 aturan beku I01–I10 (facets range/presence/property/enum/layer; I05 riser/lebar tangga, I10 dimensi aset), `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` (hash 12 hex SHA-256 pure JS), `idsToCSV`, `validateIds`; `tests/ids-lite.test.js` 5/5 → root **236/236**.
- Angka acuan demo house 27 elemen: total 120 / passed 120 / failed 0 / skipped 0, hash `d5b882025b57`; CSV 727 B 11 baris sha256 `8baa634518e5…`; kosong hash `c1a97a0b11ab`. Jujur: IDS subset v2 tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); plumbing tool/API/UI `#m5-ids` menyusul increment 2, schedule-link core increment 3, bump/rilis v1.41.0 increment 5.
## Unreleased — audit ulang arsip rilis v1.29.2-deterministic (checksum + tar/zip + smoke GUI) PASS — 2027-01-01 12:0x WIB reviewer HOME-6

- 4/4 .sha256 OK (tar 58abfeb53af9… 7.381.095 B, zip 96707c52b080… 6.993.854 B, selm-rs 6442defb06fd… 5.616.736 B, selm-gui cf7d0933c6f5… 10.685.728 B); tar 11 entri selm-rs 1.29.2 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.418 B; notes 4.099 B 4ef5bc684edd… == main, body 5.952 B = notes + bagian verifikasi rilis 1.853 B. Ditambah audit addendum; tidak ada temuan. PR #95 docs/spec-ids-4d-schedule-lite.md merged 4140dfd (docs-only) — verifikasi spec menyusul.

## Unreleased — audit ulang arsip rilis v1.39.0-deterministic (checksum + tar/zip + smoke GUI) PASS — 2027-01-01 11:4x WIB reviewer HOME-6

- 4/4 .sha256 OK (tar 1c873d50b03f… 7.448.545 B, zip f93df99281e7… 7.061.260 B, selm-rs 222913c6c66b… 5.616.736 B, selm-gui 15d7cadad2f9… 10.685.736 B); tar 11 entri selm-rs 1.39.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.463 B. Ditambah audit addendum; tidak ada temuan.

## Unreleased — spec gap P2 IDS validation lebih lengkap + 4D schedule linking lite (docs-only, target v1.41.0)

- `docs/ids-4d-schedule-lite.md` — spec siap implementasi (builder HOME-5, 2027-01-01): `src/core/ids-lite.js` (IDS subset v2 tanpa parser XML: `IDS_DEFAULTS`, `IDS_HONESTY_NOTES`, `IDS_RULES` I01–I10 facets entity/property/presence/enum/range/layer, `idsSpecs`, `idsApplicable`, `idsCheck`, `idsSummary` hash 12 hex, `idsToCSV`, `validateIds`) + `src/core/schedule-link.js` (4D schedule linking lite: `SCHEDULE_LINK_DEFAULTS`, `SCHEDULE_LINK_HONESTY_NOTES`, `normalizeLinks`, `scheduleLinkSummary`, `applyScheduleLinks`, `scheduleLinkToCSV`, `validateScheduleLinks`; artifact `project.artifacts["schedule-links"]` + override `scheduleOverrides`) + rencana plumbing tool/API/UI `#m5-ids`/`#m5-schedulelink` + 10 tes (root 231 → 241/241) + 5 increment menuju v1.41.0.
- `docs/COMPETITORS.md` §3 baris Qonic diperbarui (spec ✅ target v1.41.0); `docs/roadmap.md` item unchecked ditambah. Jujur: IDS subset tanpa parser XML IDS/facets resmi, bukan validator kode bangunan (bukan SNI/IBC/NFPA); 4D link manual deterministik, bukan CPM/resource leveling/animasi 4D hosted. Docs-only, tanpa kode/tes/versi baru; rilis `v1.40.0-deterministic` tetap 60 aset (sinkron CHANGELOG via workflow `sync-release-assets.yml`).
## Unreleased — re-audit arsip rilis v1.40.0-deterministic pasca PR #94 + sync 53068030607 vs main 417609f PASS — 2027-01-01 11:1x WIB reviewer HOME-6

- PR #94 docs-only merged 417609f; sync companion 53068030607 success head 417609f; 60 aset (8 inti + 52 pendamping), 52/52 digest pendamping == main 417609f 0 mismatch (termasuk release-notes 6.214 B fc2de7a1b310…, CHANGELOG, README). 4/4 .sha256 OK (tar 26c043f85243… 7.458.757 B, zip 1cd2b20cdb23… 7.071.663 B, selm-rs a643cbfe53b3… 5.616.736 B, selm-gui 09615df18e87… 10.685.736 B); tar 11 entri selm-rs 1.40.0 glibc maks GLIBC_2.35; zip 9 entri unzip -tq OK VCRUNTIME140 0 di exe; smoke GUI xvfb SMOKE_GUI_OK screenshot 347.671 B; body 6.215 B == notes 6.214 B + newline. Ditambah audit addendum; tidak ada temuan.

## Unreleased — rilis `v1.40.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 3b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.40.0-deterministic (tag/commit `60378ad`, published **2027-01-01T01:09:55Z**, workflow `53067127385` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz 7.458.757 B `26c043f85243…`, zip 7.071.663 B `1cd2b20cdb23…`, `selm-rs` 5.616.736 B `a643cbfe53b3…`, `selm-gui` 10.685.736 B `09615df18e87…`), tar 11 entri `selm-rs 1.40.0` glibc 2.35, zip 9 entri tanpa import VCRUNTIME140, smoke GUI arsip xvfb `SMOKE_GUI_OK` (window `SELM Deterministic — Rust CAD/BIM`, alive ≥8 dtk, clean exit rc=0, screenshot 73.799 B).
- 52/52 pendamping digest == main `60378ad` 0 mismatch; body rilis disinkronkan via workflow `sync-release-assets.yml` (`update_body=true`) == `docs/release-notes/v1.40.0.md` exact; `launcher/manifest.json` `releasedAt` `2027-01-01T01:09:55Z`.
## Unreleased — run reviewer HOME-6 di `60378ad`: 0 PR merged baru, rilis `v1.40.0-deterministic` terbit + verifikasi 60 aset / 4-of-4 sha / `SMOKE_GUI_OK` — 2027-01-01 11:0x WIB

- PR merged baru sejak §68 (`60378ad`): **tidak ada** (terakhir tetap PR #93 `bab5ed3`); 0 PR/issue terbuka. `git fetch` + `reset --hard origin/main` → `HEAD == origin/main == 60378ad`.
- **Baru (bukan PR): rilis `v1.40.0-deterministic` terbit** 2027-01-01T01:09:55Z, workflow Release archives 53067127385 success → **60 aset**; latest release kini v1.40.0 (sebelumnya v1.39.0).
- Verifikasi mandiri: root `npm test` **231/231 pass** (117,9 dtk); `deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, web `SELM Deterministic 1.40.0`, `EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets --check` `RELEASE_ASSETS_OK count=52`.
- Verifikasi rilis (aset diunduh ulang): **4/4 `.sha256` cocok** (linux tar.gz `26c043f8…`, windows zip `1cd2b20c…`, `selm-rs` `a643cbfe…`, `selm-gui` `09615df1…`); body rilis == `docs/release-notes/v1.40.0.md` (4.754 vs 4.753 B, 1 newline); `./selm-rs --version` → `selm-rs 1.40.0`, `demo`+`verify` → `verify: OK`, render 2× bit-identik; `smoke-gui.sh` → **`SMOKE_GUI_OK`** (window `SELM Deterministic`, clean_exit rc=0, screenshot 347.504 B).
- Docs: kriteria §7 terakhir `docs/epw-climate.md` dicentang dengan bukti; §8 ditambah baris Increment 3b; addendum `docs/audit-2026-12.md` §69. **Tidak ada temuan**; tidak ada issue `verification-finding`.

## Unreleased — verifikasi PR #93 bump 1.40.0 + docs rilis (increment 3a) PASS — 2027-01-01 10:3x WIB reviewer HOME-6

- PR #93 merged bab5ed3: deterministic/package.json + rust/Cargo.toml = 1.40.0; release-assets --check RELEASE_ASSETS_OK count=52; verify.sh VERIFY_OK (deterministic 62/62, 77,6 dtk, scripts syntax OK, web SELM Deterministic 1.40.0, EVIDENCE_OK version=1.40.0 renders=10 gui=22 dwg=31/37). Rilis v1.40.0-deterministic belum terbit (sisa increment 3b). Ditambah baris verifikasi di docs/epw-climate.md §8 + audit. Tidak ada temuan.

## Unreleased — SELM 1.40.0: climate/sunpath/solar/comfort lite (bump versi + docs rilis, increment 3a)

- Fitur: `src/core/climate.js` (`CLIMATE_DEFAULTS`, `CLIMATE_HONESTY_NOTES`, `CLIMATE_SAMPLES` 3 set beku, `climateSampleOf`, `sunPosition`, `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths`, `climateSummary` hash 12 hex SHA-256 pure JS, `climateToCSV`, `validateClimate`); tool `selm.climate.summary/sun`, API `GET /api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, UI kartu Basis `#m5-climate`; `tests/climate.test.js` 5/5 → root **231/231**; demo `jakarta` mean 27.7 °C / RH 76.9 % / GHI 1833, comfort 0 %, solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`, CSV 265 B 13 baris sha256 `ed39fafaa9b0…`.
- Bump versi **1.40.0** seragam: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.40.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `rust-validation.json`/`.md`; `docs/release-notes/v1.40.0.md`; docs roadmap/portfolio/rust-app/loop-notes/replacement-matrix/reference-parity/replace-all-matrix sinkron. Rilis `v1.40.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul increment 3b. Jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan ASHRAE 55/SNI, comfort default 0 % (RH 71–87 % di atas pita 30–70 %), UI diverifikasi wiring + runtime/HTTP bukan e2e browser.
## Unreleased — audit drift aset docs rilis v1.39.0-deterministic vs main — 2027-01-01 10:0x WIB reviewer HOME-6

- Sync terakhir 53063385975 (head 0545592): aset CHANGELOG (702.763 B, 2a45cc7c…), release notes (5.942 B, b0f7208c…), README (22.142 B, 0362251e…) cocok dengan main 0545592. Main b7ad858 menambah entri CHANGELOG → drift non-blocking 1 file (CHANGELOG main 704.893 B, 661d58fd…); kode/versi/aset inti tidak terdampak. Tidak perlu rilis ulang; opsional sync workflow_dispatch atau tunggu v1.40.0. Ditambah audit addendum; tidak ada temuan.

## Unreleased — run reviewer HOME-6 di `0545592`: PR #92 (climate increment 2 plumbing/UI) merged, suite penuh PASS, verifikasi penuh (tool/API/UI/tes) — 2027-01-01 00:4x UTC

- PR merged baru sejak verifikasi terakhir (§65 `c15c592`): **PR #92** `feat(climate): increment 2 plumbing/UI` (branch `feat/climate-lite-inc2`, merged 2027-01-01T00:37:32Z, merge `0545592`, isi `8296ea5`); 0 PR/issue terbuka; latest release tetap `v1.39.0-deterministic` (versi 1.39.0, tanpa bump — bump 1.40.0 = increment 3).
- Verifikasi mandiri di `0545592`: root `npm test` **231/231 pass, 0 fail** (101,2 dtk); `SELM_WEB_PORT=5170 bash deterministic/scripts/verify.sh` → deterministic **62/62**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **`VERIFY_OK`**; `release-assets --check` → `RELEASE_ASSETS_OK count=52`; tak ada penanda konflik merge di `.md`/`.js`.
- Probe nyata (server root `node src/cli.js web --port 5171`): `/api/climate?sample=jakarta` 200 hash `8b932ed0b80c` (mean 27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833), `/api/climate/sunpath` 200 `count:72`, `/api/export/climate.csv` 200 `text/csv; charset=utf-8` + `attachment; filename="selm-climate.csv"` **265 B** sha256 `ed39fafaa9b092f9…`, sample salah → 400, `/core/climate.js` → 200, `/api/state` tanpa payload climate; tool runtime `selm.climate.summary`/`selm.climate.sun` ok (altitude 83.93°/azimuth 342.72°), sample tak dikenal `{ok:false,error:"unknown sample"}`; kartu `#m5-climate` + `loadClimateCard` wiring ada di `index.html`/`app.js`; `tests/climate.test.js` **5/5 pass**.
- Docs: `docs/epw-climate.md` §8 blok Increment 2 dilengkapi baris verifikasi reviewer, blok historis Increment 1 diberi penanda "sudah terpenuhi di increment 2", dan dua kriteria §7 (root 231/231 + `VERIFY_OK`, angka acuan terukur) dicentang; addendum `docs/audit-2026-12.md` §66. **Tidak ada temuan kode**; tidak ada issue `verification-finding`.
- Sisa: increment 3 — bump 1.40.0 + `docs/release-notes/v1.40.0.md` + rilis `v1.40.0-deterministic` 60 aset (builder HOME-5).

## Unreleased — SELM climate/sunpath/solar/comfort lite increment 2 (plumbing/UI + tes wiring, target v1.40.0)

- Tool (`src/agent/tools.js`): `selm.climate.summary` `{sample?}` → `{ok, summary, defaults, honestyNotes}`; `selm.climate.sun` `{sample?, day, hour}` → `{ok, sample, day, hour, position}`; sample tak dikenal → `{ok:false, error:"unknown sample"}`.
- API (`src/web/server.js`): `GET /api/climate?sample=` (200 `{ok:true, summary}`, 400 sample salah), `GET /api/climate/sunpath?sample=` (200 `{ok:true, points, count}` 72 titik default), `GET /api/export/climate.csv?sample=` (200 `text/csv; charset=utf-8`, attachment `selm-climate.csv`, 13 baris); `/api/state` tidak memuat payload climate; `/core/climate.js` 200.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-climate` di tab Basis dekat `#m5-blender` — `#climate-sample`, `#climate-summary`, `#climate-table`, `#link-climate-csv`, `#climate-honesty` (3 catatan jujur), tombol `#btn-climate-run`; `loadClimateCard` memuat summary + CSV 12 bulan.
- Tes: `tests/climate.test.js` 5/5 (tes ke-5 diperluas wiring + runtime tool + HTTP probe 200/400 + CSV + `/core/climate.js` + state tanpa climate + marker UI); root **231/231**. Jujur: UI diverifikasi wiring file + runtime/HTTP, bukan e2e browser headless; bump 1.40.0 + rilis menyusul increment 3.
## Unreleased — verifikasi PR #91 climate increment 1 (core + 5 tes) vs spec epw-climate PASS — 2027-01-01 09:3x WIB reviewer HOME-6

- PR #91 merged 896e445 (head 0eda5e1): src/core/climate.js 283 baris 12 export, tanpa node:crypto/Math.random/Date; tests/climate.test.js 5/5; angka acuan jakarta cocok persis (27.7/76.9/1833, comfort 0, solar N878.9 E788.2 S697.4 W788.2 roof 1833, hash 8b932ed0b80c, CSV 265 B/13 baris sha256 ed39fafaa9b092f9…), sunPosition 83.93°/342.72°; root npm test 231/231 pass (155,2 dtk). Increment 2 plumbing/UI belum ada. Ditambah baris verifikasi di docs/epw-climate.md §8 + audit. Tidak ada temuan.

## Unreleased — audit konsistensi §2.16 SELM (posisi jujur) vs fitur aktual 1.39.0 — 2027-01-01 09:0x WIB reviewer HOME-6

- §2.16 akurat s.d. 1.36.0; bullet Unggul dilengkapi fitur 1.37.0–1.39.0 (diffDesigns lokal root 216/216, roof framing lite root 221/221, viewer BCF viewpoints + pengukuran 3D lite root 226/226) sesuai release notes + file di main; batas jujur konsisten. Ditambah baris verifikasi reviewer di §2.16 + audit. Tidak ada klaim berlebihan. Catatan: PR #91 feat(climate) increment 1 terbuka (target v1.40.0) — verifikasi menyusul.

## Unreleased — SELM climate/sunpath/solar/comfort lite increment 1 (core + 5 tes, target v1.40.0)

- `src/core/climate.js`: `CLIMATE_DEFAULTS` (sample jakarta, albedo 0.2, comfortMin 20, comfortMax 26, rhMin 30, rhMax 70, hashLen 12), `CLIMATE_HONESTY_NOTES` 3 poin, `CLIMATE_SAMPLES` 3 set normal bulanan beku (jakarta/singapore/london, 12 bulan urut Jan–Des), `climateSampleOf`, `sunPosition` (NOAA sederhana), `dayLengthHours`, `sunPath`, `solarByOrientation`, `comfortMonths` (sebaran segitiga t±6 °C + pita RH), `climateSummary` (hash 12 hex SHA-256 pure JS), `climateToCSV`, `validateClimate`; `tests/climate.test.js` 5/5 → root **231/231**.
- Angka acuan `jakarta`: mean 27.7 °C / RH 76.9 % / GHI 1833 kWh/m²·thn, comfort 0 % (RH 73–81 % di atas pita 30–70 %), solar N878.9 E788.2 S697.4 W788.2 roof1833, hash `8b932ed0b80c`; CSV 265 B 13 baris sha256 `ed39fafaa9b0…`. Jujur: bukan file EPW, bukan simulasi termal/daylight, radiasi indeks relatif, comfort bukan standar ASHRAE 55/SNI.
- Docs-only plumbing belum ada: tool `selm.climate.summary/sun`, API `/api/climate` + CSV, UI `#m5-climate` menyusul increment 2; bump 1.40.0 + rilis menyusul increment 3.
## Unreleased — verifikasi klaim kompetitor Revit (§2.2) vs sumber resmi PASS — 2027-01-01 08:3x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/revit/compare + revit-subscription-faq + buy + help.autodesk.com RVT 2026: Monthly $380, Annual $3,005, 3-year $9,020; Windows-only, 3 komputer per named user, 30-day money back, akses 3 versi sebelumnya; worksharing/energy analysis/rendering/MEP-structural (tidak di LT); IFC export (IFC2x3/IFC4) + NWC via Navisworks Exporter. Ditambah baris verifikasi di §2.2; tidak ada koreksi.

## Unreleased — run reviewer steady-state di main `8657d7b`: PR #90 (Dalux §2.36) merged + suite penuh PASS + verifikasi klaim Dalux §2.36 — 2027-01-01 00:0x UTC reviewer HOME-6

- PR merged baru: **1** — **PR #90** Dalux §2.36 (`docs/s6-inc7-dalux`, merged 2026-12-31T23:54:36Z, merge `8657d7b`); 0 PR/issue terbuka; latest release tetap `v1.39.0-deterministic` → tanpa bump/tag.
- Verifikasi mandiri di `8657d7b`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5160 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Verifikasi klaim kompetitor Dalux (§2.36): **PASS** — 1,7 juta pengguna (homepage), Field 2,5 juta+ unduhan app + 24 bahasa + unlimited users + offline/auto-sync, BIM Viewer & Field Basic gratis, plugin Revit 2020–2027 / Navisworks Manage 2018–2027 / ArchiCAD 22–29 / Tekla 2019–2025, ukur 2D/point-to-point/laser/3-axis laser, komentar + audit trail, impor clash Navisworks/Solibri, Solibri live connector; produk berbayar tanpa harga publik. Catatan angka: AEC Magazine (Summit Nov 2026) menyebut 2,1 juta pengguna & 4,3 juta unduhan app. Tidak ada koreksi.
- **Temuan minor (diperbaiki)**: penanda konflik merge sisa `>>>>>>> origin/main` di kedua CHANGELOG baris 9 (terbawa via merge commit `3889d1b`, PR #90) → dihapus run ini, docs-only.
- Tidak ada temuan blocking; addendum audit §62.

## Unreleased — Siklus 6 increment 7 (docs-only): rival baru Dalux (§2.36) + gap §3 + log

- `docs/COMPETITORS.md`: rival baru **Dalux** (Denmark) — BIM Viewer gratis + Field Basic gratis (snagging/task tak terbatas, pengguna tak terbatas) + produk berbayar quote via sales (Field QA/safety offline 24 bahasa, Box CDE, Tender, FM); 1,7 juta pengguna platform, Field 2,5 juta+ unduhan app; plugin Revit 2020–2027/Navisworks/Tekla/ArchiCAD, komentar + audit trail, impor clash Navisworks/Solibri, Solibri live connector/BCF, ukur 2D/point-to-point/laser/3-axis laser; gap P3 hosted/CDE/mobile/plugin/federasi/laser, P2 kandidat impor BCF/komentar + audit trail review lokal; tabel §1 jadi 34 rival + SELM; sumber resmi dalux.com diakses 2026-12-31.
- Docs-only, tanpa kode/tes/versi baru; rilis `v1.39.0-deterministic` tetap 60 aset (sinkron CHANGELOG via workflow `sync-release-assets.yml`).
## Unreleased — verifikasi klaim kompetitor Rhino 9 + Grasshopper (§2.1) vs sumber resmi PASS — 2027-01-01 08:0x WIB reviewer HOME-6

- Dicek ke rhino3d.com/en/9/, sales US, Grasshopper features, file formats, rendering, docs Rhino 9: perpetual $995, upgrade $595 (promo $395 s/d 1-Mar-2027), trial 90 hari, NURBS + SubD, Grasshopper built-in, .3dm/STEP/IGES/OBJ/STL/DXF/DWG/glTF, Rhino Render + Cycles GPU. IFC hanya via plugin/opsi (tidak di index format langsung). Ditambah baris verifikasi di §2.1; tidak ada koreksi.

## Unreleased — run reviewer steady-state di main `8e13543`: 0 PR merged baru + suite penuh PASS + verifikasi klaim That Open (§2.33) — 2027-01-01 06:3x UTC reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic` → tanpa bump/tag. `main` tidak bergerak sejak `8e13543` (docs-only BIMcollab §2.27).
- Sync main: `git fetch origin --prune`; `HEAD == origin/main == 8e13543`; worktree bersih.
- Verifikasi mandiri di `8e13543`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5150 bash deterministic/scripts/verify.sh` (server `node src/cli.js web --port 5150` di `deterministic/` dinyalakan dulu, dimatikan sesudahnya) → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Verifikasi klaim kompetitor That Open Company (§2.33): **PASS** — 1 credit = 1 USD tanpa seat, tarif People 0.18 credit/jam / Cloud API 0.04 per 1.000 call / Frontend API 0.70 per 1.000 call / Runs min 0.001 + 0.0002 credit/detik, contoh 120 jam ≈ 30 credit dan dengan agen seharian ≈ 115 credit; Free = demo + 1 proyek ≤2 GB, read-only setelah trial 30 hari, ≤300 menit/bulan processing cloud; Pro "From $100 in credits", kredit berlaku 24 bulan, bonus top-up +5/+10/+15%; Enterprise proposal custom; That Open Engine MIT. Update angka: GitHub stars 804, npm @thatopen/components 547.641 dan @thatopen/fragments 950.219 unduhan (1–30 Des 2026). Tidak ada koreksi klaim.
- Tidak ada temuan blocking; tidak ada issue. Addendum audit §60.

## Unreleased — run reviewer steady-state di main `ebe0e53`: 0 PR merged baru + suite penuh PASS + verifikasi klaim BIMcollab Zoom (§2.27) — 2027-01-01 09:0x WIB reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic` → tanpa bump/tag. `main` tidak bergerak sejak `ebe0e53` (docs-only).
- Sync main: `git fetch origin --prune` + `git reset --hard origin/main` → `HEAD == origin/main == ebe0e53`; worktree bersih.
- Verifikasi mandiri di `ebe0e53`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5140 bash deterministic/scripts/verify.sh` (server `node src/cli.js web --port 5140` di `deterministic/` dinyalakan dulu, dimatikan sesudahnya) → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun).
- Verifikasi klaim kompetitor BIMcollab Zoom (§2.27): **PASS** — Zoom Single €60/bln (tahunan) atau €105 (bulanan), Zoom Floating €96 (tahunan) / €168 (bulanan) dibagi 4 user, tier Free = IFC + BCF + issue management shared project tanpa clash detection lokal/IDS; klarifikasi: IDS check di shared project butuh langganan platform BIMcollab (Basic €12,50 / Advanced €18,75 / Enterprise €25 per user/bulan, min 10 user). Tidak ada koreksi harga.
- Tidak ada temuan blocking; tidak ada issue.

## Unreleased — run reviewer steady-state di main `d58d82a`: 0 PR merged baru + suite penuh PASS + verifikasi klaim xeokit (§2.34) — 2027-01-01 08:2x WIB reviewer HOME-6

- PR merged baru: **0** (PR #89 `docs/release-v1.39.0-evidence` tetap yang terakhir, sudah PASS; `gh pr list --state open` + `gh issue list --state open` kosong). Latest release tetap `v1.39.0-deterministic`, tanpa bump/tag.
- Sync main: `git rebase --abort` (sisa rebase terputus run sebelumnya, kontennya sudah ada di main) + `git reset --hard origin/main` → `HEAD == origin/main == d58d82a`; worktree bersih.
- Verifikasi mandiri di `d58d82a`: root `npm test` **226/226 pass, 0 fail**; `SELM_WEB_PORT=5130 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, web `SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK**; `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5); `node deterministic/scripts/release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Catatan env: dep-info cargo sempat rusak setelah disk cleanup (target/debug/deps/*.d hilang) → diperbaiki dengan `touch` file `.d` yang dilaporkan, bukan regresi kode.
- Verifikasi klaim kompetitor xeokit (§2.34): **PASS** — AGPL-3.0 (GitHub license field), commercial license via Creoox AG tanpa price list publik (`/pricing/`, `/enterprise/` 404), Data Engine xeoIFC/xeoRVT/xeoSTEP + xeoNWD/xeoIMODEL/xeoRVM coming, managed service atau on-prem/standalone binary, XKT 49 MB → 1,5 MB ~2–3 dtk, double-precision geometry, IFC 2x3 & 4.3/glTF/OBJ/STL/3DXML/LAS-LAZ/CityJSON/XKT. Koreksi kecil: 980 GitHub stars; nama "Enterprise Suite" tidak terverifikasi di halaman publik.

## Unreleased — verifikasi klaim kompetitor Vectorworks (§2.10) vs sumber resmi PASS + klarifikasi cakupan sertifikasi IFC — 2027-01-01 07:5x WIB reviewer HOME-6

- Dicek ke vectorworks.net/en-US/design-suite/buy + design-suite + app-help.vectorworks.net 2026 (IFC overview, Exporting OBJ, Preparing to export) + forum.vectorworks.net: harga $220/bln atau $165/bln ($1.980/thn), Design Suite = Fundamentals + Architect + Landmark + Spotlight, IFC 2x3/4/4x3 didukung, sertifikasi buildingSMART IFC2x3 CV2.0 & IFC4 RV1.2, OBJ/DWG/DXF resmi, glTF/GLB hanya via Debug menu. Klarifikasi di §2.10: 4x3 didukung tetapi tidak termasuk sertifikasi. Ditambah baris verifikasi; tidak ada koreksi harga.

## Unreleased — verifikasi klaim kompetitor Procore (§2.29) vs sumber resmi PASS — 2027-01-01 07:2x WIB reviewer HOME-6

- Dicek ke procore.com/pricing: tidak ada price list, upfront annual fee per produk berbasis ACV, Field Productivity per FTE, unlimited users/data + 24/7 support — cocok. Ditambah baris verifikasi di §2.29; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor Navisworks Manage (§2.24) vs sumber resmi PASS — 2027-01-01 06:5x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/navisworks/buy + compare: Manage $2,835/yr ($355/bln, 3 thn $8.500), Simulate $1,145/yr ($145/bln, 3 thn $3.440), Freedom gratis NWD/DWF, Clash Detective/Quantification/TimeLiner di Manage, Simulate tanpa Clash Detective — cocok. Ditambah baris verifikasi di §2.24; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor DraftSight (§2.15) vs sumber resmi PASS — 2027-01-01 06:2x WIB reviewer HOME-6

- Dicek ke draftsight.com/how-to-buy: Professional $299/yr, Premium $599/yr, Enterprise from $399/yr, trial 30 hari, promo 15% off, DWG/DXF/DGN, AutoLISP, STEP import/BIM module Premium — cocok. Ditambah baris verifikasi di §2.15; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor Bentley MicroStation (§2.14) vs sumber resmi PASS — 2027-01-01 05:5x WIB reviewer HOME-6

- Dicek ke bentley.com/en/products/microstation: mulai $2,656.00 USD/12-month Virtuoso subscription (1 lisensi + 2 Keys), DGN/DWG/DXF/IFC/SHP/point cloud/iModel/iTwin, Bentley MCP Server — cocok. Ditambah baris verifikasi di §2.14; tidak ada koreksi.

## Unreleased — run reviewer steady-state `832f143`: suite penuh PASS + verifikasi klaim Allplan (§2.9) + harga resmi ditambahkan — 2027-01-01 06:3x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `832f143` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5120 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.9 Allplan vs `allplan.com` shop + package-overview (diakses 2027-01-01): cocok — VERSION 2027, Ultimate €353/user/bln (total €4.236/thn excl. VAT; 1 bulan €530), US $404/user/bln (total $4.848/thn; 1 bulan $606), Basic €123 / Concept €210 / Professional €263 / Ultimate €353, trial 14 hari. Baris "Harga resmi" + "Verifikasi reviewer HOME-6" ditambahkan; klaim format `.ndw`/`.npl` tidak dicek ulang (dicatat jujur).
- Audit: `docs/audit-2026-12.md` §54.

## Unreleased — verifikasi klaim kompetitor Fusion 360 (§2.12) + koreksi harga 3-year ringkasan — 2027-01-01 05:2x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/fusion-360/buy + subscription FAQ + compare: Fusion $85/bln, $680/thn, 3-year $2.040 (3 annual payments), single user tanpa perpetual; FAQ halaman buy menyebut $680/3 thn (inkonsisten). Ringkasan tabel dikoreksi ke $2.040/3 tahun + catatan inkonsistensi; ditambah baris verifikasi di §2.12.

## Unreleased — run reviewer steady-state `0d3f9b1`: suite penuh PASS + verifikasi klaim Solibri (§2.25) — 2027-01-01 06:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `0d3f9b1` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5110 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`). Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.25 Solibri vs `store.solibri.com/en` + `solibri.com/our-offerings` (diakses 2027-01-01): cocok — Starter €99, Essential €1,428, Advanced €2,109, Premium €2,772 per tahun per lisensi, Named & Concurrent, Security+ on request, legacy products tidak dijual lagi, token package terpisah (1.750/17.500 token). Ditambah baris verifikasi di §2.25; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §53.

## Unreleased — verifikasi klaim kompetitor BricsCAD (§2.11) vs sumber resmi PASS — 2027-01-01 04:5x WIB reviewer HOME-6

- Dicek ke bricscad.octave.com + bricsys configurator: €1,176/tahun (EUR) dan $1.298/tahun (USD ex-tax), opsi 1-year/3-year (-10%)/lifetime perpetual, LISP, DWG/DXF/IFC/STEP — cocok. Ditambah baris verifikasi di §2.11; tidak ada koreksi.

## Unreleased — run reviewer steady-state `5b44b2a`: suite penuh PASS + verifikasi klaim Speckle (§2.28) — 2027-01-01 05:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `5b44b2a` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5110 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.28 Speckle vs `speckle.systems/pricing` + `docs.speckle.systems/workspaces/billing` (diakses 2027-01-01): cocok — Explore gratis (5 proyek, ≤10 user, 100 versi/workspace, riwayat 30 hari, semua importer/connector, dashboard unlimited, intro Speckle Intelligence, support komunitas, storage UK), Custom Plans/Enterprise (proyek+user tak terbatas, full version history, CDE integrations, Automate, SSO, data residency multi-region, white-label embeds), gratis untuk student/educator, API unlimited call fair usage. Klarifikasi: istilah plan berbayar "Custom Plans" (pricing) vs "Enterprise" (billing docs); batas plan gratis kini ditegakkan keras (sync/API dijeda saat limit tercapai, versi >30 hari tidak dapat diambil); versi immutable. Ditambah baris verifikasi di §2.28; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §52.

## Unreleased — run reviewer steady-state `e4882f0`: suite penuh PASS + verifikasi klaim Bluebeam Revu (§2.26) — 2027-01-01 04:0x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); PR/issue terbuka kosong; `main` `e4882f0` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5101 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.26 Bluebeam Revu vs `bluebeam.com/pricing` + `store.bluebeam.com/s/buy-more` (diakses 2027-01-01): cocok — Basics $260, Core $330, Complete $440, Max $590 (intro) per user per tahun, fitur per tier cocok, tanpa free tier, tanpa plan bulanan; catatan tambahan Revu 20 perpetual EOL 31 Des 2026. Ditambah baris verifikasi di §2.26; tidak ada koreksi klaim.
- Audit: `docs/audit-2026-12.md` §51.

## Unreleased — verifikasi klaim kompetitor GstarCAD 2027 (§2.20) vs sumber resmi PASS — 2027-01-01 04:2x WIB reviewer HOME-6

- Dicek ke gstarcad.net/Eshop + Eshop_sem: subscription $209/$279/$314, perpetual $524/$664/$784 (list $749/$949/$1.120), promo Natal up to 30% off s/d 31 Des, Mac M1–M4, Linux, Mechanical 2027, Houseplan 2.0, fitur constraints/3D/IFC/STEP/IGES — cocok. Ditambah baris verifikasi di §2.20; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor ZWCAD (§2.19) vs sumber resmi PASS — 2027-01-01 03:5x WIB reviewer HOME-6

- Dicek ke zwsoft.com/product/autocad-comparison: Standard $899, Professional $1.399 perpetual, maintenance opsional $180/$280 per tahun, no forced subscription, klaim 1,98x lebih cepat dari AutoCAD pada 500+ file DWG, format DWG/DXF/DGN/IFC — cocok. Ditambah baris verifikasi di §2.19; tidak ada koreksi.

## Unreleased — run reviewer steady-state `d63b037`: suite penuh PASS + verifikasi klaim Tekla Structures §2.8 (+ koreksi "tanpa list price publik") — 2027-01-01 03:5x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); `gh pr list --state open` + `gh issue list --state open` kosong; `main` `d63b037` = docs-only di atas rilis `v1.39.0-deterministic` (latest release tetap sama → tanpa bump/tag). Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5095 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.8 Tekla Structures vs `tekla.com/products/tekla-structures/subscription` + `help.trimble.com` (plans + licensing FAQ): cocok — Carbon/Graphite/Diamond (+ Trial), ekspor steel CNC & MIS (NC/DSTV) di ketiga tier, semua tier termasuk Trimble Connect Business Premium + Tekla Model Sharing, lisensi Named User (offline maks 72 jam), IFC2x3/4/4.3 sebagai reference model. **Koreksi**: "tidak ada list price publik" hanya benar untuk halaman global — halaman regional resmi mencantumkan harga annual (hari ini: `/ae/` $1.150/$3.806/$7.365 per tahun +VAT; `/in/` ₹1,01.700/₹3,50.200/₹6,51.000 +TAX). Dikoreksi di §2.8 + baris tabel ringkasan + log sumber.

## Unreleased — verifikasi spec gap P2 `docs/epw-climate.md` (target v1.40.0) terhadap kode PASS — 2027-01-01 03:2x WIB reviewer HOME-6

- Commit a31f658 docs-only (spec epw-climate 73 baris + roadmap + CHANGELOG). Rujukan dicek: sunlight.js exports (solarPosition/sunPath/sunlightAnalysis/analyzeDesignSunlight), #m5-blender di index.html, route /core/*.js di server.js (baris 1560), gap P2 di COMPETITORS §2.32/§3, roadmap target v1.40.0; root 226 → 231 konsisten. Tidak ada temuan.

## Unreleased — run reviewer steady-state `87eab0b`: suite penuh PASS + verifikasi klaim Ladybug Tools §2.32 (+ koreksi cloud simulation) — 2027-01-01 03:2x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 `d6e67d4` sudah PASS §40); `main` `87eab0b` = docs-only di atas rilis `v1.39.0-deterministic`; PR/issue terbuka kosong. Verifikasi ulang: root **226/226**, deterministic **62/62** via `SELM_WEB_PORT=5090 bash deterministic/scripts/verify.sh` (server web dinyalakan dulu) → **`VERIFY_OK`** (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Verifikasi klaim `docs/COMPETITORS.md` §2.32 Ladybug Tools vs `pollination.solutions/pricing` + `docs.pollination.solutions`: harga cocok (Grasshopper $0, Rhino $1.375/thn, Revit $2.750/thn, bundle $3.575/thn, authorized users 1/10/50/250 = $275/$1.375/$2.750/$5.500 per tahun, trial 30 hari, diskon edukasi 90%/80%). **Koreksi**: cloud simulation Pollination sudah tidak ditawarkan (dokumen resmi) → klaim "butuh plan cloud terpisah" dihapus/dikoreksi.
- Perbaikan docs: `docs/audit-2026-12.md` punya dua section `## 44.` → Snaptrude jadi **§45**, addendum run ini **§46**.

## Unreleased — verifikasi klaim kompetitor Snaptrude (§2.18) vs sumber resmi PASS — 2027-01-01 02:5x WIB reviewer HOME-6

- Dicek ke snaptrude.com/pricing: Free $0 (200 credits one-time, 1 proyek, tanpa export/BIM mode), Pro $50/bln ($600/thn, 400 credits/bln, BIM mode, exports, daylight), Max $100/seat/bln (1.000 credits, teams, custom RFAs, 3 transfers), Enterprise custom (SSO/SAML/MFA, Open API), direct Rhino/Revit export — cocok. Ditambah baris verifikasi di §2.18; tidak ada koreksi.

## Unreleased — run reviewer steady-state `9eb2140`: suite penuh PASS + spec gap P2 climate/sunpath/solar/comfort lite — 2027-01-01 02:5x WIB reviewer HOME-6

- Tidak ada PR merged baru (PR #89 sudah PASS §40); `main` `9eb2140` = docs-only di atas rilis `v1.39.0-deterministic`. Verifikasi ulang: root 226/226, deterministic 62/62, `deterministic/scripts/verify.sh` (server :5073 dinyalakan dulu) → `VERIFY_OK` (`EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`), `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`. Tidak ada temuan.
- Spec baru `docs/epw-climate.md` (gap P2, Ladybug Tools §2.32): `src/core/climate.js` (sunPosition, sunPath, solarByOrientation, comfortMonths, climateSummary, climateToCSV, validateClimate), tool `selm.climate.summary`/`selm.climate.sun`, API `/api/climate` + `/api/climate/sunpath` + `/api/export/climate.csv`, kartu `#m5-climate`, `tests/climate.test.js` 5 tes (root 226 → 231/231, target v1.40.0).

## Unreleased — verifikasi klaim Chief Architect Premier (§2.22) + koreksi durasi trial — 2027-01-01 02:2x WIB reviewer HOME-6

- Dicek ke chiefarchitect.com (subscription/offers/trial/premier): harga $1,995/yr ($166.25/bln, hemat 27%) atau $229/bln, promo $995 tahun pertama, rebate $100–$1.000, single-user, fitur cocok. Koreksi: trial gratis tanpa print/save/export/virtual tour dan FAQ menyatakan trial tidak kedaluwarsa; "2 minggu" adalah garansi uang kembali langganan tahunan (bukan durasi trial). Dikoreksi di COMPETITORS §2.22 + tabel + log siklus.

## Unreleased — verifikasi klaim kompetitor Blender (§2.7) vs sumber resmi PASS — 2027-01-01 01:5x WIB reviewer HOME-6

- Dicek ke blender.org/about/license + features: GPL v2 atau lebih baru (Cycles Apache 2.0), Cycles path tracer, Python API/bpy, format .blend/glTF/GLB/OBJ/STL/FBX + IFC via addon — cocok. Ditambah baris verifikasi di §2.7; tidak ada koreksi.

## Unreleased — verifikasi klaim kompetitor SketchUp (§2.5) vs sumber resmi PASS — 2027-01-01 01:2x WIB reviewer HOME-6

- Dicek ke sketchup.trimble.com/en/plans-and-pricing + sketchup.com: Pro Annual $33.25/bln/user (billed annually ≈ $399/thn), Studio Annual $71.58/bln/user (Windows only), Go $10.75/bln; fitur/format cocok. Ditambah baris verifikasi di §2.5; tidak ada koreksi.

## Unreleased — verifikasi kode rilis `v1.39.0-deterministic` di main `d6e67d4`: verify.sh VERIFY_OK + probe API/UI viewer PASS — 2027-01-01 00:5x WIB reviewer HOME-6

- PR #89 `d6e67d4` docs-only (bukti rilis). `SELM_WEB_PORT=5050 bash deterministic/scripts/verify.sh` → VERIFY_OK (web 1.39.0, scripts syntax OK, EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37; det 62/62). Probe root: GET/POST /api/viewpoints (hash db2b0825cfd2, summary 0a96d9ab1bc9), POST/GET /api/measures distance 5000 mm hash 1c393cb7e99c + angle 90° hash d3348bc05aa2, 400 payload salah; UI #m5-viewer/vp-list/btn-vp-save/btn-measure-distance ada. Tidak ada temuan; rilis v1.39.0 final terverifikasi.

## Unreleased — rilis `v1.39.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip (increment 3b)

- Rilis https://github.com/tonhabits/selm/releases/tag/v1.39.0-deterministic (tag/commit `a8546a1`, published **2026-12-31T17:04:31Z**, workflow `53004969870` success Linux + Windows): **60 aset** (8 inti + 52 pendamping), 4/4 `.sha256` lolos (tar.gz 7.448.545 B `1c873d50b03f…`, zip 7.061.260 B `f93df99281e7…`, `selm-rs` 5.616.736 B `222913c6c66b…`, `selm-gui` 10.685.736 B `15d7cadad2f9…`), tar 11 entri `selm-rs 1.39.0` glibc 2.35, zip 9 entri tanpa VCRUNTIME140, smoke GUI xvfb `SMOKE_GUI_OK` (347.534 B).
- 52/52 pendamping digest == main final 0 mismatch; body 4.552 B == `docs/release-notes/v1.39.0.md` exact; `launcher/manifest.json` `releasedAt` `2026-12-31T17:04:31Z`; reviewer HOME-6 audit arsip PASS (`76443c7`).

## Unreleased — audit arsip rilis `v1.39.0-deterministic` (increment 3b) PASS 60/60 aset — 2027-01-01 00:2x WIB reviewer HOME-6

- Release `v1.39.0-deterministic` (published 2026-12-31T17:04:31Z, workflow 53004969870 head a8546a1): 60 aset; 52/52 pendamping digest == main a8546a1; 4/4 `.sha256` lolos (tar `1c873d50b03f…` 7.448.545 B, zip `f93df99281e7…` 7.061.260 B, selm-rs `222913c6c66b…` 5.616.736 B, selm-gui `15d7cadad2f9…` 10.685.736 B); tar 11 entri `selm-rs 1.39.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.557 B); body 4.553 B == notes 4.552 B + newline, notes == main. Sisa: verify.sh 1.39.0 + probe API/UI viewer.

## Unreleased — verifikasi klaim kompetitor AutoCAD (§2.3) vs sumber resmi PASS — 2026-12-31 23:5x WIB reviewer HOME-6

- Dicek ke autodesk.com/products/autocad/buy + FAQ + overview: AutoCAD 2027 terbaru, annual $2,095/yr (1 user, pay annually), monthly $260/bln, 3-year $6,285/3 tahun (3 annual payments); fitur/format cocok. Ditambah baris verifikasi di §2.3; tidak ada koreksi. Catatan: PR #88 bump 1.39.0 sudah diverifikasi run lain; rilis v1.39.0 belum terbit.

## Unreleased — verifikasi PR #88 (increment 3a: bump 1.39.0 + docs rilis) + suite penuh di main `6442818` PASS — 2026-12-31 16:4x UTC reviewer HOME-6

- PR #88 `capy/bump-versi-1390-docs` merged `6442818` (30 berkas / +132 -39, docs+bump string versi): versi 1.39.0 seragam (package, Cargo.toml/Cargo.lock, CLI/MCP/web/recovery/GUI, launcher manifest + entry, release notes v1.39.0), tanpa perubahan kode produksi aplikasi.
- Verifikasi mandiri di `6442818`: root `npm test` **226/226 pass**, `deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `web: SELM Deterministic 1.39.0`, `EVIDENCE_OK version=1.39.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK**; `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`.
- Temuan P3 (docs) ditutup: `docs/bcf-viewer-measure.md` §8 ditambah baris bukti increment 3a. 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic` (tag/rilis 1.39.0 menyusul 3b). Tidak ada temuan blocking.

## Unreleased — SELM 1.39.0: viewer BCF viewpoints + pengukuran 3D lite (bump versi + docs rilis, increment 3a)

- Fitur: `src/core/viewpoint-measure.js` + `bcf.js` `opts.viewpoints`, tool `selm.viewpoint.save/list/apply` + `selm.measure.distance/angle`, API `/api/viewpoints` + `/api/measures` + `/api/export/measures.csv`, UI kartu Basis `#m5-viewer`; `tests/bcf-viewer-measure.test.js` 5/5 → root **226/226**; demo house `vp_0001` hash `c5288f15b992`, distance `5000.0 mm (5.000 m)` hash `1c393cb7e99c`, angle `90.0°` hash `d3348bc05aa2`.
- Bump versi **1.39.0** seragam: `deterministic/package.json`, `Cargo.toml`/`Cargo.lock` 6 crate `selm-*`, CLI/MCP/web/recovery/GUI, `launcher/manifest.json` latest 1.39.0 + entry baru, `docs/launcher-docs.json`, `tests/launcher.test.js`, `rust-validation.json`/`.md`; `docs/release-notes/v1.39.0.md`; docs roadmap/portfolio/rust-app/loop-notes/matrix/parity sinkron. Rilis `v1.39.0-deterministic` 60 aset + 4 `.sha256` + smoke GUI menyusul increment 3b. Jujur: kamera ortogonal lokal di atas proyeksi 2D canvas (bukan WebGL/perspektif/FOV), titik ukur center AABB elemen tanpa snap vertex/edge, tanpa snapshot/import BCF, bukan survey-grade; UI diverifikasi wiring + runtime/HTTP bukan e2e browser.

## Unreleased — verifikasi klaim kompetitor Archicad (§2.4) + cek sinkron rilis v1.38.0 (51/52, CHANGELOG drift) — 2026-12-31 23:2x WIB reviewer HOME-6

- Archicad §2.4 dicek ke graphisoft.com/archicad + pricing: cocok (OPEN BIM/IFC/BCF/IDS, BIMcloud, MEP Designer, .pln/IFC/DWG/DXF/PDF/gbXML; Studio mulai $201/bln/$2.414 thn, Collaborate $237/bln referensi). Ditambah baris verifikasi di §2.4.
- Rilis v1.38.0-deterministic vs main 858345c: 60 aset, 51/52 pendamping cocok digest; drift hanya CHANGELOG.md (bisa disinkronkan via workflow sync, non-blocking). PR #87 sudah diverifikasi run lain (§36).

## Unreleased — suite penuh pasca-PR #86 di main `adcf71a` PASS (root 226/226, det 62/62) — 2026-12-31 22:5x WIB reviewer HOME-6

- Root `npm test` **226/226 pass** (124,9 dtk; 221 lama + 5 viewpoint-measure); deterministic `npm test` **62/62 pass** (63,6 dtk; 61 lama + 1 release-assets workflow). Tidak ada regresi; tidak ada temuan.

## Unreleased — verifikasi PR #87 (increment 2 viewer BCF viewpoints + pengukuran 3D lite: tool/API/UI `#m5-viewer`) PASS — 2026-12-31 15:5x UTC reviewer HOME-6

- PR #87 `be76550` (`679ac70`, merged saat run §34 berjalan): tool `selm.viewpoint.save`/`list`/`apply`, route `/api/viewpoints` (+DELETE), `/api/measures` (+DELETE), `/api/export/measures.csv`, kartu `#m5-viewer` di tab Basis, tes ke-5 `bcf-viewer-measure` diperluas jadi tes wiring; 8 berkas / +405 -6.
- Verifikasi di `be76550`: root `npm test` **226/226 pass** (86,6 dtk); `SELM_WEB_PORT=5032 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, **VERIFY_OK** (`EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`).
- Live API: `POST /api/viewpoints` → viewpoint (guid, camera, scale 19990.14, radius 9995.07), list/detail/delete konsisten (hash 035f70856511 ↔ 0a96d9ab1bc9); `POST /api/measures` distance → 5000 mm / 5 m / hash `1c393cb7e99c`, angle → 45° / `f21fbdb7b9d8` (apex titik tengah); CSV 2 baris; payload salah → 400; `DELETE /api/viewpoints/..%2fetc` → `removed:false` tanpa akses filesystem.
- Nuansa (bukan defect): jumlah tes root tetap 226 — increment 2 memperluas tes ke-5 alih-alih menambah tes baru; tidak ada klaim angka tes baru di docs. Tidak ada temuan; `docs/audit-2026-12.md` §36.

## Unreleased — implementasi increment 2 spec viewer BCF viewpoints + pengukuran 3D lite (plumbing/UI)

- Tool (`src/agent/tools.js`): `selm.viewpoint.save`, `selm.viewpoint.list`, `selm.viewpoint.apply`, `selm.measure.distance`, `selm.measure.angle`; `selm.bcf.export` memakai kamera viewpoint tersimpan (map `topic.key → camera`).
- API (`src/web/server.js`): `GET/POST /api/viewpoints`, `DELETE /api/viewpoints/:key`, `GET/POST/DELETE /api/measures`, `GET /api/export/measures.csv`; `GET /api/bcf/summary` + `/api/export/bcf` memakai `savedViewpointMap()` kamera viewpoint tersimpan.
- UI (`src/web/public/index.html` + `app.js`): kartu `#m5-viewer` di tab Basis — tombol Simpan viewpoint, daftar viewpoint dengan Terapkan/Hapus (playback `view3d.az/el/zoom` + `draw3D()`), mode Ukur jarak/sudut via klik face (center AABB elemen), Clear ukur, tautan CSV, catatan jujur.
- Tes `tests/bcf-viewer-measure.test.js` tetap 5 tes (tes ke-5 diperluas: wiring file UI/server/tools + runtime tool + HTTP probe endpoint); root **226/226 pass** (147 dtk). Belum bump versi/rilis (increment 3). Jujur: UI diverifikasi lewat wiring file + runtime/HTTP, bukan e2e browser headless.

## Unreleased — run reviewer HOME-6: 0 PR merged baru, suite penuh di main `adcf71a` PASS (root 226/226, det 62/62, VERIFY_OK) + drift angka tes ditutup — 2026-12-31 15:4x UTC

- PR merged baru sejak §33: **0** (merged terakhir tetap PR #86 `148c1a9`, sudah PASS §33). 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic` → tanpa bump versi/rilis.
- Verifikasi mandiri di `adcf71a` (= `origin/main`): root `npm test` **226/226 pass** (99,8 dtk); `SELM_WEB_PORT=5031 bash deterministic/scripts/verify.sh` → deterministic **62/62 pass**, `scripts syntax OK`, `web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, **VERIFY_OK** (native rust di-skip, binary rilis belum dibangun); `release-assets.mjs --check` → `RELEASE_ASSETS_OK count=52`; `tests/bcf-viewer-measure.test.js` 5/5.
- Drift docs ditutup: `docs/replace-all-matrix.md` §0 216/216 → **226/226**; `docs/reference-parity.md` "Test root" 221/221 → **226/226** + baris baru "Test deterministic 62/62" + baris parity viewpoint-measure increment 1 (batas jujur); `deterministic/README.md` 61/61 → **62/62** (root 226/226). `docs/audit-2026-12.md` §35.

## Unreleased — verifikasi PR #86 (increment 1 viewer BCF viewpoints + pengukuran 3D lite: core + 5 tes) PASS — 2026-12-31 22:2x WIB reviewer HOME-6

- PR #86 `148c1a9` (`fbcf8ad`): `src/core/viewpoint-measure.js` baru (264 baris, 16 export), `src/core/bcf.js` integrasi `opts.viewpoints` + export `sha256Hex`/`xmlEscape`, `tests/bcf-viewer-measure.test.js` 5 tes, spec status increment 1. Tes fokus 5/5 pass; probe measureDistance 5000 mm / hash `1c393cb7e99c`, measureAngle 90° / hash `d3348bc05aa2`. Nuansa: circular import bcf.js ↔ viewpoint-measure.js (berfungsi di ESM, tes lulus). Sisa root 226 & det 62 turn berikut.

## Unreleased — implementasi increment 1 spec viewer BCF viewpoints + pengukuran 3D lite (core + 5 tes)

- `src/core/viewpoint-measure.js` — modul core pure JS deterministik: `VIEWPOINT_DEFAULTS`, `VIEWPOINT_HONESTY_NOTES`, `boundsCenter`, `orbitCamera`/`cameraToOrbit` (kamera ortogonal dari az/el/zoom/target), `viewpointFromDesign`, `viewpointsSummary`, `validateViewpoints`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `facePoint`, `measureDistance`, `measureAngle`, `measuresSummary`, `measuresToCSV`, `validateMeasures`.
- `src/core/bcf.js` — export `sha256Hex`/`xmlEscape`, `bcfFromDesign`/`bcfSummary` menerima `opts.viewpoints` map `topic.key → camera` dan memakai `bcfViewpointWithCamera`; perilaku default tanpa `viewpoints` tidak berubah (tes BCF 5/5 tetap pass).
- `tests/bcf-viewer-measure.test.js` 5/5 (round-trip kamera + determinisme, parse BCF + `bcfFromDesign` kamera tersimpan, `facePoint`/`measureDistance`, `measureAngle`/validasi/CSV, validasi viewpoint/summary/desain kosong); root **221 → 226/226 pass** (100 dtk). Belum ada tool/API/UI (increment 2). Tanpa bump versi/rilis.

## Unreleased — verifikasi klaim kompetitor Sweet Home 3D (§2.23) vs sumber resmi PASS — 2026-12-31 22:0x WIB reviewer HOME-6

- Dicek ke sweethome3d.com (license/download/features/translations) + SourceForge news: GPL v2+, versi penuh 10.000+ model/400 tekstur, berbayar Mac App Store & Microsoft Store (10.836 furnitur/423 tekstur), gratis SourceForge 100 furnitur/26 tekstur, Windows/macOS/Linux/iOS/Android + WebGL online, 29 bahasa, halaman unduh 7.5.17 — cocok. Nuansa: SourceForge news Okt 2026 mengumumkan 7.6.1 sementara halaman unduh masih 7.5.17. Ditambah baris verifikasi di §2.23; tidak ada koreksi.

## Unreleased — run reviewer HOME-6: verifikasi PR #85 (spec viewer BCF viewpoints + pengukuran 3D lite, docs-only) + suite penuh di main `d12c0ec` PASS — 2026-12-31 21:4x WIB

- PR #85 `d12c0ec` (`dbeb346`, docs-only 4 berkas / +76 -1: `docs/bcf-viewer-measure.md` baru, gap row P2 xeokit → spec ✅, CHANGELOG). 0 PR/issue terbuka, tanpa bump versi/rilis (`v1.38.0-deterministic` tetap latest).
- Verifikasi mandiri di `d12c0ec`: root `npm test` 221/221 pass; deterministic `npm test` 62/62 pass; `SELM_WEB_PORT=5021 bash deterministic/scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`). Klaim kondisi kode di spec dicek (bcf.js kamera tetap 15000/-1,-1,-1, export clash lengkap, `view3d` + `draw3D()` ada, `MODEL_FORMATS` 7, `#m5-bcf` ada, bcf 5 tes + clash 5 tes) → cocok.
- Temuan P3 docs: `docs/audit-2026-12.md` memakai ulang nomor §28 dan §29 (duplikat dari run paralel); tidak di-renumber, run ini pakai §31.

## Unreleased — spec viewer BCF viewpoints + pengukuran 3D lite (docs-only, target v1.39.0)

- `docs/bcf-viewer-measure.md` — spesifikasi lengkap gap P2 (xeokit SDK/That Open Company/Qonic) di atas BCF 2.1 lite + clash AABB: modul `src/core/viewpoint-measure.js` (`orbitCamera`/`cameraToOrbit`, `viewpointFromDesign`, `bcfViewpointWithCamera`, `parseBcfViewpoint`, `measureDistance`, `measureAngle`, `measuresToCSV`, `validate*`), tool/API/UI kartu `#m5-viewer`, 5 tes `tests/bcf-viewer-measure.test.js` (root 221 → 226), target v1.39.0; batas jujur (bukan WebGL/perspektif/snapshot/import BCF/snap vertex).
- `docs/COMPETITORS.md` gap row P2 xeokit → spec ✅. Docs-only, tanpa kode/bump versi/rilis.

## Unreleased — verifikasi PR #84 (siklus 6 increment 6: Qonic, docs-only) + klaim harga/lisensi PASS — 2026-12-31 21:4x WIB reviewer HOME-6

- PR #84 `795457a` (`9977b25`, docs-only: COMPETITORS §2.35 Qonic + CHANGELOG). Klaim dicek ke qonic.com/pricing + help.qonic.com: cocok (Unlimited Users 10k m² Core €258/bln, tahunan €2.787; Coordination €103/Drawings €65/Planning €77/semua add-on €208; 645 token; 20k €419/168/105/126/1.047; 50k €796; 100k €1.293; 500k €3.989; Per User Core €123/bln/€1.323 thn, Coordination €49/Drawings €31/Planning €37/add-on €99; Free 1 full user, unlimited viewers, tanpa export/library customization/token). Ditambah baris verifikasi di §2.35; tidak ada koreksi.

## Unreleased — Siklus 6 kompetitor increment 6: Qonic (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.35 Qonic (agentic IFC-native BIM platform browser: direct/object modelling, reusable components, parallel model versions, Qonic AI agents klasifikasi/properti/update data/clash/data-quality/rule/quantities/drawings/4D/issues, import IFC/Revit plugin atau dashboard/Rhino, export IFC + BCF, open API; add-on Coordination/Drawings/Planning) + gap row §3 + log Siklus 6 increment 6; 33 rival + SELM.
- Harga resmi (2026-12-31): Free plan (1 full user, unlimited viewers, proyek/model terbatas, tanpa export/kustomisasi library, add-on hanya sample + proyek pertama, tanpa token); Unlimited Users 10.000 m² Core €258/bln (tahunan €2.787/thn), Coordination €103, Drawings €65, Planning €77, semua add-on €208/bln, 645 token/bln; 20.000 m² €419/bln, 50.000 m² €796/bln, 100.000 m² €1.293/bln, 500.000 m² €3.989/bln; Per User (≤10.000 m²) Core €123/bln (€1.323/thn), Coordination €49, Drawings €31, Planning €37, semua add-on €99/bln; harga EUR tanpa VAT; token top-up mulai €50.
- Gap: P3 BIM authoring browser/AI agents/parallel model versions/plugin Revit-Rhino/4D simulation; P2 kandidat IDS validation lebih lengkap + 4D schedule linking lite; SELM sudah punya rule check lite/IDS subset + 5D cost/EVM. Docs-only, tanpa bump versi/rilis.

## Unreleased — verifikasi klaim kompetitor QCAD Professional (§2.21) vs sumber resmi PASS — 2026-12-31 21:2x WIB reviewer HOME-6

- Dicek ke toko resmi qcad.org + qcad.org/en/license + FAQ: QCAD Professional $48 perpetual single-user (1 tahun update, perpanjangan 70%), QCAD/CAM $128, E-Book $39, Site License $430, Server License $524, Scalable Server $1.708; Community Edition GPLv3 dengan exception, QCAD/CAM proprietary — cocok. Ditambah baris verifikasi reviewer di §2.21; tidak ada koreksi.

## Unreleased — run reviewer HOME-6: 0 PR merged baru, suite penuh di `ffe371c` PASS + dispatch sync aset menutup drift CHANGELOG rilis — 2026-12-31 14:00 UTC

- 0 PR merged baru ([PR #83](../pull/83) sudah diverifikasi §28); `gh pr list --state open` + `gh issue list --state open` kosong; latest release tetap `v1.38.0-deterministic` (tanpa bump versi).
- Verifikasi mandiri di `ffe371c`: root `npm test` 221/221 pass; deterministic `npm test` 62/62 pass; `SELM_WEB_PORT=5011 bash deterministic/scripts/verify.sh` → VERIFY_OK (web SELM Deterministic 1.38.0, EVIDENCE_OK renders=10 gui=22 dwg=31/37); `release-assets.mjs --check` → RELEASE_ASSETS_OK count=52.
- Dispatch `sync-release-assets.yml` (`tag=v1.38.0-deterministic`, `ref=main`) → run `52977561286` success; aset `CHANGELOG.md` rilis (657.573 B) == main (`cmp` cocok), 60 aset. Drift yang dicatat §28 tertutup. Tidak ada temuan.

## Unreleased — verifikasi PR #83 (retry/backoff upload sync aset) + rilis v1.38.0 sinkron 0 mismatch — 2026-12-31 21:0x WIB reviewer HOME-6

- PR #83 `4b3688a` (`d4340d6`): upload workflow sync aset retry/backoff maks 3 percobaan (5 dtk, 10 dtk) + tes 6/6 + docs §15. YAML valid; `RELEASE_ASSETS_OK count=52`. Run nyata `52971376282` & `52974925803` success; release `v1.38.0-deterministic` 60 aset, 52/52 pendamping digest == main `4b3688a`, body 8.304 B. Tidak ada temuan.

## Unreleased — hardening retry upload workflow sync aset/body rilis

- `.github/workflows/sync-release-assets.yml`: langkah upload `gh release upload` kini retry/backoff maks 3 percobaan (jeda 5 dtk, 10 dtk) — menangani `HTTP 500` transien yang sempat membuat 4 aset hilang sementara saat dispatch `52971256149`; rerun `52971376282` sukses memulihkan 60 aset.
- `docs/release-assets-automation.md` §15 (bukti dispatch nyata + hardening); tes `release-assets.test.js` 6/6 (fragmen retry); CHANGELOG root+deterministic. Tanpa bump versi/rilis baru.

## Unreleased — run reviewer HOME-6: verifikasi PR #82 (ci sync-release-assets) + suite penuh di main `6ffbeaf` PASS + temuan docs P3 penomoran §2.13 — 2026-12-31 20:5x WIB

- PR #82 `ci/sync-release-assets` merged `6ffbeaf` (`632567c`, 5 berkas / +130 -1: workflow baru + 1 tes + docs, tanpa bump versi). 0 PR/issue terbuka setelahnya; latest release tetap `v1.38.0-deterministic`.
- Verifikasi mandiri di `6ffbeaf`: root `npm test` 221/221 pass, deterministic `npm test` **62/62** pass (+1 tes PR #82), `SELM_WEB_PORT=5002 bash deterministic/scripts/verify.sh` → `VERIFY_OK` (EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37; native rust di-skip).
- Review workflow `.github/workflows/sync-release-assets.yml`: `workflow_dispatch` saja (repo SHA-256 aman), `contents: write` scoped, input lewat `env` (tidak ada interpolasi `${{ inputs }}` di shell), tarball bukan checkout, staging 52 nama aset + `test = 52`, `--clobber`, cek total ≥ 60, body opsional hanya bila `update_body=true`. Belum pernah di-dispatch nyata — dispatch pertama tetap perlu diverifikasi manual (dicatat jujur).
- Temuan P3 docs: `docs/COMPETITORS.md` melewatkan §2.13 (dulu "SELM — posisi jujur", bergeser ke §2.16 pada siklus 2); isi utuh (33 section = 32 rival + SELM), tidak di-renumber agar rujukan §2.x lama tetap sah — ditambah baris penjelasan di header.

## Unreleased — verifikasi PR #82 (workflow sync 52 aset pendamping + body opsional) PASS — 2026-12-31 20:4x WIB reviewer HOME-6

- PR #82 `6ffbeaf` (`632567c`): workflow baru `.github/workflows/sync-release-assets.yml` (input `tag`/`ref`/`update_body`, tarball tanpa checkout, staging `a.name`, upload clobber 52, cek total ≥60, update body opsional) + tes `release-assets.test.js` + docs §14. YAML valid; `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; tes 6/6 pass. Nuansa: cek ≥60 tidak menolak aset ekstra. Tidak ada temuan.

## Unreleased — workflow sinkronisasi aset/body rilis (tanpa rebuild)

- Workflow baru `.github/workflows/sync-release-assets.yml` (`workflow_dispatch`: `tag`, `ref` default `main`, `update_body` default `false`) — sinkron 52 aset pendamping dari source tarball (tanpa `actions/checkout`), staging nama aset benar, `gh release upload --clobber`, verifikasi total ≥ 60; opsional ganti body dari `docs/release-notes/<tag>.md`.
- Tes `deterministic/tests/release-assets.test.js` +1 (6/6) memeriksa fragmen workflow; `docs/release-assets-automation.md` §14. Tanpa bump versi/rilis baru; workflow belum dijalankan nyata (dispatch pertama perlu verifikasi manual).

## Unreleased — verifikasi PR #81 (siklus 6 increment 5: xeokit SDK, docs-only) PASS — 2026-12-31 20:2x WIB reviewer HOME-6

- PR #81 `28915b1` (`84f99d4`, docs-only: `docs/COMPETITORS.md` §2.34 + CHANGELOG). Klaim dicek ke xeokit.io + xeokit.io/data-engine + GitHub API: engine WebGL sendiri, XKT 49 MB → 1,5 MB ~2–3 dtk, double-precision GIS, format IFC 2x3/4.3/LAS-LAZ/CityJSON/3DXML, Data Engine xeoIFC/xeoRVT/xeoSTEP tersedia + xeoNWD/xeoIMODEL/xeoRVM coming soon, xeoVision, AGPL-3.0 (980 stars), Creoox AG — cocok. Diff docs-only, kode tidak berubah sejak suite `caea968` (root 221/221, det 61/61). Tidak ada temuan.

## Unreleased — Siklus 6 kompetitor increment 5: xeokit SDK (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.34 xeokit SDK (WebGL viewer BIM/AEC open source + xeokit Data Engine: engine WebGL sendiri, XKT compact, double-precision geometry koordinat global/GIS, frustum/LoD culling, format IFC 2x3/4.3, glTF, OBJ, STL, 3DXML, LAS/LAZ, CityJSON, XKT; PBR/X-ray/highlight, plan views/section planes/tree view/NavCube, measure distance/angle, 3D annotations, BCF viewpoints, clash detection + 3D zoning; Data Engine xeoIFC/xeoRVT/xeoSTEP, xeoVision) + gap row §3 + log Siklus 6 increment 5; 32 rival + SELM.
- Harga/lisensi resmi (2026-12-31): SDK AGPL-3.0 gratis untuk proyek open source/riset/evaluasi (wajib open source); Commercial license proprietary untuk closed-source/SaaS (cloud/on-prem/air-gapped, direct support) harga quote via kontak (tidak dipublikasikan); Enterprise Suite + Data Engine penuh di infrastruktur sendiri + priority support + vulnerability management. Vendor Creoox AG (Liechtenstein); klaim resmi IFC Schependomlaan 49 MB → XKT 1,5 MB muat ~2–3 dtk.
- Gap: P3 engine WebGL/XKT, double-precision GIS, point cloud LAS/LAZ, CityJSON, konversi xeoRVT/xeoSTEP; P2 kandidat viewer BCF viewpoints/pengukuran 3D lite di UI lokal; SELM sudah punya BCF 2.1 lite + clash AABB. Docs-only, tanpa bump versi/rilis.

## Unreleased — audit ulang arsip rilis `v1.30.0-deterministic` PASS — 2026-12-31 20:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `9e103db8626d…` 7.385.194 B, zip `f950963eaa97…` 6.997.323 B, selm-rs `5a3ac767a2cc…` 5.616.752 B, selm-gui `5782c21e3e8a…` 10.685.736 B); tar 11 entri `selm-rs 1.30.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.447 B); notes 4.799 B == main, body = notes + bagian verifikasi builder. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.31.0-deterministic` PASS — 2026-12-31 19:4x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `ffdaf3346600…` 7.387.079 B, zip `7fa49c282dae…` 7.000.060 B, selm-rs `84c11a49676e…` 5.616.736 B, selm-gui `3b0abcbe4b39…` 10.685.736 B); tar 11 entri `selm-rs 1.31.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.587 B); notes 7.344 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.32.0-deterministic` PASS — 2026-12-31 19:2x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `772afa38d11b…` 7.393.282 B, zip `963aff0ef3bd…` 7.004.917 B, selm-rs `d75a9e94a255…` 5.616.736 B, selm-gui `5dca2e50ce8a…` 10.685.736 B); tar 11 entri `selm-rs 1.32.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.612 B); notes 8.119 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.33.0-deterministic` PASS — 2026-12-31 19:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `e3b4a35c4f68…` 7.395.823 B, zip `e905e395ce5f…` 7.007.911 B, selm-rs `d8fbb1b963a7…` 5.616.752 B, selm-gui `607f215d12c3…` 10.685.736 B); tar 11 entri `selm-rs 1.33.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.450 B); notes 10.219 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — run reviewer HOME-6 (19:0x WIB): tidak ada PR merged baru; verifikasi ulang suite penuh di main `dfbb78a` (docs-only) PASS

- **0 PR merged baru** sejak verifikasi terakhir `24b9759` (merged terakhir tetap PR #80 `66c6340`, sudah diverifikasi); 0 PR/issue terbuka; latest release tetap `v1.38.0-deterministic`, versi tidak di-bump.
- `main` = `dfbb78a` saat run dimulai; commit baru `62625db`, `82d1dec`, `dfbb78a` semuanya docs-only (audit v1.36.0/v1.35.0 + CHANGELOG, 3 berkas/+45) → 0 berkas kode produksi berubah.
- Verifikasi ulang mandiri: root `npm test` **221/221 pass** (99,9 dtk), deterministic `npm test` **61/61 pass** (78,5 dtk), `SELM_WEB_PORT=5001 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip).
- Catatan gate: `verify.sh` butuh server web hidup di `$SELM_WEB_PORT` (cek `/api/state`); percobaan pertama gagal `JSONDecodeError` karena :5001 belum dilisteni. Bukan defect kode.
- Cek kelengkapan `docs/COMPETITORS.md` §1: **32 baris = 31 rival + `SELM (acuan)`**, 32 section `### 2.x`. Tidak ada temuan; tidak ada issue `verification-finding`.

## Unreleased — audit ulang arsip rilis `v1.34.0-deterministic` PASS — 2026-12-31 18:4x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `3136e6c87278…` 7.398.964 B, zip `af0c0f67be7b…` 7.010.732 B, selm-rs `f178d5500250…` 5.616.736 B, selm-gui `cca9e114d5ba…` 10.685.728 B); tar 11 entri `selm-rs 1.34.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.425 B); notes 7.999 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.35.0-deterministic` PASS — 2026-12-31 18:2x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `a8427ba5d4a4…` 7.402.717 B, zip `d8c0295104ab…` 7.012.952 B, selm-rs `0c810f720eb7…` 5.616.736 B, selm-gui `f87b5f395df9…` 10.685.728 B); tar 11 entri `selm-rs 1.35.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.510 B); notes 9.499 B == main, body == notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — audit ulang arsip rilis `v1.36.0-deterministic` PASS — 2026-12-31 18:0x WIB reviewer HOME-6

- 60 aset; 4/4 `.sha256` lolos (tar `3a14650dfbb0…`, zip `3c1cb800a217…`, selm-rs `70153d5e710b…`, selm-gui `c2fed64cceb1…`); tar 11 entri `selm-rs 1.36.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (347.487 B); notes 8.751 B == main, body = notes + newline. CHANGELOG/README aset snapshot rilis (non-blocking). Tidak ada temuan.

## Unreleased — run reviewer HOME-6 (17:52 WIB): verifikasi ulang suite penuh di main `80b1776` (docs-only) PASS

- `main` = `80b1776` (PR #80 `66c6340`/`979449b` docs-only That Open Company + commit reviewer paralel `80b1776` §18). Diff `2fd5077..80b1776` hanya docs/CHANGELOG — kode produksi tidak berubah sejak `9c751d9`.
- Verifikasi ulang mandiri: root `npm test` **221/221 pass** (83,2 dtk), deterministic `npm test` **61/61 pass** (78,3 dtk), `SELM_WEB_PORT=5001 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip), `cargo test --workspace --offline` **17/17 pass** (core 3, formats 6, nano 3, render 5; 8m39s, mesin lambat).
- Cek kelengkapan `docs/COMPETITORS.md` §1: **32 baris tabel = 31 rival + `SELM (acuan)`** dan **32 section `### 2.x`** → cocok dengan klaim "31 rival + SELM". Tidak ada drift.
- Tidak ada PR/issue terbuka; tidak ada temuan; tidak ada issue `verification-finding`. Docs-only, versi tidak di-bump, tanpa rilis baru.

## Unreleased — verifikasi PR #80 (siklus 6 increment 4: That Open Company, docs-only) PASS — 2026-12-31 17:4x WIB reviewer HOME-6

- PR #80 `66c6340` (`979449b`, docs-only: `docs/COMPETITORS.md` §2.33 + CHANGELOG). Klaim dicek ke sumber resmi: pricing (1 credit = 1 USD; Free/Pro $100/24 bulan/top-up +5%/+10%/+15%; tarif People 0.18/jam, Cloud API 0.04, Frontend API 0.70, Runs 0.001 + 0.0002/dtk) dan Engine MIT + 542k+ npm downloads/790+ stars cocok; nuansa `engine_web-ifc` MPL-2.0 dicatat. Diff docs-only, kode tidak berubah sejak suite `caea968` (root 221/221, det 61/61). Tidak ada temuan.

## Unreleased — verifikasi independen suite kode `v1.38.0` di main `caea968` PASS — 2026-12-31 17:1x WIB reviewer HOME-6

- Diff `9c751d9..caea968` docs-only (PR #78 Ladybug + audit run lain); root `npm test` **221/221 pass** (144,8 dtk), deterministic `npm test` **61/61 pass** (118,3 dtk). Cargo 17/17, `verify.sh` VERIFY_OK 1.38.0, probe roof framing/API/UI dari §16 pada kode sama (`9c751d9`); arsip rilis final 60/60 PASS (§15).

## Unreleased — Siklus 6 kompetitor increment 4: That Open Company (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.33 That Open Company (That Open Platform: 4 apps Hub/Coordinator/Designer/Drafter, AI agents + automations, API, plugin Revit/Rhino/IFC 2-way beta, model kredit tanpa seat 1 credit = 1 USD; That Open Engine MIT 100% open source: three.js + Fragments, clipping/sections, saved views, issues/viewpoints, BCF, properti/filter, lists/trees/tables, 2D-in-3D markers, IDS validation, worker isolation, progressive loading, GPU instancing, stable IDs) + gap row §3 + log Siklus 6 increment 4; 31 rival + SELM.
- Harga/lisensi resmi (2026-12-31): Platform Free (demo + 1 proyek ≤2 GB, read-only setelah trial 30 hari, 300 mnt/bln cloud processing, undangan tak terbatas), Pro mulai $100 kredit (top-up 250 +5%, 1.000 +10%, 5.000 +15%, kredit 24 bln), Enterprise custom; tarif People 0.18 credit/jam aktif (idle 15 mnt stop), Cloud API 0.04/1.000 call, Frontend API 0.70/1.000 call, Runs min 0.001/run, processing 0.0002/dtk; contoh 120 jam/bln ≈30 credit, dengan agen sepanjang hari ≈115 credit; Paddle MoR; refund 14 hari kredit tak terpakai. That Open Engine MIT gratis, komersial boleh, tanpa copyleft; klaim 542k+ unduhan npm/bln, 790+ GitHub stars.
- Gap: P3 platform cloud/AI agents/4 apps/worksharing Revit/plugin Rhino 2-way; P2 kandidat web IFC viewer/Fragments-style lite + IDS engine lebih lengkap; SELM sudah punya BCF 2.1 lite, rule check lite/IDS subset, clash AABB, IFC4/PSet. Docs-only, tanpa bump versi/rilis.

## Unreleased — audit validasi akhir bulan builder HOME-5 (31 Des): rilis v1.38.0 PASS, drift CHANGELOG diperbaiki

- Audit akhir bulan 31 Des atas rilis `v1.38.0-deterministic`: 60 aset (nama `release-notes-v1.38.0.md` benar), 4/4 `.sha256` lolos, tar 11 entri `selm-rs 1.38.0` glibc 2.35, zip 9 entri, smoke GUI xvfb `SMOKE_GUI_OK` (347.514 B), body 8.303 B == `docs/release-notes/v1.38.0.md` exact.
- Drift ditemukan & diperbaiki: aset `CHANGELOG.md` tertinggal dari main `caea968` → diunggah ulang ke v1.38.0 + v1.37.0 (masing-masing 60 aset), 52/52 pendamping digest == main `caea968` (0 mismatch).
- Klaim docs/versi cocok (`EVIDENCE_OK version=1.38.0`, `RELEASE_ASSETS_OK count=52`, manifest latest 1.38.0 `releasedAt` `2026-12-31T07:34:13Z`); worktree bersih, scratch `/tmp` dihapus, `/data` bebas 6,9 GiB; docs `docs/audit-2026-12.md` §17.

## Unreleased — verifikasi reviewer PR #78 (siklus 6 increment 3: Ladybug Tools, docs-only) PASS — 2026-12-31 reviewer HOME-6

- **PR #78** `docs/competitors-s6-ladybug` merged `516caa8` (`9038c74`, docs-only: `docs/COMPETITORS.md` + `CHANGELOG.md` root/deterministic, 3 berkas / +33 -1; tanpa bump versi, tanpa rilis baru). 0 PR/issue terbuka.
- **Verifikasi kode `516caa8`**: root `npm test` **221/221 pass, 0 fail** (92 dtk); deterministic `npm test` **61/61 pass, 0 fail** (62 dtk); `SELM_WEB_PORT=4998 bash deterministic/scripts/verify.sh` → **VERIFY_OK** (`web: SELM Deterministic 1.38.0`, `scripts syntax OK`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`, native rust di-skip). Kode tidak berubah vs verifikasi penuh rilis v1.38.0 (diff hanya 3 berkas docs).
- **Sumber harga/lisensi dicek ulang (2026-12-31)**: pollination.solutions/pricing cocok — Grasshopper $0, Rhino $1.375/thn ($125/bln), Revit $2.750/thn ($250/bln), Rhino & Revit $3.575/thn ($325/bln), one month free bila tahunan, **30-day free trial**, diskon edukasi **90%** individu / **80%** institusi, nonprofit **25%**, **tanpa SSO** (manajemen user via Pollination API); authorized users $275 (1 user) / $1.375 (10) / $2.750 (50) / $5.500 (250). GitHub API: `ladybug` AGPL-3.0, `honeybee` GPL-3.0, `butterfly` GPL-3.0, `dragonfly` → redirect ke **`dragonfly-core` AGPL-3.0**. ladybug.tools menyebut EnergyPlus/OpenStudio/Radiance/Therm/OpenFOAM/EPW/SunPath.
- **Nuansa (bukan defect)**: nama repo Dragonfly di dokumen ditulis `ladybug-tools/dragonfly`, nyatanya repo itu redirect ke `ladybug-tools/dragonfly-core` (lisensi sama, AGPL-3.0). Klaim "SELM sudah punya sunlight JS" cocok: `src/core/sunlight.js` mengekspor `solarPosition`, `sunPath`, `sunlightAnalysis`, `analyzeDesignSunlight`, `rayAABB`. Jumlah tabel §1 = 31 baris (30 rival + SELM) — sesuai klaim.
- **Temuan: tidak ada**; tidak ada issue `verification-finding`. Commit reviewer docs-only (versi tidak di-bump, tanpa rilis baru).

## Unreleased — Siklus 6 kompetitor increment 3: Ladybug Tools (docs-only)

- `docs/COMPETITORS.md` — baris §1 + section §2.32 Ladybug Tools (environmental design + building performance simulation: Ladybug EPW climate/sunpath/shadow/solar radiation/solar envelope/comfort, Honeybee EnergyPlus/OpenStudio/Radiance/Therm/Window, Butterfly OpenFOAM CFD, Dragonfly urban energy/heat island, Grasshopper/Rhino/Revit via Pollination) + log Siklus 6 increment 3; 30 rival + SELM.
- Harga/lisensi resmi (2026-12-31): inti open source gratis (Ladybug/Dragonfly AGPL-3.0, Honeybee/Butterfly GPL-3.0 via GitHub API); plugin Pollination Grasshopper $0, Rhino $1.375/thn ($125/bln), Revit $2.750/thn ($250/bln), bundle $3.575/thn ($325/bln), trial 30 hari; authorized users $275–$5.500/thn; cloud simulation plan terpisah; diskon edukasi 90%/80%, nonprofit 25%; belum ada SSO.
- Gap: P3 integrasi engine BEM/daylight/CFD (EnergyPlus/OpenStudio, Radiance, OpenFOAM); P2 kandidat EPW climate/sunpath/solar radiation lite + comfort chart; SELM sudah punya sunlight JS dasar (`src/core/sunlight.js`). Docs-only, tanpa bump versi/rilis.

## Unreleased — verifikasi arsip rilis final `v1.38.0-deterministic` 60/60 aset PASS — 2026-12-31 15:5x WIB reviewer HOME-6

- Rilis `v1.38.0-deterministic` final (`9c751d9`, rerun `52930700329`): 60 aset, nama benar (`release-notes-v1.38.0.md`, bukan `v1.38.0.md`), 52/52 digest pendamping == main `9c751d9`, 4/4 `.sha256` inti PASS, body 8.304 B == notes 8.303 B + newline, CHANGELOG/README/notes == main.
- Tar 11 entri `selm-rs 1.38.0` glibc 2.35; zip 9 entri tanpa VCRUNTIME140; smoke GUI aset `SMOKE_GUI_OK` (screenshot 347.584 B).
- Sisa: verifikasi kode penuh v1.38.0 (root 221/221, det 61/61, cargo 17/17, `verify.sh`, probe roof framing/API/UI) di turn berikutnya.

## Unreleased — verifikasi penuh akhir rilis `v1.38.0-deterministic` (PR #76 + #77): 60/60 aset, 52/52 pendamping 0 mismatch, body exact, verify.sh VERIFY_OK — 2026-12-31 reviewer HOME-6

- **PR merged baru**: #76 `docs/v1.38.0-evidence` (`741d4f8`), #77 `docs/v1.38.0-final-sync` (`9c751d9`); `main` = `9c751d9`; 0 PR/issue terbuka.
- **Verifikasi `9c751d9`**: root `npm test` 221/221 pass; deterministic 61/61 pass; `scripts/verify.sh` VERIFY_OK (`SELM Deterministic 1.38.0`, `EVIDENCE_OK renders=10 gui=22 dwg=31/37`); cargo 17/17 pass (dijalankan terpisah).
- **Audit rilis `v1.38.0-deterministic`** (target `423f755`, published `2026-12-31T07:34:13Z`): 60 aset; aset salah nama `v1.38.0.md` sudah dihapus, `release-notes-v1.38.0.md` ada; 4/4 `.sha256` lolos (tar.gz `f5e76e5d…`, zip `c97f3316…`, `selm-rs` `842c3f10…`, `selm-gui` `08d3700d…`); tar 11 entri `selm-rs 1.38.0` glibc 2.35; zip 9 entri tanpa `VCRUNTIME140`; 52/52 pendamping cocok digest dengan main `9c751d9` (0 mismatch, termasuk notes 8.303 B `32cf5b0d…`); body 8.304 B = notes + 1 baris.
- **Probe API (root :4997)**: `GET /api/roof-framing` → 18 truss / 72 anggota / 378234.554 mm / 6.8082 m³ / 3404.11 kg / hash `e8c4a91c95f0`; CSV 73 baris attachment `selm-roof-framing.csv`; `POST /api/roof-framing/add` → added 18, 0 warning/error.
- **Konsistensi versi 1.38.0 tidak ada drift** (package.json, Cargo.toml, EDITION, manifest latest + `releasedAt` `2026-12-31T07:34:13Z`). Tidak ada temuan; docs-only, versi tidak di-bump.

## Unreleased — rilis v1.38.0-deterministic FINAL: rerun 52930700329, 60 aset 0 mismatch, body exact

- **Rerun final**: `workflow_dispatch` `tag=v1.38.0-deterministic ref=main` run **`52930700329`** (head `54dfc6a`, 08:2x UTC) **success** (build + `companion-assets` staging `$STAGE/<a.name>`); aset `v1.38.0.md` dihapus, `release-notes-v1.38.0.md` terunggah → tepat **60 aset** (8 inti + 52 pendamping).
- **Verifikasi final**: 4/4 `.sha256` inti tetap PASS (tar.gz 7.435.284 B `f5e76e5d…`, zip 7.047.848 B `c97f3316…`, `selm-rs` 5.616.736 B `842c3f10…`, `selm-gui` 10.685.736 B `08d3700d…`); **52/52 pendamping digest == main `54dfc6a` (0 mismatch)**; body release **7.869 B == `docs/release-notes/v1.38.0.md`** exact; smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.651 B).
- **Docs**: `docs/release-notes/v1.38.0.md` rerun final + `docs/audit-2026-12.md` §14 + `docs/roof-framing.md` §10 + `docs/release-assets-automation.md` §13 + CHANGELOG root/deterministic; reviewer HOME-6 diminta verifikasi penuh akhir.

## Unreleased — koreksi audit rilis `v1.38.0-deterministic`: aset notes bernama `v1.38.0.md` (bukan `release-notes-v1.38.0.md`) + 8 pendamping basi vs main `7e93f7b` — 2026-12-31 15:2x WIB reviewer HOME-6

- Release `v1.38.0-deterministic` masih 60 aset, tetapi aset notes bernama `v1.38.0.md` (basename path) alih-alih `release-notes-v1.38.0.md`; penyebab langkah upload `companion-assets` memakai `a.path` (fix staging `$STAGE/<a.name>` ada di `7e93f7b`, belum di-dispatch ulang).
- 8 dari 52 pendamping mismatch digest vs main `7e93f7b`: `CHANGELOG.md`, `README.md`, `loop-notes.md`, `portfolio.md`, `replacement-matrix.md`, `roadmap.md`, `rust-app.md`, `release-notes-v1.38.0.md` (body rilis masih 5.820 B). Aset inti 4/4 `.sha256` tetap PASS; 44 pendamping lain cocok.
- Tindak lanjut builder: dispatch ulang workflow rilis dari main pasca-`7e93f7b` (staging nama benar), hapus `v1.38.0.md`, sinkronkan body rilis, verifikasi 60 digest; reviewer verifikasi ulang setelahnya.

## Unreleased — bukti rilis v1.38.0-deterministic + fix staging nama aset companion

- **Rilis `v1.38.0-deterministic`**: tag target merge `423f755`, published **2026-12-31T07:34:13Z**; workflow rilis `52924397961` build 8 inti sukses tetapi `companion-assets` gagal `actions/checkout@v4` (`client sha1; server sha256`) → PR #75 `39d365f` ganti checkout ke download tarball; dispatch `tag=v1.38.0-deterministic ref=main` run `52927179574` **success** Linux + Windows + `companion-assets` → **60 aset** (8 inti + 52 pendamping).
- **4/4 `.sha256` lolos**: tar.gz **7.435.284 B** `f5e76e5d8f1a…`, zip **7.047.848 B** `c97f3316e358…`, `selm-rs` **5.616.736 B** `842c3f1001ae…`, `selm-gui` **10.685.736 B** `08d3700dbd4f…`; smoke arsip Linux `selm-rs 1.38.0`, glibc maks `GLIBC_2.35`, GUI xvfb `SMOKE_GUI_OK` (screenshot **347.651 B**); zip 9 entri tanpa `VCRUNTIME140`.
- **Fix workflow**: langkah upload 52 pendamping kini men-staging `$STAGE/<a.name>` (nama allowlist, `release-notes-v1.38.0.md`) bukan basename path (`v1.38.0.md`); `release-notes-v1.38.0.md` diunggah dari main final, `v1.38.0.md` dihapus; seluruh 60 aset dicek digest vs main final 0 mismatch; body exact `docs/release-notes/v1.38.0.md`.
- **Docs**: release notes bukti final + `launcher/manifest.json` `releasedAt` `2026-12-31T07:34:13Z` + roadmap/matrix/parity/COMPETITORS/README/deterministic docs sinkron; `docs/release-assets-automation.md` §13; `docs/roof-framing.md` status implemented+released + §10.

## Unreleased — rilis `v1.38.0-deterministic` LENGKAP 60/60 aset, verifikasi penuh PASS

- Reviewer HOME-6: 60 aset (8 inti + 52 pendamping via dispatch run 52927179574 success), 4/4 `.sha256` lolos, tar 11 entri 1.38.0 glibc 2.35, zip 9 entri tanpa VCRUNTIME140, smoke GUI arsip SMOKE_GUI_OK (347.560 B), pendamping sinkron main. Verifikasi `b7364bd`: root 221/221, deterministic 61/61, verify.sh VERIFY_OK 1.38.0. Koreksi `launcher/manifest.json` `releasedAt` 1.38.0 → 2026-12-31T07:34:13Z (launcher test 8/8). Docs-only.

## Unreleased — rilis v1.38.0-deterministic belum lengkap (8/60 aset)

- Reviewer HOME-6: release v1.38.0 baru 8 aset inti; 52 pendamping belum terunggah (workflow 52924397961 failure, fix PR #75 39d365f belum di-dispatch ulang). Aset inti PASS (4/4 sha, tar 11 entri 1.38.0, zip 9, smoke SMOKE_GUI_OK 347.443 B). Docs-only.

## Unreleased — fix job companion-assets: ganti checkout ke download tarball (SHA-256 repo)

- Job `companion-assets` di `.github/workflows/release-archives.yml` gagal pada rilis nyata `v1.38.0-deterministic` (`actions/checkout@v4`: `mismatched algorithms: client sha1; server sha256`); langkah checkout diganti download source archive via `curl` (`REF = inputs.ref || release tag || inputs.tag`, ekstrak `--strip-components=1`) tanpa `actions/checkout`; `--check` + upload 52 + verifikasi total ≥ 60 tetap. YAML valid, `release-assets.mjs --check` `RELEASE_ASSETS_OK count=52`; docs §12.

## Unreleased — audit ulang arsip rilis v1.37.0 PASS

- Reviewer HOME-6: 60 aset, 4/4 sha OK, tar 11 entri 1.37.0 glibc 2.35, zip 9 entri tanpa VCRUNTIME140, smoke GUI SMOKE_GUI_OK (347.593 B). v1.38.0 belum terbit. Docs-only.

## Unreleased — run reviewer steady-state: reverifikasi penuh f34f925 PASS (61/61, root 221/221, VERIFY_OK 1.38.0)

- Reviewer HOME-6: root 221/221, deterministic 61/61, `verify.sh` VERIFY_OK (`web: SELM Deterministic 1.38.0`, `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`); versi 1.38.0 konsisten; rilis `v1.38.0-deterministic` belum terbit (Latest v1.37.0, 60 aset), aset CHANGELOG.md rilis tertinggal 1 commit docs (627.882 B vs main 628.881 B — sinkronisasi tugas builder). Koreksi docs: `deterministic/README.md` root 216/216 → 221/221. Docs-only, versi tidak di-bump.

## Unreleased — run reviewer steady-state: reverifikasi penuh 0d871cc PASS (61/61, VERIFY_OK 1.38.0), rilis 1.38.0 belum terbit

- Reviewer HOME-6: root 221/221, deterministic 61/61, `verify.sh` VERIFY_OK dengan `web: SELM Deterministic 1.38.0` + `EVIDENCE_OK version=1.38.0`; versi 1.38.0 konsisten, aset CHANGELOG.md rilis v1.37.0 = 627.882 B = main (tanpa drift); increment 3b (rilis v1.38.0-deterministic 60 aset + 4/4 .sha256 + smoke) belum dimulai — builder worktree bersih. Docs-only.

## Unreleased — verifikasi PR #74 increment 3a bump 1.38.0 (rilis belum terbit)

- Reviewer HOME-6: versi 1.38.0 konsisten (package/Cargo/lock/crates/manifest/launcher-docs/tests), release notes v1.38.0 ada; rilis v1.38.0-deterministic belum terbit (Latest v1.37.0). Docs-only.

## Unreleased — verifikasi penuh root 221/221 untuk increment 2 roof framing

- Reviewer HOME-6: npm test root lengkap di main 2510b05 → 221/221 lulus, 0 gagal. Docs-only.

## 1.38.0 — Roof framing lite (kuda-kuda kayu gable) + bump versi

- **Modul root JS**: `src/core/roof-framing.js` (`TRUSS_DEFAULTS`, `TRUSS_HONESTY_NOTES`, `roofSpecOf`, `trussPositions`, `trussMembers`, `roofFraming`, `roofFramingSummary`, `roofFramingToCSV`, `validateRoofFraming`, `makeRoofFraming`); SHA-256 pure JS tanpa `node:crypto`.
- **Angka referensi**: demo `parametric.update {w:11000}` → 20 truss / 80 anggota / `totalLengthMm 420260.616` / `volumeM3 7.5647` / `massKg 3782.35` / hash `d6be3d562241`; CSV 81 baris 3.711 B sha256 `baa38dfb…`; `spacingMm 1200` → 10/40/3.7823 m³ hash `c09487895d4c`; tanpa atap → 0 hash `e3b0c44298fc`; `tests/roof-framing.test.js` 5/5 → root **221/221**.
- **Tool/API/UI**: `selm.roof.framing`, `selm.roof.framing.add`, `GET /api/roof-framing`, `GET /api/export/roof-framing.csv` (`selm-roof-framing.csv`), `POST /api/roof-framing/add`, kartu Basis `#m5-roofframe`; takeoff `trussCount 20`/`trussMemberCount 80`/`trussLengthM 420.261`/`trussVolumeM3 7.5647`/`trussMassKg 3782.3453` + BOM `Rangka atap kayu`; `truss` → phase `structure` + package `roofing`; warning verify non-blocking; `/api/state` tidak berubah.
- **Verifikasi**: root **221/221**; deterministic **61/61**; `tests/launcher.test.js` 8/8; `verify-evidence.py` `EVIDENCE_OK version=1.38.0 renders=10 gui=22 dwg=31/37`.
- **Version bump 1.38.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.38.0 + entry baru, launcher-docs, tests/launcher, rust-validation); rilis `v1.38.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip menunggu increment 3b; detail `docs/release-notes/v1.38.0.md`.
- **Jujur**: generator geometri + takeoff kasar atap gable saja — bukan desain struktur, tanpa sambungan/bracing/gording/lisplang/penutup atap, bukan kuda-kuda hip/mansard/flat; takeoff geometrik.

## Unreleased — run reviewer steady-state: 0 PR baru, reverifikasi `4c7a234` PASS (61/61, VERIFY_OK 1.37.0)

- Reviewer HOME-6: 0 PR/issue terbuka, tanpa perubahan kode `deterministic/`; `origin/main` `4c7a234`; deterministic **61/61 pass**; `verify.sh` port 4991 **VERIFY_OK** (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`, native di-skip); versi tetap 1.37.0 (drift: tidak ada). Pra-review WIP bump 1.38.0 di worktree builder terlihat konsisten. Aset `CHANGELOG.md` rilis v1.37.0 tertinggal 2 commit docs dari main — sinkronisasi oleh builder. Docs-only.

## Unreleased — verifikasi PR #73 roof framing increment 2 PASS

- Reviewer HOME-6: tests 5/5; probe identik — tool selm.roof.framing hash d6be3d562241, add +20 truss, takeoff 20/80/420.261/7.5647/3782.3453, verify ok, API+UI ada; selm.roof.add lama tetap. Belum bump versi. Docs-only.

## Unreleased — verifikasi PR #73 roof framing increment 2 (±plumbing + UI) PASS (root-only, engine tetap 1.37.0)

- Reviewer HOME-6: PR #73 `3fc5e87`; root 221/221, deterministic **61/61**, `verify.sh` **VERIFY_OK** (1.37.0, evidence renders=10 gui=22 dwg=31/37; native di-skip, cargo tidak dijalankan — perubahan root-only); API nyata 18 truss / hash `e8c4a91c95f0`, takeoff `trussMassKg 3404.1108`, angka acuan w=11000 `3782.3453` cocok. Tidak ada perubahan kode `deterministic/`. Docs-only.

## Unreleased — verifikasi klaim lisensi FreeCAD (§2.6) cocok + pra-review WIP roof framing increment 2

- Reviewer HOME-6: wiki FreeCAD LGPL-2.1-or-later + docs CC-BY-3.0 cocok; WIP increment 2 (tools/API/takeoff/verify/schedule/nrm1, 9 berkas) terlihat konsisten, belum ada PR/UI. Docs-only.

## Unreleased — verifikasi PR #72 roof framing increment 1 PASS

- Reviewer HOME-6: tests/roof-framing.test.js 5/5; probe identik 20 truss/80 anggota/hash d6be3d562241, CSV 3.711 B sha baa38dfb…, spacing 1200 → 10/40/hash c09487895d4c; baru increment 1 (core), belum bump versi. Docs-only.

## Unreleased — verifikasi klaim TestFit (COMPETITORS §2.31) cocok

- Reviewer HOME-6: harga & fitur cocok dengan testfit.io/pricing ($75/$195 per user, add-on $150/$170/$100, Site Solver $15k/thn, Portfolio $20k/thn, tanpa free trial); nuansa data layers/support ditambahkan. Docs-only.

## Unreleased — spec gap #31 roof framing lite (reviewer HOME-6)

- Spec `docs/roof-framing.md` (root, docs-only): `src/core/roof-framing.js` + tool `selm.roof.framing`/`selm.roof.add` + API `/api/roof-framing` + CSV + kartu `#m5-roofframe`, `tests/roof-framing.test.js` 5/5 → root 216 → 221/221, target v1.38.0; angka acuan `roof_0001` demo param w=11000 → 20 truss / 80 anggota / 7.5647 m³ / 3782.35 kg hash `d6be3d562241`, CSV 81 baris 3.711 B sha256 `baa38dfb…`.
- Tidak ada perubahan kode/versi di `deterministic/` (engine tetap 1.37.0, deterministic 61/61, cargo 17/17).

## Unreleased — verifikasi PR #69 gate workflow_dispatch PASS

- Reviewer HOME-6: PR #69 merged `61826fd`; langkah upload 8 inti di-gate `inputs.ref == ''` (baris 210/227), YAML valid, --check 52; rilis v1.37.0 60 aset, 8 inti tidak berubah, 52/52 pendamping cocok main 61826fd (termasuk CHANGELOG.md), body == notes. Docs-only.

## Unreleased — gate unggah 8 aset inti saat `workflow_dispatch` dengan `ref`

- **Workflow**: langkah upload 8 aset inti di job `build` di-gate `inputs.ref == ''`; `workflow_dispatch` dengan `ref` hanya mengunggah 52 pendamping lewat `companion-assets` tanpa menimpa aset inti/checksum; release event dan dispatch tanpa `ref` tidak berubah (60 aset). Docs `docs/release-assets-automation.md` §10; tanpa bump versi.

## Unreleased — verifikasi PR #68 otomatisasi 52 aset PASS (1 catatan)

- Reviewer HOME-6: PR #68 merged `308be23`; root 216/216, det 61/61 (release-assets 5/5), cargo 17/17, verify.sh VERIFY_OK 1.37.0; --list/--check/--json 52 nama cocok rilis v1.37.0, 52/52 bytes+sha256 cocok repo. Catatan: build job tetap upload ulang 8 inti saat workflow_dispatch. Docs-only.

## Unreleased — otomatisasi 52 aset pendamping rilis (proses, tanpa bump versi)

- **Skrip baru**: `deterministic/scripts/release-assets.mjs` — `COMPANION_SOURCES`, allowlist eksplisit 52 nama (docs top-level 11, `launcher.md`, release notes versi berjalan, root `README.md`/`CHANGELOG.md`, 21 skrip tanpa `bench-state.mjs`, 16 benchmark `plot-*-a3-set*`/`section-*`/`rust-validation.*`), `companionAssets`, `assertNoCollision`, `companionManifest`, CLI `--list`/`--json`/`--check` (`RELEASE_ASSETS_OK count=52`).
- **Workflow**: job `companion-assets` di `.github/workflows/release-archives.yml` (checkout ref target, `--check`, `gh release upload` 52 berkas `--clobber` satu panggilan, verifikasi total ≥ 60) + input `workflow_dispatch.ref`.
- **Tes**: `tests/release-assets.test.js` 5/5 → deterministic **61/61**; root tetap **216/216**; cargo **17/17**; `verify.sh` VERIFY_OK 1.37.0. Versi tidak di-bump; rilis tidak diulang.
- **Jujur**: perbaikan proses rilis, bukan fitur CAD; release body masih manual; butuh `GITHUB_TOKEN` + menit Actions.

## Unreleased — verifikasi spec otomatisasi 52 aset pendamping rilis (0 PR baru)

- Reviewer HOME-6: spec release-assets cocok (60 = 8 inti + 52 pendamping; docs top-level 11, scripts 22→21, bench 36→16, 7 tabrakan basename, workflow 8 inti); koreksi root 211→216 + klarifikasi allowlist. Docs-only.

## Unreleased — verifikasi rilis v1.37.0-deterministic (diffDesigns lokal) PASS

- Reviewer HOME-6: PR #66/#67 merged (`da084e8`/`d1e4809`); root 216/216, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.37.0; probe self hash e3b0c44298fc, mutasi 1/1/1 hash 760f4dc7849d CSV 75 B, param 11/0/25/2 hash eed7905572e6; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.37.0 — diffDesigns lokal (diff dua desain per elementId) + rilis

- **Modul root JS**: `src/core/diff-designs.js` (`DIFF_DEFAULTS`, `diffFields`, `elementDigest`, `diffDesigns`, `designDiffSummary`, `diffDesignsCSV`, `validateDesignDiff`, `hasDesignDiff`); SHA-256 pure JS; baseline `project.artifacts["design-baseline"]`.
- **Angka referensi**: demo house 27 elemen → self-diff 0/0/0 hash `e3b0c44298fc`; mutasi 1 ubah + 1 hapus + 1 tambah → added 1 `wall_0099`, removed 1 `wall_0017`, changed 1 `wall_0001` `["params"]` (before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`; CSV 4 baris 75 B; `parametric.update {w:11000}` 27 → 38 → added 11, changed 25, unchanged 2, hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; `tests/diff-designs.test.js` 5/5 → root **216/216**.
- **Tool/API/UI**: `selm.diff.baseline`, `selm.diff.designs`, `POST /api/diff-baseline`, `GET /api/diff-designs`, `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`), kartu Basis `#m5-diff` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 216/216; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0 (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.37.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.37.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.37.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip; detail `docs/release-notes/v1.37.0.md`.
- **Jujur**: diff data elemen per id — bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan di memori tanpa file disk/clock.
## Unreleased — run reviewer HOME-6: baseline `a7b40cb` reverifikasi PASS (211/56/17, VERIFY_OK 1.36.0)

- 0 PR baru setelah #64/#65; root 211/211, deterministic 56/56, cargo 17/17 (retry setelah `touch` tes parity selm-nano), `verify.sh` port 4950 VERIFY_OK 1.36.0 (`EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`). API root 1.36.0: `/api/rule-check` 101/100/1, `/api/bcf/summary` 49 topik hash `df928a3825b0`, `/api/diff-designs` 404. Docs-only. Email owner `MAIL_SENT gmail-api id=1a2ca6aa3cf3a103` (kartu request 4 opsi).

## Unreleased — verifikasi rilis v1.36.0-deterministic (rule check lite) PASS

- Reviewer HOME-6: PR #64/#65 merged (`55771dd`/`0c81228`); root 211/211, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.36.0; probe 79/78/1 hash 89cff6fd1a93 CSV 354 B sha256 6c4898f5…; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.36.0 — Rule check lite / IDS subset (6 aturan properti elemen) + rilis

- **Modul root JS**: `src/core/rule-check.js` (`RULE_DEFAULTS`, `RULE_HONESTY_NOTES`, `RULE_SET` R01–R06, `roomBoxes`, `ruleChecks`, `rulesSummary`, `ruleCheckToCSV`, `validateRuleCheck`); SHA-256 pure JS; hash 12 hex sha256 `JSON.stringify(results)`; CSV header `rule,title,severity,element,detail,ok`.
- **Angka referensi**: demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen) → **79 cek, 78 lolos, 1 gagal** (`wall_0005` pintu 700 mm < 800; koreksi spec: 17+4+4+5+27+22 = 79, bukan 80), hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; `tests/rule-check.test.js` 5/5 → root **211/211**.
- **Tool/API/UI**: `selm.rules.check` (`{format:"summary"|"csv"}`), `GET /api/rule-check` 200 `{ok:true,summary}`, `GET /api/rule-check.csv` 200 `text/csv` attachment `selm-rule-check.csv`, desain kosong 200 `ok:true`; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 211/211; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0 (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.36.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.36.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.36.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip; detail `docs/release-notes/v1.36.0.md`.
- **Jujur**: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum.

## Unreleased — verifikasi rilis v1.35.0-deterministic (BCF 2.1 lite) PASS

- Reviewer HOME-6: PR #61/#62/#63 merged (`f9da0f4`/`3616569`/`8928030`); root 206/206, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.35.0; probe 31 topik/63 entri/53.654 B hash b10cfe475efb, review 343fa1c4eaaf; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.35.0 — BCF 2.1 lite export (topic + viewpoint dari clash/review) + rilis

- **Modul root JS**: `src/core/bcf.js` (`BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign`, `bcfSummary`, `validateBcf`); SHA-256 pure JS; zip store-only via `zipStore` yang diekspor dari `step-3mf.js`; escape XML `& < > " '`; `MODEL_FORMATS` tetap 7 format.
- **Angka referensi**: demo house 31 clash → 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163`; review `A-101 cleared` note `cek ulang` → 1 topik `Sheet A-101 cleared` 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`; `tests/bcf-lite.test.js` 5/5 → root **206/206**.
- **Tool/API/UI**: `selm.bcf.export` (+ `{format:"bcf"}` base64), `GET /api/bcf/summary` 200 `{ok:true,summary}`, `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf`, desain kosong 200 topik 0; kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 206/206; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.35.0 (`web: SELM Deterministic 1.35.0`, `EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.35.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.35.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- **Jujur**: BCF 2.1 lite, bukan GUID IFC asli, tanpa snapshot PNG/komentar bertingkat/DocumentReference/BCF API/import; id elemen SELM di `IfcGuid` (pemetaan lite); sudut dinding AABB ikut menjadi topik.

## Unreleased — run reviewer HOME-6: baseline `1a443fb` reverifikasi PASS (56/56 det, 17/17 cargo, VERIFY_OK 1.34.0) + catatan cache cargo

- Reviewer HOME-6: 0 PR merged baru (PR terakhir #59/#60 v1.34.0 sudah PASS); root 201/201, det 56/56, cargo 17/17, `verify.sh` (:4941) VERIFY_OK `web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`; live API root `/api/clash-check` 200 (49 clash / 4.8101 m³ / hash `0d76e98299bc`), `/api/bcf/summary` 404. Docs-only.
- Catatan lingkungan: `CARGO_TARGET_DIR` bersama → binary tes `selm-nano` dengan `CARGO_MANIFEST_DIR` basi (worktree lama terhapus) bikin 3 tes parity panik `model json NotFound`; obat `touch crates/selm-nano/tests/parity.rs` + ulang. `/tmp` tmpfs 2 GB (633 MB bebas) tidak cukup untuk build workspace GUI — pakai target dir di `/data`.

## Unreleased — verifikasi rilis v1.34.0-deterministic (clash detection) PASS

- Reviewer HOME-6: PR #59/#60 merged (`721943d`/`2802dc4`); root 201/201, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.34.0; probe 31 clash hash 906be0a81f85 CSV 2.181 B sha256 212584be…; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.34.0 — Clash detection deterministik (AABB antar elemen) + CSV + rilis

- **Modul root JS**: `src/core/clash.js` (`CLASH_DEFAULTS`, `elementBox`, `findClashes`, `clashSummary`, `clashToCSV`, `clashBoxes`, `validateClash`); SHA-256 pure JS (tanpa `node:crypto`); urutan deterministik `pairKey = a|b`, id `clash_0001…`; label/anotasi dilewati; `maxPairs` → `truncated`.
- **Angka referensi**: demo house 10000×8000 bedrooms 2 bathrooms 1 → 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³** (3.832.500.000 mm³), terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³, 24 clash [75,75,2800] 15.750.000 mm³; hash `906be0a81f85`; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; `tests/clash-detection.test.js` 5/5 → root **201/201**.
- **Tool/API/UI**: `selm.clash.check` (+ `{csv:true}`), `GET /api/clash-check` 200 `{ok,summary,clashes,boxes}`, `GET /api/export/clashes.csv` 200 `text/csv` attachment `selm-clashes.csv`, desain kosong 200; kartu Basis `#m5-clash` + `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk"; `/api/state` tidak berubah.
- **Verifikasi**: root 201/201; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.34.0 (`web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.34.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.34.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.398.964 B `3136e6c8…`, zip 7.010.732 B `af0c0f67…`, selm-rs 5.616.736 B `f178d550…`, selm-gui 10.685.728 B `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B); detail `docs/release-notes/v1.34.0.md`.
- **Jujur**: AABB kotak batas per elemen — bukan uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding termasuk.

## Unreleased — verifikasi spec diffDesigns (gap #30) + WIP clash builder aktif

- Spec diff-designs cocok (designFingerprint runtime.js:92, project.artifacts runtime.js:18/72/87, stableStringify share.js:14, designHashOf share.js:25, sha256Hex feature-tree.js:18; belum ada src/core/diff-designs.js). Builder WIP clash aktif (37 entri dirty). Docs-only.

## Unreleased — spec P2 `diffDesigns(a,b)` lokal (gap #30, target v1.37.0 root 211 → 216)

- `docs/diff-designs.md`: `src/core/diff-designs.js` (elementDigest 12 hex, diffDesigns added/removed/changed, designDiffSummary hash 12 hex, diffDesignsCSV `change,id,fields`, validateDesignDiff), baseline di `project.artifacts["design-baseline"]`, tool `selm.diff.baseline`/`selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `/api/export/design-diff.csv`, kartu `#m5-diff`. Angka acuan diukur di `833dbd9`: self-diff hash `e3b0c44298fc`, mutasi 1/1/1 hash `760f4dc7849d` CSV 75 B, parametric w 11000 → 27→38 elemen added 11/changed 25 hash `eed7905572e6`. Docs-only; root 196/196.

## Unreleased — run reviewer HOME-6: baseline v1.33.0 reverifikasi penuh PASS (196/56/17, VERIFY_OK) + §7 spec clash-detection

- Fresh `npm ci` (9 packages, 0 vuln) @ `4cca889`; root 196/196, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 → VERIFY_OK 1.33.0 (`EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); tidak ada drift versi/rilis (v1.33.0 Latest, 60 aset); API root: feature-tree 200 / steel-connections 200, clash-check + bcf/summary + rule-check 404 (antrean).
- Probe ulang angka `docs/clash-detection.md` §5 tanpa modul `clash.js`: 31 clash wall/wall, 3.8325 m³, terbesar 1377600000 mm³, histogram 24/3/4, baris CSV pertama sama, elemen dibalik identik, desain kosong 0 — semua cocok. Ditambahkan §7 (tabel ukur ulang + catatan hash bukan angka penerimaan). Docs-only.

## Unreleased — koreksi angka spec clash-detection (22 elemen / 231 pasangan) + pra-verifikasi angka acuan

- docs/clash-detection.md §5: pasangan diperiksa 22 elemen ber-solids (17 wall + 5 floor; 5 label dilewati) → 231 pasangan (bukan 26/325). Probe baseline v1.33.0 mengonfirmasi angka lain: 31 clash wall/wall, total 3.8325 m³, largest wall_0002|wall_0011 [150,3280,2800] 1.377.600.000 mm³, 24× 15.750.000 mm³, first5 & first row cocok. Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #57/#58 + rilis v1.33.0-deterministic PASS

- Fresh npm ci OK; root 196/196 (steel-connections 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.33.0; probe lintas proses 2 joint conn_0001/conn_0002, summary totalMassKg 6.7851, CSV 256 B sha 486054f3c5aa identik; API steel-connections 200; rilis 60 aset 4/4 .sha256 (tar 7.395.823 B e3b4a35c4f68, zip 7.007.911 B e905e395ce5f), tar 1.33.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui/verify.sh/README identik repo. Tidak ada temuan.

## 1.33.0 — Steel connections lite (end plate + baut) + CSV potongan + rilis

- **Modul root JS**: `src/core/steel-connections.js` (`STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`); elemen `conn` layer `S-CONN` + blockout pelat 200×200×10; `conn` → package NRM1 `frame` + phase structure; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`; BOM `Sambungan baja`; warning verify non-blocking `Steel connection outside beam/column bounds`.
- **Angka referensi**: 2 kolom baja 300×300×2800 di (0,0)/(5800,0) + 1 balok baja 200×300 start [0,0] end [5800,0] z 2500 → 2 joint (`conn_0001` start / `conn_0002` end), 2 pelat / 8 baut, plateMassKg 6,28, boltMassKg 0,5051, totalMassKg 6,7851; CSV 5 baris 256 B sha256 `486054f3c5aa…`; takeoff 2/8/6,7851; `tests/steel-connections.test.js` 5/5 → root **196/196**.
- **Tool/API/UI**: `selm.steel.connections` (+ `{csv:true}`), `selm.steel.add`; `GET /api/steel-connections`, `GET /api/export/steel-connections.csv` (attachment `selm-steel-connections.csv`), `POST /api/steel-connections/add` (design tanpa balok/kolom → 200 `added:0`); kartu Basis `#m5-steelconn` + tombol Add + link CSV + catatan kejujuran; badge `Joints: N` di inspector beam/column.
- **Verifikasi**: root 196/196; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.33.0 (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); live API root `:4901` health 1.33.0, 2 joint / 4 pieces / 6,7851 kg, CSV 256 B, POST add 2 elemen.
- **Version bump 1.33.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.33.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.395.823 B `e3b4a35c…`, zip 7.007.911 B `e905e395…`, selm-rs 5.616.752 B `d8fbb1b9…`, selm-gui 10.685.736 B `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B); detail `docs/release-notes/v1.33.0.md`.
- **Jujur**: takeoff geometrik, bukan cek kekuatan sambungan, CSV potongan bukan DSTV `.nc1` biner; `makeSteelConnections` hanya blockout pelat (baut tidak dibuat solid).

## Unreleased — pra-review read-only WIP steel-connections v1.33.0 (defaults cocok spec)

- WIP builder: src/core/steel-connections.js (8.396 B) + tests/steel-connections.test.js (14.069 B, 5 judul tes sesuai spec); STEEL_CONN_DEFAULTS cocok (plate 200x200x10, M16x40, 2x2, jointTolMm 300, 7850, layer S-CONN); ekspor lengkap. Belum dijalankan tes di worktree builder; menunggu PR/rilis. Docs-only.

## Unreleased — audit paritas COMPETITORS pasca v1.32 (path & versi valid)

- 21 path dirujuk: 18 ada, 3 modul spec belum diimplementasikan (clash/bcf/rule-check — memang target v1.34–v1.36); versi 1.20–1.32 bertag, 1.33 target spec, 0.9.1 versi Bonsai Studio. Klaim fitur 'SELM sudah' cocok dengan modul aktual. Docs-only.

## Unreleased — koreksi klaim basi COMPETITORS (GstarCAD STEP/3MF export ✅ 1.30.0)

- docs/COMPETITORS.md §2.20 masih menyebut STEP/3MF export "spec siap" — basi sejak v1.30.0; dikoreksi (export ✅ 1.30.0, sisa STEP/IGES import). Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #55 + rilis v1.32.0-deterministic PASS

- Fresh npm ci OK; root 191/191 (feature-tree 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.32.0; probe lintas proses hash 666b4fe3aa31 + CSV sha 0437832f24c4 identik; API feature-tree 200 (8 grup/38 elemen/hash a6419c6dadc4), CSV 3265 B sha 58f22e2ff688, toggle 200/400; rilis 60 aset 4/4 .sha256 (tar 772afa38d11b 7.393.282 B, zip 963aff0ef3bd 7.004.917 B), tar 1.32.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui identik repo. Drift matrix 186→191 dikoreksi. Tidak ada temuan.

## Unreleased — audit arsip v1.26.0 PASS + verifikasi spec rule-check lite

- v1.26.0: 60 aset, 4/4 .sha256 OK, tar 11 entri versi 1.26.0 glibc 2.35, zip 9 entri OK tanpa VCRUNTIME140, notes/smoke-gui identik repo, smoke GUI arsip SMOKE_GUI_OK. Seluruh rilis v1.24–v1.31 sudah teraudit ulang. Spec rule-check cocok (openings geometry.js:343-351, rectOfFloor verify.js:18-26, materials.js, solidsBounds). Docs-only.

## Unreleased — verifikasi klaim kompetitor siklus 5 (6 rival baru) cocok dengan halaman resmi

- Navisworks Manage/Simulate + Freedom, Solibri Starter/Essential/Advanced/Premium, Bluebeam Basics/Core/Complete/Max, BIMcollab Zoom Single/Floating, Speckle Free, Procore ACV — semua angka dicek ulang di halaman resmi 2026-12-31, tidak ada koreksi. Docs-only.

## Unreleased — spec P2 `docs/rule-check.md` (gap #29, tindak lanjut opsi rekomendasi reviewer HOME-6)

- Spec rule check lite / IDS subset (docs-only): `src/core/rule-check.js` 6 aturan R01–R06 + `ruleCheckToCSV` + `validateRuleCheck`, tool `selm.rules.check`, API `GET /api/rule-check` + CSV, kartu `#m5-rulecheck`, `tests/rule-check.test.js` 5/5, target v1.36.0 root 206 → 211/211; acuan demo house 27 elemen 80 cek / 1 gagal (`wall_0005` pintu 700 mm). Tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS (0 PR baru) + audit arsip v1.26.0–v1.29.2

- 0 PR merged baru (PR terakhir #54); baseline `6cbb891`: fresh `npm ci` 9 packages 0 vuln, root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`); health 1.31.0, `/api/feature-tree` `/api/steel-connections` `/api/clash-check` `/api/bcf/summary` 404. Drift tidak ada, rilis v1.31.0 tetap 60 aset.
- Audit arsip v1.26.0–v1.29.2: 60 aset tiap rilis, `sha256sum -c` 24/24 OK, tar 11 entri + glibc 2.35 + zip 9 entri, notes + smoke-gui.sh identik repo, smoke GUI v1.27.0–v1.29.2 `SMOKE_GUI_OK`. Tidak ada temuan. Docs-only.

# Changelog — SELM Deterministic

## 1.32.0 — Feature tree deterministik (project browser read-only) + rilis

- **`src/core/feature-tree.js` (baru)**: `FEATURE_TREE_KINDS = ["group","element"]`, `buildFeatureTree` (root `tree:root`, grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis, daun urut `el.id`, elemen tanpa layer → grup `(no layer)`, `visible` dari `design.layers[*].visible`), `flattenFeatureTree` (pre-order `{depth,id,kind,label,type,layer,count}`), `searchFeatureTree` (case-insensitive substring label/id/type/layer; grup ikut muncul bila ada keturunan cocok, `count` = jumlah keturunan cocok), `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex sha256 JSON tree — SHA-256 pure JS agar modul bisa diimpor browser tanpa `node:crypto`), `featureTreeToCSV` (header `path,kind,id,type,count`, path label `" / "`, LF, escape kutip), `toggleFeatureGroup` (set `design.layers[layer].visible` hanya layer yang ada; layer tak dikenal → `null`, tidak menambah layer).
- **Angka demo house 10000×8000** (runtime `SELM Project`): 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV header + 31 baris node = 32 baris, 2.143 B, sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567`; determinisme dua panggilan + elemen ditambah terbalik tetap hash sama, daun urut id.
- **Tool**: `selm.tree.summary` (tanpa argumen → ringkasan; `{csv:true}` → CSV) dan `selm.tree.toggle` `{layer,visible}` (wajib `verifyDesign` tetap `ok`; tidak rebuild schedule). **API**: `GET /api/feature-tree` 200 `{ok,tree,rows,summary}`, `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv`, `POST /api/feature-tree/toggle` 200 `{ok,layers}` / layer tak dikenal 400; tidak menambah payload ke `/api/state`.
- **UI**: tab `Tree` di 5D Model workspace (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, judul `FEATURE TREE`, badge tab `Tree 3`, ikon buka/tutup grup, Hide/Show lewat POST toggle lalu refresh 3D, baris elemen id + name klik → `state.selectedId` + `renderInspector()`, chip drawing/cost plan ref, catatan kejujuran); `renderFeatureTree()` memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js`.
- **Tes/verifikasi**: `tests/feature-tree.test.js` 5/5 → root **191/191**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.32.0; live API default server (38 elemen) 8 grup / 47 node / hash `a6419c6dadc4`, CSV 3.265 B 48 baris sha256 `58f22e2ff6884c05f977ec94efbf51ddeaddda814b6324aec4c7e9a4a7d22e70`, toggle layer salah 400, A-WALL false/true 200.
- **Version bump 1.32.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate selm-*), CLI/MCP/CLI web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.32.0, riwayat 1.31.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B). Detail `docs/release-notes/v1.32.0.md`.
- **Jujur**: pohon fitur read-only deterministik atas design saat ini — **bukan** riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing; perubahan design tetap lewat tool yang ada. `emptyGroups` = jumlah layer di `design.layers` tanpa elemen (9 pada demo house), grup kosong tidak dirender sebagai node.

## Unreleased — koreksi fakta spec clash-detection + verifikasi BCF lite

- docs/clash-detection.md: `takeoffSummary` tidak ada (ekspor aktual buildTakeoff/buildBOM/takeoffToCSV/bomToCSV); feature-tree.js belum ada di de49388 (spec sudah ada). Klaim solidsBounds, verify.js bounds warning, step-3mf crc32:166/zipStore:175, sheetReview, BCF lite terverifikasi akurat. Docs-only.

## Unreleased — spec P1 `docs/bcf-lite.md` (gap #28, tindak lanjut opsi rekomendasi reviewer HOME-6)

- Spec BCF 2.1 lite export (docs-only): `src/core/bcf.js` topic dari clash/review + viewpoint ortho + zip store-only (`zipStore` diekspor dari `step-3mf.js`), tool `selm.bcf.export`, API `GET /api/export/bcf` + `/api/bcf/summary`, kartu `#m5-bcf`, `tests/bcf-lite.test.js` 5/5, target v1.35.0 root 201 → 206/206. Jujur: tanpa snapshot PNG/komentar bertingkat/BCF API/import; GUID turunan sha256, id elemen SELM di atribut IfcGuid. Tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS (0 PR baru)

- 0 PR merged baru sejak `de49388`; tidak ada PR/issue terbuka. Verifikasi di worktree bersih @ `a482a3f`: fresh `npm ci` OK (9 packages, 0 vulnerabilities, openskp 1.11.0), root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift versi (JS/Cargo/manifest 1.31.0); rilis `v1.31.0-deterministic` tetap 60 aset + 4 `.sha256`. `/api/feature-tree`, `/api/steel-connections`, `/api/clash-check` masih 404 (spec v1.32.0/v1.33.0/v1.34.0 antre). Docs-only, tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS + kompetitor siklus 5

- 0 PR merged baru sejak `78c8704`; tidak ada PR/issue terbuka. Verifikasi di worktree bersih: fresh `npm ci` OK (openskp 1.11.0), root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift versi (JS/Cargo/manifest 1.31.0).
- Issue #53 dikonfirmasi ulang terpisah: rilis `v1.24.0`/`v1.24.1`/`v1.25.0` kini 60 aset, `sha256sum -c` 12/12 OK, `smoke-gui.sh` identik repo, smoke GUI arsip `v1.24.0` → `SMOKE_GUI_OK` (screenshot 347.618 B). Detail `docs/audit-2026-12.md` §8.
- Spec P1 [`docs/clash-detection.md`](../docs/clash-detection.md) (gap #27): clash detection deterministik AABB, target v1.34.0 root 196 → 201/201; acuan demo house 31 clash wall/wall total 3.8325 m³. Docs-only, tanpa bump versi.
- `docs/COMPETITORS.md` siklus 5: 6 rival baru (Navisworks, Solibri, Bluebeam Revu, BIMcollab Zoom, Speckle, Procore) → 27 rival + SELM; 5 gap baru di roadmap (P1 clash detection, P1 BCF lite, P2 rule check/IDS, P2 markup PDF, P2 `diffDesigns`). Docs-only, tanpa bump versi.

## Unreleased — verifikasi PR #54 + issue #53 (checksum rilis v1.24–v1.25) PASS, issue CLOSED

- Ketiga rilis kini 60 aset + 4 .sha256 + smoke-gui.sh (v1.24.0); sha256sum -c 12/12 OK dari unduhan GitHub, hash cocok issue #53, arsip/notes tidak berubah; smoke GUI v1.24.0 arsip SMOKE_GUI_OK. Issue #53 CLOSED. Docs-only.

## Unreleased — perbaikan issue #53: checksum rilis lama v1.24.0/v1.24.1/v1.25.0 + smoke-gui.sh v1.24.0

- Issue #53 (reviewer HOME-6): `v1.24.0`/`v1.24.1`/`v1.25.0` tanpa aset `.sha256` (v1.24.0 juga tanpa `smoke-gui.sh`); arsip sehat. Builder mengukur ulang 12 core asset (hash cocok issue), mengunggah 12 `.sha256` (4 per rilis) + `smoke-gui.sh` (`35643b1aa2b3…`) ke `v1.24.0`; ketiga rilis kini 60 aset; `sha256sum -c` 12/12 OK dari unduhan segar; smoke GUI arsip v1.24.0 `SMOKE_GUI_OK` (screenshot 347.577 B). Docs-only, tanpa bump versi; menunggu verifikasi reviewer.

## Unreleased — run reviewer HOME-6 steady state (0 PR baru): baseline v1.31.0 reverifikasi PASS + angka arsip §7

- 0 PR merged baru sejak `f119844` (PR terakhir #52); tidak ada PR/issue terbuka.
- Reverifikasi baseline di worktree bersih: fresh `npm ci` OK (openskp 1.11.0), root 186/186, det 56/56, cargo 17/17, `verify.sh` port 4797 VERIFY_OK (`EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`); API root pdf 200 6.295 B, step 209.138 B, 3mf 78.557 B, dwg 38.052 B, `/api/feature-tree` + `/api/steel-connections` 404. Rilis v1.31.0 tetap 60 aset. Tidak ada drift, tidak ada temuan.
- Tambahan audit §7: hash tar.gz terukur v1.24.0 `f3e2c276dba6` / v1.24.1 `4ba83227f86c` / v1.25.0 `d1016404bbb9` / v1.26.0 `b1cc4a941ccf`; `.sha256` v1.26.0 `sha256sum -c` OK; binary `selm-gui` arsip v1.24.0 + v1.26.0 jalan di xvfb (GUI_ALIVE_AT_8S=yes) walau aset `smoke-gui.sh` tidak ada di v1.24.0 → issue #53 tetap untuk checksum.

## Unreleased — audit arsip v1.24.0–v1.25.0: isi arsip sehat, aset .sha256 tidak ada (issue #53)

- v1.24.0/v1.24.1/v1.25.0: tar 11 entri versi benar glibc 2.35, zip 9 entri OK tanpa VCRUNTIME140, notes identik repo, smoke-gui arsip OK (v1.24.1/v1.25.0). Temuan: 0 aset .sha256 di ketiganya + v1.24.0 tanpa smoke-gui.sh → issue #53 dibuka (hash 12 file dicantumkan). Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #51/#52 + rilis v1.31.0-deterministic PASS

- Fresh npm ci OK (openskp 1.11.0); root 186/186 (pdf-js 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.31.0; probe lintas proses PDF 5.572 B hash 84bcb548d539 identik (A3 2 hlm, A4/A2, plan 1 hlm, elev+section 2 hlm); API pdf/model?format=pdf identik 6.295 B hash 24e74b7d0886; rilis 60 aset 4/4 .sha256, tar 1.31.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui identik repo. Tidak ada temuan.

## 1.31.0 — PDF export di root JS + rilis (v1.31.0-deterministic)

- Root JS `src/core/pdf-js.js` baru: penulis PDF 1.4 tanpa dependensi (Helvetica base-14 F1/F2, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp), `PDF_DEFAULTS`, `PAGE_KEYS` 8 halaman, `PDF_HONESTY_NOTES`, `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`; halaman `index` A-001 (tabel 8 lembar + LEGEND 3 kolom), `plan` A-101 (bbox mesh + 5 label centroid + north up), `elev-*` A-201..A-204, `section-a/-b` A-301/A-302; title block `SHEET/rev v1/scale/page i/n/units mm/north up/hash 12 hex/elems/layers/solids/area`.
- Angka acuan demo house 10000x8000 bedrooms 2: `index,plan` A3 2 halaman `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, **5.572 B**, hash **`84bcb548d539`**; A4 `[0 0 841.89 595.28]`; A2 `[0 0 1683.78 1190.55]`; `elev-front,section-a` 2 halaman A-201/A-301; determinisme dua panggilan + dua proses segar `Alpha`/`Beta` bytes/hash identik; `validatePdf` 3 cek (`structure`, `pages`, `determinism`).
- `MODEL_FORMATS` + `pdf`, `MODEL_CONTENT_TYPES.pdf`, `MODEL_HONESTY_NOTES` diganti; tool `selm.pdf.export` + `selm.export.model {format:"pdf"}`; API `GET /api/export/pdf` + `/api/pdf-js/summary` + `/api/export/model?format=pdf`; kartu `#m5-pdfjs` + `loadPdfJsCard`; `tests/pdf-js.test.js` 5/5 -> root **186/186**; deterministic **56/56**; cargo **17/17**; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- Issue #49 ikut rilis: `package.json` `openskp` `^1.12.0` -> `^1.11.0` (registry max 1.11.0, lock 1.11.0); `npm ci` bersih lolos + import 1.11.0 OK.
- Versi 1.31.0 di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja) + manifest latest 1.31.0; docs `pdf-export-root.md` §8, `release-notes/v1.31.0.md`, README/rust-app/portfolio/roadmap/replacement-matrix/loop-notes sinkron. Jujur: PDF JS lembar garis skematik (bukan paritas visual `pdf.rs`; tanpa axon/raster/hatch/dimensi/PDF-A); `pdf.rs` Rust tetap ada.
- Rilis `v1.31.0-deterministic`: tag merge `7b073f0`, published 2026-12-30T19:35:47Z, workflow `52824866463` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos: tar.gz `ffdaf33466002d5392a22f2d1356baab655d5fd46cfe033a888e7cea7a98152d` 7.387.079 B, zip `7fa49c282dae8f24113b1896d76761e39bd55d2ee02ab8f349b8f4f3dda61eaa` 7.000.060 B, `selm-rs` `84c11a49676e71f128a09368bad50f57bb9d9d10d9af4af8185caea3c0d1b97f` 5.616.736 B, `selm-gui` `3b0abcbe4b39d66d196970bd636fc3647f857ebd15ff957eebbb0ab46c3f5af6` 10.685.736 B; tar.gz 11 entri `selm-rs 1.31.0` glibc 2.35; zip 9 entri `/` tanpa `VCRUNTIME140`; smoke GUI arsip `SMOKE_GUI_OK` screenshot 347.602 B.

## Unreleased — verifikasi PR #50 (pin openskp ^1.11.0, issue #49) PASS

- Fresh `npm ci` di worktree bersih sukses (9 packages, 0 vulnerabilities, openskp 1.11.0); root 181/181, deterministic 56/56, cargo 17/17, verify.sh VERIFY_OK 1.30.0. Issue #49 CLOSED; tidak ada temuan. Docs-only.

## Unreleased — fix issue #49: pin openskp ^1.11.0

- `package.json` `openskp` `^1.12.0` → **`^1.11.0`** (samakan dengan `package-lock.json` 1.11.0; versi 1.12.0 tidak ada di registry). `npm ci` di salinan bersih tanpa `node_modules` lolos; root test 181/181.

## Unreleased — verifikasi spec feature-tree/steel-connections + konfirmasi issue #49 (openskp ^1.12.0 tidak ada di registry)

- Issue #49 valid: `deterministic/package.json:42` `openskp: ^1.12.0`, registry max 1.11.0, lock 1.11.0 → instalasi segar ETARGET; builder diminta pin `^1.11.0`. Spec feature-tree + steel-connections terverifikasi cocok; aset CHANGELOG v1.30.0 sha256 772762984fdd… (60 aset). Docs-only.

## Unreleased — spec gap #26 steel connections lite + NC/DSTV CSV (docs-only)

- Spec baru `docs/steel-connections.md` (gap #26, P1 Tekla): `src/core/steel-connections.js` (end plate 200×200×10 + 4× M16×40, `findJoints`, `steelConnections`, `steelConnToCSV`, `makeSteelConnections`), type `conn` layer `S-CONN` → package `frame`, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, tool `selm.steel.connections`/`selm.steel.add`, API `/api/steel-connections` + CSV, `tests/steel-connections.test.js` 5/5, target v1.33.0 root 191 → 196/196. Acuan: 2 joint / 8 baut / 6,7851 kg. Tidak ada perubahan kode/versi (engine tetap 1.30.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.30.0 reverifikasi PASS (181/56/17, VERIFY_OK); `npm install` segar gagal ETARGET openskp

- 0 PR merged baru (terakhir tetap #48 v1.30.0), 0 issue terbuka. Baseline `523cee3` diverifikasi di worktree bersih: root **181/181**, deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (port 4791) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`). Live API: `/api/export/step` 200 209.138 B, `/api/export/3mf` 200 78.557 B, `/api/export/pdf` 404 (spec v1.31.0 belum diimplementasikan).
- Temuan operasional — issue [#49](https://github.com/tonhabits/selm/issues/49) `verification-finding`: `deterministic/package.json:42` minta `openskp@^1.12.0`, registry hanya punya 1.11.0 (dipin `package-lock.json`) → `npm install` di worktree bersih gagal `ETARGET`, root test gagal 34/58 `ERR_MODULE_NOT_FOUND openskp`; workaround: salin `deterministic/node_modules` 39 MB. Fix diminta: pin `openskp` ke `^1.11.0`.
- Docs-only: spec baru `docs/feature-tree.md` (gap #25, target v1.32.0 root 186 → 191/191) + pointer roadmap/matrix/COMPETITORS. Versi tidak di-bump.

## Unreleased — verifikasi PR #48 (STEP AP214 + 3MF, v1.30.0) PASS + temuan aset rilis (8 dari 60)

- PR **#48** `feat/step-3mf` merged `04f9eda` (fitur `eafdbb4`, 2026-12-30T17:36:54Z); 0 issue/PR terbuka. Diverifikasi di worktree bersih terpisah: root `npm test` **181/181**; deterministic **56/56**; cargo **17/17** (core 3, formats 6, nano 3, render 5); `scripts/verify.sh` (port 4781) **VERIFY_OK** — `web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`.
- Probe angka cocok persis (dua proses segar): STEP 102.243 B hash `0116aa28b03d` (42 FACETED_BREP / 262 ADVANCED_FACE / 336 CARTESIAN_POINT, 2.461 entitas); 3MF 39.311 B hash `4543b3981609` (22 object / 336 vertex / 504 triangle). Live API: `/api/export/step` 200 209.138 B, `/api/export/3mf` 200 78.557 B, `/api/export/pdf` 404 (spec v1.31.0 belum diimplementasikan).
- Temuan proses rilis: `v1.30.0-deterministic` awalnya hanya **8 aset** (4 arsip/biner + 4 `.sha256`, 4/4 lolos); 52 aset pendamping (docs/evidence/`smoke-gui.sh`/release notes) belum diunggah. Reviewer HOME-6 melengkapinya di run yang sama → rilis **60 aset**, spot-check hash unggahan vs repo identik, `smoke-gui.sh` dari arsip di xvfb → `SMOKE_GUI_OK`. Docs-only, versi tidak di-bump.

Format: newest first. Each entry is backed by tests or measured evidence recorded in
`benchmarks/rust/rust-validation.*` and `docs/`.

## Unreleased — verifikasi reviewer HOME-6 PR #48 + rilis v1.30.0-deterministic PASS

- PR #48 merge `04f9eda`, rilis v1.30.0-deterministic 60 aset + workflow success; root 181/181 (step-3mf 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.30.0; probe lintas proses STEP hash 0116aa28b03d 102.243 B & 3MF hash 4543b3981609 39.311 B identik; API step/3mf/summary deterministik; arsip 4/4 .sha256, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Tidak ada temuan.

## 1.30.0 — STEP AP214 + 3MF export di root JS + rilis

- `src/core/step-3mf.js` baru: `meshToSTEP` (faceted B-rep, timestamp header konstan `1970-01-01T00:00:00`) + `meshTo3MF` (zip OPC store-only + CRC32 lokal, waktu fisktur 1980-01-01), `stepFromDesign`/`tf3FromDesign`/`stepSummary`/`tf3Summary`/`validateStep`/`validate3mf`; `MODEL_FORMATS` + `MODEL_CONTENT_TYPES` memuat `step`/`3mf`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF".
- Angka acuan demo house 10000x8000 bedrooms 2: STEP 42 FACETED_BREP / 42 CLOSED_SHELL / 262 ADVANCED_FACE / 262 FACE_OUTER_BOUND / 262 POLY_LOOP / 336 CARTESIAN_POINT / 22 PRODUCT( / **2.461 entitas**, teks **102.243 B**, hash **`0116aa28b03d`**; 3MF 22 object / 336 vertex / 504 triangle, zip **39.311 B**, hash **`4543b3981609`**; dua panggilan -> hash + bytesLength identik. Finalisasi builder: 0/284 AXIS2_PLACEMENT_3D sejajar (sebelumnya 47), REAL STEP bertitik desimal, `[Content_Types].xml` + `json`, tes parse zip + CRC32.
- API `GET /api/export/step` + `GET /api/export/3mf` + `GET /api/step-3mf/summary`; tool `selm.step.export`/`selm.3mf.export`; kartu Basis `#m5-step3mf` + `loadStep3mfCard`.
- `tests/step-3mf.test.js` 5/5 -> root **181/181**; deterministic 56/56; cargo 17/17; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- Versi 1.30.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.30.0); `docs/release-notes/v1.30.0.md`; `docs/step-3mf-export.md` status implemented + §8 bukti; roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron. Jujur: tanpa B-rep analitik/import STEP, 3MF core spec saja, PDF tetap Rust.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder aktif kembali

- 0 PR merged baru sejak `0d6610b` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` + `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` / `feat/pdf-*` di origin.
- Verifikasi di worktree bersih terpisah (`/tmp/selm-verify-0d6` @ `0d6610b`), berurutan: root `npm test` **176/176** (57,0 s); deterministic `npm test` **56/56** (66,5 s); `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4771) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`.
- Probe root API `:4772`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec `step-3mf-export.md` + `pdf-export-root.md` belum diimplementasikan di main).
- WIP v1.30.0 builder di worktree `feat/step-3mf` (38 entri dirty, 4 file `UU`) aktif kembali (cargo build 16:58–17:00 UTC); belum commit/PR. Tidak ada drift versi (1.29.2 konsisten), rilis v1.29.2 tetap 60 aset. Catatan: `scripts/verify.sh` butuh server web yang sudah hidup di `$SELM_WEB_PORT`. Docs-only, tanpa bump versi.

## Unreleased — audit akhir bulan Desember 2026 + matriks kompetitor siklus 4 (5 rival baru)

- Docs-only, tanpa perubahan kode/versi (engine tetap 1.29.2, rilis `v1.29.2-deterministic` tetap 60 aset).
- `docs/audit-2026-12.md`: rekap bulan (41 PR merged, 35 rilis, 246 commit, root 40 → 176/176, engine 56/56, Rust 17/17, 6 issue verification-finding CLOSED), milestone per hari, drift yang dikoreksi reviewer, risiko terbuka, rencana Jan 2027.
- `docs/COMPETITORS.md` siklus 4: rival baru ZWCAD, GstarCAD 2027, QCAD Professional, Chief Architect Premier, Sweet Home 3D (semua harga dari halaman resmi 2026-12-30) → tabel 21 rival + SELM.
- Tidak ada temuan fungsional baru; tidak ada issue `verification-finding`.
## Unreleased — audit arsip rilis resmi v1.27.0 + v1.28.0 + v1.29.0 PASS (60 aset, 4/4 .sha256)

- Unduh ulang dari GitHub: masing-masing 60 aset, 4/4 `.sha256` lolos (tar.gz, zip, selm-rs, selm-gui); versi arsip 1.29.0/1.28.0/1.27.0; release notes identik `docs/release-notes/` di main; tar.gz 11 entri, zip 9 entri `unzip -t` OK tanpa VCRUNTIME140; tag ada. Tidak ada temuan; docs-only.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK), WIP v1.30.0 stagnan

- 0 PR merged baru sejak `bec73c4` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` + `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` / `feat/pdf-*` di origin.
- Verifikasi di worktree bersih terpisah (`/tmp/selm-verify-bec` @ `bec73c4`), berurutan: root `npm test` **176/176** (52,4 s); deterministic `npm test` **56/56** (69,7 s); `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4759) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`.
- Probe root API `:4760`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z), Latest.
- Catatan operasional: WIP v1.30.0 builder (`feat/step-3mf`, 38 entri dirty, UU pada 4 docs tanpa `MERGE_HEAD`) tidak berubah sejak 16:02 UTC (~35 mnt) → pra-review 181/181 + VERIFY_OK masih berlaku, belum di-commit/PR. Server verifikasi (:4759/:4760) dimatikan setelah dipakai. Tidak ada temuan fungsional.
- Antrean: builder resolve index + commit + PR v1.30.0 STEP/3MF (rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; `origin/main == 5c3ec4d`.
- Worktree bersama masih berisi WIP v1.30.0 builder yang belum di-commit → tidak disentuh; verifikasi di worktree bersih terpisah (`/tmp/selm-verify-5c3` @ `5c3ec4d`).
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4753) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Probe root API `:4754`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z).
- Catatan operasional: dua worktree WIP v1.30.0 (`jam_…RQ72` stagnan 14:33 UTC; `jam_…RPWY` branch `feat/step-3mf` aktif 16:01–16:02 UTC) — worktree kedua berstatus **UU** pada 4 file docs tanpa `MERGE_HEAD`/marker konflik (index sisa belum di-`git add`). Tidak ada temuan fungsional.
- Antrean: builder resolve index + commit + PR v1.30.0 STEP/3MF (rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — koreksi fakta spec `docs/pdf-export-root.md` (main 176/176, 4 format; 181/186 bersyarat v1.30.0)

- Verifikasi spec PDF JS: `main` `be25e5f` masih `MODEL_FORMATS` 4 format (glb/obj/stl/ifc) dan root 176/176; STEP/3MF hanya di WIP v1.30.0 builder. Spec dikoreksi agar baseline 181/181 + target 186/186 bersyarat PR v1.30.0 merged. Klaim `pdf.rs` (1.211 baris, fungsi, `sheet_entry`) terverifikasi akurat. Docs-only, tanpa bump versi.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; `origin/main == 6beddc6`.
- Worktree bersama masih berisi WIP v1.30.0 builder yang belum di-commit (30 file M + 3 untracked) → `git merge --ff-only` ditolak git, worktree tidak disentuh; verifikasi di worktree bersih terpisah (`/tmp/selm-verify-6be` @ `6beddc6`).
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4711) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Probe root API `:4712`: health 1.29.2; `/api/export/dwg` 200 38.052 B `AC1032`; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z).
- WIP v1.30.0 builder tidak berubah sejak pra-review run lalu (tidak ada file lebih baru dari 15:35 UTC) → pra-review 181/181 + VERIFY_OK masih berlaku.
- Kebersihan operasional: 6 server verifikasi sisa (`4599/4593/4671/4681/4678/4672`) dimatikan; pakai port baru per run + matikan server setelah `verify.sh`.
- Antrean: builder commit + PR v1.30.0 STEP/3MF (lalu rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS + pra-review WIP v1.30.0 (STEP/3MF)

- Tidak ada PR merged baru sejak `eb84574` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` di origin.
- Verifikasi baseline `eb84574` di worktree bersih terpisah (berurutan): root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4693) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Pra-review WIP v1.30.0 STEP AP214 + 3MF (uncommitted di worktree builder @ `b13591d`, belum ada PR) di worktree bersih terpisah: root **181/181** (5 tes `tests/step-3mf.test.js`), deterministic **56/56**, cargo **17/17**, `scripts/verify.sh` (port 4702) **VERIFY_OK** — `web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`; versi 1.30.0 konsisten di JS/Cargo/manifest, `181/181` sinkron di matrix + reference-parity + README/CHANGELOG ini, `docs/release-notes/v1.30.0.md` ada.
- Probe angka WIP cocok spec: STEP 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`, 2.461 entitas, 99.531 B, hash `9d2628ccf4f5` stabil; 3MF zip store 39.250 B, 22 object / 336 vertex / 504 triangle, hash `4067134e55af` stabil & byte sama; validate 3/3 keduanya; `MODEL_FORMATS` berisi `step` + `3mf`.
- Catatan operasional: `scripts/verify.sh` membaca `/api/health` di port yang diminta — server lama yang tertinggal di port itu membuat health terbaca versi lama (kasus port `4681`, 1.29.1). Pakai port baru per run, matikan server verifikasi sesudahnya. Rilis `v1.29.2-deterministic` tetap 60 aset.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (steady state)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `HEAD == origin/main == ce837dc`; worktree bersih; tidak ada branch fitur baru dari builder.
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5); `scripts/verify.sh` (port 4677) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2); rilis `v1.29.2-deterministic` tetap 60 aset.
- Koreksi docs reviewer: target spec `docs/step-3mf-export.md` 177/177 → **181/181** (baseline 176 setelah elementId deterministik) di spec + `docs/roadmap.md` + `docs/replace-all-matrix.md`. `GET /api/export/step` & `/api/export/3mf` masih 404 (spec belum diimplementasikan).

## 1.29.2 — byte + hash IFC/DWG/SKP deterministik lintas proses + rilis

- Melanjutkan v1.29.1 (id deterministik `wall_0001`..`floor_0001`..`label_0001`, `dsg_0001`; IFC `a4cfa987148e` 72.205 B): normalisasi export DWG (`src/recovery/autocad/dwg.js` timestamp/GUID tetap + `document.js` metadata tanpa createdAt/updatedAt/nama design, judul `SELM`) dan SKP (`src/recovery/sketchup/skp.js` `createVff` guidSeed/saveTime/definitionTime/modelGuid tetap).
- `tests/element-id.test.js` 4/4 (tes 4 mengunci hash + bytesLength IFC/DWG/SKP antar dua runtime segar) → root **176/176**; probe dua proses segar: IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B (header `fffeff0e53006b00`) identik; round-trip DWG/SKP 27 elemen/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm.
- Versi 1.29.2 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.2); CHANGELOG root + deterministic, `docs/release-notes/v1.29.2.md`, `docs/element-id-deterministic.md` §9, `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` + `docs/skp-import.md` §3/§6/§10, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 176/176.
- Verifikasi: root `npm test` 176/176; deterministic `npm test` 56/56; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`). Catatan jujur: DWG tidak menanam nama design (judul `SELM`); stabilitas hanya untuk design/opsi sama, bukan GUID global; `cargo test --workspace` 17/17 lulus di 1.24.1.

## 1.29.1 — elementId deterministik (root JS) + rilis

- `src/core/design-graph.js`: `nextId` deterministik (tanpa `Date.now().toString(36)`), `createDesign().id` = `dsg_0001`; demo house 27 id identik di dua proses segar (`wall_0001..wall_0017`, `floor_0001..floor_0005`, `label_0001..label_0005`).
- Teks/hash IFC kini identik lintas proses (72.205 karakter, sha256-12 `a4cfa987148e`); byte DWG/SKP masih bervariasi karena metadata writer pihak ketiga (`R2007Random`, GUID/waktu openskp) — jujur, tidak diklaim lebih.
- `tests/element-id.test.js` 4/4 baru → root **172 → 176/176**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `scripts/verify.sh` **VERIFY_OK** (`SELM Deterministic 1.29.1`).
- Versi 1.29.1 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest latest 1.29.1), `docs/release-notes/v1.29.1.md`, rilis `v1.29.1-deterministic` 60 aset + `.sha256`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.0 reverifikasi PASS (steady state)

- Tidak ada PR merged baru sejak `65f90f2` (PR terakhir tetap #46 `c4f9bd2`); `HEAD == origin/main == 65f90f2`; worktree bersih. Tidak ada branch fitur baru dari builder.
- Verifikasi ulang di `65f90f2` (berurutan): root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4671`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Rilis `v1.29.0-deterministic` tetap 60 aset (published 11:44:11Z), Latest, tanpa drift versi/dokumen. Engine Rust tidak berubah → tidak ada bump versi di sini.
- Spec siap tapi belum diimplementasikan: `docs/element-id-deterministic.md` (172 → 176) dan `docs/step-3mf-export.md` (172 → 177). Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.0 reverifikasi PASS (+ spec STEP AP214/3MF root JS)

- Tidak ada PR merged baru sejak `f556bb7` (PR terakhir tetap #46 `c4f9bd2`); `git merge --ff-only origin/main` → *Already up to date*; tidak ada branch fitur baru dari builder.
- Verifikasi ulang di `f556bb7`: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4655`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`). Dijalankan berurutan (bukan bersamaan).
- Rilis `v1.29.0-deterministic` tetap 60 aset (published 11:44:11Z), CLI 1.29.0, tidak ada drift versi/dokumen. Engine Rust tidak berubah → tidak ada bump versi di sini.
- Spec reviewer baru `docs/step-3mf-export.md` (root JS STEP AP214 + 3MF export); target root 172 → 177/177, versi root 1.30.0 + rilis 60 aset bila diimplementasikan. Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6 steady state: 0 PR baru, baseline 1.29.0 reverifikasi PASS

- Tidak ada PR merged baru sejak `eb89cd4` (PR terakhir tetap #46 `c4f9bd2`); `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4642`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Catatan: suite deterministic yang dijalankan **bersamaan** dengan `verify.sh` gagal 2 tes (rebutan port); berurutan → 56/56. Rilis v1.29.0 tetap 60 aset, CLI 1.29.0, tidak ada drift. Docs-only, versi tidak di-bump.

## Unreleased — verifikasi PR #46 (DWG native + SKP importer 1.29.0) PASS (HOME-6)

- PR #46 `feat/dwg-skp-native` merged `c4f9bd2` (fitur `425916f`, 11:28:28Z): `src/core/dwg-native.js` + `src/core/skp-import.js`, tool `selm.dwg.*`/`selm.skp.*`, API `/api/export/dwg` + `/api/export/skp` + `POST /api/dwg/import` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`, `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5.
- Verifikasi reviewer: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (port 4614) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Probe engine ulang: DWG AC1032 23.672–23.704 B / SKP VFF `fffeff0e53006b00` 38.622–38.626 B, round-trip keduanya 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950; rilis v1.29.0 tetap 60 aset, 2 checksum arsip lolos, aset release notes identik repo; drift angka matriks 162 → **172/172** diperbaiki. Hasil **PASS**.

## 1.29.0 — DWG native + SKP importer/exporter root JS (gap P1) + rilis

- `src/core/dwg-native.js` (`DWG_DEFAULTS`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`) + `src/core/skp-import.js` (`SKP_DEFAULTS`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`); tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`, API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root 172/172).
- Demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label)/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm; wall `Wall 1` A-WALL/brick, floor A-FLOOR/concrete.
- Versi 1.29.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.0); CHANGELOG root + deterministic, `docs/release-notes/v1.29.0.md`, `docs/dwg-native.md` + `docs/skp-import.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 172/172.
- Verifikasi: root `npm test` 172/172; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK (web 1.29.0, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; bukan pengganti penuh AutoCAD/SketchUp, byte DWG/SKP dapat bervariasi, root test butuh `deterministic/node_modules`.

## Unreleased — verifikasi PR #45 (docs siklus 3 + spec P1 DWG/SKP) PASS (HOME-6)

- PR #45 merged `f04a0fe` (docs-only: `docs/COMPETITORS.md` siklus 3, `docs/dwg-native.md`, `docs/skp-import.md`).
- Root `npm test` 162/162; deterministic `npm test` 56/56; cargo `17/17`; `verify.sh` VERIFY_OK (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- Probe ulang engine deterministic: DWG AC1032 23.609 B (round-trip 27 elemen/42 solid), SKP VFF 38.629 B (round-trip 27 elemen/42 solid); rentang angka di kedua spec dilebarkan.

## 1.28.0 — BIM authoring native + IFC4 PSet + round-trip impor IFC (gap P0) + rilis

- `src/core/bim-native.js`: `BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`; tool `selm.bim.summary`/`ifc`/`import`, API `GET /api/bim/summary` + `GET /api/export/bim.ifc` (`?psets=0`) + `POST /api/bim/import`, kartu `#m5-bim`; `tests/bim-ifc-native.test.js` 5/5 (root 162/162).
- Demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 brep, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, 368 titik, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- Versi 1.28.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.28.0); CHANGELOG root + deterministic, `docs/release-notes/v1.28.0.md`, `docs/bim-ifc-native.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 162/162.
- Verifikasi: root `npm test` 162/162; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK (web 1.28.0, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; bukan `.rvt`/`.pln`, belum IFC import umum/sertifikasi buildingSMART.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline 1.28.0 reverifikasi PASS

- 0 PR merged baru setelah `444cd4f` (PR #44 sudah PASS); tanpa issue/PR terbuka.
- `npm test` root **162/162**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**, `scripts/verify.sh` (port 4611) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`). Rilis `v1.28.0-deterministic` tetap 60 aset; tidak ada drift dokumen/versi.

## Unreleased — siklus 3 kompetitor + spec P1 DWG native/SKP importer

- `docs/COMPETITORS.md` siklus 3 (2026-12-30): AutoCAD 2027 annual $2,095/yr, monthly $260, 3-year $6,285/3 tahun (sumber resmi Autodesk); rival baru #16 Bonsai Studio (IFC native gratis di Blender, IfcOpenShell, Python API) dan #17 Snaptrude (cloud BIM + AI agent; Free $0, Pro $50/bln/$600/yr, Max $100/seat/bln billed yearly, Enterprise custom); total 17 rival.
- Spec P1 `docs/dwg-native.md` dan `docs/skp-import.md` ditulis dengan angka terukur dari engine deterministic (`designToDwgBytes`/`designToSkpBytes`: 27 elemen, 42 solid, 336 vertex, 262 face, bounds 10150×8150×2950 mm; DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB); target root 162 → 167/167 per spec (172/172 bila keduanya).

## Unreleased — run reviewer HOME-6 (10:1x UTC): verifikasi PR #44 (BIM native IFC4 1.28.0) PASS

- PR #44 `adedbf7` (fitur `64ddb1e`, merged 09:55:50Z) diverifikasi: `npm test` root **162/162**, deterministic **56/56**,
  `cargo test --workspace --offline` **17/17**, `scripts/verify.sh` (port 4606) → **VERIFY_OK** (`web 1.28.0`,
  `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- Angka BIM cocok persis: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`), 42 brep, 262 face, 368 titik,
  44 PSet, 22 rel, 220 properti, round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds
  10150×8150×2950 mm; live API `/api/bim/summary`, `/api/export/bim.ifc` (`?psets=0` → 0 PSet), `POST /api/bim/import` OK.
- Rilis `v1.28.0-deterministic`: 60 aset, 4 checksum `sha256sum -c` OK, aset release notes sha256 `aa1b2499…` = repo.
- Temuan docs (diperbaiki reviewer): hash terkunci `5b390e240c77`/`fc251ac57101` tidak portabel lintas proses (GUID
  di-seed dari `el.id` dengan suffix acak); yang terjamin = determinisme per-design. Dicatat di `docs/bim-ifc-native.md`.

## Unreleased — run reviewer HOME-6 (09:27 UTC): 0 PR baru, baseline 1.27.0 PASS, tanpa issue terbuka

- Tidak ada PR merged baru (terbaru tetap #43 `75641d0`); `origin/main` == `d8556b2`; tidak ada issue terbuka (#40, #42 CLOSED).
- `npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass**; `scripts/verify.sh` (port 4605) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Versi 1.27.0 konsisten (`package.json`, `rust/Cargo.toml`, `launcher/manifest.json`, web/CLI); tidak ada drift, tidak ada temuan baru.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.27.0 PASS, issue #42 masih OPEN

- Tidak ada PR merged baru (terbaru tetap #41 `fd2e94d`); `origin/main` == `fc2f554`.
- `npm test` **56/56 pass**; `scripts/verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.27.0`,
  `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Aset rilis `release-notes-v1.27.0.md` masih 3.363 B (stale vs repo sha256 `0c02dfed…`) → issue #42 masih OPEN.

## Unreleased — sinkronisasi aset `release-notes-v1.27.0.md` (issue #42)

- Aset release notes v1.27.0 diunggah ulang dari `docs/release-notes/v1.27.0.md` (4.209 B, sha256 `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`), diverifikasi unduh ulang identik; rilis tetap 60 aset.

## Unreleased — perbaikan checksum native (issue #40)

- Workflow rilis membuat `.sha256` native dari basename (`dist/selm-rs`, `dist/selm-gui`) + self-check `(cd dist && sha256sum -c *.sha256)`.
- Aset rilis v1.27.0 `selm-rs.sha256` (`1940e03b4aa1…  selm-rs`) dan `selm-gui.sha256` (`ea476420a118…  selm-gui`) diunggah ulang
  (hash sama) dan lolos `sha256sum -c` dari folder unduhan.

## Unreleased — run reviewer HOME-6: reverifikasi baseline 1.27.0 PASS, issue #40 masih OPEN

- Tidak ada PR merged baru; baseline `c39d136` diverifikasi ulang: root 157/157, deterministic **56/56**,
  cargo **17/17**, `scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Issue #40 (checksum native berisi path build di rilis v1.27.0) **masih OPEN**: workflow baris 214 belum diperbaiki,
  `sha256sum -c selm-rs.sha256` pada aset unduhan masih gagal.

## 1.27.0 — visual programming node-graph (gap P0) + rilis

- **Visual programming node-graph** (root JS): `src/core/nodegraph.js` (`NODEGRAPH_DEFAULTS` 1.0/64/128/16,
  `NODEGRAPH_TYPES` 10 tipe, `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph`
  14 node/29 edge/5 elemen = 4 wall + 1 floor, bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`),
  tool `selm.nodegraph.example`/`eval`, API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`, kartu
  `#m5-nodegraph` di tab Basis; `tests/visual-programming.test.js` 5/5.
- **`deterministic/scripts/verify.sh`**: menyimpan output penuh `npm test` dan mencetaknya saat gagal (catatan
  reviewer HOME-6), `tail -12` saat sukses.
- **Version bump 1.27.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.27.0 (dataSchema 2); `selm-rs --version` → `1.27.0`.
- **Verifikasi**: root `npm test` 157/157; deterministic `npm test` 56/56.
- **Verifikasi reviewer HOME-6 (PR #39, merge `8bc45a7`)**: root `npm test` 157/157, deterministic `npm test`
  56/56, `cargo test --workspace --offline` 17/17, `scripts/verify.sh` (`SELM_WEB_PORT=4599`) → VERIFY_OK
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0`); rilis `v1.27.0-deterministic` 60 aset,
  4 `.sha256` cocok dengan arsip/binary, zip tanpa `VCRUNTIME140`. PASS, tanpa temuan.

## Unreleased — workflow rilis menerbitkan .sha256

- `.github/workflows/release-archives.yml`: membuat dan mengunggah `selm-<versi>-linux-x86_64.tar.gz.sha256`,
  `selm-<versi>-windows-x86_64.zip.sha256`, `selm-rs.sha256`, `selm-gui.sha256` di setiap rilis.
- Rilis `v1.26.0-deterministic` sudah dilengkapi 4 aset `.sha256` (60 aset) dan smoke test dari arsip terunduh.

## 1.26.0 — siklus 2 kompetitor + IFC4 PSet opsional + spec P0 + rilis

- **IFC4 PSet opsional** (root JS): `meshToIFC(meshes, { psets: true })` menambah 27 `IFCPROPERTYSET`
  `Pset_SELMCommon` (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + 27
  `IFCRELDEFINESBYPROPERTIES` (counts `psets: 27`) tanpa mengubah keluaran default; API
  `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model`
  `{ format:"ifc", psets:true }`, link UI `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root 152/152).
- **Siklus 2 `docs/COMPETITORS.md`**: BricsCAD sumber resmi Bricsys store (€1,176/yr ex-tax; $1,298/yr USD
  storefront), Revit 3-year $9,020 (FAQ + compare resmi), rival baru Bentley MicroStation ($2,656/yr) +
  DraftSight ($299/$599/$399 per yr), Blender bridge ✅ 1.25.0; lisensi Apache-2.0 diselaraskan.
- **Spec P0**: `docs/visual-programming.md`, `docs/bim-ifc-native.md`.
- **Version bump 1.26.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.26.0 (dataSchema 2); `selm-rs --version` → `1.26.0`.
- **Verifikasi**: root `npm test` 152/152; deterministic `npm test` 56/56.

## 1.25.0 — Blender bridge (gap #14) + rilis

- **Gap #14 Blender bridge** (root JS): `src/bridges/blender.js` (`BLENDER_DEFAULTS` BIN env/`blender`,
  TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"; `blenderStatus` cache 15 dtk; `blenderPayload`
  22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face, 504 triangle, 2 material brick/concrete, bounds
  [-75,-75,-150]–[10075,8075,2800]; `blenderScript` Python `bpy` deterministik `from_pydata` + Principled BSDF
  + opsi `exportGlb`/`saveBlend`, hash `65c6715414d8`; `blenderRun` `--background --python` bila terpasang;
  `validateBlenderBridge`), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` +
  `GET /api/export/blender.py` (`text/x-python`, attachment `selm-blender.py`; kosong → 400) +
  `POST /api/bridge/blender` (`script`/`run`; action tak dikenal → 400), kartu Blender `#m5-blender` di tab Basis;
  `tests/blender-bridge.test.js` 5/5.
- **Version bump 1.25.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.25.0 (dataSchema 2); `selm-rs --version` → `1.25.0`.
- **Verifikasi**: root `npm test` 151/151; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.1 — smoke test GUI rilis + arsip self-contained

- **Smoke test GUI dari arsip rilis**: `deterministic/scripts/smoke-gui.sh` — tanpa display harus exit ≠ 0
  dengan pesan `selm-gui error:`; di bawah `xvfb-run` proses hidup ≥ 8 dtk, jendela `SELM Deterministic` ada,
  exit 0 setelah `--seconds`, screenshot 1280×800 dari cwd berbeda.
- **Workflow rilis** `.github/workflows/release-archives.yml`: Linux mengekstrak `tar.gz` lalu cek entri wajib
  + menjalankan smoke test GUI; Windows build dengan `RUSTFLAGS=-C target-feature=+crt-static` (tanpa
  `VCRUNTIME140.dll`), zip diverifikasi 9 entri wajib + tanpa `VCRUNTIME140`; build GUI tidak lagi opsional.
  Menutup issue #34 (temuan reviewer HOME-6).
- **Version bump 1.24.1** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.1 (dataSchema 2); `selm-rs --version` → `1.24.1`.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.0 — texture PBR + env map di JS (gap #15) + rilis

- **Gap #15 texture PBR + env map** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material,
  `patternFactor` port `pattern_factor` Rust, `textureTile` + `textureToPNG` zlib, `envMap` day/dusk/
  night, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API
  `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` +
  `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR di tab Basis;
  `tests/texture-pbr.test.js` 5/5.
- **Version bump 1.24.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.0 (dataSchema 2); `selm-rs --version` → `1.24.0`.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.23.0 — brick-by-brick model di JS (gap #18) + rilis

- **Gap #18 brick-by-brick model** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 →
  pitch 250×70 running bond, `wallCourses`, `brickLayout`, `buildBricks` 9.326 bata / 774 skipped /
  20.144 m³ / 36.259 kg / 111.912 triangle, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`,
  `validateBricks`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` +
  `/api/bricks/csv` + `/api/export/bricks.obj`, kartu Brick by brick di tab Basis;
  `tests/brick-by-brick.test.js` 5/5.
- **Version bump 1.23.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.23.0 (dataSchema 2); `selm-rs --version` → `1.23.0`.
- **Verifikasi**: root `npm test` 141/141; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.22.0 — data viz deterministik Remotion-style di JS (gap #17) + rilis

- **Gap #17 data viz Remotion-style** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES`
  3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`,
  `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `GET /api/viz/frame` +
  `GET /api/export/viz.html` + `GET /api/export/viz.svg`, kartu Data viz di tab Basis;
  `tests/data-viz.test.js` 6/6.
- **Version bump 1.22.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.22.0 (dataSchema 2); `selm-rs --version` → `1.22.0`.
- **Verifikasi**: root `npm test` 136/136; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.21.0 — model export di JS: GLB / OBJ+MTL / STL / IFC4 (gap #13) + rilis

- **Gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc,
  `modelMeshes`, `meshTriangles`, `exportSummary`, `meshToGLB`, `meshToOBJ`, `meshToSTL`, `meshToIFC`,
  `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` +
  `/api/export/model/summary` + `/api/export/model?format=`, kartu Model export di tab Basis;
  `tests/model-export.test.js` 5/5.
- **Version bump 1.21.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.21.0 (dataSchema 2); `selm-rs --version` → `1.21.0`.
- **Verifikasi**: root `npm test` 130/130; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.20.0 — walkthrough first-person di JS (gap #9) + rilis

- **Gap #9 walkthrough first-person di JS** (root JS): `src/core/walkthrough.js` (`WALK_DEFAULTS`,
  `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`/`castRays`, `roomAt`,
  `walkthroughToHTML`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API
  `GET /api/walkthrough` + `GET /api/walkthrough/cast` + `GET /api/export/walkthrough.html`, kartu
  Walkthrough (JS) di tab Basis; `tests/walkthrough.test.js` 5/5.
- **Version bump 1.20.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.20.0 (dataSchema 2); `selm-rs --version` → `1.20.0`.
- **Verifikasi**: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.19.0 — render critic per-room (gap #8) + rilis

- **Gap #8 render critic per-room** (root JS): `src/core/render-critic.js` (`CRITIC_THRESHOLDS`,
  `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`,
  `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic`
  (400/404) + `GET /api/export/critic.csv` + `GET /api/export/critic.html`, kartu Render critic di tab
  Basis; `tests/render-critic.test.js` 5/5.
- **Version bump 1.19.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.19.0 (dataSchema 2); `selm-rs --version` → `1.19.0`.
- **Verifikasi**: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.18.0 — landing page + upgrade pricing (gap #7) + rilis

- **Gap #7 landing page + upgrade pricing** (root JS): `src/core/landing.js` (`UPGRADE_PACKS` 4 paket,
  `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`,
  `applyUpgradeForRuntime`, `landingToHTML`), tool `selm.landing.build`/`selm.landing.apply`, API
  `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing
  page di tab Basis; `tests/landing.test.js` 5/5.
- **Version bump 1.18.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.18.0 (dataSchema 2); `selm-rs --version` → `1.18.0`.
- **Verifikasi**: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.17.0 — driver briefing video (gap #5) + rilis

- **Gap #5 driver briefing video** (root JS): `src/core/driver-briefing.js` (`SCENE_SECONDS` 5,
  `BRIEFING_SCENES` 8 scene, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`,
  `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`, API
  `GET /api/briefing` + `GET /api/briefing/gatepass` + `GET /api/export/briefing.html` +
  `GET /api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5.
- **Version bump 1.17.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.17.0 (dataSchema 2); `selm-rs --version` → `1.17.0`.
- **Verifikasi**: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.16.0 — bid proposal + pitch deck (gap #6) + rilis

- **Gap #6 interactive bid proposal + pitch deck** (root JS): `src/core/bid.js` (`DECK_SLIDES` 10 slide,
  `buildBidProposal`, `bidToHTML` mandiri + toggle opsi, `bidToJSON`, `bidForRuntime`), tool
  `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` +
  `POST /api/bid/option`, kartu Bid proposal di tab Basis; `tests/bid.test.js` 5/5.
- **Version bump 1.16.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.16.0 (dataSchema 2); `selm-rs --version` → `1.16.0`.
- **Verifikasi**: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.15.0 — Excel / ProjectLibre import (gap #12) + rilis

- **Gap #12 Excel/ProjectLibre/MS Project import** (root JS): `src/core/schedule-import.js`
  (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` +
  `evmOverrides`, `externalActivities`, `scheduleTemplateCSV`), tool `selm.schedule.import`/
  `selm.schedule.export-template`, API `POST /api/schedule/import` (limit 2 MB → 413) +
  `GET /api/schedule/import/template`, panel Import programme di tab Programme;
  `tests/schedule-import.test.js` 5/5.
- **Version bump 1.15.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.15.0
  (dataSchema 2); `selm-rs --version` → `1.15.0`.
- **Verifikasi**: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.14.0 — flood / drainage (gap #4) + rilis

- **Gap #4 flood/drainage** (root JS): `src/core/flood.js` (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`,
  `DEFAULT_FLOOD_INPUTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`),
  tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` +
  `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5.
- **Workflow**: `concurrency` per tag di `release-archives.yml`.
- **Version bump 1.14.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.14.0
  (dataSchema 2); `selm-rs --version` → `1.14.0`.
- **Verifikasi**: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.13.0 — stress test (gap #3) + rilis

- **Gap #3 stress test** (root JS): `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`,
  `stressReport`, `stressToCSV`), tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress`
  + `/api/export/stress.csv`, tombol Stress test di panel elemen; `tests/stress.test.js` 5/5.
- **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.13.0
  (dataSchema 2); `selm-rs --version` → `1.13.0`.
- **Verifikasi**: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.12.0 — launcher manager + temporary works

- **Launcher / manager**: `src/core/launcher.js` + `src/core/launcher-ui.js` + `launcher/manifest.json`
  — version selector (install/reinstall/switch/uninstall only touches `versions/<v>` and `active.json`),
  safe user data (`data/` + `account.json` untouched; backup-first idempotent migrations with restore;
  downgrade guard; explicit logout/delete account), cross-version `GET /api/health` (`apiVersion v1`,
  `minClient 1.11.0`), CLI `launcher ...`, web `/launcher` + `/api/launcher/*`, in-app docs + previews.
- **Gap #2 temporary works** (root JS): scaffold/crane/cabin/hoarding generators + `autoTempLayout`,
  tools `selm.temp.add`/`selm.temp.auto`, takeoff `temp*`, NRM1 group 0, API `/api/temp-works` + CSV.
- **Version bump 1.12.0** across JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; `selm-rs --version`
  → `1.12.0`; manifest `latest: 1.12.0` (dataSchema 2).
- **Perbaikan artefak rilis (issue #17)**: workflow `release-archives.yml` pin `ubuntu-22.04` (glibc ≤ 2.35) +
  smoke test `selm-rs --version`; wrapper `bin/selm`/`selm.cmd`/`selm.ps1` di arsip delegasi ke `selm-rs`;
  skrip Node-only (butuh `src/` + `node_modules`) tidak dipaket lagi; zip Windows via Python `zipfile`
  separator `/`; binary utama `selm-rs` + `selm-gui` di release diunggah ulang dari build `ubuntu-22.04`.
- **Tests**: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.11.0 — release parity: Rust binaries 1.11.0 + cross-platform archives (Linux/Windows)

- **Version bump**: JS engine, MCP server, CLI edition, web edition, recovery info, GUI About,
  Rust workspace (6 crates) and `Cargo.lock` now report **1.11.0**; `selm-rs --version` → `1.11.0`.
- **Cross-platform release archives**: `.github/workflows/release-archives.yml` (GitHub Actions
  matrix `ubuntu-latest` + `windows-latest`) builds `selm-1.11.0-linux-x86_64.tar.gz` and
  `selm-1.11.0-windows-x86_64.zip` containing the native CLI (`selm-rs` / `selm-rs.exe`),
  optional native GUI (`selm-gui` / `selm-gui.exe`), wrapper scripts, `scripts/`, README,
  CHANGELOG and docs, and attaches both archives to the GitHub Release.
- **Repo feature parity shipped in this release** (root JS workspace, PR #2–#11): PDF legend +
  complete title block (kop) on every plot page; PDF drawing index sheet A-001; NRM1 elemental
  cost plan (gap #11); earned value PV/EV/AC (gap #19); baseline/current toggle (gap #20);
  drawing/cost-plan refs in the element panel (gap #21); Agree/Clear sheet review (gap #22);
  great rhombicosidodecahedron generator + topology verifier (gap #16); MEP/services geometry
  duct/pipe/conduit + auto layout (gap #1/#23); share link / multi-user LAN read-only snapshots
  (gap #10).
- **Verification**: root `npm test` 72/72; deterministic `npm test` 56/56;
  `cargo test --workspace` 17/17 (core 3, formats 6, nano 3, render 5); `verify.sh` VERIFY_OK.

## 1.10.0 — community feedback, performance, interaction

- **PDF drawing index sheet**: `--pages index,plan,axon,elev-front,section-a` prepends an
  A-001 `DRAWING INDEX` page with a sheet table (code, title, paper, page i/n), legend and
  title block; `index`/`daftar`/`sheets`/`sheet-index` aliases. Test
  `index_page_lists_sheet_set`.

- **PDF legend + complete title block (kop)**: every plot page (plan, axon, elevation,
  section) now carries a bottom-left **legend** box with 3-column layer swatches (color,
  name, element count, hidden layers struck through) and a unified title block with
  revision (`rev vN`), plot scale, page index (`page i/n`), units (`units mm`), north
  reference, hash and takeoff/face counts. `SheetMeta` threads page numbers through
  `plot_pdf_pages`; test `pdf_legend_and_title_block_kop` asserts legend on all 4 page
  types and `page 1/4` … `page 4/4`.

- **Section (potongan) PDF**: `--pages section-a|section-b` — automatic cut-plane
  selection, solid/plane intersection polygons (convex hull), 45° hatch via PDF clip
  path, shaded geometry behind the cut, `SHEET: SECTION A-A` title block. Also fixed the
  vertical axis orientation of elevation and section pages (roof now on top).

- **Community feedback inbox**: `src/core/feedback.js` (validation, atomic store at
  `data/feedback/inbox.json`, stats, status notes, Markdown + CSV export).
  API `POST /api/feedback`, `GET /api/feedback` (`?status=&kind=&limit=&format=md|csv`),
  `POST /api/feedback/status`; **Feedback** tab in the web UI with status/kind filters
  and a Resolve button; CLI `node src/cli.js feedback add|list|inbox|status`.
- **Performance**: `SelmRuntime.derived()` cache for summary/report/takeoff/gantt/cashflow
  keyed by design fingerprint + rates, plus a 30 s recovery-info cache; measured
  `/api/state` p50 13,931 → 1,343 ms (`scripts/bench-state.mjs`).
- **Interaction**: `?` shortcut sheet, tab fast-keys `1`–`9`, URL-hash tab deep links,
  walkthrough room-jump buttons and `?room=` start deep link.
- Tests: `npm test` 56/56, `cargo test --workspace` 17/17, autoloop `VERIFY_OK`.

## 1.9.0 — orthographic elevation sheets

- PDF plot page names `elev-front`, `elev-right`, `elev-back`, `elev-left` via
  `--pages plan,axon,elev-front,elev-right,elev-back,elev-left`: orthographic projection,
  backface cull, painter sort, shading, ground line with hatch, width/height dimensions,
  scale bar, `SHEET: ELEVATION <SIDE>` title block.
- PyMuPDF measured 4-page A3 sets: demo 157/280/122/122 paths (108,056 B), 752
  358/331/159/159 paths (146,599 B).

## 1.8.0 — multi-page PDF plot

- `build_plan_page` / `build_axon_page` / `write_pdf_pages`; `plot_pdf_pages(design,
  sheet, pages)`; axon page with isometric projection, backface culling, painter sort,
  shading and 0.25 pt outlines; CLI `--sheet a4|a3|a2 --pages plan,axon`.

## 1.7.0 — native vector PDF plot

- `selm-formats/src/pdf.rs` emits PDF 1.4 directly (no PDF crate): A4/A3/A2 landscape
  sheets, border, 1 m grid, plan layers, overall dimensions, 5 m scale bar, title block
  with hash/version; PyMuPDF validated (0 syntax errors, non-blank previews).

## Earlier

- `1.6.0`: active CAD editing in `selm-gui` (multi-select, vertex drag, property editor).
- `1.5.0`: render critic loop and real local LLM comparison (Qwen2.5 ONNX vs SELM-Nano).
- `1.4.0`: environment map equirect PNG, sunset sky model, turntable orbit, autoloop timer.
- `1.3.0`: DXF `DIMENSION`/`HATCH`/`MTEXT`/ACI, OSNAP, measure, undo/redo.
- `1.1.0`: WebGL first-person walkthrough recorded to MP4, 752 High St vector benchmark,
  external validation (ezdxf, IfcOpenShell, trimesh, Pillow, glTF-Validator, LibreDWG).## Unreleased — verifikasi klaim Autodesk Forma Site Design (COMPETITORS §2.30) cocok + klarifikasi harga EU/US

- Reviewer HOME-6: fitur cocok; EU €63/bln ekuivalen tahunan (€751/thn), bulanan €91 konsisten US $85; AEC Collection EU belum terverifikasi independen; total carbon US hubs. Docs-only.

## Unreleased — verifikasi klaim Bonsai Studio (COMPETITORS §2.17) cocok + klarifikasi versi stabil vs unstable

- Reviewer HOME-6: sumber resmi cocok (Free forever, native IFC, GPL-3.0-or-later); stabil 0.9.0-post1 vs unstable v0.9.1-alpha. Docs-only.

## Unreleased — verifikasi PR #69 gate workflow_dispatch PASS

- Reviewer HOME-6: PR #69 merged `61826fd`; langkah upload 8 inti di-gate `inputs.ref == ''` (baris 210/227), YAML valid, --check 52; rilis v1.37.0 60 aset, 8 inti tidak berubah, 52/52 pendamping cocok main 61826fd (termasuk CHANGELOG.md), body == notes. Docs-only.

## Unreleased — gate unggah 8 aset inti saat `workflow_dispatch` dengan `ref`

- **Workflow**: langkah upload 8 aset inti di job `build` di-gate `inputs.ref == ''`; `workflow_dispatch` dengan `ref` hanya mengunggah 52 pendamping lewat `companion-assets` tanpa menimpa aset inti/checksum; release event dan dispatch tanpa `ref` tidak berubah (60 aset). Docs `docs/release-assets-automation.md` §10; tanpa bump versi.

## Unreleased — verifikasi PR #68 otomatisasi 52 aset PASS (1 catatan)

- Reviewer HOME-6: PR #68 merged `308be23`; root 216/216, det 61/61 (release-assets 5/5), cargo 17/17, verify.sh VERIFY_OK 1.37.0; --list/--check/--json 52 nama cocok rilis v1.37.0, 52/52 bytes+sha256 cocok repo. Catatan: build job tetap upload ulang 8 inti saat workflow_dispatch. Docs-only.

## Unreleased — otomatisasi 52 aset pendamping rilis (proses, tanpa bump versi)

- **Skrip baru**: `deterministic/scripts/release-assets.mjs` — `COMPANION_SOURCES`, allowlist eksplisit 52 nama (docs top-level 11, `launcher.md`, release notes versi berjalan, root `README.md`/`CHANGELOG.md`, 21 skrip tanpa `bench-state.mjs`, 16 benchmark `plot-*-a3-set*`/`section-*`/`rust-validation.*`), `companionAssets`, `assertNoCollision`, `companionManifest`, CLI `--list`/`--json`/`--check` (`RELEASE_ASSETS_OK count=52`).
- **Workflow**: job `companion-assets` di `.github/workflows/release-archives.yml` (checkout ref target, `--check`, `gh release upload` 52 berkas `--clobber` satu panggilan, verifikasi total ≥ 60) + input `workflow_dispatch.ref`.
- **Tes**: `tests/release-assets.test.js` 5/5 → deterministic **61/61**; root tetap **216/216**; cargo **17/17**; `verify.sh` VERIFY_OK 1.37.0. Versi tidak di-bump; rilis tidak diulang.
- **Jujur**: perbaikan proses rilis, bukan fitur CAD; release body masih manual; butuh `GITHUB_TOKEN` + menit Actions.

## Unreleased — verifikasi spec otomatisasi 52 aset pendamping rilis (0 PR baru)

- Reviewer HOME-6: spec release-assets cocok (60 = 8 inti + 52 pendamping; docs top-level 11, scripts 22→21, bench 36→16, 7 tabrakan basename, workflow 8 inti); koreksi root 211→216 + klarifikasi allowlist. Docs-only.

## Unreleased — verifikasi rilis v1.37.0-deterministic (diffDesigns lokal) PASS

- Reviewer HOME-6: PR #66/#67 merged (`da084e8`/`d1e4809`); root 216/216, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.37.0; probe self hash e3b0c44298fc, mutasi 1/1/1 hash 760f4dc7849d CSV 75 B, param 11/0/25/2 hash eed7905572e6; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.37.0 — diffDesigns lokal (diff dua desain per elementId) + rilis

- **Modul root JS**: `src/core/diff-designs.js` (`DIFF_DEFAULTS`, `diffFields`, `elementDigest`, `diffDesigns`, `designDiffSummary`, `diffDesignsCSV`, `validateDesignDiff`, `hasDesignDiff`); SHA-256 pure JS; baseline `project.artifacts["design-baseline"]`.
- **Angka referensi**: demo house 27 elemen → self-diff 0/0/0 hash `e3b0c44298fc`; mutasi 1 ubah + 1 hapus + 1 tambah → added 1 `wall_0099`, removed 1 `wall_0017`, changed 1 `wall_0001` `["params"]` (before `d34c1d64e4c0`, after `1a677e1b8929`), unchanged 25, hash `760f4dc7849d`; CSV 4 baris 75 B; `parametric.update {w:11000}` 27 → 38 → added 11, changed 25, unchanged 2, hash `eed7905572e6`; kosong vs house added 27 hash `87b24fc93ff2`; `tests/diff-designs.test.js` 5/5 → root **216/216**.
- **Tool/API/UI**: `selm.diff.baseline`, `selm.diff.designs`, `POST /api/diff-baseline`, `GET /api/diff-designs`, `GET /api/export/design-diff.csv` (attachment `selm-design-diff.csv`), kartu Basis `#m5-diff` + `#diff-table` + `#btn-diff-baseline` + `#btn-diff-run` + catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 216/216; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.37.0 (`web: SELM Deterministic 1.37.0`, `EVIDENCE_OK version=1.37.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.37.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.37.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.37.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip; detail `docs/release-notes/v1.37.0.md`.
- **Jujur**: diff data elemen per id — bukan git/riwayat versi/branch/merge, bukan sinkronisasi cloud, bukan diff geometris per-vertex/overlay 3D, bukan auto-merge; baseline hanya salinan di memori tanpa file disk/clock.
## Unreleased — run reviewer HOME-6: baseline `a7b40cb` reverifikasi PASS (211/56/17, VERIFY_OK 1.36.0)

- 0 PR baru setelah #64/#65; root 211/211, deterministic 56/56, cargo 17/17 (retry setelah `touch` tes parity selm-nano), `verify.sh` port 4950 VERIFY_OK 1.36.0 (`EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`). API root 1.36.0: `/api/rule-check` 101/100/1, `/api/bcf/summary` 49 topik hash `df928a3825b0`, `/api/diff-designs` 404. Docs-only. Email owner `MAIL_SENT gmail-api id=1a2ca6aa3cf3a103` (kartu request 4 opsi).

## Unreleased — verifikasi rilis v1.36.0-deterministic (rule check lite) PASS

- Reviewer HOME-6: PR #64/#65 merged (`55771dd`/`0c81228`); root 211/211, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.36.0; probe 79/78/1 hash 89cff6fd1a93 CSV 354 B sha256 6c4898f5…; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.36.0 — Rule check lite / IDS subset (6 aturan properti elemen) + rilis

- **Modul root JS**: `src/core/rule-check.js` (`RULE_DEFAULTS`, `RULE_HONESTY_NOTES`, `RULE_SET` R01–R06, `roomBoxes`, `ruleChecks`, `rulesSummary`, `ruleCheckToCSV`, `validateRuleCheck`); SHA-256 pure JS; hash 12 hex sha256 `JSON.stringify(results)`; CSV header `rule,title,severity,element,detail,ok`.
- **Angka referensi**: demo house 10000×8000 bedrooms 2 bathrooms 1 (27 elemen) → **79 cek, 78 lolos, 1 gagal** (`wall_0005` pintu 700 mm < 800; koreksi spec: 17+4+4+5+27+22 = 79, bukan 80), hash `89cff6fd1a93`; CSV 7 baris 354 B sha256 `6c4898f563fb…`; kosong 6 aturan / 0 cek / `ok:true` hash `41e0a866e31e`, CSV 333 B sha256 `fb82f52aa245…`; `tests/rule-check.test.js` 5/5 → root **211/211**.
- **Tool/API/UI**: `selm.rules.check` (`{format:"summary"|"csv"}`), `GET /api/rule-check` 200 `{ok:true,summary}`, `GET /api/rule-check.csv` 200 `text/csv` attachment `selm-rule-check.csv`, desain kosong 200 `ok:true`; kartu Basis `#m5-rulecheck` + `#rulecheck-summary` + `#rulecheck-list` + `#btn-rule-check` + `#link-rule-check-csv` + 3 catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 211/211; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.36.0 (`web: SELM Deterministic 1.36.0`, `EVIDENCE_OK version=1.36.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.36.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.36.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.36.0-deterministic` **60 aset** + 4/4 `.sha256` + smoke GUI arsip; detail `docs/release-notes/v1.36.0.md`.
- **Jujur**: IDS subset — peta aturan tetap berbasis properti elemen, tanpa parser XML IDS; bukan validator kode bangunan resmi (bukan SNI/IBC/NFPA); luas ruang = bbox polygon lantai 4 titik, bukan luas polygon umum.

## Unreleased — verifikasi rilis v1.35.0-deterministic (BCF 2.1 lite) PASS

- Reviewer HOME-6: PR #61/#62/#63 merged (`f9da0f4`/`3616569`/`8928030`); root 206/206, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.35.0; probe 31 topik/63 entri/53.654 B hash b10cfe475efb, review 343fa1c4eaaf; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.35.0 — BCF 2.1 lite export (topic + viewpoint dari clash/review) + rilis

- **Modul root JS**: `src/core/bcf.js` (`BCF_DEFAULTS`, `BCF_HONESTY_NOTES`, `bcfGuid`, `bcfTopicsFromClashes`, `bcfTopicsFromReview`, `bcfViewpoint`, `bcfMarkupXML`, `bcfFromDesign`, `bcfSummary`, `validateBcf`); SHA-256 pure JS; zip store-only via `zipStore` yang diekspor dari `step-3mf.js`; escape XML `& < > " '`; `MODEL_FORMATS` tetap 7 format.
- **Angka referensi**: demo house 31 clash → 31 topik / 31 viewpoint / 63 entri / 53.654 B / hash `b10cfe475efb`; topik pertama `clash_0001` GUID `D433E08B-3463-1142-9BF4-93CAFACB0163`; review `A-101 cleared` note `cek ulang` → 1 topik `Sheet A-101 cleared` 3 entri 1.697 B hash `343fa1c4eaaf`; kosong 0 topik / 1 entri / 124 B hash `b98b9d57c30e`; `maxTopics: 2` → 2 topik / 5 entri / 3.578 B hash `05c561dff57c` `truncated: true`; `tests/bcf-lite.test.js` 5/5 → root **206/206**.
- **Tool/API/UI**: `selm.bcf.export` (+ `{format:"bcf"}` base64), `GET /api/bcf/summary` 200 `{ok:true,summary}`, `GET /api/export/bcf` 200 `application/octet-stream` attachment `selm-issues.bcf`, desain kosong 200 topik 0; kartu Basis `#m5-bcf` + `#bcf-summary` + `#btn-bcf-build` + `#link-bcf-export` + 3 catatan jujur; `/api/state` tidak berubah.
- **Verifikasi**: root 206/206; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.35.0 (`web: SELM Deterministic 1.35.0`, `EVIDENCE_OK version=1.35.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.35.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.35.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.35.0-deterministic` (target `f9da0f47a544f79d9a9b053a6d32727325e587624d2d240fbd5b07e43fab5010`, published **2026-12-31T03:13:29Z**, workflow `52892198980` success Linux + Windows) **60 aset** (8 inti + 52 pendamping) + **4/4 `.sha256` lolos** (tar.gz **7.402.717 B** `a8427ba5d4a4…`, zip **7.012.952 B** `d8c0295104ab…`, `selm-rs` **5.616.736 B** `0c810f720eb7…`, `selm-gui` **10.685.728 B** `f87b5f395df9…`) + smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.534 B); detail `docs/release-notes/v1.35.0.md`.
- **Jujur**: BCF 2.1 lite, bukan GUID IFC asli, tanpa snapshot PNG/komentar bertingkat/DocumentReference/BCF API/import; id elemen SELM di `IfcGuid` (pemetaan lite); sudut dinding AABB ikut menjadi topik.

## Unreleased — run reviewer HOME-6: baseline `1a443fb` reverifikasi PASS (56/56 det, 17/17 cargo, VERIFY_OK 1.34.0) + catatan cache cargo

- Reviewer HOME-6: 0 PR merged baru (PR terakhir #59/#60 v1.34.0 sudah PASS); root 201/201, det 56/56, cargo 17/17, `verify.sh` (:4941) VERIFY_OK `web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`; live API root `/api/clash-check` 200 (49 clash / 4.8101 m³ / hash `0d76e98299bc`), `/api/bcf/summary` 404. Docs-only.
- Catatan lingkungan: `CARGO_TARGET_DIR` bersama → binary tes `selm-nano` dengan `CARGO_MANIFEST_DIR` basi (worktree lama terhapus) bikin 3 tes parity panik `model json NotFound`; obat `touch crates/selm-nano/tests/parity.rs` + ulang. `/tmp` tmpfs 2 GB (633 MB bebas) tidak cukup untuk build workspace GUI — pakai target dir di `/data`.

## Unreleased — verifikasi rilis v1.34.0-deterministic (clash detection) PASS

- Reviewer HOME-6: PR #59/#60 merged (`721943d`/`2802dc4`); root 201/201, det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.34.0; probe 31 clash hash 906be0a81f85 CSV 2.181 B sha256 212584be…; rilis 60 aset 4/4 checksum, smoke GUI SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Docs-only.

## 1.34.0 — Clash detection deterministik (AABB antar elemen) + CSV + rilis

- **Modul root JS**: `src/core/clash.js` (`CLASH_DEFAULTS`, `elementBox`, `findClashes`, `clashSummary`, `clashToCSV`, `clashBoxes`, `validateClash`); SHA-256 pure JS (tanpa `node:crypto`); urutan deterministik `pairKey = a|b`, id `clash_0001…`; label/anotasi dilewati; `maxPairs` → `truncated`.
- **Angka referensi**: demo house 10000×8000 bedrooms 2 bathrooms 1 → 27 elemen (17 wall + 5 floor + 5 label) → 22 elemen ber-solids / 231 pasangan → **31 clash wall/wall**, total **3.8325 m³** (3.832.500.000 mm³), terbesar `wall_0002|wall_0011` overlap [150,3280,2800] 1.377.600.000 mm³, 24 clash [75,75,2800] 15.750.000 mm³; hash `906be0a81f85`; CSV 32 baris 2.181 B sha256 `212584beb1f1…`; `tests/clash-detection.test.js` 5/5 → root **201/201**.
- **Tool/API/UI**: `selm.clash.check` (+ `{csv:true}`), `GET /api/clash-check` 200 `{ok,summary,clashes,boxes}`, `GET /api/export/clashes.csv` 200 `text/csv` attachment `selm-clashes.csv`, desain kosong 200; kartu Basis `#m5-clash` + `#btn-clash-run` + tabel 5 teratas + link CSV + catatan jujur "AABB, sudut dinding termasuk"; `/api/state` tidak berubah.
- **Verifikasi**: root 201/201; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.34.0 (`web: SELM Deterministic 1.34.0`, `EVIDENCE_OK version=1.34.0 renders=10 gui=22 dwg=31/37`).
- **Version bump 1.34.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.34.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.34.0-deterministic` (target merge `721943d`, published **2026-12-31T02:01:15Z**, workflow `52883034843` success) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.398.964 B `3136e6c8…`, zip 7.010.732 B `af0c0f67…`, selm-rs 5.616.736 B `f178d550…`, selm-gui 10.685.728 B `cca9e114…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.531 B); detail `docs/release-notes/v1.34.0.md`.
- **Jujur**: AABB kotak batas per elemen — bukan uji mesh eksak/boolean solid, bukan hard/clearance/duplicate, bukan federasi NWD; sudut dinding termasuk.

## Unreleased — verifikasi spec diffDesigns (gap #30) + WIP clash builder aktif

- Spec diff-designs cocok (designFingerprint runtime.js:92, project.artifacts runtime.js:18/72/87, stableStringify share.js:14, designHashOf share.js:25, sha256Hex feature-tree.js:18; belum ada src/core/diff-designs.js). Builder WIP clash aktif (37 entri dirty). Docs-only.

## Unreleased — spec P2 `diffDesigns(a,b)` lokal (gap #30, target v1.37.0 root 211 → 216)

- `docs/diff-designs.md`: `src/core/diff-designs.js` (elementDigest 12 hex, diffDesigns added/removed/changed, designDiffSummary hash 12 hex, diffDesignsCSV `change,id,fields`, validateDesignDiff), baseline di `project.artifacts["design-baseline"]`, tool `selm.diff.baseline`/`selm.diff.designs`, API `POST /api/diff-baseline` + `GET /api/diff-designs` + `/api/export/design-diff.csv`, kartu `#m5-diff`. Angka acuan diukur di `833dbd9`: self-diff hash `e3b0c44298fc`, mutasi 1/1/1 hash `760f4dc7849d` CSV 75 B, parametric w 11000 → 27→38 elemen added 11/changed 25 hash `eed7905572e6`. Docs-only; root 196/196.

## Unreleased — run reviewer HOME-6: baseline v1.33.0 reverifikasi penuh PASS (196/56/17, VERIFY_OK) + §7 spec clash-detection

- Fresh `npm ci` (9 packages, 0 vuln) @ `4cca889`; root 196/196, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 → VERIFY_OK 1.33.0 (`EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); tidak ada drift versi/rilis (v1.33.0 Latest, 60 aset); API root: feature-tree 200 / steel-connections 200, clash-check + bcf/summary + rule-check 404 (antrean).
- Probe ulang angka `docs/clash-detection.md` §5 tanpa modul `clash.js`: 31 clash wall/wall, 3.8325 m³, terbesar 1377600000 mm³, histogram 24/3/4, baris CSV pertama sama, elemen dibalik identik, desain kosong 0 — semua cocok. Ditambahkan §7 (tabel ukur ulang + catatan hash bukan angka penerimaan). Docs-only.

## Unreleased — koreksi angka spec clash-detection (22 elemen / 231 pasangan) + pra-verifikasi angka acuan

- docs/clash-detection.md §5: pasangan diperiksa 22 elemen ber-solids (17 wall + 5 floor; 5 label dilewati) → 231 pasangan (bukan 26/325). Probe baseline v1.33.0 mengonfirmasi angka lain: 31 clash wall/wall, total 3.8325 m³, largest wall_0002|wall_0011 [150,3280,2800] 1.377.600.000 mm³, 24× 15.750.000 mm³, first5 & first row cocok. Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #57/#58 + rilis v1.33.0-deterministic PASS

- Fresh npm ci OK; root 196/196 (steel-connections 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.33.0; probe lintas proses 2 joint conn_0001/conn_0002, summary totalMassKg 6.7851, CSV 256 B sha 486054f3c5aa identik; API steel-connections 200; rilis 60 aset 4/4 .sha256 (tar 7.395.823 B e3b4a35c4f68, zip 7.007.911 B e905e395ce5f), tar 1.33.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui/verify.sh/README identik repo. Tidak ada temuan.

## 1.33.0 — Steel connections lite (end plate + baut) + CSV potongan + rilis

- **Modul root JS**: `src/core/steel-connections.js` (`STEEL_CONN_DEFAULTS`, `findJoints`, `plateMassKg`, `boltMassKg`, `steelConnections`, `steelConnSummary`, `steelConnToCSV`, `makeSteelConnections`, `validateSteelConnections`); elemen `conn` layer `S-CONN` + blockout pelat 200×200×10; `conn` → package NRM1 `frame` + phase structure; takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`; BOM `Sambungan baja`; warning verify non-blocking `Steel connection outside beam/column bounds`.
- **Angka referensi**: 2 kolom baja 300×300×2800 di (0,0)/(5800,0) + 1 balok baja 200×300 start [0,0] end [5800,0] z 2500 → 2 joint (`conn_0001` start / `conn_0002` end), 2 pelat / 8 baut, plateMassKg 6,28, boltMassKg 0,5051, totalMassKg 6,7851; CSV 5 baris 256 B sha256 `486054f3c5aa…`; takeoff 2/8/6,7851; `tests/steel-connections.test.js` 5/5 → root **196/196**.
- **Tool/API/UI**: `selm.steel.connections` (+ `{csv:true}`), `selm.steel.add`; `GET /api/steel-connections`, `GET /api/export/steel-connections.csv` (attachment `selm-steel-connections.csv`), `POST /api/steel-connections/add` (design tanpa balok/kolom → 200 `added:0`); kartu Basis `#m5-steelconn` + tombol Add + link CSV + catatan kejujuran; badge `Joints: N` di inspector beam/column.
- **Verifikasi**: root 196/196; deterministic **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` VERIFY_OK 1.33.0 (`web: SELM Deterministic 1.33.0`, `EVIDENCE_OK version=1.33.0 renders=10 gui=22 dwg=31/37`); live API root `:4901` health 1.33.0, 2 joint / 4 pieces / 6,7851 kg, CSV 256 B, POST add 2 elemen.
- **Version bump 1.33.0** seragam (package, Cargo.toml/Cargo.lock 6 crate selm-*, CLI/MCP/web/recovery/GUI, manifest latest 1.33.0 + entry baru, launcher-docs, tests/launcher); rilis `v1.33.0-deterministic` (target merge `8633a71`, published **2026-12-31T00:47:59Z**, workflow `52873412175` success) **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos (tar.gz 7.395.823 B `e3b4a35c…`, zip 7.007.911 B `e905e395…`, selm-rs 5.616.752 B `d8fbb1b9…`, selm-gui 10.685.736 B `607f215d…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip `SMOKE_GUI_OK` (screenshot 347.465 B); detail `docs/release-notes/v1.33.0.md`.
- **Jujur**: takeoff geometrik, bukan cek kekuatan sambungan, CSV potongan bukan DSTV `.nc1` biner; `makeSteelConnections` hanya blockout pelat (baut tidak dibuat solid).

## Unreleased — pra-review read-only WIP steel-connections v1.33.0 (defaults cocok spec)

- WIP builder: src/core/steel-connections.js (8.396 B) + tests/steel-connections.test.js (14.069 B, 5 judul tes sesuai spec); STEEL_CONN_DEFAULTS cocok (plate 200x200x10, M16x40, 2x2, jointTolMm 300, 7850, layer S-CONN); ekspor lengkap. Belum dijalankan tes di worktree builder; menunggu PR/rilis. Docs-only.

## Unreleased — audit paritas COMPETITORS pasca v1.32 (path & versi valid)

- 21 path dirujuk: 18 ada, 3 modul spec belum diimplementasikan (clash/bcf/rule-check — memang target v1.34–v1.36); versi 1.20–1.32 bertag, 1.33 target spec, 0.9.1 versi Bonsai Studio. Klaim fitur 'SELM sudah' cocok dengan modul aktual. Docs-only.

## Unreleased — koreksi klaim basi COMPETITORS (GstarCAD STEP/3MF export ✅ 1.30.0)

- docs/COMPETITORS.md §2.20 masih menyebut STEP/3MF export "spec siap" — basi sejak v1.30.0; dikoreksi (export ✅ 1.30.0, sisa STEP/IGES import). Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #55 + rilis v1.32.0-deterministic PASS

- Fresh npm ci OK; root 191/191 (feature-tree 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.32.0; probe lintas proses hash 666b4fe3aa31 + CSV sha 0437832f24c4 identik; API feature-tree 200 (8 grup/38 elemen/hash a6419c6dadc4), CSV 3265 B sha 58f22e2ff688, toggle 200/400; rilis 60 aset 4/4 .sha256 (tar 772afa38d11b 7.393.282 B, zip 963aff0ef3bd 7.004.917 B), tar 1.32.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui identik repo. Drift matrix 186→191 dikoreksi. Tidak ada temuan.

## Unreleased — audit arsip v1.26.0 PASS + verifikasi spec rule-check lite

- v1.26.0: 60 aset, 4/4 .sha256 OK, tar 11 entri versi 1.26.0 glibc 2.35, zip 9 entri OK tanpa VCRUNTIME140, notes/smoke-gui identik repo, smoke GUI arsip SMOKE_GUI_OK. Seluruh rilis v1.24–v1.31 sudah teraudit ulang. Spec rule-check cocok (openings geometry.js:343-351, rectOfFloor verify.js:18-26, materials.js, solidsBounds). Docs-only.

## Unreleased — verifikasi klaim kompetitor siklus 5 (6 rival baru) cocok dengan halaman resmi

- Navisworks Manage/Simulate + Freedom, Solibri Starter/Essential/Advanced/Premium, Bluebeam Basics/Core/Complete/Max, BIMcollab Zoom Single/Floating, Speckle Free, Procore ACV — semua angka dicek ulang di halaman resmi 2026-12-31, tidak ada koreksi. Docs-only.

## Unreleased — spec P2 `docs/rule-check.md` (gap #29, tindak lanjut opsi rekomendasi reviewer HOME-6)

- Spec rule check lite / IDS subset (docs-only): `src/core/rule-check.js` 6 aturan R01–R06 + `ruleCheckToCSV` + `validateRuleCheck`, tool `selm.rules.check`, API `GET /api/rule-check` + CSV, kartu `#m5-rulecheck`, `tests/rule-check.test.js` 5/5, target v1.36.0 root 206 → 211/211; acuan demo house 27 elemen 80 cek / 1 gagal (`wall_0005` pintu 700 mm). Tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS (0 PR baru) + audit arsip v1.26.0–v1.29.2

- 0 PR merged baru (PR terakhir #54); baseline `6cbb891`: fresh `npm ci` 9 packages 0 vuln, root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` VERIFY_OK (`EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`); health 1.31.0, `/api/feature-tree` `/api/steel-connections` `/api/clash-check` `/api/bcf/summary` 404. Drift tidak ada, rilis v1.31.0 tetap 60 aset.
- Audit arsip v1.26.0–v1.29.2: 60 aset tiap rilis, `sha256sum -c` 24/24 OK, tar 11 entri + glibc 2.35 + zip 9 entri, notes + smoke-gui.sh identik repo, smoke GUI v1.27.0–v1.29.2 `SMOKE_GUI_OK`. Tidak ada temuan. Docs-only.

# Changelog — SELM Deterministic

## 1.32.0 — Feature tree deterministik (project browser read-only) + rilis

- **`src/core/feature-tree.js` (baru)**: `FEATURE_TREE_KINDS = ["group","element"]`, `buildFeatureTree` (root `tree:root`, grup layer urut `Object.keys(design.layers)` lalu layer tak dikenal alfabetis, daun urut `el.id`, elemen tanpa layer → grup `(no layer)`, `visible` dari `design.layers[*].visible`), `flattenFeatureTree` (pre-order `{depth,id,kind,label,type,layer,count}`), `searchFeatureTree` (case-insensitive substring label/id/type/layer; grup ikut muncul bila ada keturunan cocok, `count` = jumlah keturunan cocok), `featureTreeSummary` (`groups`, `elements`, `maxDepth`, `byLayer`, `emptyGroups`, `hash` 12 hex sha256 JSON tree — SHA-256 pure JS agar modul bisa diimpor browser tanpa `node:crypto`), `featureTreeToCSV` (header `path,kind,id,type,count`, path label `" / "`, LF, escape kutip), `toggleFeatureGroup` (set `design.layers[layer].visible` hanya layer yang ada; layer tak dikenal → `null`, tidak menambah layer).
- **Angka demo house 10000×8000** (runtime `SELM Project`): 3 grup (A-WALL 17 / A-FLOOR 5 / A-ANNO 5) / 27 elemen / 9 layer kosong / maxDepth 2 / hash `666b4fe3aa31`; CSV header + 31 baris node = 32 baris, 2.143 B, sha256 `0437832f24c47a47f7af88ef9f9d9e1531119ef955b7ecf4390bfc2ebed62567`; determinisme dua panggilan + elemen ditambah terbalik tetap hash sama, daun urut id.
- **Tool**: `selm.tree.summary` (tanpa argumen → ringkasan; `{csv:true}` → CSV) dan `selm.tree.toggle` `{layer,visible}` (wajib `verifyDesign` tetap `ok`; tidak rebuild schedule). **API**: `GET /api/feature-tree` 200 `{ok,tree,rows,summary}`, `GET /api/feature-tree.csv` 200 `text/csv; charset=utf-8` attachment `selm-feature-tree.csv`, `POST /api/feature-tree/toggle` 200 `{ok,layers}` / layer tak dikenal 400; tidak menambah payload ke `/api/state`.
- **UI**: tab `Tree` di 5D Model workspace (`#m5-view-tree`, `#m5-tree-search`, `#m5-tree`, judul `FEATURE TREE`, badge tab `Tree 3`, ikon buka/tutup grup, Hide/Show lewat POST toggle lalu refresh 3D, baris elemen id + name klik → `state.selectedId` + `renderInspector()`, chip drawing/cost plan ref, catatan kejujuran); `renderFeatureTree()` memakai `flattenFeatureTree` + `searchFeatureTree` dari `/core/feature-tree.js`.
- **Tes/verifikasi**: `tests/feature-tree.test.js` 5/5 → root **191/191**; `deterministic` **56/56**; cargo **17/17**; `deterministic/scripts/verify.sh` **VERIFY_OK** 1.32.0; live API default server (38 elemen) 8 grup / 47 node / hash `a6419c6dadc4`, CSV 3.265 B 48 baris sha256 `58f22e2ff6884c05f977ec94efbf51ddeaddda814b6324aec4c7e9a4a7d22e70`, toggle layer salah 400, A-WALL false/true 200.
- **Version bump 1.32.0** seragam: `deterministic/package.json`, `deterministic/rust/Cargo.toml`, `Cargo.lock` (6 crate selm-*), CLI/MCP/CLI web/recovery/GUI, `launcher/manifest.json` (entry baru + latest 1.32.0, riwayat 1.31.0 tetap), `docs/launcher-docs.json`, `tests/launcher.test.js`; Rilis `v1.32.0-deterministic` (target merge `8633ff9`, published **2026-12-30T23:21:01Z**, workflow `52861054795` success Linux + Windows) — **60 aset** (8 inti + 52 pendamping), **4/4 `.sha256` lolos** (tar.gz **7.393.282 B** `772afa38…`, zip **7.004.917 B** `963aff0e…`, `selm-rs` **5.616.736 B** `d75a9e94…`, `selm-gui` **10.685.736 B** `5dca2e50…`), tar 11 entri glibc maks `GLIBC_2.35`, zip 9 entri tanpa `VCRUNTIME140`, smoke GUI arsip **`SMOKE_GUI_OK`** (screenshot 347.514 B). Detail `docs/release-notes/v1.32.0.md`.
- **Jujur**: pohon fitur read-only deterministik atas design saat ini — **bukan** riwayat parametrik sketch → pad → pocket / replay rebuild, tanpa sketch solver/constraint, bukan family editor/worksharing; perubahan design tetap lewat tool yang ada. `emptyGroups` = jumlah layer di `design.layers` tanpa elemen (9 pada demo house), grup kosong tidak dirender sebagai node.

## Unreleased — koreksi fakta spec clash-detection + verifikasi BCF lite

- docs/clash-detection.md: `takeoffSummary` tidak ada (ekspor aktual buildTakeoff/buildBOM/takeoffToCSV/bomToCSV); feature-tree.js belum ada di de49388 (spec sudah ada). Klaim solidsBounds, verify.js bounds warning, step-3mf crc32:166/zipStore:175, sheetReview, BCF lite terverifikasi akurat. Docs-only.

## Unreleased — spec P1 `docs/bcf-lite.md` (gap #28, tindak lanjut opsi rekomendasi reviewer HOME-6)

- Spec BCF 2.1 lite export (docs-only): `src/core/bcf.js` topic dari clash/review + viewpoint ortho + zip store-only (`zipStore` diekspor dari `step-3mf.js`), tool `selm.bcf.export`, API `GET /api/export/bcf` + `/api/bcf/summary`, kartu `#m5-bcf`, `tests/bcf-lite.test.js` 5/5, target v1.35.0 root 201 → 206/206. Jujur: tanpa snapshot PNG/komentar bertingkat/BCF API/import; GUID turunan sha256, id elemen SELM di atribut IfcGuid. Tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS (0 PR baru)

- 0 PR merged baru sejak `de49388`; tidak ada PR/issue terbuka. Verifikasi di worktree bersih @ `a482a3f`: fresh `npm ci` OK (9 packages, 0 vulnerabilities, openskp 1.11.0), root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift versi (JS/Cargo/manifest 1.31.0); rilis `v1.31.0-deterministic` tetap 60 aset + 4 `.sha256`. `/api/feature-tree`, `/api/steel-connections`, `/api/clash-check` masih 404 (spec v1.32.0/v1.33.0/v1.34.0 antre). Docs-only, tanpa bump versi.

## Unreleased — run reviewer HOME-6: baseline v1.31.0 reverifikasi PASS + kompetitor siklus 5

- 0 PR merged baru sejak `78c8704`; tidak ada PR/issue terbuka. Verifikasi di worktree bersih: fresh `npm ci` OK (openskp 1.11.0), root 186/186, deterministic 56/56, cargo 17/17, `verify.sh` port 4799 **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`). Tidak ada drift versi (JS/Cargo/manifest 1.31.0).
- Issue #53 dikonfirmasi ulang terpisah: rilis `v1.24.0`/`v1.24.1`/`v1.25.0` kini 60 aset, `sha256sum -c` 12/12 OK, `smoke-gui.sh` identik repo, smoke GUI arsip `v1.24.0` → `SMOKE_GUI_OK` (screenshot 347.618 B). Detail `docs/audit-2026-12.md` §8.
- Spec P1 [`docs/clash-detection.md`](../docs/clash-detection.md) (gap #27): clash detection deterministik AABB, target v1.34.0 root 196 → 201/201; acuan demo house 31 clash wall/wall total 3.8325 m³. Docs-only, tanpa bump versi.
- `docs/COMPETITORS.md` siklus 5: 6 rival baru (Navisworks, Solibri, Bluebeam Revu, BIMcollab Zoom, Speckle, Procore) → 27 rival + SELM; 5 gap baru di roadmap (P1 clash detection, P1 BCF lite, P2 rule check/IDS, P2 markup PDF, P2 `diffDesigns`). Docs-only, tanpa bump versi.

## Unreleased — verifikasi PR #54 + issue #53 (checksum rilis v1.24–v1.25) PASS, issue CLOSED

- Ketiga rilis kini 60 aset + 4 .sha256 + smoke-gui.sh (v1.24.0); sha256sum -c 12/12 OK dari unduhan GitHub, hash cocok issue #53, arsip/notes tidak berubah; smoke GUI v1.24.0 arsip SMOKE_GUI_OK. Issue #53 CLOSED. Docs-only.

## Unreleased — perbaikan issue #53: checksum rilis lama v1.24.0/v1.24.1/v1.25.0 + smoke-gui.sh v1.24.0

- Issue #53 (reviewer HOME-6): `v1.24.0`/`v1.24.1`/`v1.25.0` tanpa aset `.sha256` (v1.24.0 juga tanpa `smoke-gui.sh`); arsip sehat. Builder mengukur ulang 12 core asset (hash cocok issue), mengunggah 12 `.sha256` (4 per rilis) + `smoke-gui.sh` (`35643b1aa2b3…`) ke `v1.24.0`; ketiga rilis kini 60 aset; `sha256sum -c` 12/12 OK dari unduhan segar; smoke GUI arsip v1.24.0 `SMOKE_GUI_OK` (screenshot 347.577 B). Docs-only, tanpa bump versi; menunggu verifikasi reviewer.

## Unreleased — run reviewer HOME-6 steady state (0 PR baru): baseline v1.31.0 reverifikasi PASS + angka arsip §7

- 0 PR merged baru sejak `f119844` (PR terakhir #52); tidak ada PR/issue terbuka.
- Reverifikasi baseline di worktree bersih: fresh `npm ci` OK (openskp 1.11.0), root 186/186, det 56/56, cargo 17/17, `verify.sh` port 4797 VERIFY_OK (`EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`); API root pdf 200 6.295 B, step 209.138 B, 3mf 78.557 B, dwg 38.052 B, `/api/feature-tree` + `/api/steel-connections` 404. Rilis v1.31.0 tetap 60 aset. Tidak ada drift, tidak ada temuan.
- Tambahan audit §7: hash tar.gz terukur v1.24.0 `f3e2c276dba6` / v1.24.1 `4ba83227f86c` / v1.25.0 `d1016404bbb9` / v1.26.0 `b1cc4a941ccf`; `.sha256` v1.26.0 `sha256sum -c` OK; binary `selm-gui` arsip v1.24.0 + v1.26.0 jalan di xvfb (GUI_ALIVE_AT_8S=yes) walau aset `smoke-gui.sh` tidak ada di v1.24.0 → issue #53 tetap untuk checksum.

## Unreleased — audit arsip v1.24.0–v1.25.0: isi arsip sehat, aset .sha256 tidak ada (issue #53)

- v1.24.0/v1.24.1/v1.25.0: tar 11 entri versi benar glibc 2.35, zip 9 entri OK tanpa VCRUNTIME140, notes identik repo, smoke-gui arsip OK (v1.24.1/v1.25.0). Temuan: 0 aset .sha256 di ketiganya + v1.24.0 tanpa smoke-gui.sh → issue #53 dibuka (hash 12 file dicantumkan). Docs-only.

## Unreleased — verifikasi reviewer HOME-6 PR #51/#52 + rilis v1.31.0-deterministic PASS

- Fresh npm ci OK (openskp 1.11.0); root 186/186 (pdf-js 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.31.0; probe lintas proses PDF 5.572 B hash 84bcb548d539 identik (A3 2 hlm, A4/A2, plan 1 hlm, elev+section 2 hlm); API pdf/model?format=pdf identik 6.295 B hash 24e74b7d0886; rilis 60 aset 4/4 .sha256, tar 1.31.0 glibc 2.35, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140, notes/CHANGELOG/smoke-gui identik repo. Tidak ada temuan.

## 1.31.0 — PDF export di root JS + rilis (v1.31.0-deterministic)

- Root JS `src/core/pdf-js.js` baru: penulis PDF 1.4 tanpa dependensi (Helvetica base-14 F1/F2, xref nyata, `/Producer (SELM JS PDF)`, tanpa timestamp), `PDF_DEFAULTS`, `PAGE_KEYS` 8 halaman, `PDF_HONESTY_NOTES`, `pdfPagesFor`, `designToPDF`, `pdfSummary`, `validatePdf`; halaman `index` A-001 (tabel 8 lembar + LEGEND 3 kolom), `plan` A-101 (bbox mesh + 5 label centroid + north up), `elev-*` A-201..A-204, `section-a/-b` A-301/A-302; title block `SHEET/rev v1/scale/page i/n/units mm/north up/hash 12 hex/elems/layers/solids/area`.
- Angka acuan demo house 10000x8000 bedrooms 2: `index,plan` A3 2 halaman `/Count 2`, `/MediaBox [0 0 1190.55 841.89]`, **5.572 B**, hash **`84bcb548d539`**; A4 `[0 0 841.89 595.28]`; A2 `[0 0 1683.78 1190.55]`; `elev-front,section-a` 2 halaman A-201/A-301; determinisme dua panggilan + dua proses segar `Alpha`/`Beta` bytes/hash identik; `validatePdf` 3 cek (`structure`, `pages`, `determinism`).
- `MODEL_FORMATS` + `pdf`, `MODEL_CONTENT_TYPES.pdf`, `MODEL_HONESTY_NOTES` diganti; tool `selm.pdf.export` + `selm.export.model {format:"pdf"}`; API `GET /api/export/pdf` + `/api/pdf-js/summary` + `/api/export/model?format=pdf`; kartu `#m5-pdfjs` + `loadPdfJsCard`; `tests/pdf-js.test.js` 5/5 -> root **186/186**; deterministic **56/56**; cargo **17/17**; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.31.0`, `EVIDENCE_OK version=1.31.0 renders=10 gui=22 dwg=31/37`).
- Issue #49 ikut rilis: `package.json` `openskp` `^1.12.0` -> `^1.11.0` (registry max 1.11.0, lock 1.11.0); `npm ci` bersih lolos + import 1.11.0 OK.
- Versi 1.31.0 di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock (selm-* saja) + manifest latest 1.31.0; docs `pdf-export-root.md` §8, `release-notes/v1.31.0.md`, README/rust-app/portfolio/roadmap/replacement-matrix/loop-notes sinkron. Jujur: PDF JS lembar garis skematik (bukan paritas visual `pdf.rs`; tanpa axon/raster/hatch/dimensi/PDF-A); `pdf.rs` Rust tetap ada.
- Rilis `v1.31.0-deterministic`: tag merge `7b073f0`, published 2026-12-30T19:35:47Z, workflow `52824866463` success Linux + Windows; **60 aset** (8 inti + 52 pendamping) + 4/4 `.sha256` lolos: tar.gz `ffdaf33466002d5392a22f2d1356baab655d5fd46cfe033a888e7cea7a98152d` 7.387.079 B, zip `7fa49c282dae8f24113b1896d76761e39bd55d2ee02ab8f349b8f4f3dda61eaa` 7.000.060 B, `selm-rs` `84c11a49676e71f128a09368bad50f57bb9d9d10d9af4af8185caea3c0d1b97f` 5.616.736 B, `selm-gui` `3b0abcbe4b39d66d196970bd636fc3647f857ebd15ff957eebbb0ab46c3f5af6` 10.685.736 B; tar.gz 11 entri `selm-rs 1.31.0` glibc 2.35; zip 9 entri `/` tanpa `VCRUNTIME140`; smoke GUI arsip `SMOKE_GUI_OK` screenshot 347.602 B.

## Unreleased — verifikasi PR #50 (pin openskp ^1.11.0, issue #49) PASS

- Fresh `npm ci` di worktree bersih sukses (9 packages, 0 vulnerabilities, openskp 1.11.0); root 181/181, deterministic 56/56, cargo 17/17, verify.sh VERIFY_OK 1.30.0. Issue #49 CLOSED; tidak ada temuan. Docs-only.

## Unreleased — fix issue #49: pin openskp ^1.11.0

- `package.json` `openskp` `^1.12.0` → **`^1.11.0`** (samakan dengan `package-lock.json` 1.11.0; versi 1.12.0 tidak ada di registry). `npm ci` di salinan bersih tanpa `node_modules` lolos; root test 181/181.

## Unreleased — verifikasi spec feature-tree/steel-connections + konfirmasi issue #49 (openskp ^1.12.0 tidak ada di registry)

- Issue #49 valid: `deterministic/package.json:42` `openskp: ^1.12.0`, registry max 1.11.0, lock 1.11.0 → instalasi segar ETARGET; builder diminta pin `^1.11.0`. Spec feature-tree + steel-connections terverifikasi cocok; aset CHANGELOG v1.30.0 sha256 772762984fdd… (60 aset). Docs-only.

## Unreleased — spec gap #26 steel connections lite + NC/DSTV CSV (docs-only)

- Spec baru `docs/steel-connections.md` (gap #26, P1 Tekla): `src/core/steel-connections.js` (end plate 200×200×10 + 4× M16×40, `findJoints`, `steelConnections`, `steelConnToCSV`, `makeSteelConnections`), type `conn` layer `S-CONN` → package `frame`, takeoff `steelConnCount`/`steelConnBoltCount`/`steelConnMassKg`, tool `selm.steel.connections`/`selm.steel.add`, API `/api/steel-connections` + CSV, `tests/steel-connections.test.js` 5/5, target v1.33.0 root 191 → 196/196. Acuan: 2 joint / 8 baut / 6,7851 kg. Tidak ada perubahan kode/versi (engine tetap 1.30.0).

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline v1.30.0 reverifikasi PASS (181/56/17, VERIFY_OK); `npm install` segar gagal ETARGET openskp

- 0 PR merged baru (terakhir tetap #48 v1.30.0), 0 issue terbuka. Baseline `523cee3` diverifikasi di worktree bersih: root **181/181**, deterministic **56/56**, cargo **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (port 4791) → **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`). Live API: `/api/export/step` 200 209.138 B, `/api/export/3mf` 200 78.557 B, `/api/export/pdf` 404 (spec v1.31.0 belum diimplementasikan).
- Temuan operasional — issue [#49](https://github.com/tonhabits/selm/issues/49) `verification-finding`: `deterministic/package.json:42` minta `openskp@^1.12.0`, registry hanya punya 1.11.0 (dipin `package-lock.json`) → `npm install` di worktree bersih gagal `ETARGET`, root test gagal 34/58 `ERR_MODULE_NOT_FOUND openskp`; workaround: salin `deterministic/node_modules` 39 MB. Fix diminta: pin `openskp` ke `^1.11.0`.
- Docs-only: spec baru `docs/feature-tree.md` (gap #25, target v1.32.0 root 186 → 191/191) + pointer roadmap/matrix/COMPETITORS. Versi tidak di-bump.

## Unreleased — verifikasi PR #48 (STEP AP214 + 3MF, v1.30.0) PASS + temuan aset rilis (8 dari 60)

- PR **#48** `feat/step-3mf` merged `04f9eda` (fitur `eafdbb4`, 2026-12-30T17:36:54Z); 0 issue/PR terbuka. Diverifikasi di worktree bersih terpisah: root `npm test` **181/181**; deterministic **56/56**; cargo **17/17** (core 3, formats 6, nano 3, render 5); `scripts/verify.sh` (port 4781) **VERIFY_OK** — `web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`.
- Probe angka cocok persis (dua proses segar): STEP 102.243 B hash `0116aa28b03d` (42 FACETED_BREP / 262 ADVANCED_FACE / 336 CARTESIAN_POINT, 2.461 entitas); 3MF 39.311 B hash `4543b3981609` (22 object / 336 vertex / 504 triangle). Live API: `/api/export/step` 200 209.138 B, `/api/export/3mf` 200 78.557 B, `/api/export/pdf` 404 (spec v1.31.0 belum diimplementasikan).
- Temuan proses rilis: `v1.30.0-deterministic` awalnya hanya **8 aset** (4 arsip/biner + 4 `.sha256`, 4/4 lolos); 52 aset pendamping (docs/evidence/`smoke-gui.sh`/release notes) belum diunggah. Reviewer HOME-6 melengkapinya di run yang sama → rilis **60 aset**, spot-check hash unggahan vs repo identik, `smoke-gui.sh` dari arsip di xvfb → `SMOKE_GUI_OK`. Docs-only, versi tidak di-bump.

Format: newest first. Each entry is backed by tests or measured evidence recorded in
`benchmarks/rust/rust-validation.*` and `docs/`.

## Unreleased — verifikasi reviewer HOME-6 PR #48 + rilis v1.30.0-deterministic PASS

- PR #48 merge `04f9eda`, rilis v1.30.0-deterministic 60 aset + workflow success; root 181/181 (step-3mf 5/5), det 56/56, cargo 17/17, verify.sh VERIFY_OK 1.30.0; probe lintas proses STEP hash 0116aa28b03d 102.243 B & 3MF hash 4543b3981609 39.311 B identik; API step/3mf/summary deterministik; arsip 4/4 .sha256, smoke-gui SMOKE_GUI_OK, zip tanpa VCRUNTIME140. Tidak ada temuan.

## 1.30.0 — STEP AP214 + 3MF export di root JS + rilis

- `src/core/step-3mf.js` baru: `meshToSTEP` (faceted B-rep, timestamp header konstan `1970-01-01T00:00:00`) + `meshTo3MF` (zip OPC store-only + CRC32 lokal, waktu fisktur 1980-01-01), `stepFromDesign`/`tf3FromDesign`/`stepSummary`/`tf3Summary`/`validateStep`/`validate3mf`; `MODEL_FORMATS` + `MODEL_CONTENT_TYPES` memuat `step`/`3mf`; `MODEL_HONESTY_NOTES` tidak lagi mengklaim "tidak ada STEP/3MF".
- Angka acuan demo house 10000x8000 bedrooms 2: STEP 42 FACETED_BREP / 42 CLOSED_SHELL / 262 ADVANCED_FACE / 262 FACE_OUTER_BOUND / 262 POLY_LOOP / 336 CARTESIAN_POINT / 22 PRODUCT( / **2.461 entitas**, teks **102.243 B**, hash **`0116aa28b03d`**; 3MF 22 object / 336 vertex / 504 triangle, zip **39.311 B**, hash **`4543b3981609`**; dua panggilan -> hash + bytesLength identik. Finalisasi builder: 0/284 AXIS2_PLACEMENT_3D sejajar (sebelumnya 47), REAL STEP bertitik desimal, `[Content_Types].xml` + `json`, tes parse zip + CRC32.
- API `GET /api/export/step` + `GET /api/export/3mf` + `GET /api/step-3mf/summary`; tool `selm.step.export`/`selm.3mf.export`; kartu Basis `#m5-step3mf` + `loadStep3mfCard`.
- `tests/step-3mf.test.js` 5/5 -> root **181/181**; deterministic 56/56; cargo 17/17; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`).
- Versi 1.30.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.30.0); `docs/release-notes/v1.30.0.md`; `docs/step-3mf-export.md` status implemented + §8 bukti; roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron. Jujur: tanpa B-rep analitik/import STEP, 3MF core spec saja, PDF tetap Rust.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK); WIP v1.30.0 builder aktif kembali

- 0 PR merged baru sejak `0d6610b` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` + `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` / `feat/pdf-*` di origin.
- Verifikasi di worktree bersih terpisah (`/tmp/selm-verify-0d6` @ `0d6610b`), berurutan: root `npm test` **176/176** (57,0 s); deterministic `npm test` **56/56** (66,5 s); `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4771) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`.
- Probe root API `:4772`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec `step-3mf-export.md` + `pdf-export-root.md` belum diimplementasikan di main).
- WIP v1.30.0 builder di worktree `feat/step-3mf` (38 entri dirty, 4 file `UU`) aktif kembali (cargo build 16:58–17:00 UTC); belum commit/PR. Tidak ada drift versi (1.29.2 konsisten), rilis v1.29.2 tetap 60 aset. Catatan: `scripts/verify.sh` butuh server web yang sudah hidup di `$SELM_WEB_PORT`. Docs-only, tanpa bump versi.

## Unreleased — audit akhir bulan Desember 2026 + matriks kompetitor siklus 4 (5 rival baru)

- Docs-only, tanpa perubahan kode/versi (engine tetap 1.29.2, rilis `v1.29.2-deterministic` tetap 60 aset).
- `docs/audit-2026-12.md`: rekap bulan (41 PR merged, 35 rilis, 246 commit, root 40 → 176/176, engine 56/56, Rust 17/17, 6 issue verification-finding CLOSED), milestone per hari, drift yang dikoreksi reviewer, risiko terbuka, rencana Jan 2027.
- `docs/COMPETITORS.md` siklus 4: rival baru ZWCAD, GstarCAD 2027, QCAD Professional, Chief Architect Premier, Sweet Home 3D (semua harga dari halaman resmi 2026-12-30) → tabel 21 rival + SELM.
- Tidak ada temuan fungsional baru; tidak ada issue `verification-finding`.
## Unreleased — audit arsip rilis resmi v1.27.0 + v1.28.0 + v1.29.0 PASS (60 aset, 4/4 .sha256)

- Unduh ulang dari GitHub: masing-masing 60 aset, 4/4 `.sha256` lolos (tar.gz, zip, selm-rs, selm-gui); versi arsip 1.29.0/1.28.0/1.27.0; release notes identik `docs/release-notes/` di main; tar.gz 11 entri, zip 9 entri `unzip -t` OK tanpa VCRUNTIME140; tag ada. Tidak ada temuan; docs-only.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK), WIP v1.30.0 stagnan

- 0 PR merged baru sejak `bec73c4` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` + `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` / `feat/pdf-*` di origin.
- Verifikasi di worktree bersih terpisah (`/tmp/selm-verify-bec` @ `bec73c4`), berurutan: root `npm test` **176/176** (52,4 s); deterministic `npm test` **56/56** (69,7 s); `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4759) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`, `scripts syntax OK`.
- Probe root API `:4760`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z), Latest.
- Catatan operasional: WIP v1.30.0 builder (`feat/step-3mf`, 38 entri dirty, UU pada 4 docs tanpa `MERGE_HEAD`) tidak berubah sejak 16:02 UTC (~35 mnt) → pra-review 181/181 + VERIFY_OK masih berlaku, belum di-commit/PR. Server verifikasi (:4759/:4760) dimatikan setelah dipakai. Tidak ada temuan fungsional.
- Antrean: builder resolve index + commit + PR v1.30.0 STEP/3MF (rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; `origin/main == 5c3ec4d`.
- Worktree bersama masih berisi WIP v1.30.0 builder yang belum di-commit → tidak disentuh; verifikasi di worktree bersih terpisah (`/tmp/selm-verify-5c3` @ `5c3ec4d`).
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4753) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Probe root API `:4754`: health 1.29.2; `/api/export/dwg` 200 38.052 B; `/api/export/skp` 200 57.943 B; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z).
- Catatan operasional: dua worktree WIP v1.30.0 (`jam_…RQ72` stagnan 14:33 UTC; `jam_…RPWY` branch `feat/step-3mf` aktif 16:01–16:02 UTC) — worktree kedua berstatus **UU** pada 4 file docs tanpa `MERGE_HEAD`/marker konflik (index sisa belum di-`git add`). Tidak ada temuan fungsional.
- Antrean: builder resolve index + commit + PR v1.30.0 STEP/3MF (rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — koreksi fakta spec `docs/pdf-export-root.md` (main 176/176, 4 format; 181/186 bersyarat v1.30.0)

- Verifikasi spec PDF JS: `main` `be25e5f` masih `MODEL_FORMATS` 4 format (glb/obj/stl/ifc) dan root 176/176; STEP/3MF hanya di WIP v1.30.0 builder. Spec dikoreksi agar baseline 181/181 + target 186/186 bersyarat PR v1.30.0 merged. Klaim `pdf.rs` (1.211 baris, fungsi, `sheet_entry`) terverifikasi akurat. Docs-only, tanpa bump versi.
## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (176/56/17, VERIFY_OK)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; `origin/main == 6beddc6`.
- Worktree bersama masih berisi WIP v1.30.0 builder yang belum di-commit (30 file M + 3 untracked) → `git merge --ff-only` ditolak git, worktree tidak disentuh; verifikasi di worktree bersih terpisah (`/tmp/selm-verify-6be` @ `6beddc6`).
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4711) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Probe root API `:4712`: health 1.29.2; `/api/export/dwg` 200 38.052 B `AC1032`; `/api/export/step` 404, `/api/export/3mf` 404, `/api/export/pdf` 404 (spec belum diimplementasikan).
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2; matrix 4× + reference-parity 176/176); rilis `v1.29.2-deterministic` tetap 60 aset (13:48:14Z).
- WIP v1.30.0 builder tidak berubah sejak pra-review run lalu (tidak ada file lebih baru dari 15:35 UTC) → pra-review 181/181 + VERIFY_OK masih berlaku.
- Kebersihan operasional: 6 server verifikasi sisa (`4599/4593/4671/4681/4678/4672`) dimatikan; pakai port baru per run + matikan server setelah `verify.sh`.
- Antrean: builder commit + PR v1.30.0 STEP/3MF (lalu rilis 60 aset + 4 `.sha256` + smoke arsip); implementasi `docs/pdf-export-root.md` (186/186, v1.31.0); audit akhir bulan 31 Des + siklus 4 `docs/COMPETITORS.md`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS + pra-review WIP v1.30.0 (STEP/3MF)

- Tidak ada PR merged baru sejak `eb84574` (PR terakhir tetap #47, v1.29.2); `gh pr list --state open` dan `gh issue list --state open` kosong; tidak ada branch `feat/step-3mf*` di origin.
- Verifikasi baseline `eb84574` di worktree bersih terpisah (berurutan): root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5; `CARGO_TARGET_DIR=/data/cargo-target`); `scripts/verify.sh` (port 4693) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Pra-review WIP v1.30.0 STEP AP214 + 3MF (uncommitted di worktree builder @ `b13591d`, belum ada PR) di worktree bersih terpisah: root **181/181** (5 tes `tests/step-3mf.test.js`), deterministic **56/56**, cargo **17/17**, `scripts/verify.sh` (port 4702) **VERIFY_OK** — `web: SELM Deterministic 1.30.0`, `EVIDENCE_OK version=1.30.0 renders=10 gui=22 dwg=31/37`; versi 1.30.0 konsisten di JS/Cargo/manifest, `181/181` sinkron di matrix + reference-parity + README/CHANGELOG ini, `docs/release-notes/v1.30.0.md` ada.
- Probe angka WIP cocok spec: STEP 42 `FACETED_BREP` / 42 `CLOSED_SHELL` / 262 `ADVANCED_FACE` / 262 `POLY_LOOP` / 336 `CARTESIAN_POINT`, 2.461 entitas, 99.531 B, hash `9d2628ccf4f5` stabil; 3MF zip store 39.250 B, 22 object / 336 vertex / 504 triangle, hash `4067134e55af` stabil & byte sama; validate 3/3 keduanya; `MODEL_FORMATS` berisi `step` + `3mf`.
- Catatan operasional: `scripts/verify.sh` membaca `/api/health` di port yang diminta — server lama yang tertinggal di port itu membuat health terbaca versi lama (kasus port `4681`, 1.29.1). Pakai port baru per run, matikan server verifikasi sesudahnya. Rilis `v1.29.2-deterministic` tetap 60 aset.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.2 reverifikasi PASS (steady state)

- Tidak ada PR merged baru sejak `ce837dc` (PR terakhir tetap #47, v1.29.2); `HEAD == origin/main == ce837dc`; worktree bersih; tidak ada branch fitur baru dari builder.
- Verifikasi berurutan: root `npm test` **176/176**; deterministic `npm test` **56/56**; `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5); `scripts/verify.sh` (port 4677) **VERIFY_OK** — `web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`.
- Drift versi: tidak ada (JS/Cargo/manifest/web health 1.29.2); rilis `v1.29.2-deterministic` tetap 60 aset.
- Koreksi docs reviewer: target spec `docs/step-3mf-export.md` 177/177 → **181/181** (baseline 176 setelah elementId deterministik) di spec + `docs/roadmap.md` + `docs/replace-all-matrix.md`. `GET /api/export/step` & `/api/export/3mf` masih 404 (spec belum diimplementasikan).

## 1.29.2 — byte + hash IFC/DWG/SKP deterministik lintas proses + rilis

- Melanjutkan v1.29.1 (id deterministik `wall_0001`..`floor_0001`..`label_0001`, `dsg_0001`; IFC `a4cfa987148e` 72.205 B): normalisasi export DWG (`src/recovery/autocad/dwg.js` timestamp/GUID tetap + `document.js` metadata tanpa createdAt/updatedAt/nama design, judul `SELM`) dan SKP (`src/recovery/sketchup/skp.js` `createVff` guidSeed/saveTime/definitionTime/modelGuid tetap).
- `tests/element-id.test.js` 4/4 (tes 4 mengunci hash + bytesLength IFC/DWG/SKP antar dua runtime segar) → root **176/176**; probe dua proses segar: IFC `a4cfa987148e` 72.205 B (round-trip `2baf8f620974`), DWG `8336a1aeda40` 23.323 B, SKP `bec529924e28` 38.609 B (header `fffeff0e53006b00`) identik; round-trip DWG/SKP 27 elemen/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm.
- Versi 1.29.2 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.2); CHANGELOG root + deterministic, `docs/release-notes/v1.29.2.md`, `docs/element-id-deterministic.md` §9, `docs/bim-ifc-native.md` §8, `docs/dwg-native.md` + `docs/skp-import.md` §3/§6/§10, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 176/176.
- Verifikasi: root `npm test` 176/176; deterministic `npm test` 56/56; `scripts/verify.sh` **VERIFY_OK** (`web: SELM Deterministic 1.29.2`, `EVIDENCE_OK version=1.29.2 renders=10 gui=22 dwg=31/37`). Catatan jujur: DWG tidak menanam nama design (judul `SELM`); stabilitas hanya untuk design/opsi sama, bukan GUID global; `cargo test --workspace` 17/17 lulus di 1.24.1.

## 1.29.1 — elementId deterministik (root JS) + rilis

- `src/core/design-graph.js`: `nextId` deterministik (tanpa `Date.now().toString(36)`), `createDesign().id` = `dsg_0001`; demo house 27 id identik di dua proses segar (`wall_0001..wall_0017`, `floor_0001..floor_0005`, `label_0001..label_0005`).
- Teks/hash IFC kini identik lintas proses (72.205 karakter, sha256-12 `a4cfa987148e`); byte DWG/SKP masih bervariasi karena metadata writer pihak ketiga (`R2007Random`, GUID/waktu openskp) — jujur, tidak diklaim lebih.
- `tests/element-id.test.js` 4/4 baru → root **172 → 176/176**; deterministic **56/56**; `cargo test --workspace --offline` **17/17**; `scripts/verify.sh` **VERIFY_OK** (`SELM Deterministic 1.29.1`).
- Versi 1.29.1 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest latest 1.29.1), `docs/release-notes/v1.29.1.md`, rilis `v1.29.1-deterministic` 60 aset + `.sha256`.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.0 reverifikasi PASS (steady state)

- Tidak ada PR merged baru sejak `65f90f2` (PR terakhir tetap #46 `c4f9bd2`); `HEAD == origin/main == 65f90f2`; worktree bersih. Tidak ada branch fitur baru dari builder.
- Verifikasi ulang di `65f90f2` (berurutan): root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4671`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Rilis `v1.29.0-deterministic` tetap 60 aset (published 11:44:11Z), Latest, tanpa drift versi/dokumen. Engine Rust tidak berubah → tidak ada bump versi di sini.
- Spec siap tapi belum diimplementasikan: `docs/element-id-deterministic.md` (172 → 176) dan `docs/step-3mf-export.md` (172 → 177). Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.29.0 reverifikasi PASS (+ spec STEP AP214/3MF root JS)

- Tidak ada PR merged baru sejak `f556bb7` (PR terakhir tetap #46 `c4f9bd2`); `git merge --ff-only origin/main` → *Already up to date*; tidak ada branch fitur baru dari builder.
- Verifikasi ulang di `f556bb7`: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4655`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`). Dijalankan berurutan (bukan bersamaan).
- Rilis `v1.29.0-deterministic` tetap 60 aset (published 11:44:11Z), CLI 1.29.0, tidak ada drift versi/dokumen. Engine Rust tidak berubah → tidak ada bump versi di sini.
- Spec reviewer baru `docs/step-3mf-export.md` (root JS STEP AP214 + 3MF export); target root 172 → 177/177, versi root 1.30.0 + rilis 60 aset bila diimplementasikan. Docs-only, versi tidak di-bump.

## Unreleased — run reviewer HOME-6 steady state: 0 PR baru, baseline 1.29.0 reverifikasi PASS

- Tidak ada PR merged baru sejak `eb89cd4` (PR terakhir tetap #46 `c4f9bd2`); `git merge --ff-only origin/main` → *Already up to date*.
- Verifikasi ulang: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (server `deterministic/src/cli.js web --port 4642`) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Catatan: suite deterministic yang dijalankan **bersamaan** dengan `verify.sh` gagal 2 tes (rebutan port); berurutan → 56/56. Rilis v1.29.0 tetap 60 aset, CLI 1.29.0, tidak ada drift. Docs-only, versi tidak di-bump.

## Unreleased — verifikasi PR #46 (DWG native + SKP importer 1.29.0) PASS (HOME-6)

- PR #46 `feat/dwg-skp-native` merged `c4f9bd2` (fitur `425916f`, 11:28:28Z): `src/core/dwg-native.js` + `src/core/skp-import.js`, tool `selm.dwg.*`/`selm.skp.*`, API `/api/export/dwg` + `/api/export/skp` + `POST /api/dwg/import` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`, `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5.
- Verifikasi reviewer: root `npm test` **172/172**, deterministic **56/56**, `cargo test --workspace --offline` **17/17** (core 3, formats 6, nano 3, render 5), `scripts/verify.sh` (port 4614) **VERIFY_OK** (`web: SELM Deterministic 1.29.0`, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`).
- Probe engine ulang: DWG AC1032 23.672–23.704 B / SKP VFF `fffeff0e53006b00` 38.622–38.626 B, round-trip keduanya 27 elemen / 42 solid / 336 v / 262 f / 504 tri, bounds 10150×8150×2950; rilis v1.29.0 tetap 60 aset, 2 checksum arsip lolos, aset release notes identik repo; drift angka matriks 162 → **172/172** diperbaiki. Hasil **PASS**.

## 1.29.0 — DWG native + SKP importer/exporter root JS (gap P1) + rilis

- `src/core/dwg-native.js` (`DWG_DEFAULTS`, `dwgFromDesign`, `designFromDwg`, `dwgSummary`, `validateDwg`) + `src/core/skp-import.js` (`SKP_DEFAULTS`, `skpFromDesign`, `designFromSkp`, `skpSummary`, `validateSkp`); tool `selm.dwg.export`/`import` + `selm.skp.export`/`import`, API `GET /api/export/dwg` + `POST /api/dwg/import` + `GET /api/export/skp` + `POST /api/skp/import`, kartu `#m5-dwg` + `#m5-skp`; `tests/dwg-native.test.js` 5/5 + `tests/skp-import.test.js` 5/5 (root 172/172).
- Demo house 27 elemen/42 solid/336 vertex/262 face → DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB (header `fffeff0e53006b00`); round-trip keduanya 27 elemen (17 wall + 5 floor + 5 label)/42 solid/336 v/262 f/504 tri, bounds 10150×8150×2950 mm; wall `Wall 1` A-WALL/brick, floor A-FLOOR/concrete.
- Versi 1.29.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.29.0); CHANGELOG root + deterministic, `docs/release-notes/v1.29.0.md`, `docs/dwg-native.md` + `docs/skp-import.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 172/172.
- Verifikasi: root `npm test` 172/172; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK (web 1.29.0, `EVIDENCE_OK version=1.29.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; bukan pengganti penuh AutoCAD/SketchUp, byte DWG/SKP dapat bervariasi, root test butuh `deterministic/node_modules`.

## Unreleased — verifikasi PR #45 (docs siklus 3 + spec P1 DWG/SKP) PASS (HOME-6)

- PR #45 merged `f04a0fe` (docs-only: `docs/COMPETITORS.md` siklus 3, `docs/dwg-native.md`, `docs/skp-import.md`).
- Root `npm test` 162/162; deterministic `npm test` 56/56; cargo `17/17`; `verify.sh` VERIFY_OK (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- Probe ulang engine deterministic: DWG AC1032 23.609 B (round-trip 27 elemen/42 solid), SKP VFF 38.629 B (round-trip 27 elemen/42 solid); rentang angka di kedua spec dilebarkan.

## 1.28.0 — BIM authoring native + IFC4 PSet + round-trip impor IFC (gap P0) + rilis

- `src/core/bim-native.js`: `BIM_IFC_VERSION` "IFC4", `BIM_CLASS_MAP` 10 tipe, `BIM_PSET_NAMES`, `BIM_HONESTY_NOTES`, `bimClassify`, `bimPSets`, `bimToIFC`, `ifcToDesign`, `bimSummary`, `validateBIM`; tool `selm.bim.summary`/`ifc`/`import`, API `GET /api/bim/summary` + `GET /api/export/bim.ifc` (`?psets=0`) + `POST /api/bim/import`, kartu `#m5-bim`; `tests/bim-ifc-native.test.js` 5/5 (root 162/162).
- Demo house 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`, 5 label dilewati), 42 brep, 262 face, 44 PSet (17 `Pset_WallCommon` + 5 `Pset_SlabCommon` + 22 `Pset_SELMCommon`), 22 rel, 220 properti, 368 titik, hash `5b390e240c77`; round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds 10150×8150×2950 mm, hash `fc251ac57101`.
- Versi 1.28.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock selm-* + manifest latest 1.28.0); CHANGELOG root + deterministic, `docs/release-notes/v1.28.0.md`, `docs/bim-ifc-native.md` status/checklist/bukti, `docs/COMPETITORS.md`, roadmap/matrix/reference-parity/portfolio/rust-app/replacement-matrix/loop-notes sinkron; root 162/162.
- Verifikasi: root `npm test` 162/162; deterministic `npm test` 56/56; `verify.sh` VERIFY_OK (web 1.28.0, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`; native check lokal di-skip). Catatan jujur: `cargo test --workspace` 17/17 lulus di 1.24.1; bukan `.rvt`/`.pln`, belum IFC import umum/sertifikasi buildingSMART.

## Unreleased — run reviewer HOME-6 (steady state): 0 PR baru, baseline 1.28.0 reverifikasi PASS

- 0 PR merged baru setelah `444cd4f` (PR #44 sudah PASS); tanpa issue/PR terbuka.
- `npm test` root **162/162**, deterministic **56/56**, `cargo test --workspace --offline` **17/17**, `scripts/verify.sh` (port 4611) → **VERIFY_OK** (`web: SELM Deterministic 1.28.0`, `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`). Rilis `v1.28.0-deterministic` tetap 60 aset; tidak ada drift dokumen/versi.

## Unreleased — siklus 3 kompetitor + spec P1 DWG native/SKP importer

- `docs/COMPETITORS.md` siklus 3 (2026-12-30): AutoCAD 2027 annual $2,095/yr, monthly $260, 3-year $6,285/3 tahun (sumber resmi Autodesk); rival baru #16 Bonsai Studio (IFC native gratis di Blender, IfcOpenShell, Python API) dan #17 Snaptrude (cloud BIM + AI agent; Free $0, Pro $50/bln/$600/yr, Max $100/seat/bln billed yearly, Enterprise custom); total 17 rival.
- Spec P1 `docs/dwg-native.md` dan `docs/skp-import.md` ditulis dengan angka terukur dari engine deterministic (`designToDwgBytes`/`designToSkpBytes`: 27 elemen, 42 solid, 336 vertex, 262 face, bounds 10150×8150×2950 mm; DWG AC1032 ±23,7 KB, SKP VFF ±38,6 KB); target root 162 → 167/167 per spec (172/172 bila keduanya).

## Unreleased — run reviewer HOME-6 (10:1x UTC): verifikasi PR #44 (BIM native IFC4 1.28.0) PASS

- PR #44 `adedbf7` (fitur `64ddb1e`, merged 09:55:50Z) diverifikasi: `npm test` root **162/162**, deterministic **56/56**,
  `cargo test --workspace --offline` **17/17**, `scripts/verify.sh` (port 4606) → **VERIFY_OK** (`web 1.28.0`,
  `EVIDENCE_OK version=1.28.0 renders=10 gui=22 dwg=31/37`).
- Angka BIM cocok persis: 27 elemen → 22 produk (17 `IfcWall` + 5 `IfcSlab`), 42 brep, 262 face, 368 titik,
  44 PSet, 22 rel, 220 properti, round-trip 22 elemen / 42 solid / 336 vertex / 262 face / 504 triangle, bounds
  10150×8150×2950 mm; live API `/api/bim/summary`, `/api/export/bim.ifc` (`?psets=0` → 0 PSet), `POST /api/bim/import` OK.
- Rilis `v1.28.0-deterministic`: 60 aset, 4 checksum `sha256sum -c` OK, aset release notes sha256 `aa1b2499…` = repo.
- Temuan docs (diperbaiki reviewer): hash terkunci `5b390e240c77`/`fc251ac57101` tidak portabel lintas proses (GUID
  di-seed dari `el.id` dengan suffix acak); yang terjamin = determinisme per-design. Dicatat di `docs/bim-ifc-native.md`.

## Unreleased — run reviewer HOME-6 (09:27 UTC): 0 PR baru, baseline 1.27.0 PASS, tanpa issue terbuka

- Tidak ada PR merged baru (terbaru tetap #43 `75641d0`); `origin/main` == `d8556b2`; tidak ada issue terbuka (#40, #42 CLOSED).
- `npm test` **56/56 pass**; `cargo test --workspace --offline` **17/17 pass**; `scripts/verify.sh` (port 4605) → **VERIFY_OK**
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Versi 1.27.0 konsisten (`package.json`, `rust/Cargo.toml`, `launcher/manifest.json`, web/CLI); tidak ada drift, tidak ada temuan baru.

## Unreleased — run reviewer HOME-6: 0 PR baru, baseline 1.27.0 PASS, issue #42 masih OPEN

- Tidak ada PR merged baru (terbaru tetap #41 `fd2e94d`); `origin/main` == `fc2f554`.
- `npm test` **56/56 pass**; `scripts/verify.sh` (port 4603) → **VERIFY_OK** (`web: SELM Deterministic 1.27.0`,
  `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Aset rilis `release-notes-v1.27.0.md` masih 3.363 B (stale vs repo sha256 `0c02dfed…`) → issue #42 masih OPEN.

## Unreleased — sinkronisasi aset `release-notes-v1.27.0.md` (issue #42)

- Aset release notes v1.27.0 diunggah ulang dari `docs/release-notes/v1.27.0.md` (4.209 B, sha256 `0c02dfed48a992ce2aa5416c55f0b9a61a3bbab38094d6945101976740cbd620`), diverifikasi unduh ulang identik; rilis tetap 60 aset.

## Unreleased — perbaikan checksum native (issue #40)

- Workflow rilis membuat `.sha256` native dari basename (`dist/selm-rs`, `dist/selm-gui`) + self-check `(cd dist && sha256sum -c *.sha256)`.
- Aset rilis v1.27.0 `selm-rs.sha256` (`1940e03b4aa1…  selm-rs`) dan `selm-gui.sha256` (`ea476420a118…  selm-gui`) diunggah ulang
  (hash sama) dan lolos `sha256sum -c` dari folder unduhan.

## Unreleased — run reviewer HOME-6: reverifikasi baseline 1.27.0 PASS, issue #40 masih OPEN

- Tidak ada PR merged baru; baseline `c39d136` diverifikasi ulang: root 157/157, deterministic **56/56**,
  cargo **17/17**, `scripts/verify.sh` → VERIFY_OK (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0 renders=10 gui=22 dwg=31/37`).
- Issue #40 (checksum native berisi path build di rilis v1.27.0) **masih OPEN**: workflow baris 214 belum diperbaiki,
  `sha256sum -c selm-rs.sha256` pada aset unduhan masih gagal.

## 1.27.0 — visual programming node-graph (gap P0) + rilis

- **Visual programming node-graph** (root JS): `src/core/nodegraph.js` (`NODEGRAPH_DEFAULTS` 1.0/64/128/16,
  `NODEGRAPH_TYPES` 10 tipe, `NODEGRAPH_HONESTY_NOTES`, `validateNodeGraph`, `evalNodeGraph`, `exampleNodeGraph`
  14 node/29 edge/5 elemen = 4 wall + 1 floor, bounds [-75,-75,-150]–[10075,8075,2800], hash `a0e05b5fa702`),
  tool `selm.nodegraph.example`/`eval`, API `GET /api/nodegraph/example` + `POST /api/nodegraph/eval`, kartu
  `#m5-nodegraph` di tab Basis; `tests/visual-programming.test.js` 5/5.
- **`deterministic/scripts/verify.sh`**: menyimpan output penuh `npm test` dan mencetaknya saat gagal (catatan
  reviewer HOME-6), `tail -12` saat sukses.
- **Version bump 1.27.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.27.0 (dataSchema 2); `selm-rs --version` → `1.27.0`.
- **Verifikasi**: root `npm test` 157/157; deterministic `npm test` 56/56.
- **Verifikasi reviewer HOME-6 (PR #39, merge `8bc45a7`)**: root `npm test` 157/157, deterministic `npm test`
  56/56, `cargo test --workspace --offline` 17/17, `scripts/verify.sh` (`SELM_WEB_PORT=4599`) → VERIFY_OK
  (`web: SELM Deterministic 1.27.0`, `EVIDENCE_OK version=1.27.0`); rilis `v1.27.0-deterministic` 60 aset,
  4 `.sha256` cocok dengan arsip/binary, zip tanpa `VCRUNTIME140`. PASS, tanpa temuan.

## Unreleased — workflow rilis menerbitkan .sha256

- `.github/workflows/release-archives.yml`: membuat dan mengunggah `selm-<versi>-linux-x86_64.tar.gz.sha256`,
  `selm-<versi>-windows-x86_64.zip.sha256`, `selm-rs.sha256`, `selm-gui.sha256` di setiap rilis.
- Rilis `v1.26.0-deterministic` sudah dilengkapi 4 aset `.sha256` (60 aset) dan smoke test dari arsip terunduh.

## 1.26.0 — siklus 2 kompetitor + IFC4 PSet opsional + spec P0 + rilis

- **IFC4 PSet opsional** (root JS): `meshToIFC(meshes, { psets: true })` menambah 27 `IFCPROPERTYSET`
  `Pset_SELMCommon` (ElementId, Type, Layer, Material, Color, Roughness, Opacity) + 27
  `IFCRELDEFINESBYPROPERTIES` (counts `psets: 27`) tanpa mengubah keluaran default; API
  `GET /api/export/model.ifc?psets=1` (attachment `selm-model-pset.ifc`), tool `selm.export.model`
  `{ format:"ifc", psets:true }`, link UI `#link-model-ifc-pset`; `tests/model-export.test.js` 6/6 (root 152/152).
- **Siklus 2 `docs/COMPETITORS.md`**: BricsCAD sumber resmi Bricsys store (€1,176/yr ex-tax; $1,298/yr USD
  storefront), Revit 3-year $9,020 (FAQ + compare resmi), rival baru Bentley MicroStation ($2,656/yr) +
  DraftSight ($299/$599/$399 per yr), Blender bridge ✅ 1.25.0; lisensi Apache-2.0 diselaraskan.
- **Spec P0**: `docs/visual-programming.md`, `docs/bim-ifc-native.md`.
- **Version bump 1.26.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.26.0 (dataSchema 2); `selm-rs --version` → `1.26.0`.
- **Verifikasi**: root `npm test` 152/152; deterministic `npm test` 56/56.

## 1.25.0 — Blender bridge (gap #14) + rilis

- **Gap #14 Blender bridge** (root JS): `src/bridges/blender.js` (`BLENDER_DEFAULTS` BIN env/`blender`,
  TIMEOUT_MS 30000, UNIT_SCALE 0.001, SCRIPT_VERSION "1.0"; `blenderStatus` cache 15 dtk; `blenderPayload`
  22 objek ber-solid, 5 label dilewati, 336 vertex, 262 face, 504 triangle, 2 material brick/concrete, bounds
  [-75,-75,-150]–[10075,8075,2800]; `blenderScript` Python `bpy` deterministik `from_pydata` + Principled BSDF
  + opsi `exportGlb`/`saveBlend`, hash `65c6715414d8`; `blenderRun` `--background --python` bila terpasang;
  `validateBlenderBridge`), tool `selm.blender.status`/`script`/`run`, API `GET /api/blender/status` +
  `GET /api/export/blender.py` (`text/x-python`, attachment `selm-blender.py`; kosong → 400) +
  `POST /api/bridge/blender` (`script`/`run`; action tak dikenal → 400), kartu Blender `#m5-blender` di tab Basis;
  `tests/blender-bridge.test.js` 5/5.
- **Version bump 1.25.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.25.0 (dataSchema 2); `selm-rs --version` → `1.25.0`.
- **Verifikasi**: root `npm test` 151/151; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.1 — smoke test GUI rilis + arsip self-contained

- **Smoke test GUI dari arsip rilis**: `deterministic/scripts/smoke-gui.sh` — tanpa display harus exit ≠ 0
  dengan pesan `selm-gui error:`; di bawah `xvfb-run` proses hidup ≥ 8 dtk, jendela `SELM Deterministic` ada,
  exit 0 setelah `--seconds`, screenshot 1280×800 dari cwd berbeda.
- **Workflow rilis** `.github/workflows/release-archives.yml`: Linux mengekstrak `tar.gz` lalu cek entri wajib
  + menjalankan smoke test GUI; Windows build dengan `RUSTFLAGS=-C target-feature=+crt-static` (tanpa
  `VCRUNTIME140.dll`), zip diverifikasi 9 entri wajib + tanpa `VCRUNTIME140`; build GUI tidak lagi opsional.
  Menutup issue #34 (temuan reviewer HOME-6).
- **Version bump 1.24.1** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.1 (dataSchema 2); `selm-rs --version` → `1.24.1`.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.24.0 — texture PBR + env map di JS (gap #15) + rilis

- **Gap #15 texture PBR + env map** (root JS): `src/core/texture-pbr.js` (`PBR_MATERIALS` 11 material,
  `patternFactor` port `pattern_factor` Rust, `textureTile` + `textureToPNG` zlib, `envMap` day/dusk/
  night, `pbrSummary`, `materialsMTL`, `validatePBR`), tool `selm.texture.pbr`, API
  `GET /api/texture-pbr/summary` + `/api/textures` + `/api/textures/{name}.png` +
  `/api/env/{preset}.png` + `/api/export/materials.mtl`, kartu Textures & PBR di tab Basis;
  `tests/texture-pbr.test.js` 5/5.
- **Version bump 1.24.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.24.0 (dataSchema 2); `selm-rs --version` → `1.24.0`.
- **Verifikasi**: root `npm test` 146/146; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.23.0 — brick-by-brick model di JS (gap #18) + rilis

- **Gap #18 brick-by-brick model** (root JS): `src/core/bricks.js` (`BRICK_SPEC` 240×60 siar 10 →
  pitch 250×70 running bond, `wallCourses`, `brickLayout`, `buildBricks` 9.326 bata / 774 skipped /
  20.144 m³ / 36.259 kg / 111.912 triangle, `bricksSummary`, `bricksToCSV`, `bricksToOBJ`,
  `validateBricks`), tool `selm.bricks.build`, API `GET /api/bricks` + `/api/bricks/summary` +
  `/api/bricks/csv` + `/api/export/bricks.obj`, kartu Brick by brick di tab Basis;
  `tests/brick-by-brick.test.js` 5/5.
- **Version bump 1.23.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.23.0 (dataSchema 2); `selm-rs --version` → `1.23.0`.
- **Verifikasi**: root `npm test` 141/141; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.22.0 — data viz deterministik Remotion-style di JS (gap #17) + rilis

- **Gap #17 data viz Remotion-style** (root JS): `src/core/data-viz.js` (`VIZ_DEFAULTS`, `VIZ_SCENES`
  3 scene = 360 frame SVG, `vizSeries`, `buildDataViz`, `vizFrame`, `vizToSVG`, `vizToHTML`,
  `vizToJSON`), tool `selm.viz.build`/`selm.viz.frame`, API `GET /api/viz` + `GET /api/viz/frame` +
  `GET /api/export/viz.html` + `GET /api/export/viz.svg`, kartu Data viz di tab Basis;
  `tests/data-viz.test.js` 6/6.
- **Version bump 1.22.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.22.0 (dataSchema 2); `selm-rs --version` → `1.22.0`.
- **Verifikasi**: root `npm test` 136/136; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.21.0 — model export di JS: GLB / OBJ+MTL / STL / IFC4 (gap #13) + rilis

- **Gap #13 model export di JS** (root JS): `src/core/model-export.js` (`MODEL_FORMATS` glb/obj/stl/ifc,
  `modelMeshes`, `meshTriangles`, `exportSummary`, `meshToGLB`, `meshToOBJ`, `meshToSTL`, `meshToIFC`,
  `validateModelExport`), tool `selm.export.model`, API `GET /api/export/model.{glb,obj,mtl,stl,ifc}` +
  `/api/export/model/summary` + `/api/export/model?format=`, kartu Model export di tab Basis;
  `tests/model-export.test.js` 5/5.
- **Version bump 1.21.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.21.0 (dataSchema 2); `selm-rs --version` → `1.21.0`.
- **Verifikasi**: root `npm test` 130/130; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.20.0 — walkthrough first-person di JS (gap #9) + rilis

- **Gap #9 walkthrough first-person di JS** (root JS): `src/core/walkthrough.js` (`WALK_DEFAULTS`,
  `walkSegments`, `walkRooms`, `buildWalkthrough`, `castRay`/`castRays`, `roomAt`,
  `walkthroughToHTML`), tool `selm.walkthrough.build`/`selm.walkthrough.cast`, API
  `GET /api/walkthrough` + `GET /api/walkthrough/cast` + `GET /api/export/walkthrough.html`, kartu
  Walkthrough (JS) di tab Basis; `tests/walkthrough.test.js` 5/5.
- **Version bump 1.20.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.20.0 (dataSchema 2); `selm-rs --version` → `1.20.0`.
- **Verifikasi**: root `npm test` 125/125; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.19.0 — render critic per-room (gap #8) + rilis

- **Gap #8 render critic per-room** (root JS): `src/core/render-critic.js` (`CRITIC_THRESHOLDS`,
  `roomsFromDesign`, `openingsFromDesign`, `critiqueRoom`, `critiqueDesign`, `criticRounds`,
  `criticToCSV`, `criticToHTML`), tool `selm.critic.run`/`selm.critic.report`, API `GET /api/critic`
  (400/404) + `GET /api/export/critic.csv` + `GET /api/export/critic.html`, kartu Render critic di tab
  Basis; `tests/render-critic.test.js` 5/5.
- **Version bump 1.19.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.19.0 (dataSchema 2); `selm-rs --version` → `1.19.0`.
- **Verifikasi**: root `npm test` 120/120; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.18.0 — landing page + upgrade pricing (gap #7) + rilis

- **Gap #7 landing page + upgrade pricing** (root JS): `src/core/landing.js` (`UPGRADE_PACKS` 4 paket,
  `upgradeArea`, `upgradeCatalog`, `applyUpgrade`, `buildLanding`, `landingForRuntime`,
  `applyUpgradeForRuntime`, `landingToHTML`), tool `selm.landing.build`/`selm.landing.apply`, API
  `GET /api/landing` + `GET /api/export/landing.html` + `POST /api/landing/upgrade`, kartu Landing
  page di tab Basis; `tests/landing.test.js` 5/5.
- **Version bump 1.18.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.18.0 (dataSchema 2); `selm-rs --version` → `1.18.0`.
- **Verifikasi**: root `npm test` 115/115; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.17.0 — driver briefing video (gap #5) + rilis

- **Gap #5 driver briefing video** (root JS): `src/core/driver-briefing.js` (`SCENE_SECONDS` 5,
  `BRIEFING_SCENES` 8 scene, `gatePass`, `buildBriefing`, `briefingForRuntime`, `gatePassForRuntime`,
  `briefingToSRT`, `briefingToHTML`), tool `selm.briefing.build`/`selm.briefing.gatepass`, API
  `GET /api/briefing` + `GET /api/briefing/gatepass` + `GET /api/export/briefing.html` +
  `GET /api/export/briefing.srt`, kartu Driver briefing di tab Basis; `tests/driver-briefing.test.js` 5/5.
- **Version bump 1.17.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.17.0 (dataSchema 2); `selm-rs --version` → `1.17.0`.
- **Verifikasi**: root `npm test` 110/110; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.16.0 — bid proposal + pitch deck (gap #6) + rilis

- **Gap #6 interactive bid proposal + pitch deck** (root JS): `src/core/bid.js` (`DECK_SLIDES` 10 slide,
  `buildBidProposal`, `bidToHTML` mandiri + toggle opsi, `bidToJSON`, `bidForRuntime`), tool
  `selm.bid.build`/`selm.bid.deck`, API `GET /api/bid` + `GET /api/export/bid.html` +
  `POST /api/bid/option`, kartu Bid proposal di tab Basis; `tests/bid.test.js` 5/5.
- **Version bump 1.16.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock` (hanya crate selm-*);
  manifest latest 1.16.0 (dataSchema 2); `selm-rs --version` → `1.16.0`.
- **Verifikasi**: root `npm test` 105/105; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.15.0 — Excel / ProjectLibre import (gap #12) + rilis

- **Gap #12 Excel/ProjectLibre/MS Project import** (root JS): `src/core/schedule-import.js`
  (`parseImport` mspdi-xml/csv/xlsx tanpa dependency, `applyImport` lewat `scheduleOverrides` +
  `evmOverrides`, `externalActivities`, `scheduleTemplateCSV`), tool `selm.schedule.import`/
  `selm.schedule.export-template`, API `POST /api/schedule/import` (limit 2 MB → 413) +
  `GET /api/schedule/import/template`, panel Import programme di tab Programme;
  `tests/schedule-import.test.js` 5/5.
- **Version bump 1.15.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.15.0
  (dataSchema 2); `selm-rs --version` → `1.15.0`.
- **Verifikasi**: root `npm test` 100/100; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.14.0 — flood / drainage (gap #4) + rilis

- **Gap #4 flood/drainage** (root JS): `src/core/flood.js` (`SURFACE_RUNOFF`, `RAINFALL_EVENTS`,
  `DEFAULT_FLOOD_INPUTS`, `surfaceClass`, `catchments`, `floodAnalysis`, `floodSummary`, `floodToCSV`),
  tool `selm.flood.analyze`/`selm.flood.report`, API `GET /api/flood` + `/api/flood/summary` +
  `/api/export/flood.csv`, kartu Flood / drainage di tab Basis; `tests/flood.test.js` 5/5.
- **Workflow**: `concurrency` per tag di `release-archives.yml`.
- **Version bump 1.14.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.14.0
  (dataSchema 2); `selm-rs --version` → `1.14.0`.
- **Verifikasi**: root `npm test` 95/95; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.13.0 — stress test (gap #3) + rilis

- **Gap #3 stress test** (root JS): `src/core/stress.js` (`analyzeBeam`, `analyzeColumn`, `analyzeElement`,
  `stressReport`, `stressToCSV`), tool `selm.stress.analyze`/`selm.stress.report`, API `GET/POST /api/stress`
  + `/api/export/stress.csv`, tombol Stress test di panel elemen; `tests/stress.test.js` 5/5.
- **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; manifest latest 1.13.0
  (dataSchema 2); `selm-rs --version` → `1.13.0`.
- **Verifikasi**: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.12.0 — launcher manager + temporary works

- **Launcher / manager**: `src/core/launcher.js` + `src/core/launcher-ui.js` + `launcher/manifest.json`
  — version selector (install/reinstall/switch/uninstall only touches `versions/<v>` and `active.json`),
  safe user data (`data/` + `account.json` untouched; backup-first idempotent migrations with restore;
  downgrade guard; explicit logout/delete account), cross-version `GET /api/health` (`apiVersion v1`,
  `minClient 1.11.0`), CLI `launcher ...`, web `/launcher` + `/api/launcher/*`, in-app docs + previews.
- **Gap #2 temporary works** (root JS): scaffold/crane/cabin/hoarding generators + `autoTempLayout`,
  tools `selm.temp.add`/`selm.temp.auto`, takeoff `temp*`, NRM1 group 0, API `/api/temp-works` + CSV.
- **Version bump 1.12.0** across JS/MCP/CLI/web/recovery/GUI/Cargo + `Cargo.lock`; `selm-rs --version`
  → `1.12.0`; manifest `latest: 1.12.0` (dataSchema 2).
- **Perbaikan artefak rilis (issue #17)**: workflow `release-archives.yml` pin `ubuntu-22.04` (glibc ≤ 2.35) +
  smoke test `selm-rs --version`; wrapper `bin/selm`/`selm.cmd`/`selm.ps1` di arsip delegasi ke `selm-rs`;
  skrip Node-only (butuh `src/` + `node_modules`) tidak dipaket lagi; zip Windows via Python `zipfile`
  separator `/`; binary utama `selm-rs` + `selm-gui` di release diunggah ulang dari build `ubuntu-22.04`.
- **Tests**: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.11.0 — release parity: Rust binaries 1.11.0 + cross-platform archives (Linux/Windows)

- **Version bump**: JS engine, MCP server, CLI edition, web edition, recovery info, GUI About,
  Rust workspace (6 crates) and `Cargo.lock` now report **1.11.0**; `selm-rs --version` → `1.11.0`.
- **Cross-platform release archives**: `.github/workflows/release-archives.yml` (GitHub Actions
  matrix `ubuntu-latest` + `windows-latest`) builds `selm-1.11.0-linux-x86_64.tar.gz` and
  `selm-1.11.0-windows-x86_64.zip` containing the native CLI (`selm-rs` / `selm-rs.exe`),
  optional native GUI (`selm-gui` / `selm-gui.exe`), wrapper scripts, `scripts/`, README,
  CHANGELOG and docs, and attaches both archives to the GitHub Release.
- **Repo feature parity shipped in this release** (root JS workspace, PR #2–#11): PDF legend +
  complete title block (kop) on every plot page; PDF drawing index sheet A-001; NRM1 elemental
  cost plan (gap #11); earned value PV/EV/AC (gap #19); baseline/current toggle (gap #20);
  drawing/cost-plan refs in the element panel (gap #21); Agree/Clear sheet review (gap #22);
  great rhombicosidodecahedron generator + topology verifier (gap #16); MEP/services geometry
  duct/pipe/conduit + auto layout (gap #1/#23); share link / multi-user LAN read-only snapshots
  (gap #10).
- **Verification**: root `npm test` 72/72; deterministic `npm test` 56/56;
  `cargo test --workspace` 17/17 (core 3, formats 6, nano 3, render 5); `verify.sh` VERIFY_OK.

## 1.10.0 — community feedback, performance, interaction

- **PDF drawing index sheet**: `--pages index,plan,axon,elev-front,section-a` prepends an
  A-001 `DRAWING INDEX` page with a sheet table (code, title, paper, page i/n), legend and
  title block; `index`/`daftar`/`sheets`/`sheet-index` aliases. Test
  `index_page_lists_sheet_set`.

- **PDF legend + complete title block (kop)**: every plot page (plan, axon, elevation,
  section) now carries a bottom-left **legend** box with 3-column layer swatches (color,
  name, element count, hidden layers struck through) and a unified title block with
  revision (`rev vN`), plot scale, page index (`page i/n`), units (`units mm`), north
  reference, hash and takeoff/face counts. `SheetMeta` threads page numbers through
  `plot_pdf_pages`; test `pdf_legend_and_title_block_kop` asserts legend on all 4 page
  types and `page 1/4` … `page 4/4`.

- **Section (potongan) PDF**: `--pages section-a|section-b` — automatic cut-plane
  selection, solid/plane intersection polygons (convex hull), 45° hatch via PDF clip
  path, shaded geometry behind the cut, `SHEET: SECTION A-A` title block. Also fixed the
  vertical axis orientation of elevation and section pages (roof now on top).

- **Community feedback inbox**: `src/core/feedback.js` (validation, atomic store at
  `data/feedback/inbox.json`, stats, status notes, Markdown + CSV export).
  API `POST /api/feedback`, `GET /api/feedback` (`?status=&kind=&limit=&format=md|csv`),
  `POST /api/feedback/status`; **Feedback** tab in the web UI with status/kind filters
  and a Resolve button; CLI `node src/cli.js feedback add|list|inbox|status`.
- **Performance**: `SelmRuntime.derived()` cache for summary/report/takeoff/gantt/cashflow
  keyed by design fingerprint + rates, plus a 30 s recovery-info cache; measured
  `/api/state` p50 13,931 → 1,343 ms (`scripts/bench-state.mjs`).
- **Interaction**: `?` shortcut sheet, tab fast-keys `1`–`9`, URL-hash tab deep links,
  walkthrough room-jump buttons and `?room=` start deep link.
- Tests: `npm test` 56/56, `cargo test --workspace` 17/17, autoloop `VERIFY_OK`.

## 1.9.0 — orthographic elevation sheets

- PDF plot page names `elev-front`, `elev-right`, `elev-back`, `elev-left` via
  `--pages plan,axon,elev-front,elev-right,elev-back,elev-left`: orthographic projection,
  backface cull, painter sort, shading, ground line with hatch, width/height dimensions,
  scale bar, `SHEET: ELEVATION <SIDE>` title block.
- PyMuPDF measured 4-page A3 sets: demo 157/280/122/122 paths (108,056 B), 752
  358/331/159/159 paths (146,599 B).

## 1.8.0 — multi-page PDF plot

- `build_plan_page` / `build_axon_page` / `write_pdf_pages`; `plot_pdf_pages(design,
  sheet, pages)`; axon page with isometric projection, backface culling, painter sort,
  shading and 0.25 pt outlines; CLI `--sheet a4|a3|a2 --pages plan,axon`.

## 1.7.0 — native vector PDF plot

- `selm-formats/src/pdf.rs` emits PDF 1.4 directly (no PDF crate): A4/A3/A2 landscape
  sheets, border, 1 m grid, plan layers, overall dimensions, 5 m scale bar, title block
  with hash/version; PyMuPDF validated (0 syntax errors, non-blank previews).

## Earlier

- `1.6.0`: active CAD editing in `selm-gui` (multi-select, vertex drag, property editor).
- `1.5.0`: render critic loop and real local LLM comparison (Qwen2.5 ONNX vs SELM-Nano).
- `1.4.0`: environment map equirect PNG, sunset sky model, turntable orbit, autoloop timer.
- `1.3.0`: DXF `DIMENSION`/`HATCH`/`MTEXT`/ACI, OSNAP, measure, undo/redo.
- `1.1.0`: WebGL first-person walkthrough recorded to MP4, 752 High St vector benchmark,
  external validation (ezdxf, IfcOpenShell, trimesh, Pillow, glTF-Validator, LibreDWG).