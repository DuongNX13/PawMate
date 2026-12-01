[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 300
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day72'
$day66 = Join-Path $Root 'output-evidence\day66'
$day67 = Join-Path $Root 'output-evidence\day67'
$pgRoot = Join-Path $day66 'portable-postgres\pgsql'
$pgData = Join-Path $day66 'postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$postgres = Join-Path $pgRoot 'bin\postgres.exe'
$redisRoot = Join-Path $day67 'portable-redis\redis-3.0.504'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
$backend = Join-Path $Root 'backend'
$node = (Get-Command node -ErrorAction Stop).Source
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$apk = Join-Path $output 'pawmate-day72-st20-fixed-android-test-debug.apk'
$buildResultPath = Join-Path $output 'day72-android-build-result.json'
$package = 'com.pawmate.pawmate_mobile'
$component = "$package/.MainActivity"

New-Item -ItemType Directory -Force -Path $output | Out-Null
foreach ($required in @(
  $pgCtl,
  $psql,
  $postgres,
  (Join-Path $pgData 'PG_VERSION'),
  $redisServer,
  $redisCli,
  (Join-Path $backend 'node_modules\tsx\dist\cli.mjs'),
  $adb,
  $emulator,
  $apk,
  $buildResultPath
)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 72 runtime prerequisite is missing: $required"
  }
}

$buildResult = Get-Content -LiteralPath $buildResultPath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$apkInfo = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).Hash.ToLowerInvariant()
if (
  $buildResult.status -ne 'PASS' -or
  $apkInfo.Length -ne [long]$buildResult.artifact.bytes -or
  $apkSha -ne $buildResult.artifact.sha256
) {
  throw 'Day 72 exact APK does not match the frozen build result.'
}
if (Get-NetTCPConnection -LocalPort 3000,5432,6379 -State Listen -ErrorAction SilentlyContinue) {
  throw 'Day 72 requires clean ports 3000, 5432 and 6379.'
}
$existingDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existingDevices.Count -gt 0) {
  throw "Day 72 requires a fresh Android lane: $($existingDevices -join ', ')"
}

