#!/usr/bin/env python3
"""Read-only verification of SELM Deterministic evidence files (used by scripts/verify.sh)."""
import json
import re
import sys
from pathlib import Path

from PIL import Image

DET = Path(__file__).resolve().parent.parent
BENCH = DET / "benchmarks" / "rust"
RENDERS = BENCH / "renders"
errors = []


def check(cond, msg):
    if not cond:
        errors.append(msg)


def non_blank(path: Path):
    im = Image.open(path).convert("RGB")
    px = list(im.get_flattened_data() if hasattr(im, "get_flattened_data") else im.getdata())
    colors = len(set(px))
    return im.size, colors, colors > 50


pkg = json.loads((DET / "package.json").read_text())
version = pkg["version"]
cargo = (DET / "rust" / "Cargo.toml").read_text()
m = re.search(r'^version = "([^"]+)"', cargo, re.M)
check(m and m.group(1) == version, f"Cargo.toml version {m.group(1) if m else None} != package.json {version}")
for doc in ["README.md", "docs/rust-app.md", "docs/portfolio.md", "docs/roadmap.md"]:
    text = (DET / doc).read_text()
    check(version in text, f"{doc} does not mention version {version}")

val = json.loads((BENCH / "rust-validation.json").read_text())
val_version = val.get("version")
if val_version != version:
    check(val.get("historical") is True, f"rust-validation.json version {val_version} != {version} tanpa historical=true")
    if val.get("historical") is True:
        print(f"EVIDENCE_WARN rust-validation.json version {val_version} != {version} (data run historis; regenerate dengan gen-rust-validation.py pada build native)")
elif val.get("historical") is not True:
    ne = val.get("nativeEvidence")
    check(isinstance(ne, dict), "rust-validation.json non-historis harus punya nativeEvidence (cargoTest + sha256 binary + builtAt)")
    if isinstance(ne, dict):
        for key in ("selmRsSha256", "selmGuiSha256", "evidenceSha256"):
            check(bool(re.fullmatch(r"[0-9a-f]{64}", str(ne.get(key) or ""))), f"nativeEvidence.{key} harus sha256 64 hex")
        check(bool(ne.get("builtAt")), "nativeEvidence.builtAt wajib ada")
        check(isinstance(ne.get("cargoTest"), dict) and ne["cargoTest"].get("ok") is True, "nativeEvidence.cargoTest.ok harus true")
check(val.get("cargoTest", {}).get("ok") is True, "cargoTest not ok in rust-validation.json")
renders = val.get("renders", {})
check(len(renders) >= 6, f"expected >= 6 renders, got {len(renders)}")
for name, meta in renders.items():
    p = RENDERS / name
    check(p.exists(), f"missing render {name}")
    if p.exists():
        size, colors, ok = non_blank(p)
        check(ok, f"render {name} looks blank ({colors} colors)")
        check(list(size) == meta.get("size"), f"render {name} size {size} != recorded {meta.get('size')}")

env = val.get("envMap", {})
if env:
    p = RENDERS / env["file"]
    check(p.exists(), f"missing env map {env['file']}")
    if p.exists():
        _, colors, ok = non_blank(p)
        check(ok, f"env map blank ({colors} colors)")

orbit = val.get("orbit", {})
if orbit:
    check((RENDERS / orbit.get("mp4", "")).exists(), "missing orbit mp4")
    check(orbit.get("frames") == 24, f"orbit frames {orbit.get('frames')} != 24")

for shot in val.get("gui", {}).get("screenshots", []):
    p = BENCH / shot
    check(p.exists(), f"missing GUI screenshot {shot}")
    if p.exists():
        _, colors, ok = non_blank(p)
        check(ok, f"GUI screenshot {shot} blank")

cov = json.loads((BENCH / "dwg-version-coverage.json").read_text())
check(cov.get("passed") == 31 and cov.get("total") == 37, f"DWG coverage changed: {cov.get('passed')}/{cov.get('total')}")
nano = json.loads((BENCH / "nano-eval-rust.json").read_text())
check("nextCharacter" in nano and "generation" in nano, "nano-eval-rust.json missing sections")
check((DET / "models" / "selm-nano.json").exists(), "missing models/selm-nano.json")

if errors:
    print("EVIDENCE_FAIL")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print(f"EVIDENCE_OK version={version} renders={len(renders)} gui={len(val.get('gui', {}).get('screenshots', []))} dwg={cov['passed']}/{cov['total']}")
