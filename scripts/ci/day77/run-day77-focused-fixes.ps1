[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$output = Join-Path $root 'output-evidence\day77'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'
$rawPath = Join-Path $output 'day77-focused-fixes.raw.txt'
New-Item -ItemType Directory -Path $output -Force | Out-Null
$startedAt = Get-Date
$exitCode = 1
Push-Location $mobile
try {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & $flutter test --no-pub `
    test/features/vets/vet_finder_session_provider_test.dart `
    test/features/vets/vet_screens_test.dart `
    test/visual/phase1_entry_golden_test.dart 2>&1 |
    Tee-Object -FilePath $rawPath | Out-Null
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $previous
} finally {
  Pop-Location
}
$raw = Get-Content -LiteralPath $rawPath -Raw -Encoding UTF8
$hitTestWarnings = @(
  [regex]::Matches(
    $raw,
    'would not hit test|outside the bounds of the root of the render tree',
    'IgnoreCase'
  )
).Count
$allTestsPassed = $raw -match 'All tests passed!'
$status = if (
  $exitCode -eq 0 -and
  $allTestsPassed -and
  $hitTestWarnings -eq 0
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 77
  status = $status
  attempt = 'FIRST_FORMAL'
  retries = 0
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  findings = @(
    [ordered]@{
      id = 'D67-P2-002'
      status = if ($exitCode -eq 0) { 'CLOSED' } else { 'OPEN' }
      proof = 'Provider and widget regression normalize impossible total below rendered cards.'
    },
    [ordered]@{
      id = 'D67-HARNESS-001'
      status = if ($hitTestWarnings -eq 0) { 'CLOSED' } else { 'OPEN' }
      proof = '320x568 login golden ensures CTA is visible before tap.'
    }
  )
  exitCode = $exitCode
  allTestsPassed = $allTestsPassed
  hitTestWarningCount = $hitTestWarnings
  rawLog = 'output-evidence/day77/day77-focused-fixes.raw.txt'
  rawLogSha256 = (
    Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
  ).Hash.ToLowerInvariant()
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day77-focused-fixes-result.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
