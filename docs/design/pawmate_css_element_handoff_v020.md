# PawMate CSS Element Handoff v0.20

## Scope

This handoff converts the raster-only Figma review boards into a coding-ready element inventory. The source of truth for element CSS is the Stitch HTML exported beside each screen image; the old Figma image boards are kept untouched.

- Flow source: `PawMate Stitch Flow Map v0.19 - Separated Arrow Lanes`.
- State source: `PawMate State Coverage v0.16 - Offline Error Empty Loading`.
- Output JSON: `temp/design/stitch_gap_audit/pawmate-css-element-handoff-v020.json`.
- Figma section: `PawMate Code Handoff v0.20 - CSS Element Spec - FINAL`.

## Rule

Do not code directly from the flattened PNG boards. Use this handoff JSON for bounds, computed CSS, text styles, colors, roles, and source frame IDs, then map repeated UI to Flutter primitives and PawMate tokens.

## Token Source

| Token | CSS | Flutter | Use |
| --- | --- | --- | --- |
| primary500 | #A04100 | AppColors.primary500 | Primary CTA and selected nav foreground |
| primary700 | #572000 | AppColors.primary700 | Pressed/active emphasis |
| primaryAccent | #FF6B00 | AppColors.primaryAccent | Gradient accent only |
| primarySoft | #FFDBCC | AppColors.primarySoft | Soft selected/brand surfaces |
| secondary500 | #476550 | AppColors.secondary500 | Health/success-support accent, secondary actions |
| background | #FBF9F7 | AppColors.background | Light app background |
| surface | #FFFFFF | AppColors.surface | Cards/sheets |
| surfaceMuted | #F5F3F1 | AppColors.surfaceMuted | Inputs/quiet panels |
| border | #E2BFB0 | AppColors.border | Input/card border |
| textPrimary | #1B1C1B | AppColors.textPrimary | Main text |
| textSecondary | #5A4136 | AppColors.textSecondary | Supporting text |
| success | #22C55E | AppColors.success | Da thay/saved/verified |
| error | #BA1A1A | AppColors.error | Validation/failure only |

## Component Primitives

| Primitive | Source | Coding spec |
| --- | --- | --- |
| PawMateAppShell | PawMateBottomNav + Scaffold | Preserve Home/Vet/Health/Rescue/Profile. Active route only changes color/background; icons stay Phase 1. |
| TopBar | AppBar/SliverAppBar | 44-56px touch targets, left back button when task/detail screen, optional right action. |
| PrimaryButton | FilledButtonTheme | height 56px, radius 16px, bg primary500, white label, loading/disabled/error-safe states. |
| SecondaryButton | OutlinedButtonTheme | height 48px, border AppColors.border, label secondary500 or primary500 by context. |
| TextInput | InputDecorationTheme | label above or floating label, filled surfaceMuted, focus border primary500, error border error. |
| ObjectCard | CardThemeData | surface background, radius 16-24, 12-16px padding, leading media/icon, title, subtitle, status/meta. |
| StatusBadge | Custom chip | Chua thay uses warm/orange status; Da thay uses green/success. No Chua tim/Da tim copy. |
| MapPreview | Map widget wrapper | Tap whole preview to open map; do not add visible "Mo map" text if not in design. |
| MediaUploadTile | ImagePickerService | Image/video add tile plus upload progress, failure retry/delete state, min target 44px. |
| StateFeedback | Reusable state scaffold | Default/loading/empty/error/success/offline/permission with one primary recovery action. |

## Screen Inventory

### Phase 1

