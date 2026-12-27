use std::collections::HashSet;
use selm_core::math::Rng;
use crate::model::NanoModel;

#[derive(Clone, Copy)]
pub struct KeySpec {
    pub ty: &'static str,
    pub min: Option<f64>,
    pub max: Option<f64>,
    pub values: &'static [&'static str],
}

const fn num(min: f64, max: f64) -> KeySpec { KeySpec { ty: "number", min: Some(min), max: Some(max), values: &[] } }
const fn str_() -> KeySpec { KeySpec { ty: "string", min: None, max: None, values: &[] } }
const fn color() -> KeySpec { KeySpec { ty: "color", min: None, max: None, values: &[] } }
const fn date() -> KeySpec { KeySpec { ty: "date", min: None, max: None, values: &[] } }
const fn points() -> KeySpec { KeySpec { ty: "points", min: None, max: None, values: &[] } }
const fn openings() -> KeySpec { KeySpec { ty: "openings", min: None, max: None, values: &[] } }
const fn boolean() -> KeySpec { KeySpec { ty: "boolean", min: None, max: None, values: &[] } }
const fn enum_(values: &'static [&'static str]) -> KeySpec { KeySpec { ty: "enum", min: None, max: None, values } }

pub struct CommandSpec {
    pub name: &'static str,
    pub required: Vec<&'static str>,
    pub keys: Vec<(&'static str, KeySpec)>,
}

const MATS: &[&str] = &["brick", "concrete", "wood", "tile", "plaster"];
const WALL_MATS: &[&str] = &["brick", "concrete", "wood", "plaster", "steel"];
const STRUCT_MATS: &[&str] = &["concrete", "steel", "wood"];
const STAIR_MATS: &[&str] = &["concrete", "wood", "steel"];
const ROOF_TYPES: &[&str] = &["gable", "hip", "flat"];
const ROOF_MATS: &[&str] = &["tile", "concrete", "steel", "wood"];
const ROAD_MATS: &[&str] = &["asphalt", "concrete"];
const ASSET_TYPES: &[&str] = &["table", "chair", "sofa", "bed", "cabinet", "tree", "lamp", "car"];
const ASSET_MATS: &[&str] = &["wood", "fabric", "steel", "grass"];
const UNITS: &[&str] = &["mm", "cm", "m"];
const DIRS: &[&str] = &["x", "y"];

pub const COMMAND_NAMES: &[&str] = &[
    "PROJECT", "UNITS", "MATERIAL", "ROOM", "WALL", "DOOR", "WINDOW", "AUTOWALL", "COLUMN", "BEAM",
    "STAIR", "ROOF", "ROAD", "ASSET", "LABEL", "POLYLINE", "SUNLIGHT", "CLEANUP",
];

pub fn command_spec(name: &str) -> Option<CommandSpec> {
    let spec = match name {
        "PROJECT" => CommandSpec { name: "PROJECT", required: vec!["name"], keys: vec![("name", str_())] },
        "UNITS" => CommandSpec { name: "UNITS", required: vec!["units"], keys: vec![("units", enum_(UNITS))] },
        "MATERIAL" => CommandSpec { name: "MATERIAL", required: vec!["name"], keys: vec![("name", str_()), ("color", color()), ("roughness", num(0.0, 1.0)), ("opacity", num(0.0, 1.0))] },
        "ROOM" => CommandSpec { name: "ROOM", required: vec!["name", "x", "y", "w", "h"], keys: vec![("name", str_()), ("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("w", num(500.0, 100000.0)), ("h", num(500.0, 100000.0)), ("material", enum_(MATS)), ("floorThickness", num(50.0, 1000.0))] },
        "WALL" => CommandSpec { name: "WALL", required: vec!["x1", "y1", "x2", "y2"], keys: vec![("x1", num(-100000.0, 100000.0)), ("y1", num(-100000.0, 100000.0)), ("x2", num(-100000.0, 100000.0)), ("y2", num(-100000.0, 100000.0)), ("thickness", num(50.0, 1000.0)), ("height", num(500.0, 20000.0)), ("base", num(-10000.0, 100000.0)), ("material", enum_(WALL_MATS)), ("layer", str_()), ("openings", openings())] },
        "DOOR" => CommandSpec { name: "DOOR", required: vec!["x", "y"], keys: vec![("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("width", num(300.0, 5000.0)), ("height", num(500.0, 5000.0)), ("angle", num(-360.0, 360.0)), ("label", str_())] },
        "WINDOW" => CommandSpec { name: "WINDOW", required: vec!["x", "y"], keys: vec![("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("width", num(300.0, 5000.0)), ("height", num(300.0, 5000.0)), ("sill", num(0.0, 5000.0)), ("angle", num(-360.0, 360.0)), ("label", str_())] },
        "AUTOWALL" => CommandSpec { name: "AUTOWALL", required: vec![], keys: vec![("thickness", num(50.0, 1000.0)), ("height", num(500.0, 20000.0))] },
        "COLUMN" => CommandSpec { name: "COLUMN", required: vec!["x", "y"], keys: vec![("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("w", num(50.0, 5000.0)), ("d", num(50.0, 5000.0)), ("height", num(500.0, 20000.0)), ("z", num(-10000.0, 100000.0)), ("material", enum_(STRUCT_MATS))] },
        "BEAM" => CommandSpec { name: "BEAM", required: vec!["x1", "y1", "x2", "y2"], keys: vec![("x1", num(-100000.0, 100000.0)), ("y1", num(-100000.0, 100000.0)), ("x2", num(-100000.0, 100000.0)), ("y2", num(-100000.0, 100000.0)), ("width", num(50.0, 2000.0)), ("depth", num(50.0, 2000.0)), ("z", num(-10000.0, 100000.0)), ("material", enum_(STRUCT_MATS))] },
        "STAIR" => CommandSpec { name: "STAIR", required: vec!["x", "y"], keys: vec![("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("width", num(300.0, 5000.0)), ("run", num(500.0, 20000.0)), ("rise", num(500.0, 20000.0)), ("steps", num(3.0, 60.0)), ("direction", enum_(DIRS)), ("material", enum_(STAIR_MATS))] },
        "ROOF" => CommandSpec { name: "ROOF", required: vec!["x", "y", "w", "d"], keys: vec![("type", enum_(ROOF_TYPES)), ("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("w", num(500.0, 100000.0)), ("d", num(500.0, 100000.0)), ("pitch", num(0.0, 75.0)), ("overhang", num(0.0, 3000.0)), ("baseZ", num(0.0, 100000.0)), ("material", enum_(ROOF_MATS))] },
        "ROAD" => CommandSpec { name: "ROAD", required: vec!["x1", "y1", "x2", "y2"], keys: vec![("x1", num(-100000.0, 100000.0)), ("y1", num(-100000.0, 100000.0)), ("x2", num(-100000.0, 100000.0)), ("y2", num(-100000.0, 100000.0)), ("z1", num(-10000.0, 100000.0)), ("z2", num(-10000.0, 100000.0)), ("width", num(500.0, 50000.0)), ("thickness", num(50.0, 2000.0)), ("curb", num(0.0, 1000.0)), ("curbHeight", num(0.0, 1000.0)), ("markings", boolean()), ("material", enum_(ROAD_MATS))] },
        "ASSET" => CommandSpec { name: "ASSET", required: vec!["type", "x", "y"], keys: vec![("type", enum_(ASSET_TYPES)), ("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("z", num(-10000.0, 100000.0)), ("rot", num(-360.0, 360.0)), ("scale", num(0.1, 100.0)), ("material", enum_(ASSET_MATS))] },
        "LABEL" => CommandSpec { name: "LABEL", required: vec!["text", "x", "y"], keys: vec![("text", str_()), ("x", num(-100000.0, 100000.0)), ("y", num(-100000.0, 100000.0)), ("z", num(-10000.0, 100000.0))] },
        "POLYLINE" => CommandSpec { name: "POLYLINE", required: vec!["points"], keys: vec![("points", points()), ("closed", boolean()), ("layer", str_())] },
        "SUNLIGHT" => CommandSpec { name: "SUNLIGHT", required: vec![], keys: vec![("date", date()), ("lat", num(-90.0, 90.0)), ("lon", num(-180.0, 180.0)), ("tz", num(-12.0, 14.0)), ("step", num(1.0, 100000.0)), ("start", num(0.0, 24.0)), ("end", num(0.0, 24.0)), ("interval", num(1.0, 100000.0))] },
        "CLEANUP" => CommandSpec { name: "CLEANUP", required: vec![], keys: vec![] },
        _ => return None,
    };
    Some(spec)
}

fn max_value_len(ty: &str) -> usize {
    match ty { "number" => 8, "string" => 16, "color" => 7, "date" => 10, "points" => 48, "openings" => 48, _ => 16 }
}

fn is_digits(s: &str) -> bool { !s.is_empty() && s.chars().all(|c| c.is_ascii_digit()) }

fn value_valid(ty: &str, value: &str, spec: &KeySpec) -> bool {
    if value.is_empty() { return false; }
    match ty {
        "number" => {
            let ok = value.parse::<f64>().is_ok() && !value.contains(' ') && (value.starts_with('-') || value.chars().all(|c| c.is_ascii_digit() || c == '.'));
            if !ok { return false; }
            if value.matches('.').count() > 1 { return false; }
            if value.starts_with('.') || value.ends_with('.') || value == "-" { return false; }
            let n: f64 = value.parse().unwrap_or(f64::NAN);
            if !n.is_finite() { return false; }
            if let Some(min) = spec.min { if n < min { return false; } }
            if let Some(max) = spec.max { if n > max { return false; } }
            true
        }
        "string" => value.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-'),
        "color" => value.len() == 7 && value.starts_with('#') && value[1..].chars().all(|c| c.is_ascii_hexdigit()),
        "date" => value.len() == 10 && value.chars().enumerate().all(|(i, c)| if i == 4 || i == 7 { c == '-' } else { c.is_ascii_digit() }),
        "points" => value.split(';').all(|p| {
            let parts: Vec<&str> = p.split(',').collect();
            parts.len() == 2 && parts.iter().all(|v| !v.is_empty() && v.parse::<f64>().is_ok())
        }),
        "openings" => value.split(';').all(|p| {
            let parts: Vec<&str> = p.split(':').collect();
            (parts.len() == 2 || parts.len() == 4) && parts.iter().all(|v| is_digits(v))
        }),
        "boolean" => value == "true" || value == "false",
        "enum" => true,
        _ => false,
    }
}

fn value_prefix_allowed(ty: &str, prefix: &str, spec: &KeySpec) -> HashSet<char> {
    let mut allowed = HashSet::new();
    match ty {
        "enum" => {
            for v in spec.values {
                if let Some(rest) = v.strip_prefix(prefix) {
                    if let Some(c) = rest.chars().next() { allowed.insert(c); }
                }
            }
        }
        "boolean" => {
            for v in ["true", "false"] {
                if let Some(rest) = v.strip_prefix(prefix) {
                    if let Some(c) = rest.chars().next() { allowed.insert(c); }
                }
            }
        }
        "color" => {
            if prefix.is_empty() { allowed.insert('#'); }
            else if prefix.starts_with('#') && prefix.len() < 7 {
                for c in "0123456789abcdefABCDEF".chars() { allowed.insert(c); }
            }
        }
        "number" => {
            if prefix.is_empty() {
                for c in "0123456789-".chars() { allowed.insert(c); }
                return allowed;
            }
            if prefix == "-" {
                for c in "0123456789".chars() { allowed.insert(c); }
                return allowed;
            }
            let n: f64 = prefix.parse().unwrap_or(f64::NAN);
            if let Some(max) = spec.max {
                if n.is_finite() && n > max { return allowed; }
            }
            for d in "0123456789".chars() {
                if let Some(max) = spec.max {
                    let next: f64 = format!("{}{}", prefix, d).parse().unwrap_or(f64::NAN);
                    if next.is_finite() && next > max { continue; }
                }
                allowed.insert(d);
            }
            let at_max = spec.max.map(|max| n.is_finite() && n >= max).unwrap_or(false);
            if !prefix.contains('.') && !at_max { allowed.insert('.'); }
        }
        "date" => {
            if prefix.len() == 4 || prefix.len() == 7 { allowed.insert('-'); }
            else if prefix.len() < 10 { for c in "0123456789".chars() { allowed.insert(c); } }
        }
        _ => {
            let charset = match ty {
                "string" => "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-",
                "points" => "0123456789.,;-",
                "openings" => "0123456789:;.-",
                _ => "",
            };
            for c in charset.chars() { allowed.insert(c); }
        }
    }
    allowed
}

#[derive(Clone, Debug, Default)]
pub struct LineState {
    pub cmd: Option<String>,
    pub tokens: Vec<(String, String)>,
    pub current_key: Option<String>,
    pub current_value: String,
    pub at_key_start: bool,
}

pub fn parse_line_state(line: &str) -> LineState {
    let mut state = LineState::default();
    if line.is_empty() { return state; }
    let Some(first_space) = line.find(' ') else {
        state.cmd = Some(line.to_string());
        return state;
    };
    state.cmd = Some(line[..first_space].to_string());
    let rest = &line[first_space + 1..];
    state.at_key_start = line.ends_with(' ');
    for part in rest.split(' ') {
        if part.is_empty() { continue; }
        if let Some(eq) = part.find('=') {
            let key = part[..eq].to_string();
            let value = part[eq + 1..].to_string();
            state.current_key = Some(key.clone());
            state.current_value = value.clone();
            state.tokens.push((key, value));
        } else {
            state.current_key = Some(part.to_string());
            state.current_value.clear();
        }
    }
    state
}

pub fn allowed_next(line: &str, command: Option<&str>) -> HashSet<char> {
    let mut allowed = HashSet::new();
    if line.is_empty() {
        if let Some(c) = command { if let Some(ch) = c.chars().next() { allowed.insert(ch); } return allowed; }
        for c in COMMAND_NAMES { if let Some(ch) = c.chars().next() { allowed.insert(ch); } }
        return allowed;
    }
    let Some(first_space) = line.find(' ') else {
        let prefix = line;
        let candidates: Vec<&str> = match command { Some(c) => vec![c], None => COMMAND_NAMES.to_vec() };
        let matches: Vec<&str> = candidates.into_iter().filter(|c| c.starts_with(prefix)).collect();
        if matches.is_empty() { return allowed; }
        for c in matches {
            if c.len() == prefix.len() { allowed.insert(' '); }
            else if let Some(ch) = c[prefix.len()..].chars().next() { allowed.insert(ch); }
        }
        return allowed;
    };
    let cmd = &line[..first_space];
    let Some(spec) = command_spec(cmd) else { return allowed; };
    let rest = &line[first_space + 1..];
    let state = parse_line_state(line);
    let used_keys: HashSet<String> = state.tokens.iter().map(|(k, _)| k.clone()).collect();
    if let Some(ck) = &state.current_key {
        if state.current_value.is_empty() && !rest.ends_with('=') {
            let prefix = ck.as_str();
            let keys: Vec<&str> = spec.keys.iter().map(|(k, _)| *k).filter(|k| !used_keys.contains(*k) || *k == prefix).collect();
            for k in keys {
                if !k.starts_with(prefix) { continue; }
                if k.len() == prefix.len() { allowed.insert('='); }
                else if let Some(ch) = k[prefix.len()..].chars().next() { allowed.insert(ch); }
            }
            return allowed;
        }
    }
    if rest.ends_with('=') {
        if let Some(ck) = &state.current_key {
            if let Some((_, kspec)) = spec.keys.iter().find(|(k, _)| k == ck) {
                for c in value_prefix_allowed(kspec.ty, "", kspec) { allowed.insert(c); }
            }
        }
        return allowed;
    }
    if state.at_key_start {
        let required_done = spec.required.iter().all(|r| used_keys.contains(*r));
        if required_done { allowed.insert('\n'); }
        for (k, _) in &spec.keys {
            if !used_keys.contains(*k) { if let Some(ch) = k.chars().next() { allowed.insert(ch); } }
        }
        return allowed;
    }
    if let Some(ck) = &state.current_key {
        if !state.current_value.is_empty() {
            if let Some((_, kspec)) = spec.keys.iter().find(|(k, _)| k == ck) {
                let prefix = state.current_value.as_str();
                let valid = value_valid(kspec.ty, prefix, kspec) && (kspec.ty != "enum" || kspec.values.contains(&prefix));
                if valid {
                    allowed.insert(' ');
                    let required_done = spec.required.iter().all(|r| used_keys.contains(*r));
                    if required_done { allowed.insert('\n'); }
                }
                if prefix.len() < max_value_len(kspec.ty) {
                    if kspec.ty == "number" && (prefix == "0" || prefix == "-0") {
                        allowed.insert('.');
                    } else {
                        for c in value_prefix_allowed(kspec.ty, prefix, kspec) { allowed.insert(c); }
                    }
                }
            }
        }
    }
    allowed
}

pub fn is_complete_line(line: &str) -> bool {
    if line.is_empty() || line.contains('\n') { return false; }
    let st = parse_line_state(line);
    let Some(cmd) = &st.cmd else { return false; };
    let Some(spec) = command_spec(cmd) else { return false; };
    if line.ends_with(' ') || line.ends_with('=') { return false; }
    let keys: std::collections::HashMap<String, String> = st.tokens.iter().cloned().collect();
    for r in &spec.required { if !keys.contains_key(*r) { return false; } }
    for (k, v) in &keys {
        let Some((_, ks)) = spec.keys.iter().find(|(name, _)| name == k) else { return false; };
        if !value_valid(ks.ty, v, ks) { return false; }
        if ks.ty == "enum" && !ks.values.contains(&v.as_str()) { return false; }
    }
    true
}

pub fn sample_masked(logits: &[f64], model: &NanoModel, allowed: &HashSet<char>, temperature: f64, rng: &mut Rng) -> Option<String> {
    let t = temperature.max(0.05);
    let mut masked = vec![f64::NEG_INFINITY; logits.len()];
    let mut max = f64::NEG_INFINITY;
    for i in 0..logits.len() {
        let ch = model.vocab.get(i).map(|s| s.as_str()).unwrap_or("");
        if ch.chars().count() == 1 && allowed.contains(&ch.chars().next().unwrap()) {
            masked[i] = logits[i];
            if masked[i] > max { max = masked[i]; }
        }
    }
    if !max.is_finite() { return None; }
    let mut probs = vec![0.0; logits.len()];
    let mut sum = 0.0;
    for i in 0..logits.len() {
        if masked[i] > f64::NEG_INFINITY {
            probs[i] = ((masked[i] - max) / t).exp();
            sum += probs[i];
        }
    }
    if sum <= 0.0 { return None; }
    let mut r = rng.next() * sum;
    for i in 0..logits.len() {
        if probs[i] <= 0.0 { continue; }
        r -= probs[i];
        if r <= 0.0 { return model.vocab.get(i).cloned(); }
    }
    None
}

pub fn generate_grammar_line(model: &NanoModel, command: Option<&str>, temperature: f64, seed: u32, max_len: usize) -> Option<String> {
    let mut rng = Rng::new(seed);
    let context = model.config.context;
    let mut line = match command { Some(c) => format!("{} ", c), None => String::new() };
    if let Some(c) = command { if command_spec(c).is_none() { return None; } }
    for step in 0..max_len {
        let allowed = allowed_next(&line, command);
        if allowed.is_empty() { break; }
        let ids = model.encode(&line);
        let mut ctx = vec![0usize; context];
        let recent = &ids[ids.len().saturating_sub(context)..];
        for (j, &id) in recent.iter().enumerate() { ctx[context - recent.len() + j] = id; }
        let logits = model.forward(&ctx);
        let Some(ch) = sample_masked(&logits, model, &allowed, temperature, &mut rng) else { break; };
        if ch == "\n" {
            if is_complete_line(&line) { return Some(line); }
            break;
        }
        line.push_str(&ch);
        if is_complete_line(&line) && (step > 25 || line.len() > 50) && rng.next() < 0.45 {
            return Some(line);
        }
    }
    if is_complete_line(&line) { Some(line) } else { None }
}
