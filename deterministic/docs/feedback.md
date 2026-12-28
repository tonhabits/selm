# Community feedback — pengiriman & inbox owner

Fitur **1.10.0**: siapa pun bisa mengirim laporan (bug / ide / pertanyaan / pujian) dari
aplikasi web, CLI, atau API; semua laporan masuk ke satu inbox JSON yang bisa dibaca,
difilter, diberi status, dan diekspor jadi Markdown oleh owner.

## Dari aplikasi web

- Buka tab **Feedback** di UI (`http://127.0.0.1:4580` → tab `Feedback`).
- Pilih jenis (`bug`/`idea`/`question`/`praise`), tingkat (`low`/`medium`/`high`), isi
  kontak (opsional) dan pesan, lalu **Kirim**.
- Inbox di bawah form menampilkan `id`, status, dan pesan; tombol **Inbox (Markdown)**
  membuka `GET /api/feedback?format=md`.
- Server mengisi otomatis `edition`, `project`, `route`, dan `userAgent`.

## Dari CLI

```bash
node src/cli.js feedback add "Tombol render kadang tidak merespons" --kind bug --severity high --contact saya@contoh.id
node src/cli.js feedback list
node src/cli.js feedback list --status new --json
node src/cli.js feedback inbox --out inbox.md
node src/cli.js feedback inbox --csv --out inbox.csv
node src/cli.js feedback status fb_xxxx triaged --note "sudah dicek"
```

Data disimpan di `data/feedback/inbox.json` (ubah dengan `--data <dir>`).

## Dari API

| Method | Path | Body / query | Hasil |
|---|---|---|---|
| `POST` | `/api/feedback` | `{ message, kind?, severity?, contact?, route?, context? }` | `{ ok, entry }`; `400` bila pesan < 3 karakter |
| `GET` | `/api/feedback` | `?status=&kind=&limit=` atau `?format=md｜csv` | `{ ok, items, stats }`, Markdown, atau CSV (kolom id, createdAt, status, kind, severity, contact, route, project, edition, message) |
| `POST` | `/api/feedback/status` | `{ id, status, note? }` | item terbarui; `404` bila id tidak ada |

## Model data

```json
{
  "version": 1,
  "items": [
    {
      "id": "fb_mb7z1q_a1b2c3",
      "createdAt": "2026-12-28T16:00:00.000Z",
      "status": "new",
      "kind": "bug",
      "severity": "high",
      "message": "Tombol render kadang tidak merespons",
      "contact": "saya@contoh.id",
      "route": "/",
      "source": "app",
      "edition": "SELM Deterministic 1.10.0",
      "project": "SELM Project",
      "userAgent": "Mozilla/5.0 …",
      "notes": []
    }
  ]
}
```

- Batas: pesan 3–4000 karakter, kontak ≤ 200, `route` ≤ 300, catatan ≤ 1000, maks 12
  kunci `context`. Karakter kontrol dibuang dan spasi dirapikan.
- Status: `new` → `triaged` → `resolved` → `closed`.
- Stats: `total`, `byStatus`, `byKind`, `latest`.

## Bisa juga lewat issue GitHub

Repo `tonhabits/selm` menerima issue sebagai jalur feedback publik; label yang
disarankan: `feedback`, `bug`, `idea`. Issue tidak otomatis masuk `inbox.json`, jadi
copy manual atau pakai `node src/cli.js feedback add` supaya tercatat di inbox owner.

## Bukti terukur

`npm test` → `tests/feedback.test.js`:

- validasi & normalisasi entri (jenis uppercase, spasi, pesan terlalu pendek);
- round-trip store: `addFeedback` → `listFeedback` → `updateFeedbackStatus`
  (status tak valid ditolak, id hilang → error) → `feedbackStats` → `feedbackToMarkdown`;
- penolakan payload kosong/oversized (dipotong ke 4000);
- API web end-to-end: `POST /api/feedback` 200, body kosong 400, `GET` list + stats,
  `GET ?format=md`, `POST /api/feedback/status` 200 dan 404 untuk id asing, serta markup
  tab Feedback ada di halaman `/`.
