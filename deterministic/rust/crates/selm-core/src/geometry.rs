use serde_json::{json, Value};
use crate::design::*;
use crate::math::*;
use crate::solids::*;

#[derive(Clone, Debug)]
pub struct OpeningSpec {
    pub kind: String,
    pub offset: f64,
    pub width: f64,
    pub height: f64,
    pub sill: f64,
    pub label: String,
}

#[derive(Clone, Debug)]
pub struct Room {
    pub name: String,
    pub x: f64,
    pub y: f64,
    pub w: f64,
    pub h: f64,
}

#[derive(Clone, Debug)]
pub struct OpeningPoint {
    pub kind: String,
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
    pub sill: f64,
    pub angle: f64,
    pub label: Option<String>,
}

pub fn make_wall(start: V2, end: V2, thickness: f64, height: f64, base: f64, openings: Vec<OpeningSpec>, material: &str, layer: &str, name: Option<String>) -> Element {
    let [x1, y1] = start;
    let [x2, y2] = end;
    let l = dist2(start, end);
    let dir = norm2(sub2(end, start));
    let at = |t: f64| -> V2 { [x1 + dir[0] * t, y1 + dir[1] * t] };
    let mut ops: Vec<OpeningSpec> = openings.into_iter().map(|mut o| {
        o.width = o.width.min(l);
        o.offset = clamp(o.offset, 0.0, (l - o.width.min(l)).max(0.0));
        o
    }).collect();
    ops.sort_by(|a, b| a.offset.partial_cmp(&b.offset).unwrap_or(std::cmp::Ordering::Equal));
    let mut solids = Vec::new();
    let mut cursor = 0.0;
    for o in &ops {
        let o_start = o.offset;
        let o_end = o.offset + o.width;
        if o_start > cursor + 1e-6 {
            let a = at(cursor); let b = at(o_start);
            solids.push(oriented_box(a[0], a[1], b[0], b[1], base, thickness, height));
        }
        let sill = o.sill.max(0.0);
        let oh = o.height.min((height - sill).max(0.0));
        if sill > 0.0 {
            let a = at(o_start); let b = at(o_end);
            solids.push(oriented_box(a[0], a[1], b[0], b[1], base, thickness, sill));
        }
        if sill + oh < height {
            let a = at(o_start); let b = at(o_end);
            solids.push(oriented_box(a[0], a[1], b[0], b[1], base + sill + oh, thickness, height - sill - oh));
        }
        cursor = cursor.max(o_end);
    }
    if cursor < l - 1e-6 {
        let a = at(cursor); let b = at(l);
        solids.push(oriented_box(a[0], a[1], b[0], b[1], base, thickness, height));
    }
    let nm = name.unwrap_or_else(|| format!("Wall {},{} → {},{}", x1.round(), y1.round(), x2.round(), y2.round()));
    let ops_json: Vec<Value> = ops.iter().map(|o| json!({
        "kind": o.kind, "offset": o.offset, "width": o.width, "height": o.height, "sill": o.sill, "label": o.label
    })).collect();
    Element {
        id: String::new(),
        kind: "wall".into(),
        name: nm,
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({
            "start": [x1, y1], "end": [x2, y2], "thickness": thickness, "height": height, "base": base,
            "openings": ops_json, "length": l
        }),
        solids,
    }
}

pub fn make_floor(polygon: Vec<V2>, thickness: f64, z: f64, material: &str, layer: &str, name: &str) -> Element {
    let solid = prism(&polygon, z - thickness, z);
    Element {
        id: String::new(),
        kind: "floor".into(),
        name: name.into(),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "polygon": polygon, "thickness": thickness, "z": z }),
        solids: solid.into_iter().collect(),
    }
}

pub fn make_column(x: f64, y: f64, w: f64, d: f64, height: f64, z: f64, material: &str, layer: &str, name: Option<String>) -> Element {
    Element {
        id: String::new(),
        kind: "column".into(),
        name: name.unwrap_or_else(|| format!("Column {},{}", x.round(), y.round())),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "x": x, "y": y, "w": w, "d": d, "height": height, "z": z }),
        solids: vec![box_solid(x - w / 2.0, y - d / 2.0, z, w, d, height)],
    }
}

