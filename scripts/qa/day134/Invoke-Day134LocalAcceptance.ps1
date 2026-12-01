[CmdletBinding()]
param(
  [Parameter(Mandatory=$true)][ValidatePattern('^d134-[a-z0-9-]{8,60}$')][string]$RunId,
  [int]$ApiPortA=31341,
  [int]$ApiPortB=31342,
  [int]$PostgresPort=55434,
  [int]$RedisPort=56384
)

$ErrorActionPreference='Stop'
if($PSVersionTable.PSVersion.Major -lt 7){throw 'Day 134 local acceptance requires PowerShell 7+.'}
$root=(Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out=Join-Path $root "output-evidence\security\day134\$RunId"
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
$jestCli=Join-Path $root 'backend\node_modules\jest\bin\jest.js'
$tsxCli=Join-Path $root 'backend\node_modules\tsx\dist\cli.mjs'
$schema=Join-Path $root 'backend\prisma\schema.prisma'
$postgis=Join-Path $root 'backend\prisma\sql\day1_postgis_patch.sql'
$seed=Join-Path $root 'backend\scripts\seed-mobile-e2e-user.cjs'
$proof=Join-Path $root 'backend\scripts\day134-auth-abuse-proof.ts'
$stateCleanup=Join-Path $root 'backend\scripts\day134-local-cleanup.ts'
$sourceCheck=Join-Path $root 'scripts\qa\day134\verify-day134-entry.mjs'
$schemaParity=Join-Path $root 'scripts\qa\day134\day134-local-schema-parity.sql'
$backend=Join-Path $root 'backend'
$node=(Get-Command node -ErrorAction Stop).Source
$npm=(Get-Command npm.cmd -ErrorAction Stop).Source
$flutter='D:\flutter\bin\flutter.bat'
$flutterWorktree='D:\mp\PawMate\mobile'
$dbUrl="postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$redisUrl="redis://127.0.0.1:$RedisPort"
$authEmail="$RunId-auth@pawmate.test"
$authPassword='D134LocalAuth!20260928X'
$mobileEmail='mobile-e2e-owner@pawmate.test'
$mobilePassword='Pawmate123'
$pgStarted=$false
$redisProcess=$null
$apiA=$null
$apiB=$null
$apiHistory=@()
$exitCode=1
$results=[ordered]@{}
$cleanup=[ordered]@{apiAStopped=$false;apiBStopped=$false;postgresStopped=$false;redisStopped=$false;portsReleased=$false;localDatabaseDeleted=$false;stateReadbackPass=$false}
$oldEnv=@{}

function Save-Json([string]$path,$value) {
  [IO.File]::WriteAllText($path,"$($value | ConvertTo-Json -Depth 16)`n",[Text.UTF8Encoding]::new($false))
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
function Assert-OwnedProcess([System.Diagnostics.Process]$process,[string]$marker) {
  $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)" -ErrorAction SilentlyContinue
  if(-not $live){throw "Owned process $($process.Id) disappeared"}
  if([IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath($node)){throw "Process $($process.Id) executable mismatch"}
  if(-not $live.CommandLine.Replace('\','/').Contains($marker.Replace('\','/'),[StringComparison]::OrdinalIgnoreCase)){throw "Process $($process.Id) marker mismatch"}
  return $live
}
function Wait-Ready([int]$port,[System.Diagnostics.Process]$process) {
  for($i=0;$i -lt 80;$i++) {
    if($process.HasExited){throw "API on $port exited with $($process.ExitCode)"}
    try {
      $response=Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$port/ready" -TimeoutSec 2
      if($response.StatusCode -eq 200){
        $listener=Listener $port
        if(-not $listener -or $listener.OwningProcess -ne $process.Id){throw "API listener ownership mismatch on $port"}
        [void](Assert-OwnedProcess $process 'dist/index.js')
        return
      }
    } catch { }
    Start-Sleep -Milliseconds 250
  }
  throw "API on $port did not become ready"
}
function Start-Api([string]$name,[int]$port) {
  $env:PORT="$port"
  $process=Start-Process -FilePath $node -ArgumentList @('dist/index.js') -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime "$name.stdout.log") -RedirectStandardError (Join-Path $runtime "$name.stderr.log")
  Wait-Ready $port $process
  $script:apiHistory += [ordered]@{name=$name;pid=$process.Id;port=$port;startTime=$process.StartTime.ToString('o');readyAt=(Get-Date).ToString('o')}
  return $process
}
function Stop-OwnedApi([System.Diagnostics.Process]$process,[int]$port) {
  if(-not $process){return $true}
  if(-not $process.HasExited){
    [void](Assert-OwnedProcess $process 'dist/index.js')
    Stop-Process -Id $process.Id -Force
    [void]$process.WaitForExit(10000)
  }
  for($i=0;$i -lt 40 -and (Listener $port);$i++){Start-Sleep -Milliseconds 100}
  return (-not(Listener $port))
}
function Run-Native([string]$name,[string]$file,[string[]]$arguments,[string]$workingDirectory) {
  $stdout=Join-Path $runtime "$name.stdout.log"
  $stderr=Join-Path $runtime "$name.stderr.log"
  $started=Get-Date
  $process=Start-Process -FilePath $file -ArgumentList $arguments -WorkingDirectory $workingDirectory -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr
  if(-not $process.WaitForExit(600000)) {
    $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)" -ErrorAction SilentlyContinue
    if($live -and [IO.Path]::GetFullPath($live.ExecutablePath) -eq [IO.Path]::GetFullPath($file)){Stop-Process -Id $process.Id -Force}
    throw "$name exceeded 10-minute watchdog"
  }
  $process.Refresh()
  $results[$name]=[ordered]@{exitCode=$process.ExitCode;started=$started.ToString('o');ended=(Get-Date).ToString('o');stdout=$stdout.Substring($root.Length+1).Replace('\','/');stderr=$stderr.Substring($root.Length+1).Replace('\','/')}
  return $process.ExitCode
}

foreach($path in @($pgCtl,$initDb,$createdb,$psql,$redisServer,$redisCli,$prismaCli,$jestCli,$tsxCli,$schema,$postgis,$seed,$proof,$stateCleanup,$sourceCheck,$schemaParity,$flutter,$flutterWorktree)) {
  if(-not(Test-Path -LiteralPath $path)){throw "Missing prerequisite: $path"}
}
$resolvedOut=[IO.Path]::GetFullPath($out)
$resolvedRuntime=[IO.Path]::GetFullPath($runtime)
if(-not $resolvedRuntime.StartsWith("$resolvedOut\",[StringComparison]::OrdinalIgnoreCase)){throw 'Runtime path escapes run root'}
if(Test-Path -LiteralPath $out){throw 'Run ID already exists; evidence is immutable'}
foreach($port in @($ApiPortA,$ApiPortB,$PostgresPort,$RedisPort)){if(Listener $port){throw "Port $port already occupied"}}
[IO.Directory]::CreateDirectory($pgData)|Out-Null
$started=(Get-Date).ToString('o')

$vars=[ordered]@{
  DATABASE_URL=$dbUrl; REDIS_URL=$redisUrl; NODE_ENV='production'; HOST='127.0.0.1'; LOG_LEVEL='info';
  AUTH_ACCESS_TOKEN_SECRET='pawmate-d134-local-access-20260928-4f783ac92e0a';
  AUTH_REFRESH_TOKEN_SECRET='pawmate-d134-local-refresh-20260928-6b218fc17d5e';
  AUTH_ACCESS_TOKEN_TTL_MINUTES='15'; AUTH_REFRESH_TOKEN_TTL_DAYS='30';
  AUTH_ACCESS_TOKEN_KEY_ID='d134-access-v1'; AUTH_REFRESH_TOKEN_KEY_ID='d134-refresh-v1';
  AUTH_SOCIAL_LOGIN_ENABLED='false'; AUTH_EMAIL_RATE_LIMIT_AUTO_VERIFY_FALLBACK='false';
  AUTH_MAX_ACTIVE_SESSIONS='3'; SUPABASE_PROJECT_REF='qeoowayxfqyhfcgnrfnv';
  PAWMATE_E2E_SKIP_ENV_LOCAL='1'; DAY134_RUN_ID=$RunId; DAY134_EVIDENCE_ROOT=$out;
  DAY134_API_A="http://127.0.0.1:$ApiPortA"; DAY134_API_B="http://127.0.0.1:$ApiPortB";
  DAY134_AUTH_EMAIL=$authEmail; DAY134_AUTH_PASSWORD=$authPassword;
  PAWMATE_E2E_EMAIL=$mobileEmail; PAWMATE_E2E_PASSWORD=$mobilePassword
}
foreach($key in $vars.Keys){$oldEnv[$key]=[Environment]::GetEnvironmentVariable($key,'Process');[Environment]::SetEnvironmentVariable($key,$vars[$key],'Process')}

try {
  $env:DAY134_SOURCE_CHECK_STAGE='pre'
  if((Run-Native 'source-revalidation' $node @('scripts/qa/day134/verify-day134-entry.mjs') $root) -ne 0){throw 'Source revalidation failed'}
  & $initDb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C 1> (Join-Path $runtime 'initdb.stdout.log') 2> (Join-Path $runtime 'initdb.stderr.log')
  if($LASTEXITCODE -ne 0 -or -not(Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))){throw "initdb failed: $LASTEXITCODE"}
  $pgStartExit=Invoke-PgCtl "-D `"$pgData`" -l `"$(Join-Path $runtime 'postgres.log')`" -o `"-h 127.0.0.1 -p $PostgresPort`" -w start" (Join-Path $runtime 'pg-start.stdout.log') (Join-Path $runtime 'pg-start.stderr.log')
  if($pgStartExit -ne 0){throw "Postgres start failed: $pgStartExit"}
  $pgStarted=$true
  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1> (Join-Path $runtime 'createdb.stdout.log') 2> (Join-Path $runtime 'createdb.stderr.log')
  if($LASTEXITCODE -ne 0){throw "createdb failed: $LASTEXITCODE"}
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -c 'CREATE EXTENSION IF NOT EXISTS postgis;' 1> (Join-Path $runtime 'postgis.stdout.log') 2> (Join-Path $runtime 'postgis.stderr.log')
  if($LASTEXITCODE -ne 0){throw "postgis failed: $LASTEXITCODE"}
  if((Run-Native 'prisma-db-push' $node @('node_modules/prisma/build/index.js','db','push','--schema','prisma/schema.prisma','--skip-generate') $backend) -ne 0){throw 'Prisma db push failed'}
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -f $postgis 1> (Join-Path $runtime 'postgis-patch.stdout.log') 2> (Join-Path $runtime 'postgis-patch.stderr.log')
  if($LASTEXITCODE -ne 0){throw "PostGIS patch failed: $LASTEXITCODE"}
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -f $schemaParity 1> (Join-Path $runtime 'schema-parity.stdout.log') 2> (Join-Path $runtime 'schema-parity.stderr.log')
  if($LASTEXITCODE -ne 0){throw "Day 134 schema parity patch failed: $LASTEXITCODE"}
  $rows=((& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -Atc 'SELECT count(*) FROM users;') -join '').Trim()
  if($LASTEXITCODE -ne 0 -or $rows -ne '0'){throw 'Disposable database not empty'}

  $redisProcess=Start-Process -FilePath $redisServer -ArgumentList @('--bind','127.0.0.1','--port',"$RedisPort",'--save','""','--appendonly','no') -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $runtime 'redis.stdout.log') -RedirectStandardError (Join-Path $runtime 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $redisReady=$false
  for($i=0;$i -lt 80;$i++){
    if($redisProcess.HasExited){break}
    if(((& $redisCli -h 127.0.0.1 -p $RedisPort ping 2>$null)-join '').Trim() -eq 'PONG'){$redisReady=$true;break}
    Start-Sleep -Milliseconds 250
  }
  if(-not $redisReady){throw 'Redis did not become ready'}
  $redisListener=Listener $RedisPort
  if(-not $redisListener -or $redisListener.OwningProcess -ne $redisProcess.Id){throw 'Redis ownership mismatch'}
  if(((& $redisCli -h 127.0.0.1 -p $RedisPort dbsize)-join '').Trim() -ne '0'){throw 'Disposable Redis not empty'}

  if((Run-Native 'backend-build' $npm @('run','build') $backend) -ne 0){throw 'Backend build failed'}
  $strongAccess=$env:AUTH_ACCESS_TOKEN_SECRET
  $env:AUTH_ACCESS_TOKEN_SECRET='weak'
  $weak=Start-Process -FilePath $node -ArgumentList @('dist/index.js') -WorkingDirectory $backend -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $runtime 'weak-startup.stdout.log') -RedirectStandardError (Join-Path $runtime 'weak-startup.stderr.log')
  if(-not $weak.WaitForExit(15000)){[void](Assert-OwnedProcess $weak 'dist/index.js');Stop-Process -Id $weak.Id -Force;throw 'Weak-config startup did not fail closed'}
  $weak.Refresh()
  $weakText=(Get-Content -Raw -ErrorAction SilentlyContinue (Join-Path $runtime 'weak-startup.stderr.log'))
  $results['weak-production-startup']=[ordered]@{exitCode=$weak.ExitCode;expectedCodeObserved=$weakText.Contains('CONFIG_ACCESS_SECRET_WEAK')}
  if($weak.ExitCode -eq 0 -or -not $weakText.Contains('CONFIG_ACCESS_SECRET_WEAK')){throw 'Weak production config was not rejected'}
  $env:AUTH_ACCESS_TOKEN_SECRET=$strongAccess

  $env:PAWMATE_E2E_EMAIL=$authEmail;$env:PAWMATE_E2E_PASSWORD=$authPassword
  if((Run-Native 'seed-auth-user' $node @('scripts/seed-mobile-e2e-user.cjs') $backend) -ne 0){throw 'Auth fixture seed failed'}
  $env:PAWMATE_E2E_EMAIL=$mobileEmail;$env:PAWMATE_E2E_PASSWORD=$mobilePassword
  if((Run-Native 'seed-mobile-user' $node @('scripts/seed-mobile-e2e-user.cjs') $backend) -ne 0){throw 'Mobile fixture seed failed'}
  $count=((& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -Atc "SELECT count(*) FROM users WHERE email IN ('$authEmail','$mobileEmail');")-join '').Trim()
  if($count -ne '2'){throw "Fixture user count mismatch: $count"}

  $apiA=Start-Api 'api-a-1' $ApiPortA
  $apiB=Start-Api 'api-b-1' $ApiPortB
  $oldPid=$apiB.Id
  if(-not(Stop-OwnedApi $apiB $ApiPortB)){throw 'API B restart pre-stop failed'}
  $apiB=Start-Api 'api-b-2' $ApiPortB
  if($apiB.Id -eq $oldPid){throw 'API B restart did not change PID'}
  Save-Json (Join-Path $out 'production-startup.json') @{runId=$RunId;nodeEnv='production';weakConfigRejected=$true;instances=$apiHistory;restart=@{oldPid=$oldPid;newPid=$apiB.Id;ready=$true};secretsPersisted=$false}

  if((Run-Native 'auth-abuse-proof' $node @('node_modules/tsx/dist/cli.mjs','scripts/day134-auth-abuse-proof.ts') $backend) -ne 0){throw 'Auth/abuse proof failed'}
  $env:PAWMATE_E2E_EMAIL=$mobileEmail;$env:PAWMATE_E2E_PASSWORD=$mobilePassword
  if((Run-Native 'flutter-live-logout' $flutter @('test','test/features/auth/auth_logout_api_integration_test.dart','--dart-define=RUN_LOCAL_AUTH_INTEGRATION=true',"--dart-define=PAWMATE_AUTH_INTEGRATION_BASE_URL=http://127.0.0.1:$ApiPortA",'--reporter=expanded') $flutterWorktree) -ne 0){throw 'Flutter live logout integration failed'}

  $previousNodeEnv=$env:NODE_ENV
  $env:NODE_ENV='test';$env:PAWMATE_DAY70_DB_INTEGRATION='1';$env:PAWMATE_RESCUE_DB_INTEGRATION='1'
  try {
    $dbTests=@('tests/day70.prisma-transaction.integration.test.ts','tests/rescue.persistence.integration.test.ts','tests/rescue.read.persistence.integration.test.ts','tests/rescue.day36.persistence.integration.test.ts')
    if((Run-Native 'required-db-integrations' $node (@('node_modules/jest/bin/jest.js','--runInBand','--config','jest.config.cjs')+$dbTests) $backend) -ne 0){throw 'Required DB integrations failed'}
  } finally {$env:NODE_ENV=$previousNodeEnv;Remove-Item Env:PAWMATE_DAY70_DB_INTEGRATION -ErrorAction SilentlyContinue;Remove-Item Env:PAWMATE_RESCUE_DB_INTEGRATION -ErrorAction SilentlyContinue}

  if((Run-Native 'local-state-cleanup' $node @('node_modules/tsx/dist/cli.mjs','scripts/day134-local-cleanup.ts') $backend) -ne 0){throw 'Local state cleanup/readback failed'}
  $cleanup.stateReadbackPass=$true
  $env:DAY134_SOURCE_CHECK_STAGE='post'
  if((Run-Native 'source-revalidation-post' $node @('scripts/qa/day134/verify-day134-entry.mjs') $root) -ne 0){throw 'Post-run source revalidation failed'}
  $exitCode=0
} catch {
  Save-Json (Join-Path $out 'first-environment-or-product-failure.json') @{runId=$RunId;at=(Get-Date).ToString('o');error=$_.Exception.Message;results=$results}
} finally {
  if(-not $cleanup.stateReadbackPass -and $pgStarted -and $redisProcess -and -not $redisProcess.HasExited){
    try {
      if((Run-Native 'local-state-cleanup-finally' $node @('node_modules/tsx/dist/cli.mjs','scripts/day134-local-cleanup.ts') $backend) -eq 0){$cleanup.stateReadbackPass=$true}
    }catch{$cleanup.stateReadbackError=$_.Exception.Message}
  }
  try {$cleanup.apiAStopped=Stop-OwnedApi $apiA $ApiPortA}catch{$cleanup.apiAStopError=$_.Exception.Message}
  try {$cleanup.apiBStopped=Stop-OwnedApi $apiB $ApiPortB}catch{$cleanup.apiBStopError=$_.Exception.Message}
  if($redisProcess -and -not $redisProcess.HasExited){
    try {
      $live=Get-CimInstance Win32_Process -Filter "ProcessId=$($redisProcess.Id)" -ErrorAction SilentlyContinue
      if(-not $live -or [IO.Path]::GetFullPath($live.ExecutablePath) -ne [IO.Path]::GetFullPath($redisServer)){throw 'Redis process ownership mismatch'}
      Stop-Process -Id $redisProcess.Id -Force;[void]$redisProcess.WaitForExit(10000);$cleanup.redisStopped=$true
    }catch{$cleanup.redisStopError=$_.Exception.Message}
  } elseif($redisProcess){$cleanup.redisStopped=$true}else{$cleanup.redisStopped=$true}
  if($pgStarted){
    try {$pgStopExit=Invoke-PgCtl "-D `"$pgData`" -m immediate -w stop" (Join-Path $runtime 'pg-stop.stdout.log') (Join-Path $runtime 'pg-stop.stderr.log');$cleanup.postgresStopped=($pgStopExit -eq 0)}catch{$cleanup.postgresStopError=$_.Exception.Message}
  }else{$cleanup.postgresStopped=$true}
  $occupied=@();foreach($port in @($ApiPortA,$ApiPortB,$PostgresPort,$RedisPort)){if(Listener $port){$occupied += $port}}
  $cleanup.portsReleased=($occupied.Count -eq 0)
  if($cleanup.postgresStopped -and $cleanup.portsReleased -and (Test-Path -LiteralPath $pgData)){
    $resolvedPgData=[IO.Path]::GetFullPath($pgData)
    if(-not $resolvedPgData.StartsWith("$resolvedRuntime\",[StringComparison]::OrdinalIgnoreCase)){throw 'Refusing to delete data path outside run runtime'}
    Remove-Item -LiteralPath $pgData -Recurse -Force
    $cleanup.localDatabaseDeleted=(-not(Test-Path -LiteralPath $pgData))
  }
  Save-Json (Join-Path $out 'command-results.json') @{schemaVersion=1;runId=$RunId;results=$results;apiProcessHistory=$apiHistory}
  Save-Json (Join-Path $out 'environment-cleanup.json') @{schemaVersion=1;runId=$RunId;started=$started;ended=(Get-Date).ToString('o');exitCode=$exitCode;cleanup=$cleanup}
  foreach($key in $vars.Keys){[Environment]::SetEnvironmentVariable($key,$oldEnv[$key],'Process')}
  Remove-Item Env:PORT -ErrorAction SilentlyContinue
  Remove-Item Env:DAY134_SOURCE_CHECK_STAGE -ErrorAction SilentlyContinue
}

if($exitCode -ne 0 -or -not $cleanup.apiAStopped -or -not $cleanup.apiBStopped -or -not $cleanup.postgresStopped -or -not $cleanup.redisStopped -or -not $cleanup.portsReleased -or -not $cleanup.localDatabaseDeleted -or -not $cleanup.stateReadbackPass){exit 1}
exit 0
