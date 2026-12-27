export const MM_PER_INCH = 25.4;
export const mm = (v) => Number(v) / MM_PER_INCH;
export const toMm = (v) => Number(v) * MM_PER_INCH;

const r6 = (v) => Math.round(Number(v) * 1e6) / 1e6;

export class Point3d {
  constructor(x = 0, y = 0, z = 0) {
    if (Array.isArray(x)) { this.x = Number(x[0] ?? 0); this.y = Number(x[1] ?? 0); this.z = Number(x[2] ?? 0); }
    else if (x && typeof x === "object" && "x" in x) { this.x = Number(x.x); this.y = Number(x.y); this.z = Number(x.z ?? 0); }
    else { this.x = Number(x); this.y = Number(y); this.z = Number(z); }
  }
  to_a() { return [this.x, this.y, this.z]; }
  clone() { return new Point3d(this.x, this.y, this.z); }
  distance(other) { const p = new Point3d(other); return Math.hypot(this.x - p.x, this.y - p.y, this.z - p.z); }
  offset(vec, dist = 1) { const v = new Vector3d(vec); return new Point3d(this.x + v.x * dist, this.y + v.y * dist, this.z + v.z * dist); }
  transform(t) { return t.apply(this); }
  to_s() { return `(${r6(this.x)}, ${r6(this.y)}, ${r6(this.z)})`; }
}

export class Vector3d {
  constructor(x = 0, y = 0, z = 0) {
    if (Array.isArray(x)) { this.x = Number(x[0] ?? 0); this.y = Number(x[1] ?? 0); this.z = Number(x[2] ?? 0); }
    else if (x && typeof x === "object" && "x" in x) { this.x = Number(x.x); this.y = Number(x.y); this.z = Number(x.z ?? 0); }
    else { this.x = Number(x); this.y = Number(y); this.z = Number(z); }
  }
  to_a() { return [this.x, this.y, this.z]; }
  clone() { return new Vector3d(this.x, this.y, this.z); }
  get length() { return Math.hypot(this.x, this.y, this.z); }
  normalize() { const l = this.length || 1; return new Vector3d(this.x / l, this.y / l, this.z / l); }
  normalizeInPlace() { const l = this.length || 1; this.x /= l; this.y /= l; this.z /= l; return this; }
  dot(o) { const v = new Vector3d(o); return this.x * v.x + this.y * v.y + this.z * v.z; }
  cross(o) { const v = new Vector3d(o); return new Vector3d(this.y * v.z - this.z * v.y, this.z * v.x - this.x * v.z, this.x * v.y - this.y * v.x); }
  angle_between(o) { const v = new Vector3d(o); const d = this.dot(v) / ((this.length || 1) * (v.length || 1)); return Math.acos(Math.max(-1, Math.min(1, d))); }
  to_s() { return `(${r6(this.x)}, ${r6(this.y)}, ${r6(this.z)})`; }
}

