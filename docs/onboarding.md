# Onboarding / first-run (QUALITY #10) — tur terpandu web UI

Status: **spec selesai (increment 0, 2027-01-02)** — implementasi core/UI/hardening/bukti di increment 1–4, target rilis **v1.46.0** (belum dikerjakan).

## 1. Asal & kondisi saat ini

- **Gap:** `docs/QUALITY.md` item #10 **Onboarding/first-run** — pengguna baru harus paham alur inti **design → sheets** dalam <1 menit; pembanding SketchUp onboarding/templates, FreeCAD start page, AutoCAD start tab. Status saat ini ❌: belum ada tur first-run/empty-state terpandu.
- **Baseline terukur (main `32941a3`/rilis `v1.45.0-deterministic`, 2027-01-02):** root `npm test` **266/266 pass** (103,7 dtk), `deterministic/scripts/verify.sh` 62/62 `VERIFY_OK`, `tests/launcher.test.js` 8/8, rilis terbaru `v1.45.0-deterministic` (60 aset). Web UI sudah punya: tab Canvas/3D/4D-5D/5D Model/Agent/SELM-Nano/Files, tombol `#btn-sheets` (buka `/api/export/sheets.html`), tool `selm.house.layout` (demo house 27 elemen), kartu `#m5-planrecognize` (DXF → wall/room lite), command palette `Ctrl+K`, shortcut tab `1–7`, toast, `esc`. Belum ada: overlay/tur first-run, status onboarding tersimpan, tombol "Mulai di sini"/reopen, empty-state terpandu.
- **Prinsip owner:** fokus pengalaman inti user (produk utama CAD/BIM), bukan kosmetik; deterministik, tanpa clock/random/cloud; jujur soal batas; bukti nyata (tes + screenshot/GIF).

## 2. Lingkup jujur

- **Termasuk:** tur first-run web UI 4 langkah — (1) muat demo house 27 elemen (`selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }`) atau lanjut bila desain sudah ada; (2) lihat 2D Plan (Canvas) dan 3D; (3) buka Construction Sheets (`/api/export/sheets.html`, 10 lembar A-001..A-402); (4) lihat Takeoff/5D di tab 4D/5D; tombol **Lewati**, **Kembali**, **Lanjut**, **Selesai**, **Mulai ulang**; tombol topbar `#btn-onboarding` untuk membuka ulang tur kapan pun; progress tersimpan di `localStorage` key `selm.onboarding.v1` (fallback memori bila storage diblokir); aksesibilitas: `role="dialog"` + `aria-labelledby`, tombol fokus, Esc menutup, target sentuh ≥44 px, hormati `prefers-reduced-motion` (tanpa animasi paksa); empty-state hint saat desain kosong (0 elemen) mengarahkan ke tur/demo house.
- **Tidak termasuk:** tur video/narasi tersimpan, onboarding akun/login/cloud sync, tur terpisah di Rust GUI (tetap dijadwalkan terpisah; web UI dulu), panduan multi-bahasa (bahasa Indonesia konsisten dengan UI), pengukuran waktu tempuh otomatis (bukti <1 menit via skenario manual + screenshot/GIF), mengubah design graph/takeoff tanpa aksi user.
- **Bukan klaim:** onboarding ini tidak menjamin semua fitur dipahami; hanya alur inti design → sheets + takeoff. Tanpa akun/cloud; data onboarding hanya status langkah di browser lokal.

## 3. Spesifikasi core — `src/core/onboarding.js`

### 3.1 Data + default

- `ONBOARDING_DEFAULTS` beku: `{ version: 1, storageKey: "selm.onboarding.v1", totalSteps: 4, maxStep: 3, demo: { tool: "selm.house.layout", args: { w: 10000, d: 8000, bedrooms: 2 } }, stamp: "1970-01-01T00:00:00" }`.
- `ONBOARDING_STEPS` beku 4 langkah deterministik: `{ id, title, body, actionLabel, action, target, hint }`:
  1. `demo-house` — "Mulai dari denah contoh" — action `run-tool` `selm.house.layout` args `{ w: 10000, d: 8000, bedrooms: 2 }`; hint 27 elemen, 10 lembar siap.
  2. `view-plan-3d` — "Lihat 2D Plan dan 3D" — action `tab` `canvas` lalu `view3d`; target `canvas`; hint tab 1–7 / klik tab.
  3. `open-sheets` — "Buka Construction Sheets" — action `open-sheets` `/api/export/sheets.html`; hint 10 lembar A-001..A-402.
  4. `review-takeoff` — "Cek Takeoff & 5D" — action `tab` `schedule` target `#sched-cards`; hint Gantt 4D, cash flow 5D, BOM.
