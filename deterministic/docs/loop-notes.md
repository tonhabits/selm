# SELM-3 Loop — 2026-12-28

- Repo: tonhabits/selm, branch main, merge commit 15fa1dc (PR #1).
- Paket kerja: SELM Deterministic 1.9.0 — halaman elevasi ortografis PDF (front/right/back/left).
- Implementasi: `pdf.rs` `build_elev_page`, CLI `--pages plan,axon,elev-front,elev-right,elev-back,elev-left`, 2 unit test baru, versi 1.9.0 di Rust workspace/JS/MCP/GUI/IFC, dokumen README/rust-app/roadmap/replacement-matrix/portfolio/root matriks.
- Verifikasi: cargo test --workspace 14/14 pass; deterministic npm test 50/50 pass; PyMuPDF set A3 4 halaman demo 157/280/122/122 path 108.056 B, 752 358/331/159/159 path 146.599 B, 0 error, preview non-blank.
- Release: v1.9.0-deterministic https://github.com/tonhabits/selm/releases/tag/v1.9.0-deterministic
- CDN/PR: https://github.com/tonhabits/selm/pull/1 (merged).
- Berikutnya: multi-sheet per lantai + section/potongan, atau kop/legenda tambahan di PDF.

## SELM Deterministic 1.11.0 — release parity + arsip Linux/Windows

- Paket kerja: rilis v1.11.0-deterministic — bump versi 1.11.0 (JS/MCP/CLI/web/recovery/GUI/Cargo/Cargo.lock), rebuild binary `selm-rs` + `selm-gui`, workflow GitHub Actions matrix `ubuntu-latest` + `windows-latest` untuk arsip Linux `.tar.gz` + Windows `.zip`, catatan rilis + 49 aset seperti v1.10.0.
- Verifikasi: root `npm test` 72/72; deterministic `npm test` 56/56; `cargo test --workspace --offline` 17/17 (core 3, formats 6, nano 3, render 5); `selm-rs --version` → 1.11.0; `scripts/verify.sh` VERIFY_OK.
- Fitur repo yang ikut rilis: PR #2–#11 (legend+kop PDF, index A-001, NRM1, EVM, baseline toggle, element refs, Agree/Clear sheet review, polyhedron Archimedean, MEP/services, share link lokal/LAN).

## SELM Deterministic 1.10.0 — community feedback

- Paket kerja: fitur community feedback (form web UI + CLI + API) yang mengirim laporan ke inbox owner.
- Implementasi: `src/core/feedback.js` (validasi, store atomik `data/feedback/inbox.json`, stats, status+notes, Markdown), rute `POST /api/feedback`, `GET /api/feedback(?format=md)`, `POST /api/feedback/status`, tab **Feedback** di web UI, CLI `feedback add|list|inbox|status`, tes `tests/feedback.test.js` 4/4, dokumen `docs/feedback.md` + README/roadmap/replacement-matrix (cross-link ke `docs/replace-all-matrix.md` milik SELM-2), versi 1.10.0 di JS/MCP/GUI/IFC/Cargo.
- Verifikasi: `npm test` 54/54 pass; `cargo test --workspace` 14/14 pass; `selm-rs --version` 1.10.0; smoke CLI add/list/inbox tercatat di `/data/tmp/fb-smoke`.