export class Color {
  constructor(r = 0, g = 0, b = 0, a = 255) {
    if (typeof r === "string") {
      const h = r.replace("#", "");
      this.r = parseInt(h.slice(0, 2), 16) || 0;
      this.g = parseInt(h.slice(2, 4), 16) || 0;
      this.b = parseInt(h.slice(4, 6), 16) || 0;
      this.a = 255;
    } else if (Array.isArray(r)) {
      this.r = Number(r[0] ?? 0); this.g = Number(r[1] ?? 0); this.b = Number(r[2] ?? 0); this.a = Number(r[3] ?? 255);
    } else if (r && typeof r === "object" && "r" in r) {
      this.r = Number(r.r); this.g = Number(r.g); this.b = Number(r.b); this.a = Number(r.a ?? 255);
    } else {
      this.r = Number(r); this.g = Number(g); this.b = Number(b); this.a = Number(a);
    }
  }
  to_a() { return [this.r, this.g, this.b, this.a]; }
  to_i() { return (this.r << 16) | (this.g << 8) | this.b; }
  to_s() { return "#" + [this.r, this.g, this.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
  clone() { return new Color(this.r, this.g, this.b, this.a); }
}

export class Bounds {
  constructor(min = null, max = null) {
    this.min = min ? new Point3d(min) : new Point3d(Infinity, Infinity, Infinity);
    this.max = max ? new Point3d(max) : new Point3d(-Infinity, -Infinity, -Infinity);
  }
  get valid() { return Number.isFinite(this.min.x) && Number.isFinite(this.max.x); }
  add(point) {
    const p = new Point3d(point);
    this.min.x = Math.min(this.min.x, p.x); this.min.y = Math.min(this.min.y, p.y); this.min.z = Math.min(this.min.z, p.z);
    this.max.x = Math.max(this.max.x, p.x); this.max.y = Math.max(this.max.y, p.y); this.max.z = Math.max(this.max.z, p.z);
    return this;
  }
  merge(other) {
    if (!other || !other.valid) return this;
    this.add(other.min); this.add(other.max);
    return this;
  }
  get center() { return new Point3d((this.min.x + this.max.x) / 2, (this.min.y + this.max.y) / 2, (this.min.z + this.max.z) / 2); }
  get width() { return this.valid ? this.max.x - this.min.x : 0; }
  get height() { return this.valid ? this.max.y - this.min.y : 0; }
  get depth() { return this.valid ? this.max.z - this.min.z : 0; }
  get diagonal() { return this.valid ? Math.hypot(this.width, this.height, this.depth) : 0; }
  clone() { return new Bounds(this.min, this.max); }
}

export class Transform {
  constructor({ translation = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] } = {}) {
    this.translation = new Vector3d(translation);
    this.rotation = new Vector3d(rotation);
    this.scale = new Vector3d(scale);
  }
  apply(point) {
    const p = new Point3d(point);
    let x = p.x * this.scale.x, y = p.y * this.scale.y, z = p.z * this.scale.z;
    const [rx, ry, rz] = this.rotation.to_a();
    if (rz) { const c = Math.cos(rz), s = Math.sin(rz); [x, y] = [x * c - y * s, x * s + y * c]; }
    if (ry) { const c = Math.cos(ry), s = Math.sin(ry); [x, z] = [x * c + z * s, -x * s + z * c]; }
    if (rx) { const c = Math.cos(rx), s = Math.sin(rx); [y, z] = [y * c - z * s, y * s + z * c]; }
    return new Point3d(x + this.translation.x, y + this.translation.y, z + this.translation.z);
  }
  applyVector(v) { const p = this.apply(new Point3d(v.x, v.y, v.z)); return new Vector3d(p.x - this.translation.x, p.y - this.translation.y, p.z - this.translation.z); }
  toJSON() { return { translation: this.translation.to_a(), rotation: this.rotation.to_a(), scale: this.scale.to_a() }; }
  static fromJSON(j) { return new Transform(j || {}); }
  static translation(x, y, z) { return new Transform({ translation: [x, y, z] }); }
  static rotation(axis, angle) { const a = new Vector3d(axis).normalize(); return new Transform({ rotation: [a.x * angle, a.y * angle, a.z * angle] }); }
  static scaling(scale) { return new Transform({ scale: Array.isArray(scale) ? scale : [scale, scale, scale] }); }
}

class AttributeHolder {
  constructor() { this.attributes = {}; }
  set_attribute(dict, key, value) { if (!this.attributes[dict]) this.attributes[dict] = {}; this.attributes[dict][key] = value; return value; }
  get_attribute(dict, key, defaultVal = null) { return this.attributes?.[dict]?.[key] ?? defaultVal; }
  attribute_dictionaries() { return Object.keys(this.attributes || {}); }
  delete_attribute(dict, key) { if (this.attributes?.[dict]) delete this.attributes[dict][key]; }
}

export class Material extends AttributeHolder {
  constructor(name = "Material", color = new Color(200, 200, 200)) {
    super();
    this.name = name;
    this.color = color instanceof Color ? color : new Color(color);
    this.opacity = 1.0;
    this.texture = null;
    this.typename = "Material";
  }
  get alpha() { return this.opacity; }
  set alpha(v) { this.opacity = Number(v); }
  toJSON() { return { name: this.name, color: this.color.to_a(), opacity: this.opacity }; }
}

export class Materials {
  constructor(model) { this.model = model; this.items = []; }
  add(name) {
    let m = this.items.find((x) => x.name === name);
    if (m) return m;
    m = new Material(name);
    this.items.push(m);
    return m;
  }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  get length() { return this.items.length; }
  to_a() { return [...this.items]; }
  each(fn) { this.items.forEach(fn); }
  map(fn) { return this.items.map(fn); }
  grep(klass) { return this.items.filter((x) => x instanceof klass); }
  purge_unused() {
    const used = new Set();
    const scan = (ents) => {
      for (const e of ents) {
        if (e.material) used.add(e.material.name);
        if (e.back_material) used.add(e.back_material.name);
        if (e.entities) scan(e.entities);
      }
    };
    scan(this.model.entities.items);
    this.items = this.items.filter((m) => used.has(m.name));
    return this.items.length;
  }
  toJSON() { return this.items.map((m) => m.toJSON()); }
}

export class Layer extends AttributeHolder {
  constructor(name = "Layer0", color = new Color(120, 120, 120)) {
    super();
    this.name = name;
    this.color = color instanceof Color ? color : new Color(color);
    this.visible = true;
    this.typename = "Layer";
  }
  isVisible() { return this.visible; }
  isHidden() { return !this.visible; }
  toJSON() { return { name: this.name, color: this.color.to_a(), visible: this.visible }; }
}

export class Layers {
  constructor(model) { this.model = model; this.items = [new Layer("Layer0")]; }
  add(name) {
    let l = this.items.find((x) => x.name === name);
    if (l) return l;
    l = new Layer(name);
    this.items.push(l);
    return l;
  }
  get(name) { return this.items.find((x) => x.name === name) || null; }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  get length() { return this.items.length; }
  to_a() { return [...this.items]; }
  each(fn) { this.items.forEach(fn); }
  map(fn) { return this.items.map(fn); }
  grep(klass) { return this.items.filter((x) => x instanceof klass); }
  purge_unused() {
    const used = new Set(["Layer0"]);
    const scan = (ents) => { for (const e of ents) { if (e.layer) used.add(e.layer.name); if (e.entities) scan(e.entities); } };
    scan(this.model.entities.items);
    this.items = this.items.filter((l) => used.has(l.name));
    return this.items.length;
  }
  toJSON() { return this.items.map((l) => l.toJSON()); }
}

export class Vertex {
  constructor(position) { this.position = new Point3d(position); this.edges = []; this.faces = []; this.typename = "Vertex"; }
  get x() { return this.position.x; } get y() { return this.position.y; } get z() { return this.position.z; }
  to_a() { return this.position.to_a(); }
}

export class Edge extends AttributeHolder {
  constructor(startVertex, endVertex, entities) {
    super();
    this.startVertex = startVertex;
    this.endVertex = endVertex;
    this.entities = entities;
    this.faces = [];
    this.curve = null;
    this.soft = false;
    this.smooth = false;
    this.hidden = false;
    this.layer = entities.model.layers.get("Layer0") || entities.model.layers.items[0];
    this.material = null;
    this.typename = "Edge";
    startVertex.edges.push(this);
    endVertex.edges.push(this);
  }
  get start() { return this.startVertex.position; }
  get end() { return this.endVertex.position; }
  get length() { return this.start.distance(this.end); }
  get vertices() { return [this.startVertex, this.endVertex]; }
  find_faces() {
    if (this.faces.length > 0) return 0;
    const ents = this.entities;
    const visited = new Set([this]);
    const start = this.startVertex;
    const path = [this];
    let created = 0;
    const dfs = (v, depth) => {
      if (depth > 12) return;
      for (const e of v.edges) {
        if (visited.has(e)) continue;
        const next = e.startVertex === v ? e.endVertex : e.startVertex;
        if (next === start) {
          const pts = path.map((pe) => pe.startVertex.position);
          const face = ents._createFaceFromVertices(path.map((pe) => pe.startVertex), path, true);
          if (face) created++;
          continue;
        }
        visited.add(e); path.push(e);
        dfs(next, depth + 1);
        path.pop(); visited.delete(e);
      }
    };
    dfs(this.endVertex, 1);
    return created;
  }
  erase() {
    for (const f of [...this.faces]) f.erase();
    this.entities._removeEdge(this);
    return this;
  }
  toJSON() { return { kind: "edge", start: this.start.to_a(), end: this.end.to_a(), layer: this.layer?.name, material: this.material?.name || null }; }
}

export class Loop {
  constructor(vertices, edges) { this.vertices = vertices; this.edges = edges; this.typename = "Loop"; }
  get vertices() { return this._vertices; }
  set vertices(v) { this._vertices = v; }
}

export class Face extends AttributeHolder {
  constructor(vertices, edges, entities) {
    super();
    this._vertices = vertices;
    this._edges = edges;
    this.entities = entities;
    this.material = null;
    this.back_material = null;
    this.layer = entities.model.layers.get("Layer0") || entities.model.layers.items[0];
    this.hidden = false;
    this.typename = "Face";
    for (const e of edges) if (!e.faces.includes(this)) e.faces.push(this);
    for (const v of vertices) if (!v.faces.includes(this)) v.faces.push(this);
  }
  get vertices() { return this._vertices; }
  get edges() { return this._edges; }
  get loops() { return [new Loop(this._vertices, this._edges)]; }
  get outer_loop() { return new Loop(this._vertices, this._edges); }
  get normal() {
    const pts = this._vertices.map((v) => v.position);
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += (a.y - b.y) * (a.z + b.z);
      ny += (a.z - b.z) * (a.x + b.x);
      nz += (a.x - b.x) * (a.y + b.y);
    }
    const v = new Vector3d(nx, ny, nz);
    return v.length > 1e-12 ? v.normalize() : new Vector3d(0, 0, 1);
  }
  get area() {
    const pts = this._vertices.map((v) => v.position);
    let nx = 0, ny = 0, nz = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      nx += a.y * b.z - a.z * b.y;
      ny += a.z * b.x - a.x * b.z;
      nz += a.x * b.y - a.y * b.x;
    }
    return Math.hypot(nx, ny, nz) / 2;
  }
  get bounds() { const b = new Bounds(); for (const v of this._vertices) b.add(v.position); return b; }
  erase() {
    for (const e of [...this._edges]) { e.faces = e.faces.filter((f) => f !== this); }
    for (const v of [...this._vertices]) { v.faces = v.faces.filter((f) => f !== this); }
    this.entities._removeFace(this);
    return this;
  }
  toJSON() { return { kind: "face", points: this._vertices.map((v) => v.position.to_a()), material: this.material?.name || null, backMaterial: this.back_material?.name || null, layer: this.layer?.name || "Layer0", hidden: this.hidden, attributes: this.attributes }; }
}

