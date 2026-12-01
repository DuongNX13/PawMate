[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $repo 'mobile'
$backend = Join-Path $repo 'backend'
$output = Join-Path $repo 'output-evidence\day72'
$flutter = Join-Path $repo 'scripts\dev\pawmate-flutter.ps1'
$firstRunResult = Join-Path $output 'day72-full-gates-first-run-result.json'

if (-not (Test-Path -LiteralPath $flutter)) {
  throw "Flutter runner not found: $flutter"
}
New-Item -ItemType Directory -Path $output -Force | Out-Null
if (-not (Test-Path -LiteralPath $firstRunResult -PathType Leaf)) {
  throw 'The immutable first full-gate result must be archived before rerun.'
}
$firstRun = Get-Content -LiteralPath $firstRunResult -Raw -Encoding UTF8 |
  ConvertFrom-Json
if ($firstRun.status -ne 'FAIL' -or $firstRun.retries -ne 0) {
  throw 'The archived first full-gate result is not the expected no-retry FAIL.'
}

function Write-JsonUtf8 {
  param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)]$Value
  )
  $json = $Value | ConvertTo-Json -Depth 10
  [System.IO.File]::WriteAllText(
    $Path,
    "$json`n",
    [System.Text.UTF8Encoding]::new($false)
  )
}

function Invoke-NativeGate {
  param(
    [Parameter(Mandatory = $true)][string]$Id,
    [Parameter(Mandatory = $true)][string]$WorkingDirectory,
    [Parameter(Mandatory = $true)][scriptblock]$Command
  )
  $rawPath = Join-Path $output "day72-$Id.raw.txt"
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
  $finishedAt = Get-Date
  return [ordered]@{
    id = $Id
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = $finishedAt.ToString('o')
    rawLog = "output-evidence/day72/day72-$Id.raw.txt"
    rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

$gates = @()
$gates += Invoke-NativeGate `
  -Id 'mobile-full-coverage' `
  -WorkingDirectory $mobile `
  -Command { & $flutter test --coverage --no-pub }
$mobileLcovSource = Join-Path $mobile 'coverage\lcov.info'
if (Test-Path -LiteralPath $mobileLcovSource) {
  Copy-Item `
    -LiteralPath $mobileLcovSource `
    -Destination (Join-Path $output 'day72-mobile-lcov.info') `
    -Force
}

$gates += Invoke-NativeGate `
  -Id 'flutter-analyze' `
  -WorkingDirectory $mobile `
  -Command { & $flutter analyze --no-pub }
$gates += Invoke-NativeGate `
  -Id 'backend-full-coverage' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run test:coverage }
$backendLcovSource = Join-Path $backend 'coverage\lcov.info'
if (Test-Path -LiteralPath $backendLcovSource) {
  Copy-Item `
    -LiteralPath $backendLcovSource `
    -Destination (Join-Path $output 'day72-backend-lcov.info') `
    -Force
}
$gates += Invoke-NativeGate `
  -Id 'backend-lint' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run lint -- --quiet }
$gates += Invoke-NativeGate `
  -Id 'backend-build' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run build }
$gates += Invoke-NativeGate `
  -Id 'prisma-validate' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run prisma:validate }
$gates += Invoke-NativeGate `
  -Id 'backend-audit-production' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd audit --omit=dev --audit-level=high }

$mobileRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day72-mobile-full-coverage.raw.txt') `
  -Raw `
  -Encoding UTF8
$mobileMatch = [regex]::Matches(
  $mobileRaw,
  '\+(\d+)(?:\s+~(\d+))?: All tests passed!'
)
$mobilePassed = 0
$mobileSkipped = 0
if ($mobileMatch.Count -gt 0) {
  $last = $mobileMatch[$mobileMatch.Count - 1]
  $mobilePassed = [int]$last.Groups[1].Value
  if ($last.Groups[2].Success) {
    $mobileSkipped = [int]$last.Groups[2].Value
  }
}

$backendRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day72-backend-full-coverage.raw.txt') `
  -Raw `
  -Encoding UTF8
$suiteMatch = [regex]::Match(
  $backendRaw,
  'Test Suites:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$testMatch = [regex]::Match(
  $backendRaw,
  'Tests:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$backendSummary = [ordered]@{
  passedSuites = if ($suiteMatch.Success) {
    [int]$suiteMatch.Groups[2].Value
  } else { 0 }
  skippedSuites = if (
    $suiteMatch.Success -and $suiteMatch.Groups[1].Success
  ) { [int]$suiteMatch.Groups[1].Value } else { 0 }
  passed = if ($testMatch.Success) {
    [int]$testMatch.Groups[2].Value
  } else { 0 }
  skipped = if (
    $testMatch.Success -and $testMatch.Groups[1].Success
  ) { [int]$testMatch.Groups[1].Value } else { 0 }
}

$mobileCoverage = [ordered]@{
  found = 0
  hit = 0
  percent = 0
  threshold = 80
  status = 'FAIL'
}
$mobileLcov = Join-Path $output 'day72-mobile-lcov.info'
if (Test-Path -LiteralPath $mobileLcov) {
  $lf = Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
    Where-Object { $_ -match '^LF:(\d+)$' } |
    ForEach-Object { [int]$Matches[1] }
  $lh = Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
    Where-Object { $_ -match '^LH:(\d+)$' } |
    ForEach-Object { [int]$Matches[1] }
  $mobileCoverage.found = ($lf | Measure-Object -Sum).Sum
  $mobileCoverage.hit = ($lh | Measure-Object -Sum).Sum
  if ($mobileCoverage.found -gt 0) {
    $mobileCoverage.percent = [Math]::Round(
      100 * $mobileCoverage.hit / $mobileCoverage.found,
      2
    )
  }
  if ($mobileCoverage.percent -ge $mobileCoverage.threshold) {
    $mobileCoverage.status = 'PASS'
  }
}

$status = if (
  @($gates | Where-Object status -eq 'FAIL').Count -eq 0 -and
  $mobileCoverage.status -eq 'PASS'
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = $status
  attemptKind = 'POST_REMEDIATION_FULL_RERUN'
  priorFirstRun = 'output-evidence/day72/day72-full-gates-first-run-result.json'
  retryPolicy = 'This is a fresh full rerun after an approved golden remediation; no failed command was retried within either execution.'
  retries = 0
  remediation = [ordered]@{
    addendum = 'docs/management/gates/D72-ALLOWLIST-ADDENDUM-20260731.json'
    changedTest = 'mobile/test/visual/day54_adoption_golden_test.dart'
    changedGolden = 'mobile/test/visual/goldens/day54/p2-09-adoption-swipe-deck-390x844.png'
  }
  generatedAt = (Get-Date).ToString('o')
  mobile = [ordered]@{
    passed = $mobilePassed
    skipped = $mobileSkipped
    coverage = $mobileCoverage
    coverageArtifact = 'output-evidence/day72/day72-mobile-lcov.info'
  }
  backend = $backendSummary
  gates = $gates
}
Write-JsonUtf8 `
  -Path (Join-Path $output 'day72-full-gates-result.json') `
  -Value $result
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') {
  exit 1
}
