# Day 103 — TB05 viewport và ADB transport, 16/09/2026

**Kết luận: Android addendum vẫn BLOCKED.** Run `closure-20260916-0936-r3` không nghiệm thu đủ 15 case; Day 104/105 chưa bắt đầu. Không sửa production Flutter, backend, router, flags, lockfile hoặc gate Day103 gốc.

## Kết quả xác nhận

| Evidence | Kết quả |
|---|---|
| Frozen QA APK/source | APK SHA-256 `37914FEACD0A5EDF7B705A04D2656849D65BD056A2F228E7A2FC73C3C72D2AB7`; source fingerprint `95FA6E55A6A2D8582BEB0558A40CE296B6433BA65A0AF8740804B666423A7B9A`, không drift so với baseline |
| Direct heading canary | 3/3 machine actions, gRPC status 0 và `TYPE_VIEW_ACCESSIBILITY_FOCUSED` cho “Nhập tọa độ thủ công” tại device uptime 660740; video/action review vẫn cần trước acceptance |
| Full TB05 c1 | 0 actions; ADB offline trong collector preflight, không phải lỗi UI |
| Full TB05 c2 | 4/5 actions; heading/privacy focus đúng, scroll bắt đầu y=1680 trên map, không có `TYPE_VIEW_SCROLLED` và không lộ Vĩ độ |
| Scroll anchor correction | Controlled legacy geometry RED exit 1 (`SCROLL_START_OUTSIDE_CONTENT y=1680`); helper mới GREEN exit 0 (`y=2218 → 1138`) trên bounds privacy `y=2099..2337`. Đây là test tọa độ harness, chưa phải proof scroll Android |
| Anchored scroll canary | Dừng ở action 2 khi `adbd` báo `host-18: connection terminated: write failed`, transport offline rồi reconnect; chưa dispatch scroll mới. Đây là recurrence sau một correction môi trường, nên không retry tiếp |
| Local harness | Node 32/32 PASS; PowerShell parse và scroll red/green PASS theo kỳ vọng |
| Cleanup | First file giữ FAIL do `emu kill` vượt 15s watchdog, dù settings/network/permissions/collector/protected/AVD đều readback đúng. Second observation xác minh PID và serial vắng mặt ba lần; `cleanup-validation.mjs` trả PASS |

## Phân loại và stop condition

- Confirmed harness defect: scroll gesture cũ khởi đầu trên FlutterMap thay vì `SingleChildScrollView` content. Tọa độ mới đã sửa offline; **cần device proof** trước khi claim fix.
- Confirmed environment failure: ADB host↔emulator transport đứt tại 09:53 và 10:02; emulator process còn sống, sau đó reconnect. Không có proof đây là PawMate runtime defect. Nguyên nhân sâu hơn của host transport cần xác minh.
- Host-side diagnostic sau lượt thử: Windows Application Event 1000 ghi `crashpad_handler.exe` lỗi lúc 10:03:01, **sau** `adbd host-18: connection terminated: write failed` lúc 10:02:18. Vì thứ tự này và không có stacktrace liên kết, không quy lỗi ADB cho Crashpad. ADB server PID 28432 khởi chạy lúc 09:31:21 và vẫn tồn tại sau lượt thử; chưa có bằng chứng server chết/restart. Windows System log không có error-level event trong khoảng 09:50–10:04. Đây chỉ là read-only diagnostic, chưa chứng minh root cause host transport.
- Acceptance run này: `0 PASS, 1 BLOCKED (AER-TB-05), 14 NOT_RUN`. TB06 từ run ngày 15/09 vẫn `REVIEW_REQUIRED`, không cộng vào denominator run này.
- One-correction rule đã dùng cho transport và scroll. Dừng device branch; không reset deadline, không chạy case khác, không nâng addendum PASS.
- `continuation-manifest.json` chỉ là progress inventory, không đáp ứng schema acceptance đầy đủ. Acceptance validator **NOT_RUN** vì matrix thiếu; cleanup validator **PASS** theo proof lần hai.

## Artifacts

- First-failure và raw TalkBack tree/events/video: `output-evidence/ui-v033-v034-runtime/day-103/android-emulator/closure-20260916-0936-r3/TB05-*/`.
- First cleanup failure: `.../final-device-cleanup.json` SHA-256 `15D9EB7197A13E18F63571102ED2E6AA22B0BDF7B40BA7681001C3AC20D5930B`.
- Corrected second observation: `.../final-device-cleanup-c2.json` SHA-256 `17A78BC7C7C338A2E041C8B3F5215CE4D20D907D52B159203A5C801E0691E4A0`.
- Day103 original gate, original AVD và protected production files không đổi. Raw log/video ở local, chưa upload hoặc claim PII-free.
