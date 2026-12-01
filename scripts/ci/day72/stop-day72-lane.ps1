[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day72'
$runtime = Get-Content -LiteralPath (
  Join-Path $output 'day72-runtime.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json
$resultPath = Join-Path $output 'day72-teardown.json'
$adb = (Get-Command adb -ErrorAction Stop).Source
$node = (Get-Command node -ErrorAction Stop).Source
$pgCtl = Join-Path $Root (
  'output-evidence\day66\portable-postgres\pgsql\bin\pg_ctl.exe'
)
$pgData = Join-Path $Root $runtime.postgres.dataDirectory

function Get-Listener([int]$Port) {
  Get-NetTCPConnection `
    -LocalPort $Port `
    -State Listen `
    -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

function Wait-Until([scriptblock]$Condition, [int]$Seconds = 20) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)
  return $false
}

& $node (Join-Path $PSScriptRoot 'cleanup-day72-fixtures.mjs') | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "Day 72 fixture cleanup failed with exit $LASTEXITCODE."
}
$cleanup = Get-Content -LiteralPath (
  Join-Path $output 'day72-fixture-cleanup.json'
) -Raw -Encoding UTF8 | ConvertFrom-Json

$targets = [ordered]@{}
$serial = [string]$runtime.emulator.serial
$package = [string]$runtime.app.package
$devicesBefore = (& $adb devices) -join "`n"
$deviceReset = [ordered]@{
  attempted = $false
  appDataCleared = $false
  fontScaleRestored = $false
  displayOverrideReset = $false
}
if ($devicesBefore -match [regex]::Escape($serial)) {
  $deviceReset.attempted = $true
  & $adb -s $serial shell settings put system font_scale 1.0 | Out-Null
  & $adb -s $serial shell wm size reset | Out-Null
  & $adb -s $serial shell wm density reset | Out-Null
  & $adb -s $serial shell pm clear $package | Out-Null
  $deviceReset.appDataCleared = $LASTEXITCODE -eq 0
  $deviceReset.fontScaleRestored = (
    ((& $adb -s $serial shell settings get system font_scale) -join '').
      Trim() -eq '1.0'
  )
  $deviceReset.displayOverrideReset = (
    ((& $adb -s $serial shell wm size) -join ' ') -match
      'Physical size: 1080x2400'
  )
}

$backendListener = Get-Listener 3000
if ($backendListener) {
  $backend = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($backendListener.OwningProcess)"
  )
  if (
    !$backend -or
    $backend.Name -ne 'node.exe' -or
    $backend.CommandLine -notmatch 'PawMate.+backend.+src/index\.ts'
  ) {
    throw 'Refusing to stop port 3000: not the scoped PawMate backend.'
  }
  $targets.backendListener = [int]$backend.ProcessId
  Stop-Process -Id $backend.ProcessId -Force
}
$backendRoot = Get-CimInstance Win32_Process -Filter (
  "ProcessId=$($runtime.backend.rootProcessId)"
) -ErrorAction SilentlyContinue
if ($backendRoot) {
  if (
    $backendRoot.Name -ne 'node.exe' -or
    $backendRoot.CommandLine -notmatch 'tsx.+src/index\.ts'
  ) {
    throw 'Refusing to stop backend root: ownership mismatch.'
  }
  $targets.backendRoot = [int]$backendRoot.ProcessId
  Stop-Process -Id $backendRoot.ProcessId -Force
}

$redisListener = Get-Listener 6379
if ($redisListener) {
  $redis = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($redisListener.OwningProcess)"
  )
  if (
    !$redis -or
    [int]$redis.ProcessId -ne [int]$runtime.redis.processId -or
    $redis.Name -ne 'redis-server.exe' -or
    $redis.ExecutablePath -notmatch
      'PawMate.+portable-redis.+redis-server\.exe$' -or
    $redis.CommandLine -notmatch '--bind 127\.0\.0\.1 --port 6379'
  ) {
    throw 'Refusing to stop port 6379: not the scoped portable Redis.'
  }
  $targets.redis = [int]$redis.ProcessId
  Stop-Process -Id $redis.ProcessId -Force
}

if ($devicesBefore -match [regex]::Escape($serial)) {
  $targets.emulator = $serial
  & $adb -s $serial emu kill | Out-Null
  if (
    !(Wait-Until {
      ((& $adb devices) -join "`n") -notmatch [regex]::Escape($serial)
    } 30)
  ) {
    throw 'Day 72 emulator did not stop within 30 seconds.'
  }
}

$postgresListener = Get-Listener 5432
if ($postgresListener) {
  $postgres = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($postgresListener.OwningProcess)"
  )
  if (
    !$postgres -or
    $postgres.Name -ne 'postgres.exe' -or
    $postgres.ExecutablePath -notmatch
      'PawMate.+portable-postgres.+postgres\.exe$' -or
    $postgres.CommandLine -notmatch
      'day66.+postgres-data.+127\.0\.0\.1.+5432'
  ) {
    throw 'Refusing to stop port 5432: not the scoped portable PostgreSQL.'
  }
  $targets.postgres = [int]$postgres.ProcessId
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
$status = if (
  $cleanup.status -eq 'PASS' -and
  !$cleanup.fixture.remaining -and
  $cleanup.adoptionRequestCount -eq 0 -and
  $cleanup.reusableQaUserPreserved -and
  ($ports.Values -notcontains 'LISTENING') -and
  $devicesAfter -notmatch [regex]::Escape($serial) -and
  (!$deviceReset.attempted -or (
    $deviceReset.appDataCleared -and
    $deviceReset.fontScaleRestored -and
    $deviceReset.displayOverrideReset
  ))
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  day = 72
  status = $status
  stoppedAt = (Get-Date).ToString('o')
  targets = $targets
  verification = [ordered]@{
    fixtureCleanup = $cleanup.status
    fixtureRemaining = $cleanup.fixture.remaining
    adoptionRequestCount = $cleanup.adoptionRequestCount
    reusableQaUserPreserved = $cleanup.reusableQaUserPreserved
    deviceReset = $deviceReset
    ports = $ports
    emulatorSerial = $serial
    emulatorPresent = $devicesAfter -match [regex]::Escape($serial)
  }
}
[System.IO.File]::WriteAllText(
  $resultPath,
  "$($result | ConvertTo-Json -Depth 8)$([Environment]::NewLine)",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }
