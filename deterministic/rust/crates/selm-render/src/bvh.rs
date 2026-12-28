use crate::scene::RTri;
use crate::vec3::*;

#[derive(Clone, Copy)]
pub struct Aabb { pub min: V3, pub max: V3 }

impl Aabb {
    pub fn empty() -> Self { Aabb { min: [f32::INFINITY; 3], max: [f32::NEG_INFINITY; 3] } }
    #[inline] pub fn grow_point(&mut self, p: V3) {
        for i in 0..3 { self.min[i] = self.min[i].min(p[i]); self.max[i] = self.max[i].max(p[i]); }
    }
    #[inline] pub fn grow_aabb(&mut self, b: &Aabb) {
        for i in 0..3 { self.min[i] = self.min[i].min(b.min[i]); self.max[i] = self.max[i].max(b.max[i]); }
    }
    #[inline] pub fn centroid(&self) -> V3 { [(self.min[0] + self.max[0]) * 0.5, (self.min[1] + self.max[1]) * 0.5, (self.min[2] + self.max[2]) * 0.5] }
    #[inline] pub fn extent(&self) -> V3 { [self.max[0] - self.min[0], self.max[1] - self.min[1], self.max[2] - self.min[2]] }
    #[inline] pub fn intersect(&self, ro: V3, inv_d: V3, tmin: f32, tmax: f32) -> bool {
        let mut t0 = tmin;
        let mut t1 = tmax;
        for i in 0..3 {
            let a = (self.min[i] - ro[i]) * inv_d[i];
            let b = (self.max[i] - ro[i]) * inv_d[i];
            let (lo, hi) = if a < b { (a, b) } else { (b, a) };
            t0 = t0.max(lo);
            t1 = t1.min(hi);
            if t0 > t1 { return false; }
        }
        true
    }
}

#[derive(Clone, Copy)]
pub struct BvhNode {
    pub aabb: Aabb,
    pub left: u32,
    pub right: u32,
    pub start: u32,
    pub count: u32,
}

pub struct Bvh {
    pub nodes: Vec<BvhNode>,
    pub order: Vec<u32>,
}

#[derive(Clone, Copy)]
pub struct Hit {
    pub t: f32,
    pub tri: u32,
    pub u: f32,
    pub v: f32,
}

fn tri_aabb(t: &RTri) -> Aabb {
    let mut b = Aabb::empty();
    b.grow_point(t.v0); b.grow_point(t.v1); b.grow_point(t.v2);
    b
}

impl Bvh {
    pub fn build(tris: &[RTri]) -> Bvh {
        let n = tris.len();
        let mut order: Vec<u32> = (0..n as u32).collect();
        let mut nodes: Vec<BvhNode> = Vec::with_capacity(n * 2);
        if n == 0 {
            nodes.push(BvhNode { aabb: Aabb::empty(), left: 0, right: 0, start: 0, count: 0 });
            return Bvh { nodes, order };
        }
        let centroids: Vec<V3> = tris.iter().map(|t| tri_aabb(t).centroid()).collect();
        let aabbs: Vec<Aabb> = tris.iter().map(tri_aabb).collect();
        build_node(&mut nodes, &mut order, &aabbs, &centroids, 0, n);
        Bvh { nodes, order }
    }

    #[inline]
    fn tri_intersect(t: &RTri, ro: V3, rd: V3, tmin: f32, tmax: f32) -> Option<(f32, f32, f32)> {
        let e1 = sub(t.v1, t.v0);
        let e2 = sub(t.v2, t.v0);
        let p = cross(rd, e2);
        let det = dot(e1, p);
        if det.abs() < 1e-9 { return None; }
        let inv = 1.0 / det;
        let tv = sub(ro, t.v0);
        let u = dot(tv, p) * inv;
        if u < 0.0 || u > 1.0 { return None; }
        let q = cross(tv, e1);
        let v = dot(rd, q) * inv;
        if v < 0.0 || u + v > 1.0 { return None; }
        let tt = dot(e2, q) * inv;
        if tt < tmin || tt > tmax { return None; }
        Some((tt, u, v))
    }

