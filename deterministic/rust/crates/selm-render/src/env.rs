use std::fs::File;
use std::path::Path;

use crate::vec3::*;

/// Equirectangular environment map (latitude-longitude, +Z up, u=0.5 at +X, v=0 at zenith).
pub struct EnvMap {
    pub w: usize,
    pub h: usize,
    pub pixels: Vec<V3>,
    pub cdf: Vec<f64>,
    pub total: f64,
}

impl std::fmt::Debug for EnvMap {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.debug_struct("EnvMap").field("w", &self.w).field("h", &self.h).field("total", &self.total).finish()
    }
}

impl EnvMap {
    pub fn from_png(path: &Path) -> Result<EnvMap, String> {
        let file = File::open(path).map_err(|e| format!("open {}: {e}", path.display()))?;
        let mut dec = png::Decoder::new(std::io::BufReader::new(file));
        dec.set_transformations(png::Transformations::EXPAND | png::Transformations::STRIP_16);
        let mut reader = dec.read_info().map_err(|e| format!("png {}: {e}", path.display()))?;
        let mut buf = vec![0u8; reader.output_buffer_size()];
        let info = reader.next_frame(&mut buf).map_err(|e| format!("png frame {}: {e}", path.display()))?;
        let w = info.width as usize;
        let h = info.height as usize;
        if w < 2 || h < 2 { return Err("env map too small".into()); }
        let channels = match info.color_type {
            png::ColorType::Rgb => 3,
            png::ColorType::Rgba => 4,
            png::ColorType::Grayscale => 1,
            png::ColorType::GrayscaleAlpha => 2,
            other => return Err(format!("unsupported env color type {:?}", other)),
        };
        let data = &buf[..info.buffer_size()];
        let mut pixels = Vec::with_capacity(w * h);
        for i in 0..w * h {
            let o = i * channels;
            let (r, g, b) = match channels {
                1 => (data[o], data[o], data[o]),
                2 => (data[o], data[o], data[o]),
                3 => (data[o], data[o + 1], data[o + 2]),
                _ => (data[o], data[o + 1], data[o + 2]),
            };
            let lin = |v: u8| (v as f32 / 255.0).powf(2.2);
            pixels.push([lin(r), lin(g), lin(b)]);
        }
        let mut cdf = Vec::with_capacity(w * h);
        let mut acc = 0.0f64;
        for y in 0..h {
            let theta = std::f64::consts::PI * (y as f64 + 0.5) / h as f64;
            let sin_t = theta.sin();
            for x in 0..w {
                let p = pixels[y * w + x];
                let lum = 0.2126 * p[0] as f64 + 0.7152 * p[1] as f64 + 0.0722 * p[2] as f64;
                acc += lum * sin_t;
                cdf.push(acc);
            }
        }
        let total = acc / (w * h) as f64;
        if total <= 0.0 { return Err("env map is completely black".into()); }
        Ok(EnvMap { w, h, pixels, cdf, total })
    }

    pub fn sample(&self, rd: V3) -> V3 {
        let d = norm(rd);
        let u = (d[1].atan2(d[0]) / std::f32::consts::TAU + 0.5).rem_euclid(1.0);
        let v = d[2].clamp(-1.0, 1.0).acos() / std::f32::consts::PI;
        let fx = u * self.w as f32 - 0.5;
        let fy = v * self.h as f32 - 0.5;
        let x0 = fx.floor() as i32;
        let y0 = fy.floor() as i32;
        let tx = fx - x0 as f32;
        let ty = fy - y0 as f32;
        let at = |x: i32, y: i32| -> V3 {
            let xx = x.rem_euclid(self.w as i32) as usize;
            let yy = y.clamp(0, self.h as i32 - 1) as usize;
            self.pixels[yy * self.w + xx]
        };
        let c00 = at(x0, y0);
        let c10 = at(x0 + 1, y0);
        let c01 = at(x0, y0 + 1);
        let c11 = at(x0 + 1, y0 + 1);
        let top = mix(c00, c10, tx);
        let bot = mix(c01, c11, tx);
        mix(top, bot, ty)
    }

    /// Importance-sample a direction proportional to luminance * sin(theta).
    /// Returns (direction, radiance, pdf per steradian).
    pub fn sample_importance(&self, rng: &mut Rng) -> (V3, V3, f32) {
        let target = rng.f32() as f64 * self.cdf[self.cdf.len() - 1];
        let idx = self.cdf.partition_point(|&c| c < target).min(self.cdf.len() - 1);
        let x = idx % self.w;
        let y = idx / self.w;
        let u = (x as f32 + rng.f32()) / self.w as f32;
        let v = (y as f32 + rng.f32()) / self.h as f32;
        let phi = std::f32::consts::TAU * (u - 0.5);
        let theta = std::f32::consts::PI * v;
        let st = theta.sin();
        let dir = [st * phi.cos(), st * phi.sin(), theta.cos()];
        let rad = self.sample(dir);
        let lum = 0.2126 * rad[0] + 0.7152 * rad[1] + 0.0722 * rad[2];
        let pdf = if lum > 1e-8 { lum as f64 / (self.total * 2.0 * std::f64::consts::PI * std::f64::consts::PI) } else { 0.0 };
        (dir, rad, pdf as f32)
    }
}
