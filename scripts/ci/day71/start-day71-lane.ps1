param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 300
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day71'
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
$apk = Join-Path $Root 'output-evidence\day70\pawmate-day70-phase2-fixed-android-test-debug.apk'
$package = 'com.pawmate.pawmate_mobile'
$component = "$package/.MainActivity"
$expectedApkBytes = 234399599
$expectedApkSha = '522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e'
$expectedWorkbookSha = 'dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86'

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
  (Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx')
)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 71 prerequisite is missing: $required"
  }
}

$apkInfo = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $apk).Hash.ToLowerInvariant()
$workbook = Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx'
$workbookSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $workbook).Hash.ToLowerInvariant()
if ($apkInfo.Length -ne $expectedApkBytes -or $apkSha -ne $expectedApkSha) {
  throw "Day 71 APK drift: bytes=$($apkInfo.Length), sha256=$apkSha"
}
if ($workbookSha -ne $expectedWorkbookSha) {
  throw "Day 71 workbook drift: sha256=$workbookSha"
}
if (Get-NetTCPConnection -LocalPort 3000,5432,6379 -State Listen -ErrorAction SilentlyContinue) {
  throw 'Day 71 requires clean ports 3000, 5432 and 6379.'
}
$existingDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existingDevices.Count -gt 0) {
  throw "Day 71 requires a fresh Android lane: $($existingDevices -join ', ')"
}

$startedAt = Get-Date
$postgresLog = Join-Path $output 'postgres-runtime.raw.log'
$env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
& $pgCtl -D $pgData -l $postgresLog -o '"-h" "127.0.0.1" "-p" "5432"' -w start
if ($LASTEXITCODE -ne 0) {
  throw "Day 71 PostgreSQL start failed with exit $LASTEXITCODE."
}
$pgListener = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction Stop |
  Select-Object -First 1
$pgOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($pgListener.OwningProcess)"
if (-not $pgOwner -or -not $pgOwner.ExecutablePath.StartsWith(
  $pgRoot,
  [System.StringComparison]::OrdinalIgnoreCase
)) {
  throw 'Day 71 PostgreSQL listener ownership mismatch.'
}
$postgresVersion = (& $postgres --version).Trim()
$postgisVersion = (& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
  'SELECT postgis_lib_version();').Trim()
$tableCount = [int]((& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
  "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';").Trim())
if ($tableCount -ne 29) {
  throw "Day 71 database contract mismatch: expected 29 tables, got $tableCount."
}

