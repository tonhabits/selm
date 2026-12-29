import { createHash } from "node:crypto";
import { applyMaterial, listMaterials } from "./materials.js";
import { buildTakeoff } from "./takeoff.js";
import { verifyDesign } from "./verify.js";

export const UPGRADE_PACKS = [
  { id: "floor-tile", name: "Lantai keramik", material: "tile", type: "floor", ratePerM2: 180000 },
  { id: "floor-wood", name: "Lantai parket kayu", material: "wood", type: "floor", ratePerM2: 320000 },
  { id: "wall-plaster", name: "Dinding plester halus", material: "plaster", type: "wall", ratePerM2: 95000 },
  { id: "wall-wood", name: "Dinding panel kayu", material: "wood", type: "wall", ratePerM2: 210000 },
];

export const LANDING_HONESTY_NOTES = [
  "Harga upgrade indikatif (ratePerM2 × luas per paket) — bukan penawaran/kontrak, tanpa PPN, tanpa eskalasi.",
  "Memilih upgrade mengubah biaya material sesuai rate 5D yang berlaku (DEFAULT_RATES); quotedTotalIdr = baseTotalIdr awal + Σ harga paket terpilih.",
  "Tidak ada checkout/pembayaran dan tidak ada backend — checkbox hanya menghitung ulang total di halaman (JS inline).",
  "Step inside = anchor ke viewer 3D orbit, bukan walkthrough first-person.",
  "HTML mandiri tanpa URL eksternal/CDN/gambar eksternal; modul read-only kecuali applyUpgrade lewat applyMaterial.",
];

function round0(v) {
  return Math.round(Number(v) || 0);
}