$postgresStarted = $false
$redisProcess = $null
$backendProcess = $null
$emulatorProcess = $null
$serial = $null
try {
  $startedAt = Get-Date
  $env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
  $postgresLog = Join-Path $output 'postgres-runtime.raw.log'
  & $pgCtl -D $pgData -l $postgresLog -o '"-h" "127.0.0.1" "-p" "5432"' -w start
  if ($LASTEXITCODE -ne 0) {
    throw "Day 72 PostgreSQL start failed with exit $LASTEXITCODE."
  }
  $postgresStarted = $true
  $tableCount = [int]((& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
    "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';").Trim())
  if ($tableCount -ne 29) {
    throw "Day 72 database contract mismatch: expected 29 tables, got $tableCount."
  }

  $redisStdout = Join-Path $output 'redis.stdout.raw.txt'
  $redisStderr = Join-Path $output 'redis.stderr.raw.txt'
  Remove-Item -LiteralPath $redisStdout, $redisStderr -Force -ErrorAction SilentlyContinue
  $redisProcess = Start-Process `
    -FilePath $redisServer `
    -ArgumentList @('--bind','127.0.0.1','--port','6379','--save','""','--appendonly','no') `
    -WorkingDirectory $redisRoot `
    -RedirectStandardOutput $redisStdout `
    -RedirectStandardError $redisStderr `
    -WindowStyle Hidden `
    -PassThru
  $redisDeadline = (Get-Date).AddSeconds(20)
  $pong = ''
  while ((Get-Date) -lt $redisDeadline) {
    if ($redisProcess.HasExited) { throw 'Day 72 Redis exited before PING.' }
    $pong = (& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
    if ($pong -eq 'PONG') { break }
    Start-Sleep -Milliseconds 250
  }
  if ($pong -ne 'PONG') { throw 'Day 72 Redis did not return PONG.' }

  $previousDatabaseUrl = $env:DATABASE_URL
  $previousE2eEmail = $env:PAWMATE_E2E_EMAIL
  $previousSkipEnv = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
  try {
    $env:DATABASE_URL = $databaseUrl
    $env:PAWMATE_E2E_EMAIL = 'qa.owner.01@pawmate.test'
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
    $seedOutput = & $node (Join-Path $backend 'scripts\seed-mobile-e2e-user.cjs') 2>&1
    if ($LASTEXITCODE -ne 0) {
      throw "Day 72 synthetic account seed failed: $($seedOutput -join ' | ')"
    }
    $seed = $seedOutput | Select-Object -Last 1 | ConvertFrom-Json
  } finally {
    $env:DATABASE_URL = $previousDatabaseUrl
    $env:PAWMATE_E2E_EMAIL = $previousE2eEmail
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = $previousSkipEnv
  }
  $requestCount = [int]((& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
    "SELECT count(*) FROM adoption_requests WHERE adopter_user_id='$($seed.userId)'::uuid;").Trim())
  if ($requestCount -ne 0) {
    throw "Day 72 ST-20 fixture is not empty: adopter request count=$requestCount."
  }

  $backendStdout = Join-Path $output 'backend.stdout.raw.txt'
  $backendStderr = Join-Path $output 'backend.stderr.raw.txt'
  Remove-Item -LiteralPath $backendStdout, $backendStderr -Force -ErrorAction SilentlyContinue
  try {
    $env:DATABASE_URL = $databaseUrl
    $backendProcess = Start-Process `
      -FilePath $node `
      -ArgumentList @('node_modules/tsx/dist/cli.mjs', 'src/index.ts') `
      -WorkingDirectory $backend `
      -RedirectStandardOutput $backendStdout `
      -RedirectStandardError $backendStderr `
      -WindowStyle Hidden `
      -PassThru
  } finally {
    $env:DATABASE_URL = $previousDatabaseUrl
  }
  $healthDeadline = (Get-Date).AddSeconds(45)
  $healthStatus = 0
  while ((Get-Date) -lt $healthDeadline) {
    if ($backendProcess.HasExited) { throw 'Day 72 backend exited early.' }
    try {
      $response = Invoke-WebRequest -UseBasicParsing `
        -Uri 'http://127.0.0.1:3000/health' -TimeoutSec 3
      $healthStatus = [int]$response.StatusCode
      if ($healthStatus -eq 200 -and $response.Content -match '"status"\s*:\s*"ok"') {
        break
      }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  if ($healthStatus -ne 200) { throw 'Day 72 backend health check failed.' }

  $emulatorStdout = Join-Path $output 'emulator.stdout.raw.txt'
  $emulatorStderr = Join-Path $output 'emulator.stderr.raw.txt'
  Remove-Item -LiteralPath $emulatorStdout, $emulatorStderr -Force -ErrorAction SilentlyContinue
  $emulatorProcess = Start-Process `
    -FilePath $emulator `
    -ArgumentList @(
      '-avd', $AvdName,
      '-no-window',
      '-no-audio',
      '-no-boot-anim',
      '-no-snapshot-load',
      '-no-snapshot-save',
      '-read-only',
      '-gpu', 'swiftshader_indirect'
    ) `
    -RedirectStandardOutput $emulatorStdout `
    -RedirectStandardError $emulatorStderr `
    -WindowStyle Hidden `
    -PassThru
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    if ($emulatorProcess.HasExited) { throw 'Day 72 emulator exited early.' }
    $line = & $adb devices |
      Select-Object -Skip 1 |
      Where-Object { $_ -match '^emulator-\d+\s+device' } |
      Select-Object -First 1
    if ($line) {
      $serial = ($line -split '\s+')[0]
      $boot = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).Trim()
      if ($boot -eq '1') { break }
    }
    Start-Sleep -Seconds 2
  }
  if (-not $serial -or $boot -ne '1') {
    throw 'Day 72 emulator did not become ready.'
  }
  & $adb -s $serial shell settings put global window_animation_scale 0 | Out-Null
  & $adb -s $serial shell settings put global transition_animation_scale 0 | Out-Null
  & $adb -s $serial shell settings put global animator_duration_scale 0 | Out-Null
  & $adb -s $serial shell settings put global auto_time_zone 0 | Out-Null
  & $adb -s $serial shell setprop persist.sys.timezone Asia/Bangkok | Out-Null
  $install = & $adb -s $serial install -r -t $apk 2>&1
  if ($LASTEXITCODE -ne 0 -or ($install -join "`n") -notmatch 'Success') {
    throw "Day 72 exact APK install failed: $($install -join ' | ')"
  }
  & $adb -s $serial shell pm clear $package | Out-Null
  $launch = & $adb -s $serial shell am start -S -W -n $component 2>&1
  if ($LASTEXITCODE -ne 0 -or ($launch -join "`n") -notmatch 'Status:\s*ok') {
    throw "Day 72 cold start failed: $($launch -join ' | ')"
  }
  Start-Sleep -Seconds 5
  $appPid = (& $adb -s $serial shell pidof $package).Trim()
  if ($appPid -notmatch '^\d+$') { throw 'Day 72 app process is not alive.' }

  $runtime = [ordered]@{
    schemaVersion = 1
    day = 72
    status = 'PASS'
    startedAt = $startedAt.ToString('o')
    capturedAt = (Get-Date).ToString('o')
    exactBuild = [ordered]@{
      path = 'output-evidence/day72/pawmate-day72-st20-fixed-android-test-debug.apk'
      bytes = $apkInfo.Length
      sha256 = $apkSha
    }
    postgres = [ordered]@{
      tables = $tableCount
      dataDirectory = 'output-evidence/day66/postgres-data'
    }
    redis = [ordered]@{
      processId = $redisProcess.Id
      ping = $pong
      persistence = $false
    }
    backend = [ordered]@{
      rootProcessId = $backendProcess.Id
      healthStatus = $healthStatus
    }
    fixture = [ordered]@{
      account = 'qa.owner.01@pawmate.test'
      userId = $seed.userId
      adoptionRequestCount = $requestCount
      passwordStoredInEvidence = $false
    }
    emulator = [ordered]@{
      processId = $emulatorProcess.Id
      serial = $serial
      avd = (& $adb -s $serial shell getprop ro.boot.qemu.avd_name).Trim()
      api = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
      abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
    }
    app = [ordered]@{
      package = $package
      processId = [int]$appPid
    }
  }
  [System.IO.File]::WriteAllText(
    (Join-Path $output 'day72-runtime.json'),
    "$($runtime | ConvertTo-Json -Depth 7)$([Environment]::NewLine)",
    [System.Text.UTF8Encoding]::new($false)
  )
  $runtime | ConvertTo-Json -Depth 7
} catch {
  if ($serial) { & $adb -s $serial emu kill 2>$null | Out-Null }
  if ($backendProcess -and -not $backendProcess.HasExited) {
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
  }
  if ($redisProcess -and -not $redisProcess.HasExited) {
    Stop-Process -Id $redisProcess.Id -Force -ErrorAction SilentlyContinue
  }
  if ($postgresStarted) {
    & $pgCtl -D $pgData -m fast -w stop 2>$null | Out-Null
  }
  throw
}
