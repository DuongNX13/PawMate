# Day 136 — Kết quả tiếp tục ngày 01-10-2026

## Kết luận

**Day 136 vẫn BLOCKED, Day 137 chưa mở.** Blocker cũ về SET ROLE đã được giải
quyết; kiểm tra đầy đủ phát hiện một lỗi default ACL cần patch bổ sung. Không
phải TalkBack/GPS hay lỗi của Day103.

## Đã đạt

| Nhóm | Bằng chứng / kết quả |
|---|---|
| Cloud quyền ứng dụng | 672/672 DML control: 28 bảng × 6 effective role × 4 operation; SQLSTATE và affected row được lưu từng control |
| Metadata độc lập | 672 table/column privilege khớp; 28/28 bảng bật RLS; 3 app role không elevated; current RPC EXECUTE bị chặn |
| DDL/worker chain | 9/9 representative probes PASS; scheduler NOINHERIT, explicit SET ROLE worker hoạt động |
| RLS/rollback | Clone r22 PASS 30 checks, policy omission RED/GREEN; data/grant/global ACL fingerprint khớp; immediate rollback patch bổ sung PASS |
| PostgreSQL thật | 4 conditional suite / 10 test PASS, không skip trong run DB4 |
| Redis thật | quota/session PASS, DBSIZE=0, process/port dọn sạch |
| Storage thật | 9 contract/access checks PASS; 2 object và 2 Auth user tổng hợp đã xóa/readback denied |
| Regression hiện tại | Build/lint/audit/full test exit0; 53 suite / 443 test PASS; audit 0 vulnerability |
| Coverage fresh | Statements 82.98%, branches 68.25%, functions 87.57%, lines 83.03%; tính từ coverage-final.json của lượt hiện tại |
| Source / cleanup | D135 baseline 1105/1105 file không đổi; membership cloud đã rollback; cleanup validator 5/5 PASS |

10 conditional skip trong full regression không được tính PASS; bốn DB suite
đã chạy riêng trên PostgreSQL thật. Test harness có chín self-test và controlled
mutation RED exit1 → GREEN exit0 cho future-default acceptance guard.

## Failure và correction được giữ

Inventory lượt đầu kỳ vọng scheduler tự kế thừa quyền worker. Cloud metadata
chứng minh scheduler là NOINHERIT, nên expectation đó sai. Một correction sửa
clone/oracle theo metadata; không thay quyền cloud. Failure SQL/AX/PNG và readback
rollback được giữ nguyên. Lượt cuối full matrix PASS 672/672.

## Blocker mới đã xác nhận

`D136_FUTURE_FUNCTION_PUBLIC_EXECUTE_EXPOSED`:

- Migration gỡ EXECUTE của function **hiện có** đúng, nhưng `ALTER DEFAULT
  PRIVILEGES ... IN SCHEMA public REVOKE ... FROM PUBLIC` không gỡ global
  EXECUTE mặc định cho function **tạo sau này**.
- Clone r20 tạo RPC vô hại và fail đúng oracle, exit1. Cloud metadata owner
  postgres vẫn có `global_public_execute=true`; không tạo RPC probe trên cloud.
- Theo [PostgreSQL ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/current/sql-alterdefaultprivileges.html),
  per-schema defaults chỉ bổ sung quyền, không loại quyền cấp toàn cục.

## Patch sẵn sàng, chưa chạy cloud

- Forward: `backend/prisma/sql/day136_future_function_default_patch.sql`.
- Rollback: `backend/prisma/sql/day136_future_function_default_rollback.sql`.
- Clone r22 chứng minh future RPC bị chặn cho sáu role, patch/rollback đều exit0;
  implicit global ACL row được khôi phục đúng trước khi restore toàn clone.
- Cần quyền mới vì thay default cho **mọi future function do postgres tạo trong
  database**, không chỉ public. Function hiện có, dữ liệu ứng dụng, bucket,
  credential, API/router/flags không thay đổi. Async approval đã gửi một lần.
- Global ACL baseline fingerprint: `21d55db472f7961945b974ddb3a2fed7`.

## Acceptance và giới hạn

Acceptance validator hiện 12/13 đạt, cố ý giữ BLOCKED ở future-function control;
cleanup validator PASS riêng. Bản patch mới chỉ được kiểm chứng local, không
được coi là cloud fix. Không tuyên bố backend/worker deployed dùng credential
mới; actual deployment/TLS/runtime proof thuộc D143. LSP unavailable; CLI parser,
executable tests và build/lint là bằng chứng được dùng.

Raw evidence: `output-evidence/security/day136/cloud-closure-20261001-r1/`;
`coverage-summary.json` legacy không được Jest default reporter ghi lại; bản
legacy được giữ dưới tên `coverage-summary-stale-excluded.json` và bị loại khỏi
coverage proof. Summary mới lấy từ coverage-final.json và khớp bảng All files.

RED: `d136-future-defaults-20261001-r20`; GREEN/rollback: `...-r22`.
Sau approval: chạy exact patch một lần, fresh readback mới (không ghi đè lịch sử),
validator PASS và cleanup/hash ổn định rồi mới đóng Day136/mở entry Day137.
