# D147 — Full security regression và sign-off (11/12/2026)

**Kết luận:** CHƯA SIGN-OFF. Lỗi Medium D147-F01 đã sửa, merge (PR #40, `efbfd4f`) và deploy. Còn 3 điều kiện chặn ở mục 4.

## 1. Bản chốt (T01)
- Source: `main` @ `5e7f142` (sau PR #39). Production Render đang chạy `f077048`; khác `5e7f142` chỉ ở `render.yaml` và script/workflow ops, không đổi backend.
- Sau khi merge PR #40, bản chốt mới là SHA merge của PR #40. Mọi green ở mục 2 phải chạy lại trên SHA đó (đã chạy trước trên nhánh PR, xem mục 3).

## 2. Kết quả trên `5e7f142` (T02, T03, V01, V02)
| Gate | Run | Kết quả |
|---|---|---|
| CI (backend lint/test/prisma, mobile analyze/test/build, gate self-test, workflow policy) | 48732904355 | PASS |
| CodeQL | 48732904325 | PASS |
| Supply chain (SBOM, secret scan) | 48732904230 | PASS |
| Compose smoke | 48732904316 | PASS |
| D145 pentest (auth, BOLA, mass assignment, input abuse) | 48748141470 | PASS, 0 lỗi |
| D146 rotation, restore, incident | 48748146545 | PASS, 0 lỗi |
| D144 Android release artifact | 48748154300 | Lần 1 lỗi mạng (Maven 429); chạy lại PASS |
| D143 outage, quota, redaction, rollback | 48748150541 | **FAIL 1**: login treo >10s khi Redis dừng |

## 3. Phát hiện mới
**D147-F01 (Medium, availability):** khi Redis dừng, `POST /auth/login` treo đến khi client hết thời gian (curl trả 000) thay vì từ chối ngay. Không cấp token, nên không lộ quyền; nhưng kẻ tấn công có thể giữ kết nối mở khi Redis gặp sự cố.
- Nguyên nhân: ioredis xếp hàng lệnh lúc đang kết nối lại; quota store không có hạn chót.
- Sửa: mọi lệnh Redis của quota store có hạn 2 giây, quá hạn ném `QuotaStoreUnavailableError` (đường fail-closed sẵn có). TDD: test đỏ trước, xanh sau.
- Bằng chứng: PR #40, toàn bộ check xanh (gồm D145 pentest); D143 chạy trên nhánh sửa (48749534994): login lúc Redis dừng trả **503**, 0 lỗi.
- Ghi chú: D143 trên `14784c3` từng PASS, nên lỗi này phụ thuộc thời điểm (flaky), không phải hồi quy do D145/D146.

## 4. Điều kiện còn chặn sign-off (T04, T05, V04)
1. ~~Merge PR #40 và deploy~~ XONG: Render "Deploy live for efbfd4f" lúc 16:07; production `/ready` 200 trên 47/47 mẫu (17 trong lúc chờ + 30 mẫu trong 10 phút sau deploy). D143 (48750943176) và D145 (48750948339) chạy lại trên `efbfd4f`: PASS, 0 lỗi. Bản chốt mới: `efbfd4f`.
2. iOS: chưa có Apple Developer nên chưa có bản ký iOS (D144 BLOCKED). Sign-off chỉ được áp dụng cho Android + backend.
3. **Backup DB production: KHÔNG ĐẠT RPO 24h.** DB production là Supabase project `qeoowayxfqyhfcgnrfnv` (Render `DATABASE_URL` dùng Session Pooler của project này). Organization đang ở gói **Free** (Supabase MCP `get_organization`, 11/12/2026). Theo tài liệu Supabase "Database Backups", chỉ gói Pro trở lên có backup tự động hằng ngày; gói Free được khuyên tự `db dump`. Hiện không có bằng chứng nào về một bản dump định kỳ. Cần chọn: nâng Pro, hoặc lập dump hằng ngày ra nơi lưu riêng có mã hóa.
4. Chữ ký thật của Tech lead, QA, PO. Agent không ký thay.

## 5. Phần chưa làm theo roadmap
- V03 (validator acceptance fail-closed) chưa có công cụ tự động; chưa chạy.
- Regression UI/accessibility 32 flow không chạy lại; không có thay đổi mobile kể từ D144 (CI mobile xanh).
