use egui::{Align2, Color32, FontId, Pos2, Rect, Shape, Stroke, StrokeKind};
use selm_core::design::{param_f64, param_str, param_v2};
use selm_core::math::{cross3, dot3, norm3, sub3};
use crate::scene;
use crate::state::{dist_point_segment, SelmApp};
use crate::theme;

fn clip_near(poly: &[[f64; 3]], near: f64) -> Vec<[f64; 3]> {
    let mut out: Vec<[f64; 3]> = Vec::with_capacity(6);
    let n = poly.len();
    for i in 0..n {
        let a = poly[i];
        let b = poly[(i + 1) % n];
        let ain = a[2] >= near;
        let bin = b[2] >= near;
        if ain { out.push(a); }
        if ain != bin {
            let t = (near - a[2]) / (b[2] - a[2]);
            out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, near]);
        }
    }
    out
}

fn can_walk(app: &SelmApp, pos: [f64; 2], radius: f64) -> bool {
    let (min, max) = scene::bounds_2d(&app.design);
    if pos[0] < min[0] - 600.0 || pos[0] > max[0] + 600.0 || pos[1] < min[1] - 600.0 || pos[1] > max[1] + 600.0 {
        return false;
    }
    let doors = scene::door_infos(&app.design);
    let mut di = 0usize;
    for el in &app.design.elements {
        if el.kind != "wall" { continue; }
        let p = &el.params;
        let a = param_v2(p, "start");
        let b = param_v2(p, "end");
        let l = p.get("length").and_then(|v| v.as_f64()).unwrap_or_else(|| ((b[0] - a[0]).powi(2) + (b[1] - a[1]).powi(2)).sqrt());
        if l <= 1.0 { continue; }
        let t = param_f64(p, "thickness", 150.0);
        let d = dist_point_segment(pos, a, b);
        let n_doors = p.get("openings").and_then(|v| v.as_array()).map(|arr| arr.iter().filter(|o| param_str(o, "kind", "window") == "door").count()).unwrap_or(0);
        if d < t / 2.0 + radius {
            let dx = (b[0] - a[0]) / l;
            let dy = (b[1] - a[1]) / l;
            let along = (pos[0] - a[0]) * dx + (pos[1] - a[1]) * dy;
            let mut passable = false;
            for k in 0..n_doors {
                let door = &doors[di + k];
                let open = app.walk.doors.get(di + k).copied().unwrap_or(0.0);
                if open > 0.5 && along >= door.offset - 40.0 && along <= door.offset + door.width + 40.0 {
                    passable = true;
                }
            }
            if !passable { return false; }
        }
        di += n_doors;
    }
    true
}

