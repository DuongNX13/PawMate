[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$backend = Join-Path $root 'backend'
$evidence = Join-Path $root 'output-evidence\ui-v033-v034-runtime\day-103\windows\persistence'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$pgData = Join-Path $root 'output-evidence\day66\postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'

New-Item -ItemType Directory -Force -Path $evidence | Out-Null
foreach ($required in @($pgCtl, (Join-Path $pgData 'PG_VERSION'))) {
  if (-not (Test-Path -LiteralPath $required)) { throw "Missing prerequisite: $required" }
}
if (Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -eq 5432) {
  throw 'Port 5432 must be clean before Day 103 persistence tests.'
}

$started = Get-Date
$postgresStarted = $false
$testExit = 1
$old = @{
  DATABASE_URL = $env:DATABASE_URL
  PAWMATE_RESCUE_DB_INTEGRATION = $env:PAWMATE_RESCUE_DB_INTEGRATION
  PAWMATE_RESCUE_TEST_DATABASE_URL = $env:PAWMATE_RESCUE_TEST_DATABASE_URL
}
try {
  $env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
  & $pgCtl -D $pgData -l (Join-Path $evidence 'postgres.raw.log') -o '"-h" "127.0.0.1" "-p" "5432"' -w start
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL start failed: $LASTEXITCODE" }
  $postgresStarted = $true

  $env:DATABASE_URL = $databaseUrl
  $env:PAWMATE_RESCUE_DB_INTEGRATION = '1'
  $env:PAWMATE_RESCUE_TEST_DATABASE_URL = $databaseUrl
  Push-Location $backend
  try {
    $PSNativeCommandUseErrorActionPreference = $false
    $ErrorActionPreference = 'Continue'
    & npm.cmd test -- --runInBand --runTestsByPath `
      tests/rescue.persistence.integration.test.ts `
      tests/rescue.day36.persistence.integration.test.ts `
      tests/rescue.read.persistence.integration.test.ts `
      1> (Join-Path $evidence 'tests.stdout.log') `
      2> (Join-Path $evidence 'tests.stderr.log')
    $testExit = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = 'Stop'
    Pop-Location
  }
  if ($testExit -ne 0) { throw "Day 103 persistence tests failed: $testExit" }
} finally {
  $env:DATABASE_URL = $old.DATABASE_URL
  $env:PAWMATE_RESCUE_DB_INTEGRATION = $old.PAWMATE_RESCUE_DB_INTEGRATION
  $env:PAWMATE_RESCUE_TEST_DATABASE_URL = $old.PAWMATE_RESCUE_TEST_DATABASE_URL
  if ($postgresStarted) {
    & $pgCtl -D $pgData -m fast -w stop | Out-Null
  }
  [ordered]@{
    status = if ($testExit -eq 0) { 'PASS' } else { 'FAIL' }
    started_at = $started.ToString('o')
    finished_at = (Get-Date).ToString('o')
    exit_code = $testExit
    suites = @(
      'rescue.persistence.integration.test.ts'
      'rescue.day36.persistence.integration.test.ts'
      'rescue.read.persistence.integration.test.ts'
    )
    postgres_stopped = -not [bool](Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -eq 5432)
  } | ConvertTo-Json -Depth 4 | Set-Content (Join-Path $evidence 'result.json') -Encoding UTF8
}

Get-Content (Join-Path $evidence 'tests.stdout.log') -Tail 8
exit $testExit
