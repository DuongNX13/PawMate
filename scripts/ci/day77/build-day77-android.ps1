[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$output = Join-Path $root 'output-evidence\day77'
$wrapper = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$sourceApk = Join-Path $mobile 'build\app\outputs\flutter-apk\app-debug.apk'
$targetApk = Join-Path $output 'pawmate-day77-final-staging-debug.apk'
$rawLog = Join-Path $output 'day77-android-build.raw.txt'
$config = 'config/day40-rescue-create-staging.json'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$startedAt = Get-Date
Push-Location $mobile
try {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $wrapper build apk --debug --no-pub --dart-define-from-file=$config 2>&1 |
    Tee-Object -FilePath $rawLog | Out-Null
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $previous
} finally {
  Pop-Location
}
if ($exitCode -ne 0 -or -not (Test-Path -LiteralPath $sourceApk)) {
  throw "Day 77 Android staging build failed with exit $exitCode."
}
Copy-Item -LiteralPath $sourceApk -Destination $targetApk -Force
$item = Get-Item -LiteralPath $targetApk
$sha = (Get-FileHash -LiteralPath $targetApk -Algorithm SHA256).
  Hash.ToLowerInvariant()
$result = [ordered]@{
  schemaVersion = 1
  day = 77
  status = 'PASS'
  command = 'scripts/dev/pawmate-flutter.ps1 build apk --debug --no-pub --dart-define-from-file=config/day40-rescue-create-staging.json'
  workingDirectory = 'mobile'
  exitCode = $exitCode
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  artifact = [ordered]@{
    path = 'output-evidence/day77/pawmate-day77-final-staging-debug.apk'
    bytes = $item.Length
    sha256 = $sha
    testOnly = $true
    productionFlags = 'false/false'
    stagingFlags = 'true/true'
  }
  rawLog = 'output-evidence/day77/day77-android-build.raw.txt'
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day77-android-build-result.json'),
  "$($result | ConvertTo-Json -Depth 8)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 8
