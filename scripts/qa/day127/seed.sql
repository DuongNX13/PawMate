-- Day 127 disposable seed: one shelter listing for the adoption journey. CI Postgres only.
BEGIN;

INSERT INTO public.users (id, email, display_name, email_verified, created_at, updated_at)
VALUES ('83000000-0000-4000-8000-000000000001', 'day125-shelter@pawmate.local',
        'Mái ấm Mint SRS', true, '2026-11-25T00:00:00Z', '2026-11-25T00:00:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.media_assets (id, owner_user_id, purpose, mime_type, size_bytes, sha256,
  status, storage_key, public_url, width, height, verification_version, verified_at,
  created_at, updated_at)
VALUES ('83000000-0000-4000-8000-000000000002', '83000000-0000-4000-8000-000000000001',
  'adoption_listing', 'image/webp', 4096, repeat('8', 64), 'verified',
  'day125/adoption/mint.webp', 'https://example.invalid/day125/mint.webp', 1200, 900, 1,
  '2026-11-25T00:01:00Z', '2026-11-25T00:01:00Z', '2026-11-25T00:01:00Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.adoption_listings (id, shelter_id, hero_media_id, pet_name, species, breed,
  age_label, age_months, description, traits, health_badges, verification_badges,
  latitude, longitude, status, created_at, updated_at)
VALUES ('83000000-0000-4000-8000-000000000003', '83000000-0000-4000-8000-000000000001',
  '83000000-0000-4000-8000-000000000002', 'Mint SRS E2E', 'cat', 'Mèo ta',
  '6 tháng tuổi', 6, 'Hồ sơ test Day 125.', ARRAY['hiền lành'], ARRAY['đã tiêm phòng'],
  ARRAY['mái ấm đã xác minh'], 10.776889, 106.700806, 'available',
  '2026-11-25T00:02:00Z', '2026-11-25T00:02:00Z')
ON CONFLICT (id) DO NOTHING;

COMMIT;
