use std::fs::File;
use std::io::BufWriter;
use std::path::Path;

#[inline]
fn luminance(c: [f32; 3]) -> f32 { 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] }

fn denoise_bilateral(linear: &[f32], w: usize, h: usize) -> Vec<f32> {
    let mut out = vec![0.0f32; linear.len()];
    let sigma_s = 2.0f32;
    let inv_2ss = 1.0 / (2.0 * sigma_s * sigma_s);
    let radius: i32 = 2;
    for y in 0..h {
        for x in 0..w {
            let o = (y * w + x) * 3;
            let c0 = [linear[o].min(16.0), linear[o + 1].min(16.0), linear[o + 2].min(16.0)];
            let l0 = luminance(c0);
            let sigma_c = 0.16 + 0.3 * l0;
            let inv_2sc = 1.0 / (2.0 * sigma_c * sigma_c);
            let mut sum = [0.0f32; 3];
            let mut wsum = 0.0f32;
            for dy in -radius..=radius {
                let yy = y as i32 + dy;
                if yy < 0 || yy >= h as i32 { continue; }
                for dx in -radius..=radius {
                    let xx = x as i32 + dx;
                    if xx < 0 || xx >= w as i32 { continue; }
                    let oo = ((yy as usize) * w + (xx as usize)) * 3;
                    let c = [linear[oo].min(16.0), linear[oo + 1].min(16.0), linear[oo + 2].min(16.0)];
                    let l = luminance(c);
                    let ds = (dx * dx + dy * dy) as f32;
                    let dl = l - l0;
                    let wt = (-ds * inv_2ss - dl * dl * inv_2sc).exp();
                    sum[0] += c[0] * wt; sum[1] += c[1] * wt; sum[2] += c[2] * wt;
                    wsum += wt;
                }
            }
            let inv = if wsum > 0.0 { 1.0 / wsum } else { 1.0 };
            out[o] = sum[0] * inv;
            out[o + 1] = sum[1] * inv;
            out[o + 2] = sum[2] * inv;
        }
    }
    out
}

#[derive(Clone, Copy, Debug, Default)]
pub struct ImageStats {
    pub mean_lum: f32,
    pub std_lum: f32,
    pub clipped_high: f32,
    pub crushed_low: f32,
}

/// Luminance statistics of the tonemapped sRGB image (luminance in 0..1).
pub fn stats(linear: &[f32], exposure: f32) -> ImageStats {
    let n = linear.len() / 3;
    if n == 0 { return ImageStats::default(); }
    let mut sum = 0.0f64;
    let mut sum2 = 0.0f64;
    let mut high = 0usize;
    let mut low = 0usize;
    for i in 0..n {
        let o = i * 3;
        let r = aces(linear[o] * exposure).powf(1.0 / 2.2);
        let g = aces(linear[o + 1] * exposure).powf(1.0 / 2.2);
        let b = aces(linear[o + 2] * exposure).powf(1.0 / 2.2);
        let l = (0.2126 * r + 0.7152 * g + 0.0722 * b) as f64;
        sum += l;
        sum2 += l * l;
        if l > 0.97 { high += 1; }
        if l < 0.03 { low += 1; }
    }
    let mean = sum / n as f64;
    let var = (sum2 / n as f64 - mean * mean).max(0.0);
    ImageStats {
        mean_lum: mean as f32,
        std_lum: var.sqrt() as f32,
        clipped_high: high as f32 / n as f32,
        crushed_low: low as f32 / n as f32,
    }
}

#[inline]
fn aces(x: f32) -> f32 {
    let a = 2.51f32;
    let b = 0.03f32;
    let c = 2.43f32;
    let d = 0.59f32;
    let e = 0.14f32;
    ((x * (a * x + b)) / (x * (c * x + d) + e)).clamp(0.0, 1.0)
}

pub fn finish(linear: &[f32], w: u32, h: u32, exposure: f32, denoise: bool) -> Vec<u8> {
    let wu = w as usize;
    let hu = h as usize;
    let src: Vec<f32>;
    let data: &[f32] = if denoise {
        src = denoise_bilateral(linear, wu, hu);
        &src
    } else {
        linear
    };
    let mut rgba = vec![0u8; wu * hu * 4];
    for i in 0..wu * hu {
        let o = i * 3;
        let r = aces(data[o] * exposure).powf(1.0 / 2.2);
        let g = aces(data[o + 1] * exposure).powf(1.0 / 2.2);
        let b = aces(data[o + 2] * exposure).powf(1.0 / 2.2);
        let p = i * 4;
        rgba[p] = (r * 255.0 + 0.5) as u8;
        rgba[p + 1] = (g * 255.0 + 0.5) as u8;
        rgba[p + 2] = (b * 255.0 + 0.5) as u8;
        rgba[p + 3] = 255;
    }
    rgba
}

pub fn write_png(path: &Path, rgba: &[u8], w: u32, h: u32) -> Result<(), String> {
    let file = File::create(path).map_err(|e| format!("create {}: {e}", path.display()))?;
    let wtr = BufWriter::new(file);
    let mut enc = png::Encoder::new(wtr, w, h);
    enc.set_color(png::ColorType::Rgba);
    enc.set_depth(png::BitDepth::Eight);
    let mut writer = enc.write_header().map_err(|e| format!("png header: {e}"))?;
    writer.write_image_data(rgba).map_err(|e| format!("png data: {e}"))?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn stats_black_white_and_mid() {
        let black = vec![0.0f32; 3 * 100];
        let s = stats(&black, 1.0);
        assert!(s.mean_lum < 0.01 && s.crushed_low > 0.99, "{s:?}");
        let white = vec![8.0f32; 3 * 100];
        let s = stats(&white, 1.0);
        assert!(s.mean_lum > 0.97 && s.clipped_high > 0.99, "{s:?}");
        let mut mid = vec![0.0f32; 3 * 100];
        for i in 0..100 { mid[i * 3] = 0.18; mid[i * 3 + 1] = 0.18; mid[i * 3 + 2] = 0.18; }
        let s = stats(&mid, 1.0);
        assert!(s.mean_lum > 0.3 && s.mean_lum < 0.75 && s.clipped_high == 0.0 && s.crushed_low == 0.0, "{s:?}");
    }
}
