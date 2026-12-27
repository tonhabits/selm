use egui::{Align2, Color32, FontId, Pos2, Rect, Shape, Stroke};
use selm_core::design::{param_f64, param_str};
use selm_core::math::{cross3, dot3, norm3, sub3};
use crate::scene;
use crate::state::SelmApp;
use crate::theme;

pub struct Camera {
    pub eye: [f64; 3],
    pub right: [f64; 3],
    pub up: [f64; 3],
    pub forward: [f64; 3],
    pub f: f64,
    pub cx: f64,
    pub cy: f64,
}

impl Camera {
    pub fn project(&self, p: [f64; 3]) -> Option<(Pos2, f64)> {
        let d = sub3(p, self.eye);
        let x = dot3(d, self.right);
        let y = dot3(d, self.up);
        let z = dot3(d, self.forward);
        if z < 40.0 { return None; }
        Some((Pos2::new((self.cx + self.f * x / z) as f32, (self.cy - self.f * y / z) as f32), z))
    }
}

pub fn shade(base: Color32, n: [f64; 3], light: [f64; 3], glass: bool) -> Color32 {
    if glass {
        return Color32::from_rgb((base.r() as f64 * 0.62 + 14.0) as u8, (base.g() as f64 * 0.72 + 18.0) as u8, (base.b() as f64 * 0.82 + 24.0) as u8);
    }
    let ndl = dot3(n, light).abs();
    let k = 0.36 + 0.64 * ndl;
    Color32::from_rgb((base.r() as f64 * k).min(255.0) as u8, (base.g() as f64 * k).min(255.0) as u8, (base.b() as f64 * k).min(255.0) as u8)
}

