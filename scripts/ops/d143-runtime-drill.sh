#!/usr/bin/env bash
# D143 runtime drill on a disposable stack (DEC-06: no staging, production is
# read-only). Every check prints PASS/FAIL; the script exits non-zero on any FAIL.
set -uo pipefail

PROJECT=d143drill
NET="${PROJECT}_default"
API=http://127.0.0.1:3000
CUR_IMAGE=pawmate-backend:current
PREV_IMAGE=pawmate-backend:previous
SENTINEL="D143SENTINEL$(date +%s)"
LAT_EXACT=10.7769123
FAILS=0
# Throwaway per-run secrets: production mode refuses to boot without strong ones.
ACCESS_SECRET=$(openssl rand -hex 32)
REFRESH_SECRET=$(openssl rand -hex 32)
EVIDENCE=${EVIDENCE_DIR:-./d143-evidence}
mkdir -p "$EVIDENCE"

pass() { echo "PASS $1"; echo "PASS $1" >>"$EVIDENCE/verdicts.txt"; }
fail() { echo "FAIL $1"; echo "FAIL $1" >>"$EVIDENCE/verdicts.txt"; FAILS=$((FAILS + 1)); }
code() { curl -s -o /dev/null -w '%{http_code}' --max-time 10 "$@"; }

wait_ready() { # $1 = max seconds; echoes seconds taken or -1
  local start=$SECONDS
  while (( SECONDS - start < $1 )); do
    [[ $(code "$API/ready") == 200 ]] && { echo $((SECONDS - start)); return 0; }
    sleep 2
  done
  echo -1
}

run_backend() { # $1 = image
  docker rm -f d143-backend >/dev/null 2>&1
  docker run -d --name d143-backend --network "$NET" -p 3000:3000 \
    -e NODE_ENV=production -e PORT=3000 -e HOST=0.0.0.0 \
    -e DATABASE_URL=postgresql://pawmate:pawmate@postgres:5432/pawmate \
    -e REDIS_URL=redis://redis:6379 \
    -e AUTH_ACCESS_TOKEN_SECRET="$ACCESS_SECRET" -e AUTH_REFRESH_TOKEN_SECRET="$REFRESH_SECRET" \
    -e SUPABASE_URL=http://127.0.0.1:9 \
    -e SUPABASE_ANON_KEY=d143-drill-not-a-key -e SUPABASE_SERVICE_ROLE_KEY=d143-drill-not-a-key \
    --memory 512m --pids-limit 256 "$1" >/dev/null
}

check_dependency_outage() { # $1 = compose service
  docker compose -p "$PROJECT" stop "$1" >/dev/null
  local seen=000
  for _ in $(seq 1 15); do
    seen=$(code "$API/ready"); [[ $seen == 503 ]] && break; sleep 2
  done
  [[ $seen == 503 ]] && pass "V04 $1 down -> /ready 503" || fail "V04 $1 down -> /ready $seen"
  [[ $(code "$API/health") == 200 ]] && pass "V04 $1 down -> process alive" \
    || fail "V04 $1 down -> /health not 200"
  [[ $(docker inspect -f '{{.State.Restarting}}' d143-backend) == false ]] \
    && pass "V04 $1 down -> no crash loop" || fail "V04 $1 down -> container restarting"
  docker compose -p "$PROJECT" start "$1" >/dev/null
  local t; t=$(wait_ready 90)
  [[ $t -ge 0 ]] && pass "V04 $1 recovered in ${t}s" || fail "V04 $1 not recovered in 90s"
}

echo "== build images"
docker build -q -t "$CUR_IMAGE" backend >/dev/null || { echo "build current failed"; exit 1; }
git worktree add -q /tmp/d143-prev "${PREV_REF:-HEAD~1}"
docker build -q -t "$PREV_IMAGE" /tmp/d143-prev/backend >/dev/null || { echo "build previous failed"; exit 1; }

echo "== start dependencies"
docker compose -p "$PROJECT" up -d --wait postgres redis >/dev/null
run_backend "$CUR_IMAGE"
t=$(wait_ready 120); [[ $t -ge 0 ]] && pass "boot current image ready in ${t}s" || { fail "boot current"; docker logs d143-backend; exit 1; }

echo "== V01 least privilege"
uid=$(docker exec d143-backend id -u)
[[ $uid != 0 ]] && pass "V01 runs as uid $uid" || fail "V01 runs as root"
docker exec d143-backend sh -c 'touch /app/d143.tmp' 2>/dev/null \
  && fail "V01 write outside allowlist succeeded" || pass "V01 write to /app blocked"
