use selm_core::design::Design;
use selm_core::design::param_v2_list;
use selm_core::math::polygon_signed_area;

use std::sync::Arc;

use crate::env::EnvMap;
use crate::scene::{build_scene, Scene, SceneOptions};
use crate::vec3::*;

#[derive(Clone, Debug)]
pub enum CameraSpec {
    Exterior,
    Interior,
    Custom { eye: V3, target: V3, fov: f32 },
    Orbit { az: f32, el: f32, dist: f32 },
}

#[derive(Clone, Debug)]
pub struct RenderSettings {
    pub width: u32,
    pub height: u32,
    pub spp: u32,
    pub max_bounces: u32,
    pub seed: u32,
    pub exposure: f32,
    pub denoise: bool,
    pub interior: bool,
    pub door_open: f64,
    pub hour: f64,
    pub sun_intensity: f32,
    pub sky_intensity: f32,
    pub env: Option<Arc<EnvMap>>,
    pub camera: CameraSpec,
}

impl Default for RenderSettings {
    fn default() -> Self {
        RenderSettings {
            width: 1280,
            height: 720,
            spp: 48,
            max_bounces: 4,
            seed: 1,
            exposure: 1.0,
            denoise: true,
            interior: false,
            door_open: 0.0,
            hour: 10.0,
            sun_intensity: 1.0,
            sky_intensity: 1.0,
            env: None,
            camera: CameraSpec::Exterior,
        }
    }
}

#[derive(Clone, Debug, Default)]
pub struct RenderStats {
    pub width: u32,
    pub height: u32,
    pub spp: u32,
    pub max_bounces: u32,
    pub triangles: usize,
    pub materials: usize,
    pub threads: usize,
    pub time_ms: u128,
    pub ms_per_spp: f64,
    pub camera_eye: V3,
    pub camera_target: V3,
    pub sun_dir: V3,
    pub interior: bool,
    pub env_map: bool,
}

pub struct Camera {
    pub eye: V3,
    pub forward: V3,
    pub right: V3,
    pub up: V3,
    pub tan_half: f32,
    pub aspect: f32,
}

fn make_camera(eye: V3, target: V3, fov_deg: f32, aspect: f32) -> Camera {
    let forward = norm(sub(target, eye));
    let world_up = [0.0, 0.0, 1.0];
    let mut right = cross(forward, world_up);
    if len(right) < 1e-6 { right = [1.0, 0.0, 0.0]; }
    let right = norm(right);
    let up = norm(cross(right, forward));
    Camera { eye, forward, right, up, tan_half: (fov_deg.to_radians() * 0.5).tan(), aspect }
}

