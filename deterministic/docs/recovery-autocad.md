# AutoCAD Headless Recovery (SELM Deterministic 1.1.0)

Tujuan: menjalankan fungsi AutoCAD yang dibutuhkan pipeline SELM secara presisi di Linux dan Windows **tanpa AutoCAD terpasang**, dan otomatis memakai AutoCAD asli bila tersedia di Windows.

## Arsitektur

| Modul | Fungsi |
| --- | --- |
| `src/recovery/autocad/dwg.js` | Baca/tulis DWG (AC1032) & DXF (teks/biner) via `@node-projects/acad-ts`; `docInfo`, `docToSvg`, validasi LibreDWG WASM |
| `src/recovery/autocad/document.js` | Konversi design graph ↔ CadDocument; metadata exact (`id`, `type`, `params`, `solid`) disimpan sebagai TEXT chunk di layer `SELM-META` |
| `src/recovery/autocad/commands.js` | `AcadSession` + command engine + script runner (`.scr`) |
| `src/recovery/autocad/lisp.js` | AutoLISP subset (parser, evaluator, builtins, `command`, `entmake`, `entget`, `ssget`) |
| `src/recovery/autocad/com.js` | COM-like API (`execCom`) + `AcadApplication`/`AcadDocument` wrappers |
| `src/recovery/autocad/accoreconsole.js` | Shim `accoreconsole` (load DWG, run script/LISP, save DWG/DXF) |
| `src/recovery/autocad/render.js` | Render dokumen ke SVG/PNG (resvg-js) |
| `src/recovery/autocad/bridge.js` | HTTP bridge :4572 (`/status`, `/exec`) |
| `src/bridges/autocad.js` | Client cross-platform: AutoCAD COM asli (Windows) → accoreconsole → headless recovery |
| `scripts/autocad-com.ps1` | Jembatan COM PowerShell untuk AutoCAD yang sedang berjalan di Windows |

## Command yang didukung

`LINE`, `PLINE`/`POLYLINE`, `RECTANG`, `CIRCLE`, `ARC`, `ELLIPSE` (center+radii atau center+axis endpoint), `TEXT`/`DTEXT`, `MTEXT`, `LAYER` (subcommand berantai `N/New`, `S/Set`, `C/Color`, `ON`, `OFF`, `M/Rename`, `D/Delete`, `?/List`), `BLOCK`, `ENDBLK`, `INSERT`, `HATCH`/`BHATCH`, `DIMLINEAR`/`DIM`, `MOVE`, `COPY`, `ROTATE`, `SCALE`, `ERASE`, `EXPLODE`, `LIST`, `AREA`, `DIST`, `ID`, `PURGE`, `AUDIT`, `ZOOM`, `REGEN`, `REDRAW`, `PAN`, `CLOSE`, `QUIT`, `OSNAP`, `ORTHO`, `GRID`, `SNAP`, `UNITS`, `SETVAR`, `GETVAR`, `SAVEAS`, `QSAVE`, `DXFOUT`, `DWGOUT`, `DXFIN`, `DWGIN`, `SCRIPT`, `LOAD`, `LISPFILE`, `HELP`.

Seleksi: `ALL`, `LAST`/`L`, `PREVIOUS`/`P`, `LAYER <name>`, `HANDLE <n>`, atau handle numerik. Prefix perintah `_.` dan `_` dinormalisasi (kompatibel script AutoCAD).

## AutoLISP subset

- Special forms: `quote`, `setq`, `defun`, `lambda`, `if`, `cond`, `while`, `progn`, `foreach`, `repeat`, `and`, `or`.
- Builtins: arithmetic/comparison, list (`car`, `cdr`, `cons`, `append`, `length`, `nth`, `reverse`, `last`, `member`, `assoc`, `mapcar`), string (`strcat`, `strlen`, `substr`, `itoa`, `atoi`, `atof`, `rtos`, `angtos`, `vl-string-search`), output (`princ`, `prin1`, `print`, `prompt`), variables (`setvar`, `getvar`), entity (`entmake`, `entget`, `entlast`, `entdel`, `ssget`, `sslength`, `ssname`), input (`getpoint`, `getreal`, `getint`, `getstring`), `command`, `vl-load-com`, `vla-get-modelspace`, `vla-addline`, `vla-addcircle`, `vla-addtext`.
- Dotted pair `(0 . "LINE")` diparse menjadi `{dot:true, car, cdr}`; `entmake` mendukung LINE, CIRCLE, TEXT, LWPOLYLINE.

## Presisi round-trip

`designToCadDocument` menulis geometri 2D (wall centerlines, floor/roof/road outlines, openings, labels) + 3D faces, lalu menyimpan metadata JSON (element id/type/params/solid index) sebagai TEXT di layer `SELM-META`. `cadDocumentToDesign` membaca metadata tersebut sehingga round-trip DXF/DWG menghasilkan **38 elemen / 84 solids / params identik** untuk demo 10×8. Jika metadata tidak ada (file dari AutoCAD asli), import memakai inferensi tipe dari layer/nama.

## Bridge HTTP :4572

`GET /status` → service, entities, layers, mode. `POST /exec` dengan `{ action, params }` → aksi COM-like. Start: `npm run autocad:bridge` atau `node src/cli.js autocad bridge`.

## Windows

- `realAutocadStatus()` memeriksa `C:\\Program Files\\Autodesk\\AutoCAD 2021\\acad.exe`, `accoreconsole.exe`, registry `HKCR\\AutoCAD.Application`, dan proses `acad.exe`.
- Jika AutoCAD berjalan + COM terdaftar: `autocadCom` memanggil `powershell -File scripts/autocad-com.ps1 -Action ... -ParamsJson ...`.
- Jika tidak: headless recovery bridge (Node) — tidak butuh AutoCAD.
- `accoreConsoleRun` memakai `accoreconsole.exe` asli bila ada, fallback ke shim Node.

## Verifikasi

`npm run recovery:verify` menjalankan round-trip DXF/DWG/SKP, validasi LibreDWG, export GLB/OBJ/STL/IFC/DAE/PNG/SVG/Gantt/Cashflow/CSV, bridge SketchUp + AutoCAD, Ruby runtime. Test: `tests/deterministic.test.js` (script 30+ command, LISP, COM, accoreconsole, bridge, round-trip).
