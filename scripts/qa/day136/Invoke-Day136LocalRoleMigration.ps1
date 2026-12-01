[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)]
  [string] $RunId,
  [int] $PostgresPort = 55436,
  [string] $CloudDirectRoleProbePath,
  [switch] $FutureFunctionDefaultsProbe,
  [string] $FutureFunctionDefaultPatchPath,
  [string] $FutureFunctionDefaultRollbackPath
)

$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..\..')).Path
$out = Join-Path $root "output-evidence\security\day136\$RunId"
$runtime = Join-Path $out 'runtime'
$pgData = Join-Path $runtime 'postgres-data'
$pgRoot = Join-Path $root 'output-evidence\day66\portable-postgres\pgsql'
$bin = Join-Path $pgRoot 'bin'
$initdb = Join-Path $bin 'initdb.exe'
$pgCtl = Join-Path $bin 'pg_ctl.exe'
$createdb = Join-Path $bin 'createdb.exe'
$dropdb = Join-Path $bin 'dropdb.exe'
$psql = Join-Path $bin 'psql.exe'
$pgDump = Join-Path $bin 'pg_dump.exe'
$node = (Get-Command node -ErrorAction Stop).Source
$prisma = Join-Path $root 'backend\node_modules\prisma\build\index.js'
$schema = Join-Path $root 'backend\prisma\schema.prisma'
$patch = Join-Path $root 'backend\prisma\sql\day136_least_privilege_patch.sql'
$postflight = Join-Path $root 'backend\prisma\sql\day136_least_privilege_postflight.sql'
$rollbackGenerator = Join-Path $root 'scripts\qa\day136\day136-generate-cloud-rollback.sql'
$cloudDirectRoleProbe = if ($CloudDirectRoleProbePath) {
  [IO.Path]::GetFullPath($CloudDirectRoleProbePath)
} else {
  Join-Path $root 'scripts\qa\day136\day136-cloud-direct-role-probes.sql'
}
$dbUrl = "postgresql://pawmate@127.0.0.1:$PostgresPort/pawmate?schema=public"
$started = (Get-Date).ToString('o')

function Write-JsonUtf8([string] $Path, $Value) {
  [IO.File]::WriteAllText(
    $Path,
    "$($Value | ConvertTo-Json -Depth 20)`n",
    [Text.UTF8Encoding]::new($false)
  )
}

function Get-Listener([int] $Port) {
  Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue |
    Select-Object -First 1
}

