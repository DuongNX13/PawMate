-- Deploy a backend without this column first, or settings and reminders fail.
-- Export the column, then explicitly enable the rollback setting.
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
      'Health reminder rollback refused; set pawmate.allow_destructive_rollback=on after backup';
  END IF;
END
$$;

ALTER TABLE public.notification_preferences
  DROP COLUMN IF EXISTS health_reminders;

COMMIT;

SELECT 'HEALTH_REMINDER_ROLLBACK_PASS' AS status;
