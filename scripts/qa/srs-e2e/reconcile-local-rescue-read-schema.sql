-- Local-only repair for the disposable PawMate Android/E2E PostgreSQL lane.
-- The guard intentionally refuses any database other than the dedicated local
-- `pawmate` database and refuses to run while Rescue rows exist.
-- Production/Supabase must continue to use the approved Day 34-36 migrations.
BEGIN;

DO $$
DECLARE
  rescue_row_count bigint;
BEGIN
  IF current_database() <> 'pawmate' THEN
    RAISE EXCEPTION 'Refusing Rescue E2E schema repair for database %', current_database();
  END IF;
  IF inet_server_addr() IS NULL OR inet_server_addr() NOT IN (
    '127.0.0.1'::inet,
    '::1'::inet
  ) THEN
    RAISE EXCEPTION 'Refusing Rescue E2E schema repair on non-loopback server %', inet_server_addr();
  END IF;

  SELECT
    (SELECT count(*) FROM public.rescue_case_drafts) +
    (SELECT count(*) FROM public.rescue_cases) +
    (SELECT count(*) FROM public.rescue_case_private_locations) +
    (SELECT count(*) FROM public.rescue_comments) +
    (SELECT count(*) FROM public.rescue_status_events)
  INTO rescue_row_count;
  IF rescue_row_count <> 0 THEN
    RAISE EXCEPTION 'Refusing Rescue E2E schema repair with % existing Rescue rows', rescue_row_count;
  END IF;
END $$;

DROP INDEX IF EXISTS public.rescue_cases_public_location_gist_idx;
ALTER TABLE public.rescue_cases DROP COLUMN IF EXISTS public_location;
ALTER TABLE public.rescue_cases
  ADD COLUMN public_location geography(Point, 4326) GENERATED ALWAYS AS (
    ST_SetSRID(
      ST_MakePoint(
        approximate_longitude::double precision,
        approximate_latitude::double precision
      ),
      4326
    )::geography
  ) STORED;

ALTER TABLE public.rescue_case_drafts
  ALTER COLUMN lost_at TYPE TIMESTAMPTZ(3)
  USING lost_at AT TIME ZONE 'UTC';
ALTER TABLE public.rescue_cases
  ALTER COLUMN lost_at TYPE TIMESTAMPTZ(3)
  USING lost_at AT TIME ZONE 'UTC';

CREATE INDEX rescue_cases_public_location_gist_idx
  ON public.rescue_cases USING GIST (public_location);
CREATE INDEX IF NOT EXISTS rescue_cases_public_recent_idx
  ON public.rescue_cases (lost_at DESC, id DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS rescue_cases_public_status_recent_idx
  ON public.rescue_cases (status, lost_at DESC, id DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS rescue_cases_public_species_recent_idx
  ON public.rescue_cases (species, lost_at DESC, id DESC)
  WHERE deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS rescue_cases_public_species_status_recent_idx
  ON public.rescue_cases (species, status, lost_at DESC, id DESC)
  WHERE deleted_at IS NULL;

COMMIT;

SELECT json_build_object(
  'database', current_database(),
  'server_address', host(inet_server_addr()),
  'lost_at_type', (
    SELECT data_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'rescue_cases'
      AND column_name = 'lost_at'
  ),
  'public_location_generated', (
    SELECT concat_ws(':', is_generated, udt_name)
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'rescue_cases'
      AND column_name = 'public_location'
  ),
  'read_index_count', (
    SELECT count(*)
    FROM pg_indexes
    WHERE schemaname = 'public'
      AND indexname IN (
        'rescue_cases_public_location_gist_idx',
        'rescue_cases_public_recent_idx',
        'rescue_cases_public_status_recent_idx',
        'rescue_cases_public_species_recent_idx',
        'rescue_cases_public_species_status_recent_idx'
      )
  )
)::text AS rescue_read_schema_contract;
