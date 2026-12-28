use egui::{Color32, RichText, Stroke, StrokeKind};
use selm_core::design::{param_f64, param_str};
use selm_core::solids::solid_volume;
use crate::scene;
use crate::state::{format_idr, unique_layers, SelmApp, Tab};
use crate::theme;

fn card(ui: &mut egui::Ui, label: &str, value: &str, accent: Color32) {
    egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::symmetric(12, 8)).show(ui, |ui| {
        ui.set_min_width(128.0);
        ui.label(RichText::new(label.to_uppercase()).size(10.0).color(theme::MUTED));
        ui.label(RichText::new(value).size(18.0).strong().color(accent));
    });
}

pub fn takeoff(app: &mut SelmApp, ui: &mut egui::Ui) {
    ui.horizontal(|ui| {
        ui.heading("Quantity Takeoff");
        ui.label(RichText::new(format!("· {}", app.design.name)).color(theme::MUTED));
        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
            if ui.button("Export CSV").clicked() { app.export_takeoff_csv(); }
            if ui.button("Recompute").clicked() {
                app.takeoff = selm_core::takeoff::compute_takeoff(&app.design);
                app.verify = selm_core::verify::verify_design(&app.design);
                app.toast("Takeoff recomputed");
            }
        });
    });
    ui.add_space(6.0);
    let t = &app.takeoff.totals;
    egui::Grid::new("takeoff_cards").num_columns(5).spacing([8.0, 8.0]).show(ui, |ui| {
        card(ui, "Elements", &format!("{}", t.elements), theme::TEXT);
        card(ui, "Floor area", &format!("{:.2} m²", t.floor_area_m2), theme::ACCENT);
        card(ui, "Wall area", &format!("{:.2} m²", t.wall_area_m2), theme::ACCENT);
        card(ui, "Roof area", &format!("{:.2} m²", t.roof_area_m2), theme::ACCENT);
        card(ui, "Cost", &format!("IDR {}", format_idr(t.cost_idr)), theme::WARN);
        ui.end_row();
        card(ui, "Concrete", &format!("{:.3} m³", t.concrete_m3), theme::ACCENT2);
        card(ui, "Bricks", &format!("{}", t.bricks), theme::ACCENT2);
        card(ui, "Formwork", &format!("{:.2} m²", t.formwork_m2), theme::ACCENT2);
        card(ui, "Rebar", &format!("{:.1} kg", t.rebar_kg), theme::ACCENT2);
        card(ui, "Paint", &format!("{:.2} m²", t.paint_m2), theme::ACCENT2);
        ui.end_row();
    });
    ui.add_space(8.0);
    let report = &app.verify;
    egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, if report.ok { theme::ACCENT2 } else { theme::DANGER })).corner_radius(8).inner_margin(egui::Margin::symmetric(12, 8)).show(ui, |ui| {
        ui.horizontal(|ui| {
            ui.label(RichText::new(if report.ok { "VERIFY OK" } else { "VERIFY FAILED" }).strong().color(if report.ok { theme::ACCENT2 } else { theme::DANGER }));
            ui.label(RichText::new(format!("{} errors · {} warnings", report.errors.len(), report.warnings.len())).color(theme::MUTED));
        });
        for e in report.errors.iter().take(4) { ui.label(RichText::new(format!("✗ {}", e)).color(theme::DANGER).size(11.0)); }
        for w in report.warnings.iter().take(4) { ui.label(RichText::new(format!("! {}", w)).color(theme::WARN).size(11.0)); }
    });
    ui.add_space(8.0);
    egui::ScrollArea::both().auto_shrink([false, false]).show(ui, |ui| {
        egui::Grid::new("takeoff_rows").striped(true).spacing([14.0, 4.0]).show(ui, |ui| {
            for h in ["ID", "Type", "Name", "Layer", "Material", "Phase", "Vol m³", "Floor m²", "Wall m²", "Concrete m³", "Bricks", "Rebar kg", "Cost IDR"] {
                ui.label(RichText::new(h).strong().color(theme::MUTED).size(11.0));
            }
            ui.end_row();
            for r in &app.takeoff.rows {
                ui.label(RichText::new(&r.id).monospace().size(11.0).color(theme::MUTED));
                ui.label(RichText::new(&r.kind).size(11.0).color(theme::ACCENT));
                ui.label(RichText::new(&r.name).size(11.0));
                ui.label(RichText::new(&r.layer).size(11.0).color(theme::MUTED));
                ui.label(RichText::new(r.material.as_deref().unwrap_or("-")).size(11.0));
                ui.label(RichText::new(&r.phase).size(11.0));
                ui.label(RichText::new(format!("{:.3}", r.volume_m3)).monospace().size(11.0));
                ui.label(RichText::new(format!("{:.2}", r.floor_area_m2)).monospace().size(11.0));
                ui.label(RichText::new(format!("{:.2}", r.wall_area_m2)).monospace().size(11.0));
                ui.label(RichText::new(format!("{:.3}", r.concrete_m3)).monospace().size(11.0));
                ui.label(RichText::new(format!("{}", r.bricks)).monospace().size(11.0));
                ui.label(RichText::new(format!("{:.1}", r.rebar_kg)).monospace().size(11.0));
                ui.label(RichText::new(format_idr(r.cost_idr)).monospace().size(11.0).color(theme::WARN));
                ui.end_row();
            }
        });
    });
}

