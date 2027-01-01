import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { SelmRuntime } from "../src/agent/runtime.js";
import {
  SCHEDULE_LINK_DEFAULTS, SCHEDULE_LINK_HONESTY_NOTES, normalizeLinks,
  scheduleLinkSummary, applyScheduleLinks, scheduleLinkToCSV, validateScheduleLinks,
} from "../src/core/schedule-link.js";

async function house() {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-sl-"));
  const rt = new SelmRuntime({ name: "Schedule Link Test", dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  return { rt, dataDir };
}

const DEMO_LINKS = [
  { id: "lk_0002", activityId: "wall_0003", elementIds: ["floor_0001"], startDay: 10, endDay: 20 },
  { id: "lk_0001", activityId: "ext_0001", elementIds: ["wall_0002", "wall_0001"], startDay: 5, endDay: 15, lagDays: 2, source: "import" },
];

test("schedule-link: defaults, honesty notes, normalizeLinks urut/dedupe/tolak invalid", () => {
  assert.deepEqual({ ...SCHEDULE_LINK_DEFAULTS }, { hashLen: 12, maxLinks: 500, defaultLagDays: 0 });
  assert.ok(Object.isFrozen(SCHEDULE_LINK_DEFAULTS));
  assert.equal(SCHEDULE_LINK_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(SCHEDULE_LINK_HONESTY_NOTES));
  assert.ok(SCHEDULE_LINK_HONESTY_NOTES.some((n) => n.includes("CPM")));
  assert.ok(SCHEDULE_LINK_HONESTY_NOTES.some((n) => n.includes("biaya/volume")));

  const norm = normalizeLinks([
    { id: "lk_b", activityId: "a2", elementIds: ["e2", "e1", "e2", " e1 "], startDay: 3.4, endDay: 8.6 },
    { id: "lk_a", activityId: "a1", elementIds: ["e3"], startDay: 0, endDay: 1, lagDays: -2, source: "import" },
  ]);
  assert.deepEqual(norm.map((l) => l.id), ["lk_a", "lk_b"]);
  assert.deepEqual(norm[1].elementIds, ["e1", "e2"]);
  assert.equal(norm[1].startDay, 3);
  assert.equal(norm[1].endDay, 9);
  assert.equal(norm[1].lagDays, 0);
  assert.equal(norm[1].source, "manual");
  assert.equal(norm[0].lagDays, -2);
  assert.equal(norm[0].source, "import");
  assert.deepEqual(normalizeLinks([], {}), []);

  assert.throws(() => normalizeLinks("x"), /links harus array/);
  assert.throws(() => normalizeLinks([{ id: "lk_x", activityId: "a", elementIds: ["e"], startDay: 5, endDay: 5 }]), /endDay <= startDay/);
  assert.throws(() => normalizeLinks([{ id: "lk_x", activityId: "a", elementIds: ["e"], startDay: 9, endDay: 4 }]), /endDay <= startDay/);
  assert.throws(() => normalizeLinks([{ id: "lk_x", activityId: "a", elementIds: ["e"], startDay: -1, endDay: 4 }]), /startDay < 0/);
  assert.throws(() => normalizeLinks([{ id: "lk_x", activityId: "a", elementIds: [], startDay: 0, endDay: 4 }]), /elementIds kosong/);
  assert.throws(() => normalizeLinks([{ id: "lk_x", activityId: " ", elementIds: ["e"], startDay: 0, endDay: 4 }]), /activityId kosong/);
  assert.throws(() => normalizeLinks([{ id: "", activityId: "a", elementIds: ["e"], startDay: 0, endDay: 4 }]), /link id kosong/);
});

test("schedule-link: demo house 27 elemen, 2 link -> ringkasan + hash 12 hex deterministik lintas proses", async () => {
  const { rt, dataDir } = await house();
  try {
    const schedule = rt.ensureSchedule();
    assert.equal(schedule.elements.length, 27);
    assert.equal(schedule.durationDays, 120);
    const sum = scheduleLinkSummary(schedule, DEMO_LINKS);
    assert.equal(sum.ok, true);
    assert.equal(sum.links, 2);
    assert.equal(sum.linkedActivities, 2);
    assert.equal(sum.linkedElements, 3);
    assert.equal(sum.unlinkedElements, 24);
    assert.equal(sum.externalLinked, 1);
    assert.equal(sum.startDay, 5);
    assert.equal(sum.endDay, 20);
    assert.match(sum.hash, /^[0-9a-f]{12}$/);
    assert.equal(sum.hash, "0e06c165312a");
    assert.deepEqual(scheduleLinkSummary(schedule, DEMO_LINKS), sum);
    const reversed = scheduleLinkSummary(schedule, [...DEMO_LINKS].reverse());
    assert.equal(reversed.hash, sum.hash);
    assert.equal(reversed.links, 2);

    const code = `
      import { scheduleLinkSummary } from ${JSON.stringify(new URL("../src/core/schedule-link.js", import.meta.url).href)};
      const schedule = { startDate: "2026-01-05", durationDays: 120, elements: [
        { id: "e1", type: "wall", startDay: 1, endDay: 5 },
        { id: "e2", type: "wall", startDay: 6, endDay: 10 },
        { id: "e3", type: "floor", startDay: 0, endDay: 4 },
      ] };
      const links = [
        { id: "lk_2", activityId: "ext_1", elementIds: ["e1", "e2"], startDay: 2, endDay: 6, lagDays: 1 },
        { id: "lk_1", activityId: "e3", elementIds: ["e3"], startDay: 0, endDay: 3 },
      ];
      console.log(JSON.stringify(scheduleLinkSummary(schedule, links)));
    `;
    const run = () => spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    const a = run();
    const b = run();
    assert.equal(a.status, 0, a.stderr);
    assert.equal(b.status, 0, b.stderr);
    assert.equal(a.stdout, b.stdout);
    const parsed = JSON.parse(a.stdout);
    assert.match(parsed.hash, /^[0-9a-f]{12}$/);
    assert.equal(parsed.links, 2);
    assert.equal(parsed.linkedElements, 3);
    assert.equal(parsed.externalLinked, 1);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("schedule-link: applyScheduleLinks lag + clamp, tanpa mutasi input, elemen hilang skipped", async () => {
  const { rt, dataDir } = await house();
  try {
    const schedule = rt.ensureSchedule();
    const snapshot = JSON.stringify(schedule);
    const links = [
      ...DEMO_LINKS,
      { id: "lk_0003", activityId: "wall_0004", elementIds: ["wall_0003"], startDay: 118, endDay: 130 },
      { id: "lk_0004", activityId: "ext_clamp", elementIds: ["wall_0004"], startDay: 0, endDay: 10, lagDays: -3 },
      { id: "lk_0005", activityId: "ext_missing", elementIds: ["ghost_0001", "wall_0001"], startDay: 30, endDay: 40 },
    ];
    const res = applyScheduleLinks(schedule, links);
    assert.equal(JSON.stringify(schedule), snapshot);
    assert.notEqual(res.schedule, schedule);
    const byId = (id) => res.schedule.elements.find((e) => e.id === id);
    assert.equal(byId("wall_0001").startDay, 30);
    assert.equal(byId("wall_0001").endDay, 40);
    assert.equal(byId("wall_0002").startDay, 7);
    assert.equal(byId("wall_0002").endDay, 17);
    assert.equal(byId("floor_0001").startDay, 10);
    assert.equal(byId("floor_0001").endDay, 20);
    assert.equal(byId("wall_0003").startDay, 118);
    assert.equal(byId("wall_0003").endDay, 120);
    assert.equal(byId("wall_0004").startDay, 0);
    assert.equal(byId("wall_0004").endDay, 7);
    const unlinked = schedule.elements.find((e) => e.id === "roof_0001") || schedule.elements.find((e) => !["wall_0001", "wall_0002", "wall_0003", "wall_0004", "floor_0001"].includes(e.id));
    const orig = schedule.elements.find((e) => e.id === unlinked.id);
    const after = byId(unlinked.id);
    assert.equal(after.startDay, orig.startDay);
    assert.equal(after.endDay, orig.endDay);
    assert.deepEqual(res.skipped, [{ linkId: "lk_0005", activityId: "ext_missing", elementId: "ghost_0001" }]);
    const appliedWall1 = res.applied.find((a) => a.elementId === "wall_0001" && a.activityId === "ext_missing");
    assert.deepEqual(appliedWall1, { activityId: "ext_missing", elementId: "wall_0001", startDay: 30, endDay: 40 });
    assert.ok(res.applied.every((a) => Object.keys(a).sort().join(",") === "activityId,elementId,endDay,startDay"));
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("schedule-link: CSV header + linked/unlinked + quoting aman; validate menangkap pelanggaran", async () => {
  const { rt, dataDir } = await house();
  try {
    const schedule = rt.ensureSchedule();
    const csv = scheduleLinkToCSV(schedule, DEMO_LINKS);
    const lines = csv.split("\n");
    assert.equal(lines.length, 4);
    assert.equal(lines[0], "link,activity,element,start_day,end_day,lag_days,status");
    assert.equal(lines[1], "lk_0001,ext_0001,wall_0001,5,15,2,linked");
    assert.equal(lines[2], "lk_0001,ext_0001,wall_0002,5,15,2,linked");
    assert.equal(lines[3], "lk_0002,wall_0003,floor_0001,10,20,0,linked");
    const tricky = [
      { id: 'lk,"1"', activityId: 'ext,"a"', elementIds: ["ghost,1", "wall_0001"], startDay: 0, endDay: 5, source: "manual" },
    ];
    const tcsv = scheduleLinkToCSV(schedule, tricky);
    const tl = tcsv.split("\n");
    assert.ok(tl[1].startsWith('"lk,""1"""'));
    assert.ok(tcsv.includes('"ext,""a"""'));
    assert.ok(tcsv.includes('"ghost,1"'));
    assert.ok(tl[1].endsWith(",unlinked"));
    assert.ok(tl[2].endsWith(",linked"));

    const valid = validateScheduleLinks(schedule, DEMO_LINKS);
    assert.deepEqual(valid, { ok: true, issues: [] });
    assert.equal(validateScheduleLinks(schedule, []).ok, true);
    assert.equal(validateScheduleLinks(schedule, "x").ok, false);
    const dup = validateScheduleLinks(schedule, [DEMO_LINKS[0], { ...DEMO_LINKS[0], activityId: "x" }]);
    assert.equal(dup.ok, false);
    assert.ok(dup.issues.some((i) => i.includes("duplikat")));
    const empty = validateScheduleLinks(schedule, [{ id: "lk_x", activityId: "a", elementIds: [], startDay: 0, endDay: 2 }]);
    assert.equal(empty.ok, false);
    assert.ok(empty.issues.some((i) => i.includes("elementIds kosong")));
    const badEnd = validateScheduleLinks(schedule, [{ id: "lk_x", activityId: "a", elementIds: ["e"], startDay: 5, endDay: 5 }]);
    assert.equal(badEnd.ok, false);
    assert.ok(badEnd.issues.some((i) => i.includes("endDay <= startDay")));
    const neg = validateScheduleLinks(schedule, [{ id: "lk_x", activityId: "a", elementIds: ["e"], startDay: -2, endDay: 5 }]);
    assert.equal(neg.ok, false);
    assert.ok(neg.issues.some((i) => i.includes("startDay < 0")));
    const noAct = validateScheduleLinks(schedule, [{ id: "lk_x", activityId: "", elementIds: ["e"], startDay: 0, endDay: 5 }]);
    assert.equal(noAct.ok, false);
    assert.ok(noAct.issues.some((i) => i.includes("activityId kosong")));
    const tooMany = validateScheduleLinks(schedule, DEMO_LINKS, { maxLinks: 1 });
    assert.equal(tooMany.ok, false);
    assert.ok(tooMany.issues.some((i) => i.includes("maxLinks")));
    const multiple = validateScheduleLinks(schedule, [
      { id: "lk_x", activityId: "a", elementIds: [], startDay: 0, endDay: 1 },
      { id: "lk_x", activityId: "b", elementIds: ["e"], startDay: 3, endDay: 2 },
    ]);
    assert.equal(multiple.ok, false);
    assert.ok(multiple.issues.length >= 3);
    assert.match(scheduleLinkSummary(schedule, DEMO_LINKS).hash, /^[0-9a-f]{12}$/);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});

test("schedule-link: edge kosong, default lag/source, hash berubah, hashLen opsi, tanpa mutasi", async () => {
  const { rt, dataDir } = await house();
  try {
    const schedule = rt.ensureSchedule();
    const emptySum = scheduleLinkSummary(schedule, []);
    assert.equal(emptySum.ok, true);
    assert.equal(emptySum.links, 0);
    assert.equal(emptySum.linkedActivities, 0);
    assert.equal(emptySum.linkedElements, 0);
    assert.equal(emptySum.unlinkedElements, 27);
    assert.equal(emptySum.externalLinked, 0);
    assert.equal(emptySum.startDay, 0);
    assert.equal(emptySum.endDay, 0);
    assert.match(emptySum.hash, /^[0-9a-f]{12}$/);
    assert.throws(() => scheduleLinkToCSV(schedule, ""), /links harus array/);
    assert.equal(scheduleLinkToCSV(schedule, []), "link,activity,element,start_day,end_day,lag_days,status");
    assert.equal(validateScheduleLinks(schedule, []).ok, true);

    const snapshot = JSON.stringify(schedule);
    const emptyApply = applyScheduleLinks(schedule, []);
    assert.equal(JSON.stringify(schedule), snapshot);
    assert.deepEqual(emptyApply.applied, []);
    assert.deepEqual(emptyApply.skipped, []);
    assert.equal(emptyApply.schedule.elements.length, 27);
    assert.notEqual(emptyApply.schedule, schedule);
    assert.notEqual(emptyApply.schedule.elements[0], schedule.elements[0]);

    const norm = normalizeLinks([{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 4 }], { defaultLagDays: 3 });
    assert.equal(norm[0].lagDays, 3);
    assert.equal(norm[0].source, "manual");
    const norm2 = normalizeLinks([{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 4 }]);
    assert.equal(norm2[0].lagDays, 0);

    const h1 = scheduleLinkSummary(schedule, [{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 4 }]).hash;
    const h2 = scheduleLinkSummary(schedule, [{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 5 }]).hash;
    assert.notEqual(h1, h2);
    const short = scheduleLinkSummary(schedule, [{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 4 }], { hashLen: 8 });
    assert.match(short.hash, /^[0-9a-f]{8}$/);
    assert.equal(short.hash, h1.slice(0, 8));
    assert.equal(validateScheduleLinks(schedule, [{ id: "lk_1", activityId: "ext_1", elementIds: ["wall_0001"], startDay: 1, endDay: 4 }], { hashLen: 8 }).ok, true);

    assert.throws(() => scheduleLinkSummary(schedule, null), /links harus array/);
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
