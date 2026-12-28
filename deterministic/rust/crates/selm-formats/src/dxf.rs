use selm_core::design::*;
use selm_core::math::*;
use selm_core::solids::*;
use serde_json::{json, Value};
use std::collections::BTreeMap;

fn pair(code: i32, value: impl std::fmt::Display) -> String {
    format!("{}\n{}\n", code, value)
}

struct Handles { next: u32 }
impl Handles {
    fn new() -> Self { Handles { next: 0x100 } }
    fn take(&mut self) -> String { let h = format!("{:X}", self.next); self.next += 1; h }
}

fn sanitize_layer(name: &str) -> String {
    let s: String = name.chars().map(|c| if c.is_ascii_alphanumeric() || c == '_' || c == '-' || c == '$' { c } else { '_' }).collect();
    if s.is_empty() { "0".into() } else { s }
}

fn aci_for_hex(hex: &str) -> i32 {
    let h = hex.trim().trim_start_matches('#');
    let parse = |i: usize| u8::from_str_radix(h.get(i..i + 2).unwrap_or("80"), 16).unwrap_or(128) as i32;
    let (r, g, b) = (parse(0), parse(2), parse(4));
    let palette: [(i32, i32, i32, i32); 10] = [
        (1, 255, 0, 0), (2, 255, 255, 0), (3, 0, 255, 0), (4, 0, 255, 255), (5, 0, 0, 255),
        (6, 255, 0, 255), (7, 255, 255, 255), (8, 128, 128, 128), (9, 192, 192, 192), (30, 255, 127, 0),
    ];
    let mut best = 7;
    let mut bd = i32::MAX;
    for (aci, pr, pg, pb) in palette {
        let d = (r - pr).pow(2) + (g - pg).pow(2) + (b - pb).pow(2);
        if d < bd { bd = d; best = aci; }
    }
    best
}

fn layer_table(layers: &BTreeMap<String, Layer>, h: &mut Handles) -> String {
    let mut s = pair(0, "TABLE") + &pair(2, "LAYER") + &pair(5, "2") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, layers.len());
    for (name, layer) in layers {
        let lh = if name == "0" { "10".to_string() } else { h.take() };
        s.push_str(&pair(0, "LAYER"));
        s.push_str(&pair(5, lh));
        s.push_str(&pair(330, "2"));
        s.push_str(&pair(100, "AcDbSymbolTableRecord"));
        s.push_str(&pair(100, "AcDbLayerTableRecord"));
        s.push_str(&pair(2, sanitize_layer(name)));
        s.push_str(&pair(70, 0));
        s.push_str(&pair(62, aci_for_hex(&layer.color)));
        s.push_str(&pair(6, "Continuous"));
    }
    s + &pair(0, "ENDTAB")
}

fn ltype_table() -> String {
    let mut s = pair(0, "TABLE") + &pair(2, "LTYPE") + &pair(5, "5") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 3);
    for (handle, name, desc) in [("14", "ByBlock", ""), ("15", "ByLayer", ""), ("16", "Continuous", "Solid line")] {
        let row = pair(0, "LTYPE") + pair(5, handle).as_str() + pair(330, "5").as_str() + pair(100, "AcDbSymbolTableRecord").as_str() + pair(100, "AcDbLinetypeTableRecord").as_str()
            + pair(2, name).as_str() + pair(70, 0).as_str() + pair(3, desc).as_str() + pair(72, 65).as_str() + pair(73, 0).as_str() + pair(40, 0.0).as_str();
        s.push_str(&row);
    }
    s + &pair(0, "ENDTAB")
}

fn style_table() -> String {
    pair(0, "TABLE") + &pair(2, "STYLE") + &pair(5, "3") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 1)
        + &pair(0, "STYLE") + &pair(5, "11") + &pair(330, "3") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbTextStyleTableRecord")
        + &pair(2, "Standard") + &pair(70, 0) + &pair(40, 0.0) + &pair(41, 1.0) + &pair(50, 0.0) + &pair(71, 0) + &pair(42, 2.5) + &pair(3, "txt") + &pair(4, "")
        + &pair(0, "ENDTAB")
}

fn appid_table() -> String {
    pair(0, "TABLE") + &pair(2, "APPID") + &pair(5, "9") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 1)
        + &pair(0, "APPID") + &pair(5, "12") + &pair(330, "9") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbRegAppTableRecord")
        + &pair(2, "ACAD") + &pair(70, 0)
        + &pair(0, "ENDTAB")
}

fn dimstyle_table() -> String {
    pair(0, "TABLE") + &pair(2, "DIMSTYLE") + &pair(5, "A") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 1) + &pair(100, "AcDbDimStyleTable") + &pair(71, 1)
        + &pair(0, "DIMSTYLE") + &pair(105, "27") + &pair(330, "A") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbDimStyleTableRecord")
        + &pair(2, "Standard") + &pair(70, 0) + &pair(340, "11")
        + &pair(0, "ENDTAB")
}

fn block_record_table(dim_handles: &[String]) -> String {
    let mut s = pair(0, "TABLE") + &pair(2, "BLOCK_RECORD") + &pair(5, "1") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 2 + dim_handles.len())
        + &pair(0, "BLOCK_RECORD") + &pair(5, "1F") + &pair(330, "1") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbBlockTableRecord") + &pair(2, "*Model_Space")
        + &pair(0, "BLOCK_RECORD") + &pair(5, "1B") + &pair(330, "1") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbBlockTableRecord") + &pair(2, "*Paper_Space");
    for (i, bh) in dim_handles.iter().enumerate() {
        s += &(pair(0, "BLOCK_RECORD") + &pair(5, bh) + &pair(330, "1") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbBlockTableRecord") + &pair(2, format!("*D{}", i + 1)));
    }
    s + &pair(0, "ENDTAB")
}

fn vport_table() -> String {
    pair(0, "TABLE") + &pair(2, "VPORT") + &pair(5, "8") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 1)
        + &pair(0, "VPORT") + &pair(5, "30") + &pair(330, "8") + &pair(100, "AcDbSymbolTableRecord") + &pair(100, "AcDbViewportTableRecord")
        + &pair(2, "*Active") + &pair(70, 0)
        + &pair(10, 0.0) + &pair(20, 0.0) + &pair(11, 1.0) + &pair(21, 1.0)
        + &pair(12, 0.0) + &pair(22, 0.0) + &pair(13, 0.0) + &pair(23, 0.0)
        + &pair(14, 10.0) + &pair(24, 10.0) + &pair(15, 10.0) + &pair(25, 10.0)
        + &pair(16, 0.0) + &pair(26, 0.0) + &pair(36, 1.0) + &pair(17, 0.0) + &pair(27, 0.0) + &pair(37, 0.0)
        + &pair(40, 100.0) + &pair(41, 1.5) + &pair(42, 50.0) + &pair(43, 0.0) + &pair(44, 0.0)
        + &pair(50, 0.0) + &pair(51, 0.0) + &pair(71, 0) + &pair(72, 100) + &pair(73, 1) + &pair(74, 3) + &pair(75, 0) + &pair(76, 0) + &pair(77, 0) + &pair(78, 0)
        + &pair(0, "ENDTAB")
}

fn line(layer: &str, a: [f64; 3], b: [f64; 3], h: &mut Handles) -> String {
    pair(0, "LINE") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbLine")
        + &pair(10, round(a[0], 3)) + &pair(20, round(a[1], 3)) + &pair(30, round(a[2], 3))
        + &pair(11, round(b[0], 3)) + &pair(21, round(b[1], 3)) + &pair(31, round(b[2], 3))
}

fn lwpolyline(layer: &str, points: &[[f64; 2]], closed: bool, elevation: f64, h: &mut Handles) -> String {
    let mut s = pair(0, "LWPOLYLINE") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbPolyline") + &pair(90, points.len()) + &pair(70, if closed { 1 } else { 0 }) + &pair(43, 0.0) + &pair(38, round(elevation, 3));
    for p in points { s.push_str(&pair(10, round(p[0], 3))); s.push_str(&pair(20, round(p[1], 3))); }
    s
}

fn text(layer: &str, str_: &str, x: f64, y: f64, height: f64, z: f64, h: &mut Handles) -> String {
    pair(0, "TEXT") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbText")
        + &pair(10, round(x, 3)) + &pair(20, round(y, 3)) + &pair(30, round(z, 3))
        + &pair(40, height) + &pair(1, str_.replace(['\r', '\n'], " ")) + &pair(50, 0.0) + &pair(7, "Standard")
        + &pair(100, "AcDbText")
}

fn mtext_owned(owner: &str, layer: &str, str_: &str, x: f64, y: f64, height: f64, h: &mut Handles) -> String {
    pair(0, "MTEXT") + &pair(5, h.take()) + &pair(330, owner) + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbMText")
        + &pair(10, round(x, 3)) + &pair(20, round(y, 3)) + &pair(30, 0.0)
        + &pair(40, height) + &pair(71, 5)
        + &pair(1, str_.replace(['\r', '\n'], " "))
}