export class Entities {
  constructor(model, owner = null) {
    this.model = model;
    this.owner = owner;
    this.items = [];
    this._vertices = new Map();
    this._edges = new Map();
  }
  get length() { return this.items.length; }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  to_a() { return [...this.items]; }
  each(fn) { this.items.forEach(fn); }
  map(fn) { return this.items.map(fn); }
  grep(klass) { return this.items.filter((x) => x instanceof klass); }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  _vkey(p) { return `${r6(p.x)},${r6(p.y)},${r6(p.z)}`; }
  _getVertex(p) {
    const key = this._vkey(p);
    let v = this._vertices.get(key);
    if (!v) { v = new Vertex(p); this._vertices.set(key, v); }
    return v;
  }
  _ekey(a, b) { const ka = this._vkey(a), kb = this._vkey(b); return ka < kb ? ka + "|" + kb : kb + "|" + ka; }
  _getEdge(va, vb) {
    const key = this._ekey(va.position, vb.position);
    let e = this._edges.get(key);
    if (!e) { e = new Edge(va, vb, this); this._edges.set(key, e); }
    return e;
  }
  _removeEdge(edge) {
    this._edges.delete(this._ekey(edge.start, edge.end));
    edge.startVertex.edges = edge.startVertex.edges.filter((e) => e !== edge);
    edge.endVertex.edges = edge.endVertex.edges.filter((e) => e !== edge);
  }
  _removeFace(face) { this.items = this.items.filter((x) => x !== face); }
  _createFaceFromVertices(vertices, edges, skipExisting = false) {
    if (vertices.length < 3) return null;
    if (skipExisting) {
      const key = vertices.map((v) => this._vkey(v.position)).sort().join(";");
      const exists = this.items.some((f) => f instanceof Face && f.vertices.map((v) => this._vkey(v.position)).sort().join(";") === key);
      if (exists) return null;
    }
    const face = new Face(vertices, edges, this);
    this.items.push(face);
    return face;
  }
  add_face(points) {
    const pts = (points || []).map((p) => new Point3d(p));
    if (pts.length < 3) return null;
    const verts = pts.map((p) => this._getVertex(p));
    const edges = [];
    for (let i = 0; i < verts.length; i++) edges.push(this._getEdge(verts[i], verts[(i + 1) % verts.length]));
    return this._createFaceFromVertices(verts, edges, false);
  }
  add_line(p1, p2) {
    const v1 = this._getVertex(new Point3d(p1)), v2 = this._getVertex(new Point3d(p2));
    const e = this._getEdge(v1, v2);
    if (!this.items.includes(e)) this.items.push(e);
    return e;
  }
  add_edges(points) {
    const pts = (points || []).map((p) => new Point3d(p));
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) out.push(this.add_line(pts[i], pts[i + 1]));
    return out;
  }
  add_circle(center, normal, radius, segments = 24) {
    const c = new Point3d(center);
    const n = new Vector3d(normal || [0, 0, 1]).normalize();
    const ref = Math.abs(n.z) > 0.9 ? new Vector3d(1, 0, 0) : new Vector3d(0, 0, 1);
    const u = ref.cross(n).normalize();
    const v = n.cross(u).normalize();
    const pts = [];
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      pts.push(new Point3d(c.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * radius, c.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * radius, c.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * radius));
    }
    const edges = this.add_edges([...pts, pts[0]]);
    const face = this.add_face(pts);
    return edges;
  }
  add_arc(center, normal, startAngle, endAngle, radius, segments = 12) {
    const c = new Point3d(center);
    const n = new Vector3d(normal || [0, 0, 1]).normalize();
    const ref = Math.abs(n.z) > 0.9 ? new Vector3d(1, 0, 0) : new Vector3d(0, 0, 1);
    const u = ref.cross(n).normalize();
    const v = n.cross(u).normalize();
    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const a = startAngle + ((endAngle - startAngle) * i) / segments;
      pts.push(new Point3d(c.x + (u.x * Math.cos(a) + v.x * Math.sin(a)) * radius, c.y + (u.y * Math.cos(a) + v.y * Math.sin(a)) * radius, c.z + (u.z * Math.cos(a) + v.z * Math.sin(a)) * radius));
    }
    return this.add_edges(pts);
  }
  add_rectangle(p1, p2) {
    const a = new Point3d(p1), b = new Point3d(p2);
    return this.add_face([[a.x, a.y, a.z], [b.x, a.y, a.z], [b.x, b.y, a.z], [a.x, b.y, a.z]]);
  }
  add_group() {
    const g = new Group(this.model, this);
    this.items.push(g);
    return g;
  }
  add_text(text, point) {
    const t = new TextEntity(String(text), new Point3d(point));
    this.items.push(t);
    return t;
  }
  add_dimension_linear(p1, p2, offsetVector = [0, 0, 0]) {
    const d = new DimensionEntity(new Point3d(p1), new Point3d(p2), new Vector3d(offsetVector));
    this.items.push(d);
    return d;
  }
  erase(entity) {
    if (entity && typeof entity.erase === "function") entity.erase();
    else this.items = this.items.filter((x) => x !== entity);
  }
  clear() {
    this.items = [];
    this._vertices = new Map();
    this._edges = new Map();
    return this;
  }
  bounds() {
    const b = new Bounds();
    for (const e of this.items) {
      if (e instanceof Face) b.merge(e.bounds);
      else if (e instanceof Edge) { b.add(e.start); b.add(e.end); }
      else if (e instanceof Group || e instanceof ComponentInstance) b.merge(e.bounds);
      else if (e instanceof TextEntity) b.add(e.point);
    }
    return b;
  }
  toJSON() {
    return this.items.map((e) => {
      if (e instanceof Group) return { kind: "group", name: e.name, layer: e.layer?.name, material: e.material?.name || null, hidden: e.hidden, transform: e.transform.toJSON(), attributes: e.attributes, entities: e.entities.toJSON() };
      if (e instanceof ComponentInstance) return { kind: "component", name: e.definition?.name || e.name, layer: e.layer?.name, material: e.material?.name || null, hidden: e.hidden, transform: e.transform.toJSON(), attributes: e.attributes, definition: e.definition?.toJSON() };
      if (e instanceof Face) return e.toJSON();
      if (e instanceof Edge) return e.toJSON();
      if (e instanceof TextEntity) return { kind: "text", text: e.text, point: e.point.to_a(), layer: e.layer?.name };
      if (e instanceof DimensionEntity) return { kind: "dimension", p1: e.p1.to_a(), p2: e.p2.to_a(), offset: e.offset.to_a() };
      return { kind: e.typename || "entity" };
    });
  }
}

