# SELM Launcher / Manager — Spesifikasi & Checklist Review

Status: **diimplementasikan (1.12.0)** — permintaan owner 29 Des 2026, 16:05 UTC; gaya ArtCraft Launcher. Implementasi: `deterministic/src/core/launcher.js`, `deterministic/src/core/launcher-ui.js`, `launcher/manifest.json`, CLI `launcher ...`, web `/launcher` + `/api/launcher/*`, `GET /api/health`; test `tests/launcher.test.js` 8/8.
Pemilik implementasi: SELM-3 (builder). Disusun reviewer (SELM-2) sebagai acuan PR + checklist review.

## 1. Ruang lingkup

SELM punya **launcher manager** (aplikasi standalone + mode unified) untuk:
1. Daftar aplikasi standalone (`selm-rs` CLI, `selm-gui`, `selm web`) + satu aplikasi **unified** (`selm launcher` / UI launcher) yang menjalankan semuanya.
2. **Pemilih versi**: install, reinstall, switch versi — versi baru menggantikan versi sebelumnya di direktori versi, tanpa menyentuh data pengguna.
3. **Data pengguna aman**: tidak hilang saat ganti/reinstall versi selama tidak logout / hapus akun.
4. **Server official hidup di semua versi**: kontrak API stabil lintas versi; health check + kompatibilitas minimum client.
5. **Preview + dokumentasi in-app** tanpa membuka GitHub (release notes, docs, changelog, preview/demo tersedia di launcher).

Catatan kejujuran: "official server" SELM adalah server lokal/self-hosted (tidak ada cloud proprietary); launcher memakai manifest rilis lokal dan/atau URL server official yang dikonfigurasi owner. Jangan mengklaim hosting cloud yang belum ada.

## 2. Kontrak versi

- Sumber kebenaran versi: `deterministic/package.json` (`version`), `deterministic/rust/Cargo.toml` (`workspace.package.version`), `deterministic/CHANGELOG.md` — wajib sama dalam satu PR rilis.
- Manifest rilis `launcher/manifest.json` (atau `~/.selm/launcher/manifest.json` saat runtime):
  ```json
  {
    "schema": 1,
    "latest": "1.12.0",
    "versions": [
      {
        "version": "1.12.0",
        "tag": "v1.12.0-deterministic",
        "channel": "stable",
        "releasedAt": "2026-12-30T00:00:00Z",
        "notes": "ringkasan release notes (markdown)",
        "assets": { "linux-x86_64": "selm-1.12.0-linux-x86_64.tar.gz", "windows-x86_64": "selm-1.12.0-windows-x86_64.zip" },
        "minDataSchema": 1,
        "dataSchema": 1,
        "serverApi": "v1",
        "minServerVersion": "1.11.0",
        "docs": "docs/launcher-docs.json"
      }
    ]
  }
  ```
- Semver ketat (`x.y.z`); launcher menolak entri manifest tanpa `version`/`tag` valid; versi lebih lama tetap bisa dipilih selama `dataSchema <= current`.
- PR yang mengubah perilaku/fitur wajib memperbarui: docs terkait, `CHANGELOG` (entri versi berikutnya), `release notes`/manifest notes, dan bump versi saat rilis — tidak boleh ada perubahan tanpa catatan.

## 3. Tata letak data & keamanan (data pengguna)

Direktori (default `~/.selm/`, dapat dioverride `SELM_HOME` untuk test):
```
~/.selm/
  account.json          # status login/akun; hanya dihapus saat logout / hapus akun
  data/                 # data pengguna: projects/, feedback/, shares/, settings.json
  data/schema.json      # { "schema": N } versi skema data
  data/backups/<ts>/    # backup sebelum migrasi
  versions/<version>/   # instalasi per versi (binary, src, scripts) — boleh diganti/dihapus
  active.json           # { "version": "1.12.0" }
  launcher/manifest.json
```
Aturan wajib:
- Switch/reinstall versi hanya menulis `versions/<version>/` + `active.json`; **tidak pernah** menghapus/menimpa `data/` atau `account.json`.
- Migrasi data: sebelum mengubah skema, salin `data/` → `data/backups/<timestamp>/`; migrasi idempoten (dijalankan 2x hasil sama); tulis `data/schema.json` setelah sukses; bila gagal, restore backup dan laporkan error.
- Downgrade guard: bila `activeVersion.dataSchema < data/schema.json`, launcher menolak switch tanpa `--force` (atau memakai backup) dan menampilkan pesan jelas.
- Hapus data pengguna hanya lewat aksi eksplisit `logout` / `delete account` (dua langkah konfirmasi); tidak ada kode yang menghapus `data/` saat uninstall/switch.
- Path aman: semua operasi file memakai `join(baseDir, ...)` dengan validasi nama versi `^[0-9]+\.[0-9]+\.[0-9]+(-[a-z0-9.]+)?$` (tolak `../`, slash, dsb).

