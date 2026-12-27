# Setup AutoCAD 2021

## Status Terdeteksi

- `acad.exe`: `C:\Program Files\Autodesk\AutoCAD 2021\acad.exe`
- `accoreconsole.exe`: tersedia (headless)
- COM `AutoCAD.Application` / `AutoCAD.Application.24`: terdaftar

## Mode Integrasi

1. **DXF (offline, selalu jalan)** — `selm.export.dxf` / `selm.autocad.export_dxf` menulis DXF AC1015 (mm, layer A-WALL/A-FLOOR/A-ROOF/C-ROAD/SELM-3D, LWPOLYLINE, LINE, TEXT, 3DFACE).
2. **COM (AutoCAD berjalan)** — `scripts/autocad-com.ps1`:
   - `status`, `inspect`, `create_polyline`, `create_line`, `create_text`, `export_dxf`, `save`, `zoom_extents`.
   - Panggil via `selm.autocad.exec` atau `POST /api/bridge/autocad`.
3. **accoreconsole (headless)** — `accoreConsoleRun({ dwg, script })` di `src/bridges/autocad.js` untuk batch DWG → script → output.

## Alur Kerja

```bash
# 1. Dari SELM ke DXF
node src/cli.js agent "Buat rumah 2 kamar 10x8 meter, export dxf"

# 2. Buka DXF di AutoCAD 2021 (File → Open) atau via COM
# 3. Atau jalankan COM saat AutoCAD aktif:
curl -X POST http://127.0.0.1:4580/api/bridge/autocad -H "content-type: application/json" -d '{"action":"status","params":{}}'
```

## Catatan

- DXF memakai satuan mm (`$INSUNITS = 4`).
- 3DFACE ada di layer `SELM-3D` agar bisa dimatikan saat kerja 2D.
- Untuk DWG asli, gunakan AutoCAD `SAVEAS` atau `accoreconsole` (butuh lisensi aktif).
- Sinkronisasi dua arah SketchUp ↔ AutoCAD via design graph JSON adalah target Fase 2.
