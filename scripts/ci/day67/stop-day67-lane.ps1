param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day67'
$runtimePath = Join-Path $output 'day67-runtime.json'
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
if (-not (Test-Path -LiteralPath $runtimePath)) {
  throw "Day 67 runtime manifest is missing: $runtimePath"
}
$runtime = Get-Content -LiteralPath $runtimePath -Raw -Encoding UTF8 | ConvertFrom-Json

$serial = [string]$runtime.emulator.serial
$emulatorPid = [int]$runtime.emulator.emulatorProcessId
if (@(& $adb devices | Select-Object -Skip 1 | Where-Object { $_ -match "^$serial\s+" }).Count -gt 0) {
  & $adb -s $serial emu kill | Out-Null
}
Start-Sleep -Seconds 2

foreach ($candidatePid in @(
  [int]$runtime.backend.rootProcessId,
  [int]$runtime.backend.listenerProcessId
) | Select-Object -Unique) {
  $process = Get-CimInstance Win32_Process -Filter "ProcessId=$candidatePid"
  if (
    $process -and
    $process.CommandLine -match 'PawMate.*backend|backend.*PawMate|src[/\\]index\.ts|tsx[/\\]dist[/\\]cli\.mjs'
  ) {
    Stop-Process -Id $candidatePid -Force -ErrorAction SilentlyContinue
  }
}
Start-Sleep -Milliseconds 500

$redisRuntimePath = Join-Path $output 'redis-runtime.json'
if (Test-Path -LiteralPath $redisRuntimePath) {
  $redisRuntime = Get-Content -LiteralPath $redisRuntimePath -Raw -Encoding UTF8 |
    ConvertFrom-Json
  $redisRoot = Join-Path $output 'portable-redis\redis-3.0.504'
  foreach ($candidatePid in @(
    [int]$redisRuntime.processId,
    [int]$redisRuntime.listenerProcessId
  ) | Select-Object -Unique) {
    $process = Get-CimInstance Win32_Process -Filter "ProcessId=$candidatePid"
    if (
      $process -and
      $process.ExecutablePath.StartsWith(
        $redisRoot,
        [System.StringComparison]::OrdinalIgnoreCase
      )
    ) {
      Stop-Process -Id $candidatePid -Force -ErrorAction SilentlyContinue
    }
  }
}
Start-Sleep -Milliseconds 500

$pgRoot = Join-Path $Root 'output-evidence\day66\portable-postgres\pgsql'
$pgData = Join-Path $Root 'output-evidence\day66\postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$pgListener = Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1
if ($pgListener) {
  $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($pgListener.OwningProcess)"
  if (-not $owner -or -not $owner.ExecutablePath.StartsWith(
    $pgRoot,
    [System.StringComparison]::OrdinalIgnoreCase
  )) {
    throw 'Refusing to stop an unowned PostgreSQL listener.'
  }
  & $pgCtl -D $pgData -m fast -w stop
  if ($LASTEXITCODE -ne 0) {
    throw "Day 67 PostgreSQL teardown failed with exit $LASTEXITCODE."
  }
}

$devicesAfter = @(
  & $adb devices |
    Select-Object -Skip 1 |
    Where-Object { $_ -match '^\S+\s+device' }
)
$port3000 = @(Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
$port5432 = @(Get-NetTCPConnection -LocalPort 5432 -State Listen -ErrorAction SilentlyContinue)
$port6379 = @(Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue)
$emulatorProcess = Get-Process -Id $emulatorPid -ErrorAction SilentlyContinue
$result = [ordered]@{
  schemaVersion = 1
  day = 67
  status = if (
    $devicesAfter.Count -eq 0 -and
    $port3000.Count -eq 0 -and
    $port5432.Count -eq 0 -and
    $port6379.Count -eq 0 -and
    $null -eq $emulatorProcess
  ) { 'PASS' } else { 'FAIL' }
  stoppedAt = (Get-Date).ToString('o')
  connectedDevices = $devicesAfter
  port3000Listeners = @($port3000 | ForEach-Object OwningProcess)
  port5432Listeners = @($port5432 | ForEach-Object OwningProcess)
  port6379Listeners = @($port6379 | ForEach-Object OwningProcess)
  emulatorProcessPresent = $null -ne $emulatorProcess
}
$result | ConvertTo-Json -Depth 5 | Set-Content `
  -LiteralPath (Join-Path $output 'day67-teardown.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 5
if ($result.status -ne 'PASS') {
  throw 'Day 67 runtime did not stop cleanly.'
}
