# VIZOR × 景兆全双工语音架构（Full-Duplex Voice Pipeline）

本文档说明 `vizor-hermes-suite` 中前端主题（`vizor-neural`）与后端语音插件（`jingzhao-voice`）如何协同实现**低延迟全双工中文语音对话**。

---

## 整体链路图

```mermaid
flowchart LR
  Mic["麦克风采集<br/>16kHz PCM + 实时静音检测"] --> Worker["常驻 SenseVoice int8 进程<br/>sensevoice_worker.py<br/>~80ms CPU 推理"]
  Worker --> Hotwords["热更新词表 + 拼音规则纠错<br/>hotwords.json"]
  Hotwords --> Hermes["Hermes Agent 流式推理"]
  Hermes --> Chunker["中文标点流式切句<br/>。！？； 立即触发"]
  Chunker --> Polish["口语化清洗<br/>去代码块/路径/编号"]
  Polish --> MiniMax["MiniMax Speech 2.8 Turbo<br/>HTTPS 直连 Keep-Alive<br/>32kHz s16le 流式 PCM"]
  MiniMax --> Player["Hermes 桌面流式播放<br/>支持 Barge-in 语音打断"]
  Player -. "开口打断 (Barge-in)" .-> Mic
  UI["vizor-neural 语音桥接<br/>点语音对话自动开启朗读<br/>挂断后自动还原静音"] -. "StorageEvent 联动" .-> Player
```

---

## 核心设计要点

### 1. 常驻进程本地 STT（零冷启动）
- 文件：`backend-plugins/jingzhao-voice/sensevoice_worker.py`
- 使用独立隔离 Python 虚拟环境运行 `sherpa-onnx` 的 **SenseVoice Small int8** 模型，通过 `stdin / stdout` 单行 JSON-RPC 与 Hermes 主进程长连接通信。
- 避免 Hermes 主环境 Python 版本与 `sherpa-onnx` 冲突，同时省去每次对话重新加载模型的开销，单句识别耗时约 **80 ms**。
- 支持流式实时字幕预览（每 ~1.0s 返回一次增量转写），在桌面端输入区下方即时展示。

### 2. 热更新中英混排 & 拼音纠错词表
- 文件：`backend-plugins/jingzhao-voice/hotwords.json`
- 每次识别前按文件 `mtime` 判断是否需要重载（`< 0.1 ms`），修改保存即生效、无需重启网关。
- 同时支持 **精确词替换（`exact`）** 与 **无声调连续拼音规则（`pinyin_rules`）**，显著提升中英混说专有名词（如 `Hermes`、`VIZOR`、`MiniMax`、`DeepSeek`、`景兆`）的准确率。

### 3. 中文流式断句 + 口语化清洗
- 文件：`backend-plugins/jingzhao-voice/__init__.py`
- **`_enable_cjk_streaming_sentence_boundaries()`**：扩展 Hermes `SentenceChunker` 的分句正则，识别中文标点 `。！？；`，模型刚吐完第一句中文即可立刻发起 TTS，无需等到整段生成完毕。
- **`_polish_for_speech()`**：自动过滤 Markdown 代码块、URL、本地文件路径与符号，将 `1. ` 列表编号转为 `1、`（避免语音念成“一点”）。

### 4. MiniMax Speech 2.8 Turbo 32kHz 流式 PCM TTS
- 采用共享线程安全 `requests.Session` 连接池 + `trust_env = False` 直连 `https://api.minimaxi.com/v1/t2a_v2`，避免本地代理抖动。
- `warm()` 在会话启动时异步预热 TCP/TLS 握手，消除首句冷连接延迟。
- 以 `stream=True` 接收 SSE 十六进制 PCM 帧并按偶数字节对齐实时 `yield` 给 Hermes 播放器，实现边合成边播报。

### 5. 全双工打断（Barge-in）与「语音对话自动出声」桥接
- Hermes 原生在 `barge_in: true` 下支持播报期间开口打断并进入下一轮收音。
- `vizor-neural` 内置语音对话状态桥接：
  - 平时文字聊天可保持「朗读回复」关闭（安静阅读）；
  - 点击 **开始语音对话**（或快捷键/语音唤醒）时，插件通过 `StorageEvent` 自动临时开启 `hermes.desktop.autoSpeakReplies`，确保第一时间出声；
  - 挂断对话后自动还原为通话前状态，绝不影响文字聊天，也不影响单纯的「语音听写」。
