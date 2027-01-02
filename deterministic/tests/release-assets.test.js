import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import {
  COMPANION_SOURCES,
  EXPECTED_COUNT,
  assertNoCollision,
  companionAssets,
  companionManifest,
  repoRoot,
} from "../scripts/release-assets.mjs";

test("release-assets: companionAssets returns 52 flat sorted names", () => {
  const assets = companionAssets();
  assert.equal(EXPECTED_COUNT, 52);
  assert.equal(COMPANION_SOURCES.length, 7);
  assert.equal(assets.length, 52);
  const names = assets.map((asset) => asset.name);
  assert.equal(new Set(names).size, 52);
  assert.ok(names.every((name) => !name.includes("/") && !name.includes("\\")));
  assert.deepEqual(names, [...names].sort());
});

test("release-assets: every path exists and bytes match file size", () => {
  const assets = companionAssets();
  for (const asset of assets) {
    const abs = join(repoRoot, asset.path);
    assert.ok(existsSync(abs), `missing ${asset.path}`);
    assert.equal(asset.bytes, statSync(abs).size, asset.path);
    assert.match(asset.sha256, /^[0-9a-f]{64}$/);
  }
});

test("release-assets: assertNoCollision rejects duplicate basenames", () => {
  assert.throws(() => assertNoCollision(["a/x.md", "b/x.md"]), /duplicate asset name: x\.md/);
  assert.doesNotThrow(() => assertNoCollision(["a/x.md", "b/y.md"]));
});

test("release-assets: companionManifest is deterministic and sorted", () => {
  const first = companionManifest();
  const second = companionManifest();
  assert.equal(first.count, 52);
  assert.deepEqual(first.names, [...first.names].sort());
  assert.equal(first.sha256, second.sha256);
  assert.equal(first.bytes, second.bytes);
  assert.match(first.sha256, /^[0-9a-f]{64}$/);
});

test("release-assets: sync workflow uploads 52 companions and verifies 60 total", () => {
  const wf = readFileSync(join(repoRoot, ".github/workflows/sync-release-assets.yml"), "utf8");
  for (const needle of [
    "workflow_dispatch:",
    "sync-release-assets-${{ inputs.tag }}",
    "release-assets.mjs --check",
    'test "${#FILES[@]}" -eq 52',
    'until gh release upload "$TAG" "${FILES[@]}" --clobber',
    'if [ "$attempt" -ge 3 ]',
    "sleep $((attempt * 5))",
    '[ "$COUNT" -ne 60 ]',
    "Guard release tag matches source version",
    "refusing to sync: tag",
    'test -f "docs/release-notes/v${VERSION}.md"',
    "update_body",
    'gh release edit "$TAG" --repo "${{ github.repository }}" --notes-file "$NOTES"',
  ]) {
    assert.ok(wf.includes(needle), `missing workflow fragment: ${needle}`);
  }
  assert.ok(!wf.includes("actions/checkout"));
});

test("release-assets: mapping rules for release notes, scripts, root docs and launcher", () => {
  const assets = companionAssets();
  const byName = new Map(assets.map((asset) => [asset.name, asset]));
  assert.equal(byName.get("launcher.md").path, "docs/launcher.md");
  assert.equal(byName.get("README.md").path, "README.md");
  assert.equal(byName.get("CHANGELOG.md").path, "CHANGELOG.md");
  assert.equal(byName.get("autocad-com.ps1").path, "deterministic/scripts/autocad-com.ps1");
  assert.equal(byName.get("roadmap.md").path, "deterministic/docs/roadmap.md");
  assert.ok(!byName.has("bench-state.mjs"));
  const current = assets.filter((asset) => /^release-notes-v\d+\.\d+\.\d+\.md$/.test(asset.name));
  assert.equal(current.length, 1);
  assert.equal(current[0].path, `docs/release-notes/v${current[0].name.replace(/^release-notes-v/, "").replace(/\.md$/, "")}.md`);
  const old = companionAssets({ version: "1.34.0" }).find((asset) => asset.name === "release-notes-v1.34.0.md");
  assert.ok(old);
  assert.equal(old.path, "docs/release-notes/v1.34.0.md");
});
