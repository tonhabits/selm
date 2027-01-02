import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn, execFileSync } from "node:child_process";

import { AcadSession } from "../src/recovery/autocad/commands.js";
import { evalLisp, createLispEnv } from "../src/recovery/autocad/lisp.js";
import { execCom } from "../src/recovery/autocad/com.js";
import { runAccoreConsole } from "../src/recovery/autocad/accoreconsole.js";
import { readDwg, readDxf, writeDwg, writeDwgBuffer, writeDxf, validateDwgWithLibreDwg, docInfo, newCadDocument } from "../src/recovery/autocad/dwg.js";
import { startAutocadBridge, autocadBridgeExec, autocadBridgeStatus } from "../src/recovery/autocad/bridge.js";
import { createModel, Model, Group, Face, Point3d, Color } from "../src/recovery/sketchup/model.js";
import { modelToSkpBytes, skpBytesToModel, writeSkpFile, readSkpFile, skpInfo } from "../src/recovery/sketchup/skp.js";
import { exportModelFile, importModelFile, mergeModel } from "../src/recovery/sketchup/exporters.js";
import { renderModelToPng, renderModelToSvg } from "../src/recovery/sketchup/render.js";
import { startSketchupBridge, sketchupBridgeExec, sketchupBridgeStatus } from "../src/recovery/sketchup/bridge.js";
import { recoveryStatus, startRecoveryBridges, stopRecoveryBridges, verifyRecovery, rubyAvailable } from "../src/recovery/index.js";
import { buildParametricDesign, PARAM_PRESETS, DEFAULT_PARAMS } from "../src/core/parametric.js";
import { exportDesign, importDesign, designToSkpModel, skpModelToDesign, EXPORT_FORMATS } from "../src/core/formats.js";
import { computeTakeoff, takeoffCSV } from "../src/core/takeoff.js";
import { buildGantt, cashflow, renderGanttSVG, renderCashflowSVG } from "../src/core/gantt.js";
import { snapshotDesign, diffDesigns, designHash } from "../src/core/diff.js";
import { designSummary } from "../src/core/design-graph.js";
import { buildSchedule } from "../src/core/schedule.js";
import { SelmRuntime } from "../src/agent/runtime.js";
import { planFromText } from "../src/agent/planner.js";
import { startWebServer } from "../src/web/server.js";
import { createMcpHandler } from "../src/mcp/server.js";

const tmp = async (prefix = "selm-test-") => mkdtemp(join(tmpdir(), prefix));
const demoDesign = () => buildParametricDesign({ ...DEFAULT_PARAMS, w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 }, { name: "Test House" }).design;

