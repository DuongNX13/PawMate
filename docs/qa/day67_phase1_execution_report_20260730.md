# Day 67 - Phase 1 Android execution report

- Status thực thi: **COMPLETE_WITH_PRODUCT_DEFECTS**
- Release gate: **FAIL**
- Build: `output-evidence/day66/pawmate-day66-android-test-debug.apk`
- APK SHA-256: `5ad69d502538a935b325f6330b142cbd85f69d8d9fab62c755a5745a5a125c82`
- Workbook SHA-256: `dcddc1400812e7ebdd0174f3bb063a61a17cd8b1de3c709fd34159583cb50f86`
- Thiết bị: PawMate_API_35 / API 35 / x86_64 / 1080x2400 / 420dpi
- Kỷ luật lane: TEST-only; không sửa production code trong Day 67.

## Kết quả

| Chỉ số | Kết quả |
|---|---:|
| Testcase đã chọn / đã chạy | 49 / 49 |
| P0 | 26 PASS / 0 FAIL |
| P1 | 20 PASS / 2 FAIL |
| P2 | 1 PASS / 0 FAIL |
| P0/P1 bắt buộc đã chạy | 48 / 48 |
| Screen render | 16 / 16 |
| Screen production-reachable | 15 / 16 |
| Impact | 21 PASS / 1 FAIL |

Automation: mobile focused 261 PASS + 1 intentional skip; backend 41/41 PASS; visual 71/71 PASS; Android integration lần đầu 4 PASS/4 FAIL do Redis vắng mặt, sau khi sửa môi trường rerun đúng 4 case lỗi và PASS 4/4. First-failure log vẫn được giữ.

## Screen coverage

| Screen | Render | Production reachability | Evidence |
|---|---|---|---|
| P1-01 | PASS | PASS | output-evidence/day67/day67-entry.png |
| P1-02 | PASS | PASS | output-evidence/day67/d67-p1-02-login-after-logout-exact-apk.png |
| P1-03 | PASS | PASS | output-evidence/day67/d67-p1-03-register-exact-apk.png |
| P1-04 | PASS | PASS | output-evidence/day67/d67-p1-04-otp-exact-apk.png |
| P1-05 | PASS | FAIL | mobile/test/visual/goldens/day18/p1-05-pet-list-390x844.png |
| P1-06 | PASS | PASS | output-evidence/day67/d67-p1-06-pet-form-exact-apk.png |
| P1-07 | PASS | PASS | output-evidence/day67/d67-p1-07-home-with-pet-exact-apk.png |
| P1-08 | PASS | PASS | output-evidence/day67/d67-p1-08-vet-map-permission-granted-exact-apk.png |
| P1-09 | PASS | PASS | output-evidence/day67/d67-p1-09-vet-list-exact-apk.png |
| P1-10 | PASS | PASS | output-evidence/day67/d67-p1-10-vet-detail-reached-from-list-exact-apk.png |
| P1-11 | PASS | PASS | output-evidence/day67/d67-p1-11-write-review-exact-apk.png |
| P1-12 | PASS | PASS | output-evidence/day67/d67-p1-12-health-timeline-exact-apk.png |
| P1-13 | PASS | PASS | output-evidence/day67/d67-p1-13-add-health-event-exact-apk.png |
| P1-14 | PASS | PASS | output-evidence/day67/d67-p1-14-reminder-calendar-exact-apk.png |
| P1-15 | PASS | PASS | output-evidence/day67/d67-p1-15-notification-center-route-exact-apk.png |
| P1-16 | PASS | PASS | output-evidence/day67/d67-p1-16-profile-exact-apk.png |

P1-05 render/golden PASS nhưng production reachability FAIL; đây không được tính là screen product PASS.

## Impact coverage

