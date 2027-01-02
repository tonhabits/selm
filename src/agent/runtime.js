import { mkdir, writeFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import { createDesign, designSummary, serializeDesign, deserializeDesign } from "../core/design-graph.js";
import { verifyDesign } from "../core/verify.js";
import { buildSchedule, DEFAULT_RATES } from "../core/schedule.js";
import { normalizeLinks, applyScheduleLinks, scheduleLinkSummary, validateScheduleLinks } from "../core/schedule-link.js";
import { REVIEW_AUDIT_DEFAULTS, appendAuditEvent, auditSummary } from "../core/review-audit.js";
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
      scheduleOverrides: {},
      params: { ...DEFAULT_PARAMS },
      rates: { ...DEFAULT_RATES },
      onCosts: { prelims: 10, overheads: 5, risk: 4 },
      evmOverrides: {},
      baseline: null,
      sheetReview: {},
      externalActivities: [],
      bidOptions: [],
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
    this.project.scheduleOverrides = {};
    this.project.evmOverrides = {};
    this.project.sheetReview = {};
    this.project.externalActivities = [];
    this.project.bidOptions = [];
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
    const schedule = buildSchedule(this.project.design, {
      startDate: startDate || prev?.startDate || "2026-01-05",
      durationDays: durationDays ?? prev?.durationDays ?? 120,
      rates: this.project.rates,
    });
    const overrides = this.project.scheduleOverrides || {};
    for (const el of schedule.elements) {
      const o = overrides[el.id];
      if (!o) continue;
      const start = Math.max(0, Math.min(schedule.durationDays - 1, Math.round(Number(o.startDay))));
      const end = Math.max(start + 1, Math.min(schedule.durationDays, Math.round(Number(o.endDay))));
      el.startDay = start;
      el.endDay = end;
    }
    const evm = this.project.evmOverrides || {};
    for (const el of schedule.elements) {
      const o = evm[el.id];
      if (!o) continue;
      if (o.progress !== undefined) el.progress = o.progress;
      if (o.actualCost !== undefined) el.actualCost = o.actualCost;
    }
    this.project.schedule = schedule;
    this.project.scheduleFingerprint = this.designFingerprint();
    return this.project.schedule;
  }

  updateScheduleActivity(id, startDay, endDay) {
    const schedule = this.ensureSchedule();
    const el = schedule.elements.find((e) => e.id === id);
    if (!el) throw new Error(`Unknown activity: ${id}`);
    const dur = schedule.durationDays;
    const start = Math.max(0, Math.min(dur - 1, Math.round(Number(startDay))));
    const end = Math.max(start + 1, Math.min(dur, Math.round(Number(endDay))));
    this.project.scheduleOverrides[id] = { startDay: start, endDay: end };
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    return this.ensureSchedule();
  }

  scheduleLinks() {
    const links = this.project.artifacts["schedule-links"];
    return Array.isArray(links) ? links : [];
  }

  applyScheduleLinksState(links) {
    const schedule = this.ensureSchedule();
    const norm = normalizeLinks(links);
    const validation = validateScheduleLinks(schedule, norm);
    if (!validation.ok) throw new Error(validation.issues.join("; "));
    const prevIds = new Set(this.scheduleLinks().flatMap((l) => Array.isArray(l.elementIds) ? l.elementIds : []));
    const nextIds = new Set(norm.flatMap((l) => l.elementIds));
    const overrides = this.project.scheduleOverrides || (this.project.scheduleOverrides = {});
    for (const id of prevIds) if (!nextIds.has(id)) delete overrides[id];
    const appliedRes = applyScheduleLinks(schedule, norm);
    for (const a of appliedRes.applied) overrides[a.elementId] = { startDay: a.startDay, endDay: a.endDay };
    this.setArtifact("schedule-links", norm);
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    const nextSchedule = this.ensureSchedule();
    return {
      links: norm,
      applied: appliedRes.applied,
      skipped: appliedRes.skipped,
      summary: scheduleLinkSummary(nextSchedule, norm),
      validation,
    };
  }

  clearScheduleLinks() {
    const prev = this.scheduleLinks();
    const overrides = this.project.scheduleOverrides || {};
    for (const id of new Set(prev.flatMap((l) => Array.isArray(l.elementIds) ? l.elementIds : []))) delete overrides[id];
    this.setArtifact("schedule-links", []);
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    const schedule = this.ensureSchedule();
    return { cleared: prev.length, links: [], summary: scheduleLinkSummary(schedule, []) };
  }

  bcfImports() {
    const list = this.project.artifacts["bcf-import"];
    return Array.isArray(list) ? list : [];
  }

  setBcfImports(topics) {
    return this.setArtifact("bcf-import", Array.isArray(topics) ? topics : []);
  }

  clearBcfImports() {
    const prev = this.bcfImports();
    this.setArtifact("bcf-import", []);
    return { cleared: prev.length, topics: [] };
  }

  stepImports() {
    const list = this.project.artifacts["step-import"];
    return Array.isArray(list) ? list : [];
  }

  setStepImports(products) {
    return this.setArtifact("step-import", Array.isArray(products) ? products : []);
  }

  clearStepImports() {
    const prev = this.stepImports();
    this.setArtifact("step-import", []);
    return { cleared: prev.length, products: [] };
  }

  nurbsLite() {
    const list = this.project.artifacts["nurbs-lite"];
    return Array.isArray(list) ? list : [];
  }

  setNurbsLite(entries) {
    return this.setArtifact("nurbs-lite", Array.isArray(entries) ? entries : []);
  }

  clearNurbsLite() {
    const prev = this.nurbsLite();
    this.setArtifact("nurbs-lite", []);
    return { cleared: prev.length, entries: [] };
  }

  planRecognition() {
    const a = this.project.artifacts["plan-recognition"];
    return a && typeof a === "object" && !Array.isArray(a) ? a : null;
  }

  setPlanRecognition(artifact) {
    return this.setArtifact("plan-recognition", artifact && typeof artifact === "object" && !Array.isArray(artifact) ? artifact : null);
  }

  clearPlanRecognition() {
    const prev = this.planRecognition();
    this.setArtifact("plan-recognition", null);
    return { cleared: prev ? 1 : 0, artifact: null };
  }

  geometryKernel() {
    const a = this.project.artifacts["geometry-kernel"];
    return a && typeof a === "object" && !Array.isArray(a) ? a : null;
  }

  setGeometryKernel(artifact) {
    return this.setArtifact("geometry-kernel", artifact && typeof artifact === "object" && !Array.isArray(artifact) ? artifact : null);
  }

  clearGeometryKernel() {
    const prev = this.geometryKernel();
    this.setArtifact("geometry-kernel", null);
    return { cleared: prev ? 1 : 0, artifact: null };
  }

  reviewAuditEvents() {
    const list = this.project.artifacts["review-audit"];
    return Array.isArray(list) ? list : [];
  }

  setReviewAuditEvents(events) {
    return this.setArtifact("review-audit", Array.isArray(events) ? events : []);
  }

  clearReviewAudit() {
    const prev = this.reviewAuditEvents();
    this.setArtifact("review-audit", []);
    return { cleared: prev.length, events: [] };
  }

  appendReviewAuditMany(events, opts = {}) {
    const o = opts && typeof opts === "object" ? opts : {};
    const max = Number.isFinite(Number(o.maxEvents)) ? Math.max(0, Math.floor(Number(o.maxEvents))) : REVIEW_AUDIT_DEFAULTS.maxEvents;
    let current = this.reviewAuditEvents();
    let appended = 0;
    let skipped = 0;
    for (const ev of Array.isArray(events) ? events : []) {
      if (current.length >= max) {
        skipped++;
        continue;
      }
      current = appendAuditEvent(current, ev, o);
      appended++;
    }
    if (appended) this.setReviewAuditEvents(current);
    return { appended, skipped, events: current, summary: auditSummary(current, o) };
  }

  appendReviewAudit(event, opts = {}) {
    const res = this.appendReviewAuditMany([event], opts);
    return {
      appended: res.appended === 1,
      skipped: res.skipped,
      event: res.appended === 1 ? res.events[res.events.length - 1] : null,
      events: res.events,
      summary: res.summary,
    };
  }

  captureBaseline() {
    const schedule = this.ensureSchedule();
    this.project.baseline = {
      capturedAt: new Date().toISOString(),
      startDate: schedule.startDate,
      durationDays: schedule.durationDays,
      totalCost: schedule.totalCost,
      rates: { ...this.project.rates },
      activities: Object.fromEntries(schedule.elements.map((e) => [e.id, { startDay: e.startDay, endDay: e.endDay, cost: e.cost }])),
    };
    this.emit({ type: "baseline:captured" });
    return this.project.baseline;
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
      scheduleOverrides: this.project.scheduleOverrides || {},
      evmOverrides: this.project.evmOverrides || {},
      baseline: this.project.baseline || null,
      sheetReview: this.project.sheetReview || {},
      externalActivities: this.project.externalActivities || [],
      bidOptions: this.project.bidOptions || [],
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
    this.project.scheduleOverrides = payload.scheduleOverrides || {};
    this.project.evmOverrides = payload.evmOverrides || {};
    this.project.baseline = payload.baseline || null;
    this.project.sheetReview = payload.sheetReview || {};
    this.project.externalActivities = payload.externalActivities || [];
    this.project.bidOptions = payload.bidOptions || [];
    this.project.schedule = null;
    this.project.scheduleFingerprint = null;
    this.project.artifacts = {};
    this.emit({ type: "project:loaded", path });
    return { ok: true, path, summary: designSummary(this.project.design) };
  }
}