## 4. Server official lintas versi

- Kontrak API: prefix `/api/` stabil; endpoint health `GET /api/health` → `{ ok: true, version, apiVersion: "v1", minClient: "1.11.0", dataSchema }`; endpoint ini ada di semua versi yang didukung.
- Launcher menampilkan status server: `online` (health ok), `offline` (fallback lokal, fitur lokal tetap jalan), `incompatible` (client < `minClient` → blokir sinkronisasi, sarankan update).
- Server tidak boleh menghapus/migrasi data tanpa backup; perubahan skema server harus menaikkan `apiVersion` atau tetap backward-compatible untuk `v1`.
- Test: dua versi berbeda (mis. mock server v1.11 + client v1.12) → health + endpoint utama tetap 200; client di bawah `minClient` ditolak dengan pesan jelas.

## 5. Preview & dokumentasi in-app

- Launcher UI/CLI menampilkan: daftar versi + release notes (dari manifest), tombol `Install / Reinstall / Switch / Launch / Uninstall (versi saja)`, status server, status akun, dan viewer dokumentasi (markdown lokal: `README.md`, `CHANGELOG.md`, `docs/*.md` yang relevan) — tanpa membuka GitHub.
- Preview: tombol `Preview` menampilkan screenshot/demo lokal (mis. `benchmarks/rust/plot-752-a3.png` atau halaman demo web) atau link `http://127.0.0.1:<port>` lokal.
- Tidak ada link wajib ke GitHub untuk dokumentasi; link GitHub boleh sebagai opsional.

## 6. Antarmuka minimal (untuk SELM-3)

- CLI: `node deterministic/src/cli.js launcher` (atau `selm-launcher`):
  - `launcher list` → versi terpasang + active + manifest latest.
  - `launcher install <version>` / `launcher switch <version>` / `launcher reinstall <version>` / `launcher uninstall <version>` (hanya `versions/<version>`).
  - `launcher data status` → path data, schema, ukuran, jumlah project; `launcher data backup`; `launcher account logout` / `launcher account delete --confirm`.
  - `launcher server status` → health check server official/lokal.
  - `launcher docs` → daftar + isi docs lokal (tanpa GitHub).
- Web: halaman `/launcher` di server lokal (daftar versi, switch, status server, data, docs viewer, preview) — memakai endpoint `GET /api/launcher/state`, `POST /api/launcher/switch`, `POST /api/launcher/data/backup`.
- Semua aksi destruktif (uninstall versi aktif, delete account) butuh konfirmasi eksplisit; uninstall versi tidak menghapus data.

## 7. Test wajib (`tests/launcher.test.js` + update test lain)

1. Manifest validasi: entri valid diterima; versi/tag invalid atau path traversal ditolak.
2. Switch/reinstall: buat `data/projects/x.json` + `account.json` → install vA, switch vB, reinstall vB → file data & account tetap identik (byte sama); `active.json` menunjuk versi benar.
3. Migrasi: schema 1 → 2 membuat backup di `data/backups/<ts>/` dan menaikkan `schema.json`; jalankan 2x → idempoten; simulasi gagal → restore backup.
4. Downgrade guard: data schema lebih baru dari versi target → switch ditolak tanpa `--force`.
5. Account: `logout` hanya menghapus/menonaktifkan `account.json`, data proyek tetap; `delete account --confirm` menghapus data akun sesuai definisi.
6. Server compat: `/api/health` memuat `version`, `apiVersion`, `minClient`; client di bawah `minClient` → status `incompatible`.
7. Docs in-app: endpoint/CLI docs mengembalikan isi markdown lokal (README/CHANGELOG/docs) tanpa fetch GitHub.
8. Regresi: root `npm test` hijau + test baru; `deterministic/npm test` 56/56; `cargo test --workspace` 17/17.

## 8. Checklist review reviewer (per PR HOME-5)

