[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root 'output-evidence\day75'
$entry = Get-Content `
  -LiteralPath (Join-Path $root 'docs\management\gates\D75-ENTRY-20260731.json') `
  -Raw -Encoding UTF8 | ConvertFrom-Json
$runtime = Get-Content `
  -LiteralPath (Join-Path $output 'day75-runtime.json') `
  -Raw -Encoding UTF8 | ConvertFrom-Json
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$serial = [string]$runtime.emulator.serial
$package = [string]$runtime.app.package
$component = "$package/.MainActivity"

$deviceLines = (& $adb devices) -join "`n"
if ($deviceLines -notmatch "(?m)^$([regex]::Escape($serial))\s+device") {
  throw "Day 75 emulator $serial is not available."
}

& $adb -s $serial logcat -c | Out-Null
$samples = @()
for ($index = 1; $index -le [int]$entry.thresholds.coldStartSamples; $index++) {
  & $adb -s $serial shell am force-stop $package | Out-Null
  $raw = @(& $adb -s $serial shell am start -S -W -n $component 2>&1)
  $exitCode = $LASTEXITCODE
  $rawText = $raw -join "`n"
  [System.IO.File]::WriteAllText(
    (Join-Path $output "day75-cold-start-$index.raw.txt"),
    "$rawText`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $status = if ($rawText -match 'Status:\s*(\S+)') { $Matches[1] } else { '' }
  $totalTime = if ($rawText -match 'TotalTime:\s*(\d+)') {
    [int]$Matches[1]
  } else {
    -1
  }
  $waitTime = if ($rawText -match 'WaitTime:\s*(\d+)') {
    [int]$Matches[1]
  } else {
    -1
  }
  $samples += [ordered]@{
    sample = $index
    status = if (
      $exitCode -eq 0 -and $status -eq 'ok' -and $totalTime -ge 0
    ) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    amStatus = $status
    totalTimeMs = $totalTime
    waitTimeMs = $waitTime
    rawLog = "output-evidence/day75/day75-cold-start-$index.raw.txt"
  }
  Start-Sleep -Milliseconds 750
}

$times = @($samples | ForEach-Object totalTimeMs | Sort-Object)
$middle = [math]::Floor($times.Count / 2)
$median = if ($times.Count % 2 -eq 1) {
  [int]$times[$middle]
} else {
  [int](($times[$middle - 1] + $times[$middle]) / 2)
}
$maximum = [int]($times | Measure-Object -Maximum).Maximum

$meminfoRaw = @(& $adb -s $serial shell dumpsys meminfo $package 2>&1)
$meminfoText = $meminfoRaw -join "`n"
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day75-dumpsys-meminfo.raw.txt'),
  "$meminfoText`n",
  [System.Text.UTF8Encoding]::new($false)
)
$totalPssKb = -1
if ($meminfoText -match 'TOTAL PSS:\s+(\d+)') {
  $totalPssKb = [int]$Matches[1]
} elseif ($meminfoText -match '(?m)^\s*TOTAL\s+(\d+)\s+') {
  $totalPssKb = [int]$Matches[1]
}

$logcatRaw = @(& $adb -s $serial logcat -d -v threadtime 2>&1)
$logcatText = $logcatRaw -join "`n"
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day75-logcat.raw.txt'),
  "$logcatText`n",
  [System.Text.UTF8Encoding]::new($false)
)
$fatalMatches = @(
  [regex]::Matches($logcatText, 'FATAL EXCEPTION|ANR in|am_anr', 'IgnoreCase')
)
$secretMatches = @(
  [regex]::Matches(
    $logcatText,
    '\bBearer\s+[A-Za-z0-9._-]{20,}|\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.',
    'IgnoreCase'
  )
)
$appPid = (& $adb -s $serial shell pidof $package).Trim()
$thresholds = $entry.thresholds
$checks = [ordered]@{
  sampleCount = $samples.Count -eq [int]$thresholds.coldStartSamples
  allStartsValid = @($samples | Where-Object status -ne 'PASS').Count -eq 0
  medianColdStart = $median -le [int]$thresholds.coldStartMedianMaxMs
  maximumColdStart = $maximum -le [int]$thresholds.coldStartSingleMaxMs
  totalPss = $totalPssKb -ge 0 -and $totalPssKb -le [int]$thresholds.totalPssMaxKb
  fatalAnr = $fatalMatches.Count -eq [int]$thresholds.fatalAnrSignatureCount
  secretPatterns = $secretMatches.Count -eq [int]$thresholds.evidenceSecretFindings
  appAlive = $appPid -match '^\d+$'
}
$status = if ($checks.Values -notcontains $false) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 75
  attempt = 'REMEDIATION_1'
  retries = 1
  closedHarnessIssue = 'D75-HARNESS-002'
  status = $status
  capturedAt = (Get-Date).ToString('o')
  device = [ordered]@{
    serial = $serial
    avd = $runtime.emulator.avd
    api = $runtime.emulator.api
    abi = $runtime.emulator.abi
  }
  thresholds = $thresholds
  coldStarts = [ordered]@{
    samples = $samples
    medianMs = $median
    maximumMs = $maximum
  }
  memory = [ordered]@{
    totalPssKb = $totalPssKb
    totalPssMiB = if ($totalPssKb -ge 0) {
      [math]::Round($totalPssKb / 1024, 2)
    } else { -1 }
    rawLog = 'output-evidence/day75/day75-dumpsys-meminfo.raw.txt'
  }
  runtimeSanity = [ordered]@{
    processId = if ($appPid -match '^\d+$') { [int]$appPid } else { $null }
    fatalAnrSignatureCount = $fatalMatches.Count
    credentialPatternCount = $secretMatches.Count
    logcat = 'output-evidence/day75/day75-logcat.raw.txt'
  }
  checks = $checks
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day75-device-metrics.json'),
  "$($result | ConvertTo-Json -Depth 12)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 12
if ($status -ne 'PASS') { exit 1 }