fn mtext(layer: &str, str_: &str, x: f64, y: f64, height: f64, h: &mut Handles) -> String {
    mtext_owned("1F", layer, str_, x, y, height, h)
}

fn hatch_solid(layer: &str, pts: &[[f64; 2]], h: &mut Handles) -> String {
    if pts.len() < 3 { return String::new(); }
    let mut s = pair(0, "HATCH") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbHatch")
        + &pair(10, 0.0) + &pair(20, 0.0) + &pair(30, 0.0)
        + &pair(210, 0.0) + &pair(220, 0.0) + &pair(230, 1.0)
        + &pair(2, "SOLID") + &pair(70, 1) + &pair(71, 0)
        + &pair(91, 1) + &pair(92, 3) + &pair(72, 0) + &pair(73, 1) + &pair(93, pts.len());
    for p in pts { s.push_str(&pair(10, round(p[0], 3))); s.push_str(&pair(20, round(p[1], 3))); }
    s + &pair(97, 0) + &pair(75, 1) + &pair(76, 1) + &pair(98, 0)
}

fn solid_tri(owner: &str, layer: &str, a: [f64; 2], b: [f64; 2], c: [f64; 2], h: &mut Handles) -> String {
    pair(0, "SOLID") + &pair(5, h.take()) + &pair(330, owner) + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbTrace")
        + &pair(10, round(a[0], 3)) + &pair(20, round(a[1], 3)) + &pair(30, 0.0)
        + &pair(11, round(b[0], 3)) + &pair(21, round(b[1], 3)) + &pair(31, 0.0)
        + &pair(12, round(c[0], 3)) + &pair(22, round(c[1], 3)) + &pair(32, 0.0)
        + &pair(13, round(c[0], 3)) + &pair(23, round(c[1], 3)) + &pair(33, 0.0)
}

#[derive(Clone, Debug)]
struct DimSpec { p1: [f64; 2], p2: [f64; 2], base: [f64; 2], angle: f64, text: String }

fn dim_block(i: usize, d: &DimSpec, br: &str, block_h: &str, end_h: &str, h: &mut Handles) -> String {
    let name = format!("*D{}", i + 1);
    let mut s = pair(0, "BLOCK") + &pair(5, block_h) + &pair(330, br) + &pair(100, "AcDbEntity") + &pair(8, "0") + &pair(100, "AcDbBlockBegin")
        + &pair(2, &name) + &pair(70, 1) + &pair(10, 0.0) + &pair(20, 0.0) + &pair(30, 0.0) + &pair(3, &name) + &pair(1, "");
    let bline = |a: [f64; 2], b: [f64; 2], h: &mut Handles| -> String {
        pair(0, "LINE") + &pair(5, h.take()) + &pair(330, br) + &pair(100, "AcDbEntity") + &pair(8, "0") + &pair(100, "AcDbLine")
            + &pair(10, round(a[0], 3)) + &pair(20, round(a[1], 3)) + &pair(30, 0.0)
            + &pair(11, round(b[0], 3)) + &pair(21, round(b[1], 3)) + &pair(31, 0.0)
    };
    let p1 = d.p1; let p2 = d.p2; let base = d.base;
    let pts: Vec<[f64; 2]>;
    if d.angle.abs() < 1e-6 {
        let y = base[1];
        s += &bline(p1, [p1[0], y], h);
        s += &bline(p2, [p2[0], y], h);
        s += &bline([p1[0], y], [p2[0], y], h);
        let dir = if p2[0] >= p1[0] { 1.0 } else { -1.0 };
        s += &solid_tri(br, "0", [p1[0], y], [p1[0] + dir * 250.0, y + 75.0], [p1[0] + dir * 250.0, y - 75.0], h);
        s += &solid_tri(br, "0", [p2[0], y], [p2[0] - dir * 250.0, y + 75.0], [p2[0] - dir * 250.0, y - 75.0], h);
        s += &mtext_owned(br, "0", &d.text, (p1[0] + p2[0]) * 0.5, y + 120.0, 160.0, h);
        pts = vec![[p1[0], y], p1, p2];
    } else {
        let x = base[0];
        s += &bline(p1, [x, p1[1]], h);
        s += &bline(p2, [x, p2[1]], h);
        s += &bline([x, p1[1]], [x, p2[1]], h);
        let dir = if p2[1] >= p1[1] { 1.0 } else { -1.0 };
        s += &solid_tri(br, "0", [x, p1[1]], [x + 75.0, p1[1] + dir * 250.0], [x - 75.0, p1[1] + dir * 250.0], h);
        s += &solid_tri(br, "0", [x, p2[1]], [x + 75.0, p2[1] - dir * 250.0], [x - 75.0, p2[1] - dir * 250.0], h);
        s += &mtext_owned(br, "0", &d.text, x - 160.0, (p1[1] + p2[1]) * 0.5, 160.0, h);
        pts = vec![[x, p1[1]], p1, p2];
    }
    for pt in pts {
        s += &(pair(0, "POINT") + &pair(5, h.take()) + &pair(330, br) + &pair(100, "AcDbEntity") + &pair(8, "Defpoints") + &pair(100, "AcDbPoint")
            + &pair(10, round(pt[0], 3)) + &pair(20, round(pt[1], 3)) + &pair(30, 0.0));
    }
    s + &pair(0, "ENDBLK") + &pair(5, end_h) + &pair(330, br) + &pair(100, "AcDbEntity") + &pair(8, "0") + &pair(100, "AcDbBlockEnd")
}