function Invoke-Psql {
  param(
    [Parameter(Mandatory = $true)][string] $Name,
    [string] $Sql,
    [string] $File,
    [switch] $ExpectFailure,
    [string] $Database = 'pawmate'
  )
  $stdout = Join-Path $runtime "$Name.stdout.log"
  $stderr = Join-Path $runtime "$Name.stderr.log"
  $args = @('-h','127.0.0.1','-p',"$PostgresPort",'-U','pawmate','-d',$Database,'-v','ON_ERROR_STOP=1')
  if ($File) { $args += @('-f',$File) } else { $args += @('-c',$Sql) }
  & $psql @args 1> $stdout 2> $stderr
  $exit = $LASTEXITCODE
  $expected = if ($ExpectFailure) { $exit -ne 0 } else { $exit -eq 0 }
  if (-not $expected) {
    throw "$Name exit=$exit did not match expectedFailure=$($ExpectFailure.IsPresent)."
  }
  return [ordered]@{
    name = $Name
    exitCode = $exit
    expectedFailure = $ExpectFailure.IsPresent
    stdout = $stdout.Substring($root.Length + 1).Replace('\','/')
    stderr = $stderr.Substring($root.Length + 1).Replace('\','/')
  }
}

function Get-Scalar([string] $Sql, [string] $Database = 'pawmate') {
  $result = & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d $Database -At -v ON_ERROR_STOP=1 -c $Sql 2>> (Join-Path $runtime 'scalar.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "Scalar query failed: $Sql" }
  return (($result -join "`n").Trim())
}

function Wait-PortFree([int] $Port, [int] $Seconds = 20) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  do {
    if (-not (Get-Listener $Port)) { return $true }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $deadline)
  return $false
}

$required = @($initdb,$pgCtl,$createdb,$dropdb,$psql,$pgDump,$node,$prisma,$schema,$patch,$postflight,$rollbackGenerator,$cloudDirectRoleProbe)
foreach ($item in $required) {
  if (-not (Test-Path -LiteralPath $item)) { throw "Missing Day 136 prerequisite: $item" }
}
$patchText = [IO.File]::ReadAllText($patch, [Text.UTF8Encoding]::new($false))
$patchSqlOnly = [regex]::Replace($patchText, '(?m)--.*$', '')
$patchSqlOnly = [regex]::Replace($patchSqlOnly, '(?s)/\*.*?\*/', '')
if ($patchSqlOnly -match '(?is)ALTER\s+ROLE\s+[^;]+\b(?:NO)?(?:SUPERUSER|CREATEDB|REPLICATION|BYPASSRLS)\b') {
  throw 'Day 136 patch contains ALTER ROLE clauses that require a real PostgreSQL superuser.'
}
if (Test-Path -LiteralPath $out) { throw "Use a fresh Day 136 run ID: $out" }
if (Get-Listener $PostgresPort) { throw "Port $PostgresPort is already in use." }
[IO.Directory]::CreateDirectory($runtime) | Out-Null

$checks = [System.Collections.Generic.List[object]]::new()
$postgresStarted = $false
$firstFailure = $null
$cleanup = [ordered]@{ attempted=$false; postgresStopped=$false; portReleased=$false; dataDirectoryRemoved=$false }

try {
  & $initdb -D $pgData -U pawmate -A trust --encoding=UTF8 --locale=C 1> (Join-Path $runtime 'initdb.stdout.log') 2> (Join-Path $runtime 'initdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "initdb failed: $LASTEXITCODE" }

  $startArgs = "-D `"$pgData`" -l `"$(Join-Path $runtime 'postgres.raw.log')`" -o `"-h 127.0.0.1 -p $PostgresPort`" -w start"
  $startProcess = Start-Process -FilePath $pgCtl -ArgumentList $startArgs -WorkingDirectory $runtime -RedirectStandardOutput (Join-Path $runtime 'pgctl-start.stdout.log') -RedirectStandardError (Join-Path $runtime 'pgctl-start.stderr.log') -WindowStyle Hidden -PassThru
  if (-not $startProcess.WaitForExit(30000)) { throw 'pg_ctl start exceeded 30 seconds.' }
  $startProcess.WaitForExit()
  $startProcess.Refresh()
  $listener = Get-Listener $PostgresPort
  if (-not $listener) { throw 'PostgreSQL listener missing.' }
  $owned = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
  if (-not $owned -or $owned.ExecutablePath -notlike "$pgRoot*") { throw 'PostgreSQL process ownership mismatch.' }
  if ($owned.CommandLine.Replace('\','/') -notlike "*$($pgData.Replace('\','/'))*") { throw 'PostgreSQL data-directory ownership mismatch.' }
  $postgresStarted = $true
  # On Windows, Start-Process can expose a null ExitCode after a redirected
  # pg_ctl process has already exited. The live listener plus exact executable
  # and data-directory ownership above are the authoritative start oracle.
  if ($null -ne $startProcess.ExitCode -and $startProcess.ExitCode -ne 0) {
    throw "PostgreSQL start failed: exitCode=$($startProcess.ExitCode)"
  }

  & $createdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1> (Join-Path $runtime 'createdb.stdout.log') 2> (Join-Path $runtime 'createdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "createdb failed: $LASTEXITCODE" }

  $roleFixture = @'
CREATE ROLE anon NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE authenticated NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE service_role NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION BYPASSRLS;
CREATE ROLE pawmate_scheduler LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role, pawmate_scheduler;
ALTER DEFAULT PRIVILEGES FOR ROLE pawmate IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE pawmate IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE pawmate IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
'@
  $checks.Add((Invoke-Psql -Name 'role-fixture' -Sql $roleFixture))
  $checks.Add((Invoke-Psql -Name 'postgis' -Sql 'CREATE EXTENSION IF NOT EXISTS postgis;'))

  # Supabase's dashboard postgres role is CREATEROLE but not a real
  # superuser. Preserve the cloud failure as a counterfactual and prove that
  # the non-privileged ALTER clauses retained by the patch are accepted.
  $roleDdlFixture = @'
CREATE ROLE d136_cloud_executor
  NOLOGIN NOSUPERUSER NOCREATEDB CREATEROLE NOREPLICATION NOBYPASSRLS;
SET ROLE d136_cloud_executor;
CREATE ROLE d136_role_probe
  LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
RESET ROLE;
'@
  $checks.Add((Invoke-Psql -Name 'cloud-role-ddl-fixture' -Sql $roleDdlFixture))
  $checks.Add((Invoke-Psql -Name 'cloud-role-ddl-counterfactual-red' -Sql 'SET ROLE d136_cloud_executor; ALTER ROLE d136_role_probe NOSUPERUSER;' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'cloud-role-ddl-compatible-green' -Sql 'SET ROLE d136_cloud_executor; ALTER ROLE d136_role_probe LOGIN NOCREATEROLE; RESET ROLE;'))
  $checks.Add((Invoke-Psql -Name 'cloud-role-ddl-cleanup' -Sql 'DROP ROLE d136_role_probe; DROP ROLE d136_cloud_executor;'))

  $oldDb = $env:DATABASE_URL
  try {
    $env:DATABASE_URL = $dbUrl
    & $node $prisma db push --schema $schema --skip-generate 1> (Join-Path $runtime 'prisma.stdout.log') 2> (Join-Path $runtime 'prisma.stderr.log')
    $prismaExit = $LASTEXITCODE
  } finally { $env:DATABASE_URL = $oldDb }
  if ($prismaExit -ne 0) { throw "Prisma db push failed: $prismaExit" }

  $fixtureSql = @'
INSERT INTO public.users (id,email,display_name,auth_provider,email_verified,failed_login_attempts,created_at,updated_at)
VALUES ('00000000-0000-4000-8000-000000000136','d136-owner@pawmate.test','D136 Owner','email',true,0,now(),now());
INSERT INTO public.pets (id,user_id,name,species,gender,is_neutered,health_status,created_at,updated_at)
VALUES ('10000000-0000-4000-8000-000000000136','00000000-0000-4000-8000-000000000136','D136 Pet','dog','unknown',false,'healthy',now(),now());
INSERT INTO public.reminders (id,pet_id,created_by_user_id,title,reminder_at,next_trigger_at,repeat_rule,timezone,status,created_at,updated_at)
VALUES ('20000000-0000-4000-8000-000000000136','10000000-0000-4000-8000-000000000136','00000000-0000-4000-8000-000000000136','D136 Reminder',now()-interval '1 minute',now()-interval '1 minute','none','Asia/Bangkok','scheduled',now(),now());
'@
  $checks.Add((Invoke-Psql -Name 'seed' -Sql $fixtureSql))

  $dataFingerprintSql = @"
SELECT md5(jsonb_build_object(
    'users',(SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM users t),
    'pets',(SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM pets t),
    'reminders',(SELECT jsonb_agg(to_jsonb(t) ORDER BY id) FROM reminders t),
    'notifications',(SELECT COALESCE(jsonb_agg(to_jsonb(t) ORDER BY id),'[]'::jsonb) FROM notifications t)
)::text);
"@
  $grantFingerprintSql = @"
SELECT md5(COALESCE(jsonb_agg(to_jsonb(g) ORDER BY table_name,grantee,privilege_type),'[]'::jsonb)::text)
FROM information_schema.role_table_grants g
WHERE table_schema='public'
  AND grantee IN ('anon','authenticated','service_role','pawmate_scheduler')
  AND table_name = ANY (ARRAY[
    'users','notification_preferences','privacy_defaults','sessions','pets',
    'vets','vet_services','reviews','review_helpful_votes','review_reports',
    'health_records','reminders','notifications','rescue_case_drafts',
    'rescue_cases','rescue_case_private_locations','media_assets',
    'idempotency_records','outbox_events','media_upload_sessions',
    'rescue_comments','rescue_status_events','adoption_listings',
    'adoption_decisions','adoption_requests','adoption_chat_threads',
    'adoption_chat_participants','adoption_chat_messages'
  ]);
"@
  $grantDetailSql = @"
SELECT COALESCE(jsonb_agg(to_jsonb(g) ORDER BY table_name,grantee,privilege_type),'[]'::jsonb)::text
FROM information_schema.role_table_grants g
WHERE table_schema='public'
  AND grantee IN ('anon','authenticated','service_role','pawmate_scheduler')
  AND table_name = ANY (ARRAY[
    'users','notification_preferences','privacy_defaults','sessions','pets',
    'vets','vet_services','reviews','review_helpful_votes','review_reports',
    'health_records','reminders','notifications','rescue_case_drafts',
    'rescue_cases','rescue_case_private_locations','media_assets',
    'idempotency_records','outbox_events','media_upload_sessions',
    'rescue_comments','rescue_status_events','adoption_listings',
    'adoption_decisions','adoption_requests','adoption_chat_threads',
    'adoption_chat_participants','adoption_chat_messages'
  ]);
"@
  $baselineDataFingerprint = Get-Scalar $dataFingerprintSql
  $baselineGrantFingerprint = Get-Scalar $grantFingerprintSql
  $globalAclFingerprintSql = "SELECT md5(COALESCE(jsonb_agg(to_jsonb(d) ORDER BY defaclrole,defaclobjtype),'[]'::jsonb)::text) FROM pg_default_acl d WHERE defaclnamespace=0;"
  $baselineGlobalAclFingerprint = Get-Scalar $globalAclFingerprintSql
  [IO.File]::WriteAllText((Join-Path $out 'rollback-baseline-grants.json'), (Get-Scalar $grantDetailSql), [Text.UTF8Encoding]::new($false))

  $checks.Add((Invoke-Psql -Name 'counterfactual-anon-direct-read-red' -Sql 'SET ROLE anon; SELECT count(*) FROM public.users; RESET ROLE;'))

  $baselineDump = Join-Path $out 'rollback-baseline.sql'
  & $pgDump -h 127.0.0.1 -p $PostgresPort -U pawmate -d pawmate --format=plain --no-owner --create --clean --if-exists 1> $baselineDump 2> (Join-Path $runtime 'pg-dump.stderr.log')
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $baselineDump)) { throw 'Baseline rollback dump failed.' }

  $checks.Add((Invoke-Psql -Name 'day136-cloud-rollback-generator' -File $rollbackGenerator))
  $rollbackGeneratorText = Get-Content -LiteralPath (Join-Path $runtime 'day136-cloud-rollback-generator.stdout.log') -Raw
  if ($rollbackGeneratorText -notmatch 'baseline_fingerprint' -or $rollbackGeneratorText -notmatch 'DAY136_CLOUD_ROLLBACK_PASS') {
    throw 'Day 136 cloud rollback generator output is incomplete.'
  }

  $checks.Add((Invoke-Psql -Name 'day136-forward' -File $patch))
  $checks.Add((Invoke-Psql -Name 'day136-postflight' -File $postflight))
  $postflightText = Get-Content -LiteralPath (Join-Path $runtime 'day136-postflight.stdout.log') -Raw
  if ($postflightText -notmatch '"status"\s*:\s*"PASS"') { throw 'Day 136 postflight did not report PASS.' }

  if ($FutureFunctionDefaultsProbe) {
    if ($FutureFunctionDefaultPatchPath) {
      $checks.Add((Invoke-Psql -Name 'future-function-default-patch' -File ([IO.Path]::GetFullPath($FutureFunctionDefaultPatchPath))))
    }
    # Harmless future RPC on the disposable clone only. No cloud object is
    # created. Verify the migration's advertised future-function protection.
    $futureFunctionSql = @'
BEGIN;
CREATE FUNCTION public.d136_future_rpc_probe() RETURNS integer
  LANGUAGE sql SECURITY INVOKER AS 'SELECT 1';
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM unnest(ARRAY['anon','authenticated','service_role',
    'pawmate_runtime','pawmate_scheduler','pawmate_reminder_worker']) r(role_name)
    WHERE has_function_privilege(r.role_name,'public.d136_future_rpc_probe()','EXECUTE')) THEN
    RAISE EXCEPTION 'D136_FUTURE_FUNCTION_PUBLIC_EXECUTE_EXPOSED';
  END IF;
END $$;
ROLLBACK;
'@
    $checks.Add((Invoke-Psql -Name 'future-function-defaults' -Sql $futureFunctionSql))
    if ($FutureFunctionDefaultRollbackPath) {
      $checks.Add((Invoke-Psql -Name 'future-function-default-rollback' -File ([IO.Path]::GetFullPath($FutureFunctionDefaultRollbackPath))))
      if ((Get-Scalar $globalAclFingerprintSql) -ne $baselineGlobalAclFingerprint) {
        throw 'Immediate global default ACL rollback fingerprint mismatch.'
      }
    }
  }

  # Exercise the exact net-zero cloud probe on the disposable clone. Supabase's
  # dashboard role already has these ADMIN TRUE / SET FALSE memberships; the
  # local bootstrap role needs an equivalent fixture that is revoked after the
  # probe so the original rollback fingerprint remains exact.
  $checks.Add((Invoke-Psql -Name 'cloud-probe-membership-fixture' -Sql 'GRANT pawmate_runtime TO pawmate WITH ADMIN TRUE, INHERIT FALSE, SET FALSE; GRANT pawmate_scheduler TO pawmate WITH ADMIN TRUE, INHERIT FALSE, SET FALSE;'))
  $checks.Add((Invoke-Psql -Name 'cloud-direct-role-probe' -File $cloudDirectRoleProbe))
  $cloudProbeText = Get-Content -LiteralPath (Join-Path $runtime 'cloud-direct-role-probe.stdout.log') -Raw
  if ($cloudProbeText -notmatch 'DAY136_CLOUD_DIRECT_ROLE_PROBE' -or $cloudProbeText -notmatch '"status"\s*:\s*"PASS"') {
    throw 'Day 136 cloud direct-role probe did not report PASS.'
  }
  $checks.Add((Invoke-Psql -Name 'cloud-probe-membership-cleanup' -Sql 'REVOKE pawmate_runtime FROM pawmate; REVOKE pawmate_scheduler FROM pawmate;'))

  # Counterfactual: an omitted runtime RLS policy must make the seeded row
  # inaccessible. A fresh connection rolls this mutation back on the expected
  # exception; the GREEN check then proves the fixture is reachable again.
  $policyRed = @'
BEGIN;
DROP POLICY day136_runtime_all_users ON public.users;
SET LOCAL ROLE pawmate_runtime;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id='00000000-0000-4000-8000-000000000136') THEN
    RAISE EXCEPTION 'D136_POLICY_OMISSION_DETECTED';
  END IF;
END $$;
ROLLBACK;
'@
  $checks.Add((Invoke-Psql -Name 'runtime-policy-omission-red' -Sql $policyRed -ExpectFailure))
  if ((Get-Content (Join-Path $runtime 'runtime-policy-omission-red.stderr.log') -Raw) -notmatch 'D136_POLICY_OMISSION_DETECTED') {
    throw 'RLS counterfactual failed for an unrelated reason.'
  }
  $policyGreen = @'
SET ROLE pawmate_runtime;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.users WHERE id='00000000-0000-4000-8000-000000000136') THEN
    RAISE EXCEPTION 'D136_POLICY_OMISSION_DETECTED';
  END IF;
END $$;
RESET ROLE;
'@
  $checks.Add((Invoke-Psql -Name 'runtime-policy-restored-green' -Sql $policyGreen))

  $checks.Add((Invoke-Psql -Name 'anon-read-denied-green' -Sql 'SET ROLE anon; SELECT count(*) FROM public.users;' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'authenticated-read-denied-green' -Sql 'SET ROLE authenticated; SELECT count(*) FROM public.users;' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'service-role-read-denied-green' -Sql 'SET ROLE service_role; SELECT count(*) FROM public.users;' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'runtime-normal-dml-green' -Sql "SET ROLE pawmate_runtime; SELECT count(*) FROM public.users; UPDATE public.reminders SET updated_at=now() WHERE id='20000000-0000-4000-8000-000000000136'; RESET ROLE;"))
  $checks.Add((Invoke-Psql -Name 'runtime-ddl-denied-green' -Sql 'SET ROLE pawmate_runtime; CREATE TABLE public.d136_forbidden(id int);' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'runtime-truncate-denied-green' -Sql 'SET ROLE pawmate_runtime; TRUNCATE public.users;' -ExpectFailure))

  $workerSql = @'
SET ROLE pawmate_scheduler;
SET ROLE pawmate_reminder_worker;
SELECT count(*) FROM public.reminders;
UPDATE public.reminders SET updated_at=now() WHERE id='20000000-0000-4000-8000-000000000136';
INSERT INTO public.notifications (id,user_id,pet_id,reminder_id,type,title,body,created_at)
VALUES ('30000000-0000-4000-8000-000000000136','00000000-0000-4000-8000-000000000136','10000000-0000-4000-8000-000000000136','20000000-0000-4000-8000-000000000136','reminder','D136','D136 worker proof',now());
SELECT count(*) FROM public.notifications WHERE id='30000000-0000-4000-8000-000000000136';
RESET ROLE;
'@
  $checks.Add((Invoke-Psql -Name 'worker-normal-path-green' -Sql $workerSql))
  $checks.Add((Invoke-Psql -Name 'worker-users-denied-green' -Sql 'SET ROLE pawmate_scheduler; SELECT count(*) FROM public.users;' -ExpectFailure))
  $checks.Add((Invoke-Psql -Name 'worker-delete-denied-green' -Sql 'SET ROLE pawmate_scheduler; DELETE FROM public.reminders;' -ExpectFailure))

  # Exact clone rollback: remove cluster-level roles introduced by the patch,
  # recreate the disposable database, and replay the pre-change SQL snapshot.
  $checks.Add((Invoke-Psql -Name 'rollback-disconnect' -Database 'postgres' -Sql "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='pawmate' AND pid<>pg_backend_pid();"))
  & $dropdb -h 127.0.0.1 -p $PostgresPort -U pawmate pawmate 1> (Join-Path $runtime 'dropdb.stdout.log') 2> (Join-Path $runtime 'dropdb.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "dropdb failed: $LASTEXITCODE" }
  $roleRollback = 'REVOKE pawmate_reminder_worker FROM pawmate_scheduler; DROP ROLE pawmate_runtime; DROP ROLE pawmate_reminder_worker;'
  $checks.Add((Invoke-Psql -Name 'rollback-roles' -Database 'postgres' -Sql $roleRollback))
  & $psql -h 127.0.0.1 -p $PostgresPort -U pawmate -d postgres -v ON_ERROR_STOP=1 -f $baselineDump 1> (Join-Path $runtime 'rollback-restore.stdout.log') 2> (Join-Path $runtime 'rollback-restore.stderr.log')
  if ($LASTEXITCODE -ne 0) { throw "rollback restore failed: $LASTEXITCODE" }

  $restoredDataFingerprint = Get-Scalar $dataFingerprintSql
  $restoredGrantFingerprint = Get-Scalar $grantFingerprintSql
  $restoredGlobalAclFingerprint = Get-Scalar $globalAclFingerprintSql
  [IO.File]::WriteAllText((Join-Path $out 'rollback-restored-grants.json'), (Get-Scalar $grantDetailSql), [Text.UTF8Encoding]::new($false))
  $rollbackFingerprintProof = [ordered]@{
    baselineData = $baselineDataFingerprint
    restoredData = $restoredDataFingerprint
    baselineGrants = $baselineGrantFingerprint
    restoredGrants = $restoredGrantFingerprint
    baselineGlobalAcl = $baselineGlobalAclFingerprint
    restoredGlobalAcl = $restoredGlobalAclFingerprint
  }
  Write-JsonUtf8 (Join-Path $out 'rollback-fingerprint-proof.json') $rollbackFingerprintProof
  if ($restoredDataFingerprint -ne $baselineDataFingerprint -or $restoredGrantFingerprint -ne $baselineGrantFingerprint -or $restoredGlobalAclFingerprint -ne $baselineGlobalAclFingerprint) {
    throw "Rollback fingerprint mismatch data=$baselineDataFingerprint/$restoredDataFingerprint grants=$baselineGrantFingerprint/$restoredGrantFingerprint"
  }
  $runtimeRoleCount = [int](Get-Scalar "SELECT count(*) FROM pg_roles WHERE rolname IN ('pawmate_runtime','pawmate_reminder_worker');")
  if ($runtimeRoleCount -ne 0) { throw 'Rollback left Day 136 roles behind.' }

  $result = [ordered]@{
    runId = $RunId
    startedAt = $started
    completedAt = (Get-Date).ToString('o')
    verdict = 'PASS'
    environment = 'run_owned_disposable_postgresql'
    port = $PostgresPort
    counterfactual = 'anon direct read succeeds before patch and is denied after patch'
    postflight = 'PASS'
    cloudRollbackGenerator = 'PASS'
    forwardChecks = $checks
    rollback = [ordered]@{
      kind = 'exact_prechange_plain_sql_snapshot_restore_on_clone'
      baselineSha256 = (Get-FileHash $baselineDump -Algorithm SHA256).Hash.ToLowerInvariant()
      baselineDataFingerprint = $baselineDataFingerprint
      restoredDataFingerprint = $restoredDataFingerprint
      baselineGrantFingerprint = $baselineGrantFingerprint
      restoredGrantFingerprint = $restoredGrantFingerprint
      introducedRolesRemoved = $true
      baselineGlobalAclFingerprint = $baselineGlobalAclFingerprint
      restoredGlobalAclFingerprint = $restoredGlobalAclFingerprint
    }
  }
  Write-JsonUtf8 (Join-Path $out 'local-role-migration-result.json') $result
} catch {
  $firstFailure = [ordered]@{
    capturedAt = (Get-Date).ToString('o')
    type = $_.Exception.GetType().FullName
    message = $_.Exception.Message
    stack = $_.ScriptStackTrace
  }
  Write-JsonUtf8 (Join-Path $out 'first-failure.json') ([ordered]@{ runId=$RunId; verdict='FAIL'; failure=$firstFailure; checks=$checks })
} finally {
  $cleanup.attempted = $true
  try {
    if ($postgresStarted) {
      $listener = Get-Listener $PostgresPort
      if ($listener) {
        $owner = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
        if (-not $owner -or $owner.ExecutablePath -notlike "$pgRoot*" -or $owner.CommandLine.Replace('\','/') -notlike "*$($pgData.Replace('\','/'))*") {
          throw 'Refusing to stop an unowned PostgreSQL process.'
        }
      }
      $stopArgs = "-D `"$pgData`" -m fast -w stop"
      $stopProcess = Start-Process -FilePath $pgCtl -ArgumentList $stopArgs -WorkingDirectory $runtime -RedirectStandardOutput (Join-Path $runtime 'pgctl-stop.stdout.log') -RedirectStandardError (Join-Path $runtime 'pgctl-stop.stderr.log') -WindowStyle Hidden -PassThru
      if (-not $stopProcess.WaitForExit(30000)) { throw 'pg_ctl stop exceeded 30 seconds.' }
      $stopProcess.WaitForExit()
      $stopProcess.Refresh()
      if ($null -ne $stopProcess.ExitCode -and $stopProcess.ExitCode -ne 0) { throw "pg_ctl stop failed: exitCode=$($stopProcess.ExitCode)" }
      if (-not (Wait-PortFree $PostgresPort)) { throw 'PostgreSQL listener remained after pg_ctl stop.' }
    }
    $cleanup.postgresStopped = $true
    $cleanup.portReleased = Wait-PortFree $PostgresPort
  } catch {
    $cleanup.postgresStopped = $false
    $cleanup.portReleased = -not [bool](Get-Listener $PostgresPort)
  }
  try {
    if ($cleanup.postgresStopped -and (Test-Path -LiteralPath $pgData)) {
      $resolved = [IO.Path]::GetFullPath($pgData)
      $allowed = [IO.Path]::GetFullPath($runtime)
      if (-not $resolved.StartsWith("$allowed\", [StringComparison]::OrdinalIgnoreCase)) { throw 'Cleanup path escaped run root.' }
      Remove-Item -LiteralPath $pgData -Recurse -Force
    }
    $cleanup.dataDirectoryRemoved = -not (Test-Path -LiteralPath $pgData)
  } catch { $cleanup.dataDirectoryRemoved = $false }
  Write-JsonUtf8 (Join-Path $out 'cleanup.json') $cleanup
}

if ($firstFailure) { exit 1 }
if (-not ($cleanup.postgresStopped -and $cleanup.portReleased -and $cleanup.dataDirectoryRemoved)) { exit 2 }
exit 0
