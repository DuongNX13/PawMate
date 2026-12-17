# Day 136 — Security exit, 01-10-2026

## Kết luận

**PASS. Không còn blocker trong scope Day136.** Additive patch đã chạy một lần
trên project `qeoowayxfqyhfcgnrfnv`, executor/owner `postgres`. Global default
PUBLIC EXECUTE của future function đã bị gỡ; effective ACL chỉ còn owner.
Day137 đủ điều kiện entry check, chưa được tính là đã triển khai hoặc PASS.

## Blocker đã đóng

Migration cũ gỡ EXECUTE hiện có nhưng per-schema default không gỡ implicit global
PUBLIC EXECUTE. Counterfactual clone r20 fail đúng oracle; clone r22 PASS30, gồm
future function deny, immediate rollback và exact data/grant/global ACL restore.
Owner xác nhận tiếp tục sau khi được giải thích rõ delta tác động mọi future
function của postgres, kể cả ngoài public. Ledger ghi deviation trước execution.

Patch giữ lock timeout5s/statement timeout30s, đã khóa SHA-256
`7d73bad02895810b68e5fe35ae339559530379072b042fb8d5a2db7c2d924b24`.
Cloud trả `DAY136_FUTURE_FUNCTION_DEFAULT_PATCH_PASS`. Readback độc lập trả
`SAFE_DEFAULT`, ACL `{postgres=X/postgres}`; fingerprint sau sửa
`9238a5e850ffc3b1187f7b977f7c91a6`. Không thay function hiện có, application row,
bucket/policy, credential, API, router hoặc flag.

## Coverage và bằng chứng

| Control | Actual / oracle |
|---|---|
| D136-V01 | Full cloud DML matrix 672/672: 28 bảng × 6 role × 4 operation; SQLSTATE và affected row0. Storage9 control với anon/A/B và privileged positive; 2 user/2 object tổng hợp đã xóa/readback denied |
| D136-V02 | 9/9 direct DDL/worker chain; runtime CREATE/TRUNCATE và forbidden RPC/sequence bị chặn; scheduler NOINHERIT và explicit SET ROLE worker |
| D136-V03 | Clone30 check: forward, future defaults, immediate rollback, RLS omission RED/GREEN, exact snapshot/grant/default restore; cloud postflight 28/28 RLS |
| D136-V04 | PostgreSQL thật4 suite/10 test, không required skip; real Redis quota/session PASS, DBSIZE0 và owned process/port cleanup |
| Final delta | 672 table/column privilege,5 current functions, roles, membership, RLS và Storage khớp baseline; chỉ future default thay đổi |
| Acceptance | 23/23 check PASS; cleanup7/7 PASS; original1105 source và246 historical artifact không đổi |
| Harness | 20/20 Node self-test; isolated guard omission RED exit1 → canonical GREEN exit0; negative fixtures không được tính cloud proof |

Full matrix/DB/Redis/Storage proof đã chạy trước additive delta được reuse có
kiểm soát: source1105/1105 và toàn metadata quyền hiện có không thay đổi. Không
claim đã chạy lại672 DML sau patch. Future-default proof gồm cloud metadata
độc lập trên owner thật và harmless future-function execution test trên clone.
Không tạo RPC probe tồn lưu trên cloud.

Backend regression hiện có cùng source: build/lint/audit/full test exit0,
53 suite/443 test PASS;10 conditional skip trong full Jest không được tính PASS,
đã chạy riêng cả4 suite/10 test trên PostgreSQL thật. Production audit0.
Coverage fresh từ coverage-final.json: statements82.98%, branches68.25%,
functions87.57%, lines83.03%; loại legacy summary không được reporter refresh.

## Artifact và rollback

- Final pack: `output-evidence/security/day136/cloud-final-20261001-r2/`.
- Gate: `docs/management/gates/D136-SECURITY-EXIT-20261001.json`.
- Historical pack: `cloud-closure-20261001-r1` giữ nguyên BLOCKED/first failure.
- Forward và exact rollback: `backend/prisma/sql/day136_future_function_default_patch.sql`
  và `day136_future_function_default_rollback.sql`; rollback SHA-256
  `0232a355ecc7be5f10f499970cdc6cac07d04e7e4fa24c0d5d01b409170354ca`.
- Không rollback trên cloud sau PASS; clone đã chứng minh rollback exact. Nếu
  global ACL drift sau này, rollback fail closed, không ghi đè grant khác.
- Validator final tách acceptance, cleanup và freeze. Hash/byte count được đọc
  lại sau khi writers kết thúc; không upload raw evidence.

## Giới hạn và handoff

- PASS này là DB/RLS/Storage lane, không phải chứng nhận toàn app đã an toàn.
- Không chứng minh deployed backend/worker dùng credential least-privilege hoặc
  production Redis ACL/TLS; actual deployment hardening thuộc Day143.
- Function do postgres tạo sau này cần explicit EXECUTE grant cho intended role
  nếu nghiệp vụ yêu cầu. Đây là secure default, không tự cấp lại PUBLIC.
- TypeScript/Biome LSP chưa cài; Node parser/executable tests và CLI build/lint
  cung cấp proof. Không cài hoặc nâng toolchain trong lane.
- Routine self-check, không claim independent human/reviewer sign-off.
- Day137 chỉ mở sau rehash gate này và khóa route/role/persistence contract mới;
  không dùng số test Day112 hoặc Day136 làm denominator Day137.

## Retrospective

Default ACL cần kiểm tra ở global và schema scope; deterministic future-function
test và validator đã bắt lỗi này. Không thêm permanent rule trùng hướng dẫn
evidence/counterfactual đang có. Giữ lịch sử failure và kiểm tra delta, không chạy
lại harness không liên quan hoặc lấy integrity PASS thay acceptance.
