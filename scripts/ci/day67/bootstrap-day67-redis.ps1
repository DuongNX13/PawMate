param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [switch]$Start
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day67'
$redisRoot = Join-Path $output 'portable-redis'
$archive = Join-Path $redisRoot 'Redis-x64-3.0.504.zip'
$extract = Join-Path $redisRoot 'redis-3.0.504'
$server = Join-Path $extract 'redis-server.exe'
$cli = Join-Path $extract 'redis-cli.exe'
$url = 'https://github.com/microsoftarchive/redis/releases/download/win-3.0.504/Redis-x64-3.0.504.zip'
$expectedBytes = 5875707
$expectedMd5 = '1085590cca0694f666364a8cfb6aab41'
$curl = 'C:\Windows\System32\curl.exe'

New-Item -ItemType Directory -Force -Path $redisRoot | Out-Null
if (-not (Test-Path -LiteralPath $archive)) {
  & $curl -L --fail --silent --show-error --output $archive $url
  if ($LASTEXITCODE -ne 0) {
    throw "Day 67 Redis download failed with exit $LASTEXITCODE."
  }
}
$archiveInfo = Get-Item -LiteralPath $archive
$archiveMd5 = (Get-FileHash -Algorithm MD5 -LiteralPath $archive).Hash.ToLowerInvariant()
$archiveSha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $archive).Hash.ToLowerInvariant()
if ($archiveInfo.Length -ne $expectedBytes -or $archiveMd5 -ne $expectedMd5) {
  throw "Day 67 Redis archive mismatch: bytes=$($archiveInfo.Length), md5=$archiveMd5"
}

if (-not (Test-Path -LiteralPath $server)) {
  if (Test-Path -LiteralPath $extract) {
    throw "Day 67 Redis extraction directory exists but redis-server.exe is missing: $extract"
  }
  Expand-Archive -LiteralPath $archive -DestinationPath $extract
}
foreach ($required in @($server,$cli)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 67 Redis runtime is incomplete: $required"
  }
}

$runtime = [ordered]@{
  schemaVersion = 1
  day = 67
  status = 'READY'
  testOnly = $true
  source = $url
  archive = [ordered]@{
    path = 'output-evidence/day67/portable-redis/Redis-x64-3.0.504.zip'
    bytes = $archiveInfo.Length
    md5 = $archiveMd5
    expectedMd5 = $expectedMd5
    sha256 = $archiveSha256
  }
  server = 'output-evidence/day67/portable-redis/redis-3.0.504/redis-server.exe'
  bind = '127.0.0.1'
  port = 6379
  windowsService = $false
  persistence = $false
}

if ($Start) {
  if (Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction SilentlyContinue) {
    throw 'Port 6379 is already occupied; refusing to reuse an unowned Redis runtime.'
  }
  $stdout = Join-Path $output 'redis.stdout.raw.txt'
  $stderr = Join-Path $output 'redis.stderr.raw.txt'
  Remove-Item -LiteralPath $stdout,$stderr -Force -ErrorAction SilentlyContinue
  $process = Start-Process `
    -FilePath $server `
    -ArgumentList @(
      '--bind','127.0.0.1',
      '--port','6379',
      '--save','""',
      '--appendonly','no'
    ) `
    -WorkingDirectory $extract `
    -RedirectStandardOutput $stdout `
    -RedirectStandardError $stderr `
    -WindowStyle Hidden `
    -PassThru
  $pong = ''
  $deadline = (Get-Date).AddSeconds(20)
  while ((Get-Date) -lt $deadline) {
    if ($process.HasExited) {
      $err = if (Test-Path -LiteralPath $stderr) {
        Get-Content -LiteralPath $stderr -Raw -Encoding UTF8
      } else { '' }
      throw "Day 67 Redis exited before PING: $err"
    }
    try {
      $pong = (& $cli -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
      if ($pong -eq 'PONG') { break }
    } catch {
      Start-Sleep -Milliseconds 250
    }
  }
  if ($pong -ne 'PONG') {
    throw 'Day 67 Redis did not return PONG within 20 seconds.'
  }
  $listener = Get-NetTCPConnection -LocalPort 6379 -State Listen -ErrorAction Stop |
    Select-Object -First 1
  $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if (-not $owner -or -not $owner.ExecutablePath.StartsWith(
    $extract,
    [System.StringComparison]::OrdinalIgnoreCase
  )) {
    throw 'Day 67 Redis listener ownership mismatch.'
  }
  $runtime.status = 'PASS'
  $runtime.startedAt = (Get-Date).ToString('o')
  $runtime.processId = $process.Id
  $runtime.listenerProcessId = $listener.OwningProcess
  $runtime.ping = $pong
}

$runtime | ConvertTo-Json -Depth 6 | Set-Content `
  -LiteralPath (Join-Path $output 'redis-runtime.json') -Encoding UTF8
$runtime | ConvertTo-Json -Depth 6
