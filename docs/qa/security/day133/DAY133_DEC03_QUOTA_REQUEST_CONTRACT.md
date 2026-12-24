# Day 133 — DEC-03 quota, provider budget and request envelope

**Decision:** `LOCKED_FOR_D133`  
**Date:** 2026-09-25  
**Owner approval:** user instruction to continue Day 133 after the blocked preflight exposed the missing quota decision  
**Scope:** distributed abuse controls, metered side effects, request bounds and client recovery. Token, key and trusted-proxy values remain governed by the Day 131 DEC-03 contract.

This contract is deliberately conservative for the prelaunch environment. The limits are fixed before RED/GREEN execution. A failing test may reveal a defect, but it may not be used to relax an expected limit merely to obtain a PASS.

## Identity and storage contract

1. Production counters and leases use Redis. There is no in-memory or per-process fallback.
2. A quota decision that depends on Redis fails closed with HTTP `503`, stable code `SEC_002`, and `Retry-After: 5`.
3. A consumed quota returns HTTP `429`, stable code `SEC_001`, and an integer `Retry-After` not smaller than the remaining window.
4. Redis keys contain only a versioned namespace, action ID, window and an HMAC-SHA256 digest of the normalized dimension. Raw email, user ID, token, IP, thread ID or object ID is never stored in a key or written to quota logs.
5. The HMAC key is derived from the configured access-token secret with the fixed context `pawmate-abuse-key-v1`; the derived value is never used to sign tokens.
6. Client IP is `request.ip` after Fastify applies the explicit Day 131 trusted-proxy allowlist. Forwarded headers from an untrusted peer do not create a new quota identity.
7. Each request consumes all applicable dimensions atomically. A rejected request consumes none of them and cannot partially charge a provider budget.
8. Fixed-window counters are acceptable for Day 133 only when the response exposes the real remaining TTL and the N−1/N/N+1/reset boundaries are proven against Redis.

## Locked action quotas

`account` means normalized email before authentication and verified PawMate user ID after authentication. `resource` is the owning thread, listing, review or rescue case. `global` is one application-wide provider budget.

| Action | IP limit | Account/session limit | Resource/bytes/concurrency limit | Window |
|---|---:|---:|---:|---:|
| `auth.register` | 10 | 3 per email | email-provider global 100 | 15 min / 24 h / 1 h |
| `auth.verify` | 30 | 10 per verification-token digest | — | 15 min |
| `auth.resend` | 10 | 3 per email | email-provider global 100 | 1 h |
| `auth.login` | 30 | 10 per email; existing account lockout remains authoritative | — | 15 min |
| `auth.refresh` | 120 | 30 per session-token digest | — | 15 min |
| `auth.oauth` | 20 | 10 per provider-credential digest | — | 15 min |
| `auth.logout` | 60 | 20 per session-token digest | — | 15 min |
| `discovery.read` (vet/map/rescue/adoption lists and details) | 120 | — | — | 1 min |
| `rescue.write` | 120 | 60 | 30 per case/draft when present | 15 min |
| `rescue.comment` | 120 | 30 | 20 per case | 5 min |
| `chat.message` | 120 | 30 | 20 per thread | 5 min |
| `chat.read-state` | 240 | 120 | 120 per thread | 15 min |
| `adoption.request` | 60 | 20 | 200 per listing (was 5, see amendment) | 24 h |
| `adoption.decision` | 120 | 60 | 30 per listing | 1 h |
| `review.create` | 60 | 10 | 200 per vet (was 5, see amendment) | 24 h |
| `review.helpful` | 120 | 60 | 20 per review | 1 h |
| `review.report` | 60 | 10 | 10 per review | 24 h |
| `upload.ticket` | 40 | 20 | 100 MiB/account/hour; 2 GiB global/day; at most 3 open leases/account | 1 h / 24 h / 15 min lease |
| `upload.inline-photo` | 20 | 10 | 50 MiB/account/day; 1 GiB global/day; at most 2 active requests/account | 1 h / 24 h / request lifetime |

**Amendment 2026-12-23 (BUG-014, owner chose to fix it):** the limit of 5 per listing and per vet was shared by all users. The sixth person was refused, and one account could block a clinic or listing for 24 hours. The per-account limits stay; the shared limit is now 200 and only stops floods.

The byte charge uses the declared decoded byte count when a signed upload is requested and the decoded byte count for inline base64 photos. Existing MIME, decoded-size, ownership, integrity and completion checks remain mandatory. A rejected quota decision occurs before email, signed-URL, object, message, review or report side effects.

## Provider and cost-stop contract

- Email verification and resend share the global `100/hour` provider budget and the per-email limits above. The provider is never called after a rejected or unavailable quota decision.
- Signed upload tickets share `2 GiB/day` and inline photos share `1 GiB/day`. No API request can reserve more than the existing per-object media limit.
- Crossing 80% of a global provider budget emits one non-secret warning per window. Reaching 100% stops the corresponding side effect with `429`; it does not silently auto-verify an account or fall back to another provider.
- Retries with the same accepted idempotency key reuse the original business result and must not double-charge bytes or provider side effects. Invalid/rejected requests do not create a provider side effect.
- Day 133 does not change a Supabase plan, provider dashboard quota, bucket state or billing configuration.

## Request envelope

| Control | Locked value |
|---|---|
| General JSON body | 1 MiB maximum |
| Inline photo request body | 7 MiB maximum, while decoded image remains at most 5 MiB |
| Server request timeout | 15 seconds for ordinary API work |
| External provider operation | 10-second bounded wait; timeout is an unavailable-provider result, never an unlimited retry |
| Client retry | At most 2 automatic retries for transient `429/503`; honor `Retry-After`, add bounded jitter, and never retry credential/validation failures |
| Accessibility | A limited action keeps the entered form state, exposes a Vietnamese status message/live region and a deterministic retry time; it never traps focus or disables manual recovery permanently |

The API may finish an already accepted durable business operation after a client disconnect only when the operation is idempotent. It must not start a metered side effect after its quota/lease has expired.

## Enumeration and logging

1. Register, resend, verification and login retain their existing account-enumeration-safe external contract. Quota responses do not reveal whether an email, user, session, listing, thread or review exists.
2. Logs may include action ID, decision, window, remaining count, request ID and digest prefix of at most 12 hexadecimal characters. They may not include credentials, JWTs, refresh tokens, verification tokens, raw email, raw IP, media bytes or provider secrets.
3. Account lockout is not used as the only IP-abuse control. An attacker rotating account identifiers remains bounded by IP/global limits; an attacker spoofing forwarding headers remains one `request.ip` identity unless the peer is explicitly trusted.

## Rollback and stop conditions

- Rollback removes only the Day 133 code and namespaced fixture keys. Never use `FLUSHALL`, wildcard-delete unrelated keys or load production traffic into a test.
- A Redis/provider outage, duplicate side effect, quota bypass across two API instances, stale session revival, missing `Retry-After`, credential leakage or unlimited fallback is a Day 133 blocker.
- Limits may be tuned only through a new documented decision with owner approval and a fresh boundary test; tuning is not part of an automatic repair cycle.

