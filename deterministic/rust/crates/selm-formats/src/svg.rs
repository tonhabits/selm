use selm_core::design::*;
use selm_core::math::*;
use crate::export::hex_to_rgb;

fn esc(s: &str) -> String {
    s.replace('&', "&amp;").replace('<', "&lt;").replace('>', "&gt;").replace('"', "&quot;")
}

struct PlanBounds { min_x: f64, min_y: f64, max_x: f64, max_y: f64, w: f64, d: f64 }

fn plan_bounds(design: &Design) -> PlanBounds {
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    let mut add = |x: f64, y: f64| {
        if !x.is_finite() || !y.is_finite() { return; }
        if x < min_x { min_x = x; } if y < min_y { min_y = y; }
        if x > max_x { max_x = x; } if y > max_y { max_y = y; }
    };
    for el in &design.elements {
        if el.kind == "label" {
            add(param_f64(&el.params, "x", 0.0), param_f64(&el.params, "y", 0.0));
            continue;
        }
        if el.kind == "road" {
            let w = param_f64(&el.params, "width", 6000.0);
            if let Some(cl) = el.params.get("centerline").and_then(|v| v.as_array()) {
                for p in cl {
                    let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
                    add(x - w / 2.0, y - w / 2.0); add(x + w / 2.0, y + w / 2.0);
                }
            }
        }
        if el.kind == "roof" {
            let p = &el.params;
            let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
            let w = param_f64(p, "w", 0.0); let d = param_f64(p, "d", 0.0); let ov = param_f64(p, "overhang", 0.0);
            add(x - ov, y - ov); add(x + w + ov, y + d + ov);
        }
        for s in &el.solids { for v in &s.vertices { add(v[0], v[1]); } }
    }
    if !min_x.is_finite() { return PlanBounds { min_x: 0.0, min_y: 0.0, max_x: 10000.0, max_y: 8000.0, w: 10000.0, d: 8000.0 }; }
    PlanBounds { min_x, min_y, max_x, max_y, w: max_x - min_x, d: max_y - min_y }
}

