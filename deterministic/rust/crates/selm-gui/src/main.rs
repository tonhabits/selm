#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod panels;
mod scene;
mod state;
mod theme;
mod view2d;
mod view3d;
mod walkthrough;

use egui::{Color32, RichText, Stroke};
use state::{GuiArgs, SelmApp, Tab};
use std::time::Instant;

fn parse_args() -> GuiArgs {
    let mut args = GuiArgs {
        file: None, tab: None, screenshot: None, frames: 24, tour: false, exit_after: None, exit_seconds: None, size: [1280.0, 800.0],
        render_out: None, render_camera: None, render_spp: None, render_size: None, render_bounces: None, render_exposure: None, render_hour: None,
        selftest: None,
    };
    let argv: Vec<String> = std::env::args().skip(1).collect();
    let mut export_all: Option<String> = None;
    let mut i = 0;
    while i < argv.len() {
        let a = &argv[i];
        match a.as_str() {
            "--tab" => { i += 1; if let Some(v) = argv.get(i) { args.tab = Tab::from_str(v); } }
            "--screenshot" => { i += 1; if let Some(v) = argv.get(i) { args.screenshot = Some(v.clone()); } }
            "--frames" => { i += 1; if let Some(v) = argv.get(i) { args.frames = v.parse().unwrap_or(24); } }
            "--tour" => { args.tour = true; }
            "--exit-after" => { i += 1; if let Some(v) = argv.get(i) { args.exit_after = v.parse().ok(); } }
            "--seconds" => { i += 1; if let Some(v) = argv.get(i) { args.exit_seconds = v.parse().ok(); } }
            "--size" => { i += 1; if let Some(v) = argv.get(i) { if let Some((w, h)) = v.split_once('x') { args.size = [w.parse().unwrap_or(1280.0), h.parse().unwrap_or(800.0)]; } } }
            "--export-all" => { i += 1; if let Some(v) = argv.get(i) { export_all = Some(v.clone()); } }
            "--render-out" => { i += 1; if let Some(v) = argv.get(i) { args.render_out = Some(v.clone()); } }
            "--render-camera" => { i += 1; if let Some(v) = argv.get(i) { args.render_camera = Some(v.clone()); } }
            "--render-spp" => { i += 1; if let Some(v) = argv.get(i) { args.render_spp = v.parse().ok(); } }
            "--render-bounces" => { i += 1; if let Some(v) = argv.get(i) { args.render_bounces = v.parse().ok(); } }
            "--render-exposure" => { i += 1; if let Some(v) = argv.get(i) { args.render_exposure = v.parse().ok(); } }
            "--render-hour" => { i += 1; if let Some(v) = argv.get(i) { args.render_hour = v.parse().ok(); } }
            "--selftest" => { i += 1; if let Some(v) = argv.get(i) { args.selftest = Some(v.clone()); } }
            "--render-size" => { i += 1; if let Some(v) = argv.get(i) { if let Some((w, h)) = v.split_once('x') { if let (Ok(w), Ok(h)) = (w.parse(), h.parse()) { args.render_size = Some([w, h]); } } } }
            "--help" | "-h" => {
                println!("selm-gui [file] [--tab plan|3d|walk|takeoff|layers|inspector|nano|render|files] [--tour] [--screenshot out.png --frames N] [--seconds S] [--size WxH] [--render-out out.png --render-camera exterior|interior --render-spp N --render-size WxH --render-bounces N --render-exposure X --render-hour H]");
                std::process::exit(0);
            }
            other => { if !other.starts_with("--") { args.file = Some(other.to_string()); } }
        }
        i += 1;
    }
    if let Some(dir) = export_all {
        let mut a = args;
        a.file = a.file.take();
        let mut app = SelmApp::new(&a);
        app.export_dir = dir;
        for fmt in ["dxf", "dwg", "skp", "glb", "obj", "stl", "ifc", "dae", "svg", "png", "pdf", "json", "dsl", "walkthrough.html", "takeoff.csv"] {
            app.export(fmt);
            println!("{}", app.status);
        }
        std::process::exit(0);
    }
    args
}

