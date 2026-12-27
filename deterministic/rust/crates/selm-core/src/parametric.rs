use serde_json::json;
use crate::design::*;
use crate::geometry::*;

#[derive(Clone, Debug)]
pub struct Params {
    pub w: f64,
    pub d: f64,
    pub bedrooms: usize,
    pub bathrooms: usize,
    pub wall_thickness: f64,
    pub wall_height: f64,
    pub roof_type: String,
    pub roof_pitch: f64,
    pub roof_overhang: f64,
    pub road: bool,
    pub road_width: f64,
    pub stair: bool,
    pub stair_steps: f64,
    pub columns: bool,
    pub column_size: f64,
    pub furniture: bool,
    pub sunlight: bool,
}

impl Default for Params {
    fn default() -> Self {
        Params {
            w: 10000.0, d: 8000.0, bedrooms: 2, bathrooms: 1,
            wall_thickness: 150.0, wall_height: 2800.0,
            roof_type: "gable".into(), roof_pitch: 30.0, roof_overhang: 300.0,
            road: true, road_width: 6000.0, stair: true, stair_steps: 15.0,
            columns: true, column_size: 300.0, furniture: true, sunlight: false,
        }
    }
}

pub fn preset(name: &str) -> Params {
    let mut p = Params::default();
    match name {
        "compact" => { p.w = 6000.0; p.d = 6000.0; p.bedrooms = 1; p.bathrooms = 1; p.roof_type = "gable".into(); p.roof_pitch = 28.0; p.roof_overhang = 250.0; p.road_width = 5000.0; p.stair = false; p.column_size = 250.0; }
        "standard" => {}
        "family" => { p.w = 14000.0; p.d = 10000.0; p.bedrooms = 3; p.bathrooms = 2; p.wall_thickness = 175.0; p.wall_height = 3000.0; p.roof_type = "hip".into(); p.roof_pitch = 32.0; p.roof_overhang = 400.0; p.road_width = 7000.0; p.stair_steps = 17.0; p.column_size = 350.0; p.sunlight = true; }
        "villa" => { p.w = 16000.0; p.d = 12000.0; p.bedrooms = 4; p.bathrooms = 3; p.wall_thickness = 200.0; p.wall_height = 3200.0; p.roof_type = "hip".into(); p.roof_pitch = 34.0; p.roof_overhang = 500.0; p.road_width = 8000.0; p.stair_steps = 18.0; p.column_size = 400.0; p.sunlight = true; }
        "cafe" => { p.w = 12000.0; p.d = 8000.0; p.bedrooms = 1; p.bathrooms = 1; p.wall_height = 3400.0; p.roof_type = "flat".into(); p.roof_pitch = 0.0; p.roof_overhang = 300.0; p.road_width = 6000.0; p.stair = false; p.column_size = 300.0; p.sunlight = true; }
        "ruko" => { p.w = 5000.0; p.d = 12000.0; p.bedrooms = 2; p.bathrooms = 2; p.wall_height = 3200.0; p.roof_type = "flat".into(); p.roof_pitch = 0.0; p.roof_overhang = 200.0; p.road_width = 6000.0; p.stair_steps = 18.0; p.column_size = 300.0; }
        _ => {}
    }
    p
}

pub fn build_parametric_design(p: &Params, name: &str) -> Design {
    let mut design = create_design(name);
    let (rooms, doors, windows) = default_house_rooms(p.w, p.d, p.bedrooms, p.bathrooms);
    let cols: Vec<Element> = if p.columns {
        vec![
            make_column(0.0, 0.0, p.column_size, p.column_size, p.wall_height, 0.0, "concrete", "A-COLS", None),
            make_column(p.w, 0.0, p.column_size, p.column_size, p.wall_height, 0.0, "concrete", "A-COLS", None),
            make_column(0.0, p.d, p.column_size, p.column_size, p.wall_height, 0.0, "concrete", "A-COLS", None),
            make_column(p.w, p.d, p.column_size, p.column_size, p.wall_height, 0.0, "concrete", "A-COLS", None),
        ]
    } else { vec![] };
    let layout = make_house_layout(HouseLayoutInput {
        rooms: rooms.clone(), doors, windows,
        wall_thickness: p.wall_thickness, wall_height: p.wall_height,
        floor_thickness: 150.0, include_floors: true, include_labels: true,
        columns: cols, beams: vec![],
    });
    design.add_elements(layout.elements);
    design.add_element(make_roof(&p.roof_type, 0.0, 0.0, p.w, p.d, p.roof_pitch, p.roof_overhang, p.wall_height, "tile", "A-ROOF", None));
    if p.road {
        design.add_element(make_road(
            vec![[0.0, -3000.0, 0.0], [p.w, -3000.0, 0.0]],
            p.road_width, 150.0, 150.0, 150.0, true, "asphalt", "C-ROAD", None,
        ));
    }
    if p.stair {
        design.add_element(make_stair(500.0, 500.0, 1000.0, 3000.0, p.wall_height, p.stair_steps, "y", "concrete", "A-STAIR", None));
    }
    if p.furniture {
        let living = rooms.iter().find(|r| r.name == "living").unwrap_or(&rooms[0]);
        let kitchen = rooms.iter().find(|r| r.name == "kitchen").unwrap_or(&rooms[0]);
        let bed = rooms.iter().find(|r| r.name.starts_with("bedroom")).unwrap_or(&rooms[0]);
        design.add_element(make_asset("sofa", (living.x + living.w / 2.0).round(), (living.y + living.h / 2.0).round(), 0.0, 0.0, 1.0, None, "A-FURN", None));
        design.add_element(make_asset("table", (kitchen.x + kitchen.w / 2.0).round(), (kitchen.y + kitchen.h / 2.0).round(), 0.0, 0.0, 1.0, None, "A-FURN", None));
        design.add_element(make_asset("bed", (bed.x + bed.w / 2.0).round(), (bed.y + bed.h / 2.0).round(), 0.0, 0.0, 1.0, None, "A-FURN", None));
        design.add_element(make_asset("tree", (p.w + 1500.0).round(), (p.d / 2.0).round(), 0.0, 0.0, 1.0, None, "A-FURN", None));
    }
    design
}

pub fn demo_design() -> Design {
    build_parametric_design(&Params::default(), "Test House")
}

pub fn demo_params_json() -> serde_json::Value {
    let p = Params::default();
    json!({
        "w": p.w, "d": p.d, "bedrooms": p.bedrooms, "bathrooms": p.bathrooms,
        "wallThickness": p.wall_thickness, "wallHeight": p.wall_height,
        "roofType": p.roof_type, "roofPitch": p.roof_pitch, "roofOverhang": p.roof_overhang,
        "road": p.road, "roadWidth": p.road_width, "stair": p.stair, "stairSteps": p.stair_steps,
        "columns": p.columns, "columnSize": p.column_size, "furniture": p.furniture, "sunlight": p.sunlight,
    })
}
