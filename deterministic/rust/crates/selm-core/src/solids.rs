use serde::{Deserialize, Serialize};
use crate::math::*;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Solid {
    pub vertices: Vec<V3>,
    pub faces: Vec<Vec<usize>>,
}

impl Solid {
    pub fn new(vertices: Vec<V3>, faces: Vec<Vec<usize>>) -> Self { Solid { vertices, faces } }
}

pub fn box_solid(x: f64, y: f64, z: f64, w: f64, d: f64, h: f64) -> Solid {
    let x2 = x + w; let y2 = y + d; let z2 = z + h;
    let vertices = vec![
        [x, y, z], [x2, y, z], [x2, y2, z], [x, y2, z],
        [x, y, z2], [x2, y, z2], [x2, y2, z2], [x, y2, z2],
    ];
    let faces = vec![
        vec![0, 3, 2, 1], vec![4, 5, 6, 7],
        vec![0, 1, 5, 4], vec![1, 2, 6, 5], vec![2, 3, 7, 6], vec![3, 0, 4, 7],
    ];
    Solid::new(vertices, faces)
}

pub fn oriented_box(x1: f64, y1: f64, x2: f64, y2: f64, z: f64, thickness: f64, height: f64) -> Solid {
    let a = [x1, y1];
    let b = [x2, y2];
    let dir = norm2(sub2(b, a));
    let perp = perp2(dir);
    let half = thickness / 2.0;
    let p0 = add2(a, scale2(perp, half));
    let p1 = add2(b, scale2(perp, half));
    let p2 = add2(b, scale2(perp, -half));
    let p3 = add2(a, scale2(perp, -half));
    let z2 = z + height;
    let vertices = vec![
        [p0[0], p0[1], z], [p1[0], p1[1], z], [p2[0], p2[1], z], [p3[0], p3[1], z],
        [p0[0], p0[1], z2], [p1[0], p1[1], z2], [p2[0], p2[1], z2], [p3[0], p3[1], z2],
    ];
    let faces = vec![
        vec![0, 1, 2, 3], vec![4, 7, 6, 5],
        vec![0, 4, 5, 1], vec![3, 2, 6, 7], vec![2, 1, 5, 6], vec![0, 3, 7, 4],
    ];
    Solid::new(vertices, faces)
}

pub fn prism(polygon: &[V2], z0: f64, z1: f64) -> Option<Solid> {
    let n = polygon.len();
    if n < 3 { return None; }
    let mut poly: Vec<V2> = polygon.to_vec();
    if polygon_signed_area(&poly) < 0.0 { poly.reverse(); }
    let tris = triangulate(&poly);
    let mut vertices: Vec<V3> = poly.iter().map(|p| [p[0], p[1], z0]).collect();
    vertices.extend(poly.iter().map(|p| [p[0], p[1], z1]));
    let mut faces: Vec<Vec<usize>> = Vec::new();
    for t in &tris { faces.push(vec![t[0], t[2], t[1]]); }
    for t in &tris { faces.push(vec![t[0] + n, t[1] + n, t[2] + n]); }
    for i in 0..n {
        let j = (i + 1) % n;
        faces.push(vec![i, j, j + n, i + n]);
    }
    Some(Solid::new(vertices, faces))
}

pub fn cylinder(x: f64, y: f64, z: f64, r: f64, h: f64, segments: usize) -> Option<Solid> {
    let mut poly = Vec::with_capacity(segments);
    for i in 0..segments {
        let a = (i as f64 / segments as f64) * TAU;
        poly.push([x + a.cos() * r, y + a.sin() * r]);
    }
    prism(&poly, z, z + h)
}

pub fn cone(x: f64, y: f64, z: f64, r: f64, h: f64, segments: usize) -> Solid {
    let mut vertices: Vec<V3> = Vec::with_capacity(segments + 1);
    for i in 0..segments {
        let a = (i as f64 / segments as f64) * TAU;
        vertices.push([x + a.cos() * r, y + a.sin() * r, z]);
    }
    vertices.push([x, y, z + h]);
    let mut faces: Vec<Vec<usize>> = Vec::new();
    for i in 0..segments {
        let j = (i + 1) % segments;
        faces.push(vec![i, j, segments]);
    }
    faces.push((0..segments).rev().collect());
    Solid::new(vertices, faces)
}

pub fn transform_solid(solid: &Solid, dx: f64, dy: f64, dz: f64, rot_z: f64, scale: f64, origin: V2) -> Solid {
    let c = rot_z.cos();
    let s = rot_z.sin();
    let vertices = solid.vertices.iter().map(|[x, y, z]| {
        let px = (x - origin[0]) * scale;
        let py = (y - origin[1]) * scale;
        [
            round(origin[0] + px * c - py * s + dx, 4),
            round(origin[1] + px * s + py * c + dy, 4),
            round(z * scale + dz, 4),
        ]
    }).collect();
    Solid::new(vertices, solid.faces.clone())
}

#[derive(Clone, Copy, Debug)]
pub struct Bounds { pub min: V3, pub max: V3, pub w: f64, pub d: f64, pub h: f64 }

pub fn solid_bounds(solid: &Solid) -> Bounds {
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    for v in &solid.vertices {
        for i in 0..3 {
            if v[i] < min[i] { min[i] = v[i]; }
            if v[i] > max[i] { max[i] = v[i]; }
        }
    }
    Bounds { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] }
}

pub fn solids_bounds(solids: &[Solid]) -> Bounds {
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    for s in solids {
        let b = solid_bounds(s);
        for i in 0..3 {
            if b.min[i] < min[i] { min[i] = b.min[i]; }
            if b.max[i] > max[i] { max[i] = b.max[i]; }
        }
    }
    Bounds { min, max, w: max[0] - min[0], d: max[1] - min[1], h: max[2] - min[2] }
}

pub fn solid_volume(solid: &Solid) -> f64 {
    let mut vol = 0.0;
    for face in &solid.faces {
        if face.len() < 3 { continue; }
        let a = solid.vertices[face[0]];
        for i in 1..face.len() - 1 {
            let b = solid.vertices[face[i]];
            let c = solid.vertices[face[i + 1]];
            vol += (a[0] * (b[1] * c[2] - b[2] * c[1])
                - a[1] * (b[0] * c[2] - b[2] * c[0])
                + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6.0;
        }
    }
    vol.abs()
}

pub fn solid_to_triangles(solid: &Solid) -> Vec<[V3; 3]> {
    let mut tris = Vec::new();
    for face in &solid.faces {
        for i in 1..face.len().saturating_sub(1) {
            tris.push([solid.vertices[face[0]], solid.vertices[face[i]], solid.vertices[face[i + 1]]]);
        }
    }
    tris
}