pub fn make_beam(start: V2, end: V2, width: f64, depth: f64, z: f64, material: &str, layer: &str, name: Option<String>) -> Element {
    let [x1, y1] = start;
    let [x2, y2] = end;
    Element {
        id: String::new(),
        kind: "beam".into(),
        name: name.unwrap_or_else(|| format!("Beam {},{} → {},{}", x1.round(), y1.round(), x2.round(), y2.round())),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "start": [x1, y1], "end": [x2, y2], "width": width, "depth": depth, "z": z }),
        solids: vec![oriented_box(x1, y1, x2, y2, z, width, depth)],
    }
}

pub fn make_stair(x: f64, y: f64, width: f64, run: f64, rise: f64, steps: f64, direction: &str, material: &str, layer: &str, name: Option<String>) -> Element {
    let n = steps.round().max(1.0) as usize;
    let step_depth = run / n as f64;
    let step_height = rise / n as f64;
    let mut solids = Vec::with_capacity(n);
    for i in 0..n {
        if direction == "x" {
            solids.push(box_solid(x + i as f64 * step_depth, y, 0.0, step_depth, width, (i + 1) as f64 * step_height));
        } else {
            solids.push(box_solid(x, y + i as f64 * step_depth, 0.0, width, step_depth, (i + 1) as f64 * step_height));
        }
    }
    Element {
        id: String::new(),
        kind: "stair".into(),
        name: name.unwrap_or_else(|| "Stair".into()),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "x": x, "y": y, "width": width, "run": run, "rise": rise, "steps": n, "direction": direction }),
        solids,
    }
}

pub fn make_roof(kind: &str, x: f64, y: f64, w: f64, d: f64, pitch: f64, overhang: f64, base_z: f64, material: &str, layer: &str, name: Option<String>) -> Element {
    let x0 = x - overhang; let y0 = y - overhang; let x1 = x + w + overhang; let y1 = y + d + overhang;
    let ww = x1 - x0; let dd = y1 - y0;
    let tan = deg2rad(clamp(pitch, 0.0, 75.0)).tan();
    let solids: Vec<Solid> = if kind == "flat" {
        prism(&[[x0, y0], [x1, y0], [x1, y1], [x0, y1]], base_z, base_z + 200.0).into_iter().collect()
    } else if kind == "hip" {
        let h = (ww.min(dd) / 2.0) * tan;
        if ww >= dd {
            let yc = (y0 + y1) / 2.0;
            let r1 = [x0 + dd / 2.0, yc, base_z + h];
            let r2 = [x1 - dd / 2.0, yc, base_z + h];
            let a = [x0, y0, base_z]; let b = [x1, y0, base_z]; let c = [x1, y1, base_z]; let dp = [x0, y1, base_z];
            vec![Solid::new(vec![a, b, c, dp, r1, r2], vec![vec![0, 1, 5, 4], vec![2, 3, 4, 5], vec![3, 0, 4], vec![1, 2, 5]])]
        } else {
            let xc = (x0 + x1) / 2.0;
            let r1 = [xc, y0 + ww / 2.0, base_z + h];
            let r2 = [xc, y1 - ww / 2.0, base_z + h];
            let a = [x0, y0, base_z]; let b = [x1, y0, base_z]; let c = [x1, y1, base_z]; let dp = [x0, y1, base_z];
            vec![Solid::new(vec![a, b, c, dp, r1, r2], vec![vec![3, 0, 4, 5], vec![1, 2, 5, 4], vec![0, 1, 4], vec![2, 3, 5]])]
        }
    } else {
        let h = (ww.min(dd) / 2.0) * tan;
        if ww >= dd {
            let yc = (y0 + y1) / 2.0;
            let a = [x0, y0, base_z]; let b = [x1, y0, base_z]; let c = [x1, y1, base_z]; let dp = [x0, y1, base_z];
            let r1 = [x0, yc, base_z + h]; let r2 = [x1, yc, base_z + h];
            vec![Solid::new(vec![a, b, c, dp, r1, r2], vec![vec![0, 1, 5, 4], vec![2, 3, 4, 5], vec![3, 0, 4], vec![1, 2, 5]])]
        } else {
            let xc = (x0 + x1) / 2.0;
            let a = [x0, y0, base_z]; let b = [x1, y0, base_z]; let c = [x1, y1, base_z]; let dp = [x0, y1, base_z];
            let r1 = [xc, y0, base_z + h]; let r2 = [xc, y1, base_z + h];
            vec![Solid::new(vec![a, b, c, dp, r1, r2], vec![vec![3, 0, 4, 5], vec![1, 2, 5, 4], vec![0, 1, 4], vec![2, 3, 5]])]
        }
    };
    Element {
        id: String::new(),
        kind: "roof".into(),
        name: name.unwrap_or_else(|| format!("{} roof", kind)),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "type": kind, "x": x, "y": y, "w": w, "d": d, "pitch": pitch, "overhang": overhang, "baseZ": base_z }),
        solids,
    }
}

