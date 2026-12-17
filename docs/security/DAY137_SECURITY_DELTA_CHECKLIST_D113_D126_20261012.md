# Day 137 — Checklist delta bảo mật khi triển khai Day 113–126

Checklist này là đầu ra D137-T05, không tuyên bố các Day 113–126 đã thực hiện. Entry D113 chỉ hợp lệ sau gate Day137 PASS. D138 còn yêu cầu D126 PASS. Không thay thế nghiệm thu UI, thiết bị thật, iOS hoặc release sign-off.

## Quy tắc chung

Mỗi Day ghi source fingerprint đầu/cuối, route/role/state và feature flag bị tác động. Với mỗi delta, đánh dấu proof Day137 còn hợp lệ hoặc bị invalidated bằng dependency thực tế; không tái dùng PASS theo tên màn hình. Không đưa service-role key vào mobile, không dùng kiểm tra UI thay quyền server, không log access token/link private/GPS chính xác. Giữ fixture tổng hợp, rollback và cleanup độc lập.

| Day | Delta cần rà soát | Kiểm thử bảo mật bắt buộc khi bị tác động |
|---:|---|---|
| 113 | Adoption/request/chat/preferences; sửa lỗi và retest P2A | Owner/outsider/anonymous/hai shelter; participant/revoke; SQL/outbox; private no-store; cleaned object404, generic400/403/429/503 không bị coi là missing |
| 114 | Core contextual states | Không lộ dữ liệu trong error/empty/loading; retry idempotent; role và session là quyền server, không phụ thuộc widget |
| 115 | Auth/offline/map/flag-off và secondary states | Session expired/revoke; không API khi server-disabled; không exact GPS leak; manual-location confirm/cancel không lưu trước Confirm |
| 116 | Contextual state/recovery test | Error recovery không bypass authorization hoặc quota; replay đầy đủ trạng thái cùng fingerprint, không gộp một event thành nhiều case |
| 117 | Fix/retest gate S0 | RED trên lỗi thực/mutation có kiểm soát; GREEN sau fix; rerun các proof bị ảnh hưởng, giữ first failure và skip thật |
| 118 | Responsive màn chính | Không đổi route/flag/quyền theo kích thước; masking/privacy và CTA disabled giữ đúng khi resize/keyboard/text scale |
| 119 | Responsive màn detail | Private media không đi qua public URL/cache; deep link sai owner/not-found; cancel/edit không gây write ngoài ý định |
| 120 | Proportional scaling màn phụ | Touch/label/state không mất; sensitive form không hiện lại secret hoặc nội dung user khác; validation vẫn server-enforced |
| 121 | Tám stress proof và platform adaptation | 2.0 text/keyboard/scroll không che cảnh báo/quyền/CTA; platform permission deny/service-off/manual fallback đúng; safe-area không thay nghiệp vụ |
| 122 | Android responsive/TalkBack/device test | Service/focus/action thật; secure storage/draft/logout; GPS/system permission evidence; emulator không thay hardware proof |
| 123 | Hosted iOS compile/render/VoiceOver test | iOS permission/secure storage/backup; VoiceOver focus/action có bằng chứng; compile không được coi là runtime/privacy PASS |
| 124 | Cross-platform fix/retest X0 | Tách delta theo nền tảng; regression native và contract API; không dùng proof Android chứng nhận iOS hoặc ngược lại |
| 125 | Cross-phase E2E integration | Auth/session/quota/token/private-media/cross-role; DB/Redis/outbox; denial không side-effect, concurrent/idempotency/rollback |
| 126 | E2E fix/retest | Reconcile toàn bộ delta D113–126; đóng mọi product defect và cleanup; bàn giao inventory proof invalidated cho entry D138 |

## Bản ghi tối thiểu mỗi delta

- Day, ID thay đổi, file/route/role/state, source trước/sau, owner.
- Requirement/oracle, proof Day137 bị ảnh hưởng, lý do giữ hoặc invalidate.
- RED/GREEN và regression: command, exit, expected/actual, SQL/effect/readback, hash và timestamp.
- Fixture/process ownership, cleanup được kiểm chứng, unresolved risk và gate nhận revalidation.

Mọi proof invalidated phải chạy lại tại Day chứa delta hoặc D138/D147 trước khi được dùng cho release. Audit dev Moderate đang có disposition đến 26/10/2026 không phải chấp nhận release: dependency/build-input delta hoặc tới hạn phải revalidate sớm hơn. Không tự mở D138 khi chỉ có Day137 PASS.
