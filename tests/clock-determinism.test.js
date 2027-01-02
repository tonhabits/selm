import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { DESIGN_STAMP } from "../src/core/design-graph.js";
import { buildSchedule } from "../src/core/schedule.js";
import { buildShareSnapshot, shareIdFor } from "../src/core/share.js";
import { renderPlanSVG } from "../src/core/render.js";
import { buildParametricDesign } from "../src/core/parametric.js";
import { SelmRuntime } from "../src/agent/runtime.js";
import { DESIGN_STAMP as DET_STAMP } from "../deterministic/src/core/design-graph.js";
import { buildSchedule as detBuildSchedule } from "../deterministic/src/core/schedule.js";
import { computeTakeoff } from "../deterministic/src/core/takeoff.js";
import { renderPlanSVG as detRenderPlanSVG } from "../deterministic/src/core/render.js";
import { buildParametricDesign as detBuildParametricDesign } from "../deterministic/src/core/parametric.js";
import { setSheetReview } from "../src/core/sheet-review.js";
import { executePlan as rootExecutePlan } from "../src/agent/orchestrator.js";
import { SelmRuntime as DetSelmRuntime } from "../deterministic/src/agent/runtime.js";
import { executePlan as detExecutePlan } from "../deterministic/src/agent/orchestrator.js";
import { snapshotDesign } from "../deterministic/src/core/diff.js";
import { addFeedback, updateFeedbackStatus } from "../deterministic/src/core/feedback.js";

const STAMP = "1970-01-01T00:00:00.000Z";
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const sha12 = (value) => createHash("sha256").update(value).digest("hex").slice(0, 12);

test("root buildSchedule uses the constant design stamp and is identical across calls", async () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const first = buildSchedule(design);
  await sleep(12);
  const second = buildSchedule(design);
  assert.equal(DESIGN_STAMP, STAMP);
  assert.equal(first.generatedAt, DESIGN_STAMP);
  assert.equal(second.generatedAt, DESIGN_STAMP);
  assert.equal(JSON.stringify(first), JSON.stringify(second));
  assert.equal(sha12(JSON.stringify(first)), sha12(JSON.stringify(second)));
});

test("root buildShareSnapshot has constant createdAt and is identical across fresh runtimes", async () => {
  const dirs = [];
  const make = async () => {
    const dataDir = await mkdtemp(join(tmpdir(), "selm-clock-share-"));
    dirs.push(dataDir);
    const rt = new SelmRuntime({ name: "Clock Share", dataDir, sketchupUrl: "http://127.0.0.1:1" });
    await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
    return rt;
  };
  try {
    const a = await make();
    const b = await make();
    const snapA = buildShareSnapshot(a, { title: "Clock" });
    const snapB = buildShareSnapshot(b, { title: "Clock" });
    assert.equal(snapA.createdAt, DESIGN_STAMP);
    assert.equal(snapB.createdAt, DESIGN_STAMP);
    assert.equal(JSON.stringify(snapA), JSON.stringify(snapB));
    assert.equal(shareIdFor(snapA), shareIdFor(snapB));
    assert.equal(sha12(JSON.stringify(snapA)), sha12(JSON.stringify(snapB)));
  } finally {
    await Promise.all(dirs.map((dir) => rm(dir, { recursive: true, force: true })));
  }
});

test("root renderPlanSVG is byte-identical and uses the constant stamp date, not today", () => {
  const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const first = renderPlanSVG(design);
  const second = renderPlanSVG(design);
  assert.equal(first, second);
  assert.equal(sha12(first), sha12(second));
  assert.ok(first.includes(">1970-01-01<"), "plan render carries the constant stamp date");
  assert.ok(!/>20\d\d-\d\d-\d\d</.test(first), "plan render must not embed a wall-clock date");
});

test("deterministic buildSchedule and computeTakeoff use the constant stamp and are identical across calls", async () => {
  const { design } = detBuildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const s1 = detBuildSchedule(design);
  const t1 = computeTakeoff(design);
  await sleep(12);
  const s2 = detBuildSchedule(design);
  const t2 = computeTakeoff(design);
  assert.equal(DET_STAMP, STAMP);
  assert.equal(s1.generatedAt, DET_STAMP);
  assert.equal(t1.generatedAt, DET_STAMP);
  assert.equal(JSON.stringify(s1), JSON.stringify(s2));
  assert.equal(JSON.stringify(t1), JSON.stringify(t2));
  const svg1 = detRenderPlanSVG(design);
  const svg2 = detRenderPlanSVG(design);
  assert.equal(svg1, svg2);
  assert.ok(svg1.includes(">1970-01-01<"));
  assert.ok(!/>20\d\d-\d\d-\d\d</.test(svg1));
});

test("two fresh deterministic processes produce identical schedule/takeoff/render hashes", () => {
  const script = `
    import { createHash } from "node:crypto";
    import { buildSchedule } from "./deterministic/src/core/schedule.js";
    import { computeTakeoff } from "./deterministic/src/core/takeoff.js";
    import { renderPlanSVG } from "./deterministic/src/core/render.js";
    import { buildParametricDesign } from "./deterministic/src/core/parametric.js";
    const { design } = buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
    const sha = (v) => createHash("sha256").update(typeof v === "string" ? v : JSON.stringify(v)).digest("hex");
    const schedule = buildSchedule(design);
    const takeoff = computeTakeoff(design);
    const svg = renderPlanSVG(design);
    console.log(JSON.stringify({ schedule: sha(schedule), takeoff: sha(takeoff), svg: sha(svg), generatedAt: schedule.generatedAt, takeoffAt: takeoff.generatedAt }));
  `;
  const run = () => spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8" });
  const a = run();
  const b = run();
  assert.equal(a.status, 0, a.stderr);
  assert.equal(b.status, 0, b.stderr);
  assert.equal(a.stdout, b.stdout);
  const out = JSON.parse(a.stdout);
  assert.equal(out.generatedAt, STAMP);
  assert.equal(out.takeoffAt, STAMP);
  assert.match(out.schedule, /^[0-9a-f]{64}$/);
  assert.match(out.takeoff, /^[0-9a-f]{64}$/);
  assert.match(out.svg, /^[0-9a-f]{64}$/);
});

