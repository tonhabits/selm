use serde_json::{json, Value};
use std::collections::BTreeMap;
use crate::design::*;
use crate::math::*;
use crate::solids::*;

fn finite_all(v: &Value, path: &str, errors: &mut Vec<String>) {
    match v {
        Value::Number(n) => {
            if let Some(f) = n.as_f64() {
                if !f.is_finite() { errors.push(format!("Non-finite number at {}", path)); }
            }
        }
        Value::Array(a) => for (i, x) in a.iter().enumerate() { finite_all(x, &format!("{}[{}]", path, i), errors); },
        Value::Object(o) => for (k, x) in o { finite_all(x, &format!("{}.{}", path, k), errors); },
        _ => {}
    }
}

fn rect_of_floor(el: &Element) -> Option<(f64, f64, f64, f64, String)> {
    if let Some(r) = el.params.get("room") {
        return Some((
            param_f64(r, "x", 0.0), param_f64(r, "y", 0.0), param_f64(r, "w", 0.0), param_f64(r, "h", 0.0),
            param_str(r, "name", "").to_string(),
        ));
    }
    let poly = el.params.get("polygon")?.as_array()?;
    if poly.len() != 4 { return None; }
    let pts: Vec<V2> = poly.iter().filter_map(|q| {
        let a = q.as_array()?;
        Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
    }).collect();
    if pts.len() != 4 { return None; }
    let min_x = pts.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
    let max_x = pts.iter().map(|p| p[0]).fold(f64::NEG_INFINITY, f64::max);
    let min_y = pts.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
    let max_y = pts.iter().map(|p| p[1]).fold(f64::NEG_INFINITY, f64::max);
    Some((min_x, min_y, max_x - min_x, max_y - min_y, el.name.clone()))
}

#[derive(Clone, Debug)]
pub struct VerifyReport {
    pub ok: bool,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub metrics: Value,
}