pub fn layers(app: &mut SelmApp, ui: &mut egui::Ui) {
    ui.horizontal(|ui| {
        ui.heading("Layers");
        ui.label(RichText::new(format!("· {} layers · {} elements", app.design.layers.len(), app.design.elements.len())).color(theme::MUTED));
        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
            if ui.button("Show all").clicked() { for v in app.layers_visible.values_mut() { *v = true; } }
            if ui.button("Hide all").clicked() { for v in app.layers_visible.values_mut() { *v = false; } }
        });
    });
    ui.add_space(6.0);
    let counts = unique_layers(&app.design);
    let mut names: Vec<String> = app.design.layers.keys().cloned().collect();
    for (n, _) in &counts { if !names.contains(n) { names.push(n.clone()); } }
    names.sort();
    egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
        for name in names {
            let count = counts.iter().find(|(n, _)| *n == name).map(|(_, c)| *c).unwrap_or(0);
            let color = app.design.layers.get(&name).map(|l| theme::hex_color(&l.color)).unwrap_or(theme::MUTED);
            let visible = *app.layers_visible.get(&name).unwrap_or(&true);
            egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(6).inner_margin(egui::Margin::symmetric(10, 6)).show(ui, |ui| {
                ui.horizontal(|ui| {
                    let mut v = visible;
                    if ui.checkbox(&mut v, "").changed() { app.layers_visible.insert(name.clone(), v); }
                    let (rect, _) = ui.allocate_exact_size(egui::vec2(18.0, 18.0), egui::Sense::hover());
                    ui.painter().rect_filled(rect, 3.0, color);
                    ui.painter().rect_stroke(rect, 3.0, Stroke::new(1.0_f32, theme::BORDER), StrokeKind::Inside);
                    ui.label(RichText::new(&name).strong().color(if visible { theme::TEXT } else { theme::MUTED }));
                    ui.label(RichText::new(format!("{} elements", count)).size(11.0).color(theme::MUTED));
                    ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                        ui.label(RichText::new(app.design.layers.get(&name).map(|l| l.color.clone()).unwrap_or_default()).monospace().size(11.0).color(theme::MUTED));
                    });
                });
            });
            ui.add_space(4.0);
        }
    });
}