fn largest_floor_interior(design: &Design, scene: &Scene) -> (V3, V3) {
    let mut best_area = -1.0f64;
    let mut best_poly: Vec<[f64; 2]> = Vec::new();
    for el in &design.elements {
        if el.kind != "floor" { continue; }
        if let Some(layer) = design.layers.get(&el.layer) { if !layer.visible { continue; } }
        let poly = param_v2_list(&el.params, "polygon");
        if poly.len() < 3 { continue; }
        let area = polygon_signed_area(&poly).abs();
        if area > best_area { best_area = area; best_poly = poly; }
    }
    if best_poly.len() >= 3 {
        let n = best_poly.len() as f64;
        let cx = best_poly.iter().map(|p| p[0]).sum::<f64>() / n;
        let cy = best_poly.iter().map(|p| p[1]).sum::<f64>() / n;
        let minx = best_poly.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
        let maxx = best_poly.iter().map(|p| p[0]).fold(f64::NEG_INFINITY, f64::max);
        let miny = best_poly.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
        let maxy = best_poly.iter().map(|p| p[1]).fold(f64::NEG_INFINITY, f64::max);
        let mut best_win: Option<(f64, f64, f64, f64, f64)> = None;
        for el in &design.elements {
            if el.kind != "wall" { continue; }
            if let Some(layer) = design.layers.get(&el.layer) { if !layer.visible { continue; } }
            let start = selm_core::design::param_v2(&el.params, "start");
            let end = selm_core::design::param_v2(&el.params, "end");
            let len = ((end[0] - start[0]).powi(2) + (end[1] - start[1]).powi(2)).sqrt().max(1.0);
            let dx = (end[0] - start[0]) / len;
            let dy = (end[1] - start[1]) / len;
            let base = selm_core::design::param_f64(&el.params, "base", 0.0);
            if let Some(ops) = el.params.get("openings").and_then(|v| v.as_array()) {
                for o in ops {
                    if selm_core::design::param_str(o, "kind", "window") != "window" { continue; }
                    let off = selm_core::design::param_f64(o, "offset", 0.0);
                    let ww = selm_core::design::param_f64(o, "width", 900.0);
                    let wh = selm_core::design::param_f64(o, "height", 1500.0);
                    let ws = selm_core::design::param_f64(o, "sill", 900.0);
                    let wx = start[0] + dx * (off + ww * 0.5);
                    let wy = start[1] + dy * (off + ww * 0.5);
                    if wx >= minx - 300.0 && wx <= maxx + 300.0 && wy >= miny - 300.0 && wy <= maxy + 300.0 {
                        if best_win.map(|b| ww > b.3).unwrap_or(true) { best_win = Some((wx, wy, base + ws, ww, wh)); }
                    }
                }
            }
        }
        let (eye, target) = if let Some((wx, wy, ws, _ww, wh)) = best_win {
            let tx = wx;
            let ty = wy;
            let tz = ws + wh * 0.5;
            let dx = tx - cx;
            let dy = ty - cy;
            let dl = (dx * dx + dy * dy).sqrt().max(1.0);
            let back = (maxx - minx).min(maxy - miny) * 0.42;
            let ex = (cx - dx / dl * back).clamp(minx + 300.0, maxx - 300.0);
            let ey = (cy - dy / dl * back).clamp(miny + 300.0, maxy - 300.0);
            ([ex as f32, ey as f32, 1550.0], [tx as f32, ty as f32, tz as f32])
        } else {
            let corner = [minx, miny];
            let opposite = [maxx, maxy];
            let eye = [(cx + (corner[0] - cx) * 0.55) as f32, (cy + (corner[1] - cy) * 0.55) as f32, 1550.0];
            let target = [(cx + (opposite[0] - cx) * 0.85) as f32, (cy + (opposite[1] - cy) * 0.85) as f32, 1250.0];
            (eye, target)
        };
        return (eye, target);
    }
    let c = [(scene.bounds_min[0] + scene.bounds_max[0]) * 0.5, (scene.bounds_min[1] + scene.bounds_max[1]) * 0.5, 1600.0];
    (c, [c[0] + 1000.0, c[1], 1350.0])
}

fn build_camera(design: &Design, scene: &Scene, spec: &CameraSpec, aspect: f32) -> Camera {
    match spec {
        CameraSpec::Custom { eye, target, fov } => make_camera(*eye, *target, *fov, aspect),
        CameraSpec::Interior => {
            let (eye, target) = largest_floor_interior(design, scene);
            make_camera(eye, target, 74.0, aspect)
        }
        CameraSpec::Exterior => {
            let (cx, cy, cz, _w, _d, h, radius, vfov, tan_v, tan_h) = exterior_frame(scene, aspect);
            let dist = (radius / tan_h * 1.45).max(0.5 * h * 1.6 / tan_v);
            let az = 122.0f32.to_radians();
            let el = 13.0f32.to_radians();
            let eye = [cx + dist * el.cos() * az.cos(), cy + dist * el.cos() * az.sin(), cz + dist * el.sin() + h * 0.03];
            let target = [cx, cy, cz - h * 0.03];
            make_camera(eye, target, vfov, aspect)
        }
        CameraSpec::Orbit { az, el, dist } => {
            let (cx, cy, cz, _w, _d, h, radius, vfov, tan_v, tan_h) = exterior_frame(scene, aspect);
            let base = (radius / tan_h * 1.45).max(0.5 * h * 1.6 / tan_v);
            let dist = base * *dist;
            let az = az.to_radians();
            let el = el.to_radians();
            let eye = [cx + dist * el.cos() * az.cos(), cy + dist * el.cos() * az.sin(), cz + dist * el.sin() + h * 0.03];
            let target = [cx, cy, cz - h * 0.03];
            make_camera(eye, target, vfov, aspect)
        }
    }
}

