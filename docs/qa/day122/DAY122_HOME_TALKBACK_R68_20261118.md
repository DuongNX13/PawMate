# Day 122 R68 — Kiểm tra bằng chứng TalkBack Home → Pet Detail → Back

**Day 122: BLOCKED. Day 123: NOT_STARTED.** Không chạy Android, không retry driver của R25/R26 và không đổi kết luận nghiệm thu. Gate gốc SHA-256 `580b1e3b4a26f91f699f9e1f960883ea751ae44c9a318d12bc0329116571a776` được kiểm lại trong lượt này.

## Đã kiểm chứng

- R26 có `READY`, `FINISHED` với exit `0` và sự kiện chạm, nhưng không có sự kiện accessibility focus tới Mochi. XML trước chạm cũng không cho thấy Mochi đang có focus. `runtime-result.json` ghi `actions: 0`. Đây không phải bằng chứng về một hành trình TalkBack hay một lỗi TalkBack của sản phẩm.
- `hybrid-home-proof.mjs` đối chiếu cùng run/case/PID của collector, XML mới, đúng cửa sổ và event chuyển accessibility focus tới Mochi, Bắp, Back rồi trở lại Bắp. Các trạng thái quan sát từ app phải là `/pets` với Mochi, `/pets/bap` với Bắp, rồi `/pets` vẫn chọn Bắp. Bộ kiểm này chỉ kiểm tra liên hệ giữa focus và kết quả; không xác nhận loại cử chỉ, video, APK cài trên thiết bị, trạng thái dịch vụ hoặc cleanup của phiên mới.
- `node --test --experimental-test-coverage scripts/qa/day122-closure/hybrid-home-proof.test.mjs scripts/qa/day122-closure/passive-touch-oracle.test.mjs`: exit 0, **16/16 PASS**. Positive fixture là synthetic; các ca từ chối gồm raw R26, mất/sai thời điểm event focus, sai window/PID, chỉ có input focus, lỗi collector, sai trang Pet Detail hoặc mất lựa chọn.
- APK QA lưu tại `closure-20261110-r26/instrumented.apk`: SHA-256 `aee116d807280e3389a82c0acdcb880dcb1a73df8288f84bb5d873110b73563e`. SHA publication manifest `fd0380d967d8051d1ec8a212c85bfe31421d84b317e5e1d80f255be3121978ac`. Đây là pin của artifact lịch sử, chưa phải proof installed APK cho phiên mới. `adb devices -l` tại preflight không thấy thiết bị.

## Cửa chạy tiếp

Chỉ bắt đầu canary `TB-HOME-PET` khi có thể thao tác trên cửa sổ Android emulator. Dùng run mới và kiểm installed hash, baseline settings, service bound + touch exploration; giữ collector thụ động, không bật ADB/gRPC input. Đọc cấu hình và pin bundle của run mới trước khi mở recording. Thu video, event và XML tại bốn mốc: **Mochi focus → Bắp focus nhưng chưa chọn → Back có focus trong Pet Detail của Bắp → Home trả focus và giữ Bắp**. Đối chiếu cử chỉ trên video, ba kết quả observer và diagnostics rồi restore/readback. Nếu canary không đạt, giữ first-failure, không mở sáu journey còn lại. Không chạy lại các visual/system rows đã đủ proof để thay cho TalkBack.

Theo [contract hiện tại](<D:/My Playground/PawMate/docs/qa/day122/DAY122_ENTRY_CONTRACT.md>), lỗi P1 Back ở Đăng ký và Viết đánh giá là blocker tách biệt, ngoài phạm vi sửa của lane TEST; xem [deviation chưa áp dụng](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_SAFE_AREA_BACK_R54_PROPOSAL.md>). Chưa sửa production, không chạm Supabase và không build APK mới vì thay đổi chỉ ở bộ đối chiếu log host. Số liệu giữ nguyên: **visual 100 PASS / 13 FAIL / 0 chờ capture; permission 5/5; TalkBack 0/7**.