- `ONBOARDING_HONESTY_NOTES` beku 3 poin: (1) tur web UI first-run 4 langkah, bukan tur Rust GUI/video/narasi; (2) status tersimpan lokal browser (`localStorage`, fallback memori) tanpa akun/cloud/clock; (3) aksi langkah memakai tool/endpoint yang ada dan tidak mengubah design/takeoff tanpa aksi user.

### 3.2 State machine pure JS

- Status valid: `"new"` (belum mulai), `"active"` (sedang jalan, `step` 0..3), `"done"` (selesai), `"dismissed"` (dilewati). State kanonik `{ version: 1, status, step }`.
- `normalizeOnboardingState(raw)` → state kanonik; `null`/`undefined`/invalid/versi beda → `{ version:1, status:"new", step:0 }`; `step` di-clamp integer 0..3; `done`/`dismissed` step dipertahankan 0..3; tanpa melempar.
- `onboardingShouldShow(raw)` → `true` bila normalized status `"new"` atau `"active"`; `false` untuk `"done"`/`"dismissed"`.
- `onboardingStart(raw)` → `{ ...normalized, status:"active" }` (step tetap; `new` mulai 0).
- `onboardingNext(raw)` → jika step < 3: `{ status:"active", step: step+1 }`; jika step == 3: `{ status:"done", step:3 }`.
- `onboardingPrev(raw)` → step max(0, step-1), status `"active"` (kecuali `done`/`dismissed`? **keputusan spec:** `prev` dari `done`/`dismissed` → `active` di step 2/0? Sederhanakan: prev selalu `status:"active"` dengan step max(0, step-1)).
- `onboardingDismiss(raw)` → `{ version:1, status:"dismissed", step: normalized.step }`.
- `onboardingComplete(raw)` → `{ version:1, status:"done", step:3 }`.
- `onboardingReset()` → `{ version:1, status:"new", step:0 }`.
- `onboardingCurrentStep(raw)` → `{ index, total, step: ONBOARDING_STEPS[index], canPrev, canNext, isLast }`.
- `onboardingSummary(raw)` → `{ version, status, step, total, currentId, done, shouldShow }` (hash tidak perlu — state kecil; tidak ada clock/random).

### 3.3 Plumbing (increment 2–3)

