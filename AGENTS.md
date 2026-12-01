# PawMate Project Rules

## Day Scope Identity

Trigger: áp dụng khi thực hiện hoặc báo cáo roadmap PawMate theo Day/Phase.

- Scope của một Day đã được duyệt là bất biến. Không dùng lại cùng số Day cho một feature, phase hoặc mục tiêu khác.
- Nếu scope thực tế phải thay đổi, thêm một mục `<Day>-deviation` vào `docs/management/pawmate_execution_ledger_v1_1_2026-07-13.md` trước khi sửa code hoặc tài liệu triển khai.
- Mỗi deviation phải ghi planned scope, actual scope, lý do, dependency, evidence, blocker và Day xử lý phần còn thiếu.
- Trước khi chuyển Day, báo trạng thái `PASS`, `PARTIAL` hoặc `BLOCKED`, kèm test/evidence path và kết luận Definition of Done.
- Chỉ chuyển Day khi gate bắt buộc đã `PASS`; nếu chưa đạt, tiếp tục cùng Day hoặc kích hoạt contingency đã được ghi trong ledger.

Verification: execution ledger có đúng một row `IN PROGRESS`, không có số Day trùng scope và mọi row `PASS` có evidence.

Stop condition: rule không áp dụng cho task ngoài roadmap PawMate hoặc trao đổi phân tích chưa bắt đầu execution.

Source note: bổ sung sau sự cố Day 5 bị dùng đồng thời cho Auth/Onboarding và Phase 2 contract artifact.
