[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root 'output-evidence\day76'
$entry = Get-Content `
  -LiteralPath (Join-Path $root 'docs\management\gates\D76-ENTRY-20260731.json') `
  -Raw -Encoding UTF8 | ConvertFrom-Json
$runtime = Get-Content `
  -LiteralPath (Join-Path $output 'day76-runtime.json') `
  -Raw -Encoding UTF8 | ConvertFrom-Json
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$serial = [string]$runtime.emulator.serial
$package = [string]$runtime.app.package
$component = "$package/.MainActivity"
$deviceLines = (& $adb devices) -join "`n"
if ($deviceLines -notmatch "(?m)^$([regex]::Escape($serial))\s+device") {
  throw "Day 76 emulator $serial is not available."
}

& $adb -s $serial logcat -c | Out-Null
$launch = @(& $adb -s $serial shell am start -S -W -n $component 2>&1)
$launchExitCode = $LASTEXITCODE
$launchText = $launch -join "`n"
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day76-android-smoke-cold-start.raw.txt'),
  "$launchText`n",
  [System.Text.UTF8Encoding]::new($false)
)
$amStatus = if ($launchText -match 'Status:\s*(\S+)') { $Matches[1] } else { '' }
$totalTimeMs = if ($launchText -match 'TotalTime:\s*(\d+)') {
  [int]$Matches[1]
} else { -1 }
$appPid = (& $adb -s $serial shell pidof $package).Trim()
$meminfo = @(& $adb -s $serial shell dumpsys meminfo $package 2>&1) -join "`n"
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day76-android-smoke-meminfo.raw.txt'),
  "$meminfo`n",
  [System.Text.UTF8Encoding]::new($false)
)
$totalPssKb = -1
if ($meminfo -match 'TOTAL PSS:\s+(\d+)') {
  $totalPssKb = [int]$Matches[1]
} elseif ($meminfo -match '(?m)^\s*TOTAL\s+(\d+)\s+') {
  $totalPssKb = [int]$Matches[1]
}
$logcat = @(& $adb -s $serial logcat -d -v threadtime 2>&1) -join "`n"
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day76-android-smoke-logcat.raw.txt'),
  "$logcat`n",
  [System.Text.UTF8Encoding]::new($false)
)
$fatalCount = @(
  [regex]::Matches($logcat, 'FATAL EXCEPTION|ANR in|am_anr', 'IgnoreCase')
).Count
$credentialCount = @(
  [regex]::Matches(
    $logcat,
    '\bBearer\s+[A-Za-z0-9._-]{20,}|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.',
    'IgnoreCase'
  )
).Count
$checks = [ordered]@{
  launch = $launchExitCode -eq 0 -and $amStatus -eq 'ok'
  processAlive = $appPid -match '^\d+$'
  coldStart = $totalTimeMs -ge 0 -and $totalTimeMs -le [int]$entry.inheritedThresholds.coldStartSingleMaxMs
  memory = $totalPssKb -ge 0 -and $totalPssKb -le [int]$entry.inheritedThresholds.totalPssMaxKb
  fatalAnr = $fatalCount -eq 0
  credentialPatterns = $credentialCount -eq 0
}
$status = if ($checks.Values -notcontains $false) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 76
  status = $status
  capturedAt = (Get-Date).ToString('o')
  exactBuild = $runtime.exactBuild
  device = [ordered]@{
    serial = $serial
    avd = $runtime.emulator.avd
    api = $runtime.emulator.api
    abi = $runtime.emulator.abi
  }
  coldStart = [ordered]@{ totalTimeMs = $totalTimeMs; amStatus = $amStatus }
  memory = [ordered]@{
    totalPssKb = $totalPssKb
    totalPssMiB = if ($totalPssKb -ge 0) { [math]::Round($totalPssKb / 1024, 2) } else { -1 }
  }
  runtimeSanity = [ordered]@{
    processId = if ($appPid -match '^\d+$') { [int]$appPid } else { $null }
    fatalAnrSignatureCount = $fatalCount
    credentialPatternCount = $credentialCount
  }
  checks = $checks
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day76-android-smoke.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
