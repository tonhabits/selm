# SELM SketchUp Headless Recovery — SketchUp Ruby API compatibility shim.
# Runs the real SELM SketchUp extension (selm.rb / selm/ops.rb / selm/bridge.rb)
# without SketchUp installed, on Linux and Windows.
require 'json'
require 'time'
require 'tmpdir'
require 'tempfile'
require 'open3'

module SELMRecovery
  MM_PER_INCH = 25.4

  def self.call_helper(action, payload)
    inp = Tempfile.new(['selm_in', '.json'])
    out = Tempfile.new(['selm_out', '.json'])
    inp.write(JSON.generate(payload))
    inp.close
    helper = File.expand_path('helper.js', __dir__)
    stdout, stderr, status = Open3.capture3('node', helper, action, inp.path, out.path)
    unless status.success?
      raise "SELM helper #{action} failed: #{stderr} #{stdout}"
    end
    JSON.parse(File.read(out.path))
  ensure
    inp&.unlink rescue nil
    out&.unlink rescue nil
  end
end

module Geom
  class Point3d
    attr_accessor :x, :y, :z
    def initialize(x = 0, y = 0, z = 0)
      @x = x.to_f; @y = y.to_f; @z = z.to_f
    end
    def to_a; [@x, @y, @z]; end
    def distance(other)
      Math.sqrt((@x - other.x)**2 + (@y - other.y)**2 + (@z - other.z)**2)
    end
  end

  class Vector3d
    attr_accessor :x, :y, :z
    def initialize(x = 0, y = 0, z = 0)
      @x = x.to_f; @y = y.to_f; @z = z.to_f
    end
    def to_a; [@x, @y, @z]; end
    def length; Math.sqrt(@x**2 + @y**2 + @z**2); end
  end
end