export class Group extends AttributeHolder {
  constructor(model, parentEntities = null) {
    super();
    this.model = model;
    this.parentEntities = parentEntities;
    this.name = "";
    this.entities = new Entities(model, this);
    this.layer = model.layers.get("Layer0") || model.layers.items[0];
    this.material = null;
    this.transform = new Transform();
    this.hidden = false;
    this.locked = false;
    this.typename = "Group";
  }
  get bounds() {
    const b = this.entities.bounds();
    if (!b.valid) return b;
    const out = new Bounds();
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.add(this.transform.apply(new Point3d(x, y, z)));
    return out;
  }
  erase() {
    if (this.parentEntities) this.parentEntities.items = this.parentEntities.items.filter((x) => x !== this);
    return this;
  }
  transformBy(t) { this.transform = t instanceof Transform ? t : Transform.fromJSON(t); return this; }
  toJSON() { return { kind: "group", name: this.name, layer: this.layer?.name, material: this.material?.name || null, hidden: this.hidden, transform: this.transform.toJSON(), attributes: this.attributes, entities: this.entities.toJSON() }; }
}

export class ComponentDefinition extends AttributeHolder {
  constructor(model, name = "Component") {
    super();
    this.model = model;
    this.name = name;
    this.entities = new Entities(model, this);
    this.typename = "ComponentDefinition";
  }
  get bounds() { return this.entities.bounds(); }
  get instances() { return this.model._allInstances().filter((i) => i.definition === this); }
  toJSON() { return { name: this.name, entities: this.entities.toJSON() }; }
}