pub fn make_road(centerline: Vec<[f64; 3]>, width: f64, thickness: f64, curb: f64, curb_height: f64, markings: bool, material: &str, layer: &str, name: Option<String>) -> Element {
    let pts: Vec<[f64; 3]> = centerline;
    let mut solids = Vec::new();
    for i in 0..pts.len().saturating_sub(1) {
        let a = pts[i]; let b = pts[i + 1];
        let z_top = (a[2] + b[2]) / 2.0;
        solids.push(oriented_box(a[0], a[1], b[0], b[1], z_top - thickness, width, thickness));
        if curb > 0.0 {
            let dir = norm2([b[0] - a[0], b[1] - a[1]]);
            let perp = perp2(dir);
            for sign in [1.0, -1.0] {
                let off = sign * (width / 2.0 + curb / 2.0);
                solids.push(oriented_box(
                    a[0] + perp[0] * off, a[1] + perp[1] * off,
                    b[0] + perp[0] * off, b[1] + perp[1] * off,
                    z_top, curb, curb_height,
                ));
            }
        }
        if markings {
            let l = dist2([a[0], a[1]], [b[0], b[1]]);
            let dir = norm2([b[0] - a[0], b[1] - a[1]]);
            let perp = perp2(dir);
            let dash = 2000.0; let gap = 2000.0;
            let mut s = 0.0;
            while s + dash <= l {
                let p1 = [a[0] + dir[0] * s, a[1] + dir[1] * s];
                let p2 = [a[0] + dir[0] * (s + dash), a[1] + dir[1] * (s + dash)];
                solids.push(oriented_box(p1[0], p1[1], p2[0], p2[1], z_top + 1.0, 100.0, 2.0));
                s += dash + gap;
            }
            for sign in [1.0, -1.0] {
                let off = sign * (width / 2.0 - 250.0);
                solids.push(oriented_box(
                    a[0] + perp[0] * off, a[1] + perp[1] * off,
                    b[0] + perp[0] * off, b[1] + perp[1] * off,
                    z_top + 1.0, 100.0, 2.0,
                ));
            }
        }
    }
    let cl_json: Vec<Value> = pts.iter().map(|p| json!({ "x": p[0], "y": p[1], "z": p[2] })).collect();
    Element {
        id: String::new(),
        kind: "road".into(),
        name: name.unwrap_or_else(|| "Road".into()),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "centerline": cl_json, "width": width, "thickness": thickness, "curb": curb, "curbHeight": curb_height, "markings": markings }),
        solids,
    }
}

pub fn make_door_frame(x: f64, y: f64, width: f64, height: f64, angle: f64, material: &str, layer: &str, name: Option<String>) -> Element {
    let t = 60.0;
    let base = vec![
        box_solid(-width / 2.0, -t / 2.0, 0.0, t, t, height),
        box_solid(width / 2.0 - t, -t / 2.0, 0.0, t, t, height),
        box_solid(-width / 2.0, -t / 2.0, height - t, width, t, t),
        box_solid(-width / 2.0 + t, -t / 2.0, 0.0, width - 2.0 * t, 40.0, height - t),
    ];
    let solids = base.iter().map(|s| transform_solid(s, x, y, 0.0, deg2rad(angle), 1.0, [0.0, 0.0])).collect();
    Element {
        id: String::new(),
        kind: "door".into(),
        name: name.unwrap_or_else(|| "Door".into()),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "x": x, "y": y, "width": width, "height": height, "angle": angle }),
        solids,
    }
}

