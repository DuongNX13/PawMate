# Day122 — Sửa parser IME bằng fixture thật, chưa phải native acceptance

## Kết quả xác nhận

Đã sửa `native-metrics.mjs` để đọc trường `visibleFrame` tùy chọn trong Android InsetsSource mà vẫn dùng `frame` cho hình học. Không bỏ yêu cầu phải có IME source, không chấp nhận hình chữ nhật sai định dạng, không nới đối chiếu Android–Flutter.

- RED trên parser trước sửa: 9 tests, 7 PASS và 2 FAIL đúng lỗi `Missing ime source` (exit 1).
- GREEN sau sửa: toàn bộ 111 Node tests PASS, 0 FAIL, 0 skip (exit 0). Parser đạt 100% line/function và 95% branch; tổng các module được import đạt 88.87% line, 93.53% branch, 77.78% function. Không phải coverage toàn app.
- Replay nguyên bản log R12: parser cũ từ rollback từ chối IME; parser mới nhận đúng IME ẩn và trả inset 0. Packet Flutter vẫn ghi 909 physical px. Validator tiếp tục từ chối vì metric không khớp. Không cộng checkpoint thứ ba hoặc journey PASS.

Evidence: `output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261022-ime-grammar/`. `red.json`, `green.json`, `actual-fixture-replay.json`, `validation.json` và manifest ghi kết quả riêng.

## Phạm vi và lỗi wrapper giữ lại

R12 native đã hết hạn 12:05 +07; lần gọi prepare lúc 12:54 bị chặn trước tạo output, không dispatch. Yêu cầu tiếp tục mở một lượt **local-only** 12:54:22–13:09:22 +07, không sửa deadline R12. Không build/boot/native retry/model/API hoặc production change.

Hai lỗi wrapper local đã giữ bằng chứng, một correction cho mỗi lớp: RED receipt giả định TAP nhưng Node mặc định dùng ký hiệu info; GREEN tests đã exit 0 nhưng replay import đường dẫn Windows thiếu file URL. Correction chỉ đọc lại RED và chạy riêng replay; không ghi đè/rerun test để lấy xanh. Xem `red-receipt-validation.json` và `replay-wrapper-correction.json`. LSP TypeScript chưa cài; không nâng/cài toolchain. Node syntax/execution là kiểm chứng hẹp, không thay LSP/full build.

## Blocker còn lại và hành động đúng tiếp theo

IME coherence chưa được giải quyết: `ClosureCheckpoint.capture` pump cố định 300ms, chụp Flutter metrics rồi chờ host ACK; host chụp PNG trước, sau đó mới đọc `dumpsys`. Recipe Auth nhập ô tuổi rồi chuyển route Register. Các thao tác này không tạo một hàng rào chứng minh native IME ổn định trong toàn khoảng lấy packet/PNG/window.

Đây là cơ chế rủi ro **suy luận từ source**, không phải bằng chứng duy nhất của mismatch runtime. Bằng chứng xác nhận chỉ là packet/ảnh có keyboard trong khi window đọc sau báo IME ẩn. Không thể sửa bằng cách đổi packet cho giống dump muộn, tăng sleep tùy ý, hay chỉ rerun parser.

Next: chuẩn bị test-only handshake cho trạng thái IME mong đợi theo stage và kiểm tra ổn định trước/sau capture, fail closed khi đổi trạng thái. Nếu cần đổi launcher Dart thì phải pin source/build inputs và APK mới rồi retest đúng Auth trước batch còn lại; không tái dùng APK cũ để claim sửa launcher. Không sửa production trong lane TEST này. R12 đã seal, không sửa raw/ACK/manifest lịch sử.

Day122 **BLOCKED**, T003 active, Day123 **NOT_STARTED**. R11 Home–Pet 3/3 vẫn giữ; R12 Auth 2/5 ACKed, năm journeys NOT_RUN. 113 responsive (bao gồm 8 stress), 7 genuine TalkBack, 5 system supplementals và các visual/diagnostic gap gốc chưa đủ. Không claim full acceptance hoặc independent review.

## Tự kiểm và bảo toàn

Finalizer local kiểm tra 852 protected paths, gate gốc, AVD config, toàn bộ artifact trong manifest R11/R12; Node syntax ba file và diff check parser/tests. Không device mutation nên không cần restore mới; cleanup PASS của R12 là bằng chứng lịch sử, không phải đọc lại settings hôm nay. Không dependency/build-input thay đổi; không chạy full Flutter/backend/dependency audit trong lượt parser-only. Secret scan mẫu giới hạn, không upload raw. Rule retrospective: quy tắc hiện có về first failure, evidence-domain và bounded retry đã bao phủ; không thêm rule hoặc memory.
