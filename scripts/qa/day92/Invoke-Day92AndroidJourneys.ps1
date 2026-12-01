param([string]$DeviceId = 'emulator-5554')
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$evidence = Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-92/android'
$pgRoot = Join-Path $root 'output-evidence/day66/portable-postgres/pgsql'
$pgData = Join-Path $root 'output-evidence/day66/postgres-data'
$pgCtl = Join-Path $pgRoot 'bin/pg_ctl.exe'
$redisRoot = Join-Path $root 'output-evidence/day67/portable-redis/redis-3.0.504'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
New-Item -ItemType Directory -Force -Path $evidence | Out-Null
if(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue|Where-Object{$_.LocalPort-in 3000,5432,6379}){throw 'Ports 3000/5432/6379 must be clean.'}
$existingP=@(& cmd /c subst|Where-Object{$_-match'^P:\\:'});if($existingP.Count){throw 'P: already mapped.'}
$pgStarted=$false;$redis=$null;$backend=$null;$mapped=$false;$journeys=@();$started=Get-Date
try{
  $env:PATH="$(Join-Path $pgRoot 'bin');$env:PATH"
  & $pgCtl -D $pgData -l (Join-Path $evidence 'postgres.log') -o '"-h" "127.0.0.1" "-p" "5432"' -w start
  if($LASTEXITCODE-ne 0){throw 'PostgreSQL failed.'};$pgStarted=$true
  $redis=Start-Process $redisServer -ArgumentList @('--bind','127.0.0.1','--port','6379','--save','""','--appendonly','no') -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $evidence 'redis.stdout.log') -RedirectStandardError (Join-Path $evidence 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $deadline=(Get-Date).AddSeconds(20);do{$pong=(& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null).Trim();if($pong-eq'PONG'){break};Start-Sleep -Milliseconds 250}while((Get-Date)-lt$deadline);if($pong-ne'PONG'){throw 'Redis PING failed.'}
  $oldDb=$env:DATABASE_URL;$oldRedis=$env:REDIS_URL;$oldSkip=$env:PAWMATE_E2E_SKIP_ENV_LOCAL
  try{$env:DATABASE_URL=$databaseUrl;$env:REDIS_URL='redis://127.0.0.1:6379';$env:PAWMATE_E2E_SKIP_ENV_LOCAL='true';& node (Join-Path $root 'backend/scripts/seed-mobile-e2e-user.cjs') 1>(Join-Path $evidence 'seed.stdout.log') 2>(Join-Path $evidence 'seed.stderr.log');if($LASTEXITCODE-ne 0){throw 'Seed failed.'};$backend=Start-Process node -ArgumentList @('node_modules/tsx/dist/cli.mjs','src/index.ts') -WorkingDirectory (Join-Path $root 'backend') -RedirectStandardOutput (Join-Path $evidence 'backend.stdout.log') -RedirectStandardError (Join-Path $evidence 'backend.stderr.log') -WindowStyle Hidden -PassThru}finally{$env:DATABASE_URL=$oldDb;$env:REDIS_URL=$oldRedis;$env:PAWMATE_E2E_SKIP_ENV_LOCAL=$oldSkip}
  $deadline=(Get-Date).AddSeconds(45);$healthStatus=0;do{try{$h=Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3000/health' -TimeoutSec 3;$healthStatus=[int]$h.StatusCode;if($healthStatus-eq 200){break}}catch{};Start-Sleep -Milliseconds 500}while((Get-Date)-lt$deadline);if($healthStatus-ne 200){throw 'Backend health failed.'}
  & cmd /c subst P: 'D:\My Playground';if($LASTEXITCODE-ne 0){throw 'subst failed.'};$mapped=$true
  foreach($row in @(
    @{id='pet-crud-full';target='integration_test/day20_pet_home_profile_test.dart'},
    @{id='auth-home-pet-profile';target='integration_test/day21_auth_home_pet_profile_gate_test.dart'}
  )){
    $stdout=Join-Path $evidence "$($row.id).stdout.log";$stderr=Join-Path $evidence "$($row.id).stderr.log";$args=@('test','--no-pub','-d',$DeviceId,'--dart-define=PAWMATE_API_BASE_URL=http://10.0.2.2:3000',$row.target);$p=Start-Process 'P:\tools\flutter\bin\flutter.bat' -ArgumentList $args -WorkingDirectory 'P:\PawMate\mobile' -RedirectStandardOutput $stdout -RedirectStandardError $stderr -NoNewWindow -Wait -PassThru;$journeys+=[ordered]@{id=$row.id;target=$row.target;exit_code=$p.ExitCode;status=if($p.ExitCode-eq 0){'PASS'}else{'FAIL'};stdout_sha256=(Get-FileHash $stdout -Algorithm SHA256).Hash.ToLowerInvariant();stderr_sha256=(Get-FileHash $stderr -Algorithm SHA256).Hash.ToLowerInvariant()}
    if($p.ExitCode-ne 0){break}
  }
}finally{
  if($mapped){& cmd /c subst P: /D|Out-Null}
  if($backend -and -not $backend.HasExited){Stop-Process $backend.Id -Force -ErrorAction SilentlyContinue}
  if($redis -and -not $redis.HasExited){Stop-Process $redis.Id -Force -ErrorAction SilentlyContinue}
  if($pgStarted){& $pgCtl -D $pgData -m fast -w stop 2>$null}
}
$afterP=@(& cmd /c subst|Where-Object{$_-match'^P:\\:'});$apk=Join-Path $root 'mobile/build/app/outputs/flutter-apk/app-debug.apk';$result=[ordered]@{schema_version=1;day=92;started_at=$started.ToString('o');finished_at=(Get-Date).ToString('o');status=if($journeys.Count-eq 2-and@($journeys|Where-Object status -ne 'PASS').Count-eq 0-and$afterP.Count-eq 0){'PASS'}else{'FAIL'};device=[ordered]@{id=$DeviceId;api=((& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" -s $DeviceId shell getprop ro.build.version.sdk)-join'').Trim()};backend_health=$healthStatus;redis_ping=$pong;journeys=$journeys;subst_rollback_pass=$afterP.Count-eq 0;apk=[ordered]@{path='mobile/build/app/outputs/flutter-apk/app-debug.apk';bytes=(Get-Item $apk).Length;sha256=(Get-FileHash $apk -Algorithm SHA256).Hash.ToLowerInvariant()};contains_test_data_only=$true;credentials_in_manifest=$false}
[IO.File]::WriteAllText((Join-Path $evidence 'day92-android-journeys.json'),"$($result|ConvertTo-Json -Depth 8)`n",[Text.UTF8Encoding]::new($false));$result|ConvertTo-Json -Depth 8;if($result.status-ne'PASS'){exit 1}
