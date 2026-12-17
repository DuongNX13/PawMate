# PawMate Phase 2 - v0.12 Stitch Visual Refresh Handoff

## Source Of Truth

- Stitch project: `https://stitch.withgoogle.com/projects/2375517817629542727`
- Stitch project id: `2375517817629542727`
- Design system: `assets/17960888828183316665`
- Design system name: `PawMate v0.12 Phase-1 Aligned Visual Refresh`
- Generated manifest: `D:\My Playground\PawMate\temp\design\phase2_v05_ab\phase2_v12_stitch_visual_refresh_manifest.json`
- Exported artifacts: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh`

## Positioning

v0.12 is a Stitch visual-refresh batch for the Rescue flow. It is not a navigation restructure and does not replace the Phase 1 app shell. Treat it as a visual and interaction reference to compare against v0.10/v0.11 before any Flutter implementation.

## Locked Rules

- Keep bottom nav exactly `Home / Vet / Health / Rescue / Profile`.
- Keep Health as heart semantics and Rescue as pet/dog/paw semantics.
- Do not create `P2-00 Home Dashboard`.
- Do not rename `Vet` to `Adopt`.
- Do not show `Báo thấy` on Rescue Home.
- Use only `Chưa thấy` and `Đã thấy` for rescue case status.
- Create Lost Alert location is a map picker, not free text.
- Lost time format is `hh:mm dd/mm/yyyy`.
- Comment supports text, image, and video only; no separate location button.
- Status update is owner-only and changes `Chưa thấy` to `Đã thấy`.

## Generated Screens

- `P2-01 Rescue Home - v0.12 Phase 1 Aligned`
  - Stitch screen id: `45cfc4fe61b74045b160a0a6fb035097`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-01-rescue-home-v012.png`
- `P2-02 Create Lost Alert - v0.12 Phase 1 Aligned`
  - Stitch screen id: `d597e9c4beb340ffa0311c6f7013c789`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-02-create-lost-alert-v012.png`
- `P2-04 Case Detail - v0.12 Phase 1 Aligned`
  - Stitch screen id: `258b43a67bdb41ed947ea85232a0d1f8`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-04-case-detail-v012.png`
- `P2-05 Rescue Map - v0.12 Phase 1 Aligned`
  - Stitch screen id: `127708a18f7745b192e534f31c57b5a1`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-05-rescue-map-v012.png`
- `P2-06 Case Comment - v0.12 Phase 1 Aligned`
  - Stitch screen id: `6f0468a2f2b8402184c82c08b14ce5fc`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-06-case-comment-v012.png`
- `P2-07 Case Status Update - v0.12 Owner Only`
  - Stitch screen id: `ab3135da674a4405834ae07465f53a16`
  - PNG: `D:\My Playground\PawMate\docs\design\artifacts\phase2_v12_stitch_visual_refresh\p2-07-case-status-update-v012.png`

## UX Changes

- Rescue Home keeps the Phase 1 bottom nav and makes the lost-pet list the dominant content surface.
- Create Lost Alert is a real form with upload, pet fields, map picker, privacy note, and fixed `Tiếp tục` CTA.
- Case Detail presents the entered case data, pet photo, status, evidence path, and owner-only status action.
- Rescue Map is a full map task screen with status/species/time chips and a nearby-cases bottom sheet.
- Case Comment removes the old location button and focuses on text, image, and video evidence.
- Case Status Update shows explicit owner-only permission, current/new state, consequences, confirmation, and fixed `Lưu trạng thái` CTA.

## QA Completed

- Stitch MCP generated the v0.12 design system and six rescue screens.
- Exported PNG, HTML, and JSON metadata for each generated screen.
- Grep QA passed across exported HTML for forbidden legacy text:
  - no `Báo thấy`
  - no `Chưa tìm`
  - no `Đã tìm`
  - no visible `Mở map`
  - no wrong Stitch nav labels `Trang chủ`, `Sức khỏe`, `Nhận nuôi`, `Khẩn cấp`
  - no standalone `Vị trí` action on Case Comment
- Positive grep confirmed `Home / Vet / Health / Rescue / Profile` on Rescue Home.
- Positive grep confirmed status wording `Chưa thấy` / `Đã thấy`.
- Visual spot check completed for P2-05 Rescue Map and P2-07 Case Status Update after export.

## Known Polish Notes

- P2-05 filter chips are intended to be horizontally scrollable; the static PNG clips the right edge of the row.
- P2-07 shows the primary CTA in a disabled/soft state until the confirmation checkbox is selected.
- P2-02 still has an upload affordance chip; if the next review requires stricter simplicity, simplify the media control to icon-first copy.
- This batch is Stitch output, not Flutter implementation and not a Figma final section.

## Next Best Step

Review these six screens against v0.10/v0.11, then either select v0.12 as the visual reference for a Figma final pass or ask Stitch for targeted refinements on the known polish notes.
