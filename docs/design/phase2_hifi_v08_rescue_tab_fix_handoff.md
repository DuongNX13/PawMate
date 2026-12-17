# PawMate Phase 2 - v0.8 Rescue Tab Fix Handoff

## Source Of Truth

- Figma section: `Phase 2 Mobile Screens - v0.8 Rescue Tab Fix - FINAL`
- Section node id: `204:183077`
- Direct arrows layer: `204:185091`
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v08_rescue_tab_fix_manifest.json`
- Stitch AI reference screen: `projects/2278694761146796664/screens/119b72b375ee4090980a8bf1171cedbd`
- Stitch design system asset: `assets/918ba36d1b734e5b9fa7e9d706fa0b97`

## Product Correction

v0.8 intentionally reverses the rejected v0.7 IA changes:

- No `P2-00 Home Dashboard` is generated.
- Phase 1 Home Screen remains the app Home.
- Rescue work remains inside the existing `Rescue` tab.
- Existing bottom nav is preserved as `Home / Vet / Health / Rescue / Profile`.
- Adoption stays as a supporting Phase 2 flow and does not replace `Vet` in nav.

## Rescue Flow

1. `P2-01 Rescue Home` -> `P2-02 Create Lost Alert` by `Báo mất`.
2. `P2-02 Create Lost Alert` -> `P2-03 Lost Info Form` by `Tiếp tục`.
3. `P2-03 Lost Info Form` -> `P2-04 Case Detail` by `Đăng tin tìm`.
4. `P2-01 Rescue Home` -> `P2-05 Rescue Map` by `Mở map`.
5. `P2-05 Rescue Map` -> `P2-04 Case Detail` by `Mở bài đăng`.
6. `P2-04 Case Detail` -> `P2-06 Case Comment` by `Bình luận`.
7. `P2-06 Case Comment` -> `P2-08 Case Discussion` by `Gửi bình luận`.
8. Owner only: `P2-04 Case Detail` -> `P2-07 Case Status Update` by `Đổi trạng thái`.

## Screen Updates

- `P2-01 Rescue Home`: lost-pet list uses 5 compact cards with name, breed, area, distance, time, and status.
- `Báo mất` CTA spacing was expanded so `Tạo tin` is not pressed against the card edge.
- `Báo thấy` was removed from the visible v0.8 flow.
- Status copy now uses `Chưa thấy` and `Đã thấy`.
- Added `P2-03 Lost Info Form` for pet name, age, breed, lost area, common traits, and publish preview.
- `Case Detail` shows the status-change affordance as owner-only.
- Primary CTAs use a consistent bottom position: `Tiếp tục`, `Đăng tin tìm`, `Bình luận`, `Gửi bình luận`, `Đã tìm thấy thú cưng`.
- Back buttons are larger and consistently placed.
- PawMate logo is larger and uses a soft shadow.
- Buttons use consistent 14/20 button typography, border, and shadow.
- Dog/cat/paw visual marks were added across screens using the warm pet-care style.

## Supporting Flows

- Adoption remains grouped as a support flow: `Browse -> Profile -> Request -> Shelter Chat`.
- Health and Profile support screens remain grouped separately.
- Profile still owns notification/privacy controls, while create/comment/chat screens show inline privacy guidance.

## QA Checks Completed

- `node --check` passed for:
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v05_ab_candidates.mjs`
  - `D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v06_final_pet_app.mjs`
- Generator completed and created 16 final screens.
- Figma node QA passed with `issueCount: 0`.
- Verified no `P2-00` screen exists in the v0.8 final section.
- Verified Rescue Home bottom nav has `Home / Vet / Health / Rescue / Profile`.
- Verified no `Adopt` tab appears in Rescue Home nav.
- Verified no visible `Báo thấy` node/text in the v0.8 final section.
- Verified `Chưa thấy` and `Đã thấy` are present, and `Chưa tìm` is absent.
- Verified `P2-03 Lost Info Form` exists.
- Verified owner-only status copy exists.
- Verified fixed CTA labels exist.
- Verified 13 back buttons and 16 PawMate logo nodes.
- Verified direct arrows layer exists.
- Exported key screenshots and inspected the section overview plus Rescue/Adoption key screens.

## Exported Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_rescue_tab_fix_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_create_lost_alert.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_lost_info_form.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_case_detail.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_case_comment.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_status_update.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_adoption_profile.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_adoption_request.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v08_shelter_chat.png`

## Remaining Risk

- v0.8 is a Figma/UI design pass, not a Flutter implementation pass.
- Some older generator helper functions still contain legacy `Báo thấy` strings, but they are not used by the v0.8 final screen list. The generated final section was checked directly.
