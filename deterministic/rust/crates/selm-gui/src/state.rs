use egui::Rect;
use selm_core::design::{param_f64, param_v2, Design};
use selm_core::takeoff::{compute_takeoff, takeoff_csv, Takeoff};
use selm_core::verify::{verify_design, VerifyReport};
use selm_formats::{export_design, import_design};
use selm_nano::{generate_dsl, GenerateOptions, NanoModel};
use std::collections::HashMap;
use std::path::{Path, PathBuf};
use std::time::Instant;
use crate::scene;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Tab { Plan, Model, Walk, Takeoff, Layers, Inspector, Nano, Render, Files }

impl Tab {
    pub fn label(&self) -> &'static str {
        match self {
            Tab::Plan => "2D Plan",
            Tab::Model => "3D Model",
            Tab::Walk => "Walkthrough",
            Tab::Takeoff => "Takeoff",
            Tab::Layers => "Layers",
            Tab::Inspector => "Inspector",
            Tab::Nano => "Nano AI",
            Tab::Render => "Render",
            Tab::Files => "Files & Export",
        }
    }
    pub fn all() -> [Tab; 9] {
        [Tab::Plan, Tab::Model, Tab::Walk, Tab::Takeoff, Tab::Layers, Tab::Inspector, Tab::Nano, Tab::Render, Tab::Files]
    }
    pub fn from_str(s: &str) -> Option<Tab> {
        match s.to_lowercase().as_str() {
            "plan" | "2d" => Some(Tab::Plan),
            "3d" | "model" => Some(Tab::Model),
            "walk" | "walkthrough" => Some(Tab::Walk),
            "takeoff" => Some(Tab::Takeoff),
            "layers" => Some(Tab::Layers),
            "inspector" => Some(Tab::Inspector),
            "nano" => Some(Tab::Nano),
            "render" | "pbr" => Some(Tab::Render),
            "files" | "export" => Some(Tab::Files),
            _ => None,
        }
    }
}

pub struct Cam2D { pub center: [f64; 2], pub scale: f64 }
pub struct Cam3D { pub yaw: f64, pub pitch: f64, pub dist: f64, pub target: [f64; 3] }

pub struct WalkState {
    pub pos: [f64; 2],
    pub yaw: f64,
    pub pitch: f64,
    pub eye_h: f64,
    pub doors: Vec<f64>,
    pub door_target: Vec<f64>,
    pub tour: bool,
    pub route: Vec<[f64; 2]>,
    pub tour_idx: usize,
    pub tour_wait: f64,
    pub bob_t: f64,
    pub last_room: String,
    pub show_map: bool,
    pub speed: f64,
    pub fov: f64,
    pub tour_loops: u32,
}

impl WalkState {
    pub fn new() -> Self {
        WalkState {
            pos: [0.0, 0.0], yaw: 0.0, pitch: 0.0, eye_h: 1650.0, doors: Vec::new(), door_target: Vec::new(),
            tour: false, route: Vec::new(), tour_idx: 0, tour_wait: 0.0, bob_t: 0.0, last_room: String::new(),
            show_map: true, speed: 1700.0, fov: 75.0, tour_loops: 0,
        }
    }
}

pub struct GuiArgs {
    pub file: Option<String>,
    pub tab: Option<Tab>,
    pub screenshot: Option<String>,
    pub frames: u32,
    pub tour: bool,
    pub exit_after: Option<u32>,
    pub exit_seconds: Option<f32>,
    pub size: [f32; 2],
    pub render_out: Option<String>,
    pub render_camera: Option<String>,
    pub render_spp: Option<u32>,
    pub render_size: Option<[u32; 2]>,
    pub render_bounces: Option<u32>,
    pub render_exposure: Option<f32>,
    pub render_hour: Option<f64>,
}

pub struct RenderMsg {
    pub rgba: Vec<u8>,
    pub w: u32,
    pub h: u32,
    pub stats: selm_render::RenderStats,
    pub error: Option<String>,
}

