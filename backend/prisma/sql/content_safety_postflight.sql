\set ON_ERROR_STOP on

DO $$
DECLARE
  api_role text;
BEGIN
  IF (
    SELECT count(*)
    FROM pg_class
    WHERE oid IN (
      to_regclass('public.content_reports'), to_regclass('public.user_blocks')
    )
      AND relrowsecurity
  ) <> 2 THEN
    RAISE EXCEPTION 'Content safety postflight failed; tables or RLS are missing';
  END IF;

  IF to_regclass('public.pending_content_reports') IS NULL
    OR to_regprocedure('public.moderate_report(uuid, text)') IS NULL THEN
    RAISE EXCEPTION 'Content safety postflight failed; moderation tools are missing';
  END IF;

  IF NOT has_table_privilege('pawmate_runtime', 'public.content_reports', 'SELECT')
    OR NOT has_table_privilege('pawmate_runtime', 'public.content_reports', 'INSERT')
    OR NOT has_table_privilege('pawmate_runtime', 'public.content_reports', 'UPDATE')
    OR NOT has_table_privilege('pawmate_runtime', 'public.user_blocks', 'SELECT')
    OR NOT has_table_privilege('pawmate_runtime', 'public.user_blocks', 'INSERT')
    OR NOT has_table_privilege('pawmate_runtime', 'public.user_blocks', 'DELETE')
    OR NOT has_column_privilege('pawmate_runtime', 'public.users', 'suspended_at', 'SELECT')
  THEN
    RAISE EXCEPTION 'Content safety postflight failed; pawmate_runtime lacks access';
  END IF;

  FOREACH api_role IN ARRAY
    ARRAY['anon', 'authenticated', 'service_role', 'pawmate_runtime']
  LOOP
    CONTINUE WHEN NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role);
    IF has_function_privilege(
      api_role, 'public.moderate_report(uuid, text)', 'EXECUTE'
    ) OR has_table_privilege(
      api_role, 'public.pending_content_reports', 'SELECT'
    ) THEN
      RAISE EXCEPTION 'Content safety postflight failed; % can moderate', api_role;
    END IF;
    IF api_role <> 'pawmate_runtime' AND (
      has_table_privilege(api_role, 'public.content_reports', 'SELECT')
      OR has_table_privilege(api_role, 'public.user_blocks', 'SELECT')
    ) THEN
      RAISE EXCEPTION 'Content safety postflight failed; % can read reports', api_role;
    END IF;
  END LOOP;
END
$$;

SELECT 'CONTENT_SAFETY_POSTFLIGHT_PASS' AS status;