fn dimension(layer: &str, name: &str, d: &DimSpec, h: &mut Handles) -> String {
    let mid = if d.angle.abs() < 1e-6 { [(d.p1[0] + d.p2[0]) * 0.5, d.base[1]] } else { [d.base[0], (d.p1[1] + d.p2[1]) * 0.5] };
    pair(0, "DIMENSION") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer)
        + &pair(100, "AcDbDimension")
        + &pair(2, name) + &pair(3, "Standard")
        + &pair(10, round(d.base[0], 3)) + &pair(20, round(d.base[1], 3)) + &pair(30, 0.0)
        + &pair(11, round(mid[0], 3)) + &pair(21, round(mid[1], 3)) + &pair(31, 0.0)
        + &pair(70, 32) + &pair(71, 5) + &pair(1, "<>")
        + &pair(100, "AcDbAlignedDimension")
        + &pair(13, round(d.p1[0], 3)) + &pair(23, round(d.p1[1], 3)) + &pair(33, 0.0)
        + &pair(14, round(d.p2[0], 3)) + &pair(24, round(d.p2[1], 3)) + &pair(34, 0.0)
        + &pair(50, d.angle)
        + &pair(100, "AcDbRotatedDimension")
}

fn face3d(layer: &str, pts: &[[f64; 3]], h: &mut Handles) -> String {
    let p: Vec<[f64; 3]> = if pts.len() == 3 { vec![pts[0], pts[1], pts[2], pts[2]] } else { pts.to_vec() };
    let mut s = pair(0, "3DFACE") + &pair(5, h.take()) + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, layer) + &pair(100, "AcDbFace");
    let codes = [(10, 20, 30), (11, 21, 31), (12, 22, 32), (13, 23, 33)];
    for i in 0..4 {
        s.push_str(&pair(codes[i].0, round(p[i][0], 3)));
        s.push_str(&pair(codes[i].1, round(p[i][1], 3)));
        s.push_str(&pair(codes[i].2, round(p[i][2], 3)));
    }
    s + &pair(70, 0)
}

fn footprint_of_solid(solid: &Solid) -> Vec<[f64; 2]> {
    let b = solid_bounds(solid);
    vec![[b.min[0], b.min[1]], [b.max[0], b.min[1]], [b.max[0], b.max[1]], [b.min[0], b.max[1]]]
}

