# Day 61 — P2-15 Privacy Defaults và P2-16 Profile Controls

Trạng thái: `PASS`  
Ngày: 2026-07-29

## Delivered

- P2-15 tại `/profile/privacy` tải và lưu ba mặc định quyền riêng tư
  authoritative: ẩn số nhà, ẩn số điện thoại và duyệt media trước khi đăng.
- Chính sách fail-closed được dùng thật tại Rescue Create, Rescue Comment và
  Adoption Chat; thay đổi không ghi đè lựa chọn liên hệ mà người dùng đã nhập.
- Địa chỉ mất số nhà theo mặc định, media phải được xác nhận trước publish,
  EXIF được mô tả đúng theo sanitizer backend và phone/media trong chat/comment
  yêu cầu xác nhận rõ ràng.
- P2-16 tại `/profile/controls` dùng session thật, điều khiển notification toàn
  cục, quiet-hours, mở P2-14/P2-15 và ghi rõ các mục ngoài phạm vi v1.
- Xóa tài khoản không gọi hành động phá hủy khi API v1 chưa tồn tại.
- Hai màn Chocomint thích ứng 320 dp với text scale 2.0; hai golden canonical
  390x844 đã được khóa.

## Verification

| Gate | Kết quả |
|---|---|
| Day 61 + Rescue/router focused | 81/81 PASS |
| Golden canonical | 2/2 PASS, rerun ổn định |
| Mobile full regression | 645 pass / 1 intentional skip / 0 fail |
| Flutter analyze | 0 issues |
| Day 61 new-module line coverage | 346/364 = 95.05% |
| Full mobile line coverage | 12,904/15,285 = 84.42% |
| Android debug build | PASS |
| APK | 196,036,002 bytes; SHA-256 `85736A7123DDB219B4170CA1E08C4D80BA74EF1C01A4E85A163C2AD5A707E205` |
| Dependency audit | PASS; dependency files không đổi |
| Evidence manifest | hash kép ổn định và revalidation bắt buộc |

## Defects đóng trong Day 61

- Chat tại text scale 2.0 cộng IME từng overflow; phần ngữ cảnh/quyền riêng tư
  được đưa vào vùng cuộn, composer vẫn cố định và test regression PASS.
- Ba test publish lịch sử chưa thực hiện bước duyệt media mới; fixture được cập
  nhật theo contract, không nới lỏng gate sản phẩm.
- Sáu golden bị drift có chủ đích do privacy copy/confirmation mới; baseline
  liên quan được cập nhật và chạy lại ổn định.
- Allowlist delta chỉ gồm ba fixture publish lịch sử, tập golden bị ảnh hưởng
  tối thiểu và script manifest; không có production code hay denylist mới.

## Known non-blocking

- Một mobile test skip có chủ đích là baseline đã biết, không thuộc Day 61.
- Coverage toàn mobile 84.42% chưa đạt 90%; ba module mới Day 61 đạt 95.05%.
- `flutter pub outdated` còn dependency cũ, nhưng Day 61 không đổi
  `pubspec.yaml` hoặc `pubspec.lock` và không tự ý nâng dependency.
- Hosted iOS vẫn thuộc lane G4C đã tách; Day 61 không claim bằng chứng native
  iOS từ Windows lane.
- Flutter trên đường dẫn có dấu cách làm native hook `objective_c` lỗi ở một
  lần chạy ban đầu; cùng toolchain qua junction `D:\flutter` chạy full suite và
  Android build PASS. Đây là giới hạn launcher Windows, không phải defect app.

Không còn blocker Day 61. Day 62 có thể mở.
