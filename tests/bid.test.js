import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, access } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { buildNRM1CostPlan, DEFAULT_ON_COSTS } from "../src/core/nrm1.js";
import { buildTakeoff } from "../src/core/takeoff.js";
import { buildCashFlow } from "../src/core/cashflow.js";
import { buildEarnedValue } from "../src/core/earned-value.js";
import { designSummary } from "../src/core/design-graph.js";
import { DECK_SLIDES, buildBidProposal, bidToHTML, bidToJSON, bidForRuntime } from "../src/core/bid.js";

async function houseRuntime(name = "Bid Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-bid-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000 });
  return rt;
}

function buildFromRuntime(rt, opts = {}) {
  const schedule = rt.ensureSchedule();
  const design = rt.project.design;
  const summary = designSummary(design);
  const nrm1 = buildNRM1CostPlan(schedule, { onCosts: rt.project.onCosts || DEFAULT_ON_COSTS, areaM2: summary.floorAreaM2 });
  const takeoff = buildTakeoff(design, schedule);
  const cashflow = buildCashFlow(schedule);
  const earnedValue = buildEarnedValue(schedule, { day: 60, baseline: rt.project.baseline || null });
  const proposal = buildBidProposal(schedule, {
    nrm1, takeoff, cashflow, earnedValue,
    areaM2: summary.floorAreaM2,
    marginPct: 12,
    projectName: "752 Demo",
    design, summary,
    ...opts,
  });
  return { proposal, nrm1, takeoff, cashflow, earnedValue, schedule };
}