function esc(v) {
  return String(v ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function idr(v) {
  const n = Math.round(Number(v) || 0);
  const sign = n < 0 ? "-" : "";
  const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return `${sign}Rp ${digits}`;
}

function sha12(value) {
  return createHash("sha256").update(typeof value === "string" ? value : JSON.stringify(value)).digest("hex").slice(0, 12);
}

export function upgradeArea(pack, quantities) {
  const q = quantities || {};
  if (!pack) return 0;
  if (pack.type === "floor") return Number(q.floorAreaM2) || 0;
  if (pack.type === "wall") return Number(q.wallAreaNetM2) || 0;
  return 0;
}

export function upgradeCatalog(quantities) {
  return UPGRADE_PACKS.map((pack) => {
    const areaM2 = upgradeArea(pack, quantities);
    return {
      id: pack.id,
      name: pack.name,
      material: pack.material,
      type: pack.type,
      areaM2,
      ratePerM2: pack.ratePerM2,
      priceIdr: Math.round(areaM2 * pack.ratePerM2),
    };
  });
}

export function applyUpgrade(design, id) {
  const pack = UPGRADE_PACKS.find((p) => p.id === String(id || ""));
  if (!pack) {
    return { ok: false, errors: [`Unknown upgrade: ${id ?? ""}`], id: String(id || ""), material: null, elements: 0 };
  }
  if (!design || !Array.isArray(design.elements) || !design.elements.length) {
    return { ok: false, errors: ["No elements in design"], id: pack.id, material: pack.material, elements: 0 };
  }
  const result = applyMaterial(design, { name: pack.material, target: "type", type: pack.type });
  return { ok: true, errors: [], id: pack.id, material: pack.material, elements: result.applied };
}

export function buildLanding(design, { takeoff, schedule, selected = [], projectName = "" } = {}) {
  const elements = design?.elements || [];
  const name = String(projectName || design?.name || "SELM Project");
  if (!elements.length) {
    return {
      ok: false,
      errors: ["No elements in design"],
      projectName: name,
      sections: [],
      materials: [],
      upgrades: { packs: [], selected: [], upgradesTotalIdr: 0, baseTotalIdr: 0, quotedTotalIdr: 0 },
      warnings: [],
      hash: "",
    };
  }
  const tk = takeoff || buildTakeoff(design, schedule || null);
  const quantities = tk.quantities || {};
  const materials = listMaterials(design)
    .filter((m) => Number(m.usage) > 0)
    .map((m) => ({ name: m.name, usage: Number(m.usage) || 0, color: m.color }));
  const packs = upgradeCatalog(quantities);
  const known = new Set(packs.map((p) => p.id));
  const picked = [];
  for (const raw of Array.isArray(selected) ? selected : []) {
    const id = String(raw || "");
    if (known.has(id) && !picked.includes(id)) picked.push(id);
  }
  const upgradesTotalIdr = round0(picked.reduce((s, id) => s + (packs.find((p) => p.id === id)?.priceIdr || 0), 0));
  const baseTotalIdr = round0(tk.totalCost);
  const quotedTotalIdr = baseTotalIdr + upgradesTotalIdr;
  const types = Object.entries(tk.byType || {})
    .map(([type, row]) => ({ type, count: round0(row?.count), cost: round0(row?.cost) }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
  const sections = [
    {
      id: "building",
      title: "Bangunan",
      facts: {
        elements: elements.length,
        types,
        materialsUsed: materials.length,
        solids: (design.elements || []).reduce((s, e) => s + (e.solids?.length || 0), 0),
      },
    },
    {
      id: "unit",
      title: "Unit",
      facts: {
        floorAreaM2: Number(quantities.floorAreaM2) || 0,
        wallAreaNetM2: Number(quantities.wallAreaNetM2) || 0,
        wallAreaGrossM2: Number(quantities.wallAreaGrossM2) || 0,
        roofAreaM2: Number(quantities.roofAreaM2) || 0,
      },
    },
    {
      id: "materials",
      title: "Material terpakai",
      facts: { count: materials.length, items: materials },
    },
    {
      id: "upgrades",
      title: "Paket upgrade",
      facts: { packs, selected: picked, upgradesTotalIdr, baseTotalIdr, quotedTotalIdr },
    },
    {
      id: "step-inside",
      title: "Step inside",
      facts: {
        elements: elements.length,
        anchor: "#viewer",
        mode: "orbit-3D",
        note: "Viewer 3D orbit, bukan walkthrough first-person.",
      },
    },
  ];
  const warnings = [...LANDING_HONESTY_NOTES, ...verifyDesign(design).warnings];
  const hash = sha12({ quotedTotalIdr, materials, selected: picked });
  return {
    ok: true,
    errors: [],
    projectName: name,
    sections,
    materials,
    upgrades: { packs, selected: picked, upgradesTotalIdr, baseTotalIdr, quotedTotalIdr },
    warnings,
    hash,
  };
}

export function landingForRuntime(runtime, opts = {}) {
  const schedule = runtime.ensureSchedule();
  const design = runtime.project.design;
  const takeoff = buildTakeoff(design, schedule);
  let selected = opts.selected;
  if (typeof selected === "string") selected = selected.split(",").map((s) => s.trim()).filter(Boolean);
  return buildLanding(design, {
    takeoff,
    schedule,
    selected: Array.isArray(selected) ? selected : (runtime.project.landingSelected || []),
    projectName: opts.projectName || runtime.project.name || "SELM Project",
  });
}

export function applyUpgradeForRuntime(runtime, id) {
  const result = applyUpgrade(runtime.project.design, id);
  if (!result.ok) return result;
  runtime.rebuildSchedule();
  return result;
}

function factsTable(facts) {
  if (!facts || typeof facts !== "object") return "";
  const rows = [];
  for (const [k, v] of Object.entries(facts)) {
    if (v === null || v === undefined) continue;
    if (typeof v === "object") continue;
    rows.push(`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`);
  }
  return rows.length ? `<table class="facts">${rows.join("")}</table>` : "";
}

export function landingToHTML(landing) {
  const l = landing || {};
  const u = l.upgrades || {};
  const packs = u.packs || [];
  const selected = new Set(u.selected || []);
  const materials = l.materials || [];
  const sectionById = Object.fromEntries((l.sections || []).map((s) => [s.id, s]));
  const building = sectionById.building?.facts || {};
  const unit = sectionById.unit?.facts || {};
  const types = Array.isArray(building.types) ? building.types : [];
  const typeRows = types.map((t) => `<tr><td>${esc(t.type)}</td><td>${esc(t.count)}</td><td>${esc(idr(t.cost))}</td></tr>`).join("");
  const materialCards = materials.length
    ? materials.map((m) => `<div class="mat-card"><span class="swatch" style="background:${esc(m.color)}"></span><div><b>${esc(m.name)}</b><div class="muted">${esc(m.usage)} elemen · ${esc(m.color)}</div></div></div>`).join("")
    : `<p class="muted">Tidak ada material terpakai.</p>`;
  const upgradeRows = packs.map((p) => `<label class="up-row">
    <input type="checkbox" class="upgrade-check" data-id="${esc(p.id)}" data-price="${Number(p.priceIdr) || 0}" ${selected.has(p.id) ? "checked" : ""}>
    <span class="up-name"><b>${esc(p.name)}</b><small>${esc(p.material)} · ${esc(p.type)} · ${esc(p.areaM2)} m² × ${esc(idr(p.ratePerM2))}/m²</small></span>
    <span class="up-price">${esc(idr(p.priceIdr))}</span>
  </label>`).join("");
  const warn = (l.warnings || []).map((w) => `<li>${esc(w)}</li>`).join("");
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(l.projectName || "SELM Project")} — Landing page</title>
<style>
:root { --bg:#0d1117; --panel:#161b22; --ink:#e6edf3; --muted:#8b949e; --line:#30363d; --accent:#d29922; --ok:#3fb950; }
* { box-sizing:border-box; }
body { margin:0; background:var(--bg); color:var(--ink); font-family:ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
header.hero { padding:34px 24px 26px; border-bottom:1px solid var(--line); background:linear-gradient(180deg,#161b22,#0d1117); }
.wrap { max-width:1060px; margin:0 auto; }
h1 { margin:0 0 6px; font-size:30px; letter-spacing:-.01em; }
.hero .sub { color:var(--muted); font-size:13px; }
.hero .cta { display:flex; flex-wrap:wrap; gap:10px; margin-top:18px; }
.btn { display:inline-block; border:1px solid var(--line); border-radius:7px; padding:9px 14px; color:var(--ink); text-decoration:none; font-size:13px; background:#21262d; cursor:pointer; }
.btn.primary { background:var(--accent); color:#0d1117; border-color:var(--accent); font-weight:700; }
main { max-width:1060px; margin:0 auto; padding:20px 24px 12px; }
section { background:var(--panel); border:1px solid var(--line); border-radius:10px; padding:18px 20px; margin-bottom:16px; }
h2 { margin:0 0 10px; font-size:18px; }
.facts { width:100%; border-collapse:collapse; font-size:12px; margin:8px 0 4px; }
.facts th { text-align:left; color:var(--muted); font-weight:500; padding:4px 8px 4px 0; width:34%; border-bottom:1px solid var(--line); }
.facts td { padding:4px 0; border-bottom:1px solid var(--line); font-family:ui-monospace, Menlo, Consolas, monospace; }
table.types { width:100%; border-collapse:collapse; font-size:12px; margin-top:8px; }
table.types th { text-align:left; color:var(--muted); font-weight:500; padding:4px 8px 4px 0; border-bottom:1px solid var(--line); }
table.types td { padding:4px 0; border-bottom:1px solid var(--line); font-family:ui-monospace, Menlo, Consolas, monospace; }
.mats { display:grid; grid-template-columns:repeat(auto-fit, minmax(210px, 1fr)); gap:10px; }
.mat-card { display:flex; gap:10px; align-items:center; border:1px solid var(--line); border-radius:8px; padding:10px; }
.swatch { width:34px; height:34px; border-radius:6px; border:1px solid #0006; display:inline-block; flex:none; }
.muted { color:var(--muted); font-size:12px; }
.up-row { display:flex; align-items:center; gap:10px; padding:10px 0; border-bottom:1px solid var(--line); cursor:pointer; }
.up-row:last-of-type { border-bottom:0; }
.up-name { flex:1; display:flex; flex-direction:column; gap:2px; font-size:13px; }
.up-name small { color:var(--muted); font-size:11px; }
.up-price { font-family:ui-monospace, Menlo, Consolas, monospace; font-size:13px; }
.total-box { display:flex; flex-wrap:wrap; gap:18px; margin-top:14px; padding-top:12px; border-top:1px solid var(--line); font-size:13px; }
.total-box b { font-family:ui-monospace, Menlo, Consolas, monospace; font-size:16px; color:var(--accent); }
footer { max-width:1060px; margin:0 auto; padding:8px 24px 30px; color:var(--muted); font-size:11px; line-height:1.55; }
footer ul { margin:6px 0 0 18px; padding:0; }
@media print {
  body { background:#fff; color:#000; }
  header.hero { background:#fff; border-bottom:1px solid #999; }
  section { background:#fff; border:1px solid #999; break-inside:avoid; }
  .btn, .hero .cta { display:none; }
  .facts th, .facts td, table.types th, table.types td, .up-row { border-bottom:1px solid #ccc; color:#000; }
  .total-box b { color:#000; }
}
</style>
</head>
<body>
<header class="hero">
  <div class="wrap">
    <h1>${esc(l.projectName || "SELM Project")}</h1>
    <div class="sub">Landing page properti · ${esc(building.elements ?? 0)} elemen · ${esc(unit.floorAreaM2 ?? 0)} m² lantai · ${esc(materials.length)} material terpakai · hash ${esc(l.hash || "")}</div>
    <div class="cta">
      <a class="btn primary" href="#viewer">Step inside</a>
      <a class="btn" href="#upgrades">Paket upgrade</a>
      <button class="btn" id="btn-print" type="button">Print</button>
    </div>
  </div>
</header>
<main>
  <section id="building">
    <h2>Bangunan</h2>
    ${factsTable({ elements: building.elements, solids: building.solids, materialsUsed: building.materialsUsed })}
    <table class="types"><thead><tr><th>Tipe</th><th>Jumlah</th><th>Biaya model</th></tr></thead><tbody>${typeRows || `<tr><td colspan="3" class="muted">—</td></tr>`}</tbody></table>
  </section>
  <section id="unit">
    <h2>Unit</h2>
    ${factsTable({ floorAreaM2: unit.floorAreaM2, wallAreaNetM2: unit.wallAreaNetM2, wallAreaGrossM2: unit.wallAreaGrossM2, roofAreaM2: unit.roofAreaM2 })}
  </section>
  <section id="materials">
    <h2>Material terpakai <span class="muted">(${esc(materials.length)})</span></h2>
    <div class="mats">${materialCards}</div>
  </section>
  <section id="upgrades">
    <h2>Paket upgrade</h2>
    <p class="muted">Harga indikatif = ratePerM2 × luas paket. Bukan penawaran/kontrak; tanpa PPN; tanpa checkout.</p>
    ${upgradeRows || `<p class="muted">Tidak ada paket upgrade.</p>`}
    <div class="total-box">
      <span>Base model: <b id="landing-base">${esc(idr(u.baseTotalIdr))}</b></span>
      <span>Upgrade terpilih: <b id="landing-upgrades">${esc(idr(u.upgradesTotalIdr))}</b></span>
      <span>Total indikatif: <b id="landing-total">${esc(idr(u.quotedTotalIdr))}</b></span>
    </div>
  </section>
  <section id="viewer">
    <h2>Step inside</h2>
    ${factsTable({ elements: building.elements, anchor: "#viewer", mode: "orbit-3D" })}
    <p class="muted">Step inside = anchor ke viewer 3D orbit, bukan walkthrough first-person. Memilih paket upgrade di atas mengubah material design lewat applyMaterial sehingga biaya model ikut berubah.</p>
  </section>
</main>
<footer>
  <strong>Catatan jujur:</strong> harga upgrade indikatif (ratePerM2 × luas) tanpa PPN/eskalasi, bukan penawaran; tanpa checkout/pembayaran; tanpa URL eksternal/CDN/gambar eksternal; "Step inside" = anchor ke viewer 3D orbit, bukan first-person.
  <ul>${warn}</ul>
</footer>
<script>
(function () {
  var base = ${JSON.stringify(Number(u.baseTotalIdr) || 0)};
  function fmt(n) {
    var s = String(Math.round(n));
    return 'Rp ' + s.replace(/\\B(?=(\\d{3})+(?!\\d))/g, '.');
  }
  function recalc() {
    var total = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.upgrade-check'), function (cb) {
      if (cb.checked) total += Number(cb.getAttribute('data-price')) || 0;
    });
    var up = document.getElementById('landing-upgrades');
    var all = document.getElementById('landing-total');
    if (up) up.textContent = fmt(total);
    if (all) all.textContent = fmt(base + total);
  }
  Array.prototype.forEach.call(document.querySelectorAll('.upgrade-check'), function (cb) {
    cb.addEventListener('change', recalc);
  });
  var printBtn = document.getElementById('btn-print');
  if (printBtn) printBtn.addEventListener('click', function () { window.print(); });
  recalc();
})();
</script>
</body>
</html>
`;
}
