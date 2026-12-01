# PawMate API Contract Change Report v1

- Review method: `api-contract-checker`
- Baseline: current Fastify Vet behavior, backend route tests and Flutter Vet parsers
- Target: [`pawmate_api_contract_v1.json`](./pawmate_api_contract_v1.json)
- Baseline review date: `2026-07-13`
- Latest Day 38 review: `2026-07-22`

## Verdict

`TECHNICAL PASS WITH MIGRATION GUARDS / PRODUCT APPROVAL PENDING`

Không có wire-breaking change trong delta Day 38. Hai surface Vet hiện có phải giữ compatibility shim; Rescue privacy/contact/outbox đã có code và test kỹ thuật nhưng các quyết định Product/BA vẫn phải được phê duyệt trước G5A.

## Findings

| ID | Surface | Current -> target | Classification | Affected consumers | Required mitigation | Proof/test |
|---|---|---|---|---|---|---|
| `COMPAT-001` | Vet identifier | `id` -> `vetId` | Breaking if immediate | Backend Vet tests; Flutter `VetSummary`/`VetDetail`; navigation dùng `.id` | Dual-emit `id` + `vetId`; migrate parser và callers trước khi remove alias | Day 22-26 contract + mobile regression tests |
| `COMPAT-002` | List envelope | `pagination` -> `pageInfo` | Risky | Flutter Vet list/review pagination parser | Giữ `pagination` alias; chuyển parser sang `pageInfo`; test both during transition | Vet route + model parser tests |
| `COMPAT-003` | Rescue read auth | Artifact cũ `required` -> public list/detail với optional bearer | Compatible với runtime hiện hành; cần Product/BA chốt | Backend Rescue và mobile Phase 2 tương lai | Public serializer loại exact location, house number, phone; discussion/write vẫn authenticated | Day 34-38 privacy/route tests; `G5A-DEC-AUTH-01` |
| `COMPAT-004` | Rescue public location | Rounding 3 chữ số -> tâm cell xác định `0.003°`, bound chính sách 500 m | Risky semantic clarification; wire-compatible | Map/list/detail consumer | Không được hiểu radius là minimum displacement; giữ field/type; test dateline/bound/redaction | `rescue.location-privacy.test.ts`; `G5A-DEC-PRIVACY-01` |
| `COMPAT-005` | Rescue contact | Draft SRS đề cập `contactChannel`; live public DTO không có | Compatible scope narrowing | Phase 2 UI/contact flow | Không tự thêm private contact field/CTA; deferred đến contract riêng | `day38.rescue.contract.test.ts`; `G5A-DEC-CONTACT-01` |
| `COMPAT-006` | Rescue outbox | Atomic producer có sẵn; chưa có consumer | Scope clarification | Notification worker/operations | Chỉ claim producer-only; không claim delivery/retry/acknowledgement | Repository/DB tests; `G5A-DEC-OUTBOX-01` |

## Checked dimensions

- Endpoint/method/path uniqueness: contract test.
- Auth/permission changes: endpoint matrix và Impact Matrix.
- Required fields/types/defaults: DTO/model type coverage test.
- Status codes: endpoint-level `successStatus`.
- Error shape: giữ `{ success:false, error:{code,message,field?,details?}, requestId }`.
- Pagination/order: opaque cursor; compatibility alias cho Vet.
- Side effects/invalidation: khai báo trên 24/24 endpoint.
- Versioning/concurrency: `expectedVersion` cho mutable resource.
- Idempotency: header/key scope/replay/conflict semantics được khóa.

## Stop conditions

- Không merge đổi `id` hoặc `pagination` nếu mobile parser chưa hỗ trợ target và compatibility test chưa pass.
- Không mở public Rescue route nếu serializer privacy test chưa chứng minh forbidden fields không xuất hiện.
- Không triển khai Phase 2 route dựa trên process-local transient store.
- Không ký G5A khi bốn decision `AUTH/PRIVACY/CONTACT/OUTBOX` chưa có Product/BA approval reference.
