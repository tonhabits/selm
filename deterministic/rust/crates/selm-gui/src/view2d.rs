use egui::{Align2, Color32, FontId, Pos2, Rect, RichText, Shape, Stroke, StrokeKind};
use selm_core::design::{param_f64, param_str, param_v2};
use crate::scene;
use crate::state::{dist_point_segment, SelmApp, Tab};
use crate::theme;

fn nice_step(scale: f64) -> f64 {
    for s in [100.0, 200.0, 500.0, 1000.0, 2000.0, 5000.0, 10000.0, 20000.0, 50000.0, 100000.0] {
        if s * scale >= 42.0 { return s; }
    }
    100000.0
}

pub fn show(app: &mut SelmApp, ui: &mut egui::Ui) {
    let (response, painter) = ui.allocate_painter(ui.available_size(), egui::Sense::click_and_drag());
    let rect = response.rect;
    if rect.width() < 10.0 || rect.height() < 10.0 { return; }
    if app.fit_2d_pending {
        app.fit_2d(rect);
        app.fit_2d_pending = false;
    }
    let painter = painter.with_clip_rect(rect);

    if response.hovered() {
        let scroll = ui.input(|i| i.smooth_scroll_delta.y);
        if scroll.abs() > 0.01 {
            if let Some(pos) = response.hover_pos() {
                let before = screen_to_world(app, rect, pos);
                let factor = (scroll as f64 * 0.0018).exp();
                app.cam2d.scale = (app.cam2d.scale * factor).clamp(1e-5, 4.0);
                let after = screen_to_world(app, rect, pos);
                app.cam2d.center[0] += before[0] - after[0];
                app.cam2d.center[1] += before[1] - after[1];
            }
        }
    }
    if response.drag_started_by(egui::PointerButton::Primary) {
        if let Some(pos) = response.interact_pointer_pos() {
            if let Some((ei, key, vi)) = hit_vertex_handle(app, rect, pos) {
                app.begin_vertex_drag(ei, key, vi);
            }
        }
    }
    if app.drag_vertex.is_some() {
        if response.dragged_by(egui::PointerButton::Primary) {
            if let Some(pos) = response.interact_pointer_pos() {
                let w = snap_at(app, rect, pos).map(|(p, _)| p).unwrap_or_else(|| screen_to_world(app, rect, pos));
                app.drag_vertex_to(w);
            }
        }
        if response.drag_stopped_by(egui::PointerButton::Primary) {
            app.end_vertex_drag();
        }
    } else {
        let drag = response.drag_delta();
        if drag != egui::Vec2::ZERO {
            app.cam2d.center[0] -= drag.x as f64 / app.cam2d.scale;
            app.cam2d.center[1] += drag.y as f64 / app.cam2d.scale;
        }
    }
    if response.clicked() {
        if let Some(pos) = response.interact_pointer_pos() {
            let w = screen_to_world(app, rect, pos);
            let snapped = snap_at(app, rect, pos).map(|(p, _)| p).unwrap_or(w);
            if app.measure_mode {
                if app.measure_pts.len() >= 2 { app.measure_pts.clear(); }
                app.measure_pts.push(snapped);
            } else {
                let tol = 6.0 / app.cam2d.scale;
                let hit = app.hit_test(w, tol);
                let shift = ui.input(|i| i.modifiers.shift);
                if shift {
                    if let Some(i) = hit { app.toggle_select(i); }
                } else {
                    app.select_only(hit);
                }
            }
        }
    }
    if response.double_clicked() {
        app.fit_2d(rect);
    }
    if let Some(pos) = response.hover_pos() {
        let w = screen_to_world(app, rect, pos);
        if let Some((sp, label)) = snap_at(app, rect, pos) {
            app.snap_point = Some(sp);
            app.snap_label = label.to_string();
            app.cursor_world = sp;
        } else {
            app.snap_point = None;
            app.snap_label.clear();
            app.cursor_world = w;
        }
        let tol = 6.0 / app.cam2d.scale;
        app.hover = app.hit_test(w, tol);
    } else {
        app.snap_point = None;
    }

    painter.rect_filled(rect, 0.0, theme::BG);
    draw_grid(app, &painter, rect);

    let c = app.cam2d.center;
    let s = app.cam2d.scale;
    let to_screen = |w: [f64; 2]| -> Pos2 {
        Pos2::new(rect.center().x + ((w[0] - c[0]) * s) as f32, rect.center().y - ((w[1] - c[1]) * s) as f32)
    };

    let mut order: Vec<usize> = (0..app.design.elements.len()).collect();
    let prio = |k: &str| match k {
        "floor" => 0, "road" => 1, "roof" => 2, "wall" => 3, "beam" => 4, "column" => 5,
        "stair" => 6, "door" => 7, "window" => 7, "asset" => 8, "polyline" => 9, "label" => 10, _ => 9,
    };
    order.sort_by_key(|&i| prio(&app.design.elements[i].kind));

    for &i in &order {
        let el = &app.design.elements[i];
        if !app.layer_visible(&el.layer) { continue; }
        if el.kind == "sunlight" { continue; }
        let selected = app.is_selected(i);
        let hovered = app.hover == Some(i);
        let color = scene::element_color(&app.design, el);
        match el.kind.as_str() {
            "floor" => {
                if let Some(poly) = el.params.get("polygon").and_then(|v| v.as_array()) {
                    let pts: Vec<Pos2> = poly.iter().filter_map(|q| {
                        let a = q.as_array()?;
                        Some(to_screen([a.first()?.as_f64()?, a.get(1)?.as_f64()?]))
                    }).collect();
                    if pts.len() >= 3 {
                        let fill = theme::with_alpha(color, 46);
                        let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else { Stroke::new(1.4_f32, theme::with_alpha(color, 200)) };
                        painter.add(Shape::convex_polygon(pts, fill, stroke));
                    }
                }
            }
            "wall" => draw_wall(app, &painter, el, to_screen, s, selected, hovered, color),
            "column" | "beam" => {
                if let Some((min, max)) = scene::element_bounds_2d(el) {
                    let r = Rect::from_two_pos(to_screen(min), to_screen(max));
                    let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else if hovered { Stroke::new(1.8_f32, theme::ACCENT) } else { Stroke::new(1.0_f32, theme::with_alpha(Color32::BLACK, 160)) };
                    painter.rect_filled(r, 0.0, color);
                    painter.rect_stroke(r, 0.0, stroke, StrokeKind::Middle);
                }
            }
            "stair" => {
                if let Some((min, max)) = scene::element_bounds_2d(el) {
                    let r = Rect::from_two_pos(to_screen(min), to_screen(max));
                    painter.rect_filled(r, 0.0, theme::with_alpha(color, 110));
                    let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else { Stroke::new(1.2_f32, theme::with_alpha(color, 230)) };
                    painter.rect_stroke(r, 0.0, stroke, StrokeKind::Middle);
                    let steps = param_f64(&el.params, "steps", 15.0).max(2.0) as i32;
                    let dir = param_str(&el.params, "direction", "y");
                    let sc = if selected { theme::SELECT } else { theme::with_alpha(theme::TEXT, 120) };
                    for k in 1..steps {
                        let t = k as f32 / steps as f32;
                        if dir == "x" {
                            let x = r.left() + r.width() * t;
                            painter.line_segment([Pos2::new(x, r.top()), Pos2::new(x, r.bottom())], Stroke::new(1.0_f32, sc));
                        } else {
                            let y = r.top() + r.height() * t;
                            painter.line_segment([Pos2::new(r.left(), y), Pos2::new(r.right(), y)], Stroke::new(1.0_f32, sc));
                        }
                    }
                }
            }
            "roof" => {
                let p = &el.params;
                let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
                let w = param_f64(p, "w", 0.0); let d = param_f64(p, "d", 0.0);
                let ov = param_f64(p, "overhang", 0.0);
                let a = to_screen([x - ov, y - ov]);
                let b = to_screen([x + w + ov, y + d + ov]);
                let r = Rect::from_two_pos(a, b);
                let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else { Stroke::new(1.4_f32, theme::with_alpha(color, 210)) };
                dashed_rect(&painter, r, stroke);
                let kind = param_str(p, "type", "gable");
                if kind == "gable" {
                    let mid_y = r.center().y;
                    painter.line_segment([Pos2::new(r.left(), mid_y), Pos2::new(r.right(), mid_y)], Stroke::new(1.0_f32, theme::with_alpha(color, 120)));
                } else if kind == "hip" {
                    let mid = r.center();
                    painter.line_segment([Pos2::new(r.left(), r.top()), mid], Stroke::new(1.0_f32, theme::with_alpha(color, 100)));
                    painter.line_segment([Pos2::new(r.right(), r.top()), mid], Stroke::new(1.0_f32, theme::with_alpha(color, 100)));
                    painter.line_segment([Pos2::new(r.left(), r.bottom()), mid], Stroke::new(1.0_f32, theme::with_alpha(color, 100)));
                    painter.line_segment([Pos2::new(r.right(), r.bottom()), mid], Stroke::new(1.0_f32, theme::with_alpha(color, 100)));
                }
            }
            "road" => {
                let p = &el.params;
                let cl: Vec<[f64; 2]> = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|q| [param_f64(q, "x", 0.0), param_f64(q, "y", 0.0)]).collect()).unwrap_or_default();
                if cl.len() >= 2 {
                    let width = param_f64(p, "width", 6000.0);
                    let mut left = Vec::new();
                    let mut right = Vec::new();
                    for i in 0..cl.len() {
                        let a = cl[i.saturating_sub(1)];
                        let b = cl[(i + 1).min(cl.len() - 1)];
                        let dx = b[0] - a[0]; let dy = b[1] - a[1];
                        let l = dx.hypot(dy).max(1.0);
                        left.push(to_screen([cl[i][0] - (dy / l) * width / 2.0, cl[i][1] + (dx / l) * width / 2.0]));
                        right.push(to_screen([cl[i][0] + (dy / l) * width / 2.0, cl[i][1] - (dx / l) * width / 2.0]));
                    }
                    let mut poly = left.clone();
                    poly.extend(right.iter().rev().cloned());
                    painter.add(Shape::convex_polygon(poly, theme::with_alpha(color, 150), Stroke::new(1.0_f32, theme::with_alpha(theme::TEXT, 60))));
                    let pts: Vec<Pos2> = cl.iter().map(|w| to_screen(*w)).collect();
                    painter.add(Shape::line(pts.clone(), Stroke::new(1.2_f32, theme::with_alpha(theme::WARN, 180))));
                    if selected {
                        painter.add(Shape::line(pts, Stroke::new(2.5_f32, theme::SELECT)));
                    }
                }
            }
            "asset" => {
                if let Some((min, max)) = scene::element_bounds_2d(el) {
                    let r = Rect::from_two_pos(to_screen(min), to_screen(max));
                    let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else if hovered { Stroke::new(1.8_f32, theme::ACCENT) } else { Stroke::new(1.0_f32, theme::with_alpha(color, 220)) };
                    painter.rect_filled(r, 2.0, theme::with_alpha(color, 90));
                    painter.rect_stroke(r, 2.0, stroke, StrokeKind::Middle);
                }
            }
            "polyline" => {
                let pts: Vec<Pos2> = el.params.get("points").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| {
                    let a = q.as_array()?;
                    Some(to_screen([a.first()?.as_f64()?, a.get(1)?.as_f64()?]))
                }).collect()).unwrap_or_default();
                if pts.len() >= 2 {
                    let closed = el.params.get("closed").and_then(|v| v.as_bool()).unwrap_or(false);
                    let stroke = if selected { Stroke::new(2.5_f32, theme::SELECT) } else { Stroke::new(1.4_f32, color) };
                    if closed {
                        let mut p = pts.clone(); p.push(pts[0]);
                        painter.add(Shape::line(p, stroke));
                    } else {
                        painter.add(Shape::line(pts, stroke));
                    }
                }
            }
            "label" => {
                if app.show_labels {
                    let p = &el.params;
                    let text = param_str(p, "text", "");
                    let x = param_f64(p, "x", 0.0); let y = param_f64(p, "y", 0.0);
                    let pos = to_screen([x, y]);
                    let size = (260.0 * s).clamp(9.0, 22.0) as f32;
                    let col = if selected { theme::SELECT } else { theme::TEXT };
                    painter.text(pos, Align2::CENTER_CENTER, text, FontId::proportional(size), col);
                }
            }
            _ => {}
        }
    }

    let sel_idxs = app.selected_indices();
    for &i in &sel_idxs {
        if let Some(el) = app.design.elements.get(i) {
            if let Some((min, max)) = scene::element_bounds_2d(el) {
                let r = Rect::from_two_pos(to_screen(min), to_screen(max)).expand(6.0);
                painter.rect_stroke(r, 2.0, Stroke::new(1.6_f32, theme::SELECT), StrokeKind::Outside);
                if app.selected == Some(i) {
                    let tag = format!("{} · {}", el.kind, el.name);
                    let tp = Pos2::new(r.left(), r.top() - 8.0);
                    let galley = painter.layout_no_wrap(tag, FontId::proportional(11.0), theme::SELECT);
                    let bg = Rect::from_min_size(tp - egui::vec2(4.0, galley.size().y + 2.0), galley.size() + egui::vec2(8.0, 4.0));
                    painter.rect_filled(bg, 3.0, theme::with_alpha(theme::PANEL, 235));
                    painter.galley(tp, galley, theme::SELECT);
                }
            }
        }
    }
    for &i in &sel_idxs {
        for (w, key, vi) in app.vertex_handles(i) {
            let sp = to_screen(w);
            let active = app.drag_vertex.as_ref().map(|d| d.element == i && d.key == key && d.index == vi).unwrap_or(false);
            let r = Rect::from_center_size(sp, egui::vec2(9.0, 9.0));
            painter.rect_filled(r, 1.5, if active { theme::ACCENT } else { theme::BG });
            painter.rect_stroke(r, 1.5, Stroke::new(1.8_f32, if active { theme::ACCENT } else { theme::SELECT }), StrokeKind::Outside);
        }
    }

    draw_measure(app, &painter, rect, to_screen);
    draw_snap(app, &painter, rect, to_screen);
    draw_hud(app, &painter, rect);

    let bar = Rect::from_min_size(Pos2::new(rect.left() + 12.0, rect.top() + 30.0), egui::vec2(820.0, 30.0));
    ui.scope_builder(egui::UiBuilder::new().max_rect(bar), |ui| {
        ui.horizontal(|ui| {
            let btn = |ui: &mut egui::Ui, label: &str, active: bool| -> bool {
                let b = egui::Button::new(RichText::new(label).size(11.0).color(if active { theme::BG } else { theme::TEXT }))
                    .fill(if active { theme::ACCENT } else { theme::with_alpha(theme::PANEL2, 235) })
                    .stroke(Stroke::new(1.0_f32, if active { theme::ACCENT } else { theme::BORDER }));
                ui.add(b).clicked()
            };
            if btn(ui, "OSNAP", app.snap_enabled) { app.snap_enabled = !app.snap_enabled; }
            if btn(ui, "MEASURE", app.measure_mode) { app.measure_mode = !app.measure_mode; app.measure_pts.clear(); }
            if btn(ui, "UNDO", false) { app.undo(); }
            if btn(ui, "REDO", false) { app.redo(); }
            if btn(ui, "DELETE", false) { app.delete_selected(); }
            if btn(ui, "DUPLICATE", false) { app.duplicate_selected(); }
            if btn(ui, "SELECT ALL", false) { app.select_all_visible(); }
            if btn(ui, "EDIT", false) { app.tab = Tab::Inspector; }
        });
    });
}