pub struct SelmApp {
    pub design: Design,
    pub design_path: Option<String>,
    pub tab: Tab,
    pub status: String,
    pub selected: Option<usize>,
    pub hover: Option<usize>,
    pub cam2d: Cam2D,
    pub cam3d: Cam3D,
    pub walk: WalkState,
    pub layers_visible: HashMap<String, bool>,
    pub show_grid: bool,
    pub show_labels: bool,
    pub show_solids: bool,
    pub takeoff: Takeoff,
    pub verify: VerifyReport,
    pub nano: Option<NanoModel>,
    pub nano_path: String,
    pub nano_lines: usize,
    pub nano_seed: u32,
    pub nano_command: String,
    pub nano_output: String,
    pub nano_stats: String,
    pub nano_result_lines: Vec<(String, String)>,
    pub export_dir: String,
    pub open_path_input: String,
    pub exported: Vec<String>,
    pub start: Instant,
    pub frame_count: u64,
    pub fps: f32,
    pub last_frame: Instant,
    pub screenshot_path: Option<String>,
    pub screenshot_frames: u32,
    pub screenshot_requested: bool,
    pub exit_after: Option<u32>,
    pub cursor_world: [f64; 2],
    pub toast: Option<(String, f64)>,
    pub engine_dir: Option<PathBuf>,
    pub eval_summary: String,
    pub fit_2d_pending: bool,
    pub exit_seconds: Option<f32>,
    pub render_camera: String,
    pub render_width: u32,
    pub render_height: u32,
    pub render_spp: u32,
    pub render_bounces: u32,
    pub render_exposure: f32,
    pub render_hour: f64,
    pub render_status: String,
    pub render_stats: String,
    pub render_tex: Option<egui::TextureHandle>,
    pub render_rgba: Option<(u32, u32, Vec<u8>)>,
    pub render_rx: Option<std::sync::mpsc::Receiver<RenderMsg>>,
    pub render_out: Option<String>,
    pub undo_stack: Vec<Design>,
    pub redo_stack: Vec<Design>,
    pub snap_enabled: bool,
    pub snap_point: Option<[f64; 2]>,
    pub snap_label: String,
    pub measure_mode: bool,
    pub measure_pts: Vec<[f64; 2]>,
}

fn offset_element(el: &mut selm_core::design::Element, dx: f64, dy: f64) {
    if let Some(obj) = el.params.as_object_mut() {
        if let Some(x) = obj.get("x").and_then(|v| v.as_f64()) { obj.insert("x".into(), serde_json::json!(x + dx)); }
        if let Some(y) = obj.get("y").and_then(|v| v.as_f64()) { obj.insert("y".into(), serde_json::json!(y + dy)); }
        for key in ["start", "end"] {
            if let Some(arr) = obj.get_mut(key).and_then(|v| v.as_array_mut()) {
                if arr.len() >= 2 {
                    if let Some(x) = arr[0].as_f64() { arr[0] = serde_json::json!(x + dx); }
                    if let Some(y) = arr[1].as_f64() { arr[1] = serde_json::json!(y + dy); }
                }
            }
        }
        for key in ["polygon", "points", "centerline"] {
            if let Some(arr) = obj.get_mut(key).and_then(|v| v.as_array_mut()) {
                for q in arr.iter_mut() {
                    if let Some(a) = q.as_array_mut() {
                        if a.len() >= 2 {
                            if let Some(x) = a[0].as_f64() { a[0] = serde_json::json!(x + dx); }
                            if let Some(y) = a[1].as_f64() { a[1] = serde_json::json!(y + dy); }
                        }
                    }
                }
            }
        }
    }
    for s in &mut el.solids {
        for v in &mut s.vertices { v[0] += dx; v[1] += dy; }
    }
}

pub fn find_engine_dir() -> Option<PathBuf> {
    if let Ok(dir) = std::env::var("SELM_JS_DIR") {
        let p = PathBuf::from(dir);
        if p.join("models/selm-nano.json").exists() || p.join("scripts/rs-bridge.mjs").exists() { return Some(p); }
    }
    let mut roots: Vec<PathBuf> = Vec::new();
    if let Ok(exe) = std::env::current_exe() {
        let mut cur = exe.parent().map(|p| p.to_path_buf());
        while let Some(d) = cur {
            roots.push(d.clone());
            cur = d.parent().map(|p| p.to_path_buf());
        }
    }
    if let Ok(cwd) = std::env::current_dir() {
        let mut cur = Some(cwd);
        while let Some(d) = cur {
            roots.push(d.clone());
            cur = d.parent().map(|p| p.to_path_buf());
        }
    }
    for r in roots {
        for cand in [r.clone(), r.join("deterministic")] {
            if cand.join("models/selm-nano.json").exists() || cand.join("scripts/rs-bridge.mjs").exists() { return Some(cand); }
        }
    }
    None
}

