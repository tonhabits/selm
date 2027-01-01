import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { SelmRuntime } from "../src/agent/runtime.js";
import { startWebServer } from "../src/web/server.js";
import { zipStore } from "../src/core/step-3mf.js";
import { bcfFromDesign, bcfSummary, xmlEscape } from "../src/core/bcf.js";
import {
  BCF_IMPORT_DEFAULTS, BCF_IMPORT_HONESTY_NOTES, BCF_VERSION_MAX_LEN, normalizeBcfVersion, readZipStore, decodeXmlEntities,
  parseBcfMarkup, importBcf, bcfImportSummary, bcfImportToCSV, validateBcfImport,
} from "../src/core/bcf-import.js";

async function bcfImportRuntime(name = "BCF Import Demo") {
  const dataDir = await mkdtemp(join(tmpdir(), "selm-bcf-import-"));
  const rt = new SelmRuntime({ name, dataDir, sketchupUrl: "http://127.0.0.1:1" });
  await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
  await rt.runTool("selm.clash.check");
  return rt;
}

const guidRe = /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/;

function markupFor({
  guid,
  title = "Topik uji",
  description = "Deskripsi uji",
  comments = [],
  viewpoint = null,
  vpGuid = "AAAAAAAA-1111-2222-3333-444444444444",
  topicType = "Issue",
  topicStatus = "Open",
  priority = "High",
  author = "selm@local",
  date = "1970-01-01T00:00:00",
}) {
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    "<Markup>",
    `  <Topic Guid="${guid}" TopicType="${topicType}" TopicStatus="${topicStatus}">`,
    `    <Title>${xmlEscape(title)}</Title>`,
    `    <Priority>${xmlEscape(priority)}</Priority>`,
    `    <CreationDate>${date}</CreationDate>`,
    `    <CreationAuthor>${author}</CreationAuthor>`,
    `    <Description>${xmlEscape(description)}</Description>`,
  ];
  if (viewpoint) {
    lines.push(`    <Viewpoints Guid="${vpGuid}">`, `      <Viewpoint>${xmlEscape(viewpoint)}</Viewpoint>`, "    </Viewpoints>");
  }
  if (comments.length) {
    lines.push("    <Comments>");
    for (const c of comments) {
      lines.push(
        `      <Comment Guid="${c.guid}">`,
        `        <Date>${c.date}</Date>`,
        `        <Author>${xmlEscape(c.author)}</Author>`,
        `        <Comment>${xmlEscape(c.text)}</Comment>`,
        "      </Comment>"
      );
    }
    lines.push("    </Comments>");
  }
  lines.push("  </Topic>", "</Markup>", "");
  return lines.join("\n");
}

const VIEWPOINT_XML = '<?xml version="1.0" encoding="UTF-8"?>\n<VisualizationInfo Guid="AAAAAAAA-1111-2222-3333-444444444444">\n  <Components><Selection /></Components>\n</VisualizationInfo>\n';

function zipWith(entries) {
  return zipStore(entries);
}

