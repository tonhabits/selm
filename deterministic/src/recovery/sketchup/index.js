export * from "./model.js";
export * from "./skp.js";
export * from "./exporters.js";
export * from "./render.js";
export * from "./ops.js";
export * from "./bridge.js";

export function sketchupRecoveryInfo() {
  return {
    ok: true,
    engine: "SELM SketchUp Recovery",
    version: "1.0.0",
    mode: "headless-recovery",
    platforms: ["linux", "windows"],
    capabilities: [
      "skp-read", "skp-write", "skp-vff-2021", "skp-classic-2017",
      "ruby-api-runtime", "groups", "components", "faces", "edges", "materials", "layers",
      "camera", "shadow-info", "scenes", "text", "dimensions",
      "export-glb", "export-obj", "export-stl", "export-ifc", "export-dae", "export-dxf", "export-dwg",
      "import-skp", "import-dxf", "import-dwg", "screenshot-png", "render-svg",
      "bridge-http-4571",
    ],
  };
}
