# DWG / SKP version coverage

Generated: 2026-12-28T00:06:35.106Z

Fixtures: 37 real DWG files from LibreDWG test-data across 12 versions (r2.6 → 2018).

| Version | Files | Imported | Elements | Solids |
|---|---|---|---|---|
| r2.6 | 2 | 0/2 | 0 | 0 |
| r2.10 | 2 | 0/2 | 0 | 0 |
| r9 | 1 | 0/1 | 0 | 0 |
| r10 | 2 | 2/2 | 10 | 0 |
| r11 | 3 | 3/3 | 1081 | 0 |
| r14 | 3 | 3/3 | 22 | 0 |
| 2000 | 4 | 3/4 | 4 | 0 |
| 2004 | 4 | 4/4 | 5 | 0 |
| 2007 | 4 | 4/4 | 5 | 0 |
| 2010 | 4 | 4/4 | 5 | 0 |
| 2013 | 4 | 4/4 | 5 | 0 |
| 2018 | 4 | 4/4 | 5 | 0 |

Total: 31/37 fixtures imported with recovered elements.

## SELM export → import round-trip

| Design | Format | Bytes | Header | Elements | Expected | OK |
|---|---|---|---|---|---|---|
| demo-rumah-2br | dwg | 38468 | "AC1032\u0000\u0000" | 38 | 38 | yes |
| demo-rumah-2br | skp | 57979 | "ÿþÿ\u000eS\u0000k\u0000" | 38 | 38 | yes |
| 752-high-st | dwg | 54772 | "AC1032\u0000\u0000" | 108 | 108 | yes |
| 752-high-st | skp | 73730 | "ÿþÿ\u000eS\u0000k\u0000" | 108 | 108 | yes |

## Per-file results

| Version | File | Header | Bytes | OK | Elements | Solids | Error |
|---|---|---|---|---|---|---|---|
| r2.6 | dim.dwg | AC1003 | 4253 | no | 0 | 0 | File version not supported: 6 |
| r2.6 | entities.dwg | AC1003 | 3347 | no | 0 | 0 | File version not supported: 6 |
| r2.10 | block.dwg | AC2.10 | 1313 | no | 0 | 0 | File version not supported: 4 |
| r2.10 | entities.dwg | AC2.10 | 2236 | no | 0 | 0 | File version not supported: 4 |
| r9 | entities.dwg | AC1004 | 3476 | no | 0 | 0 | File version not supported: 7 |
| r10 | entities.dwg | AC1006 | 4305 | yes | 9 | 0 |  |
| r10 | tmp_line.dwg | AC1006 | 2421 | yes | 1 | 0 |  |
| r11 | ACEB10.dwg | AC1009 | 93538 | yes | 1067 | 0 |  |
| r11 | entities-2d.dwg | AC1009 | 5416 | yes | 7 | 0 |  |
| r11 | entities-3d.dwg | AC1009 | 5522 | yes | 7 | 0 |  |
| r14 | Constraints.dwg | AC1014 | 152763 | yes | 2 | 0 |  |
| r14 | Leader.dwg | AC1014 | 156898 | yes | 3 | 0 |  |
| r14 | v.dwg | AC1014 | 26840 | yes | 17 | 0 |  |
| 2000 | Arc.dwg | AC1015 | 173717 | yes | 1 | 0 |  |
| 2000 | Cone.dwg | AC1015 | 177037 | no | 0 | 0 | no elements recovered |
| 2000 | Constraints.dwg | AC1015 | 146857 | yes | 2 | 0 |  |
| 2000 | ConstructionLine.dwg | AC1015 | 173829 | yes | 1 | 0 |  |
| 2004 | Arc.dwg | AC1018 | 62825 | yes | 1 | 0 |  |
| 2004 | Constraints.dwg | AC1018 | 63816 | yes | 2 | 0 |  |
| 2004 | ConstructionLine.dwg | AC1018 | 62280 | yes | 1 | 0 |  |
| 2004 | Donut.dwg | AC1018 | 61638 | yes | 1 | 0 |  |
| 2007 | ATMOS-DC22S.dwg | AC1021 | 398400 | yes | 1 | 0 |  |
| 2007 | Arc.dwg | AC1021 | 75392 | yes | 1 | 0 |  |
| 2007 | Constraints.dwg | AC1021 | 320256 | yes | 2 | 0 |  |
| 2007 | ConstructionLine.dwg | AC1021 | 75136 | yes | 1 | 0 |  |
| 2010 | Arc.dwg | AC1024 | 63276 | yes | 1 | 0 |  |
| 2010 | Constraints.dwg | AC1024 | 303057 | yes | 2 | 0 |  |
| 2010 | ConstructionLine.dwg | AC1024 | 63178 | yes | 1 | 0 |  |
| 2010 | Donut.dwg | AC1024 | 62060 | yes | 1 | 0 |  |
| 2013 | Arc.dwg | AC1027 | 36305 | yes | 1 | 0 |  |
| 2013 | Constraints.dwg | AC1027 | 33206 | yes | 2 | 0 |  |
| 2013 | ConstructionLine.dwg | AC1027 | 31899 | yes | 1 | 0 |  |
| 2013 | Donut.dwg | AC1027 | 31833 | yes | 1 | 0 |  |
| 2018 | Arc.dwg | AC1032 | 27822 | yes | 1 | 0 |  |
| 2018 | Constraints.dwg | AC1032 | 28932 | yes | 2 | 0 |  |
| 2018 | ConstructionLine.dwg | AC1032 | 27595 | yes | 1 | 0 |  |
| 2018 | Donut.dwg | AC1032 | 27691 | yes | 1 | 0 |  |