pub fn design_to_dxf(design: &Design, include_3d: bool, metadata: bool) -> String {
    let mut layers = design.layers.clone();
    let mut h = Handles::new();
    let mut ents = String::new();
    layers.entry("A-HATCH".into()).or_insert(Layer { color: "#9aa4b0".into(), visible: true });
    layers.entry("Defpoints".into()).or_insert(Layer { color: "#888888".into(), visible: true });
    layers.entry("A-ANNO".into()).or_insert(Layer { color: "#ffffff".into(), visible: true });
    let mut dims: Vec<DimSpec> = Vec::new();
    for el in &design.elements {
        if el.kind != "floor" { continue; }
        let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) else { continue; };
        let pts: Vec<[f64; 2]> = poly.iter().filter_map(|q| {
            let a = q.as_array()?;
            Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
        }).collect();
        if pts.len() < 3 { continue; }
        let minx = pts.iter().map(|p| p[0]).fold(f64::INFINITY, f64::min);
        let maxx = pts.iter().map(|p| p[0]).fold(f64::NEG_INFINITY, f64::max);
        let miny = pts.iter().map(|p| p[1]).fold(f64::INFINITY, f64::min);
        let maxy = pts.iter().map(|p| p[1]).fold(f64::NEG_INFINITY, f64::max);
        dims.push(DimSpec { p1: [minx, miny], p2: [maxx, miny], base: [minx, miny - 500.0], angle: 0.0, text: format!("{}", (maxx - minx).round()) });
        dims.push(DimSpec { p1: [minx, miny], p2: [minx, maxy], base: [minx - 500.0, miny], angle: 90.0, text: format!("{}", (maxy - miny).round()) });
    }
    let dim_handles: Vec<(String, String, String)> = dims.iter().map(|_| (h.take(), h.take(), h.take())).collect();
    let dim_br: Vec<String> = dim_handles.iter().map(|d| d.0.clone()).collect();
    for el in &design.elements {
        let layer = sanitize_layer(if el.layer.is_empty() { "0" } else { &el.layer });
        layers.entry(layer.clone()).or_insert(Layer { color: "#cccccc".into(), visible: true });
        match el.kind.as_str() {
            "wall" => {
                for s in &el.solids {
                    let pts: Vec<[f64; 2]> = s.vertices.iter().take(4).map(|v| [v[0], v[1]]).collect();
                    ents += &lwpolyline(&layer, &pts, true, 0.0, &mut h);
                }
                let p = &el.params;
                let start = param_v2(p, "start");
                let end = param_v2(p, "end");
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
                let dx = (end[0] - start[0]) / l;
                let dy = (end[1] - start[1]) / l;
                let thickness = param_f64(p, "thickness", 150.0);
                let px = -dy * thickness / 2.0;
                let py = dx * thickness / 2.0;
                if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                    for o in ops {
                        let off = param_f64(o, "offset", 0.0);
                        let w = param_f64(o, "width", 0.0);
                        let a = [start[0] + dx * off, start[1] + dy * off];
                        let b = [start[0] + dx * (off + w), start[1] + dy * (off + w)];
                        let op_layer = if param_str(o, "kind", "window") == "window" { "A-WINDOW" } else { "A-DOOR" };
                        layers.entry(op_layer.to_string()).or_insert(Layer { color: "#cccccc".into(), visible: true });
                        ents += &line(op_layer, [a[0] - px, a[1] - py, 0.0], [a[0] + px, a[1] + py, 0.0], &mut h);
                        ents += &line(op_layer, [b[0] - px, b[1] - py, 0.0], [b[0] + px, b[1] + py, 0.0], &mut h);
                    }
                }
            }
            "floor" => {
                if let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) {
                    let pts: Vec<[f64; 2]> = poly.iter().filter_map(|q| {
                        let a = q.as_array()?;
                        Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
                    }).collect();
                    ents += &hatch_solid("A-HATCH", &pts, &mut h);
                    ents += &lwpolyline(&layer, &pts, true, 0.0, &mut h);
                }
            }
            "column" => {
                let p = &el.params;
                let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
                let w = param_f64(p, "w", 300.0); let d = param_f64(p, "d", 300.0);
                ents += &lwpolyline(&layer, &[[x - w / 2.0, y - d / 2.0], [x + w / 2.0, y - d / 2.0], [x + w / 2.0, y + d / 2.0], [x - w / 2.0, y + d / 2.0]], true, 0.0, &mut h);
            }
            "beam" | "stair" | "asset" | "door" | "window" => {
                for s in &el.solids { ents += &lwpolyline(&layer, &footprint_of_solid(s), true, 0.0, &mut h); }
            }
            "roof" => {
                let p = &el.params;
                let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
                let w = param_f64(p, "w", 0.0); let d = param_f64(p, "d", 0.0);
                let ov = param_f64(p, "overhang", 0.0);
                let roof_pts = [[x - ov, y - ov], [x + w + ov, y - ov], [x + w + ov, y + d + ov], [x - ov, y + d + ov]];
                ents += &hatch_solid("A-HATCH", &roof_pts, &mut h);
                ents += &lwpolyline(&layer, &roof_pts, true, 0.0, &mut h);
            }
            "road" => {
                let p = &el.params;
                let cl: Vec<[f64; 2]> = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|q| [param_f64(q, "x", 0.0), param_f64(q, "y", 0.0)]).collect()).unwrap_or_default();
                ents += &lwpolyline(&layer, &cl, false, 0.0, &mut h);
                let width = param_f64(p, "width", 6000.0);
                for sign in [1.0, -1.0] {
                    let mut edge = Vec::new();
                    for i in 0..cl.len() {
                        let a = cl[i.saturating_sub(1)];
                        let b = cl[(i + 1).min(cl.len().saturating_sub(1))];
                        let dx = b[0] - a[0]; let dy = b[1] - a[1];
                        let l = dx.hypot(dy).max(1.0);
                        edge.push([cl[i][0] - (dy / l) * sign * width / 2.0, cl[i][1] + (dx / l) * sign * width / 2.0]);
                    }
                    ents += &lwpolyline(&layer, &edge, false, 0.0, &mut h);
                }
            }
            "polyline" => {
                let pts: Vec<[f64; 2]> = el.params.get("points").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| {
                    let a = q.as_array()?;
                    Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
                }).collect()).unwrap_or_default();
                ents += &lwpolyline(&layer, &pts, el.params.get("closed").and_then(|v| v.as_bool()).unwrap_or(false), 0.0, &mut h);
            }
            "label" => {
                let p = &el.params;
                ents += &mtext(&layer, param_str(p, "text", ""), param_f64(p, "x", 0.0), param_f64(p, "y", 0.0), 200.0, &mut h);
            }
            _ => {}
        }
        if include_3d {
            for s in &el.solids {
                for f in &s.faces {
                    if f.len() < 3 { continue; }
                    let pts: Vec<[f64; 3]> = f.iter().map(|&i| s.vertices[i]).collect();
                    ents += &face3d("SELM-3D", &pts, &mut h);
                }
            }
        }
    }
    for (i, d) in dims.iter().enumerate() {
        ents += &dimension("A-ANNO", &format!("*D{}", i + 1), d, &mut h);
    }
    if metadata {
        let meta_layer = "SELM-META";
        layers.entry(meta_layer.to_string()).or_insert(Layer { color: "#444444".into(), visible: true });
        let json = serde_json::to_string(design).unwrap_or_default();
        let chars: Vec<char> = json.chars().collect();
        let chunks: Vec<String> = chars.chunks(200).map(|c| c.iter().collect()).collect();
        for (i, chunk) in chunks.iter().enumerate() {
            ents += &text(meta_layer, &format!("SELM-META|{}|{}|{}", i, chunks.len(), chunk), 0.0, 0.0, 100.0, 0.0, &mut h);
        }
    }
    if include_3d { layers.entry("SELM-3D".into()).or_insert(Layer { color: "#cccccc".into(), visible: true }); }
    let all_solids: Vec<Solid> = design.elements.iter().flat_map(|e| e.solids.clone()).collect();
    let b = solids_bounds(&all_solids);
    let min_x = if b.min[0].is_finite() { b.min[0] } else { 0.0 };
    let min_y = if b.min[1].is_finite() { b.min[1] } else { 0.0 };
    let max_x = if b.max[0].is_finite() { b.max[0] } else { 10000.0 };
    let max_y = if b.max[1].is_finite() { b.max[1] } else { 10000.0 };
    let handseed = format!("{:X}", h.next + 0x100);
    let header = pair(0, "SECTION") + &pair(2, "HEADER")
        + &pair(9, "$ACADVER") + &pair(1, "AC1015")
        + &pair(9, "$INSUNITS") + &pair(70, 4)
        + &pair(9, "$MEASUREMENT") + &pair(70, 1)
        + &pair(9, "$HANDSEED") + &pair(5, handseed)
        + &pair(9, "$EXTMIN") + &pair(10, round(min_x, 2)) + &pair(20, round(min_y, 2)) + &pair(30, 0)
        + &pair(9, "$EXTMAX") + &pair(10, round(max_x, 2)) + &pair(20, round(max_y, 2)) + &pair(30, 0)
        + &pair(0, "ENDSEC");
    let classes = pair(0, "SECTION") + &pair(2, "CLASSES") + &pair(0, "ENDSEC");
    let tables = pair(0, "SECTION") + &pair(2, "TABLES")
        + &vport_table() + &ltype_table() + &layer_table(&layers, &mut h) + &style_table()
        + &(pair(0, "TABLE") + &pair(2, "VIEW") + &pair(5, "6") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 0) + &pair(0, "ENDTAB"))
        + &(pair(0, "TABLE") + &pair(2, "UCS") + &pair(5, "7") + &pair(330, "0") + &pair(100, "AcDbSymbolTable") + &pair(70, 0) + &pair(0, "ENDTAB"))
        + &appid_table() + &dimstyle_table() + &block_record_table(&dim_br)
        + &pair(0, "ENDSEC");
    let blocks = pair(0, "SECTION") + &pair(2, "BLOCKS")
        + &pair(0, "BLOCK") + &pair(5, "20") + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, "0") + &pair(100, "AcDbBlockBegin")
        + &pair(2, "*Model_Space") + &pair(70, 0) + &pair(10, 0.0) + &pair(20, 0.0) + &pair(30, 0.0) + &pair(3, "*Model_Space") + &pair(1, "")
        + &pair(0, "ENDBLK") + &pair(5, "22") + &pair(330, "1F") + &pair(100, "AcDbEntity") + &pair(8, "0") + &pair(100, "AcDbBlockEnd")
        + &pair(0, "BLOCK") + &pair(5, "21") + &pair(330, "1B") + &pair(100, "AcDbEntity") + &pair(67, 1) + &pair(8, "0") + &pair(100, "AcDbBlockBegin")
        + &pair(2, "*Paper_Space") + &pair(70, 0) + &pair(10, 0.0) + &pair(20, 0.0) + &pair(30, 0.0) + &pair(3, "*Paper_Space") + &pair(1, "")
        + &pair(0, "ENDBLK") + &pair(5, "23") + &pair(330, "1B") + &pair(100, "AcDbEntity") + &pair(67, 1) + &pair(8, "0") + &pair(100, "AcDbBlockEnd");
    let mut blocks = blocks;
    for (i, d) in dims.iter().enumerate() {
        let (br, bh, eh) = &dim_handles[i];
        blocks += &dim_block(i, d, br, bh, eh, &mut h);
    }
    let blocks = blocks + &pair(0, "ENDSEC");
    let entities = pair(0, "SECTION") + &pair(2, "ENTITIES") + &ents + &pair(0, "ENDSEC");
    let objects = pair(0, "SECTION") + &pair(2, "OBJECTS")
        + &pair(0, "DICTIONARY") + &pair(5, "C") + &pair(330, "0") + &pair(100, "AcDbDictionary") + &pair(281, 1) + &pair(3, "ACAD_GROUP") + &pair(350, "D")
        + &pair(0, "DICTIONARY") + &pair(5, "D") + &pair(330, "C") + &pair(100, "AcDbDictionary") + &pair(281, 1)
        + &pair(0, "ENDSEC");
    header + classes.as_str() + tables.as_str() + blocks.as_str() + entities.as_str() + objects.as_str() + pair(0, "EOF").as_str()
}

