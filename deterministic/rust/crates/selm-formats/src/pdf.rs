//! Native vector PDF plot export (paperspace-style sheet with title block).
use std::collections::BTreeMap;
use selm_core::design::*;
use selm_core::math::*;
use selm_core::takeoff::compute_takeoff;
use crate::export::hex_to_rgb;

fn pdf_str(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '(' => out.push_str("\\("),
            ')' => out.push_str("\\)"),
            '\\' => out.push_str("\\\\"),
            c if (c as u32) < 32 || (c as u32) > 126 => out.push(' '),
            c => out.push(c),
        }
    }
    out
}

fn fmt(v: f64) -> String {
    if !v.is_finite() { return "0".into(); }
    let r = (v * 100.0).round() / 100.0;
    if (r - r.round()).abs() < 1e-9 { format!("{}", r.round() as i64) } else { format!("{:.2}", r) }
}

struct Canvas { ops: String }

impl Canvas {
    fn new() -> Self { Canvas { ops: String::with_capacity(16 * 1024) } }

    fn color_fill(&mut self, rgb: [f32; 3], _alpha: Option<f64>) {
        self.ops.push_str(&format!("{} {} {} rg\n", fmt(rgb[0] as f64), fmt(rgb[1] as f64), fmt(rgb[2] as f64)));
    }

    fn color_stroke(&mut self, rgb: [f32; 3]) {
        self.ops.push_str(&format!("{} {} {} RG\n", fmt(rgb[0] as f64), fmt(rgb[1] as f64), fmt(rgb[2] as f64)));
    }

    fn path(&mut self, pts: &[(f64, f64)], close: bool) {
        if pts.is_empty() { return; }
        self.ops.push_str(&format!("{} {} m\n", fmt(pts[0].0), fmt(pts[0].1)));
        for p in &pts[1..] { self.ops.push_str(&format!("{} {} l\n", fmt(p.0), fmt(p.1))); }
        if close { self.ops.push_str("h\n"); }
    }

    fn fill(&mut self, pts: &[(f64, f64)], rgb: [f32; 3]) {
        self.color_fill(rgb, None);
        self.path(pts, true);
        self.ops.push_str("f\n");
    }

    fn fill_alpha(&mut self, pts: &[(f64, f64)], rgb: [f32; 3], gs: &str) {
        self.color_fill(rgb, None);
        self.ops.push_str(&format!("/{} gs\n", gs));
        self.path(pts, true);
        self.ops.push_str("f\n/G0 gs\n");
    }

    fn hatch(&mut self, pts: &[(f64, f64)], rgb: [f32; 3], spacing: f64, lw: f64) {
        if pts.len() < 3 { return; }
        let mut min_x = f64::INFINITY; let mut max_x = f64::NEG_INFINITY;
        let mut min_y = f64::INFINITY; let mut max_y = f64::NEG_INFINITY;
        for p in pts {
            min_x = min_x.min(p.0); max_x = max_x.max(p.0);
            min_y = min_y.min(p.1); max_y = max_y.max(p.1);
        }
        let h = (max_y - min_y).max(1.0);
        self.ops.push_str("q\n");
        self.path(pts, true);
        self.ops.push_str("W n\n");
        self.color_stroke(rgb);
        self.ops.push_str(&format!("{} w\n[] 0 d\n", fmt(lw)));
        let mut d = min_x - h;
        while d < max_x {
            self.ops.push_str(&format!("{} {} m\n{} {} l\nS\n", fmt(d), fmt(min_y), fmt(d + h), fmt(max_y)));
            d += spacing;
        }
        self.ops.push_str("Q\n");
    }

    fn stroke(&mut self, pts: &[(f64, f64)], rgb: [f32; 3], lw: f64, close: bool, dash: Option<(f64, f64)>) {
        self.color_stroke(rgb);
        self.ops.push_str(&format!("{} w\n", fmt(lw)));
        match dash {
            Some((a, b)) => self.ops.push_str(&format!("[{} {}] 0 d\n", fmt(a), fmt(b))),
            None => self.ops.push_str("[] 0 d\n"),
        }
        self.path(pts, close);
        self.ops.push_str(if close { "S\n" } else { "S\n" });
        if dash.is_some() { self.ops.push_str("[] 0 d\n"); }
    }

    fn rect_fill(&mut self, x: f64, y: f64, w: f64, h: f64, rgb: [f32; 3]) {
        self.color_fill(rgb, None);
        self.ops.push_str(&format!("{} {} {} {} re f\n", fmt(x), fmt(y), fmt(w), fmt(h)));
    }

    fn rect_stroke(&mut self, x: f64, y: f64, w: f64, h: f64, rgb: [f32; 3], lw: f64) {
        self.color_stroke(rgb);
        self.ops.push_str(&format!("{} w\n{} {} {} {} re S\n", fmt(lw), fmt(x), fmt(y), fmt(w), fmt(h)));
    }

    fn line(&mut self, x1: f64, y1: f64, x2: f64, y2: f64, rgb: [f32; 3], lw: f64, dash: Option<(f64, f64)>) {
        self.stroke(&[(x1, y1), (x2, y2)], rgb, lw, false, dash);
    }

    /// anchor: 0 = left, 1 = center, 2 = right. font: "F1" Helvetica, "F2" Courier.
    fn text(&mut self, x: f64, y: f64, size: f64, rgb: [f32; 3], font: &str, s: &str, anchor: u8) {
        let approx = if font == "F2" { 0.6 } else { 0.5 } * size * s.len() as f64;
        let x = match anchor { 1 => x - approx * 0.5, 2 => x - approx, _ => x };
        self.color_fill(rgb, None);
        self.ops.push_str(&format!("BT /{} {} Tf {} {} Td ({}) Tj ET\n", font, fmt(size), fmt(x), fmt(y), pdf_str(s)));
    }
}

struct Bounds { min_x: f64, min_y: f64, max_x: f64, max_y: f64, w: f64, d: f64 }

fn plan_bounds(design: &Design) -> Bounds {
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    let mut add = |x: f64, y: f64| {
        if !x.is_finite() || !y.is_finite() { return; }
        if x < min_x { min_x = x; } if y < min_y { min_y = y; }
        if x > max_x { max_x = x; } if y > max_y { max_y = y; }
    };
    for el in &design.elements {
        if el.kind == "label" { add(param_f64(&el.params, "x", 0.0), param_f64(&el.params, "y", 0.0)); continue; }
        if el.kind == "road" {
            let w = param_f64(&el.params, "width", 6000.0);
            if let Some(cl) = el.params.get("centerline").and_then(|v| v.as_array()) {
                for p in cl { let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0); add(x - w / 2.0, y - w / 2.0); add(x + w / 2.0, y + w / 2.0); }
            }
        }
        if el.kind == "roof" {
            let p = &el.params;
            let ov = param_f64(p, "overhang", 0.0);
            let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
            add(x - ov, y - ov); add(x + param_f64(p, "w", 0.0) + ov, y + param_f64(p, "d", 0.0) + ov);
        }
        for s in &el.solids { for v in &s.vertices { add(v[0], v[1]); } }
    }
    if !min_x.is_finite() { return Bounds { min_x: 0.0, min_y: 0.0, max_x: 10000.0, max_y: 8000.0, w: 10000.0, d: 8000.0 }; }
    Bounds { min_x, min_y, max_x, max_y, w: max_x - min_x, d: max_y - min_y }
}

fn sheet_size(sheet: &str) -> (f64, f64, &'static str) {
    match sheet.to_uppercase().as_str() {
        "A2" => (1683.78, 1190.55, "A2"),
        "A4" => (841.89, 595.28, "A4"),
        _ => (1190.55, 841.89, "A3"),
    }
}

#[derive(Clone, Copy)]
struct SheetMeta { page: usize, total: usize }

impl SheetMeta {
    fn single() -> Self { SheetMeta { page: 1, total: 1 } }
    fn label(&self) -> String { format!("page {}/{}", self.page, self.total) }
}

fn truncate_chars(s: &str, max: usize) -> String {
    if s.chars().count() > max { format!("{}…", s.chars().take(max - 1).collect::<String>()) } else { s.to_string() }
}

