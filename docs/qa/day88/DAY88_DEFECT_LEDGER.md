# Day 88 — Defect ledger

| ID | Severity | Anchor/viewport | Finding | Evidence | Day 88 action | Owner day |
|---|---|---|---|---|---|---|
| D88-VIS-001 | P1 acceptance blocker | Profile `360×844` | Email trong account card ngắt không tự nhiên thành `duong.ngo@example.` / `com`. Vi phạm tiêu chí Day 88 về text wrap và visual hierarchy. | `screenshots/profile-360x844.png`; manifest item `FAIL_UNNATURAL_TEXT_WRAP` | Chỉ ghi nhận; không sửa vì Day 88 cấm production writes. | Day 89 FIX/RETEST |

Không phát hiện P0. Không phát hiện overflow, collision, CTA obstruction, hidden
image focal subject hoặc bottom-navigation drift ở 14 artifact còn lại.

## Execution note không phải product defect

Lần chạy full regression đầu tiên bị hook `objective_c` parse sai đường dẫn có
khoảng trắng `D:\My Playground`. Correction duy nhất dùng junction đã được Day 87
chứng minh (`D:\mp`) và full regression sau đó PASS `768`, skip `1`. Không retry
thêm và không ghi production.

