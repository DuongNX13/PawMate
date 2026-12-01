# Day 133 — Scope correction

**Date:** 2026-09-28  
**Decision:** `DOCUMENTED_CORRECTION`  
**Reason:** the entry allowlist described route/security/test surfaces but omitted the existing auth session repository and auth service that own the refresh state machine and enumeration behavior required by D133-T02/D133-T04. It also omitted test-only proof scripts and two pre-existing integration-test fakes that had to follow the D132 `threadId` interface.

This correction does not rewrite `D133-ENTRY-20260925.json`. The original gate remains immutable evidence. It records the minimum additional paths needed to execute the already-approved Day 133 contract:

- `backend/src/repositories/redis-auth-session-store.ts`
- `backend/src/services/auth/auth-service.ts`
- `backend/src/integrations/oauth-verifier.ts`
- `backend/scripts/day133-auth-session-proof.ts`
- `backend/scripts/day133-redis-proof.ts`
- `mobile/integration_test/day112_adoption_chat_preferences_device_test.dart`
- `mobile/integration_test/ui_a11y_adoption_request_chat_large_text_device_test.dart`

The two integration-test files contain fake implementations only. Their change supplies the already-required `threadId`; it does not alter production navigation, API contracts or business behavior.

No backend schema, lockfile, Supabase bucket/policy, provider plan, feature flag or live account was changed for Day 133. Redis proof used only the namespaced local fixture and exact-key cleanup; `FLUSHALL` and wildcard cleanup were not used.

**Stop condition:** any path outside the entry allowlist and this correction that is needed to claim a Day 133 behavior must be documented before exit validation. Historical changes from earlier Days in the dirty worktree are not attributed to Day 133.

