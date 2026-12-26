\set ON_ERROR_STOP on

DO $$
BEGIN
  IF to_regclass('public.notification_preferences') IS NULL THEN
    RAISE EXCEPTION 'Health reminder preflight failed; public.notification_preferences is missing';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'notification_preferences'
      AND column_name = 'health_reminders'
  ) THEN
    RAISE EXCEPTION 'Health reminder preflight failed; the column already exists';
  END IF;
END
$$;

SELECT 'HEALTH_REMINDER_PREFLIGHT_PASS' AS status;
