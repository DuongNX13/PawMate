[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [ValidatePattern('^d137-review-photo-[a-z0-9-]{6,40}$')]
  [string] $RunId,
  [int] $PostgresPort = 55447,
  [int] $RedisPort = 56387,
  [Parameter(Mandatory = $true)] [string] $EnvelopePath,
  [Parameter(Mandatory = $true)] [string] $AuthorityPath
)

$ErrorActionPreference = 'Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Requires PowerShell 7.' }
$redisProcess = $null
$proofProcess = $null
$apiExit = $null
$runnerSucceeded = $false
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out = Join-Path $root "output-evidence\security\day137\$RunId"
$runtime = Join-Path $out 'runtime'
$pgData = Join-Path $runtime 'postgres-data'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$initdb = Join-Path $pgRoot 'bin\initdb.exe'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$createdb = Join-Path $pgRoot 'bin\createdb.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$prisma = Join-Path $root 'backend\node_modules\prisma\build\index.js'
$jest = Join-Path $root 'backend\node_modules\jest\bin\jest.js'
$redisServer = Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504\redis-server.exe'
$redisCli = Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504\redis-cli.exe'
$tsx = Join-Path $root 'backend\node_modules\tsx\dist\loader.mjs'
$tsxImport=[Uri]::new($tsx).AbsoluteUri
$apiProof = Join-Path $root 'backend\scripts\day137-review-photo-proof-r27.ts'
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