fn exterior_frame(scene: &Scene, aspect: f32) -> (f32, f32, f32, f32, f32, f32, f32, f32, f32, f32) {
    let cx = (scene.focus_min[0] + scene.focus_max[0]) * 0.5;
    let cy = (scene.focus_min[1] + scene.focus_max[1]) * 0.5;
    let cz = (scene.focus_min[2] + scene.focus_max[2]) * 0.5;
    let w = (scene.focus_max[0] - scene.focus_min[0]).max(4000.0);
    let d = (scene.focus_max[1] - scene.focus_min[1]).max(4000.0);
    let h = (scene.focus_max[2] - scene.focus_min[2]).max(2000.0);
    let radius = 0.5 * (w * w + d * d + h * h * 0.6).sqrt();
    let vfov = 36.0f32;
    let tan_v = (vfov.to_radians() * 0.5).tan();
    let tan_h = tan_v * aspect;
    (cx, cy, cz, w, d, h, radius, vfov, tan_v, tan_h)
}

#[inline]
fn sky_gradient(scene: &Scene, rd: V3) -> V3 {
    if rd[2] >= 0.0 {
        let t = rd[2].clamp(0.0, 1.0).powf(0.55);
        mix(scene.sky_horizon, scene.sky_zenith, t)
    } else {
        let t = (-rd[2]).clamp(0.0, 1.0).powf(0.4);
        mix(scene.sky_horizon, scene.ground, t)
    }
}

#[inline]
fn sky(scene: &Scene, rd: V3, settings: &RenderSettings) -> V3 {
    if let Some(env) = &scene.env {
        return env.sample(rd);
    }
    let c = sky_gradient(scene, rd);
    let s = dot(rd, scene.sun_dir).max(0.0);
    let glow = s.powf(1024.0) * 60.0 + s.powf(48.0) * 0.45 + s.powf(6.0) * 0.08;
    add(c, mul(scene.sun_color, glow * settings.sun_intensity))
}

#[inline]
fn fresnel_dielectric(cos_theta: f32, f0: f32) -> f32 {
    let t = (1.0 - cos_theta.clamp(0.0, 1.0)).powi(5);
    f0 + (1.0 - f0) * t
}

#[inline]
fn eval_brdf(m: &crate::scene::Material, n: V3, wo: V3, wi: V3) -> V3 {
    let ndl = dot(n, wi).max(0.0);
    let ndv = dot(n, wo).max(0.0);
    if ndl <= 0.0 || ndv <= 0.0 { return [0.0; 3]; }
    let diff_scale = (1.0 - m.metallic) * (1.0 - m.transmission);
    let mut out = mul(m.albedo, diff_scale / std::f32::consts::PI);
    if m.metallic > 0.5 || m.roughness < 0.25 {
        let h = norm(add(wo, wi));
        let ndh = dot(n, h).max(0.0);
        let vdh = dot(wo, h).max(0.0);
        let a = (m.roughness * m.roughness).clamp(0.002, 1.0);
        let a2 = a * a;
        let denom = ndh * ndh * (a2 - 1.0) + 1.0;
        let d = a2 / (std::f32::consts::PI * denom * denom);
        let k = (m.roughness + 1.0).powi(2) / 8.0;
        let g1l = ndl / (ndl * (1.0 - k) + k);
        let g1v = ndv / (ndv * (1.0 - k) + k);
        let g = g1l * g1v;
        let f0 = mix([0.04, 0.04, 0.04], m.albedo, m.metallic);
        let f = fresnel_schlick(vdh, f0);
        let spec = mul(f, d * g / (4.0 * ndl * ndv).max(1e-6));
        out = add(out, spec);
    }
    out
}

#[inline]
fn hash_i(x: i32, y: i32, z: i32) -> f32 {
    let mut h = (x as u32).wrapping_mul(374761393) ^ (y as u32).wrapping_mul(668265263) ^ (z as u32).wrapping_mul(2147483647);
    h = (h ^ (h >> 13)).wrapping_mul(1274126177);
    h ^= h >> 16;
    (h & 0xffffff) as f32 / 16777216.0
}

