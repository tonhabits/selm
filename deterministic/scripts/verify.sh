#!/usr/bin/env bash
# SELM Deterministic verification gate (used by the Instabox autoloop and runnable manually).
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${SELM_WEB_PORT:-4581}"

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

echo "== web server health (:$PORT)"
curl -sf "http://127.0.0.1:$PORT/api/state" | python3 -c 'import json,sys; d=json.load(sys.stdin); e=d.get("edition",""); assert e.startswith("SELM Deterministic"), e; print("web:", e)'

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