- Runtime/tool/API **tidak wajib** untuk status UI (status milik browser `localStorage`), tetapi UI memakai `GET /api/onboarding` (200 `{ ok:true, defaults, steps, honestyNotes }`) dari endpoint statis core agar langkah tidak diduplikasi di `app.js`; tidak ada artifact `project.artifacts["onboarding"]` dan tidak ada tool yang mengubah design. **Keputusan spec:** endpoint `GET /api/onboarding` saja (read-only), tanpa POST/DELETE/tool — onboarding murni pengalaman UI, tidak menambah state server/artifact.
- UI (`src/web/public/index.html` + `app.js` + `styles.css`):
  - Topbar: tombol `#btn-onboarding` ("Mulai") di samping `#btn-palette`.
  - Overlay: `<section id="onboarding" class="onboarding hidden" role="dialog" aria-modal="false" aria-labelledby="onboarding-title">` berisi `#onboarding-progress` ("Langkah 1/4"), `#onboarding-title`, `#onboarding-body`, `#onboarding-hint`, `#onboarding-actions` (`#btn-onboarding-prev`, `#btn-onboarding-action`, `#btn-onboarding-next`, `#btn-onboarding-dismiss`, `#btn-onboarding-done`), `#onboarding-honesty` (3 catatan jujur), `#onboarding-close` (×). Tombol `#btn-onboarding-restart` di langkah terakhir / menu.
  - Empty-state: di `#plan-view` saat desain 0 elemen tampilkan kartu `#onboarding-empty` "Belum ada geometri — mulai dengan demo house atau ikuti tur 4 langkah" + tombol `#btn-onboarding-empty-start` (mulai tur) dan `#btn-onboarding-empty-demo` (jalankan demo house).
  - `app.js`: `loadOnboardingData()`, `onboardingReadState()` (try/catch localStorage; fallback `state.onboardingMemory`), `onboardingWriteState(s)`, `renderOnboarding()`, `startOnboarding()`, `nextOnboarding()`, `prevOnboarding()`, `dismissOnboarding()`, `completeOnboarding()`, `runOnboardingAction()`, `resetOnboarding()`, `openOnboardingSheets()`; auto-show saat boot bila `onboardingShouldShow` true setelah state selesai dimuat; tombol aksi menjalankan langkah (demo house via `runTool`, pindah tab via `switchTab`, buka sheets via `window.open`, takeoff scroll) lalu lanjut; `Esc` menutup overlay; `prefers-reduced-motion` menonaktifkan animasi CSS; `aria-live="polite"` untuk progress; tombol target sentuh ≥44 px; tombol `#btn-onboarding` buka ulang overlay (state tetap).
  - `styles.css`: kelas `.onboarding` fixed card kanan bawah (tidak memblokir interaksi utama), `.hidden`, `.onboarding-actions`, `.onboarding-honesty`, `.onboarding-empty`, `@media (prefers-reduced-motion: reduce)`; kontras teks memadai.

## 4. Tes `tests/onboarding.test.js` (5 tes)

1. Defaults/steps/honesty: `ONBOARDING_DEFAULTS` beku (`version 1`, `storageKey selm.onboarding.v1`, `totalSteps 4`, `maxStep 3`, demo `selm.house.layout` args 10000×8000×2, stamp 1970-01-01), `ONBOARDING_STEPS` beku 4 langkah id `demo-house`/`view-plan-3d`/`open-sheets`/`review-takeoff` dengan action valid, `ONBOARDING_HONESTY_NOTES` beku 3 poin berisi batas web UI/localStorage/tanpa cloud.
2. Normalisasi: `null`/`undefined`/string/angka/object invalid/versi beda → state `new` step 0; `step` negatif/terlalu besar/pecahan/NaN di-clamp; status valid dipertahankan; input tidak dimutasi.
3. Transisi: `start` → active; `next` 0→1→2→3→done; `next` dari done tetap done; `prev` mengembalikan step dan active; `dismiss` → dismissed step tetap; `complete` → done step 3; `reset` → new 0; idempoten.
4. Current step + summary + shouldShow: `onboardingCurrentStep` mengembalikan index/total/step/canPrev/canNext/isLast benar untuk tiap step; `onboardingSummary` `{version,status,step,total,currentId,done,shouldShow}` cocok; `onboardingShouldShow` true untuk new/active, false done/dismissed.
5. Wiring UI + endpoint: `GET /api/onboarding` 200 `{ok:true,defaults,steps,honestyNotes}` (4 langkah, 3 honesty, tanpa artifact server); HTML memuat `#btn-onboarding`, `#onboarding`, `#onboarding-title`, `#onboarding-progress`, `#onboarding-body`, `#onboarding-hint`, `#btn-onboarding-prev`, `#btn-onboarding-action`, `#btn-onboarding-next`, `#btn-onboarding-dismiss`, `#btn-onboarding-done`, `#onboarding-honesty`, `#onboarding-close`, `#onboarding-empty`, `#btn-onboarding-empty-start`, `#btn-onboarding-empty-demo`; `app.js` memuat fungsi `loadOnboardingData`/`onboardingReadState`/`renderOnboarding`/`startOnboarding`/`nextOnboarding`/`prevOnboarding`/`dismissOnboarding`/`runOnboardingAction`/`resetOnboarding` + `localStorage` key `selm.onboarding.v1` + `prefers-reduced-motion`; `styles.css` memuat `.onboarding` + `prefers-reduced-motion`; core `/core/onboarding.js` 200.

