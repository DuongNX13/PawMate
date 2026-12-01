# PawMate API/Data Contract v1

- Trạng thái: `LOCKED_FOR_IMPLEMENTATION`
- Phiên bản: `1.0.0-day7`
- Ngày khóa: `2026-07-13`
- Machine-readable source: [`pawmate_api_contract_v1.json`](./pawmate_api_contract_v1.json)

## 1. Mục đích và nguồn

Tài liệu này khóa contract để dev không phải tự đoán route, quyền, identifier, payload, lỗi, side effect hoặc cache invalidation. JSON đi kèm là nguồn máy đọc; Markdown này là bản handoff cho dev, BA và QA.

Nguồn đã đối chiếu:

| Nguồn | Vai trò |
|---|---|
| `PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx` | Vet public read và Impact Matrix Phase 1 |
| `PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx` | Rescue, Adoption, Settings/Privacy và Impact Matrix Phase 2 |
| `temp/day7_contract_lock/phase1_srs_values.json` | Cell extract Phase 1 dùng để audit |
| `temp/day7_contract_lock/phase2_srs_values.json` | Cell extract Phase 2 dùng để audit |
| `backend/src/app.ts` | Error envelope hiện hành |
| `backend/src/routes/vets.ts` và `backend/src/services/vets/` | Contract Vet hiện hành |
| `backend/prisma/schema.prisma` | Kiểm tra persistence hiện có/chưa có |

Phạm vi khóa trong Day 7: Vet public read, Rescue, Adoption, Notification Preferences, Privacy Defaults và shared media. Auth, Pet và Health/Reminder chi tiết được khóa ở vertical-slice tương ứng của roadmap.

## 2. Quyết định đã khóa

### 2.1 Auth và permission

| Surface | Quyết định |
|---|---|
| Vet search/nearby/detail/review list | `public` |
| Rescue list/detail | `public`; không trả dữ liệu vị trí/liên hệ riêng tư |
| Rescue draft/comment/discussion | Cần đăng nhập |
| Rescue draft/status update | `owner`; backend phải kiểm tra ownership, không dựa vào việc UI ẩn nút |
| Adoption browse/detail | Cần đăng nhập theo SRS hiện tại |
| Adoption like/request | `adopter`; không được thao tác listing của chính mình |
| Adoption chat | `participant`; chỉ thành viên của request/thread được đọc hoặc gửi |
| Notification/Privacy preferences | Self-owner qua route `/me/*` |

Các auth mode hợp lệ là `public`, `authenticated`, `owner`, `adopter`, `participant`.

### 2.2 Canonical identifiers

- Dùng identifier có nghĩa: `userId`, `petId`, `vetId`, `reviewId`, `caseId`, `draftId`, `commentId`, `listingId`, `requestId`, `threadId`, `messageId`, `mediaId`.
- Không dùng `petId` thay cho Adoption `listingId`.
- Vet hiện đang trả `id`. Day 22 phải dual-emit `id` và `vetId`, migrate mobile consumer rồi mới loại `id`.

### 2.3 Envelope và HTTP status

Single success:

```json
{ "data": "<DTO>" }
```

List success:

```json
{
  "data": ["<DTO>"],
  "pageInfo": { "nextCursor": null, "hasMore": false, "limit": 20 }
}
```

Error:

```json
{
  "success": false,
  "error": { "code": "RESCUE_004", "message": "...", "field": "petName" },
  "requestId": "..."
}
```

- `POST` create/publish/message/decision trả `201` khi tạo resource hoặc event mới.
- `GET`, `PATCH`, `PUT` thành công trả `200`.
- Error code và status cụ thể phải bám endpoint matrix/JSON; không trả lỗi permission dưới dạng `200`.

### 2.4 Pagination, filter và sort

