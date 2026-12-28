# Benchmark Takeoff — 752 High St (reference drawing pack)

Sumber: 752 High St Architectural Drawing Set — Xavier Cadorel / Gardiner Architects (10.26188/22124504.v1, CC BY 4.0).
Sheet: A.103 FLOOR PLAN - LEVEL 01 + 02 (halaman 4, 1:100 @ A1).

## Hasil terukur dari gambar

- Jumlah apartemen: **9**
- Total luas tercetak (ground truth): **639.1 m²**
- Total luas deck: **70.7 m²**
- Tag jendela di denah A.103: **34** (ID unik: **32**)
- Baris schedule jendela A.501 + A.502: **38** (frame **153.104 m²**, glazed **115.93 m²**)
- Entry door A.503: **9** pintu × 900×2400 mm = **19.44 m²**
- Selisih plan tag vs schedule rows: **4** (tag denah tidak lengkap; schedule adalah ground truth)

| Apartemen | Luas cetak (m²) | Deck (m²) | Tag jendela | ID unik |
| --- | ---: | ---: | ---: | ---: |
| APARTMENT 1 | 79.3 | 9.1 | 5 | 5 |
| APARTMENT 2 | 84.2 | 8.6 | 4 | 4 |
| APARTMENT 3 | 85.7 | 9.4 | 3 | 3 |
| APARTMENT 4 | 76.5 | 8.8 | 5 | 5 |
| APARTMENT 5 | 51.0 | 5.9 | 3 | 3 |
| APARTMENT 6 | 78.4 | 7.5 | 4 | 4 |
| APARTMENT 7 | 81.1 | 9.4 | 4 | 3 |
| APARTMENT 8 | 51.5 | 6.0 | 4 | 4 |
| APARTMENT 9 | 51.4 | 6.0 | 2 | 2 |

## Verifikasi engine takeoff SELM

- 9 floor element dengan luas = luas cetak → buildTakeoff menghasilkan **639.10 m²** vs **639.10 m²** (error **0.00%**).
- Ekstraksi vektor PDF (floor-finish polygon dipotong di party wall, dikurangi deck): **Apartment 5 = 51.0 m²** vs **51.0 m²** (error **0.0%**).
- Benchmark vektor independen (PyMuPDF + Shapely, tanpa data model SELM): total **637.54 m²** vs **639.1 m²** tercetak → **-0.243%**; deck **70.8 m²** vs **70.7 m²**. Detail per apartemen + 38 baris schedule + 9 pintu ada di `deterministic/benchmarks/752-high-st-vector-benchmark.md`.

## Catatan jujur

- Benchmark JS ini mengukur data text layer PDF referensi (luas cetak, tag jendela) dan memverifikasi aritmetika takeoff SELM. Cross-check vektor penuh (637.54 m², -0.243%) dan 38 baris schedule jendela + 9 entry door dilakukan di benchmark `deterministic/` (PyMuPDF + Shapely); jangan menganggap benchmark JS ini sebagai ekstraksi vektor penuh.
- Angka pembanding referensi (GPT-6.3 Astra): 0.13% average miss per apartment pada benchmark 9 apartemen. SELM belum mengklaim angka tersebut; yang diukur adalah error terhadap luas cetak dan hasil ekstraksi vektor independen.