#[derive(Clone, Debug)]
pub struct DxfEntity {
    pub kind: String,
    pub data: BTreeMap<i32, String>,
    pub points: Vec<[f64; 2]>,
}

pub struct ParsedDxf {
    pub layers: BTreeMap<String, String>,
    pub entities: Vec<DxfEntity>,
}

pub fn parse_dxf(text: &str) -> ParsedDxf {
    let cleaned = text.replace('\r', "");
    let lines: Vec<&str> = cleaned.split('\n').collect();
    let mut pairs: Vec<(i32, String)> = Vec::new();
    let mut i = 0;
    while i + 1 < lines.len() {
        if let Ok(code) = lines[i].trim().parse::<i32>() {
            pairs.push((code, lines[i + 1].to_string()));
        }
        i += 2;
    }
    let mut layers = BTreeMap::new();
    let mut entities: Vec<DxfEntity> = Vec::new();
    let mut current: Option<DxfEntity> = None;
    let mut section = String::new();
    let mut idx = 0;
    let flush = |c: Option<DxfEntity>, section: &str, layers: &mut BTreeMap<String, String>, entities: &mut Vec<DxfEntity>| {
        if let Some(c) = c {
            if c.kind == "LAYER" && section == "TABLES" {
                layers.insert(c.data.get(&2).cloned().unwrap_or_else(|| "0".into()), c.data.get(&62).cloned().unwrap_or_else(|| "7".into()));
            } else if section == "ENTITIES" {
                entities.push(c);
            }
        }
    };
    while idx < pairs.len() {
        let (code, raw_value) = &pairs[idx];
        let value = &raw_value.trim().to_string();
        if *code == 0 && value == "SECTION" {
            flush(current.take(), &section, &mut layers, &mut entities);
            section = if idx + 1 < pairs.len() && pairs[idx + 1].0 == 2 { pairs[idx + 1].1.trim().to_string() } else { String::new() };
            idx += 2;
            continue;
        }
        if *code == 0 && value == "ENDSEC" {
            flush(current.take(), &section, &mut layers, &mut entities);
            section.clear();
            idx += 1;
            continue;
        }
        if *code == 0 && value == "EOF" {
            flush(current.take(), &section, &mut layers, &mut entities);
            break;
        }
        if *code == 0 {
            flush(current.take(), &section, &mut layers, &mut entities);
            current = Some(DxfEntity { kind: value.clone(), data: BTreeMap::new(), points: Vec::new() });
            idx += 1;
            continue;
        }
        if let Some(c) = current.as_mut() {
            if c.kind == "LWPOLYLINE" && *code == 10 {
                c.points.push([value.parse().unwrap_or(0.0), 0.0]);
            } else if c.kind == "LWPOLYLINE" && *code == 20 {
                if let Some(last) = c.points.last_mut() { last[1] = value.parse().unwrap_or(0.0); }
            } else if c.kind == "VERTEX" && *code == 10 {
                c.points.push([value.parse().unwrap_or(0.0), 0.0]);
            } else if c.kind == "VERTEX" && *code == 20 {
                if let Some(last) = c.points.last_mut() { last[1] = value.parse().unwrap_or(0.0); }
            } else if (c.kind == "TEXT" || c.kind == "MTEXT") && *code == 1 {
                c.data.insert(*code, raw_value.clone());
            } else {
                c.data.insert(*code, value.clone());
            }
        }
        idx += 1;
    }
    ParsedDxf { layers, entities }
}

