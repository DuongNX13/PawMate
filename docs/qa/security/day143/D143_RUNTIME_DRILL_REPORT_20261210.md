# D143: diễn tập runtime trên môi trường dùng xong bỏ (10/12/2026)

Kết quả: PARTIAL. Các task và kiểm chứng làm được trên CI đều đạt (22/22). Còn một việc cần chủ repo: đọc quyền truy cập và thời gian lưu log trên Render, rồi xử lý log cũ có thể chứa GPS chính xác.

DEC-06: không staging, production chỉ đọc. Thay staging bằng stack dùng xong bỏ trên GitHub Actions (Postgres, Redis, image backend thật chạy `NODE_ENV=production`, secret tạo ngẫu nhiên mỗi lần chạy, Supabase trỏ địa chỉ không tồn tại). Script `scripts/ops/d143-runtime-drill.sh`, workflow `.github/workflows/d143-runtime-drill.yml`. Không gọi production hay provider trả phí.

## Thay đổi đã merge
| PR | Nội dung |
|---|---|
| [#30](https://github.com/DuongNX13/PawMate/pull/30) | 5 header bảo mật; container chạy user `node` |
| [#31](https://github.com/DuongNX13/PawMate/pull/31) | Node 20 lên 22 (CI và Dockerfile) |
| [#32](https://github.com/DuongNX13/PawMate/pull/32) | Workflow diễn tập; sửa lỗi log lộ GPS |

## Lỗi tìm ra: log production ghi tọa độ chính xác
- Lần chạy đầu: `FAIL V03 exact latitude in logs`. Log container có `"url":"/vets/nearby?lat=10.7769123&lng=106.7009123"`.
- Nguyên nhân: `backend/src/index.ts` tự tạo logger, không dùng `createLoggerOptions` của Day 140. Bộ lọc chỉ chạy trong test, chưa từng chạy ở production.
- RED: `tests/day143.entrypoint-log-redaction.test.ts` fail trên code cũ (serializer `undefined`). GREEN sau khi `index.ts` dùng `createLoggerOptions`. `day137.entrypoint-contracts` cập nhật để chấp nhận serializer.
- Bộ test backend: 636 pass, 10 skip (skip có sẵn, không tính pass). Lint và typecheck sạch.
- Hệ quả: log Render trước commit `f462215` có thể chứa GPS chính xác của người dùng `/vets/nearby`, `/rescue/cases`, `/adoption/listings`.

## Kết quả diễn tập (lần chạy cuối, 0 failure)
| ID | Kiểm | Kết quả |
|---|---|---|
| V01 | uid trong container | 1000, không phải root |
| V01 | ghi `/app` / ghi `/app/storage` | bị chặn / được phép |
| V01 | Node trong image | v22.24.0 |
| V02 | login lần 11 cùng tài khoản, đổi `X-Forwarded-For` mỗi lần | 429; header giả không vượt quota |
| V03 | sentinel ở token, cookie, mật khẩu, body hỏng | không có trong log |
| V03 | GPS trong query | đã che |
| V03 | body JSON hỏng | lỗi không có stack hay đường dẫn |
| V04 | tắt Postgres | `/ready` 503, `/health` 200, không crash loop; hồi phục 2 giây |
| V04 | tắt Redis | `/ready` 503, process sống; hồi phục ngay |
| V04 | login khi Redis (kho quota) chết | 503, chặn chứ không bỏ qua quota |
| V04 | rollback image Node 20 rồi roll-forward Node 22 | cả hai ready trong 2 giây; đọc lại đủ 5 header |
| Dọn dẹp | container còn lại | 0 |

Container chạy với giới hạn 512 MB RAM, 256 process. Evidence: artifact `d143-runtime-drill-evidence` (verdicts, log backend, trạng thái quota) của workflow D143 Runtime Drill trên PR #32, lưu 30 ngày.

## Production sau merge #32
- `/ready`: 15/16 lần lấy mẫu trả 200 trong 8 phút. Lần đầu (15:32:47) quá thời gian 10 giây, ngay lúc bắt đầu deploy; 5 lần kiểm lại sau đó đều 200.
- Đủ 5 header bảo mật.
- Chưa thấy trực tiếp revision đang chạy: `/health` không trả version.

## Còn mở (cần chủ repo)
1. Dashboard Render: xem ai có quyền đọc log, log giữ bao lâu, và revision đang chạy có phải `f462215`.
2. Log cũ có GPS chính xác: nếu còn trong thời gian lưu thì quyết định xóa hay để tự hết hạn. Không tự xóa vì đây là dữ liệu production.

Khi hai việc trên có bằng chứng, D143 đủ điều kiện PASS.