export class ComponentInstance extends AttributeHolder {
  constructor(model, definition, parentEntities = null) {
    super();
    this.model = model;
    this.definition = definition;
    this.parentEntities = parentEntities;
    this.name = definition?.name || "";
    this.layer = model.layers.get("Layer0") || model.layers.items[0];
    this.material = null;
    this.transform = new Transform();
    this.hidden = false;
    this.typename = "ComponentInstance";
  }
  get bounds() {
    const b = this.definition?.bounds;
    if (!b || !b.valid) return new Bounds();
    const out = new Bounds();
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.add(this.transform.apply(new Point3d(x, y, z)));
    return out;
  }
  erase() {
    if (this.parentEntities) this.parentEntities.items = this.parentEntities.items.filter((x) => x !== this);
    return this;
  }
  toJSON() { return { kind: "component", name: this.definition?.name || this.name, layer: this.layer?.name, material: this.material?.name || null, hidden: this.hidden, transform: this.transform.toJSON(), attributes: this.attributes, definition: this.definition?.toJSON() }; }
}

export class Definitions {
  constructor(model) { this.model = model; this.items = []; }
  add(name) {
    let d = this.items.find((x) => x.name === name);
    if (d) return d;
    d = new ComponentDefinition(this.model, name);
    this.items.push(d);
    return d;
  }
  get length() { return this.items.length; }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  each(fn) { this.items.forEach(fn); }
  map(fn) { return this.items.map(fn); }
  purge_unused() {
    const used = new Set();
    const scan = (ents) => { for (const e of ents) { if (e instanceof ComponentInstance) used.add(e.definition); if (e.entities) scan(e.entities.items); } };
    scan(this.model.entities.items);
    this.items = this.items.filter((d) => used.has(d));
    return this.items.length;
  }
}

