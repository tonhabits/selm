use serde_json::{json, Value};
use std::collections::BTreeMap;
use crate::design::*;
use crate::geometry::*;
use crate::math::*;
use crate::verify::verify_design;

pub fn parse_number(raw: Option<&str>, fallback: Option<f64>) -> Option<f64> {
    let Some(s) = raw else { return fallback; };
    let s = s.trim();
    if s.is_empty() { return fallback; }
    let lower = s.to_lowercase();
    let (num_part, unit) = if let Some(stripped) = lower.strip_suffix("mm") { (stripped, "mm") }
        else if let Some(stripped) = lower.strip_suffix("cm") { (stripped, "cm") }
        else if let Some(stripped) = lower.strip_suffix('m') { (stripped, "m") }
        else { (lower.as_str(), "") };
    let v: f64 = num_part.trim().parse().ok()?;
    Some(match unit { "m" => v * 1000.0, "cm" => v * 10.0, _ => v })
}

pub fn tokenize_line(line: &str) -> Vec<String> {
    let chars: Vec<char> = line.chars().collect();
    let mut tokens = Vec::new();
    let mut i = 0;
    while i < chars.len() {
        while i < chars.len() && chars[i].is_whitespace() { i += 1; }
        if i >= chars.len() { break; }
        let start = i;
        while i < chars.len() && !chars[i].is_whitespace() {
            if chars[i] == '"' {
                i += 1;
                while i < chars.len() && chars[i] != '"' {
                    if chars[i] == '\\' { i += 1; }
                    i += 1;
                }
                i += 1;
            } else { i += 1; }
        }
        tokens.push(chars[start..i.min(chars.len())].iter().collect());
    }
    tokens
}

#[derive(Clone, Debug)]
pub struct Statement { pub cmd: String, pub args: BTreeMap<String, String>, pub positional: Vec<String>, pub line: usize, pub raw: String }

pub fn parse_dsl(text: &str) -> (Vec<Statement>, Vec<String>) {
    let mut statements = Vec::new();
    let errors = Vec::new();
    for (idx, raw_line) in text.replace('\r', "").split('\n').enumerate() {
        let line = raw_line.trim();
        if line.is_empty() || line.starts_with('#') || line.starts_with("//") { continue; }
        let tokens = tokenize_line(line);
        if tokens.is_empty() { continue; }
        let cmd = tokens[0].to_uppercase();
        let mut args = BTreeMap::new();
        let mut positional = Vec::new();
        for t in &tokens[1..] {
            if let Some(eq) = t.find('=') {
                let key = t[..eq].to_lowercase();
                let mut val = t[eq + 1..].to_string();
                if val.starts_with('"') && val.ends_with('"') && val.len() >= 2 {
                    val = val[1..val.len() - 1].replace("\\\"", "\"");
                }
                args.insert(key, val);
            } else {
                positional.push(t.trim_matches('"').to_string());
            }
        }
        statements.push(Statement { cmd, args, positional, line: idx + 1, raw: line.to_string() });
    }
    (statements, errors)
}

fn parse_points(s: &str) -> Vec<Vec<f64>> {
    if s.is_empty() { return vec![]; }
    s.split(';').map(|p| p.split(',').map(|v| parse_number(Some(v), Some(0.0)).unwrap_or(0.0)).collect()).filter(|p: &Vec<f64>| p.len() >= 2).collect()
}

fn parse_openings(s: &str) -> Vec<OpeningSpec> {
    if s.is_empty() { return vec![]; }
    s.split(';').filter(|p| !p.is_empty()).map(|part| {
        let vals: Vec<f64> = part.split(':').map(|v| parse_number(Some(v), Some(0.0)).unwrap_or(0.0)).collect();
        OpeningSpec {
            kind: "window".into(),
            offset: vals.first().copied().unwrap_or(0.0),
            width: if vals.get(1).copied().unwrap_or(0.0) != 0.0 { vals[1] } else { 900.0 },
            sill: vals.get(2).copied().unwrap_or(0.0),
            height: if vals.get(3).copied().unwrap_or(0.0) != 0.0 { vals[3] } else { 2100.0 },
            label: "window".into(),
        }
    }).collect()
}

