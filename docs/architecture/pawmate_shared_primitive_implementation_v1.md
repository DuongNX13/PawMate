# PawMate Shared Primitive Implementation v1

## Mục đích

Tài liệu này ánh xạ contract thiết kế Day 9 sang implementation Flutter Day 10. Đây là API dùng chung cho feature mới; màn hình không tự dựng lại button, input, app shell hoặc state view nếu primitive dưới đây đáp ứng được nhu cầu.

## Import chuẩn

```dart
import 'package:pawmate_mobile/core/widgets/pawmate_ui.dart';
```

## Primitive đã triển khai

| Nhóm | API Flutter | File | Contract chính |
|---|---|---|---|
| App shell | `PawMatePageScaffold` | `mobile/lib/core/widgets/pawmate_page_scaffold.dart` | Tách top bar, body, bottom nav và fixed CTA; body không bị CTA che. |
| Top bar | `PawMateTopBar` | `mobile/lib/core/widgets/pawmate_top_bar.dart` | Back/action có vùng chạm tối thiểu 48 px; hỗ trợ brand title và screen title. |
| Bottom nav | `PawMateBottomNav` | `mobile/lib/core/widgets/pawmate_bottom_nav.dart` | Giữ đúng `Home / Vet / Health / Rescue / Profile`, route canonical, active theo prefix, chiều cao 88 px. |
| Fixed CTA | `PawMateFixedCtaBar`, `PawMateAction` | `mobile/lib/core/widgets/pawmate_fixed_cta_bar.dart` | Một primary và tối đa một secondary action; xử lý safe area, keyboard và text scale. |
| Button | `PawMateButton` | `mobile/lib/core/widgets/pawmate_button.dart` | `primary / secondary / ghost / danger`; loading, disabled và semantics; cao 48 px. |
| Input | `PawMateTextField` | `mobile/lib/core/widgets/pawmate_text_field.dart` | Label luôn hiển thị; required, helper, error; vùng điều khiển tối thiểu 48 px. |
| Card | `PawMateCard` | `mobile/lib/core/widgets/pawmate_card.dart` | `object / task / raised`; dùng token surface, border, radius và shadow. |
| Chip | `PawMateChip` | `mobile/lib/core/widgets/pawmate_chip.dart` | `filter / choice / status`; selected/disabled có cue ngoài màu sắc. |
| Status | `PawMateStatus` | `mobile/lib/core/widgets/pawmate_status.dart` | Neutral/attention/success/error và Rescue `Chưa thấy / Đã thấy`; luôn có text và icon. |
| Upload | `PawMateUploadTile` | `mobile/lib/core/widgets/pawmate_upload_tile.dart` | `empty / uploading / uploaded / error / disabled`; hỗ trợ retry/remove. |
| State | `PawMateStateView` | `mobile/lib/core/widgets/pawmate_state_view.dart` | `empty / error / offline / success`; title, message, primary và secondary recovery action. |
| Skeleton | `PawMateSkeleton` | `mobile/lib/core/widgets/pawmate_skeleton.dart` | Placeholder có kích thước ổn định; cho phép tắt animation trong golden test. |
| Toast | `PawMateToast` | `mobile/lib/core/widgets/pawmate_toast.dart` | `info / success / warning / error`; message và icon phù hợp trạng thái. |

`PrimaryGradientButton` được giữ như adapter deprecated để tránh làm vỡ caller cũ, nhưng implementation đã chuyển sang `PawMateButton` và không còn tự tạo gradient.

## Guard sản phẩm

- Bottom navigation chỉ có `Home / Vet / Health / Rescue / Profile`.
- Không tạo `P2-00 Home Dashboard`.
- Rescue status dùng đúng `Chưa thấy / Đã thấy`.
- Status không chỉ phân biệt bằng màu; phải có text và icon.
- Touch target của button, input và icon action tối thiểu 44 px; implementation chuẩn dùng 48 px.
- Form/detail task dùng fixed CTA và không đồng thời hiển thị bottom nav nếu flow yêu cầu tập trung.

## Visual harness

Pilot có ba surface: app shell, form dài với fixed CTA và offline state. Mỗi surface có baseline ở `360x844`, `390x844`, `412x844`, `430x844`.

```powershell
& "D:\mp\tools\flutter\bin\flutter.bat" test --no-pub `
  test\visual\day10_foundation_golden_test.dart -r compact
```

Test có negative guard: chèn vùng lệch cố ý vào app shell phải làm comparator vượt ngưỡng và ném `TestFailure`. Asset nav được pre-cache có timeout trước khi chụp để baseline không thể âm thầm thiếu icon.

## Quy tắc dùng cho feature mới

1. Import barrel `pawmate_ui.dart`.
2. Chọn primitive và variant trước khi tạo widget riêng.
3. Chỉ tạo component feature-level khi nó kết hợp domain data/interaction mà primitive không sở hữu.
4. Thêm widget/semantics test cho trạng thái mới.
5. Nếu thay đổi geometry/token dùng chung, cập nhật golden pilot và ghi rõ lý do diff; không chạy `--update-goldens` như cách che regression.

