# Day 51 Adoption chat API contract report

Ngày review: 2026-07-27  
Kết luận: **PASS**

## Trace contract → implementation

| Contract ID | Route | Implementation | Test chính |
|---|---|---|---|
| `adoption.chat.read` | `GET /adoption/chat/:threadId` | participant-only, opaque reverse cursor, unread count | `adoption-chat.routes/service/repository.test.ts` |
| `adoption.chat.messages.create` | `POST /adoption/chat/:threadId/messages` | strict body/media validation, idempotency, atomic media/outbox | `adoption-chat.routes/service/repository.test.ts` |
| `adoption.chat.read.update` | `PUT /adoption/chat/:threadId/read` | read-side-effect tách khỏi GET, monotonic sequence | `adoption-chat.routes/service/repository.test.ts` |

API JSON/Markdown và `phase2_route_data_contract.json` cùng dùng marker
`implemented-day51`. Tổng endpoint contract Phase 2 là 25.

## Compatibility

- Hai route đã khóa từ trước (`GET thread`, `POST messages`) giữ nguyên path và
  method.
- `PUT /read` là additive route để GET tiếp tục side-effect-free.
- Cursor là opaque/base64url, bind với `threadId`; cursor của thread khác bị
  từ chối `ADOPTION_004`.
- Response thread gồm `data`, `thread`, `pageInfo`; message page trả cũ → mới.
- Body unknown key, UUID sai, limit ngoài `1..50`, media trùng/quá 5 và
  `Idempotency-Key` sai đều fail trước persistence.

## Permission và negative matrix

| Case | Expected |
|---|---|
| Không đăng nhập | `AUTH_013` |
| Không phải participant | `ADOPTION_007`/404, không lộ membership |
| Thread đóng và gửi message | `ADOPTION_008`/409 |
| Media sai owner/purpose/state | `ADOPTION_004`/400 |
| Cùng idempotency key/cùng payload | replay đúng response cũ |
| Cùng idempotency key/khác payload | `IDEMPOTENCY_001`/409 |
| Message cursor không thuộc thread | `ADOPTION_007`/404 |
| Mark-read lùi cursor | no-op ở repository; DB trigger chặn direct regression |

## Privacy và notification

- Outbox payload chỉ chứa ID, sender/recipient, request và media count; không
  chứa body message.
- Participant/message tables dùng RLS deny-by-default.
- Chat body không xuất hiện trong notification delivery payload.

## Evidence

- Focused/contract: 55/55 PASS.
- Coverage: 30/30 PASS; lines 92.07%.
- Full backend: 312 PASS, 8 configured skips, 0 fail.
- Cloud proof: `DAY51_ADOPTION_CHAT_CLOUD_PROOF_PASS`.
- Protected verifier: `PASS_WITH_APPROVED_OWNER_DELTA`.

## Verdict

Ba API chat khớp contract, backward-compatible, không có participant leak và
đáp ứng idempotency/order/media/read-unread của Day 51.
