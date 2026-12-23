-- Reports, blocks and account suspension. Run before deploying the backend that
-- reads users.suspended_at; the backend already running ignores all of it.
\set ON_ERROR_STOP on

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

ALTER TABLE public.users ADD COLUMN suspended_at timestamptz(3);

CREATE TABLE public.content_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  reported_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_type varchar(32) NOT NULL,
  target_id uuid NOT NULL,
  reason varchar(32) NOT NULL,
  note varchar(500),
  status varchar(16) NOT NULL DEFAULT 'pending',
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at timestamptz(3),
  CONSTRAINT content_reports_target_type_check CHECK (
    target_type IN (
      'rescue_case', 'rescue_comment', 'adoption_listing', 'adoption_chat'
    )
  ),
  CONSTRAINT content_reports_reason_check CHECK (
    reason IN (
      'spam', 'scam', 'harassment', 'sexual_or_violent', 'animal_abuse',
      'private_information', 'other'
    )
  ),
  CONSTRAINT content_reports_status_check CHECK (
    status IN ('pending', 'actioned', 'dismissed')
  ),
  CONSTRAINT content_reports_people_check CHECK (
    reporter_user_id <> reported_user_id
  )
);

CREATE UNIQUE INDEX content_reports_reporter_target_key
  ON public.content_reports (reporter_user_id, target_type, target_id);
CREATE INDEX content_reports_status_created_idx
  ON public.content_reports (status, created_at);
CREATE INDEX content_reports_reported_idx
  ON public.content_reports (reported_user_id);

CREATE TABLE public.user_blocks (
  blocker_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  blocked_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  created_at timestamptz(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CONSTRAINT user_blocks_people_check CHECK (blocker_user_id <> blocked_user_id)
);

CREATE INDEX user_blocks_blocked_idx ON public.user_blocks (blocked_user_id);

-- What the moderator opens in the Supabase Table Editor.
CREATE VIEW public.pending_content_reports
WITH (security_invoker = on) AS
SELECT
  report.id AS report_id,
  report.created_at,
  report.target_type,
  report.reason,
  report.note,
  CASE report.target_type
    WHEN 'rescue_case' THEN (
      SELECT concat_ws(' | ', pet_name, identifying_features, behavior_hint)
      FROM public.rescue_cases WHERE id = report.target_id
    )
    WHEN 'rescue_comment' THEN (
      SELECT body FROM public.rescue_comments WHERE id = report.target_id
    )
    WHEN 'adoption_listing' THEN (
      SELECT concat_ws(' | ', pet_name, description)
      FROM public.adoption_listings WHERE id = report.target_id
    )
    ELSE (
      SELECT string_agg(recent.body, E'\n' ORDER BY recent.sequence_no)
      FROM (
        SELECT body, sequence_no
        FROM public.adoption_chat_messages
        WHERE thread_id = report.target_id
          AND sender_user_id = report.reported_user_id
        ORDER BY sequence_no DESC
        LIMIT 20
      ) AS recent
    )
  END AS content,
  reported.display_name AS reported_name,
  reported.suspended_at AS reported_suspended_at,
  (
    SELECT count(*)
    FROM public.content_reports AS other
    WHERE other.reported_user_id = report.reported_user_id
  ) AS reports_against_person
FROM public.content_reports AS report
JOIN public.users AS reported ON reported.id = report.reported_user_id
WHERE report.status = 'pending';

-- Run by the owner in the Supabase SQL editor:
--   select public.moderate_report('<report_id>', 'hide');
CREATE FUNCTION public.moderate_report(p_report_id uuid, p_action text)
RETURNS text
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
DECLARE
  report public.content_reports%ROWTYPE;
  comment_case uuid;
BEGIN
  SELECT * INTO report
  FROM public.content_reports WHERE id = p_report_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Report % not found', p_report_id;
  END IF;

  IF p_action = 'hide' THEN
    IF report.target_type = 'rescue_case' THEN
      UPDATE public.rescue_cases
      SET deleted_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = report.target_id AND deleted_at IS NULL;
    ELSIF report.target_type = 'rescue_comment' THEN
      UPDATE public.rescue_comments
      SET moderation_state = 'hidden', updated_at = CURRENT_TIMESTAMP
      WHERE id = report.target_id AND moderation_state = 'visible'
      RETURNING case_id INTO comment_case;
      UPDATE public.rescue_cases
      SET comment_count = greatest(comment_count - 1, 0)
      WHERE id = comment_case;
    ELSIF report.target_type = 'adoption_listing' THEN
      UPDATE public.adoption_requests
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE listing_id = report.target_id
        AND status IN ('submitted', 'reviewing');
      UPDATE public.adoption_listings
      SET status = 'closed',
          deleted_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = report.target_id AND deleted_at IS NULL;
    ELSE
      UPDATE public.adoption_chat_threads
      SET closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
      WHERE id = report.target_id AND closed_at IS NULL;
    END IF;
  ELSIF p_action = 'suspend' THEN
    UPDATE public.users
    SET suspended_at = CURRENT_TIMESTAMP
    WHERE id = report.reported_user_id AND suspended_at IS NULL;
  ELSIF p_action = 'unsuspend' THEN
    UPDATE public.users
    SET suspended_at = NULL WHERE id = report.reported_user_id;
    RETURN 'unsuspended';
  ELSIF p_action IS DISTINCT FROM 'dismiss' THEN
    RAISE EXCEPTION 'Use hide, suspend, unsuspend or dismiss';
  END IF;

  -- One decision about the content settles every report of it.
  UPDATE public.content_reports
  SET status = CASE p_action WHEN 'dismiss' THEN 'dismissed' ELSE 'actioned' END,
      resolved_at = CURRENT_TIMESTAMP
  WHERE id = report.id
    OR (
      status = 'pending'
      AND target_type = report.target_type
      AND target_id = report.target_id
    );
  RETURN p_action;
END
$$;

ALTER TABLE public.content_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON FUNCTION public.moderate_report(uuid, text)
  FROM PUBLIC, pawmate_runtime;
REVOKE ALL ON TABLE
  public.content_reports, public.user_blocks, public.pending_content_reports
  FROM PUBLIC, pawmate_runtime;

DO $$
DECLARE
  api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated', 'service_role'] LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format(
        'REVOKE ALL ON FUNCTION public.moderate_report(uuid, text) FROM %I',
        api_role
      );
      EXECUTE format(
        'REVOKE ALL ON TABLE public.content_reports, public.user_blocks, public.pending_content_reports FROM %I',
        api_role
      );
    END IF;
  END LOOP;
END
$$;

GRANT SELECT, INSERT, UPDATE ON TABLE public.content_reports TO pawmate_runtime;
GRANT SELECT, INSERT, DELETE ON TABLE public.user_blocks TO pawmate_runtime;
CREATE POLICY runtime_all_content_reports ON public.content_reports
  FOR ALL TO pawmate_runtime USING (true) WITH CHECK (true);
CREATE POLICY runtime_all_user_blocks ON public.user_blocks
  FOR ALL TO pawmate_runtime USING (true) WITH CHECK (true);

COMMIT;

SELECT 'CONTENT_SAFETY_PATCH_PASS' AS status;
