# PawMate Phase 2 - v0.7 IA Restructure Handoff

## Source Of Truth

- Figma section: `Phase 2 Mobile Screens - v0.7 IA Restructure - FINAL`
- Section node id: `199:152553`
- Direct arrows layer: `199:154711`
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v07_ia_restructure_manifest.json`
- Previous v0.6 section was kept for comparison and should no longer be treated as the latest UX source of truth.

## IA Decision

Phase 2 now uses five clear top-level destinations:

- `Home`
- `Rescue`
- `Adopt`
- `Health`
- `Profile`

`Community` is no longer a top-level product pillar. It is represented as `Home Activity`, a feed entered from Home.

## Screen Ownership

Top-level screens with bottom nav:

- `P2-00 Home Dashboard`
- `P2-01 Rescue Home`
- `P2-09 Adoption Browse`
- `P2-13 Health Hub`
- `P2-14 Profile Controls`

Focused task/detail screens without bottom nav:

- `P2-02 Create Lost Alert`
- `P2-03 Case Detail`
- `P2-04 Rescue Map`
- `P2-05 Case Comment`
- `P2-06 Case Status Update`
- `P2-07 Home Activity`
- `P2-08 Case Discussion`
- `P2-10 Adoption Profile`
- `P2-11 Adoption Request`
- `P2-12 Shelter Chat`
- `P2-15 Privacy Defaults`

## Functional Clusters

- Cluster 1: `Home + Rescue`
  Home routes into Rescue. Rescue Home uses a mobile card list, not a table. The flow is `Báo mất -> Đăng tin tìm -> Case Detail -> Bình luận / Discussion / Status`.
- Cluster 2: `Adopt`
  Adoption is a dedicated funnel: `Browse -> Profile -> Request -> Shelter Chat`.
- Cluster 3: `Health`
  Health owns cẩm nang and thú y guidance.
- Cluster 4: `Profile`
  Profile groups notifications, privacy defaults, shelter account, and quiet hours.

## Main Flow

1. `Home Dashboard` -> `Rescue Home`
2. `Home Dashboard` -> `Home Activity`
3. `Rescue Home` -> `Create Lost Alert`
4. `Create Lost Alert` -> `Case Detail`
5. `Rescue Home` -> `Rescue Map`
6. `Rescue Map` -> `Case Detail`
7. `Case Detail` -> `Case Comment`
8. `Case Comment` -> `Case Discussion`
9. `Case Discussion` -> `Case Status Update`
10. `Home Activity` -> `Adoption Browse`
11. `Adoption Browse` -> `Adoption Profile`
12. `Adoption Profile` -> `Adoption Request`
13. `Adoption Request` -> `Shelter Chat`
14. `Home Activity` -> `Health Hub`
15. `Health Hub` -> `Profile Controls`
16. `Profile Controls` -> `Privacy Defaults`

## Rescue UX Rules

- `Rescue Home` primary action is `Báo mất`.
- `Báo thấy` and report-sighting flows are removed from the visible v0.7 flow.
- Lost cases are shown as compact cards with pet name, breed, area, distance, time, and status.
- Card tap leads to `Case Detail`.
- `Case Detail` has one main CTA: `Bình luận`.
- `Đổi trạng thái` is owner-only and secondary.
- Status update screen shows current state, new state, consequence, and final save CTA.

## Adoption UX Rules

- Adoption is its own `Adopt` tab.
- Flow stays simple: browse, view profile, send request, chat shelter.
- Detail/request/chat screens hide bottom nav to keep the user focused.

## Privacy UX Rules

- Profile contains the default controls.
- Create alert, comment, media upload, and chat include inline privacy guidance at the moment it matters.
- Lost alert public location should be approximate, not exact house number.

## QA Checks Completed

- Generated 16 screens and 16 direct flow arrows.
- Verified bottom nav appears on 5 top-level screens only.
- Verified no `Vet` tab appears in the v0.7 section.
- Verified no `Community` top-level screen appears in the v0.7 section.
- Verified no visible `Báo thấy` or `Gửi báo cáo` nodes in the v0.7 section.
- Exported overview and key screen screenshots.

## Exported Artifacts

- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_restructure_section.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_direct_arrows_layer.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_rescue_home.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_case_detail.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_adoption_browse.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_profile_controls.png`
- `D:\My Playground\PawMate\docs\design\artifacts\phase2_v05_ab\phase2_v07_ia_privacy_defaults.png`
