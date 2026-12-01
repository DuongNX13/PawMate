[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$backend = Join-Path $root 'backend'
$output = Join-Path $root 'output-evidence\day78'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'

function Invoke-Gate([string]$Id, [string]$WorkingDirectory, [scriptblock]$Command) {
  $rawPath = Join-Path $output "day78-$Id.raw.txt"
  $startedAt = Get-Date
  Push-Location $WorkingDirectory
  try {
    $previousPreference = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $Command 2>&1 | Tee-Object -FilePath $rawPath | Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previousPreference
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "output-evidence/day78/day78-$Id.raw.txt"
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

New-Item -ItemType Directory -Path $output -Force | Out-Null
$gates = @()
$gates += Invoke-Gate 'mobile-final-coverage' $mobile {
  & $flutter test --coverage --no-pub
}
$mobileLcovSource = Join-Path $mobile 'coverage\lcov.info'
$mobileLcov = Join-Path $output 'day78-mobile-final-lcov.info'
if (Test-Path -LiteralPath $mobileLcovSource) {
  Copy-Item -LiteralPath $mobileLcovSource -Destination $mobileLcov -Force
}
$gates += Invoke-Gate 'flutter-final-analyze' $mobile {
  & $flutter analyze --no-pub
}
$gates += Invoke-Gate 'backend-final-coverage' $backend {
  & npm.cmd run test:coverage
}
$gates += Invoke-Gate 'backend-final-lint' $backend {
  & npm.cmd run lint -- --quiet
}
$gates += Invoke-Gate 'backend-final-build' $backend {
  & npm.cmd run build
}
$gates += Invoke-Gate 'prisma-final-validate' $backend {
  & npm.cmd run prisma:validate
}
$gates += Invoke-Gate 'production-final-audit' $backend {
  & npm.cmd audit --omit=dev --audit-level=high
}

$mobileRaw = Get-Content -LiteralPath (
  Join-Path $output 'day78-mobile-final-coverage.raw.txt'
) -Raw -Encoding UTF8
$mobileMatches = [regex]::Matches(
  $mobileRaw,
  '\+(\d+)(?:\s+~(\d+))?: All tests passed!'
)
$mobilePassed = 0
$mobileSkipped = 0
if ($mobileMatches.Count -gt 0) {
  $last = $mobileMatches[$mobileMatches.Count - 1]
  $mobilePassed = [int]$last.Groups[1].Value
  if ($last.Groups[2].Success) { $mobileSkipped = [int]$last.Groups[2].Value }
}
$hitTestWarnings = @(
  [regex]::Matches(
    $mobileRaw,
    'would not hit test|outside the bounds of the root of the render tree',
    'IgnoreCase'
  )
).Count
$lineFound = 0
$lineHit = 0
if (Test-Path -LiteralPath $mobileLcov) {
  $lineFound = (
    Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
      Where-Object { $_ -match '^LF:(\d+)$' } |
      ForEach-Object { [int]$Matches[1] } |
      Measure-Object -Sum
  ).Sum
  $lineHit = (
    Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
      Where-Object { $_ -match '^LH:(\d+)$' } |
      ForEach-Object { [int]$Matches[1] } |
      Measure-Object -Sum
  ).Sum
}
$coveragePercent = if ($lineFound -gt 0) {
  [math]::Round(100 * $lineHit / $lineFound, 2)
} else { 0 }
$backendRaw = Get-Content -LiteralPath (
  Join-Path $output 'day78-backend-final-coverage.raw.txt'
) -Raw -Encoding UTF8
$testMatch = [regex]::Match(
  $backendRaw,
  'Tests:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$failed = @($gates | Where-Object status -eq 'FAIL')
$status = if (
  $failed.Count -eq 0 -and
  $mobilePassed -gt 0 -and
  $coveragePercent -ge 80 -and
  $hitTestWarnings -eq 0 -and
  $testMatch.Success
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 78
  status = $status
  attempt = 'FIRST_FINAL_AFTER_RELEASE_SOURCE_CONVERGENCE'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  mobile = [ordered]@{
    passed = $mobilePassed
    skipped = $mobileSkipped
    coveragePercent = $coveragePercent
    coverageThreshold = 80
    hitTestWarningCount = $hitTestWarnings
  }
  backend = [ordered]@{
    passed = if ($testMatch.Success) { [int]$testMatch.Groups[2].Value } else { 0 }
    skipped = if ($testMatch.Success -and $testMatch.Groups[1].Success) {
      [int]$testMatch.Groups[1].Value
    } else { 0 }
  }
  gates = $gates
  failedGateIds = @($failed | ForEach-Object id)
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day78-final-regression-result.json'),
  "$($result | ConvertTo-Json -Depth 12)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 12
if ($status -ne 'PASS') { exit 1 }
