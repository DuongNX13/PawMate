# Day122 — Sửa điều kiện chờ raster bằng ID frame

**Day122 vẫn BLOCKED; Day123 NOT_STARTED.** Đây là sửa và kiểm chứng harness
cục bộ, không phải nghiệm thu Android hoặc independent review.

## Nguyên nhân đã chứng minh

Mã R9 dùng `currentSystemFrameTimeStamp` làm `requested_vsync_us`, rồi yêu cầu
`FrameTiming.vsyncStart >= requested_vsync_us`. Hai đại lượng này không phải cùng
mốc trong engine Flutter đang cài:

1. `VsyncWaiter` ghi riêng `frame_start_time` và `frame_target_time`.
2. `Animator::BeginFrame` truyền **GetVsyncTargetTime()** tới framework, kèm frame
   number; không truyền VSync start.
3. `PlatformConfiguration::BeginFrame` gọi đây là timestamp of presentation;
   Scheduler giữ raw timestamp đó trong `currentSystemFrameTimeStamp`.
4. R9 lại so sánh nó với **VSync start**. Ví dụ cùng frame có start=1.000.000µs,
   target=1.016.667µs: điều kiện cũ sai dù frame đã raster xong. Nếu batch có frame
   mới hơn thì helper cũ còn có thể chọn nhầm frame cuối batch.

Đây là **lỗi logic harness được chứng minh từ source và counterexample**.
R9 không lưu các timing samples, nên không khẳng định đây là nguyên nhân duy nhất
của timeout trên thiết bị; khả năng callback không tới vẫn cần native proof.
Không quy lỗi này cho production UI và không đổi verdict R9 FAIL_TEST_DEFECT.

SDK đối chiếu: Flutter3.41.6, framework
`db50e20168db8fee486b9abf32fc912de3bc5b6a`, engine
`425cfb54d01a9472b3e81d9e76fd63a4a44cfbcb`. Engine stamp và version metadata khớp;
selected tracked SDK sources không có diff. Không sửa/nâng SDK.

## Thay đổi QA-only

- Sau `tester.pump()`, lấy `PlatformDispatcher.frameData.frameNumber`, rồi chỉ
  nhận `FrameTiming.frameNumber` **bằng đúng** ID đó, không chọn frame gần nhất
  hoặc mới hơn. ID âm, missing/duplicate timing, phase sai thứ tự đều bị từ chối.
- Host validator kiểm tra cùng frame ID, phase order và không tái sử dụng frame
  ở checkpoint kế tiếp. Presentation timestamp chỉ còn là diagnostic.
- Giữ deadline3giây và polling20ms, không tăng để che lỗi. Ghi request ID,
  sample count và tám timing samples cuối nếu timeout. Giữ lỗi gốc thay vì
  phát sinh thêm lỗi `Missing raster evidence` từ `runAsync`.
- Không đổi driver, production, business logic, assets, navigation/shield,
  backend, flags, lockfile, SRS hoặc cloud.

[FrameData.frameNumber](https://api.flutter.dev/flutter/dart-ui/FrameData/frameNumber.html)
là số frame hiện tại; [FrameTiming.frameNumber](https://api.flutter.dev/flutter/dart-ui/FrameTiming/frameNumber.html)
là khóa của frame được đo. Bằng chứng source cụ thể của SDK đã được pin riêng,
không dựa vào tên biến `requested_vsync_us` cũ làm source of truth.

## Kiểm chứng đã chạy

| Kiểm tra | Kết quả | Phạm vi |
|---|---|---|
| Regression trên helper cũ | RED exit1, expected42/actual43 | Sai ID khi timing batch chứa frame mới hơn |
| Cùng regression sau sửa | GREEN exit0 | Đối chiếu đúng ID42 |
| Flutter focused | 37 PASS, exit0 | Recipe/journey/stage tests cục bộ |
| Analyze | exit0, no issues | Ba Dart files QA thay đổi |
| Node regression | 108 PASS, zero fail/skip | Sáu suite harness liên quan |
| Frame validator coverage | 100% line/branch/function | Chỉ helper frame-contract.mjs |

Lượt gọi RED đầu bị quoting command sai, Flutter exit64, đã được giữ nguyên trong
`red.json`; **không tính là regression RED**. Một correction wrapper bỏ quoting
thừa, dùng selector cố định không chứa shell metacharacter; `red-corrected.json`
mới là regression RED1 hợp lệ. Không overwrite failure hoặc retry thiết bị.

Node imported-files coverage88,87%line/93,53%branch/77,78%function, không phải
coverage toàn app. Không claim full regression/build/native/TalkBack PASS.
LSP TypeScript chưa cài; không cài global; syntax và Node tests là kiểm tra thực
thi thay thế trong phạm vi JS này. Android entry mới chỉ analyze, chưa build.

## Ranh giới và phần còn lại

- Lượt diagnostic này có **0 build, 0 boot, 0 native entry, 0 model/API call**;
  không phải envelope mới cho Android. Không có device settings để restore.
- R9 đã sealed và hết1build/1boot/1entry/0correction; không ghi thêm, không retry.
  Cleanup R9 PASS và R8 INCONCLUSIVE giữ nguyên, không relabel lịch sử.
- Cần native proof cho cơ chế ID frame; lỗi coordinator stdout EOF vẫn là một
  harness issue riêng chưa được chứng minh nguyên nhân và chưa sửa trong delta
  này. Không dùng lại coordinator lỗi cho một lượt native khác.
- Chưa đóng các nghĩa vụ113responsive,7TalkBack thật,5system-permission bổ sung,
  stress, visual-severity triage và diagnostics. Không mở Day123.

## Evidence

[Thư mục bằng chứng local](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/diagnostic-20261021-frame-identity>)
giữ preimages, RED/GREEN, command failure, source excerpts, kết quả kiểm tra,
hash/byte counts và manifest. Protected852 fingerprint không đổi:
`4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`.

Rule retrospective: đã có quy tắc counterfactual, first-failure và budget/hard
stop; không thêm rule/memory mới. Bài học đã đưa vào code: dùng frame identity
thay cho so sánh hai timestamp khác nghĩa, và giữ test batch nhiều frame.
