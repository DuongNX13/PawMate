\set ON_ERROR_STOP on

DO $$
BEGIN
  IF to_regclass('public.users') IS NULL THEN
    RAISE EXCEPTION 'Terms consent preflight failed; public.users is missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name IN ('terms_version', 'terms_accepted_at')
  ) THEN
    RAISE EXCEPTION 'Terms consent preflight failed; columns already exist';
  END IF;
END
$$;

SELECT 'TERMS_CONSENT_PREFLIGHT_PASS' AS status;
