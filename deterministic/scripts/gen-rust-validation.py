#!/usr/bin/env python3
"""Refresh benchmarks/rust/rust-validation.{json,md} from the render JSON/PNG evidence.

Historical mode (default) preserves version/generatedAt/title/autopilot so existing evidence is
never relabeled as a fresh run. Pass --native together with --native-evidence (cargo test result +
sha256 of freshly built selm-rs/selm-gui + builtAt) after a real native validation run; local
autopilot files are never read implicitly (use --autopilot-json).
"""
import argparse
import hashlib
import json
import os
import re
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
VERSION = json.loads((DET / "package.json").read_text())["version"]

RENDER_NAMES = [
    "demo-exterior-1280x720",
    "demo-interior-1280x720",
    "752-exterior-1280x720",
    "752-interior-960x540",
    "demo-exterior-sunset-960x540",
    "demo-exterior-env-sunset-960x540",
    "demo-exterior-critic-before-960x540",
    "demo-exterior-critic-after-960x540",
    "demo-interior-critic-before-640x360",
    "demo-interior-critic-after-640x360",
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


def parse_args(argv=None):
    ap = argparse.ArgumentParser(description="Refresh SELM Rust validation evidence")
    ap.add_argument("--native", action="store_true", help="fresh native validation run: update version, generatedAt, and md title")
    ap.add_argument("--native-evidence", help="JSON proof of the native run: builtAt, selmRsSha256, selmGuiSha256, cargoTest")
    ap.add_argument("--binary-dir", help="directory containing selm-rs and selm-gui (default deterministic/rust/target/release)")
    ap.add_argument("--autopilot-json", help="explicit autopilot status JSON for this run (never read implicitly)")
    ap.add_argument("--json-path", help="override rust-validation.json path")
    ap.add_argument("--md-path", help="override rust-validation.md path")
    return ap.parse_args(argv)


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def head_commit_epoch() -> int | None:
    try:
        out = subprocess.check_output(["git", "-C", str(DET), "log", "-1", "--format=%ct"], text=True, stderr=subprocess.DEVNULL).strip()
        return int(out) if out else None
    except Exception:  # noqa: BLE001
        return None


def load_native_evidence(args):
    if not args.native_evidence:
        raise SystemExit("refusing --native: --native-evidence JSON is required (builtAt + selmRsSha256 + selmGuiSha256 + cargoTest)")
    ev_path = Path(args.native_evidence)
    if not ev_path.exists():
        raise SystemExit(f"refusing --native: native evidence file not found: {ev_path}")
    try:
        ev = json.loads(ev_path.read_text())
    except Exception as e:  # noqa: BLE001
        raise SystemExit(f"refusing --native: native evidence is not valid JSON: {e}")
    for key in ("builtAt", "selmRsSha256", "selmGuiSha256", "cargoTest"):
        if key not in ev:
            raise SystemExit(f"refusing --native: native evidence missing {key}")
    if not isinstance(ev.get("cargoTest"), dict) or ev["cargoTest"].get("ok") is not True:
        raise SystemExit("refusing --native: native evidence cargoTest.ok must be true")
    try:
        built_dt = datetime.fromisoformat(str(ev["builtAt"]).replace("Z", "+00:00"))
        if built_dt.tzinfo is None:
            built_dt = built_dt.replace(tzinfo=timezone.utc)
    except Exception as e:  # noqa: BLE001
        raise SystemExit(f"refusing --native: invalid builtAt timestamp: {e}")
    head_epoch = head_commit_epoch()
    if head_epoch is not None and built_dt.timestamp() < head_epoch:
        raise SystemExit(f"refusing --native: build {ev['builtAt']} is older than HEAD commit {datetime.fromtimestamp(head_epoch, timezone.utc).isoformat()}")
    binary_dir = Path(args.binary_dir) if args.binary_dir else DET / "rust" / "target" / "release"
    for name, key in (("selm-rs", "selmRsSha256"), ("selm-gui", "selmGuiSha256")):
        bin_path = binary_dir / name
        if not bin_path.exists():
            raise SystemExit(f"refusing --native: release binary missing: {bin_path}")
        actual = sha256_file(bin_path)
        if actual != ev[key]:
            raise SystemExit(f"refusing --native: {name} sha256 {actual} != evidence {ev[key]}")
    return {
        "evidenceSha256": sha256_file(ev_path),
        "builtAt": ev["builtAt"],
        "selmRsSha256": ev["selmRsSha256"],
        "selmGuiSha256": ev["selmGuiSha256"],
        "cargoTest": ev["cargoTest"],
    }


def main(argv=None):
    args = parse_args(argv)
    json_path = Path(args.json_path) if args.json_path else JSON_PATH
    md_path = Path(args.md_path) if args.md_path else MD_PATH
    data = json.loads(json_path.read_text())
    native_evidence = load_native_evidence(args) if args.native else None
    if args.native:
        data["version"] = VERSION
        data["generatedAt"] = datetime.now(timezone.utc).isoformat()
        data.pop("historical", None)
        data.pop("note", None)
        data["cargoTest"] = native_evidence["cargoTest"]
        data["nativeEvidence"] = native_evidence
    elif data.get("version") != VERSION or data.get("historical") is True:
        data["historical"] = True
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

    critic = {}
    for name in ["demo-exterior-critic-before-960x540", "demo-exterior-critic-after-960x540", "demo-interior-critic-before-640x360", "demo-interior-critic-after-640x360"]:
        meta = RENDERS / f"{name}.json"
        if meta.exists():
            m = json.loads(meta.read_text())
            if m.get("critic"):
                critic[name] = m["critic"]
    if critic:
        data["critic"] = critic

    llm_path = BENCH / "llm-comparison.json"
    if llm_path.exists():
        try:
            l = json.loads(llm_path.read_text())
            data["llmComparison"] = {
                "task": l.get("task"),
                "note": l.get("note"),
                "models": [{k: m.get(k) for k in ["model", "modelFileBytes", "runtime", "candidateLines", "validLines", "validRate", "uniqueValidLines", "uniqueCommands", "compileErrors", "verifyErrors", "elements", "generateMs", "tokensPerSec"]} for m in l.get("models", [])],
                "selmNano": {k: l.get("selmNano", {}).get(k) for k in ["model", "validLines", "validRate", "uniqueValidLines", "uniqueCommands", "compileErrors", "verifyErrors", "elements"]},
            }
        except Exception:  # noqa: BLE001
            pass

    if args.autopilot_json:
        try:
            st = json.loads(Path(args.autopilot_json).read_text())
            if "verify_rc" in st:
                data["autopilot"] = {
                    "script": "scripts/instabox-autoloop.sh (systemd user timer selm-autoloop.timer)",
                    "updatedAt": st.get("updated_at"),
                    "commit": st.get("commit"),
                    "verifyRc": st.get("verify_rc"),
                    "benchmarkRc": st.get("benchmark_rc"),
                    "web": {"edition": st.get("web_edition")},
                    "npmTest": {"pass": st.get("npm_pass"), "fail": st.get("npm_fail")},
                    "diskFreeGb": st.get("disk_free_gb"),
                    "bench": st.get("bench"),
                }
            else:
                data["autopilot"] = {
                    "script": "scripts/selm-autopilot.mjs",
                    "cycle": st.get("cycle"),
                    "updatedAt": st.get("updatedAt"),
                    "web": st.get("web"),
                    "npmTest": st.get("npmTest"),
                    "diskFreeGb": st.get("diskFreeGb"),
                    "jobsRun": st.get("jobsRun"),
                }
        except Exception as e:  # noqa: BLE001
            print(f"warning: --autopilot-json unreadable: {e}", file=sys.stderr)
    elif args.native:
        data.pop("autopilot", None)

    json_path.write_text(json.dumps(data, indent=2) + "\n")

    md = md_path.read_text()
    if args.native:
        md = re.sub(r"^# SELM Deterministic — Rust Engine Validation \(v[^)]+\)", f"# SELM Deterministic — Rust Engine Validation (v{VERSION})", md, count=1, flags=re.M)
        md = re.sub(r"^Engine: .*$", "Engine: `selm-rs` / `selm-gui` release build (Rust 1.99.0, `--release`, stripped). All numbers below are from the release binaries in this run.", md, count=1, flags=re.M)
    md = md.replace("solar position sanity, BVH nearest hit + occlusion, same-seed bit-identical non-blank render, interior render.", "solar position sanity, BVH nearest hit + occlusion, same-seed bit-identical non-blank render, interior render, post::stats black/white/mid luminance statistics.")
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
        nt = a.get("npmTest") or {}
        extra += (
            f"- Local autoloop (`{a['script']}`): {a.get('updatedAt')} commit `{a.get('commit', '?')}`, verify_rc {a.get('verifyRc', '?')}, "
            f"benchmark_rc {a.get('benchmarkRc', '?')}, web `{(a.get('web') or {}).get('edition')}`, "
            f"npm test {nt.get('pass')}/{((nt.get('pass') or 0) + (nt.get('fail') or 0))}, disk free {a.get('diskFreeGb')} GB.\n"
        )
    extra2 = "\n\n### Critic loop render (1.5.0)\n\n"
    if "critic" in data:
        for name, c in data["critic"].items():
            fs = c.get("finalStats", {})
            extra2 += (
                f"- `{name}`: exposure {c.get('originalExposure'):.3f} -> {c.get('finalExposure'):.3f} "
                f"(target mean {c.get('targetMean'):.2f}), {len(c.get('iterations', []))} preview iterations, "
                f"final mean {fs.get('meanLum', 0):.3f}, clipped {fs.get('clippedHigh', 0):.4f}, crushed {fs.get('crushedLow', 0):.4f}.\n"
            )
    if "llmComparison" in data:
        l = data["llmComparison"]
        extra2 += "\n### Local open-LLM comparison (1.5.0)\n\n"
        for m in l.get("models", []):
            extra2 += (
                f"- {m.get('model')}: {m.get('validLines')}/{m.get('candidateLines')} valid lines "
                f"({(m.get('validRate') or 0) * 100:.1f}%), {m.get('uniqueValidLines')} unique, {m.get('uniqueCommands')} commands, "
                f"compile errors {m.get('compileErrors')}, verify errors {m.get('verifyErrors')}, {m.get('elements')} elements, "
                f"{m.get('generateMs', 0) / 1000:.1f} s ({m.get('tokensPerSec')} tok/s).\n"
            )
        n = l.get("selmNano", {})
        extra2 += f"- SELM-Nano-1 (grammar-masked): {n.get('validLines')}/30 valid ({(n.get('validRate') or 0) * 100:.1f}%), {n.get('uniqueValidLines')} unique, {n.get('uniqueCommands')} commands, compile errors {n.get('compileErrors')}, verify errors {n.get('verifyErrors')}, {n.get('elements')} elements.\n"
        extra2 += f"- Note: {l.get('note')}\n"
    extra3 = "\n\n### Native PDF plot (1.7.0, PyMuPDF)\n\n"
    if "pdfPlot" in data:
        for name, p in data["pdfPlot"].items():
            extra3 += f"- `{name}`: {p.get('pages')} page(s), {p.get('bytes')} bytes\n"
            for pg in p.get("pageDetails", []):
                extra3 += (
                    f"  - page {pg.get('page')}: MediaBox {pg.get('mediaBox')} pt, {pg.get('vectorPaths')} vector paths, "
                    f"{pg.get('textChars')} text chars; preview `{pg.get('previewPng')}` {pg.get('previewColors')} colors.\n"
                )
    marker = "\n\n## External validators on Rust exports"
    if "### Environment map, sunset sky and orbit turntable (1.4.0)" not in md:
        md = md.replace(marker, extra + marker, 1)
    else:
        import re as _re
        if "autopilot" in data:
            a = data["autopilot"]
            nt = a.get("npmTest") or {}
            ap_line = (
                f"- Local autoloop (`{a['script']}`): {a.get('updatedAt')} commit `{a.get('commit', '?')}`, verify_rc {a.get('verifyRc', '?')}, "
                f"benchmark_rc {a.get('benchmarkRc', '?')}, web `{(a.get('web') or {}).get('edition')}`, "
                f"npm test {nt.get('pass')}/{((nt.get('pass') or 0) + (nt.get('fail') or 0))}, disk free {a.get('diskFreeGb')} GB."
            )
            md = _re.sub(r"- Local autopilot \(`scripts/selm-autopilot\.mjs`\):.*", ap_line, md)
            md = _re.sub(r"- Local autoloop \(`[^`]+`\):.*", ap_line, md)
        else:
            md = _re.sub(r"\n- Local auto(?:loop|pilot) [^\n]*", "", md)
    if "### Critic loop render (1.5.0)" not in md:
        md = md.replace(marker, extra2 + marker, 1)
    import re as _re2
    extra3 = "\n\n### Native PDF plot (1.9.0, PyMuPDF)\n\n"
    if "pdfPlot" in data:
        for name, p in data["pdfPlot"].items():
            extra3 += f"- `{name}`: {p.get('pages')} page(s), {p.get('bytes')} bytes\n"
            for pg in p.get("pageDetails", []):
                label = f" ({pg['sheetLabel']})" if pg.get("sheetLabel") else ""
                extra3 += (
                    f"  - page {pg.get('page')}{label}: MediaBox {pg.get('mediaBox')} pt, {pg.get('vectorPaths')} vector paths, "
                    f"{pg.get('textChars')} text chars; preview `{pg.get('previewPng')}` {pg.get('previewColors')} colors.\n"
                )
    if "### Native PDF plot" in md:
        start = md.index("### Native PDF plot")
        end = md.index(marker, start)
        md = md[:start] + extra3.lstrip("\n") + md[end:]
    else:
        md = md.replace(marker, extra3 + marker, 1)
    md_path.write_text(md)
    mode = "native" if args.native else "historical"
    print(f"updated {json_path.name} and {md_path.name}: mode={mode} version={data.get('version')} {len(renders)} renders, orbit={'orbit' in data}, autopilot={'autopilot' in data}")


if __name__ == "__main__":
    sys.exit(main())
