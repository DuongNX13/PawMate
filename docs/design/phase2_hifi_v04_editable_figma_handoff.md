# PawMate Phase 2 Hi-Fi Figma Handoff v0.4

Date: `2026-05-18`
Status: `Current editable baseline`

## Source Of Truth

- Figma file: `Pawmate Desgin`
- Page: `PawMate Stitch Intake`
- Active section: `Phase 2 Mobile Screens - v0.4 Editable Elements + Pixel Specs - FINAL`
- Active section id: `143:10175`
- Replaces: `Phase 2 Mobile Screens - v0.3.1 Spacing + Alignment QA - FINAL`

v0.4 replaces v0.3.1 because v0.3.1 was useful for spacing review but still image-backed. This handoff rebuilds Phase 2 as real inspectable Figma elements: frames, text layers, vector/shape primitives, local paint styles, local text styles, and layer names with pixel specs.

## Frame Map

| Index | Screen | Figma frame id |
| --- | --- | --- |
| 0 | `P2-00 Design System Lock` | `143:10176` |
| 1 | `P2-01 Rescue Home` | `143:10218` |
| 2 | `P2-02 Create Lost Alert` | `143:10286` |
| 3 | `P2-03 Lost Alert Detail` | `143:10357` |
| 4 | `P2-04 Rescue Map` | `143:10420` |
| 5 | `P2-05 Report Sighting` | `143:10480` |
| 6 | `P2-06 Match Review` | `143:10550` |
| 7 | `P2-07 Community Feed` | `143:10620` |
| 8 | `P2-08 Post Detail Report` | `143:10680` |
| 9 | `P2-09 Adoption List` | `143:10736` |
| 10 | `P2-10 Adoption Detail Apply` | `143:10817` |
| 11 | `P2-11 Shelter Applicants` | `143:10874` |
| 12 | `P2-12 Chat Thread` | `143:10951` |
| 13 | `P2-13 Knowledge Hub` | `143:11002` |
| 14 | `P2-14 Notification Preferences` | `143:11070` |
| 15 | `P2-15 Privacy Safety Controls` | `143:11136` |

## Design Lock

- Typography: `Be Vietnam Pro`, letter spacing `0`.
- Type styles: Display `30/40`, Screen Title `26/36`, Section Title `20/28`, Card Title `16/24`, Body `14/22`, Meta `12/18`, Button `14/20`, Nav `10/14`.
- Mobile frame: `390x844`.
- Safe horizontal margin: `24px`.
- Default content gap: `16px`; dense screens use `12px` only where validated.
- Primary card/list radius: `16px`.
- Bottom nav order: `Home`, `Vet`, `Health`, `Rescue`, `Profile`.
- Bottom nav icon lock: `Health` uses a heart icon; active `Rescue` uses a dog emoji icon.
- Active rescue CTA: `#B54D1D`; secondary trust/map color: `#2D5A88`; adoption/rescue accent teal: `#55C7C0`.

## QA Notes

- Layer QA result: `1023` real Figma nodes, including `448` frames, `326` text nodes, `82` rectangles, and `166` ellipses.
- Overflow QA result: `allOverflow=0`, `textOverflow=0`.
- Adoption list cards were increased so icon, name, body, and `Shelter verified` chip have clear spacing.
- Match review comparison cards use an explicit paired gap and independent card padding.
- Notification preferences use a two-line lead, taller quiet-hours card, and validated dense-row gaps.
- No screen should be treated as implementation-ready from v0.3.1; use this v0.4 section and token file instead.

## Evidence

- Figma live section export: `docs/design/artifacts/phase2_v04_editable_figma_live_section.png`
- Adoption list proof: `docs/design/artifacts/phase2_v04_editable_adoption_list.png`
- Match review proof: `docs/design/artifacts/phase2_v04_editable_match_review.png`
- Notification proof: `docs/design/artifacts/phase2_v04_editable_notification_preferences.png`
- CSS token export: `docs/design/artifacts/phase2_v04_editable_tokens.css`
- Manifest: `temp/design/phase2_v04_editable/phase2_v04_editable_manifest.json`
- Rebuild script: `temp/design/phase2_v04_editable/create_phase2_v04_editable.mjs`
