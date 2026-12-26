-- Loses no data: it only takes the checks and the new indexes away again.
-- The dropped duplicate indexes and the review count lock stay as they are.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE public.reviews
  DROP CONSTRAINT IF EXISTS reviews_rating_range_check;
ALTER TABLE public.pets
  DROP CONSTRAINT IF EXISTS pets_name_not_blank_check,
  DROP CONSTRAINT IF EXISTS pets_weight_positive_check,
  DROP CONSTRAINT IF EXISTS pets_dob_range_check;
ALTER TABLE public.reminders
  DROP CONSTRAINT IF EXISTS reminders_repeat_rule_check;

DROP INDEX IF EXISTS public.users_email_lower_uidx;
DROP INDEX IF EXISTS public.adoption_listings_hero_media_id_idx;
DROP INDEX IF EXISTS public.rescue_comments_reply_to_comment_id_idx;
DROP INDEX IF EXISTS public.outbox_events_actor_user_id_idx;
DROP INDEX IF EXISTS public.health_records_created_by_user_id_idx;
DROP INDEX IF EXISTS public.notifications_pet_id_idx;
DROP INDEX IF EXISTS public.notifications_reminder_id_idx;

COMMIT;

SELECT 'DATA_INTEGRITY_ROLLBACK_PASS' AS status;
