pub type V3 = [f32; 3];

#[inline] pub fn v(x: f32, y: f32, z: f32) -> V3 { [x, y, z] }
#[inline] pub fn add(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
#[inline] pub fn sub(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
#[inline] pub fn mul(a: V3, s: f32) -> V3 { [a[0] * s, a[1] * s, a[2] * s] }
#[inline] pub fn mulv(a: V3, b: V3) -> V3 { [a[0] * b[0], a[1] * b[1], a[2] * b[2]] }
#[inline] pub fn dot(a: V3, b: V3) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
#[inline] pub fn cross(a: V3, b: V3) -> V3 { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
#[inline] pub fn len(a: V3) -> f32 { dot(a, a).sqrt() }
#[inline] pub fn norm(a: V3) -> V3 { let l = len(a); if l > 1e-12 { mul(a, 1.0 / l) } else { [0.0, 0.0, 1.0] } }
#[inline] pub fn mix(a: V3, b: V3, t: f32) -> V3 { [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] }
#[inline] pub fn reflect(d: V3, n: V3) -> V3 { sub(d, mul(n, 2.0 * dot(d, n))) }
#[inline] pub fn max_comp(a: V3) -> f32 { a[0].max(a[1]).max(a[2]) }
#[inline] pub fn clamp01(x: f32) -> f32 { x.clamp(0.0, 1.0) }

pub fn refract(d: V3, n: V3, eta: f32) -> Option<V3> {
    let cosi = -dot(d, n);
    let k = 1.0 - eta * eta * (1.0 - cosi * cosi);
    if k < 0.0 { None } else { Some(norm(add(mul(d, eta), mul(n, eta * cosi - k.sqrt())))) }
}

pub fn fresnel_schlick(cos_theta: f32, f0: V3) -> V3 {
    let t = (1.0 - cos_theta.clamp(0.0, 1.0)).powi(5);
    [f0[0] + (1.0 - f0[0]) * t, f0[1] + (1.0 - f0[1]) * t, f0[2] + (1.0 - f0[2]) * t]
}

pub fn ortho_basis(n: V3) -> (V3, V3) {
    let up = if n[2].abs() < 0.9 { [0.0, 0.0, 1.0] } else { [1.0, 0.0, 0.0] };
    let t = norm(cross(up, n));
    let b = cross(n, t);
    (t, b)
}

pub struct Rng(u64);

impl Rng {
    pub fn new(seed: u64) -> Self {
        let mut r = Rng(seed.wrapping_mul(6364136223846793005).wrapping_add(1442695040888963407) | 1);
        for _ in 0..4 { r.next_u32(); }
        r
    }
    #[inline] pub fn next_u32(&mut self) -> u32 {
        let mut x = self.0;
        x ^= x << 13;
        x ^= x >> 7;
        x ^= x << 17;
        self.0 = x;
        (x >> 32) as u32
    }
    #[inline] pub fn f32(&mut self) -> f32 { (self.next_u32() as f32) * (1.0 / 4294967296.0) }
    pub fn on_disk(&mut self) -> (f32, f32) {
        let r = self.f32().sqrt();
        let a = self.f32() * std::f32::consts::TAU;
        (r * a.cos(), r * a.sin())
    }
    pub fn cosine_hemisphere(&mut self, n: V3) -> V3 {
        let (u1, u2) = (self.f32(), self.f32());
        let r = u1.sqrt();
        let phi = std::f32::consts::TAU * u2;
        let x = r * phi.cos();
        let y = r * phi.sin();
        let z = (1.0 - u1).max(0.0).sqrt();
        let (t, b) = ortho_basis(n);
        norm(add(add(mul(t, x), mul(b, y)), mul(n, z)))
    }
    pub fn ggx_half(&mut self, n: V3, roughness: f32) -> V3 {
        let a = (roughness * roughness).clamp(0.002, 1.0);
        let (u1, u2) = (self.f32(), self.f32());
        let phi = std::f32::consts::TAU * u1;
        let cos_theta = ((1.0 - u2) / (1.0 + (a * a - 1.0) * u2)).max(0.0).sqrt();
        let sin_theta = (1.0 - cos_theta * cos_theta).max(0.0).sqrt();
        let (t, b) = ortho_basis(n);
        norm(add(add(mul(t, sin_theta * phi.cos()), mul(b, sin_theta * phi.sin())), mul(n, cos_theta)))
    }
}