| Impact | Status | Testcase |
|---|---|---|
| P1-IM-001 | PASS | TC-IMP-001-P, TC-IMP-P1IM001-N |
| P1-IM-002 | PASS | TC-IMP-002-P, TC-IMP-P1IM002-N |
| P1-IM-003 | PASS | TC-IMP-003-P |
| P1-IM-004 | PASS | TC-IMP-004-P, TC-IMP-P1IM004-N |
| P1-IM-005 | PASS | TC-IMP-005-P, TC-IMP-P1IM005-N |
| P1-IM-006 | PASS | TC-IMP-006-P, TC-IMP-P1IM006-N |
| P1-IM-007 | PASS | TC-IMP-007-P, TC-IMP-P1IM007-N |
| P1-IM-008 | PASS | TC-IMP-008-P, TC-IMP-P1IM008-N |
| P1-IM-009 | FAIL | TC-IMP-009-P, TC-IMP-P1IM009-N |
| P1-IM-010 | PASS | TC-IMP-010-P, TC-IMP-P1IM010-N |
| P1-IM-011 | PASS | TC-IMP-011-P, TC-IMP-P1IM011-N |
| P1-IM-012 | PASS | TC-IMP-012-P, TC-IMP-P1IM012-N |
| P1-IM-013 | PASS | TC-IMP-013-P, TC-IMP-P1IM013-N |
| P1-IM-014 | PASS | TC-IMP-014-P, TC-IMP-P1IM014-N |
| P1-IM-015 | PASS | TC-IMP-015-P, TC-IMP-P1IM015-N |
| P1-IM-016 | PASS | TC-IMP-016-P, TC-IMP-P1IM016-N |
| P1-IM-017 | PASS | TC-IMP-017-P, TC-IMP-P1IM017-N |
| P1-IM-018 | PASS | TC-IMP-018-P, TC-IMP-P1IM018-N |
| P1-IM-019 | PASS | TC-IMP-019-P, TC-IMP-P1IM019-N |
| P1-IM-020 | PASS | TC-IMP-020-P, TC-IMP-P1IM020-N |
| P1-IM-021 | PASS | TC-IMP-021-P, TC-IMP-P1IM021-N |
| P1-IM-022 | PASS | TC-IMP-022-P, TC-IMP-P1IM022-N |

## Testcase trace