#[inline]
fn pattern_factor(pattern: u8, p: V3) -> f32 {
    match pattern {
        1 => {
            let u = (p[0] + p[1]) * 0.7071;
            let row = (p[2] / 75.0).floor() as i32;
            let uo = u + if row % 2 == 0 { 0.0 } else { 112.5 };
            let col = (uo / 225.0).floor() as i32;
            let fz = p[2] - row as f32 * 75.0;
            let fu = uo - col as f32 * 225.0;
            let v = 0.88 + 0.24 * hash_i(col, row, 1);
            if fz < 8.0 || fu < 8.0 { 0.72 * v } else { v }
        }
        2 => {
            let u = (p[0] + p[1]) * 0.7071;
            let row = (p[2] / 280.0).floor() as i32;
            let col = (u / 240.0).floor() as i32;
            let fz = p[2] - row as f32 * 280.0;
            let fu = u - col as f32 * 240.0;
            let v = 0.9 + 0.2 * hash_i(col, row, 2);
            if fz < 18.0 || fu < 12.0 { 0.78 * v } else { v }
        }
        3 => {
            let a = hash_i((p[0] / 180.0).floor() as i32, (p[1] / 180.0).floor() as i32, 3);
            let b = hash_i((p[0] / 1400.0).floor() as i32, (p[1] / 1400.0).floor() as i32, 4);
            0.82 + 0.22 * a + 0.18 * b
        }
        4 => {
            let a = hash_i((p[0] / 350.0).floor() as i32, (p[1] / 350.0).floor() as i32, 5);
            0.94 + 0.12 * a
        }
        5 => {
            let u = (p[0] + p[1]) * 0.7071;
            let col = (u / 130.0).floor() as i32;
            let v = 0.88 + 0.24 * hash_i(col, (p[2] / 600.0).floor() as i32, 6);
            if (u - col as f32 * 130.0) < 6.0 { 0.8 * v } else { v }
        }
        _ => 1.0,
    }
}

fn jitter_sun(dir: V3, radius: f32, rng: &mut Rng) -> V3 {
    let (t, b) = ortho_basis(dir);
    let (x, y) = rng.on_disk();
    norm(add(add(mul(t, x * radius), mul(b, y * radius)), dir))
}