impl SelmApp {
    pub fn new(args: &GuiArgs) -> Self {
        let engine_dir = find_engine_dir();
        let design = if let Some(f) = &args.file {
            load_design_file(f).unwrap_or_else(|e| {
                eprintln!("load {}: {}", f, e);
                selm_core::parametric::demo_design()
            })
        } else {
            selm_core::parametric::demo_design()
        };
        let model_path = engine_dir.as_ref().map(|d| d.join("models/selm-nano.json"));
        let nano = model_path.as_ref().and_then(|p| std::fs::read_to_string(p).ok()).and_then(|j| NanoModel::from_json(&j).ok());
        let nano_path = model_path.map(|p| p.to_string_lossy().to_string()).unwrap_or_default();
        let export_dir = args.file.as_ref().and_then(|f| Path::new(f).parent().map(|p| p.to_string_lossy().to_string())).filter(|s| !s.is_empty()).unwrap_or_else(|| "exports".to_string());
        let mut app = SelmApp {
            design, design_path: args.file.clone(), tab: args.tab.unwrap_or(Tab::Plan), status: "Ready".into(),
            selected: None, hover: None,
            cam2d: Cam2D { center: [5000.0, 4000.0], scale: 0.05 },
            cam3d: Cam3D { yaw: -0.85, pitch: 0.55, dist: 22000.0, target: [5000.0, 4000.0, 1400.0] },
            walk: WalkState::new(),
            layers_visible: HashMap::new(), show_grid: true, show_labels: true, show_solids: true,
            takeoff: compute_takeoff(&selm_core::parametric::demo_design()),
            verify: verify_design(&selm_core::parametric::demo_design()),
            nano, nano_path, nano_lines: 8, nano_seed: 1, nano_command: "ANY".into(), nano_output: String::new(), nano_stats: String::new(), nano_result_lines: Vec::new(),
            export_dir, open_path_input: args.file.clone().unwrap_or_default(), exported: Vec::new(),
            start: Instant::now(), frame_count: 0, fps: 0.0, last_frame: Instant::now(),
            screenshot_path: args.screenshot.clone(), screenshot_frames: args.frames, screenshot_requested: false,
            exit_after: args.exit_after, cursor_world: [0.0, 0.0], toast: None, engine_dir, eval_summary: String::new(), fit_2d_pending: true, exit_seconds: args.exit_seconds,
            render_camera: "exterior".into(), render_width: 640, render_height: 360, render_spp: 32, render_bounces: 4,
            render_exposure: 1.0, render_hour: 10.0, render_status: "Ready".into(), render_stats: String::new(),
            render_tex: None, render_rgba: None, render_rx: None, render_out: None,
            undo_stack: Vec::new(), redo_stack: Vec::new(), snap_enabled: true, snap_point: None, snap_label: String::new(),
            measure_mode: false, measure_pts: Vec::new(),
        };
        app.walk.tour = args.tour;
        app.reset_for_design();
        if let Some(c) = &args.render_camera { app.render_camera = c.clone(); }
        if let Some([w, h]) = args.render_size { app.render_width = w; app.render_height = h; }
        if let Some(s) = args.render_spp { app.render_spp = s; }
        if let Some(b) = args.render_bounces { app.render_bounces = b; }
        if let Some(e) = args.render_exposure { app.render_exposure = e; }
        if let Some(h) = args.render_hour { app.render_hour = h; }
        if app.render_camera == "interior" && args.render_exposure.is_none() { app.render_exposure = 1.4; }
        if app.tab == Tab::Nano { app.run_nano(); }
        if app.tab == Tab::Inspector {
            app.selected = app.design.elements.iter().position(|e| e.kind == "wall").or(Some(0));
        }
        if let Some(out) = args.render_out.clone() {
            app.tab = Tab::Render;
            app.render_out = Some(out);
            if app.screenshot_path.is_some() { app.screenshot_frames = u32::MAX; }
            app.start_render();
        }
        app
    }

