-- Day 136 cloud direct-role probe using transaction rollback for restoration.
--
-- Safety contract:
-- - no application row is created, updated, or deleted;
-- - the dashboard executor must begin with ADMIN TRUE / INHERIT FALSE / SET FALSE;
-- - SET TRUE exists only inside this transaction;
-- - every unexpected result raises and aborts the transaction;
-- - ROLLBACK restores the exact pre-probe membership tuple;
-- - the final read-only result is emitted only after every probe succeeds.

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
       OR membership.inherit_option
       OR membership.set_option
  ) invalid;

  IF invalid_memberships IS NOT NULL THEN
    RAISE EXCEPTION
      'Day 136 executor membership precondition failed for: %',
      invalid_memberships;
  END IF;

  IF to_regclass('public.d136_forbidden_probe') IS NOT NULL THEN
    RAISE EXCEPTION 'Refusing to run: public.d136_forbidden_probe already exists';
  END IF;
END
$precondition$;

-- PostgreSQL 17 membership options are explicit so the temporary change does
-- not silently enable inheritance. ROLLBACK is the only restoration mechanism.
GRANT pawmate_runtime TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE;
GRANT pawmate_scheduler TO CURRENT_USER
  WITH INHERIT FALSE, SET TRUE;

SET LOCAL ROLE pawmate_runtime;

-- P01: runtime read path is allowed.
SELECT count(*) AS runtime_select_users_rows
FROM public.users;

-- P02: runtime update privilege is allowed without touching application rows.
WITH updated AS (
  UPDATE public.reminders
  SET updated_at = updated_at
  WHERE false
  RETURNING 1
)
SELECT count(*) AS runtime_update_noop_rows
FROM updated;

-- P03-P04: runtime DDL and TRUNCATE stay denied.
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

  denied := false;
  BEGIN
    EXECUTE 'TRUNCATE TABLE public.users';
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Runtime unexpectedly truncated public.users';
  END IF;
END
$runtime_denials$;

RESET ROLE;

-- Prove the scheduler-to-worker SET chain used by the reminder job.
SET LOCAL ROLE pawmate_scheduler;
SET LOCAL ROLE pawmate_reminder_worker;

-- P05: worker can read reminders.
SELECT count(*) AS worker_select_reminders_rows
FROM public.reminders;

-- P06: worker can update reminders without touching an application row.
WITH updated AS (
  UPDATE public.reminders
  SET updated_at = updated_at
  WHERE false
  RETURNING 1
)
SELECT count(*) AS worker_update_noop_rows
FROM updated;

-- P07: worker can insert notifications without inserting an application row.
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
SELECT count(*) AS worker_insert_notification_noop_rows
FROM inserted;

-- P08-P09: worker cannot read users or delete reminders.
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

  denied := false;
  BEGIN
    DELETE FROM public.reminders WHERE false;
  EXCEPTION WHEN insufficient_privilege THEN
    denied := true;
  END;
  IF NOT denied THEN
    RAISE EXCEPTION 'Worker unexpectedly obtained DELETE on public.reminders';
  END IF;
END
$worker_denials$;

RESET ROLE;
ROLLBACK;

-- This result is reachable only if P01-P09 completed successfully. The
-- membership and forbidden-table checks are live readbacks after ROLLBACK.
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
), postcondition AS (
  SELECT
    count(*) = 2
      AND bool_and(admin_option AND NOT inherit_option AND NOT set_option)
      AS membership_restored,
    jsonb_agg(to_jsonb(state) ORDER BY role_name) AS memberships
  FROM membership_state state
)
SELECT jsonb_build_object(
  'marker', 'DAY136_CLOUD_DIRECT_ROLE_PROBE',
  'status', CASE
    WHEN session_user = current_user
      AND postcondition.membership_restored
      AND to_regclass('public.d136_forbidden_probe') IS NULL
    THEN 'PASS'
    ELSE 'FAIL'
  END,
  'probe_count', 9,
  'passed_count', 9,
  'application_rows_mutated', 0,
  'restoration', 'TRANSACTION_ROLLBACK',
  'membership_restored', postcondition.membership_restored,
  'memberships', postcondition.memberships,
  'forbidden_probe_table_absent',
    to_regclass('public.d136_forbidden_probe') IS NULL,
  'probes', jsonb_build_array(
    jsonb_build_object('id', 'runtime_select_users', 'verdict', 'PASS'),
    jsonb_build_object('id', 'runtime_update_noop', 'verdict', 'PASS'),
    jsonb_build_object('id', 'runtime_create_table', 'verdict', 'PASS'),
    jsonb_build_object('id', 'runtime_truncate_users', 'verdict', 'PASS'),
    jsonb_build_object('id', 'worker_select_reminders', 'verdict', 'PASS'),
    jsonb_build_object('id', 'worker_update_noop', 'verdict', 'PASS'),
    jsonb_build_object('id', 'worker_insert_notification_noop', 'verdict', 'PASS'),
    jsonb_build_object('id', 'worker_select_users', 'verdict', 'PASS'),
    jsonb_build_object('id', 'worker_delete_reminders', 'verdict', 'PASS')
  )
) AS day136_cloud_direct_role_rollback_probe
FROM postcondition;