pub fn show(app: &mut SelmApp, ui: &mut egui::Ui) {
    let (response, painter) = ui.allocate_painter(ui.available_size(), egui::Sense::click_and_drag());
    let rect = response.rect;
    if rect.width() < 10.0 || rect.height() < 10.0 { return; }
    let painter = painter.with_clip_rect(rect);
    let dt = ui.input(|i| i.stable_dt).clamp(0.001, 0.1) as f64;
    let now = ui.input(|i| i.time);

    let doors = scene::door_infos(&app.design);
    if app.walk.doors.len() != doors.len() {
        app.walk.doors = vec![0.0; doors.len()];
        app.walk.door_target = vec![0.0; doors.len()];
    }

    if response.dragged_by(egui::PointerButton::Primary) {
        let d = response.drag_delta();
        app.walk.yaw -= d.x as f64 * 0.0042;
        app.walk.pitch = (app.walk.pitch - d.y as f64 * 0.0032).clamp(-1.1, 1.1);
    }

    let mut keys = Keys::default();
    ui.input(|i| {
        keys.w = i.key_down(egui::Key::W) || i.key_down(egui::Key::ArrowUp);
        keys.s = i.key_down(egui::Key::S) || i.key_down(egui::Key::ArrowDown);
        keys.a = i.key_down(egui::Key::A);
        keys.d = i.key_down(egui::Key::D);
        keys.left = i.key_down(egui::Key::ArrowLeft) || i.key_down(egui::Key::Q);
        keys.right = i.key_down(egui::Key::ArrowRight);
        keys.run = i.modifiers.shift;
        keys.e_pressed = i.key_pressed(egui::Key::E) || i.key_pressed(egui::Key::Space);
        keys.t_pressed = i.key_pressed(egui::Key::T);
        keys.m_pressed = i.key_pressed(egui::Key::M);
        keys.r_pressed = i.key_pressed(egui::Key::R);
    });
    if keys.t_pressed { app.walk.tour = !app.walk.tour; }
    if keys.m_pressed { app.walk.show_map = !app.walk.show_map; }
    if keys.r_pressed { app.reset_walk(); }

    let mut nearest_door: Option<(usize, f64)> = None;
    for (i, d) in doors.iter().enumerate() {
        let mid = d.midpoint();
        let dist = ((app.walk.pos[0] - mid[0]).powi(2) + (app.walk.pos[1] - mid[1]).powi(2)).sqrt();
        if dist < 1500.0 && nearest_door.map(|(_, bd)| dist < bd).unwrap_or(true) {
            nearest_door = Some((i, dist));
        }
    }
    if keys.e_pressed {
        if let Some((i, _)) = nearest_door {
            app.walk.door_target[i] = if app.walk.door_target[i] > 0.5 { 0.0 } else { 1.0 };
        }
    }

    let mut bob = 0.0f64;
    if app.walk.tour {
        let route = app.walk.route.clone();
        if route.len() >= 2 {
            if app.walk.tour_idx >= route.len() { app.walk.tour_idx = 0; }
            let target = route[app.walk.tour_idx];
            let dx = target[0] - app.walk.pos[0];
            let dy = target[1] - app.walk.pos[1];
            let dist = (dx * dx + dy * dy).sqrt();
            if dist < 320.0 {
                app.walk.tour_wait += dt;
                if app.walk.tour_wait > 0.35 {
                    app.walk.tour_wait = 0.0;
                    app.walk.tour_idx += 1;
                    if app.walk.tour_idx >= route.len() {
                        app.walk.tour_idx = 0;
                        app.walk.tour_loops += 1;
                    }
                }
            } else {
                let desired = dy.atan2(dx);
                let mut diff = desired - app.walk.yaw;
                while diff > std::f64::consts::PI { diff -= std::f64::consts::TAU; }
                while diff < -std::f64::consts::PI { diff += std::f64::consts::TAU; }
                app.walk.yaw += diff * (dt * 3.2).min(1.0);
                let speed = 1450.0;
                let step = (speed * dt).min(dist);
                app.walk.pos[0] += (dx / dist) * step;
                app.walk.pos[1] += (dy / dist) * step;
                app.walk.bob_t += dt * 7.5;
                bob = (app.walk.bob_t.sin() * 14.0).abs();
            }
            app.walk.pitch += (0.0 - app.walk.pitch) * (dt * 2.0).min(1.0);
        }
        for (i, d) in doors.iter().enumerate() {
            let mid = d.midpoint();
            let dist = ((app.walk.pos[0] - mid[0]).powi(2) + (app.walk.pos[1] - mid[1]).powi(2)).sqrt();
            if dist < 1700.0 { app.walk.door_target[i] = 1.0; }
        }
    } else {
        let mut speed = app.walk.speed * if keys.run { 2.1 } else { 1.0 };
        if keys.left { app.walk.yaw += dt * 2.2; }
        if keys.right { app.walk.yaw -= dt * 2.2; }
        let (sy, cy) = app.walk.yaw.sin_cos();
        let fwd = [cy, sy];
        let right = [sy, -cy];
        let mut mx = 0.0;
        let mut my = 0.0;
        if keys.w { mx += fwd[0]; my += fwd[1]; }
        if keys.s { mx -= fwd[0]; my -= fwd[1]; }
        if keys.d { mx += right[0]; my += right[1]; }
        if keys.a { mx -= right[0]; my -= right[1]; }
        let len = (mx * mx + my * my).sqrt();
        if len > 0.01 {
            mx /= len; my /= len;
            let step = speed * dt;
            let radius = 240.0;
            let nx = app.walk.pos[0] + mx * step;
            if can_walk(app, [nx, app.walk.pos[1]], radius) { app.walk.pos[0] = nx; } else { speed *= 0.4; }
            let ny = app.walk.pos[1] + my * step;
            if can_walk(app, [app.walk.pos[0], ny], radius) { app.walk.pos[1] = ny; } else { speed *= 0.4; }
            app.walk.bob_t += dt * (if keys.run { 11.0 } else { 7.5 });
            bob = (app.walk.bob_t.sin() * 14.0).abs() * (speed / app.walk.speed).min(1.2);
        }
    }
    for i in 0..app.walk.doors.len() {
        let target = app.walk.door_target[i];
        let cur = app.walk.doors[i];
        let delta = target - cur;
        let step = dt * 4.5;
        if delta.abs() <= step { app.walk.doors[i] = target; } else { app.walk.doors[i] = cur + delta.signum() * step; }
    }

    let rooms = scene::rooms(&app.design);
    let room_idx = scene::room_at(&rooms, app.walk.pos);
    let room_name = room_idx.map(|i| rooms[i].name.clone()).unwrap_or_else(|| "Outside".to_string());
    app.walk.last_room = room_name.clone();

    let eye_z = 150.0 + app.walk.eye_h + bob;
    let eye = [app.walk.pos[0], app.walk.pos[1], eye_z];
    let (sy, cy) = app.walk.yaw.sin_cos();
    let (sp, cp) = app.walk.pitch.sin_cos();
    let forward = [cp * cy, cp * sy, sp];
    let right = norm3(cross3(forward, [0.0, 0.0, 1.0]));
    let up = cross3(right, forward);
    let fov = app.walk.fov.to_radians();
    let f = rect.height() as f64 * 0.5 / (fov / 2.0).tan();
    let cx = rect.center().x as f64;
    let cy_s = rect.center().y as f64;
    let near = 55.0f64;

    draw_sky(&painter, rect);

    let to_cam = |p: [f64; 3]| -> [f64; 3] {
        let d = sub3(p, eye);
        [dot3(d, right), dot3(d, up), dot3(d, forward)]
    };
    let project = |c: [f64; 3]| -> Pos2 { Pos2::new((cx + f * c[0] / c[2]) as f32, (cy_s - f * c[1] / c[2]) as f32) };

    if app.show_grid {
        let (min, max) = scene::bounds_2d(&app.design);
        let pad = 3000.0;
        let x0 = ((min[0] - pad) / 1000.0).floor() * 1000.0;
        let x1 = ((max[0] + pad) / 1000.0).ceil() * 1000.0;
        let y0 = ((min[1] - pad) / 1000.0).floor() * 1000.0;
        let y1 = ((max[1] + pad) / 1000.0).ceil() * 1000.0;
        let mut x = x0;
        while x <= x1 + 1.0 {
            let a = to_cam([x, y0, 0.0]);
            let b = to_cam([x, y1, 0.0]);
            if a[2] > near && b[2] > near {
                painter.line_segment([project(a), project(b)], Stroke::new(1.0_f32, Color32::from_rgb(30, 40, 52)));
            }
            x += 1000.0;
        }
        let mut y = y0;
        while y <= y1 + 1.0 {
            let a = to_cam([x0, y, 0.0]);
            let b = to_cam([x1, y, 0.0]);
            if a[2] > near && b[2] > near {
                painter.line_segment([project(a), project(b)], Stroke::new(1.0_f32, Color32::from_rgb(30, 40, 52)));
            }
            y += 1000.0;
        }
    }

    let mut tris = scene::build_scene(&app.design, &|l| app.layer_visible(l), &app.walk.doors, true);
    {
        let (min, max) = scene::bounds_2d(&app.design);
        let pad = 14000.0;
        let x0 = min[0] - pad; let x1 = max[0] + pad; let y0 = min[1] - pad; let y1 = max[1] + pad;
        let z = -2.0;
        let g = Color32::from_rgb(52, 78, 52);
        let a = [x0, y0, z]; let b = [x1, y0, z]; let c = [x1, y1, z]; let d = [x0, y1, z];
        tris.push(scene::Tri { a, b, c, color: g, element: usize::MAX, glass: false });
        tris.push(scene::Tri { a, b: c, c: d, color: g, element: usize::MAX, glass: false });
    }
    let light = norm3([-0.35, -0.5, 0.78]);
    let mut list: Vec<(f64, Vec<Pos2>, Color32, Color32, f32)> = Vec::with_capacity(tris.len());
    for t in &tris {
        let n = norm3(cross3(sub3(t.b, t.a), sub3(t.c, t.a)));
        let ca = to_cam(t.a);
        let cb = to_cam(t.b);
        let cc = to_cam(t.c);
        let clipped = clip_near(&[ca, cb, cc], near);
        if clipped.len() < 3 { continue; }
        let pts: Vec<Pos2> = clipped.iter().map(|&c| project(c)).collect();
        let mut area2 = 0.0f32;
        let mut longest = 1e-3f32;
        for i in 0..pts.len() {
            let p = pts[i];
            let q = pts[(i + 1) % pts.len()];
            area2 += p.x * q.y - q.x * p.y;
            longest = longest.max((q - p).length());
        }
        let area = area2.abs() * 0.5;
        if area < 0.75 || 2.0 * area / longest < 1.0 { continue; }
        let depth: f64 = clipped.iter().map(|c| c[2]).sum::<f64>() / clipped.len() as f64;
        let ndl = dot3(n, light).abs();
        let fog = (depth / 26000.0).clamp(0.0, 0.55);
        let base = t.color;
        let fill = if t.glass {
            Color32::from_rgb((base.r() as f64 * 0.62 + 14.0) as u8, (base.g() as f64 * 0.72 + 18.0) as u8, (base.b() as f64 * 0.82 + 24.0) as u8)
        } else {
            let head = (1.0 - (depth / 5200.0).min(1.0)) * 0.22;
            let k = (0.40 + 0.60 * ndl + head).min(1.25);
            let r = (base.r() as f64 * k * (1.0 - fog) + 18.0 * fog).min(255.0) as u8;
            let g = (base.g() as f64 * k * (1.0 - fog) + 24.0 * fog).min(255.0) as u8;
            let b = (base.b() as f64 * k * (1.0 - fog) + 32.0 * fog).min(255.0) as u8;
            Color32::from_rgb(r, g, b)
        };
        let edge = if t.glass {
            Color32::from_rgba_unmultiplied(210, 235, 255, 80)
        } else {
            Color32::from_rgba_unmultiplied((fill.r() as f32 * 0.5) as u8, (fill.g() as f32 * 0.5) as u8, (fill.b() as f32 * 0.5) as u8, 150)
        };
        list.push((depth, pts, fill, edge, if t.glass { 0.4 } else { 0.5 }));
    }
    list.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap_or(std::cmp::Ordering::Equal));
    for (_, pts, fill, edge, w) in list {
        let n = pts.len();
        painter.add(Shape::convex_polygon(pts.clone(), fill, Stroke::NONE));
        let st = Stroke::new(w, edge);
        for i in 0..n {
            painter.line_segment([pts[i], pts[(i + 1) % n]], st);
        }
    }

    // crosshair
    let c = rect.center();
    painter.circle_stroke(c, 3.0, Stroke::new(1.2_f32, theme::with_alpha(theme::TEXT, 160)));
    painter.line_segment([Pos2::new(c.x - 9.0, c.y), Pos2::new(c.x - 4.0, c.y)], Stroke::new(1.0_f32, theme::with_alpha(theme::TEXT, 120)));
    painter.line_segment([Pos2::new(c.x + 4.0, c.y), Pos2::new(c.x + 9.0, c.y)], Stroke::new(1.0_f32, theme::with_alpha(theme::TEXT, 120)));

    if app.walk.show_map { draw_minimap(app, &painter, rect, &doors, &rooms); }

    // HUD top-left
    let hud_rect = Rect::from_min_size(Pos2::new(rect.left() + 14.0, rect.top() + 14.0), egui::vec2(330.0, 66.0));
    painter.rect_filled(hud_rect, 8.0, theme::with_alpha(theme::PANEL, 215));
    painter.rect_stroke(hud_rect, 8.0, Stroke::new(1.0_f32, theme::BORDER), StrokeKind::Inside);
    painter.text(Pos2::new(hud_rect.left() + 12.0, hud_rect.top() + 16.0), Align2::LEFT_CENTER, format!("WALKTHROUGH  ·  {}", app.design.name), FontId::proportional(12.0), theme::TEXT);
    painter.text(Pos2::new(hud_rect.left() + 12.0, hud_rect.top() + 34.0), Align2::LEFT_CENTER, format!("Room: {}", room_name), FontId::proportional(12.0), theme::ACCENT);
    let mode = if app.walk.tour { format!("AUTO-TOUR  ·  waypoint {}/{}", app.walk.tour_idx + 1, app.walk.route.len().max(1)) } else { format!("MANUAL  ·  {:.1} m/s  ·  WASD move · drag look · Shift run", app.walk.speed / 1000.0) };
    painter.text(Pos2::new(hud_rect.left() + 12.0, hud_rect.top() + 51.0), Align2::LEFT_CENTER, mode, FontId::proportional(11.0), theme::MUTED);

    // bottom bar
    let bar = Rect::from_min_size(Pos2::new(rect.left() + 14.0, rect.bottom() - 44.0), egui::vec2(rect.width() - 28.0, 30.0));
    painter.rect_filled(bar, 8.0, theme::with_alpha(theme::PANEL, 205));
    painter.text(Pos2::new(bar.left() + 12.0, bar.center().y), Align2::LEFT_CENTER, format!("X {:.0}  Y {:.0}  Z {:.0} mm   ·   yaw {:.0}°", app.walk.pos[0], app.walk.pos[1], eye_z, app.walk.yaw.to_degrees()), FontId::monospace(11.0), theme::MUTED);
    painter.text(Pos2::new(bar.right() - 12.0, bar.center().y), Align2::RIGHT_CENTER, "WASD move · drag look · E door · T auto-tour · M map · R reset", FontId::proportional(11.0), theme::with_alpha(theme::MUTED, 190));

    if let Some((i, dist)) = nearest_door {
        let open = app.walk.doors.get(i).copied().unwrap_or(0.0) > 0.5;
        let prompt = if app.walk.tour { format!("Door {} · {}", i + 1, if open { "open" } else { "opening" }) } else { format!("[E] {} door  ({} mm)", if open { "Close" } else { "Open" }, dist as i32) };
        let pr = Rect::from_center_size(Pos2::new(rect.center().x, rect.bottom() - 78.0), egui::vec2(220.0, 30.0));
        painter.rect_filled(pr, 8.0, theme::with_alpha(theme::PANEL, 230));
        painter.rect_stroke(pr, 8.0, Stroke::new(1.0_f32, theme::ACCENT), StrokeKind::Inside);
        painter.text(pr.center(), Align2::CENTER_CENTER, prompt, FontId::proportional(12.0), theme::TEXT);
    }

    if app.walk.tour && app.walk.route.len() >= 2 {
        let progress = (app.walk.tour_idx as f32 + 0.5) / app.walk.route.len() as f32;
        let pr = Rect::from_min_size(Pos2::new(rect.center().x - 150.0, rect.top() + 16.0), egui::vec2(300.0, 6.0));
        painter.rect_filled(pr, 3.0, theme::with_alpha(theme::PANEL, 220));
        let fill = Rect::from_min_size(pr.min, egui::vec2(pr.width() * progress.clamp(0.0, 1.0), pr.height()));
        painter.rect_filled(fill, 3.0, theme::ACCENT);
    }
    let _ = (now, dt);
}

