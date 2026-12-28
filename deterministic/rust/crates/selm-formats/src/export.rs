use selm_core::design::*;
use selm_core::math::*;
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::collections::BTreeMap;

pub fn hex_to_rgb(hex: &str) -> [f32; 3] {
    let h = hex.trim_start_matches('#');
    let full = if h.len() == 3 {
        h.chars().flat_map(|c| [c, c]).collect::<String>()
    } else {
        format!("{:0<6}", h).chars().take(6).collect()
    };
    let r = u8::from_str_radix(&full[0..2], 16).unwrap_or(204) as f32 / 255.0;
    let g = u8::from_str_radix(&full[2..4], 16).unwrap_or(204) as f32 / 255.0;
    let b = u8::from_str_radix(&full[4..6], 16).unwrap_or(204) as f32 / 255.0;
    [r, g, b]
}

fn srgb_to_linear(c: f32) -> f32 {
    if c <= 0.04045 { c / 12.92 } else { ((c + 0.055) / 1.055).powf(2.4) }
}

fn face_normal(a: [f64; 3], b: [f64; 3], c: [f64; 3]) -> [f64; 3] {
    let u = sub3(b, a);
    let v = sub3(c, a);
    norm3(cross3(u, v))
}

struct TriMesh {
    positions: Vec<[f64; 3]>,
    normals: Vec<[f64; 3]>,
    indices: Vec<u32>,
}

fn element_mesh(el: &Element) -> TriMesh {
    let mut m = TriMesh { positions: Vec::new(), normals: Vec::new(), indices: Vec::new() };
    for s in &el.solids {
        for f in &s.faces {
            if f.len() < 3 { continue; }
            let a = s.vertices[f[0]];
            for i in 1..f.len() - 1 {
                let b = s.vertices[f[i]];
                let c = s.vertices[f[i + 1]];
                let n = face_normal(a, b, c);
                let base = m.positions.len() as u32;
                m.positions.push(a); m.positions.push(b); m.positions.push(c);
                m.normals.push(n); m.normals.push(n); m.normals.push(n);
                m.indices.push(base); m.indices.push(base + 1); m.indices.push(base + 2);
            }
        }
    }
    m
}

pub fn export_obj(design: &Design) -> String {
    let mut out = String::from("# SELM Rust OBJ\n");
    let mut v_off = 1usize;
    let mut vn_off = 1usize;
    for el in &design.elements {
        let mesh = element_mesh(el);
        if mesh.positions.is_empty() { continue; }
        let mat = design.resolve_material(&el.material);
        out.push_str(&format!("o {}\n", el.name.replace(' ', "_")));
        out.push_str(&format!("usemtl {}\n", el.material.clone().unwrap_or_else(|| "default".into())));
        for p in &mesh.positions { out.push_str(&format!("v {:.4} {:.4} {:.4}\n", p[0], p[1], p[2])); }
        for n in &mesh.normals { out.push_str(&format!("vn {:.5} {:.5} {:.5}\n", n[0], n[1], n[2])); }
        let _ = mat;
        for tri in mesh.indices.chunks(3) {
            let a = tri[0] as usize + v_off; let b = tri[1] as usize + v_off; let c = tri[2] as usize + v_off;
            let na = tri[0] as usize + vn_off; let nb = tri[1] as usize + vn_off; let nc = tri[2] as usize + vn_off;
            out.push_str(&format!("f {}//{} {}//{} {}//{}\n", a, na, b, nb, c, nc));
        }
        v_off += mesh.positions.len();
        vn_off += mesh.normals.len();
    }
    out
}

pub fn export_stl(design: &Design) -> String {
    let mut out = String::from("solid SELM\n");
    for el in &design.elements {
        let mesh = element_mesh(el);
        for tri in mesh.indices.chunks(3) {
            let a = mesh.positions[tri[0] as usize];
            let b = mesh.positions[tri[1] as usize];
            let c = mesh.positions[tri[2] as usize];
            let n = face_normal(a, b, c);
            out.push_str(&format!("  facet normal {:.6} {:.6} {:.6}\n    outer loop\n", n[0], n[1], n[2]));
            for p in [a, b, c] { out.push_str(&format!("      vertex {:.4} {:.4} {:.4}\n", p[0], p[1], p[2])); }
            out.push_str("    endloop\n  endfacet\n");
        }
    }
    out.push_str("endsolid SELM\n");
    out
}

