import { createHash } from "node:crypto";

export const BRICK_SPEC = {
  lengthMm: 240,
  heightMm: 60,
  jointMm: 10,
  pitchXMm: 250,
  pitchZMm: 70,
  bond: "running",
  densityKgM3: 1800,
};

export const BRICK_EXPORT_LIMIT = 2000;

export const BRICK_HONESTY_NOTES = [
  "Hanya satu lapis bata per wall (tebal = tebal wall); siar/mortar tidak dijadikan solid.",
  "Bata yang kena bukaan dibuang utuh, tidak dipotong setengah — tidak ada ring/wallete di tepi bukaan.",
  "Angka bata grid (9.326 pada demo house) berbeda dari takeoff kasar (10.306); yang resmi untuk biaya tetap takeoff.",
  "OBJ dibatasi 2.000 bata pertama; tidak ada GLB/IFC per-bata (bungkus lewat model-export.js bila perlu).",
];

function sha12(obj) {
  const text = typeof obj === "string" ? obj : JSON.stringify(obj);
  return createHash("sha256").update(text).digest("hex").slice(0, 12);
}

function round3(v) {
  return Math.round((Number(v) || 0) * 1000) / 1000;
}

function round4(v) {
  return Math.round((Number(v) || 0) * 10000) / 10000;
}

function wallParams(wall) {
  const p = wall?.params || wall || {};
  const openings = (p.openings || []).map((o) => ({
    offset: Number(o.offset) || 0,
    width: Number(o.width) || 0,
    height: Number(o.height ?? 2100) || 2100,
    sill: Number(o.sill) || 0,
    kind: o.kind || "opening",
  }));
  return {
    wallId: wall?.id ?? wall?.wallId ?? null,
    lengthMm: Number(p.length) || 0,
    heightMm: Number(p.height) || 0,
    thicknessMm: Number(p.thickness) || 150,
    openings,
  };
}

export function wallCourses(wall) {
  const p = wallParams(wall);
  const courses = Math.floor(p.heightMm / BRICK_SPEC.pitchZMm);
  return { ...p, courses };
}

export function brickLayout(wall) {
  const info = wallCourses(wall);
  const { lengthMm, courses, openings } = info;
  const pieces = [];
  let skipped = 0;
  for (let r = 0; r < courses; r++) {
    const startX = (r % 2) * (BRICK_SPEC.pitchXMm / 2);
    const z = r * BRICK_SPEC.pitchZMm;
    let col = 0;
    for (let x = startX; x + BRICK_SPEC.lengthMm <= lengthMm; x += BRICK_SPEC.pitchXMm) {
      const cx = x + BRICK_SPEC.lengthMm / 2;
      const cy = z + BRICK_SPEC.heightMm / 2;
      const blocked = openings.some((o) =>
        cx >= o.offset && cx <= o.offset + o.width && cy >= o.sill && cy <= o.sill + o.height
      );
      if (blocked) {
        skipped++;
      } else {
        pieces.push({ course: r, col, x, z, w: BRICK_SPEC.lengthMm, h: BRICK_SPEC.heightMm, clipped: false });
      }
      col++;
    }
  }
  const hash = sha12({
    wallId: info.wallId,
    lengthMm,
    courses,
    bricks: pieces.length,
    skipped,
    pieces,
  });
  return {
    wallId: info.wallId,
    lengthMm,
    heightMm: info.heightMm,
    thicknessMm: info.thicknessMm,
    courses,
    bricks: pieces.length,
    skipped,
    pieces,
    hash,
  };
}

export function buildBricks(design) {
  const elements = design?.elements || [];
  const walls = elements.filter((e) => e.type === "wall");
  let courses = 0;
  let bricks = 0;
  let skipped = 0;
  let volumeExact = 0;
  let triangles = 0;
  const byWall = [];
  for (const el of walls) {
    const layout = brickLayout(el);
    courses += layout.courses;
    bricks += layout.bricks;
    skipped += layout.skipped;
    volumeExact += layout.bricks * (BRICK_SPEC.lengthMm / 1000) * (BRICK_SPEC.heightMm / 1000) * (layout.thicknessMm / 1000);
    triangles += layout.bricks * 12;
    byWall.push({
      wallId: layout.wallId,
      lengthMm: layout.lengthMm,
      courses: layout.courses,
      bricks: layout.bricks,
      skipped: layout.skipped,
    });
  }
  const volumeM3 = round3(volumeExact);
  const massKg = Math.round(volumeExact * BRICK_SPEC.densityKgM3);
  const hash = sha12({ elements: elements.length, walls: walls.length, courses, bricks, skipped, volumeM3, massKg, triangles, byWall });
  return {
    ok: true,
    elements: elements.length,
    walls: walls.length,
    courses,
    bricks,
    skipped,
    volumeM3,
    massKg,
    triangles,
    byWall,
    hash,
  };
}

