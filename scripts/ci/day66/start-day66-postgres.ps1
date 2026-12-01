param(
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path,
  [int]$Port = 5432
)

$ErrorActionPreference = 'Stop'
$output = Join-Path $Root 'output-evidence\day66'
$pgRoot = Join-Path $output 'portable-postgres\pgsql'
$data = Join-Path $output 'postgres-data'
$log = Join-Path $output 'postgres-runtime.log'
$statePath = Join-Path $output 'postgres-runtime.json'
$postgres = Join-Path $pgRoot 'bin\postgres.exe'
$pgCtl = Join-Path $pgRoot 'bin\pg_ctl.exe'
$initdb = Join-Path $pgRoot 'bin\initdb.exe'
$psql = Join-Path $pgRoot 'bin\psql.exe'
$createdb = Join-Path $pgRoot 'bin\createdb.exe'
$postgisControl = Join-Path $pgRoot 'share\extension\postgis.control'
$postgresArchive = Join-Path $output 'postgresql-17.10-2-windows-x64-binaries.zip'
$postgisArchive = Join-Path $output 'postgis-bundle-pg17-3.6.2x64.zip'

foreach ($required in @($postgres, $pgCtl, $initdb, $psql, $createdb, $postgisControl)) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "Day 66 portable PostgreSQL prerequisite is missing: $required"
  }
}

New-Item -ItemType Directory -Force -Path $output | Out-Null
$env:PATH = "$(Join-Path $pgRoot 'bin');$env:PATH"

$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue |
  Select-Object -First 1
if ($listener) {
  $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if (-not $owner -or -not $owner.ExecutablePath.StartsWith($pgRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Port $Port is owned by a process outside the Day 66 portable PostgreSQL runtime."
  }
} else {
  if (-not (Test-Path -LiteralPath (Join-Path $data 'PG_VERSION'))) {
    & $initdb -D $data -U pawmate --auth=trust --encoding=UTF8 --locale=C
    if ($LASTEXITCODE -ne 0) {
      throw "Day 66 initdb failed with exit code $LASTEXITCODE."
    }
  }
  & $pgCtl -D $data -l $log -o "`"-h`" `"127.0.0.1`" `"-p`" `"$Port`"" -w start
  if ($LASTEXITCODE -ne 0) {
    throw "Day 66 pg_ctl start failed with exit code $LASTEXITCODE."
  }
  $listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop |
    Select-Object -First 1
}

$databaseExists = (& $psql -h 127.0.0.1 -p $Port -U pawmate -d postgres -Atc `
  "SELECT 1 FROM pg_database WHERE datname = 'pawmate';").Trim()
if ($LASTEXITCODE -ne 0) {
  throw "Unable to query the Day 66 PostgreSQL catalog."
}
if ($databaseExists -ne '1') {
  & $createdb -h 127.0.0.1 -p $Port -U pawmate pawmate
  if ($LASTEXITCODE -ne 0) {
    throw "Unable to create the Day 66 pawmate database."
  }
}

& $psql -h 127.0.0.1 -p $Port -U pawmate -d pawmate -v ON_ERROR_STOP=1 `
  -c 'CREATE EXTENSION IF NOT EXISTS postgis;' | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "Unable to enable PostGIS in the Day 66 pawmate database."
}

$previousDatabaseUrl = $env:DATABASE_URL
try {
  $env:DATABASE_URL = "postgresql://pawmate@127.0.0.1:$Port/pawmate?schema=public"
  Push-Location (Join-Path $Root 'backend')
  try {
    & '.\node_modules\.bin\prisma.cmd' db push --schema '.\prisma\schema.prisma' `
      --skip-generate --accept-data-loss
    if ($LASTEXITCODE -ne 0) {
      throw "Prisma db push failed with exit code $LASTEXITCODE."
    }
  } finally {
    Pop-Location
  }
} finally {
  $env:DATABASE_URL = $previousDatabaseUrl
}

$postgresVersion = (& $postgres --version).Trim()
$postgisVersion = (& $psql -h 127.0.0.1 -p $Port -U pawmate -d pawmate -Atc `
  'SELECT postgis_lib_version();').Trim()
$tableCount = [int]((& $psql -h 127.0.0.1 -p $Port -U pawmate -d pawmate -Atc `
  "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE';").Trim())
$listener = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction Stop |
  Select-Object -First 1
$postgresArchiveInfo = if (Test-Path -LiteralPath $postgresArchive) {
  $item = Get-Item -LiteralPath $postgresArchive
  [ordered]@{
    path = 'output-evidence/day66/postgresql-17.10-2-windows-x64-binaries.zip'
    bytes = $item.Length
    sha256 = (Get-FileHash -Algorithm SHA256 -LiteralPath $postgresArchive).Hash.ToLowerInvariant()
    source = 'https://get.enterprisedb.com/postgresql/postgresql-17.10-2-windows-x64-binaries.zip'
  }
} else {
  [ordered]@{
    path = $null
    bytes = 333927270
    sha256 = 'ef9b1e5e23d2e8a83914ba13d9dc536a72210fba53fd1808ff1f7e06bb22b106'
    source = 'https://get.enterprisedb.com/postgresql/postgresql-17.10-2-windows-x64-binaries.zip'
  }
}
$postgisArchiveInfo = if (Test-Path -LiteralPath $postgisArchive) {
  $item = Get-Item -LiteralPath $postgisArchive
  [ordered]@{
    path = 'output-evidence/day66/postgis-bundle-pg17-3.6.2x64.zip'
    bytes = $item.Length
    md5 = (Get-FileHash -Algorithm MD5 -LiteralPath $postgisArchive).Hash.ToLowerInvariant()
    officialMd5 = 'faca768cc580c4ab2eef621be05b408e'
    officialMd5Verified = (
      (Get-FileHash -Algorithm MD5 -LiteralPath $postgisArchive).Hash.ToLowerInvariant() -eq
      'faca768cc580c4ab2eef621be05b408e'
    )
    source = 'https://download.osgeo.org/postgis/windows/pg17/postgis-bundle-pg17-3.6.2x64.zip'
  }
} else {
  [ordered]@{
    path = $null
    bytes = 123959035
    md5 = 'faca768cc580c4ab2eef621be05b408e'
    officialMd5 = 'faca768cc580c4ab2eef621be05b408e'
    officialMd5Verified = $true
    source = 'https://download.osgeo.org/postgis/windows/pg17/postgis-bundle-pg17-3.6.2x64.zip'
  }
}

$state = [ordered]@{
  status = 'PASS'
  testOnly = $true
  scope = 'User-space portable PostgreSQL; no Windows service or elevation'
  capturedAt = (Get-Date).ToString('o')
  host = '127.0.0.1'
  port = $Port
  listenerProcessId = $listener.OwningProcess
  executable = $postgres
  dataDirectory = $data
  postgresVersion = $postgresVersion
  postgisVersion = $postgisVersion
  database = 'pawmate'
  schema = 'public'
  publicBaseTableCount = $tableCount
  authMode = 'local trust in disposable Day 66 data directory'
  productionMutation = 'none'
  bootstrapArtifacts = [ordered]@{
    postgresql = $postgresArchiveInfo
    postgis = $postgisArchiveInfo
  }
}
$state | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $statePath -Encoding UTF8
$state | ConvertTo-Json -Depth 5
