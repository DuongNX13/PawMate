# Day 122 — Pet Edit: chốt nguyên nhân cắt nhãn khi mở bàn phím

**`ANDROID-STRESS-PetEdit`: FAIL — PRODUCT_DEFECT, không còn dừng vì thiếu log.** Trên API 35, cửa sổ 320×568, font 2.0, nhãn “Tên thú cưng” bị cắt ngay lúc bàn phím Android vừa mở. Ô nhập vẫn focus/hit-test được và CTA “Cập nhật hồ sơ” vẫn ở trên bàn phím; không phải lỗi CTA bị che. Không đổi mức độ ưu tiên khi chưa có đánh giá theo contract.

## Xác minh harness

- Lượt trước dừng trước khi dispatch vì marker BEGIN không có trong stream. Probe không cài app xác minh marker INFO và WARN xuất hiện đúng một lần trong buffer Android và stream Windows **sau khi** stream đã nhận dữ liệu. Điều này hỗ trợ giả thuyết race ở thời điểm subscribe; không khẳng định đã tái hiện chính xác thời điểm mất marker lịch sử.
- [Biên bản probe](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-marker-probe-c1/marker-result.json>) giữ câu lệnh và dòng log hai phía. Lượt probe đầu lỗi đọc timestamp qua PowerShell 7; [biên bản cleanup sau lỗi](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-marker-probe/bootstrap-cleanup-recovery.json>) xác nhận thu hồi đúng clone. Lượt sửa dùng PowerShell 5.1 và giữ nguyên lượt lỗi.
- Runner mới đợi ít nhất một log record thật, đối chiếu từng marker bằng đúng tag/run và raw dòng log ở hai nguồn. RED (`D122_TEST_SKIP_READY=1`, test readiness): exit 1 vì dispatch trước khi có log record; GREEN: 26/26 focused Node tests. Syntax check thành công.
- Chạy API 35 lại bằng đúng APK SHA-256 `ce2baafeee90c4c64631eb8b2d5230a7271cca87a0401c1f46aaa9baf2368fe1`, không rebuild. BEGIN và END khớp; 6/6 checkpoint có ảnh gốc, metrics Android trước/sau và hash. [Diagnostics](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/diagnostics.json>) rà 2.857 dòng trong khoảng testcase, 0 lỗi nghiêm trọng theo scanner; có lỗi assertion của bài test, không phải crash. [Kết quả runtime](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/runtime-result.json>) exit 1 đúng vì oracle visibility. [Cleanup thiết bị](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/device-result.json>) PASS, AVD gốc không đổi.

## Bằng chứng giao diện

| Checkpoint | Mép trên–dưới của cả nhãn và ô (dp) | Mép trên–dưới vùng form (dp) | Nhận xét |
| --- | ---: | ---: | --- |
| Trước IME | 156–278 | 28–406 | Toàn trường nằm trong vùng form. |
| [IME vừa mở](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/frame-2.png>) | −1–121 | 28–147 | Nhãn cắt ở status bar, ô nhập vẫn focus, CTA vẫn hit-test được. |
| [Căn giữa](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/frame-3.png>) | 26,5–148,5 | 28–147 | Cả hai mép vượt 1,5dp; ảnh thấy đáy ô bị cắt. |
| [Căn đầu](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/frame-4.png>) | 28–150 | 28–147 | Đọc được nhãn nhưng đáy ô vẫn vượt 3dp. |
| Kéo trong test | −20–102 | 28–406 | IME đóng do behavior `onDrag`; không phải bằng chứng cuộn được trong khi giữ IME. |
| [Sau khi đóng IME và đưa trường về vị trí kiểm tra](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261119-pet-edit-ime-probe-c1/frame-6.png>) | 156–278 | 28–406 | Toàn trường hiển thị. |

Vùng form khi IME mở chỉ cao **119dp**, trường kèm nhãn cao **122dp**. Vì thiếu 3dp ngay cả ở căn đầu, chỉ thay `ensureVisible` trong test không thể giải quyết. Màn production đặt CTA cố định và form cuộn bên trong `SafeArea`. Khi có phạm vi FIX/RETEST riêng, ưu tiên xử lý không gian dành cho form **khi IME mở** và vị trí cuộn theo focus; bảo toàn CTA, target chạm, font 2.0 và không thay đổi lưu dữ liệu. Kiểm lại ảnh ngay lúc IME mở, tập trung trường khác, cuộn, đóng bàn phím, và lần đọc riêng giá trị `Golden Retriever` bị cắt ở C2.

**Tác động gate:** chỉ đổi phân loại nguyên nhân của ca Pet Edit từ chưa xác định sang lỗi hiển thị đã xác nhận, không đổi số ca PASS. Day 122 BLOCKED; Day 123 NOT_STARTED. Không sửa production, không đổi gate gốc; không tính capture này thành TalkBack. Vẫn cần deviation Back Auth/Vet và các bằng chứng trong hàng đợi gốc.
