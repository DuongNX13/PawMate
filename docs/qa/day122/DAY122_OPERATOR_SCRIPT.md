# Day 122 — kịch bản operator TalkBack (20/11/2026)

> **Cập nhật 23/11/2026 — tài liệu này đã lỗi thời ở phần cách thao tác.** Chuột trên cửa sổ emulator không kích hoạt được double-tap của TalkBack (đã thử, không chạy). Kết quả đạt thực tế dùng operator lane do Claude bơm cử chỉ qua nguồn chạm console; xem [DAY122_OPERATOR_LANE_20261123.md](DAY122_OPERATOR_LANE_20261123.md). Danh sách stage và màn đích bên dưới vẫn đúng. Bảng chuột chỉ còn dùng nếu cửa sổ emulator nhận chạm đúp.

> Hotkey operator (gửi qua `operator-cmd.txt`, `operator-ctl.mjs send`): `d` chạm đúp, `s` vuốt phải, `a` vuốt trái, `b` cử chỉ Back của TalkBack, `u`/`v` cuộn hai ngón xuống/lên, `p:x,y` chạm khám phá, `t:chữ` gõ chữ, `k:KEYCODE_X` phím. `operator-ctl.mjs focus` đọc focus; `act "nhãn"` vuốt tới nhãn rồi chạm đúp.
> Lưu ý: `focus` có thể trả sự kiện cũ nên phải vuốt rồi đọc lại trước khi `d`; sau khi stage đạt chờ 8 đến 10 s mới thao tác; gửi `b` ngay sau khi gõ chữ có thể lỗi một lần, chỉ gửi lại một lần; stage có điều kiện đã thỏa từ trạng thái trước sẽ kết thúc ngay với 0 bằng chứng.

Bạn dùng **chuột trên cửa sổ emulator**; máy chấm từng stage. Một stage chỉ đạt khi có đủ: app xác nhận đúng màn đích, Flutter nhận tap từ TalkBack, kernel thấy chạm (2 lần/mỗi lần kích hoạt) và có sự kiện focus của TalkBack.

## Thao tác chuột với TalkBack bật

| Muốn làm | Cách làm |
|---|---|
| Nghe và focus một control | Click 1 lần vào control |
| Kích hoạt control đang focus | Click 2 lần nhanh (double-click) ở BẤT KỲ chỗ nào trên màn |
| Chuyển focus sang control kế | Kéo chuột nhanh từ trái sang phải (vuốt phải) |
| Cuộn danh sách | Lăn con lăn chuột; nếu không cuộn, kéo bằng 2 ngón: giữ Ctrl rồi kéo |
| Back | Phím Esc |
| Gõ chữ | Bàn phím máy tính, sau khi đã chạm đúp vào ô nhập |

Mỗi stage có hạn 5 phút. Làm nhầm thì cứ làm tiếp tới đúng màn đích; máy chỉ chấm khi màn đúng. Nếu bạn dùng phím tắt thay vì chạm, stage sẽ FAIL vì thiếu bằng chứng chạm.

Lệnh chạy: xem cuối tệp.

## TB-NOTIFICATIONS

```text
[TB-NOTIFICATIONS] Stage 1/6: notifications-error  →  màn đích: NotificationCenterScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-NOTIFICATIONS] Stage 2/6: retry-empty  →  màn đích: NotificationCenterScreen
  1. Chạm 1 lần vào "Thử lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-NOTIFICATIONS] Stage 3/6: notification-settings  →  màn đích: NotificationPreferencesScreen
  1. Chạm 1 lần vào nút cài đặt thông báo ở đầu màn (kéo lên nếu chưa thấy) để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-NOTIFICATIONS] Stage 4/6: settings-back  →  màn đích: NotificationCenterScreen
  1. Chạm 1 lần vào "Quay lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-NOTIFICATIONS] Stage 5/6: notifications-list  →  màn đích: NotificationCenterScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-NOTIFICATIONS] Stage 6/6: notification-opens-calendar  →  màn đích: ReminderCalendarScreen
  1. Chạm 1 lần vào thẻ thông báo "QA health" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
```

