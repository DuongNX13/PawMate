# Day 50 Adoption API contract report

Ngày: 27-07-2026  
Kết luận: **PASS — additive, không có breaking change**

## Trace contract → implementation

| Contract ID | Endpoint | Auth | Kết quả |
|---|---|---|---|
| `adoption.listings.list` | `GET /adoption/listings` | authenticated | Implemented Day 50 |
| `adoption.listings.detail` | `GET /adoption/listings/:listingId` | authenticated | Implemented Day 50 |
| `adoption.decisions.create` | `POST /adoption/listings/:listingId/decisions` | adopter | Implemented Day 50 |
| `adoption.requests.create` | `POST /adoption/listings/:listingId/requests` | adopter | Implemented Day 50 |
| `adoption.chat.read` | `GET /adoption/chat/:threadId` | participant | Planned Day 51 |
| `adoption.chat.messages.create` | `POST /adoption/chat/:threadId/messages` | participant | Planned Day 51 |

## Compatibility

- Giữ nguyên route, method, envelope, auth và canonical identifier đã khóa.
- Request create yêu cầu `livingCondition`, `petExperience`, `carePlan` và
  `commitmentAccepted=true`; `note` là optional.
- Response request có `requestId`, `listingId`, `shelterId`, status và
  `threadId`. Thread được tạo atomically ở Day 50 để đáp ứng contract; chat
  content không được claim sớm.
- List dùng cursor opaque, giới hạn `20/50`; invalid cursor/filter trả
  validation error.
- Bổ sung implementation marker `implemented-day50`; hai chat endpoint giữ
  `planned-day51`, không tạo handler giả.

## Negative và permission matrix

| Trường hợp | Hành vi đã kiểm tra |
|---|---|
| Thiếu/invalid auth | `AUTH_001` |
| Listing không tồn tại/không available | Adoption not-found/unavailable error |
| Shelter tự quyết định hoặc tự request | Bị từ chối ở service; request còn có DB CHECK |
| Duplicate active request | Service precheck và partial unique DB guard |
| Reuse idempotency key khác payload | `IDEMPOTENCY_001` |
| Thread participant không khớp request | Composite foreign key từ chối |
| Anon đọc bảng trực tiếp | RLS trả zero row |
| Repository runtime chưa wire | Fail-closed, không fallback in-memory |

## Evidence

- Focused/contract: 5 suite, 47/47 PASS:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-171553-ebd2e2e0.raw.txt`.
- Focused coverage: 36/36 PASS; lines `83.04%`, statements `82.96%`,
  functions `97.33%`, branches `63.06%`:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-171603-9a23b2b6.raw.txt`.
- Full backend: 275 PASS, 8 configured skip, 0 fail:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-171618-e533d89d.raw.txt`.
- Complexity gate `<=10`: PASS:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-171654-1a0a9de1.raw.txt`.
- Cloud proof: `DAY50_ADOPTION_CLOUD_PROOF_PASS`:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260727-165829-f74da82d.raw.txt`.
- API contract SHA-256:
  `C42183DB2859BCFBCD69FAAD098E34CF3C7DF7AD760E55014402C830DE66B6CC`.

## Verdict

Day 50 là additive implementation đúng contract. Không endpoint cũ bị xóa, đổi
method, đổi auth hoặc đổi response envelope. Chat backend vẫn được chặn đúng
roadmap đến Day 51.
