import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { startWebServer as startDetWebServer } from "../deterministic/src/web/server.js";
import {
  VERSION_RE, validateManifest, ensureHome, launcherPaths, installVersion, reinstallVersion,
  switchVersion, uninstallVersion, migrateData, backupData, dataStatus, logout, deleteAccount,
  checkServer, listDocs, readDoc, listPreviews, readPreview, compareVersions, healthPayload,
} from "../deterministic/src/core/launcher.js";

function fixtureDir() {
  const dir = mkdtempSync(join(tmpdir(), "selm-fixture-"));
  mkdirSync(join(dir, "src"), { recursive: true });
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "selm-deterministic", version: "1.12.0" }));
  writeFileSync(join(dir, "README.md"), "# fixture\n");
  writeFileSync(join(dir, "src", "cli.js"), "export {};\n");
  return dir;
}

function manifestWith(versions) {
  return { schema: 1, latest: versions[0].version, versions };
}

const v110 = { version: "1.11.0", tag: "v1.11.0-deterministic", channel: "stable", dataSchema: 1, releasedAt: "2026-12-29T14:50:00Z", assets: { "linux-x86_64": "selm-1.11.0-linux-x86_64.tar.gz" } };
const v120 = { version: "1.12.0", tag: "v1.12.0-deterministic", channel: "stable", dataSchema: 1, releasedAt: "2026-12-29T16:40:00Z", assets: { "linux-x86_64": "selm-1.12.0-linux-x86_64.tar.gz" } };

test("launcher manifest validation accepts valid entries and rejects invalid versions/tags/traversal", () => {
  const good = manifestWith([v120, v110]);
  assert.equal(validateManifest(good).ok, true);
  assert.equal(VERSION_RE.test("1.12.0"), true);
  assert.equal(VERSION_RE.test("../1.2.3"), false);
  const badVersion = validateManifest(manifestWith([{ ...v120, version: "1.x" }]));
  assert.equal(badVersion.ok, false);
  assert.ok(badVersion.errors.some((e) => /invalid version/.test(e)));
  const badTag = validateManifest(manifestWith([{ ...v120, tag: "../evil" }]));
  assert.equal(badTag.ok, false);
  assert.ok(badTag.errors.some((e) => /invalid tag/.test(e)));
  const badAsset = validateManifest(manifestWith([{ ...v120, assets: { linux: "../../etc/passwd" } }]));
  assert.equal(badAsset.ok, false);
  assert.ok(badAsset.errors.some((e) => /invalid asset/.test(e)));
  const badDocs = validateManifest(manifestWith([{ ...v120, docs: "../secret.md" }]));
  assert.equal(badDocs.ok, false);
  const missingLatest = validateManifest({ schema: 1, latest: "9.9.9", versions: [v120] });
  assert.equal(missingLatest.ok, false);
  const dup = validateManifest(manifestWith([v120, { ...v120 }]));
  assert.equal(dup.ok, false);
  assert.equal(validateManifest(null).ok, false);
});

