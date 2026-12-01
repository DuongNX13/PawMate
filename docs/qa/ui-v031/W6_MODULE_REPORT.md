# W6 Module Migration Report

Baseline: `UI-CC-2026-07-21-G4B`  
Execution date: `2026-07-21`  
Verdict: `IMPLEMENTATION_PASS / UPSTREAM_W3_CONDITIONAL`

## Outcome

All five W6 module subgates pass their scoped implementation and regression
checks. The runtime denominator is now explicit and reproducible: 50 Tier A
goldens, 18 Tier B goldens, and 3 staged Rescue goldens. All 71 artifacts exist,
match their recorded SHA-256, and pass a comparison run without golden updates.

This does not silently waive the W3 design gap. W3 still has only 15 of the 77
requested responsive Figma frames, so W4-W9 remain conditional until that design
input is approved or completed. Runtime UI and code quality evidence are green.

## Module subgates

| Subgate | Scope and fixes | Focused proof | Result |
|---|---|---|---|
| W6-A | Auth/Onboarding; adaptive back behavior; Register hero asset stripped of the baked-in Back control; compact viewport coverage | `W6/A/root-verification/codex-rtk-safe-20260721-185815-615daac0.raw.txt`: 81 pass, 1 intentional skip | PASS |
| W6-B | Pet/Home/Profile; real reminder snooze for `Để sau`; adaptive date picker; Home card and CTA alignment | focused suites under `W6/B/root-verification/`: 51 functional and 13 visual checks pass | PASS |
| W6-C | Vet; real clipboard share, adaptive back, safe preview sheet, compact map panel with non-overlap assertion | `W6/C/root-verification/codex-rtk-safe-20260721-183423-fd0b791f.raw.txt`: 53 pass; W6 runtime run rechecks all Vet goldens | PASS |
| W6-D | Health/Reminder/Notification; adaptive picker/action-sheet migration; compact CTA and keyboard-safe sheets | `W6/D/root-verification/codex-rtk-safe-20260721-183614-2c5d8061.raw.txt`: 32 pass; 7 module goldens pass | PASS |
| W6-E | Rescue staged fail-closed UI; no fabricated cases, map, counts, or create CTA while flags are off | `W6/E/root-verification/codex-rtk-safe-20260721-183856-8c448f89.raw.txt`: 25 pass; 3 Rescue goldens pass in the final runtime run | PASS |

## Golden denominator

- Contract matrix: `docs/qa/ui-v031/W6_RUNTIME_GOLDEN_MATRIX.csv`.
- Hash manifest: `docs/qa/ui-v031/W6_RUNTIME_GOLDEN_HASHES.json`.
- Counts: Tier A `50`, Tier B `18`, Rescue staged `3`, total `71`.
- Platform primitives from W4: `12`; minimum runtime visual set is therefore
  `83`.
- Defect-specific extras are deliberately excluded from the denominator:
  Profile `412x915`, OTP-expired state, and the 12 Day 10 foundation goldens.
- Comparison proof without `--update-goldens`:
  `W6/runtime-goldens/root-verification/codex-rtk-safe-20260721-185220-2e2f8028.raw.txt`;
  73 visual tests pass (71 contract rows plus 2 defect-specific extras).

## Visual review and accepted rebaselines

- Ten Tier A `320x568` renders and six Tier B `360x844` renders were visually
  inspected.
- The Register hero contained a historical Back control inside the raster. The
  source asset was backed up under `W6/A/pre-snapshot`, edited with ImageGen to
  remove only that control, then resized deterministically for the app bundle.
- Vet Map compact mode originally let the preview panel cover the location
  banner. The panel now has a compact-height composition and a geometry
  assertion proving `panel.top >= banner.bottom` at `320x568`.
- Twelve Day 10 foundation masters were rebaselined only after master/test pairs
  were inspected. The differences were approved Chocomint skeleton/elevation and
  button-placement changes, not hidden product failures.

## Wave exit gates

| Gate | Result | Evidence |
|---|---|---|
| `flutter analyze --no-pub` | PASS, no issues | `W6/root-verification/codex-rtk-safe-20260721-185444-a49f4958.raw.txt` |
| Full `flutter test --no-pub` | PASS, 405 pass + 1 intentional skip | `W6/root-verification/codex-rtk-safe-20260721-185630-43aace79.raw.txt` |
| Runtime goldens | PASS, 71/71 contract rows; 73/73 executed including extras | `W6_RUNTIME_GOLDEN_MATRIX.csv` and runtime proof above |
| Platform primitive goldens | PASS, 12/12 | W4 platform primitive evidence |
| Enabled no-op CTA scan | PASS, zero empty handlers; only the honest placeholder import remains | scoped `rg` scan of `mobile/lib/**/*.dart` |
| Rescue feature flags | PASS, browse/create remain off and UI fails closed | W6-E tests and 3 Rescue goldens |
| Day 37/38 protected paths | PASS, 182 unchanged; added/removed/modified all zero | `W6/root-verification/protected-paths-pass.json` |

## Open gate

There is no remaining P0/P1 implementation blocker inside W6. The only inherited
gate is W3 responsive design completeness (`15/77` Figma proof frames). Therefore
W7 may be executed only as a conditional implementation wave; final G4B cannot
be declared PASS until W3 is approved or completed.

## W8 Auth/Onboarding defect addendum — 2026-07-21

W8 returned two onboarding defects to W6-A. Progress rails now derive their top
position from the system safe-area inset, with a regression test at a 32dp top
padding. The onboarding dog raster also contained baked progress rails, camera
control, and a panel edge; ImageGen removed only those UI layers while the
original asset and five original masters were preserved in W8 evidence. The
approved W8 baseline passes 71 runtime plus 12 platform goldens and renders one
control layer on Android APIs 34, 35, and 36. This addendum does not waive the W3
or iOS exit gates.

## Product Owner P1-01 successor change — 2026-07-22

Change control `UI031-CHANGE-W8-P1-01-NO-RAILS-02` supersedes only the earlier
decision to retain Flutter progress rails. P1-01 now has no progress rails at
all. The clean dog raster is unchanged, and the real photo picker, rounded panel,
form fields, and actions remain. The prior W8 raster-fix manifest is preserved
as `W8_RUNTIME_GOLDEN_HASHES_ONBOARDING_RASTER_FIX_01.json`; the new W8 manifest
parents it and rebaselines exactly the same five P1-01 viewports. W3 and iOS
exit gates remain unchanged.

## Post-W3 revalidation addendum — 2026-07-22 17:18 ICT

The W3 responsive contract is now `PASS` at 77/77, so the inherited W3
condition is cleared. Exact W6 checks were rerun with no golden updates:

| Gate | Result | Evidence |
|---|---|---|
| Full `flutter test --no-pub` | `PASS`, 411 tests plus one intentional skip, exit 0 | `output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W6/post-w3-revalidation-20260722/codex-rtk-safe-20260722-171602-e7e94923.raw.txt` |
| Visual subset | `PASS`, 85 checks, exit 0 | `output-evidence/ui-v031/UI-CC-2026-07-21-G4B/W6/post-w3-revalidation-20260722/codex-rtk-safe-20260722-171822-63e49faf.raw.txt` |

Formal W6 status is promoted to `PASS`. Rescue browse/create flags remain off
and fail closed. W7 post-change iOS and W8 row-level accessibility evidence
remain independent downstream gates.