fn hit_vertex_handle(app: &SelmApp, rect: Rect, pos: Pos2) -> Option<(usize, &'static str, usize)> {
    let mut best: Option<(usize, &'static str, usize, f32)> = None;
    for i in app.selected_indices() {
        for (w, key, vi) in app.vertex_handles(i) {
            let sp = world_to_screen(app, rect, w);
            let d = (sp - pos).length();
            if d <= 11.0 && best.map(|b| d < b.3).unwrap_or(true) {
                best = Some((i, key, vi, d));
            }
        }
    }
    best.map(|(i, k, v, _)| (i, k, v))
}

fn world_to_screen(app: &SelmApp, rect: Rect, w: [f64; 2]) -> Pos2 {
    let c = app.cam2d.center;
    let s = app.cam2d.scale;
    Pos2::new(rect.center().x + ((w[0] - c[0]) * s) as f32, rect.center().y - ((w[1] - c[1]) * s) as f32)
}

fn snap_at(app: &SelmApp, rect: Rect, pos: Pos2) -> Option<([f64; 2], &'static str)> {
    if !app.snap_enabled { return None; }
    let tol_px = 12.0f32;
    let mut best: Option<([f64; 2], &'static str, f32)> = None;
    let consider = |w: [f64; 2], label: &'static str, best: &mut Option<([f64; 2], &'static str, f32)>| {
        let sp = world_to_screen(app, rect, w);
        let d = (sp - pos).length();
        if d <= tol_px && best.map(|b| d < b.2).unwrap_or(true) { *best = Some((w, label, d)); }
    };
    for el in &app.design.elements {
        if !app.layer_visible(&el.layer) { continue; }
        match el.kind.as_str() {
            "wall" => {
                let p = &el.params;
                let a = param_v2(p, "start");
                let b = param_v2(p, "end");
                consider(a, "END", &mut best);
                consider(b, "END", &mut best);
                consider([(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5], "MID", &mut best);
                let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| ((b[0] - a[0]).powi(2) + (b[1] - a[1]).powi(2)).sqrt());
                if l > 1.0 {
                    let dx = (b[0] - a[0]) / l;
                    let dy = (b[1] - a[1]) / l;
                    if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
                        for o in ops {
                            let off = param_f64(o, "offset", 0.0);
                            let w = param_f64(o, "width", 0.0);
                            consider([a[0] + dx * off, a[1] + dy * off], "JAMB", &mut best);
                            consider([a[0] + dx * (off + w), a[1] + dy * (off + w)], "JAMB", &mut best);
                        }
                    }
                }
            }
            "floor" | "polyline" => {
                let key = if el.kind == "floor" { "polygon" } else { "points" };
                if let Some(arr) = el.params.get(key).and_then(|v| v.as_array()) {
                    for q in arr {
                        if let Some(a) = q.as_array() {
                            if let (Some(x), Some(y)) = (a.first().and_then(|v| v.as_f64()), a.get(1).and_then(|v| v.as_f64())) {
                                consider([x, y], "VERT", &mut best);
                            }
                        }
                    }
                }
            }
            "column" | "asset" => {
                let x = param_f64(&el.params, "x", 0.0);
                let y = param_f64(&el.params, "y", 0.0);
                consider([x, y], "CEN", &mut best);
            }
            _ => {}
        }
    }
    best.map(|b| (b.0, b.1))
}

