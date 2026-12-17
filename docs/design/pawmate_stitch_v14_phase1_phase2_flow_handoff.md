# PawMate Stitch v0.14 Phase 1 + Phase 2 Flow Handoff

## Objective

Compare current Figma PawMate coverage with the Stitch project `2375517817629542727`, fill missing Phase 1/Phase 2 screens in Stitch, update Adoption to a Tinder-style flow, then import the complete grouped screen flow back into Figma.

## Figma Output

- Section: `PawMate Stitch Gap Fill v0.14 - Phase 1 + Phase 2 Flow`
- Section node: `252:2750`
- Imported screens: `32`
- Flow arrows: `25`
- Overview export: `docs/design/artifacts/stitch_v13_gap_fill/figma-stitch-v14-flow-section-v2.png`
- Canonical flow manifest: `temp/design/stitch_gap_audit/stitch-v13-canonical-flow-manifest.json`

## Stitch Adoption Update

The Adoption flow now follows the requested Tinder-style interaction:

1. `P2-09 Adoption Swipe Deck`
   - First screen when entering Adoption.
   - Swipe left / X means skip to next pet.
   - Swipe right / heart opens the pet profile/request entry.
   - Keeps Phase 1 shell labels when bottom nav appears: `Home / Vet / Health / Rescue / Profile`.

2. `P2-10 Adoption Profile`
   - Full pet profile with large hero photo and fixed `Gửi yêu cầu nhận nuôi` CTA.

3. `P2-11 Adoption Request Form`
   - Focused request form with residence, experience, caretaker, schedule, consent, and fixed `Gửi yêu cầu` CTA.

4. `P2-12 Shelter Chat`
   - Continues after submit.

## QA Evidence

- Rendered Stitch HTML to `390x844`.
- Verified rendered PNG dimensions:
  - `docs/design/artifacts/stitch_v13_gap_fill/rendered_390x844`: `26`, bad dimensions `0`.
  - `docs/design/artifacts/phase2_v12_stitch_visual_refresh/rendered_390x844`: `6`, bad dimensions `0`.
- Forbidden legacy labels grep returned no matches for:
  - `Trang chủ`
  - `Khẩn cấp`
  - `Báo thấy`
  - `Chưa tìm`
  - `Đã tìm`
  - `Mở map`
- Figma node verification:
  - Frames: `32`
  - Text nodes: `92`
  - Rectangles/arrows: `57`
  - Mojibake in board annotations: `0`

## Files Touched

- `temp/design/stitch_gap_audit/generate_missing_stitch_v13.mjs`
- `temp/design/stitch_gap_audit/render_stitch_html_390x844.mjs`
- `temp/design/stitch_gap_audit/import_stitch_v13_flow_to_figma.mjs`
- `temp/design/stitch_gap_audit/v13_missing_screens/stitch-v13-gap-fill-manifest.json`
- `temp/design/stitch_gap_audit/stitch-v13-canonical-flow-manifest.json`
- `docs/design/artifacts/stitch_v13_gap_fill/**`
- `docs/design/artifacts/phase2_v12_stitch_visual_refresh/rendered_390x844/**`

## Notes

- The Figma section uses imported rendered screen images, not editable native Figma primitives.
- Board annotations use ASCII labels to avoid Figma RPC text encoding issues. The screen renders themselves retain the original Vietnamese UI copy from Stitch.
- Existing dirty/untracked repo files were not reverted or cleaned.
