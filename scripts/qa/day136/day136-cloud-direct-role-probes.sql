-- Day 136 cloud direct-role probe.
--
-- Safety contract:
-- - no application row is created, updated, or deleted;
-- - the dashboard executor must already hold ADMIN TRUE / SET FALSE membership;
-- - SET TRUE is temporary and restored to SET FALSE before COMMIT;
-- - every allow/deny observation is captured in a session-local temporary table;
-- - any unexpected result aborts the transaction, so membership changes roll back.

DROP TABLE IF EXISTS pg_temp.day136_direct_role_results;
CREATE TEMP TABLE day136_direct_role_results (
  probe_id text PRIMARY KEY,
  expected text NOT NULL,
  actual text NOT NULL,
  verdict text NOT NULL CHECK (verdict IN ('PASS', 'FAIL'))
) ON COMMIT PRESERVE ROWS;

GRANT SELECT, INSERT ON TABLE pg_temp.day136_direct_role_results
  TO pawmate_runtime, pawmate_scheduler, pawmate_reminder_worker;

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $precondition$
DECLARE
  executor_oid oid := (SELECT oid FROM pg_roles WHERE rolname = session_user);
  invalid_memberships text;
BEGIN
  IF session_user <> current_user THEN
    RAISE EXCEPTION 'Day 136 probe requires current_user=session_user';
  END IF;

  SELECT string_agg(role_name, ', ' ORDER BY role_name)
  INTO invalid_memberships
  FROM (
    SELECT required.role_name
    FROM (VALUES ('pawmate_runtime'), ('pawmate_scheduler')) AS required(role_name)
    LEFT JOIN pg_roles role ON role.rolname = required.role_name
    LEFT JOIN pg_auth_members membership
      ON membership.roleid = role.oid
     AND membership.member = executor_oid
    WHERE role.oid IS NULL
       OR membership.member IS NULL
       OR NOT membership.admin_option
       OR membership.set_option
  ) invalid;

  IF invalid_memberships IS NOT NULL THEN
    RAISE EXCEPTION
      'Day 136 executor membership precondition failed for: %',
      invalid_memberships;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM pg_class relation
    JOIN pg_namespace namespace ON namespace.oid = relation.relnamespace
    WHERE namespace.nspname = 'public'
      AND relation.relname = 'd136_forbidden_probe'
  ) THEN
    RAISE EXCEPTION 'Refusing to run: public.d136_forbidden_probe already exists';
  END IF;
END
$precondition$;

-- Preserve every membership option explicitly. The managed PostgreSQL 17
-- executor applies the default INHERIT TRUE when an option is omitted.
GRANT pawmate_runtime TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE;
GRANT pawmate_scheduler TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE;

SET LOCAL ROLE pawmate_runtime;

INSERT INTO pg_temp.day136_direct_role_results
SELECT
  'runtime_select_users',
  'ALLOW',
  'rows=' || count(*)::text,
  'PASS'
FROM public.users;

WITH updated AS (
  UPDATE public.reminders
  SET updated_at = updated_at
  WHERE false
  RETURNING 1
)
INSERT INTO pg_temp.day136_direct_role_results
SELECT
  'runtime_update_noop',
  'ALLOW_WITH_ZERO_APPLICATION_ROWS',
  'rows=' || count(*)::text,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM updated;

DO $runtime_denials$
DECLARE
  denied boolean;
BEGIN
  denied := false;
  BEGIN
    EXECUTE 'CREATE TABLE public.d136_forbidden_probe(id integer)';
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Runtime unexpectedly created a public table';
  END IF;
  INSERT INTO pg_temp.day136_direct_role_results
  VALUES ('runtime_create_table', 'DENY_42501', 'DENY_42501', 'PASS');

  denied := false;
  BEGIN
    EXECUTE 'TRUNCATE TABLE public.users';
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Runtime unexpectedly truncated public.users';
  END IF;
  INSERT INTO pg_temp.day136_direct_role_results
  VALUES ('runtime_truncate_users', 'DENY_42501', 'DENY_42501', 'PASS');
END
$runtime_denials$;

RESET ROLE;

-- Prove the real scheduler-to-worker SET chain. The membership intentionally
-- does not inherit privileges; the job credential must activate the worker role.
SET LOCAL ROLE pawmate_scheduler;
SET LOCAL ROLE pawmate_reminder_worker;

INSERT INTO pg_temp.day136_direct_role_results
SELECT
  'worker_select_reminders',
  'ALLOW',
  'rows=' || count(*)::text,
  'PASS'
