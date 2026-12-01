[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 300
)

$ErrorActionPreference = 'Stop'
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$output = Join-Path $Root 'output-evidence\day70'
$apk = Join-Path $output 'pawmate-day70-phase2-fixed-android-test-debug.apk'
$stdout = Join-Path $output 'day70-emulator.stdout.raw.txt'
$stderr = Join-Path $output 'day70-emulator.stderr.raw.txt'
$package = 'com.pawmate.pawmate_mobile'

foreach ($required in @($adb, $emulator, $apk)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 70 emulator prerequisite is missing: $required"
  }
}
$existing = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existing.Count -gt 0) {
  throw "Day 70 requires a fresh emulator: $($existing -join ', ')"
}

Remove-Item -LiteralPath $stdout, $stderr -Force -ErrorAction SilentlyContinue
$process = Start-Process `
  -FilePath $emulator `
  -ArgumentList @(
    '-avd', $AvdName,
    '-no-window',
    '-no-audio',
    '-no-boot-anim',
    '-no-snapshot-load',
    '-no-snapshot-save',
    '-read-only',
    '-gpu', 'swiftshader_indirect'
  ) `
  -RedirectStandardOutput $stdout `
  -RedirectStandardError $stderr `
  -WindowStyle Hidden `
  -PassThru

$deadline = (Get-Date).AddSeconds($TimeoutSeconds)
$serial = $null
$boot = ''
do {
  if ($process.HasExited) {
    throw 'Day 70 emulator exited during boot.'
  }
  Start-Sleep -Seconds 2
  $deviceLine = & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^(emulator-\d+)\s+device' } |
    Select-Object -First 1
  if ($deviceLine) {
    $serial = [regex]::Match($deviceLine, '^(emulator-\d+)').Groups[1].Value
    $boot = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).Trim()
  }
} while ($boot -ne '1' -and (Get-Date) -lt $deadline)

if (-not $serial -or $boot -ne '1') {
  throw "Day 70 emulator did not become ready within $TimeoutSeconds seconds."
}
& $adb -s $serial shell settings put global window_animation_scale 0
& $adb -s $serial shell settings put global transition_animation_scale 0
& $adb -s $serial shell settings put global animator_duration_scale 0

$install = & $adb -s $serial install -r -t $apk 2>&1
if ($LASTEXITCODE -ne 0 -or ($install -join '') -notmatch 'Success') {
  throw "Day 70 APK install failed: $($install -join ' ')"
}
& $adb -s $serial shell pm clear $package | Out-Null

[ordered]@{
  schemaVersion = 1
  day = 70
  status = 'PASS'
  emulatorProcessId = $process.Id
  serial = $serial
  avd = $AvdName
  api = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
  abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
  fingerprint = (& $adb -s $serial shell getprop ro.build.fingerprint).Trim()
  apk = 'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk'
  apkSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $apk).Hash.ToLowerInvariant()
  installResult = ($install -join ' ').Trim()
  packageCleared = $true
  startedAt = (Get-Date).ToUniversalTime().ToString('o')
} | ConvertTo-Json
