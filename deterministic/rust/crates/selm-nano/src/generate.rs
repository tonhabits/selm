use selm_core::math::Rng;
use selm_core::dsl::parse_dsl;
use crate::grammar::{generate_grammar_line, COMMAND_NAMES};
use crate::model::NanoModel;

const NAMES: &[&str] = &["Rumah 2BR", "Cafe Senja", "Kantor Kecil", "Villa Pantai", "Ruko 2 Lantai", "Studio 36", "Kos 4 Kamar", "Galeri Mini", "Wisma Hijau", "Kedai Kopi"];
const ROOM_NAMES: &[&str] = &["living", "kitchen", "bedroom_1", "bedroom_2", "bathroom_1", "terrace", "garage", "studio"];
const ASSETS: &[&str] = &["table", "chair", "sofa", "bed", "cabinet", "tree", "lamp", "car"];
const MATS: &[&str] = &["brick", "concrete", "wood", "glass", "steel", "tile", "plaster", "asphalt", "grass"];
const ROOFS: &[&str] = &["gable", "hip", "flat"];

fn ri(rng: &mut Rng, a: f64, b: f64) -> i64 {
    (((a + rng.next() * (b - a)) / 100.0).round() * 100.0) as i64
}
fn pick<'a>(rng: &mut Rng, arr: &[&'a str]) -> &'a str {
    arr[(rng.next() * arr.len() as f64).floor() as usize % arr.len()]
}
fn pick_num(rng: &mut Rng, arr: &[i64]) -> i64 {
    arr[(rng.next() * arr.len() as f64).floor() as usize % arr.len()]
}
fn hex_color(rng: &mut Rng) -> String {
    format!("{:06x}", (rng.next() * 16777215.0).floor() as u64)
}

pub fn template_line(rng: &mut Rng) -> String {
    let w = pick_num(rng, &[6000, 8000, 10000, 12000]);
    let d = pick_num(rng, &[4000, 6000, 8000]);
    let idx = (rng.next() * 12.0).floor() as usize % 12;
    match idx {
        0 => format!("ROOM name={} x={} y={} w={} h={}", pick(rng, ROOM_NAMES), ri(rng, 0.0, 2000.0), ri(rng, 0.0, 2000.0), ri(rng, 3000.0, 6000.0), ri(rng, 3000.0, 5000.0)),
        1 => format!("WALL x1=0 y1=0 x2={} y2=0 thickness={} height=2800", w, pick_num(rng, &[120, 150, 200])),
        2 => format!("DOOR x={} y=0 width={} height=2100", ri(rng, 500.0, 4000.0), pick_num(rng, &[800, 900, 1000])),
        3 => format!("WINDOW x={} y=0 width={} height=1500 sill=900", ri(rng, 500.0, 4000.0), pick_num(rng, &[1000, 1200, 1500])),
        4 => "AUTOWALL thickness=150 height=2800".to_string(),
        5 => format!("ROOF type={} x=0 y=0 w={} d={} pitch={} overhang=300", pick(rng, ROOFS), w, d, pick_num(rng, &[20, 30, 35])),
        6 => format!("ROAD x1=0 y1=-3000 z1=0 x2={} y2=-3000 z2=0 width={} thickness=150", w, pick_num(rng, &[4000, 6000])),
        7 => format!("COLUMN x={} y={} w=300 d=300 height=2800", pick_num(rng, &[0, w]), pick_num(rng, &[0, d])),
        8 => "STAIR x=500 y=500 width=1000 run=3000 rise=2800 steps=15 direction=y".to_string(),
        9 => format!("ASSET type={} x={} y={} rot=0", pick(rng, ASSETS), ri(rng, 500.0, 3000.0), ri(rng, 500.0, 3000.0)),
        10 => format!("MATERIAL name={} color=#{}", pick(rng, MATS), hex_color(rng)),
        _ => "SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8 tz=7".to_string(),
    }
}

pub fn validate_dsl_line(line: &str) -> Result<String, String> {
    let trimmed = line.trim();
    if trimmed.is_empty() { return Err("empty".to_string()); }
    let (statements, errors) = parse_dsl(trimmed);
    if let Some(e) = errors.first() { return Err(e.clone()); }
    if statements.len() != 1 { return Err("expected one statement".to_string()); }
    let st = &statements[0];
    if !COMMAND_NAMES.contains(&st.cmd.as_str()) { return Err(format!("unknown command {}", st.cmd)); }
    Ok(trimmed.to_string())
}

