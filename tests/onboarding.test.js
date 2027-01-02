import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  ONBOARDING_DEFAULTS,
  ONBOARDING_STEPS,
  ONBOARDING_HONESTY_NOTES,
  normalizeOnboardingState,
  onboardingShouldShow,
  onboardingStart,
  onboardingNext,
  onboardingPrev,
  onboardingDismiss,
  onboardingComplete,
  onboardingReset,
  onboardingCurrentStep,
  onboardingSummary,
} from "../src/core/onboarding.js";

test("onboarding: defaults, 4 frozen steps, 3 honesty notes", () => {
  assert.ok(Object.isFrozen(ONBOARDING_DEFAULTS));
  assert.equal(ONBOARDING_DEFAULTS.version, 1);
  assert.equal(ONBOARDING_DEFAULTS.storageKey, "selm.onboarding.v1");
  assert.equal(ONBOARDING_DEFAULTS.totalSteps, 4);
  assert.equal(ONBOARDING_DEFAULTS.maxStep, 3);
  assert.equal(ONBOARDING_DEFAULTS.stamp, "1970-01-01T00:00:00");
  assert.equal(ONBOARDING_DEFAULTS.demo.tool, "selm.house.layout");
  assert.deepEqual({ ...ONBOARDING_DEFAULTS.demo.args }, { w: 10000, d: 8000, bedrooms: 2 });
  assert.ok(Object.isFrozen(ONBOARDING_DEFAULTS.demo));
  assert.ok(Object.isFrozen(ONBOARDING_DEFAULTS.demo.args));
  assert.ok(Object.isFrozen(ONBOARDING_STEPS));
  assert.equal(ONBOARDING_STEPS.length, 4);
  assert.deepEqual(ONBOARDING_STEPS.map((s) => s.id), ["demo-house", "view-plan-3d", "open-sheets", "review-takeoff"]);
  for (const step of ONBOARDING_STEPS) {
    assert.ok(Object.isFrozen(step));
    for (const key of ["id", "title", "body", "actionLabel", "action", "target", "hint"]) {
      assert.ok(typeof step[key] === "string" && step[key].length > 0, `step ${step.id} missing ${key}`);
    }
    assert.ok(["run-tool", "tab", "open-sheets"].includes(step.action));
  }
  assert.equal(ONBOARDING_STEPS[0].action, "run-tool");
  assert.equal(ONBOARDING_STEPS[0].target, "selm.house.layout");
  assert.equal(ONBOARDING_STEPS[1].target, "canvas");
  assert.equal(ONBOARDING_STEPS[2].target, "/api/export/sheets.html");
  assert.equal(ONBOARDING_STEPS[3].target, "schedule");
  assert.ok(Object.isFrozen(ONBOARDING_HONESTY_NOTES));
  assert.equal(ONBOARDING_HONESTY_NOTES.length, 3);
  assert.ok(ONBOARDING_HONESTY_NOTES[0].includes("web UI"));
  assert.ok(ONBOARDING_HONESTY_NOTES[0].includes("bukan tur Rust GUI"));
  assert.ok(ONBOARDING_HONESTY_NOTES[1].includes("localStorage"));
  assert.ok(ONBOARDING_HONESTY_NOTES[1].includes("tanpa akun"));
  assert.ok(ONBOARDING_HONESTY_NOTES[2].includes("tool/endpoint"));
});

test("onboarding: normalize rejects invalid input and clamps step without mutating", () => {
  const fresh = () => ({ version: 1, status: "new", step: 0 });
  for (const bad of [null, undefined, "", "new", 42, [], {}, { version: 2, status: "active", step: 2 }, { version: 1, status: "bogus", step: 2 }, { version: 1, status: "active", step: 9 }]) {
    if (bad && bad.version === 1 && bad.status === "active" && bad.step === 9) continue;
    assert.deepEqual(normalizeOnboardingState(bad), fresh(), JSON.stringify(bad));
  }
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "active", step: 9 }), { version: 1, status: "active", step: 3 });
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "active", step: -4 }), { version: 1, status: "active", step: 0 });
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "active", step: 2.9 }), { version: 1, status: "active", step: 2 });
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "active", step: NaN }), { version: 1, status: "active", step: 0 });
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "done", step: 1 }), { version: 1, status: "done", step: 1 });
  assert.deepEqual(normalizeOnboardingState({ version: 1, status: "dismissed", step: 2 }), { version: 1, status: "dismissed", step: 2 });
  const input = { version: 1, status: "active", step: 1 };
  const out = normalizeOnboardingState(input);
  assert.notEqual(out, input);
  assert.deepEqual(input, { version: 1, status: "active", step: 1 });
  out.step = 3;
  assert.equal(input.step, 1);
});

