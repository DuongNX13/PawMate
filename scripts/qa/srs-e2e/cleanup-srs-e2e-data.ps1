[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$RuntimeManifest,
  [Parameter(Mandatory = $true)][string]$EvidencePath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$runtimePath = (Resolve-Path $RuntimeManifest).Path
$runtime = Get-Content -LiteralPath $runtimePath -Raw -Encoding UTF8 |
  ConvertFrom-Json
$psql = Join-Path $root (
  'output-evidence\day66\portable-postgres\pgsql\bin\psql.exe'
)
if (!(Test-Path -LiteralPath $psql)) {
  throw "Portable psql is missing: $psql"
}

function Quote-Sql([string]$Value) {
  return "'$($Value.Replace("'", "''"))'"
}

function Invoke-Scalar([string]$Sql) {
  $value = (& $psql `
    -h 127.0.0.1 `
    -p 5432 `
    -U pawmate `
    -d pawmate `
    -v ON_ERROR_STOP=1 `
    -Atc $Sql)
  if ($LASTEXITCODE -ne 0) {
    throw 'SRS E2E cleanup query failed.'
  }
  return ($value -join '').Trim()
}

$startedUtc = ([DateTimeOffset]::Parse([string]$runtime.startedAt)).UtcDateTime
$since = Quote-Sql($startedUtc.ToString('yyyy-MM-dd HH:mm:ss.fff'))
$userIds = @($runtime.fixtures.users | ForEach-Object { Quote-Sql($_.userId) })
if ($userIds.Count -eq 0) {
  throw 'Runtime manifest has no synthetic fixture users.'
}
$userList = $userIds -join ', '
$allowedNamePredicate = @"
(
  name LIKE 'Day21 Gate %' OR
  name LIKE 'Bap E2E %' OR
  name LIKE 'Day6 Pet %' OR
  name LIKE 'Day20 E2E %'
)
"@
$targetPredicate = @"
user_id IN ($userList)
AND created_at >= $since::timestamp
"@

$unexpectedCount = [int](Invoke-Scalar @"
SELECT count(*)
FROM pets
WHERE $targetPredicate
  AND NOT $allowedNamePredicate;
"@)
if ($unexpectedCount -gt 0) {
  throw "Refusing cleanup: $unexpectedCount post-baseline pet rows do not match approved E2E markers."
}

$candidateJson = Invoke-Scalar @"
WITH target_pets AS (
  SELECT id, name, user_id, created_at
  FROM pets
  WHERE $targetPredicate
    AND $allowedNamePredicate
)
SELECT json_build_object(
  'startedUtc', $since::text,
  'pets', COALESCE((
    SELECT json_agg(row_to_json(item) ORDER BY item.created_at)
    FROM target_pets item
  ), '[]'::json),
  'healthRecords', (
    SELECT count(*) FROM health_records
    WHERE pet_id IN (SELECT id FROM target_pets)
  ),
  'reminders', (
    SELECT count(*) FROM reminders
    WHERE pet_id IN (SELECT id FROM target_pets)
  ),
  'notifications', (
    SELECT count(*) FROM notifications
    WHERE pet_id IN (SELECT id FROM target_pets)
  )
)::text;
"@
$candidates = $candidateJson | ConvertFrom-Json

$deleteSummary = Invoke-Scalar @"
BEGIN;
CREATE TEMP TABLE _srs_e2e_pet_ids ON COMMIT DROP AS
SELECT id
FROM pets
WHERE $targetPredicate
  AND $allowedNamePredicate;
WITH removed AS (
  DELETE FROM notifications
  WHERE pet_id IN (SELECT id FROM _srs_e2e_pet_ids)
  RETURNING id
)
SELECT count(*) FROM removed;
WITH removed AS (
  DELETE FROM reminders
  WHERE pet_id IN (SELECT id FROM _srs_e2e_pet_ids)
  RETURNING id
)
SELECT count(*) FROM removed;
WITH removed AS (
  DELETE FROM health_records
  WHERE pet_id IN (SELECT id FROM _srs_e2e_pet_ids)
  RETURNING id
)
SELECT count(*) FROM removed;
WITH removed AS (
  DELETE FROM pets
  WHERE id IN (SELECT id FROM _srs_e2e_pet_ids)
  RETURNING id
)
SELECT count(*) FROM removed;
COMMIT;
"@

$baseline = $runtime.fixtures.databaseBaseline
$afterJson = Invoke-Scalar @"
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
"@
$after = $afterJson | ConvertFrom-Json
$drift = @()
foreach ($property in $baseline.PSObject.Properties.Name) {
  if ([long]$baseline.$property -ne [long]$after.$property) {
    $drift += [ordered]@{
      table = $property
      before = [long]$baseline.$property
      after = [long]$after.$property
    }
  }
}
$result = [ordered]@{
  schemaVersion = 1
  status = if ($drift.Count -eq 0) { 'PASS' } else { 'FAIL' }
  runtimeManifest = $RuntimeManifest.Replace('\', '/')
  startedUtc = $startedUtc.ToString('o')
  candidates = $candidates
  psqlDeleteOutput = @($deleteSummary)
  databaseBaseline = $baseline
  databaseAfter = $after
  databaseDrift = $drift
  cleanedAt = (Get-Date).ToString('o')
}
$outputPath = if ([System.IO.Path]::IsPathRooted($EvidencePath)) {
  $EvidencePath
} else {
  Join-Path $root $EvidencePath
}
$parent = Split-Path $outputPath -Parent
New-Item -ItemType Directory -Path $parent -Force | Out-Null
[System.IO.File]::WriteAllText(
  $outputPath,
  "$($result | ConvertTo-Json -Depth 12)`n",
  [System.Text.UTF8Encoding]::new($false)
)
$result | ConvertTo-Json -Depth 12
if ($result.status -ne 'PASS') { exit 1 }
