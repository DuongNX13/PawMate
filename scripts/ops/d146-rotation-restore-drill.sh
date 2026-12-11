#!/usr/bin/env bash
# D146 rotation, restore and incident drill on a disposable production-mode stack.
# DEC-06 (owner, 11/12/2026): no staging, production is never rotated or restored
# here; RTO 1 hour, RPO 24 hours. Thresholds are fixed before the run.
set -uo pipefail

PROJECT=d146drill
NET="${PROJECT}_default"
IMAGE=pawmate-backend:d146
RTO_LIMIT_S=3600
RPO_LIMIT_S=86400
FAILS=0
S1_ACCESS=$(openssl rand -hex 32); S1_REFRESH=$(openssl rand -hex 32)
S2_ACCESS=$(openssl rand -hex 32); S2_REFRESH=$(openssl rand -hex 32)
PASSWORD="D146-Pass-$(openssl rand -hex 6)!"
EVIDENCE=${EVIDENCE_DIR:-./d146-evidence}
TMP=$(mktemp -d)
mkdir -p "$EVIDENCE"; : >"$EVIDENCE/verdicts.txt"; : >"$EVIDENCE/requests.log"

pass() { echo "PASS $1"; echo "PASS $1" >>"$EVIDENCE/verdicts.txt"; }
fail() { echo "FAIL $1"; echo "FAIL $1" >>"$EVIDENCE/verdicts.txt"; FAILS=$((FAILS + 1)); }
expect() { [[ $2 =~ ^($3)$ ]] && pass "$1 -> $2" || fail "$1 -> $2 (want $3)"; }
psql_on() { docker exec -i "$1" psql -U pawmate -d pawmate -v ON_ERROR_STOP=1 -qtA "${@:2}"; }
sql() { psql_on "${DB_CONTAINER:-pawmate-postgres}" -c "$1"; }

# api PORT METHOD PATH [TOKEN] [JSON]; status out, body in $TMP/body, log has no secrets.
api() {
  local args=(-s -o "$TMP/body" -w '%{http_code}' --max-time 20 -X "$2" "http://127.0.0.1:$1$3")
  [[ -n ${4:-} ]] && args+=(-H "authorization: Bearer $4")
  [[ -n ${5:-} ]] && args+=(-H 'content-type: application/json' --data-binary "$5")
  [[ -n ${API_HEADER:-} ]] && args+=(-H "$API_HEADER")
  local s; s=$(curl "${args[@]}")
  echo "$(date +%T) :$1 $2 $3 $s" >>"$EVIDENCE/requests.log"; echo "$s"
}
field() { jq -r "$1" "$TMP/body"; }
kid() { cut -d. -f1 <<<"$1" | tr '_-' '/+' | base64 -d 2>/dev/null | jq -r .kid; }
ready() { [[ $(curl -s -o /dev/null -w '%{http_code}' --max-time 5 "http://127.0.0.1:$1/ready") == 200 ]]; }
wait_ready() { for _ in $(seq 1 90); do ready "$1" && return 0; sleep 1; done; return 1; }

# run_backend NAME PORT DB_HOST KEYSET   KEYSET: v1 | overlap | v2
run_backend() {
  local keys=(-e AUTH_ACCESS_TOKEN_KEY_ID=access-v1 -e AUTH_REFRESH_TOKEN_KEY_ID=refresh-v1
              -e AUTH_ACCESS_TOKEN_SECRET="$S1_ACCESS" -e AUTH_REFRESH_TOKEN_SECRET="$S1_REFRESH")
  if [[ $4 != v1 ]]; then
    keys=(-e AUTH_ACCESS_TOKEN_KEY_ID=access-v2 -e AUTH_REFRESH_TOKEN_KEY_ID=refresh-v2
          -e AUTH_ACCESS_TOKEN_SECRET="$S2_ACCESS" -e AUTH_REFRESH_TOKEN_SECRET="$S2_REFRESH")
  fi
  if [[ $4 == overlap ]]; then
    keys+=(-e AUTH_PREVIOUS_ACCESS_TOKEN_KEY_ID=access-v1 -e AUTH_PREVIOUS_ACCESS_TOKEN_SECRET="$S1_ACCESS"
           -e AUTH_PREVIOUS_REFRESH_TOKEN_KEY_ID=refresh-v1 -e AUTH_PREVIOUS_REFRESH_TOKEN_SECRET="$S1_REFRESH")
  fi
  docker rm -f "$1" >/dev/null 2>&1
  docker run -d --name "$1" --network "$NET" -p "$2:3000" \
    -e NODE_ENV=production -e PORT=3000 -e HOST=0.0.0.0 \
    -e DATABASE_URL="postgresql://pawmate:pawmate@$3:5432/pawmate" -e REDIS_URL=redis://redis:6379 \
    "${keys[@]}" -e SUPABASE_URL=http://127.0.0.1:9 \
    -e SUPABASE_ANON_KEY=d146-drill-not-a-key -e SUPABASE_SERVICE_ROLE_KEY=d146-drill-not-a-key \
    --memory 512m --pids-limit 256 "$IMAGE" >/dev/null
}

