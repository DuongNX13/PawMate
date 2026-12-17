# Day 94 — Vet canonical và review surfaces

## Phạm vi

P1-08..P1-11 và DT-07: map/list/detail, location fallback, compact preview, review list/write/report, call/directions và return path.

## Phương pháp

- Khóa baseline sản phẩm trước kiểm thử.
- Vet Map anchor và bottom navigation thuộc lớp A0 verify-only.
- Chạy widget/provider/navigation contracts, backend route/service contracts và responsive goldens hiện hành.
- Chỉ sửa production khi có lỗi tái hiện; nếu không có lỗi, ghi nhận implementation reconciliation.

## Kết quả

Xem `day94-validation.json`. Day 95 chỉ được mở khi verdict là `PASS`, mọi command exit `0`, A0 mismatch `0`, P0/P1 mở `0`.