test("AutoCAD recovery: 30-command script + DWG/DXF round-trip + LibreDWG validation", async () => {
  const dir = await tmp();
  const s = new AcadSession();
  const script = [
    "UNITS MM", "SETVAR CLAYER A-WALL", "GETVAR CLAYER",
    "LAYER N A-DOOR C 1 A-DOOR S A-DOOR",
    "LINE 0,0 10000,0 10000,8000 0,8000 C",
    "PLINE 1000,1000 3000,1000 3000,3000 C",
    "RECTANG 4000,4000 6000,6000",
    "CIRCLE 5000,2000 500",
    "ARC C 2000,6000 800 0 180",
    "ELLIPSE 7000,6000 8000,6000 500",
    "TEXT 1000,7500 200 0 SELM TEST",
    "MTEXT 4000,7500 200 2000 Multi line text",
    "BLOCK DOOR 0,0",
    "LINE 0,0 900,0",
    "LINE 900,0 900,2100",
    "LINE 900,2100 0,2100",
    "LINE 0,2100 0,0",
    "ENDBLK",
    "INSERT DOOR 2000,0 1 0",
    "HATCH SOLID 1000,1000 3000,1000 3000,3000 1000,3000",
    "DIMLINEAR 0,0 10000,0 5000,-500",
    "COPY ALL 5000,2000 7000,2000",
    "MOVE ALL 7000,2000 7500,2500",
    "ROTATE ALL 7500,2500 45",
    "SCALE ALL 7500,2500 0.5",
    "LINE 9000,9000 9500,9500",
    "ERASE LAST",
    "EXPLODE ALL",
    "LIST ALL", "AREA 1000,1000 3000,1000 3000,3000 1000,3000", "DIST 0,0 10000,0", "ID 0,0",
    "PURGE", "AUDIT", "ZOOM E",
    `SAVEAS ${join(dir, "script.dwg")}`,
    `DXFOUT ${join(dir, "script.dxf")}`,
    `DWGOUT ${join(dir, "script2.dwg")}`,
    `DXFIN ${join(dir, "script.dxf")}`,
    `DWGIN ${join(dir, "script2.dwg")}`,
    "HELP",
  ].join("\n");
  const res = await s.runScript(script);
  assert.equal(res.ok, true, JSON.stringify(res.errors));
  assert.ok(res.executed >= 20, `executed ${res.executed}`);
  assert.ok(res.info.entities >= 10, `entities ${res.info.entities}`);
  for (const marker of ["CIRCLE:", "HATCH", "DIMLINEAR", "Audit OK", "Saved", "DXF written", "DWG written"]) {
    assert.ok(res.output.some((l) => String(l).includes(marker)), `output missing ${marker}`);
  }
  const dwg = await readDwg(join(dir, "script.dwg"));
  assert.ok(docInfo(dwg.doc).entities >= 10);
  const dxf = await readDxf(join(dir, "script.dxf"));
  assert.ok(docInfo(dxf.doc).entities >= 10);
  const v = await validateDwgWithLibreDwg(await readFile(join(dir, "script.dwg")));
  assert.equal(v.ok, true, JSON.stringify(v));
  assert.ok(v.entityCount > 0);
});

test("AutoLISP: defun, while, command, entmake, entget, ssget", async () => {
  const s = new AcadSession();
  const code = `
(defun c:grid (/ i)
  (setq i 0)
  (while (< i 5)
    (command "_.LINE" (list (* i 1000) 0) (list (* i 1000) 4000) "")
    (setq i (+ i 1))
  )
  (princ "grid done")
)
(c:grid)
(entmake (list '(0 . "LINE") '(8 . "LISP") '(10 0.0 0.0 0.0) '(11 4000.0 0.0 0.0)))
(setq e (entlast))
(setq d (entget e))
(princ (cdr (assoc 8 d)))
(princ (sslength (ssget "X")))
`;
  const out = evalLisp(s.lisp, `(progn ${code})`);
  const n = docInfo(s.doc).entities;
  assert.ok(n >= 6, `entities ${n}`);
  assert.ok(s.output.some((l) => String(l).includes("grid done")));
  assert.ok(s.output.some((l) => String(l).includes("LISP")));
});

test("AutoCAD COM API + accoreconsole shim", async () => {
  const dir = await tmp();
  const s = new AcadSession();
  const r1 = await execCom(s, "create_polyline", { points: [[0, 0], [10000, 0], [10000, 8000], [0, 8000]], closed: true, layer: "A-WALL" });
  assert.equal(r1.ok, true);
  assert.equal((await execCom(s, "create_circle", { center: [5000, 4000], radius: 1000 })).ok, true);
  assert.equal((await execCom(s, "create_text", { point: [1000, 1000], text: "COM" })).ok, true);
  assert.equal((await execCom(s, "create_block", { name: "B1", entities: [{ type: "line", start: [0, 0], end: [500, 0] }] })).ok, true);
  assert.equal((await execCom(s, "insert_block", { name: "B1", point: [2000, 2000] })).ok, true);
  assert.equal((await execCom(s, "create_hatch", { points: [[0, 0], [1000, 0], [1000, 1000]] })).ok, true);
  assert.equal((await execCom(s, "create_dimension", { p1: [0, 0], p2: [10000, 0], textPoint: [5000, -500] })).ok, true);
  const dwg = await execCom(s, "export_dwg", { path: join(dir, "com.dwg") });
  assert.equal(dwg.ok, true);
  assert.ok(dwg.bytes > 1000);
  const png = await execCom(s, "export_png", { path: join(dir, "com.png"), width: 800, height: 600 });
  assert.equal(png.ok, true);
  assert.ok(png.bytes > 1000);
  const st = await execCom(s, "status");
  assert.equal(st.mode, "headless-recovery");
  const acc = await runAccoreConsole({
    dwg: join(dir, "com.dwg"),
    scriptText: "CIRCLE 5000,4000 250\nLINE 0,0 1000,1000\nAUDIT",
    out: join(dir, "accore.dwg"),
  });
  assert.equal(acc.ok, true, acc.stderr);
  assert.ok(acc.saved.bytes > 1000);
  assert.ok(acc.info.entities >= 2);
});

