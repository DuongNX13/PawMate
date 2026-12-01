# PawMate Stitch v0.19 Flow And State Handoff

## Objective

Rework the PawMate Stitch/Figma design board after review feedback:

- Separate Phase 1 and Phase 2 screen groups.
- Replace messy straight red flow lines with routed orthogonal connectors.
- Preserve the existing Phase 1 shell: `Home / Vet / Health / Rescue / Profile`.
- Add state coverage for offline, network error, empty, loading, permission, auth, save/submit, map/media/comment/chat failures.

## Figma Sections

- Main flow map: `PawMate Stitch Flow Map v0.19 - Separated Arrow Lanes`, node `264:4200`.
- State coverage board: `PawMate State Coverage v0.16 - Offline Error Empty Loading`, node `257:3177`.

Both sections are on the `PawMate Stitch Intake` page.

## Flow Map Changes

- v0.19 separates `PHASE 1 - Core App` and `PHASE 2 - Rescue, Adoption, Support`.
- Screens are grouped by functional cluster instead of being packed into one tight line.
- Same-row connectors now use below-screen lanes instead of crossing through screen bodies.
- Adjacent-row connectors now use direct inter-row lanes in whitespace instead of bundling into a right-side rail.
- Every transition now receives its own lane allocation in the relevant row gap, with separated stem anchors per screen so arrows do not share a visual rail.
- Non-adjacent connectors still have separated outer rails when needed.
- Board annotations remain ASCII-only to avoid Figma RPC mojibake.

## State Coverage

v0.16 contains 24 state screens:

- System/Data: `ST-01 Offline Full Screen`, `ST-02 Network Error Retry`, `ST-03 Loading Skeleton`, `ST-23 Map Service Unavailable`.
- Empty/Permission: `ST-04 Empty First Pet`, `ST-05 Empty Nearby Rescue`, `ST-06 Vet Search No Results`, `ST-15 Location Permission Needed`.
- Auth: `ST-07 Login Success`, `ST-08 Login Failure`, `ST-09 Register Success`, `ST-10 Register Failure`, `ST-17 OTP Expired`.
- Rescue form/community: `ST-13 Lost Alert Submit Failure`, `ST-16 Media Upload Failure`, `ST-18 Comment Send Failure`, `ST-22 Status Update Success`.
- Adoption/chat: `ST-14 Adoption Request Submitted`, `ST-19 Adoption Request Failure`, `ST-20 Empty My Adoption Requests`, `ST-21 Chat Send Failure`.
- Settings/notification: `ST-11 Save Update Success`, `ST-12 Save Update Failure`, `ST-24 Empty Notifications`.

## Stitch Notes

- `generate_variants` was unstable for new state generation and returned `fetch failed`.
- The reliable fallback was `generate_screen_from_text` with design system `assets/17960888828183316665`.
- ST-16 and ST-19 were regenerated after visual QA because early versions leaked English labels into visible UI.

## Artifacts

- Flow overview: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v19-separated-arrow-lanes.png`.
- Auth crop proof: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v19-auth-crop.png`.
- Phase 1 home/pet/profile crop proof: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v19-phase1-home-crop.png`.
- Rescue crop proof: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v19-rescue-crop.png`.
- Adoption/support crop proof: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v19-adoption-support-crop.png`.
- State contact sheet: `docs/design/artifacts/stitch_v16_states/stitch-v16-states-contact-sheet.png`.
- State Figma export: `docs/design/artifacts/stitch_v16_states/figma-stitch-v16-state-coverage-v2.png`.
- State manifest: `temp/design/stitch_gap_audit/v16_state_screens/stitch-v16-state-screens-manifest.json`.
- State Figma manifest: `temp/design/stitch_gap_audit/stitch-v16-state-coverage-figma-manifest.json`.

## QA Summary

- State renders: 24 PNGs at `390x844`, no bad dimensions.
- Forbidden legacy/cross-IA labels not found in state HTML: `Trang chủ`, `Khẩn cấp`, `Báo thấy`, `Chưa tìm`, `Đã tìm`, `Mở map`, `Report Lost Pet`, `Complete Report`, `PET DETAILS`.
- Figma flow section node stats: 32 frames, 94 text nodes, 107 rectangles.
- Connector geometry check: 75 flow rectangles, 0 intersections with screen frames, 0 colinear overlaps between different flow routes.
- Figma state section node stats: 24 frames, 32 text nodes, 24 rectangles, 0 mojibake hits.

## Known Limitation

These Figma boards import Stitch-rendered screens as images for review and flow planning. They are not yet rebuilt as fully editable native Figma components.
