# Contributing to VIZOR Hermes Suite

感谢你关注并参与 **VIZOR Hermes Suite**！

## 目录约定
- `desktop-plugins/vizor-neural/plugin.js`：主桌面主题（单文件 ES Module，可直接放入 Hermes `desktop-plugins/vizor-neural/` 热重载）
- `desktop-plugins/vizor-boot-screen/plugin.js`：启动动画插件
- `backend-plugins/jingzhao-voice/`：Hermes 后端语音插件（Python 3.10+）

## 提交前检查清单
1. **JS 语法校验**（将 `plugin.js` 临时复制为 `.mjs`）：
   ```bash
   node --check plugin.mjs
   ```
2. **Python 语法校验**：
   ```bash
   python -B -m py_compile backend-plugins/jingzhao-voice/__init__.py backend-plugins/jingzhao-voice/sensevoice_worker.py
   ```
3. **双色阶验证**：任何 UI 改动请同时验证 **PAPER（亮色）** 与 **OBSIDIAN（暗黑）** 两种光学色阶，确保文字对比度与代码高亮均清晰可读。
4. **隐私检查**：提交前确保不包含 API Key、本机个人绝对路径或个人代理地址。