    pub fn intersect(&self, tris: &[RTri], ro: V3, rd: V3, tmin: f32, tmax: f32) -> Option<Hit> {
        if self.nodes.is_empty() || tris.is_empty() { return None; }
        let inv_d = [1.0 / if rd[0].abs() < 1e-12 { 1e-12 } else { rd[0] }, 1.0 / if rd[1].abs() < 1e-12 { 1e-12 } else { rd[1] }, 1.0 / if rd[2].abs() < 1e-12 { 1e-12 } else { rd[2] }];
        let mut stack = [0u32; 64];
        let mut sp = 0usize;
        stack[sp] = 0; sp += 1;
        let mut best: Option<Hit> = None;
        let mut best_t = tmax;
        while sp > 0 {
            sp -= 1;
            let ni = stack[sp] as usize;
            let node = &self.nodes[ni];
            if !node.aabb.intersect(ro, inv_d, tmin, best_t) { continue; }
            if node.count > 0 {
                let start = node.start as usize;
                let end = (start + node.count as usize).min(self.order.len());
                for k in start..end {
                    let ti = self.order[k];
                    if let Some((tt, u, v)) = Self::tri_intersect(&tris[ti as usize], ro, rd, tmin, best_t) {
                        if tt < best_t {
                            best_t = tt;
                            best = Some(Hit { t: tt, tri: ti, u, v });
                        }
                    }
                }
            } else {
                let l = node.left;
                let r = node.right;
                if l == r { continue; }
                let dl = self.nodes[l as usize].aabb.intersect(ro, inv_d, tmin, best_t);
                let dr = self.nodes[r as usize].aabb.intersect(ro, inv_d, tmin, best_t);
                if dl && dr {
                    if sp + 2 <= stack.len() { stack[sp] = l; sp += 1; stack[sp] = r; sp += 1; }
                } else if dl {
                    if sp < stack.len() { stack[sp] = l; sp += 1; }
                } else if dr {
                    if sp < stack.len() { stack[sp] = r; sp += 1; }
                }
            }
        }
        best
    }

    pub fn occluded(&self, tris: &[RTri], ro: V3, rd: V3, tmax: f32) -> bool {
        self.occluded_impl(tris, ro, rd, tmax, false)
    }

    pub fn occluded_shadow(&self, tris: &[RTri], ro: V3, rd: V3, tmax: f32) -> bool {
        self.occluded_impl(tris, ro, rd, tmax, true)
    }

    fn occluded_impl(&self, tris: &[RTri], ro: V3, rd: V3, tmax: f32, skip_transparent: bool) -> bool {
        if self.nodes.is_empty() || tris.is_empty() { return false; }
        let inv_d = [1.0 / if rd[0].abs() < 1e-12 { 1e-12 } else { rd[0] }, 1.0 / if rd[1].abs() < 1e-12 { 1e-12 } else { rd[1] }, 1.0 / if rd[2].abs() < 1e-12 { 1e-12 } else { rd[2] }];
        let mut stack = [0u32; 64];
        let mut sp = 0usize;
        stack[sp] = 0; sp += 1;
        while sp > 0 {
            sp -= 1;
            let node = &self.nodes[stack[sp] as usize];
            if !node.aabb.intersect(ro, inv_d, 1e-3, tmax) { continue; }
            if node.count > 0 {
                let start = node.start as usize;
                let end = (start + node.count as usize).min(self.order.len());
                for k in start..end {
                    let ti = self.order[k];
                    let tri = &tris[ti as usize];
                    if skip_transparent && tri.shadow_transparent { continue; }
                    if Self::tri_intersect(tri, ro, rd, 1e-3, tmax).is_some() { return true; }
                }
            } else {
                let l = node.left;
                let r = node.right;
                if l == r { continue; }
                if sp + 2 <= stack.len() { stack[sp] = l; sp += 1; stack[sp] = r; sp += 1; }
            }
        }
        false
    }
}

fn build_node(nodes: &mut Vec<BvhNode>, order: &mut [u32], aabbs: &[Aabb], centroids: &[V3], start: usize, end: usize) -> u32 {
    let mut bounds = Aabb::empty();
    let mut cb = Aabb::empty();
    for i in start..end {
        let idx = order[i] as usize;
        bounds.grow_aabb(&aabbs[idx]);
        cb.grow_point(centroids[idx]);
    }
    let my_index = nodes.len() as u32;
    let count = end - start;
    if count <= 4 {
        nodes.push(BvhNode { aabb: bounds, left: 0, right: 0, start: start as u32, count: count as u32 });
        return my_index;
    }
    let ext = cb.extent();
    let axis = if ext[0] >= ext[1] && ext[0] >= ext[2] { 0 } else if ext[1] >= ext[2] { 1 } else { 2 };
    let slice = &mut order[start..end];
    slice.sort_by(|&a, &b| centroids[a as usize][axis].partial_cmp(&centroids[b as usize][axis]).unwrap_or(std::cmp::Ordering::Equal));
    let mid = start + count / 2;
    nodes.push(BvhNode { aabb: bounds, left: 0, right: 0, start: 0, count: 0 });
    let left = build_node(nodes, order, aabbs, centroids, start, mid);
    let right = build_node(nodes, order, aabbs, centroids, mid, end);
    nodes[my_index as usize].left = left;
    nodes[my_index as usize].right = right;
    my_index
}