export class TextEntity extends AttributeHolder {
  constructor(text, point) { super(); this.text = text; this.point = new Point3d(point); this.layer = null; this.typename = "Text"; }
  erase() { return this; }
}

export class DimensionEntity extends AttributeHolder {
  constructor(p1, p2, offset) { super(); this.p1 = new Point3d(p1); this.p2 = new Point3d(p2); this.offset = new Vector3d(offset); this.typename = "DimensionLinear"; }
  get length() { return this.p1.distance(this.p2); }
  erase() { return this; }
}

export class Selection {
  constructor(model) { this.model = model; this.items = []; }
  add(entity) { if (entity && !this.items.includes(entity)) this.items.push(entity); return this; }
  remove(entity) { this.items = this.items.filter((x) => x !== entity); return this; }
  clear() { this.items = []; return this; }
  get length() { return this.items.length; }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  to_a() { return [...this.items]; }
  each(fn) { this.items.forEach(fn); }
  grep(klass) { return this.items.filter((x) => x instanceof klass); }
  includes(entity) { return this.items.includes(entity); }
}

export class Camera {
  constructor(eye = new Point3d(0, -100, 100), target = new Point3d(0, 0, 0), up = new Vector3d(0, 0, 1), perspective = true) {
    this.eye = new Point3d(eye);
    this.target = new Point3d(target);
    this.up = new Vector3d(up);
    this.perspective = Boolean(perspective);
    this.fov = 35;
    this.aspect_ratio = 16 / 9;
    this.height = 0;
    this.typename = "Camera";
  }
  get direction() { return new Vector3d(this.target.x - this.eye.x, this.target.y - this.eye.y, this.target.z - this.eye.z).normalize(); }
  get isPerspective() { return this.perspective; }
  set(eye, target, up) { this.eye = new Point3d(eye); this.target = new Point3d(target); if (up) this.up = new Vector3d(up); return this; }
  toJSON() { return { eye: this.eye.to_a(), target: this.target.to_a(), up: this.up.to_a(), perspective: this.perspective, fov: this.fov, aspect_ratio: this.aspect_ratio, height: this.height }; }
  static fromJSON(j) { const c = new Camera(j.eye, j.target, j.up, j.perspective); c.fov = j.fov ?? 35; c.aspect_ratio = j.aspect_ratio ?? 16 / 9; c.height = j.height ?? 0; return c; }
}

export class ShadowInfo {
  constructor() { this.data = { DisplayShadows: false, Latitude: -6.2, Longitude: 106.8, TZOffset: 7, ShadowTime: new Date("2026-06-21T12:00:00+07:00"), Light: 80, Dark: 45, UseSunForAllShading: true }; }
  get(key) { return this.data[key]; }
  set(key, value) { this.data[key] = value; }
  toJSON() { return { ...this.data, ShadowTime: this.data.ShadowTime instanceof Date ? this.data.ShadowTime.toISOString() : this.data.ShadowTime }; }
}

