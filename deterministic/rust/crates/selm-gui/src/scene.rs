use egui::Color32;
use selm_core::design::{param_f64, param_str, param_v2, Design, Element};
use selm_core::solids::Solid;
use selm_core::math::{dist2, point_in_polygon};
use selm_core::solids::oriented_box;
use std::collections::{HashMap, VecDeque};
use crate::theme;

#[derive(Clone, Copy)]
#[allow(dead_code)]
pub struct Tri {
    pub a: [f64; 3],
    pub b: [f64; 3],
    pub c: [f64; 3],
    pub color: Color32,
    pub element: usize,
    pub glass: bool,
}

#[derive(Clone, Debug)]
#[allow(dead_code)]
pub struct DoorInfo {
    pub wall: usize,
    pub offset: f64,
    pub width: f64,
    pub height: f64,
    pub start: [f64; 2],
    pub dir: [f64; 2],
    pub thickness: f64,
    pub base: f64,
}

#[allow(dead_code)]
impl DoorInfo {
    pub fn midpoint(&self) -> [f64; 2] {
        let c = self.offset + self.width / 2.0;
        [self.start[0] + self.dir[0] * c, self.start[1] + self.dir[1] * c]
    }
    pub fn hinge(&self) -> [f64; 2] {
        [self.start[0] + self.dir[0] * self.offset, self.start[1] + self.dir[1] * self.offset]
    }
}

#[derive(Clone, Debug)]
#[allow(dead_code)]
pub struct RoomInfo {
    pub name: String,
    pub center: [f64; 2],
    pub polygon: Vec<[f64; 2]>,
    pub element: usize,
}

pub fn element_color(design: &Design, el: &Element) -> Color32 {
    if let Some(mat) = &el.material {
        if let Some(m) = design.materials.get(mat) {
            return theme::hex_color(&m.color);
        }
        return theme::material_color(mat);
    }
    if let Some(layer) = design.layers.get(&el.layer) {
        return theme::hex_color(&layer.color);
    }
    match el.kind.as_str() {
        "wall" => theme::material_color("brick"),
        "floor" => theme::material_color("concrete"),
        "roof" => theme::material_color("tile"),
        "road" => theme::material_color("asphalt"),
        "stair" => theme::material_color("concrete"),
        "column" | "beam" => theme::material_color("concrete"),
        "asset" => theme::material_color("wood"),
        _ => theme::layer_default_color(&el.layer),
    }
}

pub fn is_glass(design: &Design, el: &Element) -> bool {
    if let Some(mat) = &el.material {
        if mat == "glass" { return true; }
        if let Some(m) = design.materials.get(mat) {
            if let Some(op) = m.opacity { if op < 0.6 { return true; } }
        }
    }
    false
}

pub fn element_bounds_2d(el: &Element) -> Option<([f64; 2], [f64; 2])> {
    let mut min = [f64::INFINITY; 2];
    let mut max = [f64::NEG_INFINITY; 2];
    let mut any = false;
    for s in &el.solids {
        for v in &s.vertices {
            min[0] = min[0].min(v[0]); min[1] = min[1].min(v[1]);
            max[0] = max[0].max(v[0]); max[1] = max[1].max(v[1]);
            any = true;
        }
    }
    if !any {
        if let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) {
            for q in poly {
                if let Some(a) = q.as_array() {
                    if let (Some(x), Some(y)) = (a.first().and_then(|v| v.as_f64()), a.get(1).and_then(|v| v.as_f64())) {
                        min[0] = min[0].min(x); min[1] = min[1].min(y);
                        max[0] = max[0].max(x); max[1] = max[1].max(y);
                        any = true;
                    }
                }
            }
        }
    }
    if !any {
        let x = param_f64(&el.params, "x", f64::NAN);
        let y = param_f64(&el.params, "y", f64::NAN);
        if x.is_finite() && y.is_finite() {
            let w = param_f64(&el.params, "w", 0.0);
            let d = param_f64(&el.params, "d", 0.0);
            min = [x, y]; max = [x + w, y + d]; any = true;
        }
    }
    if any { Some((min, max)) } else { None }
}

pub fn bounds_2d(design: &Design) -> ([f64; 2], [f64; 2]) {
    let mut min = [f64::INFINITY; 2];
    let mut max = [f64::NEG_INFINITY; 2];
    let mut any = false;
    for el in &design.elements {
        if let Some((a, b)) = element_bounds_2d(el) {
            min[0] = min[0].min(a[0]); min[1] = min[1].min(a[1]);
            max[0] = max[0].max(b[0]); max[1] = max[1].max(b[1]);
            any = true;
        }
    }
    if !any { ([-1000.0, -1000.0], [1000.0, 1000.0]) } else { (min, max) }
}

