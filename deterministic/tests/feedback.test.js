import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  addFeedback, listFeedback, updateFeedbackStatus, feedbackStats, feedbackToMarkdown,
  createFeedbackEntry, feedbackFile, feedbackToCSV,
} from "../src/core/feedback.js";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";

test("feedback: entry validation and normalisation", () => {
  const bad = createFeedbackEntry({ message: "x" });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors[0].includes("at least"));
  const good = createFeedbackEntry({ message: "  Halaman elevasi   kadang kosong ", kind: "BUG", severity: "high", contact: "a@b.c" }, { now: 1700000000000, edition: "SELM Deterministic 1.9.0" });
  assert.equal(good.ok, true);
  assert.equal(good.entry.kind, "bug");
  assert.equal(good.entry.severity, "high");
  assert.equal(good.entry.message, "Halaman elevasi kadang kosong");
  assert.equal(good.entry.status, "new");
  assert.ok(good.entry.id.startsWith("fb_"));
});

test("feedback: store round-trip, statuses and markdown", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-fb-"));
  const a = await addFeedback(dir, { message: "Tambah mode gelap", kind: "idea" });
  const b = await addFeedback(dir, { message: "Grid 1 m menutupi label", kind: "bug", severity: "high" });
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  const all = await listFeedback(dir);
  assert.equal(all.length, 2);
  assert.equal(all[0].id, b.entry.id);
  const bugs = await listFeedback(dir, { kind: "bug" });
  assert.equal(bugs.length, 1);
  const upd = await updateFeedbackStatus(dir, a.entry.id, "triaged", "sudah dicek");
  assert.equal(upd.ok, true);
  assert.equal(upd.item.status, "triaged");
  assert.equal(upd.item.notes[0].text, "sudah dicek");
  const badStatus = await updateFeedbackStatus(dir, a.entry.id, "wontfix-lol");
  assert.equal(badStatus.ok, false);
  const missing = await updateFeedbackStatus(dir, "fb_missing", "resolved");
  assert.equal(missing.ok, false);
  const stats = feedbackStats(await listFeedback(dir));
  assert.equal(stats.total, 2);
  assert.equal(stats.byStatus.triaged, 1);
  assert.equal(stats.byStatus.new, 1);
  const md = feedbackToMarkdown(await listFeedback(dir));
  assert.ok(md.includes("Tambah mode gelap"));
  assert.ok(md.includes("Total: **2**"));
  assert.ok(feedbackFile(dir).endsWith(join("feedback", "inbox.json")));
});

test("feedback: moderation rejects oversized or empty payloads", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-fb-"));
  const empty = await addFeedback(dir, { message: "   " });
  assert.equal(empty.ok, false);
  const long = await addFeedback(dir, { message: "x".repeat(5000) });
  assert.equal(long.ok, true);
  assert.equal(long.entry.message.length, 4000);
});

test("feedback: web API accepts, lists, filters and exports", async () => {
  const dir = await mkdtemp(join(tmpdir(), "selm-fb-api-"));
  const rt = new SelmRuntime({ name: "Feedback Test", dataDir: dir, sketchupUrl: "http://127.0.0.1:1" });
  const { server, port } = await startWebServer(rt, { port: 0 });
  const base = `http://127.0.0.1:${port}`;
  try {
    const posted = await fetch(base + "/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "Tombol render kadang tidak merespons", kind: "bug", severity: "high", route: "/" }),
    }).then((r) => r.json());
    assert.equal(posted.ok, true);
    assert.equal(posted.entry.kind, "bug");
    assert.equal(posted.entry.project, "Feedback Test");

    const rejected = await fetch(base + "/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "" }),
    });
    assert.equal(rejected.status, 400);

    const listed = await fetch(base + "/api/feedback").then((r) => r.json());
    assert.equal(listed.ok, true);
    assert.equal(listed.items.length, 1);
    assert.equal(listed.stats.total, 1);

    const md = await fetch(base + "/api/feedback?format=md").then((r) => r.text());
    assert.ok(md.includes("Tombol render kadang tidak merespons"));

    const csvText = await fetch(base + "/api/feedback?format=csv").then((r) => r.text());
    const lines = csvText.trim().split("\n");
    assert.equal(lines[0], "id,createdAt,status,kind,severity,contact,route,project,edition,message");
    assert.equal(lines.length, 2);
    assert.ok(lines[1].includes("Tombol render kadang tidak merespons"));

    const upd = await fetch(base + "/api/feedback/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: posted.entry.id, status: "resolved", note: "fixed in 1.10.0" }),
    }).then((r) => r.json());
    assert.equal(upd.ok, true);
    assert.equal(upd.item.status, "resolved");

    const filtered = await fetch(base + "/api/feedback?status=resolved").then((r) => r.json());
    assert.equal(filtered.items.length, 1);
    assert.equal(filtered.items[0].id, posted.entry.id);
    const none = await fetch(base + "/api/feedback?status=new").then((r) => r.json());
    assert.equal(none.items.length, 0);

    const nope = await fetch(base + "/api/feedback/status", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id: "fb_missing", status: "resolved" }),
    });
    assert.equal(nope.status, 404);

    const ui = await fetch(base + "/").then((r) => r.text());
    assert.ok(ui.includes('data-tab="feedback"'));
    assert.ok(ui.includes('id="shortcuts-overlay"'));
    assert.ok(ui.includes('id="feedback-filter-status"'));
    assert.ok(ui.includes('id="feedback-filter-kind"'));
    assert.ok(ui.includes("feedback-form"));
  } finally {
    server.close();
  }
});

test("feedback: CSV escapes commas and quotes", () => {
  const csv = feedbackToCSV([
    { id: "fb_1", createdAt: "t", status: "new", kind: "idea", severity: "low", contact: "", route: "/", project: "P", edition: "E", message: 'hello, "world"' },
  ]);
  assert.ok(csv.includes('"hello, ""world"""'));
  assert.equal(csv.trim().split("\n").length, 2);
});
