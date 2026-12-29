import {
  cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";

const __dirname = dirname(fileURLToPath(import.meta.url));
export const REPO_ROOT = resolve(__dirname, "../../..");
export const DETERMINISTIC_DIR = resolve(__dirname, "../..");
export const VERSION_RE = /^[0-9]+\.[0-9]+\.[0-9]+(-[a-z0-9.]+)?$/;
export const TAG_RE = /^[A-Za-z0-9._-]+$/;
export const ASSET_RE = /^[A-Za-z0-9._-]+$/;
export const API_VERSION = "v1";
export const MIN_CLIENT = "1.11.0";
export const CURRENT_DATA_SCHEMA = 2;

export function launcherHome(home) {
  return resolve(home || process.env.SELM_HOME || join(os.homedir(), ".selm"));
}

export function launcherPaths(home) {
  const base = launcherHome(home);
  return {
    home: base,
    account: join(base, "account.json"),
    data: join(base, "data"),
    projects: join(base, "data", "projects"),
    schema: join(base, "data", "schema.json"),
    backups: join(base, "data", "backups"),
    versions: join(base, "versions"),
    active: join(base, "active.json"),
    launcherDir: join(base, "launcher"),
    manifest: join(base, "launcher", "manifest.json"),
  };
}

export function readJson(file, fallback = null) {
  try {
    if (!existsSync(file)) return fallback;
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return fallback;
  }
}

export function writeJson(file, value) {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

export function ensureHome(home) {
  const p = launcherPaths(home);
  mkdirSync(p.projects, { recursive: true });
  mkdirSync(p.backups, { recursive: true });
  mkdirSync(p.versions, { recursive: true });
  mkdirSync(p.launcherDir, { recursive: true });
  if (!existsSync(p.schema)) writeJson(p.schema, { schema: 1 });
  return p;
}

export function validateManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== "object") return { ok: false, errors: ["Manifest is not an object"] };
  if (manifest.schema !== 1) errors.push(`Unsupported manifest schema: ${manifest.schema}`);
  if (!VERSION_RE.test(String(manifest.latest || ""))) errors.push(`Invalid latest version: ${manifest.latest}`);
  if (!Array.isArray(manifest.versions) || !manifest.versions.length) {
    errors.push("Manifest versions must be a non-empty array");
  } else {
    const seen = new Set();
    for (const [i, v] of manifest.versions.entries()) {
      if (!v || typeof v !== "object") { errors.push(`versions[${i}] is not an object`); continue; }
      if (!VERSION_RE.test(String(v.version || ""))) errors.push(`versions[${i}] invalid version: ${v.version}`);
      if (!TAG_RE.test(String(v.tag || "")) || String(v.tag).includes("..")) errors.push(`versions[${i}] invalid tag: ${v.tag}`);
      if (seen.has(v.version)) errors.push(`Duplicate version: ${v.version}`);
      seen.add(v.version);
      if (v.assets && typeof v.assets === "object") {
        for (const [k, name] of Object.entries(v.assets)) {
          if (!ASSET_RE.test(String(name)) || String(name).includes("..")) errors.push(`versions[${i}] invalid asset ${k}: ${name}`);
        }
      }
      if (v.docs && (String(v.docs).includes("..") || String(v.docs).startsWith("/"))) errors.push(`versions[${i}] invalid docs path: ${v.docs}`);
      if (v.dataSchema !== undefined && !(Number.isInteger(v.dataSchema) && v.dataSchema >= 1)) errors.push(`versions[${i}] invalid dataSchema`);
    }
    if (!manifest.versions.some((v) => v.version === manifest.latest)) errors.push(`latest ${manifest.latest} not found in versions`);
  }
  return { ok: errors.length === 0, errors };
}

export function loadManifest({ home, repoRoot = REPO_ROOT } = {}) {
  const p = launcherPaths(home);
  const candidates = [p.manifest, join(repoRoot, "launcher", "manifest.json")];
  for (const file of candidates) {
    if (!existsSync(file)) continue;
    let manifest;
    try { manifest = JSON.parse(readFileSync(file, "utf8")); } catch (e) {
      return { ok: false, errors: [`Invalid manifest JSON: ${e.message}`], manifest: null, path: file };
    }
    const check = validateManifest(manifest);
    return { ...check, manifest: check.ok ? manifest : manifest, path: file };
  }
  return { ok: false, errors: ["No launcher manifest found"], manifest: null, path: null };
}

export function readActive(home) {
  return readJson(launcherPaths(home).active, null);
}

