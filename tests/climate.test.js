import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import {
  CLIMATE_SAMPLES, CLIMATE_DEFAULTS, CLIMATE_HONESTY_NOTES,
  climateSampleOf, sunPosition, dayLengthHours, sunPath,
  solarByOrientation, comfortMonths, climateSummary, climateToCSV, validateClimate,
} from "../src/core/climate.js";

function close(a, b, tol = 1e-4) {
  assert.ok(Math.abs(a - b) <= tol, `${a} != ${b} (tol ${tol})`);
}

test("climate: 3 sample lengkap 12 bulan, validasi ok, hashLen 12, beku", () => {
  assert.equal(CLIMATE_DEFAULTS.hashLen, 12);
  assert.equal(CLIMATE_HONESTY_NOTES.length, 3);
  assert.equal(Object.keys(CLIMATE_SAMPLES).length, 3);
  assert.equal(climateSampleOf("unknown"), null);
  const ranges = {
    jakarta: { lat: -6.2, lon: 106.8, tz: 7, tMin: 26.6, tMax: 28.4, rhMin: 73, rhMax: 81, gMin: 3.6, gMax: 5.9 },
    singapore: { lat: 1.35, lon: 103.82, tz: 8, tMin: 26.4, tMax: 28.3, rhMin: 75, rhMax: 84, gMin: 3.5, gMax: 5.9 },
    london: { lat: 51.51, lon: -0.13, tz: 0, tMin: 3.4, tMax: 17.7, rhMin: 71, rhMax: 87, gMin: 0.5, gMax: 5.4 },
  };
  for (const [key, r] of Object.entries(ranges)) {
    const s = climateSampleOf(key);
    assert.ok(s);
    assert.ok(Object.isFrozen(s) && Object.isFrozen(s.months) && Object.isFrozen(s.months[0]));
    assert.equal(s.lat, r.lat);
    assert.equal(s.lon, r.lon);
    assert.equal(s.tz, r.tz);
    assert.equal(s.months.length, 12);
    assert.deepEqual(s.months.map((m) => m.month), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    for (const m of s.months) {
      assert.ok(m.tDryBulb >= r.tMin && m.tDryBulb <= r.tMax, `${key} t ${m.tDryBulb}`);
      assert.ok(m.rh >= r.rhMin && m.rh <= r.rhMax, `${key} rh ${m.rh}`);
      assert.ok(m.ghi >= r.gMin && m.ghi <= r.gMax, `${key} ghi ${m.ghi}`);
    }
    const v = validateClimate({ sample: s });
    assert.equal(v.ok, true, v.issues.join("; "));
    assert.deepEqual(v.issues, []);
    assert.equal(v.months, 12);
  }
  assert.equal(validateClimate({ sample: "nope" }).ok, false);
});

test("climate: sunPosition 21 Mar ≈ 83,8°, 21 Des lebih rendah, malam negatif", () => {
  const s = climateSampleOf("jakarta");
  const mar = sunPosition({ day: 80, hour: 12, lat: s.lat, lon: s.lon, tz: s.tz });
  close(mar.altitude, 83.8, 0.5);
  assert.ok(mar.azimuth >= 0 && mar.azimuth <= 360);
  const dec = sunPosition({ day: 355, hour: 12, lat: s.lat, lon: s.lon, tz: s.tz });
  assert.ok(dec.altitude < mar.altitude);
  const night = sunPosition({ day: 80, hour: 0, lat: s.lat, lon: s.lon, tz: s.tz });
  assert.ok(night.altitude < 0);
  close(dayLengthHours({ day: 80, lat: 0 }), 12, 0.2);
  const londonJun = dayLengthHours({ day: 172, lat: 51.51 });
  const londonDec = dayLengthHours({ day: 355, lat: 51.51 });
  assert.ok(londonJun > 16 && londonJun < 17);
  assert.ok(londonDec < 8.5);
});

test("climate: sunPath deterministik, 72 titik, azimuth 0–360, below flag", () => {
  const p1 = sunPath({ sample: "jakarta" });
  const p2 = sunPath({ sample: "jakarta" });
  assert.deepEqual(p1, p2);
  assert.equal(p1.points.length, 12 * (24 / 4));
  for (const pt of p1.points) {
    assert.ok(pt.azimuth >= 0 && pt.azimuth <= 360, `az ${pt.azimuth}`);
    assert.equal(pt.below, pt.altitude < 0);
    assert.ok(pt.month >= 1 && pt.month <= 12);
  }
  assert.equal(sunPath({ sample: "london", hourStep: 6 }).points.length, 12 * 4);
  assert.equal(sunPath({ sample: "nope" }).points.length, 0);
  const london = sunPath({ sample: "london" }).points;
  assert.ok(london.some((p) => p.below) && london.some((p) => !p.below));
});

test("climate: solarByOrientation + comfortMonths + CSV 13 baris + hash 12 hex", () => {
  const solar = solarByOrientation({ sample: "jakarta" });
  assert.deepEqual(Object.keys(solar).sort(), ["E", "N", "S", "W", "roof"]);
  for (const v of Object.values(solar)) assert.ok(v > 0);
  assert.ok(solar.roof > solar.N && solar.roof > solar.S);
  assert.deepEqual(solar, solarByOrientation({ sample: climateSampleOf("jakarta") }));
  const comfort = comfortMonths({ sample: "jakarta" });
  assert.equal(comfort.length, 12);
  for (const c of comfort) assert.ok(c.comfortPct >= 0 && c.comfortPct <= 100);
  assert.equal(comfort.reduce((a, c) => a + c.comfortPct, 0), 0);
  const relaxed = comfortMonths({ sample: "jakarta", rhMax: 90 });
  assert.ok(relaxed.every((c) => c.comfortPct > 0 && c.comfortPct < 100));
  const csv = climateToCSV({ sample: "jakarta" });
  const lines = csv.split("\n");
  assert.equal(lines.length, 13);
  assert.equal(lines[0], "month,t_dry_bulb,rh,ghi_kwh_m2_day,comfort_pct");
  assert.equal(lines[1], "1,26.8,81,4.2,0.0");
  assert.equal(lines[12].startsWith("12,27.4,80,4.6,"), true);
  const sum = climateSummary({ sample: "jakarta" });
  assert.match(sum.hash, /^[0-9a-f]{12}$/);
  assert.equal(sum.months, 12);
  assert.equal(sum.solar.roof, solar.roof);
});

test("climate: summary deterministik, validasi, tool/API/UI wiring", async () => {
  const a = climateSummary({ sample: "singapore" });
  const b = climateSummary({ sample: "singapore" });
  assert.deepEqual(a, b);
  assert.match(a.hash, /^[0-9a-f]{12}$/);
  assert.notEqual(a.hash, climateSummary({ sample: "jakarta" }).hash);
  assert.equal(climateSummary({ sample: "nope" }), null);
  const s = climateSampleOf("london");
  assert.deepEqual(climateSummary({ sample: s }), climateSummary({ sample: "london" }));
  const broken = { ...s, months: s.months.map((m, i) => (i === 0 ? { ...m, tDryBulb: 99, rh: 150, ghi: -1 } : m)) };
  const v = validateClimate({ sample: broken });
  assert.equal(v.ok, false);
  assert.ok(v.issues.length >= 3);
  const short = validateClimate({ sample: { ...s, months: s.months.slice(0, 11) } });
  assert.equal(short.ok, false);
  assert.equal(short.months, 11);

  const idx = readFileSync(new URL("../src/web/public/index.html", import.meta.url), "utf8");
  const app = readFileSync(new URL("../src/web/public/app.js", import.meta.url), "utf8");
  const server = readFileSync(new URL("../src/web/server.js", import.meta.url), "utf8");
  const tools = readFileSync(new URL("../src/agent/tools.js", import.meta.url), "utf8");
  for (const needle of ['id="m5-climate"', 'id="climate-sample"', 'id="climate-summary"', 'id="climate-table"', 'id="climate-honesty"', 'id="link-climate-csv"']) {
    assert.ok(idx.includes(needle), `index.html missing ${needle}`);
  }
  for (const needle of ["loadClimateCard", "/api/climate", "/api/export/climate.csv", "climate-sample"]) {
    assert.ok(app.includes(needle), `app.js missing ${needle}`);
  }
  for (const needle of ["/api/climate", "/api/climate/sunpath", "/api/export/climate.csv", "selm-climate.csv"]) {
    assert.ok(server.includes(needle), `server.js missing ${needle}`);
  }
  for (const needle of ["selm.climate.summary", "selm.climate.sun"]) {
    assert.ok(tools.includes(needle), `tools.js missing ${needle}`);
  }

  const dataDir = await mkdtemp(join(tmpdir(), "selm-climate-"));
  try {
    const rt = new SelmRuntime({ name: "Climate Wiring", dataDir, sketchupUrl: "http://127.0.0.1:1" });
    const sum = await rt.runTool("selm.climate.summary", { sample: "jakarta" });
    assert.equal(sum.ok, true);
    assert.equal(sum.summary.hash, "8b932ed0b80c");
    assert.equal(sum.summary.solar.roof, 1833);
    const badTool = await rt.runTool("selm.climate.summary", { sample: "nope" });
    assert.equal(badTool.ok, false);
    assert.equal(badTool.error, "unknown sample");
    const sun = await rt.runTool("selm.climate.sun", { sample: "jakarta", day: 80, hour: 12 });
    assert.equal(sun.ok, true);
    assert.equal(sun.position.altitude, 83.93);
    assert.equal(sun.position.azimuth, 342.72);
    assert.equal((await rt.runTool("selm.climate.sun", { sample: "nope" })).ok, false);
    assert.equal(JSON.stringify(rt.project).includes("annualMeanTempC"), false);

    const { server: srv, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    try {
      const base = `http://127.0.0.1:${port}`;
      const okRes = await fetch(`${base}/api/climate?sample=jakarta`);
      assert.equal(okRes.status, 200);
      const okJson = await okRes.json();
      assert.equal(okJson.ok, true);
      assert.equal(okJson.summary.hash, "8b932ed0b80c");
      assert.equal(okJson.summary.months, 12);
      const badRes = await fetch(`${base}/api/climate?sample=nowhere`);
      assert.equal(badRes.status, 400);
      assert.equal((await badRes.json()).ok, false);
      const pathRes = await fetch(`${base}/api/climate/sunpath?sample=london`);
      assert.equal(pathRes.status, 200);
      const pathJson = await pathRes.json();
      assert.equal(pathJson.ok, true);
      assert.equal(pathJson.count, 72);
      assert.equal(pathJson.points.length, 72);
      assert.ok(pathJson.points.some((p) => p.below === true));
      assert.equal((await fetch(`${base}/api/climate/sunpath?sample=nowhere`)).status, 400);
      const csvRes = await fetch(`${base}/api/export/climate.csv?sample=jakarta`);
      assert.equal(csvRes.status, 200);
      assert.ok(csvRes.headers.get("content-type").includes("text/csv"));
      assert.ok(csvRes.headers.get("content-disposition").includes("selm-climate.csv"));
      const csvText = await csvRes.text();
      const lines = csvText.split("\n");
      assert.equal(lines.length, 13);
      assert.equal(lines[0], "month,t_dry_bulb,rh,ghi_kwh_m2_day,comfort_pct");
      assert.equal(lines[1], "1,26.8,81,4.2,0.0");
      assert.equal((await fetch(`${base}/api/export/climate.csv?sample=nowhere`)).status, 400);
      const coreRes = await fetch(`${base}/core/climate.js`);
      assert.equal(coreRes.status, 200);
      assert.ok(coreRes.headers.get("content-type").includes("javascript"));
      const stateRes = await fetch(`${base}/api/state`);
      assert.equal(stateRes.status, 200);
      assert.equal((await stateRes.text()).includes("annualMeanTempC"), false);
      const page = await (await fetch(base)).text();
      for (const needle of ['id="m5-climate"', 'id="climate-table"', 'id="link-climate-csv"']) assert.ok(page.includes(needle), `page missing ${needle}`);
    } finally {
      await new Promise((resolve) => srv.close(resolve));
    }
  } finally {
    await rm(dataDir, { recursive: true, force: true });
  }
});
