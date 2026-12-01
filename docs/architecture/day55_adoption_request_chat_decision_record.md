# Day 55 — Adoption Request và Shelter Chat Decision Record

- Ngày hiệu lực: 2026-07-28
- Phạm vi: P2-11 Adoption Request Form và P2-12 Shelter Chat
- Trạng thái: `APPROVED_FOR_DAY55_IMPLEMENTATION`
- Nền vào: `D54 PASS`, `G6A PASS`

## Quyết định

1. Giữ nguyên toàn bộ backend, Prisma, migration và contract đã khóa tại G6A.
   Mobile dùng đúng các endpoint:
   - `POST /adoption/listings/:listingId/requests`;
   - `GET /adoption/chat/:threadId`;
   - `POST /adoption/chat/:threadId/messages`;
   - `PUT /adoption/chat/:threadId/read`;
   - media dùng endpoint chung `/media/uploads` với purpose
     `adoption_chat`.
2. Route runtime được khóa thành:
   - `/adoption/:listingId/request`;
   - `/adoption/chat/:threadId`.
   Cả hai là focused flow, không hiển thị bottom navigation.
3. Request form chỉ gửi bốn field bắt buộc đúng API contract:
   `livingCondition`, `petExperience`, `carePlan`,
   `commitmentAccepted=true`; `note` là tùy chọn. Mọi string được trim và giới
   hạn theo backend trước khi submit.
4. Draft request và chat được lưu cục bộ theo `userId + listingId/threadId`.
   Không dùng access token làm key, không chia sẻ draft giữa tài khoản và xóa
   request draft sau response tạo request thành công.
5. Idempotency key được tạo một lần cho mỗi payload gửi và được giữ nguyên khi
   retry cùng payload. Khi user sửa payload sau lỗi, key cũ bị hủy và lần gửi
   tiếp theo dùng key mới.
6. Duplicate active request (`ADOPTION_006`) là state riêng, không giả thành
   thành công và không tự tạo `threadId` không có trong response.
7. Sau submit thành công, mobile dùng `threadId` thật từ response để mở P2-12.
   Chat direct entry vẫn hoạt động với header trung tính nếu local context
   không có pet/shelter; không dựng giả tên shelter, trạng thái online hoặc lịch
   hẹn.
8. Chat read là server-authoritative. Page message được merge theo
   `messageId`, sắp cũ → mới; pagination cũ hơn được prepend. `PUT /read` chỉ
   chạy qua endpoint riêng và failure không được làm mất message/draft.
9. Composer giữ text và media khi send/upload lỗi, khóa double submit, cho retry
   đúng idempotency key, giới hạn body `1..1000` và tối đa 5 media. Draft text
   được xóa chỉ sau response send thành công.
10. Không claim realtime/push presence. Day 55 hỗ trợ load, manual refresh,
    pagination, send/retry và unread/read state theo API hiện có.

## UI contract

- Dùng Chocomint và Be Vietnam Pro đã khóa; không đổi palette/font.
- Form dùng `Form` và validation tập trung; field/error có semantics rõ.
- Layout dùng constraint thay vì width cố định; hỗ trợ width
  `360/390/412/430` và text scale `1.0/1.3/2.0`.
- Touch target tối thiểu 48dp. Fixed CTA/composer chừa SafeArea và IME; text,
  bubble, description và error phải wrap, không overflow.
- Request: summary đúng listing, validation/consent, submitting, duplicate,
  failure giữ draft và submitted state.
- Chat: loading/error/empty/ready/closed, pagination, unread, upload,
  send/retry và offline draft.

## Quality oracle

| Risk | Bằng chứng bắt buộc |
| --- | --- |
| Gửi duplicate hoặc double tap | provider/API test và CTA pending guard |
| Mất draft khi offline/failure | store/provider/widget regression |
| Sai thread hoặc participant leak | route/API parser test; backend contract hash giữ nguyên |
| Retry tạo message trùng | cùng idempotency key/cùng payload |
| Message sai thứ tự | parser/provider pagination test |
| Composer bị bàn phím che | widget/golden tại 390 và responsive test |
| Text/media lỗi làm mất nội dung | provider + widget ST-21 |

## Reopen G6A

Chỉ reopen nếu mobile buộc phải đổi API/route-data/Prisma/migration, cần field
bắt buộc không có trong response hoặc participant boundary hiện tại không thể
thực thi. Thiếu tên pet/shelter ở direct chat chỉ làm header dùng copy trung
tính, không phải lý do dựng dữ liệu giả hay đổi contract trong Day 55.

