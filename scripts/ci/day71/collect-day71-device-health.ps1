[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $repo 'output-evidence\day71'
$adb = (Get-Command adb -ErrorAction Stop).Source
$serial = 'emulator-5554'
$package = 'com.pawmate.pawmate_mobile'

function Write-JsonUtf8 {
  param([string] $Path, $Value)
  [System.IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 8)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
}

$devices = & $adb devices
$deviceConnected = ($devices -join "`n") -match "$serial\s+device"
$pidText = (& $adb -s $serial shell pidof $package 2>$null) -join ''
$logcat = (& $adb -s $serial logcat -d -v threadtime '*:E' 2>$null) -join "`n"
$fatalPatterns = @(
  'FATAL EXCEPTION',
  "ANR in $package",
  "Process: $package",
  "AndroidRuntime.*$package"
)
$fatalLines = @(
  $logcat -split "`r?`n" |
    Where-Object {
      $line = $_
      @($fatalPatterns | Where-Object { $line -match $_ }).Count -gt 0
    }
)
$fatalRawPath = Join-Path $output 'day71-device-fatal-anr-filtered.raw.txt'
[System.IO.File]::WriteAllText(
  $fatalRawPath,
  $(if ($fatalLines.Count -gt 0) {
    "$($fatalLines -join "`n")`n"
  } else {
    "NO_MATCHES`n"
  }),
  [System.Text.UTF8Encoding]::new($false)
)

$fontScale = ((& $adb -s $serial shell settings get system font_scale) -join '').Trim()
$accessibility = (
  (& $adb -s $serial shell settings get secure enabled_accessibility_services) -join ''
).Trim()
$touchExploration = (
  (& $adb -s $serial shell settings get secure touch_exploration_enabled) -join ''
).Trim()
$windowSize = ((& $adb -s $serial shell wm size) -join ' ').Trim()
$density = ((& $adb -s $serial shell wm density) -join ' ').Trim()
$permissions = (
  (& $adb -s $serial shell dumpsys package $package) -join "`n"
) -split "`r?`n" |
  Where-Object {
    $_ -match 'android.permission.(ACCESS_FINE_LOCATION|ACCESS_COARSE_LOCATION)'
  } |
  ForEach-Object { $_.Trim() }

$apkPath = Join-Path $repo (
  'output-evidence\day70\pawmate-day70-phase2-fixed-android-test-debug.apk'
)
$apkHash = (
  Get-FileHash -LiteralPath $apkPath -Algorithm SHA256
).Hash.ToLowerInvariant()
$expectedHash =
  '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e'
$checks = [ordered]@{
  deviceConnected = $deviceConnected
  appProcessAlive = -not [string]::IsNullOrWhiteSpace($pidText)
  exactApkHash = $apkHash -eq $expectedHash
  fatalOrAnrCountZero = $fatalLines.Count -eq 0
  fontScaleRestored = $fontScale -eq '1.0'
  talkBackDisabled = (
    [string]::IsNullOrWhiteSpace($accessibility) -or
    $accessibility -eq 'null'
  )
  touchExplorationDisabled = $touchExploration -ne '1'
  physicalWindowRestored = $windowSize -match 'Physical size: 1080x2400'
}
$status = if (@($checks.Values | Where-Object { -not $_ }).Count -eq 0) {
  'PASS'
} else {
  'FAIL'
}
$result = [ordered]@{
  schemaVersion = 1
  day = 71
  status = $status
  serial = $serial
  package = $package
  processId = $pidText
  apk = [ordered]@{
    path = 'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk'
    bytes = (Get-Item -LiteralPath $apkPath).Length
    sha256 = $apkHash
    expectedSha256 = $expectedHash
  }
  settings = [ordered]@{
    fontScale = $fontScale
    enabledAccessibilityServices = $accessibility
    touchExplorationEnabled = $touchExploration
    windowSize = $windowSize
    density = $density
    locationPermissions = @($permissions)
  }
  fatalAnr = [ordered]@{
    matches = $fatalLines.Count
    rawLog = 'output-evidence/day71/day71-device-fatal-anr-filtered.raw.txt'
  }
  checks = $checks
  capturedAt = (Get-Date).ToString('o')
}
Write-JsonUtf8 `
  -Path (Join-Path $output 'day71-device-health.json') `
  -Value $result
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') {
  exit 1
}
