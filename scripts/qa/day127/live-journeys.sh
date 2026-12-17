#!/usr/bin/env bash
# Day 127 rerun: device journeys against a real, disposable Postgres/Redis/
# backend on the CI runner. Nothing here reaches production: Supabase points at
# a closed local port. Every check prints PASS/FAIL; any FAIL exits non-zero.
set -uo pipefail

PROJECT=day127live
API=http://127.0.0.1:3000
export DATABASE_URL=postgresql://pawmate:pawmate@127.0.0.1:5432/pawmate
export PAWMATE_E2E_SKIP_ENV_LOCAL=true
OWNER=mobile-e2e-owner@pawmate.test
OTHER=day127-other@pawmate.test
PASSWORD=$(openssl rand -hex 12)Aa1
MEDIA_ID=83000000-0000-4000-8000-000000000611
DEVICE=emulator-5554
EVIDENCE=$(mkdir -p "${EVIDENCE_DIR:-day127-evidence}" && cd "${EVIDENCE_DIR:-day127-evidence}" && pwd)
PG="docker compose -p $PROJECT exec -T postgres psql -U pawmate -d pawmate -v ON_ERROR_STOP=1 -qtA"
FAILS=0
: >"$EVIDENCE/verdicts.txt"

pass() { echo "PASS $1" | tee -a "$EVIDENCE/verdicts.txt"; }
fail() { echo "FAIL $1" | tee -a "$EVIDENCE/verdicts.txt"; FAILS=$((FAILS + 1)); }
sql() { $PG -c "$1"; }
is() { [[ $2 == "$3" ]] && pass "$1 ($2)" || fail "$1 (got '$2', want '$3')"; }
atleast() { [[ ${2:-0} -ge $3 ]] && pass "$1 ($2)" || fail "$1 (got '$2', want >= $3)"; }

setup_stack() {
  docker compose -p "$PROJECT" up -d --wait postgres redis || return 1
  sql "CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS pgcrypto;" || return 1
  (cd backend && npm ci --silent && npx prisma generate >/dev/null &&
    npx prisma db push --skip-generate --accept-data-loss) || return 1
  # db push makes public_location a plain column; production generates it (day34 patch).
  sql "ALTER TABLE rescue_cases DROP COLUMN public_location;
       ALTER TABLE rescue_cases ADD COLUMN public_location geography(Point,4326)
       GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(approximate_longitude::double precision,
       approximate_latitude::double precision),4326)::geography) STORED;" || return 1
  $PG <scripts/qa/day127/seed.sql || return 1
  (cd backend && npm run -s seed:vets:sync-geo-pilot && npm run -s build &&
    node scripts/seed-mobile-e2e-user.cjs &&
    PAWMATE_E2E_EMAIL=$OTHER PAWMATE_E2E_PASSWORD=$PASSWORD node scripts/seed-mobile-e2e-user.cjs) || return 1
}

start_backend() {
  (cd backend && NODE_ENV=development PORT=3000 HOST=0.0.0.0 REDIS_URL=redis://127.0.0.1:6379 \
    AUTH_ACCESS_TOKEN_SECRET=$(openssl rand -hex 32) AUTH_REFRESH_TOKEN_SECRET=$(openssl rand -hex 32) \
    SUPABASE_URL=http://127.0.0.1:9 SUPABASE_ANON_KEY=day127-not-real \
    SUPABASE_SERVICE_ROLE_KEY=day127-not-real \
    exec node dist/index.js) >"$EVIDENCE/backend.log" 2>&1 &
  for _ in $(seq 1 60); do
    [[ $(curl -s -o /dev/null -w '%{http_code}' $API/ready) == 200 ]] && return 0
    sleep 2
  done
  tail -40 "$EVIDENCE/backend.log"; return 1
}

seed_media() { # one fresh verified photo; the one already on a case keeps its row under a new id
  sql "UPDATE media_assets SET id=gen_random_uuid(), storage_key='day127/used-'||id WHERE id='$MEDIA_ID';
       INSERT INTO media_assets (id, owner_user_id, purpose, mime_type, size_bytes, sha256, status,
         storage_key, public_url, verification_version, verified_at, created_at, updated_at)
       SELECT '$MEDIA_ID', id, 'rescue_case', 'image/jpeg', 2048, repeat('a',64), 'verified',
         'day127/mint.jpg', 'https://local.invalid/day127/mint.jpg', 1, now(), now(), now()
       FROM users WHERE email='$OWNER';"
}

journey() { # $1 test file stem
  (cd mobile && timeout 900 flutter test --no-pub "integration_test/$1.dart" -d $DEVICE -r expanded) \
    >"$EVIDENCE/$1.log" 2>&1 && pass "journey $1" || { fail "journey $1"; grep -vE '^#[0-9]+ ' "$EVIDENCE/$1.log" | tail -45; }
}

