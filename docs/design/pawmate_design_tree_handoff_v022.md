# PawMate Design Tree Handoff v0.22

## What This Is

This is the implementation-ready handoff layer between the flattened Stitch/Figma screenshots and Flutter development.
The screenshot remains the visual source of truth; the Design Tree JSON carries hierarchy, bounds, styles, assets, tokens, spacing, state metadata, and QA proof.

## Outputs

- Design Tree JSON: `temp/design/stitch_gap_audit/pawmate-design-tree-v022.json`
- QA JSON: `temp/design/stitch_gap_audit/pawmate-design-tree-v022-qa.json`
- Figma manifest: `temp/design/stitch_gap_audit/pawmate-design-tree-v022-figma-manifest.json`
- Figma section: `PawMate Design Tree Handoff v0.22 - Implementation Ready`

## Summary QA

- Status: warn
- Screens: 56 (16 Phase 1, 16 Phase 2, 24 states)
- Nodes: 3091
- Text nodes: 794
- Images: 89
- Icons: 501
- Image load failures localized as crops: 16
- Local image crops: 89
- Flattened Figma frames: 56
- Editable Figma frames: 0
- Missing source: 0
- Visual diff failures: 0
- Visual diff warnings: 16

## Implementation Rule

- Do not code from raw screenshots only.
- Do not rebuild the UI by copying raw Stitch HTML.
- Use `flatIndex[].bounds` as proof coordinates and implement with PawMate primitives/tokens.
- Screenshot verification at 390x844 is required before marking a screen as implemented.

## PawMate Guards

- Required bottom nav labels: Home / Vet / Health / Rescue / Profile
- P2 Home Dashboard found: NO
- Invalid Rescue status text hits: 0
- Translated nav text hits: 0

## Primitive Mapping

| Primitive | Flutter direction |
|---|---|
| SCREEN | Scaffold + route body, preserve PawMate shell |
| FRAME | Container/Padding/Row/Column/Stack from layout fields |
| CARD | PawMate card primitive with fill/radius/stroke/shadow |
| TEXT | Text with typography + overflow proof |
| ICON | Material Symbols or PawMate icon wrapper |
| IMAGE | Image with objectFit and clipped radius parent |
| BUTTON/CTA_BAR | PawMate button/fixed CTA primitive |
| INPUT | PawMate form field states |
| BOTTOM_NAV | Existing PawMate bottom nav only |
| MAP_PREVIEW | Map preview widget with tap behavior from flow |

## Screen QA Table

