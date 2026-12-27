use selm_core::design::*;
use selm_core::solids::*;
use serde_json::{json, Value};
use crate::export::hex_to_rgb;

fn mix_hex(a: &str, b: &str, t: f64) -> String {
    let ca = hex_to_rgb(a);
    let cb = hex_to_rgb(b);
    let c: Vec<u8> = (0..3).map(|i| ((ca[i] as f64 * (1.0 - t) + cb[i] as f64 * t) * 255.0).round().clamp(0.0, 255.0) as u8).collect();
    format!("#{:02x}{:02x}{:02x}", c[0], c[1], c[2])
}

#[allow(dead_code)]
struct WallDef {
    wall_index: usize,
    x1: f64, y1: f64, x2: f64, y2: f64, l: f64, dx: f64, dy: f64,
    thickness: f64, height: f64, base: f64,
    ops: Vec<Value>,
}

#[allow(dead_code)]
struct Gap { x1: f64, y1: f64, x2: f64, y2: f64, dx: f64, dy: f64 }

fn subtract_gaps(gaps: &[Gap], x1: f64, y1: f64, dx: f64, dy: f64, t0: f64, t1: f64) -> Vec<(f64, f64)> {
    let mut intervals = vec![(t0, t1)];
    for g in gaps {
        let gx = g.x2 - g.x1;
        let gy = g.y2 - g.y1;
        let gl = gx.hypot(gy);
        if gl < 1e-6 { continue; }
        let parallel = ((gx * dx + gy * dy) / gl).abs() > 0.999;
        if !parallel { continue; }
        let nx = -dy;
        let ny = dx;
        let d1 = ((g.x1 - x1) * nx + (g.y1 - y1) * ny).abs();
        let d2 = ((g.x2 - x1) * nx + (g.y2 - y1) * ny).abs();
        if d1 > 120.0 || d2 > 120.0 { continue; }
        let g0 = (g.x1 - x1) * dx + (g.y1 - y1) * dy;
        let g1 = (g.x2 - x1) * dx + (g.y2 - y1) * dy;
        let a = g0.min(g1);
        let b = g0.max(g1);
        let mut next = Vec::new();
        for (s, e) in intervals {
            if b <= s + 1e-6 || a >= e - 1e-6 { next.push((s, e)); continue; }
            if a > s + 1e-6 { next.push((s, a)); }
            if b < e - 1e-6 { next.push((b, e)); }
        }
        intervals = next;
    }
    intervals
}

