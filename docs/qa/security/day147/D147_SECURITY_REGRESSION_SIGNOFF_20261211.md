# D147 — Full security regression và sign-off (11/12/2026)

**Cập nhật mới nhất: mục 18 (22/12/2026): ĐÃ SIGN-OFF cho `b8808d5`, chưa được phát hành công khai. Các chữ ký trước không còn hiệu lực.**

**Kết luận ngày 11/12:** CHƯA SIGN-OFF. Lỗi Medium D147-F01 đã sửa, merge (PR #40, `efbfd4f`) và deploy. Còn 3 điều kiện chặn ở mục 4.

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

## 6. Cập nhật 14/12/2026: bản chốt mới `651a809`
**Kết luận:** vẫn CHƯA SIGN-OFF. Hai mục đã đóng (backup, V03); còn iOS và ba chữ ký.

- **Backup (điều kiện 3, mục 4): đã có.** DB, tài khoản đăng nhập và ảnh được mã hóa, lưu ở repo riêng tư; mỗi lần chạy đều tự khôi phục thử DB. Hướng dẫn: `D147_DB_BACKUP.md`. Chưa chứng minh: lịch 6 giờ một lần chưa tự chạy lần nào tính đến 16:55 ngày 14/12, và chưa diễn tập khôi phục lên một project Supabase thật. Chưa có hai bằng chứng này thì chưa kết luận đạt RPO 24h, RTO 1h trên production.
- **V03: xong.** PR #46. `scripts/ci/check_acceptance.py` từ chối hồ sơ thiếu case, nền tảng hoặc chữ ký, sai SHA, sai mã băm, lỗi thu thập, hoặc rủi ro chưa duyệt. 29 test chạy trong `Gate self-test`; thêm 5 ca lỗi thu thập chạy tay trên dữ liệu thật đều bị từ chối.
- **Chạy lại trên `651a809` (T02, T03):** tất cả PASS.

| Gate | Run | Kết quả |
|---|---|---|
| CI | 49258077786 | PASS |
| CodeQL | 49258077894 | PASS |
| Supply chain | 49258077953 | PASS |
| Compose smoke | 49258077874 | PASS |
| D143 outage, quota, rollback | 49258085505 | 22/22 |
| D144 APK release | 49258091040 | 10/10 |
| D145 pentest | 49258096673 | 63/63 |
| D146 rotation, restore | 49258102298 | 40/40 |

- **Production:** `backend/` và `render.yaml` không đổi so với `efbfd4f`. `/ready` trả 200; lần gọi đầu mất 28,6 giây, ba lần sau khoảng 0,3 giây. Chưa xác minh nguyên nhân lần đầu chậm.
- **Android:** dùng lại smoke D144. `mobile/` không đổi từ commit đã smoke (`413acd2`) đến `651a809`. Chưa smoke lại APK mới.
- **Chấm hồ sơ `acceptance_pack.json`:** REJECTED, 4 lý do: thiếu bằng chứng iOS; thiếu chữ ký tech-lead, qa, product-owner.

### Cách đóng Day 147
1. iOS: có bằng chứng trên bản ký, hoặc chủ dự án duyệt một rủi ro có hạn cho việc phát hành Android trước (`platforms.ios = {"waiver": "<id>"}` và một mục trong `risks`).
2. Ba vai trò ký vào `approvals` (tên, ngày, `source_sha`). Công cụ kiểm có đủ chữ ký cho đúng SHA, không chứng minh được ai là người ký.
3. Chạy lại `collect_acceptance.py` rồi `check_acceptance.py`. Thay đổi ngoài `docs/` sau `651a809` làm hồ sơ hết hiệu lực.

## 7. Cập nhật 14/12/2026, 18:10: bản chốt `aedc46d` thay `651a809`
**Kết luận:** CHƯA SIGN-OFF. Còn một lỗi phải sửa (R01), một rủi ro chờ duyệt (R02) và ba chữ ký.

- **Sửa sai mục 6:** mục 6 để trống danh sách rủi ro. Thực ra lỗi quota dùng chung đã ghi từ D144 và D145, chưa sửa. Nay ghi thành D147-R01.
- **D147-F02, đã sửa (PR #47):** server gói miễn phí ngủ khi vắng người và cần 20-50 giây để dậy; app bỏ cuộc sau 10 giây nên lượt đăng nhập đầu báo lỗi. Đây cũng là nguyên nhân `/ready` mất 28,6 giây ở mục 6. App nay chờ tối đa 60 giây. Đã thử trên APK ký thật: `D147_ANDROID_SMOKE_20261214.md`.
- **Chạy lại trên `aedc46d`:** 8/8 workflow PASS. CI 49270751104, CodeQL 49270751000, Supply chain 49270750949, Compose 49270751013, D143 49270751808 (22/22), D144 49270756660 (10/10), D145 49270761810 (63/63), D146 49270767021 (40/40).
- **D147-R01 (đề xuất mức High, người duyệt chốt mức):** production thấy mọi người dùng là `127.0.0.1`, nên hạn mức theo IP là hạn mức chung. Bất kỳ ai gửi 30 lượt đăng nhập trong 15 phút sẽ làm mọi người không đăng nhập được. Suy từ log D144 và cấu hình; chưa tấn công thử production.
  - Hướng sửa: đặt `TRUSTED_PROXY_CIDRS=127.0.0.1` trên Render rồi đọc `remoteAddress` trong log. Giá trị này là mục cuối của `X-Forwarded-For`, do proxy của Render thêm, nên người gọi không giả được. Nếu đó vẫn là IP proxy thì thêm đúng dải đó rồi đo lại. Không tin cả header, vì phần đầu do người gọi tự ghi được.
  - Cần quyền đổi biến môi trường production; chưa làm.
- **D147-R02 (đề xuất mức Medium):** chưa có iOS. Đề xuất phát hành Android trước, hạn xem lại 31/03/2027. Chưa ai duyệt.
- **Backup:** lịch tự động vẫn chưa chạy lần nào lúc 18:06.

## 8. Cập nhật 15/12/2026, 00:10: đã sửa D147-R01
**Kết luận:** CHƯA SIGN-OFF. R01 đã sửa trên production. Còn R02 chờ duyệt và ba chữ ký.

Người dùng đồng ý đổi cấu hình. Biến `TRUSTED_PROXY_CIDRS` trên Render được đặt qua ba bước, mỗi bước đo lại `remoteAddress` trong log. Code không đổi (Render vẫn chạy `efbfd4f`; từ đó đến `aedc46d` backend không đổi), nên bộ kiểm trên `aedc46d` còn hiệu lực.

| Lúc | Dải được tin | `remoteAddress` đọc được |
|---|---|---|
| 00:02 | chưa đặt | `127.0.0.1` cho mọi request |
| 00:04 | `127.0.0.1` | `10.25.248.5`, `10.26.224.5` (proxy nội bộ Render) |
| 00:06 | thêm `10.0.0.0/8` | IP Cloudflare, mỗi request một khác |
| 00:07 | thêm 15 dải IPv4 Cloudflare công bố | đúng IP công cộng của máy thử |

- **Giả mạo:** bốn kiểu header (`X-Forwarded-For` một IP, kèm IP nội bộ, kèm IP Cloudflare; `Forwarded` cùng `X-Real-IP`) đều vẫn ghi IP thật.
- **Sau khi đổi:** `/ready` 200; đăng nhập sai mật khẩu trả 401 `AUTH_003`.
- **Giá trị đang dùng:** `127.0.0.1,10.0.0.0/8,173.245.48.0/20,103.21.244.0/22,103.22.200.0/22,103.31.4.0/22,141.101.64.0/18,108.162.192.0/18,190.93.240.0/20,188.114.96.0/20,197.234.240.0/22,198.41.128.0/17,162.158.0.0/15,104.16.0.0/13,104.24.0.0/14,172.64.0.0/13,131.0.72.0/22`
- **Không thêm dải IPv6 của Cloudflare:** `2a06:98c0::/29` chứa địa chỉ Cloudflare Workers dùng để gọi ra; tin dải này thì người gọi qua Workers có thể tự ghi IP. Nếu Cloudflare nối tới Render bằng IPv6, hạn mức tính theo IP Cloudflare, không bị giả mạo.
- **Cần xem lại:** khi Cloudflare đổi danh sách tại https://www.cloudflare.com/ips-v4 hoặc khi chuyển hosting. Biến chỉ nằm trên Render, không có trong `render.yaml`.
- **Quay lại:** xóa biến rồi chọn "Save and deploy" (lỗi R01 sẽ trở lại).
- **Chưa kiểm:** chưa thử hai mạng khác nhau, và chưa gửi đủ 30 lượt để thấy chặn trên production. Người dùng chung một mạng (Wi-Fi, 4G qua CGNAT) vẫn chung hạn mức.
- **Backup:** lịch tự động vẫn chưa chạy lần nào lúc 00:08. Bản chạy tay gần nhất lúc 14:35 ngày 14/12, nên mốc 24 giờ hết lúc 14:35 ngày 15/12.

## 9. Cập nhật 15/12/2026, 01:30: R02 đã duyệt
**Kết luận:** CHƯA SIGN-OFF. Chỉ còn thiếu ba chữ ký: tech-lead, qa, product-owner.

- **D147-R02:** chủ dự án (DuongNX13) duyệt trong chat: "duyệt Android trước". iOS không phát hành cho đến khi có bằng chứng riêng; hạn xem lại 31/03/2027. Lời duyệt này chỉ cho R02, không tính là chữ ký sign-off.
- **Backup:** lúc 01:27 vẫn chưa có lần chạy tự động nào.

## 10. Cập nhật 15/12/2026, 12:05: SIGN-OFF
**Kết luận:** ĐÃ SIGN-OFF cho `aedc46d3196507d282e36350dc72d0307d09978b`. `check_acceptance.py` trả `ACCEPTED` trên bằng chứng lấy lại từ GitHub lúc 11:58.

- **Chữ ký:** DuongNX13 ký cả ba vai trò (tech-lead, qa, product-owner), xác nhận trong chat ngày 15/12/2026. Một người giữ cả ba vai trò nên không có người soát độc lập.
- **Phạm vi:** Android. iOS chưa phát hành theo D147-R02, hạn xem lại 31/03/2027.
- **Hết hiệu lực khi:** `main` có thay đổi ngoài `docs/` sau `aedc46d`. Khi đó phải chạy lại bộ kiểm và ký lại.
- **Điều đã biết khi ký:** APK chỉ thử trên máy ảo, chưa thử đăng nhập thành công; file đã thử cùng mã nguồn nhưng khác file build từ bản chốt; hạn mức IP chưa thử từ hai mạng.
- **Backup:** chạy tay lúc 11:59 đạt, gồm khôi phục thử (run 49467353655), nên mốc 24 giờ dời đến khoảng 12:00 ngày 16/12. Lịch tự động vẫn chưa chạy. Data Retention trong cùng repo thường chạy trễ khoảng 11-15 giờ so với lịch, nên có thể là GitHub trễ; chưa xác nhận.

## 11. Cập nhật 15/12/2026, chiều: sign-off sai phạm vi mobile (D147-R03)
**Kết luận:** phần mobile của sign-off mục 10 không dùng được. Phần backend và vận hành không bị ảnh hưởng.

- **Phát hiện:** `mobile/` trên `main` tại `aedc46d` là app bản Day 10 cộng 7 commit của D144 và PR #47. App đầy đủ (RC rc3 của Day 129) nằm ở nhánh `baseline/v033-v034-day122`, chưa từng được gộp vào `main`.
- **Bằng chứng:** `git merge-base 370404d aedc46d` = `4910aa0` (Day 10). `mobile/lib` có 55 file Dart, 11.480 dòng trên `aedc46d`; 152 file, 49.422 dòng trên rc3 (`370404d`). Bản trên `main` không có các mục adoption, health_hub, preferences, profile.
- **Hệ quả:** D144 (kiểm APK), job Mobile của CI, smoke Android và ba chữ ký đều nói về app cũ. Không phát hành APK build từ `aedc46d`.
- **Vì sao lọt:** các bước kiểm chỉ so SHA và nội dung APK, không so danh sách màn hình với RC Day 129. Claude trình ký mà không nêu điều này.
- **Cần làm:** gộp app đầy đủ vào `main` cùng các bản sửa D144 và PR #47, chạy lại 8 workflow, smoke trên đúng APK mới, rồi ký lại.
- **Hồ sơ:** `acceptance_pack.json` thêm D147-R03 mức High, trạng thái open, nên `check_acceptance.py` trả REJECTED. Ba chữ ký cũ giữ nguyên làm lịch sử.
- **Backup (16/12, 09:46):** lịch tự động đã chạy lần đầu lúc 17:02 ngày 15/12, đạt (run 49514072009). Đến lúc đọc mới có một lần tự chạy, dù lịch là 6 giờ một lần.
- **PR gộp app đầy đủ:** https://github.com/DuongNX13/PawMate/pull/48, chưa merge.

## 12. Cập nhật 16/12/2026, 16:30: bản chốt `580e349`, chờ ký
**Kết luận:** CHƯA SIGN-OFF. Bằng chứng máy đã đủ; còn hai rủi ro chờ duyệt và ba chữ ký.

- **D147-R03 đã xử lý:** PR #48 và #51 đưa app đầy đủ vào `main`. Cả 152 file Dart của rc3 (`370404d`) đều có trên `main` (160 file). Vì vậy bỏ R03 khỏi danh sách rủi ro còn lại.
- **Bộ kiểm trên `580e349`:** 8/8 PASS. CI 49756202497, CodeQL 49756202414, Supply chain 49756202264, Compose 49756202397, D143 49756233756 (22/22), D144 49756238642 (10/10), D145 49756243653 (63/63), D146 49756249002 (40/40).
- **Thử APK do CI ký:** `D147_ANDROID_SMOKE_20261216.md`, PASS cho các bước không cần tài khoản.
- **D147-R04 (đề xuất Medium, hạn 15/01/2027):** mail Supabase chỉ tới thành viên dự án. Đề xuất không phát hành công khai cho đến khi có SMTP riêng và mail thật tới nơi.
- **D147-R05 (đề xuất Medium, hạn 15/01/2027):** chưa thử đăng ký, đăng nhập, đặt lại mật khẩu thành công và điện thoại thật. Đề xuất không phát hành công khai cho đến khi các bước này đạt.
- **Chữ ký:** ba chữ ký cũ thuộc `aedc46d` nên bỏ khỏi hồ sơ; lịch sử ở mục 10. `check_acceptance.py` trả REJECTED vì 5 lý do: R04 và R05 chưa có người duyệt, thiếu ba chữ ký.

## 13. Cập nhật 17/12/2026, 09:54: SIGN-OFF
**Kết luận:** ĐÃ SIGN-OFF cho `580e349202b2dc7d3a780cf9088914ba74d8fb06`. `check_acceptance.py` trả `ACCEPTED` trên bằng chứng lấy lại từ GitHub (8 run, 0 lỗi thu thập).

- **Lời duyệt:** DuongNX13 nhắn trong chat ngày 17/12/2026: "Duyệt và ký". Ghi nhận là duyệt D147-R04, D147-R05 và ký ba vai trò tech-lead, qa, product-owner. Một người giữ cả ba vai trò nên không có người soát độc lập.
- **Chưa được phát hành công khai** cho đến khi có SMTP riêng và mail thật tới nơi (R04), và đăng ký, đăng nhập, đặt lại mật khẩu đạt trên điện thoại thật (R05). Cả hai hết hạn 15/01/2027.
- **Phạm vi:** Android và backend. iOS theo D147-R02, hạn xem lại 31/03/2027.
- **Hết hiệu lực khi:** `main` có thay đổi ngoài `docs/` sau `580e349`, hoặc một rủi ro đã duyệt quá hạn.

## 14. Cập nhật 21/12/2026: R05 đạt trên emulator, còn thiếu điện thoại thật
**Kết luận:** chữ ký ở mục 13 đã hết hiệu lực, vì `main` có thay đổi ngoài `docs/` sau `580e349` (nay là `ff7dbf8`). R05 vẫn mở.

- **Đã sửa:** link `pawmate://auth/callback` trên Android (PR #54) và iOS (PR #55), ảnh thú cưng mẫu (PR #56), nút "Xác thực" trên trang xác thực email (PR #57, đã deploy production).
- **Đặt lại mật khẩu (15:40, emulator):** log Supabase ghi gửi mã 200, xác minh 200, đổi mật khẩu 200.
- **Đăng ký (16:21):** log ghi đăng ký 200, mở link xác thực 303. Link được mở bằng Chrome trên Windows, không phải điện thoại.
- **Nút "Xác thực" (17:36, Chrome trên emulator):** bấm từ trang production thì app PawMate mở ra. Dùng link mẫu, không phải link từ email.
- **Lời xác nhận:** chủ dự án nhắn "Đạt hết" trong chat ngày 21/12/2026. Log Supabase đến khoảng 17:40 không có lượt thử nào từ điện thoại thật và không có đăng ký hay đặt lại mật khẩu nào sau khi PR #57 deploy (17:33). Chưa rõ lời xác nhận nói về thiết bị nào.
- **Cần để đóng R05:** một lượt đăng ký, bấm link trong email, đăng nhập và đặt lại mật khẩu trên điện thoại thật. Sau đó chạy lại 8 workflow trên bản chốt mới và ký lại ba vai trò.
- **Bổ sung 18:05:** được hỏi lượt thử là trên emulator, máy tính hay điện thoại thật, chủ dự án trả lời "đạt cả 2". Phần điện thoại thật dựa trên lời chủ dự án, chưa có tên máy, giờ thử hay ảnh chụp. Log đọc lại lúc 18:05 không có lượt mới. Log không ghi thiết bị gọi đăng ký, nên lượt 16:21 có thể là trên điện thoại; lượt đặt lại mật khẩu duy nhất trong ngày (15:40) là trên emulator. Log các ngày trước 21/12 không còn đọc được.

## 15. Cập nhật 21/12/2026, tối: bản chốt `ff7dbf8`, chờ ký
**Kết luận:** CHƯA SIGN-OFF. Bằng chứng máy đã đủ; `check_acceptance.py` trả REJECTED vì đúng 3 lý do: thiếu chữ ký tech-lead, qa, product-owner.

- **Bộ kiểm trên `ff7dbf8`:** 8/8 PASS. CI 50780978968, CodeQL 50780978854, Supply chain 50780979222, Compose 50780978903, D143 50786725212 (22/22), D144 50786730407 (10/10), D145 50786735802 (63/63), D146 50786741006 (40/40). D144 hỏng lần đầu vì Maven trả 429, chạy lại thì đạt.
- **Thử APK do CI ký:** `D147_ANDROID_SMOKE_20261221.md`, PASS trên máy ảo.
- **D147-R04 bỏ khỏi danh sách rủi ro còn lại:** SMTP riêng chạy; mail đăng ký và đặt lại mật khẩu thật đều tới nơi (19/12, `docs/qa/day127/DAY127_129_RERUN_20261215.md`).
- **D147-R05 giữ nguyên, hạn 15/01/2027:** chủ dự án báo đạt trên điện thoại thật nhưng chưa có tên máy, giờ thử hay ảnh (mục 14). Lời duyệt rủi ro ngày 17/12 vẫn áp dụng: chưa phát hành công khai cho đến khi R05 đóng.
- **Chữ ký:** ba chữ ký cũ thuộc `580e349` nên bỏ khỏi hồ sơ; lịch sử ở mục 13.

## 16. Cập nhật 21/12/2026, 19:32: SIGN-OFF
**Kết luận:** ĐÃ SIGN-OFF cho `ff7dbf8c18a84fae148073b72a1cc066cb327e89`. `check_acceptance.py` trả `ACCEPTED` trên bằng chứng lấy lại từ GitHub (8 run, 0 lỗi thu thập).

- **Lời duyệt:** DuongNX13 nhắn trong chat ngày 21/12/2026: "duyệt và ký". Ghi nhận là ký ba vai trò tech-lead, qa, product-owner. Một người giữ cả ba vai trò nên không có người soát độc lập.
- **Chưa được phát hành công khai** cho đến khi D147-R05 đóng: đăng ký, đăng nhập, đặt lại mật khẩu trên điện thoại thật, có tên máy, giờ thử và ảnh. Hạn 15/01/2027.
- **Phạm vi:** Android và backend. iOS theo D147-R02, hạn xem lại 31/03/2027.
- **Hết hiệu lực khi:** `main` có thay đổi ngoài `docs/` sau `ff7dbf8`, hoặc một rủi ro đã duyệt quá hạn.

## 17. Cập nhật 22/12/2026, chiều: bản chốt `b8808d5`, chờ ký
**Kết luận:** CHƯA SIGN-OFF. Bằng chứng máy đã đủ; `check_acceptance.py` trả REJECTED vì đúng 3 lý do: thiếu chữ ký tech-lead, qa, product-owner.

- **Vì sao phải ký lại:** sau `ff7dbf8`, PR #59, #60, #61 bỏ dữ liệu phòng khám và ảnh không có thật khỏi app và API; PR #62 thêm server chạy trên máy cho lập trình viên (không nằm trong bản build production). Không đổi schema DB.
- **Bộ kiểm trên `b8808d588e77a73388ef5c3d054b70792153bfb9`:** 8/8 PASS. CI 51016518488, CodeQL 51016518431, Supply chain 51016518552, Compose 51016518516, D143 51016675775 (22/22), D144 51016681346 (10/10), D145 51016687596 (63/63), D146 51016693815 (40/40).
- **Thử APK do CI ký:** `D147_ANDROID_SMOKE_20261222.md`, PASS trên máy ảo.
- **D147-R02 và D147-R05 giữ nguyên.** Chưa phát hành công khai cho đến khi R05 đóng (hạn 15/01/2027). iOS xem lại 31/03/2027.

## 18. Cập nhật 22/12/2026: SIGN-OFF
**Kết luận:** ĐÃ SIGN-OFF cho `b8808d588e77a73388ef5c3d054b70792153bfb9`. `check_acceptance.py` trả `ACCEPTED` trên bằng chứng lấy lại từ GitHub (8 run, 0 lỗi thu thập).

- **Lời duyệt:** DuongNX13 nhắn trong chat ngày 22/12/2026: "duyệt và ký". Ghi nhận là ký ba vai trò tech-lead, qa, product-owner. Một người giữ cả ba vai trò nên không có người soát độc lập.
- **Chưa được phát hành công khai** cho đến khi D147-R05 đóng: đăng ký, đăng nhập, đặt lại mật khẩu trên điện thoại thật, có tên máy, giờ thử và ảnh. Hạn 15/01/2027.
- **Phạm vi:** Android và backend. iOS theo D147-R02, hạn xem lại 31/03/2027.
- **Hết hiệu lực khi:** `main` có thay đổi ngoài `docs/` sau `b8808d5`, hoặc một rủi ro đã duyệt quá hạn.
