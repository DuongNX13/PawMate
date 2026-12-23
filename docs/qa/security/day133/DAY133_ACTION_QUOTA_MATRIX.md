# Day 133 — Action quota and recovery matrix

**Contract source:** `DAY133_DEC03_QUOTA_REQUEST_CONTRACT.md`  
**Runtime namespace:** `pawmate:q:v1` plus a run-owned proof suffix  
**Production store:** Redis only; unavailable/malformed Redis fails closed with `503/SEC_002` and `Retry-After: 5`.

| Action | IP | Account/session | Resource/provider/bytes | Window | Primary side effect protected |
|---|---:|---:|---:|---:|---|
| `auth.register` | 10/15m | 3/email/24h | email provider 100/h | mixed | verification email |
| `auth.verify` | 30/15m | 10/token/15m | — | 15m | account verification |
| `auth.resend` | 10/h | 3/email/h | email provider 100/h | 1h | verification email |
| `auth.login` | 30/15m | 10/email/15m | existing lockout remains separate | 15m | session creation |
| `auth.refresh` | 120/15m | 30/session/15m | atomic one-winner rotation | 15m | token rotation |
| `auth.oauth` | 20/15m | 10/credential/15m | external provider deadline 10s | 15m | OAuth verification/session |
| `auth.logout` | 60/15m | 20/session/15m | revoke all user sessions | 15m | session revocation |
| `account.delete-code` | 10/h | 3/email/h | email provider 100/h | 1h | account deletion email |
| `account.delete-confirm` | 30/15m | 5/email/15m and 20/email/24h | — | mixed | account deletion |
| `discovery.read` | 120/min | — | — | 1m | vet/rescue/adoption reads |
| `rescue.write` | 120/15m | 60/15m | 30/case or draft/15m | 15m | rescue mutation |
| `rescue.comment` | 120/5m | 30/5m | 20/case/5m | 5m | comment creation |
| `chat.message` | 120/5m | 30/5m | 20/thread/5m | 5m | message creation |
| `chat.read-state` | 240/15m | 120/15m | 120/thread/15m | 15m | read receipt |
| `adoption.request` | 60/24h | 20/24h | 200/listing/24h | 24h | request creation |
| `adoption.decision` | 120/h | 60/h | 30/listing/h | 1h | request decision |
| `review.create` | 60/24h | 10/24h | 200/vet/24h | 24h | review creation |
| `review.helpful` | 120/h | 60/h | 20/review/h | 1h | helpful vote |
| `review.report` | 60/24h | 10/24h | 10/review/24h | 24h | report creation |
| `account.accept-terms` | 120/h | 20/h | — | 1h | consent to terms and privacy policy |
| `safety.write` | 120/h | 30/h | — | 1h | content report, block and unblock |
| `upload.ticket` | 40/h | 20/h and 100 MiB/h | 2 GiB global/day; 3 open leases/account, 15m | mixed | signed upload reservation |
| `upload.inline-photo` | 20/h | 10/h and 50 MiB/day | 1 GiB global/day; 2 active/account | mixed | inline photo mutation |

## Shared invariants

- Every applicable dimension is evaluated and charged in one Redis Lua transaction. A rejection charges no dimension.
- Redis keys use HMAC-SHA256 digests; raw IP, email, user/session/thread/object identifiers and credentials are absent.
- Idempotency replay reuses the accepted decision and does not double-charge provider or byte budgets.
- Crossing 80% of a global provider budget emits one non-secret warning per window. The cap returns `429/SEC_001` with the actual Redis TTL.
- Upload capacity is leased before the side effect, then bound or cancelled. Cleanup failures after a completed business operation are logged and remain recoverable by lease TTL.
- General request bodies remain at 1 MiB; inline-photo request bodies use the explicit 7 MiB envelope while decoded media stays at most 5 MiB.

## Client recovery

Flutter automatically retries at most twice only for `429/503`, only for GET/HEAD/OPTIONS or an idempotency-key write, and only when integer `Retry-After` is at most five seconds. Authentication endpoints, streams, validation failures and unsafe writes are never automatically retried. Jitter is bounded to 0–250 ms; connect/send/receive timeouts are ten seconds.

## Proof mapping

| Requirement | Primary evidence |
|---|---|
| N−1/N/N+1, reset and atomic dimensions | `day133.action-quota.test.ts`; real Redis quota proof |
| Two API instances and account rotation | real Redis quota proof |
| Byte race, idempotency and open leases | real Redis quota proof |
| Redis outage/recovery and no identity leak | real Redis quota proof |
| Refresh race, replay and logout | `day133.session-race.test.ts`; real Redis session proof |
| Enumeration, provider outage and lockout-DoS resistance | `day133.auth-enumeration.test.ts` |
| Provider 10-second bound/no retry | `day133.provider-timeout.test.ts` |
| Mobile retry/recovery envelope | `day133_bounded_retry_test.dart` |

