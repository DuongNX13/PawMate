# PawMate Dev Mode Rebuild v0.23 - Editable Layer Specs - PILOT

This pilot rebuilds selected Stitch/Figma PNG screens into editable Figma layers. The old flattened screenshot is kept only as a locked reference frame beside each rebuilt screen.

## Evidence
- Figma section: `PawMate Dev Mode Rebuild v0.23 - Editable Layer Specs - PILOT`
- Section node: `300:11302`
- Source audit screens: 56
- Pilot rebuilt screens: 5
- QA status: `fail`
- v0.21/v0.22 section counts after reset: [{"name":"PawMate Visual CSS Handoff v0.21 - Screenshot Fidelity + Element Spec","count":0},{"name":"PawMate Design Tree Handoff v0.22 - Implementation Ready","count":0}]

## Pilot QA
| Code | Screen | Status | Native layers | Visual diff | Dev Mode ready | Problems |
|---|---|---:|---:|---:|---:|---|
| P1-07 | P1-07 Home Screen | FAIL | 29 text / 45 rect / 5 image | 15.653% | no | VISUAL_DIFF_FAIL:15.653; ICON_RASTER_FALLBACK:18; TEXT_LINE_HEIGHT_IN_MANIFEST_ONLY |
| P1-06 | P1-06 Pet Form | FAIL | 23 text / 21 rect / 0 image | 6.533% | no | VISUAL_DIFF_FAIL:6.533; ICON_RASTER_FALLBACK:6; TEXT_LINE_HEIGHT_IN_MANIFEST_ONLY |
| P1-10 | P1-10 Vet Detail | FAIL | 22 text / 24 rect / 2 image | 6.904% | no | VISUAL_DIFF_FAIL:6.904; ICON_RASTER_FALLBACK:9; TEXT_LINE_HEIGHT_IN_MANIFEST_ONLY |
| P2-01 | P2-01 Rescue Home | FAIL | 24 text / 30 rect / 5 image | 6.711% | no | VISUAL_DIFF_FAIL:6.711; ICON_RASTER_FALLBACK:11; TEXT_LINE_HEIGHT_IN_MANIFEST_ONLY |
| P2-04 | P2-04 Case Detail | FAIL | 14 text / 17 rect / 1 image | 6.243% | no | VISUAL_DIFF_FAIL:6.243; ICON_RASTER_FALLBACK:4; TEXT_LINE_HEIGHT_IN_MANIFEST_ONLY |

## Known Limits
- Text layers are real Figma TEXT nodes with font, weight, size, fill, and bounds. The current Figma bridge does not expose text lineHeight/letterSpacing mutation in `create_text`, so CSS line-height is stored in manifest as source metadata.
- Icons are attempted as Material Symbols text. If the font is unavailable in Figma, the icon is created as a separate cropped raster icon layer and reported as a warning.
- This is a pilot, not a FINAL full rebuild. Do not scale to all 56 screens until pilot warnings/failures are accepted or fixed.
