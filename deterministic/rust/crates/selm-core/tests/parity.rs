use selm_core::*;

#[test]
fn demo_design_matches_js_engine() {
    let design = demo_design();
    let summary = design.summary();
    assert_eq!(summary["elements"], 38, "elements");
    assert_eq!(summary["solids"], 84, "solids");
    assert_eq!(summary["floorAreaM2"], 80.0, "floor area");
    assert_eq!(summary["wallLengthM"], 66.2, "wall length");
    let t = compute_takeoff(&design);
    assert_eq!(t.totals.concrete_m3, 17.488, "concrete");
    assert_eq!(t.totals.bricks, 14882, "bricks");
    assert_eq!(t.totals.formwork_m2, 201.705, "formwork");
    assert_eq!(t.totals.rebar_kg, 1748.8, "rebar");
    assert_eq!(t.totals.paint_m2, 423.48, "paint");
    assert_eq!(t.totals.cost_idr, 569399811, "cost");
    let v = verify_design(&design);
    assert!(v.ok, "verify errors: {:?}", v.errors);
    assert_eq!(v.metrics["floorAreaM2"], 80.0);
    assert_eq!(v.metrics["wallLengthM"], 66.2);
}

#[test]
fn bench752_matches_js_engine() {
    let (design, result) = bench752::run_benchmark();
    let summary = design.summary();
    assert_eq!(summary["elements"], 108, "elements");
    assert_eq!(summary["solids"], 99, "solids");
    assert_eq!(result["measured"]["apartments"], 9);
    assert_eq!(result["measured"]["totalApartmentAreaM2"], 639.094);
    assert_eq!(result["measured"]["totalDeckAreaM2"], 70.7);
    assert_eq!(result["measured"]["windows"], 38);
    assert_eq!(result["measured"]["windowFrameAreaM2"], 153.104);
    assert_eq!(result["measured"]["entryDoors"], 9);
    assert_eq!(result["groundTruth"]["windowGlazedAreaM2"], 115.93);
    assert_eq!(result["comparison"]["apartmentAreaErrorPct"], -0.001);
    let t = &result["measured"]["takeoff"];
    assert_eq!(t["concreteM3"], 104.612);
    assert_eq!(t["bricks"], 62044);
    assert_eq!(t["formworkM2"], 1189.555);
    assert_eq!(t["rebarKg"], 10461.2);
    assert_eq!(t["paintM2"], 2142.619);
    assert_eq!(t["costIDR"], 678898347);
    let v = verify_design(&design);
    assert!(!v.ok, "752 benchmark has schedule windows taller than 2700mm walls");
    assert!(v.errors.iter().any(|e| e.contains("opening exceeds wall height")));
}

#[test]
fn dsl_roundtrip_and_compile() {
    let design = demo_design();
    let dsl = dsl::design_to_dsl(&design);
    let comp = dsl::compile_dsl(&dsl, "Roundtrip");
    assert!(comp.errors.is_empty(), "errors: {:?}", comp.errors);
    assert!(comp.design.elements.len() > 20, "elements {}", comp.design.elements.len());
    let t = compute_takeoff(&comp.design);
    assert!(t.totals.concrete_m3 > 0.0);
}
