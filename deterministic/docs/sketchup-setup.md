# Setup SketchUp 2026

## Instalasi

```bash
npm run install:sketchup
```

Menyalin `selm.rb` + `selm/` ke:

`C:\Users\<user>\AppData\Roaming\SketchUp\SketchUp 2026\SketchUp\Plugins\`

## Menjalankan

1. Buka SketchUp 2026 dan buka model (atau template).
2. Bridge otomatis aktif di `http://127.0.0.1:4571`.
3. Menu **Plugins → SELM**:
   - Start Bridge / Stop Bridge / Status
   - Create Demo House

## Endpoint

- `GET /status` → info SketchUp, model, jumlah entity/layer/material.
- `POST /exec` body `{ "action": "...", "params": { ... } }`.

### Action

| Action | Params | Fungsi |
| --- | --- | --- |
| `status` | — | status bridge |
| `inspect` | — | counts, layers, materials, bounds, groups |
| `create_solids` | `solids[]`, `clear` | buat group/face/material dari design graph |
| `clear` | `confirm:true` | kosongkan model |
| `make_faces` | `selection` | face dari edge |
| `cleanup` | — | purge unused + hapus edge nol |
| `select` | `type`, `layer`, `material`, `nameIncludes` | seleksi |
| `apply_material` | `name`, `color`, `target` | material |
| `export_dxf` | `path` | export DXF |
| `import_dxf` | `path` | import DXF |
| `save` | `path?` | simpan model |
| `screenshot` | `path`, `width`, `height` | write_image |
| `camera` | `eye`, `target`, `up`, `zoom` | atur kamera |
| `set_shadow` | `date`, `hour`, `lat`, `lon`, `tz` | shadow info |
| `list_entities` | `limit` | daftar group/component |
| `delete_by_tag` | `id`/`type`/`name` | hapus group SELM |
| `zoom_extents` | — | zoom ke model |

## Troubleshooting

- **Bridge tidak merespons**: pastikan model sudah terbuka (bukan layar *Welcome to SketchUp*). Ekstensi dimuat saat model terbuka.
- **Log**: `%TEMP%\selm-bridge.log`.
- **Port bentrok**: ubah `DEFAULT_PORT` di `selm.rb` dan set `SELM_SKETCHUP_URL`.
- **Screenshot path**: gunakan forward slash (`C:/Users/...`) atau JSON escape yang benar.
- **Shadow time**: `hour` adalah jam lokal sesuai `tz`.

## Teruji

- SketchUp 26.0.429, Ruby 3.2.2.
- Sync 84 solids → 84 groups, 8 layer, 7 material.
- Screenshot 1600×900 berhasil.
- Export DXF 3,9 MB berhasil.
