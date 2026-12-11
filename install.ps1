#Requires -Version 5.1
<#
.SYNOPSIS
  VIZOR Hermes Suite — Windows 一键安装脚本
  安装：
    1) desktop-plugins/vizor-neural      (主主题：3D 莫比乌斯核心 + 灵动岛 + 工具链 + 语音自动朗读桥接)
    2) desktop-plugins/vizor-boot-screen (开机简报启动动画)
    3) backend-plugins/jingzhao-voice    (全双工语音后端插件：SenseVoice STT + MiniMax 2.8 Turbo TTS)
#>
[CmdletBinding()]
param(
  [switch]$SkipBoot,
  [switch]$SkipVoice,
  [switch]$SkipFonts,
  [string]$HermesHome = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not $HermesHome) {
  if ($env:HERMES_HOME) {
    $HermesHome = $env:HERMES_HOME
  } elseif (Test-Path "$env:LOCALAPPDATA\hermes") {
    $HermesHome = "$env:LOCALAPPDATA\hermes"
  } else {
    $HermesHome = "$env:USERPROFILE\.hermes"
  }
}

$DesktopPluginsDir = Join-Path $HermesHome "desktop-plugins"
$BackendPluginsDir = Join-Path $HermesHome "plugins"

Write-Host ""
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "  VIZOR HERMES SUITE · INSTALLER" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "Target Hermes Home : $HermesHome" -ForegroundColor Cyan

# 1. Install vizor-neural theme
$NeuralDst = Join-Path $DesktopPluginsDir "vizor-neural"
New-Item -ItemType Directory -Path $NeuralDst -Force | Out-Null
Copy-Item (Join-Path $RepoRoot "desktop-plugins\vizor-neural\plugin.js") (Join-Path $NeuralDst "plugin.js") -Force
Write-Host "[OK] Installed desktop plugin: vizor-neural" -ForegroundColor Green

# 2. Install vizor-boot-screen
if (-not $SkipBoot) {
  $BootDst = Join-Path $DesktopPluginsDir "vizor-boot-screen"
  New-Item -ItemType Directory -Path $BootDst -Force | Out-Null
  Copy-Item (Join-Path $RepoRoot "desktop-plugins\vizor-boot-screen\plugin.js") (Join-Path $BootDst "plugin.js") -Force
  Write-Host "[OK] Installed desktop plugin: vizor-boot-screen" -ForegroundColor Green
}

# 3. Install jingzhao-voice backend plugin
if (-not $SkipVoice) {
  $VoiceDst = Join-Path $BackendPluginsDir "jingzhao-voice"
  New-Item -ItemType Directory -Path $VoiceDst -Force | Out-Null
  foreach ($f in @("plugin.yaml", "__init__.py", "sensevoice_worker.py", "hotwords.json", "requirements.txt")) {
    Copy-Item (Join-Path $RepoRoot "backend-plugins\jingzhao-voice\$f") (Join-Path $VoiceDst $f) -Force
  }
  Write-Host "[OK] Installed backend plugin: jingzhao-voice" -ForegroundColor Green
}

# 4. Install bundled fonts: Bourgeois + HarmonyOS Sans SC (per-user, no admin required)
if (-not $SkipFonts) {
  $UserFontsDir = "$env:LOCALAPPDATA\Microsoft\Windows\Fonts"
  New-Item -ItemType Directory -Path $UserFontsDir -Force | Out-Null
  $RegPath = "HKCU:\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Fonts"
  if (-not (Test-Path $RegPath)) { New-Item -Path $RegPath -Force | Out-Null }

  $installed = 0
  $FontDirs = @(
    (Join-Path $RepoRoot "fonts\Bourgeois"),
    (Join-Path $RepoRoot "fonts\HarmonyOS-Sans-SC")
  )
  foreach ($fDir in $FontDirs) {
    if (-not (Test-Path $fDir)) { continue }
    Get-ChildItem $fDir -Filter "*.ttf" -File | ForEach-Object {
      $dst = Join-Path $UserFontsDir $_.Name
      if (-not (Test-Path $dst)) { Copy-Item $_.FullName $dst -Force }
      $regName = ($_.BaseName -replace "_", " ") + " (TrueType)"
      Set-ItemProperty -Path $RegPath -Name $regName -Value $dst -Force
      $installed++
    }
  }
  if ($installed -gt 0) {
    Write-Host "[OK] Installed $installed bundled font files (Bourgeois + HarmonyOS Sans SC, per-user)" -ForegroundColor Green
  }
}

Write-Host ""
Write-Host "安装完成！下一步：" -ForegroundColor Yellow
Write-Host "  1. 在 Hermes Desktop 中按 Ctrl+K -> 输入 Reload desktop plugins 立即生效。"
Write-Host "  2. 如需启用全双工语音，请参考 config/hermes-voice.example.yaml 与 config/.env.example，"
Write-Host "     并运行 scripts\setup-sensevoice.ps1 配置本地 SenseVoice int8 模型。"
Write-Host ""
