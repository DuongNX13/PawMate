-- Run before deploying the backend that reads these columns: Prisma selects
-- every users column, so a missing one fails all logins. The backend that is
-- already running ignores them.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS terms_version varchar(20),
  ADD COLUMN IF NOT EXISTS terms_accepted_at timestamptz(3);

COMMIT;

SELECT 'TERMS_CONSENT_PATCH_PASS' AS status;