pub fn inspector(app: &mut SelmApp, ui: &mut egui::Ui) {
    ui.horizontal(|ui| {
        ui.heading("Inspector");
        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
            if !app.selected_indices().is_empty() && ui.button("Deselect").clicked() { app.clear_selection(); }
        });
    });
    ui.add_space(6.0);
    egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
        ui.set_min_width(ui.available_width());
        let sel_idxs = app.selected_indices();
        if sel_idxs.len() > 1 {
            egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
                ui.label(RichText::new(format!("{} elements selected", sel_idxs.len())).heading());
                ui.label(RichText::new("Shift+click to add/remove · drag vertex handles in 2D Plan · Del / duplicate / move apply to all").color(theme::MUTED).size(11.0));
                ui.add_space(4.0);
                let mut make_primary: Option<usize> = None;
                for &i in sel_idxs.iter().take(40) {
                    if let Some(el) = app.design.elements.get(i) {
                        if ui.selectable_label(app.selected == Some(i), format!("{} · {}", el.kind, el.name)).clicked() { make_primary = Some(i); }
                    }
                }
                if let Some(i) = make_primary { app.selected = Some(i); app.sync_edit_buffers(); }
                ui.add_space(4.0);
                ui.horizontal(|ui| {
                    if ui.button("Delete all").clicked() { app.delete_selected(); }
                    if ui.button("Duplicate all").clicked() { app.duplicate_selected(); }
                    if ui.button("Move +100").clicked() { app.move_selected(100.0, 0.0); }
                });
            });
        } else if let Some(i) = app.selected {
            if let Some(el) = app.design.elements.get(i).cloned() {
                let color = scene::element_color(&app.design, &el);
                egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
                    ui.horizontal(|ui| {
                        let (rect, _) = ui.allocate_exact_size(egui::vec2(22.0, 22.0), egui::Sense::hover());
                        ui.painter().rect_filled(rect, 4.0, color);
                        ui.label(RichText::new(&el.name).heading());
                    });
                    ui.add_space(4.0);
                    egui::Grid::new("inspector_meta").num_columns(2).spacing([18.0, 4.0]).show(ui, |ui| {
                        for (k, v) in [
                            ("ID", el.id.clone()), ("Type", el.kind.clone()), ("Layer", el.layer.clone()),
                            ("Material", el.material.clone().unwrap_or_else(|| "-".into())),
                            ("Solids", format!("{}", el.solids.len())),
                            ("Faces", format!("{}", el.solids.iter().map(|s| s.faces.len()).sum::<usize>())),
                            ("Volume", format!("{:.4} m³", el.solids.iter().map(solid_volume).sum::<f64>() / 1e9)),
                        ] {
                            ui.label(RichText::new(k).color(theme::MUTED).size(11.0));
                            ui.label(RichText::new(v).monospace().size(11.0));
                            ui.end_row();
                        }
                    });
                });
                ui.add_space(8.0);
                ui.label(RichText::new("EDIT PROPERTIES").size(10.0).color(theme::MUTED));
                egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(6).inner_margin(egui::Margin::same(10)).show(ui, |ui| {
                    ui.set_min_width(ui.available_width());
                    egui::Grid::new("edit_props").num_columns(2).spacing([10.0, 4.0]).show(ui, |ui| {
                        ui.label(RichText::new("Name").color(theme::MUTED).size(11.0));
                        ui.add(egui::TextEdit::singleline(&mut app.edit_name).desired_width(180.0));
                        ui.end_row();
                        ui.label(RichText::new("Layer").color(theme::MUTED).size(11.0));
                        let layers: Vec<String> = app.design.layers.keys().cloned().collect();
                        egui::ComboBox::from_id_salt("edit_layer").selected_text(app.edit_layer.clone()).show_ui(ui, |ui| {
                            for l in &layers { ui.selectable_value(&mut app.edit_layer, l.clone(), l); }
                        });
                        ui.end_row();
                        ui.label(RichText::new("Material").color(theme::MUTED).size(11.0));
                        let mut mats: Vec<String> = vec!["-".into()];
                        mats.extend(app.design.materials.keys().cloned());
                        egui::ComboBox::from_id_salt("edit_material").selected_text(app.edit_material.clone()).show_ui(ui, |ui| {
                            for m in &mats { ui.selectable_value(&mut app.edit_material, m.clone(), m); }
                        });
                        ui.end_row();
                        for (k, v) in app.edit_params.iter_mut() {
                            ui.label(RichText::new(k.clone()).color(theme::MUTED).size(11.0));
                            ui.add(egui::TextEdit::singleline(v).desired_width(180.0));
                            ui.end_row();
                        }
                    });
                    ui.add_space(4.0);
                    ui.horizontal(|ui| {
                        if ui.button("Apply changes").clicked() { app.apply_edit(); }
                        if ui.button("Reset").clicked() { app.sync_edit_buffers(); }
                    });
                    ui.label(RichText::new("Apply rebuilds solids from params and recomputes takeoff + verify (undoable).").color(theme::MUTED).size(10.0));
                });
                ui.add_space(8.0);
                ui.horizontal(|ui| {
                    if ui.button("Focus 2D").clicked() {
                        if let Some((min, max)) = scene::element_bounds_2d(&el) {
                            app.cam2d.center = [(min[0] + max[0]) / 2.0, (min[1] + max[1]) / 2.0];
                            app.cam2d.scale = (app.cam2d.scale * 1.6).min(2.0);
                            app.tab = Tab::Plan;
                        }
                    }
                    if ui.button("Focus 3D").clicked() {
                        if let Some((min, max)) = scene::element_bounds_2d(&el) {
                            app.cam3d.target = [(min[0] + max[0]) / 2.0, (min[1] + max[1]) / 2.0, 1200.0];
                            app.cam3d.dist = ((max[0] - min[0]).max(max[1] - min[1]) * 2.2).max(4000.0);
                            app.tab = Tab::Model;
                        }
                    }
                });
                ui.add_space(8.0);
                ui.label(RichText::new("PARAMS").size(10.0).color(theme::MUTED));
                let pretty = serde_json::to_string_pretty(&el.params).unwrap_or_default();
                egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(6).inner_margin(egui::Margin::same(10)).show(ui, |ui| {
                    ui.set_min_width(ui.available_width());
                    ui.add(egui::Label::new(RichText::new(pretty).monospace().size(11.0).color(theme::TEXT)).selectable(true));
                });
                ui.add_space(8.0);
                ui.label(RichText::new("SOLIDS").size(10.0).color(theme::MUTED));
                for (si, s) in el.solids.iter().enumerate().take(6) {
                    ui.label(RichText::new(format!("solid {} · {} vertices · {} faces · {:.4} m³", si, s.vertices.len(), s.faces.len(), solid_volume(s) / 1e9)).monospace().size(11.0).color(theme::MUTED));
                }
                if el.solids.len() > 6 { ui.label(RichText::new(format!("… {} more solids", el.solids.len() - 6)).size(11.0).color(theme::MUTED)); }
            }
        } else {
            egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(14)).show(ui, |ui| {
                ui.label(RichText::new("No element selected").strong());
                ui.label(RichText::new("Click an element in 2D Plan or 3D Model to inspect its parameters, solids and quantities.").color(theme::MUTED).size(12.0));
            });
        }
        ui.add_space(12.0);
        ui.label(RichText::new("DESIGN").size(10.0).color(theme::MUTED));
        egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
            egui::Grid::new("design_meta").num_columns(2).spacing([18.0, 4.0]).show(ui, |ui| {
                for (k, v) in [
                    ("Name", app.design.name.clone()), ("ID", app.design.id.clone()), ("Units", app.design.units.clone()),
                    ("Version", format!("{}", app.design.version)), ("Elements", format!("{}", app.design.elements.len())),
                    ("Layers", format!("{}", app.design.layers.len())), ("Materials", format!("{}", app.design.materials.len())),
                    ("Hash", app.design.hash().chars().take(16).collect::<String>()),
                ] {
                    ui.label(RichText::new(k).color(theme::MUTED).size(11.0));
                    ui.label(RichText::new(v).monospace().size(11.0));
                    ui.end_row();
                }
            });
        });
    });
}

