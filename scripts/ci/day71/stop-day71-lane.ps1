[CmdletBinding()]
param(
  [string] $Root
)

$ErrorActionPreference = 'Stop'
if ([string]::IsNullOrWhiteSpace($Root)) {
  $Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
}
$output = Join-Path $Root 'output-evidence\day71'
$runtime = Get-Content -LiteralPath (
  Join-Path $output 'day71-runtime.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
$teardownPath = Join-Path $output 'day71-teardown.json'
$adb = (Get-Command adb -ErrorAction Stop).Source
$pgCtl = Join-Path $Root 'output-evidence\day66\portable-postgres\pgsql\bin\pg_ctl.exe'
$pgData = Join-Path $Root $runtime.postgres.dataDirectory
$node = (Get-Command node -ErrorAction Stop).Source

function Get-Listener([int] $Port) {
  Get-NetTCPConnection `
    -LocalPort $Port `
    -State Listen `
    -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

function Wait-Until([scriptblock] $Condition, [int] $Seconds = 20) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)
  return $false
}

function Write-JsonUtf8 {
  param([string] $Path, $Value)
  [System.IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 10)`n",
    [System.Text.UTF8Encoding]::new($false)
  )
}

$previousDatabaseUrl = $env:DATABASE_URL
try {
  $env:DATABASE_URL =
    'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'
  & $node (Join-Path $PSScriptRoot 'seed-day71-device-fixtures.cjs') --cleanup |
    Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "Day 71 fixture cleanup failed with exit $LASTEXITCODE."
  }
} finally {
  $env:DATABASE_URL = $previousDatabaseUrl
}

$serial = [string] $runtime.emulator.serial
$package = [string] $runtime.app.package
$devicesBefore = (& $adb devices) -join "`n"
$deviceReset = [ordered]@{
  attempted = $false
  appDataCleared = $false
  accessibilityDisabled = $false
  fontScaleRestored = $false
  displayOverrideReset = $false
}
if ($devicesBefore -match [regex]::Escape($serial)) {
  $deviceReset.attempted = $true
  & $adb -s $serial shell settings delete secure enabled_accessibility_services |
    Out-Null
  & $adb -s $serial shell settings put secure accessibility_enabled 0 |
    Out-Null
  & $adb -s $serial shell settings put secure touch_exploration_enabled 0 |
    Out-Null
  & $adb -s $serial shell settings put system font_scale 1.0 | Out-Null
  & $adb -s $serial shell wm size reset | Out-Null
  & $adb -s $serial shell wm density reset | Out-Null
  & $adb -s $serial shell pm revoke $package android.permission.ACCESS_FINE_LOCATION 2>$null
  & $adb -s $serial shell pm revoke $package android.permission.ACCESS_COARSE_LOCATION 2>$null
  & $adb -s $serial shell pm clear $package | Out-Null
  $deviceReset.appDataCleared = $LASTEXITCODE -eq 0
  $deviceReset.accessibilityDisabled = (
    ((& $adb -s $serial shell settings get secure accessibility_enabled) -join '').Trim() -eq '0'
  )
  $deviceReset.fontScaleRestored = (
    ((& $adb -s $serial shell settings get system font_scale) -join '').Trim() -eq '1.0'
  )
  $deviceReset.displayOverrideReset = (
    ((& $adb -s $serial shell wm size) -join ' ') -match 'Physical size: 1080x2400'
  )
}

$targets = [ordered]@{}
$backendListener = Get-Listener 3000
if ($backendListener) {
  $backendProcess = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($backendListener.OwningProcess)"
  )
  if (
    -not $backendProcess -or
    $backendProcess.Name -ne 'node.exe' -or
    $backendProcess.CommandLine -notmatch 'PawMate.+backend.+src/index\.ts'
  ) {
    throw 'Refusing to stop port 3000: listener is not the scoped PawMate backend.'
  }
  $targets.backendListener = [int] $backendListener.OwningProcess
  Stop-Process -Id $backendListener.OwningProcess -Force
}
$backendRoot = Get-CimInstance Win32_Process -Filter (
  "ProcessId=$($runtime.backend.rootProcessId)"
) -ErrorAction SilentlyContinue
if ($backendRoot) {
  if (
    $backendRoot.Name -ne 'node.exe' -or
    $backendRoot.CommandLine -notmatch 'tsx.+src/index\.ts'
  ) {
    throw 'Refusing to stop backend root: command line is not the scoped Day 71 backend.'
  }
  $targets.backendRoot = [int] $backendRoot.ProcessId
  Stop-Process -Id $backendRoot.ProcessId -Force
}