export function readSchema(home) {
  const s = readJson(launcherPaths(home).schema, null);
  return Number.isInteger(s?.schema) ? s.schema : 1;
}

export function installedVersions(home) {
  const p = launcherPaths(home);
  if (!existsSync(p.versions)) return [];
  return readdirSync(p.versions, { withFileTypes: true })
    .filter((d) => d.isDirectory() && VERSION_RE.test(d.name))
    .map((d) => d.name)
    .sort((a, b) => compareVersions(b, a));
}

function copyFilter(src) {
  const base = src.split("/").pop();
  if (["node_modules", "target", "data", ".git"].includes(base)) return false;
  return true;
}

export function copyPayload(sourceDir, destDir) {
  mkdirSync(destDir, { recursive: true });
  const entries = ["package.json", "README.md", "CHANGELOG.md", "src", "bin", "scripts", "docs"];
  const copied = [];
  for (const name of entries) {
    const src = join(sourceDir, name);
    if (!existsSync(src)) continue;
    const dest = join(destDir, name);
    cpSync(src, dest, { recursive: true, filter: copyFilter });
    copied.push(name);
  }
  return copied;
}

export function installVersion(home, version, { sourceDir = DETERMINISTIC_DIR, force = false } = {}) {
  if (!VERSION_RE.test(String(version || ""))) return { ok: false, error: `Invalid version: ${version}` };
  const p = ensureHome(home);
  const dest = join(p.versions, version);
  if (existsSync(dest) && !force) return { ok: false, error: `Version ${version} is already installed; use reinstall to replace it` };
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  const copied = copyPayload(sourceDir, dest);
  return { ok: true, version, path: dest, copied };
}

export function reinstallVersion(home, version, opts = {}) {
  return installVersion(home, version, { ...opts, force: true });
}

export function uninstallVersion(home, version, { confirm = false } = {}) {
  if (!VERSION_RE.test(String(version || ""))) return { ok: false, error: `Invalid version: ${version}` };
  const p = launcherPaths(home);
  const dir = join(p.versions, version);
  if (!existsSync(dir)) return { ok: false, error: `Version ${version} is not installed` };
  const active = readActive(home)?.version;
  if (active === version && !confirm) {
    return { ok: false, error: `Refusing to uninstall active version ${version} without --confirm (data is never removed)` };
  }
  rmSync(dir, { recursive: true, force: true });
  return { ok: true, version, removed: dir };
}

function copyDirContents(src, dest, { exclude = [] } = {}) {
  mkdirSync(dest, { recursive: true });
  if (!existsSync(src)) return 0;
  let count = 0;
  for (const ent of readdirSync(src, { withFileTypes: true })) {
    if (exclude.includes(ent.name)) continue;
    const s = join(src, ent.name);
    const d = join(dest, ent.name);
    if (ent.isDirectory()) count += copyDirContents(s, d, { exclude });
    else { cpSync(s, d); count++; }
  }
  return count;
}

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, "-");
}

export function backupData(home, { label = "" } = {}) {
  const p = ensureHome(home);
  let dir = join(p.backups, `${timestamp()}${label ? "-" + label : ""}`);
  let i = 1;
  while (existsSync(dir)) dir = join(p.backups, `${timestamp()}-${i++}`);
  const files = copyDirContents(p.data, dir, { exclude: ["backups"] });
  return { ok: true, path: dir, files };
}

export const MIGRATIONS = {
  2: (dataDir) => {
    const settings = join(dataDir, "settings.json");
    if (!existsSync(settings)) writeJson(settings, { theme: "dark", migratedSchema: 2 });
  },
};

export function migrateData(home, targetSchema, { migrations = MIGRATIONS, failAt = null } = {}) {
  const p = ensureHome(home);
  const target = Number(targetSchema);
  if (!Number.isInteger(target) || target < 1) return { ok: false, error: `Invalid target schema: ${targetSchema}` };
  const from = readSchema(home);
  if (target <= from) return { ok: true, migrated: false, from, to: from, schema: from };
  const backup = backupData(home, { label: "pre-migrate" });
  try {
    for (let v = from + 1; v <= target; v++) {
      if (failAt === v) throw new Error(`Simulated migration failure at schema ${v}`);
      const fn = migrations[v];
      if (fn) fn(p.data);
    }
    writeJson(p.schema, { schema: target, updatedAt: new Date().toISOString() });
    return { ok: true, migrated: true, from, to: target, schema: target, backup: backup.path };
  } catch (e) {
    for (const ent of readdirSync(p.data)) {
      if (ent === "backups") continue;
      rmSync(join(p.data, ent), { recursive: true, force: true });
    }
    copyDirContents(backup.path, p.data);
    return { ok: false, error: String(e.message || e), restored: true, from, schema: readSchema(home), backup: backup.path };
  }
}

