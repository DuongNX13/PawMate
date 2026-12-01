# PawMate Phase 2 - v0.9 Phase 1 Aligned Rescue Rebuild Handoff

## Source Of Truth

- Figma section: `Phase 2 Mobile Screens - v0.9 Phase 1 Aligned Rescue Rebuild - FINAL`
- Section node id: `216:213148`
- Direct arrows layer: `216:215120`
- Constraint system board: `216:215176`
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v09_phase1_aligned_rescue_manifest.json`
- Generator files:
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v05_ab_candidates.mjs`
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v06_final_pet_app.mjs`

## Product Correction

v0.9 keeps Phase 1 shell as the source of truth:

- No `P2-00 Home Dashboard`.
- Phase 1 Home remains the real app Home.
- Rescue remains inside the existing `Rescue` tab.
- Bottom nav is preserved as `Home / Vet / Health / Rescue / Profile`.
- Health icon uses the old `favorite_border` semantics.
- Rescue icon uses the old `pets_outlined` semantics.
- Adoption remains a supporting Phase 2 flow and does not replace `Vet`.

## Rescue Flow

1. `P2-01 Rescue Home` -> `P2-02 Create Lost Alert` by `Báo mất`.
2. `P2-02 Create Lost Alert` -> `P2-03 Lost Info Form` by `Tiếp tục`.
3. `P2-03 Lost Info Form` -> `P2-04 Case Detail` by `Đăng tin tìm`.
4. `P2-01 Rescue Home` -> `P2-05 Rescue Map` by tapping the map preview.
5. `P2-05 Rescue Map` -> `P2-04 Case Detail` by `Mở bài đăng`.
6. `P2-04 Case Detail` -> `P2-06 Case Comment` by `Bình luận`.
7. `P2-06 Case Comment` -> `P2-08 Case Discussion` by `Gửi bình luận`.
8. Owner only: `P2-04 Case Detail` -> `P2-07 Case Status Update` by `Đổi trạng thái`.

## Screen Updates

- `P2-01 Rescue Home`: compact card list for 5 nearby lost cases; each row has pet name, breed, area, distance, time, and a fixed right status column.
- Status copy uses only `Chưa thấy` and `Đã thấy`.
- Visible `Báo thấy` and visible `Mở map` were removed from the generated final screens.
- `Xem thêm` and the list footer note use the same caption scale.
- `P2-02 Create Lost Alert`: rebuilt as a real form with media import, pet name, species, breed/color, lost area, lost time, and inline privacy guard.
- `P2-03 Lost Info Form`: rebuilt as the second real form step with recognition traits, behavior/call, contact rule, compact preview, and privacy/state note.
- `Case Detail`, `Case Comment`, and `Case Status Update` were tightened to avoid clipped text and keep fixed bottom CTAs.

## Constraint System

v0.9 adds a visible Figma board for design constraints before implementation:

- Primitive tokens: Be Vietnam Pro, Day 1 type scale, 12/16/24 radius rules, primary action `#B54D1D`.
- Accessibility: minimum 44px touch targets, fixed status column, checked text/status contrast.
- Navigation state: Phase 1 nav and old Health/Rescue icons.
- Form states: default, focused, error, loading, empty media, upload progress, privacy guard.
- Content states: empty rescue list, loading skeleton, network/error retry.
- Responsive proof: 390x844 exports with long Vietnamese text checks.

## QA Checks Completed

- `node --check` passed for both generator files.
- Generator completed and created 16 final screens in section `216:213148`.
- Figma node QA passed with no failures:
  - no `P2-00` or `Home Dashboard`
  - no visible `Báo thấy`
  - no visible `Mở map`
  - no old status copy `Chưa tìm`, `Đã tìm`, or `Đang tìm`
  - Rescue Home nav has `Home / Vet / Health / Rescue / Profile`
  - P2-02/P2-03 contain real form fields
  - constraint board contains primitive/accessibility/state/responsive/contrast rules
- Contrast proof passed:
  - text on bg: `15.88`
  - secondary on bg: `5.03`
  - primary button text: `5.19`
  - danger status: `5.45`
  - green status: `4.70`
  - blue helper: `5.16`

## Exported Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_overview_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_01_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_02_create_lost_alert.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_03_lost_info_form.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_04_case_detail.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_06_case_comment.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_p2_07_case_status_update.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v09_phase1_aligned_rescue\phase2_v09_constraint_system.png`

## Remaining Risk

- v0.9 is a Figma/design generator pass, not a Flutter implementation pass.
- Some older unused helper functions in the generator still contain legacy `Báo thấy` examples, but the generated final v0.9 section was checked directly and does not display them.
- The design now includes state constraints, but individual Flutter state screens still need implementation/test coverage in a later pass.
