# Day122 — Quyền vị trí Android: 5/5 ca đã nghiệm thu trên API 35

Phạm vi: các ca quyền vị trí trên Android API 35, với bộ chọn vị trí và dịch vụ định vị production mở qua launcher QA. Không dùng location mock, không bật TalkBack, không gọi Supabase. Không sửa production hoặc gate gốc. Hiện đạt **5/5** ca: `D122-PERM-01` (R41), `D122-PERM-02` (R37), `D122-PERM-03` (R44), `D122-PERM-04` (R47), `D122-PERM-05` (R48). Biên nhận tổng hợp đọc lại 420 tham chiếu tệp trong năm manifest; chỉ đóng nhóm quyền vị trí, không đóng Day122.

## Các lỗi đã tách được

| Lượt | Bằng chứng và xử lý | Phạm vi kết quả |
|---|---|---|
| R28 | PowerShell 7.6 chuyển timestamp JSON sang `DateTime`, làm sai phép so sánh biên nhận owner; serializer qua pipeline cũng bỏ mảng trống và làm mất kết quả terminal. Kiểm thử cục bộ RED exit 1, GREEN exit 0. | Chưa cài app; thu hồi đúng tiến trình/serial với biên nhận riêng. |
| R29/R30 | Sau khi sửa owner, preflight phát hiện AVD có sẵn PawMate. R30 boot chỉ đọc xác nhận đây là điều kiện duy nhất không đạt. | Không ghi đè app đã cài. Dùng bản sao chỉ lấy cấu hình, không sao chép userdata. |
| R31 | Bản sao sạch cài đúng APK, hai quyền chưa cấp, launcher mở. `uiautomator` exit 0 nhưng chuỗi chẩn đoán viết `hierchary`; không dùng chuỗi đó làm oracle, đọc XML thật. | Chưa thao tác quyền; đọc lại thiết lập và dừng đúng emulator. |
| R32 | Có mục User 0 nhưng chưa có hai dòng runtime permission khi đọc ngay sau install. | Niêm phong với acceptance chưa đạt và cleanup PASS. Không suy diễn dòng vắng là quyền bị từ chối. |
| R33 | Kiểm tra sau khi launcher sẵn sàng đã thấy rõ cả hai quyền chưa grant, không `USER_SET/USER_FIXED`. Sau một tap mở picker, UIAutomator exit 0 nhưng stderr báo `null root`, không tạo XML. | Chưa thấy dialog Deny. Log ghi hai ANR của tiến trình hệ thống, không được bỏ qua hoặc gán cho app. Cleanup PASS. |
| R34 | Mạng mặc định đã là `none` nhưng kiểm tra tổng hợp trạng thái airplane/Wi-Fi không đạt. Hai giá trị sau thao tác chưa được ghi riêng; chưa xác định điều kiện cụ thể nào sai hoặc đó có phải trạng thái chuyển tiếp. | Dừng trước install, 0 thao tác. Cấu hình trước/sau khớp, tiến trình/serial/ports đã dừng. Không retest được sửa lỗi root. |
| R35 | Hai mẫu offline liên tiếp và lần đọc sát trước install đều khớp `none / 1 / 0`. Cây picker lần đầu báo null root; một lần **đọc lại**, không tap lại, trả XML của PawMate. Sau khi chọn GPS, ảnh và XML cùng xác nhận hộp thoại Permission Controller thật. | Dừng trước Deny: Android khai package `com.google.android.permissioncontroller` nhưng ID nút thuộc namespace `com.android.permissioncontroller`. Harness cũ buộc hai namespace giống nhau nên thấy 0 ứng viên. Hai thao tác đã phát: mở picker và chọn GPS. Không bấm Deny; không chứng minh manual fallback. |

R34 chỉ cho phép quan sát lại cây UI có giới hạn khi gặp đúng thông báo `null root`. Không tự phát lại tap, không hạ điều kiện nghiệm thu và không gia hạn hạn chót của R33. Các thông báo lỗi khác, XML thiếu/sai và control không đúng vẫn bị từ chối.