pub fn show(app: &mut SelmApp, ui: &mut egui::Ui) {
    let (response, painter) = ui.allocate_painter(ui.available_size(), egui::Sense::click_and_drag());
    let rect = response.rect;
    if rect.width() < 10.0 || rect.height() < 10.0 { return; }
    let painter = painter.with_clip_rect(rect);

    if response.dragged_by(egui::PointerButton::Primary) {
        let d = response.drag_delta();
        app.cam3d.yaw -= d.x as f64 * 0.008;
        app.cam3d.pitch = (app.cam3d.pitch + d.y as f64 * 0.008).clamp(-1.45, 1.45);
    }
    if response.dragged_by(egui::PointerButton::Secondary) || response.dragged_by(egui::PointerButton::Middle) {
        let d = response.drag_delta();
        let (sy, cy) = app.cam3d.yaw.sin_cos();
        let (sp, cp) = app.cam3d.pitch.sin_cos();
        let dir = [cp * cy, cp * sy, sp];
        let forward = [-dir[0], -dir[1], -dir[2]];
        let right = norm3(cross3(forward, [0.0, 0.0, 1.0]));
        let up = cross3(right, forward);
        let k = app.cam3d.dist * 0.0014;
        for i in 0..3 {
            app.cam3d.target[i] += -right[i] * d.x as f64 * k + up[i] * d.y as f64 * k;
        }
    }
    if response.hovered() {
        let scroll = ui.input(|i| i.smooth_scroll_delta.y);
        if scroll.abs() > 0.01 {
            app.cam3d.dist = (app.cam3d.dist * (-scroll as f64 * 0.0015).exp()).clamp(800.0, 500000.0);
        }
    }
    if response.double_clicked() { app.fit_3d(); }

    draw_sky(&painter, rect);

    let (sy, cy) = app.cam3d.yaw.sin_cos();
    let (sp, cp) = app.cam3d.pitch.sin_cos();
    let dir = [cp * cy, cp * sy, sp];
    let eye = [app.cam3d.target[0] + dir[0] * app.cam3d.dist, app.cam3d.target[1] + dir[1] * app.cam3d.dist, app.cam3d.target[2] + dir[2] * app.cam3d.dist];
    let forward = [-dir[0], -dir[1], -dir[2]];
    let right = norm3(cross3(forward, [0.0, 0.0, 1.0]));
    let up = cross3(right, forward);
    let fov = 50.0f64.to_radians();
    let cam = Camera { eye, right, up, forward, f: rect.height() as f64 * 0.5 / (fov / 2.0).tan(), cx: rect.center().x as f64, cy: rect.center().y as f64 };

    draw_ground(&painter, &cam, app);

    let tris = scene::build_scene(&app.design, &|l| app.layer_visible(l), &[], false);
    let light = norm3([-0.45, -0.55, 0.72]);
    let mut draw_list: Vec<(f64, [Pos2; 3], Color32, Color32, f32)> = Vec::with_capacity(tris.len());
    for t in &tris {
        let n = norm3(cross3(sub3(t.b, t.a), sub3(t.c, t.a)));
        let (Some((pa, za)), Some((pb, zb)), Some((pc, zc))) = (cam.project(t.a), cam.project(t.b), cam.project(t.c)) else { continue; };
        let area = ((pb.x - pa.x) * (pc.y - pa.y) - (pc.x - pa.x) * (pb.y - pa.y)).abs() / 2.0;
        let longest = (pb - pa).length().max((pc - pb).length()).max((pa - pc).length()).max(1e-3);
        let altitude = 2.0 * area / longest;
        if area < 0.75 || altitude < 1.0 { continue; }
        let depth = (za + zb + zc) / 3.0;
        let fill = shade(t.color, n, light, t.glass);
        let selected = app.selected == Some(t.element);
        let edge = if selected {
            theme::SELECT
        } else if t.glass {
            theme::with_alpha(Color32::from_rgb(200, 230, 255), 90)
        } else {
            Color32::from_rgba_unmultiplied((fill.r() as f32 * 0.45) as u8, (fill.g() as f32 * 0.45) as u8, (fill.b() as f32 * 0.45) as u8, 170)
        };
        let w = if selected { 1.6 } else { 0.55 };
        draw_list.push((depth, [pa, pb, pc], fill, edge, w));
    }
    draw_list.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
    for (_, pts, fill, edge, w) in draw_list {
        painter.add(Shape::convex_polygon(pts.to_vec(), fill, Stroke::NONE));
        let st = Stroke::new(w, edge);
        painter.line_segment([pts[0], pts[1]], st);
        painter.line_segment([pts[1], pts[2]], st);
        painter.line_segment([pts[2], pts[0]], st);
    }

    if app.show_labels {
        for el in &app.design.elements {
            if el.kind != "label" || !app.layer_visible(&el.layer) { continue; }
            let p = &el.params;
            let pos = [param_f64(p, "x", 0.0), param_f64(p, "y", 0.0), param_f64(p, "z", 0.0) + 1500.0];
            if let Some((sp, _)) = cam.project(pos) {
                if rect.contains(sp) {
                    let text = param_str(p, "text", "");
                    painter.text(sp, Align2::CENTER_CENTER, text, FontId::proportional(12.0), theme::with_alpha(theme::TEXT, 220));
                }
            }
        }
    }

    draw_compass(&painter, rect, app);
    let hud = format!("3D MODEL  ·  {} triangles  ·  {} elements", tris.len(), app.design.elements.len());
    painter.text(Pos2::new(rect.left() + 18.0, rect.top() + 16.0), Align2::LEFT_CENTER, hud, FontId::proportional(11.0), theme::MUTED);
    let cam_info = format!("yaw {:.0}°  pitch {:.0}°  dist {:.1} m", app.cam3d.yaw.to_degrees(), app.cam3d.pitch.to_degrees(), app.cam3d.dist / 1000.0);
    painter.text(Pos2::new(rect.left() + 18.0, rect.bottom() - 18.0), Align2::LEFT_CENTER, cam_info, FontId::monospace(11.0), theme::MUTED);
    painter.text(Pos2::new(rect.right() - 18.0, rect.bottom() - 18.0), Align2::RIGHT_CENTER, "drag orbit · right-drag pan · wheel zoom · double-click fit", FontId::proportional(11.0), theme::with_alpha(theme::MUTED, 180));
}

fn draw_sky(painter: &egui::Painter, rect: Rect) {
    let top = Color32::from_rgb(10, 14, 20);
    let bottom = Color32::from_rgb(26, 36, 48);
    let bands = 16;
    for i in 0..bands {
        let t0 = i as f32 / bands as f32;
        let t1 = (i + 1) as f32 / bands as f32;
        let c = Color32::from_rgb(
            (top.r() as f32 + (bottom.r() as f32 - top.r() as f32) * t0) as u8,
            (top.g() as f32 + (bottom.g() as f32 - top.g() as f32) * t0) as u8,
            (top.b() as f32 + (bottom.b() as f32 - top.b() as f32) * t0) as u8,
        );
        let r = Rect::from_min_max(Pos2::new(rect.left(), rect.top() + rect.height() * t0), Pos2::new(rect.right(), rect.top() + rect.height() * t1 + 1.0));
        painter.rect_filled(r, 0.0, c);
    }
}

