export * from "./dwg.js";
export * from "./document.js";
export * from "./commands.js";
export * from "./lisp.js";
export * from "./com.js";
export * from "./accoreconsole.js";
export * from "./render.js";
export * from "./bridge.js";

export function autocadRecoveryInfo() {
  return {
    ok: true,
    engine: "SELM AutoCAD Recovery",
    version: "1.0.0",
    mode: "headless-recovery",
    platforms: ["linux", "windows"],
    capabilities: [
      "dwg-read", "dwg-write", "dxf-read", "dxf-write", "dxf-binary",
      "layers", "blocks", "inserts", "hatches", "dimensions", "3dface",
      "command-engine", "script-scr", "autolisp-subset", "com-api",
      "accoreconsole-shim", "svg-render", "png-render", "libredwg-validation",
    ],
    versions: ["R12", "R13", "R14", "2000", "2004", "2007", "2010", "2013", "2018"],
  };
}
