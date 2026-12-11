@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 第一次运行会安装依赖（需要联网，约几分钟）…
python -m pip install --quiet playwright opencv-python numpy imageio-ffmpeg || goto err
python -m playwright install chromium || goto err
python tools\render.py %*
pause
exit /b
:err
echo 安装失败：请先安装 Python 3（勾选 Add to PATH）后重试。
pause
