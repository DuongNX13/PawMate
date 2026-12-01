[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$backend = Join-Path $root 'backend'
$output = Join-Path $root 'output-evidence\day75'
$firstRunPath = Join-Path $output 'day75-nonfunctional-gates-result.json'
$firstRun = Get-Content -LiteralPath $firstRunPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$failed = @($firstRun.gates | Where-Object status -eq 'FAIL')
if (
  $firstRun.attempt -ne 'FIRST' -or
  $failed.Count -ne 1 -or
  $failed[0].id -ne 'prisma-validate'
) {
  throw 'Day 75 remediation only accepts the preserved Prisma-only first-run failure.'
}
$rawPath = Join-Path $output 'day75-prisma-validate-remediation.raw.txt'
$startedAt = Get-Date
$exitCode = 1
Push-Location $backend
try {
  $previous = $ErrorActionPreference
  $ErrorActionPreference = 'Continue'
  & npm.cmd run prisma:validate 2>&1 |
    Tee-Object -FilePath $rawPath | Out-Null
  $exitCode = $LASTEXITCODE
  $ErrorActionPreference = $previous
} finally {
  Pop-Location
}
$result = [ordered]@{
  schemaVersion = 1
  day = 75
  issueId = 'D75-HARNESS-001'
  classification = 'HARNESS_ENV_CONTRACT'
  status = if ($exitCode -eq 0) { 'PASS' } else { 'FAIL' }
  startedAt = $startedAt.ToString('o')
  finishedAt = (Get-Date).ToString('o')
  firstRun = [ordered]@{
    result = 'output-evidence/day75/day75-nonfunctional-gates-result.json'
    failedGate = 'prisma-validate'
    rootCause = 'Direct npx prisma validate bypassed the repository wrapper that supplies the schema-only validation environment.'
    productDefect = $false
  }
  correction = [ordered]@{
    command = 'npm.cmd run prisma:validate'
    runnerPatched = 'scripts/ci/day75/run-day75-nonfunctional-gates.ps1'
    retries = 1
  }
  exitCode = $exitCode
  rawLog = 'output-evidence/day75/day75-prisma-validate-remediation.raw.txt'
  rawLogSha256 = (
    Get-FileHash -LiteralPath $rawPath -Algorithm SHA256
  ).Hash.ToLowerInvariant()
}
[System.IO.File]::WriteAllText(
  (Join-Path $output 'day75-prisma-remediation.json'),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($exitCode -ne 0) { exit 1 }