fn draw_ground(painter: &egui::Painter, cam: &Camera, app: &SelmApp) {
    let (min, max) = scene::bounds_2d(&app.design);
    let pad = ((max[0] - min[0]).max(max[1] - min[1]) * 0.35).max(4000.0);
    let gx0 = min[0] - pad; let gx1 = max[0] + pad; let gy0 = min[1] - pad; let gy1 = max[1] + pad;
    let corners = [[gx0, gy0, 0.0], [gx1, gy0, 0.0], [gx1, gy1, 0.0], [gx0, gy1, 0.0]];
    let proj: Vec<Pos2> = corners.iter().filter_map(|&c| cam.project(c).map(|(p, _)| p)).collect();
    if proj.len() == 4 {
        painter.add(Shape::convex_polygon(proj, Color32::from_rgb(15, 20, 27), Stroke::new(1.0_f32, Color32::from_rgb(30, 40, 52))));
    }
    if !app.show_grid { return; }
    let pad = 1200.0;
    let x0 = ((min[0] - pad) / 1000.0).floor() * 1000.0;
    let x1 = ((max[0] + pad) / 1000.0).ceil() * 1000.0;
    let y0 = ((min[1] - pad) / 1000.0).floor() * 1000.0;
    let y1 = ((max[1] + pad) / 1000.0).ceil() * 1000.0;
    let mut x = x0;
    while x <= x1 + 1.0 {
        let major = ((x / 1000.0).round() as i64) % 5 == 0;
        let col = if major { Color32::from_rgb(40, 52, 68) } else { Color32::from_rgb(26, 34, 46) };
        if let (Some((a, _)), Some((b, _))) = (cam.project([x, y0, 0.0]), cam.project([x, y1, 0.0])) {
            painter.line_segment([a, b], Stroke::new(1.0_f32, col));
        }
        x += 1000.0;
    }
    let mut y = y0;
    while y <= y1 + 1.0 {
        let major = ((y / 1000.0).round() as i64) % 5 == 0;
        let col = if major { Color32::from_rgb(40, 52, 68) } else { Color32::from_rgb(26, 34, 46) };
        if let (Some((a, _)), Some((b, _))) = (cam.project([x0, y, 0.0]), cam.project([x1, y, 0.0])) {
            painter.line_segment([a, b], Stroke::new(1.0_f32, col));
        }
        y += 1000.0;
    }
    if let (Some((a, _)), Some((b, _))) = (cam.project([x0, 0.0, 0.0]), cam.project([x1, 0.0, 0.0])) {
        painter.line_segment([a, b], Stroke::new(1.4_f32, theme::with_alpha(theme::DANGER, 160)));
    }
    if let (Some((a, _)), Some((b, _))) = (cam.project([0.0, y0, 0.0]), cam.project([0.0, y1, 0.0])) {
        painter.line_segment([a, b], Stroke::new(1.4_f32, theme::with_alpha(theme::ACCENT2, 160)));
    }
}

fn draw_compass(painter: &egui::Painter, rect: Rect, app: &SelmApp) {
    let center = Pos2::new(rect.right() - 46.0, rect.top() + 46.0);
    painter.circle_filled(center, 26.0, theme::with_alpha(theme::PANEL, 210));
    painter.circle_stroke(center, 26.0, Stroke::new(1.0_f32, theme::BORDER));
    let (sy, cy) = app.cam3d.yaw.sin_cos();
    let (sp, cp) = app.cam3d.pitch.sin_cos();
    let dir = [cp * cy, cp * sy, sp];
    let forward = [-dir[0], -dir[1], -dir[2]];
    let right = norm3(cross3(forward, [0.0, 0.0, 1.0]));
    let up = cross3(right, forward);
    let north = [0.0, 1.0, 0.0];
    let nx = dot3(north, right);
    let ny = dot3(north, up);
    let len = (nx * nx + ny * ny).sqrt().max(1e-6);
    let tip = Pos2::new(center.x + (nx / len) as f32 * 18.0, center.y - (ny / len) as f32 * 18.0);
    painter.line_segment([center, tip], Stroke::new(2.2_f32, theme::DANGER));
    painter.text(Pos2::new(center.x + (nx / len) as f32 * 20.0, center.y - (ny / len) as f32 * 20.0), Align2::CENTER_CENTER, "N", FontId::proportional(10.0), theme::TEXT);
}
