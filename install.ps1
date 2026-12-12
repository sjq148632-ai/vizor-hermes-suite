#Requires -Version 5.1
<#
.SYNOPSIS
  VIZOR Hermes Suite — Windows 一键安装脚本 (v1.1.1)
  百分百还原作者同款 Hermes Desktop 1.0.2+ 界面：
    1) skins/vizor-neural.yaml           (核心皮肤定义：--vizor-skin: 1 与全套底层视觉样式)
    2) desktop-plugins/vizor-neural      (主主题插件：默认 Obsidian 暗室阳极黑 + 3D 莫比乌斯核心 + 灵动岛 + 工具链 + 语音自动朗读桥接)
    3) desktop-plugins/vizor-boot-screen (开机简报启动动画)
    4) backend-plugins/jingzhao-voice    (全双工语音后端插件：SenseVoice STT + MiniMax 2.8 Turbo TTS)
    5) 自动写入 config.yaml & ui-preferences.json（锁定作者同款 Classic 经典布局 + vizor-neural 皮肤）
    6) fonts/                            (Bourgeois + HarmonyOS Sans SC 配套字体)
#>
[CmdletBinding()]
param(
  [switch]$SkipBoot,
  [switch]$SkipVoice,
  [switch]$SkipFonts,
  [switch]$SkipActivate,
  [switch]$KeepPortalShell,
  [string]$HermesHome = ""
)

$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

function Write-Utf8NoBom {
  param([string]$Path, [string]$Text)
  [System.IO.File]::WriteAllText($Path, $Text, $Utf8NoBom)
}

# Collect all target Hermes homes so Windows users with either %LOCALAPPDATA%\hermes or %USERPROFILE%\.hermes never miss
$TargetHomes = New-Object System.Collections.Generic.List[string]
if ($HermesHome) {
  $TargetHomes.Add($HermesHome)
} elseif ($env:HERMES_HOME) {
  $TargetHomes.Add($env:HERMES_HOME)
} else {
  $localHome = "$env:LOCALAPPDATA\hermes"
  $dotHome   = "$env:USERPROFILE\.hermes"
  if (Test-Path $localHome) { $TargetHomes.Add($localHome) }
  if ((Test-Path $dotHome) -and ($dotHome -ne $localHome)) { $TargetHomes.Add($dotHome) }
  if ($TargetHomes.Count -eq 0) { $TargetHomes.Add($localHome) }
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor DarkRed
Write-Host "  VIZOR HERMES SUITE · INSTALLER (v1.1.1)" -ForegroundColor White
Write-Host "============================================================" -ForegroundColor DarkRed

$hermesRunning = Get-Process -Name "Hermes*" -ErrorAction SilentlyContinue
if ($hermesRunning) {
  Write-Host "[TIP] 检测到 Hermes Desktop 正在运行，安装完请务必彻底退出（含托盘图标）再重开！" -ForegroundColor Yellow
}

foreach ($HomeDir in $TargetHomes) {
  Write-Host ""
  Write-Host "Target Hermes Home : $HomeDir" -ForegroundColor Cyan

  $SkinsDir          = Join-Path $HomeDir "skins"
  $DesktopPluginsDir = Join-Path $HomeDir "desktop-plugins"
  $BackendPluginsDir = Join-Path $HomeDir "plugins"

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

  # 5. Activate vizor-neural skin & author's exact Hermes 1.0.2 layout in config.yaml + ui-preferences.json
  if (-not $SkipActivate) {
    # 5a. config.yaml -> display.skin: vizor-neural
    $ConfigPath = Join-Path $HomeDir "config.yaml"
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

    # 5b. ui-preferences.json (follows Hermes electron/ui-preferences.ts on-disk contract)
    $UiPrefPath = Join-Path $HomeDir "ui-preferences.json"
    try {
      $guidanceJson = '{"firstTimeSplash":"not_applicable","renameSplash":"seen"}'
      if (Test-Path $UiPrefPath) {
        $UiBakPath = "$UiPrefPath.bak-before-vizor-neural"
        if (-not (Test-Path $UiBakPath)) { Copy-Item $UiPrefPath $UiBakPath -Force }
        $prefObj = ([System.IO.File]::ReadAllText($UiPrefPath, $Utf8NoBom)) | ConvertFrom-Json
        if (-not ($prefObj.PSObject.Properties.Name -contains "version")) {
          $prefObj | Add-Member -MemberType NoteProperty -Name "version" -Value 1 -Force
        }
        if (-not ($prefObj.PSObject.Properties.Name -contains "generation") -or -not $prefObj.generation) {
          $prefObj | Add-Member -MemberType NoteProperty -Name "generation" -Value "vizor-suite-v1" -Force
        }
        if (-not $prefObj.values) {
          $prefObj | Add-Member -MemberType NoteProperty -Name "values" -Value ([PSCustomObject]@{}) -Force
        }
        $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes-desktop-theme-v2" -Value "vizor-neural" -Force
        $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes-desktop-mode-v1" -Value "light" -Force
        if (-not $KeepPortalShell) {
          $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes.desktop.agentShell.v1" -Value "false" -Force
        }
        $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes.desktop.hideThreadTimeline" -Value "true" -Force
        if (-not ($prefObj.values.PSObject.Properties.Name -contains "hermes.desktop.guidance.v1")) {
          $prefObj.values | Add-Member -MemberType NoteProperty -Name "hermes.desktop.guidance.v1" -Value $guidanceJson -Force
        }
        $curRev = if ($prefObj.PSObject.Properties.Name -contains "revision" -and $prefObj.revision) { [int]$prefObj.revision } else { 1 }
        $prefObj | Add-Member -MemberType NoteProperty -Name "revision" -Value ($curRev + 5) -Force
        Write-Utf8NoBom -Path $UiPrefPath -Text ($prefObj | ConvertTo-Json -Depth 10)
      } else {
        $vals = [ordered]@{
          "hermes-desktop-theme-v2"          = "vizor-neural"
          "hermes-desktop-mode-v1"           = "light"
          "hermes.desktop.hideThreadTimeline" = "true"
          "hermes.desktop.guidance.v1"       = $guidanceJson
        }
        if (-not $KeepPortalShell) {
          $vals["hermes.desktop.agentShell.v1"] = "false"
        }
        $fresh = [ordered]@{
          version    = 1
          generation = "vizor-suite-v1"
          revision   = 1
          values     = $vals
        }
        Write-Utf8NoBom -Path $UiPrefPath -Text ($fresh | ConvertTo-Json -Depth 10)
      }
      Write-Host "[OK] Activated vizor-neural skin & Classic cockpit layout in ui-preferences.json" -ForegroundColor Green
    } catch {
      Write-Host "[WARN] Could not auto-update ui-preferences.json ($($_.Exception.Message))." -ForegroundColor Yellow
    }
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
Write-Host "============================================================" -ForegroundColor DarkGreen
Write-Host "  安装并激活完成！" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor DarkGreen
Write-Host "下一步：" -ForegroundColor Yellow
Write-Host "  1. 请【完全退出并重新打开】Hermes Desktop（右下角托盘图标右键退出后重开）。"
Write-Host "  2. 打开后即默认进入 Obsidian 暗室黑红 3D 莫比乌斯界面；"
Write-Host "     点顶栏圆圈图标或按 Ctrl+Alt+G 可随时在 暗黑(Obsidian) / 亮白(Paper) / 柔雾(Dim) 间切换。"
Write-Host "  3. 如需启用全双工语音，请参考 config\hermes-voice.example.yaml 与 docs\VOICE_ARCHITECTURE.md。"
Write-Host ""
