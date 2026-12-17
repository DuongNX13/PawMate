# Day 71 — Android Edge và Lifecycle Feature Test

## Kết quả

Day 71 đã **hoàn thành lane TEST nhưng release gate còn FAIL**:

- `32/32` case đã thực thi; `31 PASS / 1 FAIL / 0 NOT_EXECUTED`.
- P0: `14/14 PASS`.
- P1: `17/18 PASS`; còn `D71-P1-001`.
- Không phát hiện crash, ANR, data loss hoặc permission leak.
- Production source không thay đổi trong Day 71.

`D71-P1-001` là thiếu state `ST-20 - Empty My Adoption Requests`. P2-09 hiện
chỉ có empty state của deck/filter: `Chưa có hồ sơ phù hợp` với CTA
`Bỏ bộ lọc`; chưa có state `Chưa có đơn nhận nuôi` với CTA
`Khám phá bé cần nhận nuôi`. Day 71 không sửa production vì đây là lane TEST;
owner sửa và retest là Day 72.

## Build và môi trường

| Hạng mục | Kết quả |
| --- | --- |
| Exact APK | `522315fd92b1fc6916ff1824533418c6f6991d36a6fd446e0aeef4e1fdb37f6e`, 234399599 byte |
| Thiết bị | `emulator-5554`, Android 15/API 35, x86_64, 1080x2400, 420dpi |
| Selector | 32 case: 24 state + 8 cross-cutting; 14 P0 + 18 P1 |
| Fixture | Synthetic test-only; cleanup `0/0/0/0/0`, QA user dùng lại được giữ |
| Feature flags | Production `false/false`; exact test APK staging `true/true` |

## Traceability

| Gate | Kết quả | Artifact |
| --- | --- | --- |
| Focused mobile | 357/357 PASS | `output-evidence/day71/day71-focused-mobile-result.json` |
| Focused backend | 182/182 PASS | `output-evidence/day71/day71-focused-backend-result.json` |
| Full mobile | 652 PASS / 1 intentional skip | `output-evidence/day71/day71-full-gates-result.json` |
| Mobile line coverage | 12909/15286 = 84.45% | `output-evidence/day71/day71-mobile-coverage-summary.json` |
| Full backend | 344 PASS / 10 configured skip | `output-evidence/day71/day71-full-gates-result.json` |
| Analyze/lint/build/audit | PASS, exit 0 | `output-evidence/day71/day71-full-gates-result.json` |
| Source freeze | Backend 106/106, mobile 186/186; zero drift | `output-evidence/day71/day71-source-input-verification.json` |
| Exact device health | 0 fatal/ANR; settings restored | `output-evidence/day71/day71-device-health.json` |
| Execution matrix | 32 executed; 31 PASS / 1 FAIL | `output-evidence/day71/day71-execution-results.json` |
| Defect list | 0 P0 / 1 P1 | `output-evidence/day71/day71-defect-list.json` |
| Fixture/runtime teardown | PASS | `output-evidence/day71/day71-teardown.json` |

Trong 32 case, 17 case có thêm bằng chứng trên exact Android device; 15 case
còn lại dùng deterministic automated full regression. Không gắn nhãn manual
cho case chỉ có automation.

## Cross-cutting device proof

- `TC-X-001`: 320dp + text scale 2.0; CTA và năm tab vẫn thao tác được.
- `TC-X-002`: TalkBack có focus order khác nhau và target tối thiểu 48dp.
- `TC-X-003`: Android Photo Picker scoped; cancel giữ draft; retry media có
  automation companion.
- `TC-X-004`: grant/revoke location và fallback list/manual đều hoạt động.
- `TC-X-005`: session và adoption draft phục hồi sau process restart.
- `TC-X-006`: unread -> read trong database và deep-link đúng tab Rescue;
  preference suppression có backend automation.
- `TC-X-007`: adopter CTA trên APK và boundary
  anonymous/owner/viewer/participant trên backend đều fail closed.
- `TC-X-008`: background/resume và năm tab giữ đúng branch.

## Triage và ngoại lệ

- Focused mobile attempt đầu là lỗi gọi harness, đã được lưu và loại khỏi claim
  sản phẩm; lần thực thi hợp lệ đầu tiên PASS 357/357.
- Teardown có hai safety stop thuộc harness (khởi tạo parameter và Junction
  path alias). Không tiến trình ngoài scope bị dừng; attempt cuối PASS sau khi
  ownership được xác minh bằng frozen PID + executable + command line.
- Ba screenshot X006/X007 chụp qua PowerShell 5 bị chuyển nhị phân thành
  UTF-16LE. Validator đã chặn; ba file hỏng bị loại và không dùng làm bằng
  chứng. Exact UI XML, DB transition và automated companion hợp lệ được giữ.
- Một intentional Flutter skip và mười configured backend skip giữ nguyên
  baseline. Không ngoại lệ nào che `D71-P1-001`.

## Exit

Day 71 DoD TEST đạt vì 32/32 case đã chạy và mọi finding được triage. Release
gate vẫn **FAIL** do một P1 mở. Day 72 được phép mở đúng phạm vi
FIX/INTEGRATION cho `D71-P1-001`; lịch sử FAIL của Day 71 phải được giữ nguyên.