fn draw_snap(app: &SelmApp, painter: &egui::Painter, rect: Rect, to_screen: impl Fn([f64; 2]) -> Pos2) {
    let _ = rect;
    let Some(sp) = app.snap_point else { return; };
    let p = to_screen(sp);
    let col = theme::ACCENT2;
    let r = Rect::from_center_size(p, egui::vec2(11.0, 11.0));
    painter.rect_stroke(r, 0.0, Stroke::new(1.6_f32, col), StrokeKind::Middle);
    painter.line_segment([Pos2::new(p.x - 8.0, p.y), Pos2::new(p.x + 8.0, p.y)], Stroke::new(1.0_f32, theme::with_alpha(col, 160)));
    painter.line_segment([Pos2::new(p.x, p.y - 8.0), Pos2::new(p.x, p.y + 8.0)], Stroke::new(1.0_f32, theme::with_alpha(col, 160)));
    if !app.snap_label.is_empty() {
        let tp = Pos2::new(p.x + 10.0, p.y - 14.0);
        let galley = painter.layout_no_wrap(app.snap_label.clone(), FontId::proportional(10.0), col);
        let bg = Rect::from_min_size(tp - egui::vec2(3.0, 1.0), galley.size() + egui::vec2(6.0, 2.0));
        painter.rect_filled(bg, 3.0, theme::with_alpha(theme::PANEL, 230));
        painter.galley(tp, galley, col);
    }
}

