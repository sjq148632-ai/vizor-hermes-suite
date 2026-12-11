#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HERMES_HOME="${HERMES_HOME:-$HOME/.hermes}"

DESKTOP_DIR="$HERMES_HOME/desktop-plugins"
BACKEND_DIR="$HERMES_HOME/plugins"

echo "============================================================"
echo "  VIZOR HERMES SUITE · INSTALLER"
echo "============================================================"
echo "Target Hermes Home: $HERMES_HOME"

mkdir -p "$DESKTOP_DIR/vizor-neural" "$DESKTOP_DIR/vizor-boot-screen" "$BACKEND_DIR/jingzhao-voice"

cp -f "$REPO_ROOT/desktop-plugins/vizor-neural/plugin.js" "$DESKTOP_DIR/vizor-neural/plugin.js"
echo "[OK] Installed desktop plugin: vizor-neural"

cp -f "$REPO_ROOT/desktop-plugins/vizor-boot-screen/plugin.js" "$DESKTOP_DIR/vizor-boot-screen/plugin.js"
echo "[OK] Installed desktop plugin: vizor-boot-screen"

for f in plugin.yaml __init__.py sensevoice_worker.py hotwords.json requirements.txt; do
  cp -f "$REPO_ROOT/backend-plugins/jingzhao-voice/$f" "$BACKEND_DIR/jingzhao-voice/$f"
done
echo "[OK] Installed backend plugin: jingzhao-voice"

if [ -d "$REPO_ROOT/fonts" ]; then
  if [ "$(uname -s)" = "Darwin" ]; then
    FONT_DST="$HOME/Library/Fonts"
  else
    FONT_DST="$HOME/.local/share/fonts/VIZOR"
  fi
  mkdir -p "$FONT_DST"
  find "$REPO_ROOT/fonts" -maxdepth 2 -type f -iname "*.ttf" -exec cp -f {} "$FONT_DST/" \;
  command -v fc-cache >/dev/null 2>&1 && fc-cache -f "$FONT_DST" >/dev/null 2>&1 || true
  echo "[OK] Installed Bourgeois & HarmonyOS Sans SC fonts to $FONT_DST"
fi

echo ""
echo "Done! Next steps:"
echo "  1. Press Cmd/Ctrl+K in Hermes Desktop -> 'Reload desktop plugins'."
echo "  2. For full-duplex voice, see config/hermes-voice.example.yaml and docs/VOICE_ARCHITECTURE.md."
