use serde_json::{json, Value};
use crate::design::*;
use crate::geometry::*;
use crate::math::*;
use crate::takeoff::*;

pub struct Apt {
    pub id: &'static str,
    pub level: u32,
    pub area_m2: f64,
    pub deck_m2: f64,
    pub overall_mm: Option<f64>,
    pub plan_tags: u32,
    pub windows: &'static [(&'static str, f64, f64, f64)],
}

pub const APARTMENTS: &[Apt] = &[
    Apt { id: "Apt 1", level: 1, area_m2: 79.3, deck_m2: 9.1, overall_mm: Some(17363.0), plan_tags: 5, windows: &[("1.05", 1600.0, 2880.0, 3.48), ("1.06", 1600.0, 3570.0, 4.45), ("1.07", 2413.0, 4200.0, 8.07), ("1.08", 1600.0, 1500.0, 1.77), ("1.09", 1600.0, 1500.0, 1.77)] },
    Apt { id: "Apt 2", level: 1, area_m2: 84.2, deck_m2: 8.6, overall_mm: Some(14156.0), plan_tags: 4, windows: &[("1.01", 1600.0, 1378.0, 1.59), ("1.02", 1600.0, 1500.0, 1.77), ("1.03", 2413.0, 2145.0, 3.73), ("1.04", 1600.0, 2700.0, 3.23)] },
    Apt { id: "Apt 3", level: 1, area_m2: 85.7, deck_m2: 9.4, overall_mm: Some(14845.0), plan_tags: 3, windows: &[("1.16", 1600.0, 2700.0, 3.23), ("1.17", 2413.0, 2645.0, 4.79), ("1.18", 1600.0, 1500.0, 1.77), ("1.19", 1600.0, 1378.0, 1.59)] },
    Apt { id: "Apt 4", level: 1, area_m2: 76.5, deck_m2: 8.8, overall_mm: Some(12277.0), plan_tags: 5, windows: &[("1.10", 1600.0, 1500.0, 1.77), ("1.11", 1600.0, 2937.0, 3.56), ("1.12", 1600.0, 2500.0, 3.52), ("1.13", 2413.0, 1500.0, 2.63), ("1.14", 1600.0, 900.0, 0.92), ("1.15", 1600.0, 1500.0, 1.77)] },
    Apt { id: "Apt 5", level: 2, area_m2: 51.0, deck_m2: 5.9, overall_mm: None, plan_tags: 3, windows: &[("2.05", 1600.0, 900.0, 1.11), ("2.06", 1600.0, 1500.0, 1.77), ("2.07", 2430.0, 3150.0, 5.9), ("2.08", 1600.0, 3600.0, 4.49)] },
    Apt { id: "Apt 6", level: 2, area_m2: 78.4, deck_m2: 7.5, overall_mm: Some(14157.0), plan_tags: 4, windows: &[("2.01", 1600.0, 1400.0, 1.62), ("2.02", 1600.0, 1500.0, 1.77), ("2.03", 2430.0, 2145.0, 3.76), ("2.04", 1600.0, 2700.0, 3.23)] },
    Apt { id: "Apt 7", level: 2, area_m2: 81.1, deck_m2: 9.4, overall_mm: Some(14845.0), plan_tags: 4, windows: &[("2.16", 1600.0, 2700.0, 3.23), ("2.17", 2430.0, 2645.0, 4.82), ("2.18", 1600.0, 1500.0, 1.77), ("2.19", 1600.0, 1400.0, 1.62)] },
    Apt { id: "Apt 8", level: 2, area_m2: 51.5, deck_m2: 6.0, overall_mm: None, plan_tags: 4, windows: &[("2.12", 1600.0, 3600.0, 4.49), ("2.13", 2430.0, 3150.0, 5.9), ("2.14", 1600.0, 1500.0, 1.77), ("2.15", 1600.0, 900.0, 1.11)] },
    Apt { id: "Apt 9", level: 2, area_m2: 51.4, deck_m2: 6.0, overall_mm: None, plan_tags: 2, windows: &[("2.09", 1600.0, 3600.0, 4.49), ("2.10", 2430.0, 3150.0, 5.9), ("2.11", 1600.0, 1500.0, 1.77)] },
];

pub const WALL_T: f64 = 150.0;
pub const WALL_H: f64 = 2700.0;
pub const FLOOR_T: f64 = 150.0;
pub const DECK_DEPTH: f64 = 1500.0;

