import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { createMcpHandler, startMcpHttp } from "../src/mcp/server.js";
import { planFromText } from "../src/agent/planner.js";

test("planner builds parallel task graph", () => {
  const rt = new SelmRuntime({ name: "Plan Test" });
  const plan = planFromText("Buat rumah 2 kamar 10x8 meter dengan atap gable, jalan 6m, analisis cahaya matahari, render, export dxf", rt);
  assert.ok(plan.tasks.length >= 6);
  const house = plan.tasks.find((t) => t.tool === "selm.house.layout");
  const road = plan.tasks.find((t) => t.tool === "selm.road.add");
  const roof = plan.tasks.find((t) => t.tool === "selm.roof.add");
  const verify = plan.tasks.find((t) => t.tool === "selm.design.verify");
  assert.ok(house && road && roof && verify);
  assert.equal(house.args.w, 10000);
  assert.equal(house.args.d, 8000);
  assert.equal(house.args.bedrooms, 2);
  assert.equal(road.args.width, 6000);
  assert.ok(roof.dependsOn.includes(house.id));
  assert.ok(verify.dependsOn.includes(house.id));
});

test("agent runs tasks in parallel and produces verified artifacts", async () => {
  const rt = new SelmRuntime({ name: "Agent Test" });
  const res = await rt.runTool("selm.agent.run", {
    text: "Buat rumah 2 kamar 10x8 meter dengan atap gable, jalan 6m, tangga, kolom, furnitur, analisis cahaya matahari, render, konsep, animasi, export dxf",
  });
  assert.equal(res.ok, true);
  assert.ok(res.tasks.every((t) => t.status === "done"));
  assert.equal(res.report.ok, true);
  assert.equal(res.summary.floorAreaM2, 80);
  assert.ok(res.summary.counts.wall >= 6);
  assert.equal(res.summary.counts.roof, 1);
  assert.equal(res.summary.counts.road, 1);
  assert.equal(res.summary.counts.sunlight, 1);
  assert.ok(res.artifacts.includes("plan"));
  assert.ok(res.artifacts.includes("dxf"));
  assert.ok(res.artifacts.includes("animation"));
  assert.ok(res.artifacts.includes("concepts"));
  const overlaps = res.tasks.some((a, i) => res.tasks.some((b, j) => i !== j && a.startedAt < b.endedAt && b.startedAt < a.endedAt));
  assert.ok(overlaps, "expected at least two tasks to overlap in time");
});

test("MCP handler supports initialize, tools/list, tools/call, resources", async () => {
  const rt = new SelmRuntime({ name: "MCP Test" });
  const handle = createMcpHandler(rt);
  const init = await handle({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2024-11-05" } });
  assert.equal(init.result.protocolVersion, "2024-11-05");
  assert.equal(init.result.serverInfo.name, "selm");
  const list = await handle({ jsonrpc: "2.0", id: 2, method: "tools/list" });
  const names = list.result.tools.map((t) => t.name);
  assert.ok(names.includes("selm.agent.run"));
  assert.ok(names.includes("selm.sketchup.sync"));
  assert.ok(names.includes("selm.sunlight.analyze"));
  const call = await handle({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "selm.house.layout", arguments: { w: 10000, d: 8000, bedrooms: 2 } } });
  assert.equal(call.result.isError, false);
  const payload = JSON.parse(call.result.content[0].text);
  assert.equal(payload.ok, true);
  const res = await handle({ jsonrpc: "2.0", id: 4, method: "resources/read", params: { uri: "selm://project/summary" } });
  const summary = JSON.parse(res.result.contents[0].text);
  assert.equal(summary.summary.floorAreaM2, 80);
});

test("MCP HTTP endpoint responds", async () => {
  const rt = new SelmRuntime({ name: "MCP HTTP" });
  const { server, port } = await startMcpHttp(rt, { port: 0 });
  try {
    const health = await fetch(`http://127.0.0.1:${port}/health`).then((r) => r.json());
    assert.equal(health.ok, true);
    const res = await fetch(`http://127.0.0.1:${port}/mcp`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }).then((r) => r.json());
    assert.ok(res.result.tools.length > 20);
  } finally {
    server.close();
  }
});