    pub fn start_render(&mut self) {
        if self.render_rx.is_some() { return; }
        let design = self.design.clone();
        let interior = self.render_camera == "interior";
        let settings = selm_render::RenderSettings {
            width: self.render_width, height: self.render_height, spp: self.render_spp, max_bounces: self.render_bounces,
            seed: 1, exposure: self.render_exposure, denoise: true, interior, door_open: 0.0, hour: self.render_hour,
            sun_intensity: 1.0, sky_intensity: 1.0, env: None,
            camera: if interior { selm_render::CameraSpec::Interior } else { selm_render::CameraSpec::Exterior },
        };
        let (tx, rx) = std::sync::mpsc::channel();
        self.render_rx = Some(rx);
        self.render_status = format!("Rendering {}×{} · {} spp · {} bounces…", self.render_width, self.render_height, self.render_spp, self.render_bounces);
        self.render_stats.clear();
        std::thread::spawn(move || {
            let msg = match selm_render::render_rgba(&design, &settings) {
                Ok((rgba, stats)) => RenderMsg { rgba, w: settings.width, h: settings.height, stats, error: None },
                Err(e) => RenderMsg { rgba: Vec::new(), w: 0, h: 0, stats: Default::default(), error: Some(e) },
            };
            let _ = tx.send(msg);
        });
    }

    pub fn poll_render(&mut self, ctx: &egui::Context) {
        let Some(rx) = &self.render_rx else { return; };
        match rx.try_recv() {
            Ok(msg) => {
                self.render_rx = None;
                if let Some(e) = msg.error { self.render_status = format!("Render failed: {}", e); return; }
                let image = egui::ColorImage::from_rgba_unmultiplied([msg.w as usize, msg.h as usize], &msg.rgba);
                self.render_tex = Some(ctx.load_texture("selm-render", image, egui::TextureOptions::LINEAR));
                self.render_rgba = Some((msg.w, msg.h, msg.rgba));
                let s = &msg.stats;
                self.render_stats = format!("{}×{} · {} spp · {} bounces · {} tris · {} mats · {} threads · {:.2} s ({:.1} ms/spp) · eye [{:.0}, {:.0}, {:.0}] · sun [{:.2}, {:.2}, {:.2}]", s.width, s.height, s.spp, s.max_bounces, s.triangles, s.materials, s.threads, s.time_ms as f64 / 1000.0, s.ms_per_spp, s.camera_eye[0], s.camera_eye[1], s.camera_eye[2], s.sun_dir[0], s.sun_dir[1], s.sun_dir[2]);
                self.render_status = format!("Render complete · {:.2} s", s.time_ms as f64 / 1000.0);
                if let Some(out) = self.render_out.clone() {
                    if let Some(parent) = Path::new(&out).parent() { if !parent.as_os_str().is_empty() { let _ = std::fs::create_dir_all(parent); } }
                    match self.save_render_to(&out) {
                        Ok(_) => self.render_status = format!("Saved {} · {:.2} s", out, s.time_ms as f64 / 1000.0),
                        Err(e) => self.render_status = format!("Save failed: {}", e),
                    }
                    self.render_out = None;
                    if self.screenshot_path.is_some() {
                        self.screenshot_frames = self.frame_count as u32 + 4;
                        self.screenshot_requested = false;
                    } else {
                        self.exit_after = Some(self.frame_count as u32 + 3);
                    }
                }
            }
            Err(std::sync::mpsc::TryRecvError::Empty) => { ctx.request_repaint_after(std::time::Duration::from_millis(80)); }
            Err(std::sync::mpsc::TryRecvError::Disconnected) => { self.render_rx = None; self.render_status = "Render thread stopped".into(); }
        }
    }

    pub fn save_render_to(&self, path: &str) -> Result<(), String> {
        let Some((w, h, rgba)) = &self.render_rgba else { return Err("no render to save".into()); };
        selm_render::post::write_png(Path::new(path), rgba, *w, *h)
    }

    pub fn save_render(&mut self) {
        let name = format!("selm-render-{}.png", self.render_camera);
        let path = Path::new(&self.export_dir).join(name);
        if let Some(parent) = path.parent() { let _ = std::fs::create_dir_all(parent); }
        match self.save_render_to(&path.to_string_lossy()) {
            Ok(_) => self.toast(format!("Saved {}", path.display())),
            Err(e) => self.toast(format!("Save failed: {}", e)),
        }
    }