docker exec d143-backend sh -c 'touch /app/storage/d143.tmp && rm /app/storage/d143.tmp' \
  && pass "V01 write to /app/storage allowed" || fail "V01 storage not writable"
node_cur=$(docker exec d143-backend node -v)
[[ $node_cur == v22.* ]] && pass "V01 current image node $node_cur" || fail "V01 current image node $node_cur"

echo "== V02 quota and forged proxy header"
statuses=""
for i in $(seq 1 11); do
  s=$(code -X POST "$API/auth/login" -H 'content-type: application/json' \
    -H "x-forwarded-for: 203.0.113.$i" \
    -d '{"email":"quota-d143@example.test","password":"WrongPassword1!"}')
  statuses+="$s "
done
echo "login statuses: $statuses" >>"$EVIDENCE/quota.txt"
last=${statuses% }; last=${last##* }
[[ $last == 429 ]] && pass "V02 11th login same account -> 429 despite rotated X-Forwarded-For" \
  || fail "V02 11th login -> $last ($statuses)"

echo "== V03 log redaction"
code -X POST "$API/auth/login" -H 'content-type: application/json' \
  -H "authorization: Bearer ${SENTINEL}TOKEN" -H "cookie: sid=${SENTINEL}COOKIE" \
  -d "{\"email\":\"redact-d143@example.test\",\"password\":\"${SENTINEL}PW\"}" >/dev/null
code "$API/vets/nearby?lat=${LAT_EXACT}&lng=106.7009123" >/dev/null
code -X POST "$API/auth/login" -H 'content-type: application/json' \
  -d "{\"email\": \"${SENTINEL}BROKEN" >/dev/null
sleep 2
docker logs d143-backend >"$EVIDENCE/backend.log" 2>&1
grep -q "$SENTINEL" "$EVIDENCE/backend.log" && fail "V03 sentinel found in logs" \
  || pass "V03 no token/cookie/password/body sentinel in logs"
grep -q "$LAT_EXACT" "$EVIDENCE/backend.log" && fail "V03 exact latitude in logs" \
  || pass "V03 exact GPS query redacted"
body=$(curl -s -X POST "$API/auth/login" -H 'content-type: application/json' -d '{bad')
grep -qiE 'stack|node_modules|/app/' <<<"$body" && fail "V03 error body leaks internals" \
  || pass "V03 malformed body error has no stack/path"

echo "== V04 dependency outage and recovery"
check_dependency_outage postgres
check_dependency_outage redis
login_during=$( { docker compose -p "$PROJECT" stop redis >/dev/null; \
  code -X POST "$API/auth/login" -H 'content-type: application/json' \
  -d '{"email":"outage-d143@example.test","password":"WrongPassword1!"}'; } )
docker compose -p "$PROJECT" start redis >/dev/null; wait_ready 90 >/dev/null
[[ $login_during =~ ^(429|503|500)$ ]] && pass "V04 login with quota store down fails closed ($login_during)" \
  || fail "V04 login with quota store down returned $login_during"

echo "== V04 rollback and roll-forward"
run_backend "$PREV_IMAGE"
t=$(wait_ready 120); node_prev=$(docker exec d143-backend node -v 2>/dev/null)
[[ $t -ge 0 ]] && pass "rollback to previous image ready in ${t}s (node $node_prev)" || fail "rollback not ready"
run_backend "$CUR_IMAGE"
t=$(wait_ready 120); node_back=$(docker exec d143-backend node -v 2>/dev/null)
[[ $t -ge 0 && $node_back == v22.* ]] && pass "roll-forward ready in ${t}s (node $node_back)" || fail "roll-forward failed"
hdrs=$(curl -sI "$API/health" | grep -ciE 'strict-transport|nosniff|x-frame|content-security|referrer-policy')
[[ $hdrs == 5 ]] && pass "readback: 5 security headers after roll-forward" || fail "readback headers $hdrs/5"

echo "== cleanup"
docker rm -f d143-backend >/dev/null
docker compose -p "$PROJECT" down -v >/dev/null
git worktree remove --force /tmp/d143-prev
left=$(docker ps -aq --filter "name=d143" | wc -l)
[[ $left == 0 ]] && pass "cleanup: no drill containers left" || fail "cleanup: $left containers left"

echo "== result: $FAILS failure(s)"
exit "$FAILS"