export function switchVersion(home, version, { force = false, manifest } = {}) {
  if (!VERSION_RE.test(String(version || ""))) return { ok: false, error: `Invalid version: ${version}` };
  const p = ensureHome(home);
  if (!existsSync(join(p.versions, version))) return { ok: false, error: `Version ${version} is not installed` };
  const mf = manifest || loadManifest({ home })?.manifest;
  const entry = mf?.versions?.find((v) => v.version === version);
  const targetSchema = Number(entry?.dataSchema ?? 1);
  const currentSchema = readSchema(home);
  if (targetSchema < currentSchema && !force) {
    return { ok: false, error: `Downgrade blocked: data schema ${currentSchema} is newer than ${version} (dataSchema ${targetSchema}); use --force to override` };
  }
  let migration = { migrated: false };
  if (targetSchema > currentSchema) {
    migration = migrateData(home, targetSchema);
    if (!migration.ok) return migration;
  }
  const prev = readActive(home)?.version || null;
  writeJson(p.active, { version, previous: prev, switchedAt: new Date().toISOString() });
  return { ok: true, active: version, previous: prev, schema: readSchema(home), migrated: migration.migrated, backup: migration.backup };
}

export function logout(home) {
  const p = launcherPaths(home);
  const existed = existsSync(p.account);
  if (existed) rmSync(p.account, { force: true });
  return { ok: true, loggedOut: true, accountRemoved: existed, dataKept: existsSync(p.data) };
}

export function deleteAccount(home, { confirm = false } = {}) {
  if (!confirm) return { ok: false, error: "Confirmation required: pass --confirm to delete the account and its data" };
  const p = launcherPaths(home);
  if (existsSync(p.account)) rmSync(p.account, { force: true });
  if (existsSync(p.data)) rmSync(p.data, { recursive: true, force: true });
  return { ok: true, deleted: true, dataRemoved: true };
}

function dirBytes(dir) {
  if (!existsSync(dir)) return 0;
  let total = 0;
  for (const ent of readdirSync(dir, { withFileTypes: true })) {
    const f = join(dir, ent.name);
    if (ent.isDirectory()) total += dirBytes(f);
    else total += statSync(f).size;
  }
  return total;
}

export function dataStatus(home) {
  const p = launcherPaths(home);
  const projectsDir = p.projects;
  let projects = [];
  if (existsSync(projectsDir)) projects = readdirSync(projectsDir).filter((f) => f.endsWith(".json"));
  const account = readJson(p.account, null);
  return {
    home: p.home,
    dataDir: p.data,
    schema: readSchema(home),
    bytes: dirBytes(p.data),
    projects: projects.length,
    projectFiles: projects,
    backups: existsSync(p.backups) ? readdirSync(p.backups).length : 0,
    account: { exists: Boolean(account), loggedIn: Boolean(account && account.loggedIn !== false), user: account?.user || null },
  };
}

export function compareVersions(a, b) {
  const pa = String(a || "0").split("-")[0].split(".").map((n) => Number(n) || 0);
  const pb = String(b || "0").split("-")[0].split(".").map((n) => Number(n) || 0);
  for (let i = 0; i < 3; i++) {
    if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) > (pb[i] || 0) ? 1 : -1;
  }
  return 0;
}

export function healthPayload({ version, minClient = MIN_CLIENT, dataSchema = 1 } = {}) {
  let v = version;
  if (!v) {
    try { v = JSON.parse(readFileSync(join(DETERMINISTIC_DIR, "package.json"), "utf8")).version; } catch { v = "0.0.0"; }
  }
  return { ok: true, version: v, apiVersion: API_VERSION, minClient, dataSchema };
}

export async function checkServer({ baseUrl = "http://127.0.0.1:4580", clientVersion, timeoutMs = 1500, fetchImpl } = {}) {
  const f = fetchImpl || fetch;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    let res;
    try {
      res = await f(`${String(baseUrl).replace(/\/$/, "")}/api/health`, { signal: ctrl.signal });
    } finally {
      clearTimeout(timer);
    }
    if (!res.ok) return { status: "offline", ok: false, error: `HTTP ${res.status}`, baseUrl };
    const health = await res.json();
    if (!health?.ok) return { status: "offline", ok: false, error: "Health check not ok", baseUrl };
    const minClient = health.minClient || MIN_CLIENT;
    if (clientVersion && compareVersions(clientVersion, minClient) < 0) {
      return { status: "incompatible", ok: false, baseUrl, health, error: `Client ${clientVersion} < minClient ${minClient}; update the launcher` };
    }
    return { status: "online", ok: true, baseUrl, health };
  } catch (e) {
    return { status: "offline", ok: false, error: String(e.message || e), baseUrl };
  }
}