pub fn make_window_frame(x: f64, y: f64, width: f64, height: f64, sill: f64, angle: f64, material: &str, layer: &str, name: Option<String>) -> Element {
    let t = 60.0;
    let base = vec![
        box_solid(-width / 2.0, -t / 2.0, sill, t, t, height),
        box_solid(width / 2.0 - t, -t / 2.0, sill, t, t, height),
        box_solid(-width / 2.0, -t / 2.0, sill, width, t, t),
        box_solid(-width / 2.0, -t / 2.0, sill + height - t, width, t, t),
        box_solid(-width / 2.0 + t, -10.0, sill + t, width - 2.0 * t, 20.0, height - 2.0 * t),
    ];
    let solids = base.iter().map(|s| transform_solid(s, x, y, 0.0, deg2rad(angle), 1.0, [0.0, 0.0])).collect();
    Element {
        id: String::new(),
        kind: "window".into(),
        name: name.unwrap_or_else(|| "Window".into()),
        layer: layer.into(),
        material: Some(material.into()),
        params: json!({ "x": x, "y": y, "width": width, "height": height, "sill": sill, "angle": angle }),
        solids,
    }
}

pub struct HouseLayoutInput {
    pub rooms: Vec<Room>,
    pub doors: Vec<OpeningPoint>,
    pub windows: Vec<OpeningPoint>,
    pub wall_thickness: f64,
    pub wall_height: f64,
    pub floor_thickness: f64,
    pub include_floors: bool,
    pub include_labels: bool,
    pub columns: Vec<Element>,
    pub beams: Vec<Element>,
}

pub struct HouseLayoutOutput {
    pub elements: Vec<Element>,
    pub walls: Vec<Element>,
    pub openings: (usize, usize),
    pub unmatched_doors: Vec<OpeningPoint>,
    pub unmatched_windows: Vec<OpeningPoint>,
}

pub fn default_house_rooms(w: f64, d: f64, bedrooms: usize, bathrooms: usize) -> (Vec<Room>, Vec<OpeningPoint>, Vec<OpeningPoint>) {
    let right_w = (w * 0.42).round();
    let left_w = w - right_w;
    let bath_h = if bathrooms > 0 { (d * 0.18).round() } else { 0.0 };
    let bed_area = d - bath_h;
    let mut rooms = Vec::new();
    let living_h = (d * 0.58).round();
    rooms.push(Room { name: "living".into(), x: 0.0, y: 0.0, w: left_w, h: living_h });
    rooms.push(Room { name: "kitchen".into(), x: 0.0, y: living_h, w: left_w, h: d - living_h });
    let n = bedrooms.max(1);
    let bed_h = (bed_area / n as f64).floor();
    for i in 0..n {
        let y = i as f64 * bed_h;
        let h = if i == n - 1 { bed_area - y } else { bed_h };
        rooms.push(Room { name: format!("bedroom_{}", i + 1), x: left_w, y, w: right_w, h });
    }
    for i in 0..bathrooms {
        let bh = (bath_h / bathrooms as f64).floor();
        let y = bed_area + i as f64 * bh;
        let h = if i == bathrooms - 1 { bath_h - i as f64 * bh } else { bh };
        rooms.push(Room { name: format!("bathroom_{}", i + 1), x: left_w, y, w: right_w, h });
    }
    let bed_h0 = bed_h;
    let mut doors = vec![
        OpeningPoint { kind: "door".into(), x: (left_w * 0.25).round(), y: 0.0, width: 900.0, height: 2100.0, sill: 0.0, angle: 0.0, label: None },
        OpeningPoint { kind: "door".into(), x: (left_w * 0.5).round(), y: living_h, width: 800.0, height: 2100.0, sill: 0.0, angle: 0.0, label: None },
        OpeningPoint { kind: "door".into(), x: left_w, y: (bed_h0 * 0.5).round(), width: 800.0, height: 2100.0, sill: 0.0, angle: 0.0, label: None },
    ];
    if bathrooms > 0 {
        doors.push(OpeningPoint { kind: "door".into(), x: left_w, y: (bed_area + bath_h / 2.0).round(), width: 700.0, height: 2100.0, sill: 0.0, angle: 0.0, label: None });
    }
    let windows = vec![
        OpeningPoint { kind: "window".into(), x: (left_w * 0.7).round(), y: 0.0, width: 1200.0, height: 1500.0, sill: 900.0, angle: 0.0, label: None },
        OpeningPoint { kind: "window".into(), x: 0.0, y: (living_h * 0.5).round(), width: 1200.0, height: 1500.0, sill: 900.0, angle: 0.0, label: None },
        OpeningPoint { kind: "window".into(), x: left_w + right_w, y: (bed_h0 * 0.5).round(), width: 1000.0, height: 1500.0, sill: 900.0, angle: 0.0, label: None },
        OpeningPoint { kind: "window".into(), x: (left_w * 0.5).round(), y: d, width: 1200.0, height: 1500.0, sill: 900.0, angle: 0.0, label: None },
    ];
    (rooms, doors, windows)
}

