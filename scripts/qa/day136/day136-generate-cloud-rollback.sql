-- Day 136 cloud rollback generator.
-- READ-ONLY: run this before the forward migration and retain the returned
-- rollback_sql plus baseline_fingerprint. The generated SQL restores only the
-- PawMate public-schema grants/default ACL touched by Day 136 and removes the
-- two roles/policies introduced by the patch. It does not read application rows.
WITH app_tables(table_name) AS (
  SELECT unnest(ARRAY[
    'users', 'notification_preferences', 'privacy_defaults', 'sessions',
    'pets', 'vets', 'vet_services', 'reviews', 'review_helpful_votes',
    'review_reports', 'health_records', 'reminders', 'notifications',
    'rescue_case_drafts', 'rescue_cases',
    'rescue_case_private_locations', 'media_assets',
    'idempotency_records', 'outbox_events', 'media_upload_sessions',
    'rescue_comments', 'rescue_status_events', 'adoption_listings',
    'adoption_decisions', 'adoption_requests', 'adoption_chat_threads',
    'adoption_chat_participants', 'adoption_chat_messages'
  ])
), target_grantees(grantee) AS (
  SELECT unnest(ARRAY[
    'PUBLIC', 'anon', 'authenticated', 'service_role', 'pawmate_scheduler'
  ])
), app_functions AS (
  SELECT p.oid, p.oid::regprocedure::text AS signature, p.proowner, p.proacl
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'public'
    AND NOT EXISTS (
      SELECT 1
      FROM pg_depend d
      JOIN pg_extension e ON e.oid = d.refobjid
      WHERE d.classid = 'pg_proc'::regclass
        AND d.objid = p.oid
        AND d.deptype = 'e'
    )
), app_sequences AS (
  SELECT c.oid, c.relname AS sequence_name, c.relowner, c.relacl
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'S'
), app_owners AS (
  SELECT DISTINCT pg_get_userbyid(c.relowner) AS owner_name
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  JOIN app_tables a ON a.table_name = c.relname
  WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
), baseline_table_grants AS (
  SELECT
    g.table_name,
    g.grantee,
    string_agg(g.privilege_type, ', ' ORDER BY g.privilege_type) AS privileges
  FROM information_schema.role_table_grants g
  JOIN app_tables a ON a.table_name = g.table_name
  JOIN target_grantees target ON target.grantee = g.grantee
  WHERE g.table_schema = 'public'
  GROUP BY g.table_name, g.grantee
), baseline_function_grants AS (
  SELECT
    fn_record.signature,
    CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(acl.grantee) END AS grantee,
    string_agg(acl.privilege_type, ', ' ORDER BY acl.privilege_type) AS privileges
  FROM app_functions fn_record
  CROSS JOIN LATERAL aclexplode(
    COALESCE(fn_record.proacl, acldefault('f', fn_record.proowner))
  ) acl
  JOIN target_grantees target
    ON target.grantee = CASE
      WHEN acl.grantee = 0 THEN 'PUBLIC'
      ELSE pg_get_userbyid(acl.grantee)
    END
  GROUP BY fn_record.signature, acl.grantee
), baseline_sequence_grants AS (
  SELECT
    seq_record.sequence_name,
    CASE WHEN acl.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(acl.grantee) END AS grantee,
    string_agg(acl.privilege_type, ', ' ORDER BY acl.privilege_type) AS privileges
  FROM app_sequences seq_record
  CROSS JOIN LATERAL aclexplode(
    COALESCE(seq_record.relacl, acldefault('S', seq_record.relowner))
  ) acl
  JOIN target_grantees target
    ON target.grantee = CASE
      WHEN acl.grantee = 0 THEN 'PUBLIC'
      ELSE pg_get_userbyid(acl.grantee)
    END
  GROUP BY seq_record.sequence_name, acl.grantee
), baseline_default_acl AS (
  SELECT
    owner.rolname AS owner_name,
    acl.defaclobjtype AS object_type,
    CASE WHEN expanded.grantee = 0 THEN 'PUBLIC' ELSE pg_get_userbyid(expanded.grantee) END AS grantee,
    string_agg(expanded.privilege_type, ', ' ORDER BY expanded.privilege_type) AS privileges
  FROM pg_default_acl acl
  JOIN pg_roles owner ON owner.oid = acl.defaclrole
  JOIN pg_namespace namespace ON namespace.oid = acl.defaclnamespace
  JOIN app_owners app_owner ON app_owner.owner_name = owner.rolname
  CROSS JOIN LATERAL aclexplode(acl.defaclacl) expanded
  JOIN target_grantees target
    ON target.grantee = CASE
      WHEN expanded.grantee = 0 THEN 'PUBLIC'
      ELSE pg_get_userbyid(expanded.grantee)
    END
  WHERE namespace.nspname = 'public'
  GROUP BY owner.rolname, acl.defaclobjtype, expanded.grantee
), rollback_statements AS (
  SELECT 10::bigint AS ordinal, 'BEGIN;'::text AS statement
  UNION ALL SELECT 11, 'SET LOCAL lock_timeout = ''5s'';'
  UNION ALL SELECT 12, 'SET LOCAL statement_timeout = ''60s'';'
  UNION ALL
  SELECT
    100 + row_number() OVER (ORDER BY table_name),
    format(
      'DROP POLICY IF EXISTS %I ON public.%I;',
      'day136_runtime_all_' || table_name,
      table_name
    )
  FROM app_tables
  UNION ALL SELECT 200, 'DROP POLICY IF EXISTS day136_worker_select_reminders ON public.reminders;'
  UNION ALL SELECT 201, 'DROP POLICY IF EXISTS day136_worker_update_reminders ON public.reminders;'
  UNION ALL SELECT 202, 'DROP POLICY IF EXISTS day136_worker_select_notifications ON public.notifications;'
  UNION ALL SELECT 203, 'DROP POLICY IF EXISTS day136_worker_insert_notifications ON public.notifications;'
  UNION ALL SELECT 204, 'DROP POLICY IF EXISTS day136_worker_update_notifications ON public.notifications;'
  UNION ALL
  SELECT
    300 + row_number() OVER (ORDER BY app.table_name, role_name),
    format(
      'REVOKE ALL PRIVILEGES ON TABLE public.%I FROM %I;',
      app.table_name,
      role_name
    )
  FROM app_tables app
  CROSS JOIN unnest(ARRAY[
    'anon', 'authenticated', 'service_role', 'pawmate_scheduler',
    'pawmate_runtime', 'pawmate_reminder_worker'
  ]) AS role_names(role_name)
  UNION ALL
  SELECT
    500 + row_number() OVER (ORDER BY table_name, grantee),
    format(
      'GRANT %s ON TABLE public.%I TO %s;',
      privileges,
      table_name,
      CASE WHEN grantee = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(grantee) END
    )
  FROM baseline_table_grants
  UNION ALL
  SELECT
    700 + row_number() OVER (ORDER BY fn_record.signature, role_name),
    format(
      'REVOKE ALL PRIVILEGES ON FUNCTION %s FROM %s;',
      fn_record.signature,
      CASE WHEN role_name = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(role_name) END
    )
  FROM app_functions fn_record
  CROSS JOIN unnest(ARRAY[
    'PUBLIC', 'anon', 'authenticated', 'service_role', 'pawmate_scheduler',
    'pawmate_runtime', 'pawmate_reminder_worker'
  ]) AS role_names(role_name)
  UNION ALL
  SELECT
    900 + row_number() OVER (ORDER BY signature, grantee),
    format(
      'GRANT %s ON FUNCTION %s TO %s;',
      privileges,
      signature,
      CASE WHEN grantee = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(grantee) END
    )
  FROM baseline_function_grants
  UNION ALL
  SELECT
    1100 + row_number() OVER (ORDER BY seq_record.sequence_name, role_name),
    format(
      'REVOKE ALL PRIVILEGES ON SEQUENCE public.%I FROM %s;',
      seq_record.sequence_name,
      CASE WHEN role_name = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(role_name) END
    )
  FROM app_sequences seq_record
  CROSS JOIN unnest(ARRAY[
    'PUBLIC', 'anon', 'authenticated', 'service_role', 'pawmate_scheduler',
    'pawmate_runtime', 'pawmate_reminder_worker'
  ]) AS role_names(role_name)
  UNION ALL
  SELECT
    1300 + row_number() OVER (ORDER BY sequence_name, grantee),
    format(
      'GRANT %s ON SEQUENCE public.%I TO %s;',
      privileges,
      sequence_name,
      CASE WHEN grantee = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(grantee) END
    )
  FROM baseline_sequence_grants
  UNION ALL
  SELECT
    1500 + row_number() OVER (ORDER BY owner.owner_name, object_type, role_name),
    format(
      'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public REVOKE ALL ON %s FROM %s;',
      owner.owner_name,
      CASE object_type
        WHEN 'r' THEN 'TABLES'
        WHEN 'S' THEN 'SEQUENCES'
        WHEN 'f' THEN 'FUNCTIONS'
      END,
      CASE WHEN role_name = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(role_name) END
    )
  FROM app_owners owner
  CROSS JOIN unnest(ARRAY['r', 'S', 'f']) AS object_types(object_type)
  CROSS JOIN unnest(ARRAY[
    'PUBLIC', 'anon', 'authenticated', 'service_role', 'pawmate_scheduler',
    'pawmate_runtime', 'pawmate_reminder_worker'
  ]) AS role_names(role_name)
  UNION ALL
  SELECT
    1700 + row_number() OVER (ORDER BY owner_name, object_type, grantee),
    format(
      'ALTER DEFAULT PRIVILEGES FOR ROLE %I IN SCHEMA public GRANT %s ON %s TO %s;',
      owner_name,
      privileges,
      CASE object_type
        WHEN 'r' THEN 'TABLES'
        WHEN 'S' THEN 'SEQUENCES'
        WHEN 'f' THEN 'FUNCTIONS'
      END,
      CASE WHEN grantee = 'PUBLIC' THEN 'PUBLIC' ELSE quote_ident(grantee) END
    )
  FROM baseline_default_acl
  UNION ALL SELECT 1900, 'REVOKE USAGE, CREATE ON SCHEMA public FROM pawmate_runtime, pawmate_reminder_worker;'
  UNION ALL SELECT 1901, 'REVOKE pawmate_reminder_worker FROM pawmate_scheduler;'
  UNION ALL SELECT 1902, 'DROP ROLE pawmate_runtime;'
  UNION ALL SELECT 1903, 'DROP ROLE pawmate_reminder_worker;'
  UNION ALL SELECT 1990, 'COMMIT;'
  UNION ALL SELECT 1991, 'SELECT ''DAY136_CLOUD_ROLLBACK_PASS'' AS status;'
), baseline AS (
  SELECT jsonb_build_object(
    'table_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY table_name, grantee) FROM baseline_table_grants g), '[]'::jsonb),
    'function_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY signature, grantee) FROM baseline_function_grants g), '[]'::jsonb),
    'sequence_grants', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY sequence_name, grantee) FROM baseline_sequence_grants g), '[]'::jsonb),
    'default_acl', COALESCE((SELECT jsonb_agg(to_jsonb(g) ORDER BY owner_name, object_type, grantee) FROM baseline_default_acl g), '[]'::jsonb)
  ) AS value
)
SELECT jsonb_build_object(
  'captured_at', now(),
  'database', current_database(),
  'current_user', current_user,
  'baseline_fingerprint', md5((SELECT value::text FROM baseline)),
  'baseline', (SELECT value FROM baseline),
  'rollback_sql', (
    SELECT string_agg(statement, E'\n' ORDER BY ordinal)
    FROM rollback_statements
  )
) AS day136_cloud_rollback_pack;
