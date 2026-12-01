param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 240
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day67'
$day66 = Join-Path $Root 'output-evidence\day66'
$pgRoot = Join-Path $day66 'portable-postgres\pgsql'
$pgData = Join-Path $day66 'postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$postgres = Join-Path $pgRoot 'bin\postgres.exe'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
$backend = Join-Path $Root 'backend'
$node = (Get-Command node -ErrorAction Stop).Source
$tsx = Join-Path $backend 'node_modules\tsx\dist\cli.mjs'
$curl = 'C:\Windows\System32\curl.exe'
$sdk = 'C:\Users\duongnx\AppData\Local\Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$apk = Join-Path $day66 'pawmate-day66-android-test-debug.apk'
$package = 'com.pawmate.pawmate_mobile'
$component = "$package/.MainActivity"
$expectedApkSha = '5ad69d502538a935b325f6330b142cbd85f69d8d9fab62c755a5745a5a125c82'
$expectedWorkbookSha = 'dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86'

New-Item -ItemType Directory -Force -Path $output | Out-Null
foreach ($required in @(
  $pgCtl,
  $psql,
  $postgres,
  (Join-Path $pgData 'PG_VERSION'),
  $tsx,
  $curl,
  $adb,
  $emulator,
  $apk,
  (Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx')
)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 67 prerequisite is missing: $required"
  }
}

$apkInfo = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $apk).Hash.ToLowerInvariant()
$workbook = Join-Path $Root 'docs\qa\pawmate_android_test_cases_v1.xlsx'
$workbookSha = (Get-FileHash -Algorithm SHA256 -LiteralPath $workbook).Hash.ToLowerInvariant()
if ($apkInfo.Length -ne 196036723 -or $apkSha -ne $expectedApkSha) {
  throw "Day 66 APK drift: bytes=$($apkInfo.Length), sha256=$apkSha"
}
if ($workbookSha -ne $expectedWorkbookSha) {
  throw "Day 65 workbook drift: sha256=$workbookSha"
}
if (Get-NetTCPConnection -LocalPort 3000,5432,6379 -State Listen -ErrorAction SilentlyContinue) {
  throw 'Day 67 requires clean ports 3000, 5432 and 6379.'
}
$existingDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existingDevices.Count -gt 0) {
  throw "Day 67 requires a fresh Android lane: $($existingDevices -join ', ')"
}

$startedAt = Get-Date
$postgresLog = Join-Path $output 'postgres-runtime.raw.log'
$env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
& $pgCtl -D $pgData -l $postgresLog -o '"-h" "127.0.0.1" "-p" "5432"' -w start
if ($LASTEXITCODE -ne 0) {
  throw "Day 67 PostgreSQL start failed with exit $LASTEXITCODE."
}
$pgListener = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction Stop |
  Select-Object -First 1
$pgOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($pgListener.OwningProcess)"
if (-not $pgOwner -or -not $pgOwner.ExecutablePath.StartsWith(
  $pgRoot,
  [System.StringComparison]::OrdinalIgnoreCase
)) {
  throw 'Day 67 PostgreSQL listener ownership mismatch.'
}
$postgresVersion = (& $postgres --version).Trim()
$postgisVersion = (& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
  'SELECT postgis_lib_version();').Trim()
