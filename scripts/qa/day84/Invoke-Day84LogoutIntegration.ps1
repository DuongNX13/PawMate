[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$backend = Join-Path $root 'backend'
$mobile = Join-Path $root 'mobile'
$evidence = Join-Path $root 'output-evidence\ui-v033-v034-runtime\day-84\windows\logout-integration'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$pgData = Join-Path $root 'output-evidence\day66\postgres-data'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$redisRoot = Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$flutter = 'D:\mp\tools\flutter\bin\flutter.bat'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'

New-Item -ItemType Directory -Path $evidence -Force | Out-Null
foreach ($required in @($pgCtl, (Join-Path $pgData 'PG_VERSION'), $redisServer, $redisCli, $flutter)) {
  if (-not (Test-Path -LiteralPath $required)) { throw "Missing prerequisite: $required" }
}
if (Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue |
    Where-Object { $_.LocalPort -in 3000, 5432, 6379 }) {
  throw 'Ports 3000, 5432 and 6379 must be clean before the isolated integration run.'
}

$postgresStarted = $false
$redisProcess = $null
$backendProcess = $null
$startedAt = Get-Date
try {
  $env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
  & $pgCtl -D $pgData -l (Join-Path $evidence 'postgres.raw.log') -o '"-h" "127.0.0.1" "-p" "5432"' -w start
  if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL failed to start.' }
  $postgresStarted = $true

  $redisProcess = Start-Process -FilePath $redisServer -ArgumentList @(
    '--bind', '127.0.0.1', '--port', '6379', '--save', '""', '--appendonly', 'no'
  ) -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $evidence 'redis.stdout.log') `
    -RedirectStandardError (Join-Path $evidence 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $redisDeadline = (Get-Date).AddSeconds(20)
  do {
    if ($redisProcess.HasExited) { throw 'Redis exited before PING.' }
    $pong = (& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null).Trim()
    if ($pong -eq 'PONG') { break }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $redisDeadline)
  if ($pong -ne 'PONG') { throw 'Redis did not return PONG.' }

  $previousDatabaseUrl = $env:DATABASE_URL
  $previousRedisUrl = $env:REDIS_URL
  $previousSkipLocal = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
  try {
    $env:DATABASE_URL = $databaseUrl
    $env:REDIS_URL = 'redis://127.0.0.1:6379'
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
    $seedOutput = & node (Join-Path $backend 'scripts\seed-mobile-e2e-user.cjs') 2>&1
    if ($LASTEXITCODE -ne 0) { throw 'E2E user seed failed.' }
    [System.IO.File]::WriteAllLines((Join-Path $evidence 'seed.stdout.log'), @($seedOutput), [Text.UTF8Encoding]::new($false))

    $backendProcess = Start-Process -FilePath node -ArgumentList @(
      'node_modules/tsx/dist/cli.mjs', 'src/index.ts'
    ) -WorkingDirectory $backend -RedirectStandardOutput (Join-Path $evidence 'backend.stdout.log') `
      -RedirectStandardError (Join-Path $evidence 'backend.stderr.log') -WindowStyle Hidden -PassThru
  } finally {
    $env:DATABASE_URL = $previousDatabaseUrl
    $env:REDIS_URL = $previousRedisUrl
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = $previousSkipLocal
  }

  $healthDeadline = (Get-Date).AddSeconds(45)
  $healthStatus = 0
  do {
    if ($backendProcess.HasExited) { throw 'Backend exited before health check.' }
    try {
      $health = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:3000/health' -TimeoutSec 3
      $healthStatus = [int]$health.StatusCode
      if ($healthStatus -eq 200 -and $health.Content -match '"status"\s*:\s*"ok"') { break }
    } catch { Start-Sleep -Milliseconds 500 }
  } while ((Get-Date) -lt $healthDeadline)
  if ($healthStatus -ne 200) { throw 'Backend health check failed.' }

  $stdout = Join-Path $evidence 'flutter.stdout.log'
  $stderr = Join-Path $evidence 'flutter.stderr.log'
  $arguments = @(
    'test', '--no-pub',
    '--dart-define=RUN_LOCAL_AUTH_INTEGRATION=true',
    '--dart-define=PAWMATE_AUTH_INTEGRATION_BASE_URL=http://127.0.0.1:3000',
    'test/features/auth/auth_logout_api_integration_test.dart'
  )
  $test = Start-Process -FilePath $flutter -ArgumentList $arguments -WorkingDirectory $mobile `
    -RedirectStandardOutput $stdout -RedirectStandardError $stderr -NoNewWindow -Wait -PassThru
  $result = [ordered]@{
    schema_version = 1
    status = if ($test.ExitCode -eq 0) { 'PASS' } else { 'FAIL' }
    started_at = $startedAt.ToString('o')
    finished_at = (Get-Date).ToString('o')
    backend_health_status = $healthStatus
    redis_ping = $pong
    test_exit_code = $test.ExitCode
    stdout = $stdout
    stderr = $stderr
    stdout_sha256 = (Get-FileHash -LiteralPath $stdout -Algorithm SHA256).Hash.ToLowerInvariant()
    stderr_sha256 = (Get-FileHash -LiteralPath $stderr -Algorithm SHA256).Hash.ToLowerInvariant()
    contains_test_data_only = $true
    credentials_in_manifest = $false
  }
  [System.IO.File]::WriteAllText(
    (Join-Path $evidence 'day84-logout-integration.json'),
    "$($result | ConvertTo-Json -Depth 5)`n",
    [Text.UTF8Encoding]::new($false)
  )
  $result | ConvertTo-Json -Depth 5
  if ($test.ExitCode -ne 0) { exit $test.ExitCode }
} finally {
  if ($backendProcess -and -not $backendProcess.HasExited) {
    Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue
  }
  if ($redisProcess -and -not $redisProcess.HasExited) {
    Stop-Process -Id $redisProcess.Id -Force -ErrorAction SilentlyContinue
  }
  if ($postgresStarted) {
    & $pgCtl -D $pgData -m fast -w stop 2>$null | Out-Null
  }
}