test("AutoCAD recovery bridge HTTP: polyline, circle, DWG, PNG", async () => {
  const dir = await tmp();
  const b = await startAutocadBridge({ port: 0 });
  try {
    const st = await autocadBridgeStatus(b.url);
    assert.equal(st.online, true);
    assert.equal((await autocadBridgeExec("create_polyline", { points: [[0, 0], [10000, 0], [10000, 8000], [0, 8000]], closed: true, layer: "A-WALL" }, b.url)).ok, true);
    assert.equal((await autocadBridgeExec("create_circle", { center: [5000, 4000], radius: 1000 }, b.url)).ok, true);
    const dwg = await autocadBridgeExec("export_dwg", { path: join(dir, "bridge.dwg") }, b.url);
    assert.equal(dwg.ok, true);
    assert.ok(dwg.bytes > 1000);
    const png = await autocadBridgeExec("export_png", { path: join(dir, "bridge.png"), width: 800, height: 600 }, b.url);
    assert.equal(png.ok, true);
    assert.ok(png.bytes > 1000);
    const audit = await autocadBridgeExec("audit", {}, b.url);
    assert.equal(audit.ok, true);
  } finally {
    await b.close();
  }
});

test("SketchUp recovery model + SKP VFF round-trip + exporters", async () => {
  const dir = await tmp();
  const model = createModel({ name: "SKP Test" });
  model.layers.add("A-WALL");
  const mat = model.materials.add("brick");
  mat.color = new Color("#b5651d");
  const g = model.entities.add_group();
  g.name = "Wall 1";
  g.layer = model.layers.get("A-WALL");
  const face = g.entities.add_face([new Point3d(0, 0, 0), new Point3d(10, 0, 0), new Point3d(10, 0, 3), new Point3d(0, 0, 3)]);
  face.material = mat;
  face.set_attribute("selm", "solid", "0");
  g.set_attribute("selm", "id", "el_1");
  g.set_attribute("selm", "type", "wall");
  g.set_attribute("selm", "params", JSON.stringify({ height: 3000 }));
  model.entities.add_text("Label", new Point3d(1, 1, 1));
  model.active_view.camera = model.active_view.camera;
  model.shadow_info.set("DisplayShadows", true);
  model.pages.add("Overview");

  const bytes = modelToSkpBytes(model);
  const info = skpInfo(bytes);
  assert.equal(info.valid, true, JSON.stringify(info));
  assert.ok(bytes.length > 500);
  const back = skpBytesToModel(bytes);
  assert.equal(back.entities.grep(Group).length, 1);
  assert.equal(back.entities.grep(Group)[0].get_attribute("selm", "id"), "el_1");
  assert.equal(back.entities.grep(Group)[0].entities.grep(Face).length, 1);
  assert.equal(back.entities.grep(Group)[0].entities.grep(Face)[0].get_attribute("selm", "solid"), "0");
  assert.equal(back.layers.get("A-WALL") !== undefined, true);

  const skpPath = join(dir, "model.skp");
  const saved = await writeSkpFile(model, skpPath);
  assert.ok(saved.bytes > 500);
  const loaded = await readSkpFile(skpPath);
  assert.equal(loaded.entities.grep(Group).length, 1);

  for (const ext of ["glb", "obj", "stl", "ifc", "dae", "dxf", "dwg", "json", "svg", "png"]) {
    const out = join(dir, `model.${ext}`);
    const res = await exportModelFile(model, out, ext, { width: 800, height: 600 });
    assert.equal(res.ok, true, `${ext}: ${JSON.stringify(res)}`);
    assert.ok(res.bytes > 50, `${ext} bytes ${res.bytes}`);
  }
  const glb = await readFile(join(dir, "model.glb"));
  assert.equal(glb.subarray(0, 4).toString(), "glTF");
  const ifc = await readFile(join(dir, "model.ifc"), "utf8");
  assert.ok(ifc.includes("ISO-10303-21"));
  const png = await readFile(join(dir, "model.png"));
  assert.equal(png.subarray(1, 4).toString(), "PNG");
  const svg = renderModelToSvg(model, { width: 800, height: 600 });
  assert.ok(svg.includes("<svg"));
});