pub struct PlacedApt {
    pub id: &'static str,
    pub level: u32,
    pub area_m2: f64,
    pub deck_m2: f64,
    pub w: f64,
    pub d: f64,
    pub ox: f64,
    pub oy: f64,
    pub deck_w: f64,
}

pub fn build_apartment_design() -> (Design, Vec<PlacedApt>) {
    let mut design = create_design("752 High St — 9 Apartments (SELM Deterministic)");
    let mut x_cursor = 0.0;
    let mut y_cursor = 0.0;
    let mut row_max_depth = 0.0;
    let mut current_level = 1u32;
    let mut placed = Vec::new();
    for apt in APARTMENTS {
        if apt.level != current_level {
            current_level = apt.level;
            x_cursor = 0.0;
            y_cursor += row_max_depth + 12000.0;
            row_max_depth = 0.0;
        }
        let w = apt.overall_mm.unwrap_or_else(|| ((apt.area_m2 * 1.35).sqrt() * 1000.0).round());
        let d = ((apt.area_m2 * 1e6) / w).round();
        let ox = x_cursor;
        let oy = y_cursor;
        let p = |x: f64, y: f64| -> V2 { [ox + x, oy + y] };
        let mut north = make_wall(p(0.0, 0.0), p(w, 0.0), WALL_T, WALL_H, 0.0, vec![], "brick", "A-WALL", Some(format!("{} Wall N", apt.id)));
        let mut east = make_wall(p(w, 0.0), p(w, d), WALL_T, WALL_H, 0.0, vec![], "brick", "A-WALL", Some(format!("{} Wall E", apt.id)));
        let mut south = make_wall(p(w, d), p(0.0, d), WALL_T, WALL_H, 0.0, vec![], "brick", "A-WALL", Some(format!("{} Wall S", apt.id)));
        let mut west = make_wall(p(0.0, d), p(0.0, 0.0), WALL_T, WALL_H, 0.0, vec![], "brick", "A-WALL", Some(format!("{} Wall W", apt.id)));
        let wall_len = [("north", w), ("east", d), ("south", w), ("west", d)];
        let mut assign: Vec<(&str, Vec<(&str, f64, f64, f64, &str)>)> = vec![
            ("north", vec![]), ("east", vec![]), ("south", vec![]), ("west", vec![]),
        ];
        for (i, win) in apt.windows.iter().enumerate() {
            let side = if i % 2 == 0 { "north" } else { "south" };
            assign.iter_mut().find(|(s, _)| *s == side).unwrap().1.push((win.0, win.1, win.2, win.3, "window"));
        }
        assign.iter_mut().find(|(s, _)| *s == "east").unwrap().1.push(("ENTRY", 900.0, 2400.0, 2.16, "door"));
        for (side, list) in &assign {
            if list.is_empty() { continue; }
            let l = wall_len.iter().find(|(s, _)| s == side).unwrap().1;
            let wall = match *side {
                "north" => &mut north, "east" => &mut east, "south" => &mut south, _ => &mut west,
            };
            let mut openings = Vec::new();
            let mut cursor = 400.0;
            for (id, ww, hh, _glazed, kind) in list {
                let width = ww.min((l - 800.0).max(400.0));
                let offset = (l - width).min(cursor).max(0.0);
                openings.push(OpeningSpec {
                    kind: kind.to_string(), offset, width, height: *hh,
                    sill: if *kind == "door" { 0.0 } else if *hh >= 2400.0 { 0.0 } else { 900.0 },
                    label: id.to_string(),
                });
                cursor = offset + width + 400.0;
            }
            wall.params["openings"] = json!(openings.iter().map(|o| json!({
                "kind": o.kind, "offset": o.offset, "width": o.width, "height": o.height, "sill": o.sill, "label": o.label
            })).collect::<Vec<_>>());
        }
        for wl in [north, east, south, west] { design.add_element(wl); }
        design.add_element(make_floor(vec![p(0.0, 0.0), p(w, 0.0), p(w, d), p(0.0, d)], FLOOR_T, 0.0, "concrete", "A-FLOOR", &format!("{} Floor", apt.id)));
        design.add_element(make_roof("flat", ox, oy, w, d, 0.0, 0.0, WALL_H, "tile", "A-ROOF", None));
        let deck_w = ((apt.deck_m2 * 1e6) / DECK_DEPTH).round();
        design.add_element(make_floor(
            vec![p(0.0, d + WALL_T), p(deck_w, d + WALL_T), p(deck_w, d + WALL_T + DECK_DEPTH), p(0.0, d + WALL_T + DECK_DEPTH)],
            100.0, 0.0, "wood", "A-DECK", &format!("{} Deck", apt.id),
        ));
        for (cx, cy) in [(0.0, 0.0), (w, 0.0), (w, d), (0.0, d)] {
            design.add_element(make_column(ox + cx, oy + cy, 300.0, 300.0, WALL_H, 0.0, "concrete", "A-COLS", Some(format!("{} Column", apt.id))));
        }
        design.add_element(make_label(&format!("{} · {} m² · L{}", apt.id, apt.area_m2, apt.level), ox + w / 2.0, oy + d / 2.0, 20.0, "A-ANNO", Some(format!("Label {}", apt.id))));
        placed.push(PlacedApt { id: apt.id, level: apt.level, area_m2: apt.area_m2, deck_m2: apt.deck_m2, w, d, ox, oy, deck_w });
        x_cursor += w + 3000.0;
        row_max_depth = row_max_depth.max(d + WALL_T + DECK_DEPTH);
    }
    (design, placed)
}

