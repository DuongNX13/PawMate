-- Deploy a backend without reports, blocks and suspension first, or every login
-- fails. Export the tables, then explicitly enable the rollback setting.
-- Suspended accounts can sign in again afterwards.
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
      'Content safety rollback refused; set pawmate.allow_destructive_rollback=on after backup';
  END IF;
END
$$;

DROP FUNCTION IF EXISTS public.moderate_report(uuid, text);
DROP VIEW IF EXISTS public.pending_content_reports;
DROP TABLE IF EXISTS public.user_blocks;
DROP TABLE IF EXISTS public.content_reports;
ALTER TABLE public.users DROP COLUMN IF EXISTS suspended_at;

COMMIT;

SELECT 'CONTENT_SAFETY_ROLLBACK_PASS' AS status;