fn draw_measure(app: &SelmApp, painter: &egui::Painter, rect: Rect, to_screen: impl Fn([f64; 2]) -> Pos2) {
    let _ = rect;
    if app.measure_pts.is_empty() { return; }
    let col = theme::WARN;
    let p0 = app.measure_pts[0];
    let p1 = if app.measure_pts.len() >= 2 { app.measure_pts[1] } else { app.cursor_world };
    let a = to_screen(p0);
    let b = to_screen(p1);
    painter.line_segment([a, b], Stroke::new(1.6_f32, col));
    let dir = (b - a).normalized();
    let n = egui::vec2(-dir.y, dir.x) * 6.0;
    painter.line_segment([a - n, a + n], Stroke::new(1.6_f32, col));
    painter.line_segment([b - n, b + n], Stroke::new(1.6_f32, col));
    let dx = p1[0] - p0[0];
    let dy = p1[1] - p0[1];
    let dist = (dx * dx + dy * dy).sqrt();
    let ang = dy.atan2(dx).to_degrees();
    let mid = a + (b - a) * 0.5;
    let label = format!("{:.0} mm · {:.3} m · {:.1}°", dist, dist / 1000.0, ang);
    let galley = painter.layout_no_wrap(label, FontId::monospace(12.0), col);
    let bg = Rect::from_center_size(mid - egui::vec2(0.0, 16.0), galley.size() + egui::vec2(12.0, 6.0));
    painter.rect_filled(bg, 4.0, theme::with_alpha(theme::PANEL, 240));
    painter.galley(bg.min + egui::vec2(6.0, 3.0), galley, col);
    for p in &app.measure_pts {
        let sp = to_screen(*p);
        painter.circle_stroke(sp, 4.0, Stroke::new(1.5_f32, col));
    }
}

