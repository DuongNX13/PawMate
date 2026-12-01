# Day 107 — Defect ledger

| ID | Severity | Classification | Status | Evidence / note |
|---|---|---|---|---|
| D107-OBS-01 | Observation | Outside Rescue scope | OPEN_REVALIDATION | Day106 production onboarding capture có hero/icon placeholder; không dùng để quyết định R0-RESCUE. |
| D107-TEST-01 | Test-only | Windows native stderr handling | CLOSED | Jest tạo JSON 148/148 PASS và exit 0; wrapper được sửa để quyết định bằng exit code + artifact thay vì stderr. |
| D107-TEST-02 | Test-only | Android active-state capture | CLOSED | Giữ toàn bộ first-failure; cơ chế cuối dùng `takeScreenshot`, payload Base64 có index, yêu cầu đủ chunk và 4 SHA-256 khác nhau. |
| D107-TEST-03 | Test-only | Evidence parsing / data scan | CLOSED | Parser hỗ trợ UTF-16LE BOM; allowlist chỉ nhận fixture công khai và Android HAL false-positive; validator có negative fixtures. |

P0/P1 Rescue tại closure: `0/0`. Không phát hiện product defect Rescue mới.
Các lỗi harness/environment giữ first-failure riêng và đều đã có correction + proof xanh.