export class Page {
  constructor(name, camera, hiddenLayers = []) { this.name = name; this.camera = camera; this.hiddenLayers = hiddenLayers; this.typename = "Page"; }
  toJSON() { return { name: this.name, camera: this.camera?.toJSON(), hiddenLayers: this.hiddenLayers }; }
}

export class Pages {
  constructor(model) { this.model = model; this.items = []; this.selected = null; }
  add(name) {
    const hidden = this.model.layers.items.filter((l) => !l.visible).map((l) => l.name);
    const p = new Page(name || `Scene ${this.items.length + 1}`, this.model.active_view.camera, hidden);
    this.items.push(p);
    this.selected = p;
    return p;
  }
  get length() { return this.items.length; }
  [Symbol.iterator]() { return this.items[Symbol.iterator](); }
  each(fn) { this.items.forEach(fn); }
  to_a() { return [...this.items]; }
  toJSON() { return this.items.map((p) => p.toJSON()); }
}

export class View {
  constructor(model) { this.model = model; this.camera = new Camera(); this.invalidated = 0; }
  invalidate() { this.invalidated++; return true; }
  zoom_extents() {
    const b = this.model.bounds;
    if (!b.valid) return false;
    const c = b.center;
    const diag = Math.max(b.diagonal, 100);
    const eye = new Point3d(c.x + diag * 0.75, c.y - diag * 0.9, c.z + diag * 0.65);
    this.camera = new Camera(eye, c, new Vector3d(0, 0, 1), true);
    this.camera.fov = 35;
    return true;
  }
  zoom(factor) {
    const cam = this.camera;
    const d = new Vector3d(cam.eye.x - cam.target.x, cam.eye.y - cam.target.y, cam.eye.z - cam.target.z);
    const s = Number(factor) || 1;
    cam.eye = new Point3d(cam.target.x + d.x * s, cam.target.y + d.y * s, cam.target.z + d.z * s);
    return true;
  }
  async write_image(opts = {}) {
    const { renderModelToPng } = await import("./render.js");
    const filename = opts.filename || opts.path || "selm_screenshot.png";
    const width = Number(opts.width || 1600), height = Number(opts.height || 900);
    return renderModelToPng(this.model, filename, { width, height, antialias: opts.antialias !== false });
  }
}