| Code | Screen | Status | Nodes | Visual diff | Source | Problems |
|---|---|---:|---:|---:|---|---|
| P1-01 | P1-01 Onboarding | pass | 27 | 0 | flattened-png-frame | - |
| P1-02 | P1-02 Login Screen | pass | 30 | 0 | flattened-png-frame | - |
| P1-03 | P1-03 Register | pass | 44 | 0.402 | flattened-png-frame | - |
| P1-04 | P1-04 OTP Verification | pass | 37 | 0.39 | flattened-png-frame | - |
| P1-07 | P1-07 Home Screen | pass | 96 | 0.062 | flattened-png-frame | - |
| P1-05 | P1-05 Pet List | pass | 69 | 0.063 | flattened-png-frame | - |
| P1-06 | P1-06 Pet Form | pass | 55 | 0.041 | flattened-png-frame | - |
| P1-16 | P1-16 Profile Screen | pass | 87 | 0.197 | flattened-png-frame | - |
| P1-08 | P1-08 Vet Finder Map | pass | 92 | 0.068 | flattened-png-frame | - |
| P1-09 | P1-09 Vet List | pass | 97 | 0.101 | flattened-png-frame | - |
| P1-10 | P1-10 Vet Detail | pass | 55 | 0.014 | flattened-png-frame | - |
| P1-11 | P1-11 Write Review | pass | 51 | 0.047 | flattened-png-frame | - |
| P1-12 | P1-12 Health Timeline | pass | 84 | 0.028 | flattened-png-frame | - |
| P1-13 | P1-13 Add Health Event | pass | 70 | 0.078 | flattened-png-frame | - |
| P1-14 | P1-14 Reminder Calendar | pass | 108 | 0.049 | flattened-png-frame | - |
| P1-15 | P1-15 Notification Center | pass | 68 | 0.4 | flattened-png-frame | - |
| P2-01 | P2-01 Rescue Home | pass | 74 | 0.019 | flattened-png-frame | - |
| P2-02 | P2-02 Create Lost Alert | pass | 55 | 0.096 | flattened-png-frame | - |
| P2-03 | P2-03 Lost Info Form | pass | 52 | 0.022 | flattened-png-frame | - |
| P2-04 | P2-04 Case Detail | warn | 34 | 36.109 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:36.109 |
| P2-05 | P2-05 Rescue Map | pass | 72 | 0.176 | flattened-png-frame | - |
| P2-06 | P2-06 Case Comment | warn | 51 | 30.569 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:30.569 |
| P2-07 | P2-07 Case Status Update | pass | 60 | 1.227 | flattened-png-frame | - |
| P2-08 | P2-08 Case Discussion | pass | 84 | 0.023 | flattened-png-frame | - |
| P2-09 | P2-09 Adoption Swipe Deck | warn | 58 | 39.784 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:39.784 |
| P2-10 | P2-10 Adoption Profile | warn | 53 | 46 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:46 |
| P2-11 | P2-11 Adoption Request Form | warn | 44 | 3.537 | flattened-png-frame | VISUAL_DIFF_WARN:3.537 |
| P2-12 | P2-12 Shelter Chat | pass | 51 | 0.092 | flattened-png-frame | - |
| P2-13 | P2-13 Health Hub | pass | 104 | 0.003 | flattened-png-frame | - |
| P2-14 | P2-14 Notification Preferences | pass | 54 | 0 | flattened-png-frame | - |
| P2-15 | P2-15 Privacy Defaults | pass | 57 | 0.002 | flattened-png-frame | - |
| P2-16 | P2-16 Profile Controls | pass | 85 | 0.091 | flattened-png-frame | - |
| ST-01 | ST-01 Offline Full Screen | pass | 38 | 0.053 | flattened-png-frame | - |
| ST-02 | ST-02 Network Error Retry | warn | 57 | 2.394 | flattened-png-frame | VISUAL_DIFF_WARN:2.394 |
| ST-03 | ST-03 Loading Skeleton | pass | 60 | 0 | flattened-png-frame | - |
| ST-23 | ST-23 Map Service Unavailable | pass | 77 | 0 | flattened-png-frame | - |
| ST-04 | ST-04 Empty First Pet | pass | 38 | 0.006 | flattened-png-frame | - |
| ST-05 | ST-05 Empty Nearby Rescue | warn | 52 | 18.579 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:18.579 |
| ST-06 | ST-06 Vet Search No Results | warn | 47 | 3.948 | flattened-png-frame | VISUAL_DIFF_WARN:3.948 |
| ST-15 | ST-15 Location Permission Needed | warn | 43 | 2.017 | flattened-png-frame | VISUAL_DIFF_WARN:2.017 |
| ST-07 | ST-07 Login Success | warn | 18 | 4.79 | flattened-png-frame | VISUAL_DIFF_WARN:4.79 |
| ST-08 | ST-08 Login Failure | pass | 27 | 0.012 | flattened-png-frame | - |
| ST-09 | ST-09 Register Success | warn | 29 | 6.326 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:6.326 |
| ST-10 | ST-10 Register Failure | pass | 38 | 0.035 | flattened-png-frame | - |
| ST-17 | ST-17 OTP Expired | pass | 24 | 0.036 | flattened-png-frame | - |
| ST-13 | ST-13 Lost Alert Submit Failure | pass | 48 | 0.007 | flattened-png-frame | - |
| ST-16 | ST-16 Media Upload Failure | warn | 47 | 25.888 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:25.888 |
| ST-18 | ST-18 Comment Send Failure | warn | 61 | 7.488 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:7.488 |
| ST-22 | ST-22 Status Update Success | pass | 44 | 0 | flattened-png-frame | - |
| ST-14 | ST-14 Adoption Request Submitted | warn | 35 | 5.954 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:5.954 |
| ST-19 | ST-19 Adoption Request Failure | pass | 40 | 1.934 | flattened-png-frame | - |
| ST-20 | ST-20 Empty My Adoption Requests | pass | 35 | 1.452 | flattened-png-frame | - |
| ST-21 | ST-21 Chat Send Failure | pass | 26 | 1.739 | flattened-png-frame | - |
| ST-11 | ST-11 Save Update Success | warn | 61 | 5.137 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:5.137 |
| ST-12 | ST-12 Save Update Failure | pass | 53 | 0.025 | flattened-png-frame | - |
| ST-24 | ST-24 Empty Notifications | warn | 35 | 18.768 | flattened-png-frame | VISUAL_DIFF_ASSET_DRIFT:18.768 |

## Module Notes

- App shell: source of truth remains Home / Vet / Health / Rescue / Profile.
- Rescue: status labels must remain Chưa thấy / Đã thấy; owner-only status mutation is metadata/flow behavior, not public CTA.
- Forms: use Design Tree input bounds plus PawMate default/focus/error/disabled states.
- States: `stateMetadata` gives trigger, expected UI, and recovery action for ST screens.
- Visual proof: compare implemented Flutter screenshot against each `source.pngPath` at 390x844.
