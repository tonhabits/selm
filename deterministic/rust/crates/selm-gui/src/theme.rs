use egui::Color32;

pub const BG: Color32 = Color32::from_rgb(11, 15, 20);
pub const PANEL: Color32 = Color32::from_rgb(19, 24, 31);
pub const PANEL2: Color32 = Color32::from_rgb(27, 34, 44);
pub const PANEL3: Color32 = Color32::from_rgb(36, 45, 58);
pub const BORDER: Color32 = Color32::from_rgb(52, 64, 80);
pub const TEXT: Color32 = Color32::from_rgb(228, 234, 242);
pub const MUTED: Color32 = Color32::from_rgb(140, 154, 172);
pub const ACCENT: Color32 = Color32::from_rgb(56, 189, 248);
pub const ACCENT2: Color32 = Color32::from_rgb(52, 211, 153);
pub const WARN: Color32 = Color32::from_rgb(251, 191, 36);
pub const DANGER: Color32 = Color32::from_rgb(248, 113, 113);
pub const SELECT: Color32 = Color32::from_rgb(250, 204, 21);
pub const GRID: Color32 = Color32::from_rgb(30, 38, 49);
pub const GRID_MAJOR: Color32 = Color32::from_rgb(42, 53, 68);

pub fn hex_color(hex: &str) -> Color32 {
    let h = hex.trim_start_matches('#');
    let full = if h.len() == 3 {
        h.chars().flat_map(|c| [c, c]).collect::<String>()
    } else {
        format!("{:0<6}", h).chars().take(6).collect()
    };
    let r = u8::from_str_radix(&full[0..2], 16).unwrap_or(204);
    let g = u8::from_str_radix(&full[2..4], 16).unwrap_or(204);
    let b = u8::from_str_radix(&full[4..6], 16).unwrap_or(204);
    Color32::from_rgb(r, g, b)
}

pub fn with_alpha(c: Color32, a: u8) -> Color32 {
    Color32::from_rgba_unmultiplied(c.r(), c.g(), c.b(), a)
}

pub fn material_color(name: &str) -> Color32 {
    match name {
        "brick" => Color32::from_rgb(181, 101, 29),
        "concrete" => Color32::from_rgb(154, 154, 154),
        "wood" => Color32::from_rgb(139, 90, 43),
        "glass" => Color32::from_rgb(127, 179, 213),
        "steel" => Color32::from_rgb(108, 122, 137),
        "asphalt" => Color32::from_rgb(58, 58, 58),
        "grass" => Color32::from_rgb(79, 138, 79),
        "plaster" => Color32::from_rgb(232, 224, 208),
        "tile" => Color32::from_rgb(201, 111, 74),
        "water" => Color32::from_rgb(63, 143, 196),
        "fabric" => Color32::from_rgb(91, 108, 143),
        _ => Color32::from_rgb(180, 180, 180),
    }
}

pub fn layer_default_color(layer: &str) -> Color32 {
    match layer {
        "A-WALL" => Color32::from_rgb(217, 210, 197),
        "A-FLOOR" => Color32::from_rgb(154, 154, 154),
        "A-COLS" => Color32::from_rgb(108, 122, 137),
        "A-BEAM" => Color32::from_rgb(108, 122, 137),
        "A-STAIR" => Color32::from_rgb(176, 168, 154),
        "A-ROOF" => Color32::from_rgb(201, 111, 74),
        "A-DOOR" => Color32::from_rgb(139, 90, 43),
        "A-WINDOW" => Color32::from_rgb(127, 179, 213),
        "A-FURN" => Color32::from_rgb(91, 108, 143),
        "A-ANNO" => Color32::from_rgb(255, 255, 255),
        "C-ROAD" => Color32::from_rgb(58, 58, 58),
        "A-DECK" => Color32::from_rgb(139, 90, 43),
        _ => Color32::from_rgb(204, 204, 204),
    }
}

pub fn apply_theme(ctx: &egui::Context) {
    let mut visuals = egui::Visuals::dark();
    visuals.panel_fill = PANEL;
    visuals.window_fill = PANEL;
    visuals.extreme_bg_color = BG;
    visuals.faint_bg_color = PANEL2;
    visuals.code_bg_color = PANEL2;
    visuals.override_text_color = Some(TEXT);
    visuals.widgets.noninteractive.bg_fill = PANEL;
    visuals.widgets.noninteractive.bg_stroke = egui::Stroke::new(1.0_f32, BORDER);
    visuals.widgets.inactive.bg_fill = PANEL2;
    visuals.widgets.inactive.weak_bg_fill = PANEL2;
    visuals.widgets.inactive.bg_stroke = egui::Stroke::new(1.0_f32, BORDER);
    visuals.widgets.hovered.bg_fill = PANEL3;
    visuals.widgets.hovered.weak_bg_fill = PANEL3;
    visuals.widgets.hovered.bg_stroke = egui::Stroke::new(1.0_f32, ACCENT);
    visuals.widgets.active.bg_fill = Color32::from_rgb(45, 70, 95);
    visuals.widgets.active.weak_bg_fill = Color32::from_rgb(45, 70, 95);
    visuals.widgets.active.bg_stroke = egui::Stroke::new(1.0_f32, ACCENT);
    visuals.selection.bg_fill = Color32::from_rgb(38, 80, 110);
    visuals.selection.stroke = egui::Stroke::new(1.0_f32, ACCENT);
    visuals.window_stroke = egui::Stroke::new(1.0_f32, BORDER);
    visuals.window_corner_radius = egui::CornerRadius::same(8);
    visuals.menu_corner_radius = egui::CornerRadius::same(6);
    ctx.set_visuals(visuals);

    let mut style = (*ctx.style()).clone();
    style.spacing.item_spacing = egui::vec2(8.0, 6.0);
    style.spacing.button_padding = egui::vec2(10.0, 5.0);
    style.spacing.window_margin = egui::Margin::same(10);
    style.text_styles.insert(egui::TextStyle::Heading, egui::FontId::proportional(17.0));
    style.text_styles.insert(egui::TextStyle::Body, egui::FontId::proportional(13.0));
    style.text_styles.insert(egui::TextStyle::Button, egui::FontId::proportional(13.0));
    style.text_styles.insert(egui::TextStyle::Small, egui::FontId::proportional(11.0));
    style.text_styles.insert(egui::TextStyle::Monospace, egui::FontId::monospace(12.0));
    ctx.set_style(style);
}