pub fn run_benchmark() -> (Design, Value) {
    let (design, placed) = build_apartment_design();
    let takeoff = compute_takeoff(&design);
    let summary = design.summary();
    let rows = &takeoff.rows;
    let apt_floor_rows: Vec<&TakeoffRow> = rows.iter().filter(|r| r.layer == "A-FLOOR").collect();
    let deck_rows: Vec<&TakeoffRow> = rows.iter().filter(|r| r.layer == "A-DECK").collect();
    let computed_floor: f64 = to_fixed(apt_floor_rows.iter().map(|r| r.floor_area_m2).sum(), 3);
    let computed_deck: f64 = to_fixed(deck_rows.iter().map(|r| r.floor_area_m2).sum(), 3);
    let truth_floor: f64 = to_fixed(APARTMENTS.iter().map(|a| a.area_m2).sum(), 2);
    let truth_deck: f64 = to_fixed(APARTMENTS.iter().map(|a| a.deck_m2).sum(), 2);
    let per_apartment: Vec<Value> = placed.iter().map(|apt| {
        let computed = apt_floor_rows.iter().find(|r| r.name == format!("{} Floor", apt.id)).map(|r| r.floor_area_m2).unwrap_or(0.0);
        let computed_deck = deck_rows.iter().find(|r| r.name == format!("{} Deck", apt.id)).map(|r| r.floor_area_m2).unwrap_or(0.0);
        json!({
            "id": apt.id, "level": apt.level, "widthMm": apt.w, "depthMm": apt.d,
            "drawingAreaM2": apt.area_m2, "computedAreaM2": computed,
            "deltaM2": to_fixed(computed - apt.area_m2, 3),
            "errorPct": to_fixed(((computed - apt.area_m2) / apt.area_m2) * 100.0, 3),
            "drawingDeckM2": apt.deck_m2, "computedDeckM2": to_fixed(computed_deck, 3),
        })
    }).collect();
    let mut window_openings = Vec::new();
    let mut frame_area_raw = 0.0;
    for el in &design.elements {
        if el.kind != "wall" { continue; }
        if let Some(ops) = el.params.get("openings").and_then(|v| v.as_array()) {
            for o in ops {
                if param_str(o, "kind", "") == "window" {
                    let w = param_f64(o, "width", 0.0);
                    let h = param_f64(o, "height", 0.0);
                    frame_area_raw += (w * h) / 1e6;
                    window_openings.push(json!({
                        "wall": el.name, "label": param_str(o, "label", ""), "width": w, "height": h,
                        "areaM2": to_fixed((w * h) / 1e6, 3),
                    }));
                }
            }
        }
    }
    let schedule_windows: Vec<Value> = APARTMENTS.iter().flat_map(|a| a.windows.iter().map(|(id, w, h, glazed)| json!({
        "id": id, "w": w, "h": h, "glazed": glazed
    }))).collect();
    let computed_window_count = window_openings.len();
    let truth_window_count = schedule_windows.len();
    let computed_frame_area: f64 = to_fixed(frame_area_raw, 3);
    let truth_frame_area: f64 = to_fixed(APARTMENTS.iter().flat_map(|a| a.windows.iter()).map(|(_, w, h, _)| (w * h) / 1e6).sum(), 3);
    let truth_glazed_area: f64 = to_fixed(APARTMENTS.iter().flat_map(|a| a.windows.iter()).map(|(_, _, _, g)| *g).sum(), 2);
    let mut door_openings = Vec::new();
    for el in &design.elements {
        if el.kind != "wall" { continue; }
        if let Some(ops) = el.params.get("openings").and_then(|v| v.as_array()) {
            for o in ops {
                if param_str(o, "kind", "") == "door" { door_openings.push(o.clone()); }
            }
        }
    }
    let entry_doors: Vec<&Value> = door_openings.iter().filter(|o| param_str(o, "label", "") == "ENTRY").collect();
    let entry_door_area: f64 = to_fixed(entry_doors.iter().map(|o| (param_f64(o, "width", 0.0) * param_f64(o, "height", 0.0)) / 1e6).sum(), 3);
    let plan_tags: u32 = APARTMENTS.iter().map(|a| a.plan_tags).sum();
    let result = json!({
        "benchmark": "752 High St, Thornbury — 9 apartments (Levels 01-02)",
        "source": "752 High St, Thornbury — Gardiner Architects, FOR CONSTRUCTION 17/12/19",
        "doi": "10.26188/22124504.v1",
        "pages": { "floorPlan": "A.103 (PDF p.4)", "windows": "A.501 + A.502 (PDF p.28-29)", "doors": "A.503 (PDF p.30)" },
        "assumptions": {
            "wallThicknessMm": WALL_T, "wallHeightMm": WALL_H, "floorThicknessMm": FLOOR_T, "deckDepthMm": DECK_DEPTH,
            "wallMaterial": "brick", "floorMaterial": "concrete", "deckMaterial": "wood",
            "scope": "9 apartments only (core, corridor, retail, basement carpark, levels 3-4 excluded)",
            "depthDerivation": "depth = drawing area / drawing overall length (or width = sqrt(area*1.35) when overall length not dimensioned on A.103)",
        },
        "groundTruth": {
            "apartments": APARTMENTS.len(), "totalApartmentAreaM2": truth_floor, "totalDeckAreaM2": truth_deck,
            "windows": truth_window_count, "windowFrameAreaM2": truth_frame_area, "windowGlazedAreaM2": truth_glazed_area,
            "entryDoors": APARTMENTS.len(), "entryDoorSize": "900 × 2400 (A.503 front entry doors)",
            "planWindowTags": plan_tags, "planWindowUniqueIds": 32, "scheduleWindowRows": truth_window_count,
        },
        "measured": {
            "apartments": placed.len(), "totalApartmentAreaM2": computed_floor, "totalDeckAreaM2": computed_deck,
            "windows": computed_window_count, "windowFrameAreaM2": computed_frame_area,
            "entryDoors": entry_doors.len(), "entryDoorAreaM2": entry_door_area, "doors": door_openings.len(),
            "designSummary": { "elements": summary["elements"], "solids": summary["solids"], "floorAreaM2": summary["floorAreaM2"], "wallLengthM": summary["wallLengthM"] },
            "takeoff": takeoff.totals,
        },
        "comparison": {
            "apartmentAreaDeltaM2": to_fixed(computed_floor - truth_floor, 3),
            "apartmentAreaErrorPct": to_fixed(((computed_floor - truth_floor) / truth_floor) * 100.0, 3),
            "deckAreaDeltaM2": to_fixed(computed_deck - truth_deck, 3),
            "windowCountDelta": computed_window_count as i64 - truth_window_count as i64,
            "windowScheduleRowsDelta": computed_window_count as i64 - truth_window_count as i64,
            "windowPlanTagsDelta": computed_window_count as i64 - plan_tags as i64,
            "entryDoorCountDelta": entry_doors.len() as i64 - APARTMENTS.len() as i64,
            "windowFrameAreaDeltaM2": to_fixed(computed_frame_area - truth_frame_area, 3),
            "windowFrameAreaErrorPct": to_fixed(((computed_frame_area - truth_frame_area) / truth_frame_area) * 100.0, 3),
            "windowGlazedVsFramePct": to_fixed(((truth_frame_area - truth_glazed_area) / truth_frame_area) * 100.0, 2),
        },
        "perApartment": per_apartment,
        "windowSchedule": schedule_windows,
        "windowOpenings": window_openings,
    });
    (design, result)
}