## TB-HEALTH

```text
[TB-HEALTH] Stage 1/6: health-timeline  →  màn đích: HealthTimelineScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-HEALTH] Stage 2/6: reminder-calendar  →  màn đích: ReminderCalendarScreen
  1. Chạm 1 lần vào thẻ nhắc lịch lớn đầu màn Sức khỏe để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-HEALTH] Stage 3/6: reminder-editor-empty  →  màn đích: reminder-create-sheet-viewport
  1. Chạm 1 lần vào "Thêm lịch" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
  2. Chạm vào ô Tiêu đề, chạm đúp để mở; đảm bảo ô đang TRỐNG (xóa nếu có chữ).
  3. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).

[TB-HEALTH] Stage 4/6: reminder-api-validation  →  màn đích: reminder-create-sheet-viewport
  1. Chạm 1 lần vào nút Lưu của form nhắc lịch để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-HEALTH] Stage 5/6: reminder-saved  →  màn đích: ReminderCalendarScreen
  1. Chạm vào ô Tiêu đề, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: QA Reminder Mochi
  2. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  3. Chạm 1 lần vào nút Lưu của form nhắc lịch để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-HEALTH] Stage 6/6: reminder-cancel-no-write  →  màn đích: ReminderCalendarScreen
  1. Chạm 1 lần vào "Thêm lịch" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
  2. Đóng hộp thoại/sheet đang mở: nhấn Esc (Back).
```

## TB-VET

```text
[TB-VET] Stage 1/7: vet-location-denied  →  màn đích: VetMapScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-VET] Stage 2/7: vet-manual-list-fallback  →  màn đích: VetListScreen
  1. Chạm 1 lần vào "Xem dạng danh sách" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-VET] Stage 3/7: vet-detail  →  màn đích: VetDetailScreen
  1. Chạm 1 lần vào thẻ phòng khám QA trong danh sách để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-VET] Stage 4/7: vet-review-sheet-empty  →  màn đích: review-list-scroll
  1. Chạm 1 lần vào "Xem danh sách đánh giá" (kéo xuống nếu chưa thấy) để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-VET] Stage 5/7: vet-review-closed  →  màn đích: VetDetailScreen
  1. Đóng hộp thoại/sheet đang mở: nhấn Esc (Back).

[TB-VET] Stage 6/7: vet-back-to-list  →  màn đích: VetListScreen
  1. Chạm 1 lần vào "Quay lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-VET] Stage 7/7: vet-location-fixture-granted  →  màn đích: VetMapScreen
  1. Chạm 1 lần vào "Xem trên bản đồ" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
  2. Chạm 1 lần vào "Lấy lại vị trí hiện tại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
```

## TB-RESCUE

```text
[TB-RESCUE] Stage 1/7: home-collapsed  →  màn đích: RescueHomeScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-RESCUE] Stage 2/7: home-expanded  →  màn đích: RescueHomeScreen
  1. Chạm 1 lần vào nút "Mở rộng / Thu gọn 5 ca gần nhất" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-RESCUE] Stage 3/7: home-recollapsed  →  màn đích: RescueHomeScreen
  1. Chạm 1 lần vào nút "Mở rộng / Thu gọn 5 ca gần nhất" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-RESCUE] Stage 4/7: case-selected  →  màn đích: RescueHomeScreen
  1. Chạm 1 lần vào điểm ca cứu hộ "Bông" trên bản đồ (vuốt phải để tới điểm này) để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-RESCUE] Stage 5/7: case-detail  →  màn đích: RescueCaseDetailScreen
  1. Chạm 1 lần vào khung chi tiết ca đang chọn để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-RESCUE] Stage 6/7: back-retains-selection  →  màn đích: RescueHomeScreen
  1. Chạm 1 lần vào "Quay lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-RESCUE] Stage 7/7: selection-cleared  →  màn đích: RescueHomeScreen
  1. Chạm 1 lần vào nút đóng khung ca đang chọn để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
```

## TB-ADOPTION-CHAT