test("onboarding: state transitions start/next/prev/dismiss/complete/reset are deterministic", () => {
  assert.deepEqual(onboardingStart(null), { version: 1, status: "active", step: 0 });
  assert.deepEqual(onboardingStart({ version: 1, status: "new", step: 0 }), { version: 1, status: "active", step: 0 });
  assert.deepEqual(onboardingStart({ version: 1, status: "dismissed", step: 2 }), { version: 1, status: "active", step: 2 });
  let s = onboardingStart(null);
  s = onboardingNext(s);
  assert.deepEqual(s, { version: 1, status: "active", step: 1 });
  s = onboardingNext(s);
  assert.deepEqual(s, { version: 1, status: "active", step: 2 });
  s = onboardingNext(s);
  assert.deepEqual(s, { version: 1, status: "active", step: 3 });
  s = onboardingNext(s);
  assert.deepEqual(s, { version: 1, status: "done", step: 3 });
  assert.deepEqual(onboardingNext(s), { version: 1, status: "done", step: 3 });
  assert.deepEqual(onboardingPrev(s), { version: 1, status: "active", step: 2 });
  assert.deepEqual(onboardingPrev(onboardingPrev(onboardingPrev(onboardingPrev(s)))), { version: 1, status: "active", step: 0 });
  assert.deepEqual(onboardingDismiss({ version: 1, status: "active", step: 2 }), { version: 1, status: "dismissed", step: 2 });
  assert.deepEqual(onboardingDismiss(s), { version: 1, status: "dismissed", step: 3 });
  assert.deepEqual(onboardingComplete({ version: 1, status: "active", step: 1 }), { version: 1, status: "done", step: 3 });
  assert.deepEqual(onboardingComplete(s), { version: 1, status: "done", step: 3 });
  assert.deepEqual(onboardingReset(), { version: 1, status: "new", step: 0 });
  assert.deepEqual(onboardingReset(), onboardingReset());
});

test("onboarding: current step, summary, and shouldShow cover all states", () => {
  for (let i = 0; i < 4; i++) {
    const raw = { version: 1, status: "active", step: i };
    const cur = onboardingCurrentStep(raw);
    assert.equal(cur.index, i);
    assert.equal(cur.total, 4);
    assert.equal(cur.step.id, ONBOARDING_STEPS[i].id);
    assert.equal(cur.canPrev, i > 0);
    assert.equal(cur.canNext, i < 3);
    assert.equal(cur.isLast, i === 3);
  }
  const cases = [
    [null, "new", 0, "demo-house", false, true],
    [{ version: 1, status: "active", step: 1 }, "active", 1, "view-plan-3d", false, true],
    [{ version: 1, status: "done", step: 3 }, "done", 3, "review-takeoff", true, false],
    [{ version: 1, status: "dismissed", step: 2 }, "dismissed", 2, "open-sheets", false, false],
  ];
  for (const [raw, status, step, currentId, done, shouldShow] of cases) {
    assert.deepEqual(onboardingSummary(raw), { version: 1, status, step, total: 4, currentId, done, shouldShow });
    assert.equal(onboardingShouldShow(raw), shouldShow);
  }
  assert.equal(onboardingShouldShow(onboardingStart(null)), true);
  assert.equal(onboardingShouldShow(onboardingDismiss(onboardingStart(null))), false);
  assert.equal(onboardingShouldShow(onboardingComplete(onboardingStart(null))), false);
  assert.equal(onboardingShouldShow(onboardingReset()), true);
  assert.deepEqual(Object.keys(onboardingSummary(null)).sort(), ["currentId", "done", "shouldShow", "status", "step", "total", "version"]);
});