test("install, switch and reinstall versions never touch user data or account", () => {
  const home = mkdtempSync(join(tmpdir(), "selm-home-"));
  const src = fixtureDir();
  const manifest = manifestWith([v120, v110]);
  try {
    const p = ensureHome(home);
    writeFileSync(join(p.projects, "x.json"), JSON.stringify({ name: "Project X", version: 1 }));
    const accountRaw = JSON.stringify({ loggedIn: true, user: "owner" });
    writeFileSync(p.account, accountRaw);
    const projectRaw = readFileSync(join(p.projects, "x.json"), "utf8");
    assert.equal(installVersion(home, "1.11.0", { sourceDir: src }).ok, true);
    assert.equal(installVersion(home, "1.12.0", { sourceDir: src }).ok, true);
    assert.equal(installVersion(home, "1.12.0", { sourceDir: src }).ok, false);
    assert.equal(switchVersion(home, "1.11.0", { manifest }).ok, true);
    assert.equal(JSON.parse(readFileSync(p.active, "utf8")).version, "1.11.0");
    assert.equal(switchVersion(home, "1.12.0", { manifest }).ok, true);
    assert.equal(reinstallVersion(home, "1.12.0", { sourceDir: src }).ok, true);
    assert.equal(JSON.parse(readFileSync(p.active, "utf8")).version, "1.12.0");
    assert.equal(readFileSync(join(p.projects, "x.json"), "utf8"), projectRaw);
    assert.equal(readFileSync(p.account, "utf8"), accountRaw);
    assert.ok(existsSync(join(p.versions, "1.11.0", "package.json")));
    assert.ok(existsSync(join(p.versions, "1.12.0", "src", "cli.js")));
    const un = uninstallVersion(home, "1.11.0");
    assert.equal(un.ok, true);
    assert.equal(existsSync(join(p.versions, "1.11.0")), false);
    assert.equal(readFileSync(join(p.projects, "x.json"), "utf8"), projectRaw);
    const activeUn = uninstallVersion(home, "1.12.0");
    assert.equal(activeUn.ok, false);
    assert.ok(/confirm/.test(activeUn.error));
    assert.equal(uninstallVersion(home, "1.12.0", { confirm: true }).ok, true);
    assert.equal(existsSync(join(p.versions, "1.12.0")), false);
    assert.equal(readFileSync(join(p.projects, "x.json"), "utf8"), projectRaw);
    assert.equal(readFileSync(p.account, "utf8"), accountRaw);
    assert.equal(installVersion(home, "../evil", { sourceDir: src }).ok, false);
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(src, { recursive: true, force: true });
  }
});

