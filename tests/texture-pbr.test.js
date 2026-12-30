import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  PBR_MATERIALS, TEXTURE_DEFAULTS, TEXTURE_PATTERNS, ENV_PRESETS, PBR_HONESTY_NOTES,
  patternFactor, textureTile, envMap, pbrSummary, textureToPNG, validatePBR, materialsMTL,
} from "../src/core/texture-pbr.js";

async function houseRuntime(name = "PBR Demo") {
  const rt = new SelmRuntime({ name, dataDir: await mkdtemp(join(tmpdir(), "selm-pbr-")), sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2 });
  return rt;
}

test("PBR_MATERIALS has 11 materials with locked linear albedo, patterns and special properties", () => {
  assert.equal(Object.keys(PBR_MATERIALS).length, 11);
  assert.deepEqual(Object.keys(PBR_MATERIALS), ["brick", "concrete", "wood", "glass", "steel", "asphalt", "grass", "plaster", "tile", "water", "fabric"]);
  const expectedAlbedo = {
    brick: [0.4621, 0.1301, 0.0123, 1],
    concrete: [0.3231, 0.3231, 0.3231, 1],
    wood: [0.2582, 0.1022, 0.0242, 1],
    glass: [0.2122, 0.4508, 0.6654, 1],
    steel: [0.15, 0.1946, 0.2502, 1],
    asphalt: [0.0423, 0.0423, 0.0423, 1],
    grass: [0.0782, 0.2542, 0.0782, 1],
    plaster: [0.807, 0.7454, 0.6308, 1],
    tile: [0.5841, 0.159, 0.0685, 1],
    water: [0.0497, 0.2747, 0.552, 1],
    fabric: [0.1046, 0.15, 0.2747, 1],
  };
  for (const [name, albedo] of Object.entries(expectedAlbedo)) {
    assert.deepEqual(PBR_MATERIALS[name].albedoLinear, albedo, name);
  }
  const expectedPattern = { brick: 1, tile: 2, grass: 3, concrete: 4, asphalt: 4, plaster: 4, wood: 5, glass: 0, steel: 0, water: 0, fabric: 0 };
  for (const [name, pat] of Object.entries(expectedPattern)) {
    assert.equal(PBR_MATERIALS[name].pattern, pat, name);
  }
  assert.equal(PBR_MATERIALS.glass.transmission, 0.92);
  assert.equal(PBR_MATERIALS.glass.opacity, 0.45);
  assert.equal(PBR_MATERIALS.glass.roughness, 0.1);
  assert.equal(PBR_MATERIALS.water.transmission, 0.85);
  assert.equal(PBR_MATERIALS.water.ior, 1.33);
  assert.equal(PBR_MATERIALS.water.opacity, 0.7);
  assert.equal(PBR_MATERIALS.steel.metallic, 0.9);
  assert.equal(PBR_MATERIALS.brick.roughness, 0.9);
  assert.equal(PBR_MATERIALS.brick.category, "masonry");
  assert.equal(TEXTURE_DEFAULTS.SIZE, 64);
  assert.equal(TEXTURE_DEFAULTS.TILE_MM, 2000);
  assert.equal(TEXTURE_DEFAULTS.ENV_WIDTH, 64);
  assert.equal(TEXTURE_DEFAULTS.ENV_HEIGHT, 32);
  assert.deepEqual(TEXTURE_PATTERNS, { 0: "flat", 1: "brick", 2: "tile", 3: "grass", 4: "noise", 5: "wood" });
  assert.deepEqual(Object.keys(ENV_PRESETS), ["day", "dusk", "night"]);
  assert.ok(PBR_HONESTY_NOTES.length >= 3);
});

test("patternFactor matches the 6 patterns x 9 points reference table", () => {
  const points = [[0, 0, 0], [100, 0, 40], [100, 0, 10], [500, 0, 200], [500, 0, 80], [1200, 300, 0], [3000, 3000, 0], [120, 0, 0], [600, 0, 100]];
  const table = {
    0: [1, 1, 1, 1, 1, 1, 1, 1, 1],
    1: [0.7173, 0.9963, 0.9963, 1.0747, 0.6719, 0.6551, 0.7609, 0.7173, 0.9332],
    2: [0.8445, 1.0827, 0.8445, 0.9735, 0.9735, 0.7881, 0.8477, 0.8445, 0.9735],
    3: [1.0458, 1.0458, 1.0458, 1.0059, 1.0059, 1.1618, 0.9447, 1.0458, 1.1116],
    4: [0.9711, 0.9711, 0.9711, 1.022, 1.022, 0.9804, 0.9429, 0.9711, 1.022],
    5: [0.8365, 1.0456, 1.0456, 1.1177, 1.1177, 0.8858, 1.0839, 1.0456, 1.0639],
  };
  for (let p = 0; p <= 5; p++) {
    points.forEach((pt, i) => {
      const got = patternFactor(p, pt);
      assert.ok(Math.abs(got - table[p][i]) <= 1e-4, `pattern ${p} point ${i}: ${got} vs ${table[p][i]}`);
    });
  }
});

