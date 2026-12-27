import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { docToSvg } from "./dwg.js";

let resvgMod = null;
async function loadResvg() {
  if (resvgMod !== null) return resvgMod;
  try {
    resvgMod = await import("@resvg/resvg-js");
  } catch {
    resvgMod = false;
  }
  return resvgMod;
}

export async function svgToPng(svg, { width = 1600, height = 1200 } = {}) {
  const mod = await loadResvg();
  if (mod?.Resvg) {
    const opts = { fitTo: { mode: "width", value: width }, background: "#0d1117" };
    const resvg = new mod.Resvg(svg, opts);
    return Buffer.from(resvg.render().asPng());
  }
  return await new Promise((resolve, reject) => {
    const child = spawn("rsvg-convert", ["-w", String(width), "-h", String(height), "-b", "#0d1117"], { stdio: ["pipe", "pipe", "pipe"] });
    const chunks = [], errs = [];
    child.stdout.on("data", (c) => chunks.push(c));
    child.stderr.on("data", (c) => errs.push(c));
    child.on("error", reject);
    child.on("close", (code) => code === 0 ? resolve(Buffer.concat(chunks)) : reject(new Error("rsvg-convert failed: " + Buffer.concat(errs).toString())));
    child.stdin.end(svg);
  });
}

export async function renderDocToPng(doc, path, { width = 1600, height = 1200 } = {}) {
  const svg = docToSvg(doc, { width, height });
  const png = await svgToPng(svg, { width, height });
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, png);
  return { ok: true, path, bytes: png.length, width, height, svgBytes: svg.length };
}

export async function renderDocToSvgFile(doc, path, opts = {}) {
  const svg = docToSvg(doc, opts);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, svg, "utf8");
  return { ok: true, path, bytes: Buffer.byteLength(svg) };
}
