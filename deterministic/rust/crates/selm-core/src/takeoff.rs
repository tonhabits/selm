use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
use crate::design::*;
use crate::math::*;
use crate::schedule::*;
use crate::solids::*;

fn tri_area(a: V3, b: V3, c: V3) -> f64 {
    let u = sub3(b, a);
    let v = sub3(c, a);
    len3(cross3(u, v)) / 2.0
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct TakeoffRow {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub name: String,
    pub layer: String,
    pub material: Option<String>,
    pub phase: String,
    pub count: u32,
    #[serde(rename = "volumeM3")]
    pub volume_m3: f64,
    #[serde(rename = "surfaceM2")]
    pub surface_m2: f64,
    #[serde(rename = "floorAreaM2")]
    pub floor_area_m2: f64,
    #[serde(rename = "wallAreaM2")]
    pub wall_area_m2: f64,
    #[serde(rename = "roofAreaM2")]
    pub roof_area_m2: f64,
    #[serde(rename = "roadAreaM2")]
    pub road_area_m2: f64,
    pub openings: u32,
    #[serde(rename = "openingAreaM2")]
    pub opening_area_m2: f64,
    #[serde(rename = "concreteM3")]
    pub concrete_m3: f64,
    pub bricks: u64,
    #[serde(rename = "formworkM2")]
    pub formwork_m2: f64,
    #[serde(rename = "rebarKg")]
    pub rebar_kg: f64,
    #[serde(rename = "paintM2")]
    pub paint_m2: f64,
    #[serde(rename = "costIDR")]
    pub cost_idr: i64,
}

pub fn element_takeoff(el: &Element, rates: &BTreeMap<String, f64>) -> TakeoffRow {
    let p = &el.params;
    let mut volume_mm3 = 0.0;
    let mut surface_mm2 = 0.0;
    for s in &el.solids {
        volume_mm3 += solid_volume(s);
        for t in solid_to_triangles(s) { surface_mm2 += tri_area(t[0], t[1], t[2]); }
    }
    let volume_m3 = volume_mm3 / 1e9;
    let surface_m2 = surface_mm2 / 1e6;
    let mut floor_area_m2 = 0.0;
    let mut wall_area_m2 = 0.0;
    let mut roof_area_m2 = 0.0;
    let mut road_area_m2 = 0.0;
    let mut openings = 0u32;
    let mut opening_area_m2 = 0.0;
    if el.kind == "floor" {
        if let Some(poly) = p.get("polygon").and_then(|v| v.as_array()) {
            let pts: Vec<V2> = poly.iter().filter_map(|q| {
                let a = q.as_array()?;
                Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
            }).collect();
            floor_area_m2 = polygon_area(&pts) / 1e6;
        }
    }
    if el.kind == "wall" {
        let l = param_f64(p, "length", 0.0);
        let h = param_f64(p, "height", 0.0);
        let mut oa = 0.0;
        if let Some(ops) = p.get("openings").and_then(|v| v.as_array()) {
            for o in ops {
                oa += param_f64(o, "width", 0.0) * param_f64(o, "height", 0.0);
                openings += 1;
            }
        }
        opening_area_m2 = oa / 1e6;
        wall_area_m2 = ((2.0 * l * h - 2.0 * oa) / 1e6).max(0.0);
    }
    if el.kind == "roof" {
        let w = param_f64(p, "w", 0.0);
        let d = param_f64(p, "d", 0.0);
        let overhang = param_f64(p, "overhang", 0.0);
        let plan = (w + 2.0 * overhang) * (d + 2.0 * overhang);
        let kind = param_str(p, "type", "gable");
        let pitch = param_f64(p, "pitch", 0.0);
        let slope = if kind == "flat" { 1.0 } else { 1.0 / deg2rad(pitch).cos().max(0.2) };
        roof_area_m2 = (plan * slope) / 1e6;
    }
    if el.kind == "road" {
        let mut len = 0.0;
        if let Some(cl) = p.get("centerline").and_then(|v| v.as_array()) {
            for i in 0..cl.len().saturating_sub(1) {
                let a = &cl[i]; let b = &cl[i + 1];
                len += (param_f64(b, "x", 0.0) - param_f64(a, "x", 0.0)).hypot(param_f64(b, "y", 0.0) - param_f64(a, "y", 0.0));
            }
        }
        road_area_m2 = (len * param_f64(p, "width", 0.0)) / 1e6;
    }
    let is_concrete = el.material.as_deref() == Some("concrete") || ["column", "beam", "stair"].contains(&el.kind.as_str());
    let concrete_m3 = if is_concrete { volume_m3 } else { 0.0 };
    let bricks = if el.kind == "wall" && el.material.as_deref() == Some("brick") { (wall_area_m2 / 0.0231).ceil() as u64 } else { 0 };
    let formwork_m2 = if concrete_m3 > 0.0 { surface_m2 * 0.82 } else { 0.0 };
    let rebar_kg = concrete_m3 * 100.0;
    let paint_m2 = wall_area_m2 + floor_area_m2;
    TakeoffRow {
        id: el.id.clone(), kind: el.kind.clone(), name: el.name.clone(), layer: el.layer.clone(),
        material: el.material.clone(), phase: phase_for_element(el), count: 1,
        volume_m3: to_fixed(volume_m3, 4), surface_m2: to_fixed(surface_m2, 3),
        floor_area_m2: to_fixed(floor_area_m2, 3), wall_area_m2: to_fixed(wall_area_m2, 3),
        roof_area_m2: to_fixed(roof_area_m2, 3), road_area_m2: to_fixed(road_area_m2, 3),
        openings, opening_area_m2: to_fixed(opening_area_m2, 3),
        concrete_m3: to_fixed(concrete_m3, 4), bricks,
        formwork_m2: to_fixed(formwork_m2, 3), rebar_kg: to_fixed(rebar_kg, 2),
        paint_m2: to_fixed(paint_m2, 3),
        cost_idr: element_cost(el, rates),
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct TakeoffTotals {
    pub elements: u32,
    #[serde(rename = "volumeM3")]
    pub volume_m3: f64,
    #[serde(rename = "surfaceM2")]
    pub surface_m2: f64,
    #[serde(rename = "floorAreaM2")]
    pub floor_area_m2: f64,
    #[serde(rename = "wallAreaM2")]
    pub wall_area_m2: f64,
    #[serde(rename = "roofAreaM2")]
    pub roof_area_m2: f64,
    #[serde(rename = "roadAreaM2")]
    pub road_area_m2: f64,
    pub openings: u32,
    #[serde(rename = "openingAreaM2")]
    pub opening_area_m2: f64,
    #[serde(rename = "concreteM3")]
    pub concrete_m3: f64,
    pub bricks: u64,
    #[serde(rename = "formworkM2")]
    pub formwork_m2: f64,
    #[serde(rename = "rebarKg")]
    pub rebar_kg: f64,
    #[serde(rename = "paintM2")]
    pub paint_m2: f64,
    #[serde(rename = "costIDR")]
    pub cost_idr: i64,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Bucket { pub count: u32, #[serde(rename = "volumeM3")] pub volume_m3: f64, #[serde(rename = "areaM2")] pub area_m2: f64, #[serde(rename = "costIDR")] pub cost_idr: i64 }

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Takeoff {
    pub rows: Vec<TakeoffRow>,
    pub totals: TakeoffTotals,
    #[serde(rename = "byType")]
    pub by_type: BTreeMap<String, Bucket>,
    #[serde(rename = "byMaterial")]
    pub by_material: BTreeMap<String, Bucket>,
    #[serde(rename = "byPhase")]
    pub by_phase: BTreeMap<String, Bucket>,
}

pub fn compute_takeoff(design: &Design) -> Takeoff {
    let rates = default_rates();
    let mut rows = Vec::new();
    for el in &design.elements {
        if el.kind == "sunlight" { continue; }
        rows.push(element_takeoff(el, &rates));
    }
    let mut totals = TakeoffTotals {
        elements: rows.len() as u32, volume_m3: 0.0, surface_m2: 0.0, floor_area_m2: 0.0, wall_area_m2: 0.0,
        roof_area_m2: 0.0, road_area_m2: 0.0, openings: 0, opening_area_m2: 0.0, concrete_m3: 0.0,
        bricks: 0, formwork_m2: 0.0, rebar_kg: 0.0, paint_m2: 0.0, cost_idr: 0,
    };
    let mut by_type: BTreeMap<String, Bucket> = BTreeMap::new();
    let mut by_material: BTreeMap<String, Bucket> = BTreeMap::new();
    let mut by_phase: BTreeMap<String, Bucket> = BTreeMap::new();
    for r in &rows {
        totals.volume_m3 += r.volume_m3; totals.surface_m2 += r.surface_m2; totals.floor_area_m2 += r.floor_area_m2;
        totals.wall_area_m2 += r.wall_area_m2; totals.roof_area_m2 += r.roof_area_m2; totals.road_area_m2 += r.road_area_m2;
        totals.openings += r.openings; totals.opening_area_m2 += r.opening_area_m2; totals.concrete_m3 += r.concrete_m3;
        totals.bricks += r.bricks; totals.formwork_m2 += r.formwork_m2; totals.rebar_kg += r.rebar_kg;
        totals.paint_m2 += r.paint_m2; totals.cost_idr += r.cost_idr;
        let add = |bucket: &mut BTreeMap<String, Bucket>, key: &str| {
            let b = bucket.entry(key.to_string()).or_insert(Bucket { count: 0, volume_m3: 0.0, area_m2: 0.0, cost_idr: 0 });
            b.count += 1;
            b.volume_m3 += r.volume_m3;
            b.area_m2 += r.floor_area_m2 + r.wall_area_m2 + r.roof_area_m2 + r.road_area_m2;
            b.cost_idr += r.cost_idr;
        };
        add(&mut by_type, &r.kind);
        add(&mut by_material, r.material.as_deref().unwrap_or("none"));
        add(&mut by_phase, &r.phase);
    }
    totals.volume_m3 = to_fixed(totals.volume_m3, 3);
    totals.surface_m2 = to_fixed(totals.surface_m2, 3);
    totals.floor_area_m2 = to_fixed(totals.floor_area_m2, 3);
    totals.wall_area_m2 = to_fixed(totals.wall_area_m2, 3);
    totals.roof_area_m2 = to_fixed(totals.roof_area_m2, 3);
    totals.road_area_m2 = to_fixed(totals.road_area_m2, 3);
    totals.opening_area_m2 = to_fixed(totals.opening_area_m2, 3);
    totals.concrete_m3 = to_fixed(totals.concrete_m3, 3);
    totals.formwork_m2 = to_fixed(totals.formwork_m2, 3);
    totals.rebar_kg = to_fixed(totals.rebar_kg, 3);
    totals.paint_m2 = to_fixed(totals.paint_m2, 3);
    for bucket in [&mut by_type, &mut by_material, &mut by_phase] {
        for v in bucket.values_mut() {
            v.volume_m3 = to_fixed(v.volume_m3, 3);
            v.area_m2 = to_fixed(v.area_m2, 3);
        }
    }
    Takeoff { rows, totals, by_type, by_material, by_phase }
}

pub fn takeoff_csv(design: &Design) -> String {
    let t = compute_takeoff(design);
    let cols = ["id", "type", "name", "layer", "material", "phase", "count", "volumeM3", "surfaceM2", "floorAreaM2", "wallAreaM2", "roofAreaM2", "roadAreaM2", "openings", "concreteM3", "bricks", "formworkM2", "rebarKg", "paintM2", "costIDR"];
    let esc = |v: &str| format!("\"{}\"", v.replace('"', "\"\""));
    let mut lines = vec![cols.join(",")];
    for r in &t.rows {
        let vals = [
            r.id.clone(), r.kind.clone(), r.name.clone(), r.layer.clone(), r.material.clone().unwrap_or_default(),
            r.phase.clone(), r.count.to_string(), r.volume_m3.to_string(), r.surface_m2.to_string(),
            r.floor_area_m2.to_string(), r.wall_area_m2.to_string(), r.roof_area_m2.to_string(), r.road_area_m2.to_string(),
            r.openings.to_string(), r.concrete_m3.to_string(), r.bricks.to_string(), r.formwork_m2.to_string(),
            r.rebar_kg.to_string(), r.paint_m2.to_string(), r.cost_idr.to_string(),
        ];
        lines.push(vals.iter().map(|v| esc(v)).collect::<Vec<_>>().join(","));
    }
    let total_vals = [
        "TOTAL".to_string(), String::new(), String::new(), String::new(), String::new(), String::new(),
        t.totals.elements.to_string(), t.totals.volume_m3.to_string(), t.totals.surface_m2.to_string(),
        t.totals.floor_area_m2.to_string(), t.totals.wall_area_m2.to_string(), t.totals.roof_area_m2.to_string(),
        t.totals.road_area_m2.to_string(), t.totals.openings.to_string(), t.totals.concrete_m3.to_string(),
        t.totals.bricks.to_string(), t.totals.formwork_m2.to_string(), t.totals.rebar_kg.to_string(),
        t.totals.paint_m2.to_string(), t.totals.cost_idr.to_string(),
    ];
    lines.push(total_vals.iter().map(|v| esc(v)).collect::<Vec<_>>().join(","));
    lines.join("\n")
}

pub fn takeoff_json(design: &Design) -> Value {
    serde_json::to_value(compute_takeoff(design)).unwrap_or(Value::Null)
}
