import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

import { buildParametricDesign } from "../src/core/parametric.js";
import { buildWalkthroughScene, walkthroughHTML } from "../src/core/walkthrough.js";
import { exportDesign, EXPORT_FORMATS } from "../src/core/formats.js";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";

function demoDesign() {
  return buildParametricDesign({ w: 10000, d: 8000, bedrooms: 2, bathrooms: 1, roofType: "gable", road: true, stair: true, columns: true, furniture: true, sunlight: false }).design;
}

test("walkthrough scene: walls, doors, colliders and door gaps", () => {
  const scene = buildWalkthroughScene(demoDesign());
  assert.equal(scene.walls.length, 17);
  assert.equal(scene.doors.length, 4);
  assert.equal(scene.labels.length, 5);
  assert.equal(scene.floors.length, 5);
  assert.ok(scene.solids.length > 50);
  assert.ok(scene.colliders.length > 20);
  for (const d of scene.doors) {
    assert.ok(d.width >= 700, `door width ${d.width}`);
    assert.ok(d.height >= 2000, `door height ${d.height}`);
    for (const c of scene.colliders) {
      if (c.aabb) continue;
      const vx = c.x2 - c.x1, vy = c.y2 - c.y1;
      const L2 = vx * vx + vy * vy;
      const t = L2 > 0 ? Math.max(0, Math.min(1, ((d.cx - c.x1) * vx + (d.cy - c.y1) * vy) / L2)) : 0;
      const px = c.x1 + vx * t, py = c.y1 + vy * t;
      const dist = Math.hypot(d.cx - px, d.cy - py);
      assert.ok(dist > 200, `door ${d.cx},${d.cy} blocked by collider at ${px},${py} (dist ${dist.toFixed(1)})`);
    }
  }
});

test("walkthrough HTML: WebGL first-person engine, HUD, minimap, auto-tour API", () => {
  const design = demoDesign();
  const html = walkthroughHTML(design);
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(html.includes("getContext(\"webgl2\""));
  assert.ok(html.includes("window.__walkthrough"));
  assert.ok(html.includes("setTime: function"));
  assert.ok(html.includes("buildTour"));
  assert.ok(html.includes("drawMinimap"));
  assert.ok(html.includes("requestPointerLock"));
  assert.ok(html.includes("KeyW") && html.includes("KeyA") && html.includes("KeyS") && html.includes("KeyD"));
  assert.ok(html.includes("Auto tour"));
  assert.ok(html.includes("first-person walkthrough"));
  assert.ok(html.includes('id="room-jump"'), "room jump bar present");
  assert.ok(html.includes("SCENE.rooms"), "room teleport uses scene rooms");
  assert.ok(html.includes("URLSearchParams"), "room deep link parsed from query");
  const m = html.match(/var SCENE = (\{.*?\});\n/s);
  assert.ok(m, "embedded scene JSON");
  const scene = JSON.parse(m[1]);
  assert.equal(scene.doors.length, 4);
  assert.equal(scene.labels.length, 5);
});

test("walkthrough export format, tool and CLI", async () => {
  assert.ok(EXPORT_FORMATS.includes("walkthrough.html"));
  const design = demoDesign();
  const out = await exportDesign(design, "walkthrough.html");
  assert.equal(out.ok, true);
  assert.equal(out.mime, "text/html");
  assert.ok(out.filename.endsWith("-walkthrough.html"));
  assert.ok(out.bytes > 20000);
  const rt = new SelmRuntime({ name: "Walkthrough Test", demo: true });
  const res = await rt.runTool("selm.walkthrough", {});
  assert.equal(res.ok, true);
  assert.ok(res.bytes > 20000);
  assert.equal(res.rooms, 5);
  assert.ok(res.doors >= 4);
  const dir = await mkdtemp(join(tmpdir(), "selm-walk-"));
  const cli = JSON.parse(execFileSync(process.execPath, ["src/cli.js", "walkthrough", "--out", join(dir, "walk.html")], { encoding: "utf8", timeout: 60000 }));
  assert.equal(cli.ok, true);
  const html = await readFile(join(dir, "walk.html"), "utf8");
  assert.ok(html.includes("window.__walkthrough"));
});

test("web server serves /api/export/walkthrough.html", async () => {
  const rt = new SelmRuntime({ name: "Walkthrough Web", demo: true });
  const { server, port } = await startWebServer(rt, { port: 0 });
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/export/walkthrough.html`);
    assert.equal(res.status, 200);
    assert.ok((res.headers.get("content-type") || "").includes("text/html"));
    const html = await res.text();
    assert.ok(html.includes("window.__walkthrough"));
    assert.ok(html.includes("getContext(\"webgl2\""));
    const ui = await (await fetch(`http://127.0.0.1:${port}/`)).text();
    assert.ok(ui.includes("data-tab=\"walkthrough\""));
    assert.ok(ui.includes("walkthrough-frame"));
  } finally {
    await new Promise((r) => server.close(r));
  }
});
