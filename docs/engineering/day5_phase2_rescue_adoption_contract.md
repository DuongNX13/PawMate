# PawMate Day 5 - Phase 2 Rescue/Adoption Route Data Contract

Ngày: 2026-07-09

Nguồn chính:

- `D:\My Playground\PawMate\docs\product\srs_v027_08-07-2026_impact_matrix\PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx`
- Extract kiểm chứng: `D:\My Playground\PawMate\temp\day5_srs_extract\phase2_srs_day5_ranges.json`
- Contract máy đọc: `D:\My Playground\PawMate\docs\engineering\phase2_route_data_contract.json`

## Kết luận Day 5

Phase 2 chưa được phép đi thẳng vào UI vì backend hiện chưa có schema/API cho Rescue, Adoption, Chat, Privacy và Preference. Bước đúng là khóa contract trước, sau đó mới mở từng slice implementation có test.

## Guardrails không được phá

- Bottom nav giữ nguyên: `Home / Vet / Health / Rescue / Profile`.
- Không tạo `P2-00 Home Dashboard`.
- Adoption không thay thế tab nav; route `/adoption` có thể mở từ Home teaser hoặc entry được duyệt sau.
- Rescue status UI chỉ dùng `Chưa thấy` và `Đã thấy`.
- Không dùng lại copy cũ `Chưa tìm`, `Đã tìm`, `Đang tìm`.
- Chỉ chủ bài viết mới thấy và dùng hành động đổi trạng thái case.

## Rescue contract

Route đề xuất:

| Route | Screen | Rule |
|---|---|---|
| `/rescue` | P2-01 Rescue Home | Top-level tab, bottom nav active Rescue |
| `/rescue/create` | P2-02 Create Lost Alert | Form/task screen, ẩn bottom nav |
| `/rescue/create/details` | P2-03 Lost Info Form | Form/task screen, ẩn bottom nav |
| `/rescue/map` | P2-05 Rescue Map | Map task screen, ẩn bottom nav |
| `/rescue/:caseId` | P2-04 Case Detail | Detail screen, ẩn bottom nav |
| `/rescue/:caseId/comment` | P2-06 Case Comment | Comment task screen, ẩn bottom nav |
| `/rescue/:caseId/status` | P2-07 Case Status Update | Owner-only, ẩn bottom nav |
| `/rescue/:caseId/discussion` | P2-08 Case Discussion | Thread/chat-like screen, ẩn bottom nav |

Backend endpoint đề xuất:

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | `/rescue/cases` | List case public cho Home/Map | required |
| POST | `/rescue/case-drafts` | Tạo draft chưa public | owner |
| PATCH | `/rescue/case-drafts/:draftId` | Update draft/media/location | owner |
| POST | `/rescue/case-drafts/:draftId/publish` | Publish với status `Chưa thấy` | owner |
| GET | `/rescue/cases/:caseId` | Detail public | required |
| POST | `/rescue/cases/:caseId/comments` | Comment text/ảnh/video | required |
| GET | `/rescue/cases/:caseId/discussion` | Discussion thread | required |
| PATCH | `/rescue/cases/:caseId/status` | `Chưa thấy` -> `Đã thấy` | owner |

Data model tối thiểu:

- `lostCase`: `id`, `ownerUserId`, `petName`, `species`, `lostAt`, `approxLocation`, `status`, `createdAt`.
- `lostCaseDraft`: server draft không public, giữ được media/location/form khi lỗi mạng.
- `caseComment`: `caseId`, `authorUserId`, `body`, optional media image/video.
- Exact location chỉ lưu private; UI/public response chỉ trả khu vực tương đối hoặc radius.

## Adoption contract

Route đề xuất:

| Route | Screen | Rule |
|---|---|---|
| `/adoption` | P2-09 Adoption Swipe Deck | Không thêm tab nav mới |
| `/adoption/:listingId` | P2-10 Adoption Profile | Detail screen |
| `/adoption/:listingId/request` | P2-11 Adoption Request Form | Form/task screen |
| `/adoption/chat/:threadId` | P2-12 Shelter Chat | Chat screen, ưu tiên composer |

Backend endpoint đề xuất:

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | `/adoption/listings` | Swipe deck candidates | required |
| GET | `/adoption/listings/:listingId` | Adoption profile | required |
| POST | `/adoption/listings/:listingId/decisions` | Swipe left/right decision | adopter |
| POST | `/adoption/listings/:listingId/requests` | Submit adoption request + tạo chat | adopter |
| GET | `/adoption/chat/:threadId` | Read shelter chat | participant |
| POST | `/adoption/chat/:threadId/messages` | Send chat message | participant |

Data model tối thiểu:

- `adoptionListing`: pet info, shelter/owner, status, traits, hero image, verification badges.
- `adoptionRequest`: adopter, listing, shelter, status, living condition/care plan, duplicate guard.
- `shelterChatMessage`: participant-only messages with optional media.

## Test strategy

Day 5 không đánh dấu implementation-ready. Test cần làm theo thứ tự:

1. Contract test cho `phase2_route_data_contract.json` để khóa guardrails.
2. Backend unit/service tests cho Rescue draft/case/comment/status.
3. Backend route tests cho P0 endpoints và permission 401/403/404.
4. Mobile provider/router tests sau khi backend contract shape ổn.
5. UI widget/screenshot proof sau khi route/data contract đã pass.

## Blockers còn lại

- `backend/prisma/schema.prisma` chưa có Rescue/Adoption/Chat/Privacy/Preference models.
- `mobile/lib/features/rescue/presentation/rescue_home_screen.dart` hiện là spike, không khớp SRS v0.27 và không được coi là final.
- `/adoption` chưa có route và chưa được wire từ Home teaser.
- Privacy defaults chưa có backend, trong khi SRS yêu cầu ảnh hưởng Create Lost Alert, Comment và Chat.

## Definition of Done cho Day 5

- Contract JSON có đủ Rescue/Adoption P0/P1 impact IDs.
- Jest contract test pass và bắt được các guardrails chính.
- Backend/mobile gates vẫn pass sau khi thêm artifact/test.
- Không viết UI Phase 2 mới trước khi contract được khóa.