fn rebuild_wall(wall: &mut Element) {
    let p = &wall.params;
    let start = param_v2(p, "start");
    let end = param_v2(p, "end");
    let ops: Vec<OpeningSpec> = p.get("openings").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|o| OpeningSpec {
        kind: param_str(o, "kind", "window").to_string(),
        offset: param_f64(o, "offset", 0.0),
        width: param_f64(o, "width", 900.0),
        height: param_f64(o, "height", 2100.0),
        sill: param_f64(o, "sill", 0.0),
        label: param_str(o, "label", "window").to_string(),
    }).collect()).unwrap_or_default();
    let fresh = make_wall(start, end, param_f64(p, "thickness", 150.0), param_f64(p, "height", 2800.0), param_f64(p, "base", 0.0), ops, wall.material.as_deref().unwrap_or("brick"), &wall.layer, Some(wall.name.clone()));
    wall.solids = fresh.solids;
}

pub struct CompileResult {
    pub design: Design,
    pub errors: Vec<String>,
    pub warnings: Vec<String>,
    pub summary: Value,
}

pub fn compile_dsl(text: &str, name: &str) -> CompileResult {
    let (statements, mut errors) = parse_dsl(text);
    let mut design = create_design(name);
    let mut rooms: Vec<Room> = Vec::new();
    let mut pending: Vec<OpeningPoint> = Vec::new();
    let mut sunlight_statements: Vec<Statement> = Vec::new();
    let mut auto_wall_done = false;
    let req = |st: &Statement, keys: &[&str], errors: &mut Vec<String>| -> bool {
        let missing: Vec<&str> = keys.iter().filter(|k| st.args.get(**k).map(|v| v.is_empty()).unwrap_or(true)).copied().collect();
        if !missing.is_empty() {
            errors.push(format!("Line {}: {} missing {}", st.line, st.cmd, missing.join(", ")));
            return false;
        }
        true
    };
    for st in &statements {
        let a = &st.args;
        let num = |k: &str, d: f64| parse_number(a.get(k).map(|s| s.as_str()), Some(d)).unwrap_or(d);
        let s = |k: &str| a.get(k).map(|v| v.as_str());
        match st.cmd.as_str() {
            "PROJECT" => { if let Some(n) = s("name") { design.name = n.to_string(); } }
            "UNITS" => { design.units = s("units").or_else(|| st.positional.first().map(|x| x.as_str())).unwrap_or("mm").to_string(); }
            "MATERIAL" => {
                if !req(st, &["name"], &mut errors) { continue; }
                let name = s("name").unwrap().to_string();
                let color = s("color").unwrap_or("#cccccc").to_string();
                let roughness = num("roughness", 0.8);
                let opacity = a.get("opacity").and_then(|v| parse_number(Some(v), None));
                design.materials.insert(name.clone(), Material { color, roughness, category: "custom".into(), opacity });
                design.version += 1;
            }
            "ROOM" => {
                if !req(st, &["name", "x", "y", "w", "h"], &mut errors) { continue; }
                let r = Room { name: s("name").unwrap().to_string(), x: num("x", 0.0), y: num("y", 0.0), w: num("w", 0.0), h: num("h", 0.0) };
                if !(r.w > 0.0 && r.h > 0.0) { errors.push(format!("Line {}: ROOM \"{}\" needs w,h > 0", st.line, r.name)); continue; }
                let poly = vec![[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
                let mut floor = make_floor(poly, num("floorthickness", 150.0), 0.0, s("material").unwrap_or("concrete"), "A-FLOOR", &format!("Floor {}", r.name));
                floor.params["room"] = json!({ "name": r.name, "x": r.x, "y": r.y, "w": r.w, "h": r.h });
                design.add_element(floor);
                design.add_element(make_label(&r.name, r.x + r.w / 2.0, r.y + r.h / 2.0, 20.0, "A-ANNO", Some(format!("Label {}", r.name))));
                rooms.push(r);
            }
            "WALL" => {
                if !req(st, &["x1", "y1", "x2", "y2"], &mut errors) { continue; }
                let wall = make_wall(
                    [num("x1", 0.0), num("y1", 0.0)], [num("x2", 0.0), num("y2", 0.0)],
                    num("thickness", 150.0), num("height", 2800.0), num("base", 0.0),
                    parse_openings(s("openings").unwrap_or("")), s("material").unwrap_or("brick"), s("layer").unwrap_or("A-WALL"), s("name").map(|x| x.to_string()),
                );
                design.add_element(wall);
            }
            "DOOR" => {
                if !req(st, &["x", "y"], &mut errors) { continue; }
                pending.push(OpeningPoint { kind: "door".into(), x: num("x", 0.0), y: num("y", 0.0), width: num("width", 900.0), height: num("height", 2100.0), sill: 0.0, angle: num("angle", 0.0), label: s("label").map(|x| x.to_string()) });
            }
            "WINDOW" => {
                if !req(st, &["x", "y"], &mut errors) { continue; }
                pending.push(OpeningPoint { kind: "window".into(), x: num("x", 0.0), y: num("y", 0.0), width: num("width", 1200.0), height: num("height", 1500.0), sill: num("sill", 900.0), angle: num("angle", 0.0), label: s("label").map(|x| x.to_string()) });
            }
            "AUTOWALL" => {
                if rooms.is_empty() { errors.push(format!("Line {}: AUTOWALL needs ROOM statements first", st.line)); continue; }
                let doors: Vec<OpeningPoint> = pending.iter().filter(|o| o.kind == "door").cloned().collect();
                let windows: Vec<OpeningPoint> = pending.iter().filter(|o| o.kind == "window").cloned().collect();
                let layout = make_house_layout(HouseLayoutInput {
                    rooms: rooms.clone(), doors, windows,
                    wall_thickness: num("thickness", 150.0), wall_height: num("height", 2800.0),
                    floor_thickness: 150.0, include_floors: false, include_labels: false, columns: vec![], beams: vec![],
                });
                design.add_elements(layout.elements);
                pending.clear();
                auto_wall_done = true;
            }
            "COLUMN" => {
                if !req(st, &["x", "y"], &mut errors) { continue; }
                design.add_element(make_column(num("x", 0.0), num("y", 0.0), num("w", 300.0), num("d", 300.0), num("height", 2800.0), num("z", 0.0), s("material").unwrap_or("concrete"), s("layer").unwrap_or("A-COLS"), s("name").map(|x| x.to_string())));
            }
            "BEAM" => {
                if !req(st, &["x1", "y1", "x2", "y2"], &mut errors) { continue; }
                design.add_element(make_beam([num("x1", 0.0), num("y1", 0.0)], [num("x2", 0.0), num("y2", 0.0)], num("width", 200.0), num("depth", 300.0), num("z", 2500.0), s("material").unwrap_or("concrete"), s("layer").unwrap_or("A-BEAM"), s("name").map(|x| x.to_string())));
            }
            "STAIR" => {
                if !req(st, &["x", "y"], &mut errors) { continue; }
                design.add_element(make_stair(num("x", 0.0), num("y", 0.0), num("width", 1000.0), num("run", 3000.0), num("rise", 2800.0), num("steps", 15.0), s("direction").unwrap_or("y"), s("material").unwrap_or("concrete"), s("layer").unwrap_or("A-STAIR"), s("name").map(|x| x.to_string())));
            }
            "ROOF" => {
                if !req(st, &["x", "y", "w", "d"], &mut errors) { continue; }
                design.add_element(make_roof(s("type").unwrap_or("gable"), num("x", 0.0), num("y", 0.0), num("w", 0.0), num("d", 0.0), num("pitch", 30.0), num("overhang", 300.0), num("basez", 2800.0), s("material").unwrap_or("tile"), s("layer").unwrap_or("A-ROOF"), s("name").map(|x| x.to_string())));
            }
            "ROAD" => {
                let centerline: Vec<[f64; 3]> = if let Some(pts) = s("points") {
                    parse_points(pts).into_iter().map(|p| [p[0], p[1], p.get(2).copied().unwrap_or(0.0)]).collect()
                } else if req(st, &["x1", "y1", "x2", "y2"], &mut errors) {
                    vec![[num("x1", 0.0), num("y1", 0.0), num("z1", 0.0)], [num("x2", 0.0), num("y2", 0.0), num("z2", 0.0)]]
                } else { vec![] };
                if centerline.len() < 2 { errors.push(format!("Line {}: ROAD needs x1,y1,x2,y2 or points", st.line)); continue; }
                design.add_element(make_road(centerline, num("width", 6000.0), num("thickness", 150.0), num("curb", 150.0), num("curbheight", 150.0), s("markings") != Some("false"), s("material").unwrap_or("asphalt"), s("layer").unwrap_or("C-ROAD"), s("name").map(|x| x.to_string())));
            }
            "ASSET" => {
                if !req(st, &["type", "x", "y"], &mut errors) { continue; }
                design.add_element(make_asset(s("type").unwrap(), num("x", 0.0), num("y", 0.0), num("z", 0.0), num("rot", 0.0), num("scale", 1.0), s("material").map(|x| x.to_string()), s("layer").unwrap_or("A-FURN"), s("name").map(|x| x.to_string())));
            }
            "LABEL" => {
                if !req(st, &["text", "x", "y"], &mut errors) { continue; }
                design.add_element(make_label(s("text").unwrap(), num("x", 0.0), num("y", 0.0), num("z", 0.0), s("layer").unwrap_or("A-ANNO"), s("name").map(|x| x.to_string())));
            }
            "POLYLINE" => {
                if !req(st, &["points"], &mut errors) { continue; }
                let pts: Vec<V2> = parse_points(s("points").unwrap()).into_iter().map(|p| [p[0], p[1]]).collect();
                design.add_element(make_polyline(pts, s("closed") == Some("true"), s("layer").unwrap_or("0"), s("material").map(|x| x.to_string()), s("name").map(|x| x.to_string())));
            }
            "SUNLIGHT" => sunlight_statements.push(st.clone()),
            "CLEANUP" => {}
            other => errors.push(format!("Line {}: unknown command \"{}\"", st.line, other)),
        }
    }
    if !pending.is_empty() && !rooms.is_empty() && !auto_wall_done && !design.elements.iter().any(|e| e.kind == "wall") {
        let doors: Vec<OpeningPoint> = pending.iter().filter(|o| o.kind == "door").cloned().collect();
        let windows: Vec<OpeningPoint> = pending.iter().filter(|o| o.kind == "window").cloned().collect();
        let layout = make_house_layout(HouseLayoutInput {
            rooms: rooms.clone(), doors, windows, wall_thickness: 150.0, wall_height: 2800.0,
            floor_thickness: 150.0, include_floors: false, include_labels: false, columns: vec![], beams: vec![],
        });
        design.add_elements(layout.elements);
        pending.clear();
    }
    for o in pending.clone() {
        let mut best: Option<(usize, f64, f64)> = None;
        for (idx, wall) in design.elements.iter().enumerate() {
            if wall.kind != "wall" { continue; }
            let p = &wall.params;
            let hit = point_on_segment([o.x, o.y], param_v2(p, "start"), param_v2(p, "end"), 1.5);
            if hit.on && best.map(|(_, _, d)| hit.dist < d).unwrap_or(true) { best = Some((idx, hit.t, hit.dist)); }
        }
        if let Some((idx, t, _)) = best {
            let wall = &mut design.elements[idx];
            let p = &wall.params;
            let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(param_v2(p, "start"), param_v2(p, "end")));
            let width = o.width.min(l);
            let offset = clamp(t * l - width / 2.0, 0.0, (l - width).max(0.0));
            let mut ops = p.get("openings").and_then(|v| v.as_array()).cloned().unwrap_or_default();
            ops.push(json!({
                "kind": o.kind, "offset": offset, "width": width, "height": o.height,
                "sill": if o.kind == "door" { 0.0 } else { o.sill }, "label": o.label.clone().unwrap_or_else(|| o.kind.clone())
            }));
            wall.params["openings"] = Value::Array(ops);
            rebuild_wall(wall);
        } else if o.kind == "door" {
            design.add_element(make_door_frame(o.x, o.y, o.width, o.height, o.angle, "wood", "A-DOOR", None));
        } else {
            design.add_element(make_window_frame(o.x, o.y, o.width, o.height, o.sill, o.angle, "glass", "A-WINDOW", None));
        }
    }
    for st in &sunlight_statements {
        let a = &st.args;
        let num = |k: &str, d: f64| parse_number(a.get(k).map(|s| s.as_str()), Some(d)).unwrap_or(d);
        let date = a.get("date").cloned().unwrap_or_else(|| "2026-06-21".into());
        let mut el = Element {
            id: String::new(), kind: "sunlight".into(), name: format!("Sunlight {}", date), layer: "A-ANALYSIS".into(), material: None,
            params: json!({ "date": date, "lat": num("lat", -6.2), "lon": num("lon", 106.8), "tz": num("tz", 7.0), "step": num("step", 1000.0), "startHour": num("start", 6.0), "endHour": num("end", 18.0), "stepMinutes": num("interval", 30.0), "grid": [] }),
            solids: vec![],
        };
        el.id = next_id("el");
        design.add_element(el);
    }
    let report = verify_design(&design);
    if !report.ok { errors.extend(report.errors.clone()); }
    let summary = design.summary();
    CompileResult { design, errors, warnings: report.warnings, summary }
}

fn fmt(v: f64) -> String {
    if v.is_finite() { let r = round(v, 2); if r == r.trunc() { format!("{}", r as i64) } else { format!("{}", r) } } else { "0".into() }
}

pub fn design_to_dsl(design: &Design) -> String {
    let mut lines = Vec::new();
    lines.push(format!("PROJECT name=\"{}\"", design.name.replace('"', "'")));
    lines.push("UNITS mm".into());
    let defaults = default_materials();
    for (name, m) in &design.materials {
        if defaults.get(name).map(|d| d.color != m.color).unwrap_or(true) {
            lines.push(format!("MATERIAL name={} color={}", name, m.color));
        }
    }
    let mut room_floors = std::collections::BTreeSet::new();
    for el in &design.elements {
        if el.kind == "floor" {
            if let Some(room) = el.params.get("room") {
                let name = param_str(room, "name", "");
                room_floors.insert(name.to_string());
                lines.push(format!("ROOM name={} x={} y={} w={} h={}", name, fmt(param_f64(room, "x", 0.0)), fmt(param_f64(room, "y", 0.0)), fmt(param_f64(room, "w", 0.0)), fmt(param_f64(room, "h", 0.0))));
            }
        }
    }
    for el in &design.elements {
        let p = &el.params;
        match el.kind.as_str() {
            "wall" => {
                let start = param_v2(p, "start"); let end = param_v2(p, "end");
                lines.push(format!("WALL x1={} y1={} x2={} y2={} thickness={} height={} material={}", fmt(start[0]), fmt(start[1]), fmt(end[0]), fmt(end[1]), fmt(param_f64(p, "thickness", 150.0)), fmt(param_f64(p, "height", 2800.0)), el.material.as_deref().unwrap_or("brick")));
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end)).max(1.0);
                let dx = (end[0] - start[0]) / l; let dy = (end[1] - start[1]) / l;
                if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                    for o in ops {
                        let off = param_f64(o, "offset", 0.0); let w = param_f64(o, "width", 0.0);
                        let cx = start[0] + dx * (off + w / 2.0); let cy = start[1] + dy * (off + w / 2.0);
                        if param_str(o, "kind", "window") == "window" {
                            lines.push(format!("WINDOW x={} y={} width={} height={} sill={}", fmt(cx), fmt(cy), fmt(w), fmt(param_f64(o, "height", 1500.0)), fmt(param_f64(o, "sill", 900.0))));
                        } else {
                            lines.push(format!("DOOR x={} y={} width={} height={}", fmt(cx), fmt(cy), fmt(w), fmt(param_f64(o, "height", 2100.0))));
                        }
                    }
                }
            }
            "column" => lines.push(format!("COLUMN x={} y={} w={} d={} height={}", fmt(param_f64(p, "x", 0.0)), fmt(param_f64(p, "y", 0.0)), fmt(param_f64(p, "w", 300.0)), fmt(param_f64(p, "d", 300.0)), fmt(param_f64(p, "height", 2800.0)))),
            "beam" => { let s = param_v2(p, "start"); let e = param_v2(p, "end"); lines.push(format!("BEAM x1={} y1={} x2={} y2={} width={} depth={} z={}", fmt(s[0]), fmt(s[1]), fmt(e[0]), fmt(e[1]), fmt(param_f64(p, "width", 200.0)), fmt(param_f64(p, "depth", 300.0)), fmt(param_f64(p, "z", 2500.0)))); }
            "stair" => lines.push(format!("STAIR x={} y={} width={} run={} rise={} steps={} direction={}", fmt(param_f64(p, "x", 0.0)), fmt(param_f64(p, "y", 0.0)), fmt(param_f64(p, "width", 1000.0)), fmt(param_f64(p, "run", 3000.0)), fmt(param_f64(p, "rise", 2800.0)), fmt(param_f64(p, "steps", 15.0)), param_str(p, "direction", "y"))),
            "roof" => lines.push(format!("ROOF type={} x={} y={} w={} d={} pitch={} overhang={}", param_str(p, "type", "gable"), fmt(param_f64(p, "x", 0.0)), fmt(param_f64(p, "y", 0.0)), fmt(param_f64(p, "w", 0.0)), fmt(param_f64(p, "d", 0.0)), fmt(param_f64(p, "pitch", 30.0)), fmt(param_f64(p, "overhang", 300.0)))),
            "road" => {
                let pts: Vec<String> = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|q| format!("{},{},{}", fmt(param_f64(q, "x", 0.0)), fmt(param_f64(q, "y", 0.0)), fmt(param_f64(q, "z", 0.0)))).collect()).unwrap_or_default();
                lines.push(format!("ROAD points=\"{}\" width={} thickness={} curb={}", pts.join(";"), fmt(param_f64(p, "width", 6000.0)), fmt(param_f64(p, "thickness", 150.0)), fmt(param_f64(p, "curb", 150.0))));
            }
            "asset" => lines.push(format!("ASSET type={} x={} y={} z={} rot={} scale={}", param_str(p, "assetType", "table"), fmt(param_f64(p, "x", 0.0)), fmt(param_f64(p, "y", 0.0)), fmt(param_f64(p, "z", 0.0)), fmt(param_f64(p, "rot", 0.0)), fmt(param_f64(p, "scale", 1.0)))),
            "label" => {
                let room = param_str(p, "room", "");
                if !room_floors.contains(room) {
                    lines.push(format!("LABEL text=\"{}\" x={} y={}", param_str(p, "text", "").replace('"', "'"), fmt(param_f64(p, "x", 0.0)), fmt(param_f64(p, "y", 0.0))));
                }
            }
            "polyline" => {
                let pts: Vec<String> = p.get("points").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| { let a = q.as_array()?; Some(format!("{},{}", fmt(a.first()?.as_f64()?), fmt(a.get(1)?.as_f64()?))) }).collect()).unwrap_or_default();
                lines.push(format!("POLYLINE points=\"{}\" closed={}", pts.join(";"), if p.get("closed").and_then(|v| v.as_bool()).unwrap_or(false) { "true" } else { "false" }));
            }
            "sunlight" => lines.push(format!("SUNLIGHT date={} lat={} lon={} tz={}", param_str(p, "date", "2026-06-21"), fmt(param_f64(p, "lat", -6.2)), fmt(param_f64(p, "lon", 106.8)), fmt(param_f64(p, "tz", 7.0)))),
            _ => {}
        }
    }
    lines.join("\n") + "\n"
}
