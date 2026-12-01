[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^d137-final-provider-[a-z0-9-]{6,32}$')][string]$RunId,
  [Parameter(Mandatory=$true)][string]$EnvelopePath,
  [int]$PostgresPort=55449,
  [int]$RedisPort=56389,
  [switch]$PreflightOnly
)
$ErrorActionPreference='Stop'
if($PSVersionTable.PSVersion.Major -lt 7){throw 'PowerShell 7 required.'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$out=Join-Path $root "output-evidence/security/day137/$RunId"
$runtime=Join-Path $out 'runtime'
$data=Join-Path $runtime 'postgres-data'
$control=Split-Path -Parent $EnvelopePath
$backend=Join-Path $root 'backend'
$pg=Join-Path $root 'output-evidence/day66/portable-postgres/pgsql/bin'
$redis=Join-Path $root 'output-evidence/day67/portable-redis/redis-3.0.504'
$node=(Get-Command node -ErrorAction Stop).Source
$producer=Join-Path $backend 'scripts/day137-final-provider-proof-r26.ts'
$budget=Join-Path $root 'scripts/qa/day137/day137-provider-budget-r26.mjs'
$tsx=Join-Path $backend 'node_modules/tsx/dist/cli.mjs'
$tsxLoader=Join-Path $backend 'node_modules/tsx/dist/loader.mjs'
$tsxImport=[Uri]::new($tsxLoader).AbsoluteUri
$schema=Join-Path $backend 'prisma/schema.prisma'
$db="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$rp=$null; $api=$null; $pgStarted=$false; $apiExit=$null
function Json([string]$p,$v){[IO.File]::WriteAllText($p,($v|ConvertTo-Json -Depth 16)+"`n",[Text.UTF8Encoding]::new($false))}
function Listener([int]$p){Get-NetTCPConnection -State Listen -LocalPort $p -ErrorAction SilentlyContinue|Select-Object -First 1}
function Native([string]$exe,[string[]]$argv,[string]$name){
  $quoted=@($argv|ForEach-Object{'"'+$_.Replace('"','\"')+'"'})
  $proc=Start-Process -FilePath $exe -ArgumentList $quoted -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime "$name.stdout.log") -RedirectStandardError (Join-Path $runtime "$name.stderr.log")
  $procStart=$proc.StartTime
  if(-not $proc.WaitForExit(30000)){
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($proc.Id)"
    $fresh=Get-Process -Id $proc.Id -ErrorAction SilentlyContinue
    if($live -and $fresh -and $fresh.StartTime -eq $procStart -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($exe)){Stop-Process -Id $proc.Id -Force}
    throw "$name native process exceeded 30 seconds"
  }
  $proc.Refresh(); $code=$proc.ExitCode
  if($code -ne 0){throw "$name exit $code"}
}
& $node $budget preflight $EnvelopePath
if($LASTEXITCODE -ne 0){throw 'Fresh exact authority/provenance required; no clock, process or provider request started.'}
if($PreflightOnly){return}
foreach($p in @($producer,$budget,$tsx,$tsxLoader,$schema,(Join-Path $pg 'initdb.exe'),(Join-Path $pg 'pg_ctl.exe'),(Join-Path $redis 'redis-server.exe'))){if(-not(Test-Path -LiteralPath $p)){throw "Missing prerequisite: $p"}}
if(Test-Path -LiteralPath $out){throw 'Fresh run ID required.'}
if((Listener $PostgresPort) -or (Listener $RedisPort)){throw 'Target local port occupied; do not stop unrelated process.'}
$actualData=[IO.Path]::GetFullPath($data)
$actualRuntime=[IO.Path]::GetFullPath($runtime)
if(-not $actualData.StartsWith($actualRuntime+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Unsafe data path.'}
$envContract=Get-Content -LiteralPath $EnvelopePath -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
if($envContract.runId -ne $RunId){throw 'Contract/run identity mismatch.'}
if(-not $envContract.parentContract){throw 'New execution requires one frozen parent contract; legacy standalone clocks cannot execute.'}
if($envContract.authorityStatus -ne 'APPROVED_EXACT_SCOPE'){throw 'Remote Auth authority still pending; no clock or infrastructure started.'}
# Execute effective config check before starting any infrastructure.
Push-Location $backend
try{
  & $node $tsx (Join-Path $backend 'scripts/day137-effective-config-preflight-r20.ts') $db "redis://127.0.0.1:$RedisPort" 1> (Join-Path $control 'effective-config.stdout.log') 2> (Join-Path $control 'effective-config.stderr.log')
  if($LASTEXITCODE -ne 0){throw 'Effective native configuration failed.'}
}finally{Pop-Location}
& $node $budget start $EnvelopePath 1> (Join-Path $control 'budget-start.stdout.log') 2> (Join-Path $control 'budget-start.stderr.log')
if($LASTEXITCODE -ne 0){throw 'Envelope initialization failed; do not retry/reset.'}
$b=Get-Content -LiteralPath (Join-Path $control 'request-budget.json') -Raw -Encoding UTF8|ConvertFrom-Json -DateKind String
if($b.closedAt -or $b.total -ne 0 -or -not $b.parentDeadlineMs -or $b.deadlineMs -ne [Math]::Min(([DateTimeOffset]::Parse($b.startedAt).ToUnixTimeMilliseconds()+3600000),$b.parentDeadlineMs)){throw 'Only a fresh parent-clipped clock can start; recovery or reset forbidden.'}
[IO.Directory]::CreateDirectory($runtime)|Out-Null
$cleanup=[ordered]@{processOwned=$false;postgresStopped=$false;portReleased=$false;dataRemoved=$false;redisStopped=$false;redisPortReleased=$false}
$keys=@('DATABASE_URL','REDIS_URL','DAY137_RUN_ID','DAY137_EVIDENCE_ROOT','DAY137_ENVELOPE_PATH')
$old=@{}; foreach($k in $keys){$old[$k]=[Environment]::GetEnvironmentVariable($k,'Process')}
try{
  Native (Join-Path $pg 'initdb.exe') @('-D',$data,'-U','pawmate','-A','trust','--encoding=UTF8','--locale=C') 'initdb'
  Native (Join-Path $pg 'pg_ctl.exe') @('-D',$data,'-l',(Join-Path $runtime 'postgres.log'),'-o',"-h 127.0.0.1 -p $PostgresPort -c timezone=UTC",'-w','start') 'postgres-start'
  $pgStarted=$true
  $listener=Listener $PostgresPort; if(-not $listener){throw 'Postgres not listening.'}
  $pp=Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if(-not $pp -or [IO.Path]::GetFullPath($pp.ExecutablePath) -ne [IO.Path]::GetFullPath((Join-Path $pg 'postgres.exe')) -or -not $pp.CommandLine.Replace([char]92,[char]47).Contains($data.Replace([char]92,[char]47))){throw 'Unproven PostgreSQL ownership.'}
  $cleanup.processOwned=$true
  Native (Join-Path $pg 'createdb.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','pawmate') 'createdb'
  Native (Join-Path $pg 'psql.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d','pawmate','-v','ON_ERROR_STOP=1','-c','CREATE EXTENSION postgis;') 'postgis'
  $env:DATABASE_URL=$db; $env:REDIS_URL="redis://127.0.0.1:$RedisPort"
  Push-Location $backend
  try{Native $node @((Join-Path $backend 'node_modules/prisma/build/index.js'),'db','push','--schema',$schema,'--skip-generate') 'schema'}finally{Pop-Location}
  foreach($p in @((Join-Path $backend 'prisma/sql/day1_postgis_patch.sql'),(Join-Path $root 'scripts/qa/day134/day134-local-schema-parity.sql'))){Native (Join-Path $pg 'psql.exe') @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d','pawmate','-v','ON_ERROR_STOP=1','-f',$p) ([IO.Path]::GetFileNameWithoutExtension($p))}
  $rp=Start-Process -FilePath (Join-Path $redis 'redis-server.exe') -ArgumentList @('--bind','127.0.0.1','--port',"$RedisPort",'--save','""','--appendonly','no') -WorkingDirectory $runtime -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'redis.stdout.log') -RedirectStandardError (Join-Path $runtime 'redis.stderr.log')
  $redisStart=$rp.StartTime
  $ready=$false
  for($i=0;$i -lt 60;$i++){if($rp.HasExited){break}; if((& (Join-Path $redis 'redis-cli.exe') -h 127.0.0.1 -p $RedisPort ping 2>$null) -eq 'PONG'){$ready=$true;break};Start-Sleep -Milliseconds 200}
  if(-not $ready -or (Listener $RedisPort).OwningProcess -ne $rp.Id){throw 'Redis readiness/ownership failed.'}
  Json (Join-Path $out 'process-ownership.json') @{postgres=@{pid=$pp.ProcessId;creationDate=$pp.CreationDate.ToUniversalTime().ToString('o');commandLine=$pp.CommandLine;data=$data;executable=(Join-Path $pg 'postgres.exe');port=$PostgresPort};redis=@{pid=$rp.Id;startTime=$redisStart.ToUniversalTime().ToString('o');commandLine=(Get-CimInstance Win32_Process -Filter "ProcessId=$($rp.Id)").CommandLine;port=$RedisPort;executable=(Join-Path $redis 'redis-server.exe')}}
  $env:DAY137_RUN_ID=$RunId; $env:DAY137_EVIDENCE_ROOT=$out; $env:DAY137_ENVELOPE_PATH=$EnvelopePath
  Json (Join-Path $out 'harness-provenance.json') @{runId=$RunId;capturedAt=(Get-Date).ToUniversalTime().ToString('o');files=@($producer,$PSCommandPath,$schema,$budget,$tsxLoader,(Join-Path $backend 'scripts/day137-provider-cleanup-r26.mjs'),(Join-Path $root 'scripts/qa/day137/day137-final-provider-oracle-r24c.mjs'),(Join-Path $root 'scripts/qa/day137/day137-sql-timestamp-r24c.mjs'),(Join-Path $backend 'scripts/day137-final-provider-boundary-r24.mjs'),$EnvelopePath)|ForEach-Object{@{path=$_.Substring($root.Length+1).Replace([char]92,[char]47);bytes=(Get-Item -LiteralPath $_).Length;sha256=(Get-FileHash -LiteralPath $_ -Algorithm SHA256).Hash.ToLower()}}}
  # Direct registration keeps the producer in the PID captured by Start-Process.
  # The legacy CLI had a separate wrapper PID; no universal orphan claim is made.
  $api=Start-Process -FilePath $node -ArgumentList @('--import',"`"$tsxImport`"","`"$producer`"") -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'api.stdout.log') -RedirectStandardError (Join-Path $runtime 'api.stderr.log')
  $apiStart=$api.StartTime
  $remaining=[Math]::Max(1,$b.deadlineMs-[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()-300000)
  if(-not $api.WaitForExit([int]$remaining)){throw 'API watchdog deadline; preserve failure and ownership cleanup.'}
  $api.Refresh(); $apiExit=$api.ExitCode
  Json (Join-Path $out 'runner-result.json') @{runId=$RunId;apiExit=$apiExit;producerPid=$api.Id;producerStartTime=$apiStart.ToUniversalTime().ToString('o');finishedAt=(Get-Date).ToUniversalTime().ToString('o')}
  if($apiExit -ne 0){throw "Native provider producer exit $apiExit"}
}catch{Json (Join-Path $out 'runner-first-failure.json') @{at=(Get-Date).ToUniversalTime().ToString('o');error=$_.Exception.Message};throw}
finally{
  if($api -and -not $api.HasExited){
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($api.Id)"
    $fresh=Get-Process -Id $api.Id -ErrorAction SilentlyContinue
    if($live -and $fresh -and $fresh.StartTime -eq $apiStart -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($node) -and $live.CommandLine.Contains($producer)){Stop-Process -Id $api.Id -Force;[void]$api.WaitForExit(5000)}else{throw 'Refuse unowned API stop.'}
  }
  foreach($k in $keys){[Environment]::SetEnvironmentVariable($k,$old[$k],'Process')}
  if($rp -and -not $rp.HasExited){
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($rp.Id)"
    if(-not $live -or $rp.StartTime -ne $redisStart -or [IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath((Join-Path $redis 'redis-server.exe')) -or -not $live.CommandLine.Contains("$RedisPort")){throw 'Refuse unowned Redis stop.'}
    & (Join-Path $redis 'redis-cli.exe') -h 127.0.0.1 -p $RedisPort shutdown nosave 1> (Join-Path $runtime 'redis-stop.stdout.log') 2> (Join-Path $runtime 'redis-stop.stderr.log');[void]$rp.WaitForExit(10000)
  }
  $cleanup.redisStopped=-not $rp -or $rp.HasExited; $cleanup.redisPortReleased=-not [bool](Listener $RedisPort)
  if($pgStarted -and $cleanup.processOwned){Native (Join-Path $pg 'pg_ctl.exe') @('-D',$data,'-m','immediate','-w','stop') 'postgres-stop';$cleanup.postgresStopped=$true}
  $cleanup.portReleased=-not [bool](Listener $PostgresPort)
  if($cleanup.postgresStopped -and $cleanup.portReleased -and (Test-Path -LiteralPath $data)){
    $resolved=[IO.Path]::GetFullPath((Resolve-Path -LiteralPath $data).Path)
    if($resolved -ne $actualData -or -not $resolved.StartsWith($actualRuntime+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Refuse unsafe recursive delete.'}
    Remove-Item -LiteralPath $resolved -Recurse -Force
    $cleanup.dataRemoved=-not(Test-Path -LiteralPath $resolved)
  }
  Json (Join-Path $out 'cleanup.json') $cleanup
}
if(@($cleanup.Values|Where-Object{-not $_}).Count){throw 'Cleanup unproven.'}
# Close immediately, not after manual transcript review. External command logs
# are outside the frozen proof root until this script has exited.
& $node (Join-Path $root 'scripts/qa/day137/close-day137-final-provider-r26.mjs') $RunId $EnvelopePath
if($LASTEXITCODE -ne 0){throw 'Acceptance closure failed; never rewrite to PASS.'}
