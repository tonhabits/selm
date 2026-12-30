#!/usr/bin/env bash
set -euo pipefail

GUI="${1:-deterministic/rust/target/release/selm-gui}"
if [ ! -x "$GUI" ]; then
  echo "SMOKE_GUI_FAIL: binary not executable: $GUI" >&2
  exit 1
fi
GUI="$(cd "$(dirname "$GUI")" && pwd)/$(basename "$GUI")"
if ! command -v xvfb-run >/dev/null 2>&1; then
  echo "SMOKE_GUI_FAIL: xvfb-run tidak ditemukan (install paket xvfb)" >&2
  exit 1
fi
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "SMOKE_GUI binary=$GUI"

# 1) Tanpa display: harus gagal dengan pesan jelas (bukan exit senyap).
set +e
env -u DISPLAY -u WAYLAND_DISPLAY -u WAYLAND_SOCKET timeout 15 "$GUI" --seconds 2 >"$TMP/nodisp.out" 2>"$TMP/nodisp.err"
rc=$?
set -e
if [ "$rc" -eq 0 ]; then
  echo "SMOKE_GUI_FAIL: keluar 0 tanpa display" >&2
  exit 1
fi
if ! grep -qi "selm-gui error" "$TMP/nodisp.err"; then
  echo "SMOKE_GUI_FAIL: tanpa display tidak ada pesan error jelas (rc=$rc)" >&2
  head -c 400 "$TMP/nodisp.err" >&2 || true
  exit 1
fi
echo "SMOKE_GUI no_display rc=$rc msg=$(head -n 1 "$TMP/nodisp.err" | cut -c1-160)"

# 2) Di bawah xvfb: proses hidup >= 8 dtk, jendela ada, exit bersih setelah --seconds.
timeout 40 xvfb-run -a bash -c '
  set -u
  GUI="$1"; TMP="$2"
  LIBGL_ALWAYS_SOFTWARE=1 "$GUI" --seconds 11 >"$TMP/gui.out" 2>"$TMP/gui.err" &
  pid=$!
  sleep 8
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "SMOKE_GUI_FAIL: proses mati sebelum 8 dtk" >&2
    cat "$TMP/gui.err" >&2
    exit 1
  fi
  echo "SMOKE_GUI alive_at_8s=yes pid=$pid"
  if command -v xwininfo >/dev/null 2>&1; then
    if ! xwininfo -root -tree 2>/dev/null | grep -q "SELM Deterministic"; then
      echo "SMOKE_GUI_FAIL: jendela SELM Deterministic tidak ditemukan" >&2
      xwininfo -root -tree 2>/dev/null | head -n 20 >&2
      exit 1
    fi
    echo "SMOKE_GUI window=SELM Deterministic"
  elif command -v xdotool >/dev/null 2>&1; then
    if ! xdotool search --onlyvisible --name "SELM Deterministic" >/dev/null 2>&1; then
      echo "SMOKE_GUI_FAIL: jendela tidak ditemukan via xdotool" >&2
      exit 1
    fi
    echo "SMOKE_GUI window=SELM Deterministic (xdotool)"
  else
    echo "SMOKE_GUI_WARN: xwininfo/xdotool tidak ada; keberadaan jendela tidak diassert"
  fi
  wait "$pid"
  rc=$?
  if [ "$rc" -ne 0 ]; then
    echo "SMOKE_GUI_FAIL: exit=$rc" >&2
    cat "$TMP/gui.err" >&2
    exit 1
  fi
  if grep -qi -E "error|panic" "$TMP/gui.err" 2>/dev/null; then
    echo "SMOKE_GUI_FAIL: stderr berisi error" >&2
    cat "$TMP/gui.err" >&2
    exit 1
  fi
  echo "SMOKE_GUI clean_exit rc=0"
' _ "$GUI" "$TMP"

# 3) Screenshot dari cwd berbeda: membuktikan binary mandiri tanpa aset eksternal.
(
  cd /
  LIBGL_ALWAYS_SOFTWARE=1 timeout 25 xvfb-run -a "$GUI" --screenshot "$TMP/shot.png" --frames 12 >"$TMP/shot.out" 2>"$TMP/shot.err"
)
if [ ! -s "$TMP/shot.png" ]; then
  echo "SMOKE_GUI_FAIL: screenshot tidak terbentuk" >&2
  cat "$TMP/shot.err" >&2 || true
  exit 1
fi
SHOT_BYTES=$(wc -c < "$TMP/shot.png")
if [ "$SHOT_BYTES" -lt 10000 ]; then
  echo "SMOKE_GUI_FAIL: screenshot terlalu kecil ($SHOT_BYTES B)" >&2
  exit 1
fi
echo "SMOKE_GUI screenshot=$SHOT_BYTES bytes"
echo "SMOKE_GUI_OK binary=$GUI"