test("onboarding: cross-process determinism, immutability, and UI/endpoint wiring", async () => {
  const script = `import { normalizeOnboardingState, onboardingStart, onboardingNext, onboardingPrev, onboardingDismiss, onboardingComplete, onboardingReset, onboardingCurrentStep, onboardingSummary, onboardingShouldShow } from "./src/core/onboarding.js"; const out = { norm: [null, {}, {version:2,status:"active",step:2}, {version:1,status:"active",step:99}].map(normalizeOnboardingState), start: onboardingStart(null), n1: onboardingNext(onboardingStart(null)), n3: onboardingNext(onboardingNext(onboardingNext(onboardingStart(null)))), done: onboardingNext(onboardingNext(onboardingNext(onboardingNext(onboardingStart(null))))), prev: onboardingPrev(onboardingComplete(onboardingStart(null))), dismiss: onboardingDismiss({version:1,status:"active",step:2}), reset: onboardingReset(), cur: onboardingCurrentStep({version:1,status:"active",step:3}), sum: onboardingSummary({version:1,status:"dismissed",step:2}), show: [onboardingShouldShow(null), onboardingShouldShow({version:1,status:"done",step:3})] }; console.log(JSON.stringify(out));`;
  const r = spawnSync(process.execPath, ["--input-type=module", "-e", script], { cwd: process.cwd(), encoding: "utf8", timeout: 20000 });
  assert.equal(r.status, 0, r.stderr);
  const fresh = JSON.parse(r.stdout.trim());
  assert.deepEqual(fresh.norm, [normalizeOnboardingState(null), normalizeOnboardingState({}), normalizeOnboardingState({ version: 2, status: "active", step: 2 }), normalizeOnboardingState({ version: 1, status: "active", step: 99 })]);
  assert.deepEqual(fresh.start, onboardingStart(null));
  assert.deepEqual(fresh.n1, onboardingNext(onboardingStart(null)));
  assert.deepEqual(fresh.n3, onboardingNext(onboardingNext(onboardingNext(onboardingStart(null)))));
  assert.deepEqual(fresh.done, onboardingNext(onboardingNext(onboardingNext(onboardingNext(onboardingStart(null))))));
  assert.deepEqual(fresh.prev, onboardingPrev(onboardingComplete(onboardingStart(null))));
  assert.deepEqual(fresh.dismiss, onboardingDismiss({ version: 1, status: "active", step: 2 }));
  assert.deepEqual(fresh.reset, onboardingReset());
  assert.deepEqual(fresh.cur, onboardingCurrentStep({ version: 1, status: "active", step: 3 }));
  assert.deepEqual(fresh.sum, onboardingSummary({ version: 1, status: "dismissed", step: 2 }));
  assert.deepEqual(fresh.show, [onboardingShouldShow(null), onboardingShouldShow({ version: 1, status: "done", step: 3 })]);
  const raw = { version: 1, status: "active", step: 1 };
  const snapshot = JSON.stringify(raw);
  onboardingNext(raw); onboardingPrev(raw); onboardingStart(raw); onboardingDismiss(raw); onboardingComplete(raw);
  assert.equal(JSON.stringify(raw), snapshot);
  const first = onboardingCurrentStep({ version: 1, status: "active", step: 0 });
  assert.throws(() => { first.step.title = "mutated"; });
  assert.notEqual(ONBOARDING_STEPS[0].title, "mutated");
  assert.throws(() => { ONBOARDING_STEPS.push({}); });

  const rt = new SelmRuntime({ name: "Onboarding Wiring", dataDir: await mkdtemp(join(tmpdir(), "selm-onboarding-")), sketchupUrl: "http://127.0.0.1:1" });
  try {
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const res = await fetch(`${base}/api/onboarding`);
      assert.equal(res.status, 200);
      const data = await res.json();
      assert.equal(data.ok, true);
      assert.deepEqual(data.defaults, JSON.parse(JSON.stringify(ONBOARDING_DEFAULTS)));
      assert.deepEqual(data.steps, JSON.parse(JSON.stringify(ONBOARDING_STEPS)));
      assert.deepEqual(data.honestyNotes, [...ONBOARDING_HONESTY_NOTES]);
      assert.equal(data.steps.length, 4);
      assert.equal(data.honestyNotes.length, 3);
      assert.equal(rt.project.artifacts["onboarding"], undefined);
      const post = await fetch(`${base}/api/onboarding`, { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
      assert.equal(post.status, 404);
      assert.equal(rt.project.artifacts["onboarding"], undefined);

      const htmlRes = await fetch(`${base}/`);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      for (const id of ["btn-onboarding", "onboarding", "onboarding-title", "onboarding-progress", "onboarding-body", "onboarding-hint", "btn-onboarding-prev", "btn-onboarding-action", "btn-onboarding-next", "btn-onboarding-dismiss", "btn-onboarding-done", "onboarding-honesty", "onboarding-close", "onboarding-empty", "btn-onboarding-empty-start", "btn-onboarding-empty-demo"]) {
        assert.ok(html.includes(`id="${id}"`), `HTML missing #${id}`);
      }
      assert.ok(html.includes('role="dialog"'));
      assert.ok(html.includes('aria-labelledby="onboarding-title"'));
      assert.ok(html.includes('aria-describedby="onboarding-body onboarding-hint"'));
      assert.ok(html.includes('aria-live="polite"'));
      assert.ok(html.includes('aria-controls="onboarding"'));
      assert.ok(html.includes('aria-expanded="false"'));

      const appRes = await fetch(`${base}/app.js`);
      assert.equal(appRes.status, 200);
      const app = await appRes.text();
      for (const fn of ["loadOnboardingData", "onboardingReadState", "onboardingWriteState", "renderOnboarding", "startOnboarding", "nextOnboarding", "prevOnboarding", "dismissOnboarding", "completeOnboarding", "runOnboardingAction", "resetOnboarding", "openOnboardingSheets"]) {
        assert.ok(app.includes(`function ${fn}(`) || app.includes(`async function ${fn}(`), `app.js missing ${fn}`);
      }
      assert.ok(app.includes("localStorage"));
      assert.ok(app.includes("selm.onboarding.v1"));
      assert.ok(app.includes("prefers-reduced-motion"));
      assert.ok(app.includes('setAttribute("aria-expanded"'));

      const cssRes = await fetch(`${base}/styles.css`);
      assert.equal(cssRes.status, 200);
      const css = await cssRes.text();
      assert.ok(css.includes(".onboarding"));
      assert.ok(css.includes(".onboarding-empty"));
      assert.ok(css.includes("prefers-reduced-motion"));
      assert.ok(css.includes(":focus-visible"));

      const coreRes = await fetch(`${base}/core/onboarding.js`);
      assert.equal(coreRes.status, 200);
      assert.match(coreRes.headers.get("content-type") || "", /javascript/);
      assert.ok((await coreRes.text()).includes("ONBOARDING_STEPS"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
