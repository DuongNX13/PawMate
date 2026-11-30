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
- Còn lại trong máy: onboardingDraftPetName/Age/Breed (ghi trước khi đăng nhập, không thuộc tài khoản) - cần quyết định có xóa khi đăng xuất không.

## Chưa làm / giới hạn
- File ảnh tạm của draft chat chưa xóa chủ động (app chưa có path_provider); OS tự dọn cache.
- iOS: chưa đặt file protection/backup exclusion riêng.
- Chưa push pm-baseline; chưa build RC mới.
