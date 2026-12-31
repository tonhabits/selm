#!/usr/bin/env node
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

export const COMPANION_SOURCES = [
  "deterministic/docs/*.md",
  "docs/launcher.md",
  "docs/release-notes/v*.md",
  "README.md",
  "CHANGELOG.md",
  "deterministic/scripts/*",
  "deterministic/benchmarks/rust/{plot-*,section-*,rust-validation.*}",
];

export const EXPECTED_DOC_NAMES = [
  "architecture.md",
  "autocad-setup.md",
  "feedback.md",
  "loop-notes.md",
  "portfolio.md",
  "recovery-autocad.md",
  "recovery-sketchup.md",
  "replacement-matrix.md",
  "roadmap.md",
  "rust-app.md",
  "sketchup-setup.md",
];

export const EXPECTED_SCRIPT_NAMES = [
  "autocad-com.ps1",
  "autoloop-benchmark.sh",
  "bench-752-vector.py",
  "bench-752.mjs",
  "compare-llm-local.py",
  "dwg-version-coverage.mjs",
  "eval-llm-output.mjs",
  "eval-nano.mjs",
  "export-all.mjs",
  "gen-rust-validation.py",
  "instabox-autoloop.sh",
  "install-instabox-autoloop.sh",
  "make-env-map.py",
  "record-walkthrough.mjs",
  "rs-bridge.mjs",
  "selm-autopilot.mjs",
  "smoke-gui.sh",
  "validate-external.mjs",
  "validate_external.py",
  "verify-evidence.py",
  "verify.sh",
];

export const EXPECTED_BENCHMARK_NAMES = [
  "plot-752-a3-set-p0.png",
  "plot-752-a3-set-p1.png",
  "plot-752-a3-set-p2.png",
  "plot-752-a3-set-p3.png",
  "plot-752-a3-set.pdf",
  "plot-demo-a3-set-p0.png",
  "plot-demo-a3-set-p1.png",
  "plot-demo-a3-set-p2.png",
  "plot-demo-a3-set-p3.png",
  "plot-demo-a3-set.pdf",
  "rust-validation.json",
  "rust-validation.md",
  "section-752-a3.pdf",
  "section-752-a3.png",
  "section-demo-a3.pdf",
  "section-demo-a3.png",
];

export const EXPECTED_COUNT = 52;

function sha256Hex(value) {
  return createHash("sha256").update(value).digest("hex");
}

export function assetNameFor(relPath) {
  const match = /^docs\/release-notes\/(v.+)\.md$/.exec(relPath);
  if (match) return `release-notes-${match[1]}.md`;
  return basename(relPath);
}

function resolveVersion(root, version) {
  if (version) return version;
  try {
    const pkg = JSON.parse(readFileSync(join(root, "deterministic/package.json"), "utf8"));
    if (pkg.version) return String(pkg.version);
  } catch {
    // fall through to release notes
  }
  const dir = join(root, "docs/release-notes");
  if (existsSync(dir)) {
    const versions = readdirSync(dir)
      .map((name) => /^v(.+)\.md$/.exec(name)?.[1])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (versions.length) return versions[versions.length - 1];
  }
  return null;
}

function listTopLevel(root, relDir, predicate) {
  const dir = join(root, relDir);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && predicate(entry.name))
    .map((entry) => `${relDir}/${entry.name}`)
    .sort();
}

export function assertNoCollision(list) {
  const seen = new Set();
  for (const item of list) {
    const name = typeof item === "string" ? basename(item) : (item.name || basename(item.path));
    if (seen.has(name)) throw new Error(`duplicate asset name: ${name}`);
    seen.add(name);
  }
  return list;
}

export function companionAssets({ root = repoRoot, version } = {}) {
  const relPaths = [];
  relPaths.push(...listTopLevel(root, "deterministic/docs", (name) => name.endsWith(".md")));

  const resolvedVersion = resolveVersion(root, version);
  const explicit = [
    "docs/launcher.md",
    resolvedVersion ? `docs/release-notes/v${resolvedVersion}.md` : null,
    "README.md",
    "CHANGELOG.md",
  ];
  for (const rel of explicit) {
    if (rel && existsSync(join(root, rel))) relPaths.push(rel);
  }

  for (const name of EXPECTED_SCRIPT_NAMES) {
    const rel = `deterministic/scripts/${name}`;
    if (existsSync(join(root, rel))) relPaths.push(rel);
  }
  for (const name of EXPECTED_BENCHMARK_NAMES) {
    const rel = `deterministic/benchmarks/rust/${name}`;
    if (existsSync(join(root, rel))) relPaths.push(rel);
  }

  const assets = relPaths.map((rel) => {
    const data = readFileSync(join(root, rel));
    return {
      name: assetNameFor(rel),
      path: rel,
      bytes: data.length,
      sha256: sha256Hex(data),
    };
  });
  assertNoCollision(assets);
  assets.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  return assets;
}

export function companionManifest({ root = repoRoot, version } = {}) {
  const assets = companionAssets({ root, version });
  const names = assets.map((asset) => asset.name);
  const byName = new Map(assets.map((asset) => [asset.name, asset]));
  const bytes = assets.reduce((sum, asset) => sum + asset.bytes, 0);
  const lines = names.map((name) => `${name}:${byName.get(name).sha256}\n`).join("");
  return { count: assets.length, names, bytes, sha256: sha256Hex(lines) };
}

function expectedNames(root) {
  const version = resolveVersion(root);
  const names = [
    ...EXPECTED_DOC_NAMES,
    "launcher.md",
    version ? `release-notes-v${version}.md` : null,
    "README.md",
    "CHANGELOG.md",
    ...EXPECTED_SCRIPT_NAMES,
    ...EXPECTED_BENCHMARK_NAMES,
  ].filter(Boolean);
  return names.sort();
}

function runCheck(root) {
  const assets = companionAssets({ root });
  const names = assets.map((asset) => asset.name);
  const expected = expectedNames(root);
  const missing = expected.filter((name) => !names.includes(name));
  const extra = names.filter((name) => !expected.includes(name));
  const nonFlat = names.filter((name) => name.includes("/") || name.includes("\\"));
  const problems = [];
  if (names.length !== EXPECTED_COUNT) problems.push(`count ${names.length} != ${EXPECTED_COUNT}`);
  if (missing.length) problems.push(`missing: ${missing.join(", ")}`);
  if (extra.length) problems.push(`extra: ${extra.join(", ")}`);
  if (nonFlat.length) problems.push(`non-flat names: ${nonFlat.join(", ")}`);
  if (problems.length) {
    console.error(`RELEASE_ASSETS_MISMATCH: ${problems.join("; ")}`);
    process.exitCode = 1;
    return false;
  }
  console.log(`RELEASE_ASSETS_OK count=${names.length}`);
  return true;
}

function isMain() {
  return process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
}

if (isMain()) {
  const args = process.argv.slice(2);
  if (args.includes("--list")) {
    for (const asset of companionAssets()) console.log(asset.name);
  } else if (args.includes("--json")) {
    console.log(JSON.stringify(companionAssets(), null, 2));
  } else if (args.includes("--check")) {
    runCheck(repoRoot);
  } else {
    console.error("usage: release-assets.mjs --list | --json | --check");
    process.exitCode = 1;
  }
}
