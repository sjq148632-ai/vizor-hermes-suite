# Fonts / 字体说明

本目录包含 **VIZOR Hermes Suite**（主题、启动动画与 VIZOR FEED 全息屏）所需的全部字体文件，运行根目录的 `一键安装.bat`（`install.ps1`）或 `install.sh` 时会自动为用户安装所有 `.ttf` 字体。

## 包含字体

| 目录 | 字体 | 格式 | 用途 |
| :--- | :--- | :--- | :--- |
| `Bourgeois/` | Bourgeois 完整字族（Thin / Light / Medium / Bold / Heavy / UltraBold 及 Condensed / Italic） | `.ttf` / `.woff2` / `.woff` / `.eot` | VIZOR 主视觉展示字体（主标题、时钟、侧边栏编号、启动动画与 VIZOR FEED） |
| `HarmonyOS-Sans-SC/` | HarmonyOS Sans SC (`Regular` / `Medium` / `Bold`) | `.ttf` | 中文 UI 界面、按钮、卡片、划词探针与命令面板（Huawei HarmonyOS Sans Font License，免费可商用） |
| `JetBrains-Mono/` | JetBrains Mono (`Regular` / `Bold` / `Italic`) | `.woff2` | 代码块、等宽遥测数字与灵动岛指标（Apache License 2.0） |

> 提示：`Bourgeois` 的 Web 展示子集也已直接内嵌于 `vizor-neural/plugin.js` 与 `vizor-boot-screen/plugin.js` 中；本地安装 `.ttf` 后，视频剪辑软件（如剪映 / PR / AE）及 `vizor-feed` 自定义渲染工具也可直接调用完整字族。
