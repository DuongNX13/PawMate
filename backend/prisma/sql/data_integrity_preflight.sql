-- Read-only. Counts the rows that would stop the patch; prints no row data.
\set ON_ERROR_STOP on

DO $$
DECLARE
  bad text;
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'reviews_rating_range_check'
  ) THEN
    RAISE EXCEPTION 'Data integrity preflight failed; the patch is already applied';
  END IF;

  SELECT string_agg(name || '=' || total, ', ') INTO bad
  FROM (
    SELECT 'reviews.rating' AS name, count(*) AS total
      FROM public.reviews WHERE rating NOT BETWEEN 1 AND 5
    UNION ALL SELECT 'pets.name', count(*)
      FROM public.pets WHERE btrim(name) = ''
    UNION ALL SELECT 'pets.weight_kg', count(*)
      FROM public.pets WHERE weight_kg <= 0
    UNION ALL SELECT 'pets.dob', count(*)
      FROM public.pets
      WHERE dob NOT BETWEEN DATE '1900-01-01' AND DATE '2200-12-31'
    UNION ALL SELECT 'reminders.repeat_rule', count(*)
      FROM public.reminders
      WHERE repeat_rule NOT IN ('none', 'daily', 'weekly', 'monthly')
    UNION ALL SELECT 'notification_preferences.quiet_hours', count(*)
      FROM public.notification_preferences
      WHERE quiet_hours_enabled
        AND (quiet_hours_start IS NULL OR quiet_hours_end IS NULL)
    UNION ALL SELECT 'users.email', count(*)
      FROM (
        SELECT 1 FROM public.users GROUP BY lower(email) HAVING count(*) > 1
      ) repeated
  ) checks
  WHERE total > 0;

  IF bad IS NOT NULL THEN
    RAISE EXCEPTION 'Data integrity preflight failed; rows to fix first: %', bad;
  END IF;
END
$$;

SELECT 'DATA_INTEGRITY_PREFLIGHT_PASS' AS status;
