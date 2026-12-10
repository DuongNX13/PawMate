# D143: diễn tập runtime trên môi trường dùng xong bỏ (10/12/2026)

Kết quả: PASS (chốt 10/12/2026, 16:45). Diễn tập trên CI đạt 22/22. Bằng chứng production đọc trên dashboard Render cùng ngày, xem mục "Production trên Render".

DEC-06: không staging, production chỉ đọc. Thay staging bằng stack dùng xong bỏ trên GitHub Actions (Postgres, Redis, image backend thật chạy `NODE_ENV=production`, secret tạo ngẫu nhiên mỗi lần chạy, Supabase trỏ địa chỉ không tồn tại). Script `scripts/ops/d143-runtime-drill.sh`, workflow `.github/workflows/d143-runtime-drill.yml`. Không gọi production hay provider trả phí.

## Thay đổi đã merge
| PR | Nội dung |
|---|---|
| [#30](https://github.com/DuongNX13/PawMate/pull/30) | 5 header bảo mật; container chạy user `node` |
| [#31](https://github.com/DuongNX13/PawMate/pull/31) | Node 20 lên 22 (CI và Dockerfile) |
| [#32](https://github.com/DuongNX13/PawMate/pull/32) | Workflow diễn tập; sửa lỗi log lộ GPS |
| [#33](https://github.com/DuongNX13/PawMate/pull/33) | Ghi uid và bản Node lúc khởi động; 637 test pass |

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

## Production trên Render (dashboard, chủ repo mở, Claude đọc)
- Bản đang chạy: deploy PR #33 (`00b55a7`), trước đó `f462215` Live.
- Runtime: Render chạy runtime Node gốc theo `render.yaml` (`runtime: node`), không build `backend/Dockerfile`. Vì vậy PR #30 (USER node) và #31 (image Node 22) chỉ áp dụng cho image Docker, không áp dụng production.
- Log khởi động production: `"runtimeUid":1000,"nodeVersion":"v24.14.1","msg":"runtime identity"`. Production không chạy root; Node 24.14.1 là bản mặc định Render chọn (build log: `Using Node.js version 24.14.1 (default)`).
- Quyền đọc log: workspace `aaPawMate` gói hobby, 1 thành viên.
- Log cũ: tìm `lat=` và `nearby` trong 30 ngày đều "No matching logs"; đối chứng tìm `health` trong 7 ngày ra kết quả, nên ô tìm kiếm hoạt động. Không còn log chứa GPS chính xác, không cần xóa.
- Log mới sau `f462215` không có `remotePort`, tức serializer che URL đang chạy.
- `/ready` 200 và đủ 5 header sau deploy cuối.

## Ghi chú, không chặn PASS
- Node production không được ghim: Render tự chọn bản mặc định. Muốn cố định thì thêm `engines.node` vào `backend/package.json`.
- Image Docker (Node 22, non-root) vẫn dùng cho CI và môi trường diễn tập.
