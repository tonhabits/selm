import test from "node:test";
import assert from "node:assert/strict";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";

test("web server serves UI and API end-to-end", async () => {
  const rt = new SelmRuntime({ name: "Web Test", sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const html = await fetch(base + "/").then((r) => r.text());
    assert.ok(html.includes("SELM"));
    assert.ok(html.includes("modules-ai"));
    const state = await fetch(base + "/api/state").then((r) => r.json());
    assert.equal(state.project, "Web Test");
    assert.equal(state.bridges.sketchup.online, false);
    const tool = await fetch(base + "/api/tool", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "selm.house.layout", args: { w: 10000, d: 8000, bedrooms: 2 } }),
    }).then((r) => r.json());
    assert.equal(tool.ok, true);
    const svg = await fetch(base + "/api/export/plan.svg").then((r) => r.text());
    assert.ok(svg.includes("<svg"));
    const dxf = await fetch(base + "/api/export/design.dxf").then((r) => r.text());
    assert.ok(dxf.includes("SECTION"));
    await fetch(base + "/api/reset", { method: "POST" });
    const agent = await fetch(base + "/api/agent/run", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: "Buat rumah 2 kamar 10x8 meter dengan atap gable dan jalan 6m" }),
    }).then((r) => r.json());
    assert.equal(agent.ok, true);
    assert.equal(agent.summary.floorAreaM2, 80);
    const design = await fetch(base + "/api/design").then((r) => r.json());
    assert.ok(design.elements.length > 10);
  } finally {
    server.close();
  }
});
