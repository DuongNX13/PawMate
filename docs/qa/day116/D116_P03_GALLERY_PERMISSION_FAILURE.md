# D116-P03 — Lỗi quyền chọn ảnh chưa được xử lý

Ngày15/10/2026. **OPEN / PRODUCT_DEFECT**, proof widget với plugin boundary double, không phải native permission proof. Không sửa production trongR11.

## Tái hiện và nguyên nhân

1. Mở P1-06 Pet Form hoặc P2-02 Create Lost Alert,320×568,text1/1.3/2; draft tênMochi/giốngPoodle.
2. Tap actual avatar/gallery CTA. Với Rescue, chọn actual sheet `Chọn ảnh`.
3. Plugin trả `PlatformException(code: photo_access_denied)`.
4. Expected: xử lý lỗi có kiểm soát, feedback tiếng Việt/live-region, giữ draft và ảnh cũ, cho nhập form hoặc chọn ảnh lại; không exception thoát callback.
5. Actual: exception thoát `_CreatePetScreenState._pickAvatar` và `RescueCreateNotifier.pickMedia`→`_showMediaPicker`; không có feedback lỗi quyền. Draft vẫn giữ, CTA còn reachable; không claim app crash/native reproduction.

`media-permission-witness-r11` exit1:6cancelPASS,6deniedERROR ởhai owner×ba scale. `analyze-media-witness-r11` exit0. Không correction sản phẩm/retry lấy xanh/full suite mới.

Error code là thật ở dependency đã resolve: `D:/PubCache/hosted/pub.dev/image_picker_ios-0.8.13+6/ios/image_picker_ios/Sources/image_picker_ios/FLTImagePickerPlugin.m`, method`errorNoPhotoAccess`, line434; version0.8.13+6 khớp pubspec.lock/package_config. Đây là proof đường xử lý khi plugin trả lỗi, không chứng minh hệ điều hành đã thực sự từ chối quyền trong lượt này. Android Photo Picker có thể trả null khi hủy; nhánhnull đãPASS, không suy diễn mọi nền tảng phát cùng error.

## Traceability chính xác

**Không gán lỗi quyền gallery vàoST-16.** SRS State_Coverage row19 định nghĩaST16=`Media Upload Failure`, trigger upload ảnh/video lỗi, CTA tải lại/xóa media. Witness này xảy ra trước chọn/upload. PrefixST16 trong tên raw exploratory tests là alias gán nhầm khi dựng witness; giữ nguyên rawlog để không sửa lịch sử, **zeroST16binding được đóng hoặc đổi sangPRODUCT_DEFECT từ lượt này**. Không lấy6cancelPASS làm6obligationPASS. Ma trận vẫn93TESTED+5N/A+51REVIEW+1RECONCILIATION,52open, kèm blocker sản phẩm mớiD116-P03.

## Deviation đề xuất — chưa thực thi

Narrow allowlist cần mở:

- `mobile/lib/features/pets/presentation/create_pet_screen.dart`: catch lỗi chọn avatar, feedback tiếng Việt/semantics, không đổi save/data/navigation.
- `mobile/lib/features/rescue/application/rescue_create_provider.dart`: catch lỗi chọn ảnh/video, giữ draft/media và clear busy đúng; mounted/session guard để kết quả muộn không sửa phiên đã đổi.

Không redesign hoặc sửa router/API/backend/flags/SRS/assets/lock/toolchain/nav. Snapshot exact dirty preimages trước sửa. Chỉ bắt nhóm lỗi cần xử lý; không dùng catch rộng để nuốt lỗi lập trình. Giữcancelnull không tạo error. Add delayed-cancel/dispose/session-change/retry tests khi liên quan. Không gọinative permission làPASS từmock.

ĐóngD116-P03 chỉ sau RED6 hiện tại→GREEN cùng đường tap, feedback/live-region, draft/media giữ nguyên và chọn lại hoạt động; thêm video-gallery branch, focused/affected/full/analyze/build, original-state/nav/protected hashes. Tối đa một evidence-based harness correction mỗi failure class; không reset lịch sửSTOPPED.

Deviationproduction hiện đã duyệt chỉMap/Nav; hai file trên chưa nằm trongallowlist. Cần mở đúng phạm vi này trước sửa, không tự mởDay117 hoặc dùngtest xanhR10 thay proofR11.

[Log witness](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-permission-witness-r11.stdout.log>), [Execution result](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-permission-witness-r11.result.json>), [RED Pet text2](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-captures/R11-P106-denied-text2-0.png>), [RED Rescue text2](<D:/My Playground/PawMate/output-evidence/ui-v033-v034-runtime/day-116/closure-20261015-r11/media-captures/R11-P202-denied-text2-0.png>).

Retrospective: phải đọc trigger State_Coverage trước gánID test; lỗi permission không thay proof upload. Quy tắc source/evidence đã có; không thêm rule toàn cục.
