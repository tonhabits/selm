// Measures /api/state latency with and without the derived cache in SelmRuntime.
// Usage: node scripts/bench-state.mjs [iterations]
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { designSummary } from "../src/core/design-graph.js";
import { verifyDesign } from "../src/core/verify.js";
import { computeTakeoff } from "../src/core/takeoff.js";
import { buildGantt, cashflow } from "../src/core/gantt.js";

const N = Number(process.argv[2] || 200);

function pct(arr, p) {
  const a = [...arr].sort((x, y) => x - y);
  return a[Math.min(a.length - 1, Math.floor(a.length * p))];
}

const rt = new SelmRuntime({ name: "Bench", demo: true });
const { server, port } = await startWebServer(rt, { port: 0 });
const base = `http://127.0.0.1:${port}`;
try {
  // warm
  for (let i = 0; i < 5; i++) await fetch(base + "/api/state").then((r) => r.json());

  const cached = [];
  for (let i = 0; i < N; i++) {
    const t0 = performance.now();
    await fetch(base + "/api/state").then((r) => r.json());
    cached.push(performance.now() - t0);
  }

  // uncached recompute cost (what /api/state used to do every call)
  const uncachedCompute = [];
  for (let i = 0; i < N; i++) {
    const t0 = performance.now();
    const sched = rt.ensureSchedule();
    designSummary(rt.project.design);
    verifyDesign(rt.project.design);
    computeTakeoff(rt.project.design, { rates: rt.project.rates });
    buildGantt(sched);
    cashflow(sched);
    uncachedCompute.push(performance.now() - t0);
  }

  const out = {
    iterations: N,
    elements: rt.project.design.elements.length,
    stateCachedP50ms: +pct(cached, 0.5).toFixed(3),
    stateCachedP95ms: +pct(cached, 0.95).toFixed(3),
    recomputePerCallP50ms: +pct(uncachedCompute, 0.5).toFixed(3),
    recomputePerCallP95ms: +pct(uncachedCompute, 0.95).toFixed(3),
    requestOverheadP50ms: +(pct(cached, 0.5) - pct(uncachedCompute, 0.5)).toFixed(3),
  };
  console.log(JSON.stringify(out, null, 2));
} finally {
  server.close();
}