foreach ($required in @($initdb,$pgCtl,$createdb,$psql,$prisma,$jest,$schema,$postgis,$rescueSchemaParity,$redisServer,$redisCli,$tsx,$apiProof)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Missing Day 137 database-suite prerequisite: $required"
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
if (Get-Listener $RedisPort) { throw "Redis port is already occupied." }
if (Get-Listener $PostgresPort) { throw "Port $PostgresPort is already occupied." }
$budgetModule = Join-Path $root 'backend\scripts\day137-review-photo-budget-r27.mjs'
# Fail closed before credential loading or any infrastructure startup.
& node $budgetModule preflight $EnvelopePath $AuthorityPath
if ($LASTEXITCODE -ne 0) { throw 'Fresh authority, hashes or budget preflight failed.' }
# Actual validation, not typecheck, before DB startup.
$configPreflight = Join-Path $root 'backend\scripts\day137-effective-config-preflight-r20.ts'
$preflightRoot = Split-Path -Parent $EnvelopePath
Push-Location (Join-Path $root 'backend')
try {
  & node --import $tsxImport $configPreflight $dbUrl "redis://127.0.0.1:$RedisPort" `
    1> (Join-Path $preflightRoot 'effective-config-r27.stdout.log') `
    2> (Join-Path $preflightRoot 'effective-config-r27.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw 'Effective production config failed; no infrastructure started.' }
} finally { Pop-Location }
# Only the validated execution opens a clock; local config checks spend none.
& node $budgetModule start $EnvelopePath $AuthorityPath
if ($LASTEXITCODE -ne 0) { throw 'Fresh execution budget initialization failed.' }
$budgetStatePath = Join-Path (Split-Path -Parent $EnvelopePath) 'request-budget.json'
if (-not (Test-Path -LiteralPath $budgetStatePath)) { throw 'Missing initialized R27 budget.' }
$budget = Get-Content -LiteralPath $budgetStatePath -Raw -Encoding UTF8 | ConvertFrom-Json
if ([DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() -ge ($budget.deadlineMs - 300000)) { throw 'Envelope expired; no runtime start.' }
[IO.Directory]::CreateDirectory($pgData) | Out-Null

$started = $false
$cleanup = [ordered]@{
  processOwned = $false
  postgresStopped = $false
  portReleased = $false
  dataRemoved = $false
  redisStopped = $false
  redisPortReleased = $false
}

try {
  & $initdb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C `
    1> (Join-Path $runtime 'initdb.stdout.log') `
    2> (Join-Path $runtime 'initdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "initdb failed: $LASTEXITCODE" }

  # Match the UTC timestamp contract; initdb otherwise inherits Windows +07.
  $startArgs = "-D `"$pgData`" -l `"$(Join-Path $runtime 'postgres.log')`" -o `"-h 127.0.0.1 -p $PostgresPort -c timezone=UTC`" -w start"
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

  $zone = (& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -At -v ON_ERROR_STOP=1 -c 'SHOW timezone;') -join ''
  if ($LASTEXITCODE -ne 0 -or $zone.Trim() -ne 'UTC') { throw 'Owned database UTC precondition failed.' }
  Write-JsonUtf8 (Join-Path $out 'database-timezone.json') @{runId=$RunId;timezone=$zone.Trim();scope='owned disposable instance only';nativeExit=0}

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

  $redisProcess = Start-Process -FilePath $redisServer -ArgumentList @('--bind','127.0.0.1','--port',"$RedisPort",'--save','""','--appendonly','no') -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'redis.stdout.log') -RedirectStandardError (Join-Path $runtime 'redis.stderr.log')
  $redisStartTime = $redisProcess.StartTime
  $redisReady = $false
  for ($i=0; $i -lt 60; $i++) {
    if ($redisProcess.HasExited) { break }
    if ((& $redisCli -h 127.0.0.1 -p $RedisPort ping 2>$null) -eq 'PONG') { $redisReady=$true; break }
    Start-Sleep -Milliseconds 200
  }
  if (-not $redisReady) { throw 'Redis readiness failed.' }
  $rl = Get-Listener $RedisPort
  if (-not $rl -or $rl.OwningProcess -ne $redisProcess.Id) { throw 'Redis process ownership mismatch.' }
  Write-JsonUtf8 (Join-Path $out 'process-ownership.json') @{postgres=@{pid=$live.ProcessId;creationDate=$live.CreationDate;commandLine=$live.CommandLine;data=$pgData;port=$PostgresPort;executable=$expectedExe};redis=@{pid=$redisProcess.Id;startTime=$redisStartTime.ToString('o');port=$RedisPort;executable=$redisServer}}

  $keys = @(
    'DATABASE_URL',
    'REDIS_URL',
    'DAY137_RUN_ID',
    'DAY137_EVIDENCE_ROOT',
    'DAY137_ENVELOPE_PATH',
    'DAY137_UNAVAILABLE_DB_PORT',
    'PAWMATE_DAY70_DB_INTEGRATION',
    'PAWMATE_DAY70_TEST_DATABASE_URL',
    'PAWMATE_RESCUE_DB_INTEGRATION',
    'PAWMATE_RESCUE_TEST_DATABASE_URL'
  )
  $old = @{}
  foreach ($key in $keys) { $old[$key] = [Environment]::GetEnvironmentVariable($key, 'Process') }
  try {
    $env:DATABASE_URL = $dbUrl
    $env:REDIS_URL = "redis://127.0.0.1:$RedisPort"
    $env:DAY137_RUN_ID = $RunId
    $env:DAY137_EVIDENCE_ROOT = $out
    $env:DAY137_ENVELOPE_PATH = $EnvelopePath
    if (Get-Listener 55448) { throw 'Unavailable-DB test port is occupied; no negative fixture created.' }
    $env:DAY137_UNAVAILABLE_DB_PORT = '55448'
    Push-Location (Join-Path $root 'backend')
    try {
      Write-JsonUtf8 (Join-Path $out 'harness-provenance.json') @{runId=$RunId;capturedAt=[DateTimeOffset]::UtcNow.ToString('o');files=@($apiProof,$PSCommandPath,$schema,$rescueSchemaParity,$budgetModule,(Join-Path $root 'backend\scripts\day137-review-photo-boundary-r27.ts'),(Join-Path $root 'backend\scripts\day137-review-photo-vet-factory-r27.ts'),(Join-Path $root 'scripts\qa\day137\day137-pending-state-recipes-r22.mjs'),(Join-Path $root 'scripts\qa\day137\day137-local-state-oracle-r22.mjs'),(Join-Path $root 'scripts\qa\day137\day137-auth-fixture-reset-r15b.mjs'),(Join-Path $root 'scripts\qa\day137\day137-review-photo-oracle-r27.mjs'),(Join-Path $root 'scripts\qa\day137\close-day137-review-photo-r27.mjs'),$EnvelopePath,$AuthorityPath) | ForEach-Object { @{path=$_.Substring($root.Length+1).Replace('\','/');sha256=(Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLower();bytes=(Get-Item -LiteralPath $_).Length} }}
      $node = (Get-Command node -ErrorAction Stop).Source
      $proofProcess = Start-Process -FilePath $node -ArgumentList @('--import', "`"$tsxImport`"", "`"$apiProof`"") -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'cross-role.stdout.log') -RedirectStandardError (Join-Path $runtime 'cross-role.stderr.log')
      $proofStartTime = $proofProcess.StartTime
      Write-JsonUtf8 (Join-Path $out 'proof-watchdog.json') @{pid=$proofProcess.Id;startTime=$proofStartTime.ToUniversalTime().ToString('o');node=$node;script=$apiProof;directImport=$true;deadlineMs=$budget.deadlineMs}
      $remainingMs = [Math]::Min(1800000, [Math]::Max(1, $budget.deadlineMs - [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() - 120000))
      if (-not $proofProcess.WaitForExit([int]$remainingMs)) {
        $liveProof = Get-CimInstance Win32_Process -Filter "ProcessId=$($proofProcess.Id)"
        if ($liveProof -and [IO.Path]::GetFullPath($liveProof.ExecutablePath) -eq [IO.Path]::GetFullPath($node) -and $proofProcess.StartTime -eq $proofStartTime -and $liveProof.CommandLine.Contains($apiProof)) { Stop-Process -Id $proofProcess.Id -Force }
        throw 'API matrix exceeded locked 30-minute watchdog.'
      }
      $proofProcess.Refresh()
      $apiExit = $proofProcess.ExitCode
      Write-JsonUtf8 (Join-Path $out 'proof-exit.json') @{pid=$proofProcess.Id;exit=$apiExit;endedAt=[DateTimeOffset]::UtcNow.ToString('o');directImport=$true}
      if ($apiExit -ne 0) { throw "Cross-role proof exit $apiExit" }
    } finally {
      Pop-Location
    }
  } finally {
    foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key, $old[$key], 'Process') }
  }

  $runnerSucceeded = $true
} catch {
  Write-JsonUtf8 (Join-Path $out 'runner-first-failure.json') ([ordered]@{
    at = [DateTimeOffset]::UtcNow.ToString('o')
    error = $_.Exception.Message
  })
  # Retain failure, then finish owned cleanup and a rejecting closure.
  $runnerSucceeded = $false
} finally {
  # On any failure stop only the directly owned proof PID before touching fixtures.
  if ($proofProcess -and -not $proofProcess.HasExited) {
    $lp=Get-CimInstance Win32_Process -Filter "ProcessId=$($proofProcess.Id)"
    if (-not $lp -or [IO.Path]::GetFullPath($lp.ExecutablePath) -ne [IO.Path]::GetFullPath($node) -or $proofProcess.StartTime -ne $proofStartTime -or -not $lp.CommandLine.Contains($apiProof)) { throw 'Refusing unowned proof termination.' }
    Stop-Process -Id $proofProcess.Id -Force
    [void]$proofProcess.WaitForExit(10000)
  }
  if ($redisProcess -and -not $redisProcess.HasExited) {
    $rp = Get-CimInstance Win32_Process -Filter "ProcessId=$($redisProcess.Id)"
    if (-not $rp -or [IO.Path]::GetFullPath($rp.ExecutablePath) -ne [IO.Path]::GetFullPath($redisServer) -or $redisProcess.StartTime -ne $redisStartTime -or -not $rp.CommandLine.Contains("$RedisPort")) { throw 'Refusing unowned Redis cleanup.' }
    & $redisCli -h 127.0.0.1 -p $RedisPort shutdown nosave 1> (Join-Path $runtime 'redis-stop.stdout.log') 2> (Join-Path $runtime 'redis-stop.stderr.log')
    [void]$redisProcess.WaitForExit(10000)
  }
  $cleanup.redisStopped = -not $redisProcess -or $redisProcess.HasExited
  $cleanup.redisPortReleased = -not [bool](Get-Listener $RedisPort)
  if ($started) {
    $pl = Get-Listener $PostgresPort
    if ($pl) {
      $pp = Get-CimInstance Win32_Process -Filter "ProcessId=$($pl.OwningProcess)"
      if (-not $pp -or $pp.CreationDate -ne $live.CreationDate -or [IO.Path]::GetFullPath($pp.ExecutablePath) -ne $expectedExe -or -not $pp.CommandLine.Replace('\','/').Contains($pgData.Replace('\','/'), [StringComparison]::OrdinalIgnoreCase)) { throw 'Refusing unowned PostgreSQL cleanup.' }
    }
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

if (-not $cleanup.postgresStopped -or -not $cleanup.portReleased -or -not $cleanup.dataRemoved -or -not $cleanup.redisStopped -or -not $cleanup.redisPortReleased) {
  $runnerSucceeded = $false
}
# Closure is part of this runner, after all producer/process writers terminate.
& node (Join-Path $root 'scripts\qa\day137\close-day137-review-photo-r27.mjs') $RunId $EnvelopePath $PID `
  1> (Join-Path $out 'closure.stdout.log') 2> (Join-Path $out 'closure.stderr.log')
$closureExit = $LASTEXITCODE
Write-JsonUtf8 (Join-Path $out 'closure-exit.json') @{ exit=$closureExit;runnerSucceeded=$runnerSucceeded;at=[DateTimeOffset]::UtcNow.ToString('o') }
if ($closureExit -ne 0 -or -not $runnerSucceeded) {
  $terminalBudget=Get-Content -LiteralPath $budgetStatePath -Raw -Encoding UTF8 | ConvertFrom-Json
  if (-not $terminalBudget.closedAt) { & node $budgetModule close $EnvelopePath CLOSURE_FAILED }
  exit 1
}
# The closer process and its redirected streams are now closed. Capture freeze
# output in memory: never create a new writer inside either frozen directory.
$freezeOutput = & node (Join-Path $root 'scripts\qa\day137\close-day137-review-photo-r27.mjs') freeze $RunId $EnvelopePath 2>&1
$freezeExit = $LASTEXITCODE
if ($freezeExit -ne 0) { $freezeOutput | Write-Output; exit 1 }
$freezeOutput | Write-Output
exit 0