export function bricksForRuntime(rt) {
  return buildBricks(rt.project.design);
}

export function bricksSummary(design) {
  const b = buildBricks(design);
  return {
    walls: b.walls,
    courses: b.courses,
    bricks: b.bricks,
    skipped: b.skipped,
    volumeM3: b.volumeM3,
    massKg: b.massKg,
    hash: b.hash,
  };
}

export function bricksToCSV(design) {
  const b = buildBricks(design);
  const lines = ["wallId,lengthMm,courses,bricks,skipped"];
  for (const w of b.byWall) {
    lines.push([w.wallId, w.lengthMm, w.courses, w.bricks, w.skipped].join(","));
  }
  return lines.join("\n") + "\n";
}

function brickBoxVertices(piece, thicknessMm) {
  const x0 = piece.x;
  const x1 = piece.x + piece.w;
  const y0 = piece.z;
  const y1 = piece.z + piece.h;
  const t = thicknessMm / 2;
  return [
    [x0, y0, -t], [x1, y0, -t], [x1, y0, t], [x0, y0, t],
    [x0, y1, -t], [x1, y1, -t], [x1, y1, t], [x0, y1, t],
  ];
}

export function bricksToOBJ(design, { limit = BRICK_EXPORT_LIMIT } = {}) {
  const b = buildBricks(design);
  if (b.walls === 0) {
    const err = "No walls in design";
    return { ok: false, error: err, errors: [err], text: "", bricks: 0, vertices: 0, faces: 0, triangles: 0, capped: false, hash: sha12("") };
  }
  const cap = Math.max(1, Math.min(BRICK_EXPORT_LIMIT, Math.floor(Number(limit) || BRICK_EXPORT_LIMIT)));
  const walls = (design?.elements || []).filter((e) => e.type === "wall");
  const lines = ["# SELM bricks OBJ (mm)", `# bricks ${Math.min(cap, b.bricks)}`, `# capped ${b.bricks > cap}`];
  let exported = 0;
  let vertexOffset = 0;
  for (const el of walls) {
    if (exported >= cap) break;
    const layout = brickLayout(el);
    for (const piece of layout.pieces) {
      if (exported >= cap) break;
      lines.push(`o brick_c${piece.course}_i${piece.col}`);
      for (const v of brickBoxVertices(piece, layout.thicknessMm)) {
        lines.push(`v ${round4(v[0])} ${round4(v[1])} ${round4(v[2])}`);
      }
      const base = vertexOffset + 1;
      const faces = [
        [0, 1, 2, 3], [4, 7, 6, 5], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0],
      ];
      for (const f of faces) lines.push(`f ${f.map((i) => base + i).join(" ")}`);
      vertexOffset += 8;
      exported++;
    }
  }
  const text = lines.join("\n") + "\n";
  return {
    ok: true,
    text,
    bricks: exported,
    vertices: exported * 8,
    faces: exported * 6,
    triangles: exported * 12,
    capped: b.bricks > exported,
    hash: sha12(text),
  };
}

export function validateBricks(design) {
  const b = buildBricks(design);
  const summary = bricksSummary(design);
  if (b.walls === 0) {
    const err = "No walls in design";
    return {
      ok: false,
      error: err,
      errors: [err],
      checks: [{ name: "walls", ok: false, detail: err }],
      summary,
      hash: null,
    };
  }
  const sumBricks = b.byWall.reduce((s, w) => s + w.bricks, 0);
  const sumCourses = b.byWall.reduce((s, w) => s + w.courses, 0);
  const obj = bricksToOBJ(design, { limit: 10 });
  const checks = [
    { name: "walls", ok: b.walls > 0, detail: `${b.walls} walls / ${b.courses} courses` },
    { name: "bricks", ok: sumBricks === b.bricks, detail: `${b.bricks} bricks (${b.skipped} skipped)` },
    { name: "courses", ok: sumCourses === b.courses, detail: `${b.courses} courses` },
    { name: "volume", ok: b.volumeM3 > 0 || b.bricks === 0, detail: `${b.volumeM3} m3 / ${b.massKg} kg` },
    { name: "triangles", ok: b.triangles === b.bricks * 12, detail: `${b.triangles} triangles` },
    { name: "obj", ok: obj.bricks === Math.min(10, b.bricks) && obj.vertices === obj.bricks * 8 && obj.faces === obj.bricks * 6, detail: `${obj.bricks} bricks capped=${obj.capped}` },
  ];
  const hash = sha12(`${b.hash}:${obj.hash}:${checks.map((c) => `${c.name}:${c.ok}`).join(",")}`);
  return { ok: checks.every((c) => c.ok), checks, summary, hash };
}
