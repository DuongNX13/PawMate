# Day 45 — P2-06 Case Comment

Ngày: 2026-07-27

Implementation: `e216d79`

Kết luận: **PASS**

## Phạm vi đã hoàn thành

- Route `/rescue/:caseId/comment` mở màn bình luận thật khi
  `rescueCreate=true`; production vẫn fail-closed với `false/false`.
- Danh sách bình luận lấy từ API, sắp xếp ổn định theo thời gian và ID.
- Composer hỗ trợ nội dung tối đa 500 ký tự, ảnh JPEG/PNG/WebP tối đa 10 MiB,
  video MP4 tối đa 50 MiB và tối đa 5 tệp.
- Upload hiển thị tiến độ, lỗi và thao tác thử lại/xóa. Gửi bình luận dùng
  optimistic state và idempotency key ổn định cho lần retry cùng payload.
- Draft được giữ khi mạng, upload, auth hoặc ca đã đóng bị lỗi; draft bị xóa
  khi phiên đăng nhập thay đổi để không rò sang tài khoản khác.
- Ca đã đóng chuyển sang read-only nhưng không làm mất nội dung chưa gửi.

## Riêng tư và an toàn

- Cảnh báo không chia sẻ số nhà, số điện thoại hoặc vị trí chính xác luôn hiện.
- Không có nút vị trí, icon vị trí hay dữ liệu địa chỉ/toạ độ riêng tư.
- Model dùng allowlist; trường lạ hoặc trường riêng tư từ response bị bỏ qua.
- Media upload dùng purpose `rescue_comment`, SHA-256 và idempotency key riêng
  cho bước tạo ticket và hoàn tất.

## Verification

| Gate | Kết quả |
|---|---|
| Day 45 feature/widget + golden | `18 PASS`, fail `0` |
| Changed-module line coverage | `576/720 = 80.00%` — PASS |
| Full mobile | `476 PASS`, `1 intentional skip`, fail `0` |
| Production auth/flag guard | `14 PASS` |
| Day 39 browse profile | `48 PASS` |
| Day 40 create profile | `52 PASS` |
| Flutter analyze | PASS, 0 issue |
| Android staging debug build | PASS; SHA-256 trong verification JSON |
| Responsive/keyboard | PASS tại 390x844 và keyboard inset 300 px |
| P0/P1 | `0 / 0` |
| Protected paths | PASS với exact 50-path owner delta; không rebaseline |

Golden chuẩn:

- `mobile/test/visual/goldens/day45/p2-06-case-comment-390x844.png`
- `mobile/test/visual/goldens/day45/p2-06-case-comment-send-failure-390x844.png`

## Evidence boundary

- Hai flag production vẫn là `rescueBrowse=false,rescueCreate=false`.
- Lệnh regression ban đầu trộn test production, Day 39 và Day 40 trong cùng
  profile nên có ba fail do kỳ vọng flag đối nghịch. Khi tách đúng profile,
  cả ba nhóm đều PASS; đây không phải defect sản phẩm.
- VoiceOver thuộc G4C; lane Windows xác nhận widget semantics và vùng chạm.

## Sign-off

Day 45 đáp ứng DoD: bình luận lưu được, retry không đổi payload/key, draft an
toàn, composer không bị bàn phím che và không lộ vị trí riêng tư. Cho phép mở
Day 46 sau khi commit gate và bằng chứng protected-path.