fn save_png(path: &str, image: &egui::ColorImage) -> Result<(), String> {
    let [w, h] = image.size;
    let mut buf = Vec::with_capacity(w * h * 4);
    for p in &image.pixels {
        buf.extend_from_slice(&[p.r(), p.g(), p.b(), p.a()]);
    }
    let file = std::fs::File::create(path).map_err(|e| e.to_string())?;
    let mut enc = png::Encoder::new(std::io::BufWriter::new(file), w as u32, h as u32);
    enc.set_color(png::ColorType::Rgba);
    enc.set_depth(png::BitDepth::Eight);
    let mut writer = enc.write_header().map_err(|e| e.to_string())?;
    writer.write_image_data(&buf).map_err(|e| e.to_string())?;
    Ok(())
}

impl eframe::App for SelmApp {
    fn update(&mut self, ctx: &egui::Context, _frame: &mut eframe::Frame) {
        self.frame_count += 1;
        let now = Instant::now();
        let dt = now.duration_since(self.last_frame).as_secs_f32();
        if dt > 0.0001 {
            self.fps = self.fps * 0.9 + (1.0 / dt) * 0.1;
        }
        self.last_frame = now;

        self.poll_render(ctx);
        self.run_selftest(ctx);
        if let Some((_, t)) = &mut self.toast {
            *t -= dt as f64;
            if *t <= 0.0 { self.toast = None; }
        }

        if let Some(secs) = self.exit_seconds {
            if self.start.elapsed().as_secs_f32() >= secs {
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
            }
        }
        if let Some(n) = self.exit_after {
            if self.frame_count >= n as u64 {
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
            }
        }

        // keyboard shortcuts
        if !ctx.wants_keyboard_input() {
            let keys = ctx.input(|i| {
                let mut pressed = Vec::new();
                for (k, t) in [
                    (egui::Key::Num1, Tab::Plan), (egui::Key::Num2, Tab::Model), (egui::Key::Num3, Tab::Walk), (egui::Key::Num4, Tab::Takeoff),
                    (egui::Key::Num5, Tab::Layers), (egui::Key::Num6, Tab::Inspector), (egui::Key::Num7, Tab::Nano), (egui::Key::Num8, Tab::Render), (egui::Key::Num9, Tab::Files),
                ] {
                    if i.key_pressed(k) { pressed.push(t); }
                }
                let save = i.modifiers.command && i.key_pressed(egui::Key::S);
                let undo = i.modifiers.command && !i.modifiers.shift && i.key_pressed(egui::Key::Z);
                let redo = (i.modifiers.command && i.key_pressed(egui::Key::Y)) || (i.modifiers.command && i.modifiers.shift && i.key_pressed(egui::Key::Z));
                let del = i.key_pressed(egui::Key::Delete) || i.key_pressed(egui::Key::Backspace);
                let dup = i.modifiers.command && i.key_pressed(egui::Key::D);
                let esc = i.key_pressed(egui::Key::Escape);
                let sel_all = i.modifiers.command && i.key_pressed(egui::Key::A);
                let step = if i.modifiers.shift { 1000.0 } else { 100.0 };
                let mut mv = (0.0, 0.0);
                if i.key_pressed(egui::Key::ArrowLeft) { mv.0 -= step; }
                if i.key_pressed(egui::Key::ArrowRight) { mv.0 += step; }
                if i.key_pressed(egui::Key::ArrowUp) { mv.1 += step; }
                if i.key_pressed(egui::Key::ArrowDown) { mv.1 -= step; }
                (pressed, save, undo, redo, del, dup, esc, mv, sel_all)
            });
            if let Some(t) = keys.0.first() { self.tab = *t; }
            if keys.1 { self.save_json(); }
            if keys.2 { self.undo(); }
            if keys.3 { self.redo(); }
            if keys.4 && self.tab == Tab::Plan { self.delete_selected(); }
            if keys.5 && self.tab == Tab::Plan { self.duplicate_selected(); }
            if keys.8 && self.tab == Tab::Plan { self.select_all_visible(); }
            if keys.6 { self.measure_pts.clear(); self.clear_selection(); }
            if (keys.7.0 != 0.0 || keys.7.1 != 0.0) && self.tab == Tab::Plan { self.move_selected(keys.7.0, keys.7.1); }
        }

        // menu bar
        egui::TopBottomPanel::top("menubar").frame(egui::Frame::new().fill(theme::PANEL).inner_margin(egui::Margin::symmetric(10, 4))).show(ctx, |ui| {
            ui.horizontal(|ui| {
                ui.label(RichText::new("SELM").strong().size(15.0).color(theme::ACCENT));
                ui.label(RichText::new("Deterministic").size(11.0).color(theme::MUTED));
                ui.separator();
                ui.menu_button("File", |ui| {
                    if ui.button("Open Demo House").clicked() {
                        self.design = selm_core::parametric::demo_design();
                        self.design_path = None;
                        self.reset_for_design();
                        self.toast("Loaded demo house");
                        ui.close_menu();
                    }
                    if ui.button("Open 752 High St · 9 Apartments").clicked() {
                        let (d, _) = selm_core::bench752::build_apartment_design();
                        self.design = d;
                        self.design_path = None;
                        self.reset_for_design();
                        self.toast("Loaded 752 High St benchmark");
                        ui.close_menu();
                    }
                    ui.separator();
                    if ui.button("Save JSON   Ctrl+S").clicked() { self.save_json(); ui.close_menu(); }
                    ui.separator();
                    ui.menu_button("Export", |ui| {
                        for (label, fmt) in [
                            ("DXF (AC1015 R2000)", "dxf"), ("DWG (AutoCAD bridge)", "dwg"), ("SKP (SketchUp bridge)", "skp"),
                            ("GLB (glTF 2.0)", "glb"), ("OBJ", "obj"), ("STL", "stl"), ("IFC4", "ifc"), ("DAE (COLLADA)", "dae"),
                            ("SVG Plan", "svg"), ("PNG Plan", "png"), ("PDF Plot (A3)", "pdf"), ("JSON", "json"), ("DSL (.selm)", "dsl"),
                            ("Walkthrough HTML", "walkthrough.html"), ("Takeoff CSV", "takeoff.csv"),
                        ] {
                            if ui.button(label).clicked() { self.export(fmt); ui.close_menu(); }
                        }
                    });
                    ui.separator();
                    if ui.button("Quit").clicked() { ctx.send_viewport_cmd(egui::ViewportCommand::Close); }
                });
                ui.menu_button("Edit", |ui| {
                    if ui.button("Undo   Ctrl+Z").clicked() { self.undo(); ui.close_menu(); }
                    if ui.button("Redo   Ctrl+Y").clicked() { self.redo(); ui.close_menu(); }
                    ui.separator();
                    if ui.button("Duplicate   Ctrl+D").clicked() { self.duplicate_selected(); ui.close_menu(); }
                    if ui.button("Delete   Del").clicked() { self.delete_selected(); ui.close_menu(); }
                    if ui.button("Select all   Ctrl+A").clicked() { self.tab = Tab::Plan; self.select_all_visible(); ui.close_menu(); }
                    if ui.button("Edit properties   Ctrl+6").clicked() { self.tab = Tab::Inspector; ui.close_menu(); }
                    ui.separator();
                    if ui.button("Measure tool").clicked() { self.tab = Tab::Plan; self.measure_mode = !self.measure_mode; self.measure_pts.clear(); ui.close_menu(); }
                    ui.checkbox(&mut self.snap_enabled, "Object snap (OSNAP)");
                });
                ui.menu_button("View", |ui| {
                    for t in Tab::all() {
                        if ui.selectable_label(self.tab == t, t.label()).clicked() { self.tab = t; ui.close_menu(); }
                    }
                    ui.separator();
                    ui.checkbox(&mut self.show_grid, "Grid");
                    ui.checkbox(&mut self.show_labels, "Labels");
                    ui.checkbox(&mut self.show_solids, "Solids");
                });
                ui.menu_button("Tools", |ui| {
                    if ui.button("Verify design").clicked() {
                        self.verify = selm_core::verify::verify_design(&self.design);
                        self.toast(if self.verify.ok { format!("Verify OK · {} warnings", self.verify.warnings.len()) } else { format!("Verify FAILED · {} errors", self.verify.errors.len()) });
                        ui.close_menu();
                    }
                    if ui.button("Quantity takeoff").clicked() { self.tab = Tab::Takeoff; ui.close_menu(); }
                    if ui.button("Nano generate DSL").clicked() { self.tab = Tab::Nano; self.run_nano(); ui.close_menu(); }
                    if ui.button("Nano held-out eval").clicked() { self.tab = Tab::Nano; self.eval_nano(); ui.close_menu(); }
                    if ui.button("PBR Render").clicked() { self.tab = Tab::Render; ui.close_menu(); }
                    ui.separator();
                    if ui.button("Screenshot").clicked() {
                        self.screenshot_path = Some(format!("selm-screenshot-{}.png", self.frame_count));
                        self.screenshot_frames = self.frame_count as u32 + 2;
                        self.screenshot_requested = false;
                        ui.close_menu();
                    }
                });
                ui.menu_button("Help", |ui| {
                    if ui.button("About SELM Deterministic 1.47.1").clicked() {
                        self.toast("SELM Deterministic 1.47.1 · native Rust CAD/BIM engine · AutoCAD + SketchUp unified workspace · PBR path tracer");
                        ui.close_menu();
                    }
                });
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    ui.label(RichText::new(format!("{:.0} fps", self.fps)).monospace().size(11.0).color(theme::MUTED));
                    ui.separator();
                    ui.label(RichText::new(&self.design.name).size(11.0).color(theme::MUTED));
                });
            });
        });

        // tab bar
        egui::TopBottomPanel::top("tabbar").frame(egui::Frame::new().fill(theme::PANEL2).inner_margin(egui::Margin::symmetric(10, 5))).show(ctx, |ui| {
            ui.horizontal(|ui| {
                for (i, t) in Tab::all().iter().enumerate() {
                    let selected = self.tab == *t;
                    let text = format!("{}  {}", i + 1, t.label());
                    let btn = egui::Button::new(RichText::new(text).size(12.0).color(if selected { theme::BG } else { theme::TEXT }))
                        .fill(if selected { theme::ACCENT } else { theme::PANEL3 })
                        .stroke(Stroke::new(1.0_f32, if selected { theme::ACCENT } else { theme::BORDER }));
                    if ui.add(btn).clicked() { self.tab = *t; }
                }
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    let n_sel = self.selected_indices().len();
                    let sel = if n_sel > 1 { format!("selected: {} elements", n_sel) } else { self.selected.map(|i| format!("selected: {}", self.design.elements.get(i).map(|e| e.name.clone()).unwrap_or_default())).unwrap_or_else(|| "no selection".into()) };
                    ui.label(RichText::new(sel).size(11.0).color(theme::MUTED));
                });
            });
        });

        // status bar
        egui::TopBottomPanel::bottom("statusbar").frame(egui::Frame::new().fill(theme::PANEL).inner_margin(egui::Margin::symmetric(12, 4))).show(ctx, |ui| {
            ui.horizontal(|ui| {
                let (dot, col) = if self.verify.ok { ("●", theme::ACCENT2) } else { ("●", theme::DANGER) };
                ui.label(RichText::new(dot).color(col).size(10.0));
                ui.label(RichText::new(&self.status).size(11.0).color(theme::TEXT));
                ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                    ui.label(RichText::new("v1.47.1 · Rust + eframe").size(10.0).color(theme::MUTED));
                    ui.separator();
                    ui.label(RichText::new(format!("{} elements · {} layers · {} solids", self.design.elements.len(), self.design.layers.len(), self.design.elements.iter().map(|e| e.solids.len()).sum::<usize>())).size(11.0).color(theme::MUTED));
                });
            });
        });

        // central content
        egui::CentralPanel::default().frame(egui::Frame::new().fill(theme::BG).inner_margin(0)).show(ctx, |ui| {
            match self.tab {
                Tab::Plan => view2d::show(self, ui),
                Tab::Model => view3d::show(self, ui),
                Tab::Walk => walkthrough::show(self, ui),
                Tab::Takeoff => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::takeoff(self, ui));
                }
                Tab::Layers => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::layers(self, ui));
                }
                Tab::Inspector => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::inspector(self, ui));
                }
                Tab::Nano => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::nano(self, ui));
                }
                Tab::Render => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::render(self, ui));
                }
                Tab::Files => {
                    egui::Frame::new().inner_margin(egui::Margin::same(14)).show(ui, |ui| panels::files(self, ui));
                }
            }
        });

        if self.screenshot_path.is_some() || self.exit_seconds.is_some() || self.exit_after.is_some() || self.selftest_dir.is_some() {
            ctx.request_repaint();
        }
        // screenshot handling
        if let Some(path) = self.screenshot_path.clone() {
            if !self.screenshot_requested && self.frame_count >= self.screenshot_frames as u64 {
                ctx.send_viewport_cmd(egui::ViewportCommand::Screenshot(egui::UserData::default()));
                self.screenshot_requested = true;
            }
            let shot = ctx.input(|i| {
                i.events.iter().find_map(|e| {
                    if let egui::Event::Screenshot { image, .. } = e { Some(image.clone()) } else { None }
                })
            });
            if let Some(image) = shot {
                match save_png(&path, &image) {
                    Ok(_) => eprintln!("screenshot saved: {} ({}x{})", path, image.size[0], image.size[1]),
                    Err(e) => eprintln!("screenshot failed: {}", e),
                }
                self.screenshot_path = None;
                if self.selftest_dir.is_none() {
                    ctx.send_viewport_cmd(egui::ViewportCommand::Close);
                }
            }
        }
    }
}