    pub fn push_undo(&mut self) {
        self.undo_stack.push(self.design.clone());
        if self.undo_stack.len() > 64 { self.undo_stack.remove(0); }
        self.redo_stack.clear();
    }

    pub fn after_edit(&mut self) {
        self.takeoff = compute_takeoff(&self.design);
        self.verify = verify_design(&self.design);
        if let Some(i) = self.selected { if i >= self.design.elements.len() { self.selected = None; } }
        self.hover = None;
    }

    pub fn undo(&mut self) {
        if let Some(prev) = self.undo_stack.pop() {
            self.redo_stack.push(self.design.clone());
            self.design = prev;
            self.after_edit();
            self.toast(format!("Undo · {} elements", self.design.elements.len()));
        } else {
            self.toast("Nothing to undo");
        }
    }

    pub fn redo(&mut self) {
        if let Some(next) = self.redo_stack.pop() {
            self.undo_stack.push(self.design.clone());
            self.design = next;
            self.after_edit();
            self.toast(format!("Redo · {} elements", self.design.elements.len()));
        } else {
            self.toast("Nothing to redo");
        }
    }

    pub fn delete_selected(&mut self) {
        let Some(i) = self.selected else { self.toast("Select an element first"); return; };
        if i >= self.design.elements.len() { return; }
        self.push_undo();
        let el = self.design.elements.remove(i);
        self.selected = None;
        self.after_edit();
        self.toast(format!("Deleted {} · {}", el.kind, el.name));
    }

    pub fn duplicate_selected(&mut self) {
        let Some(i) = self.selected else { self.toast("Select an element first"); return; };
        let Some(el) = self.design.elements.get(i).cloned() else { return; };
        self.push_undo();
        let mut copy = el.clone();
        copy.id.clear();
        copy.name = format!("{} copy", el.name);
        offset_element(&mut copy, 500.0, 500.0);
        self.design.add_element(copy);
        self.selected = Some(self.design.elements.len() - 1);
        self.after_edit();
        self.toast("Duplicated element (+500, +500 mm)");
    }

    pub fn move_selected(&mut self, dx: f64, dy: f64) {
        let Some(i) = self.selected else { return; };
        if i >= self.design.elements.len() { return; }
        self.push_undo();
        if let Some(el) = self.design.elements.get_mut(i) {
            offset_element(el, dx, dy);
        }
        self.after_edit();
        self.toast(format!("Moved element by ({:+.0}, {:+.0}) mm", dx, dy));
    }

    pub fn reset_for_design(&mut self) {
        self.layers_visible.clear();
        for (name, layer) in &self.design.layers {
            self.layers_visible.insert(name.clone(), layer.visible);
        }
        self.selected = None;
        self.hover = None;
        self.fit_2d_pending = true;
        self.takeoff = compute_takeoff(&self.design);
        self.verify = verify_design(&self.design);
        self.fit_3d();
        self.reset_walk();
    }

    pub fn fit_2d(&mut self, rect: Rect) {
        let (min, max) = scene::bounds_2d(&self.design);
        let bw = (max[0] - min[0]).max(1000.0);
        let bh = (max[1] - min[1]).max(1000.0);
        let sx = rect.width() as f64 * 0.86 / bw;
        let sy = rect.height() as f64 * 0.86 / bh;
        self.cam2d.scale = sx.min(sy).max(1e-5);
        self.cam2d.center = [(min[0] + max[0]) / 2.0, (min[1] + max[1]) / 2.0];
    }

    pub fn fit_3d(&mut self) {
        let (min, max) = scene::bounds_3d(&self.design);
        let cx = (min[0] + max[0]) / 2.0;
        let cy = (min[1] + max[1]) / 2.0;
        let cz = (min[2] + max[2]) / 2.0;
        let dx = max[0] - min[0];
        let dy = max[1] - min[1];
        let dz = max[2] - min[2];
        let span = dx.max(dy).max(dz).max(2000.0);
        self.cam3d.target = [cx, cy, cz];
        self.cam3d.dist = span * 1.55;
        self.cam3d.yaw = -0.85;
        self.cam3d.pitch = 0.55;
    }

