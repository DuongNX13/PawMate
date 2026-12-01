# PawMate Phase 2 - v0.10 Pet Warmth Rescue Rebuild Handoff

## Source Of Truth

- Figma section: `Phase 2 Mobile Screens - v0.10 Pet Warmth Rescue Rebuild - FINAL`
- Section node id: `224:28372`
- Direct arrows layer: `224:30305`
- Screen flow board: `224:30365`
- Constraint system board: `224:30537`
- Stitch design system reference: `assets/11203219386908312569`
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v10_pet_warmth_rescue_manifest.json`
- Generator files:
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v05_ab_candidates.mjs`
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v06_final_pet_app.mjs`

## Locked Product Rules

- Do not change the Phase 2 v0.6 bottom navigation cluster unless explicitly requested.
- Keep nav as `Home / Vet / Health / Rescue / Profile`.
- Health uses the old heart icon semantics.
- Rescue uses the old dog/pet icon semantics.
- No `P2-00 Home Dashboard`; Phase 1 Home remains the real Home screen.
- Rescue Phase 2 stays inside the existing `Rescue` tab.

## v0.10 Fixes

- `P2-01 Rescue Home`: lost-pet list is larger, highlighted, and treated as the focal object.
- List rows keep name, breed, area, distance, time, and fixed right status column.
- Status vocabulary is `Chưa thấy` / `Đã thấy`; old `Chưa tìm` / `Đã tìm` is not used.
- Visible `Mở map` copy is removed; the map preview is the tap target.
- `P2-02 Create Lost Alert`: media upload now uses a short visual `Thêm` tile instead of long button copy.
- `P2-02 Create Lost Alert`: `Khu vực mất` is a map picker button, not a text input.
- `P2-02 Create Lost Alert`: lost time uses `18:20 22/05/2026` to demonstrate `hh:mm dd/mm/yyyy`.
- `P2-04 Case Detail`: redesigned to show all entered fields from P2-02/P2-03.
- `P2-04 Case Detail`: owner-only status control remains visible as a permission-specific action.
- `P2-06 Case Comment`: removed the location button; only text, image, and video remain.
- Fixed bottom CTAs remain consistent across create, info, detail, comment, and status screens.

## Flow

1. `P2-01 Rescue Home` -> `P2-02 Create Lost Alert` by `Báo mất`.
2. `P2-02 Create Lost Alert` -> `P2-05 Rescue Map` by `Chọn map`.
3. `P2-05 Rescue Map` -> `P2-02 Create Lost Alert` by `Lưu vị trí pin`.
4. `P2-02 Create Lost Alert` -> `P2-03 Lost Info Form` by `Tiếp tục`.
5. `P2-03 Lost Info Form` -> `P2-04 Case Detail` by `Đăng tin tìm`.
6. `P2-01 Rescue Home` -> `P2-05 Rescue Map` by tapping the map preview.
7. `P2-05 Rescue Map` -> `P2-04 Case Detail` by `Mở bài đăng`.
8. `P2-04 Case Detail` -> `P2-06 Case Comment` by `Bình luận`.
9. `P2-06 Case Comment` -> `P2-08 Case Discussion` by `Gửi bình luận`.
10. Owner only: `P2-04 Case Detail` -> `P2-07 Case Status Update` by `Đổi trạng thái`.

## QA Completed

- `node --check` passed for both generator files.
- Full generator completed and created 16 final screens.
- Figma export completed for overview, key Rescue screens, screen-flow board, and constraint board.
- Source/manifest QA passed:
  - no `P2-00` / `Home Dashboard`
  - nav labels unchanged
  - old Health/Rescue icon semantics locked
  - short visual upload tile present
  - map picker used for lost area
  - lost time format present
  - Case Detail has 6 entered-info rows
  - Case Comment has exactly image/video media options
  - screen flow includes map picker and pin return

## Exported Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_overview_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_p2_01_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_p2_02_create_lost_alert.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_p2_03_lost_info_form.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_p2_04_case_detail.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_p2_06_case_comment.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_screen_flow_board.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v10_pet_warmth_rescue\phase2_v10_constraint_board.png`

## Remaining Risk

- This is a Figma/design generator pass, not Flutter implementation.
- Some legacy helper functions remain in the generator for older variants, but final v0.10 screens are rendered from the v0.10 overrides and the manifest/source QA passed.
