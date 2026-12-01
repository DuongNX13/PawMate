[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '../../..')).Path
$backend = Join-Path $root 'backend'
$mobile = Join-Path $root 'mobile'
$evidence = Join-Path $root 'output-evidence/ui-v033-v034-runtime/day-99/conditional-integrations'
$pgRoot = Join-Path $root 'output-evidence/day66/portable-postgres/pgsql'
$pgData = Join-Path $root 'output-evidence/day66/postgres-data'
$pgCtl = Join-Path $pgRoot 'bin/pg_ctl.exe'
$redisRoot = Join-Path $root 'output-evidence/day67/portable-redis/redis-3.0.504'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$npm = 'C:\Users\duongnx\AppData\Local\Programs\OpenClawCLI\npm.cmd'
$flutter = 'D:\flutter\bin\flutter.bat'
$databaseUrl = 'postgresql://pawmate@127.0.0.1:5432/pawmate?schema=public'

New-Item -ItemType Directory -Force -Path $evidence | Out-Null
foreach ($required in @($pgCtl,(Join-Path $pgData 'PG_VERSION'),$redisServer,$redisCli,$npm,$flutter)) {
  if (-not (Test-Path -LiteralPath $required)) { throw "Missing prerequisite: $required" }
}
if (Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object LocalPort -in 3000,5432,6379) {
  throw 'Ports 3000, 5432 and 6379 must be clean before Day 99 conditional integrations.'
}