    pub fn reset_walk(&mut self) {
        let route = scene::tour_route(&self.design);
        let doors = scene::door_infos(&self.design);
        self.walk.route = route;
        self.walk.doors = vec![0.0; doors.len()];
        self.walk.door_target = vec![0.0; doors.len()];
        self.walk.tour_idx = 0;
        self.walk.tour_wait = 0.0;
        self.walk.tour_loops = 0;
        self.walk.pitch = 0.0;
        if let Some(first) = self.walk.route.first() {
            self.walk.pos = *first;
            if let Some(second) = self.walk.route.get(1) {
                self.walk.yaw = (second[1] - first[1]).atan2(second[0] - first[0]);
            } else {
                self.walk.yaw = 0.0;
            }
        } else {
            self.walk.pos = [0.0, 0.0];
            self.walk.yaw = 0.0;
        }
    }

    pub fn layer_visible(&self, layer: &str) -> bool {
        *self.layers_visible.get(layer).unwrap_or(&true)
    }

    pub fn toast(&mut self, msg: impl Into<String>) {
        let m = msg.into();
        self.status = m.clone();
        self.toast = Some((m, 3.5));
    }

    pub fn hit_test(&self, world: [f64; 2], tol: f64) -> Option<usize> {
        let mut best: Option<(usize, f64)> = None;
        for (i, el) in self.design.elements.iter().enumerate() {
            if !self.layer_visible(&el.layer) { continue; }
            if el.kind == "label" || el.kind == "sunlight" { continue; }
            if el.kind == "wall" {
                let p = &el.params;
                let a = param_v2(p, "start");
                let b = param_v2(p, "end");
                let t = param_f64(p, "thickness", 150.0) / 2.0 + tol;
                let d = dist_point_segment(world, a, b);
                if d <= t {
                    let area = dist_point_segment(world, a, b);
                    if best.map(|(_, ba)| area < ba).unwrap_or(true) { best = Some((i, area)); }
                }
                continue;
            }
            if let Some((min, max)) = scene::element_bounds_2d(el) {
                if world[0] >= min[0] - tol && world[0] <= max[0] + tol && world[1] >= min[1] - tol && world[1] <= max[1] + tol {
                    let area = (max[0] - min[0]) * (max[1] - min[1]);
                    if best.map(|(_, ba)| area < ba).unwrap_or(true) { best = Some((i, area)); }
                }
            }
        }
        best.map(|(i, _)| i)
    }

    pub fn open_path(&mut self, path: &str) {
        match load_design_file(path) {
            Ok(d) => {
                self.design = d;
                self.design_path = Some(path.to_string());
                self.open_path_input = path.to_string();
                if let Some(parent) = Path::new(path).parent() {
                    if !parent.as_os_str().is_empty() { self.export_dir = parent.to_string_lossy().to_string(); }
                }
                self.reset_for_design();
                self.toast(format!("Opened {} · {} elements", path, self.design.elements.len()));
            }
            Err(e) => self.toast(format!("Open failed: {}", e)),
        }
    }

    pub fn save_json(&mut self) {
        let path = self.design_path.clone().unwrap_or_else(|| format!("{}.json", slugify(&self.design.name)));
        match serde_json::to_vec_pretty(&self.design) {
            Ok(data) => match std::fs::write(&path, data) {
                Ok(_) => self.toast(format!("Saved {}", path)),
                Err(e) => self.toast(format!("Save failed: {}", e)),
            },
            Err(e) => self.toast(format!("Serialize failed: {}", e)),
        }
    }

    pub fn export(&mut self, fmt: &str) {
        let f = fmt.to_lowercase();
        let base = slugify(&self.design.name);
        if f == "dwg" || f == "skp" {
            match self.bridge_export(&f) {
                Ok(msg) => self.toast(msg),
                Err(e) => self.toast(format!("Export {} failed: {}", f, e)),
            }
            return;
        }
        match export_design(&self.design, &f, &base, "plan", 1600, 1000) {
            Ok(res) => {
                let path = Path::new(&self.export_dir).join(&res.filename);
                if let Some(parent) = path.parent() { let _ = std::fs::create_dir_all(parent); }
                match std::fs::write(&path, &res.data) {
                    Ok(_) => {
                        let msg = format!("Exported {} ({} bytes) -> {}", res.format, res.data.len(), path.display());
                        self.exported.push(msg.clone());
                        self.toast(msg);
                    }
                    Err(e) => self.toast(format!("Write failed: {}", e)),
                }
            }
            Err(e) => self.toast(format!("Export failed: {}", e)),
        }
    }

