import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { findClashes } from "../src/core/clash.js";
import { box } from "../src/core/solids.js";
import { MODEL_FORMATS } from "../src/core/model-export.js";
import {
  BCF_DEFAULTS, BCF_HONESTY_NOTES, bcfGuid, bcfTopicsFromClashes,
  bcfTopicsFromReview, bcfViewpoint, bcfMarkupXML, bcfFromDesign,
  bcfSummary, validateBcf,
} from "../src/core/bcf.js";

async function bcfRuntime(name = "BCF Lite Demo") {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-bcf-"));
  const rt = new SelmRuntime({ name, dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  await rt.runTool("selm.clash.check");
  return rt;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function parseZipStore(buf) {
  const entries = [];
  let offset = 0;
  while (offset + 30 <= buf.length && buf.readUInt32LE(offset) === 0x04034b50) {
    const method = buf.readUInt16LE(offset + 8);
    const crc = buf.readUInt32LE(offset + 14);
    const size = buf.readUInt32LE(offset + 18);
    const nameLen = buf.readUInt16LE(offset + 26);
    const extraLen = buf.readUInt16LE(offset + 28);
    const name = buf.subarray(offset + 30, offset + 30 + nameLen).toString("utf8");
    const data = buf.subarray(offset + 30 + nameLen + extraLen, offset + 30 + nameLen + extraLen + size);
    entries.push({ name, method, crc, size, data });
    offset += 30 + nameLen + extraLen + size;
  }
  assert.equal(buf.readUInt32LE(offset), 0x02014b50, "central directory follows local entries");
  const eocd = buf.length - 22;
  assert.equal(buf.readUInt32LE(eocd), 0x06054b50, "EOCD present");
  assert.equal(buf.readUInt16LE(eocd + 10), entries.length, "EOCD entry count");
  assert.equal(buf.readUInt32LE(eocd + 16), offset, "EOCD central directory offset");
  return entries;
}

const guidRe = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

test("BCF export is byte/hash deterministic and contains bcf.version plus two entries per topic", async () => {
  const rt = await bcfRuntime("BCF Determinism");
  try {
    assert.deepEqual(BCF_DEFAULTS, {
      version: "2.1", author: "selm@local", topicType: "Clash", topicStatus: "Open",
      priority: "Normal", stamp: "1970-01-01T00:00:00", maxTopics: 200, scale: 1.0, aspect: 1.7777778,
    });
    assert.equal(BCF_HONESTY_NOTES.length, 3);
    const design = rt.project.design;
    const first = bcfFromDesign(design);
    const second = bcfFromDesign(design);
    assert.ok(first instanceof Uint8Array);
    assert.equal(Buffer.compare(Buffer.from(first), Buffer.from(second)), 0);
    const sum1 = bcfSummary(design);
    const sum2 = bcfSummary(design);
    assert.deepEqual(sum1, sum2);
    assert.equal(sum1.ok, true);
    assert.equal(sum1.topics, 31);
    assert.equal(sum1.viewpoints, 31);
    assert.equal(sum1.entries, 63);
    assert.equal(sum1.bytesLength, first.length);
    assert.equal(sum1.hash, createHash("sha256").update(first).digest("hex").slice(0, 12));
    assert.equal(sum1.truncated, undefined);
    const entries = parseZipStore(first);
    assert.equal(entries[0].name, "bcf.version");
    assert.equal(entries[0].data.toString("utf8").trim(), "2.1");
    assert.equal(entries.length, 1 + 2 * 31);
    assert.ok(entries.some((e) => e.data.toString("utf8").includes("1970-01-01T00:00:00")));
    assert.ok(!entries.some((e) => e.data.toString("utf8").includes(new Date().getFullYear() + "-")));
    assert.equal(validateBcf(design).ok, true);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("BCF zip is a valid store-only archive with CRC32, bcf.version first and XML entries", async () => {
  const rt = await bcfRuntime("BCF Zip");
  try {
    const bytes = bcfFromDesign(rt.project.design);
    const entries = parseZipStore(bytes);
    assert.equal(entries[0].name, "bcf.version");
    assert.equal(entries[0].method, 0);
    for (const e of entries) {
      assert.equal(e.method, 0, `entry ${e.name} is store-only`);
      assert.equal(crc32(e.data), e.crc, `CRC matches for ${e.name}`);
    }
    const topics = bcfTopicsFromClashes(findClashes(rt.project.design));
    assert.equal(entries.length, 1 + 2 * topics.length);
    for (const topic of topics) {
      const markup = entries.find((e) => e.name === `${topic.guid}/markup.bcf`);
      const viewpoint = entries.find((e) => e.name === `${topic.guid}/viewpoint.bcfv`);
      assert.ok(markup, `markup exists for ${topic.guid}`);
      assert.ok(viewpoint, `viewpoint exists for ${topic.guid}`);
      const m = markup.data.toString("utf8");
      const v = viewpoint.data.toString("utf8");
      assert.ok(m.startsWith("<?xml"));
      assert.ok(m.includes("<Markup>"));
      assert.ok(m.includes("<Topic "));
      assert.ok(v.startsWith("<?xml"));
      assert.ok(v.includes("<VisualizationInfo "));
      assert.ok(v.includes("<OrthogonalCamera>"));
    }
    assert.deepEqual(MODEL_FORMATS, ["glb", "obj", "stl", "ifc", "step", "3mf", "pdf"]);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("31 demo house clashes become 31 unique BCF topics with IfcGuid selection and camera", async () => {
  const rt = await bcfRuntime("BCF Topics");
  try {
    const clashes = findClashes(rt.project.design);
    const topics = bcfTopicsFromClashes(clashes);
    assert.equal(topics.length, 31);
    assert.equal(topics[0].key, "clash_0001");
    assert.equal(topics[0].title, "Clash wall_0001 vs wall_0002");
    assert.equal(topics[0].description, "kind=wall/wall overlap=[75,75,2800] mm volume=0.0158 m3");
    assert.deepEqual(topics[0].elements, ["wall_0001", "wall_0002"]);
    assert.equal(topics[0].guid, bcfGuid("clash_0001"));
    assert.match(topics[0].guid, guidRe);
    const guids = new Set(topics.map((t) => t.guid));
    assert.equal(guids.size, 31);
    for (const t of topics) assert.match(t.guid, guidRe);
    const reversed = bcfTopicsFromClashes([...clashes].reverse());
    assert.deepEqual(reversed, topics);
    const markup = bcfMarkupXML([topics[0]]);
    assert.ok(markup.includes('TopicType="Clash"'));
    assert.ok(markup.includes('TopicStatus="Open"'));
    assert.ok(markup.includes("<Viewpoint>viewpoint.bcfv</Viewpoint>"));
    const vp = bcfViewpoint(topics[0]);
    assert.ok(vp.includes('<Component IfcGuid="wall_0001" />'));
    assert.ok(vp.includes('<Component IfcGuid="wall_0002" />'));
    assert.ok(vp.includes("<X>20762.5</X>"));
    assert.ok(vp.includes("<Y>15037.5</Y>"));
    assert.ok(vp.includes("<Z>16400</Z>"));
    assert.ok(vp.includes("<CameraDirection>\n      <X>-1</X>\n      <Y>-1</Y>\n      <Z>-1</Z>\n    </CameraDirection>"));
    assert.ok(vp.includes("<CameraUpVector>\n      <X>0</X>\n      <Y>0</Y>\n      <Z>1</Z>\n    </CameraUpVector>"));
    assert.ok(vp.includes("<ViewToWorldScale>1</ViewToWorldScale>"));
    assert.ok(vp.includes("<AspectRatio>1.7777778</AspectRatio>"));
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("BCF XML escapes title, description and IfcGuid values without raw ampersand or angle brackets", async () => {
  const rt = await bcfRuntime("BCF Escape");
  try {
    const topic = {
      guid: bcfGuid("escape"),
      key: "escape",
      title: 'A & B <x> "q"',
      description: "it's & < > \" ok",
      elements: ['E & "1" <x>'],
    };
    const markup = bcfMarkupXML([topic]);
    assert.ok(markup.includes("<Title>A &amp; B &lt;x&gt; &quot;q&quot;</Title>"));
    assert.ok(markup.includes("<Description>it&apos;s &amp; &lt; &gt; &quot; ok</Description>"));
    assert.ok(!/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(markup));
    assert.ok(markup.includes("&lt;x&gt;"));
    const vp = bcfViewpoint(topic);
    assert.ok(vp.includes('IfcGuid="E &amp; &quot;1&quot; &lt;x&gt;"'));
    assert.equal(validateBcf(rt.project.design, { topics: [topic] }).ok, true);
    const design = {
      elements: [
        { id: 'A & B <x> "q"', type: "wall", layer: "A-WALL", solids: [box({ x: 0, y: 0, z: 0, w: 2000, d: 2000, h: 2000 })] },
        { id: "wall_0002", type: "wall", layer: "A-WALL", solids: [box({ x: 1000, y: 1000, z: 0, w: 2000, d: 2000, h: 2000 })] },
      ],
    };
    const bytes = bcfFromDesign(design);
    const entries = parseZipStore(bytes);
    const markupEntry = entries.find((e) => e.name.endsWith("/markup.bcf"));
    assert.ok(markupEntry);
    const text = markupEntry.data.toString("utf8");
    assert.ok(text.includes("&amp;"));
    assert.ok(text.includes("&lt;x&gt;"));
    assert.ok(text.includes("&quot;q&quot;"));
    assert.equal(validateBcf(design).ok, true);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("review topics, empty design, maxTopics truncation, tools, API and UI work", async () => {
  const rt = await bcfRuntime("BCF Review Web");
  const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
  const base = `http://127.0.0.1:${port}`;
  try {
    const review = { "A-101": { status: "cleared", note: "cek ulang" } };
    rt.project.sheetReview = review;
    const reviewTopics = bcfTopicsFromReview(rt.project.design, { review });
    assert.equal(reviewTopics.length, 1);
    assert.equal(reviewTopics[0].key, "review:A-101");
    assert.equal(reviewTopics[0].title, "Sheet A-101 cleared");
    assert.equal(reviewTopics[0].description, "cek ulang");
    assert.equal(bcfTopicsFromReview({ sheetReview: { "A-101": { status: "cleared", note: "cek ulang" } } }).length, 1);
    assert.equal(bcfTopicsFromReview({ "A-102": { status: "pending" } }).length, 0);
    const reviewOnly = bcfSummary(rt.project.design, { source: "review", review });
    assert.equal(reviewOnly.topics, 1);
    assert.equal(reviewOnly.entries, 3);

    const truncated = bcfSummary(rt.project.design, { maxTopics: 2 });
    assert.equal(truncated.topics, 2);
    assert.equal(truncated.truncated, true);
    assert.equal(truncated.entries, 5);
    assert.equal(bcfTopicsFromClashes(findClashes(rt.project.design), { maxTopics: 2 }).length, 2);
    assert.equal(parseZipStore(bcfFromDesign(rt.project.design, { maxTopics: 2 })).length, 5);

    const summaryRes = await fetch(`${base}/api/bcf/summary`).then((r) => r.json());
    assert.equal(summaryRes.ok, true);
    assert.equal(summaryRes.summary.topics, 32);
    assert.equal(summaryRes.summary.viewpoints, 32);
    assert.equal(summaryRes.summary.entries, 65);

    const bcfRes = await fetch(`${base}/api/export/bcf`);
    assert.equal(bcfRes.status, 200);
    assert.equal(bcfRes.headers.get("content-type"), "application/octet-stream");
    assert.match(bcfRes.headers.get("content-disposition") || "", /attachment; filename="selm-issues\.bcf"/);
    const bcfBytes = Buffer.from(await bcfRes.arrayBuffer());
    assert.equal(bcfBytes.subarray(0, 4).toString("latin1"), "PK\u0003\u0004");
    assert.equal(bcfBytes.length, summaryRes.summary.bytesLength);

    const tool = await rt.runTool("selm.bcf.export");
    assert.equal(tool.ok, true);
    assert.equal(tool.format, "summary");
    assert.equal(tool.topics, 32);
    assert.equal(tool.validation.ok, true);
    const bcfTool = await rt.runTool("selm.bcf.export", { format: "bcf", source: "clashes" });
    assert.equal(bcfTool.ok, true);
    assert.equal(bcfTool.format, "bcf");
    assert.equal(bcfTool.topics, 31);
    assert.equal(Buffer.from(bcfTool.bytes, "base64").subarray(0, 4).toString("latin1"), "PK\u0003\u0004");
    assert.equal(bcfTool.hash, bcfSummary(rt.project.design, { source: "clashes" }).hash);

    const pageHtml = await fetch(`${base}/`).then((r) => r.text());
    for (const marker of [
      'id="m5-bcf"', 'id="bcf-summary"', 'id="btn-bcf-build"', 'id="link-bcf-export"',
      "/api/export/bcf", "bukan GUID IFC", "tanpa snapshot PNG",
    ]) {
      assert.ok(pageHtml.includes(marker), `page missing ${marker}`);
    }
    const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
    for (const marker of ["loadBcfCard", "/api/bcf/summary", "bukan GUID IFC"]) {
      assert.ok(appJs.includes(marker), `app.js missing ${marker}`);
    }
    const coreRes = await fetch(`${base}/core/bcf.js`);
    assert.equal(coreRes.status, 200);
    assert.ok((await coreRes.text()).includes("export function bcfFromDesign"));

    const emptyDir = await mkdtemp(join(tmpdir(), "selm-bcf-empty-"));
    const empty = new SelmRuntime({ name: "BCF Empty", dataDir: emptyDir, sketchupUrl: "http://127.0.0.1:1" });
    empty.reset("BCF Empty");
    try {
      const emptySummary = bcfSummary(empty.project.design);
      assert.equal(emptySummary.topics, 0);
      assert.equal(emptySummary.entries, 1);
      assert.equal(validateBcf(empty.project.design).ok, true);
      const emptyEntries = parseZipStore(bcfFromDesign(empty.project.design));
      assert.equal(emptyEntries.length, 1);
      assert.equal(emptyEntries[0].name, "bcf.version");
      const s2 = await startWebServer(empty, { port: 0, host: "127.0.0.1" });
      try {
        const emptyBase = `http://127.0.0.1:${s2.port}`;
        const sumRes = await fetch(`${emptyBase}/api/bcf/summary`).then((r) => r.json());
        assert.equal(sumRes.ok, true);
        assert.equal(sumRes.summary.topics, 0);
        assert.equal(sumRes.summary.entries, 1);
        const expRes = await fetch(`${emptyBase}/api/export/bcf`);
        assert.equal(expRes.status, 200);
        assert.equal(Buffer.from(await expRes.arrayBuffer()).subarray(0, 4).toString("latin1"), "PK\u0003\u0004");
      } finally {
        await new Promise((resolve) => s2.server.close(resolve));
      }
    } finally {
      await rm(emptyDir, { recursive: true, force: true });
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