/// Legend box (bottom-left): visible layer swatches with element counts, 3 columns.
fn draw_legend(c: &mut Canvas, design: &Design, x: f64, y: f64, w: f64, h: f64, ink: [f32; 3], muted: [f32; 3]) -> usize {
    c.rect_fill(x, y, w, h, [1.0, 1.0, 1.0]);
    c.rect_stroke(x, y, w, h, ink, 0.6);
    let mut counts: BTreeMap<&str, usize> = BTreeMap::new();
    for el in &design.elements { *counts.entry(el.layer.as_str()).or_insert(0) += 1; }
    let mut rows: Vec<(String, String, usize, bool)> = Vec::new();
    for (name, layer) in &design.layers {
        let n = counts.get(name.as_str()).copied().unwrap_or(0);
        rows.push((name.clone(), layer.color.clone(), n, layer.visible));
    }
    for (name, n) in &counts {
        if !design.layers.contains_key(*name) {
            rows.push((name.to_string(), "#9aa4b0".into(), *n, true));
        }
    }
    c.text(x + 8.0, y + h - 12.0, 7.5, ink, "F1", &format!("LEGEND · LAYERS ({})", rows.len()), 0);
    c.line(x + 8.0, y + h - 17.0, x + w - 8.0, y + h - 17.0, muted, 0.4, None);
    let cols = 3usize;
    let col_w = (w - 16.0) / cols as f64;
    let row_h = 10.5;
    let per_col = (((h - 26.0) / row_h).floor() as usize).max(1);
    let cap = per_col * cols;
    let shown = rows.len().min(cap);
    for (i, (name, color, n, visible)) in rows.iter().take(shown).enumerate() {
        let col = i / per_col;
        let row = i % per_col;
        let rx = x + 8.0 + col as f64 * col_w;
        let ry = y + h - 28.0 - row as f64 * row_h;
        let rgb = hex_to_rgb(color);
        if *visible {
            c.rect_fill(rx, ry, 9.0, 6.0, rgb);
            c.rect_stroke(rx, ry, 9.0, 6.0, ink, 0.3);
        } else {
            c.rect_stroke(rx, ry, 9.0, 6.0, muted, 0.3);
            c.line(rx, ry, rx + 9.0, ry + 6.0, muted, 0.3, None);
        }
        let label = truncate_chars(name, 12);
        let suffix = if *visible { format!(" {}", n) } else { format!(" {} off", n) };
        c.text(rx + 13.0, ry + 0.5, 6.5, if *visible { ink } else { muted }, "F2", &format!("{}{}", label, suffix), 0);
    }
    if rows.len() > shown {
        c.text(x + w - 8.0, y + 5.0, 6.5, muted, "F2", &format!("+{} more", rows.len() - shown), 2);
    }
    shown
}

struct TitleBlock<'a> {
    sheet_title: &'a str,
    paper: &'a str,
    scale_line: String,
    info_line: String,
    hash_line: String,
    right_lines: Vec<String>,
    footer_right: String,
}

fn draw_title_block(c: &mut Canvas, page_w: f64, margin: f64, design: &Design, ink: [f32; 3], muted: [f32; 3], tb: &TitleBlock) {
    let tb_w = 330.0;
    let tb_h = 104.0;
    let tb_x = page_w - margin - tb_w;
    let tb_y = margin;
    c.rect_fill(tb_x, tb_y, tb_w, tb_h, [1.0, 1.0, 1.0]);
    c.rect_stroke(tb_x, tb_y, tb_w, tb_h, ink, 1.0);
    c.line(tb_x, tb_y + tb_h - 26.0, tb_x + tb_w, tb_y + tb_h - 26.0, ink, 0.6, None);
    c.line(tb_x + tb_w * 0.62, tb_y, tb_x + tb_w * 0.62, tb_y + tb_h - 26.0, ink, 0.6, None);
    c.line(tb_x, tb_y + 24.0, tb_x + tb_w * 0.62, tb_y + 24.0, ink, 0.4, None);
    c.text(tb_x + 8.0, tb_y + tb_h - 18.0, 10.0, ink, "F1", &truncate_chars(&design.name, 30), 0);
    c.text(tb_x + 8.0, tb_y + tb_h - 38.0, 8.0, ink, "F1", tb.sheet_title, 0);
    c.text(tb_x + 8.0, tb_y + tb_h - 52.0, 8.0, muted, "F2", &format!("paper {}  ·  {}", tb.paper, tb.scale_line), 0);
    c.text(tb_x + 8.0, tb_y + tb_h - 66.0, 8.0, muted, "F2", &tb.info_line, 0);
    c.text(tb_x + 8.0, tb_y + 8.0, 7.5, muted, "F2", &tb.hash_line, 0);
    let rx = tb_x + tb_w * 0.62 + 8.0;
    c.text(rx, tb_y + tb_h - 17.0, 9.0, ink, "F1", "SELM Rust PDF plot", 0);
    for (i, line) in tb.right_lines.iter().take(5).enumerate() {
        c.text(rx, tb_y + tb_h - 30.0 - i as f64 * 12.0, 7.5, muted, "F2", line, 0);
    }
    c.text(rx, tb_y + 8.0, 7.5, muted, "F2", &tb.footer_right, 0);
}

fn build_plan_page(design: &Design, sheet: &str) -> (f64, f64, &'static str, String) {
    build_plan_page_meta(design, sheet, SheetMeta::single())
}