R35 dùng đúng một lần boot/entry theo deadline kế thừa R34. Hai lỗi chuẩn bị trước dispatch được lưu riêng; biên nhận regression root từ R34 đã được kiểm SHA/bytes trước khi sao chép nguyên trạng. Bộ đọc offline đã vượt ca thật, nhưng không suy ngược nguyên nhân chính xác của R34 vì thiếu hai số đo trong lượt đó.

## Hai sửa lỗi harness sau R35

- **Locator Deny:** kiểm package sở hữu và resource ID độc lập bằng hai allowlist hẹp, yêu cầu Button enabled/clickable và để `Unique` từ chối nhiều ứng viên. Replay trực tiếp XML R35: legacy exit 1, candidate exit 0 qua 7 kiểm tra, có đối chứng sai package, resource, role, disabled, non-clickable và trùng. Chưa phát tap mới.
- **Restore:** app QA đã gỡ, settings còn lại khớp, serial/owner/ports đã dừng và cấu hình AVD gốc nguyên trạng. Tuy nhiên lần đọc Wi-Fi trả `2` thay vì baseline `1`; R35 không có mẫu thứ hai nên chưa biết đây là chuyển tiếp hay sai lệch bền vững. Cleanup tổng **FAIL**; không coi giá trị `2` tương đương `1`. Helper đọc lại có deadline, ghi từng mẫu và đòi hai mẫu liên tiếp khớp nguyên trạng; replay lấy mẫu đầu thật và dữ liệu về sau giả lập, legacy exit 1, candidate exit 0 qua 6 kiểm tra. Đây chưa phải bằng chứng phục hồi native. Không tái sử dụng bản sao R35 như một baseline sạch.

### R36–R37: đối chiếu lần chạy và chốt PERM-02