- Cursor là opaque; client không phân tích cấu trúc cursor.
- Query chung: `cursor`, `limit`; mặc định `20`, tối đa `50`.
- Cursor chỉ hợp lệ khi filter và sort không đổi.
- Vet search: `curated|rating-desc|name-asc`; review: `newest|helpful|rating-desc|rating-asc`.
- Rescue: filter status/species/time/location; sort `distance|recent`. `distance` bắt buộc có cặp `lat/lng`.
- Adoption: filter species/location/distance; sort `curated|distance`. Distance bắt buộc có cặp `lat/lng`.
- Discussion/chat dùng thứ tự thời gian ổn định theo cursor; client không tự sắp xếp lại giữa các page.
- Vet hiện trả `pagination.total/limit/nextCursor`; giữ alias này trong giai đoạn migrate sang `pageInfo`.

### 2.5 Concurrency, duplicate và idempotency

- Header: `Idempotency-Key`.
- Bắt buộc cho mode `create`, `publish`, `message`, `decision`.
- Scope: `authenticatedUserId + method + normalizedPath + key`; giữ kết quả 24 giờ.
- Cùng key/cùng payload: replay status và response cũ, không lặp side effect.
- Cùng key/khác payload: `409 IDEMPOTENCY_001`.
- Update resource dùng `expectedVersion`; xung đột trả `RESCUE_011` hoặc `PREFERENCE_004`.

### 2.6 Media/storage

- Upload bằng presigned URL; cấm base64 trực tiếp trong JSON.
- MIME: JPEG, PNG, WebP, MP4.
- Baseline kỹ thuật Day 7: ảnh tối đa 10 MiB, video 100 MiB, tối đa 5 attachment/entity.
- Đây là safety baseline do SRS chỉ khóa format mà chưa nêu byte/count limit; có thể version hóa sau nhưng không được triển khai không giới hạn.
- Lifecycle: `requested -> uploaded -> verified -> attached`; nhánh lỗi `rejected`, xóa `deleted`.
- Phải đối chiếu SHA-256 và detected MIME; loại EXIF/GPS trước khi public delivery.
- Chỉ uploader được attach media chưa được claim.

### 2.7 Location privacy

- Exact `latitude/longitude` chỉ owner và backend được phép đọc.
- Public DTO chỉ trả `areaLabel`, tọa độ xấp xỉ và `privacyRadiusMeters`.
- Tọa độ công khai là tâm xác định của cell lượng tử hóa cố định `0.003°`; `privacyRadiusMeters=500` là bound chính sách cho độ bất định, không phải cam kết khoảng cách dịch chuyển tối thiểu. Không dùng làm tròn 3 chữ số hoặc jitter ngẫu nhiên.
- Longitude dùng miền nửa mở `[-180, 180)`; vùng cell `±179.997..±180` được gộp về tâm canonical `-180` để không tạo bước nhảy giả ở dateline.
- Public Rescue list/detail/map không trả số nhà, exact coordinates hoặc số điện thoại.

### 2.8 Outbox scope

- Publish case, tạo comment và đổi status tạo outbox event atomically trong cùng transaction.
- Day 38 chỉ khóa phạm vi **producer-only**; consumer, claim/lock, retry, acknowledgement và notification delivery chưa được triển khai hoặc nghiệm thu.
- Các event type hiện hành: `rescue.case_published.v1`, `rescue.comment_created.v1`, `rescue.case_status_changed.v1`.

## 3. DTO và model contract

JSON đi kèm khóa:

- 39 request/response DTO.
- 22 domain/view model.
- 9 request example đã được contract test kiểm tra required/unknown fields.
- Mỗi required/optional model field có type descriptor.
- Mỗi required DTO field có type descriptor; conditional rules nằm trong `rules`.

Validation đáng chú ý:

- Lost time hiển thị `hh:mm dd/mm/yyyy`, truyền qua API bằng ISO-8601.
- Publish Rescue chỉ thành công khi draft đủ pet name, species, breed/color, lost time, pin location, ít nhất một media đã verify và identifying features.
- Comment dài 1-500 ký tự, không có field location.
- Chat dài 1-1000 ký tự; chỉ participant được gửi.
- Adoption request yêu cầu living condition, pet experience, care plan và commitment.
- Quiet hours yêu cầu đồng thời start/end khi được bật.