pub fn verify_design(design: &Design) -> VerifyReport {
    let mut errors = Vec::new();
    let mut warnings = Vec::new();
    if design.elements.is_empty() { warnings.push("Design is empty".into()); }
    let mut counts: BTreeMap<String, u64> = BTreeMap::new();
    let mut floor_area = 0.0;
    let mut wall_length = 0.0;
    let mut concrete_volume = 0.0;
    let mut floors: Vec<(f64, f64, f64, f64, String)> = Vec::new();
    let defaults = default_materials();
    for el in &design.elements {
        *counts.entry(el.kind.clone()).or_insert(0) += 1;
        finite_all(&el.params, &format!("{}:{}", el.kind, el.name), &mut errors);
        if let Some(m) = &el.material {
            if !design.materials.contains_key(m) && !defaults.contains_key(m) {
                warnings.push(format!("Unknown material \"{}\" on {}", m, el.name));
            }
        }
        match el.kind.as_str() {
            "wall" => {
                let p = &el.params;
                let start = param_v2(p, "start");
                let end = param_v2(p, "end");
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
                if !(l > 0.0) { errors.push(format!("Wall \"{}\" has zero length", el.name)); }
                let thickness = param_f64(p, "thickness", 0.0);
                let height = param_f64(p, "height", 0.0);
                if !(thickness > 0.0) { errors.push(format!("Wall \"{}\" thickness must be > 0", el.name)); }
                if !(height > 0.0) { errors.push(format!("Wall \"{}\" height must be > 0", el.name)); }
                wall_length += l;
                if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                    let mut sorted: Vec<&Value> = ops.iter().collect();
                    sorted.sort_by(|a, b| param_f64(a, "offset", 0.0).partial_cmp(&param_f64(b, "offset", 0.0)).unwrap_or(std::cmp::Ordering::Equal));
                    let mut prev_end = -1.0;
                    for o in sorted {
                        let w = param_f64(o, "width", 0.0);
                        let off = param_f64(o, "offset", 0.0);
                        let sill = param_f64(o, "sill", 0.0);
                        let oh = param_f64(o, "height", 0.0);
                        if !(w > 0.0) { errors.push(format!("Wall \"{}\" has opening with width <= 0", el.name)); }
                        if off < -0.01 { errors.push(format!("Wall \"{}\" opening offset < 0", el.name)); }
                        if off + w > l + 0.01 { errors.push(format!("Wall \"{}\" opening exceeds wall length", el.name)); }
                        if sill < 0.0 { errors.push(format!("Wall \"{}\" opening sill < 0", el.name)); }
                        if sill + oh > height + 0.01 { errors.push(format!("Wall \"{}\" opening exceeds wall height", el.name)); }
                        if off < prev_end - 0.01 { warnings.push(format!("Wall \"{}\" has overlapping openings", el.name)); }
                        prev_end = prev_end.max(off + w);
                    }
                }
                if el.solids.is_empty() { warnings.push(format!("Wall \"{}\" has no solids (fully open?)", el.name)); }
            }
            "floor" => {
                if let Some((x, y, w, h, name)) = rect_of_floor(el) {
                    if !(w > 0.0 && h > 0.0) { errors.push(format!("Floor \"{}\" has non-positive size", el.name)); }
                    floor_area += w * h;
                    floors.push((x, y, w, h, name));
                } else if let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) {
                    let pts: Vec<V2> = poly.iter().filter_map(|q| {
                        let a = q.as_array()?;
                        Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
                    }).collect();
                    let a = polygon_area(&pts);
                    if !(a > 0.0) { errors.push(format!("Floor \"{}\" has zero area", el.name)); }
                    floor_area += a;
                }
            }
            "roof" => {
                let p = &el.params;
                if !(param_f64(p, "w", 0.0) > 0.0 && param_f64(p, "d", 0.0) > 0.0) { errors.push(format!("Roof \"{}\" has non-positive size", el.name)); }
                let pitch = param_f64(p, "pitch", 0.0);
                if !(0.0..=75.0).contains(&pitch) { errors.push(format!("Roof \"{}\" pitch out of range 0..75", el.name)); }
            }
            "road" => {
                let p = &el.params;
                let cl = p.get("centerline").and_then(|v| v.as_array()).map(|a| a.len()).unwrap_or(0);
                if cl < 2 { errors.push(format!("Road \"{}\" needs >= 2 centerline points", el.name)); }
                if !(param_f64(p, "width", 0.0) > 0.0) { errors.push(format!("Road \"{}\" width must be > 0", el.name)); }
            }
            "stair" => {
                let p = &el.params;
                if param_f64(p, "steps", 0.0) < 1.0 { errors.push(format!("Stair \"{}\" steps must be >= 1", el.name)); }
                if !(param_f64(p, "run", 0.0) > 0.0 && param_f64(p, "rise", 0.0) > 0.0) { errors.push(format!("Stair \"{}\" run/rise must be > 0", el.name)); }
            }
            "column" => {
                let p = &el.params;
                if !(param_f64(p, "w", 0.0) > 0.0 && param_f64(p, "d", 0.0) > 0.0 && param_f64(p, "height", 0.0) > 0.0) { errors.push(format!("Column \"{}\" has non-positive size", el.name)); }
            }
            "beam" => {
                let p = &el.params;
                if !(param_f64(p, "width", 0.0) > 0.0 && param_f64(p, "depth", 0.0) > 0.0) { errors.push(format!("Beam \"{}\" has non-positive size", el.name)); }
            }
            _ => {}
        }
        if el.material.as_deref() == Some("concrete") {
            for s in &el.solids { concrete_volume += solid_volume(s); }
        }
    }
    for i in 0..floors.len() {
        for j in i + 1..floors.len() {
            let a = &floors[i]; let b = &floors[j];
            let ox = (a.0 + a.2).min(b.0 + b.2) - a.0.max(b.0);
            let oy = (a.1 + a.3).min(b.1 + b.3) - a.1.max(b.1);
            let overlap = ox.max(0.0) * oy.max(0.0);
            let min_area = (a.2 * a.3).min(b.2 * b.3);
            if overlap > min_area * 0.02 {
                warnings.push(format!("Rooms \"{}\" and \"{}\" overlap by {} m²", a.4, b.4, round(overlap / 1e6, 2)));
            }
        }
    }
    let solids: Vec<Solid> = design.elements.iter().flat_map(|e| e.solids.clone()).collect();
    let bounds = solids_bounds(&solids);
    let triangles: usize = solids.iter().map(|s| s.faces.iter().map(|f| f.len().saturating_sub(2)).sum::<usize>()).sum();
    let metrics = json!({
        "elements": design.elements.len(),
        "counts": counts,
        "solids": solids.len(),
        "triangles": triangles,
        "floorAreaM2": round(floor_area / 1e6, 2),
        "wallLengthM": round(wall_length / 1000.0, 2),
        "concreteVolumeM3": round(concrete_volume / 1e9, 3),
        "bounds": {
            "min": bounds.min.iter().map(|v| v.round()).collect::<Vec<_>>(),
            "max": bounds.max.iter().map(|v| v.round()).collect::<Vec<_>>(),
            "w": bounds.w.round(), "d": bounds.d.round(), "h": bounds.h.round(),
        },
    });
    VerifyReport { ok: errors.is_empty(), errors, warnings, metrics }
}
