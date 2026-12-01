# Day 131 — DEC-03 config and token contract

**Decision:** `LOCKED_FOR_D131`  
**Date:** 2026-09-21  
**Owner approval:** user instruction to execute Day 131 after the Day 130 PASS gate  
**Scope:** production configuration, PawMate JWTs, trusted-proxy input and dependency readiness. Action quotas and provider cost caps remain owned by Day 133.

## Locked values

| Control | Day 131 contract |
|---|---|
| Access-token lifetime | 15 minutes; production configuration may not exceed 15 minutes |
| Refresh-token lifetime | 30 days when `rememberMe=true`; otherwise at most 7 days; production configuration may not exceed 30 days |
| Signing algorithm | `HS256` only for PawMate access and refresh tokens; verification uses an explicit algorithm allowlist |
| Issuer / audience | `pawmate-api` / `pawmate-mobile`; both are mandatory and verified |
| Clock tolerance | 30 seconds by default, production maximum 60 seconds |
| Key strength | Access and refresh secrets are independent, at least 32 UTF-8 bytes, and may not use known development/placeholder values |
| Key identity | Access and refresh current `kid` values are non-empty and distinct |
| Rotation overlap | Exactly one optional previous key per token class, verify-only. An ID and secret must be supplied together. Previous IDs must differ from current IDs and from each other. |
| Rotation retirement | Remove a previous access key no later than its 15-minute validity window and a previous refresh key no later than its configured refresh lifetime. A compromised key is revoked immediately rather than restored during rollback. |
| Production persistence | `DATABASE_URL` and `REDIS_URL` are required. Production may not fall back to in-memory user/session stores. |
| Email verification | Supabase URL, publishable/anon key and service/secret key are required. `AUTH_EMAIL_RATE_LIMIT_AUTO_VERIFY_FALLBACK` must be false in production. |
| Social login | When enabled, the configured verifier must validate provider signature, issuer, audience and nonce where required. Existing provider-account conflict protection remains mandatory. |
| Trusted proxy | Default is no trusted proxy. If used, `TRUSTED_PROXY_CIDRS` is an explicit comma-separated IP/CIDR allowlist; `true`, `*`, `0.0.0.0/0` and `::/0` are rejected. |
| Dependency health | `/health` is liveness only. `/ready` rechecks required dependencies, returns 200 only when all are healthy and 503 without leaking connection details otherwise. |

## Environment keys

- `AUTH_TOKEN_ALGORITHM=HS256`
- `AUTH_TOKEN_ISSUER=pawmate-api`
- `AUTH_TOKEN_AUDIENCE=pawmate-mobile`
- `AUTH_TOKEN_CLOCK_TOLERANCE_SECONDS=30`
- `AUTH_ACCESS_TOKEN_KEY_ID=access-v1`
- `AUTH_REFRESH_TOKEN_KEY_ID=refresh-v1`
- Optional verify-only pairs:
  - `AUTH_PREVIOUS_ACCESS_TOKEN_KEY_ID` + `AUTH_PREVIOUS_ACCESS_TOKEN_SECRET`
  - `AUTH_PREVIOUS_REFRESH_TOKEN_KEY_ID` + `AUTH_PREVIOUS_REFRESH_TOKEN_SECRET`
- Optional explicit proxy allowlist: `TRUSTED_PROXY_CIDRS`

## Startup and readiness contract

1. Parse and validate configuration before constructing a Fastify server or binding a port.
2. Invalid production configuration exits with a stable non-secret error code and never serves traffic.
3. Valid configuration may start while an external dependency is temporarily unavailable, but `/ready` must stay 503 until recovery.
4. Dependency failure never activates in-memory auth/session fallback.
5. Startup and readiness output must not contain secret values, credentials or database/Redis URLs.

## Compatibility and rollback

1. Deploy readers first with the new current key and the old key in the single previous slot.
2. Issue only with the new current `kid`; accept the previous `kid` only during the bounded overlap.
3. After the maximum old-token lifetime, remove the previous key and verify that old tokens are rejected.
4. Rollback may restore application code while retaining uncompromised current/previous key material. Never re-enable a compromised retired key.
5. This Day does not rotate any live production key and does not mutate a cloud control plane.

## Deferred part of DEC-03

Per-action quotas and provider cost caps remain `OPEN_FOR_D133`. Day 131 does not invent or enforce those values and cannot be cited as their approval.