## 4. Endpoint matrix

### 4.1 Vet public read

| ID | Method/path | Auth | Input -> output | Status | Errors | Side effect / invalidation / idempotency |
|---|---|---|---|---:|---|---|
| `vet.search` | `GET /vets/search` | public | `VetSearchQuery` -> `VetListResponse` | 200 | `VET_001`, `SYS_001` | Không / Không / N/A |
| `vet.nearby` | `GET /vets/nearby` | public | `VetNearbyQuery` -> `VetListResponse` | 200 | `VET_001`, `SYS_001` | Không / Không / N/A |
| `vet.detail` | `GET /vets/:vetId` | public | `EmptyRequest` -> `VetDetailResponse` | 200 | `VET_002`, `SYS_001` | Không / Không / N/A |
| `vet.reviews.list` | `GET /vets/:vetId/reviews` | public | `ReviewListQuery` -> `ReviewListResponse` | 200 | `REVIEW_004`, `REVIEW_008`, `SYS_001` | Không / Không / N/A |

### 4.2 Rescue

| ID | Method/path | Auth | Input -> output | Status | Errors | Side effect / invalidation / idempotency |
|---|---|---|---|---:|---|---|
| `rescue.cases.list` | `GET /rescue/cases` | public | `RescueCaseListQuery` -> `RescueCaseListResponse` | 200 | `RESCUE_004`, `SYS_001` | Không / Không / N/A |
| `rescue.drafts.create` | `POST /rescue/case-drafts` | authenticated | `CreateLostCaseDraftRequest` -> `LostCaseDraftResponse` | 201 | `AUTH_013`, `RESCUE_004`, `IDEMPOTENCY_001`, `SYS_001` | Tạo private draft / `rescue.myDrafts` / create |
| `rescue.drafts.update` | `PATCH /rescue/case-drafts/:draftId` | owner | `UpdateLostCaseDraftRequest` -> `LostCaseDraftResponse` | 200 | `AUTH_013`, `RESCUE_002/003/004/011`, `SYS_001` | Update draft, claim media / `rescue.draft/:draftId` / resource-version |
| `rescue.drafts.publish` | `POST /rescue/case-drafts/:draftId/publish` | owner | `PublishLostCaseRequest` -> `RescueCaseDetailResponse` | 201 | `AUTH_013`, `RESCUE_002/003/004/011`, `IDEMPOTENCY_001`, `SYS_001` | Tạo public case + event / list, map, drafts / publish |
| `rescue.cases.detail` | `GET /rescue/cases/:caseId` | public | `EmptyRequest` -> `RescueCaseDetailResponse` | 200 | `RESCUE_003`, `SYS_001` | Không / Không / N/A |
| `rescue.comments.create` | `POST /rescue/cases/:caseId/comments` | authenticated | `CreateCaseCommentRequest` -> `CaseCommentResponse` | 201 | `AUTH_013`, `RESCUE_003/004/010`, `IDEMPOTENCY_001`, `SYS_001` | Tạo comment + event / discussion, detail, list / message |
| `rescue.discussion.list` | `GET /rescue/cases/:caseId/discussion` | authenticated | `DiscussionQuery` -> `DiscussionResponse` | 200 | `AUTH_013`, `RESCUE_003`, `SYS_001` | Không / Không / N/A |
| `rescue.cases.status.update` | `PATCH /rescue/cases/:caseId/status` | owner | `UpdateCaseStatusRequest` -> `RescueCaseDetailResponse` | 200 | `AUTH_013`, `RESCUE_002/003/005/011`, `IDEMPOTENCY_001`, `SYS_001` | Append status event / list, map, detail, discussion / publish |

### 4.3 Adoption

