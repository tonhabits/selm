import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname } from "node:path";
import { AcadSession } from "./commands.js";
import { writeCadFile } from "./dwg.js";
import { evalLisp } from "./lisp.js";

export function parseAccoreArgs(argv = []) {
  const out = { dwg: null, script: null, out: null, lisp: null, lang: "en-US", echo: true, extra: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = argv[i + 1];
    if (a === "/i" || a === "-i") { out.dwg = next; i++; }
    else if (a === "/s" || a === "-s") { out.script = next; i++; }
    else if (a === "/o" || a === "-o") { out.out = next; i++; }
    else if (a === "/l" || a === "-l") { out.lang = next; i++; }
    else if (a === "/ld" || a === "-ld") { out.lisp = next; i++; }
    else if (a === "/q" || a === "-q") { out.echo = false; }
    else out.extra.push(a);
  }
  return out;
}

export async function runAccoreConsole({ dwg, script, scriptText, out, lisp, version = "AC1032", echo = true } = {}) {
  const session = new AcadSession({ version });
  const transcript = [];
  if (dwg) {
    const res = await session.load(dwg);
    transcript.push(`Opened ${dwg} (${res.info.entities} entities, ${res.info.version})`);
  }
  if (lisp) {
    const code = await readFile(lisp, "utf8");
    const r = evalLisp(session.lisp, `(progn ${code})`);
    transcript.push(`Loaded LISP ${lisp}${r !== undefined ? " → " + r : ""}`);
  }
  let text = scriptText;
  if (!text && script) text = await readFile(script, "utf8");
  if (text) {
    const res = await session.runScript(text, { echo });
    transcript.push(...res.output);
    if (res.errors.length) transcript.push(...res.errors.map((e) => `Error at line ${e.line}: ${e.error}`));
  }
  let saved = null;
  if (out) {
    await mkdir(dirname(out), { recursive: true });
    saved = await writeCadFile(session.doc, out, { version });
    transcript.push(`Saved ${out} (${saved.bytes} bytes, ${saved.entities} entities)`);
  }
  return {
    ok: session.errors.length === 0,
    stdout: transcript.join("\n"),
    stderr: session.errors.map((e) => `line ${e.line}: ${e.error}`).join("\n"),
    output: session.output,
    errors: session.errors,
    saved,
    info: session.doc ? (await import("./dwg.js")).docInfo(session.doc) : null,
  };
}
