#!/usr/bin/env python3
"""Refresh benchmarks/rust/rust-validation.{json,md} from the render JSON/PNG evidence.

Preserves the existing validation sections (cargo test, nano parity, exports, glTF, round-trip,
DWG coverage, GUI) and recomputes the render table, env-map/orbit evidence and autopilot status.
"""
import json
import os
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

from PIL import Image

DET = Path(__file__).resolve().parent.parent
BENCH = DET / "benchmarks" / "rust"
RENDERS = BENCH / "renders"
JSON_PATH = BENCH / "rust-validation.json"
MD_PATH = BENCH / "rust-validation.md"
VERSION = "1.4.0"
AUTOPILOT_STATUS = Path.home() / ".capy" / "work" / "selm-autopilot" / "status.json"

RENDER_NAMES = [
    "demo-exterior-1280x720",
    "demo-interior-1280x720",
    "752-exterior-1280x720",
    "752-interior-960x540",
    "demo-exterior-sunset-960x540",
    "demo-exterior-env-sunset-960x540",
]


def png_stats(path: Path):
    im = Image.open(path).convert("RGB")
    getter = getattr(im, "get_flattened_data", im.getdata)
    px = list(getter())
    lum = [0.2126 * r + 0.7152 * g + 0.0722 * b for r, g, b in px]
    mean = sum(lum) / len(lum)
    var = sum((v - mean) ** 2 for v in lum) / len(lum)
    colors = len(set(px))
    return {
        "bytes": path.stat().st_size,
        "size": [im.width, im.height],
        "unique_colors": colors,
        "mean_luminance": round(mean, 2),
        "std_luminance": round(var ** 0.5, 2),
        "non_blank": colors > 50 and var > 10,
    }