fn main() {
    let args = parse_args();
    let options = eframe::NativeOptions {
        viewport: egui::ViewportBuilder::default()
            .with_inner_size(args.size)
            .with_min_inner_size([900.0, 600.0])
            .with_title("SELM Deterministic — Rust CAD/BIM")
            .with_decorations(false)
            .with_icon(std::sync::Arc::new(egui::IconData {
                rgba: include_bytes!("../assets/selm-icon-128.rgba").to_vec(),
                width: 128,
                height: 128,
            }))
            .with_position([0.0, 0.0]),
        ..Default::default()
    };
    let result = eframe::run_native("SELM Deterministic", options, Box::new(move |cc| {
        theme::apply_theme(&cc.egui_ctx);
        Ok(Box::new(SelmApp::new(&args)))
    }));
    if let Err(e) = result {
        let msg = format!("selm-gui error: {}", e);
        eprintln!("{}", msg);
        let log_path = std::env::var("SELM_GUI_ERROR_LOG").ok().map(std::path::PathBuf::from).unwrap_or_else(|| {
            let home = std::env::var("HOME").ok().or_else(|| std::env::var("USERPROFILE").ok());
            match home {
                Some(h) => std::path::PathBuf::from(h).join(".selm-gui-error.log"),
                None => std::env::temp_dir().join("selm-gui-error.log"),
            }
        });
        if let Err(w) = std::fs::write(&log_path, format!("{}\n", msg)) {
            eprintln!("selm-gui error: gagal menulis log {}: {}", log_path.display(), w);
        } else {
            eprintln!("selm-gui error log: {}", log_path.display());
        }
        std::process::exit(1);
    }
    let _ = Color32::WHITE;
}