# rolling_restart KEYSET: one instance stays up while the other restarts.
rolling_restart() {
  local down=0
  for pair in "d146-api1 3001 3002" "d146-api2 3002 3001"; do
    set -- $pair
    run_backend "$1" "$2" postgres "$KEYSET"
    for _ in $(seq 1 90); do ready "$2" && break; ready "$3" || down=$((down + 1)); sleep 1; done
    ready "$2" || fail "rolling restart: $1 not ready"
  done
  (( down == 0 )) && pass "V01 rolling restart to '$KEYSET' kept one instance ready" \
    || fail "V01 rolling restart to '$KEYSET': $down s with no ready instance"
}

make_user() {
  local hash; hash=$(docker exec -e P="$PASSWORD" d146-api1 node -e \
    'process.stdout.write(require("bcryptjs").hashSync(process.env.P,12))')
  sql "INSERT INTO users (id,email,password_hash,auth_provider,email_verified,created_at,updated_at)
       VALUES (gen_random_uuid(),'$1','$hash','email',true,now(),now()) RETURNING id;" | head -1
}
login() { # PORT EMAIL -> ACCESS REFRESH
  local s; s=$(api "$1" POST /auth/login "" "{\"email\":\"$2\",\"password\":\"$PASSWORD\"}")
  [[ $s == 200 ]] || { fail "login $2 on :$1 -> $s"; return 1; }
  ACCESS=$(field '.accessToken // .data.accessToken'); REFRESH=$(field '.refreshToken // .data.refreshToken')
}
snapshot() { # fingerprint of fixture tables on the current DB
  sql "SELECT (SELECT count(*) FROM users)||'/'||(SELECT count(*) FROM pets)||'/'||
       (SELECT count(*) FROM adoption_requests)||'/'||(SELECT count(*) FROM adoption_chat_participants)||'/'||
       md5(coalesce((SELECT string_agg(id||':'||user_id||':'||name||':'||coalesce(deleted_at::text,'-'),',' ORDER BY id) FROM pets),''));"
}

echo "== T01 stack, schema, fixtures"
docker build -q -t "$IMAGE" backend >/dev/null || { echo "build failed"; exit 1; }
docker compose -p "$PROJECT" up -d --wait postgres redis >/dev/null
sql "CREATE EXTENSION IF NOT EXISTS postgis; CREATE EXTENSION IF NOT EXISTS pgcrypto;" >/dev/null
(cd backend && npm ci --silent >/dev/null 2>&1 && \
  DATABASE_URL=postgresql://pawmate:pawmate@127.0.0.1:5432/pawmate \
  npx prisma db push --skip-generate --accept-data-loss >"$TMP/push.log" 2>&1) \
  || { cat "$TMP/push.log"; fail "T01 schema push"; exit 1; }
psql_on "pawmate-postgres" <backend/prisma/sql/day50_adoption_seed.sql >/dev/null || fail "T01 adoption seed"
KEYSET=v1
run_backend d146-api1 3001 postgres v1; run_backend d146-api2 3002 postgres v1
wait_ready 3001 && wait_ready 3002 && pass "T01 two instances ready on key v1" || { docker logs d146-api1; fail "T01 boot"; exit 1; }
A_ID=$(make_user d146-alice@example.test); B_ID=$(make_user d146-bob@example.test)
login 3001 d146-alice@example.test || exit 1; A1=$ACCESS; AR1=$REFRESH
login 3001 d146-bob@example.test || exit 1; B1=$ACCESS
[[ $(kid "$A1") == access-v1 ]] && pass "T01 token issued with kid access-v1" || fail "T01 kid $(kid "$A1")"
expect "T01 v1 token accepted by the other instance" "$(api 3002 GET /pets "$A1")" 200

