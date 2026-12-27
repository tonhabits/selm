import { defaultHouseRooms } from "../core/geometry.js";

function parseDims(t) {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:x|×|kali)\s*(\d+(?:[.,]\d+)?)\s*(mm|cm|m|meter)?/);
  if (!m) return null;
  let a = parseFloat(m[1].replace(",", "."));
  let b = parseFloat(m[2].replace(",", "."));
  const unit = m[3];
  let factor = 1;
  if (unit === "m" || unit === "meter") factor = 1000;
  else if (unit === "cm") factor = 10;
  else if (!unit && a <= 50 && b <= 50) factor = 1000;
  return { w: Math.round(a * factor), d: Math.round(b * factor) };
}

function parseRoadWidth(t) {
  const m = t.match(/jalan[^.,;]*?(\d+(?:[.,]\d+)?)\s*(m|meter|mm|cm)?/);
  if (!m) return 6000;
  let v = parseFloat(m[1].replace(",", "."));
  const unit = m[2];
  if (unit === "m" || unit === "meter") v *= 1000;
  else if (unit === "cm") v *= 10;
  else if (!unit && v <= 50) v *= 1000;
  return Math.round(v);
}

export function planFromText(text, runtime) {
  const raw = String(text || "").trim();
  const t = raw.toLowerCase();
  const dims = parseDims(t) || { w: 10000, d: 8000 };
  const bedroomsMatch = t.match(/(\d+)\s*(?:kamar(?:\s*tidur)?|bedroom|br)\b/);
  const bathMatch = t.match(/(\d+)\s*(?:kamar\s*mandi|bathroom|wc)\b/);
  const house = /\b(rumah|house|bangunan|building|kantor|office|kafe|cafe|villa|ruko|kos|studio|galeri|gallery)\b/.test(t) || Boolean(parseDims(t));
  const bedrooms = bedroomsMatch ? parseInt(bedroomsMatch[1], 10) : 2;
  const bathrooms = bathMatch ? parseInt(bathMatch[1], 10) : 1;
  const road = /\b(jalan|road)\b/.test(t);
  const roadWidth = parseRoadWidth(t);
  const roofMention = /\b(atap|roof)\b/.test(t);
  const noRoof = /\b(tanpa atap|no roof)\b/.test(t);
  const roofType = /\b(hip|limas)\b/.test(t) ? "hip" : (/\b(flat|datar)\b/.test(t) ? "flat" : "gable");
  const roof = house && !noRoof;
  const sunlight = /\b(matahari|sunlight|solar|cahaya|bayangan|shading)\b/.test(t);
  const stair = /\b(tangga|stair)\b/.test(t);
  const column = /\b(kolom|column)\b/.test(t);
  const beam = /\b(balok|beam)\b/.test(t);
  const furniture = /\b(furnitur|furniture|meja|sofa|kursi|tempat tidur|perabot|interior)\b/.test(t);
  const render = /\b(render|visual|presentasi|gambar teknis)\b/.test(t);
  const concept = /\b(konsep|concept|style|gaya|palet|palette|variasi)\b/.test(t);
  const animate = /\b(animasi|animation|video|walkthrough|tur|orbit)\b/.test(t);
  const isImport = /\b(import|impor)\b/.test(t);
  const autocad = /\b(autocad|cad)\b/.test(t);
  const sketchup = /\b(sketchup|skp|kirim ke su|sync su|ke sketchup)\b/.test(t);
  const verify = /\b(verifikasi|verify|cek|check|validasi)\b/.test(t);
  const nano = /\b(nano|neural|aiflow|generate dsl|model lokal)\b/.test(t);
  const cleanup = /\b(cleanup|bersihkan|purge)\b/.test(t);
  const makefaces = /\b(makeface|make face|buat bidang|face)\b/.test(t);
  const select = /\b(select|pilih|selection)\b/.test(t);
  const reset = /\b(reset|mulai ulang|kosongkan)\b/.test(t);
  const takeoff = /\b(takeoff|rab|volume|material|bahan|biaya|cost|estimasi|estimate|anggaran)\b/.test(t);
  const gantt = /\b(gantt|jadwal|schedule|timeline|4d)\b/.test(t);
  const cashflow = /\b(cashflow|cash flow|arus kas|5d|kurva s|s-curve)\b/.test(t);
  const version = /\b(version|versi|snapshot|riwayat|history)\b/.test(t);
  const diff = /\b(diff|bandingkan|compare|perubahan)\b/.test(t);
  const recovery = /\b(recovery|headless|accoreconsole|autolisp|lisp)\b/.test(t);
  const exportDwg = /\bdwg\b/.test(t) && !isImport;
  const exportSkp = /\bskp\b/.test(t) && !isImport;
  const exportGlb = /\b(glb|gltf)\b/.test(t) && !isImport;
  const exportObj = /\b(obj|wavefront)\b/.test(t) && !isImport;
  const exportStl = /\b(stl|cetak 3d|3d print)\b/.test(t) && !isImport;
  const exportIfc = /\b(ifc|bim)\b/.test(t) && !isImport;
  const exportDae = /\b(dae|collada)\b/.test(t) && !isImport;
  const exportPng = /\b(png|screenshot)\b/.test(t) && !isImport;
  const anyFormat = exportDwg || exportSkp || exportGlb || exportObj || exportStl || exportIfc || exportDae || exportPng;
  const exportDxf = !isImport && (/\bdxf\b/.test(t) || (/\b(export|ekspor)\b/.test(t) && !anyFormat && !takeoff && !gantt && !cashflow && !walkthrough && !syncAll && !recovery));
  const syncAll = /\b(sync all|sync semua|sinkron|sinkronisasi)\b/.test(t);
  const walkthrough = /\b(walkthrough|first person|orang pertama|tur 3d)\b/.test(t);
  const presetMatch = t.match(/\bpreset\s+([a-z]+)\b/);
  const importMatch = raw.match(/([A-Za-z]:\\[^\s]+|\/[\w./-]+|[\w.-]+\.(?:dwg|dxf|skp|json))\b/i);

  const tasks = [];
  let seq = 0;
  const push = (tool, args = {}, dependsOn = [], label = null) => {
    const id = `t${++seq}`;
    tasks.push({ id, tool, args, dependsOn, label: label || tool });
    return id;
  };

  const intent = {
    house, dims, bedrooms, bathrooms, road, roadWidth, roof, roofType, roofMention,
    sunlight, stair, column, beam, furniture, render, concept, animate,
    exportDxf, autocad, sketchup, verify, nano, cleanup, makefaces, select, reset,
    takeoff, gantt, cashflow, version, diff, recovery, exportDwg, exportSkp, exportGlb, exportObj,
    exportStl, exportIfc, exportDae, exportPng, syncAll, walkthrough, preset: presetMatch ? presetMatch[1] : null,
  };

  if (!raw) {
    push("selm.design.verify", {}, [], "Verify design");
    return { intent, tasks, notes: ["Empty request: verifying current design."] };
  }

  if (reset) push("selm.design.reset", {}, [], "Reset project");

  if (nano) {
    const nanoTask = push("selm.aiflow.generate", { lines: 8, seed: 7 }, reset ? ["t1"] : [], "SELM-Nano generate DSL");
    const v = push("selm.design.verify", {}, [nanoTask], "Verify nano design");
    if (render) push("selm.render.svg", { view: "plan" }, [v], "Render plan");
    if (exportDxf) push("selm.export.dxf", {}, [v], "Export DXF");
    if (sketchup) push("selm.sketchup.sync", { clear: true }, [v], "Sync to SketchUp");
    return { intent, tasks, notes: ["AIFlow: grammar-constrained SELM-Nano DSL generation."] };
  }

  if (presetMatch) {
    const p = push("selm.parametric.preset", { name: presetMatch[1] }, reset ? ["t1"] : [], `Preset ${presetMatch[1]}`);
    const v = push("selm.design.verify", {}, [p], "Verify preset design");
    if (takeoff) push("selm.takeoff", {}, [v], "Quantity takeoff");
    if (gantt) push("selm.gantt", { svg: true }, [v], "4D Gantt");
    if (cashflow) push("selm.cashflow", { svg: true }, [v], "5D cashflow");
    if (exportDwg) push("selm.export.dwg", {}, [v], "Export DWG");
    if (exportSkp) push("selm.export.skp", {}, [v], "Export SKP");
    if (render) push("selm.render.svg", { view: "plan" }, [v], "Render plan");
    return { intent, tasks, notes: [`Parametric preset: ${presetMatch[1]}.`] };
  }

  if (house) {
    const layout = defaultHouseRooms({ w: dims.w, d: dims.d, bedrooms, bathrooms });
    const cols = column ? [{ x: 0, y: 0, w: 300, d: 300, height: 2800 }, { x: dims.w, y: 0, w: 300, d: 300, height: 2800 }, { x: 0, y: dims.d, w: 300, d: 300, height: 2800 }, { x: dims.w, y: dims.d, w: 300, d: 300, height: 2800 }] : [];
    const beams = beam ? [{ start: [0, 0], end: [dims.w, 0], width: 200, depth: 300, z: 2500 }, { start: [0, dims.d], end: [dims.w, dims.d], width: 200, depth: 300, z: 2500 }] : [];
    const houseTask = push("selm.house.layout", {
      name: runtime.project.name, w: dims.w, d: dims.d, bedrooms, bathrooms,
      wallThickness: 150, wallHeight: 2800, columns: cols, beams,
    }, reset ? ["t1"] : [], `House layout ${dims.w / 1000}×${dims.d / 1000} m (${bedrooms} BR)`);
    const deps = [houseTask];
    if (roof) {
      const roofTask = push("selm.roof.add", { type: roofType, x: 0, y: 0, w: dims.w, d: dims.d, pitch: 30, overhang: 300 }, [houseTask], `${roofType} roof`);
      deps.push(roofTask);
    }
    if (road) {
      const roadTask = push("selm.road.add", { x1: 0, y1: -3000, x2: dims.w, y2: -3000, width: roadWidth, thickness: 150 }, reset ? ["t1"] : [], `Road ${roadWidth / 1000} m`);
      deps.push(roadTask);
    }
    if (stair) {
      const stairTask = push("selm.stair.add", { x: 500, y: 500, width: 1000, run: 3000, rise: 2800, steps: 15, direction: "y" }, reset ? ["t1"] : [], "Stair");
      deps.push(stairTask);
    }
    if (furniture) {
      const living = layout.rooms.find((r) => r.name === "living") || layout.rooms[0];
      const bed = layout.rooms.find((r) => r.name.startsWith("bedroom")) || layout.rooms[0];
      const kitchen = layout.rooms.find((r) => r.name === "kitchen") || layout.rooms[0];
      const f1 = push("selm.asset.add", { type: "sofa", x: Math.round(living.x + living.w / 2), y: Math.round(living.y + living.h / 2), rot: 0 }, reset ? ["t1"] : [], "Sofa");
      const f2 = push("selm.asset.add", { type: "table", x: Math.round(kitchen.x + kitchen.w / 2), y: Math.round(kitchen.y + kitchen.h / 2), rot: 0 }, reset ? ["t1"] : [], "Dining table");
      const f3 = push("selm.asset.add", { type: "bed", x: Math.round(bed.x + bed.w / 2), y: Math.round(bed.y + bed.h / 2), rot: 0 }, reset ? ["t1"] : [], "Bed");
      const f4 = push("selm.asset.add", { type: "tree", x: Math.round(dims.w + 1500), y: Math.round(dims.d / 2), rot: 0 }, reset ? ["t1"] : [], "Tree");
      deps.push(f1, f2, f3, f4);
    }
    if (sunlight) {
      const sunTask = push("selm.sunlight.analyze", { date: "2026-06-21", lat: -6.2, lon: 106.8, tz: 7, step: 1000 }, deps.slice(), "Sunlight analysis");
      deps.push(sunTask);
    }
    const verifyTask = push("selm.design.verify", {}, deps.slice(), "Verify design");
    if (render) push("selm.render.svg", { view: "plan" }, [verifyTask], "Render plan SVG");
    if (concept) push("selm.concept.generate", { count: 3 }, [verifyTask], "Concept variants");
    if (animate) push("selm.animate.generate", { duration: 8, fps: 24 }, [verifyTask], "Camera animation");
    if (exportDxf) {
      if (autocad) push("selm.autocad.export_dxf", {}, [verifyTask], "Export DXF for AutoCAD");
      else push("selm.export.dxf", {}, [verifyTask], "Export DXF");
    }
    if (exportDwg) push("selm.export.dwg", {}, [verifyTask], "Export DWG");
    if (exportSkp) push("selm.export.skp", {}, [verifyTask], "Export SKP");
    if (exportGlb) push("selm.export.glb", {}, [verifyTask], "Export GLB");
    if (exportObj) push("selm.export.obj", {}, [verifyTask], "Export OBJ");
    if (exportStl) push("selm.export.stl", {}, [verifyTask], "Export STL");
    if (exportIfc) push("selm.export.ifc", {}, [verifyTask], "Export IFC");
    if (exportDae) push("selm.export.dae", {}, [verifyTask], "Export DAE");
    if (exportPng) push("selm.export.png", {}, [verifyTask], "Export PNG");
    if (takeoff) push("selm.takeoff", {}, [verifyTask], "Quantity takeoff");
    if (gantt) push("selm.gantt", { svg: true }, [verifyTask], "4D Gantt");
    if (cashflow) push("selm.cashflow", { svg: true }, [verifyTask], "5D cashflow");
    if (version) push("selm.version.snapshot", { label: raw.slice(0, 60) }, [verifyTask], "Version snapshot");
    if (diff) push("selm.diff", {}, [verifyTask], "Design diff");
    if (walkthrough) push("selm.export.animation_html", {}, [verifyTask], "Walkthrough animation HTML");
    if (recovery) push("selm.recovery.verify", {}, [verifyTask], "Recovery verification");
    if (syncAll) push("selm.sync.all", {}, [verifyTask], "Sync all");
    if (sketchup && !exportSkp) push("selm.sketchup.sync", { clear: true }, [verifyTask], "Sync to SketchUp");
    return { intent, tasks, notes: [`Deterministic plan: ${tasks.length} tasks, parallel where independent.`] };
  }

  const baseDeps = reset ? ["t1"] : [];
  const genDeps = [];
  if (road) genDeps.push(push("selm.road.add", { width: roadWidth }, baseDeps, `Road ${roadWidth / 1000} m`));
  if (stair) genDeps.push(push("selm.stair.add", { x: 500, y: 500 }, baseDeps, "Stair"));
  if (sunlight) genDeps.push(push("selm.sunlight.analyze", {}, baseDeps, "Sunlight analysis"));
  if (furniture) genDeps.push(push("selm.asset.add", { type: "table", x: 3000, y: 2000 }, baseDeps, "Table"));
  if (cleanup) genDeps.push(push("selm.cleanup.run", {}, baseDeps, "CleanUp"));
  if (makefaces) genDeps.push(push("selm.makefaces.run", {}, baseDeps, "MakeFace"));
  if (select) genDeps.push(push("selm.select.query", { type: "wall" }, baseDeps, "Selection query"));
  const verifyTask = (verify || genDeps.length || render || exportDxf || sketchup || concept || animate)
    ? push("selm.design.verify", {}, genDeps.length ? genDeps.slice() : baseDeps, "Verify design")
    : null;
  const postDeps = verifyTask ? [verifyTask] : baseDeps;
  if (render) push("selm.render.svg", { view: "plan" }, postDeps, "Render plan SVG");
  if (concept) push("selm.concept.generate", { count: 3 }, postDeps, "Concept variants");
  if (animate) push("selm.animate.generate", { duration: 8, fps: 24 }, postDeps, "Camera animation");
  if (exportDxf) {
    if (autocad) push("selm.autocad.export_dxf", {}, postDeps, "Export DXF for AutoCAD");
    else push("selm.export.dxf", {}, postDeps, "Export DXF");
  }
  if (exportDwg) push("selm.export.dwg", {}, postDeps, "Export DWG");
  if (exportSkp) push("selm.export.skp", {}, postDeps, "Export SKP");
  if (exportGlb) push("selm.export.glb", {}, postDeps, "Export GLB");
  if (exportObj) push("selm.export.obj", {}, postDeps, "Export OBJ");
  if (exportStl) push("selm.export.stl", {}, postDeps, "Export STL");
  if (exportIfc) push("selm.export.ifc", {}, postDeps, "Export IFC");
  if (exportDae) push("selm.export.dae", {}, postDeps, "Export DAE");
  if (exportPng) push("selm.export.png", {}, postDeps, "Export PNG");
  if (takeoff) push("selm.takeoff", {}, postDeps, "Quantity takeoff");
  if (gantt) push("selm.gantt", { svg: true }, postDeps, "4D Gantt");
  if (cashflow) push("selm.cashflow", { svg: true }, postDeps, "5D cashflow");
  if (version) push("selm.version.snapshot", { label: raw.slice(0, 60) }, postDeps, "Version snapshot");
  if (diff) push("selm.diff", {}, postDeps, "Design diff");
  if (walkthrough) push("selm.export.animation_html", {}, postDeps, "Walkthrough animation HTML");
  if (recovery) push("selm.recovery.verify", {}, postDeps, "Recovery verification");
  if (syncAll) push("selm.sync.all", {}, postDeps, "Sync all");
  if (importMatch) {
    const ext = importMatch[1].split(".").pop().toLowerCase();
    push("selm.import.format", { format: ext, path: importMatch[1] }, postDeps, `Import ${ext.toUpperCase()}`);
  }
  if (sketchup && !exportSkp) push("selm.sketchup.sync", { clear: true }, postDeps, "Sync to SketchUp");
  if (!tasks.length) push("selm.design.verify", {}, [], "Verify design");
  return { intent, tasks, notes: ["Deterministic plan from intent keywords."] };
}
