# Day 131 — JWT rollout and rollback note

This is a deployment plan, not evidence of a deployment or live key rotation.

## Compatibility boundary

- Day 131-issued access and refresh tokens carry distinct `kid` values, `HS256`, `iss=pawmate-api`, `aud=pawmate-mobile`, and an explicit token type. The verifier accepts the current key and at most one configured previous key **only when these claims are valid**.
- Pre-Day131 PawMate JWTs lack the new `kid`/issuer/audience contract. They are intentionally rejected; adding their old secret to the previous-key slot does not make them compatible. A deployment must therefore plan a user re-login and communicate it. Do not silently weaken verification to accept claimless legacy tokens.
- Do not combine this code rollout with a live secret rotation. No production key, cloud setting, or session was changed in Day 131.

## Bounded rollout

1. Inventory production token/key age and confirm whether forcing re-login is acceptable. This is an operator/product deployment decision, not an assumption made by the local test lane.
2. Deploy the new verifier with the currently uncompromised key material, distinct access/refresh key IDs, explicit environment values, and a planned re-login window. Confirm invalid config does not bind a listener and `/ready` is 200 only when DB and Redis are healthy.
3. In a separate rotation operation, configure one previous key per token class, then change the current key. Issue only with the new `kid`; verify two service instances accept current and previous tokens while their backing sessions remain valid.
4. Retire the previous access key no later than its 15-minute validity window and the previous refresh key no later than its configured refresh lifetime. Compromise requires immediate retirement; do not restore that key during rollback.
5. Revalidate login, refresh, logout, provider auth, readiness and audit logs in the authorized deployment lane before declaring production acceptance.

## Rollback

- Revert only the authorized application/config deployment while preserving a known-good copy of uncompromised signing keys and environment settings. Check whether the rollback binary can verify tokens issued after the forward deployment; otherwise require re-login.
- Never revert to development secrets, in-memory production stores, auto-email verification, wildcard trusted proxy, or a compromised retired key.
- If production must preserve pre-Day131 sessions without forced re-login, stop deployment and request a separately approved, time-bounded migration bridge with explicit negative tests. That bridge is not implemented in Day 131.

