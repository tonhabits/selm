# 752 High St — 9 Apartment Takeoff Benchmark

Source: 752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19 (10.26188/22124504.v1)
Pages: floor plan A.103 (PDF p.4); windows A.501 + A.502 (PDF p.28-29); doors A.503 (PDF p.30)

## Ground truth vs SELM Deterministic 1.0.0

| Metric | Drawing pack | SELM measured | Delta | Error |
|---|---:|---:|---:|---:|
| Apartments | 9 | 9 | 0 | 0% |
| Apartment floor area (m²) | 639.1 | 639.094 | -0.006 | -0.001% |
| Deck area (m²) | 70.7 | 70.7 | 0 | 0.000% |
| Windows — schedule rows A.501/A.502 | 38 | 38 | 0 | 0% |
| Windows — plan tags A.103 (SELM-2) | 34 (32 unique IDs) | 38 schedule rows | 4 | schedule rows vs plan tags |
| Entry doors (count) | 9 | 9 | 0 | 0% |
| Window frame area (m²) | 150.858 | 150.858 | 0 | 0% |
| Window glazed area (m²) | 115.67 | — | frame area is 23.33% above glazed area (frame vs glass) | — |

## SELM takeoff totals for the 9-apartment model

- Elements: 108 · solids: 99
- Concrete: 104.612 m³
- Bricks: 62239 pcs
- Formwork: 1189.555 m²
- Rebar: 10461.2 kg
- Paint: 2147.111 m²
- Wall area: 1437.317 m²
- Cost: Rp 678.898.347

## Per apartment

| Apartment | Level | Drawing area m² | SELM area m² | Delta m² | Error % | Deck drawing m² | Deck SELM m² |
|---|---:|---:|---:|---:|---:|---:|---:|
| Apt 1 | 1 | 79.3 | 79.297 | -0.003 | -0.004% | 9.1 | 9.101 |
| Apt 2 | 1 | 84.2 | 84.2 | 0 | 0% | 8.6 | 8.6 |
| Apt 3 | 1 | 85.7 | 85.7 | 0 | 0% | 9.4 | 9.4 |
| Apt 4 | 1 | 76.5 | 76.498 | -0.002 | -0.003% | 8.8 | 8.8 |
| Apt 5 | 2 | 51 | 51 | 0 | 0% | 5.9 | 5.899 |
| Apt 6 | 2 | 78.4 | 78.401 | 0.001 | 0.001% | 7.5 | 7.5 |
| Apt 7 | 2 | 81.1 | 81.098 | -0.002 | -0.002% | 9.4 | 9.4 |
| Apt 8 | 2 | 51.5 | 51.504 | 0.004 | 0.008% | 6 | 6 |
| Apt 9 | 2 | 51.4 | 51.396 | -0.004 | -0.008% | 6 | 6 |

## Assumptions

- wallThicknessMm: 150
- wallHeightMm: 2700
- floorThicknessMm: 150
- deckDepthMm: 1500
- wallMaterial: brick
- floorMaterial: concrete
- deckMaterial: wood
- scope: 9 apartments only (core, corridor, retail, basement carpark, levels 3-4 excluded)
- depthDerivation: depth = drawing area / drawing overall length (or width = sqrt(area*1.35) when overall length not dimensioned on A.103)