pub fn design_from_dxf(text: &str) -> Result<Design, String> {
    let parsed = parse_dxf(text);
    // Try SELM-META metadata chunks first
    let mut chunks: Vec<(usize, usize, String)> = Vec::new();
    for e in &parsed.entities {
        if e.kind != "TEXT" { continue; }
        if e.data.get(&8).map(|s| s.as_str()) != Some("SELM-META") { continue; }
        let val = e.data.get(&1).cloned().unwrap_or_default();
        if !val.starts_with("SELM-META|") { continue; }
        let parts: Vec<&str> = val.splitn(4, '|').collect();
        if parts.len() == 4 {
            if let (Ok(i), Ok(t)) = (parts[1].parse::<usize>(), parts[2].parse::<usize>()) {
                chunks.push((i, t, parts[3].to_string()));
            }
        }
    }
    if !chunks.is_empty() {
        chunks.sort_by_key(|c| c.0);
        let total = chunks[0].1;
        if chunks.len() == total && chunks.iter().enumerate().all(|(i, c)| c.0 == i) {
            let json: String = chunks.iter().map(|c| c.2.as_str()).collect();
            if let Ok(d) = serde_json::from_str::<Design>(&json) {
                return Ok(d);
            }
        }
    }
    let mut design = create_design("Imported DXF");
    design.layers = BTreeMap::new();
    for (name, color) in &parsed.layers {
        design.layers.insert(name.clone(), Layer { color: format!("#{}", color), visible: true });
    }
    if !design.layers.contains_key("0") { design.layers.insert("0".into(), Layer { color: "#cccccc".into(), visible: true }); }
    let mut n = 0;
    for e in &parsed.entities {
        let layer = e.data.get(&8).cloned().unwrap_or_else(|| "0".into());
        if e.kind == "LINE" {
            n += 1;
            let x1 = e.data.get(&10).and_then(|v| v.parse().ok()).unwrap_or(0.0);
            let y1 = e.data.get(&20).and_then(|v| v.parse().ok()).unwrap_or(0.0);
            let x2 = e.data.get(&11).and_then(|v| v.parse().ok()).unwrap_or(0.0);
            let y2 = e.data.get(&21).and_then(|v| v.parse().ok()).unwrap_or(0.0);
            design.add_element(Element {
                id: String::new(), kind: "polyline".into(), name: format!("DXF Line {}", n), layer, material: None,
                params: json!({ "points": [[x1, y1], [x2, y2]], "closed": false }), solids: vec![],
            });
        } else if e.kind == "LWPOLYLINE" && e.points.len() >= 2 {
            n += 1;
            design.add_element(Element {
                id: String::new(), kind: "polyline".into(), name: format!("DXF Polyline {}", n), layer, material: None,
                params: json!({ "points": e.points, "closed": e.data.get(&70).map(|s| s == "1").unwrap_or(false) }), solids: vec![],
            });
        } else if e.kind == "TEXT" || e.kind == "MTEXT" {
            n += 1;
            design.add_element(Element {
                id: String::new(), kind: "label".into(), name: format!("DXF {} {}", if e.kind == "MTEXT" { "MText" } else { "Text" }, n), layer, material: None,
                params: json!({
                    "text": e.data.get(&1).cloned().unwrap_or_default(),
                    "x": e.data.get(&10).and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0),
                    "y": e.data.get(&20).and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0),
                    "z": e.data.get(&30).and_then(|v| v.parse::<f64>().ok()).unwrap_or(0.0),
                }), solids: vec![],
            });
        }
    }
    Ok(design)
}

pub fn dxf_entity_count(text: &str) -> usize {
    parse_dxf(text).entities.len()
}

pub fn dxf_to_json(text: &str) -> Result<Value, String> {
    let d = design_from_dxf(text)?;
    Ok(serde_json::to_value(d).map_err(|e| e.to_string())?)
}
