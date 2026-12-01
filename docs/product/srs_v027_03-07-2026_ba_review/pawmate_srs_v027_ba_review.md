# PawMate SRS v0.27 - BA Review for Dev/Test Readiness

## Kết luận tổng quan
- Hai workbook đã bám đúng nguồn v0.27 ở mức ảnh, sheet và nhãn chính; các nhãn cũ quan trọng không còn trong scan.
- Chưa nên xem là SRS tối ưu cho dev/test nếu chưa siết lại cột item spec: nhiều dòng vẫn mô tả theo template, chưa đủ điều kiện enable/disable, data rule, expected result và phân biệt read-only/editable.
- Không nên sửa format hàng loạt bằng cách thêm/xóa dòng tự do; nên cập nhật nội dung trong khung hiện có hoặc chỉ thêm dòng khi có approval format.

## Nguồn đã đối chiếu
- SRS Phase 1: `D:\My Playground\PawMate\docs\product\srs_v027_03-07-2026_content_updated\PawMate_SRS_Phase1_03-07-2026_v0.27_content_updated.xlsx`
- SRS Phase 2: `D:\My Playground\PawMate\docs\product\srs_v027_03-07-2026_content_updated\PawMate_SRS_Phase2_03-07-2026_v0.27_content_updated.xlsx`
- Snapshot thiết kế v0.27: `D:\My Playground\PawMate\docs\design\artifacts\manual_figma_snapshots\2026-07-02_v027_current_state`
- Figma live spot-check: node `382:87269` trả về text `Xác minh mã OTP`, font Be Vietnam Pro ExtraBold 28/36.

## Phase 1 - Scorecard
| Lớp chất lượng | Điểm /5 | Nhận xét ngắn |
|---|---:|---|
| Mục tiêu & độc giả | 3 | Mục tiêu có thể hiểu nhưng cần viết rõ actor/trigger ở các màn nghiệp vụ. |
| Cấu trúc | 4 | Template ổn, nhưng item spec cần sát mật độ UI hơn. |
| Logic | 4 | Luồng chính nhìn chung bám thiết kế; cần tránh nhãn cũ và diễn giải thiếu nguồn. |
| Độ đầy đủ | 3 | Thiếu liên kết state/error ở nhiều màn nếu dùng để viết testcase. |
| Bằng chứng | 4 | Có ảnh v0.27 trong workbook/snapshot; cần thêm mapping mã màn-state. |
| Tiếng Việt | 4 | Dễ đọc hơn bản cũ, nhưng cần thống nhất thuật ngữ testable. |
| Khả năng sử dụng | 3 | Dùng được cho BA/dev, chưa tối ưu cho tester mới nếu thiếu expected outcome. |
| Cơ học | 4 | Workbook có ảnh/merge, cần spot-check render trước mỗi lần giao. |

### Số liệu cơ học
- Sheet: 20; ảnh package: 91; ảnh openpyxl: 91; merged ranges: 2018.
- Risk counts: `{"generic_item_spec": 11, "ambiguous_default_or_range": 10}`
- Sample item metrics:
  - `P1-01 01_Onboarding`: item=9, generic=5, ambiguous=4.
  - `P1-02 02_Login`: item=9, generic=5, ambiguous=3.
  - `P1-03 03_Register`: item=10, generic=4, ambiguous=3.
  - `P1-04 04_OTP_Verification`: item=9, generic=4, ambiguous=2.
  - `P1-05 05_Pet_List`: item=9, generic=7, ambiguous=4.

## Phase 2 - Scorecard
| Lớp chất lượng | Điểm /5 | Nhận xét ngắn |
|---|---:|---|
| Mục tiêu & độc giả | 3 | Mục tiêu có thể hiểu nhưng cần viết rõ actor/trigger ở các màn nghiệp vụ. |
| Cấu trúc | 3 | Template ổn, nhưng item spec cần sát mật độ UI hơn. |
| Logic | 4 | Luồng chính nhìn chung bám thiết kế; cần tránh nhãn cũ và diễn giải thiếu nguồn. |
| Độ đầy đủ | 3 | Thiếu liên kết state/error ở nhiều màn nếu dùng để viết testcase. |
| Bằng chứng | 4 | Có ảnh v0.27 trong workbook/snapshot; cần thêm mapping mã màn-state. |
| Tiếng Việt | 4 | Dễ đọc hơn bản cũ, nhưng cần thống nhất thuật ngữ testable. |
| Khả năng sử dụng | 3 | Dùng được cho BA/dev, chưa tối ưu cho tester mới nếu thiếu expected outcome. |
| Cơ học | 4 | Workbook có ảnh/merge, cần spot-check render trước mỗi lần giao. |

