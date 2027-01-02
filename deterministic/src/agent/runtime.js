import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDesign, designSummary, serializeDesign, deserializeDesign, DESIGN_STAMP } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { buildSchedule, DEFAULT_RATES } from "../core/schedule.js";
import { DEFAULT_PARAMS, buildParametricDesign } from "../core/parametric.js";
import { computeTakeoff } from "../core/takeoff.js";
import { buildGantt, cashflow } from "../core/gantt.js";
import { snapshotDesign, diffDesigns, designHash } from "../core/diff.js";
import { buildTools } from "./tools.js";
import { loadNanoModel } from "../nano/store.js";

export class SelmRuntime {
  constructor({ name = "SELM Project", dataDir = join(process.cwd(), "data"), sketchupUrl, autocadDir, demo = false, demoParams = null } = {}) {
    this.dataDir = dataDir;
    this.sketchupUrl = sketchupUrl;
    this.autocadDir = autocadDir;
    this.project = {
      name,
      design: createDesign({ name }),
      artifacts: {},
      history: [],
      versions: [],
      schedule: null,
      scheduleFingerprint: null,
      params: { ...DEFAULT_PARAMS },
      rates: { ...DEFAULT_RATES },
      createdAt: DESIGN_STAMP,
    };
    this.listeners = new Set();
    this.tools = new Map();
    this.nano = null;
    if (demo) this.loadDemo(demoParams || {});
    for (const t of buildTools(this)) this.tools.set(t.name, t);
  }

