[CmdletBinding()]
param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day70'
$redisRoot = Join-Path $Root 'output-evidence\day67\portable-redis\redis-3.0.504'
$server = Join-Path $redisRoot 'redis-server.exe'
$client = Join-Path $redisRoot 'redis-cli.exe'
$stdout = Join-Path $output 'day70-redis.stdout.raw.txt'
$stderr = Join-Path $output 'day70-redis.stderr.raw.txt'

foreach ($required in @($server, $client)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 70 Redis prerequisite is missing: $required"
  }
}
if (Get-NetTCPConnection -State Listen -LocalPort 6379 -ErrorAction SilentlyContinue) {
  throw 'Day 70 Redis requires a clean local port 6379.'
}

Remove-Item -LiteralPath $stdout, $stderr -Force -ErrorAction SilentlyContinue
$process = Start-Process `
  -FilePath $server `
  -ArgumentList @(
    '--bind', '127.0.0.1',
    '--port', '6379',
    '--save', '""',
    '--appendonly', 'no'
  ) `
  -WorkingDirectory $redisRoot `
  -RedirectStandardOutput $stdout `
  -RedirectStandardError $stderr `
  -WindowStyle Hidden `
  -PassThru

$pong = ''
$deadline = (Get-Date).AddSeconds(20)
do {
  if ($process.HasExited) {
    throw 'Day 70 Redis exited before it became ready.'
  }
  Start-Sleep -Milliseconds 250
  $pong = (& $client -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
} while ($pong -ne 'PONG' -and (Get-Date) -lt $deadline)

if ($pong -ne 'PONG') {
  throw 'Day 70 Redis did not return PONG within 20 seconds.'
}
$listener = Get-NetTCPConnection -State Listen -LocalPort 6379 |
  Select-Object -First 1
$owner = Get-CimInstance Win32_Process -Filter "ProcessId = $($listener.OwningProcess)"
if (
  -not $owner -or
  -not $owner.ExecutablePath.StartsWith(
    $redisRoot,
    [System.StringComparison]::OrdinalIgnoreCase
  )
) {
  throw 'Day 70 Redis listener ownership mismatch.'
}

[ordered]@{
  schemaVersion = 1
  day = 70
  pid = $listener.OwningProcess
  listener = '127.0.0.1:6379'
  ping = $pong
  executable = 'output-evidence/day67/portable-redis/redis-3.0.504/redis-server.exe'
  stdout = 'output-evidence/day70/day70-redis.stdout.raw.txt'
  stderr = 'output-evidence/day70/day70-redis.stderr.raw.txt'
} | ConvertTo-Json