pub fn sample_from_logits(logits: &[f64], temperature: f64, top_k: usize, rng: &mut Rng) -> usize {
    let n = logits.len();
    let mut idx: Vec<usize> = (0..n).collect();
    if top_k > 0 && top_k < n {
        idx.sort_by(|&a, &b| logits[b].partial_cmp(&logits[a]).unwrap_or(std::cmp::Ordering::Equal));
        idx.truncate(top_k);
    }
    let t = temperature.max(0.05);
    let mut max = f64::NEG_INFINITY;
    for &i in &idx { if logits[i] > max { max = logits[i]; } }
    let probs: Vec<f64> = idx.iter().map(|&i| ((logits[i] - max) / t).exp()).collect();
    let sum: f64 = probs.iter().sum();
    let mut r = rng.next() * sum;
    for (k, &i) in idx.iter().enumerate() {
        r -= probs[k];
        if r <= 0.0 { return i; }
    }
    idx[idx.len() - 1]
}

pub fn generate_text(model: &NanoModel, prompt: &str, length: usize, temperature: f64, top_k: usize, seed: u32, stop_at_newline: bool) -> String {
    let mut rng = Rng::new(seed);
    let context = model.config.context;
    let mut ids = model.encode(prompt);
    let mut out = Vec::new();
    for _ in 0..length {
        let mut ctx = vec![0usize; context];
        let recent = &ids[ids.len().saturating_sub(context)..];
        for (j, &id) in recent.iter().enumerate() { ctx[context - recent.len() + j] = id; }
        let logits = model.forward(&ctx);
        let next = sample_from_logits(&logits, temperature, top_k, &mut rng);
        ids.push(next);
        out.push(next);
        if stop_at_newline && model.vocab.get(next).map(|s| s.as_str()) == Some("\n") { break; }
    }
    model.decode(&out)
}

#[derive(Clone, Debug)]
pub struct GeneratedLine {
    pub text: String,
    pub valid: bool,
    pub source: String,
}

pub struct GenerateDslResult {
    pub text: String,
    pub lines: Vec<GeneratedLine>,
    pub valid_rate: f64,
    pub nano_rate: f64,
}

pub struct GenerateOptions {
    pub prompt: String,
    pub lines: usize,
    pub temperature: f64,
    pub seed: u32,
    pub max_retries: usize,
    pub command: Option<String>,
}

impl Default for GenerateOptions {
    fn default() -> Self {
        GenerateOptions { prompt: String::new(), lines: 6, temperature: 0.8, seed: 1, max_retries: 8, command: None }
    }
}

pub fn generate_dsl(model: &NanoModel, opts: &GenerateOptions) -> GenerateDslResult {
    let mut rng = Rng::new(opts.seed.wrapping_mul(7919).wrapping_add(13));
    let mut out: Vec<GeneratedLine> = Vec::new();
    let forced: Option<String> = if let Some(c) = &opts.command {
        Some(c.clone())
    } else if !opts.prompt.is_empty() {
        let up = opts.prompt.to_uppercase();
        if COMMAND_NAMES.contains(&up.as_str()) { Some(up) } else { None }
    } else { None };
    for i in 0..opts.lines {
        let mut chosen: Option<GeneratedLine> = None;
        for attempt in 0..opts.max_retries {
            let cmd = match &forced {
                Some(c) => c.clone(),
                None => COMMAND_NAMES[(rng.next() * COMMAND_NAMES.len() as f64).floor() as usize % COMMAND_NAMES.len()].to_string(),
            };
            let temp = opts.temperature + attempt as f64 * 0.1;
            let seed = opts.seed.wrapping_add((i as u32).wrapping_mul(101)).wrapping_add((attempt as u32).wrapping_mul(17));
            if let Some(line) = generate_grammar_line(model, Some(&cmd), temp, seed, 160) {
                if validate_dsl_line(&line).is_ok() {
                    chosen = Some(GeneratedLine { text: line, valid: true, source: "nano".to_string() });
                    break;
                }
            }
        }
        if chosen.is_none() {
            chosen = Some(GeneratedLine { text: template_line(&mut rng), valid: true, source: "template-fallback".to_string() });
        }
        out.push(chosen.unwrap());
    }
    let n = out.len();
    let valid_count = out.iter().filter(|l| l.valid).count();
    let nano_count = out.iter().filter(|l| l.source == "nano").count();
    let round3 = |v: f64| (v * 1000.0).round() / 1000.0;
    GenerateDslResult {
        text: format!("{}\n", out.iter().map(|l| l.text.as_str()).collect::<Vec<_>>().join("\n")),
        valid_rate: if n > 0 { round3(valid_count as f64 / n as f64) } else { 0.0 },
        nano_rate: if n > 0 { round3(nano_count as f64 / n as f64) } else { 0.0 },
        lines: out,
    }
}