export function listDocs({ repoRoot = REPO_ROOT } = {}) {
  const roots = [
    ["README.md", "README"],
    ["CHANGELOG.md", "CHANGELOG"],
    ["docs", "docs"],
    ["deterministic/README.md", "deterministic/README"],
    ["deterministic/CHANGELOG.md", "deterministic/CHANGELOG"],
    ["deterministic/docs", "deterministic/docs"],
  ];
  const out = [];
  const add = (rel) => {
    const full = join(repoRoot, rel);
    if (!existsSync(full)) return;
    const content = readFileSync(full, "utf8");
    const first = content.split("\n").find((l) => l.startsWith("# ")) || rel;
    out.push({ path: rel, title: first.replace(/^#\s*/, ""), bytes: Buffer.byteLength(content) });
  };
  for (const [rel] of roots) {
    const full = join(repoRoot, rel);
    if (!existsSync(full)) continue;
    if (statSync(full).isDirectory()) {
      for (const f of readdirSync(full).filter((x) => x.endsWith(".md")).sort()) add(`${rel}/${f}`);
    } else add(rel);
  }
  return out;
}

export function readDoc(relPath, { repoRoot = REPO_ROOT } = {}) {
  const docs = listDocs({ repoRoot });
  const found = docs.find((d) => d.path === relPath);
  if (!found) return { ok: false, error: `Unknown doc: ${relPath}` };
  const full = join(repoRoot, relPath);
  return { ok: true, path: relPath, title: found.title, content: readFileSync(full, "utf8"), bytes: found.bytes };
}

export function listPreviews({ repoRoot = REPO_ROOT } = {}) {
  const items = [
    ["plot-752-a3-set-p0.png", "752 High St — PDF set page 1 (plan)"],
    ["plot-752-a3-set-p1.png", "752 High St — PDF set page 2 (axon)"],
    ["plot-demo-a3-set-p0.png", "Demo house — PDF set page 1 (plan)"],
    ["section-demo-a3.png", "Demo house — section A-A"],
    ["renders/demo-exterior-1280x720.png", "Demo house — PBR exterior render"],
    ["renders/752-interior-960x540.png", "752 High St — PBR interior render"],
  ];
  const out = [];
  for (const [rel, title] of items) {
    const full = join(repoRoot, "deterministic", "benchmarks", "rust", rel);
    if (existsSync(full)) out.push({ name: rel, title, bytes: statSync(full).size, path: full });
  }
  return out;
}

export function readPreview(name, { repoRoot = REPO_ROOT } = {}) {
  const list = listPreviews({ repoRoot });
  const found = list.find((p) => p.name === name);
  if (!found) return null;
  return { name: found.name, path: found.path, buffer: readFileSync(found.path) };
}

export async function launcherState({ home, repoRoot = REPO_ROOT, baseUrl = "http://127.0.0.1:4580", clientVersion, manifest } = {}) {
  const p = ensureHome(home);
  const mfRes = manifest ? { ok: true, manifest } : loadManifest({ home, repoRoot });
  const manifestData = mfRes.manifest;
  const installed = installedVersions(home);
  const active = readActive(home)?.version || null;
  const currentVersion = clientVersion || (() => {
    try { return JSON.parse(readFileSync(join(repoRoot, "deterministic", "package.json"), "utf8")).version; } catch { return null; }
  })();
  const versions = (manifestData?.versions || []).map((v) => ({ ...v, installed: installed.includes(v.version), active: active === v.version }));
  for (const v of installed) {
    if (!versions.some((x) => x.version === v)) versions.push({ version: v, tag: `v${v}-deterministic`, channel: "local", installed: true, active: active === v });
  }
  versions.sort((a, b) => compareVersions(b.version, a.version));
  const server = await checkServer({ baseUrl, clientVersion: currentVersion });
  return {
    ok: true,
    manifest: manifestData,
    manifestOk: mfRes.ok,
    manifestErrors: mfRes.errors || [],
    manifestPath: mfRes.path || p.manifest,
    currentVersion,
    active,
    versions,
    installed,
    data: dataStatus(home),
    docs: listDocs({ repoRoot }),
    previews: listPreviews({ repoRoot }).map(({ name, title, bytes }) => ({ name, title, bytes })),
    server,
    paths: p,
  };
}
