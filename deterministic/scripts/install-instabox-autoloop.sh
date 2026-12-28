#!/usr/bin/env bash
# Install the SELM Deterministic self-hosted autoloop as a systemd user timer on Instabox.
set -euo pipefail

REPO_DIR="${REPO_DIR:-/data/home/.capy/worktrees/jam_01MAW2YJ8RAZ1DE41KF42MYDQ6/selm}"
DET_DIR="$REPO_DIR/deterministic"
BIN_DIR="${BIN_DIR:-$HOME/.capy/bin}"
UNIT_DIR="${UNIT_DIR:-$HOME/.config/systemd/user}"
STATE_DIR="${STATE_DIR:-/data/home/.capy/autoloop/selm}"

mkdir -p "$BIN_DIR" "$UNIT_DIR" "$STATE_DIR"
chmod +x "$DET_DIR/scripts/instabox-autoloop.sh" "$DET_DIR/scripts/verify.sh" "$DET_DIR/scripts/autoloop-benchmark.sh"
ln -sf "$DET_DIR/scripts/instabox-autoloop.sh" "$BIN_DIR/selm-autoloop.sh"

cat >"$UNIT_DIR/selm-autoloop.service" <<EOF
[Unit]
Description=SELM Deterministic Instabox autonomous maintenance loop

[Service]
Type=oneshot
Environment=REPO_DIR=$REPO_DIR
Environment=STATE_DIR=$STATE_DIR
ExecStart=$BIN_DIR/selm-autoloop.sh
EOF

cat >"$UNIT_DIR/selm-autoloop.timer" <<'EOF'
[Unit]
Description=Run SELM Deterministic Instabox autoloop every 15 minutes

[Timer]
OnCalendar=*:5/15
Persistent=true

[Install]
WantedBy=timers.target
EOF

systemctl --user daemon-reload
systemctl --user enable --now selm-autoloop.timer
systemctl --user list-timers selm-autoloop.timer --no-pager

echo "== test run"
systemctl --user start selm-autoloop.service
tail -n 8 "$STATE_DIR/autoloop.log"
echo "== status.json"
cat "$STATE_DIR/status.json"
if grep -q "VERIFY_OK" "$STATE_DIR/autoloop.log"; then
    echo "AUTOLOOP_INSTALL_OK"
else
    echo "AUTOLOOP_INSTALL_FAIL (VERIFY_OK not found)"
    exit 1
fi
