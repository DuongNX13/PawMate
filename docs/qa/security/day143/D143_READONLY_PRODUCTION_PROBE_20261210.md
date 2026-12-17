# D143: kiểm runtime production, chỉ đọc (10/12/2026)

Kết quả: PARTIAL.

DEC-06 (chủ repo chọn ngày 10/12/2026): không tạo staging. Day 143 chỉ kiểm production `https://pawmate-api-yteu.onrender.com` bằng request chỉ đọc. Không đổi cấu hình, không thử outage, không dồn tải.

## Đạt
- HTTP chuyển sang HTTPS (301). TLS 1.3, chứng chỉ hợp lệ; TLS 1.0 và 1.1 bị từ chối.
- `/health` trả `{"status":"ok"}`, `/ready` trả `{"status":"ready"}`: không lộ cấu hình, version hay stack.
- `/metrics`, `/docs`, `/debug`, `/.env` trả 404.
- Lỗi 404 và JSON sai chỉ trả message chung kèm `requestId`, không có stack hay đường dẫn file.
- Origin lạ (`https://evil.example`) không nhận header `Access-Control-Allow-*`.
- Repo: `bodyLimit` 1 MB, logger che tham số vị trí trong URL (`logger-options.ts`).

## Chưa đạt
- Không có `Strict-Transport-Security`, `X-Content-Type-Options`, `X-Frame-Options`, `Content-Security-Policy`. Đề xuất: thêm `@fastify/helmet` (API trả JSON nên CSP tối thiểu `default-src 'none'`).
- `backend/Dockerfile` không có `USER`, nên container chạy root; image `node:20-alpine` (Node 20 hết hỗ trợ 30/04/2026). Cần xác minh Render đang deploy bằng Dockerfile hay runtime Node gốc.

## Chưa kiểm (cần staging hoặc quyền dashboard)
- T01 snapshot image, revision, IAM, log retention trên Render: cần đăng nhập dashboard Render.
- T05 / V04: outage, quota, rollback. Không chạy trên production theo DEC-06.
- V02 rate limit với header `X-Forwarded-For` giả: chỉ gửi 3 request (đều 401), không đủ để kết luận và không dồn tải production.
- V03 sentinel trong log: cần đọc log Render.