## 5. Urutan increment (1 turn = 1 increment kecil)

1. **Increment 0:** spec ini + `docs/QUALITY.md` target + roadmap/COMPETITORS/CHANGELOG docs-only; root tetap 266/266.
2. **Increment 1:** `src/core/onboarding.js` + `tests/onboarding.test.js` 5/5 (root 266 → **271/271**); docs spec §7 bukti; CHANGELOG.
3. **Increment 2:** endpoint `GET /api/onboarding` + UI overlay/empty-state/tombol topbar + `styles.css` + wiring `app.js`; perluas tes ke-5; root tetap 271/271.
4. **Increment 3:** hardening + bukti nyata (screenshot/GIF tur 4 langkah + empty-state), update QUALITY #10 ✅, docs sinkron, spec §7 lengkap; root tetap 271/271.
5. **Increment 4:** bump versi **1.46.0** + `docs/release-notes/v1.46.0.md` + rilis **`v1.46.0-deterministic`** 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync + rilis lama CHANGELOG manual.

## 6. Kriteria penerimaan

- [ ] Root `npm test` **271/271** (5 tes baru `tests/onboarding.test.js`), `deterministic` 62/62, `verify.sh` `VERIFY_OK` (`EVIDENCE_OK version=1.46.0`), `tests/launcher.test.js` 8/8; cargo 17/17 tidak dijalankan lokal.
- [ ] State machine pure JS + 4 langkah + honesty notes 3 poin; angka/transisi terkunci di tes; input invalid tidak melempar.
- [ ] UI overlay/empty-state/tombol topbar + localStorage fallback memori + Esc + `role="dialog"`/`aria-labelledby`/`aria-live` + `prefers-reduced-motion` + target sentuh ≥44 px; `GET /api/onboarding` read-only tanpa artifact server.
- [ ] Bukti nyata: screenshot overlay langkah 1 + GIF/alur 4 langkah (design → plan/3D → sheets → takeoff) dan empty-state; QUALITY #10 ✅ dengan bukti; docs sinkron.
- [ ] Bump 1.46.0 + release notes + rilis `v1.46.0-deterministic` 60 aset + 4/4 `.sha256` + smoke GUI arsip + sync body/pendamping + rilis lama tetap 60 aset.
- [ ] Jujur di UI + docs: tur web UI 4 langkah (bukan tur Rust GUI/video/narasi), status lokal browser tanpa akun/cloud/clock, aksi memakai tool/endpoint yang ada, tidak mengubah design/takeoff tanpa aksi user.

## 7. Angka acuan & bukti implementasi

