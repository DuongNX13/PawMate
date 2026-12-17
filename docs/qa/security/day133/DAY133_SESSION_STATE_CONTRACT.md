# Day 133 — Session refresh race and reuse state contract

**Decision:** `LOCKED_FOR_D133`  
**Date:** 2026-09-25  
**Scope:** one-time refresh rotation, concurrent mobile refresh and replay response.

## State machine

1. A refresh token is one-time-use. The first atomic compare-and-rotate wins.
2. The stored session keeps only the current refresh-token hash plus the immediately previous hash and `rotatedAt`. No raw token is persisted.
3. A losing request that presents the immediately previous hash no more than **5 seconds** after `rotatedAt` is treated as a concurrent duplicate. It returns `401/AUTH_007`, does not return either token set, and does not revoke the winning session.
4. The same previous hash after 5 seconds is reuse. It returns `401/AUTH_009` and revokes every active session for that user.
5. Any hash that is neither current nor the immediately previous hash is reuse and revokes every active session.
6. If the session is already revoked or missing, refresh returns `401/AUTH_009`; it does not resurrect state.
7. Logout revokes all active sessions for the user. Access tokens whose session was revoked fail on every API instance.
8. The grace is not an overlap in which two refresh requests succeed. Exactly one request succeeds and only its returned token pair remains usable.

The 5-second value is fixed before implementation and is not tuned after observing test results.