test("bcf-import: defaults beku, honesty 3 poin, readZipStore baca zip store-only dan tolak non-zip/terkompresi", async () => {
  assert.deepEqual(BCF_IMPORT_DEFAULTS, {
    hashLen: 12, maxTopics: 200, maxComments: 500, maxBytes: 5_000_000, maxEntries: 1000, stamp: "1970-01-01T00:00:00",
  });
  assert.ok(Object.isFrozen(BCF_IMPORT_DEFAULTS));
  assert.equal(BCF_IMPORT_HONESTY_NOTES.length, 3);
  assert.ok(Object.isFrozen(BCF_IMPORT_HONESTY_NOTES));
  assert.ok(BCF_IMPORT_HONESTY_NOTES.every((n) => typeof n === "string" && n.length > 20));
  assert.equal(BCF_VERSION_MAX_LEN, 32);
  assert.equal(normalizeBcfVersion("2.1\n"), "2.1");
  assert.equal(normalizeBcfVersion('<?xml version="1.0" encoding="UTF-8"?><Version VersionId="2.1" xsi:noNamespaceSchemaLocation="version.xsd"><DetailedVersion>2.1</DetailedVersion></Version>'), "2.1");
  assert.equal(normalizeBcfVersion("<Version><DetailedVersion>2.1</DetailedVersion></Version>"), "2.1");
  assert.equal(normalizeBcfVersion(`<Version>${'x'.repeat(200)}</Version>`).length, 32);
  assert.equal(normalizeBcfVersion("   "), "");
  const rt = await bcfImportRuntime("BCF Import Zip");
  try {
    const bytes = bcfFromDesign(rt.project.design, { source: "clashes" });
    const exp = bcfSummary(rt.project.design, { source: "clashes" });
    const entries = readZipStore(bytes);
    assert.equal(entries.length, 1 + 2 * exp.topics);
    assert.equal(entries[0].name, "bcf.version");
    assert.equal(Buffer.from(entries[0].data).toString("utf8").trim(), "2.1");
    assert.ok(entries.every((e) => e.data instanceof Uint8Array && e.data.length > 0));
    assert.ok(entries.some((e) => e.name.endsWith("/markup.bcf")));
    assert.ok(entries.some((e) => e.name.endsWith("/viewpoint.bcfv")));

    const small = zipStore([
      { name: "a.txt", data: "hello" },
      { name: "dir/b.bin", data: Uint8Array.from([1, 2, 3, 4]) },
    ]);
    const parsed = readZipStore(small);
    assert.deepEqual(parsed.map((e) => e.name), ["a.txt", "dir/b.bin"]);
    assert.equal(Buffer.from(parsed[0].data).toString("utf8"), "hello");
    assert.deepEqual([...parsed[1].data], [1, 2, 3, 4]);

    assert.throws(() => readZipStore(Buffer.from("not a zip")), /not a zip/i);
    assert.throws(() => readZipStore("bukan bytes"), /not a zip/i);
    const compressed = Buffer.from(small);
    compressed.writeUInt16LE(8, 8);
    assert.throws(() => readZipStore(compressed), /compressed.*store method 0/i);
    const corrupt = Buffer.from(small);
    corrupt[30 + Buffer.byteLength("a.txt")] ^= 0xff;
    assert.throws(() => readZipStore(corrupt), /CRC32 mismatch/i);
    const truncated = small.subarray(0, small.length - 5);
    assert.throws(() => readZipStore(truncated), /not a zip|EOCD|truncated/i);
    assert.throws(() => readZipStore(small, { maxBytes: 10 }), /maxBytes/);
    assert.throws(() => readZipStore(small, { maxEntries: 1 }), /maxEntries/);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("bcf-import: round-trip bcfFromDesign demo house — topik, viewpoint present, hash 12 hex, determinisme lintas proses", async () => {
  const rt = await bcfImportRuntime("BCF Import Roundtrip");
  try {
    const design = rt.project.design;
    const bytes = bcfFromDesign(design, { source: "clashes" });
    const exp = bcfSummary(design, { source: "clashes" });
    const res = importBcf(bytes);
    assert.equal(res.ok, true);
    assert.deepEqual(res.issues, []);
    assert.equal(res.topics.length, exp.topics);
    assert.equal(res.topics.length, 31);
    assert.equal(res.summary.ok, true);
    assert.equal(res.summary.topics, exp.topics);
    assert.equal(res.summary.comments, 0);
    assert.equal(res.summary.viewpoints, exp.topics);
    assert.equal(res.summary.entries, exp.entries);
    assert.equal(res.summary.bytesLength, bytes.length);
    assert.equal(res.summary.version, "2.1");
    assert.equal(res.summary.truncated, false);
    assert.match(res.summary.hash, /^[0-9a-f]{12}$/);
    const guids = res.topics.map((t) => t.guid);
    assert.deepEqual(guids, guids.slice().sort());
    for (const t of res.topics) {
      assert.match(t.guid, guidRe);
      assert.equal(t.sourceFile, `${t.guid}/markup.bcf`);
      assert.equal(t.topicType, "Clash");
      assert.equal(t.topicStatus, "Open");
      assert.equal(t.priority, "Normal");
      assert.equal(t.author, "selm@local");
      assert.equal(t.date, "1970-01-01T00:00:00");
      assert.ok(t.title.startsWith("Clash "));
      assert.ok(t.description.includes("kind="));
      assert.deepEqual(t.comments, []);
      assert.ok(t.viewpoint);
      assert.equal(t.viewpoint.fileName, "viewpoint.bcfv");
      assert.equal(t.viewpoint.present, true);
      assert.match(t.viewpoint.guid, guidRe);
    }
    assert.equal(validateBcfImport(res).ok, true);
    assert.equal(validateBcfImport(res.topics).ok, true);
    const again = importBcf(bytes);
    assert.deepEqual(again, res);
    const sum = bcfImportSummary(res.topics);
    assert.equal(sum.ok, true);
    assert.equal(sum.topics, res.topics.length);
    assert.equal(sum.comments, 0);
    assert.equal(sum.viewpoints, res.topics.length);
    assert.equal(sum.hash, res.summary.hash);

    const code = `
      import { mkdtempSync, rmSync } from "node:fs";
      import { tmpdir } from "node:os";
      import { join } from "node:path";
      import { SelmRuntime } from ${JSON.stringify(new URL("../src/agent/runtime.js", import.meta.url).href)};
      import { bcfFromDesign } from ${JSON.stringify(new URL("../src/core/bcf.js", import.meta.url).href)};
      import { importBcf } from ${JSON.stringify(new URL("../src/core/bcf-import.js", import.meta.url).href)};
      const dataDir = mkdtempSync(join(tmpdir(), "selm-bcf-import-child-"));
      try {
        const rt = new SelmRuntime({ name: "BCF Import Child", dataDir, sketchupUrl: "http://127.0.0.1:1" });
        await rt.runTool("selm.house.layout", { w: 10000, d: 8000, bedrooms: 2, bathrooms: 1 });
        await rt.runTool("selm.clash.check");
        const bytes = bcfFromDesign(rt.project.design, { source: "clashes" });
        console.log(JSON.stringify(importBcf(bytes).summary));
      } finally {
        rmSync(dataDir, { recursive: true, force: true });
      }
    `;
    const run = () => spawnSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
    const a = run();
    const b = run();
    assert.equal(a.status, 0, a.stderr);
    assert.equal(b.status, 0, b.stderr);
    assert.equal(a.stdout, b.stdout);
    assert.deepEqual(JSON.parse(a.stdout), res.summary);
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});

test("bcf-import: komentar + viewpoint ter-decode (entity/kutip), maxComments memotong dengan truncated", () => {
  assert.equal(decodeXmlEntities("&amp; &lt; &gt; &quot; &apos; &#65; &#x42;"), "& < > \" ' A B");
  const guid = "11111111-2222-4333-8444-555555555555";
  const vpGuid = "AAAAAAAA-1111-2222-3333-444444444444";
  const markup = markupFor({
    guid,
    title: "Judul & <uji>",
    description: "Catatan & uji",
    viewpoint: "viewpoint.bcfv",
    vpGuid,
    comments: [
      { guid: "c-0001", date: "1970-01-01T00:00:01", author: "a@local", text: "Baris satu & <dua> \"kutip\"" },
      { guid: "c-0002", date: "1970-01-01T00:00:02", author: "b@local", text: "Komentar kedua" },
    ],
  });
  assert.ok(markup.includes("&amp;"));
  assert.ok(markup.includes("&lt;dua&gt;"));
  const parsed = parseBcfMarkup(markup);
  assert.equal(parsed.topic.guid, guid);
  assert.equal(parsed.topic.title, "Judul & <uji>");
  assert.equal(parsed.topic.description, "Catatan & uji");
  assert.equal(parsed.topic.topicType, "Issue");
  assert.equal(parsed.topic.topicStatus, "Open");
  assert.equal(parsed.topic.priority, "High");
  assert.equal(parsed.topic.author, "selm@local");
  assert.equal(parsed.topic.date, "1970-01-01T00:00:00");
  assert.equal(parsed.topic.comments.length, 2);
  assert.deepEqual(parsed.topic.comments[0], {
    guid: "c-0001", author: "a@local", date: "1970-01-01T00:00:01", text: "Baris satu & <dua> \"kutip\"",
  });
  assert.equal(parsed.topic.comments[1].text, "Komentar kedua");
  assert.deepEqual(parsed.viewpoints, [{ guid: vpGuid, fileName: "viewpoint.bcfv", present: true }]);
  assert.throws(() => parseBcfMarkup("<Markup></Markup>"), /Topic/);
  assert.throws(() => parseBcfMarkup('<Markup><Topic TopicType="Issue"><Title>x</Title></Topic></Markup>'), /Guid/);

  const bytes = zipWith([
    { name: "bcf.version", data: "2.1\n" },
    { name: `${guid}/markup.bcf`, data: markup },
    { name: `${guid}/viewpoint.bcfv`, data: VIEWPOINT_XML },
  ]);
  const res = importBcf(bytes);
  assert.equal(res.ok, true);
  assert.equal(res.topics.length, 1);
  assert.equal(res.topics[0].comments.length, 2);
  assert.equal(res.topics[0].comments[0].text, "Baris satu & <dua> \"kutip\"");
  assert.equal(res.topics[0].viewpoint.present, true);
  assert.equal(res.topics[0].viewpoint.guid, vpGuid);
  assert.equal(res.summary.comments, 2);
  assert.equal(res.summary.viewpoints, 1);
  assert.equal(res.summary.truncated, false);
  assert.equal(validateBcfImport(res).ok, true);

  const cut = importBcf(bytes, { maxComments: 1 });
  assert.equal(cut.ok, true);
  assert.equal(cut.topics[0].comments.length, 1);
  assert.equal(cut.topics[0].comments[0].guid, "c-0001");
  assert.equal(cut.summary.comments, 1);
  assert.equal(cut.summary.truncated, true);
  assert.equal(validateBcfImport(cut, { maxComments: 1 }).ok, true);
  assert.equal(validateBcfImport(cut).ok, true);

  const noVp = importBcf(zipWith([
    { name: "bcf.version", data: "2.1\n" },
    { name: `${guid}/markup.bcf`, data: markup },
  ]));
  assert.equal(noVp.ok, true);
  assert.equal(noVp.topics[0].viewpoint.present, false);
  assert.equal(noVp.summary.viewpoints, 0);
  assert.equal(validateBcfImport(noVp).ok, true);

  const noTopics = importBcf(bytes, { maxTopics: 0 });
  assert.equal(noTopics.ok, true);
  assert.equal(noTopics.topics.length, 0);
  assert.equal(noTopics.summary.truncated, true);
  assert.equal(noTopics.summary.topics, 0);
  assert.equal(noTopics.summary.comments, 0);
});

test("bcf-import: bcfImportToCSV header persis, baris per komentar + topik tanpa komentar, quoting aman, urut deterministik", () => {
  const a = "11111111-1111-4111-8111-111111111111";
  const b = "22222222-2222-4222-8222-222222222222";
  const bytes = zipWith([
    { name: "bcf.version", data: "2.1\n" },
    {
      name: `${a}/markup.bcf`,
      data: markupFor({
        guid: a,
        title: "Judul, \"kutip\"",
        viewpoint: "viewpoint.bcfv",
        comments: [
          { guid: "c-0001", date: "1970-01-01T00:00:01", author: "a@local", text: "Komentar, \"kutip\"" },
          { guid: "c-0002", date: "1970-01-01T00:00:02", author: "b@local", text: "Komentar kedua" },
        ],
      }),
    },
    { name: `${a}/viewpoint.bcfv`, data: VIEWPOINT_XML },
    {
      name: `${b}/markup.bcf`,
      data: markupFor({ guid: b, title: "Topik tanpa komentar", topicType: "Remark", topicStatus: "Closed", priority: "Low" }),
    },
  ]);
  const res = importBcf(bytes);
  assert.equal(res.ok, true);
  assert.equal(res.topics.length, 2);
  assert.equal(res.summary.comments, 2);
  assert.equal(res.summary.viewpoints, 1);
  const csv = bcfImportToCSV(res.topics);
  const lines = csv.split("\n");
  assert.equal(lines[0], "topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint");
  assert.equal(lines.length, 4);
  assert.equal(
    lines[1],
    `${a},"Judul, ""kutip""",Open,Issue,c-0001,a@local,1970-01-01T00:00:01,"Komentar, ""kutip""",viewpoint.bcfv`
  );
  assert.equal(lines[2], `${a},"Judul, ""kutip""",Open,Issue,c-0002,b@local,1970-01-01T00:00:02,Komentar kedua,viewpoint.bcfv`);
  assert.equal(lines[3], `${b},Topik tanpa komentar,Closed,Remark,,,,,`);
  assert.equal(lines[3].split(",").length, 9);
  assert.equal(bcfImportToCSV(res.topics), csv);
  assert.equal(bcfImportToCSV(res.topics.slice().reverse()), csv);
  const sum = bcfImportSummary(res.topics);
  assert.equal(sum.ok, true);
  assert.equal(sum.topics, 2);
  assert.equal(sum.comments, 2);
  assert.equal(sum.viewpoints, 1);
  assert.match(sum.hash, /^[0-9a-f]{12}$/);
  assert.equal(sum.hash, res.summary.hash);
  assert.equal(bcfImportSummary(res.topics).hash, sum.hash);
});

test("bcf-import: edge/validasi — input invalid ok:false + issues, validateBcfImport tangkap hash/duplikat/teks mentah, wiring tool/API/UI", async () => {
  const notZip = importBcf(Buffer.from("not a zip"));
  assert.equal(notZip.ok, false);
  assert.deepEqual(notZip.topics, []);
  assert.equal(notZip.summary.ok, false);
  assert.equal(notZip.summary.topics, 0);
  assert.equal(notZip.summary.comments, 0);
  assert.equal(notZip.summary.viewpoints, 0);
  assert.equal(notZip.summary.entries, 0);
  assert.equal(notZip.summary.bytesLength, 9);
  assert.equal(notZip.summary.hash, "000000000000");
  assert.equal(notZip.issues.length, 1);
  assert.match(notZip.issues[0], /not a zip/i);
  assert.equal(validateBcfImport(notZip).ok, false);
  assert.ok(validateBcfImport(notZip).issues.length >= 1);

  const guid = "33333333-3333-4333-8333-333333333333";
  const markup = markupFor({ guid, title: "Valid", comments: [{ guid: "c-1", date: "1970-01-01T00:00:01", author: "a@local", text: "isi" }] });
  const noVersion = importBcf(zipWith([{ name: `${guid}/markup.bcf`, data: markup }]));
  assert.equal(noVersion.ok, false);
  assert.ok(noVersion.issues.some((i) => /bcf\.version missing/.test(i)));

  const noGuid = importBcf(zipWith([
    { name: "bcf.version", data: "2.1\n" },
    { name: `${guid}/markup.bcf`, data: '<Markup><Topic TopicType="Issue"><Title>Tanpa Guid</Title></Topic></Markup>' },
  ]));
  assert.equal(noGuid.ok, false);
  assert.ok(noGuid.issues.some((i) => /missing Guid/.test(i)));

  const mismatch = importBcf(zipWith([
    { name: "bcf.version", data: "2.1\n" },
    { name: "44444444-4444-4444-8444-444444444444/markup.bcf", data: markup },
  ]));
  assert.equal(mismatch.ok, false);
  assert.ok(mismatch.issues.some((i) => /does not match folder/.test(i)));

  const goodBytes = zipWith([
    { name: "bcf.version", data: "2.1\n" },
    { name: `${guid}/markup.bcf`, data: markup },
  ]);
  const compressed = Buffer.from(goodBytes);
  compressed.writeUInt16LE(8, 8);
  const compRes = importBcf(compressed);
  assert.equal(compRes.ok, false);
  assert.ok(compRes.issues.some((i) => /compressed/.test(i)));
  const tooBig = importBcf(goodBytes, { maxBytes: 10 });
  assert.equal(tooBig.ok, false);
  assert.ok(tooBig.issues.some((i) => /maxBytes/.test(i)));

  const res = importBcf(goodBytes);
  assert.equal(res.ok, true);
  assert.equal(validateBcfImport(res).ok, true);
  const badHash = validateBcfImport({ ...res, summary: { ...res.summary, hash: "000000000000" } });
  assert.equal(badHash.ok, false);
  assert.ok(badHash.issues.some((i) => /hash does not match/.test(i)));
  const badFormat = validateBcfImport({ ...res, summary: { ...res.summary, hash: "xyz" } });
  assert.equal(badFormat.ok, false);
  assert.ok(badFormat.issues.some((i) => /12 hex/.test(i)));
  assert.equal(validateBcfImport({ ok: true, topics: res.topics }).ok, false);
  const badVersion = validateBcfImport({ ...res, summary: { ...res.summary, version: "<Version>" } });
  assert.equal(badVersion.ok, false);
  assert.ok(badVersion.issues.some((i) => /version invalid/.test(i)));
  const xmlVersion = importBcf(zipWith([
    { name: "bcf.version", data: '<?xml version="1.0" encoding="UTF-8"?><Version VersionId="2.1" xsi:noNamespaceSchemaLocation="version.xsd"><DetailedVersion>2.1</DetailedVersion></Version>' },
    { name: `${guid}/markup.bcf`, data: markup },
  ]));
  assert.equal(xmlVersion.ok, true);
  assert.equal(xmlVersion.summary.version, "2.1");
  assert.equal(validateBcfImport(xmlVersion).ok, true);

  const dupTopic = [res.topics[0], JSON.parse(JSON.stringify(res.topics[0]))];
  const dupTopicRes = { ok: true, topics: dupTopic, summary: { ok: true, ...bcfImportSummary(dupTopic) }, issues: [] };
  const vDupTopic = validateBcfImport(dupTopicRes);
  assert.equal(vDupTopic.ok, false);
  assert.ok(vDupTopic.issues.some((i) => /duplicate topic guid/.test(i)));

  const twoComments = importBcf(zipWith([
    { name: "bcf.version", data: "2.1\n" },
    {
      name: `${guid}/markup.bcf`,
      data: markupFor({
        guid,
        comments: [
          { guid: "c-1", date: "1970-01-01T00:00:01", author: "a@local", text: "satu" },
          { guid: "c-2", date: "1970-01-01T00:00:02", author: "b@local", text: "dua" },
        ],
      }),
    },
  ]));
  assert.equal(twoComments.ok, true);
  assert.equal(validateBcfImport(twoComments).ok, true);
  const dupCommentTopics = JSON.parse(JSON.stringify(twoComments.topics));
  dupCommentTopics[0].comments[1].guid = "c-1";
  const vDupComment = validateBcfImport({ ok: true, topics: dupCommentTopics, summary: { ok: true, ...bcfImportSummary(dupCommentTopics) } });
  assert.equal(vDupComment.ok, false);
  assert.ok(vDupComment.issues.some((i) => /duplicate comment guid c-1/.test(i)));

  const ampTopics = JSON.parse(JSON.stringify(twoComments.topics));
  ampTopics[0].title = "Judul &amp; mentah";
  const vAmp = validateBcfImport({ ok: true, topics: ampTopics, summary: { ok: true, ...bcfImportSummary(ampTopics) } });
  assert.equal(vAmp.ok, false);
  assert.ok(vAmp.issues.some((i) => /raw &amp;/.test(i)));

  const tagTopics = JSON.parse(JSON.stringify(twoComments.topics));
  tagTopics[0].title = '<Topic Guid="x">';
  const vTag = validateBcfImport({ ok: true, topics: tagTopics, summary: { ok: true, ...bcfImportSummary(tagTopics) } });
  assert.equal(vTag.ok, false);
  assert.ok(vTag.issues.some((i) => /raw </.test(i)));

  const vMaxTopics = validateBcfImport(res, { maxTopics: 0 });
  assert.equal(vMaxTopics.ok, false);
  assert.ok(vMaxTopics.issues.some((i) => /maxTopics/.test(i)));
  const vMaxComments = validateBcfImport(twoComments, { maxComments: 1 });
  assert.equal(vMaxComments.ok, false);
  assert.ok(vMaxComments.issues.some((i) => /maxComments/.test(i)));

  const rt = await bcfImportRuntime("BCF Import Wiring");
  try {
    const bytes = bcfFromDesign(rt.project.design, { source: "clashes" });
    const bytesBase64 = Buffer.from(bytes).toString("base64");
    const emptySummary = bcfImportSummary([]);
    const { server, port } = await startWebServer(rt, { port: 0, host: "127.0.0.1" });
    const base = `http://127.0.0.1:${port}`;
    try {
      const initial = await fetch(`${base}/api/bcf/imports`).then((r) => r.json());
      assert.equal(initial.ok, true);
      assert.equal(initial.summary.topics, 0);
      assert.equal(initial.summary.comments, 0);
      assert.equal(initial.summary.viewpoints, 0);
      assert.equal(initial.summary.hash, emptySummary.hash);
      assert.deepEqual(initial.topics, []);
      assert.equal(initial.validation.ok, true);
      const emptyCsv = await fetch(`${base}/api/export/bcf-import.csv`);
      assert.equal(emptyCsv.status, 200);
      assert.ok((emptyCsv.headers.get("content-type") || "").startsWith("text/csv"));
      assert.match(emptyCsv.headers.get("content-disposition") || "", /attachment; filename="selm-bcf-import\.csv"/);
      assert.equal(await emptyCsv.text(), "topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint");

      const badPost = await fetch(`${base}/api/bcf/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ bytesBase64: Buffer.from("not a zip").toString("base64") }),
      });
      assert.equal(badPost.status, 400);
      const badData = await badPost.json();
      assert.equal(badData.ok, false);
      assert.ok(Array.isArray(badData.issues) && badData.issues.length >= 1);
      assert.equal(rt.project.artifacts["bcf-import"], undefined);
      const badJson = await fetch(`${base}/api/bcf/import`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
      assert.equal(badJson.status, 400);
      const missing = await fetch(`${base}/api/bcf/import`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({}) });
      assert.equal(missing.status, 400);

      const post = await fetch(`${base}/api/bcf/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ bytesBase64 }),
      });
      assert.equal(post.status, 200);
      const posted = await post.json();
      assert.equal(posted.ok, true);
      assert.equal(posted.summary.topics, 31);
      assert.equal(posted.summary.comments, 0);
      assert.equal(posted.summary.viewpoints, 31);
      assert.equal(posted.summary.entries, 63);
      assert.equal(posted.summary.version, "2.1");
      assert.equal(posted.auditAppended, 31);
      assert.equal(posted.auditSkipped, 0);
      assert.equal(posted.audit.events, 31);
      assert.equal(posted.audit.chainOk, true);
      assert.equal(posted.summary.hash, "1a971467aec3");
      assert.equal(posted.summary.bytesLength, bytes.length);
      assert.equal(posted.topics.length, 31);
      assert.equal(posted.validation.ok, true);
      assert.equal(rt.project.artifacts["bcf-import"].length, 31);
      assert.equal(rt.bcfImports().length, 31);

      const listed = await fetch(`${base}/api/bcf/imports`).then((r) => r.json());
      assert.equal(listed.ok, true);
      assert.equal(listed.summary.hash, "1a971467aec3");
      assert.equal(listed.topics.length, 31);
      assert.equal(listed.validation.ok, true);

      const csvRes = await fetch(`${base}/api/export/bcf-import.csv`);
      assert.equal(csvRes.status, 200);
      const csvText = await csvRes.text();
      assert.equal(csvText, bcfImportToCSV(listed.topics));
      assert.equal(csvText.split("\n").length, 32);
      assert.equal(csvText.split("\n")[0], "topic_guid,topic_title,status,type,comment_guid,author,date,comment,viewpoint");

      const state = await fetch(`${base}/api/state`).then((r) => r.json());
      assert.equal(state.artifacts["bcf-import"], undefined);
      assert.equal(state.bcfImports.topics, 31);
      assert.equal(state.bcfImports.comments, 0);
      assert.equal(state.bcfImports.viewpoints, 31);
      assert.equal(state.bcfImports.hash, "1a971467aec3");
      assert.ok(!JSON.stringify(state).includes("sourceFile"));

      const toolCsv = await rt.runTool("selm.bcf.import", { bytesBase64, format: "csv" });
      assert.equal(toolCsv.ok, true);
      assert.equal(toolCsv.format, "csv");
      assert.equal(toolCsv.csv.split("\n").length, 32);
      assert.equal(toolCsv.summary.hash, "1a971467aec3");
      assert.deepEqual(toolCsv.defaults, BCF_IMPORT_DEFAULTS);
      assert.equal(toolCsv.honestyNotes.length, 3);
      const badTool = await rt.runTool("selm.bcf.import", { bytesBase64, format: "xml" });
      assert.equal(badTool.ok, false);
      const badBytesTool = await rt.runTool("selm.bcf.import", { bytesBase64: Buffer.from("nope").toString("base64") });
      assert.equal(badBytesTool.ok, false);
      assert.ok(badBytesTool.issues.length >= 1);
      assert.equal(rt.bcfImports().length, 31);
      const noBytesTool = await rt.runTool("selm.bcf.import", {});
      assert.equal(noBytesTool.ok, false);
      const listTool = await rt.runTool("selm.bcf.imports");
      assert.equal(listTool.ok, true);
      assert.equal(listTool.format, "summary");
      assert.equal(listTool.topics.length, 31);
      assert.equal(listTool.hash, "1a971467aec3");
      assert.equal(listTool.validation.ok, true);
      assert.deepEqual(listTool.defaults, BCF_IMPORT_DEFAULTS);
      assert.equal(listTool.honestyNotes.length, 3);
      const listCsvTool = await rt.runTool("selm.bcf.imports", { format: "csv" });
      assert.equal(listCsvTool.ok, true);
      assert.equal(listCsvTool.format, "csv");
      assert.equal(listCsvTool.csv.split("\n").length, 32);
      const listBadTool = await rt.runTool("selm.bcf.imports", { format: "xml" });
      assert.equal(listBadTool.ok, false);
      const clearTool = await rt.runTool("selm.bcf.imports.clear");
      assert.equal(clearTool.ok, true);
      assert.equal(clearTool.cleared, 31);
      assert.deepEqual(clearTool.topics, []);
      assert.equal(clearTool.summary.topics, 0);
      assert.deepEqual(rt.project.artifacts["bcf-import"], []);

      const postAgain = await fetch(`${base}/api/bcf/import`, {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ bytesBase64 }),
      }).then((r) => r.json());
      assert.equal(postAgain.ok, true);
      const del = await fetch(`${base}/api/bcf/imports`, { method: "DELETE" });
      assert.equal(del.status, 200);
      const delData = await del.json();
      assert.equal(delData.ok, true);
      assert.equal(delData.cleared, 31);
      assert.equal(delData.summary.topics, 0);
      assert.equal(delData.summary.hash, emptySummary.hash);
      assert.equal(rt.bcfImports().length, 0);
      const delEmpty = await fetch(`${base}/api/bcf/imports`, { method: "DELETE" }).then((r) => r.json());
      assert.equal(delEmpty.cleared, 0);

      const pageHtml = await fetch(`${base}/`).then((r) => r.text());
      for (const m of [
        'id="m5-bcfimport"', 'id="bcfimport-file"', 'id="btn-bcf-import"', 'id="btn-bcf-import-clear"',
        'id="bcfimport-summary"', 'id="bcfimport-list"', 'id="link-bcfimport-csv"', 'id="bcfimport-honesty"', 'id="bcfimport-meta"',
        "/api/export/bcf-import.csv", "zip store-only", "tanpa snapshot PNG", "DocumentReference", "federasi IFC",
        "Komentar dibaca datar", "tanpa threading", "Bukan BCF API server/cloud sync", "tidak menulis balik",
      ]) {
        assert.ok(pageHtml.includes(m), `page missing ${m}`);
      }
      const appJs = await fetch(`${base}/app.js`).then((r) => r.text());
      for (const m of ["loadBcfImportCard", "importBcfFile", "clearBcfImports", "/api/bcf/import", "/api/bcf/imports", "btn-bcf-import", "bcfimport-file"]) {
        assert.ok(appJs.includes(m), `app.js missing ${m}`);
      }
      const coreRes = await fetch(`${base}/core/bcf-import.js`);
      assert.equal(coreRes.status, 200);
      assert.ok((await coreRes.text()).includes("export function importBcf"));
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  } finally {
    await rm(rt.dataDir, { recursive: true, force: true });
  }
});
