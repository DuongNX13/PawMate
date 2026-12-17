# PawMate Day 50 — Adoption listing/request schema và API

Ngày nghiệm thu: 27-07-2026  
Kết quả: **PASS**

## Phạm vi đã hoàn thành

- Bổ sung persistence thật cho `adoption_listings`, `adoption_decisions`,
  `adoption_requests` và thread tối thiểu `adoption_chat_threads`.
- Dùng `listingId` UUID làm định danh canonical xuyên suốt schema, repository,
  service, route và API contract.
- Triển khai bốn API Day 50:
  - `GET /adoption/listings`
  - `GET /adoption/listings/:listingId`
  - `POST /adoption/listings/:listingId/decisions`
  - `POST /adoption/listings/:listingId/requests`
- Request thành công tạo request, thread tối thiểu và outbox event trong cùng
  transaction. Message/media/read/unread của chat vẫn thuộc Day 51.
- Không dùng in-memory repository trong runtime. Khi repository chưa được wire,
  service fail-closed thay vì trả dữ liệu giả.

## Contract và integrity

- List hỗ trợ filter đã khóa, cursor opaque, mặc định `20`, tối đa `50`.
- Không trả listing của chính shelter hoặc listing người xem đã quyết định.
- Decision/request bắt buộc auth và `Idempotency-Key`; dùng lại key với payload
  khác trả lỗi idempotency.
- Cấm self-request ở service và database.
- Partial unique index ngăn một active request trên cùng
  `(listing_id, adopter_user_id)`.
- Composite foreign key khóa shelter của request theo listing và khóa hai
  participant của thread theo request.
- RLS được bật cho cả bốn bảng, không tạo public policy; truy cập trực tiếp bằng
  anon key trả zero row. Runtime backend dùng trusted service role.

## Migration và Supabase cloud

- Preflight cloud: `DAY50_ADOPTION_PREFLIGHT_PASS`.
- Forward migration: chạy thành công trên project Supabase hiện hành.
- Postflight: `DAY50_ADOPTION_POSTFLIGHT_PASS`.
- Cloud constraint proof: tạo listing/request/thread bằng fixture `.local`,
  kiểm tra RLS, duplicate, self-request và participant mismatch đều PASS.
- Cleanup chạy trong `finally`; postflight cuối lúc 16:58:50 xác nhận
  listing/decision/request/thread đều bằng `0`.
- Ảnh bằng chứng:
  `output-evidence/day50/day50-supabase-final-cleanup-postflight-pass.png`,
  SHA-256
  `6E74F5AE0A08C0A853B5D428C0161EEDAE522498136FEEF5A6A4BD6BC68BC519`.

## Kiểm thử và gate

| Gate | Kết quả |
|---|---|
| Day 50 focused + Phase 2 contract | 5 suite, 47/47 PASS |
| Adoption focused coverage | 36/36 PASS; lines 83.04%, statements 82.96%, functions 97.33%, branches 63.06% |
| Adoption source complexity | PASS; mọi hàm `<=10` |
| Full backend | 33 suite PASS; 275 PASS, 8 configured PostgreSQL skips, 0 fail |
| TypeScript build | PASS |
| Source lint | PASS |
| Cloud-proof script lint/typecheck | PASS |
| Prisma validate/generate | PASS; client 6.19.3 |
| Production dependency audit | PASS, 0 vulnerability |

Coverage dòng của phạm vi Adoption đạt `83.04%`, vượt gate `>=80%` trong
Knowledge Vault. Branch coverage `63.06%` được báo đúng số đo, không được diễn
giải thành `>=80%`.

## Security fix trong gate

Audit phát hiện `find-my-way 9.5.0` thuộc dải ảnh hưởng của
`GHSA-c96f-x56v-gq3h`. Override hẹp đã nâng đúng transitive dependency lên
`9.7.0`; full backend regression vẫn xanh và production audit trở về
`0 vulnerability`.

Full dev-only audit còn cảnh báo trong chuỗi Jest/ESLint/coverage. Đây là tooling
debt đã tách khỏi production gate; npm chỉ đề xuất các thay đổi major/downgrade
không phù hợp để ép trong Day 50. Không dùng `npm audit fix --force`.

## Khoản chưa thuộc Day 50

- 8 PostgreSQL integration tests opt-in vẫn được ghi là configured skip vì
  `localhost:5432` không có listener; không đổi thành observed pass.
- Day 50 có fresh Supabase migration và constraint proof riêng, nên không dựa
  vào các skip này để claim cloud persistence.
- Day 51 mới triển khai message, media, ordering, idempotency send, read/unread
  và notification cho shelter chat.
- Production Rescue flags vẫn `false/false`; VoiceOver vẫn ở G4C.

## Quyết định

Day 50 đạt Definition of Done: không có in-memory runtime, `listingId` canonical,
request được persist đúng transaction và migration cloud có bằng chứng cleanup.
Day 51 chỉ được mở sau khi protected-path owner delta và `D50-EXIT` PASS.
