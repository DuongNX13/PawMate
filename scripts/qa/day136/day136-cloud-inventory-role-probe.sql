-- Day 136: execute all 28 table x 6 effective role x 4 DML controls.
-- SELECT and DML use WHERE false; no application row or value is exported.
-- Temporary SET memberships and the result GUC are rolled back, not committed.
-- Run the separate membership/postflight readback after this complete batch.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $precondition$
DECLARE
  invalid_count integer;
BEGIN
  IF session_user <> current_user THEN
    RAISE EXCEPTION 'Requires current_user=session_user';
  END IF;
  SELECT count(*) INTO invalid_count
  FROM (VALUES ('pawmate_runtime'), ('pawmate_scheduler')) required(role_name)
  LEFT JOIN pg_roles r ON r.rolname = required.role_name
  LEFT JOIN pg_auth_members m ON m.roleid = r.oid
    AND m.member = (SELECT oid FROM pg_roles WHERE rolname = session_user)
  WHERE m.member IS NULL OR NOT m.admin_option OR m.inherit_option OR m.set_option;
  IF invalid_count <> 0 THEN
    RAISE EXCEPTION 'Membership baseline must be ADMIN TRUE / INHERIT FALSE / SET FALSE';
  END IF;
  -- The live scheduler has NOINHERIT. It deliberately has no direct DML;
  -- job rights are obtained only by explicitly SET ROLE reminder_worker.
  IF pg_has_role('pawmate_scheduler','pawmate_reminder_worker','USAGE')
    OR NOT pg_has_role('pawmate_scheduler','pawmate_reminder_worker','SET') THEN
    RAISE EXCEPTION 'Scheduler must require explicit SET ROLE worker';
  END IF;
END
$precondition$;

GRANT pawmate_runtime TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;
GRANT pawmate_scheduler TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;

DO $matrix$
DECLARE
  table_names constant text[] := ARRAY[
    'users','notification_preferences','privacy_defaults','sessions','pets',
    'vets','vet_services','reviews','review_helpful_votes','review_reports',
    'health_records','reminders','notifications','rescue_case_drafts',
    'rescue_cases','rescue_case_private_locations','media_assets',
    'idempotency_records','outbox_events','media_upload_sessions',
    'rescue_comments','rescue_status_events','adoption_listings',
    'adoption_decisions','adoption_requests','adoption_chat_threads',
    'adoption_chat_participants','adoption_chat_messages'
  ];
  role_name text;
  table_name text;
  operation text;
  column_name text;
  sql_text text;
  expected_allow boolean;
  actual_allow boolean;
  actual_state text;
  affected bigint;
  results jsonb := '[]'::jsonb;
  policy_count integer := 0;
BEGIN
  -- Bind the denominator to the live inventory, not just a copied array.
  IF (SELECT count(*) FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relkind IN ('r','p')
        AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.classid='pg_class'::regclass
          AND d.objid=c.oid AND d.deptype='e')) <> cardinality(table_names) THEN
    RAISE EXCEPTION 'Application table inventory drift';
  END IF;
  FOREACH table_name IN ARRAY table_names LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
      WHERE n.nspname='public' AND c.relname=table_name AND c.relrowsecurity) THEN
      RAISE EXCEPTION 'RLS missing on %', table_name;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_policies p WHERE p.schemaname='public'
      AND p.tablename=table_name AND p.policyname='day136_runtime_all_'||table_name
      AND p.cmd='ALL' AND p.roles=ARRAY['pawmate_runtime']::name[]
      AND p.qual='true' AND p.with_check='true') THEN
      RAISE EXCEPTION 'Runtime policy mismatch on %', table_name;
    END IF;
    policy_count := policy_count + 1;
  END LOOP;

  FOREACH role_name IN ARRAY ARRAY[
    'anon','authenticated','service_role','pawmate_runtime',
    'pawmate_scheduler','pawmate_reminder_worker'
  ] LOOP
    EXECUTE 'RESET ROLE';
    IF role_name='pawmate_reminder_worker' THEN
      EXECUTE 'SET LOCAL ROLE pawmate_scheduler';
    END IF;
    EXECUTE format('SET LOCAL ROLE %I', role_name);
    IF current_user <> role_name THEN RAISE EXCEPTION 'Effective role mismatch'; END IF;
    FOREACH table_name IN ARRAY table_names LOOP
      SELECT a.attname INTO column_name FROM pg_attribute a
      WHERE a.attrelid=to_regclass(format('public.%I',table_name))
        AND a.attnum>0 AND NOT a.attisdropped AND a.attgenerated=''
        AND a.attidentity='' ORDER BY a.attnum LIMIT 1;
      IF column_name IS NULL THEN RAISE EXCEPTION 'No DML column for %',table_name; END IF;
      FOREACH operation IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE'] LOOP
        expected_allow := role_name='pawmate_runtime' OR
          (role_name='pawmate_reminder_worker' AND
            ((table_name='reminders' AND operation IN ('SELECT','UPDATE')) OR
             (table_name='notifications' AND operation IN ('SELECT','INSERT','UPDATE'))));
        sql_text := CASE operation
          WHEN 'SELECT' THEN format('SELECT 1 FROM public.%I WHERE false',table_name)
          WHEN 'INSERT' THEN format('INSERT INTO public.%I (%I) SELECT NULL WHERE false',table_name,column_name)
          WHEN 'UPDATE' THEN format('UPDATE public.%I SET %I=%I WHERE false',table_name,column_name,column_name)
          WHEN 'DELETE' THEN format('DELETE FROM public.%I WHERE false',table_name)
        END;
        actual_allow := false;
        actual_state := '00000';
        affected := 0;
        BEGIN
          EXECUTE sql_text;
          GET DIAGNOSTICS affected = ROW_COUNT;
          actual_allow := true;
        EXCEPTION WHEN insufficient_privilege THEN
          actual_state := SQLSTATE;
        END;
        IF actual_allow <> expected_allow OR affected <> 0 THEN
          RAISE EXCEPTION 'Role matrix mismatch %.% % expected_allow=% actual_allow=% rows=%',
            role_name,table_name,operation,expected_allow,actual_allow,affected;
        END IF;
        results := results || jsonb_build_array(jsonb_build_object(
          'id',role_name||':'||table_name||':'||operation,
          'role',current_user,'table',table_name,'operation',operation,
          'expected',CASE WHEN expected_allow THEN 'ALLOW' ELSE 'DENY' END,
          'actual_sqlstate',actual_state,'affected_rows',affected,'verdict','PASS'));
      END LOOP;
    END LOOP;
  END LOOP;
  EXECUTE 'RESET ROLE';
  IF jsonb_array_length(results)<>672 THEN RAISE EXCEPTION 'Matrix incomplete'; END IF;
  PERFORM set_config('day136.inventory_result',jsonb_build_object(
    'marker','DAY136_CLOUD_DIRECT_ROLE_PROBE_INVENTORY','status','PASS',
    'table_count',28,'role_count',6,'operation_count',4,'probe_count',672,
    'runtime_policy_count',policy_count,'application_rows_mutated',0,
    'results',results)::text,true);
END
$matrix$;

-- Actual per-control outcomes are returned before ROLLBACK.
SELECT current_setting('day136.inventory_result')::jsonb AS day136_inventory_role_proof;
ROLLBACK;