test("data migration is backup-first, idempotent, and restores on failure", () => {
  const home = mkdtempSync(join(tmpdir(), "selm-home-"));
  try {
    const p = ensureHome(home);
    writeFileSync(join(p.projects, "x.json"), JSON.stringify({ name: "Keep me" }));
    const r1 = migrateData(home, 2);
    assert.equal(r1.ok, true);
    assert.equal(r1.migrated, true);
    assert.equal(r1.schema, 2);
    assert.ok(existsSync(r1.backup));
    assert.ok(existsSync(join(r1.backup, "projects", "x.json")));
    assert.ok(existsSync(join(p.data, "settings.json")));
    assert.equal(JSON.parse(readFileSync(p.schema, "utf8")).schema, 2);
    const backupsAfter1 = readdirSync(p.backups).length;
    const r2 = migrateData(home, 2);
    assert.equal(r2.ok, true);
    assert.equal(r2.migrated, false);
    assert.equal(readdirSync(p.backups).length, backupsAfter1);
    const home2 = mkdtempSync(join(tmpdir(), "selm-home-"));
    try {
      const p2 = ensureHome(home2);
      writeFileSync(join(p2.projects, "x.json"), JSON.stringify({ name: "Survive failure" }));
      const fail = migrateData(home2, 2, { failAt: 2 });
      assert.equal(fail.ok, false);
      assert.equal(fail.restored, true);
      assert.ok(/Simulated migration failure/.test(fail.error));
      assert.equal(JSON.parse(readFileSync(p2.schema, "utf8")).schema, 1);
      assert.equal(existsSync(join(p2.data, "settings.json")), false);
      assert.equal(readFileSync(join(p2.projects, "x.json"), "utf8"), JSON.stringify({ name: "Survive failure" }));
      assert.ok(readdirSync(p2.backups).length >= 1);
    } finally {
      rmSync(home2, { recursive: true, force: true });
    }
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("downgrade guard blocks switching to an older data schema unless forced", () => {
  const home = mkdtempSync(join(tmpdir(), "selm-home-"));
  const src = fixtureDir();
  const manifest = manifestWith([{ ...v120, dataSchema: 2 }, v110]);
  try {
    const p = ensureHome(home);
    writeFileSync(join(p.projects, "x.json"), JSON.stringify({ name: "Schema test" }));
    installVersion(home, "1.11.0", { sourceDir: src });
    installVersion(home, "1.12.0", { sourceDir: src });
    const up = switchVersion(home, "1.12.0", { manifest });
    assert.equal(up.ok, true);
    assert.equal(up.migrated, true);
    assert.equal(JSON.parse(readFileSync(p.schema, "utf8")).schema, 2);
    assert.ok(existsSync(up.backup));
    const blocked = switchVersion(home, "1.11.0", { manifest });
    assert.equal(blocked.ok, false);
    assert.ok(/Downgrade blocked/.test(blocked.error));
    assert.equal(JSON.parse(readFileSync(p.active, "utf8")).version, "1.12.0");
    const forced = switchVersion(home, "1.11.0", { manifest, force: true });
    assert.equal(forced.ok, true);
    assert.equal(JSON.parse(readFileSync(p.active, "utf8")).version, "1.11.0");
    assert.equal(readFileSync(join(p.projects, "x.json"), "utf8"), JSON.stringify({ name: "Schema test" }));
    const missing = switchVersion(home, "9.9.9", { manifest });
    assert.equal(missing.ok, false);
  } finally {
    rmSync(home, { recursive: true, force: true });
    rmSync(src, { recursive: true, force: true });
  }
});

test("logout keeps project data; delete account requires explicit confirmation", () => {
  const home = mkdtempSync(join(tmpdir(), "selm-home-"));
  try {
    const p = ensureHome(home);
    writeFileSync(p.account, JSON.stringify({ loggedIn: true, user: "owner" }));
    writeFileSync(join(p.projects, "keep.json"), JSON.stringify({ name: "Keep" }));
    const out = logout(home);
    assert.equal(out.ok, true);
    assert.equal(out.loggedOut, true);
    assert.equal(existsSync(p.account), false);
    assert.equal(existsSync(join(p.projects, "keep.json")), true);
    const noConfirm = deleteAccount(home);
    assert.equal(noConfirm.ok, false);
    assert.ok(/Confirmation required/.test(noConfirm.error));
    assert.equal(existsSync(join(p.projects, "keep.json")), true);
    writeFileSync(p.account, JSON.stringify({ loggedIn: true, user: "owner" }));
    const del = deleteAccount(home, { confirm: true });
    assert.equal(del.ok, true);
    assert.equal(del.deleted, true);
    assert.equal(existsSync(p.data), false);
    assert.equal(existsSync(p.account), false);
  } finally {
    rmSync(home, { recursive: true, force: true });
  }
});

test("server compatibility: /api/health and minClient handling across versions", async () => {
  const dir = mkdtempSync(join(tmpdir(), "selm-home-"));
  const prevHome = process.env.SELM_HOME;
  process.env.SELM_HOME = dir;
  const rt = new SelmRuntime({ name: "Health Web", dataDir: mkdtempSync(join(tmpdir(), "selm-data-")), sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const detDir = mkdtempSync(join(tmpdir(), "selm-det-"));
  const det = new SelmRuntime({ name: "Det Health", dataDir: detDir, sketchupUrl: "http://127.0.0.1:1" });
  const detSrv = await startDetWebServer(det, { port: 0, host: "127.0.0.1" });
  try {
    const h = await fetch(`http://127.0.0.1:${port}/api/health`).then((r) => r.json());
    assert.equal(h.ok, true);
    assert.equal(h.version, "1.44.0");
    assert.equal(h.apiVersion, "v1");
    assert.equal(h.minClient, "1.11.0");
    assert.equal(h.dataSchema, 1);
    const hd = await fetch(`http://127.0.0.1:${detSrv.port}/api/health`).then((r) => r.json());
    assert.equal(hd.ok, true);
    assert.equal(hd.version, "1.44.0");
    assert.equal(hd.apiVersion, "v1");
    assert.equal(hd.minClient, "1.11.0");
    const online = await checkServer({ baseUrl: `http://127.0.0.1:${port}`, clientVersion: "1.12.0" });
    assert.equal(online.status, "online");
    assert.equal(online.ok, true);
    const incompatible = await checkServer({ baseUrl: `http://127.0.0.1:${port}`, clientVersion: "1.10.0" });
    assert.equal(incompatible.status, "incompatible");
    assert.ok(/minClient/.test(incompatible.error));
    const offline = await checkServer({ baseUrl: "http://127.0.0.1:1", clientVersion: "1.12.0", timeoutMs: 300 });
    assert.equal(offline.status, "offline");
    assert.equal(offline.ok, false);
    assert.equal(compareVersions("1.12.0", "1.11.0"), 1);
    assert.equal(compareVersions("1.11.0", "1.11.0"), 0);
    assert.equal(compareVersions("1.10.9", "1.11.0"), -1);
    assert.equal(healthPayload({ version: "1.12.0", dataSchema: 2 }).dataSchema, 2);
  } finally {
    server.close();
    detSrv.server.close();
    if (prevHome === undefined) delete process.env.SELM_HOME; else process.env.SELM_HOME = prevHome;
    rmSync(dir, { recursive: true, force: true });
    rmSync(detDir, { recursive: true, force: true });
  }
});

test("docs and previews are available in-app without GitHub", async () => {
  const docs = listDocs();
  const paths = docs.map((d) => d.path);
  assert.ok(paths.includes("README.md"));
  assert.ok(paths.includes("CHANGELOG.md"));
  assert.ok(paths.includes("docs/launcher.md"));
  const readme = readDoc("README.md");
  assert.equal(readme.ok, true);
  assert.ok(readme.content.includes("SELM"));
  const launcherDoc = readDoc("docs/launcher.md");
  assert.equal(launcherDoc.ok, true);
  assert.ok(/Launcher/.test(launcherDoc.content));
  const traversal = readDoc("../package.json");
  assert.equal(traversal.ok, false);
  const previews = listPreviews();
  assert.ok(previews.length >= 1);
  const pv = readPreview(previews[0].name);
  assert.ok(pv && pv.buffer.length > 1000);
  assert.equal(readPreview("../etc/passwd"), null);
  const dir = mkdtempSync(join(tmpdir(), "selm-home-"));
  const prevHome = process.env.SELM_HOME;
  process.env.SELM_HOME = dir;
  const rt = new SelmRuntime({ name: "Launcher Web", dataDir: mkdtempSync(join(tmpdir(), "selm-data-")), sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  try {
    const html = await fetch(`http://127.0.0.1:${port}/launcher`).then((r) => r.text());
    assert.ok(html.includes("SELM Launcher"));
    assert.ok(html.includes("Dokumentasi in-app"));
    assert.ok(html.includes("Preview"));
    assert.ok(!html.includes("github.com"));
    const list = await fetch(`http://127.0.0.1:${port}/api/launcher/docs`).then((r) => r.json());
    assert.equal(list.ok, true);
    assert.ok(list.docs.some((d) => d.path === "docs/launcher.md"));
    const doc = await fetch(`http://127.0.0.1:${port}/api/launcher/docs?path=docs/launcher.md`).then((r) => r.json());
    assert.equal(doc.ok, true);
    assert.ok(doc.content.includes("Launcher"));
    const bad = await fetch(`http://127.0.0.1:${port}/api/launcher/docs?path=../package.json`).then((r) => r.json());
    assert.equal(bad.ok, false);
    const img = await fetch(`http://127.0.0.1:${port}/api/launcher/preview/${encodeURIComponent(previews[0].name)}`);
    assert.equal(img.status, 200);
    assert.match(img.headers.get("content-type"), /image\/png/);
    assert.ok((await img.arrayBuffer()).byteLength > 1000);
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/launcher/preview/nope.png`)).status, 404);
  } finally {
    server.close();
    if (prevHome === undefined) delete process.env.SELM_HOME; else process.env.SELM_HOME = prevHome;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("launcher state, web actions and CLI work against a temp SELM_HOME", async () => {
  const dir = mkdtempSync(join(tmpdir(), "selm-home-"));
  const prevHome = process.env.SELM_HOME;
  process.env.SELM_HOME = dir;
  const p = ensureHome(dir);
  writeFileSync(join(p.projects, "demo.json"), JSON.stringify({ name: "Demo" }));
  writeFileSync(p.account, JSON.stringify({ loggedIn: true, user: "owner" }));
  const rt = new SelmRuntime({ name: "Launcher Actions", dataDir: mkdtempSync(join(tmpdir(), "selm-data-")), sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  const post = (path, body) => fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body || {}) }).then((r) => r.json());
  try {
    const st = await fetch(`${base}/api/launcher/state`).then((r) => r.json());
    assert.equal(st.ok, true);
    assert.equal(st.active, null);
    assert.equal(st.manifest.latest, "1.44.0");
    assert.ok(st.versions.some((v) => v.version === "1.12.0" && v.installed === false));
    assert.equal(st.data.projects, 1);
    assert.equal(st.data.account.loggedIn, true);
    assert.equal(st.server.status, "online");
    assert.ok(st.docs.length > 3);
    assert.ok(st.previews.length >= 1);
    const inst = await post("/api/launcher/install", { version: "1.12.0" });
    assert.equal(inst.ok, true);
    assert.ok(existsSync(join(p.versions, "1.12.0", "package.json")));
    const sw = await post("/api/launcher/switch", { version: "1.12.0" });
    assert.equal(sw.ok, true);
    assert.equal(sw.active, "1.12.0");
    assert.equal(JSON.parse(readFileSync(p.active, "utf8")).version, "1.12.0");
    const re = await post("/api/launcher/reinstall", { version: "1.12.0" });
    assert.equal(re.ok, true);
    assert.equal(readFileSync(join(p.projects, "demo.json"), "utf8"), JSON.stringify({ name: "Demo" }));
    assert.equal(readFileSync(p.account, "utf8"), JSON.stringify({ loggedIn: true, user: "owner" }));
    const bk = await post("/api/launcher/data/backup", {});
    assert.equal(bk.ok, true);
    assert.ok(existsSync(bk.path));
    assert.equal(dataStatus(dir).backups >= 1, true);
    const blocked = await post("/api/launcher/uninstall", { version: "1.12.0" });
    assert.equal(blocked.ok, false);
    const out = await post("/api/launcher/account/logout", {});
    assert.equal(out.ok, true);
    assert.equal(existsSync(p.account), false);
    assert.equal(existsSync(join(p.projects, "demo.json")), true);
    const noDel = await post("/api/launcher/account/delete", {});
    assert.equal(noDel.ok, false);
    const cliList = JSON.parse(execFileSync(process.execPath, ["deterministic/src/cli.js", "launcher", "list", "--home", dir, "--json"], { encoding: "utf8", timeout: 30000 }));
    assert.equal(cliList.active, "1.12.0");
    assert.equal(cliList.data.projects, 1);
    const cliDocs = execFileSync(process.execPath, ["deterministic/src/cli.js", "launcher", "docs", "docs/launcher.md"], { encoding: "utf8", timeout: 30000 });
    assert.ok(cliDocs.includes("Launcher"));
    const cliData = JSON.parse(execFileSync(process.execPath, ["deterministic/src/cli.js", "launcher", "data", "status", "--home", dir], { encoding: "utf8", timeout: 30000 }));
    assert.equal(cliData.projects, 1);
    const guiMain = readFileSync("deterministic/rust/crates/selm-gui/src/main.rs", "utf8");
    assert.ok(guiMain.startsWith("#![cfg_attr(not(debug_assertions), windows_subsystem = \"windows\")]"));
    assert.ok(guiMain.includes("with_icon(") && guiMain.includes("selm-icon-128.rgba") && guiMain.includes("selm-gui error log:"));
    assert.ok(existsSync("deterministic/rust/crates/selm-gui/assets/selm-icon-128.rgba"));
    assert.ok(existsSync("docs/assets/selm-icon.png") && existsSync("docs/assets/selm-icon.ico") && existsSync("docs/assets/selm-icon.svg"));
    const desk = readFileSync("deterministic/packaging/selm-deterministic.desktop", "utf8");
    assert.ok(desk.includes("Terminal=false") && desk.includes("Icon=selm-deterministic") && desk.includes("Exec=selm-gui"));
    const wf = readFileSync(".github/workflows/release-archives.yml", "utf8");
    assert.ok(wf.includes("selm-deterministic.desktop") && wf.includes("selm-deterministic.ico") && wf.includes("share/icons/hicolor/scalable/apps/selm-deterministic.svg"));
  } finally {
    server.close();
    if (prevHome === undefined) delete process.env.SELM_HOME; else process.env.SELM_HOME = prevHome;
    rmSync(dir, { recursive: true, force: true });
  }
});
