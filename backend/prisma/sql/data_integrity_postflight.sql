\set ON_ERROR_STOP on

DO $$
DECLARE
  missing text;
BEGIN
  SELECT string_agg(name, ', ') INTO missing
  FROM unnest(ARRAY[
    'reviews_rating_range_check',
    'pets_name_not_blank_check',
    'pets_weight_positive_check',
    'pets_dob_range_check',
    'reminders_repeat_rule_check',
    'notification_preferences_quiet_hours_check'
  ]) name
  WHERE NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = name AND convalidated
  );
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Data integrity postflight failed; missing checks: %', missing;
  END IF;

  SELECT string_agg(name, ', ') INTO missing
  FROM unnest(ARRAY[
    'users_email_lower_uidx',
    'adoption_listings_hero_media_id_idx',
    'rescue_comments_reply_to_comment_id_idx',
    'outbox_events_actor_user_id_idx',
    'health_records_created_by_user_id_idx',
    'notifications_pet_id_idx',
    'notifications_reminder_id_idx'
  ]) name
  WHERE to_regclass('public.' || name) IS NULL;
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Data integrity postflight failed; missing indexes: %', missing;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indrelid
    WHERE c.oid = 'public.reviews'::regclass
      AND i.indisunique AND NOT i.indisprimary
  ) THEN
    RAISE EXCEPTION 'Data integrity postflight failed; one review per clinic is no longer enforced';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_proc
    WHERE oid = 'public.update_vet_rating'::regproc
      AND proconfig::text LIKE '%search_path=public, pg_temp%'
  ) THEN
    RAISE EXCEPTION 'Data integrity postflight failed; update_vet_rating is the old one';
  END IF;
END
$$;

SELECT 'DATA_INTEGRITY_POSTFLIGHT_PASS' AS status;
