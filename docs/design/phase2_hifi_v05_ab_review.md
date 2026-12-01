# PawMate Phase 2 Rescue-First Hi-Fi Redesign v0.5 Review

Generated: 2026-05-19 14:42 ICT

## Objective

Redesign Phase 2 Rescue screens so they feel like production-detail design, not mockup/wireframe. The work keeps v0.4 as the current stable baseline, generates two review candidates, and adds one recommended hybrid direction.

## Current Status

Current Figma sections:

- v0.5A `Visual Action-First`: `156:27226`
- v0.5B `Map Status-First`: `156:28523`
- v0.5H `Hybrid Recommended`: `156:29806`
- Baseline v0.4 remains unchanged: `143:10175`

Builder scripts:

- `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v05_ab_candidates.mjs`
- `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v05_hybrid_recommended.mjs`

## Version A: Visual Action-First

Intent: make the stressed rescue user choose the right action immediately.

- Rescue Home starts with a large active lost-pet card, then three visual action tiles: `Báo mất`, `Báo thấy`, `Tìm quanh`.
- Reports and matching screens use large photo/map/status blocks instead of paragraph-heavy cards.
- Adoption and community flows use visual list cards with more space between rows and compact chips.
- Best for first-time or high-stress users who need the app to guide the next tap.

## Version B: Map Status-First

Intent: make the situation understandable at a glance before the user acts.

- Rescue Home starts with a large live-radius map and compact status strip.
- Lost detail and rescue map emphasize movement timeline, radius, and nearest active report.
- Reports, matching, and privacy screens keep actions compact but use map/timeline proof first.
- Best for active rescue coordination when the user is monitoring an area.

## Recommended Hybrid

The recommended review direction is `v0.5H Hybrid Recommended`.

- Uses A for `Rescue Home`, `Report Sighting`, `Community Feed`, and `Adoption List`.
- Uses B for `Create Lost Alert`, `Lost Alert Detail`, `Rescue Map`, `Match Review`, `Post Detail Report`, `Adoption Detail Apply`, `Shelter Applicants`, `Chat Thread`, `Knowledge Hub`, `Notification Preferences`, and `Privacy Safety Controls`.
- Rationale: keep the first rescue action quick and visual, then use B's map/status treatment for coordination-heavy screens.

## Nav Icon Fix

Phase 2 bottom navigation now uses the corrected icon balance:

- `Health`: editable text heart `♥`, frame `24x24`, font size `24`, layer name `Icon/Health heart [24px 24x24]`.
- `Rescue`: editable dog emoji, frame `24x24`, font size `18`, layer name `Icon/Rescue dog emoji [18px 24x24]`.
- `Home`, `Vet`, and `Profile` shape icons now use absolute layout inside the 24px icon frame, so auto-layout no longer pulls the icon parts apart.
- Bottom nav item height is `56`, active item width is `74`, and nav label style is `11/14` for better visual balance.

## Latest Visual Fixes

- Fixed `Report Sighting` hero-card text clipping by shortening the title to `Ảnh xác nhận`.
- Fixed full-pass overflow issues found in `Match Review`, `Shelter Applicants`, `Knowledge Hub`, `Notification Preferences`, and `Privacy Safety Controls`.
- Reduced verbose helper copy where it was hurting scanability or exceeding fixed mobile card widths.
- Re-exported A/B/H screenshot proof after regeneration so local artifacts match the current Figma section ids.
- Kept all Phase 2 screens as editable Figma layers, not flattened screenshots.

## Screen Map

All v0.5 variants generate the same 16 screens:

1. `P2-00 Design Direction`
2. `P2-01 Rescue Home`
3. `P2-02 Create Lost Alert`
4. `P2-03 Lost Alert Detail`
5. `P2-04 Rescue Map`
6. `P2-05 Report Sighting`
7. `P2-06 Match Review`
8. `P2-07 Community Feed`
9. `P2-08 Post Detail Report`
10. `P2-09 Adoption List`
11. `P2-10 Adoption Detail Apply`
12. `P2-11 Shelter Applicants`
13. `P2-12 Chat Thread`
14. `P2-13 Knowledge Hub`
15. `P2-14 Notification Preferences`
16. `P2-15 Privacy Safety Controls`

## Verification

- `node --check` passed for both generator scripts.
- Figma generated 3 live review sections: A, B, and H.
- v0.5H node tree QA: 1285 total nodes, 563 frames, 390 text nodes, 16 screen frames.
- v0.5H nav QA: 16 Health heart instances and 16 Rescue dog instances.
- v0.5H bitmap QA: `bitmapLike=0`; the review candidate is editable Figma layers, not screenshot mockups.
- Screenshot QA checked the current Hybrid live section plus the fixed overflow screens: `Match Review`, `Shelter Applicants`, `Knowledge Hub`, `Notification Preferences`, and `Privacy Safety Controls`.

## Screenshot Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05A_live_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05B_live_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_live_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05A_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05B_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05A_rescue_map.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05B_rescue_map.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_rescue_map.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_create_lost.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_lost_detail.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_report_sighting.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_match_review.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_shelter_applicants.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_knowledge_hub.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_notification_prefs.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_privacy_controls.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05A_adoption_list.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05B_adoption_list.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v05H_adoption_list.png`

## Selection Guidance

Recommended next design baseline: promote `v0.5H Hybrid Recommended` after user review, because it combines A's quick action entry with B's clearer map/status screens.