pub fn export_glb(design: &Design) -> Vec<u8> {
    // Group triangles by material name
    let mut groups: BTreeMap<String, (Material, Vec<[f64; 3]>, Vec<[f64; 3]>, Vec<u32>)> = BTreeMap::new();
    for el in &design.elements {
        let mesh = element_mesh(el);
        if mesh.positions.is_empty() { continue; }
        let mat_name = el.material.clone().unwrap_or_else(|| "default".into());
        let mat = design.resolve_material(&el.material);
        let entry = groups.entry(mat_name).or_insert_with(|| (mat, Vec::new(), Vec::new(), Vec::new()));
        let base = entry.1.len() as u32;
        entry.1.extend(mesh.positions);
        entry.2.extend(mesh.normals);
        entry.3.extend(mesh.indices.iter().map(|i| i + base));
    }
    let mut bin: Vec<u8> = Vec::new();
    let mut buffer_views: Vec<Value> = Vec::new();
    let mut accessors: Vec<Value> = Vec::new();
    let mut materials: Vec<Value> = Vec::new();
    let mut primitives: Vec<Value> = Vec::new();
    let mut mat_index = 0usize;
    for (name, (mat, positions, normals, indices)) in &groups {
        let rgb = hex_to_rgb(&mat.color);
        let alpha = mat.opacity.unwrap_or(1.0) as f32;
        materials.push(json!({
            "name": name,
            "pbrMetallicRoughness": {
                "baseColorFactor": [srgb_to_linear(rgb[0]), srgb_to_linear(rgb[1]), srgb_to_linear(rgb[2]), alpha],
                "metallicFactor": 0.0,
                "roughnessFactor": mat.roughness,
            },
            "doubleSided": true,
        }));
        // POSITION
        let pos_bytes: Vec<u8> = positions.iter().flat_map(|p| {
            let a = p[0] as f32; let b = p[1] as f32; let c = p[2] as f32;
            [a.to_le_bytes(), b.to_le_bytes(), c.to_le_bytes()].concat()
        }).collect();
        let pos_off = bin.len();
        bin.extend_from_slice(&pos_bytes);
        while bin.len() % 4 != 0 { bin.push(0); }
        let pos_bv = buffer_views.len();
        buffer_views.push(json!({ "buffer": 0, "byteOffset": pos_off, "byteLength": pos_bytes.len(), "target": 34962 }));
        let mut min = [f32::INFINITY; 3];
        let mut max = [f32::NEG_INFINITY; 3];
        for p in positions {
            for i in 0..3 {
                let v = p[i] as f32;
                if v < min[i] { min[i] = v; }
                if v > max[i] { max[i] = v; }
            }
        }
        let pos_acc = accessors.len();
        accessors.push(json!({
            "bufferView": pos_bv, "byteOffset": 0, "componentType": 5126, "count": positions.len(),
            "type": "VEC3", "min": min, "max": max,
        }));
        // NORMAL
        let nor_bytes: Vec<u8> = normals.iter().flat_map(|p| {
            let a = p[0] as f32; let b = p[1] as f32; let c = p[2] as f32;
            [a.to_le_bytes(), b.to_le_bytes(), c.to_le_bytes()].concat()
        }).collect();
        let nor_off = bin.len();
        bin.extend_from_slice(&nor_bytes);
        while bin.len() % 4 != 0 { bin.push(0); }
        let nor_bv = buffer_views.len();
        buffer_views.push(json!({ "buffer": 0, "byteOffset": nor_off, "byteLength": nor_bytes.len(), "target": 34962 }));
        let nor_acc = accessors.len();
        accessors.push(json!({ "bufferView": nor_bv, "byteOffset": 0, "componentType": 5126, "count": normals.len(), "type": "VEC3" }));
        // INDICES (u32)
        let idx_bytes: Vec<u8> = indices.iter().flat_map(|i| i.to_le_bytes()).collect();
        let idx_off = bin.len();
        bin.extend_from_slice(&idx_bytes);
        while bin.len() % 4 != 0 { bin.push(0); }
        let idx_bv = buffer_views.len();
        buffer_views.push(json!({ "buffer": 0, "byteOffset": idx_off, "byteLength": idx_bytes.len(), "target": 34963 }));
        let idx_acc = accessors.len();
        accessors.push(json!({ "bufferView": idx_bv, "byteOffset": 0, "componentType": 5125, "count": indices.len(), "type": "SCALAR" }));
        primitives.push(json!({
            "attributes": { "POSITION": pos_acc, "NORMAL": nor_acc },
            "indices": idx_acc,
            "material": mat_index,
            "mode": 4,
        }));
        mat_index += 1;
    }
    while bin.len() % 4 != 0 { bin.push(0); }
    let gltf = json!({
        "asset": { "version": "2.0", "generator": "SELM Rust Exporter" },
        "scene": 0,
        "scenes": [{ "nodes": [0] }],
        "nodes": [{ "mesh": 0, "name": design.name }],
        "meshes": [{ "name": design.name, "primitives": primitives }],
        "materials": materials,
        "accessors": accessors,
        "bufferViews": buffer_views,
        "buffers": [{ "byteLength": bin.len() }],
    });
    let mut json_bytes = serde_json::to_vec(&gltf).unwrap_or_default();
    while json_bytes.len() % 4 != 0 { json_bytes.push(b' '); }
    let total = 12 + 8 + json_bytes.len() + 8 + bin.len();
    let mut out = Vec::with_capacity(total);
    out.extend_from_slice(b"glTF");
    out.extend_from_slice(&2u32.to_le_bytes());
    out.extend_from_slice(&(total as u32).to_le_bytes());
    out.extend_from_slice(&(json_bytes.len() as u32).to_le_bytes());
    out.extend_from_slice(b"JSON");
    out.extend_from_slice(&json_bytes);
    out.extend_from_slice(&(bin.len() as u32).to_le_bytes());
    out.extend_from_slice(b"BIN\0");
    out.extend_from_slice(&bin);
    out
}