login() { # $1 email, $2 password -> access token
  jq -n --arg e "$1" --arg p "$2" '{email:$e,password:$p}' |
    curl -s -X POST $API/auth/login -H 'content-type: application/json' --data-binary @- |
    jq -r '.accessToken // .data.accessToken'
}
api() { # METHOD PATH TOKEN [JSON] -> status, body in $EVIDENCE/../body.json
  local args=(-s -o /tmp/body.json -w '%{http_code}' -X "$1" "$API$2" -H "authorization: Bearer $3")
  [[ -n ${4:-} ]] && args+=(-H 'content-type: application/json' --data-binary "$4")
  curl "${args[@]}"
}

owner_checks() { # 403 is the contract in pet.routes.test.ts and day135.authorization-validation.test.ts
  local a b pet before
  a=$(login $OWNER Pawmate123); b=$(login $OTHER "$PASSWORD")
  is "owner creates pet" "$(api POST /pets "$a" '{"name":"Day127 Milo","species":"dog","breed":"mixed","color":"brown"}')" 201
  pet=$(jq -r '.data.id' /tmp/body.json)
  is "owner reads own pet" "$(api GET "/pets/$pet" "$a")" 200
  before=$(sql "SELECT md5(p::text) FROM pets p WHERE id='$pet'")
  is "other reads pet" "$(api GET "/pets/$pet" "$b")" 403
  is "other updates pet" "$(api PUT "/pets/$pet" "$b" '{"name":"changed"}')" 403
  is "other deletes pet" "$(api DELETE "/pets/$pet" "$b")" 403
  is "other lists health records" "$(api GET "/pets/$pet/health-records" "$b")" 403
  is "pet row unchanged in DB" "$(sql "SELECT md5(p::text) FROM pets p WHERE id='$pet'")" "$before"
}

echo "== stack"
setup_stack && pass "schema and seed on disposable Postgres" || { fail "stack setup"; exit 1; }
start_backend && pass "backend ready" || { fail "backend boot"; exit 1; }
adb -s $DEVICE logcat -c

# The first Gradle build installs the NDK; keep it out of the first journey.
(cd mobile && flutter build apk --debug --no-pub) >"$EVIDENCE/warmup-build.log" 2>&1 \
  && pass "debug build" || { fail "debug build"; tail -30 "$EVIDENCE/warmup-build.log"; exit 1; }

echo "== journeys"
journey day21_auth_home_pet_profile_gate_test
journey health_backend_persistence_test
journey day6_reminder_notification_test
atleast "DB: health events written" "$(sql "SELECT count(*) FROM health_records")" 1
atleast "DB: reminders written" "$(sql "SELECT count(*) FROM reminders")" 1
journey day125_vet_live_journey_test
is "DB: review belongs to the signed-in user" "$(sql "SELECT count(*) FROM reviews r JOIN users u ON u.id=r.user_id WHERE u.email='$OWNER' AND r.body LIKE 'Day125 E2E%'")" 1
seed_media && journey day125_lost_alert_journey_test
is "DB: lost alert case published" "$(sql "SELECT count(*) FROM rescue_cases WHERE pet_name LIKE 'Mint D125%'")" 1
seed_media && journey day125_rescue_live_journey_test
is "DB: rescue case published" "$(sql "SELECT count(*) FROM rescue_cases WHERE pet_name LIKE 'Bông D125%'")" 1
journey srs_adoption_full_journey_test
is "DB: one adoption request" "$(sql "SELECT count(*) FROM adoption_requests q JOIN users u ON u.id=q.adopter_user_id WHERE u.email='$OWNER'")" 1
journey srs_health_preferences_full_journey_test

echo "== owner checks"
owner_checks

echo "== frames (profile build, measurement only)"
(cd mobile && timeout 1200 flutter drive --no-pub --profile --driver=test_driver/integration_test.dart \
  --target=integration_test/day127_frame_perf_test.dart -d $DEVICE) >"$EVIDENCE/frame-perf.log" 2>&1 \
  && pass "frame timing run" || { fail "frame timing run"; tail -30 "$EVIDENCE/frame-perf.log"; }
grep -h "DAY127 FRAMES" "$EVIDENCE/frame-perf.log" | tail -1

adb -s $DEVICE logcat -d >/tmp/logcat.txt
is "app crash or ANR in logcat" "$(grep -cE 'Process: com\.pawmate|ANR in com\.pawmate' /tmp/logcat.txt)" 0
is "backend 5xx" "$(grep -cE '"statusCode":5[0-9]{2}' "$EVIDENCE/backend.log")" 0
echo "$FAILS failure(s)"
[[ $FAILS == 0 ]]
