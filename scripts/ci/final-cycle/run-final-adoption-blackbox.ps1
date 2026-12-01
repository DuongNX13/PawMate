[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateRange(74, 78)][int]$Day,
  [string]$Serial = 'emulator-5554',
  [string]$SourceApkRelativePath = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk',
  [string]$ExpectedApkSha256 = '6fa0c4857571bb5f06a451467bb8fbb325f89e2f537c1931fbfad22ce32e8795'
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$output = Join-Path $root "output-evidence\day$Day"
$sourceApk = Join-Path $root $SourceApkRelativePath
$targetApk = Join-Path $output (
  "pawmate-day$Day-st20-fixed-android-test-debug.apk"
)
$sourceVerifier = Join-Path $root (
  'scripts\ci\day72\verify-day72-device.ps1'
)
$derivedVerifier = Join-Path $output (
  "day$Day-derived-adoption-device-verifier.ps1"
)
$fixtureScript = Join-Path $PSScriptRoot (
  'manage-final-adoption-pet-fixture.cjs'
)
$expectedSha = $ExpectedApkSha256.ToLowerInvariant()
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'

function Get-BoundsCenter {
  param([Parameter(Mandatory = $true)][string]$Bounds)
  $match = [regex]::Match(
    $Bounds,
    '^\[(\d+),(\d+)\]\[(\d+),(\d+)\]$'
  )
  if (!$match.Success) { throw "Invalid bounds: $Bounds" }
  return [pscustomobject]@{
    x = [int](([int]$match.Groups[1].Value + [int]$match.Groups[3].Value) / 2)
    y = [int](([int]$match.Groups[2].Value + [int]$match.Groups[4].Value) / 2)
  }
}
function Pull-Ui([string]$Name) {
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
  throw "Day $Day adoption black-box source APK drifted."
}
Copy-Item -LiteralPath $sourceApk -Destination $targetApk -Force
$source = Get-Content -LiteralPath $sourceVerifier -Raw -Encoding UTF8
$derived = $source.
  Replace('Day 72', "Day $Day").
  Replace('day72', "day$Day").
  Replace('D72', "D$Day").
  Replace('day = 72', "day = $Day")
$derived = $derived.Replace(
  "Invoke-Adb shell screencap -p /sdcard/day$Day-st20-exact.png | Out-Null",
  @"
& `$adb -s `$Serial shell screencap -p /sdcard/day$Day-st20-exact.png | Out-Null
if (`$LASTEXITCODE -ne 0) {
  throw 'Binary-safe remote screenshot capture failed.'
}
"@.Trim()
)
[System.IO.File]::WriteAllText(
  $derivedVerifier,
  $derived,
  [System.Text.UTF8Encoding]::new($false)
)

$precondition = Pull-Ui "day$Day-adoption-precondition-before.xml"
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
if ($fields.Count -eq 3) {
  $button = $precondition.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.Button' -and
      $_.clickable -eq 'true'
    } |
    Sort-Object {
      [int]([regex]::Match($_.bounds, '^\[\d+,(\d+)\]').Groups[1].Value)
    } -Descending |
    Select-Object -First 1
  if ($null -eq $button) { throw 'Onboarding continue action is missing.' }
  $values = @('Lulu', 'Golden', '2')
  for ($index = 0; $index -lt 3; $index += 1) {
    $center = Get-BoundsCenter $fields[$index].bounds
    & $adb -s $Serial shell input tap $center.x $center.y | Out-Null
    & $adb -s $Serial shell input text $values[$index] | Out-Null
    & $adb -s $Serial shell input keyevent 4 | Out-Null
  }
  $ready = Pull-Ui "day$Day-adoption-precondition-ready.xml"
  $button = $ready.SelectNodes('//node') |
    Where-Object {
      $_.class -eq 'android.widget.Button' -and
      $_.clickable -eq 'true'
    } |
    Sort-Object {
      [int]([regex]::Match($_.bounds, '^\[\d+,(\d+)\]').Groups[1].Value)
    } -Descending |
    Select-Object -First 1
  $center = Get-BoundsCenter $button.bounds
  & $adb -s $Serial shell input tap $center.x $center.y | Out-Null
  Start-Sleep -Seconds 3
}

& node $fixtureScript $Day seed | Out-Null
if ($LASTEXITCODE -ne 0) { throw "Day $Day pet fixture seed failed." }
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
  & node $fixtureScript $Day cleanup | Out-Null
  $cleanupExitCode = $LASTEXITCODE
}
if ($cleanupExitCode -ne 0) {
  throw "Day $Day pet fixture cleanup failed."
}
$resultPath = Join-Path $output "day$Day-device-verification.json"
$result = Get-Content -LiteralPath $resultPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$status = if (
  $exitCode -eq 0 -and
  $result.day -eq $Day -and
  $result.status -eq 'PASS' -and
  $result.fatalAnrSignatureCount -eq 0
) { 'PASS' } else { 'FAIL' }
$provenance = [ordered]@{
  schemaVersion = 1
  day = $Day
  status = $status
  executedAt = (Get-Date).ToString('o')
  sourceVerifier = [ordered]@{
    path = 'scripts/ci/day72/verify-day72-device.ps1'
    sha256 = (
      Get-FileHash -LiteralPath $sourceVerifier -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
  derivedVerifier = [ordered]@{
    path = "output-evidence/day$Day/day$Day-derived-adoption-device-verifier.ps1"
    sha256 = (
      Get-FileHash -LiteralPath $derivedVerifier -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
  exactApkSha256 = $expectedSha
  exactApkSource = $SourceApkRelativePath.Replace('\', '/')
  journeys = @($result.journeys).Count
  fixtureCleanup = "output-evidence/day$Day/day$Day-adoption-pet-fixture-cleanup.json"
}
[System.IO.File]::WriteAllText(
  (Join-Path $output "day$Day-adoption-blackbox-provenance.json"),
  "$($provenance | ConvertTo-Json -Depth 8)`n",
  [System.Text.UTF8Encoding]::new($false)
)
if ($status -ne 'PASS') { exit 1 }