fn ifc_guid(seed: &str) -> String {
    const ALPHABET: &[u8] = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz_$";
    let mut h = Sha256::new();
    h.update(seed.as_bytes());
    let digest = h.finalize();
    let mut bytes = [0u8; 16];
    bytes.copy_from_slice(&digest[..16]);
    bytes[0] &= 0x3F;
    let mut out = String::with_capacity(22);
    out.push(ALPHABET[((bytes[0] >> 6) & 0x03) as usize] as char);
    let mut bitpos = 2usize;
    for _ in 0..21 {
        let mut v = 0usize;
        for _ in 0..6 {
            let byte = bytes[bitpos / 8];
            let bit = (byte >> (7 - (bitpos % 8))) & 1;
            v = (v << 1) | bit as usize;
            bitpos += 1;
        }
        out.push(ALPHABET[v] as char);
    }
    out
}

fn step_str(s: &str) -> String {
    s.replace('\'', "''").replace(['\r', '\n'], " ")
}

pub fn export_ifc(design: &Design) -> String {
    let mut lines: Vec<String> = Vec::new();
    let mut next = 1usize;
    let mut add = |lines: &mut Vec<String>, text: String| -> usize {
        let id = next;
        next += 1;
        lines.push(format!("#{}={};", id, text));
        id
    };
    let person = add(&mut lines, "IFCPERSON($,$,'SELM User',$,$,$,$,$)".into());
    let org = add(&mut lines, "IFCORGANIZATION($,'SELM',$,$,$)".into());
    let porg = add(&mut lines, format!("IFCPERSONANDORGANIZATION(#{},#{},$)", person, org));
    let app = add(&mut lines, format!("IFCAPPLICATION(#{},'1.10.0','SELM Rust Exporter','SELM')", org));
    let owner = add(&mut lines, format!("IFCOWNERHISTORY(#{},#{},$,.NOCHANGE.,$,$,$,1798396246)", porg, app));
    let u_len = add(&mut lines, "IFCSIUNIT(*,.LENGTHUNIT.,.MILLI.,.METRE.)".into());
    let u_ang = add(&mut lines, "IFCSIUNIT(*,.PLANEANGLEUNIT.,$,.RADIAN.)".into());
    let u_sol = add(&mut lines, "IFCSIUNIT(*,.SOLIDANGLEUNIT.,$,.STERADIAN.)".into());
    let units = add(&mut lines, format!("IFCUNITASSIGNMENT((#{},#{},#{}))", u_len, u_ang, u_sol));
    let origin = add(&mut lines, "IFCCARTESIANPOINT((0.0,0.0,0.0))".into());
    let axis = add(&mut lines, format!("IFCAXIS2PLACEMENT3D(#{},$,$)", origin));
    let ctx = add(&mut lines, format!("IFCGEOMETRICREPRESENTATIONCONTEXT($,'Model',3,1.0E-5,#{},$)", axis));
    let _subctx = add(&mut lines, format!("IFCGEOMETRICREPRESENTATIONSUBCONTEXT('Annotation','Model',*,*,*,*,#{},$,.MODEL_VIEW.,$)", ctx));
    let project = add(&mut lines, format!("IFCPROJECT('{}',#{},'{}',$,$,$,$,(#{}),#{})", ifc_guid(&format!("project:{}", design.name)), owner, step_str(&design.name), ctx, units));
    let pl_site = add(&mut lines, format!("IFCLOCALPLACEMENT($,#{})", axis));
    let site = add(&mut lines, format!("IFCSITE('{}',#{},'Site',$,$,#{},$,$,.ELEMENT.,$,$,$,$,$)", ifc_guid("site"), owner, pl_site));
    let pl_bld = add(&mut lines, format!("IFCLOCALPLACEMENT(#{},#{})", pl_site, axis));
    let building = add(&mut lines, format!("IFCBUILDING('{}',#{},'Building',$,$,#{},$,$,.ELEMENT.,$,$,$)", ifc_guid("building"), owner, pl_bld));
    let pl_storey = add(&mut lines, format!("IFCLOCALPLACEMENT(#{},#{})", pl_bld, axis));
    let storey = add(&mut lines, format!("IFCBUILDINGSTOREY('{}',#{},'Level 0',$,$,#{},$,$,.ELEMENT.,0.0)", ifc_guid("storey"), owner, pl_storey));
    add(&mut lines, format!("IFCRELAGGREGATES('{}',#{},$,$,#{},(#{}) )", ifc_guid("agg1"), owner, project, site));
    add(&mut lines, format!("IFCRELAGGREGATES('{}',#{},$,$,#{},(#{}) )", ifc_guid("agg2"), owner, site, building));
    add(&mut lines, format!("IFCRELAGGREGATES('{}',#{},$,$,#{},(#{}) )", ifc_guid("agg3"), owner, building, storey));
    let mut products: Vec<usize> = Vec::new();
    let mut style_cache: BTreeMap<String, usize> = BTreeMap::new();
    for el in &design.elements {
        if el.solids.is_empty() { continue; }
        let mat = design.resolve_material(&el.material);
        let rgb = hex_to_rgb(&mat.color);
        let style_key = mat.color.clone();
        let psa = if let Some(&existing) = style_cache.get(&style_key) {
            existing
        } else {
            let col = add(&mut lines, format!("IFCCOLOURRGB($,{:.4},{:.4},{:.4})", rgb[0], rgb[1], rgb[2]));
            let render = add(&mut lines, format!("IFCSURFACESTYLERENDERING(#{},0.0000,$,$,$,$,$,$,.FLAT.)", col));
            let style = add(&mut lines, format!("IFCSURFACESTYLE('{}_Material',.BOTH.,(#{}))", step_str(&mat.color), render));
            let psa = add(&mut lines, format!("IFCPRESENTATIONSTYLEASSIGNMENT((#{}))", style));
            style_cache.insert(style_key, psa);
            psa
        };
        let mut face_sets: Vec<usize> = Vec::new();
        for s in &el.solids {
            if s.vertices.is_empty() || s.faces.is_empty() { continue; }
            let pts: Vec<String> = s.vertices.iter().map(|v| format!("({:.6},{:.6},{:.6})", v[0], v[1], v[2])).collect();
            let plist = add(&mut lines, format!("IFCCARTESIANPOINTLIST3D(({}))", pts.join(",")));
            let mut tris: Vec<String> = Vec::new();
            for f in &s.faces {
                if f.len() < 3 { continue; }
                for i in 1..f.len() - 1 {
                    tris.push(format!("({},{},{})", f[0] + 1, f[i] + 1, f[i + 1] + 1));
                }
            }
            if tris.is_empty() { continue; }
            let fset = add(&mut lines, format!("IFCTRIANGULATEDFACESET(#{},$,.T.,({}),$)", plist, tris.join(",")));
            add(&mut lines, format!("IFCSTYLEDITEM(#{},(#{}),$)", fset, psa));
            face_sets.push(fset);
        }
        if face_sets.is_empty() { continue; }
        let shape = add(&mut lines, format!("IFCSHAPEREPRESENTATION(#{},'Body','Tessellation',({}))", ctx, face_sets.iter().map(|i| format!("#{}", i)).collect::<Vec<_>>().join(",")));
        let pds = add(&mut lines, format!("IFCPRODUCTDEFINITIONSHAPE($,$,(#{}))", shape));
        let pl = add(&mut lines, format!("IFCLOCALPLACEMENT(#{},#{})", pl_storey, axis));
        let gid = ifc_guid(&format!("{}:{}:{}", el.kind, el.id, el.name));
        let name = step_str(&el.name);
        let prod = match el.kind.as_str() {
            "wall" => add(&mut lines, format!("IFCWALL('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            "floor" => add(&mut lines, format!("IFCSLAB('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            "roof" => add(&mut lines, format!("IFCROOF('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            "column" => add(&mut lines, format!("IFCCOLUMN('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            "beam" => add(&mut lines, format!("IFCBEAM('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            "door" => add(&mut lines, format!("IFCDOOR('{}',#{},'{}',$,$,#{},#{},$,$,$,$)", gid, owner, name, pl, pds)),
            "window" => add(&mut lines, format!("IFCWINDOW('{}',#{},'{}',$,$,#{},#{},$,$,$,$)", gid, owner, name, pl, pds)),
            "stair" => add(&mut lines, format!("IFCSTAIR('{}',#{},'{}',$,$,#{},#{},$,$)", gid, owner, name, pl, pds)),
            _ => add(&mut lines, format!("IFCBUILDINGELEMENTPROXY('{}',#{},'{}',$,$,#{},#{},$,.NOTDEFINED.)", gid, owner, name, pl, pds)),
        };
        products.push(prod);
        let p_id = add(&mut lines, format!("IFCPROPERTYSINGLEVALUE('id',$,IFCTEXT('{}'),$)", step_str(&el.id)));
        let p_type = add(&mut lines, format!("IFCPROPERTYSINGLEVALUE('type',$,IFCTEXT('{}'),$)", step_str(&el.kind)));
        let params_json = serde_json::to_string(&el.params).unwrap_or_default();
        let p_params = add(&mut lines, format!("IFCPROPERTYSINGLEVALUE('params',$,IFCTEXT('{}'),$)", step_str(&params_json)));
        let pset = add(&mut lines, format!("IFCPROPERTYSET('{}',#{},'Pset_selm',$,(#{},#{},#{}))", ifc_guid(&format!("pset:{}", el.id)), owner, p_id, p_type, p_params));
        add(&mut lines, format!("IFCRELDEFINESBYPROPERTIES('{}',#{},$,$,(#{}),#{})", ifc_guid(&format!("rel:{}", el.id)), owner, prod, pset));
    }
    if !products.is_empty() {
        let list = products.iter().map(|i| format!("#{}", i)).collect::<Vec<_>>().join(",");
        add(&mut lines, format!("IFCRELCONTAINEDINSPATIALSTRUCTURE('{}',#{},$,$,({}),#{})", ifc_guid("contained"), owner, list, storey));
    }
    let mut out = String::new();
    out.push_str("ISO-10303-21;\nHEADER;\n");
    out.push_str("FILE_DESCRIPTION(('ViewDefinition [CoordinationView]'),'2;1');\n");
    out.push_str("FILE_NAME('model.ifc','2026-01-01T00:00:00',('SELM Author'),('SELM Organization'),'SELM Rust IFC Exporter','SELM','');\n");
    out.push_str("FILE_SCHEMA(('IFC4'));\nENDSEC;\nDATA;\n");
    for l in &lines { out.push_str(l); out.push('\n'); }
    out.push_str("ENDSEC;\nEND-ISO-10303-21;\n");
    out
}

pub fn export_dae(design: &Design) -> String {
    let mut geoms = String::new();
    let mut nodes = String::new();
    let mut effects = String::new();
    let mut materials = String::new();
    let mut mat_ids: BTreeMap<String, String> = BTreeMap::new();
    let mut gi = 0usize;
    for el in &design.elements {
        let mesh = element_mesh(el);
        if mesh.positions.is_empty() { continue; }
        let mat_name = el.material.clone().unwrap_or_else(|| "default".into());
        let mat = design.resolve_material(&el.material);
        let rgb = hex_to_rgb(&mat.color);
        let mat_id = if let Some(existing) = mat_ids.get(&mat_name) {
            existing.clone()
        } else {
            let n = mat_ids.len();
            let mid = format!("mat{}", n);
            let eid = format!("eff{}", n);
            effects.push_str(&format!("    <effect id=\"{}\"><profile_COMMON><technique sid=\"common\"><lambert><diffuse><color>{:.4} {:.4} {:.4} {:.4}</color></diffuse></lambert></technique></profile_COMMON></effect>\n", eid, rgb[0], rgb[1], rgb[2], mat.opacity.unwrap_or(1.0)));
            materials.push_str(&format!("    <material id=\"{}\" name=\"{}\"><instance_effect url=\"#{}\"/></material>\n", mid, mat_name, eid));
            mat_ids.insert(mat_name.clone(), mid.clone());
            mid
        };
        let gid = format!("geom{}", gi);
        let pos: Vec<String> = mesh.positions.iter().map(|p| format!("{:.4} {:.4} {:.4}", p[0], p[1], p[2])).collect();
        let nor: Vec<String> = mesh.normals.iter().map(|n| format!("{:.5} {:.5} {:.5}", n[0], n[1], n[2])).collect();
        let p_indices: Vec<String> = mesh.indices.iter().map(|i| format!("{} {}", i, i)).collect();
        geoms.push_str(&format!(
            "    <geometry id=\"{gid}\" name=\"{name}\"><mesh>\n      <source id=\"{gid}-pos\"><float_array id=\"{gid}-pos-array\" count=\"{pc}\">{pv}</float_array><technique_common><accessor source=\"#{gid}-pos-array\" count=\"{vc}\" stride=\"3\"><param name=\"X\" type=\"float\"/><param name=\"Y\" type=\"float\"/><param name=\"Z\" type=\"float\"/></accessor></technique_common></source>\n      <source id=\"{gid}-nor\"><float_array id=\"{gid}-nor-array\" count=\"{nc}\">{nv}</float_array><technique_common><accessor source=\"#{gid}-nor-array\" count=\"{vc}\" stride=\"3\"><param name=\"X\" type=\"float\"/><param name=\"Y\" type=\"float\"/><param name=\"Z\" type=\"float\"/></accessor></technique_common></source>\n      <vertices id=\"{gid}-verts\"><input semantic=\"POSITION\" source=\"#{gid}-pos\"/></vertices>\n      <triangles material=\"{mat_name}\" count=\"{tc}\"><input semantic=\"VERTEX\" source=\"#{gid}-verts\" offset=\"0\"/><input semantic=\"NORMAL\" source=\"#{gid}-nor\" offset=\"1\"/><p>{pi}</p></triangles>\n    </mesh></geometry>\n",
            gid = gid, name = el.name.replace('"', ""), pc = pos.len() * 3, pv = pos.join(" "), vc = mesh.positions.len(),
            nc = nor.len() * 3, nv = nor.join(" "), tc = mesh.indices.len() / 3, pi = p_indices.join(" "),
        ));
        nodes.push_str(&format!("      <node id=\"node{}\" name=\"{}\"><instance_geometry url=\"#{}\"><bind_material><technique_common><instance_material symbol=\"{}\" target=\"#{}\"/></technique_common></bind_material></instance_geometry></node>\n", gi, el.name.replace('"', ""), gid, mat_name, mat_id));
        gi += 1;
    }
    format!(
        "<?xml version=\"1.0\" encoding=\"utf-8\"?>\n<COLLADA xmlns=\"http://www.collada.org/2005/11/COLLADASchema\" version=\"1.4.1\">\n  <asset><contributor><authoring_tool>SELM Rust Exporter</authoring_tool></contributor><created>2026-01-01T00:00:00Z</created><modified>2026-01-01T00:00:00Z</modified><unit name=\"millimeter\" meter=\"0.001\"/><up_axis>Z_UP</up_axis></asset>\n  <library_effects>\n{effects}  </library_effects>\n  <library_materials>\n{materials}  </library_materials>\n  <library_geometries>\n{geoms}  </library_geometries>\n  <library_visual_scenes>\n    <visual_scene id=\"Scene\" name=\"Scene\">\n{nodes}    </visual_scene>\n  </library_visual_scenes>\n  <scene><instance_visual_scene url=\"#Scene\"/></scene>\n</COLLADA>\n",
        effects = effects, materials = materials, geoms = geoms, nodes = nodes,
    )
}