| ID | Method/path | Auth | Input -> output | Status | Errors | Side effect / invalidation / idempotency |
|---|---|---|---|---:|---|---|
| `adoption.listings.list` | `GET /adoption/listings` | authenticated | `AdoptionListQuery` -> `AdoptionListResponse` | 200 | `AUTH_013`, `ADOPTION_004`, `SYS_001` | Không / Không / N/A |
| `adoption.listings.detail` | `GET /adoption/listings/:listingId` | authenticated | `EmptyRequest` -> `AdoptionDetailResponse` | 200 | `AUTH_013`, `ADOPTION_003`, `SYS_001` | Không / Không / N/A |
| `adoption.decisions.create` | `POST /adoption/listings/:listingId/decisions` | adopter | `AdoptionDecisionRequest` -> `AdoptionDecisionResponse` | 201 | `AUTH_013`, `ADOPTION_002/003/004/005`, `IDEMPOTENCY_001`, `SYS_001` | Ghi skip/like / deck / decision |
| `adoption.requests.create` | `POST /adoption/listings/:listingId/requests` | adopter | `CreateAdoptionRequest` -> `AdoptionRequestResponse` | 201 | `AUTH_013`, `ADOPTION_002/003/004/006`, `IDEMPOTENCY_001`, `SYS_001` | Tạo request + chat thread + event / listing, myRequests / create |
| `adoption.chat.read` | `GET /adoption/chat/:threadId` | participant | `ChatQuery` -> `ChatThreadResponse` | 200 | `AUTH_013`, `ADOPTION_002/004/007`, `SYS_001` | Không / Không / N/A |
| `adoption.chat.messages.create` | `POST /adoption/chat/:threadId/messages` | participant | `CreateChatMessageRequest` -> `ChatMessageResponse` | 201 | `AUTH_013`, `ADOPTION_002/004/007/008`, `IDEMPOTENCY_001`, `SYS_001` | Tạo message + event / chat, notifications / message |
| `adoption.chat.read.update` | `PUT /adoption/chat/:threadId/read` | participant | `MarkChatReadRequest` -> `ChatReadStateResponse` | 200 | `AUTH_013`, `ADOPTION_002/004/007`, `SYS_001` | Cập nhật read sequence đơn điệu / chat, unread / PUT idempotent |

### 4.4 Preferences và shared media

| ID | Method/path | Auth | Input -> output | Status | Errors | Side effect / invalidation / idempotency |
|---|---|---|---|---:|---|---|
| `preferences.notifications.get` | `GET /me/notification-preferences` | owner | `EmptyRequest` -> `NotificationPreferencesResponse` | 200 | `AUTH_013`, `PREFERENCE_003`, `SYS_001` | Không / Không / N/A |
| `preferences.notifications.update` | `PUT /me/notification-preferences` | owner | `UpdateNotificationPreferencesRequest` -> `NotificationPreferencesResponse` | 200 | `AUTH_013`, `PREFERENCE_002/004`, `SYS_001` | Update / profile preferences / resource-version |
| `preferences.privacy.get` | `GET /me/privacy-defaults` | owner | `EmptyRequest` -> `PrivacyDefaultsResponse` | 200 | `AUTH_013`, `PREFERENCE_003`, `SYS_001` | Không / Không / N/A |
| `preferences.privacy.update` | `PUT /me/privacy-defaults` | owner | `UpdatePrivacyDefaultsRequest` -> `PrivacyDefaultsResponse` | 200 | `AUTH_013`, `PREFERENCE_002/004`, `SYS_001` | Update / profile + Rescue/chat drafts / resource-version |
| `media.uploads.request` | `POST /media/uploads` | authenticated | `RequestMediaUpload` -> `MediaUploadTicketResponse` | 201 | `AUTH_013`, `MEDIA_001/002/003`, `IDEMPOTENCY_001`, `SYS_001` | Tạo upload ticket / Không / create |
| `media.uploads.complete` | `POST /media/uploads/:mediaId/complete` | owner | `CompleteMediaUploadRequest` -> `MediaAssetResponse` | 200 | `AUTH_013`, `MEDIA_002/003/004/005`, `IDEMPOTENCY_001`, `SYS_001` | Verify hash/type + strip location metadata / media / publish |

