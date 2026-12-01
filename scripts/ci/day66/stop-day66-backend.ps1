param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$runtimePath = Join-Path $Root 'output-evidence\day66\backend-runtime.json'
if (-not (Test-Path -LiteralPath $runtimePath)) {
  throw "Backend runtime manifest is missing: $runtimePath"
}
$runtime = Get-Content -Raw -Encoding UTF8 $runtimePath | ConvertFrom-Json
$rootPid = [int]$runtime.rootProcessId
$listenerPid = [int]$runtime.listenerProcessId
$candidates = @($rootPid, $listenerPid) | Select-Object -Unique
foreach ($candidatePid in $candidates) {
  $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$candidatePid"
  if ($proc -and $proc.CommandLine -match 'PawMate.*backend|backend.*PawMate|src[/\\]index\.ts|tsx[/\\]dist[/\\]cli\.mjs') {
    Stop-Process -Id $candidatePid -Force -ErrorAction SilentlyContinue
  }
}
Start-Sleep -Milliseconds 500
$remaining = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
$result = [ordered]@{
  status = if ($remaining) { 'FAIL' } else { 'PASS' }
  stoppedAt = (Get-Date).ToString('o')
  rootProcessId = $rootPid
  listenerProcessId = $listenerPid
  remainingListeners = @($remaining | ForEach-Object OwningProcess)
}
$result | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $Root 'output-evidence\day66\backend-stop-result.json') -Encoding UTF8
$result | ConvertTo-Json -Depth 4
if ($remaining) {
  throw "Port 3000 remains listening after bounded backend stop."
}
