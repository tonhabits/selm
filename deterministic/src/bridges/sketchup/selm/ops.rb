module SELM
  module Ops
    extend self
    MM_PER_INCH = 25.4

    def mm(v)
      v.to_f / MM_PER_INCH
    end

    def to_mm(v)
      v.to_f * MM_PER_INCH
    end

    def dispatch(action, params = {})
      params ||= {}
      case action.to_s
      when 'status' then status
      when 'inspect' then inspect_model
      when 'create_solids' then create_solids(params)
      when 'clear' then clear_model(params)
      when 'make_faces' then make_faces(params)
      when 'cleanup' then cleanup(params)
      when 'select' then select_entities(params)
      when 'apply_material' then apply_material(params)
      when 'export_dxf' then export_dxf(params)
      when 'import_dxf' then import_dxf(params)
      when 'save' then save_model(params)
      when 'screenshot' then screenshot(params)
      when 'camera' then set_camera(params)
      when 'set_shadow' then set_shadow(params)
      when 'list_entities' then list_entities(params)
      when 'delete_by_tag' then delete_by_tag(params)
      when 'zoom_extents' then zoom_extents
      when 'create_demo_house' then create_demo_house
      else { ok: false, error: "Unknown action: #{action}" }
      end
    rescue => e
      { ok: false, error: "#{e.class}: #{e.message}", backtrace: (e.backtrace || []).first(5) }
    end

    def status
      model = Sketchup.active_model
      {
        ok: true,
        service: 'selm-sketchup-bridge',
        version: SELM::VERSION,
        sketchup: Sketchup.version,
        ruby: RUBY_VERSION,
        model: model ? model.title : nil,
        path: model ? model.path : nil,
        entities: model ? model.entities.length : 0,
        selection: model ? model.selection.length : 0,
        layers: model ? model.layers.length : 0,
        materials: model ? model.materials.length : 0,
        port: SELM::Bridge.port
      }
    end

    def inspect_model
      model = Sketchup.active_model
      counts = Hash.new(0)
      model.entities.each { |e| counts[e.typename] += 1 }
      bounds = model.bounds
      {
        ok: true,
        title: model.title,
        path: model.path,
        counts: counts,
        entities: model.entities.length,
        layers: model.layers.map { |l| { name: l.name, visible: l.visible? } },
        materials: model.materials.map { |m| { name: m.name, color: m.color.to_a[0, 3] } },
        bounds_mm: {
          min: [to_mm(bounds.min.x), to_mm(bounds.min.y), to_mm(bounds.min.z)],
          max: [to_mm(bounds.max.x), to_mm(bounds.max.y), to_mm(bounds.max.z)]
        },
        groups: model.entities.grep(Sketchup::Group).map do |g|
          {
            name: g.name,
            layer: g.layer.name,
            entities: g.entities.length,
            selm_id: g.get_attribute('selm', 'id'),
            selm_type: g.get_attribute('selm', 'type')
          }
        end.first(300)
      }
    end

    def create_solids(params)
      model = Sketchup.active_model
      solids = params['solids'] || []
      clear = params['clear'] == true
      model.start_operation('SELM Create Solids', true)
      model.entities.clear! if clear
      created = 0
      solids.each do |s|
        verts = (s['vertices'] || []).map { |v| Geom::Point3d.new(mm(v[0]), mm(v[1]), mm(v[2])) }
        next if verts.length < 3
        group = model.entities.add_group
        group.name = s['name'] || "SELM #{s['type'] || 'element'}"
        layer_name = s['layer'] || 'SELM'
        layer = model.layers[layer_name] || model.layers.add(layer_name)
        group.layer = layer
        mat = nil
        if s['material']
          mat = model.materials[s['material']] || model.materials.add(s['material'])
          if s['color']
            c = s['color'].to_s.sub('#', '')
            if c.length == 6
              mat.color = Sketchup::Color.new(c[0, 2].to_i(16), c[2, 2].to_i(16), c[4, 2].to_i(16))
            end
          end
        end
        ents = group.entities
        (s['faces'] || []).each do |f|
          pts = f.map { |i| verts[i] }.compact
          next if pts.length < 3
          face = ents.add_face(pts)
          next unless face
          if mat
            face.material = mat
            face.back_material = mat
          end
        end
        group.set_attribute('selm', 'id', s['id']) if s['id']
        group.set_attribute('selm', 'type', s['type']) if s['type']
        created += 1
      end
      model.commit_operation
      model.active_view.invalidate
      { ok: true, created: created, cleared: clear, entities: model.entities.length }
    rescue => e
      model.abort_operation rescue nil
      raise e
    end

    def clear_model(params)
      model = Sketchup.active_model
      return { ok: false, error: 'confirm=true required' } unless params['confirm'] == true
      model.start_operation('SELM Clear', true)
      model.entities.clear!
      model.commit_operation
      model.active_view.invalidate
      { ok: true, entities: model.entities.length }
    end

    def make_faces(params)
      model = Sketchup.active_model
      scope = params['selection'] == true ? model.selection : model.entities
      edges = scope.grep(Sketchup::Edge)
      before = model.entities.grep(Sketchup::Face).length
      model.start_operation('SELM Make Faces', true)
      edges.each do |edge|
        next if edge.faces.length > 0
        begin
          edge.find_faces if edge.respond_to?(:find_faces)
        rescue => e
          # skip individual edge failures
        end
      end
      model.commit_operation
      after = model.entities.grep(Sketchup::Face).length
      { ok: true, edges: edges.length, faces_before: before, faces_after: after, created: after - before }
    end

    def cleanup(params)
      model = Sketchup.active_model
      model.start_operation('SELM CleanUp', true)
      removed_edges = 0
      model.entities.grep(Sketchup::Edge).each do |e|
        if e.length < 0.001
          begin
            e.erase!
            removed_edges += 1
          rescue => ex
          end
        end
      end
      model.definitions.purge_unused
      model.materials.purge_unused
      model.layers.purge_unused
      model.commit_operation
      {
        ok: true,
        removed_edges: removed_edges,
        entities: model.entities.length,
        definitions: model.definitions.length,
        materials: model.materials.length,
        layers: model.layers.length
      }
    end

    def select_entities(params)
      model = Sketchup.active_model
      model.selection.clear
      type = params['type']
      layer = params['layer']
      material = params['material']
      name_includes = params['nameIncludes']
      count = 0
      model.entities.each do |e|
        next unless e.is_a?(Sketchup::Group) || e.is_a?(Sketchup::ComponentInstance) || e.is_a?(Sketchup::Face) || e.is_a?(Sketchup::Edge)
        if type
          t = type.to_s.downcase
          ok_type = (t == 'group' && e.is_a?(Sketchup::Group)) ||
                    (t == 'component' && e.is_a?(Sketchup::ComponentInstance)) ||
                    (t == 'face' && e.is_a?(Sketchup::Face)) ||
                    (t == 'edge' && e.is_a?(Sketchup::Edge))
          next unless ok_type
        end
        if layer && (e.respond_to?(:layer) ? e.layer.name : nil) != layer
          next
        end
        if name_includes && !(e.respond_to?(:name) && e.name.to_s.downcase.include?(name_includes.downcase))
          next
        end
        if material
          if e.is_a?(Sketchup::Group)
            faces = e.entities.grep(Sketchup::Face)
            next unless faces.any? { |f| f.material && f.material.name == material }
          elsif e.respond_to?(:material)
            next unless e.material && e.material.name == material
          end
        end
        model.selection.add(e)
        count += 1
      end
      { ok: true, selected: count }
    end

    def apply_material(params)
      model = Sketchup.active_model
      name = params['name'] || 'SELM Material'
      mat = model.materials[name] || model.materials.add(name)
      if params['color']
        c = params['color'].to_s.sub('#', '')
        if c.length == 6
          mat.color = Sketchup::Color.new(c[0, 2].to_i(16), c[2, 2].to_i(16), c[4, 2].to_i(16))
        end
      end
      target = params['target'] || 'selection'
      count = 0
      model.start_operation('SELM Apply Material', true)
      if target == 'selection'
        model.selection.each do |e|
          if e.is_a?(Sketchup::Group)
            e.entities.grep(Sketchup::Face).each { |f| f.material = mat; f.back_material = mat; count += 1 }
          elsif e.respond_to?(:material=)
            e.material = mat
            count += 1
          end
        end
      else
        model.entities.grep(Sketchup::Group).each do |g|
          if target == 'all' || (target == 'layer' && g.layer.name == params['layer'])
            g.entities.grep(Sketchup::Face).each { |f| f.material = mat; f.back_material = mat; count += 1 }
          end
        end
      end
      model.commit_operation
      { ok: true, material: name, faces: count }
    end

    def export_dxf(params)
      model = Sketchup.active_model
      path = params['path']
      return { ok: false, error: 'path required' } unless path
      begin
        require 'fileutils'
        FileUtils.mkdir_p(File.dirname(path)) unless Dir.exist?(File.dirname(path))
      rescue => e
      end
      options = {
        :acad_version => params['version'] || '2000',
        :faces_flag => true,
        :edges => true,
        :construction_geometry => false,
        :dimension_lines => true,
        :text => true,
        :materials => true,
        :layers => true,
        :show_summary => false
      }
      ok = false
      begin
        ok = model.export(path, options)
      rescue => e
        begin
          ok = model.export(path)
        rescue => e2
          return { ok: false, error: "#{e2.class}: #{e2.message}" }
        end
      end
      { ok: ok ? true : false, path: path, exists: File.exist?(path), size: (File.size(path) rescue 0) }
    end

    def import_dxf(params)
      model = Sketchup.active_model
      path = params['path']
      return { ok: false, error: 'path required' } unless path
      ok = model.import(path, { :show_summary => false })
      { ok: ok ? true : false, path: path, entities: model.entities.length }
    rescue => e
      { ok: false, error: "#{e.class}: #{e.message}" }
    end

    def save_model(params)
      model = Sketchup.active_model
      path = params['path']
      if path
        ok = model.save(path)
        { ok: ok ? true : false, path: path }
      else
        ok = model.save
        { ok: ok ? true : false, path: model.path }
      end
    end

    def screenshot(params)
      model = Sketchup.active_model
      path = params['path'] || File.join(Dir.tmpdir, 'selm_screenshot.png')
      w = params['width'] || 1600
      h = params['height'] || 900
      ok = model.active_view.write_image(filename: path, width: w, height: h, antialias: true)
      { ok: ok ? true : false, path: path, exists: File.exist?(path) }
    end

    def set_camera(params)
      model = Sketchup.active_model
      view = model.active_view
      if params['zoom'] == true
        view.zoom_extents
        return { ok: true, zoomed: true }
      end
      eye = params['eye'] || [10000, -10000, 8000]
      target = params['target'] || [5000, 4000, 0]
      up = params['up'] || [0, 0, 1]
      cam = Sketchup::Camera.new(
        Geom::Point3d.new(mm(eye[0]), mm(eye[1]), mm(eye[2])),
        Geom::Point3d.new(mm(target[0]), mm(target[1]), mm(target[2])),
        Geom::Vector3d.new(up[0], up[1], up[2]),
        params['perspective'] != false
      )
      view.camera = cam
      { ok: true }
    end

    def set_shadow(params)
      model = Sketchup.active_model
      si = model.shadow_info
      si['DisplayShadows'] = true
      si['Latitude'] = params['lat'] || -6.2
      si['Longitude'] = params['lon'] || 106.8
      si['TZOffset'] = params['tz'] || 7.0
      if params['date']
        tz = (params['tz'] || 7.0).to_f
        sign = tz >= 0 ? '+' : '-'
        offset = format('%s%02d:%02d', sign, tz.abs.floor, ((tz.abs - tz.abs.floor) * 60).round)
        t = Time.new(params['date'][0, 4].to_i, params['date'][5, 2].to_i, params['date'][8, 2].to_i, (params['hour'] || 12).to_i, 0, 0, offset)
        si['ShadowTime'] = t
      end
      { ok: true, latitude: si['Latitude'], longitude: si['Longitude'], time: si['ShadowTime'].to_s }
    end

    def list_entities(params)
      model = Sketchup.active_model
      limit = params['limit'] || 500
      out = []
      model.entities.each do |e|
        break if out.length >= limit
        if e.is_a?(Sketchup::Group)
          b = e.bounds
          out << {
            kind: 'group',
            name: e.name,
            layer: e.layer.name,
            entities: e.entities.length,
            selm_id: e.get_attribute('selm', 'id'),
            selm_type: e.get_attribute('selm', 'type'),
            bounds_mm: {
              min: [to_mm(b.min.x), to_mm(b.min.y), to_mm(b.min.z)],
              max: [to_mm(b.max.x), to_mm(b.max.y), to_mm(b.max.z)]
            }
          }
        elsif e.is_a?(Sketchup::ComponentInstance)
          out << { kind: 'component', name: e.definition.name, layer: e.layer.name }
        else
          out << { kind: e.typename }
        end
      end
      { ok: true, count: out.length, entities: out }
    end

    def delete_by_tag(params)
      model = Sketchup.active_model
      id = params['id']
      type = params['type']
      name = params['name']
      removed = 0
      model.start_operation('SELM Delete', true)
      model.entities.to_a.each do |e|
        next unless e.is_a?(Sketchup::Group)
        match = (id && e.get_attribute('selm', 'id') == id) ||
                (type && e.get_attribute('selm', 'type') == type) ||
                (name && e.name == name)
        if match
          e.erase!
          removed += 1
        end
      end
      model.commit_operation
      { ok: true, removed: removed }
    end

    def zoom_extents
      Sketchup.active_model.active_view.zoom_extents
      { ok: true }
    end

    def create_demo_house
      model = Sketchup.active_model
      model.start_operation('SELM Demo House', true)
      g = model.entities.add_group
      g.name = 'SELM Demo House'
      ents = g.entities
      w = 6000.0
      d = 4000.0
      h = 2800.0
      pts = [
        [0, 0, 0], [w, 0, 0], [w, d, 0], [0, d, 0],
        [0, 0, h], [w, 0, h], [w, d, h], [0, d, h]
      ].map { |p| Geom::Point3d.new(mm(p[0]), mm(p[1]), mm(p[2])) }
      [[0, 1, 2, 3], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].each do |f|
        ents.add_face(f.map { |i| pts[i] })
      end
      ridge1 = Geom::Point3d.new(mm(0), mm(d / 2), mm(h + 1200))
      ridge2 = Geom::Point3d.new(mm(w), mm(d / 2), mm(h + 1200))
      ents.add_face([pts[4], pts[5], ridge2, ridge1])
      ents.add_face([pts[6], pts[7], ridge1, ridge2])
      ents.add_face([pts[7], pts[4], ridge1])
      ents.add_face([pts[5], pts[6], ridge2])
      model.commit_operation
      model.active_view.zoom_extents
      { ok: true, group: g.name }
    rescue => e
      model.abort_operation rescue nil
      { ok: false, error: "#{e.class}: #{e.message}" }
    end
  end
end
