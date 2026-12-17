# Day122 — Android host-compositor r2

Kết luận: **PARTIAL / Day122 vẫn BLOCKED; Day123 NOT_STARTED**. Lượt này khắc phục được đường đưa ảnh fixture và tạo ảnh checkpoint native hợp lệ, nhưng chưa đủ điều kiện nghiệm thu toàn bộ Android/TalkBack.

## Kết quả xác nhận

| Hạng mục | Kết quả |
|---|---|
| Responsive chuẩn | 105/105 dòng qua runtime assertions trên API35: 21 tại 390×844; 42 tại 360×800; 42 tại 430×932 |
| Stress | 7/8 dòng qua runtime assertions ở native font 2.0: PetEdit, VetMap, Notifications, RescueExpanded, RescueSelected, MyRequests và ShelterChat |
| Ảnh checkpoint | 224 PNG, đúng identity/kích thước checkpoint và qua guard đen/đơn sắc; không tương đương 224 ảnh đã nghiệm thu visual |
| Visual acceptance đầy đủ | 0/113; kiểm tra chọn lọc đã ghi riêng, không nâng thành PASS hàng loạt |
| TalkBack thật | 0/7 hành trình được nghiệm thu |
| Local harness | 34 Node tests PASS; 3 pixel-guard tests PASS; Dart analyze ba file QA mới: no issues |
| Production | 852 source files không đổi; fingerprint giữ nguyên; 724 publication pins r1 không đổi |
| APK production | Installed hash khớp `90f6150bd3846a8c44df8d0e913f16af7e60cfa18723039b39d91a702493e5bc`; Android báo cold-launch Status ok |
| System Back | Activity trước Back là PawMate MainActivity, sau Back là NexusLauncher; đây là OS Back unauthenticated, không phải toàn bộ business back navigation |
| Diagnostics | Không tìm thấy pattern fatal/ANR/Flutter/platform exception trong logcat ring buffer giữ lại; không claim toàn bộ lịch sử boot đều được bao phủ |
| Cleanup | Settings/display được restore và đọc lại; PID, serial, listening ports không còn; config AVD không đổi; shared ADB được giữ |

## Thay đổi QA đã thực hiện

1. Không dùng conversion/takeScreenshot trong lifecycle Flutter test cũ. Dart gửi checkpoint riêng cho đúng run/case; host chụp compositor Android khi Dart đang chờ ACK, xác minh pending không đổi và PNG dimensions trước khi tiếp tục.
2. Fixture ảnh được đưa vào UID/path thực tế quan sát được, materialize vào code_cache đúng nơi Dart đọc; kiểm tra SHA256 và byte readback. Tám dòng Adoption trước đây bị chặn đã chạy được trong matrix mới.
3. Native view metrics và text scaling được dùng thật. Pet Edit và Chat có bàn phím Android thật; control thực được kiểm tra hit-test và nằm trên IME. Map/backend/clock vẫn là test doubles được khai báo rõ, không chứng minh GPS hoặc mạng/API thật.
4. 120 case journal có pre-dispatch cho 112 dòng thực thi, kết quả runtime tách khỏi visual assertion. Campaign đóng TIME_LIMIT, không giả tạo 120 PASS hoặc claim campaign hoàn tất.
5. Guard checkpoint có 13 test; validators/runtimes cũ thêm 21 test. Guard pixel có 3 test. Không gọi những test này là bằng chứng đã sửa product defect bằng counterfactual mới.

## Blocker còn lại và điểm vào tiếp theo

- **Onboarding stress (1 dòng):** giữ lỗi SemanticsHandle teardown của nhánh r1 và correction đã exhausted. Không chạy lại cùng nhánh, không cộng vào 112. Cần tách nguyên nhân lifecycle test khỏi sản phẩm bằng reproduction nhỏ; không sửa production trong Day122 TEST.
- **Visual review:** cần đối chiếu từng cặp top/end, kiểm tra nội dung/CTA và bổ sung checkpoint cuộn tới CTA cuối cho trạng thái selected/expanded font lớn. Các ảnh chụp ngay sau action không tự chứng minh đã cuộn tới cuối trang. Dùng manifest r2 làm điểm vào, không chạy lại 105 dòng chỉ để tạo lại ảnh.
- **TalkBack (7 journeys):** package có trên API35 nhưng lượt emulator này không có endpoint input gRPC 8554 và chưa có entry flow QA ổn định riêng cho bảy journey. Đây là thiếu proof/harness, không phải kết luận TalkBack sản phẩm hỏng. Chưa có focus/action/video để nghiệm thu; không dùng semantics, enabled-service hoặc driver exit0 thay thế.
- **Permission Controller:** chưa thực hiện grant/deny/recovery hệ thống trong r2; các fixture permissionDenied/offline không thay proof Android system dialog.
- **Diagnostics:** cần capture liên tục đúng thời gian từng native journey còn lại. Ring buffer cuối lượt không đủ oracle zero-fatal toàn lane.

## First failures và giới hạn

- Fixture readback Node buffer 1MiB không đủ ảnh ~2MB: first failure giữ lại; một correction nâng bounded readback lên 4MiB, exact-byte SHA roundtrip thành công.
- Pixel unittest module ban đầu dùng tên có dấu gạch ngang: import fail giữ lại; một correction đổi tên module importable, ba tests qua. Không sửa fixture expected để lấy xanh.
- Cleanup check đầu báo serial còn ngay sau kill; settings đã được đọc lại trước kill. Lượt kiểm tra read-only tiếp theo xác nhận serial/PID/port đều vắng mặt; không reboot hoặc kill lần hai. First failure và correction lưu riêng.
- LSP TypeScript/Biome trên host không được cài; patch đã tồn tại và Node/Dart check trực tiếp được dùng. Không cài thêm runtime hoặc dependency toàn cục.
- Analyze/full regression/coverage của Day121 không được trình bày là native acceptance mới. Không rerun full Flutter suite, coverage hoặc dependency audit trong lượt TEST-only không đổi dependency này.
- Review mode SELF_CHECK; chưa independent review. Raw media vẫn local; chưa duyệt privacy toàn bộ ảnh/video, không upload raw.
- Envelope r2: tối đa 45 phút từ 10:56:56 +07 ngày20/10, không model/API/imagegen calls, một correction mỗi failure class mới. Không gia hạn hoặc mở Day123 để né blocker.

## Hồ sơ

Root: `output-evidence/ui-v033-v034-runtime/day-122/host-20261020-r2`.

- `acceptance-manifest.json`: đủ 120 ID, runtime và verdict riêng, ảnh/result có SHA và byte count.
- `acceptance-validation.json`: BLOCKED khi thiếu visual/TalkBack/system proof.
- `provenance-validation.json`, `restore.json`, `cleanup.json`: kiểm tra nguồn, lịch sử và rollback tách riêng acceptance.
- `campaign-validation.json`: journal integrity, không fabricated PASS.
- `pixel-audit.json`: nonblank guard 224 ảnh, không semantic visual acceptance.
- `publication-seal.json` / `publication-validation.json`: chỉ xác minh byte ổn định sau writers kết thúc.

Gate r1, evidence r1 và source production giữ nguyên. Addendum r2 không nâng Day122 thành PASS.
