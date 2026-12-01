# Day 61 Privacy Defaults / Profile Controls defect ledger

| Severity | Open | Closed |
|---|---:|---:|
| P0 | 0 | 0 |
| P1 | 0 | 0 |
| P2 | 0 | 3 |

Closed during implementation:

- `D61-UI-001`: Adoption Chat overflow ở text scale 2.0 khi IME mở; chuyển
  context/privacy/notices vào vùng cuộn và giữ composer trong safe area.
- `D61-REG-002`: ba test Rescue publish lịch sử thiếu bước duyệt media bắt buộc;
  cập nhật fixture theo contract mới, giữ nguyên gate fail-closed.
- `D61-VIS-003`: sáu golden liên quan đổi có chủ đích vì privacy note/review;
  cập nhật đúng tập bị ảnh hưởng và rerun ổn định.

False negative đã phân loại:

- Lần chạy test bổ sung đầu tiên chạm mục security khi snackbar quiet-hours còn
  phủ lớp tương tác. Test được đồng bộ theo vòng đời snackbar và PASS; không có
  sửa logic sản phẩm cho trường hợp này.

Không còn defect mở chặn Day 61.
