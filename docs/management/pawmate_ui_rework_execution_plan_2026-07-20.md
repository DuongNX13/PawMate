# PawMate UI rework execution plan — v0.29/v0.30 Chocomint

Generated: 2026-07-20 18:00 (+07:00)

## Objective

Port the Flutter implementation to the locked Figma v0.29 full-flow and v0.30
responsive baseline after the compact CTA/nav and Chocomint comment fixes. Keep
the original Day 1–34 evidence immutable, execute the requested rework, rerun
the affected verification gates, and publish an append-only visual addendum.

Figma sources of truth:

- v0.29 full flow: `442:2`
- v0.30 responsive core: `444:3050`
- rollback snapshot: `447:4266`

## Scope lock

| Classification | Days | Execution rule |
|---|---|---|
| MUST REWORK | 9, 10, 13, 14, 18, 19, 23, 24, 27, 28 | Change the shared visual contract or the owning screen implementation, then run the nearest focused gate. |
| MUST REVALIDATE | 6, 11, 12, 15, 16, 20, 21, 25, 26, 29, 30, 31, 32, 33 | Do not change feature scope by default; rerun the gate against the new baseline and fix only observed UI regressions. |
| UNAFFECTED | 1, 2, 3, 4, 5, 7, 8, 17, 22, 34 | Preserve historical evidence and source. Day 34 remains the only roadmap `IN PROGRESS`; its Supabase/cloud status is not a UI sign-off. |

Historical ledger rows remain unchanged. This work is tracked as change control
`UI-CC-2026-07-20` and a new Day 33 visual addendum.

## Locked design contract

### Semantic colors

- `mint`: `#95D5B2`
- `brown`: `#5C3C25`
- `lightBeige`: `#E9F5DB`
- `deepGreen`: `#2D6A4F`
- `white`: `#FFFFFF`

Legacy token names may remain as compatibility aliases during migration, but
new feature code must consume semantic tokens. Contrast must be checked for
primary actions, text, nav labels, error, disabled, and focus states.

### Geometry, type, and interaction

- Bottom-nav shell: 70 px; active pill: 68 px; Rescue uses the exact v0.27
  shield silhouette (Brown inactive, White active).
- Normal buttons, fields, and semantic hit areas stay at least 48 px. Compact
  filters may look smaller only when their semantic wrapper remains 48 px.
- Page title 28/36 Bold; section 20/28 Bold; app-bar 18/24 Semibold; card
  title 16/24 Semibold; body 14/20; meta 12/16; field 16/24; button 16/24
  Semibold (compact action 14/20); micro/compact styles 12/16 or 10/15.
- 16 px page gutters, 12/16 radius rhythm, no horizontal text overflow, and
  explicit loading/empty/error/success/disabled/offline/permission states.

## Execution waves and gates

### W0 — prepare and baseline (Day 6 revalidation)

1. Record exact hashes, diffs, and an edit manifest for only the mobile files
   in this plan; preserve the dirty worktree and create a rollback directory.
2. Verify Figma source/snapshot references and the current Flutter toolchain.
3. Run a pre-edit focused smoke (`flutter analyze`, token/primitive/nav tests,
   and the existing foundation golden pilot). Record failures without masking
   unrelated pre-existing failures.

Stop if the manifest/rollback copy cannot be verified or if a command would
   touch backend/Day 34 artifacts.

### W1 — foundation rework (Days 9–10) and foundation revalidation (11–12)

Files: `app/theme/*`, `core/widgets/pawmate_*.dart`, navigation assets,
`test/test_support/*`, `test/visual/*`.

Tasks: migrate semantic Chocomint tokens, update the ColorScheme and shared
themes, split nav shell/active metrics, wire the exact Rescue asset, normalize
type roles, and preserve loading/focus/disabled/error semantics in Button,
Input, Card, Chip, CTA bar, TopBar, PageScaffold, StateView, Skeleton, Toast,
and UploadTile.

Gate: token/contrast tests, primitive interaction/semantics tests, foundation
goldens at 360/390/412/430, no horizontal overflow, and `flutter analyze`.
Then rerun Day 11/12 foundation + auth integration gates before feature work.

### W2 — auth rework (Days 13–14) and revalidation (15–16)

Files: onboarding, login, register, OTP screens and their scoped widgets/tests.

Port P1-01..P1-04 to the new type/color/field/CTA contract. Verify default,
loading, validation/error, success, keyboard, draft/session, and long-copy
states. Run auth focused tests, phase1 entry/register/OTP/auth screenshot
goldens, accessibility, and auth integration/G3.

### W3 — pet/home/profile rework (Days 18–19) and revalidation (20–21)

Files: pet list/form/avatar widgets, Home implementation, Profile, shared CTA
and nav usage, scoped tests/goldens.

Port P1-05/P1-06/P1-07/P1-16, including Golden card media/fallback, selected-pet
state, fixed CTA, empty/loading/error/offline states, and route/back behavior.
Run pet/home/profile focused tests, 390 + 360/412/430 goldens and Day 20/21
journeys/G3A.

### W4 — vet rework (Days 23–24) and revalidation (25–26)

Files: map, map canvas, preview sheet, list, detail, actions, review widgets.

Port P1-08..P1-11. Remove empty clipped filter affordances, keep `Bật ngay`
semantically >=48 px, align map/list/detail/review density, and preserve
permission/map-unavailable/auth/upload/error states. Run vet goldens, focus and
semantics checks, Day 25 journey and G3B integration.

### W5 — health/reminder/notification rework (Days 27–28) and revalidation (29–30)

Files: health timeline/add event, reminder calendar, notification center and
scoped tests/goldens.

Port P1-12..P1-15 to the compact Chocomint card/filter/CTA contract. Check
calendar density, unread/read states, network failure and draft retention,
overdue/snooze/done/delete, and deep-link/offline fallback. Run module tests,
Day 27/28 goldens, persistence/E2E checks, and G3C.

### W6 — acceptance revalidation (Days 31–33)

Run all 16 Phase 1 screens against v0.29/v0.30 at 390 and representative
360/412/430 widths; inspect overflow, keyboard/focus, semantics, contrast,
loading/empty/error/disabled/offline/permission states, and image fallbacks.
Run full mobile/backend/integration gates, coverage/dependency audits where
available, and a final critical-journey smoke. Fix only defects discovered in
this change control. Publish an append-only Day 33/G4 visual addendum with
links to screenshots, reports, hashes, commands, and known gaps.

## Shared verification rules

- Each wave must have focused test output, visual evidence, and an analyze
  result before the next wave starts.
- P0/P1 UI defects block advancement; stay in the current wave and add a
  regression test. Do not rewrite historical PASS rows.
- Screenshots are design evidence only; runtime/golden/a11y results are needed
  for implementation sign-off.
- Preserve Day 34 backend files and its cloud migration blocker status.
- Before final delivery, compare all changed screens to the Figma export set,
  check the edit manifest, and document any un-runnable gate explicitly.

## Planned evidence

- Change-control plan: this file.
- Scoped backup/manifest: `docs/design/artifacts/ui-rework-backup-2026-07-20/`.
- Wave reports: `docs/qa/ui-rework-2026-07-20/`.
- Final addendum: `docs/engineering/day33_ui_rework_g4_addendum_2026-07-20.md`.

Status at creation: `PREPARED`; implementation begins only after W0 manifest
and baseline proof are recorded.
