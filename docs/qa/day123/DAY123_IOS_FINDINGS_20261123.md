# Day 123 iOS findings · 23/11/2026

Nguồn: run GitHub Actions 45149905441, nhánh `baseline/v033-v034-day122`.
Bằng chứng: `output-evidence/ui-v033-v034-runtime/day-123/run-45149905441/`.
Run 45140762508 bị treo ở bước `flutter drive` (lỗi harness, đã thêm giới hạn 15 phút mỗi máy), không dùng làm bằng chứng.

Run 45155934359 (sửa chụp ảnh): 38/38 ảnh có nội dung thật, 0 ảnh đen. So Figma v0.34 đủ 19/19 màn: 12 màn qua Figma MCP chính thức (23/11), 7 màn còn lại qua figma_mcp_suite (plugin desktop, 24/11) vì gói Starter hết lượt gọi.

## Kết quả chạy

- Build iOS simulator, không ký: đạt.
- Render 19 màn × 2 máy (iPhone SE, iPhone Pro Max): 38/38 chạy hết, không exception.
- Safe area và home indicator khớp simulator; bottom nav không chồng home indicator.

## Lỗi ghi nhận (sửa ở Day 124, không sửa trong Day 123)

| Mã | Mức | Lỗi | Bằng chứng |
| --- | --- | --- | --- |
| D123-IOS-NAV-001 | P2 | Bottom nav to hơn spec: icon 28pt (`AppControlSize.bottomNavIcon`) trong khi SRS ghi 24pt. Trên máy có home indicator, inset 34pt làm thanh nhìn cao ~104pt; inset đúng contract SRS nhưng ảnh thiết kế P1-05 không vẽ, cần Design chốt cách thể hiện. Ảnh hưởng cả Android. Chủ sản phẩm chốt sửa ở Day 124 (23/11/2026). | `promax/D123-promax-p1-05-top.png`, `se/D123-se-p1-05-top.png` |
| D123-IOS-UI-001 | P2 · chủ sản phẩm chốt 23/11/2026: theo Figma (icon-only), sửa ở Day 124 | Bottom nav lệch v0.34: Figma `v0.34/FR/* · Universal Large` và `LOCKED/NAV/v0.33/ICON_ONLY/*` dùng nav chỉ có icon; build hiển thị icon + nhãn chữ, nên thanh cao hơn. Gộp với D123-IOS-NAV-001 khi sửa. | `compare-figma-vs-ios.jpg`, 12/12 màn |
| D123-IOS-UI-002 | P1 · chủ sản phẩm chốt 24/11/2026 | DT-04 Rescue Expanded: Figma là bản đồ toàn màn với sheet 5 ca phủ lên; build là bản đồ nhỏ và danh sách bên dưới. | `figma-v034-large/dt-04.png` |
| D123-IOS-UI-003 | P1 · chủ sản phẩm chốt 24/11/2026 | DT-05 Rescue Selected: Figma có thẻ ca được chọn nổi trên bản đồ với nút "Xem chi tiết"; build không thể hiện trạng thái chọn. | `figma-v034-large/dt-05.png` |
| D123-IOS-UI-004 | P1 · chủ sản phẩm chốt 24/11/2026 | P1-12 và P1-14: Figma dùng nút tròn "+"; build dùng nút viên thuốc "Thêm sự kiện" / "Thêm lịch". | `figma-v034-large/p1-12.png`, `p1-14.png` |
| D123-IOS-UI-005 | P1 · chủ sản phẩm chốt 24/11/2026 | P2-05 Rescue Map: Figma có nền bản đồ và sheet "Gần bạn nhất (2)"; build chỉ có vòng bán kính trên nền trống và danh sách thường. | `figma-v034-large/p2-05.png` |
| D123-IOS-UI-006 | P2 | P2-01: "Xem thêm" là dòng có mũi tên trong Figma, là nút viền trong build. P1-10: ảnh phòng khám thật trong Figma, ảnh minh họa trong build (có thể do fixture). | `figma-v034-large/p2-01.png`, `p1-10.png` |
| D123-IOS-UI-007 | P1 | P1-16 Profile: Figma tách từng mục "Cài đặt hệ thống" thành thẻ riêng có icon nền và thẻ thú cưng lớn 2 cột; build gộp thành một danh sách và thẻ thú cưng nhỏ. | `figma-v034-large/p1-16.png`, `compare-figma-vs-ios-2.jpg` |
| D123-IOS-UI-008 | P1 | P2-08 Thảo luận ca tìm: Figma hiển thị bình luận dạng bong bóng, có trả lời lồng (thụt lề) và ảnh đính kèm; build là danh sách phẳng không có khung. | `figma-v034-large/p2-08.png` |
| D123-IOS-UI-009 | P1 | P2-13 Sức khỏe thú cưng: Figma có điểm sức khỏe "92", nhãn "KHỎE MẠNH", ô công cụ màu (xanh/cam) và thẻ lịch nhắc có khối ngày "MAI 24"; build thiếu điểm sức khỏe, ô công cụ trắng, lịch nhắc là dòng chung chung. | `figma-v034-large/p2-13.png` |
| D123-IOS-UI-010 | P1 | DT-01 Hồ sơ thú cưng: Figma tiêu đề "Hồ sơ của Mochi", avatar lớn ở giữa, nhóm "Thông tin sức khỏe" trong một thẻ, thẻ microchip riêng và nút chính "Chỉnh sửa hồ sơ"; build dùng thẻ đầu trang ngang, lưới 6 ô và nút viền "Quay lại danh sách". | `figma-v034-large/dt-01.png` |
| D123-IOS-UI-011 | P2 | DT-03: tiêu đề Figma "Lịch sử nhận nuôi", build "Đơn nhận nuôi của tôi". Frame Figma là trạng thái rỗng, build là trạng thái có dữ liệu nên chưa so được bố cục danh sách. | `figma-v034-large/dt-03.png` |
| D123-IOS-UI-012 | P2 | P2-04 Chi tiết tin báo: nút "Bình luận" trong Figma là thanh lớn bo tròn có icon đậm; build mỏng hơn. Nhãn "LOÀI/GIỐNG/MÀU" viết hoa trong Figma, viết thường trong build. | `figma-v034-large/p2-04.png` |
| D123-IOS-UI-013 | P2 | P2-12 Shelter Chat: Figma avatar và tên trung tâm căn trái trong thẻ, build căn giữa; nút gửi trong Figma luôn tô màu, build xám khi ô nhập trống. | `figma-v034-large/p2-12.png` |
| D123-IOS-A11Y-001 | P2 | Tương phản chữ thấp: banner "Bật định vị…" (P1-08), "T2" (P1-14), "CÀI ĐẶT HỆ THỐNG" (P1-16), "TRƯỚC ĐÓ" (P1-15 Pro Max), nút ở P2-05. | `*/response.json` |
| D123-IOS-A11Y-002 | P2 | Vùng chạm dưới 44pt: P1-15 (cao 28), P2-08 (rộng 40), P1-07 SE (cao 6, có thể là thanh cuộn). | `*/response.json` |
| D123-IOS-A11Y-003 | P2 | Vùng chạm thiếu nhãn: thẻ ảnh P2-01, DT-04, DT-05; nút 56×56 ở P1-09. | `*/response.json` |

