pub type V2 = [f64; 2];
pub type V3 = [f64; 3];

pub const TAU: f64 = std::f64::consts::TAU;

pub fn deg2rad(d: f64) -> f64 { d * std::f64::consts::PI / 180.0 }
pub fn rad2deg(r: f64) -> f64 { r * 180.0 / std::f64::consts::PI }
pub fn clamp(v: f64, lo: f64, hi: f64) -> f64 { v.max(lo).min(hi) }
pub fn lerp(a: f64, b: f64, t: f64) -> f64 { a + (b - a) * t }

pub fn round(v: f64, p: i32) -> f64 {
    let m = 10f64.powi(p);
    (v * m).round() / m
}

/// Matches JS `Number(v.toFixed(p))` (exact binary-value rounding).
pub fn to_fixed(v: f64, p: i32) -> f64 {
    if !v.is_finite() { return v; }
    format!("{:.*}", p as usize, v).parse().unwrap_or(v)
}

pub fn add2(a: V2, b: V2) -> V2 { [a[0] + b[0], a[1] + b[1]] }
pub fn sub2(a: V2, b: V2) -> V2 { [a[0] - b[0], a[1] - b[1]] }
pub fn scale2(a: V2, s: f64) -> V2 { [a[0] * s, a[1] * s] }
pub fn dot2(a: V2, b: V2) -> f64 { a[0] * b[0] + a[1] * b[1] }
pub fn cross2(a: V2, b: V2) -> f64 { a[0] * b[1] - a[1] * b[0] }
pub fn len2(a: V2) -> f64 { a[0].hypot(a[1]) }
pub fn dist2(a: V2, b: V2) -> f64 { (a[0] - b[0]).hypot(a[1] - b[1]) }
pub fn norm2(a: V2) -> V2 {
    let l = len2(a);
    if l > 1e-12 { [a[0] / l, a[1] / l] } else { [0.0, 0.0] }
}
pub fn perp2(a: V2) -> V2 { [-a[1], a[0]] }

