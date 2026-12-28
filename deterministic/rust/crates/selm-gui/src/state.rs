use egui::Rect;
use selm_core::design::{param_f64, param_str, param_v2, Design, Element};
use selm_core::geometry::{make_asset, make_beam, make_column, make_door_frame, make_floor, make_label, make_polyline, make_road, make_roof, make_stair, make_wall, make_window_frame, OpeningSpec};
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
    pub selftest: Option<String>,
}

pub struct RenderMsg {
    pub rgba: Vec<u8>,
    pub w: u32,
    pub h: u32,
    pub stats: selm_render::RenderStats,
    pub error: Option<String>,
}

#[derive(Clone, Debug)]
pub struct DragVertex { pub element: usize, pub key: String, pub index: usize }

pub struct SelmApp {
    pub design: Design,
    pub design_path: Option<String>,
    pub tab: Tab,
    pub status: String,
    pub selected: Option<usize>,
    pub selected_set: Vec<usize>,
    pub drag_vertex: Option<DragVertex>,
    pub edit_for: Option<usize>,
    pub edit_name: String,
    pub edit_layer: String,
    pub edit_material: String,
    pub edit_params: Vec<(String, String)>,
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
    pub selftest_dir: Option<String>,
    pub selftest_step: u32,
}

fn rebuild_element_solids(el: &mut Element) {
    let p = el.params.clone();
    let layer = el.layer.clone();
    let material = el.material.clone().unwrap_or_else(|| "concrete".into());
    let name = Some(el.name.clone());
    let rebuilt: Option<Element> = match el.kind.as_str() {
        "wall" => {
            let openings = p.get("openings").and_then(|v| v.as_array()).map(|arr| arr.iter().map(|o| OpeningSpec {
                kind: param_str(o, "kind", "window").to_string(),
                offset: param_f64(o, "offset", 0.0),
                width: param_f64(o, "width", 900.0),
                height: param_f64(o, "height", 1200.0),
                sill: param_f64(o, "sill", 0.0),
                label: param_str(o, "label", "").to_string(),
            }).collect()).unwrap_or_default();
            Some(make_wall(param_v2(&p, "start"), param_v2(&p, "end"), param_f64(&p, "thickness", 150.0), param_f64(&p, "height", 2800.0), param_f64(&p, "base", 0.0), openings, &material, &layer, name))
        }
        "floor" => Some(make_floor(selm_core::design::param_v2_list(&p, "polygon"), param_f64(&p, "thickness", 150.0), param_f64(&p, "z", 0.0), &material, &layer, &el.name)),
        "column" => Some(make_column(param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "w", 300.0), param_f64(&p, "d", 300.0), param_f64(&p, "height", 2800.0), param_f64(&p, "z", 0.0), &material, &layer, name)),
        "beam" => Some(make_beam(param_v2(&p, "start"), param_v2(&p, "end"), param_f64(&p, "width", 200.0), param_f64(&p, "depth", 300.0), param_f64(&p, "z", 2600.0), &material, &layer, name)),
        "stair" => Some(make_stair(param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "width", 1000.0), param_f64(&p, "run", 3000.0), param_f64(&p, "rise", 2800.0), param_f64(&p, "steps", 14.0), param_str(&p, "direction", "y"), &material, &layer, name)),
        "roof" => Some(make_roof(param_str(&p, "type", "gable"), param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "w", 5000.0), param_f64(&p, "d", 5000.0), param_f64(&p, "pitch", 30.0), param_f64(&p, "overhang", 400.0), param_f64(&p, "baseZ", 2800.0), &material, &layer, name)),
        "door" => Some(make_door_frame(param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "width", 900.0), param_f64(&p, "height", 2100.0), param_f64(&p, "angle", 0.0), &material, &layer, name)),
        "window" => Some(make_window_frame(param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "width", 1200.0), param_f64(&p, "height", 1200.0), param_f64(&p, "sill", 900.0), param_f64(&p, "angle", 0.0), &material, &layer, name)),
        "asset" => Some(make_asset(param_str(&p, "type", "table"), param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "z", 0.0), param_f64(&p, "rot", 0.0), param_f64(&p, "scale", 1.0), Some(material.clone()), &layer, name)),
        "polyline" => Some(make_polyline(selm_core::design::param_v2_list(&p, "points"), p.get("closed").and_then(|v| v.as_bool()).unwrap_or(false), &layer, Some(material.clone()), name)),
        "label" => Some(make_label(param_str(&p, "text", "Label"), param_f64(&p, "x", 0.0), param_f64(&p, "y", 0.0), param_f64(&p, "z", 0.0), &layer, name)),
        "road" => {
            let cl = p.get("centerline").and_then(|v| v.as_array()).map(|arr| arr.iter().filter_map(|q| q.as_array().filter(|a| a.len() >= 3).map(|a| [a[0].as_f64().unwrap_or(0.0), a[1].as_f64().unwrap_or(0.0), a[2].as_f64().unwrap_or(0.0)])).collect()).unwrap_or_default();
            Some(make_road(cl, param_f64(&p, "width", 6000.0), param_f64(&p, "thickness", 200.0), param_f64(&p, "curb", 150.0), param_f64(&p, "curbHeight", 150.0), p.get("markings").and_then(|v| v.as_bool()).unwrap_or(true), &material, &layer, name))
        }
        _ => None,
    };
    if let Some(new_el) = rebuilt {
        el.solids = new_el.solids;
        if let (Some(dst), Some(src)) = (el.params.as_object_mut(), new_el.params.as_object()) {
            for (k, v) in src { dst.insert(k.clone(), v.clone()); }
        }
    }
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
            selected: None, selected_set: Vec::new(), drag_vertex: None, edit_for: None, edit_name: String::new(), edit_layer: String::new(), edit_material: String::new(), edit_params: Vec::new(), hover: None,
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
            selftest_dir: args.selftest.clone(), selftest_step: 0,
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

    pub fn run_selftest(&mut self, ctx: &egui::Context) {
        let Some(dir) = self.selftest_dir.clone() else { return; };
        if self.screenshot_path.is_some() { return; }
        let walls: Vec<usize> = self.design.elements.iter().enumerate().filter(|(_, e)| e.kind == "wall").map(|(i, _)| i).collect();
        match self.selftest_step {
            0 => {
                if self.frame_count < 4 { return; }
                let _ = std::fs::create_dir_all(&dir);
                if walls.len() >= 2 { self.select_only(Some(walls[0])); self.toggle_select(walls[1]); }
                self.tab = Tab::Plan;
                self.screenshot_path = Some(format!("{}/gui-2d-multiselect.png", dir));
                self.screenshot_frames = self.frame_count as u32 + 2;
                self.screenshot_requested = false;
                self.selftest_step = 1;
            }
            1 => {
                if walls.is_empty() { self.selftest_step = 99; return; }
                self.select_only(Some(walls[0]));
                self.tab = Tab::Inspector;
                self.screenshot_path = Some(format!("{}/gui-inspector-edit.png", dir));
                self.screenshot_frames = self.frame_count as u32 + 2;
                self.screenshot_requested = false;
                self.selftest_step = 2;
            }
            2 => {
                if walls.is_empty() { self.selftest_step = 99; return; }
                self.select_only(Some(walls[0]));
                let before = (self.takeoff.totals.concrete_m3, self.takeoff.totals.bricks);
                for (k, v) in self.edit_params.iter_mut() {
                    if k == "thickness" { *v = "250".into(); }
                    if k == "height" { *v = "3000".into(); }
                }
                self.apply_edit();
                let after = (self.takeoff.totals.concrete_m3, self.takeoff.totals.bricks);
                eprintln!("selftest edit: concrete {:.3} -> {:.3} m3, bricks {} -> {}", before.0, after.0, before.1, after.1);
                self.tab = Tab::Inspector;
                self.screenshot_path = Some(format!("{}/gui-inspector-edit-applied.png", dir));
                self.screenshot_frames = self.frame_count as u32 + 2;
                self.screenshot_requested = false;
                self.selftest_step = 3;
            }
            3 => {
                if walls.is_empty() { self.selftest_step = 99; return; }
                self.select_only(Some(walls[0]));
                self.tab = Tab::Plan;
                let handles = self.vertex_handles(walls[0]);
                if let Some((p, key, vi)) = handles.first().copied() {
                    self.begin_vertex_drag(walls[0], key, vi);
                    self.drag_vertex_to([p[0] + 1200.0, p[1] + 600.0]);
                    self.end_vertex_drag();
                    eprintln!("selftest vertex drag: {} [{:.0}, {:.0}] -> [{:.0}, {:.0}]", key, p[0], p[1], p[0] + 1200.0, p[1] + 600.0);
                }
                self.screenshot_path = Some(format!("{}/gui-2d-vertex-drag.png", dir));
                self.screenshot_frames = self.frame_count as u32 + 2;
                self.screenshot_requested = false;
                self.selftest_step = 4;
            }
            4 => {
                if walls.len() >= 2 { self.select_only(Some(walls[0])); self.toggle_select(walls[1]); self.move_selected(200.0, 0.0); }
                eprintln!("selftest done: {} elements, {} selected", self.design.elements.len(), self.selected_indices().len());
                self.selftest_step = 99;
                ctx.send_viewport_cmd(egui::ViewportCommand::Close);
            }
            _ => {}
        }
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
        self.selected_set.retain(|&i| i < self.design.elements.len());
        if let Some(i) = self.selected { if i >= self.design.elements.len() { self.selected = None; } }
        if self.selected.is_none() { self.selected = self.selected_set.last().copied(); }
        self.hover = None;
    }

    pub fn is_selected(&self, i: usize) -> bool {
        self.selected == Some(i) || self.selected_set.contains(&i)
    }

    pub fn selected_indices(&self) -> Vec<usize> {
        let mut v: Vec<usize> = if !self.selected_set.is_empty() { self.selected_set.clone() } else { self.selected.into_iter().collect() };
        v.retain(|&i| i < self.design.elements.len());
        v.sort_unstable();
        v.dedup();
        v
    }

    pub fn select_only(&mut self, i: Option<usize>) {
        self.selected = i;
        self.selected_set = i.into_iter().collect();
        self.sync_edit_buffers();
    }

    pub fn toggle_select(&mut self, i: usize) {
        if let Some(pos) = self.selected_set.iter().position(|&x| x == i) {
            self.selected_set.remove(pos);
        } else {
            self.selected_set.push(i);
        }
        self.selected_set.sort_unstable();
        self.selected = self.selected_set.last().copied();
        self.sync_edit_buffers();
    }

    pub fn clear_selection(&mut self) {
        self.selected = None;
        self.selected_set.clear();
        self.drag_vertex = None;
        self.sync_edit_buffers();
    }

    pub fn select_all_visible(&mut self) {
        self.selected_set = self.design.elements.iter().enumerate()
            .filter(|(_, el)| self.layer_visible(&el.layer) && el.kind != "label" && el.kind != "sunlight")
            .map(|(i, _)| i).collect();
        self.selected = self.selected_set.last().copied();
        self.sync_edit_buffers();
        self.toast(format!("Selected {} elements", self.selected_set.len()));
    }

    pub fn sync_edit_buffers(&mut self) {
        self.edit_params.clear();
        self.edit_for = None;
        let idxs = self.selected_indices();
        if idxs.len() != 1 { self.edit_name.clear(); self.edit_layer.clear(); self.edit_material.clear(); return; }
        let i = idxs[0];
        let Some(el) = self.design.elements.get(i) else { return; };
        self.edit_for = Some(i);
        self.edit_name = el.name.clone();
        self.edit_layer = el.layer.clone();
        self.edit_material = el.material.clone().unwrap_or_else(|| "-".into());
        let keys: &[&str] = match el.kind.as_str() {
            "wall" => &["thickness", "height", "base"],
            "floor" => &["thickness", "z"],
            "column" => &["x", "y", "w", "d", "height", "z"],
            "beam" => &["width", "depth", "z"],
            "stair" => &["x", "y", "width", "run", "rise", "steps"],
            "roof" => &["x", "y", "w", "d", "pitch", "overhang", "baseZ"],
            "door" => &["x", "y", "width", "height", "angle"],
            "window" => &["x", "y", "width", "height", "sill", "angle"],
            "asset" => &["x", "y", "z", "rot", "scale"],
            "polyline" => &["closed"],
            "label" => &["text", "x", "y", "z"],
            "road" => &["width", "thickness", "curb", "curbHeight", "markings"],
            _ => &[],
        };
        for k in keys {
            if let Some(v) = el.params.get(*k) {
                let text = match v {
                    serde_json::Value::String(s) => s.clone(),
                    serde_json::Value::Bool(b) => b.to_string(),
                    serde_json::Value::Number(n) => n.as_f64().map(|f| if f.fract().abs() < 1e-9 { format!("{:.0}", f) } else { format!("{}", f) }).unwrap_or_else(|| n.to_string()),
                    other => other.to_string(),
                };
                self.edit_params.push((k.to_string(), text));
            }
        }
    }

    pub fn apply_edit(&mut self) {
        let Some(i) = self.edit_for else { self.toast("Select one element to edit"); return; };
        if i >= self.design.elements.len() { return; }
        let mut params = self.design.elements[i].params.clone();
        let Some(obj) = params.as_object_mut() else { return; };
        for (k, raw) in &self.edit_params {
            let val = if k == "closed" || k == "markings" {
                serde_json::Value::Bool(raw.trim().eq_ignore_ascii_case("true"))
            } else if k == "text" {
                serde_json::Value::String(raw.clone())
            } else if let Ok(n) = raw.trim().parse::<f64>() {
                serde_json::json!(n)
            } else {
                serde_json::Value::String(raw.clone())
            };
            obj.insert(k.clone(), val);
        }
        let name = self.edit_name.trim().to_string();
        let layer = self.edit_layer.trim().to_string();
        let material = if self.edit_material.trim() == "-" || self.edit_material.trim().is_empty() { None } else { Some(self.edit_material.trim().to_string()) };
        self.push_undo();
        {
            let el = &mut self.design.elements[i];
            if !name.is_empty() { el.name = name; }
            if !layer.is_empty() { el.layer = layer; }
            el.material = material;
            el.params = params;
            rebuild_element_solids(el);
        }
        self.after_edit();
        self.sync_edit_buffers();
        let nm = self.design.elements.get(i).map(|e| e.name.clone()).unwrap_or_default();
        self.toast(format!("Applied edits · {} (solids rebuilt, takeoff/verify recomputed)", nm));
    }

    pub fn vertex_handles(&self, i: usize) -> Vec<([f64; 2], &'static str, usize)> {
        let Some(el) = self.design.elements.get(i) else { return Vec::new(); };
        match el.kind.as_str() {
            "wall" | "beam" => vec![(param_v2(&el.params, "start"), "start", 0), (param_v2(&el.params, "end"), "end", 1)],
            "floor" => selm_core::design::param_v2_list(&el.params, "polygon").into_iter().enumerate().map(|(k, p)| (p, "polygon", k)).collect(),
            "polyline" => selm_core::design::param_v2_list(&el.params, "points").into_iter().enumerate().map(|(k, p)| (p, "points", k)).collect(),
            "column" | "asset" | "door" | "window" | "stair" | "label" => {
                let p = [param_f64(&el.params, "x", 0.0), param_f64(&el.params, "y", 0.0)];
                vec![(p, "xy", 0)]
            }
            _ => Vec::new(),
        }
    }

    pub fn begin_vertex_drag(&mut self, i: usize, key: &str, index: usize) {
        self.push_undo();
        self.drag_vertex = Some(DragVertex { element: i, key: key.to_string(), index });
    }

    pub fn drag_vertex_to(&mut self, world: [f64; 2]) {
        let Some(d) = self.drag_vertex.clone() else { return; };
        {
            let Some(el) = self.design.elements.get_mut(d.element) else { return; };
            let Some(obj) = el.params.as_object_mut() else { return; };
            match d.key.as_str() {
                "start" | "end" => { obj.insert(d.key.clone(), serde_json::json!([world[0], world[1]])); }
                "polygon" | "points" => {
                    if let Some(arr) = obj.get_mut(&d.key).and_then(|v| v.as_array_mut()) {
                        if let Some(p) = arr.get_mut(d.index) { *p = serde_json::json!([world[0], world[1]]); }
                    }
                }
                "xy" => {
                    obj.insert("x".into(), serde_json::json!(world[0]));
                    obj.insert("y".into(), serde_json::json!(world[1]));
                }
                _ => {}
            }
            rebuild_element_solids(el);
        }
        self.takeoff = compute_takeoff(&self.design);
        self.verify = verify_design(&self.design);
    }

    pub fn end_vertex_drag(&mut self) {
        if let Some(d) = self.drag_vertex.take() {
            self.after_edit();
            self.sync_edit_buffers();
            let name = self.design.elements.get(d.element).map(|e| e.name.clone()).unwrap_or_default();
            self.toast(format!("Vertex moved · {} ({} #{})", name, d.key, d.index));
        }
    }

    pub fn undo(&mut self) {
        if let Some(prev) = self.undo_stack.pop() {
            self.redo_stack.push(self.design.clone());
            self.design = prev;
            self.after_edit();
            self.sync_edit_buffers();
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
            self.sync_edit_buffers();
            self.toast(format!("Redo · {} elements", self.design.elements.len()));
        } else {
            self.toast("Nothing to redo");
        }
    }

    pub fn delete_selected(&mut self) {
        let idxs = self.selected_indices();
        if idxs.is_empty() { self.toast("Select an element first"); return; }
        self.push_undo();
        let mut removed = 0usize;
        for &i in idxs.iter().rev() {
            if i < self.design.elements.len() { self.design.elements.remove(i); removed += 1; }
        }
        self.selected = None;
        self.selected_set.clear();
        self.after_edit();
        self.sync_edit_buffers();
        self.toast(format!("Deleted {} element(s)", removed));
    }

    pub fn duplicate_selected(&mut self) {
        let idxs = self.selected_indices();
        if idxs.is_empty() { self.toast("Select an element first"); return; }
        self.push_undo();
        let mut new_sel = Vec::new();
        for &i in &idxs {
            let Some(el) = self.design.elements.get(i).cloned() else { continue; };
            let mut copy = el.clone();
            copy.id.clear();
            copy.name = format!("{} copy", el.name);
            offset_element(&mut copy, 500.0, 500.0);
            self.design.add_element(copy);
            new_sel.push(self.design.elements.len() - 1);
        }
        self.selected_set = new_sel.clone();
        self.selected = new_sel.last().copied();
        self.after_edit();
        self.sync_edit_buffers();
        self.toast(format!("Duplicated {} element(s) (+500, +500 mm)", new_sel.len()));
    }

    pub fn move_selected(&mut self, dx: f64, dy: f64) {
        let idxs = self.selected_indices();
        if idxs.is_empty() { return; }
        self.push_undo();
        for &i in &idxs {
            if let Some(el) = self.design.elements.get_mut(i) {
                offset_element(el, dx, dy);
            }
        }
        self.after_edit();
        self.sync_edit_buffers();
        self.toast(format!("Moved {} element(s) by ({:+.0}, {:+.0}) mm", idxs.len(), dx, dy));
    }

    pub fn reset_for_design(&mut self) {
        self.layers_visible.clear();
        for (name, layer) in &self.design.layers {
            self.layers_visible.insert(name.clone(), layer.visible);
        }
        self.selected = None;
        self.selected_set.clear();
        self.drag_vertex = None;
        self.sync_edit_buffers();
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