pub fn generate_program(rng: &mut Rng) -> String {
    let w = pick_num(rng, &[6000, 8000, 9000, 10000, 12000]);
    let d = pick_num(rng, &[4000, 6000, 8000, 10000]);
    let mut lines: Vec<String> = Vec::new();
    lines.push(format!("PROJECT name=\"{}\"", pick(rng, NAMES)));
    lines.push("UNITS mm".to_string());
    let n_rooms = 2 + (rng.next() * 3.0).floor() as i64;
    let left_w = ((w as f64 * 0.55) / 100.0).round() as i64 * 100;
    let mut y: i64 = 0;
    for i in 0..n_rooms {
        let rw = if i == 0 { left_w } else { w - left_w };
        let rh = if i == n_rooms - 1 { d - y } else { ((d as f64 / n_rooms as f64) / 100.0).round() as i64 * 100 };
        lines.push(format!("ROOM name={} x={} y={} w={} h={}", ROOM_NAMES[(i as usize) % ROOM_NAMES.len()], if i == 0 { 0 } else { left_w }, if i == 0 { 0 } else { y }, rw, rh));
        if i == 0 { y = rh; }
    }
    lines.push(format!("DOOR x={} y=0 width={} height=2100", ri(rng, 500.0, (left_w - 1000).max(600) as f64), pick_num(rng, &[800, 900, 1000])));
    lines.push(format!("WINDOW x={} y={} width={} height=1500 sill=900", ri(rng, 500.0, (w - 1500).max(600) as f64), d, pick_num(rng, &[1000, 1200, 1500])));
    lines.push(format!("AUTOWALL thickness={} height={}", pick_num(rng, &[120, 150, 200]), pick_num(rng, &[2800, 3000, 3200])));
    lines.push(format!("ROOF type={} x=0 y=0 w={} d={} pitch={} overhang={}", pick(rng, ROOFS), w, d, pick_num(rng, &[20, 25, 30, 35]), pick_num(rng, &[200, 300, 400])));
    if rng.next() > 0.35 {
        lines.push(format!("ROAD x1=0 y1={} z1=0 x2={} y2={} z2=0 width={} thickness=150", -ri(rng, 2000.0, 4000.0), w, -ri(rng, 2000.0, 4000.0), pick_num(rng, &[4000, 6000, 8000])));
    }
    if rng.next() > 0.5 {
        lines.push(format!("COLUMN x={} y={} w=300 d=300 height=2800", pick_num(rng, &[0, w]), pick_num(rng, &[0, d])));
    }
    if rng.next() > 0.6 {
        lines.push(format!("STAIR x={} y={} width=1000 run=3000 rise=2800 steps=15 direction=y", ri(rng, 300.0, 1500.0), ri(rng, 300.0, 1500.0)));
    }
    if rng.next() > 0.4 {
        lines.push(format!("ASSET type={} x={} y={} rot={}", pick(rng, ASSETS), ri(rng, 500.0, (w - 500) as f64), ri(rng, 500.0, (d - 500) as f64), pick_num(rng, &[0, 90, 180, 270])));
    }
    if rng.next() > 0.5 {
        lines.push(format!("MATERIAL name={} color=#{}", pick(rng, MATS), hex_color(rng)));
    }
    if rng.next() > 0.5 {
        lines.push("SUNLIGHT date=2026-06-21 lat=-6.2 lon=106.8 tz=7".to_string());
    }
    lines.join("\n")
}

pub fn build_corpus(samples: usize, seed: u32) -> String {
    let mut rng = Rng::new(seed);
    let mut parts: Vec<String> = Vec::new();
    for _ in 0..samples { parts.push(generate_program(&mut rng)); }
    format!("{}\n", parts.join("\n"))
}