| Code | Screen | Elements | Text | Images | Figma frame | HTML source |
| --- | --- | --- | --- | --- | --- | --- |
| P1-01 | P1-01 Onboarding | 27 | 6 | 2 | 264:4207 | docs/design/artifacts/stitch_v13_gap_fill/p1-01-pawmate-onboarding-story.html |
| P1-02 | P1-02 Login Screen | 30 | 11 | 1 | 264:4210 | docs/design/artifacts/stitch_v13_gap_fill/p1-02-p1-02-login-screen-v0-13-stitch-gap-fill.html |
| P1-03 | P1-03 Register | 44 | 17 | 3 | 264:4213 | docs/design/artifacts/stitch_v13_gap_fill/p1-03-p1-03-register-v0-13-stitch-gap-fill.html |
| P1-04 | P1-04 OTP Verification | 37 | 12 | 3 | 264:4216 | docs/design/artifacts/stitch_v13_gap_fill/p1-04-p1-04-otp-verification-v0-13-stitch-gap-fill.html |
| P1-07 | P1-07 Home Screen | 96 | 47 | 5 | 264:4235 | docs/design/artifacts/stitch_v13_gap_fill/p1-07-p1-07-home-screen-v0-13-stitch-gap-fill.html |
| P1-05 | P1-05 Pet List | 69 | 31 | 3 | 264:4238 | docs/design/artifacts/stitch_v13_gap_fill/p1-05-p1-05-pet-list-v0-13-stitch-gap-fill.html |
| P1-06 | P1-06 Pet Form | 55 | 23 | 0 | 264:4241 | docs/design/artifacts/stitch_v13_gap_fill/p1-06-p1-06-pet-form-v0-13-stitch-gap-fill.html |
| P1-16 | P1-16 Profile Screen | 87 | 41 | 3 | 264:4244 | docs/design/artifacts/stitch_v13_gap_fill/p1-16-p1-16-profile-screen-v0-13-stitch-gap-fill.html |
| P1-08 | P1-08 Vet Finder Map | 92 | 47 | 3 | 264:4263 | docs/design/artifacts/stitch_v13_gap_fill/p1-08-p1-08-vet-finder-map-v0-13-stitch-gap-fill.html |
| P1-09 | P1-09 Vet List | 97 | 46 | 5 | 264:4266 | docs/design/artifacts/stitch_v13_gap_fill/p1-09-p1-09-vet-list-v0-13-stitch-gap-fill.html |
| P1-10 | P1-10 Vet Detail | 55 | 31 | 2 | 264:4269 | docs/design/artifacts/stitch_v13_gap_fill/p1-10-p1-10-vet-detail-v0-13-stitch-gap-fill.html |
| P1-11 | P1-11 Write Review | 51 | 25 | 1 | 264:4272 | docs/design/artifacts/stitch_v13_gap_fill/p1-11-p1-11-write-review-v0-13-stitch-gap-fill.html |
| P1-12 | P1-12 Health Timeline | 84 | 44 | 1 | 264:4291 | docs/design/artifacts/stitch_v13_gap_fill/p1-12-p1-12-health-timeline-v0-13-stitch-gap-fill.html |
| P1-13 | P1-13 Add Health Event | 70 | 29 | 3 | 264:4294 | docs/design/artifacts/stitch_v13_gap_fill/p1-13-p1-13-add-health-event-v0-13-stitch-gap-fill.html |
| P1-14 | P1-14 Reminder Calendar | 108 | 55 | 3 | 264:4297 | docs/design/artifacts/stitch_v13_gap_fill/p1-14-p1-14-reminder-calendar-v0-13-stitch-gap-fill.html |
| P1-15 | P1-15 Notification Center | 68 | 34 | 0 | 264:4300 | docs/design/artifacts/stitch_v13_gap_fill/p1-15-p1-15-notification-center-v0-13-stitch-gap-fill.html |

### Phase 2

