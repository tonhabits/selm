import { deg2rad, rad2deg, clamp, round } from "./math.js";
import { solidsBounds } from "./solids.js";

export function dayOfYear(dateStr) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return 172;
  const start = Date.UTC(d.getUTCFullYear(), 0, 0);
  return Math.floor((d.getTime() - start) / 86400000);
}

export function solarPosition({ date = "2026-06-21", lat = -6.2, lon = 106.8, hour = 12, tz = 7 }) {
  const n = dayOfYear(date);
  const gamma = ((2 * Math.PI) / 365) * (n - 1 + (hour - 12) / 24);
  const eqtime = 229.18 * (
    0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
    - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma)
  );
  const decl = 0.006918 - 0.399912 * Math.cos(gamma) + 0.070257 * Math.sin(gamma)
    - 0.006758 * Math.cos(2 * gamma) + 0.000907 * Math.sin(2 * gamma)
    - 0.002697 * Math.cos(3 * gamma) + 0.00148 * Math.sin(3 * gamma);
  const timeOffset = eqtime + 4 * lon - 60 * tz;
  const tst = hour * 60 + timeOffset;
  const ha = deg2rad(tst / 4 - 180);
  const latR = deg2rad(lat);
  const cosZen = clamp(Math.sin(latR) * Math.sin(decl) + Math.cos(latR) * Math.cos(decl) * Math.cos(ha), -1, 1);
  const zenith = Math.acos(cosZen);
  const altitude = 90 - rad2deg(zenith);
  let azimuth = rad2deg(Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(latR) - Math.tan(decl) * Math.cos(latR))) + 180;
  azimuth = ((azimuth % 360) + 360) % 360;
  return { altitude, azimuth, declination: rad2deg(decl), eqtime };
}

export function sunVector(altitudeDeg, azimuthDeg) {
  const alt = deg2rad(altitudeDeg);
  const az = deg2rad(azimuthDeg);
  return [Math.cos(alt) * Math.sin(az), Math.cos(alt) * Math.cos(az), Math.sin(alt)];
}

export function sunPath({ date = "2026-06-21", lat = -6.2, lon = 106.8, tz = 7, startHour = 5, endHour = 19, stepMinutes = 30 }) {
  const out = [];
  for (let m = startHour * 60; m <= endHour * 60; m += stepMinutes) {
    const hour = m / 60;
    const p = solarPosition({ date, lat, lon, hour, tz });
    out.push({ hour: round(hour, 2), altitude: round(p.altitude, 2), azimuth: round(p.azimuth, 2) });
  }
  return out;
}

export function rayAABB(origin, dir, min, max) {
  let tmin = -Infinity;
  let tmax = Infinity;
  for (let i = 0; i < 3; i++) {
    const o = origin[i], d = dir[i];
    if (Math.abs(d) < 1e-12) {
      if (o < min[i] || o > max[i]) return null;
    } else {
      let t1 = (min[i] - o) / d;
      let t2 = (max[i] - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmax >= Math.max(tmin, 0) ? Math.max(tmin, 0) : null;
}

export function designObstacles(design) {
  const obstacles = [];
  for (const el of design.elements) {
    if (!el.solids?.length) continue;
    if (["floor", "road", "label", "sunlight"].includes(el.type)) continue;
    for (const s of el.solids) {
      const b = solidsBounds([s]);
      obstacles.push({ min: b.min, max: b.max, elementId: el.id, type: el.type });
    }
  }
  return obstacles;
}

export function sunlightAnalysis({
  obstacles = [], grid, date = "2026-06-21", lat = -6.2, lon = 106.8, tz = 7,
  startHour = 6, endHour = 18, stepMinutes = 30,
}) {
  const step = grid.step || 1000;
  const nx = Math.max(1, Math.floor(grid.w / step));
  const ny = Math.max(1, Math.floor(grid.d / step));
  const times = [];
  for (let m = startHour * 60; m <= endHour * 60; m += stepMinutes) {
    const hour = m / 60;
    const p = solarPosition({ date, lat, lon, hour, tz });
    if (p.altitude > 0.5) times.push({ hour, altitude: p.altitude, azimuth: p.azimuth, vec: sunVector(p.altitude, p.azimuth) });
  }
  const points = [];
  let min = Infinity, max = -Infinity, sum = 0;
  for (let iy = 0; iy < ny; iy++) {
    for (let ix = 0; ix < nx; ix++) {
      const px = grid.x + (ix + 0.5) * step;
      const py = grid.y + (iy + 0.5) * step;
      const origin = [px, py, 10];
      let hours = 0;
      for (const t of times) {
        let blocked = false;
        for (const o of obstacles) {
          const hit = rayAABB(origin, t.vec, o.min, o.max);
          if (hit !== null && hit > 0.01) { blocked = true; break; }
        }
        if (!blocked) hours += stepMinutes / 60;
      }
      hours = round(hours, 2);
      points.push({ x: round(px, 1), y: round(py, 1), hours });
      if (hours < min) min = hours;
      if (hours > max) max = hours;
      sum += hours;
    }
  }
  const noon = solarPosition({ date, lat, lon, hour: 12, tz });
  return {
    date, lat, lon, tz, stepMinutes,
    grid: { x: grid.x, y: grid.y, w: grid.w, d: grid.d, step, nx, ny },
    points,
    stats: {
      min: points.length ? round(min, 2) : 0,
      max: points.length ? round(max, 2) : 0,
      avg: points.length ? round(sum / points.length, 2) : 0,
      samples: points.length,
      daylightHours: round(times.length * stepMinutes / 60, 2),
    },
    noon: { altitude: round(noon.altitude, 2), azimuth: round(noon.azimuth, 2) },
    sunPath: sunPath({ date, lat, lon, tz, startHour, endHour, stepMinutes }),
  };
}

export function analyzeDesignSunlight(design, opts = {}) {
  const obstacles = designObstacles(design);
  const b = solidsBounds(design.elements.flatMap((e) => e.solids || []));
  const grid = opts.grid || {
    x: Number.isFinite(b.min[0]) ? b.min[0] : 0,
    y: Number.isFinite(b.min[1]) ? b.min[1] : 0,
    w: Number.isFinite(b.w) ? b.w : 10000,
    d: Number.isFinite(b.d) ? b.d : 8000,
    step: opts.step || 1000,
  };
  return sunlightAnalysis({ ...opts, obstacles, grid });
}
