#!/usr/bin/env bash
# SELM Deterministic self-hosted autoloop on Instabox (no Capy automation).
# Installed as a systemd user timer by scripts/install-instabox-autoloop.sh.
# Each run: flock, git fetch + pull --ff-only when main is clean, ensure web server,
# verify (npm test + evidence + native checks), benchmark, status.json + stream.jsonl + log.
set -uo pipefail

REPO_DIR="${REPO_DIR:-/data/home/.capy/worktrees/jam_01MAW2YJ8RAZ1DE41KF42MYDQ6/selm}"
DET_DIR="$REPO_DIR/deterministic"
STATE_DIR="${STATE_DIR:-/data/home/.capy/autoloop/selm}"
LOCK_FILE="${LOCK_FILE:-/tmp/selm-autoloop.lock}"
VERIFY_TIMEOUT="${VERIFY_TIMEOUT:-300}"
RUN_BENCHMARKS="${RUN_BENCHMARKS:-1}"
WEB_PORT="${SELM_WEB_PORT:-4581}"

mkdir -p "$STATE_DIR"
exec 9>"$LOCK_FILE"
if ! flock -n 9; then
    echo "SKIP lock held" >&2
    exit 0
fi

log() {
    local line
    line="$(date -u +%FT%TZ) $*"
    printf '%s\n' "$line"
    printf '%s\n' "$line" >>"$STATE_DIR/autoloop.log"
}

log "START repo=$REPO_DIR"

cd "$REPO_DIR" || { log "FAIL cd $REPO_DIR"; exit 1; }

git fetch origin main --quiet 2>>"$STATE_DIR/autoloop.log" || log "WARN fetch failed"
branch=$(git branch --show-current 2>/dev/null || echo "")
dirty=$(git status --porcelain 2>/dev/null | head -n 1)
if [[ "$branch" == "main" && -z "$dirty" ]]; then
    if git pull --ff-only origin main --quiet 2>>"$STATE_DIR/autoloop.log"; then
        log "PULL ok"
    else
        log "WARN pull failed"
    fi
else
    log "SKIP pull branch=$branch dirty=${dirty:+yes}"
fi

commit=$(git rev-parse --short HEAD 2>/dev/null || echo unknown)
log "COMMIT $commit"

# Ensure the local web server is alive (restart detached if down).
web_edition="down"
if curl -sf "http://127.0.0.1:$WEB_PORT/api/state" >/dev/null 2>&1; then
    web_edition=$(curl -sf "http://127.0.0.1:$WEB_PORT/api/state" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("edition",""))' 2>/dev/null || echo unknown)
else
    (cd "$DET_DIR" && setsid node src/cli.js web --port "$WEB_PORT" </dev/null >>"$STATE_DIR/web.log" 2>&1 &)
    for _ in $(seq 1 10); do
        sleep 1
        if curl -sf "http://127.0.0.1:$WEB_PORT/api/state" >/dev/null 2>&1; then break; fi
    done
    web_edition=$(curl -sf "http://127.0.0.1:$WEB_PORT/api/state" | python3 -c 'import json,sys; print(json.load(sys.stdin).get("edition",""))' 2>/dev/null || echo down)
    log "WEB restarted edition=$web_edition"
fi

verify_rc=0
timeout "$VERIFY_TIMEOUT" bash "$DET_DIR/scripts/verify.sh" >"$STATE_DIR/verify.log" 2>&1 || verify_rc=$?
if [[ $verify_rc -eq 0 ]]; then
    log "VERIFY_OK commit=$commit"
else
    log "VERIFY_FAIL rc=$verify_rc commit=$commit"
fi

bench_rc="skip"
if [[ $verify_rc -eq 0 && "$RUN_BENCHMARKS" == "1" ]]; then
    bench_rc=0
    STATE_DIR="$STATE_DIR" timeout 180 bash "$DET_DIR/scripts/autoloop-benchmark.sh" >"$STATE_DIR/bench.log" 2>&1 || bench_rc=$?
    log "BENCH rc=$bench_rc"
fi

if command -v systemctl >/dev/null 2>&1; then
    systemctl --user start instabox-keepbusy.service >/dev/null 2>&1 || true
fi

python3 - "$STATE_DIR" "$commit" "$branch" "$verify_rc" "$bench_rc" "$web_edition" "$REPO_DIR" <<'PY'
import datetime
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

state_dir, commit, branch, verify_rc, bench_rc, web_edition, repo_dir = sys.argv[1:8]
state = Path(state_dir)
now = datetime.datetime.now(datetime.timezone.utc).isoformat().replace("+00:00", "Z")

npm_pass = npm_fail = None
verify_log = state / "verify.log"
if verify_log.exists():
    for line in verify_log.read_text(errors="replace").splitlines():
        if line.startswith("# pass "):
            npm_pass = int(line.split()[2])
        elif line.startswith("# fail "):
            npm_fail = int(line.split()[2])

bench = None
bench_path = state / "bench.json"
if bench_path.exists():
    try:
        b = json.loads(bench_path.read_text())
        bench = {
            "ok": b.get("ok"),
            "checks": len(b.get("checks", {})),
            "js_demo_takeoff_ms": b.get("js_demo_takeoff_ms"),
            "rust_bench752_ms": b.get("rust_bench752_ms"),
            "rust_render_320x180_8spp_ms": b.get("rust_render_320x180_8spp_ms"),
            "rust": b.get("rust", "ran"),
        }
    except Exception:
        bench = None

disk_free_gb = None
try:
    usage = shutil.disk_usage("/data")
    disk_free_gb = round(usage.free / 1024 ** 3, 2)
except Exception:
    pass

rust_bin = Path(repo_dir) / "deterministic" / "rust" / "target" / "release" / "selm-rs"
data = {
    "updated_at": now,
    "commit": commit,
    "branch": branch,
    "verify_rc": int(verify_rc),
    "benchmark_rc": None if bench_rc == "skip" else int(bench_rc),
    "web_edition": web_edition,
    "npm_pass": npm_pass,
    "npm_fail": npm_fail,
    "bench": bench,
    "disk_free_gb": disk_free_gb,
    "rust_binary": rust_bin.exists(),
}
(state / "status.json").write_text(json.dumps(data, indent=2) + "\n")
with (state / "stream.jsonl").open("a") as fh:
    fh.write(json.dumps({"at": now, "commit": commit, "verify_rc": int(verify_rc), "benchmark_rc": data["benchmark_rc"], "web": web_edition, "npm": f"{npm_pass}/{npm_pass + npm_fail if npm_pass is not None and npm_fail is not None else '?'}", "disk_free_gb": disk_free_gb}) + "\n")
PY

log "DONE verify_rc=$verify_rc bench_rc=$bench_rc web=$web_edition"
exit 0