$postgresStarted = $false
$redisProcess = $null
$backendProcess = $null
$started = Get-Date
$backendExit = 1
$flutterExit = 1
try {
  $env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"
  & $pgCtl -D $pgData -l (Join-Path $evidence 'postgres.raw.log') -o '"-h" "127.0.0.1" "-p" "5432"' -w start
  if ($LASTEXITCODE -ne 0) { throw "PostgreSQL start failed: $LASTEXITCODE" }
  $postgresStarted = $true

  $old = @{
    DATABASE_URL = $env:DATABASE_URL
    PAWMATE_RESCUE_DB_INTEGRATION = $env:PAWMATE_RESCUE_DB_INTEGRATION
    PAWMATE_RESCUE_TEST_DATABASE_URL = $env:PAWMATE_RESCUE_TEST_DATABASE_URL
    PAWMATE_DAY70_DB_INTEGRATION = $env:PAWMATE_DAY70_DB_INTEGRATION
    PAWMATE_DAY70_TEST_DATABASE_URL = $env:PAWMATE_DAY70_TEST_DATABASE_URL
  }
  try {
    $env:DATABASE_URL = $databaseUrl
    $env:PAWMATE_RESCUE_DB_INTEGRATION = '1'
    $env:PAWMATE_RESCUE_TEST_DATABASE_URL = $databaseUrl
    $env:PAWMATE_DAY70_DB_INTEGRATION = '1'
    $env:PAWMATE_DAY70_TEST_DATABASE_URL = $databaseUrl
    $backendTest = Start-Process $npm -ArgumentList @(
      'test','--','--runTestsByPath',
      'tests/rescue.persistence.integration.test.ts',
      'tests/rescue.day36.persistence.integration.test.ts',
      'tests/rescue.read.persistence.integration.test.ts',
      'tests/day70.prisma-transaction.integration.test.ts'
    ) -WorkingDirectory $backend -RedirectStandardOutput (Join-Path $evidence 'backend-db.stdout.log') `
      -RedirectStandardError (Join-Path $evidence 'backend-db.stderr.log') -NoNewWindow -Wait -PassThru
    $backendExit = $backendTest.ExitCode
  } finally {
    $env:DATABASE_URL = $old.DATABASE_URL
    $env:PAWMATE_RESCUE_DB_INTEGRATION = $old.PAWMATE_RESCUE_DB_INTEGRATION
    $env:PAWMATE_RESCUE_TEST_DATABASE_URL = $old.PAWMATE_RESCUE_TEST_DATABASE_URL
    $env:PAWMATE_DAY70_DB_INTEGRATION = $old.PAWMATE_DAY70_DB_INTEGRATION
    $env:PAWMATE_DAY70_TEST_DATABASE_URL = $old.PAWMATE_DAY70_TEST_DATABASE_URL
  }
  if ($backendExit -ne 0) { throw "Backend conditional integrations failed: $backendExit" }

  $redisProcess = Start-Process $redisServer -ArgumentList @(
    '--bind','127.0.0.1','--port','6379','--save','""','--appendonly','no'
  ) -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $evidence 'redis.stdout.log') `
    -RedirectStandardError (Join-Path $evidence 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $redisDeadline = (Get-Date).AddSeconds(20)
  $pong = ''
  do {
    if ($redisProcess.HasExited) { throw 'Redis exited before PING.' }
    $pong = ((& $redisCli -h 127.0.0.1 -p 6379 ping 2>$null) -join '').Trim()
    if ($pong -eq 'PONG') { break }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $redisDeadline)
  if ($pong -ne 'PONG') { throw 'Redis did not return PONG.' }

  $oldDatabase = $env:DATABASE_URL
  $oldRedis = $env:REDIS_URL
  $oldSkipLocal = $env:PAWMATE_E2E_SKIP_ENV_LOCAL
  try {
    $env:DATABASE_URL = $databaseUrl
    $env:REDIS_URL = 'redis://127.0.0.1:6379'
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = 'true'
    & node (Join-Path $backend 'scripts/seed-mobile-e2e-user.cjs') `
      1> (Join-Path $evidence 'seed.stdout.log') 2> (Join-Path $evidence 'seed.stderr.log')
    if ($LASTEXITCODE -ne 0) { throw 'Mobile E2E seed failed.' }
    $backendProcess = Start-Process node -ArgumentList @('node_modules/tsx/dist/cli.mjs','src/index.ts') `
      -WorkingDirectory $backend -RedirectStandardOutput (Join-Path $evidence 'backend.stdout.log') `
      -RedirectStandardError (Join-Path $evidence 'backend.stderr.log') -WindowStyle Hidden -PassThru
  } finally {
    $env:DATABASE_URL = $oldDatabase
    $env:REDIS_URL = $oldRedis
    $env:PAWMATE_E2E_SKIP_ENV_LOCAL = $oldSkipLocal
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

  $flutterTest = Start-Process $flutter -ArgumentList @(
    'test','--no-pub',
    '--dart-define=RUN_LOCAL_AUTH_INTEGRATION=true',
    '--dart-define=PAWMATE_AUTH_INTEGRATION_BASE_URL=http://127.0.0.1:3000',
    'test/features/auth/auth_logout_api_integration_test.dart'
  ) -WorkingDirectory $mobile -RedirectStandardOutput (Join-Path $evidence 'flutter-logout.stdout.log') `
    -RedirectStandardError (Join-Path $evidence 'flutter-logout.stderr.log') -NoNewWindow -Wait -PassThru
  $flutterExit = $flutterTest.ExitCode
  if ($flutterExit -ne 0) { throw "Flutter logout integration failed: $flutterExit" }

  $result = [ordered]@{
    schema_version = 1
    gate_id = 'D99-CONDITIONAL-INTEGRATIONS-20260903'
    generated_at = (Get-Date).ToString('o')
    status = if ($backendExit -eq 0 -and $flutterExit -eq 0) { 'PASS' } else { 'FAIL' }
    backend_database_tests = [ordered]@{exit_code=$backendExit;expected_tests=10;stdout='backend-db.stdout.log';stderr='backend-db.stderr.log'}
    flutter_logout = [ordered]@{exit_code=$flutterExit;expected_tests=1;stdout='flutter-logout.stdout.log';stderr='flutter-logout.stderr.log'}
    backend_health_status = $healthStatus
    redis_ping = $pong
    contains_test_data_only = $true
    credentials_in_manifest = $false
  }
  [IO.File]::WriteAllText((Join-Path $evidence 'day99-conditional-integrations.json'), "$($result|ConvertTo-Json -Depth 6)`n", [Text.UTF8Encoding]::new($false))
  $result | ConvertTo-Json -Depth 6
} finally {
  if ($backendProcess -and -not $backendProcess.HasExited) { Stop-Process -Id $backendProcess.Id -Force -ErrorAction SilentlyContinue }
  if ($redisProcess -and -not $redisProcess.HasExited) { Stop-Process -Id $redisProcess.Id -Force -ErrorAction SilentlyContinue }
  if ($postgresStarted) { & $pgCtl -D $pgData -m fast -w stop 2>$null | Out-Null }
}
