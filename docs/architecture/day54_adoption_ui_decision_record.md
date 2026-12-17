# Day 54 — Adoption UI Decision Record

- Ngày hiệu lực: 2026-07-28
- Phạm vi: P2-09 Adoption Swipe Deck và P2-10 Adoption Profile
- Trạng thái: `APPROVED_FOR_DAY54_IMPLEMENTATION`
- Nền vào: `D53/G6A PASS`

## Quyết định

1. Mobile dùng route đã khóa ở G6A: `/adoption` và
   `/adoption/:listingId`. API detail vẫn là
   `/adoption/listings/:listingId`; không trộn route UI với endpoint backend.
2. P2-09 tiếp tục nằm trong Home branch với Home active để giữ app shell năm
   tab và khớp SRS/visual đã duyệt. P2-10 là focused detail, không hiển thị
   bottom nav. Đây là clarification append-only; không sửa file route/data đã
   được G6A đóng băng.
3. Swipe trái hoặc nút bỏ qua chỉ ẩn card và mở cửa sổ Hoàn tác. `skip` chỉ
   được POST sau khi cửa sổ này hết hạn. Hoàn tác trước lúc POST khôi phục card;
   không giả vờ đảo ngược một quyết định đã ghi trên server.
4. Swipe phải hoặc nút heart POST `like` với idempotency key ổn định. Chỉ sau
   response thành công mới bỏ card và mở P2-10. Nút info mở P2-10 mà không ghi
   decision.
5. CTA request trên P2-10 chỉ enabled khi backend trả
   `viewerPermissions.canRequest=true` và listing còn `available`. Day 54 chỉ
   bàn giao route entry trung thực cho Day 55; không tạo request, form hoặc chat.
6. Backend chưa có favorite/save contract. Nút lưu của P2-10 chỉ lưu cục bộ và
   luôn thông báo rõ `trên thiết bị này`; không claim đồng bộ tài khoản.
7. Share dùng native share sheet qua dependency mobile được allowlist. Clipboard
   fallback không được báo cáo là native share.
8. Không dựng giả tên hoặc trạng thái online/offline của shelter. UI chỉ hiển
   thị status, health badge, verification badge và permission có trong DTO.
9. Copy hướng dẫn runtime là `Vuốt phải để xem hồ sơ`, vì request form thuộc
   Day 55.

## User flow

```text
Home teaser -> /adoption
  -> filter/location chủ động
  -> swipe left -> undo window -> POST skip khi hết hạn
  -> swipe right/heart -> POST like -> /adoption/:listingId
  -> info -> /adoption/:listingId (không ghi decision)
Profile
  -> back -> giữ deck/filter
  -> save local / native share
  -> request entry -> /adoption/:listingId/request (handoff Day 55)
```

## State contract

| Surface         | States bắt buộc                                                                                                  |
| --------------- | ---------------------------------------------------------------------------------------------------------------- |
| P2-09           | loading, ready, refreshing, empty-filter, exhausted, offline/error, pending decision, undo available, pagination |
| Filter/location | curated/no-location, permission denied, location unavailable, distance filter, species filter                    |
| P2-10           | loading, ready, missing media fallback, unavailable status, owner/restricted, error/not-found, saved local       |
| Responsive/a11y | 360/390/412/430; text scale 1.0/1.3/2.0; reduced motion; semantic alternatives cho mọi gesture                   |

## Visual và component contract

- Target:
  - `output-evidence/srs-update-20260722/figma-v031/P2-09_Adoption_Swipe_Deck.png`
  - `output-evidence/srs-update-20260722/figma-v031/P2-10_Adoption_Profile.png`
- Dùng Chocomint, Be Vietnam Pro và primitive sẵn có:
  `PawMatePageScaffold`, `PawMateStateView`, `PawMateChip`,
  `PawMateButton`, `PawMateFixedCtaBar`.
- Touch target tối thiểu 48dp. CTA fixed phải chừa padding cuối scroll; ở text
  scale lớn component tự tăng chiều cao, không truncate hành động chính.
- Custom swipe phải có ba action tương đương cho accessibility:
  `Bỏ qua`, `Xem hồ sơ`, `Quan tâm`.

## Contract drift được giữ minh bạch

- Frozen route/data ghi `bottomNavVisible=false` cho P2-09, trong khi SRS,
  approved visual và runtime Home branch dùng Home active. Day 54 không thay
  file frozen; quyết định ở trên giữ IA năm tab và ghi rõ variance.
- Figma MCP live timeout tại entry. Hai export đã QA/hash trong repo là visual
  proof source; không claim đã đọc live node v0.32 trong run này.
- Các field shelter online/name không tồn tại trong DTO nên visual overlay cũ
  được bỏ, không thay bằng dữ liệu giả.

## Reopen trigger

Reopen G6A nếu implementation buộc phải đổi API/route/data/Prisma/migration
hash, cần endpoint favorite/undo mới, hoặc phát hiện auth/permission contract
không thể thực thi bằng DTO hiện tại.

## Post-implementation closure

- Trong cửa sổ Hoàn tác, deck khóa refresh, filter, location, like và skip kế
  tiếp. Chỉ scheduler hết hạn mới được gọi `POST skip`; mọi interleaving trước
  hạn đều giữ `0` server write và Hoàn tác vẫn khôi phục đúng card.
- Listing request, decision và pagination được serialize ở provider. Khi trang
  kế tiếp đang tải mà deck tạm rỗng, UI hiển thị loading-more thay vì thông báo
  sai rằng người dùng đã xem hết.
- Missing/loading/error media dùng placeholder trung tính với semantics
  `Chưa có ảnh của <petName>`; ảnh tham chiếu Mochi không được dùng để giả ảnh
  của một listing khác.
- Save local được serialize và CTA khóa trong lúc ghi; rollback luôn dựa trên
  state đã persist gần nhất. Native share có anchor khác zero cho iPad, khóa
  double tap và không phát tán deep link `pawmate://` chưa được đăng ký.
- Kết quả cuối: không đổi backend/schema/frozen contract; G6A không cần reopen.
