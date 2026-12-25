-- The app already refuses these values; this makes the database refuse them
-- too. Safe with the backend that is running: it never writes them.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE public.reviews
  ADD CONSTRAINT reviews_rating_range_check CHECK (rating BETWEEN 1 AND 5);

ALTER TABLE public.pets
  ADD CONSTRAINT pets_name_not_blank_check CHECK (btrim(name) <> ''),
  ADD CONSTRAINT pets_weight_positive_check CHECK (weight_kg > 0),
  ADD CONSTRAINT pets_dob_range_check
    CHECK (dob BETWEEN DATE '1900-01-01' AND DATE '2200-12-31');

ALTER TABLE public.reminders
  ADD CONSTRAINT reminders_repeat_rule_check
    CHECK (repeat_rule IN ('none', 'daily', 'weekly', 'monthly'));

-- The old check let a missing start or end through, because NULL is not false.
ALTER TABLE public.notification_preferences
  DROP CONSTRAINT notification_preferences_quiet_hours_check,
  ADD CONSTRAINT notification_preferences_quiet_hours_check CHECK (
    (NOT quiet_hours_enabled
      AND quiet_hours_start IS NULL
      AND quiet_hours_end IS NULL)
    OR (quiet_hours_enabled
      AND quiet_hours_start IS NOT NULL
      AND quiet_hours_end IS NOT NULL
      AND quiet_hours_start ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'
      AND quiet_hours_end ~ '^(?:[01][0-9]|2[0-3]):[0-5][0-9]$'
      AND quiet_hours_start <> quiet_hours_end)
  );

CREATE UNIQUE INDEX users_email_lower_uidx ON public.users (lower(email));

CREATE INDEX IF NOT EXISTS adoption_listings_hero_media_id_idx
  ON public.adoption_listings (hero_media_id);
CREATE INDEX IF NOT EXISTS rescue_comments_reply_to_comment_id_idx
  ON public.rescue_comments (reply_to_comment_id);
CREATE INDEX IF NOT EXISTS outbox_events_actor_user_id_idx
  ON public.outbox_events (actor_user_id);
CREATE INDEX IF NOT EXISTS health_records_created_by_user_id_idx
  ON public.health_records (created_by_user_id);
CREATE INDEX IF NOT EXISTS notifications_pet_id_idx
  ON public.notifications (pet_id);
CREATE INDEX IF NOT EXISTS notifications_reminder_id_idx
  ON public.notifications (reminder_id);

-- Each pair indexes the same columns. Drop one only while its twin exists.
DO $$
DECLARE
  pair text[];
BEGIN
  FOREACH pair SLICE 1 IN ARRAY ARRAY[
    ['reminders_pet_deleted_reminder_at_idx', 'reminders_pet_id_deleted_at_reminder_at_idx'],
    ['reminders_created_by_status_next_trigger_idx', 'reminders_created_by_user_id_status_next_trigger_at_idx'],
    ['health_records_pet_deleted_record_date_idx', 'health_records_pet_id_deleted_at_record_date_idx'],
    ['notifications_user_dismissed_read_created_idx', 'notifications_user_id_dismissed_at_read_at_created_at_idx'],
    ['reviews_user_id_vet_id_uidx', 'reviews_user_id_vet_id_key'],
    ['vets_external_id_uidx', 'vets_external_id_key']
  ]
  LOOP
    IF to_regclass('public.' || pair[2]) IS NOT NULL THEN
      EXECUTE format('DROP INDEX IF EXISTS public.%I', pair[1]);
    END IF;
  END LOOP;
END
$$;

-- Lock the clinic first: two reviews at once each counted only themselves.
CREATE OR REPLACE FUNCTION public.update_vet_rating()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $function$
DECLARE
  affected_vet_id uuid;
BEGIN
  affected_vet_id := COALESCE(NEW.vet_id, OLD.vet_id);

  PERFORM 1 FROM public.vets WHERE id = affected_vet_id FOR NO KEY UPDATE;

  UPDATE public.vets v
  SET
    average_rating = stats.average_rating,
    review_count = stats.review_count,
    updated_at = now()
  FROM (
    SELECT
      CASE
        WHEN COUNT(*) = 0 THEN NULL
        ELSE ROUND(AVG(rating)::numeric, 2)
      END AS average_rating,
      COUNT(*)::int AS review_count
    FROM public.reviews
    WHERE vet_id = affected_vet_id AND status = 'visible'
  ) stats
  WHERE v.id = affected_vet_id;

  RETURN COALESCE(NEW, OLD);
END;
$function$;

COMMIT;

SELECT 'DATA_INTEGRITY_PATCH_PASS' AS status;
