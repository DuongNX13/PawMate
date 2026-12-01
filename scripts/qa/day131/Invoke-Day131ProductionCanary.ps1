[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)] [string] $RunId,
  [int] $PostgresPort = 55433,
  [int] $RedisPort = 56380,
  [int] $ApiPort = 31431
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$runRoot = Join-Path $root "output-evidence\security\day-131\$RunId"
$runtimeRoot = Join-Path $runRoot 'production-canary'
$pgData = Join-Path $runtimeRoot 'postgres-data'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$redisRoot = Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$initDb = Join-Path $pgRoot 'bin\initdb.exe'
$createdb = Join-Path $pgRoot 'bin\createdb.exe'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$apiEntry = Join-Path $root 'backend\dist\index.js'
$node = (Get-Command node -ErrorAction Stop).Source
$databaseUrl = "postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$startedAt = (Get-Date).ToString('o')
$apiProcess = $null
$redisProcess = $null
$pgStarted = $false
$firstFailure = $null
$checks = [ordered]@{}
$cleanup = [ordered]@{ apiStopped = $false; redisStopped = $false; postgresStopped = $false; portsReleased = $false; dataRemoved = $false }

function Write-JsonUtf8 {
  param([string] $Path, $Value)
  [IO.File]::WriteAllText($Path, "$($Value | ConvertTo-Json -Depth 12)`n", [Text.UTF8Encoding]::new($false))
}

function Get-Listener {
  param([int] $Port)
  Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue | Select-Object -First 1
}

function Wait-Until {
  param([scriptblock] $Condition, [int] $Seconds = 20)
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (& $Condition) { return $true }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)
  return $false
}

function Get-HttpStatus {
  param([string] $Path)
  try {
    $response = Invoke-WebRequest -UseBasicParsing -SkipHttpErrorCheck -Uri "http://127.0.0.1:$ApiPort$Path" -TimeoutSec 3
    return [ordered]@{ status = [int]$response.StatusCode; body = [string]$response.Content }
  } catch {
    return [ordered]@{ status = 0; body = '' }
  }
}

