#Requires -Version 5.1
<#
.SYNOPSIS
  为 jingzhao-voice 配置独立的 SenseVoice int8 CPU 识别环境（~/.vizor-voice）
  - 创建隔离 Python venv 并安装 sherpa-onnx / av / numpy / pypinyin
  - 下载 sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17 int8 ONNX 模型
#>
[CmdletBinding()]
param(
  [string]$VoiceRoot = "$env:USERPROFILE\.vizor-voice",
  [string]$PythonExe = "python"
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$ReqFile = Join-Path $RepoRoot "backend-plugins\jingzhao-voice\requirements.txt"
$VenvDir = Join-Path $VoiceRoot "venv"
$ModelDir = Join-Path $VoiceRoot "models\sensevoice\sensevoice-onnx"

New-Item -ItemType Directory -Path $ModelDir -Force | Out-Null

Write-Host "[1/3] Creating Python venv at $VenvDir ..." -ForegroundColor Cyan
if (-not (Test-Path "$VenvDir\Scripts\python.exe")) {
  & $PythonExe -m venv $VenvDir
}

Write-Host "[2/3] Installing SenseVoice worker dependencies ..." -ForegroundColor Cyan
& "$VenvDir\Scripts\python.exe" -m pip install --upgrade pip
& "$VenvDir\Scripts\pip.exe" install -r $ReqFile

Write-Host "[3/3] Checking SenseVoice int8 ONNX model ..." -ForegroundColor Cyan
$ModelPath = Join-Path $ModelDir "model.int8.onnx"
$TokensPath = Join-Path $ModelDir "tokens.txt"

if ((Test-Path $ModelPath) -and (Test-Path $TokensPath)) {
  Write-Host "[OK] Model already exists at $ModelDir" -ForegroundColor Green
} else {
  $ArchiveUrl = "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17.tar.bz2"
  $ArchiveFile = Join-Path $VoiceRoot "sensevoice.tar.bz2"
  Write-Host "Downloading SenseVoice int8 model (~160 MB) from GitHub Releases..." -ForegroundColor Yellow
  Write-Host "URL: $ArchiveUrl"
  Invoke-WebRequest -Uri $ArchiveUrl -OutFile $ArchiveFile
  tar -xjf $ArchiveFile -C $VoiceRoot
  $Extracted = Join-Path $VoiceRoot "sherpa-onnx-sense-voice-zh-en-ja-ko-yue-2024-07-17"
  Copy-Item (Join-Path $Extracted "model.int8.onnx") $ModelPath -Force
  Copy-Item (Join-Path $Extracted "tokens.txt") $TokensPath -Force
  Remove-Item $ArchiveFile -Force -ErrorAction SilentlyContinue
  Remove-Item $Extracted -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host "[OK] SenseVoice int8 model installed to $ModelDir" -ForegroundColor Green
}

Write-Host ""
Write-Host "全部就绪！如使用了自定义路径，请设置环境变量 VIZOR_VOICE_ROOT=$VoiceRoot" -ForegroundColor Green
