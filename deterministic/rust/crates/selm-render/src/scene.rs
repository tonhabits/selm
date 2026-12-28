use selm_core::design::{param_f64, param_str, Design, Element};
use selm_core::geometry::{wall_opening_parts, wall_pieces};
use selm_core::solids::Solid;
use std::sync::Arc;

use crate::bvh::Bvh;
use crate::env::EnvMap;
use crate::vec3::*;

#[derive(Clone, Copy)]
pub struct Material {
    pub albedo: V3,
    pub roughness: f32,
    pub metallic: f32,
    pub transmission: f32,
    pub ior: f32,
    pub emission: V3,
    pub pattern: u8,
}

impl Material {
    pub fn diffuse(albedo: V3, roughness: f32) -> Self {
        Material { albedo, roughness, metallic: 0.0, transmission: 0.0, ior: 1.5, emission: [0.0; 3], pattern: 0 }
    }
}

#[derive(Clone, Copy)]
pub struct RTri {
    pub v0: V3,
    pub v1: V3,
    pub v2: V3,
    pub n: V3,
    pub mat: u16,
    pub shadow_transparent: bool,
}

pub struct Scene {
    pub tris: Vec<RTri>,
    pub bvh: Bvh,
    pub mats: Vec<Material>,
    pub sun_dir: V3,
    pub sun_color: V3,
    pub sky_zenith: V3,
    pub sky_horizon: V3,
    pub ground: V3,
    pub bounds_min: V3,
    pub bounds_max: V3,
    pub focus_min: V3,
    pub focus_max: V3,
    pub interior: bool,
    pub fill_pos: V3,
    pub fill_color: V3,
    pub fill_radius: f32,
    pub env: Option<Arc<EnvMap>>,
}

pub fn hex_to_linear(hex: &str) -> V3 {
    let h = hex.trim().trim_start_matches('#');
    let parse = |i: usize| -> f32 {
        if h.len() >= i + 2 {
            u8::from_str_radix(&h[i..i + 2], 16).map(|v| v as f32 / 255.0).unwrap_or(0.5)
        } else { 0.5 }
    };
    let c = [parse(0), parse(2), parse(4)];
    [c[0].powf(2.2), c[1].powf(2.2), c[2].powf(2.2)]
}

fn material_for(name: &str, design: &Design, interior: bool) -> Material {
    let base = design.materials.get(name).map(|m| hex_to_linear(&m.color)).unwrap_or([0.55, 0.55, 0.55]);
    let plaster = hex_to_linear("#e8e0d0");
    let light_concrete = hex_to_linear("#c8c4bc");
    let mut m = match name {
        "glass" => Material { albedo: [0.72, 0.86, 0.94], roughness: 0.03, metallic: 0.0, transmission: 0.92, ior: 1.5, emission: [0.0; 3], pattern: 0 },
        "water" => Material { albedo: [0.55, 0.78, 0.92], roughness: 0.05, metallic: 0.0, transmission: 0.85, ior: 1.33, emission: [0.0; 3], pattern: 0 },
        "steel" => Material { albedo: base, roughness: 0.32, metallic: 0.9, transmission: 0.0, ior: 1.5, emission: [0.0; 3], pattern: 0 },
        "wood" => Material::diffuse(if interior { mix(base, [0.42, 0.26, 0.13], 0.25) } else { base }, 0.55),
        "concrete" => Material::diffuse(if interior { mix(base, light_concrete, 0.4) } else { base }, 0.85),
        "brick" => Material::diffuse(if interior { mix(base, plaster, 0.62) } else { mix(base, [0.30, 0.14, 0.09], 0.4) }, 0.9),
        "plaster" => Material::diffuse(base, 0.8),
        "tile" => Material::diffuse(if interior { mix(base, plaster, 0.85) } else { mix(base, [0.26, 0.10, 0.07], 0.5) }, 0.6),
        "asphalt" => Material::diffuse(base, 0.95),
        "grass" => Material::diffuse(mix(base, [0.05, 0.09, 0.035], 0.7), 0.95),
        "fabric" => Material::diffuse(base, 0.95),
        _ => Material::diffuse(base, 0.8),
    };
    m.pattern = match name {
        "brick" => 1,
        "tile" => 2,
        "grass" => 3,
        "concrete" | "asphalt" | "plaster" => 4,
        "wood" => 5,
        _ => 0,
    };
    m
}