fn screen_to_world(app: &SelmApp, rect: Rect, pos: Pos2) -> [f64; 2] {
    let c = app.cam2d.center;
    let s = app.cam2d.scale;
    [c[0] + (pos.x - rect.center().x) as f64 / s, c[1] - (pos.y - rect.center().y) as f64 / s]
}

fn draw_grid(app: &SelmApp, painter: &egui::Painter, rect: Rect) {
    if !app.show_grid { return; }
    let c = app.cam2d.center;
    let s = app.cam2d.scale;
    let step = nice_step(s);
    let x0 = c[0] - rect.width() as f64 / 2.0 / s;
    let x1 = c[0] + rect.width() as f64 / 2.0 / s;
    let y0 = c[1] - rect.height() as f64 / 2.0 / s;
    let y1 = c[1] + rect.height() as f64 / 2.0 / s;
    let to_screen = |w: [f64; 2]| -> Pos2 {
        Pos2::new(rect.center().x + ((w[0] - c[0]) * s) as f32, rect.center().y - ((w[1] - c[1]) * s) as f32)
    };
    let mut gx = (x0 / step).floor() * step;
    while gx <= x1 {
        let major = ((gx / step).round() as i64) % 5 == 0;
        let col = if major { theme::GRID_MAJOR } else { theme::GRID };
        let a = to_screen([gx, y0]);
        let b = to_screen([gx, y1]);
        painter.line_segment([a, b], Stroke::new(1.0_f32, col));
        gx += step;
    }
    let mut gy = (y0 / step).floor() * step;
    while gy <= y1 {
        let major = ((gy / step).round() as i64) % 5 == 0;
        let col = if major { theme::GRID_MAJOR } else { theme::GRID };
        let a = to_screen([x0, gy]);
        let b = to_screen([x1, gy]);
        painter.line_segment([a, b], Stroke::new(1.0_f32, col));
        gy += step;
    }
    let o = to_screen([0.0, 0.0]);
    if rect.contains(o) {
        painter.line_segment([Pos2::new(rect.left(), o.y), Pos2::new(rect.right(), o.y)], Stroke::new(1.2_f32, theme::with_alpha(theme::DANGER, 110)));
        painter.line_segment([Pos2::new(o.x, rect.top()), Pos2::new(o.x, rect.bottom())], Stroke::new(1.2_f32, theme::with_alpha(theme::ACCENT2, 110)));
    }
}

