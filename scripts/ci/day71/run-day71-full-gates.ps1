[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$mobile = Join-Path $repo 'mobile'
$backend = Join-Path $repo 'backend'
$output = Join-Path $repo 'output-evidence\day71'
$flutter = 'D:\flutter\bin\flutter.bat'

if (-not (Test-Path -LiteralPath $flutter)) {
  throw "Flutter runner not found: $flutter"
}
New-Item -ItemType Directory -Path $output -Force | Out-Null

function Write-JsonUtf8 {
  param(
    [Parameter(Mandatory = $true)] [string] $Path,
    [Parameter(Mandatory = $true)] $Value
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
    [Parameter(Mandatory = $true)] [string] $Id,
    [Parameter(Mandatory = $true)] [string] $WorkingDirectory,
    [Parameter(Mandatory = $true)] [scriptblock] $Command
  )
  $rawPath = Join-Path $output "day71-$Id.raw.txt"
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
    rawLog = "output-evidence/day71/day71-$Id.raw.txt"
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
$coverageExit = $gates[-1].exitCode
if (Test-Path -LiteralPath (Join-Path $mobile 'coverage\lcov.info')) {
  Copy-Item `
    -LiteralPath (Join-Path $mobile 'coverage\lcov.info') `
    -Destination (Join-Path $output 'day71-mobile-lcov.info') `
    -Force
}
$coverageRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day71-mobile-full-coverage.raw.txt') `
  -Raw `
  -Encoding UTF8
$coverageMatch = [regex]::Matches(
  $coverageRaw,
  '\+(\d+)(?:\s+~(\d+))?: All tests passed!'
)
$mobilePassed = 0
$mobileSkipped = 0
if ($coverageMatch.Count -gt 0) {
  $last = $coverageMatch[$coverageMatch.Count - 1]
  $mobilePassed = [int] $last.Groups[1].Value
  if ($last.Groups[2].Success) {
    $mobileSkipped = [int] $last.Groups[2].Value
  }
}

$gates += Invoke-NativeGate `
  -Id 'flutter-analyze' `
  -WorkingDirectory $mobile `
  -Command { & $flutter analyze --no-pub }
$gates += Invoke-NativeGate `
  -Id 'backend-full-test' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd test }
$gates += Invoke-NativeGate `
  -Id 'backend-lint' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run lint }
$gates += Invoke-NativeGate `
  -Id 'backend-build' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd run build }
$gates += Invoke-NativeGate `
  -Id 'backend-audit-production' `
  -WorkingDirectory $backend `
  -Command { & npm.cmd audit --omit=dev --audit-level=high }

$backendRaw = Get-Content `
  -LiteralPath (Join-Path $output 'day71-backend-full-test.raw.txt') `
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
    [int] $suiteMatch.Groups[2].Value
  } else { 0 }
  skippedSuites = if (
    $suiteMatch.Success -and $suiteMatch.Groups[1].Success
  ) { [int] $suiteMatch.Groups[1].Value } else { 0 }
  passed = if ($testMatch.Success) {
    [int] $testMatch.Groups[2].Value
  } else { 0 }
  skipped = if (
    $testMatch.Success -and $testMatch.Groups[1].Success
  ) { [int] $testMatch.Groups[1].Value } else { 0 }
}

$status = if (
  $coverageExit -eq 0 -and
  @($gates | Where-Object status -eq 'FAIL').Count -eq 0
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 71
  status = $status
  retryPolicy = 'No retry may convert a failed first execution to PASS.'
  retries = 0
  generatedAt = (Get-Date).ToString('o')
  mobile = [ordered]@{
    passed = $mobilePassed
    skipped = $mobileSkipped
    coverageArtifact = 'output-evidence/day71/day71-mobile-lcov.info'
  }
  backend = $backendSummary
  gates = $gates
}
Write-JsonUtf8 `
  -Path (Join-Path $output 'day71-full-gates-result.json') `
  -Value $result
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') {
  exit 1
}