| Code | Screen | Elements | Text | Images | Figma frame | HTML source |
| --- | --- | --- | --- | --- | --- | --- |
| P2-01 | P2-01 Rescue Home | 74 | 35 | 5 | 264:4319 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-01-rescue-home-v012.html |
| P2-02 | P2-02 Create Lost Alert | 55 | 22 | 3 | 264:4322 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-02-create-lost-alert-v012.html |
| P2-03 | P2-03 Lost Info Form | 52 | 18 | 1 | 264:4325 | docs/design/artifacts/stitch_v13_gap_fill/p2-03-p2-03-lost-info-form-v0-13-stitch-gap-fill.html |
| P2-04 | P2-04 Case Detail | 34 | 18 | 1 | 264:4328 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-04-case-detail-v012.html |
| P2-05 | P2-05 Rescue Map | 72 | 28 | 3 | 264:4347 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-05-rescue-map-v012.html |
| P2-06 | P2-06 Case Comment | 51 | 23 | 1 | 264:4350 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-06-case-comment-v012.html |
| P2-07 | P2-07 Case Status Update | 60 | 28 | 1 | 264:4353 | docs/design/artifacts/phase2_v12_stitch_visual_refresh/p2-07-case-status-update-v012.html |
| P2-08 | P2-08 Case Discussion | 84 | 38 | 5 | 264:4356 | docs/design/artifacts/stitch_v13_gap_fill/p2-08-p2-08-case-discussion-v0-13-stitch-gap-fill.html |
| P2-09 | P2-09 Adoption Swipe Deck | 58 | 28 | 4 | 264:4380 | docs/design/artifacts/stitch_v13_gap_fill/p2-09-p2-09-adoption-swipe-deck-v0-14-tinder-flow.html |
| P2-10 | P2-10 Adoption Profile | 53 | 26 | 1 | 264:4383 | docs/design/artifacts/stitch_v13_gap_fill/p2-10-p2-10-adoption-profile-v0-13-stitch-gap-fill.html |
| P2-11 | P2-11 Adoption Request Form | 44 | 17 | 1 | 264:4386 | docs/design/artifacts/stitch_v13_gap_fill/p2-11-p2-11-adoption-request-form-v0-14-tinder-flow.html |
| P2-12 | P2-12 Shelter Chat | 51 | 22 | 1 | 264:4389 | docs/design/artifacts/stitch_v13_gap_fill/p2-12-p2-12-shelter-chat-v0-13-stitch-gap-fill.html |
| P2-13 | P2-13 Health Hub | 104 | 51 | 1 | 264:4413 | docs/design/artifacts/stitch_v13_gap_fill/p2-13-p2-13-health-hub-v0-13-stitch-gap-fill.html |
| P2-14 | P2-14 Notification Preferences | 54 | 19 | 0 | 264:4416 | docs/design/artifacts/stitch_v13_gap_fill/p2-14-p2-14-notification-preferences-v0-13-stitch-gap-fill.html |
| P2-15 | P2-15 Privacy Defaults | 57 | 18 | 0 | 264:4419 | docs/design/artifacts/stitch_v13_gap_fill/p2-15-p2-15-privacy-defaults-v0-13-stitch-gap-fill.html |
| P2-16 | P2-16 Profile Controls | 85 | 39 | 1 | 264:4422 | docs/design/artifacts/stitch_v13_gap_fill/p2-16-p2-16-profile-controls-v0-13-stitch-gap-fill.html |

### State Coverage

