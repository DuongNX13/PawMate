# PawMate Phase 2 Hi-Fi Figma Handoff v0.3.1

Date: `2026-05-18`
Status: `Superseded by v0.4 editable handoff`

Use `docs/design/phase2_hifi_v04_editable_figma_handoff.md` and Figma section `Phase 2 Mobile Screens - v0.4 Editable Elements + Pixel Specs - FINAL` / `143:10175` for current implementation. This v0.3.1 board is retained only as a spacing QA snapshot because it was still image-backed and did not expose real inspectable Figma element details.

## Source Of Truth

- Figma file: `Pawmate Desgin`
- Page: `PawMate Stitch Intake`
- Historical section: `Phase 2 Mobile Screens - v0.3.1 Spacing + Alignment QA - FINAL`
- Historical section id: `132:387`
- Superseded boards:
  - `Phase 2 Mobile Screens - v0.1 Rescue-First`
  - `Phase 2 Mobile Screens - v0.2 High Fidelity Confirmed Style - CLEAN`
  - `Phase 2 Mobile Screens - v0.3 Phase1 Nav + UUPM QA - FINAL`

The v0.3.1 section is no longer the Phase 2 design baseline. It keeps the v0.3 Phase 1 navigation and UUPM fixes, then corrects spacing and alignment issues found in paired cards, dense list rows, two-column detail blocks, and toggle rows, but it should not be used for pixel inspect or CSS handoff.

## Design Lock

- Font: `Be Vietnam Pro`
- Canvas: `390 x 844`
- Background: `#F8F6F2`
- Primary CTA: `#B54D1D`
- Primary soft rescue surface: `#FCE7DD`
- Decorative orange: `#FF8A5B`
- Trust/map blue: `#2D5A88`
- Trust/map soft: `#EAF3FF`
- Confidence yellow: `#FFD700`
- Text primary: `#191C1D`
- Text secondary: `#6B7280`
- Card radius: `16px`, with `24px` reserved for major hero panels
- Bottom nav order: `Home`, `Vet`, `Health`, `Rescue`, `Profile`
- Paired card gap: `16-18px`
- Dense row internal gap: minimum `12px`

## Screen Coverage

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

## Evidence

- Figma live section export: `docs/design/artifacts/phase2_v031_figma_live_section.png`
- Local contact sheet: `docs/design/artifacts/phase2_v031_spacing_alignment_contact_sheet.png`
- Focused match-review proof: `docs/design/artifacts/phase2_v031_figma_match_review.png`
- Local key-screen exports:
  - `docs/design/artifacts/phase2_v031_rescue_home.png`
  - `docs/design/artifacts/phase2_v031_match_review.png`
  - `docs/design/artifacts/phase2_v031_notification_preferences.png`
- Figma import manifest: `temp/design/phase2_v03_phase1_aligned/figma_import_result.json`
- Per-frame local exports: `temp/design/phase2_v03_phase1_aligned/P2-00 Design System Lock.png` through `P2-15 Privacy Safety Controls.png`

## Acceptance Notes

- The board is high-fidelity visual guidance, not a wireframe.
- Navigation keeps the Phase 1 structure and inserts `Rescue` between `Health` and `Profile`.
- Layout uses locked type scale: `H1 26/32`, `H3 19/26`, `Body 14/20`, `Meta 12/16`.
- Paired rescue comparison cards must not touch or appear as one merged control; keep a visible gap, balanced width, and independent internal padding.
- Report/list/applicant/toggle rows must keep enough breathing room for metadata, chips, switches, and CTAs.
- Public rescue/adoption screens avoid exact address and private contact exposure.
- Match copy uses cautious language such as `co the trung` / `goi y trung khop`, not definitive AI claims.
