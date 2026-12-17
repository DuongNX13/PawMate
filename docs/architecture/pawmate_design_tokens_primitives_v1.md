# PawMate Design Tokens and Primitive Contract v1

Status: `LOCKED_DAY_9`

## Source and decision rule

The contract follows this order: SRS/Day 8 product guards, actual native nodes
in Figma v0.27, Day 1 design-system rules, then current code as a migration
baseline only. The machine-readable source is
[`pawmate_design_tokens_primitives_v1.json`](pawmate_design_tokens_primitives_v1.json).

Ten representative frames were inspected: form, Home, Vet detail, Rescue list,
case detail, map, comment, chat, error and loading. Historical Figma variables
and styles are not treated as canonical because the file contains several old
versions. Evidence is stored in
[`figma_v027_token_audit.json`](../../temp/proof/day9_20260713/figma_v027_token_audit.json).

## Locked visual tokens

| Group | Canonical values |
|---|---|
| Brand | action `#B54D1D`; strong `#953604`; decorative `#FF8A5B`; soft `#FFECE6` |
| Surfaces | background `#FBF9F7`; surface `#FFFFFF`; muted `#F5F3F1`; container `#EFEDEC` |
| Text | primary `#1B1C1B`; secondary `#57423A`; muted `#8A7269`; accessible small label `#6B554C` |
| Care/status | green `#476550`; strong `#304D39`; soft `#C9EBD0`; error `#BA1A1A` |
| Border | default `#E5DAD5`; strong `#DEC0B6` |
| Spacing | `4, 8, 12, 16, 24, 32, 48, 64` |
| Radius | `4` checkbox; `8, 12, 16, 24`; `22` nav-active; `32` map-preview; `999` pill |
| Shadow | soft `0 4 10 rgba(15,23,42,.08)`; raised `0 8 24 rgba(15,23,42,.08)` |

`#8A7269` is allowed only as muted/supporting text because it reaches about
`4.26:1` on `#FBF9F7`. Small labels use `#6B554C`, which reaches about `6.60:1`.
White on `#B54D1D` reaches about `5.19:1`.

## Locked typography

All user-facing text uses `Be Vietnam Pro`; new code must not introduce Inter.

| Token | Size/line | Weight |
|---|---:|---:|
| Display | 32/40 | 700 |
| H1 | 28/36 | 700 |
| H2 | 24/32 | 700 |
| H3 | 20/28 | 700 |
| H4 | 18/28 | 700 |
| Body / Body Strong | 16/24 | 400 / 600 |
| Compact body / Label / Button | 14/20 | 400 / 600 / 700 |
| Caption | 12/18 | 400 |
| Overline / Micro | 11/16 / 10/15 | 700 |
| Nav inactive / active | 13/18 | 500 / 600 |

## Primitive API

| Primitive | Required API | States/variants | Non-negotiable rule |
|---|---|---|---|
| `PawMateButton` | `label`, `onPressed` | primary, secondary, ghost, danger; loading/disabled | 48px; solid primary; one primary per screen |
| `PawMateTextField` | `label` | default, focused, filled, error, disabled | visible label; corrective error; 48px minimum |
| `PawMateCard` | `child` | object, task, raised | 16px padding; 12px radius; no decorative nested cards |
| `PawMateChip` | `label` | filter, choice, status | 32px; pill; semantic label |
| `PawMateStatus` | `label`, `value` | neutral, attention, success, error, unresolved, resolved | never color-only; Rescue uses `Chưa thấy`/`Đã thấy` |
| `PawMateUploadTile` | `onPick` | empty, uploading, uploaded, error, disabled | explicit preview/retry/remove behavior |
| `PawMateFixedCtaBar` | `primaryAction` | optional secondary, keyboard-aware | safe-area aware and never covers content |
| `PawMateBottomNav` | `currentRoute` | one active item | exact `Home / Vet / Health / Rescue / Profile` shell |
| `PawMateTopBar` | `title` | back/actions optional | back target at least 48px |

Day 9 locks this API. Day 10 implements or migrates the shared widgets and
visual harness. `PrimaryGradientButton` is a compatibility component; new
primary actions must use the solid primary fill.

## Migration order

1. Day 10: theme, button/input/card/chip/status/upload/fixed CTA/top bar/bottom nav.
2. Day 13-16: Auth screens and error/loading states.
3. Day 18-21: Pet List/Form/Home/Profile.
4. Day 23-26: Vet Map/List/Detail/Review.
5. Day 27-30: Health/Reminder/Notification.
6. Day 39 onward: Rescue, Adoption, chat and preference flows.

The code audit found 113 hard-coded colors, 65 numeric radii and 453 numeric
spacing occurrences. These are migration inventory, not permission to refactor
all feature screens during Day 9. See
[`pawmate_design_token_usage_audit_v1.csv`](../qa/pawmate_design_token_usage_audit_v1.csv).

## Product guards

- Do not create `P2-00 Home Dashboard`.
- Do not change the five-item app shell.
- Adoption remains a Home subflow.
- Rescue status copy is only `Chưa thấy` and `Đã thấy`.
- Status mutation remains owner-only and backend-authorized.
