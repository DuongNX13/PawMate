-- Deploy a backend without these columns first, or every login fails.
-- Export both columns, then explicitly enable the rollback setting.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

DO $$
BEGIN
  IF coalesce(
    current_setting('pawmate.allow_destructive_rollback', true),
    'off'
  ) <> 'on' THEN
    RAISE EXCEPTION
      'Terms consent rollback refused; set pawmate.allow_destructive_rollback=on after backup';
  END IF;
END
$$;

ALTER TABLE public.users
  DROP COLUMN IF EXISTS terms_version,
  DROP COLUMN IF EXISTS terms_accepted_at;

COMMIT;

SELECT 'TERMS_CONSENT_ROLLBACK_PASS' AS status;
