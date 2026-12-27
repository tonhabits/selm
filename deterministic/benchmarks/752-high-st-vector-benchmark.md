# 752 High St — Independent PDF Vector/Text Benchmark

Source: 752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19 (10.26188/22124504.v1) · PDF md5 `2a6bef8e4e10fec5388ebce868e5861e` · 74,529,621 bytes · 42 pages

Independent extraction with PyMuPDF + Shapely directly from the drawing pack PDF (no SELM model data used).

## Apartment floor areas (A.103, p.4)

| Apartment | Level | Printed (m²) | Vector (m²) | Δ (m²) | Error | Anchor | Wet | Robe | SELM (m²) | SELM error |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Apt 1 | 1 | 79.3 | 79.65 | +0.35 | +0.44% | 72.88 | 5.29 | 2.28 | 79.297 | -0.004% |
| Apt 2 | 1 | 84.2 | 83.80 | -0.40 | -0.47% | 73.97 | 8.79 | 2.42 | 84.2 | 0% |
| Apt 3 | 1 | 85.7 | 85.32 | -0.38 | -0.44% | 75.51 | 8.54 | 2.52 | 85.7 | 0% |
| Apt 4 | 1 | 76.5 | 76.19 | -0.31 | -0.40% | 69.71 | 5.25 | 2.21 | 76.498 | -0.003% |
| Apt 5 | 2 | 51.0 | 50.78 | -0.22 | -0.43% | 44.90 | 4.39 | 0.87 | 51 | 0% |
| Apt 6 | 2 | 78.4 | 78.23 | -0.17 | -0.22% | 69.45 | 7.57 | 2.49 | 78.401 | 0.001% |
| Apt 7 | 2 | 81.1 | 81.12 | +0.02 | +0.03% | 77.58 | 7.49 | 2.52 | 81.098 | -0.002% |
| Apt 8 | 2 | 51.5 | 51.27 | -0.23 | -0.45% | 46.20 | 4.43 | 1.15 | 51.504 | 0.008% |
| Apt 9 | 2 | 51.4 | 51.17 | -0.23 | -0.45% | 46.05 | 4.43 | 1.15 | 51.396 | -0.008% |
| **Total** | | **639.1** | **637.54** | **-1.56** | **-0.243%** | | | | **639.094** | **-0.001%** |

Max per-apartment vector error: 0.47% · mean abs error: 0.37%.

## Deck areas (A.103, p.4)

| Apartment | Printed (m²) | Vector (m²) | Δ (m²) | SELM (m²) |
|---|---:|---:|---:|---:|
| Apt 1 | 9.1 | 9.13 | +0.03 | 9.101 |
| Apt 2 | 8.6 | 8.24 | -0.36 | 8.6 |
| Apt 3 | 9.4 | 9.39 | -0.01 | 9.4 |
| Apt 4 | 8.8 | 8.72 | -0.07 | 8.8 |
| Apt 5 | 5.9 | 5.78 | -0.12 | 5.899 |
| Apt 6 | 7.5 | 8.38 | +0.88 | 7.5 |
| Apt 7 | 9.4 | 9.55 | +0.15 | 9.4 |
| Apt 8 | 6.0 | 5.78 | -0.22 | 6 |
| Apt 9 | 6.0 | 5.83 | -0.17 | 6 |
| **Total** | **70.7** | **70.80** | **+0.10** | **70.7** |

## Window schedule (A.501 + A.502, p.28-29)

- Rows extracted for Apartments 1-9: **38** (SELM schedule rows: 38)
- Frame area: **153.104 m²** (SELM: 153.104 m², Δ +0.000 m²)
- Glazed area: **115.93 m²** (SELM: 115.93 m², Δ +0.00 m²)
- Rows matching SELM exactly: 38/38; rows with discrepancies: 0

## Entry doors (A.503, p.30)

- Front entry door row: 900 x 2400 mm, 9 doors (Apartments 1-9), area **19.44 m²** (SELM: 9 doors, 19.44 m²)

