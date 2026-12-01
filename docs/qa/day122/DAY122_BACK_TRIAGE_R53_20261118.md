# Day 122 — Lỗi nút Quay lại trên Android đã tái hiện

**Day 122: BLOCKED. Day 123: NOT_STARTED.** `D122-VIS-001` là lỗi thao tác trên màn Đăng ký, không chỉ là lỗi trình bày. Hai ca Viết đánh giá vẫn chưa chứng minh tác động lên thao tác Back. Không sửa production trong lượt TEST này.

## Kết quả Android API 35

Launcher QA dùng `RegisterScreen` và `VetDetailScreen` production, clinic fixture offline, không dùng Flutter `tester.tap`, không gọi accessibility click và không gửi biểu mẫu. Đích đăng nhập là marker trong router QA để xác định callback đi đúng route; nó không phải bài kiểm tra luồng đăng nhập production. APK đã cài khớp SHA-256 `21bc6f01ca760d37e3766650872540de6a382a96f4d6f7aa505120d426017557`.

| Ca | Android ghi nhận | Phân loại |
|---|---|---|
| `P1-03` 360×800 | Nút `[48,48][192,192]`; tap tâm `(120,120)` nằm trong status bar `y=0–136px`. Ảnh trước/sau cùng SHA; cây vẫn ở Đăng ký. Android Back ở lần mở riêng trở về launcher QA. | Visual FAIL giữ nguyên; native app Back FAIL. |
| `P1-03` 430×932 | Cùng bounds và điểm chạm; status bar `y=0–158px`. Ảnh trước/sau cùng SHA; cây vẫn ở Đăng ký. Android Back trở về launcher QA. | Visual FAIL giữ nguyên; native app Back FAIL. |
| `P1-11` 360×800 và 430×932 | Đã vào đúng Vet Detail. Runner tìm tên clinic như một nhãn độc lập, trong khi Android gộp `PetHome Q7` và nội dung thành nhãn nhiều dòng. Không có tap Back ở màn Viết đánh giá. | Visual FAIL lịch sử giữ nguyên; native Back NOT_RUN do locator, chưa nâng severity cho màn này. |

Trên cả hai viewport của Đăng ký, Android báo nút `Quay lại` là enabled và clickable trong cây accessibility. Điều đó không chứng minh chạm vật lý thành công; không phải proof TalkBack. Android Back không thay thế cùng đích với nút trong màn. Không suy ra toàn bộ diện tích nút hỏng, mọi thiết bị Android bị ảnh hưởng hoặc không còn lối đăng nhập nào khác. Với điều kiện “Back không dùng được” trên thao tác mặc định của contract, ghi defect Đăng ký **P1 / gate-blocking**; không hạ về P2 chỉ vì có Android Back.

## Bằng chứng, giới hạn và cleanup

- [Bản đối chiếu hash của R53](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/back-triage-r53-20261118.json>) và [biên nhận kết thúc](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r53/terminal.json>).
- [Ảnh Đăng ký 360×800](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r53/ANDROID-P1-03-360x800-before.png>) và [ảnh Đăng ký 430×932](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-122/closure-20261118-r53/ANDROID-P1-03-430x932-before.png>) đã đối chiếu trực quan cùng XML và vùng thanh trạng thái thật.
- 852 tệp production được kiểm tra lại với baseline. APK build, analyze launcher và 10 bootstrap fixture checks qua. R53 exit `1`: chỉ 2/4 ca có kết quả Back và chưa chứng minh xong restore settings. Không tính log cuối lượt (không có mẫu fatal/ANR đã quét) thành đủ toàn bộ diagnostics.
- Đã gỡ APK test, đọc lại không còn package; tiến trình, serial `5556` và cổng của clone đã kết thúc. AVD gốc và gate lịch sử khớp hash. Trên clone, mẫu đầu sau restore cho thấy Wi‑Fi `2` thay vì baseline `1`; runner đã dừng clone mà không có hai mẫu khớp. **Owned stop PASS; settings restore INCOMPLETE**, không nâng thành cleanup PASS.
- First failures giữ riêng: R49 lỗi chia kích thước trong PowerShell, R50 đọc `am start` bỏ sót `CRLF`, R51 Wi‑Fi đổi sau boot, R52 hiểu sai chuỗi `UI hierchary dumped to` của Android. R53 chờ baseline Wi‑Fi ổn định, giữ offline admission, ghi phản hồi launch gốc và đọc tệp XML mới thay vì xét câu thông báo. Không boot lại để lấy kết quả xanh cho lỗi product đã tái hiện.

## Việc còn lại

1. Tách sửa production thành [Day122-deviation đề xuất](<D:/My Playground/PawMate/docs/qa/day122/DAY122_DEVIATION_REGISTER_BACK_PROPOSAL.md>). Chưa sửa source production.
2. Đóng hai proof Viết đánh giá độc lập: xác định clinic qua dòng đầu **chính xác** trong node gộp thuộc cửa sổ PawMate; tìm đúng CTA `Viết đánh giá` đang hiển thị, ghi tap Back, đích và vùng status bar cho cả hai viewport. Dùng lại `Wait-Day122PermissionRestore` để đợi hai mẫu baseline khớp trong deadline, không chấp nhận `2` như `1` và không ghi Wi‑Fi lần hai để che lỗi.
3. Quyền vị trí 5/5 đã đóng trong biên nhận tổng hợp R48; không chạy lại nhóm này để bù proof. Visual vẫn 78 PASS, 7 FAIL, 28 capture-required; TalkBack thật 0/7; diagnostics theo interval còn thiếu. Không mở Day 123 trước khi gate Day 122 đạt điều kiện.
