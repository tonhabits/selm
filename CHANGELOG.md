# Changelog — SELM

Format: newest first. Root entries cover the SELM workspace (root JS 5D Model + `deterministic/` engine);
the deterministic engine has its own detailed [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md).

## 1.13.0 — stress test (gap #3)

- **Gap #3 stress test** — `src/core/stress.js`: `MATERIAL_PROPERTIES` (steel/wood/concrete/default),
  `sectionProps`, `analyzeBeam` (simply supported, point/UDL: M, σ, SF, δ, δ_lim), `analyzeColumn`
  (Euler Pcr, bucklingFactor, σ tekan, SF), `analyzeElement`, `stressReport`, `stressToCSV`.
  Tool `selm.stress.analyze`/`selm.stress.report`; API `GET/POST /api/stress` + `/api/export/stress.csv`;
  tombol Stress test di inspector + selected 5D; `tests/stress.test.js` 5/5 (contoh baja σ 22,5 MPa /
  SF 12,222 / δ 3,375 mm; kolom Pcr 1.827.704,5 N / buckling 182,77).
- **Perbaikan artefak rilis issue #17** (PR #20, `80bf3f4`): runner Linux `ubuntu-22.04` (glibc ≤ 2.35)
  + smoke test `selm-rs --version`; wrapper arsip `bin/selm`/`selm.cmd`/`selm.ps1` delegasi ke `selm-rs`;
  zip Windows via Python `zipfile` separator `/`; binary utama `selm-rs`/`selm-gui` diunggah ulang.
- **Version bump 1.13.0** di JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock + manifest (`latest 1.13.0`);
  rilis `v1.13.0-deterministic` dengan arsip Linux `.tar.gz` + Windows `.zip`.
- Tests: root `npm test` 90/90; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.12.0 — launcher manager + temporary works

- **Launcher / manager (gaya ArtCraft Launcher)** — `deterministic/src/core/launcher.js`,
  `deterministic/src/core/launcher-ui.js`, manifest `launcher/manifest.json`:
  - Pemilih versi: `install`, `reinstall`, `switch`, `uninstall` (versi saja) — hanya menulis
    `~/.selm/versions/<versi>` dan `~/.selm/active.json`; data pengguna (`~/.selm/data`,
    `account.json`) tidak pernah disentuh.
  - Data aman: migrasi skema backup-first ke `data/backups/<ts>/`, idempoten, restore otomatis
    saat gagal; downgrade guard menolak switch ke versi dengan `dataSchema` lebih lama kecuali
    `--force`; logout hanya menghapus `account.json`; hapus akun butuh `--confirm`.
  - Server lintas versi: `GET /api/health` → `{ ok, version, apiVersion: "v1", minClient, dataSchema }`
    di server root dan deterministic; launcher menampilkan status `online` / `offline` / `incompatible`.
  - CLI `node deterministic/src/cli.js launcher <list|install|reinstall|switch|uninstall|data|account|server|docs|preview>`;
    web `/launcher` + API `/api/launcher/state`, `/api/launcher/switch`, `/api/launcher/data/backup`,
    `/api/launcher/install|reinstall|uninstall`, `/api/launcher/docs`, `/api/launcher/preview/<name>`.
  - Preview + dokumentasi in-app (markdown lokal README/CHANGELOG/docs + gambar preview lokal)
    tanpa wajib membuka GitHub.
- **Gap #2 temporary works** — `src/core/temporary-works.js` (`scaffoldRun`, `crane`, `siteCabin`,
  `hoardingRun`, `autoTempLayout`), tool `selm.temp.add`/`selm.temp.auto`, layer `T-SCAF`/`T-CRANE`/
  `T-CABIN`/`T-HOARD`, package `site` (NRM1 group 0), phase `sitework`, takeoff
  `tempCount`/`tempM3`/`tempByKind`, API `GET /api/temp-works` + `/api/export/temp-works.csv`,
  ringkasan Site logistics di tab Basis.
- **Version bump 1.12.0** di `deterministic/package.json`, JS/MCP/CLI/web/recovery, GUI About,
  Rust workspace (6 crate) + `Cargo.lock`, manifest rilis.
- **Perbaikan artefak rilis (issue #17)**: workflow `.github/workflows/release-archives.yml` di-pin ke
  `ubuntu-22.04` (glibc ≤ 2.35, bukan 2.43) + smoke test `selm-rs --version` (Linux/Windows) sebelum upload;
  `bin/selm` (Linux) / `bin/selm.cmd` + `bin/selm.ps1` (Windows) di arsip kini delegasi ke `selm-rs` dan
  berfungsi; skrip Node-only yang butuh `src/`+`node_modules` tidak lagi dipaket (didokumentasikan di
  `README-RELEASE.md`); zip Windows dibuat via Python `zipfile` dengan separator `/`; binary `selm-rs` +
  `selm-gui` utama di release ikut di-upload ulang dari build `ubuntu-22.04`.
- Tests: root `npm test` 85/85; deterministic `npm test` 56/56; `cargo test --workspace` 17/17.

## 1.11.0 — release parity + Linux/Windows archives

- Version bump 1.11.0 (JS/MCP/CLI/web/recovery/GUI/Cargo), rebuilt `selm-rs 1.11.0` + `selm-gui`.
- GitHub Actions matrix `.github/workflows/release-archives.yml` (`ubuntu-latest` + `windows-latest`)
  builds `selm-1.11.0-linux-x86_64.tar.gz` + `selm-1.11.0-windows-x86_64.zip` and attaches them
  to the release; 49 docs/scripts/plot/validation/binary assets + 2 archives.
- Repo features merged in PR #2–#11: PDF legend+kop, PDF index A-001, NRM1 cost plan, earned
  value, baseline/current toggle, element refs, Agree/Clear sheet review, great
  rhombicosidodecahedron generator, MEP/services geometry, share link lokal/LAN.

## Earlier

See [`deterministic/CHANGELOG.md`](deterministic/CHANGELOG.md) for 1.10.0 and earlier.
