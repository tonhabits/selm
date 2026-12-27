import { add2, sub2, scale2, perp2, norm2, len2, triangulate, polygonSignedArea, round } from "./math.js";

export function solidFromVertices(vertices, faces) {
  return { vertices, faces };
}

export function box({ x = 0, y = 0, z = 0, w = 1, d = 1, h = 1 }) {
  const x2 = x + w, y2 = y + d, z2 = z + h;
  const vertices = [
    [x, y, z], [x2, y, z], [x2, y2, z], [x, y2, z],
    [x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2],
  ];
  const faces = [
    [0, 3, 2, 1], [4, 5, 6, 7],
    [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7],
  ];
  return { vertices, faces };
}

export function orientedBox({ x1, y1, x2, y2, z = 0, thickness = 100, height = 100 }) {
  const a = [x1, y1], b = [x2, y2];
  const dir = norm2(sub2(b, a));
  const perp = perp2(dir);
  const half = thickness / 2;
  const p0 = add2(a, scale2(perp, half));
  const p1 = add2(b, scale2(perp, half));
  const p2 = add2(b, scale2(perp, -half));
  const p3 = add2(a, scale2(perp, -half));
  const z2 = z + height;
  const vertices = [
    [p0[0], p0[1], z], [p1[0], p1[1], z], [p2[0], p2[1], z], [p3[0], p3[1], z],
    [p0[0], p0[1], z2], [p1[0], p1[1], z2], [p2[0], p2[1], z2], [p3[0], p3[1], z2],
  ];
  const faces = [
    [0, 1, 2, 3], [4, 7, 6, 5],
    [0, 4, 5, 1], [3, 2, 6, 7], [2, 1, 5, 6], [0, 3, 7, 4],
  ];
  return { vertices, faces };
}

export function prism(polygon, z0 = 0, z1 = 100) {
  const n = polygon.length;
  if (n < 3) return null;
  let poly = polygon.map((p) => [p[0], p[1]]);
  if (polygonSignedArea(poly) < 0) poly = poly.slice().reverse();
  const tris = triangulate(poly);
  const vertices = [
    ...poly.map((p) => [p[0], p[1], z0]),
    ...poly.map((p) => [p[0], p[1], z1]),
  ];
  const faces = [];
  for (const [a, b, c] of tris) faces.push([a, c, b]);
  for (const [a, b, c] of tris) faces.push([a + n, b + n, c + n]);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    faces.push([i, j, j + n, i + n]);
  }
  return { vertices, faces };
}

export function cylinder({ x = 0, y = 0, z = 0, r = 100, h = 1000, segments = 16 }) {
  const poly = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    poly.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
  }
  return prism(poly, z, z + h);
}

export function cone({ x = 0, y = 0, z = 0, r = 100, h = 1000, segments = 16 }) {
  const vertices = [];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    vertices.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z]);
  }
  vertices.push([x, y, z + h]);
  const faces = [];
  for (let i = 0; i < segments; i++) {
    const j = (i + 1) % segments;
    faces.push([i, j, segments]);
  }
  faces.push(Array.from({ length: segments }, (_, i) => segments - 1 - i));
  return { vertices, faces };
}

export function transformSolid(solid, { dx = 0, dy = 0, dz = 0, rotZ = 0, scale = 1, origin = [0, 0] } = {}) {
  const c = Math.cos(rotZ), s = Math.sin(rotZ);
  const vertices = solid.vertices.map(([x, y, z]) => {
    const px = (x - origin[0]) * scale;
    const py = (y - origin[1]) * scale;
    return [
      round(origin[0] + px * c - py * s + dx, 4),
      round(origin[1] + px * s + py * c + dy, 4),
      round(z * scale + dz, 4),
    ];
  });
  return { vertices, faces: solid.faces.map((f) => f.slice()) };
}

export function solidBounds(solid) {
  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  for (const [x, y, z] of solid.vertices) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }
  return { min: [minX, minY, minZ], max: [maxX, maxY, maxZ], w: maxX - minX, d: maxY - minY, h: maxZ - minZ };
}

export function solidsBounds(solids) {
  let min = [Infinity, Infinity, Infinity];
  let max = [-Infinity, -Infinity, -Infinity];
  for (const s of solids) {
    const b = solidBounds(s);
    for (let i = 0; i < 3; i++) {
      if (b.min[i] < min[i]) min[i] = b.min[i];
      if (b.max[i] > max[i]) max[i] = b.max[i];
    }
  }
  return { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] };
}

export function solidVolume(solid) {
  let vol = 0;
  for (const face of solid.faces) {
    if (face.length < 3) continue;
    const a = solid.vertices[face[0]];
    for (let i = 1; i < face.length - 1; i++) {
      const b = solid.vertices[face[i]];
      const c = solid.vertices[face[i + 1]];
      vol += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    }
  }
  return Math.abs(vol);
}

export function solidToTriangles(solid) {
  const tris = [];
  for (const face of solid.faces) {
    for (let i = 1; i < face.length - 1; i++) {
      tris.push([solid.vertices[face[0]], solid.vertices[face[i]], solid.vertices[face[i + 1]]]);
    }
  }
  return tris;
}

export function segmentLength(x1, y1, x2, y2) {
  return len2([x2 - x1, y2 - y1]);
}