### Số liệu cơ học
- Sheet: 20; ảnh package: 95; ảnh openpyxl: 95; merged ranges: 2006.
- Risk counts: `{"generic_item_spec": 8, "ambiguous_default_or_range": 6, "editable_type_on_detail": 2}`
- Sample item metrics:
  - `P2-01 01_Rescue_Home`: item=11, generic=7, ambiguous=6.
  - `P2-02 02_Create_Lost_Alert`: item=10, generic=3, ambiguous=2.
  - `P2-03 03_Lost_Info_Form`: item=9, generic=5, ambiguous=2.
  - `P2-04 04_Case_Detail`: item=11, generic=5, ambiguous=2.
  - `P2-05 05_Rescue_Map`: item=10, generic=4, ambiguous=2.

## Findings ưu tiên
### Phase 1
- `Phase 1-BA-001` `major` `item-spec/testability`
  - Location: 01_Onboarding (5/9), 02_Login (5/9), 05_Pet_List (7/9), 07_Home_Screen (8/10), 09_Vet_List (9/11), 10_Vet_Detail (10/11), 11_Write_Review (5/9), 12_Health_Timeline (6/10), 14_Reminder_Calendar (9/10), 15_Notification_Center (8/9)
  - Problem: Nhiều item spec vẫn mang tính template, mô tả theo kiểu 'theo screenshot' hoặc 'theo flow' thay vì hành vi kiểm thử được.
  - Evidence: 11 screen sheets có >=50% item rows generic.
  - Impact: Dev không biết điều kiện enable/disable, dữ liệu nguồn, expected result; tester khó tách REQ_ID và viết expected outcome.
  - Recommended fix: Viết lại cột Giải thích bổ sung theo mẫu: mục đích nghiệp vụ, dữ liệu nguồn, điều kiện hiển thị, sự kiện khi tap/input, expected result, state/error liên quan.
- `Phase 1-BA-002` `major` `business-rules`
  - Location: 01_Onboarding (4), 02_Login (3), 03_Register (3), 05_Pet_List (4), 09_Vet_List (4), 10_Vet_Detail (5), 12_Health_Timeline (3), 14_Reminder_Calendar (4), 15_Notification_Center (4), 16_Profile (3)
  - Problem: Default/range của nhiều item còn mơ hồ: 'Theo data', 'Tap action', 'Disabled khi điều kiện chưa hợp lệ'.
  - Evidence: 10 screen sheets có ít nhất 3 item dùng default/range chưa đủ cụ thể.
  - Impact: Không đủ để implement validation, state machine hoặc test boundary/negative case.
  - Recommended fix: Thay bằng điều kiện cụ thể: field nào bắt buộc, min/max, enum, trạng thái disabled/enabled, API/cache source, rule khi data rỗng.

### Phase 2
- `Phase 2-BA-001` `major` `item-spec/testability`
  - Location: 01_Rescue_Home (7/11), 03_Lost_Info_Form (5/9), 07_Case_Status_Update (8/10), 09_Adoption_Swipe_Deck (7/9), 10_Adoption_Profile (8/11), 12_Shelter_Chat (7/8), 13_Health_Hub (8/10), 16_Profile_Controls (6/9)
  - Problem: Nhiều item spec vẫn mang tính template, mô tả theo kiểu 'theo screenshot' hoặc 'theo flow' thay vì hành vi kiểm thử được.
  - Evidence: 8 screen sheets có >=50% item rows generic.
  - Impact: Dev không biết điều kiện enable/disable, dữ liệu nguồn, expected result; tester khó tách REQ_ID và viết expected outcome.
  - Recommended fix: Viết lại cột Giải thích bổ sung theo mẫu: mục đích nghiệp vụ, dữ liệu nguồn, điều kiện hiển thị, sự kiện khi tap/input, expected result, state/error liên quan.
- `Phase 2-BA-002` `major` `business-rules`
  - Location: 01_Rescue_Home (6), 09_Adoption_Swipe_Deck (4), 10_Adoption_Profile (5), 12_Shelter_Chat (4), 14_Notification_Preferences (3), 16_Profile_Controls (3)
  - Problem: Default/range của nhiều item còn mơ hồ: 'Theo data', 'Tap action', 'Disabled khi điều kiện chưa hợp lệ'.
  - Evidence: 6 screen sheets có ít nhất 3 item dùng default/range chưa đủ cụ thể.
  - Impact: Không đủ để implement validation, state machine hoặc test boundary/negative case.
  - Recommended fix: Thay bằng điều kiện cụ thể: field nào bắt buộc, min/max, enum, trạng thái disabled/enabled, API/cache source, rule khi data rỗng.
