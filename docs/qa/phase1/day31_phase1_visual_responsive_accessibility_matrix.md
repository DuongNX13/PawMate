# Day 31 - Phase 1 Visual, Responsive và Accessibility Matrix

Status: `PASS`  
Execution date: `2026-07-17`  
Scope: P1-01..P1-16

## Screen evidence

| Screen | Runtime surface | 390x844 golden | Responsive/state/a11y evidence | Result |
|---|---|---|---|---|
| P1-01 | Onboarding | `goldens/day13/p1-01-onboarding-390x844.png` | onboarding widget flow, 16-screen manual contact sheet | PASS |
| P1-02 | Login | `goldens/day13/p1-02-login-error-390x844.png` | API error, validation, loading/duplicate submit, large-text layout | PASS |
| P1-03 | Register | `goldens/day14/p1-03-register-390x844.png` | validation/error/retry/loading; 1.3 text scale; 48dp CTA | PASS |
| P1-04 | OTP Verification | `goldens/day14/p1-04-otp-390x844.png` | expired/error state; 1.3 text scale; 48dp CTA | PASS |
| P1-05 | Pet List | `goldens/day18/p1-05-pet-list-390x844.png` | representative viewport widget checks, navigation/state | PASS |
| P1-06 | Pet Form | `goldens/day18/p1-06-pet-form-390x844.png` | golden 360/390/412/430; fixed CTA; upload/error/edit state | PASS |
| P1-07 | Home | `goldens/day19/p1-07-home-390x844.png` | selected pet/reminder/profile integration and shell widths | PASS |
| P1-08 | Vet Finder Map | `goldens/day23/p1-08-vet-map-390x844.png` | bottom-sheet goldens 360/412/430; permission/empty/error/map states | PASS |
| P1-09 | Vet List | `goldens/day23/p1-09-vet-list-390x844.png` | 360 compact large-text, empty/error/search states | PASS |
| P1-10 | Vet Detail | `goldens/day24/p1-10-vet-detail-390x844.png` | 360 compact large-text, CTA/back/fallback states | PASS |
| P1-11 | Write Review | `goldens/day24/p1-11-write-review-390x844.png` | keyboard-open, validation/duplicate/upload/report states | PASS |
| P1-12 | Health Timeline | `goldens/day27/p1-12-health-timeline-390x844.png` | loading/auth error/filter/selected-pet/no-overflow states | PASS |
| P1-13 | Add Health Event | `goldens/day27/p1-13-add-health-event-390x844.png` | keyboard-open, no-pet, network error/draft retention | PASS |
| P1-14 | Reminder Calendar | `goldens/day28/p1-14-reminder-calendar-390x844.png` | long pet name, keyboard-open create, overdue/filter/action states | PASS |
| P1-15 | Notification Center | `goldens/day28/p1-15-notification-center-390x844.png` | unread/read-all/dismiss/offline/empty states | PASS |
| P1-16 | Profile | `goldens/day19/p1-16-profile-390x844.png` | selected-pet update, account/session state and shell | PASS |

## Cross-cutting checks

| ID | Requirement | Evidence | Result |
|---|---|---|---|
| D31-X-001 | Pixel/reference diff cho đủ 16 screen | `flutter test --no-pub test/visual`; 39/39; 16 canonical files đều 390x844 | PASS |
| D31-X-002 | Representative 360/412/430 | Day10 shell/form/state, P1-06 form và P1-08 map sheet; contact sheet inspected | PASS |
| D31-X-003 | Long text và overflow | Auth 1.3, Pet long name, Vet 360 large text, foundation 360/390/412/430, feature suites | PASS |
| D31-X-004 | Keyboard và fixed CTA | Login, Pet Form, Add Health Event, Reminder create, Write Review/Report; foundation keyboard test | PASS |
| D31-X-005 | Focus order | Foundation focus traversal: fields -> enabled CTA | PASS |
| D31-X-006 | Semantics/touch/contrast | Android/labeled tap target, live-region/state recovery, bottom nav labels, WCAG token checks | PASS |
| D31-X-007 | Images/content density/manual checklist | `phase1-16-screen-contact-sheet.png` and representative-width sheet manually inspected | PASS |

## Exit criteria

- Screens with evidence: `16/16`.
- P0 visual defects: `0`.
- P1 visual/accessibility defects: `0`.
- Day 31 is accepted; Day 32 full regression may start.