#[derive(Default)]
struct Keys { w: bool, s: bool, a: bool, d: bool, left: bool, right: bool, run: bool, e_pressed: bool, t_pressed: bool, m_pressed: bool, r_pressed: bool }

fn draw_sky(painter: &egui::Painter, rect: Rect) {
    let top = Color32::from_rgb(12, 18, 28);
    let horizon = Color32::from_rgb(46, 62, 82);
    let ground = Color32::from_rgb(18, 22, 28);
    let bands = 24;
    for i in 0..bands {
        let t0 = i as f32 / bands as f32;
        let t1 = (i + 1) as f32 / bands as f32;
        let c = if t0 < 0.55 {
            let k = t0 / 0.55;
            Color32::from_rgb((top.r() as f32 + (horizon.r() as f32 - top.r() as f32) * k) as u8, (top.g() as f32 + (horizon.g() as f32 - top.g() as f32) * k) as u8, (top.b() as f32 + (horizon.b() as f32 - top.b() as f32) * k) as u8)
        } else {
            let k = (t0 - 0.55) / 0.45;
            Color32::from_rgb((horizon.r() as f32 + (ground.r() as f32 - horizon.r() as f32) * k) as u8, (horizon.g() as f32 + (ground.g() as f32 - horizon.g() as f32) * k) as u8, (horizon.b() as f32 + (ground.b() as f32 - horizon.b() as f32) * k) as u8)
        };
        let r = Rect::from_min_max(Pos2::new(rect.left(), rect.top() + rect.height() * t0), Pos2::new(rect.right(), rect.top() + rect.height() * t1 + 1.0));
        painter.rect_filled(r, 0.0, c);
    }
}

