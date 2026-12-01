[CmdletBinding()]
param([string]$Serial = 'emulator-5554')

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root 'output-evidence\day73'
$sourceApk = Join-Path $root (
  'output-evidence\day72\pawmate-day72-st20-fixed-android-test-debug.apk'
)
$targetApk = Join-Path $output (
  'pawmate-day73-st20-fixed-android-test-debug.apk'
)
$sourceVerifier = Join-Path $root (
  'scripts\ci\day72\verify-day72-device.ps1'
)
$derivedVerifier = Join-Path $output (
  'day73-derived-adoption-device-verifier.ps1'
)
$fixtureScript = Join-Path $root (
  'scripts\ci\day73\manage-day73-adoption-pet-fixture.cjs'
)
$expectedSha = '6fa0c4857571bb5f06a451467bb8fbb325f89e2f537c1931fbfad22ce32e8795'
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'

function Get-BoundsCenter {
  param([Parameter(Mandatory = $true)][string]$Bounds)
  $match = [regex]::Match(
    $Bounds,
    '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'
  )
  if (!$match.Success) {
    throw "Invalid UIAutomator bounds: $Bounds"
  }
  return [pscustomobject]@{
    x = [int](([int]$match.Groups[1].Value + [int]$match.Groups[3].Value) / 2)
    y = [int](([int]$match.Groups[2].Value + [int]$match.Groups[4].Value) / 2)
  }
}

function Pull-Ui {
  param([Parameter(Mandatory = $true)][string]$Name)
  & $adb -s $Serial shell uiautomator dump "/sdcard/$Name" | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'UIAutomator dump failed.' }
  $local = Join-Path $output $Name
  & $adb -s $Serial pull "/sdcard/$Name" $local | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'UIAutomator pull failed.' }
  return [xml][System.IO.File]::ReadAllText(
    $local,
    [System.Text.Encoding]::UTF8
  )
}

if (
  (Get-FileHash -LiteralPath $sourceApk -Algorithm SHA256).
    Hash.ToLowerInvariant() -ne $expectedSha
) {
  throw 'Day 73 adoption black-box source APK drifted.'
}
Copy-Item -LiteralPath $sourceApk -Destination $targetApk -Force
$source = Get-Content -LiteralPath $sourceVerifier -Raw -Encoding UTF8
$derived = $source.
  Replace('Day 72', 'Day 73').
  Replace('day72', 'day73').
  Replace('D72', 'D73').
  Replace('day = 72', 'day = 73')
$derived = $derived.Replace(
  'Invoke-Adb shell screencap -p /sdcard/day73-st20-exact.png | Out-Null',
  @'
& $adb -s $Serial shell screencap -p /sdcard/day73-st20-exact.png | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Day 73 binary-safe remote screenshot capture failed.'
}
'@.Trim()
)
[System.IO.File]::WriteAllText(
  $derivedVerifier,
  $derived,
  [System.Text.UTF8Encoding]::new($false)
)
$precondition = Pull-Ui 'day73-adoption-precondition-before.xml'
$fields = @(
  $precondition.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.EditText' -and
      $_.clickable -eq 'true'
    } |
    Group-Object bounds |
    ForEach-Object { $_.Group[0] } |
    Sort-Object {
      [int]([regex]::Match($_.bounds, '^\[\d+,(\d+)\]').Groups[1].Value)
    }
)
$onboardingContinue = $precondition.SelectNodes('//node') |
  Where-Object {
    $_.class -eq 'android.widget.Button' -and
    $_.clickable -eq 'true'
  } |
  Sort-Object {
    [int]([regex]::Match($_.bounds, '^\[\d+,(\d+)\]').Groups[1].Value)
  } -Descending |
  Select-Object -First 1
