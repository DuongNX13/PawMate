# Day 123 iOS findings · 23/11/2026

Nguồn: run GitHub Actions 45149905441, nhánh `baseline/v033-v034-day122`.
Bằng chứng: `output-evidence/ui-v033-v034-runtime/day-123/run-45149905441/`.
Run 45140762508 bị treo ở bước `flutter drive` (lỗi harness, đã thêm giới hạn 15 phút mỗi máy), không dùng làm bằng chứng.

Run 45155934359 (sửa chụp ảnh): 38/38 ảnh có nội dung thật, 0 ảnh đen. So Figma v0.34 cho 12/19 màn; 7 màn (P1-16, P2-04, P2-08, P2-12, P2-13, DT-01, DT-03) chưa so vì Figma Starter hết lượt gọi MCP.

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
| D123-IOS-A11Y-001 | P2 | Tương phản chữ thấp: banner "Bật định vị…" (P1-08), "T2" (P1-14), "CÀI ĐẶT HỆ THỐNG" (P1-16), "TRƯỚC ĐÓ" (P1-15 Pro Max), nút ở P2-05. | `*/response.json` |
| D123-IOS-A11Y-002 | P2 | Vùng chạm dưới 44pt: P1-15 (cao 28), P2-08 (rộng 40), P1-07 SE (cao 6, có thể là thanh cuộn). | `*/response.json` |
| D123-IOS-A11Y-003 | P2 | Vùng chạm thiếu nhãn: thẻ ảnh P2-01, DT-04, DT-05; nút 56×56 ở P1-09. | `*/response.json` |

## Run tương tác (45167714731)

Cả hai máy, render 19/19 và tương tác 3/3 PASS ở lần chạy đầu, không cần retry:

- Vuốt từ mép trái quay lại màn trước: PASS.
- Bàn phím ảo không che ô nhập (SE: inset 221pt, ô nhập đáy 237, vùng nhìn thấy tới 446): PASS.
- Date picker và action sheet kiểu Cupertino, nằm trong màn hình, đóng bằng "Hủy": PASS.

Run 45159409897: SE PASS, Pro Max treo ở "Waiting for VM Service port" (lỗi harness lần 2, đã thêm retry). Không dùng làm bằng chứng Pro Max.