api 3001 POST /pets "$A1" '{"name":"D146 Keep","species":"dog","breed":"x","color":"x"}' >/dev/null; PET=$(field .data.id)
api 3001 POST /pets "$A1" '{"name":"D146 Deleted","species":"cat","breed":"x","color":"x"}' >/dev/null; DEL=$(field .data.id)
expect "T01 tombstone fixture deleted" "$(api 3001 DELETE /pets/$DEL "$A1")" 204
LISTING=$(sql "SELECT id FROM adoption_listings WHERE status='available' LIMIT 1;")
API_HEADER="idempotency-key: d146-req-1" api 3001 POST /adoption/listings/$LISTING/requests "$A1" \
  '{"livingCondition":"Nha","petExperience":"Co","carePlan":"Tot","commitmentAccepted":true}' >/dev/null
THREAD=$(field '.data.threadId // .threadId')
[[ $THREAD =~ ^[0-9a-f-]{36}$ ]] && pass "T01 adoption chat fixture created" || fail "T01 chat fixture"

echo "== V01 key rotation with overlap, then revoke the old key"
KEYSET=overlap; rolling_restart
for port in 3001 3002; do expect "V01 overlap: old v1 token on :$port" "$(api $port GET /pets "$A1")" 200; done
login 3002 d146-alice@example.test || exit 1; A2=$ACCESS
[[ $(kid "$A2") == access-v2 ]] && pass "V01 new login signed with kid access-v2" || fail "V01 new kid $(kid "$A2")"
expect "V01 v2 token on the other instance" "$(api 3001 GET /pets "$A2")" 200
s=$(api 3001 POST /auth/refresh "" "{\"refreshToken\":\"$AR1\"}"); expect "V01 overlap: v1 refresh token rotates" "$s" 200
[[ $(kid "$(field '.accessToken // .data.accessToken')") == access-v2 ]] && pass "V01 refresh re-issues on v2" || fail "V01 refresh kid"
KEYSET=v2; rolling_restart
for port in 3001 3002; do
  expect "V01 after window: v1 token on :$port" "$(api $port GET /pets "$B1")" 401
  expect "V01 after window: v2 token on :$port" "$(api $port GET /pets "$A2")" 200
done
grep -qF "${S1_ACCESS:0:16}" <(docker inspect d146-api1 d146-api2) \
  && fail "V04 retired v1 secret still in container config" || pass "V04 retired v1 secret absent from running config"

echo "== V02 backup, loss of the database, restore into a fresh target"
login 3001 d146-alice@example.test || exit 1; A3=$ACCESS; AR3=$REFRESH
login 3001 d146-bob@example.test || exit 1; B3=$ACCESS
BEFORE=$(snapshot); last_write=$(sql "SELECT extract(epoch from max(updated_at))::bigint FROM pets;")
docker exec "pawmate-postgres" pg_dump -U pawmate -d pawmate -Fc -f /tmp/backup.dump \
  && docker cp "pawmate-postgres:/tmp/backup.dump" "$TMP/backup.dump" && pass "V02 backup taken ($(stat -c %s "$TMP/backup.dump") bytes)" \
  || fail "V02 backup"
backup_at=$(date +%s); sha256sum "$TMP/backup.dump" | cut -c1-64 >"$EVIDENCE/backup.sha256"
incident=$(date +%s)
docker compose -p "$PROJECT" rm -sfv postgres >/dev/null
expect "V02 incident: API reports not ready after DB loss" "$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 http://127.0.0.1:3001/ready)" 503
docker run -d --name d146-restore --network "$NET" --network-alias restoredb \
  -e POSTGRES_DB=pawmate -e POSTGRES_USER=pawmate -e POSTGRES_PASSWORD=pawmate postgis/postgis:16-3.4 >/dev/null