module Sketchup
  VERSION = '26.0.0-selm-headless'

  class Color
    attr_accessor :r, :g, :b, :a
    def initialize(r = 0, g = 0, b = 0, a = 255)
      @r = r.to_i; @g = g.to_i; @b = b.to_i; @a = a.to_i
    end
    def to_a; [@r, @g, @b, @a]; end
  end

  class Camera
    attr_accessor :eye, :target, :up, :perspective, :fov, :height
    def initialize(eye = nil, target = nil, up = nil, perspective = true)
      @eye = eye || Geom::Point3d.new(0, -100, 100)
      @target = target || Geom::Point3d.new(0, 0, 0)
      @up = up || Geom::Vector3d.new(0, 0, 1)
      @perspective = perspective
      @fov = 35.0
      @height = 0.0
    end
    def perspective?; @perspective; end
    def to_h
      { eye: @eye.to_a, target: @target.to_a, up: @up.to_a, perspective: @perspective, fov: @fov, height: @height }
    end
    def self.from_h(h)
      c = new(Geom::Point3d.new(*h['eye']), Geom::Point3d.new(*h['target']), Geom::Vector3d.new(*h['up']), h['perspective'] != false)
      c.fov = h['fov'] || 35.0
      c.height = h['height'] || 0.0
      c
    end
  end

  class Bounds
    def initialize
      @min = Geom::Point3d.new(Float::INFINITY, Float::INFINITY, Float::INFINITY)
      @max = Geom::Point3d.new(-Float::INFINITY, -Float::INFINITY, -Float::INFINITY)
    end
    def min; valid? ? @min : Geom::Point3d.new(0, 0, 0); end
    def max; valid? ? @max : Geom::Point3d.new(0, 0, 0); end
    def valid?
      @min.x.finite? && @max.x.finite?
    end
    def add(p)
      @min.x = [@min.x, p.x].min; @min.y = [@min.y, p.y].min; @min.z = [@min.z, p.z].min
      @max.x = [@max.x, p.x].max; @max.y = [@max.y, p.y].max; @max.z = [@max.z, p.z].max
      self
    end
    def merge(other)
      return self unless other && other.valid?
      add(other.min); add(other.max)
      self
    end
    def center
      Geom::Point3d.new((@min.x + @max.x) / 2.0, (@min.y + @max.y) / 2.0, (@min.z + @max.z) / 2.0)
    end
    def width; valid? ? @max.x - @min.x : 0.0; end
    def height; valid? ? @max.y - @min.y : 0.0; end
    def depth; valid? ? @max.z - @min.z : 0.0; end
    def diagonal; valid? ? Math.sqrt(width**2 + height**2 + depth**2) : 0.0; end
  end

  class Layer
    attr_accessor :name, :color, :visible
    def initialize(name, color = Color.new(120, 120, 120))
      @name = name; @color = color; @visible = true
    end
    def visible?; @visible; end
    def hidden?; !@visible; end
    def to_h; { name: @name, color: @color.to_a, visible: @visible }; end
  end

  class Layers
    include Enumerable
    def initialize(model); @model = model; @items = [Layer.new('Layer0')]; end
    def each(&block); @items.each(&block); end
    def [](name); @items.find { |l| l.name == name }; end
    def add(name)
      existing = @items.find { |l| l.name == name }
      return existing if existing
      l = Layer.new(name); @items << l; l
    end
    def length; @items.length; end
    def purge_unused
      used = ['Layer0']
      scan = lambda do |ents|
        ents.each do |e|
          used << e.layer.name if e.respond_to?(:layer) && e.layer
          scan.call(e.entities) if e.respond_to?(:entities)
        end
      end
      scan.call(@model.entities)
      @items.select! { |l| used.include?(l.name) }
      @items.length
    end
    def to_a_h; @items.map(&:to_h); end
  end

  class Material
    attr_accessor :name, :color, :opacity
    def initialize(name, color = Color.new(200, 200, 200))
      @name = name; @color = color; @opacity = 1.0
    end
    def to_h; { name: @name, color: @color.to_a, opacity: @opacity }; end
  end

  class Materials
    include Enumerable
    def initialize(model); @model = model; @items = []; end
    def each(&block); @items.each(&block); end
    def [](name); @items.find { |m| m.name == name }; end
    def add(name)
      existing = @items.find { |m| m.name == name }
      return existing if existing
      m = Material.new(name); @items << m; m
    end
    def length; @items.length; end
    def purge_unused
      used = []
      scan = lambda do |ents|
        ents.each do |e|
          used << e.material.name if e.respond_to?(:material) && e.material
          used << e.back_material.name if e.respond_to?(:back_material) && e.back_material
          scan.call(e.entities) if e.respond_to?(:entities)
        end
      end
      scan.call(@model.entities)
      @items.select! { |m| used.include?(m.name) }
      @items.length
    end
    def to_a_h; @items.map(&:to_h); end
  end

  class Vertex
    attr_accessor :position, :edges, :faces
    def initialize(position); @position = position; @edges = []; @faces = []; end
    def typename; 'Vertex'; end
  end

  class Edge
    attr_accessor :start_vertex, :end_vertex, :faces, :layer, :material, :soft, :smooth, :hidden
    def initialize(sv, ev, entities)
      @start_vertex = sv; @end_vertex = ev; @entities = entities
      @faces = []; @layer = entities.model.layers['Layer0']; @material = nil
      @soft = false; @smooth = false; @hidden = false
      sv.edges << self; ev.edges << self
    end
    def typename; 'Edge'; end
    def start; @start_vertex.position; end
    def end; @end_vertex.position; end
    def length; start.distance(self.end); end
    def find_faces
      return 0 unless @faces.empty?
      visited = { object_id => true }
      path = [self]
      created = 0
      start_v = @start_vertex
      dfs = lambda do |v, depth|
        return if depth > 12
        v.edges.each do |e|
          next if visited[e.object_id]
          nxt = (e.start_vertex == v) ? e.end_vertex : e.start_vertex
          if nxt == start_v
            verts = path.map(&:start_vertex)
            f = @entities.create_face_from_vertices(verts, path.dup)
            created += 1 if f
            next
          end
          visited[e.object_id] = true
          path << e
          dfs.call(nxt, depth + 1)
          path.pop
          visited.delete(e.object_id)
        end
      end
      dfs.call(@end_vertex, 1)
      created
    end
    def erase!
      @faces.dup.each(&:erase!)
      @entities.remove_edge(self)
      self
    end
  end

  class Face
    attr_accessor :vertices, :edges, :material, :back_material, :layer, :hidden, :attributes
    def initialize(vertices, edges, entities)
      @vertices = vertices; @edges = edges; @entities = entities
      @material = nil; @back_material = nil; @layer = entities.model.layers['Layer0']; @hidden = false; @attributes = {}
      edges.each { |e| e.faces << self unless e.faces.include?(self) }
      vertices.each { |v| v.faces << self unless v.faces.include?(self) }
    end
    def typename; 'Face'; end
    def normal
      pts = @vertices.map(&:position)
      nx = ny = nz = 0.0
      pts.each_with_index do |a, i|
        b = pts[(i + 1) % pts.length]
        nx += (a.y - b.y) * (a.z + b.z)
        ny += (a.z - b.z) * (a.x + b.x)
        nz += (a.x - b.x) * (a.y + b.y)
      end
      l = Math.sqrt(nx**2 + ny**2 + nz**2)
      l > 1e-12 ? Geom::Vector3d.new(nx / l, ny / l, nz / l) : Geom::Vector3d.new(0, 0, 1)
    end
    def area
      pts = @vertices.map(&:position)
      nx = ny = nz = 0.0
      pts.each_with_index do |a, i|
        b = pts[(i + 1) % pts.length]
        nx += a.y * b.z - a.z * b.y
        ny += a.z * b.x - a.x * b.z
        nz += a.x * b.y - a.y * b.x
      end
      Math.sqrt(nx**2 + ny**2 + nz**2) / 2.0
    end
    def bounds
      b = Bounds.new
      @vertices.each { |v| b.add(v.position) }
      b
    end
    def erase!
      @edges.dup.each { |e| e.faces.delete(self) }
      @vertices.dup.each { |v| v.faces.delete(self) }
      @entities.remove_face(self)
      self
    end
    def get_attribute(dict, key, default = nil); (@attributes[dict] || {})[key] || default; end
    def set_attribute(dict, key, value); (@attributes[dict] ||= {})[key] = value; end
  end

  class TextEntity
    attr_accessor :text, :point, :layer
    def initialize(text, point); @text = text; @point = point; @layer = nil; end
    def typename; 'Text'; end
    def erase!; self; end
  end

  class DimensionEntity
    attr_accessor :p1, :p2, :offset, :layer
    def initialize(p1, p2, offset); @p1 = p1; @p2 = p2; @offset = offset; @layer = nil; end
    def typename; 'DimensionLinear'; end
    def erase!; self; end
  end

  class Entities
    include Enumerable
    attr_reader :model, :items
    def initialize(model, owner = nil)
      @model = model; @owner = owner; @items = []
      @vertices = {}; @edges = {}
    end
    def each(&block); @items.each(&block); end
    def length; @items.length; end
    def [](i); @items[i]; end
    def to_a; @items.dup; end
    def typename; 'Entities'; end
    def vkey(p); "#{p.x.round(6)},#{p.y.round(6)},#{p.z.round(6)}"; end
    def get_vertex(p)
      k = vkey(p)
      @vertices[k] ||= Vertex.new(p)
    end
    def ekey(a, b)
      ka = vkey(a); kb = vkey(b)
      ka < kb ? "#{ka}|#{kb}" : "#{kb}|#{ka}"
    end
    def get_edge(va, vb)
      k = ekey(va.position, vb.position)
      @edges[k] ||= Edge.new(va, vb, self)
    end
    def remove_edge(edge)
      @edges.delete(ekey(edge.start, edge.end))
      edge.start_vertex.edges.delete(edge)
      edge.end_vertex.edges.delete(edge)
    end
    def remove_face(face)
      @items.delete(face)
    end
    def create_face_from_vertices(vertices, edges)
      return nil if vertices.length < 3
      key = vertices.map { |v| vkey(v.position) }.sort.join(';')
      return nil if @items.any? { |f| f.is_a?(Face) && f.vertices.map { |v| vkey(v.position) }.sort.join(';') == key }
      f = Face.new(vertices, edges, self)
      @items << f
      f
    end
    def add_face(points)
      pts = points.map { |p| p.is_a?(Geom::Point3d) ? p : Geom::Point3d.new(*p) }
      return nil if pts.length < 3
      verts = pts.map { |p| get_vertex(p) }
      edges = []
      verts.each_with_index { |v, i| edges << get_edge(v, verts[(i + 1) % verts.length]) }
      create_face_from_vertices(verts, edges)
    end
    def add_line(p1, p2)
      v1 = get_vertex(p1); v2 = get_vertex(p2)
      e = get_edge(v1, v2)
      @items << e unless @items.include?(e)
      e
    end
    def add_edges(points)
      pts = points.map { |p| p.is_a?(Geom::Point3d) ? p : Geom::Point3d.new(*p) }
      out = []
      (0...pts.length - 1).each { |i| out << add_line(pts[i], pts[i + 1]) }
      out
    end
    def add_circle(center, normal, radius, segments = 24)
      c = center.is_a?(Geom::Point3d) ? center : Geom::Point3d.new(*center)
      n = normal.is_a?(Geom::Vector3d) ? normal : Geom::Vector3d.new(*normal)
      nl = n.length
      nx, ny, nz = n.x / nl, n.y / nl, n.z / nl
      rx, ry, rz = nz.abs > 0.9 ? [1.0, 0.0, 0.0] : [0.0, 0.0, 1.0]
      ux = ry * nz - rz * ny; uy = rz * nx - rx * nz; uz = rx * ny - ry * nx
      ul = Math.sqrt(ux**2 + uy**2 + uz**2); ux /= ul; uy /= ul; uz /= ul
      vx = ny * uz - nz * uy; vy = nz * ux - nx * uz; vz = nx * uy - ny * ux
      pts = (0...segments).map do |i|
        a = i.to_f / segments * Math::PI * 2
        Geom::Point3d.new(c.x + (ux * Math.cos(a) + vx * Math.sin(a)) * radius, c.y + (uy * Math.cos(a) + vy * Math.sin(a)) * radius, c.z + (uz * Math.cos(a) + vz * Math.sin(a)) * radius)
      end
      edges = add_edges(pts + [pts[0]])
      add_face(pts)
      edges
    end
    def add_arc(center, normal, start_angle, end_angle, radius, segments = 12)
      c = center.is_a?(Geom::Point3d) ? center : Geom::Point3d.new(*center)
      n = normal.is_a?(Geom::Vector3d) ? normal : Geom::Vector3d.new(*normal)
      nl = n.length
      nx, ny, nz = n.x / nl, n.y / nl, n.z / nl
      rx, ry, rz = nz.abs > 0.9 ? [1.0, 0.0, 0.0] : [0.0, 0.0, 1.0]
      ux = ry * nz - rz * ny; uy = rz * nx - rx * nz; uz = rx * ny - ry * nx
      ul = Math.sqrt(ux**2 + uy**2 + uz**2); ux /= ul; uy /= ul; uz /= ul
      vx = ny * uz - nz * uy; vy = nz * ux - nx * uz; vz = nx * uy - ny * ux
      pts = (0..segments).map do |i|
        a = start_angle + (end_angle - start_angle) * i.to_f / segments
        Geom::Point3d.new(c.x + (ux * Math.cos(a) + vx * Math.sin(a)) * radius, c.y + (uy * Math.cos(a) + vy * Math.sin(a)) * radius, c.z + (uz * Math.cos(a) + vz * Math.sin(a)) * radius)
      end
      add_edges(pts)
    end
    def add_group
      g = Group.new(@model, self)
      @items << g
      g
    end
    def add_text(text, point)
      t = TextEntity.new(text, point)
      @items << t
      t
    end
    def add_dimension_linear(p1, p2, offset)
      d = DimensionEntity.new(p1, p2, offset)
      @items << d
      d
    end
    def clear!
      @items = []
      @vertices = {}
      @edges = {}
      self
    end
    def erase(entity)
      entity.respond_to?(:erase!) ? entity.erase! : @items.delete(entity)
    end
    def bounds
      b = Bounds.new
      @items.each do |e|
        if e.is_a?(Face)
          b.merge(e.bounds)
        elsif e.is_a?(Edge)
          b.add(e.start); b.add(e.end)
        elsif e.respond_to?(:bounds)
          b.merge(e.bounds)
        elsif e.is_a?(TextEntity)
          b.add(e.point)
        end
      end
      b
    end
    def to_a_h
      @items.map do |e|
        if e.is_a?(Group)
          { kind: 'group', name: e.name, layer: e.layer&.name, material: e.material&.name, hidden: e.hidden, transform: { translation: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, attributes: e.attributes, entities: e.entities.to_a_h }
        elsif e.is_a?(ComponentInstance)
          { kind: 'component', name: e.definition&.name || e.name, layer: e.layer&.name, material: e.material&.name, hidden: e.hidden, transform: { translation: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] }, attributes: e.attributes, definition: { name: e.definition&.name, entities: e.definition&.entities&.to_a_h || [] } }
        elsif e.is_a?(Face)
          { kind: 'face', points: e.vertices.map { |v| v.position.to_a }, material: e.material&.name, backMaterial: e.back_material&.name, layer: e.layer&.name, hidden: e.hidden }
        elsif e.is_a?(Edge)
          next nil unless e.faces.empty?
          { kind: 'edge', start: e.start.to_a, end: e.end.to_a, layer: e.layer&.name, material: e.material&.name }
        elsif e.is_a?(TextEntity)
          { kind: 'text', text: e.text, point: e.point.to_a, layer: e.layer&.name }
        elsif e.is_a?(DimensionEntity)
          { kind: 'dimension', p1: e.p1.to_a, p2: e.p2.to_a, offset: e.offset.to_a }
        end
      end.compact
    end
  end

  class Group
    attr_accessor :name, :entities, :layer, :material, :hidden, :attributes
    def initialize(model, parent = nil)
      @model = model; @parent = parent; @name = ''; @entities = Entities.new(model, self)
      @layer = model.layers['Layer0']; @material = nil; @hidden = false; @attributes = {}
    end
    def typename; 'Group'; end
    def bounds; @entities.bounds; end
    def get_attribute(dict, key, default = nil); (@attributes[dict] || {})[key] || default; end
    def set_attribute(dict, key, value); (@attributes[dict] ||= {})[key] = value; end
    def erase!
      @parent.items.delete(self) if @parent
      self
    end
  end

  class ComponentDefinition
    attr_accessor :name, :entities
    def initialize(model, name); @model = model; @name = name; @entities = Entities.new(model, self); end
    def bounds; @entities.bounds; end
  end

  class ComponentInstance
    attr_accessor :definition, :name, :layer, :material, :hidden, :attributes
    def initialize(model, definition, parent = nil)
      @model = model; @definition = definition; @parent = parent; @name = definition&.name || ''
      @layer = model.layers['Layer0']; @material = nil; @hidden = false; @attributes = {}
    end
    def typename; 'ComponentInstance'; end
    def bounds; @definition ? @definition.bounds : Bounds.new; end
    def get_attribute(dict, key, default = nil); (@attributes[dict] || {})[key] || default; end
    def set_attribute(dict, key, value); (@attributes[dict] ||= {})[key] = value; end
    def erase!; @parent.items.delete(self) if @parent; self; end
  end

  class Definitions
    include Enumerable
    def initialize(model); @model = model; @items = []; end
    def each(&block); @items.each(&block); end
    def length; @items.length; end
    def add(name); @items.find { |d| d.name == name } || (@items << ComponentDefinition.new(@model, name)).last; end
    def purge_unused; @items.length; end
  end

  class Selection
    include Enumerable
    def initialize(model); @model = model; @items = []; end
    def each(&block); @items.each(&block); end
    def length; @items.length; end
    def add(e); @items << e unless @items.include?(e); self; end
    def clear; @items = []; self; end
    def include?(e); @items.include?(e); end
  end

  class ShadowInfo
    def initialize
      @data = { 'DisplayShadows' => false, 'Latitude' => -6.2, 'Longitude' => 106.8, 'TZOffset' => 7.0, 'ShadowTime' => Time.utc(2026, 6, 21, 12, 0, 0) }
    end
    def [](key); @data[key]; end
    def []=(key, value); @data[key] = value; end
    def to_h
      out = {}
      @data.each { |k, v| out[k] = v.is_a?(Time) ? v.utc.iso8601 : v }
      out
    end
  end

  class Page
    attr_accessor :name, :camera, :hidden_layers
    def initialize(name, camera, hidden_layers = []); @name = name; @camera = camera; @hidden_layers = hidden_layers; end
  end

  class Pages
    include Enumerable
    def initialize(model); @model = model; @items = []; end
    def each(&block); @items.each(&block); end
    def length; @items.length; end
    def add(name)
      hidden = @model.layers.select { |l| !l.visible? }.map(&:name)
      p = Page.new(name, @model.active_view.camera, hidden)
      @items << p
      p
    end
  end

  class View
    attr_accessor :camera
    def initialize(model); @model = model; @camera = Camera.new; end
    def invalidate; true; end
    def zoom_extents
      b = @model.bounds
      return false unless b.valid?
      c = b.center
      diag = [b.diagonal, 100.0].max
      eye = Geom::Point3d.new(c.x + diag * 0.72, c.y - diag * 0.95, c.z + diag * 0.62)
      cam = Camera.new(eye, c, Geom::Vector3d.new(0, 0, 1), true)
      cam.fov = 35.0
      @camera = cam
      true
    end
    def zoom(factor)
      cam = @camera
      dx = cam.eye.x - cam.target.x; dy = cam.eye.y - cam.target.y; dz = cam.eye.z - cam.target.z
      s = factor.to_f
      cam.eye = Geom::Point3d.new(cam.target.x + dx * s, cam.target.y + dy * s, cam.target.z + dz * s)
      true
    end
    def write_image(filename: nil, width: 1600, height: 900, antialias: true, **opts)
      path = filename || File.join(Dir.tmpdir, 'selm_screenshot.png')
      res = SELMRecovery.call_helper('render_png', { model: @model.to_h, path: path, width: width.to_i, height: height.to_i })
      res['ok'] == true
    end
  end

  class Model
    attr_accessor :title, :path, :description, :entities, :selection, :layers, :materials, :definitions, :active_view, :shadow_info, :pages, :attributes
    def initialize(title = 'Untitled', path = nil)
      @title = title; @path = path; @description = ''
      @layers = Layers.new(self); @materials = Materials.new(self); @definitions = Definitions.new(self)
      @entities = Entities.new(self, nil); @selection = Selection.new(self)
      @active_view = View.new(self); @shadow_info = ShadowInfo.new; @pages = Pages.new(self)
      @attributes = {}; @snapshot = nil
    end
    def typename; 'Model'; end
    def bounds; @entities.bounds; end
    def start_operation(name = 'operation', disable_ui = false)
      @snapshot = to_h
      true
    end
    def commit_operation
      @snapshot = nil
      true
    end
    def abort_operation
      load_from_h!(@snapshot) if @snapshot
      @snapshot = nil
      true
    end
    def get_attribute(dict, key, default = nil); (@attributes[dict] || {})[key] || default; end
    def set_attribute(dict, key, value); (@attributes[dict] ||= {})[key] = value; end
    def to_h
      {
        title: @title, path: @path, description: @description,
        layers: @layers.to_a_h, materials: @materials.to_a_h,
        entities: @entities.to_a_h, camera: @active_view.camera.to_h,
        shadow: @shadow_info.to_h, pages: @pages.map { |p| { name: p.name, camera: p.camera.to_h, hiddenLayers: p.hidden_layers } },
        attributes: @attributes, units: 'mm'
      }
    end
    def load_from_h!(h)
      @title = h['title'] || @title
      @path = h['path'] if h.key?('path')
      @description = h['description'] || ''
      @layers = Layers.new(self)
      (h['layers'] || []).each do |l|
        layer = @layers.add(l['name'])
        layer.color = Color.new(*(l['color'] || [120, 120, 120, 255]))
        layer.visible = l['visible'] != false
      end
      @materials = Materials.new(self)
      (h['materials'] || []).each do |m|
        mat = @materials.add(m['name'])
        mat.color = Color.new(*(m['color'] || [200, 200, 200, 255]))
        mat.opacity = m['opacity'] || 1.0
      end
      @entities = Entities.new(self, nil)
      load_entities(@entities, h['entities'] || [])
      @active_view = View.new(self)
      @active_view.camera = h['camera'] ? Camera.from_h(h['camera']) : Camera.new
      @shadow_info = ShadowInfo.new
      (h['shadow'] || {}).each { |k, v| @shadow_info[k] = v }
      @pages = Pages.new(self)
      (h['pages'] || []).each { |p| @pages.instance_variable_get(:@items) << Page.new(p['name'], p['camera'] ? Camera.from_h(p['camera']) : nil, p['hiddenLayers'] || []) }
      @attributes = h['attributes'] || {}
      self
    end
    def load_entities(target, list)
      list.each do |item|
        case item['kind']
        when 'group'
          g = target.add_group
          g.name = item['name'] || ''
          g.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
          g.material = item['material'] ? @materials.add(item['material']) : nil
          g.hidden = item['hidden'] == true
          g.attributes = item['attributes'] || {}
          load_entities(g.entities, item['entities'] || [])
        when 'component'
          defn = @definitions.add(item['name'] || 'Component')
          load_entities(defn.entities, item.dig('definition', 'entities') || []) if defn.entities.length == 0
          inst = ComponentInstance.new(self, defn, target)
          inst.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
          inst.material = item['material'] ? @materials.add(item['material']) : nil
          inst.hidden = item['hidden'] == true
          inst.attributes = item['attributes'] || {}
          target.items << inst
        when 'face'
          f = target.add_face((item['points'] || []).map { |p| Geom::Point3d.new(*p) })
          next unless f
          f.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
          f.material = item['material'] ? @materials.add(item['material']) : nil
          f.back_material = item['backMaterial'] ? @materials.add(item['backMaterial']) : nil
          f.hidden = item['hidden'] == true
        when 'edge'
          e = target.add_line(Geom::Point3d.new(*item['start']), Geom::Point3d.new(*item['end']))
          e.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
        when 'text'
          t = target.add_text(item['text'], Geom::Point3d.new(*item['point']))
          t.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
        when 'dimension'
          d = target.add_dimension_linear(Geom::Point3d.new(*item['p1']), Geom::Point3d.new(*item['p2']), Geom::Vector3d.new(*item['offset']))
          d.layer = @layers[item['layer']] || @layers.add(item['layer'] || 'Layer0')
        end
      end
    end
    def merge_from_h!(h)
      (h['layers'] || []).each do |l|
        layer = @layers.add(l['name'])
        layer.color = Color.new(*(l['color'] || [120, 120, 120, 255]))
        layer.visible = l['visible'] != false
      end
      (h['materials'] || []).each do |m|
        mat = @materials.add(m['name'])
        mat.color = Color.new(*(m['color'] || [200, 200, 200, 255]))
      end
      load_entities(@entities, h['entities'] || [])
      self
    end
    def save(path = nil)
      target = path || @path
      return false unless target
      res = SELMRecovery.call_helper('save_skp', { model: to_h, path: target })
      @path = target if res['ok']
      res['ok'] == true
    end
    def export(path, options = {})
      ext = File.extname(path).delete('.').downcase
      res = SELMRecovery.call_helper("export_#{ext}", { model: to_h, path: path, options: options || {} })
      res['ok'] == true
    end
    def import(path, options = {})
      ext = File.extname(path).delete('.').downcase
      res = SELMRecovery.call_helper("import_#{ext}", { path: path, options: options || {} })
      if res['ok'] && res['model']
        merge_from_h!(res['model'])
        true
      else
        false
      end
    end
  end

  class << self
    def version; VERSION; end
    def active_model; @active_model ||= Model.new; end
    def active_model=(m); @active_model = m; end
  end
end

module UI
  @timers = {}
  @next_timer = 0
  class << self
    def start_timer(interval, repeat = true, &block)
      id = (@next_timer += 1)
      @timers[id] = Thread.new do
        loop do
          sleep interval
          break unless @timers.key?(id)
          begin
            block.call
          rescue => e
            warn "SELM timer error: #{e.class}: #{e.message}"
          end
          break unless repeat
        end
      end
      id
    end
    def stop_timer(id)
      t = @timers.delete(id)
      t&.kill
      nil
    end
    def menu(name = 'Plugins')
      @menus ||= {}
      @menus[name] ||= Menu.new(name)
    end
    def messagebox(msg)
      puts "[SELM UI] #{msg}"
      true
    end
  end

  class Menu
    attr_reader :name, :items
    def initialize(name); @name = name; @items = []; end
    def add_item(label, &block); @items << [label, block]; end
    def add_separator; @items << [:separator, nil]; end
  end
end

module Kernel
  def file_loaded?(file)
    ($selm_loaded_files ||= []).include?(file)
  end
  def file_loaded(file)
    ($selm_loaded_files ||= []) << file
  end
end
