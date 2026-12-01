-- Day 134 disposable-database parity patch.
-- Prisma db push can only materialize Unsupported("geography") as a nullable
-- column. The deployed Day 34 contract uses a stored generated geography
-- column, which the required distance integration tests exercise.

DO $$
DECLARE
  generation text;
BEGIN
  SELECT is_generated INTO generation
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'rescue_cases'
    AND column_name = 'public_location';

  IF generation IS NULL THEN
    RAISE EXCEPTION 'rescue_cases.public_location is missing';
  END IF;

  IF generation <> 'ALWAYS' THEN
    ALTER TABLE public.rescue_cases DROP COLUMN public_location;
    ALTER TABLE public.rescue_cases ADD COLUMN public_location geography(Point, 4326)
      GENERATED ALWAYS AS (
        ST_SetSRID(
          ST_MakePoint(
            approximate_longitude::double precision,
            approximate_latitude::double precision
          ),
          4326
        )::geography
      ) STORED;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS rescue_cases_public_location_gist_idx
  ON public.rescue_cases USING GIST (public_location);

DO $$
DECLARE
  proof text;
BEGIN
  SELECT is_generated || ':' || udt_name INTO proof
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND table_name = 'rescue_cases'
    AND column_name = 'public_location';
  IF proof <> 'ALWAYS:geography' THEN
    RAISE EXCEPTION 'public_location parity proof failed: %', proof;
  END IF;
END $$;
