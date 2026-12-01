[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$mobile = Join-Path $Root 'mobile'
$output = Join-Path $Root 'output-evidence\day72'
$wrapper = Join-Path $Root 'scripts\dev\pawmate-flutter.ps1'
$sourceApk = Join-Path $mobile 'build\app\outputs\flutter-apk\app-debug.apk'
$targetApk = Join-Path $output 'pawmate-day72-st20-fixed-android-test-debug.apk'
$rawLog = Join-Path $output 'day72-android-build.raw.txt'
$resultPath = Join-Path $output 'day72-android-build-result.json'
$config = 'config/day40-rescue-create-staging.json'

New-Item -ItemType Directory -Force -Path $output | Out-Null
Remove-Item -LiteralPath $targetApk, $rawLog, $resultPath `
  -Force -ErrorAction SilentlyContinue

$startedAt = Get-Date
Push-Location $mobile
try {
  $lines = @(
    & $wrapper build apk --debug --no-pub --dart-define-from-file=$config 2>&1
  )
  $exitCode = $LASTEXITCODE
} finally {
  Pop-Location
}
[System.IO.File]::WriteAllText(
  $rawLog,
  "$($lines -join [Environment]::NewLine)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
if ($exitCode -ne 0 -or -not (Test-Path -LiteralPath $sourceApk)) {
  throw "Day 72 Android build failed with exit $exitCode."
}

Copy-Item -LiteralPath $sourceApk -Destination $targetApk
$item = Get-Item -LiteralPath $targetApk
$sha = (Get-FileHash -LiteralPath $targetApk -Algorithm SHA256).Hash.ToLowerInvariant()
$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = 'PASS'
  command = 'scripts/dev/pawmate-flutter.ps1 build apk --debug --no-pub --dart-define-from-file=config/day40-rescue-create-staging.json'
  workingDirectory = 'mobile'
  exitCode = $exitCode
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  artifact = [ordered]@{
    path = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk'
    bytes = $item.Length
    sha256 = $sha
    testOnly = $true
    productionFlags = 'false/false'
    stagingFlags = 'true/true'
  }
  rawLog = 'output-evidence/day72/day72-android-build.raw.txt'
}
[System.IO.File]::WriteAllText(
  $resultPath,
  "$($result | ConvertTo-Json -Depth 6)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 6
