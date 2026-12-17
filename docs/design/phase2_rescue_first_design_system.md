# PawMate Phase 2 Rescue-First Design System

Date: `2026-05-14`
Updated: `2026-05-18`
Source Figma file: `Pawmate Desgin`
Source page: `PawMate Stitch Intake`

## Objective

Phase 2 must stay visually consistent with the Phase 1 PawMate design while expanding into rescue, community, adoption, chat, and knowledge flows.

The design direction remains `PawMate Hearth`: warm, trustworthy, calm, and readable for Vietnamese pet owners. Rescue screens should feel urgent enough to act, but not alarmist or visually noisy.

## Figma Artifacts

- Design system section: `Phase 2 - Rescue First Design System + SRS Screens`
- Historical skeleton board: `Phase 2 Mobile Screens - v0.1 Rescue-First`
- Superseded high-fidelity board: `Phase 2 Mobile Screens - v0.2 High Fidelity Confirmed Style - CLEAN`
- Superseded correction board: `Phase 2 Mobile Screens - v0.3 Phase1 Nav + UUPM QA - FINAL`
- Superseded spacing/alignment QA board: `Phase 2 Mobile Screens - v0.3.1 Spacing + Alignment QA - FINAL`
- Current editable baseline board: `Phase 2 Mobile Screens - v0.4 Editable Elements + Pixel Specs - FINAL`
- Current Figma section id: `143:10175`
- Current design lock frame: `P2-00 Design System Lock`
- v0.2 is retained for comparison only because it used inconsistent type scale and the wrong Phase 1 navigation structure.
- v0.3 is retained for comparison only because the spacing/alignment QA found crowded paired cards and dense two-column rows.
- v0.3.1 is retained for comparison only because it fixed bitmap spacing but was still image-backed and not inspectable as real Figma layers.
- v0.4 is the current source of truth because every screen is rebuilt from editable Figma frames, text, rectangles, ellipses, local text styles, paint styles, and pixel-named layers.
- v0.1 support frames kept for comparison only:
  - `P2 Design System Lock`
  - `P2 SRS Sheet Map`
- Component drafts:
  - `PawMate P2/CTA Primary`
  - `PawMate P2/Card Base`

## Locked Tokens

Use these as the Phase 2 source of truth unless a later design review explicitly changes them.

| Token | Value | Use |
| --- | --- | --- |
| Primary Action | `#B54D1D` | Filled CTA with white text |
| Primary Soft | `#FCE7DD` | Rescue cards, alert surfaces, selected warm states |
| Brand Decorative Orange | `#FF8A5B` | Decorative cue only, not white-text CTA |
| Secondary Blue | `#2D5A88` | Map, trust states, secondary action, navigation |
| Secondary Soft | `#EAF3FF` | Map/info cards, neutral rescue/community surfaces |
| Tertiary Yellow | `#FFD700` | Rating, confidence, friendly highlight |
| Background | `#F8F6F2` | Warm mobile canvas for Phase 2 high-fidelity screens |
| Surface | `#FFFFFF` | Cards, sheets, app bars, bottom nav |
| Text Primary | `#191C1D` | Main text |
| Text Secondary | `#6B7280` | Metadata and secondary body |
| Border | `#E1E3E4` | Inputs, dividers, subtle cards |

## Typography Rules

- Use `Be Vietnam Pro` for all user-facing Vietnamese text.
- Letter spacing stays `0`.
- Display `30/40`: rare hero only, not cards or compact panels.
- Screen title `26/36`: top-level screen titles.
- Section title `20/28`: page sections and high-emphasis compact panels.
- Card title `16/24`: dense mobile cards.
- Body `14/22`: normal content.
- Meta `12/18`: chips, bottom nav labels, metadata.
- Button `14/20`: CTA labels.
- Nav `10/14`: bottom navigation labels.
- Do not use oversized headings inside cards, quick facts, chips, bottom sheets, or bottom navigation.

## Layout Rules