| Code | Screen | Elements | Text | Images | Figma frame | HTML source |
| --- | --- | --- | --- | --- | --- | --- |
| ST-01 | ST-01 Offline Full Screen | 37 | 20 | 1 | 257:3182 | docs/design/artifacts/stitch_v16_states/st-01-st-01-offline-full-screen-v0-16-state-coverage.html |
| ST-02 | ST-02 Network Error Retry | 57 | 20 | 12 | 257:3185 | docs/design/artifacts/stitch_v16_states/st-02-st-02-network-error-retry-v0-16-state-coverage.html |
| ST-03 | ST-03 Loading Skeleton | 60 | 14 | 20 | 257:3188 | docs/design/artifacts/stitch_v16_states/st-03-st-03-loading-skeleton-v0-16-state-coverage.html |
| ST-23 | ST-23 Map Service Unavailable | 77 | 39 | 5 | 257:3191 | docs/design/artifacts/stitch_v16_states/st-23-st-23-map-service-unavailable-v0-16-state-coverage.html |
| ST-04 | ST-04 Empty First Pet | 38 | 20 | 1 | 257:3195 | docs/design/artifacts/stitch_v16_states/st-04-st-04-empty-first-pet-v0-16-state-coverage.html |
| ST-05 | ST-05 Empty Nearby Rescue | 52 | 25 | 2 | 257:3198 | docs/design/artifacts/stitch_v16_states/st-05-st-05-empty-nearby-rescue-v0-16-state-coverage.html |
| ST-06 | ST-06 Vet Search No Results | 47 | 25 | 1 | 257:3201 | docs/design/artifacts/stitch_v16_states/st-06-st-06-vet-search-no-results-v0-16-state-coverage.html |
| ST-15 | ST-15 Location Permission Needed | 43 | 22 | 2 | 257:3204 | docs/design/artifacts/stitch_v16_states/st-15-st-15-location-permission-needed-v0-16-state-coverage.html |
| ST-07 | ST-07 Login Success | 18 | 4 | 2 | 257:3208 | docs/design/artifacts/stitch_v16_states/st-07-st-07-login-success-v0-16-state-coverage.html |
| ST-08 | ST-08 Login Failure | 27 | 11 | 1 | 257:3211 | docs/design/artifacts/stitch_v16_states/st-08-st-08-login-failure-v0-16-state-coverage.html |
| ST-09 | ST-09 Register Success | 29 | 10 | 1 | 257:3214 | docs/design/artifacts/stitch_v16_states/st-09-st-09-register-success-v0-16-state-coverage.html |
| ST-10 | ST-10 Register Failure | 38 | 14 | 1 | 257:3217 | docs/design/artifacts/stitch_v16_states/st-10-st-10-register-failure-v0-16-state-coverage.html |
| ST-17 | ST-17 OTP Expired | 24 | 14 | 1 | 257:3220 | docs/design/artifacts/stitch_v16_states/st-17-st-17-otp-expired-v0-16-state-coverage.html |
| ST-13 | ST-13 Lost Alert Submit Failure | 48 | 23 | 2 | 257:3224 | docs/design/artifacts/stitch_v16_states/st-13-st-13-lost-alert-submit-failure-v0-16-state-coverage.html |
| ST-16 | ST-16 Media Upload Failure | 47 | 22 | 2 | 257:3227 | docs/design/artifacts/stitch_v16_states/st-16-st-16-media-upload-failure-v0-16-state-coverage.html |
| ST-18 | ST-18 Comment Send Failure | 60 | 31 | 3 | 257:3230 | docs/design/artifacts/stitch_v16_states/st-18-st-18-comment-send-failure-v0-16-state-coverage.html |
| ST-22 | ST-22 Status Update Success | 44 | 22 | 3 | 257:3233 | docs/design/artifacts/stitch_v16_states/st-22-st-22-status-update-success-v0-16-state-coverage.html |
| ST-14 | ST-14 Adoption Request Submitted | 35 | 16 | 3 | 257:3237 | docs/design/artifacts/stitch_v16_states/st-14-st-14-adoption-request-submitted-v0-16-state-coverage.html |
| ST-19 | ST-19 Adoption Request Failure | 40 | 21 | 2 | 257:3240 | docs/design/artifacts/stitch_v16_states/st-19-st-19-adoption-request-failure-v0-16-state-coverage.html |
| ST-20 | ST-20 Empty My Adoption Requests | 35 | 16 | 1 | 257:3243 | docs/design/artifacts/stitch_v16_states/st-20-st-20-empty-my-adoption-requests-v0-16-state-coverage.html |
| ST-21 | ST-21 Chat Send Failure | 26 | 11 | 2 | 257:3246 | docs/design/artifacts/stitch_v16_states/st-21-st-21-chat-send-failure-v0-16-state-coverage.html |
| ST-11 | ST-11 Save Update Success | 61 | 29 | 2 | 257:3250 | docs/design/artifacts/stitch_v16_states/st-11-st-11-save-update-success-v0-16-state-coverage.html |
| ST-12 | ST-12 Save Update Failure | 53 | 25 | 1 | 257:3253 | docs/design/artifacts/stitch_v16_states/st-12-st-12-save-update-failure-v0-16-state-coverage.html |
| ST-24 | ST-24 Empty Notifications | 35 | 18 | 1 | 257:3256 | docs/design/artifacts/stitch_v16_states/st-24-st-24-empty-notifications-v0-16-state-coverage.html |

## Element Schema

Each screen in JSON includes:

- `source`: original Figma frame/image IDs and HTML/PNG paths.
- `roleCounts`: inferred role counts such as `primary-or-task-cta`, `input`, `card-container`, `bottom-nav`.
- `textStyles`: computed font family, size, weight, line-height, color, and usage count.
- `colors`: computed visible colors and usage count.
- `elements[]`: full visible element list with `bounds`, inferred `role`, text, class name, and computed CSS.

## Coding Plan Gate

1. Build/reuse primitives first: shell, bottom nav, top bar, buttons, inputs, cards, chips, media upload, map preview, state feedback.
2. Implement screens from repeated primitive patterns, not one-off HTML copying.
3. Preserve Phase 1 navigation exactly: Home / Vet / Health / Rescue / Profile.
4. Keep state boards as reusable state variants: loading, empty, offline, network error, permission, success, failure.
5. Verify screenshot parity on 390x844 and at least one larger Android viewport before sign-off.

## QA Result

- Screens extracted: 56.
- Missing HTML sources: 0.
- Visible elements indexed: 3089.
- Text elements indexed: 1401.
- Mojibake text hits after repair: 0.