test("SketchUp recovery bridge HTTP: load_model, scene, save, screenshot, GLB", async () => {
  const dir = await tmp();
  const design = demoDesign();
  const model = designToSkpModel(design, { name: "Bridge Test" });
  const b = await startSketchupBridge({ port: 0 });
  try {
    const st = await sketchupBridgeStatus(b.url);
    assert.equal(st.online, true);
    const load = await sketchupBridgeExec("load_model", { model: model.toJSON() }, b.url);
    assert.equal(load.ok, true);
    assert.equal(load.entities, design.elements.length);
    assert.equal(load.groups, design.elements.filter((e) => e.type !== "label").length);
    const scene = await sketchupBridgeExec("get_scene", {}, b.url);
    assert.ok(scene.model.entities.length > 0);
    const back = skpModelToDesign(Model.fromJSON(scene.model), { name: "Bridge Test" });
    assert.equal(designSummary(back).elements, designSummary(design).elements);
    assert.equal(designSummary(back).solids, designSummary(design).solids);
    const save = await sketchupBridgeExec("save", { path: join(dir, "bridge.skp") }, b.url);
    assert.equal(save.ok, true);
    assert.equal(save.integrity, true);
    const shot = await sketchupBridgeExec("screenshot", { path: join(dir, "bridge.png"), width: 800, height: 600 }, b.url);
    assert.equal(shot.ok, true);
    assert.ok(shot.bytes > 1000);
    const glb = await sketchupBridgeExec("export_glb", { path: join(dir, "bridge.glb") }, b.url);
    assert.equal(glb.ok, true);
    assert.ok(glb.bytes > 1000);
  } finally {
    await b.close();
  }
});

test("Ruby runtime loads the real SELM SketchUp extension", { skip: !rubyAvailable().available }, async () => {
  const dir = await tmp();
  const port = 4597;
  const child = spawn("ruby", [join(process.cwd(), "src/recovery/sketchup/ruby-runtime/run.rb"), "--port", String(port)], { stdio: "ignore" });
  const url = `http://127.0.0.1:${port}`;
  const post = async (action, params = {}) => {
    const res = await fetch(`${url}/exec`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action, params }) });
    return res.json();
  };
  try {
    let online = false;
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 250));
      try { const r = await fetch(`${url}/status`); if (r.ok) { online = true; break; } } catch { /* retry */ }
    }
    assert.equal(online, true, "ruby bridge did not start");
    const status = await (await fetch(`${url}/status`)).json();
    assert.ok(status.ok);
    const demo = await post("create_demo_house", {});
    assert.equal(demo.ok, true, JSON.stringify(demo));
    const inspect = await post("inspect", {});
    assert.ok(inspect.entities > 0);
    const save = await post("save", { path: join(dir, "ruby.skp") });
    assert.equal(save.ok, true);
    assert.ok((await stat(join(dir, "ruby.skp"))).size > 100);
    const png = await post("screenshot", { path: join(dir, "ruby.png"), width: 800, height: 600 });
    assert.equal(png.ok, true);
    assert.ok((await stat(join(dir, "ruby.png"))).size > 1000);
    const dxf = await post("export_dxf", { path: join(dir, "ruby.dxf") });
    assert.equal(dxf.ok, true);
    const info = skpInfo(await readFile(join(dir, "ruby.skp")));
    assert.equal(info.valid, true);
  } finally {
    child.kill();
  }
});

