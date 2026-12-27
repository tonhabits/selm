import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createDesign, addElement } from "../src/core/design-graph.js";
import { buildTakeoff } from "../src/core/takeoff.js";

const here = dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(readFileSync(join(here, "data/752high.json"), "utf8"));

export function summarize(data) {
  const apts = data.apartments;
  const totalArea = apts.reduce((s, a) => s + a.printedAreaM2, 0);
  const totalDeck = apts.reduce((s, a) => s + a.deckAreaM2, 0);
  const totalWindows = apts.reduce((s, a) => s + a.windowCount, 0);
  const uniqueIds = new Set(apts.flatMap((a) => a.windowIds));
  return {
    apartments: apts.length,
    totalAreaM2: Math.round(totalArea * 10) / 10,
    totalDeckM2: Math.round(totalDeck * 10) / 10,
    totalWindows,
    uniqueWindowIds: uniqueIds.size,
    perApartment: apts.map((a) => ({
      name: a.name,
      areaM2: a.printedAreaM2,
      deckM2: a.deckAreaM2,
      windows: a.windowCount,
      uniqueWindows: new Set(a.windowIds).size,
    })),
  };
}

export function selmTakeoffCheck(data) {
  const design = createDesign({ name: "752 High St — 9 apartments (reference areas)" });
  for (const a of data.apartments) {
    const side = Math.sqrt(a.printedAreaM2 * 1e6);
    addElement(design, {
      type: "floor",
      name: a.name,
      layer: "A-FLOOR",
      material: "concrete",
      params: { polygon: [[0,0],[side,0],[side,side],[0,side]], level: a.level },
      solids: [],
    });
  }
  const takeoff = buildTakeoff(design);
  const computed = takeoff.quantities.floorAreaM2;
  const expected = data.apartments.reduce((s, a) => s + a.printedAreaM2, 0);
  return {
    computedAreaM2: Math.round(computed * 100) / 100,
    expectedAreaM2: Math.round(expected * 100) / 100,
    errorPct: Math.round(Math.abs(computed - expected) / expected * 10000) / 100,
  };
}

export function renderReport(data, summary, check) {
  const rows = summary.perApartment.map((a) =>
    `| ${a.name} | ${a.areaM2.toFixed(1)} | ${a.deckM2.toFixed(1)} | ${a.windows} | ${a.uniqueWindows} |`
  ).join("\n");
  return `# Benchmark Takeoff — 752 High St (reference drawing pack)

Sumber: ${data.source.title} — ${data.source.authors} (${data.source.doi}, ${data.source.license}).
Sheet: ${data.source.sheet} (halaman ${data.source.page}, ${data.source.scale}).

## Hasil terukur dari gambar

- Jumlah apartemen: **${summary.apartments}**
- Total luas tercetak (ground truth): **${summary.totalAreaM2.toFixed(1)} m²**
- Total luas deck: **${summary.totalDeckM2.toFixed(1)} m²**
- Tag jendela di denah: **${summary.totalWindows}** (ID unik: **${summary.uniqueWindowIds}**)

| Apartemen | Luas cetak (m²) | Deck (m²) | Tag jendela | ID unik |
| --- | ---: | ---: | ---: | ---: |
${rows}

## Verifikasi engine takeoff SELM

- 9 floor element dengan luas = luas cetak → buildTakeoff menghasilkan **${check.computedAreaM2.toFixed(2)} m²** vs **${check.expectedAreaM2.toFixed(2)} m²** (error **${check.errorPct.toFixed(2)}%**).
- Ekstraksi vektor PDF (floor-finish polygon dipotong di party wall, dikurangi deck): **Apartment 5 = ${data.measured.vectorAreaCheck.measuredAreaM2.toFixed(1)} m²** vs **${data.measured.vectorAreaCheck.printedAreaM2.toFixed(1)} m²** (error **${data.measured.vectorAreaCheck.errorPct.toFixed(1)}%**).

## Catatan jujur

- Benchmark ini mengukur data yang diekstrak dari text layer PDF referensi (luas cetak, tag jendela) dan memverifikasi aritmetika takeoff SELM. Ekstraksi luas otomatis penuh dari geometri vektor untuk seluruh 9 apartemen masih dalam pengerjaan; jangan anggap angka ini sebagai akurasi "membaca gambar" penuh.
- Angka pembanding referensi (GPT-6.3 Astra): 0.13% average miss per apartment pada benchmark 9 apartemen. SELM belum mengklaim angka tersebut sampai ekstraksi vektor penuh selesai.
`;
}

if (process.argv[1] && process.argv[1].endsWith("takeoff-752high.mjs")) {
  const summary = summarize(data);
  const check = selmTakeoffCheck(data);
  const report = renderReport(data, summary, check);
  writeFileSync(join(here, "report-752high.md"), report);
  console.log(JSON.stringify({ summary, check }, null, 2));
}
