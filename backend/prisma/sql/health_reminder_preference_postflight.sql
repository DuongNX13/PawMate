\set ON_ERROR_STOP on

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'notification_preferences'
      AND column_name = 'health_reminders'
      AND data_type = 'boolean'
      AND is_nullable = 'NO'
      AND column_default = 'true'
  ) THEN
    RAISE EXCEPTION 'Health reminder postflight failed; the column is missing or different';
  END IF;

  IF NOT has_column_privilege('pawmate_runtime', 'public.notification_preferences', 'health_reminders', 'SELECT')
     OR NOT has_column_privilege('pawmate_runtime', 'public.notification_preferences', 'health_reminders', 'INSERT')
     OR NOT has_column_privilege('pawmate_runtime', 'public.notification_preferences', 'health_reminders', 'UPDATE') THEN
    RAISE EXCEPTION 'Health reminder postflight failed; pawmate_runtime cannot use the column';
  END IF;
END
$$;

SELECT 'HEALTH_REMINDER_POSTFLIGHT_PASS' AS status;
