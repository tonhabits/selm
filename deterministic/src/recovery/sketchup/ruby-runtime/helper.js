import { readFile, writeFile } from "node:fs/promises";
import { Model } from "../model.js";
import { writeSkpFile, readSkpFile } from "../skp.js";
import { exportModelFile, importModelFile } from "../exporters.js";
import { renderModelToPng, renderModelToSvgFile } from "../render.js";

const [action, inPath, outPath] = process.argv.slice(2);
const input = JSON.parse(await readFile(inPath, "utf8"));
let result;
try {
  if (action === "save_skp") {
    const m = Model.fromJSON(input.model);
    result = await writeSkpFile(m, input.path, input.options || {});
  } else if (action === "read_skp") {
    const m = await readSkpFile(input.path);
    result = { ok: true, model: m.toJSON() };
  } else if (action === "render_png") {
    const m = Model.fromJSON(input.model);
    result = await renderModelToPng(m, input.path, { width: input.width, height: input.height });
  } else if (action === "render_svg") {
    const m = Model.fromJSON(input.model);
    result = await renderModelToSvgFile(m, input.path, { width: input.width, height: input.height });
  } else if (action.startsWith("export_")) {
    const ext = action.slice("export_".length);
    const m = Model.fromJSON(input.model);
    result = await exportModelFile(m, input.path, ext, input.options || {});
  } else if (action.startsWith("import_")) {
    const ext = action.slice("import_".length);
    const m = new Model({ name: "Imported" });
    result = await importModelFile(m, input.path, ext, input.options || {});
    result.model = m.toJSON();
  } else {
    result = { ok: false, error: "Unknown helper action: " + action };
  }
} catch (e) {
  result = { ok: false, error: String(e.message || e), stack: String(e.stack || "").split("\n").slice(0, 5) };
}
await writeFile(outPath, JSON.stringify(result));
