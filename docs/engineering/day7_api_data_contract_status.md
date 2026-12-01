# Day 7 - API/Data Contract Status

- Ngày: `2026-07-13`
- Trạng thái: `PASS`
- Gate tiếp theo: Day 8 - Navigation, state, permission và traceability lock

## Phạm vi đã đóng

- Khóa public/auth read cho Vet, Rescue và Adoption.
- Khóa canonical IDs, gồm `listingId` cho Adoption.
- Khóa 24 endpoint với auth, input, output, status, errors, side effects, invalidation và idempotency mode.
- Định nghĩa 39 DTO, 22 model và 9 request example có kiểm tra cấu trúc.
- Khóa pagination/filter/sort, error envelope, concurrency/version, media/storage và location privacy.
- Loại hướng triển khai production bằng process-local transient store trước migration.
- Ghi rõ migration guard cho Vet `id -> vetId` và `pagination -> pageInfo`.

## Phạm vi chưa được hiểu là hoàn thành

- Chưa có Prisma schema/migration/service/route cho Rescue, Adoption, Chat, Preferences hoặc Privacy.
- Chưa triển khai UI Phase 2.
- State ownership, permission matrix và traceability xuyên 32 màn thuộc Day 8.
- Figma live metadata thuộc Day 9; blocker plugin không ảnh hưởng Day 7.

## Artifacts

- [API contract cho dev/QA](../architecture/pawmate_api_contract_v1.md)
- [Machine-readable API contract](../architecture/pawmate_api_contract_v1.json)
- [Compatibility change report](../architecture/pawmate_api_contract_change_report_v1.md)
- [Phase 2 route/data contract](phase2_route_data_contract.json)
- [Contract tests](../../backend/tests/phase2.contract.test.ts)
- [Deterministic contract QA](../../temp/proof/day7_20260713/day7_contract_qa.json)

## Verification

| Gate | Kết quả | Evidence |
|---|---|---|
| Focused contract test | PASS - 9/9 | [Log](../../temp/proof/day7_20260713/phase2_contract_test.log) |
| Full backend regression | PASS - 16 suites / 79 tests | [Log](../../temp/proof/day7_20260713/backend_full_test.log) |
| TypeScript build | PASS | [Log](../../temp/proof/day7_20260713/backend_build.log) |
| ESLint | PASS - 0 error | [Log](../../temp/proof/day7_20260713/backend_lint.log) |
| Contract/link/schema QA | PASS - 11/11 checks | [Report](../../temp/proof/day7_20260713/day7_contract_qa.json) |
| Production dependency audit | PASS - 0 vulnerability | [Log](../../temp/proof/day7_20260713/backend_npm_audit.log) |
| Coverage | 83.82% statements, 83.64% lines, 87.2% functions, 63.53% branches | [Log](../../temp/proof/day7_20260713/backend_coverage.log) |
| Vietnamese document mechanical QA | PASS - 0 finding trên hai tài liệu kiến trúc | `check_document.mjs --fail-on minor` |

## Blocker đã xử lý

`npm audit` ban đầu báo một lỗ hổng `high` ở `ws@8.20.0`, được kéo vào qua `@supabase/realtime-js`. Bản vá thêm override hẹp `ws@8.21.0`; probe trên bản sao lockfile xác nhận chỉ package này thay đổi. Sau `npm ci`, dependency tree là Supabase `2.102.1` và `ws@8.21.0 overridden`; audit, test, build và lint đều pass.

`npm ci --ignore-scripts` không sinh Prisma Client, nên lần test ngay sau đó thất bại ở bước module load. Chạy `npx prisma generate` khôi phục generated client; lần test cuối pass 79/79. Lỗi trung gian không được dùng làm bằng chứng hoàn tất.

## Residual quality debt

Branch coverage toàn backend hiện là `63.53%`, thấp hơn mục tiêu tham chiếu 80%. Day 7 không thêm production branch và contract test đã phủ toàn bộ invariant mới, nên khoản này không chặn contract sign-off; mỗi vertical slice sau phải tăng coverage ở module được sửa và không làm tỷ lệ giảm.

## Sign-off

Day 7 đủ điều kiện `PASS`. Day 3 được đóng phần API/data contract nhưng vẫn `PARTIAL` cho đến Day 8. Day 5B được khóa contract, còn production backend vẫn chuyển sang Day 34 trở đi.