    pub fn bridge_export(&mut self, fmt: &str) -> Result<String, String> {
        let engine = self.engine_dir.clone().ok_or("JS engine dir not found")?;
        let script = engine.join("scripts/rs-bridge.mjs");
        let tmp = std::env::temp_dir().join(format!("selm-gui-{}.json", std::process::id()));
        std::fs::write(&tmp, serde_json::to_vec_pretty(&self.design).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
        let out = Path::new(&self.export_dir).join(format!("{}.{}", slugify(&self.design.name), fmt));
        let _ = std::fs::create_dir_all(&self.export_dir);
        let output = std::process::Command::new("node").arg(&script)
            .arg("export").arg(&tmp).arg("--format").arg(fmt).arg("--out").arg(&out)
            .output().map_err(|e| format!("node: {}", e))?;
        let _ = std::fs::remove_file(&tmp);
        if !output.status.success() {
            return Err(String::from_utf8_lossy(&output.stderr).trim().to_string());
        }
        let msg = format!("Bridge export {} -> {}", fmt.to_uppercase(), out.display());
        self.exported.push(msg.clone());
        Ok(msg)
    }

    pub fn export_takeoff_csv(&mut self) {
        let path = Path::new(&self.export_dir).join(format!("{}-takeoff.csv", slugify(&self.design.name)));
        if let Some(parent) = path.parent() { let _ = std::fs::create_dir_all(parent); }
        match std::fs::write(&path, takeoff_csv(&self.design)) {
            Ok(_) => self.toast(format!("Exported takeoff CSV -> {}", path.display())),
            Err(e) => self.toast(format!("CSV failed: {}", e)),
        }
    }

    pub fn run_nano(&mut self) {
        let Some(model) = &self.nano else { self.toast("Nano model not loaded"); return; };
        let command = if self.nano_command == "ANY" || self.nano_command.is_empty() { None } else { Some(self.nano_command.clone()) };
        let opts = GenerateOptions { lines: self.nano_lines, seed: self.nano_seed, temperature: 0.8, command, ..Default::default() };
        let gen = generate_dsl(model, &opts);
        self.nano_output = gen.text.clone();
        let fallback = gen.lines.iter().filter(|l| l.source != "nano").count();
        self.nano_stats = format!("validRate {:.3} · nanoRate {:.3} · fallback {}/{}", gen.valid_rate, gen.nano_rate, fallback, gen.lines.len());
        self.nano_result_lines = gen.lines.iter().map(|l| (l.text.clone(), l.source.clone())).collect();
    }

    pub fn apply_nano(&mut self) {
        if self.nano_output.trim().is_empty() { self.toast("Generate DSL first"); return; }
        let comp = selm_core::dsl::compile_dsl(&self.nano_output, "Nano Design");
        if !comp.errors.is_empty() {
            self.toast(format!("Compile errors: {}", comp.errors.join("; ")));
            return;
        }
        self.design = comp.design;
        self.design_path = None;
        self.reset_for_design();
        self.toast(format!("Applied nano DSL · {} elements", self.design.elements.len()));
    }

    pub fn eval_nano(&mut self) {
        let Some(model) = &self.nano else { self.toast("Nano model not loaded"); return; };
        let train_text = selm_nano::build_corpus(240, 42);
        let held_text = selm_nano::build_corpus(60, 2027);
        let held = eval_text(model, &held_text, 2, 3000);
        let train = eval_text(model, &train_text, 6, 6000);
        self.eval_summary = format!(
            "Held-out (seed 2027, {} chars): NLL {:.4} · ppl {:.3} · top-1 {:.1}% · top-5 {:.1}%   |   Train: NLL {:.4} · ppl {:.3}",
            held_text.chars().count(), held.0, held.1, held.2 * 100.0, held.3 * 100.0, train.0, train.1
        );
        self.toast("Nano held-out eval complete");
    }
}

fn eval_text(model: &NanoModel, text: &str, stride: usize, max_positions: usize) -> (f64, f64, f64, f64) {
    let ids = model.encode(text);
    let context = model.config.context;
    let mut n = 0usize;
    let mut nll = 0.0f64;
    let mut top1 = 0usize;
    let mut top5 = 0usize;
    let mut pos = context;
    while pos < ids.len() && n < max_positions {
        let ctx = &ids[pos - context..pos];
        let logits = model.forward(ctx);
        let max = logits.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
        let mut p: Vec<f64> = logits.iter().map(|&l| (l - max).exp()).collect();
        let sum: f64 = p.iter().sum();
        for v in &mut p { *v /= sum; }
        let target = ids[pos];
        nll += -(p[target].max(1e-12)).ln();
        let mut order: Vec<usize> = (0..p.len()).collect();
        order.sort_by(|&a, &b| p[b].partial_cmp(&p[a]).unwrap_or(std::cmp::Ordering::Equal));
        if order[0] == target { top1 += 1; }
        if order.iter().take(5).any(|&k| k == target) { top5 += 1; }
        n += 1;
        pos += stride;
    }
    let mean = nll / n.max(1) as f64;
    (mean, mean.exp(), top1 as f64 / n.max(1) as f64, top5 as f64 / n.max(1) as f64)
}

pub fn slugify(name: &str) -> String {
    let s: String = name.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect();
    let t = s.trim_matches('-').to_string();
    if t.is_empty() { "selm".into() } else { t }
}

pub fn load_design_file(path: &str) -> Result<Design, String> {
    let p = Path::new(path);
    let ext = p.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase();
    if ext == "dwg" || ext == "skp" {
        let engine = find_engine_dir().ok_or("JS engine dir not found (set SELM_JS_DIR)")?;
        let script = engine.join("scripts/rs-bridge.mjs");
        let tmp = std::env::temp_dir().join(format!("selm-gui-import-{}.json", std::process::id()));
        let out = std::process::Command::new("node").arg(&script).arg("import").arg(path).arg("--out").arg(&tmp)
            .output().map_err(|e| format!("node: {}", e))?;
        if !out.status.success() {
            return Err(format!("bridge import failed: {}", String::from_utf8_lossy(&out.stderr).trim()));
        }
        let data = std::fs::read(&tmp).map_err(|e| e.to_string())?;
        let _ = std::fs::remove_file(&tmp);
        return import_design(&data, "json");
    }
    let data = std::fs::read(p).map_err(|e| format!("read {}: {}", path, e))?;
    let fmt = match ext.as_str() {
        "json" => "json",
        "dxf" => "dxf",
        "selm" | "dsl" | "txt" => "dsl",
        other => other,
    };
    import_design(&data, fmt)
}

pub fn dist_point_segment(p: [f64; 2], a: [f64; 2], b: [f64; 2]) -> f64 {
    let abx = b[0] - a[0];
    let aby = b[1] - a[1];
    let len2 = abx * abx + aby * aby;
    if len2 <= 1e-9 { return ((p[0] - a[0]).powi(2) + (p[1] - a[1]).powi(2)).sqrt(); }
    let t = (((p[0] - a[0]) * abx + (p[1] - a[1]) * aby) / len2).clamp(0.0, 1.0);
    let qx = a[0] + abx * t;
    let qy = a[1] + aby * t;
    ((p[0] - qx).powi(2) + (p[1] - qy).powi(2)).sqrt()
}

pub fn format_idr(n: i64) -> String {
    let s = n.abs().to_string();
    let mut out = String::new();
    for (i, c) in s.chars().enumerate() {
        if i > 0 && (s.len() - i) % 3 == 0 { out.push('.'); }
        out.push(c);
    }
    format!("{}{}", if n < 0 { "-" } else { "" }, out)
}

pub fn unique_layers(design: &Design) -> Vec<(String, usize)> {
    let mut counts: HashMap<String, usize> = HashMap::new();
    for el in &design.elements {
        *counts.entry(el.layer.clone()).or_insert(0) += 1;
    }
    let mut out: Vec<(String, usize)> = counts.into_iter().collect();
    out.sort_by(|a, b| a.0.cmp(&b.0));
    out
}

