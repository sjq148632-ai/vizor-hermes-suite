# Changelog

All notable changes to **VIZOR Hermes Suite** will be documented in this file.

## [1.1.1] - 2026-12-12

### Added & Fixed — 100% Pixel-Exact Fresh Install Parity on Hermes 1.0.2+
- **Default to Obsidian Darkroom**: Fresh installs of `vizor-neural` now open directly into the Obsidian darkroom crimson 3D Möbius cockpit (matching the hero preview); click the top-bar circle icon or press `Ctrl+Alt+G` anytime to switch between `OBSIDIAN`, `PAPER`, and `DIM`.
- **Auto-Lock Classic VIZOR Cockpit on Hermes 1.0.2+**: `install.ps1` and `install.sh` now write the full `electron/ui-preferences.ts` on-disk contract (`version`, `generation`, bumped `revision`, `hermes-desktop-theme-v2: "vizor-neural"`, `hermes-desktop-mode-v1: "light"`, `hermes.desktop.agentShell.v1: "false"`, `hermes.desktop.hideThreadTimeline: "true"`, and `hermes.desktop.guidance.v1`) so fresh Hermes `1.0.2+` installs immediately match the exact full-cockpit layout (while Portal mode remains fully supported if toggled on later, or via `-KeepPortalShell`).
- **Multi-Home Windows Installer**: `install.ps1` now automatically installs into all existing Windows Hermes home folders (`%LOCALAPPDATA%\hermes` and `%USERPROFILE%\.hermes`) and warns if Hermes Desktop is currently running so users remember to fully exit from the system tray and relaunch.

## [1.1.0] - 2026-12-12

### Added & Fixed — Full Hermes Desktop 1.0.2+ ("Portal") Adaptation
- **Portal Transparent Canvas (`data-shell='portal'`)**: Cleared opaque Portal artwork/panel veils (`[data-contrib-shell]`, chat `[data-tree-group]`, `[data-chat-surface]`, `[data-slot='composer-bounds']`, and docked composer floor) in both `skins/vizor-neural.yaml` and `vizor-neural/plugin.js` so the real-time WebGL2 3D Möbius Glass Core and optical dot field shine through cleanly while keeping settings/overlay pages and side panes opaque and readable.
- **Portal Landing Stage Detection (`isIntroLanding`)**: Added support for Portal's `[data-chat-landing='true']` empty state (in addition to Classic `[data-slot='aui_intro']`) so dual flank telemetry panels, `TOPOLOGY LOCKED` hero HUD, 3D core orbit/morph, dormant clock, and radial dial activate properly in Hermes 1.0.2+.
- **Bottom-Anchored Chamfered Portal Composer**: Anchored Portal's centered landing composer cleanly to the bottom below the 3D core, hid `.discovery-landing-greeting`, removed the rainbow `.portal-composer-edge` bar, and restyled `[data-portal-composer]` + `.portal-composer-send / .portal-composer-talk / .portal-composer-stop` into VIZOR's Leica chamfered bar across Paper, Dim, and Obsidian grades.
- **Floating Portal Control Bar (`#vizor-portal-bar`)**: Because Hermes 1.0.2 Portal parks Classic's `titleBar.center`, added a sleek floating Leica top control strip centered over `[data-chat-surface]` (form cycler, `CORE/OFF`, `PAPER/DIM/OBSIDIAN` grade switcher, acoustics, voice cockpit, dormant sleep, `⌘K`) that automatically yields when the Dynamic Mission Island is live.
- **Portal Optical Grade Tokens**: Mapped `--portal-*` surface, text, border, sidebar, rail, composer, and brand accent tokens for Paper (Leica Crimson `#8e0a18`), Dim, and Obsidian (`#0c0e13` / `#eef2f8` / `#e04a3a`) modes.
- **Portal Voice Conversation & Auto-TTS Bridge**: Added native recognition of `.portal-composer-talk`, `.portal-voice-end`, and `[data-slot='portal-voice-strip']` (`data-speaking` / `data-muted`) for live voice HUD state and automatic TTS reply speech.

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
