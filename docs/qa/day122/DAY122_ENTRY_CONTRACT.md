# Day122 — Android responsive và TalkBack

Ngày mở: 20/10/2026. Loại TEST; yêu cầu người dùng: “Làm Day 122 đi”.

## Đầu vào và ranh giới

- Gate Day121 `D121-EXIT-20261020.json` PASS; đã xác minh 1.908 publication pins và source852/fingerprint `4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36` trước mở lane.
- Không sửa production, router, flag, API, backend, lockfile hoặc ảnh/golden lịch sử. Chỉ thêm QA harness, integration test, evidence, report và ledger.
- Production debug APK Day121 bất biến; QA instrumentation APK phải có hash và scope riêng. Không dùng một APK làm đại diện cho APK kia.
- Chạy Android API35 tại serial trống `emulator-5556`, AVD `PawMate_API_35`, software rendering và `-read-only -no-snapshot-load -no-snapshot-save`. Không lưu userdata/snapshot; ghi hash config trước/sau. Không dừng emulator/ADB khác. ADB server khởi động bởi preflight được giữ như shared tooling, không kill-server.
- Trước thay setting: snapshot thực tế; restore và đọc lại, không hard-code default. Dừng đúng serial/PID/start time do run sở hữu.

## Denominator và oracle

113 responsive rows: 17 main FR ×3 +4 detail FR ×3 +21 PS ×2 +8 stress =113. Lấy identity/viewport từ matrices Day118–121, nhưng kết quả cũ chỉ là tài liệu tham chiếu; không copy PASS sang Android.

7 TalkBack journeys: Auth/Onboarding; Home/Pet detail; Vet/detail/review; Health/reminder; Notifications; Rescue expanded/selected/detail; Adoption/MyRequests/chat. Mỗi journey cần service bound/touch exploration, focus chuyển thực, accessible label/state, action và kết quả tương ứng; screenshot/semantics hoặc injected-event exit0 riêng lẻ không đủ.

Ngoài denominator: smoke APK production bất biến; native IME, system Back, permission grant/deny/recovery và edge-to-edge/insets. Tọa độ và dữ liệu là fixture tổng hợp; không gọi cloud hoặc tạo user thật để mở màn QA.

Mỗi row có ID duy nhất, basis, precondition, actual, timestamp, artifact/source/device identity, verdict và evidence. API/map/clock doubles phải ghi rõ; không nâng thành live API/GPS/network proof. Thiết bị và logical test surface là hai lớp khác nhau; không dùng FakeViewPadding/IME để claim system insets/keyboard.

## Chạy và dừng

Ưu tiên production cold-launch sớm, sau đó canary một màn production với native metrics/IME trước mở batch113. Tái sử dụng collector/driver đã xác minh nếu phù hợp; không khởi động lại chiến dịch driver Day103 từ đầu.

Không model/image/API-evaluation calls. Một correction có bằng chứng cho mỗi failure class harness/environment; lỗi lặp dừng nhánh. Product defect: ghi defect ledger và giữ production nguyên trạng; Day124 là FIX/RETEST, không tự chuyển scope Day122 thành sửa sản phẩm.

PASS chỉ khi113/113 executed,7/7 TalkBack PASS, fatal/ANR=0 trong các process/thời gian chạy, không visualP0/P1, provenance và cleanup được chứng minh. Manifest đầy đủ hoặc local harness green không thay acceptance. Chưa đủ thì PARTIAL/BLOCKED và giữ Day123 NOT_STARTED.
