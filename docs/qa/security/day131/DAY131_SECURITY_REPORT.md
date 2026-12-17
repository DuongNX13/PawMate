# Day 131 — Production config, secret and JWT fail-closed

**Status:** implementation and local validation complete; see the machine-validated exit gate for the authoritative decision.  
**Scope:** backend configuration, PawMate JWT verification/rotation, email/OAuth guards, liveness/readiness, and local disposable production-mode proof. No production deployment, live key rotation, cloud mutation, schema migration, or Day 132 work.

## Result by required validation

| ID | Evidence and oracle | Result |
|---|---|---|
| D131-V01 | Production-mode child process rejected weak secret, missing `DATABASE_URL`, and missing `REDIS_URL` with stable non-secret codes before a listener opened; valid fixture booted. Unit tests also reject equal, placeholder and trivially repeated secrets. | PASS |
| D131-V02 | Auth tests reject tampered, expired, wrong-algorithm, wrong-issuer, wrong-audience and wrong-type JWTs before session lookup. A protected HTTP `POST /pets` rejected a wrong-issuer token with 401; a valid token read an empty collection, proving no pet was created. | PASS |
| D131-V03 | Two AuthService instances sharing a session-store fixture accepted a versioned previous key during overlap and rejected it after retirement. With real disposable PostgreSQL and Redis, `/ready` changed 200 → 503 → 200 for each dependency while `/health` stayed 200; no in-memory production auth-store fallback. These are service-instance and local-process proofs, not a two-server production rollout. | PASS |
| D131-V04 | Production config forbids auto-email-verification fallback; production AuthService requires an email gateway, a verifier when social login is enabled, and user/session stores. Existing OAuth tests cover signature/audience/nonce/provider failure and provider-link conflict. Local startup canary did not expose synthetic key material in its logs. No live Supabase/provider request was made. | PASS within Day 131 local scope |

## Regression and integrity

- RED counterfactuals: the pre-fix configuration accepted a 48-character repeated secret; the pre-fix AuthService created in-memory stores in production. Both new tests failed for those behaviors and passed after the fixes. The original Day 131 test run also failed before the new config/token symbols existed; that compile failure is retained as history and not counted alone as behavioral proof.
- Final backend build and lint: exit 0. Full Jest coverage: 386 passed, 0 failed, 10 pre-existing conditional DB-integration skips across four suites; line coverage 82.63%. These skips are not counted as PASS and are not Day 131's DB/Redis outage oracle.
- `npm audit --omit=dev --json`: exit 0, zero production dependency findings at all severities. Prisma schema validation: exit 0.
- Final production-mode canary: `run-20260922-101500-r4`, nine checks PASS; exact owned API/Redis/PostgreSQL processes stopped, ports 31431/56380/55433 released and run-owned PostgreSQL data removed. Historical first canary was interrupted by a PowerShell/`pg_ctl` inherited-stream wait; this was a harness defect. Its remaining disposable data was removed after process and port ownership checks. The final canary used the corrected harness.
- D130 exit gate and the five baseline-protected files must match the Day 131 baseline; the exit validator checks this. No production/cloud mutation is claimed.

## Operational limits

- The local production-mode canary uses synthetic keys and disposable services. It does not prove deployed TLS, a real Supabase email delivery, live OAuth providers, production multi-instance rotation, or a device session migration. Those belong to authorized downstream validation.
- Older PawMate JWTs lacking `kid`/`iss`/`aud` are rejected. Before deployment, decide and communicate a forced re-login; see `DAY131_KEY_ROLLOUT_ROLLBACK.md`. No legacy bypass is present.
- The 10 conditional integration skips remain visible. Day 131's own real DB/Redis outage and recovery proof ran separately; the skipped suites are not silently marked green.