fn push_solid(tris: &mut Vec<RTri>, solid: &Solid, mat: u16, shadow_transparent: bool) {
    for face in &solid.faces {
        if face.len() < 3 { continue; }
        let v0 = solid.vertices[face[0]];
        let f0 = [v0[0] as f32, v0[1] as f32, v0[2] as f32];
        for i in 1..face.len() - 1 {
            let v1 = solid.vertices[face[i]];
            let v2 = solid.vertices[face[i + 1]];
            let f1 = [v1[0] as f32, v1[1] as f32, v1[2] as f32];
            let f2 = [v2[0] as f32, v2[1] as f32, v2[2] as f32];
            let e1 = sub(f1, f0);
            let e2 = sub(f2, f0);
            let n = cross(e1, e2);
            let l = len(n);
            if l < 1e-9 { continue; }
            tris.push(RTri { v0: f0, v1: f1, v2: f2, n: mul(n, 1.0 / l), mat, shadow_transparent });
        }
    }
}

fn day_of_year(date: &str) -> f64 {
    let parts: Vec<&str> = date.split('-').collect();
    if parts.len() != 3 { return 172.0; }
    let y: i32 = parts[0].parse().unwrap_or(2026);
    let m: u32 = parts[1].parse().unwrap_or(6);
    let d: u32 = parts[2].parse().unwrap_or(21);
    let leap = (y % 4 == 0 && y % 100 != 0) || y % 400 == 0;
    let days = [31, if leap { 29 } else { 28 }, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    let mut n = d as i32;
    for i in 0..(m.saturating_sub(1) as usize).min(12) { n += days[i]; }
    n as f64
}

pub fn solar_position(date: &str, lat: f64, lon: f64, hour: f64, tz: f64) -> (f64, f64) {
    let n = day_of_year(date);
    let gamma = (2.0 * std::f64::consts::PI / 365.0) * (n - 1.0 + (hour - 12.0) / 24.0);
    let eqtime = 229.18 * (0.000075 + 0.001868 * gamma.cos() - 0.032077 * gamma.sin()
        - 0.014615 * (2.0 * gamma).cos() - 0.040849 * (2.0 * gamma).sin());
    let decl = 0.006918 - 0.399912 * gamma.cos() + 0.070257 * gamma.sin()
        - 0.006758 * (2.0 * gamma).cos() + 0.000907 * (2.0 * gamma).sin()
        - 0.002697 * (3.0 * gamma).cos() + 0.00148 * (3.0 * gamma).sin();
    let time_offset = eqtime + 4.0 * lon - 60.0 * tz;
    let tst = hour * 60.0 + time_offset;
    let ha = (tst / 4.0 - 180.0).to_radians();
    let lat_r = lat.to_radians();
    let cos_zen = (lat_r.sin() * decl.sin() + lat_r.cos() * decl.cos() * ha.cos()).clamp(-1.0, 1.0);
    let zenith = cos_zen.acos();
    let altitude = 90.0 - zenith.to_degrees();
    let mut azimuth = (ha.sin().atan2(ha.cos() * lat_r.sin() - decl.tan() * lat_r.cos())).to_degrees() + 180.0;
    azimuth = ((azimuth % 360.0) + 360.0) % 360.0;
    (altitude, azimuth)
}

pub fn sun_vector(altitude_deg: f64, azimuth_deg: f64) -> V3 {
    let alt = altitude_deg.to_radians();
    let az = azimuth_deg.to_radians();
    [(alt.cos() * az.sin()) as f32, (alt.cos() * az.cos()) as f32, alt.sin() as f32]
}

pub struct SceneOptions {
    pub interior: bool,
    pub door_open: f64,
    pub hour: f64,
    pub sun_intensity: f32,
    pub sky_intensity: f32,
    pub env: Option<Arc<EnvMap>>,
}

impl Default for SceneOptions {
    fn default() -> Self {
        SceneOptions { interior: false, door_open: 0.0, hour: 10.0, sun_intensity: 1.0, sky_intensity: 1.0, env: None }
    }
}

pub fn build_scene(design: &Design, opts: &SceneOptions) -> Scene {
    let mut mats: Vec<Material> = Vec::new();
    let mut names: Vec<String> = Vec::new();
    let get_mat = |name: &str, mats: &mut Vec<Material>, names: &mut Vec<String>| -> u16 {
        if let Some(i) = names.iter().position(|n| n == name) { return i as u16; }
        mats.push(material_for(name, design, opts.interior));
        names.push(name.to_string());
        (mats.len() - 1) as u16
    };
    let mut tris: Vec<RTri> = Vec::new();
    let mut bounds = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]);
    let mut focus = ([f32::INFINITY; 3], [f32::NEG_INFINITY; 3]);
    let is_focus = |kind: &str| matches!(kind, "wall" | "roof" | "floor" | "column" | "beam" | "stair" | "window" | "door");
    for el in &design.elements {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if let Some(layer) = design.layers.get(&el.layer) {
            if !layer.visible { continue; }
        }
        let mat_name = el.material.as_deref().unwrap_or(match el.kind.as_str() {
            "floor" => "concrete",
            "roof" => "tile",
            "road" => "asphalt",
            "column" | "beam" | "stair" => "concrete",
            "door" => "wood",
            "window" => "glass",
            "asset" => "wood",
            _ => "plaster",
        });
        let before = tris.len();
        if el.kind == "wall" {
            let m = get_mat(mat_name, &mut mats, &mut names);
            for s in wall_pieces(el) { push_solid(&mut tris, &s, m, false); }
            for (s, part) in wall_opening_parts(el, opts.door_open) {
                let pm = get_mat(part, &mut mats, &mut names);
                push_solid(&mut tris, &s, pm, part == "glass");
            }
        } else if el.kind == "window" {
            let frame_m = get_mat("wood", &mut mats, &mut names);
            let glass_m = get_mat("glass", &mut mats, &mut names);
            for s in &el.solids {
                let mut mn = [f32::INFINITY; 3];
                let mut mx = [f32::NEG_INFINITY; 3];
                for v in &s.vertices {
                    for i in 0..3 { mn[i] = mn[i].min(v[i] as f32); mx[i] = mx[i].max(v[i] as f32); }
                }
                let thin = (0..3).map(|i| mx[i] - mn[i]).fold(f32::INFINITY, f32::min) < 30.0;
                if thin { push_solid(&mut tris, s, glass_m, true); } else { push_solid(&mut tris, s, frame_m, false); }
            }
        } else {
            let m = get_mat(mat_name, &mut mats, &mut names);
            let transparent = mats[m as usize].transmission > 0.5;
            for s in &el.solids { push_solid(&mut tris, s, m, transparent); }
        }
        if is_focus(&el.kind) {
            for t in &tris[before..] {
                for p in [t.v0, t.v1, t.v2] {
                    for i in 0..3 {
                        focus.0[i] = focus.0[i].min(p[i]);
                        focus.1[i] = focus.1[i].max(p[i]);
                    }
                }
            }
        }
    }
    if !focus.0[0].is_finite() { focus = bounds; }
    for t in &tris {
        for p in [t.v0, t.v1, t.v2] {
            for i in 0..3 {
                bounds.0[i] = bounds.0[i].min(p[i]);
                bounds.1[i] = bounds.1[i].max(p[i]);
            }
        }
    }
    if !bounds.0[0].is_finite() {
        bounds = ([-5000.0, -5000.0, 0.0], [5000.0, 5000.0, 3000.0]);
    }
    let cx = (bounds.0[0] + bounds.1[0]) * 0.5;
    let cy = (bounds.0[1] + bounds.1[1]) * 0.5;
    let span = (bounds.1[0] - bounds.0[0]).max(bounds.1[1] - bounds.0[1]).max(4000.0);
    let ground_z = bounds.0[2] - 120.0;
    let gmat = get_mat("grass", &mut mats, &mut names);
    let g = span * 3.0 + 30000.0;
    let gv = [
        [cx - g, cy - g, ground_z], [cx + g, cy - g, ground_z], [cx + g, cy + g, ground_z], [cx - g, cy + g, ground_z],
    ];
    for (a, b, c) in [(0usize, 1usize, 2usize), (0, 2, 3)] {
        let v0 = gv[a]; let v1 = gv[b]; let v2 = gv[c];
        tris.push(RTri { v0, v1, v2, n: [0.0, 0.0, 1.0], mat: gmat, shadow_transparent: false });
    }
    let (mut date, mut lat, mut lon, mut tz) = ("2026-06-21".to_string(), -6.2f64, 106.8f64, 7.0f64);
    for el in &design.elements {
        if el.kind == "sunlight" {
            date = param_str(&el.params, "date", "2026-06-21").to_string();
            lat = param_f64(&el.params, "lat", -6.2);
            lon = param_f64(&el.params, "lon", 106.8);
            tz = param_f64(&el.params, "tz", 7.0);
        }
    }
    let (alt_raw, az) = solar_position(&date, lat, lon, opts.hour, tz);
    let alt = alt_raw.max(6.0);
    let sun_dir = norm(sun_vector(alt, az));
    let day_t = ((alt_raw - 4.0) / 40.0).clamp(0.0, 1.0) as f32;
    let sun_color = mul(mix([1.0, 0.55, 0.28], [1.0, 0.92, 0.80], day_t), (2.2 + 0.8 * day_t) * opts.sun_intensity);
    let sky_zenith = mul(mix([0.10, 0.14, 0.30], [0.07, 0.22, 0.55], day_t), opts.sky_intensity);
    let sky_horizon = mul(mix([0.95, 0.55, 0.30], [0.55, 0.70, 0.88], day_t), opts.sky_intensity);
    let ground = mul(mix([0.06, 0.08, 0.06], [0.10, 0.22, 0.10], day_t), opts.sky_intensity);
    let mut wall_top = 0.0f64;
    for el in &design.elements {
        if el.kind == "wall" {
            let h = param_f64(&el.params, "height", 2800.0) + param_f64(&el.params, "base", 0.0);
            if h > wall_top { wall_top = h; }
        }
    }
    if wall_top <= 0.0 { wall_top = 2700.0; }
    let mut fill_pos = [cx, cy, (wall_top - 900.0) as f32];
    let mut fill_radius = 600.0f32;
    if opts.interior {
        let mut best_area = -1.0f64;
        let mut best_poly: Vec<[f64; 2]> = Vec::new();
        for el in &design.elements {
            if el.kind != "floor" { continue; }
            if let Some(layer) = design.layers.get(&el.layer) { if !layer.visible { continue; } }
            let poly = selm_core::design::param_v2_list(&el.params, "polygon");
            if poly.len() < 3 { continue; }
            let area = selm_core::math::polygon_signed_area(&poly).abs();
            if area > best_area { best_area = area; best_poly = poly; }
        }
        if best_poly.len() >= 3 {
            let n = best_poly.len() as f64;
            let fx = best_poly.iter().map(|p| p[0]).sum::<f64>() / n;
            let fy = best_poly.iter().map(|p| p[1]).sum::<f64>() / n;
            let minx = best_poly.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
            let maxx = best_poly.iter().map(|p| p[0]).fold(f64::NEG_INFINITY, f64::max);
            let miny = best_poly.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
            let maxy = best_poly.iter().map(|p| p[1]).fold(f64::NEG_INFINITY, f64::max);
            fill_pos = [fx as f32, fy as f32, (wall_top - 900.0) as f32];
            fill_radius = (((maxx - minx).min(maxy - miny)) * 0.28).clamp(300.0, 1400.0) as f32;
        }
    }
    let fill_color = mul([1.0, 0.88, 0.72], 4.2 * opts.sky_intensity);
    let bvh = Bvh::build(&tris);
    Scene {
        tris,
        bvh,
        mats,
        sun_dir,
        sun_color,
        sky_zenith,
        sky_horizon,
        ground,
        bounds_min: bounds.0,
        bounds_max: bounds.1,
        focus_min: focus.0,
        focus_max: focus.1,
        interior: opts.interior,
        fill_pos,
        fill_color,
        fill_radius,
        env: opts.env.clone(),
    }
}

pub fn element_visible(design: &Design, el: &Element) -> bool {
    design.layers.get(&el.layer).map(|l| l.visible).unwrap_or(true)
}
