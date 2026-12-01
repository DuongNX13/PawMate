[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $root 'mobile'
$backend = Join-Path $root 'backend'
$output = Join-Path $root 'output-evidence\day77'
$flutter = Join-Path $root 'scripts\dev\pawmate-flutter.ps1'

function Invoke-Gate([string]$Id, [string]$WorkingDirectory, [scriptblock]$Command) {
  $rawPath = Join-Path $output "day77-$Id.raw.txt"
  $startedAt = Get-Date
  $exitCode = 1
  Push-Location $WorkingDirectory
  try {
    $previous = $ErrorActionPreference
    $ErrorActionPreference = 'Continue'
    & $Command 2>&1 | Tee-Object -FilePath $rawPath | Out-Null
    $exitCode = $LASTEXITCODE
    $ErrorActionPreference = $previous
  } finally {
    Pop-Location
  }
  return [ordered]@{
    id = $Id
    status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
    exitCode = $exitCode
    startedAt = $startedAt.ToString('o')
    finishedAt = (Get-Date).ToString('o')
    rawLog = "output-evidence/day77/day77-$Id.raw.txt"
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

New-Item -ItemType Directory -Path $output -Force | Out-Null
$gates = @()
$gates += Invoke-Gate 'mobile-full-coverage' $mobile {
  & $flutter test --coverage --no-pub
}
$mobileLcovSource = Join-Path $mobile 'coverage\lcov.info'
$mobileLcov = Join-Path $output 'day77-mobile-lcov.info'
if (Test-Path -LiteralPath $mobileLcovSource) {
  Copy-Item -LiteralPath $mobileLcovSource -Destination $mobileLcov -Force
}
$gates += Invoke-Gate 'flutter-analyze' $mobile {
  & $flutter analyze --no-pub
}
$gates += Invoke-Gate 'backend-full-coverage' $backend {
  & npm.cmd run test:coverage
}
$backendLcovSource = Join-Path $backend 'coverage\lcov.info'
if (Test-Path -LiteralPath $backendLcovSource) {
  Copy-Item `
    -LiteralPath $backendLcovSource `
    -Destination (Join-Path $output 'day77-backend-lcov.info') `
    -Force
}
$gates += Invoke-Gate 'backend-lint' $backend {
  & npm.cmd run lint -- --quiet
}
$gates += Invoke-Gate 'backend-build' $backend {
  & npm.cmd run build
}
$gates += Invoke-Gate 'prisma-validate' $backend {
  & npm.cmd run prisma:validate
}
$gates += Invoke-Gate 'production-dependency-audit' $backend {
  & npm.cmd audit --omit=dev --audit-level=high
}

$mobileRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day77-mobile-full-coverage.raw.txt') `
  -Raw -Encoding UTF8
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
$coverage = [ordered]@{
  found = 0
  hit = 0
  percent = 0
  threshold = 80
  status = 'FAIL'
}
if (Test-Path -LiteralPath $mobileLcov) {
  $lf = Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
    Where-Object { $_ -match '^LF:(\d+)$' } |
    ForEach-Object { [int]$Matches[1] }
  $lh = Get-Content -LiteralPath $mobileLcov -Encoding UTF8 |
    Where-Object { $_ -match '^LH:(\d+)$' } |
    ForEach-Object { [int]$Matches[1] }
  $coverage.found = ($lf | Measure-Object -Sum).Sum
  $coverage.hit = ($lh | Measure-Object -Sum).Sum
  if ($coverage.found -gt 0) {
    $coverage.percent = [math]::Round(
      100 * $coverage.hit / $coverage.found,
      2
    )
  }
  if ($coverage.percent -ge $coverage.threshold) { $coverage.status = 'PASS' }
}
$backendRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day77-backend-full-coverage.raw.txt') `
  -Raw -Encoding UTF8
$suiteMatch = [regex]::Match(
  $backendRaw,
  'Test Suites:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$testMatch = [regex]::Match(
  $backendRaw,
  'Tests:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$failed = @($gates | Where-Object status -eq 'FAIL')
$status = if (
  $failed.Count -eq 0 -and
  $mobilePassed -gt 0 -and
  $coverage.status -eq 'PASS' -and
  $suiteMatch.Success -and
  $testMatch.Success -and
  $hitTestWarnings -eq 0
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 77
  status = $status
  attempt = 'FIRST'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  mobile = [ordered]@{
    passed = $mobilePassed
    skipped = $mobileSkipped
    coverage = $coverage
    hitTestWarningCount = $hitTestWarnings
  }
  backend = [ordered]@{
    passedSuites = if ($suiteMatch.Success) { [int]$suiteMatch.Groups[2].Value } else { 0 }
    skippedSuites = if ($suiteMatch.Success -and $suiteMatch.Groups[1].Success) { [int]$suiteMatch.Groups[1].Value } else { 0 }
    passed = if ($testMatch.Success) { [int]$testMatch.Groups[2].Value } else { 0 }
    skipped = if ($testMatch.Success -and $testMatch.Groups[1].Success) { [int]$testMatch.Groups[1].Value } else { 0 }
  }
  gates = $gates
  failedGateIds = @($failed | ForEach-Object id)
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day77-full-gates-result.json'),
  "$($result | ConvertTo-Json -Depth 12)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 12
if ($status -ne 'PASS') { exit 1 }
