# Day 52 Adoption Backend Feature Test Report

Trạng thái: `PASS`

Thời điểm chốt: `2026-07-28T09:09:00+07:00`  
Branch: `feature/day40-rescue-create-20260723`  
Base/HEAD: `b882788d575afb46a021285b211d1cc4b7f2a3a8`

## Kết luận nghiệm thu

Day 52 đã kiểm tra đủ **34/34 behavior case** cho listing, decision, request,
shelter chat, privacy, idempotency, event và cross-flow. Không phát hiện
production defect; `P0=0`, `P1=0`, `P2 product=0`. Có năm test/tooling defect
P2 và tất cả đã được sửa, giữ lại first-failure evidence khi có.

Khuyến nghị: **APPROVE D52 PASS** và cho phép mở Day 53 Fix/Verify/G6A. Day 53
vẫn phải thực hiện verification/integration của riêng ngày đó; Day 52 không
được diễn giải thành G6A.

## Kết quả định lượng

| Gate                                                | Kết quả                                                            |
| --------------------------------------------------- | ------------------------------------------------------------------ |
| Exact behavior denominator                          | 34/34 PASS                                                         |
| Focused repository → service → route/contract/event | 10 suite, 95/95 PASS                                               |
| Stateful cross-layer bổ sung                        | 11/11 PASS                                                         |
| Adoption/Chat production coverage                   | lines 86.99%, statements 86.61%, functions 97.65%, branches 68.11% |
| Full backend regression                             | 38 suite PASS, 323 PASS, 8 configured skip, 0 fail                 |
| Full backend global coverage                        | lines 82.35%, statements 82.33%, functions 87.62%, branches 65.28% |
| Supabase Day 50 proof                               | PASS                                                               |
| Supabase Day 51 proof                               | PASS                                                               |
| Supabase final cleanup                              | PASS; 0 fixture trên 8 bảng                                        |
| Build / lint / proof-script lint                    | PASS                                                               |
| Complexity                                          | PASS; mọi hàm production Adoption/Chat `<=10`                      |
| Prisma validate / generate                          | PASS; Prisma Client 6.19.3                                         |
| Production dependency audit                         | PASS; 0 vulnerability                                              |
| Protected paths                                     | PASS với exact owner delta; không rebaseline                       |

Branch coverage được báo đúng số đo và không được diễn giải thành `>=80%`.
Hai line-coverage gate đều đạt `>=80%`.

## Phạm vi test mới

`adoption-backend.feature.test.ts` và stateful harness dùng repository in-process
nhưng gọi service và Fastify route thật. Các ca mới tập trung vào:

- listing → request → chat → unread/read end-to-end;
- replay cùng idempotency key không lặp decision/request/message/outbox;
- cùng key nhưng payload khác trả conflict;
- duplicate/self/unavailable request không sinh side effect;
- nonparticipant và unknown thread có public error như nhau;
- closed thread đọc được nhưng không gửi được;
- media claim, thứ tự message, pagination và read cursor tăng đơn điệu;
- event/outbox không chứa message body, private contact hay adoption form.

Proof Supabase chạy lại trên project hiện hành với fixture UUID cố định. Script
`finally` cleanup được hậu kiểm bằng một proof read-only độc lập; tất cả bảng
liên quan đều còn `0` dòng fixture.

## Known exception

`D52-ENV-LOCAL-PG-01`: `localhost:5432/pawmate` không lắng nghe nên 8 test
PostgreSQL opt-in vẫn là **configured skip**, không claim là observed pass.
Bằng chứng gần nhất là Prisma repository tests và fresh Supabase
target-compatible constraint/RLS proof. Owner: Backend infrastructure; mở lại
khi local PostgreSQL runtime sẵn sàng.

## Không thay đổi production

Day 52 chỉ thay test, test helper, cleanup proof, ESLint test include, tài liệu,
evidence và ledger. Các SHA-256 production anchors giữ nguyên từ entry:

- `backend/package-lock.json`:
  `393467928C0965B259B57BDAA70FAE31561C4CCFF62818830A2884DA5C6164E0`.
- `backend/prisma/schema.prisma`:
  `95E921A557509ADD965226F4C10A0F63358FAD0BA45E46FFC6F61E99E11C4A65`.
- API contract:
  `B6031A4013405477516836C58436E640964BF3517374408E921C6F88F79A70F2`.
- Phase 2 route/data contract:
  `997CE38F374F51CD6ABC4A68CE274ED2691658ADF462761C9DA4F85EB62F1B0D`.

## Evidence chính

- Matrix:
  `docs/qa/adoption-backend/day52_adoption_backend_test_matrix.md`.
- Defect ledger:
  `docs/qa/adoption-backend/day52_adoption_backend_defect_ledger.md`.
- Machine-readable verification:
  `output-evidence/day52/day52-verification.json`.
- Hash/byte evidence manifest:
  `output-evidence/day52/manifest.json`.
- Protected verification:
  `output-evidence/day52/protected/protected-verify-after-approved-owner-delta.json`.
- Exit gate: `docs/management/gates/D52-EXIT-20260728.json`.
