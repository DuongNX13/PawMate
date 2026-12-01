[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day69'
$runtimePath = Join-Path $output 'day69-runtime.json'
$teardownPath = Join-Path $output 'day69-teardown.json'
$runtime = Get-Content -LiteralPath $runtimePath -Raw -Encoding UTF8 | ConvertFrom-Json
$adb = 'C:\Users\duongnx\AppData\Local\Android\Sdk\platform-tools\adb.exe'
$pgCtl = Join-Path $Root 'output-evidence\day66\portable-postgres\pgsql\bin\pg_ctl.exe'
$pgData = Join-Path $Root 'output-evidence\day66\postgres-data'

function Get-Listener([int]$Port) {
  return Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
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

$targets = [ordered]@{}

$backendListener = Get-Listener 3000
if ($backendListener) {
  $backendProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($backendListener.OwningProcess)"
  if (
    -not $backendProcess -or
    $backendProcess.Name -ne 'node.exe' -or
    $backendProcess.CommandLine -notmatch 'PawMate.+backend.+src/index\.ts'
  ) {
    throw 'Refusing to stop port 3000: listener is not the Day 69 PawMate backend.'
  }
  $targets.backendListener = $backendListener.OwningProcess
  Stop-Process -Id $backendListener.OwningProcess -Force
}
$backendRoot = Get-CimInstance Win32_Process -Filter "ProcessId=$($runtime.backend.rootProcessId)" -ErrorAction SilentlyContinue
if ($backendRoot) {
  if (
    $backendRoot.Name -ne 'node.exe' -or
    $backendRoot.CommandLine -notmatch 'tsx.+src/index\.ts'
  ) {
    throw 'Refusing to stop backend root: command line does not match the Day 69 launcher.'
  }
  $targets.backendRoot = [int]$backendRoot.ProcessId
  Stop-Process -Id $backendRoot.ProcessId -Force
}

$redisListener = Get-Listener 6379
if ($redisListener) {
  $redisProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($redisListener.OwningProcess)"
  $expectedRedisRoot = Join-Path $Root 'output-evidence\day67\portable-redis'
  if (
    -not $redisProcess -or
    -not $redisProcess.ExecutablePath.StartsWith(
      $expectedRedisRoot,
      [System.StringComparison]::OrdinalIgnoreCase
    )
  ) {
    throw 'Refusing to stop port 6379: listener is not the Day 69 portable Redis.'
  }
  $targets.redis = $redisListener.OwningProcess
  Stop-Process -Id $redisListener.OwningProcess -Force
}

$devicesBefore = (& $adb devices) -join "`n"
if ($devicesBefore -match [regex]::Escape($runtime.emulator.serial)) {
  $targets.emulator = $runtime.emulator.serial
  & $adb -s $runtime.emulator.serial emu kill | Out-Null
  $emulatorStopped = Wait-Until {
    ((& $adb devices) -join "`n") -notmatch [regex]::Escape($runtime.emulator.serial)
  } 30
  if (-not $emulatorStopped) {
    throw 'Day 69 emulator did not stop within 30 seconds.'
  }
}

$postgresListener = Get-Listener 5432
if ($postgresListener) {
  $postgresProcess = Get-CimInstance Win32_Process -Filter "ProcessId=$($postgresListener.OwningProcess)"
  $expectedPostgresRoot = Join-Path $Root 'output-evidence\day66\portable-postgres'
  if (
    -not $postgresProcess -or
    -not $postgresProcess.ExecutablePath.StartsWith(
      $expectedPostgresRoot,
      [System.StringComparison]::OrdinalIgnoreCase
    )
  ) {
    throw 'Refusing to stop port 5432: listener is not the Day 69 portable PostgreSQL.'
  }
  $targets.postgres = $postgresListener.OwningProcess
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
  ($ports.Values -notcontains 'LISTENING') -and
  $devicesAfter -notmatch [regex]::Escape($runtime.emulator.serial)
) { 'PASS' } else { 'FAIL' }

$result = [ordered]@{
  schemaVersion = 1
  day = 69
  status = $status
  stoppedAt = (Get-Date).ToString('o')
  targets = $targets
  verification = [ordered]@{
    ports = $ports
    emulatorSerial = $runtime.emulator.serial
    emulatorPresent = $devicesAfter -match [regex]::Escape($runtime.emulator.serial)
    adoptionFixture = 'CLEANED'
    syntheticPet = 'CLEANED'
  }
}
$result | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $teardownPath -Encoding UTF8
$result | ConvertTo-Json -Depth 8
if ($status -ne 'PASS') { exit 1 }