fn trace(scene: &Scene, ro: V3, rd: V3, depth: u32, settings: &RenderSettings, rng: &mut Rng, env: bool) -> V3 {
    let Some(hit) = scene.bvh.intersect(&scene.tris, ro, rd, 1e-2, 1e30) else {
        return if env { sky(scene, rd, settings) } else { [0.0; 3] };
    };
    let tri = &scene.tris[hit.tri as usize];
    let m0 = &scene.mats[tri.mat as usize];
    let p = add(ro, mul(rd, hit.t));
    let mut n = tri.n;
    let wo = mul(rd, -1.0);
    if dot(n, wo) < 0.0 { n = mul(n, -1.0); }
    let mut rad = m0.emission;
    let m = &crate::scene::Material { albedo: mul(m0.albedo, pattern_factor(m0.pattern, p)), ..*m0 };

    if m.transmission > 0.5 {
        let cosi = dot(wo, n).clamp(-1.0, 1.0);
        let eta = if cosi > 0.0 { 1.0 / m.ior } else { m.ior };
        let fr = fresnel_dielectric(cosi.abs(), 0.08).max(0.25);
        let (dir, thr) = if rng.f32() < fr {
            let mut rdir = reflect(rd, n);
            if rdir[2] < 0.08 { rdir[2] = 0.08; rdir = norm(rdir); }
            (rdir, [1.0, 1.0, 1.0])
        } else {
            match refract(rd, n, eta) {
                Some(r) => (r, m.albedo),
                None => (reflect(rd, n), [1.0, 1.0, 1.0]),
            }
        };
        if depth >= settings.max_bounces { return rad; }
        let origin = if dot(dir, n) >= 0.0 { add(p, mul(n, 2.0)) } else { sub(p, mul(n, 2.0)) };
        let next = trace(scene, origin, dir, depth + 1, settings, rng, true);
        return add(rad, mulv(next, thr));
    }

    let ldir = jitter_sun(scene.sun_dir, 0.016, rng);
    let ndl = dot(n, ldir).max(0.0);
    if ndl > 0.0 {
        let origin = add(p, mul(n, 2.0));
        if !scene.bvh.occluded_shadow(&scene.tris, origin, ldir, 1e30) {
            let f = eval_brdf(m, n, wo, ldir);
            rad = add(rad, mulv(mulv(f, scene.sun_color), [ndl, ndl, ndl]));
        }
    }

    if depth >= settings.max_bounces { return rad; }

    let diff = mul(m.albedo, (1.0 - m.metallic) * (1.0 - m.transmission));
    let origin = add(p, mul(n, 2.0));
    if scene.interior && max_comp(diff) > 0.0 {
        for _ in 0..2 {
            let (dx, dy) = rng.on_disk();
            let lp = [scene.fill_pos[0] + dx * scene.fill_radius, scene.fill_pos[1] + dy * scene.fill_radius, scene.fill_pos[2]];
            let to_l = sub(lp, p);
            let dist2 = dot(to_l, to_l).max(1.0);
            let dist = dist2.sqrt();
            let ld = mul(to_l, 1.0 / dist);
            let ndl = dot(n, ld).max(0.0);
            let cos_l = ld[2].abs();
            if ndl > 0.0 && cos_l > 0.0 && !scene.bvh.occluded_shadow(&scene.tris, origin, ld, dist - 5.0) {
                let atten = 0.5 * ndl * cos_l * (scene.fill_radius * scene.fill_radius) / dist2;
                rad = add(rad, mul(mulv(diff, scene.fill_color), atten));
            }
        }
    }
    if max_comp(diff) > 0.0 {
        if let Some(envmap) = &scene.env {
            let (dir, radiance, pdf) = envmap.sample_importance(rng);
            let lum = 0.2126 * radiance[0] + 0.7152 * radiance[1] + 0.0722 * radiance[2];
            if lum > 1e-6 && pdf > 1e-9 {
                let ndl = dot(n, dir).max(0.0);
                if ndl > 0.0 && !scene.bvh.occluded_shadow(&scene.tris, origin, dir, 1e30) {
                    let w = ndl / pdf;
                    rad = add(rad, mul(mulv(diff, radiance), w));
                }
            }
        } else {
            let k = if scene.interior { 1u32 } else { 4u32 };
            let rot = rng.f32();
            let (t, b) = ortho_basis(n);
            for i in 0..k {
                let u1 = (i as f32 + rng.f32()) / k as f32;
                let u2 = (rng.f32() + rot).fract();
                let r = u1.sqrt();
                let phi = std::f32::consts::TAU * u2;
                let z = (1.0 - u1).max(0.0).sqrt();
                let dir = norm(add(add(mul(t, r * phi.cos()), mul(b, r * phi.sin())), mul(n, z)));
                if dir[2] > 0.0 && !scene.bvh.occluded_shadow(&scene.tris, origin, dir, 1e30) {
                    let l = sky_gradient(scene, dir);
                    rad = add(rad, mul(mulv(l, diff), 1.0 / k as f32));
                }
            }
        }
    }

    let (wi, weight, next_env) = if m.metallic > 0.5 || m.roughness < 0.25 {
        let h = rng.ggx_half(n, m.roughness);
        let wi = reflect(rd, h);
        let ndl = dot(n, wi);
        let ndv = dot(n, wo).max(1e-4);
        let ndh = dot(n, h).max(1e-4);
        let vdh = dot(wo, h);
        if ndl <= 0.0 || vdh <= 0.0 { return rad; }
        let k = (m.roughness + 1.0).powi(2) / 8.0;
        let g1l = ndl / (ndl * (1.0 - k) + k);
        let g1v = ndv / (ndv * (1.0 - k) + k);
        let g = g1l * g1v;
        let f0 = mix([0.04, 0.04, 0.04], m.albedo, m.metallic);
        let f = fresnel_schlick(vdh, f0);
        let w = mul(f, (g * vdh / (ndv * ndh)).min(8.0));
        (wi, w, true)
    } else {
        let wi = rng.cosine_hemisphere(n);
        (wi, diff, false)
    };

    let mut rr = 1.0f32;
    if depth >= 2 {
        let p_surv = max_comp(weight).clamp(0.05, 0.95);
        if rng.f32() > p_surv { return rad; }
        rr = 1.0 / p_surv;
    }
    let next = trace(scene, origin, wi, depth + 1, settings, rng, next_env);
    add(rad, mul(mulv(next, weight), rr))
}

pub fn render_linear(design: &Design, settings: &RenderSettings) -> Result<(Vec<f32>, Scene, Camera, RenderStats), String> {
    if settings.width == 0 || settings.height == 0 { return Err("width and height must be > 0".into()); }
    if settings.spp == 0 { return Err("spp must be > 0".into()); }
    let t0 = std::time::Instant::now();
    let scene = build_scene(design, &SceneOptions {
        interior: settings.interior,
        door_open: settings.door_open,
        hour: settings.hour,
        sun_intensity: settings.sun_intensity,
        sky_intensity: settings.sky_intensity,
        env: settings.env.clone(),
    });
    let aspect = settings.width as f32 / settings.height as f32;
    let camera = build_camera(design, &scene, &settings.camera, aspect);
    let w = settings.width as usize;
    let h = settings.height as usize;
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).min(h).max(1);
    let rows_per = (h + threads - 1) / threads;
    let mut buffers: Vec<Vec<f32>> = Vec::new();
    std::thread::scope(|scope| {
        let mut handles = Vec::new();
        for t in 0..threads {
            let y0 = t * rows_per;
            let y1 = ((t + 1) * rows_per).min(h);
            if y0 >= y1 { continue; }
            let scene_ref = &scene;
            let cam = &camera;
            let settings_ref = settings;
            handles.push(scope.spawn(move || {
                let mut buf = vec![0.0f32; (y1 - y0) * w * 3];
                let inv_w = 1.0 / w as f32;
                let inv_h = 1.0 / h as f32;
                for y in y0..y1 {
                    for x in 0..w {
                        let mut rng = Rng::new(((settings_ref.seed as u64) << 32) ^ ((y as u64) << 16) ^ (x as u64) ^ 0x9E3779B97F4A7C15);
                        let mut acc = [0.0f32; 3];
                        for _ in 0..settings_ref.spp {
                            let jx = rng.f32();
                            let jy = rng.f32();
                            let sx = ((x as f32 + jx) * inv_w) * 2.0 - 1.0;
                            let sy = 1.0 - ((y as f32 + jy) * inv_h) * 2.0;
                            let dir = norm(add(add(mul(cam.forward, 1.0), mul(cam.right, sx * cam.tan_half * cam.aspect)), mul(cam.up, sy * cam.tan_half)));
                            let c = trace(scene_ref, cam.eye, dir, 0, settings_ref, &mut rng, true);
                            acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
                        }
                        let inv = 1.0 / settings_ref.spp as f32;
                        let o = ((y - y0) * w + x) * 3;
                        buf[o] = acc[0] * inv;
                        buf[o + 1] = acc[1] * inv;
                        buf[o + 2] = acc[2] * inv;
                    }
                }
                buf
            }));
        }
        for handle in handles {
            if let Ok(buf) = handle.join() { buffers.push(buf); }
        }
    });
    let mut linear = Vec::with_capacity(w * h * 3);
    for b in buffers { linear.extend_from_slice(&b); }
    if linear.len() != w * h * 3 { return Err("render thread failed".into()); }
    let time_ms = t0.elapsed().as_millis();
    let stats = RenderStats {
        width: settings.width,
        height: settings.height,
        spp: settings.spp,
        max_bounces: settings.max_bounces,
        triangles: scene.tris.len(),
        materials: scene.mats.len(),
        threads,
        time_ms,
        ms_per_spp: time_ms as f64 / settings.spp as f64,
        camera_eye: camera.eye,
        camera_target: add(camera.eye, camera.forward),
        sun_dir: scene.sun_dir,
        interior: settings.interior,
        env_map: scene.env.is_some(),
    };
    Ok((linear, scene, camera, stats))
}
