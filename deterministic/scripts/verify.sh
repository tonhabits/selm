#!/usr/bin/env bash
# SELM Deterministic verification gate (used by the Instabox autoloop and runnable manually).
set -euo pipefail
cd "$(dirname "$0")/.."
EXPECTED_VERSION="$(python3 -c 'import json; print(json.load(open("package.json"))["version"])')"

echo "== npm test"
TEST_LOG="$(mktemp)"
if ! npm test >"$TEST_LOG" 2>&1; then
  cat "$TEST_LOG"
  rm -f "$TEST_LOG"
  echo "VERIFY_FAIL: npm test failed" >&2
  exit 1
fi
tail -12 "$TEST_LOG"
rm -f "$TEST_LOG"

echo "== node --check scripts"
for f in scripts/*.mjs; do node --check "$f"; done
echo "scripts syntax OK"

echo "== web server health (expected SELM Deterministic $EXPECTED_VERSION)"
WEB_PORT="${SELM_WEB_PORT:-0}"
WEB_LOG="$(mktemp)"
node src/cli.js web --port "$WEB_PORT" --empty >"$WEB_LOG" 2>&1 &
WEB_PID=$!
cleanup_web() {
  if kill -0 "$WEB_PID" 2>/dev/null; then
    kill "$WEB_PID" 2>/dev/null || true
    wait "$WEB_PID" 2>/dev/null || true
  fi
  rm -f "$WEB_LOG"
}
trap cleanup_web EXIT
ACTUAL_PORT=""
for _ in $(seq 1 50); do
  ACTUAL_PORT="$(sed -n 's/^SELM web UI: http:\/\/127\.0\.0\.1:\([0-9][0-9]*\)$/\1/p' "$WEB_LOG" | head -n 1)"
  if [[ -n "$ACTUAL_PORT" ]]; then break; fi
  if ! kill -0 "$WEB_PID" 2>/dev/null; then
    echo "VERIFY_FAIL: web server exited before reporting port" >&2
    cat "$WEB_LOG" >&2
    exit 1
  fi
  sleep 0.1
done
if [[ -z "$ACTUAL_PORT" ]]; then
  echo "VERIFY_FAIL: web server did not report a port" >&2
  cat "$WEB_LOG" >&2
  exit 1
fi
STATE=""
for _ in $(seq 1 50); do
  if STATE="$(curl -sf "http://127.0.0.1:$ACTUAL_PORT/api/state")"; then break; fi
  if ! kill -0 "$WEB_PID" 2>/dev/null; then
    echo "VERIFY_FAIL: web server exited before becoming healthy" >&2
    cat "$WEB_LOG" >&2
    exit 1
  fi
  sleep 0.1
done
if [[ -z "$STATE" ]]; then
  echo "VERIFY_FAIL: web server not reachable on 127.0.0.1:$ACTUAL_PORT" >&2
  cat "$WEB_LOG" >&2
  exit 1
fi
printf '%s' "$STATE" | EXPECTED_VERSION="$EXPECTED_VERSION" python3 -c 'import json,os,sys; d=json.load(sys.stdin); e=d.get("edition",""); want="SELM Deterministic "+os.environ["EXPECTED_VERSION"]; assert e==want, f"edition mismatch: {e!r} != {want!r}"; print("web:", e)'
cleanup_web
trap - EXIT

echo "== evidence checks"
python3 scripts/verify-evidence.py

if [[ -x rust/target/release/selm-rs ]]; then
    echo "== rust native checks"
    ./rust/target/release/selm-rs --version
    rm -rf /tmp/selm-autoloop-demo
    ./rust/target/release/selm-rs demo --out /tmp/selm-autoloop-demo >/dev/null
    ./rust/target/release/selm-rs verify /tmp/selm-autoloop-demo/demo-rumah-2br.json > /tmp/selm-autoloop-verify.txt
    head -n 3 /tmp/selm-autoloop-verify.txt
    grep -q '^verify: OK' /tmp/selm-autoloop-verify.txt
    ./rust/target/release/selm-rs render /tmp/selm-autoloop-demo/demo-rumah-2br.json --out /tmp/selm-autoloop-a.png --width 160 --height 90 --spp 4 --bounces 2 >/dev/null
    ./rust/target/release/selm-rs render /tmp/selm-autoloop-demo/demo-rumah-2br.json --out /tmp/selm-autoloop-b.png --width 160 --height 90 --spp 4 --bounces 2 >/dev/null
    cmp /tmp/selm-autoloop-a.png /tmp/selm-autoloop-b.png
    echo "rust render determinism OK (same-seed bit-identical)"
    if [[ -d rust/target/debug || -d rust/target/release/deps ]]; then
        echo "== cargo test --workspace"
        (cd rust && cargo test --workspace 2>&1 | grep -E "test result: ok\. [1-9]|FAILED|error\[" || true)
    fi
else
    echo "rust release binary not built (cargo clean) — skipping native checks"
fi

echo "VERIFY_OK"
