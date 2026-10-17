param(
    [switch]$BuildApk,
    [switch]$LaunchEmulator
)

$ErrorActionPreference = "Stop"
$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

$ldDir = "X:\LDPlayer\LDPlayer9"
$ldConsole = Join-Path $ldDir "ldconsole.exe"
$leidianConfig = Join-Path $ldDir "vms\config\leidian0.config"

if (Test-Path $leidianConfig) {
    $rawConfig = Get-Content $leidianConfig -Raw
    if ($rawConfig -match '"basicSettings\.adbDebug"\s*:\s*0') {
        Write-Host "[LDPlayer] Enabling local ADB debugging in leidian0.config..."
        $updated = $rawConfig -replace '"basicSettings\.adbDebug"\s*:\s*0', '"basicSettings.adbDebug": 1'
        Set-Content -Path $leidianConfig -Value $updated -Encoding UTF8
    }
}

if ($LaunchEmulator -and (Test-Path $ldConsole)) {
    $running = & $ldConsole isrunning --index 0
    if ($running -ne "running") {
        Write-Host "[LDPlayer] Launching LDPlayer instance 0..."
        & $ldConsole launch --index 0
    }
}

# Connect ADB to LDPlayer (default ports 5555 / emulator-5554)
adb start-server | Out-Null
adb connect 127.0.0.1:5555 | Out-Null

$devices = adb devices | Select-String -Pattern "\b(device)\b"
if (-not $devices) {
    Write-Host "[LDPlayer] No active ADB device detected yet. Start LDPlayer 9 and re-run 'npm run live:ldplayer'."
    exit 0
}

Write-Host "[ADB] Forwarding device port tcp:5173 -> host 127.0.0.1:5173..."
adb reverse tcp:5173 tcp:5173

if ($BuildApk) {
    Write-Host "[Capacitor] Syncing Live Reload config (CAP_LIVE_RELOAD=true)..."
    $env:CAP_LIVE_RELOAD = "true"
    $env:CAP_DEV_SERVER_URL = "http://127.0.0.1:5173"
    $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
    $env:ANDROID_SDK_ROOT = "$env:LOCALAPPDATA\Android\Sdk"
    $env:JAVA_HOME = "C:\Program Files\Java\jdk-24"

    npx cap copy android
    & "$repoRoot\android\gradlew.bat" -p "$repoRoot\android" assembleDebug
    adb install -r "$repoRoot\android\app\build\outputs\apk\debug\app-debug.apk"

    # Immediately restore standalone config in workspace so dev URL is never left behind
    Remove-Item Env:CAP_LIVE_RELOAD -ErrorAction SilentlyContinue
    Remove-Item Env:CAP_DEV_SERVER_URL -ErrorAction SilentlyContinue
    npx cap copy android
}

Write-Host "[ADB] Launching Pocket Rates on LDPlayer..."
adb shell am start -n com.den2020.pocketrates/.MainActivity
Write-Host "[Ready] LDPlayer is connected to http://127.0.0.1:5173 via ADB reverse tunnel."
