import { existsSync } from "node:fs";
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { designToDXF } from "../core/dxf.js";

const execFileAsync = promisify(execFile);
const ACAD_DIR = process.env.SELM_ACAD_DIR || "C:\\Program Files\\Autodesk\\AutoCAD 2021";
const ACCORE = join(ACAD_DIR, "accoreconsole.exe");
const ACAD = join(ACAD_DIR, "acad.exe");

let autocadCache = { ts: 0, value: null };

export async function autocadStatus({ force = false } = {}) {
  if (!force && autocadCache.value && Date.now() - autocadCache.ts < 15000) return autocadCache.value;
  const installed = existsSync(ACAD);
  const accore = existsSync(ACCORE);
  let comRegistered = false;
  let running = false;
  const [regRes, taskRes] = await Promise.allSettled([
    execFileAsync("reg", ["query", "HKCR\\AutoCAD.Application"], { timeout: 1500 }),
    execFileAsync("tasklist", ["/FI", "IMAGENAME eq acad.exe", "/NH"], { timeout: 1500 }),
  ]);
  if (regRes.status === "fulfilled") comRegistered = /AutoCAD\.Application/.test(regRes.value.stdout);
  if (taskRes.status === "fulfilled") running = /acad\.exe/i.test(taskRes.value.stdout);
  const value = {
    ok: installed, installed, accoreconsole: accore, acad: ACAD, comRegistered, running,
    mode: running && comRegistered ? "com" : (accore ? "accoreconsole" : "dxf-only"),
  };
  autocadCache = { ts: Date.now(), value };
  return value;
}

export async function autocadCom(action, params = {}, { timeout = 30000 } = {}) {
  const script = join(process.cwd(), "scripts", "autocad-com.ps1");
  const args = ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", script, "-Action", action, "-ParamsJson", JSON.stringify(params)];
  const { stdout, stderr } = await execFileAsync("powershell", args, { timeout, maxBuffer: 8 * 1024 * 1024 });
  const text = String(stdout || "").trim();
  const start = text.indexOf("{");
  if (start < 0) throw new Error(`AutoCAD COM returned no JSON: ${text.slice(0, 200)} ${stderr || ""}`);
  return JSON.parse(text.slice(start));
}

export async function autocadExportDXF(design, { path, include3D = true } = {}) {
  const out = path || join(process.cwd(), "exports", `${(design.name || "selm").replace(/[^a-z0-9_-]+/gi, "_")}.dxf`);
  await mkdir(dirname(out), { recursive: true });
  const dxf = designToDXF(design, { include3D });
  await writeFile(out, dxf, "utf8");
  return { ok: true, path: out, bytes: Buffer.byteLength(dxf), entities: (dxf.match(/\n0\n/g) || []).length };
}

export async function accoreConsoleRun({ dwg, script, timeout = 60000 } = {}) {
  if (!existsSync(ACCORE)) throw new Error("accoreconsole.exe not found");
  const args = [];
  if (dwg) args.push("/i", dwg);
  if (script) args.push("/s", script);
  args.push("/l", "en-US");
  const { stdout, stderr } = await execFileAsync(ACCORE, args, { timeout, maxBuffer: 8 * 1024 * 1024 });
  return { ok: true, stdout: String(stdout).slice(-4000), stderr: String(stderr).slice(-2000) };
}