- Baseline (terukur 2027-01-02, `main` `32941a3`, v1.45.0-deterministic): root **266/266** (103,7 dtk), deterministic 62/62 `VERIFY_OK`, launcher 8/8, rilis `v1.45.0-deterministic` 60 aset + 4/4 `.sha256`; belum ada `src/core/onboarding.js` / `tests/onboarding.test.js` / `#onboarding` / `/api/onboarding`.
- **Increment 1 — core `src/core/onboarding.js` + 5 tes (selesai 2027-01-02)**: `src/core/onboarding.js` (4387 B) — `ONBOARDING_DEFAULTS` beku (`version 1`, `storageKey selm.onboarding.v1`, `totalSteps 4`, `maxStep 3`, `demo { tool: "selm.house.layout", args: { w: 10000, d: 8000, bedrooms: 2 } }`, `stamp 1970-01-01T00:00:00`), `ONBOARDING_STEPS` beku 4 langkah (`demo-house`/`view-plan-3d`/`open-sheets`/`review-takeoff`, field `id/title/body/actionLabel/action/target/hint`), `ONBOARDING_HONESTY_NOTES` beku 3 poin, `normalizeOnboardingState` (null/invalid/versi beda → `new` step 0; status invalid → `new` 0; step di-clamp integer 0..3; input tidak dimutasi), `onboardingStart/Next/Prev/Dismiss/Complete/Reset`, `onboardingCurrentStep`, `onboardingSummary`, `onboardingShouldShow`. `tests/onboarding.test.js` (5 tes): defaults/steps/honesty beku; normalisasi input invalid/clamp/tidak mutasi; transisi start→next 0..3→done, prev, dismiss, complete (step 3), reset, idempoten; currentStep/summary/shouldShow semua status; determinisme lintas proses (`spawnSync`) + imutabilitas state/konstanta. `node --test tests/onboarding.test.js` **5/5 pass** (0,8 dtk); root `npm test` **271/271 pass, 0 fail, 0 skipped** (122,9 dtk; sebelumnya 266). Jujur: belum ada endpoint `GET /api/onboarding`, UI overlay/empty-state, maupun `styles.css` (increment 2); tur web UI saja.
- **Increment 0 — spec (selesai 2027-01-02):** `docs/onboarding.md` + `docs/QUALITY.md` target + `docs/roadmap.md` + `docs/COMPETITORS.md` + CHANGELOG root/deterministic; docs-only, root tetap 266/266.
- **Verifikasi reviewer HOME-6 (2027-01-02):** PR #145 (`docs(spec): onboarding/first-run QUALITY #10`, isi `f911c4e`, merge `dd0ada5`) 6 file +101/−4 docs-only (`docs/onboarding.md` 81 baris, `docs/QUALITY.md` +4/−3, `docs/COMPETITORS.md` +1/−1, `docs/roadmap.md` +4, CHANGELOG root +6, deterministic +6). Baseline cocok: `src/core/onboarding.js` & `tests/onboarding.test.js` belum ada, `src/web/public/index.html` memuat `#btn-palette` + `#plan-view`, probe `selm.house.layout { w: 10000, d: 8000, bedrooms: 2 }` → summary `elements: 27` (wall 17 / floor 5 / label 5, solids 42, floorAreaM2 80), root 266/266, verify.sh 62/62 `VERIFY_OK`, launcher 8/8, rilis v1.45.0 60 aset. Catatan editorial minor non-blocking: §3.2 `onboardingPrev` masih memuat pertanyaan inline yang sudah dijawab di baris yang sama; tidak ada temuan. Audit §160.
- **Verifikasi reviewer HOME-6 (2027-01-02):** PR #146 (`feat(onboarding): core state machine + 4 langkah + 5 tes (root 271/271)`, isi `0b6ec00`/`8aa2e82`, merge `81368f0`) 5 file +302 (`src/core/onboarding.js` 136 baris, `tests/onboarding.test.js` 151 baris, `docs/onboarding.md` +1, CHANGELOG root/det +7). Tes fokus 5/5 (1,1 dtk), root **271/271** (163,1 dtk), `verify.sh` 62/62 `VERIFY_OK` (`EVIDENCE_OK version=1.45.0`). Probe independen cocok spec: 4 langkah `demo-house`/`view-plan-3d`/`open-sheets`/`review-takeoff`, honesty 3, `start` active 0 → `next` active 1 → 4×`next` done step 3, `prev` done → active 2, `dismiss` active 2 → dismissed 2, clamp 99→3/−2→0/versi 2→new 0/2.9→2, `summary` dismissed 2 → `open-sheets` done false shouldShow false, step 3 `isLast` true. Catatan minor non-blocking: `normalizeOnboardingState` menerima `version:"1"` (koersi `Number`), dan tes ke-5 increment ini determinisme lintas-proses (tes wiring UI+endpoint menyusul increment 2); tidak ada temuan. Audit §161.
- **Verifikasi reviewer HOME-6 (2027-01-02, run ketigapuluh enam):** tanpa PR merged baru sejak #146; gate penuh `main 3bc6c01` root **271/271** (214,1 dtk), `verify.sh` 62/62 `VERIFY_OK`; probe core diulang (steps 4, honesty 3, `start` active 0, 2×`next` active 2, `prev` active 1, `dismiss` active 2 → dismissed 2, clamp 99→3 / −2→0, `version:2` → new 0, state tanpa `version` → new 0, `summary` active 2 → `currentId open-sheets`, `Object.isFrozen` true) — cocok spec, tidak ada temuan. Increment 2 (`GET /api/onboarding` + UI `#btn-onboarding`/`#onboarding`/`#onboarding-empty`) masih belum ada (0 kemunculan di `index.html`/`app.js`/`src/`). Audit §162.
