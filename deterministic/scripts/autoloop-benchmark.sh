#!/usr/bin/env bash
# SELM Deterministic benchmark gate for the Instabox autoloop (read-only for the repo).
set -euo pipefail
cd "$(dirname "$0")/.."
STATE_DIR="${STATE_DIR:-/data/home/.capy/autoloop/selm}"
mkdir -p "$STATE_DIR"

python3 - "$STATE_DIR/bench.json" <<'PY'
import json
import subprocess
import sys
import time
from pathlib import Path

out_path = Path(sys.argv[1])
det = Path.cwd()
result = {"ok": True, "checks": {}}


def run(cmd, timeout=180):
    t0 = time.time()
    p = subprocess.run(cmd, cwd=det, capture_output=True, text=True, timeout=timeout)
    return p.returncode, p.stdout, p.stderr, round((time.time() - t0) * 1000, 1)


def expect(name, got, want):
    ok = got == want
    result["checks"][name] = {"ok": ok, "got": got, "want": want}
    if not ok:
        result["ok"] = False


rc, out, err, ms = run(["node", "src/cli.js", "takeoff", "--demo"])
if rc != 0:
    result["ok"] = False
    result["js_takeoff_error"] = err[-400:]
else:
    t = json.loads(out)["totals"]
    result["js_demo_takeoff_ms"] = ms
    expect("js_demo_concreteM3", t["concreteM3"], 17.488)
    expect("js_demo_bricks", t["bricks"], 14882)
    expect("js_demo_formworkM2", t["formworkM2"], 201.705)
    expect("js_demo_rebarKg", t["rebarKg"], 1748.8)
    expect("js_demo_paintM2", t["paintM2"], 423.48)
    expect("js_demo_costIDR", t["costIDR"], 569399811)

rc, out, err, ms = run(["node", "src/cli.js", "verify", "--demo"])
result["js_verify_ms"] = ms
ok = rc == 0 and json.loads(out).get("ok") is True
result["checks"]["js_verify_demo"] = {"ok": ok}
if not ok:
    result["ok"] = False

rust = det / "rust" / "target" / "release" / "selm-rs"
if rust.exists():
    bench_dir = Path("/tmp/selm-autoloop-bench")
    subprocess.run(["rm", "-rf", str(bench_dir)], check=False)
    rc, out, err, ms = run([str(rust), "bench752", "--out", str(bench_dir)])
    result["rust_bench752_ms"] = ms
    if rc != 0:
        result["ok"] = False
        result["rust_bench752_error"] = err[-400:]
    else:
        b = json.loads((bench_dir / "752-high-st-benchmark.json").read_text())
        t = b["measured"]["takeoff"]
        expect("rust_752_concreteM3", t["concreteM3"], 104.612)
        expect("rust_752_bricks", t["bricks"], 62044)
        expect("rust_752_formworkM2", t["formworkM2"], 1189.555)
        expect("rust_752_rebarKg", t["rebarKg"], 10461.2)
        expect("rust_752_paintM2", t["paintM2"], 2142.619)
        expect("rust_752_costIDR", t["costIDR"], 678898347)
        expect("rust_752_apartmentAreaM2", b["measured"]["totalApartmentAreaM2"], 639.094)
    demo_dir = Path("/tmp/selm-autoloop-demo")
    subprocess.run(["rm", "-rf", str(demo_dir)], check=False)
    rc, out, err, ms = run([str(rust), "demo", "--out", str(demo_dir)])
    result["rust_demo_ms"] = ms
    if rc != 0:
        result["ok"] = False
        result["rust_demo_error"] = err[-400:]
    else:
        rc, out, err, ms = run([str(rust), "render", str(demo_dir / "demo-rumah-2br.json"), "--out", "/tmp/selm-autoloop-bench.png", "--width", "320", "--height", "180", "--spp", "8", "--bounces", "2"])
        result["rust_render_320x180_8spp_ms"] = ms
        result["checks"]["rust_render_ok"] = {"ok": rc == 0}
        if rc != 0:
            result["ok"] = False
else:
    result["rust"] = "skipped (release binary not built)"

result["updatedAt"] = time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())
out_path.write_text(json.dumps(result, indent=2) + "\n")
print(json.dumps({"ok": result["ok"], "checks": len(result["checks"]), "rust": result.get("rust", "ran"), "js_demo_takeoff_ms": result.get("js_demo_takeoff_ms"), "rust_render_320x180_8spp_ms": result.get("rust_render_320x180_8spp_ms")}))
sys.exit(0 if result["ok"] else 1)
PY
