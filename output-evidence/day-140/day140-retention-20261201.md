# Day 140 - Retention theo DEC-04 (01/12/2026)

## Quyết định
DEC-04 đã duyệt qua chat 01/12/2026: docs/qa/security/day140/DEC04_RETENTION_PROPOSAL_20261201.md. Email hỗ trợ dữ liệu: duongngo0708@gmail.com.

## Đã làm (backend, chưa commit theo quy ước repo chính)
- src/jobs/data-retention-job.ts: 6 luật (draft Rescue 30 ngày, vị trí chính xác ca đã tìm thấy/đã xóa 30 ngày, phiên hết hạn 30 ngày, idempotency hết hạn, upload dở 24 giờ, media xóa mềm 30 ngày). Mặc định dry run; xóa file trước, file lỗi thì giữ dòng để chạy lại.
- src/jobs/prisma-retention-store.ts: truy vấn và xóa theo từng luật. Xóa vị trí chính xác đồng thời xóa tọa độ trong draft nguồn của ca (cùng transaction).
- src/jobs/run-data-retention.ts + `npm run retention:run` (dry run), `-- --execute` mới xóa, `--limit=` 1..1000.
- Xóa/xuất tài khoản: không có trong v1, hỗ trợ thủ công qua email (DEC-04).

## Kiểm
- tests/day140-data-retention.test.ts 6/6: thời hạn, dry run không xóa, chạy hai lần không xóa thêm, lỗi storage giữ dòng, giới hạn batch, tham số CLI.
- Toàn bộ backend 622 pass, 10 skip. tsc, eslint sạch trên file mới.
- Production (Supabase qeoowayxfqyhfcgnrfnv), chỉ đọc: cả 6 luật đếm 0 dòng; bảng sessions có 0 dòng.

## Chưa làm
- D140-T02: rà soát GPS/liên hệ chính xác ở mọi kênh output (DTO, push, log).
- D140-T05: consent version/revoke.
- Chưa có test Prisma với DB thật cho từng câu xóa; chưa deploy, chưa lên lịch chạy định kỳ.
