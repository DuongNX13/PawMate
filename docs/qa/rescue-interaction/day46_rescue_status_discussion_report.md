# Day 46 — P2-07 Case Status Update và P2-08 Case Discussion

Ngày: 2026-07-27

Implementation: `e4b8713`

Kết luận: **PASS**

## Phạm vi đã hoàn thành

- Route `/rescue/:caseId/status` và `/rescue/:caseId/discussion` mở UI thật
  khi `rescueCreate=true`; production mặc định vẫn fail-closed với
  `false/false`.
- Chủ bài viết chỉ có thể chuyển một chiều `missing -> found` sau khi xác nhận
  thú cưng đã về an toàn.
- Mutation gửi đủ `expectedStatus`, `expectedVersion`, `confirmedSafe` và giữ
  nguyên idempotency key khi retry cùng thao tác.
- Thành công cập nhật projection đang mở ở Rescue Home, Map, Detail và khóa
  gửi bình luận mới; không có luồng mở lại.
- Discussion hiển thị đúng thứ tự, hỗ trợ reply theo `replyToCommentId`, kế thừa
  media contract Day 45 và giữ cảnh báo riêng tư.
- Ca đã đóng vẫn đọc được thảo luận nhưng không thể tạo reply mới.

## Contract và blocker đã đóng

Backend status contract yêu cầu `expectedVersion`, nhưng detail DTO trước đó
không công khai version. Day 46 bổ sung trường số nguyên dương `version` vào
detail DTO ở mapper, contract JSON và mobile model; list/map summary không bị
thay đổi. Backend targeted contract/read tests `36/36 PASS`.

## UI, responsive và accessibility

- Golden P2-07 và P2-08 tại `390x844` đã được xem trực quan.
- CTA trạng thái cố định, nằm trên safe area, không cắt icon hoặc nhãn.
- Reply có quan hệ cha rõ ràng, composer có banner hủy reply và không tràn khi
  keyboard inset là `300 px`.
- Viewer không thấy hoặc gọi được thao tác owner; backend vẫn là lớp enforce
  cuối cùng.
- Không hiển thị số nhà, điện thoại hoặc tọa độ chính xác.

## Verification

| Gate | Kết quả |
|---|---|
| Day 45 hồi quy + Day 46 feature/widget/golden | `31 PASS`, fail `0` |
| Day 46 status-module line coverage | `222/276 = 80.43%` — PASS |
| Full mobile | `489 PASS`, `1 intentional skip`, fail `0` |
| Backend detail/contract | `36 PASS`, fail `0` |
| Production/Day39/Day40 flag profiles | `49 / 48 / 12 PASS` |
| Flutter analyze | PASS, 0 issue |
| Backend build/lint | PASS |
| Android staging debug build | PASS; SHA-256 trong verification JSON |
| P0/P1 | `0 / 0` |
| Protected paths | PASS với 50 path cũ + đúng 2 mapper/test path; không rebaseline |

Golden chuẩn:

- `mobile/test/visual/goldens/day46/p2-07-case-status-390x844.png`
- `mobile/test/visual/goldens/day46/p2-08-case-discussion-390x844.png`

Golden Day 45 được cập nhật có chủ đích để thêm lối vào discussion trong top
bar, sau đó đã chạy lại và PASS.

## Evidence boundary

- Hai flag production vẫn là
  `PAWMATE_RESCUE_BROWSE_ENABLED=false` và
  `PAWMATE_RESCUE_CREATE_ENABLED=false`.
- Staging build dùng `config/day40-rescue-create-staging.json` với
  `true/true`; đây không phải activation production.
- Rescue backend Day 34–38 vẫn thuộc dirty baseline chưa được tự ý gom vào
  commit Day 46. Các thay đổi additive version đã được xác minh trên live
  worktree bằng contract test, build và lint.
- VoiceOver hosted/device proof tiếp tục thuộc G4C.

## Sign-off

Protected gate ban đầu dừng ở `52` thay vì `50` path. Hai path mới được xác
định chính xác là detail mapper và mapper test cần cho trường `version`; owner
delta chỉ cho phép đúng hai path này. Hai protected path đã tồn tại là API
contract JSON và contract test chỉ được phép đổi hash đúng cho cùng trường
`version`; không cho phép path thứ ba và không rebaseline W0.

Day 46 đáp ứng DoD: owner-only status transition an toàn, projection đồng bộ,
discussion/reply/media hoạt động, closed-case read-only và UI 390px không
overflow. Cho phép mở Day 47 sau khi protected-path evidence được tạo và commit.
