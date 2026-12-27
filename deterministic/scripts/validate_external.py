#!/usr/bin/env python3
"""External validators for SELM exports: ezdxf, IfcOpenShell, trimesh, Pillow.

Reads a JSON manifest from stdin:
  {"dxf": [{"label","path"}], "ifc": [...], "mesh": [...], "png": [...]}
Writes JSON results to stdout.
"""
import json
import sys
from collections import Counter


def validate_dxf(items):
    import ezdxf
    from ezdxf import recover
    out = []
    for it in items:
        r = {"label": it["label"], "path": it["path"], "ok": False}
        try:
            doc, auditor = recover.readfile(it["path"])
            msp = list(doc.modelspace())
            r.update({
                "ok": True,
                "dxfversion": doc.dxfversion,
                "entities": len(msp),
                "layers": len(doc.layers),
                "blocks": len(doc.blocks),
                "auditErrors": len(auditor.errors),
                "auditFixes": len(auditor.fixes),
                "types": dict(Counter(e.dxftype() for e in msp).most_common(12)),
            })
        except Exception as e:
            r["error"] = str(e)
        out.append(r)
    return {"version": ezdxf.__version__, "results": out}


def validate_ifc(items):
    import ifcopenshell
    import ifcopenshell.validate
    out = []
    for it in items:
        r = {"label": it["label"], "path": it["path"], "ok": False}
        try:
            f = ifcopenshell.open(it["path"])
            ents = list(f)
            logger = ifcopenshell.validate.json_logger()
            ifcopenshell.validate.validate(f, logger)
            issues = len(logger.statements)
            spatial = {}
            for cls in ("IfcProject", "IfcSite", "IfcBuilding", "IfcBuildingStorey"):
                spatial[cls] = len(f.by_type(cls))
            products = f.by_type("IfcProduct")
            with_geom = sum(1 for p in products if getattr(p, "Representation", None))
            r.update({
                "ok": True,
                "schema": f.schema,
                "entities": len(ents),
                "types": dict(Counter(e.is_a() for e in ents).most_common(12)),
                "validationIssues": issues,
                "spatial": spatial,
                "products": len(products),
                "productsWithGeometry": with_geom,
            })
        except Exception as e:
            r["error"] = str(e)
        out.append(r)
    return {"version": ifcopenshell.version, "results": out}


def validate_mesh(items):
    import trimesh
    out = []
    for it in items:
        r = {"label": it["label"], "path": it["path"], "ok": False}
        try:
            m = trimesh.load(it["path"], force="mesh")
            r.update({
                "ok": True,
                "vertices": int(len(m.vertices)),
                "faces": int(len(m.faces)),
                "bounds": [[round(float(v), 3) for v in row] for row in m.bounds.tolist()],
                "extents": [round(float(v), 3) for v in m.extents.tolist()],
                "watertight": bool(m.is_watertight),
                "volume": round(float(m.volume), 3),
                "area": round(float(m.area), 3),
                "components": int(len(m.split(only_watertight=False))) if len(m.faces) < 200000 else None,
            })
        except Exception as e:
            r["error"] = str(e)
        out.append(r)
    return {"version": trimesh.__version__, "results": out}


def validate_png(items):
    from PIL import Image, ImageStat
    import PIL
    out = []
    for it in items:
        r = {"label": it["label"], "path": it["path"], "ok": False}
        try:
            im = Image.open(it["path"])
            rgb = im.convert("RGB")
            stat = ImageStat.Stat(rgb)
            colors = rgb.getcolors(maxcolors=1000000)
            r.update({
                "ok": True,
                "width": im.width,
                "height": im.height,
                "mode": im.mode,
                "uniqueColors": len(colors) if colors else ">1e6",
                "stddev": [round(v, 2) for v in stat.stddev],
                "nonBlank": bool(max(stat.stddev) > 1.0),
            })
        except Exception as e:
            r["error"] = str(e)
        out.append(r)
    return {"version": PIL.__version__, "results": out}


def main():
    manifest = json.load(sys.stdin)
    result = {}
    if manifest.get("dxf"):
        result["ezdxf"] = validate_dxf(manifest["dxf"])
    if manifest.get("ifc"):
        result["ifcopenshell"] = validate_ifc(manifest["ifc"])
    if manifest.get("mesh"):
        result["trimesh"] = validate_mesh(manifest["mesh"])
    if manifest.get("png"):
        result["pillow"] = validate_png(manifest["png"])
    json.dump(result, sys.stdout)


if __name__ == "__main__":
    main()