pub fn bounds_3d(design: &Design) -> ([f64; 3], [f64; 3]) {
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    let mut any = false;
    for el in &design.elements {
        for s in &el.solids {
            for v in &s.vertices {
                for i in 0..3 { min[i] = min[i].min(v[i]); max[i] = max[i].max(v[i]); }
                any = true;
            }
        }
    }
    if !any { ([-1000.0, -1000.0, 0.0], [1000.0, 1000.0, 3000.0]) } else { (min, max) }
}

pub fn push_solid(tris: &mut Vec<Tri>, s: &Solid, color: Color32, element: usize, glass: bool) {
    for f in &s.faces {
        if f.len() < 3 { continue; }
        let a = s.vertices[f[0]];
        for i in 1..f.len() - 1 {
            tris.push(Tri { a, b: s.vertices[f[i]], c: s.vertices[f[i + 1]], color, element, glass });
        }
    }
}

pub fn wall_pieces(el: &Element) -> Vec<Solid> {
    let p = &el.params;
    let start = param_v2(p, "start");
    let end = param_v2(p, "end");
    let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
    if l <= 1.0 { return Vec::new(); }
    let dx = (end[0] - start[0]) / l;
    let dy = (end[1] - start[1]) / l;
    let t = param_f64(p, "thickness", 150.0);
    let h = param_f64(p, "height", 2800.0);
    let base = param_f64(p, "base", 0.0);
    let mut ops: Vec<(f64, f64, String, f64)> = Vec::new();
    if let Some(arr) = p.get("openings").and_then(|v| v.as_array()) {
        for o in arr {
            let off = param_f64(o, "offset", 0.0).clamp(0.0, l);
            let w = param_f64(o, "width", 0.0).clamp(0.0, l - off);
            let kind = param_str(o, "kind", "window").to_string();
            let sill = param_f64(o, "sill", if kind == "door" { 0.0 } else { 900.0 });
            ops.push((off, w, kind, sill));
        }
    }
    ops.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    let mut pieces: Vec<Solid> = Vec::new();
    let mut cursor = 0.0f64;
    let seg = |a: f64, b: f64| -> ([f64; 2], [f64; 2]) {
        ([start[0] + dx * a, start[1] + dy * a], [start[0] + dx * b, start[1] + dy * b])
    };
    for (off, w, kind, sill) in &ops {
        if *off > cursor + 0.5 {
            let (a, b) = seg(cursor, *off);
            pieces.push(oriented_box(a[0], a[1], b[0], b[1], base, t, h));
        }
        let (a, b) = seg(*off, *off + *w);
        let oh = param_f64(&el.params, "height", 2800.0);
        let opening_h = if *kind == "door" { 2100.0f64.min(h) } else { 1500.0f64.min(h - sill) };
        if *kind == "door" {
            if opening_h < h - 1.0 {
                pieces.push(oriented_box(a[0], a[1], b[0], b[1], base + opening_h, t, h - opening_h));
            }
        } else {
            if *sill > 1.0 {
                pieces.push(oriented_box(a[0], a[1], b[0], b[1], base, t, sill.min(h)));
            }
            let top = (sill + opening_h).min(h);
            if top < h - 1.0 {
                pieces.push(oriented_box(a[0], a[1], b[0], b[1], base + top, t, h - top));
            }
        }
        let _ = oh;
        cursor = (*off + *w).max(cursor);
    }
    if cursor < l - 0.5 {
        let (a, b) = seg(cursor, l);
        pieces.push(oriented_box(a[0], a[1], b[0], b[1], base, t, h));
    }
    pieces
}

pub fn door_infos(design: &Design) -> Vec<DoorInfo> {
    let mut out = Vec::new();
    for (wi, el) in design.elements.iter().enumerate() {
        if el.kind != "wall" { continue; }
        let p = &el.params;
        let start = param_v2(p, "start");
        let end = param_v2(p, "end");
        let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
        if l <= 1.0 { continue; }
        let dir = [(end[0] - start[0]) / l, (end[1] - start[1]) / l];
        let thickness = param_f64(p, "thickness", 150.0);
        let base = param_f64(p, "base", 0.0);
        if let Some(arr) = p.get("openings").and_then(|v| v.as_array()) {
            for o in arr {
                if param_str(o, "kind", "window") != "door" { continue; }
                out.push(DoorInfo {
                    wall: wi,
                    offset: param_f64(o, "offset", 0.0),
                    width: param_f64(o, "width", 900.0),
                    height: param_f64(o, "height", 2100.0),
                    start, dir, thickness, base,
                });
            }
        }
    }
    out
}