pub fn render_plan_svg(design: &Design, width: f64, height: f64, dark: bool) -> String {
    let pad = 70.0;
    let bg = if dark { "#0d1117" } else { "#f7f5f0" };
    let ink = if dark { "#e6edf3" } else { "#1f2328" };
    let muted = if dark { "#8b949e" } else { "#6b7280" };
    let grid_col = if dark { "#1c2430" } else { "#e5e0d5" };
    let b = plan_bounds(design);
    let scale = ((width - pad * 2.0) / b.w.max(1.0)).min((height - pad * 2.0) / b.d.max(1.0));
    let ox = pad + (width - pad * 2.0 - b.w * scale) / 2.0;
    let oy = pad + (height - pad * 2.0 - b.d * scale) / 2.0;
    let x_of = |x: f64| round(ox + (x - b.min_x) * scale, 2);
    let y_of = |y: f64| round(height - oy - (y - b.min_y) * scale, 2);
    let mut parts: Vec<String> = Vec::new();
    parts.push(format!("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{}\" height=\"{}\" viewBox=\"0 0 {} {}\" font-family=\"ui-monospace, SFMono-Regular, Menlo, Consolas, monospace\">", width, height, width, height));
    parts.push(format!("<rect width=\"{}\" height=\"{}\" fill=\"{}\"/>", width, height, bg));
    let step = 1000.0;
    parts.push(format!("<g stroke=\"{}\" stroke-width=\"1\">", grid_col));
    let mut x = (b.min_x / step).floor() * step;
    while x <= b.max_x + step {
        parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_of(x), y_of(b.min_y), x_of(x), y_of(b.max_y)));
        x += step;
    }
    let mut y = (b.min_y / step).floor() * step;
    while y <= b.max_y + step {
        parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_of(b.min_x), y_of(y), x_of(b.max_x), y_of(y)));
        y += step;
    }
    parts.push("</g>".into());
    let order = ["floor", "road", "roof", "wall", "column", "beam", "stair", "asset", "door", "window", "polyline", "label"];
    let mut sorted: Vec<&Element> = design.elements.iter().collect();
    sorted.sort_by_key(|e| order.iter().position(|o| *o == e.kind).unwrap_or(99));
    for el in sorted {
        let mat = design.resolve_material(&el.material);
        let attr = format!(" class=\"el\" data-id=\"{}\" data-type=\"{}\" data-layer=\"{}\"", esc(&el.id), esc(&el.kind), esc(&el.layer));
        match el.kind.as_str() {
            "floor" => {
                if let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) {
                    let pts: Vec<String> = poly.iter().filter_map(|q| {
                        let a = q.as_array()?;
                        Some(format!("{},{}", x_of(a.first()?.as_f64()?), y_of(a.get(1)?.as_f64()?)))
                    }).collect();
                    parts.push(format!("<polygon{} points=\"{}\" fill=\"{}\" fill-opacity=\"0.22\" stroke=\"{}\" stroke-opacity=\"0.55\" stroke-width=\"1.5\"/>", attr, pts.join(" "), mat.color, mat.color));
                }
            }
            "road" => {
                let p = &el.params;
                let cl: Vec<[f64; 2]> = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|q| [param_f64(q, "x", 0.0), param_f64(q, "y", 0.0)]).collect()).unwrap_or_default();
                let width_mm = param_f64(p, "width", 6000.0);
                let mut left = Vec::new(); let mut right = Vec::new();
                for i in 0..cl.len() {
                    let a = cl[i.saturating_sub(1)];
                    let b = cl[(i + 1).min(cl.len().saturating_sub(1))];
                    let dx = b[0] - a[0]; let dy = b[1] - a[1];
                    let l = dx.hypot(dy).max(1.0);
                    let nx = -dy / l; let ny = dx / l;
                    left.push([cl[i][0] + nx * width_mm / 2.0, cl[i][1] + ny * width_mm / 2.0]);
                    right.push([cl[i][0] - nx * width_mm / 2.0, cl[i][1] - ny * width_mm / 2.0]);
                }
                let mut poly = left.clone();
                poly.extend(right.iter().rev().cloned());
                let poly_str: Vec<String> = poly.iter().map(|q| format!("{},{}", x_of(q[0]), y_of(q[1]))).collect();
                parts.push(format!("<polygon{} points=\"{}\" fill=\"{}\" fill-opacity=\"0.88\" stroke=\"{}\" stroke-width=\"1.5\"/>", attr, poly_str.join(" "), mat.color, mat.color));
                let left_str: Vec<String> = left.iter().map(|q| format!("{},{}", x_of(q[0]), y_of(q[1]))).collect();
                let right_str: Vec<String> = right.iter().map(|q| format!("{},{}", x_of(q[0]), y_of(q[1]))).collect();
                parts.push(format!("<polyline{} points=\"{}\" fill=\"none\" stroke=\"#8b9bb0\" stroke-width=\"2\" opacity=\"0.8\"/>", attr, left_str.join(" ")));
                parts.push(format!("<polyline{} points=\"{}\" fill=\"none\" stroke=\"#8b9bb0\" stroke-width=\"2\" opacity=\"0.8\"/>", attr, right_str.join(" ")));
                let center_str: Vec<String> = cl.iter().map(|q| format!("{},{}", x_of(q[0]), y_of(q[1]))).collect();
                parts.push(format!("<polyline{} points=\"{}\" fill=\"none\" stroke=\"#f0c040\" stroke-width=\"{}\" stroke-dasharray=\"{} {}\" opacity=\"0.95\"/>", attr, center_str.join(" "), (100.0 * scale).max(1.5), (2000.0 * scale).max(6.0), (2000.0 * scale).max(6.0)));
            }
            "roof" => {
                let p = &el.params;
                let x0 = param_f64(p, "x", 0.0) - param_f64(p, "overhang", 0.0);
                let y0 = param_f64(p, "y", 0.0) - param_f64(p, "overhang", 0.0);
                let x1 = param_f64(p, "x", 0.0) + param_f64(p, "w", 0.0) + param_f64(p, "overhang", 0.0);
                let y1 = param_f64(p, "y", 0.0) + param_f64(p, "d", 0.0) + param_f64(p, "overhang", 0.0);
                parts.push(format!("<polygon{} points=\"{},{} {},{} {},{} {},{}\" fill=\"none\" stroke=\"{}\" stroke-width=\"2\" stroke-dasharray=\"8 5\" opacity=\"0.85\"/>", attr, x_of(x0), y_of(y0), x_of(x1), y_of(y0), x_of(x1), y_of(y1), x_of(x0), y_of(y1), mat.color));
            }
            "wall" => {
                for s in &el.solids {
                    let pts: Vec<String> = s.vertices.iter().take(4).map(|v| format!("{},{}", x_of(v[0]), y_of(v[1]))).collect();
                    parts.push(format!("<polygon{} points=\"{}\" fill=\"{}\" stroke=\"{}\" stroke-width=\"0.8\"/>", attr, pts.join(" "), mat.color, if dark { "#0d1117" } else { "#ffffff" }));
                }
                let p = &el.params;
                let start = param_v2(p, "start"); let end = param_v2(p, "end");
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| dist2(start, end));
                let dx = (end[0] - start[0]) / l; let dy = (end[1] - start[1]) / l;
                let thickness = param_f64(p, "thickness", 150.0);
                let px = -dy * thickness / 2.0; let py = dx * thickness / 2.0;
                if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                    for o in ops {
                        let off = param_f64(o, "offset", 0.0); let w = param_f64(o, "width", 0.0);
                        let a = [start[0] + dx * off, start[1] + dy * off];
                        let c = [start[0] + dx * (off + w), start[1] + dy * (off + w)];
                        let col = if param_str(o, "kind", "window") == "window" { "#7fb3d5" } else { "#f0c040" };
                        parts.push(format!("<line{} x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\" stroke=\"{}\" stroke-width=\"3\"/>", attr, x_of(a[0] - px), y_of(a[1] - py), x_of(a[0] + px), y_of(a[1] + py), col));
                        parts.push(format!("<line{} x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\" stroke=\"{}\" stroke-width=\"3\"/>", attr, x_of(c[0] - px), y_of(c[1] - py), x_of(c[0] + px), y_of(c[1] + py), col));
                        parts.push(format!("<line{} x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\" stroke=\"{}\" stroke-width=\"1.5\" stroke-dasharray=\"4 3\"/>", attr, x_of(a[0]), y_of(a[1]), x_of(c[0]), y_of(c[1]), col));
                    }
                }
            }
            "column" | "beam" | "stair" | "asset" | "door" | "window" => {
                for s in &el.solids {
                    let pts: Vec<String> = s.vertices.iter().take(4).map(|v| format!("{},{}", x_of(v[0]), y_of(v[1]))).collect();
                    parts.push(format!("<polygon{} points=\"{}\" fill=\"{}\" fill-opacity=\"0.75\" stroke=\"{}\" stroke-opacity=\"0.35\" stroke-width=\"0.8\"/>", attr, pts.join(" "), mat.color, ink));
                }
            }
            "polyline" => {
                let pts: Vec<String> = el.params.get("points").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| {
                    let a = q.as_array()?;
                    Some(format!("{},{}", x_of(a.first()?.as_f64()?), y_of(a.get(1)?.as_f64()?)))
                }).collect()).unwrap_or_default();
                parts.push(format!("<polyline{} points=\"{}\" fill=\"none\" stroke=\"{}\" stroke-width=\"2\"/>", attr, pts.join(" "), mat.color));
            }
            "label" => {
                let p = &el.params;
                let fs = (220.0 * scale).clamp(10.0, 18.0);
                parts.push(format!("<text{} x=\"{}\" y=\"{}\" fill=\"{}\" font-size=\"{}\" text-anchor=\"middle\" font-weight=\"600\" opacity=\"0.9\">{}</text>", attr, x_of(param_f64(p, "x", 0.0)), y_of(param_f64(p, "y", 0.0)), ink, fs, esc(param_str(p, "text", ""))));
            }
            _ => {}
        }
    }
    let y_dim = y_of(b.min_y) + 26.0;
    let x_dim = x_of(b.min_x) - 26.0;
    parts.push(format!("<g stroke=\"{}\" stroke-width=\"1\" fill=\"{}\" font-size=\"11\">", muted, muted));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_of(b.min_x), y_dim, x_of(b.max_x), y_dim));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_of(b.min_x), y_dim - 5.0, x_of(b.min_x), y_dim + 5.0));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_of(b.max_x), y_dim - 5.0, x_of(b.max_x), y_dim + 5.0));
    parts.push(format!("<text x=\"{}\" y=\"{}\" text-anchor=\"middle\" stroke=\"none\">{} m</text>", (x_of(b.min_x) + x_of(b.max_x)) / 2.0, y_dim - 6.0, fmt_num(b.w / 1000.0, 2)));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_dim, y_of(b.min_y), x_dim, y_of(b.max_y)));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_dim - 5.0, y_of(b.min_y), x_dim + 5.0, y_of(b.min_y)));
    parts.push(format!("<line x1=\"{}\" y1=\"{}\" x2=\"{}\" y2=\"{}\"/>", x_dim - 5.0, y_of(b.max_y), x_dim + 5.0, y_of(b.max_y)));
    parts.push(format!("<text x=\"{}\" y=\"{}\" text-anchor=\"middle\" stroke=\"none\" transform=\"rotate(-90 {} {})\">{} m</text>", x_dim - 8.0, (y_of(b.min_y) + y_of(b.max_y)) / 2.0, x_dim - 8.0, (y_of(b.min_y) + y_of(b.max_y)) / 2.0, fmt_num(b.d / 1000.0, 2)));
    parts.push("</g>".into());
    parts.push(format!("<g font-size=\"12\" fill=\"{}\">", muted));
    parts.push(format!("<text x=\"{}\" y=\"28\" fill=\"{}\" font-size=\"16\" font-weight=\"700\">{}</text>", pad, ink, esc(&design.name)));
    parts.push(format!("<text x=\"{}\" y=\"46\">SELM deterministic plan render · {} elements · {} × {} m</text>", pad, design.elements.len(), fmt_num(b.w / 1000.0, 2), fmt_num(b.d / 1000.0, 2)));
    parts.push("</g>".into());
    parts.push("</svg>".into());
    parts.join("\n")
}