| Testcase | Priority | Status | Defect | Evidence chính |
|---|---|---|---|---|
| TC-IMP-001-P | P1 | PASS | - | output-evidence/day67/day67-entry.png |
| TC-IMP-002-P | P0 | PASS | - | output-evidence/day67/d67-p1-07-after-valid-login.png |
| TC-IMP-003-P | P2 | PASS | - | output-evidence/day67/d67-p1-02-login-after-logout-exact-apk.png |
| TC-IMP-004-P | P0 | PASS | - | output-evidence/day67/d67-p1-03-register-exact-apk.png |
| TC-IMP-005-P | P0 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.xml |
| TC-IMP-006-P | P1 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.xml |
| TC-IMP-007-P | P0 | PASS | - | output-evidence/day67/d67-pet-detail-exact-apk.xml |
| TC-IMP-008-P | P0 | PASS | - | output-evidence/day67/d67-p1-06-pet-form-exact-apk.png |
| TC-IMP-009-P | P1 | FAIL | D67-P1-001 | output-evidence/day67/d67-pet-detail-exact-apk.xml |
| TC-IMP-010-P | P0 | PASS | - | output-evidence/day67/d67-p1-07-home-with-pet-exact-apk.png |
| TC-IMP-011-P | P0 | PASS | - | output-evidence/day67/d67-p1-08-vet-map-permission-granted-exact-apk.png |
| TC-IMP-012-P | P0 | PASS | - | output-evidence/day67/d67-p1-09-vet-list-exact-apk.png |
| TC-IMP-013-P | P0 | PASS | - | output-evidence/day67/d67-p1-10-vet-detail-reached-from-list-exact-apk.png |
| TC-IMP-014-P | P1 | PASS | - | output-evidence/day67/d67-p1-im014-call-intent.png |
| TC-IMP-015-P | P1 | PASS | - | output-evidence/day67/d67-p1-im015-directions-intent.png |
| TC-IMP-016-P | P1 | PASS | - | output-evidence/day67/d67-p1-11-write-review-exact-apk.png |
| TC-IMP-017-P | P0 | PASS | - | output-evidence/day67/d67-p1-12-health-timeline-exact-apk.png |
| TC-IMP-018-P | P0 | PASS | - | output-evidence/day67/d67-p1-13-add-health-event-exact-apk.png |
| TC-IMP-019-P | P0 | PASS | - | output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt |
| TC-IMP-020-P | P1 | PASS | - | output-evidence/day67/d67-p1-15-notification-center-route-exact-apk.png |
| TC-IMP-021-P | P0 | PASS | - | output-evidence/day67/d67-p1-im021-notification-target.png |
| TC-IMP-022-P | P1 | PASS | - | output-evidence/day67/d67-p1-16-profile-exact-apk.png |
| TC-IMP-P1IM001-N | P1 | PASS | - | output-evidence/day67/day67-entry.png |
| TC-IMP-P1IM002-N | P0 | PASS | - | output-evidence/day67/d67-p1-07-after-valid-login.png |
| TC-IMP-P1IM004-N | P0 | PASS | - | output-evidence/day67/d67-p1-03-register-exact-apk.png |
| TC-IMP-P1IM005-N | P0 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.xml |
| TC-IMP-P1IM006-N | P1 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.xml |
| TC-IMP-P1IM007-N | P0 | PASS | - | output-evidence/day67/d67-pet-detail-exact-apk.xml |
| TC-IMP-P1IM008-N | P0 | PASS | - | output-evidence/day67/d67-p1-06-pet-form-exact-apk.png |
| TC-IMP-P1IM009-N | P1 | FAIL | D67-P1-001 | output-evidence/day67/d67-pet-detail-exact-apk.xml |
| TC-IMP-P1IM010-N | P0 | PASS | - | output-evidence/day67/d67-p1-07-home-with-pet-exact-apk.png |
| TC-IMP-P1IM011-N | P0 | PASS | - | output-evidence/day67/d67-p1-08-vet-map-permission-granted-exact-apk.png |
| TC-IMP-P1IM012-N | P0 | PASS | - | output-evidence/day67/d67-p1-09-vet-list-exact-apk.png |
| TC-IMP-P1IM013-N | P0 | PASS | - | output-evidence/day67/d67-p1-10-vet-detail-reached-from-list-exact-apk.png |
| TC-IMP-P1IM014-N | P1 | PASS | - | output-evidence/day67/d67-p1-im014-call-intent.png |
| TC-IMP-P1IM015-N | P1 | PASS | - | output-evidence/day67/d67-p1-im015-directions-intent.png |
| TC-IMP-P1IM016-N | P1 | PASS | - | output-evidence/day67/d67-p1-11-write-review-exact-apk.png |
| TC-IMP-P1IM017-N | P0 | PASS | - | output-evidence/day67/d67-p1-12-health-timeline-exact-apk.png |
| TC-IMP-P1IM018-N | P0 | PASS | - | output-evidence/day67/d67-p1-13-add-health-event-exact-apk.png |
| TC-IMP-P1IM019-N | P0 | PASS | - | output-evidence/day67/phase1-android-integration-env-corrected-rerun.raw.txt |
| TC-IMP-P1IM020-N | P1 | PASS | - | output-evidence/day67/d67-p1-15-notification-center-route-exact-apk.png |
| TC-IMP-P1IM021-N | P0 | PASS | - | output-evidence/day67/d67-p1-im021-notification-target.png |
| TC-IMP-P1IM022-N | P1 | PASS | - | output-evidence/day67/d67-p1-16-profile-exact-apk.png |
| TC-ST-06 | P1 | PASS | - | output-evidence/day67/phase1-focused-mobile-first-run.raw.txt |
| TC-ST-07 | P1 | PASS | - | output-evidence/day67/d67-p1-07-after-valid-login.png |
| TC-ST-08 | P1 | PASS | - | output-evidence/day67/phase1-focused-mobile-first-run.raw.txt |
| TC-ST-09 | P1 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.png |
| TC-ST-10 | P1 | PASS | - | output-evidence/day67/phase1-focused-mobile-first-run.raw.txt |
| TC-ST-17 | P1 | PASS | - | output-evidence/day67/d67-p1-04-otp-exact-apk.png |

## Kết luận

Day 67 đã **thực thi đủ 49/49** case và sinh defect list, nhưng **không được nâng lên PASS**. Day 68 phải xử lý D67-P1-001 và revalidate P1-IM-007/P1-IM-009/P1-IM-010; D67-P2-002 nên sửa cùng lane. D67-HARNESS-001 là debt của harness, không che khuất kết quả product. iOS compile/render và VoiceOver vẫn thuộc G4C, ngoài scope Day 67.