$redisStdout = Join-Path $output 'redis.stdout.raw.txt'
$redisStderr = Join-Path $output 'redis.stderr.raw.txt'
Remove-Item -LiteralPath $redisStdout,$redisStderr -Force -ErrorAction SilentlyContinue
$redisProcess = Start-Process `
  -FilePath $redisServer `
  -ArgumentList @('--bind','127.0.0.1','--port','6379','--save','""','--appendonly','no') `
  -WorkingDirectory $redisRoot `
  -RedirectStandardOutput $redisStdout `
  -RedirectStandardError $redisStderr `
  -WindowStyle Hidden `
  -PassThru
$pong = ''
$redisDeadline = (Get-Date).AddSeconds(20)
while ((Get-Date) -lt $redisDeadline) {
  if ($redisProcess.HasExited) {
    throw 'Day 71 Redis exited before PING.'
  }
  $pong = (& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
  if ($pong -eq 'PONG') { break }
  Start-Sleep -Milliseconds 250
}
if ($pong -ne 'PONG') {
  throw 'Day 71 Redis did not return PONG within 20 seconds.'
}
$redisListener = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction Stop |
  Select-Object -First 1
$redisOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($redisListener.OwningProcess)"
if (-not $redisOwner -or -not $redisOwner.ExecutablePath.StartsWith(
  $redisRoot,
  [System.StringComparison]::OrdinalIgnoreCase
)) {
  throw 'Day 71 Redis listener ownership mismatch.'
}

$previousDatabaseUrl = $env:DATABASE_URL
$previousE2eEmail = $env:PAWMATE_E2E_EMAIL
$previousSkipEnv = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
try {
  $env:DATABASE_URL = $databaseUrl
  $env:PAWMATE_E2E_EMAIL = 'qa.owner.01@pawmate.test'
  $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
  $seedOutput = & $node (Join-Path $backend 'scripts\seed-mobile-e2e-user.cjs') 2>&1
  if ($LASTEXITCODE -ne 0) {
    throw "Day 71 synthetic account seed failed: $($seedOutput -join ' | ')"
  }
  $seedRecord = $seedOutput | Select-Object -Last 1 | ConvertFrom-Json
} finally {
  $env:DATABASE_URL = $previousDatabaseUrl
  $env:PAWMATE_E2E_EMAIL = $previousE2eEmail
  $env:PAWMATE_E2E_SKIP_ENV_LOCAL = $previousSkipEnv
}

$backendStdout = Join-Path $output 'backend.stdout.raw.txt'
$backendStderr = Join-Path $output 'backend.stderr.raw.txt'
Remove-Item -LiteralPath $backendStdout,$backendStderr -Force -ErrorAction SilentlyContinue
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

$healthStatus = 0
$healthBody = ''
$healthDeadline = (Get-Date).AddSeconds(45)
while ((Get-Date) -lt $healthDeadline) {
  if ($backendProcess.HasExited) {
    $stderr = if (Test-Path -LiteralPath $backendStderr) {
      Get-Content -LiteralPath $backendStderr -Raw -Encoding UTF8
    } else { '' }
    throw "Day 71 backend exited early: $stderr"
  }
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/health' `
      -TimeoutSec 3
    $healthStatus = [int]$response.StatusCode
    $healthBody = $response.Content
    if ($healthStatus -eq 200 -and $healthBody -match '"status"\s*:\s*"ok"') {
      break
    }
  } catch {
    Start-Sleep -Milliseconds 500
  }
}
if ($healthStatus -ne 200) {
  throw 'Day 71 backend health check failed.'
}
$backendListener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction Stop |
  Select-Object -First 1
$backendOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($backendListener.OwningProcess)"
if (-not $backendOwner -or $backendOwner.CommandLine -notmatch 'src[/\\]index\.ts') {
  throw 'Day 71 backend listener ownership mismatch.'
}
$healthBody | Set-Content -LiteralPath (Join-Path $output 'backend-health.raw.json') -Encoding UTF8

$emulatorStdout = Join-Path $output 'emulator.stdout.raw.txt'
$emulatorStderr = Join-Path $output 'emulator.stderr.raw.txt'
Remove-Item -LiteralPath $emulatorStdout,$emulatorStderr -Force -ErrorAction SilentlyContinue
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

$serial = $null
$deadline = (Get-Date).AddSeconds($TimeoutSeconds)
while ((Get-Date) -lt $deadline) {
  if ($emulatorProcess.HasExited) {
    throw "Day 71 emulator exited before boot: $($emulatorProcess.ExitCode)"
  }
  $deviceLine = & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^emulator-\d+\s+device' } |
    Select-Object -First 1
  if ($deviceLine) {
    $serial = ($deviceLine -split '\s+')[0]
    $sys = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).Trim()
    $dev = (& $adb -s $serial shell getprop dev.bootcomplete 2>$null).Trim()
    $anim = (& $adb -s $serial shell getprop init.svc.bootanim 2>$null).Trim()
    if (($sys -eq '1' -or $dev -eq '1') -and $anim -eq 'stopped') { break }
  }
  Start-Sleep -Seconds 2
}
if (-not $serial) {
  throw "Day 71 emulator did not boot within $TimeoutSeconds seconds."
}

