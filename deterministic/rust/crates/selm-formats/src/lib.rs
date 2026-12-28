pub mod dxf;
pub mod export;
pub mod pdf;
pub mod svg;
pub mod walkthrough;

use selm_core::design::*;
use selm_core::takeoff::*;

pub const EXPORT_FORMATS: &[&str] = &[
    "dxf", "glb", "obj", "stl", "ifc", "dae", "svg", "png", "pdf", "json", "dsl", "walkthrough.html", "takeoff.csv",
];

pub struct ExportOutput {
    pub format: String,
    pub filename: String,
    pub mime: String,
    pub data: Vec<u8>,
}

pub fn export_design(design: &Design, format: &str, base: &str, view: &str, width: u32, height: u32) -> Result<ExportOutput, String> {
    export_design_sheet(design, format, base, view, width, height, "a3")
}

pub fn export_design_sheet(design: &Design, format: &str, base: &str, view: &str, width: u32, height: u32, sheet: &str) -> Result<ExportOutput, String> {
    let f = format.to_lowercase();
    let slug = if base.is_empty() {
        design.name.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect::<String>().trim_matches('-').to_string()
    } else { base.to_string() };
    let slug = if slug.is_empty() { "selm".to_string() } else { slug };
    let (filename, mime, data): (String, String, Vec<u8>) = match f.as_str() {
        "dxf" => (format!("{}.dxf", slug), "application/dxf".into(), dxf::design_to_dxf(design, true, true).into_bytes()),
        "glb" | "gltf" => (format!("{}.glb", slug), "model/gltf-binary".into(), export::export_glb(design)),
        "obj" => (format!("{}.obj", slug), "model/obj".into(), export::export_obj(design).into_bytes()),
        "stl" => (format!("{}.stl", slug), "model/stl".into(), export::export_stl(design).into_bytes()),
        "ifc" => (format!("{}.ifc", slug), "application/x-step".into(), export::export_ifc(design).into_bytes()),
        "dae" => (format!("{}.dae", slug), "model/vnd.collada+xml".into(), export::export_dae(design).into_bytes()),
        "svg" => {
            let svg = if view == "axon" { svg::render_axon_svg(design, width as f64, height as f64, true) } else { svg::render_plan_svg(design, width as f64, height as f64, true) };
            (format!("{}-{}.svg", slug, if view == "axon" { "axon" } else { "plan" }), "image/svg+xml".into(), svg.into_bytes())
        }
        "png" => {
            let svg = if view == "axon" { svg::render_axon_svg(design, width as f64, height as f64, true) } else { svg::render_plan_svg(design, width as f64, height as f64, true) };
            let png = svg::svg_to_png(&svg, width, height)?;
            (format!("{}-{}.png", slug, if view == "axon" { "axon" } else { "iso" }), "image/png".into(), png)
        }
        "pdf" | "plot" => {
            let sheet_name = if sheet.is_empty() { "a3".to_string() } else { sheet.to_lowercase() };
            (format!("{}-plot-{}.pdf", slug, sheet_name), "application/pdf".into(), pdf::plot_pdf(design, sheet)?)
        }
        "json" => (format!("{}.json", slug), "application/json".into(), serde_json::to_vec_pretty(design).map_err(|e| e.to_string())?),
        "dsl" | "selm" => (format!("{}.selm", slug), "text/plain".into(), selm_core::dsl::design_to_dsl(design).into_bytes()),
        "walkthrough.html" | "walkthrough" => (format!("{}-walkthrough.html", slug), "text/html".into(), walkthrough::walkthrough_html(design, None).into_bytes()),
        "takeoff.csv" | "csv" => (format!("{}-takeoff.csv", slug), "text/csv".into(), takeoff_csv(design).into_bytes()),
        other => return Err(format!("Unsupported export format: {}", other)),
    };
    Ok(ExportOutput { format: f, filename, mime, data })
}

pub fn import_design(data: &[u8], format: &str) -> Result<Design, String> {
    let f = format.to_lowercase();
    match f.as_str() {
        "json" => serde_json::from_slice::<Design>(data).map_err(|e| format!("Invalid design JSON: {}", e)),
        "dsl" | "selm" => {
            let text = String::from_utf8_lossy(data);
            let comp = selm_core::dsl::compile_dsl(&text, "Imported DSL");
            if !comp.errors.is_empty() { return Err(comp.errors.join("; ")); }
            Ok(comp.design)
        }
        "dxf" => dxf::design_from_dxf(&String::from_utf8_lossy(data)),
        other => Err(format!("Unsupported import format: {} (use bridge for dwg/skp)", other)),
    }
}


/// Export a PDF plot with explicit sheet size and page list ("plan", "axon").
pub fn export_design_pdf(design: &Design, base: &str, sheet: &str, pages: &[&str]) -> Result<ExportOutput, String> {
    let slug = if base.is_empty() {
        design.name.to_lowercase().chars().map(|c| if c.is_ascii_alphanumeric() { c } else { '-' }).collect::<String>().trim_matches('-').to_string()
    } else { base.to_string() };
    let slug = if slug.is_empty() { "selm".to_string() } else { slug };
    let sheet_name = if sheet.is_empty() { "a3" } else { sheet };
    let data = pdf::plot_pdf_pages(design, sheet_name, pages)?;
    Ok(ExportOutput { format: "pdf".into(), filename: format!("{}-plot-{}.pdf", slug, sheet_name.to_lowercase()), mime: "application/pdf".into(), data })
}
