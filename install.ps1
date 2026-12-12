#Requires -Version 5.1
<#
.SYNOPSIS
  VIZOR Hermes Suite — Windows 一键安装脚本
  安装并自动激活：
    1) skins/vizor-neural.yaml           (核心皮肤定义：--vizor-skin: 1 与全套底层视觉样式)
    2) desktop-plugins/vizor-neural      (主主题插件：3D 莫比乌斯核心 + 灵动岛 + 工具链 + 语音自动朗读桥接)
    3) desktop-plugins/vizor-boot-screen (开机简报启动动画)
    4) backend-plugins/jingzhao-voice    (全双工语音后端插件：SenseVoice STT + MiniMax 2.8 Turbo TTS)
    5) fonts/                            (Bourgeois + HarmonyOS Sans SC 配套字体)
#>
[CmdletBinding()]
param(
  [switch]$SkipBoot,
  [switch]$SkipVoice,
  [switch]$SkipFonts,
  [switch]$SkipActivate,
  [string]$HermesHome = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Utf8NoBom {
  param([string]$Path, [string]$Text)
  [System.IO.File]::WriteAllText($Path, $Text, $Utf8NoBom)
}

if (-not $HermesHome) {
  if ($env:HERMES_HOME) {
    $HermesHome = $env:HERMES_HOME
  } elseif (Test-Path "$env:LOCALAPPDATA\hermes\config.yaml") {
    $HermesHome = "$env:LOCALAPPDATA\hermes"
  } elseif (Test-Path "$env:USERPROFILE\.hermes\config.yaml") {
    $HermesHome = "$env:USERPROFILE\.hermes"
  } elseif (Test-Path "$env:LOCALAPPDATA\hermes") {
    $HermesHome = "$env:LOCALAPPDATA\hermes"
  } else {
    $HermesHome = "$env:USERPROFILE\.hermes"
  }
}

$SkinsDir          = Join-Path $HermesHome "skins"
$DesktopPluginsDir = Join-Path $HermesHome "desktop-plugins"
$BackendPluginsDir = Join-Path $HermesHome "plugins"

Write-Host ""
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "  VIZOR HERMES SUITE · INSTALLER (v1.1.0 · Hermes 1.0.2+ Portal & Classic)" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "Target Hermes Home : $HermesHome" -ForegroundColor Cyan

# 1. Install vizor-neural skin YAML (REQUIRED: sets --vizor-skin: 1 & base theme CSS)
New-Item -ItemType Directory -Path $SkinsDir -Force | Out-Null
Copy-Item (Join-Path $RepoRoot "skins\vizor-neural.yaml") (Join-Path $SkinsDir "vizor-neural.yaml") -Force
Write-Host "[OK] Installed skin: skins\vizor-neural.yaml" -ForegroundColor Green

# 2. Install vizor-neural desktop companion plugin
$NeuralDst = Join-Path $DesktopPluginsDir "vizor-neural"
New-Item -ItemType Directory -Path $NeuralDst -Force | Out-Null
Copy-Item (Join-Path $RepoRoot "desktop-plugins\vizor-neural\plugin.js") (Join-Path $NeuralDst "plugin.js") -Force
Write-Host "[OK] Installed desktop plugin: vizor-neural" -ForegroundColor Green

# 3. Install vizor-boot-screen
if (-not $SkipBoot) {
  $BootDst = Join-Path $DesktopPluginsDir "vizor-boot-screen"
  New-Item -ItemType Directory -Path $BootDst -Force | Out-Null
  Copy-Item (Join-Path $RepoRoot "desktop-plugins\vizor-boot-screen\plugin.js") (Join-Path $BootDst "plugin.js") -Force
  Write-Host "[OK] Installed desktop plugin: vizor-boot-screen" -ForegroundColor Green
}

# 4. Install jingzhao-voice backend plugin
if (-not $SkipVoice) {
  $VoiceDst = Join-Path $BackendPluginsDir "jingzhao-voice"
  New-Item -ItemType Directory -Path $VoiceDst -Force | Out-Null
  foreach ($f in @("plugin.yaml", "__init__.py", "sensevoice_worker.py", "hotwords.json", "requirements.txt")) {
    Copy-Item (Join-Path $RepoRoot "backend-plugins\jingzhao-voice\$f") (Join-Path $VoiceDst $f) -Force
  }
  Write-Host "[OK] Installed backend plugin: jingzhao-voice" -ForegroundColor Green
}

# 5. Activate vizor-neural skin in config.yaml (display.skin) and ui-preferences.json
if (-not $SkipActivate) {
  # 5a. config.yaml -> display.skin: vizor-neural
  $ConfigPath = Join-Path $HermesHome "config.yaml"
  if (Test-Path $ConfigPath) {
    $BakPath = "$ConfigPath.bak-before-vizor-neural"
    if (-not (Test-Path $BakPath)) { Copy-Item $ConfigPath $BakPath -Force }
    $raw = [System.IO.File]::ReadAllText($ConfigPath, $Utf8NoBom)
    $nl = if ($raw.Contains("`r`n")) { "`r`n" } else { "`n" }
    $lines = $raw -split "\r?\n"
    $out = New-Object System.Collections.Generic.List[string]
    $inDisplay = $false
    $foundDisplay = $false
    $setSkin = $false
    for ($i = 0; $i -lt $lines.Length; $i++) {
      $line = $lines[$i]
      if ($line -match '^display\s*:\s*(#.*)?$') {
        $inDisplay = $true
        $foundDisplay = $true
        $out.Add($line)
        continue
      }
      if ($inDisplay -and $line -match '^\S' -and $line -notmatch '^#') {
        if (-not $setSkin) {
          $out.Add("  skin: vizor-neural")
          $setSkin = $true
        }
        $inDisplay = $false
      }
      if ($inDisplay -and $line -match '^(\s+)skin\s*:') {
        $out.Add("$($Matches[1])skin: vizor-neural")
        $setSkin = $true
        continue
      }
      $out.Add($line)
    }
    if ($inDisplay -and -not $setSkin) {
      $out.Add("  skin: vizor-neural")
      $setSkin = $true
    }
    if (-not $foundDisplay) {
      $out.Add("")
      $out.Add("display:")
      $out.Add("  skin: vizor-neural")
    }
    Write-Utf8NoBom -Path $ConfigPath -Text ($out -join $nl)
    Write-Host "[OK] Activated display.skin: vizor-neural in config.yaml" -ForegroundColor Green
  } else {
    Write-Utf8NoBom -Path $ConfigPath -Text "display:`n  skin: vizor-neural`n"
    Write-Host "[OK] Created config.yaml with display.skin: vizor-neural" -ForegroundColor Green
  }

  # 5b. ui-preferences.json -> values["hermes-desktop-theme-v2"] = "vizor-neural"
  $UiPrefPath = Join-Path $HermesHome "ui-preferences.json"
  try {
    if (Test-Path $UiPrefPath) {
      $UiBakPath = "$UiPrefPath.bak-before-vizor-neural"
      if (-not (Test-Path $UiBakPath)) { Copy-Item $UiPrefPath $UiBakPath -Force }
      $prefObj = ([System.IO.File]::ReadAllText($UiPrefPath, $Utf8NoBom)) | ConvertFrom-Json
      if (-not $prefObj.values) {
        $prefObj | Add-Member -MemberType NoteProperty -Name "values" -Value ([PSCustomObject]@{}) -Force
      }
      $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes-desktop-theme-v2" -Value "vizor-neural" -Force
      if (-not ($prefObj.values.PSObject.Properties.Name -contains "hermes-desktop-mode-v1")) {
        $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes-desktop-mode-v1" -Value "light" -Force
      }
      if ($prefObj.PSObject.Properties.Name -contains "revision") {
        $prefObj.revision = [int]$prefObj.revision + 1
      }
      Write-Utf8NoBom -Path $UiPrefPath -Text ($prefObj | ConvertTo-Json -Depth 10)
    } else {
      $fresh = [ordered]@{
        version = 1
        revision = 1
        values = [ordered]@{
          "hermes-desktop-theme-v2" = "vizor-neural"
          "hermes-desktop-mode-v1"  = "light"
        }
      }
      Write-Utf8NoBom -Path $UiPrefPath -Text ($fresh | ConvertTo-Json -Depth 10)
    }
    Write-Host "[OK] Activated hermes-desktop-theme-v2: vizor-neural in ui-preferences.json" -ForegroundColor Green
  } catch {
    Write-Host "[WARN] Could not auto-update ui-preferences.json ($($_.Exception.Message)). Please select 'vizor-neural' in Hermes Settings -> Appearance." -ForegroundColor Yellow
  }
}

# 6. Install bundled fonts: Bourgeois + HarmonyOS Sans SC (per-user, no admin required)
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
Write-Host "安装并激活完成！下一步：" -ForegroundColor Yellow
Write-Host "  1. 请【完全退出并重新打开】Hermes Desktop（右下角托盘图标右键退出后重开），"
Write-Host "     确保 skins\vizor-neural.yaml 皮肤与 vizor-neural 桌面插件同时生效。"
Write-Host "  2. 如果重开后未自动切换，请在 Hermes 设置 -> 外观（Appearance）中手动选择主题 'vizor-neural'。"
Write-Host "  3. 如需启用全双工语音，请参考 config\hermes-voice.example.yaml 与 docs\VOICE_ARCHITECTURE.md。"
Write-Host ""