fn shade_rgb(rgb: [f32; 3], factor: f64) -> String {
    let f = |v: f32| (v as f64 * factor * 255.0).round().clamp(0.0, 255.0) as i32;
    format!("rgb({},{},{})", f(rgb[0]), f(rgb[1]), f(rgb[2]))
}

pub fn render_axon_svg(design: &Design, width: f64, height: f64, dark: bool) -> String {
    let pad = 40.0;
    let bg = if dark { "#0d1117" } else { "#f7f5f0" };
    let ink = if dark { "#e6edf3" } else { "#1f2328" };
    let az = deg2rad(45.0);
    let el = deg2rad(35.0);
    let cos_a = az.cos(); let sin_a = az.sin();
    let cos_e = el.cos(); let sin_e = el.sin();
    let project = |p: [f64; 3]| -> [f64; 2] {
        let rx = p[0] * cos_a - p[1] * sin_a;
        let ry = p[0] * sin_a + p[1] * cos_a;
        [rx, -(p[2] * cos_e - ry * sin_e)]
    };
    struct Face { proj: Vec<[f64; 2]>, depth: f64, color: String, opacity: f64 }
    let mut faces: Vec<Face> = Vec::new();
    for e in &design.elements {
        let mat = design.resolve_material(&e.material);
        let rgb = hex_to_rgb(&mat.color);
        for s in &e.solids {
            for f in &s.faces {
                if f.len() < 3 { continue; }
                let pts3: Vec<[f64; 3]> = f.iter().map(|&i| s.vertices[i]).collect();
                let proj: Vec<[f64; 2]> = pts3.iter().map(|&p| project(p)).collect();
                let depth = pts3.iter().map(|p| p[0] * sin_a + p[1] * cos_a + p[2] * 0.5).sum::<f64>() / pts3.len() as f64;
                let a = pts3[0]; let b = pts3[1]; let c = pts3[2];
                let u = sub3(b, a); let v = sub3(c, a);
                let n = cross3(u, v);
                let nl = len3(n).max(1.0);
                let light = (0.55 + 0.55 * ((n[0] * 0.4 + n[1] * 0.5 + n[2] * 0.8) / nl).abs()).clamp(0.35, 1.25);
                faces.push(Face { proj, depth, color: shade_rgb(rgb, light), opacity: mat.opacity.unwrap_or(1.0) });
            }
        }
    }
    faces.sort_by(|a, b| a.depth.partial_cmp(&b.depth).unwrap_or(std::cmp::Ordering::Equal));
    let mut min_x = f64::INFINITY; let mut min_y = f64::INFINITY;
    let mut max_x = f64::NEG_INFINITY; let mut max_y = f64::NEG_INFINITY;
    for f in &faces {
        for p in &f.proj {
            if p[0] < min_x { min_x = p[0]; } if p[1] < min_y { min_y = p[1]; }
            if p[0] > max_x { max_x = p[0]; } if p[1] > max_y { max_y = p[1]; }
        }
    }
    if !min_x.is_finite() { min_x = 0.0; min_y = 0.0; max_x = 1.0; max_y = 1.0; }
    let scale = ((width - pad * 2.0) / (max_x - min_x).max(1.0)).min((height - pad * 2.0) / (max_y - min_y).max(1.0));
    let ox = pad + (width - pad * 2.0 - (max_x - min_x) * scale) / 2.0;
    let oy = pad + (height - pad * 2.0 - (max_y - min_y) * scale) / 2.0;
    let mut parts: Vec<String> = Vec::new();
    parts.push(format!("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"{}\" height=\"{}\" viewBox=\"0 0 {} {}\" font-family=\"ui-monospace, Menlo, Consolas, monospace\">", width, height, width, height));
    parts.push(format!("<rect width=\"{}\" height=\"{}\" fill=\"{}\"/>", width, height, bg));
    for f in &faces {
        let pts: Vec<String> = f.proj.iter().map(|p| format!("{},{}", round(ox + (p[0] - min_x) * scale, 2), round(oy + (p[1] - min_y) * scale, 2))).collect();
        parts.push(format!("<polygon points=\"{}\" fill=\"{}\" fill-opacity=\"{}\" stroke=\"{}\" stroke-width=\"0.5\" stroke-opacity=\"0.55\"/>", pts.join(" "), f.color, f.opacity, if dark { "#0d1117" } else { "#ffffff" }));
    }
    parts.push(format!("<text x=\"{}\" y=\"24\" fill=\"{}\" font-size=\"13\" font-weight=\"700\">{} · axon</text>", pad, ink, esc(&design.name)));
    parts.push("</svg>".into());
    parts.join("\n")
}

pub fn svg_to_png(svg: &str, width: u32, height: u32) -> Result<Vec<u8>, String> {
    let opt = resvg::usvg::Options::default();
    let tree = resvg::usvg::Tree::from_str(svg, &opt).map_err(|e| format!("usvg: {}", e))?;
    let mut pixmap = resvg::tiny_skia::Pixmap::new(width, height).ok_or_else(|| "pixmap alloc failed".to_string())?;
    resvg::render(&tree, resvg::tiny_skia::Transform::identity(), &mut pixmap.as_mut());
    pixmap.encode_png().map_err(|e| format!("png: {}", e))
}
