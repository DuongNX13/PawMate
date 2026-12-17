# Day 132 — Kết quả kiểm thử media chat riêng tư trên Supabase

**Kết luận:** PASS trong phạm vi Day 132 đã được duyệt: implementation hiện tại, backend chạy với PostgreSQL/Redis tạm và Supabase Storage thật của project prelaunch `qeoowayxfqyhfcgnrfnv`, chỉ dùng identity/object tổng hợp thuộc run. Đây không phải bằng chứng backend đã được deploy lên production hay media của người dùng thật đã được migration.

## Phạm vi và nguồn kiểm chứng

- Phê duyệt được khóa tại `DAY132_PRELAUNCH_MAIN_AUTHORIZATION_20260925.json`: tạo duy nhất bucket `adoption-chat-media-private` (private, 50 MiB, JPEG/PNG/WebP/MP4), fixture mang run ID, rồi xóa đúng fixture. Không đổi policy hoặc bucket hiện có; không đọc/sửa 16 tài khoản có sẵn.
- Run chốt: `d132-20260925-live-a5`. Backend dùng Storage adapter `verify_existing`; PostgreSQL và Redis chỉ phục vụ run tạm. Readback sau run xác nhận ba bucket đúng cấu hình. Không migration dữ liệu thật.
- Manifest có 26 file với SHA-256/byte count; lệnh `node scripts/qa/day132/validate-day132-live.mjs --verify-manifest d132-20260925-live-a5` trả exit 0. Acceptance và cleanup validator tách riêng đều PASS. Validator self-test: 3 positive fixtures và 10 negative fixtures bị từ chối.

## Kết quả bắt buộc

| Gate | Bằng chứng chính | Kết quả |
|---|---|---|
| D132-V01 | A/B đọc đúng bytes qua proxy; outsider/anonymous không đọc được; direct GET/list và public URL của private object bị từ chối | PASS |
| D132-V02 | Sau mất quyền, cùng token bị từ chối ngay ở request kế tiếp; response không cache; A vẫn truy cập được | PASS |
| D132-V03 | Owner/thread/purpose swap, replay và cross-thread attach bị từ chối; thao tác hợp lệ idempotent; không có side effect của request bị từ chối | PASS |
| D132-V04 | Public URL của fixture ban đầu đọc được (RED control); copy/hash/count và proxy private đúng; URL cũ bị từ chối trước khi tuyên bố cutover; rollback chỉ trở lại private; ảnh pet/Rescue public vẫn đọc đúng bytes | PASS |

Run cuối có **47/47 kiểm tra live PASS**. Bảy object thuộc run và một Auth user tổng hợp được xóa, readback không còn truy cập được. Database tạm và các process/port thuộc run đã được dọn; không có bằng chứng thao tác lên object hoặc tài khoản có sẵn. Secret/PII scan theo mẫu token/key/email/phone trên evidence run không phát hiện kết quả; không upload raw evidence.

## First failure và giới hạn CDN

Run `d132-20260925-live-a4` đã FAIL ở V04: ngay sau khi xóa object public, URL cũ vẫn trả HTTP 200 từ CDN dù URL cache-busted trả 400. Giữ nguyên first-failure artifact. Oracle được sửa đúng theo contract: **chỉ công bố cutover sau khi cả URL gốc và URL cache-busted đều không trả bytes**, với deadline 75 giây. Run A5 đo được cửa sổ còn truy cập từ CDN là **56.579 giây**; sau đó cả hai trả HTTP 400. Không được diễn giải đây là thu hồi tức thời hoặc bảo đảm CDN toàn cầu; bytes từng được tải trước đó không thể thu hồi. Với migration thật, phải kiểm tra URL cũ và thực hiện containment/approval riêng, không dùng kết quả fixture này làm phép xóa object người dùng.

## Regression và mức độ tin cậy

- Backend: build, lint, Prisma validate, production dependency audit đều exit 0; audit không có high/critical. Coverage run: **410 PASS, 10 conditional skip có từ trước, 0 fail**; statements 82.71%, lines 82.76%, branches 67.07%. Mười skip không được tính là bằng chứng V01–V04.
- Day132 harness: 40/40 local tests PASS; validator RED/GREEN/negative fixtures PASS. Các counterfactual RED/GREEN cho public chat, unbound upload và sai media ID đã được lưu trong checkpoint Day132 trước.
- Mobile: targeted analyze exit 0; `flutter test --no-pub test/features/adoption` **130/130 PASS**. Lượt gọi trực tiếp từ đường dẫn `D:\My Playground` ban đầu gặp lỗi hook `objective_c` do khoảng trắng. Chạy lại tuần tự qua hai junction đã tồn tại `D:\mp` và `D:\flutter` thành công; không đổi toolchain/source và hai junction giữ nguyên trước/sau.
- Production backend deployment, dữ liệu thật, thiết bị iOS/Android runtime và phát âm TalkBack/VoiceOver không thuộc proof của Day 132. Branch coverage dưới 80% là chỉ số cần cải thiện, không được trình bày là 80% cho mọi metric.

## Điều kiện bàn giao

Exit gate Day132 chỉ xác nhận thiết kế/implementation và bằng chứng synthetic live theo contract. Giữ nguyên D131 gate, D132 entry/checkpoint và first-failure A4. Day133 chưa được bắt đầu; phải kiểm tra entry riêng của Day133 trước khi thực thi.
