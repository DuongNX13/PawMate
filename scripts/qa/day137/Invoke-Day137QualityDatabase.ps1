[CmdletBinding()]
param(
  [Parameter(Mandatory)][ValidatePattern('^[a-z0-9-]{5,50}$')][string]$RunId,
  [int]$PostgresPort=55447,
  [int]$RedisPort=56387,
  [string]$Node='C:/Users/duongnx/AppData/Local/Programs/OpenClawCLI/node.exe',
  [switch]$LibraryOnly
)
$ErrorActionPreference='Stop'
if ($PSVersionTable.PSVersion.Major -lt 7) { throw 'Requires PowerShell7' }
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$out=Join-Path $root "output-evidence/security/day137/d137-full-closure-20261007/$RunId"
$runtime=Join-Path $out 'runtime'
$data=Join-Path $runtime 'postgres-data'
$pg=Join-Path $root 'output-evidence/day66/portable-postgres/pgsql/bin'
$redis=Join-Path $root 'output-evidence/day67/portable-redis/redis-3.0.504'
$pgExe=Join-Path $pg 'postgres.exe'; $redisExe=Join-Path $redis 'redis-server.exe'
$prisma=Join-Path $root 'backend/node_modules/prisma/build/index.js'
$jest=Join-Path $root 'backend/node_modules/jest/bin/jest.js'
$schema=Join-Path $root 'backend/prisma/schema.prisma'
$pgProcess=$null; $redisProcess=$null; $identities=@{}; $failure=$null; $testExit=$null
function Save($name,$value) {
  [IO.File]::WriteAllText((Join-Path $out $name),($value|ConvertTo-Json -Depth 12)+"`n",[Text.UTF8Encoding]::new($false))
}
function Listener([int]$port) { @(Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue) }
function QuotedArgs($items) { ($items|ForEach-Object { '"'+([string]$_).Replace('"','\"')+'"' }) -join ' ' }
function Owned($process,$expected,$pathFragment) {
  $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)"
  if (-not $live -or [IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath($expected) -or $process.StartTime.ToUniversalTime().ToString('o') -ne $identities[$process.Id].startTime -or -not $live.CommandLine.Replace('\','/').Contains($pathFragment.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)) { throw 'Process ownership mismatch; do not stop it' }
  return $live
}
function Register($process,$exe,$fragment) {
  $identities[$process.Id]=@{pid=$process.Id;startTime=$process.StartTime.ToUniversalTime().ToString('o');executable=$exe;scope=$fragment}
  $live=Owned $process $exe $fragment
  $identities[$process.Id].commandLine=$live.CommandLine
  Save 'process-ownership.json' @{runId=$RunId;identities=@($identities.Values)}
}
function ProcessTreeSnapshot($process) {
  $all=@(Get-CimInstance Win32_Process)
  $owner=@($all|Where-Object ProcessId -eq $process.Id)
  # CIM timestamps retain microseconds; .NET retains 100ns ticks. Permit only
  # the discarded sub-microsecond digits, not a different process start.
  if ($owner.Count -ne 1 -or [Math]::Abs($owner[0].CreationDate.ToUniversalTime().Ticks-$process.StartTime.ToUniversalTime().Ticks) -gt 9) { throw 'Tree root identity mismatch' }
  $tree=@($owner[0]); $seen=@{}; $seen[$process.Id]=$true
  do {
    $added=0
    foreach ($p in $all) {
      if (-not $seen.ContainsKey([int]$p.ProcessId) -and $seen.ContainsKey([int]$p.ParentProcessId)) {
        $parent=$tree|Where-Object ProcessId -eq $p.ParentProcessId|Select-Object -First 1
        if ($p.CreationDate -lt $parent.CreationDate) { continue } # recycled parent PID, not a descendant
        if (-not $p.ExecutablePath -or -not $p.CommandLine) { throw 'Missing descendant identity; refuse cleanup' }
        $tree+=$p; $seen[[int]$p.ProcessId]=$true; $added++
      }
    }
  } while ($added)
  @($tree|ForEach-Object {@{pid=[int]$_.ProcessId;parentPid=[int]$_.ParentProcessId;startTime=$_.CreationDate.ToUniversalTime().ToString('o');executable=$_.ExecutablePath;commandLine=$_.CommandLine}})
}
function WaitOwnedTreeGone($tree,[int]$timeoutMs=10000) {
  $clock=[Diagnostics.Stopwatch]::StartNew()
  do {
    $live=@()
    foreach ($id in $tree) {
      $p=Get-CimInstance Win32_Process -Filter "ProcessId=$($id.pid)"
      if ($p -and $p.CreationDate.ToUniversalTime().ToString('o') -eq $id.startTime) { $live+=$id }
    }
    if (-not $live.Count) { return }
    Start-Sleep -Milliseconds 100
  } while ($clock.ElapsedMilliseconds -lt $timeoutMs)
  throw "Owned descendants still writing: $($live.pid -join ',')"
}
function StopOwnedTree($process,$exe,$fragment) {
  $null=Owned $process $exe $fragment
  $tree=@(ProcessTreeSnapshot $process)
  # Kill(true) contains the current descendants while the verified root is
  # still alive; stopping only initdb leaves its bootstrap postgres writer.
  $process.Kill($true)
  WaitOwnedTreeGone $tree
  return ,$tree
}
function Native($id,$exe,$arguments,[int]$timeout=30000) {
  $started=[DateTimeOffset]::UtcNow.ToString('o')
  $p=Start-Process -FilePath $exe -ArgumentList (QuotedArgs $arguments) -WorkingDirectory (Join-Path $root 'backend') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out "$id.stdout.log") -RedirectStandardError (Join-Path $out "$id.stderr.log")
  # Short commands may already have exited before a CIM query. Identity is
  # captured now; live executable/command-line proof is mandatory if stopped.
  $identities[$p.Id]=@{pid=$p.Id;startTime=$p.StartTime.ToUniversalTime().ToString('o');executable=$exe;scope=([string]$arguments[0])}
  $timedOut=-not $p.WaitForExit($timeout)
  if ($timedOut) { $tree=StopOwnedTree $p $exe ([string]$arguments[0]); Save "$id.timeout-tree.json" @{identities=$tree;allGone=$true}; $null=$p.WaitForExit(10000) }
  $p.Refresh()
  Save "$id.command.json" @{id=$id;executable=$exe;args=$arguments;startedAt=$started;endedAt=[DateTimeOffset]::UtcNow.ToString('o');pid=$p.Id;exitCode=$p.ExitCode;timedOut=$timedOut}
  if ($timedOut) { throw "$id timed out" }
  if ($p.ExitCode -ne 0) { throw "$id exit $($p.ExitCode)" }
}
if ($LibraryOnly) { return }
foreach ($required in @($Node,$pgExe,$redisExe,$prisma,$jest,$schema,(Join-Path $pg 'initdb.exe'),(Join-Path $pg 'psql.exe'))) { if (-not (Test-Path -LiteralPath $required)) { throw 'Missing local prerequisite' } }
if ($PostgresPort -eq $RedisPort -or $PostgresPort -lt 1024 -or $PostgresPort -gt 65535 -or $RedisPort -lt 1024 -or $RedisPort -gt 65535) { throw 'Invalid ports' }
if (Test-Path -LiteralPath $out) { throw 'Fresh exclusive run required' }
if ((Listener $PostgresPort).Count -or (Listener $RedisPort).Count) { throw 'Port occupied; do not stop another process' }
$null=[IO.Directory]::CreateDirectory($runtime)
$old=@{}; $keys=@('DATABASE_URL','REDIS_URL','PAWMATE_DAY70_DB_INTEGRATION','PAWMATE_DAY70_TEST_DATABASE_URL','PAWMATE_RESCUE_DB_INTEGRATION','PAWMATE_RESCUE_TEST_DATABASE_URL')
foreach ($key in $keys) { $old[$key]=[Environment]::GetEnvironmentVariable($key,'Process') }
$dbUrl="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
Save 'scope.json' @{runId=$RunId;startedAt=[DateTimeOffset]::UtcNow.ToString('o');postgresPort=$PostgresPort;redisPort=$RedisPort;data=$data;cloudCalls=0;fullDay137Acceptance=$false;restore='fresh owned instance only; do not change shared env or server'}
try {
  Native initdb (Join-Path $pg 'initdb.exe') @('-D',$data,'-U','pawmate','-A','trust','--encoding=UTF8','--locale=C')
  $pgProcess=Start-Process -FilePath $pgExe -ArgumentList (QuotedArgs @('-D',$data,'-h','127.0.0.1','-p',"$PostgresPort",'-c','timezone=UTC')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'postgres.stdout.log') -RedirectStandardError (Join-Path $out 'postgres.stderr.log')
  Register $pgProcess $pgExe $data
  $ready=$false
  for ($i=0;$i -lt 150;$i++) { if ($pgProcess.HasExited) { break }; $l=Listener $PostgresPort; if ($l.Count -and $l[0].OwningProcess -eq $pgProcess.Id) { $ready=$true;break }; Start-Sleep -Milliseconds 200 }
  if (-not $ready) { throw 'Owned PostgreSQL not ready within30s' }
  Native createdb (Join-Path $pg 'createdb.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','pawmate')
  $base=@('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d','pawmate','-v','ON_ERROR_STOP=1')
  Native postgis (Join-Path $pg 'psql.exe') ($base+@('-c','CREATE EXTENSION postgis;'))
  $env:DATABASE_URL=$dbUrl; $env:REDIS_URL="redis://127.0.0.1:$RedisPort"
  Native schema $Node @($prisma,'db','push','--schema',$schema,'--skip-generate')
  Native postgis-index (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'backend/prisma/sql/day1_postgis_patch.sql')))
  Native schema-parity (Join-Path $pg 'psql.exe') ($base+@('-f',(Join-Path $root 'scripts/qa/day134/day134-local-schema-parity.sql')))
  Native timezone (Join-Path $pg 'psql.exe') ($base+@('-At','-c','SHOW timezone;'))
  if ((Get-Content -LiteralPath (Join-Path $out 'timezone.stdout.log') -Raw).Trim() -ne 'UTC') { throw 'Database notUTC' }
  $redisProcess=Start-Process -FilePath $redisExe -ArgumentList (QuotedArgs @('--bind','127.0.0.1','--port',"$RedisPort",'--save','','--appendonly','no')) -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $out 'redis.stdout.log') -RedirectStandardError (Join-Path $out 'redis.stderr.log')
  Register $redisProcess $redisExe "$RedisPort"
  $ready=$false
  for ($i=0;$i -lt 60;$i++) { if ($redisProcess.HasExited) { break }; $l=Listener $RedisPort; if ($l.Count -and $l[0].OwningProcess -eq $redisProcess.Id) { $ready=$true;break }; Start-Sleep -Milliseconds 200 }
  if (-not $ready) { throw 'Owned Redis not ready' }
  Native redis-ping (Join-Path $redis 'redis-cli.exe') @('-h','127.0.0.1','-p',"$RedisPort",'ping')
  if ((Get-Content -LiteralPath (Join-Path $out 'redis-ping.stdout.log') -Raw).Trim() -ne 'PONG') { throw 'Redis PING failed' }
  $env:PAWMATE_DAY70_DB_INTEGRATION='1'; $env:PAWMATE_RESCUE_DB_INTEGRATION='1'; $env:PAWMATE_DAY70_TEST_DATABASE_URL=$dbUrl; $env:PAWMATE_RESCUE_TEST_DATABASE_URL=$dbUrl
  Native db4 $Node @($jest,'--config','jest.config.cjs','--runInBand','--json','--outputFile',(Join-Path $out 'db4-jest.json'),'tests/day70.prisma-transaction.integration.test.ts','tests/rescue.persistence.integration.test.ts','tests/rescue.day36.persistence.integration.test.ts','tests/rescue.read.persistence.integration.test.ts') 120000
  $j=Get-Content -LiteralPath (Join-Path $out 'db4-jest.json') -Raw -Encoding UTF8|ConvertFrom-Json
  if ($j.numPassedTestSuites -ne 4 -or $j.numPassedTests -ne 10 -or $j.numPendingTests -ne 0 -or -not $j.success) { throw 'MandatoryDB4 missing/failed/skipped' }
  Native full-coverage $Node @($jest,'--config','jest.config.cjs','--runInBand','--coverage','--coverageReporters','json','--coverageReporters','json-summary','--coverageReporters','text','--coverageDirectory',(Join-Path $out 'coverage'),'--json','--outputFile',(Join-Path $out 'full-jest.json')) 120000
  $testExit=0
} catch {
  $failure=$_.Exception.Message
  Save 'first-failure.json' @{at=[DateTimeOffset]::UtcNow.ToString('o');error=$failure}
} finally {
  foreach ($key in $keys) { [Environment]::SetEnvironmentVariable($key,$old[$key],'Process') }
  $issues=@()
  foreach ($entry in @(@{process=$redisProcess;exe=$redisExe;fragment="$RedisPort"},@{process=$pgProcess;exe=$pgExe;fragment=$data})) {
    try { if ($entry.process -and -not $entry.process.HasExited) { $tree=StopOwnedTree $entry.process $entry.exe $entry.fragment; Save "$($entry.process.Id).cleanup-tree.json" @{identities=$tree;allGone=$true} } } catch { $issues+=$_.Exception.Message }
  }
  $writers=@(Get-CimInstance Win32_Process|Where-Object { $_.ProcessId -ne $PID -and $_.CommandLine -and $_.CommandLine.Replace('\','/').Contains($runtime.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase) })
  if ($writers.Count) { $issues+='Owned runtime writer remains; preserve data' }
  $logFiles=@(Get-ChildItem -LiteralPath $out -File -Filter '*.log')
  $before=@{}; foreach ($f in $logFiles) { $before[$f.FullName]=(Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash }
  Start-Sleep -Milliseconds 1000
  foreach ($f in $logFiles) { if ($before[$f.FullName] -ne (Get-FileHash -LiteralPath $f.FullName -Algorithm SHA256).Hash) { $issues+='Log changed after owned tree stopped' } }
  $pgGone= -not (Listener $PostgresPort).Count; $redisGone= -not (Listener $RedisPort).Count
  $dataRemoved= -not (Test-Path -LiteralPath $data)
  if (-not $issues.Count -and $pgGone -and $redisGone -and -not ($pgProcess -and -not $pgProcess.HasExited) -and (Test-Path -LiteralPath $data)) {
    $resolved=[IO.Path]::GetFullPath((Resolve-Path -LiteralPath $data).Path)
    $expected=[IO.Path]::GetFullPath($data); $boundary=[IO.Path]::GetFullPath($runtime)+[IO.Path]::DirectorySeparatorChar
    if ($resolved -ne $expected -or -not $resolved.StartsWith($boundary,[StringComparison]::OrdinalIgnoreCase)) { $issues+='Unsafe cleanup path' } else { Remove-Item -LiteralPath $resolved -Recurse -Force; $dataRemoved= -not (Test-Path -LiteralPath $resolved) }
  }
  Save 'cleanup-validation.json' @{verdict=$(if (-not $issues.Count -and $pgGone -and $redisGone -and $dataRemoved) {'PASS_OWNED_LOCAL_CLEANUP'}else{'FAIL'});postgresPortReleased=$pgGone;redisPortReleased=$redisGone;dataRemoved=$dataRemoved;writerCount=$writers.Count;stableLogs=$issues.Count -eq 0;issues=$issues;capturedAt=[DateTimeOffset]::UtcNow.ToString('o')}
}
if ($failure -or $issues.Count -or -not $pgGone -or -not $redisGone -or -not $dataRemoved) { exit 1 }
exit 0