test("formats: DXF, DWG, SKP round-trip exact (elements, solids, params)", async () => {
  const design = demoDesign();
  const base = designSummary(design);
  for (const fmt of ["dxf", "dwg", "skp"]) {
    const out = await exportDesign(design, fmt);
    assert.ok(out.bytes > 1000, fmt);
    const back = importDesign(out.data, fmt, { name: design.name });
    const s = designSummary(back);
    assert.equal(s.elements, base.elements, `${fmt} elements`);
    assert.equal(s.solids, base.solids, `${fmt} solids`);
    assert.equal(s.floorAreaM2, base.floorAreaM2, `${fmt} floorArea`);
    assert.equal(s.wallLengthM, base.wallLengthM, `${fmt} wallLength`);
    const w0 = design.elements.find((e) => e.type === "wall");
    const w1 = back.elements.find((e) => e.type === "wall");
    assert.deepEqual(w1.params, w0.params, `${fmt} wall params`);
    assert.equal(w1.id, w0.id, `${fmt} wall id`);
  }
  const dwg = await exportDesign(design, "dwg");
  assert.equal(Buffer.from(dwg.data).subarray(0, 6).toString(), "AC1032");
  const v = await validateDwgWithLibreDwg(dwg.data);
  assert.equal(v.ok, true);
  const skp = await exportDesign(design, "skp");
  assert.equal(skpInfo(skp.data).valid, true);
});

test("DWG import: bulged polyline tessellation is adaptive (no 256x point explosion)", async () => {
  const acad = await import("@node-projects/acad-ts");
  const { LwPolyline, LwPolylineVertex, XY } = acad;
  const doc = newCadDocument({ version: "AC1032" });
  const verts = [];
  for (let i = 0; i < 60; i++) {
    const v = new LwPolylineVertex(new XY(i * 0.5, Math.sin(i) * 0.5));
    v.bulge = 0.52;
    verts.push(v);
  }
  const pl = new LwPolyline(verts);
  pl.isClosed = true;
  doc.modelSpace.entities.add(pl);
  const bytes = writeDwgBuffer(doc);
  const back = importDesign(bytes, "dwg");
  const poly = back.elements.find((e) => e.type === "polyline");
  assert.ok(poly, "polyline imported");
  assert.ok(poly.params.points.length >= 60, `points ${poly.params.points.length}`);
  assert.ok(poly.params.points.length <= 120, `points ${poly.params.points.length}`);
});

test("formats: GLB, OBJ, STL, IFC, DAE, PNG, SVG, DSL, HTML, CSV, Gantt, Cashflow", async () => {
  const design = demoDesign();
  const schedule = buildSchedule(design, {});
  const checks = {
    glb: (d) => Buffer.from(d).subarray(0, 4).toString() === "glTF",
    obj: (d) => String(d).includes("v ") && String(d).includes("f "),
    stl: (d) => String(d).startsWith("solid "),
    ifc: (d) => String(d).includes("ISO-10303-21"),
    dae: (d) => String(d).includes("<COLLADA"),
    png: (d) => Buffer.from(d).subarray(1, 4).toString() === "PNG",
    dsl: (d) => String(d).includes("PROJECT"),
    html: (d) => String(d).includes("<!doctype html") || String(d).includes("<html"),
    "takeoff.csv": (d) => String(d).includes("concrete") || String(d).includes("Concrete"),
    "gantt.svg": (d) => String(d).includes("<svg"),
    "cashflow.svg": (d) => String(d).includes("<svg"),
    "schedule.csv": (d) => String(d).includes("startDay"),
    "schedule.json": (d) => JSON.parse(String(d)).elements.length === schedule.elements.length,
  };
  for (const [fmt, check] of Object.entries(checks)) {
    const out = await exportDesign(design, fmt, { schedule, width: 800, height: 600 });
    assert.ok(out.bytes > 50, fmt);
    assert.equal(check(out.data), true, fmt);
  }
  assert.ok(EXPORT_FORMATS.includes("dwg") && EXPORT_FORMATS.includes("skp") && EXPORT_FORMATS.includes("ifc"));
});

test("takeoff: deterministic quantities for 10x8 house", () => {
  const design = demoDesign();
  const t = computeTakeoff(design);
  assert.equal(t.totals.elements, 38);
  assert.equal(t.totals.concreteM3, 17.488);
  assert.equal(t.totals.bricks, 14882);
  assert.equal(t.totals.formworkM2, 201.705);
  assert.equal(t.totals.rebarKg, 1748.8);
  assert.equal(t.totals.paintM2, 423.48);
  assert.equal(t.totals.costIDR, 569399811);
  const csv = takeoffCSV(design);
  assert.ok(csv.split("\n").length > 30);
  assert.ok(csv.includes("concrete") || csv.includes("Concrete"));
});