- `Phase 2-BA-003` `major` `screen-role`
  - Location: 04_Case_Detail (3), 08_Case_Discussion (3)
  - Problem: Một số detail/profile/discussion sheet đang dùng item type như Textbox/Segmented control/Media picker, dễ hiểu nhầm là màn chỉnh sửa.
  - Evidence: 2 screen sheets detail-like có editable item types.
  - Impact: Dev có thể dựng input thay vì read-only display; testcase sẽ sai actor và sai quyền thao tác.
  - Recommended fix: Phân biệt rõ `Read-only display` và `Editable input`; với detail screen, dữ liệu nhập ở form trước phải hiển thị lại dưới dạng info field/card.

## Chuẩn viết SRS đề xuất để dev/test dễ dùng
Áp dụng cho mỗi sheet màn hình, giữ nguyên format hiện tại nếu có thể:

1. `Overview`: 3-5 câu, gồm mục tiêu màn, actor, pre-condition, trigger, output sau hành động chính.
2. `Điều hướng / impact liên màn hình`: giữ 4 dòng cố định: Entry points, Primary outbound, Shared state, Fallback/error handoff.
3. `Item spec`: mỗi item phải là một phần tử UI thật hoặc nhóm UI có hành vi chung; mô tả đủ type, default, range/rule, required, validation, event, expected result. Tránh câu chung như `theo screenshot`, `theo flow`, `tap action` nếu không nêu kết quả sau tap.
4. `Permission`: nêu rõ ai thấy/ai thao tác, đặc biệt owner-only như đổi trạng thái cứu hộ.
5. `State coverage`: mỗi màn phải map tới loading, empty, validation error, network/offline, success/failure nếu có trong state pack.
6. `Test note`: chuyển yêu cầu thành câu testable dạng `Khi... thì hệ thống...`; tránh câu chỉ mô tả giao diện.

## Matrix kiểm thử nên sinh từ SRS
| Nhóm | Cần có trong SRS | Test technique phù hợp |
|---|---|---|
| Form | Required, format, min/max, media/location/date | Equivalence Partitioning + Boundary Value |
| CTA/Navigation | Entry, outbound, retained state | Use Case / E2E Flow |
| Status | State hiện tại, allowed/forbidden transitions, owner role | State Transition |
| Permission | Owner/user/shelter/guest visibility | Decision Table |
| Error/Offline | Trigger, UI copy, retry/recovery | Negative + Error Guessing |
| Map/Location | permission, unavailable service, fallback list | Integration + Negative |

## Thứ tự sửa đề xuất
1. Chốt glossary: `Chưa thấy`, `Đã thấy`, `Đang tìm nhà`, `Nhận nuôi`, `Xem thêm`, `Thêm thú cưng`.
2. Bổ sung state coverage per sheet bằng mã ST-xx, không chỉ để ảnh state ở cuối workbook.
3. Chuẩn hóa Overview và Impact theo mẫu 4 dòng để dev/test không phải suy luận flow.
4. Mở rộng item spec cho các màn mật độ cao: Home, Pet List/Form, Vet Finder/Detail, Rescue Home/Detail/Map, Adoption Swipe/Profile/Request.
5. Sau khi sửa text, render lại workbook để kiểm tra merge/text overflow/ảnh.

## Mẫu rewrite một dòng item spec
Ví dụ với `P2-04 Case Detail / Status badge`:
- Không nên: `Hiển thị đúng vai trò theo screenshot v0.27`.
- Nên: `Hiển thị trạng thái case lấy từ lost_case.status. Giá trị hợp lệ: Chưa thấy, Đã thấy. User thường chỉ xem; chỉ owner mới có thể chuyển trạng thái ở P2-07. Khi status = Đã thấy, badge màu xanh và CTA bình luận vẫn cho xem discussion nhưng không cho gửi cập nhật mới nếu rule sản phẩm quy định đóng case.`

## Giới hạn review
- Review này không ghi đè workbook. Các nhận xét dựa trên hai file SRS được cung cấp, snapshot v0.27 local và một spot-check Figma live node.
- Một số cảnh báo scan là heuristic; cần spot-check trực quan từng sheet trước khi quyết định sửa hàng loạt.
