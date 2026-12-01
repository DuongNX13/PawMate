# Day121 — Device lane preparation (không phải nghiệm thu thiết bị)

Hai script `Prepare-AndroidDevice.ps1` và `prepare-ios-device.sh` chỉ đọc preflight, không boot/install hay thay setting/quyền/network. Không thực thi chúng vào thiết bị trong Day121. Android mặc định dry-plan, chỉ thu thập khi truyền `-Collect` và serial cụ thể; mỗi command timeout10s, dừng ngay nonzero. iOS yêu cầu macOS/xcrun và UUID simulator đang boot; chưa chạy trên Windows.

## Handoff Day122/123 (chỉ sau gate Day121 PASS)

1. Xác minh source/APK hash, package, thiết bị/API, timezone, font và safe area; snapshot rollback trước mọi thay đổi setting.
2. Android Day122: denominator113 runtime/golden,7 TalkBack journeys; không sửa production; system Back/dialog/permission thật, IME/insets, fatal/ANR. Không dùng16 widget variants Day121 làm native proof.
3. iOS Day123: macOS toolchain + simulator compile `flutter build ios --simulator --no-codesign`; nguồn khớp Android, swipe-back/action sheet/picker/home indicator/keyboard và VoiceOver thực. Windows/widget iOS target không chứng minh compile/VoiceOver.
4. Eight stress owners: Onboarding, PetEdit, VetMap, Notifications, RescueExpanded, RescueSelected, ShelterChat, MyRequests. Mỗi journey có precondition, action, expected/actual, screenshot/video/tree tương ứng và cleanup. Không tái dùng một ảnh để tính nhiều PASS.
5. Nhật ký lỗi đầu tiên phải giữ; freeze writers, xác minh bytes/hash. Không ghi PASS nếu thiếu hành vi, rollback hoặc native evidence. Không mở Day122 khi Day121 còn blocker.