for _ in $(seq 1 60); do docker exec d146-restore pg_isready -U pawmate -d pawmate >/dev/null 2>&1 && break; sleep 1; done
sleep 3
docker cp "$TMP/backup.dump" d146-restore:/tmp/backup.dump
docker exec d146-restore pg_restore -U pawmate -d pawmate --no-owner /tmp/backup.dump 2>"$TMP/restore.err"
DB_CONTAINER=d146-restore
run_backend d146-api1 3001 restoredb v2; run_backend d146-api2 3002 restoredb v2
wait_ready 3001 && wait_ready 3002 || { cat "$TMP/restore.err"; fail "V02 restored stack not ready"; }
rto=$(( $(date +%s) - incident )); rpo=$(( backup_at - last_write ))
AFTER=$(snapshot)
[[ $AFTER == "$BEFORE" ]] && pass "V02 counts and pet hash match after restore ($AFTER)" || fail "V02 snapshot $BEFORE -> $AFTER"
expect "V02 session survives restore: A reads own pet" "$(api 3001 GET /pets/$PET "$A3")" 200
expect "V02 tombstone stays deleted" "$(api 3001 GET /pets/$DEL "$A3")" 404
expect "V02 grants: B still denied A pet" "$(api 3002 GET /pets/$PET "$B3")" "403|404"
expect "V02 grants: A reads own chat" "$(api 3001 GET /adoption/chat/$THREAD "$A3")" 200
expect "V02 grants: B still denied A chat" "$(api 3002 GET /adoption/chat/$THREAD "$B3")" "403|404"
(( rto <= RTO_LIMIT_S )) && pass "V03 measured RTO ${rto}s <= ${RTO_LIMIT_S}s" || fail "V03 RTO ${rto}s"
(( rpo <= RPO_LIMIT_S )) && pass "V03 measured RPO ${rpo}s <= ${RPO_LIMIT_S}s" || fail "V03 RPO ${rpo}s"

echo "== V03 incident: credential stuffing on one account, then containment"
t0=$(date +%s); first429=
for i in $(seq 1 12); do
  s=$(api 3001 POST /auth/login "" '{"email":"d146-alice@example.test","password":"Wrong-Pass-1!"}')
  [[ $s == 429 && -z $first429 ]] && first429=$(( $(date +%s) - t0 ))
done
[[ -n $first429 ]] && pass "V03 detection: quota blocks stuffing after ${first429}s" || fail "V03 no 429 during stuffing"
expect "V03 owner still has a working session" "$(api 3001 GET /pets "$A3")" 200
c0=$(date +%s)
expect "V03 containment: revoke all A sessions via logout" "$(api 3001 POST /auth/logout "$A3" "{\"refreshToken\":\"$AR3\"}")" "200|204"
expect "V03 containment: A access token dead on other instance" "$(api 3002 GET /pets "$A3")" 401
pass "V03 containment took $(( $(date +%s) - c0 ))s"
t=$(date +%s%N)
s=$(api 3001 POST /auth/register "" "{\"email\":\"d146-outage@example.test\",\"password\":\"$PASSWORD\"}")
ms=$(( ($(date +%s%N) - t) / 1000000 ))
(( ms < 15000 )) && pass "V03 provider outage: register answers $s in ${ms}ms, no hang" || fail "V03 register hung ${ms}ms"
grep -qiE 'stack|node_modules' "$TMP/body" && fail "V03 outage error leaks internals" || pass "V03 outage error body clean"
docker logs d146-api1 >"$EVIDENCE/api1.log" 2>&1; docker logs d146-api2 >"$EVIDENCE/api2.log" 2>&1
grep -c '"statusCode":429' "$EVIDENCE/api1.log" >"$EVIDENCE/alert-signal.txt"
[[ $(cat "$EVIDENCE/alert-signal.txt") -ge 1 ]] && pass "V03 429 events present in structured logs for alerting" || fail "V03 no 429 log events"

echo "== V04 cleanup and residue"
grep -qF "$PASSWORD" "$EVIDENCE"/api*.log && fail "V04 fixture password in logs" || pass "V04 fixture password not in logs"
grep -qF "${S2_ACCESS:0:16}" "$EVIDENCE"/api*.log && fail "V04 secret in logs" || pass "V04 no key material in logs"
grep -E ' 5(0[0-24-9]|[1-9][0-9])$' "$EVIDENCE/requests.log" >"$EVIDENCE/server-errors.txt"
[[ -s $EVIDENCE/server-errors.txt ]] && fail "V04 unexpected 5xx: $(wc -l <"$EVIDENCE/server-errors.txt")" || pass "V04 no unexpected 5xx"
docker rm -f d146-api1 d146-api2 d146-restore >/dev/null
docker compose -p "$PROJECT" down -v >/dev/null
rm -rf "$TMP"
left=$(docker ps -aq --filter "name=d146" | wc -l)
[[ $left == 0 ]] && pass "V04 cleanup: no drill containers, backup file removed" || fail "V04 $left containers left"

echo "== result: $FAILS failure(s)"
exit "$FAILS"
