# PawMate Phase 2 - v0.11 PO/BA Coverage Rebuild Handoff

## Source Of Truth

- Figma section: `Phase 2 Mobile Screens - v0.11 POBA Coverage Rebuild - FINAL`
- Section node id: `238:1311`
- Baseline section: `Phase 2 Mobile Screens - v0.10 Pet Warmth Rescue Rebuild - FINAL` (`224:28372`)
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v11_product_coverage_manifest.json`
- Generator: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v11_product_coverage.mjs`

## Phase 1 Audit Result

- Phase 1 is not missing Vet in implementation: the app has Vet map/list/detail/review routes and tests.
- Phase 1 design still needed visible proof for PO/BA gaps: permission handling, empty/error/offline states, map/list switching, missing clinic data, Health tool split, Pet Profile, Inbox, and account safety.
- v0.11 adds Phase 1 supplement screens instead of replacing Phase 1 Home or changing bottom navigation.

## Locked Rules

- Keep bottom nav as `Home / Vet / Health / Rescue / Profile`.
- Keep old Health heart semantics and old Rescue dog/pet semantics.
- Do not create a new Home dashboard.
- Do not replace `Vet` with `Adopt`.
- Rescue Home v0.10 remains the baseline; v0.11 adds missing secondary flows as separate screens.

## New Screens

- Phase 1 supplement: `P1-00 Permissions Onboarding`, `P1-01 Vet Finder States`, `P1-02 Vet Detail Action States`, `P1-03 Health Tool Dashboard`, `P1-04 Pet Profile`, `P1-05 Inbox`, `P1-06 Account Security`.
- Rescue delta: `P2-17 Report Sighting`, `P2-18 Rescue Report Spam`, `P2-19 Rescue Map Filters`, `P2-20 Comment Thread`.
- Adoption delta: `P2-21 Shelter Post Pet`, `P2-22 Shelter Requests`, `P2-23 Adopter Profile`, `P2-24 My Adoption Requests`.

## UX Changes

- Added non-owner sighting flow: user can submit location, time, and photo/video evidence from Case Detail or Rescue Map.
- Added rescue spam/report flow with reason, description, evidence, and moderation states.
- Added Rescue Map advanced filters: status, species, time, size, media, and filtered-empty state.
- Added threaded comments/replies so crowded rescue cases do not collapse into one flat comment list.
- Added shelter-side adoption flow: post pet, manage requests, review adopter profile, reject with reason.
- Added user-side adoption tracking: my requests, cancel state, and path back to chat.
- Split Health into tool surfaces and guidance: reminders, health records, pet profile, and Vet CTA.

## QA Completed

- `node --check` passed for the v0.11 generator.
- Figma generator completed: 15 screens, 20 flow entries.
- Source/manifest grep passed for forbidden legacy strings: no new Home dashboard, no old status wording, no old rescue sighting CTA label.
- Exported overview, all 15 phone screens, and all boards.
- Export dimensions verified: phone screens are `390x844`; boards and overview exported with non-zero file sizes.

## Exported Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_overview_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_00_permissions_onboarding.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_01_vet_finder_states.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_02_vet_detail_action_states.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_03_health_tool_dashboard.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_04_pet_profile.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_05_inbox.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p1_06_account_security.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_17_report_sighting.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_18_rescue_report_spam.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_19_rescue_map_filters.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_20_comment_thread.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_21_shelter_post_pet.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_22_shelter_requests.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_23_adopter_profile.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_p2_24_my_adoption_requests.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_phase1_audit_board.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_phase2_gap_board.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_state_board.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v11_product_coverage\phase2_v11_flow_board.png`

## Remaining Risk

- This is still a Figma/design generator pass, not Flutter implementation.
- v0.11 focuses on PO/BA coverage and product states. A later visual-polish pass can tighten spacing and richer illustration detail after these flows are accepted.
