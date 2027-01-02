import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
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
