# PawMate Phase 2 Hi-Fi v0.6 Final Pet App Handoff

Generated: 2026-05-21 07:44 Asia/Bangkok

## Objective

Refresh the Phase 2 Figma final to match the new Rescue and Adoption flow: Rescue is list-first, `Báo thấy` is removed, community interaction happens through post comments, and adoption is simplified into browse -> profile -> request -> shelter chat.

## Live Figma

- Final section: `Phase 2 Mobile Screens - v0.6 Final Pet App - FINAL`
- Section id: `186:110407`
- Screen count: `16`
- Direct arrow layer id: `186:112706`
- Direct arrow CTA labels: `14`
- Flow cluster guides: `4`
- Separate screen-flow board: removed
- Baseline kept for reference: `Phase 2 Mobile Screens - v0.4 Editable Elements + Pixel Specs - FINAL` (`143:10175`)

## Source Inputs

- `ui-ux-pro-max` installed locally at `C:\Users\duongnx\.codex\skills\ui-ux-pro-max`.
- `ui-ux-pro-max` design-system search result used: accessible pet-app, warm orange + trust blue/teal, large touch targets, clear status copy.
- Hanoi Pet Adoption reference used for adoption pattern: simple browsing cards, pet profile facts, and application/contact flow.
- Stitch project was inspected: `2278694761146796664`, design system asset `assets/918ba36d1b734e5b9fa7e9d706fa0b97`.
- Stitch create/update design-system calls failed with `Request contains an invalid argument`; final production artifact was generated directly in Figma.

## Design Changes

- Rescue Home now shows:
  - top `Báo mất` CTA
  - `Danh sách báo mất` table with pet name, breed, lost area, and status
  - maximum visible 5 rows and `Xem thêm`
  - `Đang gần bạn` map with `3 tin trong 1 km`
- Removed `Báo thấy` from the visible final flow.
- Removed the old bottom metrics row under the nearby map (`người hỗ trợ`, `ảnh mới`, `shelter`).
- Lost-pet flow is now:
  - `Rescue Home` -> `Create Lost Alert` -> `Lost Alert Detail`
  - `Lost Alert Detail` -> `Case Comment` -> `Lost Case Thread`
  - `Lost Case Thread` -> `Case Status Update`
  - owner status changes from `Chưa tìm thấy` to `Đã tìm thấy`
- Comments support text, photo, video, and approximate location.
- Adoption flow is simplified:
  - `Community Feed` -> `Adoption Browse` -> `Adoption Profile` -> `Adoption Request` -> `Shelter Chat`
- Replaced emoji UI icons with editable vector-style dog/cat/paw marks for main icons and stickers.
- Screens remain grouped into clusters, with direct red trigger arrows between connected screens.

## QA Snapshot

Live Figma QA for section `186:110407`:

- Screen frames: `16`
- Direct arrow CTA label texts: `14`
- `Báo thấy` visible hits: `0`
- `Gửi báo cáo` visible hits: `0`
- Removed stats label `người hỗ trợ`: `0`
- Removed stats label `ảnh mới`: `0`
- Required label `Danh sách báo mất`: present
- Required status `Chưa tìm thấy`: present
- Required status `Đã tìm thấy`: present
- Required nearby radius label `3 tin trong 1 km`: present
- Overview screenshot confirms linked screens are grouped by rescue, adoption/community, support/settings, and design overview.

## Artifacts

- Overview export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_pet_app_section.png`
- Direct arrows overview export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_direct_arrows_overview.png`
- Rescue Home export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_rescue_home.png`
- Lost Detail export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_lost_detail.png`
- Rescue Map export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_rescue_map.png`
- Adoption Browse export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_adoption_browse.png`
- Adoption Profile export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_adoption_profile.png`
- Adoption Request export: `docs/design/artifacts/phase2_v05_ab/phase2_v06_final_adoption_request.png`
- Manifest: `temp/design/phase2_v05_ab/phase2_v06_final_pet_app_manifest.json`
- Source screen generator: `temp/design/phase2_v05_ab/create_phase2_v05_ab_candidates.mjs`
- Final generator: `temp/design/phase2_v05_ab/create_phase2_v06_final_pet_app.mjs`

## Rebuild Command

```powershell
node "D:\My Playground\PawMate\temp\design\phase2_v05_ab\create_phase2_v06_final_pet_app.mjs"
```

The final generator refreshes temporary A/B source sections, creates the v0.6 final section with direct arrows, then removes A/B/H review sections again.
