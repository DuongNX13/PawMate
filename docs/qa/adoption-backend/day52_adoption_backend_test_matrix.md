# Day 52 Adoption Backend Feature Test Matrix

Trạng thái: `PASS`

## Quality frame

- Stakeholder decision: backend Adoption có đủ bằng chứng để chuyển sang Day 53
  Fix/Verify/G6A hay không.
- Quality claim: listing, decision, request và shelter chat đúng contract từ
  persistence đến route/event, không lộ applicant/participant và không lặp side
  effect khi retry.
- Basis/oracle: SRS Phase 2 v1.1 đã `ADOPT_V1.1`, roadmap Day 52, API contract
  v1, Phase 2 route/data contract, PostgreSQL constraints/RLS và observable
  persisted state.
- Environment: Jest/TypeScript trên Windows, deterministic in-process Fastify
  integration, mocked Prisma repositories cho query/transaction assertions và
  fresh Supabase target-compatible proof với dữ liệu tổng hợp được cleanup.
- Out of scope: UI P2-09..12, realtime/push delivery consumer, production fixes,
  request management/status-update API chưa nằm trong Day 50-51 contract.

## Exact denominator

Mỗi dòng là một behavior case độc lập. `PASS` chỉ khi oracle của chính dòng đó
đã được quan sát; test lân cận không được dùng thay thế.

| ID              | Risk/requirement                                                     | Technique/layer                            | Oracle                                                             | Automation                    | Status |
| --------------- | -------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------ | ----------------------------- | ------ |
| D52-MIG-01      | Day 50 schema không partial và forward patch không destructive       | Static migration contract                  | Pre/postflight/rollback markers và không có `DROP` trong forward   | Existing automated            | PASS   |
| D52-MIG-02      | Day 51 chat schema, RLS, media lifecycle và monotonic trigger đầy đủ | Static migration contract                  | Schema/SQL markers khớp contract                                   | Existing automated            | PASS   |
| D52-MIG-03      | Adoption constraints/RLS chạy trên PostgreSQL tương thích target     | Cloud CRUD/negative proof                  | Expected HTTP statuses, anon sees zero rows, cleanup succeeds      | Existing proof rerun          | PASS   |
| D52-LIST-01     | Mọi listing endpoint yêu cầu auth                                    | Route negative matrix                      | 401 `AUTH_013`; service không được gọi                             | Existing automated            | PASS   |
| D52-LIST-02     | Deck chỉ trả available, unseen, non-owner candidates                 | Repository query verification              | Prisma where/order/select và mapped result                         | Existing automated            | PASS   |
| D52-LIST-03     | Species/location/distance/sort được chuẩn hóa và giới hạn            | Equivalence/boundary service test          | Repository nhận normalized filters; invalid input 400              | Existing automated            | PASS   |
| D52-LIST-04     | Cursor chỉ dùng lại với cùng filter/sort                             | Stateful cursor test                       | Cross-filter/cross-thread cursor trả `ADOPTION_004`                | Existing automated            | PASS   |
| D52-LIST-05     | Distance order và tie-breaker ổn định                                | Repository ordering test                   | distance asc + listing ID cursor                                   | Existing automated            | PASS   |
| D52-LIST-06     | Detail dùng canonical listingId, media đúng purpose                  | Service/repository contract                | UUID invalid/not found và purpose mismatch bị chặn                 | Existing automated            | PASS   |
| D52-LIST-07     | Public response không chứa applicant/contact riêng tư                | Cross-flow route assertion                 | Response keys chỉ thuộc DTO đã khóa                                | Day 52 integration            | PASS   |
| D52-DEC-01      | Swipe chỉ nhận `skip`/`like` và bắt buộc idempotency                 | Boundary/service/route                     | Invalid 400; valid 201                                             | Existing + Day 52 matrix      | PASS   |
| D52-DEC-02      | Decision + idempotency snapshot cùng transaction                     | Repository transaction test                | Một transaction, response snapshot đúng                            | Existing automated            | PASS   |
| D52-DEC-03      | Same key/same payload replay; different payload conflict             | Stateful integration                       | Không tạo decision/event lần hai; conflict 409                     | Day 52 integration            | PASS   |
| D52-REQ-01      | Form bắt buộc living/pet experience/care plan/consent                | Boundary/service test                      | Invalid field 400 trước persistence                                | Existing + Day 52 matrix      | PASS   |
| D52-REQ-02      | Request success có canonical IDs và status `submitted`               | Route/service integration                  | 201 DTO + persisted state                                          | Existing + Day 52 integration | PASS   |
| D52-REQ-03      | Request tạo thread và hai participant nguyên tử                      | Repository transaction/integration         | Request/thread/participants cùng một transaction                   | Existing + Day 52 integration | PASS   |
| D52-REQ-04      | Một active request mỗi adopter/listing                               | DB/service negative                        | Constraint/domain error → `ADOPTION_006` 409                       | Existing + cloud              | PASS   |
| D52-REQ-05      | Owner không tự gửi request                                           | DB/service negative                        | Self-request bị chặn, không side effect                            | Existing + cloud              | PASS   |
| D52-REQ-06      | Listing closed/adopted/pending không nhận request mới                | State transition negative                  | `listing_unavailable` → 409; không tạo thread/event                | Day 52 integration            | PASS   |
| D52-REQ-07      | Request retry không lặp thread/outbox                                | Stateful idempotency                       | Same response; counts giữ nguyên; conflict 409                     | Day 52 integration            | PASS   |
| D52-CHAT-01     | Chỉ adopter/shelter participant đọc chat                             | Permission negative                        | Nonparticipant và unknown thread cùng `ADOPTION_007` 404           | Existing + Day 52 integration | PASS   |
| D52-CHAT-02     | Chỉ participant gửi message/mark read                                | Permission negative matrix                 | GET/POST/PUT không làm lộ membership                               | Day 52 integration            | PASS   |
| D52-CHAT-03     | Reverse pagination nhưng page trả oldest→newest                      | Repository/service cursor                  | Stable sequence/time/id order và opaque cursor                     | Existing automated            | PASS   |
| D52-CHAT-04     | Message body/media/idempotency validation fail-closed                | Boundary matrix                            | Unknown keys, body/media limits, duplicate UUID, key invalid → 400 | Existing + Day 52 matrix      | PASS   |
| D52-CHAT-05     | Chỉ media verified, đúng owner/purpose và chưa claimed               | Repository transaction/cloud               | Claim count chính xác; race rollback trước outbox                  | Existing + cloud              | PASS   |
| D52-CHAT-06     | Message/media/outbox/idempotency nguyên tử và privacy-safe           | Transaction/event inspection               | Outbox không chứa body/private contact                             | Existing + Day 52 integration | PASS   |
| D52-CHAT-07     | Same message retry không lặp side effect; conflict trả 409           | Stateful/repository                        | Một message/event; replay cùng ID; conflict 409                    | Existing + Day 52 integration | PASS   |
| D52-CHAT-08     | Closed thread vẫn đọc được nhưng không gửi được                      | State transition                           | GET 200, POST `ADOPTION_008` 409                                   | Day 52 integration            | PASS   |
| D52-CHAT-09     | Unread/read cursor tăng đơn điệu                                     | Concurrent/state test                      | unread đúng; regression không hạ cursor                            | Existing + cloud              | PASS   |
| D52-EVT-01      | Request event chỉ phát một lần với metadata tối thiểu                | Event integration                          | Type/request/thread/listing IDs; không contact/private form        | Existing + Day 52 integration | PASS   |
| D52-EVT-02      | Chat event không chứa message body                                   | Event integration                          | Type/thread/message/recipient only                                 | Existing + Day 52 integration | PASS   |
| D52-XFLOW-01    | Listing → request → chat → unread/read hoạt động liền mạch           | Fastify route/service stateful integration | Persisted observable state qua toàn flow                           | Day 52 integration            | PASS   |
| D52-CONTRACT-01 | Bảy Adoption endpoints khớp API và route-data contract               | Static contract trace                      | Method/path/auth/DTO/status unique và implemented                  | Existing automated            | PASS   |
| D52-REG-01      | Adoption changes không phá toàn backend                              | Full regression                            | Full Jest, build, lint, Prisma, audit PASS                         | Repository gate               | PASS   |

