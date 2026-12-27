#!/usr/bin/env node
// Record the SELM first-person walkthrough to MP4.
// Requires: playwright-core (or Chromium via Playwright) + ffmpeg on PATH.
// Usage:
//   node scripts/record-walkthrough.mjs --html walkthrough.html --out walkthrough.mp4
//   node scripts/record-walkthrough.mjs --demo --out walkthrough.mp4 --fps 30 --width 1280 --height 720
// Optional: --playwright /path/to/playwright-core/index.mjs  (or env PLAYWRIGHT_CORE)
import { mkdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { execFileSync } from "node:child_process";

const __dirname = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const flags = {};
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a.startsWith("--")) {
    const k = a.slice(2);
    const n = argv[i + 1];
    if (n && !n.startsWith("--")) { flags[k] = n; i++; } else flags[k] = true;
  }
}
const fps = Number(flags.fps || 30);
const width = Number(flags.width || 1280);
const height = Number(flags.height || 720);
const out = resolve(flags.out || join(__dirname, "..", "benchmarks", "walkthrough.mp4"));
const poster = flags.poster ? resolve(flags.poster) : out.replace(/\.mp4$/i, "-poster.png");
const framesDir = flags.frames ? resolve(flags.frames) : join("/tmp", `selm-walk-frames-${process.pid}`);
const chromiumPath = flags.chromium || process.env.CHROMIUM_PATH || "/usr/bin/chromium";

async function loadPlaywright() {
  const candidates = [flags.playwright, process.env.PLAYWRIGHT_CORE, "playwright-core", "playwright"].filter(Boolean);
  for (const c of candidates) {
    try {
      const spec = c.startsWith("/") || c.startsWith(".") ? pathToFileURL(resolve(c)).href : c;
      const mod = await import(spec);
      return mod.chromium ? mod : mod.default;
    } catch {}
  }
  throw new Error("playwright-core not found. Install it or pass --playwright /path/to/playwright-core/index.mjs");
}

async function main() {
  let htmlPath = flags.html ? resolve(flags.html) : null;
  if (!htmlPath) {
    const { SelmRuntime } = await import("../src/agent/runtime.js");
    const rt = new SelmRuntime({ name: flags.name || "SELM Walkthrough", demo: true });
    const res = await rt.runTool("selm.walkthrough", { path: join("/tmp", `selm-walkthrough-${process.pid}.html`) });
    htmlPath = res.path;
  }
  if (!existsSync(htmlPath)) throw new Error(`HTML not found: ${htmlPath}`);
  const pw = await loadPlaywright();
  await rm(framesDir, { recursive: true, force: true });
  await mkdir(framesDir, { recursive: true });
  const browser = await pw.chromium.launch({
    executablePath: chromiumPath,
    args: ["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist", "--hide-scrollbars"],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e.message || e)));
  await page.goto(pathToFileURL(htmlPath).href, { waitUntil: "load", timeout: 60000 });
  await page.waitForFunction(() => window.__walkthrough && window.__walkthrough.ready, null, { timeout: 60000 });
  await page.evaluate(() => { const h = document.getElementById("hint"); if (h) h.classList.add("hide"); });
  const duration = await page.evaluate(() => window.__walkthrough.duration);
  const total = flags.duration ? Math.min(Number(flags.duration), duration) : duration;
  const frames = Math.max(1, Math.round(total * fps));
  console.log(`recording ${frames} frames @ ${fps} fps (${total.toFixed(2)}s) → ${out}`);
  let posterTaken = false;
  for (let i = 0; i < frames; i++) {
    const t = (i / fps);
    await page.evaluate((tt) => { window.__walkthrough.setTime(tt); }, t);
    const file = join(framesDir, `frame_${String(i).padStart(5, "0")}.png`);
    await page.screenshot({ path: file, type: "png" });
    if (!posterTaken && t >= total * 0.32) {
      await page.screenshot({ path: poster, type: "png" });
      posterTaken = true;
    }
    if (i % Math.max(1, Math.round(fps * 5)) === 0) console.log(`  ${i}/${frames} (${t.toFixed(1)}s)`);
  }
  await browser.close();
  if (errors.length) console.log("page errors:", errors.slice(0, 5));
  execFileSync("ffmpeg", ["-y", "-framerate", String(fps), "-i", join(framesDir, "frame_%05d.png"), "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: "inherit" });
  const probe = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration,size:stream=width,height,r_frame_rate,codec_name", "-of", "json", out], { encoding: "utf8" });
  console.log(probe);
  await writeFile(out.replace(/\.mp4$/i, "-meta.json"), JSON.stringify({ html: htmlPath, out, poster, fps, width, height, frames, duration: total, errors, probe: JSON.parse(probe) }, null, 2));
  console.log("saved", out, "poster", poster);
}

main().catch((e) => { console.error(e.stack || e.message || e); process.exit(1); });
