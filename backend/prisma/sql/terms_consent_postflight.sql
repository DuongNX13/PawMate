\set ON_ERROR_STOP on

DO $$
BEGIN
  IF (
    SELECT count(*)
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND is_nullable = 'YES'
      AND (column_name, data_type) IN (
        ('terms_version', 'character varying'),
        ('terms_accepted_at', 'timestamp with time zone')
      )
  ) <> 2 THEN
    RAISE EXCEPTION 'Terms consent postflight failed; nullable columns are missing';
  END IF;

  IF NOT has_column_privilege('pawmate_runtime', 'public.users', 'terms_version', 'SELECT, UPDATE')
     OR NOT has_column_privilege('pawmate_runtime', 'public.users', 'terms_accepted_at', 'SELECT, UPDATE') THEN
    RAISE EXCEPTION 'Terms consent postflight failed; pawmate_runtime cannot use the columns';
  END IF;
END
$$;

SELECT 'TERMS_CONSENT_POSTFLIGHT_PASS' AS status;
