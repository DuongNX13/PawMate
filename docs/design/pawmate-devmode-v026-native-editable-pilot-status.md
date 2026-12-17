# PawMate Dev Mode v0.26 Native Editable Pilot Status

Generated: 2026-06-02

## Verdict

`PawMate Native Editable Rebuild v0.26 - P1-07 Pilot - TRUE EDITABLE` is **not ready for handoff**.

The pilot proves the correct direction structurally: the `NativeEditable/P1-07 Home Screen` frame does not use a full-screen PNG as the visible UI, and it creates real text/image/shape layers. However, the visual reconstruction is still above the failure threshold and must not be scaled to all screens.

## Current Evidence

- Figma section: `PawMate Native Editable Rebuild v0.26 - P1-07 Pilot - TRUE EDITABLE`
- Section id: `308:23404`
- Native frame id: recorded in `temp/design/stitch_gap_audit/pawmate-native-editable-v026-p1-07-qa.json`
- QA status: `FAIL_VISUAL_DIFF`
- Visual diff: `10.7944%`
- No full PNG in native frame: `true`
- Created layers:
  - Shapes: `31`
  - Images: `6`
  - Editable text: `28`
  - Icon fallbacks: `14`
  - Font fallbacks: `0`

## What Was Wrong Before

The previous PNG-fidelity approach kept a full-screen rendered PNG as the visible UI and added transparent or semi-transparent DevMode layers on top. That made visual diff look perfect, but editing or deleting a text layer did not change the visible screen. That approach is not a valid editable Figma Dev Mode rebuild.

## Remaining Issues In v0.26

- Native reconstruction still differs from the source screenshot beyond the allowed threshold.
- Some differences come from native Figma font metrics versus browser rendering.
- Some style properties from Stitch HTML, such as shadows, rings, clipping, image object-position, and exact layer stacking, are not fully reconstructed yet.
- The pilot is acceptable as a structural proof only, not as developer handoff.
- Latest fixes applied:
  - Text with CSS `uppercase` now renders uppercase in native text layers.
  - Button labels are centered from their button bounds instead of being placed at the top-left of the button.
  - The `Gọi ngay` CTA text no longer overlaps the call icon.
  - The add-pet dashed circle is a cropped non-text control instead of an incorrect solid stroke.
  - Avatar/ring and adoption image areas use small crops where native reconstruction was causing large visual drift, while text labels/badges remain native overlays.
  - Pet status badges `KHỎE` and `CẦN TIÊM` now use wider native chip bounds and safer text boxes so Vietnamese text is not clipped.
  - Adoption card no longer keeps `NHẬN NUÔI` on top of the image; the label is moved below the image, and a native `Xem thêm` link is added on the right side as the handoff target for Adoption.

Note: the latest visual diff is higher than the earlier `7.9302%` because the screen now intentionally diverges from the old reference PNG for the adoption-card product change requested by the user. This does not weaken the structural proof: `noFullPngTruth` remains `true`, and the corrected labels are editable text layers.

## Required Next Step

Do not scale to 56 screens yet.

Improve `temp/design/stitch_gap_audit/generate_native_editable_v026_p1_07_pilot.mjs` until `P1-07` passes both gates:

1. `noFullPngTruth = true`
2. `visualDiffPercent <= 5%`

Only after the pilot passes should the same generator pattern be applied to other PawMate screens.
