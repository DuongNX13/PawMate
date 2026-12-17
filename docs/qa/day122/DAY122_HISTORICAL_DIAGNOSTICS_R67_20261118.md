# Day122 R67 — Phân loại tám cảnh báo Android từ log gốc

**Day122 BLOCKED; Day123 NOT_STARTED.** Đã đối chiếu **8/8** khoảng log trước đó chưa phân loại và quét riêng log Onboarding R3. Không chạy emulator, không đổi verdict visual hoặc native, không sửa app, không đổi gate cũ.

| Nhóm | Kết quả đối chiếu | Phạm vi kết luận |
|---|---|---|
| Kho mã hóa, 5 ca | P2-08 ở ba viewport, PetEdit stress, ShelterChat stress: lỗi khởi tạo cipher và toàn bộ mốc phục hồi xảy ra cùng PID/TID trong từng ca. Log báo giải mã **0 mục** và chuyển đổi thành công sau **150–352 ms**. | Cảnh báo phục hồi trên kho QA rỗng; không phải crash. Không chứng minh bảo toàn dữ liệu ở kho có dữ liệu hoặc hành vi production. Giữ cảnh báo gốc và các finding khác của từng ca, gồm cảnh báo hit-test PetEdit. |
| Bàn phím, 3 ca | Với P1-11 360/430, show/hide thuộc lượt P1-04 trước đó; với P2-02 430, show/hide thuộc P1-13 trước đó. Trong cùng PID, ImeTracker khớp token của từng request với `onShown/onHidden` sau **41–746 ms**. Năm dòng timeout của FrameTracker xuất hiện **10,231–10,273 giây sau** các mốc hoàn tất tương ứng, đã sang ca khác. | Không có bằng chứng bàn phím treo từ các timeout này; giữ chúng là cảnh báo đo animation. FrameTracker không mang token ImeTracker nên truy nguyên dựa vào cùng PID, loại chuyển động, trình tự và không có request cùng loại xen vào, không khẳng định nguyên nhân của renderer hoặc animation mượt. |
| Onboarding R3, 1 lượt boot riêng | [Log gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/onboarding-20261020-r3/logcat.txt:12669>) nối launch → PID 4665 → marker bắt đầu đúng bài test → kết thúc; xác minh APK, hai cặp ảnh/packet và runtime từ seal R3. Quét **1.962 dòng** từ start-proc đến marker kết thúc, không khớp mẫu fatal/ANR/app-error. | Bằng chứng theo đồng hồ thiết bị và thứ tự trong cùng log; cả hai packet thiết bị phù hợp UTC+7, nhưng đây là offset suy ra, **chưa có xác nhận múi giờ độc lập** như hợp đồng lịch sử. Không thay thế ca IME hoặc TalkBack còn thiếu. |

## Kiểm chứng

- `node --check scripts/qa/day122-closure/triage-historical-diagnostics-r67.mjs` — exit 0.
- `node --test --experimental-test-coverage scripts/qa/day122-closure/diagnostic-interval.test.mjs` — 13/13 PASS; coverage dòng 100% ở **module parser gốc**, không phải app.
- `.../triage-historical-diagnostics-r67.mjs --negative-replay` — exit 0; từ chối thiếu mốc hoàn tất, sai TID, fatal của tiến trình khác, sai token IME và gán sai khoảng ca. `--publish` exit 0, tạo [biên bản R67](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/historical-diagnostics-r67-20261118.json>) với hash đầu vào và dòng log, không sao chép log thô ra ngoài.
- Biên bản R67 không sửa [biên bản quét gốc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/diagnostics-inspection-20261102/inspection.json>) hoặc [gate Day122](<D:/My Playground/PawMate/docs/management/gates/D122-EXIT-20261020.json>). Không chạy lại build/test app vì không đổi app, APK, toolchain hoặc dependency. Chưa có kết quả quét thêm cho 7 journeys chưa thực thi.

## Phần vẫn bắt buộc

**100 PASS / 13 FAIL visual**, permission bổ sung **5/5**, TalkBack thật **0/7**. Cần xử lý P1 Back ở Đăng ký/Viết đánh giá khi có phạm vi FIX được duyệt; [phạm vi sửa R54](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_SAFE_AREA_BACK_R54_PROPOSAL.md>) hiện là đề xuất, chưa áp dụng. Vẫn cần hoàn tất native interaction/diagnostics còn thiếu và chứng minh bảy journeys. Không retry nhánh R25/R26 cũ hoặc lấy log/snapshot thay thao tác thật. Không mở Day123 trước PASS.