pub fn build_walkthrough_scene(design: &Design) -> Value {
    let mut walls: Vec<Value> = Vec::new();
    let mut colliders: Vec<Value> = Vec::new();
    let mut doors: Vec<Value> = Vec::new();
    let mut floors: Vec<Value> = Vec::new();
    let mut solids: Vec<Value> = Vec::new();
    let mut labels: Vec<Value> = Vec::new();
    let mut wall_defs: Vec<WallDef> = Vec::new();
    let mut door_gaps: Vec<Gap> = Vec::new();

    let push_solid = |solids: &mut Vec<Value>, kind: &str, color: &str, opacity: f64, s: &Solid| {
        solids.push(json!({ "kind": kind, "color": color, "opacity": opacity, "vertices": s.vertices, "faces": s.faces }));
    };

    for el in &design.elements {
        if el.kind != "wall" { continue; }
        let p = &el.params;
        let start = param_v2(p, "start");
        let end = param_v2(p, "end");
        let l = (end[0] - start[0]).hypot(end[1] - start[1]);
        if l < 1e-6 { continue; }
        let dx = (end[0] - start[0]) / l;
        let dy = (end[1] - start[1]) / l;
        let thickness = param_f64(p, "thickness", 150.0);
        let height = param_f64(p, "height", 2800.0);
        let base = param_f64(p, "base", 0.0);
        let mut ops: Vec<Value> = p.get("openings").and_then(|v| v.as_array()).cloned().unwrap_or_default();
        ops.sort_by(|a, b| param_f64(a, "offset", 0.0).partial_cmp(&param_f64(b, "offset", 0.0)).unwrap_or(std::cmp::Ordering::Equal));
        let wall_index = walls.len();
        walls.push(json!({ "x1": start[0], "y1": start[1], "x2": end[0], "y2": end[1], "thickness": thickness, "height": height, "base": base, "openings": ops }));
        for o in &ops {
            if param_str(o, "kind", "") == "door" && param_f64(o, "sill", 0.0) <= 0.0 {
                let o_start = param_f64(o, "offset", 0.0).clamp(0.0, l);
                let o_end = (param_f64(o, "offset", 0.0) + param_f64(o, "width", 0.0)).clamp(o_start, l);
                door_gaps.push(Gap {
                    x1: start[0] + dx * o_start, y1: start[1] + dy * o_start,
                    x2: start[0] + dx * o_end, y2: start[1] + dy * o_end, dx, dy,
                });
            }
        }
        wall_defs.push(WallDef { wall_index, x1: start[0], y1: start[1], x2: end[0], y2: end[1], l, dx, dy, thickness, height, base, ops });
    }

    for def in &wall_defs {
        let mut solid_intervals: Vec<(f64, f64)> = Vec::new();
        let mut cursor = 0.0;
        for o in &def.ops {
            let o_start = param_f64(o, "offset", 0.0).clamp(0.0, def.l);
            let o_end = (param_f64(o, "offset", 0.0) + param_f64(o, "width", 0.0)).clamp(o_start, def.l);
            if o_start > cursor + 1e-6 { solid_intervals.push((cursor, o_start)); }
            let sill = param_f64(o, "sill", 0.0).max(0.0);
            let oh = param_f64(o, "height", 2100.0).min((def.height - sill).max(0.0));
            let kind = param_str(o, "kind", "window");
            if kind == "door" && sill <= 0.0 {
                let hx = def.x1 + def.dx * o_start;
                let hy = def.y1 + def.dy * o_start;
                let lx = def.x1 + def.dx * o_end;
                let ly = def.y1 + def.dy * o_end;
                let cx = (hx + lx) / 2.0;
                let cy = (hy + ly) / 2.0;
                let exists = doors.iter().any(|d| {
                    let dx = param_f64(d, "cx", 0.0) - cx;
                    let dy = param_f64(d, "cy", 0.0) - cy;
                    dx.hypot(dy) < 60.0
                });
                if !exists {
                    doors.push(json!({
                        "wall": def.wall_index, "label": param_str(o, "label", "door"),
                        "x1": hx, "y1": hy, "x2": lx, "y2": ly, "cx": cx, "cy": cy,
                        "width": o_end - o_start, "height": if oh > 0.0 { oh } else { 2100.0 },
                        "dx": def.dx, "dy": def.dy,
                    }));
                }
            } else {
                solid_intervals.push((o_start, o_end));
                if kind == "window" {
                    let gx1 = def.x1 + def.dx * o_start;
                    let gy1 = def.y1 + def.dy * o_start;
                    let gx2 = def.x1 + def.dx * o_end;
                    let gy2 = def.y1 + def.dy * o_end;
                    let top = def.base + sill + oh;
                    let glass = Solid::new(
                        vec![[gx1, gy1, def.base + sill], [gx2, gy2, def.base + sill], [gx2, gy2, top], [gx1, gy1, top]],
                        vec![vec![0, 1, 2, 3]],
                    );
                    push_solid(&mut solids, "glass", "#8fc7e8", 0.32, &glass);
                }
            }
            cursor = cursor.max(o_end);
        }
        if cursor < def.l - 1e-6 { solid_intervals.push((cursor, def.l)); }
        for (s, e) in solid_intervals {
            for (a, b) in subtract_gaps(&door_gaps, def.x1, def.y1, def.dx, def.dy, s, e) {
                if b - a < 1.0 { continue; }
                colliders.push(json!({
                    "x1": def.x1 + def.dx * a, "y1": def.y1 + def.dy * a,
                    "x2": def.x1 + def.dx * b, "y2": def.y1 + def.dy * b, "thickness": def.thickness,
                }));
            }
        }
        let mat = design.resolve_material(&el_material(design, def.wall_index));
        let wall_color = mix_hex(&mat.color, "#ece5d8", 0.62);
        if let Some(el) = design.elements.iter().filter(|e| e.kind == "wall").nth(def.wall_index) {
            for s in &el.solids { push_solid(&mut solids, "wall", &wall_color, 1.0, s); }
        }
    }

    for el in &design.elements {
        if el.kind == "wall" { continue; }
        let mat = design.resolve_material(&el.material);
        match el.kind.as_str() {
            "floor" => {
                let floor_color = mix_hex(&mat.color, "#d6cfc2", 0.4);
                let poly: Vec<[f64; 2]> = el.params.get("polygon").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| {
                    let a = q.as_array()?;
                    Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
                }).collect()).unwrap_or_default();
                floors.push(json!({ "polygon": poly, "z": param_f64(&el.params, "z", 0.0), "color": floor_color, "name": if el.name.is_empty() { "Floor" } else { &el.name } }));
                for s in &el.solids { push_solid(&mut solids, "floor", &floor_color, 1.0, s); }
            }
            "label" => {
                let p = &el.params;
                let text = param_str(p, "text", "");
                let room = p.get("room").and_then(|v| v.as_str()).unwrap_or(text);
                labels.push(json!({ "text": text, "x": param_f64(p, "x", 0.0), "y": param_f64(p, "y", 0.0), "z": param_f64(p, "z", 0.0), "room": room }));
            }
            "roof" => { for s in &el.solids { push_solid(&mut solids, "roof", "#d9d2c5", 1.0, s); } }
            "road" => { for s in &el.solids { push_solid(&mut solids, "road", &mat.color, 1.0, s); } }
            "asset" | "column" | "beam" | "stair" | "door" | "window" => {
                for s in &el.solids { push_solid(&mut solids, &el.kind, &mat.color, mat.opacity.unwrap_or(1.0), s); }
                if el.kind == "asset" || el.kind == "column" {
                    let b = solids_bounds(&el.solids);
                    if b.min[0].is_finite() {
                        let w = b.max[0] - b.min[0];
                        let d = b.max[1] - b.min[1];
                        if w > 120.0 && d > 120.0 {
                            colliders.push(json!({ "aabb": true, "x1": b.min[0], "y1": b.min[1], "x2": b.max[0], "y2": b.max[1] }));
                        }
                    }
                }
            }
            _ => {}
        }
    }

    let rooms: Vec<Value> = labels.iter().map(|l| json!({
        "name": l["room"].as_str().unwrap_or(l["text"].as_str().unwrap_or("")),
        "x": l["x"], "y": l["y"],
    })).collect();

    let all_solids: Vec<Solid> = design.elements.iter().flat_map(|e| e.solids.clone()).collect();
    let b = solids_bounds(&all_solids);
    let (mut min_x, mut min_y, mut max_x, mut max_y) = if b.min[0].is_finite() {
        (b.min[0], b.min[1], b.max[0], b.max[1])
    } else { (0.0, 0.0, 10000.0, 8000.0) };
    for f in &floors {
        if let Some(poly) = f["polygon"].as_array() {
            for q in poly {
                if let Some(a) = q.as_array() {
                    let x = a.first().and_then(|v| v.as_f64()).unwrap_or(0.0);
                    let y = a.get(1).and_then(|v| v.as_f64()).unwrap_or(0.0);
                    min_x = min_x.min(x); min_y = min_y.min(y); max_x = max_x.max(x); max_y = max_y.max(y);
                }
            }
        }
    }
    json!({
        "name": if design.name.is_empty() { "SELM Walkthrough" } else { &design.name },
        "units": "mm",
        "bounds": { "minX": min_x, "minY": min_y, "maxX": max_x, "maxY": max_y },
        "walls": walls, "colliders": colliders, "doors": doors, "floors": floors,
        "solids": solids, "labels": labels, "rooms": rooms,
    })
}

fn el_material(design: &Design, wall_index: usize) -> Option<String> {
    design.elements.iter().filter(|e| e.kind == "wall").nth(wall_index).and_then(|e| e.material.clone())
}

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

pub fn walkthrough_html(design: &Design, title: Option<&str>) -> String {
    let scene = build_walkthrough_scene(design);
    let data = serde_json::to_string(&scene).unwrap_or_else(|_| "{}".into()).replace('<', "\\u003c");
    let title = esc(title.unwrap_or(if design.name.is_empty() { "SELM Walkthrough" } else { &design.name }));
    let tpl = include_str!("walkthrough_template.html");
    tpl.replace("{{TITLE}}", &title).replace("{{DATA}}", &data)
}
