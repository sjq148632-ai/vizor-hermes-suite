<div align="center">

# VIZOR Hermes Suite

**Leica 精密光学美学 × 3D 莫比乌斯玻璃核心 × 开机简报动画 × 全双工本地/流式语音架构**

[![License: MIT](https://img.shields.io/badge/License-MIT-8e0a18.svg)](./LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%20%7C%20macOS%20%7C%20Linux-22262e.svg)](#快速安装)
[![Hermes Desktop](https://img.shields.io/badge/Hermes%20Desktop-1.0.2%20Portal%20%26%20Classic-141619.svg)](https://github.com/NousResearch/hermes-agent)
[![WebGL2](https://img.shields.io/badge/Core-WebGL2%203D%20Glass-8e0a18.svg)](#核心特性)

**简体中文** · [English](./README_EN.md) · [语音架构文档](./docs/VOICE_ARCHITECTURE.md) · [更新日志](./CHANGELOG.md)

</div>

![VIZOR Obsidian Darkroom Preview](./assets/preview-obsidian.jpg)

> 一套面向 [Hermes Desktop](https://github.com/NousResearch/hermes-agent) 的高定桌面主题、开机启动动画与低延迟中文全双工语音插件套件。

---

## 核心特性

### 1. `vizor-neural` · VIZOR 交互式神经核心主主题
- **3D 实时 WebGL2 莫比乌斯玻璃核心**
  - 支持鼠标拖拽旋转、点击拓扑变形（Möbius / Halo / Crown 等形态）、长按充能、悬停空间 HUD 标注。
  - **三档光学色阶一键切换**（`Ctrl+Alt+G`）：
    - **PAPER（亮色瓷白）**：冷白纸基 `#f1f4f7` + 徕卡深绯红 `#8e0a18` + 烟熏红晶莫比乌斯核心（沿倒角流转的 720° 柔光带）。
    - **DIM（柔雾灰）**：低眩光暗室灰阶。
    - **OBSIDIAN（暗室阳极黑）**：深度适配 `html.dark` 与 `color-scheme: dark`，代码块、Diff 面板、侧边栏代码预览/编辑器、闪光状态字与全部浮窗均具备高对比度暗色渲染。
- **双侧边栏实时仪表台（仅在首页展示，保持聊天面板干净零遮挡）**
  - `01 CORE MATRIX` 突触矩阵 + 实时 `TOK/S` / `TTFT` / 输出统计
  - `02 NEURAL WAVEFORM` 实时谐波示波器
  - `03 QUANTUM HELIX` 3D 双螺旋量子相位格阵 + 实时任务管线条
  - `04 SUBSYSTEM` 模型 / 推理强度 / 网关状态 / 堆内存
  - `05 ATTITUDE` 3D 姿态陀螺仪
  - `06 ALLOCATION` 上下文占用 / 增益 / 工具统计 / 链路健康度
  - `07 UPLINK NODE` 静态链路铭牌卡 + 实时网关延迟/语音/色阶状态徽章
  - `08 KERNEL LOG` 实时系统事件滚动日志
  - 左上角极简静态身份铭牌 + 右上角瑞士建筑数字时钟
- **任务执行实时交互体验**
  - **顶部灵动岛（Dynamic Mission Island）**：任务运行时自动弹出哑光阳极黑曜石胶囊 + 双环轨道扫描动画；支持展示工具语义图标与参数摘要、10 秒长耗时琥珀预警、一键准星定位（优先定位报错/运行中工具）、展开查看耗时/速率/步骤时间轴，以及后台会话完成回执与快捷切回。
  - **工具调用语义感知 + 竖向神经执行链**：按工具类别自动区分终端（`⌘`）、文件（`≡`）、联网（`◎`）、代码（`⟨⟩`）、节点（`◈`）的配色与扫描节奏；同一轮多工具调用自动以极细竖向导轨串联。
  - **划词探针（Selection Probe）**：选中任意回复文本弹出快速「复制 / 引用 / 追问 / 解释」卡片。
  - **命令面板（`Ctrl+Shift+K`） & 径向轮盘（`Alt+Q`） & 休眠建筑时钟屏保（Dormant）**。
  - **语音对话自动朗读桥接**：平时文字聊天可关闭「朗读回复」，点击「开始语音对话」时自动启用语音播报，挂断后自动还原静音。

### 2. `vizor-boot-screen` · 开机简报启动动画
- 复刻精密工业战术简报风格，内置 3D WebGL 核心展示、逐词点亮字幕、可配置中文旁白录音与独立设置页（可在 Hermes 设置 → `VIZOR 启动动画` 中调整播放时机、速度、称呼与音效）。

### 3. `jingzhao-voice` · 全双工低延迟语音架构（后端插件）
- **本地 SenseVoice int8 常驻 CPU STT**（`~80ms` 延迟，独立隔离 Python venv，支持实时流式增量字幕 + 热更新中文/拼音纠错词表 `hotwords.json`）。
- **MiniMax Speech 2.8 Turbo 32kHz 流式 PCM TTS**（HTTPS 直连连接池 + TLS 预热 + 中文标点 `。！？；` 实时切句 + Markdown/路径口语化清洗）。
- 完整架构与调优细节见 [docs/VOICE_ARCHITECTURE.md](docs/VOICE_ARCHITECTURE.md)。

### 4. `vizor-feed` · 弹出式全息信息屏 & 视频后期工具套件
- 面向实拍视频后期叠层打造的 VIZOR 全息组件套装：包含左侧 **`VIZOR FEED`**（`vizor-feed.html`）、右侧 **`VIZOR SCAN`**（`vizor-scan.html`）、桌面悬浮核心捕获工具（`tools/core-strip/`）、完整源码、`一键导出透明MOV.bat` 与 `拍摄与剪辑指南.md`（为保持仓库轻量，未打包体积较大的成品视频，可随时在本地通过 `一键导出透明MOV.bat` 或 `tools/render.py` 导出；详见 [vizor-feed/README.md](vizor-feed/README.md)）。

---

## 目录结构

```text
vizor-hermes-suite/
├── skins/
│   └── vizor-neural.yaml       # ★ VIZOR 核心皮肤定义（必须安装，注入 --vizor-skin: 1 与底层样式）
├── desktop-plugins/
│   ├── vizor-neural/           # VIZOR 主主题伴生插件（3D 核心 / 侧边栏 / 灵动岛 / 暗室对比度）
│   └── vizor-boot-screen/      # VIZOR 开机简报动画插件
├── backend-plugins/
│   └── jingzhao-voice/         # 全双工语音后端插件 (SenseVoice STT + MiniMax TTS)
├── vizor-feed/                 # 弹出式全息信息屏套件（HTML 实时预览 + 源码 + 渲染导出工具）
├── fonts/
│   ├── Bourgeois/              # Bourgeois 完整字族（.ttf / .woff2 / .woff / .eot）
│   ├── HarmonyOS-Sans-SC/      # 鸿蒙黑体 Regular / Medium / Bold
│   └── JetBrains-Mono/         # JetBrains Mono WOFF2
├── config/
│   ├── hermes-voice.example.yaml   # Hermes config.yaml 语音配置模板
│   └── .env.example                # 环境变量模板（MiniMax Key 等）
├── scripts/
│   └── setup-sensevoice.ps1    # Windows 一键搭建 SenseVoice 独立环境与模型下载
├── docs/
│   └── VOICE_ARCHITECTURE.md   # 全双工语音架构设计说明
├── install.ps1                 # Windows 一键安装脚本（皮肤 + 插件 + 字体 + 自动激活）
├── 一键安装.bat                 # Windows 双击安装入口
├── install.sh                  # macOS / Linux 一键安装脚本（皮肤 + 插件 + 字体 + 自动激活）
└── LICENSE                     # MIT
```

---

## 快速安装

### 第一步：安装并激活主题与插件

- **Windows**：双击 `一键安装.bat`，或在 PowerShell 中运行：
  ```powershell
  powershell -ExecutionPolicy Bypass -File .\install.ps1
  ```
- **macOS / Linux**：
  ```bash
  chmod +x ./install.sh && ./install.sh
  ```

安装脚本会自动完成：
1. 安装核心皮肤 `skins/vizor-neural.yaml` 并写入 `config.yaml`（`display.skin: vizor-neural`）与 `ui-preferences.json`；
2. 安装桌面插件 `vizor-neural` 与 `vizor-boot-screen`；
3. 安装后端语音插件 `jingzhao-voice` 与配套字体（`Bourgeois` + `HarmonyOS Sans SC`）。

> **重要**：安装完成后请**完全退出并重新打开 Hermes Desktop**（Windows 需在右下角系统托盘右键彻底退出后重开），确保皮肤与桌面插件同时生效。
>
> - **完整兼容 Hermes Desktop `1.0.2+` 全新 Portal 界面与 Classic 经典界面**：在 Portal 模式下自动穿透背景显示 3D 核心、底部锁定切角输入框、顶部弹出浮窗光学控制条（可切换形态 / `Paper / Dim / Obsidian` 色阶 / 语音座舱 / 休眠时钟）。
> - 如果启动动画正常但主题界面未生效，请确认下载的是 **`v1.1.0+`** 安装包，重新运行 `一键安装.bat`，并在 Hermes **设置 → 外观（Appearance）→ 主题** 确认已选中 **`vizor-neural`** 后重启客户端。

### 第二步：启用全双工语音（可选）

1. **配置本地 SenseVoice int8 识别模型**：
   - Windows 可直接运行：
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\scripts\setup-sensevoice.ps1
     ```
   - macOS / Linux 可在 `~/.vizor-voice/venv` 创建虚拟环境，安装 `backend-plugins/jingzhao-voice/requirements.txt`，并将 `sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17` 中的 `model.int8.onnx` 与 `tokens.txt` 放到 `~/.vizor-voice/models/sensevoice/sensevoice-onnx/`。
2. **填入 MiniMax API Key**：
   - 参考 `config/.env.example`，在 Hermes 的 `.env` 或系统环境变量中配置 `MINIMAX_CN_API_KEY`。
3. **合并语音配置**：
   - 参考 `config/hermes-voice.example.yaml`，将 `plugins.enabled`、`tts`、`stt`、`voice` 片段合并到你的 Hermes `config.yaml`，重启 Hermes 网关后即可点击输入框「语音对话」直接体验全双工语音。

---

## 常用快捷键

| 快捷键 | 功能 |
| :--- | :--- |
| `Ctrl + Shift + K` | 打开 VIZOR 命令面板 |
| `Alt + Q` | 呼出径向控制轮盘 |
| `Ctrl + Alt + G` | 循环切换光学色阶（Paper / Dim / Obsidian） |
| `Ctrl + Alt + H` | 切换核心背景显示（Core / Off） |
| `Ctrl + Alt + V` | 打开 / 关闭语音驾驶舱视图 |
| `Ctrl + K` → `Reload desktop plugins` | 热重载桌面插件 |

---

## 安全与隐私说明

- 本仓库**不包含**任何 API Key、私有代理服务或个人聊天记录。
- `hotwords.json` 可按需增删自定义词汇，保存即热更新。

## License

[MIT](./LICENSE)
