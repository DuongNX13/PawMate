# PawMate Day 3 Untracked Screen Review

Ngày: 2026-07-08  
Phạm vi: các màn mobile đang untracked nhưng đã được router/test tham chiếu.

## Kết luận

Hai màn `ProfileScreen` và `RescueHomeScreen` không được coi là UI final. Chúng có giá trị làm proof cho route/state/test, nhưng cần review kỹ trước khi đưa vào baseline hoặc để Codex triển khai tiếp theo SRS v1.0 và Figma v0.27.

## File đang untracked

| File | Trạng thái | Quyết định |
|---|---|---|
| `mobile/lib/features/profile/presentation/profile_screen.dart` | Untracked implementation | `Spike/proof thêm` |
| `mobile/test/features/profile/profile_screen_test.dart` | Untracked test | Giữ làm regression seed, cần cập nhật theo SRS/Figma |
| `mobile/lib/features/rescue/presentation/rescue_home_screen.dart` | Untracked implementation | `Rewrite cho Phase 2 v0.27` |
| `mobile/test/features/rescue/rescue_home_screen_test.dart` | Untracked test | Test hiện outdated, chỉ giữ làm smoke seed |

## Profile screen review

Điểm có thể reuse:
- Đọc session qua `profileSessionProvider`.
- Đọc pet count qua `petBackendListProvider`.
- Logout clear session, invalidate provider và route về `/auth/login`.
- Test có fake session/pet list và verify logout.

Vấn đề trước khi baseline:
- Visual chưa chứng minh khớp `P1-16 Profile`.
- Action list chưa chắc khớp SRS mới nếu Profile Controls/Privacy/Notification tách sang Phase 2.
- File đang untracked, không được coi là source of truth.

Decision:
- Reuse logic/session handling sau review.
- Rewrite presentation theo Figma v0.27.
- Cập nhật test theo item SRS sau khi màn final được code.

## Rescue screen review

Điểm có thể reuse:
- Route `/rescue` đã nối vào bottom nav.
- Có basic safety/privacy copy.
- Có widget tests để kiểm tra overflow và bottom nav labels.

Vấn đề nghiêm trọng:
- Test name ghi `rescue home matches v0.3 foundation content`, không phải v0.27.
- UI dùng copy/trạng thái cũ như `Cứu hộ thú cưng`, `Đang tìm`, `Đăng tin`, `82%`.
- SRS/PO gần đây yêu cầu Rescue list/card/status dùng `Chưa thấy` / `Đã thấy`, flow create/detail/comment/status/map rõ ràng.
- Backend chưa có Rescue schema/API, nên không được biến screen này thành implementation final.

Decision:
- Rewrite Rescue Phase 2 từ SRS v1.0 + Figma v0.27.
- Chỉ giữ route wiring và một phần accessibility smoke test làm seed.
- Không mở rộng screen hiện tại trước khi có Rescue domain contract.

## Next actions

1. Day 3 contract lock: confirm `/pets` có phải Home route mới hay cần route `/home`.
2. Tạo testcase từ `day3_srs_impact_trace.md`.
3. Trước khi coding UI mới, dev phải chọn một trong ba trạng thái cho mỗi untracked file:
   - integrate sau review;
   - rewrite and replace;
   - discard.
