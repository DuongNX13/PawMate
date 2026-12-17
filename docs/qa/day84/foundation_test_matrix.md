# Day 84 — Foundation TEST matrix

All rows are P0/P1 and must execute. Day 84 is test-only; a failure creates a
defect for Day 85 and must not be fixed in production during this lane.

| ID | Priority | Contract | Test evidence |
|---|---|---|---|
| D84-TOKEN-01 | P0 | Palette/status/type/spacing/radius/motion/theme contract | `design_token_contract_test.dart` |
| D84-COMP-01 | P0 | Button/icon/card/chip/badge/avatar/media/state primitives | `day82_shared_primitives_test.dart`, `pawmate_primitives_test.dart` |
| D84-A11Y-01 | P0 | Semantics, focus order, enabled/disabled/loading/error names | `pawmate_foundation_interaction_test.dart` |
| D84-TARGET-01 | P0 | Android/labeled touch targets >=48dp | primitive + bottom-nav accessibility tests |
| D84-TEXT-10 | P1 | Text scale 1.0, no clipping/overflow | component catalog + Day 83 goldens |
| D84-TEXT-13 | P0 | Text scale 1.3, nav/CTA remains labeled and tappable | bottom-nav accessibility test |
| D84-TEXT-20 | P0 | Text scale 2.0, content-driven controls and recovery actions | primitive/foundation tests |
| D84-SAFE-01 | P0 | Top/bottom safe-area ownership; no duplicate home-indicator band | `day83_app_shell_test.dart` |
| D84-IME-01 | P0 | Fixed CTA remains visible and hit-testable above IME | foundation interaction tests |
| D84-ROUTE-01 | P0 | Five branch history, active reselect, root scroll-to-top | `stateful_shell_navigation_test.dart` |
| D84-ROUTE-02 | P0 | Deep-link/full-screen pages select adaptive Material/Cupertino page | router contract + stateful navigation tests |
| D84-PLAT-01 | P1 | Android back/dialog/date/time/action-sheet/bottom-nav variants | platform widget and golden tests |
| D84-PLAT-02 | P1 | iOS back/dialog/date/time/action-sheet/bottom-nav variants | platform widget and golden tests |
| D84-GOLD-01 | P0 | Day 10/83 deterministic component goldens and drift guard | foundation golden suites |
| D84-DRIFT-01 | P0 | Navigation icons and all production files unchanged | production hash verifier |

Denominator: **15/15 rows**. PASS requires every row executed and zero failed
P0/P1 row.