fn draw_minimap(app: &SelmApp, painter: &egui::Painter, rect: Rect, doors: &[scene::DoorInfo], rooms: &[scene::RoomInfo]) {
    let size = 220.0;
    let map = Rect::from_min_size(Pos2::new(rect.right() - size - 16.0, rect.top() + 16.0), egui::vec2(size, size));
    painter.rect_filled(map, 8.0, theme::with_alpha(theme::PANEL, 225));
    painter.rect_stroke(map, 8.0, Stroke::new(1.0_f32, theme::BORDER), StrokeKind::Inside);
    let (min, max) = scene::bounds_2d(&app.design);
    let bw = (max[0] - min[0]).max(1000.0);
    let bh = (max[1] - min[1]).max(1000.0);
    let inner = map.shrink(10.0);
    let s = (inner.width() as f64 / bw).min(inner.height() as f64 / bh);
    let ox = inner.center().x as f64 - (min[0] + max[0]) / 2.0 * s;
    let oy = inner.center().y as f64 + (min[1] + max[1]) / 2.0 * s;
    let to_map = |w: [f64; 2]| -> Pos2 { Pos2::new((ox + w[0] * s) as f32, (oy - w[1] * s) as f32) };
    let clip = painter.with_clip_rect(inner);

    for r in rooms {
        let pts: Vec<Pos2> = r.polygon.iter().map(|p| to_map(*p)).collect();
        if pts.len() >= 3 {
            let col = if r.name == app.walk.last_room { theme::with_alpha(theme::ACCENT, 70) } else { theme::with_alpha(theme::MUTED, 28) };
            clip.add(Shape::convex_polygon(pts, col, Stroke::new(0.8_f32, theme::with_alpha(theme::MUTED, 90))));
        }
    }
    for el in &app.design.elements {
        if el.kind != "wall" || !app.layer_visible(&el.layer) { continue; }
        let p = &el.params;
        let a = to_map(param_v2(p, "start"));
        let b = to_map(param_v2(p, "end"));
        clip.line_segment([a, b], Stroke::new(2.2_f32, theme::with_alpha(theme::TEXT, 170)));
    }
    for (i, d) in doors.iter().enumerate() {
        let mid = to_map(d.midpoint());
        let open = app.walk.doors.get(i).copied().unwrap_or(0.0);
        let col = if open > 0.5 { theme::ACCENT2 } else { theme::WARN };
        clip.circle_filled(mid, 3.0, col);
    }
    if app.walk.route.len() >= 2 {
        let pts: Vec<Pos2> = app.walk.route.iter().map(|p| to_map(*p)).collect();
        clip.add(Shape::line(pts, Stroke::new(1.2_f32, theme::with_alpha(theme::ACCENT, 150))));
    }
    let pp = to_map(app.walk.pos);
    let (sy, cy) = app.walk.yaw.sin_cos();
    let fwd = egui::vec2(cy as f32, -sy as f32);
    let side = egui::vec2(-fwd.y, fwd.x);
    let tip = pp + fwd * 9.0;
    let l = pp - fwd * 5.0 + side * 5.0;
    let r = pp - fwd * 5.0 - side * 5.0;
    clip.add(Shape::convex_polygon(vec![tip, l, r], theme::SELECT, Stroke::new(1.0_f32, theme::PANEL)));
    let cone = 26.0f32;
    let c1 = pp + (fwd * cone.to_radians().cos() + side * cone.to_radians().sin()) * 26.0;
    let c2 = pp + (fwd * cone.to_radians().cos() - side * cone.to_radians().sin()) * 26.0;
    clip.add(Shape::convex_polygon(vec![pp, c1, c2], theme::with_alpha(theme::SELECT, 26), Stroke::NONE));
    painter.text(Pos2::new(map.left() + 10.0, map.top() + 12.0), Align2::LEFT_CENTER, "MINIMAP", FontId::proportional(10.0), theme::MUTED);
}
