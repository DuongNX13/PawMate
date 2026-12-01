[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^d132-[a-z0-9-]{8,60}$')][string]$RunId,
  [int]$PostgresPort=55432,
  [int]$RedisPort=56379
)

$ErrorActionPreference='Stop'
if($PSVersionTable.PSVersion.Major -lt 7){throw 'Day 132 live harness requires PowerShell 7+ for reliable Start-Process ExitCode observation.'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out=Join-Path $root "output-evidence\security\day-132\$RunId"
$runtime=Join-Path $out 'runtime'
$pgData=Join-Path $runtime 'postgres-data'
$pgRoot=Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$redisRoot=Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504'
$pgCtl=Join-Path $pgRoot 'bin\pg_ctl.exe'
$initDb=Join-Path $pgRoot 'bin\initdb.exe'
$createdb=Join-Path $pgRoot 'bin\createdb.exe'
$psql=Join-Path $pgRoot 'bin\psql.exe'
$redisServer=Join-Path $redisRoot 'redis-server.exe'
$redisCli=Join-Path $redisRoot 'redis-cli.exe'
$prismaCli=Join-Path $root 'backend\node_modules\prisma\build\index.js'
$schema=Join-Path $root 'backend\prisma\schema.prisma'
$postgis=Join-Path $root 'backend\prisma\sql\day1_postgis_patch.sql'
$runner=Join-Path $root 'backend\scripts\day132-prelaunch-live.ts'
$auth=Join-Path $root 'docs\qa\security\day132\DAY132_PRELAUNCH_MAIN_AUTHORIZATION_20260925.json'
$dbUrl="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$redisUrl="redis://127.0.0.1:$RedisPort"
$pgStarted=$false
$redisProcess=$null
$runnerExit=999
$cleanup=@{postgresStopped=$false;redisStopped=$false;portsReleased=$false;localDatabaseDeleted=$false;runtimePreserved=$true}

function Save-Json([string]$path,$value) {
  [IO.File]::WriteAllText($path,"$($value | ConvertTo-Json -Depth 12)`n",[Text.UTF8Encoding]::new($false))
}
function Listener([int]$port) {
  Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -First 1
}
function Invoke-PgCtl([string]$arguments,[string]$stdout,[string]$stderr) {
  $process=Start-Process -FilePath $pgCtl -ArgumentList $arguments -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  if(-not $process.WaitForExit(30000)) {
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)" -ErrorAction SilentlyContinue
    if($live -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($pgCtl)){Stop-Process -Id $process.Id -Force}
    throw 'pg_ctl exceeded 30-second watchdog'
  }
  $process.Refresh()
  return $process.ExitCode
}
function Owned-Process([int]$ProcessId,[string]$prefix,[string]$runMarker) {
  $p=Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction SilentlyContinue
  if (-not $p) { throw "Owned process $ProcessId disappeared" }
  $exe=[IO.Path]::GetFullPath($p.ExecutablePath)
  $base=[IO.Path]::GetFullPath($prefix)
  if (-not $exe.StartsWith($base,[StringComparison]::OrdinalIgnoreCase)) { throw "Process $ProcessId executable ownership mismatch" }
  if ($runMarker -and -not $p.CommandLine.Replace('\','/').Contains($runMarker.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)) { throw "Process $ProcessId run-marker mismatch" }
  return $p
}

foreach($path in @($pgCtl,$initDb,$createdb,$psql,$redisServer,$redisCli,$prismaCli,$schema,$postgis,$runner,$auth)) {
  if(-not(Test-Path -LiteralPath $path)){throw "Missing prerequisite: $path"}
}
$resolvedOut=[IO.Path]::GetFullPath($out)
$resolvedRuntime=[IO.Path]::GetFullPath($runtime)
if(-not $resolvedRuntime.StartsWith("$resolvedOut\",[StringComparison]::OrdinalIgnoreCase)){throw 'Runtime path escapes run root'}
if(Test-Path -LiteralPath $out){throw 'Run ID already exists; evidence is immutable'}
foreach($port in @($PostgresPort,$RedisPort)){if(Listener $port){throw "Port $port already occupied"}}
[IO.Directory]::CreateDirectory($pgData)|Out-Null
$started=(Get-Date).ToString('o')
try {
  & $initDb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C 1> (Join-Path $runtime 'initdb.stdout.log') 2> (Join-Path $runtime 'initdb.stderr.log')
  if($LASTEXITCODE -ne 0 -or -not(Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))){throw "initdb failed: $LASTEXITCODE"}
  $pgLog=Join-Path $runtime 'postgres.log'
  $startArgs="-D `"$pgData`" -l `"$pgLog`" -o `"-h 127.0.0.1 -p $PostgresPort`" -w start"
  $pgStartExit=Invoke-PgCtl $startArgs (Join-Path $runtime 'pg-start.stdout.log') (Join-Path $runtime 'pg-start.stderr.log')
  if($pgStartExit -ne 0){throw "pg start failed: $pgStartExit"}
  $pgStarted=$true
  $pgListener=Listener $PostgresPort
  if(-not $pgListener){throw 'Postgres listener missing'}
  [void](Owned-Process $pgListener.OwningProcess $pgRoot $pgData)
  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1> (Join-Path $runtime 'createdb.stdout.log') 2> (Join-Path $runtime 'createdb.stderr.log')
  if($LASTEXITCODE -ne 0){throw "createdb failed: $LASTEXITCODE"}
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -c 'CREATE EXTENSION IF NOT EXISTS postgis;' 1> (Join-Path $runtime 'postgis.stdout.log') 2> (Join-Path $runtime 'postgis.stderr.log')
  if($LASTEXITCODE -ne 0){throw "postgis failed: $LASTEXITCODE"}
  $oldDb=$env:DATABASE_URL
  try {
    $env:DATABASE_URL=$dbUrl
    & node $prismaCli db push --schema $schema --skip-generate 1> (Join-Path $runtime 'prisma.stdout.log') 2> (Join-Path $runtime 'prisma.stderr.log')
    $prismaExit=$LASTEXITCODE
  } finally {$env:DATABASE_URL=$oldDb}
  if($prismaExit -ne 0){throw "Prisma db push failed: $prismaExit"}
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -f $postgis 1> (Join-Path $runtime 'postgis-patch.stdout.log') 2> (Join-Path $runtime 'postgis-patch.stderr.log')
  if($LASTEXITCODE -ne 0){throw "PostGIS patch failed: $LASTEXITCODE"}
  $rows=(& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -Atc 'SELECT count(*) FROM users;') -join ''
  if($LASTEXITCODE -ne 0 -or $rows.Trim() -ne '0'){throw 'Disposable database not empty'}
  $redisProcess=Start-Process -FilePath $redisServer -ArgumentList @('--bind','127.0.0.1','--port',"$RedisPort",'--save','""','--appendonly','no') -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $runtime 'redis.stdout.log') -RedirectStandardError (Join-Path $runtime 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $ready=$false
  for($i=0;$i -lt 80;$i++) {
    if($redisProcess.HasExited){break}
    $pong=((& $redisCli -h 127.0.0.1 -p $RedisPort ping 2>$null) -join '').Trim()
    if($pong -eq 'PONG'){$ready=$true;break}
    Start-Sleep -Milliseconds 250
  }
  if(-not $ready){throw 'Redis did not become ready'}
  $redisListener=Listener $RedisPort
  if(-not $redisListener -or $redisListener.OwningProcess -ne $redisProcess.Id){throw 'Redis ownership mismatch'}
  [void](Owned-Process $redisProcess.Id $redisRoot '')
  $redisKeys=((& $redisCli -h 127.0.0.1 -p $RedisPort dbsize) -join '').Trim()
  if($redisKeys -ne '0'){throw 'Disposable Redis not empty'}
  $old=@{}
  $vars=@{DATABASE_URL=$dbUrl;REDIS_URL=$redisUrl;NODE_ENV='test';SUPABASE_PROJECT_REF='qeoowayxfqyhfcgnrfnv';AUTH_ACCESS_TOKEN_SECRET='d132-local-only-access-key-20260925';AUTH_REFRESH_TOKEN_SECRET='d132-local-only-refresh-key-20260925';AUTH_SOCIAL_LOGIN_ENABLED='false';DAY132_RUN_ID=$RunId;DAY132_EVIDENCE_ROOT=$out;DAY132_AUTH_MANIFEST=$auth}
  foreach($key in $vars.Keys){$old[$key]=[Environment]::GetEnvironmentVariable($key,'Process');[Environment]::SetEnvironmentVariable($key,$vars[$key],'Process')}
  try {
    $tsxCli=Join-Path $root 'backend\node_modules\tsx\dist\cli.mjs'
    & node $tsxCli $runner 1> (Join-Path $runtime 'runner.stdout.log') 2> (Join-Path $runtime 'runner.stderr.log')
    $runnerExit=$LASTEXITCODE
  } finally {foreach($key in $vars.Keys){[Environment]::SetEnvironmentVariable($key,$old[$key],'Process')}}
} catch {
  Save-Json (Join-Path $out 'environment-failure.json') @{at=(Get-Date).ToString('o');error=$_.Exception.Message;runnerExit=$runnerExit}
} finally {
  if($redisProcess -and -not $redisProcess.HasExited){
    try {[void](Owned-Process $redisProcess.Id $redisRoot '');Stop-Process -Id $redisProcess.Id -Force;$redisProcess.WaitForExit(10000)|Out-Null;$cleanup.redisStopped=$true}catch{$cleanup.redisStopError=$_.Exception.Message}
  } elseif($redisProcess){$cleanup.redisStopped=$true}
  if($pgStarted){
    try {$pgStopExit=Invoke-PgCtl "-D `"$pgData`" -m immediate -w stop" (Join-Path $runtime 'pg-stop.stdout.log') (Join-Path $runtime 'pg-stop.stderr.log');$cleanup.postgresStopped=($pgStopExit -eq 0)}catch{$cleanup.postgresStopError=$_.Exception.Message}
  } else {$cleanup.postgresStopped=$true}
  $cleanup.portsReleased=(-not(Listener $PostgresPort)) -and (-not(Listener $RedisPort))
  if($cleanup.postgresStopped -and $cleanup.portsReleased -and (Test-Path -LiteralPath $pgData)) {
    $resolvedPgData=[IO.Path]::GetFullPath($pgData)
    if(-not $resolvedPgData.StartsWith("$resolvedRuntime\",[StringComparison]::OrdinalIgnoreCase)) {throw 'Refusing to delete a data path outside the run runtime'}
    Remove-Item -LiteralPath $pgData -Recurse -Force
    $cleanup.localDatabaseDeleted=(-not(Test-Path -LiteralPath $pgData))
  }
  Save-Json (Join-Path $out 'environment-cleanup.json') @{runId=$RunId;started=$started;ended=(Get-Date).ToString('o');runnerExit=$runnerExit;cleanup=$cleanup}
}
if($runnerExit -ne 0 -or -not $cleanup.postgresStopped -or -not $cleanup.redisStopped -or -not $cleanup.portsReleased -or -not $cleanup.localDatabaseDeleted){exit 1}
exit 0
