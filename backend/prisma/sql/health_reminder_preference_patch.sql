-- Run before deploying the backend that reads this column: Prisma selects
-- every notification_preferences column, so a missing one fails the settings
-- and the reminders. The backend that is already running ignores it.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE public.notification_preferences
  ADD COLUMN IF NOT EXISTS health_reminders boolean NOT NULL DEFAULT true;

COMMIT;

SELECT 'HEALTH_REMINDER_PATCH_PASS' AS status;