fn build_plan_page_meta(design: &Design, sheet: &str, meta: SheetMeta) -> (f64, f64, &'static str, String) {
    let (page_w, page_h, sheet_name) = sheet_size(sheet);
    let margin = 28.0;
    let tb_h = 104.0;
    let gap = 18.0;
    let draw_x0 = margin + 30.0;
    let draw_y0 = margin + tb_h + gap + 26.0;
    let draw_w = page_w - draw_x0 - margin - 14.0;
    let draw_h = page_h - draw_y0 - margin - 22.0;
    let b = plan_bounds(design);
    let scale = (draw_w / b.w.max(1.0)).min(draw_h / b.d.max(1.0));
    let ox = draw_x0 + (draw_w - b.w * scale) / 2.0;
    let oy = draw_y0 + (draw_h - b.d * scale) / 2.0;
    let px = |x: f64| ox + (x - b.min_x) * scale;
    let py = |y: f64| page_h - oy - (y - b.min_y) * scale;

    let ink = [0.12, 0.13, 0.15];
    let muted = [0.42, 0.45, 0.50];
    let grid_col = [0.90, 0.88, 0.84];
    let paper = [1.0, 0.99, 0.97];

    let mut c = Canvas::new();
    // paper
    c.rect_fill(0.0, 0.0, page_w, page_h, paper);
    // border
    c.rect_stroke(margin, margin, page_w - 2.0 * margin, page_h - 2.0 * margin, ink, 1.2);
    c.rect_stroke(margin + 4.0, margin + 4.0, page_w - 2.0 * margin - 8.0, page_h - 2.0 * margin - 8.0, muted, 0.4);

    // grid at 1000 mm
    let step = 1000.0;
    let mut gx = (b.min_x / step).floor() * step;
    while gx <= b.max_x + step {
        c.line(px(gx), py(b.min_y), px(gx), py(b.max_y), grid_col, 0.4, None);
        gx += step;
    }
    let mut gy = (b.min_y / step).floor() * step;
    while gy <= b.max_y + step {
        c.line(px(b.min_x), py(gy), px(b.max_x), py(gy), grid_col, 0.4, None);
        gy += step;
    }

    let order = ["floor", "road", "roof", "wall", "column", "beam", "stair", "asset", "door", "window", "polyline", "label"];
    let mut sorted: Vec<&Element> = design.elements.iter().collect();
    sorted.sort_by_key(|e| order.iter().position(|o| *o == e.kind).unwrap_or(99));
    for el in sorted {
        if el.kind == "sunlight" { continue; }
        let layer_visible = design.layers.get(&el.layer).map(|l| l.visible).unwrap_or(true);
        if !layer_visible { continue; }
        let mat = design.resolve_material(&el.material);
        let rgb = hex_to_rgb(&mat.color);
        match el.kind.as_str() {
            "floor" => {
                let poly = selm_core::design::param_v2_list(&el.params, "polygon");
                if poly.len() >= 3 {
                    let pts: Vec<(f64, f64)> = poly.iter().map(|p| (px(p[0]), py(p[1]))).collect();
                    c.fill_alpha(&pts, rgb, "GA22");
                    c.stroke(&pts, rgb, 0.9, true, None);
                }
            }
            "road" => {
                let p = &el.params;
                let cl: Vec<[f64; 2]> = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|q| [param_f64(q, "x", 0.0), param_f64(q, "y", 0.0)]).collect()).unwrap_or_default();
                if cl.len() >= 2 {
                    let width_mm = param_f64(p, "width", 6000.0);
                    let mut left = Vec::new(); let mut right = Vec::new();
                    for i in 0..cl.len() {
                        let a = cl[i.saturating_sub(1)];
                        let bb = cl[(i + 1).min(cl.len() - 1)];
                        let dx = bb[0] - a[0]; let dy = bb[1] - a[1];
                        let l = dx.hypot(dy).max(1.0);
                        let nx = -dy / l; let ny = dx / l;
                        left.push([cl[i][0] + nx * width_mm / 2.0, cl[i][1] + ny * width_mm / 2.0]);
                        right.push([cl[i][0] - nx * width_mm / 2.0, cl[i][1] - ny * width_mm / 2.0]);
                    }
                    let mut poly: Vec<(f64, f64)> = left.iter().map(|q| (px(q[0]), py(q[1]))).collect();
                    poly.extend(right.iter().rev().map(|q| (px(q[0]), py(q[1]))));
                    c.fill_alpha(&poly, rgb, "GA88");
                    let lpts: Vec<(f64, f64)> = left.iter().map(|q| (px(q[0]), py(q[1]))).collect();
                    let rpts: Vec<(f64, f64)> = right.iter().map(|q| (px(q[0]), py(q[1]))).collect();
                    c.stroke(&lpts, [0.55, 0.60, 0.68], 0.8, false, None);
                    c.stroke(&rpts, [0.55, 0.60, 0.68], 0.8, false, None);
                    let cpts: Vec<(f64, f64)> = cl.iter().map(|q| (px(q[0]), py(q[1]))).collect();
                    c.stroke(&cpts, [0.94, 0.75, 0.25], 0.8, false, Some((6.0, 4.0)));
                }
            }
            "roof" => {
                let p = &el.params;
                let ov = param_f64(p, "overhang", 0.0);
                let x0 = param_f64(p, "x", 0.0) - ov; let y0 = param_f64(p, "y", 0.0) - ov;
                let x1 = param_f64(p, "x", 0.0) + param_f64(p, "w", 0.0) + ov;
                let y1 = param_f64(p, "y", 0.0) + param_f64(p, "d", 0.0) + ov;
                c.stroke(&[(px(x0), py(y0)), (px(x1), py(y0)), (px(x1), py(y1)), (px(x0), py(y1))], rgb, 1.0, true, Some((4.0, 3.0)));
            }
            "wall" => {
                for s in &el.solids {
                    if s.vertices.len() < 4 { continue; }
                    let pts: Vec<(f64, f64)> = s.vertices.iter().take(4).map(|v| (px(v[0]), py(v[1]))).collect();
                    c.fill(&pts, rgb);
                    c.stroke(&pts, [1.0, 1.0, 1.0], 0.35, true, None);
                }
                let p = &el.params;
                let start = param_v2(p, "start"); let end = param_v2(p, "end");
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end)).max(1.0);
                let dx = (end[0] - start[0]) / l; let dy = (end[1] - start[1]) / l;
                let thickness = param_f64(p, "thickness", 150.0);
                let nx = -dy * thickness / 2.0; let ny = dx * thickness / 2.0;
                if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                    for o in ops {
                        let off = param_f64(o, "offset", 0.0); let w = param_f64(o, "width", 0.0);
                        let a = [start[0] + dx * off, start[1] + dy * off];
                        let bpt = [start[0] + dx * (off + w), start[1] + dy * (off + w)];
                        let col = if param_str(o, "kind", "window") == "window" { [0.35, 0.58, 0.78] } else { [0.94, 0.75, 0.25] };
                        c.line(px(a[0] - nx), py(a[1] - ny), px(a[0] + nx), py(a[1] + ny), col, 1.2, None);
                        c.line(px(bpt[0] - nx), py(bpt[1] - ny), px(bpt[0] + nx), py(bpt[1] + ny), col, 1.2, None);
                        c.line(px(a[0]), py(a[1]), px(bpt[0]), py(bpt[1]), col, 0.6, Some((2.0, 1.5)));
                    }
                }
            }
            "column" | "beam" | "stair" | "asset" | "door" | "window" => {
                for s in &el.solids {
                    if s.vertices.len() < 4 { continue; }
                    let pts: Vec<(f64, f64)> = s.vertices.iter().take(4).map(|v| (px(v[0]), py(v[1]))).collect();
                    c.fill_alpha(&pts, rgb, "GA75");
                    c.stroke(&pts, ink, 0.35, true, None);
                }
            }
            "polyline" => {
                let pts: Vec<(f64, f64)> = selm_core::design::param_v2_list(&el.params, "points").iter().map(|p| (px(p[0]), py(p[1]))).collect();
                let closed = el.params.get("closed").and_then(|v| v.as_bool()).unwrap_or(false);
                if pts.len() >= 2 { c.stroke(&pts, rgb, 0.9, closed, None); }
            }
            "label" => {
                let p = &el.params;
                let fs = (220.0 * scale).clamp(7.0, 16.0);
                c.text(px(param_f64(p, "x", 0.0)), py(param_f64(p, "y", 0.0)) - fs * 0.35, fs, ink, "F1", param_str(p, "text", ""), 1);
            }
            _ => {}
        }
    }

    // overall dimensions
    let dim_y = py(b.min_y) - 16.0;
    c.line(px(b.min_x), dim_y, px(b.max_x), dim_y, muted, 0.5, None);
    c.line(px(b.min_x), dim_y - 4.0, px(b.min_x), dim_y + 4.0, muted, 0.5, None);
    c.line(px(b.max_x), dim_y - 4.0, px(b.max_x), dim_y + 4.0, muted, 0.5, None);
    c.text((px(b.min_x) + px(b.max_x)) / 2.0, dim_y + 4.0, 8.0, muted, "F1", &format!("{:.2} m", b.w / 1000.0), 1);
    let dim_x = px(b.min_x) - 14.0;
    c.line(dim_x, py(b.min_y), dim_x, py(b.max_y), muted, 0.5, None);
    c.line(dim_x - 4.0, py(b.min_y), dim_x + 4.0, py(b.min_y), muted, 0.5, None);
    c.line(dim_x - 4.0, py(b.max_y), dim_x + 4.0, py(b.max_y), muted, 0.5, None);
    c.text(dim_x - 10.0, (py(b.min_y) + py(b.max_y)) / 2.0, 8.0, muted, "F1", &format!("{:.2} m", b.d / 1000.0), 1);

    // scale bar (1 m increments, up to 5 m)
    let bar_x = draw_x0;
    let bar_y = draw_y0 - 14.0;
    let one_m = 1000.0 * scale;
    let segs = 5;
    for i in 0..segs {
        let x = bar_x + i as f64 * one_m;
        let col = if i % 2 == 0 { ink } else { [1.0, 1.0, 1.0] };
        c.rect_fill(x, bar_y, one_m, 5.0, col);
        c.rect_stroke(x, bar_y, one_m, 5.0, ink, 0.4);
    }
    c.text(bar_x, bar_y - 10.0, 7.5, muted, "F2", &format!("0   1   {} m  ·  plot 1:{:.0}", segs, 25.4 / (72.0 * scale)), 0);

    // north arrow (top-right)
    {
        let nx = page_w - margin - 74.0;
        let ny = page_h - margin - 58.0;
        c.fill(&[(nx, ny + 24.0), (nx - 9.0, ny + 6.0), (nx, ny + 12.0), (nx + 9.0, ny + 6.0)], ink);
        c.text(nx, ny - 8.0, 9.0, ink, "F1", "N", 1);
    }

    // header
    c.text(draw_x0, page_h - margin - 26.0, 15.0, ink, "F1", &design.name, 0);
    let counts: Vec<(String, usize)> = {
        let mut m: Vec<(String, usize)> = Vec::new();
        for el in &design.elements {
            if let Some(e) = m.iter_mut().find(|(k, _)| *k == el.kind) { e.1 += 1; } else { m.push((el.kind.clone(), 1)); }
        }
        m.sort_by(|a, b| a.0.cmp(&b.0));
        m
    };
    let counts_str: Vec<String> = counts.iter().map(|(k, n)| format!("{} {}", k, n)).collect();
    c.text(draw_x0, page_h - margin - 40.0, 8.0, muted, "F2", &format!("SELM Deterministic Rust plot · sheet {} landscape · {} · 1 unit = 1 mm · {}", sheet_name, meta.label(), counts_str.join(" · ")), 0);

    // legend (bottom-left) + title block (bottom-right)
    draw_legend(&mut c, design, margin + 10.0, margin + 8.0, 300.0, tb_h - 16.0, ink, muted);
    let tk = compute_takeoff(design);
    draw_title_block(&mut c, page_w, margin, design, ink, muted, &TitleBlock {
        sheet_title: "SHEET: PLAN",
        paper: sheet_name,
        scale_line: format!("1:{:.0}  ·  rev v{}", 25.4 / (72.0 * scale), design.version),
        info_line: format!("size {:.2} x {:.2} m  ·  {}", b.w / 1000.0, b.d / 1000.0, meta.label()),
        hash_line: format!("hash {}  ·  units mm  ·  north up", design.hash().chars().take(10).collect::<String>()),
        right_lines: vec![
            format!("elements {}", design.elements.len()),
            format!("layers {}", design.layers.len()),
            format!("solids {}", design.elements.iter().map(|e| e.solids.len()).sum::<usize>()),
            format!("floor {:.2} m2", tk.totals.floor_area_m2),
            format!("wall {:.1} m2", tk.totals.wall_area_m2),
        ],
        footer_right: format!("sheet {} · plan", sheet_name),
    });

    (page_w, page_h, sheet_name, c.ops)
}