```text
[TB-ADOPTION-CHAT] Stage 1/7: adoption-profile  →  màn đích: AdoptionProfileScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-ADOPTION-CHAT] Stage 2/7: my-adoption-requests  →  màn đích: MyAdoptionRequestsScreen
  1. Chạm 1 lần vào "Quay lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
  2. Chạm 1 lần vào nút bộ lọc ở màn Nhận nuôi để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
  3. Chạm 1 lần vào mục "Yêu cầu của tôi" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-ADOPTION-CHAT] Stage 3/7: shelter-chat  →  màn đích: ShelterChatScreen
  1. Chạm 1 lần vào nút chat của yêu cầu QA để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-ADOPTION-CHAT] Stage 4/7: chat-quick-reply-draft  →  màn đích: ShelterChatScreen
  1. Chạm 1 lần vào gợi ý trả lời nhanh đầu tiên để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-ADOPTION-CHAT] Stage 5/7: chat-quick-reply-sent  →  màn đích: ShelterChatScreen
  1. Chạm 1 lần vào nút Gửi tin nhắn để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-ADOPTION-CHAT] Stage 6/7: chat-composed-message-sent  →  màn đích: ShelterChatScreen
  1. Chạm vào ô Viết tin nhắn, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: QA Mochi
  2. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  3. Chạm 1 lần vào nút Gửi tin nhắn để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-ADOPTION-CHAT] Stage 7/7: chat-back-to-adoption  →  màn đích: AdoptionSwipeDeckScreen
  1. Chạm 1 lần vào "Quay lại" để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
```

## TB-AUTH

```text
[TB-AUTH] Stage 1/5: onboarding-empty  →  màn đích: OnboardingScreen
  (Không cần thao tác. Chỉ đợi màn hiện ra, TalkBack có thể đang đọc.)

[TB-AUTH] Stage 2/5: onboarding-validation  →  màn đích: OnboardingScreen
  1. Chạm 1 lần vào nút "Tiếp tục" của Onboarding để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-AUTH] Stage 3/5: register-empty-disabled  →  màn đích: RegisterScreen
  1. Chạm vào ô Tên thú cưng, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: Mochi
  2. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  3. Chạm vào ô Giống, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: Golden
  4. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  5. Chạm vào ô Tuổi, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: 2
  6. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  7. Chạm 1 lần vào nút "Tiếp tục" của Onboarding để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.

[TB-AUTH] Stage 4/5: register-valid-enabled  →  màn đích: RegisterScreen
  1. Chạm vào ô Email, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: fixture@example.test
  2. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  3. Chạm vào ô Số điện thoại, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: 0900000000
  4. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  5. Chạm vào ô Mật khẩu, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: FixtureQa1!
  6. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).
  7. Chạm vào ô Nhập lại mật khẩu, chạm đúp để mở, rồi gõ bằng bàn phím máy tính đúng: FixtureQa1!
  8. Nếu bàn phím ảo đang hiện: nhấn Esc để ẩn (không nhấn nếu không có bàn phím).

[TB-AUTH] Stage 5/5: register-error-retains-form  →  màn đích: RegisterScreen
  1. Chạm 1 lần vào nút gửi đăng ký để TalkBack đọc và focus; rồi CHẠM ĐÚP (2 click nhanh) để kích hoạt.
```

## Lệnh chạy

```powershell
powershell -NoProfile -File "D:\My Playground\PawMate\scripts\qa\day122-closure\Invoke-Day122TalkBackBatch.ps1" -RunId <run-id-moi> -BuildId <build-id> -Operator -Cases TB-VET
```

Mỗi lượt cần run id mới. Build APK QA: `node scripts/qa/day122-closure/build-talkback-batch.mjs <closure-e2-id> D122-TB-RESCUE-001` (khoảng 5 phút). APK đã dùng cho các ca đạt: `closure-e2-20261120-operator` (`8a20af72…`), `-opfix` (`b37dcc86…`), `-opfix3` (`d6eace5b…`). Kiểm tra kết quả: `node scripts/qa/day122-closure/check-operator-lane.mjs`.