pub fn make_house_layout(input: HouseLayoutInput) -> HouseLayoutOutput {
    let mut segs: Vec<(String, V2, V2)> = Vec::new();
    let mut seg_keys: std::collections::BTreeMap<String, usize> = std::collections::BTreeMap::new();
    let mut add_seg = |a: V2, b: V2| {
        let ka = format!("{},{}", round(a[0], 1), round(a[1], 1));
        let kb = format!("{},{}", round(b[0], 1), round(b[1], 1));
        let key = if ka < kb { format!("{}|{}", ka, kb) } else { format!("{}|{}", kb, ka) };
        if !seg_keys.contains_key(&key) {
            let idx = segs.len();
            seg_keys.insert(key.clone(), idx);
            segs.push((key, a, b));
        }
    };
    for r in &input.rooms {
        add_seg([r.x, r.y], [r.x + r.w, r.y]);
        add_seg([r.x + r.w, r.y], [r.x + r.w, r.y + r.h]);
        add_seg([r.x + r.w, r.y + r.h], [r.x, r.y + r.h]);
        add_seg([r.x, r.y + r.h], [r.x, r.y]);
    }
    let mut openings_by_seg: std::collections::BTreeMap<usize, Vec<OpeningSpec>> = std::collections::BTreeMap::new();
    let mut unmatched_doors = Vec::new();
    let mut unmatched_windows = Vec::new();
    let match_opening = |o: &OpeningPoint, kind: &str, openings_by_seg: &mut std::collections::BTreeMap<usize, Vec<OpeningSpec>>| -> bool {
        let mut best: Option<(usize, f64, f64)> = None;
        for (idx, (_, a, b)) in segs.iter().enumerate() {
            let hit = point_on_segment([o.x, o.y], *a, *b, 1.5);
            if hit.on {
                if best.map(|(_, _, d)| hit.dist < d).unwrap_or(true) {
                    best = Some((idx, hit.t, hit.dist));
                }
            }
        }
        let Some((idx, t, _)) = best else { return false; };
        let (_, a, b) = &segs[idx];
        let l = dist2(*a, *b);
        let width = o.width;
        let offset = clamp(t * l - width / 2.0, 0.0, (l - width).max(0.0));
        let opening = OpeningSpec {
            kind: kind.into(),
            offset,
            width,
            height: o.height,
            sill: if kind == "door" { 0.0 } else { o.sill },
            label: o.label.clone().unwrap_or_else(|| kind.to_string()),
        };
        openings_by_seg.entry(idx).or_default().push(opening);
        true
    };
    for d in &input.doors {
        if !match_opening(d, "door", &mut openings_by_seg) { unmatched_doors.push(d.clone()); }
    }
    for w in &input.windows {
        if !match_opening(w, "window", &mut openings_by_seg) { unmatched_windows.push(w.clone()); }
    }
    let mut elements = Vec::new();
    let mut walls = Vec::new();
    for (idx, (_, a, b)) in segs.iter().enumerate() {
        let ops = openings_by_seg.remove(&idx).unwrap_or_default();
        let wall = make_wall(*a, *b, input.wall_thickness, input.wall_height, 0.0, ops, "brick", "A-WALL", Some(format!("Wall {}", idx + 1)));
        walls.push(wall.clone());
        elements.push(wall);
    }
    for d in &unmatched_doors {
        elements.push(make_door_frame(d.x, d.y, d.width, d.height, d.angle, "wood", "A-DOOR", None));
    }
    for w in &unmatched_windows {
        elements.push(make_window_frame(w.x, w.y, w.width, w.height, w.sill, w.angle, "glass", "A-WINDOW", None));
    }
    if input.include_floors {
        for r in &input.rooms {
            let poly = vec![[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
            elements.push(make_floor(poly, input.floor_thickness, 0.0, "concrete", "A-FLOOR", &format!("Floor {}", r.name)));
        }
    }
    if input.include_labels {
        for r in &input.rooms {
            elements.push(make_label(&r.name, r.x + r.w / 2.0, r.y + r.h / 2.0, 20.0, "A-ANNO", None));
        }
    }
    for c in input.columns { elements.push(c); }
    for b in input.beams { elements.push(b); }
    HouseLayoutOutput {
        elements,
        walls,
        openings: (input.doors.len() - unmatched_doors.len(), input.windows.len() - unmatched_windows.len()),
        unmatched_doors,
        unmatched_windows,
    }
}

pub fn make_asset(kind: &str, x: f64, y: f64, z: f64, rot: f64, scale: f64, material: Option<String>, layer: &str, name: Option<String>) -> Element {
    let mut mat = material;
    let solids: Vec<Solid> = match kind {
        "table" => {
            mat.get_or_insert_with(|| "wood".into());
            let mut v = vec![box_solid(-600.0, -350.0, 720.0, 1200.0, 700.0, 40.0)];
            for [lx, ly] in [[-560.0, -310.0], [500.0, -310.0], [-560.0, 250.0], [500.0, 250.0]] {
                v.push(box_solid(lx, ly, 0.0, 60.0, 60.0, 720.0));
            }
            v
        }
        "chair" => {
            mat.get_or_insert_with(|| "wood".into());
            let mut v = vec![box_solid(-225.0, -225.0, 420.0, 450.0, 450.0, 40.0), box_solid(-225.0, 185.0, 460.0, 450.0, 40.0, 450.0)];
            for [lx, ly] in [[-210.0, -210.0], [170.0, -210.0], [-210.0, 170.0], [170.0, 170.0]] {
                v.push(box_solid(lx, ly, 0.0, 40.0, 40.0, 420.0));
            }
            v
        }
        "sofa" => {
            mat.get_or_insert_with(|| "fabric".into());
            vec![
                box_solid(-900.0, -400.0, 0.0, 1800.0, 800.0, 350.0),
                box_solid(-900.0, 200.0, 350.0, 1800.0, 200.0, 450.0),
                box_solid(-900.0, -400.0, 350.0, 200.0, 800.0, 250.0),
                box_solid(700.0, -400.0, 350.0, 200.0, 800.0, 250.0),
            ]
        }
        "bed" => {
            mat.get_or_insert_with(|| "fabric".into());
            vec![
                box_solid(-800.0, -1000.0, 0.0, 1600.0, 2000.0, 300.0),
                box_solid(-750.0, -950.0, 300.0, 1500.0, 1900.0, 200.0),
                box_solid(-800.0, 900.0, 0.0, 1600.0, 100.0, 800.0),
            ]
        }
        "cabinet" => {
            mat.get_or_insert_with(|| "wood".into());
            vec![box_solid(-500.0, -225.0, 0.0, 1000.0, 450.0, 1800.0)]
        }
        "tree" => {
            mat.get_or_insert_with(|| "grass".into());
            vec![
                cylinder(0.0, 0.0, 0.0, 150.0, 1800.0, 12).unwrap(),
                cone(0.0, 0.0, 1800.0, 900.0, 1800.0, 12),
            ]
        }
        "lamp" => {
            mat.get_or_insert_with(|| "steel".into());
            vec![
                cylinder(0.0, 0.0, 0.0, 40.0, 1500.0, 10).unwrap(),
                cone(0.0, 0.0, 1500.0, 250.0, 300.0, 12),
            ]
        }
        "car" => {
            mat.get_or_insert_with(|| "steel".into());
            let mut v = vec![box_solid(-2100.0, -900.0, 300.0, 4200.0, 1800.0, 700.0), box_solid(-1100.0, -800.0, 1000.0, 2200.0, 1600.0, 600.0)];
            for [lx, ly] in [[-1500.0, -950.0], [900.0, -950.0], [-1500.0, 750.0], [900.0, 750.0]] {
                v.push(box_solid(lx, ly, 0.0, 600.0, 200.0, 600.0));
            }
            v
        }
        _ => {
            mat.get_or_insert_with(|| "wood".into());
            vec![box_solid(-300.0, -300.0, 0.0, 600.0, 600.0, 600.0)]
        }
    };
    let rot_z = deg2rad(rot);
    let transformed = solids.iter().map(|s| transform_solid(s, x, y, z, rot_z, scale, [0.0, 0.0])).collect();
    Element {
        id: String::new(),
        kind: "asset".into(),
        name: name.unwrap_or_else(|| format!("{} @ {},{}", kind, x.round(), y.round())),
        layer: layer.into(),
        material: mat,
        params: json!({ "assetType": kind, "x": x, "y": y, "z": z, "rot": rot, "scale": scale }),
        solids: transformed,
    }
}

pub fn make_polyline(points: Vec<V2>, closed: bool, layer: &str, material: Option<String>, name: Option<String>) -> Element {
    Element {
        id: String::new(),
        kind: "polyline".into(),
        name: name.unwrap_or_else(|| "Polyline".into()),
        layer: layer.into(),
        material,
        params: json!({ "points": points, "closed": closed }),
        solids: Vec::new(),
    }
}

pub fn make_label(text: &str, x: f64, y: f64, z: f64, layer: &str, name: Option<String>) -> Element {
    Element {
        id: String::new(),
        kind: "label".into(),
        name: name.unwrap_or_else(|| format!("Label {}", text)),
        layer: layer.into(),
        material: None,
        params: json!({ "text": text, "x": x, "y": y, "z": z }),
        solids: Vec::new(),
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
        cursor = (*off + *w).max(cursor);
    }
    if cursor < l - 0.5 {
        let (a, b) = seg(cursor, l);
        pieces.push(oriented_box(a[0], a[1], b[0], b[1], base, t, h));
    }
    pieces
}

pub fn wall_opening_parts(el: &Element, door_open: f64) -> Vec<(Solid, &'static str)> {
    let p = &el.params;
    let start = param_v2(p, "start");
    let end = param_v2(p, "end");
    let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
    if l <= 1.0 { return Vec::new(); }
    let dir = [(end[0] - start[0]) / l, (end[1] - start[1]) / l];
    let t = param_f64(p, "thickness", 150.0);
    let base = param_f64(p, "base", 0.0);
    let mut out: Vec<(Solid, &'static str)> = Vec::new();
    if let Some(arr) = p.get("openings").and_then(|v| v.as_array()) {
        for o in arr {
            let kind = param_str(o, "kind", "window");
            let off = param_f64(o, "offset", 0.0);
            let w = param_f64(o, "width", 900.0);
            let h = param_f64(o, "height", 2100.0);
            let sill = param_f64(o, "sill", if kind == "door" { 0.0 } else { 900.0 });
            if kind == "door" {
                let open = door_open.clamp(0.0, 1.0);
                let hinge = [start[0] + dir[0] * off, start[1] + dir[1] * off];
                let ang = open * std::f64::consts::FRAC_PI_2 * 0.95;
                let (s, c) = ang.sin_cos();
                let rx = dir[0] * c - dir[1] * s;
                let ry = dir[0] * s + dir[1] * c;
                let tip = [hinge[0] + rx * w, hinge[1] + ry * w];
                out.push((oriented_box(hinge[0], hinge[1], tip[0], tip[1], base + 20.0, 42.0, h - 20.0), "wood"));
            } else {
                let a = [start[0] + dir[0] * off, start[1] + dir[1] * off];
                let b = [start[0] + dir[0] * (off + w), start[1] + dir[1] * (off + w)];
                out.push((oriented_box(a[0], a[1], b[0], b[1], base + sill, 24.0, h), "glass"));
                out.push((oriented_box(a[0], a[1], b[0], b[1], base + sill, t + 20.0, 50.0), "wood"));
                out.push((oriented_box(a[0], a[1], b[0], b[1], base + sill + h - 50.0, t + 20.0, 50.0), "wood"));
            }
        }
    }
    out
}
