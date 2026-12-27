use serde::{Deserialize, Serialize};
use serde_json::{json, Map, Value};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicU64, Ordering};

use crate::math::*;
use crate::solids::*;

static SEQ: AtomicU64 = AtomicU64::new(1);

pub fn next_id(prefix: &str) -> String {
    let n = SEQ.fetch_add(1, Ordering::SeqCst);
    format!("{}_{:04}", prefix, n)
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Layer {
    pub color: String,
    #[serde(default = "default_true")]
    pub visible: bool,
}
fn default_true() -> bool { true }

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Material {
    pub color: String,
    #[serde(default = "default_roughness")]
    pub roughness: f64,
    #[serde(default)]
    pub category: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub opacity: Option<f64>,
}
fn default_roughness() -> f64 { 0.8 }

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Meta {
    #[serde(rename = "createdAt")]
    pub created_at: String,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
    #[serde(default)]
    pub generator: String,
    #[serde(default)]
    pub checks: Option<Value>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Element {
    pub id: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub name: String,
    #[serde(default)]
    pub layer: String,
    #[serde(default)]
    pub material: Option<String>,
    #[serde(default)]
    pub params: Value,
    #[serde(default)]
    pub solids: Vec<Solid>,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Design {
    pub id: String,
    pub name: String,
    pub units: String,
    pub version: u64,
    pub layers: BTreeMap<String, Layer>,
    pub materials: BTreeMap<String, Material>,
    pub elements: Vec<Element>,
    #[serde(default)]
    pub meta: Option<Meta>,
}

pub fn default_materials() -> BTreeMap<String, Material> {
    let mut m = BTreeMap::new();
    let add = |m: &mut BTreeMap<String, Material>, name: &str, color: &str, roughness: f64, category: &str, opacity: Option<f64>| {
        m.insert(name.to_string(), Material { color: color.to_string(), roughness, category: category.to_string(), opacity });
    };
    add(&mut m, "brick", "#b5651d", 0.9, "masonry", None);
    add(&mut m, "concrete", "#9a9a9a", 0.85, "structure", None);
    add(&mut m, "wood", "#8b5a2b", 0.7, "finish", None);
    add(&mut m, "glass", "#7fb3d5", 0.1, "glazing", Some(0.45));
    add(&mut m, "steel", "#6c7a89", 0.4, "metal", None);
    add(&mut m, "asphalt", "#3a3a3a", 0.95, "road", None);
    add(&mut m, "grass", "#4f8a4f", 0.95, "landscape", None);
    add(&mut m, "plaster", "#e8e0d0", 0.8, "finish", None);
    add(&mut m, "tile", "#c96f4a", 0.6, "roof", None);
    add(&mut m, "water", "#3f8fc4", 0.15, "landscape", Some(0.7));
    add(&mut m, "fabric", "#5b6c8f", 0.95, "furniture", None);
    m
}

pub fn create_design(name: &str) -> Design {
    let now = "2026-01-01T00:00:00.000Z".to_string();
    let mut layers = BTreeMap::new();
    for (name, color) in [
        ("A-WALL", "#d9d2c5"), ("A-FLOOR", "#9a9a9a"), ("A-COLS", "#6c7a89"), ("A-BEAM", "#6c7a89"),
        ("A-STAIR", "#b0a89a"), ("A-ROOF", "#c96f4a"), ("A-DOOR", "#8b5a2b"), ("A-WINDOW", "#7fb3d5"),
        ("A-FURN", "#5b6c8f"), ("A-ANNO", "#ffffff"), ("C-ROAD", "#3a3a3a"), ("0", "#cccccc"),
    ] {
        layers.insert(name.to_string(), Layer { color: color.to_string(), visible: true });
    }
    Design {
        id: next_id("dsg"),
        name: name.to_string(),
        units: "mm".to_string(),
        version: 1,
        layers,
        materials: default_materials(),
        elements: Vec::new(),
        meta: Some(Meta { created_at: now.clone(), updated_at: now, generator: "selm".to_string(), checks: None }),
    }
}

impl Design {
    pub fn add_element(&mut self, mut el: Element) -> &Element {
        if el.id.is_empty() { el.id = next_id(&el.kind); }
        self.elements.push(el);
        self.version += 1;
        self.elements.last().unwrap()
    }
    pub fn add_elements(&mut self, els: Vec<Element>) {
        for e in els { self.add_element(e); }
    }
    pub fn resolve_material(&self, name: &Option<String>) -> Material {
        let Some(n) = name else {
            return Material { color: "#cccccc".into(), roughness: 0.8, category: String::new(), opacity: None };
        };
        if let Some(m) = self.materials.get(n) {
            return m.clone();
        }
        let base = default_materials();
        base.get(n).cloned().unwrap_or(Material { color: "#cccccc".into(), roughness: 0.8, category: String::new(), opacity: None })
    }
    pub fn summary(&self) -> Value {
        let mut counts: BTreeMap<String, u64> = BTreeMap::new();
        for el in &self.elements { *counts.entry(el.kind.clone()).or_insert(0) += 1; }
        let solids: Vec<&Solid> = self.elements.iter().flat_map(|e| e.solids.iter()).collect();
        let owned: Vec<Solid> = solids.iter().map(|s| (*s).clone()).collect();
        let bounds = solids_bounds(&owned);
        let mut floor_area = 0.0;
        for f in self.elements.iter().filter(|e| e.kind == "floor") {
            if let Some(room) = f.params.get("room") {
                let w = room.get("w").and_then(|v| v.as_f64()).unwrap_or(0.0);
                let h = room.get("h").and_then(|v| v.as_f64()).unwrap_or(0.0);
                floor_area += w * h;
            } else if let Some(poly) = f.params.get("polygon").and_then(|v| v.as_array()) {
                let pts: Vec<V2> = poly.iter().filter_map(|p| {
                    let a = p.as_array()?;
                    Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
                }).collect();
                floor_area += polygon_area(&pts);
            }
        }
        let wall_length: f64 = self.elements.iter().filter(|e| e.kind == "wall")
            .map(|w| w.params.get("length").and_then(|v| v.as_f64()).unwrap_or(0.0)).sum();
        let triangles: usize = owned.iter().map(|s| s.faces.iter().map(|f| f.len().saturating_sub(2)).sum::<usize>()).sum();
        json!({
            "id": self.id,
            "name": self.name,
            "version": self.version,
            "units": self.units,
            "counts": counts,
            "elements": self.elements.len(),
            "solids": owned.len(),
            "triangles": triangles,
            "floorAreaMm2": floor_area,
            "floorAreaM2": round(floor_area / 1e6, 2),
            "wallLengthM": round(wall_length / 1000.0, 2),
            "bounds": {
                "min": bounds.min.iter().map(|v| v.round()).collect::<Vec<_>>(),
                "max": bounds.max.iter().map(|v| v.round()).collect::<Vec<_>>(),
                "w": bounds.w.round(), "d": bounds.d.round(), "h": bounds.h.round(),
            },
            "layers": self.layers.keys().collect::<Vec<_>>(),
            "materials": self.materials.keys().collect::<Vec<_>>(),
        })
    }
    pub fn hash(&self) -> String {
        let mut els: Vec<Value> = self.elements.iter().map(|e| json!({
            "id": e.id, "type": e.kind, "name": e.name, "layer": e.layer, "material": e.material,
            "phase": e.params.get("phase").cloned().unwrap_or(Value::Null),
            "params": stable(&e.params), "solids": e.solids,
        })).collect();
        els.sort_by(|a, b| a["id"].as_str().cmp(&b["id"].as_str()));
        let payload = json!({
            "elements": els,
            "layers": self.layers,
            "materials": self.materials,
        });
        let mut h = Sha256::new();
        h.update(serde_json::to_string(&payload).unwrap_or_default().as_bytes());
        format!("{:x}", h.finalize())
    }
}

pub fn stable(v: &Value) -> Value {
    match v {
        Value::Array(a) => Value::Array(a.iter().map(stable).collect()),
        Value::Object(o) => {
            let mut keys: Vec<&String> = o.keys().collect();
            keys.sort();
            let mut out = Map::new();
            for k in keys { out.insert(k.clone(), stable(&o[k])); }
            Value::Object(out)
        }
        _ => v.clone(),
    }
}

pub fn param_f64(v: &Value, key: &str, default: f64) -> f64 {
    v.get(key).and_then(|x| x.as_f64()).unwrap_or(default)
}
pub fn param_str<'a>(v: &'a Value, key: &str, default: &'a str) -> &'a str {
    v.get(key).and_then(|x| x.as_str()).unwrap_or(default)
}
pub fn param_v2(v: &Value, key: &str) -> V2 {
    let a = v.get(key).and_then(|x| x.as_array());
    match a {
        Some(arr) => [arr.first().and_then(|x| x.as_f64()).unwrap_or(0.0), arr.get(1).and_then(|x| x.as_f64()).unwrap_or(0.0)],
        None => [0.0, 0.0],
    }
}
pub fn param_v2_list(v: &Value, key: &str) -> Vec<V2> {
    v.get(key).and_then(|x| x.as_array()).map(|arr| arr.iter().filter_map(|p| {
        let a = p.as_array()?;
        Some([a.first()?.as_f64()?, a.get(1)?.as_f64()?])
    }).collect()).unwrap_or_default()
}
