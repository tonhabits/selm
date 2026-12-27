import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDesign, designSummary, serializeDesign, deserializeDesign } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { buildSchedule, DEFAULT_RATES } from "../core/schedule.js";
import { DEFAULT_PARAMS } from "../core/parametric.js";
import { buildTools } from "./tools.js";
import { loadNanoModel } from "../nano/store.js";

export class SelmRuntime {
  constructor({ name = "SELM Project", dataDir = join(process.cwd(), "data"), sketchupUrl, autocadDir } = {}) {
    this.dataDir = dataDir;
    this.sketchupUrl = sketchupUrl;
    this.autocadDir = autocadDir;
    this.project = {
      name,
      design: createDesign({ name }),
      artifacts: {},
      history: [],
      schedule: null,
      scheduleFingerprint: null,
      params: { ...DEFAULT_PARAMS },
      rates: { ...DEFAULT_RATES },
      createdAt: new Date().toISOString(),
    };
    this.listeners = new Set();
    this.tools = new Map();
    this.nano = null;
    for (const t of buildTools(this)) this.tools.set(t.name, t);
  }

  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(ev) {
    const e = { ts: Date.now(), ...ev };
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

  summary() {
    const schedule = this.ensureSchedule();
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
      savedAt: new Date().toISOString(),
      design: this.project.design,
      params: this.project.params,
      rates: this.project.rates,
      artifacts: Object.keys(this.project.artifacts),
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
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.project.artifacts = {};
    this.emit({ type: "project:loaded", path });
    return { ok: true, path, summary: designSummary(this.project.design) };
  }
}
