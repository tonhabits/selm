import { seededRandom } from "../core/math.js";

const NAMES = ["Rumah 2BR", "Cafe Senja", "Kantor Kecil", "Villa Pantai", "Ruko 2 Lantai", "Studio 36", "Kos 4 Kamar", "Galeri Mini", "Wisma Hijau", "Kedai Kopi"];
const ROOM_NAMES = ["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1", "terrace", "garage", "studio"];
const ASSETS = ["table", "chair", "sofa", "bed", "cabinet", "tree", "lamp", "car"];
const MATS = ["brick", "concrete", "wood", "glass", "steel", "tile", "plaster", "asphalt", "grass"];
const ROOFS = ["gable", "hip", "flat"];

const ri = (rng, a, b) => Math.round((a + rng() * (b - a)) / 100) * 100;
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

export function generateProgram(rng) {
  const w = pick(rng, [6000, 8000, 9000, 10000, 12000]);
  const d = pick(rng, [4000, 6000, 8000, 10000]);
  const lines = [];
  lines.push(`PROJECT name="${pick(rng, NAMES)}"`);
  lines.push("UNITS mm");
  const nRooms = 2 + Math.floor(rng() * 3);
  const leftW = Math.round(w * 0.55 / 100) * 100;
  let y = 0;
  for (let i = 0; i < nRooms; i++) {
    const rw = i === 0 ? leftW : w - leftW;
    const rh = i === nRooms - 1 ? d - y : Math.round((d / nRooms) / 100) * 100;
    lines.push(`ROOM name=${ROOM_NAMES[i % ROOM_NAMES.length]} x=${i === 0 ? 0 : leftW} y=${i === 0 ? 0 : y} w=${rw} h=${rh}`);
    if (i === 0) y = rh;
  }
  lines.push(`DOOR x=${ri(rng, 500, Math.max(600, leftW - 1000))} y=0 width=${pick(rng, [800, 900, 1000])} height=2100`);
  lines.push(`WINDOW x=${ri(rng, 500, Math.max(600, w - 1500))} y=${d} width=${pick(rng, [1000, 1200, 1500])} height=1500 sill=900`);
  lines.push(`AUTOWALL thickness=${pick(rng, [120, 150, 200])} height=${pick(rng, [2800, 3000, 3200])}`);
  lines.push(`ROOF type=${pick(rng, ROOFS)} x=0 y=0 w=${w} d=${d} pitch=${pick(rng, [20, 25, 30, 35])} overhang=${pick(rng, [200, 300, 400])}`);
  if (rng() > 0.35) lines.push(`ROAD x1=0 y1=${-ri(rng, 2000, 4000)} z1=0 x2=${w} y2=${-ri(rng, 2000, 4000)} z2=0 width=${pick(rng, [4000, 6000, 8000])} thickness=150`);
  if (rng() > 0.5) lines.push(`COLUMN x=${pick(rng, [0, w])} y=${pick(rng, [0, d])} w=300 d=300 height=2800`);
  if (rng() > 0.6) lines.push(`STAIR x=${ri(rng, 300, 1500)} y=${ri(rng, 300, 1500)} width=1000 run=3000 rise=2800 steps=15 direction=y`);
  if (rng() > 0.4) lines.push(`ASSET type=${pick(rng, ASSETS)} x=${ri(rng, 500, w - 500)} y=${ri(rng, 500, d - 500)} rot=${pick(rng, [0, 90, 180, 270])}`);
  if (rng() > 0.5) lines.push(`MATERIAL name=${pick(rng, MATS)} color=#${Math.floor(rng() * 0xffffff).toString(16).padStart(6, "0")}`);
  if (rng() > 0.5) lines.push(`SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8 tz=7`);
  return lines.join("\n");
}

export function buildCorpus({ samples = 240, seed = 42 } = {}) {
  const rng = seededRandom(seed);
  const parts = [];
  for (let i = 0; i < samples; i++) parts.push(generateProgram(rng));
  return parts.join("\n") + "\n";
}

export function templateLine(rng = Math.random) {
  const w = pick(rng, [6000, 8000, 10000, 12000]);
  const d = pick(rng, [4000, 6000, 8000]);
  const templates = [
    () => `ROOM name=${pick(rng, ROOM_NAMES)} x=${ri(rng, 0, 2000)} y=${ri(rng, 0, 2000)} w=${ri(rng, 3000, 6000)} h=${ri(rng, 3000, 5000)}`,
    () => `WALL x1=0 y1=0 x2=${w} y2=0 thickness=${pick(rng, [120, 150, 200])} height=2800`,
    () => `DOOR x=${ri(rng, 500, 4000)} y=0 width=${pick(rng, [800, 900, 1000])} height=2100`,
    () => `WINDOW x=${ri(rng, 500, 4000)} y=0 width=${pick(rng, [1000, 1200, 1500])} height=1500 sill=900`,
    () => `AUTOWALL thickness=150 height=2800`,
    () => `ROOF type=${pick(rng, ROOFS)} x=0 y=0 w=${w} d=${d} pitch=${pick(rng, [20, 30, 35])} overhang=300`,
    () => `ROAD x1=0 y1=-3000 z1=0 x2=${w} y2=-3000 z2=0 width=${pick(rng, [4000, 6000])} thickness=150`,
    () => `COLUMN x=${pick(rng, [0, w])} y=${pick(rng, [0, d])} w=300 d=300 height=2800`,
    () => `STAIR x=500 y=500 width=1000 run=3000 rise=2800 steps=15 direction=y`,
    () => `ASSET type=${pick(rng, ASSETS)} x=${ri(rng, 500, 3000)} y=${ri(rng, 500, 3000)} rot=0`,
    () => `MATERIAL name=${pick(rng, MATS)} color=#${Math.floor(rng() * 0xffffff).toString(16).padStart(6, "0")}`,
    () => `SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8 tz=7`,
  ];
  return templates[Math.floor(rng() * templates.length)]();
}