## Run tương tác (45167714731)

Cả hai máy, render 19/19 và tương tác 3/3 PASS ở lần chạy đầu, không cần retry:

- Vuốt từ mép trái quay lại màn trước: PASS.
- Bàn phím ảo không che ô nhập (SE: inset 221pt, ô nhập đáy 237, vùng nhìn thấy tới 446): PASS.
- Date picker và action sheet kiểu Cupertino, nằm trong màn hình, đóng bằng "Hủy": PASS.

Run 45159409897: SE PASS, Pro Max treo ở "Waiting for VM Service port" (lỗi harness lần 2, đã thêm retry). Không dùng làm bằng chứng Pro Max.

## Trạng thái sau Day 124 (24/11/2026)

Mọi lỗi P1 và P2 iOS ở trên đã sửa, mỗi lỗi có test RED trước khi sửa và GREEN sau khi sửa.

| Mã | Kết quả | Commit sửa |
|---|---|---|
| Thanh menu dưới (P2 → theo Figma) | Chỉ còn icon, tên vẫn có trong semantics | `52c6650` |
| UI-004 nút "+" (P1-12, P1-14) | Nút tròn | `eb7ff76` |
| UI-002, UI-003 DT-04/DT-05 | Bản đồ tràn viền, sheet và thẻ chọn nổi trên bản đồ | `105878a` |
| P2-13, DT-01, P1-16, P2-08, P2-05 | Bố cục theo Figma v0.34 | `65e0150`, `cd9383f`, `2b77a7e`, `08687bb`, `6aa1c3a` |
| UI-006 Rescue "Xem thêm" | Hàng chữ có mũi tên, phụ đề không cắt | `3e21edf` |
| UI-011 DT-03 | Tiêu đề "Lịch sử nhận nuôi" | `004f8ed` |
| UI-012 P2-04 | Nhãn viết hoa, icon bình luận đậm | `c2cd28f` |
| UI-013 P2-12 | Header căn trái, nút gửi luôn tô màu | `cd510ca`, `94c5ee5` |
| A11Y-001 tương phản | Banner P1-08, "TRƯỚC ĐÓ" P1-15, khay lọc P2-05, nhãn thứ P1-14 | `dcff2fa`, `4153b85`, `c275461` |
| A11Y-002 vùng chạm | P1-15 cao 48, P2-08 nút 48 | `4153b85`, `0bcddd2` |
| A11Y-003 nhãn | Thẻ bản đồ P2-01/DT-04/DT-05, nút bản đồ P1-09 | `0bcddd2` |

Kiểm tự động mới: `mobile/test/qa/day124_a11y_guideline_test.dart` chạy guideline vùng chạm iOS và nhãn cho P1-09, P1-15, P2-01, P2-05, P2-08, cùng guideline tương phản cho P1-08. P2-05 không chạy guideline tương phản vì harness golden vẽ bản đồ giả có chữ trắng mà app thật không có.

Lỗi mới do Day 124 tự gây ra và đã sửa: huy hiệu số chưa đọc P1-15 bị kéo cao 48 khi hàng tiêu đề tăng lên 48 (`67d8534`).
