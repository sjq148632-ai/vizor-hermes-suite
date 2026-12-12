#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
HERMES_HOME="${HERMES_HOME:-$HOME/.hermes}"

SKINS_DIR="$HERMES_HOME/skins"
DESKTOP_DIR="$HERMES_HOME/desktop-plugins"
BACKEND_DIR="$HERMES_HOME/plugins"

echo "============================================================"
echo "  VIZOR HERMES SUITE · INSTALLER (v1.1.1)"
echo "============================================================"
echo "Target Hermes Home: $HERMES_HOME"

mkdir -p "$SKINS_DIR" "$DESKTOP_DIR/vizor-neural" "$DESKTOP_DIR/vizor-boot-screen" "$BACKEND_DIR/jingzhao-voice"

cp -f "$REPO_ROOT/skins/vizor-neural.yaml" "$SKINS_DIR/vizor-neural.yaml"
echo "[OK] Installed skin: skins/vizor-neural.yaml"

cp -f "$REPO_ROOT/desktop-plugins/vizor-neural/plugin.js" "$DESKTOP_DIR/vizor-neural/plugin.js"
echo "[OK] Installed desktop plugin: vizor-neural"

cp -f "$REPO_ROOT/desktop-plugins/vizor-boot-screen/plugin.js" "$DESKTOP_DIR/vizor-boot-screen/plugin.js"
echo "[OK] Installed desktop plugin: vizor-boot-screen"

for f in plugin.yaml __init__.py sensevoice_worker.py hotwords.json requirements.txt; do
  cp -f "$REPO_ROOT/backend-plugins/jingzhao-voice/$f" "$BACKEND_DIR/jingzhao-voice/$f"
done
echo "[OK] Installed backend plugin: jingzhao-voice"

# Activate display.skin: vizor-neural in config.yaml and ui-preferences.json via python3 if available
if command -v python3 >/dev/null 2>&1; then
  python3 - "$HERMES_HOME" <<'PY'
import json, pathlib, re, shutil, sys

home = pathlib.Path(sys.argv[1])

# 1. config.yaml -> display.skin: vizor-neural
cfg = home / "config.yaml"
if cfg.exists():
    bak = home / "config.yaml.bak-before-vizor-neural"
    if not bak.exists():
        shutil.copy2(cfg, bak)
    lines = cfg.read_text(encoding="utf-8").splitlines()
    out, in_disp, found_disp, set_skin = [], False, False, False
    for line in lines:
        if re.match(r"^display\s*:\s*(#.*)?$", line):
            in_disp, found_disp = True, True
            out.append(line)
            continue
        if in_disp and re.match(r"^\S", line) and not line.startswith("#"):
            if not set_skin:
                out.append("  skin: vizor-neural")
                set_skin = True
            in_disp = False
        m = re.match(r"^(\s+)skin\s*:", line) if in_disp else None
        if m:
            out.append(f"{m.group(1)}skin: vizor-neural")
            set_skin = True
            continue
        out.append(line)
    if in_disp and not set_skin:
        out.append("  skin: vizor-neural")
    if not found_disp:
        out += ["", "display:", "  skin: vizor-neural"]
    cfg.write_text("\n".join(out) + "\n", encoding="utf-8")
else:
    cfg.write_text("display:\n  skin: vizor-neural\n", encoding="utf-8")
print("[OK] Activated display.skin: vizor-neural in config.yaml")

# 2. ui-preferences.json -> exact Hermes 1.0.2 Classic VIZOR layout + skin
pref = home / "ui-preferences.json"
guidance = '{"firstTimeSplash":"not_applicable","renameSplash":"seen"}'
try:
    if pref.exists():
        bak = home / "ui-preferences.json.bak-before-vizor-neural"
        if not bak.exists():
            shutil.copy2(pref, bak)
        data = json.loads(pref.read_text(encoding="utf-8"))
        data.setdefault("version", 1)
        if not data.get("generation"):
            data["generation"] = "vizor-suite-v1"
        if not isinstance(data.get("values"), dict):
            data["values"] = {}
        data["values"]["hermes-desktop-theme-v2"] = "vizor-neural"
        data["values"]["hermes-desktop-mode-v1"] = "light"
        data["values"]["hermes.desktop.agentShell.v1"] = "false"
        data["values"]["hermes.desktop.hideThreadTimeline"] = "true"
        data["values"].setdefault("hermes.desktop.guidance.v1", guidance)
        data["revision"] = (data["revision"] + 5) if isinstance(data.get("revision"), int) else 1
    else:
        data = {
            "version": 1,
            "generation": "vizor-suite-v1",
            "revision": 1,
            "values": {
                "hermes-desktop-theme-v2": "vizor-neural",
                "hermes-desktop-mode-v1": "light",
                "hermes.desktop.agentShell.v1": "false",
                "hermes.desktop.hideThreadTimeline": "true",
                "hermes.desktop.guidance.v1": guidance,
            },
        }
    pref.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("[OK] Activated vizor-neural skin & Classic cockpit layout in ui-preferences.json")
except Exception as e:
    print(f"[WARN] Could not auto-update ui-preferences.json ({e}).")
PY
fi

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
echo "  1. Fully quit and relaunch Hermes Desktop so skins/vizor-neural.yaml and desktop plugins both activate."
echo "  2. Default grade is Obsidian darkroom; press Ctrl/Cmd+Alt+G or click the top-bar circle icon to switch Paper / Dim / Obsidian."
echo "  3. For full-duplex voice, see config/hermes-voice.example.yaml and docs/VOICE_ARCHITECTURE.md."