test("buildBidProposal invariants and reviewer reference numbers", async () => {
  const rt = await houseRuntime();
  const { proposal, nrm1, earnedValue, schedule } = buildFromRuntime(rt);
  assert.equal(proposal.headline.projectName, "752 Demo");
  assert.equal(proposal.totals.baseCost, 48913200);
  assert.equal(nrm1.baseCost, 48913200);
  assert.equal(proposal.totals.projectCost, nrm1.projectCost);
  assert.equal(proposal.totals.projectCost, 58206708);
  assert.equal(proposal.totals.marginPct, 12);
  assert.equal(proposal.totals.margin, 6984805);
  assert.equal(proposal.totals.bidPrice, 65191513);
  assert.equal(proposal.totals.bidPrice, proposal.totals.projectCost + proposal.totals.margin);
  assert.equal(proposal.headline.bidPrice, 65191513);
  assert.equal(proposal.headline.areaM2, 80);
  assert.equal(proposal.headline.perM2, 814894);
  assert.equal(proposal.headline.durationDays, 120);
  assert.equal(proposal.headline.startDate, "2026-01-05");
  assert.equal(proposal.headline.endDate, "2026-05-05");
  assert.equal(proposal.headline.activities, 27);
  assert.equal(proposal.costplan.count, 14);
  assert.equal(proposal.costplan.rows.length, 14);
  assert.equal(proposal.programme.activities, 27);
  assert.equal(proposal.programme.phases.length, 4);
  assert.equal(typeof proposal.programme.criticalCount, "number");
  assert.equal(proposal.cashflow.buckets, 12);
  assert.equal(proposal.cashflow.points.length, 13);
  assert.equal(proposal.cashflow.peak, 48913200);
  assert.equal(proposal.evm.day, 60);
  assert.equal(proposal.evm.bac, 48913200);
  assert.equal(proposal.evm.pv, 48403440);
  assert.equal(proposal.evm.ev, 48403440);
  assert.equal(proposal.evm.ac, 48403440);
  assert.equal(proposal.evm.spi, 1);
  assert.equal(proposal.evm.cpi, 1);
  assert.equal(proposal.evm.etc, 509760);
  assert.deepEqual(proposal.slideIds, DECK_SLIDES);
  assert.equal(proposal.slideIds.length, 10);
  assert.equal(proposal.scope.elements, 27);
  assert.equal(proposal.scope.solids, 42);
  assert.equal(proposal.scope.floorAreaM2, 80);
  assert.equal(proposal.scope.wallAreaGrossM2, 185.36);
  assert.ok(proposal.takeoff.byType.length >= 2);
  assert.equal(proposal.takeoff.totalCost, schedule.totalCost);
  const fromRuntime = bidForRuntime(rt, { marginPct: 12, projectName: "752 Demo" });
  assert.equal(fromRuntime.totals.bidPrice, 65191513);
  assert.equal(fromRuntime.evm.day, 60);
  assert.equal(fromRuntime.evm.etc, earnedValue.etc);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("buildBidProposal is deterministic and hash changes with marginPct", async () => {
  const rt = await houseRuntime();
  const a = buildFromRuntime(rt).proposal;
  const b = buildFromRuntime(rt).proposal;
  assert.equal(a.hash, b.hash);
  assert.match(a.hash, /^[0-9a-f]{12}$/);
  const c = buildFromRuntime(rt, { marginPct: 15 }).proposal;
  assert.notEqual(a.hash, c.hash);
  assert.notEqual(a.totals.bidPrice, c.totals.bidPrice);
  assert.equal(c.totals.bidPrice, c.totals.projectCost + c.totals.margin);
  assert.deepEqual(bidToJSON(a), a);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("options included add to bidPriceWithOptions without changing headline bidPrice", async () => {
  const rt = await houseRuntime();
  const opts = [
    { id: "o1", name: "Floor tile upgrade", costIdr: 1000000, included: true },
    { id: "o2", name: "Landscape extras", costIdr: 500000, included: false },
  ];
  const p = buildFromRuntime(rt, { options: opts }).proposal;
  assert.equal(p.headline.bidPrice, 65191513);
  assert.equal(p.totals.bidPrice, 65191513);
  assert.equal(p.totals.optionsTotal, 1000000);
  assert.equal(p.totals.bidPriceWithOptions, 66191513);
  assert.equal(p.options.length, 2);
  assert.equal(p.options[0].included, true);
  assert.equal(p.options[1].included, false);
  const none = buildFromRuntime(rt, { options: [{ id: "o1", name: "X", costIdr: 1000000, included: false }] }).proposal;
  assert.equal(none.totals.optionsTotal, 0);
  assert.equal(none.totals.bidPriceWithOptions, none.totals.bidPrice);
  const both = buildFromRuntime(rt, { options: [opts[0], { ...opts[1], included: true }] }).proposal;
  assert.equal(both.totals.optionsTotal, 1500000);
  assert.equal(both.totals.bidPriceWithOptions, 66691513);
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("bidToHTML produces a standalone 10-slide deck with navigation, print CSS and no external URLs", async () => {
  const rt = await houseRuntime();
  const p = buildFromRuntime(rt, {
    options: [{ id: "o1", name: "Floor tile upgrade", costIdr: 1000000, included: true }],
    risks: [{ name: "Weather delay", severity: "warn", note: "Allow 5 days float" }],
  }).proposal;
  const html = bidToHTML(p, { title: "752 Demo — Bid" });
  assert.equal((html.match(/<section class="slide" data-slide="/g) || []).length, 10);
  for (const id of DECK_SLIDES) assert.ok(html.includes(`data-slide="${id}"`), `missing slide ${id}`);
  assert.ok(html.indexOf('data-slide="cover"') < html.indexOf('data-slide="options"'));
  assert.ok(html.includes("Prev") && html.includes("Next"));
  assert.ok(html.includes("ArrowLeft") && html.includes("ArrowRight"));
  assert.ok(html.includes("@media print"));
  assert.ok(html.includes("page-break-after"));
  assert.ok(html.includes("1/10"));
  assert.ok(!html.includes("http://") && !html.includes("https://"), "deck must be self-contained without external URLs");
  assert.ok(html.includes("752 Demo"));
  assert.ok(html.includes("65.191.513"));
  assert.ok(html.includes("814.894"));
  assert.ok(html.includes(p.hash));
  assert.ok(html.includes("Floor tile upgrade"));
  assert.ok(html.includes("Weather delay"));
  assert.ok(html.includes("VAT"));
  assert.ok(html.includes("opt-toggle"));
  assert.ok(html.includes("bid-total-with-options"));
  await rm(rt.dataDir, { recursive: true, force: true });
});

test("bid API: /api/bid, /api/export/bid.html, POST /api/bid/option validation and UI markup", async () => {
  const rt = await houseRuntime("Bid Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const bid = await fetch(`${base}/api/bid`).then((r) => r.json());
    assert.equal(bid.headline.bidPrice, 65191513);
    assert.equal(bid.headline.perM2, 814894);
    assert.equal(bid.totals.projectCost, 58206708);
    assert.equal(bid.slideIds.length, 10);
    const htmlRes = await fetch(`${base}/api/export/bid.html`);
    assert.equal(htmlRes.status, 200);
    assert.ok((htmlRes.headers.get("content-type") || "").includes("text/html"));
    assert.ok((htmlRes.headers.get("content-disposition") || "").includes("selm-bid-proposal.html"));
    const html = await htmlRes.text();
    assert.equal((html.match(/<section class="slide" data-slide="/g) || []).length, 10);
    assert.ok(!html.includes("http://") && !html.includes("https://"));
    const badName = await fetch(`${base}/api/bid/option`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "", costIdr: 100000 }),
    });
    assert.equal(badName.status, 400);
    assert.equal((await badName.json()).ok, false);
    const badCost = await fetch(`${base}/api/bid/option`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "Bad", costIdr: -1 }),
    });
    assert.equal(badCost.status, 400);
    const good = await fetch(`${base}/api/bid/option`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "o1", name: "Floor tile", costIdr: 1000000, included: true }),
    });
    assert.equal(good.status, 200);
    const goodJson = await good.json();
    assert.equal(goodJson.ok, true);
    assert.equal(goodJson.option.included, true);
    const bid2 = await fetch(`${base}/api/bid`).then((r) => r.json());
    assert.equal(bid2.options.length, 1);
    assert.equal(bid2.options[0].name, "Floor tile");
    assert.equal(bid2.totals.optionsTotal, 1000000);
    assert.equal(bid2.totals.bidPriceWithOptions, 66191513);
    const toggle = await fetch(`${base}/api/bid/option`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "o1", name: "Floor tile", costIdr: 1000000, included: false }),
    });
    assert.equal(toggle.status, 200);
    const bid3 = await fetch(`${base}/api/bid`).then((r) => r.json());
    assert.equal(bid3.totals.optionsTotal, 0);
    assert.equal(bid3.totals.bidPriceWithOptions, 65191513);
    const tool = await rt.runTool("selm.bid.build", { marginPct: 12, projectName: "Tool Bid" });
    assert.equal(tool.headline.bidPrice, 65191513);
    const deck = await rt.runTool("selm.bid.deck", { marginPct: 12, projectName: "Tool Bid" });
    assert.equal(deck.ok, true);
    assert.ok(deck.htmlLength > 5000);
    assert.match(deck.hash, /^[0-9a-f]{12}$/);
    await access(deck.path);
    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-bid"));
    assert.ok(pageHtml.includes("btn-bid-build"));
    assert.ok(pageHtml.includes("link-bid-html"));
    assert.ok(pageHtml.includes("/api/export/bid.html"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadBidCard"));
    assert.ok(appJs.includes("buildBidDeck"));
    assert.ok(appJs.includes("toggleBidOption"));
    const core = await fetch(`${base}/core/bid.js`);
    assert.equal(core.status, 200);
    assert.ok((await core.text()).includes("buildBidProposal"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
