[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string] $RunId,
  [int] $PostgresPort = 55432,
  [int] $RedisPort = 56379,
  [int] $ApiPort = 31300
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out = Join-Path $root "output-evidence\security\day-130\$RunId"
$runtimeRoot = Join-Path $out 'disposable-environment-canary'
$pgData = Join-Path $runtimeRoot 'postgres-data'
$storageRoot = Join-Path $runtimeRoot 'storage-sandbox'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$redisRoot = Join-Path $root 'output-evidence\day67\portable-redis\redis-3.0.504'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$initDb = Join-Path $pgRoot 'bin\initdb.exe'
$createdb = Join-Path $pgRoot 'bin\createdb.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$postgres = Join-Path $pgRoot 'bin\postgres.exe'
$redisServer = Join-Path $redisRoot 'redis-server.exe'
$redisCli = Join-Path $redisRoot 'redis-cli.exe'
$node = (Get-Command node -ErrorAction Stop).Source
$prismaCli = Join-Path $root 'backend\node_modules\prisma\build\index.js'
$tsxCli = Join-Path $root 'backend\node_modules\tsx\dist\cli.mjs'
$schema = Join-Path $root 'backend\prisma\schema.prisma'
$postgisPatch = Join-Path $root 'backend\prisma\sql\day1_postgis_patch.sql'
$databaseUrl = "postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$startedAt = (Get-Date).ToString('o')

function Write-JsonUtf8 {
  param([string] $Path, $Value)
  [IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 12)`n",
    [Text.UTF8Encoding]::new($false)
  )
}

function Write-Checkpoint {
  param([string] $Name, $Detail = $null)
  $record = [ordered]@{ at = (Get-Date).ToString('o'); name = $Name; detail = $Detail }
  [IO.File]::AppendAllText(
    (Join-Path $runtimeRoot 'checkpoints.jsonl'),
    "$($record | ConvertTo-Json -Compress -Depth 5)`n",
    [Text.UTF8Encoding]::new($false)
  )
}

function Invoke-OwnedProcess {
  param(
    [string] $FilePath,
    [string] $ArgumentLine,
    [string] $Stdout,
    [string] $Stderr,
    [int] $TimeoutSeconds,
    [string] $Name
  )
  $process = Start-Process -FilePath $FilePath -ArgumentList $ArgumentLine -WorkingDirectory $runtimeRoot -RedirectStandardOutput $Stdout -RedirectStandardError $Stderr -NoNewWindow -PassThru
  if (-not $process.WaitForExit($TimeoutSeconds * 1000)) {
    $live = Get-CimInstance Win32_Process -Filter "ProcessId=$($process.Id)" -ErrorAction SilentlyContinue
    if ($live -and $live.ExecutablePath -eq $FilePath) { Stop-Process -Id $process.Id -Force }
    throw "$Name exceeded the $TimeoutSeconds second harness watchdog."
  }
  return $process.ExitCode
}

