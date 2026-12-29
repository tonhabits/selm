use clap::{Parser, Subcommand};
use selm_core::design::Design;
use selm_core::dsl::compile_dsl;
use selm_core::takeoff::{compute_takeoff, takeoff_csv, takeoff_json};
use selm_core::verify::verify_design;
use selm_formats::{export_design, export_design_pdf, import_design, EXPORT_FORMATS};
use selm_nano::{build_corpus, generate_dsl, generate_grammar_line, generate_text, template_line, validate_dsl_line, GenerateOptions, NanoModel, COMMAND_NAMES};
use serde_json::{json, Value};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Parser)]
#[command(name = "selm-rs", version, about = "SELM Deterministic — Rust CAD/BIM engine (AutoCAD + SketchUp unified)")]
struct Cli {
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// Print design summary
    Info { file: String, #[arg(long)] json: bool },
    /// Verify design geometry and standards
    Verify { file: String },
    /// Quantity takeoff (concrete, bricks, formwork, rebar, paint, cost)
    Takeoff {
        file: String,
        #[arg(long)] csv: Option<String>,
        #[arg(long)] json: Option<String>,
    },
    /// Export design to any supported format
    Export {
        file: String,
        #[arg(long)] format: String,
        #[arg(long, short)] out: Option<String>,
        #[arg(long, default_value = "plan")] view: String,
        #[arg(long, default_value_t = 1600)] width: u32,
        #[arg(long, default_value_t = 1000)] height: u32,
        /// PDF sheet size: a4 | a3 | a2
        #[arg(long, default_value = "a3")] sheet: String,
        /// PDF pages: index,plan,axon,elev-front,elev-right,elev-back,elev-left,section-a,section-b (comma separated)
        #[arg(long, default_value = "plan,axon")] pages: String,
    },
    /// Import DXF / JSON / DSL into a design JSON
    Import { file: String, #[arg(long, short)] out: Option<String> },
    /// Generate first-person walkthrough HTML
    Walkthrough { file: String, #[arg(long, short)] out: Option<String> },
    /// SELM-Nano neural DSL model
    Nano {
        #[command(subcommand)]
        cmd: NanoCmd,
    },
    /// Run the 752 High St 9-apartment benchmark and write evidence artifacts
    Bench752 { #[arg(long)] out: String },
    /// Build the demo house and export every format
    Demo { #[arg(long)] out: String },
    /// List export formats
    Formats,
    /// Launch the native GUI (selm-gui)
    Gui { file: Option<String> },
    /// Path-trace a design to PNG with the original SELM PBR renderer
    Render {
        file: String,
        #[arg(long, short)] out: Option<String>,
        #[arg(long, default_value = "exterior")] camera: String,
        #[arg(long, default_value_t = 1280)] width: u32,
        #[arg(long, default_value_t = 720)] height: u32,
        #[arg(long, default_value_t = 48)] spp: u32,
        #[arg(long, default_value_t = 4)] bounces: u32,
        #[arg(long, default_value_t = 1)] seed: u32,
        #[arg(long, default_value_t = 1.0)] exposure: f32,
        #[arg(long, default_value_t = 10.0)] hour: f64,
        #[arg(long, default_value_t = 0.0)] door_open: f64,
        #[arg(long)] eye: Option<String>,
        #[arg(long)] target: Option<String>,
        #[arg(long, default_value_t = 55.0)] fov: f32,
        #[arg(long)] no_denoise: bool,
        #[arg(long)] json: Option<String>,
        /// Equirectangular PNG environment map (sky-only; sun is still handled by NEE)
        #[arg(long)] env: Option<String>,
        #[arg(long, default_value_t = 1.0)] sun_intensity: f32,
        #[arg(long, default_value_t = 1.0)] sky_intensity: f32,
        /// Render an orbit turntable into this directory (frame_000.png, ...)
        #[arg(long)] anim: Option<String>,
        #[arg(long, default_value_t = 24)] frames: u32,
        #[arg(long, default_value_t = 360.0)] orbit: f32,
        #[arg(long, default_value_t = 24)] fps: u32,
        /// Critic loop: render a low-spp preview, measure luminance/clipping, adjust exposure, then render final
        #[arg(long)] critic: bool,
        #[arg(long, default_value_t = 0.45)] critic_target: f32,
    },
    /// DWG/SKP bridge through the JS recovery engines (AutoCAD <-> SketchUp interop)
    Bridge {
        /// import or export
        action: String,
        file: String,
        #[arg(long)] format: Option<String>,
        #[arg(long, short)] out: Option<String>,
    },
}

#[derive(Subcommand)]
enum NanoCmd {
    /// Generate DSL lines with grammar-masked decoding
    Generate {
        #[arg(long)] model: String,
        #[arg(long, default_value_t = 8)] lines: usize,
        #[arg(long, default_value_t = 1)] seed: u32,
        #[arg(long, default_value_t = 0.8)] temperature: f64,
        #[arg(long)] command: Option<String>,
        #[arg(long, short)] out: Option<String>,
    },
    /// Held-out evaluation: next-character NLL/perplexity/top-k + generation stats
    Eval {
        #[arg(long)] model: String,
        #[arg(long)] out: Option<String>,
    },
}

fn find_js_engine() -> Option<PathBuf> {
    if let Ok(dir) = std::env::var("SELM_JS_DIR") {
        let p = PathBuf::from(dir);
        if p.join("scripts/rs-bridge.mjs").exists() { return Some(p); }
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
            if cand.join("scripts/rs-bridge.mjs").exists() { return Some(cand); }
        }
    }
    None
}

fn run_bridge(args: &[String]) -> Result<String, String> {
    let engine = find_js_engine().ok_or_else(|| "JS recovery engine not found (set SELM_JS_DIR to the deterministic/ folder)".to_string())?;
    let script = engine.join("scripts/rs-bridge.mjs");
    let out = std::process::Command::new("node").arg(&script).args(args).output().map_err(|e| format!("run node: {}", e))?;
    if !out.status.success() {
        return Err(format!("bridge failed: {}", String::from_utf8_lossy(&out.stderr).trim()));
    }
    Ok(String::from_utf8_lossy(&out.stdout).trim().to_string())
}

fn bridge_import(file: &str) -> Result<PathBuf, String> {
    let tmp = std::env::temp_dir().join(format!("selm-bridge-{}.json", std::process::id()));
    let out = tmp.to_string_lossy().to_string();
    let res = run_bridge(&["import".to_string(), file.to_string(), "--out".to_string(), out.clone()])?;
    eprintln!("bridge: {}", res);
    Ok(tmp)
}

fn bridge_export(design: &Design, format: &str, out: &str) -> Result<(), String> {
    let tmp = std::env::temp_dir().join(format!("selm-bridge-{}.json", std::process::id()));
    let tmp_s = tmp.to_string_lossy().to_string();
    fs::write(&tmp, serde_json::to_vec_pretty(design).map_err(|e| e.to_string())?).map_err(|e| e.to_string())?;
    let res = run_bridge(&["export".to_string(), tmp_s, "--format".to_string(), format.to_string(), "--out".to_string(), out.to_string()])?;
    let _ = fs::remove_file(&tmp);
    println!("bridge: {}", res);
    Ok(())
}

fn detect_format(path: &Path) -> String {
    match path.extension().and_then(|e| e.to_str()).unwrap_or("").to_lowercase().as_str() {
        "json" => "json".into(),
        "dxf" => "dxf".into(),
        "selm" | "dsl" | "txt" => "dsl".into(),
        other => other.to_string(),
    }
}

fn load_design(file: &str) -> Result<Design, String> {
    let path = Path::new(file);
    let fmt = detect_format(path);
    if fmt == "dwg" || fmt == "skp" {
        let tmp = bridge_import(file)?;
        let data = fs::read(&tmp).map_err(|e| format!("read bridge output: {}", e))?;
        let _ = fs::remove_file(&tmp);
        return import_design(&data, "json");
    }
    let data = fs::read(path).map_err(|e| format!("read {}: {}", file, e))?;
    import_design(&data, &fmt)
}

fn write_out(path: &str, data: &[u8]) -> Result<(), String> {
    if let Some(parent) = Path::new(path).parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent).map_err(|e| format!("mkdir {}: {}", parent.display(), e))?;
        }
    }
    fs::write(path, data).map_err(|e| format!("write {}: {}", path, e))
}

fn slugify(name: &str) -> String {
    let s: String = name.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect();
    let t = s.trim_matches('-').to_string();
    if t.is_empty() { "selm".into() } else { t }
}

fn cmd_info(file: &str, as_json: bool) -> Result<(), String> {
    let design = load_design(file)?;
    let summary = design.summary();
    if as_json {
        println!("{}", serde_json::to_string_pretty(&summary).unwrap());
    } else {
        println!("SELM design: {}", design.name);
        println!("  elements: {}", design.elements.len());
        println!("  layers: {}", design.layers.len());
        println!("  materials: {}", design.materials.len());
        println!("  hash: {}", design.hash());
        println!("{}", serde_json::to_string_pretty(&summary).unwrap());
    }
    Ok(())
}

fn cmd_verify(file: &str) -> Result<(), String> {
    let design = load_design(file)?;
    let report = verify_design(&design);
    println!("verify: {}", if report.ok { "OK" } else { "FAILED" });
    println!("errors: {}", report.errors.len());
    for e in &report.errors { println!("  ✗ {}", e); }
    println!("warnings: {}", report.warnings.len());
    for w in &report.warnings { println!("  ! {}", w); }
    println!("metrics: {}", serde_json::to_string_pretty(&report.metrics).unwrap());
    if report.ok { Ok(()) } else { Err("verification failed".into()) }
}

fn cmd_takeoff(file: &str, csv: Option<String>, json_out: Option<String>) -> Result<(), String> {
    let design = load_design(file)?;
    let t = compute_takeoff(&design);
    println!("takeoff: {} elements", t.totals.elements);
    println!("  volume: {:.3} m3", t.totals.volume_m3);
    println!("  floor area: {:.3} m2", t.totals.floor_area_m2);
    println!("  wall area: {:.3} m2", t.totals.wall_area_m2);
    println!("  roof area: {:.3} m2", t.totals.roof_area_m2);
    println!("  road area: {:.3} m2", t.totals.road_area_m2);
    println!("  openings: {} ({:.3} m2)", t.totals.openings, t.totals.opening_area_m2);
    println!("  concrete: {:.3} m3", t.totals.concrete_m3);
    println!("  bricks: {}", t.totals.bricks);
    println!("  formwork: {:.3} m2", t.totals.formwork_m2);
    println!("  rebar: {:.3} kg", t.totals.rebar_kg);
    println!("  paint: {:.3} m2", t.totals.paint_m2);
    println!("  cost: IDR {}", t.totals.cost_idr);
    if let Some(p) = csv {
        write_out(&p, takeoff_csv(&design).as_bytes())?;
        println!("wrote {}", p);
    }
    if let Some(p) = json_out {
        write_out(&p, serde_json::to_string_pretty(&takeoff_json(&design)).unwrap().as_bytes())?;
        println!("wrote {}", p);
    }
    Ok(())
}

fn cmd_export(file: &str, format: &str, out: Option<String>, view: &str, width: u32, height: u32, sheet: &str, pages: &str) -> Result<(), String> {
    let design = load_design(file)?;
    let base = slugify(&design.name);
    let f_lower = format.to_lowercase();
    if f_lower == "dwg" || f_lower == "skp" {
        let path = out.unwrap_or_else(|| format!("{}.{}", base, f_lower));
        return bridge_export(&design, &f_lower, &path);
    }
    let res = if f_lower == "pdf" || f_lower == "plot" {
        let page_list: Vec<&str> = pages.split(',').map(|p| p.trim()).filter(|p| !p.is_empty()).collect();
        export_design_pdf(&design, &base, sheet, &page_list)?
    } else {
        export_design(&design, format, &base, view, width, height)?
    };
    let path = out.unwrap_or_else(|| res.filename.clone());
    write_out(&path, &res.data)?;
    println!("exported {} ({} bytes) -> {}", res.format, res.data.len(), path);
    Ok(())
}

fn cmd_import(file: &str, out: Option<String>) -> Result<(), String> {
    let design = load_design(file)?;
    let path = out.unwrap_or_else(|| format!("{}.json", slugify(&design.name)));
    let data = serde_json::to_vec_pretty(&design).map_err(|e| e.to_string())?;
    write_out(&path, &data)?;
    println!("imported {} elements -> {} ({} bytes)", design.elements.len(), path, data.len());
    Ok(())
}

fn cmd_walkthrough(file: &str, out: Option<String>) -> Result<(), String> {
    let design = load_design(file)?;
    let base = slugify(&design.name);
    let res = export_design(&design, "walkthrough.html", &base, "plan", 1600, 1000)?;
    let path = out.unwrap_or_else(|| res.filename.clone());
    write_out(&path, &res.data)?;
    println!("walkthrough ({} bytes) -> {}", res.data.len(), path);
    Ok(())
}

fn cmd_nano_generate(model_path: &str, lines: usize, seed: u32, temperature: f64, command: Option<String>, out: Option<String>) -> Result<(), String> {
    let json = fs::read_to_string(model_path).map_err(|e| format!("read model {}: {}", model_path, e))?;
    let model = NanoModel::from_json(&json)?;
    let opts = GenerateOptions { lines, seed, temperature, command, ..Default::default() };
    let gen = generate_dsl(&model, &opts);
    print!("{}", gen.text);
    eprintln!("validRate {} · nanoRate {} · fallback {}/{}", gen.valid_rate, gen.nano_rate, gen.lines.iter().filter(|l| l.source != "nano").count(), gen.lines.len());
    if let Some(p) = out { write_out(&p, gen.text.as_bytes())?; eprintln!("wrote {}", p); }
    Ok(())
}

fn softmax(logits: &[f64]) -> Vec<f64> {
    let max = logits.iter().cloned().fold(f64::NEG_INFINITY, f64::max);
    let mut p: Vec<f64> = logits.iter().map(|&l| (l - max).exp()).collect();
    let sum: f64 = p.iter().sum();
    for v in &mut p { *v /= sum; }
    p
}

fn eval_model_on_text(model: &NanoModel, text: &str, stride: usize, max_positions: usize) -> Value {
    let ids = model.encode(text);
    let context = model.config.context;
    let mut n = 0usize;
    let mut nll = 0.0f64;
    let mut top1 = 0usize;
    let mut top5 = 0usize;
    let mut pos = context;
    while pos < ids.len() {
        if n >= max_positions { break; }
        let ctx = &ids[pos - context..pos];
        let logits = model.forward(ctx);
        let p = softmax(&logits);
        let target = ids[pos];
        nll += -(p[target].max(1e-12)).ln();
        let mut best = 0usize;
        let mut best_p = -1.0f64;
        for (k, &pk) in p.iter().enumerate() { if pk > best_p { best_p = pk; best = k; } }
        if best == target { top1 += 1; }
        let mut order: Vec<usize> = (0..p.len()).collect();
        order.sort_by(|&a, &b| p[b].partial_cmp(&p[a]).unwrap_or(std::cmp::Ordering::Equal));
        if order.iter().take(5).any(|&k| k == target) { top5 += 1; }
        n += 1;
        pos += stride;
    }
    let mean_nll = nll / n as f64;
    json!({
        "positions": n,
        "nll": (mean_nll * 10000.0).round() / 10000.0,
        "perplexity": (mean_nll.exp() * 1000.0).round() / 1000.0,
        "top1": ((top1 as f64 / n as f64) * 10000.0).round() / 10000.0,
        "top5": ((top5 as f64 / n as f64) * 10000.0).round() / 10000.0,
    })
}

fn eval_baselines(model: &NanoModel, train_text: &str, held_text: &str) -> Value {
    let v = model.vocab.len();
    let train_ids = model.encode(train_text);
    let held_ids = model.encode(held_text);
    let mut uni = vec![0.5f64; v];
    for &id in &train_ids { uni[id] += 1.0; }
    let uni_sum: f64 = uni.iter().sum();
    for u in &mut uni { *u /= uni_sum; }
    let mut bi = vec![vec![0.2f64; v]; v];
    for i in 1..train_ids.len() { bi[train_ids[i - 1]][train_ids[i]] += 1.0; }
    for row in &mut bi {
        let s: f64 = row.iter().sum();
        for x in row.iter_mut() { *x /= s; }
    }
    let context = 24usize;
    let mut n = 0usize;
    let (mut uni_nll, mut bi_nll) = (0.0f64, 0.0f64);
    let (mut uni_top1, mut bi_top1) = (0usize, 0usize);
    for pos in context..held_ids.len() {
        let target = held_ids[pos];
        let prev = held_ids[pos - 1];
        uni_nll += -(uni[target].max(1e-12)).ln();
        bi_nll += -(bi[prev][target].max(1e-12)).ln();
        let mut ub = 0usize;
        let mut bb = 0usize;
        for k in 1..v {
            if uni[k] > uni[ub] { ub = k; }
            if bi[prev][k] > bi[prev][bb] { bb = k; }
        }
        if ub == target { uni_top1 += 1; }
        if bb == target { bi_top1 += 1; }
        n += 1;
    }
    let r4 = |x: f64| (x * 10000.0).round() / 10000.0;
    let r3 = |x: f64| (x * 1000.0).round() / 1000.0;
    json!({
        "uniform": { "nll": r4((v as f64).ln()), "perplexity": r3(v as f64), "top1": r4(1.0 / v as f64) },
        "unigram": { "nll": r4(uni_nll / n as f64), "perplexity": r3((uni_nll / n as f64).exp()), "top1": r4(uni_top1 as f64 / n as f64) },
        "bigram": { "nll": r4(bi_nll / n as f64), "perplexity": r3((bi_nll / n as f64).exp()), "top1": r4(bi_top1 as f64 / n as f64) },
    })
}

fn cmd_nano_eval(model_path: &str, out: Option<String>) -> Result<(), String> {
    let json_text = fs::read_to_string(model_path).map_err(|e| format!("read model {}: {}", model_path, e))?;
    let model = NanoModel::from_json(&json_text)?;
    let train_text = build_corpus(240, 42);
    let held_text = build_corpus(60, 2027);
    let train_metrics = eval_model_on_text(&model, &train_text, 6, 6000);
    let held_metrics = eval_model_on_text(&model, &held_text, 2, 3000);
    let baselines = eval_baselines(&model, &train_text, &held_text);

    let mut raw_attempts = 0usize;
    let mut raw_null = 0usize;
    let mut raw_valid = 0usize;
    let mut raw_lines: Vec<String> = Vec::new();
    for cmd in COMMAND_NAMES {
        for seed in 1..=4u32 {
            raw_attempts += 1;
            let line = generate_grammar_line(&model, Some(cmd), 0.8, seed * 131 + cmd.len() as u32, 160);
            match line {
                None => raw_null += 1,
                Some(l) => {
                    if validate_dsl_line(&l).is_ok() { raw_valid += 1; raw_lines.push(l); }
                }
            }
        }
    }
    let raw_unique: HashSet<&String> = raw_lines.iter().collect();

    let opts = GenerateOptions { lines: 30, seed: 1, temperature: 0.8, ..Default::default() };
    let gen = generate_dsl(&model, &opts);
    let fallback = gen.lines.iter().filter(|l| l.source != "nano").count();
    let unique_lines: HashSet<&String> = gen.lines.iter().map(|l| &l.text).collect();
    let unique_cmds: HashSet<&str> = gen.lines.iter().map(|l| l.text.split(' ').next().unwrap_or("")).collect();
    let compiled = compile_dsl(&gen.text, "nano");
    let report = verify_design(&compiled.design);

    let mut rng = selm_core::math::Rng::new(99);
    let template_lines: Vec<String> = (0..100).map(|_| template_line(&mut rng)).collect();
    let template_unique: HashSet<&String> = template_lines.iter().collect();
    let template_valid = template_lines.iter().filter(|l| validate_dsl_line(l).is_ok()).count();

    let prompts = ["ROOM name=living x=", "WALL x1=0 y1=0 x2=", "ROOF type=gable x=0 y=0 w=", "DOOR x=", "WINDOW x="];
    let mut comp_total = 0usize;
    let mut comp_valid = 0usize;
    let mut comp_samples: Vec<Value> = Vec::new();
    for prompt in prompts {
        for seed in 1..=2u32 {
            let text = generate_text(&model, prompt, 40, 0.6, 0, seed * 17 + prompt.len() as u32, true);
            let line = text.split('\n').next().unwrap_or("").to_string();
            comp_total += 1;
            let ok = validate_dsl_line(&line).is_ok();
            if ok { comp_valid += 1; }
            if comp_samples.len() < 8 { comp_samples.push(json!({ "prompt": prompt, "completion": line, "valid": ok })); }
        }
    }
    let r4 = |x: f64| (x * 10000.0).round() / 10000.0;
    let result = json!({
        "benchmark": "SELM-Nano held-out evaluation (Rust port)",
        "engine": "selm-nano (Rust)",
        "model": { "path": model_path, "format": "selm-nano-1", "params": model.param_count(), "vocab": model.vocab.len(), "context": model.config.context, "embDim": model.config.emb_dim, "hiddenDim": model.config.hidden_dim },
        "data": {
            "train": { "seed": 42, "samples": 240, "chars": train_text.chars().count() },
            "heldOut": { "seed": 2027, "samples": 60, "chars": held_text.chars().count() },
        },
        "nextCharacter": {
            "train": train_metrics,
            "heldOut": held_metrics,
            "baselines": baselines,
            "generalizationGapNll": r4(held_metrics["nll"].as_f64().unwrap() - train_metrics["nll"].as_f64().unwrap()),
            "perplexityVsBigram": ((held_metrics["perplexity"].as_f64().unwrap() / baselines["bigram"]["perplexity"].as_f64().unwrap()) * 1000.0).round() / 1000.0,
        },
        "generation": {
            "rawGrammar": {
                "attempts": raw_attempts,
                "nonNull": raw_attempts - raw_null,
                "valid": raw_valid,
                "successRate": r4((raw_attempts - raw_null) as f64 / raw_attempts as f64),
                "validityRate": r4(raw_valid as f64 / (raw_attempts - raw_null).max(1) as f64),
                "uniqueLines": raw_unique.len(),
                "uniqueRate": r4(raw_unique.len() as f64 / raw_valid.max(1) as f64),
                "commands": COMMAND_NAMES.len(),
            },
            "generateDSL": {
                "runs": [{
                    "seed": 1, "lines": gen.lines.len(), "validRate": gen.valid_rate, "nanoRate": gen.nano_rate,
                    "fallback": fallback, "uniqueLines": unique_lines.len(), "uniqueCommands": unique_cmds.len(),
                    "compileErrors": compiled.errors.len(), "verifyErrors": report.errors.len(),
                    "verifyWarnings": report.warnings.len(), "elements": compiled.design.elements.len(),
                }],
                "totalLines": gen.lines.len(),
                "validRate": gen.valid_rate,
                "nanoRate": gen.nano_rate,
                "fallbackLines": fallback,
                "uniqueLines": unique_lines.len(),
                "uniqueRate": r4(unique_lines.len() as f64 / gen.lines.len() as f64),
                "uniqueCommands": unique_cmds.len(),
                "compileErrors": compiled.errors.len(),
                "verifyErrors": report.errors.len(),
                "compileRate": if compiled.errors.is_empty() { 1.0 } else { 0.0 },
                "verifyRate": if report.errors.is_empty() { 1.0 } else { 0.0 },
            },
            "templateBaseline": {
                "lines": template_lines.len(), "valid": template_valid,
                "validityRate": r4(template_valid as f64 / template_lines.len() as f64),
                "uniqueLines": template_unique.len(),
                "uniqueRate": r4(template_unique.len() as f64 / template_lines.len() as f64),
            },
            "rawPromptCompletion": {
                "attempts": comp_total, "valid": comp_valid,
                "validityRate": r4(comp_valid as f64 / comp_total as f64),
                "samples": comp_samples,
            },
        },
    });
    let pretty = serde_json::to_string_pretty(&result).unwrap();
    println!("{}", pretty);
    if let Some(p) = out { write_out(&p, pretty.as_bytes())?; eprintln!("wrote {}", p); }
    Ok(())
}

fn cmd_bench752(out_dir: &str) -> Result<(), String> {
    let (design, bench) = selm_core::bench752::run_benchmark();
    fs::create_dir_all(out_dir).map_err(|e| format!("mkdir {}: {}", out_dir, e))?;
    let base = "752-high-st";
    write_out(&format!("{}/752-high-st-benchmark.json", out_dir), serde_json::to_string_pretty(&bench).unwrap().as_bytes())?;
    for fmt in ["dxf", "glb", "obj", "stl", "ifc", "dae", "svg", "png", "pdf", "json", "dsl", "walkthrough.html", "takeoff.csv"] {
        let res = export_design(&design, fmt, base, "plan", 1600, 1000)?;
        write_out(&format!("{}/{}", out_dir, res.filename), &res.data)?;
        println!("  {} ({} bytes)", res.filename, res.data.len());
    }
    let axon = export_design(&design, "svg", base, "axon", 1600, 1000)?;
    write_out(&format!("{}/{}", out_dir, axon.filename), &axon.data)?;
    println!("  {} ({} bytes)", axon.filename, axon.data.len());
    let axon_png = export_design(&design, "png", base, "axon", 1600, 1000)?;
    write_out(&format!("{}/{}", out_dir, axon_png.filename), &axon_png.data)?;
    println!("  {} ({} bytes)", axon_png.filename, axon_png.data.len());
    println!("benchmark summary: {}", serde_json::to_string(&bench).unwrap().chars().take(400).collect::<String>());
    Ok(())
}

fn cmd_demo(out_dir: &str) -> Result<(), String> {
    let design = selm_core::parametric::demo_design();
    fs::create_dir_all(out_dir).map_err(|e| format!("mkdir {}: {}", out_dir, e))?;
    let base = "demo-rumah-2br";
    for fmt in ["dxf", "glb", "obj", "stl", "ifc", "dae", "svg", "png", "pdf", "json", "dsl", "walkthrough.html", "takeoff.csv"] {
        let res = export_design(&design, fmt, base, "plan", 1600, 1000)?;
        write_out(&format!("{}/{}", out_dir, res.filename), &res.data)?;
        println!("  {} ({} bytes)", res.filename, res.data.len());
    }
    let axon = export_design(&design, "svg", base, "axon", 1600, 1000)?;
    write_out(&format!("{}/{}", out_dir, axon.filename), &axon.data)?;
    println!("  {} ({} bytes)", axon.filename, axon.data.len());
    let axon_png = export_design(&design, "png", base, "axon", 1600, 1000)?;
    write_out(&format!("{}/{}", out_dir, axon_png.filename), &axon_png.data)?;
    println!("  {} ({} bytes)", axon_png.filename, axon_png.data.len());
    let report = verify_design(&design);
    println!("demo: {} elements · verify {} (errors {}, warnings {})", design.elements.len(), if report.ok { "OK" } else { "FAILED" }, report.errors.len(), report.warnings.len());
    Ok(())
}

fn cmd_bridge(action: &str, file: &str, format: Option<String>, out: Option<String>) -> Result<(), String> {
    match action {
        "import" => {
            let tmp = bridge_import(file)?;
            let data = fs::read(&tmp).map_err(|e| e.to_string())?;
            let design = import_design(&data, "json")?;
            let _ = fs::remove_file(&tmp);
            let path = out.unwrap_or_else(|| format!("{}.json", slugify(&design.name)));
            let json = serde_json::to_vec_pretty(&design).map_err(|e| e.to_string())?;
            write_out(&path, &json)?;
            println!("bridge import: {} elements -> {} ({} bytes)", design.elements.len(), path, json.len());
            Ok(())
        }
        "export" => {
            let design = load_design(file)?;
            let fmt = format.unwrap_or_else(|| "dwg".to_string());
            let path = out.unwrap_or_else(|| format!("{}.{}", slugify(&design.name), fmt));
            bridge_export(&design, &fmt, &path)
        }
        other => Err(format!("unknown bridge action: {} (use import|export)", other)),
    }
}

fn parse_vec3(s: &str) -> Result<[f32; 3], String> {
    let parts: Vec<&str> = s.split(',').collect();
    if parts.len() != 3 { return Err(format!("expected x,y,z, got '{}'", s)); }
    let mut out = [0.0f32; 3];
    for i in 0..3 { out[i] = parts[i].trim().parse::<f32>().map_err(|e| format!("bad number '{}': {}", parts[i], e))?; }
    Ok(out)
}

struct RenderArgs {
    file: String, out: Option<String>, camera: String, width: u32, height: u32, spp: u32, bounces: u32, seed: u32,
    exposure: f32, hour: f64, door_open: f64, eye: Option<String>, target: Option<String>, fov: f32,
    no_denoise: bool, json: Option<String>, env: Option<String>, sun_intensity: f32, sky_intensity: f32,
    anim: Option<String>, frames: u32, orbit: f32, fps: u32, critic: bool, critic_target: f32,
}

fn cmd_render(a: RenderArgs) -> Result<(), String> {
    let design = load_design(&a.file)?;
    let env = match &a.env {
        Some(p) => Some(std::sync::Arc::new(selm_render::EnvMap::from_png(Path::new(p))?)),
        None => None,
    };
    let cam = match a.camera.as_str() {
        "exterior" => selm_render::CameraSpec::Exterior,
        "interior" => selm_render::CameraSpec::Interior,
        "custom" => {
            let e = parse_vec3(a.eye.as_deref().ok_or("--camera custom needs --eye x,y,z")?)?;
            let t = parse_vec3(a.target.as_deref().ok_or("--camera custom needs --target x,y,z")?)?;
            selm_render::CameraSpec::Custom { eye: e, target: t, fov: a.fov }
        }
        other => return Err(format!("unknown camera '{}' (use exterior|interior|custom)", other)),
    };
    let mut settings = selm_render::RenderSettings {
        width: a.width, height: a.height, spp: a.spp, max_bounces: a.bounces, seed: a.seed, exposure: a.exposure,
        denoise: !a.no_denoise, interior: a.camera == "interior", door_open: a.door_open, hour: a.hour,
        sun_intensity: a.sun_intensity, sky_intensity: a.sky_intensity, env: env.clone(), camera: cam,
    };
    if let Some(dir) = &a.anim {
        let dirp = Path::new(dir);
        fs::create_dir_all(dirp).map_err(|e| format!("mkdir {}: {}", dir, e))?;
        let n = a.frames.max(1);
        let mut frames_meta = Vec::new();
        let t_all = std::time::Instant::now();
        for i in 0..n {
            let az = 122.0 + i as f32 * a.orbit / n as f32;
            settings.camera = selm_render::CameraSpec::Orbit { az, el: 13.0, dist: 1.45 };
            let name = format!("frame_{:03}.png", i);
            let path = dirp.join(&name);
            let stats = selm_render::render_png(&design, &settings, &path)?;
            println!("frame {}/{}: {} ms · eye [{:.0}, {:.0}, {:.0}] -> {}", i + 1, n, stats.time_ms, stats.camera_eye[0], stats.camera_eye[1], stats.camera_eye[2], path.display());
            frames_meta.push(json!({ "file": name, "az": az, "timeMs": stats.time_ms, "cameraEye": stats.camera_eye }));
        }
        let meta = json!({
            "file": a.file, "anim": dir, "frames": n, "fps": a.fps, "orbitDeg": a.orbit, "width": a.width, "height": a.height,
            "spp": a.spp, "maxBounces": a.bounces, "seed": a.seed, "hour": a.hour, "exposure": a.exposure,
            "envMap": env.is_some(), "totalTimeMs": t_all.elapsed().as_millis(), "frameList": frames_meta,
        });
        let jpath = a.json.clone().unwrap_or_else(|| dirp.join("anim.json").to_string_lossy().to_string());
        write_out(&jpath, serde_json::to_string_pretty(&meta).unwrap().as_bytes())?;
        println!("anim: {} frames {}x{} {} spp · {:.2} s total -> {} (ffmpeg -framerate {} -i {}/frame_%03d.png ...)", n, a.width, a.height, a.spp, t_all.elapsed().as_secs_f64(), dir, a.fps, dir);
        return Ok(());
    }
    let out = a.out.as_deref().ok_or("--out is required unless --anim is used")?;
    let path = Path::new(out);
    if let Some(parent) = path.parent() { if !parent.as_os_str().is_empty() { fs::create_dir_all(parent).map_err(|e| e.to_string())?; } }
    let mut critic_meta: Option<serde_json::Value> = None;
    let stats = if a.critic {
        let target = a.critic_target;
        let orig_exp = settings.exposure;
        let mut exp = orig_exp;
        let mut iters = Vec::new();
        let pw = settings.width.min(320).max(64);
        let ph = ((settings.height as f32 * pw as f32 / settings.width as f32).round() as u32).max(36);
        let mut preview = settings.clone();
        preview.width = pw;
        preview.height = ph;
        preview.spp = settings.spp.min(8).max(4);
        preview.max_bounces = settings.max_bounces.min(2);
        preview.denoise = true;
        for i in 0..5 {
            preview.exposure = exp;
            let (lin, _sc, _cam, _st) = selm_render::render_linear(&design, &preview)?;
            let st = selm_render::stats(&lin, exp);
            iters.push(json!({"iteration": i, "exposure": exp, "meanLum": st.mean_lum, "stdLum": st.std_lum, "clippedHigh": st.clipped_high, "crushedLow": st.crushed_low}));
            let mut next = exp;
            if st.mean_lum < target * 0.95 { next = exp * (target / st.mean_lum.max(0.01)).clamp(0.8, 1.6); }
            else if st.mean_lum > target * 1.05 { next = exp * (target / st.mean_lum).clamp(0.6, 1.25); }
            if st.clipped_high > 0.06 { next = next.min(exp * 0.85); }
            next = next.clamp(0.25, 4.0);
            let done = (next - exp).abs() < 0.01 && (st.mean_lum - target).abs() < 0.03;
            exp = next;
            if done { break; }
        }
        settings.exposure = exp;
        let (lin, _sc, _cam, stats) = selm_render::render_linear(&design, &settings)?;
        let fin = selm_render::stats(&lin, settings.exposure);
        let rgba = selm_render::post::finish(&lin, settings.width, settings.height, settings.exposure, settings.denoise);
        selm_render::post::write_png(path, &rgba, settings.width, settings.height)?;
        critic_meta = Some(json!({
            "targetMean": target, "originalExposure": orig_exp, "finalExposure": exp,
            "preview": {"width": pw, "height": ph, "spp": preview.spp, "bounces": preview.max_bounces},
            "iterations": iters,
            "finalStats": {"meanLum": fin.mean_lum, "stdLum": fin.std_lum, "clippedHigh": fin.clipped_high, "crushedLow": fin.crushed_low},
        }));
        stats
    } else {
        selm_render::render_png(&design, &settings, path)?
    };
    let meta = json!({
        "file": a.file, "out": out, "camera": a.camera, "width": stats.width, "height": stats.height,
        "spp": stats.spp, "maxBounces": stats.max_bounces, "triangles": stats.triangles, "materials": stats.materials,
        "threads": stats.threads, "timeMs": stats.time_ms, "msPerSpp": stats.ms_per_spp,
        "cameraEye": stats.camera_eye, "cameraTarget": stats.camera_target, "sunDir": stats.sun_dir,
        "interior": stats.interior, "seed": a.seed, "hour": a.hour, "exposure": a.exposure,
        "envMap": stats.env_map, "sunIntensity": a.sun_intensity, "skyIntensity": a.sky_intensity,
        "exposure": settings.exposure, "critic": critic_meta,
    });
    if let Some(j) = &a.json { write_out(j, serde_json::to_string_pretty(&meta).unwrap().as_bytes())?; }
    if a.critic && a.json.is_none() {
        let cpath = format!("{}.critic.json", out.trim_end_matches(".png"));
        write_out(&cpath, serde_json::to_string_pretty(&meta).unwrap().as_bytes())?;
    }
    if let Some(c) = &critic_meta {
        println!("critic: exposure {:.3} -> {:.3} · mean {:.3} · clipped {:.3} · crushed {:.3}", c["originalExposure"].as_f64().unwrap_or(0.0), c["finalExposure"].as_f64().unwrap_or(0.0), c["finalStats"]["meanLum"].as_f64().unwrap_or(0.0), c["finalStats"]["clippedHigh"].as_f64().unwrap_or(0.0), c["finalStats"]["crushedLow"].as_f64().unwrap_or(0.0));
    }
    println!("render: {}x{} {} spp {} bounces · {} tris · {} mats · {} threads · {} ms ({:.1} ms/spp) · env {} -> {}", stats.width, stats.height, stats.spp, stats.max_bounces, stats.triangles, stats.materials, stats.threads, stats.time_ms, stats.ms_per_spp, if stats.env_map { "yes" } else { "no" }, out);
    Ok(())
}

fn cmd_gui(file: Option<String>) -> Result<(), String> {
    let exe = std::env::current_exe().map_err(|e| e.to_string())?;
    let dir = exe.parent().ok_or("no exe dir")?;
    let gui = dir.join(if cfg!(windows) { "selm-gui.exe" } else { "selm-gui" });
    let mut cmd = std::process::Command::new(&gui);
    if let Some(f) = file { cmd.arg(f); }
    let status = cmd.status().map_err(|e| format!("launch {}: {}", gui.display(), e))?;
    if status.success() { Ok(()) } else { Err(format!("selm-gui exited with {}", status)) }
}

fn main() {
    let cli = Cli::parse();
    let result = match cli.command {
        Commands::Info { file, json } => cmd_info(&file, json),
        Commands::Verify { file } => cmd_verify(&file),
        Commands::Takeoff { file, csv, json } => cmd_takeoff(&file, csv, json),
        Commands::Export { file, format, out, view, width, height, sheet, pages } => cmd_export(&file, &format, out, &view, width, height, &sheet, &pages),
        Commands::Import { file, out } => cmd_import(&file, out),
        Commands::Walkthrough { file, out } => cmd_walkthrough(&file, out),
        Commands::Nano { cmd } => match cmd {
            NanoCmd::Generate { model, lines, seed, temperature, command, out } => cmd_nano_generate(&model, lines, seed, temperature, command, out),
            NanoCmd::Eval { model, out } => cmd_nano_eval(&model, out),
        },
        Commands::Bench752 { out } => cmd_bench752(&out),
        Commands::Demo { out } => cmd_demo(&out),
        Commands::Formats => { println!("{}", EXPORT_FORMATS.join("\n")); Ok(()) }
        Commands::Gui { file } => cmd_gui(file),
        Commands::Render { file, out, camera, width, height, spp, bounces, seed, exposure, hour, door_open, eye, target, fov, no_denoise, json, env, sun_intensity, sky_intensity, anim, frames, orbit, fps, critic, critic_target } =>
            cmd_render(RenderArgs { file, out, camera, width, height, spp, bounces, seed, exposure, hour, door_open, eye, target, fov, no_denoise, json, env, sun_intensity, sky_intensity, anim, frames, orbit, fps, critic, critic_target }),
        Commands::Bridge { action, file, format, out } => cmd_bridge(&action, &file, format, out),
    };
    if let Err(e) = result {
        eprintln!("error: {}", e);
        std::process::exit(1);
    }
}

#[allow(dead_code)]
fn _unused(_: HashMap<String, String>, _: PathBuf) {}