Tổng denominator: **34 behavior cases**.

## Evidence index

- `E-FOCUSED`: 10 suite, 95/95 PASS, gồm repository → service → Fastify
  route/contract/event và 11 ca stateful cross-layer mới:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-090705-f3a0bf7a.raw.txt`.
- `E-ADOPTION-COVERAGE`: 95/95 PASS; production surface Adoption/Chat đạt
  lines 86.99%, statements 86.61%, functions 97.65%, branches 68.11%:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-085542-c681364b.raw.txt`.
- `E-CLOUD-D50`: listing/request/thread, constraint và RLS target-compatible
  PASS:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-085106-4e81c073.raw.txt`.
- `E-CLOUD-D51`: participant/media/message/read cursor, constraint và RLS
  target-compatible PASS:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-085252-37a35d80.raw.txt`.
- `E-CLOUD-CLEANUP`: hậu kiểm read-only xác nhận 0 fixture còn lại trên 8
  bảng:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-090657-16183670.raw.txt`.
- `E-FULL`: full backend 323 PASS, 8 configured skip, 0 fail; global line
  coverage 82.35%:
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-090716-562417af.raw.txt`
  và
  `C:\Users\duongnx\.codex\output-evidence\codex-rtk-safe-20260728-090744-ce99a994.raw.txt`.
- `E-STATIC`: build, lint, proof-script lint, complexity `<=10`, Prisma
  validate/generate và production dependency audit đều PASS; các raw artifact
  được khóa trong `output-evidence/day52/day52-verification.json`.

Mapping: `MIG` dùng `E-FOCUSED + E-CLOUD-D50 + E-CLOUD-D51`; `LIST/DEC/REQ`
dùng `E-FOCUSED + E-CLOUD-D50`; `CHAT` dùng
`E-FOCUSED + E-CLOUD-D51`; `EVT/XFLOW/CONTRACT` dùng `E-FOCUSED`; `REG` dùng
`E-FULL + E-STATIC`. Vì vậy 34/34 dòng có observed evidence, không dùng test
lân cận để thay oracle.

## Exit criteria

- 34/34 case có observed evidence hoặc defect ID.
- Không có P0/P1 mở trong Adoption backend scope.
- Adoption production line coverage `>=80%`.
- Full backend regression, build, lint, Prisma và production audit PASS.
- Không sửa file production trong Day 52.