test("root sheet-review, runtime metadata, baseline, save, and orchestrator use the constant stamp", async () => {
  const review = setSheetReview({}, "A-101", { status: "agreed", note: "ok" });
  assert.equal(review["A-101"].updatedAt, DESIGN_STAMP);
  const dir = await mkdtemp(join(tmpdir(), "selm-clock-root-"));
  try {
    const rt = new SelmRuntime({ name: "Clock Runtime", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
    assert.equal(rt.project.createdAt, DESIGN_STAMP);
    const events = [];
    rt.on((e) => events.push(e));
    const plan = { tasks: [{ id: "t1", tool: "selm.house.layout", label: "layout", args: { w: 10000, d: 8000, bedrooms: 2 } }] };
    const exec = await rootExecutePlan(plan, rt);
    assert.equal(exec.ok, true);
    assert.equal(exec.tasks[0].startedAt, 0);
    assert.equal(exec.tasks[0].endedAt, 1);
    assert.ok(events.length > 0);
    assert.ok(events.every((e) => e.ts === 0));
    const baseline = rt.captureBaseline();
    assert.equal(baseline.capturedAt, DESIGN_STAMP);
    await rt.save();
    const saved = JSON.parse(await readFile(join(dir, "projects", "clock-runtime.json"), "utf8"));
    assert.equal(saved.createdAt, DESIGN_STAMP);
    assert.equal(saved.savedAt, DESIGN_STAMP);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("deterministic snapshots, feedback inbox, runtime metadata, and orchestrator are deterministic", async () => {
  const { design } = detBuildParametricDesign({ w: 10000, d: 8000, bedrooms: 2 });
  const snap1 = snapshotDesign(design, "x");
  await sleep(12);
  const snap2 = snapshotDesign(design, "x");
  assert.equal(snap1.at, DESIGN_STAMP);
  assert.equal(snap1.id, snap2.id);
  assert.match(snap1.id, /^snap_[0-9a-f]{12}$/);
  assert.equal(JSON.stringify(snap1), JSON.stringify(snap2));
  assert.equal(snapshotDesign(design).label, "Snapshot 1970-01-01 00:00:00");

  const dirA = await mkdtemp(join(tmpdir(), "selm-clock-det-a-"));
  const dirB = await mkdtemp(join(tmpdir(), "selm-clock-det-b-"));
  try {
    const fbA = await addFeedback(dirA, { message: "Sama persis", kind: "idea" });
    await sleep(12);
    const fbB = await addFeedback(dirB, { message: "Sama persis", kind: "idea" });
    assert.equal(fbA.entry.createdAt, DESIGN_STAMP);
    assert.equal(fbB.entry.createdAt, DESIGN_STAMP);
    assert.equal(fbA.entry.id, fbB.entry.id);
    assert.match(fbA.entry.id, /^fb_0_[0-9a-f]{8}$/);
    const inboxA = JSON.parse(await readFile(join(dirA, "feedback", "inbox.json"), "utf8"));
    const inboxB = JSON.parse(await readFile(join(dirB, "feedback", "inbox.json"), "utf8"));
    assert.equal(inboxA.updatedAt, DESIGN_STAMP);
    assert.equal(JSON.stringify(inboxA), JSON.stringify(inboxB));
    const upd = await updateFeedbackStatus(dirA, fbA.entry.id, "triaged", "cek");
    assert.equal(upd.item.updatedAt, DESIGN_STAMP);
    assert.equal(upd.item.notes[0].at, DESIGN_STAMP);

    const rtA = new DetSelmRuntime({ name: "Clock Det", dataDir: dirA });
    const rtB = new DetSelmRuntime({ name: "Clock Det", dataDir: dirB });
    assert.equal(rtA.project.createdAt, DESIGN_STAMP);
    const eventsA = [], eventsB = [];
    rtA.on((e) => eventsA.push(e));
    rtB.on((e) => eventsB.push(e));
    const plan = { tasks: [{ id: "t1", tool: "selm.house.layout", label: "layout", args: { w: 10000, d: 8000, bedrooms: 2 } }] };
    const execA = await detExecutePlan(plan, rtA);
    const execB = await detExecutePlan(plan, rtB);
    assert.equal(execA.ok, true);
    assert.equal(execA.tasks[0].startedAt, 0);
    assert.equal(execA.tasks[0].endedAt, 1);
    assert.ok(eventsA.length > 0 && eventsA.every((e) => e.ts === 0));
    assert.equal(JSON.stringify(execA), JSON.stringify(execB));
    assert.equal(JSON.stringify(eventsA), JSON.stringify(eventsB));
    const version = rtA.snapshot("base");
    assert.equal(version.at, DESIGN_STAMP);
    assert.match(version.id, /^snap_[0-9a-f]{12}$/);
    await rtA.save();
    const saved = JSON.parse(await readFile(join(dirA, "projects", "clock-det.json"), "utf8"));
    assert.equal(saved.createdAt, DESIGN_STAMP);
    assert.equal(saved.savedAt, DESIGN_STAMP);
  } finally {
    await Promise.all([rm(dirA, { recursive: true, force: true }), rm(dirB, { recursive: true, force: true })]);
  }
});