- **R36:** locator mới chưa thể tìm nút vì checkpoint lấy cây PawMate đang xử lý, trước khi log thiết bị báo `GrantPermissionsActivity` đã hiển thị. Không tap lại GPS. Đây là lỗi thời điểm đọc cửa sổ, khác với lỗi namespace ở R35. Cleanup xác nhận Wi-Fi `2 → 1 → 1` và toàn bộ baseline khớp trong hai mẫu cuối. Giá trị `2` phù hợp trạng thái override trong [mã Wi-Fi AOSP Android 15](https://android.googlesource.com/platform/packages/modules/Wifi/%2B/refs/heads/android15-release/service/java/com/android/server/wifi/WifiSettingsStore.java); R36 chứng minh hiện tượng chuyển tiếp trong lượt này, không sửa biên nhận FAIL lịch sử R35.
- **R37:** nhận đúng cửa sổ Permission Controller đang hoạt động, một thao tác Deny. Hai quyền Fine/Coarse đều `granted=false`, từ chưa có `USER_SET` sang `USER_SET` và không có `USER_FIXED`. Picker hiện lỗi đúng, nhập hai ô từ trống, Apply báo đã chọn nhưng chưa trả kết quả; Confirm trả đúng tọa độ fixture `10.7769, 106.7009` một lần. Review 6 PNG, đối chiếu XML, log PID và tọa độ tap. Không gọi GPS sau Deny, không ghi draft hoặc gọi backend.
- **Kết quả R37:** runner exit 0, validator exit 0 — **PASS riêng D122-PERM-02**, cleanup/provenance PASS. Thiết lập đọc lại khớp hai mẫu liên tiếp, APK QA đã gỡ, tiến trình/serial/ports trống, AVD gốc và gate không đổi. Không thấy mẫu fatal/ANR/platform-error trong log của R37; không khái quát thành zero lỗi cả Day. Hai log thô bị đánh dấu cần kiểm tra và giữ local.
- **Còn lại W4:** `D122-PERM-01/03/04/05` chưa nghiệm thu; **1/5**. Nhánh này không dùng browser/Supabase.

### R38–R39: hành vi PERM-03 đã thấy trên máy, chưa đủ nghiệm thu

- **R38 — TEST_DEFECT:** phiên PERM-03 độc lập, APK/AVD sạch. Deny đầu đúng, hai quyền chỉ có `USER_SET`. Lần hai thấy cùng chữ “Don’t allow” nhưng resource ID là `permission_deny_and_dont_ask_again_button`; harness chỉ biết ID lần đầu nên dừng trước lần Deny thứ hai. Lỗi cũng đã được ghi nhận trong hồ sơ Day103. Niêm phong NOT_ACCEPTED, cleanup PASS.
- **R39 — một correction trong cùng deadline:** replay hai XML thật của R38: RED exit 1, GREEN exit 0 (7 kiểm tra, gồm sai vòng, control trùng và disabled). Runner thao tác đúng hai nút hệ thống. Android chuyển Fine/Coarse từ chưa cấp → `USER_SET` → `USER_SET|USER_FIXED`. Lần GPS kế tiếp vẫn gọi `GrantPermissionsActivity` (Android ghi cả START và Displayed cho activity trung gian); không dùng số START để suy ra có hộp thoại tương tác. Log gắn đúng UID/request interval ghi cặp kết quả `6/6 → 7/7 → 2/2`: hai lần người dùng từ chối, lần cuối tự bỏ qua vì quyền đã bị cố định, không có thao tác Deny thứ ba. [Hướng dẫn Android về từ chối lâu dài](https://developer.android.com/training/permissions/requesting.html#deny) và [schema mã kết quả AOSP](https://android.googlesource.com/platform/frameworks/proto_logging/%2B/97b1646e1fa20bd67d56d64ccd10a43af20c48f3/stats/atoms.proto) là cơ sở đối chiếu, không thay thế log của lượt chạy.
- **Fallback:** xem 9 PNG; hai ô ban đầu trống, nhập đúng fixture, Apply hiện đã chọn, sau Confirm launcher trả `10.7769, 106.7009` một lần. Không có kết quả GPS/Confirm trước thao tác Confirm. Replay log giữ oracle đếm START cũ ở trạng thái rejected; oracle đối chiếu mã kết quả theo UID và ba request interval qua **chẩn đoán**, không hồi tố acceptance.
- **Vì sao chưa PASS:** gỡ APK thành công, lần kiểm package ngay sau gỡ qua, các lệnh restore location/airplane/Wi-Fi/font đều exit 0. Tuy nhiên ở mẫu đọc lại toàn bộ đầu tiên, `pm list packages` timeout sau khoảng 2 giây; không có hai mẫu hoàn chỉnh nên không chứng minh được rollback. Owned stop PASS, AVD gốc/gate không đổi; **cleanup FAIL, acceptance NOT_ACCEPTED**, sealer exit 1. Không reboot bản sao để suy ngược trạng thái lúc đã dừng. Không mở thêm lượt sửa cùng R38–R39 ngoài envelope.
- **Sửa tiếp theo đã kiểm tra cục bộ:** chỉ coi timeout của phép **đọc** là mẫu thiếu và reset chuỗi khớp, không lặp lệnh ghi settings, vẫn đòi hai mẫu đầy đủ trong deadline. Replay biên nhận timeout R39: RED exit 1 / GREEN exit 0, 4 kiểm tra; các mẫu đọc tiếp là giả lập nên native rollback chưa được chứng minh. Với lượt mới, khóa oracle mã Android trước dispatch và liên kết với XML, thao tác và cleanup.

### R40–R41: nghiệm thu PERM-01, phân biệt lỗi runner với GPS

- **R40:** quyền chưa cấp → Permission Controller thật, Precise, “While using the app” → GPS trong 5.026 ms → Confirm đúng tọa độ. Các lệnh khôi phục trả exit 0 nhưng runner không gọi được hàm `ReadRestoreState` sau khi tạo closure PowerShell, nên không đọc lại đủ baseline. Owned stop PASS, cleanup FAIL, acceptance NOT_ACCEPTED. Không suy ra lỗi GPS hoặc sửa app.
- **R41:** sửa đúng lỗi scope của phép đọc. Replay biên nhận R40: RED exit 1, GREEN exit 0. Test xác minh timeout đọc không được tính là mẫu khớp, vẫn cần hai mẫu đầy đủ và lỗi khác vẫn được báo. Một lượt sửa trong deadline R40, APK không đổi.
- **PASS PERM-01:** quyền Fine/Coarse trước đều chưa cấp, sau chọn Precise foreground đều cấp. GPS production trả `10.7768983,106.7009` trong **4.572 ms** sau bước lấy vị trí; trước Confirm không có commit. Launcher nhận đúng kết quả sau thao tác Confirm. Đã xem ảnh hộp thoại hệ thống, trạng thái đã chọn và kết quả launcher; đối chiếu XML, trace gắn PID, command và hash. Cleanup đọc khớp hai mẫu liên tiếp, gỡ APK, serial/ports/process trống, gate và AVD gốc không đổi. Runner và validator exit 0. Không thấy mẫu fatal/ANR/platform-error trong log R41; không suy rộng sang toàn Day.
- **Còn lại:** `PERM-03/04/05`, 7 hành trình TalkBack, các mục visual/diagnostics chưa đủ. R39 không được hồi tố thành PASS; cần lượt PERM-03 có cleanup và quyết định Android theo UID/request trên cùng phiên.

### R42: bắt được cửa sổ hệ thống đang mở, trước khi có nút

- `PERM-03` dừng trước Deny lần đầu. Root XML thuộc Permission Controller nhưng chỉ có `FrameLayout` cao 0, không có node con. PNG cùng checkpoint cho thấy màn picker đã bị làm tối, chưa vẽ nút; log gắn PID/UID ghi yêu cầu quyền đang xử lý và hệ thống khởi tạo activity. Đây là lỗi xác định trạng thái sẵn sàng của harness, không phải lỗi từ chối quyền của app.
- R42 runner exit 1, validator exit 1: **NOT_ACCEPTED**. Cleanup **PASS**, gồm hai mẫu đọc lại khớp sau khi gỡ APK; không có lượt thử lại trong hợp đồng một lần chạy. R39 và R42 bổ sung hai loại bằng chứng khác nhau, không gộp thành PASS.
- Replay cục bộ trên XML R42: RED 1 → GREEN 0. Quy tắc mới chỉ trả `PENDING` cho đúng root trống, cao 0, thuộc package đã cho phép và không có control; không sinh target tap. Giữ test bắt buộc đúng nút theo vòng và loại bốn biến thể sai. Chưa kiểm tra quy tắc này trên thiết bị.

### R43: cách ly mạng chặn trước cài APK

- R43 đã đưa bộ nhận diện cửa sổ chuyển tiếp R42 vào runner, nhưng **chưa vào app**. Trình tự cũ bật airplane mode rồi tắt Wi-Fi liền nhau; biên nhận có một mẫu `wifi_on=0`, sau đó chín mẫu `wifi_on=2` mặc dù default network vẫn là `none`. Không đủ hai mẫu ổn định, nên runner dừng trước cài APK; 0 thao tác app, cleanup PASS, acceptance NOT_ACCEPTED.
- Theo [mã Wi-Fi Android 15 AOSP](https://android.googlesource.com/platform/packages/modules/Wifi/%2B/refs/heads/android15-release/service/java/com/android/server/wifi/WifiSettingsStore.java#43), giá trị 2 là Wi-Fi được phép bật trong airplane mode, không tương đương Wi-Fi tắt. Cơ chế chuyển trạng thái trong mã nguồn giải thích vì sao cần kiểm chứng thứ tự; chưa kết luận tác nhân cụ thể đã đặt override trong R43.
- Replay kiểm lại journal và chuỗi mẫu R43: RED 1 → GREEN 0. Candidate tắt Wi-Fi trước, đòi hai mẫu `wifi=0, airplane=0` rồi mới bật airplane; sau đó vẫn đòi hai mẫu `none/1/0` và đọc lại sát trước install. Không chấp nhận 2, không thêm lần ghi tự động, không tăng budget. Đây là proof cục bộ của thứ tự mới, chưa thay thế lượt Android.

### R44: nghiệm thu PERM-03 trên cùng một lượt

- Trình tự cách ly mới đạt đủ hai mẫu trước/sau khi bật airplane mode và đọc lại ngay trước install. Hai cửa sổ quyền Android được chụp tại hai lần từ chối. Log Android cùng UID/request ghi `6 → 7 → 2`; Fine/Coarse chuyển sang `USER_FIXED` sau lần thứ hai, lần gọi tiếp không cần thao tác từ chối thứ ba.
- Hai ô tọa độ bắt đầu trống; Apply chỉ chọn vị trí, chưa commit. Confirm trả đúng fixture `10.7769, 106.7009` một lần. Đối chiếu PNG, XML và log; không thấy mẫu fatal/ANR/platform error trong phạm vi riêng R44. Log thô giữ local.
- Acceptance **PASS riêng D122-PERM-03**, cleanup/provenance **PASS**: hai mẫu rollback đầy đủ, APK đã gỡ, emulator/ports không còn, gate và AVD gốc không đổi. Không hồi tố R39/R42/R43 và không tính thành TalkBack PASS.
- Còn lại W4: PERM-04 cấp quyền lại trong Settings và relaunch, PERM-05 tắt dịch vụ/nhập tay/bật lại/GPS. Day122 chưa PASS; Day123 chưa bắt đầu.

### R45: PERM-05 chưa vào app, lỗi ràng buộc đường dẫn của harness

- Runner dừng sau boot API 35, trước cài APK hoặc ghi thiết lập. Helper của R44 còn khóa đường dẫn clone R44 nên từ chối clone R45 dù cả hash cấu hình và thông tin PID đúng. Journal chỉ có lệnh liệt kê thiết bị và đọc thuộc tính boot/API; 0 thao tác app.
- Biên nhận gốc giữ nguyên `NOT_ACCEPTED`, cleanup ban đầu `INCONCLUSIVE`. Lượt thu hồi riêng tái hiện đúng lỗi cũ rồi xác minh helper khóa đúng clone R45 bằng PID/thời điểm chạy/command/QEMU/ports; đọc lại không có app, dừng đúng emulator, xác minh serial/process/ports đã trống. Không dùng việc thu hồi thành bằng chứng chức năng. Trường serial trong publication ban đầu là đọc tại thời điểm niêm phong khi R46 đã dùng lại serial, không phải bằng chứng R45 còn sống.
- R46 là correction duy nhất trong deadline R45: kiểm đường dẫn chính xác trước khi boot và tiếp tục kiểm ownership mỗi lần dùng. Ca PERM-05 vẫn cần bằng chứng OFF/ON từ Android, tọa độ nhập tay khác GPS và cùng một PID với hai lần Confirm riêng.

### R46: định vị OFF đã được xác nhận; ứng dụng vẫn vào pha lấy vị trí

- Bản sao đúng R46 qua bước kiểm owner, cài đúng APK và đọc lại hai quyền đã cấp để cô lập biến dịch vụ định vị. `cmd location is-location-enabled=false` trước tap; `dumpsys location` trước cleanup cũng cho thấy `Location Setting: false` và các provider đều disabled.
- Trace đúng launcher PID 2710 ghi `checkingService → acquiringPosition`, không phải `serviceDisabled` tại checkpoint. XML có “Đang xử lý, Dùng khu vực hiện tại”. Vì code chỉ vào `acquiringPosition` sau khi `Geolocator.isLocationServiceEnabled()` trả true, đây không chỉ là thiếu nhãn trong XML. Plugin Android 5.0.2 dùng Google Play Services SettingsClient ở nhánh fused; chưa đo trực tiếp phản hồi của lớp đó hoặc phân biệt sai lệch chuyển tiếp với sai lệch ổn định.
- Runner dừng khoảng 3 giây sau khi bắt đầu lấy vị trí, trước giới hạn GPS 8 giây; không đủ bằng chứng về kết quả cuối, manual Confirm hoặc phục hồi khi ON. Phân loại `NOT_ACCEPTED`, không kết luận toàn bộ lỗi là harness hay app. Bước chẩn đoán độc lập cần đối chiếu LocationManager và plugin ở cùng thời điểm, giữ trạng thái OFF ổn định trước phát request và quan sát terminal mà không tap lại. Không đổi production trong Day122 TEST.
- Đã gỡ APK, đọc một mẫu rollback với Wi-Fi còn `2`, sau đó ADB thoát `-1073741502` khi đọc và khi dừng. Emulator/serial R46 hiện không còn, nhưng không thể tái tạo readback lịch sử: cleanup `INCONCLUSIVE` giữ nguyên. Không quy kết lỗi ADB cho thao tác tạm dừng vì chưa có bằng chứng nhân quả.
- Replay chỉ đọc bản niêm phong R46, kiểm hash/bytes nguồn, so mốc cùng đồng hồ thiết bị: thay đổi `location_mode` → `checkingService` **7.085 ms**; `acquiringPosition` → dòng cuối log **3.014 ms**, ngắn hơn deadline GPS **8.000 ms**. Phân loại `OFF_ACQUISITION_TRUNCATED`, không phải bằng chứng product timeout hoặc đạt PERM-05. Bộ phân loại có 5 test cục bộ, bao gồm ranh giới đúng 8 giây, lỗi đúng loại, lỗi muộn và trạng thái nền tảng chưa chứng minh. Biên nhận replay: `diagnostic-20261118-r46-perm05-observation.json`, SHA-256 `6c1f4462ac6bdbe543a407ecec4f9efd57955648ba6d2da823f049359d5526e4`.

### R47: nghiệm thu PERM-04 — cấp lại quyền từ Android Settings

- Từ clean state, từ chối một lần trong Permission Controller thật; cả Fine/Coarse có `USER_SET`, không có `USER_FIXED`, và picker hiển thị lỗi thiếu quyền. Tại màn quyền vị trí của đúng app PawMate, chuyển từ “Don’t allow” sang “Allow only while using the app”; không dùng `pm grant` để cấp lại. Đã đối chiếu chín PNG với XML, bao gồm màn Settings trước/sau và kết quả launcher.
- Sau khi đóng và mở lại app, tiến trình đổi từ PID 3079 sang 4478. Android xác nhận cả hai quyền vẫn được cấp. APK giữ nguyên hash đã khóa; GPS nhận fixture `10.7768983,106.7009` sau **4.248 ms** (4,248 giây kể từ pha lấy vị trí). Launcher bắt đầu ở `RESULT: NONE`; chỉ trả kết quả sau thao tác Confirm.
- Runner và sealer exit 0. **Acceptance PASS riêng PERM-04**, cleanup/provenance **PASS**: hai mẫu trạng thái khớp liên tiếp sau khôi phục, APK QA đã gỡ, tiến trình/serial/ports trống, gate và cấu hình AVD không đổi. Không thấy mẫu fatal/ANR/platform error trong phạm vi R47; log thô chỉ giữ local.
- **Còn lại W4:** PERM-05. R47 không thay thế hoặc sửa kết quả R46, không tính thành TalkBack hay full Day122.

### R48: nghiệm thu PERM-05 — tắt định vị, nhập tay và bật lại

- Trên clone API 35 cách ly mạng, Android đọc `location_enabled=false` và tất cả provider tắt ở hai mẫu trước khi mở launcher, rồi đọc lại ngay trước/sau một lần bấm GPS. Log đúng PID 3378: `checkingService → serviceDisabled` sau **55 ms**, không vào `acquiringPosition`. Ảnh và XML cùng có dòng “Định vị đang tắt. Hãy chọn trên bản đồ hoặc nhập tọa độ.”
- Tọa độ bắt đầu trống, nhập `10.55,106.55`; Apply tạo trạng thái đã chọn, không trả kết quả trước Confirm. Android ON lại và giữ nguyên PID, APK cùng hai quyền. Sau một lần gọi GPS mới và inject fixture, app trả `10.7768983,106.7009` trong **3,691 giây**, rồi mới trả kết quả launcher sau Confirm.
- Đã xem chín cặp PNG/XML; runner và sealer exit 0. **Acceptance PASS riêng PERM-05**, cleanup/provenance **PASS**: khớp hai mẫu rollback, APK gỡ, serial/PID/ports trống, AVD gốc và gate không đổi. Không có mẫu fatal/ANR/platform error trong log riêng R48; log thô giữ local. Không chứng minh live tile hoặc TalkBack.
- R48 chứng minh kịch bản OFF ổn định trước mở app theo hợp đồng. R46 tắt sau khi launcher đã mở và từng vào acquiring; lịch sử R46 vẫn NOT_ACCEPTED, không suy ra nguyên nhân plugin hoặc khẳng định mọi trường hợp đổi nóng đã ổn. Không đổi timeout, production hoặc kết quả cũ.

## Triage visual độc lập

Đã xem ảnh 360×800 gốc của Register và Write Review: vùng nút Back chồng thanh trạng thái, và Write Review còn có chữ tiêu đề chồng icon hệ thống. Hai màn đều dùng `SafeArea(top: false)`; Register đặt Back cách mép trên 16dp, Write Review có padding trên 8dp và hàng 56dp. Đây là bằng chứng trực tiếp của lỗi bố cục ở viewport đã xem, không phải bằng chứng Back không nhận tap. Giữ nguyên bốn row safe-area FAIL ở 360/430; cần native hit-test trên fixture route đúng (Back nhìn thấy, thao tác và màn đích), rồi mới phân mức tác động. Không sửa UI production trong lượt TEST.

## Kiểm chứng và ranh giới

- APK QA đã khóa SHA-256 `13255fa754bc8608338bb3da5133b5ebd1079cf6a98e7ea2769d2eb6cf14f43b`. R33 đối chiếu 852 file bảo vệ và 233 đầu vào build; không build lại APK vì chỉ sửa harness PowerShell.
- 175/175 kiểm thử Node harness hiện có, 0 skip; coverage 92,27% dòng trong phạm vi các module Node đã chạy, không đại diện PowerShell/app. Kiểm thử PowerShell dùng biên nhận thực, XML hợp lệ/không hợp lệ và bản ghi quyền thiết bị cũ. Build R28 exit 0 và APK hợp lệ; warning Kotlin được giữ lại.
- Không coi APK cài thành công, launch thành công, hoặc cleanup PASS là ca quyền vị trí PASS. Không chia sẻ log thô có kết quả quét cần kiểm tra.
- Mốc visual vẫn là 78 PASS / 7 FAIL / 28 cần capture trên 113; TalkBack thật 0/7. Các thiếu hụt này và diagnostics lịch sử độc lập với ca quyền vị trí. Day123 chưa được mở.
- Trước R37 chưa có ca hệ thống đạt. R32/R33/R34: publication tách acceptance `NOT_ACCEPTED` (validator exit 1) khỏi cleanup `PASS`. Gate Day122 gốc nguyên trạng. Day122 vẫn BLOCKED.
- R35: acceptance `NOT_ACCEPTED`, cleanup `FAIL`, sealer exit 1. Scan có 0 dòng khớp mẫu fatal/ANR/platform error trong log của **riêng R35**; không suy ra cả lane sạch. Một file log thô được đánh dấu cần kiểm tra và giữ local.

## Hồ sơ

- R32: `publication-20261110-r32-terminal/manifest.json` — SHA-256 `8ab2c89bfa317d16587272e5795bab176fd2d1a1659b19517943672987e90e74`.
- R33: `publication-20261111-r33-terminal/manifest.json` — SHA-256 `d3872dcf8a8c37fe1f17221714a20305c2779509bd2842b3f429f425926aa536`.
- R34: `publication-20261111-r34-terminal/manifest.json` — SHA-256 `7b06a2eabf0cfd31874cf5b34ea0f27369a83a09fffdd43c8ea4a50ea2faef71`.
- R35: `publication-20261111-r35-terminal/manifest.json` — SHA-256 `852c3a0206fd08bef5d4d109a0b076bccee790563e56e2212a15a417ad48de92`.
- R36: `publication-20261111-r36-terminal/manifest.json` — SHA-256 `249399d041f965b5f5ec9125179a80592f7f91c595e3a1d7da4c91f85f6f426e`.
- R37: `publication-20261111-r37-terminal/manifest.json` — SHA-256 `a34b9ce55de1079680ce7e41954a05129c4624b5adef15197eee0c40763636d9`.
- R38: `publication-20261111-r38-terminal/manifest.json` — SHA-256 `150dcbd264341d00a261981b8a28abdc25697631723f7830a5343b3d9b86a2ab`.
- R39: `publication-20261111-r39-terminal/manifest.json` — SHA-256 `af85400e8fa8ab4c897dbe713212c9474037699f0119e1ba62647dc37724a590`.
- R39 chẩn đoán bổ sung: `diagnostic-20261111-r39-permission/decision-replay.json` — SHA-256 `1370b6969b280084e52c04ee59eebdd4dee293103c328e50235be223d0049cf5`.
- R40: `publication-20261111-r40-terminal/manifest.json` — SHA-256 `8a63cf24e6db77b0a685aa5685cff2518aa290bc7e4c2414d310644e2f225985`.
- R41: `publication-20261111-r41-terminal/manifest.json` — SHA-256 `1d255982eab86799a6acbed4a0b798590c19433f4f26a839110730e2ad7f8af9`.
- R42: `publication-20261111-r42-terminal/manifest.json` — SHA-256 `86bb350af0d0a11ef361a88b8819f3a99d3fa690d0351aafe4a08970fc79f24b`.
- R43: `publication-20261111-r43-terminal/manifest.json` — SHA-256 `a4b539e6a589a372491bab0923c323b6ce1412e33cccae8fa939ef5d8384678c`.
- R44: `publication-20261111-r44-terminal/manifest.json` — SHA-256 `4bce5adf8421e51250537f20a377b58c7db1efd1abc28e1ec98d8918d4a1389c`.
- R45: `publication-20261118-r45-terminal/manifest.json` — SHA-256 `639b24ab8c4052fa150e0e30793116d3408c77c1676ceea1046c2ddde47e8ca3`; thu hồi owner riêng `r45-owner-recovery-20261118.json` — SHA-256 `22edbc2d495ef651d4eafbcad5dec8dc685d3e6586de5054b2c197ca844bd2ca`.
- R46: `publication-20261118-r46-terminal/manifest.json` — SHA-256 `4c89bdad5c5439810c1d40597225d06addf027a30bd0de9edec69bce944e9a30`.
- R47: `publication-20261118-r47-terminal/manifest.json` — SHA-256 `785f1f3175935eb61af08eb00ee14857981568bfc61bad00b22b8cc07478ca9e`.
- R48: `publication-20261118-r48-terminal/manifest.json` — SHA-256 `f90dc8c0cc18957dbccbbe78620f3a5f98fbe1c915df180202a35408e42fcd8e`.
- Tổng hợp 5/5: `native-permission-reconciliation-20261118.json` — SHA-256 `5cb01a0807b44cdcb4a8877d3e671fd4c7ba7d49475e7ee2f07d9ed9c10b2e2c`.
