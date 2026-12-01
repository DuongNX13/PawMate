# Day 30 - Health Fix, Verify và Integration Defects

| ID | Severity | Finding | Root cause | Resolution | Verification | Status |
|---|---|---|---|---|---|---|
| G3C-DEF-001 | P0 test-harness | Reminder E2E tạo pet mới nhưng Calendar dùng pet đầu tiên của QA account; API persistence query dùng sai `petId`, assertion fail tại dòng 103 | Integration test chưa điều khiển shared selected-pet khi account có dữ liệu cũ | Test chọn `DropdownButton<String>` và pet mới qua UI trước khi mở create sheet; production source không đổi | First run evidence `...121251-be0c283f` fail; corrected run evidence `...121532-87dfca65` 1/1 pass; full mobile/backend gates pass | CLOSED |

## Sign-off

- Không phát hiện product P0/P1 mới.
- Finding trên là integration harness/state-coverage defect, đã đóng trong scope Day 30.
- Không còn blocker để chuyển Day 31.