test("textureTile gives 64x64 RGBA 16384 B with locked raw hashes, pixels and alpha", () => {
  const expected = {
    brick: ["c02fdaeb9105", [183, 102, 29, 255], [174, 97, 27, 255]],
    concrete: ["18232b5877d2", [152, 152, 152, 255], [154, 154, 154, 255]],
    wood: ["5026d4564d94", [135, 88, 42, 255], [138, 90, 43, 255]],
    glass: ["408ccbb2b033", [127, 179, 213, 115], [127, 179, 213, 115]],
    steel: ["0f11fcd300c1", [108, 122, 137, 255], [108, 122, 137, 255]],
    asphalt: ["dc7de8ef1c46", [57, 57, 57, 255], [58, 58, 58, 255]],
    grass: ["4538a8929614", [81, 141, 81, 255], [81, 141, 81, 255]],
    plaster: ["ad8cb61e1658", [229, 221, 205, 255], [231, 223, 207, 255]],
    tile: ["3dd770c732d3", [173, 95, 63, 255], [202, 112, 75, 255]],
    water: ["7b3592a6d303", [63, 143, 196, 179], [63, 143, 196, 179]],
    fabric: ["6361a7e14ed6", [91, 108, 143, 255], [91, 108, 143, 255]],
  };
  for (const [name, [hash, p0, p32]] of Object.entries(expected)) {
    const tile = textureTile(name);
    assert.equal(tile.ok, undefined);
    assert.equal(tile.name, name);
    assert.equal(tile.width, 64);
    assert.equal(tile.height, 64);
    assert.equal(tile.raw.length, 16384);
    assert.match(tile.hash, /^[0-9a-f]{12}$/);
    assert.equal(tile.hash, hash, name);
    assert.deepEqual(Array.from(tile.raw.slice(0, 4)), p0, `${name} px(0,0)`);
    const off = (32 * 64 + 32) * 4;
    assert.deepEqual(Array.from(tile.raw.slice(off, off + 4)), p32, `${name} px(32,32)`);
    assert.equal(tile.raw[3], name === "glass" ? 115 : name === "water" ? 179 : 255);
    assert.equal(tile.png[0], 0x89);
    assert.equal(tile.png[1], 0x50);
    assert.equal(tile.png[2], 0x4e);
    assert.equal(tile.png[3], 0x47);
    assert.equal(tile.bytes, tile.png.length);
    const again = textureTile(name);
    assert.equal(again.hash, tile.hash);
    assert.ok(tile.png.equals(again.png), `${name} PNG byte-identical`);
  }
  const bad = textureTile("nope");
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "Unknown material: nope");
  const tiny = textureToPNG(1, 1, new Uint8Array([1, 2, 3, 4]));
  assert.deepEqual(Array.from(tiny.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47]);
});

test("envMap locks 3 presets 64x32 with raw hashes, top/mid/bottom pixels and deterministic PNG", () => {
  const expected = {
    day: ["0b5a0e46be25", [123, 176, 238, 255], [219, 234, 248, 255], [156, 153, 145, 255]],
    dusk: ["0433eb99a179", [119, 126, 173, 255], [247, 189, 143, 255], [135, 121, 113, 255]],
    night: ["e1a6bdb26d2e", [41, 51, 82, 255], [88, 96, 128, 255], [58, 58, 67, 255]],
  };
  for (const [preset, [hash, top, mid, bottom]] of Object.entries(expected)) {
    const env = envMap(preset);
    assert.equal(env.preset, preset);
    assert.equal(env.width, 64);
    assert.equal(env.height, 32);
    assert.equal(env.raw.length, 64 * 32 * 4);
    assert.equal(env.hash, hash, preset);
    assert.deepEqual(Array.from(env.raw.slice(0, 4)), top, `${preset} top`);
    const midOff = 16 * 64 * 4;
    const botOff = 31 * 64 * 4;
    assert.deepEqual(Array.from(env.raw.slice(midOff, midOff + 4)), mid, `${preset} mid`);
    assert.deepEqual(Array.from(env.raw.slice(botOff, botOff + 4)), bottom, `${preset} bottom`);
    assert.deepEqual(Array.from(env.png.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47]);
    assert.equal(env.bytes, env.png.length);
    const again = envMap(preset);
    assert.equal(again.hash, env.hash);
    assert.ok(env.png.equals(again.png));
  }
  const bad = envMap("nope");
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "Unknown env preset: nope");
});

