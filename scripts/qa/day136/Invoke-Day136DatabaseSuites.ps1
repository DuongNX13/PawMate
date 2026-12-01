[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^d136-db4-[a-z0-9-]{6,40}$')]
  [string] $RunId,
  [int] $PostgresPort = 55439
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out = Join-Path $root "output-evidence\security\day136\$RunId"
$runtime = Join-Path $out 'runtime'
$pgData = Join-Path $runtime 'postgres-data'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$initdb = Join-Path $pgRoot 'bin\initdb.exe'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$createdb = Join-Path $pgRoot 'bin\createdb.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$prisma = Join-Path $root 'backend\node_modules\prisma\build\index.js'
$jest = Join-Path $root 'backend\node_modules\jest\bin\jest.js'
$schema = Join-Path $root 'backend\prisma\schema.prisma'
$postgis = Join-Path $root 'backend\prisma\sql\day1_postgis_patch.sql'
$rescueSchemaParity = Join-Path $root 'scripts\qa\day134\day134-local-schema-parity.sql'
$dbUrl = "postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"

function Write-JsonUtf8([string] $Path, $Value) {
  [IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 10)`n",
    [Text.UTF8Encoding]::new($false)
  )
}

function Get-Listener([int] $Port) {
  Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

foreach ($required in @($initdb,$pgCtl,$createdb,$psql,$prisma,$jest,$schema,$postgis,$rescueSchemaParity)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Missing Day 136 database-suite prerequisite: $required"
  }
}

$resolvedOut = [IO.Path]::GetFullPath($out)
$resolvedRuntime = [IO.Path]::GetFullPath($runtime)
$resolvedPgData = [IO.Path]::GetFullPath($pgData)
if (-not $resolvedRuntime.StartsWith("$resolvedOut\", [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Runtime path escapes the run evidence root.'
}
if (-not $resolvedPgData.StartsWith("$resolvedRuntime\", [StringComparison]::OrdinalIgnoreCase)) {
  throw 'PostgreSQL data path escapes the run runtime root.'
}
if (Test-Path -LiteralPath $out) { throw "Use a fresh run ID: $out" }
if (Get-Listener $PostgresPort) { throw "Port $PostgresPort is already occupied." }
[IO.Directory]::CreateDirectory($pgData) | Out-Null

$started = $false
$cleanup = [ordered]@{
  processOwned = $false
  postgresStopped = $false
  portReleased = $false
  dataRemoved = $false
}

try {
  & $initdb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C `
    1> (Join-Path $runtime 'initdb.stdout.log') `
    2> (Join-Path $runtime 'initdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "initdb failed: $LASTEXITCODE" }

  $startArgs = "-D `"$pgData`" -l `"$(Join-Path $runtime 'postgres.log')`" -o `"-h 127.0.0.1 -p $PostgresPort`" -w start"
  $start = Start-Process -FilePath $pgCtl -ArgumentList $startArgs `
    -WorkingDirectory $runtime -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput (Join-Path $runtime 'pg-start.stdout.log') `
    -RedirectStandardError (Join-Path $runtime 'pg-start.stderr.log')
  if (-not $start.WaitForExit(30000)) { throw 'pg_ctl start exceeded 30 seconds.' }
  $start.Refresh()
  if ($null -eq $start.ExitCode -or $start.ExitCode -ne 0) {
    throw "pg_ctl start failed: $($start.ExitCode)"
  }

  $listener = Get-Listener $PostgresPort
  if (-not $listener) { throw 'PostgreSQL listener is missing.' }
  $live = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  $expectedExe = [IO.Path]::GetFullPath((Join-Path $pgRoot 'bin\postgres.exe'))
  if (-not $live -or [IO.Path]::GetFullPath($live.ExecutablePath) -ne $expectedExe) {
    throw 'PostgreSQL executable ownership mismatch.'
  }
  if (-not $live.CommandLine.Replace('\','/').Contains($pgData.Replace('\','/'), [StringComparison]::OrdinalIgnoreCase)) {
    throw 'PostgreSQL data-directory ownership mismatch.'
  }
  $cleanup.processOwned = $true
  $started = $true

  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate `
    1> (Join-Path $runtime 'createdb.stdout.log') `
    2> (Join-Path $runtime 'createdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "createdb failed: $LASTEXITCODE" }

  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate `
    -v ON_ERROR_STOP=1 -c 'CREATE EXTENSION IF NOT EXISTS postgis;' `
    1> (Join-Path $runtime 'postgis.stdout.log') `
    2> (Join-Path $runtime 'postgis.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "PostGIS setup failed: $LASTEXITCODE" }

  $oldDatabaseUrl = $env:DATABASE_URL
  try {
    $env:DATABASE_URL = $dbUrl
    & node $prisma db push --schema $schema --skip-generate `
      1> (Join-Path $runtime 'prisma.stdout.log') `
      2> (Join-Path $runtime 'prisma.stderr.log')
    $prismaExit = $LASTEXITCODE
  } finally {
    $env:DATABASE_URL = $oldDatabaseUrl
  }
  if ($prismaExit -ne 0) { throw "Prisma db push failed: $prismaExit" }

  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate `
    -v ON_ERROR_STOP=1 -f $postgis `
    1> (Join-Path $runtime 'postgis-patch.stdout.log') `
    2> (Join-Path $runtime 'postgis-patch.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "PostGIS patch failed: $LASTEXITCODE" }

  # Prisma models the generated geography column as Unsupported, so db push
  # creates a plain nullable column on a new disposable database. Reconcile it
  # to the already-approved live schema before exercising distance queries.
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate `
    -v ON_ERROR_STOP=1 -f $rescueSchemaParity `
    1> (Join-Path $runtime 'rescue-schema-parity.stdout.log') `
    2> (Join-Path $runtime 'rescue-schema-parity.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "Rescue schema parity failed: $LASTEXITCODE" }

  $keys = @(
    'DATABASE_URL',
    'PAWMATE_DAY70_DB_INTEGRATION',
    'PAWMATE_DAY70_TEST_DATABASE_URL',
    'PAWMATE_RESCUE_DB_INTEGRATION',
    'PAWMATE_RESCUE_TEST_DATABASE_URL'
  )
  $old = @{}
  foreach ($key in $keys) { $old[$key] = [Environment]::GetEnvironmentVariable($key, 'Process') }
  try {
    $env:DATABASE_URL = $dbUrl
    $env:PAWMATE_DAY70_DB_INTEGRATION = '1'
    $env:PAWMATE_DAY70_TEST_DATABASE_URL = $dbUrl
    $env:PAWMATE_RESCUE_DB_INTEGRATION = '1'
    $env:PAWMATE_RESCUE_TEST_DATABASE_URL = $dbUrl
    Push-Location (Join-Path $root 'backend')
    try {
      & node $jest --runInBand --config jest.config.cjs `
        tests/day70.prisma-transaction.integration.test.ts `
        tests/rescue.persistence.integration.test.ts `
        tests/rescue.day36.persistence.integration.test.ts `
        tests/rescue.read.persistence.integration.test.ts `
        1> (Join-Path $runtime 'db4.stdout.log') `
        2> (Join-Path $runtime 'db4.stderr.log')
      $testExit = $LASTEXITCODE
    } finally {
      Pop-Location
    }
  } finally {
    foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key, $old[$key], 'Process') }
  }

  $counts = (& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -At `
    -v ON_ERROR_STOP=1 -c "SELECT jsonb_build_object('users',(SELECT count(*) FROM users),'outbox',(SELECT count(*) FROM outbox_events),'idempotency',(SELECT count(*) FROM idempotency_records),'rescue_cases',(SELECT count(*) FROM rescue_cases),'adoption_requests',(SELECT count(*) FROM adoption_requests));") -join ''
  if ($LASTEXITCODE -ne 0) { throw 'Post-run row-count readback failed.' }

  $summary = [ordered]@{
    runId = $RunId
    capturedAt = (Get-Date).ToString('o')
    database = 'run_owned_disposable_postgresql'
    port = $PostgresPort
    testExit = $testExit
    suites = @(
      'day70.prisma-transaction.integration.test.ts',
      'rescue.persistence.integration.test.ts',
      'rescue.day36.persistence.integration.test.ts',
      'rescue.read.persistence.integration.test.ts'
    )
    postRunRowCounts = $counts
    verdict = if ($testExit -eq 0) { 'PASS' } else { 'FAIL' }
  }
  Write-JsonUtf8 (Join-Path $out 'db4-summary.json') $summary
  if ($testExit -ne 0) { throw "Four database suites failed: $testExit" }
} catch {
  Write-JsonUtf8 (Join-Path $out 'first-failure.json') ([ordered]@{
    at = (Get-Date).ToString('o')
    error = $_.Exception.Message
  })
  throw
} finally {
  if ($started) {
    $stopArgs = "-D `"$pgData`" -m immediate -w stop"
    $stop = Start-Process -FilePath $pgCtl -ArgumentList $stopArgs `
      -WorkingDirectory $runtime -WindowStyle Hidden -PassThru `
      -RedirectStandardOutput (Join-Path $runtime 'pg-stop.stdout.log') `
      -RedirectStandardError (Join-Path $runtime 'pg-stop.stderr.log')
    if ($stop.WaitForExit(30000)) {
      $stop.Refresh()
      $cleanup.postgresStopped = $stop.ExitCode -eq 0
    }
  } else {
    $cleanup.postgresStopped = $true
  }
  $cleanup.portReleased = -not [bool](Get-Listener $PostgresPort)
  if ($cleanup.postgresStopped -and $cleanup.portReleased -and (Test-Path -LiteralPath $pgData)) {
    $actualPgData = [IO.Path]::GetFullPath((Resolve-Path -LiteralPath $pgData).Path)
    if ($actualPgData -ne $resolvedPgData -or -not $actualPgData.StartsWith("$resolvedRuntime\", [StringComparison]::OrdinalIgnoreCase)) {
      throw 'Refusing to delete a PostgreSQL path outside the verified run runtime.'
    }
    Remove-Item -LiteralPath $actualPgData -Recurse -Force
    $cleanup.dataRemoved = -not (Test-Path -LiteralPath $actualPgData)
  }
  Write-JsonUtf8 (Join-Path $out 'cleanup.json') $cleanup
}

if (-not $cleanup.postgresStopped -or -not $cleanup.portReleased -or -not $cleanup.dataRemoved) {
  exit 1
}
exit 0
