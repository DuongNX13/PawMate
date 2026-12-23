\set ON_ERROR_STOP on

DO $$
BEGIN
  IF to_regclass('public.users') IS NULL
    OR to_regclass('public.rescue_comments') IS NULL
    OR to_regclass('public.adoption_chat_threads') IS NULL THEN
    RAISE EXCEPTION 'Content safety preflight failed; required tables are missing';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'pawmate_runtime') THEN
    RAISE EXCEPTION 'Content safety preflight failed; pawmate_runtime is missing';
  END IF;

  IF to_regclass('public.content_reports') IS NOT NULL
    OR to_regclass('public.user_blocks') IS NOT NULL
    OR to_regclass('public.pending_content_reports') IS NOT NULL
    OR EXISTS (
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'users'
        AND column_name = 'suspended_at'
    ) THEN
    RAISE EXCEPTION 'Content safety preflight failed; objects already exist';
  END IF;
END
$$;

SELECT 'CONTENT_SAFETY_PREFLIGHT_PASS' AS status;