function Get-Listener {
  param([int] $Port)
  Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
    Select-Object -First 1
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

function Invoke-PsqlScalar {
  param([string] $Sql, [string] $Database = 'pawmate')
  $value = (& $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d $Database -Atc $Sql 2>> (Join-Path $runtimeRoot 'psql.stderr.log'))
  if ($LASTEXITCODE -ne 0) { throw "psql failed for scalar query: $Sql" }
  return (($value -join "`n").Trim())
}

function Assert-OwnedChild {
  param([int] $ProcessId, [string] $Name, [string] $ExpectedPathPrefix)
  $process = Get-CimInstance Win32_Process -Filter "ProcessId=$ProcessId" -ErrorAction SilentlyContinue
  if (-not $process) { throw "Owned process $ProcessId for $Name is missing." }
  $actualExecutable = [IO.Path]::GetFullPath($process.ExecutablePath)
  $expectedPrefix = [IO.Path]::GetFullPath($ExpectedPathPrefix)
  if (-not $actualExecutable.StartsWith($expectedPrefix, [StringComparison]::OrdinalIgnoreCase)) {
    throw "Refusing to control $Name process $ProcessId because executable ownership does not match."
  }
  return $process
}

$required = @($pgCtl, $initDb, $createdb, $psql, $postgres, $redisServer, $redisCli, $node, $prismaCli, $tsxCli, $schema, $postgisPatch)
foreach ($path in $required) {
  if (-not (Test-Path -LiteralPath $path)) { throw "Missing Day 130 canary prerequisite: $path" }
}

$resolvedOut = [IO.Path]::GetFullPath($out)
$resolvedRuntime = [IO.Path]::GetFullPath($runtimeRoot)
if (-not $resolvedRuntime.StartsWith("$resolvedOut\", [StringComparison]::OrdinalIgnoreCase)) {
  throw "Runtime path escapes the Day 130 run directory: $resolvedRuntime"
}
if (Test-Path -LiteralPath $runtimeRoot) {
  throw "Day 130 canary runtime already exists; use a fresh run ID: $runtimeRoot"
}
foreach ($port in @($PostgresPort, $RedisPort, $ApiPort)) {
  if (Get-Listener -Port $port) { throw "Day 130 canary requires clean port $port." }
}

[IO.Directory]::CreateDirectory($runtimeRoot) | Out-Null
$binaryProof = foreach ($path in @($pgCtl, $initDb, $createdb, $psql, $postgres, $redisServer, $redisCli)) {
  $item = Get-Item -LiteralPath $path
  [ordered]@{
    path = $item.FullName.Substring($root.Length + 1).Replace('\', '/')
    bytes = $item.Length
    sha256 = (Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()
  }
}

$fixtureIds = [ordered]@{
  userA = [guid]::NewGuid().ToString()
  userB = [guid]::NewGuid().ToString()
  shelterA = [guid]::NewGuid().ToString()
  shelterB = [guid]::NewGuid().ToString()
  worker = "worker-$RunId"
}
$fixtureEmails = [ordered]@{
  userA = "d130-user-a-$RunId@pawmate.test"
  userB = "d130-user-b-$RunId@pawmate.test"
  shelterA = "d130-shelter-a-$RunId@pawmate.test"
  shelterB = "d130-shelter-b-$RunId@pawmate.test"
}
$bucketNames = @('avatars', 'pet-photos', 'posts', 'review-photos', 'rescue-media-staging', 'rescue-media-public')

$postgresStarted = $false
$redisProcess = $null
$backendProcess = $null
$firstFailure = $null
$acceptance = [ordered]@{}
$cleanup = [ordered]@{
  attempted = $false
  fixtureRowsRemoved = $false
  redisEmpty = $false
  storageEmpty = $false
  apiStopped = $false
  redisStopped = $false
  postgresStopped = $false
  runtimeDeleted = $false
  portsReleased = $false
}

try {
  [IO.Directory]::CreateDirectory($pgData) | Out-Null
  & $initDb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C 1> (Join-Path $runtimeRoot 'initdb.stdout.log') 2> (Join-Path $runtimeRoot 'initdb.stderr.log')
  $initExit = $LASTEXITCODE
  if ($initExit -ne 0 -or -not (Test-Path -LiteralPath (Join-Path $pgData 'PG_VERSION'))) {
    throw "initdb failed with exit $initExit."
  }
  Write-Checkpoint -Name 'initdb_pass'

  $pgCtlArgs = "-D `"$pgData`" -l `"$(Join-Path $runtimeRoot 'postgres.raw.log')`" -o `"-h 127.0.0.1 -p $PostgresPort`" -w start"
  $pgCtlExit = Invoke-OwnedProcess -FilePath $pgCtl -ArgumentLine $pgCtlArgs -Stdout (Join-Path $runtimeRoot 'pgctl.stdout.log') -Stderr (Join-Path $runtimeRoot 'pgctl.stderr.log') -TimeoutSeconds 30 -Name 'pg_ctl start'
  if ($pgCtlExit -ne 0) { throw "PostgreSQL start failed with exit $pgCtlExit." }
  $postgresStarted = $true
  Write-Checkpoint -Name 'pg_ctl_start_pass'
  $pgListener = Get-Listener -Port $PostgresPort
  if (-not $pgListener) { throw 'PostgreSQL listener is missing.' }
  $pgOwner = Assert-OwnedChild -ProcessId $pgListener.OwningProcess -Name 'PostgreSQL' -ExpectedPathPrefix $pgRoot
  $pgCommandLine = $pgOwner.CommandLine.Replace('\', '/')
  $pgDataNormalized = $pgData.Replace('\', '/')
  if (-not $pgCommandLine.Contains($pgDataNormalized, [StringComparison]::OrdinalIgnoreCase)) { throw 'PostgreSQL listener does not own the run-scoped data directory.' }
  Write-Checkpoint -Name 'postgres_ownership_pass' -Detail @{ pid = $pgListener.OwningProcess }

  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1>> (Join-Path $runtimeRoot 'createdb.stdout.log') 2>> (Join-Path $runtimeRoot 'createdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "createdb failed with exit $LASTEXITCODE." }
  Write-Checkpoint -Name 'createdb_pass'
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -c 'CREATE EXTENSION IF NOT EXISTS postgis;' 1>> (Join-Path $runtimeRoot 'schema.stdout.log') 2>> (Join-Path $runtimeRoot 'schema.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw 'PostGIS extension creation failed.' }

  $oldDatabase = $env:DATABASE_URL
  try {
    $env:DATABASE_URL = $databaseUrl
    & $node $prismaCli db push --schema $schema --skip-generate 1> (Join-Path $runtimeRoot 'prisma-db-push.stdout.log') 2> (Join-Path $runtimeRoot 'prisma-db-push.stderr.log')
    $prismaExit = $LASTEXITCODE
  } finally {
    $env:DATABASE_URL = $oldDatabase
  }
  if ($prismaExit -ne 0) { throw "Prisma db push failed with exit $prismaExit." }
  Write-Checkpoint -Name 'prisma_db_push_pass'
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate -v ON_ERROR_STOP=1 -f $postgisPatch 1>> (Join-Path $runtimeRoot 'schema.stdout.log') 2>> (Join-Path $runtimeRoot 'schema.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw 'PostGIS index patch failed.' }

  $tableCount = [int](Invoke-PsqlScalar -Sql "SELECT count(*) FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE';")
  $initialRows = [int](Invoke-PsqlScalar -Sql 'SELECT count(*) FROM users;')
  if ($tableCount -lt 28 -or $initialRows -ne 0) { throw "Fresh database proof failed: tables=$tableCount, users=$initialRows." }

  $insertValues = @(
    "('$($fixtureIds.userA)','$($fixtureEmails.userA)','D130 User A','email',true,0,now(),now())",
    "('$($fixtureIds.userB)','$($fixtureEmails.userB)','D130 User B','email',true,0,now(),now())",
    "('$($fixtureIds.shelterA)','$($fixtureEmails.shelterA)','D130 Shelter A','email',true,0,now(),now())",
    "('$($fixtureIds.shelterB)','$($fixtureEmails.shelterB)','D130 Shelter B','email',true,0,now(),now())"
  ) -join ','
  $insertSql = "INSERT INTO users (id,email,display_name,auth_provider,email_verified,failed_login_attempts,created_at,updated_at) VALUES $insertValues;"
  [void](Invoke-PsqlScalar -Sql $insertSql)
  $fixtureCount = [int](Invoke-PsqlScalar -Sql "SELECT count(*) FROM users WHERE email LIKE '%@pawmate.test';")
  $nonSyntheticCount = [int](Invoke-PsqlScalar -Sql "SELECT count(*) FROM users WHERE email NOT LIKE '%@pawmate.test';")
  if ($fixtureCount -ne 4 -or $nonSyntheticCount -ne 0) { throw 'Synthetic identity isolation readback failed.' }

  $redisProcess = Start-Process -FilePath $redisServer -ArgumentList @('--bind', '127.0.0.1', '--port', "$RedisPort", '--save', '""', '--appendonly', 'no') -WorkingDirectory $redisRoot -RedirectStandardOutput (Join-Path $runtimeRoot 'redis.stdout.log') -RedirectStandardError (Join-Path $runtimeRoot 'redis.stderr.log') -WindowStyle Hidden -PassThru
  $redisReady = Wait-Until -Seconds 20 -Condition {
    if ($redisProcess.HasExited) { return $false }
    $pong = ((& $redisCli -h 127.0.0.1 -p $RedisPort ping 2>$null) -join '').Trim()
    return $pong -eq 'PONG'
  }
  if (-not $redisReady) { throw 'Redis did not return PONG within 20 seconds.' }
  $redisListener = Get-Listener -Port $RedisPort
  if (-not $redisListener -or $redisListener.OwningProcess -ne $redisProcess.Id) { throw 'Redis listener ownership mismatch.' }
  [void](Assert-OwnedChild -ProcessId $redisProcess.Id -Name 'Redis' -ExpectedPathPrefix $redisRoot)
  $redisSize = [int](((& $redisCli -h 127.0.0.1 -p $RedisPort dbsize) -join '').Trim())
  if ($redisSize -ne 0) { throw 'Redis disposable database is not empty.' }

  [IO.Directory]::CreateDirectory($storageRoot) | Out-Null
  foreach ($bucket in $bucketNames) { [IO.Directory]::CreateDirectory((Join-Path $storageRoot $bucket)) | Out-Null }
  $canaryObject = Join-Path (Join-Path $storageRoot 'rescue-media-staging') "$RunId-canary.txt"
  [IO.File]::WriteAllText($canaryObject, 'synthetic-day130-storage-canary', [Text.UTF8Encoding]::new($false))
  $storageCanarySha = (Get-FileHash -LiteralPath $canaryObject -Algorithm SHA256).Hash.ToLowerInvariant()
  Remove-Item -LiteralPath $canaryObject -Force
  $storageFilesAfterCanary = @(Get-ChildItem -LiteralPath $storageRoot -File -Recurse).Count
  if ($storageFilesAfterCanary -ne 0) { throw 'Storage sandbox object cleanup failed.' }

  $environment = @{
    NODE_ENV = 'test'
    HOST = '127.0.0.1'
    PORT = "$ApiPort"
    LOG_LEVEL = 'warn'
    DATABASE_URL = $databaseUrl
    REDIS_URL = "redis://127.0.0.1:$RedisPort"
    AUTH_ACCESS_TOKEN_SECRET = 'd130-local-access-secret-not-production'
    AUTH_REFRESH_TOKEN_SECRET = 'd130-local-refresh-secret-not-production'
    AUTH_SOCIAL_LOGIN_ENABLED = 'false'
    SUPABASE_PROJECT_REF = ''
    SUPABASE_URL = ''
    SUPABASE_PUBLISHABLE_KEY = ''
    SUPABASE_ANON_KEY = ''
    SUPABASE_SECRET_KEY = ''
    SUPABASE_SERVICE_ROLE_KEY = ''
  }
  $oldEnv = @{}
  foreach ($key in $environment.Keys) { $oldEnv[$key] = [Environment]::GetEnvironmentVariable($key, 'Process'); [Environment]::SetEnvironmentVariable($key, $environment[$key], 'Process') }
  try {
    $backendArgumentLine = "`"$tsxCli`" src/index.ts"
    $backendProcess = Start-Process -FilePath $node -ArgumentList $backendArgumentLine -WorkingDirectory (Join-Path $root 'backend') -RedirectStandardOutput (Join-Path $runtimeRoot 'backend.stdout.log') -RedirectStandardError (Join-Path $runtimeRoot 'backend.stderr.log') -WindowStyle Hidden -PassThru
  } finally {
    foreach ($key in $environment.Keys) { [Environment]::SetEnvironmentVariable($key, $oldEnv[$key], 'Process') }
  }
  $healthStatus = 0
  $healthBody = ''
  $healthReady = Wait-Until -Seconds 45 -Condition {
    if ($backendProcess.HasExited) { return $false }
    try {
      $health = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$ApiPort/health" -TimeoutSec 2
      $script:healthStatus = [int]$health.StatusCode
      $script:healthBody = $health.Content
      return $script:healthStatus -eq 200 -and $script:healthBody -match '"status"\s*:\s*"ok"'
    } catch { return $false }
  }
  if (-not $healthReady) { throw 'Disposable API health check failed.' }
  $apiListener = Get-Listener -Port $ApiPort
  if (-not $apiListener) { throw 'Disposable API listener is missing.' }
  $apiOwner = Get-CimInstance Win32_Process -Filter "ProcessId=$($apiListener.OwningProcess)"
  if (-not $apiOwner -or $apiOwner.Name -ne 'node.exe' -or $apiOwner.CommandLine -notmatch 'src[/\\]index\.ts') { throw 'Disposable API listener ownership mismatch.' }

  $acceptance = [ordered]@{
    targetId = "D130-LOCAL-$RunId"
    environment = 'local_disposable_synthetic_only'
    productionTargetUsed = $false
    envLocalTargetUsed = $false
    realUserDataPresent = $false
    api = [ordered]@{ bind = '127.0.0.1'; port = $ApiPort; healthStatus = $healthStatus; ownerProcessId = $apiListener.OwningProcess }
    postgres = [ordered]@{ bind = '127.0.0.1'; port = $PostgresPort; dataDirectoryRunScoped = $true; ownerProcessId = $pgListener.OwningProcess; tables = $tableCount; postgis = (Invoke-PsqlScalar -Sql 'SELECT postgis_lib_version();'); initialUserRows = $initialRows; syntheticRows = $fixtureCount; nonSyntheticRows = $nonSyntheticCount }
    redis = [ordered]@{ bind = '127.0.0.1'; port = $RedisPort; ownerProcessId = $redisProcess.Id; persistence = $false; ping = 'PONG'; initialKeys = $redisSize }
    storage = [ordered]@{ kind = 'run_scoped_local_contract_fixture'; productionCompatiblePolicyProof = $false; rootRunScoped = $true; buckets = $bucketNames; bucketCount = $bucketNames.Count; canarySha256 = $storageCanarySha; filesAfterCanaryCleanup = $storageFilesAfterCanary }
    identities = [ordered]@{ anonymous = 'no-credential-client'; userA = $fixtureIds.userA; userB = $fixtureIds.userB; shelterA = $fixtureIds.shelterA; shelterB = $fixtureIds.shelterB; worker = $fixtureIds.worker; shelterAuthorizationModelImplemented = $false; workerAuthorizationModelImplemented = $false }
    binaryProof = $binaryProof
    acceptedLimit = 'readiness_canary_only_not_security_matrix_execution'
  }
  Write-JsonUtf8 -Path (Join-Path $out 'disposable-environment-canary.json') -Value ([ordered]@{ runId = $RunId; startedAt = $startedAt; capturedAt = (Get-Date).ToString('o'); verdict = 'PASS'; proof = $acceptance })
} catch {
  $firstFailure = [ordered]@{ capturedAt = (Get-Date).ToString('o'); type = $_.Exception.GetType().FullName; message = $_.Exception.Message; stack = $_.ScriptStackTrace }
  Write-JsonUtf8 -Path (Join-Path $out 'disposable-environment-first-failure.json') -Value ([ordered]@{ runId = $RunId; verdict = 'FAIL'; failure = $firstFailure })
} finally {
  $cleanup.attempted = $true
  try {
    if ($postgresStarted) {
      $usersTableExists = Invoke-PsqlScalar -Sql "SELECT to_regclass('public.users') IS NOT NULL;"
      if ($usersTableExists -eq 't') {
        [void](Invoke-PsqlScalar -Sql "DELETE FROM users WHERE id IN ('$($fixtureIds.userA)','$($fixtureIds.userB)','$($fixtureIds.shelterA)','$($fixtureIds.shelterB)');")
        $cleanup.fixtureRowsRemoved = [int](Invoke-PsqlScalar -Sql 'SELECT count(*) FROM users;') -eq 0
      } else { $cleanup.fixtureRowsRemoved = $true }
    } else { $cleanup.fixtureRowsRemoved = $true }
  } catch { $cleanup.fixtureRowsRemoved = $false }
  try {
    if ($redisProcess -and -not $redisProcess.HasExited) {
      & $redisCli -h 127.0.0.1 -p $RedisPort flushall | Out-Null
      $cleanup.redisEmpty = [int](((& $redisCli -h 127.0.0.1 -p $RedisPort dbsize) -join '').Trim()) -eq 0
    } else { $cleanup.redisEmpty = -not (Get-Listener -Port $RedisPort) }
  } catch { $cleanup.redisEmpty = $false }
  try {
    $cleanup.storageEmpty = -not (Test-Path -LiteralPath $storageRoot) -or @(Get-ChildItem -LiteralPath $storageRoot -File -Recurse -ErrorAction Stop).Count -eq 0
  } catch { $cleanup.storageEmpty = $false }

  try {
    $apiListener = Get-Listener -Port $ApiPort
    if ($apiListener) {
      $apiProc = Get-CimInstance Win32_Process -Filter "ProcessId=$($apiListener.OwningProcess)"
      if (-not $apiProc -or $apiProc.Name -ne 'node.exe' -or $apiProc.CommandLine -notmatch 'src[/\\]index\.ts') { throw 'Refusing to stop non-owned API listener.' }
      Stop-Process -Id $apiListener.OwningProcess -Force
    }
    if ($backendProcess -and -not $backendProcess.HasExited) { Stop-Process -Id $backendProcess.Id -Force }
    $cleanup.apiStopped = Wait-Until -Seconds 15 -Condition { -not (Get-Listener -Port $ApiPort) }
  } catch { $cleanup.apiStopped = $false }

  try {
    if ($redisProcess -and -not $redisProcess.HasExited) {
      [void](Assert-OwnedChild -ProcessId $redisProcess.Id -Name 'Redis' -ExpectedPathPrefix $redisRoot)
      Stop-Process -Id $redisProcess.Id -Force
    }
    $cleanup.redisStopped = Wait-Until -Seconds 15 -Condition { -not (Get-Listener -Port $RedisPort) }
  } catch { $cleanup.redisStopped = $false }

  try {
    if ($postgresStarted) {
      $listener = Get-Listener -Port $PostgresPort
      if ($listener) {
        $owner = Assert-OwnedChild -ProcessId $listener.OwningProcess -Name 'PostgreSQL' -ExpectedPathPrefix $pgRoot
        $ownerCommandLine = $owner.CommandLine.Replace('\', '/')
        $ownedDataPath = $pgData.Replace('\', '/')
        if (-not $ownerCommandLine.Contains($ownedDataPath, [StringComparison]::OrdinalIgnoreCase)) { throw 'Refusing to stop PostgreSQL with a different data directory.' }
      }
      $stopArgs = "-D `"$pgData`" -m fast -w stop"
      $stopExit = Invoke-OwnedProcess -FilePath $pgCtl -ArgumentLine $stopArgs -Stdout (Join-Path $runtimeRoot 'pgctl-stop.stdout.log') -Stderr (Join-Path $runtimeRoot 'pgctl-stop.stderr.log') -TimeoutSeconds 30 -Name 'pg_ctl stop'
      if ($stopExit -ne 0) { throw "PostgreSQL stop failed with exit $stopExit." }
    }
    $cleanup.postgresStopped = Wait-Until -Seconds 20 -Condition { -not (Get-Listener -Port $PostgresPort) }
  } catch { $cleanup.postgresStopped = $false }

  try {
    if ($cleanup.apiStopped -and $cleanup.redisStopped -and $cleanup.postgresStopped -and (Test-Path -LiteralPath $pgData)) {
      $resolvedPgData = [IO.Path]::GetFullPath($pgData)
      if (-not $resolvedPgData.StartsWith("$resolvedRuntime\", [StringComparison]::OrdinalIgnoreCase)) { throw 'Refusing to delete PostgreSQL data outside run-owned runtime.' }
      Remove-Item -LiteralPath $pgData -Recurse -Force
    }
    if (Test-Path -LiteralPath $storageRoot) {
      $resolvedStorage = [IO.Path]::GetFullPath($storageRoot)
      if (-not $resolvedStorage.StartsWith("$resolvedRuntime\", [StringComparison]::OrdinalIgnoreCase)) { throw 'Refusing to delete storage outside run-owned runtime.' }
      Remove-Item -LiteralPath $storageRoot -Recurse -Force
    }
    $cleanup.runtimeDeleted = -not (Test-Path -LiteralPath $pgData) -and -not (Test-Path -LiteralPath $storageRoot)
  } catch { $cleanup.runtimeDeleted = $false }
  $cleanup.portsReleased = @($PostgresPort, $RedisPort, $ApiPort).Where({ Get-Listener -Port $_ }).Count -eq 0
  $cleanupVerdict = if ($cleanup.Values -notcontains $false) { 'PASS' } else { 'FAIL' }
  Write-JsonUtf8 -Path (Join-Path $out 'disposable-environment-cleanup.json') -Value ([ordered]@{ runId = $RunId; completedAt = (Get-Date).ToString('o'); verdict = $cleanupVerdict; checks = $cleanup })
}

if ($firstFailure) {
  [Console]::Error.WriteLine($firstFailure.message)
  exit 1
}
if ($cleanup.Values -contains $false) {
  [Console]::Error.WriteLine('Day 130 disposable environment cleanup failed.')
  exit 1
}

$result = [ordered]@{ runId = $RunId; verdict = 'PASS'; targetId = $acceptance.targetId; realUserDataPresent = $acceptance.realUserDataPresent; cleanup = 'PASS'; ports = [ordered]@{ api = $ApiPort; postgres = $PostgresPort; redis = $RedisPort } }
$result | ConvertTo-Json -Depth 5