pub fn nano(app: &mut SelmApp, ui: &mut egui::Ui) {
    ui.horizontal(|ui| {
        ui.heading("SELM-Nano");
        ui.label(RichText::new("· grammar-masked neural DSL generator").color(theme::MUTED));
    });
    ui.add_space(6.0);
    egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
        if let Some(m) = &app.nano {
            ui.label(RichText::new(format!("Model loaded · {} params · vocab {} · context {} · emb {} · hidden {}", m.param_count(), m.vocab.len(), m.config.context, m.config.emb_dim, m.config.hidden_dim)).color(theme::ACCENT2).size(12.0));
            ui.label(RichText::new(&app.nano_path).color(theme::MUTED).size(10.0).monospace());
        } else {
            ui.label(RichText::new("Model not loaded — set SELM_JS_DIR or run from the deterministic/ tree").color(theme::WARN));
        }
    });
    ui.add_space(8.0);
    ui.horizontal_wrapped(|ui| {
        ui.label("Lines");
        ui.add(egui::Slider::new(&mut app.nano_lines, 1..=30));
        ui.label("Seed");
        ui.add(egui::DragValue::new(&mut app.nano_seed).range(1..=99999));
        ui.label("Command");
        egui::ComboBox::from_id_salt("nano_cmd").selected_text(app.nano_command.clone()).show_ui(ui, |ui| {
            ui.selectable_value(&mut app.nano_command, "ANY".to_string(), "ANY");
            for c in selm_nano::COMMAND_NAMES { ui.selectable_value(&mut app.nano_command, c.to_string(), *c); }
        });
        if ui.add_enabled(app.nano.is_some(), egui::Button::new("Generate DSL")).clicked() { app.run_nano(); }
        if ui.add_enabled(!app.nano_output.is_empty(), egui::Button::new("Apply to Design")).clicked() { app.apply_nano(); }
        if ui.add_enabled(app.nano.is_some(), egui::Button::new("Eval Held-out")).clicked() { app.eval_nano(); }
    });
    if !app.nano_stats.is_empty() {
        ui.add_space(4.0);
        ui.label(RichText::new(&app.nano_stats).color(theme::ACCENT).monospace().size(12.0));
    }
    if !app.eval_summary.is_empty() {
        ui.label(RichText::new(&app.eval_summary).color(theme::ACCENT2).monospace().size(11.0));
    }
    ui.add_space(8.0);
    if !app.nano_result_lines.is_empty() {
        egui::ScrollArea::vertical().max_height(260.0).auto_shrink([false, false]).show(ui, |ui| {
            for (text, source) in &app.nano_result_lines {
                let (badge, col) = if source == "nano" { ("NANO", theme::ACCENT2) } else { ("FALLBACK", theme::WARN) };
                egui::Frame::new().fill(theme::PANEL2).corner_radius(4).inner_margin(egui::Margin::symmetric(8, 4)).show(ui, |ui| {
                    ui.horizontal(|ui| {
                        ui.label(RichText::new(badge).size(9.0).strong().color(col));
                        ui.label(RichText::new(text).monospace().size(11.0).color(theme::TEXT));
                    });
                });
            }
        });
    }
    ui.add_space(8.0);
    ui.label(RichText::new("RAW DSL OUTPUT").size(10.0).color(theme::MUTED));
    egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(6).inner_margin(egui::Margin::same(10)).show(ui, |ui| {
        ui.add(egui::TextEdit::multiline(&mut app.nano_output).font(egui::TextStyle::Monospace).desired_rows(8).desired_width(f32::INFINITY).frame(false));
    });
}

