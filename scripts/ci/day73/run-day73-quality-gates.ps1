[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $repo 'mobile'
$backend = Join-Path $repo 'backend'
$output = Join-Path $repo 'output-evidence\day73'
$flutter = Join-Path $repo 'scripts\dev\pawmate-flutter.ps1'

if (-not (Test-Path -LiteralPath $flutter -PathType Leaf)) {
  throw "Flutter runner not found: $flutter"
}
if (-not (Test-Path -LiteralPath (
  Join-Path $repo 'docs\management\gates\D73-ENTRY-20260731.json'
) -PathType Leaf)) {
  throw 'D73 entry gate must exist before running quality gates.'
}
New-Item -ItemType Directory -Path $output -Force | Out-Null

function Write-JsonUtf8 {
  param(
    [Parameter(Mandatory = $true)][string]$Path,
    [Parameter(Mandatory = $true)]$Value
  )
  [System.IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 12)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
}

function Invoke-NativeGate {
  param(
    [Parameter(Mandatory = $true)][string]$Id,
    [Parameter(Mandatory = $true)][string]$WorkingDirectory,
    [Parameter(Mandatory = $true)][scriptblock]$Command
  )
  $rawPath = Join-Path $output "day73-$Id.raw.txt"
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
    rawLog = "output-evidence/day73/day73-$Id.raw.txt"
    rawLogBytes = (Get-Item -LiteralPath $rawPath).Length
    rawLogSha256 = (
      Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
    ).Hash.ToLowerInvariant()
  }
}

$gates = @()
$gates += Invoke-NativeGate `
  -Id 'mobile-cross-phase-focused' `
  -WorkingDirectory $mobile `
  -Command {
    & $flutter test --no-pub `
      test/app `
      test/features/auth `
      test/features/onboarding `
      test/features/pets `
      test/features/profile `
      test/features/vets `
      test/features/health `
      test/features/reminders `
      test/features/notifications `
      test/features/rescue `
      test/features/adoption `
      test/features/preferences `
      test/integration
  }
$gates += Invoke-NativeGate `
  -Id 'mobile-full-coverage' `
  -WorkingDirectory $mobile `
  -Command { & $flutter test --coverage --no-pub }
$mobileLcovSource = Join-Path $mobile 'coverage\lcov.info'
$mobileLcov = Join-Path $output 'day73-mobile-lcov.info'
if (Test-Path -LiteralPath $mobileLcovSource) {
  Copy-Item -LiteralPath $mobileLcovSource -Destination $mobileLcov -Force
}
$gates += Invoke-NativeGate `
  -Id 'flutter-analyze' `
  -WorkingDirectory $mobile `
  -Command { & $flutter analyze --no-pub }
$gates += Invoke-NativeGate `
  -Id 'backend-cross-phase-focused' `
  -WorkingDirectory $backend `
  -Command {
    & npm.cmd test -- `
      --runInBand `
      tests/auth.routes.test.ts `
      tests/pet.routes.test.ts `
      tests/vet.routes.test.ts `
      tests/reminder.routes.test.ts `
      tests/phase1.integration.test.ts `
      tests/phase2.contract.test.ts `
      tests/rescue.routes.test.ts `
      tests/adoption.routes.test.ts `
      tests/preference.routes.test.ts
  }
$gates += Invoke-NativeGate `
  -Id 'backend-full-coverage' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run test:coverage }
$backendLcovSource = Join-Path $backend 'coverage\lcov.info'
if (Test-Path -LiteralPath $backendLcovSource) {
  Copy-Item `
    -LiteralPath $backendLcovSource `
    -Destination (Join-Path $output 'day73-backend-lcov.info') `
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

$mobileRaw = Get-Content -LiteralPath (
  Join-Path $output 'day73-mobile-full-coverage.raw.txt'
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
  if ($last.Groups[2].Success) {
    $mobileSkipped = [int]$last.Groups[2].Value
  }
}
$backendRaw = Get-Content -LiteralPath (
  Join-Path $output 'day73-backend-full-coverage.raw.txt'
) -Raw -Encoding UTF8
$suiteMatch = [regex]::Match(
  $backendRaw,
  'Test Suites:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
$testMatch = [regex]::Match(
  $backendRaw,
  'Tests:\s+(?:(\d+) skipped,\s+)?(\d+) passed'
)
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
    $coverage.percent = [Math]::Round(
      100 * $coverage.hit / $coverage.found,
      2
    )
  }
  if ($coverage.percent -ge $coverage.threshold) {
    $coverage.status = 'PASS'
  }
}
$status = if (
  @($gates | Where-Object status -eq 'FAIL').Count -eq 0 -and
  $coverage.status -eq 'PASS'
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 73
  status = $status
  attempt = 'FIRST'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  mobile = [ordered]@{
    passed = $mobilePassed
    skipped = $mobileSkipped
    coverage = $coverage
  }
  backend = [ordered]@{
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
  gates = $gates
}
Write-JsonUtf8 `
  -Path (Join-Path $output 'day73-quality-gates-result.json') `
  -Value $result
$result | ConvertTo-Json -Depth 12
if ($status -ne 'PASS') { exit 1 }
