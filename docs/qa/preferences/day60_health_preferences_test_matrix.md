# Day 60 Health Hub / Notification Preferences test matrix

| ID | Behavior | Evidence | Kết quả |
|---|---|---|---|
| D60-HH-01 | Health content dùng bộ dữ liệu bundled và lọc đúng chủ đề | provider/widget test | PASS |
| D60-HH-02 | CTA khẩn cấp deep-link sang Vet Map với 24/7, open-now, 3 km | widget + router test | PASS |
| D60-NP-01 | Preference tải từ server, lưu và mở lại đúng dữ liệu | provider/widget test | PASS |
| D60-NP-02 | Save lỗi giữ nguyên draft và hiển thị lỗi có thể phục hồi | widget test | PASS |
| D60-NP-03 | Load lỗi cho phép retry vào form server | widget test | PASS |
| D60-NP-04 | Quiet-hours dùng checkbox semantics và default 22:00–07:00 | semantics/widget test | PASS |
| D60-NP-05 | Time picker cập nhật draft; hai endpoint trùng nhau bị chặn | widget test | PASS |
| D60-A11Y-01 | 320 dp, text scale 2.0 vẫn scroll được và không overflow | widget test | PASS |
| D60-ROUTE-01 | Hai route có tên, branch và auth contract đúng registry | router focused 68/68 | PASS |
| D60-VIS-01 | P2-13 và P2-14 khớp golden 390x844 | golden 2/2 | PASS |
| D60-REG-01 | Full Flutter test không có regression mới | 629 pass / 1 intentional skip | PASS |
| D60-BUILD-01 | Android debug APK build thành công | build log + artifact hash | PASS |