## 5. Error code bổ sung

| Nhóm | Codes |
|---|---|
| Duplicate/concurrency | `IDEMPOTENCY_001`, `RESCUE_011`, `PREFERENCE_004` |
| Rescue | `RESCUE_002`, `003`, `004`, `005`, `010` |
| Adoption/chat | `ADOPTION_002`, `003`, `004`, `005`, `006`, `007`, `008` |
| Preferences | `PREFERENCE_002`, `003`, `004` |
| Media | `MEDIA_001`, `002`, `003`, `004`, `005` |

Thông điệp canonical của từng code nằm trong `reservedErrorCodes` của JSON. `AUTH_013`, `SYS_001`, Vet và Review codes tiếp tục dùng contract hiện hành cho tới vertical-slice tương ứng.

Day 59 triển khai bốn endpoint Preferences bằng đúng path, method, owner auth,
response envelope và error codes ở bảng trên. GET là read-through: nếu owner
đã tồn tại nhưng chưa có row, backend tạo safe defaults (notification bật ba
nhóm, quiet-hours tắt; privacy hide house/phone và review media bật), vì vậy
`PREFERENCE_003` chỉ còn dành cho owner không tồn tại hoặc record không thể
khôi phục. PUT dùng `expectedVersion` và tăng version nguyên tử; quiet-hours
qua nửa đêm được hỗ trợ, còn field giờ bị xoá khi tắt.

Rule provider Day 59 không thay đổi public DTO Rescue/Comment/Chat: nó cung
cấp quyết định delivery theo category và surface privacy cho `rescue_create`,
`rescue_comment`, `adoption_chat`, để các consumer dùng cùng một nguồn server
authoritative ở Day 60/61.

## 6. Compatibility report

| Risk | Phân loại | Consumer bị ảnh hưởng | Cách rollout bắt buộc |
|---|---|---|---|
| Vet response `id` -> `vetId` | Breaking nếu đổi ngay | Backend Vet tests và `mobile/lib/features/vets/domain/vet_models.dart` | Dual-emit; migrate parser/navigation; test cả alias; deprecate sau |
| `pagination` -> `pageInfo` | Risky | Mobile Vet list/review parser | Giữ `pagination` alias tới khi mobile đọc `pageInfo`; regression test pagination |
| Rescue GET auth `required` -> `public` | Compatible trước implementation | Chưa có production route/client | Khóa public DTO privacy trước Day 34; test không lộ exact location/phone |

Không có Phase 2 Prisma model, migration hay production route ở thời điểm Day 7. Contract này không được hiểu là đã implement backend.

## 7. Implementation gates

1. Không tạo production service bằng process-local transient store. Prisma schema/migration/repository phải có trước route Phase 2.
2. Mỗi route phải map đúng endpoint ID và error code trong JSON.
3. Ownership/participant check phải chạy server-side.
4. Idempotency record và side effect phải nằm trong cùng transaction boundary hoặc outbox-safe boundary.
5. Public Rescue serializer phải có test phủ forbidden fields.
6. Mobile chỉ tích hợp sau khi route contract test và schema migration pass.

## 8. Day 7 Definition of Done

- [x] Public/auth read được khóa cho Vet, Rescue, Adoption.
- [x] Canonical ID và `listingId` được khóa.
- [x] Request/response DTO, type, validation rule, status và error envelope được định nghĩa.
- [x] Pagination/filter/sort được định nghĩa.
- [x] Idempotency/duplicate/concurrency semantics được định nghĩa.
- [x] Media/storage và location privacy contract được định nghĩa.
- [x] Mỗi endpoint có auth, input, output, errors, side effects và invalidation.
- [x] Production process-local persistence bị cấm trước migration.
- [x] Compatibility risk có rollout mitigation; không âm thầm break consumer hiện tại.
- [ ] Day 7 chỉ được ký PASS sau khi focused/full backend test, build, lint và document QA đều pass.