test("texture PBR API, tools, summary, MTL, UI markup and 404 errors", async () => {
  const rt = await houseRuntime("PBR Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const sumRes = await fetch(`${base}/api/texture-pbr/summary`);
    assert.equal(sumRes.status, 200);
    const sum = await sumRes.json();
    assert.equal(sum.ok, true);
    assert.equal(sum.materials, 11);
    assert.equal(sum.env, 3);
    assert.equal(sum.envPresets, 3);
    assert.match(sum.hash, /^[0-9a-f]{12}$/);
    assert.deepEqual(sum.used, [
      { name: "brick", usage: 17, pattern: 1, hash: "c02fdaeb9105" },
      { name: "concrete", usage: 5, pattern: 4, hash: "18232b5877d2" },
    ]);
    const direct = pbrSummary(rt.project.design);
    assert.equal(sum.hash, direct.hash);
    const val = validatePBR(rt.project.design);
    assert.equal(val.ok, true);
    assert.ok(val.checks.every((c) => c.ok));

    const listRes = await fetch(`${base}/api/textures`);
    assert.equal(listRes.status, 200);
    const list = await listRes.json();
    assert.equal(list.count, 11);
    assert.equal(list.materials.length, 11);
    assert.equal(list.materials[0].name, "brick");
    assert.equal(list.materials[0].patternName, "brick");
    assert.equal(list.materials[0].hash, "c02fdaeb9105");

    const pngRes = await fetch(`${base}/api/textures/brick.png`);
    assert.equal(pngRes.status, 200);
    assert.ok((pngRes.headers.get("content-type") || "").includes("image/png"));
    assert.ok((pngRes.headers.get("content-disposition") || "").includes("selm-texture-brick.png"));
    const pngBuf = Buffer.from(await pngRes.arrayBuffer());
    assert.deepEqual(Array.from(pngBuf.slice(0, 4)), [0x89, 0x50, 0x4e, 0x47]);
    assert.ok(pngBuf.equals(textureTile("brick").png));
    const nope = await fetch(`${base}/api/textures/nope.png`);
    assert.equal(nope.status, 404);

    const envRes = await fetch(`${base}/api/env/day.png`);
    assert.equal(envRes.status, 200);
    assert.ok((envRes.headers.get("content-type") || "").includes("image/png"));
    assert.ok((envRes.headers.get("content-disposition") || "").includes("selm-env-day.png"));
    const envBuf = Buffer.from(await envRes.arrayBuffer());
    assert.ok(envBuf.equals(envMap("day").png));
    const envNope = await fetch(`${base}/api/env/nope.png`);
    assert.equal(envNope.status, 404);

    const mtlRes = await fetch(`${base}/api/export/materials.mtl`);
    assert.equal(mtlRes.status, 200);
    assert.ok((mtlRes.headers.get("content-type") || "").includes("text/plain"));
    assert.ok((mtlRes.headers.get("content-disposition") || "").includes("selm-materials.mtl"));
    const mtlText = await mtlRes.text();
    assert.equal((mtlText.match(/^newmtl /gm) || []).length, 11);
    assert.ok(mtlText.includes("newmtl brick") && mtlText.includes("Kd 0.7098 0.3961 0.1137"));
    assert.ok(mtlText.includes("Ns 100") && mtlText.includes("Pr 0.9"));
    assert.equal(materialsMTL().text, mtlText);

    const tSummary = await rt.runTool("selm.texture.pbr", {});
    assert.equal(tSummary.ok, true);
    assert.equal(tSummary.format, "summary");
    assert.equal(tSummary.materials, 11);
    assert.equal(tSummary.env, 3);
    assert.equal(tSummary.hash, sum.hash);
    const tPng = await rt.runTool("selm.texture.pbr", { format: "png", name: "glass" });
    assert.equal(tPng.ok, true);
    assert.equal(tPng.name, "glass");
    assert.equal(tPng.hash, "408ccbb2b033");
    assert.ok(Buffer.from(tPng.pngBase64, "base64").slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])));
    const tEnv = await rt.runTool("selm.texture.pbr", { format: "png", preset: "night" });
    assert.equal(tEnv.ok, true);
    assert.equal(tEnv.hash, "e1a6bdb26d2e");
    const tMtl = await rt.runTool("selm.texture.pbr", { format: "mtl" });
    assert.equal(tMtl.ok, true);
    assert.equal((tMtl.text.match(/^newmtl /gm) || []).length, 11);
    const tBad = await rt.runTool("selm.texture.pbr", { format: "png", name: "nope" });
    assert.equal(tBad.ok, false);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    assert.ok(pageHtml.includes("m5-textures"));
    assert.ok(pageHtml.includes("btn-textures-build"));
    assert.ok(pageHtml.includes("link-texture-brick"));
    assert.ok(pageHtml.includes("link-env-day"));
    assert.ok(pageHtml.includes("textures-summary"));
    assert.ok(pageHtml.includes("/api/textures/brick.png"));
    assert.ok(pageHtml.includes("/api/env/day.png"));
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    assert.ok(appJs.includes("loadTexturesCard"));
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
