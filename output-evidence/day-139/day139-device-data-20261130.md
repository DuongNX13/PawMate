# Day 139 - Dữ liệu trên thiết bị, draft và backup (30/11/2026)

## Chính sách (chủ dự án duyệt trong chat 30/11/2026)
- Draft đơn nhận nuôi, draft chat, ngữ cảnh chat và tin đã lưu thuộc về người đang đăng nhập; xóa khi đăng xuất, hết phiên hoặc đổi tài khoản.
- Tắt backup Android và chặn device transfer; khôi phục máy phải đăng nhập lại.
- Không mã hóa draft: chỉ sống trong phiên đăng nhập.

## Lỗi tìm thấy (test đỏ trước khi sửa: 3/3 fail)
- Đăng xuất không xóa draft nhận nuôi/chat (lưu chữ thường trong SharedPreferences).
- Tin nhận nuôi đã lưu dùng chung mọi tài khoản.
- Manifest không khai báo backup nên Android mặc định sao lưu.

## Sửa (pm-baseline, branch baseline/v033-v034-day122, commit local)
- lib/core/storage/local_user_data_purger.dart (mới): xóa key `pawmate.adoption.*`, tăng epoch.
- auth_session_coordinator.dart: gọi purge khi phiên kết thúc (signedOut).
- adoption_request_chat_draft_store.dart: ghi đang xếp hàng bị bỏ nếu epoch đổi.
- adoption_saved_listings_provider.dart: nạp lại khi phiên đổi.
- AndroidManifest.xml: allowBackup=false, fullBackupContent=false, dataExtractionRules; res/xml/data_extraction_rules.xml.

## Kết quả
- day139_device_data_test.dart 4/4 pass; test race có negative control (bỏ guard thì fail).
- Toàn bộ mobile: 1654 pass, 1 skip. flutter analyze sạch.
- APK debug: aapt2 xác nhận allowBackup=false, fullBackupContent=false, dataExtractionRules gắn.

## Kiểm trên emulator (30/11/2026 18:30, debug build, API production yteu)
- Gỡ rc3, cài debug: dumpsys flags = [DEBUGGABLE HAS_CODE ALLOW_CLEAR_USER_DATA], không còn ALLOW_BACKUP.
- Chủ dự án đăng nhập tài khoản A. Màn Nhận nuôi không có lối vào trong bản này, nên cài 2 key thử (chat draft, savedListingIds) vào SharedPreferences bằng run-as.
- Đăng xuất qua UI: 2 key thử biến mất, authSessionSignedOut=true, hasActiveSession=false, về màn đăng nhập.
- Còn lại trong máy lúc đó: onboardingDraftPetName/Age/Breed.

## Bổ sung 01/12/2026 (chủ dự án duyệt: xóa draft onboarding khi đăng xuất)
- Purger thêm tiền tố `onboardingDraft` (tên, giống, tuổi, đường dẫn ảnh).
- Lần đầu thêm, test onboarding cũ fail: khởi động không có phiên cũng bị coi là kết thúc phiên nên draft trước đăng nhập bị xóa. Sửa: chỉ xóa khi một phiên đã lưu kết thúc (logout, clearSession, phiên hết hạn/401/lưu token lỗi); khởi động không có phiên thì giữ.
- Test: day139_device_data_test.dart 6/6; toàn bộ mobile 1656 pass, analyze sạch.
- Emulator: cài debug mới, khởi động khi chưa đăng nhập, 3 key onboardingDraft vẫn còn.

## Chưa làm / giới hạn
- Chưa push pm-baseline; chưa build RC mới.

## iOS (01/12/2026)
- Keychain: FlutterSecureStorage dùng KeychainAccessibility.first_unlock_this_device, phiên đăng nhập không theo backup sang máy khác.
- UserDefaults (SharedPreferences) trên iOS luôn nằm trong backup. Nếu khôi phục mang về dữ liệu có cờ hasActiveSession=true mà không có phiên trong Keychain, app xóa dữ liệu nhận nuôi và onboarding ngay lần đọc phiên đầu tiên.
- Test: day139_device_data_test.dart 8/8; toàn bộ mobile 1658 pass, analyze sạch.
- Chưa kiểm trên iPhone/iOS build (máy Windows); cần CI iOS sau khi push.
- Người dùng iOS cũ: item Keychain ghi với thuộc tính cũ có thể không đọc được sau cập nhật, nên có thể phải đăng nhập lại một lần (fail closed).
- Không bật NSFileProtectionComplete: cần capability và provisioning mới, ngoài phạm vi.

## Ảnh tạm của draft (01/12/2026)
- Purger xóa file ảnh mà draft chat (media[].path) và onboardingDraftPhotoPath trỏ tới, chỉ khi file nằm trong thư mục cache hoặc tmp của app (chặn cả đường dẫn `..`).
- Thêm path, path_provider làm dependency trực tiếp (trước đã có gián tiếp, cùng phiên bản).
- Test: day139_temp_media_purge_test.dart 2/2; toàn bộ mobile 1660 pass, analyze sạch.
- Emulator: giả lập dữ liệu khôi phục không có phiên, 1 ảnh trong cache, 1 file ngoài cache. Mở app: ảnh trong cache bị xóa, file ngoài cache còn, key draft bị xóa, hasActiveSession=false.

## CI iOS
- run 46597103665 (2f5a9db): success.
- run 46604413326 (422efd2): success.
