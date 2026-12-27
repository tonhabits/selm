use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::collections::BTreeMap;
use crate::design::*;
use crate::math::round;
use crate::solids::*;

pub const PHASES: [(&str, &str, &str, f64, f64); 4] = [
    ("sitework", "Sitework", "#8b9bb0", 0.0, 0.2),
    ("structure", "Structure", "#d29922", 0.15, 0.55),
    ("envelope", "Envelope", "#4cc2ff", 0.5, 0.8),
    ("fitout", "Fit-out", "#3fb950", 0.75, 1.0),
];

pub fn default_rates() -> BTreeMap<String, f64> {
    let mut m = BTreeMap::new();
    for (k, v) in [
        ("brick", 1_200_000.0), ("concrete", 1_500_000.0), ("wood", 6_000_000.0), ("glass", 3_000_000.0),
        ("steel", 30_000_000.0), ("tile", 2_500_000.0), ("asphalt", 1_200_000.0), ("plaster", 800_000.0),
        ("fabric", 2_000_000.0), ("grass", 150_000.0), ("water", 100_000.0), ("default", 1_000_000.0),
    ] { m.insert(k.to_string(), v); }
    m
}

pub fn phase_for_element(el: &Element) -> String {
    if let Some(p) = el.params.get("phase").and_then(|v| v.as_str()) {
        if PHASES.iter().any(|(id, _, _, _, _)| *id == p) { return p.to_string(); }
    }
    match el.kind.as_str() {
        "floor" | "road" => "sitework",
        "column" | "beam" | "wall" | "stair" => "structure",
        "roof" | "door" | "window" => "envelope",
        _ => "fitout",
    }.to_string()
}

pub fn element_volume_m3(el: &Element) -> f64 {
    el.solids.iter().map(solid_volume).sum::<f64>() / 1e9
}

