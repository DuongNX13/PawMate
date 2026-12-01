[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateRange(73, 78)][int]$Day,
  [Parameter(Mandatory = $true)][string]$ApkRelativePath,
  [Parameter(Mandatory = $true)][string]$ExpectedApkSha256,
  [Parameter(Mandatory = $true)][long]$ExpectedApkBytes,
  [string]$AvdName = 'PawMate_API_35',
  [int]$TimeoutSeconds = 300,
  [string]$EvidenceRelativePath = ''
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$evidenceRelative = if ($EvidenceRelativePath) {
  $EvidenceRelativePath.TrimStart('\', '/')
} else {
  "output-evidence\day$Day"
}
$output = Join-Path $root $evidenceRelative
$day66 = Join-Path $root 'output-evidence\day66'
$day67 = Join-Path $root 'output-evidence\day67'
$pgRoot = Join-Path $day66 'portable-postgres\pgsql'
$pgData = Join-Path $day66 'postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$redisRoot = Join-Path $day67 'portable-redis\redis-3.0.504'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
$backend = Join-Path $root 'backend'
$node = (Get-Command node -ErrorAction Stop).Source
$sdk = Join-Path $env:LOCALAPPDATA 'Android\Sdk'
$adb = Join-Path $sdk 'platform-tools\adb.exe'
$emulator = Join-Path $sdk 'emulator\emulator.exe'
$apk = Join-Path $root $ApkRelativePath
$package = 'com.pawmate.pawmate_mobile'
$component = "$package/.MainActivity"

New-Item -ItemType Directory -Path $output -Force | Out-Null
foreach ($required in @(
  $pgCtl,
  $psql,
  (Join-Path $pgData 'PG_VERSION'),
  $redisServer,
  $redisCli,
  (Join-Path $backend 'node_modules\tsx\dist\cli.mjs'),
  $adb,
  $emulator,
  $apk
)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day $Day runtime prerequisite is missing: $required"
  }
}
$apkInfo = Get-Item -LiteralPath $apk
$apkSha = (Get-FileHash -LiteralPath $apk -Algorithm SHA256).
  Hash.ToLowerInvariant()
if (
  $apkInfo.Length -ne $ExpectedApkBytes -or
  $apkSha -ne $ExpectedApkSha256.ToLowerInvariant()
) {
  throw "Day $Day exact APK hash/size contract failed."
}
if (
  Get-NetTCPConnection `
    -LocalPort 3000,5432,6379 `
    -State Listen `
    -ErrorAction SilentlyContinue
) {
  throw "Day $Day requires clean ports 3000, 5432 and 6379."
}
$existingDevices = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
if ($existingDevices.Count -gt 0) {
  throw "Day $Day requires a fresh Android lane."
}

function Get-DatabaseCounts {
  $query = @'
SELECT json_build_object(
  'pets', (SELECT count(*) FROM pets),
  'health_records', (SELECT count(*) FROM health_records),
  'reminders', (SELECT count(*) FROM reminders),
  'notifications', (SELECT count(*) FROM notifications),
  'reviews', (SELECT count(*) FROM reviews),
  'rescue_cases', (SELECT count(*) FROM rescue_cases),
  'rescue_comments', (SELECT count(*) FROM rescue_comments),
  'rescue_status_events', (SELECT count(*) FROM rescue_status_events),
  'adoption_requests', (SELECT count(*) FROM adoption_requests),
  'adoption_chat_threads', (SELECT count(*) FROM adoption_chat_threads),
  'adoption_chat_messages', (SELECT count(*) FROM adoption_chat_messages)
)::text;
'@
  $raw = (& $psql `
    -h 127.0.0.1 `
    -p 5432 `
    -U pawmate `
    -d pawmate `
    -Atc $query).Trim()
  if ($LASTEXITCODE -ne 0) {
    throw "Day $Day database count query failed."
  }
  return $raw | ConvertFrom-Json
}

