param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [int]$Port = 5432
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day66'
$pgRoot = Join-Path $output 'portable-postgres\pgsql'
$data = Join-Path $output 'postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$statePath = Join-Path $output 'postgres-stop-result.json'
$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1

if (-not $listener) {
  $result = [ordered]@{
    status = 'PASS'
    stopped = $false
    reason = 'No listener on the Day 66 PostgreSQL port.'
    capturedAt = (Get-Date).ToString('o')
  }
} else {
  $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if (-not $owner -or -not $owner.ExecutablePath.StartsWith($pgRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to stop port $Port because it is not owned by the Day 66 portable PostgreSQL runtime."
  }
  if (-not (Test-Path -LiteralPath $pgCtl) -or -not (Test-Path -LiteralPath (Join-Path $data 'PG_VERSION'))) {
    throw 'Day 66 PostgreSQL ownership was proven, but its control files are missing.'
  }
  & $pgCtl -D $data -m fast -w stop
  if ($LASTEXITCODE -ne 0) {
    throw "Day 66 pg_ctl stop failed with exit code $LASTEXITCODE."
  }
  $remaining = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
  $result = [ordered]@{
    status = if ($remaining) { 'FAIL' } else { 'PASS' }
    stopped = $true
    listenerProcessId = $listener.OwningProcess
    capturedAt = (Get-Date).ToString('o')
    remainingListener = $null -ne $remaining
  }
}

$result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $statePath -Encoding UTF8
$result | ConvertTo-Json -Depth 4
if ($result.status -ne 'PASS') {
  throw 'Day 66 portable PostgreSQL teardown failed.'
}

