# Changelog

All notable changes to **VIZOR Hermes Suite** will be documented in this file.

## [1.0.1] - 2026-12-12

### Fixed
- **Missing core skin file (`skins/vizor-neural.yaml`)**: `vizor-neural` desktop plugin requires `skins/vizor-neural.yaml` (which sets `--vizor-skin: 1` and base theme CSS variables) to activate. Without it, `vizor-boot-screen` played normally while the main theme UI remained inactive.
- **Installer auto-activation**: Updated `install.ps1` and `install.sh` to copy `skins/vizor-neural.yaml` into `<HERMES_HOME>/skins/`, automatically set `display.skin: vizor-neural` in `config.yaml` (with backup), and activate `hermes-desktop-theme-v2: "vizor-neural"` in `ui-preferences.json` (UTF-8 without BOM).

## [1.0.0] - 2026-12-11

### Added
- **`vizor-neural` Desktop Theme Plugin**
  - Real-time WebGL2 3D Möbius Glass Core with 720° beveled-edge soft-glow ribbons and 3 calibrated optical grades (`PAPER`, `DIM`, `OBSIDIAN`).
  - Light-mode Leica deep crimson (`#8e0a18`) UI unification paired with smoked ruby-crystal 3D core.
  - Full Obsidian dark-mode synchronization (`html.dark` + `color-scheme: dark`) ensuring high-contrast Shiki code blocks, inline diffs, side-pane source previews, CodeMirror editing, shimmer status text, and plugin overlays.
  - Real-data dual flanks (`01 CORE MATRIX` through `08 KERNEL LOG`, including 3D `03 QUANTUM HELIX`, static `JINGZHAO 01` identity plaque, and static `07 UPLINK NODE` route card).
  - Interactive **Dynamic Mission Island** pill with orbital scanner SVG, semantic tool summaries, 10s long-running alert, one-click crosshair locate, expandable KPI & step timeline drawer, and background session receipts.
  - **Semantic Tool-Chain & Vertical Neural Spine** categorizing Shell, File, Web, Code, and Node tool blocks.
  - **Voice Conversation Auto-TTS Bridge**: automatically enables reply speech during full voice conversations and restores mute state on hang-up.
- **`vizor-boot-screen` Boot Animation Plugin**
  - Industrial tactical mission briefing sequence with 3D WebGL core, synchronized captions, embedded narration, and Hermes Settings UI.
- **`jingzhao-voice` Backend Full-Duplex Voice Plugin**
  - Resident local SenseVoice int8 CPU STT worker (`~80 ms` decode) with live streaming partial transcripts and hot-reloading exact + pinyin `hotwords.json`.
  - MiniMax Speech 2.8 Turbo 32 kHz streaming PCM TTS with direct keep-alive pool, TLS pre-warming, CJK sentence boundary chunking, and Markdown speech polishing.
- **Cross-Platform Installers & Docs**
  - `一键安装.bat`, `install.ps1`, `install.sh`, `scripts/setup-sensevoice.ps1`, `config/` templates, and `docs/VOICE_ARCHITECTURE.md`.