fn build_axon_page_meta(design: &Design, sheet: &str, meta: SheetMeta) -> (f64, f64, &'static str, String) {
    let (page_w, page_h, sheet_name) = sheet_size(sheet);
    let margin = 28.0;
    let tb_h = 104.0;
    let ink = [0.12, 0.13, 0.15];
    let muted = [0.42, 0.45, 0.50];
    let paper = [1.0, 0.99, 0.97];
    let mut c = Canvas::new();
    c.rect_fill(0.0, 0.0, page_w, page_h, paper);
    c.rect_stroke(margin, margin, page_w - 2.0 * margin, page_h - 2.0 * margin, ink, 1.2);
    c.rect_stroke(margin + 4.0, margin + 4.0, page_w - 2.0 * margin - 8.0, page_h - 2.0 * margin - 8.0, muted, 0.4);

    let cos30 = 30.0f64.to_radians().cos();
    let sin30 = 30.0f64.to_radians().sin();
    let iso = |v: [f64; 3]| -> (f64, f64, f64) {
        let sx = (v[0] - v[1]) * cos30;
        let sy = (v[0] + v[1]) * sin30 - v[2];
        let depth = (v[0] + v[1] + v[2]) / 3.0_f64.sqrt();
        (sx, sy, depth)
    };
    let light = {
        let l = [0.45f64, 0.35, 0.82];
        let n = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt();
        [l[0] / n, l[1] / n, l[2] / n]
    };
    struct Face { pts: Vec<(f64, f64)>, depth: f64, rgb: [f32; 3] }
    let mut faces: Vec<Face> = Vec::new();
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    for el in &design.elements {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if !design.layers.get(&el.layer).map(|l| l.visible).unwrap_or(true) { continue; }
        let mat = design.resolve_material(&el.material);
        let base = hex_to_rgb(&mat.color);
        for s in &el.solids {
            for f in &s.faces {
                if f.len() < 3 { continue; }
                let mut pts: Vec<(f64, f64)> = Vec::new();
                let mut depth = 0.0;
                for &vi in f {
                    let v = s.vertices[vi];
                    let (sx, sy, d) = iso(v);
                    pts.push((sx, sy));
                    depth += d;
                    if sx < min_x { min_x = sx; } if sy < min_y { min_y = sy; }
                    if sx > max_x { max_x = sx; } if sy > max_y { max_y = sy; }
                }
                depth /= f.len() as f64;
                let a = s.vertices[f[0]]; let b = s.vertices[f[1]]; let cc = s.vertices[f[2]];
                let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
                let v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
                let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                let nl = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt().max(1e-9);
                let ndl = ((n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / nl).abs();
                let view_dot = (n[0] + n[1] + n[2]) / (nl * 3.0_f64.sqrt());
                if view_dot <= 0.0 { continue; }
                let k = 0.42 + 0.58 * ndl;
                let rgb = [(base[0] as f64 * k).min(1.0) as f32, (base[1] as f64 * k).min(1.0) as f32, (base[2] as f64 * k).min(1.0) as f32];
                faces.push(Face { pts, depth, rgb });
            }
        }
    }
    if !min_x.is_finite() { return (page_w, page_h, sheet_name, c.ops); }
    let draw_x0 = margin + 30.0;
    let draw_y0 = margin + tb_h + 18.0 + 26.0;
    let draw_w = page_w - draw_x0 - margin - 14.0;
    let draw_h = page_h - draw_y0 - margin - 30.0;
    let scale = (draw_w / (max_x - min_x).max(1.0)).min(draw_h / (max_y - min_y).max(1.0));
    let ox = draw_x0 + (draw_w - (max_x - min_x) * scale) / 2.0;
    let oy = draw_y0 + (draw_h - (max_y - min_y) * scale) / 2.0;
    faces.sort_by(|a, b| a.depth.partial_cmp(&b.depth).unwrap_or(std::cmp::Ordering::Equal));
    for f in &faces {
        let scr: Vec<(f64, f64)> = f.pts.iter().map(|p| (ox + (p.0 - min_x) * scale, oy + (p.1 - min_y) * scale)).collect();
        c.fill(&scr, f.rgb);
        c.stroke(&scr, [0.10, 0.10, 0.10], 0.25, true, None);
    }
    c.text(draw_x0, page_h - margin - 26.0, 15.0, ink, "F1", &design.name, 0);
    c.text(draw_x0, page_h - margin - 40.0, 8.0, muted, "F2", &format!("SELM Deterministic Rust plot · sheet {} landscape · {} · isometric axon (30°) · {} faces · 1 unit = 1 mm", sheet_name, meta.label(), faces.len()), 0);
    draw_legend(&mut c, design, margin + 10.0, margin + 8.0, 300.0, tb_h - 16.0, ink, muted);
    draw_title_block(&mut c, page_w, margin, design, ink, muted, &TitleBlock {
        sheet_title: "SHEET: AXONOMETRIC",
        paper: sheet_name,
        scale_line: format!("isometric  ·  rev v{}", design.version),
        info_line: format!("faces {}  ·  solids {}  ·  {}", faces.len(), design.elements.iter().map(|e| e.solids.len()).sum::<usize>(), meta.label()),
        hash_line: format!("hash {}  ·  units mm", design.hash().chars().take(10).collect::<String>()),
        right_lines: vec![
            format!("elements {}", design.elements.len()),
            format!("layers {}", design.layers.len()),
            format!("solids {}", design.elements.iter().map(|e| e.solids.len()).sum::<usize>()),
            format!("floor {:.2} m2", compute_takeoff(design).totals.floor_area_m2),
        ],
        footer_right: format!("sheet {} · axon", sheet_name),
    });
    (page_w, page_h, sheet_name, c.ops)
}

fn elev_dirs(dir: &str) -> ([f64; 3], [f64; 3], &'static str) {
    match dir.to_lowercase().as_str() {
        "right" | "elev-right" => ([-1.0, 0.0, 0.0], [0.0, 1.0, 0.0], "RIGHT"),
        "left" | "elev-left" => ([1.0, 0.0, 0.0], [0.0, -1.0, 0.0], "LEFT"),
        "back" | "elev-back" => ([0.0, -1.0, 0.0], [-1.0, 0.0, 0.0], "BACK"),
        _ => ([0.0, 1.0, 0.0], [1.0, 0.0, 0.0], "FRONT"),
    }
}

fn build_elev_page_meta(design: &Design, sheet: &str, dir: &str, meta: SheetMeta) -> (f64, f64, &'static str, String) {
    let (page_w, page_h, sheet_name) = sheet_size(sheet);
    let (fwd, hv, label) = elev_dirs(dir);
    let margin = 28.0;
    let tb_h = 104.0;
    let ink = [0.12, 0.13, 0.15];
    let muted = [0.42, 0.45, 0.50];
    let paper = [1.0, 0.99, 0.97];
    let mut c = Canvas::new();
    c.rect_fill(0.0, 0.0, page_w, page_h, paper);
    c.rect_stroke(margin, margin, page_w - 2.0 * margin, page_h - 2.0 * margin, ink, 1.2);
    c.rect_stroke(margin + 4.0, margin + 4.0, page_w - 2.0 * margin - 8.0, page_h - 2.0 * margin - 8.0, muted, 0.4);

    let viewer = [-fwd[0], -fwd[1], -fwd[2]];
    let light = {
        let l = [viewer[0] * 0.55 + 0.30, viewer[1] * 0.55 + 0.22, 0.72];
        let n = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt().max(1e-9);
        [l[0] / n, l[1] / n, l[2] / n]
    };
    struct Face { pts: Vec<(f64, f64)>, depth: f64, rgb: [f32; 3] }
    let mut faces: Vec<Face> = Vec::new();
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    for el in &design.elements {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if el.layer == "A-FURN" || el.layer == "C-ROAD" { continue; }
        if !design.layers.get(&el.layer).map(|l| l.visible).unwrap_or(true) { continue; }
        let mat = design.resolve_material(&el.material);
        let base = hex_to_rgb(&mat.color);
        for s in &el.solids {
            for f in &s.faces {
                if f.len() < 3 { continue; }
                let a = s.vertices[f[0]]; let b = s.vertices[f[1]]; let cc = s.vertices[f[2]];
                let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
                let v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
                let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                let nl = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt().max(1e-9);
                let facing = (n[0] * viewer[0] + n[1] * viewer[1] + n[2] * viewer[2]) / nl;
                if facing <= 1e-6 { continue; }
                let mut pts: Vec<(f64, f64)> = Vec::new();
                let mut depth = 0.0;
                for &vi in f {
                    let vv = s.vertices[vi];
                    let sx = vv[0] * hv[0] + vv[1] * hv[1] + vv[2] * hv[2];
                    let sy = vv[2];
                    pts.push((sx, sy));
                    depth += vv[0] * viewer[0] + vv[1] * viewer[1] + vv[2] * viewer[2];
                    if sx < min_x { min_x = sx; } if sy < min_y { min_y = sy; }
                    if sx > max_x { max_x = sx; } if sy > max_y { max_y = sy; }
                }
                depth /= f.len() as f64;
                let bias = match el.kind.as_str() {
                    "floor" | "road" => -1.0e6,
                    "roof" => -5.0e5,
                    _ => 0.0,
                };
                depth += bias;
                let ndl = ((n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / nl).abs();
                let k = 0.46 + 0.54 * ndl;
                let rgb = [(base[0] as f64 * k).min(1.0) as f32, (base[1] as f64 * k).min(1.0) as f32, (base[2] as f64 * k).min(1.0) as f32];
                faces.push(Face { pts, depth, rgb });
            }
        }
    }
    if !min_x.is_finite() { return (page_w, page_h, sheet_name, c.ops); }
    let draw_x0 = margin + 44.0;
    let draw_y0 = margin + tb_h + 18.0 + 30.0;
    let draw_w = page_w - draw_x0 - margin - 16.0;
    let draw_h = page_h - draw_y0 - margin - 34.0;
    let scale = (draw_w / (max_x - min_x).max(1.0)).min(draw_h / (max_y - min_y).max(1.0));
    let ox = draw_x0 + (draw_w - (max_x - min_x) * scale) / 2.0;
    let oy = draw_y0 + (draw_h - (max_y - min_y) * scale) / 2.0;

    let gi = margin + 30.0;
    let gw = page_w - gi - margin - 12.0;
    let ground = (oy + (0.0 - min_y) * scale).clamp(margin + tb_h + 40.0, page_h - margin - 60.0);

    faces.sort_by(|a, b| a.depth.partial_cmp(&b.depth).unwrap_or(std::cmp::Ordering::Equal));
    for f in &faces {
        let scr: Vec<(f64, f64)> = f.pts.iter().map(|p| (ox + (p.0 - min_x) * scale, oy + (p.1 - min_y) * scale)).collect();
        c.fill(&scr, f.rgb);
        c.stroke(&scr, [0.10, 0.10, 0.10], 0.2, true, None);
    }

    c.line(gi, ground, gi + gw, ground, [0.55, 0.40, 0.28], 1.4, None);
    for i in 0..=40 {
        let gx = gi + gw * (i as f64 / 40.0);
        c.line(gx, ground, gx - 6.0, ground - 5.0, [0.62, 0.48, 0.34], 0.4, None);
    }

    let draw_bottom = oy.min(ground) - 12.0;
    let dim_y = draw_bottom - 6.0;
    c.line(ox, dim_y, ox + (max_x - min_x) * scale, dim_y, muted, 0.5, None);
    c.line(ox, dim_y - 4.0, ox, dim_y + 4.0, muted, 0.5, None);
    c.line(ox + (max_x - min_x) * scale, dim_y - 4.0, ox + (max_x - min_x) * scale, dim_y + 4.0, muted, 0.5, None);
    c.text(ox + (max_x - min_x) * scale / 2.0, dim_y + 4.0, 8.0, muted, "F1", &format!("{:.2} m", (max_x - min_x) / 1000.0), 1);
    let dim_x = ox - 16.0;
    let top_y = oy + (max_y - min_y) * scale;
    let base_y = oy;
    c.line(dim_x, base_y, dim_x, top_y, muted, 0.5, None);
    c.line(dim_x - 4.0, base_y, dim_x + 4.0, base_y, muted, 0.5, None);
    c.line(dim_x - 4.0, top_y, dim_x + 4.0, top_y, muted, 0.5, None);
    c.text(dim_x - 8.0, (base_y + top_y) / 2.0, 8.0, muted, "F1", &format!("{:.2} m", (max_y - min_y) / 1000.0), 1);

    let one_m = 1000.0 * scale;
    let bar_x = draw_x0;
    let bar_y = (dim_y - 22.0).max(margin + 26.0);
    for i in 0..5 {
        let x = bar_x + i as f64 * one_m;
        let col = if i % 2 == 0 { ink } else { [1.0, 1.0, 1.0] };
        c.rect_fill(x, bar_y, one_m, 5.0, col);
        c.rect_stroke(x, bar_y, one_m, 5.0, ink, 0.4);
    }
    c.text(bar_x, bar_y - 10.0, 7.5, muted, "F2", &format!("0   1   5 m  ·  plot 1:{:.0}", 25.4 / (72.0 * scale)), 0);

    c.text(draw_x0, page_h - margin - 26.0, 15.0, ink, "F1", &design.name, 0);
    c.text(draw_x0, page_h - margin - 40.0, 8.0, muted, "F2", &format!("SELM Deterministic Rust plot · sheet {} landscape · {} · {} elevation (orthographic) · {} faces · 1 unit = 1 mm", sheet_name, meta.label(), label, faces.len()), 0);

    draw_legend(&mut c, design, margin + 10.0, margin + 8.0, 300.0, tb_h - 16.0, ink, muted);
    draw_title_block(&mut c, page_w, margin, design, ink, muted, &TitleBlock {
        sheet_title: &format!("SHEET: ELEVATION {}", label),
        paper: sheet_name,
        scale_line: format!("ortho  ·  rev v{}", design.version),
        info_line: format!("width {:.2} m  ·  height {:.2} m  ·  {}", (max_x - min_x) / 1000.0, (max_y - min_y) / 1000.0, meta.label()),
        hash_line: format!("hash {}  ·  units mm  ·  north up", design.hash().chars().take(10).collect::<String>()),
        right_lines: vec![
            format!("elements {}", design.elements.len()),
            format!("layers {}", design.layers.len()),
            format!("solids {}", design.elements.iter().map(|e| e.solids.len()).sum::<usize>()),
            format!("faces {}", faces.len()),
        ],
        footer_right: format!("sheet {} · elev {}", sheet_name, label.to_lowercase()),
    });
    (page_w, page_h, sheet_name, c.ops)
}

fn build_section_page_meta(design: &Design, sheet: &str, axis: &str, meta: SheetMeta) -> (f64, f64, &'static str, String) {
    let (page_w, page_h, sheet_name) = sheet_size(sheet);
    let is_b = axis.to_lowercase().contains('b');
    let (label, cut_axis, hv, viewer): (&str, [f64; 3], [f64; 3], [f64; 3]) = if is_b {
        ("B-B", [1.0, 0.0, 0.0], [0.0, 1.0, 0.0], [-1.0, 0.0, 0.0])
    } else {
        ("A-A", [0.0, 1.0, 0.0], [1.0, 0.0, 0.0], [0.0, -1.0, 0.0])
    };
    let margin = 28.0;
    let tb_h = 104.0;
    let ink = [0.12, 0.13, 0.15];
    let muted = [0.42, 0.45, 0.50];
    let paper = [1.0, 0.99, 0.97];
    let mut c = Canvas::new();
    c.rect_fill(0.0, 0.0, page_w, page_h, paper);
    c.rect_stroke(margin, margin, page_w - 2.0 * margin, page_h - 2.0 * margin, ink, 1.2);
    c.rect_stroke(margin + 4.0, margin + 4.0, page_w - 2.0 * margin - 8.0, page_h - 2.0 * margin - 8.0, muted, 0.4);

    // cut plane at the middle of the building extent along the cut axis
    let mut lo = f64::INFINITY; let mut hi = f64::NEG_INFINITY;
    for el in &design.elements {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if el.layer == "A-FURN" || el.layer == "C-ROAD" { continue; }
        for s in &el.solids {
            for v in &s.vertices {
                let t = v[0] * cut_axis[0] + v[1] * cut_axis[1] + v[2] * cut_axis[2];
                lo = lo.min(t); hi = hi.max(t);
            }
        }
    }
    if !lo.is_finite() { return (page_w, page_h, sheet_name, c.ops); }
    // pick the cut position that slices the most structural faces (walls/floors/roof)
    let mut cut = (lo + hi) / 2.0;
    let mut best_hits = 0usize;
    let steps = 48;
    for i in 10..39 {
        let cand = lo + (hi - lo) * (i as f64 / steps as f64);
        let mut hits = 0usize;
        for el in &design.elements {
            if !matches!(el.kind.as_str(), "wall" | "floor" | "roof" | "column" | "beam") { continue; }
            for s in &el.solids {
                for f in &s.faces {
                    if f.len() < 3 { continue; }
                    let mut f_lo = f64::INFINITY; let mut f_hi = f64::NEG_INFINITY;
                    for &vi in f {
                        let vv = s.vertices[vi];
                        let t = vv[0] * cut_axis[0] + vv[1] * cut_axis[1] + vv[2] * cut_axis[2];
                        f_lo = f_lo.min(t); f_hi = f_hi.max(t);
                    }
                    if f_lo < cand && f_hi > cand { hits += 1; }
                }
            }
        }
        if hits > best_hits { best_hits = hits; cut = cand; }
    }

    let light = {
        let l = [viewer[0] * 0.55 + 0.30, viewer[1] * 0.55 + 0.22, 0.72];
        let n = (l[0] * l[0] + l[1] * l[1] + l[2] * l[2]).sqrt().max(1e-9);
        [l[0] / n, l[1] / n, l[2] / n]
    };
    struct Face { pts: Vec<(f64, f64)>, depth: f64, rgb: [f32; 3], cut: bool }
    let mut faces: Vec<Face> = Vec::new();
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    for el in &design.elements {
        if el.kind == "label" || el.kind == "sunlight" { continue; }
        if el.layer == "A-FURN" || el.layer == "C-ROAD" { continue; }
        if !design.layers.get(&el.layer).map(|l| l.visible).unwrap_or(true) { continue; }
        let mat = design.resolve_material(&el.material);
        let base = hex_to_rgb(&mat.color);
        for s in &el.solids {
            // cross-section polygon: intersect the cut plane with the solid's edges
            let mut sec: Vec<(f64, f64)> = Vec::new();
            for f in &s.faces {
                if f.len() < 3 { continue; }
                for k in 0..f.len() {
                    let va = s.vertices[f[k]];
                    let vb = s.vertices[f[(k + 1) % f.len()]];
                    let ta = va[0] * cut_axis[0] + va[1] * cut_axis[1] + va[2] * cut_axis[2] - cut;
                    let tb = vb[0] * cut_axis[0] + vb[1] * cut_axis[1] + vb[2] * cut_axis[2] - cut;
                    if (ta > 0.0 && tb < 0.0) || (ta < 0.0 && tb > 0.0) {
                        let t = ta / (ta - tb);
                        let px = va[0] + (vb[0] - va[0]) * t;
                        let py = va[1] + (vb[1] - va[1]) * t;
                        let pz = va[2] + (vb[2] - va[2]) * t;
                        let sx = px * hv[0] + py * hv[1] + pz * hv[2];
                        if !sec.iter().any(|q| (q.0 - sx).abs() < 0.5 && (q.1 - pz).abs() < 0.5) {
                            sec.push((sx, pz));
                        }
                    }
                }
            }
            if sec.len() >= 3 {
                // convex hull (monotone chain) — robust against duplicate/unsorted edge hits
                sec.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal).then(a.1.partial_cmp(&b.1).unwrap_or(std::cmp::Ordering::Equal)));
                let cross = |o: (f64, f64), a: (f64, f64), b: (f64, f64)| (a.0 - o.0) * (b.1 - o.1) - (a.1 - o.1) * (b.0 - o.0);
                let mut lower: Vec<(f64, f64)> = Vec::new();
                for &q in &sec {
                    while lower.len() >= 2 && cross(lower[lower.len() - 2], lower[lower.len() - 1], q) <= 0.0 { lower.pop(); }
                    lower.push(q);
                }
                let mut upper: Vec<(f64, f64)> = Vec::new();
                for &q in sec.iter().rev() {
                    while upper.len() >= 2 && cross(upper[upper.len() - 2], upper[upper.len() - 1], q) <= 0.0 { upper.pop(); }
                    upper.push(q);
                }
                lower.pop(); upper.pop();
                lower.extend(upper);
                sec = lower;
                for q in &sec {
                    if q.0 < min_x { min_x = q.0; } if q.1 < min_y { min_y = q.1; }
                    if q.0 > max_x { max_x = q.0; } if q.1 > max_y { max_y = q.1; }
                }
                let bias = match el.kind.as_str() {
                    "floor" | "road" => -1.0e6,
                    "roof" => -5.0e5,
                    _ => 0.0,
                };
                faces.push(Face { pts: sec, depth: -cut + bias + 1.0, rgb: [0.62, 0.60, 0.57], cut: true });
            }
            for f in &s.faces {
                if f.len() < 3 { continue; }
                let a = s.vertices[f[0]]; let b = s.vertices[f[1]]; let cc = s.vertices[f[2]];
                let u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
                let v = [cc[0] - a[0], cc[1] - a[1], cc[2] - a[2]];
                let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
                let nl = (n[0] * n[0] + n[1] * n[1] + n[2] * n[2]).sqrt().max(1e-9);
                let mut f_lo = f64::INFINITY;
                for &vi in f {
                    let vv = s.vertices[vi];
                    let t = vv[0] * cut_axis[0] + vv[1] * cut_axis[1] + vv[2] * cut_axis[2];
                    f_lo = f_lo.min(t);
                }
                if f_lo < cut { continue; }
                let facing = (n[0] * viewer[0] + n[1] * viewer[1] + n[2] * viewer[2]) / nl;
                if facing <= 1e-6 { continue; }
                let mut pts: Vec<(f64, f64)> = Vec::new();
                let mut depth = 0.0;
                for &vi in f {
                    let vv = s.vertices[vi];
                    let sx = vv[0] * hv[0] + vv[1] * hv[1] + vv[2] * hv[2];
                    let sy = vv[2];
                    pts.push((sx, sy));
                    depth += vv[0] * viewer[0] + vv[1] * viewer[1] + vv[2] * viewer[2];
                    if sx < min_x { min_x = sx; } if sy < min_y { min_y = sy; }
                    if sx > max_x { max_x = sx; } if sy > max_y { max_y = sy; }
                }
                depth /= f.len() as f64;
                let ndl = ((n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / nl).abs();
                let k = 0.46 + 0.54 * ndl;
                let rgb = [(base[0] as f64 * k).min(1.0) as f32, (base[1] as f64 * k).min(1.0) as f32, (base[2] as f64 * k).min(1.0) as f32];
                let bias = match el.kind.as_str() {
                    "floor" | "road" => -1.0e6,
                    "roof" => -5.0e5,
                    _ => 0.0,
                };
                faces.push(Face { pts, depth: depth + bias, rgb, cut: false });
            }
        }
    }
    if !min_x.is_finite() { return (page_w, page_h, sheet_name, c.ops); }
    let draw_x0 = margin + 44.0;
    let draw_y0 = margin + tb_h + 18.0 + 30.0;
    let draw_w = page_w - draw_x0 - margin - 16.0;
    let draw_h = page_h - draw_y0 - margin - 34.0;
    let scale = (draw_w / (max_x - min_x).max(1.0)).min(draw_h / (max_y - min_y).max(1.0));
    let ox = draw_x0 + (draw_w - (max_x - min_x) * scale) / 2.0;
    let oy = draw_y0 + (draw_h - (max_y - min_y) * scale) / 2.0;
    let ground = (oy + (0.0 - min_y) * scale).clamp(margin + tb_h + 40.0, page_h - margin - 60.0);

    faces.sort_by(|a, b| a.depth.partial_cmp(&b.depth).unwrap_or(std::cmp::Ordering::Equal));
    for f in &faces {
        let scr: Vec<(f64, f64)> = f.pts.iter().map(|p| (ox + (p.0 - min_x) * scale, oy + (p.1 - min_y) * scale)).collect();
        c.fill(&scr, f.rgb);
        if f.cut {
            c.hatch(&scr, [0.16, 0.16, 0.18], 4.0, 0.45);
            c.stroke(&scr, [0.08, 0.08, 0.10], 0.6, true, None);
        } else {
            c.stroke(&scr, [0.10, 0.10, 0.10], 0.2, true, None);
        }
    }

    let gi = margin + 30.0;
    let gw = page_w - gi - margin - 12.0;
    c.line(gi, ground, gi + gw, ground, [0.55, 0.40, 0.28], 1.4, None);
    for i in 0..=40 {
        let gx = gi + gw * (i as f64 / 40.0);
        c.line(gx, ground, gx - 6.0, ground - 5.0, [0.62, 0.48, 0.34], 0.4, None);
    }

    let draw_bottom = oy.min(ground) - 12.0;
    let dim_y = draw_bottom - 6.0;
    c.line(ox, dim_y, ox + (max_x - min_x) * scale, dim_y, muted, 0.5, None);
    c.line(ox, dim_y - 4.0, ox, dim_y + 4.0, muted, 0.5, None);
    c.line(ox + (max_x - min_x) * scale, dim_y - 4.0, ox + (max_x - min_x) * scale, dim_y + 4.0, muted, 0.5, None);
    c.text(ox + (max_x - min_x) * scale / 2.0, dim_y + 4.0, 8.0, muted, "F1", &format!("{:.2} m", (max_x - min_x) / 1000.0), 1);
    let dim_x = ox - 16.0;
    let top_y = oy + (max_y - min_y) * scale;
    let base_y = oy;
    c.line(dim_x, base_y, dim_x, top_y, muted, 0.5, None);
    c.line(dim_x - 4.0, base_y, dim_x + 4.0, base_y, muted, 0.5, None);
    c.line(dim_x - 4.0, top_y, dim_x + 4.0, top_y, muted, 0.5, None);
    c.text(dim_x - 8.0, (base_y + top_y) / 2.0, 8.0, muted, "F1", &format!("{:.2} m", (max_y - min_y) / 1000.0), 1);

    let one_m = 1000.0 * scale;
    let bar_x = draw_x0;
    let bar_y = (dim_y - 22.0).max(margin + 26.0);
    for i in 0..5 {
        let x = bar_x + i as f64 * one_m;
        let col = if i % 2 == 0 { ink } else { [1.0, 1.0, 1.0] };
        c.rect_fill(x, bar_y, one_m, 5.0, col);
        c.rect_stroke(x, bar_y, one_m, 5.0, ink, 0.4);
    }
    c.text(bar_x, bar_y - 10.0, 7.5, muted, "F2", &format!("0   1   5 m  ·  plot 1:{:.0}", 25.4 / (72.0 * scale)), 0);

    c.text(draw_x0, page_h - margin - 26.0, 15.0, ink, "F1", &design.name, 0);
    c.text(draw_x0, page_h - margin - 40.0, 8.0, muted, "F2", &format!("SELM Deterministic Rust plot · sheet {} landscape · {} · section {} (cut at {:.2} m) · {} faces · 1 unit = 1 mm", sheet_name, meta.label(), label, cut / 1000.0, faces.len()), 0);

    draw_legend(&mut c, design, margin + 10.0, margin + 8.0, 300.0, tb_h - 16.0, ink, muted);
    draw_title_block(&mut c, page_w, margin, design, ink, muted, &TitleBlock {
        sheet_title: &format!("SHEET: SECTION {}", label),
        paper: sheet_name,
        scale_line: format!("section  ·  rev v{}", design.version),
        info_line: format!("cut {:.2} m  ·  {} faces  ·  {}", cut / 1000.0, faces.len(), meta.label()),
        hash_line: format!("hash {}  ·  units mm  ·  north up", design.hash().chars().take(10).collect::<String>()),
        right_lines: vec![
            format!("elements {}", design.elements.len()),
            format!("layers {}", design.layers.len()),
            format!("solids {}", design.elements.iter().map(|e| e.solids.len()).sum::<usize>()),
            format!("cut faces {}", faces.iter().filter(|f| f.cut).count()),
        ],
        footer_right: format!("sheet {} · section {}", sheet_name, label.to_lowercase()),
    });
    (page_w, page_h, sheet_name, c.ops)
}

fn sheet_entry(key: &str) -> (&'static str, &'static str) {
    match key {
        "plan" => ("A-101", "FLOOR PLAN"),
        "axon" | "iso" => ("A-102", "AXONOMETRIC"),
        "elev-front" | "front" => ("A-201", "ELEVATION FRONT"),
        "elev-right" | "right" => ("A-202", "ELEVATION RIGHT"),
        "elev-back" | "back" => ("A-203", "ELEVATION BACK"),
        "elev-left" | "left" => ("A-204", "ELEVATION LEFT"),
        "section-a" => ("A-301", "SECTION A-A"),
        "section-b" => ("A-302", "SECTION B-B"),
        _ if key.starts_with("elev") => ("A-201", "ELEVATION"),
        _ if key.starts_with("section") || key.starts_with("potongan") => ("A-301", "SECTION A-A"),
        _ => ("A-101", "FLOOR PLAN"),
    }
}

fn is_index_key(key: &str) -> bool {
    matches!(key, "index" | "daftar" | "sheets" | "sheet-index")
}

fn build_index_page_meta(design: &Design, sheet: &str, meta: SheetMeta, entries: &[(String, String, usize)]) -> (f64, f64, &'static str, String) {
    let (page_w, page_h, sheet_name) = sheet_size(sheet);
    let margin = 28.0;
    let tb_h = 104.0;
    let ink = [0.12, 0.13, 0.15];
    let muted = [0.42, 0.45, 0.50];
    let paper = [1.0, 0.99, 0.97];
    let mut c = Canvas::new();
    c.rect_fill(0.0, 0.0, page_w, page_h, paper);
    c.rect_stroke(margin, margin, page_w - 2.0 * margin, page_h - 2.0 * margin, ink, 1.2);
    c.rect_stroke(margin + 4.0, margin + 4.0, page_w - 2.0 * margin - 8.0, page_h - 2.0 * margin - 8.0, muted, 0.4);

    c.text(margin + 34.0, page_h - margin - 30.0, 18.0, ink, "F1", "DRAWING INDEX", 0);
    c.text(margin + 34.0, page_h - margin - 46.0, 8.0, muted, "F2", &format!("SELM Deterministic Rust plot · sheet {} landscape · {} · {} sheets · 1 unit = 1 mm", sheet_name, meta.label(), entries.len()), 0);

    let tx = margin + 34.0;
    let tw = page_w - 2.0 * margin - 68.0;
    let row_h = 17.0;
    let cols = [0.14, 0.50, 0.20, 0.16];
    let col_x = |i: usize| -> f64 {
        let mut acc = 0.0;
        for k in 0..i { acc += cols[k]; }
        tx + tw * acc
    };
    let mut y = page_h - margin - 78.0;
    c.rect_fill(tx, y - row_h, tw, row_h, [0.94, 0.93, 0.90]);
    c.rect_stroke(tx, y - row_h, tw, row_h, ink, 0.5);
    c.text(col_x(0) + 6.0, y - 12.0, 8.0, ink, "F1", "SHEET", 0);
    c.text(col_x(1) + 6.0, y - 12.0, 8.0, ink, "F1", "TITLE", 0);
    c.text(col_x(2) + 6.0, y - 12.0, 8.0, ink, "F1", "PAPER", 0);
    c.text(col_x(3) + 6.0, y - 12.0, 8.0, ink, "F1", "PAGE", 0);
    y -= row_h;
    for (code, title, page_no) in entries {
        if y - row_h < margin + tb_h + 14.0 { break; }
        c.rect_stroke(tx, y - row_h, tw, row_h, muted, 0.35);
        for i in 1..cols.len() {
            let x = col_x(i);
            c.line(x, y, x, y - row_h, muted, 0.35, None);
        }
        c.text(col_x(0) + 6.0, y - 12.0, 8.0, ink, "F2", code, 0);
        c.text(col_x(1) + 6.0, y - 12.0, 8.0, ink, "F1", title, 0);
        c.text(col_x(2) + 6.0, y - 12.0, 8.0, muted, "F2", sheet_name, 0);
        c.text(col_x(3) + 6.0, y - 12.0, 8.0, muted, "F2", &format!("{}/{}", page_no, meta.total), 0);
        y -= row_h;
    }

    draw_legend(&mut c, design, margin + 10.0, margin + 8.0, 300.0, tb_h - 16.0, ink, muted);
    let tk = compute_takeoff(design);
    draw_title_block(&mut c, page_w, margin, design, ink, muted, &TitleBlock {
        sheet_title: "SHEET: DRAWING INDEX",
        paper: sheet_name,
        scale_line: format!("index  ·  rev v{}", design.version),
        info_line: format!("{} sheets  ·  {}", entries.len(), meta.label()),
        hash_line: format!("hash {}  ·  units mm", design.hash().chars().take(10).collect::<String>()),
        right_lines: vec![
            format!("elements {}", design.elements.len()),
            format!("layers {}", design.layers.len()),
            format!("solids {}", design.elements.iter().map(|e| e.solids.len()).sum::<usize>()),
            format!("floor {:.2} m2", tk.totals.floor_area_m2),
            format!("wall {:.1} m2", tk.totals.wall_area_m2),
        ],
        footer_right: format!("sheet {} · index", sheet_name),
    });
    (page_w, page_h, sheet_name, c.ops)
}

fn write_pdf_pages(pages: &[(f64, f64, String)]) -> Vec<u8> {
    let mut out: Vec<u8> = Vec::new();
    let mut offsets: Vec<usize> = Vec::new();
    out.extend_from_slice(b"%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
    let push_obj = |out: &mut Vec<u8>, offsets: &mut Vec<usize>, body: &[u8]| {
        offsets.push(out.len());
        out.extend_from_slice(format!("{} 0 obj\n", offsets.len()).as_bytes());
        out.extend_from_slice(body);
        out.extend_from_slice(b"\nendobj\n");
    };
    let n_pages = pages.len();
    let page_ids: Vec<usize> = (0..n_pages).map(|i| 10 + i * 2).collect();
    let kids: Vec<String> = page_ids.iter().map(|id| format!("{} 0 R", id)).collect();
    push_obj(&mut out, &mut offsets, b"<< /Type /Catalog /Pages 2 0 R >>");
    push_obj(&mut out, &mut offsets, format!("<< /Type /Pages /Kids [{}] /Count {} >>", kids.join(" "), n_pages).as_bytes());
    push_obj(&mut out, &mut offsets, b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    push_obj(&mut out, &mut offsets, b"<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
    push_obj(&mut out, &mut offsets, b"<< /Type /ExtGState /ca 0.22 /CA 0.22 >>");
    push_obj(&mut out, &mut offsets, b"<< /Type /ExtGState /ca 0.88 /CA 0.88 >>");
    push_obj(&mut out, &mut offsets, b"<< /Type /ExtGState /ca 0.75 /CA 0.75 >>");
    push_obj(&mut out, &mut offsets, b"<< /Type /ExtGState /ca 1 /CA 1 >>");
    push_obj(&mut out, &mut offsets, b"<< /Producer (SELM Deterministic Rust PDF plot) /Creator (selm-rs) >>");
    for (i, (w, h, content)) in pages.iter().enumerate() {
        let pid = page_ids[i];
        let cid = pid + 1;
        let body = format!(
            "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {} {}] /Contents {} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /ExtGState << /G0 8 0 R /GA22 5 0 R /GA88 6 0 R /GA75 7 0 R >> >> >>",
            fmt(*w), fmt(*h), cid
        );
        push_obj(&mut out, &mut offsets, body.as_bytes());
        let sb = format!("<< /Length {} >>\nstream\n{}\nendstream", content.len(), content);
        push_obj(&mut out, &mut offsets, sb.as_bytes());
    }
    let xref_pos = out.len();
    let n = offsets.len() + 1;
    out.extend_from_slice(format!("xref\n0 {}\n", n).as_bytes());
    out.extend_from_slice(b"0000000000 65535 f \n");
    for off in &offsets { out.extend_from_slice(format!("{:010} 00000 n \n", off).as_bytes()); }
    out.extend_from_slice(format!("trailer\n<< /Size {} /Root 1 0 R /Info 9 0 R >>\nstartxref\n{}\n%%EOF\n", n, xref_pos).as_bytes());
    out
}

pub fn plot_pdf_pages(design: &Design, sheet: &str, pages: &[&str]) -> Result<Vec<u8>, String> {
    let mut out_pages: Vec<(f64, f64, String)> = Vec::new();
    let total = pages.len().max(1);
    let keys: Vec<String> = pages.iter().map(|p| p.to_lowercase()).collect();
    let entries: Vec<(String, String, usize)> = keys.iter().enumerate().map(|(i, k)| {
        let (code, title) = if is_index_key(k) { ("A-001", "DRAWING INDEX") } else { sheet_entry(k) };
        (code.to_string(), title.to_string(), i + 1)
    }).collect();
    for (i, key) in keys.iter().enumerate() {
        let meta = SheetMeta { page: i + 1, total };
        let (w, h, _, content) = if is_index_key(key) {
            build_index_page_meta(design, sheet, meta, &entries)
        } else if key == "axon" || key == "iso" {
            build_axon_page_meta(design, sheet, meta)
        } else if key.starts_with("elev") {
            build_elev_page_meta(design, sheet, key, meta)
        } else if key.starts_with("section") || key.starts_with("potongan") {
            build_section_page_meta(design, sheet, key, meta)
        } else {
            build_plan_page_meta(design, sheet, meta)
        };
        out_pages.push((w, h, content));
    }
    if out_pages.is_empty() {
        let (w, h, _, content) = build_plan_page(design, sheet);
        out_pages.push((w, h, content));
    }
    Ok(write_pdf_pages(&out_pages))
}

pub fn plot_pdf(design: &Design, sheet: &str) -> Result<Vec<u8>, String> {
    plot_pdf_pages(design, sheet, &["plan", "axon"])
}


#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plot_pdf_has_valid_structure() {
        let design = selm_core::parametric::demo_design();
        let pdf = plot_pdf(&design, "A3").expect("pdf");
        let all = String::from_utf8_lossy(&pdf).to_string();
        assert!(all.starts_with("%PDF-1.4"));
        assert!(all.contains("/Type /Page"));
        assert!(all.contains("(N) Tj"), "north arrow label missing");
        assert!(all.contains("xref"));
        assert!(all.contains("startxref"));
        assert!(pdf.windows(5).any(|w| w == b"%%EOF"));
        assert!(pdf.len() > 8000, "pdf too small: {}", pdf.len());
        let a4 = plot_pdf(&design, "A4").expect("a4");
        assert!(a4.len() > 4000);
        assert_ne!(pdf.len(), a4.len());
    }

    #[test]
    fn elevation_pages_match_page_count() {
        let design = selm_core::parametric::demo_design();
        let one = plot_pdf_pages(&design, "A3", &["elev-front"]).expect("front");
        let all = plot_pdf_pages(&design, "A3", &["plan", "axon", "elev-front", "elev-right"]).expect("all");
        let text = String::from_utf8_lossy(&all).to_string();
        assert!(text.contains("/Count 4"), "expected 4 pages");
        assert!(text.contains("SHEET: ELEVATION FRONT"));
        assert!(text.contains("SHEET: ELEVATION RIGHT"));
        assert!(all.len() > one.len());
        assert!(String::from_utf8_lossy(&one).contains("/Count 1"));
    }

    #[test]
    fn section_pages_render_cut_and_hatch() {
        let design = selm_core::parametric::demo_design();
        let a = plot_pdf_pages(&design, "A3", &["section-a"]).expect("section a");
        let text = String::from_utf8_lossy(&a).to_string();
        assert!(text.contains("SHEET: SECTION A-A"));
        assert!(text.contains("W n"), "hatch clip path missing");
        assert!(text.contains("/Count 1"));
        let b = plot_pdf_pages(&design, "A3", &["section-b"]).expect("section b");
        assert!(String::from_utf8_lossy(&b).contains("SHEET: SECTION B-B"));
        let set = plot_pdf_pages(&design, "A3", &["plan", "axon", "elev-front", "section-a"]).expect("set");
        assert!(String::from_utf8_lossy(&set).contains("/Count 4"));
    }

    #[test]
    fn pdf_legend_and_title_block_kop() {
        let design = selm_core::parametric::demo_design();
        let set = plot_pdf_pages(&design, "A3", &["plan", "axon", "elev-front", "section-a"]).expect("set");
        let text = String::from_utf8_lossy(&set).to_string();
        assert!(text.contains("/Count 4"));
        assert_eq!(text.matches("LEGEND").count(), 4, "legend must be on every page");
        assert_eq!(text.matches("LAYERS").count(), 4);
        assert!(text.contains("A-WALL"), "layer swatch label missing");
        assert!(text.contains("A-ROOF"));
        assert!(text.contains("C-ROAD"));
        assert!(text.contains(&format!("rev v{}", design.version)), "revision in title block");
        assert!(text.contains("units mm"));
        assert!(text.contains("north up"));
        assert!(text.contains("page 1/4"));
        assert!(text.contains("page 4/4"));
        let single = plot_pdf_pages(&design, "A3", &["plan"]).expect("plan");
        let one = String::from_utf8_lossy(&single).to_string();
        assert!(one.contains("page 1/1"));
        assert!(one.contains("LEGEND"));
        let (_, _, _, ops) = build_elev_page_meta(&design, "A3", "elev-front", SheetMeta::single());
        assert!(ops.contains("LEGEND"));
        assert!(ops.contains("SHEET: ELEVATION FRONT"));
    }

    #[test]
    fn index_page_lists_sheet_set() {
        let design = selm_core::parametric::demo_design();
        let pdf = plot_pdf_pages(&design, "A3", &["index", "plan", "axon", "elev-front", "section-a"]).expect("set");
        let text = String::from_utf8_lossy(&pdf).to_string();
        assert!(text.contains("/Count 5"));
        assert!(text.contains("SHEET: DRAWING INDEX"));
        assert!(text.contains("A-001"));
        assert!(text.contains("FLOOR PLAN"));
        assert!(text.contains("ELEVATION FRONT"));
        assert!(text.contains("SECTION A-A"));
        assert!(text.contains("page 1/5"));
        assert!(text.contains("page 5/5"));
        assert!(text.contains("LEGEND"));
        let single = plot_pdf_pages(&design, "A3", &["index"]).expect("index");
        let s = String::from_utf8_lossy(&single).to_string();
        assert!(s.contains("DRAWING INDEX"));
        assert!(s.contains("page 1/1"));
    }

    #[test]
    fn elevation_ground_line_spans_sheet() {
        let design = selm_core::parametric::demo_design();
        let (_, _page_h, _, ops) = build_elev_page_meta(&design, "A3", "elev-front", SheetMeta::single());
        let marker = "0.55 0.40 0.28 RG";
        let at = ops.find(marker).expect("ground stroke missing");
        let after = &ops[at + marker.len()..];
        let first_line = after.lines().find(|l| l.ends_with(" m")).expect("ground move op");
        let x: f64 = first_line.split_whitespace().next().unwrap().parse().unwrap();
        assert!(x > 0.0 && x < 1200.0, "ground line starts at x={:.1} inside the sheet", x);
        let (_, _ph, _, back) = build_elev_page_meta(&design, "A3", "elev-back", SheetMeta::single());
        let bat = back.find(marker).expect("back ground missing");
        let bx: f64 = back[bat + marker.len()..].lines().find(|l| l.ends_with(" m")).unwrap()
            .split_whitespace().next().unwrap().parse().unwrap();
        assert!(bx > 0.0 && bx < 1200.0, "back ground line starts at x={:.1}", bx);
    }
}