pub fn files(app: &mut SelmApp, ui: &mut egui::Ui) {
    ui.horizontal(|ui| {
        ui.heading("Files & Export");
        ui.label(RichText::new("· unified CAD/BIM exchange").color(theme::MUTED));
    });
    ui.add_space(6.0);
    egui::ScrollArea::vertical().auto_shrink([false, false]).show(ui, |ui| {
        egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
            ui.label(RichText::new("OPEN DESIGN").size(10.0).color(theme::MUTED));
            ui.horizontal(|ui| {
                ui.add(egui::TextEdit::singleline(&mut app.open_path_input).desired_width(420.0).hint_text("path to .json / .selm / .dxf / .dwg / .skp"));
                if ui.button("Open").clicked() {
                    let p = app.open_path_input.clone();
                    app.open_path(&p);
                }
                if ui.button("Save JSON").clicked() { app.save_json(); }
            });
            ui.horizontal(|ui| {
                if ui.button("Demo House").clicked() {
                    app.design = selm_core::parametric::demo_design();
                    app.design_path = None;
                    app.reset_for_design();
                    app.toast("Loaded demo house (38 elements)");
                }
                if ui.button("752 High St · 9 Apartments").clicked() {
                    let (d, _) = selm_core::bench752::build_apartment_design();
                    app.design = d;
                    app.design_path = None;
                    app.reset_for_design();
                    app.toast("Loaded 752 High St benchmark (108 elements)");
                }
            });
            ui.label(RichText::new("DWG and SKP open/export through the Node recovery bridge (AutoCAD ↔ SketchUp interop).").size(11.0).color(theme::MUTED));
        });
        ui.add_space(8.0);
        egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
            ui.label(RichText::new("EXPORT").size(10.0).color(theme::MUTED));
            ui.horizontal(|ui| {
                ui.label("Folder");
                ui.add(egui::TextEdit::singleline(&mut app.export_dir).desired_width(360.0));
            });
            ui.add_space(4.0);
            ui.horizontal_wrapped(|ui| {
                for (label, fmt) in [
                    ("DXF", "dxf"), ("DWG", "dwg"), ("SKP", "skp"), ("GLB", "glb"), ("OBJ", "obj"), ("STL", "stl"),
                    ("IFC4", "ifc"), ("DAE", "dae"), ("SVG Plan", "svg"), ("PNG Plan", "png"), ("PDF Plot (A3)", "pdf"), ("JSON", "json"), ("DSL", "dsl"),
                    ("Walkthrough HTML", "walkthrough.html"), ("Takeoff CSV", "takeoff.csv"),
                ] {
                    if ui.button(label).clicked() { app.export(fmt); }
                }
            });
            ui.add_space(4.0);
            ui.label(RichText::new("DXF is strict AC1015 R2000 with handles, subclass markers and SELM-META round-trip metadata. GLB/IFC4/DAE/OBJ/STL are generated natively in Rust.").size(11.0).color(theme::MUTED));
        });
        ui.add_space(8.0);
        if !app.exported.is_empty() {
            egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
                ui.label(RichText::new("EXPORTED THIS SESSION").size(10.0).color(theme::MUTED));
                for e in app.exported.iter().rev() {
                    ui.label(RichText::new(e).monospace().size(11.0).color(theme::ACCENT2));
                }
            });
        }
        ui.add_space(8.0);
        egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::same(12)).show(ui, |ui| {
            ui.label(RichText::new("ABOUT").size(10.0).color(theme::MUTED));
            ui.label(RichText::new("SELM Deterministic 1.10.0 · native Rust CAD/BIM engine").strong());
            ui.label(RichText::new("Unified AutoCAD + SketchUp workspace: 2D plan, 3D orbit, first-person walkthrough, quantity takeoff, layers, inspector, nano AI and multi-format exchange.").size(11.0).color(theme::MUTED));
            ui.label(RichText::new(format!("Engine dir: {}", app.engine_dir.as_ref().map(|p| p.display().to_string()).unwrap_or_else(|| "not found".into()))).monospace().size(10.0).color(theme::MUTED));
            let _ = (param_f64, param_str);
        });
    });
}

pub fn render(app: &mut SelmApp, ui: &mut egui::Ui) {
    let busy = app.render_rx.is_some();
    ui.horizontal(|ui| {
        ui.vertical(|ui| {
            ui.set_width(310.0);
            ui.heading("PBR Render");
            ui.label(RichText::new("Original SELM path tracer · Rust · CPU").size(11.0).color(theme::MUTED));
            ui.add_space(8.0);
            ui.label(RichText::new("CAMERA").size(10.0).color(theme::MUTED));
            ui.horizontal(|ui| {
                ui.selectable_value(&mut app.render_camera, "exterior".into(), "Exterior");
                ui.selectable_value(&mut app.render_camera, "interior".into(), "Interior");
            });
            ui.add_space(6.0);
            ui.label(RichText::new("RESOLUTION").size(10.0).color(theme::MUTED));
            ui.horizontal(|ui| {
                for (w, h) in [(640u32, 360u32), (960, 540), (1280, 720)] {
                    let sel = app.render_width == w && app.render_height == h;
                    if ui.selectable_label(sel, format!("{}×{}", w, h)).clicked() { app.render_width = w; app.render_height = h; }
                }
            });
            ui.add_space(6.0);
            egui::Grid::new("render_params").num_columns(2).spacing([8.0, 5.0]).show(ui, |ui| {
                ui.label(RichText::new("Samples").size(11.0).color(theme::MUTED));
                ui.add(egui::Slider::new(&mut app.render_spp, 4..=128).logarithmic(true));
                ui.end_row();
                ui.label(RichText::new("Bounces").size(11.0).color(theme::MUTED));
                ui.add(egui::Slider::new(&mut app.render_bounces, 1..=6));
                ui.end_row();
                ui.label(RichText::new("Exposure").size(11.0).color(theme::MUTED));
                ui.add(egui::Slider::new(&mut app.render_exposure, 0.4..=3.0));
                ui.end_row();
                ui.label(RichText::new("Sun hour").size(11.0).color(theme::MUTED));
                ui.add(egui::Slider::new(&mut app.render_hour, 6.0..=18.0));
                ui.end_row();
            });
            ui.add_space(8.0);
            ui.horizontal(|ui| {
                if ui.add_enabled(!busy, egui::Button::new(RichText::new("Render").strong())).clicked() { app.start_render(); }
                if ui.add_enabled(!busy && app.render_rgba.is_some(), egui::Button::new("Save PNG")).clicked() { app.save_render(); }
            });
            ui.add_space(6.0);
            if busy { ui.spinner(); }
            ui.label(RichText::new(&app.render_status).size(11.0).color(if busy { theme::WARN } else { theme::ACCENT2 }));
            if !app.render_stats.is_empty() {
                ui.add_space(4.0);
                egui::Frame::new().fill(theme::PANEL2).stroke(Stroke::new(1.0_f32, theme::BORDER)).corner_radius(8).inner_margin(egui::Margin::symmetric(10, 8)).show(ui, |ui| {
                    ui.set_width(290.0);
                    ui.label(RichText::new("LAST RENDER").size(10.0).color(theme::MUTED));
                    ui.label(RichText::new(&app.render_stats).size(11.0).color(theme::TEXT));
                });
            }
            ui.add_space(8.0);
            ui.label(RichText::new("Sun NEE + sky NEE + GGX specular + Fresnel glass + procedural brick/tile/grass + bilateral denoise + ACES tonemap. Deterministic seed.").size(10.0).color(theme::MUTED));
        });
        ui.separator();
        ui.vertical(|ui| {
            let avail = ui.available_size();
            if let Some(tex) = &app.render_tex {
                let size = tex.size_vec2();
                let scale = (avail.x / size.x).min(avail.y / size.y).min(1.0);
                let sz = size * scale;
                ui.centered_and_justified(|ui| {
                    ui.add(egui::Image::new(egui::load::SizedTexture::new(tex.id(), sz)));
                });
            } else {
                ui.centered_and_justified(|ui| {
                    ui.label(RichText::new(if busy { "Rendering…" } else { "Press Render to path-trace this design" }).size(14.0).color(theme::MUTED));
                });
            }
        });
    });
}
