# Day122 — R9 Android canary: FAIL trong harness, cleanup PASS

**Day122 BLOCKED; Day123 NOT_STARTED.** Ngày21/10/2026.
Đây là báo cáo thực thi, không phải independent review hoặc nghiệm thu toàn Day.

## Kết quả thực tế

Sau yêu cầu “làm đến khi hoàn thành đi, đừng bắt tôi xác nhận nữa”, đã thực hiện
đúng canary đang chờ: một build QA, một boot API35, một native entry Home/Pet360,
không retry native. Không yêu cầu người dùng thao tác hoặc xác nhận lại.

- Build QA exit0,173.793.629byte,SHA
  `ca59c6178ef9e1fa31a5321b3ae59ceb5d2b86d5016581c9f16d2c20484547e9`.
  Packaging và installed-hash readback khớp.1.334 input được copy/hash riêng.
- API35 boot thành công, setup360×800/DPR3/font1; native entry chạy rồi FAIL tại
  checkpoint đầu. **0/3 checkpoint được chấp nhận; không có PNG checkpoint mới.**
- Nguyên nhân đầu tiên trong app log là `Native raster timing deadline:
  home-first-pet-selected`, sau đó `Missing raster evidence`. Điều kiện chờ
  FrameTiming mới không đạt trong3giây. Đây là **TEST_DEFECT**, không phải bằng
  chứng UI production hỏng. Chưa phân biệt được không có callback hay callback
  không khớp timestamp vì log hiện không ghi các sample nhận được.
- Host sau đó gặp `run-as ... No such file or directory` khi driver đã kết thúc.
  Đây không phải nguyên nhân đầu tiên; không được dùng lỗi host để che lỗi raster.
- Native correction budget0; dừng nhánh, không tăng timeout, không rebuild/reboot
  để tìm lượt xanh. Bộ36Flutter/104Node/analyze cục bộ trước đó vẫn đúng phạm vi,
  nhưng không chứng minh FrameTiming trên Android hoạt động.

## Hai lỗi điều phối cũng được giữ nguyên

1. Wrapper `Start-Process` nhận exit code null sau prepare, dù artifact copy đã
   tạo đủ. Không chạy lại prepare. Đổi sang Process API trực tiếp, kiểm tra process
   thử exit0/exit7; cả hai được đọc đúng và nonzero bị từ chối.
2. Sau boot, process lệnh Start đã thoát nhưng coordinator vẫn chờ stdout EOF.
   Pipe kế thừa là giả thuyết, **chưa được chứng minh root cause**. Lưu PID/start/
   command và device boot readback trước khi dừng riêng coordinator25132; không
   kill tree/emulator, không boot lại. Tiếp tục Setup và native trên cùng device.

Các receipt null-exit, coordinator stall và lỗi native được giữ, không đổi verdict
thành PASS. Không tiếp tục dùng coordinator đang có lỗi EOF cho các lượt sau.

## Cleanup / provenance

Lượt này đã restore và **đọc lại** font/accessibility/touch-exploration/location
settings cùng display size/density, bao gồm delete setting ban đầu null. Sau đó
dừng đúng owner emulator30932; driver28036/logcat28040/coordinator25132 đã vắng mặt,
serial5556 và ports5556/5557 không còn, Flutter lock đã giải phóng. AVD config giữ
nguyên SHA`edc2b5cdd4a51cdf0c64fb0836ddc61c3e24063df41acb02b53949f69a9d7844`.

Cleanup R9 PASS không thay thế cleanup R8 INCONCLUSIVE.852 protected files giữ
nguyên fingerprint`4fcab11dde863aa92f05eddd89bddb1053d3b87b6aea7fcf64c8f0627619dd36`;
không đổi production/API/backend/router/flags/assets/nav/shield/lockfile/SRS.
Local manifest30artifact và lịch sửR5–R8 giữ nguyên. Không cloud/model/API call.

Logcat host-stop exit1; Flutter test exceptions đã được ghi nhận. Không claim
zero-error toàn hành trình hoặc strict diagnostics PASS.

## Phần còn lại

R9 đã dùng1build/1boot/1entry,0nativecorrection; nhánh đã đóng. Cần một giải pháp
capture có bằng chứng đủ trước khi chạy thêm Android: phải quan sát các timing
sample và timestamp domain, hoặc dùng API screenshot/frame synchronization đã
được chứng minh; không tăng deadline theo phỏng đoán. Chưa sửa production hoặc
đổi framework/driver. Không coi thêm test synthetic là native proof.

Toàn Day vẫn113responsive+7genuineTalkBack,5nativepermission bổ sung; các thiếu sót
visual/stress/TalkBack/permission/diagnostics của checkpoint trước chưa đóng.
Không mở Day123. Không có căn cứ báo thời gian hoàn tất chắc chắn.

## Bằng chứng

- [Native runtime result](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/native/tb-home-pet-360/runtime-result.json>)
- [Flutter log chứa lỗi raster đầu tiên](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/native/tb-home-pet-360/drive.stdout.log>)
- [Cleanup readback](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261021-r9/cleanup.json>)
- [Báo cáo local riêng](<D:/My Playground/PawMate/docs/qa/day122/DAY122_CLOSURE_R9_LOCAL_20261021.md>)

Rule retrospective: nguyên tắc hiện có đã cấm exit0-only/native claims, yêu cầu giữ
first failure và cleanup readback. Cần sửa cơ chế điều phối/capture có evidence,
không thêm permanent rule/memory để thay cho code hoặc kiểm chứng còn thiếu.
