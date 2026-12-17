# PawMate SRS v1.1 — Android-first E2E execution report

## Kết luận

`PASS_AUTOMATED_ANDROID_BASELINE` trên emulator Android API 35.

- Exact release APK cold-start/render: PASS; SHA-256 `ad939b1cbdb8efa35ba8622a3305d5a440948911ae53e19920eb14e434570b61`.
- Toàn bộ 10 file integration hiện có: 11/11 test PASS; fatal/ANR = 0.
- Full mobile: 660 PASS, 1 intentional skip, line coverage 84.48%; analyze 0 issue.
- Fresh Android debug build với production flag profile: PASS; SHA-256 `f093220291887afb3cb617052919532f3cffdc9b759c62be232cc689de524c3e`.
- Backend default regression: 348 PASS, 10 configured PostgreSQL skips, line coverage 82.62%; lint/build/Prisma validate/audit PASS, 0 production vulnerability.
- PostgreSQL opt-in: 10/10 PASS riêng trên runtime local cô lập (8 Rescue + 2 Day 70 transaction); mobile auth logout opt-in 1/1 PASS.
- Rescue profiles: production `false/false` 56/56; Day39 `true/false` 56/56; Day40 `true/true` 59/59.
- Test DB trở lại đúng baseline; port 3000/5432/6379 và emulator đều dừng sạch.
- Không phát hiện product defect P0/P1 trong phạm vi đã thực thi.

Đây không phải claim 743/743 manual E2E PASS. Bộ catalog có 743 case được thiết kế và trace 464/464 requirement; lần này hoàn thành automated Android baseline cùng 11 hành trình thiết bị đại diện. 300 case HYBRID và 110 case AUTOMATE_LATER vẫn được giữ `NOT_EXECUTED_EXACT_CASE` để không che giấu phần chưa test.

## Nguồn yêu cầu đã khóa

| Phase | SRS | SHA-256 |
|---|---|---|
| Phase 1 | `PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx` | `0941f3bd4bda4228ab137ac5a172919d5a7a1329c17d92fcbf09f8fdb8e78248` |
| Phase 2 | `PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx` | `8b53e336ab1b4042335c786648083d275a96d0e5ddb3101437d0a97ad0c418ed` |

Thiết kế test gồm 464 requirement, 743 testcase, 148 P0, 595 P1 và không có requirement bị bỏ map.

## Hành trình Android đã chạy

| Journey | Phạm vi | Kết quả |
|---|---|---|
| onboarding-smoke | Cold app boot, Onboarding title và entry actions | PASS |
| pet-crud-full | Pet List → Create → backend persistence → Home/Profile → cleanup | PASS |
| auth-home-pet-profile | Real login → Home → Pet Detail/List → Profile shared state | PASS |
| vet-map-list | Map/List render, deterministic location/marker state; 2 tests | PASS |
| vet-list-render | Android Vet List và screenshot-safe behavior | PASS |
| health-persistence | Chọn pet → thêm health event → reopen từ backend | PASS |
| reminder-notification | Tạo reminder → due notification → mark-read | PASS |
| rescue-conflict-recovery | Optimistic conflict → refresh → retry thành công | PASS |
| adoption-full | Deck → Profile → validation → Request → Chat → My Requests | PASS |
| health-preferences-full | Health Hub → notification/privacy persistence → restore | PASS |

## Bug phát hiện và xử lý

Không có `PRODUCT_DEFECT` được xác nhận. Các lỗi phát hiện đều thuộc test/spec/harness và đã sửa, trừ một điểm SRS chờ BA review:

| ID | Loại | Vấn đề | Trạng thái |
|---|---|---|---|
| SRS-SPEC-001 | SPEC_DEFECT | P1-02 gán cấu trúc password/range cho “Quên mật khẩu link”, còn dòng Password không phải input | OPEN_BA_REVIEW; không ép app chạy theo dòng SRS lỗi |
| E2E-TEST-001 | TEST_DEFECT | `MissingPluginException` của screenshot chặn assertion Vet/Rescue | RESOLVED; screenshot device là optional, assertion vẫn bắt buộc; exact APK screenshot tách riêng |
| E2E-TEST-002 | TEST_DEFECT | Adoption bị nondeterministic do lazy list, async wait và IME callback | RESOLVED; scroll/poll/onChanged explicit, API oracle và cleanup |
| E2E-TEST-003 | TEST_DEFECT | Health Hub finder chạy trước khi section lazy được scroll vào viewport | RESOLVED bằng `dragUntilVisible` |
| E2E-TEST-004 | TEST_DEFECT | Pet xóa mềm và dependent test rows làm teardown lệch 5/1/2/1 | RESOLVED; cleanup khóa synthetic user, timestamp, marker; DB drift=0 |
| E2E-TEST-005 | TEST_DEFECT | Feature-flag oracle chỉ hiểu Day39 nên fail sai ở Day40 `true/true` | RESOLVED; oracle đọc trực tiếp hai compile-time flags; retest 59/59 |
| E2E-GEN-001 | TEST_DEFECT | Generator có duplicate key và planned matrix vô tình đặt exit criteria PASS | RESOLVED; field tách riêng và pre-execution mặc định false/null/NOT_EXECUTED |
| E2E-HARNESS-001 | DATA_OR_ENV | Signature debug/release và timezone command chặn Android preflight | RESOLVED; uninstall có kiểm soát và `cmd alarm set-timezone` |
| E2E-HARNESS-002 | DATA_OR_ENV | PowerShell coi Flutter stderr là terminating error | RESOLVED; giữ native exit code thực |
| E2E-HARNESS-003 | DATA_OR_ENV | PostgreSQL Day 66 chỉ đúng số bảng nhưng drift khỏi Day 34/35: `lost_at` mất timezone, `public_location` không generated và thiếu 4 index keyset | RESOLVED; backup DB, reconcile local fail-closed, khóa `@db.Timestamptz(3)` và thêm preflight schema contract; focused 5/5, PostgreSQL opt-in 10/10, Android cold-start/teardown PASS |

## Quality gates

| Gate | Kết quả | Evidence |
|---|---|---|
| Flutter analyze | PASS, 0 issue | `output-evidence/srs-e2e-android-20260803/quality/flutter-analyze-postfix.raw.txt` |
| Full Flutter test + coverage | PASS, 660 + 1 skip, 84.48% | `output-evidence/srs-e2e-android-20260803/quality/flutter-test-coverage.raw.txt` |
| Fresh Android debug build | PASS | `output-evidence/srs-e2e-android-20260803/quality/flutter-build-debug-production-profile.raw.txt` |
| Backend full regression | PASS, 348 + 10 configured skip, 82.62%, lint/build/Prisma/audit 0 | `output-evidence/srs-e2e-android-20260803/quality/backend-full-coverage-after-schema-fix.raw.txt` |
| PostgreSQL opt-in | PASS, 10/10 (8 Rescue + 2 Day 70 transaction) | `output-evidence/srs-e2e-android-20260803/quality/backend-postgres-opt-in-final.json` |
| Rescue schema preflight + exact APK smoke | PASS: `TIMESTAMPTZ`, generated geography, 5/5 read indexes, health 200, cold-start PASS | `output-evidence/srs-e2e-android-20260803/runtime-schema-contract-retest/day78-runtime.json` |
| Production flags | PASS 56/56 | `output-evidence/srs-e2e-android-20260803/quality/feature-flags-day78-production-postfix.raw.txt` |
| Day39 flags | PASS 56/56 | `output-evidence/srs-e2e-android-20260803/quality/feature-flags-day39-browse-postfix.raw.txt` |
| Day40 flags | PASS 59/59 | `output-evidence/srs-e2e-android-20260803/quality/feature-flags-day40-create-postfix.raw.txt` |
| DB/port/emulator teardown | PASS, drift=0, ports/emulator stopped | `output-evidence/srs-e2e-android-20260803/runtime-schema-contract-retest/day78-teardown.json` |

## Phần chưa claim

- 300 case HYBRID: cần manual UI/TalkBack/permission/hardware review theo từng dòng workbook.
- 110 case AUTOMATE_LATER: cần bổ sung automation hoặc controlled manual execution.
- Camera, GPS, push trên máy thật và chất lượng đọc TalkBack chưa được fresh-run.
- iOS/VoiceOver không thuộc lần Android-first này.
- Một intentional mobile skip vẫn được báo nguyên trạng. Mười PostgreSQL test vẫn xuất hiện là configured skip trong default suite, nhưng đã được bật và chạy riêng 10/10 PASS; không đánh tráo configured/default với executed/opt-in.
- Direct PostgREST RLS không được fresh-run trong Android lane; phần này dựa vào cloud schema proof Day 34 đã duyệt.

## Artifact chính

- `PawMate_SRS_v1.1_E2E_Testcases_Android_First.xlsx`: 8 sheet, 464 requirements, 743 testcases, traceability, execution và defect ledger.
- Workbook đã round-trip read-only bằng Microsoft Excel 16.0: 8/8 sheet, 744 dòng testcase/traceability tính cả header, không phát sinh write.
- `PawMate_SRS_v1.1_E2E_Test_Pack_Android_First.md`: bản chi tiết đầy đủ từng testcase.
- `testcase-catalog.json`, `requirement-inventory.json`, `traceability-matrix.csv`: nguồn machine-readable.
- `android-execution-result.json`: kết luận execution có claim boundary.