$redisListener = Get-Listener 6379
if ($redisListener) {
  $redisProcess = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($redisListener.OwningProcess)"
  )
  if (
    -not $redisProcess -or
    [int] $redisListener.OwningProcess -ne
      [int] $runtime.redis.listenerProcessId -or
    $redisProcess.Name -ne 'redis-server.exe' -or
    $redisProcess.ExecutablePath -notmatch 'PawMate.+portable-redis.+redis-server\.exe$' -or
    $redisProcess.CommandLine -notmatch '--bind 127\.0\.0\.1 --port 6379'
  ) {
    throw 'Refusing to stop port 6379: listener is not scoped portable Redis.'
  }
  $targets.redis = [int] $redisListener.OwningProcess
  Stop-Process -Id $redisListener.OwningProcess -Force
}

if ($devicesBefore -match [regex]::Escape($serial)) {
  $targets.emulator = $serial
  & $adb -s $serial emu kill | Out-Null
  if (
    -not (Wait-Until {
      ((& $adb devices) -join "`n") -notmatch [regex]::Escape($serial)
    } 30)
  ) {
    throw 'Day 71 emulator did not stop within 30 seconds.'
  }
}

$postgresListener = Get-Listener 5432
if ($postgresListener) {
  $postgresProcess = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($postgresListener.OwningProcess)"
  )
  if (
    -not $postgresProcess -or
    [int] $postgresListener.OwningProcess -ne
      [int] $runtime.postgres.listenerProcessId -or
    $postgresProcess.Name -ne 'postgres.exe' -or
    $postgresProcess.ExecutablePath -notmatch 'PawMate.+portable-postgres.+postgres\.exe$' -or
    $postgresProcess.CommandLine -notmatch '-p 5432'
  ) {
    throw 'Refusing to stop port 5432: listener is not scoped portable PostgreSQL.'
  }
  $targets.postgres = [int] $postgresListener.OwningProcess
  & $pgCtl -D $pgData -m fast -w stop | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "PostgreSQL stop failed with exit $LASTEXITCODE."
  }
}

$ports = [ordered]@{}
foreach ($port in 3000, 5432, 6379) {
  $ports["$port"] = if (Get-Listener $port) { 'LISTENING' } else { 'STOPPED' }
}
$devicesAfter = (& $adb devices) -join "`n"
$fixtureCleanup = Get-Content -LiteralPath (
  Join-Path $output 'day71-device-fixture-cleanup.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
$status = if (
  $fixtureCleanup.status -eq 'PASS' -and
  $fixtureCleanup.reusableQaUserPreserved -and
  ($ports.Values -notcontains 'LISTENING') -and
  $devicesAfter -notmatch [regex]::Escape($serial) -and
  (-not $deviceReset.attempted -or (
    $deviceReset.appDataCleared -and
    $deviceReset.accessibilityDisabled -and
    $deviceReset.fontScaleRestored -and
    $deviceReset.displayOverrideReset
  ))
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schemaVersion = 1
  day = 71
  status = $status
  stoppedAt = (Get-Date).ToString('o')
  targets = $targets
  verification = [ordered]@{
    fixtureCleanup = $fixtureCleanup.status
    fixtureCounts = $fixtureCleanup.counts
    reusableQaUserPreserved = $fixtureCleanup.reusableQaUserPreserved
    deviceReset = $deviceReset
    ports = $ports
    emulatorSerial = $serial
    emulatorPresent = $devicesAfter -match [regex]::Escape($serial)
  }
}
Write-JsonUtf8 -Path $teardownPath -Value $result
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
