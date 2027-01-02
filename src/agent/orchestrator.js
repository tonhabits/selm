import { planFromText } from "./planner.js";
import { verifyDesign } from "../core/verify.js";
import { designSummary, DESIGN_STAMP } from "../core/design-graph.js";

const TASK_START = Date.parse(DESIGN_STAMP);
const TASK_END = TASK_START + 1;

function compactResult(res) {
  if (!res || typeof res !== "object") return res;
  const clone = JSON.parse(JSON.stringify(res));
  if (clone.svg) clone.svg = `<svg … ${clone.svg.length} chars>`;
  if (clone.points) clone.points = `[${clone.points.length} grid points]`;
  if (Array.isArray(clone.variants)) clone.variants = clone.variants.map((v) => ({ id: v.id, name: v.name, palette: v.palette }));
  if (clone.lines && Array.isArray(clone.lines)) clone.lines = clone.lines.map((l) => ({ text: l.text, source: l.source, valid: l.valid }));
  return clone;
}

export async function executePlan(plan, runtime, { concurrency = 4, onEvent = null } = {}) {
  const tasks = plan.tasks.map((t) => ({
    ...t, status: "pending", startedAt: null, endedAt: null, result: null, error: null,
  }));
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const completed = new Set();
  const emit = (ev) => {
    runtime.emit(ev);
    if (onEvent) { try { onEvent(ev); } catch { /* ignore */ } }
  };
  let active = 0;
  let finished = false;
  return new Promise((resolve) => {
    const pump = () => {
      if (finished) return;
      for (const t of tasks) {
        if (t.status !== "pending") continue;
        const deps = t.dependsOn || [];
        const failedDep = deps.find((d) => byId.get(d)?.status === "error");
        if (failedDep) {
          t.status = "skipped";
          t.error = `Skipped: dependency ${failedDep} failed`;
          completed.add(t.id);
          emit({ type: "task:skip", task: { id: t.id, tool: t.tool, label: t.label, error: t.error } });
          continue;
        }
        if (!deps.every((d) => completed.has(d))) continue;
        if (active >= concurrency) break;
        t.status = "running";
        t.startedAt = TASK_START;
        active++;
        emit({ type: "task:start", task: { id: t.id, tool: t.tool, label: t.label, dependsOn: deps, startedAt: t.startedAt } });
        Promise.resolve()
          .then(() => runtime.runTool(t.tool, t.args || {}))
          .then((res) => {
            t.status = "done";
            t.endedAt = TASK_END;
            t.result = res;
            completed.add(t.id);
            active--;
            emit({ type: "task:done", task: { id: t.id, tool: t.tool, label: t.label, status: "done", ms: t.endedAt - t.startedAt, result: compactResult(res) } });
            pump();
          })
          .catch((err) => {
            t.status = "error";
            t.endedAt = TASK_END;
            t.error = String(err?.message || err);
            completed.add(t.id);
            active--;
            emit({ type: "task:error", task: { id: t.id, tool: t.tool, label: t.label, status: "error", ms: t.endedAt - t.startedAt, error: t.error } });
            pump();
          });
      }
      if (completed.size === tasks.length && !finished) {
        finished = true;
        resolve({ ok: tasks.every((t) => t.status === "done"), tasks });
      }
    };
    pump();
  });
}

export async function runAgent(runtime, text, { concurrency = 4, onEvent = null } = {}) {
  const plan = planFromText(text, runtime);
  runtime.emit({ type: "agent:plan", plan });
  if (onEvent) { try { onEvent({ type: "agent:plan", plan }); } catch { /* ignore */ } }
  const exec = await executePlan(plan, runtime, { concurrency, onEvent });
  const report = verifyDesign(runtime.project.design);
  const summary = designSummary(runtime.project.design);
  const result = {
    ok: exec.ok && report.ok,
    text,
    plan,
    tasks: exec.tasks.map((t) => ({
      id: t.id, tool: t.tool, label: t.label, dependsOn: t.dependsOn,
      status: t.status, startedAt: t.startedAt, endedAt: t.endedAt,
      ms: t.startedAt && t.endedAt ? t.endedAt - t.startedAt : null,
      error: t.error || null, result: compactResult(t.result),
    })),
    report,
    summary,
    artifacts: Object.keys(runtime.project.artifacts),
  };
  runtime.emit({ type: "agent:done", result });
  if (onEvent) { try { onEvent({ type: "agent:done", result }); } catch { /* ignore */ } }
  return result;
}