pub fn rooms(design: &Design) -> Vec<RoomInfo> {
    let mut out = Vec::new();
    for (i, el) in design.elements.iter().enumerate() {
        if el.kind != "floor" { continue; }
        let mut poly: Vec<[f64; 2]> = Vec::new();
        if let Some(arr) = el.params.get("polygon").and_then(|v| v.as_array()) {
            for q in arr {
                if let Some(a) = q.as_array() {
                    if let (Some(x), Some(y)) = (a.first().and_then(|v| v.as_f64()), a.get(1).and_then(|v| v.as_f64())) {
                        poly.push([x, y]);
                    }
                }
            }
        }
        if poly.len() < 3 {
            if let Some(r) = el.params.get("room") {
                let x = param_f64(r, "x", 0.0); let y = param_f64(r, "y", 0.0);
                let w = param_f64(r, "w", 0.0); let h = param_f64(r, "h", 0.0);
                poly = vec![[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
            }
        }
        if poly.len() < 3 { continue; }
        let cx = poly.iter().map(|p| p[0]).sum::<f64>() / poly.len() as f64;
        let cy = poly.iter().map(|p| p[1]).sum::<f64>() / poly.len() as f64;
        let name = el.name.trim_start_matches("Floor ").trim().to_string();
        out.push(RoomInfo { name, center: [cx, cy], polygon: poly, element: i });
    }
    out
}

pub fn mix_color(a: Color32, b: Color32, t: f32) -> Color32 {
    let m = |x: u8, y: u8| -> u8 { (x as f32 * (1.0 - t) + y as f32 * t).round().clamp(0.0, 255.0) as u8 };
    Color32::from_rgb(m(a.r(), b.r()), m(a.g(), b.g()), m(a.b(), b.b()))
}

pub fn build_scene(design: &Design, visible: &dyn Fn(&str) -> bool, doors_open: &[f64], interior: bool) -> Vec<Tri> {
    let mut tris: Vec<Tri> = Vec::new();
    let mut door_idx = 0usize;
    for (ei, el) in design.elements.iter().enumerate() {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if !visible(&el.layer) { continue; }
        let mut color = element_color(design, el);
        if interior {
            if el.kind == "wall" { color = mix_color(color, Color32::from_rgb(236, 229, 216), 0.62); }
            else if el.kind == "floor" { color = mix_color(color, Color32::from_rgb(214, 207, 194), 0.4); }
            else if el.kind == "roof" { color = mix_color(color, Color32::from_rgb(236, 229, 216), 0.55); }
        }
        let glass = is_glass(design, el);
        if el.kind == "wall" {
            for s in wall_pieces(el) {
                push_solid(&mut tris, &s, color, ei, glass);
            }
            let p = &el.params;
            let start = param_v2(p, "start");
            let end = param_v2(p, "end");
            let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
            if l > 1.0 {
                let dir = [(end[0] - start[0]) / l, (end[1] - start[1]) / l];
                let t = param_f64(p, "thickness", 150.0);
                let base = param_f64(p, "base", 0.0);
                if let Some(arr) = p.get("openings").and_then(|v| v.as_array()) {
                    for o in arr {
                        let kind = param_str(o, "kind", "window");
                        let off = param_f64(o, "offset", 0.0);
                        let w = param_f64(o, "width", 900.0);
                        let h = param_f64(o, "height", 2100.0);
                        let sill = param_f64(o, "sill", if kind == "door" { 0.0 } else { 900.0 });
                        if kind == "door" {
                            let open = doors_open.get(door_idx).copied().unwrap_or(0.0).clamp(0.0, 1.0);
                            door_idx += 1;
                            let hinge = [start[0] + dir[0] * off, start[1] + dir[1] * off];
                            let ang = open * std::f64::consts::FRAC_PI_2 * 0.95;
                            let (s, c) = ang.sin_cos();
                            let rx = dir[0] * c - dir[1] * s;
                            let ry = dir[0] * s + dir[1] * c;
                            let tip = [hinge[0] + rx * w, hinge[1] + ry * w];
                            let leaf = oriented_box(hinge[0], hinge[1], tip[0], tip[1], base + 20.0, 42.0, h - 20.0);
                            push_solid(&mut tris, &leaf, theme::material_color("wood"), ei, false);
                        } else {
                            let a = [start[0] + dir[0] * off, start[1] + dir[1] * off];
                            let b = [start[0] + dir[0] * (off + w), start[1] + dir[1] * (off + w)];
                            let pane = oriented_box(a[0], a[1], b[0], b[1], base + sill, 24.0, h);
                            push_solid(&mut tris, &pane, theme::material_color("glass"), ei, true);
                            let frame_t = t + 20.0;
                            let f1 = oriented_box(a[0], a[1], b[0], b[1], base + sill, frame_t, 50.0);
                            push_solid(&mut tris, &f1, theme::material_color("wood"), ei, false);
                            let f2 = oriented_box(a[0], a[1], b[0], b[1], base + sill + h - 50.0, frame_t, 50.0);
                            push_solid(&mut tris, &f2, theme::material_color("wood"), ei, false);
                        }
                    }
                }
            }
        } else {
            for s in &el.solids {
                push_solid(&mut tris, s, color, ei, glass);
            }
        }
    }
    tris
}

pub fn room_at(rooms: &[RoomInfo], p: [f64; 2]) -> Option<usize> {
    rooms.iter().position(|r| point_in_polygon(p, &r.polygon))
}

pub fn tour_route(design: &Design) -> Vec<[f64; 2]> {
    let rooms = rooms(design);
    if rooms.is_empty() {
        let (min, max) = bounds_2d(design);
        return vec![[(min[0] + max[0]) / 2.0, (min[1] + max[1]) / 2.0]];
    }
    let doors = door_infos(design);
    let mut adj: HashMap<usize, Vec<(usize, [f64; 2])>> = HashMap::new();
    for d in &doors {
        let mid = d.midpoint();
        let n = [-d.dir[1], d.dir[0]];
        let p1 = [mid[0] + n[0] * 450.0, mid[1] + n[1] * 450.0];
        let p2 = [mid[0] - n[0] * 450.0, mid[1] - n[1] * 450.0];
        if let (Some(a), Some(b)) = (room_at(&rooms, p1), room_at(&rooms, p2)) {
            if a != b {
                adj.entry(a).or_default().push((b, mid));
                adj.entry(b).or_default().push((a, mid));
            }
        }
    }
    let area = |r: &RoomInfo| -> f64 {
        let mut a = 0.0;
        for i in 0..r.polygon.len() {
            let p = r.polygon[i];
            let q = r.polygon[(i + 1) % r.polygon.len()];
            a += p[0] * q[1] - q[0] * p[1];
        }
        a.abs() / 2.0
    };
    let mut order: Vec<usize> = (0..rooms.len()).collect();
    order.sort_by(|&a, &b| {
        rooms[a].center[1].partial_cmp(&rooms[b].center[1]).unwrap_or(std::cmp::Ordering::Equal)
            .then(rooms[a].center[0].partial_cmp(&rooms[b].center[0]).unwrap_or(std::cmp::Ordering::Equal))
    });
    if let Some((best_i, _)) = order.iter().enumerate().max_by(|(_, &a), (_, &b)| area(&rooms[a]).partial_cmp(&area(&rooms[b])).unwrap_or(std::cmp::Ordering::Equal)) {
        let first = order.remove(best_i);
        order.insert(0, first);
    }
    let mut route: Vec<[f64; 2]> = vec![rooms[order[0]].center];
    for w in order.windows(2) {
        let from = w[0];
        let to = w[1];
        let mut prev: HashMap<usize, (usize, [f64; 2])> = HashMap::new();
        let mut seen: HashMap<usize, bool> = HashMap::new();
        let mut q: VecDeque<usize> = VecDeque::new();
        q.push_back(from);
        seen.insert(from, true);
        let mut found = false;
        while let Some(cur) = q.pop_front() {
            if cur == to { found = true; break; }
            if let Some(edges) = adj.get(&cur) {
                for (nxt, mid) in edges {
                    if !seen.contains_key(nxt) {
                        seen.insert(*nxt, true);
                        prev.insert(*nxt, (cur, *mid));
                        q.push_back(*nxt);
                    }
                }
            }
        }
        if found {
            let mut chain: Vec<(usize, [f64; 2])> = Vec::new();
            let mut cur = to;
            while cur != from {
                if let Some((p, mid)) = prev.get(&cur) {
                    chain.push((*p, *mid));
                    cur = *p;
                } else { break; }
            }
            chain.reverse();
            for (node, mid) in chain {
                route.push(mid);
                if node != to { route.push(rooms[node].center); }
            }
            route.push(rooms[to].center);
        } else {
            route.push(rooms[to].center);
        }
    }
    route
}
