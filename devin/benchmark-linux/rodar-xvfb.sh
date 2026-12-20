#!/bin/sh
set -eu
appimage=$1
tauri=$2
saida=$(realpath "$3")
quantidade=${4:-10}
script=$(realpath "$(dirname "$0")/medir.mjs")
XDG_RUNTIME_DIR=$(mktemp -d "$saida/xdg-runtime-XXXXXX")
export XDG_RUNTIME_DIR
xvfb-run -a -s '-screen 0 1600x1000x24 -dpi 96' dbus-run-session -- sh -eu -c '
  kwin_x11 --no-kactivities > "$1/kwin.log" 2>&1 &
  wm=$!
  trap "kill $wm 2>/dev/null || true" EXIT
  for i in $(seq 1 100); do
    wmctrl -m >/dev/null 2>&1 && break
    sleep .05
  done
  wmctrl -m
  node "$2" "$3" "$4" "$1" "$5"
' sh "$saida" "$script" "$appimage" "$tauri" "$quantidade"