function Get-RescueReadSchemaContract {
  $query = @'
SELECT json_build_object(
  'lost_at_type', (
    SELECT data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'rescue_cases'
      AND column_name = 'lost_at'
  ),
  'public_location_generated', (
    SELECT concat_ws(':', is_generated, udt_name)
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'rescue_cases'
      AND column_name = 'public_location'
  ),
  'read_index_count', (
    SELECT count(*)
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname IN (
        'rescue_cases_public_location_gist_idx',
        'rescue_cases_public_recent_idx',
        'rescue_cases_public_status_recent_idx',
        'rescue_cases_public_species_recent_idx',
        'rescue_cases_public_species_status_recent_idx'
      )
  )
)::text;
'@
  $raw = (& $psql `
    -h 127.0.0.1 `
    -p 5432 `
    -U pawmate `
    -d pawmate `
    -Atc $query).Trim()
  if ($LASTEXITCODE -ne 0) {
    throw "Day $Day Rescue read schema contract query failed."
  }
  $contract = $raw | ConvertFrom-Json
  if (
    $contract.lost_at_type -ne 'timestamp with time zone' -or
    $contract.public_location_generated -ne 'ALWAYS:geography' -or
    [int]$contract.read_index_count -ne 5
  ) {
    throw "Day $Day Rescue read schema contract failed: $raw"
  }
  return $contract
}

$postgresStarted = $false
$redisProcess = $null
$backendProcess = $null
$emulatorProcess = $null
$serial = $null
try {
  $startedAt = Get-Date
  $env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
  $postgresLog = Join-Path $output "day$Day-postgres-runtime.raw.log"
  & $pgCtl `
    -D $pgData `
    -l $postgresLog `
    -o '"-h" "127.0.0.1" "-p" "5432"' `
    -w start
  if ($LASTEXITCODE -ne 0) {
    throw "Day $Day PostgreSQL start failed."
  }
  $postgresStarted = $true
  $tableCount = [int]((& $psql `
    -h 127.0.0.1 `
    -p 5432 `
    -U pawmate `
    -d pawmate `
    -Atc "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';").Trim())
  if ($tableCount -ne 29) {
    throw "Day $Day database contract expected 29 tables, got $tableCount."
  }
  $rescueReadSchemaContract = Get-RescueReadSchemaContract

  $redisStdout = Join-Path $output "day$Day-redis.stdout.raw.txt"
  $redisStderr = Join-Path $output "day$Day-redis.stderr.raw.txt"
  $redisProcess = Start-Process `
    -FilePath $redisServer `
    -ArgumentList @(
      '--bind',
      '127.0.0.1',
      '--port',
      '6379',
      '--save',
      '""',
      '--appendonly',
      'no'
    ) `
    -WorkingDirectory $redisRoot `
    -RedirectStandardOutput $redisStdout `
    -RedirectStandardError $redisStderr `
    -WindowStyle Hidden `
    -PassThru
  $redisDeadline = (Get-Date).AddSeconds(20)
  $pong = ''
  while ((Get-Date) -lt $redisDeadline) {
    if ($redisProcess.HasExited) {
      throw "Day $Day Redis exited before PING."
    }
    $pong = (& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
    if ($pong -eq 'PONG') { break }
    Start-Sleep -Milliseconds 250
  }
  if ($pong -ne 'PONG') {
    throw "Day $Day Redis did not return PONG."
  }

  $seededUsers = @()
  $previousDatabaseUrl = $env:DATABASE_URL
  $previousE2eEmail = $env:PAWMATE_E2E_EMAIL
  $previousSkipEnv = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
  try {
    $env:DATABASE_URL = $databaseUrl
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
    foreach ($email in @(
      'mobile-e2e-owner@pawmate.test',
      'qa.owner.01@pawmate.test'
    )) {
      $env:PAWMATE_E2E_EMAIL = $email
      $seedOutput = @(
        & $node (Join-Path $backend 'scripts\seed-mobile-e2e-user.cjs') 2>&1
      )
      if ($LASTEXITCODE -ne 0) {
        throw "Day $Day synthetic account seed failed for $email."
      }
      $seededUsers += $seedOutput[-1] | ConvertFrom-Json
    }
  } finally {
    $env:DATABASE_URL = $previousDatabaseUrl
    $env:PAWMATE_E2E_EMAIL = $previousE2eEmail
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = $previousSkipEnv
  }
  $databaseBaseline = Get-DatabaseCounts

  $backendStdout = Join-Path $output "day$Day-backend.stdout.raw.txt"
  $backendStderr = Join-Path $output "day$Day-backend.stderr.raw.txt"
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
    if ($backendProcess.HasExited) {
      throw "Day $Day backend exited before health check."
    }
    try {
      $response = Invoke-WebRequest `
        -UseBasicParsing `
        -Uri 'http://127.0.0.1:3000/health' `
        -TimeoutSec 3
      $healthStatus = [int]$response.StatusCode
      if (
        $healthStatus -eq 200 -and
        $response.Content -match '"status"\s*:\s*"ok"'
      ) { break }
    } catch {
      Start-Sleep -Milliseconds 500
    }
  }
  if ($healthStatus -ne 200) {
    throw "Day $Day backend health check failed."
  }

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
    -RedirectStandardOutput (Join-Path $output "day$Day-emulator.stdout.raw.txt") `
    -RedirectStandardError (Join-Path $output "day$Day-emulator.stderr.raw.txt") `
    -WindowStyle Hidden `
    -PassThru
  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  $boot = ''
  while ((Get-Date) -lt $deadline) {
    if ($emulatorProcess.HasExited) {
      throw "Day $Day emulator exited before boot."
    }
    $line = & $adb devices |
      Select-Object -Skip 1 |
      Where-Object { $_ -match '^emulator-\d+\s+device' } |
      Select-Object -First 1
    if ($line) {
      $serial = ($line -split '\s+')[0]
      $boot = (& $adb -s $serial shell getprop sys.boot_completed 2>$null).
        Trim()
      if ($boot -eq '1') { break }
    }
    Start-Sleep -Seconds 2
  }
  if (-not $serial -or $boot -ne '1') {
    throw "Day $Day emulator did not become ready."
  }
  & $adb -s $serial shell settings put global window_animation_scale 0 |
    Out-Null
  & $adb -s $serial shell settings put global transition_animation_scale 0 |
    Out-Null
  & $adb -s $serial shell settings put global animator_duration_scale 0 |
    Out-Null
  & $adb -s $serial shell settings put global auto_time_zone 0 | Out-Null
  & $adb -s $serial shell cmd alarm set-timezone Asia/Bangkok | Out-Null
  $deviceTimezone = (& $adb -s $serial shell getprop persist.sys.timezone).
    Trim()
  if ($deviceTimezone -ne 'Asia/Bangkok') {
    throw "Day $Day emulator timezone contract failed: $deviceTimezone"
  }
  $previousPreference = $ErrorActionPreference
  try {
    $ErrorActionPreference = 'Continue'
    $uninstall = @(& $adb -s $serial uninstall $package 2>&1)
    $uninstallExitCode = $LASTEXITCODE
  } finally {
    $ErrorActionPreference = $previousPreference
  }
  if (
    $uninstallExitCode -ne 0 -and
    ($uninstall -join "`n") -notmatch 'Unknown package|not installed'
  ) {
    throw "Day $Day failed to clear a signature-incompatible package."
  }
  $install = @(& $adb -s $serial install -r -t $apk 2>&1)
  if ($LASTEXITCODE -ne 0 -or ($install -join "`n") -notmatch 'Success') {
    throw "Day $Day exact APK install failed."
  }
  & $adb -s $serial shell pm clear $package | Out-Null
  $launch = @(& $adb -s $serial shell am start -S -W -n $component 2>&1)
  $launchExitCode = $LASTEXITCODE
  [System.IO.File]::WriteAllText(
    (Join-Path $output "day$Day-exact-apk-cold-start.raw.txt"),
    "$($launch -join [Environment]::NewLine)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  if (
    $launchExitCode -ne 0 -or
    ($launch -join "`n") -match 'Error type|Activity class .* does not exist'
  ) {
    throw "Day $Day exact APK am-start failed with exit $launchExitCode."
  }
  $appPid = ''
  $processDeadline = (Get-Date).AddSeconds(15)
  while ((Get-Date) -lt $processDeadline) {
    $appPid = (& $adb -s $serial shell pidof $package).Trim()
    if ($appPid -match '^\d+$') { break }
    Start-Sleep -Milliseconds 500
  }
  if ($appPid -notmatch '^\d+$') {
    throw "Day $Day app process is not alive after am-start."
  }

  $runtime = [ordered]@{
    schemaVersion = 1
    runId = Split-Path $output -Leaf
    evidenceRoot = $evidenceRelative.Replace('\', '/')
    day = $Day
    status = 'PASS'
    startedAt = $startedAt.ToString('o')
    capturedAt = (Get-Date).ToString('o')
    exactBuild = [ordered]@{
      path = $ApkRelativePath.Replace('\', '/')
      bytes = $apkInfo.Length
      sha256 = $apkSha
    }
    postgres = [ordered]@{
      tables = $tableCount
      dataDirectory = 'output-evidence/day66/postgres-data'
      rescueReadSchemaContract = $rescueReadSchemaContract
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
    fixtures = [ordered]@{
      users = @($seededUsers | ForEach-Object {
        [ordered]@{ email = $_.email; userId = $_.userId }
      })
      databaseBaseline = $databaseBaseline
      containsTestDataOnly = $true
      passwordStored = $false
      tokenStored = $false
    }
    emulator = [ordered]@{
      processId = $emulatorProcess.Id
      serial = $serial
      avd = (& $adb -s $serial shell getprop ro.boot.qemu.avd_name).Trim()
      api = (& $adb -s $serial shell getprop ro.build.version.sdk).Trim()
      abi = (& $adb -s $serial shell getprop ro.product.cpu.abi).Trim()
      timezone = $deviceTimezone
      previousPackageRemoved = $uninstallExitCode -eq 0
    }
    app = [ordered]@{
      package = $package
      processId = [int]$appPid
      exactApkColdStart = 'PASS'
      amStartExitCode = $launchExitCode
      amStartStatusOk = ($launch -join "`n") -match 'Status:\s*ok'
      rawLog = "$($evidenceRelative.Replace('\', '/'))/day$Day-exact-apk-cold-start.raw.txt"
    }
  }
  [System.IO.File]::WriteAllText(
    (Join-Path $output "day$Day-runtime.json"),
    "$($runtime | ConvertTo-Json -Depth 10)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
  $runtime | ConvertTo-Json -Depth 10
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