  loadDemo(params = {}) {
    const { design, params: p } = buildParametricDesign({ ...DEFAULT_PARAMS, ...params }, { name: this.project.name });
    this.project.design = design;
    this.project.params = p;
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.emit({ type: "project:demo", name: this.project.name });
    return design;
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(ev) {
    const e = { ts: Date.parse(DESIGN_STAMP), ...ev };
    for (const fn of this.listeners) {
      try { fn(e); } catch { /* listener errors are isolated */ }
    }
    return e;
  }

  async runTool(name, args = {}) {
    const t = this.tools.get(name);
    if (!t) throw new Error(`Unknown tool: ${name}`);
    this.emit({ type: "tool:start", tool: name, args });
    try {
      const res = await t.handler(args);
      this.emit({ type: "tool:done", tool: name });
      return res;
    } catch (e) {
      this.emit({ type: "tool:error", tool: name, error: String(e.message || e) });
      throw e;
    }
  }

  listTools() {
    return [...this.tools.values()].map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
  }

  reset(name = this.project.name) {
    this.project.design = createDesign({ name });
    this.project.artifacts = {};
    this.project.history = [];
    this.project.versions = [];
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.project.params = { ...DEFAULT_PARAMS };
    this.emit({ type: "project:reset", name });
    return this.project.design;
  }

  setArtifact(key, value) {
    this.project.artifacts[key] = value;
    this.emit({ type: "artifact", key });
    return value;
  }

  designFingerprint() {
    const d = this.project.design;
    return JSON.stringify({
      e: d.elements.map((e) => (e.type === "sunlight"
        ? [e.id, e.type]
        : [e.id, e.type, e.material, e.phase || null, e.params, (e.solids || []).length])),
      m: d.materials,
    });
  }

  ensureSchedule() {
    const fp = this.designFingerprint();
    if (!this.project.schedule || this.project.scheduleFingerprint !== fp) {
      this.rebuildSchedule();
    }
    return this.project.schedule;
  }

  rebuildSchedule({ startDate, durationDays, rates } = {}) {
    if (rates) this.project.rates = { ...this.project.rates, ...rates };
    const prev = this.project.schedule;
    this.project.schedule = buildSchedule(this.project.design, {
      startDate: startDate || prev?.startDate || "2026-01-05",
      durationDays: durationDays ?? prev?.durationDays ?? 120,
      rates: this.project.rates,
    });
    this.project.scheduleFingerprint = this.designFingerprint();
    return this.project.schedule;
  }

  takeoff() {
    return computeTakeoff(this.project.design, { rates: this.project.rates });
  }

  /** Cache of design-derived results (summary, report, takeoff, gantt, cashflow).
   *  Keyed by design fingerprint + rates so repeated polls of /api/state do no recompute. */
  derived() {
    const fp = this.designFingerprint();
    const key = `${fp}::${JSON.stringify(this.project.rates)}`;
    const c = this._derived;
    if (c && c.key === key) return c.value;
    const schedule = this.ensureSchedule();
    const value = {
      summary: designSummary(this.project.design),
      report: verifyDesign(this.project.design),
      takeoff: computeTakeoff(this.project.design, { rates: this.project.rates }),
      gantt: buildGantt(schedule),
      cashflow: cashflow(schedule),
      schedule,
    };
    this._derived = { key, value };
    return value;
  }

  gantt() {
    return buildGantt(this.ensureSchedule());
  }

  cashflow() {
    return cashflow(this.ensureSchedule());
  }

  snapshot(label = "") {
    const snap = snapshotDesign(this.project.design, label, { seq: this.project.versions.length });
    this.project.versions.push(snap);
    if (this.project.versions.length > 30) this.project.versions = this.project.versions.slice(-30);
    this.emit({ type: "version:snapshot", id: snap.id, label: snap.label });
    return { id: snap.id, label: snap.label, at: snap.at, hash: snap.hash, summary: snap.summary };
  }

  listVersions() {
    return this.project.versions.map((v) => ({ id: v.id, label: v.label, at: v.at, hash: v.hash, summary: v.summary }));
  }

  diffWithVersion(id) {
    const snap = this.project.versions.find((v) => v.id === id);
    if (!snap) throw new Error(`Version not found: ${id}`);
    return { version: { id: snap.id, label: snap.label, at: snap.at }, ...diffDesigns(snap.design, this.project.design) };
  }

  restoreVersion(id) {
    const snap = this.project.versions.find((v) => v.id === id);
    if (!snap) throw new Error(`Version not found: ${id}`);
    this.project.design = JSON.parse(JSON.stringify(snap.design));
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.emit({ type: "version:restore", id });
    return { ok: true, restored: id, summary: designSummary(this.project.design) };
  }

  summary() {
    const schedule = this.ensureSchedule();
    const takeoff = this.takeoff();
    const gantt = buildGantt(schedule);
    const cf = cashflow(schedule);
    return {
      project: this.project.name,
      design: designSummary(this.project.design),
      report: verifyDesign(this.project.design),
      artifacts: Object.keys(this.project.artifacts),
      schedule: {
        startDate: schedule.startDate,
        durationDays: schedule.durationDays,
        endDate: schedule.endDate,
        totalCost: schedule.totalCost,
        costByPhase: schedule.costByPhase,
        costByMaterial: schedule.costByMaterial,
        phases: schedule.phases,
      },
      takeoff: takeoff.totals,
      gantt: { rows: gantt.rows.length, dependencies: gantt.dependencies.length, criticalIds: gantt.criticalIds.length },
      cashflow: { total: cf.total, peakDay: cf.peakDay, peakCost: cf.peakCost, weeks: cf.weekly.length },
      versions: this.project.versions.length,
      designHash: designHash(this.project.design),
      params: this.project.params,
      rates: this.project.rates,
    };
  }

  async getNano() {
    if (this.nano) return this.nano;
    this.nano = await loadNanoModel();
    return this.nano;
  }

  async save() {
    const slug = (this.project.name || "selm").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "selm";
    const dir = join(this.dataDir, "projects");
    await mkdir(dir, { recursive: true });
    const payload = {
      name: this.project.name,
      createdAt: this.project.createdAt,
      savedAt: DESIGN_STAMP,
      design: this.project.design,
      params: this.project.params,
      rates: this.project.rates,
      artifacts: Object.keys(this.project.artifacts),
      versions: this.project.versions.slice(-10),
    };
    const path = join(dir, `${slug}.json`);
    await writeFile(path, JSON.stringify(payload, null, 2), "utf8");
    this.emit({ type: "project:saved", path });
    return { ok: true, path, bytes: Buffer.byteLength(JSON.stringify(payload)) };
  }

  async load(nameOrPath) {
    const slug = String(nameOrPath).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const path = nameOrPath.endsWith(".json") ? nameOrPath : join(this.dataDir, "projects", `${slug}.json`);
    const raw = await readFile(path, "utf8");
    const payload = JSON.parse(raw);
    this.project.name = payload.name || this.project.name;
    this.project.design = deserializeDesign(payload.design);
    if (payload.params) this.project.params = { ...DEFAULT_PARAMS, ...payload.params };
    if (payload.rates) this.project.rates = { ...DEFAULT_RATES, ...payload.rates };
    this.project.versions = Array.isArray(payload.versions) ? payload.versions : [];
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.project.artifacts = {};
    this.emit({ type: "project:loaded", path });
    return { ok: true, path, summary: designSummary(this.project.design) };
  }
}