test("diff + version snapshots + restore", async () => {
  const rt = new SelmRuntime({ name: "Version Test", dataDir: await tmp(), demo: true });
  const v1 = rt.snapshot("base");
  assert.ok(v1.id.startsWith("snap_"));
  assert.equal(rt.listVersions().length, 1);
  const wall = rt.project.design.elements.find((e) => e.type === "wall");
  wall.material = wall.material === "brick" ? "concrete" : "brick";
  const d = rt.diffWithVersion(v1.id);
  assert.equal(d.identical, false);
  assert.ok(d.counts.changed >= 1);
  const restored = rt.restoreVersion(v1.id);
  assert.equal(restored.ok, true);
  assert.equal(rt.diffWithVersion(v1.id).identical, true);
  const snap = snapshotDesign(rt.project.design, "x");
  assert.equal(snap.hash, designHash(rt.project.design));
  const same = diffDesigns(rt.project.design, rt.project.design);
  assert.equal(same.identical, true);
});

test("gantt + cashflow: rows, critical path, S-curve total", () => {
  const design = demoDesign();
  const schedule = buildSchedule(design, {});
  const g = buildGantt(schedule);
  assert.equal(g.rows.length, schedule.elements.length);
  assert.ok(g.dependencies.length > 0);
  assert.ok(g.criticalIds.length > 0);
  assert.ok(g.activities.every((a) => a.duration >= 1));
  const cf = cashflow(schedule);
  assert.equal(cf.total, schedule.totalCost);
  assert.ok(cf.daily.length >= schedule.durationDays);
  assert.ok(cf.weekly.length > 0);
  assert.ok(renderGanttSVG(schedule, { gantt: g }).includes("<svg"));
  assert.ok(renderCashflowSVG(schedule).includes("<svg"));
});

test("runtime tools: export/import all formats, takeoff, gantt, cashflow, presets, recovery status", async () => {
  const rt = new SelmRuntime({ name: "Tools Test", dataDir: await tmp(), demo: true });
  for (const fmt of ["dwg", "skp", "glb", "obj", "stl", "ifc", "dae", "png", "dsl", "gantt.svg", "cashflow.svg", "takeoff.csv", "schedule.csv", "schedule.json", "animation.html"]) {
    const r = await rt.runTool("selm.export.format", { format: fmt });
    assert.equal(r.ok, true, fmt);
    assert.ok(r.bytes > 100, fmt);
    assert.equal(existsSync(r.path), true, fmt);
  }
  const dxf = await rt.runTool("selm.export.format", { format: "dxf" });
  const imp = await rt.runTool("selm.import.format", { format: "dxf", path: dxf.path });
  assert.equal(imp.ok, true);
  assert.equal(imp.summary.elements, 38);
  assert.equal(imp.summary.solids, 84);
  const t = await rt.runTool("selm.takeoff", {});
  assert.equal(t.totals.concreteM3, 17.488);
  const g = await rt.runTool("selm.gantt", { svg: true });
  assert.equal(g.gantt.rows.length, 38);
  assert.ok(g.svg.includes("<svg"));
  const cf = await rt.runTool("selm.cashflow", { svg: true });
  assert.equal(cf.cashflow.total, 569399811);
  const presets = await rt.runTool("selm.parametric.presets", {});
  assert.ok(Object.keys(presets.presets).includes("villa"));
  const p = await rt.runTool("selm.parametric.preset", { name: "villa" });
  assert.equal(p.ok, true);
  assert.ok(p.summary.elements > 38);
  const st = await rt.runTool("selm.recovery.status", {});
  assert.equal(st.engines.autocad.ok, true);
  assert.equal(st.engines.sketchup.ok, true);
  const v = await rt.runTool("selm.version.snapshot", { label: "t" });
  const d = await rt.runTool("selm.version.diff", { id: v.version.id });
  assert.equal(d.identical, true);
});