def main():
    data = json.loads(JSON_PATH.read_text())
    data["version"] = VERSION
    data["generatedAt"] = datetime.now(timezone.utc).isoformat()
    renders = {}
    for name in RENDER_NAMES:
        png = RENDERS / f"{name}.png"
        meta = RENDERS / f"{name}.json"
        if not png.exists() or not meta.exists():
            continue
        m = json.loads(meta.read_text())
        entry = png_stats(png)
        entry.update({
            "spp": m.get("spp"),
            "bounces": m.get("maxBounces"),
            "triangles": m.get("triangles"),
            "materials": m.get("materials"),
            "threads": m.get("threads"),
            "time_ms": m.get("timeMs"),
            "ms_per_spp": m.get("msPerSpp"),
            "camera": m.get("camera"),
            "cameraEye": m.get("cameraEye"),
            "sunDir": m.get("sunDir"),
            "hour": m.get("hour"),
            "exposure": m.get("exposure"),
            "envMap": m.get("envMap", False),
        })
        renders[f"{name}.png"] = entry
    data["renders"] = renders

    env_png = RENDERS / "env-sunset-1024x512.png"
    if env_png.exists():
        data["envMap"] = {"file": env_png.name, **png_stats(env_png), "generator": "scripts/make-env-map.py", "layout": "equirectangular +Z up, sky-only"}

    anim_json = RENDERS / "demo-orbit-anim.json"
    mp4 = RENDERS / "demo-orbit-turntable.mp4"
    if anim_json.exists():
        a = json.loads(anim_json.read_text())
        orbit = {
            "frames": a.get("frames"),
            "fps": a.get("fps"),
            "orbitDeg": a.get("orbitDeg"),
            "width": a.get("width"),
            "height": a.get("height"),
            "spp": a.get("spp"),
            "bounces": a.get("maxBounces"),
            "totalTimeMs": a.get("totalTimeMs"),
            "frameTimesMs": [f.get("timeMs") for f in a.get("frameList", [])],
            "mp4": mp4.name if mp4.exists() else None,
            "mp4Bytes": mp4.stat().st_size if mp4.exists() else None,
        }
        if mp4.exists():
            try:
                out = subprocess.check_output(
                    ["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                     "stream=width,height,nb_frames,r_frame_rate,duration", "-of", "json", str(mp4)],
                    text=True,
                )
                st = json.loads(out)["streams"][0]
                orbit["mp4Probe"] = st
            except Exception as e:  # noqa: BLE001
                orbit["mp4ProbeError"] = str(e)
        data["orbit"] = orbit

    if AUTOPILOT_STATUS.exists():
        try:
            st = json.loads(AUTOPILOT_STATUS.read_text())
            data["autopilot"] = {
                "script": "scripts/selm-autopilot.mjs",
                "cycle": st.get("cycle"),
                "updatedAt": st.get("updatedAt"),
                "web": st.get("web"),
                "npmTest": st.get("npmTest"),
                "diskFreeGb": st.get("diskFreeGb"),
                "jobsRun": st.get("jobsRun"),
            }
        except Exception:  # noqa: BLE001
            pass

    JSON_PATH.write_text(json.dumps(data, indent=2) + "\n")

    md = MD_PATH.read_text()
    md = md.replace("# SELM Deterministic — Rust Engine Validation (v1.3.0)", f"# SELM Deterministic — Rust Engine Validation (v{VERSION})")
    header = "| Render | Resolution | SPP | Bounces | Triangles | Materials | Threads | Time | ms/spp | Mean lum | Std lum | Unique colors | Non-blank |\n|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|:---:|\n"
    rows = []
    for fname, r in sorted(renders.items()):
        w, h = r["size"]
        rows.append(
            f"| {fname} | {w}×{h} | {r['spp']} | {r['bounces']} | {r['triangles']} | {r['materials']} | {r['threads']} | "
            f"{r['time_ms'] / 1000:.2f} s | {r['ms_per_spp']:.1f} | {r['mean_luminance']:.2f} | {r['std_luminance']:.2f} | {r['unique_colors']} | {'yes' if r['non_blank'] else 'NO'} |"
        )
    start = md.index("| Render | Resolution |")
    end = md.index("\n\nUnit tests", start)
    md = md[:start] + header + "\n".join(rows) + md[end:]

    extra = "\n\n### Environment map, sunset sky and orbit turntable (1.4.0)\n\n"
    if "envMap" in data:
        e = data["envMap"]
        extra += f"- Original equirect environment map: `{e['file']}` ({e['size'][0]}×{e['size'][1]}, {e['unique_colors']} colors, non-blank {e['non_blank']}), generated by `{e['generator']}`.\n"
    if "orbit" in data:
        o = data["orbit"]
        probe = o.get("mp4Probe", {})
        extra += (
            f"- Orbit turntable: {o['frames']} frames {o['width']}×{o['height']} {o['spp']} spp {o['bounces']} bounces, "
            f"{o['totalTimeMs'] / 1000:.2f} s total; `{o['mp4']}` {o['mp4Bytes']} bytes, "
            f"{probe.get('nb_frames', '?')} frames @ {probe.get('r_frame_rate', '?')} fps, duration {probe.get('duration', '?')} s.\n"
        )
    if "autopilot" in data:
        a = data["autopilot"]
        extra += (
            f"- Local autopilot (`{a['script']}`): cycle {a['cycle']} at {a['updatedAt']}, web `{(a.get('web') or {}).get('edition')}`, "
            f"npm test {(a.get('npmTest') or {}).get('pass')}/{(a.get('npmTest') or {}).get('pass', 0) + (a.get('npmTest') or {}).get('fail', 0)}, "
            f"disk free {a.get('diskFreeGb')} GB, queued jobs run {a.get('jobsRun')}.\n"
        )
    marker = "\n\n## External validators on Rust exports"
    if "### Environment map, sunset sky and orbit turntable (1.4.0)" not in md:
        md = md.replace(marker, extra + marker, 1)
    MD_PATH.write_text(md)
    print(f"updated {JSON_PATH.name} and {MD_PATH.name}: {len(renders)} renders, orbit={'orbit' in data}, autopilot={'autopilot' in data}")


if __name__ == "__main__":
    sys.exit(main())
