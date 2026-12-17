# Day122 — R21 Android Chat và đối chiếu nghiệm thu

Trạng thái: **BLOCKED**; T003 active; Day123 **NOT_STARTED**. Đây là báo cáo tiến độ, không phải gate PASS. Gate Day122 gốc giữ nguyên.

## Kết quả thực thi

- Đối chiếu lại đủ 125 ID: 113 responsive, 7 TalkBack và 5 system permission. Bảng này không cộng các checkpoint render thành TalkBack.
- Static visual: **71 PASS / 23 CAPTURE_REQUIRED / 11 FAIL / 8 REVIEW_REQUIRED**. Runtime 113 PASS kế thừa vẫn tách khỏi visual, interaction và diagnostics.
- Kiểm tra hash 237 evidence pins khi reconciliation; không dùng số này làm số testcase PASS.
- R21 chỉ có 1 build, 1 boot và 1 entry Android, không native retry. Envelope 06:48:14–07:33:14Z, 45 phút gồm chuẩn bị và 10 phút dự phòng cleanup. Không gia hạn hoặc thay deadline R20.
- QA APK mới: `a579f97e37c20e14aad28282b828570b10a23a1ec9ca012a11cf3e1bfb9dedc2`, 173800753 byte; 45 required assets hợp lệ. Production852 không đổi.
- Android Chat đạt **6/7 checkpoint**: profile, requests, chat, quick-reply draft, quick-reply sent, composed message sent. Hai bubble gửi đúng nội dung, composer rỗng và Send disabled được nhìn thấy trên ảnh gốc, nằm trên bàn phím Android thật.
- Các hành động vẫn dùng Flutter test APIs và backend fixture. Không phải TalkBack, native typing, live backend hoặc full-scroll visual PASS.

## Nguyên nhân dừng R21

Test dừng trước Back ở `day122_closure_journeys.dart:318`: gọi `tester.testTextInput.hide()` khi `TestTextInput` không registered trong IntegrationTest dùng bàn phím nền tảng. Assertion `isRegistered` ném lỗi. Sau đó host gặp `run-as: unknown package`; quan hệ nhân quả chính xác của việc package biến mất vẫn chưa được chứng minh.

Không retry R21. Bản sửa lazy-scroll đã vượt điểm lỗi R20 trên Android, nhưng toàn hành trình chưa PASS. Giữ nguyên cả lỗi Flutter đầu tiên và lỗi terminal host.

## Sửa QA sau khi seal R21

- Chỉ sửa QA helper và test. Trước Back, unfocus; nếu stub registered thì dùng fake hide, nếu không thì gửi `TextInput.hide` qua platform channel.
- Regression bỏ đăng ký stub tại đúng checkpoint sau Send để tái hiện binding trên thiết bị.
- **RED 2 FAIL** trên helper cũ: đúng assertion `isRegistered`. **GREEN 2 PASS** sau sửa; cùng regression test.
- Focused recipe/journey/stage/capture-sync **52 PASS**; analyze hai file Dart exit0.
- Local correction chưa được retest trên thiết bị. APK R21 không chứa correction mới; không reuse APK đó để chứng minh Back đã sửa.
- Evidence: `diagnostic-20261102-chat-hide/{red,green,focused,analyze,validation,manifest}.json` và log tương ứng.

## Diagnostics lịch sử: xử lý đúng phần thiếu của W6

Đã đọc log r2 gốc, không chạy lại thiết bị. Log có bằng chứng `vendor.qemu.timezone=Asia/Bangkok`, marker testcase, ActivityManager PID/package, checkpoint UTC top/end, runtime batch và suite completion. Parser liên kết theo device clock và exact ID; scan mọi process trong interval, không lọc bỏ fatal collector.

- **112/113** responsive rows có interval đã liên kết.
- **104** interval không có mẫu fatal/app-error thuộc bộ scan.
- **8** interval có log mức E cần triage; không bị bỏ qua vì test exit0:
  - P2-08 ở ba viewport, stress PetEdit và stress ShelterChat: FlutterSecureStorage báo algorithm/key mismatch, sau đó log cùng PID ghi migration thành công, **0 item**. Đây là bằng chứng recovery trên fixture rỗng; không chứng minh migration dữ liệu thật, và receipt scan ban đầu vẫn giữ UNRESOLVED.
  - P1-11 ở 360/430 và P2-02 ở 430: FrameTracker timeout theo dõi IME animation. Chưa đủ bằng chứng để kết luận lỗi chức năng hay hạ triage; giữ lại.
- **1** Onboarding stress thuộc boot r3 riêng; chưa có timezone proof độc lập nên chưa đưa vào scan PASS bằng clock r2.
- 13 parser tests PASS, module coverage 100% lines / 93.33% branches. Không phải whole-app coverage.

Đây chỉ là kiểm tra log lịch sử đã giữ theo từng interval; không tạo runtime mới, visual mới hay native interaction mới. `diagnostics-inspection-20261102` giữ kết quả raw và 8 matches, không sửa gate/coverage map cũ.

## Cleanup và giới hạn

- R21 runtime finalization 8 bước PASS; settings restore/readback, display, AVD config, PID, serial và ports đều PASS. Shared ADB giữ nguyên.
- 111 raw artifacts sealed; manifest `eee6ef719fa1ef4202d0bbd9d36674cf30087b35531edc50d2c2062b9a4f84e9`.
- Pattern scan vẫn UNRESOLVED_MATCHES vì Flutter assertion; không claim zero fatal toàn Day.
- Không đổi production, backend/API, router, flags, lockfile, SRS, cloud/Supabase, toolchain hoặc AVD gốc. Không model/API evaluation, không subagent, không permanent memory/rule.

## Đường nghiệm thu còn lại

1. Native retest bản sửa Back QA cần APK mới, contract kế tiếp riêng; không chạy lại run đã seal.
2. 23 missing capture, 8 stress review và 11 visual FAIL vẫn chưa được đóng. Bảy FAIL là fixture/entry QA, bốn Back/safe-area findings cần native severity triage; không tự sửa production trong TEST lane.
3. Cần 7 TalkBack journeys thật, 5 system permission/recovery và triage diagnostics nêu trên.
4. Entry native hiện tại là widget-action rehearsal, không tự trở thành genuine TalkBack khi chỉ bật service. Muốn đóng TB phải có entry chờ thao tác thật, collector focus/events, video và outcome; tái sử dụng driver đã kiểm chứng, không nghiên cứu driver lại.

Không có tiêu chí nào được giảm để chuyển Day. Chỉ mở Day123 sau full Day122 acceptance và cleanup/provenance PASS.