$tableCount = [int]((& $psql -h 127.0.0.1 -p 5432 -U pawmate -d pawmate -Atc `
  "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';").Trim())
if ($tableCount -ne 29) {
  throw "Day 67 database contract mismatch: expected 29 tables, got $tableCount."
}

& (Join-Path $PSScriptRoot 'bootstrap-day67-redis.ps1') -Root $Root -Start | Out-Null
$redisRuntime = Get-Content -LiteralPath (Join-Path $output 'redis-runtime.json') `
  -Raw -Encoding UTF8 | ConvertFrom-Json
if ($redisRuntime.status -ne 'PASS' -or $redisRuntime.ping -ne 'PONG') {
  throw 'Day 67 Redis runtime failed its PING contract.'
}

$previousDatabaseUrl = $env:DATABASE_URL
$previousE2eEmail = $env:PAWMATE_E2E_EMAIL
$previousSkipEnv = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
try {
  $env:DATABASE_URL = $databaseUrl
  $env:PAWMATE_E2E_EMAIL = 'qa.owner.01@pawmate.test'
  $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
  $seedOutput = & $node (Join-Path $backend 'scripts\seed-mobile-e2e-user.cjs') 2>&1
  $seedExit = $LASTEXITCODE
  if ($seedExit -ne 0) {
    throw "Day 67 synthetic account seed failed: $($seedOutput -join ' | ')"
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
$previousDatabaseUrl = $env:DATABASE_URL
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
    throw "Day 67 backend exited early: $stderr"
  }
  try {
    $probe = & $curl --noproxy '*' --max-time 3 -sS -w "`n%{http_code}" `
      'http://127.0.0.1:3000/health' 2>$null
    $lines = @($probe | ForEach-Object { "$_" })
    if ($lines.Count -ge 2) {
      $healthStatus = [int]$lines[-1]
      $healthBody = ($lines[0..($lines.Count - 2)] -join "`n")
    }
    if ($healthStatus -eq 200 -and $healthBody -match '"status"\s*:\s*"ok"') {
      break
    }
  } catch {
    Start-Sleep -Milliseconds 500
  }
}
if ($healthStatus -ne 200) {
  throw 'Day 67 backend health check failed.'
}
$backendListener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction Stop |
  Select-Object -First 1
$backendOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($backendListener.OwningProcess)"
if (-not $backendOwner -or $backendOwner.CommandLine -notmatch 'src[/\\]index\.ts') {
  throw 'Day 67 backend listener ownership mismatch.'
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
    throw "Day 67 emulator exited before boot: $($emulatorProcess.ExitCode)"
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
  throw "Day 67 emulator did not boot within $TimeoutSeconds seconds."
}

& $adb -s $serial shell settings put global auto_time_zone 0 | Out-Null
& $adb -s $serial shell setprop persist.sys.timezone Asia/Bangkok | Out-Null
$installOutput = & $adb -s $serial install -r -t $apk 2>&1
if ($LASTEXITCODE -ne 0 -or ($installOutput -join "`n") -notmatch 'Success') {
  throw "Day 67 exact APK install failed: $($installOutput -join ' | ')"
}
$installOutput | Set-Content -LiteralPath (Join-Path $output 'adb-install.raw.txt') -Encoding UTF8
& $adb -s $serial shell pm clear $package | Out-Null
if ($LASTEXITCODE -ne 0) { throw 'Day 67 package reset failed.' }
& $adb -s $serial logcat -c
$launchOutput = & $adb -s $serial shell am start -S -W -n $component 2>&1
if ($LASTEXITCODE -ne 0 -or ($launchOutput -join "`n") -notmatch 'Status:\s*ok') {
  throw "Day 67 cold start failed: $($launchOutput -join ' | ')"
}
$launchOutput | Set-Content -LiteralPath (Join-Path $output 'adb-cold-start.raw.txt') -Encoding UTF8
Start-Sleep -Seconds 5
$pidText = (& $adb -s $serial shell pidof $package).Trim()
if ($pidText -notmatch '^\d+$') { throw 'Day 67 app process is not alive.' }

$remotePng = '/sdcard/day67-entry.png'
$remoteXml = '/sdcard/day67-entry.xml'
& $adb -s $serial shell screencap -p $remotePng
& $adb -s $serial pull $remotePng (Join-Path $output 'day67-entry.png') | Out-Null
& $adb -s $serial shell uiautomator dump $remoteXml | Out-Null
& $adb -s $serial pull $remoteXml (Join-Path $output 'day67-entry.xml') | Out-Null
& $adb -s $serial shell rm -f $remotePng $remoteXml | Out-Null

$runtime = [ordered]@{
  schemaVersion = 1
  day = 67
  status = 'PASS'
  startedAt = $startedAt.ToString('o')
  capturedAt = (Get-Date).ToString('o')
  build = [ordered]@{
    path = 'output-evidence/day66/pawmate-day66-android-test-debug.apk'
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
    source = $redisRuntime.source
    archiveSha256 = $redisRuntime.archive.sha256
    listenerProcessId = $redisRuntime.listenerProcessId
    bind = $redisRuntime.bind
    port = $redisRuntime.port
    ping = $redisRuntime.ping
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
  throw "Day 67 AVD identity mismatch: $($runtime.emulator | ConvertTo-Json -Compress)"
}
$runtime | ConvertTo-Json -Depth 7 | Set-Content `
  -LiteralPath (Join-Path $output 'day67-runtime.json') -Encoding UTF8
$runtime | ConvertTo-Json -Depth 7