test("runtime sync.all + SketchUp reverse sync restores exact design", async () => {
  const rt = new SelmRuntime({ name: "Sync Test", dataDir: await tmp(), demo: true });
  try {
    const before = rt.summary().design;
    const res = await rt.runTool("selm.sync.all", {});
    assert.equal(res.ok, true);
    assert.ok(res.exports.dwg.bytes > 1000);
    assert.ok(res.exports.skp.bytes > 1000);
    assert.ok(res.exports.glb.bytes > 1000);
    const rev = await rt.runTool("selm.sketchup.reverse_sync", {});
    assert.equal(rev.ok, true);
    assert.equal(rev.summary.elements, before.elements);
    assert.equal(rev.summary.solids, before.solids);
    assert.equal(rev.summary.floorAreaM2, before.floorAreaM2);
    assert.equal(rev.summary.wallLengthM, before.wallLengthM);
    assert.equal(rev.report.ok, true);
  } finally {
    await stopRecoveryBridges();
  }
});

test("planner maps new intents to deterministic tools", () => {
  const rt = { project: { name: "Plan" } };
  const p1 = planFromText("Buat rumah 10x8 2 kamar export dwg skp takeoff gantt cashflow", rt);
  const tools1 = p1.tasks.map((t) => t.tool);
  for (const t of ["selm.house.layout", "selm.export.dwg", "selm.export.skp", "selm.takeoff", "selm.gantt", "selm.cashflow"]) assert.ok(tools1.includes(t), t);
  const p2 = planFromText("preset villa takeoff", rt);
  assert.ok(p2.tasks.some((t) => t.tool === "selm.parametric.preset" && t.args.name === "villa"));
  const p3 = planFromText("export glb stl ifc", rt);
  assert.deepEqual(p3.tasks.map((t) => t.tool), ["selm.export.glb", "selm.export.stl", "selm.export.ifc"]);
  const p4 = planFromText("recovery verify", rt);
  assert.ok(p4.tasks.some((t) => t.tool === "selm.recovery.verify"));
  const p5 = planFromText("walkthrough", rt);
  assert.ok(p5.tasks.some((t) => t.tool === "selm.export.animation_html"));
  const p6 = planFromText("sync all", rt);
  assert.ok(p6.tasks.some((t) => t.tool === "selm.sync.all"));
});

test("web server: new endpoints (takeoff, gantt, cashflow, exports, versions, import, preset, recovery)", async () => {
  const rt = new SelmRuntime({ name: "Web Test", dataDir: await tmp(), demo: true });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  const get = async (p) => { const r = await fetch(base + p); return { status: r.status, text: await r.text(), headers: r.headers }; };
  const post = async (p, body) => { const r = await fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) }); return r.json(); };
  try {
    const state = JSON.parse((await get("/api/state")).text);
    assert.equal(state.edition, "SELM Deterministic 1.47.2");
    assert.equal(state.summary.elements, 38);
    assert.equal(state.takeoff.totals.concreteM3, 17.488);
    assert.equal(state.gantt.rows.length, 38);
    assert.equal(state.cashflow.total, 569399811);
    assert.equal(state.recovery.autocad.ok, true);
    assert.equal(state.recovery.sketchup.ok, true);
    assert.ok(state.presets.includes("villa"));
    assert.equal(JSON.parse((await get("/api/takeoff")).text).takeoff.totals.bricks, 14882);
    assert.ok(JSON.parse((await get("/api/gantt?svg=1")).text).svg.includes("<svg"));
    assert.ok(JSON.parse((await get("/api/cashflow?svg=1")).text).svg.includes("<svg"));
    assert.ok((await get("/api/takeoff.csv")).text.includes("concrete") || (await get("/api/takeoff.csv")).text.includes("Concrete"));
    const dwg = await get("/api/export/design.dwg");
    assert.equal(dwg.status, 200);
    assert.equal(Buffer.from(dwg.text, "latin1").subarray(0, 6).toString(), "AC1032");
    const skp = await get("/api/export/design.skp");
    assert.equal(skp.status, 200);
    const glb = await get("/api/export/glb");
    assert.equal(glb.status, 200);
    const ifc = await get("/api/export/ifc");
    assert.ok(ifc.text.includes("ISO-10303-21"));
    assert.ok((await get("/api/export/gantt.svg")).text.includes("<svg"));
    assert.ok((await get("/api/export/cashflow.svg")).text.includes("<svg"));
    assert.ok((await get("/api/export/design.selm")).text.includes("PROJECT"));
    assert.ok((await get("/api/export/animation.html")).text.includes("<html"));
    const snap = await post("/api/version/snapshot", { label: "web" });
    assert.equal(snap.ok, true);
    const diff = await post("/api/version/diff", { id: snap.version.id });
    assert.equal(diff.identical, true);
    const preset = await post("/api/preset", { name: "compact" });
    assert.equal(preset.ok, true);
    const dxf = await get("/api/export/design.dxf");
    const imp = await post("/api/import", { format: "dxf", base64: Buffer.from(dxf.text, "latin1").toString("base64") });
    assert.equal(imp.ok, true);
    assert.ok(imp.summary.elements > 0);
    const rec = JSON.parse((await get("/api/recovery/status")).text);
    assert.equal(rec.engines.autocad.ok, true);
    assert.equal(rec.engines.sketchup.ok, true);
    const ver = await post("/api/recovery/verify", {});
    assert.equal(ver.ok, true);
    assert.equal(ver.result.ok, true);
    assert.ok(ver.result.passed >= 16, `passed ${ver.result.passed}/${ver.result.total}`);
  } finally {
    await new Promise((r) => server.close(r));
    await stopRecoveryBridges();
  }
});

