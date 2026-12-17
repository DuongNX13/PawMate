# Day 128 — Non-functional FIX/RETEST và RC preparation

Ngày: 26/11/2026. Trạng thái: **PASS**, có 3 độ lệch đã ghi. Không ghi production. Bằng chứng: `output-evidence/day-128/`.

## Điều kiện PASS theo roadmap

| Điều kiện | Kết quả | Bằng chứng |
|---|---|---|
| Lệnh bắt buộc exit 0 | Đạt. Backend: tsc, lint, test có coverage (621/621, bật test DB), build, `npm audit --omit=dev`. Mobile: analyze, test kèm golden và coverage (1.634 pass, 1 skip), build APK profile | `backend-gates.txt`, `mobile-gates.txt`, các file log cùng tên |
| P0/P1 = 0 | Đạt. Day 127 không có P0/P1 | — |
| P2 có owner/quyết định | Đạt. D127-P2-001 đã sửa; không còn P2 mở | `backend-npm-audit-prod.json` |
| Manifest hợp lệ và không chứa secret | Đạt. `sha256sum -c` OK; gitleaks thư mục `day-128` 0 kết quả; không chứa chuỗi kết nối, token, `.env` | `rc-manifest.json`, `rc-manifest.json.sha256` |

## Lỗi Day 127 đã xử lý

- D127-P2-001 (audit dependency): nâng `fastify` lên ^5.12.8, `fast-uri` lên 4.2.4 (override), ép `effect` 3.22.5 (override) cho Prisma CLI. `npm audit --omit=dev`: 0 lỗi. Prisma vẫn 6.19.3, không đổi client.
- D127-P3-001 (drift báo nhầm cột generated): thêm `backend/scripts/schema-drift-check.ts`. Script đọc cột generated từ DB và chỉ bỏ qua `DROP DEFAULT` trên các cột đó. Test `tests/day128.schema-drift-check.test.ts` (4 test, đỏ trước, xanh sau). Kiểm âm tính: DB baseline chưa áp day108 báo `drift=1` (thiếu `age_months`), exit 1. Sau khi áp day108: `drift=0`, exit 0.
- D127-P3-002 (patch day108 không chạy lại được): patch dùng `ADD COLUMN IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, thêm constraint trong khối kiểm `pg_constraint`, UPDATE chỉ ghi dòng còn `NULL`. Bản cũ chạy lần 2 lỗi; bản mới chạy 4 lần liên tiếp, rollback rồi áp lại đều đạt postflight. Test contract cập nhật (đỏ với patch cũ, xanh với patch mới).
- D127-P3-003 (timeout transaction tạo nháp Rescue khi CPU bị chiếm): giữ là rủi ro đã chấp nhận, không đổi timeout. Đo lại khi máy bình thường: 5/5 lần 201, 12–16 ms.

## Lỗi có sẵn được sửa để cổng exit 0

- `flutter analyze` exit 1 vì 1 info import thừa trong `integration_test/day125_fake_api_journeys_test.dart`. Đã bỏ import (commit 36c1607).
- 4 golden D120 (P1-03, P1-11 ở 360x800 và 430x932) đỏ 0,84%. Nguyên nhân: ảnh mẫu đặt nút quay lại và tiêu đề đè lên thanh trạng thái, còn màn hiện tại nằm dưới vùng an toàn 24 px. Ảnh mẫu đã đỏ ngay tại commit tạo ra nó (ec2d22b), nên không do thay đổi sau này. Đã tạo lại 4 ảnh, mỗi ảnh một commit (d2caeed, ad292b4, 6c89ff0, 35489fb).
- Ngưỡng coverage nhánh backend 80% chỉ đạt khi bật 4 bộ test DB (`PAWMATE_RESCUE_DB_INTEGRATION=1`, `PAWMATE_DAY70_DB_INTEGRATION=1`): 80,11%. Không bật thì 76,1%. Bộ test DB cần cột `age_months`, nên phải áp patch day108 trước.

## Chạy lại số đo, bảo mật, riêng tư, dữ liệu

- Cold start, APK profile mới (sha256 `51abdbd6…`), emulator-5554, 5 lần: 1.582 / 1.285 / 1.100 / 1.196 / 1.087 ms. Trung vị 1.196 ms, tối đa 1.582 ms (ngưỡng 5.000 / 8.000).
- PSS: 139.921 KiB, khoảng 137 MiB (ngưỡng 512 MiB). Crash buffer của app: 0.
- Owner probe: token tài khoản khác đọc, sửa, xóa pet, hồ sơ sức khỏe, nhắc lịch, ảnh pet đều 404; pet còn nguyên.
- Riêng tư Rescue: tin công khai chỉ có `areaLabel`, không tọa độ, không email.
- Secret: gitleaks `backend/src`, `backend/prisma`, `output-evidence/day-128` 0 kết quả; `backend/scripts` 3 báo nhầm (chuỗi giả trong script chứng minh Redis, nhãn idempotency, mã quyết định).
- Drift: 0 (sau day108), kiểm âm tính bắt đúng lệch thật.

## RC manifest

- Mobile: nhánh `baseline/v033-v034-day122`, commit `35489fb`, tree `069b10a`, file track sạch. Chưa đẩy lên GitHub (upstream đang ở `8ae691a`).
- Backend: chưa commit theo quyết định người dùng; đóng băng bằng hash nội dung 352 file (aggregate `6eafa95a…`), không tính `node_modules`, `dist`, `coverage`, `.env*`. Phần sửa Day 128: `output-evidence/day-128/backend-day128-fix.patch` (đã kiểm `git apply -R --check`).
- Bằng chứng: 62 file Day 126–128 có sha256.
- Script dựng lại manifest: `output-evidence/day-128/rc-manifest.mjs`.

## Lỗi mới, không chặn

- D128-P3-001: `npm audit` toàn bộ (kể cả dev) còn 16 moderate trong chuỗi `jest` 30 → `glob`/`minimatch`. Chỉ ở công cụ test, không vào bản chạy. npm chỉ đề xuất hạ `jest` về 29. Owner: Engineering. Quyết định: chấp nhận cho RC, theo dõi bản vá `jest`.

## Độ lệch

1. Build APK release bị chặn có chủ đích: thiếu khóa ký release (`PAWMATE_ANDROID_*`), app không bao giờ dùng khóa debug cho release. Day 128 dùng build profile để chứng minh build được. Ký release thuộc Day 129.
2. Nguồn RC chưa đóng băng bằng commit trên GitHub: mobile có 6 commit chưa push (74d3422..35489fb); backend chưa commit. Đóng băng tạm bằng hash trong manifest.
3. Chỉ Android emulator; iOS dựa vào CI run 45785768405 (8ae691a), chưa chạy lại cho 6 commit mới (chỉ là test và ảnh golden, không đổi code app).

DB local đã khôi phục về baseline, backend đang chạy, health ok.
