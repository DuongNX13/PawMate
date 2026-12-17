# Day 135 Security Report — Authorization and API Validation

## Kết luận

Day 135 đạt **PASS** trên source fingerprint
`4736b5b96ea42d81a1962fa3f63080b061298e223f3e6280bdbac48f1809089e`.
Toàn bộ 65 route hiện hành được ánh xạ đúng một lần trong authorization/input/state/output
matrix và đều có fresh execution result PASS. Bốn oracle `D135-V01` đến `D135-V04`
đều PASS, không có required Day 135 test bị skip.

Kết quả này chỉ đóng phạm vi API/application authorization của Day 135. Direct database
roles, RLS/Storage effective grants, migration/rollback và persistence cross-role vẫn thuộc
Day 136–137 và không được suy diễn là đã PASS từ báo cáo này.

## Phạm vi và denominator

- Dependency: `D134-SECURITY-EXIT-20260928` PASS, SHA-256
  `516b670eb503d5394d08313069f4af283100718bb4d4beeeff179c7a999aa87c`.
- Entry gate: `D135-ENTRY-20260928` PASS, SHA-256
  `8c1bbd189940518a9ae608dee13d8106efbc18250c308d7e7e12afa33d444089`.
- 63 route canonical Day 130 + 2 route supplement hợp lệ = 65 route hiện hành.
- 28 Prisma model được giữ trong denominator để phục vụ traceability sang Day 136.
- Không thêm, xóa hoặc đổi method/path route production trong Day 135.
- Không thay Prisma schema/migration, dependency/lockfile, cloud control plane hoặc dữ liệu
  người dùng thật trong lane này.

## Lỗi đã xác nhận và sửa

### 1. Reminder HTTP trigger vượt phạm vi người dùng

`POST /notifications/process-due-reminders` trước đây cho bearer thông thường kích hoạt
xử lý reminder của mọi người dùng. HTTP path hiện chỉ xử lý reminder thuộc caller đã xác
minh; worker/CLI nội bộ vẫn giữ hành vi global theo đúng vai trò.

- RED counterfactual: khôi phục global HTTP trigger làm test fail (expected `1`, actual `2`).
- GREEN: owner trigger không làm thay đổi reminder của user khác.
- Oracle liên quan: `D135-V01`, `D135-V03`.

### 2. Rescue chỉ flag-off ở Flutter, direct API vẫn truy cập được

Backend nay enforce `rescueBrowse`/`rescueCreate` fail-closed. Production mặc định
`false/false`; development/test giữ enabled để không làm sai contract test cũ;
`rescueCreate` bị ép false khi `rescueBrowse` false. Shared `adoption_chat` media vẫn hoạt
động, còn Rescue media bị chặn theo purpose khi create bị tắt.

- RED trực tiếp: API trả `200` trong trạng thái đáng lẽ unavailable.
- RED controlled mutation: bỏ browse guard khiến regression test fail.
- GREEN: toàn bộ route Rescue bị chặn trước auth/quota/service side effect khi flag-off,
  và enabled-flow vẫn qua.
- Oracle liên quan: `D135-V03`.

### 3. Mass assignment và ownership

Test mới xác minh `userId`, `ownerUserId`, `createdByUserId` và `status` do caller chèn
không thể thay đổi identity/state server-side. Pet, health record và reminder lấy owner từ
verified bearer hoặc persisted parent resource; outsider không đọc được pet của user khác.

## Kết quả oracle

| Oracle | Kết quả | Bằng chứng chính |
|---|---|---|
| D135-V01 | PASS | 65/65 route PASS; cross-user/owner/participant negative tests; reminder HTTP scope fix |
| D135-V02 | PASS | DTO/input validation và mass-assignment test; caller-supplied owner/role/status không escalation |
| D135-V03 | PASS | Closed/state/idempotency coverage; backend Rescue flag-off RED/GREEN |
| D135-V04 | PASS | Response/error field policies; private media tests; SSRF applicability audit |

SSRF được đánh dấu **N/A** cho Day 135 vì không route nào trong inventory nhận outbound
destination do caller kiểm soát. Provider/Storage hosts là configuration, không được lấy từ
URL trong request. Vì vậy báo cáo không tuyên bố đã chạy SSRF private-IP/redirect tests trên
một surface không tồn tại.

## Fresh execution trên source cuối

- Prisma validate: PASS.
- Backend lint: PASS.
- Backend build: PASS.
- Focused security: 24/24 suite, 194/194 test PASS, 0 skip.
- Full backend: 53 suite, 443 test PASS.
- Coverage: statements 82.98%, branches 68.25%, functions 87.57%, lines 83.03%.
- Production dependency audit: 0 vulnerability ở mọi severity.
- Flutter analyze: PASS, không có issue.
- Mobile API/router/feature-flag/notification/auth/adoption compatibility: 97 test PASS.

Full backend suite có 4 conditional database-integration suite (10 test) không chạy vì
không có database fixture trong lane local này:

- `day70.prisma-transaction.integration.test.ts`
- `rescue.day36.persistence.integration.test.ts`
- `rescue.persistence.integration.test.ts`
- `rescue.read.persistence.integration.test.ts`

Các test này không được tính làm bằng chứng Day 135; `requiredDay135Skipped = 0`. Chúng
được chuyển rõ sang Day 136–137, nơi có disposable PostgreSQL/Storage và direct-role proof.

## Evidence integrity và cleanup

- Acceptance validator: PASS.
- Cleanup/provenance validator: PASS.
- Validator self-tests: positive fixture PASS; các negative fixture thiếu route, required
  skip, thiếu RED proof, stale hash, cloud mutation, secret scan thiếu và gate drift đều bị
  từ chối.
- Evidence secret scan: PASS.
- Cloud mutation: 0; runtime process started: 0; fixture row/object created: 0.
- D130 exit, D134 exit và D135 entry hashes được đọc lại, đều ổn định.
- Run `closure-20260928-r1` được giữ làm first-failure: harness gọi `npm.cmd` trực tiếp từ
  Node và nhận exit null. Đây là test defect, không được dùng làm PASS.

LSP TypeScript không có trên máy thực thi và không được cài thêm. Vì vậy không có claim LSP;
static proof của lane là `tsc` qua backend build, ESLint và executable tests nêu trên.

## Residual risk và bước kế tiếp

- RLS/Storage effective grants, direct anon/auth/runtime/worker role, DB migration rollback,
  real transaction/outbox/Redis TTL vẫn chưa được Day 135 chứng minh.
- Bốn conditional DB suites phải chạy bằng fixture thật ở Day 136–137.
- Source SQL/migration không tự chứng minh policy đã áp dụng trên Supabase target.

Sau khi exit gate Day 135 và validator riêng đều PASS, Day 136 chỉ ở trạng thái
`ELIGIBLE_FOR_ENTRY_CHECK_NOT_STARTED`. Entry Day 136 cần xác minh disposable target,
role fixtures và quyền migration riêng trước mọi thay đổi DB/Storage.