if ($fields.Count -eq 3) {
  if ($null -eq $onboardingContinue) {
    throw 'Onboarding has three inputs but no continue action.'
  }
  $values = @('Lulu', 'Golden', '2')
  for ($index = 0; $index -lt $fields.Count; $index += 1) {
    $center = Get-BoundsCenter $fields[$index].bounds
    & $adb -s $Serial shell input tap $center.x $center.y | Out-Null
    & $adb -s $Serial shell input text $values[$index] | Out-Null
    & $adb -s $Serial shell input keyevent 4 | Out-Null
    Start-Sleep -Milliseconds 300
  }
  $ready = Pull-Ui 'day73-adoption-precondition-ready.xml'
  $continue = $ready.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.Button' -and
      $_.clickable -eq 'true'
    } |
    Sort-Object {
      [int]([regex]::Match($_.bounds, '^\[\d+,(\d+)\]').Groups[1].Value)
    } -Descending |
    Select-Object -First 1
  if (!$continue) {
    throw 'Onboarding continue action was not reachable.'
  }
  $continueCenter = Get-BoundsCenter $continue.bounds
  & $adb -s $Serial shell input tap $continueCenter.x $continueCenter.y |
    Out-Null
  Start-Sleep -Seconds 3
  Pull-Ui 'day73-adoption-precondition-after.xml' | Out-Null
} elseif ($fields.Count -notin @(0, 2)) {
  throw "Unexpected precondition field count: $($fields.Count)."
}
$sourceHash = (Get-FileHash -LiteralPath $sourceVerifier -Algorithm SHA256).
  Hash.ToLowerInvariant()
$derivedHash = (Get-FileHash -LiteralPath $derivedVerifier -Algorithm SHA256).
  Hash.ToLowerInvariant()
& node $fixtureScript seed | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw 'Day 73 adoption pet fixture seed failed.'
}
$exitCode = 1
try {
  & powershell `
    -NoProfile `
    -ExecutionPolicy Bypass `
    -File $derivedVerifier `
    -Root $root `
    -Serial $Serial
  $exitCode = $LASTEXITCODE
} finally {
  & node $fixtureScript cleanup | Out-Null
  $cleanupExitCode = $LASTEXITCODE
}
if ($cleanupExitCode -ne 0) {
  throw 'Day 73 adoption pet fixture cleanup failed.'
}
$provenance = [ordered]@{
  schemaVersion = 1
  day = 73
  status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
  attempt = if (
    Test-Path -LiteralPath (
      Join-Path $output (
        'first-adoption-attempt\day73-adoption-blackbox-provenance.json'
      )
    )
  ) { 'POST_HARNESS_REMEDIATION' } else { 'FIRST' }
  priorFailure = if (
    Test-Path -LiteralPath (
      Join-Path $output (
        'first-adoption-attempt\day73-adoption-blackbox-provenance.json'
      )
    )
  ) {
    'output-evidence/day73/first-adoption-attempt/day73-adoption-blackbox-provenance.json'
  } else { $null }
  priorHarnessAttempts = @(
    'output-evidence/day73/first-adoption-attempt'
    'output-evidence/day73/second-adoption-attempt'
    'output-evidence/day73/third-adoption-attempt'
    'output-evidence/day73/fourth-adoption-attempt'
    'output-evidence/day73/fifth-adoption-attempt'
    'output-evidence/day73/sixth-adoption-attempt'
    'output-evidence/day73/seventh-adoption-attempt'
    'output-evidence/day73/eighth-adoption-attempt'
    'output-evidence/day73/ninth-adoption-attempt'
  )
  source = [ordered]@{
    path = 'scripts/ci/day72/verify-day72-device.ps1'
    sha256 = $sourceHash
  }
  transformation = 'day72/Day 72/D72 -> day73/Day 73/D73'
  derived = [ordered]@{
    path = 'output-evidence/day73/day73-derived-adoption-device-verifier.ps1'
    sha256 = $derivedHash
  }
  exactApk = [ordered]@{
    source = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk'
    copy = 'output-evidence/day73/pawmate-day73-st20-fixed-android-test-debug.apk'
    sha256 = $expectedSha
  }
  fixture = [ordered]@{
    seed = 'output-evidence/day73/day73-adoption-pet-fixture.json'
    cleanup = 'output-evidence/day73/day73-adoption-pet-fixture-cleanup.json'
    cleanupExitCode = $cleanupExitCode
  }
  executedAt = (Get-Date).ToString('o')
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day73-adoption-blackbox-provenance.json'),
  "$($provenance | ConvertTo-Json -Depth 8)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$deviceResult = Get-Content -LiteralPath (
  Join-Path $output 'day73-device-verification.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
if ($deviceResult.day -ne 73) {
  throw "Day 73 device result metadata mismatch: day=$($deviceResult.day)."
}
if ($exitCode -ne 0) { exit $exitCode }