export class Model extends AttributeHolder {
  constructor({ name = "Untitled", path = null } = {}) {
    super();
    this.title = name;
    this.path = path;
    this.description = "";
    this.layers = new Layers(this);
    this.materials = new Materials(this);
    this.definitions = new Definitions(this);
    this.entities = new Entities(this, null);
    this.selection = new Selection(this);
    this.active_view = new View(this);
    this.shadow_info = new ShadowInfo();
    this.pages = new Pages(this);
    this.options = {};
    this.rendering_options = { RenderMode: 2, DrawEdges: true, DrawProfiles: true, BackgroundColor: new Color(13, 17, 23) };
    this.units = "mm";
    this._undo = null;
    this.modified = false;
    this.typename = "Model";
  }
  _allInstances() {
    const out = [];
    const scan = (ents) => { for (const e of ents.items) { if (e instanceof ComponentInstance) out.push(e); if (e.entities) scan(e.entities); } };
    scan(this.entities);
    return out;
  }
  get bounds() { return this.entities.bounds(); }
  start_operation(name = "operation", disable_ui = false) {
    this._undo = JSON.stringify(this.toJSON());
    return true;
  }
  commit_operation() { this._undo = null; this.modified = true; return true; }
  abort_operation() {
    if (this._undo) {
      const data = JSON.parse(this._undo);
      this._loadJSON(data);
      this._undo = null;
    }
    return true;
  }
  toJSON() {
    return {
      title: this.title, path: this.path, description: this.description,
      layers: this.layers.toJSON(), materials: this.materials.toJSON(),
      entities: this.entities.toJSON(),
      camera: this.active_view.camera.toJSON(),
      shadow: this.shadow_info.toJSON(),
      pages: this.pages.toJSON(),
      attributes: this.attributes,
      units: this.units,
    };
  }
  _loadJSON(data) {
    this.title = data.title || this.title;
    this.path = data.path ?? this.path;
    this.description = data.description || "";
    this.layers = new Layers(this);
    for (const l of data.layers || []) {
      const layer = this.layers.add(l.name);
      layer.color = new Color(l.color);
      layer.visible = l.visible !== false;
    }
    this.materials = new Materials(this);
    for (const m of data.materials || []) {
      const mat = this.materials.add(m.name);
      mat.color = new Color(m.color);
      mat.opacity = m.opacity ?? 1;
    }
    this.definitions = new Definitions(this);
    this.entities = new Entities(this, null);
    this._loadEntities(this.entities, data.entities || []);
    this.active_view = new View(this);
    this.active_view.camera = data.camera ? Camera.fromJSON(data.camera) : new Camera();
    this.shadow_info = new ShadowInfo();
    if (data.shadow) for (const [k, v] of Object.entries(data.shadow)) this.shadow_info.set(k, k === "ShadowTime" ? new Date(v) : v);
    this.pages = new Pages(this);
    for (const p of data.pages || []) this.pages.items.push(new Page(p.name, p.camera ? Camera.fromJSON(p.camera) : null, p.hiddenLayers || []));
    this.attributes = data.attributes || {};
    this.units = data.units || "mm";
  }
  _loadEntities(target, list) {
    for (const item of list) {
      if (item.kind === "group") {
        const g = target.add_group();
        g.name = item.name || "";
        g.layer = this.layers.get(item.layer) || this.layers.add(item.layer || "Layer0");
        g.material = item.material ? this.materials.add(item.material) : null;
        g.hidden = Boolean(item.hidden);
        g.transform = Transform.fromJSON(item.transform);
        g.attributes = item.attributes || {};
        this._loadEntities(g.entities, item.entities || []);
      } else if (item.kind === "component") {
        const def = this.definitions.add(item.name || "Component");
        if (def.entities.length === 0) this._loadEntities(def.entities, item.definition?.entities || []);
        const inst = new ComponentInstance(this, def, target);
        inst.layer = this.layers.get(item.layer) || this.layers.add(item.layer || "Layer0");
        inst.material = item.material ? this.materials.add(item.material) : null;
        inst.hidden = Boolean(item.hidden);
        inst.transform = Transform.fromJSON(item.transform);
        inst.attributes = item.attributes || {};
        target.items.push(inst);
      } else if (item.kind === "face") {
        const f = target.add_face(item.points || []);
        if (f) {
          f.layer = this.layers.get(item.layer) || this.layers.add(item.layer || "Layer0");
          f.material = item.material ? this.materials.add(item.material) : null;
          f.back_material = item.backMaterial ? this.materials.add(item.backMaterial) : null;
          f.hidden = Boolean(item.hidden);
          f.attributes = item.attributes || {};
        }
      } else if (item.kind === "edge") {
        const e = target.add_line(item.start, item.end);
        e.layer = this.layers.get(item.layer) || this.layers.add(item.layer || "Layer0");
        e.material = item.material ? this.materials.add(item.material) : null;
      } else if (item.kind === "text") {
        const t = target.add_text(item.text, item.point);
        t.layer = this.layers.get(item.layer) || this.layers.add(item.layer || "Layer0");
      } else if (item.kind === "dimension") {
        target.add_dimension_linear(item.p1, item.p2, item.offset);
      }
    }
  }
  static fromJSON(data) {
    const m = new Model({ name: data.title || "Untitled", path: data.path || null });
    m._loadJSON(data);
    return m;
  }
  async save(path = this.path) {
    if (!path) throw new Error("No path for save");
    const { writeSkpFile } = await import("./skp.js");
    await writeSkpFile(this, path);
    this.path = path;
    this.modified = false;
    return true;
  }
  async export(path, options = {}) {
    const ext = String(path).split(".").pop().toLowerCase();
    const { exportModelFile } = await import("./exporters.js");
    return exportModelFile(this, path, ext, options);
  }
  async import(path, options = {}) {
    const ext = String(path).split(".").pop().toLowerCase();
    const { importModelFile } = await import("./exporters.js");
    return importModelFile(this, path, ext, options);
  }
  async save_copy(path) { return this.save(path); }
  close() { return true; }
  get_attribute(dict, key, def = null) { return super.get_attribute(dict, key, def); }
}

export const Sketchup = {
  version: "26.0.0-selm-headless",
  active_model: null,
  Color, Camera, Group, ComponentInstance, ComponentDefinition, Face, Edge, Vertex, Material, Layer, Model,
  get_model() { return this.active_model; },
  set_model(m) { this.active_model = m; },
  file_new() { this.active_model = new Model(); return true; },
  open_file(path) { return import("./skp.js").then(async ({ readSkpFile }) => { this.active_model = await readSkpFile(path); return true; }); },
};

export function createModel(opts = {}) {
  const m = new Model(opts);
  Sketchup.active_model = m;
  return m;
}