FROM public.reminders;

WITH updated AS (
  UPDATE public.reminders
  SET updated_at = updated_at
  WHERE false
  RETURNING 1
)
INSERT INTO pg_temp.day136_direct_role_results
SELECT
  'worker_update_noop',
  'ALLOW_WITH_ZERO_APPLICATION_ROWS',
  'rows=' || count(*)::text,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM updated;

WITH inserted AS (
  INSERT INTO public.notifications (
    id, user_id, type, title, body, created_at
  )
  SELECT
    '00000000-0000-4000-8000-000000000136'::uuid,
    '00000000-0000-4000-8000-000000000136'::uuid,
    'reminder',
    'D136 privilege probe',
    'No application row is inserted',
    now()
  WHERE false
  RETURNING 1
)
INSERT INTO pg_temp.day136_direct_role_results
SELECT
  'worker_insert_notification_noop',
  'ALLOW_WITH_ZERO_APPLICATION_ROWS',
  'rows=' || count(*)::text,
  CASE WHEN count(*) = 0 THEN 'PASS' ELSE 'FAIL' END
FROM inserted;

DO $worker_denials$
DECLARE
  denied boolean;
BEGIN
  denied := false;
  BEGIN
    PERFORM count(*) FROM public.users;
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Worker unexpectedly read public.users';
  END IF;
  INSERT INTO pg_temp.day136_direct_role_results
  VALUES ('worker_select_users', 'DENY_42501', 'DENY_42501', 'PASS');

  denied := false;
  BEGIN
    DELETE FROM public.reminders WHERE false;
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Worker unexpectedly obtained DELETE on public.reminders';
  END IF;
  INSERT INTO pg_temp.day136_direct_role_results
  VALUES ('worker_delete_reminders', 'DENY_42501', 'DENY_42501', 'PASS');
END
$worker_denials$;

RESET ROLE;

-- Restore the exact pre-probe membership tuple explicitly.
GRANT pawmate_runtime TO CURRENT_USER
  WITH INHERIT FALSE, SET FALSE;
GRANT pawmate_scheduler TO CURRENT_USER
  WITH INHERIT FALSE, SET FALSE;

DO $postcondition$
DECLARE
  executor_oid oid := (SELECT oid FROM pg_roles WHERE rolname = session_user);
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_auth_members membership
    JOIN pg_roles role ON role.oid = membership.roleid
    WHERE membership.member = executor_oid
      AND role.rolname IN ('pawmate_runtime', 'pawmate_scheduler')
      AND (
        NOT membership.admin_option
        OR membership.inherit_option
        OR membership.set_option
      )
  ) THEN
    RAISE EXCEPTION 'Day 136 membership restore postcondition failed';
  END IF;
END
$postcondition$;

COMMIT;

WITH membership_state AS (
  SELECT
    role.rolname AS role_name,
    membership.admin_option,
    membership.inherit_option,
    membership.set_option
  FROM pg_auth_members membership
  JOIN pg_roles role ON role.oid = membership.roleid
  JOIN pg_roles member ON member.oid = membership.member
  WHERE member.rolname = session_user
    AND role.rolname IN ('pawmate_runtime', 'pawmate_scheduler')
), probe_summary AS (
  SELECT
    count(*) AS probe_count,
    count(*) FILTER (WHERE verdict = 'PASS') AS passed_count,
    jsonb_agg(to_jsonb(result) ORDER BY probe_id) AS probes
  FROM pg_temp.day136_direct_role_results result
)
SELECT jsonb_build_object(
  'marker', 'DAY136_CLOUD_DIRECT_ROLE_PROBE',
  'status', CASE
    WHEN probe_count = 9
      AND passed_count = 9
      AND (SELECT count(*) FROM membership_state) = 2
      AND NOT EXISTS (
        SELECT 1 FROM membership_state
        WHERE NOT admin_option OR inherit_option OR set_option
      )
      AND to_regclass('public.d136_forbidden_probe') IS NULL
    THEN 'PASS'
    ELSE 'FAIL'
  END,
  'application_rows_mutated', 0,
  'probe_count', probe_count,
  'passed_count', passed_count,
  'probes', probes,
  'membership_restored', (
    SELECT jsonb_agg(to_jsonb(state) ORDER BY role_name)
    FROM membership_state state
  ),
  'forbidden_probe_table_absent',
    to_regclass('public.d136_forbidden_probe') IS NULL
) AS day136_cloud_direct_role_probe
FROM probe_summary;

DROP TABLE pg_temp.day136_direct_role_results;
