# Day 111 — Entry contract

## Dependency and execution state

Day 110 is verified `PASS` with open P0/P1 = `0/0`. Day 111 is the only
active execution day. Day 112 remains `NOT_STARTED` until Day 111 has an exit
gate of `PASS` with no P0/P1 blocker.

## Scope

- Complete P2-13 Health Hub, including the emergency Vet filter handoff.
- Complete P2-14 Notification Preferences with persisted save/reopen behavior,
  error recovery and honest operating-system fallback.
- Complete P2-15 Privacy Defaults and enforce propagation to Rescue and Chat
  consumers without exposing more data than the selected policy permits.
- Complete P2-16 Profile Controls with explicit, non-accidental logout and
  account-deletion confirmations.
- Reuse the existing PawMate design system, route contracts and production
  feature availability. Do not create alternate UX or duplicate preference
  state owners.

## Primary production owners

- `mobile/lib/features/health_hub/**`
- `mobile/lib/features/preferences/**`
- `mobile/lib/features/profile/presentation/notification_preferences_screen.dart`
- `mobile/lib/features/profile/presentation/privacy_defaults_screen.dart`
- `mobile/lib/features/profile/presentation/profile_controls_screen.dart`
- Verified Rescue/Chat policy consumers only when a failing cross-feature
  contract demonstrates that a correction is required.
- `backend/src/features/preferences/**`
- `backend/src/services/preferences/**`
- `backend/src/routes/preferences.ts`

Schema, router, authentication, feature-flag, external-service and production
data changes require a verified defect plus an explicit Day 111 deviation.
Live database/cloud writes and production deployment are outside this lane.

## Required verification

- Save, reopen, refresh and failure paths preserve the authoritative
  preference state without optimistic drift.
- Notification permission denial or unsupported OS settings expose an honest
  fallback rather than reporting success.
- Privacy defaults are enforced by both client presentation and backend/data
  boundaries for Rescue and Chat.
- Emergency Vet navigation/filter context is deterministic and recoverable.
- Logout and account deletion require separate explicit confirmation; cancel
  is side-effect free and repeated activation cannot duplicate a destructive
  request.
- P2-13…P2-16 goldens and narrow/large-text states have no overflow, clipped
  CTA or hidden recovery action.
- Focused and module-wide mobile/backend tests, analyze, build, lint, Prisma
  validation and scoped integrity checks pass with open P0/P1 = `0/0`.

## Stop conditions

Stop Day 111 and keep Day 112 closed for a product/security/privacy defect, a
required schema or external-state change without approved deviation, an
unrecoverable destructive-action ambiguity, or a repeated gate failure after
one evidence-based correction cycle.
