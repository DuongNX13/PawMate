[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][ValidateRange(73, 78)][int]$Day,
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
$runtimePath = Join-Path $output "day$Day-runtime.json"
$runtime = Get-Content -LiteralPath $runtimePath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$adb = Join-Path $env:LOCALAPPDATA 'Android\Sdk\platform-tools\adb.exe'
$psql = Join-Path $root (
  'output-evidence\day66\portable-postgres\pgsql\bin\psql.exe'
)
$pgCtl = Join-Path $root (
  'output-evidence\day66\portable-postgres\pgsql\bin\pg_ctl.exe'
)
$pgData = Join-Path $root $runtime.postgres.dataDirectory

function Get-Listener([int]$Port) {
  Get-NetTCPConnection `
    -LocalPort $Port `
    -State Listen `
    -ErrorAction SilentlyContinue |
    Select-Object -First 1
}
function Wait-Until([scriptblock]$Condition, [int]$Seconds = 30) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)
  return $false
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
  return ((& $psql `
    -h 127.0.0.1 `
    -p 5432 `
    -U pawmate `
    -d pawmate `
    -Atc $query).Trim() | ConvertFrom-Json)
}

$databaseAfter = Get-DatabaseCounts
$databaseBaseline = $runtime.fixtures.databaseBaseline
$databaseDrift = @()
foreach ($property in $databaseBaseline.PSObject.Properties.Name) {
  if (
    [long]$databaseBaseline.$property -ne
    [long]$databaseAfter.$property
  ) {
    $databaseDrift += [ordered]@{
      table = $property
      before = [long]$databaseBaseline.$property
      after = [long]$databaseAfter.$property
    }
  }
}

$serial = [string]$runtime.emulator.serial
$package = [string]$runtime.app.package
$devicesBefore = (& $adb devices) -join "`n"
if ($devicesBefore -match [regex]::Escape($serial)) {
  & $adb -s $serial shell settings put system font_scale 1.0 | Out-Null
  & $adb -s $serial shell wm size reset | Out-Null
  & $adb -s $serial shell wm density reset | Out-Null
  & $adb -s $serial shell pm clear $package | Out-Null
}

$backendListener = Get-Listener 3000
if ($backendListener) {
  $process = Get-CimInstance Win32_Process -Filter (
    "ProcessId=$($backendListener.OwningProcess)"
  )
  if (
    !$process -or
    $process.Name -ne 'node.exe' -or
    $process.CommandLine -notmatch 'PawMate.+backend.+src/index\.ts'
  ) {
    throw "Day $Day refuses to stop unowned port 3000."
  }
  Stop-Process -Id $process.ProcessId -Force
}
$backendRoot = Get-CimInstance Win32_Process -Filter (
  "ProcessId=$($runtime.backend.rootProcessId)"
) -ErrorAction SilentlyContinue
if ($backendRoot) {
  Stop-Process -Id $backendRoot.ProcessId -Force
}
$redisListener = Get-Listener 6379
if ($redisListener) {
  if (
    [int]$redisListener.OwningProcess -ne
    [int]$runtime.redis.processId
  ) {
    throw "Day $Day refuses to stop unowned port 6379."
  }
  Stop-Process -Id $redisListener.OwningProcess -Force
}
if ($devicesBefore -match [regex]::Escape($serial)) {
  & $adb -s $serial emu kill | Out-Null
  if (
    !(Wait-Until {
      ((& $adb devices) -join "`n") -notmatch [regex]::Escape($serial)
    })
  ) {
    throw "Day $Day emulator did not stop."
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
    $postgres.ExecutablePath -notmatch 'PawMate.+portable-postgres'
  ) {
    throw "Day $Day refuses to stop unowned port 5432."
  }
  & $pgCtl -D $pgData -m fast -w stop | Out-Null
  if ($LASTEXITCODE -ne 0) {
    throw "Day $Day PostgreSQL stop failed."
  }
}

$ports = [ordered]@{}
foreach ($port in 3000,5432,6379) {
  $ports["$port"] = if (Get-Listener $port) {
    'LISTENING'
  } else {
    'STOPPED'
  }
}
$devicesAfter = (& $adb devices) -join "`n"
$status = if (
  $databaseDrift.Count -eq 0 -and
  ($ports.Values -notcontains 'LISTENING') -and
  $devicesAfter -notmatch [regex]::Escape($serial)
) { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  schemaVersion = 1
  runId = Split-Path $output -Leaf
  evidenceRoot = $evidenceRelative.Replace('\', '/')
  day = $Day
  status = $status
  stoppedAt = (Get-Date).ToString('o')
  verification = [ordered]@{
    databaseBaseline = $databaseBaseline
    databaseAfter = $databaseAfter
    databaseDrift = $databaseDrift
    ports = $ports
    emulatorSerial = $serial
    emulatorPresent = $devicesAfter -match [regex]::Escape($serial)
  }
}
[System.IO.File]::WriteAllText(
  (Join-Path $output "day$Day-teardown.json"),
  "$($result | ConvertTo-Json -Depth 10)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 10
if ($status -ne 'PASS') { exit 1 }
