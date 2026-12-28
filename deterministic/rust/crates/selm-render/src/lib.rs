pub mod bvh;
pub mod env;
pub mod post;
pub mod scene;
pub mod tracer;
pub mod vec3;

use std::path::Path;

use selm_core::design::Design;

pub use env::EnvMap;
pub use post::{stats, ImageStats};
pub use scene::{build_scene, solar_position, sun_vector, Material, Scene, SceneOptions};
pub use tracer::{render_linear, CameraSpec, RenderSettings, RenderStats};

pub fn render_rgba(design: &Design, settings: &RenderSettings) -> Result<(Vec<u8>, RenderStats), String> {
    let (linear, _scene, _camera, stats) = tracer::render_linear(design, settings)?;
    let rgba = post::finish(&linear, settings.width, settings.height, settings.exposure, settings.denoise);
    Ok((rgba, stats))
}

pub fn render_png(design: &Design, settings: &RenderSettings, path: &Path) -> Result<RenderStats, String> {
    let (rgba, stats) = render_rgba(design, settings)?;
    post::write_png(path, &rgba, settings.width, settings.height)?;
    Ok(stats)
}

#[cfg(test)]
mod tests {
    use super::*;
    use selm_core::parametric::demo_design;

    #[test]
    fn solar_position_matches_js_reference() {
        let (alt, az) = solar_position("2026-06-21", -6.2, 106.8, 10.0, 7.0);
        assert!(alt > 30.0 && alt < 75.0, "altitude {alt}");
        assert!(az > 40.0 && az < 90.0, "azimuth {az}");
        let v = sun_vector(alt, az);
        assert!((v[2] - alt.to_radians().sin() as f32).abs() < 1e-5);
    }

    #[test]
    fn bvh_finds_nearest_triangle() {
        use crate::bvh::Bvh;
        use crate::scene::RTri;
        let mk = |z: f32, mat: u16| RTri {
            v0: [-100.0, -100.0, z], v1: [100.0, -100.0, z], v2: [0.0, 100.0, z],
            n: [0.0, 0.0, 1.0], mat, shadow_transparent: false,
        };
        let tris = vec![mk(500.0, 0), mk(200.0, 1), mk(800.0, 2)];
        let bvh = Bvh::build(&tris);
        let hit = bvh.intersect(&tris, [0.0, 0.0, 0.0], [0.0, 0.0, 1.0], 1e-3, 1e30).expect("hit");
        assert_eq!(hit.tri, 1);
        assert!((hit.t - 200.0).abs() < 1e-3);
        assert!(bvh.occluded(&tris, [0.0, 0.0, 0.0], [0.0, 0.0, 1.0], 1000.0));
        assert!(!bvh.occluded(&tris, [0.0, 0.0, 0.0], [0.0, 0.0, -1.0], 1000.0));
    }

    #[test]
    fn render_is_deterministic_and_non_blank() {
        let design = demo_design();
        let mut s = RenderSettings { width: 96, height: 54, spp: 4, max_bounces: 2, denoise: false, ..Default::default() };
        let (a, stats) = render_rgba(&design, &s).expect("render a");
        assert_eq!(a.len(), 96 * 54 * 4);
        assert!(stats.triangles > 100, "triangles {}", stats.triangles);
        let (b, _) = render_rgba(&design, &s).expect("render b");
        assert_eq!(a, b, "same seed must be bit-identical");
        let mut min = 255u8;
        let mut max = 0u8;
        for px in a.chunks(4) {
            let l = ((px[0] as u32 + px[1] as u32 + px[2] as u32) / 3) as u8;
            min = min.min(l);
            max = max.max(l);
        }
        assert!(max > min + 20, "image looks blank: min {min} max {max}");
        s.seed = 2;
        let (c, _) = render_rgba(&design, &s).expect("render c");
        assert_ne!(a, c, "different seed should change noise");
    }

    #[test]
    fn interior_render_works() {
        let design = demo_design();
        let s = RenderSettings { width: 64, height: 36, spp: 4, max_bounces: 2, interior: true, camera: CameraSpec::Interior, ..Default::default() };
        let (rgba, stats) = render_rgba(&design, &s).expect("interior render");
        assert!(stats.interior);
        let sum: u64 = rgba.iter().map(|&v| v as u64).sum();
        assert!(sum > 0);
    }
}