fn dashed_rect(painter: &egui::Painter, r: Rect, stroke: Stroke) {
    let corners = [r.left_top(), r.right_top(), r.right_bottom(), r.left_bottom()];
    for i in 0..4 {
        let a = corners[i];
        let b = corners[(i + 1) % 4];
        let len = (b - a).length();
        let n = (len / 10.0).max(1.0) as i32;
        for k in 0..n {
            if k % 2 == 0 {
                let t0 = k as f32 / n as f32;
                let t1 = ((k + 1) as f32 / n as f32).min(1.0);
                painter.line_segment([a.lerp(b, t0), a.lerp(b, t1)], stroke);
            }
        }
    }
}

fn draw_wall(app: &SelmApp, painter: &egui::Painter, el: &selm_core::design::Element, to_screen: impl Fn([f64; 2]) -> Pos2, s: f64, selected: bool, hovered: bool, color: Color32) {
    let p = &el.params;
    let start = param_v2(p, "start");
    let end = param_v2(p, "end");
    let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| ((end[0] - start[0]).powi(2) + (end[1] - start[1]).powi(2)).sqrt());
    if l <= 1.0 { return; }
    let dx = (end[0] - start[0]) / l;
    let dy = (end[1] - start[1]) / l;
    let t = param_f64(p, "thickness", 150.0);
    let px = -dy * t / 2.0;
    let py = dx * t / 2.0;
    let quad = |a: [f64; 2], b: [f64; 2]| -> Vec<Pos2> {
        vec![to_screen([a[0] - px, a[1] - py]), to_screen([b[0] - px, b[1] - py]), to_screen([b[0] + px, b[1] + py]), to_screen([a[0] + px, a[1] + py])]
    };
    let stroke = if selected { Stroke::new(2.4_f32, theme::SELECT) } else if hovered { Stroke::new(1.8_f32, theme::ACCENT) } else { Stroke::new(1.0_f32, theme::with_alpha(Color32::BLACK, 170)) };
    painter.add(Shape::convex_polygon(quad(start, end), color, stroke));
    let mut ops: Vec<(f64, f64, String, f64)> = Vec::new();
    if let Some(arr) = p.get("openings").and_then(|v| v.as_array()) {
        for o in arr {
            ops.push((param_f64(o, "offset", 0.0), param_f64(o, "width", 0.0), param_str(o, "kind", "window").to_string(), param_f64(o, "sill", 900.0)));
        }
    }
    ops.sort_by(|a, b| a.0.partial_cmp(&b.0).unwrap_or(std::cmp::Ordering::Equal));
    for (off, w, kind, _sill) in &ops {
        let a = [start[0] + dx * *off, start[1] + dy * *off];
        let b = [start[0] + dx * (*off + *w), start[1] + dy * (*off + *w)];
        let cut = quad(a, b);
        painter.add(Shape::convex_polygon(cut, theme::BG, Stroke::NONE));
        let jamb = if kind == "door" { theme::material_color("wood") } else { theme::material_color("glass") };
        let jstroke = if selected { Stroke::new(2.0_f32, theme::SELECT) } else { Stroke::new(1.6_f32, jamb) };
        painter.line_segment([to_screen([a[0] - px, a[1] - py]), to_screen([a[0] + px, a[1] + py])], jstroke);
        painter.line_segment([to_screen([b[0] - px, b[1] - py]), to_screen([b[0] + px, b[1] + py])], jstroke);
        if kind == "door" {
            let hinge = a;
            let leaf_len = *w;
            let ang = std::f64::consts::FRAC_PI_2;
            let (sn, cs) = ang.sin_cos();
            let rx = dx * cs - dy * sn;
            let ry = dx * sn + dy * cs;
            let tip = [hinge[0] + rx * leaf_len, hinge[1] + ry * leaf_len];
            painter.line_segment([to_screen(hinge), to_screen(tip)], Stroke::new(1.8_f32, jamb));
            let mut arc = Vec::new();
            for k in 0..=14 {
                let th = (k as f64 / 14.0) * ang;
                let (s2, c2) = th.sin_cos();
                let ax = dx * c2 - dy * s2;
                let ay = dx * s2 + dy * c2;
                arc.push(to_screen([hinge[0] + ax * leaf_len, hinge[1] + ay * leaf_len]));
            }
            painter.add(Shape::line(arc, Stroke::new(1.0_f32, theme::with_alpha(jamb, 150))));
        } else {
            let g = theme::material_color("glass");
            painter.line_segment([to_screen([a[0], a[1]]), to_screen([b[0], b[1]])], Stroke::new(1.4_f32, g));
            let mid_a = [a[0] + px * 0.45, a[1] + py * 0.45];
            let mid_b = [b[0] + px * 0.45, b[1] + py * 0.45];
            painter.line_segment([to_screen(mid_a), to_screen(mid_b)], Stroke::new(1.0_f32, theme::with_alpha(g, 180)));
            let mid_c = [a[0] - px * 0.45, a[1] - py * 0.45];
            let mid_d = [b[0] - px * 0.45, b[1] - py * 0.45];
            painter.line_segment([to_screen(mid_c), to_screen(mid_d)], Stroke::new(1.0_f32, theme::with_alpha(g, 180)));
        }
    }
    let _ = (app, s);
}