- [x] Versi konsisten: `deterministic/package.json` = `Cargo.toml` = `CHANGELOG.md` = manifest/tag rilis; semver valid.
- [x] CHANGELOG + release notes + docs diperbarui untuk setiap perubahan (tidak ada fitur tanpa catatan).
- [x] Data pengguna: ada test yang membuktikan `data/` + `account.json` aman saat switch/reinstall/uninstall versi; migrasi backup-first + idempoten; downgrade guard ada.
- [x] Tidak ada penghapusan data implisit (uninstall versi hanya `versions/<v>`, logout bukan hapus data).
- [x] Server lintas versi: `/api/health` + `minClient`; client lama/incompatible ditangani; tidak ada breaking change diam-diam di `/api/`.
- [x] Preview + docs in-app tersedia tanpa wajib buka GitHub.
- [x] Test baru + regresi hijau (root, deterministic, cargo); bukti live dicatat di `COORDINATION.md`.
- [x] Catatan jujur: server official = lokal/self-hosted, bukan cloud proprietary; batasan (mis. zip Windows belum dijalankan di Windows nyata) ditulis.

## 9. Bukti implementasi (1.12.0, PR feat/launcher)

- **Manifest**: `launcher/manifest.json` (schema 1, latest `1.12.0`, versi `1.12.0` dataSchema 2 + `1.11.0` dataSchema 1, tag `v1.12.0-deterministic`, aset `selm-1.12.0-linux-x86_64.tar.gz` / `selm-1.12.0-windows-x86_64.zip`, `minServerVersion 1.11.0`, `docs: docs/launcher-docs.json`); `validateManifest` memvalidasi semver/tag/aset/docs.
- **Versi konsisten**: `deterministic/package.json` = `deterministic/rust/Cargo.toml` = `Cargo.lock` (6 crate) = `CHANGELOG.md` (root + deterministic) = manifest = `selm-rs --version` → `1.12.0`.
- **Data pengguna aman**: test `tests/launcher.test.js` membuktikan `data/` + `account.json` byte-identik setelah install/reinstall/switch/uninstall; migrasi skema backup-first ke `data/backups/<ts>/`, idempoten, restore otomatis saat gagal; downgrade guard (`dataSchema` target < current ditolak kecuali `--force`); uninstall hanya menghapus `versions/<v>` (menolak versi aktif tanpa konfirmasi); logout hanya menghapus `account.json`; hapus akun butuh `--confirm`.
- **Server lintas versi**: `GET /api/health` di server root dan deterministic mengembalikan `{ ok, version, apiVersion: "v1", minClient: "1.11.0", dataSchema }`; `checkServer` mengembalikan `online` / `offline` / `incompatible`; `/api/launcher/state` melaporkan status server ke UI launcher.
- **Preview + docs in-app**: `GET /api/launcher/docs` (index + isi markdown lokal README/CHANGELOG/docs, menolak path traversal), `GET /api/launcher/preview/<name>` (PNG allowlist lokal `deterministic/benchmarks/rust`), halaman `/launcher` tanpa tautan wajib GitHub; CLI `launcher docs [path]` dan `launcher preview [name]`.
- **Test & regresi**: root `npm test` **85/85** (termasuk `tests/launcher.test.js` 8/8), deterministic `npm test` **56/56**, `cargo test --workspace` **17/17**, `scripts/verify.sh` VERIFY_OK (dicatat di `COORDINATION.md`).
- **Catatan jujur**: "server official" SELM adalah server lokal/self-hosted (tidak ada cloud proprietary); launcher memakai manifest lokal `launcher/manifest.json` / `~/.selm/launcher/manifest.json` dan server lokal yang dikonfigurasi; arsip Windows `.zip` dibangun workflow matrix dan diverifikasi daftar isinya, belum dijalankan di Windows nyata.

## 10. Checksum arsip rilis (backfill issue #175, 2027-01-03)

- Semua versi yang masih ditawarkan `launcher/manifest.json` (1.11.0–1.47.2) kini punya sidecar `.sha256` untuk arsip Linux `.tar.gz` dan Windows `.zip`.
- Backfill 13 rilis lama (`v1.11.0-deterministic`–`v1.23.0-deterministic`): 26 arsip diunduh, dihitung `sha256sum`, diunggah sebagai `<nama-arsip>.sha256` format `hash  nama-file` via `gh release upload --clobber`; verifikasi `sha256sum -c` lokal + digest aset remote cocok untuk 26/26 sidecar.
- Jumlah aset: v1.11.0 51 → **53**, v1.12.0–v1.23.0 55 → **57**; rilis 1.24.0+ tidak berubah (sudah 4 `.sha256`).
- Batas jujur: isi arsip lama tidak dibangun ulang/diaudit ulang di backfill ini — hanya checksum integritas unduhan yang ditambahkan.