- Mobile frame width: `390px`.
- Horizontal safe margin: `24px` for v0.4 editable Phase 1-aligned screens.
- Default screen content gap: `16px`; dense verified screens may use `12px` only after overflow QA passes.
- Card radius: `16px`; reserve `24px` only for major hero panels.
- CTA height: minimum `48px`.
- Chip height: minimum `28-32px`; do not shrink body text to fit chips.
- Tap target: minimum `44px`, with `48px` preferred for primary actions.
- Dense cards must cap title/body lines and wrap cleanly at text scale `1.3`.
- CTA labels must not wrap; shorten copy or widen button before accepting a wrapped button.
- Paired cards such as lost/found comparison blocks must use a visible `16-18px` column gap, independent internal padding, and aligned icon/title/body rhythm.
- List rows, applicant rows, toggle rows, and report rows must use at least `12px` internal gap so text, chips, toggles, and action buttons do not crowd each other.
- Two-column form/detail groups must keep each item visually independent; do not let borders, labels, or body copy touch the neighboring item.
- Bottom navigation for Phase 2 extends the Phase 1 structure and must keep this order:
  - `Home`
  - `Vet`
  - `Health`
  - `Rescue`
  - `Profile`
- `Rescue` sits between `Health` and `Profile`; do not replace `Health` with `Rescue`.
- Bottom nav icon lock: `Health` uses a heart icon; `Rescue` uses a dog emoji icon.

## Phase 2 Screen Set

The active Figma board currently includes these v0.4 editable Phase 1-aligned frames:

0. `P2-00 Design System Lock`
1. `P2-01 Rescue Home`
2. `P2-02 Create Lost Alert`
3. `P2-03 Lost Alert Detail`
4. `P2-04 Rescue Map`
5. `P2-05 Report Sighting`
6. `P2-06 Match Review`
7. `P2-07 Community Feed`
8. `P2-08 Post Detail Report`
9. `P2-09 Adoption List`
10. `P2-10 Adoption Detail Apply`
11. `P2-11 Shelter Applicants`
12. `P2-12 Chat Thread`
13. `P2-13 Knowledge Hub`
14. `P2-14 Notification Preferences`
15. `P2-15 Privacy Safety Controls`

Local evidence for the v0.4 editable board:

- Figma live section export: `docs/design/artifacts/phase2_v04_editable_figma_live_section.png`
- Focused adoption-list proof: `docs/design/artifacts/phase2_v04_editable_adoption_list.png`
- Focused match-review proof: `docs/design/artifacts/phase2_v04_editable_match_review.png`
- Focused notification proof: `docs/design/artifacts/phase2_v04_editable_notification_preferences.png`
- CSS token export: `docs/design/artifacts/phase2_v04_editable_tokens.css`
- Editable Figma manifest: `temp/design/phase2_v04_editable/phase2_v04_editable_manifest.json`
- Rebuild script: `temp/design/phase2_v04_editable/create_phase2_v04_editable.mjs`
- Current layer QA: `1023` real Figma nodes, `326` text nodes, `allOverflow=0`, `textOverflow=0`.

Superseded evidence for the v0.3.1 bitmap-backed board:

- Figma live section export: `docs/design/artifacts/phase2_v031_figma_live_section.png`
- Local contact sheet: `docs/design/artifacts/phase2_v031_spacing_alignment_contact_sheet.png`
- Focused match-review proof: `docs/design/artifacts/phase2_v031_figma_match_review.png`
- Figma import manifest: `temp/design/phase2_v03_phase1_aligned/figma_import_result.json`
- Per-frame local exports: `temp/design/phase2_v03_phase1_aligned/P2-00 Design System Lock.png` through `P2-15 Privacy Safety Controls.png`
- Reference method: `nextlevelbuilder/ui-ux-pro-max-skill` product and UX search rules were used as an audit checklist, while PawMate Phase 1 tokens remain authoritative.

SRS sheets should also include explicit states for:

- Post/comment/report behavior inside Community Feed.
- Shelter profile and applicants management inside Adoption.
- Profile privacy/safety controls.
- Empty, loading, offline, denied-location, and large-text variants for dense screens.

## Rescue-Specific UI Policy

- Active lost/searching alerts use warm orange surfaces and accessible orange CTA.
- Verified sightings and map trust states use blue.
- Match confidence uses yellow, but copy must say `co the trung` / `goi y trung khop`, never claim certain AI recognition.
- Red is reserved for destructive or error states only.
- Public rescue/adoption cards must hide exact address and private contact unless the owner explicitly allows sharing.

## Implementation Guardrails

- Phase 2 Flutter implementation should extend current `AppColors`, `AppSpacing`, `AppRadius`, `AppTheme`, and `PawMateBottomNav` rather than inventing a separate visual system.
- New rescue/community/adoption widgets should reuse card, chip, CTA, state-card, and bottom-sheet grammar from Phase 1.
- Before any Phase 2 screen is considered done, run visual checks at normal text and device font scale `1.3`.
- No Phase 2 screen can pass if it has clipped Vietnamese copy, wrapped primary CTA text, unstable bottom nav, or unreadable dense cards.