pub fn add3(a: V3, b: V3) -> V3 { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
pub fn sub3(a: V3, b: V3) -> V3 { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
pub fn scale3(a: V3, s: f64) -> V3 { [a[0] * s, a[1] * s, a[2] * s] }
pub fn dot3(a: V3, b: V3) -> f64 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
pub fn cross3(a: V3, b: V3) -> V3 {
    [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
}
pub fn len3(a: V3) -> f64 { (a[0] * a[0] + a[1] * a[1] + a[2] * a[2]).sqrt() }
pub fn dist3(a: V3, b: V3) -> f64 { len3(sub3(a, b)) }
pub fn norm3(a: V3) -> V3 {
    let l = len3(a);
    if l > 1e-12 { [a[0] / l, a[1] / l, a[2] / l] } else { [0.0, 0.0, 0.0] }
}

pub fn polygon_area(points: &[V2]) -> f64 {
    let mut s = 0.0;
    for i in 0..points.len() {
        let a = points[i];
        let b = points[(i + 1) % points.len()];
        s += a[0] * b[1] - b[0] * a[1];
    }
    s.abs() / 2.0
}

pub fn polygon_signed_area(points: &[V2]) -> f64 {
    let mut s = 0.0;
    for i in 0..points.len() {
        let a = points[i];
        let b = points[(i + 1) % points.len()];
        s += a[0] * b[1] - b[0] * a[1];
    }
    s / 2.0
}

pub fn polygon_centroid(points: &[V2]) -> V2 {
    let mut a = 0.0;
    let mut cx = 0.0;
    let mut cy = 0.0;
    for i in 0..points.len() {
        let p = points[i];
        let q = points[(i + 1) % points.len()];
        let f = p[0] * q[1] - q[0] * p[1];
        a += f;
        cx += (p[0] + q[0]) * f;
        cy += (p[1] + q[1]) * f;
    }
    if a.abs() < 1e-9 {
        let n = points.len().max(1) as f64;
        let sx: f64 = points.iter().map(|p| p[0]).sum();
        let sy: f64 = points.iter().map(|p| p[1]).sum();
        return [sx / n, sy / n];
    }
    [cx / (3.0 * a), cy / (3.0 * a)]
}

pub fn point_in_polygon(pt: V2, poly: &[V2]) -> bool {
    let mut inside = false;
    let n = poly.len();
    if n < 3 { return false; }
    let mut j = n - 1;
    for i in 0..n {
        let xi = poly[i][0]; let yi = poly[i][1];
        let xj = poly[j][0]; let yj = poly[j][1];
        let hit = ((yi > pt[1]) != (yj > pt[1])) && (pt[0] < (xj - xi) * (pt[1] - yi) / (yj - yi) + xi);
        if hit { inside = !inside; }
        j = i;
    }
    inside
}

pub fn rotate2(pt: V2, angle_rad: f64, origin: V2) -> V2 {
    let c = angle_rad.cos();
    let s = angle_rad.sin();
    let x = pt[0] - origin[0];
    let y = pt[1] - origin[1];
    [origin[0] + x * c - y * s, origin[1] + x * s + y * c]
}

pub struct PointOnSegment { pub on: bool, pub t: f64, pub dist: f64 }

pub fn point_on_segment(pt: V2, a: V2, b: V2, tol: f64) -> PointOnSegment {
    let ab = sub2(b, a);
    let ap = sub2(pt, a);
    let l = len2(ab);
    if l < 1e-9 {
        let d = dist2(pt, a);
        return PointOnSegment { on: d <= tol, t: 0.0, dist: d };
    }
    let t = dot2(ap, ab) / (l * l);
    let proj = add2(a, scale2(ab, clamp(t, 0.0, 1.0)));
    let d = dist2(pt, proj);
    PointOnSegment { on: d <= tol && t >= -tol && t <= 1.0 + tol, t, dist: d }
}

pub fn segment_intersection(a: V2, b: V2, c: V2, d: V2) -> Option<V2> {
    let r = sub2(b, a);
    let s = sub2(d, c);
    let denom = cross2(r, s);
    if denom.abs() < 1e-12 { return None; }
    let t = cross2(sub2(c, a), s) / denom;
    let u = cross2(sub2(c, a), r) / denom;
    if !(0.0..=1.0).contains(&t) || !(0.0..=1.0).contains(&u) { return None; }
    Some(add2(a, scale2(r, t)))
}

pub fn triangulate(polygon: &[V2]) -> Vec<[usize; 3]> {
    let pts: Vec<V2> = polygon.to_vec();
    let n = pts.len();
    if n < 3 { return vec![]; }
    if n == 3 { return vec![[0, 1, 2]]; }
    let ccw = polygon_signed_area(&pts) > 0.0;
    let mut idx: Vec<usize> = (0..n).collect();
    if !ccw { idx.reverse(); }
    let mut tris = Vec::new();
    let mut guard = 0;
    while idx.len() > 3 && guard < n * n + 10 {
        guard += 1;
        let mut clipped = false;
        for i in 0..idx.len() {
            let i0 = idx[(i + idx.len() - 1) % idx.len()];
            let i1 = idx[i];
            let i2 = idx[(i + 1) % idx.len()];
            let a = pts[i0]; let b = pts[i1]; let c = pts[i2];
            if cross2(sub2(b, a), sub2(c, b)) <= 1e-9 { continue; }
            let mut contains = false;
            for &j in &idx {
                if j == i0 || j == i1 || j == i2 { continue; }
                let p = pts[j];
                let d1 = cross2(sub2(b, a), sub2(p, a));
                let d2 = cross2(sub2(c, b), sub2(p, b));
                let d3 = cross2(sub2(a, c), sub2(p, c));
                if d1 >= -1e-9 && d2 >= -1e-9 && d3 >= -1e-9 { contains = true; break; }
            }
            if contains { continue; }
            tris.push([i0, i1, i2]);
            idx.remove(i);
            clipped = true;
            break;
        }
        if !clipped { break; }
    }
    if idx.len() == 3 { tris.push([idx[0], idx[1], idx[2]]); }
    tris
}

/// Mulberry32 PRNG matching the JS `seededRandom` implementation.
pub struct Rng { a: u32 }
impl Rng {
    pub fn new(seed: u32) -> Self { Rng { a: seed } }
    pub fn next(&mut self) -> f64 {
        self.a = self.a.wrapping_add(0x6d2b79f5);
        let mut t = self.a;
        t = (t ^ (t >> 15)).wrapping_mul(t | 1);
        t ^= t.wrapping_add((t ^ (t >> 7)).wrapping_mul(t | 61));
        ((t ^ (t >> 14)) as f64) / 4294967296.0
    }
}

pub fn fmt_num(v: f64, digits: i32) -> String {
    if !v.is_finite() { return "0".into(); }
    let m = 10f64.powi(digits);
    let r = (v * m).round() / m;
    if r == r.trunc() { format!("{}", r as i64) } else { format!("{}", r) }
}