fn draw_hud(app: &SelmApp, painter: &egui::Painter, rect: Rect) {
    let s = app.cam2d.scale;
    let step = nice_step(s);
    let bar_px = (step * s) as f32;
    let bar_x = rect.left() + 18.0;
    let bar_y = rect.bottom() - 26.0;
    painter.rect_filled(Rect::from_min_size(Pos2::new(bar_x - 10.0, bar_y - 26.0), egui::vec2(bar_px + 20.0, 40.0)), 6.0, theme::with_alpha(theme::PANEL, 220));
    painter.line_segment([Pos2::new(bar_x, bar_y), Pos2::new(bar_x + bar_px, bar_y)], Stroke::new(2.0_f32, theme::TEXT));
    painter.line_segment([Pos2::new(bar_x, bar_y - 4.0), Pos2::new(bar_x, bar_y + 4.0)], Stroke::new(2.0_f32, theme::TEXT));
    painter.line_segment([Pos2::new(bar_x + bar_px, bar_y - 4.0), Pos2::new(bar_x + bar_px, bar_y + 4.0)], Stroke::new(2.0_f32, theme::TEXT));
    let label = if step >= 1000.0 { format!("{:.0} m", step / 1000.0) } else { format!("{:.0} mm", step) };
    painter.text(Pos2::new(bar_x + bar_px / 2.0, bar_y - 12.0), Align2::CENTER_CENTER, label, FontId::proportional(11.0), theme::TEXT);

    let info = format!("X {:.0}  Y {:.0} mm   ·   {:.1}%", app.cursor_world[0], app.cursor_world[1], s * 100.0);
    painter.text(Pos2::new(rect.left() + 18.0, rect.top() + 16.0), Align2::LEFT_CENTER, info, FontId::monospace(11.0), theme::MUTED);

    let title = format!("2D PLAN  ·  {} elements  ·  {} layers  ·  {} selected", app.design.elements.len(), app.design.layers.len(), app.selected_indices().len());
    painter.text(Pos2::new(rect.right() - 18.0, rect.top() + 16.0), Align2::RIGHT_CENTER, title, FontId::proportional(11.0), theme::MUTED);
    painter.text(Pos2::new(rect.right() - 18.0, rect.bottom() - 18.0), Align2::RIGHT_CENTER, "LMB select · Shift+click multi-select · drag vertex handle to edit · drag pan · wheel zoom · Del delete · Ctrl+Z undo · arrows move", FontId::proportional(11.0), theme::with_alpha(theme::MUTED, 180));
    let _ = dist_point_segment;
}