pub fn element_cost(el: &Element, rates: &BTreeMap<String, f64>) -> i64 {
    if ["label", "sunlight", "polyline"].contains(&el.kind.as_str()) { return 0; }
    let vol = element_volume_m3(el);
    let rate = el.material.as_ref().and_then(|m| rates.get(m)).copied().unwrap_or_else(|| *rates.get("default").unwrap_or(&1_000_000.0));
    (vol * rate).round() as i64
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct ScheduleElement {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub name: String,
    pub material: Option<String>,
    pub phase: String,
    #[serde(rename = "startDay")]
    pub start_day: i64,
    #[serde(rename = "endDay")]
    pub end_day: i64,
    #[serde(rename = "volumeM3")]
    pub volume_m3: f64,
    pub cost: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Schedule {
    #[serde(rename = "startDate")]
    pub start_date: String,
    #[serde(rename = "durationDays")]
    pub duration_days: i64,
    #[serde(rename = "endDate")]
    pub end_date: String,
    pub phases: Vec<Value>,
    pub elements: Vec<ScheduleElement>,
    #[serde(rename = "totalCost")]
    pub total_cost: i64,
    #[serde(rename = "costByPhase")]
    pub cost_by_phase: BTreeMap<String, i64>,
    #[serde(rename = "costByMaterial")]
    pub cost_by_material: BTreeMap<String, i64>,
    #[serde(rename = "costByType")]
    pub cost_by_type: BTreeMap<String, i64>,
    pub rates: BTreeMap<String, f64>,
}

pub fn add_days(date_str: &str, days: i64) -> String {
    // Civil date arithmetic (Howard Hinnant algorithm), date_str = YYYY-MM-DD
    let parts: Vec<i64> = date_str.split('-').filter_map(|p| p.parse().ok()).collect();
    if parts.len() != 3 { return date_str.to_string(); }
    let (mut y, mut m, mut d) = (parts[0], parts[1], parts[2]);
    let mut days = days;
    y += if m <= 2 { -1 } else { 0 };
    let era = if y >= 0 { y } else { y - 399 } / 400;
    let yoe = y - era * 400;
    let doy = (153 * (m + if m > 2 { -3 } else { 9 }) + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    let mut z = era * 146097 + doe - 719468 + days;
    let era2 = if z >= 0 { z } else { z - 146096 } / 146097;
    let doe2 = z - era2 * 146097;
    let yoe2 = (doe2 - doe2 / 1460 + doe2 / 36524 - doe2 / 146096) / 365;
    y = yoe2 + era2 * 400;
    let doy2 = doe2 - (365 * yoe2 + yoe2 / 4 - yoe2 / 100);
    let mp = (5 * doy2 + 2) / 153;
    d = doy2 - (153 * mp + 2) / 5 + 1;
    m = mp + if mp < 10 { 3 } else { -9 };
    y += if m <= 2 { 1 } else { 0 };
    let _ = &mut days;
    let _ = &mut z;
    format!("{:04}-{:02}-{:02}", y, m, d)
}

pub fn build_schedule(design: &Design, start_date: &str, duration_days: i64, rates: &BTreeMap<String, f64>) -> Schedule {
    let mut merged = default_rates();
    for (k, v) in rates { merged.insert(k.clone(), *v); }
    let mut by_phase: BTreeMap<String, Vec<&Element>> = BTreeMap::new();
    for (id, _, _, _, _) in PHASES { by_phase.insert(id.to_string(), Vec::new()); }
    for el in &design.elements {
        if el.kind == "sunlight" { continue; }
        let phase = phase_for_element(el);
        by_phase.entry(phase).or_default().push(el);
    }
    let mut elements = Vec::new();
    for (pid, _, _, pstart, pend) in PHASES {
        let list = by_phase.get(pid).cloned().unwrap_or_default();
        let span = pend - pstart;
        let n = list.len().max(1) as f64;
        for (i, el) in list.iter().enumerate() {
            let start_frac = pstart + (i as f64 / n) * span * 0.7;
            let end_frac = pend.min(start_frac + (span * 0.3).max(0.04));
            let start_day = (start_frac * duration_days as f64).round() as i64;
            let end_day = ((end_frac * duration_days as f64).round() as i64).max(start_day + 1);
            let vol = element_volume_m3(el);
            let cost = element_cost(el, &merged);
            elements.push(ScheduleElement {
                id: el.id.clone(), kind: el.kind.clone(), name: el.name.clone(), material: el.material.clone(),
                phase: pid.to_string(), start_day, end_day, volume_m3: round(vol, 4), cost,
            });
        }
    }
    let total_cost: i64 = elements.iter().map(|e| e.cost).sum();
    let mut cost_by_phase = BTreeMap::new();
    let mut cost_by_material = BTreeMap::new();
    let mut cost_by_type = BTreeMap::new();
    for e in &elements {
        *cost_by_phase.entry(e.phase.clone()).or_insert(0) += e.cost;
        *cost_by_material.entry(e.material.clone().unwrap_or_else(|| "none".into())).or_insert(0) += e.cost;
        *cost_by_type.entry(e.kind.clone()).or_insert(0) += e.cost;
    }
    let phases = PHASES.iter().map(|(id, name, color, start, end)| json!({
        "id": id, "name": name, "color": color, "start": start, "end": end
    })).collect();
    Schedule {
        start_date: start_date.to_string(),
        duration_days,
        end_date: add_days(start_date, duration_days),
        phases,
        elements,
        total_cost,
        cost_by_phase,
        cost_by_material,
        cost_by_type,
        rates: merged,
    }
}

pub fn format_idr(n: f64) -> String {
    let v = n;
    if v.abs() >= 1e9 { format!("Rp {:.2} M", v / 1e9) }
    else if v.abs() >= 1e6 { format!("Rp {:.1} jt", v / 1e6) }
    else if v.abs() >= 1e3 { format!("Rp {:.0} rb", v / 1e3) }
    else { format!("Rp {:.0}", v) }
}
