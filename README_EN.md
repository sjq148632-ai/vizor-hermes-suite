<div align="center">

# VIZOR Hermes Suite

**Leica Optical Aesthetics × Real-Time 3D Möbius Glass Core × Tactical Boot Briefing × Full-Duplex Voice Pipeline**

[![License: MIT](https://img.shields.io/badge/License-MIT-8e0a18.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-22262e.svg)](#quick-start)
[![Hermes Desktop](https://img.shields.io/badge/Hermes%20Desktop-1.0.2%20Portal%20%26%20Classic-141619.svg)](https://github.com/NousResearch/hermes-agent)
[![WebGL2](https://img.shields.io/badge/Core-WebGL2%203D%20Glass-8e0a18.svg)](#highlights)

[简体中文](./README.md) · **English** · [Voice Architecture](./docs/VOICE_ARCHITECTURE.md) · [Changelog](./CHANGELOG.md)

</div>

![VIZOR Obsidian Darkroom Preview](./assets/preview-obsidian.jpg)

---

## Highlights

### 1. `vizor-neural` — Interactive 3D Silk Core Desktop Theme
- **Real-Time WebGL2 Möbius Glass Core**
  - Interactive orbit drag, click-to-morph topology transitions, hold-to-charge pulse, and spatial HUD telemetry tags.
  - **3 Calibrated Optical Grades** (`Ctrl+Alt+G`):
    - **PAPER** — Cool architectural paper (`#f1f4f7`) × deep Leica crimson (`#8e0a18`) × smoked ruby-crystal Möbius core with 720° edge-gliding soft-glow ribbons.
    - **DIM** — Low-glare studio neutral grey.
    - **OBSIDIAN** — Anodized darkroom black synced with `html.dark` and `color-scheme: dark`, giving crisp dark-mode rendering for Shiki code blocks, inline file diffs, side-pane source preview & CodeMirror editing, live shimmer status, and all popups.
- **Real-Data Dual Flank Telemetry (Hero View Only — Clean Chat Panel)**
  - `01 CORE MATRIX` synaptic lattice + live `TOK/S`, `TTFT`, and turn counters
  - `02 NEURAL WAVEFORM` harmonic oscilloscope
  - `03 QUANTUM HELIX` 3D double-helix phase lattice + live execution pipeline strip
  - `04 SUBSYSTEM` active model, reasoning effort, gateway RTT, JS heap
  - `05 ATTITUDE` 3D gimbal orientation
  - `06 ALLOCATION` context utilization, core gain, tool stats, 5-point link health
  - `07 UPLINK NODE` static route plaque + live gateway / grade / voice / turn chips
  - `08 KERNEL LOG` real-time system event log
- **Live Task & Tool Execution UX**
  - **Dynamic Mission Island**: Anodized obsidian pill with orbital scanner SVG that appears during reasoning, tool execution, streaming, or background sessions. Shows semantic tool icons, 10s long-running amber alerts, one-click crosshair jump-to-tool, expandable KPI & step timeline drawer, and background session completion receipts.
  - **Semantic Tool-Chain & Vertical Neural Spine**: Automatically categorizes tool blocks into Shell (`⌘`), File (`≡`), Web (`◎`), Code (`⟨⟩`), and Node (`◈`) with distinct visual cadences and a left-gutter vertical execution spine for multi-tool turns.
  - **Selection Probe, Command Palette (`Ctrl+Shift+K`), Radial Dial (`Alt+Q`), & Dormant Clock Blueprint**.
  - **Auto-TTS Bridge for Voice Chat**: Keep "Read replies aloud" OFF during normal text chatting — clicking **Start Voice Conversation** automatically enables TTS for the call and restores your previous mute preference on hang-up.

### 2. `vizor-boot-screen` — Tactical Mission Briefing Boot Animation
- Precision industrial startup sequence featuring a live WebGL core, synchronized word-by-word captions, embedded narration audio, and a dedicated Hermes Settings page (`VIZOR 启动动画`).

### 3. `jingzhao-voice` — Full-Duplex Low-Latency Voice Backend Plugin
- **Local Resident SenseVoice int8 CPU STT** (`~80 ms` latency in an isolated Python venv, streaming partial captions, hot-reloading exact + pinyin correction dictionary `hotwords.json`).
- **MiniMax Speech 2.8 Turbo 32 kHz Streaming PCM TTS** (direct HTTPS keep-alive pool, async TLS pre-warming, CJK punctuation streaming chunker `。！？；`, and Markdown/path speech sanitizer).
- See [docs/VOICE_ARCHITECTURE.md](./docs/VOICE_ARCHITECTURE.md) for the full pipeline diagram.

### 4. `vizor-feed` — Holographic Feed & Scan Overlay Kit
- Standalone interactive HTML previews (`vizor-feed.html`, `vizor-scan.html`), source generators, and local transparent-MOV / WebM rendering tools (pre-rendered video binaries are excluded to keep the repository lightweight; see [`vizor-feed/README.md`](./vizor-feed/README.md)).

---

## Quick Start

### 1. Install & Activate Skin + Plugins

- **Windows**: Double-click `一键安装.bat`, or run in PowerShell:
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  ```
- **macOS / Linux**:
  ```bash
  chmod +x ./install.sh && ./install.sh
  ```

The installer copies `skins/vizor-neural.yaml` (required to inject `--vizor-skin: 1` and base theme styles), installs both desktop plugins + the voice backend plugin + fonts, and activates `vizor-neural` in `config.yaml` and `ui-preferences.json`.

> **Important**: **Fully quit and relaunch Hermes Desktop** (on Windows, exit from the system tray icon too) so Electron loads `skins/vizor-neural.yaml` on boot. **`v1.1.1+`** automatically activates the skin, locks the exact full-cockpit layout on Hermes `1.0.2+` (with Portal mode also supported via `-KeepPortalShell` or Settings), and opens directly into the **Obsidian** darkroom grade (`Ctrl+Alt+G` cycles `Obsidian / Paper / Dim`).

> **Fonts included**: Full **Bourgeois** display family, **HarmonyOS Sans SC** (`Regular / Medium / Bold`), and **JetBrains Mono** are bundled under [`fonts/`](./fonts/README.md) and installed automatically by the installer scripts.

### 2. Optional: Enable Full-Duplex Voice

1. Set up the local SenseVoice int8 worker environment:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup-sensevoice.ps1
   ```
2. Set `MINIMAX_CN_API_KEY` in your Hermes `.env` (see [`config/.env.example`](./config/.env.example)).
3. Merge [`config/hermes-voice.example.yaml`](./config/hermes-voice.example.yaml) into your Hermes `config.yaml` and restart the Hermes gateway.

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + Shift + K` | Open VIZOR Command Palette |
| `Alt + Q` | Open Radial Control Dial |
| `Ctrl + Alt + G` | Cycle Optical Grade (`Paper` / `Dim` / `Obsidian`) |
| `Ctrl + Alt + H` | Toggle 3D Core (`Core` / `Off`) |
| `Ctrl + Alt + V` | Toggle Voice Cockpit |

---

## License

[MIT](./LICENSE)
