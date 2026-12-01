# Day 53 — G6A Exception Reconciliation

Trạng thái: `PASS — 2/2 EXCEPTIONS RESOLVED`

## Phạm vi

Đóng hai ngoại lệ được ghi tại D53 entry mà không rebaseline, không đổi API,
schema nguồn, migration artifact hay behavior sản phẩm:

1. `D53-ENV-LOCAL-PG-01`;
2. `D53-BASELINE-FORMAT-01`.

## PostgreSQL opt-in

- Runtime: PostgreSQL portable 17.9 tại `D:\My Playground\tools\pgsql`.
- Rollback snapshot local-only:
  `output-evidence/day53/reconciliation/local-postgres/pawmate-before-day50-day51.dump`,
  SHA-256 `6BA252C1C96EFACA1F60144654BB4180F82FE2F9ECD13C134AD96490F12B89D8`.
- Day 50 preflight/patch/postflight: PASS.
- Day 51 preflight/patch/postflight: PASS.
- Đúng ba suite opt-in: 3/3 suite, 8/8 test PASS.
- Full backend có opt-in: 41/41 suite, 331/331 test PASS, 0 skip/fail.
- Cleanup: 0 test user và 0 fixture Adoption local.
- Kết thúc: PostgreSQL dừng, cổng 5432 không listener, config/hash HBA giữ nguyên.

Snapshot DB chỉ phục vụ rollback trên máy local, không nằm trong manifest chia sẻ
và không được upload vì có thể chứa dữ liệu phát triển ngoài fixture Day 53.

## Prettier allowlist

- Broad check trước sửa xác nhận đúng 12 file fail.
- Mỗi file được copy nguyên byte vào
  `output-evidence/day53/reconciliation/prettier-before/` và đối chiếu SHA-256.
- Chạy Prettier `--write` đúng 12 path, không dùng glob ghi toàn repo.
- Broad check sau sửa: PASS.
- Focused 95/95, full 331/331, build, ESLint và complexity đều PASS.
- Hai production file thay đổi chỉ do format; contract/source semantics không đổi.

## Kết luận

Hai exception ID đã hết hiệu lực. D53/G6A vẫn `PASS`; không còn known exception
liên quan local PostgreSQL hoặc backend Prettier.