& $adb -s $serial shell settings put global auto_time_zone 0 | Out-Null
& $adb -s $serial shell setprop persist.sys.timezone Asia/Bangkok | Out-Null
$installOutput = & $adb -s $serial install -r -t $apk 2>&1
if ($LASTEXITCODE -ne 0 -or ($installOutput -join "`n") -notmatch 'Success') {
  throw "Day 71 exact APK install failed: $($installOutput -join ' | ')"
}
$installOutput | Set-Content -LiteralPath (Join-Path $output 'adb-install.raw.txt') -Encoding UTF8
& $adb -s $serial shell pm clear $package | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Day 71 package reset failed.' }
$launchOutput = & $adb -s $serial shell am start -S -W -n $component 2>&1
if ($LASTEXITCODE -ne 0 -or ($launchOutput -join "`n") -notmatch 'Status:\s*ok') {
  throw "Day 71 cold start failed: $($launchOutput -join ' | ')"
}
$launchOutput | Set-Content -LiteralPath (Join-Path $output 'adb-cold-start.raw.txt') -Encoding UTF8
Start-Sleep -Seconds 5
$pidText = (& $adb -s $serial shell pidof $package).Trim()
if ($pidText -notmatch '^\d+$') { throw 'Day 71 app process is not alive.' }

$runtime = [ordered]@{
  schemaVersion = 1
  day = 71
  status = 'PASS'
  startedAt = $startedAt.ToString('o')
  capturedAt = (Get-Date).ToString('o')
  build = [ordered]@{
    path = 'output-evidence/day70/pawmate-day70-phase2-fixed-android-test-debug.apk'
    bytes = $apkInfo.Length
    sha256 = $apkSha
    testOnly = $true
    productionFlags = 'false/false'
    stagingFlags = 'true/true'
  }
  workbook = [ordered]@{
    path = 'docs/qa/pawmate_android_test_cases_v1.xlsx'
    sha256 = $workbookSha
  }
  postgres = [ordered]@{
    version = $postgresVersion
    postgis = $postgisVersion
    tables = $tableCount
    listenerProcessId = $pgListener.OwningProcess
    dataDirectory = 'output-evidence/day66/postgres-data'
  }
  backend = [ordered]@{
    rootProcessId = $backendProcess.Id
    listenerProcessId = $backendListener.OwningProcess
    healthStatus = $healthStatus
  }
  redis = [ordered]@{
    listenerProcessId = $redisListener.OwningProcess
    bind = '127.0.0.1'
    port = 6379
    ping = $pong
    windowsService = $false
    persistence = $false
  }
  syntheticSeed = [ordered]@{
    account = 'qa.owner.01@pawmate.test'
    userId = $seedRecord.userId
    verified = $seedRecord.emailVerified
    passwordStoredInEvidence = $false
  }
  emulator = [ordered]@{
    avd = (& $adb -s $serial shell getprop ro.boot.qemu.avd_name).Trim()
    serial = $serial
    emulatorProcessId = $emulatorProcess.Id
    api = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
    android = (& $adb -s $serial shell getprop ro.build.version.release).Trim()
    abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
    window = (& $adb -s $serial shell wm size).Trim()
    density = (& $adb -s $serial shell wm density).Trim()
    locale = (& $adb -s $serial shell getprop persist.sys.locale).Trim()
    timezone = (& $adb -s $serial shell getprop persist.sys.timezone).Trim()
    coldBootFlags = @('-no-snapshot-load','-no-snapshot-save','-read-only')
  }
  app = [ordered]@{
    package = $package
    component = $component
    processId = [int]$pidText
    launchStatus = (($launchOutput | Select-String 'Status:').Line -join '').Trim()
  }
}
if (
  $runtime.emulator.avd -ne $AvdName -or
  $runtime.emulator.api -ne '35' -or
  $runtime.emulator.abi -ne 'x86_64'
) {
  throw "Day 71 AVD identity mismatch: $($runtime.emulator | ConvertTo-Json -Compress)"
}
$runtime | ConvertTo-Json -Depth 7 | Set-Content `
  -LiteralPath (Join-Path $output 'day71-runtime.json') -Encoding UTF8
$runtime | ConvertTo-Json -Depth 7