function Assert-ProcessOwner {
  param([int] $ProcessId, [string] $Executable, [string] $RequiredArgument = '')
  $process = Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction SilentlyContinue
  if (-not $process) { throw "Owned process $ProcessId is missing." }
  if ([IO.Path]::GetFullPath($process.ExecutablePath) -ne [IO.Path]::GetFullPath($Executable)) {
    throw "Refusing to control process $ProcessId with a different executable."
  }
  $actualCommand = $process.CommandLine.Replace('\', '/')
  $expectedArgument = $RequiredArgument.Replace('\', '/')
  if ($RequiredArgument -and -not $actualCommand.Contains($expectedArgument, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to control process $ProcessId with a different command line."
  }
  return $process
}

function Invoke-PgCtl {
  param([ValidateSet('start', 'stop')] [string] $Action)
  $arguments = @('-D', ('"' + $pgData + '"'))
  if ($Action -eq 'start') {
    $arguments += @('-l', ('"' + (Join-Path $runtimeRoot 'postgres.raw.log') + '"'), '-o', ('"' + "-h 127.0.0.1 -p $PostgresPort" + '"'), '-w', 'start')
  } else {
    $arguments += @('-m', 'fast', '-w', 'stop')
  }
  $process = Start-Process -FilePath $pgCtl -ArgumentList $arguments -WorkingDirectory $pgRoot -RedirectStandardOutput (Join-Path $runtimeRoot "pgctl-$Action.stdout.log") -RedirectStandardError (Join-Path $runtimeRoot "pgctl-$Action.stderr.log") -WindowStyle Hidden -PassThru
  if (-not $process.WaitForExit(30000)) {
    [void](Assert-ProcessOwner -ProcessId $process.Id -Executable $pgCtl -RequiredArgument $pgData)
    Stop-Process -Id $process.Id -Force
    throw "pg_ctl $Action exceeded the 30-second deadline."
  }
  if ($process.ExitCode -ne 0) { throw "pg_ctl $Action failed with exit $($process.ExitCode)." }
}

function Start-RedisOwned {
  $script:redisProcess = Start-Process -FilePath $redisServer -ArgumentList @('--bind', '127.0.0.1', '--port', "$RedisPort", '--save', '""', '--appendonly', 'no') -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $runtimeRoot 'redis.stdout.log') -RedirectStandardError (Join-Path $runtimeRoot 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $ready = Wait-Until -Seconds 20 -Condition {
    if ($script:redisProcess.HasExited) { return $false }
    $ping = ((& $redisCli -h 127.0.0.1 -p $RedisPort ping 2>$null) -join '').Trim()
    return $ping -eq 'PONG'
  }
  if (-not $ready) { throw 'Run-owned Redis did not return PONG.' }
  [void](Assert-ProcessOwner -ProcessId $script:redisProcess.Id -Executable $redisServer)
}

function Stop-RedisOwned {
  if ($script:redisProcess -and -not $script:redisProcess.HasExited) {
    [void](Assert-ProcessOwner -ProcessId $script:redisProcess.Id -Executable $redisServer)
    Stop-Process -Id $script:redisProcess.Id -Force
  }
  if (-not (Wait-Until -Seconds 15 -Condition { -not (Get-Listener -Port $RedisPort) })) {
    throw 'Redis port did not release.'
  }
}

function Set-EnvironmentForChild {
  param([hashtable] $Values, [scriptblock] $Action)
  $previous = @{}
  foreach ($key in $Values.Keys) {
    $previous[$key] = [Environment]::GetEnvironmentVariable($key, 'Process')
    [Environment]::SetEnvironmentVariable($key, $Values[$key], 'Process')
  }
  try { & $Action } finally {
    foreach ($key in $Values.Keys) {
      [Environment]::SetEnvironmentVariable($key, $previous[$key], 'Process')
    }
  }
}

$required = @($pgCtl, $initDb, $createdb, $redisServer, $redisCli, $apiEntry, $node)
foreach ($path in $required) {
  if (-not (Test-Path -LiteralPath $path)) { throw "Missing Day 131 canary prerequisite: $path" }
}
$resolvedRun = [IO.Path]::GetFullPath($runRoot)
$resolvedRuntime = [IO.Path]::GetFullPath($runtimeRoot)
if (-not $resolvedRuntime.StartsWith("$resolvedRun\", [StringComparison]::OrdinalIgnoreCase)) {
  throw 'Runtime directory escapes the run-owned evidence root.'
}
if (Test-Path -LiteralPath $runtimeRoot) { throw 'Canary runtime already exists; use a fresh run ID.' }
foreach ($port in @($PostgresPort, $RedisPort, $ApiPort)) {
  if (Get-Listener -Port $port) { throw "Canary port $port is already occupied." }
}

[IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$accessSecret = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$refreshSecret = [Convert]::ToHexString([Security.Cryptography.RandomNumberGenerator]::GetBytes(48))
$environment = @{
  NODE_ENV = 'production'; HOST = '127.0.0.1'; PORT = "$ApiPort"; LOG_LEVEL = 'warn'
  DATABASE_URL = $databaseUrl; REDIS_URL = "redis://127.0.0.1:$RedisPort"
  AUTH_ACCESS_TOKEN_SECRET = $accessSecret; AUTH_REFRESH_TOKEN_SECRET = $refreshSecret
  AUTH_ACCESS_TOKEN_TTL_MINUTES = '15'; AUTH_REFRESH_TOKEN_TTL_DAYS = '30'
  AUTH_TOKEN_ALGORITHM = 'HS256'; AUTH_TOKEN_ISSUER = 'pawmate-api'; AUTH_TOKEN_AUDIENCE = 'pawmate-mobile'
  AUTH_TOKEN_CLOCK_TOLERANCE_SECONDS = '30'; AUTH_ACCESS_TOKEN_KEY_ID = 'd131-access'; AUTH_REFRESH_TOKEN_KEY_ID = 'd131-refresh'
  AUTH_SOCIAL_LOGIN_ENABLED = 'false'; AUTH_EMAIL_RATE_LIMIT_AUTO_VERIFY_FALLBACK = 'false'
  SUPABASE_URL = 'https://fixture.supabase.co'; SUPABASE_PUBLISHABLE_KEY = 'fixture-publishable-key'; SUPABASE_SECRET_KEY = 'fixture-secret-key'
  TRUSTED_PROXY_CIDRS = ''
}

try {
  $invalidCases = @(
    @{ name = 'weak-secret'; key = 'AUTH_ACCESS_TOKEN_SECRET'; value = 'short'; code = 'CONFIG_ACCESS_SECRET_WEAK' }
    @{ name = 'no-database'; key = 'DATABASE_URL'; value = $null; code = 'CONFIG_DATABASE_URL_REQUIRED' }
    @{ name = 'no-redis'; key = 'REDIS_URL'; value = $null; code = 'CONFIG_REDIS_URL_REQUIRED' }
  )
  foreach ($invalidCase in $invalidCases) {
    $invalid = $environment.Clone()
    $invalid[$invalidCase.key] = $invalidCase.value
    $stdout = Join-Path $runtimeRoot "invalid-$($invalidCase.name).stdout.log"
    $stderr = Join-Path $runtimeRoot "invalid-$($invalidCase.name).stderr.log"
    Set-EnvironmentForChild -Values $invalid -Action {
      $process = Start-Process -FilePath $node -ArgumentList 'dist/index.js' -WorkingDirectory (Join-Path $root 'backend') -RedirectStandardOutput $stdout -RedirectStandardError $stderr -WindowStyle Hidden -PassThru
      if (-not $process.WaitForExit(15000)) {
        [void](Assert-ProcessOwner -ProcessId $process.Id -Executable $node -RequiredArgument 'dist/index.js')
        Stop-Process -Id $process.Id -Force
        throw "Invalid $($invalidCase.name) configuration did not exit within 15 seconds."
      }
      $invalidError = Get-Content -Raw -Encoding UTF8 $stderr
      if ($process.ExitCode -eq 0 -or -not $invalidError.Contains($invalidCase.code) -or (Get-Listener -Port $ApiPort)) {
        throw "Invalid $($invalidCase.name) configuration was not rejected before binding the port."
      }
      $script:checks["invalid-$($invalidCase.name)"] = 'PASS'
    }
  }

  [IO.Directory]::CreateDirectory($pgData) | Out-Null
  & $initDb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C 1> (Join-Path $runtimeRoot 'initdb.stdout.log') 2> (Join-Path $runtimeRoot 'initdb.stderr.log')
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))) {
    throw "initdb failed with exit $LASTEXITCODE."
  }
  Invoke-PgCtl -Action start
  $pgStarted = $true
  $pgListener = Get-Listener -Port $PostgresPort
  if (-not $pgListener) { throw 'Run-owned PostgreSQL listener missing.' }
  [void](Assert-ProcessOwner -ProcessId $pgListener.OwningProcess -Executable (Join-Path $pgRoot 'bin\postgres.exe') -RequiredArgument $pgData)
  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1> (Join-Path $runtimeRoot 'createdb.stdout.log') 2> (Join-Path $runtimeRoot 'createdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "createdb failed with exit $LASTEXITCODE." }

  Start-RedisOwned
  Set-EnvironmentForChild -Values $environment -Action {
    $script:apiProcess = Start-Process -FilePath $node -ArgumentList 'dist/index.js' -WorkingDirectory (Join-Path $root 'backend') -RedirectStandardOutput (Join-Path $runtimeRoot 'api.stdout.log') -RedirectStandardError (Join-Path $runtimeRoot 'api.stderr.log') -WindowStyle Hidden -PassThru
  }
  $ready = Wait-Until -Seconds 30 -Condition {
    if ($script:apiProcess.HasExited) { return $false }
    return (Get-HttpStatus -Path '/ready').status -eq 200
  }
  if (-not $ready) { throw 'Valid production-mode API did not become ready.' }
  $apiListener = Get-Listener -Port $ApiPort
  if (-not $apiListener) { throw 'API listener missing.' }
  [void](Assert-ProcessOwner -ProcessId $apiListener.OwningProcess -Executable $node -RequiredArgument 'dist/index.js')
  $checks.validBoot = 'PASS'

  Stop-RedisOwned
  if (-not (Wait-Until -Seconds 15 -Condition { (Get-HttpStatus -Path '/ready').status -eq 503 })) {
    throw 'Redis outage did not produce readiness 503.'
  }
  if ((Get-HttpStatus -Path '/health').status -ne 200) { throw 'Liveness failed during Redis outage.' }
  $checks.redisOutage = 'PASS'
  Start-RedisOwned
  if (-not (Wait-Until -Seconds 20 -Condition { (Get-HttpStatus -Path '/ready').status -eq 200 })) {
    throw 'Readiness did not recover after Redis restart.'
  }
  $checks.redisRecovery = 'PASS'

  $pgListener = Get-Listener -Port $PostgresPort
  [void](Assert-ProcessOwner -ProcessId $pgListener.OwningProcess -Executable (Join-Path $pgRoot 'bin\postgres.exe') -RequiredArgument $pgData)
  Invoke-PgCtl -Action stop
  $pgStarted = $false
  if (-not (Wait-Until -Seconds 15 -Condition { (Get-HttpStatus -Path '/ready').status -eq 503 })) {
    throw 'PostgreSQL outage did not produce readiness 503.'
  }
  if ((Get-HttpStatus -Path '/health').status -ne 200) { throw 'Liveness failed during PostgreSQL outage.' }
  $checks.postgresOutage = 'PASS'
  Invoke-PgCtl -Action start
  $pgStarted = $true
  if (-not (Wait-Until -Seconds 20 -Condition { (Get-HttpStatus -Path '/ready').status -eq 200 })) {
    throw 'Readiness did not recover after PostgreSQL restart.'
  }
  $checks.postgresRecovery = 'PASS'

  $logNames = @('api.stdout.log','api.stderr.log') + @(Get-ChildItem -LiteralPath $runtimeRoot -Filter 'invalid-*.log' -Name)
  foreach ($name in $logNames) {
    $contents = Get-Content -Raw -Encoding UTF8 (Join-Path $runtimeRoot $name)
    if ($contents.Contains($accessSecret) -or $contents.Contains($refreshSecret) -or $contents.Contains('fixture-secret-key')) {
      throw "Secret canary appeared in $name."
    }
  }
  $checks.secretScan = 'PASS'
} catch {
  $firstFailure = [ordered]@{ at = (Get-Date).ToString('o'); message = $_.Exception.Message; type = $_.Exception.GetType().FullName; stack = $_.ScriptStackTrace }
  Write-JsonUtf8 -Path (Join-Path $runRoot 'production-canary-first-failure.json') -Value ([ordered]@{ runId = $RunId; verdict = 'FAIL'; failure = $firstFailure })
} finally {
  try {
    $listener = Get-Listener -Port $ApiPort
    if ($listener) {
      [void](Assert-ProcessOwner -ProcessId $listener.OwningProcess -Executable $node -RequiredArgument 'dist/index.js')
      Stop-Process -Id $listener.OwningProcess -Force
    }
    $cleanup.apiStopped = Wait-Until -Seconds 15 -Condition { -not (Get-Listener -Port $ApiPort) }
  } catch { $cleanup.apiStopped = $false }
  try {
    Stop-RedisOwned
    $cleanup.redisStopped = $true
  } catch { $cleanup.redisStopped = $false }
  try {
    $listener = Get-Listener -Port $PostgresPort
    if ($listener) {
      [void](Assert-ProcessOwner -ProcessId $listener.OwningProcess -Executable (Join-Path $pgRoot 'bin\postgres.exe') -RequiredArgument $pgData)
      Invoke-PgCtl -Action stop
    }
    $cleanup.postgresStopped = Wait-Until -Seconds 15 -Condition { -not (Get-Listener -Port $PostgresPort) }
  } catch { $cleanup.postgresStopped = $false }
  $cleanup.portsReleased = @($PostgresPort, $RedisPort, $ApiPort).Where({ Get-Listener -Port $_ }).Count -eq 0
  try {
    if ($cleanup.apiStopped -and $cleanup.redisStopped -and $cleanup.postgresStopped -and (Test-Path -LiteralPath $pgData)) {
      $resolvedPgData = [IO.Path]::GetFullPath($pgData)
      if (-not $resolvedPgData.StartsWith("$resolvedRuntime\", [StringComparison]::OrdinalIgnoreCase)) {
        throw 'Refusing to delete a data directory outside the run-owned runtime.'
      }
      Remove-Item -LiteralPath $pgData -Recurse -Force
    }
    $cleanup.dataRemoved = -not (Test-Path -LiteralPath $pgData)
  } catch { $cleanup.dataRemoved = $false }
  $cleanupVerdict = if ($cleanup.Values -notcontains $false) { 'PASS' } else { 'FAIL' }
  Write-JsonUtf8 -Path (Join-Path $runRoot 'production-canary-cleanup.json') -Value ([ordered]@{ runId = $RunId; completedAt = (Get-Date).ToString('o'); verdict = $cleanupVerdict; checks = $cleanup })
  $accessSecret = $null
  $refreshSecret = $null
}

$verdict = if (-not $firstFailure -and $cleanup.Values -notcontains $false -and $checks.Count -eq 9 -and $checks.Values -notcontains 'FAIL') { 'PASS' } else { 'FAIL' }
$result = [ordered]@{
  runId = $RunId; startedAt = $startedAt; completedAt = (Get-Date).ToString('o')
  verdict = $verdict; environment = 'local_disposable_production_mode'; productionTargetUsed = $false
  realUserDataPresent = $false; ports = [ordered]@{ api = $ApiPort; postgres = $PostgresPort; redis = $RedisPort }
  checks = $checks; cleanup = $cleanup
}
Write-JsonUtf8 -Path (Join-Path $runRoot 'production-canary.json') -Value $result
if ($verdict -ne 'PASS') {
  [Console]::Error.WriteLine('Day 131 production-mode canary did not pass; inspect first-failure and cleanup artifacts.')
  exit 1
}
$result | ConvertTo-Json -Depth 8