test("MCP: version 1.47.2 and new resources", async () => {
  const rt = new SelmRuntime({ name: "MCP Test", dataDir: await tmp(), demo: true });
  const handle = createMcpHandler(rt);
  const init = await handle({ id: 1, method: "initialize", params: {} });
  assert.equal(init.result.serverInfo.version, "1.47.2");
  const list = await handle({ id: 2, method: "resources/list" });
  const uris = list.result.resources.map((r) => r.uri);
  for (const u of ["selm://project/takeoff", "selm://project/gantt", "selm://project/cashflow", "selm://project/versions", "selm://recovery/status"]) assert.ok(uris.includes(u), u);
  const takeoff = await handle({ id: 3, method: "resources/read", params: { uri: "selm://project/takeoff" } });
  assert.equal(JSON.parse(takeoff.result.contents[0].text).totals.concreteM3, 17.488);
  const tools = await handle({ id: 4, method: "tools/list" });
  const names = tools.result.tools.map((t) => t.name);
  for (const n of ["selm.export.dwg", "selm.export.skp", "selm.takeoff", "selm.recovery.verify", "selm.version.snapshot"]) assert.ok(names.includes(n), n);
});

test("CLI: export, takeoff, gantt, recovery status", async () => {
  const dir = await tmp();
  const run = (args) => execFileSync(process.execPath, ["src/cli.js", ...args], { encoding: "utf8", timeout: 60000 });
  const glb = JSON.parse(run(["export", "glb", "--demo", "--out", join(dir, "cli.glb")]));
  assert.equal(glb.ok, true);
  assert.ok(glb.bytes > 1000);
  const csv = run(["takeoff", "--demo", "--csv"]);
  assert.ok(csv.includes("concrete") || csv.includes("Concrete"));
  const gantt = JSON.parse(run(["gantt", "--demo", "--out", join(dir, "cli-gantt.svg")]));
  assert.equal(gantt.rows, 38);
  assert.ok(gantt.svgBytes > 1000);
  const rec = JSON.parse(run(["recovery", "status"]));
  assert.equal(rec.engines.autocad.ok, true);
  assert.equal(rec.engines.sketchup.ok, true);
});

test("cross-platform static checks", async () => {
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  assert.equal(pkg.name, "selm-deterministic");
  assert.equal(pkg.version, "1.47.2");
  assert.ok(pkg.scripts["recovery:verify"]);
  assert.ok(pkg.scripts["export:all"]);
  const files = execFileSync("rg", ["--files", "src"], { encoding: "utf8" }).trim().split("\n");
  for (const f of files) {
    if (!/\.(js|rb)$/.test(f)) continue;
    const text = await readFile(f, "utf8");
    assert.ok(!text.includes('"/tmp/'), `hardcoded /tmp in ${f}`);
  }
});
